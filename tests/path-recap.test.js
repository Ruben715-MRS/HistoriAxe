// La leçon de fin de niveau : logique pure (js/pathRecapCore.js) et contenu rédigé (js/pathRecaps.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Core = require('../js/pathRecapCore.js');
const Recaps = require('../js/pathRecaps.js');
const PathCore = require('../js/pathCore.js');

test('firstSentence : prend la première phrase, sans couper « J.-C. »', () => {
    const s = "Le roi Darius est vaincu à Marathon en 490 av. J.-C. par les Athéniens. Les Perses reviennent dix ans plus tard.";
    assert.equal(Core.firstSentence(s), "Le roi Darius est vaincu à Marathon en 490 av. J.-C. par les Athéniens.");
    assert.equal(Core.firstSentence(''), '');
    assert.equal(Core.firstSentence(null), '');
});

test('firstSentence : raccourcit proprement les phrases trop longues', () => {
    const long = ('mot '.repeat(80)).trim();
    const out = Core.firstSentence(long);
    assert.ok(out.length <= Core.LINE_MAX + 1);
    assert.ok(out.endsWith('…'));
});

test('buildTimeline : trie par date, dédoublonne, marque les ratés', () => {
    const t = Core.buildTimeline([
        { id: 'b', date: 100, titre: 'B', description: 'Un texte assez long pour faire une phrase de fiche, qui se termine bien.' },
        { id: 'a', date: -50, titre: 'A', essential: true },
        { id: 'a', date: -50, titre: 'A bis' },
        { id: 'x', date: 'pas une date', titre: 'X' },
        null
    ], ['b']);
    assert.deepEqual(t.map(i => i.id), ['a', 'b']);
    assert.equal(t[0].essential, true);
    assert.equal(t[1].missed, true);
    assert.equal(t[0].line, '');
});

test('build : sans texte rédigé, seule la couche automatique reste', () => {
    const r = Core.build({ levelId: 'x-1', events: [{ id: 'a', date: 1, titre: 'A' }], missed: ['a'], authored: null });
    assert.equal(r.hasAuthored, false);
    assert.equal(r.text, '');
    assert.equal(r.review.length, 1);
    assert.equal(r.highlights.length, 0);
    assert.equal(r.from, 1);
});

test('build : un texte rédigé est repris, les idées vides sont écartées', () => {
    const r = Core.build({ events: [], authored: { text: ' Un fil. ', keys: ['une', '', '  ', 'deux'] } });
    assert.equal(r.hasAuthored, true);
    assert.equal(r.text, 'Un fil.');
    assert.deepEqual(r.keys, ['une', 'deux']);
});

test('les incontournables ne sont pas répétés dans « à revoir »', () => {
    const t = Core.buildTimeline([{ id: 'a', date: 1, titre: 'A', essential: true }, { id: 'b', date: 2, titre: 'B', essential: true }], ['a']);
    assert.deepEqual(Core.highlights(t).map(i => i.id), ['b']);
});

test('chaque niveau du Chemin (boss compris, îles comprises) a sa leçon rédigée', () => {
    const missing = [];
    PathCore.WORLDS.forEach(w => PathCore.levelsOf(w).forEach(l => { if (!Recaps.has(l.id)) missing.push(l.id); }));
    assert.deepEqual(missing, []);
});

test('aucune leçon rédigée ne vise un niveau qui n\'existe pas', () => {
    const known = new Set();
    PathCore.WORLDS.forEach(w => PathCore.levelsOf(w).forEach(l => known.add(l.id)));
    assert.deepEqual(Recaps.ids().filter(id => !known.has(id)), []);
});

test('les leçons rédigées ont un texte de taille raisonnable et 2 à 3 idées à retenir', () => {
    Recaps.ids().forEach(id => {
        const r = Recaps.get(id);
        assert.ok(r.text.length >= 150 && r.text.length <= 900, id + ' : texte de ' + r.text.length + ' caractères');
        assert.ok(r.keys.length >= 2 && r.keys.length <= 3, id + ' : ' + r.keys.length + ' idées');
        r.keys.forEach(k => assert.ok(k.length >= 10 && k.length <= 160, id + ' : idée de ' + k.length + ' caractères'));
        assert.ok(!/\s{2,}/.test(r.text), id + ' : espaces doubles');
    });
});

test('l\'écran et les scripts de la leçon sont câblés (index.html, service worker, textes)', () => {
    const root = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    ['js/pathRecapCore.js', 'js/pathRecapsAntiquite.js', 'js/pathRecapsMoyenAge.js', 'js/pathRecapsModernes.js', 'js/pathRecapsIles.js', 'js/pathRecaps.js', 'js/app/levelRecap.js'].forEach(f => {
        assert.ok(html.includes('src="' + f + '"'), f + ' absent de index.html');
        assert.ok(sw.includes("'./" + f + "'"), f + ' absent de sw.js');
    });
    assert.ok(html.includes('id="screen-level-recap"'));
    const fr = JSON.parse(fs.readFileSync(path.join(root, 'ui/fr.json'), 'utf8'));
    ['open', 'kicker', 'kicker_boss', 'thread', 'keys', 'review', 'review_hint', 'timeline', 'essential_aria', 'empty'].forEach(k => assert.ok(fr.levelrecap[k], 'levelrecap.' + k));
});
