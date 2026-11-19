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
