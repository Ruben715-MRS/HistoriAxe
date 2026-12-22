// Les propositions de la communauté : les règles de nom (js/suggestionsCore.js), puis l'endpoint (api/_lib/suggestions.js)
// (servi par api/friends.js, voir api/_lib/suggestions.js) sur un Postgres en mémoire (pg-mem) — 2 places par joueur, vote unique, doublons, suppression, signalements.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const Module = require('node:module');

const S = require('../js/suggestionsCore.js');

test('nom : 35 caractères au plus, 3 au moins, sans lien ni gros mots', () => {
    assert.equal(S.MAX_LENGTH, 35);
    assert.equal(S.problem('x'.repeat(35)), null);
    assert.equal(S.problem('x'.repeat(36)), 'too_long');
    assert.equal(S.problem('  ab  '), 'too_short');
    assert.equal(S.problem('   '), 'too_short');
    assert.equal(S.problem('123 456'), 'no_letters');
    assert.equal(S.problem('www.exemple.fr'), 'link');
    assert.equal(S.problem('Mon nom @pseudo'), 'link');
    assert.equal(S.problem('Quel MERDE ce récit'), 'banned');
    assert.equal(S.problem('La Révolution française'), null);
    assert.equal(S.problem(null), 'too_short');
});

test('nettoyage et forme de comparaison : espaces, accents, casse et ponctuation ne comptent pas', () => {
    assert.equal(S.clean('  Les   Inca ​ '), 'Les Inca');
    assert.equal(S.normalize('Napoléon !'), 'napoleon');
    assert.equal(S.normalize('  NAPOLEON  '), 'napoleon');
    assert.equal(S.normalize('Cœur d\'Alene'), 'coeur d alene');
    assert.notEqual(S.normalize('Napoléon III'), S.normalize('Napoléon'));
});

const { createMemPool } = require('./helpers/pgMemPool.js');
let pgMem = null;
try { pgMem = require('pg-mem'); } catch (e) { /* dépendance de développement */ }
const maybe = pgMem ? test : test.skip;

function loadHandlers() {
    const Pool = createMemPool(pgMem);
    const original = Module._load;
    Module._load = function (request, ...rest) { return request === 'pg' ? { Pool } : original.call(this, request, ...rest); };
    process.env.DATABASE_URL = 'postgres://test';
    for (const f of ['_lib/db.js', '_lib/suggestions.js', 'friends.js', '_lib/players.js']) delete require.cache[require.resolve(path.join('..', 'api', f))];
    const handler = require('../api/friends.js');   // les propositions passent par friends.js (limite de 12 fonctions)
    const dbModule = require('../api/_lib/db.js');
    Module._load = original;
    return { handler, query: dbModule.query, ensureSchema: dbModule.ensureSchema };
}

async function call(handler, payload, method = 'POST') {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.code = n; return this; }, json(o) { this.body = o; return this; }, end() { return this; } };
    await handler({ method, body: payload, url: '/api/friends?r=suggestions' }, res);
    return res;
}

async function player(ctx, device, { account = true } = {}) {
    await ctx.ensureSchema();
    const id = crypto.randomUUID();
    await ctx.query('insert into players (id, device_id, pseudo, created_at, last_seen_at) values ($1, $2, $3, now(), now())', [id, device, 'Joueur']);
    if (account) await ctx.query('update players set auth_user_id = $2 where id = $1', [id, crypto.randomUUID()]);
    return id;
}
const dev = (n) => `sugg-device-${String(n).padStart(4, '0')}`;
const act = (ctx, deviceId, action, extra = {}) => call(ctx.handler, Object.assign({ action, deviceId, kind: 'recit' }, extra));

maybe('proposer demande un compte, un nom valide, et occupe une des deux places', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1), { account: false });
    await player(ctx, dev(2));
    assert.equal((await act(ctx, dev(1), 'propose', { title: 'Les Vikings' })).code, 403, 'sans compte');
    assert.equal((await act(ctx, dev(9), 'propose', { title: 'Les Vikings' })).code, 404, 'joueur inconnu');
    assert.equal((await act(ctx, 'x', 'propose', { title: 'Les Vikings' })).code, 400);
    assert.equal((await call(ctx.handler, { action: 'propose', deviceId: dev(2), kind: 'autre', title: 'Les Vikings' })).code, 400, 'sorte inconnue');
    assert.equal((await act(ctx, dev(2), 'propose', { title: 'x'.repeat(36) })).code, 400, 'trop long');
    assert.equal((await act(ctx, dev(2), 'propose', { title: 'ok' })).code, 400, 'trop court');
    assert.equal((await act(ctx, dev(2), 'propose', { title: 'Les Vikings' })).code, 200);
    assert.equal((await call(ctx.handler, { action: 'propose', deviceId: dev(2), kind: 'recit', title: 'Cléopâtre' }, 'GET')).code, 405);
    assert.equal((await act(ctx, dev(2), 'propose', { title: 'Cléopâtre' })).body.status, 'created');
    const third = await act(ctx, dev(2), 'propose', { title: 'Gengis Khan' });
    assert.equal(third.code, 409, 'deux places seulement');
    const mine = (await act(ctx, dev(2), 'list', { tab: 'mine' })).body;
    assert.equal(mine.items.length, 2);
    assert.deepEqual([mine.used, mine.max], [2, 2]);
});

maybe('supprimer une proposition rend la place', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1));
    await player(ctx, dev(2));
    const a = (await act(ctx, dev(1), 'propose', { title: 'Les Vikings' })).body;
    await act(ctx, dev(1), 'propose', { title: 'Cléopâtre' });
    assert.equal((await act(ctx, dev(1), 'propose', { title: 'Mandela' })).code, 409);
    assert.equal((await act(ctx, dev(2), 'delete', { id: a.id })).code, 404, 'pas celle d\'un autre');
    assert.equal((await act(ctx, dev(1), 'delete', { id: a.id })).code, 200);
    assert.equal((await act(ctx, dev(1), 'list', { tab: 'mine' })).body.used, 1);
    assert.equal((await act(ctx, dev(1), 'propose', { title: 'Mandela' })).body.status, 'created');
});

maybe('un vote par joueur, jamais pour soi-même, retirable ; l\'onglet « plus votés » trie par votes', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1));
    await player(ctx, dev(2));
    await player(ctx, dev(3));
    const a = (await act(ctx, dev(1), 'propose', { title: 'Les Vikings' })).body.id;
    const b = (await act(ctx, dev(1), 'propose', { title: 'Cléopâtre' })).body.id;
    assert.equal((await act(ctx, dev(1), 'vote', { id: a })).code, 400, 'pas pour soi');
    assert.equal((await act(ctx, dev(2), 'vote', { id: b })).code, 200);
    assert.equal((await act(ctx, dev(2), 'vote', { id: b })).code, 200, 'idempotent');
    assert.equal((await act(ctx, dev(3), 'vote', { id: b })).code, 200);
    assert.equal((await act(ctx, dev(3), 'vote', { id: a })).code, 200);
    assert.equal((await act(ctx, dev(3), 'vote', { id: 9999 })).code, 404);
    const top = (await act(ctx, dev(2), 'list', { tab: 'top' })).body.items;
    assert.deepEqual(top.map((i) => [i.title, i.votes]), [['Cléopâtre', 2], ['Les Vikings', 1]]);
    assert.deepEqual(top.map((i) => i.voted), [true, false], 'chacun voit ses propres votes');
    assert.equal(top[0].mine, false);
    assert.equal((await act(ctx, dev(2), 'unvote', { id: b })).code, 200);
    assert.equal((await act(ctx, dev(2), 'list', { tab: 'top' })).body.items[0].votes, 1);
    // Un visiteur sans compte lit les listes mais ne vote pas.
    assert.equal((await call(ctx.handler, { action: 'list', kind: 'recit', tab: 'recent' })).body.items.length, 2);
    assert.equal((await act(ctx, 'visiteur-sans-compte', 'list', { tab: 'recent' })).body.items.length, 2);
    assert.equal((await call(ctx.handler, { action: 'vote', kind: 'recit', id: a })).code, 400);
    assert.deepEqual((await call(ctx.handler, { action: 'list', kind: 'recit', tab: 'mine' })).body.items, []);
});

maybe('un nom déjà proposé devient un vote ; les sortes (récit, thème) sont séparées ; « récents » : le dernier d\'abord', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1));
    await player(ctx, dev(2));
    const a = (await act(ctx, dev(1), 'propose', { title: 'Napoléon' })).body.id;
    assert.equal((await act(ctx, dev(1), 'propose', { title: 'napoleon !' })).code, 409, 'son propre doublon');
    const twin = (await act(ctx, dev(2), 'propose', { title: '  NAPOLÉON ' })).body;
    assert.deepEqual(twin, { status: 'voted', id: a });
    assert.equal((await act(ctx, dev(2), 'propose', { title: 'napoleon' })).code, 409, 'déjà voté');
    assert.equal((await act(ctx, dev(2), 'list', { tab: 'mine' })).body.used, 0, 'un vote n\'occupe pas de place');
    assert.equal((await act(ctx, dev(2), 'propose', { title: 'Napoléon', kind: 'theme' })).body.status, 'created', 'autre sorte');
    await act(ctx, dev(1), 'propose', { title: 'Mandela' });
    assert.deepEqual((await act(ctx, dev(2), 'list', { tab: 'recent' })).body.items.map((i) => i.title), ['Mandela', 'Napoléon']);
    assert.equal((await act(ctx, dev(2), 'list', { tab: 'bizarre' })).code, 400);
});

maybe('signalements : cinq joueurs différents masquent une proposition, qui garde la place de son auteur', async () => {
    const ctx = loadHandlers();
    for (let i = 1; i <= 7; i++) await player(ctx, dev(i));
    const a = (await act(ctx, dev(1), 'propose', { title: 'Un nom douteux' })).body.id;
    assert.equal((await act(ctx, dev(1), 'report', { id: a })).code, 400, 'pas la sienne');
    for (let i = 2; i <= 5; i++) { await act(ctx, dev(i), 'report', { id: a }); await act(ctx, dev(i), 'report', { id: a }); }
    assert.equal((await act(ctx, dev(6), 'list', { tab: 'recent' })).body.items.length, 1, 'quatre signalements ne suffisent pas');
    await act(ctx, dev(6), 'report', { id: a });
    assert.equal((await act(ctx, dev(7), 'list', { tab: 'recent' })).body.items.length, 0, 'masquée');
    const mine = (await act(ctx, dev(1), 'list', { tab: 'mine' })).body;
    assert.deepEqual([mine.items.length, mine.items[0].status, mine.used], [1, 'hidden', 1]);
});

maybe('une proposition parue libère la place de son auteur', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1));
    await act(ctx, dev(1), 'propose', { title: 'Les Vikings' });
    await act(ctx, dev(1), 'propose', { title: 'Cléopâtre' });
    await ctx.query("update suggestions set status = 'published' where title = 'Les Vikings'");
    const mine = (await act(ctx, dev(1), 'list', { tab: 'mine' })).body;
    assert.equal(mine.used, 1);
    assert.deepEqual(mine.items.map((i) => i.status).sort(), ['open', 'published']);
    assert.equal((await act(ctx, dev(1), 'list', { tab: 'top' })).body.items.length, 1, 'une proposition parue ne figure plus dans les listes publiques');
    assert.equal((await act(ctx, dev(1), 'propose', { title: 'Mandela' })).body.status, 'created');
});

maybe('administration : réservée à la clé, publier / masquer / remettre en vote / supprimer, sans nom d\'auteur', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1));
    await player(ctx, dev(2));
    const a = (await act(ctx, dev(1), 'propose', { title: 'Les Vikings' })).body.id;
    const b = (await act(ctx, dev(1), 'propose', { title: 'Cléopâtre' })).body.id;
    await act(ctx, dev(2), 'vote', { id: b });
    await act(ctx, dev(2), 'report', { id: a });
    const adm = (action, extra = {}, key = 'secret-admin') => call(ctx.handler, Object.assign({ action, adminKey: key }, extra));

    delete process.env.SUGGESTIONS_ADMIN_KEY;
    assert.equal((await adm('admin_list')).code, 503, 'sans clé configurée : désactivé');
    process.env.SUGGESTIONS_ADMIN_KEY = 'secret-admin';
    try {
        assert.equal((await adm('admin_list', {}, 'mauvaise')).code, 403);
        assert.equal((await call(ctx.handler, { action: 'admin_list' })).code, 403, 'sans clé');
        assert.equal((await adm('admin_list', {}, 12345)).code, 403, 'clé non texte');

        const all = (await adm('admin_list')).body.items;
        assert.deepEqual(all.map((i) => [i.title, i.votes, i.reports, i.status]), [['Cléopâtre', 1, 0, 'open'], ['Les Vikings', 0, 1, 'open']]);
        assert.ok(all.every((i) => !('author' in i) && !('author_id' in i)), 'jamais d\'auteur');
        assert.equal((await adm('admin_list', { kind: 'theme' })).body.items.length, 0);
        assert.equal((await adm('admin_list', { kind: 'zzz' })).code, 400);
        assert.equal((await adm('admin_list', { status: 'zzz' })).code, 400);

        assert.equal((await adm('admin_status', { id: b, status: 'published' })).code, 200);
        assert.equal((await adm('admin_status', { id: b, status: 'bizarre' })).code, 400);
        assert.equal((await adm('admin_status', { id: 9999, status: 'hidden' })).code, 404);
        assert.deepEqual((await adm('admin_list', { status: 'published' })).body.items.map((i) => i.title), ['Cléopâtre']);
        assert.equal((await act(ctx, dev(2), 'list', { tab: 'top' })).body.items.length, 1, 'parue : plus dans les listes publiques');
        assert.equal((await act(ctx, dev(1), 'list', { tab: 'mine' })).body.used, 1, 'publier libère la place');

        await adm('admin_status', { id: a, status: 'hidden' });
        assert.equal((await act(ctx, dev(2), 'list', { tab: 'top' })).body.items.length, 0, 'masquée');
        assert.equal((await act(ctx, dev(1), 'list', { tab: 'mine' })).body.used, 1, 'masquer garde la place');
        await adm('admin_status', { id: a, status: 'open' });
        assert.equal((await adm('admin_list')).body.items.find((i) => i.id === a).reports, 0, 'remise en vote : signalements effacés');
        assert.equal((await act(ctx, dev(2), 'list', { tab: 'top' })).body.items.length, 1);

        assert.equal((await adm('admin_delete', { id: a })).code, 200);
        assert.equal((await adm('admin_delete', { id: a })).code, 404);
        assert.equal((await adm('admin_nimporte')).code, 400);
    } finally {
        delete process.env.SUGGESTIONS_ADMIN_KEY;
    }
});

maybe('administration : fusionner deux quasi-doublons reporte les voix sans doublon ni auto-vote', async () => {
    const ctx = loadHandlers();
    for (let i = 1; i <= 5; i++) await player(ctx, dev(i));
    process.env.SUGGESTIONS_ADMIN_KEY = 'secret-admin';
    try {
        const adm = (action, extra = {}) => call(ctx.handler, Object.assign({ action, adminKey: 'secret-admin' }, extra));
        const vikings = (await act(ctx, dev(1), 'propose', { title: 'Les Vikings' })).body.id;     // cible, auteur 1
        const viking = (await act(ctx, dev(2), 'propose', { title: 'Vikings' })).body.id;          // source, auteur 2
        const theme = (await act(ctx, dev(2), 'propose', { title: 'Vikings', kind: 'theme' })).body.id;
        await act(ctx, dev(1), 'vote', { id: viking });   // l'auteur de la cible avait voté pour la source : pas de voix pour soi-même
        await act(ctx, dev(3), 'vote', { id: viking });
        await act(ctx, dev(4), 'vote', { id: viking });
        await act(ctx, dev(4), 'vote', { id: vikings });  // déjà pour la cible : pas de doublon
        assert.equal((await adm('admin_merge', { id: viking, into: viking })).code, 400);
        assert.equal((await adm('admin_merge', { id: viking, into: 9999 })).code, 404);
        assert.equal((await adm('admin_merge', { id: viking, into: theme })).code, 400, 'autre sorte');
        const done = await adm('admin_merge', { id: viking, into: vikings });
        assert.equal(done.code, 200);
        // Voix reportées : auteur 2 (il la voulait) et joueur 3 ; le joueur 4 y était déjà, le joueur 1 est l'auteur de la cible.
        assert.equal(done.body.moved, 2);
        const left = (await adm('admin_list', { kind: 'recit' })).body.items;
        assert.deepEqual(left.map((i) => [i.title, i.votes]), [['Les Vikings', 3]]);
        assert.equal((await act(ctx, dev(2), 'list', { tab: 'mine' })).body.items.filter((i) => i.title === 'Vikings').length, 0);
        assert.equal((await act(ctx, dev(2), 'list', { tab: 'top' })).body.items[0].voted, true, 'l\'auteur de la source a gardé une voix pour la cible');
        assert.equal((await adm('admin_merge', { id: viking, into: vikings })).code, 404, 'la source n\'existe plus');
    } finally {
        delete process.env.SUGGESTIONS_ADMIN_KEY;
    }
});

maybe('parution : un avis pour chaque votant et pour l\'auteur, lu une fois puis acquitté, retiré si on dépublie', async () => {
    const ctx = loadHandlers();
    for (let i = 1; i <= 4; i++) await player(ctx, dev(i));
    process.env.SUGGESTIONS_ADMIN_KEY = 'secret-admin';
    try {
        const adm = (action, extra = {}) => call(ctx.handler, Object.assign({ action, adminKey: 'secret-admin' }, extra));
        const news = (n) => call(ctx.handler, { action: 'news', deviceId: dev(n) });
        const a = (await act(ctx, dev(1), 'propose', { title: 'Les Vikings' })).body.id;
        await act(ctx, dev(2), 'vote', { id: a });
        assert.deepEqual((await news(2)).body.items, [], 'rien tant que ce n\'est pas paru');

        assert.equal((await adm('admin_status', { id: a, status: 'published', ref: 'Pas Valide' })).code, 400, 'identifiant de récit invalide');
        const pub = await adm('admin_status', { id: a, status: 'published', ref: 'les-vikings' });
        assert.deepEqual(pub.body, { ok: true, notified: 2 }, 'le votant et l\'auteur');
        assert.equal((await adm('admin_status', { id: a, status: 'published', ref: 'les-vikings' })).body.notified, 0, 'republier ne prévient pas deux fois');

        assert.deepEqual((await news(2)).body.items, [{ id: a, kind: 'recit', title: 'Les Vikings', ref: 'les-vikings', mine: false }]);
        assert.deepEqual((await news(1)).body.items.map((i) => i.mine), [true]);
        assert.deepEqual((await news(3)).body.items, [], 'qui n\'a pas voté n\'est pas prévenu');
        assert.equal((await call(ctx.handler, { action: 'news' })).body.items.length, 0, 'visiteur : rien');

        assert.equal((await call(ctx.handler, { action: 'ack', deviceId: dev(2) })).code, 200);
        assert.deepEqual((await news(2)).body.items, [], 'acquitté');
        assert.equal((await news(1)).body.items.length, 1, 'l\'avis d\'un autre reste');

        await adm('admin_status', { id: a, status: 'hidden' });
        assert.deepEqual((await news(1)).body.items, [], 'dépubliée : l\'avis disparaît');
        const again = await adm('admin_status', { id: a, status: 'published' });
        assert.equal(again.body.notified, 2, 'republiée : on prévient de nouveau (sans lien de récit)');
        assert.equal((await news(1)).body.items[0].ref, null);

        // Badge « communauté » : les récits parus avec leur identifiant, en accès public.
        assert.deepEqual((await call(ctx.handler, { action: 'community' })).body, { refs: [] }, 'publié sans identifiant : pas de badge');
        await adm('admin_status', { id: a, status: 'published', ref: 'les-vikings' });
        const b = (await act(ctx, dev(3), 'propose', { title: 'Cléopâtre' })).body.id;
        const t = (await act(ctx, dev(3), 'propose', { title: 'Cléopâtre', kind: 'theme' })).body.id;
        await adm('admin_status', { id: b, status: 'published', ref: 'cleopatre' });
        await adm('admin_status', { id: t, status: 'published', ref: 'cleopatre-theme' });
        assert.deepEqual((await call(ctx.handler, { action: 'community' })).body, { refs: ['cleopatre', 'les-vikings'] }, 'récits seulement, pas les thèmes');
        await adm('admin_status', { id: a, status: 'hidden' });
        assert.deepEqual((await call(ctx.handler, { action: 'community' })).body, { refs: ['cleopatre'] }, 'dépubliée : le badge part');
    } finally {
        delete process.env.SUGGESTIONS_ADMIN_KEY;
    }
});

maybe('les propositions passent par api/friends.js ; sans « r=suggestions », c\'est bien l\'endpoint des amis', async () => {
    const ctx = loadHandlers();
    await player(ctx, dev(1));
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.code = n; return this; }, json(o) { this.body = o; return this; }, end() { return this; } };
    await ctx.handler({ method: 'POST', body: { action: 'list', deviceId: dev(1) }, url: '/api/friends' }, res);
    assert.match(res.body.code, /^[A-HJ-NP-Z2-9]{8}$/, 'répond comme les amis (identifiant d\'ami)');
    const sugg = await call(ctx.handler, { action: 'list', kind: 'recit', tab: 'top' });
    assert.deepEqual(sugg.body.items, []);
    const pre = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.code = n; return this; }, json() { return this; }, end() { return this; } };
    await ctx.handler({ method: 'OPTIONS', url: '/api/friends?r=suggestions' }, pre);
    assert.equal(pre.code, 204, 'préflight CORS');
});
