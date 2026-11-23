// Enchaîner les questions : vitesses, délai d'après le texte à lire, reconnaissance du dernier bouton.
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/autoNextCore.js');

test('les modes : désactivé par défaut, une valeur inconnue retombe sur « désactivé »', () => {
    assert.deepEqual(A.MODES, ['off', 'fast', 'normal', 'slow']);
    assert.equal(A.normalizeMode(undefined), 'off');
    assert.equal(A.normalizeMode('turbo'), 'off');
    assert.equal(A.normalizeMode('slow'), 'slow');
});

test('le nombre de mots', () => {
    assert.equal(A.countWords(''), 0);
    assert.equal(A.countWords(null), 0);
    assert.equal(A.countWords('Bonne réponse ! +100 points'), 4);
    assert.equal(A.countWords("L'Empire romain d'Orient, aujourd'hui Istanbul."), 5);
    assert.equal(A.countWords('Pas-de-Calais'), 1);
});

test('désactivé : pas de délai', () => {
    assert.equal(A.delayMs('off', 'texte'), null);
    assert.equal(A.delayMs(undefined, 'texte'), null);
});

test('le délai croît avec le texte, dans les bornes de chaque vitesse', () => {
    ['fast', 'normal', 'slow'].forEach(mode => {
        const p = A.PROFILES[mode];
        assert.equal(A.delayMs(mode, ''), p.min >= p.base ? p.min : p.base, mode + ' : sans texte');
        assert.ok(A.delayMs(mode, 'un deux trois quatre cinq six sept huit neuf dix') > A.delayMs(mode, 'un'), mode);
        assert.equal(A.delayMs(mode, 'mot '.repeat(500)), p.max, mode + ' : plafonné');
        assert.ok(A.delayMs(mode, 'Bonne réponse ! +100 points') >= p.min);
    });
});

test('après une réponse juste, on compte la moitié du texte : on enchaîne plus vite', () => {
    const text = 'Brésil : 8 515 767 km². Les deux contours sont maintenant à la même échelle. Superficies d\'après Wikidata, à quelques pour cent près selon les sources.';
    ['fast', 'normal', 'slow'].forEach(mode => {
        assert.ok(A.delayMs(mode, text, true) < A.delayMs(mode, text, false), mode);
        assert.ok(A.delayMs(mode, text, true) >= A.PROFILES[mode].min);
    });
    assert.equal(A.delayMs('off', text, true), null);
    const profile = A.PROFILES.normal, words = A.countWords(text);
    assert.equal(A.delayMs('normal', text, true), Math.round(Math.min(profile.max, Math.max(profile.min, profile.base + words * 0.5 / profile.wps * 1000))));
});

test('plus lent = plus long, pour un même texte', () => {
    const text = 'Léopoldville : fondée par Stanley en 1881 au nom du roi des Belges Léopold II, capitale du Congo belge puis du Congo indépendant.';
    const [fast, normal, slow] = ['fast', 'normal', 'slow'].map(m => A.delayMs(m, text));
    assert.ok(fast < normal && normal < slow, [fast, normal, slow].join(' < '));
    assert.ok(fast >= 1200 && slow <= 14000);
});

test('une réponse juste sans commentaire attend peu, une longue correction attend plus', () => {
    const right = A.delayMs('normal', 'Bonne réponse ! +100 points');
    const long = A.delayMs('normal', 'Raté : c\'était Lutèce. ' + 'Ville gallo-romaine des Parisii, établie sur l\'île de la Cité et sur la rive gauche ; elle prend le nom de ce peuple à la fin de l\'Antiquité. '.repeat(2));
    assert.ok(right <= 3500, String(right));
    assert.ok(long > right + 3000, right + ' contre ' + long);
});

test('le dernier bouton se reconnaît à son libellé (casse et espaces ignorés)', () => {
    const labels = ['Voir le résultat', 'Voir le score', 'Voir mon score'];
    assert.equal(A.isFinishLabel('Voir le score', labels), true);
    assert.equal(A.isFinishLabel('  voir  le  RÉSULTAT ', labels), true);
    assert.equal(A.isFinishLabel('Question suivante', labels), false);
    assert.equal(A.isFinishLabel('', labels), false);
    assert.equal(A.isFinishLabel('Voir le score', []), false);
});
