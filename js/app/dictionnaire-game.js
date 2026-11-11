// =========================================================================
// === « MOTS PROCHES » : LE JEU SUR LE DICTIONNAIRE (écran de la Salle de jeux, « Jeux de réflexion ») ===
// =========================================================================
// Les règles sont dans js/dictionnaireGameCore.js (pur, testé) ; le contenu dans assets/dictionnaire/termes.json, chargé par js/app/dictionnaire.js
// (`dictionaryLoad`, `dictData`). Ici : l'écran, les boutons de réponse et l'explication après chaque réponse. Le jeu se lance depuis la salle de
// jeux (`screen-arcade`) ou depuis le dictionnaire (`screen-tool-dictionary`) et rend la main à l'écran d'où il vient.
// La mémoire : chaque réponse est enregistrée aussitôt (js/storage.js, `dictgameRecord`, clé synchronisée avec le compte) dans les boîtes de
// révision espacée ; à l'ouverture, un bilan (« 12 termes sur 805 maîtrisés », ce qui est à réviser, les points faibles) et un bouton « Réviser mes
// points faibles » qui met en tête les termes déjà ratés. Le meilleur score reste sur l'appareil (clé propre, hors des records de l'arcade).
// Tout ce qui vient des données passe par textContent, jamais par du HTML. Contenu en français seulement ; **à relire par un enseignant**.

let dictgame = null;
let dictgameReturn = 'screen-arcade';
let dictgameMode = 'mix';
let dictgameDomaine = 'all';
let dictgameMasteredBefore = 0;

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
        if (ok) { dictgameFillDomains(); dictgameRenderSummary(); }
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
function dictgameRecordBest(score) {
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
    dictgameRenderSummary();
}

// Le bilan du domaine choisi : combien de termes maîtrisés, à réviser aujourd'hui, et les points faibles (avec le bouton qui les travaille).
function dictgameSummary() {
    return DictionnaireGameCore.summary(dictData, dictgameLoadProgress(), dictgameDomaine, Date.now(), 5);
}

function dictgameLoadProgress() {
    return typeof dictgameLoad === 'function' ? dictgameLoad() : { v: 1, cards: {} };
}

function dictgameRenderSummary() {
    if (!dictData) return;
    const s = dictgameSummary();
    document.getElementById('dictgame-progress-text').textContent = t(s.mastered < 2 ? 'dictgame.progress_one' : 'dictgame.progress', { mastered: s.mastered, total: s.total });
    const bar = document.getElementById('dictgame-bar');
    bar.setAttribute('aria-valuemax', String(s.total));
    bar.setAttribute('aria-valuenow', String(s.mastered));
    document.getElementById('dictgame-bar-fill').style.width = (s.total ? Math.round(100 * s.mastered / s.total) : 0) + '%';
    document.getElementById('dictgame-today').textContent = t(s.due > 0 ? 'dictgame.today' : (s.unseen > 0 ? 'dictgame.today_none' : 'dictgame.today_done'), { due: s.due });
    const weak = document.getElementById('dictgame-weak');
    weak.classList.toggle('hidden', s.weak === 0);
    if (s.weak > 0) {
        document.getElementById('dictgame-weak-text').textContent = t(s.weak < 2 ? 'dictgame.weak_one' : 'dictgame.weak', { n: s.weak }) + ' ' + s.weakTerms.map(w => w.nom).join(' · ') + (s.weak > s.weakTerms.length ? '…' : '');
    }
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
    dictgameRenderSummary();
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

// Une partie : les termes à réviser aujourd'hui, des termes nouveaux, puis des termes à renforcer. `focus` vaut « weak » pour le bouton des points faibles.
function dictgameStart(focus) {
    if (!dictData) return;
    dictgameMasteredBefore = dictgameSummary().mastered;
    dictgame = DictionnaireGameCore.createGame({ data: dictData, mode: dictgameMode, domaine: dictgameDomaine, progress: dictgameLoadProgress(), focus: focus === 'weak' ? 'weak' : null });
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
    // Enregistrée aussitôt : une partie quittée en route n'est pas perdue.
    DictionnaireGameCore.outcomes(q, choice).forEach(o => dictgameRecord(o.id, o.right));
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
    const best = dictgameRecordBest(g.score);
    document.getElementById('dictgame-play').classList.add('hidden');
    document.getElementById('dictgame-status').textContent = '';
    document.getElementById('dictgame-over-text').textContent =
        t('dictgame.found', { found: g.found, total: g.questions.length, score: g.score }) + ' ' + t('arcade.best', { score: best });
    // Le bilan de la mémoire : ce que la partie a fait avancer.
    const s = dictgameSummary();
    const gain = Math.max(0, s.mastered - dictgameMasteredBefore);
    document.getElementById('dictgame-over-progress').textContent = t(s.mastered < 2 ? 'dictgame.progress_one' : 'dictgame.progress', { mastered: s.mastered, total: s.total })
        + (gain > 0 ? ' ' + t('dictgame.gain', { n: gain }) : '')
        + (s.weak > 0 ? ' ' + t(s.weak < 2 ? 'dictgame.weak_left_one' : 'dictgame.weak_left', { n: s.weak }) : '');
    document.getElementById('dictgame-over').classList.remove('hidden');
    // La progression part vers le compte (comme après chaque partie).
    if (typeof syncPushProgress === 'function') syncPushProgress();
}
