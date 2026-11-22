// Les données de la Grande Frise (js/friseMondeData.js) : des rangées sans trou ni recouvrement, des aires complètes, des repères qui existent.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Data = require('../js/friseMondeData.js');
const PS = require('../js/periodSystems.js');
const fr = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'fr.json'), 'utf8'));

function* themes(node, trail) {
    trail = trail || [];
    if (node.themes) for (const t of node.themes) yield [trail.concat(node.nom), t];
    for (const s of (node.subcategories || [])) yield* themes(s, trail.concat(node.nom));
}
const allThemes = [];
for (const c of fr.categories) for (const pair of themes(c)) allThemes.push(pair);

test('chaque aire a au moins une rangée, sauf la voie des empires qui a sa propre liste', () => {
    for (const a of Data.AIRES) {
        if (a.transversal) assert.ok(Data.EMPIRES.length >= 8, 'la voie des empires est vide');
        else assert.ok(Data.ROWS[a.id] && Data.ROWS[a.id].length > 0, a.id + ' sans rangée');
    }
});

test('une rangée est une suite sans recouvrement, les dates dans l\'ordre', () => {
    for (const aire of Object.keys(Data.ROWS)) {
        for (const row of Data.ROWS[aire]) {
            assert.ok(row.id && row.name, aire + ' : rangée sans identifiant ou sans nom');
            assert.ok(row.periods || row.systeme, row.id + ' : ni périodes ni découpage');
            if (!row.periods) continue;
            let prev = -Infinity;
            row.periods.forEach((p) => {
                const [name, from, to, flags, note] = p;
                const f = from === null ? -Infinity : from, t = to === null ? Infinity : to;
                assert.ok(name && typeof name === 'string', row.id + ' : période sans nom');
                assert.ok(note && note.length > 20, row.id + ' / ' + name + ' : note trop courte');
                assert.ok(f < t, row.id + ' / ' + name + ' : début après la fin');
                assert.ok(f >= prev, row.id + ' / ' + name + ' recouvre la période précédente');
                assert.match(flags || '', /^a?$/, row.id + ' / ' + name + ' : drapeau inconnu');
                prev = t;
            });
        }
    }
});

test('une rangée qui reprend un découpage existant le trouve dans periodSystems', () => {
    for (const aire of Object.keys(Data.ROWS)) {
        for (const row of Data.ROWS[aire]) {
            if (!row.systeme) continue;
            const sys = PS.SYSTEMS.find((s) => s.id === row.systeme);
            assert.ok(sys, row.id + ' : découpage ' + row.systeme + ' introuvable');
            assert.ok(sys.periods.length > (row.skip || 0));
        }
    }
});

test('un empire donne des aires connues, au moins deux, et un thème qui existe', () => {
    const aires = new Set(Data.AIRES.map((a) => a.id));
    const themeIds = new Set(allThemes.map(([, t]) => t.id));
    for (const e of Data.EMPIRES) {
        const [name, from, to, , note, list, theme] = e;
        assert.ok(from < to, name);
        assert.ok(note.length > 20, name);
        assert.ok(Array.isArray(list) && list.length >= 2, name + ' : un empire traverse plusieurs aires');
        list.forEach((a) => assert.ok(aires.has(a) && a !== 'empires', name + ' : aire ' + a));
        if (theme) assert.ok(themeIds.has(theme), name + ' : thème ' + theme + ' introuvable');
    }
});

test('les thèmes d\'une rangée existent', () => {
    const themeIds = new Set(allThemes.map(([, t]) => t.id));
    for (const aire of Object.keys(Data.ROWS)) for (const row of Data.ROWS[aire]) if (row.theme) assert.ok(themeIds.has(row.theme), row.theme);
    for (const aire of Object.keys(Data.ROWS)) for (const row of Data.ROWS[aire]) for (const p of (row.periods || [])) if (typeof p[5] === 'string') assert.ok(themeIds.has(p[5]), p[5]);
});

test('aucun thème national de data/fr.json ne manque dans THEME_AIRE', () => {
    const missing = allThemes.filter(([trail, t]) => trail[0] === 'Histoires nationales' && !Data.THEME_AIRE[t.id]).map(([, t]) => t.id);
    assert.deepEqual(missing, [], 'thèmes nationaux sans aire : ajouter dans js/friseMondeData.js');
});

test('THEME_AIRE ne cite que des thèmes qui existent', () => {
    const themeIds = new Set(allThemes.map(([, t]) => t.id));
    const unknown = Object.keys(Data.THEME_AIRE).filter((id) => !themeIds.has(id));
    assert.deepEqual(unknown, []);
});

test('tous les repères existent encore dans data/fr.json, rangés dans une aire connue, sans doublon', () => {
    const ids = new Set();
    allThemes.forEach(([, t]) => t.events.forEach((e) => ids.add(e.id)));
    const aires = new Set(Data.AIRES.filter((a) => !a.transversal).map((a) => a.id));
    const all = [];
    Object.keys(Data.REPERES).forEach((aire) => {
        assert.ok(aires.has(aire), 'aire de repères inconnue : ' + aire);
        all.push(...Data.REPERES[aire]);
    });
    assert.deepEqual(all.filter((id) => !ids.has(id)), []);
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.length >= 70);
});

test('les codes pays des événements de data/fr.json ont tous une aire, sauf quelques territoires', () => {
    const codes = new Set();
    allThemes.forEach(([, t]) => t.events.forEach((e) => { if (e.pays) codes.add(e.pays); }));
    const unknown = [...codes].filter((c) => !Data.COUNTRY_AIRE[c]);
    assert.ok(unknown.length <= 3, 'codes sans aire : ' + unknown.join(' '));
});
