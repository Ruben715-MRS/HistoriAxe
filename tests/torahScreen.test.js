// Écran « Torah » de l'Atelier (js/app/torah.js) : branchement dans index.html, le registre des outils, les textes,
// la police, et le précache du service worker. La logique (index des chapitres, modes) est testée dans torah.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
const tools = read('js/app/tools.js');
const screen = read('js/app/torah.js');
const sw = read('sw.js');
const ui = JSON.parse(read('ui/fr.json')).tools;

test('l\'écran existe, avec son retour et sa carte dans le hub « Bible et tradition »', () => {
    assert.ok(html.includes('id="screen-tool-torah"'));
    assert.ok(html.includes("toolBack('torah')"));
    assert.ok(html.includes("openTool('torah', 'screen-tools')"));
});

test('le registre des outils connaît l\'écran et son initialisation', () => {
    assert.match(tools, /torah: 'screen-tool-torah'/);
    assert.match(tools, /torah: toolTorahInit/);
});

test('les scripts se chargent dans le bon ordre : torahCore avant torah.js, et torah.js après la guématria', () => {
    const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
    const core = scripts.indexOf('js/torahCore.js');
    const app = scripts.indexOf('js/app/torah.js');
    const gem = scripts.indexOf('js/app/gematria.js');
    assert.ok(core >= 0 && app >= 0 && gem >= 0);
    assert.ok(core < app, 'torahCore.js doit précéder js/app/torah.js');
    assert.equal(app, gem + 1, 'torah.js suit gematria.js');
});

test('chaque clé de texte utilisée existe dans ui/fr.json, y compris les clés construites à partir d\'une valeur', () => {
    const literal = [...screen.matchAll(/t\('(tools\.torah_[a-z_]+)'(?=[,)])/g)].map((m) => m[1].replace(/^tools\./, ''));
    const attrs = [...html.matchAll(/data-i18n(?:-attr)?="([^"]*)"/g)]
        .flatMap((m) => m[1].split(',').map((x) => x.replace(/^[^:]*:/, '')))
        .filter((k) => k.startsWith('tools.torah_'))
        .map((k) => k.replace(/^tools\./, ''));
    // Clés construites : préfixe + valeur (livres 1 à 5, affichage, lecture, aliyah).
    const built = [1, 2, 3, 4, 5].map((n) => 'torah_book_' + n)
        .concat(['full', 'vowels', 'consonants'].map((m) => 'torah_vowels_' + m))
        .concat(['qere', 'ketiv'].map((r) => 'torah_reading_' + r))
        .concat(['torah_aliyah', 'torah_aliyah_double']);
    const needed = new Set([...literal, ...attrs, ...built]);
    assert.ok(needed.size >= 25, `trop peu de clés repérées : ${needed.size}`);
    for (const k of needed) assert.ok(k in ui, `clé absente de ui/fr.json : tools.${k}`);
});

test('les clés construites par le code correspondent aux valeurs réelles', () => {
    assert.match(screen, /'tools\.torah_book_' \+ book/);
    assert.match(screen, /keyPrefix \+ value/);
    assert.match(screen, /'tools\.torah_vowels_'/);
    assert.match(screen, /'tools\.torah_reading_'/);
    assert.match(read('js/torahCore.js'), /var MODES = \['full', 'vowels', 'consonants'\];/);
    assert.match(read('js/torahCore.js'), /var READINGS = \['qere', 'ketiv'\];/);
});

test('la police de la Torah est présente, sous licence, et déclarée', () => {
    assert.ok(fs.existsSync(path.join(root, 'assets/fonts/torah/noto-serif-hebrew.woff2')));
    assert.match(read('assets/fonts/torah/OFL.txt'), /SIL Open Font License/);
    assert.match(read('css/fonts.css'), /font-family: 'HX Torah'/);
    assert.match(read('css/fonts.css'), /assets\/fonts\/torah\/noto-serif-hebrew\.woff2/);
});

test('le service worker précache le script de l\'écran et la police', () => {
    assert.ok(sw.includes("'./js/app/torah.js'"));
    assert.ok(sw.includes("'./assets/fonts/torah/noto-serif-hebrew.woff2'"));
    assert.ok(sw.includes("'./js/torahCore.js'"));
});

test('la saisie ne passe jamais par innerHTML : le texte vient de la source', () => {
    assert.doesNotMatch(screen, /innerHTML/);
});

test('profil Religieux : « Textes » déplie « Torah » et « Textes saints », comme « Dictionnaires »', () => {
    const cat = read('js/app/categories.js');
    assert.match(cat, /quick\.commandments = quickAction\('btn-textes'/);
    assert.match(cat, /aria-controls="texts-picker"/);
    assert.ok(cat.includes("['#texts-picker', '#btn-textes']"));
    assert.ok(cat.includes('id="texts-picker"') && cat.includes('id="btn-texts-torah"') && cat.includes('id="btn-texts-saints"'));
    assert.ok(cat.includes("openTool('torahReader', 'screen-categories')"));
    assert.ok(cat.includes("openTool('commandments', 'screen-categories')"));
    const fr = JSON.parse(read('ui/fr.json')).categories;
    assert.equal(fr.texts_torah, 'Tikkoun Korim');
    assert.equal(fr.texts_saints, 'Textes saints');
});

test('le rouleau : écran, scripts, registre, précache et textes', () => {
    assert.ok(html.includes('id="screen-torah-reader"'));
    assert.ok(html.includes("openTool('torahReader', 'screen-tools')"));
    assert.match(tools, /torahReader: 'screen-torah-reader'/);
    assert.match(tools, /torahReader: toolTorahReaderInit/);
    const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
    assert.equal(scripts.indexOf('js/app/torah-reader.js'), scripts.indexOf('js/app/torah.js') + 1);
    assert.ok(sw.includes("'./js/app/torah-reader.js'"));
    const reader = read('js/app/torah-reader.js');
    assert.doesNotMatch(reader, /innerHTML/);
    const keys = [...reader.matchAll(/t\('(tools\.torah_reader_[a-z_]+)'/g)].map((m) => m[1].replace(/^tools\./, ''))
        .concat([...html.matchAll(/data-i18n(?:-attr)?="([^"]*)"/g)].flatMap((m) => m[1].split(',')).map((x) => x.replace(/^[^:]*:/, ''))
            .filter((k) => k.startsWith('tools.torah_reader_')).map((k) => k.replace(/^tools\./, '')));
    // Les libellés du bouton voyelles sont choisis par une condition : listés à part.
    const expected = ['torah_reader_title', 'torah_reader_desc', 'torah_reader_vowels_on', 'torah_reader_vowels_off',
        'torah_reader_pick', 'torah_reader_search', 'torah_reader_close', 'torah_reader_none', 'torah_reader_chapter'];
    for (const k of new Set([...keys, ...expected])) assert.ok(k in ui, `clé absente : tools.${k}`);
});

test('Shlomo semiStam : police, licence et premier choix par défaut', () => {
    assert.ok(fs.existsSync(path.join(root, 'assets/fonts/torah/ShlomosemiStam.woff2')));
    assert.match(read('assets/fonts/torah/LICENSE-ShlomosemiStam.txt'), /SIL Open Font License|SIL/);
    assert.match(read('css/fonts.css'), /font-family: 'ShlomosemiStam'/);
    assert.match(read('js/app/torah-reader.js'), /id: 'shlomo'/);
    assert.match(read('js/app/torah-reader.js'), /return 'shlomo'/);
    assert.ok(sw.includes("'./assets/fonts/torah/ShlomosemiStam.woff2'"));
});

test('Tanakh : écran, registre, script et données de Ruth (4 chapitres, 85 versets, licence domaine public)', () => {
    assert.ok(html.includes('id="screen-tool-tanakh"') && html.includes("openTool('tanakh', 'screen-tools')"));
    assert.match(tools, /tanakh: 'screen-tool-tanakh'/);
    assert.match(tools, /tanakh: toolTanakhInit/);
    assert.ok(sw.includes("'./js/app/tanakh.js'"));
    const ruth = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/ruth.json'), 'utf8'));
    assert.deepEqual(ruth.chapters.map((c) => c.length), [22, 23, 18, 22]);
    assert.equal(ruth.license, 'Public Domain');
    assert.doesNotMatch(read('js/app/tanakh.js'), /innerHTML/);
    for (const k of ['tanakh_title', 'tanakh_desc', 'tanakh_intro', 'tanakh_chapter_option', 'tanakh_vowels_full', 'tanakh_vowels_consonants', 'tanakh_source']) {
        assert.ok(k in ui, 'clé absente : tools.' + k);
    }
});

test('Tanakh étape 2 : 24 livres en 5/8/11, index, livres en parties, textes des groupes', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    assert.equal(idx.books.length, 24);
    const per = idx.books.reduce((a, b) => { a[b.group] = (a[b.group] || 0) + 1; return a; }, {});
    assert.deepEqual(per, { torah: 5, nevi: 8, ketouvim: 11 });
    assert.equal(idx.books.find(b => b.id === 'ruth').available, true);
    assert.ok(idx.books.every(b => b.available), 'les 24 livres doivent être générés');
    assert.doesNotMatch(read('js/app/tanakh.js'), /innerHTML/);
    for (const k of ['tanakh_group_torah', 'tanakh_group_nevi', 'tanakh_group_ketouvim', 'tanakh_unavailable', 'tanakh_part_chapter']) {
        assert.ok(k in ui, 'clé absente : tools.' + k);
    }
});

test('Tanakh : tous les livres s\'affichent verset par verset, la Torah comprise (pas de renvoi vers le rouleau)', () => {
    const src = read('js/app/tanakh.js');
    assert.doesNotMatch(src, /openTool\('torahReader'/);
    assert.doesNotMatch(src, /inRouleau/);
});
