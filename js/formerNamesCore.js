// =========================================================================
// === HISTORIAXE — NOMS D'HIER, VILLES ET PAYS D'AUJOURD'HUI : LOGIQUE PURE (questions) ===
// =========================================================================
//
// Deux jeux tirés de assets/geo/former-names.json (rédigé à la main : 84 anciens noms de villes, 22 anciens États ; contenu à relire par un enseignant) :
//   - « cities_past » : « Aujourd'hui, comment s'appelle Leningrad ? » (nom d'hier → nom d'aujourd'hui) et « Quel est l'ancien nom d'Istanbul ? » (l'inverse), en QCM ;
//   - « states_past » : « Quel pays s'appelait autrefois Ceylan ? », « Lequel de ces pays faisait partie de l'URSS ? » et « Parmi ces États du passé, lequel recouvrait la Slovaquie ? ».
// Ce module ne touche ni au DOM ni au réseau : il se teste (tests/formerNamesCore.test.js). L'écran est dans js/modes/geogames.js.
//
// UNE SEULE BONNE RÉPONSE. Une ville a parfois plusieurs anciens noms (Byzance, Constantinople : Istanbul) : les fausses réponses ne sont jamais un autre nom de la
// même ville. Les fausses réponses « pays » ne sont jamais un pays issu du même État (la Serbie et le Monténégro sont tous deux issus de la Yougoslavie), et les faux
// « États du passé » ne comprennent jamais le pays demandé (la Serbie est issue de la Yougoslavie ET de Serbie-et-Monténégro : si l'un est la bonne réponse, l'autre n'est
// jamais proposé). Les territoires et les entités contestées ne sont jamais proposés.
// LA DIFFICULTÉ choisit les entrées (facile : les plus connues, niveau 1 ; moyen : niveaux 1 et 2 ; difficile : tous) et, en difficile, des fausses réponses de la même partie du monde.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.FormerNamesCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var OPTIONS = 4;
    var POINTS = 100;
    var MAX_TIER = { easy: 1, medium: 2, hard: 3 };
    var FORMS = ['cities_past', 'states_past'];

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function normalize(text) {
        return String(text == null ? '' : text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function allowed(entry, level) { return (entry.tier || 1) <= (MAX_TIER[level] || MAX_TIER.medium); }

    // `count` éléments parmi `candidates` : au hasard, ou en commençant par ceux de la même partie du monde (`region(x) === wantedRegion`) en difficile.
    function pick(candidates, count, hard, wantedRegion, region, random) {
        var shuffled = shuffle(candidates, random);
        if (!hard) return shuffled.slice(0, count);
        var near = shuffled.filter(function (x) { return region(x) === wantedRegion; });
        var far = shuffled.filter(function (x) { return region(x) !== wantedRegion; });
        return near.concat(far).slice(0, count);
    }

    function option(key, label) { return { key: key, label: label }; }

    // --- Villes -----------------------------------------------------------------------------------------

    // `dir` : 'o2n' (ancien → actuel) ou 'n2o' (actuel → ancien).
    function cityQuestion(entry, all, ctx, dir, hard, random) {
        // Un seul candidat par ville actuelle, et jamais une autre entrée pour la même ville ni le même libellé.
        var label = function (e) { return dir === 'o2n' ? e.new : e.old; };
        var seen = new Set([normalize(entry.new), normalize(label(entry))]);
        var candidates = [];
        shuffle(all, random).forEach(function (e) {
            var keyNew = normalize(e.new), keyLabel = normalize(label(e));
            if (seen.has(keyNew) || seen.has(keyLabel)) return;
            seen.add(keyNew); seen.add(keyLabel);
            candidates.push(e);
        });
        var region = function (e) { return ctx.continent[e.cc] || ''; };
        var others = pick(candidates, OPTIONS - 1, hard, region(entry), region, random);
        if (others.length < OPTIONS - 1) return null;
        var options = shuffle([entry].concat(others), random).map(function (e) { return option(normalize(e.new), label(e)); });
        return {
            ask: dir === 'o2n' ? 'city_o2n' : 'city_n2o', subject: dir === 'o2n' ? entry.old : entry.new, era: dir === 'o2n' ? entry.era : '',
            options: options, answer: normalize(entry.new), note: entry.note, place: ctx.country[entry.cc] || '', old: entry.old, current: entry.new
        };
    }

    // --- États du passé ---------------------------------------------------------------------------------

    function stateForward(state, ctx, hard, random) {
        // État → pays : un pays issu de l'État, trois pays qui n'en sont pas issus.
        var members = state.succ.filter(function (cc) { return ctx.country[cc]; });
        if (!members.length) return null;
        var rightCc = members[Math.floor(random() * members.length)];
        var candidates = ctx.countries.filter(function (c) { return state.succ.indexOf(c.iso2) === -1; });
        var region = function (c) { return c.cont; };
        var rightCountry = ctx.byCc[rightCc];
        var others = pick(candidates, OPTIONS - 1, hard, rightCountry.cont, region, random);
        if (others.length < OPTIONS - 1) return null;
        return {
            ask: state.kind === 'renamed' ? 'state_renamed' : 'state_part', subject: state.n, era: state.era,
            options: shuffle([rightCountry].concat(others), random).map(function (c) { return option(c.iso2, c.n); }),
            answer: rightCc, note: state.note, place: rightCountry.n, old: state.n, current: rightCountry.n
        };
    }

    function stateBack(state, states, ctx, hard, random) {
        // Pays → État : un État qui recouvrait ce pays, trois États qui ne le recouvraient pas.
        var members = state.succ.filter(function (cc) { return ctx.country[cc]; });
        if (!members.length) return null;
        var cc = members[Math.floor(random() * members.length)];
        var candidates = states.filter(function (s) { return s.succ.indexOf(cc) === -1 && normalize(s.n) !== normalize(state.n); });
        var region = function (s) { return s.succ.map(function (c) { return ctx.continent[c]; })[0] || ''; };
        var others = pick(candidates, OPTIONS - 1, hard, ctx.continent[cc], region, random);
        if (others.length < OPTIONS - 1) return null;
        return {
            ask: 'state_which', subject: ctx.country[cc], era: '',
            options: shuffle([state].concat(others), random).map(function (s) { return option(normalize(s.n), s.n); }),
            answer: normalize(state.n), note: state.note, place: ctx.country[cc], old: state.n, current: ctx.country[cc]
        };
    }

    // --- La partie --------------------------------------------------------------------------------------

    // `data` : former-names.json ; `countries` : les fiches de l'Atlas (iso2, n, cont, st). `opts` : { level, count, rng }.
    function generate(form, data, countries, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var hard = o.level === 'hard';
        var usable = (countries || []).filter(function (c) { return !c.st || c.st === 'aucun'; });
        var ctx = { countries: usable, byCc: {}, country: {}, continent: {} };
        usable.forEach(function (c) { ctx.byCc[c.iso2] = c; ctx.country[c.iso2] = c.n; ctx.continent[c.iso2] = c.cont; });
        var out = [];
        var used = new Set();
        if (form === 'cities_past') {
            var cities = (data.cities || []).filter(function (e) { return allowed(e, o.level); });
            var all = data.cities || [];
            shuffle(cities, random).some(function (entry) {
                var key = normalize(entry.new);
                if (used.has(key)) return false;
                var q = cityQuestion(entry, all, ctx, out.length % 2 ? 'n2o' : 'o2n', hard, random);
                if (q) { used.add(key); out.push(q); }
                return out.length >= count;
            });
            return out;
        }
        if (form === 'states_past') {
            var states = (data.states || []).filter(function (s) { return allowed(s, o.level); });
            var everyState = data.states || [];
            shuffle(states, random).some(function (state, i) {
                var back = out.length % 2 === 1;
                var q = back ? stateBack(state, everyState, ctx, hard, random) : stateForward(state, ctx, hard, random);
                if (q) out.push(q);
                return out.length >= count;
            });
            return out;
        }
        return [];
    }

    return { FORMS: FORMS, OPTIONS: OPTIONS, POINTS: POINTS, MAX_TIER: MAX_TIER, normalize: normalize, generate: generate };
});
