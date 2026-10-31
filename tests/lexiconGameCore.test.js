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
