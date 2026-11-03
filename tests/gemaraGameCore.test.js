// « Mots de la Guémara » (js/gemaraGameCore.js) : les cartes, des questions à réponse certaine, la progression à répétition espacée, les sessions,
// la synchronisation avec le compte, et l'accord entre le moteur, l'écran, les textes et le service worker. Pur, sans navigateur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/gemaraGameCore.js');
const D = require('../js/gemaraCore.js');
const { mergeSyncableStates, GEMARA_KEY } = require('../js/storage.js');
const Arcade = require('../js/arcadeCore.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const DAY = 86400000;

// Un générateur pseudo-aléatoire déterministe (mulberry32), pour que les tirages soient reproductibles.
function seeded(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('les cartes : un mot, une abréviation ou un sage, un identifiant stable et unique', () => {
    const all = G.cards('all');
    // Les sigles qui désignent plusieurs maîtres (ר״י…) ne sont pas des cartes : pas de bonne réponse unique.
    assert.equal(all.length, D.ENTRIES.length + D.ABBREVIATIONS.filter(a => !a.ambiguous).length + D.SAGES.length);
    assert.equal(G.cards('words').length, D.ENTRIES.length);
    assert.equal(G.cards('abbr').length, D.ABBREVIATIONS.filter(a => !a.ambiguous).length);
    assert.equal(G.cards('sages').length, D.SAGES.length);
    const ids = new Set();
    all.forEach(c => {
        assert.match(c.id, /^[was]:[א-ת]+$/, c.id);
        assert.ok(!ids.has(c.id), 'identifiant en double : ' + c.id);
        ids.add(c.id);
        assert.equal(G.cardById(c.id), c);
    });
    assert.equal(G.cardById('w:xyz'), null);
    assert.equal(G.cardById('s:' + D.sageByName('Rabbi Akiva').key).ref.name, 'Rabbi Akiva');
});

test('les cartes : l\'essentiel passe avant le reste, à priorité égale l\'ordre du dictionnaire', () => {
    const all = G.cards('all');
    const pri = all.map(c => c.priority);
    assert.deepEqual(pri.slice().sort((a, b) => a - b), pri, 'rangées par priorité');
    const firstWords = all.filter(c => c.kind === 'w' && c.priority === 1);
    assert.ok(firstWords.length > 5);
    assert.equal(firstWords[0].ref.he, D.ENTRIES.find(e => e.tier === 1).he);
});

test('les questions : pour chaque carte et chaque sorte, une seule bonne réponse et des propositions toutes différentes', () => {
    let n = 0;
    G.cards('all').forEach(c => {
        G.typesFor(c).forEach(type => {
            for (let rep = 0; rep < 12; rep++) {
                const q = G.createGame({ cardIds: [c.id], types: { [c.id]: type }, rng: seeded(c.order * 100 + rep) }).questions[0];
                n++;
                assert.equal(q.type, type);
                const labels = q.options.map(o => o.label);
                assert.equal(new Set(labels).size, labels.length, c.id + ' ' + type + ' : propositions en double ' + labels.join(' | '));
                assert.equal(q.options.length, type === 'sage-era' ? D.SAGE_GROUPS.length : G.CHOICES, c.id + ' ' + type);
                const expected = type === 'ar-fr' || type === 'sigle-fr' || type === 'sage-name' ? G.labelOf(c) : type === 'sage-era' ? c.ref.grp : G.hebrewOf(c);
                assert.equal(q.options[q.answer].label, expected, c.id + ' ' + type + ' : la bonne réponse');
            }
        });
    });
    assert.ok(n > 2000, 'questions simulées : ' + n);
});

test('les questions : aucune mauvaise réponse ne partage une traduction avec la bonne (mots et abréviations)', () => {
    ['w', 'a'].forEach(kind => {
        G.cards('all').filter(c => c.kind === kind).forEach(c => {
            for (let rep = 0; rep < 15; rep++) {
                const rng = seeded(c.order * 7 + rep);
                G.distractors(c, rng, 3, G.labelOf).forEach(d => assert.ok(!G.overlaps(c, d), c.id + ' et ' + d.id + ' partagent une traduction'));
            }
        });
    });
    // Un exemple connu : « pourquoi ? » est à la fois la seconde traduction de מַאי טַעְמָא et la première de אֲמַאי : jamais ensemble.
    const mt = G.cardById('w:' + D.ENTRIES.find(e => e.he === 'מַאי טַעְמָא').key);
    const am = G.cardById('w:' + D.ENTRIES.find(e => e.he === 'אֲמַאי').key);
    assert.ok(G.overlaps(mt, am));
    for (let rep = 0; rep < 60; rep++) {
        const ids = G.distractors(mt, seeded(rep), 3, G.labelOf).map(c => c.id);
        assert.ok(!ids.includes(am.id), 'אֲמַאי proposé avec מַאי טַעְמָא');
    }
});

test('les questions : le libellé reçoit une seconde traduction quand la première est partagée', () => {
    const firsts = {};
    G.cards('words').forEach(c => { const k = c.ref.fr[0]; (firsts[k] = firsts[k] || []).push(c); });
    Object.keys(firsts).filter(k => firsts[k].length > 1).forEach(k => firsts[k].forEach(c => {
        if (c.ref.fr.length > 1) assert.equal(G.labelOf(c), c.ref.fr[0] + ', ' + c.ref.fr[1], c.id);
    }));
    const labels = G.cards('words').map(G.labelOf);
    // Les libellés d'un même genre peuvent coïncider seulement si les cartes se recoupent (elles ne sont alors jamais proposées ensemble).
    const seen = {};
    G.cards('words').forEach(c => { const l = G.labelOf(c); if (seen[l]) assert.ok(G.overlaps(seen[l], c), l + ' : libellé partagé sans recoupement'); seen[l] = c; });
    assert.ok(labels.length > 0);
});

test('les questions : l\'époque d\'un sage a une réponse par groupe, dans l\'ordre chronologique', () => {
    const rabbi = G.cards('sages').find(c => c.ref.name === 'Rabbi Akiva');
    const q = G.createGame({ cardIds: [rabbi.id], types: { [rabbi.id]: 'sage-era' } }).questions[0];
    assert.deepEqual(q.options.map(o => o.label), D.SAGE_GROUPS);
    assert.ok(q.options.every(o => o.lang === 'grp'));
    assert.equal(q.options[q.answer].label, 'tannaim');
    assert.equal(q.shown, 'Rabbi Akiva');
    assert.equal(q.shownLang, 'fr');
    const rav = G.cards('sages').find(c => c.ref.name === 'Abayé');
    assert.equal(G.createGame({ cardIds: [rav.id], types: { [rav.id]: 'sage-era' } }).questions[0].options[3].label, 'amoraim_babylonie');
    assert.equal(D.SAGE_GROUPS[0], 'zougot', 'les maîtres d\'avant les Tannaïm viennent en premier');
});

test('les questions : un sage « qui est-ce ? » montre son nom hébreu, et les fausses pistes sont d\'abord de la même époque', () => {
    const c = G.cards('sages').find(x => x.ref.name === 'Rabbi Akiva');
    const q = G.createGame({ cardIds: [c.id], types: { [c.id]: 'sage-name' }, rng: seeded(3) }).questions[0];
    assert.equal(q.shown, 'רַבִּי עֲקִיבָא');
    assert.equal(q.shownLang, 'he');
    q.options.forEach(o => assert.equal(o.lang, 'fr'));
    // Les quinze Tannaïm au moins suffisent à trois fausses pistes de même époque.
    q.options.forEach((o, i) => { if (i !== q.answer) assert.equal(D.sageByName(o.label).grp, 'tannaim', o.label); });
});

test('la sorte de question suit la boîte : une carte fragile reste à la première, une carte sue passe à la suivante', () => {
    const w = G.cards('words')[0], a = G.cards('abbr')[0], s = G.cards('sages')[0];
    for (let i = 0; i < 30; i++) {
        const rng = seeded(i);
        assert.equal(G.pickType(w, null, rng), 'ar-fr');
        assert.equal(G.pickType(a, { box: 1 }, rng), 'sigle-fr');
        assert.equal(G.pickType(s, { box: 1 }, rng), 'sage-name');
        assert.ok(G.TYPES_OF_KIND.w.includes(G.pickType(w, { box: 3 }, rng)));
    }
    const count = (card, box, want) => { let n = 0; for (let i = 0; i < 400; i++) if (G.pickType(card, { box }, seeded(i * 13 + 1)) === want) n++; return n; };
    assert.ok(count(w, 2, 'fr-ar') > 100 && count(w, 2, 'ar-fr') > 100, 'boîte 2 : les deux');
    assert.ok(count(w, 4, 'fr-ar') > count(w, 4, 'ar-fr'), 'boîte 4 : surtout la question en français');
    assert.ok(count(s, 4, 'sage-era') > count(s, 4, 'sage-name'), 'un sage su : son époque');
});

test('la progression : ce qui est abîmé est écarté, les boîtes bornées', () => {
    const p = G.normalizeProgress({ v: 1, cards: {
        'w:מאי': { box: 3, lastReviewed: 5000, failCount: 1, successCount: 2 },
        'a:קו': { box: 99, lastReviewed: -4, failCount: 'x', successCount: 2.9 },
        'H430': { box: 2 }, 'w:abc': { box: 2 }, 's:רב': null, 'z:רב': { box: 1 }
    } });
    assert.deepEqual(Object.keys(p.cards).sort(), ['a:קו', 'w:מאי'].sort());
    assert.equal(p.cards['a:קו'].box, 5);
    assert.equal(p.cards['a:קו'].lastReviewed, 0);
    assert.equal(p.cards['a:קו'].failCount, 0);
    assert.equal(p.cards['a:קו'].successCount, 2);
    assert.deepEqual(G.normalizeProgress(null), { v: 1, cards: {} });
    assert.deepEqual(G.normalizeProgress('x'), { v: 1, cards: {} });
});

test('la mémoire : un échec remet en boîte 1, une réussite à l\'échéance monte, une réussite avant l\'échéance ne change rien', () => {
    const id = G.cards('words')[0].id;
    const t0 = 1_700_000_000_000;
    let p = G.recordResult(null, id, true, t0);
    assert.equal(p.cards[id].box, 2);
    p = G.recordResult(p, id, true, t0 + 60_000);           // quelques minutes plus tard : pas encore à échéance
    assert.equal(p.cards[id].box, 2);
    p = G.recordResult(p, id, true, t0 + 5 * DAY);
    assert.equal(p.cards[id].box, 3);
    p = G.recordResult(p, id, false, t0 + 20 * DAY);
    assert.equal(p.cards[id].box, 1);
    assert.equal(G.isMastered({ box: 3 }), false);
    assert.equal(G.isMastered({ box: 4 }), true);
    assert.equal(G.isMastered(undefined), false);
});

test('le bilan : cartes maîtrisées, en cours, jamais vues, à réviser', () => {
    const now = 1_700_000_000_000;
    const [a, b, c] = G.cards('words');
    const progress = { v: 1, cards: {
        [a.id]: { box: 4, lastReviewed: now - 20 * DAY, failCount: 0, successCount: 3 },
        [b.id]: { box: 2, lastReviewed: now - 5 * DAY, failCount: 0, successCount: 1 },
        [c.id]: { box: 2, lastReviewed: now - 3600_000, failCount: 0, successCount: 1 }
    } };
    const s = G.summary(progress, 'words', now);
    assert.equal(s.total, D.ENTRIES.length);
    assert.equal(s.mastered, 1);
    assert.equal(s.learning, 2);
    assert.equal(s.unseen, D.ENTRIES.length - 3);
    assert.equal(s.due, 2, 'la carte révisée il y a une heure n\'est pas due');
    assert.equal(G.summary(progress, 'abbr', now).mastered, 0, 'une autre section est vide');
    assert.equal(G.summary({}, 'all', now).total, G.cards('all').length);
});

test('une première partie : dix cartes nouvelles, l\'essentiel d\'abord, aucune sorte de question avancée', () => {
    const s = G.chooseSession({ progress: {}, section: 'all', rng: seeded(1) });
    assert.equal(s.cardIds.length, 10);
    assert.equal(new Set(s.cardIds).size, 10);
    assert.equal(s.fresh, 10);
    assert.equal(s.due, 0);
    s.cardIds.forEach(id => assert.equal(G.cardById(id).priority <= 2, true, id + ' : de l\'essentiel'));
    s.cardIds.forEach(id => assert.equal(s.types[id], G.TYPES_OF_KIND[G.cardById(id).kind][0]));
});

test('une partie mêle, par priorité : à réviser, au moins deux nouvelles, puis des cartes à renforcer', () => {
    const now = 1_700_000_000_000;
    const words = G.cards('words');
    const due = {}, resting = {};
    words.slice(0, 12).forEach(c => { due[c.id] = { box: 2, lastReviewed: now - 10 * DAY, failCount: 0, successCount: 1 }; });
    words.slice(12, 16).forEach(c => { resting[c.id] = { box: 3, lastReviewed: now - 3600_000, failCount: 0, successCount: 2 }; });
    // Douze cartes à réviser, dix places : huit à réviser, mais deux places gardées aux nouvelles.
    let s = G.chooseSession({ progress: { v: 1, cards: due }, section: 'words', now, rng: seeded(2) });
    assert.equal(s.cardIds.length, 10);
    assert.equal(s.cardIds.filter(id => due[id]).length, 8);
    assert.equal(s.fresh, 2);
    // Rien à réviser : cinq cartes nouvelles, les quatre déjà vues complètent, et la place qui reste va encore à une carte nouvelle.
    s = G.chooseSession({ progress: { v: 1, cards: resting }, section: 'words', now, rng: seeded(3) });
    assert.equal(s.cardIds.length, 10);
    assert.equal(s.extra, 4);
    assert.equal(s.fresh, 6);
    assert.equal(s.cardIds.filter(id => resting[id]).length, 4);
    // Une section épuisée : plus de place pour les nouvelles que le nombre de cartes.
    const all = {};
    G.cards('sages').forEach(c => { all[c.id] = { box: 4, lastReviewed: now - 20 * DAY, failCount: 0, successCount: 3 }; });
    s = G.chooseSession({ progress: { v: 1, cards: all }, section: 'sages', now, rng: seeded(4) });
    assert.equal(s.cardIds.length, 10);
    assert.equal(s.fresh, 0);
});

test('une partie : dix questions, 100 points par bonne réponse, la fin est signalée', () => {
    const session = G.chooseSession({ progress: {}, section: 'all', rng: seeded(5) });
    const g = G.createGame({ section: 'all', cardIds: session.cardIds, types: session.types, rng: seeded(6) });
    assert.equal(g.questions.length, 10);
    assert.equal(G.answer(g, 0).length, 1);
    assert.deepEqual(G.answer(g, 1), [], 'une seule réponse par question');
    assert.deepEqual(G.answer(g, 99), [], 'hors limites');
    let done = [];
    for (let i = 0; i < 10; i++) {
        if (i) { const q = G.question(g); G.answer(g, q.answer); }
        done = G.next(g);
    }
    assert.deepEqual(done, ['done']);
    assert.ok(g.over);
    assert.equal(g.results.length, 10);
    assert.equal(g.score, g.found * G.POINTS);
    assert.deepEqual(G.next(g), []);
    assert.equal(G.createGame({ section: 'xyz', rng: seeded(1) }).section, 'all', 'section inconnue : tout');
});

test('la synchronisation avec le compte : la révision la plus récente de chaque carte gagne', () => {
    assert.equal(GEMARA_KEY, 'historiaxe_gemara_v1');
    const phone = { v: 1, cards: {
        'w:מאי': { box: 3, lastReviewed: 2000, failCount: 0, successCount: 3 },
        'a:מט': { box: 1, lastReviewed: 9000, failCount: 2, successCount: 1 }
    } };
    const laptop = { v: 1, cards: {
        'w:מאי': { box: 2, lastReviewed: 1000, failCount: 0, successCount: 2 },
        'a:מט': { box: 4, lastReviewed: 5000, failCount: 0, successCount: 5 },
        's:רב': { box: 2, lastReviewed: 1500, failCount: 0, successCount: 1 }
    } };
    const merged = mergeSyncableStates({ [GEMARA_KEY]: phone }, { [GEMARA_KEY]: laptop })[GEMARA_KEY];
    assert.equal(merged.cards['w:מאי'].box, 3, 'le téléphone a révisé plus récemment');
    assert.equal(merged.cards['a:מט'].box, 1, 'le téléphone a raté plus récemment : la carte repasse en boîte 1');
    assert.equal(merged.cards['s:רב'].box, 2, 'une carte connue d\'un seul appareil est conservée');
    assert.deepEqual(mergeSyncableStates({ [GEMARA_KEY]: laptop }, { [GEMARA_KEY]: phone })[GEMARA_KEY], merged, 'même fusion dans les deux sens');
});

test('la progression est dans les clés synchronisées, effacée à la réinitialisation, et le meilleur score a sa clé', () => {
    const storage = read('js/storage.js');
    assert.match(storage, /const SYNC_KEYS = \[[^\]]*GEMARA_KEY/);
    assert.match(storage, /localStorage\.removeItem\(GEMARA_KEY\)/);
    assert.match(storage, /localStorage\.removeItem\(GEMARA_PREFS_KEY\)/);
    assert.match(storage, /function gemaraRecord\(/);
    assert.match(read('js/app/arcade.js'), /'lexicon', 'gemara'(, 'transmission')?\]/);
    assert.equal(Arcade.normalizeBest({ gemara: 700.9 }).gemara, 700);
    assert.equal(Arcade.normalizeBest(null).gemara, 0);
    assert.equal(Arcade.recordBest({}, 'gemara', 300).gemara, 300);
    assert.equal(Arcade.recordBest({ gemara: 500 }, 'gemara', 300).gemara, 500);
});

test('l\'écran, la salle de jeux, le dictionnaire et le service worker sont d\'accord', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    ['js/gemaraGameCore.js', 'js/app/gemara-game.js'].forEach(f => {
        assert.ok(html.includes('<script src="' + f + '">'), f + ' dans index.html');
        assert.ok(sw.includes("'./" + f + "'"), f + ' dans sw.js');
    });
    const at = (f) => html.indexOf('<script src="' + f + '">');
    assert.ok(at('js/gemaraCore.js') > 0 && at('js/gemaraCore.js') < at('js/gemaraGameCore.js') && at('js/gemaraGameCore.js') < at('js/app/gemara-game.js'), 'ordre des scripts');
    assert.ok(html.includes('id="screen-gemgame"') && html.includes('id="arcade-best-gemara"') && html.includes("openGemaraGame('screen-arcade')") && html.includes("openGemaraGame('screen-tool-gemara')"));
    ['gemgame-status', 'gemgame-setup', 'gemgame-play', 'gemgame-over', 'gemgame-options', 'gemgame-word', 'gemgame-feedback', 'gemgame-sections'].forEach(id => assert.ok(html.includes('id="' + id + '"'), id));
});

test('les textes du jeu existent tous dans ui/fr.json', () => {
    const ui = JSON.parse(read('ui/fr.json'));
    const used = new Set();
    for (const f of ['index.html', 'js/app/gemara-game.js']) {
        for (const m of read(f).matchAll(/(?:data-i18n(?:-attr)?="(?:[a-z-]+:)?|t\(')gemgame\.([a-z_]+)(?=["'])/g)) { if (!m[1].endsWith('_')) used.add(m[1]); }
    }
    G.TYPES.forEach(ty => used.add('ask_' + ty.replace('-', '_')));
    ['all', 'words', 'abbr', 'sages'].forEach(s => used.add('section_' + s));
    assert.ok(used.size > 20);
    used.forEach(k => assert.ok(typeof ui.gemgame[k] === 'string' && ui.gemgame[k].length > 0, 'gemgame.' + k + ' manque dans ui/fr.json'));
    assert.equal(ui.gemgame.title, 'Mots de la Guémara');
});

test('le jeu : les sigles ambigus n\'y sont pas, les sigles d\'un seul maître y sont, avec des fausses pistes du même genre', () => {
    const cards = G.cards('abbr');
    ['ר״י', 'ר״א', 'ר״ג', 'ר״ח'].forEach(sg => assert.ok(!cards.some(c => c.ref.sigle === sg), sg + ' ne doit pas être une carte'));
    const akiva = cards.find(c => c.ref.sigle === 'ר״ע');
    assert.ok(akiva, 'ר״ע est une carte');
    assert.equal(G.labelOf(akiva), 'Rabbi Akiva');
    // Les fausses pistes d'un sigle de maître sont d'abord d'autres maîtres : la bonne réponse ne se devine pas à son nom propre.
    for (let rep = 0; rep < 40; rep++) {
        const q = G.createGame({ cardIds: [akiva.id], types: { [akiva.id]: 'sigle-fr' }, rng: seeded(rep) }).questions[0];
        assert.equal(q.shown, 'ר״ע');
        q.options.forEach(o => assert.ok(D.sageByName(o.label), 'une fausse piste qui n\'est pas un maître : ' + o.label));
    }
    // Et l'inverse : un sigle ordinaire n'a pas de maître parmi ses fausses pistes tant qu'il y a assez d'abréviations ordinaires.
    const ordinary = cards.find(c => c.ref.sigle === 'מ״ט');
    for (let rep = 0; rep < 40; rep++) {
        const q = G.createGame({ cardIds: [ordinary.id], types: { [ordinary.id]: 'sigle-fr' }, rng: seeded(rep) }).questions[0];
        q.options.forEach(o => assert.ok(!D.sageByName(o.label), 'un maître parmi les fausses pistes de מ״ט : ' + o.label));
    }
});

test('le jeu : l\'époque d\'un sage propose les quatre groupes, Zougot compris', () => {
    const chemaya = G.cards('sages').find(c => c.ref.name === 'Chémaya');
    const q = G.createGame({ cardIds: [chemaya.id], types: { [chemaya.id]: 'sage-era' } }).questions[0];
    assert.deepEqual(q.options.map(o => o.label), ['zougot', 'tannaim', 'amoraim_israel', 'amoraim_babylonie']);
    assert.equal(q.options[q.answer].label, 'zougot');
});

test('les quasi-synonymes ne sont jamais proposés ensemble : une traduction qui en contient une autre compte comme un recoupement', () => {
    const word = (he) => G.cards('words').find(c => c.ref.he === he);
    const pairs = [['מִנָּלַן', 'מִנַּיִן'], ['אֲפִילּוּ', 'אַף'], ['נַמִּי', 'אַף'], ['טַעְמָא', 'מַאי טַעְמָא'], ['מָר', 'רַבִּי'], ['בְּרָם', 'אֲבָל'], ['אִינִישׁ', 'גַּבְרָא']];
    pairs.forEach(([a, b]) => {
        assert.ok(word(a) && word(b), a + ' et ' + b + ' sont des mots du dictionnaire');
        assert.ok(G.overlaps(word(a), word(b)), a + ' et ' + b + ' se recoupent');
        for (let rep = 0; rep < 40; rep++) {
            ['ar-fr', 'fr-ar'].forEach(type => {
                const q = G.createGame({ cardIds: [word(a).id], types: { [word(a).id]: type }, rng: seeded(rep) }).questions[0];
                const labels = q.options.map((o, i) => i === q.answer ? null : o.label);       // les fausses pistes seulement
                assert.ok(!labels.includes(type === 'ar-fr' ? G.labelOf(word(b)) : G.hebrewOf(word(b))), b + ' proposé avec ' + a);
            });
        }
    });
    // Des mots-outils isolés (« que », « il ») ne suffisent pas à recouper deux cartes qui n'ont rien de commun.
    assert.ok(!G.overlaps(word('מַאי'), word('תֵּיקוּ')), '« que ? » ne recoupe pas « que cela reste sans réponse »');
    // Chaque carte garde assez de fausses pistes : il en faut trois, et il en reste des dizaines.
    ['words', 'abbr'].forEach(section => {
        const all = G.cards(section);
        all.forEach(c => assert.ok(all.filter(x => x.id !== c.id && !G.overlaps(c, x)).length >= 20, c.id + ' manque de fausses pistes'));
    });
});
