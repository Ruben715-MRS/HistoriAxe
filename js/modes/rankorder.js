// =========================================================================
// === CLASSER PAR SUPERFICIE / PAR POPULATION (Quiz des pays) ===
// =========================================================================
// Des noms de pays à remettre en ordre, du plus grand au plus petit (superficie, ou population) : 3 pays en difficulté facile, 4 en moyenne,
// 5 en difficile (règles et tirage : RankOrderCore, js/rankOrderCore.js). Lancé depuis le menu du Quiz des pays, qui en fournit les réglages :
// la zone et la difficulté bornent les pays (les plus peuplés d'abord, comme partout), la difficulté fixe aussi le nombre de pays à classer,
// « Nombre de questions » et le chrono valent ici aussi. Même geste que « Classer les villes par population » et « Remise en ordre » : on touche
// les pays dans l'ordre, puis la correction colore chaque carte (verte au bon rang, rouge sinon) et donne les chiffres. Rien n'est enregistré.
// Les noms viennent des données et passent par textContent, jamais par du HTML.

let roMetric = 'area';              // 'area' (superficie) ou 'pop' (population)
let roQuestions = [];
let roIndex = 0;
let roScore = 0;
let roAnswered = false;
let roSequence = [];
let roSeconds = 0;
let roTimerId = null;
let roTimerStart = 0;

function openRankOrder(metric) {
    roMetric = RankOrderCore.METRICS.indexOf(metric) === -1 ? 'area' : metric;
    document.getElementById('ro-title').textContent = t('rankorder.title_' + roMetric);
    document.getElementById('ro-credit').textContent = t('rankorder.credit_' + roMetric);
    showScreen('screen-rankorder', 'forward');
    roShowPanel('status');
    const status = document.getElementById('ro-status');
    status.textContent = t('tools.countries_loading');
    countriesLoad().then(ok => {
        if (!ok) { status.textContent = t('tools.countries_error'); return; }
        roStart();
    });
}

function roStart() {
    const prefs = GeoQuizSessionCore.normalizePrefs(geoQuizPrefsNow());
    const pool = GeoQuizSessionCore.quizPool(countriesData.facts, prefs);
    roQuestions = RankOrderCore.generate(pool, prefs.level, { count: prefs.length, metric: roMetric });
    if (!roQuestions.length) { document.getElementById('ro-status').textContent = t('rankorder.none'); return; }
    roSeconds = prefs.timer;
    roIndex = 0;
    roScore = 0;
    document.getElementById('ro-status').textContent = '';
    roShowPanel('play');
    roRender();
}

function roShowPanel(which) {
    roStopTimer();
    document.getElementById('ro-status').classList.toggle('hidden', which !== 'status');
    document.getElementById('ro-play').classList.toggle('hidden', which !== 'play');
    document.getElementById('ro-end').classList.toggle('hidden', which !== 'end');
}

function roRender() {
    // Chaque question repart du haut de l'écran : sinon, après « Question suivante », on reste en bas de la page et on voit mal le contour ou la carte.
    document.getElementById('screen-rankorder').scrollTop = 0;
    const q = roQuestions[roIndex];
    roAnswered = false;
    roSequence = [];
    document.getElementById('ro-progress').textContent = t('rankorder.progress', { n: roIndex + 1, total: roQuestions.length });
    document.getElementById('ro-score-now').textContent = t('rankorder.score_now', { score: roScore });
    document.getElementById('ro-ask').textContent = t('rankorder.ask_' + roMetric, { n: q.size });
    document.getElementById('ro-options').replaceChildren(...q.options.map((o, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option ordre-card';
        const badge = document.createElement('span');
        badge.className = 'ordre-rank';
        const label = document.createElement('span');
        label.className = 'ordre-card-title';
        label.textContent = o.value;
        btn.append(badge, label);
        btn.onclick = () => roPick(i);
        return btn;
    }));
    document.getElementById('ro-sequence').textContent = '';
    document.getElementById('ro-reset').classList.add('hidden');
    document.getElementById('ro-reveal').classList.add('hidden');
    document.getElementById('ro-feedback').textContent = '';
    document.getElementById('ro-next').classList.add('hidden');
    roStartTimer();
}

// --- Le chrono (celui du Quiz des pays) -------------------------------------------------------------
function roStartTimer() {
    roStopTimer();
    document.getElementById('ro-timer').classList.toggle('hidden', !roSeconds);
    if (!roSeconds) return;
    roTimerStart = performance.now();
    roTimerTick();
    roTimerId = setInterval(roTimerTick, 100);
}

function roStopTimer() {
    if (roTimerId !== null) clearInterval(roTimerId);
    roTimerId = null;
}

function roRemaining() {
    if (!roSeconds) return null;
    return Math.max(0, Math.min(1, 1 - (performance.now() - roTimerStart) / 1000 / roSeconds));
}

function roTimerTick() {
    const remaining = roRemaining();
    if (remaining === null) return;
    const box = document.getElementById('ro-timer');
    document.getElementById('ro-timer-fill').style.width = (remaining * 100).toFixed(1) + '%';
    document.getElementById('ro-timer-text').textContent = t('geoquiz.timer_seconds', { n: Math.ceil(remaining * roSeconds) });
    box.setAttribute('aria-valuenow', String(Math.round(remaining * 100)));
    box.classList.toggle('is-low', remaining <= 0.25);
    if (remaining <= 0 && !roAnswered) roTimeout();
}

// Le temps est écoulé : zéro point, et la correction s'affiche.
function roTimeout() {
    const q = roQuestions[roIndex];
    document.querySelectorAll('#ro-options .quiz-option').forEach(b => { b.disabled = true; });
    document.getElementById('ro-reset').classList.add('hidden');
    roShowReveal(q);
    document.getElementById('ro-feedback').textContent = t('rankorder.timeout');
    roShowNext();
}

// --- Le classement ----------------------------------------------------------------------------------
function roPick(i) {
    if (roAnswered) return;
    const q = roQuestions[roIndex];
    const button = document.querySelectorAll('#ro-options .quiz-option')[i];
    roSequence.push(q.options[i].id);
    button.disabled = true;
    button.classList.add('placed');
    button.querySelector('.ordre-rank').textContent = String(roSequence.length);
    document.getElementById('ro-sequence').textContent = t('rankorder.sequence', { list: roSequence.map(id => roName(q, id)).join(' › ') });
    document.getElementById('ro-reset').classList.remove('hidden');
    if (roSequence.length === q.size) roFinish(q);
}

function roName(q, id) { return q.options.find(o => o.id === id).value; }

function rankOrderReset() {
    if (roAnswered) return;
    roSequence = [];
    document.querySelectorAll('#ro-options .quiz-option').forEach(b => {
        b.disabled = false;
        b.classList.remove('placed');
        b.querySelector('.ordre-rank').textContent = '';
    });
    document.getElementById('ro-sequence').textContent = '';
    document.getElementById('ro-reset').classList.add('hidden');
}

function roFinish(q) {
    const base = RankOrderCore.points(roSequence, q.ids);
    const points = CityGameCore.withSpeed(base, RankOrderCore.POINTS, roRemaining(), roSeconds);
    roScore += points;
    // Chaque carte prend la couleur de sa place : verte si le pays est au bon rang, rouge sinon (comme « Remise en ordre »).
    document.querySelectorAll('#ro-options .quiz-option').forEach((b, i) => {
        b.disabled = true;
        const rank = roSequence.indexOf(q.options[i].id);
        b.classList.add(q.ids[rank] === q.options[i].id ? 'correct' : 'wrong');
    });
    document.getElementById('ro-reset').classList.add('hidden');
    document.getElementById('ro-feedback').textContent = t('rankorder.result', { n: RankOrderCore.placed(roSequence, q.ids), total: q.size, points: points });
    roShowReveal(q);
    roShowNext();
}

// L'ordre juste, avec les superficies : c'est ce qu'on retient du jeu.
function roShowReveal(q) {
    const box = document.getElementById('ro-reveal');
    const items = q.ids.map(id => {
        const option = q.options.find(o => o.id === id);
        const li = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = option.value;
        li.append(name, document.createTextNode(' — ' + RankOrderCore.amountText(q.metric, option.amount)));
        return li;
    });
    const title = document.createElement('p');
    title.className = 'tool-small';
    title.textContent = t('rankorder.reveal_title_' + roMetric);
    const list = document.createElement('ol');
    list.className = 'tool-area-reveal-list';
    list.append(...items);
    box.replaceChildren(title, list);
    box.classList.remove('hidden');
}

function roShowNext() {
    roAnswered = true;
    roStopTimer();
    const last = roIndex === roQuestions.length - 1;
    const next = document.getElementById('ro-next');
    next.textContent = t(last ? 'geoquiz.finish' : 'geoquiz.next');
    next.classList.remove('hidden');
    next.focus({ preventScroll: true });
}

function rankOrderNext() {
    roIndex++;
    if (roIndex >= roQuestions.length) { roEnd(); return; }
    roRender();
}

function roEnd() {
    roShowPanel('end');
    const max = roQuestions.length * RankOrderCore.POINTS;
    document.getElementById('ro-score').textContent = roSeconds
        ? t('rankorder.score_timed', { score: roScore })
        : t('rankorder.score_end', { score: roScore, max: max });
    document.getElementById('ro-score').focus({ preventScroll: true });
}

function rankOrderReplay() {
    roShowPanel('status');
    roStart();
}

// « Retour » : au menu du Quiz des pays, d'où l'on est venu.
function rankOrderQuit() {
    roStopTimer();
    showScreen('screen-geoquiz', 'back');
}
