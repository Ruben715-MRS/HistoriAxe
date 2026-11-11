// Construit data/tanakh/<exégète>-<livre>.json : le commentaire hébreu d'un exégète sur les cinq livres de la Torah, depuis l'API de
// Sefaria. Même format que Rachi (voir build_rashi.js). Usage :
//
//   npm run build:commentary                                   génère tous les exégètes, tous les livres
//   npm run build:commentary -- --only ramban,sforno           seulement ces exégètes
//   npm run build:commentary -- --books genesis,exode          seulement ces livres
//
// Puis `node scripts/build_tanakh.js --only none` pour que index.json déclare les fichiers produits.
//
// Édition : la version hébraïque principale de Sefaria pour chaque exégète. Sa licence est vérifiée à chaque livre : seules
// « Public Domain » et « CC0 » sont admises, sinon la génération s'arrête (une version sous une autre licence ne doit pas entrer
// dans le dépôt sans décision). L'édition et la licence relevées sont gardées dans le fichier. Les fichiers produits sont COMMITÉS.
//
// Format : chapters[chapitre][verset] = liste de commentaires (zéro, un ou plusieurs par verset). Le texte n'a que trois balises :
// <b>…</b> (le mot commenté), <i>…</i> (citation) et <small>…</small>, que l'application transforme en éléments sans jamais passer
// par innerHTML. Les <br> de Sefaria deviennent des espaces, et les balises vides disparaissent (dont les repères de notes d'Ibn Ezra, `<i data-commentator=…></i>`). Sefaria coupe les versets (et parfois les chapitres) vides en fin de
// texte : on les complète pour que chaque chapitre ait autant de versets que le texte du livre (data/tanakh/<livre>.json).
// Un commentaire qui porte sur plusieurs versets est rattaché par Sefaria au premier.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'tanakh');
const LICENSES = ['Public Domain', 'CC0'];

// id : préfixe des fichiers (identique à celui du registre de js/app/tanakh.js) ; ref(livre) : le titre chez Sefaria.
const COMMENTATORS = [
    { id: 'ramban', ref: (en) => `Ramban on ${en}` },
    { id: 'ibnezra', ref: (en) => `Ibn Ezra on ${en}` },
    { id: 'sforno', ref: (en) => `Sforno on ${en}` },
];
const BOOKS = [
    { id: 'genesis', en: 'Genesis' },
    { id: 'exode', en: 'Exodus' },
    { id: 'levitique', en: 'Leviticus' },
    { id: 'nombres', en: 'Numbers' },
    { id: 'deuteronome', en: 'Deuteronomy' },
];

async function fetchCommentary(ref) {
    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=hebrew&context=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour ${ref}`);
    const data = await res.json();
    const he = (data.versions || []).find((v) => v.language === 'he');
    if (!he) throw new Error(`${ref} : aucune version hébraïque`);
    if (!LICENSES.includes(he.license)) throw new Error(`${ref} : licence ${he.license}, attendue : ${LICENSES.join(' ou ')}`);
    return { text: he.text, title: he.versionTitle, license: he.license };
}

// Un commentaire nettoyé : <br> en espace, espaces rassemblés ; une balise autre que <b>, <i>, <small> arrête tout.
function clean(s, where) {
    const out = String(s).replace(/<br\s*\/?>/gi, ' ').replace(/<(?:b|i|small)\s*\/>/gi, '').replace(/<(b|i|small)(?:\s[^>]*)?>\s*<\/\1>/gi, '').replace(/\s+/g, ' ').trim();
    const other = /<(?!\/?(?:b|i|small)>)[^>]*>/.exec(out);
    if (other) throw new Error(`${where} : balise inattendue ${other[0]}`);
    return out;
}

async function buildBook(commentator, book) {
    const where = `${commentator.id} ${book.id}`;
    const base = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${book.id}.json`), 'utf8'));
    const { text, title, license } = await fetchCommentary(commentator.ref(book.en));
    if (text.length > base.chapters.length) throw new Error(`${where} : ${text.length} chapitres, ${base.chapters.length} dans le texte`);
    const chapters = base.chapters.map((verses, c) => {
        const chapter = text[c] || [];
        if (chapter.length > verses.length) throw new Error(`${where} ${c + 1} : plus de versets que le texte`);
        return verses.map((_, v) => {
            const one = chapter[v] || [];
            return (Array.isArray(one) ? one : [one]).map((s) => clean(s, `${where} ${c + 1}:${v + 1}`)).filter(Boolean);
        });
    });
    return {
        v: 1,
        id: book.id,
        commentator: commentator.id,
        edition: title,
        license,
        source: `Sefaria : ${commentator.ref(book.en)}, version « ${title} » (${license})`,
        chapters,
    };
}

async function build() {
    const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1].split(',') : null);
    const onlyC = arg('--only');
    const onlyB = arg('--books');
    for (const commentator of COMMENTATORS.filter((c) => !onlyC || onlyC.includes(c.id))) {
        for (const book of BOOKS.filter((b) => !onlyB || onlyB.includes(b.id))) {
            const out = await buildBook(commentator, book);
            const comments = out.chapters.flat(2).length;
            if (!comments) throw new Error(`${commentator.id} ${book.id} : aucun commentaire`);
            fs.writeFileSync(path.join(OUT_DIR, `${commentator.id}-${book.id}.json`), JSON.stringify(out));
            console.log(`${commentator.id} sur ${book.id} : ${out.chapters.length} chapitres, ${comments} commentaires (${out.edition}, ${out.license}).`);
        }
    }
}

build().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
