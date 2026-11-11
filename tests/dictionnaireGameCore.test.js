// « Mots proches » (js/dictionnaireGameCore.js) : l'extrait de définition (le terme caché), les questions à réponse certaine, la partie,
// et l'accord entre l'écran, la salle de jeux, le dictionnaire, le service worker et ui/fr.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/dictionnaireGameCore.js');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const data = JSON.parse(read('assets/dictionnaire/termes.json'));
const byId = new Map(data.termes.map(t => [t.id, t]));
const ficheOf = new Map(data.fiches.map(f => [f.id, f]));

// Un générateur déterministe : les parties de test se rejouent à l'identique.
function seeded(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const game = (mode, seed, extra) => G.createGame(Object.assign({ data, mode, rng: seeded(seed) }, extra));

test('baseName et nameVariants : la parenthèse est une autre écriture du terme', () => {
    assert.equal(G.baseName('Auge (vallée en U)'), 'Auge');
    assert.deepEqual(G.nameVariants('Plan de prévention des risques (PPR)'), ['Plan de prévention des risques', 'PPR']);
    assert.deepEqual(G.nameVariants('Plaine'), ['Plaine']);
});

test('snippet : le terme est caché, accents, casse et pluriel compris', () => {
    const term = { nom: 'Plateau', definition: "Un plateau est une surface élevée, et les plateaux calcaires se creusent de gorges. Les Plateaux de Bourgogne en sont un exemple, assez connu pour servir ici." };
    const s = G.snippet(term);
    assert.ok(s.includes(G.MASK), s);
    assert.ok(!/plateau/i.test(s.replace(/\[…\]/g, '')), s);
    const accent = { nom: 'Érosion', definition: "L'érosion est l'ensemble des processus qui enlèvent de la matière à la surface du sol, de façon lente ou brutale." };
    assert.ok(!/rosion/i.test(G.snippet(accent).replace(/\[…\]/g, '')));
});

test('snippet : un mot qui en contient un autre n\'est pas caché (« rivage » dans « rivages » oui, « plaine » dans « plainement » non)', () => {
    const t1 = { nom: 'Plaine', definition: "Cette surface se décrit plainement mais la plaine reste une notion floue pour beaucoup d'élèves de collège." };
    const s = G.snippet(t1);
    assert.ok(s.includes('plainement'), s);
    assert.ok(s.includes(G.MASK), s);
});

test('snippet : court, coupé proprement, et vide quand trop peu de chose reste', () => {
    const long = { nom: 'X', definition: 'Une définition sans fin, '.repeat(40) + '.' };
    const s = G.snippet(long);
    assert.ok(s.length <= 241 && s.endsWith('…'), s.length);
    assert.equal(G.snippet({ nom: 'Fermage', definition: 'Le fermage.' }), '');
    assert.equal(G.snippet({ nom: 'A', definition: '' }), '');
});

test('snippet : on ne coupe pas après une abréviation (« etc. »)', () => {
    const s = G.snippet({ nom: 'Y', definition: "Désigne les cours d'eau, les lacs, etc. Le terme s'étend aussi aux nappes souterraines peu profondes et aux zones humides." });
    assert.ok(s.includes('aux nappes'), s);
});

test('snippet sur tout le dictionnaire : le nom du terme n\'y figure jamais, et presque tous les termes sont jouables', () => {
    let playable = 0;
    data.termes.forEach(t => {
        const s = G.snippet(t);
        if (!s) return;
        playable += 1;
        assert.ok(s.length <= 241, t.nom);
        const base = G.norm(G.baseName(t.nom));
        if (base.length > 2) assert.ok(!(' ' + G.norm(s) + ' ').includes(' ' + base + ' '), t.nom + ' : ' + s);
    });
    assert.ok(playable >= data.termes.length - 10, playable + ' termes jouables');
});

test('createGame : dix questions, quatre propositions toutes différentes, une seule juste', () => {
    ['def', 'intrus', 'mix'].forEach(mode => {
        for (let seed = 1; seed <= 15; seed++) {
            const g = game(mode, seed);
            assert.equal(g.questions.length, G.ROUNDS, mode);
            g.questions.forEach(q => {
                assert.equal(q.options.length, G.CHOICES);
                assert.equal(new Set(q.options.map(o => o.id)).size, G.CHOICES);
                // Aucun nom en double (hors parenthèse) : une seule proposition peut convenir.
                assert.equal(new Set(q.options.map(o => G.norm(G.baseName(o.label)))).size, G.CHOICES, JSON.stringify(q.options));
                assert.ok(q.answer >= 0 && q.answer < G.CHOICES);
            });
        }
    });
});

test('« def » : la bonne réponse est le terme, les fausses pistes viennent de sa fiche puis de son domaine, la définition cache le terme', () => {
    for (let seed = 1; seed <= 20; seed++) {
        game('def', seed).questions.forEach(q => {
            assert.equal(q.type, 'def');
            const term = byId.get(q.termId);
            assert.equal(q.options[q.answer].id, term.id);
            assert.equal(q.prompt, G.snippet(term));
            const dom = ficheOf.get(term.fiche).domaine;
            q.options.forEach(o => assert.equal(ficheOf.get(byId.get(o.id).fiche).domaine, dom, 'même domaine'));
            // Tous les termes proches disponibles passent avant les termes d'une autre fiche.
            // Les homonymes du terme (« Régionalisation (économie) » pour « Régionalisation (géographie) ») sont écartés : plusieurs réponses conviendraient.
            const near = new Set(data.termes.filter(t => t.fiche === term.fiche && t.id !== term.id && G.norm(G.baseName(t.nom)) !== G.norm(G.baseName(term.nom)))
                .map(t => G.norm(G.baseName(t.nom))));
            const shown = q.options.filter(o => byId.get(o.id).fiche === term.fiche && o.id !== term.id).length;
            assert.equal(shown, Math.min(near.size, 3), 'les termes proches d\'abord');
        });
    }
});

test('« intrus » : trois termes d\'une même fiche, un quatrième d\'une autre fiche du même domaine', () => {
    for (let seed = 1; seed <= 20; seed++) {
        game('intrus', seed).questions.forEach(q => {
            assert.equal(q.type, 'intrus');
            const odd = q.options[q.answer];
            assert.equal(odd.id, q.intrusId);
            const rest = q.options.filter(o => o.id !== odd.id).map(o => byId.get(o.id));
            assert.ok(rest.every(t => t.fiche === q.fiche), 'les trois restent dans la fiche');
            assert.notEqual(byId.get(odd.id).fiche, q.fiche);
            assert.equal(ficheOf.get(byId.get(odd.id).fiche).domaine, ficheOf.get(q.fiche).domaine, 'même domaine');
        });
    }
});

test('« mix » alterne les deux sortes ; une partie ne repose jamais deux fois le même terme ou la même fiche', () => {
    const g = game('mix', 5);
    assert.deepEqual(g.questions.map(q => q.type), ['def', 'intrus', 'def', 'intrus', 'def', 'intrus', 'def', 'intrus', 'def', 'intrus']);
    for (let seed = 1; seed <= 10; seed++) {
        const qs = game('mix', seed).questions;
        const defs = qs.filter(q => q.type === 'def').map(q => q.termId);
        const intrus = qs.filter(q => q.type === 'intrus').map(q => q.fiche);
        assert.equal(new Set(defs).size, defs.length);
        assert.equal(new Set(intrus).size, intrus.length);
    }
});

test('le domaine choisi borne les questions ; un domaine trop petit donne une partie plus courte, jamais une erreur', () => {
    const dom = data.domaines[0].id;
    const g = game('def', 3, { domaine: dom });
    g.questions.forEach(q => assert.equal(ficheOf.get(byId.get(q.termId).fiche).domaine, dom));
    const tiny = G.createGame({ data: { termes: data.termes.slice(0, 2), fiches: data.fiches, domaines: data.domaines }, mode: 'intrus', rng: seeded(2) });
    assert.equal(tiny.questions.length, 0);
    assert.equal(G.question(tiny), null);
    assert.deepEqual(G.answer(tiny, 0), []);
});

test('à graine égale, la partie est la même ; deux graines donnent deux parties', () => {
    assert.deepEqual(game('mix', 11).questions, game('mix', 11).questions);
    assert.notDeepEqual(game('mix', 11).questions, game('mix', 12).questions);
});

test('answer / next : 100 points par bonne réponse, une seule réponse par question, « done » à la fin', () => {
    const g = game('def', 4);
    assert.deepEqual(G.answer(g, 99), []);
    assert.deepEqual(G.next(g), [], 'pas de suite sans réponse');
    for (let i = 0; i < g.questions.length; i++) {
        const q = G.question(g);
        const wrongChoice = (q.answer + 1) % G.CHOICES;
        const choice = i % 2 ? wrongChoice : q.answer;
        assert.deepEqual(G.answer(g, choice), [i % 2 ? 'wrong' : 'right']);
        assert.deepEqual(G.answer(g, q.answer), [], 'déjà résolue');
        const ev = G.next(g);
        assert.deepEqual(ev, [i === g.questions.length - 1 ? 'done' : 'next']);
    }
    assert.equal(g.found, 5);
    assert.equal(g.score, 5 * G.POINTS);
});

test('feedback : le critère et le piège de la fiche, la définition ou les termes proches', () => {
    const def = game('def', 6);
    const q = G.question(def);
    const fb = G.feedback(def, q);
    assert.equal(fb.title, byId.get(q.termId).nom);
    assert.equal(fb.text, byId.get(q.termId).definition);
    assert.equal(fb.critere, ficheOf.get(q.fiche).critere);
    assert.ok(fb.group.includes(fb.title));
    const intr = game('intrus', 6);
    const qi = G.question(intr);
    const fi = G.feedback(intr, qi);
    assert.equal(fi.title, qi.options[qi.answer].label);
    assert.equal(fi.group.length, 3);
    assert.ok(!fi.group.includes(fi.title));
    assert.equal(fi.text, ficheOf.get(qi.intrusFiche).titre);
    assert.ok(fi.critere.length > 0);
});

test('l\'écran, la salle de jeux, le dictionnaire et le service worker sont d\'accord', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    ['js/dictionnaireGameCore.js', 'js/app/dictionnaire-game.js'].forEach(f => {
        assert.ok(html.includes('<script src="' + f + '">'), f + ' dans index.html');
        assert.ok(sw.includes("'./" + f + "'"), f + ' dans sw.js');
    });
    const at = f => html.indexOf('<script src="' + f + '">');
    assert.ok(at('js/dictionnaireCore.js') > 0 && at('js/dictionnaireCore.js') < at('js/dictionnaireGameCore.js')
        && at('js/dictionnaireGameCore.js') < at('js/app/dictionnaire-game.js') && at('js/app/dictionnaire.js') < at('js/app/dictionnaire-game.js'), 'ordre des scripts');
    assert.ok(html.includes('id="screen-dictgame"') && html.includes('id="arcade-best-dictgame"')
        && html.includes("openDictionaryGame('screen-arcade')") && html.includes("openDictionaryGame('screen-tool-dictionary')"));
    ['dictgame-status', 'dictgame-setup', 'dictgame-play', 'dictgame-over', 'dictgame-modes', 'dictgame-domain', 'dictgame-prompt', 'dictgame-options',
        'dictgame-feedback', 'dictgame-feedback-title', 'dictgame-feedback-body', 'dictgame-next', 'dictgame-start', 'dictgame-best', 'dictgame-loading',
        'dictgame-mode-desc', 'dictgame-question', 'dictgame-over-text'].forEach(id => assert.ok(html.includes('id="' + id + '"'), id));
    assert.match(read('js/app/arcade.js'), /arcade-best-dictgame/);
});

test('les textes du jeu existent tous dans ui/fr.json', () => {
    const ui = JSON.parse(read('ui/fr.json'));
    const used = new Set();
    for (const f of ['index.html', 'js/app/dictionnaire-game.js']) {
        for (const m of read(f).matchAll(/(?:data-i18n(?:-attr)?="(?:[a-z-]+:)?|t\(')dictgame\.([a-z_]+)(?=["'])/g)) { if (!m[1].endsWith('_')) used.add(m[1]); }
    }
    G.MODES.forEach(m => { used.add('mode_' + m); used.add('mode_desc_' + m); });
    assert.ok(used.size > 20, used.size + ' clés');
    used.forEach(k => assert.ok(typeof ui.dictgame[k] === 'string' && ui.dictgame[k].length > 0, 'dictgame.' + k + ' manque dans ui/fr.json'));
    ['play', 'replay', 'best', 'no_best', 'over'].forEach(k => assert.ok(ui.arcade[k], 'arcade.' + k));
});
