// =========================================================================
// === HISTORIAXE — SILHOUETTES DE PAYS : LOGIQUE PURE (contour, questions) ===
// =========================================================================
//
// Deux jeux sur les contours de assets/geo/countries.json (Natural Earth, domaine public), sans aucun nom ni aucune frontière voisine :
//   - « name » : un contour noir, quel est ce pays ? (QCM à quatre réponses) ;
//   - « bigger » : deux contours, lequel est le plus étendu ? Chaque contour REMPLIT SA CASE : à la même échelle, la taille à l'écran donnerait la
//     réponse à qui ne connaît rien à la géographie. L'écran ne montre l'échelle réelle (sharedSide : le même cadre pour les deux) qu'après la
//     réponse, et corrige la fausse idée des cartes du monde, dont la projection étire les hautes latitudes (le Groenland paraît aussi grand
//     que l'Afrique) : chaque pays est dessiné à plat, en kilomètres. Deux pays ne sont opposés que si l'un a au moins MIN_RATIO fois la
//     superficie de l'autre (champ `area` de assets/geo/countries-facts.json) : les chiffres divergent selon les sources, un écart faible ne se tranche pas.
//
// LE CONTOUR. On ne dessine que la partie principale : un archipel lointain ou un territoire d'outre-mer (la Guyane pour la France, l'Alaska
// pour les États-Unis) changerait la silhouette qu'on cherche à reconnaître. Un polygone est gardé s'il fait au moins KEEP_SHARE du plus grand
// (les petites îles disparaissent), et un pays à territoire lointain a une fenêtre (WINDOWS). Le dessin est en kilomètres (projection
// équirectangulaire corrigée de la latitude moyenne), centré sur son cadre ; l'antiméridien est recollé (Russie, Fidji).
//
// QUELS PAYS. Ni territoire dépendant ni entité contestée, ni l'Antarctique, au moins MIN_AREA km² (plus petit, le contour ne se reconnaît
// plus à l'écran), et un contour assez plein (MIN_FILL) : les Bahamas, le Cap-Vert ou le Vanuatu ne sont que des points dans un grand cadre. Ce module ne touche ni au DOM ni au réseau : il se teste (tests/silhouetteCore.test.js). L'écran est dans js/modes/geogames.js.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.SilhouetteCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var KM_PER_DEGREE = 111.195;
    var KEEP_SHARE = 0.03;          // un polygone est gardé s'il fait au moins 3 % du plus grand
    var MIN_AREA = 3000;            // km² : en dessous, le contour est un point
    var MIN_FILL = 0.1;             // part de terre dans le cadre du dessin : en dessous, c'est un semis d'îles qu'on ne reconnaît pas
    var MIN_RATIO = 1.6;            // « bigger » : l'un au moins 1,6 fois l'autre
    var OPTIONS = 4;
    var POINTS = 100;
    var EXCLUDED_STATUS = ['territoire', 'contesté'];
    // Les pays dont les territoires lointains sont écartés : [ouest, sud, est, nord] ; un polygone est gardé si son centre y est.
    var WINDOWS = {
        FRA: [-10, 40, 12, 52],       // la métropole et la Corse, sans la Guyane ni les Antilles
        USA: [-130, 23, -60, 50],     // les 48 États contigus, sans l'Alaska ni Hawaï
        NLD: [3, 50, 8, 54],          // les Pays-Bas d'Europe
        DNK: [7, 54, 16, 58],         // le Danemark d'Europe, sans le Groenland
        PRT: [-10, 36, -6, 43],       // le Portugal continental
        ESP: [-10, 35, 5, 44]         // l'Espagne continentale et les Baléares
    };

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function polygonsOf(geometry) {
        if (!geometry) return [];
        if (geometry.type === 'Polygon') return [geometry.coordinates];
        if (geometry.type === 'MultiPolygon') return geometry.coordinates;
        return [];
    }

    // Surface approchée d'un polygone, en degrés carrés (anneau extérieur, latitude corrigée) : sert à comparer des polygones d'un même pays.
    function planarArea(polygon) {
        var ring = polygon[0] || [];
        var sum = 0;
        var cos = 1;
        if (ring.length) {
            var lat = 0;
            ring.forEach(function (p) { lat += p[1]; });
            cos = Math.cos(lat / ring.length * Math.PI / 180);
        }
        for (var i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
        return Math.abs(sum) / 2 * cos;
    }

    function centerOf(polygon) {
        var ring = polygon[0] || [];
        var x = 0, y = 0;
        ring.forEach(function (p) { x += p[0]; y += p[1]; });
        return ring.length ? [x / ring.length, y / ring.length] : [0, 0];
    }

    // Les polygones qui forment la silhouette : les plus grands, dans la fenêtre du pays s'il en a une.
    function mainPolygons(geometry, id) {
        var polys = polygonsOf(geometry);
        var win = WINDOWS[id];
        if (win) {
            var inside = polys.filter(function (p) {
                var c = centerOf(p);
                return c[0] >= win[0] && c[0] <= win[2] && c[1] >= win[1] && c[1] <= win[3];
            });
            if (inside.length) polys = inside;
        }
        var biggest = 0;
        polys.forEach(function (p) { biggest = Math.max(biggest, planarArea(p)); });
        return polys.filter(function (p) { return planarArea(p) >= biggest * KEEP_SHARE; });
    }

    function round1(n) { return Math.round(n * 10) / 10; }

    // Le dessin d'un pays : { d (chemin SVG, en km, centré sur (0, 0)), w, h (largeur et hauteur du cadre, en km), fill (la part de terre dans le
    // cadre, de 0 à 1) }, ou null sans contour.
    function shapeOf(geometry, id) {
        var polys = mainPolygons(geometry, id);
        if (!polys.length) return null;
        var biggest = polys[0];
        polys.forEach(function (p) { if (planarArea(p) > planarArea(biggest)) biggest = p; });
        var lon0 = centerOf(biggest)[0];
        var rings = [];
        var minLat = Infinity, maxLat = -Infinity;
        polys.forEach(function (p) {
            p.forEach(function (ring, r) {
                var pts = ring.map(function (pt) {
                    var lon = lon0 + ((pt[0] - lon0 + 540) % 360 + 360) % 360 - 180;
                    minLat = Math.min(minLat, pt[1]); maxLat = Math.max(maxLat, pt[1]);
                    return [lon, pt[1]];
                });
                pts.isHole = r > 0;
                rings.push(pts);
            });
        });
        var lat0 = (minLat + maxLat) / 2;
        var cos = Math.cos(lat0 * Math.PI / 180);
        var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        var projected = rings.map(function (pts) {
            return pts.map(function (pt) {
                var x = (pt[0] - lon0) * cos * KM_PER_DEGREE;
                var y = -(pt[1] - lat0) * KM_PER_DEGREE;
                minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
                return [x, y];
            });
        });
        var cx = (minX + maxX) / 2;
        var cy = (minY + maxY) / 2;
        var land = 0;
        projected.forEach(function (pts, i) {
            if (rings[i].isHole) return;
            var sum = 0;
            for (var k = 0; k < pts.length - 1; k++) sum += pts[k][0] * pts[k + 1][1] - pts[k + 1][0] * pts[k][1];
            land += Math.abs(sum) / 2;
        });
        var frame = (maxX - minX) * (maxY - minY);
        var d = projected.map(function (pts) {
            return 'M' + pts.map(function (p) { return round1(p[0] - cx) + ',' + round1(p[1] - cy); }).join('L') + 'Z';
        }).join('');
        return { d: d, w: round1(maxX - minX), h: round1(maxY - minY), fill: frame > 0 ? land / frame : 0 };
    }

    // Le côté (en km) du cadre carré qui contient les dessins donnés : avec un seul dessin, il le remplit ; avec deux, le même cadre pour les deux, donc la même échelle.
    function sharedSide(shapes) {
        var side = 0;
        shapes.forEach(function (s) { if (s) side = Math.max(side, s.w, s.h); });
        return Math.ceil(side * 1.08);
    }

    // Un pays peut-il être posé en silhouette ? `geometries` : Map identifiant → géométrie (le contour de assets/geo/countries.json).
    function isEligible(country, geometries) {
        if (!country || !country.id) return false;
        if (EXCLUDED_STATUS.indexOf(country.st) !== -1) return false;
        if (country.cont === 'Antarctique') return false;
        if (typeof country.area !== 'number' || country.area < MIN_AREA) return false;
        var shape = geometries && geometries.get(country.id) ? shapeOf(geometries.get(country.id), country.id) : null;
        return !!shape && shape.fill >= MIN_FILL;
    }

    function eligiblePool(pool, geometries) {
        return pool.filter(function (c) { return isEligible(c, geometries); });
    }

    // Les autres réponses d'un QCM : au hasard, ou de la même région (continent puis sous-région) en difficulté « hard ».
    function distractors(target, pool, difficulty, random) {
        var others = pool.filter(function (c) { return c.id !== target.id; });
        var picked = [];
        if (difficulty === 'hard') {
            var tiers = [
                others.filter(function (c) { return c.sub && c.sub === target.sub; }),
                others.filter(function (c) { return c.cont === target.cont; })
            ];
            tiers.forEach(function (tier) {
                shuffle(tier, random).forEach(function (c) {
                    if (picked.length < OPTIONS - 1 && picked.indexOf(c) === -1) picked.push(c);
                });
            });
        }
        shuffle(others, random).forEach(function (c) {
            if (picked.length < OPTIONS - 1 && picked.indexOf(c) === -1) picked.push(c);
        });
        return picked;
    }

    // « Quel est ce pays ? » : { ask: 'name', target, options: [ids, dans le désordre] }. `pool` : les pays de la partie (déjà filtrés).
    function nameQuestions(pool, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var out = [];
        shuffle(pool, random).some(function (target) {
            var others = distractors(target, pool, o.difficulty, random);
            if (others.length === OPTIONS - 1) {
                out.push({ ask: 'name', target: target.id, options: shuffle([target].concat(others), random).map(function (c) { return c.id; }) });
            }
            return out.length >= count;
        });
        return out;
    }

    // « Lequel est le plus étendu ? » : { ask: 'bigger', options: [id, id], answer }. Un pays n'est posé qu'une fois par partie.
    function biggerQuestions(pool, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var out = [];
        var used = new Set();
        var order = shuffle(pool, random);
        for (var i = 0; i < order.length && out.length < count; i++) {
            var a = order[i];
            if (used.has(a.id)) continue;
            // Le partenaire : le premier pays libre dont la superficie est assez différente (au hasard parmi eux).
            var partners = shuffle(order, random).filter(function (b) {
                if (b.id === a.id || used.has(b.id)) return false;
                var hi = Math.max(a.area, b.area), lo = Math.min(a.area, b.area);
                return hi / lo >= MIN_RATIO && (o.difficulty !== 'hard' || hi / lo <= 4);
            });
            if (!partners.length) continue;
            var b = partners[0];
            used.add(a.id); used.add(b.id);
            var pair = shuffle([a, b], random);
            out.push({ ask: 'bigger', options: pair.map(function (c) { return c.id; }), answer: (a.area > b.area ? a : b).id });
        }
        return out;
    }

    function generate(form, pool, opts) {
        return form === 'bigger' ? biggerQuestions(pool, opts) : nameQuestions(pool, opts);
    }

    return {
        FORMS: ['name', 'bigger'], POINTS: POINTS, OPTIONS: OPTIONS, MIN_AREA: MIN_AREA, MIN_FILL: MIN_FILL, MIN_RATIO: MIN_RATIO, WINDOWS: WINDOWS,
        polygonsOf: polygonsOf, mainPolygons: mainPolygons, shapeOf: shapeOf, sharedSide: sharedSide,
        isEligible: isEligible, eligiblePool: eligiblePool, distractors: distractors,
        nameQuestions: nameQuestions, biggerQuestions: biggerQuestions, generate: generate
    };
});
