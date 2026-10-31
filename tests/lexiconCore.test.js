// Dictionnaire français – hébreu (js/lexiconData.js, js/lexiconCore.js) : l'intégrité des données et la recherche dans les deux sens.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/lexiconCore.js');
const G = require('../js/gematriaCore.js');

const heads = (r) => r.results.map(e => e.he);

test('les données : une soixantaine de mots, chacun complet', () => {
    assert.ok(L.ENTRIES.length >= 50 && L.ENTRIES.length <= 80, 'effectif : ' + L.ENTRIES.length);
    L.ENTRIES.forEach(e => {
        assert.ok(e.key.length >= 1, e.he + ' : mot sans lettre hébraïque');
        assert.ok(e.he !== e.key, e.he + ' : le mot doit être vocalisé');
        assert.match(e.tr, /^[a-zḥʿ]+$/, e.he + ' : transcription');
        assert.ok(e.pos && e.fr.length >= 1, e.he);
        assert.match(e.ref, /^(\d )?\p{L}+ \d+:\d+$/u, e.he + ' : référence');
    });
});

test('les données : pas de doublon exact (même mot, même sens principal)', () => {
    const seen = new Set();
    L.ENTRIES.forEach(e => {
        const k = e.he + '|' + e.fr[0];
        assert.ok(!seen.has(k), 'doublon : ' + k);
        seen.add(k);
    });
});

test('les racines : trois lettres, et le mot en contient au moins deux, dans l\'ordre (les lettres faibles ו י ה peuvent tomber)', () => {
    L.ENTRIES.filter(e => e.root).forEach(e => {
        assert.equal(e.rootKey.length, 3, e.he + ' : racine ' + e.root);
        assert.equal(e.root, e.root.replace(/[^א-ת]/g, ''), e.he + ' : la racine est sans voyelles');
        let pos = 0, found = 0;
        e.rootKey.split('').forEach(c => { const i = e.key.indexOf(c, pos); if (i >= 0) { found++; pos = i + 1; } });
        assert.ok(found >= 2, e.he + ' ne contient pas sa racine ' + e.root);
    });
});

test('les familles : au moins douze racines ont plusieurs mots', () => {
    const roots = {};
    L.ENTRIES.filter(e => e.root).forEach(e => { roots[e.root] = (roots[e.root] || 0) + 1; });
    const families = Object.keys(roots).filter(r => roots[r] >= 2);
    assert.ok(families.length >= 12, 'au moins douze racines avec une famille, trouvé ' + families.length);
    assert.equal(roots['מלך'], 4);
    assert.equal(roots['דבר'], 3);
    assert.equal(L.family('מלך').length, 4);
    assert.equal(L.family('מֶלֶךְ').length, 4, 'avec voyelles et lettre finale, c\'est la même racine');
    assert.equal(L.family('xyz').length, 0);
});

test('français → hébreu : sans accent ni majuscule, le mot exact d\'abord', () => {
    assert.equal(L.search('roi').results[0].he, 'מֶלֶךְ');
    assert.equal(L.search('ROI').results[0].he, 'מֶלֶךְ');
    assert.equal(L.search('père').results[0].he, 'אָב');
    assert.equal(L.search('pere').results[0].he, 'אָב');
    assert.deepEqual(heads(L.search('terre')).slice(0, 2).sort(), ['אֲדָמָה', 'אֶרֶץ'].sort());
    assert.ok(heads(L.search('rég')).includes('מָלַךְ'), 'un début de mot suffit');
    assert.equal(L.search('voir').results.length, 0, '« savoir » ne répond pas à « voir »');
    assert.equal(L.search('zzz').results.length, 0);
});

test('hébreu → français : avec ou sans voyelles, lettres finales, préfixes', () => {
    assert.equal(L.search('מלך').kind, 'root');
    assert.equal(L.search('שלום').results[0].he, 'שָׁלוֹם');
    assert.equal(L.search('שָׁלוֹם').results[0].he, 'שָׁלוֹם');
    assert.equal(L.search('שלום').kind, 'hebrew');
    assert.equal(L.search('מלך').results[0].he, 'מֶלֶךְ');
    // « le roi », « et la parole », « dans la maison » : le préfixe est retiré.
    assert.equal(L.search('הַמֶּלֶךְ').results[0].he, 'מֶלֶךְ');
    assert.equal(L.search('והדבר').results[0].he, 'דָּבָר');
    assert.equal(L.search('בבית').results[0].he, 'בַּיִת');
    assert.equal(L.search('תורה').results[0].he, 'תּוֹרָה');
});

test('une racine donne toute sa famille', () => {
    const r = L.search('שבת');
    assert.equal(r.kind, 'root');
    assert.equal(r.root, 'שבת');
    assert.deepEqual(r.family.map(e => e.he).sort(), ['שַׁבָּת', 'שָׁבַת'].sort());
    assert.equal(L.search('דבר').family.length, 3);
});

test('rien à chercher : tout le dictionnaire ; du texte sans lettre : français', () => {
    assert.equal(L.search('').kind, 'all');
    assert.equal(L.search('   ').results.length, L.ENTRIES.length);
    assert.equal(L.search(null).kind, 'all');
    assert.equal(L.search('123').results.length, 0);
});

test('chaque mot a une valeur en guématria (le mot est bien en lettres hébraïques)', () => {
    assert.equal(G.compute(L.search('roi').results[0].he, 'standard').total, 40 + 30 + 20);
    L.ENTRIES.forEach(e => assert.ok(G.compute(e.he, 'standard').total > 0, e.he));
});

test('les textes du dictionnaire sont dans ui/fr.json', () => {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8')).tools;
    ['lexicon_title', 'lexicon_desc', 'lexicon_intro', 'lexicon_label', 'lexicon_placeholder', 'lexicon_all', 'lexicon_count', 'lexicon_count_one',
        'lexicon_none', 'lexicon_family', 'lexicon_ref', 'lexicon_root', 'lexicon_root_aria', 'lexicon_gematria', 'lexicon_caveat'].forEach(k => assert.ok(fr[k], k));
});
