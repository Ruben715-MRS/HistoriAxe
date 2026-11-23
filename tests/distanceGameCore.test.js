// Distance à l'estime : distances, curseur, points et questions (« km » et « closest »).
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/distanceGameCore.js');
const cities = require('../assets/geo/cities.json').cities;
const byId = new Map(cities.map(c => [c.id, c]));

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const city = name => cities.find(c => c.n === name);

test('la distance orthodromique est juste', () => {
    const km = D.between(city('Paris'), city('Londres'));
    assert.ok(km > 335 && km < 355, 'Paris–Londres ' + km);
    assert.ok(Math.abs(D.distanceKm([0, 0], [180, 0]) - 20015) < 20);
    assert.equal(D.distanceKm([2, 48], [2, 48]), 0);
});

test('le curseur est croissant, fin au début, et se retrouve', () => {
    assert.equal(D.positionToKm(0), 0);
    assert.equal(D.positionToKm(1), D.MAX_KM);
    let last = -1;
    for (let p = 0; p <= 1; p += 0.01) { const km = D.positionToKm(p); assert.ok(km >= last); last = km; }
    assert.ok(D.positionToKm(0.05) <= 100, 'les courtes distances sont lisibles : ' + D.positionToKm(0.05));
    [300, 1500, 5000, 12000].forEach(km => assert.ok(Math.abs(D.positionToKm(D.kmToPosition(km)) - km) <= 60, km));
    assert.equal(D.positionToKm(-3), 0);
    assert.equal(D.positionToKm(7), D.MAX_KM);
});

test('les kilomètres s\'arrondissent selon l\'échelle', () => {
    assert.equal(D.roundKm(1234), 1230);
    assert.equal(D.roundKm(4120), 4100);
    assert.equal(D.roundKm(9449), 9400);
});

test('les points : 100 pour le juste, en proportion de la distance, jamais négatifs', () => {
    assert.equal(D.points(5000, 5000), 100);
    assert.ok(D.points(5500, 5000) > 70 && D.points(5500, 5000) < 80, '10 % d\'erreur');
    assert.ok(D.points(7000, 5000) < D.points(5500, 5000));
    assert.ok(D.points(300, 800) < D.points(1000, 800), 'se tromper de 500 km sur 800 km coûte plus que de 200');
    assert.ok(D.points(0, 19000) >= 0);
    assert.equal(D.verdict(95), 'exact');
    assert.equal(D.verdict(70), 'close');
    assert.equal(D.verdict(20), 'far');
});

test('les kilomètres se lisent avec des espaces insécables', () => {
    assert.equal(D.formatKm(8412), '8 412 km');
    assert.equal(D.formatKm(12), '12 km');
});

test('les villes admises dépendent de la difficulté', () => {
    const easy = D.eligibleCities(cities, 'easy'), hard = D.eligibleCities(cities, 'hard');
    assert.ok(easy.length < D.eligibleCities(cities, 'medium').length && D.eligibleCities(cities, 'medium').length < hard.length);
    assert.ok(easy.every(c => c.cap || c.pop >= 2000000));
});

test('« km » : deux villes de pays différents, la distance réelle, chaque ville une fois', () => {
    ['easy', 'medium', 'hard'].forEach((difficulty, i) => {
        const qs = D.kmQuestions(cities, { count: 10, difficulty, rng: seeded(10 + i) });
        assert.equal(qs.length, 10, difficulty);
        const seen = new Set();
        qs.forEach(q => {
            const a = byId.get(q.a), b = byId.get(q.b);
            assert.notEqual(a.cc, b.cc);
            assert.ok(Math.abs(D.between(a, b) - q.km) <= 1);
            assert.ok(q.km >= D.MIN_KM && q.km <= 19000);
            [q.a, q.b].forEach(id => { assert.ok(!seen.has(id)); seen.add(id); });
        });
    });
});

test('« closest » : la bonne réponse est nettement la plus proche, les villes sont de pays différents', () => {
    const qs = D.closestQuestions(cities, { count: 10, difficulty: 'medium', rng: seeded(20) });
    assert.ok(qs.length >= 8, qs.length + ' questions');
    qs.forEach(q => {
        const ref = byId.get(q.ref);
        assert.equal(q.options.length, D.CLOSEST_OPTIONS);
        assert.ok(q.options.includes(q.answer));
        assert.equal(new Set(q.options.map(id => byId.get(id).cc).concat(ref.cc)).size, D.CLOSEST_OPTIONS + 1, 'quatre pays distincts');
        const ranked = q.options.map(id => D.between(ref, byId.get(id))).sort((x, y) => x - y);
        assert.equal(Math.round(D.between(ref, byId.get(q.answer))), Math.round(ranked[0]));
        assert.ok(ranked[1] / ranked[0] >= 1.35 && ranked[1] - ranked[0] >= 400, 'écart net');
        q.options.forEach(id => assert.ok(Math.abs(q.kms[id] - D.between(ref, byId.get(id))) <= 1));
    });
});

test('une liste vide ou trop courte ne plante pas', () => {
    assert.deepEqual(D.generate('km', [], {}), []);
    assert.deepEqual(D.generate('closest', cities.slice(0, 2), {}), []);
});
