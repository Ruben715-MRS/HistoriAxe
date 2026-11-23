// =========================================================================
// === DÉFIS DE CARTES ET DE REPÈRES (écran de jeu, depuis la carte de la Salle de jeux « Jeux géographiques ») ===
// =========================================================================
// Quatre familles, sept formes, des parties de dix questions tirées par des modules purs (qui se testent, sans DOM) :
//   - Silhouettes (SilhouetteCore, js/silhouetteCore.js) : « Quel est ce pays ? » (un contour noir, quatre noms) et « Plus étendu » (deux
//     contours qui remplissent chacun leur case, sans respecter l'échelle : lequel est le plus étendu ? L'échelle réelle n'apparaît qu'après la
//     réponse) ;
//   - Distance à l'estime (DistanceGameCore, js/distanceGameCore.js) : « Combien de km entre ces deux villes ? » (un curseur) et « Laquelle de
//     ces villes est la plus proche ? » ;
//   - Fleuves, lacs et sommets (ReliefQuizCore, js/reliefQuizCore.js) : embouchure, pays traversés, plus long, plus vaste, plus haut ;
//   - Noms d'hier (FormerNamesCore, js/formerNamesCore.js, données assets/geo/former-names.json) : « Noms d'hier, villes d'aujourd'hui » (Leningrad, Edo, Constantinople…)
//     et « Pays qui n'existent plus » (URSS, Yougoslavie, Ceylan…), en QCM dans les deux sens ;
//   - Fuseaux horaires (TimezoneGameCore, js/timezoneGameCore.js, données assets/geo/city-timezones.json) : quelle heure est-il là-bas, quel décalage, quelle ville a
//     la même heure, au 15 janvier ou au 15 juillet (l'heure d'été change les décalages) ;
//   - Histoire (EmpireGuessCore, js/empireGuessCore.js) : « Quel empire est-ce ? » (une zone sur une carte muette) et « Remettre les cartes d'un
//     empire dans l'ordre ».
// Les réglages (zone, difficulté, chrono) sont ceux du Quiz des pays (js/modes/geoquiz.js) : mêmes choix, même enregistrement. La zone ne
// borne que les pays et les villes (silhouettes, distances) ; la difficulté joue partout ; le chrono est celui de chaque question, avec le
// même bonus de vitesse que les Villes du monde (CityGameCore.withSpeed). Rien n'est enregistré.
// Les dessins sont des SVG tracés ici à partir des données (aucune image, aucune bibliothèque de carte : ces jeux marchent hors ligne une fois
// les données en cache). Tout ce qui vient des données passe par textContent ou setAttribute, jamais par du HTML.

const GG_ROUNDS = 10;
const GG_SVG = 'http://www.w3.org/2000/svg';
// Les données dont chaque forme a besoin ; chargées à la demande.
const GG_NEEDS = {
    name: ['countries'], bigger: ['countries'],
    km: ['countries', 'cities'], closest: ['countries', 'cities'],
    relief: ['countries', 'physical'],
    who: ['sea'], order: ['sea'],
    cities_past: ['countries', 'former'], states_past: ['countries', 'former'],
    tz_time: ['countries', 'cities', 'timezones'], tz_gap: ['countries', 'cities', 'timezones'], tz_same: ['countries', 'cities', 'timezones']
};
let ggTzData = null;               // assets/geo/city-timezones.json
let ggTzLoading = null;
let ggTzAll = new Map();           // identifiant de ville → ville avec fuseau (TimezoneGameCore.makeCities)
let ggFormerData = null;           // assets/geo/former-names.json
let ggFormerLoading = null;
const GG_LOADERS = {
    countries: () => countriesLoad(),
    cities: () => cityGameLoad(),
    physical: () => physLoad(),
    sea: () => historyLoadLand(),
    timezones: () => {
        if (ggTzData) return Promise.resolve(true);
        if (!ggTzLoading) {
            ggTzLoading = fetch('assets/geo/city-timezones.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
                .then(d => { ggTzData = d; return true; }).catch(() => { ggTzLoading = null; return false; });
        }
        return ggTzLoading;
    },
    former: () => {
        if (ggFormerData) return Promise.resolve(true);
        if (!ggFormerLoading) {
            ggFormerLoading = fetch('assets/geo/former-names.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
                .then(d => { ggFormerData = d; return true; }).catch(() => { ggFormerLoading = null; return false; });
        }
        return ggFormerLoading;
    }
};
const GG_CREDITS = { name: 'silhouette', bigger: 'silhouette', km: 'distance', closest: 'distance', relief: 'relief', who: 'history', order: 'history', cities_past: 'past', states_past: 'past', tz_time: 'timezones', tz_gap: 'timezones', tz_same: 'timezones' };

let ggForm = 'name';
let ggReturn = 'screen-arcade';
let ggQuestions = [];
let ggIndex = 0;
let ggScore = 0;
let ggAnswered = false;
let ggSequence = [];
let ggSeconds = 0;
let ggTimerId = null;
let ggTimerStart = 0;
let ggGeometries = null;
let ggSeaCache = new Map();

function ggEl(id) { return document.getElementById('gg-' + id); }

// --- Le menu --------------------------------------------------------------------------------------

// Le menu, ouvert depuis la Salle de jeux (`from` : l'écran à retrouver au retour).
function openGeoGamesMenu(from) {
    if (from) ggReturn = from;
    showScreen('screen-geogames', 'forward');
    geoGamesRenderSettings();
    ggShowPanel('menu');
}

// Les réglages du menu : ceux du Quiz des pays, affichés ici aussi (zone, difficulté, chrono).
function geoGamesRenderSettings() {
    if (!ggEl('zone')) return;
    geoQuizRenderCommonSettings('gg');
}

// Un seul panneau visible à la fois : le menu, l'état d'attente, la partie, ou le score.
function ggShowPanel(which) {
    ggStopTimer();
    ggEl('menu').classList.toggle('hidden', which !== 'menu');
    ggEl('status').classList.toggle('hidden', which !== 'status');
    ggEl('play').classList.toggle('hidden', which !== 'play');
    ggEl('end').classList.toggle('hidden', which !== 'end');
}

function ggQuit() {
    ggStopTimer();
    if (!ggEl('menu').classList.contains('hidden')) { showScreen(ggReturn, 'back'); return; }
    openGeoGamesMenu();
}

// --- Le lancement ---------------------------------------------------------------------------------

function openGeoGame(form) {
    if (!GG_NEEDS[form]) return;
    ggForm = form;
    showScreen('screen-geogames', 'forward');
    ggShowPanel('status');
    const status = ggEl('status');
    status.textContent = t('tools.countries_loading');
    Promise.all(GG_NEEDS[form].map(key => GG_LOADERS[key]())).then(results => {
        if (results.some(ok => !ok)) { status.textContent = t('geogames.error'); return; }
        ggStart();
    });
}

function ggStart() {
    const questions = ggBuild(ggForm);
    if (!questions.length) { ggEl('status').textContent = t('geogames.none'); return; }
    ggQuestions = questions;
    ggSeconds = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow()).timer;
    ggIndex = 0;
    ggScore = 0;
    ggEl('status').textContent = '';
    ggEl('credit').textContent = t('geogames.credit_' + GG_CREDITS[ggForm]);
    ggShowPanel('play');
    ggRender();
}

// Les contours des pays : identifiant → géométrie.
function ggGeometryMap() {
    if (!ggGeometries || ggGeometries.source !== countriesData.geo) {
        ggGeometries = new Map(countriesData.geo.features.map(f => [f.properties.id, f.geometry]));
        ggGeometries.source = countriesData.geo;
    }
    return ggGeometries;
}

// Fuseaux horaires : les villes de la zone choisie (toutes les villes du jeu, quelle que soit la difficulté : elle règle ici les décalages et les fausses réponses).
function ggBuildTimezones(form, prefs, opts) {
    const codes = new Set(GeoQuizSessionCore.quizPool(countriesData.facts, Object.assign({}, prefs, { level: 'hard' })).map(c => c.iso2));
    ggTzAll = new Map(TimezoneGameCore.makeCities(cityGameData, ggTzData).map(c => [c.id, c]));
    const pool = Array.from(ggTzAll.values()).filter(c => codes.has(c.cc));
    const paris = pool.find(c => c.cc === 'FR' && c.n === 'Paris');
    return TimezoneGameCore.generate(form, pool, Object.assign({}, opts, { homeId: paris ? paris.id : null }));
}

function ggBuild(form) {
    const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
    const opts = { count: GG_ROUNDS, level: prefs.level, difficulty: prefs.level };
    if (form === 'name' || form === 'bigger') {
        const pool = SilhouetteCore.eligiblePool(GeoQuizSessionCore.quizPool(countriesData.facts, prefs), ggGeometryMap());
        return SilhouetteCore.generate(form, pool, { count: GG_ROUNDS, difficulty: GeoQuizSessionCore.LEVELS[prefs.level].distractors });
    }
    if (form === 'km' || form === 'closest') return DistanceGameCore.generate(form, cityGameCities(), opts);
    if (form === 'tz_time' || form === 'tz_gap' || form === 'tz_same') return ggBuildTimezones(form, prefs, opts);
    if (form === 'cities_past' || form === 'states_past') return FormerNamesCore.generate(form, ggFormerData, countriesData.facts, opts);
    if (form === 'relief') return ReliefQuizCore.generate(physData.items, physData.facts, countriesData.facts, opts);
    return EmpireGuessCore.generate(form, HistoryMapsCore.ENTITIES, opts);
}

// --- Les noms (tout vient des données : textContent) -----------------------------------------------

function ggCountry(id) {
    return countriesData.byId.get(id) || countriesData.facts.find(c => c.id === id) || { id: id, n: id };
}

function ggCityLabel(id) {
    const city = cityGameById(id);
    return city.n + ' (' + cityGameCountry(city.cc) + ')';
}

// La bonne réponse, en toutes lettres : pour la correction.
function ggAnswerLabel(q) {
    if (q.ask === 'name') return ggCountry(q.target).n;
    if (q.ask === 'bigger') return ggCountry(q.answer).n;
    if (q.ask === 'closest') return ggCityLabel(q.answer);
    if (q.ask === 'who') return HistoryMapsCore.entityById(q.entity).name;
    if (q.ask === 'km') return DistanceGameCore.formatKm(q.km);
    if (q.ask.indexOf('tz_') === 0) return ggTzOptionLabel(q, q.options.find(o => o.key === q.answer));
    return q.options.find(o => o.key === q.answer).label;
}

// --- Le dessin --------------------------------------------------------------------------------------

function ggSvg(viewBox, label) {
    const svg = document.createElementNS(GG_SVG, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('focusable', 'false');
    if (label) { svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', label); } else { svg.setAttribute('aria-hidden', 'true'); }
    return svg;
}

function ggPath(d, className, attrs) {
    const path = document.createElementNS(GG_SVG, 'path');
    path.setAttribute('d', d);
    if (className) path.setAttribute('class', className);
    Object.keys(attrs || {}).forEach(k => path.setAttribute(k, attrs[k]));
    return path;
}

// Une silhouette dans un cadre carré de `side` km (le même pour deux silhouettes comparées : la même échelle).
function ggShapeSvg(shape, side, label) {
    const svg = ggSvg((-side / 2) + ' ' + (-side / 2) + ' ' + side + ' ' + side, label);
    svg.setAttribute('class', 'gg-shape');
    svg.appendChild(ggPath(shape.d, 'gg-shape-path', { 'fill-rule': 'evenodd' }));
    return svg;
}

// La mer d'un cadre, calculée une fois (49 000 caractères de tracé) pour toutes les cartes d'une question.
function ggSeaFor(frame) {
    const key = [frame.minLon, frame.maxLon, frame.minLat, frame.maxLat].join(',');
    if (!ggSeaCache.has(key)) {
        if (ggSeaCache.size > 8) ggSeaCache.clear();
        ggSeaCache.set(key, EmpireGuessCore.seaPath(historyLand, frame));
    }
    return ggSeaCache.get(key);
}

// Une carte muette : la terre, la zone de l'empire, puis la mer par-dessus (les contours tracés à la main débordent sur l'eau).
function ggMapSvg(entity, snapshot, frame, label) {
    const vb = EmpireGuessCore.viewBoxOf(frame);
    const svg = ggSvg('0 0 ' + vb.w + ' ' + vb.h, label);
    svg.setAttribute('class', 'gg-map');
    const land = document.createElementNS(GG_SVG, 'rect');
    land.setAttribute('width', vb.w);
    land.setAttribute('height', vb.h);
    land.setAttribute('class', 'gg-land');
    svg.appendChild(land);
    snapshot.zones.forEach(zone => {
        const color = zone.color || entity.color;
        svg.appendChild(ggPath(EmpireGuessCore.zonesPath({ zones: [zone] }, frame), 'gg-zone', { fill: color, stroke: color }));
    });
    svg.appendChild(ggPath(ggSeaFor(frame), 'gg-sea'));
    return svg;
}

// --- Une question -----------------------------------------------------------------------------------

function ggRowMode(on) { ggEl('options').classList.toggle('gg-row', on); }

function ggRender() {
    // Chaque question repart du haut de l'écran : sinon, après « Question suivante », on reste en bas de la page et on voit mal le contour ou la carte.
    document.getElementById('screen-geogames').scrollTop = 0;
    const q = ggQuestions[ggIndex];
    ggAnswered = false;
    ggSequence = [];
    ggEl('progress').textContent = t('geogames.progress', { n: ggIndex + 1, total: ggQuestions.length });
    ggEl('score-now').textContent = t('geogames.score_now', { score: ggScore });
    ggEl('visual').replaceChildren();
    ggEl('options').replaceChildren();
    ggRowMode(false);
    ggEl('sub').textContent = '';
    ggEl('sub').classList.add('hidden');
    ggEl('sub').classList.remove('gg-sub-strong');
    ggEl('slider').classList.add('hidden');
    ggEl('sequence').textContent = '';
    ggEl('sequence').classList.add('hidden');
    ggEl('reset').classList.add('hidden');
    ggEl('feedback').textContent = '';
    ggEl('reveal').classList.add('hidden');
    ggEl('reveal').replaceChildren();
    ggEl('next').classList.add('hidden');
    if (q.ask === 'name') ggRenderName(q);
    else if (q.ask === 'bigger') ggRenderBigger(q);
    else if (q.ask === 'km') ggRenderKm(q);
    else if (q.ask === 'closest') ggRenderClosest(q);
    else if (q.ask === 'who') ggRenderWho(q);
    else if (q.ask === 'order') ggRenderOrder(q);
    else if (/^(city_|state_)/.test(q.ask)) ggRenderPast(q);
    else if (q.ask.indexOf('tz_') === 0) ggRenderTz(q);
    else ggRenderRelief(q);
    ggStartTimer();
}

function ggSetSub(text) {
    ggEl('sub').textContent = text;
    ggEl('sub').classList.toggle('hidden', !text);
}

// Les réponses en QCM : des boutons de texte.
function ggFillOptions(items, onPick) {
    ggEl('options').replaceChildren(...items.map(item => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        btn.dataset.key = item.key;
        btn.textContent = item.label;
        btn.onclick = () => onPick(item.key);
        return btn;
    }));
}

function ggOptionButtons() { return Array.from(ggEl('options').children); }

// « Quel est ce pays ? »
function ggRenderName(q) {
    ggEl('ask').textContent = t('geogames.ask_name');
    const shape = SilhouetteCore.shapeOf(ggGeometryMap().get(q.target), q.target);
    const svg = ggShapeSvg(shape, SilhouetteCore.sharedSide([shape]), t('geogames.shape_label'));
    ggEl('visual').replaceChildren(svg);
    ggFillOptions(q.options.map(id => ({ key: id, label: ggCountry(id).n })), key => ggPickChoice(q, key, q.target));
}

// « Lequel est le plus étendu ? » : chaque contour remplit sa case (à la même échelle, la taille à l'écran donnerait la réponse sans rien savoir) ;
// la superficie, et l'échelle réelle, ne se montrent qu'après la réponse.
function ggRenderBigger(q) {
    ggEl('ask').textContent = t('geogames.ask_bigger');
    ggSetSub(t('geogames.bigger_hint'));
    const shapes = q.options.map(id => SilhouetteCore.shapeOf(ggGeometryMap().get(id), id));
    ggRowMode(true);
    ggEl('options').replaceChildren(...q.options.map((id, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gg-card';
        btn.dataset.key = id;
        btn.setAttribute('aria-label', t('geogames.shape_option', { n: i + 1 }));
        const caption = document.createElement('span');
        caption.className = 'gg-caption hidden';
        btn.append(ggShapeSvg(shapes[i], SilhouetteCore.sharedSide([shapes[i]]), ''), caption);
        btn.onclick = () => ggPickChoice(q, id, q.answer);
        return btn;
    }));
}

// « Combien de kilomètres ? » : le curseur et sa valeur.
function ggRenderKm(q) {
    ggEl('ask').textContent = t('geogames.ask_km', { a: ggCityLabel(q.a), b: ggCityLabel(q.b) });
    const range = ggEl('range');
    range.value = '500';
    ggKmUpdate();
    ggEl('slider').classList.remove('hidden');
}

function ggKmGuess() { return DistanceGameCore.positionToKm(Number(ggEl('range').value) / 1000); }

function ggKmUpdate() {
    const text = DistanceGameCore.formatKm(ggKmGuess());
    ggEl('range-value').textContent = t('geogames.km_value', { km: text });
    ggEl('range').setAttribute('aria-valuetext', text);
}

function ggSubmitKm() {
    if (ggAnswered) return;
    const q = ggQuestions[ggIndex];
    const guess = ggKmGuess();
    const base = DistanceGameCore.points(guess, q.km);
    const points = ggAward(base, DistanceGameCore.POINTS);
    ggEl('slider').classList.add('hidden');
    ggEl('feedback').textContent = t('geogames.km_' + DistanceGameCore.verdict(base), {
        truth: DistanceGameCore.formatKm(q.km), guess: DistanceGameCore.formatKm(guess), points: points
    });
    ggRevealList(t('geogames.reveal_km'), [[ggCityLabel(q.a) + ' ↔ ' + ggCityLabel(q.b), DistanceGameCore.formatKm(q.km)]]);
    ggShowNext();
}

// « Laquelle est la plus proche ? »
function ggRenderClosest(q) {
    ggEl('ask').textContent = t('geogames.ask_closest', { ref: ggCityLabel(q.ref) });
    ggFillOptions(q.options.map(id => ({ key: id, label: ggCityLabel(id) })), key => ggPickChoice(q, key, q.answer));
}

// « Quel empire est-ce ? »
function ggRenderWho(q) {
    ggEl('ask').textContent = t('geogames.ask_who');
    const entity = HistoryMapsCore.entityById(q.entity);
    const snapshot = HistoryMapsCore.snapshotOf(entity, q.snapshot);
    ggEl('visual').replaceChildren(ggMapSvg(entity, snapshot, EmpireGuessCore.frameOf([snapshot]), t('geogames.map_label')));
    ggFillOptions(q.options.map(id => ({ key: id, label: HistoryMapsCore.entityById(id).name })), key => ggPickChoice(q, key, q.entity));
}

// « Remettez les cartes dans l'ordre » : on touche les cartes du plus ancien au plus récent.
function ggRenderOrder(q) {
    const entity = HistoryMapsCore.entityById(q.entity);
    ggEl('ask').textContent = t('geogames.ask_order', { name: entity.name });
    ggSetSub(t('geogames.order_hint'));
    const snapshots = q.snapshots.map(id => HistoryMapsCore.snapshotOf(entity, id));
    const frame = EmpireGuessCore.frameOf(snapshots);
    ggRowMode(true);
    ggEl('options').replaceChildren(...snapshots.map((snapshot, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gg-card gg-card-map';
        btn.dataset.key = snapshot.id;
        btn.setAttribute('aria-label', t('geogames.order_option', { n: i + 1 }));
        const badge = document.createElement('span');
        badge.className = 'gg-rank';
        const caption = document.createElement('span');
        caption.className = 'gg-caption hidden';
        btn.append(badge, ggMapSvg(entity, snapshot, frame, ''), caption);
        btn.onclick = () => ggPickOrder(q, snapshot.id);
        return btn;
    }));
    ggEl('sequence').classList.remove('hidden');
}

// --- Fuseaux horaires ---------------------------------------------------------------------------

function ggTzOptionLabel(q, option) {
    if (q.ask === 'tz_same') return option.label + ' (' + cityGameCountry(option.cc) + ')';
    if (q.ask === 'tz_time') return option.label + (option.day === 1 ? ' ' + t('geogames.tz_next_day') : option.day === -1 ? ' ' + t('geogames.tz_prev_day') : '');
    return option.label;
}

// Les noms de villes vont dans la ligne du dessous (« Le Caire », « La Havane » : pas de « à Le Caire »).
function ggRenderTz(q) {
    const from = ggTzAll.get(q.from);
    const month = t('geogames.month_' + q.season);
    ggEl('ask').textContent = t('geogames.ask_' + q.ask);
    if (q.ask === 'tz_same') ggSetSub(t('geogames.tz_sub_same', { from: from.n, month: month }));
    else {
        const to = ggTzAll.get(q.to);
        ggSetSub(t(q.ask === 'tz_time' ? 'geogames.tz_sub_time' : 'geogames.tz_sub_gap', { from: from.n, to: to.n, clock: q.clock, month: month }));
    }
    ggEl('sub').classList.add('gg-sub-strong');   // l'heure de départ est l'information qu'il faut lire
    ggFillOptions(q.options.map(o => ({ key: o.key, label: ggTzOptionLabel(q, o) })), key => ggPickChoice(q, key, q.answer));
}

// La correction : le décalage de chaque ville par rapport à UTC, et à l'heure d'été quand il change.
function ggRevealTz(q) {
    const ids = q.ask === 'tz_same' ? [q.from].concat(q.options.map(o => o.key)) : [q.from, q.to];
    const rows = ids.map(id => {
        const c = ggTzAll.get(id);
        const utc = TimezoneGameCore.formatUtc(TimezoneGameCore.offsetOf(c, q.season));
        return [c.n, TimezoneGameCore.hasDst(c) ? t('geogames.tz_dst', { now: utc, jan: TimezoneGameCore.formatUtc(c.jan), jul: TimezoneGameCore.formatUtc(c.jul) }) : utc];
    });
    ggRevealList(t('geogames.tz_reveal_title', { month: t('geogames.month_' + q.season) }), rows, t('geogames.tz_note'));
}

// Noms d'hier : le nom (ancien ou actuel) sur sa ligne, la question au-dessus (pas d'article à accorder), puis un QCM.
function ggRenderPast(q) {
    ggEl('ask').textContent = t('geogames.ask_' + q.ask);
    const sub = { city_o2n: 'old', city_n2o: 'now', state_renamed: 'old', state_part: 'state', state_which: 'country' }[q.ask];
    ggSetSub(t('geogames.past_sub_' + sub, { name: q.subject, era: q.era }));
    ggFillOptions(q.options, key => ggPickChoice(q, key, q.answer));
}

// Les fleuves, lacs et sommets : un nom (pour l'embouchure et les pays) ou une comparaison, puis un QCM.
function ggRenderRelief(q) {
    ggEl('ask').textContent = t('geogames.ask_' + q.ask);
    if (!ReliefQuizCore.COMPARE[q.ask]) {
        ggSetSub(t('geogames.relief_river', { name: q.name }));
    }
    ggFillOptions(q.options, key => ggPickChoice(q, key, q.answer));
}

// --- Les réponses -----------------------------------------------------------------------------------

// Les points d'une question : le barème de la forme, plus le bonus de vitesse du chrono.
function ggAward(base, max) {
    const points = CityGameCore.withSpeed(base, max, ggRemaining(), ggSeconds);
    ggScore += points;
    return points;
}

// Une réponse à choix unique (un bouton, ou une carte) : `key` est la réponse donnée, `right` la bonne.
function ggPickChoice(q, key, right) {
    if (ggAnswered) return;
    const correct = key === right;
    const points = ggAward(correct ? 100 : 0, 100);
    ggOptionButtons().forEach(btn => {
        btn.disabled = true;
        if (btn.dataset.key === right) btn.classList.add('correct');
        else if (btn.dataset.key === key) btn.classList.add('wrong');
    });
    ggEl('feedback').textContent = correct ? t('geogames.right', { points: points }) : t('geogames.wrong', { answer: ggAnswerLabel(q) });
    ggRevealFor(q);
    ggShowNext();
}

// « Remettre dans l'ordre » : une carte touchée prend le rang suivant.
function ggPickOrder(q, id) {
    if (ggAnswered || ggSequence.indexOf(id) !== -1) return;
    ggSequence.push(id);
    const button = ggOptionButtons().find(b => b.dataset.key === id);
    button.classList.add('placed');
    button.querySelector('.gg-rank').textContent = String(ggSequence.length);
    ggEl('reset').classList.remove('hidden');
    ggEl('sequence').textContent = t('geogames.order_sequence', { n: ggSequence.length, total: q.size });
    if (ggSequence.length === q.size) ggFinishOrder(q);
}

function geoGamesResetOrder() {
    if (ggAnswered) return;
    ggSequence = [];
    ggOptionButtons().forEach(b => { b.classList.remove('placed'); b.querySelector('.gg-rank').textContent = ''; });
    ggEl('reset').classList.add('hidden');
    ggEl('sequence').textContent = '';
}

function ggFinishOrder(q) {
    const base = EmpireGuessCore.orderPoints(ggSequence, q.answer);
    const points = ggAward(base, EmpireGuessCore.POINTS);
    ggOptionButtons().forEach(b => {
        b.disabled = true;
        const rank = ggSequence.indexOf(b.dataset.key);
        b.classList.add(q.answer[rank] === b.dataset.key ? 'correct' : 'wrong');
    });
    ggEl('reset').classList.add('hidden');
    ggEl('sequence').textContent = '';
    ggEl('feedback').textContent = t('geogames.order_result', { n: EmpireGuessCore.placed(ggSequence, q.answer), total: q.size, points: points });
    ggRevealFor(q);
    ggShowNext();
}

// Le temps est écoulé : zéro point, et la correction s'affiche.
function ggTimeout() {
    const q = ggQuestions[ggIndex];
    ggOptionButtons().forEach(b => { b.disabled = true; });
    ggEl('slider').classList.add('hidden');
    ggEl('reset').classList.add('hidden');
    ggEl('sequence').textContent = '';
    ggEl('feedback').textContent = q.ask === 'order' ? t('geogames.timeout_plain') : t('geogames.timeout', { answer: ggAnswerLabel(q) });
    if (q.ask === 'km') ggRevealList(t('geogames.reveal_km'), [[ggCityLabel(q.a) + ' ↔ ' + ggCityLabel(q.b), DistanceGameCore.formatKm(q.km)]]);
    else ggRevealFor(q);
    ggShowNext();
}

// --- La correction ----------------------------------------------------------------------------------

// Une liste « titre : valeur » sous la réponse ; tout est posé par textContent.
function ggRevealList(title, rows, note) {
    const box = ggEl('reveal');
    const heading = document.createElement('p');
    heading.className = 'tool-small';
    heading.textContent = title;
    const list = document.createElement('ul');
    list.className = 'tool-area-reveal-list';
    rows.forEach(row => {
        const li = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = row[0];
        li.append(name);
        if (row[1]) li.append(document.createTextNode(' — ' + row[1]));
        list.append(li);
    });
    box.replaceChildren(heading, list);
    if (note) {
        const p = document.createElement('p');
        p.className = 'tool-small';
        p.textContent = note;
        box.append(p);
    }
    box.classList.remove('hidden');
}

function ggCaption(button, text) {
    const caption = button.querySelector('.gg-caption');
    caption.textContent = text;
    caption.classList.remove('hidden');
}

function ggRevealFor(q) {
    if (q.ask === 'bigger') {
        // Les deux contours passent à la même échelle : la vraie différence de taille se voit enfin.
        const shapes = q.options.map(id => SilhouetteCore.shapeOf(ggGeometryMap().get(id), id));
        const side = SilhouetteCore.sharedSide(shapes);
        ggOptionButtons().forEach(b => b.querySelector('svg').setAttribute('viewBox', (-side / 2) + ' ' + (-side / 2) + ' ' + side + ' ' + side));
        ggOptionButtons().forEach(b => ggCaption(b, ggCountry(b.dataset.key).n + ' — ' + RankOrderCore.amountText('area', ggCountry(b.dataset.key).area)));
        ggRevealList(t('geogames.reveal_bigger'), q.options.slice().sort((a, b) => ggCountry(b).area - ggCountry(a).area)
            .map(id => [ggCountry(id).n, RankOrderCore.amountText('area', ggCountry(id).area)]), t('geogames.bigger_note'));
    } else if (q.ask === 'closest') {
        const rows = q.options.slice().sort((a, b) => q.kms[a] - q.kms[b]).map(id => [ggCityLabel(id), DistanceGameCore.formatKm(q.kms[id])]);
        ggRevealList(t('geogames.reveal_closest', { ref: ggCityLabel(q.ref) }), rows);
    } else if (q.ask === 'who') {
        const entity = HistoryMapsCore.entityById(q.entity);
        const snapshot = HistoryMapsCore.snapshotOf(entity, q.snapshot);
        ggRevealList(entity.name, [[snapshot.label + ' (' + EmpireGuessCore.formatYear(snapshot.year) + ')', snapshot.text]], entity.summary);
    } else if (q.ask === 'order') {
        const entity = HistoryMapsCore.entityById(q.entity);
        ggOptionButtons().forEach(b => {
            const snapshot = HistoryMapsCore.snapshotOf(entity, b.dataset.key);
            ggCaption(b, snapshot.label + ' — ' + EmpireGuessCore.formatYear(snapshot.year));
        });
        ggRevealList(t('geogames.reveal_order', { name: entity.name }), q.answer.map(id => {
            const snapshot = HistoryMapsCore.snapshotOf(entity, id);
            return [EmpireGuessCore.formatYear(snapshot.year) + ' · ' + snapshot.label, snapshot.text];
        }));
    } else if (q.ask.indexOf('tz_') === 0) {
        ggRevealTz(q);
    } else if (/^(city_|state_)/.test(q.ask)) {
        ggRevealList(q.old + ' → ' + q.current, q.place ? [[t('geogames.reveal_today'), q.place]] : [], q.note);
    } else if (q.ask === 'name') {
        const c = ggCountry(q.target);
        ggRevealList(c.n, [[t('geogames.reveal_capital'), c.cap], [t('geogames.reveal_area'), RankOrderCore.amountText('area', c.area)]]);
    } else {
        ggRevealRelief(q);
    }
}

function ggRevealRelief(q) {
    const facts = physData.facts;
    if (ReliefQuizCore.COMPARE[q.ask]) {
        const field = ReliefQuizCore.COMPARE[q.ask].field;
        const rows = q.options.slice().sort((a, b) => ReliefQuizCore.parseNumber(facts[b.key][field]) - ReliefQuizCore.parseNumber(facts[a.key][field]))
            .map(o => [o.label, facts[o.key][field]]);
        ggRevealList(t('geogames.reveal_' + q.ask), rows, facts[q.answer].n);
        return;
    }
    const fact = facts[q.item] || {};
    const rows = [];
    if (fact.len) rows.push([t('geogames.relief_len'), fact.len]);
    if (fact.mouth) rows.push([t('geogames.relief_mouth'), fact.mouth]);
    if (fact.cty) rows.push([t('geogames.relief_cty'), fact.cty]);
    ggRevealList(q.name, rows, fact.n);
}

function ggShowNext() {
    ggAnswered = true;
    ggStopTimer();
    const last = ggIndex === ggQuestions.length - 1;
    const next = ggEl('next');
    next.textContent = t(last ? 'geoquiz.finish' : 'geoquiz.next');
    next.classList.remove('hidden');
    next.focus({ preventScroll: true });
}

function geoGamesNext() {
    ggIndex++;
    if (ggIndex >= ggQuestions.length) { ggEnd(); return; }
    ggRender();
}

function ggEnd() {
    ggShowPanel('end');
    const max = ggQuestions.length * 100;
    ggEl('score').textContent = ggSeconds ? t('geogames.score_timed', { score: ggScore }) : t('geogames.score_end', { score: ggScore, max: max });
    ggEl('score').focus({ preventScroll: true });
}

function geoGamesReplay() {
    openGeoGame(ggForm);
}

// --- Le chrono (celui du Quiz des pays) ---------------------------------------------------------------

function ggStartTimer() {
    ggStopTimer();
    ggEl('timer').classList.toggle('hidden', !ggSeconds);
    if (!ggSeconds) return;
    ggTimerStart = performance.now();
    ggTimerTick();
    ggTimerId = setInterval(ggTimerTick, 100);
}

function ggStopTimer() {
    if (ggTimerId !== null) clearInterval(ggTimerId);
    ggTimerId = null;
}

function ggRemaining() {
    if (!ggSeconds) return null;
    return Math.max(0, Math.min(1, 1 - (performance.now() - ggTimerStart) / 1000 / ggSeconds));
}

function ggTimerTick() {
    const remaining = ggRemaining();
    if (remaining === null) return;
    const box = ggEl('timer');
    ggEl('timer-fill').style.width = (remaining * 100).toFixed(1) + '%';
    ggEl('timer-text').textContent = t('geoquiz.timer_seconds', { n: Math.ceil(remaining * ggSeconds) });
    box.setAttribute('aria-valuenow', String(Math.round(remaining * 100)));
    box.classList.toggle('is-low', remaining <= 0.25);
    if (remaining <= 0 && !ggAnswered) ggTimeout();
}
