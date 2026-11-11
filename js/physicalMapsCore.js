// =========================================================================
// === LA CARTE PHYSIQUE DU MONDE — LOGIQUE PURE (distance à une forme, points, tirage) ===
// =========================================================================
// Une carte physique n'a pas de « points » à viser : un fleuve est une ligne, un désert ou une mer une surface. Ce module dit donc, pour un repère
// posé sur la carte, À QUELLE DISTANCE il est d'une FORME (ligne ou polygone GeoJSON), et ce que cela vaut en points. Il ne touche ni au DOM ni à la
// carte : il se teste (tests/physicalMapsCore.test.js). L'écran est dans js/app/physical-maps.js ; les données (assets/geo/physical.json, générées par
// scripts/geo/20_build_physical.py à partir de Natural Earth, domaine public) sont lues par l'écran.
//
// LA DISTANCE. À l'intérieur d'un polygone : 0. Sinon, la distance au bord le plus proche (pour une ligne : au segment le plus proche), en km, sur un plan
// local centré sur le repère (équirectangulaire : exact à quelques pour cent près aux échelles jouées, et sans trigonométrie lourde par segment).
// LA TOLÉRANCE. Un fleuve fait un pixel de large sur la carte du monde : on ne reproche rien à qui le touche « à peu près » (30 km), de même pour un canal (15 km) et
// pour un détroit (20 km : Gibraltar ne fait que 14 km de large).
// LES POINTS. 100 × exp(−d / D), D dépendant du genre : 37 points à D km. Un désert se rate de plus loin qu'un détroit.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.PhysicalMapsCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var KM_PER_DEGREE = 111.195;

    // Les genres, dans l'ordre des puces de l'écran. `scale` : D (km) du barème ; `tol` : la tolérance (km).
    var KINDS = [
        { id: 'sea', plural: 'Mers et océans', singular: 'mer', icon: '🌊', color: '#0e7490', scale: 450, tol: 0 },
        { id: 'strait', plural: 'Détroits', singular: 'détroit', icon: '↔️', color: '#c026d3', scale: 160, tol: 20 },
        { id: 'canal', plural: 'Canaux', singular: 'canal', icon: '🚢', color: '#dc2626', scale: 120, tol: 15 },
        { id: 'river', plural: 'Fleuves', singular: 'fleuve', icon: '🏞️', color: '#1d4ed8', scale: 250, tol: 30 },
        { id: 'lake', plural: 'Lacs', singular: 'lac', icon: '💧', color: '#0891b2', scale: 200, tol: 0 },
        { id: 'desert', plural: 'Déserts', singular: 'désert', icon: '🏜️', color: '#c2410c', scale: 350, tol: 0 },
        { id: 'mountain', plural: 'Montagnes', singular: 'montagne', icon: '⛰️', color: '#7e22ce', scale: 280, tol: 0 },
        { id: 'plateau', plural: 'Plateaux', singular: 'plateau', icon: '🏔️', color: '#a16207', scale: 350, tol: 0 },
        { id: 'volcano', plural: 'Volcans', singular: 'volcan', icon: '🌋', color: '#ea580c', scale: 200, tol: 30 },
        { id: 'peak', plural: 'Sommets', singular: 'sommet', icon: '🗻', color: '#be123c', scale: 200, tol: 30 },
        { id: 'island', plural: 'Îles et archipels', singular: 'île', icon: '🏝️', color: '#0d9488', scale: 250, tol: 20 },
        { id: 'peninsula', plural: 'Péninsules', singular: 'péninsule', icon: '🧭', color: '#4d7c0f', scale: 350, tol: 0 },
        { id: 'pass', plural: 'Cols', singular: 'col', icon: '🛤️', color: '#475569', scale: 150, tol: 25 },
        { id: 'forest', plural: 'Forêts', singular: 'forêt', icon: '🌲', color: '#15803d', scale: 400, tol: 0 }
    ];
    var OCEAN_SCALE_KM = 1500;     // un océan est si vaste que 450 km n'y suffisent pas
    var ROUNDS = 10;
    // Seuils des commentaires : « exact » (dedans ou dans la tolérance), « proche » (au moins 60 points), « loin ».
    var CLOSE_POINTS = 60;
    // Poids du tirage par niveau : les très connus reviennent plus souvent que les difficiles.
    var TIER_WEIGHT = { 1: 3, 2: 2, 3: 1 };

    function kindById(id) {
        for (var i = 0; i < KINDS.length; i++) if (KINDS[i].id === id) return KINDS[i];
        return null;
    }

    // --- Géométrie ------------------------------------------------------------------------------------------
    function ringContains(ring, x, y) {
        var inside = false;
        for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            var xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
            if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    }

    function polygonsOf(geometry) {
        if (geometry.type === 'Polygon') return [geometry.coordinates];
        if (geometry.type === 'MultiPolygon') return geometry.coordinates;
        return [];
    }

    function pointsOf(geometry) {
        if (geometry.type === 'Point') return [geometry.coordinates];
        if (geometry.type === 'MultiPoint') return geometry.coordinates;
        return [];
    }

    function linesOf(geometry) {
        if (geometry.type === 'LineString') return [geometry.coordinates];
        if (geometry.type === 'MultiLineString') return geometry.coordinates;
        return [];
    }

    // Le repère [lon, lat] est-il dans un polygone (un trou compte pour dehors) ?
    function contains(geometry, lon, lat) {
        return polygonsOf(geometry).some(function (rings) {
            return ringContains(rings[0], lon, lat) && !rings.slice(1).some(function (hole) { return ringContains(hole, lon, lat); });
        });
    }

    // Le point de la polyligne le plus proche de (lon, lat), sur le plan local : { km, point }.
    function nearestOnPath(path, lon, lat, best) {
        var cosLat = Math.cos(lat * Math.PI / 180);
        for (var i = 0; i < path.length - 1; i++) {
            var ax = (path[i][0] - lon) * cosLat, ay = path[i][1] - lat;
            var bx = (path[i + 1][0] - lon) * cosLat, by = path[i + 1][1] - lat;
            var dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy;
            var u = n === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / n));
            var px = ax + u * dx, py = ay + u * dy;
            var d = Math.sqrt(px * px + py * py) * KM_PER_DEGREE;
            if (d < best.km) {
                best.km = d;
                best.point = [lon + px / (cosLat || 1e-9), lat + py];
            }
        }
        return best;
    }

    // La distance (km) du repère à la forme, et le point de la forme le plus proche. 0 (et le repère lui-même) à l'intérieur d'un polygone.
    function distanceTo(geometry, lon, lat) {
        if (contains(geometry, lon, lat)) return { km: 0, point: [lon, lat] };
        var best = { km: Infinity, point: null };
        polygonsOf(geometry).forEach(function (rings) {
            rings.forEach(function (ring) { nearestOnPath(ring, lon, lat, best); });
        });
        linesOf(geometry).forEach(function (line) { nearestOnPath(line, lon, lat, best); });
        // Un sommet : un point ; on le traite comme un segment de longueur nulle.
        pointsOf(geometry).forEach(function (p) { nearestOnPath([p, p], lon, lat, best); });
        return best;
    }

    // --- Points ---------------------------------------------------------------------------------------------
    function scaleKm(item) {
        if (item.s === 'océan') return OCEAN_SCALE_KM;
        var kind = kindById(item.k);
        return kind ? kind.scale : 300;
    }

    function toleranceKm(item) {
        var kind = kindById(item.k);
        return kind ? kind.tol : 0;
    }

    // Le verdict d'un repère posé : la distance brute, la distance comptée (tolérance retirée), les points (0 à 100), le jugement.
    function judge(item, lon, lat) {
        var near = distanceTo(item.g, lon, lat);
        var counted = Math.max(0, near.km - toleranceKm(item));
        var points = Math.round(100 * Math.exp(-counted / scaleKm(item)));
        var verdict = counted === 0 ? 'exact' : (points >= CLOSE_POINTS ? 'close' : 'far');
        return { km: near.km, counted: counted, points: points, verdict: verdict, nearest: near.point };
    }

    function formatKm(km) {
        if (km < 1) return 'moins de 1 km';
        if (km < 100) return Math.round(km) + ' km';
        return String(Math.round(km / 10) * 10).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' km';
    }

    // --- Vivier et tirage -----------------------------------------------------------------------------------
    // Les éléments d'un ou plusieurs genres (liste vide ou absente : tous).
    function pool(items, kindIds) {
        if (!kindIds || kindIds.length === 0) return items.slice();
        return items.filter(function (it) { return kindIds.indexOf(it.k) !== -1; });
    }

    // `count` éléments distincts, tirés avec le poids de leur niveau. `rng` : () => [0, 1[ (injectable, pour les tests).
    function draw(items, count, rng, shuffleOnly) {
        if (shuffleOnly) {
            // Les éléments sont déjà choisis (révision) : on les mélange seulement, pour que l'ordre ne trahisse pas leur niveau.
            var all = items.slice(0, count);
            for (var k = all.length - 1; k > 0; k--) {
                var j = Math.floor(rng() * (k + 1));
                var tmp = all[k]; all[k] = all[j]; all[j] = tmp;
            }
            return all;
        }
        var rest = items.slice(), out = [];
        while (out.length < count && rest.length) {
            var total = rest.reduce(function (s, it) { return s + (TIER_WEIGHT[it.t] || 1); }, 0);
            var r = rng() * total, i = 0;
            for (; i < rest.length - 1; i++) {
                r -= TIER_WEIGHT[rest[i].t] || 1;
                if (r < 0) break;
            }
            out.push(rest.splice(i, 1)[0]);
        }
        return out;
    }

    // L'article de la question : « Où est le Nil ? » — on ne le devine pas, le nom est dit tel qu'il est écrit : « Où se trouve : Nil ? »
    function capitalize(name) {
        return name.charAt(0).toUpperCase() + name.slice(1);
    }

    // Les éléments dont la forme contient le repère, du plus petit au plus grand : sert à choisir, au toucher, parmi des surfaces qui se
    // recouvrent (le Sahara contient le désert de Libye). Les lignes et les points (fleuves, canaux, sommets) passent devant : elles sont plus difficiles à toucher.
    function boxArea(item) {
        return (item.b[2] - item.b[0]) * (item.b[3] - item.b[1]);
    }

    function hitOrder(items) {
        return items.slice().sort(function (a, b) {
            var thin = function (g) { return g.type.indexOf('Line') === 0 || g.type.indexOf('Point') === 0 ? 0 : 1; };
            var la = thin(a.g), lb = thin(b.g);
            return la - lb || boxArea(a) - boxArea(b);
        });
    }

    // --- Fiches enrichies (assets/geo/physical-facts.json, rédigé à la main) ---------------------------------
    // Les champs d'une fiche, dans l'ordre d'affichage, selon le genre : [clé, libellé]. `n` (« À retenir ») est un texte libre, à part.
    var FACT_FIELDS = {
        river: [['len', 'Longueur'], ['src', 'Source'], ['mouth', 'Embouchure'], ['cty', 'Pays traversés']],
        sea: [['area', 'Superficie'], ['depth', 'Profondeur maximale'], ['cty', 'Pays riverains']],
        strait: [['link', 'Relie'], ['w', 'Largeur'], ['cty', 'Pays riverains']],
        canal: [['len', 'Longueur'], ['year', 'Ouverture'], ['link', 'Relie'], ['cty', 'Pays']],
        lake: [['area', 'Superficie'], ['depth', 'Profondeur maximale'], ['cty', 'Pays riverains']],
        desert: [['type', 'Type'], ['area', 'Superficie'], ['cty', 'Pays']],
        mountain: [['top', 'Point culminant'], ['len', 'Longueur'], ['cty', 'Pays']],
        plateau: [['alt', 'Altitude moyenne'], ['area', 'Superficie'], ['cty', 'Pays']],
        peak: [['ele', 'Altitude'], ['rng', 'Massif'], ['cty', 'Pays'], ['first', 'Première ascension']],
        volcano: [['ele', 'Altitude'], ['type', 'Type'], ['cty', 'Pays'], ['last', 'Éruption marquante']],
        forest: [['type', 'Type'], ['area', 'Superficie'], ['cty', 'Pays']],
        island: [['area', 'Superficie'], ['top', 'Point culminant'], ['cty', 'Pays']],
        peninsula: [['area', 'Superficie'], ['cty', 'Pays']],
        pass: [['ele', 'Altitude'], ['rng', 'Massif'], ['link', 'Relie'], ['cty', 'Pays']]
    };

    // Les lignes { label, value } d'une fiche, dans l'ordre du genre, sans les champs absents. `fact` : l'entrée de physical-facts.json (ou rien).
    function factRows(item, fact) {
        if (!fact) return [];
        return (FACT_FIELDS[item.k] || []).filter(function (f) { return fact[f[0]]; }).map(function (f) { return { label: f[1], value: fact[f[0]] }; });
    }

    // --- Récompenses : records, XP, trophées -----------------------------------------------------------------
    // Même esprit que le Quiz des pays (js/geoQuizSessionCore.js) : le meilleur score de chaque SÉLECTION de catégories (dix manches sur les seuls
    // fleuves ne se comparent pas à dix manches sur tout), les dernières parties, un cinquième des points en XP, des trophées.
    var HISTORY_MAX = 30;

    // La clé d'une sélection : « all » si tout (ou rien) est coché, sinon les genres triés, joints par « + ».
    function configKey(kindIds) {
        var ids = (kindIds || []).filter(function (id, i, all) { return kindById(id) && all.indexOf(id) === i; }).sort();
        return ids.length === 0 || ids.length === KINDS.length ? 'all' : ids.join('+');
    }

    function emptyState() {
        return { v: 1, best: {}, history: [], games: 0, exact: 0, items: {} };
    }

    function normalizeState(raw) {
        var out = emptyState();
        if (!raw || typeof raw !== 'object') return out;
        if (raw.best && typeof raw.best === 'object') {
            Object.keys(raw.best).forEach(function (k) {
                var e = raw.best[k];
                if (e && typeof e.score === 'number' && e.score > 0) out.best[k] = { score: Math.floor(e.score), at: typeof e.at === 'number' ? e.at : 0 };
            });
        }
        if (Array.isArray(raw.history)) {
            out.history = raw.history.filter(function (g) { return g && typeof g.at === 'number' && typeof g.score === 'number'; }).slice(0, HISTORY_MAX);
        }
        // La maîtrise : par élément, le nombre de manches (n), de bien placées (ok), l'instant de la dernière et les RUN_MAX dernières (« 1 » bien placé).
        if (raw.items && typeof raw.items === 'object') {
            Object.keys(raw.items).forEach(function (id) {
                var e = raw.items[id];
                if (e && e.n > 0 && typeof e.run === 'string' && /^[01]+$/.test(e.run)) {
                    out.items[id] = { n: Math.floor(e.n), ok: Math.max(0, Math.min(Math.floor(e.n), Math.floor(e.ok) || 0)), last: typeof e.last === 'number' ? e.last : 0, run: e.run.slice(-RUN_MAX) };
                }
            });
        }
        out.games = raw.games > 0 ? Math.floor(raw.games) : 0;
        out.exact = raw.exact > 0 ? Math.floor(raw.exact) : 0;
        return out;
    }

    // Enregistre une partie { at, key, score, exact, total }. Renvoie { state, isRecord, previous }.
    function recordGame(state, game) {
        var next = normalizeState(state);
        var previous = next.best[game.key] || null;
        var isRecord = game.score > 0 && (!previous || game.score > previous.score);
        if (isRecord) next.best[game.key] = { score: game.score, at: game.at };
        next.history.unshift({ at: game.at, key: game.key, score: game.score, exact: game.exact, total: game.total });
        next.history = next.history.slice(0, HISTORY_MAX);
        next.games += 1;
        next.exact += game.exact || 0;
        return { state: next, isRecord: isRecord, previous: previous };
    }

    // L'XP d'une partie : un cinquième des points, comme le Quiz des pays (200 au plus pour dix manches) ; moitié moins pour une révision.
    function xpFor(score, opts) {
        var base = Math.min(300, Math.max(0, Math.round(score / 5)));
        return opts && opts.review ? Math.round(base / 2) : base;
    }

    // --- Maîtrise par élément (même règle que les pays du Quiz des pays) ------------------------------------
    // Une manche est « réussie » à partir de CLOSE_POINTS : dans l'élément, sur son tracé, ou tout près. Un élément est :
    // « new » (jamais vu), « weak » (à revoir : la dernière manche ratée, ou moins de la moitié de réussite sur les dernières),
    // « mastered » (au moins 3 manches, 80 % de réussite et la dernière réussie) ou « learning » (en cours).
    var RUN_MAX = 5;

    function trackRound(state, id, ok, now) {
        var next = normalizeState(state);
        var c = next.items[id] || { n: 0, ok: 0, last: 0, run: '' };
        next.items[id] = { n: c.n + 1, ok: c.ok + (ok ? 1 : 0), last: typeof now === 'number' ? now : Date.now(), run: (c.run + (ok ? '1' : '0')).slice(-RUN_MAX) };
        return next;
    }

    function masteryOf(entry) {
        if (!entry || !entry.run) return 'new';
        var right = entry.run.split('').filter(function (r) { return r === '1'; }).length;
        var share = right / entry.run.length;
        var lastOk = entry.run.charAt(entry.run.length - 1) === '1';
        if (!lastOk || share < 0.5) return 'weak';
        if (entry.run.length >= 3 && share >= 0.8) return 'mastered';
        return 'learning';
    }

    // Le nombre d'éléments de `items` par niveau de maîtrise.
    function masteryCounts(state, items) {
        var s = normalizeState(state);
        var out = { mastered: 0, learning: 0, weak: 0, new: 0, total: items.length };
        items.forEach(function (it) { out[masteryOf(s.items[it.id])]++; });
        return out;
    }

    // Les `count` éléments à réviser en premier : à revoir (les plus ratés, puis les plus anciens), en cours (les plus anciens), nouveaux (les plus
    // connus d'abord), puis maîtrisés (les plus anciens) pour compléter. `rng` départage les nouveaux de même niveau. Renvoie des éléments de `items`.
    function weakTargets(state, items, count, rng) {
        var s = normalizeState(state);
        var order = { weak: 0, learning: 1, new: 2, mastered: 3 };
        var rand = rng || Math.random;
        var ranked = items.map(function (it) {
            var e = s.items[it.id];
            return { it: it, level: order[masteryOf(e)], share: e ? e.ok / e.n : 0, last: e ? e.last : 0, tie: rand() };
        });
        ranked.sort(function (a, b) {
            return a.level - b.level || (a.level === 0 ? a.share - b.share : 0) || (a.level === 2 ? a.it.t - b.it.t : 0) || a.last - b.last || a.tie - b.tie;
        });
        return ranked.slice(0, count).map(function (r) { return r.it; });
    }

    // Les trophées qu'une partie fait gagner. `info` : { score, total, key, games } (games : parties jouées, celle-ci comprise).
    function badgesEarned(info) {
        var out = [];
        if (info.games >= 10) out.push('relief_explorateur');
        if (info.total >= ROUNDS && info.score >= 900) out.push('relief_precis');
        if (info.total >= ROUNDS && info.key === 'all' && info.score >= 700) out.push('relief_complet');
        if (info.mastered >= 50) out.push('relief_maitre');
        return out;
    }

    return {
        KINDS: KINDS, ROUNDS: ROUNDS, CLOSE_POINTS: CLOSE_POINTS, OCEAN_SCALE_KM: OCEAN_SCALE_KM,
        kindById: kindById, contains: contains, distanceTo: distanceTo, scaleKm: scaleKm, toleranceKm: toleranceKm, judge: judge,
        formatKm: formatKm, pool: pool, draw: draw, capitalize: capitalize, hitOrder: hitOrder, boxArea: boxArea,
        FACT_FIELDS: FACT_FIELDS, factRows: factRows,
        RUN_MAX: RUN_MAX, trackRound: trackRound, masteryOf: masteryOf, masteryCounts: masteryCounts, weakTargets: weakTargets, pointsOf: pointsOf,
        HISTORY_MAX: HISTORY_MAX, configKey: configKey, emptyState: emptyState, normalizeState: normalizeState, recordGame: recordGame, xpFor: xpFor, badgesEarned: badgesEarned
    };
}));
