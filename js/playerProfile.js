// =========================================================================
// === FICHE DU JOUEUR CONNECTÉ (bouton « Connexion » de l'accueil une fois connecté) ===
// =========================================================================
// Présentation du joueur : pseudo, niveau et grade, progression d'XP, et ses qualificatifs personnels
// (liste fermée, au plus 5 — voir js/playerTags.js et api/account.js).

let playerProfilePicker = null;

function openPlayerProfileModal() {
    if (typeof triggerHaptic === 'function') triggerHaptic('light');
    const modal = document.getElementById('modal-player-profile');
    if (!modal) return;
    renderPlayerProfileStatic();
    modal.classList.remove('hidden');
    const host = document.getElementById('player-profile-tags');
    const status = document.getElementById('player-profile-status');
    status.textContent = '';
    host.textContent = t('player_profile.loading');
    playerProfilePicker = null;
    Auth.getAccessToken().then(function (token) {
        if (!token) throw new Error('session');
        return HistoriAxeAPI.getAccountProfile(token);
    }).then(function (res) {
        if (!res.ok) throw new Error(res.error || 'profile');
        playerProfilePicker = qualifierPicker(host, {
            catalog: PlayerTags.PERSONAL_TAGS, max: PlayerTags.MAX_PERSONAL_TAGS,
            selected: res.data.tags || [], labelPrefix: 'tags.personal.'
        });
    }).catch(function () {
        host.textContent = t('player_profile.tags_error');
    });
}

function closePlayerProfileModal() {
    const modal = document.getElementById('modal-player-profile');
    if (modal) modal.classList.add('hidden');
}

// Nom, niveau, grade et XP : calculés localement (même source que l'en-tête de l'accueil).
function renderPlayerProfileStatic() {
    const data = gamificationLoad();
    const rankInfo = getRankInfo(data.xp);
    document.getElementById('player-profile-name').textContent = pseudoLoad() || Auth.email() || '';
    // Identifiant à 6 caractères de l'équipe du joueur (code d'équipe, avec # devant), s'il en a une.
    const team = typeof teamLoad === 'function' ? teamLoad() : null;
    const codeEl = document.getElementById('player-profile-code');
    codeEl.textContent = team ? '#' + team.code : '';
    codeEl.title = t('player_profile.team_code_title');
    codeEl.classList.toggle('hidden', !team);
    document.getElementById('player-profile-icon').textContent = rankInfo.currentRank.icon;
    document.getElementById('player-profile-rank').textContent = rankTitle(rankInfo.currentRank);
    document.getElementById('player-profile-level').textContent = String(rankInfo.currentRank.level);
    document.getElementById('player-profile-level').setAttribute('aria-label', t('player_profile.level_label') + ' ' + rankInfo.currentRank.level);
    document.getElementById('player-profile-fill').style.width = rankInfo.progressPct + '%';
    document.getElementById('player-profile-xp').textContent = rankInfo.nextRank
        ? t('player_profile.xp_next', { xp: data.xp, next: rankInfo.xpToNext })
        : t('player_profile.xp_max', { xp: data.xp });
}

function savePlayerTags() {
    if (!playerProfilePicker) return;
    const status = document.getElementById('player-profile-status');
    const btn = document.getElementById('player-profile-save');
    btn.disabled = true;
    Auth.getAccessToken().then(function (token) {
        if (!token) throw new Error('session');
        return HistoriAxeAPI.setPersonalTags(token, playerProfilePicker.get());
    }).then(function (res) {
        status.textContent = res.ok ? t('player_profile.saved') : t('player_profile.save_error');
    }).catch(function () {
        status.textContent = t('player_profile.save_error');
    }).finally(function () {
        btn.disabled = false;
    });
}
