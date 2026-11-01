// =========================================================================
// === CLASSER PAR SUPERFICIE (Quiz des pays) ===
// =========================================================================
// Des noms de pays à remettre en ordre, du plus grand au plus petit : 3 pays en difficulté facile, 4 en moyenne, 5 en difficile (règles et tirage :
// AreaOrderCore, js/areaOrderCore.js). Lancé depuis le menu du Quiz des pays, qui en fournit les réglages : la zone et la difficulté bornent les pays
// (les plus peuplés d'abord, comme partout), la difficulté fixe aussi le nombre de pays à classer, « Nombre de questions » et le chrono valent ici
// aussi. Même geste que « Classer les villes par population » et « Remise en ordre » : on touche les pays dans l'ordre, puis la correction colore
// chaque carte (verte au bon rang, rouge sinon) et donne les superficies. Rien n'est enregistré. Les noms viennent des données et passent par
// textContent, jamais par du HTML.

let aoQuestions = [];
let aoIndex = 0;
let aoScore = 0;
let aoAnswered = false;
let aoSequence = [];
let aoSeconds = 0;
let aoTimerId = null;
let aoTimerStart = 0;

function openAreaOrder() {
    showScreen('screen-areaorder', 'forward');
    aoShowPanel('status');
    const status = document.getElementById('ao-status');
    status.textContent = t('tools.countries_loading');
    countriesLoad().then(ok => {
        if (!ok) { status.textContent = t('tools.countries_error'); return; }
        aoStart();
    });
}

function aoStart() {
    const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
    const pool = GeoQuizSessionCore.quizPool(countriesData.facts, prefs);
    aoQuestions = AreaOrderCore.generate(pool, prefs.level, { count: prefs.length });
    if (!aoQuestions.length) { document.getElementById('ao-status').textContent = t('areaorder.none'); return; }
    aoSeconds = prefs.timer;
    aoIndex = 0;
    aoScore = 0;
    document.getElementById('ao-status').textContent = '';
    aoShowPanel('play');
    aoRender();
}

function aoShowPanel(which) {
    aoStopTimer();
    document.getElementById('ao-status').classList.toggle('hidden', which !== 'status');
    document.getElementById('ao-play').classList.toggle('hidden', which !== 'play');
    document.getElementById('ao-end').classList.toggle('hidden', which !== 'end');
}

function aoRender() {
    const q = aoQuestions[aoIndex];
    aoAnswered = false;
    aoSequence = [];
    document.getElementById('ao-progress').textContent = t('areaorder.progress', { n: aoIndex + 1, total: aoQuestions.length });
    document.getElementById('ao-score-now').textContent = t('areaorder.score_now', { score: aoScore });
    document.getElementById('ao-ask').textContent = t('areaorder.ask', { n: q.size });
    document.getElementById('ao-options').replaceChildren(...q.options.map((o, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option ordre-card';
        const badge = document.createElement('span');
        badge.className = 'ordre-rank';
        const label = document.createElement('span');
        label.className = 'ordre-card-title';
        label.textContent = o.value;
        btn.append(badge, label);
        btn.onclick = () => aoPick(i);
        return btn;
    }));
    document.getElementById('ao-sequence').textContent = '';
    document.getElementById('ao-reset').classList.add('hidden');
    document.getElementById('ao-reveal').classList.add('hidden');
    document.getElementById('ao-feedback').textContent = '';
    document.getElementById('ao-next').classList.add('hidden');
    aoStartTimer();
}

// --- Le chrono (celui du Quiz des pays) -------------------------------------------------------------
function aoStartTimer() {
    aoStopTimer();
    document.getElementById('ao-timer').classList.toggle('hidden', !aoSeconds);
    if (!aoSeconds) return;
    aoTimerStart = performance.now();
    aoTimerTick();
    aoTimerId = setInterval(aoTimerTick, 100);
}

function aoStopTimer() {
    if (aoTimerId !== null) clearInterval(aoTimerId);
    aoTimerId = null;
}

function aoRemaining() {
    if (!aoSeconds) return null;
    return Math.max(0, Math.min(1, 1 - (performance.now() - aoTimerStart) / 1000 / aoSeconds));
}

function aoTimerTick() {
    const remaining = aoRemaining();
    if (remaining === null) return;
    const box = document.getElementById('ao-timer');
    document.getElementById('ao-timer-fill').style.width = (remaining * 100).toFixed(1) + '%';
    document.getElementById('ao-timer-text').textContent = t('geoquiz.timer_seconds', { n: Math.ceil(remaining * aoSeconds) });
    box.setAttribute('aria-valuenow', String(Math.round(remaining * 100)));
    box.classList.toggle('is-low', remaining <= 0.25);
    if (remaining <= 0 && !aoAnswered) aoTimeout();
}

// Le temps est écoulé : zéro point, et la correction s'affiche.
function aoTimeout() {
    const q = aoQuestions[aoIndex];
    document.querySelectorAll('#ao-options .quiz-option').forEach(b => { b.disabled = true; });
    document.getElementById('ao-reset').classList.add('hidden');
    aoShowReveal(q);
    document.getElementById('ao-feedback').textContent = t('areaorder.timeout');
    aoShowNext();
}

// --- Le classement ----------------------------------------------------------------------------------
function aoPick(i) {
    if (aoAnswered) return;
    const q = aoQuestions[aoIndex];
    const button = document.querySelectorAll('#ao-options .quiz-option')[i];
    aoSequence.push(q.options[i].id);
    button.disabled = true;
    button.classList.add('placed');
    button.querySelector('.ordre-rank').textContent = String(aoSequence.length);
    document.getElementById('ao-sequence').textContent = t('areaorder.sequence', { list: aoSequence.map(id => aoName(q, id)).join(' › ') });
    document.getElementById('ao-reset').classList.remove('hidden');
    if (aoSequence.length === q.size) aoFinish(q);
}

function aoName(q, id) { return q.options.find(o => o.id === id).value; }

function areaOrderReset() {
    if (aoAnswered) return;
    aoSequence = [];
    document.querySelectorAll('#ao-options .quiz-option').forEach(b => {
        b.disabled = false;
        b.classList.remove('placed');
        b.querySelector('.ordre-rank').textContent = '';
    });
    document.getElementById('ao-sequence').textContent = '';
    document.getElementById('ao-reset').classList.add('hidden');
}

function aoFinish(q) {
    const base = AreaOrderCore.points(aoSequence, q.ids);
    const points = CityGameCore.withSpeed(base, AreaOrderCore.POINTS, aoRemaining(), aoSeconds);
    aoScore += points;
    // Chaque carte prend la couleur de sa place : verte si le pays est au bon rang, rouge sinon (comme « Remise en ordre »).
    document.querySelectorAll('#ao-options .quiz-option').forEach((b, i) => {
        b.disabled = true;
        const rank = aoSequence.indexOf(q.options[i].id);
        b.classList.add(q.ids[rank] === q.options[i].id ? 'correct' : 'wrong');
    });
    document.getElementById('ao-reset').classList.add('hidden');
    document.getElementById('ao-feedback').textContent = t('areaorder.result', { n: AreaOrderCore.placed(aoSequence, q.ids), total: q.size, points: points });
    aoShowReveal(q);
    aoShowNext();
}

// L'ordre juste, avec les superficies : c'est ce qu'on retient du jeu.
function aoShowReveal(q) {
    const box = document.getElementById('ao-reveal');
    const items = q.ids.map(id => {
        const option = q.options.find(o => o.id === id);
        const li = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = option.value;
        li.append(name, document.createTextNode(' — ' + AreaOrderCore.areaText(option.area)));
        return li;
    });
    const title = document.createElement('p');
    title.className = 'tool-small';
    title.textContent = t('areaorder.reveal_title');
    const list = document.createElement('ol');
    list.className = 'tool-area-reveal-list';
    list.append(...items);
    box.replaceChildren(title, list);
    box.classList.remove('hidden');
}

function aoShowNext() {
    aoAnswered = true;
    aoStopTimer();
    const last = aoIndex === aoQuestions.length - 1;
    const next = document.getElementById('ao-next');
    next.textContent = t(last ? 'geoquiz.finish' : 'geoquiz.next');
    next.classList.remove('hidden');
    next.focus({ preventScroll: true });
}

function areaOrderNext() {
    aoIndex++;
    if (aoIndex >= aoQuestions.length) { aoEnd(); return; }
    aoRender();
}

function aoEnd() {
    aoShowPanel('end');
    const max = aoQuestions.length * AreaOrderCore.POINTS;
    document.getElementById('ao-score').textContent = aoSeconds
        ? t('areaorder.score_timed', { score: aoScore })
        : t('areaorder.score_end', { score: aoScore, max: max });
    document.getElementById('ao-score').focus({ preventScroll: true });
}

function areaOrderReplay() {
    aoShowPanel('status');
    aoStart();
}

// « Retour » : au menu du Quiz des pays, d'où l'on est venu.
function areaOrderQuit() {
    aoStopTimer();
    showScreen('screen-geoquiz', 'back');
}
