const test = require('node:test');
const assert = require('node:assert');
const S = require('../js/storage.js');

test('le premier essai du jour est synchronisé entre appareils', () => {
    const rec = { date: '2026-11-12', lang: 'fr', score: 800, rounds: [1], eventIds: ['a'] };
    const out = S.mergeSyncableStates({}, { [S.DAILY_FIRST_ATTEMPT_KEY]: rec });
    assert.deepStrictEqual(out[S.DAILY_FIRST_ATTEMPT_KEY], rec);
});

test('fusion du premier essai : jour le plus récent, sinon local, sans mélange de manches', () => {
    const old = { date: '2026-11-11', rounds: [1, 2] }, cur = { date: '2026-11-12', rounds: [3] }, other = { date: '2026-11-12', rounds: [9] };
    assert.strictEqual(S.mergeDailyAttempt(old, cur), cur);
    assert.strictEqual(S.mergeDailyAttempt(cur, old), cur);
    assert.strictEqual(S.mergeDailyAttempt(cur, other), cur);
});
