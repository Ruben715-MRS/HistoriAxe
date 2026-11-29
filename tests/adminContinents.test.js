// Régions du monde, les cinq continents : les États d'Europe, d'Amérique, d'Afrique, d'Asie et d'Océanie (assets/geo/admin1-eu|am|af|as|oc.json, faits par
// scripts/geo/33_build_continents.py à partir des fichiers de l'Atlas des pays). Même moteur que les cinq pays (tests/adminCore.test.js) : ici, la cohérence des
// données (les effectifs, les statuts, l'antiméridien de l'Océanie), puis ce que les continents ajoutent (pays voisins en gris, micro-États, marge de clic).
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/adminCore.js');
const F = require('../js/franceCore.js');
const facts = require('../assets/geo/countries-facts.json').countries;

const EXPECTED = { eu: 44, am: 35, af: 54, as: 47, oc: 14 };
const CONT = { eu: ['Europe'], am: ['Amérique du Nord', 'Amérique du Sud'], af: ['Afrique'], as: ['Asie'], oc: ['Océanie'] };
const datasets = {};
const indexes = {};
A.CONTINENTS.forEach(cc => {
    datasets[cc] = require('../assets/geo/admin1-' + cc + '.json');
    indexes[cc] = A.makeIndex(datasets[cc]);
});

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('les continents sont des zones de plus, à côté des cinq pays', () => {
    assert.deepEqual(A.CONTINENTS, ['eu', 'am', 'af', 'as', 'oc']);
    assert.deepEqual(A.AREAS, A.COUNTRIES.concat(A.CONTINENTS, A.FILL_AREAS));
    assert.deepEqual(A.FILL_AREAS, ['fr', 'frreg', 'wd']);
    A.CONTINENTS.forEach(cc => assert.ok(!A.COUNTRIES.includes(cc)));
});

test('les effectifs : Europe 44, Amérique 35, Afrique 54, Asie 47, Océanie 14, soit 194 États (193 de l\'ONU et le Vatican)', () => {
    let total = 0;
    A.CONTINENTS.forEach(cc => {
        assert.equal(datasets[cc].cc, cc);
        assert.equal(datasets[cc].items.length, EXPECTED[cc], cc);
        assert.equal(datasets[cc].geo.features.length, EXPECTED[cc], cc + ' : contours');
        total += EXPECTED[cc];
    });
    assert.equal(total, 194);
    const all = A.CONTINENTS.flatMap(cc => datasets[cc].items.map(i => i.id));
    assert.equal(new Set(all).size, 194, 'un État n\'est que dans un continent');
});

test('les États sont ceux de l\'Atlas : bon continent, aucun territoire ni statut contesté, Palestine comprise', () => {
    A.CONTINENTS.forEach(cc => {
        const expected = facts.filter(c => CONT[cc].includes(c.cont) && !c.st).map(c => c.id).sort();
        assert.deepEqual(datasets[cc].items.map(i => i.id).sort(), expected, cc);
        datasets[cc].items.forEach(i => {
            const fact = facts.find(c => c.id === i.id);
            assert.equal(i.n, fact.n);
            assert.equal(i.area, fact.area);
            assert.ok(i.cap.n && !/[();]/.test(i.cap.n), i.n + ' : capitale « ' + i.cap.n + ' »');
            assert.ok(i.area > 0 && Array.isArray(i.c));
            assert.ok(datasets[cc].geo.features.some(f => f.properties.id === i.id), i.id + ' : contour');
        });
        assert.equal(new Set(datasets[cc].items.map(i => i.n)).size, EXPECTED[cc], cc + ' : noms uniques');
    });
    const ids = cc => datasets[cc].items.map(i => i.id);
    ['KOS', 'TWN', 'PSX', 'SAH', 'HKG', 'MAC', 'GRL', 'PRI', 'PYF', 'NCL', 'FRO'].forEach(id => A.CONTINENTS.forEach(cc => assert.ok(!ids(cc).includes(id), id + ' n\'est pas un État à trouver')));
    assert.ok(indexes.as.context.some(f => f.properties.id === 'PSX'), 'la Palestine est en gris sur la carte de l\'Asie');
    assert.ok(ids('eu').includes('RUS') && ids('eu').includes('VAT'), 'la Russie et le Vatican sont en Europe');
    ['TUR', 'CYP', 'GEO', 'ARM', 'AZE'].forEach(id => assert.ok(ids('as').includes(id), id + ' en Asie'));
    assert.ok(ids('am').includes('USA') && ids('am').includes('BRA') && ids('am').includes('CUB'));
    assert.ok(ids('oc').includes('AUS') && ids('oc').includes('FJI'));
});

test('faits connus : les capitales', () => {
    const cap = (cc, id) => indexes[cc].item(id).cap.n;
    assert.equal(cap('eu', 'FRA'), 'Paris');
    assert.equal(cap('eu', 'RUS'), 'Moscou');
    assert.equal(cap('am', 'USA'), 'Washington');
    assert.equal(cap('am', 'BRA'), 'Brasilia');
    assert.equal(cap('af', 'MLI'), 'Bamako');
    assert.equal(cap('af', 'ZAF'), 'Pretoria');
    assert.equal(cap('as', 'JPN'), 'Tokyo');
    assert.equal(cap('oc', 'AUS'), 'Canberra');
    assert.equal(cap('oc', 'NZL'), 'Wellington');
});

test('contours : anneaux fermés, un contour par État, et les pays voisins en gris ne sont pas des États demandés', () => {
    A.CONTINENTS.forEach(cc => {
        const d = datasets[cc];
        const itemIds = new Set(d.items.map(i => i.id));
        d.geo.features.concat(d.context.features).forEach(f => {
            assert.equal(f.geometry.type, 'MultiPolygon');
            f.geometry.coordinates.forEach(poly => poly.forEach(ring => {
                assert.deepEqual(ring[0], ring[ring.length - 1], cc + ' ' + f.properties.id + ' : anneau ouvert');
                assert.ok(ring.length >= 4);
            }));
        });
        d.context.features.forEach(f => {
            assert.ok(!itemIds.has(f.properties.id), cc + ' ' + f.properties.id + ' : à la fois État et fond gris');
            assert.ok(f.properties.n, 'un nom pour dire ce qu\'on a touché');
        });
        assert.ok(d.context.features.length >= 10, cc + ' : un fond gris');
        assert.equal(d.bounds.length, 4);
        assert.ok(d.bounds[0] < d.bounds[2] && d.bounds[1] < d.bounds[3]);
        // Rien d'un autre continent ne s'est glissé dans les États : la Guyane française n'est pas dans la France d'Europe, ni les Canaries dans l'Espagne.
        assert.equal(indexes[cc].continent, true);
    });
    const fra = F.boxOf(indexes.eu.features.find(f => f.properties.id === 'FRA').geometry);
    assert.ok(fra[0] > -6 && fra[3] < 52 && fra[1] > 41, 'France métropolitaine seule : ' + fra);
    const esp = F.boxOf(indexes.eu.features.find(f => f.properties.id === 'ESP').geometry);
    assert.ok(esp[1] > 35, 'l\'Espagne d\'Europe sans les Canaries : ' + esp);
    assert.ok(indexes.am.context.some(f => f.properties.id === 'FRA'), 'la Guyane française est en gris dans la carte de l\'Amérique');
    assert.ok(indexes.am.context.some(f => f.properties.id === 'GRL'));
    assert.ok(indexes.eu.context.some(f => f.properties.id === 'TUR'), 'la Turquie est en gris sur la carte de l\'Europe');
});

test('un clic d\'un État ou de son voisin gris ne se confond pas : les États ne se recouvrent pas', () => {
    A.CONTINENTS.forEach(cc => indexes[cc].items.filter(i => !i.dot).forEach(i => {
        const hits = indexes[cc].features.filter(f => A.contains(f.geometry, i.c[0], i.c[1])).map(f => f.properties.id);
        // Le point de nom d'un État en archipel ou en croissant (Indonésie, Philippines, Chili) peut tomber en mer : jamais dans un autre État.
        assert.ok(hits.length === 0 || (hits.length === 1 && hits[0] === i.id), cc + ' ' + i.n + ' : son point est dans ' + hits);
    }));
});

test('l\'Océanie : un seul tenant, longitudes décalées de −60° (la carte ne franchit pas l\'antiméridien)', () => {
    const d = datasets.oc;
    assert.equal(d.lonOffset, -60);
    d.geo.features.concat(d.context.features).forEach(f => {
        const box = F.boxOf(f.geometry);
        assert.ok(box[0] > -180 && box[2] < 180, f.properties.id + ' : ' + box);
        // Aucun anneau ne saute d'un bord à l'autre de la carte : sinon, un contour traverserait tout l'écran.
        f.geometry.coordinates.forEach(poly => poly.forEach(ring => ring.forEach((p, k) => {
            if (k) assert.ok(Math.abs(p[0] - ring[k - 1][0]) < 20, f.properties.id + ' : saut de longitude');
        })));
    });
    const box = id => F.boxOf(indexes.oc.features.find(f => f.properties.id === id).geometry);
    // Fidji (177°E à 178°O) et Kiribati (175°E à 150°O) sont d'un seul tenant ; Tonga et Samoa (à l'ouest de l'antiméridien) sont à l'est de Fidji, de l'Australie et de la
    // Nouvelle-Zélande (hors îles Chatham), sur la même carte.
    assert.ok(box('FJI')[2] - box('FJI')[0] < 10, 'Fidji : ' + box('FJI'));
    assert.ok(box('KIR')[2] - box('KIR')[0] < 40, 'Kiribati : ' + box('KIR'));
    assert.ok(box('NZL')[2] - box('NZL')[0] < 25, 'Nouvelle-Zélande : ' + box('NZL'));
    assert.ok(box('TON')[0] > box('FJI')[2], 'Tonga est à l\'est de Fidji');
    assert.ok(box('WSM')[0] > box('FJI')[2], 'Samoa est à l\'est de Fidji');
    assert.ok(box('AUS')[2] < box('FJI')[0] + 10);
    assert.ok(d.bounds[0] > 0 && d.bounds[2] < 180);
    // Les distances ne changent pas : Fidji–Tonga, environ 800 km, à vol d'oiseau, comme sur le globe.
    const km = A.distanceKm(indexes.oc.item('FJI').c, indexes.oc.item('TON').c);
    assert.ok(km > 600 && km < 1000, km.toFixed(0) + ' km');
    A.CONTINENTS.filter(cc => cc !== 'oc').forEach(cc => assert.equal(datasets[cc].lonOffset, undefined, cc));
});

test('micro-États : un point sur la carte, une marge de clic, et pas de contour demandé', () => {
    const dots = cc => indexes[cc].items.filter(i => i.dot).map(i => i.id);
    assert.deepEqual(dots('eu').sort(), ['AND', 'LIE', 'MCO', 'MLT', 'SMR', 'VAT']);
    ['SGP', 'MDV', 'BHR'].forEach(id => assert.ok(dots('as').includes(id)));
    ['NRU', 'TUV', 'MHL'].forEach(id => assert.ok(dots('oc').includes(id)));
    ['BRB', 'GRD', 'LCA'].forEach(id => assert.ok(dots('am').includes(id)));
    ['SYC', 'COM'].forEach(id => assert.ok(dots('af').includes(id)));
    A.CONTINENTS.forEach(cc => indexes[cc].items.forEach(i => {
        if (i.dot) {
            assert.ok(i.area < 2500, i.n);
            const km = A.distanceToGeometry(indexes[cc].features.find(f => f.properties.id === i.id).geometry, i.dot[0], i.dot[1]);
            assert.ok(km <= 5, i.n + ' : le point est à ' + km.toFixed(1) + ' km de son contour');
        }
        if (i.area >= 5000) assert.equal(i.tol, undefined, i.n + ' : pas de marge pour un grand État');
        else assert.ok(i.tol >= 4 && i.tol <= 25, i.n + ' : marge ' + i.tol);
    }));
    // Une marge de clic de 4 à 25 km : à 3 km de Monaco, c'est juste ; à 80 km, non.
    const mco = indexes.eu.item('MCO');
    assert.equal(A.fillTolerance(mco), mco.tol);
    assert.equal(A.judgeFillTap(indexes.eu, mco.dot[0] + 0.04, mco.dot[1], 'MCO', new Set()).kind, 'right', 'à 3 km de Monaco');
    assert.notEqual(A.judgeFillTap(indexes.eu, mco.dot[0] + 1, mco.dot[1], 'MCO', new Set()).kind, 'right', 'à 80 km de Monaco');
    // Les micro-États ne sont pas posés en contour (on ne les reconnaît pas), mais restent des réponses possibles.
    for (let s = 1; s <= 30; s++) {
        const qs = A.generate('shape', indexes.eu, { level: 'hard', count: 10, rng: seeded(s) });
        qs.forEach(q => assert.ok(!indexes.eu.item(q.target).dot, 'contour demandé : ' + q.target));
    }
});

test('remplir la carte : un point de micro-État visible se touche comme on le voit (rayon au zoom courant)', () => {
    const vat = indexes.eu.item('VAT');
    const rome = [12.5, 41.9];
    // Au zoom d'ensemble (un pixel vaut une vingtaine de km), un clic à 60 km du Vatican, en Italie, tombe sur son point : juste si on cherche le Vatican…
    assert.equal(A.dotAt(indexes.eu, vat.dot[0] + 0.5, vat.dot[1] + 0.2, 120), 'VAT');
    assert.equal(A.judgeFillTap(indexes.eu, vat.dot[0] + 0.5, vat.dot[1] + 0.2, 'VAT', new Set(), 120).kind, 'right');
    // … et faux si on cherche un autre État (la France) : on a touché le point du Vatican. Si l'on cherche l'Italie, un clic qui est géographiquement en Italie reste juste, point ou non.
    const wrong = A.judgeFillTap(indexes.eu, rome[0] + 0.3, rome[1] + 0.2, 'FRA', new Set(), 120);
    assert.deepEqual([wrong.kind, wrong.tapped], ['wrong', 'VAT']);
    assert.equal(A.judgeFillTap(indexes.eu, rome[0] + 0.3, rome[1] + 0.2, 'ITA', new Set(), 120).kind, 'right');
    // Sans point (zoom élevé, reachKm = 0), le même clic tombe sur l'Italie : pas sur le Vatican.
    assert.equal(A.judgeFillTap(indexes.eu, rome[0] + 0.3, rome[1] + 0.2, 'FRA', new Set(), 0).tapped, 'ITA');
    assert.equal(A.dotAt(indexes.eu, 2, 47, 120), null, 'loin de tout point');
    assert.equal(A.judgeFillTap(indexes.eu, vat.dot[0] + 0.5, vat.dot[1] + 0.2, 'VAT', new Set(['VAT']), 120).kind, 'right', 'la cible gagne même si elle est déjà dans l\'ensemble');
    assert.equal(A.judgeFillTap(indexes.eu, vat.dot[0] + 0.5, vat.dot[1] + 0.2, 'FRA', new Set(['VAT']), 120).kind, 'again', 'un point déjà trouvé');
    // Les Antilles : le point le plus proche du clic l'emporte.
    const grd = indexes.am.item('GRD'), vct = indexes.am.item('VCT');
    assert.equal(A.dotAt(indexes.am, grd.dot[0], grd.dot[1], 400), 'GRD');
    assert.equal(A.dotAt(indexes.am, vct.dot[0], vct.dot[1], 400), 'VCT');
    // Les pays n'ont pas de point : le paramètre n'a pas d'effet.
    const us = A.makeIndex(require('../assets/geo/admin1-us.json'));
    assert.equal(A.dotAt(us, -100, 40, 500), null);
});

test('toutes les formes donnent des questions valides sur chaque continent', () => {
    A.CONTINENTS.forEach(cc => A.FORMS.forEach(form => ['easy', 'hard'].forEach((level, n) => {
        const qs = A.generate(form, indexes[cc], { level, count: 10, rng: seeded(n + 7) });
        // L'Océanie n'a que 7 États dont on reconnaisse le contour (les 7 autres sont des points) : 7 questions de contour.
        assert.ok(qs.length >= (cc === 'oc' && form === 'shape' ? 7 : 8), cc + ' ' + form + ' ' + level + ' : ' + qs.length);
        qs.forEach(q => {
            if (form === 'locate') return assert.deepEqual(q.options, []);
            assert.equal(new Set(q.options).size, A.OPTIONS);
            assert.ok(q.options.includes(q.answer));
        });
    })));
    // Capitales : ni Panama ni Singapour ni le Vatican ne sont posés (la capitale porte le nom du pays), et deux capitales du même nom ne se côtoient pas.
    A.CONTINENTS.forEach(cc => {
        const qs = A.generate('capital', indexes[cc], { level: 'hard', count: 60, rng: seeded(9) });
        qs.forEach(q => {
            const item = indexes[cc].item(q.target);
            assert.notEqual(F.normalize(item.cap.n), F.normalize(item.n), cc + ' ' + item.n);
            assert.equal(new Set(q.options.map(id => F.normalize(indexes[cc].item(id).cap.n))).size, A.OPTIONS);
        });
    });
});

test('remplir la carte : budget, file, vue', () => {
    A.CONTINENTS.forEach(cc => {
        const n = EXPECTED[cc];
        const [e, m, h] = ['easy', 'medium', 'hard'].map(mode => A.fillBudget(mode, n));
        assert.ok(e > m && m >= h && h >= 2 && e < n, cc + ' ' + [e, m, h]);
        const q = A.fillQueue(indexes[cc], seeded(3));
        assert.equal(q.length, n);
        assert.equal(new Set(q).size, n);
        assert.deepEqual(A.boundsAll(indexes[cc]), indexes[cc].bounds, 'la vue d\'un continent est fixe (la Russie s\'étend jusqu\'au Pacifique)');
        const colors = A.colorIndexes(indexes[cc]);
        assert.equal(Object.keys(colors).length, n);
        Object.values(colors).forEach(c => assert.ok(Number.isInteger(c) && c >= 0 && c < A.FILL_PALETTE));
    });
    assert.equal(A.fillBudget('easy', 54), 27);
    assert.equal(A.fillBudget('medium', 54), 14);
    assert.equal(A.fillBudget('hard', 54), 6);
    assert.equal(A.fillBudget('hard', 14), 2);
});

test('remplir la carte : un clic sur un pays gris est signalé, sans coûter d\'erreur (« context »)', () => {
    // Sur la carte de l'Europe, la Turquie est grise ; la mer aussi (rien).
    const tur = facts.find(c => c.id === 'TUR');
    const ctx = A.judgeFillTap(indexes.eu, 33, 39.5, 'FRA', new Set());
    assert.equal(ctx.kind, 'context');
    assert.equal(ctx.name, tur.n);
    assert.equal(A.judgeFillTap(indexes.eu, -20, 40, 'FRA', new Set()).kind, 'out', 'en mer');
    // Ukraine : un État de l'Europe, donc « wrong » quand on cherche la France.
    const ukr = indexes.eu.item('UKR');
    assert.equal(A.judgeFillTap(indexes.eu, ukr.c[0], ukr.c[1], 'FRA', new Set()).kind, 'wrong');
    // Les cinq pays n'ont pas de fond gris : leurs clics restent « out ».
    const us = A.makeIndex(require('../assets/geo/admin1-us.json'));
    assert.deepEqual(us.context, []);
    assert.equal(A.judgeFillTap(us, -140, 35, 'TX', new Set()).kind, 'out');
});

test('les fichiers restent légers (chargés à la demande, sur téléphone)', () => {
    const fs = require('node:fs');
    A.CONTINENTS.forEach(cc => {
        const size = fs.statSync(__dirname + '/../assets/geo/admin1-' + cc + '.json').size;
        assert.ok(size < 300 * 1024, cc + ' : ' + Math.round(size / 1024) + ' Ko');
    });
});
