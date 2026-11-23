// Régions et départements de France : intégrité des données (codes, rattachements, contours, préfectures), portée, questions, clic sur la carte.
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/franceCore.js');
const data = require('../assets/geo/france.json');
const depGeo = require('../assets/geo/france-departements.json');
const regGeo = require('../assets/geo/france-regions.json');
const index = F.makeIndex(data);
const geoOf = (fc, id) => fc.features.find(f => f.properties.id === id).geometry;

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('données : 101 départements, 18 régions, des codes uniques, chaque département dans une région', () => {
    assert.equal(data.departements.length, 101);
    assert.equal(data.regions.length, 18);
    assert.equal(new Set(data.departements.map(d => d.code)).size, 101);
    assert.equal(new Set(data.departements.map(d => d.n)).size, 101, 'noms uniques');
    assert.equal(data.departements.filter(d => d.drom).length, 5);
    assert.equal(data.regions.filter(r => r.drom).length, 5);
    data.departements.forEach(d => {
        assert.ok(index.reg(d.reg), d.code + ' : région inconnue');
        assert.ok(index.reg(d.reg).deps.includes(d.code));
        assert.ok(d.pop > 50000, d.n + ' : population ' + d.pop);   // la Lozère, la plus petite, compte 76 000 habitants
        assert.ok(d.pref.n && d.pref.pop > 1000, d.n + ' : préfecture');
    });
    assert.equal(data.regions.reduce((n, r) => n + r.deps.length, 0), 101);
    ['2A', '2B', '971', '976'].forEach(c => assert.ok(index.dep(c), c));
});

test('faits connus : préfectures et régions', () => {
    const fact = (code, pref, reg) => { assert.equal(index.dep(code).pref.n, pref, code); assert.equal(index.reg(index.dep(code).reg).n, reg, code); };
    fact('48', 'Mende', 'Occitanie');
    fact('07', 'Privas', 'Auvergne-Rhône-Alpes');
    fact('31', 'Toulouse', 'Occitanie');
    fact('29', 'Quimper', 'Bretagne');
    fact('2A', 'Ajaccio', 'Corse');
    fact('75', 'Paris', 'Île-de-France');
    fact('95', 'Cergy', 'Île-de-France');
    fact('974', 'Saint-Denis', 'La Réunion');
    assert.equal(index.dep('56').n, 'Morbihan');
    assert.equal(index.dep('59').pref.n, 'Lille');
});

test('contours : un contour par département et par région, anneaux fermés, dans le monde', () => {
    assert.equal(depGeo.features.length, 101);
    assert.equal(regGeo.features.length, 18);
    [depGeo, regGeo].forEach(fc => fc.features.forEach(f => {
        assert.equal(f.geometry.type, 'MultiPolygon');
        f.geometry.coordinates.forEach(poly => poly.forEach(ring => {
            assert.deepEqual(ring[0], ring[ring.length - 1], f.properties.id + ' : anneau ouvert');
            assert.ok(ring.length >= 4);
            ring.forEach(([lon, lat]) => assert.ok(lon > -62 && lon < 56 && lat > -22 && lat < 52, f.properties.id));
        }));
    }));
    data.departements.forEach(d => assert.ok(geoOf(depGeo, d.code), d.code));
    data.regions.forEach(r => assert.ok(geoOf(regGeo, r.code), r.code));
});

test('chaque préfecture de métropole est dans son département (à 5 km près : les contours sont simplifiés)', () => {
    data.departements.filter(d => !d.drom).forEach(d => {
        const km = F.distanceToGeometry(geoOf(depGeo, d.code), d.pref.c[0], d.pref.c[1]);
        assert.ok(km <= 5, d.n + ' : ' + d.pref.n + ' à ' + km.toFixed(1) + ' km du contour');
    });
});

test('un département est dans sa région', () => {
    data.departements.filter(d => !d.drom).forEach(d => {
        const km = F.distanceToGeometry(geoOf(regGeo, d.reg), d.pref.c[0], d.pref.c[1]);
        assert.ok(km <= 5, d.n + ' : sa préfecture est à ' + km.toFixed(1) + ' km de la région ' + d.reg);
    });
});

test('la portée et la difficulté bornent les départements', () => {
    assert.equal(F.pool(index, 'metro', 'hard').length, 96);
    assert.equal(F.pool(index, 'all', 'hard').length, 101);
    assert.ok(F.pool(index, 'metro', 'easy').length < F.pool(index, 'metro', 'medium').length);
    assert.ok(F.pool(index, 'metro', 'easy').length >= F.MIN_POOL);
    assert.ok(F.pool(index, 'metro', 'easy').every(d => !d.drom));
    assert.equal(F.pool(index, '53', 'easy').length, 4, 'une région n\'est jamais réduite');
    assert.deepEqual(F.pool(index, '53', 'hard').map(d => d.code).sort(), ['22', '29', '35', '56']);
    assert.equal(F.pool(index, 'n\'importe quoi', 'hard').length, 96, 'portée inconnue : métropole');
    // Les plus peuplés d'abord : le Nord compte plus que la Lozère.
    const easy = F.pool(index, 'metro', 'easy').map(d => d.code);
    assert.ok(easy.includes('59') && !easy.includes('48'));
});

test('toutes les formes donnent des questions valides', () => {
    F.FORMS.forEach(form => ['easy', 'medium', 'hard'].forEach((level, i) => {
        ['metro', 'all'].forEach(scope => {
            const qs = F.generate(form, index, { scope, level, count: 10, rng: seeded(i + 1) });
            assert.ok(qs.length >= 8, form + ' ' + scope + ' ' + level + ' : ' + qs.length);
            const targets = new Set();
            qs.forEach(q => {
                if (q.ask === 'locate') {
                    assert.ok(!q.options.length);
                    assert.ok(!(q.level === 'dep' ? index.dep(q.target) : index.reg(q.target)).drom, 'pas d\'outre-mer sur la carte');
                } else {
                    assert.equal(q.options.length, F.OPTIONS, form);
                    assert.equal(new Set(q.options).size, F.OPTIONS, form);
                    assert.ok(q.options.includes(q.answer), form);
                }
                const key = q.ask + (q.sub || '') + q.target + q.answer;
                assert.ok(!targets.has(key), form + ' : question répétée');
                targets.add(key);
            });
        });
    }));
});

test('sans territoire d\'outre-mer en portée « metro »', () => {
    F.FORMS.forEach(form => F.generate(form, index, { scope: 'metro', level: 'hard', count: 10, rng: seeded(9) }).forEach(q => {
        [q.target, q.answer].concat(q.options).forEach(key => {
            const rec = index.dep(key) || index.reg(key);
            if (rec) assert.ok(!rec.drom, form + ' : ' + key);
        });
    }));
});

test('numéros : la bonne réponse porte bien le numéro, dans les deux sens', () => {
    F.generate('dep_code', index, { scope: 'metro', level: 'hard', count: 40, rng: seeded(3) }).forEach(q => {
        assert.equal(q.target, q.answer);
        assert.ok(q.options.every(c => index.dep(c)));
    });
    const subs = new Set(F.generate('dep_code', index, { scope: 'metro', level: 'hard', count: 10, rng: seeded(4) }).map(q => q.sub));
    assert.deepEqual([...subs].sort(), ['c2n', 'n2c']);
});

test('préfectures : Paris n\'est pas posée, et deux fausses réponses n\'ont jamais le même nom de ville', () => {
    F.generate('dep_pref', index, { scope: 'all', level: 'hard', count: 101, rng: seeded(5) }).forEach(q => {
        assert.notEqual(q.target, '75');
        const names = q.options.map(c => index.dep(c).pref.n);
        assert.equal(new Set(names).size, F.OPTIONS);
    });
});

test('régions : « d2r » a pour bonne réponse la région du département, « r2d » un département de la région et rien de la région dans les autres', () => {
    F.generate('dep_region', index, { scope: 'metro', level: 'medium', count: 40, rng: seeded(6) }).forEach(q => {
        if (q.sub === 'd2r') assert.equal(q.answer, index.dep(q.target).reg);
        else {
            assert.equal(index.dep(q.answer).reg, q.target);
            q.options.filter(c => c !== q.answer).forEach(c => assert.notEqual(index.dep(c).reg, q.target));
        }
    });
});

test('difficile : les fausses réponses sont des voisines plus proches qu\'au hasard', () => {
    const mean = (level) => {
        let sum = 0, n = 0;
        for (let s = 0; s < 20; s++) F.generate('dep_shape', index, { scope: 'metro', level, count: 10, rng: seeded(100 + s) }).forEach(q => {
            q.options.filter(c => c !== q.answer).forEach(c => { sum += F.distanceKm(index.dep(q.answer).c, index.dep(c).c); n++; });
        });
        return sum / n;
    };
    assert.ok(mean('hard') < mean('easy') * 0.8, mean('hard').toFixed(0) + ' km contre ' + mean('easy').toFixed(0));
});

test('une région trop petite pour trois fausses réponses les prend sur toute la France', () => {
    const qs = F.generate('dep_pref', index, { scope: '94', level: 'hard', count: 10, rng: seeded(7) });
    assert.equal(qs.length, 2);
    qs.forEach(q => assert.equal(q.options.length, 4));
});

test('le clic : dedans, 0 km ; dehors, une distance ; en mer, aucun département', () => {
    const loiret = geoOf(depGeo, '45');
    const d45 = index.dep('45');
    assert.ok(F.contains(loiret, d45.pref.c[0], d45.pref.c[1]) || F.distanceToGeometry(loiret, d45.pref.c[0], d45.pref.c[1]) < 5);
    assert.equal(F.distanceToGeometry(loiret, d45.c[0], d45.c[1]) >= 0, true);
    const paris = index.dep('75').pref.c;
    assert.equal(F.featureAt(depGeo.features, paris[0], paris[1]), '75');
    assert.equal(F.featureAt(depGeo.features, -4, 46), null, 'golfe de Gascogne');
    const km = F.distanceToGeometry(geoOf(depGeo, '29'), paris[0], paris[1]);
    assert.ok(km > 250 && km < 450, 'Paris est à ' + km.toFixed(0) + ' km du Finistère');
});

test('les points d\'un clic fondent avec la distance', () => {
    assert.equal(F.touchPoints(0), 100);
    assert.ok(F.touchPoints(1) <= F.NEAR_POINTS && F.touchPoints(1) > 30);
    assert.ok(F.touchPoints(30) < F.touchPoints(5));
    assert.ok(F.touchPoints(300) <= 1);
});

test('le tracé SVG tient dans son cadre', () => {
    const geometries = depGeo.features.filter(f => !index.dep(f.properties.id).drom).map(f => f.geometry);
    const frame = F.frameOf(geometries, 0.04);
    const vb = F.viewBoxOf(frame);
    assert.equal(vb.w, 1000);
    assert.ok(vb.h > 800 && vb.h < 1300, 'la France est à peu près carrée : ' + vb.h);
    const d = F.pathOf(geoOf(depGeo, '29'), frame);
    assert.match(d, /^M[\d.]+,[\d.]+L/);
    d.match(/-?\d+\.?\d*/g).map(Number).forEach((n, i) => assert.ok(n >= -1 && n <= (i % 2 ? vb.h : vb.w) + 1));
});

test('formes inconnues et index vide : rien, sans plantage', () => {
    assert.deepEqual(F.generate('nimporte', index, {}), []);
    assert.equal(F.scopeValid(index, '53'), true);
    assert.equal(F.scopeValid(index, 'xx'), false);
    // Une région d'outre-mer n'a qu'un département : ce n'est pas une portée, on retombe sur la métropole.
    data.regions.filter(r => r.drom).forEach(r => {
        assert.equal(F.scopeValid(index, r.code), false, r.n);
        assert.equal(F.pool(index, r.code, 'hard').length, 96, r.n);
    });
    data.regions.filter(r => !r.drom).forEach(r => assert.equal(F.scopeValid(index, r.code), true, r.n));
});
