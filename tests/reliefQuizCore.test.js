// Fleuves, lacs et sommets : lecture des fiches, bassins, questions (embouchure, pays traversés, comparaisons).
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/reliefQuizCore.js');
const items = require('../assets/geo/physical.json').items;
const facts = require('../assets/geo/physical-facts.json').facts;
const countries = require('../assets/geo/countries-facts.json').countries;
const countryById = new Map(countries.map(c => [c.id, c]));
const itemById = new Map(items.map(i => [i.id, i]));

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('les chiffres des fiches se lisent', () => {
    assert.equal(R.parseNumber('≈ 6 650 km'), 6650);
    assert.equal(R.parseNumber('8 849 m'), 8849);
    assert.equal(R.parseNumber('≈ 82 100 km²'), 82100);
    assert.equal(R.parseNumber('sans chiffre'), null);
    assert.equal(R.parseNumber(undefined), null);
    items.filter(i => i.k === 'river' && facts[i.id]).forEach(i => assert.ok(R.parseNumber(facts[i.id].len) > 100, i.n));
    items.filter(i => i.k === 'peak' && facts[i.id]).forEach(i => assert.ok(R.parseNumber(facts[i.id].ele) > 1000, i.n));
});

test('l\'embouchure se réduit à la mer ou à l\'océan', () => {
    assert.equal(R.mouthLabel('mer Noire (delta, Roumanie et Ukraine)'), 'mer Noire');
    assert.equal(R.mouthLabel('mer de Kara, océan Arctique'), 'mer de Kara');
    assert.equal(R.mouthLabel('Manche (estuaire du Havre)'), 'Manche');
});

test('les bassins : aucune mer dans deux bassins, et presque tous les fleuves ont une embouchure posable', () => {
    const all = [].concat(...Object.values(R.BASINS));
    assert.equal(new Set(all).size, all.length);
    const rivers = items.filter(i => i.k === 'river' && facts[i.id]);
    const placeable = rivers.filter(i => R.basinOf(R.mouthLabel(facts[i.id].mouth)));
    assert.ok(placeable.length >= rivers.length - 6, placeable.length + ' sur ' + rivers.length);
    // Un affluent (le Missouri se jette dans le Mississippi) n'est jamais posé comme « mer ».
    assert.equal(R.basinOf(R.mouthLabel(facts['river-missouri'].mouth)), null);
});

test('chaque question a une bonne réponse parmi des options distinctes', () => {
    ['easy', 'medium', 'hard'].forEach((difficulty, i) => {
        const qs = R.generate(items, facts, countries, { count: 10, difficulty, rng: seeded(30 + i) });
        assert.equal(qs.length, 10, difficulty);
        qs.forEach(q => {
            const keys = q.options.map(o => o.key);
            assert.equal(new Set(keys).size, keys.length, q.ask);
            assert.equal(new Set(q.options.map(o => o.label)).size, keys.length, q.ask + ' libellés');
            assert.ok(keys.includes(q.answer), q.ask);
            assert.ok(R.ASKS.includes(q.ask));
        });
    });
});

test('« mouth » : les autres réponses sont d\'autres bassins que la bonne', () => {
    let seen = 0;
    for (let s = 0; s < 40; s++) {
        R.generate(items, facts, countries, { count: 10, difficulty: 'hard', rng: seeded(100 + s) }).filter(q => q.ask === 'mouth').forEach(q => {
            seen++;
            const basins = q.options.map(o => R.basinOf(o.key));
            assert.ok(basins.every(Boolean));
            assert.equal(new Set(basins).size, q.options.length, q.name);
            assert.equal(R.mouthLabel(facts[q.item].mouth), q.answer);
        });
    }
    assert.ok(seen > 20);
});

test('« cty_in » : la bonne réponse est traversée, les autres ne touchent aucun pays traversé', () => {
    let seen = 0;
    for (let s = 0; s < 40; s++) {
        R.generate(items, facts, countries, { count: 10, difficulty: 'hard', rng: seeded(200 + s) }).filter(q => q.ask === 'cty_in').forEach(q => {
            seen++;
            const cross = R.crossing(facts[q.item], countries);
            assert.ok(cross.crossed.some(c => c.id === q.answer), q.name);
            q.options.filter(o => o.key !== q.answer).forEach(o => {
                assert.ok(!cross.near.has(o.key), q.name + ' : ' + o.label + ' touche le cours');
                assert.ok(!R.normalize(facts[q.item].cty).includes(R.normalize(countryById.get(o.key).n)), q.name + ' : ' + o.label);
            });
        });
    }
    assert.ok(seen > 20);
});

test('« cty_out » : trois pays traversés et un pays loin du cours (jamais un voisin d\'un pays traversé)', () => {
    let seen = 0;
    for (let s = 0; s < 40; s++) {
        R.generate(items, facts, countries, { count: 10, difficulty: 'hard', rng: seeded(300 + s) }).filter(q => q.ask === 'cty_out').forEach(q => {
            seen++;
            const cross = R.crossing(facts[q.item], countries);
            assert.ok(!cross.near.has(q.answer), q.name + ' : ' + q.answer + ' est voisin du cours');
            q.options.filter(o => o.key !== q.answer).forEach(o => assert.ok(cross.crossed.some(c => c.id === o.key), q.name + ' : ' + o.label));
        });
    }
    assert.ok(seen > 10);
});

test('comparaisons : le premier dépasse nettement le deuxième, et c\'est bien le plus grand chiffre', () => {
    let seen = 0;
    for (let s = 0; s < 40; s++) {
        R.generate(items, facts, countries, { count: 10, difficulty: 'hard', rng: seeded(400 + s) }).filter(q => R.COMPARE[q.ask]).forEach(q => {
            seen++;
            const { kind, field } = R.COMPARE[q.ask];
            const amounts = q.options.map(o => ({ key: o.key, n: R.parseNumber(facts[o.key][field]) })).sort((a, b) => b.n - a.n);
            q.options.forEach(o => assert.equal(itemById.get(o.key).k, kind));
            assert.equal(amounts[0].key, q.answer);
            assert.ok(amounts[0].n / amounts[1].n >= R.COMPARE_RATIO, q.ask);
            assert.equal(q.options.length, R.COMPARE_OPTIONS);
        });
    }
    assert.ok(seen > 30);
});

test('la difficulté borne les éléments aux plus connus en facile', () => {
    for (let s = 0; s < 20; s++) {
        R.generate(items, facts, countries, { count: 10, difficulty: 'easy', rng: seeded(500 + s) }).forEach(q => {
            const asked = R.COMPARE[q.ask] ? q.options : [{ key: q.item }];
            asked.forEach(o => assert.equal(itemById.get(o.key).t || 1, 1, o.key));
        });
    }
});

test('sans fiches ou sans pays, on ne plante pas', () => {
    assert.deepEqual(R.generate([], {}, [], {}), []);
    const noCountries = R.generate(items, facts, [], { count: 10, rng: seeded(9) });
    noCountries.forEach(q => assert.ok(!['cty_in', 'cty_out'].includes(q.ask)));
});
