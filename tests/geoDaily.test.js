// Quiz géographique du jour : le serveur ne rejoue pas la partie, il borne le score déclaré (api/_lib/geoDaily.js).
const test = require('node:test');
const assert = require('node:assert');
const { sanitizeGeoDaily, MAX_POINTS_PER_QUESTION } = require('../api/_lib/geoDaily.js');

test('un score plausible est accepté tel quel', () => {
    assert.deepStrictEqual(sanitizeGeoDaily({ score: 640, correct: 6, total: 10 }), { score: 640, correct: 6, total: 10 });
    assert.deepStrictEqual(sanitizeGeoDaily({ score: 0, correct: 0, total: 10 }), { score: 0, correct: 0, total: 10 });
});

test('un score impossible est refusé', () => {
    assert.strictEqual(sanitizeGeoDaily({ score: 10 * MAX_POINTS_PER_QUESTION + 1, correct: 10, total: 10 }), null);
    assert.strictEqual(sanitizeGeoDaily({ score: 500, correct: 0, total: 10 }), null);   // des points sans bonne réponse
    assert.strictEqual(sanitizeGeoDaily({ score: 100, correct: 6, total: 10 }), null);   // moins de 100 points par bonne réponse
    assert.strictEqual(sanitizeGeoDaily({ score: 100, correct: 11, total: 10 }), null);  // plus de bonnes réponses que de questions
    assert.strictEqual(sanitizeGeoDaily({ score: -5, correct: 0, total: 10 }), null);
    assert.strictEqual(sanitizeGeoDaily({ score: 100, correct: 1, total: 50 }), null);   // plus de 10 questions
});

test('un corps mal formé est refusé', () => {
    assert.strictEqual(sanitizeGeoDaily(null), null);
    assert.strictEqual(sanitizeGeoDaily({ score: '900', correct: 9, total: 10 }), null);
    assert.strictEqual(sanitizeGeoDaily({ score: 12.5, correct: 1, total: 10 }), null);
});

test('le Défi hebdomadaire admet jusqu’à 30 questions, le défi du jour 10', () => {
    assert.deepStrictEqual(sanitizeGeoDaily({ score: 2000, correct: 20, total: 30 }, 30), { score: 2000, correct: 20, total: 30 });
    assert.strictEqual(sanitizeGeoDaily({ score: 2000, correct: 20, total: 30 }), null);
    assert.strictEqual(sanitizeGeoDaily({ score: 100, correct: 1, total: 31 }, 30), null);
});
