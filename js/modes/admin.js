// =========================================================================
// === RÉGIONS DU MONDE : ÉTATS AMÉRICAINS, LÄNDER, PROVINCES CANADIENNES, RÉGIONS D'ITALIE, PROVINCES DE CHINE ===
// =========================================================================
// Trois formes de dix questions tirées par AdminCore (js/adminCore.js) à partir de assets/geo/admin1-<cc>.json (un fichier par pays, chargé à la demande) :
//   - « Touchez la zone sur la carte » : une carte muette (MapLibre) ; le clic est jugé par AdminCore (la géométrie de FranceCore) ;
//   - « Quelle est cette zone ? » : un contour en couleur sur la carte du pays (SVG), quatre noms ;
//   - « La capitale » : dans les deux sens (« Quelle est la capitale de cet État ? » / « De quel État cette ville est-elle la capitale ? »).
// Les cinq continents (Europe, Amérique, Afrique, Asie, Océanie) sont des « pays » de plus, dont les zones sont les États (assets/geo/admin1-eu|am|af|as|oc.json, faits par
// scripts/geo/33_build_continents.py) : les quatre jeux s'y jouent tels quels. Différences : les pays voisins sont dessinés en gris (« contexte », jamais demandés) ;
// les micro-États (Monaco, Nauru…) sont aussi un point sur la carte ; les longitudes de l'Océanie, qui passe l'antiméridien, sont décalées de −60° dans son fichier (même repère pour les contours et les clics).
// Le pays se choisit dans le menu (puces) ; la difficulté et le chrono sont ceux du Quiz des pays (mêmes choix, même enregistrement ; js/modes/geoquiz.js).
// Un quatrième jeu, « Remplir la carte » (adFill*) : on donne le nom d'une zone, on la touche ; les zones trouvées restent colorées jusqu'à ce que toute la carte soit
// remplie. Niveaux : entraînement (erreurs illimitées) et facile / moyen / difficile (budget d'erreurs proportionnel au nombre de zones : AdminCore.fillBudget).
// Le meilleur résultat de chaque pays et de chaque niveau est gardé dans le navigateur (AD_FILL_BEST_KEY).
// Même bonus de vitesse que les autres jeux de cartes (CityGameCore.withSpeed). Rien n'est enregistré, sauf le pays choisi. Les zones « far » (l'Alaska et Hawaï)
// ne sont jamais demandées en « touchez » ; en contour, elles se dessinent seules. Tout ce qui vient des données passe par textContent ou setAttribute.

const AD_ROUNDS = 10;
const AD_SVG = 'http://www.w3.org/2000/svg';
const AD_COUNTRY_KEY = 'historiaxe_admin_country';
const AD_FILL_MODE_KEY = 'historiaxe_admin_fill_mode';
const AD_FILL_BEST_KEY = 'historiaxe_admin_fill_best';
// Les couleurs des zones trouvées (huit, pour que les voisines se distinguent), par thème.
// Les pays voisins d'un continent (jamais demandés), en tons discrets.
const AD_CONTEXT_FILL = { light: '#eef1f5', dark: '#1e2a38' };
const AD_FILL_COLORS = {
    light: ['#8ecae6', '#ffd166', '#a7c957', '#f4a261', '#cdb4db', '#90be6d', '#e5989b', '#79b8a8'],
    dark: ['#3a6f8a', '#9c7a1e', '#5d7d2c', '#a0622c', '#7a5f94', '#4f7f3f', '#a05a64', '#3d7c70']
};

let adCountry = 'us';
let adForm = 'locate';
let adReturn = 'screen-arcade';
let adIndexes = {};               // cc → index (AdminCore.makeIndex)
let adLoading = {};
let adQuestions = [];
let adIdx = 0;
let adScore = 0;
let adAnswered = false;
let adSeconds = 0;
let adTimerId = null;
let adTimerStart = 0;
let adMap = null;
let adMapReady = false;
let adMapQueue = [];
let adMapCountry = null;          // le pays dont les contours sont posés sur la carte
let adFrames = {};
let adPaths = {};
let adFillMode = 'easy';
let adFill = null;                // la partie « Remplir la carte » : { active, queue, target, found, mistakes, tries, budget, startedAt, clockId, found features }
let adColors = {};
let adDotMarks = { found: {}, good: null, bad: [] };   // les micro-États (points) : les trouvés (id → couleur), la bonne zone, les mauvaises

// Les crédits : ceux du pays (contours et capitales de Natural Earth), ou ceux d'un continent (fiches de l'Atlas des pays), puis ses choix éditoriaux.
function adCredit() { return t(adIsContinent() ? 'admin.credit_ct' : 'admin.credit') + ' ' + t('admin.credit_' + adCountry); }
function adEl(id) { return document.getElementById('ad-' + id); }
function adIndex() { return adIndexes[adCountry]; }
function adItem(id) { return adIndex().item(id); }
function adFeature(id) { return adIndex().features.find(f => f.properties.id === id); }
// Un continent (ses zones sont des États) a des textes communs, « ct » ; un pays a les siens.
function adIsContinent(cc) { return AdminCore.CONTINENTS.includes(cc || adCountry); }
function adKind() { return adIsContinent() ? 'ct' : adCountry; }

// --- Les données ------------------------------------------------------------------------------------

function adLoad(cc) {
    if (adIndexes[cc]) return Promise.resolve(true);
    if (!adLoading[cc]) {
        adLoading[cc] = fetch('assets/geo/admin1-' + cc + '.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(d => { adIndexes[cc] = AdminCore.makeIndex(d); return true; })
            .catch(() => { adLoading[cc] = null; return false; });
    }
    return adLoading[cc];
}

// --- Le menu ----------------------------------------------------------------------------------------

function openAdminMenu(from) {
    if (from) adReturn = from;
    try {
        const saved = localStorage.getItem(AD_COUNTRY_KEY);
        if (saved && AdminCore.AREAS.includes(saved)) adCountry = saved;
        const mode = localStorage.getItem(AD_FILL_MODE_KEY);
        if (mode && AdminCore.FILL_MODES.includes(mode)) adFillMode = mode;
    } catch (e) { /* stockage indisponible */ }
    adStopTimer();
    adFill = null;
    showScreen('screen-admin', 'forward');
    adminRenderSettings();
    adShowPanel('menu');
    adLoad(adCountry).then(ok => { if (ok) adminRenderSettings(); });
}

// Le pays (puces), la difficulté et le chrono (puces du Quiz des pays).
function adminRenderSettings() {
    if (!adEl('level')) return;
    const prefs = geoQuizPrefsNow();
    const core = GeoQuizSessionCore;
    geoQuizFillChips('ad-level', Object.keys(core.LEVELS).map(k => ({ value: k, label: t('geoquiz.level_' + k) })), 'level', prefs.level);
    geoQuizFillChips('ad-timer-choice', core.TIMERS.map(s => ({ value: s, label: t('geoquiz.timer_' + s) })), 'timer', prefs.timer);
    const areaChips = list => list.map(cc => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'geoquiz-chip';
        btn.textContent = t('admin.country_' + cc);
        btn.setAttribute('aria-pressed', cc === adCountry ? 'true' : 'false');
        btn.onclick = () => adminSetCountry(cc);
        return btn;
    });
    adEl('country').replaceChildren(...areaChips(AdminCore.COUNTRIES));
    adEl('continent').replaceChildren(...areaChips(AdminCore.CONTINENTS));
    adRenderFillSettings();
    adEl('country-hint').textContent = adIndexes[adCountry]
        ? t('admin.country_hint', { n: adIndexes[adCountry].items.length, units: t('admin.units_' + adCountry) })
        : '';
}

// Le niveau de « Remplir la carte » (puces), le nombre d'erreurs permises et le meilleur résultat du pays.
function adRenderFillSettings() {
    adEl('fillmode').replaceChildren(...AdminCore.FILL_MODES.map(mode => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'geoquiz-chip';
        btn.textContent = t('admin.fillmode_' + mode);
        btn.setAttribute('aria-pressed', mode === adFillMode ? 'true' : 'false');
        btn.onclick = () => adminSetFillMode(mode);
        return btn;
    }));
    const index = adIndexes[adCountry];
    if (!index) { adEl('fillmode-hint').textContent = ''; adEl('fill-best').textContent = ''; return; }
    const n = index.items.length;
    const budget = AdminCore.fillBudget(adFillMode, n);
    adEl('fillmode-hint').textContent = budget === null ? t('admin.fillmode_hint_training') : t('admin.fillmode_hint', { max: budget, n: n });
    const best = adFillBestFor(adCountry, adFillMode);
    adEl('fill-best').textContent = !best ? '' : best.complete
        ? t('admin.fill_best_won', { time: adClock(best.seconds), n: best.mistakes })
        : t('admin.fill_best_part', { found: best.found, total: best.total });
}

function adminSetFillMode(mode) {
    adFillMode = mode;
    try { localStorage.setItem(AD_FILL_MODE_KEY, mode); } catch (e) { /* sans importance */ }
    adRenderFillSettings();
    const kept = document.querySelector('#ad-fillmode .geoquiz-chip[aria-pressed="true"]');
    if (kept) kept.focus({ preventScroll: true });
}

function adminSetCountry(cc) {
    adCountry = cc;
    try { localStorage.setItem(AD_COUNTRY_KEY, cc); } catch (e) { /* sans importance */ }
    adminRenderSettings();
    adLoad(cc).then(ok => { if (ok) adminRenderSettings(); });
    const kept = document.querySelector('#ad-country .geoquiz-chip[aria-pressed="true"], #ad-continent .geoquiz-chip[aria-pressed="true"]');
    if (kept) kept.focus({ preventScroll: true });
}

function adShowPanel(which) {
    adStopTimer();
    adEl('menu').classList.toggle('hidden', which !== 'menu');
    adEl('status').classList.toggle('hidden', which !== 'status');
    adEl('play').classList.toggle('hidden', which !== 'play');
    adEl('end').classList.toggle('hidden', which !== 'end');
}

function adminQuit() {
    adStopTimer();
    if (!adEl('menu').classList.contains('hidden')) { showScreen(adReturn, 'back'); return; }
    openAdminMenu();
}

// --- Le lancement -----------------------------------------------------------------------------------

function openAdminGame(form) {
    if (AdminCore.FORMS.indexOf(form) === -1) return;
    adForm = form;
    showScreen('screen-admin', 'forward');
    adShowPanel('status');
    const status = adEl('status');
    status.textContent = t('tools.countries_loading');
    const needsMap = form === 'locate';
    Promise.all([adLoad(adCountry), needsMap ? atlasLoadLibrary() : Promise.resolve(true)]).then(([dataOk, libOk]) => {
        if (!dataOk) { status.textContent = t('admin.error'); return; }
        if (!libOk) { status.textContent = t('tools.countries_no_map'); return; }
        if (needsMap && !adEnsureMap()) { status.textContent = t('tools.countries_no_webgl'); return; }
        adStart();
    });
}

function adStart() {
    const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
    const questions = AdminCore.generate(adForm, adIndex(), { level: prefs.level, count: AD_ROUNDS });
    if (!questions.length) { adEl('status').textContent = t('admin.none'); return; }
    adQuestions = questions;
    adSeconds = prefs.timer;
    adIdx = 0;
    adScore = 0;
    adEl('status').textContent = '';
    adEl('credit').textContent = adCredit();
    adFill = null;
    adShowPanel('play');
    adRender();
}

function adminReplay() { openAdminGame(adForm); }

// --- Une question -----------------------------------------------------------------------------------

function adTexts(q) {
    const cc = adKind();
    if (q.ask === 'locate') return { ask: t('admin.ask_locate_' + cc), sub: t('admin.sub_' + cc, { name: adItem(q.target).n }) };
    if (q.ask === 'shape') return { ask: t('admin.ask_shape_' + cc), sub: '' };
    return q.sub === 'r2c'
        ? { ask: t('admin.ask_r2c_' + cc), sub: t('admin.sub_' + cc, { name: adItem(q.target).n }) }
        : { ask: t('admin.ask_c2r_' + cc), sub: t('admin.sub_city', { name: adItem(q.target).cap.n }) };
}

function adOptionLabel(q, id) {
    return q.ask === 'capital' && q.sub === 'r2c' ? adItem(id).cap.n : adItem(id).n;
}

function adAnswerLabel(q) { return adOptionLabel(q, q.answer); }

function adRender() {
    scrollGameToProgress('screen-admin', 'ad-progress');
    const q = adQuestions[adIdx];
    adAnswered = false;
    adFill = null;
    adEl('fill-actions').classList.add('hidden');
    adEl('fill-end').classList.add('hidden');
    adEl('progress').textContent = t('admin.progress', { n: adIdx + 1, total: adQuestions.length });
    adEl('score-now').textContent = t('admin.score_now', { score: adScore });
    const texts = adTexts(q);
    adEl('ask').textContent = texts.ask;
    adEl('sub').textContent = texts.sub;
    adEl('sub').classList.toggle('hidden', !texts.sub);
    adEl('feedback').textContent = '';
    adEl('reveal').classList.add('hidden');
    adEl('reveal').replaceChildren();
    adEl('next').classList.add('hidden');
    adEl('visual').replaceChildren();
    adEl('options').replaceChildren();
    const onMap = q.ask === 'locate';
    adEl('map-wrap').classList.toggle('hidden', !onMap);
    adEl('options').classList.toggle('hidden', onMap);
    if (onMap) adResetMap();
    else {
        if (q.ask === 'shape') adEl('visual').replaceChildren(adShapeSvg(q));
        adEl('options').replaceChildren(...q.options.map(id => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-option';
            btn.dataset.key = id;
            btn.textContent = adOptionLabel(q, id);
            btn.onclick = () => adPick(q, id);
            return btn;
        }));
    }
    adStartTimer();
}

// --- Le contour en couleur --------------------------------------------------------------------------

function adSvg(viewBox, label) {
    const svg = document.createElementNS(AD_SVG, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    return svg;
}

function adPath(d, className) {
    const path = document.createElementNS(AD_SVG, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', className);
    path.setAttribute('fill-rule', 'evenodd');
    return path;
}

// Le cadre du pays (toutes les zones qui ne sont pas « far »), calculé une fois.
function adFrame() {
    if (!adFrames[adCountry]) {
        const b = adIndex().bounds;
        // Un continent a une vue fixe (la Russie, l'Alaska ou Fidji s'étendent hors de la vue) ; un pays, le cadre de ses zones.
        adFrames[adCountry] = adIndex().continent
            ? { minLon: b[0], maxLon: b[2], minLat: b[1], maxLat: b[3] }
            : AdminCore.frameOf(adIndex().items.filter(it => !it.far).map(it => adFeature(it.id).geometry), 0.04);
    }
    return adFrames[adCountry];
}

function adPathFor(id, frame, frameKey) {
    const key = adCountry + ':' + id + ':' + frameKey;
    if (!adPaths[key]) adPaths[key] = AdminCore.pathOf(adFeature(id).geometry, frame);
    return adPaths[key];
}

// Une zone du pays : tout le pays en tons discrets, la zone demandée en couleur. Une zone « far » : elle seule.
function adShapeSvg(q) {
    const label = t('admin.shape_label');
    const item = adItem(q.target);
    if (item.far) {
        const frame = AdminCore.frameOf([adFeature(q.target).geometry], 0.12);
        const vb = AdminCore.viewBoxOf(frame);
        const svg = adSvg('0 0 ' + vb.w + ' ' + vb.h, label);
        svg.setAttribute('class', 'fr-svg fr-svg-alone');
        svg.appendChild(adPath(AdminCore.pathOf(adFeature(q.target).geometry, frame), 'fr-hit'));
        return svg;
    }
    const frame = adFrame();
    const vb = AdminCore.viewBoxOf(frame);
    const svg = adSvg('0 0 ' + vb.w + ' ' + vb.h, label);
    svg.setAttribute('class', 'fr-svg');
    adIndex().context.forEach(f => svg.appendChild(adPath(AdminCore.pathOf(f.geometry, frame), 'fr-zone fr-context')));
    adIndex().items.forEach(it => {
        if (it.far || it.id === q.target) return;
        svg.appendChild(adPath(adPathFor(it.id, frame, 'main'), 'fr-zone'));
    });
    svg.appendChild(adPath(adPathFor(q.target, frame, 'main'), 'fr-hit'));
    return svg;
}

// --- Les réponses -----------------------------------------------------------------------------------

function adAward(base, max) {
    const points = CityGameCore.withSpeed(base, max, adRemaining(), adSeconds);
    adScore += points;
    return points;
}

function adPick(q, id) {
    if (adAnswered) return;
    const correct = id === q.answer;
    const points = adAward(correct ? 100 : 0, 100);
    Array.from(adEl('options').children).forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.key === q.answer) btn.classList.add('correct');
        else if (btn.dataset.key === id) btn.classList.add('wrong');
    });
    adEl('feedback').textContent = correct ? t('admin.right', { points: points }) : t('admin.wrong', { answer: adAnswerLabel(q) });
    adReveal(q);
    adShowNext();
}

function adTimeout() {
    const q = adQuestions[adIdx];
    Array.from(adEl('options').children).forEach(btn => { btn.disabled = true; });
    adEl('feedback').textContent = t('admin.timeout', { answer: adAnswerLabel(q) });
    if (q.ask === 'locate') adShowTarget(q, null);
    adReveal(q);
    adShowNext();
}

// La fiche de la zone : ce qu'on retient (nom, capitale, superficie).
function adReveal(q) {
    const item = adItem(q.target);
    const box = adEl('reveal');
    const heading = document.createElement('p');
    heading.className = 'tool-small';
    heading.textContent = item.n;
    const list = document.createElement('ul');
    list.className = 'tool-area-reveal-list';
    [[t('admin.row_capital'), item.cap.n], [t('admin.row_area'), RankOrderCore.amountText('area', item.area)]].forEach(([label, value]) => {
        const li = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = label;
        li.append(strong, document.createTextNode(' — ' + value));
        list.append(li);
    });
    box.replaceChildren(heading, list);
    box.classList.remove('hidden');
}

function adShowNext() {
    adAnswered = true;
    adStopTimer();
    const last = adIdx === adQuestions.length - 1;
    const next = adEl('next');
    next.textContent = t(last ? 'geoquiz.finish' : 'geoquiz.next');
    next.classList.remove('hidden');
    next.focus({ preventScroll: true });
}

function adminNext() {
    adIdx++;
    if (adIdx >= adQuestions.length) { adEnd(); return; }
    adRender();
}

function adEnd() {
    adShowPanel('end');
    const max = adQuestions.length * 100;
    adEl('score').textContent = adSeconds ? t('admin.score_timed', { score: adScore }) : t('admin.score_end', { score: adScore, max: max });
    adEl('score').focus({ preventScroll: true });
}

// --- « Touchez la zone sur la carte » ---------------------------------------------------------------

function adBounds(all) {
    const b = all ? AdminCore.boundsAll(adIndex()) : adIndex().bounds;
    return [[b[0], b[1]], [b[2], b[3]]];
}

// La carte, créée une seule fois. Renvoie null sans WebGL. Aucun nom n'y figure : pas de couche de texte.
function adEnsureMap() {
    if (adMap) return adMap;
    const theme = countriesTheme();
    try {
        adMap = new maplibregl.Map({
            container: 'ad-map',
            style: { version: 8, sources: {}, layers: [{ id: 'ocean', type: 'background', paint: { 'background-color': COUNTRIES_OCEAN[theme] } }] },
            bounds: adBounds(),
            fitBoundsOptions: { padding: 6 },
            minZoom: 0.4,       // la vue de l'Amérique est haute : sur un écran étroit, elle ne tient qu'en dessous du zoom 1
            maxZoom: 11,
            renderWorldCopies: false,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false
        });
    } catch (e) {
        adMap = null;
        return null;
    }
    adMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    adMap.touchZoomRotate.disableRotation();
    adMap.on('load', () => {
        const empty = { type: 'FeatureCollection', features: [] };
        adMap.addSource('ad-context', { type: 'geojson', data: empty });
        adMap.addLayer({ id: 'ad-context-fill', type: 'fill', source: 'ad-context', paint: { 'fill-color': AD_CONTEXT_FILL[theme], 'fill-opacity': 1 } });
        adMap.addLayer({ id: 'ad-context-line', type: 'line', source: 'ad-context', paint: { 'line-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'line-width': 0.6 } });
        adMap.addSource('ad-zones', { type: 'geojson', data: empty });
        adMap.addLayer({ id: 'ad-fill', type: 'fill', source: 'ad-zones', paint: { 'fill-color': CITIES_FILL[theme], 'fill-opacity': 1 } });
        adMap.addLayer({ id: 'ad-line', type: 'line', source: 'ad-zones', paint: { 'line-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'line-width': 0.8 } });
        adMap.addSource('ad-found', { type: 'geojson', data: empty });
        adMap.addLayer({ id: 'ad-found-fill', type: 'fill', source: 'ad-found', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.92 } });
        adMap.addLayer({ id: 'ad-found-line', type: 'line', source: 'ad-found', paint: { 'line-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'line-width': 1 } });
        adMap.addSource('ad-good', { type: 'geojson', data: empty });
        adMap.addLayer({ id: 'ad-good-fill', type: 'fill', source: 'ad-good', paint: { 'fill-color': '#15803d', 'fill-opacity': 0.75 } });
        adMap.addSource('ad-bad', { type: 'geojson', data: empty });
        adMap.addLayer({ id: 'ad-bad-fill', type: 'fill', source: 'ad-bad', paint: { 'fill-color': '#c2410c', 'fill-opacity': 0.6 } });
        // Les micro-États (Monaco, Nauru…) : un point, visible jusqu'au zoom où le contour se voit.
        adMap.addSource('ad-dots', { type: 'geojson', data: empty });
        adMap.addLayer({
            id: 'ad-dots', type: 'circle', source: 'ad-dots',
            paint: {
                'circle-color': ['coalesce', ['get', 'color'], CITIES_FILL[theme]],
                'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 3.5, 6, 6, 9, 9],
                'circle-stroke-color': theme === 'dark' ? '#94a3b8' : '#64748b',
                'circle-stroke-width': 1,
                'circle-opacity': ['interpolate', ['linear'], ['zoom'], 8.5, 1, 10.5, 0],
                'circle-stroke-opacity': ['interpolate', ['linear'], ['zoom'], 8.5, 1, 10.5, 0]
            }
        });
        adMapReady = true;
        adMapQueue.splice(0).forEach(fn => fn());
    });
    adMap.on('click', e => adTap(e.lngLat.lng, e.lngLat.lat));
    adMap.on('error', () => {});
    // Au clavier : Entrée ou Espace pose le repère au centre de la carte ; les flèches et +/− déplacent et zooment, nativement.
    const container = adEl('map');
    container.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === container) {
            e.preventDefault();
            const c = adMap.getCenter();
            adTap(c.lng, c.lat);
        }
    });
    return adMap;
}

function adMapWhenReady(fn) {
    if (adMapReady) fn(); else adMapQueue.push(fn);
}

// Le rayon, en km, d'un point de micro-État tel qu'il est dessiné au zoom courant (voir le style de la couche « ad-dots ») et une marge pour le doigt ; 0 quand les
// points ont disparu (zoom 9,5 et plus : le contour se voit, et la marge de clic de la zone suffit).
function adDotReachKm(lat) {
    const zoom = adMap.getZoom();
    if (zoom >= 9.5 || !adIndex().items.some(it => it.dot)) return 0;
    const radiusPx = zoom <= 6 ? 3.5 + Math.max(0, zoom - 1) * 0.5 : Math.min(9, 6 + (zoom - 6));
    const kmPerPx = 78.2715 * Math.cos(lat * Math.PI / 180) / Math.pow(2, zoom);   // tuiles de 512 px, Mercator
    return (radiusPx + 6) * kmPerPx;
}

// Les points des micro-États : la couleur de base, ou celle de la zone trouvée, de la bonne réponse (vert) ou de la mauvaise (orange).
function adDotsRender() {
    adMapWhenReady(() => {
        const marks = adDotMarks;
        const features = adIndex().items.filter(it => it.dot).map(it => {
            const color = marks.good === it.id ? '#15803d' : marks.bad.includes(it.id) ? '#c2410c' : marks.found[it.id];
            return { type: 'Feature', properties: color ? { id: it.id, color: color } : { id: it.id }, geometry: { type: 'Point', coordinates: it.dot } };
        });
        adMap.getSource('ad-dots').setData({ type: 'FeatureCollection', features: features });
    });
}

// La carte au début d'une question : les contours du pays (hors zones « far »), vue sur le pays, rien de coloré.
function adResetMap(all) {
    adMapWhenReady(() => {
        const empty = { type: 'FeatureCollection', features: [] };
        adMap.resize();
        // Les questions n'utilisent que les zones de la vue ; « Remplir la carte » pose aussi les zones « far » (l'Alaska et Hawaï), à leur vraie place.
        const key = adCountry + (all ? ':all' : ':near');
        if (adMapCountry !== key) {
            const features = adIndex().features.filter(f => all || !adItem(f.properties.id).far);
            adMap.getSource('ad-zones').setData({ type: 'FeatureCollection', features: features });
            adMap.getSource('ad-context').setData({ type: 'FeatureCollection', features: adIndex().context });
            adMapCountry = key;
        }
        adMap.fitBounds(adBounds(all), { padding: 6, duration: 0 });
        adMap.getSource('ad-good').setData(empty);
        adMap.getSource('ad-bad').setData(empty);
        adMap.getSource('ad-found').setData(empty);
        adDotMarks = { found: {}, good: null, bad: [] };
        adDotsRender();
    });
}

// La bonne zone en vert, la zone touchée en orange si elle est autre.
function adShowTarget(q, tappedId) {
    adMapWhenReady(() => {
        const one = id => ({ type: 'FeatureCollection', features: id ? [adFeature(id)] : [] });
        adMap.getSource('ad-good').setData(one(q.target));
        adMap.getSource('ad-bad').setData(one(tappedId && tappedId !== q.target ? tappedId : null));
        adDotMarks.good = q.target;
        adDotMarks.bad = tappedId && tappedId !== q.target ? [tappedId] : [];
        adDotsRender();
    });
}

// Un clic : dans le bon contour, 100 points ; à côté, un peu selon la distance au contour.
function adTap(lon, lat) {
    if (adFill && adFill.active) { adFillTap(lon, lat); return; }
    if (adFill || adAnswered || adQuestions[adIdx].ask !== 'locate' || adEl('play').classList.contains('hidden')) return;
    const q = adQuestions[adIdx];
    const near = adIndex().features.filter(f => !adItem(f.properties.id).far);
    const tapped = AdminCore.featureAt(near, lon, lat);
    const km = AdminCore.distanceToGeometry(adFeature(q.target).geometry, lon, lat);
    const points = adAward(AdminCore.touchPoints(km), 100);
    adShowTarget(q, tapped);
    let text;
    if (tapped === q.target) text = t('admin.locate_right', { points: points });
    else if (tapped) text = t('admin.locate_wrong', { name: adItem(tapped).n, km: Math.round(km), points: points });
    else text = t(adIsContinent() ? 'admin.locate_sea_ct' : 'admin.locate_sea', { km: Math.round(km), points: points });
    adEl('feedback').textContent = text;
    adReveal(q);
    adShowNext();
}

// --- Le chrono (celui du Quiz des pays) ---------------------------------------------------------------

function adStartTimer() {
    adStopTimer();
    adEl('timer').classList.toggle('hidden', !adSeconds);
    if (!adSeconds) return;
    adTimerStart = performance.now();
    adTimerTick();
    adTimerId = setInterval(adTimerTick, 100);
}

function adStopTimer() {
    if (adTimerId !== null) clearInterval(adTimerId);
    adTimerId = null;
    if (adFill && adFill.clockId !== null) { clearInterval(adFill.clockId); adFill.clockId = null; }
}

function adRemaining() {
    if (!adSeconds) return null;
    return Math.max(0, Math.min(1, 1 - (performance.now() - adTimerStart) / 1000 / adSeconds));
}

function adTimerTick() {
    const remaining = adRemaining();
    if (remaining === null) return;
    const box = adEl('timer');
    adEl('timer-fill').style.width = (remaining * 100).toFixed(1) + '%';
    adEl('timer-text').textContent = t('geoquiz.timer_seconds', { n: Math.ceil(remaining * adSeconds) });
    box.setAttribute('aria-valuenow', String(Math.round(remaining * 100)));
    box.classList.toggle('is-low', remaining <= 0.25);
    if (remaining <= 0 && !adAnswered) adTimeout();
}

// --- « Remplir la carte » ---------------------------------------------------------------------------

function adClock(seconds) {
    const s = Math.max(0, Math.round(seconds));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

function adFillBestAll() {
    try { return JSON.parse(localStorage.getItem(AD_FILL_BEST_KEY)) || {}; } catch (e) { return {}; }
}

function adFillBestFor(cc, mode) {
    const all = adFillBestAll();
    return all[cc] && all[cc][mode] ? all[cc][mode] : null;
}

// Garde le meilleur résultat : une carte complétée l'emporte sur une partielle, puis le moins d'erreurs et le plus rapide ; sinon le plus de zones.
function adFillSaveBest(result) {
    const all = adFillBestAll();
    const old = all[adCountry] && all[adCountry][adFillMode];
    const better = !old
        || (result.complete && !old.complete)
        || (result.complete && old.complete && (result.mistakes < old.mistakes || (result.mistakes === old.mistakes && result.seconds < old.seconds)))
        || (!result.complete && !old.complete && result.found > old.found);
    if (!better) return;
    all[adCountry] = Object.assign(all[adCountry] || {}, { [adFillMode]: result });
    try { localStorage.setItem(AD_FILL_BEST_KEY, JSON.stringify(all)); } catch (e) { /* sans importance */ }
}

function adFillColors() {
    if (!adColors[adCountry]) adColors[adCountry] = AdminCore.colorIndexes(adIndex());
    return adColors[adCountry];
}

function openAdminFill() {
    showScreen('screen-admin', 'forward');
    adShowPanel('status');
    adFill = null;
    const status = adEl('status');
    status.textContent = t('tools.countries_loading');
    Promise.all([adLoad(adCountry), atlasLoadLibrary()]).then(([dataOk, libOk]) => {
        if (!dataOk) { status.textContent = t('admin.error'); return; }
        if (!libOk) { status.textContent = t('tools.countries_no_map'); return; }
        if (!adEnsureMap()) { status.textContent = t('tools.countries_no_webgl'); return; }
        adFillStart();
    });
}

function adFillStart() {
    const n = adIndex().items.length;
    const queue = AdminCore.fillQueue(adIndex());
    adFill = {
        active: true, queue: queue, target: queue.shift(), found: new Set(), foundFeatures: [], mistakes: 0, tries: 0, total: n,
        budget: AdminCore.fillBudget(adFillMode, n), startedAt: performance.now(), clockId: null
    };
    adAnswered = false;
    adEl('status').textContent = '';
    adEl('credit').textContent = adCredit();
    adShowPanel('play');
    scrollGameToProgress('screen-admin', 'ad-progress');
    adEl('map-wrap').classList.remove('hidden');
    adEl('options').classList.add('hidden');
    adEl('timer').classList.add('hidden');
    adEl('next').classList.add('hidden');
    adEl('visual').replaceChildren();
    adEl('reveal').classList.add('hidden');
    adEl('reveal').replaceChildren();
    adEl('fill-end').classList.add('hidden');
    adEl('fill-actions').classList.remove('hidden');
    adEl('feedback').textContent = '';
    adResetMap(true);
    adFillHud();
    adFill.clockId = setInterval(adFillHud, 1000);
}

function adFillSeconds() { return (performance.now() - adFill.startedAt) / 1000; }

// L'en-tête : zones trouvées, erreurs, la zone demandée et l'horloge.
function adFillHud() {
    if (!adFill) return;
    const f = adFill;
    adEl('progress').textContent = t('admin.fill_found', { n: f.found.size, total: f.total });
    adEl('score-now').textContent = f.budget === null ? t('admin.fill_errors_free', { n: f.mistakes }) : t('admin.fill_errors', { n: f.mistakes, max: f.budget });
    if (!f.active) return;
    adEl('ask').textContent = t('admin.ask_locate_' + adKind());
    adEl('sub').textContent = t('admin.sub_' + adKind(), { name: adItem(f.target).n }) + ' · ⏱ ' + adClock(adFillSeconds());
    adEl('sub').classList.remove('hidden');
    adEl('fill-skip').disabled = f.queue.length === 0;
}

// Les zones trouvées, colorées, restent sur la carte.
function adFillShowFound() {
    const colors = adFillColors();
    const palette = AD_FILL_COLORS[countriesTheme()];
    const features = adFill.found.size ? adIndex().features.filter(x => adFill.found.has(x.properties.id)).map(x => ({
        type: 'Feature', properties: { id: x.properties.id, color: palette[colors[x.properties.id]] }, geometry: x.geometry
    })) : [];
    adMapWhenReady(() => adMap.getSource('ad-found').setData({ type: 'FeatureCollection', features: features }));
    adDotMarks.found = {};
    features.forEach(x => { adDotMarks.found[x.properties.id] = x.properties.color; });
    adDotsRender();
}

function adFillHighlight(ids) {
    adMapWhenReady(() => adMap.getSource('ad-bad').setData({ type: 'FeatureCollection', features: adIndex().features.filter(x => ids.includes(x.properties.id)) }));
    adDotMarks.bad = ids.slice();
    adDotsRender();
}

function adFillTap(lon, lat) {
    const f = adFill;
    const verdict = AdminCore.judgeFillTap(adIndex(), lon, lat, f.target, f.found, adDotReachKm(lat));
    if (verdict.kind === 'right') {
        const name = adItem(f.target).n;
        f.found.add(f.target);
        f.tries = 0;
        adFillHighlight([]);
        adFillShowFound();
        adEl('feedback').textContent = t('admin.fill_right', { name: name });
        if (!f.queue.length) { adFillFinish('won'); return; }
        f.target = f.queue.shift();
    } else if (verdict.kind === 'wrong') {
        f.mistakes++;
        f.tries++;
        adEl('feedback').textContent = t('admin.fill_wrong', { name: adItem(verdict.tapped).n });
        if (f.budget !== null && f.mistakes >= f.budget) { adFillFinish('lost'); return; }
        // L'indice (entraînement seulement) : après trois essais ratés sur la même zone, elle clignote en orange.
        if (f.budget === null && f.tries >= AdminCore.FILL_HINT_AFTER) {
            adFillHighlight([f.target]);
            adEl('feedback').textContent += ' ' + t('admin.fill_hint');
        }
    } else if (verdict.kind === 'again') {
        adEl('feedback').textContent = t('admin.fill_again', { name: adItem(verdict.tapped).n });
    } else if (verdict.kind === 'context') {
        adEl('feedback').textContent = t('admin.fill_context', { name: verdict.name });
    } else {
        adEl('feedback').textContent = t(adIsContinent() ? 'admin.fill_out_ct' : 'admin.fill_out');
    }
    adFillHud();
}

// Passer son tour : la zone revient plus tard ; elle coûte une erreur hors entraînement.
function adminFillSkip() {
    const f = adFill;
    if (!f || !f.active || !f.queue.length) return;
    adFillHighlight([]);
    f.queue.push(f.target);
    f.target = f.queue.shift();
    f.tries = 0;
    if (f.budget !== null) {
        f.mistakes++;
        if (f.mistakes >= f.budget) { adFillFinish('lost'); return; }
    }
    adEl('feedback').textContent = '';
    adFillHud();
}

function adminFillGiveUp() {
    if (adFill && adFill.active) adFillFinish('gaveup');
}

// La fin : carte complétée, plus d'erreurs permises, ou abandon. Les zones restantes se montrent en orange ; la carte reste à l'écran.
function adFillFinish(kind) {
    const f = adFill;
    f.active = false;
    adStopTimer();
    const seconds = adFillSeconds();
    const remaining = [f.target].concat(f.queue);
    const won = kind === 'won';
    if (!won) adFillHighlight(remaining);
    adFillSaveBest({ complete: won, found: f.found.size, total: f.total, mistakes: f.mistakes, seconds: Math.round(seconds) });
    adEl('fill-actions').classList.add('hidden');
    adEl('fill-end').classList.remove('hidden');
    adEl('ask').textContent = t(won ? 'admin.fill_won_title' : 'admin.fill_lost_title');
    adEl('sub').textContent = won
        ? t('admin.fill_won', { total: f.total, time: adClock(seconds), n: f.mistakes })
        : t(kind === 'lost' ? 'admin.fill_lost' : 'admin.fill_gaveup', { found: f.found.size, total: f.total });
    adEl('sub').classList.remove('hidden');
    adEl('feedback').textContent = '';
    adFillHud();
    adEl('sub').setAttribute('tabindex', '-1');
    adEl('sub').focus({ preventScroll: true });
}
