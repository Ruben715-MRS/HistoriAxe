// Propositions de la communauté. Ce fichier n'est PAS une fonction serverless (le dossier api/ est limité à 12 fonctions sur
// l'offre gratuite de Vercel, déjà atteintes) : api/friends.js lui passe les requêtes envoyées à /api/friends?r=suggestions
// (voir js/apiClient.js). Les adresses ci-dessous sont celles que voit l'app, sous ce préfixe.
//
// Les joueurs avec un compte proposent le NOM d'un récit (ou d'un thème) qu'ils aimeraient
// voir paraître, et votent pour ceux des autres. Les règles de nom sont dans js/suggestionsCore.js (partagé avec l'app).
//
// POST /api/friends?r=suggestions { action: 'list',   deviceId?, kind, tab }   tab ∈ top | recent | mine → { items, used, max }
// POST /api/friends?r=suggestions { action: 'propose', deviceId, kind, title } → { status: 'created' | 'voted', id }
// POST /api/friends?r=suggestions { action: 'delete',  deviceId, id }          (la sienne)                    → { ok }
// POST /api/friends?r=suggestions { action: 'vote',    deviceId, id }                                         → { ok }
// POST /api/friends?r=suggestions { action: 'unvote',  deviceId, id }                                         → { ok }
// POST /api/friends?r=suggestions { action: 'report',  deviceId, id }                                         → { ok }
// POST /api/friends?r=suggestions { action: 'news',    deviceId }                                             → { items: [{ id, kind, title, ref, mine }] }
// POST /api/friends?r=suggestions { action: 'ack',     deviceId, ids? }                                           → { ok }
// POST /api/friends?r=suggestions { action: 'community' }  (public)                                          → { refs: ['empire-inca', …] }
// community : les identifiants des récits parus qui viennent d'une proposition (donnés à « Publier ») : l'app y accroche le badge
// « Proposé par la communauté », sans que le catalogue ait à être modifié.
// news : les propositions publiées depuis la dernière fois, que ce joueur a soutenues (voté) ou faites (mine) ; ack les
// efface pour lui. Les avis sont créés à la publication (voir admin_status) : pas de serveur de notifications, c'est
// l'app qui les relève à l'ouverture. `ref` : l'identifiant du récit paru, si l'administrateur l'a donné.
//
// Administration (page admin-propositions.html) : réservée à qui détient la clé SUGGESTIONS_ADMIN_KEY (variable Vercel,
// secrète ; sans elle, l'outil est désactivé : 503). La clé voyage dans le corps de la requête, jamais dans l'adresse.
// POST /api/friends?r=suggestions { action: 'admin_list',   adminKey, kind?, status? }  → { items: [{ id, kind, title, status, votes, reports, createdAt }] }
// POST /api/friends?r=suggestions { action: 'admin_status', adminKey, id, status, ref? } status ∈ open | published | hidden → { ok, notified }
// (ref : identifiant du récit paru, lettres minuscules, chiffres et tirets, avec status = published)
// POST /api/friends?r=suggestions { action: 'admin_delete', adminKey, id }                                              → { ok }
// POST /api/friends?r=suggestions { action: 'admin_merge',  adminKey, id, into }   (deux quasi-doublons de même sorte)  → { ok, moved }
// Fusionner : les voix de la proposition `id` (et celle de son auteur, qui la voulait) passent à `into` sans doublon ni voix de
// l'auteur de `into` pour lui-même, puis `id` est supprimée (la place de son auteur est libérée).
// Publier (published) crée un avis de parution pour chaque votant et pour l'auteur, libère la place de l'auteur et sort la proposition des listes publiques ; masquer (hidden) la retire
// des listes publiques en gardant la place de l'auteur ; remettre en vote (open) l'y fait revenir. Aucun nom d'auteur n'est
// jamais renvoyé, même à l'administrateur.
//
// Lire est ouvert à tous (un visiteur sans compte voit les listes, sans pouvoir voter) ; proposer, voter, supprimer et
// signaler demandent un compte (403 sinon). Une proposition : open (en cours) | published (le récit est paru) | hidden
// (masquée : par signalements, ou à la main dans la base). Les places d'un joueur (2 par sorte) sont occupées par ses
// propositions open ou hidden — masquer ne rend pas la place — et libérées par la suppression ou la parution.
// Proposer un nom déjà proposé par quelqu'un d'autre ne crée rien : cela vaut un vote pour la proposition existante.
// On ne vote pas pour sa propre proposition. Un auteur n'est jamais exposé : les propositions n'ont pas de nom d'auteur.

const crypto = require('crypto');
const { ensureSchema, query } = require('./db');
const { isValidDeviceId } = require('./players');
const { handlePreflight, readJsonBody, sendError } = require('./http');
const S = require('../../js/suggestionsCore.js');

const LIST_LIMIT = 50;
const ADMIN_LIMIT = 200;
const STATUSES = ['open', 'published', 'hidden'];
const REF_RE = /^[a-z0-9][a-z0-9-]{0,59}$/;

function httpError(status, message) {
    const err = new Error(message);
    err.statusCode = status;
    return err;
}

function readKind(body) {
    if (!S.KINDS.includes(body.kind)) throw httpError(400, 'Sorte de proposition inconnue.');
    return body.kind;
}

function readId(body) {
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'Proposition invalide.');
    return id;
}

// Le joueur de cet appareil (ou null), avec le fait d'avoir un compte.
async function findPlayer(deviceId) {
    if (deviceId === undefined || deviceId === null) return null;
    if (!isValidDeviceId(deviceId)) throw httpError(400, 'deviceId invalide.');
    const { rows } = await query('select id, auth_user_id is not null as account from players where device_id = $1', [deviceId]);
    return rows[0] || null;
}

async function accountPlayer(deviceId) {
    if (!isValidDeviceId(deviceId)) throw httpError(400, 'deviceId invalide.');
    const me = await findPlayer(deviceId);
    if (!me) throw httpError(404, 'Joueur inconnu.');
    if (!me.account) throw httpError(403, 'Connectez-vous avec un compte pour proposer et voter.');
    return me;
}

async function used(me, kind) {
    if (!me) return 0;
    const { rows } = await query("select count(*)::int as n from suggestions where author_id = $1 and kind = $2 and status in ('open', 'hidden')", [me.id, kind]);
    return rows[0].n;
}

async function list(body, me) {
    const kind = readKind(body);
    if (!S.TABS.includes(body.tab)) throw httpError(400, 'Onglet inconnu.');
    const mineId = me ? me.id : null;
    const params = [kind];
    let where = "s.status = 'open'";
    let order = body.tab === 'top' ? 'votes desc, s.created_at asc' : 's.created_at desc';
    if (body.tab === 'mine') {
        if (!mineId) return { items: [], used: 0, max: S.MAX_PER_PLAYER };
        params.push(mineId);
        where = 's.author_id = $2';
        order = 's.created_at desc';
    }
    const { rows } = await query(
        `select s.id, s.title, s.status, s.created_at, s.author_id, count(v.player_id)::int as votes
           from suggestions s
           left join suggestion_votes v on v.suggestion_id = s.id
          where s.kind = $1 and ${where}
          group by s.id, s.title, s.status, s.created_at, s.author_id
          order by ${order}
          limit ${LIST_LIMIT}`, params
    );
    // Les votes de ce joueur (pour afficher « voté »), lus à part : une requête simple plutôt qu'une sous-requête corrélée.
    const voted = new Set();
    if (mineId) (await query('select suggestion_id from suggestion_votes where player_id = $1', [mineId])).rows.forEach((r) => voted.add(Number(r.suggestion_id)));
    return {
        items: rows.map((r) => ({
            id: Number(r.id), title: r.title, votes: r.votes, mine: !!mineId && r.author_id === mineId, voted: voted.has(Number(r.id)),
            status: r.status, createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
        })),
        used: await used(me, kind),
        max: S.MAX_PER_PLAYER,
    };
}

async function propose(body, me) {
    const kind = readKind(body);
    const title = S.clean(body.title);
    const why = S.problem(title);
    if (why) throw httpError(400, 'Nom refusé : ' + why + '.');
    const norm = S.normalize(title);
    const twin = (await query("select id, author_id from suggestions where kind = $1 and norm = $2 and status = 'open' order by created_at asc limit 1", [kind, norm])).rows[0];
    if (twin) {
        if (twin.author_id === me.id) throw httpError(409, 'Vous avez déjà proposé ce nom.');
        const ins = await query('insert into suggestion_votes (suggestion_id, player_id) values ($1, $2) on conflict do nothing returning suggestion_id', [twin.id, me.id]);
        if (!ins.rows[0]) throw httpError(409, 'Vous avez déjà voté pour ce nom.');
        return { status: 'voted', id: Number(twin.id) };
    }
    if ((await used(me, kind)) >= S.MAX_PER_PLAYER) throw httpError(409, 'Vous avez déjà ' + S.MAX_PER_PLAYER + ' propositions : supprimez-en une pour en ajouter.');
    const { rows } = await query('insert into suggestions (kind, title, norm, author_id) values ($1, $2, $3, $4) returning id', [kind, title, norm, me.id]);
    return { status: 'created', id: Number(rows[0].id) };
}

async function remove(body, me) {
    const id = readId(body);
    const { rows } = await query('delete from suggestions where id = $1 and author_id = $2 returning id', [id, me.id]);
    if (!rows[0]) throw httpError(404, 'Proposition introuvable.');
    return { ok: true };
}

async function openSuggestion(id) {
    const s = (await query("select id, author_id from suggestions where id = $1 and status = 'open'", [id])).rows[0];
    if (!s) throw httpError(404, 'Proposition introuvable.');
    return s;
}

async function vote(body, me) {
    const s = await openSuggestion(readId(body));
    if (s.author_id === me.id) throw httpError(400, 'On ne vote pas pour sa propre proposition.');
    await query('insert into suggestion_votes (suggestion_id, player_id) values ($1, $2) on conflict do nothing', [s.id, me.id]);
    return { ok: true };
}

async function unvote(body, me) {
    await query('delete from suggestion_votes where suggestion_id = $1 and player_id = $2', [readId(body), me.id]);
    return { ok: true };
}

async function report(body, me) {
    const s = await openSuggestion(readId(body));
    if (s.author_id === me.id) throw httpError(400, 'C\'est votre proposition : supprimez-la plutôt.');
    await query('insert into suggestion_reports (suggestion_id, player_id) values ($1, $2) on conflict do nothing', [s.id, me.id]);
    const n = (await query('select count(*)::int as n from suggestion_reports where suggestion_id = $1', [s.id])).rows[0].n;
    if (n >= S.REPORTS_TO_HIDE) await query("update suggestions set status = 'hidden' where id = $1 and status = 'open'", [s.id]);
    return { ok: true };
}

async function community() {
    const { rows } = await query("select published_ref from suggestions where kind = 'recit' and status = 'published' and published_ref is not null order by published_ref asc");
    return { refs: rows.map((r) => r.published_ref) };
}

// Les avis de parution d'un joueur : ce qui est paru parmi ce qu'il a soutenu ou proposé.
async function news(me) {
    if (!me) return { items: [] };
    const { rows } = await query(
        `select s.id, s.kind, s.title, s.published_ref, s.author_id
           from suggestion_notices n join suggestions s on s.id = n.suggestion_id
          where n.player_id = $1 and s.status = 'published'
          order by n.created_at asc limit 20`, [me.id]
    );
    return { items: rows.map((r) => ({ id: Number(r.id), kind: r.kind, title: r.title, ref: r.published_ref || null, mine: r.author_id === me.id })) };
}

// Sans `ids`, tous les avis du joueur ; avec `ids`, seulement ceux-là (ce que l'app vient d'afficher : un avis arrivé entre-temps
// n'est pas perdu).
async function ack(body, me) {
    if (Array.isArray(body.ids)) {
        for (const id of body.ids.slice(0, 20)) {
            if (Number.isInteger(id) && id > 0) await query('delete from suggestion_notices where player_id = $1 and suggestion_id = $2', [me.id, id]);
        }
    } else {
        await query('delete from suggestion_notices where player_id = $1', [me.id]);
    }
    return { ok: true };
}

// --- Administration ---------------------------------------------------------------------------------------------

// Comparaison à temps constant (sur des empreintes, pour que la longueur de la clé ne se devine pas non plus).
function checkAdmin(body) {
    const expected = process.env.SUGGESTIONS_ADMIN_KEY;
    if (!expected) throw httpError(503, 'Outil d\'administration désactivé : SUGGESTIONS_ADMIN_KEY n\'est pas configurée sur le serveur.');
    const given = typeof body.adminKey === 'string' ? body.adminKey : '';
    const hash = (x) => crypto.createHash('sha256').update(x).digest();
    if (!crypto.timingSafeEqual(hash(given), hash(expected))) throw httpError(403, 'Clé d\'administration incorrecte.');
}

async function adminList(body) {
    const params = [];
    const where = [];
    if (body.kind !== undefined && body.kind !== '') { params.push(readKind(body)); where.push('s.kind = $' + params.length); }
    if (body.status !== undefined && body.status !== '') {
        if (!STATUSES.includes(body.status)) throw httpError(400, 'État inconnu.');
        params.push(body.status);
        where.push('s.status = $' + params.length);
    }
    const votes = (await query('select suggestion_id, count(*)::int as n from suggestion_votes group by suggestion_id')).rows;
    const reports = (await query('select suggestion_id, count(*)::int as n from suggestion_reports group by suggestion_id')).rows;
    const nv = new Map(votes.map((r) => [Number(r.suggestion_id), r.n]));
    const nr = new Map(reports.map((r) => [Number(r.suggestion_id), r.n]));
    const { rows } = await query(
        `select s.id, s.kind, s.title, s.status, s.created_at from suggestions s
          ${where.length ? 'where ' + where.join(' and ') : ''}
          order by s.created_at desc limit ${ADMIN_LIMIT}`, params
    );
    const items = rows.map((r) => ({
        id: Number(r.id), kind: r.kind, title: r.title, status: r.status,
        votes: nv.get(Number(r.id)) || 0, reports: nr.get(Number(r.id)) || 0,
        createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : r.created_at,
    }));
    // Les plus votés d'abord, puis les plus signalés : ce qui mérite l'attention en haut.
    items.sort((a, b) => b.votes - a.votes || b.reports - a.reports || b.id - a.id);
    return { items };
}

async function adminStatus(body) {
    const id = readId(body);
    if (!STATUSES.includes(body.status)) throw httpError(400, 'État inconnu.');
    let ref = null;
    if (body.status === 'published' && body.ref !== undefined && body.ref !== null && body.ref !== '') {
        if (typeof body.ref !== 'string' || !REF_RE.test(body.ref)) throw httpError(400, 'Identifiant de récit invalide : minuscules, chiffres et tirets.');
        ref = body.ref;
    }
    const { rows } = await query('update suggestions set status = $2, published_ref = $3 where id = $1 returning id, author_id', [id, body.status, ref]);
    if (!rows[0]) throw httpError(404, 'Proposition introuvable.');
    // Une proposition remise en vote repart sans signalements : sinon le prochain la masquerait aussitôt.
    if (body.status === 'open') await query('delete from suggestion_reports where suggestion_id = $1', [id]);
    // Avis de parution : chaque votant et l'auteur, une seule fois ; retirés si la proposition cesse d'être publiée.
    let notified = 0;
    if (body.status === 'published') {
        const players = new Set((await query('select player_id from suggestion_votes where suggestion_id = $1', [id])).rows.map((r) => r.player_id));
        players.add(rows[0].author_id);
        for (const playerId of players) {
            const ins = await query('insert into suggestion_notices (suggestion_id, player_id) values ($1, $2) on conflict do nothing returning player_id', [id, playerId]);
            if (ins.rows[0]) notified++;
        }
    } else {
        await query('delete from suggestion_notices where suggestion_id = $1', [id]);
    }
    return { ok: true, notified };
}

async function adminMerge(body) {
    const id = readId(body);
    const into = readId({ id: body.into });
    if (id === into) throw httpError(400, 'Choisissez deux propositions différentes.');
    const rows = (await query('select id, kind, author_id from suggestions where id = $1 or id = $2', [id, into])).rows;
    const from = rows.find((r) => Number(r.id) === id);
    const to = rows.find((r) => Number(r.id) === into);
    if (!from || !to) throw httpError(404, 'Proposition introuvable.');
    if (from.kind !== to.kind) throw httpError(400, 'On ne fusionne pas un récit avec un thème.');
    const voters = new Set((await query('select player_id from suggestion_votes where suggestion_id = $1', [id])).rows.map((r) => r.player_id));
    voters.add(from.author_id);
    voters.delete(to.author_id);
    let moved = 0;
    for (const playerId of voters) {
        const ins = await query('insert into suggestion_votes (suggestion_id, player_id) values ($1, $2) on conflict do nothing returning player_id', [into, playerId]);
        if (ins.rows[0]) moved++;
    }
    await query('delete from suggestions where id = $1', [id]);
    return { ok: true, moved };
}

async function adminDelete(body) {
    const { rows } = await query('delete from suggestions where id = $1 returning id', [readId(body)]);
    if (!rows[0]) throw httpError(404, 'Proposition introuvable.');
    return { ok: true };
}

module.exports = async (req, res) => {
    if (handlePreflight(req, res)) return;
    try {
        await ensureSchema();
        if (req.method !== 'POST') return sendError(res, 405, 'Méthode non autorisée.');
        const body = (await readJsonBody(req)) || {};
        if (typeof body.action === 'string' && body.action.startsWith('admin_')) {
            checkAdmin(body);
            switch (body.action) {
                case 'admin_list': return res.status(200).json(await adminList(body));
                case 'admin_status': return res.status(200).json(await adminStatus(body));
                case 'admin_merge': return res.status(200).json(await adminMerge(body));
                case 'admin_delete': return res.status(200).json(await adminDelete(body));
                default: return sendError(res, 400, 'action inconnue.');
            }
        }
        if (body.action === 'community') return res.status(200).json(await community());
        if (body.action === 'news') return res.status(200).json(await news(await findPlayer(body.deviceId)));
        if (body.action === 'list') return res.status(200).json(await list(body, await findPlayer(body.deviceId)));
        const me = await accountPlayer(body.deviceId);
        switch (body.action) {
            case 'propose': return res.status(200).json(await propose(body, me));
            case 'delete': return res.status(200).json(await remove(body, me));
            case 'vote': return res.status(200).json(await vote(body, me));
            case 'unvote': return res.status(200).json(await unvote(body, me));
            case 'report': return res.status(200).json(await report(body, me));
            case 'ack': return res.status(200).json(await ack(body, me));
            default: return sendError(res, 400, 'action inconnue.');
        }
    } catch (err) {
        if (!err.statusCode) console.error('[api/suggestions]', err);
        return sendError(res, err.statusCode || 500, err.statusCode ? err.message : 'Erreur serveur.');
    }
};
