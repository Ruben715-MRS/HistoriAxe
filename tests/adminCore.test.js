// Régions du monde : intégrité des données de chaque pays (zones, capitales, contours, vue) et questions (touchez, contour, capitales).
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/adminCore.js');
const F = require('../js/franceCore.js');

const EXPECTED = { us: 50, de: 16, ca: 13, it: 20, cn: 31 };
const datasets = {};
A.COUNTRIES.forEach(cc => { datasets[cc] = require('../assets/geo/admin1-' + cc + '.json'); });
const indexes = {};
A.COUNTRIES.forEach(cc => { indexes[cc] = A.makeIndex(datasets[cc]); });

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('données : le bon nombre de zones par pays, des identifiants et des noms uniques, une capitale chacune', () => {
    A.COUNTRIES.forEach(cc => {
        const d = datasets[cc];
        assert.equal(d.cc, cc);
        assert.equal(d.items.length, EXPECTED[cc], cc);
        assert.equal(new Set(d.items.map(i => i.id)).size, EXPECTED[cc], cc + ' : identifiants');
        assert.equal(new Set(d.items.map(i => i.n)).size, EXPECTED[cc], cc + ' : noms');
        assert.equal(d.geo.features.length, EXPECTED[cc]);
        d.items.forEach(i => {
            assert.ok(i.n && !/^[A-Z]{2}$/.test(i.n) || cc === 'us', i.id);
            assert.ok(i.cap.n && Array.isArray(i.cap.c), i.id + ' : capitale');
            assert.ok(i.area > 100, i.n + ' : superficie');
            assert.ok(d.geo.features.some(f => f.properties.id === i.id), i.id + ' : contour');
        });
        assert.equal(d.bounds.length, 4);
        assert.ok(d.bounds[0] < d.bounds[2] && d.bounds[1] < d.bounds[3]);
    });
});

test('faits connus', () => {
    const cap = (cc, id) => indexes[cc].item(id).cap.n;
    assert.equal(cap('us', 'CA'), 'Sacramento');
    assert.equal(cap('us', 'NY'), 'Albany');
    assert.equal(cap('us', 'TX'), 'Austin');
    assert.equal(cap('de', 'BY'), 'Munich');
    assert.equal(cap('de', 'NW'), 'Düsseldorf');
    assert.equal(cap('ca', 'ON'), 'Toronto');
    assert.equal(cap('ca', 'NL'), 'Saint-Jean de Terre-Neuve');
    assert.equal(cap('it', 'sicily'), 'Palerme');
    assert.equal(cap('it', 'lazio'), 'Rome');
    assert.equal(cap('cn', 'GD'), 'Canton');
    assert.equal(cap('cn', 'XZ'), 'Lhassa');
    assert.equal(indexes.us.item('NY').n, 'New York');
    assert.equal(indexes.de.item('BY').n, 'Bavière');
    assert.equal(indexes.it.item('apulia').n, 'Pouilles');
});

test('chaque capitale est dans sa zone (à 25 km près : les contours sont simplifiés)', () => {
    A.COUNTRIES.forEach(cc => indexes[cc].items.forEach(i => {
        const geom = indexes[cc].features.find(f => f.properties.id === i.id).geometry;
        const km = A.distanceToGeometry(geom, i.cap.c[0], i.cap.c[1]);
        assert.ok(km <= 25, cc + ' ' + i.n + ' : ' + i.cap.n + ' à ' + km.toFixed(1) + ' km');
    }));
});

test('contours : anneaux fermés, dans la vue du pays (hors zones « far »)', () => {
    A.COUNTRIES.forEach(cc => {
        const index = indexes[cc];
        index.features.forEach(f => {
            assert.equal(f.geometry.type, 'MultiPolygon');
            f.geometry.coordinates.forEach(poly => poly.forEach(ring => {
                assert.deepEqual(ring[0], ring[ring.length - 1], cc + ' ' + f.properties.id + ' : anneau ouvert');
                assert.ok(ring.length >= 4);
            }));
            if (!index.item(f.properties.id).far) {
                const box = F.boxOf(f.geometry);
                const b = index.bounds;
                assert.ok(box[0] >= b[0] - 0.01 && box[1] >= b[1] - 0.01 && box[2] <= b[2] + 0.01 && box[3] <= b[3] + 0.01, cc + ' ' + f.properties.id + ' hors de la vue');
            }
        });
    });
});

test('seuls l\'Alaska et Hawaï sont « far », et l\'Alaska ne passe pas l\'antiméridien', () => {
    A.COUNTRIES.forEach(cc => {
        const far = indexes[cc].items.filter(i => i.far).map(i => i.id).sort();
        assert.deepEqual(far, cc === 'us' ? ['AK', 'HI'] : [], cc);
    });
    const ak = indexes.us.features.find(f => f.properties.id === 'AK').geometry;
    assert.ok(F.boxOf(ak)[0] > -180 && F.boxOf(ak)[2] < -120, 'Alaska : ' + F.boxOf(ak));
});

test('chaque point de capitale désigne bien sa zone quand elle est dans le contour', () => {
    let inside = 0, total = 0;
    A.COUNTRIES.forEach(cc => indexes[cc].items.filter(i => !i.far).forEach(i => {
        total++;
        const id = A.featureAt(indexes[cc].features, i.cap.c[0], i.cap.c[1]);
        if (id === i.id) inside++;
    }));
    assert.ok(inside / total > 0.9, inside + '/' + total + ' capitales dans leur contour simplifié');
});

test('toutes les formes donnent des questions valides, dans chaque pays et chaque difficulté', () => {
    A.COUNTRIES.forEach(cc => A.FORMS.forEach(form => ['easy', 'medium', 'hard'].forEach((level, n) => {
        const qs = A.generate(form, indexes[cc], { level, count: 10, rng: seeded(n + 1) });
        assert.ok(qs.length >= 8 || (cc === 'ca' && qs.length >= 6), cc + ' ' + form + ' ' + level + ' : ' + qs.length);
        const seen = new Set();
        qs.forEach(q => {
            const key = q.ask + q.target;
            assert.ok(!seen.has(key), cc + ' ' + form + ' : sujet répété');
            seen.add(key);
            if (form === 'locate') { assert.deepEqual(q.options, []); assert.ok(!indexes[cc].item(q.target).far, 'pas de zone « far » sur la carte'); return; }
            assert.equal(q.options.length, A.OPTIONS);
            assert.equal(new Set(q.options).size, A.OPTIONS);
            assert.ok(q.options.includes(q.answer));
        });
    })));
});

test('capitales : jamais une zone dont la capitale porte le nom, ni deux capitales du même nom dans les réponses', () => {
    A.COUNTRIES.forEach(cc => {
        const qs = A.generate('capital', indexes[cc], { level: 'hard', count: 50, rng: seeded(5) });
        const subs = new Set(qs.map(q => q.sub));
        assert.deepEqual([...subs].sort(), ['c2r', 'r2c'], cc);
        qs.forEach(q => {
            const item = indexes[cc].item(q.target);
            assert.notEqual(F.normalize(item.cap.n), F.normalize(item.n), cc + ' ' + item.n);
            const caps = q.options.map(id => F.normalize(indexes[cc].item(id).cap.n));
            assert.equal(new Set(caps).size, A.OPTIONS, cc + ' ' + item.n);
        });
    });
    // Berlin, Hambourg et Brême ne sont jamais posées.
    const de = A.generate('capital', indexes.de, { count: 50, rng: seeded(6) }).map(q => q.target);
    ['BE', 'HH', 'HB'].forEach(id => assert.ok(!de.includes(id), id));
});

test('difficile : les fausses réponses sont plus proches qu\'au hasard', () => {
    const mean = level => {
        let sum = 0, n = 0;
        for (let s = 0; s < 20; s++) A.generate('shape', indexes.us, { level, count: 10, rng: seeded(100 + s) }).forEach(q => {
            q.options.filter(id => id !== q.answer).forEach(id => { sum += A.distanceKm(indexes.us.item(q.answer).c, indexes.us.item(id).c); n++; });
        });
        return sum / n;
    };
    assert.ok(mean('hard') < mean('easy') * 0.7, mean('hard').toFixed(0) + ' km contre ' + mean('easy').toFixed(0));
});

test('les contours des zones d\'un pays ne se recouvrent pas (un clic désigne une seule zone)', () => {
    A.COUNTRIES.forEach(cc => indexes[cc].items.filter(i => !i.far).forEach(i => {
        const hits = indexes[cc].features.filter(f => A.contains(f.geometry, i.c[0], i.c[1])).map(f => f.properties.id);
        assert.deepEqual(hits, [i.id], cc + ' ' + i.n + ' : son point central est dans ' + hits);
    }));
});

test('forme inconnue : rien', () => {
    assert.deepEqual(A.generate('x', indexes.us, {}), []);
});

// --- Remplir la carte ---------------------------------------------------------------------------------

test('remplir la carte : le budget d\'erreurs est proportionnel au nombre de zones', () => {
    assert.equal(A.fillBudget('training', 50), null);
    assert.equal(A.fillBudget('easy', 50), 25);
    assert.equal(A.fillBudget('medium', 50), 13);
    assert.equal(A.fillBudget('hard', 50), 5);
    assert.equal(A.fillBudget('hard', 13), 2, 'au moins deux erreurs');
    assert.equal(A.fillBudget('easy', 16), 8);
    A.COUNTRIES.forEach(cc => {
        const n = EXPECTED[cc];
        const [e, m, h] = ['easy', 'medium', 'hard'].map(mode => A.fillBudget(mode, n));
        assert.ok(e > m && m >= h && h >= 2 && e < n, cc + ' ' + [e, m, h]);
    });
});

test('remplir la carte : la file contient chaque zone une fois, y compris l\'Alaska et Hawaï', () => {
    A.COUNTRIES.forEach(cc => {
        const q = A.fillQueue(indexes[cc], seeded(3));
        assert.equal(q.length, EXPECTED[cc]);
        assert.equal(new Set(q).size, EXPECTED[cc]);
    });
    const us = A.fillQueue(indexes.us, seeded(3));
    assert.ok(us.includes('AK') && us.includes('HI'));
    assert.notDeepEqual(A.fillQueue(indexes.us, seeded(1)), A.fillQueue(indexes.us, seeded(2)));
});

test('remplir la carte : la vue contient tout le pays, outre-mer compris', () => {
    const b = A.boundsAll(indexes.us);
    const hi = F.boxOf(indexes.us.features.find(f => f.properties.id === 'HI').geometry);
    const ak = F.boxOf(indexes.us.features.find(f => f.properties.id === 'AK').geometry);
    assert.ok(b[0] <= ak[0] && b[3] >= ak[3] && b[1] <= hi[1]);
    assert.ok(b[0] < indexes.us.bounds[0] && b[3] > indexes.us.bounds[3], 'plus large que la vue des États contigus');
    const de = A.boundsAll(indexes.de);
    assert.ok(de[0] < indexes.de.bounds[0] + 0.5);
});

test('remplir la carte : le jugement d\'un clic', () => {
    const tx = indexes.us.item('TX'), ok = indexes.us.item('OK');
    const found = new Set(['OK']);
    assert.equal(A.judgeFillTap(indexes.us, tx.c[0], tx.c[1], 'TX', found).kind, 'right');
    assert.equal(A.judgeFillTap(indexes.us, ok.c[0], ok.c[1], 'TX', new Set()).kind, 'wrong');
    const again = A.judgeFillTap(indexes.us, ok.c[0], ok.c[1], 'TX', found);
    assert.equal(again.kind, 'again');
    assert.equal(again.tapped, 'OK');
    assert.equal(A.judgeFillTap(indexes.us, -140, 35, 'TX', found).kind, 'out', 'en mer');
    assert.ok(A.judgeFillTap(indexes.us, ok.c[0], ok.c[1], 'TX', new Set()).km > 0);
});

test('remplir la carte : une petite zone accepte un clic tout près (Brême, Rhode Island)', () => {
    assert.equal(A.fillTolerance(indexes.us.item('TX')), 0);
    assert.ok(A.fillTolerance(indexes.de.item('HB')) > 0 && A.fillTolerance(indexes.de.item('HB')) <= 20);
    assert.ok(A.fillTolerance(indexes.us.item('RI')) > 0);
    const hb = indexes.de.item('HB');
    // Un clic à 3 km de Brême, dans la Basse-Saxe : juste ; à 80 km : faux.
    const near = A.judgeFillTap(indexes.de, hb.c[0] + 0.03, hb.c[1], 'HB', new Set());
    assert.equal(near.kind, 'right');
    assert.equal(A.judgeFillTap(indexes.de, hb.c[0] + 1.2, hb.c[1], 'HB', new Set()).kind, 'wrong');
});

test('remplir la carte : une couleur par zone, dans la palette, stable', () => {
    A.COUNTRIES.forEach(cc => {
        const colors = A.colorIndexes(indexes[cc]);
        assert.equal(Object.keys(colors).length, EXPECTED[cc]);
        Object.values(colors).forEach(c => assert.ok(Number.isInteger(c) && c >= 0 && c < A.FILL_PALETTE));
        assert.deepEqual(colors, A.colorIndexes(indexes[cc]));
    });
    // Une couleur ne se répète pas pour deux zones dont les cadres se touchent, tant que la palette suffit (ici l'Italie, des régions voisines).
    const it = A.colorIndexes(indexes.it);
    assert.ok(new Set(Object.values(it)).size >= 3);
});
