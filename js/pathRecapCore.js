// =========================================================================
// === LE CHEMIN DU TEMPS — LA LEÇON DE FIN DE NIVEAU (logique pure) ===
// =========================================================================
// À la fin d'un niveau gagné, le joueur peut « revoir ce qu'on a vu » : une leçon de synthèse, proposée par un
// bouton (jamais imposée). Elle a deux couches :
//
//  - une couche AUTOMATIQUE, pour tous les niveaux : la frise des repères du niveau (date, titre, une phrase tirée
//    de leur fiche), les incontournables mis en avant, et les repères sur lesquels le joueur s'est trompé en
//    premier (« à revoir ») ;
//  - une couche RÉDIGÉE, facultative (js/pathRecaps.js) : le fil conducteur du niveau et deux ou trois idées à
//    retenir. Sans texte rédigé, seule la couche automatique s'affiche.
//
// Pur, sans DOM : testé dans tests/path-recap.test.js. L'écran est dans js/app/levelRecap.js.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.PathRecapCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var LINE_MAX = 190;   // longueur maximale de la phrase tirée d'une fiche
    var LINE_MIN = 50;    // on ne coupe pas avant : « Vers 1100. » ne dit rien

    // La première phrase d'une fiche, raccourcie proprement (à la fin d'un mot, avec « … »). Vide si pas de texte.
    function firstSentence(text, max) {
        var limit = max || LINE_MAX;
        var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
        if (!s) return '';
        // Fin de phrase : un point suivi d'une espace et d'une majuscule (pas « J.-C. », ni « 1er. »).
        var re = /[.!?…](?=\s+[A-ZÀ-ÖØ-Þ«"“])/g;
        var m;
        var end = -1;
        while ((m = re.exec(s)) !== null) {
            var before = s.slice(Math.max(0, m.index - 6), m.index + 1);
            // « J.-C. », « av. », « apr. », « St. », « n° » : ce n'est pas une fin de phrase.
            if (/(?:J\.-C|av|apr|env|vers|St|Ste|M|Mme|Dr|etc)\.$/i.test(before)) continue;
            if (m.index + 1 >= LINE_MIN) { end = m.index + 1; break; }
        }
        var sentence = end > 0 ? s.slice(0, end) : s;
        if (sentence.length <= limit) return sentence;
        var cut = sentence.slice(0, limit);
        var space = cut.lastIndexOf(' ');
        if (space > LINE_MIN) cut = cut.slice(0, space);
        return cut.replace(/[\s,;:(–—-]+$/, '') + '…';
    }

    // La frise d'un niveau : les événements dans l'ordre du temps. `missed` : identifiants des repères ratés.
    // Un événement est { id, date, titre | title, description?, essential? } (le pack, ou le plan d'un niveau).
    function buildTimeline(events, missed) {
        var wrong = Object.create(null);
        (missed || []).forEach(function (id) { wrong[id] = true; });
        var seen = Object.create(null);
        var items = [];
        (events || []).forEach(function (e) {
            if (!e || e.id == null || seen[e.id] || typeof e.date !== 'number') return;
            seen[e.id] = true;
            items.push({
                id: e.id,
                date: e.date,
                title: String(e.titre != null ? e.titre : (e.title || '')),
                line: firstSentence(e.description),
                essential: !!e.essential,
                missed: !!wrong[e.id]
            });
        });
        items.sort(function (a, b) { return a.date - b.date || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0); });
        return items;
    }

    // Les repères à revoir : ceux qu'on a ratés, dans l'ordre du temps.
    function toReview(timeline) {
        return (timeline || []).filter(function (item) { return item.missed; });
    }

    // Les incontournables du niveau, jamais plus de `max`, et jamais ceux déjà à revoir (ils ont leur bloc).
    function highlights(timeline, max) {
        return (timeline || []).filter(function (item) { return item.essential && !item.missed; }).slice(0, max || 4);
    }

    // Une entrée rédigée est utilisable si elle a un texte ; les idées à retenir sont nettoyées.
    function cleanAuthored(entry) {
        if (!entry || typeof entry.text !== 'string' || !entry.text.trim()) return null;
        return {
            text: entry.text.trim(),
            keys: (Array.isArray(entry.keys) ? entry.keys : []).filter(function (k) { return typeof k === 'string' && k.trim(); }).map(function (k) { return k.trim(); })
        };
    }

    // La leçon complète d'un niveau. `authored` : l'entrée de js/pathRecaps.js (ou rien).
    function build(opts) {
        var o = opts || {};
        var timeline = buildTimeline(o.events, o.missed);
        var authored = cleanAuthored(o.authored);
        return {
            levelId: o.levelId || null,
            boss: !!o.boss,
            text: authored ? authored.text : '',
            keys: authored ? authored.keys : [],
            hasAuthored: !!authored,
            timeline: timeline,
            review: toReview(timeline),
            highlights: highlights(timeline, 4),
            from: timeline.length ? timeline[0].date : null,
            to: timeline.length ? timeline[timeline.length - 1].date : null
        };
    }

    return {
        LINE_MAX: LINE_MAX, LINE_MIN: LINE_MIN,
        firstSentence: firstSentence, buildTimeline: buildTimeline, toReview: toReview,
        highlights: highlights, cleanAuthored: cleanAuthored, build: build
    };
}));
