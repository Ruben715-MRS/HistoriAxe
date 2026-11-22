// Les scores et les classements du jour et de la semaine sont servis par une seule fonction chacun (api/scores.js,
// api/leaderboard.js) : la période se lit dans ?period=weekly, ou dans l'ancien chemin /api/weeklyScores (apps déjà installées).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { periodOf, byPeriod } = require('../api/_lib/period.js');

test('periodOf : jour par défaut, semaine avec ?period=weekly ou avec l\'ancien chemin', () => {
    assert.equal(periodOf({ url: '/api/scores' }), 'daily');
    assert.equal(periodOf({ url: '/api/leaderboard?scope=daily&lang=fr' }), 'daily');
    assert.equal(periodOf({ url: '/api/scores?period=weekly' }), 'weekly');
    assert.equal(periodOf({ url: '/api/leaderboard?period=weekly&scope=weekly&isoWeek=2026-W47' }), 'weekly');
    assert.equal(periodOf({ url: '/api/weeklyScores' }), 'weekly', 'ancienne adresse, si Vercel garde le chemin d\'origine');
    assert.equal(periodOf({ url: '/api/weeklyLeaderboard?scope=weekly' }), 'weekly');
    assert.equal(periodOf({ url: '/api/scores?period=daily' }), 'daily');
    assert.equal(periodOf({ url: '/api/scores?period=bizarre' }), 'daily', 'valeur inconnue : le jour');
    assert.equal(periodOf({}), 'daily');
    assert.equal(periodOf(null), 'daily');
});

test('byPeriod : appelle la bonne route, chargée à la demande', async () => {
    const calls = [];
    let loaded = { daily: 0, weekly: 0 };
    const handler = byPeriod(
        () => { loaded.daily++; return async () => { calls.push('daily'); }; },
        () => { loaded.weekly++; return async () => { calls.push('weekly'); }; }
    );
    assert.equal(loaded.daily + loaded.weekly, 0, 'rien n\'est chargé avant la première requête');
    await handler({ url: '/api/scores' }, {});
    await handler({ url: '/api/scores?period=weekly' }, {});
    await handler({ url: '/api/weeklyScores' }, {});
    assert.deepEqual(calls, ['daily', 'weekly', 'weekly']);
    assert.deepEqual(loaded, { daily: 1, weekly: 2 }, 'seule la route demandée est chargée');
});

test('les quatre routes se chargent, et api/scores.js / api/leaderboard.js sont de simples aiguillages', () => {
    for (const f of ['scoresDaily', 'scoresWeekly', 'leaderboardDaily', 'leaderboardWeekly']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'api', '_lib', f + '.js'), 'utf8');
        assert.match(src, /module\.exports = async \(req, res\)/, f);
        assert.ok(!/require\('\.\/_lib\//.test(src) && !/require\('\.\.\/js\//.test(src), f + ' : chemins relatifs à _lib/');
    }
    for (const f of ['scores', 'leaderboard']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'api', f + '.js'), 'utf8');
        assert.match(src, /byPeriod\(/);
        assert.ok(src.split('\n').filter((l) => !l.startsWith('//') && l.trim()).length <= 4, f + ' : un aiguillage seulement');
    }
});

test('vercel.json garde les anciennes adresses pour les apps déjà installées', () => {
    const v = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
    const map = Object.fromEntries((v.rewrites || []).map((r) => [r.source, r.destination]));
    assert.equal(map['/api/weeklyScores'], '/api/scores?period=weekly');
    assert.equal(map['/api/weeklyLeaderboard'], '/api/leaderboard?period=weekly');
});

test('le client appelle les nouvelles adresses, jamais les anciennes', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'apiClient.js'), 'utf8');
    assert.ok(!/\/api\/weekly(Scores|Leaderboard)/.test(src));
    assert.equal((src.match(/period=weekly|period: 'weekly'/g) || []).length, 4);
});
