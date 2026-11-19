const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('../js/widgetData.js');

test('addDays passe les mois et les années', () => {
    assert.equal(W.addDays('2026-11-30', 1), '2026-12-01');
    assert.equal(W.addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(W.addDays('2026-03-01', -1), '2026-02-28');
});

test('la série et le défi du jour joué', () => {
    const d = W.build({
        streak: { currentStreak: 12, maxStreak: 30, lastPlayedDate: '2026-11-19' }, count: 12, today: '2026-11-19',
        isRestDay: () => false, daily: { date: '2026-11-19', score: 8420.4 }, dailySeed: '2026-11-19', nowMs: 1
    });
    assert.deepEqual(d.streak, { count: 12, current: 12, best: 30, lastPlayedDate: '2026-11-19', restDays: [] });
    assert.deepEqual(d.daily, { seed: '2026-11-19', done: true, score: 8420 });
    assert.equal(d.v, W.VERSION);
    assert.equal(d.generatedAt, 1);
});

test('un essai d\'un autre jour ne compte pas comme le défi d\'aujourd\'hui', () => {
    const d = W.build({ streak: {}, count: 0, today: '2026-11-19', daily: { date: '2026-11-18', score: 10 }, dailySeed: '2026-11-19' });
    assert.deepEqual(d.daily, { seed: '2026-11-19', done: false, score: null });
    assert.equal(d.streak.lastPlayedDate, null);
});

test('les jours de repos : depuis le dernier jour joué jusqu\'à deux semaines devant', () => {
    const sundays = day => new Date(day + 'T12:00:00Z').getUTCDay() === 0;
    const d = W.build({ streak: { currentStreak: 3, lastPlayedDate: '2026-11-13' }, count: 3, today: '2026-11-19', isRestDay: sundays, dailySeed: 'x' });
    assert.deepEqual(d.streak.restDays, ['2026-11-15', '2026-11-22', '2026-11-29']);
});

test('sans app native, push ne fait rien', () => {
    assert.doesNotThrow(() => W.push());
});

function rngFrom(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('les paires « Avant ou après ? » : dates uniques, écart de 3 à 150 ans, thèmes différents, sans doublon', () => {
    const events = [];
    for (let i = 0; i < 400; i++) events.push({ id: 'e' + i, titre: 'Événement ' + i, date: 1000 + (i * 7) % 900, theme: 't' + (i % 9) });
    events.push({ id: 'x1', titre: 'Avec fin', date: 1500, dateFin: 1510, theme: 'z' });
    events.push({ id: 'x2', titre: 'Date non entière', date: 1500.5, theme: 'z' });
    const pairs = W.buildPairs(events, rngFrom(42), 40);
    assert.equal(pairs.length, 40);
    const seen = new Set();
    for (const p of pairs) {
        const gap = Math.abs(p.a.year - p.b.year);
        assert.ok(gap >= 3 && gap <= 150, 'écart ' + gap);
        assert.notEqual(p.a.title, p.b.title);
        for (const t of [p.a.title, p.b.title]) { assert.ok(!seen.has(t)); seen.add(t); }
        assert.ok(!['Avec fin', 'Date non entière'].includes(p.a.title) && !['Avec fin', 'Date non entière'].includes(p.b.title));
    }
    // même graine, mêmes paires
    assert.deepEqual(W.buildPairs(events, rngFrom(42), 40), pairs);
});

test('les révisions : échéances groupées, les passées réunies', () => {
    const now = 1000;
    assert.deepEqual(W.revisionsOf([500, 200, 2000, 2000, 3000, 'x'], now), [[200, 2], [2000, 2], [3000, 1]]);
    assert.deepEqual(W.revisionsOf([], now), []);
});

test('build porte les paires, le portrait et les révisions', () => {
    const d = W.build({ streak: {}, today: '2026-11-20', dailySeed: 's', nowMs: 1000, pairs: [{ a: { title: 'A', year: 1 }, b: { title: 'B', year: 9 } }],
        pairsSeed: 'p', portrait: { seed: 's', name: 'Victor Hugo' }, dueTimes: [10, 5000] });
    assert.deepEqual(d.pairs, { seed: 'p', list: [{ a: { title: 'A', year: 1 }, b: { title: 'B', year: 9 } }] });
    assert.equal(d.portrait.name, 'Victor Hugo');
    assert.deepEqual(d.revisions, [[10, 1], [5000, 1]]);
});
