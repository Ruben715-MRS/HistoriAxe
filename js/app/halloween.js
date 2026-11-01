// =========================================================================
// === LE QUIZ D'HALLOWEEN (écran) ===
// =========================================================================
// Les règles sont dans js/minigamesCore.js (pur, testé), les dix questions dans js/halloweenContent.js. Le quiz se lance depuis l'écran
// « Quiz des fêtes » (`screen-fetes`, mini-jeu de la salle de jeux), le 31 octobre seulement, et lui rend la main. Autant de parties qu'on veut ;
// dix bonnes réponses sur dix offrent à Clio son costume de sorcière (RewardsCore.grant, comme les cadeaux de l'Avent).

let halloweenGame = null;
let halloweenReturn = 'screen-fetes';

// La date d'aujourd'hui : une fonction à part, que les tests remplacent pour jouer « un 31 octobre ».
function halloweenNow() {
    return new Date();
}

function halloweenProgress() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(HALLOWEEN_KEY)); } catch (e) { raw = null; }
    return MiniGamesCore.normalizeHalloween(raw);
}

function halloweenProgressSave(data) {
    try { localStorage.setItem(HALLOWEEN_KEY, JSON.stringify(data)); } catch (e) {}
}

function halloweenIsOpen() {
    return MiniGamesCore.halloweenOpen(halloweenNow());
}

function openHalloween(fromScreen) {
    // Le quiz n'ouvre ses portes que le 31 octobre.
    if (!halloweenIsOpen()) {
        if (typeof showToast === 'function') showToast(t('halloween.not_yet'), 3200);
        return;
    }
    halloweenReturn = fromScreen || 'screen-fetes';
    showScreen('screen-halloween', 'forward');
    halloweenStart();
}

function halloweenBack() {
    gamesBackTo(halloweenReturn);
}

function halloweenStart() {
    halloweenGame = MiniGamesCore.createHalloween();
    document.getElementById('halloween-over').classList.add('hidden');
    document.getElementById('halloween-play').classList.remove('hidden');
    halloweenRender();
}

function halloweenRenderStatus() {
    const g = halloweenGame;
    document.getElementById('halloween-status').textContent = t('halloween.status', { n: g.index + 1, total: g.questions.length, score: g.score });
}

function halloweenRender() {
    const g = halloweenGame;
    const q = MiniGamesCore.halloweenQuestion(g);
    halloweenRenderStatus();
    document.getElementById('halloween-feedback').classList.add('hidden');
    document.getElementById('halloween-prompt').textContent = q.text;
    const box = document.getElementById('halloween-options');
    box.innerHTML = '';
    q.options.forEach((text, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option cause-card';
        btn.dataset.choice = String(i);
        btn.textContent = text;
        btn.onclick = () => halloweenChoose(i);
        box.appendChild(btn);
    });
}

function halloweenChoose(choice) {
    const g = halloweenGame;
    if (!MiniGamesCore.halloweenAnswer(g, choice).length) return;
    const q = MiniGamesCore.halloweenQuestion(g);
    const right = g.resolved === 'right';
    arcadeSound(right ? 'good' : 'bad');
    document.querySelectorAll('#halloween-options .quiz-option').forEach(btn => {
        const i = Number(btn.dataset.choice);
        btn.disabled = true;
        if (i === q.answer) btn.classList.add('correct');
        else if (i === choice) btn.classList.add('wrong');
    });
    const feedback = document.getElementById('halloween-feedback');
    feedback.classList.toggle('is-wrong', !right);
    document.getElementById('halloween-feedback-title').textContent = t(right ? 'halloween.right' : 'halloween.wrong');
    document.getElementById('halloween-feedback-text').textContent = q.explain;
    const last = g.index + 1 >= g.questions.length;
    const next = document.getElementById('halloween-next');
    next.textContent = t(last ? 'halloween.finish' : 'halloween.next');
    feedback.classList.remove('hidden');
    halloweenRenderStatus();
    next.focus();
}

function halloweenContinue() {
    const g = halloweenGame;
    if (!g || !g.resolved) return;
    if (MiniGamesCore.halloweenNext(g).includes('done')) { halloweenFinish(); return; }
    halloweenRender();
}

// Offre le costume de sorcière (une seule fois) : renvoie true si on vient de le recevoir.
function halloweenClaimGift() {
    if (typeof rewardsState !== 'function' || typeof rewardsCommit !== 'function') return false;
    const res = RewardsCore.grant(rewardsState(), MiniGamesCore.HALLOWEEN_GIFT.costume);
    if (res.ok) rewardsCommit(res.state);
    return res.ok;
}

function halloweenFinish() {
    const g = halloweenGame;
    halloweenProgressSave(MiniGamesCore.halloweenRecord(halloweenProgress(), g.score));
    const perfect = MiniGamesCore.halloweenPerfect(g);
    const total = g.questions.length;
    let title = t('halloween.result', { score: g.score, total });
    let text = t('halloween.retry', { total });
    if (perfect) {
        const won = halloweenClaimGift();
        text = t(won ? 'halloween.perfect_won' : 'halloween.perfect_owned');
        if (won) {
            if (typeof playVictorySound === 'function') playVictorySound();
            if (typeof triggerConfetti === 'function') triggerConfetti(2200);
            if (typeof showToast === 'function') showToast(t('halloween.gift_won'), 4500);
        }
    }
    document.getElementById('halloween-play').classList.add('hidden');
    document.getElementById('halloween-status').textContent = '';
    document.getElementById('halloween-over-title').textContent = title;
    document.getElementById('halloween-over-text').textContent = text;
    document.getElementById('halloween-over').classList.remove('hidden');
}
