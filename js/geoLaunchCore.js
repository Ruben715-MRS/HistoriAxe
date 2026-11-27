// =========================================================================
// === HISTORIAXE — LANCEUR DES JEUX DE GÉOGRAPHIE : LOGIQUE PURE (le catalogue, les réglages de chaque jeu) ===
// =========================================================================
//
// Une seule grammaire pour tous les jeux de géographie : OÙ (le territoire), QUOI (le sujet), COMMENT (une des sept façons de jouer,
// toujours désignée par un verbe). Chaque écran de jeux (Quiz des pays, Villes du monde, Régions du monde, Régions et départements,
// Défis cartes et repères, Quiz des écritures) range ses jeux sous ces verbes, et tous se lancent par le même panneau
// (js/app/geo-launch.js) : un aperçu animé de la façon de jouer, une phrase de règle, et les seuls réglages qui comptent pour ce jeu,
// sous des noms identiques partout :
//   - « Où ? »     : la zone (Monde, continents), le pays ou continent de Régions du monde, le territoire français, les écritures ;
//   - « Niveau »   : Facile, Moyen, Difficile (et Découverte pour Remplir la carte, sans limite d'erreurs) — un seul niveau par jeu ;
//   - « Rythme »   : sans chrono, 15 s, 7 s, 3 s par question ; Rafale (60 s) et Survie (3 vies) pour « Tout mélanger » ;
//   - « Réponse »  : choisir parmi des propositions, ou taper ;
//   - « Longueur » : le nombre de questions ;
//   - « Joueurs »  : seul, ou à deux sur le même appareil (« Tout mélanger »).
// Ce module ne touche pas au DOM : il se teste (tests/geoLaunchCore.test.js).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.GeoLaunchCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Les sept façons de jouer, dans l'ordre d'affichage, puis « Tout mélanger » (qui n'est pas une façon de jouer mais un mélange).
    var VERBS = ['situer', 'reconnaitre', 'nommer', 'comparer', 'enqueter', 'estimer', 'remplir', 'melanger'];

    // Les écrans et leur fonction de lancement (le nom de la fonction globale qui ouvre une partie : elle reçoit `form`).
    var SCREENS = {
        geoquiz: 'startGeoQuizForm',
        cities: 'openCityGame',
        admin: 'openAdminGame',
        france: 'openFranceGame',
        geogames: 'openGeoGame',
        writingquiz: 'openWritingQuizGame'
    };

    // Les lignes de réglage possibles, dans l'ordre où le panneau les montre.
    var ROWS = ['zone', 'area', 'frscope', 'wqscope', 'period', 'level', 'fillmode', 'answer', 'pace', 'length', 'players'];

    // Le catalogue. `id` : écran.jeu ; `form` : la forme passée à la fonction de lancement (ou `start` : une autre fonction) ;
    // `rows` : les réglages qui changent quelque chose à ce jeu.
    var COMMON = ['zone', 'level', 'pace'];
    var GAMES = [
        // --- Quiz des pays ---
        { id: 'geoquiz.map', screen: 'geoquiz', verb: 'situer', form: 'map', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.flag', screen: 'geoquiz', verb: 'reconnaitre', form: 'flag', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.mapname', screen: 'geoquiz', verb: 'reconnaitre', form: 'mapname', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.names', screen: 'geoquiz', verb: 'nommer', form: 'qcm', rows: ['zone', 'level', 'answer', 'pace', 'length'] },
        { id: 'geoquiz.fete', screen: 'geoquiz', verb: 'nommer', form: 'fete', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.leader', screen: 'geoquiz', verb: 'nommer', form: 'leader', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.more', screen: 'geoquiz', verb: 'comparer', form: 'more', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.area', screen: 'geoquiz', verb: 'comparer', form: 'area', start: 'openRankOrder', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.pop', screen: 'geoquiz', verb: 'comparer', form: 'pop', start: 'openRankOrder', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.who', screen: 'geoquiz', verb: 'enqueter', form: 'who', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.mystery', screen: 'geoquiz', verb: 'enqueter', form: 'mystery', rows: ['zone', 'level', 'length'] },
        { id: 'geoquiz.neighbor', screen: 'geoquiz', verb: 'enqueter', form: 'neighbor', rows: ['zone', 'level', 'pace', 'length'] },
        { id: 'geoquiz.mix', screen: 'geoquiz', verb: 'melanger', form: 'mix', rows: ['zone', 'level', 'pace', 'length', 'players'] },
        // --- Villes du monde ---
        { id: 'cities.touch', screen: 'cities', verb: 'situer', form: 'touch', rows: COMMON },
        { id: 'cities.history', screen: 'cities', verb: 'situer', form: 'history', rows: ['period', 'level', 'pace'] },
        { id: 'cities.photo', screen: 'cities', verb: 'reconnaitre', form: 'photo', rows: COMMON },
        { id: 'cities.capital', screen: 'cities', verb: 'nommer', form: 'capital', rows: COMMON },
        { id: 'cities.latitude', screen: 'cities', verb: 'comparer', form: 'latitude', rows: COMMON },
        { id: 'cities.order', screen: 'cities', verb: 'comparer', form: 'order', rows: COMMON },
        // --- Régions du monde ---
        { id: 'admin.locate', screen: 'admin', verb: 'situer', form: 'locate', rows: ['area', 'level', 'pace'] },
        { id: 'admin.shape', screen: 'admin', verb: 'reconnaitre', form: 'shape', rows: ['area', 'level', 'pace'] },
        { id: 'admin.capital', screen: 'admin', verb: 'nommer', form: 'capital', rows: ['area', 'level', 'pace'] },
        { id: 'admin.fill', screen: 'admin', verb: 'remplir', form: 'fill', start: 'openAdminFill', rows: ['area', 'fillmode'] },
        // --- Régions et départements (« Situer les régions » porte toujours sur les 13 régions de la métropole) ---
        { id: 'france.dep_locate', screen: 'france', verb: 'situer', form: 'dep_locate', rows: ['frscope', 'level', 'pace'] },
        { id: 'france.reg_locate', screen: 'france', verb: 'situer', form: 'reg_locate', rows: ['pace'] },
        { id: 'france.dep_shape', screen: 'france', verb: 'reconnaitre', form: 'dep_shape', rows: ['frscope', 'level', 'pace'] },
        { id: 'france.reg_shape', screen: 'france', verb: 'reconnaitre', form: 'reg_shape', rows: ['frscope', 'level', 'pace'] },
        { id: 'france.dep_code', screen: 'france', verb: 'nommer', form: 'dep_code', rows: ['frscope', 'level', 'pace'] },
        { id: 'france.dep_pref', screen: 'france', verb: 'nommer', form: 'dep_pref', rows: ['frscope', 'level', 'pace'] },
        { id: 'france.dep_region', screen: 'france', verb: 'nommer', form: 'dep_region', rows: ['frscope', 'level', 'pace'] },
        // --- Défis cartes et repères (la zone ne vaut que pour les silhouettes, les distances et les fuseaux) ---
        { id: 'geogames.name', screen: 'geogames', verb: 'reconnaitre', form: 'name', rows: COMMON },
        { id: 'geogames.who', screen: 'geogames', verb: 'reconnaitre', form: 'who', rows: ['level', 'pace'] },
        { id: 'geogames.relief', screen: 'geogames', verb: 'nommer', form: 'relief', rows: ['level', 'pace'] },
        { id: 'geogames.cities_past', screen: 'geogames', verb: 'nommer', form: 'cities_past', rows: ['level', 'pace'] },
        { id: 'geogames.states_past', screen: 'geogames', verb: 'nommer', form: 'states_past', rows: ['level', 'pace'] },
        { id: 'geogames.bigger', screen: 'geogames', verb: 'comparer', form: 'bigger', rows: COMMON },
        { id: 'geogames.order', screen: 'geogames', verb: 'comparer', form: 'order', rows: ['level', 'pace'] },
        { id: 'geogames.km', screen: 'geogames', verb: 'estimer', form: 'km', rows: COMMON },
        { id: 'geogames.closest', screen: 'geogames', verb: 'estimer', form: 'closest', rows: COMMON },
        { id: 'geogames.tz_time', screen: 'geogames', verb: 'estimer', form: 'tz_time', rows: COMMON },
        { id: 'geogames.tz_gap', screen: 'geogames', verb: 'estimer', form: 'tz_gap', rows: COMMON },
        { id: 'geogames.tz_same', screen: 'geogames', verb: 'estimer', form: 'tz_same', rows: COMMON },
        // --- Quiz des écritures (pas de niveau) ---
        { id: 'writingquiz.map', screen: 'writingquiz', verb: 'situer', form: 'map', rows: ['wqscope', 'pace'] },
        { id: 'writingquiz.name', screen: 'writingquiz', verb: 'reconnaitre', form: 'name', rows: ['wqscope', 'pace'] },
        { id: 'writingquiz.order', screen: 'writingquiz', verb: 'comparer', form: 'order', rows: ['wqscope', 'pace'] }
    ];

    // Les valeurs de « Rythme » : les secondes par question (0 = sans chrono), puis les deux règles de « Tout mélanger ».
    var PACE_TIMERS = [0, 15, 7, 3];
    var PACE_RULES = ['burst', 'survival'];
    var ANSWERS = ['choose', 'type'];
    var PLAYERS = ['solo', 'duo'];

    var byId = {};
    GAMES.forEach(function (g) { byId[g.id] = g; });

    function game(id) { return byId[id] || null; }

    // Les jeux d'un écran, rangés par façon de jouer : [{ verb, games }] dans l'ordre de VERBS, sans groupe vide.
    function groupsOf(screen) {
        var list = GAMES.filter(function (g) { return g.screen === screen; });
        return VERBS.map(function (v) {
            return { verb: v, games: list.filter(function (g) { return g.verb === v; }) };
        }).filter(function (grp) { return grp.games.length > 0; });
    }

    function hasRow(g, row) { return !!g && g.rows.indexOf(row) !== -1; }

    // Les valeurs de « Rythme » proposées pour un jeu : les chronos, plus Rafale et Survie pour « Tout mélanger » joué seul.
    function paceOptions(g, choice) {
        if (!hasRow(g, 'pace')) return [];
        var out = PACE_TIMERS.slice();
        if (g.id === 'geoquiz.mix') out = out.concat(PACE_RULES);
        return out;
    }

    // Une valeur de « Rythme » est-elle jouable ? Rafale et Survie ne se jouent pas à deux.
    function paceEnabled(g, pace, choice) {
        if (PACE_RULES.indexOf(pace) === -1) return true;
        return !(choice && choice.players === 'duo');
    }

    // Le choix du panneau, ramené à des valeurs connues : { pace, answer, players }.
    // `pace` : un nombre de secondes (le chrono enregistré) ou 'burst' / 'survival'.
    function normalizeChoice(raw) {
        var src = raw || {};
        var pace = PACE_TIMERS.indexOf(src.pace) !== -1 || PACE_RULES.indexOf(src.pace) !== -1 ? src.pace : 0;
        return {
            pace: pace,
            answer: ANSWERS.indexOf(src.answer) !== -1 ? src.answer : 'choose',
            players: PLAYERS.indexOf(src.players) !== -1 ? src.players : 'solo'
        };
    }

    // La forme réellement lancée pour un jeu et un choix : « Réponse : taper » donne la saisie libre ; dans « Tout mélanger »,
    // « à deux » donne le duel, Rafale et Survie leur règle.
    function resolveForm(g, rawChoice) {
        if (!g) return null;
        var choice = normalizeChoice(rawChoice);
        if (g.id === 'geoquiz.names') return choice.answer === 'type' ? 'typed' : 'qcm';
        if (g.id === 'geoquiz.mix') {
            if (choice.players === 'duo') return 'duel';
            if (choice.pace === 'burst' || choice.pace === 'survival') return choice.pace;
            return 'mix';
        }
        return g.form;
    }

    // Le chrono enregistré (les réglages partagés du Quiz des pays) quand on choisit une valeur de « Rythme » :
    // Rafale et Survie ne touchent pas au chrono des autres jeux.
    function timerOf(pace, current) {
        return PACE_TIMERS.indexOf(pace) !== -1 ? pace : current;
    }

    // Les réglages qui comptent vraiment pour la forme lancée : en Rafale et en Survie, ni chrono ni longueur ; le Pays mystère n'a pas de chrono.
    function rowsInEffect(g, rawChoice) {
        if (!g) return [];
        var form = resolveForm(g, rawChoice);
        return g.rows.filter(function (row) {
            if ((form === 'burst' || form === 'survival') && row === 'length') return false;
            return true;
        });
    }

    return {
        VERBS: VERBS, SCREENS: SCREENS, ROWS: ROWS, GAMES: GAMES, PACE_TIMERS: PACE_TIMERS, PACE_RULES: PACE_RULES, ANSWERS: ANSWERS, PLAYERS: PLAYERS,
        game: game, groupsOf: groupsOf, hasRow: hasRow, paceOptions: paceOptions, paceEnabled: paceEnabled, normalizeChoice: normalizeChoice,
        resolveForm: resolveForm, timerOf: timerOf, rowsInEffect: rowsInEffect
    };
});
