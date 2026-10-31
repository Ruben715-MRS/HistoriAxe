// Les korbanot (js/korbanotData.js, js/korbanotCore.js) : les données, les filtres du tableau des offrandes et tous les calculs, vérifiés
// contre les chiffres de la Torah (Nombres 7, 15, 28-29, 3) ; la cohérence des textes de l'écran (js/app/korbanot.js) avec ui/fr.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../js/korbanotData.js');
const K = require('../js/korbanotCore.js');
const Lexicon = require('../js/lexiconCore.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const fr = JSON.parse(read('ui/fr.json')).tools;
const rows = (f) => K.filterRows(f).map(r => r.id);

// --- Le tableau des offrandes ---------------------------------------------------------------------------------------------
test('le tableau : 31 lignes, chacune complète et sourcée', () => {
    assert.equal(D.ROWS.length, 31);
    assert.equal(new Set(D.ROWS.map(r => r.id)).size, 31, 'identifiants uniques');
    D.ROWS.forEach(r => {
        assert.ok(K.TYPE_BY_ID[r.type], r.id + ' : type');
        assert.ok(r.situation && r.animal, r.id);
        assert.ok(D.SCOPES[r.scope], r.id + ' : collectif ou individuel');
        assert.ok(D.SEXES[r.sex], r.id + ' : sexe');
        assert.ok(D.DUTIES[r.duty], r.id + ' : caractère');
        assert.ok(r.species.length >= 1 && r.species.every(s => D.SPECIES[s]), r.id + ' : espèces');
        assert.match(r.ref, /\p{L}/u, r.id + ' : source');
        assert.ok(r.ref.length > 5, r.id + ' : source');
    });
});

test('le tableau : la répartition par type', () => {
    const count = {};
    D.ROWS.forEach(r => { count[r.type] = (count[r.type] || 0) + 1; });
    assert.deepEqual(count, { hatat: 11, ola: 10, acham: 2, chelamim: 5, pessah: 1, bekhor: 1, maasser: 1 });
    assert.equal(D.ROWS.filter(r => r.type === 'hatat' && r.part === 'intérieure').length, 5);
    assert.equal(D.ROWS.filter(r => r.type === 'hatat' && r.part === 'extérieure').length, 6);
    assert.equal(D.TYPES.length, 7);
});

test('le tableau : la sainteté (24 suprêmement saintes, 7 de moindre sainteté)', () => {
    assert.equal(K.filterRows({ holiness: 'suprême' }).length, 24);
    assert.equal(K.filterRows({ holiness: 'moindre' }).length, 7);
    // Les agneaux de paix de Chavouot sont comptés parmi les suprêmement saints, contrairement aux autres chelamim.
    assert.equal(K.holinessOf(D.ROWS.find(r => r.id === 'c-deux-pains')), 'suprême');
    assert.equal(K.holinessOf(D.ROWS.find(r => r.id === 'c-toda')), 'moindre');
    assert.deepEqual(rows({ holiness: 'moindre' }).sort(), ['b-bekhor', 'c-haguiga', 'c-nazir', 'c-toda', 'c-volontaire', 'm-maasser', 'p-pessah']);
});

test('le tableau : les faits de la Torah', () => {
    const get = id => D.ROWS.find(r => r.id === id);
    // Les boucs de Kippour sont des mâles (Lévitique 16:5) ; les 'hatat individuelles de faute sont des femelles, celle du prince un mâle.
    assert.equal(get('h-kippour-public').sex, 'M');
    assert.equal(get('h-individuelle').sex, 'F');
    assert.equal(get('h-prince').sex, 'M');
    assert.equal(get('h-nazir-metsora').sex, 'F');
    // Toute ola est un mâle, sauf indication contraire ; les offrandes volontaires et de remerciement ne sont pas obligatoires.
    D.ROWS.filter(r => r.type === 'ola').forEach(r => assert.equal(r.sex, 'M', r.id));
    assert.equal(get('o-volontaire').duty, 'spontane');
    assert.equal(get('c-toda').duty, 'les-deux');
    assert.equal(get('p-pessah').species.sort().join(), 'caprin,ovin');
    assert.equal(get('o-deux-pains').animal, '1 taureau, 2 béliers, 7 agneaux');
});

test('les filtres : un critère, puis plusieurs', () => {
    assert.equal(K.filterRows({}).length, 31);
    assert.equal(K.filterRows().length, 31);
    assert.equal(K.filterRows({ type: 'all', scope: '', sex: undefined }).length, 31, '« tous », vide ou absent ne filtrent pas');
    assert.equal(rows({ type: 'ola' }).length, 10);
    assert.equal(rows({ type: 'hatat' }).length, 11);
    assert.equal(rows({ type: 'ola', scope: 'collectif' }).length, 5);
    assert.deepEqual(rows({ type: 'ola', scope: 'collectif' }).sort(), ['o-deux-pains', 'o-idolatrie-collective', 'o-kayits', 'o-omer', 'o-tamid']);
    assert.equal(rows({ scope: 'collectif' }).length + rows({ scope: 'individuel' }).length, 31);
    assert.equal(rows({ species: 'bovin' }).every(id => D.ROWS.find(r => r.id === id).species.includes('bovin')), true);
    assert.ok(rows({ species: 'bovin' }).includes('h-cohen-oint'));
    assert.ok(!rows({ species: 'bovin' }).includes('o-omer'));
    // Un critère sur le sexe garde aussi les lignes « mâle ou femelle ».
    assert.equal(rows({ sex: 'F' }).length, 7);
    assert.ok(rows({ sex: 'F' }).includes('c-toda'));
    assert.ok(rows({ sex: 'M' }).includes('c-toda'));
    assert.equal(rows({ sex: 'M' }).length, 31 - 3, 'seules trois lignes sont strictement femelles');
    // Le caractère : « obligatoire ou don spontané » (la toda) répond aux deux.
    assert.ok(rows({ duty: 'obligatoire' }).includes('c-toda') && rows({ duty: 'spontane' }).includes('c-toda'));
    assert.deepEqual(rows({ duty: 'spontane' }).sort(), ['c-toda', 'c-volontaire', 'o-kayits', 'o-volontaire']);
    // Aucun résultat : une combinaison impossible.
    assert.equal(K.filterRows({ type: 'acham', sex: 'F' }).length, 0);
});

test('la recherche : sans accent ni majuscule, dans la circonstance, l\'animal, le type et la source', () => {
    assert.equal(K.filterRows({ query: 'KIPPOUR' }).length, 4);
    assert.equal(K.filterRows({ query: 'kippour' }).length, 4);
    assert.ok(K.filterRows({ query: 'methode inconnue' }).length === 0);
    assert.ok(rows({ query: 'nazir' }).includes('a-nazir-metsora'));
    assert.ok(rows({ query: 'Levitique 23' }).includes('o-omer'), 'par verset, sans accent');
    assert.ok(rows({ query: 'agneau pascal' }).includes('p-pessah'));
    assert.ok(rows({ query: 'faute' }).includes('h-individuelle'));
    assert.deepEqual(rows({ query: 'agneau pascal', type: 'ola' }), []);
});

// --- Le moussaf ---------------------------------------------------------------------------------------------------------------
test('le moussaf : les occasions et leurs sources', () => {
    assert.equal(D.MOUSSAF.length, 14);
    assert.equal(new Set(D.MOUSSAF.map(d => d.id)).size, 14);
    D.MOUSSAF.forEach(d => assert.match(d.ref, /^Nombres 2[89]:/, d.id));
    const get = id => D.MOUSSAF.find(d => d.id === id);
    // Chabbat : deux agneaux ; les fêtes : un taureau (ou deux), un bélier, sept agneaux, un bouc de 'hatat.
    assert.deepEqual([get('chabbat').bulls, get('chabbat').rams, get('chabbat').lambs, get('chabbat').goats], [0, 0, 2, 0]);
    assert.deepEqual([get('roch-hodech').bulls, get('roch-hodech').rams, get('roch-hodech').lambs, get('roch-hodech').goats], [2, 1, 7, 1]);
    assert.deepEqual([get('roch-hachana').bulls, get('kippour').bulls, get('chemini-atseret').bulls], [1, 1, 1]);
    assert.equal(get('pessah').times, 7);
});

test('le moussaf : Souccot compte 70 taureaux (13, 12, 11, 10, 9, 8, 7), 14 béliers, 98 agneaux, 7 boucs', () => {
    const p = K.moussafPresets();
    const s = K.moussafTotals(p.souccot);
    assert.deepEqual([s.bulls, s.rams, s.lambs, s.goats], [70, 14, 98, 7]);
    assert.equal(s.animals, 189);
    assert.equal(s.days, 7);
    assert.equal(s.occasions, 7);
    assert.deepEqual(D.MOUSSAF.filter(d => /^souccot-/.test(d.id)).map(d => d.bulls), [13, 12, 11, 10, 9, 8, 7]);
    // Avec Chemini Atséret : un taureau, un bélier, sept agneaux et un bouc de plus.
    const s8 = K.moussafTotals(p.souccot8);
    assert.deepEqual([s8.bulls, s8.rams, s8.lambs, s8.goats, s8.days], [71, 15, 105, 8, 8]);
});

test('le moussaf : Pessa\'h (7 jours), Roch Hachana (avec le moussaf de Roch \'Hodech), les hautes fêtes', () => {
    const pe = K.moussafTotals(['pessah']);
    assert.deepEqual([pe.bulls, pe.rams, pe.lambs, pe.goats, pe.days], [14, 7, 49, 7, 7]);
    // À Roch Hachana, on offre aussi le moussaf de Roch 'Hodech : 1 + 2 taureaux, 1 + 1 béliers, 7 + 7 agneaux, 1 + 1 boucs.
    const rh = K.moussafTotals(['roch-hachana']);
    assert.deepEqual([rh.bulls, rh.rams, rh.lambs, rh.goats, rh.days], [3, 2, 14, 2, 1]);
    // Le moussaf de Roch 'Hodech coché en plus n'est pas compté deux fois.
    assert.deepEqual(K.moussafTotals(['roch-hachana', 'roch-hodech']).bulls, 5);
    const hautes = K.moussafTotals(K.moussafPresets().hautesFetes);
    assert.equal(hautes.occasions, 2);
});

test('le moussaf : le tamid ajoute deux agneaux par jour', () => {
    assert.equal(D.TAMID.lambs, 2);
    const s = K.moussafTotals(['chabbat'], { tamid: true });
    assert.equal(s.lambs, 4);
    const pe = K.moussafTotals(['pessah'], { tamid: true });
    assert.equal(pe.lambs, 49 + 2 * 7, 'sept jours de tamid');
    const rh = K.moussafTotals(['roch-hachana'], { tamid: true });
    assert.equal(rh.lambs, 14 + 2, 'Roch Hachana et Roch \'Hodech tombent le même jour : un seul tamid');
    assert.equal(K.moussafTotals(['chabbat'], { tamid: false }).lambs, 2);
});

test('le moussaf : farine, huile et vin accompagnent chaque ola (pas le bouc)', () => {
    assert.deepEqual(D.SIDES, { bull: { flour: 3, oil: 6, wine: 6 }, ram: { flour: 2, oil: 4, wine: 4 }, lamb: { flour: 1, oil: 3, wine: 3 } });
    // Un jour de Roch 'Hodech : 2 taureaux, 1 bélier, 7 agneaux → farine 2×3 + 2 + 7 = 15 dixièmes ; vin 2×6 + 4 + 7×3 = 37 douzièmes de hin.
    const rc = K.moussafTotals(['roch-hodech']);
    assert.equal(rc.flour, 15);
    assert.equal(rc.wine, 37);
    assert.equal(rc.oil, 37);
    // Les boucs de 'hatat n'entrent pas dans le calcul : seule la ola a ses accompagnements.
    const s = K.moussafTotals(K.moussafPresets().souccot);
    assert.equal(s.flour, 70 * 3 + 14 * 2 + 98);
    assert.equal(s.wine, 70 * 6 + 14 * 4 + 98 * 3);
});

test('le moussaf : les identifiants inconnus et les doublons sont ignorés', () => {
    assert.equal(K.moussafTotals(['inconnu']).occasions, 0);
    assert.equal(K.moussafTotals([]).animals, 0);
    assert.equal(K.moussafTotals().animals, 0);
    assert.deepEqual(K.moussafTotals(['chabbat', 'chabbat']), K.moussafTotals(['chabbat']));
    const p = K.moussafPresets();
    assert.equal(p.all.length, 14);
    assert.deepEqual(p.none, []);
    [p.pessah, p.souccot, p.souccot8, p.hautesFetes, p.all].forEach(list => list.forEach(id => assert.ok(D.MOUSSAF.find(d => d.id === id), id)));
});

test('les fractions de mesure : en lettres, à la française', () => {
    assert.equal(K.hinText(3), '1/4 hin');
    assert.equal(K.hinText(4), '1/3 hin');
    assert.equal(K.hinText(6), '1/2 hin');
    assert.equal(K.hinText(12), '1 hin');
    assert.equal(K.hinText(25), '2 hin et 1/12');
    assert.equal(K.hinText(770), '64 hin et 1/6');
    assert.equal(K.hinText(0), '0 hin');
    assert.equal(K.ephaText(3), '3/10 d\'épha');
    assert.equal(K.ephaText(10), '1 épha');
    assert.equal(K.ephaText(25), '2,5 épha');
    assert.equal(K.ephaText(336), '33,6 épha');
});

// --- Les animaux --------------------------------------------------------------------------------------------------------------
test('les animaux : neuf entrées en trois familles, avec leur âge', () => {
    assert.equal(D.ANIMALS.length, 9);
    assert.deepEqual(Object.keys(D.ANIMAL_GROUPS), ['bovins', 'petit-betail', 'oiseaux']);
    D.ANIMALS.forEach(a => {
        assert.ok(D.ANIMAL_GROUPS[a.group], a.id);
        assert.match(a.he, /[א-ת]/, a.id + ' : en hébreu');
        assert.ok(a.note.length > 10, a.id);
    });
    assert.equal(D.ANIMALS.filter(a => a.group === 'oiseaux').length, 2);
    assert.match(D.ANIMALS.find(a => a.id === 'taureau').note, /treize mois.*troisième année/);
    assert.match(D.ANIMALS.find(a => a.id === 'belier').note, /treize mois.*deuxième année/);
});

// --- Les princes --------------------------------------------------------------------------------------------------------------
test('les princes : douze jours, douze tribus, des versets qui se suivent', () => {
    assert.equal(D.PRINCES.length, 12);
    assert.deepEqual(D.PRINCES.map(p => p.day), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(new Set(D.PRINCES.map(p => p.tribe)).size, 12);
    D.PRINCES.forEach((p, i) => {
        assert.match(p.ref, /^Nombres 7:\d+-\d+$/);
        const [from, to] = p.ref.match(/(\d+)-(\d+)/).slice(1).map(Number);
        assert.equal(from, 12 + 6 * i, 'six versets par prince');
        assert.equal(to, from + 5);
    });
    assert.equal(D.PRINCES[0].tribe, 'Juda');
    assert.equal(D.PRINCES[11].tribe, 'Nephtali');
});

test('les princes : l\'offrande de chacun, puis douze fois (Nombres 7:84-88)', () => {
    const o = D.PRINCE_OFFERING;
    assert.deepEqual([o.silverBowl, o.silverBasin, o.goldLadle], [130, 70, 10]);
    const one = K.princesTotals([1]);
    assert.equal(one.silver, 200);
    assert.equal(one.gold, 10);
    assert.equal(one.animals, 1 + 1 + 1 + 1 + 2 + 5 + 5 + 5);
    assert.equal(one.animals, 21);
    const all = K.princesTotals([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    assert.equal(all.silver, 2400, 'Nombres 7:85');
    assert.equal(all.gold, 120, 'Nombres 7:86');
    assert.deepEqual([all.olaBulls, all.olaRams, all.olaLambs, all.hatatGoats], [12, 12, 12, 12], 'Nombres 7:87');
    assert.deepEqual([all.chelamimOxen, all.chelamimRams, all.chelamimGoats, all.chelamimLambs], [24, 60, 60, 60], 'Nombres 7:88');
    assert.equal(all.animals, 252);
    assert.equal(all.ola, 36);
    assert.equal(all.chelamim, 204);
});

test('les princes : jours invalides ou répétés ignorés', () => {
    assert.equal(K.princesTotals([]).n, 0);
    assert.equal(K.princesTotals().animals, 0);
    assert.equal(K.princesTotals([1, 1, 1]).n, 1);
    assert.equal(K.princesTotals([0, 13, -2, 5]).n, 1);
    assert.equal(K.princesTotals([3, 7]).silver, 400);
});

// --- Les dons au cohen --------------------------------------------------------------------------------------------------------
test('les vingt-quatre dons : dix, quatre et dix, numérotés de 1 à 24', () => {
    assert.equal(D.GIFTS.length, 24);
    assert.deepEqual(D.GIFTS.map(g => g.n), Array.from({ length: 24 }, (_, i) => i + 1));
    assert.equal(K.giftsByGroup('temple').length, 10);
    assert.equal(K.giftsByGroup('jerusalem').length, 4);
    assert.equal(K.giftsByGroup('pays').length, 10);
    assert.equal(K.giftsByGroup('all').length, 24);
    assert.equal(K.giftsByGroup().length, 24);
    Object.keys(D.GIFT_GROUPS).forEach(g => assert.equal(K.giftsByGroup(g).length, D.GIFT_GROUPS[g].count));
    // Les groupes se suivent : 1-10 dans le Temple, 11-14 à Jérusalem, 15-24 dans le pays.
    D.GIFTS.forEach(g => assert.equal(g.group, g.n <= 10 ? 'temple' : g.n <= 14 ? 'jerusalem' : 'pays', 'don ' + g.n));
    D.GIFTS.forEach(g => { assert.match(g.he, /[א-ת]/, 'don ' + g.n); assert.ok(g.text.length > 20 && g.ref.length > 5, 'don ' + g.n); });
});

test('les prélèvements et dîmes : le calcul', () => {
    const s = K.titheBreakdown(100, 50, 'sheni');
    assert.equal(s.terumah, 2);
    assert.equal(s.maasserRichon, 9.8);
    assert.equal(s.terumatMaasser, 0.98);
    assert.equal(s.levi, 8.82);
    assert.equal(s.second, 8.82);
    assert.equal(s.owner, 79.38);
    // Tout est réparti : rien ne se perd.
    assert.ok(Math.abs(s.terumah + s.terumatMaasser + s.levi + s.second + s.owner - 100) < 0.011);
    // Une terouma généreuse (1/40) ou mesquine (1/60).
    assert.equal(K.titheBreakdown(100, 40).terumah, 2.5);
    assert.equal(K.titheBreakdown(120, 60).terumah, 2);
    assert.equal(K.titheBreakdown(100, 99).den, 50, 'une proportion inconnue retombe sur le cinquantième');
    assert.equal(K.titheBreakdown(1000, 50, 'ani').kind, 'ani');
    assert.equal(K.titheBreakdown(1000, 50, 'autre').kind, 'sheni');
    assert.equal(K.titheBreakdown(1000, 50, 'ani').second, K.titheBreakdown(1000, 50, 'sheni').second, 'même quantité, destinataire différent');
    // Quantités invalides.
    assert.equal(K.titheBreakdown(-5).total, 0);
    assert.equal(K.titheBreakdown('abc').owner, 0);
    assert.equal(K.titheBreakdown(0).terumah, 0);
    // Les lignes du texte : terouma (1/50 d'un tonneau de 1000 = 20), dîme (98), terouma de la dîme (9,8), maasser (88,2), reste (793,8).
    const k = K.titheBreakdown(1000, 50, 'ani');
    assert.deepEqual([k.terumah, k.maasserRichon, k.terumatMaasser, k.second, k.owner], [20, 98, 9.8, 88.2, 793.8]);
    assert.deepEqual(D.TEROUMA.map(x => x.den), [40, 50, 60]);
    assert.deepEqual(D.TITHE_YEARS.map(x => x.id), ['sheni', 'ani']);
});

test('le rachat des premiers-nés : 22 273 − 22 000 = 273 premiers-nés, à cinq chekels = 1 365 chekels (Nombres 3)', () => {
    const r = K.levitesRedemption();
    assert.equal(r.levites, 7500 + 8600 + 6200);
    assert.equal(r.levites, 22300);
    assert.equal(r.counted, 22000);
    assert.equal(r.excess, 273);
    assert.equal(r.shekels, 1365);
    assert.equal(r.shekels, 273 * 5);
    assert.equal(r.ref, 'Nombres 3:21-51');
});

// --- Les prémices ------------------------------------------------------------------------------------------------------------
test('les prémices : les sept espèces et les dix étapes de la procession', () => {
    assert.equal(D.SEVEN_SPECIES.length, 7);
    assert.deepEqual(D.SEVEN_SPECIES.map(s => s.id), ['ble', 'orge', 'vigne', 'figue', 'grenade', 'olive', 'miel']);
    assert.equal(D.SPECIES_REF, 'Deutéronome 8:8');
    assert.equal(D.BIKKURIM_STEPS.length, 10);
    D.BIKKURIM_STEPS.forEach((s, i) => { assert.ok(s.fr && s.text.length > 30 && s.ref, 'étape ' + (i + 1)); });
    assert.match(D.BIKKURIM_STEPS[7].ref, /Deutéronome 26:3/);
});

test('les mots hébreux : au moins la plupart ont une fiche dans le dictionnaire', () => {
    const linked = (list) => list.filter(x => Lexicon.search(x.key).results.length > 0).length;
    assert.ok(linked(D.SEVEN_SPECIES) >= 6, 'sept espèces : ' + linked(D.SEVEN_SPECIES));
    assert.ok(linked(D.TYPES) >= 5, 'types d\'offrandes : ' + linked(D.TYPES));
    assert.ok(linked(D.ANIMALS) >= 6, 'animaux : ' + linked(D.ANIMALS));
});

// --- Les textes et l'intégration -----------------------------------------------------------------------------------------------
test('chaque texte de l\'écran existe dans ui/fr.json', () => {
    const code = read('js/app/korbanot.js');
    const keys = new Set();
    // Les préfixes construits (`korbanot_tab_` + identifiant, `korbanot_lead_` + identifiant) se terminent par « _ » : leurs clés complètes sont ajoutées plus bas.
    for (const m of code.matchAll(/t\('tools\.(korbanot_[a-z0-9_]+)'/g)) if (!m[1].endsWith('_')) keys.add(m[1]);
    for (const m of code.matchAll(/\['[a-zA-Z0-9]+', 'tools\.(korbanot_[a-z0-9_]+)'\]/g)) keys.add(m[1]);
    ['offrandes', 'moussaf', 'animaux', 'princes', 'dons', 'premices'].forEach(tab => { keys.add('korbanot_tab_' + tab); keys.add('korbanot_lead_' + tab); });
    ['title', 'desc', 'intro', 'tabs_aria'].forEach(k => keys.add('korbanot_' + k));
    ['prince_ola', 'prince_hatat', 'prince_chelamim'].forEach(k => keys.add('korbanot_' + k));
    assert.ok(keys.size >= 50, 'clés relevées : ' + keys.size);
    keys.forEach(k => assert.ok(fr[k], 'tools.' + k));
    // Les textes avec paramètres gardent leurs paramètres.
    assert.match(fr.korbanot_count, /\{n\}.*\{total\}/);
    assert.match(fr.korbanot_totals_sides, /\{flour\}.*\{oil\}.*\{wine\}/);
});

test('l\'outil est branché : écran, carte de l\'Atelier, scripts, cache hors ligne', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    assert.ok(html.includes('id="screen-tool-korbanot"'));
    assert.ok(html.includes('id="tool-korbanot-tabs"') && html.includes('id="tool-korbanot-body"'));
    assert.ok(html.includes("openTool('korbanot', 'screen-tools')"));
    ['js/korbanotData.js', 'js/korbanotCore.js', 'js/app/korbanot.js'].forEach(f => {
        assert.ok(html.includes(`<script src="${f}"></script>`), f + ' dans index.html');
        assert.ok(sw.includes(`'./${f}'`), f + ' dans sw.js');
    });
    // Les données avant le calcul, le calcul avant l'écran.
    const order = ['js/korbanotData.js', 'js/korbanotCore.js', 'js/app/korbanot.js'].map(f => html.indexOf(`<script src="${f}">`));
    assert.ok(order[0] < order[1] && order[1] < order[2]);
    const tools = read('js/app/tools.js');
    assert.match(tools, /korbanot: 'screen-tool-korbanot'/);
    assert.match(tools, /korbanot: toolKorbanotInit/);
    // La carte vient après « Textes de référence » et avant le dictionnaire.
    const at = (s) => html.indexOf(s);
    assert.ok(at("openTool('commandments'") < at("openTool('korbanot'") && at("openTool('korbanot'") < at("openTool('lexicon'"));
});
