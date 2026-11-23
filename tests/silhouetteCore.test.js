// Silhouettes de pays : le contour (partie principale, antiméridien, échelle commune), les pays posés et les questions.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/silhouetteCore.js');
const facts = require('../assets/geo/countries-facts.json').countries;
const geometries = new Map(require('../assets/geo/countries.json').features.map(f => [f.properties.id, f.geometry]));
const byId = new Map(facts.map(c => [c.id, c]));

// Un générateur pseudo-aléatoire fixe : les tests ne dépendent pas du hasard.
function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const pool = S.eligiblePool(facts, geometries);

test('chaque pays posé a un contour plein, sans territoire ni entité contestée ni Antarctique', () => {
    assert.ok(pool.length > 120, 'il reste ' + pool.length + ' pays');
    pool.forEach(c => {
        assert.ok(!['territoire', 'contesté'].includes(c.st), c.n);
        assert.notEqual(c.cont, 'Antarctique');
        assert.ok(c.area >= S.MIN_AREA, c.n);
        assert.ok(S.shapeOf(geometries.get(c.id), c.id).fill >= S.MIN_FILL, c.n);
    });
});

test('les archipels et les micro-États ne sont pas posés', () => {
    const ids = new Set(pool.map(c => c.id));
    ['BHS', 'CPV', 'VUT', 'SLB', 'LUX', 'MLT', 'ATA'].forEach(id => assert.ok(!ids.has(id), id));
    ['FRA', 'USA', 'RUS', 'JPN', 'IDN', 'BRA'].forEach(id => assert.ok(ids.has(id), id));
});

test('la France est dessinée sans la Guyane, les États-Unis sans l\'Alaska, la Russie d\'un seul tenant', () => {
    const fra = S.shapeOf(geometries.get('FRA'), 'FRA');
    assert.ok(fra.w < 1300 && fra.h < 1300, 'France ' + fra.w + ' × ' + fra.h);
    const usa = S.shapeOf(geometries.get('USA'), 'USA');
    assert.ok(usa.w < 5200 && usa.w > 3500, 'États-Unis ' + usa.w);
    const rus = S.shapeOf(geometries.get('RUS'), 'RUS');
    assert.ok(rus.w > 6000 && rus.w < 12000, 'Russie ' + rus.w + ' (l\'antiméridien doit être recollé)');
});

test('le dessin est en kilomètres, centré, et son cadre est exact', () => {
    pool.forEach(c => {
        const s = S.shapeOf(geometries.get(c.id), c.id);
        assert.match(s.d, /^M-?\d/);
        assert.ok(s.w > 0 && s.h > 0, c.n);
        const nums = s.d.match(/-?\d+(\.\d+)?/g).map(Number);
        const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
        assert.ok(Math.abs((Math.max(...xs) - Math.min(...xs)) - s.w) < 1, c.n + ' largeur');
        assert.ok(Math.abs((Math.max(...ys) - Math.min(...ys)) - s.h) < 1, c.n + ' hauteur');
        assert.ok(Math.abs(Math.max(...xs) + Math.min(...xs)) < 1, c.n + ' centré');
    });
});

test('la taille d\'un pays est cohérente avec sa superficie (le dessin est à l\'échelle)', () => {
    // Le cadre d'un pays plein est de l'ordre de sa superficie : un contour dessiné en degrés ferait fausse route d'un facteur énorme.
    ['BRA', 'AUS', 'FRA', 'ITA'].forEach(id => {
        const s = S.shapeOf(geometries.get(id), id);
        const ratio = (s.w * s.h) / byId.get(id).area;
        assert.ok(ratio > 0.8 && ratio < 4, id + ' ' + ratio.toFixed(2));
    });
});

test('deux silhouettes comparées partagent un cadre assez grand pour les deux', () => {
    const a = S.shapeOf(geometries.get('RUS'), 'RUS'), b = S.shapeOf(geometries.get('CHE'), 'CHE');
    const side = S.sharedSide([a, b]);
    assert.ok(side >= a.w && side >= a.h && side >= b.w && side >= b.h);
});

test('« name » : quatre noms distincts dont le bon, jamais deux fois le même pays', () => {
    const qs = S.nameQuestions(pool, { count: 10, rng: seeded(1) });
    assert.equal(qs.length, 10);
    assert.equal(new Set(qs.map(q => q.target)).size, 10);
    qs.forEach(q => {
        assert.equal(q.options.length, S.OPTIONS);
        assert.equal(new Set(q.options).size, S.OPTIONS);
        assert.ok(q.options.includes(q.target));
    });
});

test('« name » difficile : les mauvaises réponses sont de la même région autant que possible', () => {
    const qs = S.nameQuestions(pool, { count: 10, difficulty: 'hard', rng: seeded(2) });
    let sameContinent = 0, total = 0;
    qs.forEach(q => q.options.filter(id => id !== q.target).forEach(id => { total++; if (byId.get(id).cont === byId.get(q.target).cont) sameContinent++; }));
    assert.ok(sameContinent / total > 0.8, sameContinent + '/' + total);
});

test('« bigger » : la bonne réponse est la plus étendue, avec un écart net, chaque pays une fois', () => {
    const qs = S.biggerQuestions(pool, { count: 10, rng: seeded(3) });
    assert.ok(qs.length >= 8);
    const seen = new Set();
    qs.forEach(q => {
        assert.equal(q.options.length, 2);
        const [a, b] = q.options.map(id => byId.get(id));
        assert.equal(q.answer, (a.area > b.area ? a : b).id);
        assert.ok(Math.max(a.area, b.area) / Math.min(a.area, b.area) >= S.MIN_RATIO);
        q.options.forEach(id => { assert.ok(!seen.has(id)); seen.add(id); });
    });
});

test('une zone trop petite donne peu de questions, pas de plantage', () => {
    const few = pool.slice(0, 3);
    assert.deepEqual(S.nameQuestions(few, { count: 10 }), []);
    assert.ok(S.biggerQuestions(few, { count: 10 }).length <= 1);
    assert.deepEqual(S.generate('name', [], {}), []);
});
