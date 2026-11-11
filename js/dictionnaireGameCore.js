// =========================================================================
// === « MOTS PROCHES » : LES RÈGLES DU JEU SUR LE DICTIONNAIRE (sans DOM) ===
// =========================================================================
// Un jeu de réflexion, sans minuteur, tiré du dictionnaire d'histoire et de géographie (assets/dictionnaire/termes.json, voir
// js/dictionnaireCore.js). Ici, seulement les règles (états purs, sans DOM ni stockage) ; l'écran est dans js/app/dictionnaire-game.js.
// Testé dans tests/dictionnaireGameCore.test.js. PROTOTYPE : pas de répétition espacée, et contenu **à relire par un enseignant**.
//
// Deux sortes de questions, dix par partie, 100 points par bonne réponse :
//  - « def »    : on lit le début d'une définition, le terme est caché ([…]) ; on le retrouve parmi quatre. Les mauvaises réponses sont
//                 d'abord les autres termes de sa fiche (ceux qu'on confond avec lui), complétés au besoin par des termes du même domaine.
//  - « intrus » : quatre termes, dont trois sont les termes proches d'une même fiche ; le quatrième vient d'une autre fiche du même
//                 domaine. On trouve l'intrus.
// La mémoire : chaque réponse alimente une répétition espacée par terme (`outcomes`, `recordResult`) ; une partie reprend d'abord les termes à
// réviser aujourd'hui, puis des termes nouveaux ; « points faibles » (`focus: 'weak'`) met en tête les termes déjà ratés. Voir `summary` pour le bilan.
// Après chaque réponse, `feedback` donne ce qui explique la bonne réponse : le titre de la fiche, son critère décisif et son piège.
//
// Les questions à réponse certaine : deux propositions qui portent le même nom (hors parenthèse) ne sont jamais proposées ensemble, et
// un terme dont la définition, une fois le terme caché, ne dit presque plus rien n'est jamais interrogé.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./srs.js'));
    else root.DictionnaireGameCore = factory(root.SRS);
}(typeof self !== 'undefined' ? self : this, function (SRS) {
    'use strict';

    var ROUNDS = 10;           // questions par partie
    var CHOICES = 4;           // propositions par question
    var POINTS = 100;          // par bonne réponse
    var GROUP = 3;             // termes proches montrés dans une question « intrus »
    var MODES = ['def', 'intrus', 'mix'];
    var MASK = '[…]';          // à la place du terme, dans sa définition
    var SNIPPET_MIN = 90;      // on ajoute des phrases jusqu'à cette longueur…
    var SNIPPET_MAX = 240;     // …sans dépasser celle-ci (sinon on coupe)
    var MIN_CLUES = 30;        // lettres de définition qui doivent rester une fois le terme caché
    var MASTERED_BOX = 4;      // boîte à partir de laquelle un terme est « maîtrisé » (intervalle de 14 jours atteint)
    var WEAK_BOX = 2;          // un terme déjà raté reste un « point faible » tant qu'il n'a pas dépassé cette boîte
    var NEW_PER_SESSION = 5;   // termes nouveaux au plus par partie…
    var MIN_NEW = 2;           // …et au moins deux tant qu'il en reste

    // --- Les noms ------------------------------------------------------------------------------------------------------------
    // Une lettre sans accent, en minuscule ; l'apostrophe typographique devient droite. Renvoie la chaîne repliée et, pour chaque lettre
    // repliée, sa position dans le texte d'origine (pour cacher un mot sans toucher aux accents du reste).
    function fold(text) {
        var s = String(text == null ? '' : text);
        var out = '', map = [];
        for (var i = 0; i < s.length; i++) {
            var c = s.charAt(i).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();
            for (var k = 0; k < c.length; k++) { out += c.charAt(k); map.push(i); }
        }
        return { text: out, map: map };
    }

    function norm(text) { return fold(text).text.replace(/\s+/g, ' ').trim(); }

    // « Auge (vallée en U) » → « Auge » ; « Plan de prévention des risques (PPR) » → « Plan de prévention des risques ».
    function baseName(nom) { return String(nom).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim(); }

    // Les écritures sous lesquelles un terme peut apparaître dans sa définition : son nom, et ce qui est entre parenthèses.
    function nameVariants(nom) {
        var variants = [baseName(nom)];
        var m = String(nom).match(/\(([^)]*)\)/g) || [];
        m.forEach(function (p) {
            p.slice(1, -1).split(/[,;]/).forEach(function (v) { v = v.trim(); if (v.length >= 3) variants.push(v); });
        });
        // Une barre oblique sépare deux écritures (« PLU(i) » reste entier : pas de barre).
        var out = [];
        variants.forEach(function (v) { v.split(' / ').forEach(function (w) { w = w.trim(); if (w) out.push(w); }); });
        return out;
    }

    // --- L'extrait de définition ---------------------------------------------------------------------------------------------
    // Les phrases d'un texte. On ne coupe pas après une abréviation courte (« env. », « cf. », « etc. »).
    function sentences(text) {
        var parts = [], start = 0, re = /[.!?]["»)]?\s+(?=[A-ZÀ-ÝÉ«"(])/g, m;
        while ((m = re.exec(text))) {
            var before = text.slice(start, m.index + 1);
            var lastWord = (before.match(/([A-Za-zÀ-ÿ]+)\.$/) || [])[1] || '';
            if (m[0].charAt(0) === '.' && lastWord.length > 0 && lastWord.length <= 3 && m[0].length === 2) continue;   // abréviation
            parts.push(text.slice(start, m.index + m[0].length).trim());
            start = m.index + m[0].length;
        }
        if (start < text.length) parts.push(text.slice(start).trim());
        return parts.filter(Boolean);
    }

    // Cache, dans `text`, toutes les occurrences (mots entiers, pluriel compris) des écritures données.
    function maskNames(text, variants) {
        var f = fold(text);
        var hidden = [];   // [début, fin[ dans le texte d'origine
        variants.forEach(function (v) {
            var needle = norm(v);
            if (needle.length < 2) return;
            var from = 0, at;
            while ((at = f.text.indexOf(needle, from)) >= 0) {
                var end = at + needle.length;
                var before = at === 0 ? ' ' : f.text.charAt(at - 1);
                var after = end < f.text.length ? f.text.charAt(end) : ' ';
                var plural = /[sx]/.test(after) && (end + 1 >= f.text.length || !/[a-z0-9]/.test(f.text.charAt(end + 1)));
                if (!/[a-z0-9]/.test(before) && (!/[a-z0-9]/.test(after) || plural)) {
                    hidden.push([f.map[at], f.map[end - 1 + (plural ? 1 : 0)] + 1]);
                    from = end;
                } else from = at + 1;
            }
        });
        if (!hidden.length) return text;
        hidden.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
        var out = '', pos = 0;
        hidden.forEach(function (h) {
            if (h[0] < pos) { if (h[1] > pos) pos = h[1]; return; }
            out += text.slice(pos, h[0]) + MASK;
            pos = h[1];
        });
        return out + text.slice(pos);
    }

    // Le début de la définition d'un terme, le terme caché ; chaîne vide si trop peu de chose reste pour le reconnaître.
    function snippet(term) {
        var parts = sentences(String(term.definition || '').replace(/\s+/g, ' ').trim());
        var text = '';
        for (var i = 0; i < parts.length; i++) {
            var next = text ? text + ' ' + parts[i] : parts[i];
            if (text && next.length > SNIPPET_MAX) break;
            text = next;
            if (text.length >= SNIPPET_MIN) break;
        }
        if (text.length > SNIPPET_MAX) {
            var cut = text.lastIndexOf(' ', SNIPPET_MAX - 1);
            text = text.slice(0, cut > SNIPPET_MIN ? cut : SNIPPET_MAX).replace(/[\s,;:]+$/, '') + '…';
        }
        text = maskNames(text, nameVariants(term.nom));
        var clues = text.split(MASK).join('').replace(/[^A-Za-zÀ-ÿ]/g, '');
        return clues.length >= MIN_CLUES ? text : '';
    }

    // --- Le hasard -----------------------------------------------------------------------------------------------------------
    function shuffled(list, rng) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // --- Les données ---------------------------------------------------------------------------------------------------------
    // Les termes jouables (une définition exploitable) et les index utiles, calculés une fois par jeu de données.
    var PREPARED = typeof WeakMap === 'function' ? new WeakMap() : null;

    function prepare(data) {
        var cached = PREPARED && data && typeof data === 'object' ? PREPARED.get(data) : null;
        if (cached) return cached;
        var ctx = prepareNow(data);
        if (PREPARED && data && typeof data === 'object') PREPARED.set(data, ctx);
        return ctx;
    }

    function prepareNow(data) {
        var snippets = {};
        var termes = (data.termes || []).filter(function (t) {
            var s = snippet(t);
            if (s) snippets[t.id] = s;
            return !!s;
        });
        var byFiche = {}, byDomaine = {}, ficheById = {};
        (data.fiches || []).forEach(function (f) { ficheById[f.id] = f; });
        (data.termes || []).forEach(function (t) { (byFiche[t.fiche] = byFiche[t.fiche] || []).push(t); });
        (data.fiches || []).forEach(function (f) { (byDomaine[f.domaine] = byDomaine[f.domaine] || []).push(f); });
        return { termes: termes, snippets: snippets, byFiche: byFiche, byDomaine: byDomaine, ficheById: ficheById, all: data.termes || [] };
    }

    function inDomaine(ctx, domaine, ficheId) {
        if (domaine == null || domaine === 'all') return true;
        var f = ctx.ficheById[ficheId];
        return !!f && f.domaine === Number(domaine);
    }

    // Garde, dans `list`, des termes de noms tous différents (le nom sans parenthèse, replié) ; `taken` : noms déjà pris.
    function distinctNames(list, taken) {
        var seen = {};
        (taken || []).forEach(function (n) { seen[norm(baseName(n))] = true; });
        return list.filter(function (t) {
            var k = norm(baseName(t.nom));
            if (seen[k]) return false;
            seen[k] = true;
            return true;
        });
    }

    // --- La progression (les points faibles) -----------------------------------------------------------------------------------
    // { v: 1, cards: { <identifiant de terme>: { box, lastReviewed, failCount, successCount } } } : la répétition espacée de js/srs.js (un terme raté
    // revient le lendemain ; réussi à l'échéance, il revient 3, 7, 14, puis 30 jours plus tard). Tout ce qui est abîmé est écarté.
    function normalizeProgress(raw) {
        var out = { v: 1, cards: {} };
        var cards = raw && typeof raw === 'object' && raw.cards && typeof raw.cards === 'object' ? raw.cards : {};
        Object.keys(cards).forEach(function (id) {
            var e = cards[id];
            if (!/^\d+-\d+$/.test(id) || !e || typeof e !== 'object') return;
            out.cards[id] = {
                box: Math.min(SRS.MAX_BOX, Math.max(1, Math.round(e.box) || 1)),
                lastReviewed: e.lastReviewed > 0 ? e.lastReviewed : 0,
                failCount: e.failCount > 0 ? Math.floor(e.failCount) : 0,
                successCount: e.successCount > 0 ? Math.floor(e.successCount) : 0
            };
        });
        return out;
    }

    function isMastered(entry) { return !!entry && entry.box >= MASTERED_BOX; }

    // Un point faible : un terme déjà raté, qui n'a pas encore été retrouvé deux fois à des dates espacées.
    function isWeak(entry) { return !!entry && entry.failCount > 0 && entry.box <= WEAK_BOX; }

    // Une réponse sur un terme : la progression suivante (rien n'est écrit : voir `dictgameRecord` dans js/storage.js pour la version stockée).
    function recordResult(progress, id, right, now) {
        var next = normalizeProgress(progress);
        next.cards[id] = SRS.applyResult(next.cards[id], !!right, now);
        return next;
    }

    // Ce qu'une réponse apprend sur les termes : [{ id, right }].
    //  - « def »    : le terme interrogé, juste ou faux.
    //  - « intrus » : bonne réponse = les quatre termes sont bien placés (trois ensemble, un à part) ; mauvaise réponse = l'intrus n'a pas été
    //                 reconnu et le terme pris pour lui a été mal placé ; les deux autres termes proches ne sont pas touchés.
    function outcomes(q, choice) {
        var right = choice === q.answer;
        if (q.type === 'def') return [{ id: q.termId, right: right }];
        if (right) return q.options.map(function (o) { return { id: o.id, right: true }; });
        var out = [{ id: q.intrusId, right: false }];
        var chosen = q.options[choice];
        if (chosen && chosen.id !== q.intrusId) out.push({ id: chosen.id, right: false });
        return out;
    }

    // Le bilan, sur les termes d'un domaine : { total, mastered, learning (vus, pas encore maîtrisés), unseen, due (vus et à réviser aujourd'hui),
    // weak (points faibles), weakTerms (les plus fragiles d'abord, au plus `limit`, avec leur nom) }.
    function summary(data, progress, domaine, now, limit) {
        var ctx = prepare(data);
        var p = normalizeProgress(progress);
        var t = now || Date.now();
        var out = { total: 0, mastered: 0, learning: 0, unseen: 0, due: 0, weak: 0, weakTerms: [] };
        var weak = [];
        ctx.all.forEach(function (term) {
            if (!inDomaine(ctx, domaine, term.fiche)) return;
            var entry = p.cards[term.id];
            out.total += 1;
            if (!entry) { out.unseen += 1; return; }
            if (isMastered(entry)) out.mastered += 1; else out.learning += 1;
            if (SRS.isDue(entry, t)) out.due += 1;
            if (isWeak(entry)) weak.push({ term: term, entry: entry });
        });
        out.weak = weak.length;
        out.weakTerms = weak.sort(function (a, b) { return SRS.compareUrgency(a, b); }).slice(0, limit > 0 ? limit : 5)
            .map(function (w) { return { id: w.term.id, nom: w.term.nom }; });
        return out;
    }

    // Les termes à poser en « def », dans l'ordre de priorité :
    //  1. (si `focus` vaut « weak ») les points faibles, les plus fragiles d'abord ;
    //  2. les termes à réviser aujourd'hui, les plus fragiles d'abord ;
    //  3. des termes nouveaux (au moins deux tant qu'il en reste, au plus cinq) ;
    //  4. des termes déjà vus et pas encore dus, pour renforcer ; puis les autres termes nouveaux.
    function orderTerms(terms, progress, now, rng, count, focus) {
        var seen = [], unseen = [];
        terms.forEach(function (t) { (progress.cards[t.id] ? seen : unseen).push(t); });
        function urgency(a, b) { return SRS.compareUrgency({ entry: progress.cards[a.id] }, { entry: progress.cards[b.id] }); }
        var head = focus === 'weak' ? seen.filter(function (t) { return isWeak(progress.cards[t.id]); }).sort(urgency) : [];
        var rest = seen.filter(function (t) { return head.indexOf(t) < 0; });
        var due = rest.filter(function (t) { return SRS.isDue(progress.cards[t.id], now); }).sort(urgency);
        var notDue = shuffled(rest.filter(function (t) { return due.indexOf(t) < 0; }), rng);
        unseen = shuffled(unseen, rng);
        var reserved = Math.min(MIN_NEW, unseen.length);
        var keep = Math.max(0, count - head.length - reserved);
        return head.concat(due.slice(0, keep), unseen.slice(0, NEW_PER_SESSION), due.slice(keep), notDue, unseen.slice(NEW_PER_SESSION));
    }

    // Les fiches à poser en « intrus » : celles dont un terme est un point faible (si `focus` vaut « weak »), puis celles dont un terme est dû,
    // puis celles qui ont un terme nouveau, enfin les autres ; au hasard à l'intérieur de chaque groupe.
    function orderFiches(ficheList, ctx, progress, now, rng, focus) {
        var buckets = [[], [], [], []];
        shuffled(ficheList, rng).forEach(function (f) {
            var members = ctx.byFiche[f.id] || [];
            var cls = 3;
            if (focus === 'weak' && members.some(function (t) { return isWeak(progress.cards[t.id]); })) cls = 0;
            else if (members.some(function (t) { return progress.cards[t.id] && SRS.isDue(progress.cards[t.id], now); })) cls = 1;
            else if (members.some(function (t) { return !progress.cards[t.id]; })) cls = 2;
            buckets[cls].push(f);
        });
        return buckets[0].concat(buckets[1], buckets[2], buckets[3]);
    }

    // --- Les questions -------------------------------------------------------------------------------------------------------
    function optionOf(t) { return { id: t.id, label: t.nom }; }

    function buildDef(ctx, term, rng) {
        var f = ctx.ficheById[term.fiche];
        var near = ctx.byFiche[term.fiche].filter(function (t) { return t.id !== term.id; });
        var wrong = distinctNames(shuffled(near, rng), [term.nom]).slice(0, CHOICES - 1);
        if (wrong.length < CHOICES - 1 && f) {
            // Pas assez de termes proches : on complète avec des termes du même domaine, d'une autre fiche.
            var fillers = [];
            (ctx.byDomaine[f.domaine] || []).forEach(function (g) {
                if (g.id !== f.id) fillers = fillers.concat(ctx.byFiche[g.id] || []);
            });
            var taken = [term.nom].concat(wrong.map(function (t) { return t.nom; }));
            wrong = wrong.concat(distinctNames(shuffled(fillers, rng), taken).slice(0, CHOICES - 1 - wrong.length));
        }
        if (wrong.length < CHOICES - 1) return null;
        var options = shuffled([term].concat(wrong), rng).map(optionOf);
        return {
            type: 'def', termId: term.id, fiche: term.fiche, prompt: ctx.snippets[term.id],
            options: options, answer: options.findIndex(function (o) { return o.id === term.id; })
        };
    }

    function buildIntrus(ctx, fiche, rng) {
        var members = distinctNames(shuffled(ctx.byFiche[fiche.id] || [], rng));
        if (members.length < GROUP) return null;
        var group = members.slice(0, GROUP);
        var others = [];
        (ctx.byDomaine[fiche.domaine] || []).forEach(function (g) {
            if (g.id !== fiche.id) others = others.concat(ctx.byFiche[g.id] || []);
        });
        var odd = distinctNames(shuffled(others, rng), group.map(function (t) { return t.nom; }))[0];
        if (!odd) return null;
        var options = shuffled(group.concat([odd]), rng).map(optionOf);
        return {
            type: 'intrus', fiche: fiche.id, intrusId: odd.id, intrusFiche: odd.fiche, options: options,
            answer: options.findIndex(function (o) { return o.id === odd.id; })
        };
    }

    // Les questions d'une partie. `mode` : « def », « intrus » ou « mix » (en alternance). Une question de plus est tentée quand une
    // autre échoue, jusqu'à épuisement des termes : une partie peut donc être plus courte que `count` dans un petit domaine.
    // `progress` (la mémoire du joueur) et `focus` règlent le choix des termes : voir `orderTerms` et `orderFiches`.
    function buildQuestions(ctx, mode, domaine, count, rng, progress, now, focus) {
        var pool = ctx.termes.filter(function (t) { return inDomaine(ctx, domaine, t.fiche); });
        var defQueue = orderTerms(pool, progress, now, rng, count, focus);
        var ficheList = Object.keys(ctx.byFiche).filter(function (id) {
            return (ctx.byFiche[id] || []).length >= GROUP && inDomaine(ctx, domaine, Number(id));
        }).map(function (id) { return ctx.ficheById[Number(id)]; }).filter(Boolean);
        var ficheQueue = orderFiches(ficheList, ctx, progress, now, rng, focus);
        var questions = [];
        while (questions.length < count) {
            var q = null;
            var kinds = mode === 'mix' ? (questions.length % 2 ? ['intrus', 'def'] : ['def', 'intrus']) : [mode === 'intrus' ? 'intrus' : 'def'];
            for (var k = 0; k < kinds.length && !q; k++) {
                if (kinds[k] === 'def') {
                    while (defQueue.length && !q) q = buildDef(ctx, defQueue.shift(), rng);
                } else {
                    while (ficheQueue.length && !q) q = buildIntrus(ctx, ficheQueue.shift(), rng);
                }
            }
            if (!q) break;
            questions.push(q);
        }
        // Les plus fragiles sont tirés en premier ; on les mélange entre eux, sans toucher à l'alternance des sortes.
        ['def', 'intrus'].forEach(function (type) {
            var slots = [];
            questions.forEach(function (q, i) { if (q.type === type) slots.push(i); });
            var picked = shuffled(slots.map(function (i) { return questions[i]; }), rng);
            slots.forEach(function (i, n) { questions[i] = picked[n]; });
        });
        return questions;
    }

    // --- La partie -----------------------------------------------------------------------------------------------------------
    // options : { data (le contenu de termes.json), mode, domaine, count, rng, progress (la mémoire du joueur), now, focus (« weak » : les points
    // faibles d'abord) }.
    function createGame(options) {
        var o = options || {};
        var rng = typeof o.rng === 'function' ? o.rng : Math.random;
        var mode = MODES.indexOf(o.mode) >= 0 ? o.mode : 'mix';
        var ctx = prepare(o.data || {});
        var count = o.count > 0 ? Math.floor(o.count) : ROUNDS;
        var focus = o.focus === 'weak' ? 'weak' : null;
        var state = {
            mode: mode, domaine: o.domaine == null ? 'all' : o.domaine, focus: focus,
            questions: buildQuestions(ctx, mode, o.domaine, count, rng, normalizeProgress(o.progress), o.now || Date.now(), focus),
            index: 0, score: 0, found: 0, resolved: null
        };
        // Le contexte sert à expliquer les réponses ; il ne fait pas partie de l'état qu'on affiche.
        Object.defineProperty(state, 'ctx', { value: ctx, enumerable: false });
        return state;
    }

    function question(state) { return state.questions[state.index] || null; }

    // Répond à la question en cours (`choice` : position de la proposition). Renvoie les événements : « right » ou « wrong » ; rien si
    // la question est déjà résolue ou si la réponse n'existe pas.
    function answer(state, choice) {
        var q = question(state);
        if (!q || state.resolved || !(choice >= 0 && choice < q.options.length)) return [];
        var right = choice === q.answer;
        state.resolved = right ? 'right' : 'wrong';
        if (right) { state.score += POINTS; state.found += 1; }
        return [right ? 'right' : 'wrong'];
    }

    // Passe à la question suivante ; « done » quand il n'y en a plus (ou quand la question en cours n'a pas reçu de réponse : rien ne bouge).
    function next(state) {
        if (!state.resolved) return [];
        state.resolved = null;
        state.index += 1;
        return state.index >= state.questions.length ? ['done'] : ['next'];
    }

    // Ce qui explique la réponse : { type, title, text, critere, piege, ficheTitre, group, intrus } (tout en texte, sans HTML).
    //  - « def »    : title = le terme, text = sa définition complète, avec les termes proches dans `group`.
    //  - « intrus » : title = l'intrus, text = le titre de sa propre fiche ; `group` = les trois termes proches.
    function feedback(state, q) {
        var ctx = state.ctx, f = ctx.ficheById[q.fiche] || {};
        var base = { type: q.type, ficheTitre: f.titre || '', critere: f.critere || '', piege: f.piege || '' };
        if (q.type === 'def') {
            var term = ctx.all.filter(function (t) { return t.id === q.termId; })[0];
            base.title = term.nom;
            base.text = term.definition;
            base.group = (ctx.byFiche[q.fiche] || []).map(function (t) { return t.nom; });
            return base;
        }
        var odd = ctx.all.filter(function (t) { return t.id === q.intrusId; })[0];
        var oddFiche = ctx.ficheById[q.intrusFiche] || {};
        base.title = odd.nom;
        base.text = oddFiche.titre || '';
        base.group = q.options.filter(function (o) { return o.id !== q.intrusId; }).map(function (o) { return o.label; });
        return base;
    }

    return {
        ROUNDS: ROUNDS, CHOICES: CHOICES, POINTS: POINTS, MODES: MODES, MASK: MASK, MASTERED_BOX: MASTERED_BOX,
        normalizeProgress: normalizeProgress, recordResult: recordResult, outcomes: outcomes, summary: summary, isMastered: isMastered, isWeak: isWeak,
        snippet: snippet, nameVariants: nameVariants, baseName: baseName, norm: norm,
        createGame: createGame, question: question, answer: answer, next: next, feedback: feedback
    };
}));
