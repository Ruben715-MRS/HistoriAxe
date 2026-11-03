// =========================================================================
// === HISTORIAXE — TORAH EN HÉBREU (décodage et chargement à la demande, sans DOM) ===
// =========================================================================
// Lit data/torah/torah.json, produit par scripts/build_torah.js (format v1 : voir ce fichier).
// Le texte n'est téléchargé que lorsqu'un écran le demande : `load()` lance le téléchargement une
// seule fois et garde la promesse. En cas d'échec (hors ligne, réseau coupé), la promesse est
// oubliée, pour qu'un nouvel essai soit possible.
//
// Trois modes d'affichage, dérivés du même texte (aucune donnée supplémentaire) :
//  - 'full'        : voyelles et cantillation (te'amim) ;
//  - 'vowels'      : voyelles, sans cantillation ;
//  - 'consonants'  : lettres seules ; le maqaf, le paseq, le sof pasuk et le nun hafukha sont gardés.
//
// Contrat : `decode` rend exactement les blocs de la source tikkun.io (texte, versets, aliyot,
// petuchot). Une petucha reçoit de nouveau son marqueur « #(פ) » en fin de bloc, comme dans la source.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();
    else root.TorahCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var DEFAULT_URL = 'data/torah/torah.json';
    var FORMAT_VERSION = 1;
    // Séparateurs du champ « t » (voir scripts/build_torah.js) : absents du texte hébreu.
    var BLOCK_SEP = '\n';
    var LINE_SEP = '\u000b';
    var SEG_SEP = '\t';
    var PETUCHA_TOKEN = '#(פ)';
    var MODES = ['full', 'vowels', 'consonants'];
    var READINGS = ['qere', 'ketiv'];

    var CANTILLATION = /[֑-֯]/g;          // te'amim
    var MARKS = /[֑-ׇ]/g;                 // voyelles, cantillation, ponctuation hébraïque
    var KEEP_IN_CONSONANTS = { '־': true, '׀': true, '׃': true, '׆': true }; // maqaf, paseq, sof pasuk, nun hafukha

    // Texte d'un segment dans le mode demandé. Chaque caractère est traité isolément : on peut
    // donc appliquer la fonction à un segment, une ligne ou un bloc entier.
    function stripMarks(text, mode) {
        if (mode === undefined || mode === 'full') return text;
        if (mode === 'vowels') return text.replace(CANTILLATION, '');
        if (mode === 'consonants') {
            return text.replace(MARKS, function (c) { return KEEP_IN_CONSONANTS[c] ? c : ''; });
        }
        throw new Error('Torah : mode inconnu « ' + mode + ' »');
    }

    // Transforme le format compact en blocs au format de la source.
    function decode(compact) {
        if (!compact || compact.v !== FORMAT_VERSION) throw new Error('Torah : version de format inconnue');
        var texts = compact.t.split(BLOCK_SEP);
        if (texts.length !== compact.n) throw new Error('Torah : nombre de blocs incohérent');
        if (compact.vs.length % 4 !== 0 || compact.a.length % 3 !== 0) throw new Error('Torah : index mal formé');

        var blocks = new Array(texts.length);
        for (var i = 0; i < texts.length; i++) {
            blocks[i] = { text: null, verses: [], aliyot: [], isPetucha: false };
        }
        compact.p.forEach(function (idx) { blocks[idx].isPetucha = true; });

        var cur = 0;
        for (var k = 0; k < compact.vs.length; k += 4) {
            cur += compact.vs[k];
            blocks[cur].verses.push({ book: compact.vs[k + 1], chapter: compact.vs[k + 2], verse: compact.vs[k + 3] });
        }
        cur = 0;
        for (var j = 0; j < compact.a.length; j += 3) {
            cur += compact.a[j];
            var item = {};
            if (compact.a[j + 1] !== -1) item.standard = compact.a[j + 1];
            if (compact.a[j + 2] !== -1) item.double = compact.a[j + 2];
            blocks[cur].aliyot.push(item);
        }
        for (var b = 0; b < blocks.length; b++) {
            var raw = texts[b] + (blocks[b].isPetucha ? PETUCHA_TOKEN : '');
            blocks[b].text = raw.split(LINE_SEP).map(function (line) { return line.split(SEG_SEP); });
        }
        return blocks;
    }

    // Ketiv / qere : dans la source, « mot écrit#[lecture] » (33 cas). Le qere est ce qu'on lit,
    // le ketiv ce qui est écrit. Le crochet remplace le mot qui le précède dans le même segment.
    var KETIV_QERE = /\S*#\[([^\]]*)\]/g;
    function applyReading(text, reading) {
        if (reading === 'ketiv') return text.replace(/(\S*)#\[[^\]]*\]/g, '$1');
        if (reading === undefined || reading === 'qere') return text.replace(KETIV_QERE, '$1');
        throw new Error('Torah : lecture inconnue « ' + reading + ' »');
    }

    // Marques de la source qui ne sont pas du texte : le nun hafukha s'écrit « (׆) » ou « #(׆) »
    // (on garde le caractère), et un « # » isolé précède certains mots (on le retire).
    function cleanMarks(text) {
        return text.replace(/#?\(׆\)/g, '׆').replace(/#/g, '');
    }

    // Texte d'un segment prêt à afficher : lecture choisie, marques nettoyées, puis voyelles selon le mode.
    function segmentText(seg, opts) {
        var text = cleanMarks(applyReading(seg, opts.reading));
        return stripMarks(text, opts.vowels);
    }

    // Lignes d'un bloc, prêtes à afficher. `opts` : { vowels: 'full'|'vowels'|'consonants', reading: 'qere'|'ketiv' }
    // (par défaut : voyelles complètes, lecture qere). Le marqueur de petucha n'est pas du texte : il est retiré
    // (le bloc garde son drapeau isPetucha). Les segments d'une ligne se raccordent sans séparateur.
    function blockLines(block, opts) {
        if (typeof opts === 'string') opts = { vowels: opts }; // compatibilité : un simple mode
        opts = opts || {};
        return block.text.map(function (segments) {
            return segments.map(function (seg) {
                return segmentText(seg.split(PETUCHA_TOKEN).join(''), opts);
            }).join('');
        });
    }

    // Index des chapitres : pour chaque chapitre (livre, chapitre), le premier bloc qui porte un de ses versets,
    // et le bloc où commence le suivant (fin exclue). Une ligne de la source n'est pas découpée au verset : le bloc
    // appartient au chapitre dont un verset y commence en dernier. Renvoie [{ book, chapter, start, end }] dans l'ordre.
    function chapterIndex(blocks) {
        var chapters = [];
        var seen = {};
        blocks.forEach(function (block, i) {
            block.verses.forEach(function (v) {
                var key = v.book + ':' + v.chapter;
                if (seen[key]) return;
                seen[key] = true;
                chapters.push({ book: v.book, chapter: v.chapter, start: i, end: blocks.length });
            });
        });
        for (var k = 0; k + 1 < chapters.length; k++) chapters[k].end = chapters[k + 1].start;
        return chapters;
    }

    // Index verset → bloc : « livre:chapitre:verset » → index du bloc où le verset commence.
    function verseBlockIndex(blocks) {
        var map = {};
        blocks.forEach(function (block, i) {
            block.verses.forEach(function (v) {
                var key = v.book + ':' + v.chapter + ':' + v.verse;
                if (!(key in map)) map[key] = i;
            });
        });
        return map;
    }

    // Découpe la Torah en paracha. `starts` : [{ book, c, v }] dans l'ordre de la Torah (le premier verset de chaque paracha).
    // Chaque paracha va du bloc de son premier verset jusqu'au bloc de la suivante (fin exclue). Renvoie [{ index, start, end }].
    // Lève une erreur si un verset n'existe pas dans le texte.
    function parashaRanges(blocks, starts) {
        var map = verseBlockIndex(blocks);
        var ranges = starts.map(function (s, k) {
            var key = s.book + ':' + s.c + ':' + s.v;
            if (!(key in map)) throw new Error('Torah : verset de paracha introuvable (' + key + ')');
            return { index: k, start: map[key], end: blocks.length };
        });
        for (var k = 0; k + 1 < ranges.length; k++) {
            ranges[k].end = ranges[k + 1].start;
            if (ranges[k].end < ranges[k].start) throw new Error('Torah : parachiot dans le désordre');
        }
        return ranges;
    }

    // Chargeur : `fetchFn(url)` doit renvoyer une réponse façon fetch. Renvoie une fonction `load()`
    // qui résout vers les blocs décodés ; le téléchargement n'a lieu qu'au premier appel.
    function createLoader(fetchFn, url) {
        var pending = null;
        return function load() {
            if (pending) return pending;
            pending = Promise.resolve()
                .then(function () { return fetchFn(url || DEFAULT_URL); })
                .then(function (res) {
                    if (!res || !res.ok) throw new Error('Torah : HTTP ' + (res ? res.status : 'sans réponse'));
                    return res.json();
                })
                .then(decode)
                .catch(function (err) {
                    pending = null; // hors ligne ou erreur : un nouvel appel retentera le téléchargement
                    throw err;
                });
            return pending;
        };
    }

    var defaultLoad = null;
    // Chargeur partagé de l'app : utilise le fetch global, au premier appel seulement.
    function load() {
        if (!defaultLoad) defaultLoad = createLoader(function (u) { return fetch(u); });
        return defaultLoad();
    }

    return {
        DEFAULT_URL: DEFAULT_URL,
        MODES: MODES,
        READINGS: READINGS,
        PETUCHA_TOKEN: PETUCHA_TOKEN,
        stripMarks: stripMarks,
        decode: decode,
        blockLines: blockLines,
        chapterIndex: chapterIndex,
        verseBlockIndex: verseBlockIndex,
        parashaRanges: parashaRanges,
        segmentText: segmentText,
        createLoader: createLoader,
        load: load
    };
});
