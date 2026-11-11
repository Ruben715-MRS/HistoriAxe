// Construit data/tanakh/<livre>.json et data/tanakh/index.json : le texte hébreu des 24 livres du Tanakh (voyelles et accents),
// depuis l'API de Sefaria. Usage :
//
//   npm run build:tanakh                    génère les livres listés dans BUILT (ici : Ruth)
//   npm run build:tanakh -- --only ruth,esther   génère seulement ces livres
//
// Édition : « Tanach with Ta'amei Hamikra » (tanach.us), domaine public. Chaque partie est vérifiée : son édition et sa
// licence doivent être celles-là, sinon la génération s'arrête. Les fichiers produits sont COMMITÉS : l'application les lit
// sans réseau vers Sefaria.
//
// Les livres en plusieurs parties (Samuel, Rois, les douze petits prophètes, Esdras-Néhémie, Chroniques) sont concaténés :
// `parts` indique, pour chaque partie, le premier chapitre (index) qui lui appartient.
//
// index.json liste les 24 livres, rangés selon la tradition (Torah, Nevi'im, Ketouvim), avec `available` : vrai si le texte est généré.

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'tanakh');
// Les exégètes (Torah, Prophètes, Écrits) : l'ordre des bits de counts-<livre>.json (on n'ajoute qu'à la fin, l'ordre d'affichage est celui du registre de js/app/tanakh.js) et les clés d'index.json.
// Un fichier data/tanakh/<exégète>-<livre>.json par livre couvert (build_rashi.js, build_commentary.js).
const COMMENTATORS = ['rashi', 'ibnezra', 'ramban', 'sforno', 'rashbam', 'radak', 'daatzekenim', 'abarbanel', 'kliyakar', 'orhachaim', 'netziv', 'malbim', 'baalhaturim'];
const EDITION = "Tanach with Ta'amei Hamikra";
// Traduction française : Bible du Rabbinat 1899 (domaine public), récupérée verset par verset, comme l'hébreu.
const FR_EDITION = 'Bible du Rabbinat 1899 [fr]';
const BUILT = ['ruth']; // livres générés par défaut

// Les 24 livres. `refs` : les parties dans l'API de Sefaria ; `names` : nom hébreu et français de chaque partie.
const BOOKS = [
    // Torah (les cinq livres sont dans le rouleau, data/torah/torah.json)
    { id: 'genesis', group: 'torah', he: 'בראשית', fr: 'Genèse', refs: ['Genesis'] },
    { id: 'exode', group: 'torah', he: 'שמות', fr: 'Exode', refs: ['Exodus'] },
    { id: 'levitique', group: 'torah', he: 'ויקרא', fr: 'Lévitique', refs: ['Leviticus'] },
    { id: 'nombres', group: 'torah', he: 'במדבר', fr: 'Nombres', refs: ['Numbers'] },
    { id: 'deuteronome', group: 'torah', he: 'דברים', fr: 'Deutéronome', refs: ['Deuteronomy'] },
    // Nevi'im
    { id: 'josue', group: 'nevi', he: 'יהושע', fr: 'Josué', refs: ['Joshua'] },
    { id: 'juges', group: 'nevi', he: 'שופטים', fr: 'Juges', refs: ['Judges'] },
    { id: 'samuel', group: 'nevi', he: 'שמואל', fr: 'Samuel', refs: ['I Samuel', 'II Samuel'], names: [['שמואל א', 'I Samuel'], ['שמואל ב', 'II Samuel']] },
    { id: 'rois', group: 'nevi', he: 'מלכים', fr: 'Rois', refs: ['I Kings', 'II Kings'], names: [['מלכים א', 'I Rois'], ['מלכים ב', 'II Rois']] },
    { id: 'isaie', group: 'nevi', he: 'ישעיהו', fr: 'Isaïe', refs: ['Isaiah'] },
    { id: 'jeremie', group: 'nevi', he: 'ירמיהו', fr: 'Jérémie', refs: ['Jeremiah'] },
    { id: 'ezechiel', group: 'nevi', he: 'יחזקאל', fr: 'Ézéchiel', refs: ['Ezekiel'] },
    {
        id: 'douze', group: 'nevi', he: 'תרי עשר', fr: 'Les douze petits prophètes',
        refs: ['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'],
        names: [['הושע', 'Osée'], ['יואל', 'Joël'], ['עמוס', 'Amos'], ['עובדיה', 'Abdias'], ['יונה', 'Jonas'], ['מיכה', 'Michée'], ['נחום', 'Nahum'], ['חבקוק', 'Habacuc'], ['צפניה', 'Sophonie'], ['חגי', 'Aggée'], ['זכריה', 'Zacharie'], ['מלאכי', 'Malachie']],
    },
    // Ketouvim
    { id: 'psaumes', group: 'ketouvim', he: 'תהלים', fr: 'Psaumes', refs: ['Psalms'] },
    { id: 'proverbes', group: 'ketouvim', he: 'משלי', fr: 'Proverbes', refs: ['Proverbs'] },
    { id: 'job', group: 'ketouvim', he: 'איוב', fr: 'Job', refs: ['Job'] },
    { id: 'cantique', group: 'ketouvim', he: 'שיר השירים', fr: 'Cantique des cantiques', refs: ['Song of Songs'] },
    { id: 'ruth', group: 'ketouvim', he: 'רות', fr: 'Ruth', refs: ['Ruth'], expect: [[22, 23, 18, 22]] },
    { id: 'lamentations', group: 'ketouvim', he: 'איכה', fr: 'Lamentations', refs: ['Lamentations'] },
    { id: 'qohelet', group: 'ketouvim', he: 'קהלת', fr: 'Qohélet', refs: ['Ecclesiastes'] },
    { id: 'esther', group: 'ketouvim', he: 'אסתר', fr: 'Esther', refs: ['Esther'] },
    { id: 'daniel', group: 'ketouvim', he: 'דניאל', fr: 'Daniel', refs: ['Daniel'] },
    { id: 'esdras', group: 'ketouvim', he: 'עזרא ונחמיה', fr: 'Esdras et Néhémie', refs: ['Ezra', 'Nehemiah'], names: [['עזרא', 'Esdras'], ['נחמיה', 'Néhémie']] },
    { id: 'chroniques', group: 'ketouvim', he: 'דברי הימים', fr: 'Chroniques', refs: ['I Chronicles', 'II Chronicles'], names: [['דברי הימים א', 'I Chroniques'], ['דברי הימים ב', 'II Chroniques']] },
];

function isRashiFrComplete(id) {
    const file = path.join(OUT_DIR, `rashi-fr-${id}.json`);
    return fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8')).complete === true;
}

async function fetchPart(ref) {
    const version = encodeURIComponent(`hebrew|${EDITION}`);
    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${version}&context=0&commentary=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour ${ref}`);
    const data = await res.json();
    const he = (data.versions || []).find((v) => v.language === 'he');
    if (!he || he.versionTitle !== EDITION) {
        throw new Error(`${ref} : édition hébraïque inattendue (${he && he.versionTitle})`);
    }
    if (he.license !== 'Public Domain') {
        throw new Error(`${ref} : licence ${he.license}, attendue : Public Domain`);
    }
    return { license: he.license, text: he.text };
}

// Traduction française d'une partie : même nombre de chapitres et de versets que l'hébreu, licence domaine public.
async function fetchFrench(ref) {
    const url = `https://www.sefaria.org/api/texts/${encodeURIComponent(ref)}?context=0&commentary=0&pad=0&wrapLinks=0&ven=${encodeURIComponent(FR_EDITION)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Sefaria : HTTP ${res.status} pour la traduction de ${ref}`);
    const data = await res.json();
    if (data.versionTitle !== FR_EDITION) throw new Error(`${ref} : traduction inattendue (${data.versionTitle})`);
    if (data.license !== 'Public Domain') throw new Error(`${ref} : licence de la traduction ${data.license}, attendue : Public Domain`);
    // Les balises HTML éventuelles sont retirées : le texte doit être du simple texte.
    return data.text.map((chapter) => chapter.map((v) => v.replace(/<[^>]+>/g, '').trim()));
}

// Ketiv et qere : « mot écrit [lecture] » devient « mot écrit#[lecture] », la convention de tikkun.io (voir js/torahCore.js).
const normaliseKetivQere = (verse) => verse.replace(/(\S+) \[([^\]]*)\]/g, '$1#[$2]');

async function buildBook(book) {
    const chapters = [];
    const french = [];
    const parts = [];
    for (let i = 0; i < book.refs.length; i++) {
        const { text } = await fetchPart(book.refs[i]);
        const frText = await fetchFrench(book.refs[i]);
        if (JSON.stringify(frText.map((c) => c.length)) !== JSON.stringify(text.map((c) => c.length))) {
            throw new Error(`${book.refs[i]} : la traduction n'a pas les mêmes versets que l'hébreu`);
        }
        const first = chapters.length;
        const names = book.names && book.names[i];
        parts.push({ he: names ? names[0] : book.he, fr: names ? names[1] : book.fr, first });
        text.forEach((chapter) => chapters.push(chapter.map(normaliseKetivQere)));
        frText.forEach((chapter) => french.push(chapter));
    }
    if (book.expect) {
        const counts = chapters.map((c) => c.length);
        if (JSON.stringify(counts) !== JSON.stringify(book.expect[0])) {
            throw new Error(`${book.id} : versets par chapitre ${JSON.stringify(counts)}, attendu ${JSON.stringify(book.expect[0])}`);
        }
    }
    return {
        v: 1,
        id: book.id,
        group: book.group,
        he: book.he,
        fr: book.fr,
        edition: EDITION,
        license: 'Public Domain',
        source: 'Sefaria : texte hébreu de tanach.us, traduction Bible du Rabbinat 1899 (domaine public)',
        french_edition: FR_EDITION,
        parts: parts.length > 1 ? parts : undefined,
        chapters,
        french,
    };
}

async function build() {
    const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : BUILT;
    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const book of BOOKS.filter((b) => only.includes(b.id))) {
        const out = await buildBook(book);
        const verses = out.chapters.reduce((n, c) => n + c.length, 0);
        fs.writeFileSync(path.join(OUT_DIR, `${book.id}.json`), JSON.stringify(out));
        console.log(`${book.fr} : ${out.chapters.length} chapitres, ${verses} versets.`);
    }
    // Index des 24 livres : `available` vrai si le fichier du livre existe.
    const index = BOOKS.map((b) => ({
        id: b.id,
        group: b.group,
        he: b.he,
        fr: b.fr,
        available: fs.existsSync(path.join(OUT_DIR, `${b.id}.json`)),
        // Torah : rashiFr, la traduction française de Rachi, seulement une fois le livre terminé (rashi_fr.js)
        ...(b.group === 'torah' ? { rashiFr: isRashiFrComplete(b.id) } : {}),
        // Une clé par exégète, vraie si son fichier existe pour ce livre (Rachi sur la Torah : build_rashi.js ; les autres : build_commentary.js)
        ...Object.fromEntries(COMMENTATORS.map((c) => [c, fs.existsSync(path.join(OUT_DIR, `${c}-${b.id}.json`))])),
        // Torah : le Targoum Onkelos, pour le mode « Chné Mikra » (build_onkelos.js)
        ...(b.group === 'torah' ? { onkelos: fs.existsSync(path.join(OUT_DIR, `onkelos-${b.id}.json`)) } : {}),
    }));
    // Torah : counts-<livre>.json, pour les pastilles « nombre de commentateurs » (js/app/tanakh.js) : un masque par verset, dont chaque bit
    // (dans l'ordre de `order`) dit si cet exégète a au moins un commentaire sur le verset. Léger : l'écran n'a pas à charger les commentaires.
    const ORDER = COMMENTATORS;
    for (const b of BOOKS) {
        const file = (c) => path.join(OUT_DIR, `${c}-${b.id}.json`);
        if (!COMMENTATORS.some((c) => fs.existsSync(file(c)))) continue;
        // Un exégète sans fichier pour ce livre compte pour rien : son bit reste à 0.
        const base = JSON.parse(fs.readFileSync(path.join(OUT_DIR, `${b.id}.json`), 'utf8')).chapters;
        const data = COMMENTATORS.map((c) => (fs.existsSync(file(c)) ? JSON.parse(fs.readFileSync(file(c), 'utf8')).chapters : null));
        const chapters = base.map((ch, c) => ch.map((_, v) => data.reduce((mask, d, k) => mask | (d && (d[c][v] || []).length ? 1 << k : 0), 0)));
        fs.writeFileSync(path.join(OUT_DIR, `counts-${b.id}.json`), JSON.stringify({ v: 1, order: COMMENTATORS, chapters }));
    }
    fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify({ v: 1, edition: EDITION, books: index }));
    console.log(`index : ${index.length} livres, ${index.filter((b) => b.available).length} disponibles.`);
}

build().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
