// Le Quiz géographique du jour : 7 pays, 2 villes, 1 relief, les mêmes pour tous (js/geoDailyMixCore.js).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Mix = require('../js/geoDailyMixCore.js');
const DailyEngine = require('../js/dailyEngine.js');

const geo = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'geo', f), 'utf8'));
const countries = geo('countries-facts.json');
const facts = Array.isArray(countries) ? countries : countries.countries || countries.facts;
const cities = geo('cities.json').cities;
const physical = { items: geo('physical.json').items, facts: geo('physical-facts.json').facts };
const rngFor = (day) => DailyEngine.mulberry32(DailyEngine.hashStringToSeed('historiaxe_geoquiz_' + day));
const deps = { facts, cities, physical };

test('dix questions : 7 pays, 2 villes, 1 relief', () => {
    const qs = Mix.generateDaily(deps, rngFor('2026-11-12'));
    assert.strictEqual(qs.length, 10);
    assert.strictEqual(qs.filter((q) => q.kind === 'city').length, 2);
    assert.strictEqual(qs.filter((q) => q.kind === 'relief').length, 1);
    assert.strictEqual(qs.filter((q) => q.kind !== 'city' && q.kind !== 'relief').length, 7);
});

test('le tirage est le même pour tous un jour donné, et change d’un jour à l’autre', () => {
    const a = Mix.generateDaily(deps, rngFor('2026-11-12'));
    const b = Mix.generateDaily(deps, rngFor('2026-11-12'));
    assert.deepStrictEqual(a, b);
    const c = Mix.generateDaily(deps, rngFor('2026-11-13'));
    assert.notDeepStrictEqual(a, c);
});

test('chaque question de ville ou de relief a quatre réponses distinctes dont la bonne', () => {
    for (let d = 1; d <= 30; d++) {
        Mix.generateDaily(deps, rngFor('2026-12-' + String(d).padStart(2, '0'))).filter((q) => q.kind === 'city' || q.kind === 'relief').forEach((q) => {
            assert.strictEqual(q.options.length, 4);
            assert.strictEqual(new Set(q.options.map((o) => o.value)).size, 4);
            assert.strictEqual(q.options.filter((o) => o.id === q.right).length, 1);
        });
    }
});

test('un relief n’est posé que s’il a un seul pays', () => {
    assert.strictEqual(Mix.singleCountry({ cty: 'France' }), 'France');
    assert.strictEqual(Mix.singleCountry({ cty: 'Ouganda, Soudan du Sud' }), null);
    assert.strictEqual(Mix.singleCountry({ cty: 'France et Italie' }), null);
    assert.strictEqual(Mix.singleCountry({}), null);
    Mix.reliefQuestions(physical.items, physical.facts, 20, rngFor('x')).forEach((q) => {
        assert.ok(Mix.singleCountry(physical.facts[q.target]));
    });
});

test('sans villes ni relief (hors ligne), les pays comblent : toujours dix questions', () => {
    const qs = Mix.generateDaily({ facts }, rngFor('2026-11-12'));
    assert.strictEqual(qs.length, 10);
    assert.ok(qs.every((q) => q.kind !== 'city' && q.kind !== 'relief'));
});
