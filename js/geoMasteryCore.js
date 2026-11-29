// =========================================================================
// === HISTORIAXE — MAÎTRISE DES DÉPARTEMENTS, DES RÉGIONS ET DES ZONES : LOGIQUE PURE ===
// =========================================================================
//
// La maîtrise des pays existe depuis le Quiz des pays (js/geoQuizSessionCore.js : trackAnswer, masteryOf). Ce module fait de même pour ce
// que les pays ne couvrent pas, couche par couche :
//   - 'fr-dep' et 'fr-reg' : les départements et les régions de France (Régions et départements, js/modes/france.js) ;
//   - 'us', 'de', 'ca', 'it', 'cn' : les États, Länder, provinces et régions des cinq pays détaillés (Régions du monde, js/modes/admin.js).
// (Les États des cinq continents, dans Régions du monde, sont des pays : ils nourrissent la maîtrise des pays du Quiz des pays.)
// Même règle que les pays, sur les cinq dernières réponses : maîtrisé (au moins 3, 80 % de justes et la dernière juste), à revoir (la
// dernière fausse, ou moins de la moitié de justes), en cours, jamais vu.
//
// LE PASSEPORT : un tampon par territoire quand STAMP_SHARE (80 %) de sa couche est maîtrisée — les pays du monde et de chaque continent,
// les départements, les régions, les zones de chaque pays détaillé. En dessous, la page montre où l'on en est.
//
// CHAQUE TAMPON OFFRE UN COSTUME DE CLIO, AU CHOIX DU JOUEUR (js/app/geo-hub.js) : `gifts` garde les tampons déjà récompensés, pour qu'un
// tampon n'offre qu'un costume, même perdu puis regagné, et sur tous les appareils.
//
// État (localStorage historiaxe_geomastery_v1, synchronisé avec le compte : mergeGeoMastery dans js/storage.js) :
//   { v: 1, layers: { 'fr-dep': { '29': { n, ok, last, run: '10111' } }, us: { … } }, gifts: ['de', 'europe'] }
// Ce module ne touche ni au DOM ni au stockage : il se teste (tests/geoMasteryCore.test.js).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.GeoMasteryCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var LAYERS = ['fr-dep', 'fr-reg', 'us', 'de', 'ca', 'it', 'cn'];
    // Le nombre d'éléments de chaque couche, quand les données ne sont pas chargées (les tests le vérifient sur les fichiers).
    var TOTALS = { 'fr-dep': 101, 'fr-reg': 18, us: 50, de: 16, ca: 13, it: 20, cn: 31 };
    var RUN_MAX = 5;
    var STAMP_SHARE = 0.8;
    var LEVELS = ['mastered', 'learning', 'weak', 'new'];

    function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }

    function cleanEntry(e) {
        if (!isObj(e) || typeof e.n !== 'number' || !(e.n >= 1)) return null;
        var n = Math.floor(e.n);
        var ok = Math.max(0, Math.min(n, Math.floor(Number(e.ok) || 0)));
        var run = typeof e.run === 'string' ? e.run.replace(/[^01]/g, '').slice(-RUN_MAX) : '';
        return { n: n, ok: ok, last: typeof e.last === 'number' ? e.last : 0, run: run };
    }

    // L'état tel qu'on peut le lire dans le stockage (ou après une fusion) : jamais d'erreur, jamais de couche inconnue.
    var GIFTS_MAX = 64;

    function cleanGifts(list) {
        var seen = {};
        return (Array.isArray(list) ? list : []).filter(function (id) {
            if (typeof id !== 'string' || !id || id.length > 32 || seen[id]) return false;
            seen[id] = true;
            return true;
        }).slice(0, GIFTS_MAX);
    }

    function normalizeState(raw) {
        var out = { v: 1, layers: {}, gifts: cleanGifts(isObj(raw) ? raw.gifts : null) };
        var layers = isObj(raw) && isObj(raw.layers) ? raw.layers : {};
        LAYERS.forEach(function (layer) {
            if (!isObj(layers[layer])) return;
            var clean = {};
            Object.keys(layers[layer]).forEach(function (id) {
                var e = cleanEntry(layers[layer][id]);
                if (e) clean[id] = e;
            });
            if (Object.keys(clean).length) out.layers[layer] = clean;
        });
        return out;
    }

    // Une réponse de plus sur un élément d'une couche. Une couche inconnue ne change rien.
    function track(state, layer, id, ok, now) {
        var next = normalizeState(state);
        if (LAYERS.indexOf(layer) === -1 || id == null || id === '') return next;
        var key = String(id);
        var bucket = next.layers[layer] || (next.layers[layer] = {});
        var c = bucket[key] || { n: 0, ok: 0, last: 0, run: '' };
        bucket[key] = { n: c.n + 1, ok: c.ok + (ok ? 1 : 0), last: typeof now === 'number' ? now : Date.now(), run: (c.run + (ok ? '1' : '0')).slice(-RUN_MAX) };
        return next;
    }

    // 'new', 'weak', 'learning' ou 'mastered' : la règle des pays.
    function masteryOf(entry) {
        if (!entry || !entry.run) return 'new';
        var right = entry.run.split('').filter(function (r) { return r === '1'; }).length;
        var share = right / entry.run.length;
        var lastOk = entry.run.charAt(entry.run.length - 1) === '1';
        if (!lastOk || share < 0.5) return 'weak';
        if (entry.run.length >= 3 && share >= 0.8) return 'mastered';
        return 'learning';
    }

    function levelOf(state, layer, id) {
        var s = normalizeState(state);
        return masteryOf(s.layers[layer] && s.layers[layer][String(id)]);
    }

    // Le nombre d'éléments par niveau. `ids` : les éléments de la couche (sinon : ceux déjà vus, et le total connu de la couche).
    function counts(state, layer, ids) {
        var s = normalizeState(state);
        var bucket = s.layers[layer] || {};
        var out = { mastered: 0, learning: 0, weak: 0, new: 0, total: 0 };
        if (ids) {
            ids.forEach(function (id) { out[masteryOf(bucket[String(id)])]++; });
            out.total = ids.length;
        } else {
            Object.keys(bucket).forEach(function (id) { out[masteryOf(bucket[id])]++; });
            out.total = Math.max(TOTALS[layer] || 0, Object.keys(bucket).length);
            out.new = out.total - out.mastered - out.learning - out.weak;
        }
        return out;
    }

    // Un tampon du passeport : { earned, share (0 à 1), mastered, total }.
    function stampOf(mastered, total) {
        var share = total > 0 ? mastered / total : 0;
        return { earned: total > 0 && share >= STAMP_SHARE, share: share, mastered: mastered, total: total };
    }

    // Les tampons obtenus (`earned` : leurs identifiants) qui n'ont pas encore offert leur costume.
    function giftsDue(state, earned) {
        var given = normalizeState(state).gifts;
        return (earned || []).filter(function (id) { return given.indexOf(id) === -1; });
    }

    // Un tampon a offert son costume.
    function markGift(state, stampId) {
        var s = normalizeState(state);
        if (s.gifts.indexOf(stampId) === -1) s.gifts = cleanGifts(s.gifts.concat([stampId]));
        return s;
    }

    // Deux appareils : pour chaque élément, le plus grand compte (jamais de double comptage), les dernières réponses de l'appareil le plus récent ;
    // les tampons récompensés des deux.
    function merge(a, b) {
        var x = normalizeState(a), y = normalizeState(b);
        var out = { v: 1, layers: {}, gifts: cleanGifts(x.gifts.concat(y.gifts)) };
        LAYERS.forEach(function (layer) {
            var ids = {};
            [x.layers[layer], y.layers[layer]].forEach(function (src) { if (src) Object.keys(src).forEach(function (id) { ids[id] = true; }); });
            var keys = Object.keys(ids);
            if (!keys.length) return;
            var bucket = {};
            keys.forEach(function (id) {
                var e = x.layers[layer] && x.layers[layer][id], f = y.layers[layer] && y.layers[layer][id];
                if (!e || !f) { bucket[id] = Object.assign({}, e || f); return; }
                var newer = (f.last || 0) > (e.last || 0) ? f : e;
                bucket[id] = { n: Math.max(e.n, f.n), ok: Math.max(e.ok, f.ok), last: Math.max(e.last || 0, f.last || 0), run: newer.run };
            });
            out.layers[layer] = bucket;
        });
        return out;
    }

    return {
        LAYERS: LAYERS, TOTALS: TOTALS, RUN_MAX: RUN_MAX, STAMP_SHARE: STAMP_SHARE, LEVELS: LEVELS,
        normalizeState: normalizeState, track: track, masteryOf: masteryOf, levelOf: levelOf, counts: counts, stampOf: stampOf, merge: merge,
        giftsDue: giftsDue, markGift: markGift
    };
});
