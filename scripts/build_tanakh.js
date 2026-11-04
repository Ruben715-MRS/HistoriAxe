// Construit data/tanakh/<livre>.json et data/tanakh/index.json : le texte hébreu de livres de la Bible (voyelles et accents),
// depuis l'API de Sefaria. Usage : npm run build:tanakh
//
// Édition : « Tanach with Ta'amei Hamikra » (tanach.us), domaine public, telle que Sefaria la distribue. Les fichiers
// produits sont COMMITÉS : l'application les lit sans réseau vers Sefaria.
//
// Vérifications à chaque génération : le nombre de chapitres et de versets de chaque livre doit correspondre au décompte
// attendu (ci-dessous). Un écart arrête la génération.
//
// Pour ajouter un livre : une entrée dans BOOKS, avec son nombre de versets par chapitre.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'tanakh');
const EDITION = "Tanach with Ta'amei Hamikra";

const BOOKS = [
    { id: 'ruth', ref: 'Ruth', he: 'רות', fr: 'Ruth', verses: [22, 23, 18, 22] },
];

async function fetchBook(book) {
    const version = encodeURIComponent(`hebrew|${EDITION}`);
    const url = `https://www.sefaria.org/api/v3/texts/${book.ref}.1-${book.verses.length}?version=${version}&context=0&commentary=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour ${book.ref}`);
    const data = await res.json();
    const version0 = (data.versions || []).find((v) => v.language === 'he');
    if (!version0 || version0.versionTitle !== EDITION) {
        throw new Error(`${book.ref} : édition hébraïque inattendue (${version0 && version0.versionTitle})`);
    }
    return { license: version0.license, text: version0.text };
}

async function build() {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const index = [];
    for (const book of BOOKS) {
        const { license, text } = await fetchBook(book);
        const counts = text.map((chapter) => chapter.length);
        if (JSON.stringify(counts) !== JSON.stringify(book.verses)) {
            throw new Error(`${book.ref} : versets par chapitre ${JSON.stringify(counts)}, attendu ${JSON.stringify(book.verses)}`);
        }
        // Ketiv et qere : « mot écrit [lecture] » devient « mot écrit#[lecture] », la convention de tikkun.io (voir js/torahCore.js).
        const normalised = text.map((chapter) => chapter.map((verse) => verse.replace(/(\S+) \[([^\]]*)\]/g, '$1#[$2]')));
        const out = {
            v: 1,
            id: book.id,
            he: book.he,
            fr: book.fr,
            edition: EDITION,
            license,
            source: 'Sefaria (texte de tanach.us, domaine public)',
            chapters: normalised, // chapitres > versets (texte hébreu avec voyelles et accents)
        };
        fs.writeFileSync(path.join(OUT_DIR, `${book.id}.json`), JSON.stringify(out));
        index.push({ id: book.id, he: book.he, fr: book.fr, chapters: book.verses.length, verses: book.verses.reduce((a, b) => a + b, 0) });
        console.log(`${book.ref} : ${book.verses.length} chapitres, ${index[index.length - 1].verses} versets.`);
    }
    fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify({ v: 1, edition: EDITION, books: index }));
}

build().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
