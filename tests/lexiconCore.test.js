// Dictionnaire français – hébreu (js/lexiconData.js, js/lexiconCore.js) : l'intégrité des données et la recherche dans les deux sens.
// Les mots sont repérés par leur numéro de Strong (et non par leur écriture vocalisée, dont l'ordre des signes peut varier).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/lexiconCore.js');
const G = require('../js/gematriaCore.js');

const strongs = (r) => r.results.map(e => e.strong);
const first = (q) => L.search(q).results[0] && L.search(q).results[0].strong;

test('les données : quinze cents mots, chacun complet', () => {
    assert.ok(L.ENTRIES.length >= 1490 && L.ENTRIES.length <= 1520, 'effectif : ' + L.ENTRIES.length);
    L.ENTRIES.forEach(e => {
        assert.ok(e.key.length >= 1, e.he + ' : mot sans lettre hébraïque');
        assert.ok(e.he !== e.key, e.strong + ' : le mot doit être vocalisé');
        assert.match(e.tr, /^[a-zéïḥʿ]+$/, e.strong + ' : transcription « ' + e.tr + ' »');
        assert.ok(e.pos && e.fr.length >= 1 && e.fr.every(f => f.length > 0), e.strong);
        assert.match(e.ref, /^(\d )?\p{L}+ \d+:\d+$/u, e.strong + ' : référence « ' + e.ref + ' »');
        assert.match(e.strong, /^H\d+$/);
        assert.ok(Number.isInteger(e.occ) && e.occ >= 1, e.strong + ' : occurrences');
    });
});

test('les données : numéros de Strong uniques, du plus fréquent au moins fréquent', () => {
    const seen = new Set();
    L.ENTRIES.forEach((e, i) => {
        assert.ok(!seen.has(e.strong), 'doublon : ' + e.strong);
        seen.add(e.strong);
        if (i) assert.ok(L.ENTRIES[i - 1].occ >= e.occ, e.strong + ' : ordre des fréquences');
    });
    assert.equal(L.ENTRIES[0].strong, 'H853', 'le mot le plus fréquent est la marque du complément d\'objet');
});

test('les données : les mots les plus connus y sont, avec la bonne traduction principale', () => {
    const expected = { H430: 'Dieu', H4428: 'roi', H776: 'terre', H1: 'père', H517: 'mère', H1121: 'fils', H8451: 'Torah', H7965: 'paix', H3899: 'pain',
        H1254: 'créer', H8104: 'garder', H157: 'aimer', H3045: 'connaître', H4872: 'Moïse', H85: 'Abraham', H3478: 'Israël', H3389: 'Jérusalem' };
    Object.keys(expected).forEach(n => {
        const e = L.ENTRIES.find(x => x.strong === n);
        assert.ok(e, n + ' manque');
        assert.equal(e.fr[0] === expected[n] || e.fr[0].indexOf(expected[n]) === 0, true, n + ' : « ' + e.fr[0] + ' » au lieu de « ' + expected[n] + ' »');
    });
    assert.equal(L.ENTRIES.find(x => x.strong === 'H1254').ref, 'Genèse 1:1');
    assert.equal(L.ENTRIES.find(x => x.strong === 'H430').occ > 2500, true);
});

test('les noms propres : une centaine, sans submerger les mots communs', () => {
    const names = L.ENTRIES.filter(e => /^nom propre|^nom \(peuple\)/.test(e.pos));
    assert.ok(names.length >= 90 && names.length <= 200, 'noms propres : ' + names.length);
});

test('les racines : trois lettres, sans voyelles, et beaucoup de mots en ont une', () => {
    let nbRoots = 0;
    L.ENTRIES.filter(e => e.root).forEach(e => {
        nbRoots++;
        assert.equal(e.rootKey.length, 3, e.strong + ' : racine ' + e.root);
        assert.equal(e.root, e.root.replace(/[^\u05D0-\u05EA]/g, ''), e.strong + ' : la racine est sans voyelles');
    });
    assert.ok(nbRoots >= 900, 'beaucoup de mots ont une racine : ' + nbRoots);
});

test('les traductions à vérifier (repérage interne, jamais affiché) : peu nombreuses, et toujours un mot rare', () => {
    // Les 13 mots rares signalés au départ ont été vérifiés (BDB, HALOT, Strong, TWOT) : il n'en reste aucun. Le repérage demeure possible (colonne « ? »).
    const doubtful = L.ENTRIES.filter(e => e.doubt);
    assert.ok(doubtful.length <= 40, 'à vérifier : ' + doubtful.length);
    doubtful.forEach(e => assert.ok(e.occ <= 40, e.strong + ' : un mot fréquent ne devrait pas être douteux'));
    assert.equal(L.ENTRIES.find(e => e.strong === 'H430').doubt, false);
    // Le repérage sert à la relecture : l'application n'affiche aucune mention « à vérifier ».
    const ui = fs.readFileSync(path.join(__dirname, '..', 'js', 'app', 'lexicon.js'), 'utf8');
    assert.ok(!/doubt/.test(ui), 'l\'écran ne doit pas afficher le repérage interne');
    const fr = fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8');
    assert.ok(!/à vérifier/i.test(fr.slice(fr.indexOf('"lexicon_title"'), fr.indexOf('"lexicon_title"') + 4000)), 'aucun texte « à vérifier » dans l\'écran du dictionnaire');
});

test('les 13 mots rares vérifiés : leurs sens principaux et leurs remarques', () => {
    const by = n => L.ENTRIES.find(e => e.strong === n);
    // Le sens le plus fréquent d'abord : « midi » avant « fenêtre » (celle-ci n'est qu'en Genèse 6:16).
    assert.equal(by('H6672').fr[0], 'midi');
    assert.ok(by('H6672').fr.some(f => /fenêtre/.test(f)));
    assert.equal(L.search('midi').results[0].strong, 'H6672');
    // Les deux sens de mots homographes sont gardés.
    assert.ok(by('H6643').fr.includes('gazelle') && by('H6643').fr.includes('beauté'));
    assert.ok(by('H2492').fr.includes('rêver') && by('H2492').fr.some(f => /fort/.test(f)));
    assert.equal(L.search('gazelle').results[0].strong, 'H6643');
    assert.equal(by('H3715').fr.join(), 'jeune lion');
    assert.equal(by('H5980').pos, 'préposition');
    ['H5980', 'H6643', 'H3715', 'H2492', 'H3411', 'H6672', 'H4962', 'H7991', 'H4634', 'H1265', 'H8561', 'H3730', 'H2742'].forEach(n => {
        assert.ok(by(n).note && by(n).note.length > 30, n + ' : une remarque explique le sens');
        assert.ok(!by(n).doubt, n + ' : vérifié');
    });
});

test('les familles : plusieurs centaines de racines, dont de grandes familles', () => {
    const roots = {};
    L.ENTRIES.filter(e => e.root).forEach(e => { roots[e.root] = (roots[e.root] || 0) + 1; });
    assert.ok(Object.keys(roots).length >= 550);
    assert.ok(Object.keys(roots).filter(r => roots[r] >= 3).length >= 60, 'au moins soixante racines de trois mots ou plus');
    assert.deepEqual(L.family('מלך').map(e => e.strong).sort(), ['H4410', 'H4427', 'H4428', 'H4436', 'H4438', 'H4467']);
    assert.equal(L.family('מֶלֶךְ').length, L.family('מלך').length, 'avec voyelles et lettre finale, c\'est la même racine');
    assert.equal(L.family('xyz').length, 0);
});

test('français → hébreu : sans accent ni majuscule, le mot exact d\'abord', () => {
    assert.equal(first('roi'), 'H4428');
    assert.equal(first('ROI'), 'H4428');
    assert.equal(first('père'), 'H1');
    assert.equal(first('pere'), 'H1');
    assert.deepEqual(strongs(L.search('terre')).slice(0, 2), ['H776', 'H127']);
    assert.equal(first('créer'), 'H1254');
    assert.ok(strongs(L.search('rég')).includes('H4427'), 'un début de mot suffit');
    assert.equal(L.search('xyzzy').results.length, 0);
    assert.ok(L.search('a').results.length <= 200, 'les résultats sont plafonnés');
});

test('hébreu → français : avec ou sans voyelles, lettres finales, préfixes', () => {
    assert.equal(first('שלום'), 'H7965');
    assert.equal(first('שָׁלוֹם'), 'H7965');
    assert.equal(first('מלך'), 'H4428');
    assert.equal(L.search('שלום').kind, 'hebrew');
    assert.ok(!strongs(L.search('שלום')).includes('H53'), 'Absalom contient « שלום » mais n\'est pas « שלום »');
    // « le roi », « et la parole », « dans la maison » : le préfixe est retiré quand le mot tel quel n'existe pas.
    assert.equal(first('הַמֶּלֶךְ'), 'H4428');
    assert.equal(first('והדבר'), 'H1697');
    assert.equal(first('בבית'), 'H1004');
    assert.equal(first('תורה'), 'H8451');
    // Mais pas quand le mot existe : « שבת » n'est pas « ש » + « בת ».
    assert.ok(!strongs(L.search('שבת')).includes('H1323'));
});

test('une racine donne toute sa famille', () => {
    const r = L.search('שבת');
    assert.equal(r.kind, 'root');
    assert.equal(r.root, 'שבת');
    assert.deepEqual(r.family.map(e => e.strong).sort(), ['H7673', 'H7676']);
    assert.ok(L.search('דבר').family.length >= 3);
    assert.deepEqual(strongs(L.search('דבר')).slice(0, 2), ['H1697', 'H1696']);
});

test('rien à chercher : tout le dictionnaire ; du texte sans lettre : français', () => {
    assert.equal(L.search('').kind, 'all');
    assert.equal(L.search('   ').results.length, L.ENTRIES.length);
    assert.equal(L.search(null).kind, 'all');
    assert.equal(L.search('123').results.length, 0);
});

test('l\'index des lettres : 22 lettres, chaque mot et chaque racine y figure une fois', () => {
    assert.equal(L.ALPHABET.length, 22);
    const stats = L.initialStats();
    assert.deepEqual(stats.map(s => s.letter), L.ALPHABET);
    assert.equal(stats.reduce((a, s) => a + s.words, 0), L.ENTRIES.length, 'chaque mot commence par une lettre');
    const roots = new Set(L.ENTRIES.filter(e => e.root).map(e => e.rootKey));
    assert.equal(stats.reduce((a, s) => a + s.roots, 0), roots.size, 'chaque racine commence par une lettre');
    stats.forEach(s => {
        assert.equal(L.byInitial(s.letter).length, s.words, s.letter);
        assert.equal(L.rootsOf(s.letter).length, s.roots, s.letter);
    });
});

test('l\'index des lettres : aucune lettre n\'est vide (le vav a son mot, וָו), mais le vav n\'ouvre aucune racine', () => {
    L.initialStats().forEach(s => assert.ok(s.words >= 1, s.letter + ' : aucun mot'));
    const vav = L.byInitial('ו');
    assert.equal(vav.length, 1);
    assert.equal(vav[0].strong, 'H2053');
    assert.equal(L.rootsOf('ו').length, 0);
});

test('l\'index des lettres : l\'ordre est alphabétique, et les mots commencent bien par la lettre', () => {
    const alef = L.byInitial('א');
    assert.ok(alef.length > 50);
    alef.forEach(e => assert.equal(e.key.charAt(0), 'א', e.strong));
    for (let i = 1; i < alef.length; i++) assert.ok(alef[i - 1].key <= alef[i].key, 'ordre alphabétique : ' + alef[i].strong);
    // Avec voyelles ou sans, la lettre est la même ; une forme finale est ramenée à la lettre ordinaire (comme dans la recherche).
    assert.equal(L.byInitial('אָ').length, alef.length);
    assert.equal(L.byInitial('ם').length, L.byInitial('מ').length);
    assert.equal(L.byInitial('x').length, 0);
    const shin = L.rootsOf('ש');
    assert.ok(shin.length > 20);
    shin.forEach(g => { assert.equal(g.root.charAt(0), 'ש'); assert.ok(g.entries.length >= 1); assert.ok(g.entries.every(e => e.root === g.root)); });
    for (let i = 1; i < shin.length; i++) assert.ok(shin[i - 1].root < shin[i].root, 'racines classées');
    assert.deepEqual(L.rootsOf('מ').find(g => g.root === 'מלך').entries.map(e => e.strong).sort(), ['H4410', 'H4427', 'H4428', 'H4436', 'H4438', 'H4467']);
});

test('chaque mot a une valeur en guématria (le mot est bien en lettres hébraïques)', () => {
    assert.equal(G.compute(L.ENTRIES.find(e => e.strong === 'H4428').he, 'standard').total, 40 + 30 + 20);
    L.ENTRIES.forEach(e => assert.ok(G.compute(e.he, 'standard').total > 0, e.strong));
});

test('les textes du dictionnaire sont dans ui/fr.json', () => {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8')).tools;
    ['lexicon_title', 'lexicon_desc', 'lexicon_intro', 'lexicon_label', 'lexicon_placeholder', 'lexicon_all', 'lexicon_count', 'lexicon_count_one',
        'lexicon_none', 'lexicon_family', 'lexicon_ref', 'lexicon_root', 'lexicon_root_aria', 'lexicon_gematria', 'lexicon_caveat', 'lexicon_occ',
        'lexicon_occ_one', 'lexicon_more', 'lexicon_index_aria', 'lexicon_view_aria', 'lexicon_view_words', 'lexicon_view_roots', 'lexicon_n_words',
        'lexicon_n_words_one', 'lexicon_n_roots', 'lexicon_n_roots_one', 'lexicon_letter_words', 'lexicon_letter_roots', 'lexicon_letter_roots_none'].forEach(k => assert.ok(fr[k], k));
});
