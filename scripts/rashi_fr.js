// Outil de la traduction française de Rachi (Torah) : data/tanakh/rashi-fr-<livre>.json, aligné commentaire par commentaire
// sur l'hébreu (data/tanakh/rashi-<livre>.json, voir build_rashi.js). Usage :
//
//   node scripts/rashi_fr.js show <livre> <chapitre>        affiche l'hébreu du chapitre (sans voyelles), « verset.rang<TAB>texte »
//   node scripts/rashi_fr.js put <livre> <chapitre> <fichier>   ajoute la traduction du chapitre (lignes « verset.rang<TAB>texte »)
//   node scripts/rashi_fr.js check <livre> <chapitre>       affiche Metsudah (anglais, via Sefaria) en face, commentaire par commentaire
//   node scripts/rashi_fr.js status [livre]                 chapitres traduits et chapitres restants
//
// Méthode : on traduit depuis l'hébreu, puis on COMPARE avec l'anglais de Metsudah (`check`) et on corrige les écarts (sens omis,
// sujet mal compris, mots en langue romane). Metsudah (CC-BY) ne sert que de contrôle : il n'est ni reproduit ni adapté.
//
// Chaque commentaire français garde les balises de l'hébreu (<b> pour le mot commenté, <small> pour une variante), en même
// nombre et dans le même ordre. Le fichier est écrit à chaque `put` : le travail est donc conservé chapitre par chapitre.
// Quand tous les commentaires du livre sont traduits, `complete` passe à vrai et build_tanakh.js active `rashiFr` dans index.json :
// l'application n'affiche la traduction que d'un livre terminé.
//
// Nature du texte : traduction faite directement depuis l'hébreu de Rachi, sans relecture humaine. Ce statut est indiqué ici et
// dans le champ `source` du fichier de données, non à l'écran (voir README, « Rachi en français »).

const fs = require('node:fs');
const path = require('node:path');

const DIR = path.resolve(__dirname, '..', 'data', 'tanakh');
const BOOKS = ['genesis', 'exode', 'levitique', 'nombres', 'deuteronome'];
const MARKS = /[֑-ׇ]/g;
const KEEP = new Set(['־', '׀', '׃', '׆']);
const SOURCE = "Traduction française de Rachi faite directement depuis l'hébreu (édition Rosenbaum et Silbermann, domaine public), traduction automatique non relue";

const readJson = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
const tagsOf = (s) => (s.match(/<\/?(?:b|small)>/g) || []).join('');
const bare = (s) => s.replace(MARKS, (c) => (KEEP.has(c) ? c : ''));

function load(id) {
    if (!BOOKS.includes(id)) throw new Error('livre inconnu : ' + id);
    const he = readJson(`rashi-${id}.json`);
    const file = `rashi-fr-${id}.json`;
    const fr = fs.existsSync(path.join(DIR, file))
        ? readJson(file)
        : { v: 1, id, complete: false, source: SOURCE, chapters: he.chapters.map(() => null) };
    return { he, fr, file };
}

function remaining(he, fr) {
    return he.chapters.map((c, i) => (fr.chapters[i] ? 0 : c.flat().length)).reduce((a, b) => a + b, 0);
}

function show(id, chapter) {
    const { he } = load(id);
    const c = he.chapters[chapter - 1];
    if (!c) throw new Error('chapitre inconnu');
    c.forEach((comments, v) => comments.forEach((s, k) => console.log(`${v + 1}.${k + 1}\t${bare(s)}`)));
}

function put(id, chapter, input) {
    const { he, fr, file } = load(id);
    const hebrew = he.chapters[chapter - 1];
    if (!hebrew) throw new Error('chapitre inconnu');
    const out = hebrew.map((comments) => comments.map(() => null));
    const lines = fs.readFileSync(input, 'utf8').split('\n').filter((l) => l.trim());
    for (const line of lines) {
        const tab = line.indexOf('\t');
        const m = /^(\d+)\.(\d+)$/.exec(tab < 0 ? '' : line.slice(0, tab));
        if (!m) throw new Error('ligne sans « verset.rang<TAB> » : ' + line.slice(0, 60));
        const v = Number(m[1]) - 1, k = Number(m[2]) - 1;
        if (!hebrew[v] || !hebrew[v][k]) throw new Error(`commentaire ${m[1]}.${m[2]} absent de l'hébreu`);
        if (out[v][k] !== null) throw new Error(`commentaire ${m[1]}.${m[2]} en double`);
        const text = line.slice(tab + 1).trim();
        if (!text) throw new Error(`commentaire ${m[1]}.${m[2]} vide`);
        if (tagsOf(text) !== tagsOf(hebrew[v][k])) {
            throw new Error(`${m[1]}.${m[2]} : balises ${tagsOf(text) || '(aucune)'} au lieu de ${tagsOf(hebrew[v][k]) || '(aucune)'}`);
        }
        if (/<(?!\/?(?:b|small)>)[^>]*>/.test(text)) throw new Error(`${m[1]}.${m[2]} : balise inattendue`);
        out[v][k] = text;
    }
    const missing = [];
    out.forEach((comments, v) => comments.forEach((s, k) => { if (s === null) missing.push(`${v + 1}.${k + 1}`); }));
    if (missing.length) throw new Error(`chapitre ${chapter} incomplet, manquent : ${missing.slice(0, 20).join(' ')}${missing.length > 20 ? ' …' : ''}`);
    fr.chapters[chapter - 1] = out;
    fr.complete = remaining(he, fr) === 0;
    fr.source = SOURCE;
    fs.writeFileSync(path.join(DIR, file), JSON.stringify(fr));
    console.log(`${id} ${chapter} : ${out.flat().length} commentaires. Restent ${remaining(he, fr)} commentaires${fr.complete ? ' : LIVRE COMPLET' : ''}.`);
}

const ENGLISH = 'Rashi Chumash, Metsudah Publications, 2009';
const BOOK_REFS = { genesis: 'Genesis', exode: 'Exodus', levitique: 'Leviticus', nombres: 'Numbers', deuteronome: 'Deuteronomy' };

// Metsudah est aligné sur l'hébreu : mêmes versets, mêmes commentaires (vérifié sur Genèse 1).
async function check(id, chapter) {
    if (!BOOKS.includes(id)) throw new Error('livre inconnu : ' + id);
    const url = `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(`Rashi on ${BOOK_REFS[id]} ${chapter}`)}?version=${encodeURIComponent(`english|${ENGLISH}`)}&context=0&pad=0&wrapLinks=0`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Sefaria : HTTP ' + res.status);
    const v = ((await res.json()).versions || [])[0];
    if (!v || v.versionTitle !== ENGLISH) throw new Error('version anglaise inattendue');
    const { he, fr } = load(id);
    const frCh = fr.chapters[chapter - 1];
    v.text.forEach((comments, vi) => comments.forEach((s, k) => {
        const same = he.chapters[chapter - 1][vi] && he.chapters[chapter - 1][vi][k];
        if (!same) throw new Error(`Metsudah n'est pas aligné sur l'hébreu à ${vi + 1}.${k + 1}`);
        console.log(`${vi + 1}.${k + 1}\tEN ${s.replace(/<[^>]+>/g, '').trim()}`);
        if (frCh) console.log(`\tFR ${frCh[vi][k].replace(/<[^>]+>/g, '')}`);
    }));
}

function status(only) {
    for (const id of only ? [only] : BOOKS) {
        const { he, fr } = load(id);
        const done = he.chapters.map((_, i) => i + 1).filter((n) => fr.chapters[n - 1]);
        const todo = he.chapters.map((_, i) => i + 1).filter((n) => !fr.chapters[n - 1]);
        console.log(`${id} : ${done.length}/${he.chapters.length} chapitres, ${remaining(he, fr)} commentaires restants${fr.complete ? ' (complet)' : ''}${todo.length && todo.length < 12 ? ' ; à faire : ' + todo.join(' ') : ''}`);
    }
}

const [cmd, id, chapter, input] = process.argv.slice(2);
try {
    if (cmd === 'show') show(id, Number(chapter));
    else if (cmd === 'put') put(id, Number(chapter), input);
    else if (cmd === 'status') status(id);
    else if (cmd === 'check') check(id, Number(chapter)).catch((err) => { console.error(err.message); process.exit(1); });
    else throw new Error('usage : show <livre> <chapitre> | check <livre> <chapitre> | put <livre> <chapitre> <fichier> | status [livre]');
} catch (err) {
    console.error(err.message);
    process.exit(1);
}
