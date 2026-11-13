// =========================================================================
// === HISTORIAXE — MODE CLASSE (séance en direct, voir api/classroom.js) ===
// =========================================================================
// L'enseignant choisit un thème et obtient un code de 6 caractères ; les élèves le saisissent sur leur
// téléphone et placent les MÊMES cartes dans le même ordre. Le classement s'affiche en direct, puis un bilan
// montre les cartes les plus ratées de la classe.
//
// Aucun temps réel : on interroge le serveur toutes les 2,5 s (une classe, ~30 requêtes de quelques Ko). Le score
// n'est jamais déclaré par l'élève : il envoie le journal cumulatif de ses placements, que le serveur rejoue.
//
// Deux rôles sur le même écran (#screen-class), des panneaux qui se relaient :
//   enseignant : réglage → salon (code, élèves) → séance en direct → bilan
//   élève      : rejoindre → salon → (les modes choisis, l'un après l'autre) → attente du classement → bilan
//
// Les modes (js/classModes.js) : frise, fil du temps, écart, avant / après. La frise passe par le moteur de jeu
// (mode 'class') ; les autres réutilisent leurs écrans habituels, avec des questions construites sans hasard à
// partir du paquet, pour que toute la classe ait les mêmes.

const CLASS_POLL_MS = 2500;
const CLASS_SIZES = [10, 15, 20];

let classState = null;   // null hors Mode Classe
let classRoundLog = [];  // journal cumulatif des placements de la frise (voir checkPlacement)
let classLogs = {};      // les journaux de tous les modes : { frise: classRoundLog, fil: [...], ... }
let classEventIndex = null;

// --- La séance en cours, gardée sur l'appareil -------------------------------------
// Une page rechargée (mise à jour de l'app, iPhone verrouillé, onglet remis au premier plan) perd tout ce qui est en
// mémoire : sans cette trace, l'élève se retrouvait dehors, sans moyen de revenir. Elle ne vit que le temps d'une séance.
const CLASS_SAVED_KEY = 'historiaxe.classSession';
const CLASS_SAVED_MAX_AGE_MS = 2 * 24 * 3600 * 1000; // une séance est purgée du serveur après deux jours
let classResumeTries = 0;

function classSavedLoad() {
    try {
        const saved = JSON.parse(localStorage.getItem(CLASS_SAVED_KEY));
        if (!saved || typeof saved.code !== 'string' || (saved.role !== 'student' && saved.role !== 'teacher')) return null;
        if (!(Date.now() - saved.at < CLASS_SAVED_MAX_AGE_MS)) return null;
        return saved;
    } catch (e) { return null; }
}
function classSavedSet(role, code, name) {
    try { localStorage.setItem(CLASS_SAVED_KEY, JSON.stringify({ role, code, name: name || '', at: Date.now() })); } catch (e) { /* stockage indisponible : pas de reprise, c'est tout */ }
}
function classSavedClear() {
    try { localStorage.removeItem(CLASS_SAVED_KEY); } catch (e) { }
}

// --- Aides -------------------------------------------------------------------
function classEventsById() {
    if (!classEventIndex || classEventIndex.source !== window.bdd) {
        const map = new Map();
        getAllEventsWithLocation().forEach(item => map.set(item.event.id, item.event));
        classEventIndex = { source: window.bdd, map };
    }
    return classEventIndex.map;
}

// Une carte de la séance : celle de CE pack, sinon celle que le serveur a jointe au paquet (`classState.cards`).
// Le contenu change souvent : un élève dont l'app embarque un pack plus ancien que celui de l'enseignant n'a pas
// toutes les cartes, ou les a avec une date corrigée depuis — or le serveur note avec SES dates.
function classCard(id) {
    const local = classEventsById().get(id);
    const sent = classState && classState.cards ? classState.cards.get(id) : null;
    if (local && (!sent || sent.date === local.date)) return local;
    return sent || local;
}

// Le paquet de la séance (startActualGame('class') s'en sert).
function classDeckEvents() {
    return classState.eventIds.map(classCard);
}

function classShowPanel(name) {
    ['setup', 'join', 'lobby', 'live'].forEach(p => {
        document.getElementById('class-panel-' + p).classList.toggle('hidden', p !== name);
    });
}

function classSetError(id, message) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerText = message || '';
    el.classList.toggle('hidden', !message);
}

function classApiReady() {
    if (typeof HistoriAxeAPI === 'undefined' || !HistoriAxeAPI.isConfigured()) {
        showConfirm(t('classroom.offline'), null, { alertOnly: true });
        return false;
    }
    return true;
}

function classStopPolling() {
    if (classState && classState.timer) { clearInterval(classState.timer); classState.timer = null; }
}

function classStartPolling() {
    classStopPolling();
    classPollOnce();
    classState.timer = setInterval(classPollOnce, CLASS_POLL_MS);
}

// --- Enseignant ----------------------------------------------------------------
function openClassSetup() {
    const pool = getModePoolRaw();
    if (pool.length < 6) {
        showConfirm(t('classroom.not_enough'), null, { alertOnly: true });
        return;
    }
    classLeave(true);
    classState = { role: 'teacher', size: Math.min(15, pool.length), eventIds: null, code: null, status: 'setup', timer: null, modeSel: ['frise'] };
    const theme = getCurrentTheme();
    document.getElementById('class-title').innerText = t('classroom.title');
    document.getElementById('class-subtitle').innerText = t('classroom.setup_subtitle', { theme: theme ? theme.nom : '' });
    classRenderSizes(pool.length);
    document.getElementById('class-shuffle-input').checked = false;
    classRenderModes();
    // Un enseignant qui a une équipe peut y verser les bonnes réponses de la séance.
    const team = typeof teamLoad === 'function' ? teamLoad() : null;
    const linkable = !!team && team.role === 'teacher';
    document.getElementById('class-team-link').classList.toggle('hidden', !linkable);
    if (linkable) document.getElementById('class-team-link-label').innerText = t('team.link_session', { name: team.name });
    classSetError('class-setup-error', '');
    classShowPanel('setup');
    showScreen('screen-class', 'forward');
}

function classRenderSizes(poolSize) {
    const box = document.getElementById('class-size-picker');
    box.innerHTML = '';
    const sizes = CLASS_SIZES.filter(n => n <= poolSize);
    if (!sizes.includes(classState.size)) classState.size = sizes[sizes.length - 1] || poolSize;
    sizes.forEach(n => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'round-length-btn';
        btn.innerText = String(n);
        const active = n === classState.size;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.onclick = () => { classState.size = n; classRenderSizes(poolSize); };
        box.appendChild(btn);
    });
}

// La liste des modes, un par ligne : case à cocher, nom, puis explication en plus clair. Il en reste toujours un.
function classRenderModes() {
    const list = document.getElementById('class-modes-list');
    list.innerHTML = '';
    const only = classState.modeSel.length === 1 ? classState.modeSel[0] : null;
    ClassModes.MODE_IDS.forEach(id => {
        const li = document.createElement('li');
        const label = document.createElement('label');
        label.className = 'class-mode-row';
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = classState.modeSel.includes(id);
        box.disabled = id === only; // on ne décoche pas le dernier mode
        box.onchange = () => {
            classState.modeSel = ClassModes.MODE_IDS.filter(m => (m === id ? box.checked : classState.modeSel.includes(m)));
            classRenderModes();
        };
        const text = document.createElement('span');
        text.className = 'class-mode-text';
        const name = document.createElement('b');
        name.textContent = t('classroom.mode_' + id);
        const desc = document.createElement('small');
        desc.textContent = t('classroom.mode_' + id + '_desc');
        text.append(name, desc);
        label.append(box, text);
        li.appendChild(label);
        list.appendChild(li);
    });
    // L'ordre aléatoire n'a de sens qu'avec au moins deux modes.
    document.getElementById('class-shuffle-input').disabled = classState.modeSel.length < 2;
}

function classCreate() {
    if (!classApiReady()) return;
    // Le paquet : n cartes tirées dans le thème, de dates distinctes (une égalité n'aurait pas de bonne réponse
    // unique), dans l'ordre de jeu — la première est l'ancre.
    const pool = shuffleArray(getModePoolRaw().filter(e => typeof e.date === 'number'));
    const seen = new Set();
    const deck = [];
    for (const evt of pool) {
        if (seen.has(evt.date)) continue;
        seen.add(evt.date);
        deck.push(evt);
        if (deck.length === classState.size) break;
    }
    if (deck.length < 6) { classSetError('class-setup-error', t('classroom.not_enough')); return; }
    const theme = getCurrentTheme();
    // L'ordre des modes : celui de la liste (la frise d'abord), ou mélangé si l'enseignant l'a demandé.
    const shuffle = document.getElementById('class-shuffle-input').checked && classState.modeSel.length > 1;
    const modes = shuffle ? shuffleArray(classState.modeSel.slice()) : classState.modeSel.slice();
    const btn = document.getElementById('class-create-btn');
    btn.disabled = true;
    HistoriAxeAPI.classroom('create', {
        deviceId: getOrCreateDeviceId(),
        pseudo: (typeof pseudoLoad === 'function' ? pseudoLoad() : '') || null,
        lang: i18n.currentLang,
        themeName: theme ? theme.nom : t('classroom.title'),
        eventIds: deck.map(e => e.id),
        modes,
        teamCode: classTeamCodeToLink()
    }).then(res => {
        btn.disabled = false;
        if (!res.ok) { classSetError('class-setup-error', res.status === 400 && res.error ? res.error : t('classroom.error')); return; }
        classState.code = res.data.code;
        classSavedSet('teacher', res.data.code);
        classState.eventIds = deck.map(e => e.id);
        classState.modes = modes;
        classState.themeName = theme ? theme.nom : '';
        classState.status = 'lobby';
        classRenderLobby({ players: [], total: deck.length - 1 });
        classShowPanel('lobby');
        classStartPolling();
    });
}

// Le code de l'équipe à nourrir, si l'enseignant en a une et laisse la case cochée.
function classTeamCodeToLink() {
    const team = typeof teamLoad === 'function' ? teamLoad() : null;
    const box = document.getElementById('class-team-link-input');
    return team && team.role === 'teacher' && box && box.checked ? team.code : undefined;
}

function classStart() {
    if (!classState || classState.role !== 'teacher') return;
    document.getElementById('class-start-btn').disabled = true;
    HistoriAxeAPI.classroom('start', { code: classState.code, deviceId: getOrCreateDeviceId() }).then(res => {
        document.getElementById('class-start-btn').disabled = false;
        if (!res.ok) { classSetError('class-lobby-error', t('classroom.error')); return; }
        classPollOnce();
    });
}

function classEnd() {
    if (!classState || classState.role !== 'teacher') return;
    showConfirm(t('classroom.confirm_end'), () => {
        HistoriAxeAPI.classroom('end', { code: classState.code, deviceId: getOrCreateDeviceId() }).then(() => classPollOnce());
    });
}

// --- Élève ---------------------------------------------------------------------
function openClassJoin() {
    classLeave(true);
    classState = { role: 'student', code: null, status: 'join', timer: null, playing: false, eventIds: null };
    document.getElementById('class-title').innerText = t('classroom.join_title');
    document.getElementById('class-subtitle').innerText = t('classroom.join_subtitle');
    document.getElementById('class-code-input').value = '';
    const saved = typeof pseudoLoad === 'function' ? pseudoLoad() : '';
    document.getElementById('class-name-input').value = saved || '';
    classSetError('class-join-error', '');
    classShowPanel('join');
    showScreen('screen-class', 'forward');
}

function classJoin() {
    if (!classApiReady()) return;
    const code = document.getElementById('class-code-input').value;
    const name = document.getElementById('class-name-input').value.trim();
    if (!code.trim() || !name) { classSetError('class-join-error', t('classroom.join_missing')); return; }
    const btn = document.getElementById('class-join-btn');
    btn.disabled = true;
    HistoriAxeAPI.classroom('join', { code, deviceId: getOrCreateDeviceId(), name }).then(res => {
        btn.disabled = false;
        if (!res.ok) { classSetError('class-join-error', res.status && res.error ? res.error : t('classroom.error')); return; }
        if (typeof pseudoSave === 'function') pseudoSave(name);
        if (!classEnterAsStudent(code.toUpperCase().replace(/[\s-]+/g, ''), name, res.data)) classSetError('class-join-error', t('classroom.outdated'));
    });
}

// L'élève est accepté : on installe la séance et on l'envoie au salon, ou dans la partie si elle a déjà commencé
// (avec ce qu'il y avait déjà joué, s'il revient). Faux si le paquet n'est pas jouable ici.
function classEnterAsStudent(code, name, data) {
    classState.code = code;
    classState.eventIds = data.eventIds;
    classState.modes = ClassModes.sanitizeModes(data.modes);
    classState.themeName = data.themeName;
    classState.status = data.status;
    classState.cards = new Map((Array.isArray(data.cards) ? data.cards : [])
        .filter(c => c && typeof c.id === 'string' && typeof c.date === 'number' && typeof c.titre === 'string')
        .map(c => [c.id, c]));
    // Une carte que ni ce pack ni le serveur ne fournit n'est pas jouable : mieux vaut le dire que bloquer en cours de route.
    if (classState.eventIds.some(id => !classCard(id))) {
        classSavedClear();
        classLeave(true);
        return false;
    }
    classSavedSet('student', code, name);
    document.getElementById('class-title').innerText = classState.themeName;
    document.getElementById('class-subtitle').innerText = t('classroom.lobby_student');
    if (data.status === 'running') { classBeginPlay(data.resume); return true; }
    classRenderLobby({ players: [], total: classState.eventIds.length - 1 });
    classShowPanel('lobby');
    classStartPolling();
    return true;
}

// --- Reconnexion ---------------------------------------------------------------------
// Au lancement de l'app : si une séance était en cours sur cet appareil, on y retourne. L'élève reprend à la manche
// où il s'était arrêté ; l'enseignant retrouve son tableau.
function classResumeSaved() {
    const saved = classSavedLoad();
    if (!saved || classState) return false;
    if (typeof HistoriAxeAPI === 'undefined' || !HistoriAxeAPI.isConfigured()) return false;
    const again = () => { if (++classResumeTries <= 6 && !classState) setTimeout(classResumeSaved, 3000); };
    const deviceId = getOrCreateDeviceId();
    if (saved.role === 'teacher') {
        HistoriAxeAPI.getClassroom(saved.code, deviceId).then(res => {
            if (classState) return;
            if (!res.ok) { if (res.status === 404) classSavedClear(); else again(); return; }
            const state = res.data;
            if (state.status === 'ended' || !state.isTeacher) { classSavedClear(); return; }
            classLeave(true);
            classState = { role: 'teacher', code: saved.code, status: state.status, timer: null, modeSel: state.modes, modes: state.modes, themeName: state.themeName, eventIds: null };
            document.getElementById('class-title').innerText = state.themeName || t('classroom.title');
            classShowPanel(state.status === 'lobby' ? 'lobby' : 'live');
            showScreen('screen-class', 'fade');
            classApplyState(state);
            classStartPolling();
            showToast(t('classroom.resumed_teacher'), 3000);
        });
        return true;
    }
    HistoriAxeAPI.classroom('join', { code: saved.code, deviceId, name: saved.name || pseudoLoad() || '?' }).then(res => {
        if (classState) return;
        if (!res.ok) {
            // Terminée, introuvable : on n'y revient pas. Réseau coupé ou serveur occupé : on réessaie quelques fois.
            if (res.status === 404 || res.status === 409 || res.status === 400) classSavedClear(); else again();
            return;
        }
        classState = { role: 'student', code: null, status: 'join', timer: null, playing: false, eventIds: null };
        showScreen('screen-class', 'fade');
        if (classEnterAsStudent(saved.code, saved.name, res.data)) {
            showToast(t('classroom.resumed'), 3000);
        } else {
            classShowPanel('join');
            classSetError('class-join-error', t('classroom.outdated'));
        }
    });
    return true;
}

// `resume` (élève qui revient) : { logs, results } renvoyés par le serveur. `classState.done[mode]` = les manches déjà
// jouées de chaque mode (les résultats que le serveur a notés), `classState.doneResults[mode]` = leur réussite.
function classBeginPlay(resume) {
    if (!classState || classState.playing) return;
    classState.playing = true;
    classStopPolling();
    const logs = resume && resume.logs && typeof resume.logs === 'object' ? resume.logs : {};
    const results = resume && resume.results && typeof resume.results === 'object' ? resume.results : {};
    classState.done = {};
    classState.doneResults = {};
    classLogs = {};
    (classState.modes || []).forEach(mode => {
        const played = Array.isArray(results[mode]) ? results[mode] : [];
        classState.done[mode] = played.length;
        classState.doneResults[mode] = played;
        // Le journal repart de ce que le serveur a compté : une réponse à moitié donnée (écart) est rejouée.
        classLogs[mode] = (Array.isArray(logs[mode]) ? logs[mode] : []).slice(0, played.length);
    });
    classRoundLog = classLogs.frise || [];
    classLogs.frise = classRoundLog;
    classState.modeIdx = -1;
    classNextMode();
}

// La manche où reprendre dans un mode : 0 pour un élève qui n'a rien joué.
function classResumeRound(mode) {
    return (classState && classState.done && classState.done[mode]) || 0;
}

// L'élève est en train de jouer un des modes de la séance (et n'a pas fini).
function classRunning() {
    return !!classState && classState.role === 'student' && !!classState.playing && !classState.finished;
}

// Le mode suivant de la séance : on prévient l'élève (sauf au tout début) et on le lance.
function classNextMode() {
    classState.modeIdx++;
    // Un mode qui ne peut bâtir aucune manche sur ce paquet (« L'intrus » sur trop peu de cartes) est passé.
    const cards = classDeckEvents();
    // (ou déjà joué en entier : l'élève qui se reconnecte ne refait pas ce que le serveur a noté).
    while (classState.modeIdx < classState.modes.length) {
        const m = classState.modes[classState.modeIdx];
        const total = ClassModes.roundsFor(m, cards);
        if (total && classResumeRound(m) < total) break;
        classState.modeIdx++;
    }
    if (classState.modeIdx >= classState.modes.length) { classFinishPlay(); return; }
    const mode = classState.modes[classState.modeIdx];
    classState.activeMode = mode;
    if (classState.modeIdx > 0) showToast(t('classroom.next_mode', { mode: t('classroom.mode_' + mode) }), 2800);
    classStartMode(mode);
}

// Lance un mode sur le paquet de la séance. Pas d'élimination (vies infinies) : le serveur rejoue le journal.
function classStartMode(mode) {
    if (mode === 'frise') { startActualGame('class'); return; }
    resetPlacementAnimationState();
    resetSessionHistory();
    const cards = classDeckEvents();
    const byId = new Map(cards.map(e => [e.id, e]));
    const get = id => byId.get(id);
    const rounds = ClassModes.plan(mode, cards);
    lives = Infinity;
    score = 0;
    comboMultiplier = 1.0;
    const dates = cards.map(e => e.date);
    currentGameSpan = Math.max(1, Math.max(...dates) - Math.min(...dates));
    const from = classResumeRound(mode);
    classLogs[mode] = (classLogs[mode] || []).slice(0, from);
    // Les aides propres à la partie libre (indice du fil, 50/50 du quiz) n'existent pas en classe.
    ['screen-fil', 'screen-quiz'].forEach(id => {
        const screen = document.getElementById(id);
        if (screen) screen.classList.toggle('is-class', (id === 'screen-fil' && mode === 'fil') || (id === 'screen-quiz' && mode === 'quiz'));
    });
    if (mode === 'fil') {
        currentMode = 'fil';
        filEvents = cards.slice(1);
        filIndex = from;
        showScreen('screen-fil');
        renderFilQuestion();
    } else if (mode === 'ecart') {
        currentMode = 'ecart';
        ecartQuestions = [];
        for (let r = 0; r < rounds.length; r++) {
            const eventA = cards[2 * r];
            const eventB = cards[2 * r + 1];
            ecartQuestions.push({ eventA, eventB, gap: Math.abs(eventA.date - eventB.date) });
        }
        ecartIndex = from;
        showScreen('screen-ecart');
        renderEcartQuestion();
    } else if (mode === 'avap') {
        currentMode = 'avantapres';
        avapQuestions = rounds.map(q => {
            const left = get(q.leftId);
            const right = get(q.rightId);
            return { left, right, correctEvt: left.date < right.date ? left : right };
        });
        avapIndex = from;
        showScreen('screen-avant-apres');
        renderAvapQuestion();
    } else if (mode === 'quiz') {
        currentMode = 'quiz';
        quizQuestions = rounds.map(q => ({ type: q.type, correct: get(q.correctId), distractorEvents: q.distractorIds.map(get) }));
        quizIndex = from;
        quizFiftyLeft = 0;
        document.getElementById('quiz-fifty-count').innerText = '(0)';
        showScreen('screen-quiz');
        renderQuizQuestion();
    } else if (mode === 'ordre') {
        currentMode = 'ordre';
        ordreRounds = rounds.map(q => ({ cards: q.cardIds.map(get), solution: q.solution }));
        ordreIndex = from;
        ordreAttempt = [];
        currentRoundSize = ordreRounds.length;
        currentGameSpan = 1;
        showScreen('screen-ordre');
        renderOrdreRound();
    } else if (mode === 'curseur') {
        currentMode = 'curseur';
        curseurRounds = rounds.map(q => ({ event: get(q.eventId), min: q.min, max: q.max, tolerance: q.tolerance }));
        curseurIndex = from;
        currentRoundSize = curseurRounds.length;
        currentGameSpan = Math.max(1, curseurRounds[0].tolerance * 3);
        const range = document.getElementById('curseur-range');
        range.oninput = () => { document.getElementById('curseur-value').innerText = formatYear(Number(range.value)); };
        showScreen('screen-curseur');
        renderCurseurRound();
    } else if (mode === 'blitz') {
        // Sans chronomètre en classe : une série fixe d'énoncés « vrai ou faux », la même pour tous.
        currentMode = 'blitz';
        blitzPool = cards;
        blitzQueue = rounds.map(q => ({ left: get(q.leftId), right: get(q.rightId), answer: q.answer, pairKey: '' })).slice(from);
        blitzCurrent = null;
        // Les énoncés déjà joués comptent : le journal du blitz est indexé par blitzRight + blitzWrong.
        blitzRight = ((classState.doneResults && classState.doneResults.blitz) || []).filter(Boolean).length;
        blitzWrong = from - blitzRight;
        currentRoundSize = 0;
        currentGameSpan = 1;
        blitzDeadline = Date.now() + 24 * 3600 * 1000;
        stopBlitzClock();
        document.getElementById('blitz-clock').innerText = '';
        document.getElementById('blitz-progress-fill').style.width = '100%';
        showScreen('screen-blitz');
        nextBlitzQuestion();
    } else if (mode === 'intrus') {
        currentMode = 'intrus';
        intrusQuestions = rounds.map(q => ({
            kind: q.kind, axis: q.axis, options: q.optionIds.map(get), intruderId: q.intruderId,
            groupIds: q.optionIds.filter(id => id !== q.intruderId)
        }));
        intrusIndex = from;
        currentRoundSize = intrusQuestions.length;
        currentGameSpan = 1;
        showScreen('screen-intrus');
        renderIntrusQuestion();
    }
}

// Une manche (ou une proposition) de plus dans le journal du mode en cours : renvoyé au serveur aussitôt.
function classOnRound(mode, index, entry) {
    if (!classRunning() || classState.activeMode !== mode) return;
    classLogs[mode][index] = entry;
    classSubmitProgress();
}

// « Trouve l'écart » : chaque proposition compte, jusqu'à la bonne ou aux cinq essais.
function classOnEcartGuess(index, value) {
    if (!classRunning() || classState.activeMode !== 'ecart') return;
    const entry = classLogs.ecart[index] || (classLogs.ecart[index] = { guesses: [] });
    entry.guesses.push(value);
    classSubmitProgress();
}

// Envoie les journaux cumulatifs ; le serveur les rejoue.
// Un envoi perdu (réseau, serveur occupé) est repris peu après : le journal étant cumulatif, le renvoyer est sans danger.
function classSubmitProgress(attempt) {
    if (!classState || typeof HistoriAxeAPI === 'undefined') return;
    const code = classState.code;
    HistoriAxeAPI.classroom('submit', {
        code, deviceId: getOrCreateDeviceId(), logs: classLogs
    }).then(res => {
        const transient = !res.ok && (!res.status || res.status >= 500);
        if (transient && (attempt || 0) < 4 && classState && classState.code === code) {
            setTimeout(() => { if (classState && classState.code === code) classSubmitProgress((attempt || 0) + 1); }, 3000);
        }
    });
}

// Appelée par endGame() : la manche de l'élève est finie. true = prise en charge (endGame s'arrête là).
function classOnGameEnd() {
    if (!classRunning()) return false;
    classSubmitProgress();
    triggerHaptic('success');
    classNextMode(); // encore un mode à jouer, ou la fin de la manche de l'élève
    return true;
}

// Tous les modes sont joués : l'élève attend le classement.
function classFinishPlay() {
    classState.finished = true;
    ['screen-fil', 'screen-quiz'].forEach(id => {
        const screen = document.getElementById(id);
        if (screen) screen.classList.remove('is-class');
    });
    document.getElementById('class-title').innerText = classState.themeName;
    classShowPanel('live');
    showScreen('screen-class', 'forward');
    classRenderBoard({ status: 'running', players: [], total: ClassModes.totalRounds(classState.modes, classDeckEvents()), me: null });
    classStartPolling();
}

// --- Les deux rôles : interrogation et rendu ------------------------------------
function classPollOnce() {
    if (!classState || !classState.code) return;
    const code = classState.code;
    HistoriAxeAPI.getClassroom(code, getOrCreateDeviceId()).then(res => {
        if (!classState || classState.code !== code) return; // on a quitté entre-temps
        if (!res.ok) {
            // Séance purgée ou introuvable : on arrête de l'interroger.
            if (res.status === 404) { classStopPolling(); classSavedClear(); classSetError('class-live-error', t('classroom.gone')); }
            return;
        }
        classApplyState(res.data);
    });
}

function classApplyState(state) {
    classState.status = state.status;
    if (classState.role === 'student' && !classState.playing && !classState.finished && state.status === 'running') {
        classBeginPlay();
        return;
    }
    if (state.status === 'lobby') {
        classRenderLobby(state);
    } else if (!(classState.role === 'student' && classState.playing && !classState.finished)) {
        classShowPanel('live');
        classRenderBoard(state);
    }
    // L'élève a fini mais le serveur n'a pas reçu sa dernière manche (envoi perdu) : on la renvoie.
    if (classState.role === 'student' && classState.finished && state.me && !state.me.finished && state.status === 'running') classSubmitProgress();
    if (state.status === 'ended') { classStopPolling(); classSavedClear(); }
}

// --- Lien et QR code (enseignant) ------------------------------------------------
// Le lien pointe vers le site web, y compris depuis l'app native (dont l'adresse n'est pas http).
const CLASS_WEB_ORIGIN = 'https://histori-axe.vercel.app';

function classRenderShare(code) {
    const block = document.getElementById('class-share-block');
    block.classList.toggle('hidden', !code);
    if (!code || block.dataset.code === code) return; // le salon se redessine toutes les 2,5 s
    block.dataset.code = code;
    document.getElementById('class-link').value = classQrInto('class-qr', code);
}

// Dessine le QR code de la séance dans l'élément donné et renvoie le lien qu'il porte.
function classQrInto(elementId, code) {
    const origin = /^https?:$/.test(location.protocol) ? location.origin : CLASS_WEB_ORIGIN;
    const link = ClassLink.joinLink(origin, code);
    const qr = qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    // Le SVG ne contient que la matrice du QR code : rien de saisi par un élève n'y entre.
    document.getElementById(elementId).innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    return link;
}

// Le bandeau de l'enseignant pendant la séance : code, QR code, et le bouton qui ferme ou rouvre les arrivées.
function classRenderLiveJoin(state) {
    const box = document.getElementById('class-live-join');
    const show = classState.role === 'teacher' && state.status === 'running' && !!classState.code;
    box.classList.toggle('hidden', !show);
    if (!show) return;
    classState.locked = !!state.locked;
    const codeEl = document.getElementById('class-live-code');
    codeEl.innerText = classState.code;
    codeEl.setAttribute('aria-label', t('classroom.code_aria', { code: classState.code.split('').join(' ') }));
    if (box.dataset.code !== classState.code) {
        box.dataset.code = classState.code;
        classQrInto('class-live-qr', classState.code);
    }
    box.classList.toggle('is-locked', classState.locked);
    document.getElementById('class-live-join-kicker').innerText = t(classState.locked ? 'classroom.locked_notice' : 'classroom.live_code_kicker');
    document.getElementById('class-lock-btn').innerText = t(classState.locked ? 'classroom.lock_open' : 'classroom.lock_close');
}

function classToggleLock() {
    if (!classState || classState.role !== 'teacher') return;
    const btn = document.getElementById('class-lock-btn');
    btn.disabled = true;
    HistoriAxeAPI.classroom('lock', { code: classState.code, deviceId: getOrCreateDeviceId(), locked: !classState.locked }).then(res => {
        btn.disabled = false;
        if (!res.ok) { classSetError('class-live-error', t('classroom.error')); return; }
        classSetError('class-live-error', '');
        classPollOnce();
    });
}

function classCopyLink() {
    const input = document.getElementById('class-link');
    const btn = document.getElementById('class-copy-btn');
    const done = () => {
        btn.innerText = t('classroom.link_copied');
        setTimeout(() => { btn.innerText = t('classroom.copy_link'); }, 2000);
    };
    input.select();
    const copied = navigator.clipboard && window.isSecureContext
        ? navigator.clipboard.writeText(input.value).then(() => true, () => document.execCommand('copy'))
        : Promise.resolve(document.execCommand('copy'));
    copied.then(ok => { if (ok) done(); });
}

// --- Élève : arrivée par le lien ou le QR code ---------------------------------
// Le salon s'ouvre avec le code déjà saisi ; le paramètre est retiré de l'adresse pour qu'un rechargement
// ne rouvre pas le salon sans raison.
function classOpenFromLink() {
    const code = ClassLink.codeFromSearch(location.search);
    if (!code) return false;
    history.replaceState(null, '', location.pathname);
    openClassJoin();
    document.getElementById('class-code-input').value = code;
    return true;
}

function classRenderLobby(state) {
    const teacher = classState.role === 'teacher';
    const code = classState.code || '';
    const codeEl = document.getElementById('class-code');
    codeEl.innerText = code; // l'espacement des lettres est du CSS : une seule ligne, même sur un petit écran
    codeEl.setAttribute('aria-label', t('classroom.code_aria', { code: code.split('').join(' ') }));
    document.getElementById('class-code-block').classList.toggle('hidden', !teacher);
    classRenderShare(teacher ? code : '');
    document.getElementById('class-lobby-hint').innerText = teacher ? t('classroom.lobby_teacher') : t('classroom.lobby_student');
    document.getElementById('class-start-btn').classList.toggle('hidden', !teacher);
    const list = document.getElementById('class-lobby-players');
    list.innerHTML = '';
    (state.players || []).forEach(p => {
        const li = document.createElement('li');
        li.textContent = p.name; // un prénom saisi par un élève : jamais interprété comme du HTML
        list.appendChild(li);
    });
    document.getElementById('class-lobby-count').innerText = t('classroom.players_count', { count: (state.players || []).length });
    document.getElementById('class-start-btn').disabled = !(state.players || []).length;
    if (teacher) {
        document.getElementById('class-title').innerText = classState.themeName || t('classroom.title');
        const cardCount = state.cardCount || (classState.eventIds ? classState.eventIds.length : 0);
        document.getElementById('class-subtitle').innerText = t('classroom.total_cards', { count: cardCount });
    }
}

function classRenderBoard(state) {
    const teacher = classState.role === 'teacher';
    const ended = state.status === 'ended';
    classSetError('class-live-error', '');
    document.getElementById('class-live-status').innerText = ended
        ? t('classroom.status_ended')
        : (teacher ? t('classroom.status_running_teacher') : classMyStatus(state));
    document.getElementById('class-end-btn').classList.toggle('hidden', !teacher || ended);
    document.getElementById('class-again-btn').classList.toggle('hidden', !ended);

    const board = document.getElementById('class-board');
    board.innerHTML = '';
    const total = state.total || 1;
    // L'élève voit le podium et sa propre ligne ; l'enseignant, toute la classe.
    const rows = (state.players || []).filter(p => teacher || p.rank <= 5 || (state.me && p.rank === state.me.rank));
    rows.forEach(p => {
        const li = document.createElement('li');
        const mine = !teacher && state.me && p.rank === state.me.rank;
        li.className = 'class-row' + (mine ? ' is-me' : '') + (p.finished ? ' is-done' : '');
        li.innerHTML = '<span class="class-rank"></span><span class="class-name"></span><span class="class-progress"><span class="class-progress-fill"></span><span class="class-progress-bad"></span></span><span class="class-score"></span>';
        li.querySelector('.class-rank').innerText = '#' + p.rank;
        li.querySelector('.class-name').textContent = p.name;
        // Vert : les cartes bien placées ; rouge : la part de fautes.
        const good = Math.min(1, (p.correct || 0) / total);
        const bad = Math.min(1 - good, Math.max(0, (p.answered - (p.correct || 0)) / total));
        li.querySelector('.class-progress-fill').style.width = (good * 100).toFixed(1) + '%';
        li.querySelector('.class-progress-bad').style.width = (bad * 100).toFixed(1) + '%';
        li.querySelector('.class-progress').setAttribute('aria-label', t('classroom.progress_aria', { done: p.answered, total }));
        li.querySelector('.class-score').innerText = String(p.score);
        board.appendChild(li);
    });

    classRenderLiveJoin(state);
    classRenderMeter(state);
    classRenderPodium(state);

    const recapBox = document.getElementById('class-recap');
    const recap = state.recap || [];
    recapBox.classList.toggle('hidden', !recap.length || (!teacher && !ended));
    if (recap.length) classRenderRecap(recap);
}

// La grande barre du haut : le vert avance depuis la gauche avec les bonnes réponses de toute la classe, le rouge
// depuis la droite avec les fautes ; au centre, le taux de réussite.
function classRenderMeter(state) {
    const box = document.getElementById('class-meter');
    const totals = state.totals;
    const show = !!totals && state.status !== 'lobby' && (totals.correct + totals.wrong) > 0;
    box.classList.toggle('hidden', !show);
    if (!show) return;
    const slots = Math.max(1, (state.playerCount || (state.players || []).length || 1) * (state.total || 1));
    const good = Math.min(1, totals.correct / slots);
    const bad = Math.min(1 - good, totals.wrong / slots);
    box.querySelector('.class-meter-good').style.width = (good * 100).toFixed(1) + '%';
    box.querySelector('.class-meter-bad').style.width = (bad * 100).toFixed(1) + '%';
    const pct = Math.round(100 * totals.correct / (totals.correct + totals.wrong));
    box.querySelector('.class-meter-pct b').innerText = pct + ' %';
    box.setAttribute('aria-label', t('classroom.meter_aria', { right: totals.correct, wrong: totals.wrong, pct }));
}

// Le podium de fin de séance : les trois premiers, 2e – 1er – 3e, dont les marches montent l'une après l'autre.
// Il ne se joue qu'une fois par séance, à l'instant où elle se termine.
function classRenderPodium(state) {
    const box = document.getElementById('class-podium');
    const top = (state.players || []).slice(0, 3);
    const show = state.status === 'ended' && top.length > 0;
    box.classList.toggle('hidden', !show);
    if (!show) { box.innerHTML = ''; return; }
    if (box.dataset.code === classState.code && box.childElementCount) return;
    box.dataset.code = classState.code;
    box.innerHTML = '';
    const title = document.createElement('h3');
    title.className = 'class-podium-title';
    title.innerText = t('classroom.podium_title');
    const stage = document.createElement('div');
    stage.className = 'class-podium-stage';
    // Ordre visuel : 2e à gauche, 1er au centre, 3e à droite.
    [1, 0, 2].forEach(i => {
        const p = top[i];
        if (!p) return;
        const place = document.createElement('div');
        place.className = 'class-podium-place place-' + (i + 1);
        place.style.setProperty('--delay', (i === 2 ? 0.2 : i === 1 ? 0.8 : 1.5) + 's');
        const name = document.createElement('span');
        name.className = 'class-podium-name';
        name.textContent = p.name;
        const step = document.createElement('div');
        step.className = 'class-podium-step';
        const medal = document.createElement('span');
        medal.className = 'class-podium-medal';
        medal.innerText = ['🥇', '🥈', '🥉'][i];
        const score = document.createElement('span');
        score.className = 'class-podium-score';
        score.innerText = t('classroom.podium_pts', { score: p.score });
        step.append(medal, score);
        place.append(name, step);
        stage.appendChild(place);
    });
    box.append(title, stage);
    if (typeof triggerConfetti === 'function') setTimeout(() => triggerConfetti(3000), 1700);
}

function classMyStatus(state) {
    if (!state.me) return t('classroom.status_waiting');
    return state.me.finished
        ? t('classroom.status_finished', { rank: state.me.rank, count: state.playerCount || (state.players || []).length })
        : t('classroom.status_playing', { rank: state.me.rank });
}

// Les cartes les plus ratées : celles où le plus d'élèves se sont trompés, avec leur part d'erreurs.
function classRenderRecap(recap) {
    const hardest = recap
        .filter(r => r.answered > 0 && r.wrong > 0)
        .sort((a, b) => (b.wrong / b.answered) - (a.wrong / a.answered) || b.wrong - a.wrong)
        .slice(0, 5);
    const list = document.getElementById('class-recap-list');
    list.innerHTML = '';
    if (!hardest.length) {
        const li = document.createElement('li');
        li.innerText = t('classroom.recap_none');
        list.appendChild(li);
        return;
    }
    hardest.forEach(r => {
        const li = document.createElement('li');
        li.innerHTML = '<span class="class-recap-title"></span><span class="class-recap-miss"></span>';
        const events = (r.ids || []).map(classCard);
        let title;
        if (events.length === 1) title = events[0] ? events[0].titre + ' (' + formatYear(events[0].date) + ')' : r.ids[0];
        else title = events.map((e, i) => e ? e.titre : r.ids[i]).join(r.mode === 'ordre' ? ' · ' : ' ↔︎ ');
        const tag = classState.modes && classState.modes.length > 1 && r.mode ? '[' + t('classroom.mode_' + r.mode) + '] ' : '';
        li.querySelector('.class-recap-title').textContent = tag + title;
        li.querySelector('.class-recap-miss').innerText = t('classroom.recap_miss', { pct: Math.round(100 * r.wrong / r.answered), wrong: r.wrong, answered: r.answered });
        list.appendChild(li);
    });
}

// --- Sortie ----------------------------------------------------------------------
// quiet : repartir de zéro sans changer d'écran (un nouveau réglage, une nouvelle séance).
function classLeave(quiet) {
    classStopPolling();
    const wasPlaying = classState && classState.playing;
    const teacher = !!classState && classState.role === 'teacher';
    classState = null;
    classRoundLog = [];
    classLogs = {};
    ['screen-fil', 'screen-quiz'].forEach(id => {
        const screen = document.getElementById(id);
        if (screen) screen.classList.remove('is-class');
    });
    if (quiet === true) return;
    classSavedClear(); // sortie voulue : on ne ramènera pas l'élève de force
    if (wasPlaying || currentMode === 'class') { resetPlacementAnimationState(); stopTimer(); }
    // L'enseignant revient à l'écran des modes d'où il est parti, l'élève aux catégories.
    showScreen(teacher ? 'screen-modes' : 'screen-categories', 'back');
    // Une nouvelle version de l'app est arrivée pendant la séance (voir index.html) : on la prend maintenant.
    if (window.__reloadAfterClass) { window.__reloadAfterClass = false; setTimeout(() => window.location.reload(), 400); }
}
