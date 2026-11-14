// Les résumés d'une phrase du Tanakh (case « Résumé », data/tanakh/resume-<livre>.json) : un par chapitre, pour les 929 chapitres des 24 livres.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const json = (f) => JSON.parse(read(f));
const index = json('data/tanakh/index.json');

test('chaque livre a son fichier de résumés, avec autant de phrases que de chapitres (929 en tout)', () => {
    let total = 0;
    for (const entry of index.books) {
        const book = json(`data/tanakh/${entry.id}.json`);
        const res = json(`data/tanakh/resume-${entry.id}.json`);
        assert.equal(res.chapters.length, book.chapters.length, `${entry.id} : ${res.chapters.length} résumés pour ${book.chapters.length} chapitres`);
        total += book.chapters.length;
        assert.ok(typeof res.book === 'string' && res.book.length > 30, `${entry.id} : résumé du livre manquant`);
        if (book.parts) {
            assert.ok(Array.isArray(res.parts) && res.parts.length === book.parts.length, `${entry.id} : une phrase par partie (${book.parts.length})`);
            res.parts.forEach((p, i) => assert.ok(typeof p === 'string' && p.length > 30, `${entry.id} : partie ${i + 1} vide`));
        } else {
            assert.ok(!('parts' in res), `${entry.id} : pas de parties`);
        }
    }
    assert.equal(total, 929);
});

test('chaque résumé de chapitre est une phrase propre : non vide, ponctuée, courte, sans espace en trop ni retour à la ligne', () => {
    for (const entry of index.books) {
        const res = json(`data/tanakh/resume-${entry.id}.json`);
        const all = res.chapters.map((s, i) => [`${entry.id} ${i + 1}`, s]).concat([[`${entry.id} (livre)`, res.book]], (res.parts || []).map((s, i) => [`${entry.id} partie ${i + 1}`, s]));
        for (const [name, s] of all) {
            assert.equal(typeof s, 'string', name);
            assert.ok(s.length >= 15 && s.length <= 260, `${name} : ${s.length} caractères`);
            assert.equal(s, s.trim(), `${name} : espaces autour`);
            assert.doesNotMatch(s, /\s{2,}|\n/, `${name} : espaces ou retours à la ligne en trop`);
            assert.match(s, /[.»?!]$/, `${name} : ne finit pas par une ponctuation`);
        }
        // une seule phrase par chapitre : pas de point (ou de ?, !) suivi d'une majuscule
        res.chapters.forEach((s, i) => assert.doesNotMatch(s, /[.!?] [A-ZÀÂÉÈÊÎÔÛ]/, `${entry.id} ${i + 1} : plusieurs phrases`));
    }
});

test('aucun résumé n\'est répété d\'un chapitre à l\'autre dans un même livre', () => {
    for (const entry of index.books) {
        const res = json(`data/tanakh/resume-${entry.id}.json`);
        const seen = new Map();
        res.chapters.forEach((s, i) => {
            assert.ok(!seen.has(s), `${entry.id} : ${seen.get(s)} et ${i + 1} ont le même résumé`);
            seen.set(s, i + 1);
        });
    }
});

test('repères : quelques chapitres connus portent le bon résumé (numérotation du texte hébreu)', () => {
    const ch = (id, n) => json(`data/tanakh/resume-${id}.json`).chapters[n - 1];
    assert.match(ch('genesis', 1), /six jours/);
    assert.match(ch('genesis', 22), /Isaac/);
    assert.match(ch('exode', 20), /dix commandements/);
    assert.match(ch('levitique', 16), /Yom Kippour/);
    assert.match(ch('deuteronome', 6), /Chema/);
    assert.match(ch('josue', 6), /Jéricho/);
    assert.match(ch('samuel', 17), /Goliath/);       // I Samuel 17
    assert.match(ch('samuel', 31 + 11), /Bethsabée/); // II Samuel 11 : 31 chapitres de I Samuel, puis le chapitre 11
    assert.match(ch('rois', 22 + 2), /ciel/);        // II Rois 2 : Élie monte au ciel
    assert.match(ch('isaie', 53), /serviteur/);
    assert.match(ch('psaumes', 23), /berger/);
    assert.match(ch('psaumes', 119), /acrostiche/);
    assert.match(ch('psaumes', 150), /respire/);
    assert.match(ch('douze', 28 + 1), /Jonas/);      // Jonas 1 : le chapitre 29 du livre des douze
    assert.match(ch('ruth', 4), /Obed/);
    assert.match(ch('esther', 7), /Aman/);
    assert.match(ch('daniel', 6), /lions/);
    assert.match(ch('esdras', 10 + 8), /Torah/);     // Néhémie 8 : lecture de la Torah
    assert.match(ch('chroniques', 29 + 3), /Temple/);
});

test('l\'écran lit les résumés par fichier, avec une case « Résumé » mémorisée, sans innerHTML', () => {
    const src = read('js/app/tanakh.js');
    assert.doesNotMatch(src, /innerHTML/);
    assert.match(src, /resume-' \+ id \+ '\.json/);
    assert.match(src, /localStorage\.setItem\(TANAKH_SUMMARY_KEY/);
    const html = read('index.html');
    assert.match(html, /id="tool-tanakh-summary-on"/);
    // la case « Résumé » suit « Chné Mikra » dans la même rangée
    const chne = html.indexOf('id="tool-tanakh-chne-label"');
    const summary = html.indexOf('id="tool-tanakh-summary-label"');
    const row = html.lastIndexOf('class="tanakh-toggles"', chne);
    assert.ok(row >= 0 && row < chne && chne < summary && summary - chne < 800, 'Chné Mikra puis Résumé dans la même rangée');
    for (const lang of ['fr', 'en']) {
        const ui = json(`ui/${lang}.json`).tools;
        assert.ok(ui.tanakh_summary_toggle && ui.tanakh_summary_help, lang);
    }
});
