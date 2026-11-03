// =========================================================================
// === ÉCRAN COMMUN DES JEUX DE DÉFIS MÊLÉS (POISSON D'AVRIL, NOUVEL AN CHINOIS) ===
// =========================================================================
// Un jeu de fête fait de dix défis de trois sortes — « vrai ou faux », une bonne proposition parmi quatre, des événements à classer — se joue sur le même
// écran : seuls changent les identifiants des éléments (`<id>-status`, `<id>-options`…), le groupe de textes (`<i18n>.title`, `.perfect_won`…) et les règles
// (js/minigamesCore.js : le moteur commun mixedAnswer / mixedTap / mixedNext / mixedPerfect). Les textes communs sont dans le groupe `mixed`.
// `createMixedScreen` renvoie les actions de l'écran ; chaque jeu (js/app/aprilfool.js, js/app/chinesenewyear.js) les expose en fonctions globales
// pour le HTML, et redéfinit sa « date du jour » que les tests remplacent.

function createMixedScreen(cfg) {
    const el = suffix => document.getElementById(cfg.id + '-' + suffix);
    const screen = { game: null, returnTo: 'screen-fetes' };

    screen.progress = () => {
        let raw = null;
        try { raw = JSON.parse(localStorage.getItem(cfg.storageKey())); } catch (e) { raw = null; }
        return cfg.normalize(raw);
    };

    function progressSave(data) {
        try { localStorage.setItem(cfg.storageKey(), JSON.stringify(data)); } catch (e) {}
    }

    screen.isOpen = () => cfg.isOpen(cfg.now());

    screen.open = fromScreen => {
        // Le jeu n'ouvre ses portes que pendant sa fête.
        if (!screen.isOpen()) {
            if (typeof showToast === 'function') showToast(t(cfg.i18n + '.not_yet'), 3200);
            return;
        }
        screen.returnTo = fromScreen || 'screen-fetes';
        showScreen('screen-' + cfg.id, 'forward');
        screen.start();
    };

    screen.back = () => gamesBackTo(screen.returnTo);

    screen.start = () => {
        screen.game = cfg.create();
        el('over').classList.add('hidden');
        el('play').classList.remove('hidden');
        render();
    };

    function renderStatus() {
        const g = screen.game;
        el('status').textContent = t('mixed.status', { n: g.index + 1, total: g.questions.length, score: g.score });
    }

    function addOption(box, className, text, onclick, dataset) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = className;
        Object.keys(dataset).forEach(k => { btn.dataset[k] = String(dataset[k]); });
        btn.textContent = text;
        btn.onclick = onclick;
        box.appendChild(btn);
    }

    function render() {
        const g = screen.game;
        const q = MiniGamesCore.mixedQuestion(g);
        renderStatus();
        el('feedback').classList.add('hidden');
        el('kind').textContent = t(q.type === 'tf' ? 'mixed.kind_tf' : q.type === 'pick' ? 'mixed.kind_pick' : 'mixed.kind_order');
        // La question d'un choix multiple vient du défi lui-même ; à défaut (poisson d'avril), d'un texte du jeu.
        el('prompt').textContent = q.type === 'tf' ? q.text : q.type === 'pick' ? (q.text || t(cfg.i18n + '.ask_pick')) : q.title;
        const box = el('options');
        box.innerHTML = '';
        if (q.type === 'tf') {
            addOption(box, 'quiz-option cause-card', t('mixed.tf_true'), () => choose(0), { choice: 0 });
            addOption(box, 'quiz-option cause-card', t('mixed.tf_false'), () => choose(1), { choice: 1 });
        } else if (q.type === 'pick') {
            q.options.forEach((text, i) => addOption(box, 'quiz-option cause-card', text, () => choose(i), { choice: i }));
        } else {
            // Les éléments, mêlés : on les touche dans l'ordre demandé ; chacun reçoit son numéro d'ordre.
            q.items.forEach((item, i) => addOption(box, 'quiz-option cause-card roman-tile', item.name, () => tapItem(i), { item: i }));
        }
    }

    // Les propositions d'un défi : la bonne en vert, la mauvaise touchée en rouge.
    function markChoice(correct, chosen) {
        document.querySelectorAll('#' + cfg.id + '-options .quiz-option').forEach(btn => {
            const i = Number(btn.dataset.choice);
            btn.disabled = true;
            if (i === correct) btn.classList.add('correct');
            else if (i === chosen) btn.classList.add('wrong');
        });
    }

    function showFeedback(title, text) {
        const g = screen.game;
        const feedback = el('feedback');
        feedback.classList.toggle('is-wrong', g.resolved !== 'right');
        el('feedback-title').textContent = title;
        el('feedback-text').textContent = text;
        const last = g.index + 1 >= g.questions.length;
        const next = el('next');
        next.textContent = t(last ? 'mixed.finish' : 'mixed.next');
        next.classList.remove('hidden');
        feedback.classList.remove('hidden');
        renderStatus();
        next.focus();
    }

    function choose(choice) {
        const g = screen.game;
        if (!MiniGamesCore.mixedAnswer(g, choice).length) return;
        const q = MiniGamesCore.mixedQuestion(g);
        const right = g.resolved === 'right';
        arcadeSound(right ? 'good' : 'bad');
        // « Vrai ou faux » : la bonne proposition est « vrai » (0) si l'affirmation est vraie, « faux » (1) sinon.
        markChoice(q.type === 'tf' ? (q.real ? 0 : 1) : q.answer, choice);
        showFeedback(t(right ? 'mixed.right' : 'mixed.wrong'), q.explain);
    }

    function tapItem(item) {
        const g = screen.game;
        const q = MiniGamesCore.mixedQuestion(g);
        const events = MiniGamesCore.mixedTap(g, item);
        if (!events.length) return;
        const btn = document.querySelector('#' + cfg.id + '-options .roman-tile[data-item="' + item + '"]');
        if (events.includes('miss')) {
            arcadeSound('bad');
            btn.classList.add('wrong');
            setTimeout(() => btn.classList.remove('wrong'), 600);
            // Une erreur : un message dans le cadre de retour d'information, sans bouton « suivant ».
            const box = el('feedback');
            box.classList.add('is-wrong');
            box.classList.remove('hidden');
            el('feedback-title').textContent = t('mixed.order_miss');
            el('feedback-text').textContent = '';
            el('next').classList.add('hidden');
            return;
        }
        arcadeSound('good');
        btn.classList.add('correct');
        btn.disabled = true;
        // Le rang attribué : 1, 2, 3, 4.
        btn.textContent = g.progress + '. ' + q.items[item].name;
        el('feedback').classList.add('hidden');
        if (events.includes('done')) {
            const right = g.resolved === 'right';
            // Les années des événements (si le rang en est une) sont rappelées après la réponse.
            const years = q.showYears ? ' ' + q.items.map(it => it.name + ' : ' + formatYear(it.year)).join(' · ') : '';
            showFeedback(right ? t('mixed.order_done') : t('mixed.order_errors', { errors: g.errors }), q.explain + years);
        }
    }

    screen.continue = () => {
        const g = screen.game;
        if (!g || !g.resolved) return;
        if (MiniGamesCore.mixedNext(g).includes('done')) { finish(); return; }
        render();
    };

    // Offre le costume (une seule fois) : renvoie true si on vient de le recevoir.
    function claimGift() {
        if (typeof rewardsState !== 'function' || typeof rewardsCommit !== 'function') return false;
        const res = RewardsCore.grant(rewardsState(), cfg.gift.costume);
        if (res.ok) rewardsCommit(res.state);
        return res.ok;
    }

    function finish() {
        const g = screen.game;
        progressSave(cfg.record(screen.progress(), g.score));
        const total = g.questions.length;
        let text = t(cfg.i18n + '.retry', { total });
        if (MiniGamesCore.mixedPerfect(g)) {
            const won = claimGift();
            text = t(cfg.i18n + (won ? '.perfect_won' : '.perfect_owned'));
            if (won) {
                if (typeof playVictorySound === 'function') playVictorySound();
                if (typeof triggerConfetti === 'function') triggerConfetti(2200);
                if (typeof showToast === 'function') showToast(t(cfg.i18n + '.gift_won'), 4500);
            }
        }
        el('play').classList.add('hidden');
        el('status').textContent = '';
        el('over-title').textContent = t('mixed.result', { score: g.score, total });
        el('over-text').textContent = text;
        el('over').classList.remove('hidden');
    }

    return screen;
}
