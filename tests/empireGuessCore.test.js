// Devine l'empire : cadre et tracé des cartes muettes, questions « who » (quel empire ?) et « order » (remettre dans l'ordre).
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/empireGuessCore.js');
const H = require('../js/historyMapsCore.js');
const sea = require('../assets/geo/sea.json');

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('les années se disent avec « av. J.-C. »', () => {
    assert.equal(E.formatYear(-753), '753 av. J.-C.');
    assert.equal(E.formatYear(1789), '1789');
});

test('le cadre contient tous les instantanés, avec marge, taille minimale et rapport raisonnable', () => {
    H.ENTITIES.forEach(e => {
        const frame = E.frameOf(e.snapshots);
        const box = E.unionBox(e.snapshots.map(E.snapshotBox));
        assert.ok(frame.minLon <= box[0] && frame.maxLon >= box[2] && frame.minLat <= box[1] && frame.maxLat >= box[3], e.id);
        assert.ok(frame.maxLon - frame.minLon >= 26 - 1e-9 && frame.maxLat - frame.minLat >= 26 - 1e-9 || frame.maxLat >= 88 || frame.minLat <= -88, e.id + ' trop petit');
        const vb = E.viewBoxOf(frame);
        assert.equal(vb.w, 1000);
        assert.ok(vb.h >= 250 && vb.h <= 1700, e.id + ' h=' + vb.h);
    });
});

test('le tracé des zones reste dans le dessin', () => {
    const rome = H.entityById('rome');
    const frame = E.frameOf(rome.snapshots);
    const vb = E.viewBoxOf(frame);
    rome.snapshots.forEach(s => {
        const nums = E.zonesPath(s, frame).match(/-?\d+(\.\d+)?/g).map(Number);
        nums.forEach((n, i) => { const max = i % 2 === 0 ? vb.w : vb.h; assert.ok(n >= -1 && n <= max + 1, s.id + ' ' + n); });
    });
});

test('la mer : seuls les morceaux qui touchent le cadre sont tracés', () => {
    const frame = E.frameOf(H.entityById('rome').snapshots);
    const d = E.seaPath(sea, frame);
    assert.ok(d.length > 1000 && d.startsWith('M'));
    const small = { minLon: 150, maxLon: 160, minLat: -60, maxLat: -50 };
    assert.ok(E.seaPath(sea, small).length < d.length);
    assert.equal(E.seaPath(null, frame), '');
});

test('« who » : le bon empire parmi quatre candidats distincts, jamais indiscernables de la carte montrée', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        const qs = E.whoQuestions(H.ENTITIES, { count: 10, level, rng: seeded(40 + i) });
        assert.equal(qs.length, 10, level);
        assert.equal(new Set(qs.map(q => q.entity)).size, 10);
        qs.forEach(q => {
            const entity = H.entityById(q.entity), snapshot = H.snapshotOf(entity, q.snapshot);
            assert.ok(snapshot, 'instantané inconnu');
            assert.equal(q.options.length, E.OPTIONS);
            assert.equal(new Set(q.options).size, E.OPTIONS);
            assert.ok(q.options.includes(q.entity));
            q.options.filter(id => id !== q.entity).forEach(id => assert.ok(!E.tooSimilar(snapshot, H.entityById(id)), q.entity + ' / ' + id));
        });
    });
});

test('« who » facile : la carte de l\'apogée ; difficile : des candidats de la même époque', () => {
    E.whoQuestions(H.ENTITIES, { count: 36, level: 'easy', rng: seeded(5) }).forEach(q => {
        const entity = H.entityById(q.entity);
        assert.equal(q.snapshot, E.snapshotNearPeak(entity).id);
    });
    let near = 0, total = 0;
    E.whoQuestions(H.ENTITIES, { count: 10, level: 'hard', rng: seeded(6) }).forEach(q => {
        const peak = H.entityById(q.entity).peak;
        q.options.filter(id => id !== q.entity).forEach(id => { total++; if (Math.abs(H.entityById(id).peak - peak) <= 700) near++; });
    });
    assert.ok(near / total > 0.7, near + '/' + total);
});

test('« order » : la bonne réponse est chronologique, les instantanés sont espacés, le départ n\'est pas déjà résolu', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        const qs = E.orderQuestions(H.ENTITIES, { count: 10, level, rng: seeded(50 + i) });
        assert.equal(qs.length, 10, level);
        assert.equal(new Set(qs.map(q => q.entity)).size, 10);
        qs.forEach(q => {
            const entity = H.entityById(q.entity);
            const years = q.answer.map(id => H.snapshotOf(entity, id).year);
            assert.deepEqual(years, years.slice().sort((a, b) => a - b));
            years.forEach((y, k) => { if (k) assert.ok(y - years[k - 1] >= E.MIN_GAP); });
            assert.equal(q.answer.length, q.size);
            assert.deepEqual(q.snapshots.slice().sort(), q.answer.slice().sort());
            assert.notDeepEqual(q.snapshots, q.answer);
            assert.ok(q.size >= 3 && q.size <= 4);
        });
    });
});

test('« order » difficile propose quatre cartes quand l\'empire en a quatre', () => {
    const qs = E.orderQuestions(H.ENTITIES, { count: 36, level: 'hard', rng: seeded(7) });
    qs.forEach(q => assert.equal(q.size, H.entityById(q.entity).snapshots.length >= 4 ? 4 : 3));
});

test('les points d\'un classement : des parts égales par carte bien placée', () => {
    assert.equal(E.orderPoints(['a', 'b', 'c'], ['a', 'b', 'c']), 100);
    assert.equal(E.orderPoints(['a', 'c', 'b'], ['a', 'b', 'c']), 33);
    assert.equal(E.orderPoints(['c', 'b', 'a'], ['a', 'b', 'c']), 33);
    assert.equal(E.orderPoints([], []), 0);
    assert.equal(E.placed(['a', 'x', 'c'], ['a', 'b', 'c']), 2);
});

test('la recouvrance entre deux cadres', () => {
    assert.equal(E.overlap([0, 0, 10, 10], [20, 20, 30, 30]), 0);
    assert.equal(E.overlap([0, 0, 10, 10], [0, 0, 10, 10]), 1);
    assert.ok(Math.abs(E.overlap([0, 0, 10, 10], [5, 0, 15, 10]) - 0.5) < 1e-9);
});
