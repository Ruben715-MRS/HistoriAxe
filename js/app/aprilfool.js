// =========================================================================
// === POISSON D'AVRIL : VRAI OU CANULAR ? (écran) ===
// =========================================================================
// Les règles sont dans js/minigamesCore.js (pur, testé), les défis dans js/aprilFoolContent.js. Le jeu se lance depuis l'écran « Quiz des fêtes »
// (`screen-fetes`), le 1er avril seulement, et lui rend la main. Dix défis de trois sortes — « vrai ou faux », « la vraie guerre » parmi quatre noms,
// quatre événements à classer par date — autant de parties qu'on veut ; dix sur dix offre à Clio son costume de bouffon (RewardsCore.grant).

let aprilfoolGame = null;
let aprilfoolReturn = 'screen-fetes';

// La date d'aujourd'hui : une fonction à part, que les tests remplacent pour jouer « un 1er avril ».
function aprilfoolNow() {
    return new Date();
}

function aprilfoolProgress() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(APRILFOOL_KEY)); } catch (e) { raw = null; }
    return MiniGamesCore.normalizeAprilFool(raw);
}

function aprilfoolProgressSave(data) {
    try { localStorage.setItem(APRILFOOL_KEY, JSON.stringify(data)); } catch (e) {}
}

function aprilfoolIsOpen() {
    return MiniGamesCore.aprilfoolOpen(aprilfoolNow());
}

function openAprilFool(fromScreen) {
    // Le jeu n'ouvre ses portes que le 1er avril.
    if (!aprilfoolIsOpen()) {
        if (typeof showToast === 'function') showToast(t('aprilfool.not_yet'), 3200);
        return;
    }
    aprilfoolReturn = fromScreen || 'screen-fetes';
    showScreen('screen-aprilfool', 'forward');
    aprilfoolStart();
}

function aprilfoolBack() {
    gamesBackTo(aprilfoolReturn);
}

function aprilfoolStart() {
    aprilfoolGame = MiniGamesCore.createAprilFool();
    document.getElementById('aprilfool-over').classList.add('hidden');
    document.getElementById('aprilfool-play').classList.remove('hidden');
    aprilfoolRender();
}

function aprilfoolRenderStatus() {
    const g = aprilfoolGame;
    document.getElementById('aprilfool-status').textContent = t('aprilfool.status', { n: g.index + 1, total: g.questions.length, score: g.score });
}

function aprilfoolOption(box, className, text, onclick, dataset) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    Object.keys(dataset).forEach(k => { btn.dataset[k] = String(dataset[k]); });
    btn.textContent = text;
    btn.onclick = onclick;
    box.appendChild(btn);
    return btn;
}

function aprilfoolRender() {
    const g = aprilfoolGame;
    const q = MiniGamesCore.aprilfoolQuestion(g);
    aprilfoolRenderStatus();
    document.getElementById('aprilfool-feedback').classList.add('hidden');
    document.getElementById('aprilfool-kind').textContent = t(q.type === 'tf' ? 'aprilfool.kind_tf' : q.type === 'pick' ? 'aprilfool.kind_pick' : 'aprilfool.kind_order');
    document.getElementById('aprilfool-prompt').textContent = q.type === 'tf' ? q.text : q.type === 'pick' ? t('aprilfool.ask_pick') : q.title;
    const box = document.getElementById('aprilfool-options');
    box.innerHTML = '';
    if (q.type === 'tf') {
        aprilfoolOption(box, 'quiz-option cause-card', t('aprilfool.tf_true'), () => aprilfoolChoose(0), { choice: 0 });
        aprilfoolOption(box, 'quiz-option cause-card', t('aprilfool.tf_false'), () => aprilfoolChoose(1), { choice: 1 });
    } else if (q.type === 'pick') {
        q.options.forEach((text, i) => aprilfoolOption(box, 'quiz-option cause-card', text, () => aprilfoolChoose(i), { choice: i }));
    } else {
        // Les événements, mêlés : on les touche du plus ancien au plus récent ; chacun reçoit son numéro d'ordre.
        q.items.forEach((item, i) => aprilfoolOption(box, 'quiz-option cause-card roman-tile', item.name, () => aprilfoolTapItem(i), { item: i }));
    }
}

// Les propositions d'un défi : la bonne en vert, la mauvaise touchée en rouge.
function aprilfoolMarkChoice(correct, chosen) {
    document.querySelectorAll('#aprilfool-options .quiz-option').forEach(btn => {
        const i = Number(btn.dataset.choice);
        btn.disabled = true;
        if (i === correct) btn.classList.add('correct');
        else if (i === chosen) btn.classList.add('wrong');
    });
}

function aprilfoolShowFeedback(title, text) {
    const g = aprilfoolGame;
    const feedback = document.getElementById('aprilfool-feedback');
    feedback.classList.toggle('is-wrong', g.resolved !== 'right');
    document.getElementById('aprilfool-feedback-title').textContent = title;
    document.getElementById('aprilfool-feedback-text').textContent = text;
    const last = g.index + 1 >= g.questions.length;
    const next = document.getElementById('aprilfool-next');
    next.textContent = t(last ? 'aprilfool.finish' : 'aprilfool.next');
    next.classList.remove('hidden');
    feedback.classList.remove('hidden');
    aprilfoolRenderStatus();
    next.focus();
}

function aprilfoolChoose(choice) {
    const g = aprilfoolGame;
    if (!MiniGamesCore.aprilfoolAnswer(g, choice).length) return;
    const q = MiniGamesCore.aprilfoolQuestion(g);
    const right = g.resolved === 'right';
    arcadeSound(right ? 'good' : 'bad');
    // « Vrai ou faux » : la bonne proposition est « vrai » (0) si l'événement a eu lieu, « faux » (1) sinon.
    aprilfoolMarkChoice(q.type === 'tf' ? (q.real ? 0 : 1) : q.answer, choice);
    aprilfoolShowFeedback(t(right ? 'aprilfool.right' : 'aprilfool.wrong'), q.explain);
}

function aprilfoolTapItem(item) {
    const g = aprilfoolGame;
    const q = MiniGamesCore.aprilfoolQuestion(g);
    const events = MiniGamesCore.aprilfoolTap(g, item);
    if (!events.length) return;
    const btn = document.querySelector('#aprilfool-options .roman-tile[data-item="' + item + '"]');
    if (events.includes('miss')) {
        arcadeSound('bad');
        btn.classList.add('wrong');
        setTimeout(() => btn.classList.remove('wrong'), 600);
        // Une erreur : un message dans le cadre de retour d'information, sans bouton « suivant ».
        const box = document.getElementById('aprilfool-feedback');
        box.classList.add('is-wrong');
        box.classList.remove('hidden');
        document.getElementById('aprilfool-feedback-title').textContent = t('aprilfool.order_miss');
        document.getElementById('aprilfool-feedback-text').textContent = '';
        document.getElementById('aprilfool-next').classList.add('hidden');
        return;
    }
    arcadeSound('good');
    btn.classList.add('correct');
    btn.disabled = true;
    // Le rang attribué : 1, 2, 3, 4.
    btn.textContent = g.progress + '. ' + q.items[item].name;
    document.getElementById('aprilfool-feedback').classList.add('hidden');
    if (events.includes('done')) {
        const right = g.resolved === 'right';
        aprilfoolShowFeedback(right ? t('aprilfool.order_done') : t('aprilfool.order_errors', { errors: g.errors }), q.explain + ' ' + q.items.map(it => it.name + ' : ' + formatYear(it.year)).join(' · '));
    }
}

function aprilfoolContinue() {
    const g = aprilfoolGame;
    if (!g || !g.resolved) return;
    if (MiniGamesCore.aprilfoolNext(g).includes('done')) { aprilfoolFinish(); return; }
    aprilfoolRender();
}

// Offre le costume de bouffon (une seule fois) : renvoie true si on vient de le recevoir.
function aprilfoolClaimGift() {
    if (typeof rewardsState !== 'function' || typeof rewardsCommit !== 'function') return false;
    const res = RewardsCore.grant(rewardsState(), MiniGamesCore.APRILFOOL_GIFT.costume);
    if (res.ok) rewardsCommit(res.state);
    return res.ok;
}

function aprilfoolFinish() {
    const g = aprilfoolGame;
    aprilfoolProgressSave(MiniGamesCore.aprilfoolRecord(aprilfoolProgress(), g.score));
    const total = g.questions.length;
    let text = t('aprilfool.retry', { total });
    if (MiniGamesCore.aprilfoolPerfect(g)) {
        const won = aprilfoolClaimGift();
        text = t(won ? 'aprilfool.perfect_won' : 'aprilfool.perfect_owned');
        if (won) {
            if (typeof playVictorySound === 'function') playVictorySound();
            if (typeof triggerConfetti === 'function') triggerConfetti(2200);
            if (typeof showToast === 'function') showToast(t('aprilfool.gift_won'), 4500);
        }
    }
    document.getElementById('aprilfool-play').classList.add('hidden');
    document.getElementById('aprilfool-status').textContent = '';
    document.getElementById('aprilfool-over-title').textContent = t('aprilfool.result', { score: g.score, total });
    document.getElementById('aprilfool-over-text').textContent = text;
    document.getElementById('aprilfool-over').classList.remove('hidden');
}
