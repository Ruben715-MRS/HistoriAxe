// =========================================================================
// === HISTORIAXE — ÉCRAN GÉOGRAPHIE : LOGIQUE PURE (les territoires, leurs sujets, les jeux de chaque sujet) ===
// =========================================================================
//
// L'écran Géographie (js/app/geo-hub.js) part de la question que se pose l'élève : « où ? », puis « quoi ? », puis « comment ? ».
//   - OÙ : un territoire — le monde, un des cinq continents, la France ou un des cinq pays détaillés — ou un thème sans frontières
//     (relief et eaux, heures et distances, cartes du passé, écritures du monde) ;
//   - QUOI : les sujets de ce territoire (pays et frontières, capitales, drapeaux, villes, départements, préfectures…) ;
//   - COMMENT : les jeux de chaque sujet, désignés par leur façon de jouer (js/geoLaunchCore.js), qui s'ouvrent dans le panneau de lancement.
// Le territoire choisi est passé au panneau (`ctx`) : la zone (Quiz des pays, villes, défis) et le pays ou continent de Régions du monde y sont
// déjà réglés, leur ligne « Où ? » n'est pas répétée.
// Ce module ne touche pas au DOM : il se teste (tests/geoHubCore.test.js).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.GeoHubCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Un jeu d'un sujet : { game } (un jeu du catalogue de js/geoLaunchCore.js) ou { open, verb } (un écran à part : le jeu du relief) ;
    // `label` : un libellé court quand deux jeux d'un même sujet ont la même façon de jouer (geohub.pill_<label>).
    // `ctx` : ce que ce jeu règle de plus que la page (la France joue « Remplir la carte » sur ses départements ou sur ses régions).
    function g(game, label, ctx) {
        var it = { game: game };
        if (label) it.label = label;
        if (ctx) it.ctx = ctx;
        return it;
    }

    // Les sujets d'un continent ou du monde (`area` : le continent de Régions du monde, ou `wd` pour le monde entier, pour « Remplir la carte »).
    function worldSubjects(area) {
        var countries = [g('geoquiz.map'), g('geoquiz.mapname', 'on_map'), g('geogames.name', 'silhouette'), g('admin.fill')];
        countries.push(g('geoquiz.neighbor', 'neighbors'));
        return [
            { key: 'countries', items: countries },
            { key: 'capitals', items: [g('geoquiz.names')] },
            { key: 'flags', items: [g('geoquiz.flag')] },
            { key: 'holidays', items: [g('geoquiz.fete', 'holidays'), g('geoquiz.leader', 'leaders')] },
            { key: 'figures', items: [g('geoquiz.more', 'more'), g('geogames.bigger', 'bigger'), g('geoquiz.area', 'area'), g('geoquiz.pop', 'pop')] },
            { key: 'riddles', items: [g('geoquiz.who', 'who'), g('geoquiz.mystery', 'mystery')] },
            { key: 'cities', items: [g('cities.touch'), g('cities.photo'), g('cities.capital'), g('cities.latitude', 'north'), g('cities.order', 'pop')] },
            { key: 'distances', items: [g('geogames.km', 'km'), g('geogames.closest', 'closest'), g('geogames.tz_time', 'tz_time'), g('geogames.tz_gap', 'tz_gap'), g('geogames.tz_same', 'tz_same')] }
        ];
    }

    // Un pays détaillé de Régions du monde : ses zones (États, Länder, provinces, régions) et leurs capitales.
    function detailSubjects() {
        return [
            { key: 'zones', items: [g('admin.locate'), g('admin.shape'), g('admin.fill')] },
            { key: 'zone_capitals', items: [g('admin.capital')] }
        ];
    }

    // `group` : world (le monde et ses continents), detail (les pays détaillés), theme (sans frontières).
    // `ctx` : ce que le territoire règle d'avance dans le panneau. `mix` : le jeu « Tout mélanger » du territoire.
    var PAGES = [
        { id: 'world', group: 'world', ctx: { zone: 'world', area: 'wd' }, subjects: worldSubjects('wd'), mix: 'geoquiz.mix' },
        { id: 'europe', group: 'world', ctx: { zone: 'europe', area: 'eu' }, subjects: worldSubjects('eu'), mix: 'geoquiz.mix' },
        { id: 'africa', group: 'world', ctx: { zone: 'africa', area: 'af' }, subjects: worldSubjects('af'), mix: 'geoquiz.mix' },
        { id: 'asia', group: 'world', ctx: { zone: 'asia', area: 'as' }, subjects: worldSubjects('as'), mix: 'geoquiz.mix' },
        { id: 'americas', group: 'world', ctx: { zone: 'americas', area: 'am' }, subjects: worldSubjects('am'), mix: 'geoquiz.mix' },
        { id: 'oceania', group: 'world', ctx: { zone: 'oceania', area: 'oc' }, subjects: worldSubjects('oc'), mix: 'geoquiz.mix' },
        {
            id: 'france', group: 'detail', ctx: {}, subjects: [
                { key: 'departments', items: [g('france.dep_locate'), g('france.dep_shape'), g('france.dep_code', 'numbers'), g('admin.fill', null, { area: 'fr' })] },
                { key: 'prefectures', items: [g('france.dep_pref')] },
                { key: 'regions', items: [g('france.reg_locate'), g('france.reg_shape'), g('france.dep_region', 'dep_region'), g('admin.fill', null, { area: 'frreg' })] }
            ]
        },
        { id: 'us', group: 'detail', ctx: { area: 'us' }, subjects: detailSubjects() },
        { id: 'ca', group: 'detail', ctx: { area: 'ca' }, subjects: detailSubjects() },
        { id: 'de', group: 'detail', ctx: { area: 'de' }, subjects: detailSubjects() },
        { id: 'it', group: 'detail', ctx: { area: 'it' }, subjects: detailSubjects() },
        { id: 'cn', group: 'detail', ctx: { area: 'cn' }, subjects: detailSubjects() },
        {
            id: 'relief', group: 'theme', ctx: {}, subjects: [
                { key: 'relief', items: [{ open: 'physical', verb: 'situer' }, g('geogames.relief')] }
            ]
        },
        {
            id: 'time', group: 'theme', ctx: {}, subjects: [
                { key: 'distances_only', items: [g('geogames.km', 'km'), g('geogames.closest', 'closest')] },
                { key: 'timezones', items: [g('geogames.tz_time', 'tz_time'), g('geogames.tz_gap', 'tz_gap'), g('geogames.tz_same', 'tz_same')] }
            ]
        },
        {
            id: 'past', group: 'theme', ctx: {}, subjects: [
                { key: 'empires', items: [g('geogames.who'), g('geogames.order')] },
                { key: 'former_names', items: [g('geogames.cities_past', 'cities_past'), g('geogames.states_past', 'states_past')] },
                { key: 'history_cities', items: [g('cities.history')] }
            ]
        },
        {
            id: 'writing', group: 'theme', ctx: {}, subjects: [
                { key: 'scripts', items: [g('writingquiz.map'), g('writingquiz.name'), g('writingquiz.order')] }
            ]
        }
    ];
    var GROUPS = ['world', 'detail', 'theme'];

    var byId = {};
    PAGES.forEach(function (p) { byId[p.id] = p; });

    function page(id) { return byId[id] || null; }

    function pagesOf(group) { return PAGES.filter(function (p) { return p.group === group; }); }

    // Les lignes du panneau qu'un territoire règle d'avance : « Où ? » (zone) et le pays ou continent de Régions du monde (area).
    function presetRows(ctx) {
        var out = [];
        if (ctx && ctx.zone) out.push('zone');
        if (ctx && ctx.area) out.push('area');
        return out;
    }

    // Tous les jeux du catalogue joignables depuis l'écran Géographie.
    function reachableGames() {
        var seen = {};
        PAGES.forEach(function (p) {
            p.subjects.forEach(function (s) { s.items.forEach(function (it) { if (it.game) seen[it.game] = true; }); });
            if (p.mix) seen[p.mix] = true;
        });
        return Object.keys(seen);
    }

    return { PAGES: PAGES, GROUPS: GROUPS, page: page, pagesOf: pagesOf, presetRows: presetRows, reachableGames: reachableGames };
});
