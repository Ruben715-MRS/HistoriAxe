// Le Michkan et le Mikdash (js/mishkanCore.js) : les chiffres de la Torah doivent se recouper (Exode 25 à 31, 35 à 40).

const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/mishkanCore.js');

test('la cour : 100 × 50 coudées ; à l\'est, 15 + 20 + 15 = 50 ; 3 + 4 + 3 piliers à l\'est (Exode 27:9-18)', () => {
    assert.equal(M.COURT.length, 100);
    assert.equal(M.COURT.width, 50);
    assert.equal(M.COURT.wing * 2 + M.COURT.entrance, M.COURT.width);
    assert.equal(M.COURT.eastPillars.wingEach * 2 + M.COURT.eastPillars.gate, M.COURT.pillars.east);
    assert.deepEqual(M.COURT.pillars, { south: 20, north: 20, west: 10, east: 10 });
});

test('le Tabernacle : 20 + 20 + 6 + 2 = 48 planches de 1,5 coudée, 96 socles ; avec la parokhet, cent socles pour cent talents (Exode 26:15-25, 38:27)', () => {
    assert.equal(M.plankCount(), 48);
    assert.equal(M.socketCount(), 96);
    assert.equal(M.socketCount() + M.TABERNACLE.parokhetPillars, 100);
    // 20 planches de 1,5 coudée font les 30 coudées de long ; 6 planches font 9 coudées, les angles complètent à 10.
    assert.equal(M.TABERNACLE.planks.south * M.TABERNACLE.planks.plankWidth, M.TABERNACLE.length);
    assert.equal(M.TABERNACLE.planks.west * M.TABERNACLE.planks.plankWidth, 9);
    assert.equal(M.TABERNACLE.holy.length + M.TABERNACLE.holyOfHolies.length, M.TABERNACLE.length);
    assert.equal(M.TABERNACLE.holy.width, M.TABERNACLE.width);
    assert.equal(M.TABERNACLE.holyOfHolies.width, M.TABERNACLE.width);
    assert.equal(M.TABERNACLE.parokhetPillars, 4);
    assert.equal(M.TABERNACLE.massakhPillars, 5);
});

test('les tentures : 10 de lin de 28 × 4, 11 de poil de chèvre de 30 × 4 (Exode 26:1-8) ; la tente dépasse le Tabernacle de 2 coudées', () => {
    const c = M.TABERNACLE.curtains;
    assert.deepEqual([c.inner.count, c.inner.length, c.inner.width], [10, 28, 4]);
    assert.deepEqual([c.goat.count, c.goat.length, c.goat.width], [11, 30, 4]);
    assert.equal(c.goat.length - c.inner.length, 2);                       // une coudée de chaque côté (26:13)
    assert.equal(c.inner.count * c.inner.width, 40);                       // 40 coudées couvrent le toit et la face arrière
    assert.equal(c.goat.count * c.goat.width - c.inner.count * c.inner.width, 4);   // le onzième tapis : la moitié sur l'arrière, le sixième replié devant
});

test('les ustensiles : dimensions du texte (arche 2,5 × 1,5 × 1,5 ; table 2 × 1 × 1,5 ; autel d\'or 1 × 1 × 2 ; autel de cuivre 5 × 5 × 3)', () => {
    assert.deepEqual([M.ARK.length, M.ARK.width, M.ARK.height], [2.5, 1.5, 1.5]);
    assert.deepEqual([M.TABLE.length, M.TABLE.width, M.TABLE.height], [2, 1, 1.5]);
    assert.deepEqual([M.GOLD_ALTAR.length, M.GOLD_ALTAR.width, M.GOLD_ALTAR.height], [1, 1, 2]);
    assert.deepEqual([M.ALTAR.length, M.ALTAR.width, M.ALTAR.height], [5, 5, 3]);
    assert.equal(M.MENORAH.branches + 1, M.MENORAH.lamps);
    assert.equal(M.MENORAH.heightPalms / 6, 3);                         // 18 palmes = 3 coudées (une coudée = 6 palmes)
});

test('le plan : tout est dans la cour, rien ne se chevauche, les ustensiles sont dans leur pièce', () => {
    M.PLAN.forEach((r) => {
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= M.COURT.length && r.y + r.h <= M.COURT.width, r.id);
    });
    const byView = (v) => M.PLAN.filter((r) => r.view === v);
    // Dans la cour : le Tabernacle, l'autel, la cuve, la rampe.
    ['tabernacle', 'altar', 'laver', 'ramp'].forEach((id) => assert.ok(byView('court').some((r) => r.id === id), id));
    const court = byView('court').filter((r) => r.id !== 'ramp');   // la rampe touche l'autel, par construction
    for (let i = 0; i < court.length; i++) for (let j = i + 1; j < court.length; j++) assert.equal(M.overlaps(court[i], court[j]), false, court[i].id + ' / ' + court[j].id);
    // Dans le Tabernacle : le Saint des saints et le Saint se touchent sans se chevaucher.
    const hh = M.planItem('holyOfHolies'), holy = M.planItem('holy'), tab = M.planItem('tabernacle');
    assert.equal(M.overlaps(hh, holy), false);
    assert.equal(hh.x + hh.w, holy.x);
    assert.equal(hh.w, M.TABERNACLE.holyOfHolies.length);
    assert.equal(holy.w, M.TABERNACLE.holy.length);
    assert.equal(tab.w, M.TABERNACLE.length);
    assert.equal(tab.h, M.TABERNACLE.width);
    // Les ustensiles du Saint des saints et du Saint sont dans leur pièce, à leur place (table au nord, ménorah au sud, Exode 26:35).
    const inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    assert.ok(inside(M.planItem('ark'), hh));
    ['table', 'menorah', 'goldAltar'].forEach((id) => assert.ok(inside(M.planItem(id), holy), id));
    assert.ok(M.planItem('table').y < M.planItem('menorah').y, 'la table est au nord de la ménorah');
    assert.ok(M.planItem('goldAltar').x < M.planItem('table').x, "l'autel d'or est devant la parokhet");
    // Les dimensions de l'arche, de la table et de l'autel du plan suivent le texte.
    assert.equal(M.planItem('altar').w, M.ALTAR.length);
    assert.equal(M.planItem('altar').h, M.ALTAR.width);
    assert.equal(M.planItem('ark').w, M.ARK.length);
    assert.equal(M.planItem('table').w, M.TABLE.length);
    assert.equal(M.planItem('goldAltar').w, M.GOLD_ALTAR.length);
    // L'entrée du Tabernacle est à 30 coudées de la cour intérieure : le Tabernacle finit au milieu de la cour (20 + 30 = 50).
    assert.equal(tab.x + tab.w, M.COURT.length / 2);
    // Centré dans la largeur : 20 coudées au nord et 20 au sud.
    assert.equal(tab.y, (M.COURT.width - tab.h) / 2);
    // L'autel est à l'est du Tabernacle et la cuve entre les deux.
    assert.ok(M.planItem('laver').x >= tab.x + tab.w && M.planItem('laver').x + M.planItem('laver').w <= M.planItem('altar').x);
    // Les emplacements que le texte ne donne pas sont signalés comme approximatifs.
    assert.equal(M.planItem('laver').approx, true);
    assert.equal(M.planItem('ramp').approx, true);
    assert.equal(M.planItem('altar').approx, undefined);
});

test('les rideaux : la parokhet à 20 coudées de l\'entrée, le rideau d\'entrée à l\'extrémité est', () => {
    const p = M.CURTAINS.find((c) => c.id === 'parokhet'), m = M.CURTAINS.find((c) => c.id === 'massakh');
    assert.equal(m.x - p.x, M.TABERNACLE.holy.length);
    assert.equal(p.x, M.planItem('holyOfHolies').x + M.TABERNACLE.holyOfHolies.length);
    assert.equal(p.pillars, M.TABERNACLE.parokhetPillars);
    assert.equal(m.pillars, M.TABERNACLE.massakhPillars);
});

test('chaque élément du plan et chaque fiche a un nom hébreu, un nom français, une source et un texte', () => {
    M.PLAN.forEach((r) => assert.ok(M.ITEMS[r.id], 'ITEMS.' + r.id));
    ['court', 'entrance', 'parokhet', 'massakh'].forEach((id) => assert.ok(M.ITEMS[id], id));
    Object.keys(M.ITEMS).forEach((id) => {
        const it = M.ITEMS[id];
        ['he', 'fr', 'ref', 'text', 'dims'].forEach((k) => assert.ok(it[k] && it[k].length > 0, id + '.' + k));
        assert.match(it.he, /[֐-׿]/, id + ' : nom en lettres hébraïques');
    });
    M.UTENSIL_ORDER.forEach((id) => assert.ok(M.ITEMS[id], id));
    Object.keys(M.STRUCTURE).forEach((id) => ['he', 'fr', 'ref', 'text'].forEach((k) => assert.ok(M.STRUCTURE[id][k], id + '.' + k)));
    M.STRUCTURE_ORDER.forEach((id) => assert.ok(M.STRUCTURE[id], id));
});

test('les vêtements : quatre pour tous les prêtres, quatre de plus pour le grand prêtre : huit en tout (Exode 28:4, 40)', () => {
    assert.equal(M.garmentsOf('all').length, 4);
    assert.equal(M.garmentsOf('high').length, 4);
    assert.equal(M.GARMENTS.length, 8);
    assert.deepEqual(M.garmentsOf('all').map((g) => g.id), ['ketonet', 'avnet', 'migbaat', 'michnasayim']);
    assert.deepEqual(M.garmentsOf('high').map((g) => g.id), ['hoshen', 'efod', 'meil', 'tsits']);
    // Le turban du grand prêtre a un autre nom (mitsnefet) ; les vêtements de lin blanc de Yom Kippour sont quatre (Lévitique 16:4).
    assert.match(M.GARMENTS.find((g) => g.id === 'migbaat').highHe, /[\u0590-\u05FF]/);
    assert.equal(M.YOM_KIPPUR_GARMENTS.length, 4);
    M.YOM_KIPPUR_GARMENTS.forEach((id) => assert.ok(M.GARMENTS.find((g) => g.id === id), id));
    M.GARMENTS.forEach((g) => {
        ['he', 'fr', 'ref', 'text', 'material'].forEach((k) => assert.ok(g[k], g.id + '.' + k));
        assert.match(g.he, /[֐-׿]/);
    });
    assert.equal(M.GARMENTS.filter((g) => g.hidden).length, 1);          // le caleçon, sous tout
    assert.equal(new Set(M.GARMENTS.map((g) => g.id)).size, M.GARMENTS.length);
});

test('les tailles du plan suivent les constantes, et le pectoral a douze pierres en quatre rangées de trois (Exode 28:16-20)', () => {
    assert.deepEqual(M.SIZES.court, [M.COURT.length, M.COURT.width]);
    assert.deepEqual(M.SIZES.tabernacle, [M.TABERNACLE.length, M.TABERNACLE.width, M.TABERNACLE.height]);
    assert.deepEqual(M.SIZES.ark, [M.ARK.length, M.ARK.width, M.ARK.height]);
    assert.deepEqual(M.SIZES.altar, [M.ALTAR.length, M.ALTAR.width, M.ALTAR.height]);
    assert.deepEqual(M.SIZES.entrance, [M.COURT.entrance]);
    Object.keys(M.SIZES).forEach((id) => assert.ok(M.ITEMS[id], 'ITEMS.' + id));
    assert.equal(M.HOSHEN_STONES.length, M.HOSHEN.rows);
    M.HOSHEN_STONES.forEach((row) => assert.equal(row.length, M.HOSHEN.perRow));
    assert.equal(M.HOSHEN_STONES.reduce((n, row) => n + row.length, 0), 12);
    M.HOSHEN_STONES.forEach((row) => row.forEach((st) => assert.match(st.he, /[\u0590-\u05FF]/)));
});

test('la coudée en mètres : 48 cm (Rav Naé), 53,975 cm (Rav Feinstein), 57,6 cm (\'Hazon Ich) ; la cour de 100 × 50 coudées', () => {
    assert.ok(Math.abs(M.cubitMetres('nae') - 0.48) < 1e-9);
    assert.ok(Math.abs(M.cubitMetres('feinstein') - 0.53975) < 1e-9);
    assert.ok(Math.abs(M.cubitMetres('hazon') - 0.576) < 1e-9);
    assert.equal(M.cubitMetres('inconnu'), M.cubitMetres('nae'));
    assert.ok(Math.abs(M.metres(100, 'nae') - 48) < 1e-9);
    assert.ok(Math.abs(M.metres(50, 'hazon') - 28.8) < 1e-9);
});

test('les Temples : quatre colonnes, six lignes, une valeur pour chaque case', () => {
    assert.deepEqual(M.TEMPLE_COLUMNS, ['mishkan', 'first', 'second', 'herod']);
    assert.equal(M.TEMPLE_ROWS.length, 6);
    M.TEMPLE_ROWS.forEach((row) => M.TEMPLE_COLUMNS.forEach((c) => assert.ok(row[c] && row[c].length > 10, row.id + '.' + c)));
    assert.ok(M.TEMPLE_QUOTE.text && M.TEMPLE_QUOTE.ref);
});

test('les douze pierres du pectoral ont chacune leur couleur (douze couleurs différentes) et un texte lisible dessus', () => {
    const stones = M.HOSHEN_STONES.flat();
    assert.equal(stones.length, 12);
    stones.forEach((st) => {
        assert.match(st.color, /^#[0-9A-Fa-f]{6}$/, st.fr);
        assert.ok(st.hint && st.hint.length > 0, st.fr);
        assert.ok(['#111111', '#ffffff'].includes(M.readableOn(st.color)), st.fr);
    });
    assert.equal(new Set(stones.map((st) => st.color.toLowerCase())).size, 12);
    // Deux pierres voisines ne se ressemblent pas : l'écart de couleur entre rangées et colonnes contiguës est net.
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        if (c < 2) assert.ok(dist(M.HOSHEN_STONES[r][c].color, M.HOSHEN_STONES[r][c + 1].color) > 70, M.HOSHEN_STONES[r][c].fr);
        if (r < 3) assert.ok(dist(M.HOSHEN_STONES[r][c].color, M.HOSHEN_STONES[r + 1][c].color) > 70, M.HOSHEN_STONES[r][c].fr);
    }
    // Les teintes sombres reçoivent du texte clair, les teintes claires du texte foncé.
    assert.equal(M.readableOn('#0F52BA'), '#ffffff');
    assert.equal(M.readableOn('#353839'), '#ffffff');
    assert.equal(M.readableOn('#F8F8FF'), '#111111');
    assert.equal(M.readableOn('#E4D00A'), '#111111');
});

test('chaque pierre porte une tribu : les douze fils de Jacob, dans l\'ordre de lecture (Ruben, Siméon, Lévi, Juda, Issakhar, Zabulon, Dan, Naphtali, Gad, Acher, Joseph, Benjamin)', () => {
    const stones = M.HOSHEN_STONES.flat();
    assert.deepEqual(stones.map((st) => st.tribe.fr), ['Ruben', 'Siméon', 'Lévi', 'Juda', 'Issakhar', 'Zabulon', 'Dan', 'Naphtali', 'Gad', 'Acher', 'Joseph', 'Benjamin']);
    assert.equal(new Set(stones.map((st) => st.tribe.he)).size, 12);
    stones.forEach((st) => assert.match(st.tribe.he, /[\u0590-\u05FF]/, st.fr));
    assert.equal(stones[0].fr, 'Odem');
});

test('les pierres se lisent de droite à gauche : la première de chaque rangée est à droite à l\'écran', () => {
    assert.equal(M.displayColumn(0), 2);   // la première pierre est dans la colonne de droite
    assert.equal(M.displayColumn(1), 1);
    assert.equal(M.displayColumn(2), 0);   // la troisième à gauche
    assert.deepEqual([0, 1, 2].map(M.displayColumn).sort(), [0, 1, 2]);
});

test('les douze tribus du camp : trois par côté, au total 603 550 (Nombres 1:46) puis 601 730 (Nombres 26:51)', () => {
    assert.equal(M.TRIBES.length, 12);
    ['east', 'south', 'west', 'north'].forEach((side) => {
        const tribes = M.tribesOf(side);
        assert.equal(tribes.length, 3, side);
        assert.deepEqual(tribes.map((t) => t.pos), [0, 1, 2], side);
        assert.ok(M.tribe(M.CAMP_SIDES[side].head), 'bannière ' + side);
        assert.equal(M.tribe(M.CAMP_SIDES[side].head).side, side);
    });
    assert.equal(M.TRIBES.reduce((n, t) => n + t.nb1, 0), 603550);
    assert.equal(M.TRIBES.reduce((n, t) => n + t.nb26, 0), 601730);
    // Les quatre camps (le chiffre de chaque bannière) : Juda 186 400, Ruben 151 450, Éphraïm 108 100, Dan 157 600 (Nombres 2:9, 16, 24, 31).
    assert.equal(M.campTotal('east', 'nb1'), 186400);
    assert.equal(M.campTotal('south', 'nb1'), 151450);
    assert.equal(M.campTotal('west', 'nb1'), 108100);
    assert.equal(M.campTotal('north', 'nb1'), 157600);
    // Chaque tribu a une couleur, un signe et un nom hébreu ; les douze couleurs sont des codes valides.
    M.TRIBES.forEach((t) => {
        assert.match(t.color, /^#[0-9A-Fa-f]{6}$/, t.id);
        ['fr', 'he', 'colorFr', 'sign'].forEach((k) => assert.ok(t[k], t.id + '.' + k));
        assert.match(t.he, /[֐-׿]/);
    });
    assert.equal(new Set(M.TRIBES.map((t) => t.id)).size, 12);
});

test('les Lévites : un côté chacun, 22 300 mâles d\'un mois et plus (le texte donne 22 000), 8 580 de trente à cinquante ans (Nombres 3 et 4)', () => {
    const families = M.LEVITES.filter((l) => l.month);
    assert.equal(families.length, 3);
    assert.equal(families.reduce((n, l) => n + l.month, 0), 22300);
    assert.equal(M.LEVITES_TOTAL_TEXT, 22000);
    assert.equal(families.reduce((n, l) => n + l.work, 0), 8580);
    assert.deepEqual(M.LEVITES.map((l) => l.side).sort(), ['east', 'north', 'south', 'west']);
    M.LEVITES.forEach((l) => ['fr', 'he', 'ref', 'duty'].forEach((k) => assert.ok(l[k], l.id + '.' + k)));
});

test('les vêtements de près : le tsits porte « קדש ליהוה » sur deux lignes ; les deux épaulettes portent douze noms, ceux des douze fils', () => {
    assert.equal(M.TSITS.torah, 'קדש ליהוה');
    assert.equal(M.TSITS.lines.join(' '), 'יהוה קדש ל');
    assert.equal(M.TSITS.fingers, 2);
    const names = M.EFOD_STONES.flat();
    assert.equal(names.length, 12);
    assert.deepEqual(new Set(names), new Set(M.HOSHEN_STONES.flat().map((st) => st.tribe.he)));
    assert.deepEqual(M.EFOD_STONES.map((row) => row.length), [6, 6]);
    M.ZOOM_GARMENTS.forEach((id) => assert.ok(M.GARMENTS.find((g) => g.id === id), id));
    assert.deepEqual(M.ROBE_HEM, ['bell', 'pomegranate']);
});

test('les lieux du plus large au plus saint : onze, avec un nom hébreu, un nom français et la règle (Kélim 1:6-9)', () => {
    assert.equal(M.HOLINESS.length, 11);
    M.HOLINESS.forEach((h) => { ['he', 'fr', 'text'].forEach((k) => assert.ok(h[k], h.id + '.' + k)); assert.match(h.he, /[֐-׿]/); });
    assert.equal(M.HOLINESS[0].id, 'israel');
    assert.equal(M.HOLINESS[10].id, 'holies');
    assert.equal(new Set(M.HOLINESS.map((h) => h.id)).size, 11);
});

test('le tsits : deux dispositions (deux lignes, le Nom en haut ; une ligne), la discussion de Soucca 5a et la synthèse', () => {
    assert.deepEqual(M.TSITS.views, ['two', 'one']);
    assert.deepEqual(M.TSITS.oneLine, [M.TSITS.torah]);
    assert.equal(M.TSITS.lines[0], 'יהוה');           // le Nom en haut
    assert.equal(M.TSITS.lines[1], 'קדש ל');
    const T = M.TSITS.texts;
    ['intro', 'halakha'].forEach((k) => assert.ok(T[k].length > 80, k));
    ['two', 'one'].forEach((k) => { assert.ok(T[k].title && T[k].text.length > 80, k); });
    assert.match(T.intro, /Soucca 5a/);
    assert.match(T.two.text, /Raavad/);
    assert.match(T.two.text, /Bekhor Shor/);
    assert.match(T.one.text, /Rome/);
    assert.match(T.halakha, /valables/);
});
