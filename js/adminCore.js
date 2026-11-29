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
// LE MODE « REMPLIR LA CARTE » (fill*) : on donne le nom d'une zone, on la touche ; les zones trouvées restent colorées jusqu'à ce que toute la carte soit remplie.
// Quatre niveaux : « training » (erreurs illimitées, un indice après trois essais ratés sur la même zone) et trois niveaux dotés d'un BUDGET D'ERREURS proportionnel au
// nombre de zones (FILL_SHARE : facile 50 %, moyen 25 %, difficile 10 %, au moins FILL_MIN_BUDGET) — un budget fixe serait absurde d'un pays à l'autre (50 États, 13 provinces).
// Ne coûtent rien : toucher une zone déjà trouvée ou la mer. Coûte une erreur : toucher une autre zone, ou passer son tour (hors entraînement). Toutes les zones sont posées,
// y compris les zones « far » (la carte du mode les montre à leur vraie place). Un tap dans la tolérance d'une petite zone (Brême, Rhode Island : fillTolerance) compte juste.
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
    // Les cinq continents : leurs « zones » sont les États (assets/geo/admin1-eu|am|af|as|oc.json, scripts/geo/33_build_continents.py). Même format que les pays, avec en plus
    // `continent` (la vue est un cadre fixe : les États d'un continent s'étendent hors de la vue, comme la Russie), `context` (les pays voisins, dessinés en gris et jamais
    // demandés), `lonOffset` (l'Océanie traverse l'antiméridien : toutes ses longitudes sont décalées de −60°, voir le script), et pour chaque État `tol` (marge de clic, km), `dot` (point d'un micro-État).
    var CONTINENTS = ['eu', 'am', 'af', 'as', 'oc'];
    // Trois cartes de plus, jouées depuis l'écran Géographie (« Remplir la carte », et les autres jeux s'ils sont ouverts) : les départements et les
    // régions de métropole (`fr`, `frreg`) et les États du monde entier (`wd`, un continent de plus, toute la Terre), produites par
    // scripts/geo/35_build_fill_maps.py. Elles ne sont pas proposées dans les puces de Régions du monde (la France a ses propres jeux).
    var FILL_AREAS = ['fr', 'frreg', 'wd'];
    var WORLD = 'wd';
    var AREAS = COUNTRIES.concat(CONTINENTS, FILL_AREAS);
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
        return {
            cc: data.cc, items: data.items, item: function (id) { return map.get(id); }, features: data.geo.features, bounds: data.bounds,
            continent: !!data.continent, context: data.context ? data.context.features : []
        };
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

    // --- Remplir la carte -----------------------------------------------------------------------------

    var FILL_MODES = ['training', 'easy', 'medium', 'hard'];
    var FILL_SHARE = { easy: 0.5, medium: 0.25, hard: 0.1 };
    var FILL_MIN_BUDGET = 2;
    var FILL_HINT_AFTER = 3;
    var FILL_PALETTE = 8;

    // Le nombre d'erreurs permises pour `n` zones : null (illimité) en entraînement.
    function fillBudget(mode, n) {
        if (!FILL_SHARE[mode]) return null;
        return Math.max(FILL_MIN_BUDGET, Math.ceil(n * FILL_SHARE[mode]));
    }

    // Combien de km de marge pour une petite zone (moins de 12 000 km²), nulle pour les autres.
    function fillTolerance(item) {
        if (typeof item.tol === 'number') return item.tol;
        return item.area < 12000 ? Math.min(20, Math.round(Math.sqrt(item.area) * 0.15 * 10) / 10) : 0;
    }

    // Les zones à trouver, dans un ordre mélangé : une liste d'identifiants.
    function fillQueue(index, rng) {
        return shuffle(index.items.map(function (it) { return it.id; }), rng || Math.random);
    }

    // La vue qui contient tout le pays, zones « far » comprises : [ouest, sud, est, nord].
    function boundsAll(index) {
        if (index.continent) return index.bounds;
        var box = index.features.map(function (f) { return FranceCore.boxOf(f.geometry); }).reduce(function (u, b) {
            return [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])];
        }, [Infinity, Infinity, -Infinity, -Infinity]);
        var dx = (box[2] - box[0]) * 0.04, dy = (box[3] - box[1]) * 0.04;
        return [box[0] - dx, box[1] - dy, box[2] + dx, box[3] + dy];
    }

    function contextName(index, id) {
        var f = index.context.filter(function (x) { return x.properties.id === id; })[0];
        return f ? f.properties.n : '';
    }

    // Le jugement d'un clic : { kind: 'right' | 'wrong' | 'again' | 'out' | 'context' (un pays ou territoire gris, hors liste : `name`), tapped (identifiant ou null), km (distance au bon contour) }.
    // `found` : l'ensemble des zones déjà trouvées.
    // `reachKm` (facultatif) : le rayon, en km, dans lequel un clic tombe sur le point d'un micro-État (`dot`) tel qu'il est dessiné au zoom courant (js/modes/admin.js
    // le calcule : rayon du point + marge, en pixels, fois les km par pixel ; 0 quand le contour se voit). Un point visible gagne sur ce qu'il y a dessous (la mer,
    // l'Italie pour le Vatican) : on juge ce que le joueur voit. Si plusieurs points se touchent (les Antilles), le plus proche du clic.
    function dotAt(index, lon, lat, reachKm) {
        if (!reachKm || !index.continent) return null;
        var best = null, bestKm = Infinity;
        index.items.forEach(function (it) {
            if (!it.dot) return;
            var km = FranceCore.distanceKm(it.dot, [lon, lat]);
            if (km <= reachKm && km < bestKm) { best = it.id; bestKm = km; }
        });
        return best;
    }

    function judgeFillTap(index, lon, lat, targetId, found, reachKm) {
        var tapped = dotAt(index, lon, lat, reachKm) || FranceCore.featureAt(index.features, lon, lat);
        var target = index.features.filter(function (f) { return f.properties.id === targetId; })[0];
        var km = FranceCore.distanceToGeometry(target.geometry, lon, lat);
        if (tapped === targetId) return { kind: 'right', tapped: tapped, km: 0 };
        if (km <= fillTolerance(index.item(targetId))) return { kind: 'right', tapped: tapped, km: km };
        if (tapped === null) {
            var other = index.context.length ? FranceCore.featureAt(index.context, lon, lat) : null;
            return other ? { kind: 'context', tapped: null, name: contextName(index, other), km: km } : { kind: 'out', tapped: null, km: km };
        }
        if (found && found.has(tapped)) return { kind: 'again', tapped: tapped, km: km };
        return { kind: 'wrong', tapped: tapped, km: km };
    }

    // Une couleur (0 à FILL_PALETTE − 1) par zone, pour que les zones voisines se distinguent : coloriage glouton, deux zones étant voisines si leurs cadres se touchent.
    // Les cadres sont une approximation (ils se touchent parfois sans que les zones se touchent) : la couleur n'est qu'un confort, pas une donnée.
    function colorIndexes(index) {
        var boxes = index.items.map(function (it) {
            var f = index.features.filter(function (x) { return x.properties.id === it.id; })[0];
            return FranceCore.boxOf(f.geometry);
        });
        var order = index.items.map(function (_, i) { return i; }).sort(function (a, b) {
            return (boxes[b][2] - boxes[b][0]) * (boxes[b][3] - boxes[b][1]) - (boxes[a][2] - boxes[a][0]) * (boxes[a][3] - boxes[a][1]);
        });
        var colors = {};
        var used = new Array(FILL_PALETTE).fill(0);
        order.forEach(function (i) {
            var taken = new Set();
            index.items.forEach(function (other, j) {
                if (j === i || colors[other.id] === undefined) return;
                var a = boxes[i], b = boxes[j];
                if (a[0] <= b[2] + 0.05 && b[0] <= a[2] + 0.05 && a[1] <= b[3] + 0.05 && b[1] <= a[3] + 0.05) taken.add(colors[other.id]);
            });
            var choice = -1;
            for (var c = 0; c < FILL_PALETTE && choice < 0; c++) if (!taken.has(c)) choice = c;
            if (choice < 0) choice = used.indexOf(Math.min.apply(null, used));
            colors[index.items[i].id] = choice;
            used[choice]++;
        });
        return colors;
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
            // Un micro-État (`dot`) n'a pas de contour qu'on puisse reconnaître à l'échelle d'un continent : il n'est pas posé en contour, mais reste une fausse réponse possible.
            items.filter(function (it) { return !it.dot; }).some(function (it) {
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
        COUNTRIES: COUNTRIES, CONTINENTS: CONTINENTS, FILL_AREAS: FILL_AREAS, WORLD: WORLD, AREAS: AREAS, FORMS: FORMS, OPTIONS: OPTIONS, makeIndex: makeIndex, generate: generate,
        FILL_MODES: FILL_MODES, FILL_SHARE: FILL_SHARE, FILL_MIN_BUDGET: FILL_MIN_BUDGET, FILL_HINT_AFTER: FILL_HINT_AFTER, FILL_PALETTE: FILL_PALETTE,
        fillBudget: fillBudget, fillTolerance: fillTolerance, dotAt: dotAt, fillQueue: fillQueue, boundsAll: boundsAll, judgeFillTap: judgeFillTap, colorIndexes: colorIndexes,
        // La géométrie est celle de FranceCore.
        contains: FranceCore.contains, distanceToGeometry: FranceCore.distanceToGeometry, featureAt: FranceCore.featureAt, touchPoints: FranceCore.touchPoints,
        frameOf: FranceCore.frameOf, viewBoxOf: FranceCore.viewBoxOf, pathOf: FranceCore.pathOf, distanceKm: FranceCore.distanceKm
    };
});
