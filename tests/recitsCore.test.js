// Les récits (js/recitsCore.js, assets/recits/) : le format, la durée annoncée, la progression, et la vérification de
// chaque récit publié (liens vers des fiches et des événements qui existent, images présentes, catalogue cohérent).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const RecitsCore = require('../js/recitsCore.js');

const root = path.resolve(__dirname, '..');

test('parseInline : texte, italique et liens', () => {
    const parts = RecitsCore.parseInline('Le *basileus* et [[Mehmed II|evt:pan_tr_mehmed2]] devant [[la chaîne|fiche:chaine]].');
    assert.deepEqual(parts, [
        { t: 'text', v: 'Le ' },
        { t: 'em', v: 'basileus' },
        { t: 'text', v: ' et ' },
        { t: 'link', v: 'Mehmed II', kind: 'evt', id: 'pan_tr_mehmed2' },
        { t: 'text', v: ' devant ' },
        { t: 'link', v: 'la chaîne', kind: 'fiche', id: 'chaine' },
        { t: 'text', v: '.' }
    ]);
    // Une étoile orpheline reste du texte.
    assert.deepEqual(RecitsCore.parseInline('5 * 3'), [{ t: 'text', v: '5 * 3' }]);
    assert.equal(RecitsCore.plainText('Voir [[Galata|fiche:galata]], *vraiment*.'), 'Voir Galata, vraiment.');
});

test('countWords ignore le balisage et la ponctuation isolée', () => {
    assert.equal(RecitsCore.countWords('Le 29 mai 1453 – [[la Ville|fiche:x]] tombe.'), 7);
});

const mini = {
    id: 'x', titre: 'T', sousTitre: 'S', auteur: 'A', niveau: 'moyen',
    chapitres: [
        { titre: 'Un', blocs: [{ type: 'p', texte: 'un deux trois quatre' }] },
        { titre: 'Deux', blocs: [{ type: 'p', texte: 'cinq six [[sept|fiche:f]] huit' }] }
    ],
    fiches: { f: { titre: 'F', texte: 'Fiche.' } },
    evenements: ['a', 'b', 'c', 'd', 'e']
};

test('validate : un récit correct, puis ses défauts', () => {
    assert.deepEqual(RecitsCore.validate(mini, new Set(['a', 'b', 'c', 'd', 'e'])), []);
    const bad = JSON.parse(JSON.stringify(mini));
    bad.chapitres[1].blocs.push({ type: 'p', texte: 'voir [[ici|fiche:absente]] et [[là|evt:zzz]] *ouvert' });
    bad.chapitres[0].blocs.push({ type: 'figure', src: 'a.svg', legende: 'L' });
    const errors = RecitsCore.validate(bad, new Set(['a', 'b', 'c', 'd', 'e']));
    assert.ok(errors.some((e) => e.includes('fiche introuvable : absente')));
    assert.ok(errors.some((e) => e.includes('événement introuvable : zzz')));
    assert.ok(errors.some((e) => e.includes('italique non fermé')));
    assert.ok(errors.some((e) => e.includes('figure sans source, légende ou crédit')));
});

test('progress : chapitres pondérés par leurs mots ; un récit fini est lu à 100 %', () => {
    // Titres compris : 5 mots, puis 5 mots.
    assert.equal(RecitsCore.progress(mini, null), 0);
    assert.equal(RecitsCore.progress(mini, { ch: 1, y: 0 }), 0.5);
    assert.equal(RecitsCore.progress(mini, { ch: 1, y: 1 }), 1);
    assert.equal(RecitsCore.progress(mini, { ch: 0, y: 0.4 }), 0.2);
    assert.equal(RecitsCore.progress(mini, { ch: 0, y: 0, fini: 123 }), 1);
});

test('featured : reprendre, sinon le dernier paru non lu, sinon relire', () => {
    const cat = [{ id: 'a', publie: '2026-01-01' }, { id: 'b', publie: '2026-02-01' }];
    assert.equal(RecitsCore.featured([], {}), null);
    assert.deepEqual(RecitsCore.featured(cat, {}), { recit: cat[1], status: 'nouveau' });
    assert.deepEqual(RecitsCore.featured(cat, { a: { at: 5 } }), { recit: cat[0], status: 'reprendre' });
    assert.deepEqual(RecitsCore.featured(cat, { b: { fini: 3 } }), { recit: cat[0], status: 'nouveau' });
    assert.deepEqual(RecitsCore.featured(cat, { a: { fini: 1 }, b: { fini: 2 } }), { recit: cat[1], status: 'relire' });
    // Le même jour, le dernier ajouté au catalogue passe en premier.
    const memeJour = [{ id: 'x', publie: '2026-01-01' }, { id: 'y', publie: '2026-02-01' }, { id: 'z', publie: '2026-02-01' }];
    assert.deepEqual(RecitsCore.byNewest(memeJour).map((r) => r.id), ['z', 'y', 'x']);
    assert.equal(RecitsCore.featured(memeJour, {}).recit.id, 'z');
});

test('byChronology : du plus ancien au plus récent, à année égale l\'ordre du catalogue', () => {
    const cat = [{ id: 'c', annee: 1948 }, { id: 'a', annee: -70 }, { id: 'b', annee: 1492 }, { id: 'd', annee: 1492 }];
    assert.deepEqual(RecitsCore.byChronology(cat).map((r) => r.id), ['a', 'b', 'd', 'c']);
    assert.deepEqual(cat.map((r) => r.id), ['c', 'a', 'b', 'd'], 'le catalogue n\'est pas modifié');
});

test('categoriesPresent et periodesPresent : seulement ce qui existe, dans l\'ordre canonique', () => {
    const cat = [
        { categorie: 'Sciences, techniques et économie', periode: 'Époque contemporaine' },
        { categorie: 'Guerres et conflits', periode: 'Antiquité' },
    ];
    assert.deepEqual(RecitsCore.categoriesPresent(cat), ['Guerres et conflits', 'Sciences, techniques et économie']);
    assert.deepEqual(RecitsCore.periodesPresent(cat), ['Antiquité', 'Époque contemporaine']);
    assert.deepEqual(RecitsCore.categoriesPresent([]), []);
});

test('Biographies : catégorie connue, en dernier, et masquée tant qu\'aucun récit ne la porte', () => {
    assert.equal(RecitsCore.CATEGORIES[RecitsCore.CATEGORIES.length - 1], 'Biographies');
    assert.deepEqual(RecitsCore.categoriesPresent([{ categorie: 'Guerres et conflits' }]), ['Guerres et conflits']);
    assert.deepEqual(RecitsCore.categoriesPresent([{ categorie: 'Biographies' }, { categorie: 'Guerres et conflits' }]), ['Guerres et conflits', 'Biographies']);
});

// --- Les récits publiés -----------------------------------------------------------------------------------------
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'assets/recits/index.json'), 'utf8')).recits;

function knownEventIds() {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'data/fr.json'), 'utf8'));
    const ids = new Set();
    (function walk(nodes) {
        for (const n of nodes || []) {
            walk(n.subcategories);
            for (const th of n.themes || []) for (const e of th.events || []) ids.add(e.id);
        }
    })(data.categories);
    return ids;
}
function knownThemeIds() {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'data/fr.json'), 'utf8'));
    const ids = new Set();
    (function walk(nodes) {
        for (const n of nodes || []) {
            walk(n.subcategories);
            for (const th of n.themes || []) ids.add(th.id);
        }
    })(data.categories);
    return ids;
}

test('forEvent : les récits qui racontent un événement, dans l\'ordre chronologique', () => {
    const cat = [
        { id: 'b', annee: 1944, evenements: ['x', 'y'] },
        { id: 'a', annee: 1453, evenements: ['y'] },
        { id: 'c', annee: 1600 },
    ];
    assert.deepEqual(RecitsCore.forEvent(cat, 'y').map((r) => r.id), ['a', 'b']);
    assert.deepEqual(RecitsCore.forEvent(cat, 'x').map((r) => r.id), ['b']);
    assert.deepEqual(RecitsCore.forEvent(cat, 'zzz'), []);
    assert.deepEqual(RecitsCore.forEvent(null, 'x'), []);
    assert.deepEqual(RecitsCore.forEvent(cat, ['zzz', 'x']).map((r) => r.id), ['b']);
    assert.deepEqual(RecitsCore.forEvent(cat, []), []);
});

test('le catalogue : des entrées complètes, des identifiants uniques', () => {
    assert.ok(catalog.length >= 1);
    assert.equal(new Set(catalog.map((r) => r.id)).size, catalog.length);
    for (const e of catalog) {
        for (const k of ['id', 'fichier', 'titre', 'sousTitre', 'resume', 'periode', 'categorie', 'niveau', 'image', 'publie']) {
            assert.ok(typeof e[k] === 'string' && e[k], `${e.id} : champ ${k}`);
        }
        assert.match(e.publie, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(Number.isInteger(e.annee), `${e.id} : champ annee (année de l'événement central)`);
        assert.ok(e.communaute === undefined || e.communaute === true, `${e.id} : « communaute » vaut true ou est absent`);
        assert.ok(RecitsCore.NIVEAUX.includes(e.niveau));
        assert.ok(RecitsCore.PERIODES.includes(e.periode), `${e.id} : période inconnue ${e.periode}`);
        assert.ok(RecitsCore.CATEGORIES.includes(e.categorie), `${e.id} : catégorie inconnue ${e.categorie}`);
        assert.ok(fs.existsSync(path.join(root, e.fichier)), `${e.fichier} introuvable`);
        const file = JSON.parse(fs.readFileSync(path.join(root, e.fichier), 'utf8'));
        assert.deepEqual(e.evenements, file.evenements, `${e.id} : « evenements » du catalogue = celui du récit (bouton « Lire le récit » des fiches)`);
        assert.ok(fs.existsSync(path.join(root, e.image)), `${e.image} introuvable`);
    }
});

test('chaque récit publié est valide et cohérent avec son entrée du catalogue', () => {
    const events = knownEventIds();
    const themes = knownThemeIds();
    for (const e of catalog) {
        const r = JSON.parse(fs.readFileSync(path.join(root, e.fichier), 'utf8'));
        assert.deepEqual(RecitsCore.validate(r, events), [], `${e.id} invalide`);
        assert.equal(r.id, e.id);
        assert.equal(r.titre, e.titre);
        assert.equal(r.sousTitre, e.sousTitre);
        assert.equal(r.niveau, e.niveau);
        // La durée annoncée sur la carte est celle que donne le nombre de mots.
        assert.deepEqual(e.minutes, RecitsCore.readingRange(r), `${e.id} : durée annoncée`);
        for (const th of r.themes || []) assert.ok(themes.has(th), `${e.id} : thème ${th} introuvable`);
        for (const ch of r.chapitres) {
            for (const b of ch.blocs) {
                if (b.type === 'figure') assert.ok(fs.existsSync(path.join(root, b.src)), `${b.src} introuvable`);
            }
        }
        for (const [id, f] of Object.entries(r.fiches || {})) {
            if (f.image) assert.ok(fs.existsSync(path.join(root, f.image)), `fiche ${id} : ${f.image} introuvable`);
        }
        // Le texte n'emploie que l'apostrophe typographique (cohérence de la charte, docs/recits-charte.md).
        assert.ok(!/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/.test(JSON.stringify(r)), `${e.id} : apostrophe droite`);
    }
});

test('les cartes des récits sont des SVG autonomes (ni script ni ressource externe)', () => {
    const dir = path.join(root, 'assets/recits');
    const svgs = [];
    (function walk(d) {
        for (const f of fs.readdirSync(d, { withFileTypes: true })) {
            const p = path.join(d, f.name);
            if (f.isDirectory()) walk(p);
            else if (f.name.endsWith('.svg')) svgs.push(p);
        }
    })(dir);
    assert.ok(svgs.length >= 1);
    for (const p of svgs) {
        const s = fs.readFileSync(p, 'utf8');
        assert.ok(!/<script/i.test(s), `${p} : script`);
        assert.ok(!/(href|src)="https?:/i.test(s), `${p} : ressource externe`);
    }
});

test('la progression des récits est synchronisée, la taille du texte ne l’est pas', () => {
    const storage = fs.readFileSync(path.join(root, 'js/storage.js'), 'utf8');
    assert.match(storage, /const SYNC_KEYS = \[[^\]]*RECITS_KEY/);
    assert.doesNotMatch(storage, /const SYNC_KEYS = \[[^\]]*RECITS_PREFS_KEY/);
    assert.match(storage, /removeItem\(RECITS_KEY\)/);
    const { mergeSyncableStates, RECITS_KEY } = require('../js/storage.js');
    const a = { etat: { r: { ch: 1, y: 0.2, p: 0.3, at: 100 } }, finis: { r: 50 } };
    const b = { etat: { r: { ch: 3, y: 0.5, p: 0.8, at: 200 } }, finis: {} };
    const merged = mergeSyncableStates({ [RECITS_KEY]: a }, { [RECITS_KEY]: b })[RECITS_KEY];
    assert.deepEqual(merged.etat.r, b.etat.r, 'la position la plus récente');
    assert.equal(merged.finis.r, 50, 'un récit fini le reste');
});

test('chapterPxEstimate : croît avec les mots et les figures, corrige l\'ouverture et la fin, 0 hors récit', () => {
    const para = (n) => ({ type: 'p', texte: Array(n).fill('mot').join(' ') });
    const recit = { chapitres: [
        { titre: 'A', blocs: [para(300)] },
        { titre: 'B', blocs: [para(300)] },
        { titre: 'C', blocs: [para(600)] },
        { titre: 'D', blocs: [para(300), { type: 'figure', src: 'x.svg', legende: 'carte' }] },
        { titre: 'E', blocs: [para(300)] }
    ] };
    const px = (i) => RecitsCore.chapterPxEstimate(recit, i);
    assert.ok(px(2) > px(1), 'plus de mots, plus haut');
    assert.ok(px(3) > px(1), 'une figure ajoute de la hauteur');
    assert.ok(px(0) < px(1), 'le chapitre d\'ouverture est plus court (son en-tête compense la base)');
    assert.ok(px(4) > px(1), 'le dernier chapitre ajoute le bloc de fin');
    assert.equal(RecitsCore.chapterPxEstimate(recit, 9), 0);
    assert.equal(RecitsCore.chapterPxEstimate(null, 0), 0);
    // un récit entier : de l'ordre de 4 px par mot (téléphone de 390 px)
    const total = [0, 1, 2, 3, 4].reduce((n, i) => n + px(i), 0);
    const words = RecitsCore.wordCount(recit);
    assert.ok(total / words > 3.5 && total / words < 9, String(total / words));
});
