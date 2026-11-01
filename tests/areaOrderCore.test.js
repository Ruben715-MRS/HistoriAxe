// « Classer par superficie » (js/areaOrderCore.js, champ `area` de assets/geo/countries-facts.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../js/areaOrderCore.js');
const Session = require('../js/geoQuizSessionCore.js');

const root = path.join(__dirname, '..');
const facts = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/countries-facts.json'), 'utf8')).countries;
const seeded = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const byId = new Map(facts.map(c => [c.id, c]));
const pool = prefs => Session.quizPool(facts, Object.assign({ zone: 'world', level: 'hard' }, prefs));

test('chaque pays a une superficie plausible, en km²', () => {
    facts.forEach(c => { assert.equal(typeof c.area, 'number', c.id + ' : superficie'); assert.ok(c.area > 0, c.id); });
    const area = id => byId.get(id).area;
    // des repères connus, à quelques pour cent près (les sources divergent)
    const near = (id, km2, tol = 0.06) => assert.ok(Math.abs(area(id) / km2 - 1) < tol, id + ' : ' + area(id) + ' km², attendu ≈ ' + km2);
    near('RUS', 17_100_000); near('CAN', 9_985_000); near('FRA', 644_000, 0.1); near('DEU', 357_000); near('JPN', 378_000); near('BRA', 8_516_000); near('IND', 3_287_000);
    near('MCO', 2.0, 0.15); near('VAT', 0.49, 0.2); near('LUX', 2_586); near('KOS', 10_887); near('SDS', 644_329);
    assert.ok(area('RUS') > area('CAN') && area('CAN') > area('CHN') && area('FRA') > area('ESP') && area('ESP') > area('DEU'));
});

test('3 pays en facile, 4 en moyen, 5 en difficile ; dix questions, toutes différentes', () => {
    [['easy', 3], ['medium', 4], ['hard', 5]].forEach(([level, size]) => {
        for (let seed = 1; seed <= 25; seed++) {
            const p = pool({ level });
            const game = A.generate(p, level, { rng: seeded(seed) });
            assert.equal(game.length, 10, level + ' : dix questions');
            assert.equal(new Set(game.map(q => q.ids.slice().sort().join('|'))).size, 10, 'pas deux fois le même classement');
            game.forEach(q => { assert.equal(q.size, size); assert.equal(q.ids.length, size); assert.equal(q.options.length, size); assert.ok(A.isValid(q, p)); });
        }
    });
});

test('l\'ordre juste va du plus grand au plus petit, avec un écart d\'au moins 25 % (20 % en difficile) entre voisins', () => {
    [['easy', 1.25], ['medium', 1.25], ['hard', 1.2]].forEach(([level, ratio]) => {
        for (let seed = 1; seed <= 25; seed++) {
            A.generate(pool({ level }), level, { rng: seeded(seed) }).forEach(q => {
                const areas = q.ids.map(id => byId.get(id).area);
                assert.deepEqual(areas.slice().sort((a, b) => b - a), areas, 'du plus grand au plus petit');
                for (let i = 1; i < areas.length; i++) assert.ok(areas[i - 1] >= areas[i] * ratio, q.ids + ' : ' + areas);
                assert.notDeepEqual(q.options.map(o => o.id), q.ids, 'jamais déjà dans le bon ordre');
            });
        }
    });
});

test('l\'Antarctique et les pays sans superficie ne sont jamais proposés', () => {
    const ata = { id: 'ATA', n: 'Antarctique', area: 13_720_000 };
    for (let seed = 1; seed <= 20; seed++) {
        A.generate(facts.concat([ata]), 'hard', { rng: seeded(seed), count: 30 }).forEach(q => assert.ok(!q.ids.includes('ATA')));
    }
    assert.equal(A.eligible([{ id: 'X', n: 'X' }, { id: 'Y', n: 'Y', area: 5 }]).length, 1);
});

test('les réglages du Quiz des pays bornent les pays : une zone, une difficulté', () => {
    const asia = Session.quizPool(facts, { zone: 'asia', level: 'medium' });
    const ids = new Set(asia.map(c => c.id));
    A.generate(asia, 'medium', { rng: seeded(5) }).forEach(q => q.ids.forEach(id => assert.ok(ids.has(id), id + ' hors de la zone')));
    // le jeu de pays peut être trop petit pour dix classements distincts : on en rend moins, jamais de doublon ni de classement bancal
    const small = Session.quizPool(facts, { zone: 'oceania', level: 'easy' });
    const game = A.generate(small, 'hard', { rng: seeded(5) });
    assert.ok(game.length <= 10);
    game.forEach(q => assert.ok(A.isValid(q, small)));
    assert.deepEqual(A.generate(facts.slice(0, 2), 'easy', { rng: seeded(1) }), []);
});

test('le barème : 100 points répartis entre les pays bien placés', () => {
    assert.equal(A.points(['a', 'b', 'c'], ['a', 'b', 'c']), 100);
    assert.equal(A.points(['a', 'c', 'b'], ['a', 'b', 'c']), 33);
    assert.equal(A.points(['b', 'a', 'c'], ['a', 'b', 'c']), 33);
    assert.equal(A.points(['c', 'b', 'a'], ['a', 'b', 'c']), 33);
    assert.equal(A.points(['x', 'y', 'z'], ['a', 'b', 'c']), 0);
    assert.equal(A.points(['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd']), 100);
    assert.equal(A.points(['a', 'b', 'd', 'c'], ['a', 'b', 'c', 'd']), 50);
    assert.equal(A.points(['a', 'b', 'c', 'e', 'd'], ['a', 'b', 'c', 'd', 'e']), 60);
    assert.equal(A.placed(['a', 'b', 'd', 'c'], ['a', 'b', 'c', 'd']), 2);
});

test('l\'affichage des superficies', () => {
    assert.equal(A.areaText(17075400), '17 075 400 km²');
    assert.equal(A.areaText(2593), '2 593 km²');
    assert.equal(A.areaText(2.1), '2,1 km²');
    assert.equal(A.areaText(33), '33 km²');
});

test('l\'écran : le bouton du menu du Quiz des pays, les scripts dans l\'ordre, le service worker et les textes d\'interface', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    const fr = JSON.parse(fs.readFileSync(path.join(root, 'ui/fr.json'), 'utf8'));
    const mode = fs.readFileSync(path.join(root, 'js/modes/areaorder.js'), 'utf8');
    assert.match(html, /onclick="openAreaOrder\(\)"/);
    ['ao-status', 'ao-play', 'ao-end', 'ao-options', 'ao-feedback', 'ao-reveal', 'ao-next', 'ao-reset', 'ao-sequence'].forEach(id => assert.match(html, new RegExp('id="' + id + '"'), id));
    assert.ok(html.indexOf('<script src="js/areaOrderCore.js">') < html.indexOf('<script src="js/modes/areaorder.js">'));
    assert.match(sw, /\.\/js\/areaOrderCore\.js/);
    assert.match(sw, /\.\/js\/modes\/areaorder\.js/);
    const used = new Set();
    for (const src of [html, mode]) for (const m of src.matchAll(/(?:data-i18n="|t\(')areaorder\.([a-z_]+)(?=["'])/g)) used.add(m[1]);
    assert.ok(used.size >= 12, 'clés : ' + used.size);
    used.forEach(k => assert.ok(fr.areaorder[k], 'clé manquante : areaorder.' + k));
    assert.ok(fr.geoquiz.menu_area);
});
