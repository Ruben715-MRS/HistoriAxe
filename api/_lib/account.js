// Cette route n'est PAS une fonction serverless à elle seule : api/account.js la sert, avec register et sync (voir api/_lib/route.js ;
// le dossier api/ est limité à 12 fonctions sur l'offre gratuite de Vercel). Elle garde son adresse, /api/account.
//
// POST   /api/account { deviceId, pseudo? }  (+ Authorization: Bearer <jeton Supabase>)
//        → { deviceId, pseudo, email }
// DELETE /api/account                        (+ Authorization: Bearer <jeton Supabase>)
//        → { deleted: true }
// PUT    /api/account { games: [...] }       (+ Authorization)
//        → { saved, skipped }   historique des parties (api/_lib/history.js)
// GET    /api/account?limit=&offset=         (+ Authorization)
//        → { games: [...], total }           la plus récente d'abord
// GET    /api/account?profile=1              (+ Authorization)
//        → { pseudo, level, tags, country, records }  présentation du joueur (qualificatifs personnels, voir js/playerTags.js ; pays : le même champ que le classement national de la ligue)
//          records : { world, national } = meilleure position { rank, xp, week, country } ;
//                    topsWorld, topsNational = semaines passées dans le top 3 / 10 / 50 (voir api/_lib/ranks.js)
// PUT    /api/account { tags: [...] }        (+ Authorization)
//        → { tags }                          remplace les qualificatifs personnels (au plus 5, liste fermée)
//
// Le historique reste dans cet endpoint plutôt que dans un fichier à part : Vercel (offre gratuite)
// limite le dossier api/ à 12 fonctions, déjà atteintes.
//
// Rattache un compte à un joueur. Tout le reste de l'API identifie le joueur
// par son device_id : plutôt que de réécrire chaque route, un compte possède
// UN joueur, dont le device_id sert de clé commune à tous les appareils où
// l'on est connecté. À la connexion, le client remplace son device_id local
// par celui renvoyé ici (voir js/auth.js).
//
// - Première connexion à ce compte : le joueur de cet appareil (avec tout son
//   historique) devient celui du compte.
// - Compte déjà utilisé ailleurs : les scores du joueur anonyme de cet
//   appareil sont fusionnés dans ceux du compte (meilleur score gardé quand
//   les deux ont joué le même défi), puis ce joueur anonyme est supprimé.

const crypto = require('crypto');
const { ensureSchema, getPool, query } = require('./db');
const { isValidDeviceId, sanitizePseudo } = require('./players');
const { getAuthUser, deleteAuthUser } = require('./auth');
const { handlePreflight, readJsonBody, sendError } = require('./http');
const { normalizeBatch, pageParams } = require('./history');
const PlayerTags = require('../../js/playerTags.js');
const Ranks = require('./ranks');

// Tables de scores « un par défi » : en cas de doublon (le même défi joué sur les deux joueurs fusionnés), le PREMIER essai
// reste (le plus ancien), jamais le meilleur : sinon rejouer sur un autre appareil puis se connecter changerait le score classé.
// `same` : ce qui identifie le même défi (la langue n'existe pas pour le quiz géographique du jour).
const SCORE_TABLES = [
    { table: 'daily_scores', same: 'a.challenge_date = b.challenge_date and a.lang = b.lang' },
    { table: 'weekly_challenge_scores', same: 'a.challenge_week = b.challenge_week and a.lang = b.lang' },
    { table: 'geo_daily_scores', same: 'a.challenge_date = b.challenge_date' },
    { table: 'weekly_mix_scores', same: 'a.challenge_week = b.challenge_week and a.lang = b.lang' },
];

async function mergePlayerInto(client, fromId, toId) {
    for (const { table, same } of SCORE_TABLES) {
        // Le compte ($1 = toId) cède sa ligne seulement si celle de l'appareil ($2 = fromId) est strictement plus ancienne.
        await client.query(
            `delete from ${table} a using ${table} b
             where a.player_id = $1 and b.player_id = $2 and ${same}
               and b.created_at < a.created_at`,
            [toId, fromId]
        );
        await client.query(
            `delete from ${table} b using ${table} a
             where b.player_id = $2 and a.player_id = $1 and ${same}`,
            [toId, fromId]
        );
        await client.query(`update ${table} set player_id = $1 where player_id = $2`, [toId, fromId]);
    }
    await client.query(
        `insert into weekly_xp (player_id, iso_week, xp, updated_at)
         select $1, iso_week, xp, updated_at from weekly_xp where player_id = $2
         on conflict (player_id, iso_week) do update
           set xp = greatest(weekly_xp.xp, excluded.xp), updated_at = now()`,
        [toId, fromId]
    );
    await client.query('update duels set creator_player_id = $1 where creator_player_id = $2', [toId, fromId]);
    await client.query('update duels set opponent_player_id = $1 where opponent_player_id = $2', [toId, fromId]);
    await client.query('update class_sessions set teacher_id = $1 where teacher_id = $2', [toId, fromId]);
    await client.query(
        `update class_players set player_id = $1 where player_id = $2
           and not exists (select 1 from class_players c where c.code = class_players.code and c.player_id = $1)`,
        [toId, fromId]
    );
    // Équipe de classe : ses équipes, ses places de membre (une seule par équipe) et ses points cumulés suivent le compte.
    await client.query('update class_teams set teacher_id = $1 where teacher_id = $2', [toId, fromId]);
    await client.query(
        `update team_members set player_id = $1 where player_id = $2
           and not exists (select 1 from team_members m where m.code = team_members.code and m.player_id = $1)`,
        [toId, fromId]
    );
    await client.query(
        'update players set team_points = team_points + (select team_points from players where id = $2) where id = $1',
        [toId, fromId]
    );
    // La progression (player_progress) n'est pas fusionnée ici : le client
    // fusionne la sienne avec celle du compte juste après (js/app.js: syncProgress).
    await client.query('delete from players where id = $1', [fromId]);
}

async function linkAccount(user, deviceId, pseudo) {
    const client = await getPool().connect();
    try {
        await client.query('begin');
        const acct = (await client.query(
            'select id, device_id, pseudo from players where auth_user_id = $1 for update', [user.id]
        )).rows[0];
        const dev = (await client.query(
            'select id, auth_user_id from players where device_id = $1 for update', [deviceId]
        )).rows[0];
        let result;

        if (!acct) {
            if (dev && !dev.auth_user_id) {
                const { rows } = await client.query(
                    `update players set auth_user_id = $1, pseudo = coalesce($2, pseudo), last_seen_at = now()
                     where id = $3 returning device_id, pseudo`,
                    [user.id, pseudo, dev.id]
                );
                result = rows[0];
            } else {
                // Appareil inconnu du serveur (ou rattaché à un autre compte) : nouveau joueur.
                const newDeviceId = dev ? crypto.randomUUID() : deviceId;
                const { rows } = await client.query(
                    `insert into players (id, device_id, pseudo, auth_user_id, created_at, last_seen_at)
                     values ($1, $2, coalesce($3, 'Anonyme'), $4, now(), now())
                     returning device_id, pseudo`,
                    [crypto.randomUUID(), newDeviceId, pseudo, user.id]
                );
                result = rows[0];
            }
        } else {
            if (dev && dev.id !== acct.id && !dev.auth_user_id) {
                await mergePlayerInto(client, dev.id, acct.id);
            }
            // Le pseudo du compte prime : c'est celui que le joueur retrouve partout.
            await client.query('update players set last_seen_at = now() where id = $1', [acct.id]);
            result = { device_id: acct.device_id, pseudo: acct.pseudo };
        }

        await client.query('commit');
        return { deviceId: result.device_id, pseudo: result.pseudo, email: user.email };
    } catch (err) {
        await client.query('rollback').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
}

// Le joueur rattaché à ce compte (créé par linkAccount), ou null.
async function playerOfAccount(userId) {
    const { rows } = await query('select id from players where auth_user_id = $1', [userId]);
    return rows[0] || null;
}

// Ajoute les parties du lot. Idempotent : client_id unique par joueur, une partie déjà reçue est ignorée.
async function saveGames(playerId, games) {
    for (const g of games) {
        await query(
            `insert into game_history
                (player_id, client_id, mode, theme_id, theme_name, lang, score, won, rounds, mistakes, duration_seconds, played_at)
             values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
             on conflict (player_id, client_id) do nothing`,
            [playerId, g.clientId, g.mode, g.themeId, g.themeName, g.lang, g.score, g.won, g.rounds, g.mistakes, g.durationSeconds, g.playedAt]
        );
    }
}

async function listGames(playerId, { limit, offset }) {
    const [page, count] = await Promise.all([
        query(
            `select client_id, mode, theme_id, theme_name, lang, score, won, rounds, mistakes, duration_seconds, played_at
             from game_history where player_id = $1
             order by played_at desc, id desc limit $2 offset $3`,
            [playerId, limit, offset]
        ),
        query('select count(*)::int as total from game_history where player_id = $1', [playerId]),
    ]);
    return {
        games: page.rows.map((r) => ({
            clientId: r.client_id,
            mode: r.mode,
            themeId: r.theme_id,
            themeName: r.theme_name,
            lang: r.lang,
            score: r.score,
            won: r.won,
            rounds: r.rounds,
            mistakes: r.mistakes,
            durationSeconds: Number(r.duration_seconds),
            playedAt: r.played_at,
        })),
        total: count.rows[0].total,
    };
}

module.exports = async (req, res) => {
    if (handlePreflight(req, res)) return;

    try {
        if (!['POST', 'DELETE', 'GET', 'PUT'].includes(req.method)) {
            return sendError(res, 405, 'Méthode non autorisée.');
        }
        const user = await getAuthUser(req);
        if (!user) return sendError(res, 401, 'Session expirée : reconnectez-vous.');
        await ensureSchema();

        if (req.method === 'PUT' || req.method === 'GET') {
            const player = await playerOfAccount(user.id);
            if (!player) return sendError(res, 404, 'Aucun joueur rattaché à ce compte.');
            if (req.method === 'GET') {
                if ((req.query || {}).profile) {
                    const { rows } = await query('select pseudo, level, tags, country from players where id = $1', [player.id]);
                    const row = rows[0];
                    // Records : meilleures positions passées. Un échec ici ne doit pas bloquer la fiche.
                    let records = { world: null, national: null, topsWorld: { 3: 0, 10: 0, 50: 0 }, topsNational: { 3: 0, 10: 0, 50: 0 } };
                    try {
                        await Ranks.ensureWeeksComputed();
                        records = await Ranks.bestRecords(player.id);
                    } catch (err) {
                        console.error('[api/account] records', err);
                    }
                    // Records des défis (quotidien, géographique, hebdomadaire) : même principe, calcul à la demande.
                    let challenges = null;
                    try {
                        challenges = await Ranks.challengeRecords(player.id);
                    } catch (err) {
                        console.error('[api/account] challenge records', err);
                    }
                    return res.status(200).json({ pseudo: row.pseudo, level: row.level, tags: row.tags || [], country: row.country || '', records: Object.assign({}, records, { challenges }) });
                }
                return res.status(200).json(await listGames(player.id, pageParams(req.query || {})));
            }
            const body = (await readJsonBody(req)) || {};
            if (body.tags !== undefined) {
                const tags = PlayerTags.sanitizePersonalTags(body.tags);
                if (tags === null) return sendError(res, 400, 'Qualificatifs invalides.');
                await query('update players set tags = $2 where id = $1', [player.id, tags]);
                return res.status(200).json({ tags });
            }
            const { games, skipped } = normalizeBatch(body);
            await saveGames(player.id, games);
            return res.status(200).json({ saved: games.length, skipped });
        }

        if (req.method === 'POST') {
            const body = (await readJsonBody(req)) || {};
            if (!isValidDeviceId(body.deviceId)) return sendError(res, 400, 'deviceId invalide.');
            const linked = await linkAccount(user, body.deviceId, sanitizePseudo(body.pseudo));
            return res.status(200).json(linked);
        }

        // DELETE : le compte Supabase d'abord (s'il échoue, rien n'est perdu),
        // puis le joueur et, en cascade, tous ses scores, sa progression et son historique.
        await deleteAuthUser(user.id);
        await getPool().query('delete from players where auth_user_id = $1', [user.id]);
        return res.status(200).json({ deleted: true });
    } catch (err) {
        console.error('[api/account]', err);
        return sendError(res, err.statusCode || 500, err.message || 'Erreur serveur.');
    }
};
