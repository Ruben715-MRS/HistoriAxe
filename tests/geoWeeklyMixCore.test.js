// Le Défi hebdomadaire : 15 questions d'histoire, 15 de géographie (10 pays, 3 villes, 2 reliefs), les mêmes pour tous.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Weekly = require('../js/geoWeeklyMixCore.js');
const DailyEngine = require('../js/dailyEngine.js');

const geo = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets', 'geo', f), 'utf8'));
const countries = geo('countries-facts.json');
const facts = Array.isArray(countries) ? countries : countries.countries || countries.facts;
const cities = geo('cities.json').cities;
const physical = { items: geo('physical.json').items, facts: geo('physical-facts.json').facts };

// Une base d'événements fictive mais variée : 60 événements sur trois axes, dates espacées.
const events = [];
for (let i = 0; i < 60; i++) events.push({ id: 'e' + i, titre: 'Événement ' + i, date: 1000 + i * 17 + (i % 3), axe: ['politique', 'science', 'art'][i % 3] });
const text = (key, vars) => key + (vars ? ' ' + JSON.stringify(vars) : '');
const formatYear = (y) => 'an ' + y;
const deps = { facts, cities, physical, events, text, formatYear };
const rngFor = (week) => DailyEngine.mulberry32(DailyEngine.hashStringToSeed('historiaxe_geoquizweek_' + week));

test('trente questions : 15 d’histoire, 10 pays, 3 villes, 2 reliefs', () => {
    const qs = Weekly.generateWeekly(deps, rngFor('2026-W46'));
    assert.strictEqual(qs.length, 30);
    assert.strictEqual(qs.filter((q) => q.kind === 'hist').length, 15);
    assert.strictEqual(qs.filter((q) => q.kind === 'city').length, 3);
    assert.strictEqual(qs.filter((q) => q.kind === 'relief').length, 2);
    assert.strictEqual(qs.filter((q) => !['hist', 'city', 'relief'].includes(q.kind)).length, 10);
});

test('trois questions de chacun des cinq formats d’histoire', () => {
    const hist = Weekly.generateWeekly(deps, rngFor('2026-W46')).filter((q) => q.kind === 'hist');
    Weekly.FORMATS.forEach((f) => assert.strictEqual(hist.filter((q) => q.format === f).length, 3, f));
});

test('chaque question d’histoire a sa bonne réponse parmi ses propositions, toutes distinctes', () => {
    for (let w = 1; w <= 20; w++) {
        Weekly.historyQuestions(events, rngFor('2026-W' + String(w).padStart(2, '0')), deps).forEach((q) => {
            assert.strictEqual(q.options.filter((o) => o.id === q.right).length, 1);
            assert.strictEqual(new Set(q.options.map((o) => o.value)).size, q.options.length);
            assert.ok(q.text);
        });
    }
});

test('les réponses d’histoire sont exactes', () => {
    const byId = new Map(events.map((e) => [e.id, e]));
    Weekly.historyQuestions(events, rngFor('2026-W46'), deps).forEach((q) => {
        if (q.format === 'ey') assert.strictEqual(q.options.find((o) => o.id === q.right).value, formatYear(byId.get(q.right).date));
        if (q.format === 'avap') {
            const [a, b] = q.options.map((o) => byId.get(o.id));
            assert.strictEqual(q.right, (a.date < b.date ? a : b).id);
        }
    });
});

test('le tirage est le même pour tous une semaine donnée, et change d’une semaine à l’autre', () => {
    const a = Weekly.generateWeekly(deps, rngFor('2026-W46'));
    assert.deepStrictEqual(a, Weekly.generateWeekly(deps, rngFor('2026-W46')));
    assert.notDeepStrictEqual(a, Weekly.generateWeekly(deps, rngFor('2026-W47')));
});

test('sans événements, villes ni relief, les pays comblent : toujours trente questions', () => {
    const qs = Weekly.generateWeekly({ facts, text, formatYear }, rngFor('2026-W46'));
    assert.strictEqual(qs.length, 30);
    assert.ok(qs.every((q) => !['hist', 'city', 'relief'].includes(q.kind)));
});
