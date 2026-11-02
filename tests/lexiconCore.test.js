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

test('les données : deux mille mots, chacun complet', () => {
    assert.ok(L.ENTRIES.length >= 1990 && L.ENTRIES.length <= 2010, 'effectif : ' + L.ENTRIES.length);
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

test('les niveaux de fréquence dans la Torah : seuils 100 et 20, comme les trois niveaux de renommée', () => {
    assert.equal(L.LEVEL_HIGH, 100);
    assert.equal(L.LEVEL_MID, 20);
    [[0, 0], [1, 1], [19, 1], [20, 2], [99, 2], [100, 3], [4153, 3], [undefined, 0], [null, 0]].forEach(([n, level]) => assert.equal(L.levelOf(n), level, String(n)));
    // La répartition mesurée sur les mots du dictionnaire (voir scripts/lexicon/README.md).
    const count = [0, 0, 0, 0];
    L.ENTRIES.forEach(e => count[e.level]++);
    assert.ok(count[3] >= 130 && count[3] <= 160, 'très fréquents : ' + count[3]);
    assert.ok(count[2] >= 350 && count[2] <= 410, 'courants : ' + count[2]);
    assert.ok(count[1] >= 1280 && count[1] <= 1340, 'rares : ' + count[1]);
    assert.ok(count[0] >= 150 && count[0] <= 190, 'absents de la Torah : ' + count[0]);
    assert.equal(count.reduce((a, b) => a + b, 0), L.ENTRIES.length);
});

test('les niveaux : les comptes de la Torah sont cohérents avec ceux de la Bible', () => {
    L.ENTRIES.forEach(e => {
        assert.ok(Number.isInteger(e.torah) && e.torah >= 0, e.strong);
        assert.equal(e.level, L.levelOf(e.torah), e.strong);
        // Un mot ne peut pas être plus fréquent dans la Torah que dans toute la Bible (sauf le verbe « aller », dont les deux numéros sont additionnés).
        if (e.strong !== 'H1980' && e.strong !== 'H3212') assert.ok(e.torah <= e.occ, e.strong + ' : ' + e.torah + ' > ' + e.occ);
    });
    const by = n => L.ENTRIES.find(e => e.strong === n);
    assert.equal(by('H853').level, 3);
    assert.equal(by('H430').level, 3, 'Elohim');
    assert.equal(by('H3068').level, 3, 'le Tétragramme');
    assert.equal(by('H8451').level, 2, 'Torah (56 occurrences dans la Torah)');
    assert.equal(by('H4428').torah > 100, true, 'roi');
    // « Aller » : deux numéros de Strong pour un verbe, additionnés (85 + 229 = 314) : même niveau pour les deux.
    assert.equal(by('H1980').torah, by('H3212').torah);
    assert.equal(by('H1980').level, 3);
    // Un nom propre du Livre de Josué est absent de la Torah, un nom de la Genèse non.
    assert.equal(by('H3091').level >= 1, true, 'Josué est nommé dans la Torah');
    assert.equal(by('H1109').level >= 1, true, 'Balaam (Nombres)');
});

test('le filtre par niveau : la liste, l\'index des lettres et les racines', () => {
    const all = L.search('').results;
    [0, 1, 2, 3].forEach(lv => {
        const part = L.filterByLevel(all, lv);
        assert.ok(part.length > 0 && part.every(e => e.level === lv), 'niveau ' + lv);
        assert.equal(L.initialStats(lv).reduce((a, s) => a + s.words, 0), part.length, 'index du niveau ' + lv);
        L.ALPHABET.forEach(l => assert.ok(L.byInitial(l, lv).every(e => e.level === lv)));
        L.rootsOf('מ', lv).forEach(g => assert.ok(g.entries.every(e => e.level === lv && e.root === g.root)));
    });
    // Sans niveau (ou « all »), rien n'est filtré ; les quatre niveaux se partagent tout le dictionnaire.
    assert.equal(L.filterByLevel(all, 'all').length, all.length);
    assert.equal(L.filterByLevel(all, undefined).length, all.length);
    assert.equal([0, 1, 2, 3].reduce((a, lv) => a + L.filterByLevel(all, lv).length, 0), all.length);
    assert.equal(L.initialStats().reduce((a, s) => a + s.words, 0), L.ENTRIES.length);
    // Filtrer une recherche : « roi » en niveau 3 garde מֶלֶךְ, en niveau 0 ne garde rien.
    assert.equal(L.filterByLevel(L.search('roi').results, 3)[0].strong, 'H4428');
    assert.equal(L.filterByLevel(L.search('roi').results, 0).length, 0);
});

test('les niveaux : couverture de la Torah par les mots très fréquents et courants', () => {
    const total = L.ENTRIES.reduce((a, e) => a + (e.strong === 'H3212' ? 0 : e.torah), 0);
    const covered = lv => L.ENTRIES.filter(e => e.level >= lv && e.strong !== 'H3212').reduce((a, e) => a + e.torah, 0) / total;
    assert.ok(covered(3) > 0.6, 'les mots très fréquents couvrent plus de 60 % : ' + covered(3).toFixed(2));
    assert.ok(covered(2) > 0.8, 'avec les courants, plus de 80 % : ' + covered(2).toFixed(2));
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
    assert.deepEqual(r.family.map(e => e.strong).sort(), ['H7673', 'H7676', 'H7677']);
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
        'lexicon_occ_one', 'lexicon_more', 'lexicon_level_label', 'lexicon_level_all', 'lexicon_level_3', 'lexicon_level_2', 'lexicon_level_1', 'lexicon_level_0', 'lexicon_level_help', 'lexicon_level_help_btn',
        'lexicon_badge_3', 'lexicon_badge_2', 'lexicon_badge_1', 'lexicon_in_torah', 'lexicon_not_in_torah', 'lexicon_index_btn', 'lexicon_index_btn_letter', 'lexicon_index_aria', 'lexicon_view_aria', 'lexicon_view_words', 'lexicon_view_roots', 'lexicon_n_words',
        'lexicon_n_words_one', 'lexicon_n_roots', 'lexicon_n_roots_one', 'lexicon_letter_words', 'lexicon_letter_roots', 'lexicon_letter_roots_none', 'lexicon_form_one', 'lexicon_form_many', 'lexicon_via_form'].forEach(k => assert.ok(fr[k], k));
});

test('index des formes : un mot tel qu\u2019écrit dans un verset mène à son entrée', () => {
    const F = require('../js/lexiconForms.js').FORMS;
    assert.ok(Object.keys(F).length > 1000);
    assert.ok(strongs(L.search('יאמר')).includes('H559'));
    assert.ok(L.search('יאמר').formHits.length >= 1);
    assert.ok(strongs(L.search('ויאמר')).includes('H559'));
    assert.ok(strongs(L.search('וילכו')).includes('H3212'));
    assert.ok(strongs(L.search('ראיתי')).includes('H7200'));
    assert.equal(first('המלך'), 'H4428');
    assert.equal(L.search('שלום').formHits.length, 0);
});
