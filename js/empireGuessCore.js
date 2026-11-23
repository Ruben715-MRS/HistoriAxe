// =========================================================================
// === HISTORIAXE — DEVINE L'EMPIRE : LOGIQUE PURE (cadre, tracé SVG, questions) ===
// =========================================================================
//
// Deux jeux sur les Cartes historiques (js/historyMapsCore.js : empires et civilisations, un instantané daté par carte) :
//   - « who » : une zone colorée sur une carte muette, sans légende : quel empire (ou quelle civilisation) est-ce ? QCM à quatre réponses ;
//   - « order » : trois ou quatre instantanés d'un même empire, dans le désordre : à remettre du plus ancien au plus récent.
// Les contours sont tracés à la main et approximatifs (voir historyMapsCore) : ils servent à RECONNAÎTRE une forme, jamais à la mesurer.
// Ce module ne touche ni au DOM ni au réseau : il se teste (tests/empireGuessCore.test.js). L'écran est dans js/modes/geogames.js.
//
// LE CADRE. La carte se cadre sur l'empire (ou sur l'ensemble de ses instantanés pour « order », afin que les cartes se comparent à la même
// échelle), avec une marge, une taille minimale (l'Égypte ne doit pas remplir l'écran) et un rapport largeur/hauteur raisonnable. Le tracé
// est équirectangulaire, la largeur corrigée de la latitude moyenne.
// LA MER. Les contours « peuvent déborder sur la mer » : l'écran recouvre la mer d'un masque (assets/geo/sea.json, des morceaux de mer) ; on
// ne trace ici que les morceaux qui touchent le cadre.
//
// LES QUESTIONS « who ». Une carte ne se confond pas avec celle d'un autre : un candidat est écarté si son cadre recouvre celui de l'empire à
// plus de MAX_OVERLAP, tous instantanés confondus (l'Empire romain et l'Empire byzantin se recouvrent en Méditerranée). Facile : la carte de
// l'apogée, des candidats au hasard ; moyen : un instantané au hasard ; difficile : un instantané au hasard, des candidats de la même
// époque (apogées à moins de ERA_SPAN ans).
// LES QUESTIONS « order ». Les instantanés choisis sont séparés d'au moins MIN_GAP ans, et un empire n'est posé qu'une fois par partie.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.EmpireGuessCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var OPTIONS = 4;
    var POINTS = 100;
    var MARGIN = 0.18;
    var MAX_MARGIN = 14;        // degrés, de chaque côté
    var MIN_SPAN = 26;          // degrés : un cadre n'est jamais plus petit
    var MIN_ASPECT = 0.62;      // largeur / hauteur
    var MAX_ASPECT = 1.8;
    var MAX_OVERLAP = 0.6;
    var ERA_SPAN = 700;
    var MIN_GAP = 20;
    var ORDER_SIZE = { easy: 3, medium: 3, hard: 4 };
    var VIEW_WIDTH = 1000;

    function shuffle(list, random) {
        var a = list.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function round1(n) { return Math.round(n * 10) / 10; }

    // « -753 » → « 753 av. J.-C. » ; « 1789 » → « 1789 ».
    function formatYear(year) {
        return year < 0 ? (-year) + ' av. J.-C.' : String(year);
    }

    // --- Cadres -------------------------------------------------------------------------------------

    function snapshotBox(snapshot) {
        var box = [Infinity, Infinity, -Infinity, -Infinity];
        snapshot.zones.forEach(function (zone) {
            zone.ring.forEach(function (p) {
                box[0] = Math.min(box[0], p[0]); box[1] = Math.min(box[1], p[1]);
                box[2] = Math.max(box[2], p[0]); box[3] = Math.max(box[3], p[1]);
            });
        });
        return box;
    }

    function unionBox(boxes) {
        return boxes.reduce(function (u, b) {
            return [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])];
        }, [Infinity, Infinity, -Infinity, -Infinity]);
    }

    // Le cadre qui contient les instantanés donnés : { minLon, maxLon, minLat, maxLat }.
    function frameOf(snapshots) {
        var box = unionBox(snapshots.map(snapshotBox));
        var cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
        // La marge est proportionnelle, mais plafonnée : un empire qui fait le tour du monde n'a pas besoin de 80° de mer de chaque côté.
        var w = Math.max((box[2] - box[0]) + 2 * Math.min((box[2] - box[0]) * MARGIN, MAX_MARGIN), MIN_SPAN);
        var h = Math.max((box[3] - box[1]) + 2 * Math.min((box[3] - box[1]) * MARGIN, MAX_MARGIN), MIN_SPAN);
        var cos = Math.cos(Math.max(-80, Math.min(80, cy)) * Math.PI / 180);
        var aspect = w * cos / h;
        if (aspect > MAX_ASPECT) h = w * cos / MAX_ASPECT;
        else if (aspect < MIN_ASPECT) w = h * MIN_ASPECT / cos;
        return { minLon: cx - w / 2, maxLon: cx + w / 2, minLat: Math.max(-88, cy - h / 2), maxLat: Math.min(88, cy + h / 2) };
    }

    // La taille du dessin : { w: 1000, h } (le viewBox de l'SVG), à l'échelle de la latitude moyenne du cadre.
    function viewBoxOf(frame) {
        var cos = Math.cos((frame.minLat + frame.maxLat) / 2 * Math.PI / 180);
        var w = (frame.maxLon - frame.minLon) * cos;
        var h = frame.maxLat - frame.minLat;
        return { w: VIEW_WIDTH, h: Math.round(VIEW_WIDTH * h / w) };
    }

    function projector(frame) {
        var vb = viewBoxOf(frame);
        return function (p) {
            return [round1((p[0] - frame.minLon) / (frame.maxLon - frame.minLon) * vb.w), round1((frame.maxLat - p[1]) / (frame.maxLat - frame.minLat) * vb.h)];
        };
    }

    function ringPath(ring, project) {
        return 'M' + ring.map(function (p) { return project(p).join(','); }).join('L') + 'Z';
    }

    // Le chemin SVG des zones d'un instantané, dans le cadre.
    function zonesPath(snapshot, frame) {
        var project = projector(frame);
        return snapshot.zones.map(function (zone) { return ringPath(zone.ring, project); }).join('');
    }

    function ringTouchesFrame(ring, frame) {
        var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        ring.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
        return maxX >= frame.minLon && minX <= frame.maxLon && maxY >= frame.minLat && minY <= frame.maxLat;
    }

    // Le chemin SVG des morceaux de mer (assets/geo/sea.json, un MultiPolygon) qui touchent le cadre.
    function seaPath(sea, frame) {
        if (!sea || sea.type !== 'MultiPolygon') return '';
        var project = projector(frame);
        var d = '';
        sea.coordinates.forEach(function (polygon) {
            polygon.forEach(function (ring) { if (ringTouchesFrame(ring, frame)) d += ringPath(ring, project); });
        });
        return d;
    }

    // --- Questions ----------------------------------------------------------------------------------

    function overlap(a, b) {
        var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
        var h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
        if (w <= 0 || h <= 0) return 0;
        var inter = w * h;
        var smaller = Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]));
        return smaller > 0 ? inter / smaller : 0;
    }

    // Deux empires se ressemblent-ils trop pour être proposés ensemble ? Le cadre de l'un recouvre celui de l'instantané montré à plus de MAX_OVERLAP.
    function tooSimilar(shown, other) {
        var box = snapshotBox(shown);
        return other.snapshots.some(function (s) { return overlap(box, snapshotBox(s)) > MAX_OVERLAP; });
    }

    function snapshotNearPeak(entity) {
        var best = entity.snapshots[0];
        entity.snapshots.forEach(function (s) { if (Math.abs(s.year - entity.peak) < Math.abs(best.year - entity.peak)) best = s; });
        return best;
    }

    // « who » : { ask: 'who', entity, snapshot, options: [ids d'empires] }.
    function whoQuestions(entities, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var hard = o.level === 'hard';
        var out = [];
        shuffle(entities, random).some(function (entity) {
            var snapshot = o.level === 'easy' ? snapshotNearPeak(entity) : entity.snapshots[Math.floor(random() * entity.snapshots.length)];
            var others = entities.filter(function (e) { return e.id !== entity.id && !tooSimilar(snapshot, e); });
            var near = hard ? others.filter(function (e) { return Math.abs(e.peak - entity.peak) <= ERA_SPAN; }) : [];
            var picked = shuffle(near, random).slice(0, OPTIONS - 1);
            shuffle(others, random).forEach(function (e) { if (picked.length < OPTIONS - 1 && picked.indexOf(e) === -1) picked.push(e); });
            if (picked.length === OPTIONS - 1) {
                out.push({ ask: 'who', entity: entity.id, snapshot: snapshot.id, options: shuffle([entity].concat(picked), random).map(function (e) { return e.id; }) });
            }
            return out.length >= count;
        });
        return out;
    }

    // Des instantanés séparés d'au moins MIN_GAP ans, au nombre de `size`, ou null.
    function spacedSnapshots(entity, size, random) {
        var sorted = entity.snapshots.slice().sort(function (a, b) { return a.year - b.year; });
        for (var attempt = 0; attempt < 30; attempt++) {
            var picks = shuffle(sorted, random).slice(0, size).sort(function (a, b) { return a.year - b.year; });
            var ok = picks.length === size && picks.every(function (s, i) { return i === 0 || s.year - picks[i - 1].year >= MIN_GAP; });
            if (ok) return picks;
        }
        return null;
    }

    // « order » : { ask: 'order', entity, size, snapshots: [ids dans le désordre], answer: [ids du plus ancien au plus récent] }.
    function orderQuestions(entities, opts) {
        var o = opts || {};
        var random = o.rng || Math.random;
        var count = o.count || 10;
        var wanted = ORDER_SIZE[o.level] || ORDER_SIZE.medium;
        var out = [];
        shuffle(entities, random).some(function (entity) {
            var size = Math.min(wanted, entity.snapshots.length);
            if (size < 3) return false;
            var picks = spacedSnapshots(entity, size, random);
            if (!picks) return false;
            var answer = picks.map(function (s) { return s.id; });
            var shown = shuffle(answer, random);
            // L'ordre de départ ne doit pas déjà être la bonne réponse.
            if (shown.every(function (id, i) { return id === answer[i]; })) shown = shown.slice(1).concat(shown[0]);
            out.push({ ask: 'order', entity: entity.id, size: size, snapshots: shown, answer: answer });
            return out.length >= count;
        });
        return out;
    }

    function generate(form, entities, opts) {
        return form === 'order' ? orderQuestions(entities, opts) : whoQuestions(entities, opts);
    }

    // Les points d'un classement : POINTS répartis à parts égales entre les cartes à leur place.
    function placed(sequence, answer) {
        return sequence.filter(function (id, i) { return id === answer[i]; }).length;
    }

    function orderPoints(sequence, answer) {
        return answer.length ? Math.round(POINTS * placed(sequence, answer) / answer.length) : 0;
    }

    return {
        FORMS: ['who', 'order'], OPTIONS: OPTIONS, POINTS: POINTS, MAX_OVERLAP: MAX_OVERLAP, MIN_GAP: MIN_GAP, ORDER_SIZE: ORDER_SIZE,
        formatYear: formatYear, snapshotBox: snapshotBox, unionBox: unionBox, frameOf: frameOf, viewBoxOf: viewBoxOf, zonesPath: zonesPath, seaPath: seaPath,
        overlap: overlap, tooSimilar: tooSimilar, snapshotNearPeak: snapshotNearPeak, whoQuestions: whoQuestions, orderQuestions: orderQuestions,
        generate: generate, placed: placed, orderPoints: orderPoints
    };
});
