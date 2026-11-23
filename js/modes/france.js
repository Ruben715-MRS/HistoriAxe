// =========================================================================
// === RÉGIONS ET DÉPARTEMENTS DE FRANCE (écran de jeu, depuis la carte de la Salle de jeux « Jeux géographiques ») ===
// =========================================================================
// Sept formes de dix questions tirées par FranceCore (js/franceCore.js) à partir de assets/geo/france*.json :
//   - « Touchez le département (la région) » : une carte de France muette (MapLibre), le clic est jugé par FranceCore (dedans : 100 points ; à côté : un peu) ;
//   - « Quel est ce département (cette région) ? » : un contour en couleur sur la carte de France (SVG), quatre noms ;
//   - numéros (« Quel département porte le 56 ? », « Quel est le numéro de… ? »), préfectures, région d'un département : des QCM.
// Les réglages sont ceux du Quiz des pays pour la difficulté et le chrono (mêmes choix, même enregistrement ; js/modes/geoquiz.js), plus une portée
// propre à ce jeu (métropole, avec l'outre-mer, ou une seule région). Les jeux de carte ne portent que sur la métropole : l'outre-mer est trop loin.
// Même bonus de vitesse que les autres jeux de cartes (CityGameCore.withSpeed). Rien n'est enregistré, sauf la portée. Tout ce qui vient des données
// passe par textContent ou setAttribute, jamais par du HTML.

const FR_ROUNDS = 10;
const FR_SVG = 'http://www.w3.org/2000/svg';
const FR_SCOPE_KEY = 'historiaxe_france_scope';
const FR_METRO_BOUNDS = [[-5.8, 41.0], [10.2, 51.4]];
const FR_URLS = { facts: 'assets/geo/france.json', deps: 'assets/geo/france-departements.json', regs: 'assets/geo/france-regions.json' };
const FR_NEEDS = {
    dep_locate: ['facts', 'deps', 'map'], reg_locate: ['facts', 'regs', 'map'],
    dep_shape: ['facts', 'deps'], reg_shape: ['facts', 'regs'],
    dep_code: ['facts'], dep_pref: ['facts'], dep_region: ['facts']
};

let frData = {};                  // facts (index), deps et regs (FeatureCollection)
let frLoading = {};
let frForm = 'dep_locate';
let frScope = 'metro';
let frReturn = 'screen-arcade';
let frQuestions = [];
let frIndex = 0;
let frScore = 0;
let frAnswered = false;
let frSeconds = 0;
let frTimerId = null;
let frTimerStart = 0;
let frMap = null;
let frMapReady = false;
let frMapQueue = [];
let frMapLevel = null;            // 'dep' ou 'reg' : les contours actuellement posés sur la carte
let frFrames = {};
let frPaths = {};

function frEl(id) { return document.getElementById('fr-' + id); }

// --- Les données ------------------------------------------------------------------------------------

function frLoadOne(key) {
    if (frData[key]) return Promise.resolve(true);
    if (!frLoading[key]) {
        frLoading[key] = fetch(FR_URLS[key]).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(d => { frData[key] = key === 'facts' ? { index: FranceCore.makeIndex(d), raw: d } : d; return true; })
            .catch(() => { frLoading[key] = null; return false; });
    }
    return frLoading[key];
}

function frLoadNeeds(form) {
    return Promise.all(FR_NEEDS[form].map(key => key === 'map' ? atlasLoadLibrary() : frLoadOne(key)));
}

function frIdx() { return frData.facts.index; }
function frFeatures(level) { return (level === 'reg' ? frData.regs : frData.deps).features; }
function frFeature(level, code) { return frFeatures(level).find(f => f.properties.id === code); }
function frName(level, code) { return (level === 'reg' ? frIdx().reg(code) : frIdx().dep(code)).n; }

// --- Le menu ----------------------------------------------------------------------------------------

function openFranceMenu(from) {
    if (from) frReturn = from;
    try { const saved = localStorage.getItem(FR_SCOPE_KEY); if (saved) frScope = saved; } catch (e) { /* stockage indisponible : portée par défaut */ }
    showScreen('screen-france', 'forward');
    franceRenderSettings();
    frShowPanel('menu');
    frLoadOne('facts').then(ok => { if (ok) franceRenderSettings(); });
}

// La portée (liste déroulante), la difficulté et le chrono (puces du Quiz des pays).
function franceRenderSettings() {
    if (!frEl('level')) return;
    const prefs = geoQuizPrefsNow();
    const core = GeoQuizSessionCore;
    geoQuizFillChips('fr-level', Object.keys(core.LEVELS).map(k => ({ value: k, label: t('geoquiz.level_' + k) })), 'level', prefs.level);
    geoQuizFillChips('fr-timer-choice', core.TIMERS.map(s => ({ value: s, label: t('geoquiz.timer_' + s) })), 'timer', prefs.timer);
    const select = frEl('scope');
    if (frData.facts) {
        const index = frIdx();
        if (!FranceCore.scopeValid(index, frScope)) frScope = 'metro';
        const options = [['metro', t('france.scope_metro')], ['all', t('france.scope_all')]]
            .concat(index.regs.filter(r => !r.drom).map(r => [r.code, t('france.scope_region', { name: r.n })]));
        select.replaceChildren(...options.map(([value, label]) => {
            const o = document.createElement('option');
            o.value = value;
            o.textContent = label;
            return o;
        }));
        select.value = frScope;
        const n = FranceCore.pool(index, frScope, prefs.level).length;
        frEl('level-hint').textContent = t('france.level_hint', { n: n });
    } else {
        frEl('level-hint').textContent = '';
    }
}

function franceSetScope(value) {
    frScope = value;
    try { localStorage.setItem(FR_SCOPE_KEY, value); } catch (e) { /* sans importance */ }
    franceRenderSettings();
}

function frShowPanel(which) {
    frStopTimer();
    frEl('menu').classList.toggle('hidden', which !== 'menu');
    frEl('status').classList.toggle('hidden', which !== 'status');
    frEl('play').classList.toggle('hidden', which !== 'play');
    frEl('end').classList.toggle('hidden', which !== 'end');
}

function franceQuit() {
    frStopTimer();
    if (!frEl('menu').classList.contains('hidden')) { showScreen(frReturn, 'back'); return; }
    openFranceMenu();
}

// --- Le lancement -----------------------------------------------------------------------------------

function openFranceGame(form) {
    if (!FR_NEEDS[form]) return;
    frForm = form;
    showScreen('screen-france', 'forward');
    frShowPanel('status');
    const status = frEl('status');
    status.textContent = t('tools.countries_loading');
    frLoadNeeds(form).then(results => {
        if (results.some(ok => !ok)) {
            status.textContent = t(results[FR_NEEDS[form].indexOf('map')] === false ? 'tools.countries_no_map' : 'france.error');
            return;
        }
        if (FR_NEEDS[form].includes('map') && !frEnsureMap()) { status.textContent = t('tools.countries_no_webgl'); return; }
        frStart();
    });
}

function frStart() {
    const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
    const questions = FranceCore.generate(frForm, frIdx(), { scope: frScope, level: prefs.level, count: FR_ROUNDS });
    if (!questions.length) { frEl('status').textContent = t('france.none'); return; }
    frQuestions = questions;
    frSeconds = prefs.timer;
    frIndex = 0;
    frScore = 0;
    frEl('status').textContent = '';
    frShowPanel('play');
    frRender();
}

function franceReplay() { openFranceGame(frForm); }

// --- Une question -----------------------------------------------------------------------------------

// Les textes d'une question : { ask, sub } (le nom du lieu va dans « sub », pour ne pas se battre avec les articles : « de Ain »).
function frTexts(q) {
    const level = q.level;
    if (q.ask === 'locate') return { ask: t('france.ask_locate_' + level), sub: t('france.sub_' + level, { name: frName(level, q.target) }) };
    if (q.ask === 'shape') return { ask: t('france.ask_shape_' + level), sub: '' };
    const dep = code => frIdx().dep(code);
    if (q.ask === 'dep_code') return q.sub === 'c2n'
        ? { ask: t('france.ask_c2n'), sub: t('france.sub_number', { code: q.target }) }
        : { ask: t('france.ask_n2c'), sub: t('france.sub_dep', { name: dep(q.target).n }) };
    if (q.ask === 'dep_pref') return q.sub === 'd2p'
        ? { ask: t('france.ask_d2p'), sub: t('france.sub_dep', { name: dep(q.target).n }) }
        : { ask: t('france.ask_p2d'), sub: t('france.sub_city', { name: dep(q.answer).pref.n }) };
    return q.sub === 'd2r'
        ? { ask: t('france.ask_d2r'), sub: t('france.sub_dep', { name: dep(q.target).n }) }
        : { ask: t('france.ask_r2d'), sub: t('france.sub_region', { name: frIdx().reg(q.target).n }) };
}

// Le libellé d'une réponse possible.
function frOptionLabel(q, key) {
    const dep = frIdx().dep(key);
    if (q.ask === 'shape') return frName(q.level, key);
    if (q.ask === 'dep_code') return q.sub === 'c2n' ? dep.n : key;
    if (q.ask === 'dep_pref') return q.sub === 'd2p' ? dep.pref.n : dep.n;
    return q.sub === 'd2r' ? frIdx().reg(key).n : dep.n;
}

// La bonne réponse, en toutes lettres.
function frAnswerLabel(q) {
    return q.ask === 'locate' ? frName(q.level, q.target) : frOptionLabel(q, q.answer);
}

function frRender() {
    // Chaque question repart du haut de l'écran : sinon, après « Question suivante », on reste en bas de la page et on voit mal le contour ou la carte.
    document.getElementById('screen-france').scrollTop = 0;
    const q = frQuestions[frIndex];
    frAnswered = false;
    frEl('progress').textContent = t('france.progress', { n: frIndex + 1, total: frQuestions.length });
    frEl('score-now').textContent = t('france.score_now', { score: frScore });
    const texts = frTexts(q);
    frEl('ask').textContent = texts.ask;
    frEl('sub').textContent = texts.sub;
    frEl('sub').classList.toggle('hidden', !texts.sub);
    frEl('feedback').textContent = '';
    frEl('reveal').classList.add('hidden');
    frEl('reveal').replaceChildren();
    frEl('next').classList.add('hidden');
    frEl('visual').replaceChildren();
    frEl('options').replaceChildren();
    const onMap = q.ask === 'locate';
    frEl('map-wrap').classList.toggle('hidden', !onMap);
    frEl('options').classList.toggle('hidden', onMap);
    if (onMap) frResetMap(q.level);
    else {
        if (q.ask === 'shape') frEl('visual').replaceChildren(frShapeSvg(q));
        frEl('options').replaceChildren(...q.options.map(key => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-option';
            btn.dataset.key = key;
            btn.textContent = frOptionLabel(q, key);
            btn.onclick = () => frPick(q, key);
            return btn;
        }));
    }
    frStartTimer();
}

// --- Le contour en couleur --------------------------------------------------------------------------

function frSvg(viewBox, label) {
    const svg = document.createElementNS(FR_SVG, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    return svg;
}

function frPath(d, className) {
    const path = document.createElementNS(FR_SVG, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', className);
    path.setAttribute('fill-rule', 'evenodd');
    return path;
}

// Le cadre de la métropole (tous les contours d'un niveau), calculé une fois.
function frMetroFrame(level) {
    if (!frFrames[level]) {
        const metro = frFeatures(level).filter(f => !frIdx()[level === 'reg' ? 'reg' : 'dep'](f.properties.id).drom);
        frFrames[level] = FranceCore.frameOf(metro.map(f => f.geometry), 0.04);
    }
    return frFrames[level];
}

// Un tracé de contour dans un cadre, gardé (la carte entière se redessine à chaque question).
function frPathFor(level, code, frame, frameKey) {
    const key = level + ':' + code + ':' + frameKey;
    if (!frPaths[key]) frPaths[key] = FranceCore.pathOf(frFeature(level, code).geometry, frame);
    return frPaths[key];
}

// Un département (une région) de métropole : toute la France en tons discrets, le contour demandé en couleur. Un territoire d'outre-mer : lui seul.
function frShapeSvg(q) {
    const record = q.level === 'reg' ? frIdx().reg(q.target) : frIdx().dep(q.target);
    const label = t('france.shape_label');
    if (record.drom) {
        const frame = FranceCore.frameOf([frFeature(q.level, q.target).geometry], 0.12);
        const vb = FranceCore.viewBoxOf(frame);
        const svg = frSvg('0 0 ' + vb.w + ' ' + vb.h, label);
        svg.setAttribute('class', 'fr-svg fr-svg-alone');
        svg.appendChild(frPath(FranceCore.pathOf(frFeature(q.level, q.target).geometry, frame), 'fr-hit'));
        return svg;
    }
    const frame = frMetroFrame(q.level);
    const vb = FranceCore.viewBoxOf(frame);
    const svg = frSvg('0 0 ' + vb.w + ' ' + vb.h, label);
    svg.setAttribute('class', 'fr-svg');
    frFeatures(q.level).forEach(f => {
        const code = f.properties.id;
        const rec = q.level === 'reg' ? frIdx().reg(code) : frIdx().dep(code);
        if (rec.drom || code === q.target) return;
        svg.appendChild(frPath(frPathFor(q.level, code, frame, 'metro'), 'fr-zone'));
    });
    svg.appendChild(frPath(frPathFor(q.level, q.target, frame, 'metro'), 'fr-hit'));
    return svg;
}

// --- Les réponses -----------------------------------------------------------------------------------

function frAward(base, max) {
    const points = CityGameCore.withSpeed(base, max, frRemaining(), frSeconds);
    frScore += points;
    return points;
}

function frPick(q, key) {
    if (frAnswered) return;
    const correct = key === q.answer;
    const points = frAward(correct ? 100 : 0, 100);
    Array.from(frEl('options').children).forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.key === q.answer) btn.classList.add('correct');
        else if (btn.dataset.key === key) btn.classList.add('wrong');
    });
    frEl('feedback').textContent = correct ? t('france.right', { points: points }) : t('france.wrong', { answer: frAnswerLabel(q) });
    frReveal(q);
    frShowNext();
}

function frTimeout() {
    const q = frQuestions[frIndex];
    Array.from(frEl('options').children).forEach(btn => { btn.disabled = true; });
    frEl('feedback').textContent = t('france.timeout', { answer: frAnswerLabel(q) });
    if (q.ask === 'locate') frShowTarget(q, null);
    frReveal(q);
    frShowNext();
}

// La fiche du département ou de la région en question : ce qu'on retient. (« Lequel de ces départements est dans cette région ? » : la région.)
function frReveal(q) {
    if ((q.ask === 'dep_region' && q.sub === 'r2d') || q.level === 'reg') frRevealRegion(frIdx().reg(q.target));
    else frRevealDep(frIdx().dep(q.target));
}

function frRevealRows(title, rows) {
    const box = frEl('reveal');
    const heading = document.createElement('p');
    heading.className = 'tool-small';
    heading.textContent = title;
    const list = document.createElement('ul');
    list.className = 'tool-area-reveal-list';
    rows.forEach(([label, value]) => {
        const li = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = label;
        li.append(strong, document.createTextNode(' — ' + value));
        list.append(li);
    });
    box.replaceChildren(heading, list);
    box.classList.remove('hidden');
}

function frPop(n) { return CountriesCore.formatPopulation(n) + ' ' + t('france.inhabitants'); }

function frRevealDep(dep) {
    frRevealRows(dep.n + ' (' + dep.code + ')', [
        [t('france.row_pref'), dep.pref.n], [t('france.row_region'), frIdx().reg(dep.reg).n], [t('france.row_pop'), frPop(dep.pop)]
    ]);
}

function frRevealRegion(reg) {
    frRevealRows(reg.n, [
        [t('france.row_deps'), reg.deps.map(c => frIdx().dep(c).n + ' (' + c + ')').join(', ')], [t('france.row_pop'), frPop(reg.pop)]
    ]);
}

function frShowNext() {
    frAnswered = true;
    frStopTimer();
    const last = frIndex === frQuestions.length - 1;
    const next = frEl('next');
    next.textContent = t(last ? 'geoquiz.finish' : 'geoquiz.next');
    next.classList.remove('hidden');
    next.focus({ preventScroll: true });
}

function franceNext() {
    frIndex++;
    if (frIndex >= frQuestions.length) { frEnd(); return; }
    frRender();
}

function frEnd() {
    frShowPanel('end');
    const max = frQuestions.length * 100;
    frEl('score').textContent = frSeconds ? t('france.score_timed', { score: frScore }) : t('france.score_end', { score: frScore, max: max });
    frEl('score').focus({ preventScroll: true });
}

// --- « Touchez le département sur la carte » --------------------------------------------------------

// La carte, créée une seule fois. Renvoie null sans WebGL. Aucun nom n'y figure : pas de couche de texte.
function frEnsureMap() {
    if (frMap) return frMap;
    const theme = countriesTheme();
    try {
        frMap = new maplibregl.Map({
            container: 'fr-map',
            style: { version: 8, sources: {}, layers: [{ id: 'ocean', type: 'background', paint: { 'background-color': COUNTRIES_OCEAN[theme] } }] },
            bounds: FR_METRO_BOUNDS,
            fitBoundsOptions: { padding: 6 },
            minZoom: 3,
            maxZoom: 11,
            renderWorldCopies: false,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false
        });
    } catch (e) {
        frMap = null;
        return null;
    }
    frMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    frMap.touchZoomRotate.disableRotation();
    frMap.on('load', () => {
        const empty = { type: 'FeatureCollection', features: [] };
        frMap.addSource('fr-zones', { type: 'geojson', data: empty });
        frMap.addLayer({ id: 'fr-fill', type: 'fill', source: 'fr-zones', paint: { 'fill-color': CITIES_FILL[theme], 'fill-opacity': 1 } });
        frMap.addLayer({ id: 'fr-line', type: 'line', source: 'fr-zones', paint: { 'line-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'line-width': 0.8 } });
        frMap.addSource('fr-good', { type: 'geojson', data: empty });
        frMap.addLayer({ id: 'fr-good-fill', type: 'fill', source: 'fr-good', paint: { 'fill-color': '#15803d', 'fill-opacity': 0.75 } });
        frMap.addSource('fr-bad', { type: 'geojson', data: empty });
        frMap.addLayer({ id: 'fr-bad-fill', type: 'fill', source: 'fr-bad', paint: { 'fill-color': '#c2410c', 'fill-opacity': 0.6 } });
        frMapReady = true;
        frMapQueue.splice(0).forEach(fn => fn());
    });
    frMap.on('click', e => frTap(e.lngLat.lng, e.lngLat.lat));
    frMap.on('error', () => {});
    // Au clavier : Entrée ou Espace pose le repère au centre de la carte ; les flèches et +/− déplacent et zooment, nativement.
    const container = frEl('map');
    container.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === container) {
            e.preventDefault();
            const c = frMap.getCenter();
            frTap(c.lng, c.lat);
        }
    });
    return frMap;
}

function frMapWhenReady(fn) {
    if (frMapReady) fn(); else frMapQueue.push(fn);
}

// La carte au début d'une question : les contours du bon niveau, vue sur la métropole, rien de coloré.
function frResetMap(level) {
    frMapWhenReady(() => {
        const empty = { type: 'FeatureCollection', features: [] };
        frMap.resize();
        if (frMapLevel !== level) {
            const metro = frFeatures(level).filter(f => !frIdx()[level === 'reg' ? 'reg' : 'dep'](f.properties.id).drom);
            frMap.getSource('fr-zones').setData({ type: 'FeatureCollection', features: metro });
            frMapLevel = level;
        }
        frMap.fitBounds(FR_METRO_BOUNDS, { padding: 6, duration: 0 });
        frMap.getSource('fr-good').setData(empty);
        frMap.getSource('fr-bad').setData(empty);
    });
}

// La bonne zone en vert, la zone touchée en orange si elle est autre.
function frShowTarget(q, tappedCode) {
    frMapWhenReady(() => {
        const one = code => ({ type: 'FeatureCollection', features: code ? [frFeature(q.level, code)] : [] });
        frMap.getSource('fr-good').setData(one(q.target));
        frMap.getSource('fr-bad').setData(one(tappedCode && tappedCode !== q.target ? tappedCode : null));
    });
}

// Un clic : dans le bon contour, 100 points ; à côté, un peu selon la distance au contour.
function frTap(lon, lat) {
    if (frAnswered || frQuestions[frIndex].ask !== 'locate' || frEl('play').classList.contains('hidden')) return;
    const q = frQuestions[frIndex];
    const metroFeatures = frFeatures(q.level).filter(f => !frIdx()[q.level === 'reg' ? 'reg' : 'dep'](f.properties.id).drom);
    const tapped = FranceCore.featureAt(metroFeatures, lon, lat);
    const km = FranceCore.distanceToGeometry(frFeature(q.level, q.target).geometry, lon, lat);
    const points = frAward(FranceCore.touchPoints(km), FranceCore.POINTS);
    frShowTarget(q, tapped);
    let text;
    if (tapped === q.target) text = t('france.locate_right', { points: points });
    else if (tapped) text = t('france.locate_wrong', { name: frName(q.level, tapped), km: Math.round(km), points: points });
    else text = t('france.locate_sea', { km: Math.round(km), points: points });
    frEl('feedback').textContent = text;
    frReveal(q);
    frShowNext();
}

// --- Le chrono (celui du Quiz des pays) ---------------------------------------------------------------

function frStartTimer() {
    frStopTimer();
    frEl('timer').classList.toggle('hidden', !frSeconds);
    if (!frSeconds) return;
    frTimerStart = performance.now();
    frTimerTick();
    frTimerId = setInterval(frTimerTick, 100);
}

function frStopTimer() {
    if (frTimerId !== null) clearInterval(frTimerId);
    frTimerId = null;
}

function frRemaining() {
    if (!frSeconds) return null;
    return Math.max(0, Math.min(1, 1 - (performance.now() - frTimerStart) / 1000 / frSeconds));
}

function frTimerTick() {
    const remaining = frRemaining();
    if (remaining === null) return;
    const box = frEl('timer');
    frEl('timer-fill').style.width = (remaining * 100).toFixed(1) + '%';
    frEl('timer-text').textContent = t('geoquiz.timer_seconds', { n: Math.ceil(remaining * frSeconds) });
    box.setAttribute('aria-valuenow', String(Math.round(remaining * 100)));
    box.classList.toggle('is-low', remaining <= 0.25);
    if (remaining <= 0 && !frAnswered) frTimeout();
}
