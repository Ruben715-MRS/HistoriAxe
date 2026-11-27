// « Classer par superficie » (js/rankOrderCore.js, champ `area` de assets/geo/countries-facts.json).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const A = require('../js/rankOrderCore.js');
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
    const mode = fs.readFileSync(path.join(root, 'js/modes/rankorder.js'), 'utf8');
    // Les deux jeux se lancent depuis le panneau des jeux de géographie (js/geoLaunchCore.js).
    const launch = require('../js/geoLaunchCore.js');
    ['area', 'pop'].forEach(metric => {
        const g = launch.game('geoquiz.' + metric);
        assert.ok(g && g.start === 'openRankOrder' && g.form === metric, metric);
    });
    ['ro-status', 'ro-play', 'ro-end', 'ro-options', 'ro-feedback', 'ro-reveal', 'ro-next', 'ro-reset', 'ro-sequence'].forEach(id => assert.match(html, new RegExp('id="' + id + '"'), id));
    assert.ok(html.indexOf('<script src="js/rankOrderCore.js">') < html.indexOf('<script src="js/modes/rankorder.js">'));
    assert.match(sw, /\.\/js\/rankOrderCore\.js/);
    assert.match(sw, /\.\/js\/modes\/rankorder\.js/);
    const used = new Set();
    for (const src of [html, mode]) for (const m of src.matchAll(/(?:data-i18n="|t\(')rankorder\.([a-z_]+)(?=["'])/g)) { if (!m[1].endsWith('_')) used.add(m[1]); }
    // les clés construites : t('rankorder.title_' + metric), ask_, reveal_title_, credit_
    ['title', 'ask', 'reveal_title', 'credit'].forEach(k => ['area', 'pop'].forEach(metric => used.add(k + '_' + metric)));
    assert.ok(used.size >= 14, 'clés : ' + used.size);
    const en = JSON.parse(fs.readFileSync(path.join(root, 'ui/en.json'), 'utf8'));
    used.forEach(k => { assert.ok(fr.rankorder[k], 'clé manquante : rankorder.' + k); assert.ok(en.rankorder[k], 'en : clé manquante : rankorder.' + k); });
    assert.ok(fr.geoquiz.menu_area && fr.geoquiz.menu_pop && en.geoquiz.menu_pop);
});

test('population : des repères connus, et chaque pays a une population', () => {
    // seule l'Antarctique n'a pas de population, et elle n'est jamais proposée
    assert.deepEqual(facts.filter(c => typeof c.pop !== 'number').map(c => c.id), ['ATA']);
    facts.filter(c => c.id !== 'ATA').forEach(c => assert.ok(c.pop > 0, c.id));
    const pop = id => byId.get(id).pop;
    assert.ok(pop('IND') > pop('CHN') && pop('CHN') > pop('USA') && pop('USA') > pop('IDN') && pop('FRA') > pop('ESP') && pop('ESP') > pop('POL'));
    assert.ok(pop('VAT') < 1000 && pop('MCO') < 50000 && pop('CHN') > 1.3e9);
});

test('population : 3, 4 ou 5 pays, dix questions toutes différentes, écart d\'au moins 25 % (20 % en difficile), du plus peuplé au moins peuplé', () => {
    [['easy', 3, 1.25], ['medium', 4, 1.25], ['hard', 5, 1.2]].forEach(([level, size, ratio]) => {
        for (let seed = 1; seed <= 25; seed++) {
            const p = pool({ level });
            const game = A.generate(p, level, { rng: seeded(seed), metric: 'pop' });
            assert.equal(game.length, 10, level + ' : dix questions');
            assert.equal(new Set(game.map(q => q.ids.slice().sort().join('|'))).size, 10);
            game.forEach(q => {
                assert.equal(q.metric, 'pop'); assert.equal(q.size, size); assert.ok(A.isValid(q, p));
                const pops = q.ids.map(id => byId.get(id).pop);
                assert.deepEqual(pops.slice().sort((a, b) => b - a), pops, 'du plus peuplé au moins peuplé');
                for (let i = 1; i < pops.length; i++) assert.ok(pops[i - 1] >= pops[i] * ratio, q.ids + ' : ' + pops);
                assert.ok(q.options.every(o => o.amount === byId.get(o.id).pop), 'amount : la population');
                assert.notDeepEqual(q.options.map(o => o.id), q.ids);
            });
        }
    });
});

test('le critère : sans critère, ou inconnu, c\'est la superficie ; une question de superficie ne valide pas en population', () => {
    const p = pool({ level: 'easy' });
    assert.equal(A.generate(p, 'easy', { rng: seeded(1) })[0].metric, 'area');
    assert.equal(A.generate(p, 'easy', { rng: seeded(1), metric: 'nimporte' })[0].metric, 'area');
    const q = A.generate(p, 'easy', { rng: seeded(1), metric: 'area' })[0];
    assert.ok(A.isValid(q, p));
    assert.ok(!A.isValid(Object.assign({}, q, { metric: 'autre' }), p));
    assert.ok(A.METRICS.length === 2);
});

test('l\'affichage des populations', () => {
    assert.equal(A.populationText(1_410_000_000), '1,41\u00a0milliard\u00a0d\u2019habitants');
    assert.equal(A.populationText(68_400_000), '68,4\u00a0millions\u00a0d\u2019habitants');
    assert.equal(A.populationText(56_000), '56\u00a0000\u00a0habitants');
    assert.equal(A.populationText(800), '800\u00a0habitants');
    assert.equal(A.amountText('pop', 68_400_000), A.populationText(68_400_000));
    assert.equal(A.amountText('area', 2593), A.areaText(2593));
});
