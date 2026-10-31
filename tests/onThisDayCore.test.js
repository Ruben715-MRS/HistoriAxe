// Tests de js/onThisDayCore.js (règles de « Ce jour-là dans l'histoire ») et de assets/onthisday/fr.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const K = require('../js/onThisDayCore.js');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'onthisday', 'fr.json'), 'utf8'));

test('l\'année compte 366 jours, le 29 février compris', () => {
    const keys = K.allDayKeys();
    assert.equal(keys.length, 366);
    assert.ok(keys.includes('02-29'));
    assert.equal(new Set(keys).size, 366);
});

test('dayKey et parseDayKey sont inverses, et rejettent les dates impossibles', () => {
    assert.equal(K.dayKey(2, 29), '02-29');
    assert.equal(K.dayKey(7, 4), '07-04');
    assert.equal(K.dayKey(2, 30), null);
    assert.equal(K.dayKey(4, 31), null);
    assert.equal(K.dayKey(13, 1), null);
    assert.deepEqual(K.parseDayKey('02-29'), { month: 2, day: 29 });
    assert.equal(K.parseDayKey('02-30'), null);
    assert.equal(K.parseDayKey('2-29'), null);
    assert.equal(K.parseDayKey('abc'), null);
});

test('libellés : jour, année et années avant J.-C.', () => {
    assert.equal(K.dayLabel(7, 14), '14 juillet');
    assert.equal(K.yearLabel(1789), '1789');
    assert.equal(K.yearLabel(-44), '44 av. J.-C.');
    assert.equal(K.yearsAgo(1789, 2026), 237);
    assert.equal(K.yearsAgo(-44, 2026), null);
});

test('validateEntry accepte une entrée correcte et signale les erreurs', () => {
    const ok = { annee: 1804, style: 'gregorien', titre: 'Indépendance', explication: 'Texte.', phare: true };
    assert.deepEqual(K.validateEntry(ok), []);
    assert.ok(K.validateEntry({ ...ok, annee: 0 }).length > 0);
    assert.ok(K.validateEntry({ ...ok, style: 'lunaire' }).length > 0);
    assert.ok(K.validateEntry({ ...ok, titre: '  ' }).length > 0);
    assert.ok(K.validateEntry({ ...ok, phare: 'oui' }).length > 0);
    assert.ok(K.validateEntry({ ...ok, ref: '' }).length > 0);
    assert.ok(K.validateEntry(null).length > 0);
});

test('validateDay refuse plus d\'une entrée phare', () => {
    const a = { annee: 1, style: 'julien', titre: 'a', explication: 'a', phare: true };
    const b = { annee: 2, style: 'julien', titre: 'b', explication: 'b', phare: true };
    assert.deepEqual(K.validateDay([a]), []);
    assert.ok(K.validateDay([a, b]).some(m => m.includes('phare')));
    assert.ok(K.validateDay('pas une liste').length > 0);
});

test('sortEntries met la phare en tête, puis du plus ancien au plus récent, sans modifier la liste', () => {
    const list = [
        { annee: 1960, titre: 'c' },
        { annee: 1504, titre: 'b', phare: true },
        { annee: 1000, titre: 'a' }
    ];
    const copy = list.slice();
    const sorted = K.sortEntries(list).map(e => e.titre);
    assert.deepEqual(sorted, ['b', 'a', 'c']);
    assert.deepEqual(list, copy);
});

test('isBeforeGregorianReform : julien jusqu\'au 4 octobre 1582 inclus, grégorien à partir du 15', () => {
    assert.equal(K.isBeforeGregorianReform(1504, 2, 29), true);
    assert.equal(K.isBeforeGregorianReform(1582, 10, 4), true);
    assert.equal(K.isBeforeGregorianReform(1582, 10, 15), false);
    assert.equal(K.isBeforeGregorianReform(1789, 7, 14), false);
});

test('assets/onthisday/fr.json : chaque clé est une date valide et chaque journée est valide', () => {
    const keys = Object.keys(data.days);
    assert.ok(keys.length > 0);
    keys.forEach(key => {
        assert.ok(K.parseDayKey(key), 'clé invalide : ' + key);
        assert.deepEqual(K.validateDay(data.days[key]), [], 'journée ' + key + ' invalide');
    });
});

test('assets/onthisday/fr.json : les jours d\'exemple sont présents, dont le 29 février avec un fait julien', () => {
    assert.ok(data.days['01-01'] && data.days['02-29'] && data.days['07-14']);
    const feb29 = data.days['02-29'];
    assert.ok(feb29.some(e => e.style === 'julien' && e.annee === 1504));
});

test('assets/onthisday/fr.json : chaque journée d\'exemple a au plus un fait phare, et il est en tête après tri', () => {
    Object.keys(data.days).forEach(key => {
        const sorted = K.sortEntries(data.days[key]);
        const phares = sorted.filter(e => e.phare);
        assert.ok(phares.length <= 1);
        if (phares.length) assert.equal(sorted[0].phare, true);
    });
});
