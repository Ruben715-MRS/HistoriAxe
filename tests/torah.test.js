// Texte de la Torah : builder (scripts/build_torah.js), décodage et chargement (js/torahCore.js),
// et le fichier commité data/torah/torah.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const T = require('../js/torahCore.js');
const B = require('../scripts/build_torah.js');

const FILE = path.join(__dirname, '..', 'data', 'torah', 'torah.json');
const compact = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const blocks = T.decode(compact);

// ---------------------------------------------------------------------------
// Fichier commité
// ---------------------------------------------------------------------------

test('data/torah/torah.json : 187 chapitres, 5 846 versets, 288 petuchot, 429 aliyot', () => {
    const s = B.stats(compact, blocks);
    assert.equal(s.blocks, 10292);
    assert.equal(s.chapters, 187);
    assert.equal(s.verses, 5846); // décompte traditionnel : 5 845 (un verset de plus dans cette édition)
    assert.equal(s.petuchot, 288);
    assert.equal(s.aliyot, 429);
});

test('décomptes : 79 980 mots (maqaf séparé, traditionnel 79 976), 304 955 lettres (traditionnel 304 805)', () => {
    const s = B.stats(compact, blocks);
    assert.equal(s.words, 79980);
    assert.equal(s.letters, 304955);
});

test('aucun marqueur de la source ne subsiste à l\'affichage, dans aucun mode', () => {
    for (const reading of T.READINGS) {
        for (const vowels of T.MODES) {
            for (const block of blocks) {
                const text = T.blockLines(block, { vowels, reading }).join('\n');
                assert.doesNotMatch(text, /[#\[\]()]/, `marque restante (${vowels}, ${reading}) : ${text.slice(0, 80)}`);
            }
        }
    }
});

test('chaque petucha est signalée par son drapeau, et son marqueur n\'apparaît pas dans le texte affiché', () => {
    const petuchot = blocks.filter((b) => b.isPetucha);
    assert.equal(petuchot.length, 288);
    for (const b of petuchot) {
        assert.ok(b.text[b.text.length - 1].slice(-1)[0].endsWith(T.PETUCHA_TOKEN), 'le décodage garde le marqueur de la source');
        assert.equal(T.blockLines(b, { vowels: 'full' }).join('').includes(T.PETUCHA_TOKEN), false);
    }
});

test('le ketiv et le qere : 33 cas, et la lecture change le texte', () => {
    const withKQ = blocks.filter((b) => b.text.some((line) => line.some((seg) => seg.includes('#['))));
    assert.equal(withKQ.length, 33);
    const b = blocks.find((x) => x.text.some((line) => line.some((seg) => seg.includes('קצוותו#['))));
    const qere = T.blockLines(b, { reading: 'qere' }).join('');
    const ketiv = T.blockLines(b, { reading: 'ketiv' }).join('');
    assert.notEqual(qere, ketiv);
    assert.match(qere, /קְצוֹתָֽיו/);
    assert.match(ketiv, /קצוותו/);
});

// ---------------------------------------------------------------------------
// Index des chapitres (écran)
// ---------------------------------------------------------------------------

test('chapterIndex : 187 chapitres, 50/40/27/36/34 par livre, sans trou ni chevauchement', () => {
    const idx = T.chapterIndex(blocks);
    assert.equal(idx.length, 187);
    const per = {};
    idx.forEach((c) => { per[c.book] = (per[c.book] || 0) + 1; });
    assert.deepEqual(per, { 1: 50, 2: 40, 3: 27, 4: 36, 5: 34 });
    assert.equal(idx[0].start, 0);
    assert.equal(idx[idx.length - 1].end, blocks.length);
    for (let k = 0; k + 1 < idx.length; k++) {
        assert.equal(idx[k].end, idx[k + 1].start, `trou après ${idx[k].book}:${idx[k].chapter}`);
        assert.ok(idx[k].end > idx[k].start, `chapitre vide ${idx[k].book}:${idx[k].chapter}`);
    }
});

test('chapterIndex : les versets de chaque chapitre tombent dans son intervalle de blocs', () => {
    const idx = T.chapterIndex(blocks);
    const span = new Map(idx.map((c) => [c.book + ':' + c.chapter, c]));
    blocks.forEach((b, i) => {
        b.verses.forEach((v) => {
            const c = span.get(v.book + ':' + v.chapter);
            assert.ok(i >= c.start && i < c.end, `verset ${v.book}:${v.chapter}:${v.verse} hors de son chapitre`);
        });
    });
});

test('chapterIndex : le total des versets reste 5 846 à travers les chapitres', () => {
    const idx = T.chapterIndex(blocks);
    const total = idx.reduce((sum, c) => sum + blocks.slice(c.start, c.end).reduce((n, b) => n + b.verses.length, 0), 0);
    assert.equal(total, 5846);
});

// ---------------------------------------------------------------------------
// Modes d'affichage
// ---------------------------------------------------------------------------

test('stripMarks : full ne change rien ; vowels retire la cantillation et garde les voyelles', () => {
    const s = 'בְּרֵאשִׁ֖ית';
    assert.equal(T.stripMarks(s, 'full'), s);
    const v = T.stripMarks(s, 'vowels');
    assert.equal(v, 'בְּרֵאשִׁית'); // le ta'am U+0596 est parti, le reste de la voyelle est là
    assert.doesNotMatch(v, /[֑-֯]/);
});

test('stripMarks consonants : seules les lettres et la ponctuation gardée restent', () => {
    const out = T.stripMarks('בְּרֵאשִׁ֖ית בָּרָ֣א׃ וַיִּ֩צֶר־הָ֨אָדָ֜ם', 'consonants');
    assert.equal(out, 'בראשית ברא׃ ויצר־האדם');
    assert.doesNotMatch(out, /[֑-ֽֿ-ׇׂׅׄ]/); // ni te'amim ni nikud
});

test('mode inconnu : erreur explicite', () => {
    assert.throws(() => T.stripMarks('א', 'latin'), /mode inconnu/);
    assert.throws(() => T.segmentText('א', { reading: 'autre' }), /lecture inconnue/);
});

// ---------------------------------------------------------------------------
// Builder : aller-retour sur un jeu synthétique
// ---------------------------------------------------------------------------

const PAGES = [
    [
        {
            text: [['בְּרֵאשִׁ֖ית בָּרָ֣א׃'], ['וְהָאָ֗רֶץ הָיְתָ֥ה׃']],
            verses: [{ book: 1, chapter: 1, verse: 1 }, { book: 1, chapter: 1, verse: 2 }],
            aliyot: [{ standard: 1 }],
            isPetucha: false,
        },
        {
            text: [['אֶחָֽד׃#(פ)']],
            verses: [],
            aliyot: [{ standard: 3, double: 2 }],
            isPetucha: true,
        },
    ],
    [
        {
            text: [['הוצא#[הַיְצֵ֣א] אִתָּ֑ךְ']],
            verses: [{ book: 2, chapter: 3, verse: 4 }],
            aliyot: [{ double: 5 }],
            isPetucha: false,
        },
    ],
];

test('encode puis decode rendent les pages source à l\'identique', () => {
    const c = B.encode(PAGES);
    assert.equal(c.n, 3);
    assert.equal(JSON.stringify(T.decode(JSON.parse(JSON.stringify(c)))), JSON.stringify(PAGES.flat()));
});

test('encode refuse une petucha sans marqueur en fin de bloc', () => {
    const bad = [[{ text: [['טקסט']], verses: [], aliyot: [], isPetucha: true }]];
    assert.throws(() => B.encode(bad), /petucha hors fin de bloc/);
});

test('encode refuse une aliyah avec une clé inconnue', () => {
    const bad = [[{ text: [['טקסט']], verses: [], aliyot: [{ maftir: 1 }], isPetucha: false }]];
    assert.throws(() => B.encode(bad), /aliyah inattendue/);
});

test('encode refuse un séparateur dans le texte', () => {
    const bad = [[{ text: [['א\tב']], verses: [], aliyot: [], isPetucha: false }]];
    assert.throws(() => B.encode(bad), /caractère de séparation/);
});

test('decode refuse une version inconnue et un nombre de blocs incohérent', () => {
    assert.throws(() => T.decode({ v: 3 }), /version/);
    assert.throws(() => T.decode(Object.assign({}, B.encode(PAGES), { n: 99 })), /nombre de blocs/);
});

test('blockLines : lignes d\'un bloc, sans marqueur de petucha', () => {
    const lines = T.blockLines(T.decode(B.encode(PAGES))[1], { vowels: 'consonants' });
    assert.deepEqual(lines, ['אחד׃']);
});

// ---------------------------------------------------------------------------
// Chargeur
// ---------------------------------------------------------------------------

function diskFetch(counter) {
    return async (url) => {
        counter.n++;
        assert.equal(url, T.DEFAULT_URL);
        const text = fs.readFileSync(FILE, 'utf8');
        return { ok: true, status: 200, json: async () => JSON.parse(text) };
    };
}

test('load : télécharge une seule fois, et renvoie les blocs décodés', async () => {
    const counter = { n: 0 };
    const load = T.createLoader(diskFetch(counter));
    const [a, b] = await Promise.all([load(), load()]);
    assert.equal(counter.n, 1);
    assert.equal(a, b);
    assert.equal(a.length, 10292);
});

test('load : une erreur HTTP rejette, et un nouvel appel retente le téléchargement', async () => {
    let calls = 0;
    const load = T.createLoader(async () => { calls++; return { ok: false, status: 404 }; });
    await assert.rejects(load(), /HTTP 404/);
    await assert.rejects(load(), /HTTP 404/);
    assert.equal(calls, 2);
});

test('load : hors ligne (fetch rejette), l\'erreur remonte et un nouvel essai est possible', async () => {
    let online = false;
    const counter = { n: 0 };
    const load = T.createLoader(async (url) => {
        if (!online) throw new TypeError('Failed to fetch');
        return diskFetch(counter)(url);
    });
    await assert.rejects(load(), /Failed to fetch/);
    online = true;
    const blocksOnRetry = await load();
    assert.equal(blocksOnRetry.length, 10292);
});

// ---------------------------------------------------------------------------
// Paraschiyot (data/torah/parashot.json)
// ---------------------------------------------------------------------------

const PARASHOT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'torah', 'parashot.json'), 'utf8'));

test('parashot.json : 54 paraschiyot, 12/11/10/10/11 par livre, noms hébreux et français', () => {
    const P = PARASHOT.parashot;
    assert.equal(P.length, 54);
    const per = {};
    P.forEach((p) => { per[p.book] = (per[p.book] || 0) + 1; });
    assert.deepEqual(per, { 1: 12, 2: 11, 3: 10, 4: 10, 5: 11 });
    assert.equal(PARASHOT.books.length, 5);
    P.forEach((p) => { assert.ok(p.he && p.fr, 'nom manquant'); });
});

test('chaque paracha commence à un verset du texte, dans l\'ordre, et les intervalles couvrent toute la Torah', () => {
    const ranges = T.parashaRanges(blocks, PARASHOT.parashot.map((p) => ({ book: p.book, c: p.c, v: p.v })));
    assert.equal(ranges.length, 54);
    assert.equal(ranges[0].start, 0);
    assert.equal(ranges[53].end, blocks.length);
    for (let k = 0; k + 1 < ranges.length; k++) assert.equal(ranges[k].end, ranges[k + 1].start);
    const total = ranges.reduce((n, r) => n + blocks.slice(r.start, r.end).reduce((m, b) => m + b.verses.length, 0), 0);
    assert.equal(total, 5846);
});

test('les premiers mots de quelques paraschiyot (consonnes) figurent au début d\'un verset de la source', () => {
    const C = (s) => s.replace(/[\u0591-\u05BD\u05BF-\u05C2\u05C4\u05C5\u05C7]/g, '').replace(/[\u05BE\u05C0\u05C6#()]/g, ' ').replace(/\s+/g, ' ');
    const ranges = T.parashaRanges(blocks, PARASHOT.parashot.map((p) => ({ book: p.book, c: p.c, v: p.v })));
    const expect = { 'נח': 'אלה תולדת', 'לך לך': 'ויאמר יהוה', 'וירא': 'וירא אליו יהוה', 'חיי שרה': 'ויהיו חיי', 'תולדות': 'ואלה תולדת',
        'ויצא': 'ויצא יעקב', 'וישלח': 'וישלח יעקב', 'וישב': 'וישב יעקב', 'מקץ': 'ויהי מקץ', 'ויגש': 'ויגש אליו', 'ויחי': 'ויחי יעקב',
        'שמות': 'ואלה שמות', 'וארא': 'וידבר אלהים', 'בא': 'ויאמר יהוה', 'בשלח': 'ויהי בשלח', 'יתרו': 'וישמע יתרו',
        'משפטים': 'ואלה המשפטים', 'תרומה': 'וידבר יהוה', 'תצוה': 'ואתה תצוה', 'ויקהל': 'ויקהל משה', 'פקודי': 'אלה פקודי',
        'ויקרא': 'ויקרא אל', 'במדבר': 'וידבר יהוה', 'האזינו': 'האזינו השמים', 'וזאת הברכה': 'וזאת הברכה' };
    PARASHOT.parashot.forEach((p, k) => {
        if (!(p.he in expect)) return;
        const text = C(blocks.slice(ranges[k].start, ranges[k].start + 3).map((b) => T.blockLines(b, { vowels: 'full' }).join(' ')).join(' '));
        const starts = text.split('׃').some((seg) => seg.trim().startsWith(expect[p.he]));
        assert.ok(starts, `${p.he} : « ${expect[p.he]} » absent au début d'un verset`);
    });
});

// ---------------------------------------------------------------------------
// Pages de la source et rendu tikkun.io (ketiv/kri, numéros, étiquettes d'aliyot)
// ---------------------------------------------------------------------------

test('pages : 245 pages de la source, contiguës, qui couvrent tous les blocs', () => {
    const pages = blocks.pages;
    assert.equal(pages.length, 245);
    assert.equal(pages[0].start, 0);
    assert.equal(pages[244].end, blocks.length);
    for (let k = 0; k + 1 < pages.length; k++) assert.equal(pages[k].end, pages[k + 1].start);
});

test('ketivText / kriText : le qere est surligné dans la vue annotée, le ketiv seul sans voyelles', () => {
    const src = 'הוצא#[הַיְצֵ֣א] אִתָּ֑ךְ';
    assert.equal(T.ketivText(src), '{הַיְצֵ֣א} אִתָּ֑ךְ');
    assert.equal(T.kriText(src), 'הוצא אתך');
    assert.equal(T.kriText('בְּרֵאשִׁ֖ית בָּרָ֣א׃'), 'בראשית ברא');
    assert.equal(T.kriText('וַיִּ֩צֶר־הָ֨אָדָ֜ם'), 'ויצר האדם');
});

test('hebrewNumeral : 15 et 16 en טו et טז, puis les nombres usuels', () => {
    assert.equal(T.hebrewNumeral(15), 'טו');
    assert.equal(T.hebrewNumeral(16), 'טז');
    assert.equal(T.hebrewNumeral(17), 'יז');
    assert.equal(T.hebrewNumeral(22), 'כב');
    assert.equal(T.hebrewNumeral(400), 'ת');
});

test('versesRangeLabel : premier verset avec son chapitre, puis plage', () => {
    assert.equal(T.versesRangeLabel([{ chapter: 1, verse: 1 }]), 'א:א');
    assert.equal(T.versesRangeLabel([{ chapter: 4, verse: 21 }, { chapter: 4, verse: 22 }]), 'כא-כב');
    assert.equal(T.versesRangeLabel([]), '');
});

test('aliyahLabels : Bamidbar et Naso portent les étiquettes de la capture (מפטיר en 4:17, נשא en 4:21)', () => {
    const r = T.parashaRanges(blocks, PARASHOT.parashot.map((p) => ({ book: p.book, c: p.c, v: p.v })));
    const labelsOf = (k) => {
        const out = T.aliyahLabels(blocks, r[k].start, r[k].end, PARASHOT.parashot[k].he);
        return Object.keys(out).map((b) => [blocks[b].verses.map((v) => v.chapter + ':' + v.verse).join(','), out[b]]);
    };
    const bamidbar = labelsOf(33);
    assert.deepEqual(bamidbar[0], ['1:1', ['במדבר']]);
    assert.ok(bamidbar.some(([v, l]) => v === '4:17,4:18' && l.includes('מפטיר')));
    const naso = labelsOf(34);
    assert.deepEqual(naso[0], ['4:21,4:22', ['נשא']]);
    assert.ok(naso.some(([, l]) => l.includes('שני')));
});

test('parashaForDate : le prochain samedi, le jour même compte, puis null hors calendrier', () => {
    const cal = { sabbaths: { '2026-11-07': [0], '2026-11-14': [1, 2] } };
    assert.deepEqual(T.parashaForDate(cal, new Date(2026, 10, 4)), [0]);  // mercredi -> samedi 7
    assert.deepEqual(T.parashaForDate(cal, new Date(2026, 10, 7)), [0]);  // samedi lui-même
    assert.deepEqual(T.parashaForDate(cal, new Date(2026, 10, 8)), [1, 2]); // dimanche -> samedi 14
    assert.equal(T.parashaForDate(cal, new Date(2026, 10, 15)), null);     // pas de samedi 21 dans le calendrier
    assert.equal(T.parashaForDate(null, new Date(2026, 10, 4)), null);
});

test('calendar.json : des samedis seulement, indices valides, 53 paraschiyot couvertes (Vézot est à Simhat Torah)', () => {
    const cal = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'torah', 'calendar.json'), 'utf8'));
    const keys = Object.keys(cal.sabbaths);
    assert.ok(keys.length > 500);
    for (const k of keys) {
        const [y, m, d] = k.split('-').map(Number);
        assert.equal(new Date(y, m - 1, d).getDay(), 6, `${k} n'est pas un samedi`);
        for (const i of cal.sabbaths[k]) assert.ok(Number.isInteger(i) && i >= 0 && i <= 53, `indice invalide ${i} le ${k}`);
    }
    assert.equal(new Set(Object.values(cal.sabbaths).flat()).size, 53);
});
