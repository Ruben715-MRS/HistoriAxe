// Construit data/torah/torah.json, le texte de la Torah (voyelles et cantillation) au format
// compact lu par js/torahCore.js. Usage :
//
//   npm run build:torah -- --source /chemin/vers/tikkun.io
//
// --source désigne la racine du dépôt tikkun.io (MIT, https://github.com/akivajgordon/tikkun.io),
// ou directement son dossier src/data/pages/torah. Le fichier produit est COMMITÉ : le site est
// servi tel quel, et les tests le lisent depuis le dépôt sans avoir besoin de la source.
//
// Source : le texte de tikkun.io est tiré de l'API Sefaria. Ses conditions d'usage (Sefaria) ne sont
// pas celles du code MIT : à vérifier avant toute diffusion commerciale.
//
// Pourquoi un format compact : les 245 pages source pèsent 3 Mo, dont l'essentiel est une structure
// répétée. Ici, le texte est une seule chaîne ; les versets, petuchot et aliyot sont des tableaux
// d'entiers. Mesuré : 343 Ko compressés en gzip (254 Ko en brotli), contre 559 Ko pour les pages.
//
// Format v1 (champs du fichier) :
//   v   version du format (2 ; 1 = sans débuts de page)
//   n   nombre de blocs (une ligne de texte de la source chacun)
//   t   blocs séparés par \n ; lignes d'un bloc séparées par \v ; segments d'une ligne séparés par \t.
//       Le marqueur de petucha « #(פ) » est retiré du texte (il est dans p).
//   vs  marqueurs de verset, à plat : [décalage de bloc, livre, chapitre, verset, …]
//   p   indices des blocs qui portent une petucha
//   a   aliyot, à plat : [décalage de bloc, standard ou -1, double ou -1, …]
//   pg  premier bloc de chaque page de la source (une page = une page du Tikkoun Korim)
// Les décalages sont relatifs au bloc précédent du même champ, ce qui garde les nombres petits.

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'data', 'torah');
const OUT_FILE = path.join(OUT_DIR, 'torah.json');

const BLOCK_SEP = '\n';
const LINE_SEP = '\u000b';
const SEG_SEP = '\t';
const PETUCHA_TOKEN = '#(פ)';

// Transforme les pages source (tableau de pages, chacune tableau de blocs) en format compact.
function encode(pages) {
    const blocks = [];
    for (const page of pages) for (const block of page) blocks.push(block);

    const texts = [];
    const vs = [];
    const p = [];
    const a = [];
    let lastVerseBlock = 0;
    let lastAliyahBlock = 0;

    blocks.forEach((block, i) => {
        // Les séparateurs ne doivent pas apparaître dans le texte lui-même (ils ne servent qu'à la structure).
        for (const line of block.text) {
            for (const seg of line) {
                if (seg.includes(BLOCK_SEP) || seg.includes(LINE_SEP) || seg.includes(SEG_SEP)) {
                    throw new Error(`caractère de séparation présent dans le texte (bloc ${i})`);
                }
            }
        }
        let joined = block.text.map((line) => line.join(SEG_SEP)).join(LINE_SEP);
        if (block.isPetucha) {
            if (!joined.endsWith(PETUCHA_TOKEN)) throw new Error(`petucha hors fin de bloc (bloc ${i})`);
            joined = joined.slice(0, -PETUCHA_TOKEN.length);
            p.push(i);
        }
        texts.push(joined);

        for (const verse of block.verses) {
            vs.push(i - lastVerseBlock, verse.book, verse.chapter, verse.verse);
            lastVerseBlock = i;
        }
        for (const item of block.aliyot) {
            const keys = Object.keys(item);
            if (keys.some((k) => k !== 'standard' && k !== 'double')) {
                throw new Error(`aliyah inattendue (bloc ${i}) : ${JSON.stringify(item)}`);
            }
            a.push(i - lastAliyahBlock, 'standard' in item ? item.standard : -1, 'double' in item ? item.double : -1);
            lastAliyahBlock = i;
        }
    });

    // Débuts de page : une page de la source = un bloc de départ dans `pg` (la page suivante commence à la fin de celle-ci).
    const pg = [];
    let offset = 0;
    for (const page of pages) { pg.push(offset); offset += page.length; }
    return { v: 2, n: blocks.length, t: texts.join(BLOCK_SEP), vs, p, a, pg };
}

// Trouve le dossier des pages Torah, que --source désigne la racine du dépôt ou le dossier lui-même.
function findPagesDir(source) {
    const candidates = [
        path.join(source, 'src', 'data', 'pages', 'torah'),
        path.join(source, 'pages', 'torah'),
        source,
    ];
    const found = candidates.find((dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => /^\d+\.json$/.test(f)));
    if (!found) throw new Error(`aucune page Torah trouvée sous ${source}`);
    return found;
}

function readPages(source) {
    const dir = findPagesDir(source);
    const files = fs.readdirSync(dir).filter((f) => /^\d+\.json$/.test(f))
        .sort((x, y) => parseInt(x, 10) - parseInt(y, 10));
    return files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
}

// Statistiques de contrôle, à comparer aux décomptes traditionnels (79 976 mots, 304 805 lettres, 5 845 versets, 187 chapitres).
function stats(compact, decoded) {
    // Le marqueur de petucha contient un פ : il n'est pas du texte, on le retire avant de compter.
    const full = decoded.map((block) => block.text.map((line) => line.join('')).join(' ')).join(' ')
        .split(PETUCHA_TOKEN).join('');
    const bare = full.replace(/[֑-ׇ]/g, (c) => (c === '־' || c === '׀' || c === '׃' ? c : ''));
    const words = bare.split(/[\s־׀׃]+/).filter((w) => /[א-ת]/.test(w));
    const letters = bare.match(/[א-ת]/g) || [];
    const verses = new Set();
    decoded.forEach((block) => block.verses.forEach((v) => verses.add(`${v.book}:${v.chapter}:${v.verse}`)));
    const chapters = new Set([...verses].map((k) => k.split(':').slice(0, 2).join(':')));
    return {
        blocks: compact.n,
        verses: verses.size,
        chapters: chapters.size,
        words: words.length,
        letters: letters.length,
        petuchot: compact.p.length,
        aliyot: compact.a.length / 3,
    };
}

function main(argv) {
    const idx = argv.indexOf('--source');
    if (idx === -1 || !argv[idx + 1]) {
        console.error('Usage : npm run build:torah -- --source /chemin/vers/tikkun.io');
        process.exit(1);
    }
    const source = path.resolve(argv[idx + 1]);
    const pages = readPages(source);
    const compact = encode(pages);

    // Aller-retour : le décodeur du site doit reproduire la source exactement, sinon on n'écrit rien.
    const { decode } = require('../js/torahCore.js');
    const decoded = decode(JSON.parse(JSON.stringify(compact)));
    const flat = pages.flat();
    if (JSON.stringify(decoded) !== JSON.stringify(flat)) {
        throw new Error('aller-retour non identique à la source : fichier non écrit');
    }

    const text = JSON.stringify(compact);
    const bytes = Buffer.byteLength(text);
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(OUT_FILE, text);

    const s = stats(compact, decoded);
    const gz = zlib.gzipSync(Buffer.from(text), { level: 9 }).length;
    console.log(`Écrit ${path.relative(ROOT, OUT_FILE)} : ${(bytes / 1024).toFixed(0)} Ko brut, ${(gz / 1024).toFixed(0)} Ko en gzip.`);
    console.log(`Blocs ${s.blocks} · versets ${s.verses} · chapitres ${s.chapters} · mots ${s.words} · lettres ${s.letters} · petuchot ${s.petuchot} · aliyot ${s.aliyot}`);
    console.log('Rappel : sw.js sert /data/ d\'abord depuis le cache. Si le contenu change, incrémentez DATA_CACHE.');
}

module.exports = { encode, readPages, stats, OUT_FILE };

if (require.main === module) main(process.argv.slice(2));
