// =========================================================================
// === HISTORIAXE — FRISE DES ÉPOQUES D'EXPLORER : QUELS THÈMES POUR QUELLE ÉPOQUE (PUR) ===
// =========================================================================
// L'onglet « Explorer » propose une frise d'époques en filtre. Un thème n'a pas une époque mais des événements datés :
// on la déduit de ces dates, jamais d'un rattachement écrit à la main (il se périmerait à chaque ajout de contenu).
//
// Un thème appartient à une époque quand elle porte au moins 15 % de ses événements, ou au moins 5 d'entre eux.
// Un thème qui traverse plusieurs siècles (« Histoire de l'Islande ») figure donc dans plusieurs époques ; un thème
// court (« Le thatchérisme ») dans une seule. La liste d'une époque range d'abord les thèmes dont elle est le cœur.
//
// Six époques, bornes de l'histoire de France : la Préhistoire rejoint l'Antiquité (3 thèmes seulement s'y
// rattachent), et la dernière commence en 1991, comme « Le monde depuis 1991 » du Chemin du Temps.
// Aucune dépendance au DOM : testé hors navigateur (tests/eraFilterCore.test.js).

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.EraFilter = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // `from` inclus, `to` exclu. Les années avant J.-C. sont négatives (voir formatYear).
    const ERAS = [
        { id: 'antiquite', from: -Infinity, to: 476 },
        { id: 'moyen-age', from: 476, to: 1492 },
        { id: 'modernes', from: 1492, to: 1789 },
        { id: 'xix', from: 1789, to: 1914 },
        { id: 'xx', from: 1914, to: 1991 },
        { id: 'present', from: 1991, to: Infinity }
    ];

    const MIN_SHARE = 0.15;
    const MIN_COUNT = 5;

    function eraOf(year) {
        for (const era of ERAS) if (year >= era.from && year < era.to) return era.id;
        return null;
    }

    function ids() {
        return ERAS.map((e) => e.id);
    }

    function isEra(id) {
        return ERAS.some((e) => e.id === id);
    }

    // { total, counts: { idÉpoque: n }, min: { idÉpoque: année }, max: { idÉpoque: année } } pour un thème.
    const cache = new WeakMap();
    function profile(theme) {
        if (theme && typeof theme === 'object' && cache.has(theme)) return cache.get(theme);
        const out = { total: 0, counts: {}, min: {}, max: {} };
        const events = (theme && theme.events) || [];
        for (const event of events) {
            if (typeof event.date !== 'number' || !isFinite(event.date)) continue;
            const era = eraOf(event.date);
            out.total++;
            out.counts[era] = (out.counts[era] || 0) + 1;
            out.min[era] = out.min[era] === undefined ? event.date : Math.min(out.min[era], event.date);
            out.max[era] = out.max[era] === undefined ? event.date : Math.max(out.max[era], event.date);
        }
        if (theme && typeof theme === 'object') cache.set(theme, out);
        return out;
    }

    // La part des événements du thème qui tombent dans l'époque (0 à 1).
    function share(theme, eraId) {
        const p = profile(theme);
        return p.total ? (p.counts[eraId] || 0) / p.total : 0;
    }

    // Les époques d'un thème, dans l'ordre chronologique. Un thème dont aucune époque n'atteint le seuil garde la sienne
    // la mieux fournie : un thème daté n'est jamais absent de toutes les époques.
    function themeEras(theme) {
        const p = profile(theme);
        if (!p.total) return [];
        const hits = ids().filter((id) => {
            const n = p.counts[id] || 0;
            return n >= MIN_COUNT || n / p.total >= MIN_SHARE;
        });
        if (hits.length) return hits;
        return [ids().reduce((best, id) => ((p.counts[id] || 0) > (p.counts[best] || 0) ? id : best), ids()[0])];
    }

    // Les années extrêmes des événements du thème qui tombent dans l'époque, ou null.
    function span(theme, eraId) {
        const p = profile(theme);
        return p.counts[eraId] ? { from: p.min[eraId], to: p.max[eraId] } : null;
    }

    // `items` : [{ theme, … }]. Les thèmes de l'époque, ceux dont elle est le cœur d'abord, puis les plus fournis, puis par nom.
    function filter(items, eraId) {
        return items
            .filter((item) => themeEras(item.theme).indexOf(eraId) !== -1)
            .map((item) => ({ item, s: share(item.theme, eraId), n: profile(item.theme).total }))
            .sort((a, b) => (b.s - a.s) || (b.n - a.n) || String(a.item.theme.nom).localeCompare(String(b.item.theme.nom), 'fr'))
            .map((x) => x.item);
    }

    return { ERAS, MIN_SHARE, MIN_COUNT, eraOf, ids, isEra, profile, share, themeEras, span, filter };
});
