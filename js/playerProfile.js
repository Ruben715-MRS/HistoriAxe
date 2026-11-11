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
    renderPlayerIdentifiers();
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

// Mes identifiants : l'identifiant joueur (8 caractères, celui des amis) et l'équipe (blason, nom, code à 6 caractères).
function renderPlayerIdentifiers() {
    const deviceId = getOrCreateDeviceId();
    const friendEl = document.getElementById('player-profile-friend-code');
    friendEl.textContent = '—';
    const copyBtn = document.getElementById('player-profile-copy');
    copyBtn.hidden = true;
    HistoriAxeAPI.friends('list', { deviceId: deviceId }).then(function (res) {
        const ok = res.ok && res.data && res.data.code;
        friendEl.textContent = ok ? friendsFormatCode(res.data.code) : t('player_profile.ids_unavailable');
        copyBtn.hidden = !ok;
    });

    const team = typeof teamLoad === 'function' ? teamLoad() : null;
    const row = document.getElementById('player-profile-team-row');
    const none = document.getElementById('player-profile-no-team');
    const badgeEl = document.getElementById('player-profile-team-badge');
    row.classList.toggle('hidden', !team);
    none.classList.toggle('hidden', !!team);
    if (!team) { badgeEl.innerHTML = ''; return; }
    // Nom et blason viennent du serveur ; à défaut, le nom gardé localement et pas de blason.
    document.getElementById('player-profile-team-name').textContent = team.name || '';
    document.getElementById('player-profile-team-code').textContent = '#' + team.code;
    badgeEl.innerHTML = '';
    HistoriAxeAPI.getTeam(team.code, deviceId).then(function (res) {
        if (!res.ok || !res.data) return;
        const state = res.data;
        document.getElementById('player-profile-team-name').textContent = state.name || team.name || '';
        if (state.badge) {
            badgeEl.innerHTML = TeamBadge.render(state.badge, { level: TeamBadge.levelOf(state.chestIndex), uid: 'profile', label: t('team.badge_aria') });
        }
    });
}

// Copie l'identifiant joueur affiché (ABCD-2345) dans le presse-papiers.
function copyPlayerFriendCode() {
    const text = document.getElementById('player-profile-friend-code').textContent;
    const done = () => showToast(t('player_profile.ids_copied'));
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => {});
    else done();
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
