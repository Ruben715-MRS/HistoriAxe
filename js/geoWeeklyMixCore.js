// =========================================================================
// === HISTORIAXE — DÉFI HEBDOMADAIRE : 15 QUESTIONS D'HISTOIRE, 15 DE GÉOGRAPHIE ===
// =========================================================================
// Les trente questions de la semaine, les mêmes pour tous (dans une même langue) :
//   - 15 d'histoire, tirées des événements de la base, dans cinq des modes de jeu qui se jouent par choix multiple :
//     Quiz (événement → année, année → événement), Avant / Après, Blitz (vrai ou faux), L'intrus. Trois questions de chaque.
//     Il n'y a plus de frise. Les modes qui demandent une saisie ou un geste (Fil du temps, Écart, Curseur, Remise en ordre)
//     ne sont pas repris : le défi se joue dans l'écran du Quiz des pays, qui ne sait présenter que des choix.
//   - 15 de géographie : 10 du Quiz des pays, 3 des Villes du monde (capitales), 2 de relief (voir js/geoDailyMixCore.js).
// Le tirage ne dépend que du générateur `rng` (graine = la semaine ISO), donc de l'ordre des appels : ne pas le réordonner sans y
// penser. Ce module ne touche ni au DOM ni au réseau : il se teste (tests/geoWeeklyMixCore.test.js).
//
// Les questions d'histoire portent leur énoncé et leurs réponses déjà rédigés (`deps.text`, `deps.formatYear`) :
//   { kind: 'hist', ask: 'hist', format, text, target, right, clues: [], options: [{ id, value }] }
// Elles ne suivent pas la maîtrise d'un pays (hors GeoQuizSessionCore.TRACKED_KINDS).

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory(require('./geoQuizSessionCore.js'), require('./geoDailyMixCore.js'), require('./gameModes.js'));
    } else {
        root.GeoWeeklyMixCore = factory(root.GeoQuizSessionCore, root.GeoDailyMixCore, root.GameModes);
    }
})(typeof self !== 'undefined' ? self : this, function (Session, DailyMix, GameModes) {
    'use strict';

    var TOTAL = 30;
    var HISTORY = 15;
    var GEO_COUNTRIES = 10;
    var GEO_CITIES = 3;
    var GEO_RELIEF = 2;
    var PER_FORMAT = 3;
    var FORMATS = ['ey', 'ye', 'avap', 'blitz', 'intrus'];

    function shuffle(list, rng) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    function make(format, text, right, options) {
        return { kind: 'hist', ask: 'hist', format: format, text: text, target: right, right: right, clues: [], options: options };
    }

    // Trois autres événements à date différente de celle de `evt` et distincte entre elles : les mauvaises réponses d'un Quiz.
    function distractors(evt, pool, rng) {
        var dates = new Set([evt.date]);
        var out = [];
        shuffle(pool, rng).forEach(function (e) {
            if (out.length < 3 && !dates.has(e.date)) { dates.add(e.date); out.push(e); }
        });
        return out.length === 3 ? out : null;
    }

    function quizQuestion(format, evt, pool, rng, deps) {
        var others = distractors(evt, pool, rng);
        if (!others) return null;
        var all = shuffle([evt].concat(others), rng);
        if (format === 'ey') {
            return make('ey', deps.text('geoquiz.h_ey', { title: evt.titre }), evt.id,
                all.map(function (e) { return { id: e.id, value: deps.formatYear(e.date) }; }));
        }
        return make('ye', deps.text('geoquiz.h_ye', { year: deps.formatYear(evt.date) }), evt.id,
            all.map(function (e) { return { id: e.id, value: e.titre }; }));
    }

    function avapQuestion(evt, pool, rng, deps) {
        var others = pool.filter(function (e) { return e.id !== evt.id && e.date !== evt.date; });
        if (!others.length) return null;
        var opponent = shuffle(others, rng)[0];
        var older = evt.date < opponent.date ? evt : opponent;
        return make('avap', deps.text('geoquiz.h_avap'), older.id,
            shuffle([evt, opponent], rng).map(function (e) { return { id: e.id, value: e.titre }; }));
    }

    function blitzQuestion(q, deps) {
        var yes = deps.text('geoquiz.h_true');
        var no = deps.text('geoquiz.h_false');
        return make('blitz', deps.text('geoquiz.h_blitz', { a: q.left.titre, b: q.right.titre }), q.answer ? 'true' : 'false',
            [{ id: 'true', value: yes }, { id: 'false', value: no }]);
    }

    function intrusQuestion(q, deps) {
        var text = q.kind === 'axe' ? deps.text('geoquiz.h_intrus_axe', { axis: q.axis }) : deps.text('geoquiz.h_intrus_periode');
        return make('intrus', text, q.intruderId, q.options.map(function (e) { return { id: e.id, value: e.titre }; }));
    }

    // Les 15 questions d'histoire (moins si la base est trop petite). `events` : [{ id, titre, date, axe }].
    function historyQuestions(events, rng, deps) {
        var pool = (events || []).filter(function (e) { return e && typeof e.date === 'number' && e.titre; });
        if (pool.length < 12) return [];
        var out = [];
        var targets = shuffle(pool, rng);
        var next = function () { return targets.shift(); };
        var add = function (q) { if (q) out.push(q); };
        for (var i = 0; i < PER_FORMAT; i++) add(quizQuestion('ey', next(), pool, rng, deps));
        for (var j = 0; j < PER_FORMAT; j++) add(quizQuestion('ye', next(), pool, rng, deps));
        for (var k = 0; k < PER_FORMAT; k++) add(avapQuestion(next(), pool, rng, deps));
        GameModes.buildBlitzQuestions(pool, { rng: rng, count: PER_FORMAT }).forEach(function (q) { out.push(blitzQuestion(q, deps)); });
        GameModes.buildIntrusQuestions(pool, { rng: rng, count: PER_FORMAT }).forEach(function (q) { out.push(intrusQuestion(q, deps)); });
        // Un format qui n'a pas pu fournir ses questions est comblé par des questions « événement → année ».
        while (out.length < HISTORY && targets.length) add(quizQuestion('ey', next(), pool, rng, deps));
        return out.slice(0, HISTORY);
    }

    // Les trente questions de la semaine. `deps` : { facts, cities, physical: { items, facts }, kinds, events, text, formatYear }.
    // Si une source manque (hors ligne, base trop petite), des questions de pays comblent : la partie reste jouable, mais n'est plus
    // identique à celle des autres joueurs.
    function generateWeekly(deps, rng) {
        var history = historyQuestions(deps.events, rng, deps);
        var cityQs = DailyMix.cityQuestions(deps.cities, deps.facts, GEO_CITIES, rng);
        var reliefQs = DailyMix.reliefQuestions(deps.physical && deps.physical.items, deps.physical && deps.physical.facts, GEO_RELIEF, rng);
        var opts = { rng: rng, count: TOTAL - history.length - cityQs.length - reliefQs.length };
        if (deps.kinds) opts.kinds = deps.kinds;
        var countryQs = Session.generateGame(deps.facts, 'weekly', Session.DAILY_PREFS, opts).questions;
        return shuffle(history.concat(countryQs, cityQs, reliefQs), rng);
    }

    return {
        TOTAL: TOTAL, HISTORY: HISTORY, GEO_COUNTRIES: GEO_COUNTRIES, GEO_CITIES: GEO_CITIES, GEO_RELIEF: GEO_RELIEF, FORMATS: FORMATS,
        historyQuestions: historyQuestions, generateWeekly: generateWeekly
    };
});
