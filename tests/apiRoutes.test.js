// Le joueur (compte, création, synchronisation) est servi par une seule fonction, api/account.js (le dossier api/ est limité à
// 12 fonctions) : la route se lit dans ?r=register|sync, sinon dans l'ancien chemin, sinon c'est le compte.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { routeOf, byRoute } = require('../api/_lib/route.js');

const NAMES = ['account', 'register', 'sync'];

test('routeOf : le compte par défaut, ?r= ou l\'ancien chemin pour register et sync', () => {
    assert.equal(routeOf({ url: '/api/account' }, NAMES, 'account'), 'account');
    assert.equal(routeOf({ url: '/api/account?profile=1' }, NAMES, 'account'), 'account');
    assert.equal(routeOf({ url: '/api/account?limit=20&offset=0' }, NAMES, 'account'), 'account');
    assert.equal(routeOf({ url: '/api/account?r=register' }, NAMES, 'account'), 'register');
    assert.equal(routeOf({ url: '/api/account?r=sync&deviceId=abc12345' }, NAMES, 'account'), 'sync');
    assert.equal(routeOf({ url: '/api/sync?deviceId=abc12345' }, NAMES, 'account'), 'sync', 'ancienne adresse');
    assert.equal(routeOf({ url: '/api/register' }, NAMES, 'account'), 'register');
    assert.equal(routeOf({ url: '/api/account?r=inconnue' }, NAMES, 'account'), 'account', 'route inconnue : le compte');
    assert.equal(routeOf({}, NAMES, 'account'), 'account');
    assert.equal(routeOf(null, NAMES, 'account'), 'account');
});

test('byRoute : appelle la bonne route, chargée à la demande', async () => {
    const calls = [];
    const loaded = [];
    const handler = byRoute({
        account: () => { loaded.push('account'); return async () => { calls.push('account'); }; },
        register: () => { loaded.push('register'); return async () => { calls.push('register'); }; },
        sync: () => { loaded.push('sync'); return async () => { calls.push('sync'); }; },
    }, 'account');
    assert.deepEqual(loaded, []);
    await handler({ url: '/api/account' }, {});
    await handler({ url: '/api/account?r=sync' }, {});
    await handler({ url: '/api/register' }, {});
    assert.deepEqual(calls, ['account', 'sync', 'register']);
    assert.deepEqual(loaded, ['account', 'sync', 'register']);
});

test('les trois routes se chargent ; api/account.js est un simple aiguillage', () => {
    for (const f of ['account', 'register', 'sync']) {
        const src = fs.readFileSync(path.join(__dirname, '..', 'api', '_lib', f + '.js'), 'utf8');
        assert.match(src, /module\.exports = async \(req, res\)/, f);
        assert.ok(!/require\('\.\/_lib\//.test(src) && !/require\('\.\.\/js\//.test(src), f + ' : chemins relatifs à _lib/');
    }
    const host = fs.readFileSync(path.join(__dirname, '..', 'api', 'account.js'), 'utf8');
    assert.match(host, /byRoute\(/);
    assert.ok(host.split('\n').filter((l) => !l.startsWith('//') && l.trim()).length <= 7, 'un aiguillage seulement');
});

test('vercel.json garde /api/register et /api/sync pour les apps déjà installées', () => {
    const v = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
    const map = Object.fromEntries((v.rewrites || []).map((r) => [r.source, r.destination]));
    assert.equal(map['/api/register'], '/api/account?r=register');
    assert.equal(map['/api/sync'], '/api/account?r=sync');
    assert.ok(!('/api/account' in map), 'le compte garde sa propre adresse : pas de redirection pour DELETE/PUT avec jeton');
});

test('le client appelle les nouvelles adresses, jamais /api/register ni /api/sync', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'apiClient.js'), 'utf8');
    assert.ok(!/'\/api\/(register|sync)/.test(src));
    assert.equal((src.match(/\/api\/account\?r=(register|sync)|r: 'sync'/g) || []).length, 3);
});
