// =========================================================================
// === HISTORIAXE — FUSEAUX HORAIRES : LOGIQUE PURE (décalages, questions, fausses réponses) ===
// =========================================================================
//
// Trois jeux sur les villes de assets/geo/cities.json (Wikidata, CC0) et leurs fuseaux (assets/geo/city-timezones.json : un fuseau IANA par ville et deux décalages, au
// 15 janvier et au 15 juillet, produits par scripts/geo/32_build_timezones.py) :
//   - « tz_time » : « Il est 12:00 à Paris. Quelle heure est-il à Tokyo ? » (QCM de quatre heures, avec « le lendemain » ou « la veille » quand on passe minuit) ;
//   - « tz_gap » : « Quel est le décalage horaire entre ces deux villes ? » (QCM : +8 h, −5 h 30…) ;
//   - « tz_same » : « Laquelle de ces villes a la même heure que Paris ? » (QCM de quatre villes, de pays différents).
// Ce module ne touche ni au DOM ni au réseau : il se teste (tests/timezoneGameCore.test.js). L'écran est dans js/modes/geogames.js.
//
// LA SAISON. Une question porte sur le 15 janvier (« jan ») ou le 15 juillet (« jul ») : l'heure d'été change le décalage de beaucoup de villes (Paris : +1 h puis +2 h ;
// Sydney : +11 h puis +10 h) et deux villes peuvent avoir le même décalage en janvier et plus en juillet. La difficulté fixe la saison : « facile » et « moyen » en janvier,
// « difficile » tire janvier ou juillet. Les règles horaires changent (un pays abandonne l'heure d'été) : les décalages sont ceux de l'année de référence du fichier.
// LES VILLES. Facile : les capitales et les villes d'au moins 2 millions d'habitants, à décalage d'un nombre entier d'heures aux deux saisons ; moyen : capitales et villes d'au
// moins un million, tous décalages (l'Inde est à +5 h 30, le Népal à +5 h 45) ; difficile : toutes les villes. En facile, la ville de départ est toujours la ville d'accueil (Paris),
// en moyen une fois sur deux, en difficile jamais exprès. L'heure de départ : pile en facile, à la demi-heure en moyen, au quart d'heure en difficile.
// LES FAUSSES RÉPONSES sont les erreurs qu'on fait vraiment : une heure de trop ou de moins (l'heure d'été oubliée), le sens du décalage inversé, la demi-heure d'une ville
// en +5 h 30. « Même heure » : les mauvaises villes ont un décalage différent (d'une heure environ en difficile : on s'y trompe) et aucune n'est du même pays que la bonne.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.TimezoneGameCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var FORMS = ['tz_time', 'tz_gap', 'tz_same'];
    var OPTIONS = 4;
    var POINTS = 100;
    var ATTEMPTS = 400;
    var MINUS = '−';

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    // --- Les décalages ------------------------------------------------------------------------------

    // Les villes qui ont un fuseau : { id, n, cc, pop, cap, tz, jan, jul } (décalages en minutes par rapport à UTC).
    function makeCities(cities, tzDoc) {
        var out = [];
        cities.forEach(function (c) {
            var idx = tzDoc.cities[c.id];
            if (idx === undefined) return;
            var z = tzDoc.zones[idx];
            out.push({ id: c.id, n: c.n, cc: c.cc, pop: c.pop || 0, cap: !!c.cap, tz: z[0], jan: z[1], jul: z[2] });
        });
        return out;
    }

    function offsetOf(city, season) { return season === 'jul' ? city.jul : city.jan; }

    // Le décalage de `to` par rapport à `from`, en minutes : à ajouter à l'heure de `from`.
    function gapOf(from, to, season) { return offsetOf(to, season) - offsetOf(from, season); }

    // 330 → « +5 h 30 » ; −300 → « −5 h » ; 0 → « 0 h ».
    function formatGap(minutes) {
        if (!minutes) return '0 h';
        var sign = minutes < 0 ? MINUS : '+';
        var abs = Math.abs(minutes);
        return sign + Math.floor(abs / 60) + ' h' + (abs % 60 ? ' ' + pad(abs % 60) : '');
    }

    // 345 → « UTC+5:45 » ; 0 → « UTC ».
    function formatUtc(minutes) {
        if (!minutes) return 'UTC';
        var abs = Math.abs(minutes);
        return 'UTC' + (minutes < 0 ? MINUS : '+') + Math.floor(abs / 60) + (abs % 60 ? ':' + pad(abs % 60) : '');
    }

    // Une heure exprimée en minutes depuis minuit du jour de départ : { label: « 08:30 », day: −1 (la veille), 0, 1 (le lendemain) }.
    function clock(totalMinutes) {
        var day = Math.floor(totalMinutes / 1440);
        var within = ((totalMinutes % 1440) + 1440) % 1440;
        return { label: pad(Math.floor(within / 60)) + ':' + pad(within % 60), day: day };
    }

    // La ville observe-t-elle un changement d'heure entre janvier et juillet ?
    function hasDst(city) { return city.jan !== city.jul; }

    // --- Le tirage ----------------------------------------------------------------------------------

    function wholeHours(city) { return city.jan % 60 === 0 && city.jul % 60 === 0; }

    function eligible(cities, level) {
        if (level === 'easy') return cities.filter(function (c) { return (c.cap || c.pop >= 2000000) && wholeHours(c); });
        if (level === 'medium') return cities.filter(function (c) { return c.cap || c.pop >= 1000000; });
        return cities;
    }

    function seasonFor(level, random) { return level === 'hard' && random() < 0.5 ? 'jul' : 'jan'; }

    // Le départ (heure d'accueil en facile) et l'arrivée, à décalage non nul, de pays différents.
    function pickPair(pool, home, level, random, used, wantSame) {
        for (var i = 0; i < ATTEMPTS; i++) {
            var from = home && (level === 'easy' || (level === 'medium' && random() < 0.5)) ? home : pool[Math.floor(random() * pool.length)];
            var to = pool[Math.floor(random() * pool.length)];
            if (from.id === to.id || from.cc === to.cc || used.has(to.id)) continue;
            return { from: from, to: to };
        }
        return null;
    }

    function startMinutes(level, random) {
        var hour = 6 + Math.floor(random() * 17);            // de 6 h à 22 h
        var step = level === 'easy' ? [0] : level === 'medium' ? [0, 30] : [0, 15, 30, 45];
        return hour * 60 + step[Math.floor(random() * step.length)];
    }

    // `count` valeurs distinctes de `wanted` (la bonne en premier) parmi les candidates, dans l'ordre de plausibilité, complétées au besoin par des pas réguliers.
    function distinct(answerKey, candidates, keyOf, count) {
        var seen = new Set([answerKey]);
        var out = [];
        candidates.forEach(function (c) {
            var k = keyOf(c);
            if (!seen.has(k) && out.length < count) { seen.add(k); out.push(c); }
        });
        return out;
    }

    function timeQuestion(pair, level, season, random) {
        var gap = gapOf(pair.from, pair.to, season);
        if (!gap) return null;
        var start = startMinutes(level, random);
        var answer = start + gap;
        var half = gap % 60 !== 0 || level === 'hard';
        // Les erreurs fréquentes : une heure de trop ou de moins (heure d'été oubliée), le sens du décalage inversé, la demi-heure oubliée.
        var raw = [answer + 60, answer - 60, start - gap, half ? answer + 30 : answer + 120, half ? answer - 30 : answer - 120, answer + 120, answer - 120, answer + 180];
        var key = function (m) { var c = clock(m); return c.label + '|' + c.day; };
        var wrong = distinct(key(answer), raw, key, OPTIONS - 1);
        if (wrong.length < OPTIONS - 1) return null;
        var options = shuffle([answer].concat(wrong), random).map(function (m) { var c = clock(m); return { key: key(m), label: c.label, day: c.day }; });
        return {
            ask: 'tz_time', from: pair.from.id, to: pair.to.id, season: season, clock: clock(start).label, gap: gap, options: options, answer: key(answer)
        };
    }

    function gapQuestion(pair, season, random) {
        var gap = gapOf(pair.from, pair.to, season);
        // Comme pour les mauvaises réponses : pas de décalage nul, ni de plus de 14 h (San Diego → Jining en été : 15 h).
        if (!gap || Math.abs(gap) > 14 * 60) return null;
        var raw = [gap + 60, gap - 60, -gap, gap % 60 ? gap + 30 : gap + 120, gap % 60 ? gap - 30 : gap - 120, gap + 120, gap - 120, gap + 180, gap - 180];
        var wrong = distinct(String(gap), raw.filter(function (g) { return g !== 0 && Math.abs(g) <= 14 * 60; }), String, OPTIONS - 1);
        if (wrong.length < OPTIONS - 1) return null;
        var options = shuffle([gap].concat(wrong), random).map(function (g) { return { key: String(g), label: formatGap(g) }; });
        return { ask: 'tz_gap', from: pair.from.id, to: pair.to.id, season: season, gap: gap, options: options, answer: String(gap) };
    }

    function sameQuestion(pool, home, level, season, random, used) {
        for (var i = 0; i < ATTEMPTS; i++) {
            var from = home && (level === 'easy' || (level === 'medium' && random() < 0.5)) ? home : pool[Math.floor(random() * pool.length)];
            var off = offsetOf(from, season);
            var same = pool.filter(function (c) { return c.cc !== from.cc && offsetOf(c, season) === off && !used.has(c.id); });
            if (!same.length) continue;
            var right = same[Math.floor(random() * same.length)];
            var different = pool.filter(function (c) { return c.cc !== from.cc && c.cc !== right.cc && offsetOf(c, season) !== off; });
            if (level === 'hard') {
                var near = different.filter(function (c) { return Math.abs(offsetOf(c, season) - off) <= 90; });
                if (near.length >= OPTIONS - 1) different = near;
            }
            var picks = [];
            var countries = new Set([from.cc, right.cc]);
            shuffle(different, random).forEach(function (c) {
                if (picks.length < OPTIONS - 1 && !countries.has(c.cc)) { countries.add(c.cc); picks.push(c); }
            });
            if (picks.length < OPTIONS - 1) continue;
            return {
                ask: 'tz_same', from: from.id, season: season, offset: off, answer: right.id,
                options: shuffle([right].concat(picks), random).map(function (c) { return { key: c.id, label: c.n, cc: c.cc }; })
            };
        }
        return null;
    }

    // `cities` : makeCities(...). `opts` : { level, count, rng, homeId (la ville d'accueil, Paris) }. Renvoie au plus `count` questions.
    function generate(form, cities, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var level = o.level || 'medium';
        if (FORMS.indexOf(form) === -1) return [];
        var pool = eligible(cities, level);
        if (pool.length < 8) return [];
        var home = null;
        pool.forEach(function (c) { if (c.id === o.homeId) home = c; });
        var out = [];
        var used = new Set();
        for (var i = 0; i < count * 6 && out.length < count; i++) {
            var season = seasonFor(level, random);
            var q = null;
            if (form === 'tz_same') {
                q = sameQuestion(pool, home, level, season, random, used);
                if (q) used.add(q.answer);
            } else {
                var pair = pickPair(pool, home, level, random, used);
                if (!pair) continue;
                q = form === 'tz_time' ? timeQuestion(pair, level, season, random) : gapQuestion(pair, season, random);
                if (q) used.add(pair.to.id);
            }
            if (q) out.push(q);
        }
        return out;
    }

    return {
        FORMS: FORMS, OPTIONS: OPTIONS, POINTS: POINTS, makeCities: makeCities, offsetOf: offsetOf, gapOf: gapOf, formatGap: formatGap, formatUtc: formatUtc,
        clock: clock, hasDst: hasDst, eligible: eligible, generate: generate
    };
});
