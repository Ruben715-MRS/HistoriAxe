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
const sw = read('sw.js');
const ui = JSON.parse(read('ui/fr.json')).tools;

test('l\'ancien écran « Torah : texte hébreu » a été retiré : la section Tanakh couvre les cinq livres', () => {
    assert.ok(!html.includes('id="screen-tool-torah"'));
    assert.ok(!html.includes("openTool('torah', 'screen-tools')"));
    assert.doesNotMatch(tools, /torah: 'screen-tool-torah'|torah: toolTorahInit/);
    assert.ok(!fs.existsSync(path.join(root, 'js/app/torah.js')));
});

test('la police de la Torah est présente, sous licence, et déclarée', () => {
    assert.ok(fs.existsSync(path.join(root, 'assets/fonts/torah/noto-serif-hebrew.woff2')));
    assert.match(read('assets/fonts/torah/OFL.txt'), /SIL Open Font License/);
    assert.match(read('css/fonts.css'), /font-family: 'HX Torah'/);
    assert.match(read('css/fonts.css'), /assets\/fonts\/torah\/noto-serif-hebrew\.woff2/);
});

test('le service worker précache le script de l\'écran et la police', () => {
    assert.ok(sw.includes("'./assets/fonts/torah/noto-serif-hebrew.woff2'"));
    assert.ok(sw.includes("'./js/torahCore.js'"));
});

test('le texte de la Torah n\'est jamais inséré par innerHTML (lecteur et Tanakh)', () => {
    assert.doesNotMatch(read('js/app/torah-reader.js'), /innerHTML/);
    assert.doesNotMatch(read('js/app/tanakh.js'), /innerHTML/);
});

test('profil Religieux : « Textes » déplie « Torah » et « Textes saints », comme « Dictionnaires »', () => {
    const cat = read('js/app/categories.js');
    assert.match(cat, /quick\.commandments = quickAction\('btn-textes'/);
    assert.match(cat, /aria-controls="texts-picker"/);
    assert.ok(cat.includes("['#texts-picker', '#btn-textes']"));
    assert.ok(cat.includes('id="texts-picker"') && cat.includes('id="btn-texts-torah"') && cat.includes('id="btn-texts-saints"') && cat.includes('id="btn-texts-tanakh"'));
    assert.ok(cat.indexOf('id="btn-texts-saints"') < cat.indexOf('id="btn-texts-torah"') && cat.indexOf('id="btn-texts-torah"') < cat.indexOf('id="btn-texts-tanakh"'), 'ordre : Mitsvot, Tikkoun, Tanakh');
    assert.ok(cat.includes("openTool('torahReader', 'screen-categories')"));
    assert.ok(cat.includes("openTool('tanakh', 'screen-categories')"));
    assert.ok(cat.includes("openTool('commandments', 'screen-categories')"));
    const fr = JSON.parse(read('ui/fr.json')).categories;
    assert.equal(fr.texts_torah, 'Tikkoun');
    assert.equal(fr.texts_essentiel, 'Mitsvot');
    assert.equal(fr.texts_tanakh, 'Tanakh');
    assert.ok(cat.includes('>מצוות<') && cat.includes('>תיקון<') && cat.includes('>תנ״ך<'), 'textes hébreux des cartes');
});

test('le rouleau : écran, scripts, registre, précache et textes', () => {
    assert.ok(html.includes('id="screen-torah-reader"'));
    assert.ok(html.includes("openTool('torahReader', 'screen-tools')"));
    assert.match(tools, /torahReader: 'screen-torah-reader'/);
    assert.match(tools, /torahReader: toolTorahReaderInit/);
    const scripts = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
    assert.ok(scripts.indexOf('js/app/torah-reader.js') > scripts.indexOf('js/torahCore.js'));
    assert.ok(sw.includes("'./js/app/torah-reader.js'"));
    const reader = read('js/app/torah-reader.js');
    assert.doesNotMatch(reader, /innerHTML/);
    const keys = [...reader.matchAll(/t\('(tools\.torah_reader_[a-z_]+)'/g)].map((m) => m[1].replace(/^tools\./, ''))
        .concat([...html.matchAll(/data-i18n(?:-attr)?="([^"]*)"/g)].flatMap((m) => m[1].split(/[;,]/)).map((x) => x.replace(/^[^:]*:/, ''))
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

test('Tanakh : changer de chapitre avec les boutons du haut ne fait pas défiler la page ; seule la rangée du bas remonte', () => {
    const src = read('js/app/tanakh.js');
    const body = (name) => src.slice(src.indexOf('function ' + name), src.indexOf('\n}\n', src.indexOf('function ' + name)));
    for (const f of ['tanakhGoChapter', 'tanakhSelectChapter', 'tanakhRender']) assert.doesNotMatch(body(f), /scrollIntoView|scrollTo|scrollTop|tanakhScrollTop/, f);
    assert.match(body('tanakhGoBottom'), /tanakhScrollTop\(\)/);
    assert.equal((src.match(/scrollIntoView/g) || []).length, 1);   // un seul endroit défile : tanakhScrollTop
});

test('Tanakh : traduction française verset par verset pour les 24 livres, domaine public, sans balises', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    for (const b of idx.books) {
        const d = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', b.id + '.json'), 'utf8'));
        assert.equal(d.license, 'Public Domain', b.id);
        assert.equal(d.french.length, d.chapters.length, b.id);
        d.french.forEach((c, i) => assert.equal(c.length, d.chapters[i].length, b.id + ' ch ' + (i + 1)));
        assert.ok(!d.french.flat().some((v) => /<[^>]+>/.test(v)), b.id + ' : balise HTML');
    }
    const src = read('js/app/tanakh.js');
    assert.doesNotMatch(src, /innerHTML/);
    for (const k of ['tanakh_show_label', 'tanakh_show_both', 'tanakh_show_he', 'tanakh_show_fr']) assert.ok(k in ui, k);
});

test('Tanakh : Rachi (hébreu) sur les cinq livres de la Torah, domaine public, balises <b> et <small> seulement, une case à cocher réservée à la Torah', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    for (const b of idx.books.filter((x) => x.group === 'torah')) {
        const base = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', b.id + '.json'), 'utf8'));
        const r = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', 'rashi-' + b.id + '.json'), 'utf8'));
        assert.equal(r.license, 'Public Domain', b.id);
        assert.equal(r.chapters.length, base.chapters.length, b.id);
        r.chapters.forEach((c, i) => assert.equal(c.length, base.chapters[i].length, b.id + ' ch ' + (i + 1)));
        const all = r.chapters.flat(2);
        assert.ok(all.length > 1000, b.id + ' : trop peu de commentaires');
        assert.ok(!all.some((s) => /<(?!\/?(?:b|small)>)[^>]*>/.test(s)), b.id + ' : balise inattendue');
    }
    const src = read('js/app/tanakh.js');
    assert.match(src, /hasKey: 'rashi'/);
    assert.doesNotMatch(src, /innerHTML/);
    assert.ok(html.includes('id="tool-tanakh-comm"') && html.includes('id="tool-tanakh-comm-list"'));
    for (const k of ['tanakh_comm_title', 'tanakh_comm_error', 'tanakh_rashi_source', 'tanakh_rashi_nach_source']) assert.ok(k in ui, k);
});

test('Rachi en français : chaque fichier est aligné sur l\'hébreu, et l\'index n\'active la traduction qu\'une fois le livre terminé', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    const tags = (s) => (s.match(/<\/?(?:b|small)>/g) || []).join('');
    for (const b of idx.books.filter((x) => x.group === 'torah')) {
        const file = path.join(root, 'data/tanakh', 'rashi-fr-' + b.id + '.json');
        if (!fs.existsSync(file)) { assert.equal(b.rashiFr, false, b.id); continue; }
        const he = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', 'rashi-' + b.id + '.json'), 'utf8'));
        const fr = JSON.parse(fs.readFileSync(file, 'utf8'));
        assert.equal(fr.chapters.length, he.chapters.length, b.id);
        let all = true;
        fr.chapters.forEach((c, i) => {
            if (!c) { all = false; return; }
            assert.equal(c.length, he.chapters[i].length, b.id + ' ch ' + (i + 1));
            c.forEach((comments, v) => {
                assert.equal(comments.length, he.chapters[i][v].length, `${b.id} ${i + 1}:${v + 1}`);
                comments.forEach((s, k) => {
                    assert.ok(s && s.trim(), `${b.id} ${i + 1}:${v + 1}.${k + 1} vide`);
                    assert.equal(tags(s), tags(he.chapters[i][v][k]), `${b.id} ${i + 1}:${v + 1}.${k + 1} : balises`);
                });
            });
        });
        assert.equal(fr.complete, all, b.id + ' : complete');
        assert.equal(b.rashiFr, fr.complete, b.id + ' : index.rashiFr');
    }
    assert.match(read('js/app/tanakh.js'), /tanakhCommBlock/);
});

// Qui couvre quoi : les cinq livres de la Torah, et les livres des Prophètes et des Écrits que Sefaria a en licence libre (domaine public ou CC0).
// Radak n'a de commentaire sur la Torah que pour la Genèse, plus les Psaumes ; Malbim n'a pas Isaïe (licence inconnue), Lamentations ni Qohélet ; Rachi
// n'a pas les Chroniques (le texte attribué à Rachi y est un pseudo-Rachi) ; ni Abarbanel ni Radak sur les Prophètes (licence inconnue).
const TORAH_IDS = ['genesis', 'exode', 'levitique', 'nombres', 'deuteronome'];
const COVERAGE = {
    rashi: TORAH_IDS.concat(['josue', 'juges', 'samuel', 'rois', 'isaie', 'jeremie', 'ezechiel', 'douze', 'psaumes', 'proverbes', 'job', 'cantique', 'ruth', 'lamentations', 'qohelet', 'esther', 'daniel', 'esdras']),
    ibnezra: TORAH_IDS.concat(['isaie', 'douze', 'psaumes', 'proverbes', 'job', 'cantique', 'ruth', 'lamentations', 'qohelet', 'esther', 'daniel', 'esdras']),
    radak: ['genesis', 'psaumes'],
    malbim: ['josue', 'juges', 'samuel', 'rois', 'jeremie', 'ezechiel', 'douze', 'psaumes', 'proverbes', 'job', 'cantique', 'ruth', 'esther', 'daniel', 'esdras', 'chroniques'],
    ramban: TORAH_IDS, baalhaturim: TORAH_IDS, sforno: TORAH_IDS, rashbam: TORAH_IDS, daatzekenim: TORAH_IDS, abarbanel: TORAH_IDS, kliyakar: TORAH_IDS, orhachaim: TORAH_IDS, netziv: TORAH_IDS,
};

test('Les exégètes : chaque fichier est aligné sur le texte, sous licence libre, avec les seules balises connues, et l\'index dit qui couvre quoi', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    const src = read('js/app/tanakh.js');
    assert.equal(idx.books.length, 24);
    for (const [c, books] of Object.entries(COVERAGE)) {
        assert.ok(src.includes("id: '" + c + "'"), c + ' : absent du registre');
        assert.ok('tanakh_' + c + '_source' in ui, c + ' : source');
        for (const b of idx.books) {
            const has = books.includes(b.id);
            assert.equal(b[c], has, c + ' ' + b.id + ' : index');
            const file = path.join(root, 'data/tanakh', c + '-' + b.id + '.json');
            if (!has) { assert.ok(!fs.existsSync(file), c + ' ' + b.id + ' : fichier inattendu'); continue; }
            const base = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', b.id + '.json'), 'utf8'));
            const r = JSON.parse(fs.readFileSync(file, 'utf8'));
            // Pour les livres en plusieurs parties, la licence peut en réunir deux (« Public Domain / CC0 ») : chacune doit être libre.
            r.license.split(' / ').forEach((l) => assert.ok(['Public Domain', 'CC0'].includes(l), c + ' ' + b.id + ' : licence ' + r.license));
            assert.equal(r.chapters.length, base.chapters.length, c + ' ' + b.id);
            r.chapters.forEach((ch, i) => assert.equal(ch.length, base.chapters[i].length, c + ' ' + b.id + ' ch ' + (i + 1)));
            const all = r.chapters.flat(2);
            assert.ok(all.length > (c === 'radak' ? 1000 : 50), c + ' ' + b.id + ' : trop peu de commentaires');
            assert.ok(all.every((x) => x && x === x.trim()), c + ' ' + b.id + ' : commentaire vide ou mal coupé');
            assert.ok(!all.some((x) => /<(?!\/?(?:b|i|small)>)[^>]*>/.test(x)), c + ' ' + b.id + ' : balise inattendue');
            // De l'hébreu, pas une traduction rangée parmi les versions hébraïques.
            const sample = all.slice(0, 200).join(' ').replace(/<[^>]*>/g, '');
            assert.ok((sample.match(/[\u05d0-\u05ea]/g) || []).length > 5 * (sample.match(/[A-Za-z]/g) || []).length, c + ' ' + b.id + ' : pas de l\'hébreu');
        }
    }
});

test('pastilles de commentateurs : chaque masque de counts-<livre>.json reflète les fichiers des exégètes, et rien ne pèse', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    for (const b of idx.books) {
        const file = path.join(root, 'data/tanakh', 'counts-' + b.id + '.json');
        assert.ok(fs.existsSync(file), b.id + ' : counts manquant');
        assert.ok(fs.statSync(file).size < 40000, b.id + ' : counts trop lourd');
        const counts = JSON.parse(fs.readFileSync(file, 'utf8'));
        // L'ordre des bits ne change plus : on n'ajoute qu'à la fin.
        assert.deepEqual(counts.order.slice(0, 4), ['rashi', 'ibnezra', 'ramban', 'sforno']);
        assert.equal(counts.order.length, 13);
        assert.deepEqual(counts.order.slice().sort(), Object.keys(COVERAGE).sort());
        const base = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', b.id + '.json'), 'utf8')).chapters;
        assert.equal(counts.chapters.length, base.length, b.id);
        const data = counts.order.map((c) => {
            const f = path.join(root, 'data/tanakh', c + '-' + b.id + '.json');
            return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).chapters : null;   // pas de fichier : bit à 0
        });
        counts.chapters.forEach((ch, c) => {
            assert.equal(ch.length, base[c].length, `${b.id} ch ${c + 1}`);
            ch.forEach((mask, v) => counts.order.forEach((_, k) => assert.equal((mask >> k) & 1, data[k] && data[k][c][v].length ? 1 : 0, `${b.id} ${c + 1}:${v + 1} bit ${k}`)));
        });
    }
    const src = read('js/app/tanakh.js');
    assert.match(src, /tanakhBadge/);
    for (const k of ['tanakh_comm_count', 'tanakh_comm_count_one']) assert.ok(k in ui, k);
});

test('Chné Mikra : le Targoum Onkelos est aligné verset par verset sur le texte, en domaine public, sans balise', () => {
    const idx = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh/index.json'), 'utf8'));
    for (const b of idx.books) {
        const file = path.join(root, 'data/tanakh', 'onkelos-' + b.id + '.json');
        if (b.group !== 'torah') { assert.ok(!fs.existsSync(file) && !b.onkelos, b.id + ' : pas de Targoum Onkelos hors de la Torah'); continue; }
        assert.equal(b.onkelos, true, b.id + ' : index');
        const base = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', b.id + '.json'), 'utf8'));
        const r = JSON.parse(fs.readFileSync(file, 'utf8'));
        assert.equal(r.license, 'Public Domain', b.id);
        assert.equal(r.chapters.length, base.chapters.length, b.id);
        r.chapters.forEach((c, i) => {
            assert.equal(c.length, base.chapters[i].length, b.id + ' ch ' + (i + 1));
            c.forEach((s, v) => assert.ok(typeof s === 'string' && s.trim() && !/[<>]/.test(s), `${b.id} ${i + 1}:${v + 1} : vide ou balisé`));
        });
    }
    const src = read('js/app/tanakh.js');
    assert.match(src, /tanakh-verse-repeat/);
    assert.ok(html.includes('id="tool-tanakh-chne"') && html.includes('id="tool-tanakh-chne-label" hidden'));
    for (const k of ['tanakh_chne', 'tanakh_chne_help', 'tanakh_onkelos_error', 'tanakh_onkelos_source']) assert.ok(k in ui, k);
});

test('choix par paracha : chaque paracha commence à un verset qui existe, dans l\'ordre, et couvre un livre sans trou', () => {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'data/torah/parashot.json'), 'utf8'));
    const ids = ['genesis', 'exode', 'levitique', 'nombres', 'deuteronome'];
    assert.equal(data.parashot.length, 54);
    ids.forEach((id, k) => {
        const book = JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', id + '.json'), 'utf8'));
        const list = data.parashot.filter((p) => p.book === k + 1);
        assert.ok(list.length >= 10, id);
        assert.deepEqual([list[0].c, list[0].v], [1, 1], id + ' : la première paracha commence au verset 1:1');
        let prev = 0;
        let total = 0;
        list.forEach((p, i) => {
            assert.ok(p.c >= 1 && p.c <= book.chapters.length && p.v >= 1 && p.v <= book.chapters[p.c - 1].length, `${id} ${p.fr} : verset ${p.c}:${p.v} introuvable`);
            const pos = book.chapters.slice(0, p.c - 1).reduce((n, c) => n + c.length, 0) + p.v;   // rang du verset de départ dans le livre
            assert.ok(pos > prev, `${id} ${p.fr} : parachiot dans le désordre`);
            if (i) total += pos - prev;   // les versets de la paracha précédente
            prev = pos;
        });
        total += book.chapters.reduce((n, c) => n + c.length, 0) - prev + 1;   // la dernière va jusqu'à la fin du livre
        assert.equal(total, book.chapters.reduce((n, c) => n + c.length, 0), id + ' : les parachiot couvrent tout le livre');
    });
    const src = read('js/app/tanakh.js');
    assert.match(src, /tanakhSegments/);
    assert.ok(html.includes('id="tool-tanakh-mode"'));
    for (const k of ['tanakh_mode_label', 'tanakh_mode_chapter', 'tanakh_mode_parasha', 'tanakh_parasha_label']) assert.ok(k in ui, k);
});

test('découpage par aliyah : sept aliyot croissantes par paracha, la première commence la paracha, le maftir reprend la fin de la septième', () => {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'data/torah/parashot.json'), 'utf8'));
    const al = JSON.parse(fs.readFileSync(path.join(root, 'data/torah/aliyot.json'), 'utf8'));
    const ids = ['genesis', 'exode', 'levitique', 'nombres', 'deuteronome'];
    const books = ids.map((id) => JSON.parse(fs.readFileSync(path.join(root, 'data/tanakh', id + '.json'), 'utf8')).chapters);
    assert.equal(al.parashot.length, 54);
    const pos = (b, c, v) => books[b - 1].slice(0, c - 1).reduce((n, ch) => n + ch.length, 0) + v;   // rang du verset dans son livre
    let sansMaftir = 0;
    al.parashot.forEach((starts, k) => {
        const p = data.parashot[k];
        assert.equal(starts.length, 8, p.fr);
        assert.deepEqual(starts[0], [p.c, p.v], p.fr + ' : la première aliyah commence la paracha');
        const next = data.parashot[k + 1] && data.parashot[k + 1].book === p.book ? data.parashot[k + 1] : null;
        const end = next ? pos(p.book, next.c, next.v) : books[p.book - 1].flat().length + 1;   // rang du premier verset qui n'est plus dans la paracha
        let prev = 0;
        starts.slice(0, 7).forEach((s, i) => {
            assert.ok(Array.isArray(s) && books[p.book - 1][s[0] - 1] && s[1] >= 1 && s[1] <= books[p.book - 1][s[0] - 1].length, `${p.fr} aliyah ${i + 1} : verset introuvable`);
            const r = pos(p.book, s[0], s[1]);
            assert.ok(r > prev && r < end, `${p.fr} aliyah ${i + 1} : hors de la paracha ou dans le désordre`);
            prev = r;
        });
        if (starts[7] === null) { sansMaftir++; return; }
        const m = pos(p.book, starts[7][0], starts[7][1]);
        assert.ok(m >= pos(p.book, starts[6][0], starts[6][1]) && m < end, p.fr + ' : le maftir est dans la septième aliyah');
    });
    assert.equal(sansMaftir, 3, 'Ékev, Nitsavim et Vézot Ha-Bérakha n\'ont pas de maftir à part');
    assert.match(read('js/app/tanakh.js'), /tanakhAliyahMarks/);
    assert.ok(html.includes('id="tool-tanakh-aliyah"'));
    for (const k of ['tanakh_aliyah_label', 'tanakh_aliyah_all', 'tanakh_aliyah_n', 'tanakh_maftir', 'tanakh_maftir_from']) assert.ok(k in ui, k);
});

test('rangée de navigation du bas : mêmes boutons que ceux du haut, et remontée animée au choix du chapitre', () => {
    assert.ok(html.includes('id="tool-tanakh-nav-bottom"') && html.includes('id="tool-tanakh-prev2"') && html.includes('id="tool-tanakh-next2"'));
    const src = read('js/app/tanakh.js');
    assert.match(src, /function tanakhGoBottom/);
    assert.match(src, /scrollIntoView\(\{ behavior: calm \? 'auto' : 'smooth'/);   // sans animation si l'appareil la réduit
    assert.ok('tanakh_top' in ui);
    assert.match(read('css/style.css'), /@keyframes tanakhNavFlash/);
    assert.match(src, /if \(calm\) return;/);   // le halo est coupé en JS : un second bloc prefers-reduced-motion en fin de CSS casserait tests/motion.test.js
});

test('Tanakh : texte continu (versets à la suite), clés en français et en anglais, préférence mémorisée, rien n\'est inséré par innerHTML', () => {
    const en = JSON.parse(read('ui/en.json')).tools;
    for (const k of ['tanakh_flow_label', 'tanakh_flow_verses', 'tanakh_flow_text', 'tanakh_flow_note']) {
        assert.ok(k in ui, 'clé absente en français : tools.' + k);
        assert.ok(k in en, 'clé absente en anglais : tools.' + k);
    }
    const src = read('js/app/tanakh.js');
    assert.match(src, /localStorage\.setItem\(TANAKH_FLOW_KEY/);
    assert.match(read('index.html'), /id="tool-tanakh-flow"/);
    // les commentaires et le Chné Mikra ne s'affichent pas en texte continu : l'état coché est gardé, pas effacé
    assert.match(src, /function tanakhChneOn\(\) \{\s*return [^;]*!tanakhFlowOn\(\)/);
    assert.doesNotMatch(src, /delete tanakhState\.comm|tanakhState\.chne = false/);
});
