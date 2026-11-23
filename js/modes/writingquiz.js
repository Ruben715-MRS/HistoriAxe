// =========================================================================
// === QUIZ DES ÉCRITURES (écran de jeu, depuis la carte de la Salle de jeux ou la fiche de l'Atlas des écritures) ===
// =========================================================================
// Trois jeux de dix questions, tirés par WritingQuizCore (js/writingQuizCore.js) à partir des données de l'Atlas des écritures :
//   - « Quelle est cette écriture ? » : un texte, quatre noms ;
//   - « Où est née cette écriture ? » : un nom ou un extrait, à situer en touchant son berceau sur une carte muette (points selon la distance) ;
//   - « Classer par ancienneté » : quatre écritures, de la plus ancienne à la plus récente.
// Réglages : les écritures de la partie (toutes, actuelles ou historiques) et le chrono du Quiz des pays (mêmes choix, même enregistrement ;
// js/modes/geoquiz.js). Les barèmes sont ceux des Villes du monde. Rien n'est enregistré. Le texte d'une question vient des données et passe par
// textContent, jamais par du HTML ; `lang` et `dir` choisissent la bonne police et le bon sens d'écriture.

const WQ_WORLD = [[-170, -58], [190, 78]];
const WQ_FILL = { light: '#dfe6ee', dark: '#334155' };

let wqForm = 'name';
let wqScope = 'all';
let wqReturn = 'screen-arcade';
let wqQuestions = [];
let wqIndex = 0;
let wqScore = 0;
let wqAnswered = false;
let wqSequence = [];
let wqMap = null;
let wqMapReady = false;
let wqMapQueue = [];
let wqSeconds = 0;
let wqTimerId = null;
let wqTimerStart = 0;

// Le menu, ouvert depuis la Salle de jeux ou la fiche de l'Atlas (`from` : l'écran à retrouver au retour).
function openWritingQuizMenu(from) {
    if (from) wqReturn = from;
    showScreen('screen-writingquiz', 'forward');
    writingQuizRenderSettings();
    wqShowPanel('menu');
}

function writingQuizRenderSettings() {
    const scopes = WritingQuizCore.SCOPES.map(key => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'geoquiz-chip';
        btn.dataset.pref = 'scope';
        btn.textContent = t('writingquiz.scope_' + key);
        btn.setAttribute('aria-pressed', key === wqScope ? 'true' : 'false');
        btn.onclick = () => { wqScope = key; writingQuizRenderSettings(); const kept = document.querySelector('#wq-scope .geoquiz-chip[aria-pressed="true"]'); if (kept) kept.focus({ preventScroll: true }); };
        return btn;
    });
    document.getElementById('wq-scope').replaceChildren(...scopes);
    const prefs = geoQuizPrefsNow();
    geoQuizFillChips('wq-timer-choice', GeoQuizSessionCore.TIMERS.map(s => ({ value: s, label: t('geoquiz.timer_' + s) })), 'timer', prefs.timer);
}

function openWritingQuizGame(form) {
    wqForm = form;
    showScreen('screen-writingquiz', 'forward');
    wqShowPanel('status');
    const status = document.getElementById('wq-status');
    status.textContent = t('tools.countries_loading');
    const onMap = form === 'map';
    const library = onMap ? atlasLoadLibrary() : Promise.resolve(true);
    const land = onMap ? historyLoadLand() : Promise.resolve(true);
    Promise.all([writingLoad(), countriesLoad(), library, land]).then(([ok, countries, libOk, landOk]) => {
        if (!ok || !countries) { status.textContent = t('tools.writing_error'); return; }
        if (!libOk || !landOk) { status.textContent = t('tools.countries_no_map'); return; }
        if (onMap && !wqEnsureMap()) { status.textContent = t('tools.countries_no_webgl'); return; }
        wqStart();
    });
}

function wqStart() {
    const questions = WritingQuizCore.generate(writingData.scripts, wqForm, { scope: wqScope });
    if (!questions.length) { document.getElementById('wq-status').textContent = t('writingquiz.none'); return; }
    wqQuestions = questions;
    wqSeconds = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow()).timer;
    wqIndex = 0;
    wqScore = 0;
    document.getElementById('wq-status').textContent = '';
    wqShowPanel('play');
    wqRender();
}

function wqShowPanel(which) {
    wqStopTimer();
    document.getElementById('wq-menu').classList.toggle('hidden', which !== 'menu');
    document.getElementById('wq-status').classList.toggle('hidden', which !== 'status');
    document.getElementById('wq-play').classList.toggle('hidden', which !== 'play');
    document.getElementById('wq-end').classList.toggle('hidden', which !== 'end');
}

function wqScript(id) { return writingData.byId.get(id); }

// Le texte d'une question, dans sa graphie, sous la consigne.
function wqSampleOf(script, q) {
    return (script.samples && script.samples[q.sample || 0]) || script;
}

function wqShowSample(script, q) {
    const box = document.getElementById('wq-sample');
    box.classList.toggle('hidden', !script);
    if (!script) return;
    const sample = wqSampleOf(script, q);
    box.textContent = sample.text;
    box.setAttribute('lang', sample.lang);
    box.setAttribute('dir', sample.dir);
}

function wqAsk(q) {
    if (q.ask === 'order') return t('writingquiz.ask_order');
    if (q.form === 'name') return t('writingquiz.ask_name');
    if (q.ask === 'text') return t('writingquiz.ask_map_text');
    return t('writingquiz.ask_map', { name: wqScript(q.target).name });
}

function wqRender() {
    // Chaque question repart du haut de l'écran : sinon, après « Question suivante », on reste en bas de la page et on voit mal le contour ou la carte.
    document.getElementById('screen-writingquiz').scrollTop = 0;
    const q = wqQuestions[wqIndex];
    wqAnswered = false;
    wqSequence = [];
    document.getElementById('wq-progress').textContent = t('writingquiz.progress', { n: wqIndex + 1, total: wqQuestions.length });
    document.getElementById('wq-score-now').textContent = t('writingquiz.score_now', { score: wqScore });
    document.getElementById('wq-ask').textContent = wqAsk(q);
    const onMap = q.form === 'map';
    const ordering = q.form === 'order';
    wqShowSample(q.form === 'name' || q.ask === 'text' ? wqScript(q.target) : null, q);
    document.getElementById('wq-reveal').classList.add('hidden');
    document.getElementById('wq-map-wrap').classList.toggle('hidden', !onMap);
    document.getElementById('wq-options').classList.toggle('hidden', onMap);
    document.getElementById('wq-sequence').classList.toggle('hidden', !ordering);
    document.getElementById('wq-sequence').textContent = '';
    document.getElementById('wq-reset').classList.add('hidden');
    if (!onMap) {
        document.getElementById('wq-options').replaceChildren(...q.options.map((o, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = ordering ? 'quiz-option ordre-card' : 'quiz-option';
            if (ordering) {
                const badge = document.createElement('span');
                badge.className = 'ordre-rank';
                const label = document.createElement('span');
                label.className = 'ordre-card-title';
                label.textContent = o.value;
                btn.append(badge, label);
            } else {
                btn.textContent = o.value;
            }
            btn.onclick = () => (ordering ? wqPick(i) : wqAnswer(i));
            return btn;
        }));
    } else {
        wqMapWhenReady(() => wqResetMap());
    }
    document.getElementById('wq-feedback').textContent = '';
    document.getElementById('wq-next').classList.add('hidden');
    wqStartTimer();
}

// --- Le chrono (celui du Quiz des pays) ------------------------------------------------------------------
function wqStartTimer() {
    wqStopTimer();
    document.getElementById('wq-timer').classList.toggle('hidden', !wqSeconds);
    if (!wqSeconds) return;
    wqTimerStart = performance.now();
    wqTimerTick();
    wqTimerId = setInterval(wqTimerTick, 100);
}

function wqStopTimer() {
    if (wqTimerId !== null) clearInterval(wqTimerId);
    wqTimerId = null;
}

function wqRemaining() {
    if (!wqSeconds) return null;
    const elapsed = (performance.now() - wqTimerStart) / 1000;
    return Math.max(0, Math.min(1, 1 - elapsed / wqSeconds));
}

function wqTimerTick() {
    const remaining = wqRemaining();
    if (remaining === null) return;
    const box = document.getElementById('wq-timer');
    document.getElementById('wq-timer-fill').style.width = (remaining * 100).toFixed(1) + '%';
    document.getElementById('wq-timer-text').textContent = t('geoquiz.timer_seconds', { n: Math.ceil(remaining * wqSeconds) });
    box.setAttribute('aria-valuenow', String(Math.round(remaining * 100)));
    box.classList.toggle('is-low', remaining <= 0.25);
    if (remaining <= 0 && !wqAnswered) wqTimeout();
}

// Le temps est écoulé : une erreur, et la bonne réponse s'affiche.
function wqTimeout() {
    wqAnswered = true;
    const q = wqQuestions[wqIndex];
    const feedback = document.getElementById('wq-feedback');
    if (q.form === 'map') {
        const script = wqScript(q.target);
        wqRevealOnMap(script, null);
        wqShowReveal(script, q);
        feedback.textContent = t('geoquiz.timeout', { answer: script.originName });
    } else if (q.form === 'order') {
        document.querySelectorAll('#wq-options .quiz-option').forEach(b => { b.disabled = true; });
        document.getElementById('wq-reset').classList.add('hidden');
        feedback.textContent = t('geoquiz.timeout', { answer: wqOrderText(q) });
    } else {
        const buttons = Array.from(document.querySelectorAll('#wq-options .quiz-option'));
        const correct = q.options.findIndex(o => o.id === q.target);
        buttons.forEach((b, k) => { b.disabled = true; if (k === correct) b.classList.add('correct'); });
        wqShowReveal(wqScript(q.target), q);
        feedback.textContent = t('geoquiz.timeout', { answer: buttons[correct].textContent });
    }
    wqShowNext();
}

// Une fois la réponse donnée : ce que l'écriture est (type, époque, berceau), avec sa translittération et son sens quand il y en a.
function wqShowReveal(script, q) {
    const box = document.getElementById('wq-reveal');
    const sample = wqSampleOf(script, q);
    const lines = [script.name + ' — ' + script.type + ', ' + WritingCore.periodText(script) + ' · ' + script.originName];
    // La langue du texte montré, quand l'écriture en a plusieurs (le cyrillique : russe, ukrainien…).
    if (script.samples && script.samples.length > 1 && (q.form === 'name' || q.ask === 'text')) lines.push(t('writingquiz.sample_language', { language: sample.language }));
    if (sample.translit) lines.push(sample.translit);
    if (sample.meaning) lines.push(sample.meaning);
    box.replaceChildren(...lines.map((text, i) => {
        const p = document.createElement('p');
        p.className = text === sample.translit ? 'tool-writing-translit' : 'tool-small';
        p.textContent = text;
        return p;
    }));
    box.classList.remove('hidden');
}

function wqOrderText(q) {
    return q.ids.map(id => { const s = wqScript(id); return s.name + ' (' + WritingCore.startText(s) + ')'; }).join(' › ');
}

function wqAnswer(i) {
    if (wqAnswered) return;
    const remaining = wqRemaining();
    const q = wqQuestions[wqIndex];
    const buttons = Array.from(document.querySelectorAll('#wq-options .quiz-option'));
    const correct = q.options.findIndex(o => o.id === q.target);
    buttons.forEach((b, k) => { b.disabled = true; if (k === correct) b.classList.add('correct'); });
    const feedback = document.getElementById('wq-feedback');
    if (i === correct) {
        const points = CityGameCore.withSpeed(CityGameCore.QCM_POINTS, CityGameCore.QCM_POINTS, remaining, wqSeconds);
        wqScore += points;
        feedback.textContent = t('writingquiz.right', { points: points });
    } else {
        buttons[i].classList.add('wrong');
        feedback.textContent = t('writingquiz.wrong', { answer: buttons[correct].textContent });
    }
    wqShowReveal(wqScript(q.target), q);
    wqShowNext();
}

// « Classer » : on choisit les écritures dans l'ordre, de la plus ancienne à la plus récente. Quatre choix, puis la correction.
function wqPick(i) {
    if (wqAnswered) return;
    const q = wqQuestions[wqIndex];
    const button = document.querySelectorAll('#wq-options .quiz-option')[i];
    wqSequence.push(q.options[i].id);
    button.disabled = true;
    button.classList.add('placed');
    button.querySelector('.ordre-rank').textContent = String(wqSequence.length);
    document.getElementById('wq-sequence').textContent = t('writingquiz.order_sequence', { list: wqSequence.map(id => wqScript(id).name).join(' › ') });
    document.getElementById('wq-reset').classList.remove('hidden');
    if (wqSequence.length === WritingQuizCore.ORDER_SIZE) wqFinishOrder(q);
}

function writingQuizResetOrder() {
    if (wqAnswered) return;
    wqSequence = [];
    document.querySelectorAll('#wq-options .quiz-option').forEach(b => {
        b.disabled = false;
        b.classList.remove('placed');
        b.querySelector('.ordre-rank').textContent = '';
    });
    document.getElementById('wq-sequence').textContent = '';
    document.getElementById('wq-reset').classList.add('hidden');
}

function wqFinishOrder(q) {
    wqAnswered = true;
    const max = CityGameCore.ORDER_POINTS * CityGameCore.ORDER_SIZE;
    const points = CityGameCore.withSpeed(CityGameCore.orderPoints(wqSequence, q.ids), max, wqRemaining(), wqSeconds);
    wqScore += points;
    // Chaque carte prend la couleur de sa place : verte si l'écriture est au bon rang, rouge sinon (comme « Remise en ordre »).
    document.querySelectorAll('#wq-options .quiz-option').forEach((b, i) => {
        b.disabled = true;
        const rank = wqSequence.indexOf(q.options[i].id);
        b.classList.add(q.ids[rank] === q.options[i].id ? 'correct' : 'wrong');
    });
    document.getElementById('wq-reset').classList.add('hidden');
    const right = CityGameCore.orderPoints(wqSequence, q.ids) / CityGameCore.ORDER_POINTS;
    // L'ordre juste, avec les dates : c'est ce qu'on retient du jeu.
    document.getElementById('wq-feedback').textContent = t('writingquiz.order_result', { n: right, points: points }) + ' ' + t('writingquiz.order_answer', { list: wqOrderText(q) });
    wqShowNext();
}

function wqShowNext() {
    wqAnswered = true;
    wqStopTimer();
    const last = wqIndex === wqQuestions.length - 1;
    const next = document.getElementById('wq-next');
    next.textContent = t(last ? 'geoquiz.finish' : 'geoquiz.next');
    next.classList.remove('hidden');
    next.focus({ preventScroll: true });
}

function writingQuizNext() {
    wqIndex++;
    if (wqIndex >= wqQuestions.length) { wqEnd(); return; }
    wqRender();
}

function wqEnd() {
    wqShowPanel('end');
    const max = wqQuestions.length * CityGameCore.QCM_POINTS;
    document.getElementById('wq-score').textContent = wqSeconds
        ? t('writingquiz.score_timed', { score: wqScore })
        : t('writingquiz.score_end', { score: wqScore, max: max });
    document.getElementById('wq-score').focus({ preventScroll: true });
}

// « Retour » : depuis une partie, au menu ; depuis le menu, à l'écran d'où l'on vient.
function writingQuizQuit() {
    wqStopTimer();
    if (!document.getElementById('wq-menu').classList.contains('hidden')) { showScreen(wqReturn, 'back'); return; }
    openWritingQuizMenu();
}

// --- « Où est née cette écriture ? » : la carte muette --------------------------------------------------
function wqEnsureMap() {
    if (wqMap) return wqMap;
    const theme = countriesTheme();
    try {
        wqMap = new maplibregl.Map({
            container: 'wq-map',
            style: { version: 8, sources: {}, layers: [{ id: 'ocean', type: 'background', paint: { 'background-color': COUNTRIES_OCEAN[theme] } }] },
            bounds: WQ_WORLD,
            fitBoundsOptions: { padding: 6 },
            minZoom: -1,
            maxZoom: 8,
            renderWorldCopies: false,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false
        });
    } catch (e) {
        wqMap = null;
        return null;
    }
    wqMap.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    wqMap.touchZoomRotate.disableRotation();
    wqMap.on('load', () => { wqAddLayers(); wqMapReady = true; wqMapQueue.splice(0).forEach(fn => fn()); });
    wqMap.on('click', e => wqTap(e.lngLat.lng, e.lngLat.lat));
    wqMap.on('error', () => {});
    // Au clavier : Entrée ou Espace pose le repère au centre de la carte (même geste que « Touchez la ville »).
    const container = document.getElementById('wq-map');
    container.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === container) {
            e.preventDefault();
            const c = wqMap.getCenter();
            wqTap(c.lng, c.lat);
        }
    });
    return wqMap;
}

function wqAddLayers() {
    const map = wqMap;
    const theme = countriesTheme();
    const hi = WRITING_HIGHLIGHT[theme];
    const empty = { type: 'FeatureCollection', features: [] };
    map.addSource('wq-countries', { type: 'geojson', data: countriesData.geo });
    map.addLayer({ id: 'wq-fill', type: 'fill', source: 'wq-countries', paint: { 'fill-color': WQ_FILL[theme], 'fill-opacity': 1 } });
    // L'aire de l'écriture, montrée après la réponse : ses pays, puis ses zones dessinées (masquées en mer).
    map.addLayer({ id: 'wq-area', type: 'fill', source: 'wq-countries', filter: ['==', ['get', 'id'], ''], paint: { 'fill-color': hi, 'fill-opacity': 0.6 } });
    map.addSource('wq-zones', { type: 'geojson', data: empty });
    map.addLayer({ id: 'wq-zones-fill', type: 'fill', source: 'wq-zones', paint: { 'fill-color': hi, 'fill-opacity': 0.6 } });
    map.addSource('wq-sea', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: historyLand }, tolerance: 0, buffer: 512 });
    map.addLayer({ id: 'wq-sea-mask', type: 'fill', source: 'wq-sea', paint: { 'fill-color': COUNTRIES_OCEAN[theme], 'fill-opacity': 1 } });
    map.addLayer({ id: 'wq-line', type: 'line', source: 'wq-countries', paint: { 'line-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'line-width': 0.7 } });
    map.addSource('wq-target', { type: 'geojson', data: empty });
    map.addLayer({ id: 'wq-target', type: 'circle', source: 'wq-target', paint: { 'circle-radius': 7, 'circle-color': '#15803d', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
    map.addSource('wq-tap', { type: 'geojson', data: empty });
    map.addLayer({ id: 'wq-tap', type: 'circle', source: 'wq-tap', paint: { 'circle-radius': 7, 'circle-color': '#c2410c', 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2 } });
}

function wqMapWhenReady(fn) {
    if (wqMapReady) fn(); else wqMapQueue.push(fn);
}

function wqPoint(lon, lat) {
    return { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: {} }] };
}

function wqResetMap() {
    wqMap.resize();
    wqMap.fitBounds(WQ_WORLD, { padding: 6, duration: 0 });
    const empty = { type: 'FeatureCollection', features: [] };
    wqMap.getSource('wq-target').setData(empty);
    wqMap.getSource('wq-tap').setData(empty);
    wqMap.getSource('wq-zones').setData(empty);
    wqMap.setFilter('wq-area', ['==', ['get', 'id'], '']);
}

// Le berceau, le point touché s'il y en a un, et l'aire de l'écriture.
function wqRevealOnMap(script, tap) {
    wqMapWhenReady(() => {
        wqMap.getSource('wq-target').setData(wqPoint(script.origin[0], script.origin[1]));
        wqMap.getSource('wq-tap').setData(tap ? wqPoint(tap.lon, tap.lat) : { type: 'FeatureCollection', features: [] });
        const ids = script.countries || [];
        wqMap.setFilter('wq-area', ids.length ? ['match', ['get', 'id'], ids, true, false] : ['==', ['get', 'id'], '']);
        wqMap.getSource('wq-zones').setData({ type: 'FeatureCollection', features: WritingCore.zoneFeatures(script) });
    });
}

function wqTap(lon, lat) {
    if (wqAnswered || wqForm !== 'map') return;
    const q = wqQuestions[wqIndex];
    const script = wqScript(q.target);
    const km = GeoQuizCore.distanceKm([lon, lat], script.origin);
    const points = CityGameCore.withSpeed(CityGameCore.touchPoints(km), CityGameCore.QCM_POINTS, wqRemaining(), wqSeconds);
    wqScore += points;
    wqAnswered = true;
    wqRevealOnMap(script, { lon: lon, lat: lat });
    wqShowReveal(script, q);
    document.getElementById('wq-feedback').textContent = t('writingquiz.map_result', { place: script.originName, km: Math.round(km).toLocaleString('fr-FR'), points: points });
    wqShowNext();
}
