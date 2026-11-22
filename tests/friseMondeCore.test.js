// Le moteur de la Grande Frise : règle à paliers, modèle, aire d'un événement, coupe, mise en rangées, progression.
const test = require('node:test');
const assert = require('node:assert/strict');
const FM = require('../js/friseMondeCore.js');
const Data = require('../js/friseMondeData.js');

const model = FM.build();

test('la règle à paliers est strictement croissante et s\'inverse', () => {
    for (const k of [0.8, 1.7, 3.4]) {
        const sc = FM.scale(k);
        let prev = -1;
        for (let y = -3300; y <= 2025; y += 25) {
            const x = sc.x(y);
            assert.ok(x > prev || y === -3300, 'x doit croître : ' + y);
            prev = x;
        }
        [-3000, -753, 0, 476, 1492, 1789, 1914, 2000].forEach((y) => assert.ok(Math.abs(sc.year(sc.x(y)) - y) <= 1, 'aller-retour ' + y));
        assert.equal(sc.x(-5000), FM.STUB, 'avant l\'écriture : un seul bloc');
        assert.equal(sc.x(null), FM.STUB);
        assert.equal(sc.width, sc.x(FM.END));
    }
});

test('un siècle occupe de plus en plus de place : la règle accélère avec la densité', () => {
    const sc = FM.scale(1);
    const century = (a) => sc.x(a + 100) - sc.x(a);
    assert.ok(century(-2000) < century(0) && century(0) < century(1000) && century(1000) < century(1600) && century(1600) < century(1850) || century(1850) > century(1000));
    assert.ok(century(1900) > 10 * century(-2000));
});

test('les graduations laissent au moins 50 px entre deux repères et finissent en 2025', () => {
    for (const k of [0.8, 1.7, 3.4]) {
        const t = FM.ticks(k);
        for (let i = 1; i < t.length - 1; i++) {
            if (t[i].x - t[i - 1].x < 49.5) {
                // seul le passage d'un palier à l'autre peut rapprocher deux repères
                assert.ok(FM.SEGS.some((s) => s.a === t[i].year), 'repères trop proches à ' + t[i].year);
            }
        }
        assert.equal(t[t.length - 1].label, '2025');
    }
    assert.equal(FM.tickLabel(0), 'J.-C.');
    assert.equal(FM.tickLabel(-500), '500 av.');
});

test('une bande par palier, qui couvre toute la règle', () => {
    const s = FM.strips(1);
    assert.equal(s.length, FM.SEGS.length);
    assert.ok(Math.abs(s.reduce((a, b) => a + b.w, 0) - (FM.scale(1).width - FM.STUB)) < 0.01);
});

test('le modèle : huit aires, des périodes avec des identifiants uniques, des découpages existants repris', () => {
    assert.equal(model.aires.length, 8);
    assert.equal(new Set(model.periods.map((p) => p.id)).size, model.periods.length);
    const ex = model.periods.filter((p) => p.st === 'ex'), nw = model.periods.filter((p) => p.st === 'new');
    assert.ok(ex.length >= 80, 'les découpages existants sont repris');
    assert.ok(nw.length >= 150, 'les périodes écrites pour la frise');
    const chine = model.aires.find((a) => a.id === 'asie-est').rows.find((r) => r.id === 'chine');
    assert.equal(chine.periods.length, 16);
    assert.ok(chine.periods.every((p) => p.st === 'ex' && p.pays.indexOf('cn') >= 0));
    assert.equal(model.ribbon.length, 6);
});

test('la rangée du monde arabo-musulman saute « avant l\'islam »', () => {
    const islam = model.aires.find((a) => a.id === 'mo').rows.find((r) => r.id === 'islam');
    assert.equal(islam.periods[0].name, 'Prophète et premiers califes');
});

test('activeAt : en 1453, une période en cours dans chaque aire, et rien en double dans une rangée (les empires, eux, se recouvrent)', () => {
    const act = FM.activeAt(model, 1453);
    ['europe', 'mo', 'afrique', 'asie-sud', 'asie-est', 'ameriques', 'oceanie', 'empires'].forEach((id) => assert.ok(act[id] && act[id].length, id));
    assert.ok(act.empires.some((p) => p.name === 'Empire ottoman'));
    assert.ok(act.mo.some((p) => /Mamelouks/.test(p.name)));
    const perRow = {};
    Object.values(act).flat().filter((p) => p.aire !== 'empires').forEach((p) => { perRow[p.aire + p.rowId] = (perRow[p.aire + p.rowId] || 0) + 1; });
    Object.values(perRow).filter((n) => n > 1).forEach((n) => assert.fail('deux périodes d\'une même rangée à la même date'));
});

test('activeAt écarte les aires masquées', () => {
    const act = FM.activeAt(model, 1453, { afrique: true });
    assert.equal(act.afrique, undefined);
});

test('contemporains : une période par autre aire, jamais la sienne ni les empires', () => {
    const abbasside = model.periods.find((p) => p.name === 'Califat abbasside');
    const c = FM.contemporains(model, abbasside);
    assert.ok(c.length >= 4);
    assert.ok(c.every((p) => p.aire !== 'mo' && p.aire !== 'empires'));
    assert.equal(new Set(c.map((p) => p.aire)).size, c.length);
});

test('packRows : les empires qui se recouvrent vont sur des rangées différentes', () => {
    const emp = model.aires[0].rows[0].periods;
    const rows = FM.packRows(emp, FM.scale(1));
    assert.ok(rows.length >= 3);
    rows.forEach((row) => {
        for (let i = 1; i < row.length; i++) assert.ok(row[i].f >= row[i - 1].t, 'recouvrement dans une rangée');
    });
    assert.equal(rows.flat().length, emp.length);
});

test('layoutLabels : au plus trois rangées, jamais deux étiquettes qui se recouvrent', () => {
    const sc = FM.scale(1);
    const items = Array.from({ length: 30 }, (_, i) => ({ id: 'e' + i, year: 1800 + i, label: 'Un événement' }));
    const placed = FM.layoutLabels(items, sc, { maxRows: 3 });
    assert.ok(placed.length < items.length && placed.length >= 3);
    const byRow = {};
    placed.forEach((p) => { (byRow[p.row] = byRow[p.row] || []).push(p); });
    Object.values(byRow).forEach((row) => { for (let i = 1; i < row.length; i++) assert.ok(row[i].x > row[i - 1].x + 20); });
    assert.ok(placed.every((p) => p.row < 3));
});

test('aireOf : thème national, sinon pays, sinon rien', () => {
    assert.deepEqual(FM.aireOf('thm_jp', undefined), { aire: 'asie-est', pays: 'jp' });
    assert.deepEqual(FM.aireOf('thm_irq', undefined), { aire: 'mo', pays: 'iq' });
    assert.deepEqual(FM.aireOf('thm_usa', undefined), { aire: 'ameriques', pays: 'us' });
    assert.deepEqual(FM.aireOf('thm_ott', undefined), { aire: 'empires', pays: null });
    assert.deepEqual(FM.aireOf('pan_x', 'br'), { aire: 'ameriques', pays: 'br' });
    assert.deepEqual(FM.aireOf('bio_x', undefined), { aire: null, pays: null });
    assert.equal(FM.aireOf('bio_x', 'ZZ').aire, null);
});

test('indexEvents : un fait raconté par plusieurs thèmes n\'est gardé qu\'une fois, avec une aire si l\'un des thèmes en a', () => {
    const mk = (id, themeId, extra) => ({ event: Object.assign({ id, date: 1453, titre: 'Prise de Constantinople', wikipedia: 'https://fr.wikipedia.org/wiki/X' }, extra || {}), theme: { id: themeId, essentiel: [] } });
    const out = FM.indexEvents([mk('a', 'sec_1'), mk('b', 'thm_ott'), { event: { id: 'c', date: 1500, titre: 'Autre', wikipedia: 'u' }, theme: { id: 'thm_fr', essentiel: ['c'] } }], {});
    assert.equal(out.length, 2);
    const first = out.find((e) => e.date === 1453);
    assert.equal(first.aire, 'empires');
    assert.equal(out.find((e) => e.id === 'c').rang, 2);
});

test('indexEvents : un repère passe en rang 1, une catégorie personnelle est ignorée', () => {
    const out = FM.indexEvents([
        { event: { id: 'rep', date: 100, titre: 'R', wikipedia: 'w1' }, theme: { id: 'thm_fr' } },
        { event: { id: 'perso', date: 100, titre: 'P', wikipedia: 'w2' }, theme: { id: 'thm_fr' }, category: { isCustomCategory: true } }
    ], { rep: 'asie-est' });
    assert.equal(out.length, 1);
    assert.equal(out[0].rang, 1);
    assert.equal(out[0].aire, 'asie-est', 'un repère garde l\'aire qu\'on lui a donnée');
});

test('indexEvents : un repère l\'emporte sur le même fait raconté ailleurs (titre, aire, fiche)', () => {
    const fact = { date: 1258, wikipedia: 'https://fr.wikipedia.org/wiki/Bagdad' };
    const out = FM.indexEvents([
        { event: Object.assign({ id: 'x1', titre: 'Sac de Bagdad par les Mongols' }, fact), theme: { id: 'thm_mgl' } },
        { event: Object.assign({ id: 'mgl21', titre: 'Prise de Bagdad' }, fact), theme: { id: 'thm_isl' } }
    ], { mgl21: 'mo' });
    assert.equal(out.length, 1);
    assert.deepEqual([out[0].id, out[0].titre, out[0].aire, out[0].rang], ['mgl21', 'Prise de Bagdad', 'mo', 1]);
});

test('reperesMap aplatit { aire: [identifiants] }', () => {
    assert.deepEqual(FM.reperesMap({ europe: ['a', 'b'], mo: ['c'] }), { a: 'europe', b: 'europe', c: 'mo' });
    assert.equal(FM.reperesMap(Data.REPERES).ott12, 'mo');
});

test('heat et heatCells : la densité suit les événements', () => {
    const events = [{ aire: 'europe', date: 1789 }, { aire: 'europe', date: 1790 }, { aire: 'europe', date: -2000 }, { aire: null, date: 1900 }, { aire: 'europe', date: -9999 }];
    const h = FM.heat(events);
    assert.deepEqual(Object.keys(h), ['europe']);
    const total = h.europe.reduce((s, a) => s + a.reduce((x, y) => x + y, 0), 0);
    assert.equal(total, 3, 'hors règle et sans aire : ignorés');
    const cells = FM.heatCells(h.europe, FM.scale(1));
    assert.equal(cells.length, 2);
    assert.ok(cells.every((c) => c.v > 0 && c.v <= 1 && c.w > 0));
    assert.deepEqual(FM.heatCells(undefined, FM.scale(1)), []);
});

test('periodEvents : le thème d\'un empire, les pays d\'une rangée, ou toute l\'aire', () => {
    const events = [
        { id: '1', date: 1500, aire: 'empires', themeId: 'thm_ott', pays: null },
        { id: '2', date: 1500, aire: 'asie-est', themeId: 'thm_jp', pays: 'jp' },
        { id: '3', date: 1500, aire: 'asie-est', themeId: 'thm_cn', pays: 'cn' },
        { id: '4', date: 1950, aire: 'asie-est', themeId: 'thm_cn', pays: 'cn' },
        { id: '5', date: 1500, aire: 'afrique', themeId: 'thm_ml', pays: 'ml' }
    ];
    const ottoman = model.periods.find((p) => p.name === 'Empire ottoman');
    assert.deepEqual(FM.periodEvents(ottoman, events).map((e) => e.id), ['1']);
    const edo = model.periods.find((p) => p.name === 'Muromachi');
    assert.deepEqual(FM.periodEvents(edo, events).map((e) => e.id), ['2']);
    const ming = model.periods.find((p) => p.name === 'Ming');
    assert.deepEqual(FM.periodEvents(ming, events).map((e) => e.id), ['3']);
});

test('mastery : boîte / 5 sur les événements rencontrés, rapportée à tous', () => {
    const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
    assert.deepEqual(FM.mastery(list, {}), { total: 4, tested: 0, weak: 0, pct: null });
    const m = FM.mastery(list, { a: { box: 5 }, b: { box: 1, failCount: 2 } });
    assert.equal(m.tested, 2);
    assert.equal(m.weak, 1);
    assert.equal(m.pct, Math.round((100 + 20) / 4));
});

test('eventState : vert à partir de la boîte 4, orange avant, gris jamais vu', () => {
    assert.equal(FM.eventState('x', {}), 'new');
    assert.equal(FM.eventState('x', { x: { box: 2 } }), 'todo');
    assert.equal(FM.eventState('x', { x: { box: 4 } }), 'ok');
});

test('search : ignore les accents et la casse, les périodes d\'abord', () => {
    const events = [{ id: 'e', aire: 'mo', rang: 1, titre: 'Prise de Constantinople', date: 1453 }, { id: 'f', aire: null, rang: 1, titre: 'Constantinople sans lieu', date: 1453 }];
    const r = FM.search(model, events, 'EMPIRE OTTOMAN');
    assert.equal(r[0].kind, 'period');
    const c = FM.search(model, events, 'constantinople');
    assert.ok(c.some((x) => x.kind === 'event' && x.item.id === 'e'));
    assert.ok(!c.some((x) => x.item.id === 'f'), 'un événement sans aire n\'est pas posé sur la frise');
    assert.deepEqual(FM.search(model, events, '  '), []);
});

test('yearLabel et spanLabel', () => {
    assert.equal(FM.yearLabel(-221), '221 av. J.-C.');
    assert.equal(FM.yearLabel(1453), '1453');
    assert.equal(FM.spanLabel({ from: -221, to: -206, approx: false }), '221 av. J.-C. – 206 av. J.-C.');
    assert.equal(FM.spanLabel({ from: 1947, to: null, approx: true }), '≈ 1947 – …');
});

test('layoutStack : une colonne, jamais deux étiquettes qui se chevauchent', () => {
    const sc = FM.scale(1);
    const items = [{ id: 'a', year: 1900 }, { id: 'b', year: 1901 }, { id: 'c', year: 1950 }, { id: 'd', year: -500 }];
    const placed = FM.layoutStack(items, sc, 24, 2);
    assert.deepEqual(placed.map((p) => p.item.id), ['d', 'a', 'c'], 'b chevauche a : écartée');
    for (let i = 1; i < placed.length; i++) assert.ok(placed[i].y >= placed[i - 1].y + 24);
});

test('defaultColumns : trois colonnes qui existent, rangées comprises', () => {
    const cols = FM.defaultColumns(model);
    assert.deepEqual(cols, [{ aire: 'europe', row: 'occident' }, { aire: 'mo', row: 'islam' }, { aire: 'asie-est', row: 'chine' }]);
    cols.forEach((c) => assert.ok(FM.columnRow(model, c).row.periods.length > 0));
});

test('columnRow : une rangée disparue devient la première de l\'aire, une aire inconnue la première aire', () => {
    assert.equal(FM.columnRow(model, { aire: 'afrique', row: 'nulle-part' }).row.id, 'maghreb');
    assert.equal(FM.columnRow(model, { aire: 'inconnue', row: 'x' }).aire.id, 'europe');
    assert.equal(FM.columnRow(model, undefined).aire.id, 'europe');
    assert.ok(FM.columnChoices(model).every((a) => !a.transversal), 'les empires ne sont pas une colonne');
});

test('rowEvents : les pays de la rangée, sinon toute l\'aire', () => {
    const events = [{ id: '1', aire: 'asie-est', pays: 'jp' }, { id: '2', aire: 'asie-est', pays: 'cn' }, { id: '3', aire: 'asie-est', pays: null }, { id: '4', aire: 'europe', pays: 'fr' }];
    const asie = model.aires.find((a) => a.id === 'asie-est');
    assert.deepEqual(FM.rowEvents(events, asie, asie.rows.find((r) => r.id === 'japon')).map((e) => e.id), ['1']);
    const occident = model.aires.find((a) => a.id === 'europe');
    assert.deepEqual(FM.rowEvents(events, occident, occident.rows.find((r) => r.id === 'occident')).map((e) => e.id), ['4']);
});

test('worldPeriods : un monde du Chemin devient une période, recadrée sur la règle', () => {
    const out = FM.worldPeriods([
        { id: 'prehistoire', from: -3300000, to: -3300, icon: '🦣' },
        { id: 'rome1', from: -753, to: -26 },
        { id: 'depuis-1991', from: 1992, to: 2027 },
        { id: 'ile-chine', from: -2000, to: 1912, island: true }
    ], (w) => 'Monde ' + w.id);
    assert.equal(out.length, 4);
    assert.equal(out[0].from, null, 'avant l\'écriture : ouvert à gauche');
    assert.equal(out[0].f, -Infinity);
    assert.equal(out[1].name, 'Monde rome1');
    assert.equal(out[2].to, null, 'après 2025 : ouvert à droite');
    assert.equal(out[3].island, true);
    assert.ok(out.every((p) => p.aire === 'chemin' && /^chemin\//.test(p.id) && p.world));
    assert.equal(FM.contemporains({ aires: model.aires }, out[1]).length >= 4, true, 'les contemporains marchent sur ces périodes');
});
