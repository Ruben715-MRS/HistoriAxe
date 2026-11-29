// Le lanceur des jeux de géographie (js/geoLaunchCore.js) : un catalogue rangé par façon de jouer, les réglages de chaque jeu,
// la forme réellement lancée (Réponse, Rythme, Joueurs), et les textes du catalogue dans toutes les langues.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/geoLaunchCore.js');
const Session = require('../js/geoQuizSessionCore.js');
const France = require('../js/franceCore.js');
const Admin = require('../js/adminCore.js');
const CityGame = require('../js/cityGameCore.js');
const WritingQuiz = require('../js/writingQuizCore.js');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('chaque jeu a un identifiant unique, un écran connu, une façon de jouer connue et des réglages connus', () => {
    const ids = new Set();
    L.GAMES.forEach(g => {
        assert.ok(!ids.has(g.id), 'doublon ' + g.id);
        ids.add(g.id);
        assert.equal(g.id.split('.')[0], g.screen, g.id);
        assert.ok(L.SCREENS[g.screen], 'écran inconnu ' + g.screen);
        assert.ok(L.VERBS.includes(g.verb), 'façon de jouer inconnue ' + g.verb);
        g.rows.forEach(r => assert.ok(L.ROWS.includes(r), g.id + ' : réglage inconnu ' + r));
        assert.ok(!(g.rows.includes('level') && g.rows.includes('fillmode')), g.id + ' : un seul niveau par jeu');
    });
});

test('les formes du catalogue existent dans les modules de jeu', () => {
    const cities = CityGame.FORMS.concat(['photo', 'history']);
    const geogames = (read('js/modes/geogames.js').match(/const GG_NEEDS = \{([\s\S]*?)\};/)[1].match(/(\w+):/g) || []).map(s => s.slice(0, -1));
    const known = {
        geoquiz: Session.FORMS.concat(['area', 'pop']), cities: cities, admin: Admin.FORMS.concat(['fill']),
        france: France.FORMS, geogames: geogames, writingquiz: WritingQuiz.FORMS
    };
    L.GAMES.forEach(g => assert.ok(known[g.screen].includes(g.form), g.id + ' : forme ' + g.form + ' inconnue'));
});

test('aucun jeu actuel n\'est perdu : toutes les formes de chaque écran sont au catalogue', () => {
    const forms = screen => L.GAMES.filter(g => g.screen === screen).map(g => g.form);
    France.FORMS.forEach(f => assert.ok(forms('france').includes(f), 'France : ' + f));
    Admin.FORMS.forEach(f => assert.ok(forms('admin').includes(f), 'Régions du monde : ' + f));
    WritingQuiz.FORMS.forEach(f => assert.ok(forms('writingquiz').includes(f), 'Écritures : ' + f));
    CityGame.FORMS.concat(['photo', 'history']).forEach(f => assert.ok(forms('cities').includes(f), 'Villes : ' + f));
    // Quiz des pays : les formes de menu (pas le défi du jour, la semaine, ni les pays faibles), qcm/typed et mix/burst/survival/duel passant par les réglages.
    const reached = new Set(forms('geoquiz'));
    ['typed', 'burst', 'survival', 'duel'].forEach(f => reached.add(f));
    Session.FORMS.filter(f => !['daily', 'weekly', 'weak'].includes(f)).forEach(f => assert.ok(reached.has(f), 'Quiz des pays : ' + f));
});

test('groupsOf range les jeux dans l\'ordre des façons de jouer, sans groupe vide', () => {
    Object.keys(L.SCREENS).forEach(screen => {
        const groups = L.groupsOf(screen);
        assert.ok(groups.length > 0, screen);
        const order = groups.map(g => L.VERBS.indexOf(g.verb));
        assert.deepEqual(order, order.slice().sort((a, b) => a - b), screen);
        groups.forEach(g => assert.ok(g.games.length > 0));
    });
    assert.deepEqual(L.groupsOf('admin').map(g => g.verb), ['situer', 'reconnaitre', 'nommer', 'remplir']);
});

test('resolveForm : Réponse, Rythme et Joueurs choisissent la forme lancée', () => {
    const names = L.game('geoquiz.names');
    assert.equal(L.resolveForm(names, {}), 'qcm');
    assert.equal(L.resolveForm(names, { answer: 'type' }), 'typed');
    const mix = L.game('geoquiz.mix');
    assert.equal(L.resolveForm(mix, { pace: 7 }), 'mix');
    assert.equal(L.resolveForm(mix, { pace: 'burst' }), 'burst');
    assert.equal(L.resolveForm(mix, { pace: 'survival' }), 'survival');
    assert.equal(L.resolveForm(mix, { pace: 'burst', players: 'duo' }), 'duel');
    // Rafale et Survie n'existent que dans « Tout mélanger » : ailleurs, la forme du jeu ne change pas.
    assert.equal(L.resolveForm(L.game('geoquiz.flag'), { pace: 'burst' }), 'flag');
    assert.equal(L.resolveForm(L.game('france.dep_code'), { answer: 'type' }), 'dep_code');
});

test('Rythme : chronos partout, Rafale et Survie seulement pour « Tout mélanger » joué seul', () => {
    assert.deepEqual(L.paceOptions(L.game('geoquiz.flag')), [0, 15, 7, 3]);
    assert.deepEqual(L.paceOptions(L.game('geoquiz.mix')), [0, 15, 7, 3, 'burst', 'survival']);
    assert.deepEqual(L.paceOptions(L.game('geoquiz.mystery')), [], 'le Pays mystère n\'a pas de chrono');
    assert.deepEqual(L.paceOptions(L.game('admin.fill')), []);
    const mix = L.game('geoquiz.mix');
    assert.equal(L.paceEnabled(mix, 'burst', { players: 'solo' }), true);
    assert.equal(L.paceEnabled(mix, 'burst', { players: 'duo' }), false);
    assert.equal(L.paceEnabled(mix, 7, { players: 'duo' }), true);
    assert.equal(L.timerOf('burst', 7), 7, 'Rafale ne change pas le chrono enregistré');
    assert.equal(L.timerOf(3, 7), 3);
    // Le chrono du catalogue suit celui des réglages partagés.
    L.PACE_TIMERS.forEach(s => assert.ok(Session.TIMERS.includes(s)));
});

test('rowsInEffect : ni longueur en Rafale ni en Survie', () => {
    const mix = L.game('geoquiz.mix');
    assert.ok(L.rowsInEffect(mix, { pace: 0 }).includes('length'));
    assert.ok(!L.rowsInEffect(mix, { pace: 'burst' }).includes('length'));
    assert.ok(L.rowsInEffect(mix, { pace: 'burst' }).includes('pace'), 'on peut revenir à un chrono');
});

test('normalizeChoice ramène les valeurs inconnues aux valeurs par défaut', () => {
    assert.deepEqual(L.normalizeChoice({ pace: 99, answer: 'x', players: 'trio' }), { pace: 0, answer: 'choose', players: 'solo' });
    assert.deepEqual(L.normalizeChoice(null), { pace: 0, answer: 'choose', players: 'solo' });
});

test('chaque jeu, chaque façon de jouer et chaque réglage a ses textes en français et en anglais', () => {
    ['fr', 'en'].forEach(lang => {
        const ui = JSON.parse(read('ui/' + lang + '.json')).geolaunch;
        assert.ok(ui, lang + ' : section geolaunch');
        L.VERBS.forEach(v => {
            assert.ok(ui['verb_' + v], lang + ' : verb_' + v);
            assert.ok(ui['verb_' + v + '_rule'], lang + ' : verb_' + v + '_rule');
        });
        L.GAMES.forEach(g => {
            const k = g.id.replace('.', '_');
            assert.ok(ui['game_' + k], lang + ' : game_' + k);
            assert.ok(ui['game_' + k + '_desc'], lang + ' : game_' + k + '_desc');
        });
        L.ROWS.forEach(r => assert.ok(ui['row_' + r], lang + ' : row_' + r));
    });
});

test('chaque jeu du catalogue a son propre aperçu (js/app/geo-previews.js), et chaque zone ses exemples', () => {
    const src = read('js/app/geo-previews.js');
    const cases = new Set([...src.matchAll(/case '([a-z]+\.[a-z_]+)'/g)].map(m => m[1]));
    L.GAMES.forEach(g => assert.ok(cases.has(g.id), g.id + ' : pas d\'aperçu à lui'));
    const zones = Session.ZONES.map(z => z.key);
    zones.forEach(z => assert.match(src, new RegExp('\\n    ' + z + ': \\{\\n        c: \''), z + ' : exemples'));
    // Chaque drapeau d'exemple est dessiné.
    [...src.matchAll(/flag: '([a-z]+)'/g)].forEach(m => assert.match(src, new RegExp('\\n    ' + m[1] + ": '<"), 'drapeau ' + m[1]));
    assert.ok(!/glPreview/.test(read('js/app/geo-launch.js')), 'l\'ancien aperçu par façon de jouer a disparu');
});
