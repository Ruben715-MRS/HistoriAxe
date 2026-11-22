// =========================================================================
// === FICHE DU JOUEUR CONNECTÉ (bouton « Connexion » de l'accueil une fois connecté) ===
// =========================================================================
// Présentation du joueur : pseudo, niveau et grade, progression d'XP, et ses qualificatifs personnels
// (liste fermée, au plus 5 — voir js/playerTags.js et api/_lib/account.js).

let playerProfilePicker = null;

// « Mes records » est replié par défaut : il ne s'ouvre que sur appui.
function setPlayerRecordsOpen(open) {
    document.getElementById('player-profile-records').classList.toggle('hidden', !open);
    const toggle = document.getElementById('player-profile-records-toggle');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.classList.toggle('is-open', open);
}

function togglePlayerRecords() {
    setPlayerRecordsOpen(document.getElementById('player-profile-records').classList.contains('hidden'));
}

// La flamme de série (jours joués d'affilée) à côté du rond du niveau : cachée à 0. `prefix` : 'player-profile' ou 'public-profile'.
function renderProfileStreak(prefix, days) {
    const box = document.getElementById(prefix + '-streak');
    if (!box) return;
    const n = Math.max(0, Math.round(Number(days) || 0));
    box.classList.toggle('hidden', n < 1);
    document.getElementById(prefix + '-streak-n').textContent = String(n);
    box.setAttribute('aria-label', t('public_profile.streak_aria', { n: n }));
    box.title = t('public_profile.streak_aria', { n: n });
}

function openPlayerProfileModal() {
    if (typeof triggerHaptic === 'function') triggerHaptic('light');
    const modal = document.getElementById('modal-player-profile');
    if (!modal) return;
    setPlayerRecordsOpen(false);
    playerProfileEditPseudo(false);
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
        renderPlayerRecords(res.data.records);
        renderPlayerCountry(res.data.country || '');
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
    const badgeEl = document.getElementById('player-profile-team-badge');
    const info = document.getElementById('player-profile-team-info');
    const none = document.getElementById('player-profile-no-team');
    const join = document.getElementById('player-profile-join');
    info.classList.toggle('hidden', !team);
    badgeEl.classList.toggle('hidden', !team);
    none.classList.toggle('hidden', !!team);
    join.hidden = !!team;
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

// --- Fiche publique : ce qu'un autre joueur voit en touchant son nom dans un classement ---------------------------

let publicProfileEntry = null;

// Grade d'après le niveau seul (un autre joueur n'a pas son XP total localement) : même barème que getRankInfo.
function rankForLevel(level) {
    const idx = Math.min(Math.max(1, Math.round(level) || 1), RANKS.length) - 1;
    return RANKS[idx];
}

// Une ligne « libellé — valeur » de la fiche publique.
function publicProfileRow(label, value) {
    const row = document.createElement('div');
    row.className = 'player-profile-id-row';
    const name = document.createElement('span');
    name.className = 'player-profile-id-label';
    name.textContent = label;
    const val = document.createElement('b');
    val.className = 'player-profile-id-value';
    val.textContent = value;
    row.append(name, val);
    return row;
}

function openPublicProfile(entry) {
    const modal = document.getElementById('modal-public-profile');
    if (!modal || !entry) return;
    publicProfileEntry = entry;
    const rank = rankForLevel(entry.level);
    document.getElementById('public-profile-icon').textContent = rank.icon;
    document.getElementById('public-profile-name').textContent = entry.pseudo || '';
    document.getElementById('public-profile-rank').textContent = rankTitle({ level: rank.level, titleLevel: rank.level });
    document.getElementById('public-profile-level').textContent = String(entry.level || 1);
    renderProfileStreak('public-profile', entry.streak);
    // L'XP et le rang de la semaine n'existent que dans la ligue et les classements d'XP (pas dans les défis).
    document.getElementById('public-profile-xp').textContent = entry.xp != null ? t('public_profile.xp_week', { xp: entry.xp }) : '';
    document.getElementById('public-profile-position').textContent = entry.xp != null && entry.rank != null ? t('public_profile.rank', { rank: entry.rank }) : '';

    // Identifiants : le pays (drapeau et nom) et l'identifiant d'ami, seulement si le joueur accepte les demandes.
    const details = document.getElementById('public-profile-details');
    details.innerHTML = '';
    if (entry.country) details.appendChild(publicProfileRow(t('public_profile.country'), teamCountryLabel(entry.country)));
    if (entry.friendCode) details.appendChild(publicProfileRow(t('public_profile.friend_id'), friendsFormatCode(entry.friendCode)));
    details.classList.toggle('hidden', !details.children.length);

    const tagsHost = document.getElementById('public-profile-tags');
    tagsHost.innerHTML = '';
    const tags = (entry.tags || []).filter(id => PlayerTags.PERSONAL_TAGS.indexOf(id) >= 0);
    if (!tags.length) {
        tagsHost.textContent = t('public_profile.no_tags');
    } else {
        tags.forEach(id => {
            const chip = document.createElement('span');
            chip.className = 'qualifier-chip is-static';
            chip.textContent = t('tags.personal.' + id);
            tagsHost.appendChild(chip);
        });
    }

    // Bouton « Demander en ami » : seulement si le joueur accepte les demandes (il a alors un identifiant).
    const isMe = !!(entry.isMe);
    const btn = document.getElementById('public-profile-friend-btn');
    btn.hidden = isMe || !(entry.friendCode || entry.isFriend);
    // Déjà ami : bouton désactivé « Amis », même si le joueur ne reçoit plus de demandes.
    btn.disabled = !!entry.isFriend;
    btn.textContent = entry.isFriend ? t('public_profile.friends') : t('public_profile.add_friend');
    document.getElementById('public-profile-status').textContent = '';
    modal.classList.remove('hidden');
    loadPublicProfileRecords(entry);
}

// L'équipe du joueur (si elle est visible dans la recherche) : écusson, nom, et un bouton pour voir sa fiche (description, membres, rejoindre).
function renderPublicProfileTeam(team) {
    const host = document.getElementById('public-profile-team');
    host.innerHTML = '';
    host.classList.toggle('hidden', !team);
    if (!team) return;
    const row = document.createElement('div');
    row.className = 'player-profile-id-row player-profile-team-row';
    const badge = document.createElement('span');
    badge.className = 'player-profile-team-badge';
    badge.setAttribute('aria-hidden', 'true');
    badge.innerHTML = TeamBadge.render(team.badge, { uid: 'pubprofile' });
    const info = document.createElement('span');
    info.className = 'player-profile-team-info';
    const name = document.createElement('b');
    name.textContent = team.name;
    const role = document.createElement('small');
    role.className = 'player-profile-id-value';
    role.textContent = t(team.leader ? 'public_profile.team_leader' : 'public_profile.team_member');
    info.append(name, role);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'team-copy';
    btn.textContent = t('public_profile.team_view');
    btn.onclick = function () { openTeamView(team); };
    row.append(badge, info, btn);
    host.appendChild(row);
}

// Les records du joueur (meilleures places, présences dans le top, défis) : un appel à part, la fiche s'ouvre sans l'attendre.
function loadPublicProfileRecords(entry) {
    const host = document.getElementById('public-profile-records');
    host.innerHTML = '';
    renderPublicProfileTeam(null);
    const msg = document.createElement('p');
    msg.className = 'settings-hint';
    host.appendChild(msg);
    if (!entry.pid || typeof HistoriAxeAPI === 'undefined' || !HistoriAxeAPI.isConfigured()) { msg.textContent = t('public_profile.records_error'); return; }
    msg.textContent = t('public_profile.records_loading');
    HistoriAxeAPI.getPlayerRecords({ pid: entry.pid, deviceId: getOrCreateDeviceId() }).then(function (res) {
        if (publicProfileEntry !== entry) return; // une autre fiche s'est ouverte entre-temps
        if (!res.ok || !res.data) { msg.textContent = t('public_profile.records_error'); return; }
        renderPlayerRecords(res.data.records, host);
        renderPublicProfileTeam(res.data.team);
        // La série vue par le serveur (au moins celle de ses défis joués) complète celle de la ligne du classement.
        if (res.data.streak > (Number(entry.streak) || 0)) renderProfileStreak('public-profile', res.data.streak);
    });
}

function publicProfileAddFriend() {
    const entry = publicProfileEntry;
    if (!entry || !entry.friendCode) return;
    if (!Auth.isSignedIn()) {
        closePublicProfileModal();
        openAccountModal();
        return;
    }
    const btn = document.getElementById('public-profile-friend-btn');
    const status = document.getElementById('public-profile-status');
    btn.disabled = true;
    HistoriAxeAPI.friends('request', { deviceId: getOrCreateDeviceId(), code: entry.friendCode }).then(function (res) {
        if (res.ok) {
            const accepted = res.data && res.data.status === 'accepted';
            btn.textContent = accepted ? t('public_profile.friends') : t('public_profile.request_sent');
            status.textContent = accepted ? t('public_profile.now_friends') : t('public_profile.request_sent_msg');
            return;
        }
        btn.disabled = false;
        if (res.status === 403) status.textContent = t('public_profile.sign_in_to_add');
        else if (res.status === 409 && res.error) status.textContent = res.error;
        else status.textContent = t('public_profile.request_error');
    });
}

function closePublicProfileModal() {
    const modal = document.getElementById('modal-public-profile');
    if (modal) modal.classList.add('hidden');
}

// « Rejoindre l'équipe » : ouvre l'écran Équipe, sur son panneau « Rejoindre » (joueur sans équipe).
function playerProfileJoinTeam() {
    closePlayerProfileModal();
    if (typeof openTeam === 'function') openTeam('screen-categories');
}

// --- Amis : deux onglets (mes amis, mes demandes d'amis). Mêmes appels API que l'écran Amis (js/app/friends.js). ---

let friendsHubTab = 'friends';
let friendsHubData = null;

function openFriendsHub() {
    const modal = document.getElementById('modal-friends');
    if (!modal) return;
    friendsHubTab = 'friends';
    friendsHubData = null;
    document.getElementById('friends-hub-status').textContent = '';
    renderFriendsHub();
    modal.classList.remove('hidden');
    loadFriendsHub();
}

function closeFriendsHub() {
    const modal = document.getElementById('modal-friends');
    if (modal) modal.classList.add('hidden');
}

function setFriendsHubTab(tab) {
    friendsHubTab = tab;
    renderFriendsHub();
}

function loadFriendsHub() {
    if (typeof HistoriAxeAPI === 'undefined' || !HistoriAxeAPI.isConfigured()) {
        document.getElementById('friends-hub-status').textContent = t('friends.err_generic');
        return;
    }
    HistoriAxeAPI.friends('list', { deviceId: getOrCreateDeviceId() }).then(function (res) {
        if (!res.ok) {
            document.getElementById('friends-hub-status').textContent = t('friends.err_generic');
            return;
        }
        friendsHubData = res.data;
        renderFriendsHub();
    });
}

// Une action (accepter, refuser, retirer...) puis rechargement. Les erreurs du serveur (ex. limite d'amis) sont affichées telles quelles.
function friendsHubAct(action, payload) {
    HistoriAxeAPI.friends(action, Object.assign({ deviceId: getOrCreateDeviceId() }, payload)).then(function (res) {
        document.getElementById('friends-hub-status').textContent = res.ok ? '' : ((res.status === 409 && res.error) || t('friends.err_generic'));
        loadFriendsHub();
        if (typeof friendsRefresh === 'function') friendsRefresh();
    });
}

function friendsHubRow(p, buttons) {
    const li = document.createElement('li');
    li.className = 'friends-person';
    const name = document.createElement('b');
    name.className = 'friends-person-name';
    // Un ami : son nom ouvre sa fiche de profil (les demandes n'ont pas de fiche).
    if (p.profile) {
        const link = document.createElement('button');
        link.type = 'button';
        link.className = 'friends-person-name friends-person-link';
        link.textContent = p.name;
        link.onclick = function () { openPublicProfile(Object.assign({}, p.profile, { isFriend: true })); };
        li.appendChild(link);
    } else {
        name.textContent = p.name;
        li.appendChild(name);
    }
    if (p.level) {
        const level = document.createElement('span');
        level.className = 'team-member-level';
        level.textContent = t('friends.level_short', { n: p.level });
        li.appendChild(level);
    }
    const actions = document.createElement('span');
    actions.className = 'friends-person-actions';
    buttons.forEach(function (b) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'friends-btn' + (b.primary ? ' is-primary' : '');
        btn.textContent = t(b.key);
        btn.onclick = b.onClick;
        actions.appendChild(btn);
    });
    li.appendChild(actions);
    return li;
}

function renderFriendsHub() {
    const d = friendsHubData || { friends: [], incoming: [], outgoing: [] };
    const tabs = document.querySelectorAll('#friends-hub-tabs button');
    tabs.forEach(function (btn) {
        const on = btn.dataset.value === friendsHubTab;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelector('#friends-hub-tabs button[data-value="friends"]').textContent = t('friends_hub.tab_friends') + ' (' + d.friends.length + ')';
    document.querySelector('#friends-hub-tabs button[data-value="requests"]').textContent = t('friends_hub.tab_requests') + ' (' + (d.incoming.length + d.outgoing.length) + ')';

    const host = document.getElementById('friends-hub-list');
    host.innerHTML = '';
    const list = function (rows, build) {
        const ul = document.createElement('ul');
        ul.className = 'friends-list';
        rows.forEach(function (r) { ul.appendChild(build(r)); });
        host.appendChild(ul);
    };
    const empty = function (key) {
        const p = document.createElement('p');
        p.className = 'settings-hint';
        p.textContent = t(key);
        host.appendChild(p);
    };

    if (friendsHubTab === 'friends') {
        if (!d.friends.length) return empty('friends.friends_none');
        list(d.friends, function (p) {
            return friendsHubRow(p, [
                { key: 'friends.remove', onClick: function () { friendsConfirm('friends.confirm_remove', p, function () { friendsHubAct('remove', { id: p.id }); }); } },
                { key: 'friends.block', onClick: function () { friendsConfirm('friends.confirm_block', p, function () { friendsHubAct('block', { id: p.id }); }); } }
            ]);
        });
        return;
    }

    if (!d.incoming.length && !d.outgoing.length) return empty('friends_hub.requests_none');
    if (d.incoming.length) {
        const h = document.createElement('h3');
        h.className = 'player-profile-section';
        h.textContent = t('friends.incoming_title', { n: d.incoming.length });
        host.appendChild(h);
        list(d.incoming, function (p) {
            return friendsHubRow(p, [
                { key: 'friends.accept', primary: true, onClick: function () { friendsHubAct('respond', { id: p.id, accept: true }); } },
                { key: 'friends.decline', onClick: function () { friendsHubAct('respond', { id: p.id, accept: false }); } },
                { key: 'friends.block', onClick: function () { friendsConfirm('friends.confirm_block', p, function () { friendsHubAct('respond', { id: p.id, block: true }); }); } }
            ]);
        });
    }
    if (d.outgoing.length) {
        const h = document.createElement('h3');
        h.className = 'player-profile-section';
        h.textContent = t('friends.outgoing_title', { n: d.outgoing.length });
        host.appendChild(h);
        list(d.outgoing, function (p) {
            return friendsHubRow(p, [
                { key: 'friends.cancel', onClick: function () { friendsHubAct('cancel', { id: p.id }); } }
            ]);
        });
    }
}

// --- Pays : même champ que le classement national de la ligue (voir js/league.js) ----------------------------

function renderPlayerCountry(current) {
    const select = document.getElementById('player-profile-country');
    const lang = (typeof i18n !== 'undefined' && i18n.currentLang) || 'fr';
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    const countries = TeamProfile.COUNTRIES
        .map(function (code) { return { code: code, label: names.of(code) || code }; })
        .sort(function (a, b) { return a.label.localeCompare(b.label, lang); });
    select.innerHTML = '';
    const none = document.createElement('option');
    none.value = '';
    none.textContent = t('league.country_placeholder');
    select.appendChild(none);
    countries.forEach(function (c) {
        const opt = document.createElement('option');
        opt.value = c.code;
        // Drapeau en emoji (isoToFlagEmoji, js/geoMap.js) devant le nom.
        opt.textContent = (typeof isoToFlagEmoji === 'function' ? isoToFlagEmoji(c.code) + ' ' : '') + c.label;
        select.appendChild(opt);
    });
    select.value = current || '';
    document.getElementById('player-profile-country-status').textContent = '';
}

function savePlayerCountry(country) {
    const status = document.getElementById('player-profile-country-status');
    const select = document.getElementById('player-profile-country');
    select.disabled = true;
    HistoriAxeAPI.setWeeklyLeagueCountry({
        deviceId: getOrCreateDeviceId(),
        isoWeek: getIsoWeekString(),
        country: country
    }).then(function (res) {
        status.textContent = res.ok ? t('player_profile.country_saved') : t('player_profile.country_error');
    }).catch(function () {
        status.textContent = t('player_profile.country_error');
    }).finally(function () {
        select.disabled = false;
    });
}

// --- Records : meilleures positions passées (api/_lib/ranks.js) ---------------------------------------------

// Lundi d'une semaine ISO « YYYY-Www » (même calcul qu'au serveur).
function isoWeekMonday(isoWeek) {
    const parts = isoWeek.split('-W').map(Number);
    const jan4 = new Date(Date.UTC(parts[0], 0, 4));
    const mondayOfWeek1 = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400000);
    return new Date(mondayOfWeek1.getTime() + (parts[1] - 1) * 7 * 86400000);
}

// « semaine 45 · novembre 2026 »
function recordWeekLabel(isoWeek) {
    const lang = (typeof i18n !== 'undefined' && i18n.currentLang) || 'fr';
    const week = Number(isoWeek.split('-W')[1]);
    const month = new Intl.DateTimeFormat(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(isoWeekMonday(isoWeek));
    return t('player_profile.record_week', { week: week, month: month });
}

function playerRecordRow(label, value, sub) {
    const row = document.createElement('div');
    row.className = 'player-profile-id-row';
    const text = document.createElement('span');
    text.className = 'player-profile-record-text';
    const name = document.createElement('span');
    name.className = 'player-profile-id-label';
    name.textContent = label;
    const detail = document.createElement('small');
    detail.className = 'player-profile-record-sub';
    detail.textContent = sub;
    text.append(name, detail);
    const val = document.createElement('b');
    val.className = 'player-profile-id-value';
    val.textContent = value;
    row.append(text, val);
    return row;
}

// Date d'une partie de défi : « 1 nov. 2026 » pour un défi du jour, « semaine 44 · … » pour le défi hebdomadaire.
function challengeDateLabel(row) {
    const lang = (typeof i18n !== 'undefined' && i18n.currentLang) || 'fr';
    const label = /^\d{4}-\d{2}-\d{2}$/.test(row.period)
        ? new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(row.period + 'T12:00:00Z'))
        : recordWeekLabel(row.period);
    return row.lang ? label + ' · ' + String(row.lang).toUpperCase() : label;
}

// Records des défis : une carte par type (quotidien, géographique, hebdomadaire).
function renderChallengeRecords(host, challenges) {
    const kinds = [['daily', 'player_profile.challenge_daily'], ['geo', 'player_profile.challenge_geo'], ['weekly', 'player_profile.challenge_weekly']];
    kinds.forEach(function (kind) {
        const c = challenges[kind[0]];
        if (!c || !c.played) return;
        const card = document.createElement('div');
        card.className = 'player-profile-kind';
        const title = document.createElement('h4');
        title.className = 'player-profile-kind-title';
        title.textContent = t(kind[1]);
        const sub = document.createElement('small');
        sub.className = 'player-profile-record-sub';
        sub.textContent = t('player_profile.challenge_played', { n: c.played });
        card.append(title, sub);
        if (c.bestRank) card.appendChild(playerRecordRow(t('player_profile.best_place'), '#' + c.bestRank.rank, challengeDateLabel(c.bestRank)));
        if (c.best) card.appendChild(playerRecordRow(t('player_profile.best_score'), c.best.score + ' pts', challengeDateLabel(c.best)));
        card.appendChild(playerTopsRow(t('player_profile.tops_label'), c.tops));
        host.appendChild(card);
    });
}

function renderPlayerRecords(records, hostEl) {
    const host = hostEl || document.getElementById('player-profile-records');
    host.innerHTML = '';
    const world = records && records.world;
    const national = records && records.national;
    const challenges = records && records.challenges;
    const hasChallenges = !!challenges && ['daily', 'geo', 'weekly'].some(function (k) { return challenges[k] && challenges[k].played; });
    if (!world && !national && !hasChallenges) {
        const none = document.createElement('p');
        none.className = 'settings-hint';
        none.textContent = t('player_profile.records_none');
        host.appendChild(none);
        return;
    }
    if (world) host.appendChild(playerRecordRow(t('player_profile.record_world'), '#' + world.rank, recordWeekLabel(world.week)));
    if (national) host.appendChild(playerRecordRow(t('player_profile.record_national'), '#' + national.rank, teamCountryLabel(national.country) + ' · ' + recordWeekLabel(national.week)));
    if (world) host.appendChild(playerTopsRow(t('player_profile.tops_world'), records.topsWorld));
    if (national) host.appendChild(playerTopsRow(t('player_profile.tops_national'), records.topsNational));
    if (hasChallenges) renderChallengeRecords(host, challenges);
}

// Semaines passées dans le top 3 / 10 / 50 (compteurs cumulés).
function playerTopsRow(label, tops) {
    const row = document.createElement('div');
    row.className = 'player-profile-id-row player-profile-tops';
    const name = document.createElement('span');
    name.className = 'player-profile-id-label';
    name.textContent = label;
    const chips = document.createElement('div');
    chips.className = 'qualifier-list';
    [3, 10, 50].forEach(function (n) {
        const chip = document.createElement('span');
        chip.className = 'player-profile-top-chip tier-' + n;
        const lbl = document.createElement('span');
        lbl.className = 'player-profile-top-label';
        lbl.textContent = t('player_profile.top_label', { n: n });
        const count = document.createElement('b');
        count.className = 'player-profile-top-count';
        count.textContent = String((tops && tops[n]) || 0);
        count.setAttribute('aria-label', t('player_profile.top_count_aria', { n: n, count: count.textContent }));
        chip.append(lbl, count);
        chips.appendChild(chip);
    });
    row.append(name, chips);
    return row;
}

// Changer de pseudo : l'identifiant joueur et l'équipe ne changent jamais, seul le nom affiché change. Le serveur le met à jour
// (api/register) ; le classement et les amis affichent alors le nouveau nom.
function playerProfileEditPseudo(open) {
    const form = document.getElementById('player-profile-pseudo-form');
    const btn = document.getElementById('player-profile-pseudo-edit');
    const status = document.getElementById('player-profile-pseudo-status');
    if (!form || !btn) return;
    status.textContent = '';
    form.hidden = !open;
    btn.hidden = !!open;
    if (open) {
        const input = document.getElementById('player-profile-pseudo-input');
        const current = pseudoLoad();
        input.value = current && current !== 'Anonyme' ? current : '';
        input.focus();
    }
}

function playerProfileSavePseudo(event) {
    if (event) event.preventDefault();
    const input = document.getElementById('player-profile-pseudo-input');
    const status = document.getElementById('player-profile-pseudo-status');
    const name = (input.value || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!name) { status.textContent = t('player_profile.pseudo_empty'); return false; }
    status.textContent = '';
    HistoriAxeAPI.register(getOrCreateDeviceId(), name).then(function (res) {
        if (!res.ok) throw new Error('register');
        pseudoSave(res.data && res.data.pseudo ? res.data.pseudo : name);
        document.getElementById('player-profile-name').textContent = pseudoLoad();
        playerProfileEditPseudo(false);
        status.textContent = t('player_profile.pseudo_saved');
        if (typeof renderAccountHeaderBtn === 'function') renderAccountHeaderBtn();
        if (typeof syncPushProgress === 'function') syncPushProgress();
    }).catch(function () {
        status.textContent = t('player_profile.pseudo_error');
    });
    return false;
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
    renderProfileStreak('player-profile', typeof getStreakCount === 'function' ? getStreakCount() : 0);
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
