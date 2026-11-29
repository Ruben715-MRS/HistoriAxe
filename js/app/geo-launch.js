// =========================================================================
// === LANCEUR DES JEUX DE GÉOGRAPHIE : menus rangés par façon de jouer, panneau de réglages unique ===
// =========================================================================
//
// Les six écrans de jeux de géographie (Quiz des pays, Villes du monde, Régions du monde, Régions et départements, Défis cartes et
// repères, Quiz des écritures) n'affichent plus leurs réglages en haut de page : leur menu range les jeux sous les sept façons de
// jouer (Situer, Reconnaître, Nommer, Comparer, Enquêter, Estimer, Remplir la carte, puis Tout mélanger), et toucher un jeu ouvre
// le même panneau partout : un aperçu animé, une phrase de règle, les seuls réglages qui comptent pour ce jeu (Où ?, Niveau,
// Rythme, Réponse, Longueur, Joueurs), et « Jouer ». Le catalogue et les règles sont dans js/geoLaunchCore.js.
//
// Les réglages restent ceux de chaque jeu : zone, niveau, chrono et longueur sont les réglages partagés du Quiz des pays
// (geoQuizSetPref) ; le pays de Régions du monde, le territoire français, la période des villes et les écritures gardent leur variable.
// Seuls « Réponse », « Joueurs » et Rafale / Survie sont propres au panneau (GL_CHOICE_KEY).

const GL_CHOICE_KEY = 'historiaxe_geolaunch_choice';

let glGameId = null;             // le jeu dont le panneau est ouvert
let glOpener = null;             // la carte qui l'a ouvert (le clavier y revient à la fermeture)
let glChoice = null;             // { pace, answer, players } (GeoLaunchCore.normalizeChoice)
let glDuelNames = ['', ''];
let glCtx = {};                  // ouvert depuis un territoire de l'écran Géographie : { zone, area, from, where } (js/geoHubCore.js)
let glHub = null;                // la dernière partie lancée depuis l'écran Géographie : { screen, page } — « Retour » y ramène

// Icônes au trait des façons de jouer (même famille que la barre d'onglets).
const GL_ICONS = {
    situer: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/>',
    reconnaitre: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    nommer: '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 15l2.2-6 2.2 6M7.8 13h2.8M15 8.5v7"/>',
    comparer: '<path d="M5 20v-7M10 20V8M15 20v-5M20 20V4"/>',
    enqueter: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5.5 5.5"/>',
    estimer: '<circle cx="5" cy="17" r="2"/><circle cx="19" cy="7" r="2"/><path d="M6.8 15.8C9 10 13 8 17.2 7.6" stroke-dasharray="2 2.6"/>',
    remplir: '<path d="M4 5h7v6H4zM13 5h7v9h-7zM4 13h7v6H4zM13 16h7v3h-7z"/>',
    melanger: '<path d="M3 7h3.5c4 0 6 10 10 10H21M3 17h3.5c1.6 0 2.8-1.6 3.9-3.6M13.6 9.6C14.7 8.1 15.6 7 17 7h4M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5"/>'
};

function glIcon(verb) {
    return '<svg class="gl-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + GL_ICONS[verb] + '</svg>';
}

function glKey(game) { return game.id.replace('.', '_'); }

function glChoiceNow() {
    if (!glChoice) {
        let raw = null;
        try { raw = JSON.parse(localStorage.getItem(GL_CHOICE_KEY)); } catch (e) { /* stockage indisponible */ }
        glChoice = GeoLaunchCore.normalizeChoice(raw);
    }
    return glChoice;
}

function glSetChoice(key, value) {
    glChoice = GeoLaunchCore.normalizeChoice(Object.assign({}, glChoiceNow(), { [key]: value }));
    try { localStorage.setItem(GL_CHOICE_KEY, JSON.stringify(glChoice)); } catch (e) { /* sans importance */ }
}

// --- Le menu d'un écran -------------------------------------------------------------------------------

// Remplit le menu de l'écran (`#geolaunch-<screen>`) : un groupe par façon de jouer, une carte par jeu.
function geoLaunchRenderMenu(screen) {
    if (glHub && glHub.screen === screen) glHub = null;
    const box = document.getElementById('geolaunch-' + screen);
    if (!box) return;
    box.replaceChildren(...GeoLaunchCore.groupsOf(screen).map(group => {
        const section = document.createElement('section');
        section.className = 'gl-group';
        const head = document.createElement('h3');
        head.className = 'gl-group-title';
        head.innerHTML = glIcon(group.verb);
        const name = document.createElement('span');
        name.textContent = t('geolaunch.verb_' + group.verb);
        head.appendChild(name);
        const rule = document.createElement('p');
        rule.className = 'gl-group-rule';
        rule.textContent = t('geolaunch.verb_' + group.verb + '_rule');
        const list = document.createElement('div');
        list.className = 'gl-cards';
        group.games.forEach(game => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'gl-card';
            btn.dataset.game = game.id;
            const strong = document.createElement('strong');
            strong.textContent = t('geolaunch.game_' + glKey(game));
            const small = document.createElement('small');
            small.textContent = t('geolaunch.game_' + glKey(game) + '_desc');
            const text = document.createElement('span');
            text.className = 'gl-card-text';
            text.append(strong, small);
            const chevron = document.createElement('span');
            chevron.className = 'gl-card-go';
            chevron.setAttribute('aria-hidden', 'true');
            chevron.textContent = '›';
            btn.append(text, chevron);
            btn.onclick = () => geoLaunchOpen(game.id, btn);
            list.appendChild(btn);
        });
        section.append(head, rule, list);
        return section;
    }));
}

// --- Le panneau ---------------------------------------------------------------------------------------

function glSheet() { return document.getElementById('geolaunch-sheet'); }

function geoLaunchIsOpen() {
    const sheet = glSheet();
    return !!sheet && !sheet.classList.contains('hidden');
}

// `ctx` (écran Géographie) : le territoire, déjà réglé — la zone du Quiz des pays, le pays ou continent de Régions du monde ;
// leurs lignes « Où ? » ne sont pas répétées dans le panneau.
function geoLaunchOpen(id, opener, ctx) {
    const game = GeoLaunchCore.game(id);
    const sheet = glSheet();
    if (!game || !sheet) return;
    glGameId = id;
    glOpener = opener || null;
    glCtx = ctx || {};
    if (glCtx.zone && geoQuizPrefsNow().zone !== glCtx.zone) geoQuizSetPref('zone', glCtx.zone);
    if (glCtx.area && GeoLaunchCore.hasRow(game, 'area') && adCountry !== glCtx.area) adminSetCountry(glCtx.area);
    // En surtitre, la façon de jouer (avec son icône) ; en titre, le jeu. Le surtitre se tait quand il dirait la même chose.
    const verbName = t('geolaunch.verb_' + game.verb);
    const gameName = t('geolaunch.game_' + glKey(game));
    const eyebrow = document.getElementById('geolaunch-verb');
    eyebrow.innerHTML = glIcon(game.verb);
    const verbText = document.createElement('span');
    // Depuis un territoire, le surtitre le rappelle : « Situer · Europe ».
    verbText.textContent = glCtx.where ? (verbName === gameName ? glCtx.where : verbName + ' · ' + glCtx.where) : verbName;
    eyebrow.appendChild(verbText);
    eyebrow.classList.toggle('hidden', !glCtx.where && verbName === gameName);
    document.getElementById('geolaunch-title').textContent = gameName;
    document.getElementById('geolaunch-rule').textContent = t('geolaunch.game_' + glKey(game) + '_desc');
    document.getElementById('geolaunch-preview').innerHTML = geoPreview(game, glCtx);   // js/app/geo-previews.js : un aperçu par jeu, sur son territoire
    glRenderRows();
    glLoadForHints(game);
    // Un toucher à côté du panneau le ferme (le voile n'est pas un bouton : Échap et « × » font de même au clavier).
    sheet.querySelector('.gl-scrim').onclick = geoLaunchClose;
    sheet.classList.remove('hidden');
    document.addEventListener('keydown', glOnKey);
    const play = document.getElementById('geolaunch-play');
    if (play) play.focus({ preventScroll: true });
}

function geoLaunchClose() {
    const sheet = glSheet();
    if (!sheet || sheet.classList.contains('hidden')) return;
    sheet.classList.add('hidden');
    document.removeEventListener('keydown', glOnKey);
    glGameId = null;
    if (glOpener && document.body.contains(glOpener)) glOpener.focus({ preventScroll: true });
    glOpener = null;
}

// Échap ferme ; Tab reste dans le panneau.
function glOnKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); geoLaunchClose(); return; }
    if (e.key !== 'Tab') return;
    const items = [...glSheet().querySelectorAll('.gl-panel button:not([disabled]), .gl-panel select, .gl-panel input')];
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// Les données qui donnent leur nombre exact aux aides (pays de la zone, départements, zones du pays) : chargées à la demande.
function glLoadForHints(game) {
    // Les données chargées : les aides se recomptent, et l'aperçu d'un pays détaillé montre ses zones.
    const again = () => { if (glGameId === game.id) { glRenderRows(); document.getElementById('geolaunch-preview').innerHTML = geoPreview(game, glCtx); } };
    if (['geoquiz', 'cities', 'geogames'].includes(game.screen) && !countriesData) countriesLoad().then(ok => { if (ok) again(); });
    if (game.screen === 'france' && !frData.facts) frLoadOne('facts').then(ok => { if (ok) again(); });
    if (game.screen === 'admin' && !adIndexes[adCountry]) adLoad(adCountry).then(ok => { if (ok) again(); });
}

// Après un changement de réglage : le panneau (s'il est ouvert) se redessine, le clavier reste sur le choix qu'on vient de faire.
function geoLaunchRefresh() {
    if (!geoLaunchIsOpen()) return;
    const active = document.activeElement;
    const row = active && active.closest ? active.closest('[data-row]') : null;
    const rowKey = row ? row.dataset.row : null;
    glRenderRows();
    if (rowKey) {
        const kept = glSheet().querySelector('[data-row="' + rowKey + '"] [aria-pressed="true"], [data-row="' + rowKey + '"] select');
        if (kept) kept.focus({ preventScroll: true });
    }
}

function glChip(label, pressed, onPick, disabled) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'geoquiz-chip';
    btn.textContent = label;
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    if (disabled) btn.disabled = true;
    btn.onclick = onPick;
    return btn;
}

function glRow(key, chips, hint) {
    const row = document.createElement('div');
    row.className = 'gl-row';
    row.dataset.row = key;
    row.setAttribute('role', 'group');
    const title = document.createElement('h4');
    title.className = 'gl-row-title';
    title.id = 'geolaunch-row-' + key;
    title.textContent = t('geolaunch.row_' + key);
    row.setAttribute('aria-labelledby', title.id);
    row.appendChild(title);
    (Array.isArray(chips) ? chips : [chips]).forEach(part => row.appendChild(part));
    if (hint) {
        const p = document.createElement('p');
        p.className = 'gl-row-hint';
        p.textContent = hint;
        row.appendChild(p);
    }
    return row;
}

function glChipList(items) {
    const box = document.createElement('div');
    box.className = 'geoquiz-chips';
    box.append(...items);
    return box;
}

function glRenderRows() {
    const game = GeoLaunchCore.game(glGameId);
    const box = document.getElementById('geolaunch-rows');
    if (!game || !box) return;
    const choice = glChoiceNow();
    const preset = GeoHubCore.presetRows(glCtx);
    box.replaceChildren(...GeoLaunchCore.rowsInEffect(game, choice).filter(key => !preset.includes(key)).map(key => GL_ROWS[key](game, choice)).filter(Boolean));
}

// L'aide sous « Niveau » : ce que le niveau change pour ce jeu.
function glLevelHint(game, prefs) {
    const core = GeoQuizSessionCore;
    if (game.screen === 'france') {
        return frData.facts ? t('france.level_hint', { n: FranceCore.pool(frIdx(), frScope, prefs.level).length }) : '';
    }
    if (game.screen === 'admin') return t('admin.level_note');
    if (!countriesData) return '';
    const info = core.levelInfo(countriesData.facts, prefs);
    return t('geoquiz.level_' + prefs.level + '_hint', { pct: Math.round(info.share * 100), n: info.size })
        + (info.floored ? ' ' + t('geoquiz.level_floor', { min: core.MIN_POOL }) : '');
}

const GL_ROWS = {
    zone(game, choice) {
        const prefs = geoQuizPrefsNow();
        return glRow('zone', glChipList(GeoQuizSessionCore.ZONES.map(z =>
            glChip(t('geoquiz.zone_' + z.key), z.key === prefs.zone, () => geoQuizSetPref('zone', z.key)))));
    },
    area() {
        const group = (list, labelKey) => {
            const label = document.createElement('p');
            label.className = 'gl-row-sub';
            label.textContent = t(labelKey);
            return [label, glChipList(list.map(cc => glChip(t('admin.country_' + cc), cc === adCountry, () => adminSetCountry(cc))))];
        };
        const index = adIndexes[adCountry];
        const hint = index ? t('admin.country_hint', { n: index.items.length, units: t('admin.units_' + adCountry) }) : '';
        return glRow('area', group(AdminCore.COUNTRIES, 'geolaunch.area_countries').concat(group(AdminCore.CONTINENTS, 'geolaunch.area_continents')), hint);
    },
    frscope() {
        const select = document.createElement('select');
        select.className = 'tool-input';
        select.id = 'fr-scope';
        select.setAttribute('aria-labelledby', 'geolaunch-row-frscope');
        select.onchange = () => franceSetScope(select.value);
        if (frData.facts) {
            const index = frIdx();
            if (!FranceCore.scopeValid(index, frScope)) frScope = 'metro';
            const options = [['metro', t('france.scope_metro')], ['all', t('france.scope_all')]]
                .concat(index.regs.filter(r => !r.drom).map(r => [r.code, t('france.scope_region', { name: r.n })]));
            select.append(...options.map(([value, label]) => {
                const o = document.createElement('option');
                o.value = value;
                o.textContent = label;
                return o;
            }));
            select.value = frScope;
        }
        const locate = GeoLaunchCore.game(glGameId).form === 'dep_locate';
        return glRow('frscope', select, locate ? t('france.scope_note') : '');
    },
    wqscope() {
        return glRow('wqscope', glChipList(WritingQuizCore.SCOPES.map(key =>
            glChip(t('writingquiz.scope_' + key), key === wqScope, () => { wqScope = key; geoLaunchRefresh(); }))));
    },
    period() {
        return glRow('period', glChipList(CityHistoryCore.PERIODS.map(p =>
            glChip(t('cities.period_' + p.key), p.key === cityGamePeriod, () => cityGameSetPeriod(p.key)))), t('cities.period_hint'));
    },
    level(game) {
        const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
        return glRow('level', glChipList(Object.keys(GeoQuizSessionCore.LEVELS).map(k =>
            glChip(t('geoquiz.level_' + k), k === prefs.level, () => geoQuizSetPref('level', k)))), glLevelHint(game, prefs));
    },
    fillmode() {
        const index = adIndexes[adCountry];
        let hint = '';
        if (index) {
            const n = index.items.length;
            const budget = AdminCore.fillBudget(adFillMode, n);
            hint = budget === null ? t('admin.fillmode_hint_training') : t('admin.fillmode_hint', { max: budget, n: n });
            const best = adFillBestFor(adCountry, adFillMode);
            if (best) hint += ' ' + (best.complete ? t('admin.fill_best_won', { time: adClock(best.seconds), n: best.mistakes }) : t('admin.fill_best_part', { found: best.found, total: best.total }));
        }
        return glRow('fillmode', glChipList(AdminCore.FILL_MODES.map(mode =>
            glChip(t('admin.fillmode_' + mode), mode === adFillMode, () => adminSetFillMode(mode)))), hint);
    },
    answer(game, choice) {
        return glRow('answer', glChipList(GeoLaunchCore.ANSWERS.map(a =>
            glChip(t('geolaunch.answer_' + a), a === choice.answer, () => { glSetChoice('answer', a); geoLaunchRefresh(); }))),
            t('geolaunch.answer_hint_' + choice.answer));
    },
    pace(game, choice) {
        const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
        const rules = GeoLaunchCore.PACE_RULES;
        const ruleOn = game.id === 'geoquiz.mix' && rules.includes(choice.pace) && choice.players !== 'duo';
        const current = ruleOn ? choice.pace : prefs.timer;
        const chips = GeoLaunchCore.paceOptions(game, choice).map(v => glChip(t('geolaunch.pace_' + v), v === current, () => {
            glSetChoice('pace', v);
            if (typeof v === 'number') geoQuizSetPref('timer', v); else geoLaunchRefresh();
        }, !GeoLaunchCore.paceEnabled(game, v, choice)));
        let hint = typeof current === 'number' ? (current ? t('geolaunch.pace_hint_timer', { n: current }) : t('geolaunch.pace_hint_0')) : t('geolaunch.pace_hint_' + current);
        if (game.id === 'geoquiz.mix' && choice.players === 'duo') hint += ' ' + t('geolaunch.pace_hint_duo');
        return glRow('pace', glChipList(chips), hint);
    },
    length() {
        const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
        return glRow('length', glChipList(GeoQuizSessionCore.LENGTHS.map(n =>
            glChip(t('geolaunch.length_n', { n: n }), n === prefs.length, () => geoQuizSetPref('length', n)))));
    },
    players(game, choice) {
        const parts = [glChipList(GeoLaunchCore.PLAYERS.map(p =>
            glChip(t('geolaunch.players_' + p), p === choice.players, () => { glSetChoice('players', p); geoLaunchRefresh(); })))];
        if (choice.players === 'duo') {
            const names = document.createElement('div');
            names.className = 'geoquiz-duel-names';
            [1, 2].forEach(n => {
                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'tool-input';
                input.id = 'geoquiz-duel-p' + n;
                input.maxLength = 20;
                input.autocomplete = 'off';
                input.placeholder = t('geoquiz.duel_p' + n);
                input.setAttribute('aria-label', t('geoquiz.duel_p' + n + '_label'));
                input.value = glDuelNames[n - 1];
                input.oninput = () => { glDuelNames[n - 1] = input.value; };
                names.appendChild(input);
            });
            parts.push(names);
        }
        return glRow('players', parts, choice.players === 'duo' ? t('geolaunch.players_hint') : '');
    }
};

// « Jouer » : la forme qui correspond au choix, lancée par la fonction de l'écran (le panneau se ferme d'abord).
function geoLaunchPlay() {
    const game = GeoLaunchCore.game(glGameId);
    if (!game) return;
    const choice = glChoiceNow();
    const form = GeoLaunchCore.resolveForm(game, choice);
    // Les noms des joueurs du duel sont lus dans les champs du panneau par le Quiz des pays : ils restent dans le DOM, panneau fermé.
    const fn = window[game.start || GeoLaunchCore.SCREENS[game.screen]];
    glSheet().classList.add('hidden');
    document.removeEventListener('keydown', glOnKey);
    glGameId = null;
    glOpener = null;
    if (glCtx.from) geoLaunchSetHubReturn(game.screen, glCtx.from);
    if (typeof fn === 'function') fn(game.id === 'admin.fill' ? undefined : form);
}

// --- Le retour à l'écran Géographie ---------------------------------------------------------------------

// Une partie lancée depuis l'écran Géographie : « Retour » (et « Autres jeux… » en fin de partie) ramène au territoire, pas au menu
// de la collection. L'écran de la collection garde ce retour aussi, pour le cas où l'on y passe.
const GL_RETURN_SETTERS = {
    geoquiz: page => { geoQuizReturn = page; },
    cities: page => { cityGameReturn = page; },
    admin: page => { adReturn = page; },
    france: page => { frReturn = page; },
    geogames: page => { ggReturn = page; },
    writingquiz: page => { wqReturn = page; }
};

function geoLaunchSetHubReturn(screen, page) {
    glHub = { screen: screen, page: page };
    if (GL_RETURN_SETTERS[screen]) GL_RETURN_SETTERS[screen](page);
}

// Appelé quand un écran de jeux veut revenir à son menu : vrai (et l'on est revenu à l'écran Géographie) si la partie venait de là.
function geoLaunchHubBack(screen) {
    if (!glHub || glHub.screen !== screen) return false;
    const page = glHub.page;
    glHub = null;
    showScreen(page, 'back');
    if (page === 'screen-geo-area' && typeof geoAreaRender === 'function') geoAreaRender();
    if (page === 'screen-geo' && typeof geoHubRender === 'function') geoHubRender();
    return true;
}

// --- Les aperçus : js/app/geo-previews.js (un par jeu). Ici, les 13 régions de la métropole qu'ils dessinent (contours simplifiés,
// boîte de 100 de large, la même que les départements de js/geoHubShapes.js).
const GL_FR = {"11":"M52.6 20.3L56.5 20.1L59.2 24.8L58.2 27.1L55.7 27.4L54.2 29.6L51.8 29.6L51.4 27.8L48.5 28.1L44.9 20.7L46.6 18.8Z","24":"M54.6 35.6L55.8 42.4L50.5 46.4L43.4 47L39.8 41L37.3 41.4L35.5 39.1L36.7 34.8L39.3 34L40.8 31.5L40.3 27.8L41.7 25.8L40.6 24.3L44.1 23.4L45 21.7L48.5 28.1L50.9 27.7L52 29.7L55.6 29.6L56.3 31.2L54.4 33.3Z","27":"M59.7 43.2L58.5 44.2L55.6 42.7L54.4 33.6L56.3 31.2L55 29.3L55.7 27.4L58.8 27.3L61.5 31.5L67.5 30.8L70.6 35.1L73.6 34L76.6 30.7L82.7 33.6L83.3 35.8L81.6 37.2L82.9 37.4L78.6 41.4L74.9 47.9L72.1 48L70.3 45.6L68.5 45.5L67.4 48.8L66.6 47.6L62 48.8L62.1 46Z","28":"M27.6 17.6L34.5 18.2L37.4 16.8L35.6 16.1L36.4 14.2L44.5 10.6L47.2 13.7L47.2 18.7L45 20.5L44.4 23.1L40.6 24.3L41.7 25.8L40.3 29.1L37.2 26.2L34.8 27.2L33.7 25.4L30 26.6L25.1 26.1L24.4 18.8L22 14L26.6 14.3Z","32":"M62.5 17.1L59.8 18L60.5 19.6L58.5 22.7L56.3 20.1L46.9 19.3L47.2 13.7L44.5 10.6L46.5 9.5L45.8 2.7L52.3 0.6L54.1 4.3L56.4 3.6L60.2 8.3L63.6 8.6L63.8 13.7Z","44":"M63.7 11.7L68.1 9.8L67.9 13.3L72.1 16.2L77.4 16.1L80.7 19.5L85.4 19.3L90.7 21.3L87.9 25.1L85.7 36L83.6 36.4L82.5 33.5L76.6 30.7L73.6 34L70.6 35.1L67.5 30.8L61.5 31.5L58.3 27.4L59.2 24.8L58.1 23.5L60.5 19.6L59.8 18L62.4 17.6Z","52":"M18.5 36.3L25.2 32.5L26.7 33.1L28.2 31L28 25.9L30 26.6L33.7 25.4L34.8 27.2L37.2 26.2L41.3 29.5L39.3 34L36.7 34.8L34.8 39.8L29.1 41L31 44.5L30.8 47.4L27 47.9L22.9 45.7L20.7 42.5L21.8 40.5L20.1 39.4L20.4 38L18.1 37.9Z","53":"M10.4 24.5L11.3 22.8L14.2 22.4L16.9 26L19.5 24.3L22 25.6L22.4 24.1L25.5 26.4L27.9 25.9L28.2 31L26.7 33.1L21.1 34.3L20.6 35.9L16.2 36L16.5 34.5L14 36.1L13.8 33.5L13.4 34.4L8.2 31.9L5.7 32.9L3.3 30.3L6.2 29.9L4.4 29.3L4.4 27.6L6.6 28L2.9 27.7L3.2 25.5L8.2 23.8Z","75":"M44.7 47.1L47.3 46.1L51.9 47.8L52.2 56.6L51 56.4L49.5 60.5L44.7 60.3L41 68.9L33.6 71.2L33.3 74L35.3 76.6L33 81.6L31.3 82.1L26.5 78.8L25.4 79.5L25.8 77.5L23 76.3L25.3 73.9L27.1 63.7L28.3 63.8L27.3 62.6L26.6 64L27.3 55.8L28 54.9L31.1 60L29.7 55.9L26.8 53.4L27.5 47.5L31.5 46.8L29.1 41L35.3 39L37.3 41.4L39.8 41L41.3 44.7Z","76":"M47.2 84.2L39.9 81.4L39.7 83L37.1 83.2L33 81.5L35.3 76.6L33.3 74L33.6 71.2L41 68.9L41.8 64.8L45.5 59.9L49.1 60.6L50 64.1L51.9 63.8L53.6 61L55.3 63.9L56.4 61.3L59.8 61.6L62.5 67.1L66.9 68.1L67.9 70.3L66.4 73.2L56.6 78.4L55.6 83.2L56.6 85.5L48.8 86.3Z","84":"M67.4 48.8L68.5 45.5L70.3 45.6L72.1 48L76.3 46.5L75.4 49.3L77.5 48.4L77.7 47L80.6 46.5L82.7 51L81.1 53.3L83.7 56.4L83.4 57.8L79 59.8L77.2 59.3L78.1 61.8L75.5 62.1L71.8 66L73.5 68.7L70.1 67.1L62.5 67.1L61.1 62.6L58.6 62.2L57.8 60.7L55.3 63.9L53.6 61L51.9 63.8L49.8 63.9L49.1 60.6L51 56.4L52.2 56.6L51.3 52.2L52.8 50.8L50.6 46.1L53.5 43.2L58.5 44.2L59.7 43.2L62.1 46L61.4 48.5L64.1 49L66.6 47.6Z","93":"M82.1 63.8L82.5 67.9L87.1 68.5L87.3 69.5L85.6 72.6L80.6 76L79.9 78.4L74.5 79.5L71.2 77.9L71.1 76.5L63.7 75.5L67.9 70.3L66.6 66.9L73.5 68.7L71.8 66L75.5 62.1L78.1 61.8L77.4 59.1L79.8 59.2L82.5 61.9Z","94":"M98.7 91.2L97.4 96L95.2 94.7L92.9 86.4L94.7 83.9L98.1 83L98.4 79.9L99.7 87.1Z"};
