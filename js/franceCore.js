// =========================================================================
// === HISTORIAXE — RÉGIONS ET DÉPARTEMENTS DE FRANCE : LOGIQUE PURE (portée, questions, clic sur la carte, tracé) ===
// =========================================================================
//
// Les données viennent de assets/geo/france.json (fiches : 18 régions, 101 départements, préfectures, populations — INSEE via geo.api.gouv.fr) et
// de assets/geo/france-departements.json / france-regions.json (contours : IGN Admin Express, Licence Ouverte Etalab ; scripts/geo/30_build_france.py).
// Ce module ne touche ni au DOM ni au réseau : il se teste (tests/franceCore.test.js). L'écran est dans js/modes/france.js.
//
// SEPT FORMES (FORMS), toutes de dix questions au plus :
//   - « dep_locate » / « reg_locate » : touchez le département (la région) sur la carte. Un clic dans le bon contour vaut 100 points ; à côté, un
//     peu (40 au plus, qui fondent avec la distance au contour : se tromper pour un voisin n'est pas se tromper de région) ;
//   - « dep_shape » / « reg_shape » : un contour en couleur sur la carte de France, quel est ce département (cette région) ? QCM à quatre noms ;
//   - « dep_code » : « Quel département porte le numéro 56 ? » ou « Quel est le numéro de la Haute-Garonne ? » (2A et 2B comprises) ;
//   - « dep_pref » : « Quelle est la préfecture de la Lozère ? » ou « Mende est la préfecture de quel département ? ». Une préfecture n'est pas
//     toujours la plus grande ville (Mende, Privas, Foix) : c'est tout l'intérêt. Paris n'est pas posée (le nom de la ville est celui du département) ;
//   - « dep_region » : « Dans quelle région se trouve le Gers ? » ou « Lequel de ces départements est en Bretagne ? ».
// LA PORTÉE (scope) : « metro » (les 96 départements de métropole : seule portée des jeux de carte, les cinq départements d'outre-mer sont trop
// loin pour tenir sur la même carte), « all » (avec l'outre-mer) ou le code d'une région (« Réviser la Bretagne »).
// LA DIFFICULTÉ borne les départements aux plus peuplés (la population mesure la notoriété, comme dans le Quiz des pays) : facile = 35 %,
// moyen = 65 %, difficile = tous, avec au moins MIN_POOL départements ; et en difficile les fausses réponses sont les voisines les plus proches
// (distance entre les centres). Une région donnée n'est jamais réduite : elle ne compte que quelques départements.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.FranceCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var FORMS = ['dep_locate', 'dep_shape', 'dep_code', 'dep_pref', 'dep_region', 'reg_locate', 'reg_shape'];
    var OPTIONS = 4;
    var POINTS = 100;
    var NEAR_POINTS = 40;
    var NEAR_SCALE_KM = 25;
    var MIN_POOL = 12;
    var SHARE = { easy: 0.35, medium: 0.65, hard: 1 };
    var KM_PER_DEGREE = 111.195;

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

    function distanceKm(a, b) {
        var rad = Math.PI / 180;
        var dLat = (b[1] - a[1]) * rad, dLon = (b[0] - a[0]) * rad;
        var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    // --- L'index ----------------------------------------------------------------------------------------

    // `data` : le contenu de france.json. Renvoie { deps, regs, dep(code), reg(code) }.
    function makeIndex(data) {
        var depMap = new Map(data.departements.map(function (d) { return [d.code, d]; }));
        var regMap = new Map(data.regions.map(function (r) { return [r.code, r]; }));
        return { deps: data.departements, regs: data.regions, dep: function (c) { return depMap.get(c); }, reg: function (c) { return regMap.get(c); } };
    }

    // Une portée valable : la métropole, tout, ou UNE région de métropole. Une région d'outre-mer n'est pas une portée : elle n'a qu'un département
    // (« Métropole et outre-mer » les réunit).
    function scopeValid(index, scope) {
        return scope === 'metro' || scope === 'all' || (!!index.reg(scope) && !index.reg(scope).drom);
    }

    // Les départements d'une portée, bornés par la difficulté (sauf pour une région).
    function pool(index, scope, level) {
        if (!scopeValid(index, scope)) scope = 'metro';
        var deps = index.deps.filter(function (d) {
            return scope === 'all' || (scope === 'metro' ? !d.drom : d.reg === scope);
        });
        if (scope !== 'metro' && scope !== 'all') return deps;
        var share = SHARE[level] || SHARE.medium;
        var size = Math.min(deps.length, Math.max(MIN_POOL, Math.round(deps.length * share)));
        return deps.slice().sort(function (a, b) { return b.pop - a.pop; }).slice(0, size);
    }

    // Les régions d'une portée : celles des départements de la portée.
    function regionsOf(index, scope) {
        var codes = new Set();
        index.deps.forEach(function (d) { if (scope === 'all' || (scope === 'metro' ? !d.drom : d.reg === scope)) codes.add(d.reg); });
        if (scope !== 'metro' && scope !== 'all') return index.regs.filter(function (r) { return r.code === scope; });
        return index.regs.filter(function (r) { return codes.has(r.code); });
    }

    // --- Fausses réponses -----------------------------------------------------------------------------------

    // `count` éléments parmi `candidates` (qui ne contient pas la bonne réponse) : au hasard, ou les plus proches de `answer` en difficile.
    function pick(answer, candidates, count, hard, random) {
        var list = candidates;
        if (hard && answer.c) {
            list = candidates.slice().sort(function (a, b) { return distanceKm(answer.c, a.c) - distanceKm(answer.c, b.c); }).slice(0, count * 2);
        }
        return shuffle(list, random).slice(0, count);
    }

    function withAnswer(item, others, random) {
        return shuffle([item].concat(others), random);
    }

    // --- Les questions --------------------------------------------------------------------------------

    function locateQuestions(items, level, count, random) {
        return shuffle(items, random).slice(0, count).map(function (it) { return { ask: 'locate', level: level, target: it.code, answer: it.code, options: [] }; });
    }

    function shapeQuestions(items, all, level, count, random, hard) {
        var out = [];
        shuffle(items, random).some(function (it) {
            var others = pick(it, all.filter(function (x) { return x.code !== it.code; }), OPTIONS - 1, hard, random);
            if (others.length === OPTIONS - 1) {
                out.push({ ask: 'shape', level: level, target: it.code, answer: it.code, options: withAnswer(it, others, random).map(function (x) { return x.code; }) });
            }
            return out.length >= count;
        });
        return out;
    }

    // « code », « pref » et « region » (départements) : chaque question a un sens (`sub`), tiré tour à tour.
    function depQuestions(form, index, deps, count, random, hard, scope) {
        var out = [];
        var subs = { dep_code: ['c2n', 'n2c'], dep_pref: ['d2p', 'p2d'], dep_region: ['d2r', 'r2d'] }[form];
        var everywhere = index.deps.filter(function (d) { return scope === 'all' || !d.drom; });
        // Les fausses réponses viennent de la portée ; dans une région trop petite pour en fournir trois, de toute la portée nationale.
        var source = deps.length >= OPTIONS ? deps : everywhere;
        var regions = scope === 'all' ? index.regs : index.regs.filter(function (r) { return !r.drom; });
        var items = shuffle(deps, random);
        if (form === 'dep_pref') items = items.filter(function (d) { return normalize(d.pref.n) !== normalize(d.n); });
        items.some(function (d, i) {
            var sub = subs[i % 2];
            var others;
            if (sub === 'd2r') {
                others = pick(index.reg(d.reg), regions.filter(function (r) { return r.code !== d.reg; }), OPTIONS - 1, hard, random);
                if (others.length === OPTIONS - 1) out.push({ ask: form, sub: sub, target: d.code, answer: d.reg, options: withAnswer(index.reg(d.reg), others, random).map(function (r) { return r.code; }) });
            } else if (sub === 'r2d') {
                others = pick(d, everywhere.filter(function (x) { return x.reg !== d.reg; }), OPTIONS - 1, hard, random);
                if (others.length === OPTIONS - 1) out.push({ ask: form, sub: sub, target: d.reg, answer: d.code, options: withAnswer(d, others, random).map(function (x) { return x.code; }) });
            } else {
                others = pick(d, source.filter(function (x) { return x.code !== d.code && normalize(x.pref.n) !== normalize(d.pref.n); }), OPTIONS - 1, hard, random);
                if (others.length === OPTIONS - 1) out.push({ ask: form, sub: sub, target: d.code, answer: d.code, options: withAnswer(d, others, random).map(function (x) { return x.code; }) });
            }
            return out.length >= count;
        });
        return out;
    }

    // `opts` : { scope, level, count, rng }. Renvoie les questions de la forme (au plus `count`).
    function generate(form, index, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var level = o.level || 'medium';
        var scope = scopeValid(index, o.scope) ? o.scope : 'metro';
        var hard = level === 'hard';
        var deps = pool(index, scope, level);
        if (form === 'dep_locate') return locateQuestions(deps.filter(function (d) { return !d.drom; }), 'dep', count, random);
        if (form === 'reg_locate') return locateQuestions(regionsOf(index, 'metro'), 'reg', count, random);
        if (form === 'dep_shape') return shapeQuestions(deps, deps.length >= OPTIONS ? deps : index.deps, 'dep', count, random, hard);
        if (form === 'reg_shape') { var regs = regionsOf(index, scope === 'metro' ? 'metro' : 'all'); return shapeQuestions(regs, regs, 'reg', count, random, hard); }
        if (FORMS.indexOf(form) === -1) return [];
        return depQuestions(form, index, deps, count, random, hard, scope);
    }

    // --- Le clic sur la carte --------------------------------------------------------------------------------

    function polygonsOf(geometry) {
        if (!geometry) return [];
        return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
    }

    function inRing(ring, lon, lat) {
        var inside = false;
        for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
            if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    }

    // Le point est-il dans le contour (les trous exclus) ?
    function contains(geometry, lon, lat) {
        return polygonsOf(geometry).some(function (poly) {
            return inRing(poly[0], lon, lat) && !poly.slice(1).some(function (hole) { return inRing(hole, lon, lat); });
        });
    }

    // Distance (km) du point au bord du contour : 0 dedans. Plan local (équirectangulaire) centré sur le point.
    function distanceToGeometry(geometry, lon, lat) {
        if (contains(geometry, lon, lat)) return 0;
        var cos = Math.cos(lat * Math.PI / 180);
        var best = Infinity;
        polygonsOf(geometry).forEach(function (poly) {
            poly.forEach(function (ring) {
                for (var i = 0; i < ring.length - 1; i++) {
                    var ax = (ring[i][0] - lon) * cos, ay = ring[i][1] - lat, bx = (ring[i + 1][0] - lon) * cos, by = ring[i + 1][1] - lat;
                    var dx = bx - ax, dy = by - ay;
                    var len2 = dx * dx + dy * dy;
                    var t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
                    var px = ax + t * dx, py = ay + t * dy;
                    best = Math.min(best, Math.sqrt(px * px + py * py));
                }
            });
        });
        return best * KM_PER_DEGREE;
    }

    // Le code de la zone qui contient le point (parmi `features`, une FeatureCollection de contours), ou null (en mer, à l'étranger).
    function featureAt(features, lon, lat) {
        for (var i = 0; i < features.length; i++) {
            if (contains(features[i].geometry, lon, lat)) return features[i].properties.id;
        }
        return null;
    }

    // Les points d'un clic : POINTS dans le bon contour, sinon NEAR_POINTS au plus, qui fondent avec la distance au contour.
    function touchPoints(km) {
        return km <= 0 ? POINTS : Math.round(NEAR_POINTS * Math.exp(-km / NEAR_SCALE_KM));
    }

    // --- Le tracé SVG -------------------------------------------------------------------------------------

    function boxOf(geometry) {
        var box = [Infinity, Infinity, -Infinity, -Infinity];
        polygonsOf(geometry).forEach(function (poly) {
            poly[0].forEach(function (p) { box[0] = Math.min(box[0], p[0]); box[1] = Math.min(box[1], p[1]); box[2] = Math.max(box[2], p[0]); box[3] = Math.max(box[3], p[1]); });
        });
        return box;
    }

    // Le cadre qui contient les contours donnés, avec une marge relative : { minLon, maxLon, minLat, maxLat }.
    function frameOf(geometries, margin) {
        var m = margin == null ? 0.08 : margin;
        var box = geometries.map(boxOf).reduce(function (u, b) { return [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])]; }, [Infinity, Infinity, -Infinity, -Infinity]);
        var dx = (box[2] - box[0]) * m, dy = (box[3] - box[1]) * m;
        return { minLon: box[0] - dx, maxLon: box[2] + dx, minLat: box[1] - dy, maxLat: box[3] + dy };
    }

    // La taille du dessin : { w: 1000, h }, à l'échelle de la latitude moyenne du cadre (équirectangulaire).
    function viewBoxOf(frame) {
        var cos = Math.cos((frame.minLat + frame.maxLat) / 2 * Math.PI / 180);
        return { w: 1000, h: Math.round(1000 * (frame.maxLat - frame.minLat) / ((frame.maxLon - frame.minLon) * cos)) };
    }

    // Le chemin SVG d'un contour dans le cadre (anneaux fermés, remplissage « evenodd »).
    function pathOf(geometry, frame) {
        var vb = viewBoxOf(frame);
        var sx = vb.w / (frame.maxLon - frame.minLon), sy = vb.h / (frame.maxLat - frame.minLat);
        function pt(p) { return (Math.round((p[0] - frame.minLon) * sx * 10) / 10) + ',' + (Math.round((frame.maxLat - p[1]) * sy * 10) / 10); }
        var d = '';
        polygonsOf(geometry).forEach(function (poly) { poly.forEach(function (ring) { d += 'M' + ring.map(pt).join('L') + 'Z'; }); });
        return d;
    }

    return {
        FORMS: FORMS, OPTIONS: OPTIONS, POINTS: POINTS, NEAR_POINTS: NEAR_POINTS, MIN_POOL: MIN_POOL, SHARE: SHARE,
        normalize: normalize, distanceKm: distanceKm, makeIndex: makeIndex, scopeValid: scopeValid, pool: pool, regionsOf: regionsOf, generate: generate,
        contains: contains, distanceToGeometry: distanceToGeometry, featureAt: featureAt, touchPoints: touchPoints,
        boxOf: boxOf, frameOf: frameOf, viewBoxOf: viewBoxOf, pathOf: pathOf
    };
});
