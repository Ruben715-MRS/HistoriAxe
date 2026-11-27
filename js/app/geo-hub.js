// =========================================================================
// === ÉCRAN GÉOGRAPHIE : les territoires (Où ?), leurs sujets (Quoi ?), les façons de jouer (Comment ?) ===
// =========================================================================
//
// Deux écrans :
//   - #screen-geo : le défi géo du jour, puis le monde et ses continents, les pays détaillés (la France en tête), les thèmes sans frontières,
//     l'atlas et, en bas, les six collections de jeux d'avant (Quiz des pays, Villes du monde…) pour qui les cherche ;
//   - #screen-geo-area : un territoire ou un thème, sa carte et la part maîtrisée, puis ses sujets, chacun avec ses façons de jouer.
// Toucher une façon de jouer ouvre le panneau de lancement (js/app/geo-launch.js) avec le territoire déjà réglé ; la partie finie,
// « Retour » ramène au territoire. Le catalogue est dans js/geoHubCore.js ; les silhouettes des tuiles dans js/geoHubShapes.js.

let geoHubReturn = 'screen-arcade';
let geoAreaId = 'world';

// Le cadre (x = longitude, y = −latitude) de chaque tuile du monde et des pays détaillés.
const GEO_HUB_VIEW = {
    world: '-168 -78 356 134', europe: '-24 -71 66 37', africa: '-20 -38 74 75', asia: '26 -60 122 72', americas: '-168 -74 136 132', oceania: '110 -4 72 54',
    us: '-126 -50 60 27', ca: '-142 -72 92 32', de: '5 -55.5 11 8.8', it: '6 -47.5 13 11.2', cn: '72 -54 64 36'
};
const GEO_HUB_CONT = { europe: 'eu', africa: 'af', asia: 'as', americas: 'am', oceania: 'oc' };
const GEO_HUB_COUNTRY = { us: 'USA', ca: 'CAN', de: 'DEU', it: 'ITA', cn: 'CHN' };
const GEO_HUB_THEME_ICONS = {
    relief: '<path d="M2.5 19.5 9 8l3.5 6 2.5-4 6.5 9.5z"/><path d="M7.4 10.8 9 12l1.6-1.2"/>',
    time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    past: '<path d="M4 20h16M5 20V9M9.5 20V9M14.5 20V9M19 20V9M3 9h18L12 4z"/>',
    writing: '<path d="M4 20c3-1 4-3 5-6l6.5-9.5a2.1 2.1 0 0 1 3.5 2.3L12.5 16c-2 2.5-5 3.4-8.5 4z"/><path d="M14.5 6.5l3 2"/>'
};

function geoHubEl(id) { return document.getElementById(id); }

// Les silhouettes du monde, une fois pour toutes : les tuiles les reprennent par <use>.
function geoHubEnsureDefs() {
    if (geoHubEl('geohub-defs') || typeof GEO_HUB_SHAPES === 'undefined') return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.id = 'geohub-defs';
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    const paths = Object.keys(GEO_HUB_SHAPES.continents).map(k => '<path id="geohub-c-' + k + '" d="' + GEO_HUB_SHAPES.continents[k] + '"/>')
        .concat(Object.keys(GEO_HUB_SHAPES.countries).map(k => '<path id="geohub-k-' + k + '" d="' + GEO_HUB_SHAPES.countries[k] + '"/>'));
    svg.innerHTML = '<defs>' + paths.join('') + '</defs>';
    document.body.appendChild(svg);
}

// La silhouette d'une page : le monde (son continent en couleur), un pays détaillé sur son voisinage, la France par régions, ou l'icône d'un thème.
function geoHubShape(p) {
    const open = vb => '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">';
    const all = cls => Object.keys(GEO_HUB_SHAPES.continents).map(k => '<use href="#geohub-c-' + k + '" class="' + cls(k) + '"/>').join('');
    if (p.group === 'world') {
        const own = GEO_HUB_CONT[p.id];
        return open(GEO_HUB_VIEW[p.id]) + all(k => !own || k === own ? 'geohub-land is-on' : 'geohub-land') + '</svg>';
    }
    if (p.id === 'france') {
        return '<svg viewBox="-2 -2 104 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">'
            + Object.keys(GL_FR).map(code => '<path d="' + GL_FR[code] + '" class="geohub-land is-on geohub-fr"/>').join('') + '</svg>';
    }
    if (p.group === 'detail') {
        return open(GEO_HUB_VIEW[p.id]) + all(() => 'geohub-land') + '<use href="#geohub-k-' + GEO_HUB_COUNTRY[p.id] + '" class="geohub-land is-on geohub-country"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" class="geohub-theme-icon" aria-hidden="true" focusable="false">' + GEO_HUB_THEME_ICONS[p.id] + '</svg>';
}

// La part maîtrisée des pays d'une zone (Quiz des pays : chaque réponse nourrit la maîtrise du pays) ; null tant que les pays ne sont pas chargés.
function geoHubMastery(zone) {
    if (!countriesData || !zone) return null;
    const core = GeoQuizSessionCore;
    const state = geoQuizStateLoad();
    const ids = core.zoneCountries(countriesData.facts, zone).map(c => c.id);
    const mastered = ids.filter(id => state.countries[id] && core.masteryOf(state.countries[id]) === 'mastered').length;
    return { mastered: mastered, total: ids.length };
}

function geoHubLine(p) {
    if (p.group === 'world') {
        const m = geoHubMastery(p.ctx.zone);
        return m ? t('geohub.mastery', { m: m.mastered, n: m.total }) : '';
    }
    return t('geohub.sub_' + p.id);
}

function geoHubBar(p) {
    if (p.group !== 'world') return null;
    const m = geoHubMastery(p.ctx.zone);
    const bar = document.createElement('span');
    bar.className = 'geohub-bar';
    const fill = document.createElement('i');
    fill.style.width = m && m.total ? Math.round(100 * m.mastered / m.total) + '%' : '0%';
    bar.appendChild(fill);
    return bar;
}

// --- L'écran Géographie ------------------------------------------------------------------------------

function openGeoHub(from) {
    if (from) geoHubReturn = from;
    showScreen('screen-geo', 'forward');
    geoHubRender();
    if (!countriesData && typeof countriesLoad === 'function') countriesLoad().then(ok => { if (ok) geoHubRender(); });
}

function geoHubBack() { showScreen(geoHubReturn, 'back'); }

function geoHubRender() {
    geoHubEnsureDefs();
    geoHubRenderDaily();
    ['world', 'detail', 'theme'].forEach(group => {
        const box = geoHubEl('geohub-' + group);
        if (!box) return;
        box.replaceChildren(...GeoHubCore.pagesOf(group).map(p => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'geohub-tile geohub-tile-' + group + (p.id === 'france' ? ' is-france' : '');
            btn.dataset.page = p.id;
            const map = document.createElement('span');
            map.className = 'geohub-map';
            map.innerHTML = geoHubShape(p);
            const text = document.createElement('span');
            text.className = 'geohub-tile-text';
            const name = document.createElement('strong');
            name.textContent = t('geohub.page_' + p.id);
            const line = document.createElement('small');
            line.textContent = geoHubLine(p);
            text.append(name);
            const bar = geoHubBar(p);
            if (bar) text.append(bar);
            text.append(line);
            btn.append(map, text);
            btn.onclick = () => openGeoArea(p.id);
            return btn;
        }));
    });
}

// Le défi géo du jour : le Quiz géographique du jour, avec la série.
function geoHubRenderDaily() {
    const btn = geoHubEl('geohub-daily');
    if (!btn) return;
    const core = GeoQuizSessionCore;
    const state = geoQuizStateLoad();
    const done = state.daily[geoQuizToday()];
    const streak = core.dailyStreak(state, geoQuizToday());
    geoHubEl('geohub-daily-title').textContent = done ? t('geohub.daily_done', { score: done.score }) : t('geohub.daily_title');
    geoHubEl('geohub-daily-line').textContent = streak > 0 ? t('geoquiz.daily_streak', { n: streak }) : t('geohub.daily_line');
    const map = geoHubEl('geohub-daily-map');
    if (map && !map.firstChild) map.innerHTML = geoHubShape(GeoHubCore.page('world'));
}

// Le défi du jour, les pays faibles, la maîtrise et les scores du Quiz des pays : la partie finie, « Retour » ramène ici.
function geoHubDaily() {
    geoLaunchSetHubReturn('geoquiz', 'screen-geo');
    startGeoQuizDailyFrom('screen-geo');
}

function geoHubWeak() {
    geoQuizReturn = 'screen-geo';
    geoLaunchSetHubReturn('geoquiz', 'screen-geo');
    startGeoQuizForm('weak');
}

function geoHubQuizPanel(panel) {
    openGeoQuizMenu('screen-geo');
    geoLaunchSetHubReturn('geoquiz', 'screen-geo');
    if (panel === 'mastery') geoQuizShowMastery(); else geoQuizShowScores();
}

// --- Un territoire ou un thème -------------------------------------------------------------------------

function openGeoArea(id) {
    if (!GeoHubCore.page(id)) return;
    geoAreaId = id;
    showScreen('screen-geo-area', 'forward');
    geoAreaRender();
}

function geoAreaBack() { showScreen('screen-geo', 'back'); geoHubRender(); }

function geoAreaRender() {
    const p = GeoHubCore.page(geoAreaId);
    if (!p) return;
    geoHubEnsureDefs();
    const name = t('geohub.page_' + p.id);
    geoHubEl('geoarea-title').textContent = name;
    geoHubEl('geoarea-sub').textContent = p.group === 'world' ? (geoHubLine(p) || t('geohub.sub_world_loading')) : t('geohub.sub_' + p.id);
    const map = geoHubEl('geoarea-map');
    map.className = 'geoarea-map geoarea-map-' + p.group;
    map.innerHTML = geoHubShape(p);
    const bar = geoHubBar(p);
    geoHubEl('geoarea-bar').replaceChildren(...(bar ? [bar] : []));
    const ctx = Object.assign({ from: 'screen-geo-area', where: name }, p.ctx);
    const cards = p.subjects.map(s => {
        const card = document.createElement('section');
        card.className = 'geoarea-subject';
        const h = document.createElement('h3');
        h.textContent = t('geohub.subject_' + s.key + (s.key === 'zones' ? '_' + p.id : ''));
        const pills = document.createElement('div');
        pills.className = 'geoarea-pills';
        s.items.forEach(it => pills.appendChild(geoAreaPill(it, ctx)));
        card.append(h, pills);
        return card;
    });
    if (p.mix) {
        const card = document.createElement('section');
        card.className = 'geoarea-subject geoarea-mix';
        const h = document.createElement('h3');
        h.textContent = t('geolaunch.verb_melanger');
        const pills = document.createElement('div');
        pills.className = 'geoarea-pills';
        pills.appendChild(geoAreaPill({ game: p.mix, label: 'mix' }, ctx));
        card.append(h, pills);
        cards.push(card);
    }
    geoHubEl('geoarea-subjects').replaceChildren(...cards);
    if (p.group === 'world' && !countriesData && typeof countriesLoad === 'function') countriesLoad().then(ok => { if (ok && geoAreaId === p.id) geoAreaRender(); });
}

// Une façon de jouer : l'icône de son verbe, et son nom (ou un libellé court quand deux jeux du sujet ont le même verbe).
function geoAreaPill(it, ctx) {
    const verb = it.game ? GeoLaunchCore.game(it.game).verb : it.verb;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'geoarea-pill';
    if (it.game) btn.dataset.game = it.game;
    btn.innerHTML = glIcon(verb);
    const label = document.createElement('span');
    label.textContent = it.label ? t('geohub.pill_' + it.label) : t('geolaunch.verb_' + verb);
    btn.appendChild(label);
    if (it.open === 'physical') btn.onclick = () => openPhysicalGame('screen-geo-area');
    else btn.onclick = () => geoLaunchOpen(it.game, btn, ctx);
    return btn;
}
