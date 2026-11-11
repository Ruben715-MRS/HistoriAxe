// =========================================================================
// === « MOTS PROCHES » : LE JEU SUR LE DICTIONNAIRE (écran de la Salle de jeux, « Jeux de réflexion ») ===
// =========================================================================
// Les règles sont dans js/dictionnaireGameCore.js (pur, testé) ; le contenu dans assets/dictionnaire/termes.json, chargé par js/app/dictionnaire.js
// (`dictionaryLoad`, `dictData`). Ici : l'écran, les boutons de réponse et l'explication après chaque réponse. Le jeu se lance depuis la salle de
// jeux (`screen-arcade`) ou depuis le dictionnaire (`screen-tool-dictionary`) et rend la main à l'écran d'où il vient.
// PROTOTYPE : le meilleur score reste sur l'appareil (clé propre, hors des records de l'arcade) et la partie ne nourrit pas encore les points
// faibles. Tout ce qui vient des données passe par textContent, jamais par du HTML. Contenu en français seulement ; **à relire par un enseignant**.

const DICTGAME_PREFS_KEY = 'historiaxe_dictgame_prefs_v1';
const DICTGAME_BEST_KEY = 'historiaxe_dictgame_best_v1';

let dictgame = null;
let dictgameReturn = 'screen-arcade';
let dictgameMode = 'mix';
let dictgameDomaine = 'all';

function openDictionaryGame(fromScreen) {
    dictgameReturn = fromScreen || 'screen-arcade';
    showScreen('screen-dictgame', 'forward');
    dictgameLoadPrefs();
    dictgameSetup();
    dictionaryLoad().then(ok => {
        // L'écran a pu être quitté pendant le chargement.
        if (document.getElementById('screen-dictgame').classList.contains('hidden')) return;
        document.getElementById('dictgame-loading').classList.toggle('hidden', ok);
        document.getElementById('dictgame-start').disabled = !ok;
        if (ok) dictgameFillDomains();
        if (!ok) document.getElementById('dictgame-loading').textContent = t('dictgame.load_error');
    });
}

function dictgameBack() {
    gamesBackTo(dictgameReturn);
}

// Les réglages de l'appareil : la sorte de questions et le domaine.
function dictgameLoadPrefs() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(DICTGAME_PREFS_KEY)); } catch (e) { raw = null; }
    dictgameMode = raw && DictionnaireGameCore.MODES.indexOf(raw.mode) >= 0 ? raw.mode : 'mix';
    dictgameDomaine = raw && typeof raw.domaine === 'string' ? raw.domaine : 'all';
}

function dictgameSavePrefs() {
    try { localStorage.setItem(DICTGAME_PREFS_KEY, JSON.stringify({ mode: dictgameMode, domaine: dictgameDomaine })); } catch (e) { /* stockage indisponible */ }
}

function dictgameBestLoad() {
    let n = 0;
    try { n = Number(localStorage.getItem(DICTGAME_BEST_KEY)); } catch (e) { n = 0; }
    return n > 0 ? Math.floor(n) : 0;
}

// Compte pour la série quotidienne, comme toute fin de partie de la salle de jeux ; renvoie le meilleur score.
function dictgameRecord(score) {
    if (typeof streakOnGameFinished === 'function') streakOnGameFinished();
    const best = Math.max(dictgameBestLoad(), score);
    try { localStorage.setItem(DICTGAME_BEST_KEY, String(best)); } catch (e) { /* stockage indisponible */ }
    return best;
}

function dictgameSetMode(mode) {
    if (DictionnaireGameCore.MODES.indexOf(mode) < 0) return;
    dictgameMode = mode;
    dictgameSavePrefs();
    dictgameSetup();
}

function dictgameSetDomaine(value) {
    dictgameDomaine = value;
    dictgameSavePrefs();
}

// Le choix du domaine, rempli quand le dictionnaire est chargé (le même que celui de la liste).
function dictgameFillDomains() {
    const select = document.getElementById('dictgame-domain');
    toolClear(select);
    const all = document.createElement('option');
    all.value = 'all';
    all.textContent = t('dictgame.all_domains');
    select.appendChild(all);
    dictData.domaines.forEach(d => {
        const opt = document.createElement('option');
        opt.value = String(d.id);
        opt.textContent = d.id + '. ' + d.nom;
        select.appendChild(opt);
    });
    select.value = dictData.domaines.some(d => String(d.id) === dictgameDomaine) ? dictgameDomaine : 'all';
    dictgameDomaine = select.value;
}

function dictgameSetup() {
    dictgame = null;
    document.getElementById('dictgame-status').textContent = '';
    document.getElementById('dictgame-play').classList.add('hidden');
    document.getElementById('dictgame-over').classList.add('hidden');
    document.getElementById('dictgame-setup').classList.remove('hidden');
    const holder = document.getElementById('dictgame-modes');
    toolClear(holder);
    DictionnaireGameCore.MODES.forEach(mode => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.id = 'dictgame-mode-' + mode;
        btn.setAttribute('aria-pressed', mode === dictgameMode ? 'true' : 'false');
        btn.textContent = t('dictgame.mode_' + mode);
        btn.onclick = () => dictgameSetMode(mode);
        holder.appendChild(btn);
    });
    document.getElementById('dictgame-mode-desc').textContent = t('dictgame.mode_desc_' + dictgameMode);
    const best = dictgameBestLoad();
    document.getElementById('dictgame-best').textContent = best > 0 ? t('arcade.best', { score: best }) : t('arcade.no_best');
}

function dictgameStart() {
    if (!dictData) return;
    dictgame = DictionnaireGameCore.createGame({ data: dictData, mode: dictgameMode, domaine: dictgameDomaine });
    if (!dictgame.questions.length) {
        dictgame = null;
        document.getElementById('dictgame-status').textContent = t('dictgame.empty');
        return;
    }
    document.getElementById('dictgame-setup').classList.add('hidden');
    document.getElementById('dictgame-over').classList.add('hidden');
    document.getElementById('dictgame-play').classList.remove('hidden');
    dictgameRender();
}

function dictgameStatus() {
    const g = dictgame;
    document.getElementById('dictgame-status').textContent = t('dictgame.status', { n: g.index + 1, total: g.questions.length, score: g.score });
}

function dictgameRender() {
    const g = dictgame;
    const q = DictionnaireGameCore.question(g);
    dictgameStatus();
    document.getElementById('dictgame-question').textContent = t(q.type === 'def' ? 'dictgame.ask_def' : 'dictgame.ask_intrus');
    // La définition (le terme caché) pour « def » ; rien pour « intrus », où les quatre termes parlent d'eux-mêmes.
    const prompt = document.getElementById('dictgame-prompt');
    prompt.textContent = q.type === 'def' ? q.prompt : '';
    prompt.classList.toggle('hidden', q.type !== 'def');
    document.getElementById('dictgame-feedback').classList.add('hidden');
    const box = document.getElementById('dictgame-options');
    toolClear(box);
    q.options.forEach((option, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option cause-card lexgame-option';
        btn.dataset.choice = String(i);
        btn.textContent = option.label;
        btn.setAttribute('aria-label', t('dictgame.option_aria', { n: i + 1, label: option.label }));
        btn.onclick = () => dictgameAnswer(i);
        box.appendChild(btn);
    });
}

function dictgameSection(parent, title, text, alone) {
    if (!text && !alone) return;
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = title + ' ';
    p.appendChild(strong);
    if (text) p.appendChild(document.createTextNode(text));
    parent.appendChild(p);
}

// L'explication : la bonne réponse, puis ce qui la justifie (le critère de la fiche, son piège, et la définition ou les termes proches).
function dictgameExplain(q) {
    const fb = DictionnaireGameCore.feedback(dictgame, q);
    const body = document.getElementById('dictgame-feedback-body');
    toolClear(body);
    if (q.type === 'def') {
        dictgameSection(body, t('dictgame.fb_answer', { term: fb.title }), '', true);
        dictgameSection(body, t('dictgame.fb_definition'), fb.text);
        dictgameSection(body, t('dictgame.fb_close'), fb.group.join(' · '));
    } else {
        dictgameSection(body, t('dictgame.fb_intrus', { term: fb.title }), t('dictgame.fb_intrus_of', { fiche: fb.text }));
        dictgameSection(body, t('dictgame.fb_group'), fb.group.join(' · '));
    }
    dictgameSection(body, t('dictgame.fb_critere'), fb.critere);
    dictgameSection(body, t('dictgame.fb_piege'), fb.piege);
}

function dictgameAnswer(choice) {
    const g = dictgame;
    const events = DictionnaireGameCore.answer(g, choice);
    if (!events.length) return;
    const q = DictionnaireGameCore.question(g);
    const right = g.resolved === 'right';
    arcadeSound(right ? 'good' : 'bad');
    dictgameStatus();
    // La bonne réponse en vert, la réponse choisie à tort en rouge.
    document.querySelectorAll('#dictgame-options .lexgame-option').forEach(btn => {
        const i = Number(btn.dataset.choice);
        btn.disabled = true;
        if (i === q.answer) btn.classList.add('correct');
        else if (i === choice) btn.classList.add('wrong');
    });
    const feedback = document.getElementById('dictgame-feedback');
    feedback.classList.toggle('is-wrong', !right);
    document.getElementById('dictgame-feedback-title').textContent = t(right ? 'dictgame.right' : 'dictgame.wrong');
    dictgameExplain(q);
    const last = g.index + 1 >= g.questions.length;
    const next = document.getElementById('dictgame-next');
    next.textContent = t(last ? 'dictgame.finish' : 'dictgame.next');
    feedback.classList.remove('hidden');
    next.focus();
}

function dictgameContinue() {
    const g = dictgame;
    if (!g || !g.resolved) return;
    if (DictionnaireGameCore.next(g).includes('done')) { dictgameFinish(); return; }
    dictgameRender();
}

function dictgameFinish() {
    const g = dictgame;
    const best = dictgameRecord(g.score);
    document.getElementById('dictgame-play').classList.add('hidden');
    document.getElementById('dictgame-status').textContent = '';
    document.getElementById('dictgame-over-text').textContent =
        t('dictgame.found', { found: g.found, total: g.questions.length, score: g.score }) + ' ' + t('arcade.best', { score: best });
    document.getElementById('dictgame-over').classList.remove('hidden');
}
