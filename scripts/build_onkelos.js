// Construit data/tanakh/onkelos-<livre>.json : le Targoum Onkelos (traduction araméenne de la Torah, vocalisée), verset par verset,
// depuis l'API de Sefaria, pour le mode « Chné Mikra » de l'écran Tanakh (js/app/tanakh.js). Usage :
//
//   npm run build:onkelos                      génère les cinq livres
//   npm run build:onkelos -- --only genesis    génère seulement ces livres
//
// Puis `node scripts/build_tanakh.js --only none` pour que index.json déclare les fichiers.
//
// Édition : « Onkelos <Livre> » (domaine public), à ne pas confondre avec la version principale de Sefaria pour ce titre (Metsudah, CC-BY-NC,
// exclue) ni avec la version yéménite vocalisée (CC-BY-SA, exclue). On la demande par son titre et l'on vérifie titre et licence, sinon la
// génération s'arrête. Format : chapters[chapitre][verset] = le texte araméen (une chaîne, sans balise) ; chaque chapitre a autant de versets
// que le texte du livre (data/tanakh/<livre>.json). Les fichiers produits sont COMMITÉS.

const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = path.resolve(__dirname, '..', 'data', 'tanakh');
const BOOKS = [
    { id: 'genesis', en: 'Genesis' },
    { id: 'exode', en: 'Exodus' },
    { id: 'levitique', en: 'Leviticus' },
    { id: 'nombres', en: 'Numbers' },
    { id: 'deuteronome', en: 'Deuteronomy' },
];

async function buildBook(book) {
    const title = `Onkelos ${book.en}`;
    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(title)}?version=${encodeURIComponent('hebrew|' + title)}&context=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour ${title}`);
    const data = await res.json();
    const he = (data.versions || [])[0];
    if (!he) throw new Error(`${title} : version introuvable`);
    if (he.versionTitle !== title) throw new Error(`${title} : version inattendue (${he.versionTitle})`);
    if (he.license !== 'Public Domain') throw new Error(`${title} : licence ${he.license}, attendue : Public Domain`);
    const base = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${book.id}.json`), 'utf8'));
    if (he.text.length !== base.chapters.length) throw new Error(`${book.id} : ${he.text.length} chapitres chez Onkelos, ${base.chapters.length} dans le texte`);
    const chapters = he.text.map((chapter, c) => {
        if (chapter.length !== base.chapters[c].length) throw new Error(`${book.id} ${c + 1} : ${chapter.length} versets chez Onkelos, ${base.chapters[c].length} dans le texte`);
        return chapter.map((s, v) => {
            const text = String(s).replace(/\s+/g, ' ').trim();
            if (/[<>]/.test(text)) throw new Error(`${book.id} ${c + 1}:${v + 1} : balise inattendue`);
            return text;
        });
    });
    return { v: 1, id: book.id, edition: title, license: 'Public Domain', source: `Sefaria : ${title} (domaine public)`, chapters };
}

async function build() {
    const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : BOOKS.map((b) => b.id);
    for (const book of BOOKS.filter((b) => only.includes(b.id))) {
        const out = await buildBook(book);
        const verses = out.chapters.reduce((n, c) => n + c.length, 0);
        const empty = out.chapters.flat().filter((s) => !s).length;
        fs.writeFileSync(path.join(OUT_DIR, `onkelos-${book.id}.json`), JSON.stringify(out));
        console.log(`Onkelos sur ${book.id} : ${out.chapters.length} chapitres, ${verses} versets (${empty} vides).`);
    }
}

build().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
