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
// Après chaque réponse, `feedback` donne ce qui explique la bonne réponse : le titre de la fiche, son critère décisif et son piège.
//
// Les questions à réponse certaine : deux propositions qui portent le même nom (hors parenthèse) ne sont jamais proposées ensemble, et
// un terme dont la définition, une fois le terme caché, ne dit presque plus rien n'est jamais interrogé.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.DictionnaireGameCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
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
    function prepare(data) {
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
    function buildQuestions(ctx, mode, domaine, count, rng) {
        var defPool = shuffled(ctx.termes.filter(function (t) { return inDomaine(ctx, domaine, t.fiche); }), rng);
        var ficheIds = Object.keys(ctx.byFiche).filter(function (id) {
            return (ctx.byFiche[id] || []).length >= GROUP && inDomaine(ctx, domaine, Number(id));
        });
        var ficheQueue = shuffled(ficheIds, rng).map(function (id) { return ctx.ficheById[Number(id)]; }).filter(Boolean);
        var questions = [];
        var wantIntrus = mode === 'intrus';
        while (questions.length < count) {
            var q = null;
            var kinds = mode === 'mix' ? (questions.length % 2 ? ['intrus', 'def'] : ['def', 'intrus']) : [wantIntrus ? 'intrus' : 'def'];
            for (var k = 0; k < kinds.length && !q; k++) {
                if (kinds[k] === 'def') {
                    while (defPool.length && !q) q = buildDef(ctx, defPool.pop(), rng);
                } else {
                    while (ficheQueue.length && !q) q = buildIntrus(ctx, ficheQueue.pop(), rng);
                }
            }
            if (!q) break;
            questions.push(q);
        }
        return questions;
    }

    // --- La partie -----------------------------------------------------------------------------------------------------------
    // options : { data (le contenu de termes.json), mode, domaine, count, rng }.
    function createGame(options) {
        var o = options || {};
        var rng = typeof o.rng === 'function' ? o.rng : Math.random;
        var mode = MODES.indexOf(o.mode) >= 0 ? o.mode : 'mix';
        var ctx = prepare(o.data || {});
        var count = o.count > 0 ? Math.floor(o.count) : ROUNDS;
        var state = {
            mode: mode, domaine: o.domaine == null ? 'all' : o.domaine,
            questions: buildQuestions(ctx, mode, o.domaine, count, rng),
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
        ROUNDS: ROUNDS, CHOICES: CHOICES, POINTS: POINTS, MODES: MODES, MASK: MASK,
        snippet: snippet, nameVariants: nameVariants, baseName: baseName, norm: norm,
        createGame: createGame, question: question, answer: answer, next: next, feedback: feedback
    };
}));
