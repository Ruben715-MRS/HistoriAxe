// Guématria (js/gematriaCore.js) : les valeurs des lettres dans les quatre modes, les lettres finales, les signes ignorés, la réduction à un chiffre.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/gematriaCore.js');

const total = (text, mode, reduce, gadol) => G.compute(text, mode, reduce, gadol).total;

test('standard : les 22 lettres, de 1 à 400', () => {
    assert.equal(G.LETTERS.length, 22);
    assert.deepEqual(G.LETTERS.map(l => l.value), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300, 400]);
    assert.equal(total('אבג', 'standard'), 6);
    assert.equal(total('חי', 'standard'), 18);
    assert.equal(total('תשפו', 'standard'), 400 + 300 + 80 + 6);
});

test('standard : les lettres finales valent leur forme ordinaire', () => {
    assert.equal(total('ך', 'standard'), 20);
    assert.equal(total('ם', 'standard'), 40);
    assert.equal(total('ן', 'standard'), 50);
    assert.equal(total('ף', 'standard'), 80);
    assert.equal(total('ץ', 'standard'), 90);
    assert.equal(total('שלום', 'standard'), 376);
});

test('katan : un seul chiffre par lettre (ת = 4)', () => {
    assert.equal(total('ת', 'katan'), 4);
    assert.equal(total('ק', 'katan'), 1);
    assert.equal(total('צ', 'katan'), 9);
    G.LETTERS.forEach(l => {
        const v = G.compute(l.letter, 'katan').total;
        assert.ok(v >= 1 && v <= 9, l.letter);
        assert.equal(String(l.value).charAt(0), String(v), l.letter);
    });
    assert.equal(total('שלום', 'katan'), 3 + 3 + 6 + 4);
});

test('milui : la valeur de la lettre écrite en toutes lettres (alef = 111)', () => {
    const expected = { 'א': 111, 'ב': 412, 'ג': 83, 'ד': 434, 'ה': 6, 'ו': 13, 'ז': 67, 'ח': 418, 'ט': 419, 'י': 20, 'כ': 100, 'ל': 74, 'מ': 80,
        'נ': 106, 'ס': 120, 'ע': 130, 'פ': 81, 'צ': 104, 'ק': 186, 'ר': 510, 'ש': 360, 'ת': 416 };
    Object.keys(expected).forEach(c => assert.equal(total(c, 'milui'), expected[c], c));
    const alef = G.compute('א', 'milui').letters[0];
    assert.equal(alef.via, 'אלף');
    assert.deepEqual(alef.parts, [1, 30, 80]);
    // Une lettre finale se compte comme la lettre ordinaire.
    assert.equal(total('ם', 'milui'), 80);
});

test('atbash : la première lettre prend la valeur de la dernière, et ainsi de suite', () => {
    assert.equal(total('א', 'atbash'), 400);
    assert.equal(G.compute('א', 'atbash').letters[0].via, 'ת');
    assert.equal(total('ת', 'atbash'), 1);
    assert.equal(total('ב', 'atbash'), 300);
    assert.equal(total('ש', 'atbash'), 2);
    // L'application est une involution : deux passages ramènent la lettre de départ.
    G.LETTERS.forEach(l => {
        const mirror = G.compute(l.letter, 'atbash').letters[0].via;
        assert.equal(G.compute(mirror, 'atbash').letters[0].via, l.letter);
    });
    // Un mot célèbre : Shéshakh (ששך) est l'atbash de Babel (בבל), Jérémie 25:26.
    assert.equal(G.compute('בבל', 'atbash').letters.map(l => l.via).join(''), 'ששך'.replace('ך', 'כ'));
    // Lettre finale : même valeur que son équivalent ordinaire.
    assert.equal(total('ם', 'atbash'), total('מ', 'atbash'));
});

test('lecture du texte : voyelles et signes ignorés, mots séparés', () => {
    assert.equal(total('שָׁלוֹם', 'standard'), 376);
    const r = G.compute('אב גד', 'standard');
    assert.deepEqual(r.letters.map(l => l.startsWord), [true, false, true, false]);
    assert.equal(r.ignored, 0);
    // Lettres latines et chiffres : ignorés, et signalés.
    const mixed = G.compute('abc אב 12', 'standard');
    assert.equal(mixed.total, 3);
    assert.equal(mixed.ignored, 5);
    // Maqaf et trait d'union : séparent les mots, sans compter comme des caractères ignorés.
    assert.equal(G.compute('אב־גד', 'standard').ignored, 0);
    assert.equal(G.compute('אב־גד', 'standard').letters[2].startsWord, true);
    assert.deepEqual(G.compute('', 'standard').letters, []);
    assert.equal(G.compute(null, 'standard').total, 0);
});

test('réduction à un chiffre : on additionne les chiffres jusqu\'à n\'en avoir qu\'un', () => {
    assert.deepEqual(G.reduceSteps(1994), [1994, 23, 5]);
    assert.deepEqual(G.reduceSteps(7), [7]);
    assert.deepEqual(G.reduceSteps(376), [376, 16, 7]);
    assert.deepEqual(G.reduceSteps(999), [999, 27, 9]);
    assert.deepEqual(G.compute('שלום', 'standard', true).reduced, [376, 16, 7]);
    assert.equal(G.compute('שלום', 'standard', false).reduced, null);
    assert.equal(G.compute('abc', 'standard', true).reduced, null, 'rien à réduire sans lettre');
});

test('mispar gadol : les lettres finales prennent 500 à 900', () => {
    assert.deepEqual(G.GADOL, { 'ך': 500, 'ם': 600, 'ן': 700, 'ף': 800, 'ץ': 900 });
    ['ך', 'ם', 'ן', 'ף', 'ץ'].forEach(c => {
        assert.equal(total(c, 'standard', false, true), G.GADOL[c], c);
        assert.equal(total(c, 'standard', false, false), total(G.FINALS[c], 'standard'), c + ' sans l\'option');
    });
    // Les lettres ordinaires ne changent pas ; seule la finale compte plus : שלום = 300 + 30 + 6 + 600.
    assert.equal(total('שלום', 'standard', false, true), 936);
    assert.equal(total('שלום', 'standard', false, false), 376);
    assert.equal(total('כמו', 'standard', false, true), total('כמו', 'standard'), 'sans lettre finale, rien ne change');
    // Le résultat dit si l'option a joué ; la réduction à un chiffre s'applique au total gadol (936 → 18 → 9).
    assert.equal(G.compute('שלום', 'standard', true, true).gadol, true);
    assert.deepEqual(G.compute('שלום', 'standard', true, true).reduced, [936, 18, 9]);
    assert.equal(G.compute('שלום', 'standard').gadol, false);
});

test('mispar gadol : katan (premier chiffre) et milui (le nom de la lettre compte ses finales)', () => {
    assert.equal(total('ך', 'katan', false, true), 5);
    assert.equal(total('ץ', 'katan', false, true), 9);
    assert.equal(total('ך', 'katan'), 2, 'sans l\'option, ך vaut comme כ');
    // אלף = 1 + 30 + 80 (ף ordinaire) ou 1 + 30 + 800 (ף final).
    assert.equal(total('א', 'milui', false, true), 831);
    assert.deepEqual(G.compute('א', 'milui', false, true).letters[0].parts, [1, 30, 800]);
    assert.equal(total('א', 'milui'), 111);
    // מם (nom de la lettre mem) : 40 + 40, ou 40 + 600.
    assert.equal(total('מ', 'milui', false, true), 640);
    // Une lettre sans finale dans son nom ne change pas : בית.
    assert.equal(total('ב', 'milui', false, true), 412);
});

test('mispar gadol : sans effet en atbash', () => {
    assert.equal(total('ם', 'atbash', false, true), total('ם', 'atbash'));
    assert.equal(G.compute('ם', 'atbash', false, true).gadol, false);
});

test('un mode inconnu retombe sur le standard', () => {
    assert.equal(G.compute('אב', 'nimporte').mode, 'standard');
    assert.equal(G.compute('אב', 'nimporte').total, 3);
});

test('chaque mode et chaque libellé a son texte dans ui/fr.json', () => {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8')).tools;
    ['gematria_title', 'gematria_desc', 'gematria_intro', 'gematria_label', 'gematria_empty', 'gematria_modes_aria', 'gematria_reduce',
        'gematria_ignored', 'gematria_sum_reduced', 'gematria_gadol', 'gematria_gadol_atbash', 'gematria_gadol_help'].forEach(k => assert.ok(fr[k], k));
    G.MODES.forEach(m => {
        assert.ok(fr['gematria_mode_' + m], 'mode ' + m);
        assert.ok(fr['gematria_help_' + m], 'aide ' + m);
    });
});
