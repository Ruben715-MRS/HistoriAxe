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

// Les silhouettes du monde, une fois pour toutes : les tuiles et les cartes les reprennent par <use>, pays par pays.
function geoHubEnsureDefs() {
    if (geoHubEl('geohub-defs') || typeof GEO_HUB_SHAPES === 'undefined') return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.id = 'geohub-defs';
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    const paths = Object.keys(GEO_HUB_SHAPES.world).map(k => '<path id="geohub-w-' + k + '" d="' + GEO_HUB_SHAPES.world[k][1] + '"/>')
        .concat(Object.keys(GEO_HUB_SHAPES.countries).map(k => '<path id="geohub-k-' + k + '" d="' + GEO_HUB_SHAPES.countries[k] + '"/>'));
    svg.innerHTML = '<defs>' + paths.join('') + '</defs>';
    document.body.appendChild(svg);
}

// --- La maîtrise -------------------------------------------------------------------------------------------
// Les pays : la maîtrise du Quiz des pays (nourrie aussi par les États des continents de Régions du monde). Les départements, les régions
// et les zones des pays détaillés : js/geoMasteryCore.js. Les niveaux deviennent des classes de couleur (geohub-m-mastered…).

function geoHubCountryLevel(state, id) {
    return GeoQuizSessionCore.masteryOf(state.countries[id]);
}

// Les pays d'une zone du Quiz des pays ; null tant que les pays ne sont pas chargés.
function geoHubZoneIds(zone) {
    if (!countriesData || !zone) return null;
    return GeoQuizSessionCore.zoneCountries(countriesData.facts, zone).map(c => c.id);
}

// { mastered, learning, weak, new, total } d'une page ; null si on ne peut pas encore compter.
function geoHubCounts(p) {
    if (p.group === 'world') {
        const ids = geoHubZoneIds(p.ctx.zone);
        if (!ids) return null;
        const state = geoQuizStateLoad();
        const out = { mastered: 0, learning: 0, weak: 0, new: 0, total: ids.length };
        ids.forEach(id => { out[geoHubCountryLevel(state, id)]++; });
        return out;
    }
    if (p.id === 'france') return GeoMasteryCore.counts(geoMasteryLoad(), 'fr-dep');
    if (p.group === 'detail') return GeoMasteryCore.counts(geoMasteryLoad(), p.ctx.area);
    return null;
}

function geoHubLine(p) {
    if (p.group === 'theme') return t('geohub.sub_' + p.id);
    const c = geoHubCounts(p);
    if (!c) return '';
    return t(p.group === 'world' ? 'geohub.mastery' : 'geohub.mastery_' + p.id, { m: c.mastered, n: c.total });
}

function geoHubBar(p) {
    if (p.group === 'theme') return null;
    const c = geoHubCounts(p);
    const bar = document.createElement('span');
    bar.className = 'geohub-bar';
    const fill = document.createElement('i');
    fill.style.width = c && c.total ? Math.round(100 * c.mastered / c.total) + '%' : '0%';
    bar.appendChild(fill);
    return bar;
}

// La carte d'une page, colorée selon la maîtrise : le monde ou un continent (ses pays, les autres en gris), la France par départements, un
// pays détaillé sur son voisinage (ses zones se colorent sur la page du pays, une fois ses contours chargés : geoAreaDetailMap), l'icône d'un thème.
function geoHubShape(p, opts) {
    const plain = opts && opts.plain;
    const label = opts && opts.label;
    const open = vb => '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" ' + (label ? 'role="img" aria-label="' + escapeHtml(label) + '"' : 'aria-hidden="true"') + ' focusable="false">';
    if (p.group === 'world') {
        const own = GEO_HUB_CONT[p.id];
        const state = plain ? null : geoQuizStateLoad();
        return open(GEO_HUB_VIEW[p.id]) + Object.keys(GEO_HUB_SHAPES.world).map(id => {
            const inside = !own || GEO_HUB_SHAPES.world[id][0] === own;
            const cls = plain ? 'geohub-land is-on' : inside ? 'geohub-land geohub-m-' + geoHubCountryLevel(state, id) : 'geohub-land';
            return '<use href="#geohub-w-' + id + '" class="' + cls + '"/>';
        }).join('') + '</svg>';
    }
    if (p.id === 'france') {
        const state = geoMasteryLoad();
        return '<svg viewBox="-2 -2 104 100" preserveAspectRatio="xMidYMid meet" ' + (label ? 'role="img" aria-label="' + escapeHtml(label) + '"' : 'aria-hidden="true"') + ' focusable="false">'
            + Object.keys(GEO_HUB_SHAPES.frdep).map(code => '<path d="' + GEO_HUB_SHAPES.frdep[code] + '" class="geohub-land geohub-fr geohub-m-'
                + GeoMasteryCore.levelOf(state, 'fr-dep', code) + '" data-code="' + code + '"/>').join('') + '</svg>';
    }
    if (p.group === 'detail') {
        return open(GEO_HUB_VIEW[p.id]) + Object.keys(GEO_HUB_SHAPES.world).map(id => '<use href="#geohub-w-' + id + '" class="geohub-land"/>').join('')
            + '<use href="#geohub-k-' + GEO_HUB_COUNTRY[p.id] + '" class="geohub-land is-on geohub-country"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" class="geohub-theme-icon" aria-hidden="true" focusable="false">' + GEO_HUB_THEME_ICONS[p.id] + '</svg>';
}

// La page d'un pays détaillé : ses zones (États, Länder…) dessinées d'après les contours de Régions du monde, chargés à la demande.
function geoAreaDetailMap(p, label) {
    const index = adIndexes[p.ctx.area];
    if (!index) return null;
    const near = index.items.filter(it => !it.far);
    const feature = id => index.features.find(f => f.properties.id === id);
    const frame = AdminCore.frameOf(near.map(it => feature(it.id).geometry), 0.03);
    const vb = AdminCore.viewBoxOf(frame);
    const state = geoMasteryLoad();
    return '<svg viewBox="0 0 ' + vb.w + ' ' + vb.h + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + escapeHtml(label) + '" focusable="false">'
        + near.map(it => '<path d="' + AdminCore.pathOf(feature(it.id).geometry, frame) + '" fill-rule="evenodd" class="geohub-land geohub-zone geohub-m-'
            + GeoMasteryCore.levelOf(state, p.ctx.area, it.id) + '" data-id="' + it.id + '"/>').join('') + '</svg>';
}

// La légende : les quatre niveaux, avec leur nombre.
function geoAreaLegend(c) {
    const box = document.createElement('div');
    box.className = 'geoarea-legend';
    GeoMasteryCore.LEVELS.forEach(level => {
        const item = document.createElement('span');
        item.className = 'geoarea-legend-item';
        const dot = document.createElement('i');
        dot.className = 'geohub-m-' + level;
        dot.setAttribute('aria-hidden', 'true');
        item.append(dot, document.createTextNode(t('geohub.legend_' + level) + (c ? ' · ' + c[level] : '')));
        box.appendChild(item);
    });
    return box;
}

// --- L'écran Géographie ------------------------------------------------------------------------------

// L'onglet Géographie (js/app/tabs.js).
function openGeoHub() {
    showScreen('screen-geo', 'forward');
    geoHubRender();
    if (!countriesData && typeof countriesLoad === 'function') countriesLoad().then(ok => { if (ok) geoHubRender(); });
}

function geoHubRender() {
    geoHubEnsureDefs();
    geoHubRenderDaily();
    // « Mon passeport » signale un costume à choisir (un tampon obtenu pas encore récompensé).
    const passportBtn = geoHubEl('geohub-passport-btn');
    if (passportBtn) {
        const due = GeoMasteryCore.giftsDue(geoMasteryLoad(), geoPassportStamps().filter(st => st.earned).map(st => st.entry.id)).length;
        passportBtn.textContent = t('geohub.passport_btn') + (due ? ' · 🎁 ' + due : '');
        passportBtn.classList.toggle('has-gift', due > 0);
    }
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
    if (map && !map.firstChild) map.innerHTML = geoHubShape(GeoHubCore.page('world'), { plain: true });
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
    // Sous le titre : la part maîtrisée (pour la France, les départements puis les régions) ; un thème garde sa description.
    let sub = p.group === 'theme' ? t('geohub.sub_' + p.id) : (geoHubLine(p) || t('geohub.sub_world_loading'));
    if (p.id === 'france') {
        const regs = GeoMasteryCore.counts(geoMasteryLoad(), 'fr-reg');
        sub += ' · ' + t('geohub.mastery_france_regs', { m: regs.mastered, n: regs.total });
    }
    geoHubEl('geoarea-sub').textContent = sub;
    const map = geoHubEl('geoarea-map');
    map.className = 'geoarea-map geoarea-map-' + p.group;
    const mapLabel = t('geohub.map_label', { name: name });
    map.removeAttribute('aria-hidden');
    if (p.group === 'theme') map.setAttribute('aria-hidden', 'true');
    // Un pays détaillé (pas la France, dessinée par départements) : ses zones, d'après les contours de Régions du monde chargés à la demande.
    const zones = p.group === 'detail' && p.ctx.area;
    map.innerHTML = (zones && geoAreaDetailMap(p, mapLabel)) || geoHubShape(p, { label: mapLabel });
    if (zones && !adIndexes[p.ctx.area]) adLoad(p.ctx.area).then(ok => { if (ok && geoAreaId === p.id) geoAreaRender(); });
    const bar = geoHubBar(p);
    const head = [];
    if (bar) head.push(bar);
    if (p.group !== 'theme') head.push(geoAreaLegend(geoHubCounts(p)));
    geoHubEl('geoarea-bar').replaceChildren(...head);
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
    else btn.onclick = () => geoLaunchOpen(it.game, btn, Object.assign({}, ctx, it.ctx || {}));
    return btn;
}

// --- Le passeport ---------------------------------------------------------------------------------------
// Un tampon par territoire (les pays du monde et de chaque continent, les départements de France, les zones des cinq pays détaillés : douze)
// quand 80 % en est maîtrisé (GeoMasteryCore.stampOf). Les autres tampons attendent, en pointillé, avec la part déjà maîtrisée.
const GEO_PASSPORT = [
    { id: 'world', page: 'world', kind: 'countries' }, { id: 'europe', page: 'europe', kind: 'countries' }, { id: 'africa', page: 'africa', kind: 'countries' },
    { id: 'asia', page: 'asia', kind: 'countries' }, { id: 'americas', page: 'americas', kind: 'countries' }, { id: 'oceania', page: 'oceania', kind: 'countries' },
    { id: 'fr-dep', page: 'france', kind: 'fr-dep' },
    { id: 'us', page: 'us', kind: 'us' }, { id: 'ca', page: 'ca', kind: 'ca' }, { id: 'de', page: 'de', kind: 'de' }, { id: 'it', page: 'it', kind: 'it' }, { id: 'cn', page: 'cn', kind: 'cn' }
];

function geoPassportStamps() {
    const mastery = geoMasteryLoad();
    return GEO_PASSPORT.map(entry => {
        let c;
        if (entry.kind === 'countries') c = geoHubCounts(GeoHubCore.page(entry.page)) || { mastered: 0, total: 0 };
        else c = GeoMasteryCore.counts(mastery, entry.kind);
        return Object.assign({ entry: entry }, GeoMasteryCore.stampOf(c.mastered, c.total));
    });
}

function openGeoPassport() {
    showScreen('screen-geo-passport', 'forward');
    geoPassportRender();
    if (!countriesData && typeof countriesLoad === 'function') countriesLoad().then(ok => { if (ok) geoPassportRender(); });
}

function geoPassportBack() { showScreen('screen-geo', 'back'); geoHubRender(); }

function geoPassportRender() {
    const list = geoHubEl('geopassport-stamps');
    if (!list) return;
    const stamps = geoPassportStamps();
    geoHubEl('geopassport-sub').textContent = t('geohub.passport_count', { n: stamps.filter(s => s.earned).length, total: stamps.length });
    geoPassportRenderGift(stamps);
    list.replaceChildren(...stamps.map((s, i) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'geopassport-stamp' + (s.earned ? ' is-earned' : '') + ' geopassport-tint-' + (i % 3);
        btn.dataset.stamp = s.entry.id;
        const name = document.createElement('strong');
        name.textContent = t('geohub.page_' + s.entry.page);
        const kind = document.createElement('small');
        kind.textContent = t('geohub.stamp_' + (s.entry.kind === 'countries' ? 'countries' : s.entry.kind));
        const pct = document.createElement('span');
        pct.className = 'geopassport-pct';
        pct.textContent = s.earned ? t('geohub.stamp_earned') : Math.floor(s.share * 100) + ' %';
        btn.append(name, kind, pct);
        btn.setAttribute('aria-label', name.textContent + ', ' + kind.textContent + ' : ' + (s.earned ? t('geohub.stamp_earned') : t('geohub.stamp_progress', { m: s.mastered, n: s.total })));
        btn.onclick = () => openGeoArea(s.entry.page);
        li.appendChild(btn);
        return li;
    }));
}

// --- Un tampon, un costume de Clio ---------------------------------------------------------------------------
// Chaque tampon obtenu offre un costume, au choix du joueur parmi ceux du Chemin qu'il n'a pas encore (même d'un monde pas encore atteint) ;
// les costumes de fête restent ceux de leur fête. Le tampon récompensé est noté (GeoMasteryCore.markGift) : il n'offre qu'un costume.
function geoPassportRenderGift(stamps) {
    const box = geoHubEl('geopassport-gift');
    if (!box || typeof RewardsCore === 'undefined') return;
    const due = GeoMasteryCore.giftsDue(geoMasteryLoad(), stamps.filter(s => s.earned).map(s => s.entry.id));
    box.classList.toggle('hidden', due.length === 0);
    if (!due.length) return;
    const state = rewardsState();
    const free = RewardsCore.costumes().filter(item => !state.owned.includes(item.id));
    geoHubEl('geopassport-gift-title').textContent = free.length ? t('geohub.gift_title', { n: due.length }) : t('geohub.gift_none');
    geoHubEl('geopassport-costumes').replaceChildren(...free.map(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'geopassport-costume';
        btn.dataset.costume = item.id;
        const art = document.createElement('span');
        art.className = 'geopassport-costume-art';
        art.setAttribute('aria-hidden', 'true');
        if (typeof ClioArt !== 'undefined' && ClioArt.hasCostume(item.world)) art.innerHTML = ClioArt.front('repos', { costume: item.world });
        else art.textContent = item.emoji;
        const name = document.createElement('span');
        name.textContent = rewardsCostumeName(item);
        btn.append(art, name);
        btn.onclick = () => geoPassportChooseCostume(due[0], item);
        return btn;
    }));
}

function geoPassportChooseCostume(stampId, item) {
    const res = RewardsCore.grant(rewardsState(), item.id);
    if (!res.ok) return;
    rewardsCommit(res.state);
    geoMasterySave(GeoMasteryCore.markGift(geoMasteryLoad(), stampId));
    if (typeof showToast === 'function') showToast(t('geohub.gift_done', { name: rewardsCostumeName(item) }));
    geoPassportRender();
}
