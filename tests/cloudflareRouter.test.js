'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const router = () => import('../cloudflare/router.mjs');

test('Cloudflare : chaque fonction de api/ a sa route', async () => {
    const { resolveRoute } = await router();
    fs.readdirSync(path.join(__dirname, '..', 'api')).filter(f => f.endsWith('.js')).forEach(f => {
        const name = f.slice(0, -3);
        assert.strictEqual(resolveRoute('https://x.test/api/' + name).name, name);
    });
    assert.strictEqual(resolveRoute('https://x.test/api/rien').name, null);
    assert.strictEqual(resolveRoute('https://x.test/api/constructor').name, null);
});

test('Cloudflare : les anciennes adresses des apps installées suivent vercel.json', async () => {
    const { resolveRoute } = await router();
    assert.deepStrictEqual(resolveRoute('https://x.test/api/weeklyLeaderboard?lang=fr'), { name: 'leaderboard', url: '/api/weeklyLeaderboard?lang=fr&period=weekly' });
    assert.deepStrictEqual(resolveRoute('https://x.test/api/register'), { name: 'account', url: '/api/register?r=register' });
});

test('Cloudflare : la requête et la réponse ont la forme attendue par les routes', async () => {
    const { toRequest, createResponse } = await router();
    const req = await toRequest(new Request('https://x.test/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer j' }, body: '{"a":1}' }), '/api/scores?period=weekly');
    assert.deepStrictEqual(req.body, { a: 1 });
    assert.strictEqual(req.query.period, 'weekly');
    assert.strictEqual(req.headers.authorization, 'Bearer j');
    const { res, done } = createResponse();
    res.status(204).end();
    assert.strictEqual((await done).status, 204);
});
