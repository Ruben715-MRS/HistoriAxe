// =========================================================================
// === « CLASSER PAR SUPERFICIE / PAR POPULATION » — RÈGLES (Quiz des pays) ===
// =========================================================================
// Pur, sans DOM : testé dans tests/rankOrderCore.test.js. L'écran est dans js/modes/rankorder.js. Des noms de pays à remettre en ordre,
// du plus grand au plus petit : 3 pays en difficulté facile, 4 en moyenne, 5 en difficile. Deux critères (`metric`) :
//   - 'area' : la superficie (champ `area` de assets/geo/countries-facts.json, en km² ; Wikidata, scripts/geo/16_build_areas.py) ;
//   - 'pop'  : la population (champ `pop`, estimation de `popYear`, arrondie).
//
// Deux pays voisins dans le classement ne doivent pas être trop proches : les chiffres divergent selon les sources (eaux comprises ou non,
// territoires d'outre-mer, année de l'estimation, recensement ou estimation), et un classement qui se joue à 1 % près est une question de
// source, pas de géographie. L'écart minimal est de 25 % (20 % en difficile, où il y a plus de pays à placer) ; si la zone est trop petite
// pour l'atteindre, il se relâche jusqu'à 10 %.
// Barème : 100 points par question, répartis en parts égales entre les pays bien placés (100 pour tous, 67 ou 33 pour trois pays…),
// plus le bonus de vitesse du chrono (js/cityGameCore.js withSpeed).

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./countriesCore.js'));
    else root.RankOrderCore = factory(root.CountriesCore);
}(typeof self !== 'undefined' ? self : this, function (CountriesCore) {
    'use strict';

    var SIZES = { easy: 3, medium: 4, hard: 5 };
    var RATIOS = { easy: 1.25, medium: 1.25, hard: 1.2 };
    var FLOOR_RATIO = 1.1;
    var POINTS = 100;
    var NOT_COUNTRIES = ['ATA'];   // l'Antarctique est un continent, pas un pays
    var METRICS = ['area', 'pop'];

    function metricOf(metric) { return METRICS.indexOf(metric) === -1 ? 'area' : metric; }

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // Les pays qu'on peut classer : la grandeur est connue (et positive), et ce n'est pas l'Antarctique.
    function eligible(pool, metric) {
        var m = metricOf(metric);
        return pool.filter(function (c) { return typeof c[m] === 'number' && c[m] > 0 && NOT_COUNTRIES.indexOf(c.id) === -1; });
    }

    // Les pays de `sortedDesc` (du plus grand au plus petit) sont-ils tous séparés d'au moins `ratio` ?
    function spaced(sortedDesc, ratio, m) {
        for (var i = 1; i < sortedDesc.length; i++) if (sortedDesc[i - 1][m] < sortedDesc[i][m] * ratio) return false;
        return true;
    }

    // Une question : `size` pays ; `ids` : du plus grand au plus petit ; `options` : mélangés, jamais déjà dans le bon ordre.
    // `amount` : la grandeur du pays (km² ou habitants), pour la correction.
    function question(list, size, ratio, random, m) {
        for (var tries = 0; tries < 300; tries++) {
            var picks = shuffle(list, random).slice(0, size);
            if (picks.length < size) return null;
            var sorted = picks.slice().sort(function (a, b) { return b[m] - a[m]; });
            if (!spaced(sorted, ratio, m)) continue;
            var ids = sorted.map(function (c) { return c.id; });
            var options = picks.map(function (c) { return { id: c.id, value: c.n, amount: c[m] }; });
            if (options.every(function (o, i) { return o.id === ids[i]; })) options.reverse();
            return { form: 'rank', metric: m, size: size, ids: ids, options: options };
        }
        return null;
    }

    // Une partie : jusqu'à `count` questions pour la difficulté `level` et le critère `opts.metric`, toutes différentes. Peut en renvoyer
    // moins (une petite zone n'offre pas dix classements distincts) ; [] si le jeu de pays ne suffit pas.
    function generate(pool, level, opts) {
        var o = opts || {};
        var m = metricOf(o.metric);
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var size = SIZES[level] || SIZES.easy;
        var list = eligible(pool, m);
        if (list.length < size) return [];
        var questions = [];
        var seen = {};
        [RATIOS[level] || RATIOS.easy, 1.15, FLOOR_RATIO].forEach(function (ratio) {
            for (var tries = 0; questions.length < count && tries < count * 30; tries++) {
                var q = question(list, size, ratio, random, m);
                if (!q) return;
                var key = q.ids.slice().sort().join('|');
                if (seen[key]) continue;
                seen[key] = true;
                questions.push(q);
            }
        });
        return questions;
    }

    // Points d'un classement : une part égale de POINTS par pays bien placé. `answer` et `correct` : les identifiants dans l'ordre.
    function points(answer, correct) {
        return Math.round(POINTS * placed(answer, correct) / correct.length);
    }

    function placed(answer, correct) {
        var right = 0;
        for (var i = 0; i < correct.length; i++) if (answer[i] === correct[i]) right++;
        return right;
    }

    // 17 075 400 → « 17 075 400 km² » ; 2593 → « 2 593 km² » ; 2,1 → « 2,1 km² ». Espaces insécables : le nombre ne se coupe pas.
    function areaText(km2) {
        var n = km2 >= 10 ? String(Math.round(km2)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(km2).replace('.', ',');
        return n + ' km²';
    }

    // 1 410 000 000 → « 1,41 milliard d'habitants » ; 68 400 000 → « 68,4 millions d'habitants » ; 800 → « 800 habitants ».
    function populationText(n) {
        var text = CountriesCore.formatPopulation(n).replace(/\s/g, '\u00a0');   // espaces insécables : ni le nombre ni son unité ne se coupent
        return text + (/(milliards?|millions?)$/.test(text) ? ' d’habitants' : ' habitants');
    }

    function amountText(metric, amount) {
        return metricOf(metric) === 'pop' ? populationText(amount) : areaText(amount);
    }

    function isValid(q, pool) {
        var byId = {};
        pool.forEach(function (c) { byId[c.id] = c; });
        var m = metricOf(q.metric);
        if (q.form !== 'rank' || METRICS.indexOf(q.metric) === -1 || !q.ids || q.ids.length !== q.size || q.options.length !== q.size) return false;
        if (new Set(q.ids).size !== q.size) return false;
        if (!q.ids.every(function (id) { return byId[id] && typeof byId[id][m] === 'number' && q.options.some(function (o) { return o.id === id; }); })) return false;
        for (var i = 1; i < q.ids.length; i++) if (byId[q.ids[i - 1]][m] < byId[q.ids[i]][m] * FLOOR_RATIO) return false;
        return true;
    }

    return {
        SIZES: SIZES, RATIOS: RATIOS, FLOOR_RATIO: FLOOR_RATIO, POINTS: POINTS, METRICS: METRICS, eligible: eligible, generate: generate,
        points: points, placed: placed, areaText: areaText, populationText: populationText, amountText: amountText, isValid: isValid
    };
}));
