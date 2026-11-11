// Construit data/tanakh/<exégète>-<livre>.json : le commentaire hébreu d'un exégète sur les livres qu'il couvre (la Torah, les Prophètes, les Écrits),
// depuis l'API de Sefaria. Même format que Rachi (voir build_rashi.js). Usage :
//
//   npm run build:commentary                                   génère tous les exégètes, tous les livres qu'ils couvrent
//   npm run build:commentary -- --only ramban,sforno           seulement ces exégètes
//   npm run build:commentary -- --books genesis,exode          seulement ces livres
//
// Un livre en plusieurs parties (Samuel, Rois, les douze petits prophètes, Esdras et Néhémie, Chroniques) : les parties sont mises bout à bout, comme
// les chapitres du livre dans data/tanakh/<livre>.json.
//
// Puis `node scripts/build_tanakh.js --only none` pour que index.json déclare les fichiers produits.
//
// Édition : la version hébraïque principale de Sefaria pour chaque exégète. Sa licence est vérifiée à chaque livre : seules
// « Public Domain » et « CC0 » sont admises, sinon la génération s'arrête (une version sous une autre licence ne doit pas entrer
// dans le dépôt sans décision). L'édition et la licence relevées sont gardées dans le fichier. Les fichiers produits sont COMMITÉS.
//
// Format : chapters[chapitre][verset] = liste de commentaires (zéro, un ou plusieurs par verset). Le texte n'a que trois balises :
// <b>…</b> (le mot commenté), <i>…</i> (citation) et <small>…</small>, que l'application transforme en éléments sans jamais passer
// par innerHTML. Les <br> de Sefaria deviennent des espaces, et les balises vides disparaissent (dont les repères de notes d'Ibn Ezra, `<i data-commentator=…></i>`) ; les notes de l'éditeur (Radak sur les Psaumes) sont écartées. Sefaria coupe les versets (et parfois les chapitres) vides en fin de
// texte : on les complète pour que chaque chapitre ait autant de versets que le texte du livre (data/tanakh/<livre>.json).
// Un commentaire qui porte sur plusieurs versets est rattaché par Sefaria au premier.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'tanakh');
const LICENSES = ['Public Domain', 'CC0'];

// id : préfixe des fichiers (identique à celui du registre de js/app/tanakh.js) ; ref(titre) : le titre chez Sefaria d'une partie de livre ;
// `books` : les livres couverts (par défaut, les cinq de la Torah) ; `version` : { titre de partie ou livre : version } quand la version principale
// de Sefaria n'est pas libre pour cet endroit et qu'une autre l'est (Rashbam sur la Genèse : la principale est CC-BY-SA, « daat » est du domaine
// public ; Rachi sur Josué : la principale est Metsudah, CC-BY, « On Your Way » est du domaine public).
// Ce qui n'est pas repris, faute de licence libre chez Sefaria : Radak sur les Prophètes (« Radak on Nach », licence inconnue) et sur les Chroniques
// (CC-BY-NC), Abarbanel sur les Prophètes (Tel Aviv 1960, licence inconnue), Malbim sur Isaïe (licence inconnue), le Baal HaTurim complet (Wikisource, CC-BY-SA, Genèse 1 seulement).
const TORAH = ['genesis', 'exode', 'levitique', 'nombres', 'deuteronome'];
const COMMENTATORS = [
    // Rachi sur la Torah vient de build_rashi.js (autre édition, avec traduction) ; ici, les Prophètes et les Écrits. Pas les Chroniques : le texte
    // que Sefaria y attribue à Rachi est un pseudo-Rachi.
    { id: 'rashi', ref: (en) => `Rashi on ${en}`, books: ['josue', 'juges', 'samuel', 'rois', 'isaie', 'jeremie', 'ezechiel', 'douze', 'psaumes', 'proverbes', 'job', 'cantique', 'ruth', 'lamentations', 'qohelet', 'esther', 'daniel', 'esdras'],
        version: { Joshua: 'On Your Way', 'I Kings': 'On Your Way -- new', 'II Kings': 'On Your Way -- new', 'Song of Songs': 'On Your Way', Ruth: 'On Your Way', Lamentations: 'On Your Way', Ecclesiastes: 'On Your Way', Esther: 'On Your Way' } },
    { id: 'rashbam', ref: (en) => `Rashbam on ${en}`, version: { genesis: 'daat' } },
    { id: 'ibnezra', ref: (en) => `Ibn Ezra on ${en}`, version: { Haggai: 'Ibn Ezra on Haggai -- Daat', Zechariah: 'Ibn Ezra on Zecharia -- Daat' }, books: TORAH.concat(['isaie', 'douze', 'psaumes', 'proverbes', 'job', 'cantique', 'ruth', 'lamentations', 'qohelet', 'esther', 'daniel', 'esdras']) },
    { id: 'radak', ref: (en) => `Radak on ${en}`, books: ['genesis', 'psaumes'] },
    { id: 'ramban', ref: (en) => `Ramban on ${en}` },
    // Baal HaTurim : chez Sefaria, le texte complet n'existe qu'en version Wikisource (CC-BY-SA) et seulement pour Genèse 1 ; on reprend le « Kitzur Baal HaTurim »
    // (l'abrégé imprimé dans les Houmachim) en édition « On Your Way », domaine public, pour les cinq livres.
    { id: 'baalhaturim', ref: (en) => `Kitzur Ba'al HaTurim on ${en}` },
    { id: 'daatzekenim', ref: (en) => `Daat Zkenim on ${en}` },
    { id: 'abarbanel', ref: (en) => `Abarbanel on Torah, ${en}` },
    { id: 'sforno', ref: (en) => `Sforno on ${en}` },
    { id: 'kliyakar', ref: (en) => `Kli Yakar on ${en}` },
    { id: 'orhachaim', ref: (en) => `Or HaChaim on ${en}` },
    { id: 'netziv', ref: (en) => `Haamek Davar on ${en}` },
    { id: 'malbim', ref: (en) => `Malbim on ${en}`, books: ['josue', 'juges', 'samuel', 'rois', 'jeremie', 'ezechiel', 'douze', 'psaumes', 'proverbes', 'job', 'cantique', 'ruth', 'esther', 'daniel', 'esdras', 'chroniques'] },
];
// Les 24 livres : `refs` : les parties chez Sefaria (comme build_tanakh.js).
const BOOKS = [
    { id: 'genesis', refs: ['Genesis'] }, { id: 'exode', refs: ['Exodus'] }, { id: 'levitique', refs: ['Leviticus'] }, { id: 'nombres', refs: ['Numbers'] }, { id: 'deuteronome', refs: ['Deuteronomy'] },
    { id: 'josue', refs: ['Joshua'] }, { id: 'juges', refs: ['Judges'] }, { id: 'samuel', refs: ['I Samuel', 'II Samuel'] }, { id: 'rois', refs: ['I Kings', 'II Kings'] },
    { id: 'isaie', refs: ['Isaiah'] }, { id: 'jeremie', refs: ['Jeremiah'] }, { id: 'ezechiel', refs: ['Ezekiel'] },
    { id: 'douze', refs: ['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'] },
    { id: 'psaumes', refs: ['Psalms'] }, { id: 'proverbes', refs: ['Proverbs'] }, { id: 'job', refs: ['Job'] }, { id: 'cantique', refs: ['Song of Songs'] }, { id: 'ruth', refs: ['Ruth'] },
    { id: 'lamentations', refs: ['Lamentations'] }, { id: 'qohelet', refs: ['Ecclesiastes'] }, { id: 'esther', refs: ['Esther'] }, { id: 'daniel', refs: ['Daniel'] },
    { id: 'esdras', refs: ['Ezra', 'Nehemiah'] }, { id: 'chroniques', refs: ['I Chronicles', 'II Chronicles'] },
];

async function fetchCommentary(ref, version) {
    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${encodeURIComponent(version ? 'hebrew|' + version : 'hebrew')}&context=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour ${ref}`);
    const data = await res.json();
    const he = (data.versions || []).find((v) => v.language === 'he');
    if (!he) throw new Error(`${ref} : aucune version hébraïque`);
    if (version && he.versionTitle !== version) throw new Error(`${ref} : version inattendue (${he.versionTitle}), attendue : ${version}`);
    if (!LICENSES.includes(he.license)) throw new Error(`${ref} : licence ${he.license}, attendue : ${LICENSES.join(' ou ')}`);
    return { text: he.text, title: he.versionTitle, license: he.license };
}

// Un commentaire nettoyé : <br> en espace, espaces rassemblés ; une balise autre que <b>, <i>, <small> arrête tout.
function clean(s, where) {
    // Les notes de l'éditeur (repère <sup class="footnote-marker"> et note <i class="footnote">) ne sont pas le texte de l'exégète : écartées.
    const out = String(s).replace(/<sup class="footnote-marker">.*?<\/sup>\s*<i class="footnote.*?<\/i>/gi, '').replace(/<sup class="footnote-marker">.*?<\/sup>/gi, '').replace(/<br\s*\/?>/gi, ' ').replace(/<(?:b|i|small)\s*\/>/gi, '').replace(/<(b|i|small)(?:\s[^>]*)?>\s*<\/\1>/gi, '').replace(/\s+/g, ' ').trim()
        .replace(/<([\u0590-\u05ff][^<>]*)>/g, '($1)');   // un mot hébreu entre chevrons (Or HaChaim, Deut. 20:1) n'est pas une balise
    const other = /<(?!\/?(?:b|i|small)>)[^>]*>/.exec(out);
    if (other) throw new Error(`${where} : balise inattendue ${other[0]}`);
    return out;
}

// Part d'hébreu d'un texte : faux si le texte est surtout en lettres latines (une traduction anglaise rangée parmi les versions hébraïques).
function mostlyHebrew(strings) {
    const all = strings.join(' ').replace(/<[^>]*>/g, '');
    const he = (all.match(/[\u05d0-\u05ea]/g) || []).length;
    const latin = (all.match(/[A-Za-z]/g) || []).length;
    return he > 0 && latin < he * 0.2;
}

async function buildBook(commentator, book) {
    const where = `${commentator.id} ${book.id}`;
    const base = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${book.id}.json`), 'utf8'));
    // Les parties du livre, mises bout à bout (chaque partie : chapitres, versets, commentaires).
    const text = [];
    const titles = [];
    let license = null;
    // Chaque partie est ramenée au nombre de chapitres de la sienne dans le livre (Sefaria en coupe parfois les derniers, vides) : sinon les parties
    // suivantes se décaleraient.
    const sizes = book.refs.map((_, k) => (base.parts ? (k + 1 < base.parts.length ? base.parts[k + 1].first : base.chapters.length) - base.parts[k].first : base.chapters.length));
    for (const [k, part] of book.refs.entries()) {
        const ref = commentator.ref(part);
        const version = (commentator.version || {})[part] || (commentator.version || {})[book.id];
        const got = await fetchCommentary(ref, version);
        if (got.text.length > sizes[k]) throw new Error(`${where} ${part} : ${got.text.length} chapitres, ${sizes[k]} dans le texte`);
        text.push(...got.text, ...Array.from({ length: sizes[k] - got.text.length }, () => []));
        if (!titles.includes(got.title)) titles.push(got.title);
        license = license && license !== got.license ? `${license} / ${got.license}` : got.license;
    }
    if (text.length > base.chapters.length) throw new Error(`${where} : ${text.length} chapitres, ${base.chapters.length} dans le texte`);
    let strays = 0;
    const chapters = base.chapters.map((verses, c) => {
        const chapter = text[c] || [];
        const out = verses.map((_, v) => {
            const one = chapter[v] || [];
            return (Array.isArray(one) ? one : [one]).map((x) => clean(x, `${where} ${c + 1}:${v + 1}`)).filter(Boolean);
        });
        // Sefaria laisse parfois des versets vides en trop à la fin d'un chapitre : on les écarte. Un commentaire qui tombe au-delà du dernier
        // verset (Radak sur Psaumes 28 : verset 15 d'un chapitre de 9) est rattaché au dernier verset, et compté : au-delà de quelques-uns, on s'arrête.
        chapter.slice(verses.length).forEach((x, k) => {
            const extra = (Array.isArray(x) ? x : [x]).map((y) => clean(y, `${where} ${c + 1}:${verses.length + k + 1}`)).filter(Boolean);
            if (extra.length) { out[verses.length - 1].push(...extra); strays += extra.length; console.warn(`  ${where} ${c + 1}:${verses.length + k + 1} : hors du texte, rattaché au dernier verset`); }
        });
        return out;
    });
    if (strays > 5) throw new Error(`${where} : ${strays} commentaires hors du texte`);
    if (!mostlyHebrew(chapters.flat(2).slice(0, 400))) throw new Error(`${where} : le texte n'est pas de l'hébreu (version « ${titles.join(' ; ')} »)`);
    return {
        v: 1,
        id: book.id,
        commentator: commentator.id,
        edition: titles.join(' ; '),
        license,
        source: `Sefaria : ${book.refs.map((r) => commentator.ref(r)).join(' ; ')}, version « ${titles.join(' ; ')} » (${license})`,
        chapters,
    };
}

async function build() {
    const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1].split(',') : null);
    const onlyC = arg('--only');
    const onlyB = arg('--books');
    for (const commentator of COMMENTATORS.filter((c) => !onlyC || onlyC.includes(c.id))) {
        for (const book of BOOKS.filter((b) => (!onlyB || onlyB.includes(b.id)) && (commentator.books || TORAH).includes(b.id))) {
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
