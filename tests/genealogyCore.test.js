const test = require('node:test');
const assert = require('node:assert');
const G = require('../js/genealogyCore.js');

test('généalogie : identifiants uniques, parents et conjointes existants', () => {
    const ids = G.PEOPLE.map(p => p.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    G.PEOPLE.forEach(p => {
        if (p.father) assert.ok(G.byId(p.father), p.id + ' : père inconnu');
        if (p.mother) assert.ok(G.byId(p.mother), p.id + ' : mère inconnue');
        p.unions.forEach(u => assert.ok(G.byId(u[0]), p.id + ' : conjointe inconnue'));
    });
});

test('généalogie : les soixante-dix nations de Genèse 10, numérotées de 1 à 70 sans trou', () => {
    const nums = G.PEOPLE.filter(p => p.nation).map(p => p.nation).sort((a, b) => a - b);
    assert.deepStrictEqual(nums, Array.from({ length: 70 }, (_, i) => i + 1));
});

test('généalogie : un seul arbre, et chaque nom a une forme hébraïque', () => {
    const L = G.layout({}, () => 40);
    G.PEOPLE.forEach(p => {
        assert.ok(p.he && /[א-ת]/.test(p.he), p.id);
        assert.ok(p.sex === 'm' || p.sex === 'f');
        if (!L.nodes[p.id]) assert.ok(!p.father && G.PEOPLE.some(q => q.unions.some(u => u[0] === p.id)), p.id + ' hors arbre');
    });
    assert.deepStrictEqual(G.ancestorsOf('moise').slice(-1), ['adam']);
});

test('généalogie : de Noé à Moïse, la chaîne attendue', () => {
    assert.ok(G.ancestorsOf('moise').includes('noe'));
    assert.ok(G.ancestorsOf('moise').includes('abraham'));
    assert.deepStrictEqual(G.childrenOf('noe').slice(0, 3), ['sem', 'cham', 'japhet']);
});

test('généalogie : la mise en page ne fait jamais se chevaucher deux cartes d\'une même colonne', () => {
    const L = G.layout({}, () => 40, { gap: 10 });
    const byDepth = {};
    Object.keys(L.nodes).forEach(id => { (byDepth[L.nodes[id].depth] = byDepth[L.nodes[id].depth] || []).push(L.nodes[id]); });
    Object.keys(byDepth).forEach(d => {
        const col = byDepth[d].sort((a, b) => a.top - b.top);
        for (let i = 1; i < col.length; i++) assert.ok(col[i].top >= col[i - 1].top + col[i - 1].h - 0.001);
    });
});

test('généalogie : replier une personne cache ses descendants', () => {
    const all = Object.keys(G.layout({}, () => 40).nodes).length;
    const folded = G.layout({ noe: true }, () => 40);
    assert.ok(!folded.nodes.sem);
    assert.strictEqual(Object.keys(folded.nodes).length, all - G.descendantsCount('noe'));
});

test('généalogie : la recherche trouve en français (sans accent) et en hébreu', () => {
    assert.strictEqual(G.search('esau')[0].id, 'esau');
    assert.strictEqual(G.search('אברהם')[0].id, 'abraham');
    assert.deepStrictEqual(G.search('zzzz'), []);
});

test('les rôles : juges, rois et prophètes sont des personnes de l\'arbre, sans doublon dans une liste', () => {
    assert.deepEqual(G.ROLE_ORDER, ['judges', 'united', 'judah', 'israel', 'prophets', 'prophetesses']);
    G.ROLE_ORDER.forEach((role) => {
        const ids = G.ROLES[role];
        assert.ok(ids.length >= 3, role);
        assert.equal(new Set(ids).size, ids.length, role + ' : doublon');
        ids.forEach((id) => assert.ok(G.byId(id), role + ' : ' + id + ' absent de l\'arbre'));
    });
    assert.equal(G.ROLES.judges.length, 15);       // les juges du livre des Juges (sans Shamgar, absent de l'arbre), puis Éli et Samuel
    assert.deepEqual(G.ROLES.united.map((id) => G.byId(id).fr), ['Saül', 'David', 'Salomon']);
    assert.equal(G.ROLES.judah[0], 'rehoboam');
    assert.equal(G.ROLES.judah[G.ROLES.judah.length - 1], 'zedekiah');   // Roboam jusqu'à Sédécias
    assert.equal(G.ROLES.judah.length, 20);
    assert.equal(G.ROLES.israel[0], 'jeroboam');
    assert.equal(G.ROLES.prophets[0], 'samuel');
    assert.equal(G.ROLES.prophets[G.ROLES.prophets.length - 1], 'daniel_prophete');
    // Les prophétesses sont des femmes ; les rois de Juda sont des hommes sauf Athalie.
    G.ROLES.prophetesses.forEach((id) => assert.equal(G.byId(id).sex, 'f', id));
    G.ROLES.judah.forEach((id) => assert.equal(G.byId(id).sex, id === 'athalie' ? 'f' : 'm', id));
    // Un roi de Juda est le fils du précédent (sauf Athalie et Joas, et les fils de Josias qui se succèdent).
    ['abijam', 'asa_roi', 'josaphat', 'joram_roi', 'achazia'].forEach((id, i, list) => assert.equal(G.byId(id).father, i === 0 ? 'rehoboam' : list[i - 1], id));
});
test('les catégories : douze, deux groupes, une couleur chacune, des personnes de l\'arbre', () => {
    const ids = G.CATEGORIES.map((c) => c.id);
    assert.deepEqual(ids, ['ten', 'patriarchs', 'tribes', 'nations', 'judges', 'united', 'judah', 'israel', 'prophets', 'prophetesses', 'prophets48', 'chrono']);
    assert.equal(new Set(G.CATEGORIES.map((c) => c.color)).size, 12, 'douze couleurs différentes');
    assert.deepEqual([...new Set(G.CATEGORIES.map((c) => c.group))], ['origins', 'time']);
    G.CATEGORIES.filter((c) => !c.special).forEach((c) => {
        assert.equal(new Set(c.ids).size, c.ids.length, c.id + ' : doublon');
        c.ids.forEach((id) => assert.ok(G.byId(id), c.id + ' : ' + id));
    });
    assert.equal(G.category('ten').ids.length, 10);
    assert.deepEqual(G.category('ten').ids.slice(0, 2), ['adam', 'seth']);
    assert.equal(G.category('ten').ids[9], 'noe');
    assert.equal(G.category('patriarchs').ids.length, 7);
    assert.equal(G.category('tribes').ids.length, 12);
    // Les soixante-dix nations : numérotées de 1 à 70, dans l'ordre.
    const nations = G.category('nations');
    assert.equal(nations.ids.length, 70);
    nations.ids.forEach((id, i) => assert.equal(G.byId(id).nation, i + 1));
    assert.equal(G.category('inconnue'), null);
});
test('chaque catégorie a son nom et sa note dans ui/fr.json, et l\'écran est branché', () => {
    const fr = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'ui/fr.json'), 'utf8')).tools;
    G.CATEGORIES.forEach((c) => { assert.ok(fr['genealogy_cat_' + c.id], c.id); assert.ok(fr['genealogy_cat_note_' + c.id].length > 40, c.id); });
    ['origins', 'time'].forEach((g) => assert.ok(fr['genealogy_cat_group_' + g], g));
    const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
    ['gen-cat-toggle', 'gen-cat-menu', 'gen-cat-panel'].forEach((id) => assert.ok(html.includes('id="' + id + '"'), id));
    assert.ok(html.indexOf('js/genealogyCore.js') < html.indexOf('js/genealogyChronology.js') && html.indexOf('js/genealogyChronology.js') < html.indexOf('js/app/genealogy.js'));
    assert.ok(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'sw.js'), 'utf8').includes("'./js/genealogyChronology.js'"));
});
