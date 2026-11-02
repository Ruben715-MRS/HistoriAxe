// =========================================================================
// === HISTORIAXE — DICTIONNAIRE FRANÇAIS – ARAMÉEN (GUÉMARA) (recherche, sans DOM) ===
// =========================================================================
// La recherche dans les deux sens, sur les entrées de js/gemaraData.js (voir js/app/gemara.js pour l'écran). Le moteur reprend les règles du
// dictionnaire hébreu (js/lexiconCore.js, dont il emprunte la normalisation) avec quatre différences propres à l'araméen talmudique :
//  - Les préfixes : le ד (« qui, de ») est le préfixe le plus courant de la Guémara ; il s'ajoute à ceux de l'hébreu (ו ה ב ל כ מ ש) :
//    דהכא trouve הָכָא, ואמר trouve אָמַר. Ils ne sont retirés que si le mot tel quel ne donne rien (דינא n'est pas « ד » + « ינא »).
//  - Les formes : il n'existe pas de texte lemmatisé libre du Talmud ; les formes écrites (אמרינן, אימא…) sont donc écrites à la main dans chaque
//    entrée (champ « formes » de scripts/gemara/entries.tsv) et forment l'index des formes, comme js/lexiconForms.js pour la Bible.
//  - Les expressions : une entrée peut compter plusieurs mots (מַאי טַעְמָא) ; on la trouve aussi en tapant un seul de ses mots (טעמא).
//  - Les abréviations (ת״ר, מ״ט…) forment un second jeu d'entrées, avec leur propre recherche (`searchAbbreviations`) : on tape le sigle avec ou sans
//    guillemet (מ״ט, מ"ט, מט), son développé (קל וחומר) ou un de ses mots, ou la traduction en français. Les sigles ambigus (ר״י…) en sont absents.
//  - Les paliers (1 essentiel, 2 courant, 3 spécialisé) remplacent les niveaux de fréquence dans la Torah : on ne dispose pas de comptes fiables,
//    c'est un classement éditorial. Les catégories (question, réponse, mot de liaison, source, raisonnement, droit) servent de second filtre.
// Les entrées sont rangées dans l'ordre du fichier de données : à score égal, la première passe avant.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory(require('./lexiconCore.js'), require('./gemaraData.js'));
    else root.GemaraCore = factory(root.LexiconCore, root.GemaraData);
})(typeof self !== 'undefined' ? self : this, function (Lexicon, Data) {
    'use strict';

    var normalizeHebrew = Lexicon.normalizeHebrew;
    var normalizeFrench = Lexicon.normalizeFrench;
    var hasHebrew = Lexicon.hasHebrew;

    var PREFIXES = 'ודבהלכמש';
    var MAX_RESULTS = 200;
    var CATEGORIES = Data.CATEGORIES.slice();
    var TIERS = [1, 2, 3];
    var ABBR_CATEGORIES = Data.ABBR_CATEGORIES.slice();

    var ENTRIES = Data.ENTRIES.map(function (e, i) {
        var key = normalizeHebrew(e[0]);
        return {
            id: i, he: e[0], tr: e[1], cat: e[2], fr: e[3], root: e[4], origin: e[5], note: e[6] || null,
            forms: e[7] ? e[7].split(' ') : [], heb: e[8] || null, tier: e[9],
            key: key, rootKey: e[4] ? normalizeHebrew(e[4]) : null,
            // Les mots d'une expression, sans voyelles : « מאי טעמא » → [« מאי », « טעמא »].
            wordKeys: e[0].split(/[\s־]+/).map(normalizeHebrew).filter(Boolean),
            frKeys: e[3].map(normalizeFrench)
        };
    });

    // Les abréviations : le sigle sans guillemet (clé de recherche), les mots du développé, et le mot lié du dictionnaire (ou null).
    var ABBREVIATIONS = Data.ABBREVIATIONS.map(function (a, i) {
        return {
            id: i, sigle: a[0], full: a[1], tr: a[2], fr: a[3], cat: a[4], wordKey: a[5] || null, note: a[6] || null,
            key: normalizeHebrew(a[0]),
            wordKeys: a[1].split(/[\s־]+/).map(normalizeHebrew).filter(Boolean),
            frKeys: a[3].map(normalizeFrench)
        };
    });

    function entryById(id) { return ENTRIES[id] || null; }

    // Le mot du dictionnaire auquel renvoie une abréviation (écriture sans voyelles, sans espace), ou null.
    function wordOf(abbr) {
        if (!abbr || !abbr.wordKey) return null;
        return ENTRIES.find(function (e) { return e.key.replace(/\s/g, '') === abbr.wordKey; }) || null;
    }

    // Tous les mots d'une racine (écrite avec ou sans voyelles), dans l'ordre du dictionnaire.
    function family(rootText) {
        var key = normalizeHebrew(rootText);
        if (!key) return [];
        return ENTRIES.filter(function (e) { return e.rootKey === key; });
    }

    // Les écritures possibles d'un mot sans ses préfixes : lui-même, puis privé d'une ou de deux lettres de préfixe (il reste au moins deux lettres).
    function prefixVariants(key) {
        var out = [key];
        if (key.length >= 3 && PREFIXES.indexOf(key.charAt(0)) >= 0) out.push(key.slice(1));
        if (key.length >= 4 && PREFIXES.indexOf(key.charAt(0)) >= 0 && PREFIXES.indexOf(key.charAt(1)) >= 0) out.push(key.slice(2));
        return out;
    }

    // L'index des formes : une écriture (consonnes seules) → les mots dont elle est une forme, dans l'ordre du dictionnaire.
    var formIndexCache = null;
    function formIndex() {
        if (formIndexCache) return formIndexCache;
        formIndexCache = {};
        ENTRIES.forEach(function (e) {
            e.forms.forEach(function (f) {
                var k = normalizeHebrew(f);
                if (!k) return;
                var list = (formIndexCache[k] = formIndexCache[k] || []);
                if (list.indexOf(e) === -1) list.push(e);
            });
        });
        return formIndexCache;
    }

    function searchAramaic(text) {
        var key = normalizeHebrew(text);
        if (!key) return { kind: 'empty', results: [] };
        var fam = key.length === 3 ? family(key) : [];
        var rootHit = fam.length > 0;
        // Chaque mot garde sa meilleure raison d'être là : { entry, score, form }.
        var best = {};
        function offer(entry, score, viaForm) {
            var current = best[entry.id];
            if (!current || score > current.score) best[entry.id] = { entry: entry, score: score, form: viaForm };
        }
        ENTRIES.forEach(function (e) {
            if (e.key === key) offer(e, 100, false);
            else if (key.length >= 2 && e.key.indexOf(key) === 0) offer(e, 50, false);
            // Un mot d'une expression (le premier est déjà couvert par le début de l'écriture) : « טעמא » → מַאי טַעְמָא.
            else if (e.wordKeys.length > 1 && e.wordKeys.indexOf(key) > 0) offer(e, 60, false);
        });
        if (!rootHit) {
            var index = formIndex();
            (index[key] || []).forEach(function (e) { offer(e, 90, true); });
            // Sans les préfixes : le mot entier (95), ou une de ses formes (85). Seule l'écriture exacte d'un mot empêche de couper un préfixe.
            var exact = Object.keys(best).some(function (id) { return best[id].score >= 100; });
            if (!exact) {
                var variants = prefixVariants(key).slice(1);
                var whole = false;
                variants.forEach(function (v, i) {
                    ENTRIES.forEach(function (e) { if (e.key === v) { offer(e, 95 - i, false); whole = true; } });
                });
                if (!whole) variants.forEach(function (v, i) { (index[v] || []).forEach(function (e) { offer(e, 85 - i, true); }); });
            }
        }
        var scored = Object.keys(best).map(function (id) { return best[id]; });
        scored.sort(function (a, b) { return b.score - a.score || a.entry.id - b.entry.id; });
        var kept = scored.slice(0, MAX_RESULTS);
        var results = kept.map(function (s) { return s.entry; });
        if (rootHit) {
            var seen = {};
            fam.forEach(function (e) { seen[e.id] = true; });
            return { kind: 'root', root: fam[0].root, family: fam, results: fam.concat(results.filter(function (e) { return !seen[e.id]; })) };
        }
        return { kind: 'aramaic', results: results, formHits: kept.filter(function (s) { return s.form; }).map(function (s) { return s.entry; }) };
    }

    function searchFrench(text) {
        var q = normalizeFrench(text);
        if (!q) return { kind: 'empty', results: [] };
        var scored = [];
        ENTRIES.forEach(function (e) {
            var score = 0;
            e.frKeys.forEach(function (g, i) {
                var s = 0;
                var words = g.split(' ');
                if (g === q) s = i === 0 ? 100 : 90;
                else if (words.indexOf(q) >= 0 || (' ' + g + ' ').indexOf(' ' + q + ' ') >= 0) s = 70;   // le mot, ou l'expression, dans une traduction : « il a dit », « a fortiori »
                else if (g.indexOf(q) === 0) s = 60;                     // un début de traduction : « rais » → « raisonnement »
                else if (q.length >= 3 && words.some(function (w) { return w.indexOf(q) === 0; })) s = 40;
                score = Math.max(score, s);
            });
            if (score) scored.push({ entry: e, score: score });
        });
        scored.sort(function (a, b) { return b.score - a.score || a.entry.id - b.entry.id; });
        return { kind: 'french', results: scored.slice(0, MAX_RESULTS).map(function (s) { return s.entry; }) };
    }

    // Un des mots d'un développé, avec ou sans le préfixe collé (« וחומר » se trouve aussi par « חומר » ; il reste au moins trois lettres).
    function hasWord(wordKeys, key) {
        return wordKeys.some(function (w) { return w === key || (w.length >= 4 && PREFIXES.indexOf(w.charAt(0)) >= 0 && w.slice(1) === key); });
    }

    // La recherche d'une abréviation : par le sigle (100 : exact ; 50 : début), par un mot du développé (60), ou par la traduction (comme searchFrench).
    function searchAbbreviations(text) {
        var s = String(text == null ? '' : text).trim();
        if (!s) return { kind: 'all', results: ABBREVIATIONS.slice() };
        var scored = [];
        if (hasHebrew(s)) {
            var key = normalizeHebrew(s);
            ABBREVIATIONS.forEach(function (a) {
                var score = 0;
                if (a.key === key) score = 100;
                else if (key.length >= 2 && a.key.indexOf(key) === 0) score = 50;
                else if (hasWord(a.wordKeys, key)) score = 60;
                else if (key.length >= 3 && a.wordKeys.join('') === key) score = 95;      // le développé entier, espaces compris : « קל וחומר »
                if (score) scored.push({ entry: a, score: score });
            });
        } else {
            var q = normalizeFrench(s);
            if (!q) return { kind: 'empty', results: [] };
            ABBREVIATIONS.forEach(function (a) {
                var score = 0;
                a.frKeys.forEach(function (g, i) {
                    var sc = 0;
                    var words = g.split(' ');
                    if (g === q) sc = i === 0 ? 100 : 90;
                    else if (words.indexOf(q) >= 0 || (' ' + g + ' ').indexOf(' ' + q + ' ') >= 0) sc = 70;
                    else if (g.indexOf(q) === 0) sc = 60;
                    else if (q.length >= 3 && words.some(function (w) { return w.indexOf(q) === 0; })) sc = 40;
                    score = Math.max(score, sc);
                });
                if (score) scored.push({ entry: a, score: score });
            });
        }
        scored.sort(function (x, y) { return y.score - x.score || x.entry.id - y.entry.id; });
        return { kind: 'abbreviations', results: scored.map(function (x) { return x.entry; }) };
    }

    // Le filtre par catégorie d'une liste d'abréviations ; 'all', null ou rien = pas de filtre.
    function filterAbbreviations(list, opts) {
        var cat = opts && opts.cat;
        return list.filter(function (a) { return isAll(cat) || a.cat === cat; });
    }

    // La recherche : de l'araméen si le texte contient une lettre hébraïque, du français sinon. Un texte vide donne tout le dictionnaire.
    function search(text) {
        var s = String(text == null ? '' : text).trim();
        if (!s) return { kind: 'all', results: ENTRIES.slice() };
        return hasHebrew(s) ? searchAramaic(s) : searchFrench(s);
    }

    // Les filtres : un palier (1, 2, 3) et/ou une catégorie ; 'all', null ou rien = pas de filtre.
    function isAll(v) { return v === undefined || v === null || v === 'all'; }
    function filter(list, opts) {
        var tier = opts && opts.tier, cat = opts && opts.cat;
        return list.filter(function (e) { return (isAll(tier) || e.tier === tier) && (isAll(cat) || e.cat === cat); });
    }

    // Combien de mots par catégorie (dans l'ordre de CATEGORIES), pour un palier donné.
    function categoryStats(tier) {
        return CATEGORIES.map(function (c) {
            return { cat: c, count: filter(ENTRIES, { tier: tier, cat: c }).length };
        });
    }

    return {
        ENTRIES: ENTRIES, CATEGORIES: CATEGORIES, TIERS: TIERS, PREFIXES: PREFIXES,
        ABBREVIATIONS: ABBREVIATIONS, ABBR_CATEGORIES: ABBR_CATEGORIES,
        entryById: entryById, family: family, search: search, filter: filter, categoryStats: categoryStats,
        searchAbbreviations: searchAbbreviations, filterAbbreviations: filterAbbreviations, wordOf: wordOf
    };
});
