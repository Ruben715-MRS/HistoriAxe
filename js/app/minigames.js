// =========================================================================
// === LES MINI-JEUX DU COURS — SIÈCLES EN CHIFFRES ROMAINS ET CALENDRIER DE L'AVENT HISTORIQUE (écrans) ===
// =========================================================================
// Les règles sont dans js/minigamesCore.js (pur, testé), le contenu de l'Avent dans js/adventContent.js. Les deux jeux se lancent
// depuis la salle de jeux (`screen-arcade`) et lui rendent la main ; les siècles romains sont aussi proposés dans la fiche du niveau 5
// du Monde 0. En décembre, la case du jour s'affiche sur l'écran des catégories (`adventHomeCard`, appelée par js/app/path.js).

// ADVENT_KEY (clé de la progression, synchronisée) est défini dans js/storage.js.

// =====================================================================================================
// === SIÈCLES EN CHIFFRES ROMAINS ===
// =====================================================================================================
let romanGame = null;
let romanReturn = 'screen-arcade';

function openRoman(fromScreen) {
    romanReturn = fromScreen || 'screen-arcade';
    showScreen('screen-roman', 'forward');
    romanStart();
}

function romanBack() {
    gamesBackTo(romanReturn);
}

function romanStart() {
    romanGame = MiniGamesCore.createRoman();
    document.getElementById('roman-over').classList.add('hidden');
    document.getElementById('roman-play').classList.remove('hidden');
    romanRender();
}

function romanRenderStatus() {
    const g = romanGame;
    document.getElementById('roman-status').textContent = t('roman.status', { n: g.index + 1, total: g.questions.length, score: g.score });
}

function romanRender() {
    const g = romanGame;
    const q = MiniGamesCore.romanQuestion(g);
    romanRenderStatus();
    document.getElementById('roman-feedback').classList.add('hidden');
    const numeral = document.getElementById('roman-numeral');
    numeral.classList.toggle('hidden', q.type !== 'numeral');
    numeral.textContent = q.type === 'numeral' ? q.roman : '';
    const prompt = q.type === 'numeral' ? t('roman.ask_numeral')
        : q.type === 'span' ? t('roman.ask_span', { label: q.label })
        : q.type === 'which' ? t('roman.ask_which', { year: q.yearText, label: q.label })
        : t('roman.ask_order');
    document.getElementById('roman-prompt').textContent = prompt;
    const box = document.getElementById('roman-options');
    box.innerHTML = '';
    if (q.type === 'order') {
        // Les siècles, mêlés : on les touche du plus ancien au plus récent ; chacun reçoit son numéro d'ordre.
        q.items.forEach((item, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-option cause-card roman-tile';
            btn.dataset.item = String(i);
            btn.textContent = item.name;
            btn.onclick = () => romanTapItem(i);
            box.appendChild(btn);
        });
    } else {
        q.options.forEach((text, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-option cause-card';
            btn.dataset.choice = String(i);
            btn.textContent = text;
            btn.onclick = () => romanChoose(i);
            box.appendChild(btn);
        });
    }
}

function romanShowFeedback(q) {
    const g = romanGame;
    const right = g.resolved === 'right';
    const feedback = document.getElementById('roman-feedback');
    feedback.classList.toggle('is-wrong', !right);
    const result = g.results[g.results.length - 1];
    let title;
    if (q.type === 'order') title = right ? t('roman.order_done', { points: result.points }) : t('roman.order_errors', { errors: g.errors, points: result.points });
    else title = t(right ? 'roman.right' : 'roman.wrong');
    document.getElementById('roman-feedback-title').textContent = title;
    document.getElementById('roman-feedback-text').textContent = q.explain;
    const last = g.index + 1 >= g.questions.length;
    const next = document.getElementById('roman-next');
    next.textContent = t(last ? 'roman.finish' : 'roman.next');
    next.classList.remove('hidden');
    feedback.classList.remove('hidden');
    romanRenderStatus();
    next.focus();
}

function romanChoose(choice) {
    const g = romanGame;
    const events = MiniGamesCore.romanAnswer(g, choice);
    if (!events.length) return;
    const q = MiniGamesCore.romanQuestion(g);
    arcadeSound(g.resolved === 'right' ? 'good' : 'bad');
    document.querySelectorAll('#roman-options .quiz-option').forEach(btn => {
        const i = Number(btn.dataset.choice);
        btn.disabled = true;
        if (i === q.answer) btn.classList.add('correct');
        else if (i === choice) btn.classList.add('wrong');
    });
    romanShowFeedback(q);
}

function romanTapItem(item) {
    const g = romanGame;
    const q = MiniGamesCore.romanQuestion(g);
    const events = MiniGamesCore.romanTap(g, item);
    if (!events.length) return;
    const btn = document.querySelector('#roman-options .roman-tile[data-item="' + item + '"]');
    if (events.includes('miss')) {
        arcadeSound('bad');
        btn.classList.add('wrong');
        setTimeout(() => btn.classList.remove('wrong'), 600);
        romanMiss();
        return;
    }
    arcadeSound('good');
    btn.classList.add('correct');
    btn.disabled = true;
    // Le rang attribué : 1, 2, 3, 4.
    btn.textContent = g.progress + '. ' + q.items[item].name;
    document.getElementById('roman-feedback').classList.add('hidden');
    if (events.includes('done')) romanShowFeedback(q);
}

// Un mauvais siècle touché : un message dans le cadre de retour d'information, sans bouton « suivant ».
function romanMiss() {
    const box = document.getElementById('roman-feedback');
    box.classList.add('is-wrong');
    box.classList.remove('hidden');
    document.getElementById('roman-feedback-title').textContent = t('roman.order_miss');
    document.getElementById('roman-feedback-text').textContent = '';
    document.getElementById('roman-next').classList.add('hidden');
}

function romanContinue() {
    const g = romanGame;
    if (!g || !g.resolved) return;
    document.getElementById('roman-next').classList.remove('hidden');
    if (MiniGamesCore.romanNext(g).includes('done')) { romanFinish(); return; }
    romanRender();
}

function romanFinish() {
    const g = romanGame;
    const best = arcadeRecord('roman', g.score);
    document.getElementById('roman-play').classList.add('hidden');
    document.getElementById('roman-status').textContent = '';
    document.getElementById('roman-over-text').textContent =
        t('roman.found', { found: g.found, total: g.questions.length, score: g.score }) + ' ' + t('arcade.best', { score: best.roman });
    document.getElementById('roman-over').classList.remove('hidden');
}

// =====================================================================================================
// === CALENDRIER DE L'AVENT HISTORIQUE ===
// =====================================================================================================
let adventReturn = 'screen-fetes';
let adventSelected = null;

// La date d'aujourd'hui : une fonction à part, que les tests remplacent pour jouer « un 12 décembre ».
function adventNow() {
    return new Date();
}

function adventProgress() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(ADVENT_KEY)); } catch (e) { raw = null; }
    return MiniGamesCore.normalizeAdvent(raw);
}

function adventProgressSave(data) {
    try { localStorage.setItem(ADVENT_KEY, JSON.stringify(data)); } catch (e) {}
}

function adventYear() {
    return adventNow().getFullYear();
}

// L'état d'une case : 'right' ou 'wrong' (déjà ouverte), 'open' (c'est son jour, pas encore ouverte), 'missed' (son jour est passé sans
// l'avoir ouverte : fermée pour toujours) ou 'locked' (son jour n'est pas venu).
function adventState(day) {
    const progress = adventProgress();
    const days = progress[String(adventYear())] || {};
    if (days[day] !== undefined) return days[day] ? 'right' : 'wrong';
    if (MiniGamesCore.adventOpen(day, adventNow())) return 'open';
    return MiniGamesCore.adventMissed(day, adventNow(), progress, adventYear()) ? 'missed' : 'locked';
}

// Les costumes offerts (Père Noël, fêtard) à qui a ouvert toutes les cases requises : renvoie les cadeaux qu'on vient de recevoir.
function adventClaimGifts() {
    if (typeof rewardsState !== 'function' || typeof rewardsCommit !== 'function') return [];
    let state = rewardsState();
    const won = [];
    MiniGamesCore.adventGifts(adventProgress(), adventYear(), adventNow()).forEach(gift => {
        if (!gift.earned) return;
        const res = RewardsCore.grant(state, gift.costume);
        if (res.ok) { state = res.state; won.push(gift); }
    });
    if (won.length) rewardsCommit(state);
    return won;
}

function adventCelebrate(won) {
    if (!won.length) return;
    const names = won.map(g => g.icon + ' ' + t('rewards.costumes.' + g.id)).join(' · ');
    if (typeof playVictorySound === 'function') playVictorySound();
    if (typeof triggerConfetti === 'function') triggerConfetti(2200);
    if (typeof showToast === 'function') showToast(t('advent.gift_won', { name: names }), 4500);
}

function openAdvent(fromScreen, day) {
    // Le calendrier n'ouvre ses portes qu'en décembre.
    if (MiniGamesCore.adventToday(adventNow()) === null) {
        if (typeof showToast === 'function') showToast(t('advent.not_yet'), 3200);
        return;
    }
    adventReturn = fromScreen || 'screen-fetes';
    adventSelected = null;
    showScreen('screen-advent', 'forward');
    adventRender();
    adventCelebrate(adventClaimGifts());
    if (day) adventOpenCase(day);
}

function adventBack() {
    gamesBackTo(adventReturn);
}

// Où en sont les deux cadeaux : « Père Noël 12 / 25 », « gagné ! », ou « manqué cette année ».
function adventRenderGifts() {
    const box = document.getElementById('advent-gifts');
    if (!box) return;
    box.replaceChildren();
    MiniGamesCore.adventGifts(adventProgress(), adventYear(), adventNow()).forEach(gift => {
        const line = document.createElement('p');
        line.className = 'advent-gift' + (gift.earned ? ' is-earned' : gift.lost ? ' is-lost' : '');
        line.dataset.gift = gift.id;
        const params = { icon: gift.icon, name: t('rewards.costumes.' + gift.id), done: gift.done, total: gift.through };
        line.textContent = t(gift.earned ? 'advent.gift_earned' : gift.lost ? 'advent.gift_lost' : 'advent.gift_progress', params);
        box.appendChild(line);
    });
}

function adventRender() {
    const counts = MiniGamesCore.adventCounts(adventProgress(), adventYear());
    document.getElementById('advent-status').textContent = t('advent.status', counts);
    document.getElementById('advent-rule').textContent = t('advent.rule_december');
    adventRenderGifts();
    const grid = document.getElementById('advent-grid');
    grid.innerHTML = '';
    for (let day = 1; day <= MiniGamesCore.ADVENT_DAYS; day++) {
        const state = adventState(day);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'advent-day is-' + state + (day === adventSelected ? ' is-selected' : '');
        btn.dataset.day = String(day);
        btn.textContent = state === 'locked' ? '🔒' : state === 'missed' ? '—' : state === 'right' ? '✓' : state === 'wrong' ? '✗' : String(day);
        const ariaKey = { locked: 'advent.day_locked', missed: 'advent.day_closed', right: 'advent.day_done', wrong: 'advent.day_missed', open: 'advent.day_aria' }[state];
        btn.setAttribute('aria-label', t(ariaKey, { day }));
        if (state === 'right' || state === 'wrong') {
            const num = document.createElement('small');
            num.textContent = String(day);
            btn.appendChild(num);
        }
        btn.onclick = () => adventOpenCase(day);
        grid.appendChild(btn);
    }
}

// Ouvre une case : la question si elle est à ouvrir, sa réponse si elle l'est déjà, un message si elle est fermée.
function adventOpenCase(day) {
    adventSelected = day;
    adventRender();
    const item = MiniGamesCore.adventContent(day);
    const panel = document.getElementById('advent-case');
    panel.classList.remove('hidden');
    const state = adventState(day);
    document.getElementById('advent-case-title').textContent = t('advent.case_title', { icon: item.icon, day });
    const question = document.getElementById('advent-case-question');
    const options = document.getElementById('advent-options');
    const feedback = document.getElementById('advent-feedback');
    options.innerHTML = '';
    feedback.classList.add('hidden');
    if (state === 'locked' || state === 'missed') {
        question.textContent = t(state === 'locked' ? 'advent.locked' : 'advent.missed', { day });
        return;
    }
    question.textContent = t('advent.question', { title: item.title });
    if (state === 'right' || state === 'wrong') {
        // Case déjà ouverte : on ne rejoue pas pour corriger, on relit.
        adventShowAnswer(item, state === 'right', true);
        return;
    }
    const q = MiniGamesCore.adventQuestion(day, adventYear());
    q.options.forEach(year => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option advent-option';
        btn.dataset.year = String(year);
        btn.textContent = formatYear(year);
        btn.onclick = () => adventAnswer(day, year);
        options.appendChild(btn);
    });
}

function adventShowAnswer(item, right, already) {
    const feedback = document.getElementById('advent-feedback');
    feedback.classList.toggle('is-wrong', !right);
    document.getElementById('advent-feedback-title').textContent = already
        ? t('advent.closed', { result: t(right ? 'advent.closed_right' : 'advent.closed_wrong') })
        : t(right ? 'advent.right' : 'advent.wrong');
    document.getElementById('advent-feedback-text').textContent = t('advent.answer', { year: formatYear(item.year) }) + ' ' + item.explain;
    feedback.classList.remove('hidden');
}

function adventAnswer(day, year) {
    if (adventState(day) !== 'open') return;
    const item = MiniGamesCore.adventContent(day);
    const right = year === item.year;
    adventProgressSave(MiniGamesCore.adventRecord(adventProgress(), adventYear(), day, right));
    arcadeSound(right ? 'good' : 'bad');
    document.querySelectorAll('#advent-options .advent-option').forEach(btn => {
        const y = Number(btn.dataset.year);
        btn.disabled = true;
        if (y === item.year) btn.classList.add('correct');
        else if (y === year) btn.classList.add('wrong');
    });
    adventShowAnswer(item, right, false);
    adventRenderGifts();
    adventCelebrate(adventClaimGifts());
    // La grille et le compteur suivent ; la case reste ouverte sur sa réponse.
    const counts = MiniGamesCore.adventCounts(adventProgress(), adventYear());
    document.getElementById('advent-status').textContent = t('advent.status', counts);
    const cell = document.querySelector('#advent-grid .advent-day[data-day="' + day + '"]');
    if (cell) {
        cell.className = 'advent-day is-' + (right ? 'right' : 'wrong') + ' is-selected';
        cell.textContent = right ? '✓' : '✗';
        const num = document.createElement('small');
        num.textContent = String(day);
        cell.appendChild(num);
    }
}

// La carte de l'écran des catégories : en décembre seulement, une pour chaque jour — son emoji, son titre, sa couleur (une teinte
// différente chaque jour) et le compte à rebours de Noël. Elle ouvre la case du jour.
function adventHomeCard() {
    const day = MiniGamesCore.adventToday(adventNow());
    if (day === null) return null;
    const item = MiniGamesCore.adventContent(day);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'resume-card advent-card';
    card.id = 'btn-advent';
    card.style.setProperty('--advent-hue', String((day * 37) % 360));
    const icon = document.createElement('span');
    icon.className = 'resume-card-icon advent-card-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item.icon;
    const text = document.createElement('span');
    text.className = 'resume-card-text';
    const kicker = document.createElement('small');
    kicker.className = 'resume-card-kicker';
    // Noël est le 25 : le 24, il reste un jour ; le 25, c'est Noël ; ensuite, la semaine entre Noël et le Nouvel An.
    const countdown = day <= 24 ? t('advent.home_countdown', { n: 25 - day }) : day === 25 ? t('advent.home_christmas') : t('advent.home_after');
    kicker.textContent = t('advent.home_kicker', { day }) + ' · ' + countdown;
    const title = document.createElement('strong');
    title.className = 'resume-card-title';
    const state = adventState(day);
    title.textContent = item.title + ' — ' + (state === 'open' ? t('advent.home_open') : t('advent.home_done'));
    text.appendChild(kicker);
    text.appendChild(title);
    card.appendChild(icon);
    card.appendChild(text);
    card.onclick = () => openAdvent('screen-categories', day);
    return card;
}

// =====================================================================================================
// === QUIZ DES FÊTES : L'ÉCRAN QUI RÉUNIT LES JEUX DE FÊTE (POISSON D'AVRIL, HALLOWEEN, AVENT) ===
// =====================================================================================================
// Un mini-jeu de la salle de jeux, qui ne se joue pas lui-même : il propose les jeux de fête, chacun à ouvrir son jour (du 25 janvier au 19 février, le 1er avril, le
// 31 octobre, en décembre). Ils sont classés de la fête la plus proche à la plus lointaine, avec « Prochaine fête : … dans N jours » en tête ; leur
// carte se grise hors de leur jour. Les jeux reviennent ici (`gamesBackTo('screen-fetes')`).
let fetesReturn = 'screen-arcade';

// La date d'aujourd'hui pour le classement des fêtes : une fonction à part, que les tests remplacent.
function fetesNow() {
    return new Date();
}

// « Prochaine fête : Halloween, dans 12 jours » (ou « demain », « Aujourd'hui : … », « En ce moment : … » pour une fête ouverte plusieurs jours).
function fetesNextText() {
    const next = MiniGamesCore.fetesOrder(fetesNow())[0];
    const name = t('fetes.name_' + next.id);
    if (next.days === 0) return t(next.window ? 'fetes.now' : 'fetes.today', { name });
    return t(next.days === 1 ? 'fetes.next_tomorrow' : 'fetes.next', { name, days: next.days });
}

// La carte de la salle de jeux : où en est la prochaine fête ?
function fetesRenderEntry() {
    const el = document.getElementById('arcade-best-fetes');
    if (el) el.textContent = fetesNextText();
}

function openFetes(fromScreen) {
    fetesReturn = fromScreen || 'screen-arcade';
    showScreen('screen-fetes', 'forward');
    renderFetes();
}

function fetesBack() {
    gamesBackTo(fetesReturn);
}

function fetesCardState(id, closed, best) {
    const card = document.getElementById('arcade-card-' + id);
    if (card) { card.classList.toggle('is-closed', closed); card.setAttribute('aria-disabled', closed ? 'true' : 'false'); }
    document.getElementById('arcade-best-' + id).textContent = best;
}

function renderFetes() {
    document.getElementById('fetes-next').textContent = fetesNextText();
    // Nouvel An chinois : fermé hors du 25 janvier au 19 février ; ouvert, le meilleur score.
    const chinese = chinesenewyearProgress();
    fetesCardState('chinesenewyear', !chinesenewyearIsOpen(), !chinesenewyearIsOpen() ? t('chinesenewyear.closed')
        : chinese.plays > 0 ? t('chinesenewyear.best', { best: chinese.best, total: MiniGamesCore.CNY_TOTAL }) : t('arcade.no_best'));
    // Poisson d'avril : fermé sauf le 1er avril ; ouvert, le meilleur score.
    const april = aprilfoolProgress();
    fetesCardState('aprilfool', !aprilfoolIsOpen(), !aprilfoolIsOpen() ? t('aprilfool.closed')
        : april.plays > 0 ? t('aprilfool.best', { best: april.best, total: MiniGamesCore.APRILFOOL_TOTAL }) : t('arcade.no_best'));
    // Halloween : fermé sauf le 31 octobre ; ouvert, le meilleur score.
    const halloween = halloweenProgress();
    fetesCardState('halloween', !halloweenIsOpen(), !halloweenIsOpen() ? t('halloween.closed')
        : halloween.plays > 0 ? t('halloween.best', { best: halloween.best, total: MiniGamesCore.HALLOWEEN_TOTAL }) : t('arcade.no_best'));
    // L'Avent : fermé hors décembre ; en décembre, les cases ouvertes cette année (une seule fois par case, pas de score).
    const adventClosed = MiniGamesCore.adventToday(adventNow()) === null;
    const advent = MiniGamesCore.adventCounts(adventProgress(), adventYear());
    fetesCardState('advent', adventClosed, adventClosed ? t('arcade.advent_closed') : advent.opened > 0
        ? t('arcade.advent_progress', { opened: advent.opened, total: MiniGamesCore.ADVENT_DAYS, right: advent.right }) : t('arcade.no_best'));
    // Les cartes, de la fête la plus proche à la plus lointaine.
    const menu = document.getElementById('fetes-menu');
    MiniGamesCore.fetesOrder(fetesNow()).forEach(fete => {
        const card = menu.querySelector('[data-fete="' + fete.id + '"]');
        if (card) menu.appendChild(card);
    });
}
