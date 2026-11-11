// =========================================================================
// === HISTORIAXE — QUIZ GÉOGRAPHIQUE DU JOUR : LE PANACHÉ PAYS / VILLES / RELIEF ===
// =========================================================================
// Les dix questions du jour, les mêmes pour tous : 7 du Quiz des pays, 2 des Villes du monde (la capitale d'un pays) et
// 1 du relief (dans quel pays se trouve ce fleuve, ce mont, ce lac…). Le tirage dépend du seul générateur `rng` (graine = la date),
// donc du seul ordre des appels : ne pas le réordonner sans y penser, tous les joueurs doivent obtenir les mêmes questions.
// Ce module ne touche ni au DOM ni au réseau : il se teste (tests/geoDailyMixCore.test.js). L'écran est dans js/modes/geoquiz.js.
//
// Deux nouvelles formes de question, à choix multiple comme « qcm » (voir geoQuizRenderCard) :
//   - « city »   : { kind: 'city', ask: 'city', target, right, country, options: [{ id, value }], clues: [] }
//   - « relief » : { kind: 'relief', ask: 'relief', target, right, name, reliefKind, options: [{ id, value }], clues: [] }
// Elles ne suivent pas la maîtrise d'un pays (hors GeoQuizSessionCore.TRACKED_KINDS : leur cible n'est pas un pays).

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory(require('./geoQuizSessionCore.js'), require('./cityGameCore.js'));
    } else {
        root.GeoDailyMixCore = factory(root.GeoQuizSessionCore, root.CityGameCore);
    }
})(typeof self !== 'undefined' ? self : this, function (Session, CityGameCore) {
    'use strict';

    var TOTAL = 10;
    var CITIES = 2;
    var RELIEF = 1;
    var COUNTRIES = TOTAL - CITIES - RELIEF;   // 7
    var OPTIONS = 4;
    var MAX_TIER = 2;   // les reliefs très connus et connus : le jeu de relief complet compte aussi des cibles difficiles

    function shuffle(list, rng) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(rng() * (i + 1));
            var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }

    // Un relief n'est posé que s'il a UN pays (une fiche « Pays » sans virgule, « et » ni parenthèse) : la réponse est un seul nom.
    function singleCountry(fact) {
        var c = fact && fact.cty;
        return typeof c === 'string' && c && !/[,(]| et /.test(c) ? c : null;
    }

    // `count` questions de relief : « Dans quel pays se trouve X ? », quatre pays différents.
    function reliefQuestions(items, facts, count, rng) {
        var cands = (items || []).filter(function (it) { return it.t <= MAX_TIER && singleCountry(facts && facts[it.id]); });
        var out = [];
        var used = new Set();
        shuffle(cands, rng).forEach(function (it) {
            if (out.length >= count) return;
            var answer = singleCountry(facts[it.id]);
            var others = [];
            var seen = new Set([answer]);
            shuffle(cands, rng).forEach(function (o) {
                var v = singleCountry(facts[o.id]);
                if (others.length < OPTIONS - 1 && o.id !== it.id && !seen.has(v)) { seen.add(v); others.push({ id: o.id, value: v }); }
            });
            if (others.length < OPTIONS - 1 || used.has(answer)) return;
            used.add(answer);
            out.push({
                kind: 'relief', ask: 'relief', target: it.id, right: it.id, name: it.n, reliefKind: it.s, clues: [],
                options: shuffle([{ id: it.id, value: answer }].concat(others), rng)
            });
        });
        return out;
    }

    // `count` questions « capitale de ce pays », tirées par le jeu des Villes du monde.
    function cityQuestions(cities, facts, count, rng) {
        if (!cities || !cities.length) return [];
        return CityGameCore.generateCityGame(cities, facts, 'capital', { count: count, rng: rng }).map(function (q) {
            return { kind: 'city', ask: 'city', target: q.target, right: q.target, country: q.country, clues: [], options: q.options };
        });
    }

    // Les dix questions du jour. `deps` : { facts, cities, physical: { items, facts }, kinds } ; `rng` : le générateur de la date.
    // Si les villes ou le relief manquent (hors ligne), les pays comblent : la partie reste jouable, les questions seulement
    // différentes de celles des autres joueurs.
    function generateDaily(deps, rng) {
        var cityQs = cityQuestions(deps.cities, deps.facts, CITIES, rng);
        var reliefQs = reliefQuestions(deps.physical && deps.physical.items, deps.physical && deps.physical.facts, RELIEF, rng);
        var wanted = TOTAL - cityQs.length - reliefQs.length;
        var opts = { rng: rng, count: wanted };
        if (deps.kinds) opts.kinds = deps.kinds;
        var countryQs = Session.generateGame(deps.facts, 'daily', Session.DAILY_PREFS, opts).questions;
        return shuffle(countryQs.concat(cityQs, reliefQs), rng);
    }

    return {
        TOTAL: TOTAL, COUNTRIES: COUNTRIES, CITIES: CITIES, RELIEF: RELIEF,
        singleCountry: singleCountry, reliefQuestions: reliefQuestions, cityQuestions: cityQuestions, generateDaily: generateDaily
    };
});
