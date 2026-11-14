// =========================================================================
// === HISTORIAXE — LIGUE HEBDOMADAIRE ET CLASSEMENTS (voir api/league.js) ===
// =========================================================================
// Quatre onglets. Les trois premiers portent sur le même XP vérifié de la semaine :
//   - la ligue : un groupe d'une trentaine de joueurs, tiré au hasard, qui se réinitialise chaque lundi ;
//   - le classement national : les joueurs qui ont déclaré le même pays (choisi ici, une fois) ;
//   - le classement mondial : tous les joueurs.
// Les deux derniers n'apparaissent qu'à partir d'un minimum de joueurs actifs (voir api/league.js).
// Le quatrième, « Défis », montre les classements des défis l'un sous l'autre : le Quiz historique du jour (score vérifié par le
// serveur), le Quiz géographique du jour et le Défi hebdomadaire (scores déclarés, bornés par le serveur — voir api/_lib/geoDaily.js).

let leagueScope = 'group';

function openLeagueModal() {
    if (typeof triggerHaptic === 'function') triggerHaptic('light');
    const modal = document.getElementById('modal-league');
    if (modal) modal.classList.remove('hidden');
    syncLeagueLevel().then(() => renderLeagueModal());
}

// Envoie le niveau affiché au serveur (sans toucher au pays) pour qu'il apparaisse
// à côté du nom dans les trois onglets. Le niveau vient de l'XP local : même principe que les amis.
function syncLeagueLevel() {
    if (typeof HistoriAxeAPI === 'undefined' || !HistoriAxeAPI.isConfigured()) return Promise.resolve();
    const level = getRankInfo(gamificationLoad().xp).currentRank.level;
    // La série de jours d'affilée s'envoie avec le niveau : elle s'affiche sur la fiche publique (la flamme).
    const streak = typeof getStreakCount === 'function' ? getStreakCount() : 0;
    const last = typeof streakLoad === 'function' ? streakLoad().lastPlayedDate : null;
    return HistoriAxeAPI.setWeeklyLeagueCountry({
        deviceId: getOrCreateDeviceId(),
        isoWeek: getIsoWeekString(),
        level: level,
        streak: streak,
        streakDate: streak > 0 && last ? last : undefined,
        // Les jours de repos qui suivent le dernier jour joué : la flamme ne s'éteint pas pendant ce temps (js/streakCore.js).
        streakGrace: streak > 0 && last && typeof streakRestLoad === 'function' ? StreakCore.graceAfter(streakRestLoad(), last, isYomTovDay) : 0
    }).catch(() => {});
}

// Rond du niveau (chiffre seul, sans « Niv. ») : même couleur que la pastille du profil.
function renderLeagueLevel(level) {
    const lvl = (level == null) ? 1 : level;
    return `<span class="leaderboard-level" aria-label="${escapeHtml(t('league.level_aria', { level: lvl }))}">${lvl}</span>`;
}

function closeLeagueModal() {
    const modal = document.getElementById('modal-league');
    if (modal) modal.classList.add('hidden');
}

// Lignes affichées du classement en cours : le nom de chaque ligne ouvre la fiche de ce joueur (voir openLeagueEntryProfile).
let leagueShownEntries = [];

function openLeagueEntryProfile(idx) {
    const shown = leagueShownEntries[idx];
    if (!shown) return;
    // Son propre nom ouvre sa fiche complète (identifiants, pays, records, qualificatifs à modifier) ; sans compte, cette fiche
    // n'existe pas : on montre alors la fiche publique, sans bouton « Demander en ami ».
    if (shown.isMe && typeof Auth !== 'undefined' && Auth.isSignedIn()) openPlayerProfileModal();
    else openPublicProfile(Object.assign({}, shown.entry, shown.isMe ? { isMe: true } : {}));
}

function renderLeagueRow(entry, isMe) {
    isMe = !!(isMe || entry.isMe);
    const idx = leagueShownEntries.push({ entry: entry, isMe: isMe }) - 1;
    let medal = '#' + entry.rank;
    if (entry.rank === 1) medal = '🥇';
    else if (entry.rank === 2) medal = '🥈';
    else if (entry.rank === 3) medal = '🥉';
    return `
        <div class="leaderboard-row${isMe ? ' leaderboard-row-me' : ''}">
            <span class="leaderboard-rank">${medal}</span>
            ${renderLeagueLevel(entry.level)}
            <button type="button" class="leaderboard-pseudo" onclick="openLeagueEntryProfile(${idx})">${escapeHtml(entry.pseudo)}${entry.isFriend ? ' <span class="leaderboard-friend-mark" role="img" title="' + escapeHtml(t('league.friend_aria')) + '" aria-label="' + escapeHtml(t('league.friend_aria')) + '">🤝</span>' : ''}${isMe ? ' <em>' + t('league.you_suffix') + '</em>' : ''}</button>
            <span class="leaderboard-score">${entry.xp} XP</span>
        </div>
    `;
}

// Pays du joueur, en texte (drapeau + nom). Il se modifie dans la fiche personnelle : une seule source (voir js/playerProfile.js).
function renderLeagueCountryPicker(current) {
    const lang = (typeof i18n !== 'undefined' && i18n.currentLang) || 'fr';
    if (!current) {
        return `
        <div class="league-country-row">
            <button type="button" class="btn" onclick="openCountryFromLeague()">${escapeHtml(t('league.country_choose'))}</button>
        </div>
        <div class="daily-leaderboard-empty">${escapeHtml(t('league.country_prompt'))}</div>
    `;
    }
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    const flag = typeof isoToFlagEmoji === 'function' ? isoToFlagEmoji(current) + ' ' : '';
    return `
        <div class="league-country-row">
            <span>${escapeHtml(t('league.country_label'))} <b>${escapeHtml(flag + (names.of(current) || current))}</b></span>
            <button type="button" class="team-copy" onclick="openCountryFromLeague()">${escapeHtml(t('league.country_edit'))}</button>
        </div>
    `;
}

// Ouvre la fiche personnelle, où le pays se modifie (la ligue est fermée d'abord).
function openCountryFromLeague() {
    closeLeagueModal();
    openPlayerProfileModal();
}

// --- Onglet « Défi du jour » : les deux classements du jour, affichés ensemble -------------------------------

function renderLeagueDailyRow(entry, isMe, detail) {
    isMe = !!(isMe || entry.isMe);
    // Le nom ouvre la fiche du joueur, comme dans la ligue et les classements (voir openLeagueEntryProfile).
    const idx = leagueShownEntries.push({ entry: entry, isMe: isMe }) - 1;
    let medal = '#' + entry.rank;
    if (entry.rank === 1) medal = '🥇';
    else if (entry.rank === 2) medal = '🥈';
    else if (entry.rank === 3) medal = '🥉';
    return `
        <div class="leaderboard-row league-challenge-row${isMe ? ' leaderboard-row-me' : ''}">
            <span class="leaderboard-rank">${medal}</span>
            <button type="button" class="leaderboard-pseudo" onclick="openLeagueEntryProfile(${idx})">${escapeHtml(entry.pseudo)}${entry.isFriend ? ' <span class="leaderboard-friend-mark" role="img" title="' + escapeHtml(t('league.friend_aria')) + '" aria-label="' + escapeHtml(t('league.friend_aria')) + '">🤝</span>' : ''}${isMe ? ' <em>' + t('league.you_suffix') + '</em>' : ''}</button>
            <span class="leaderboard-score">${entry.score} pts</span>
            <span class="leaderboard-time">${detail}</span>
        </div>
    `;
}

// Une section du classement du jour : son titre, ses lignes (celles du top, puis la mienne si je suis plus bas), ou un message.
function renderLeagueDailySection(title, res, detailOf, note) {
    let body;
    if (!res || !res.ok) {
        body = `<div class="daily-leaderboard-empty">${t('daily.leaderboard_error')}</div>`;
    } else {
        const entries = res.data.entries || [];
        if (entries.length === 0) {
            body = `<div class="daily-leaderboard-empty">${t('daily.leaderboard_empty')}</div>`;
        } else {
            body = entries.map(e => renderLeagueDailyRow(e, !!(res.data.me && res.data.me.rank === e.rank && res.data.me.pseudo === e.pseudo), detailOf(e))).join('');
            const me = res.data.me;
            if (me && !entries.some(e => e.isMe || (e.rank === me.rank && e.pseudo === me.pseudo))) body += renderLeagueDailyRow(me, true, detailOf(me));
        }
    }
    return `<section class="league-daily-section"><h3 class="daily-leaderboard-title">${title}</h3>${body}${note ? `<p class="tool-small">${note}</p>` : ''}</section>`;
}

// Le formulaire d'envoi du score géographique du jour, quand la partie est jouée mais pas encore classée.
function renderLeagueGeoSubmit() {
    const pseudo = typeof pseudoLoad === 'function' ? pseudoLoad() : '';
    return `
        <div class="league-geo-submit">
            <p class="tool-small">${t('geoquiz.submit_prompt')}</p>
            <input type="text" id="league-geo-pseudo" class="form-input" maxlength="20" autocomplete="nickname" value="${escapeHtml(pseudo)}" aria-label="${escapeHtml(t('geoquiz.submit_label'))}">
            <button type="button" class="btn" onclick="leagueSubmitGeoDaily()">${t('daily.submit_btn')}</button>
        </div>
    `;
}

// Le formulaire d'envoi du score du Défi hebdomadaire, quand la partie est jouée mais pas encore classée.
function renderLeagueWeeklySubmit() {
    const pseudo = typeof pseudoLoad === 'function' ? pseudoLoad() : '';
    return `
        <div class="league-geo-submit">
            <p class="tool-small">${t('geoquiz.submit_prompt')}</p>
            <input type="text" id="league-weekly-pseudo" class="form-input" maxlength="20" autocomplete="nickname" value="${escapeHtml(pseudo)}" aria-label="${escapeHtml(t('geoquiz.submit_label'))}">
            <button type="button" class="btn" onclick="leagueSubmitWeekly()">${t('daily.submit_btn')}</button>
        </div>
    `;
}

function leagueSubmitWeekly() {
    const input = document.getElementById('league-weekly-pseudo');
    const pseudo = input ? input.value.trim() : '';
    if (!pseudo) { if (input) input.focus(); return; }
    geoQuizSubmitWeeklyScore(pseudo).then(res => { if (res.ok) renderLeagueModal(); });
}

function leagueSubmitGeoDaily() {
    const input = document.getElementById('league-geo-pseudo');
    const pseudo = input ? input.value.trim() : '';
    if (!pseudo) { if (input) input.focus(); return; }
    geoQuizSubmitDailyScore(pseudo).then(res => { if (res.ok) renderLeagueModal(); });
}

function renderLeagueDaily(container) {
    const date = getDailySeedString();
    const week = DailyEngine.getWeeklySeedString();
    const deviceId = getOrCreateDeviceId();
    const state = typeof geoQuizStateLoad === 'function' ? geoQuizStateLoad() : { daily: {}, weekly: {} };
    Promise.all([
        HistoriAxeAPI.getDailyLeaderboard({ lang: currentDailyLang(), date: date, deviceId: deviceId, limit: 10 }),
        HistoriAxeAPI.getGeoDailyLeaderboard({ date: date, deviceId: deviceId, limit: 10 }),
        HistoriAxeAPI.getWeeklyMixLeaderboard({ lang: currentDailyLang(), isoWeek: week, deviceId: deviceId, limit: 10 })
    ]).then(([hist, geo, weekly]) => {
        if (leagueScope !== 'daily') return; // l'utilisateur a changé d'onglet entre-temps
        leagueShownEntries = [];
        let html = renderLeagueDailySection(t('league.daily_history'), hist, e => e.timeSeconds + 's', '');
        html += renderLeagueDailySection(t('league.daily_geo'), geo, e => e.correct + '/' + e.total, t('league.daily_geo_note'));
        if (geo && geo.ok && !geo.data.me && state.daily && state.daily[date]) html += renderLeagueGeoSubmit();
        html += renderLeagueDailySection(t('league.weekly_title'), weekly, e => e.correct + '/' + e.total, t('league.weekly_note'));
        if (weekly && weekly.ok && !weekly.data.me && state.weekly && state.weekly[week]) html += renderLeagueWeeklySubmit();
        container.innerHTML = html;
    });
}

function renderLeagueModal() {
    document.querySelectorAll('#league-scope-tabs button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.value === leagueScope);
        btn.onclick = () => {
            leagueScope = btn.dataset.value;
            renderLeagueModal();
        };
    });

    // XP affiché = celui des défis que le serveur a rejoués (voir api/league.js) ;
    // il s'affiche une fois la réponse reçue, sur chaque onglet.
    const hintEl = document.getElementById('league-week-hint');
    // Le titre « Ta ligue de la semaine » n'a de sens que pour la ligue : les classements s'appellent déjà par leur onglet.
    const titleEl = document.getElementById('league-title');
    if (titleEl) titleEl.classList.toggle('hidden', leagueScope !== 'group');

    if (leagueScope === 'daily' && hintEl) hintEl.textContent = t('league.daily_hint');
    const setHintXp = (xp, key, prefix) => {
        if (hintEl) hintEl.innerHTML = (prefix || '') + t(key, { xp: `<strong id="league-my-xp">${xp}</strong>` });
    };
    if (leagueScope !== 'daily') setHintXp('–', leagueScope === 'group' ? 'league.week_hint' : 'league.week_hint_ranking');

    const container = document.getElementById('league-list-container');
    if (!container) return;

    if (typeof HistoriAxeAPI === 'undefined' || !HistoriAxeAPI.isConfigured()) {
        container.innerHTML = `<div class="daily-leaderboard-empty">${t('league.offline')}</div>`;
        return;
    }

    container.innerHTML = `<div class="daily-leaderboard-empty">${t('league.loading')}</div>`;

    if (leagueScope === 'daily') { renderLeagueDaily(container); return; }

    const scope = leagueScope;
    const deviceId = getOrCreateDeviceId();
    HistoriAxeAPI.getWeeklyLeague({
        isoWeek: getIsoWeekString(),
        deviceId: deviceId,
        scope: scope,
        limit: 30
    }).then(res => {
        if (scope !== leagueScope) return; // l'utilisateur a changé d'onglet entre-temps
        if (!res.ok) {
            container.innerHTML = `<div class="daily-leaderboard-empty">${t('league.error')}</div>`;
            return;
        }
        const data = res.data;
        // Sur les classements : la position du joueur, quand le classement est affiché.
        const position = (scope !== 'group' && data.ranked && data.me && data.me.rank != null)
            ? t('league.my_position', { rank: data.me.rank, total: data.groupSize }) + ' '
            : '';
        setHintXp(data.me && data.me.xp != null ? data.me.xp : 0, scope === 'group' ? 'league.week_hint' : 'league.week_hint_ranking', position);

        leagueShownEntries = [];
        let html = scope === 'country' ? renderLeagueCountryPicker(data.country) : '';
        if (scope === 'country' && !data.country) {
            container.innerHTML = html;
            return;
        }
        if (!data.ranked) {
            container.innerHTML = html + `<div class="daily-leaderboard-empty">${t('league.not_ranked', { min: data.minRanked })}</div>`;
            return;
        }

        const entries = data.entries || [];
        if (entries.length === 0) {
            container.innerHTML = html + `<div class="daily-leaderboard-empty">${t('league.empty')}</div>`;
            return;
        }
        html += entries.map(entry => renderLeagueRow(entry, false)).join('');
        const me = data.me;
        if (me && me.rank != null && !entries.some(e => e.isMe || e.rank === me.rank)) {
            html += renderLeagueRow(me, true);
        }
        container.innerHTML = html;
    });
}
