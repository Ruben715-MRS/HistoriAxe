// Niveau déclaré : jamais de baisse, pas de limite avant le niveau 10, un niveau par jour à partir de là.
const test = require('node:test');
const assert = require('node:assert/strict');
const { acceptableLevel, DAY_MS } = require('../api/_lib/levelRules.js');

const NOW = Date.UTC(2026, 10, 11, 12, 0, 0);

test('jamais de baisse', () => {
    assert.equal(acceptableLevel(7, 4, null, NOW), 7);
    assert.equal(acceptableLevel(7, 7, null, NOW), 7);
});

test('avant le niveau 10 : pas de limite, jusqu\'à 10', () => {
    assert.equal(acceptableLevel(1, 9, null, NOW), 9);
    assert.equal(acceptableLevel(3, 15, null, NOW), 10);
    assert.equal(acceptableLevel(9, 10, null, NOW), 10);
});

test('à partir du niveau 10 : un niveau gagné par période de 24 heures', () => {
    assert.equal(acceptableLevel(10, 15, null, NOW), 11);
    assert.equal(acceptableLevel(10, 15, NOW - DAY_MS + 60e3, NOW), 10);
    assert.equal(acceptableLevel(10, 15, NOW - DAY_MS, NOW), 11);
    assert.equal(acceptableLevel(42, 50, NOW - 2 * DAY_MS, NOW), 43);
});
