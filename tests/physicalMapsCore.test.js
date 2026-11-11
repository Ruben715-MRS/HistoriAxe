// La carte physique (js/physicalMapsCore.js + assets/geo/physical.json) : la géométrie sur de vrais repères, les points, le tirage, et l'intégrité des données.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../js/physicalMapsCore.js');

const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/physical.json'), 'utf8'));
const items = data.items;
const byName = n => { const it = items.find(i => i.n.startsWith(n)); assert.ok(it, n + ' introuvable'); return it; };

test('les données : identifiants uniques, genres connus, niveaux 1 à 3, cadre et ancre cohérents', () => {
    assert.ok(items.length >= 340);
    assert.equal(new Set(items.map(i => i.id)).size, items.length);
    items.forEach(it => {
        assert.ok(P.kindById(it.k), it.id + ' : genre inconnu');
        assert.ok([1, 2, 3].includes(it.t), it.id + ' : niveau');
        assert.ok(it.n && it.s, it.id + ' : nom et sous-type');
        const [w, s, e, n] = it.b;
        assert.ok(w <= e && s <= n && w >= -180 && e <= 180 && s >= -90 && n <= 90, it.id + ' : cadre');
        assert.ok(it.c[0] >= w - 0.01 && it.c[0] <= e + 0.01 && it.c[1] >= s - 0.01 && it.c[1] <= n + 0.01, it.id + ' : ancre dans le cadre');
        const polygon = it.g.type.endsWith('Polygon');
        const expected = ['river', 'canal'].includes(it.k) ? 'line' : ['peak', 'volcano', 'pass'].includes(it.k) ? 'point' : 'polygon';
        assert.equal(polygon ? 'polygon' : it.g.type === 'Point' ? 'point' : 'line', expected, it.id + ' : lignes pour fleuves et canaux, points pour les sommets, surfaces pour le reste');
        // Une surface est étiquetée À L'INTÉRIEUR d'elle-même ; une ligne, sur un de ses sommets ; un sommet, sur lui-même.
        if (polygon) assert.ok(P.contains(it.g, it.c[0], it.c[1]), it.id + ' : ancre hors de la forme');
        else assert.ok(P.distanceTo(it.g, it.c[0], it.c[1]).km < 1, it.id + ' : ancre loin de la ligne');
    });
});

test('il y a de quoi jouer dans chaque genre, et les incontournables y sont', () => {
    const min = { sea: 40, strait: 15, canal: 4, river: 30, lake: 10, desert: 10, mountain: 15, plateau: 8, peak: 15, forest: 9, volcano: 15, island: 35, peninsula: 12, pass: 15 };
    Object.keys(min).forEach(k => assert.ok(items.filter(i => i.k === k).length >= min[k], k));
    ['Nil', 'Amazone', 'Danube', 'mer Méditerranée', 'mer Noire', 'mer Caspienne', 'Sahara', 'Himalaya', 'canal de Suez', 'canal de Panama', 'détroit de Gibraltar', 'détroit de Béring', "détroit d'Ormuz", 'Bosphore']
        .forEach(n => byName(n));
});

test('les repères tombent où ils doivent : dedans = 0 km, 100 points', () => {
    const inside = (name, lon, lat) => { const j = P.judge(byName(name), lon, lat); assert.equal(j.km, 0, name); assert.equal(j.points, 100); assert.equal(j.verdict, 'exact'); };
    inside('Sahara', 15, 23);
    inside('mer Méditerranée', 18, 35);
    inside('mer Noire', 34, 43);
    inside('mer Caspienne', 50.5, 41.5);
    inside('golfe Persique', 51.5, 27);
    inside('Himalaya', 85, 28);
    inside('Alpes', 8, 46.4);
    inside('lac Baïkal', 108, 53.5);
    inside('désert de Gobi', 105, 42);
    inside("détroit d'Ormuz", 56.4, 26.6);
    inside('océan Indien', 80, -20);
});

test('un fleuve se touche à la tolérance près ; plus loin, les points baissent', () => {
    const nil = byName('Nil');
    const caire = P.judge(nil, 31.25, 30.05);
    assert.ok(caire.km < 30, 'Le Caire est sur le Nil : ' + caire.km);
    assert.equal(caire.verdict, 'exact');
    assert.equal(caire.points, 100);
    const alger = P.judge(nil, 3.06, 36.75);   // Alger : loin du Nil
    assert.ok(alger.km > 1500 && alger.points < 5 && alger.verdict === 'far');
    const mississippi = P.judge(byName('Mississippi'), -90.1, 29.95);   // La Nouvelle-Orléans
    assert.equal(mississippi.verdict, 'exact');
});

test('le canal de Suez : Ismailia est dessus, Alexandrie à quelque 200 km', () => {
    const suez = byName('canal de Suez');
    assert.equal(P.judge(suez, 32.27, 30.59).verdict, 'exact');
    const alex = P.judge(suez, 29.92, 31.2);
    assert.ok(alex.km > 150 && alex.km < 300, 'Alexandrie : ' + alex.km);
    assert.ok(alex.points < P.CLOSE_POINTS && alex.points > 10, 'points ' + alex.points);
});

test('hors de la forme : la distance est au bord le plus proche, le point proche est sur la forme', () => {
    const sahara = byName('Sahara');
    const j = P.judge(sahara, 15, 50);   // l'Allemagne
    assert.ok(j.km > 1500 && j.km < 3000, 'km ' + j.km);
    assert.ok(P.distanceTo(sahara.g, j.nearest[0], j.nearest[1]).km < 5, 'le point proche est sur le bord');
    // Les points ne montent jamais quand on s'éloigne.
    const near = P.judge(sahara, 15, 38).points, far = P.judge(sahara, 15, 50).points;
    assert.ok(near > far);
});

test('un trou n\'est pas dedans', () => {
    const donut = { type: 'Polygon', coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]] };
    assert.equal(P.contains(donut, 1, 1), true);
    assert.equal(P.contains(donut, 5, 5), false);
    assert.ok(Math.abs(P.distanceTo(donut, 5, 5).km - 1 * 111.195) < 2, 'à 1° du bord du trou');
});

test('l\'océan a son barème, plus large ; la tolérance des fleuves et canaux est celle du genre', () => {
    assert.equal(P.scaleKm({ k: 'sea', s: 'océan' }), P.OCEAN_SCALE_KM);
    assert.ok(P.scaleKm({ k: 'sea', s: 'mer' }) < P.OCEAN_SCALE_KM);
    assert.equal(P.toleranceKm({ k: 'river' }), 30);
    assert.equal(P.toleranceKm({ k: 'desert' }), 0);
});

test('formatKm', () => {
    assert.equal(P.formatKm(0.2), 'moins de 1 km');
    assert.equal(P.formatKm(42.4), '42 km');
    assert.equal(P.formatKm(1234), '1 230 km');
});

test('le tirage : des éléments distincts, du genre demandé, reproductible, plus de faciles que de difficiles', () => {
    const rivers = P.pool(items, ['river']);
    assert.ok(rivers.length > 30 && rivers.every(i => i.k === 'river'));
    assert.equal(P.pool(items, []).length, items.length);
    const seed = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
    const a = P.draw(rivers, 10, seed()), b = P.draw(rivers, 10, seed());
    assert.deepEqual(a.map(i => i.id), b.map(i => i.id));
    assert.equal(new Set(a.map(i => i.id)).size, 10);
    assert.equal(P.draw(rivers.slice(0, 3), 10, seed()).length, 3, 'pas plus que le vivier');
    const r = seed(); let easy = 0, hard = 0;
    for (let i = 0; i < 300; i++) P.draw(items, 1, r).forEach(it => { if (it.t === 1) easy++; if (it.t === 3) hard++; });
    assert.ok(easy > 0 && hard > 0);
    const share = k => items.filter(i => i.t === k).length / items.length;
    assert.ok(easy / 300 > share(1) * 1.2, 'les très connus sont favorisés');
});

test('au toucher : une ligne passe avant une surface, la plus petite surface avant la plus grande', () => {
    const order = P.hitOrder([byName('Sahara'), byName('désert de Libye'), byName('Nil')]).map(i => i.n);
    assert.equal(order[0], 'Nil');
    assert.ok(order.indexOf('désert de Libye') < order.indexOf('Sahara'));
});

test('le fichier de relief existe, en WebP', () => {
    const buf = fs.readFileSync(path.join(root, 'assets/geo/relief.webp'));
    assert.equal(buf.slice(0, 4).toString(), 'RIFF');
    assert.equal(buf.slice(8, 12).toString(), 'WEBP');
});

// --- Récompenses : records, XP, trophées, synchronisation -------------------------------------------------------
test('la clé de sélection : « all » si tout ou rien, sinon les genres triés', () => {
    assert.equal(P.configKey([]), 'all');
    assert.equal(P.configKey(P.KINDS.map(k => k.id)), 'all');
    assert.equal(P.configKey(['river', 'sea']), 'river+sea');
    assert.equal(P.configKey(['sea', 'river', 'river', 'inconnu']), 'river+sea');
});

test('un record par sélection ; l\'historique est borné ; les compteurs montent', () => {
    let state = P.emptyState();
    let r = P.recordGame(state, { at: 1, key: 'all', score: 500, exact: 4, total: 10 });
    assert.equal(r.isRecord, true); assert.equal(r.previous, null);
    r = P.recordGame(r.state, { at: 2, key: 'all', score: 400, exact: 3, total: 10 });
    assert.equal(r.isRecord, false); assert.equal(r.previous.score, 500);
    r = P.recordGame(r.state, { at: 3, key: 'river', score: 400, exact: 2, total: 10 });
    assert.equal(r.isRecord, true, 'une autre sélection a son propre record');
    assert.equal(r.state.games, 3); assert.equal(r.state.exact, 9);
    assert.deepEqual(Object.keys(r.state.best).sort(), ['all', 'river']);
    for (let i = 0; i < 40; i++) r = P.recordGame(r.state, { at: 10 + i, key: 'all', score: 1, exact: 0, total: 10 });
    assert.equal(r.state.history.length, P.HISTORY_MAX);
    assert.equal(r.state.history[0].at, 49, 'le plus récent d\'abord');
    assert.equal(P.recordGame(P.emptyState(), { at: 1, key: 'all', score: 0, exact: 0, total: 10 }).isRecord, false, 'zéro n\'est pas un record');
});

test('normalizeState rejette le bruit', () => {
    assert.deepEqual(P.normalizeState(null), P.emptyState());
    assert.deepEqual(P.normalizeState('x'), P.emptyState());
    const s = P.normalizeState({ best: { all: { score: 'a' }, river: { score: 300.7, at: 5 } }, history: [{ at: 1 }, { at: 2, score: 3 }], games: -2, exact: 7.9 });
    assert.deepEqual(s.best, { river: { score: 300, at: 5 } });
    assert.equal(s.history.length, 1);
    assert.equal(s.games, 0); assert.equal(s.exact, 7);
});

test('l\'XP : un cinquième des points, comme le Quiz des pays', () => {
    assert.equal(P.xpFor(1000), 200);
    assert.equal(P.xpFor(503), 101);
    assert.equal(P.xpFor(0), 0);
    assert.equal(P.xpFor(99999), 300);
    assert.equal(P.xpFor(1000), require('../js/geoQuizSessionCore.js').xpFor(1000), 'même barème');
});

test('les trophées : dix parties, 900 points, 700 points sur tout', () => {
    const earned = i => P.badgesEarned(Object.assign({ score: 0, total: 10, key: 'all', games: 1 }, i));
    assert.deepEqual(earned({}), []);
    assert.deepEqual(earned({ games: 10 }), ['relief_explorateur']);
    assert.deepEqual(earned({ score: 900 }), ['relief_precis', 'relief_complet']);
    assert.deepEqual(earned({ score: 900, key: 'river' }), ['relief_precis']);
    assert.deepEqual(earned({ score: 750, key: 'all' }), ['relief_complet']);
    assert.deepEqual(earned({ score: 1000, total: 5 }), [], 'une petite sélection (cinq manches) ne donne pas de trophée de score');
    const gam = fs.readFileSync(path.join(root, 'js/gamification.js'), 'utf8');
    ['relief_explorateur', 'relief_precis', 'relief_complet'].forEach(id => {
        assert.ok(gam.includes(`id: "${id}"`), id + ' dans BADGES_CONFIG');
        assert.ok(JSON.parse(fs.readFileSync(path.join(root, 'ui/fr.json'), 'utf8')).gamification.badges[id].name, id + ' dans ui/fr.json');
    });
});

test('la synchronisation : clé dans SYNC_KEYS, fusion sans perte ni doublon', () => {
    const S = require('../js/storage.js');
    const storage = fs.readFileSync(path.join(root, 'js/storage.js'), 'utf8');
    assert.match(storage, /const SYNC_KEYS = \[[^\]]*PHYSICAL_KEY/);
    assert.match(storage, /removeItem\(PHYSICAL_KEY\)/, 'effacée à la réinitialisation');
    const a = { v: 1, best: { all: { score: 500, at: 1 }, river: { score: 200, at: 2 } }, history: [{ at: 2, key: 'river', score: 200 }, { at: 1, key: 'all', score: 500 }], games: 2, exact: 5 };
    const b = { v: 1, best: { all: { score: 700, at: 9 } }, history: [{ at: 9, key: 'all', score: 700 }, { at: 1, key: 'all', score: 500 }], games: 3, exact: 4 };
    const m = S.mergePhysical(a, b);
    assert.deepEqual(m.best, { all: { score: 700, at: 9 }, river: { score: 200, at: 2 } });
    assert.deepEqual(m.history.map(g => g.at), [9, 2, 1], 'la partie jouée sur les deux n\'est comptée qu\'une fois');
    assert.equal(m.games, 3); assert.equal(m.exact, 5);
    assert.deepEqual(S.mergePhysical(b, a).best, m.best);
    assert.deepEqual(S.mergePhysical(a, undefined), a);
    assert.deepEqual(S.mergeSyncableStates({ [S.PHYSICAL_KEY]: a }, { [S.PHYSICAL_KEY]: b })[S.PHYSICAL_KEY].best, m.best);
});

// --- Fiches enrichies ------------------------------------------------------------------------------------------------
const factsDoc = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/physical-facts.json'), 'utf8'));

test('chaque élément a sa fiche, et rien que les champs de son genre', () => {
    const ids = new Set(items.map(i => i.id));
    assert.deepEqual(Object.keys(factsDoc.facts).filter(id => !ids.has(id)), [], 'fiche sans élément');
    items.forEach(it => {
        const f = factsDoc.facts[it.id];
        assert.ok(f, it.id + ' : pas de fiche');
        const allowed = new Set(P.FACT_FIELDS[it.k].map(x => x[0]).concat(['n']));
        Object.keys(f).forEach(k => assert.ok(allowed.has(k), `${it.id} : champ « ${k} » hors du genre ${it.k}`));
        Object.values(f).forEach(v => assert.ok(typeof v === 'string' && v.trim() === v && v.length > 1, it.id + ' : valeur vide ou mal formée'));
        assert.ok(f.n && f.n.length >= 30, it.id + ' : « À retenir » manquant ou trop court');
        assert.ok(f.n.endsWith('.'), it.id + ' : « À retenir » sans point final');
        assert.ok(P.factRows(it, f).length >= 1, it.id + ' : aucune ligne');
    });
});

test('les champs essentiels : un fleuve a une longueur et une embouchure, un canal une date, une montagne un sommet (sauf le Kunlun)', () => {
    items.forEach(it => {
        const f = factsDoc.facts[it.id];
        if (it.k === 'river') { assert.ok(f.len && f.mouth && f.cty && f.src, it.id); assert.match(f.len, /^≈ [\d  ]+ km$/, it.id); }
        if (it.k === 'canal') assert.ok(f.len && f.year && f.link && f.cty, it.id);
        if (it.k === 'strait') assert.ok(f.link && f.cty, it.id);
        if (it.k === 'mountain' && it.id !== 'mountain-kunlun') assert.match(f.top, /, [\d  ]+ m$/, it.id);
        if (it.k === 'desert') assert.ok(f.type && f.area && f.cty, it.id);
        if (it.k === 'peak') { assert.match(f.ele, /[\d  ]+ m/, it.id); assert.ok(f.rng && f.cty, it.id); }
        if (it.k === 'plateau') assert.ok(f.alt && f.cty, it.id);
        if (it.k === 'volcano') assert.ok(f.type && f.cty && f.last, it.id);
        if (it.k === 'pass') { assert.match(f.ele, /[\d  ]+ m/, it.id); assert.ok(f.rng && f.link && f.cty, it.id); }
        if (it.k === 'island') assert.ok(f.cty, it.id);
        if (it.k === 'peninsula') assert.ok(f.cty, it.id);
        if (it.k === 'forest') assert.ok(f.type && f.cty, it.id);
    });
});

test('quelques repères qu\'il ne faut pas déformer', () => {
    const F = id => factsDoc.facts[id];
    assert.match(F('mountain-himalaya').top, /Everest, 8 849 m/);
    assert.equal(F('peak-everest').ele, '8 849 m');
    assert.equal(F('peak-mont-blanc').ele, '4 806 m');
    assert.equal(F('peak-k2').ele, '8 611 m');
    assert.match(F('mountain-alpes').top, /mont Blanc, 4 806 m/);
    assert.match(F('river-nil').len, /6 650/);
    assert.match(F('canal-canal-de-suez').year, /1869/);
    assert.match(F('canal-canal-de-panama').year, /1914/);
    assert.match(F('lake-lac-baikal').depth, /1 642 m/);
    assert.match(F('desert-sahara').area, /9,2 millions/);
    assert.match(F('river-danube').cty, /Allemagne.*Ukraine/);
    assert.equal(F('river-danube').cty.split(', ').length, 10, 'dix pays');
});

test('factRows : l\'ordre du genre, sans les champs absents ; sans fiche, rien', () => {
    const rows = P.factRows({ k: 'river' }, { mouth: 'mer', len: '≈ 1 km', n: 'x' });
    assert.deepEqual(rows.map(r => r.label), ['Longueur', 'Embouchure']);
    assert.deepEqual(P.factRows({ k: 'river' }, undefined), []);
    assert.deepEqual(P.factRows({ k: 'inconnu' }, { len: 'x' }), []);
});

// --- Nouveaux genres : sommets (points), plateaux, forêts ------------------------------------------------------------------
test('un sommet est un point : à moins de la tolérance, c\'est dedans ; plus loin, la distance est à lui', () => {
    const everest = byName('Everest');
    assert.equal(everest.g.type, 'Point');
    assert.equal(P.judge(everest, 86.925, 27.988).verdict, 'exact');
    assert.equal(P.judge(everest, 86.9, 28.1).verdict, 'exact', 'à ~13 km : dans la tolérance de 30 km');
    const katmandou = P.judge(everest, 85.32, 27.7);   // Katmandou, à environ 170 km
    assert.ok(katmandou.km > 140 && katmandou.km < 210, 'km ' + katmandou.km);
    assert.ok(katmandou.points > 40 && katmandou.points < P.CLOSE_POINTS && katmandou.verdict === 'far', 'points ' + katmandou.points);
    assert.ok(P.judge(byName('mont Blanc'), 6.0, 46.0).km < 80);
    // Au toucher, un sommet passe avant les surfaces (il est minuscule).
    assert.equal(P.hitOrder([byName('Himalaya'), everest])[0].n, 'Everest');
});

test('plateaux et forêts : dedans = 0 km', () => {
    assert.equal(P.judge(byName('plateau tibétain'), 88, 33).verdict, 'exact');
    assert.equal(P.judge(byName('forêt amazonienne'), -62, -3).verdict, 'exact');
    assert.equal(P.judge(byName('forêt du bassin du Congo'), 23, 0).verdict, 'exact');
    assert.equal(P.judge(byName('forêt amazonienne'), 23, 0).verdict, 'far');
});

// --- Maîtrise par élément ---------------------------------------------------------------------------------------------
test('la maîtrise : jamais vu, à revoir, en cours, maîtrisé (règle des pays du Quiz des pays)', () => {
    const G = require('../js/geoQuizSessionCore.js');
    assert.equal(P.masteryOf(undefined), 'new');
    const run = r => ({ n: r.length, ok: r.split('').filter(c => c === '1').length, last: 1, run: r });
    ['1', '11', '0', '10', '011', '1101', '11111', '11011', '01111', '00110', '110', '0000'].forEach(r => assert.equal(P.masteryOf(run(r)), G.masteryOf(run(r)), 'même règle que les pays : ' + r));
    assert.equal(P.masteryOf(run('111')), 'mastered');
    assert.equal(P.masteryOf(run('11')), 'learning', 'pas encore trois manches');
    assert.equal(P.masteryOf(run('110')), 'weak', 'la dernière est ratée');
});

test('trackRound enregistre la manche, borne les dernières à cinq, et ne touche pas aux records', () => {
    let st = P.emptyState();
    for (let i = 0; i < 7; i++) st = P.trackRound(st, 'river-nil', i % 2 === 0, 100 + i);
    assert.equal(st.items['river-nil'].n, 7);
    assert.equal(st.items['river-nil'].ok, 4);
    assert.equal(st.items['river-nil'].run, '10101', 'les cinq dernières manches');
    assert.equal(st.items['river-nil'].run.length, P.RUN_MAX);
    assert.equal(st.items['river-nil'].last, 106);
    assert.deepEqual(st.best, {});
    assert.deepEqual(P.normalizeState(st).items, st.items, 'normalizeState garde la maîtrise');
    assert.deepEqual(P.normalizeState({ items: { a: { n: 'x' }, b: { n: 2, ok: 9, run: '1x' }, c: { n: 2, ok: 5, run: '11' } } }).items, { c: { n: 2, ok: 2, last: 0, run: '11' } }, 'le bruit est rejeté, ok est borné par n');
});

test('weakTargets : les éléments à revoir d\'abord (les plus ratés en tête), puis en cours, puis jamais vus (les plus connus), puis maîtrisés', () => {
    const mk = (id, t) => ({ id, t });
    const items = [mk('mastered', 1), mk('new3', 3), mk('new1', 1), mk('learning', 2), mk('weakA', 2), mk('weakB', 2)];
    let st = P.emptyState();
    ['111', '111'].forEach(() => {});
    [true, true, true].forEach((ok, i) => { st = P.trackRound(st, 'mastered', ok, 10 + i); });
    [true, true].forEach((ok, i) => { st = P.trackRound(st, 'learning', ok, 20 + i); });
    [true, false].forEach((ok, i) => { st = P.trackRound(st, 'weakA', ok, 30 + i); });           // 1/2, dernière ratée
    [false, false].forEach((ok, i) => { st = P.trackRound(st, 'weakB', ok, 40 + i); });           // 0/2
    const order = P.weakTargets(st, items, 6, () => 0.5).map(i => i.id);
    assert.deepEqual(order, ['weakB', 'weakA', 'learning', 'new1', 'new3', 'mastered']);
    assert.deepEqual(P.weakTargets(st, items, 2, () => 0.5).map(i => i.id), ['weakB', 'weakA']);
    const c = P.masteryCounts(st, items);
    assert.deepEqual(c, { mastered: 1, learning: 1, weak: 2, new: 2, total: 6 });
});

test('la révision : mélange sans changer le choix ; XP réduite de moitié', () => {
    const r = P.draw([1, 2, 3, 4, 5].map(i => ({ id: i })), 5, () => 0.3, true);
    assert.deepEqual(r.map(x => x.id).sort(), [1, 2, 3, 4, 5]);
    assert.equal(P.draw([1, 2, 3].map(i => ({ id: i })), 2, () => 0.3, true).length, 2);
    assert.equal(P.xpFor(1000, { review: true }), 100);
    assert.equal(P.xpFor(1000), 200);
});

test('trophée « Maître du relief » : 50 éléments maîtrisés', () => {
    assert.deepEqual(P.badgesEarned({ score: 0, total: 10, key: 'all', games: 1, mastered: 49 }), []);
    assert.deepEqual(P.badgesEarned({ score: 0, total: 10, key: 'all', games: 1, mastered: 50 }), ['relief_maitre']);
    assert.ok(fs.readFileSync(path.join(root, 'js/gamification.js'), 'utf8').includes('id: "relief_maitre"'));
    assert.ok(JSON.parse(fs.readFileSync(path.join(root, 'ui/fr.json'), 'utf8')).gamification.badges.relief_maitre.name);
});

test('la synchronisation fusionne aussi la maîtrise : le plus grand compte, les dernières manches de l\'appareil le plus récent', () => {
    const S = require('../js/storage.js');
    const a = { v: 1, best: {}, history: [], games: 0, exact: 0, items: { x: { n: 5, ok: 4, last: 100, run: '11011' }, y: { n: 2, ok: 1, last: 50, run: '01' } } };
    const b = { v: 1, best: {}, history: [], games: 0, exact: 0, items: { x: { n: 3, ok: 3, last: 200, run: '111' }, z: { n: 1, ok: 1, last: 10, run: '1' } } };
    const m = S.mergePhysical(a, b);
    assert.deepEqual(m.items.x, { n: 5, ok: 4, last: 200, run: '111' });
    assert.deepEqual(Object.keys(m.items).sort(), ['x', 'y', 'z']);
    assert.deepEqual(S.mergePhysical(b, a).items.x, m.items.x);
});

test('les volcans : des points, pas de doublon avec les sommets, et les éruptions célèbres dans les fiches', () => {
    const volcans = items.filter(i => i.k === 'volcano');
    assert.ok(volcans.length >= 20 && volcans.every(v => v.g.type === 'Point' && v.s === 'volcan'));
    const sommets = items.filter(i => i.k === 'peak').map(i => i.n);
    volcans.forEach(v => assert.ok(!sommets.includes(v.n), v.n + ' est à la fois sommet et volcan'));
    ['Etna', 'Vésuve', 'Krakatoa', 'montagne Pelée'].forEach(n => assert.ok(volcans.some(v => v.n === n), n));
    const F = n => factsDoc.facts[volcans.find(v => v.n === n).id];
    assert.match(F('Vésuve').last, /79/);
    assert.match(F('Krakatoa').last, /1883/);
    assert.match(F('Tambora').last, /1815/);
    assert.match(F('montagne Pelée').last, /1902/);
    assert.match(F('mont Saint Helens').last, /1980/);
    assert.match(F('Pinatubo').last, /1991/);
    assert.equal(P.judge(volcans.find(v => v.n === 'Vésuve'), 14.43, 40.82).verdict, 'exact');
    assert.equal(P.judge(volcans.find(v => v.n === 'Etna'), 12.5, 41.9).verdict, 'far', 'Rome n\'est pas l\'Etna');
});

// --- Îles, péninsules, cols, forêts de plus -------------------------------------------------------------------------------
test('îles et archipels : dedans = 0 km ; un petit îlot se touche à 20 km près', () => {
    assert.equal(P.judge(byName('Madagascar'), 46.8, -19.0).verdict, 'exact');
    assert.equal(P.judge(byName('Corse'), 9.1, 42.1).verdict, 'exact');
    assert.equal(P.judge(byName('Corse'), 9.0, 42.4).verdict, 'exact');
    assert.equal(P.judge(byName('Sicile'), 14.0, 37.6).verdict, 'exact');
    assert.equal(P.judge(byName('Sicile'), 2.0, 48.0).verdict, 'far');
    assert.equal(P.judge(byName('archipel du Japon'), 138, 36).verdict, 'exact');
    // Au toucher, l'île passe avant l'archipel qui l'enveloppe.
    assert.equal(P.hitOrder([byName('Grandes Antilles'), byName('Cuba')])[0].n, 'Cuba');
    assert.equal(P.hitOrder([byName('archipel du Japon'), byName('Honshū')])[0].n, 'Honshū');
    // Le sous-type distingue île et archipel.
    assert.equal(byName('Cuba').s, 'île');
    assert.equal(byName('Maldives').s, 'archipel');
});

test('péninsules : dedans = 0 km', () => {
    assert.equal(P.judge(byName('péninsule Ibérique'), -4, 40).verdict, 'exact');
    assert.equal(P.judge(byName('Scandinavie'), 15, 62).verdict, 'exact');
    assert.equal(P.judge(byName("péninsule d'Arabie"), 45, 24).verdict, 'exact');
    assert.equal(P.judge(byName('péninsule de Corée'), 127.5, 37.5).verdict, 'exact');
    assert.equal(P.judge(byName('Kamtchatka'), 160, 56).verdict, 'exact');
});

test('cols : des points, à 25 km près ; les fiches donnent altitude et liaison', () => {
    const cols = items.filter(i => i.k === 'pass');
    assert.ok(cols.length >= 15 && cols.every(c => c.g.type === 'Point' && c.s === 'col'));
    const gsb = byName('col du Grand-Saint-Bernard');
    assert.equal(P.judge(gsb, 7.2, 45.9).verdict, 'exact');
    assert.equal(P.judge(gsb, 2.35, 48.85).verdict, 'far');
    assert.match(factsDoc.facts[gsb.id].ele, /2 473 m/);
    assert.match(factsDoc.facts[byName('col du Tourmalet').id].ele, /2 115 m/);
    assert.match(factsDoc.facts[byName('col du Galibier').id].ele, /2 642 m/);
    assert.match(factsDoc.facts[byName('col du Brenner').id].ele, /1 370 m/);
    // Les cols sont dans leur massif : le Tourmalet dans les Pyrénées, le Brenner dans les Alpes (cadre approximatif).
    const t = byName('col du Tourmalet'); assert.ok(t.c[0] > -2 && t.c[0] < 3 && t.c[1] > 42 && t.c[1] < 43.5);
});

test('forêts de plus : les repères tombent dedans', () => {
    assert.equal(P.judge(byName('forêt de Nouvelle-Guinée'), 141, -5).verdict, 'exact');
    assert.equal(P.judge(byName('Forêt-Noire (Schwarzwald)'), 8.2, 48.0).verdict, 'exact');
    assert.equal(P.judge(byName('forêt des Landes'), -0.8, 44.3).verdict, 'exact');
    assert.equal(P.judge(byName('forêt pluviale tempérée du Pacifique nord-américain'), -124, 47.0).verdict, 'exact');
    assert.equal(items.filter(i => i.k === 'forest').length >= 9, true);
});

test('chaque genre a son icône, sa couleur et un nom pluriel, tous différents', () => {
    const ids = P.KINDS.map(k => k.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(new Set(P.KINDS.map(k => k.icon)).size, P.KINDS.length, 'icônes distinctes');
    assert.equal(new Set(P.KINDS.map(k => k.color)).size, P.KINDS.length, 'couleurs distinctes');
    P.KINDS.forEach(k => assert.ok(k.plural && k.singular && /^#[0-9a-f]{6}$/i.test(k.color) && k.scale > 0, k.id));
    assert.equal(P.KINDS.length, 14);
});
