// =========================================================================
// === HISTORIAXE — DISTANCE À L'ESTIME : LOGIQUE PURE (questions, curseur, points) ===
// =========================================================================
//
// Deux jeux sur les villes de assets/geo/cities.json (Wikidata, CC0) :
//   - « km » : combien de kilomètres à vol d'oiseau entre deux villes ? On répond avec un curseur ;
//   - « closest » : de ces trois villes, laquelle est la plus proche de la ville de référence ? Les trois villes sont de pays différents.
// La distance est orthodromique (sur la sphère), en kilomètres. Ce module ne touche ni au DOM ni au réseau : il se teste
// (tests/distanceGameCore.test.js). L'écran est dans js/modes/geogames.js.
//
// LE CURSEUR. Un curseur linéaire de 0 à 20 000 km rendrait 300 km illisibles : la position (0 à 1) devient des kilomètres au carré, donc
// fine pour les courtes distances (Paris–Londres) et large pour les longues (Paris–Sydney). Les kilomètres sont arrondis (10 km, 50 km, 100 km
// selon la distance) : personne n'estime 8 412 km.
// LES POINTS. 100 × exp(−écart / (30 % de la distance + 150 km)) : l'erreur se juge en proportion (se tromper de 500 km sur 5 000 km est
// moins grave que sur 800 km), avec une tolérance minimale de 150 km. 74 points pour 10 % d'erreur, 37 pour 40 %.
// LES COUPLES. Deux villes de pays différents, entre MIN_KM et MAX_KM, et une ville ne sert qu'une fois par partie. « Facile » : capitales et
// villes d'au moins 2 millions d'habitants ; « moyen » : capitales et villes d'au moins un million ; « difficile » : toutes les villes du jeu.
// « Closest » exige un écart net (CLOSEST_RATIO et CLOSEST_GAP_KM) entre la plus proche et la deuxième : sinon la question se joue à quelques
// kilomètres près, que les coordonnées de centre-ville ne tranchent pas.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.DistanceGameCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var MAX_KM = 20000;
    var MIN_KM = 500;
    var MAX_PAIR_KM = 19000;
    var POINTS = 100;
    var CLOSEST_OPTIONS = 3;
    var CLOSEST_RATIO = 1.35;
    var CLOSEST_GAP_KM = 400;
    var CLOSEST_MIN_KM = 300;
    var ATTEMPTS = 400;
    var MIN_POP = { easy: 2000000, medium: 1000000, hard: 0 };
    var FORMS = ['km', 'closest'];

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // Distance orthodromique en kilomètres entre deux points [lon, lat].
    function distanceKm(a, b) {
        var rad = Math.PI / 180;
        var dLat = (b[1] - a[1]) * rad;
        var dLon = (b[0] - a[0]) * rad;
        var h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
            + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    function between(a, b) { return distanceKm([a.lon, a.lat], [b.lon, b.lat]); }

    // --- Le curseur ---------------------------------------------------------------------------------

    function roundKm(km) {
        var step = km < 2000 ? 10 : km < 6000 ? 50 : 100;
        return Math.round(km / step) * step;
    }

    function positionToKm(position) {
        var p = Math.min(Math.max(Number(position) || 0, 0), 1);
        return roundKm(MAX_KM * p * p);
    }

    function kmToPosition(km) {
        return Math.sqrt(Math.min(Math.max(Number(km) || 0, 0), MAX_KM) / MAX_KM);
    }

    // 8412 → « 8 400 km » (espace insécable) ; 12 → « 12 km ».
    function formatKm(km) {
        var n = Math.round(Number(km) || 0);
        return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' km';
    }

    // --- Les points ---------------------------------------------------------------------------------

    function points(guessKm, truthKm) {
        var error = Math.abs(guessKm - truthKm);
        return Math.round(POINTS * Math.exp(-error / (0.3 * truthKm + 150)));
    }

    // La mention d'une réponse : « exact » (au moins 90 points), « proche » (au moins 60), « loin ».
    function verdict(score) {
        return score >= 90 ? 'exact' : score >= 60 ? 'close' : 'far';
    }

    // --- Les villes du jeu --------------------------------------------------------------------------

    function eligibleCities(cities, difficulty) {
        var min = MIN_POP[difficulty] == null ? MIN_POP.medium : MIN_POP[difficulty];
        return cities.filter(function (c) {
            return typeof c.lat === 'number' && typeof c.lon === 'number' && c.cc && (c.cap || (c.pop || 0) >= min);
        });
    }

    // « km » : { ask: 'km', a, b, km } (identifiants de villes). Pas de ville répétée dans la partie.
    function kmQuestions(cities, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var pool = eligibleCities(cities, o.difficulty);
        var used = new Set();
        var out = [];
        for (var attempt = 0; attempt < ATTEMPTS && out.length < count && pool.length > 1; attempt++) {
            var a = pool[Math.floor(random() * pool.length)];
            var b = pool[Math.floor(random() * pool.length)];
            if (a.id === b.id || a.cc === b.cc || used.has(a.id) || used.has(b.id)) continue;
            var km = between(a, b);
            if (km < MIN_KM || km > MAX_PAIR_KM) continue;
            used.add(a.id); used.add(b.id);
            out.push({ ask: 'km', a: a.id, b: b.id, km: Math.round(km) });
        }
        return out;
    }

    // « closest » : { ask: 'closest', ref, options: [ids], answer, kms: { id: km } }.
    function closestQuestions(cities, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var pool = eligibleCities(cities, o.difficulty);
        var used = new Set();
        var out = [];
        for (var attempt = 0; attempt < ATTEMPTS * 4 && out.length < count && pool.length > CLOSEST_OPTIONS; attempt++) {
            var ref = pool[Math.floor(random() * pool.length)];
            if (used.has(ref.id)) continue;
            var picks = [];
            var countries = new Set([ref.cc]);
            var guard = 0;
            while (picks.length < CLOSEST_OPTIONS && guard++ < 40) {
                var c = pool[Math.floor(random() * pool.length)];
                if (countries.has(c.cc) || used.has(c.id)) continue;
                countries.add(c.cc);
                picks.push(c);
            }
            if (picks.length < CLOSEST_OPTIONS) continue;
            var ranked = picks.map(function (c) { return { city: c, km: between(ref, c) }; }).sort(function (x, y) { return x.km - y.km; });
            if (ranked[0].km < CLOSEST_MIN_KM) continue;
            if (ranked[1].km / ranked[0].km < CLOSEST_RATIO || ranked[1].km - ranked[0].km < CLOSEST_GAP_KM) continue;
            used.add(ref.id);
            picks.forEach(function (c) { used.add(c.id); });
            var kms = {};
            ranked.forEach(function (r) { kms[r.city.id] = Math.round(r.km); });
            out.push({ ask: 'closest', ref: ref.id, options: shuffle(picks, random).map(function (c) { return c.id; }), answer: ranked[0].city.id, kms: kms });
        }
        return out;
    }

    function generate(form, cities, opts) {
        return form === 'closest' ? closestQuestions(cities, opts) : kmQuestions(cities, opts);
    }

    return {
        FORMS: FORMS, MAX_KM: MAX_KM, MIN_KM: MIN_KM, POINTS: POINTS, CLOSEST_OPTIONS: CLOSEST_OPTIONS,
        distanceKm: distanceKm, between: between, roundKm: roundKm, positionToKm: positionToKm, kmToPosition: kmToPosition, formatKm: formatKm,
        points: points, verdict: verdict, eligibleCities: eligibleCities, kmQuestions: kmQuestions, closestQuestions: closestQuestions, generate: generate
    };
});
