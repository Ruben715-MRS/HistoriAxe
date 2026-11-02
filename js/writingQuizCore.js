// =========================================================================
// === LE QUIZ DES ÉCRITURES — RÈGLES (Salle de jeux, jeux géographiques) ===
// =========================================================================
// Pur, sans DOM : testé dans tests/writingQuizCore.test.js. L'écran est dans js/modes/writingquiz.js ; les données sont celles de l'Atlas des
// écritures (assets/geo/writing.json, js/writingCore.js). Trois formes, des parties de dix questions :
//   - « name » : un texte dans une écriture → quel est son nom ? (quatre réponses : de préférence du même type, pour que le choix soit un vrai choix) ;
//   - « map » : le nom d'une écriture, ou un extrait de texte → toucher son berceau sur une carte muette (points selon la distance, comme
//     « Touchez la ville sur la carte ») ;
//   - « order » : quatre écritures à classer de la plus ancienne à la plus récente (au moins MIN_GAP ans entre deux voisines : les dates des
//     origines sont approximatives, un classement ne doit pas dépendre d'un siècle près).
// Les barèmes sont ceux des Villes du monde (js/cityGameCore.js) : 100 points par QCM, 25 par écriture bien placée, bonus de vitesse au chrono.
// L'alphabet latin n'est jamais demandé par son texte : l'exemple est en vietnamien, qui n'a rien de « latin » à l'œil d'un joueur.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./writingCore.js'));
    else root.WritingQuizCore = factory(root.WritingCore);
}(typeof self !== 'undefined' ? self : this, function (WritingCore) {
    'use strict';

    var FORMS = ['name', 'map', 'order'];
    var SCOPES = ['all', 'active', 'historic'];
    var OPTIONS = 4;
    var ORDER_SIZE = 4;
    var MIN_GAP = 250;       // ans entre deux écritures voisines d'un classement
    var COUNT = 10;
    var NO_TEXT_QUESTION = { latin: true };

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // Les écritures d'une partie : toutes, les actuelles, ou les historiques.
    function pool(scripts, scope) {
        return scripts.filter(function (s) {
            return scope === 'active' ? s.status === 'Actif' : scope === 'historic' ? s.status === 'Historique' : true;
        });
    }

    // Les écritures dont on peut montrer le texte comme question.
    function textual(list) {
        return list.filter(function (s) { return s.text && !NO_TEXT_QUESTION[s.id]; });
    }

    // Quatre réponses : la bonne, et trois autres du même type d'abord (un abjad parmi des abjads), puis, s'il en manque, d'autres types.
    // Dans une petite partie (les historiques) on prend toutes les écritures du pool avant de sortir de lui.
    function nameQuestion(target, list, all, random) {
        var rest = shuffle(list.filter(function (s) { return s.id !== target.id; }), random);
        var same = rest.filter(function (s) { return s.type === target.type; });
        var other = rest.filter(function (s) { return s.type !== target.type; });
        var picks = same.concat(other).slice(0, OPTIONS - 1);
        if (picks.length < OPTIONS - 1) {
            // un pool trop petit (moins de quatre écritures) : on complète avec le reste du monde
            var extra = shuffle(all.filter(function (s) { return s.id !== target.id && picks.indexOf(s) === -1; }), random);
            picks = picks.concat(extra).slice(0, OPTIONS - 1);
        }
        var options = shuffle([target].concat(picks), random).map(function (s) { return { id: s.id, value: s.name }; });
        return { form: 'name', ask: 'name', target: target.id, sample: pickSample(target, random), options: options };
    }

    // Un exemple au hasard parmi les langues de l'écriture (le russe ou l'ukrainien pour le cyrillique) : `sample` est son rang dans `samples`.
    function pickSample(script, random) {
        var n = (script.samples || []).length;
        return n > 1 ? Math.floor(random() * n) : 0;
    }

    function mapQuestion(target, random) {
        var byText = !NO_TEXT_QUESTION[target.id] && target.text && random() < 0.5;
        return { form: 'map', ask: byText ? 'text' : 'name', target: target.id, sample: pickSample(target, random) };
    }

    // Quatre écritures dont les dates d'apparition sont séparées d'au moins MIN_GAP ans ; `ids` : de la plus ancienne à la plus récente ;
    // `options` : mélangées (jamais déjà dans le bon ordre).
    function orderQuestion(list, random) {
        for (var tries = 0; tries < 400; tries++) {
            var picks = shuffle(list, random).slice(0, ORDER_SIZE);
            if (picks.length < ORDER_SIZE) return null;
            var sorted = picks.slice().sort(function (a, b) { return a.from - b.from; });
            var spaced = sorted.every(function (s, i) { return i === 0 || s.from - sorted[i - 1].from >= MIN_GAP; });
            if (!spaced) continue;
            var ids = sorted.map(function (s) { return s.id; });
            var options = picks.map(function (s) { return { id: s.id, value: s.name }; });
            if (options.every(function (o, i) { return o.id === ids[i]; })) options.reverse();
            return { form: 'order', ask: 'order', ids: ids, options: options };
        }
        return null;
    }

    // Une partie : `count` questions de la forme demandée, sans écriture répétée pour « name » et « map ».
    // Renvoie [] si les écritures ne suffisent pas.
    function generate(scripts, form, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || COUNT;
        var list = pool(scripts, o.scope || 'all');
        var questions = [];
        if (form === 'order') {
            var seen = {};
            for (var tries = 0; questions.length < count && tries < count * 40; tries++) {
                var q = orderQuestion(list, random);
                if (!q) break;
                var key = q.ids.join('|');
                if (seen[key]) continue;
                seen[key] = true;
                questions.push(q);
            }
            return questions;
        }
        var targets = shuffle(form === 'name' ? textual(list) : list, random).slice(0, count);
        if (form === 'name' && list.length < OPTIONS && scripts.length < OPTIONS) return [];
        return targets.map(function (s) { return form === 'name' ? nameQuestion(s, list, scripts, random) : mapQuestion(s, random); });
    }

    // Une question est-elle bien formée ? (pour les tests, et pour rejeter une partie douteuse)
    function isValid(q, scripts) {
        var byId = {};
        scripts.forEach(function (s) { byId[s.id] = s; });
        if (FORMS.indexOf(q.form) === -1) return false;
        if (q.form === 'order') {
            if (!q.ids || q.ids.length !== ORDER_SIZE || !q.options || q.options.length !== ORDER_SIZE) return false;
            if (!q.ids.every(function (id) { return byId[id] && q.options.some(function (op) { return op.id === id; }); })) return false;
            for (var i = 1; i < q.ids.length; i++) if (byId[q.ids[i]].from - byId[q.ids[i - 1]].from < MIN_GAP) return false;
            return true;
        }
        if (!byId[q.target]) return false;
        var count = (byId[q.target].samples || [0]).length;
        if (q.sample !== undefined && !(q.sample >= 0 && q.sample < count)) return false;
        if (q.form === 'map') return q.ask === 'name' || (q.ask === 'text' && !NO_TEXT_QUESTION[q.target]);
        var ids = q.options.map(function (op) { return op.id; });
        return q.options.length === OPTIONS && new Set(ids).size === OPTIONS && ids.indexOf(q.target) !== -1
            && new Set(q.options.map(function (op) { return op.value; })).size === OPTIONS;
    }

    return {
        FORMS: FORMS, SCOPES: SCOPES, OPTIONS: OPTIONS, ORDER_SIZE: ORDER_SIZE, MIN_GAP: MIN_GAP, COUNT: COUNT,
        pool: pool, textual: textual, nameQuestion: nameQuestion, mapQuestion: mapQuestion, orderQuestion: orderQuestion, generate: generate, isValid: isValid
    };
}));
