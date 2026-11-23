// =========================================================================
// === HISTORIAXE — FLEUVES, LACS ET SOMMETS : LOGIQUE PURE (questions tirées des fiches du relief) ===
// =========================================================================
//
// Les Cartes physiques (js/physicalMapsCore.js) demandent OÙ est un fleuve ; ici on demande CE QU'ON EN SAIT, d'après les fiches de
// assets/geo/physical-facts.json (longueur, embouchure, pays traversés, superficie, altitude) et les noms de assets/geo/physical.json.
// Ce module ne touche ni au DOM ni au réseau : il se teste (tests/reliefQuizCore.test.js). L'écran est dans js/modes/geogames.js.
//
// CINQ FORMES DE QUESTION, toutes en QCM :
//   - « mouth » : où se jette ce fleuve ? Les autres réponses viennent d'AUTRES bassins (BASINS) : jamais une mer qui fait partie de la bonne
//     (le golfe du Mexique est dans l'Atlantique : les deux ne sont jamais proposés ensemble). Un fleuve dont l'embouchure n'est pas une mer
//     ou un océan nommé dans BASINS (le Missouri se jette dans le Mississippi) n'est pas posé ;
//   - « cty_in » : quel pays ce fleuve traverse-t-il ? Les fausses réponses sont des pays qui ne touchent aucun pays traversé ;
//   - « cty_out » : lequel de ces pays n'est PAS traversé par ce fleuve ? Trois pays traversés, un pays loin du cours ;
//   - « longest », « biggest », « highest » : lequel de ces fleuves est le plus long, de ces lacs le plus vaste, de ces sommets le plus haut ?
//     Le premier doit dépasser le deuxième d'au moins COMPARE_RATIO : les chiffres des fiches sont des ordres de grandeur (le Nil et l'Amazone
//     se disputent le titre de plus long fleuve), un écart faible se discute.
// LES FAUSSES RÉPONSES « pays » ne touchent jamais un pays de la liste (champ `nb` de assets/geo/countries-facts.json) : la liste des pays
// d'une fiche peut oublier un pays où naît un affluent (l'Éthiopie pour le Nil), et un pays voisin serait alors une réponse discutable.
// LA DIFFICULTÉ choisit les éléments : facile = les plus connus (niveau 1 de physical.json), moyen = niveaux 1 et 2, difficile = tous.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.ReliefQuizCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var OPTIONS = 4;
    var COMPARE_OPTIONS = 3;
    var COMPARE_RATIO = 1.2;
    var POINTS = 100;
    var ATTEMPTS = 60;
    var MAX_TIER = { easy: 1, medium: 2, hard: 3 };
    var ASKS = ['mouth', 'cty_in', 'longest', 'cty_out', 'highest', 'biggest'];
    // Le genre d'élément comparé par chaque forme, et le champ de la fiche qui donne le chiffre.
    var COMPARE = {
        longest: { kind: 'river', field: 'len' },
        biggest: { kind: 'lake', field: 'area' },
        highest: { kind: 'peak', field: 'ele' }
    };
    // Les mers et océans qu'on propose comme embouchure, regroupés par bassin : deux mers du même bassin ne sont jamais proposées ensemble.
    var BASINS = {
        atlantique: ['océan Atlantique', 'golfe du Mexique', 'mer des Caraïbes', 'golfe de Guinée', 'golfe du Saint-Laurent', 'Manche', 'mer du Nord', 'mer Baltique', 'Río de la Plata'],
        mediterranee: ['mer Méditerranée', 'mer Adriatique', 'mer Noire', 'mer d\'Azov'],
        arctique: ['océan Arctique', 'mer de Kara', 'mer de Laptev', 'golfe de l\'Ob'],
        indien: ['océan Indien', 'golfe du Bengale', 'mer d\'Arabie'],
        pacifique: ['mer de Chine orientale', 'mer de Chine méridionale', 'mer de Bohai', 'mer d\'Okhotsk', 'mer de Béring'],
        interieure: ['mer Caspienne', 'mer d\'Aral', 'mer Morte']
    };

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function normalize(text) {
        return String(text == null ? '' : text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
            .replace(/[’']/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    }

    function capitalize(text) { return text.charAt(0).toUpperCase() + text.slice(1); }

    // Le premier nombre d'un texte de fiche : « ≈ 6 650 km » → 6650, « 8 849 m » → 8849. Null s'il n'y en a pas.
    function parseNumber(text) {
        var m = /\d[\d\s  ]*/.exec(String(text == null ? '' : text));
        if (!m) return null;
        var n = Number(m[0].replace(/[\s  ]/g, ''));
        return isFinite(n) ? n : null;
    }

    // --- L'embouchure -------------------------------------------------------------------------------

    // « mer Noire (delta, Roumanie et Ukraine) » → « mer Noire » ; « mer de Kara, océan Arctique » → « mer de Kara ».
    function mouthLabel(text) {
        return String(text || '').replace(/\s*\([^)]*\)/g, '').split(',')[0].trim();
    }

    function basinOf(label) {
        var found = null;
        Object.keys(BASINS).forEach(function (b) { if (BASINS[b].indexOf(label) !== -1) found = b; });
        return found;
    }

    function mouthQuestion(item, fact, ctx) {
        var label = mouthLabel(fact.mouth);
        var basin = basinOf(label);
        if (!label || !basin) return null;
        var others = [];
        Object.keys(BASINS).forEach(function (b) { if (b !== basin) others.push(b); });
        var picks = shuffle(others, ctx.random).slice(0, OPTIONS - 1).map(function (b) {
            var names = BASINS[b];
            return names[Math.floor(ctx.random() * names.length)];
        });
        if (picks.length < OPTIONS - 1) return null;
        var options = shuffle([label].concat(picks), ctx.random).map(function (l) { return { key: l, label: capitalize(l) }; });
        return { ask: 'mouth', item: item.id, name: item.n, options: options, answer: label };
    }

    // --- Les pays traversés -------------------------------------------------------------------------

    // Les noms de pays d'une fiche : « Chine (Tibet), Inde » → ['Chine', 'Inde'].
    function countryNames(text) {
        return String(text || '').replace(/\s*\([^)]*\)/g, '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    }

    // Le pays de l'Atlas qui porte ce nom (« Birmanie » → « Birmanie (Myanmar) »), ou null.
    function findCountry(name, countries) {
        var wanted = normalize(name);
        for (var i = 0; i < countries.length; i++) {
            var n = normalize(countries[i].n);
            if (n === wanted || n.indexOf(wanted + ' ') === 0) return countries[i];
        }
        return null;
    }

    function mainCountry(c) { return !c.st || c.st === 'aucun'; }

    // Le contexte d'un fleuve : les pays traversés reconnus, et l'ensemble des pays à ne jamais proposer comme « pas traversé » (traversés
    // ou voisins d'un pays traversé).
    function crossing(fact, countries) {
        var text = normalize(fact.cty);
        var crossed = [];
        countryNames(fact.cty).forEach(function (name) {
            var c = findCountry(name, countries);
            if (c && mainCountry(c) && crossed.indexOf(c) === -1) crossed.push(c);
        });
        var near = new Set();
        crossed.forEach(function (c) { near.add(c.id); (c.nb || []).forEach(function (id) { near.add(id); }); });
        return { crossed: crossed, near: near, text: text };
    }

    // Un pays qui n'est pas dans le texte de la fiche (au moins un mot de quatre lettres commun l'exclut : « Congo » dans « République du Congo »).
    function absentFromText(country, text) {
        return normalize(country.n).split(' ').every(function (w) { return w.length < 4 || (' ' + text + ' ').indexOf(' ' + w + ' ') === -1; });
    }

    function farCountries(cross, countries, continent) {
        var far = countries.filter(function (c) { return mainCountry(c) && c.cont !== 'Antarctique' && !cross.near.has(c.id) && absentFromText(c, cross.text); });
        var sameContinent = far.filter(function (c) { return c.cont === continent; });
        return { same: sameContinent, any: far };
    }

    function countryOption(c) { return { key: c.id, label: c.n }; }

    function pickFar(far, count, random) {
        var picked = shuffle(far.same, random).slice(0, count);
        if (picked.length < count) {
            shuffle(far.any, random).forEach(function (c) { if (picked.length < count && picked.indexOf(c) === -1) picked.push(c); });
        }
        return picked;
    }

    function countryInQuestion(item, fact, ctx) {
        var cross = crossing(fact, ctx.countries);
        if (!cross.crossed.length) return null;
        var answer = cross.crossed[Math.floor(ctx.random() * cross.crossed.length)];
        var wrong = pickFar(farCountries(cross, ctx.countries, answer.cont), OPTIONS - 1, ctx.random);
        if (wrong.length < OPTIONS - 1) return null;
        return { ask: 'cty_in', item: item.id, name: item.n, options: shuffle([answer].concat(wrong), ctx.random).map(countryOption), answer: answer.id };
    }

    function countryOutQuestion(item, fact, ctx) {
        var cross = crossing(fact, ctx.countries);
        if (cross.crossed.length < OPTIONS - 1) return null;
        var right = shuffle(cross.crossed, ctx.random).slice(0, OPTIONS - 1);
        var wrong = pickFar(farCountries(cross, ctx.countries, right[0].cont), 1, ctx.random);
        if (!wrong.length) return null;
        return { ask: 'cty_out', item: item.id, name: item.n, options: shuffle(right.concat(wrong), ctx.random).map(countryOption), answer: wrong[0].id };
    }

    // --- Les comparaisons ---------------------------------------------------------------------------

    function amountOf(ask, fact) {
        return fact ? parseNumber(fact[COMPARE[ask].field]) : null;
    }

    function compareQuestion(ask, candidates, facts, ctx) {
        var rated = candidates.map(function (it) { return { item: it, amount: amountOf(ask, facts[it.id]) }; }).filter(function (r) { return r.amount; });
        if (rated.length < COMPARE_OPTIONS) return null;
        for (var attempt = 0; attempt < ATTEMPTS; attempt++) {
            var picks = shuffle(rated, ctx.random).slice(0, COMPARE_OPTIONS).sort(function (a, b) { return b.amount - a.amount; });
            if (picks[0].amount / picks[1].amount < COMPARE_RATIO) continue;
            return {
                ask: ask, item: picks[0].item.id, name: picks[0].item.n,
                options: shuffle(picks, ctx.random).map(function (r) { return { key: r.item.id, label: r.item.n }; }),
                answer: picks[0].item.id
            };
        }
        return null;
    }

    // --- La partie ----------------------------------------------------------------------------------

    function usable(items, facts, difficulty, kind) {
        var max = MAX_TIER[difficulty] || MAX_TIER.medium;
        return items.filter(function (it) { return it.k === kind && (it.t || 1) <= max && facts[it.id]; });
    }

    // `items` : physical.json ; `facts` : { id: fiche } ; `countries` : les fiches de l'Atlas. Renvoie au plus `count` questions, jamais deux fois le
    // même élément en question principale. Les formes se suivent dans un ordre mélangé, pour varier.
    function generate(items, facts, countries, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var ctx = { random: random, countries: countries || [] };
        var rivers = usable(items, facts, o.difficulty, 'river');
        var out = [];
        var used = new Set();
        var asks = shuffle(ASKS, random);
        for (var i = 0; i < count * ATTEMPTS && out.length < count; i++) {
            var ask = asks[i % asks.length];
            var q = null;
            if (COMPARE[ask]) {
                q = compareQuestion(ask, usable(items, facts, o.difficulty, COMPARE[ask].kind), facts, ctx);
                if (q && used.has(q.ask + ':' + q.answer)) q = null;
            } else {
                var item = rivers[Math.floor(random() * rivers.length)];
                if (!item || used.has(ask + ':' + item.id)) continue;
                var fact = facts[item.id];
                q = ask === 'mouth' ? mouthQuestion(item, fact, ctx) : ask === 'cty_in' ? countryInQuestion(item, fact, ctx) : countryOutQuestion(item, fact, ctx);
            }
            if (!q) continue;
            used.add(q.ask + ':' + (COMPARE[ask] ? q.answer : q.item));
            out.push(q);
        }
        return out;
    }

    return {
        ASKS: ASKS, COMPARE: COMPARE, BASINS: BASINS, OPTIONS: OPTIONS, COMPARE_OPTIONS: COMPARE_OPTIONS, COMPARE_RATIO: COMPARE_RATIO, POINTS: POINTS,
        normalize: normalize, parseNumber: parseNumber, mouthLabel: mouthLabel, basinOf: basinOf, countryNames: countryNames, findCountry: findCountry,
        crossing: crossing, mouthQuestion: mouthQuestion, countryInQuestion: countryInQuestion, countryOutQuestion: countryOutQuestion,
        compareQuestion: compareQuestion, generate: generate
    };
});
