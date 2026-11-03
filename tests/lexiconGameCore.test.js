// « Mots essentiels » (js/lexiconGameCore.js) : les mots jouables, des questions sans ambiguïté, le déroulement d'une partie.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/lexiconCore.js');
const G = require('../js/lexiconGameCore.js');

// Un générateur pseudo-aléatoire reproductible.
const seeded = (seed) => { let k = seed; return () => { k = (k * 1103515245 + 12345) & 0x7fffffff; return k / 0x7fffffff; }; };
const byStrong = (n) => L.ENTRIES.find(e => e.strong === n);

test('les mots jouables : ni noms propres ni mots outils', () => {
    const pool3 = G.poolOf(3);
    assert.ok(pool3.length >= 100 && pool3.length <= 120, 'niveau 3 : ' + pool3.length);
    assert.ok(G.poolOf(2).length >= 300, 'niveau 2 : ' + G.poolOf(2).length);
    pool3.concat(G.poolOf(2)).forEach(e => assert.ok(!G.isName(e) && !G.isFunctionWord(e), e.strong + ' ' + e.pos));
    // Écartés : Moïse, Israël, le Tétragramme, « sur », « que », la marque du complément d'objet.
    ['H4872', 'H3478', 'H3068', 'H5921', 'H834', 'H853', 'H1931'].forEach(n => assert.equal(G.isPlayable(byStrong(n)), false, n));
    // Gardés : un verbe, un nom, un nombre, un adjectif, un adverbe.
    ['H559', 'H1121', 'H8147', 'H2896'].forEach(n => assert.equal(G.isPlayable(byStrong(n)), true, n));
    // Une entrée par mot, tous du niveau demandé.
    assert.ok(pool3.every(e => e.level === 3));
    assert.equal(new Set(pool3.map(e => e.strong)).size, pool3.length);
});

test('le genre des mots : les mauvaises réponses sont de même genre', () => {
    assert.equal(G.kindOf(byStrong('H559')), 'verbe');
    assert.equal(G.kindOf(byStrong('H8147')), 'nombre');
    assert.equal(G.kindOf(byStrong('H2896')), 'adjectif');
    assert.equal(G.kindOf(byStrong('H1121')), 'nom');
});

test('les libellés : « homme », « avec » et « moi » ne sont jamais ambigus', () => {
    const ish = byStrong('H376'), adam = byStrong('H120');
    assert.notEqual(G.labelOf(ish), G.labelOf(adam));
    assert.match(G.labelOf(ish), /homme.*mari/);
    assert.match(G.labelOf(adam), /homme.*humain/);
    assert.equal(G.overlaps(ish, adam), true, 'ils partagent « homme »');
    // Un mot non ambigu garde sa seule première traduction.
    assert.equal(G.labelOf(byStrong('H4428')), 'roi');
});

test('une question : quatre propositions, une seule juste, jamais deux traductions communes', () => {
    for (let s = 1; s <= 200; s++) {
        const g = G.createGame({ rng: seeded(s), rounds: 107 });
        g.questions.forEach(q => {
            assert.equal(q.type, 'he-fr');
            assert.equal(q.options.length, 4, q.strong);
            assert.equal(new Set(q.options.map(o => o.label)).size, 4, 'libellés distincts : ' + q.strong);
            assert.equal(q.options[q.answer].strong, q.strong);
            assert.equal(q.options[q.answer].label, G.labelOf(q.word));
            q.options.forEach((o, i) => {
                if (i === q.answer) return;
                assert.equal(G.overlaps(q.word, byStrong(o.strong)), false, q.strong + ' / ' + o.strong + ' partagent une traduction');
            });
        });
    }
});

test('les mauvaises réponses sont de même genre quand c\'est possible', () => {
    const g = G.createGame({ rng: seeded(5), rounds: 107 });
    let same = 0, total = 0;
    g.questions.forEach(q => q.options.forEach((o, i) => {
        if (i === q.answer) return;
        total++;
        if (G.kindOf(byStrong(o.strong)) === G.kindOf(q.word)) same++;
    }));
    assert.ok(same / total > 0.9, 'même genre : ' + same + ' / ' + total);
});

test('une partie : dix questions, tous les mots différents, 100 points par bonne réponse', () => {
    const g = G.createGame({ rng: seeded(9) });
    assert.equal(g.questions.length, 10);
    assert.equal(new Set(g.questions.map(q => q.strong)).size, 10);
    assert.equal(g.level, 3);
    assert.equal(g.over, false);
    // Réponses justes aux trois premières, fausse à la quatrième.
    for (let i = 0; i < 3; i++) {
        assert.deepEqual(G.answer(g, G.question(g).answer), ['right']);
        assert.equal(g.resolved, 'right');
        assert.deepEqual(G.next(g), []);
    }
    const q = G.question(g);
    assert.deepEqual(G.answer(g, (q.answer + 1) % 4), ['wrong']);
    assert.equal(g.score, 300);
    assert.equal(g.found, 3);
    assert.deepEqual(g.results.map(r => r.right), [true, true, true, false]);
    assert.deepEqual(g.results.map(r => r.strong), g.questions.slice(0, 4).map(x => x.strong));
});

test('on ne répond qu\'une fois par question, et on n\'avance qu\'après une réponse', () => {
    const g = G.createGame({ rng: seeded(2) });
    assert.deepEqual(G.next(g), [], 'pas de question suivante sans réponse');
    assert.equal(g.index, 0);
    assert.deepEqual(G.answer(g, 4), []);
    assert.deepEqual(G.answer(g, -1), []);
    assert.deepEqual(G.answer(g, 0).length, 1);
    assert.deepEqual(G.answer(g, 1), [], 'une seconde réponse ne compte pas');
    assert.equal(g.results.length, 1);
});

test('la fin de la partie : « done » après la dixième question', () => {
    const g = G.createGame({ rng: seeded(4) });
    let done = false;
    for (let i = 0; i < 10; i++) {
        G.answer(g, G.question(g).answer);
        done = G.next(g).includes('done');
    }
    assert.equal(done, true);
    assert.equal(g.over, true);
    assert.equal(g.score, 1000);
    assert.equal(G.question(g), null);
    assert.deepEqual(G.answer(g, 0), []);
});

test('des mots imposés : leur ordre est respecté, les inconnus et les mots écartés sont ignorés', () => {
    const g = G.createGame({ rng: seeded(1), wordIds: ['H4428', 'H1', 'H4872', 'H9999999', 'H559'] });
    assert.deepEqual(g.questions.map(q => q.strong), ['H4428', 'H1', 'H559']);
    assert.equal(G.createGame({ wordIds: [] }).empty, true);
});

test('le niveau 2 : de vrais mots courants, avec assez de mauvaises réponses', () => {
    const g = G.createGame({ rng: seeded(6), level: 2, rounds: 50 });
    assert.equal(g.level, 2);
    g.questions.forEach(q => { assert.equal(q.word.level, 2); assert.equal(q.options.length, 4); });
});

test('la transcription n\'est jamais montrée dans le jeu', () => {
    const screen = fs.readFileSync(path.join(__dirname, '..', 'js', 'app', 'lexicon-game.js'), 'utf8');
    assert.ok(!/\.tr\b/.test(screen.replace(/\/\/.*$/gm, '')), 'lexicon-game.js ne lit pas la transcription');
    const core = fs.readFileSync(path.join(__dirname, '..', 'js', 'lexiconGameCore.js'), 'utf8');
    assert.ok(!/\.tr\b/.test(core.replace(/\/\/.*$/gm, '')), 'lexiconGameCore.js ne lit pas la transcription');
});

test('les textes du jeu sont dans ui/fr.json', () => {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8'));
    ['title', 'desc', 'status', 'ask_he_fr', 'option_aria', 'right', 'wrong', 'next', 'finish', 'found', 'dictionary'].forEach(k => assert.ok(fr.lexgame[k], 'lexgame.' + k));
    assert.ok(fr.tools.lexicon_train);
});

// --- La mémoire (étape 2) : boîtes de révision espacée, choix des mots, synchronisation avec le compte -------------------
const SRS = require('../js/srs.js');
const { mergeSyncableStates, LEXICON_KEY } = require('../js/storage.js');
const DAY = 24 * 3600 * 1000;
const NOW = new Date(2026, 10, 5, 10, 0, 0).getTime();

test('la progression : seules les entrées saines sont gardées', () => {
    const p = G.normalizeProgress({ v: 1, words: {
        H430: { box: 3, lastReviewed: 5, failCount: 1, successCount: 4 },
        H4428: { box: 99, lastReviewed: -4 },
        mauvais: { box: 2 },
        H1: 'abîmé',
        H2: null
    } });
    assert.deepEqual(Object.keys(p.words).sort(), ['H430', 'H4428']);
    assert.equal(p.words.H430.box, 3);
    assert.equal(p.words.H4428.box, SRS.MAX_BOX, 'une boîte trop grande est ramenée au maximum');
    assert.equal(p.words.H4428.lastReviewed, 0);
    assert.deepEqual(G.normalizeProgress(null), { v: 1, words: {} });
    assert.deepEqual(G.normalizeProgress('x'), { v: 1, words: {} });
    assert.deepEqual(G.normalizeProgress({ words: 5 }), { v: 1, words: {} });
});

test('un mot est maîtrisé à partir de la boîte 4', () => {
    assert.equal(G.MASTERED_BOX, 4);
    assert.equal(G.isMastered({ box: 3 }), false);
    assert.equal(G.isMastered({ box: 4 }), true);
    assert.equal(G.isMastered({ box: 5 }), true);
    assert.equal(G.isMastered(undefined), false);
});

test('un mot raté revient le lendemain, un mot réussi à l\'échéance monte d\'une boîte', () => {
    let p = G.recordResult(null, 'H430', true, NOW);
    assert.equal(p.words.H430.box, 2, 'première réussite : boîte 2');
    // Réussir à nouveau tout de suite ne change rien (le temps entre deux révisions fait la mémoire).
    assert.equal(G.recordResult(p, 'H430', true, NOW + 3600000).words.H430.box, 2);
    // À l'échéance (3 jours plus tard), la boîte monte.
    p = G.recordResult(p, 'H430', true, NOW + 3 * DAY);
    assert.equal(p.words.H430.box, 3);
    // Un échec retombe en boîte 1.
    p = G.recordResult(p, 'H430', false, NOW + 10 * DAY);
    assert.equal(p.words.H430.box, 1);
    assert.equal(p.words.H430.failCount, 1);
});

test('le bilan : maîtrisés, en cours, jamais vus, à réviser aujourd\'hui', () => {
    const pool = G.poolOf(3);
    assert.deepEqual(G.summary(null, 3, NOW), { total: pool.length, mastered: 0, learning: 0, unseen: pool.length, due: 0 });
    const p = { v: 1, words: {} };
    p.words[pool[0].strong] = { box: 4, lastReviewed: NOW - DAY, failCount: 0, successCount: 3 };      // maîtrisé, pas dû (14 jours)
    p.words[pool[1].strong] = { box: 2, lastReviewed: NOW - 4 * DAY, failCount: 0, successCount: 1 };  // en cours, dû
    p.words[pool[2].strong] = { box: 3, lastReviewed: NOW - DAY, failCount: 0, successCount: 2 };      // en cours, pas dû
    p.words[G.poolOf(2)[0].strong] = { box: 5, lastReviewed: NOW, failCount: 0, successCount: 9 };      // d'un autre niveau : ignoré ici
    assert.deepEqual(G.summary(p, 3, NOW), { total: pool.length, mastered: 1, learning: 2, unseen: pool.length - 3, due: 1 });
    assert.equal(G.summary(p, 2, NOW).mastered, 1);
});

test('la première partie : dix mots nouveaux, les plus fréquents d\'abord', () => {
    const s = G.chooseSession({ progress: null, now: NOW, rng: seeded(1) });
    assert.equal(s.wordIds.length, 10);
    assert.equal(s.fresh, 10);
    assert.equal(s.due, 0);
    assert.equal(new Set(s.wordIds).size, 10);
    const firstTen = G.poolOf(3).slice(0, 10).map(e => e.strong).sort();
    assert.deepEqual(s.wordIds.slice().sort(), firstTen);
});

test('une partie mêle mots à réviser, mots nouveaux et renforcement', () => {
    const pool = G.poolOf(3);
    let p = null;
    pool.slice(0, 10).forEach(e => { p = G.recordResult(p, e.strong, true, NOW); });
    // Quatre jours plus tard, les dix mots sont dus : huit sont revus, deux nouveaux sont réservés.
    const later = G.chooseSession({ progress: p, now: NOW + 4 * DAY, rng: seeded(2) });
    assert.equal(later.wordIds.length, 10);
    assert.equal(later.due, 8);
    assert.equal(later.fresh, G.MIN_NEW);
    assert.equal(later.wordIds.filter(id => !p.words[id]).length, 2);
    // Juste après, rien n'est dû : cinq nouveaux, cinq mots vus pour renforcer.
    const now2 = G.chooseSession({ progress: p, now: NOW + 60000, rng: seeded(3) });
    assert.equal(now2.due, 0);
    assert.equal(now2.fresh, G.NEW_PER_SESSION);
    assert.equal(now2.extra, 5);
    assert.equal(now2.wordIds.filter(id => !p.words[id]).length, 5);
    assert.equal(new Set(now2.wordIds).size, 10);
});

test('les mots les plus fragiles passent en premier quand tout est dû', () => {
    const pool = G.poolOf(3);
    const p = { v: 1, words: {} };
    pool.slice(0, 20).forEach((e, i) => { p.words[e.strong] = { box: i < 12 ? 1 : 3, lastReviewed: NOW - 40 * DAY - i * DAY, failCount: 1, successCount: 1 }; });
    const s = G.chooseSession({ progress: p, now: NOW, rng: seeded(4) });
    // 8 places pour les mots dus (10 - 2 nouveaux réservés) : des mots de boîte 1, jamais de boîte 3.
    const chosen = s.wordIds.filter(id => p.words[id]);
    assert.equal(chosen.length, 8);
    chosen.forEach(id => assert.equal(p.words[id].box, 1, id));
});

test('quand tout le niveau est vu, la partie ne contient que des mots déjà vus', () => {
    const pool = G.poolOf(3);
    const p = { v: 1, words: {} };
    pool.forEach(e => { p.words[e.strong] = { box: 4, lastReviewed: NOW - 20 * DAY, failCount: 0, successCount: 3 }; });
    const s = G.chooseSession({ progress: p, now: NOW, rng: seeded(5) });
    assert.equal(s.fresh, 0);
    assert.equal(s.wordIds.length, 10);
    s.wordIds.forEach(id => assert.ok(p.words[id]));
    assert.equal(G.summary(p, 3, NOW).mastered, pool.length);
});

test('une partie construite sur ces mots les pose dans l\'ordre choisi', () => {
    const s = G.chooseSession({ progress: null, now: NOW, rng: seeded(6) });
    const g = G.createGame({ rng: seeded(6), wordIds: s.wordIds });
    assert.deepEqual(g.questions.map(q => q.strong), s.wordIds);
});

test('la synchronisation avec le compte : la révision la plus récente de chaque mot gagne', () => {
    assert.equal(LEXICON_KEY, 'historiaxe_lexicon_v1');
    const phone = { v: 1, words: {
        H430: { box: 3, lastReviewed: 2000, failCount: 0, successCount: 3 },
        H4428: { box: 1, lastReviewed: 9000, failCount: 2, successCount: 1 }
    } };
    const laptop = { v: 1, words: {
        H430: { box: 2, lastReviewed: 1000, failCount: 0, successCount: 2 },
        H4428: { box: 4, lastReviewed: 5000, failCount: 0, successCount: 5 },
        H1: { box: 2, lastReviewed: 1500, failCount: 0, successCount: 1 }
    } };
    const merged = mergeSyncableStates({ [LEXICON_KEY]: phone }, { [LEXICON_KEY]: laptop })[LEXICON_KEY];
    assert.equal(merged.words.H430.box, 3, 'le téléphone a révisé plus récemment');
    assert.equal(merged.words.H4428.box, 1, 'le téléphone a raté plus récemment : le mot repasse en boîte 1');
    assert.equal(merged.words.H1.box, 2, 'un mot connu d\'un seul appareil est conservé');
    // La fusion est la même dans les deux sens, et rien ne se perd.
    const reverse = mergeSyncableStates({ [LEXICON_KEY]: laptop }, { [LEXICON_KEY]: phone })[LEXICON_KEY];
    assert.deepEqual(reverse, merged);
    assert.deepEqual(mergeSyncableStates({ [LEXICON_KEY]: phone }, {})[LEXICON_KEY], phone);
    assert.deepEqual(mergeSyncableStates({}, { [LEXICON_KEY]: laptop })[LEXICON_KEY], laptop);
});

test('la progression des mots est bien dans les clés synchronisées, et effacée à la réinitialisation', () => {
    const storage = fs.readFileSync(path.join(__dirname, '..', 'js', 'storage.js'), 'utf8');
    assert.match(storage, /const SYNC_KEYS = \[[^\]]*LEXICON_KEY/);
    assert.match(storage, /localStorage\.removeItem\(LEXICON_KEY\)/);
    assert.match(storage, /function lexiconRecord\(/);
});

test('les textes de la mémoire sont dans ui/fr.json', () => {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8'));
    ['progress', 'progress_one', 'today', 'today_none', 'today_done', 'how', 'gain'].forEach(k => assert.ok(fr.lexgame[k], 'lexgame.' + k));
    assert.ok(fr.tools.lexicon_mastered);
});

// --- Les extensions (étape 3) : sortes de questions, rouleau, niveau « courants » -------------------------------------------
const Gem = require('../js/gematriaCore.js');
const niqqud = /[֑-ׇ]/;
const eligibleRoot = (pool) => pool.filter(e => G.typesFor(e).includes('root'));
const eligibleValue = (pool) => pool.filter(e => G.typesFor(e).includes('value'));
const one = (word, type, extra) => G.createGame(Object.assign({ rng: seeded(7), wordIds: [word.strong], types: { [word.strong]: type } }, extra || {})).questions[0];

test('cinq sortes de questions existent', () => {
    assert.deepEqual(G.TYPES, ['he-fr', 'scroll', 'fr-he', 'root', 'value']);
    assert.equal(G.UNLOCK_RATIO, 0.8);
});

test('« scroll » : le même mot, sans voyelles ni signes', () => {
    G.poolOf(3).forEach(w => {
        const q = one(w, 'scroll');
        assert.equal(q.type, 'scroll');
        assert.ok(!niqqud.test(q.shown), w.strong);
        assert.equal(q.shown, G.scrollForm(w.he));
        assert.equal(q.options[q.answer].label, G.labelOf(w));
    });
    assert.equal(G.scrollForm('מֶלֶךְ'), 'מלך');
    assert.equal(G.scrollForm('שָׁלוֹם'), 'שלום');
});

test('« fr-he » : une traduction, quatre mots hébreux, une seule juste', () => {
    for (let s = 1; s <= 60; s++) {
        G.poolOf(3).slice(0, 30).forEach(w => {
            const q = G.createGame({ rng: seeded(s), wordIds: [w.strong], types: { [w.strong]: 'fr-he' } }).questions[0];
            assert.equal(q.type, 'fr-he');
            assert.equal(q.shown, null);
            assert.equal(q.prompt, G.labelOf(w));
            assert.equal(q.options.length, 4);
            assert.equal(new Set(q.options.map(o => o.label)).size, 4, 'écritures distinctes : ' + w.strong);
            assert.equal(q.options[q.answer].strong, w.strong);
            assert.equal(q.options[q.answer].label, w.he);
            q.options.forEach((o, i) => { if (i !== q.answer) assert.equal(G.overlaps(w, byStrong(o.strong)), false); });
        });
    }
});

test('« fr-he » en mode rouleau : les quatre écritures, sans voyelles, restent distinctes', () => {
    for (let s = 1; s <= 80; s++) {
        const words = G.poolOf(3).slice(0, 40).map(e => e.strong);
        const g = G.createGame({ rng: seeded(s), wordIds: words, types: Object.fromEntries(words.map(w => [w, 'fr-he'])), scroll: true, rounds: 40 });
        assert.equal(g.scroll, true);
        g.questions.forEach(q => {
            q.options.forEach(o => assert.ok(!niqqud.test(o.label), 'sans voyelles : ' + q.strong));
            assert.equal(new Set(q.options.map(o => o.label)).size, 4, 'distinctes : ' + q.strong);
        });
    }
});

test('le mode rouleau : tout mot hébreu affiché est sans voyelles', () => {
    const g = G.createGame({ rng: seeded(3), scroll: true, rounds: 50 });
    g.questions.forEach(q => assert.ok(!niqqud.test(q.shown), q.strong));
    assert.equal(G.createGame({ rng: seeded(3) }).scroll, false);
    assert.ok(G.createGame({ rng: seeded(3) }).questions.some(q => niqqud.test(q.shown)), 'sans le réglage, les voyelles sont là');
});

test('« root » : la racine d\'un mot dérivé, parmi quatre racines de trois lettres', () => {
    const eligible = eligibleRoot(G.poolOf(3)).concat(eligibleRoot(G.poolOf(2)));
    assert.ok(eligibleRoot(G.poolOf(3)).length >= 8, 'niveau 3 : ' + eligibleRoot(G.poolOf(3)).length);
    assert.ok(eligibleRoot(G.poolOf(2)).length >= 40, 'niveau 2 : ' + eligibleRoot(G.poolOf(2)).length);
    for (let s = 1; s <= 30; s++) {
        eligible.forEach(w => {
            const q = G.createGame({ rng: seeded(s), level: 2, wordIds: [w.strong], types: { [w.strong]: 'root' } }).questions[0];
            assert.equal(q.type, 'root', w.strong);
            assert.equal(q.options.length, 4);
            assert.equal(new Set(q.options.map(o => o.label)).size, 4);
            assert.equal(q.options[q.answer].label, w.root);
            q.options.forEach(o => assert.equal(o.label.length, 3, 'racine de trois lettres : ' + o.label));
        });
    }
});

test('« root » : jamais pour un mot dont la racine est discutée ou qui s\'écrit comme sa racine', () => {
    G.poolOf(3).concat(G.poolOf(2)).forEach(w => {
        if (!G.rootEligible(w)) {
            assert.equal(G.typesFor(w).includes('root'), false, w.strong);
            assert.equal(one(w, 'root').type, 'he-fr', 'sans racine admissible, on retombe sur « que veut dire ce mot ? »');
        } else {
            assert.notEqual(w.key, w.rootKey, w.strong + ' s\'écrit comme sa racine');
            assert.ok(!/discut|lexiques y voient|origine/i.test(w.note || ''), w.strong + ' : rattachement discuté');
            assert.ok(L.family(w.root).length >= 2);
        }
    });
    // Mots dont le rattachement est signalé comme discuté : « désert » (midbar), « Torah » (jamais : sa racine est celle d'« enseigner »).
    assert.equal(G.rootEligible(byStrong('H4057')), false, 'midbar : rattachement discuté');
});

test('« value » : la valeur du mot en guématria, parmi quatre nombres', () => {
    const eligible = eligibleValue(G.poolOf(3));
    assert.ok(eligible.length >= 95, 'mots de quatre lettres au plus : ' + eligible.length);
    for (let s = 1; s <= 30; s++) {
        eligible.forEach(w => {
            const q = G.createGame({ rng: seeded(s), wordIds: [w.strong], types: { [w.strong]: 'value' } }).questions[0];
            assert.equal(q.type, 'value');
            assert.equal(q.options.length, 4);
            const values = q.options.map(o => o.value);
            assert.equal(new Set(values).size, 4, 'nombres distincts : ' + w.strong);
            values.forEach(v => assert.ok(Number.isInteger(v) && v > 0, 'nombre positif : ' + v));
            assert.equal(values[q.answer], Gem.compute(w.he, 'standard').total, w.strong);
            assert.equal(q.options[q.answer].label, String(values[q.answer]));
        });
    }
    assert.equal(G.valueOf(byStrong('H4428')), 90, 'מלך = 40 + 30 + 20');
    // Un mot de plus de quatre lettres n'a pas de question de valeur.
    const long = L.ENTRIES.find(e => G.isPlayable(e) && e.key.length > 4);
    assert.equal(G.typesFor(long).includes('value'), false);
});

test('un type impossible retombe sur « que veut dire ce mot ? »', () => {
    assert.equal(one(byStrong('H1'), 'root').type, 'he-fr');
    assert.equal(one(byStrong('H1'), 'inconnu').type, 'he-fr');
    assert.equal(one(byStrong('H1')).type, 'he-fr');
});

test('le choix adaptatif : un mot fragile reste simple, un mot su se corse', () => {
    // Un mot de quatre lettres au plus, dérivé d'une racine qui a une famille : il admet les cinq sortes (par exemple מָקוֹם, de קום).
    const w = G.poolOf(3).concat(G.poolOf(2)).find(e => G.typesFor(e).length === 5);
    assert.ok(w, 'au moins un mot admet les cinq sortes');
    assert.deepEqual(G.typesFor(w).sort(), ['fr-he', 'he-fr', 'root', 'scroll', 'value']);
    // Un mot de plus de quatre lettres (מַמְלָכָה) n'a pas de question de valeur.
    assert.deepEqual(G.typesFor(byStrong('H4467')).sort(), ['fr-he', 'he-fr', 'root', 'scroll']);
    const draw = (entry, n) => { const rng = seeded(11); const seen = {}; for (let i = 0; i < n; i++) { const t = G.pickType(w, entry, rng); seen[t] = (seen[t] || 0) + 1; } return seen; };
    assert.deepEqual(Object.keys(draw(undefined, 200)), ['he-fr'], 'un mot jamais vu');
    assert.deepEqual(Object.keys(draw({ box: 1 }, 200)), ['he-fr']);
    assert.deepEqual(Object.keys(draw({ box: 2 }, 400)).sort(), ['fr-he', 'he-fr']);
    assert.deepEqual(Object.keys(draw({ box: 3 }, 600)).sort(), ['fr-he', 'he-fr', 'root', 'scroll']);
    assert.deepEqual(Object.keys(draw({ box: 4 }, 800)).sort(), ['fr-he', 'root', 'scroll', 'value']);
    assert.deepEqual(Object.keys(draw({ box: 5 }, 800)).sort(), ['fr-he', 'root', 'scroll', 'value']);
    // Un mot sans racine admissible ne reçoit jamais de question de racine.
    const noRoot = byStrong('H1');
    const rng = seeded(2);
    for (let i = 0; i < 300; i++) assert.notEqual(G.pickType(noRoot, { box: 4 }, rng), 'root');
});

test('une partie choisit les sortes de questions d\'après la progression', () => {
    const pool = G.poolOf(3);
    const p = { v: 1, words: {} };
    pool.slice(0, 40).forEach(e => { p.words[e.strong] = { box: 4, lastReviewed: NOW - 20 * DAY, failCount: 0, successCount: 3 }; });
    const s = G.chooseSession({ progress: p, now: NOW, rng: seeded(8) });
    assert.deepEqual(Object.keys(s.types).sort(), s.wordIds.slice().sort(), 'une sorte par mot');
    s.wordIds.forEach(id => { if (!p.words[id]) assert.equal(s.types[id], 'he-fr', 'un mot nouveau reste simple'); });
    assert.ok(s.wordIds.some(id => p.words[id] && s.types[id] !== 'he-fr'), 'un mot su reçoit une question plus corsée');
    const g = G.createGame({ rng: seeded(8), wordIds: s.wordIds, types: s.types });
    assert.deepEqual(g.questions.map(q => q.type), s.wordIds.map(id => G.typesFor(byStrong(id)).includes(s.types[id]) ? s.types[id] : 'he-fr'));
});

test('le niveau « courants » se débloque à 80 % de maîtrise des mots très fréquents', () => {
    const pool = G.poolOf(3);
    const need = Math.ceil(0.8 * pool.length);
    assert.equal(need, 86);
    assert.deepEqual(G.unlockInfo(null, 3, NOW), { unlocked: true, need: 0, have: 0 });
    assert.deepEqual(G.unlockInfo(null, 2, NOW), { unlocked: false, need, have: 0 });
    const mastered = (n) => { const p = { v: 1, words: {} }; pool.slice(0, n).forEach(e => { p.words[e.strong] = { box: 4, lastReviewed: NOW, failCount: 0, successCount: 3 }; }); return p; };
    assert.equal(G.unlockInfo(mastered(need - 1), 2, NOW).unlocked, false, '85 mots : encore verrouillé');
    assert.equal(G.unlockInfo(mastered(need), 2, NOW).unlocked, true, '86 mots : débloqué');
    assert.deepEqual(G.unlockInfo(mastered(need), 2, NOW), { unlocked: true, need, have: need });
    // Des mots en boîte 3 ne comptent pas : il faut les avoir maîtrisés.
    const almost = mastered(need);
    almost.words[pool[0].strong].box = 3;
    assert.equal(G.unlockInfo(almost, 2, NOW).unlocked, false);
});

test('les textes des extensions sont dans ui/fr.json', () => {
    const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'fr.json'), 'utf8'));
    ['ask_scroll', 'ask_fr_he', 'ask_root', 'ask_value', 'family', 'value_sum', 'level_aria', 'level_3', 'level_2', 'level_locked', 'scroll', 'how_types'].forEach(k => assert.ok(fr.lexgame[k], 'lexgame.' + k));
});

test('quatre niveaux : chacun se débloque à 80 % du précédent ; le très fréquent est toujours ouvert', () => {
    assert.deepStrictEqual(G.LEVELS, [3, 2, 1, 0]);
    assert.strictEqual(G.unlockInfo({ words: {} }, 3, 0).unlocked, true);
    assert.strictEqual(G.unlockInfo({ words: {} }, 2, 0).unlocked, false);
    assert.strictEqual(G.unlockInfo({ words: {} }, 1, 0).unlocked, false);
    assert.strictEqual(G.unlockInfo({ words: {} }, 0, 0).unlocked, false);
    assert.strictEqual(G.clampLevel(undefined), 3);
    assert.strictEqual(G.clampLevel('1'), 1);
    assert.strictEqual(G.clampLevel(7), 3);
});
