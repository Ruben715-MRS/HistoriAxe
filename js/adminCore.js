// =========================================================================
// === HISTORIAXE — SUBDIVISIONS DU MONDE : LOGIQUE PURE (États américains, Länder, provinces canadiennes, régions d'Italie, provinces de Chine) ===
// =========================================================================
//
// Le même principe que « Régions et départements » (js/franceCore.js), pour cinq pays : un fichier par pays (assets/geo/admin1-<cc>.json, produit par
// scripts/geo/31_build_admin1.py à partir de Natural Earth, domaine public) qui porte ses zones (nom français, capitale, un point, la superficie), leurs
// contours et la vue de la carte. Ce module ne touche ni au DOM ni au réseau : il se teste (tests/adminCore.test.js). L'écran est dans js/modes/admin.js.
// Les fonctions de géométrie (clic dans un contour, distance au contour, points d'un clic, tracé SVG) sont celles de FranceCore : elles ne dépendent pas de la France.
//
// TROIS FORMES (FORMS) :
//   - « locate » : touchez la zone sur la carte (100 points dedans ; à côté, au plus 40, qui fondent avec la distance au contour) ;
//   - « shape » : un contour en couleur sur la carte du pays, quelle est cette zone ? QCM à quatre noms ;
//   - « capital » : « Quelle est la capitale de cet État ? » ou « De quel État cette ville est-elle la capitale ? ». La capitale n'est pas toujours la plus
//     grande ville (Sacramento, Albany, Ottawa… toutes les capitales sont contrôlées contre Natural Earth). Une zone dont la capitale porte son nom (Berlin,
//     Hambourg, Brême, Pékin, Shanghai, Tianjin, Chongqing, Québec) n'est pas posée : le nom donnerait la réponse.
// LES ZONES « FAR » (l'Alaska et Hawaï) sont posées en QCM, jamais en « touchez » : elles sont hors de la vue de la carte (les États contigus), et se dessinent seules.
// LA DIFFICULTÉ ne borne pas les zones (aucune population fiable dans les données libres) : elle règle les fausses réponses, au hasard en facile et en moyen,
// les plus proches (distance entre les centres) en difficile.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory(require('./franceCore.js'));
    } else {
        root.AdminCore = factory(root.FranceCore);
    }
})(typeof self !== 'undefined' ? self : this, function (FranceCore) {
    'use strict';

    var COUNTRIES = ['us', 'de', 'ca', 'it', 'cn'];
    var FORMS = ['locate', 'shape', 'capital'];
    var OPTIONS = 4;

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    // `data` : le contenu d'un fichier admin1-<cc>.json. Renvoie { items, item(id), features, bounds, cc }.
    function makeIndex(data) {
        var map = new Map(data.items.map(function (it) { return [it.id, it]; }));
        return { cc: data.cc, items: data.items, item: function (id) { return map.get(id); }, features: data.geo.features, bounds: data.bounds };
    }

    // `count` éléments parmi `candidates` (sans la bonne réponse) : au hasard, ou les plus proches de `answer` en difficile.
    function pick(answer, candidates, count, hard, random) {
        var list = candidates;
        if (hard) {
            list = candidates.slice().sort(function (a, b) { return FranceCore.distanceKm(answer.c, a.c) - FranceCore.distanceKm(answer.c, b.c); }).slice(0, count * 2);
        }
        return shuffle(list, random).slice(0, count);
    }

    function sameName(item) {
        return FranceCore.normalize(item.cap.n) === FranceCore.normalize(item.n);
    }

    // `opts` : { level, count, rng }. Renvoie au plus `count` questions de la forme.
    function generate(form, index, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var hard = o.level === 'hard';
        var items = shuffle(index.items, random);
        if (form === 'locate') {
            return items.filter(function (it) { return !it.far; }).slice(0, count).map(function (it) { return { ask: 'locate', target: it.id, answer: it.id, options: [] }; });
        }
        var out = [];
        if (form === 'shape') {
            items.some(function (it) {
                var others = pick(it, index.items.filter(function (x) { return x.id !== it.id; }), OPTIONS - 1, hard, random);
                if (others.length === OPTIONS - 1) out.push({ ask: 'shape', target: it.id, answer: it.id, options: shuffle([it].concat(others), random).map(function (x) { return x.id; }) });
                return out.length >= count;
            });
            return out;
        }
        if (form !== 'capital') return [];
        items.filter(function (it) { return !sameName(it); }).some(function (it, i) {
            var sub = i % 2 ? 'c2r' : 'r2c';
            var others = pick(it, index.items.filter(function (x) {
                return x.id !== it.id && FranceCore.normalize(x.cap.n) !== FranceCore.normalize(it.cap.n);
            }), OPTIONS - 1, hard, random);
            if (others.length === OPTIONS - 1) out.push({ ask: 'capital', sub: sub, target: it.id, answer: it.id, options: shuffle([it].concat(others), random).map(function (x) { return x.id; }) });
            return out.length >= count;
        });
        return out;
    }

    return {
        COUNTRIES: COUNTRIES, FORMS: FORMS, OPTIONS: OPTIONS, makeIndex: makeIndex, generate: generate,
        // La géométrie est celle de FranceCore.
        contains: FranceCore.contains, distanceToGeometry: FranceCore.distanceToGeometry, featureAt: FranceCore.featureAt, touchPoints: FranceCore.touchPoints,
        frameOf: FranceCore.frameOf, viewBoxOf: FranceCore.viewBoxOf, pathOf: FranceCore.pathOf, distanceKm: FranceCore.distanceKm
    };
});
