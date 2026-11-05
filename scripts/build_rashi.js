// Construit data/tanakh/rashi-<livre>.json : le commentaire de Rachi (en hébreu, vocalisé) sur les cinq livres de la Torah,
// depuis l'API de Sefaria. Usage :
//
//   npm run build:rashi                     génère les cinq livres
//   npm run build:rashi -- --only genesis   génère seulement ces livres
//
// Édition : « Pentateuch with Rashi's commentary » (M. Rosenbaum et A.M. Silbermann, Londres, 1929-1934), domaine public.
// La licence est vérifiée à chaque livre, sinon la génération s'arrête. Les fichiers produits sont COMMITÉS : l'application
// les lit sans réseau vers Sefaria, et seulement quand on coche « Rachi » (ils sont à part des livres pour rester légers).
//
// Format : chapters[chapitre][verset] = liste de commentaires (zéro, un ou plusieurs par verset). Chaque commentaire est du
// texte avec deux balises seulement, <b>…</b> (le mot commenté) et <small>…</small> (variante de manuscrit), que l'application
// transforme en éléments sans jamais passer par innerHTML. Sefaria coupe les versets vides en fin de chapitre : on les
// complète pour que chaque chapitre ait autant de versets que le texte du livre (data/tanakh/<livre>.json).

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'tanakh');
// Même édition pour les cinq livres ; Nombres porte en plus « -- corrected vocalization » (vocalisation corrigée) : on accepte
// tout titre qui commence ainsi, et on garde le titre exact dans le fichier.
const EDITION = "Pentateuch with Rashi's commentary by M. Rosenbaum and A.M. Silbermann";

const BOOKS = [
    { id: 'genesis', ref: 'Rashi on Genesis' },
    { id: 'exode', ref: 'Rashi on Exodus' },
    { id: 'levitique', ref: 'Rashi on Leviticus' },
    { id: 'nombres', ref: 'Rashi on Numbers' },
    { id: 'deuteronome', ref: 'Rashi on Deuteronomy' },
];

async function fetchRashi(ref) {
    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=hebrew&context=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour ${ref}`);
    const data = await res.json();
    const he = (data.versions || []).find((v) => v.language === 'he');
    if (!he || !he.versionTitle.startsWith(EDITION)) throw new Error(`${ref} : édition inattendue (${he && he.versionTitle})`);
    if (he.license !== 'Public Domain') throw new Error(`${ref} : licence ${he.license}, attendue : Public Domain`);
    return { text: he.text, title: he.versionTitle };
}

async function buildBook(book) {
    const base = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${book.id}.json`), 'utf8'));
    const { text, title } = await fetchRashi(book.ref);
    if (text.length !== base.chapters.length) {
        throw new Error(`${book.id} : ${text.length} chapitres chez Rachi, ${base.chapters.length} dans le texte`);
    }
    const chapters = text.map((chapter, c) => {
        if (chapter.length > base.chapters[c].length) throw new Error(`${book.id} ${c + 1} : Rachi a plus de versets que le texte`);
        return base.chapters[c].map((_, v) => (chapter[v] || []).map((s) => s.trim()).filter(Boolean));
    });
    // Seules les balises <b> et <small> sont admises (l'application les connaît).
    const other = chapters.flat(2).find((s) => /<(?!\/?(?:b|small)>)[^>]*>/.test(s));
    if (other) throw new Error(`${book.id} : balise inattendue dans « ${other.slice(0, 60)} »`);
    return {
        v: 1,
        id: book.id,
        edition: title,
        license: 'Public Domain',
        source: 'Sefaria : Rachi sur la Torah, édition Rosenbaum et Silbermann 1929-1934 (domaine public)',
        chapters,
    };
}

async function build() {
    const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : BOOKS.map((b) => b.id);
    for (const book of BOOKS.filter((b) => only.includes(b.id))) {
        const out = await buildBook(book);
        const comments = out.chapters.flat(2).length;
        fs.writeFileSync(path.join(OUT_DIR, `rashi-${book.id}.json`), JSON.stringify(out));
        console.log(`Rachi sur ${book.id} : ${out.chapters.length} chapitres, ${comments} commentaires.`);
    }
}

build().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
