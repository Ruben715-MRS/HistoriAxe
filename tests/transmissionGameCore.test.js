// « Maîtres et élèves » (js/transmissionGameCore.js) : des questions à réponse certaine sur la chaîne de transmission (js/transmissionCore.js), la partie, et le
// branchement (index.html, service worker, arcade, textes).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../js/transmissionCore.js');
const G = require('../js/transmissionGameCore.js');

const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

// Un générateur pseudo-aléatoire reproductible.
function seeded(seed) {
    let x = seed >>> 0;
    return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
}
const sure = e => !e.doubt && ['maitre', 'second', 'pere', 'beaupere'].includes(e.kind);

test('il y a de quoi jouer dans chaque section, et « Pirké Avot » ne sort pas du traité', () => {
    G.SECTIONS.forEach(s => {
        assert.ok(G.whoSubjects(s).length >= 10, s + ' : trop peu de questions « maître »');
        assert.ok(G.intrusSubjects(s).length >= 2, s + ' : trop peu de questions « intrus »');
    });
    assert.ok(G.sagesOf('avot').every(p => !p.more));
    assert.ok(G.sagesOf('tannaim').every(p => p.grp.indexOf('amoraim') !== 0));
    assert.ok(G.sagesOf('tannaim').length > G.sagesOf('avot').length && G.sagesOf('all').length > G.sagesOf('tannaim').length);
});

test('mille parties simulées : une seule bonne réponse, toujours certaine (maître : fausses pistes venues après ; intrus : jamais un élève possible)', () => {
    let count = 0;
    G.SECTIONS.forEach((section, si) => {
        for (let n = 0; n < 350; n++) {
            const rng = seeded(1000 * si + n + 1);
            const g = G.createGame({ section, rng });
            assert.equal(g.questions.length, G.ROUNDS);
            assert.equal(new Set(g.questions.map(q => q.id)).size, g.questions.length, 'un même sujet posé deux fois');
            g.questions.forEach(q => {
                count++;
                assert.equal(q.options.length, G.CHOICES);
                assert.equal(new Set(q.options.map(o => o.label)).size, G.CHOICES, 'deux propositions de même nom');
                const subject = q.subject;
                const inSec = p => G.sagesOf(section).includes(p);
                assert.ok(inSec(subject));
                q.options.forEach(o => assert.ok(inSec(T.byId(o.id)), o.id + ' hors section'));
                if (q.type === 'who') {
                    const right = T.byId(q.options[q.answer].id);
                    assert.ok(T.mastersOf(subject.id).some(e => e.from === right.id && sure(e)), 'la bonne réponse n\'est pas un maître sûr');
                    q.options.forEach((o, i) => {
                        if (i === q.answer) return;
                        const p = T.byId(o.id);
                        assert.ok(p.row > subject.row, o.id + ' pourrait être un maître de ' + subject.id);
                        assert.ok(!T.mastersOf(subject.id).some(e => e.from === p.id));
                    });
                } else {
                    assert.equal(q.type, 'intrus');
                    const intrus = T.byId(q.options[q.answer].id);
                    assert.ok(intrus.row <= subject.row, intrus.id + ' pourrait être un élève de ' + subject.id);
                    assert.ok(!T.studentsOf(subject.id).some(e => e.to === intrus.id));
                    q.options.forEach((o, i) => {
                        if (i === q.answer) return;
                        assert.ok(T.studentsOf(subject.id).some(e => e.to === o.id && sure(e)), o.id + ' n\'est pas un élève sûr de ' + subject.id);
                    });
                }
            });
        }
    });
    assert.equal(count, 3 * 350 * G.ROUNDS);
});

test('une partie : dix questions, 100 points par bonne réponse, fin, et rien ne se passe en double', () => {
    const g = G.createGame({ section: 'all', rng: seeded(7) });
    assert.deepEqual(G.answer(g, 9), []);
    for (let i = 0; i < G.ROUNDS; i++) {
        const q = G.question(g);
        assert.deepEqual(G.next(g), [], 'on ne passe pas sans avoir répondu');
        assert.deepEqual(G.answer(g, i % 2 ? q.answer : (q.answer + 1) % G.CHOICES), [i % 2 ? 'right' : 'wrong']);
        assert.deepEqual(G.answer(g, q.answer), [], 'une seule réponse par question');
        const done = G.next(g);
        assert.deepEqual(done, i === G.ROUNDS - 1 ? ['done'] : []);
    }
    assert.equal(g.found, 5);
    assert.equal(g.score, 500);
    assert.ok(g.over);
});

test('les questions « intrus » ne dépassent pas quatre par partie, et la fiche garde les liens (source, lien discuté)', () => {
    const g = G.createGame({ section: 'all', rng: seeded(3) });
    assert.ok(g.questions.filter(q => q.type === 'intrus').length <= 4);
    const who = G.makeWho('all', T.byId('hanina_dossa'), seeded(1));
    assert.ok(who.masters.length > 0 && who.masters.every(m => m.src && m.fr));
    const intrus = G.makeIntrus('all', T.byId('akiva'), seeded(1));
    assert.ok(intrus.students.some(s => s.id === 'meir') && intrus.intrus);
    // Un lien discuté n'est jamais la bonne réponse : Ben Bag Bag n'a pour seul lien que Hillel, discuté.
    assert.ok(!G.whoSubjects('all').some(s => s.id === 'ben_bagbag'));
    assert.ok(!G.whoSubjects('all').some(s => s.id === 'gamliel_ancien'), 'lien de famille seul : pas une question');
});

test('le jeu est branché : scripts, écran, carte de la salle de jeux, meilleur score, préférences, textes', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    ['js/transmissionCore.js', 'js/transmissionGameCore.js', 'js/app/transmission-game.js'].forEach(f => {
        assert.ok(html.includes(`<script src="${f}">`), f + ' dans index.html');
        assert.ok(sw.includes(`'./${f}'`), f + ' dans sw.js');
    });
    const at = f => html.indexOf(`<script src="${f}">`);
    assert.ok(at('js/transmissionCore.js') < at('js/transmissionGameCore.js') && at('js/transmissionGameCore.js') < at('js/app/transmission-game.js') && at('js/arcadeCore.js') < at('js/transmissionGameCore.js'));
    assert.ok(html.includes('id="screen-trgame"') && html.includes('id="arcade-best-transmission"') && html.includes("openTransmissionGame('screen-arcade')") && html.includes("openTransmissionGame('screen-tool-transmission')"));
    ['trgame-status', 'trgame-setup', 'trgame-play', 'trgame-over', 'trgame-options', 'trgame-word', 'trgame-feedback', 'trgame-sections'].forEach(id => assert.ok(html.includes(`id="${id}"`), id));
    assert.match(read('js/arcadeCore.js'), /transmission: 0/);
    assert.match(read('js/app/arcade.js'), /'gemara', 'transmission'\]/);
    assert.match(read('js/storage.js'), /localStorage\.removeItem\(TRANSMISSION_PREFS_KEY\)/);
    const ui = JSON.parse(read('ui/fr.json'));
    const used = new Set();
    for (const f of ['index.html', 'js/app/transmission-game.js']) {
        for (const m of read(f).matchAll(/(?:data-i18n(?:-attr)?="(?:[a-z-]+:)?|t\(')trgame\.([a-z_]+)(?=["'])/g)) { if (!m[1].endsWith('_')) used.add(m[1]); }
    }
    ['ask_who', 'ask_intrus', 'section_avot', 'section_tannaim', 'section_all', 'kind_pere', 'kind_second', 'kind_beaupere', 'kind_doubt'].forEach(k => used.add(k));
    used.forEach(k => assert.ok(typeof ui.trgame[k] === 'string' && ui.trgame[k].length > 0, 'trgame.' + k + ' manque dans ui/fr.json'));
    assert.equal(ui.trgame.title, 'Maîtres et élèves');
});
