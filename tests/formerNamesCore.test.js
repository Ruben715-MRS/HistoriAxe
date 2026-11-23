// Noms d'hier, villes et pays d'aujourd'hui : intégrité des données rédigées à la main et validité des questions.
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../js/formerNamesCore.js');
const data = require('../assets/geo/former-names.json');
const countries = require('../assets/geo/countries-facts.json').countries;
const byIso = new Map(countries.map(c => [c.iso2, c]));

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

test('données : villes complètes, pays d\'aujourd\'hui connus, anciens noms uniques', () => {
    assert.ok(data.cities.length >= 80 && data.states.length >= 20);
    const olds = new Set();
    data.cities.forEach(c => {
        assert.ok(c.old && c.new && c.era && c.note.length > 30, c.old);
        assert.ok(byIso.has(c.cc), c.old + ' : pays ' + c.cc);
        assert.ok([1, 2, 3].includes(c.tier), c.old);
        assert.notEqual(N.normalize(c.old), N.normalize(c.new), c.old + ' : le nom n\'a pas changé');
        assert.ok(!olds.has(N.normalize(c.old)), c.old + ' : doublon');
        olds.add(N.normalize(c.old));
    });
    // Chaque niveau a de quoi jouer.
    [1, 2, 3].forEach(t => assert.ok(data.cities.filter(c => c.tier <= t).length >= (t === 1 ? 10 : 30), 'niveau ' + t));
});

test('données : États du passé — successeurs connus, sans territoire, des types valides', () => {
    const names = new Set();
    data.states.forEach(s => {
        assert.ok(s.n && s.era && s.note.length > 30, s.n);
        assert.ok(['split', 'merged', 'renamed'].includes(s.kind), s.n);
        assert.ok([1, 2, 3].includes(s.tier), s.n);
        assert.ok(s.succ.length >= 1, s.n);
        if (s.kind !== 'split') assert.equal(s.succ.length, 1, s.n + ' : un seul successeur');
        if (s.kind === 'split') assert.ok(s.succ.length >= 2, s.n);
        s.succ.forEach(cc => { assert.ok(byIso.has(cc), s.n + ' : ' + cc); assert.ok(!byIso.get(cc).st || byIso.get(cc).st === 'aucun', s.n + ' : ' + cc + ' est un territoire'); });
        assert.ok(!names.has(N.normalize(s.n)), s.n + ' : doublon');
        names.add(N.normalize(s.n));
    });
    const ussr = data.states.find(s => s.n === 'URSS');
    assert.equal(ussr.succ.length, 15);
    assert.equal(data.states.find(s => s.n === 'Yougoslavie').succ.length, 6);
    assert.deepEqual(data.states.find(s => s.n === 'Tchécoslovaquie').succ.sort(), ['CZ', 'SK']);
});

test('villes : quatre options distinctes dont la bonne, jamais deux noms de la même ville', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        const qs = N.generate('cities_past', data, countries, { level, count: 10, rng: seeded(i + 1) });
        assert.ok(qs.length >= (level === 'easy' ? 8 : 10), level + ' : ' + qs.length);
        const subjects = new Set();
        qs.forEach(q => {
            assert.equal(q.options.length, N.OPTIONS);
            assert.equal(new Set(q.options.map(o => o.key)).size, N.OPTIONS, 'villes distinctes');
            assert.equal(new Set(q.options.map(o => N.normalize(o.label))).size, N.OPTIONS, 'libellés distincts');
            assert.ok(q.options.some(o => o.key === q.answer));
            assert.ok(['city_o2n', 'city_n2o'].includes(q.ask));
            const right = q.options.find(o => o.key === q.answer).label;
            assert.equal(right, q.ask === 'city_o2n' ? q.current : q.old);
            assert.ok(!subjects.has(q.answer), 'ville répétée');
            subjects.add(q.answer);
        });
        assert.deepEqual([...new Set(qs.map(q => q.ask))].sort(), ['city_n2o', 'city_o2n']);
    });
});

test('villes : la difficulté borne les entrées', () => {
    const tierOf = q => data.cities.find(c => c.old === q.old).tier;
    for (let s = 0; s < 10; s++) {
        N.generate('cities_past', data, countries, { level: 'easy', count: 10, rng: seeded(s) }).forEach(q => assert.equal(tierOf(q), 1));
        N.generate('cities_past', data, countries, { level: 'medium', count: 10, rng: seeded(s) }).forEach(q => assert.ok(tierOf(q) <= 2));
    }
});

test('villes : en difficile les fausses réponses sont de la même partie du monde', () => {
    const continent = new Map(countries.map(c => [c.iso2, c.cont]));
    let same = 0, total = 0, sameEasy = 0, totalEasy = 0;
    const share = (level) => {
        let s = 0, t = 0;
        for (let k = 0; k < 20; k++) N.generate('cities_past', data, countries, { level, count: 10, rng: seeded(50 + k) }).forEach(q => {
            const entry = data.cities.find(c => N.normalize(c.new) === q.answer);
            q.options.filter(o => o.key !== q.answer).forEach(o => { t++; if (continent.get(data.cities.find(c => N.normalize(c.new) === o.key).cc) === continent.get(entry.cc)) s++; });
        });
        return s / t;
    };
    assert.ok(share('hard') > share('easy') + 0.1, share('hard').toFixed(2) + ' contre ' + share('easy').toFixed(2));
});

test('États du passé : la bonne réponse est issue de l\'État, jamais une fausse réponse issue du même État', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        for (let s = 0; s < 15; s++) {
            const qs = N.generate('states_past', data, countries, { level, count: 10, rng: seeded(100 * i + s) });
            assert.ok(qs.length >= 6, level + ' : ' + qs.length);
            qs.forEach(q => {
                assert.equal(q.options.length, N.OPTIONS);
                assert.equal(new Set(q.options.map(o => o.key)).size, N.OPTIONS);
                assert.ok(q.options.some(o => o.key === q.answer));
                const state = data.states.find(st => st.n === q.old);
                assert.ok(state, q.old);
                if (q.ask === 'state_which') {
                    const cc = countries.find(c => c.n === q.subject).iso2;
                    q.options.forEach(o => assert.equal(data.states.find(st => N.normalize(st.n) === o.key).succ.includes(cc), o.key === q.answer, q.subject + ' / ' + o.label));
                } else {
                    assert.ok(state.succ.includes(q.answer));
                    q.options.filter(o => o.key !== q.answer).forEach(o => assert.ok(!state.succ.includes(o.key), q.old + ' : ' + o.label + ' est issu du même État'));
                    assert.equal(q.ask, state.kind === 'renamed' ? 'state_renamed' : 'state_part');
                }
            });
        }
    });
});

test('États du passé : les deux sens sont posés, et pas de territoire parmi les réponses', () => {
    const qs = N.generate('states_past', data, countries, { level: 'hard', count: 10, rng: seeded(8) });
    const asks = new Set(qs.map(q => q.ask));
    assert.ok(asks.has('state_which'));
    assert.ok(asks.has('state_part') || asks.has('state_renamed'));
    qs.filter(q => q.ask !== 'state_which').forEach(q => q.options.forEach(o => assert.ok(!byIso.get(o.key).st || byIso.get(o.key).st === 'aucun')));
});

test('formes inconnues et données vides : rien, sans plantage', () => {
    assert.deepEqual(N.generate('x', data, countries, {}), []);
    assert.deepEqual(N.generate('cities_past', { cities: [] }, countries, {}), []);
    assert.deepEqual(N.generate('states_past', { states: [] }, [], {}), []);
});
