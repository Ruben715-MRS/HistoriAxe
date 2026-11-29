// L'écran Géographie (js/geoHubCore.js) : chaque territoire et chaque thème, leurs sujets et leurs jeux ; aucun jeu du catalogue
// n'est hors d'atteinte ; les textes existent en français et en anglais ; les silhouettes des tuiles sont là.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../js/geoHubCore.js');
const L = require('../js/geoLaunchCore.js');
const Session = require('../js/geoQuizSessionCore.js');
const Admin = require('../js/adminCore.js');
const SHAPES = require('../js/geoHubShapes.js');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('chaque page : un identifiant unique, un groupe connu, des sujets non vides, des jeux du catalogue', () => {
    const ids = new Set();
    H.PAGES.forEach(p => {
        assert.ok(!ids.has(p.id), 'doublon ' + p.id);
        ids.add(p.id);
        assert.ok(H.GROUPS.includes(p.group), p.id);
        assert.ok(p.subjects.length > 0, p.id);
        p.subjects.forEach(s => {
            assert.ok(s.items.length > 0, p.id + '.' + s.key);
            s.items.forEach(it => {
                if (it.game) assert.ok(L.game(it.game), p.id + ' : jeu inconnu ' + it.game);
                else assert.ok(it.open === 'physical' && L.VERBS.includes(it.verb), p.id + ' : écran à part inconnu');
            });
        });
        if (p.mix) assert.equal(L.game(p.mix).verb, 'melanger');
    });
    assert.deepEqual(H.pagesOf('world').map(p => p.id), ['world', 'europe', 'africa', 'asia', 'americas', 'oceania']);
    assert.deepEqual(H.pagesOf('detail').map(p => p.id), ['france', 'us', 'ca', 'de', 'it', 'cn'], 'la France en tête, avec les autres pays détaillés');
});

test('tous les jeux du catalogue sont joignables depuis l\'écran Géographie', () => {
    const reached = new Set(H.reachableGames());
    L.GAMES.forEach(g => assert.ok(reached.has(g.id), g.id + ' n\'est sur aucune page'));
});

test('le territoire règle la zone et le pays d\'avance : des valeurs connues, et leurs lignes « Où ? » ne sont pas répétées', () => {
    const zones = Session.ZONES.map(z => z.key);
    H.PAGES.forEach(p => {
        if (p.ctx.zone) assert.ok(zones.includes(p.ctx.zone), p.id + ' : zone ' + p.ctx.zone);
        if (p.ctx.area) assert.ok(Admin.AREAS.includes(p.ctx.area), p.id + ' : pays ou continent ' + p.ctx.area);
    });
    assert.deepEqual(H.presetRows({ zone: 'europe', area: 'eu' }), ['zone', 'area']);
    assert.deepEqual(H.presetRows({}), []);
    // « Remplir la carte » partout : chaque continent, le monde entier (194 États), la France par départements et par régions.
    const games = id => H.page(id).subjects.flatMap(s => s.items.map(it => it.game));
    ['world', 'europe', 'africa', 'asia', 'americas', 'oceania', 'france', 'us', 'ca', 'de', 'it', 'cn'].forEach(id => assert.ok(games(id).includes('admin.fill'), id));
    assert.equal(H.page('world').ctx.area, 'wd');
    const fills = H.page('france').subjects.flatMap(s => s.items.filter(it => it.game === 'admin.fill').map(it => it.ctx.area));
    assert.deepEqual(fills, ['fr', 'frreg']);
    fills.forEach(a => assert.ok(Admin.AREAS.includes(a)));
    // Les jeux d'un pays détaillé portent sur ses zones.
    ['us', 'ca', 'de', 'it', 'cn'].forEach(id => assert.deepEqual(games(id).sort(), ['admin.capital', 'admin.fill', 'admin.locate', 'admin.shape']));
});

test('deux jeux d\'un même sujet qui ont la même façon de jouer portent un libellé qui les distingue', () => {
    H.PAGES.forEach(p => p.subjects.forEach(s => {
        const byVerb = {};
        s.items.forEach(it => {
            const verb = it.game ? L.game(it.game).verb : it.verb;
            (byVerb[verb] = byVerb[verb] || []).push(it);
        });
        Object.values(byVerb).filter(list => list.length > 1).forEach(list => {
            const labels = list.map(it => it.label);
            assert.ok(labels.filter(Boolean).length >= list.length - 1, p.id + '.' + s.key + ' : libellés manquants');
            assert.equal(new Set(labels).size, labels.length, p.id + '.' + s.key + ' : libellés en double');
        });
    }));
});

test('les textes de chaque page, de chaque sujet et de chaque libellé, en français et en anglais', () => {
    ['fr', 'en'].forEach(lang => {
        const ui = JSON.parse(read('ui/' + lang + '.json')).geohub;
        assert.ok(ui, lang);
        H.PAGES.forEach(p => {
            assert.ok(ui['page_' + p.id], lang + ' : page_' + p.id);
            if (p.group !== 'world') assert.ok(ui['sub_' + p.id], lang + ' : sub_' + p.id);
            p.subjects.forEach(s => {
                const key = 'subject_' + s.key + (s.key === 'zones' ? '_' + p.id : '');
                assert.ok(ui[key], lang + ' : ' + key);
                s.items.forEach(it => { if (it.label) assert.ok(ui['pill_' + it.label], lang + ' : pill_' + it.label); });
            });
        });
        assert.ok(ui.pill_mix);
    });
});

test('les silhouettes des tuiles : les cinq continents et les cinq pays détaillés, chargées et mises en cache', () => {
    // Un pays par entrée (pour le colorer selon sa maîtrise), rangé par continent ; les cinq continents sont là.
    const conts = new Set(Object.values(SHAPES.world).map(([c]) => c));
    ['af', 'am', 'as', 'eu', 'oc'].forEach(k => assert.ok(conts.has(k), k));
    ['FRA', 'BRA', 'NGA', 'JPN', 'AUS'].forEach(id => assert.match(SHAPES.world[id][1], /^M-?\d/, id));
    // Les 96 départements de métropole, pour la carte de maîtrise de la France.
    assert.equal(Object.keys(SHAPES.frdep).length, 96);
    assert.ok(SHAPES.frdep['29'] && SHAPES.frdep['2A'] && !SHAPES.frdep['971']);
    ['USA', 'CAN', 'DEU', 'ITA', 'CHN'].forEach(k => assert.match(SHAPES.countries[k], /^M-?\d/, k));
    const html = read('index.html');
    const sw = read('sw.js');
    ['js/geoHubCore.js', 'js/geoHubShapes.js', 'js/geoMasteryCore.js', 'js/app/geo-hub.js'].forEach(f => {
        assert.ok(html.includes('<script src="' + f + '">'), f + ' dans index.html');
        assert.ok(sw.includes("'./" + f + "'"), f + ' dans sw.js');
    });
    assert.ok(html.indexOf('<script src="js/app/geo-launch.js">') < html.indexOf('<script src="js/app/geo-hub.js">'), 'geo-hub.js reprend glIcon et GL_FR de geo-launch.js');
});
