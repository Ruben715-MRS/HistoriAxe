// Fait tourner les fonctions de api/ (écrites pour Vercel : `(req, res)`) sur Cloudflare Pages. Le code des routes est le même sur
// les deux hébergeurs. Les redirections des anciennes adresses sont lues dans vercel.json, pour n'avoir qu'une liste.
import { AsyncLocalStorage } from 'node:async_hooks';
import db from '../api/_lib/db.js';
import account from '../api/account.js';
import classroom from '../api/classroom.js';
import duels from '../api/duels.js';
import friends from '../api/friends.js';
import leaderboard from '../api/leaderboard.js';
import league from '../api/league.js';
import scores from '../api/scores.js';
import team from '../api/team.js';
import vercel from '../vercel.json' with { type: 'json' };

const HANDLERS = { account, classroom, duels, friends, leaderboard, league, scores, team };
const current = new AsyncLocalStorage();   // { pool, connectionString } de la requête en cours

db.setPoolProvider(() => {
    const store = current.getStore();
    if (!store.pool) store.pool = db.createPool(store.connectionString);
    return store.pool;
});

// La route et l'adresse vue par le gestionnaire : { name, url } ; name inconnu → 404.
export function resolveRoute(requestUrl) {
    const url = new URL(requestUrl);
    const rewrite = vercel.rewrites.find(r => r.source === url.pathname);
    let name = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '');
    if (rewrite) {
        const target = new URL(rewrite.destination, url);
        name = target.pathname.replace(/^\/api\//, '');
        target.searchParams.forEach((value, key) => url.searchParams.set(key, value));
    }
    return { name: Object.hasOwn(HANDLERS, name) ? name : null, url: url.pathname + url.search };
}

// La requête Cloudflare présentée comme celle de Vercel.
export async function toRequest(request, path) {
    const headers = Object.fromEntries(request.headers);
    const query = Object.fromEntries(new URL(path, 'http://localhost').searchParams);
    let body;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        body = await request.text();
        if (/application\/json/i.test(headers['content-type'] || '')) {
            try { body = JSON.parse(body); } catch (e) { body = {}; }
        }
    }
    // Le corps est déjà lu : on() ne sert qu'au secours de readJsonBody pour un corps vide, et le termine aussitôt.
    const on = (event, listener) => { if (event === 'end') queueMicrotask(listener); };
    return { method: request.method, url: path, headers, query, body, on };
}

export function createResponse() {
    const headers = new Headers();
    let status = 200;
    let settle;
    const done = new Promise(resolve => { settle = resolve; });
    const send = body => settle(new Response(status === 204 || status === 304 ? null : body, { status, headers }));
    const res = {
        setHeader(name, value) { headers.set(name, value); return res; },
        status(code) { status = code; return res; },
        json(data) { headers.set('Content-Type', 'application/json; charset=utf-8'); send(JSON.stringify(data)); return res; },
        end(body) { send(body ?? null); return res; },
    };
    return { res, done };
}

export async function handle({ request, env, waitUntil }) {
    const { name, url } = resolveRoute(request.url);
    if (!name) return Response.json({ error: 'introuvable' }, { status: 404 });
    // Hyperdrive (recommandé) sinon l'adresse directe de la base.
    const store = { pool: null, connectionString: env.HYPERDRIVE?.connectionString || env.DATABASE_URL };
    const req = await toRequest(request, url);
    const { res, done } = createResponse();
    return current.run(store, async () => {
        try {
            await HANDLERS[name](req, res);
            return await done;
        } catch (err) {
            console.error(err);
            return Response.json({ error: 'Erreur serveur.' }, { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } });
        } finally {
            if (store.pool) waitUntil(store.pool.end());
        }
    });
}
