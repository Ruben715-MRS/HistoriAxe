// GET  /api/league?isoWeek=&deviceId=&limit=&scope=group|country|world  → classement de la semaine
// GET /api/league → chaque entrée a aussi { tags, friendCode, isFriend } (friendCode : null sauf joueur acceptant les demandes ; isFriend : ami du demandeur)
// GET /api/league?profile=<pid>&deviceId= → { records, team, streak } : records d'un joueur (voir api/_lib/ranks.js) et son équipe visible { code, name, badge, leader }, pour sa fiche publique
// POST /api/league { deviceId, pseudo?, isoWeek, country?, level?, streak?, streakDate?, streakGrace? }  → enregistre le joueur, son pays ('' = retiré), son niveau et sa série affichés ; l'XP déclaré est ignoré
//
// Trois périmètres, un même classement (l'XP vérifié de la semaine) :
//   - group   (défaut) : la ligue hebdomadaire, un groupe d'une trentaine de joueurs ;
//   - country          : tous les joueurs qui ont déclaré le même pays que le demandeur ;
//   - world            : tous les joueurs.
// Le classement national et mondial n'est affiché qu'à partir de MIN_RANKED_PLAYERS
// joueurs ayant marqué cette semaine : « 1er sur 2 » ne dit rien. En deçà, la réponse
// garde l'XP du demandeur, mais sans entrées ni rang.
//
// L'XP de la ligue n'est PAS déclaré par l'appareil : il est CALCULÉ ICI, à
// partir des seules parties que le serveur a rejouées lui-même — le Défi du
// jour et le Défi hebdomadaire de la semaine (voir api/scores.js,
// api/_lib/scoresWeekly.js). L'XP local (tous modes confondus) n'est pas
// vérifiable : le laisser compter revenait à classer qui envoyait le plus
// grand nombre, plafonné à un million. Le principe affiché pour les défis —
// « le serveur ne fait jamais confiance à un score, seulement aux actions » —
// vaut désormais aussi pour la ligue.
//
// Ligue hebdomadaire "légère" : pas de table de cohortes, pas de tâche
// planifiée, pas d'échelle de paliers (Bronze/Argent/...) persistée d'une
// semaine à l'autre — choix acté avec l'utilisateur lors du cadrage, pour
// rester livrable sans infrastructure de job planifié. Pour une semaine ISO
// donnée, le groupe d'un joueur est calculé À LA VOLÉE par hash déterministe :
//
//   group_id = abs(hashtext(player_id || ':' || iso_week)) % LEAGUE_GROUPS
//
// identique pour tout le monde tout au long de la semaine, sans jamais
// écrire nulle part quel joueur appartient à quel groupe (même esprit que le
// tirage déterministe du Défi du jour, voir js/dailyEngine.js). Limite
// connue et acceptée pour ce premier jet : avec peu de joueurs actifs,
// certains groupes seront petits ou vides en début de vie du produit (voir
// api/_lib/schema.sql).

const { ensureSchema, query } = require('./_lib/db');
const { liveStreak, upsertPlayer, findPlayerByDeviceId, setPlayerCountry, setPlayerLevel, setPlayerStreak, isValidDeviceId } = require('./_lib/players');
const { profileOf } = require('./_lib/publicProfile');
const Ranks = require('./_lib/ranks');
const TeamBadge = require('../js/teamBadge.js');
const { getIsoWeekString } = require('../js/storage.js');
const { handlePreflight, readJsonBody, sendError } = require('./_lib/http');
const TeamProfile = require('../js/teamProfile.js');

const LEAGUE_GROUPS = 300;
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 50;
const MIN_RANKED_PLAYERS = 5;
const SCOPES = ['group', 'country', 'world'];
const ISO_WEEK_RE = /^\d{4}-W\d{2}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// L'équipe à montrer sur la fiche d'un joueur : celle qu'il dirige, sinon celle qu'il a rejointe — seulement si elle est « visible dans la
// recherche » (listed) : une équipe privée ne se retrouve que par son identifiant, que la fiche ne doit pas divulguer.
async function publicTeamOf(playerId) {
    const { rows } = await query(
        `select c.code, c.name, c.badge, (c.teacher_id = $1) as leader
           from class_teams c
          where c.listed and (c.teacher_id = $1 or exists (select 1 from team_members m where m.code = c.code and m.player_id = $1))
          order by (c.teacher_id = $1) desc, c.points_total desc limit 1`,
        [playerId]
    );
    const r = rows[0];
    return r ? { code: r.code, name: r.name, badge: TeamBadge.normalize(r.badge), leader: r.leader === true } : null;
}

// Série de jours d'un joueur, tirée de ses défis joués (jours UTC consécutifs, jusqu'à aujourd'hui ou hier) : un plancher vérifiable,
// utile tant que son appareil n'a pas déclaré sa série (le chiffre déclaré, plus complet, l'emporte quand il est plus grand).
async function challengeStreak(playerId, now = Date.now()) {
    const { rows } = await query(
        `select d::text as d from (
            select challenge_date as d from daily_scores where player_id = $1
            union select challenge_date from geo_daily_scores where player_id = $1
         ) u order by d desc limit 400`, [playerId]
    );
    const day = (s) => Math.floor(Date.parse(s + 'T00:00:00Z') / 86400000);
    const today = Math.floor(now / 86400000);
    let n = 0;
    let expect = null;
    for (const r of rows) {
        const dn = day(r.d);
        if (expect === null) { if (today - dn > 1 || today - dn < -1) break; expect = dn; }
        if (dn !== expect) break;
        n += 1; expect = dn - 1;
    }
    return n;
}

// Records d'un joueur (meilleures positions, présences dans le top, défis) : un échec partiel ne bloque pas la fiche.
async function publicRecords(playerId) {
    let records = { world: null, national: null, topsWorld: { 3: 0, 10: 0, 50: 0 }, topsNational: { 3: 0, 10: 0, 50: 0 } };
    try {
        await Ranks.ensureWeeksComputed();
        records = await Ranks.bestRecords(playerId);
    } catch (err) {
        console.error('[api/league] records', err);
    }
    let challenges = null;
    try {
        challenges = await Ranks.challengeRecords(playerId);
    } catch (err) {
        console.error('[api/league] challenge records', err);
    }
    return Object.assign({}, records, { challenges });
}

// Fragment SQL réutilisé pour le calcul du groupe : "w" doit être l'alias de
// la ligne weekly_xp courante dans la requête où ce fragment est inséré.
const GROUP_MATCH_SQL =
    'abs(hashtext(w.player_id::text || \':\' || $1)) % $2 = abs(hashtext($3::uuid::text || \':\' || $1)) % $2';

// Périmètre du classement demandé. Le pays du demandeur ($7) n'est passé que pour scope=country.
// Postgres refuse un paramètre transmis mais jamais utilisé : les périmètres pays et monde
// réfèrent donc $2 et $3 dans une condition toujours vraie (même astuce que `$4::int > 0` plus bas).
const BOUND_SQL = '$2::int > 0 and $3::uuid is not null';
function poolFilter(scope) {
    if (scope === 'country') return `p.country = $7 and ${BOUND_SQL}`;
    if (scope === 'world') return BOUND_SQL;
    return GROUP_MATCH_SQL;
}

const { isoWeekBounds, verifiedXpCte } = Ranks;
// Table virtuelle `w` (player_id, xp) : XP vérifié de la semaine ISO $1 ; $5 et $6 sont le lundi et le dimanche.
const VERIFIED_XP_CTE = verifiedXpCte('$1', '$5', '$6');

function resolveIsoWeek(raw) {
    return typeof raw === 'string' && ISO_WEEK_RE.test(raw) ? raw : getIsoWeekString(new Date());
}

module.exports = async (req, res) => {
    if (handlePreflight(req, res)) return;

    try {
        await ensureSchema();

        if (req.method === 'POST') {
            const body = await readJsonBody(req);
            const { deviceId, pseudo } = body || {};
            const isoWeek = resolveIsoWeek(body && body.isoWeek);
            if (!isValidDeviceId(deviceId)) {
                return sendError(res, 400, 'deviceId invalide.');
            }
            // Pays : liste fermée (ISO) ; absent = inchangé, '' ou null = retiré.
            let country;
            if (body && body.country !== undefined) {
                country = TeamProfile.sanitizeCountry(body.country);
                if (country === null) {
                    return sendError(res, 400, 'Pays invalide.');
                }
            }
            // Enregistre seulement le joueur (pseudo, pays) : l'XP déclaré est ignoré,
            // les anciens clients qui l'envoient encore reçoivent donc une réponse valide.
            await upsertPlayer(deviceId, pseudo);
            if (country !== undefined) {
                await setPlayerCountry(deviceId, country);
            }
            // Série de jours d'affilée (fiche du joueur) : déclarée, encadrée par le serveur.
            if (body && body.streak !== undefined) {
                await setPlayerStreak(deviceId, { streak: body.streak, date: body.streakDate, grace: body.streakGrace });
            }
            // Niveau affiché à côté du nom (même champ que pour les amis). Absent = inchangé.
            if (body && body.level !== undefined) {
                const level = TeamProfile.sanitizeLevel(body.level);
                if (level !== null) {
                    await setPlayerLevel(deviceId, level);
                }
            }
            return res.status(200).json({ isoWeek, xp: null, verified: true });
        }

        if (req.method === 'GET') {
            const q = req.query || {};
            // Fiche publique : les records du joueur `profile` (les mêmes que sa fiche personnelle, voir api/_lib/account.js).
            if (q.profile !== undefined) {
                if (typeof q.profile !== 'string' || !UUID_RE.test(q.profile)) return sendError(res, 400, 'Joueur invalide.');
                if (!isValidDeviceId(typeof q.deviceId === 'string' ? q.deviceId : '')) return sendError(res, 400, 'deviceId invalide.');
                let team = null;
                try { team = await publicTeamOf(q.profile); } catch (err) { console.error('[api/league] team', err); }
                let streak = 0;
                try {
                    const declared = (await query('select streak, streak_date::text as streak_date, streak_grace from players where id = $1', [q.profile])).rows[0];
                    streak = Math.max(declared ? liveStreak(declared.streak, declared.streak_date, Date.now(), declared.streak_grace) : 0, await challengeStreak(q.profile));
                } catch (err) { console.error('[api/league] streak', err); }
                return res.status(200).json({ records: await publicRecords(q.profile), team, streak });
            }
            const isoWeek = resolveIsoWeek(q.isoWeek);
            const scope = SCOPES.includes(q.scope) ? q.scope : 'group';
            const limit = Math.max(1, Math.min(MAX_LIMIT, parseInt(q.limit, 10) || DEFAULT_LIMIT));
            const deviceId = typeof q.deviceId === 'string' ? q.deviceId : '';

            if (!isValidDeviceId(deviceId)) {
                return sendError(res, 400, 'deviceId invalide.');
            }

            const me = await findPlayerByDeviceId(deviceId);
            const empty = { isoWeek, scope, country: me ? me.country : '', groupSize: 0, minRanked: MIN_RANKED_PLAYERS, ranked: false, entries: [], me: null };
            if (!me) {
                return res.status(200).json(empty);
            }
            // Classement national sans pays déclaré : rien à classer, le client demande le pays.
            if (scope === 'country' && !me.country) {
                return res.status(200).json(empty);
            }

            const [monday, sunday] = isoWeekBounds(isoWeek);
            const params = [isoWeek, LEAGUE_GROUPS, me.id, limit, monday, sunday];
            if (scope === 'country') params.push(me.country);
            const filter = poolFilter(scope);
            const pool = 'from w join players p on p.id = w.player_id';

            // rank() over (...) : fonction fenêtre standard (comme dans
            // api/leaderboard.js), nécessaire pour classer les lignes du périmètre.
            const { rows } = await query(
                `${VERIFIED_XP_CTE}
                 select p.id as pid, p.pseudo, p.level, p.tags, p.country, p.streak, p.streak_date::text as streak_date,
                        p.friend_code, p.friend_requests, w.xp, rank() over (order by w.xp desc) as rank,
                        (p.id = $3::uuid) as is_me,
                        exists (
                            select 1 from friendships f
                             where f.status = 'accepted'
                               and ((f.requester_id = $3::uuid and f.addressee_id = p.id)
                                 or (f.requester_id = p.id and f.addressee_id = $3::uuid))
                        ) as is_friend
                 ${pool}
                 where ${filter}
                 order by w.xp desc
                 limit $4`,
                params
            );
            // Fiche du joueur (voir js/playerProfile.js et api/_lib/publicProfile.js) : qualificatifs, pays, série, et identifiant d'ami
            // pour « Demander en ami » (donné seulement si le joueur accepte les demandes). `isMe` : la ligne du demandeur.
            const entries = rows.map((r) => ({
                rank: Number(r.rank), pseudo: r.pseudo, xp: r.xp, ...profileOf(r),
            }));

            const mineResult = await query(
                `${VERIFIED_XP_CTE}
                 select mine.xp,
                        (select count(*)::int + 1 ${pool} where ${filter} and w.xp > mine.xp) as rank
                 from w mine
                 where mine.player_id = $3 and $4::int > 0`,
                params
            );
            const meEntry = mineResult.rows[0]
                ? {
                    rank: mineResult.rows[0].rank, pseudo: me.pseudo, xp: mineResult.rows[0].xp,
                    ...profileOf({ pid: me.id, level: me.level, tags: me.tags, country: me.country, streak: me.streak, streak_date: me.streak_date, streak_grace: me.streak_grace, is_me: true }),
                }
                : null;

            const groupSizeResult = await query(
                `${VERIFIED_XP_CTE}
                 select count(*)::int as total ${pool} where ${filter} and $4::int > 0`,
                params
            );
            const groupSize = groupSizeResult.rows[0].total;
            const ranked = scope === 'group' || groupSize >= MIN_RANKED_PLAYERS;

            // Sous le seuil : l'XP du demandeur reste visible, mais ni rang ni classement.
            const meOut = meEntry && (ranked ? meEntry : { ...meEntry, rank: null });
            return res.status(200).json({
                isoWeek,
                scope,
                country: me.country,
                groupSize,
                minRanked: MIN_RANKED_PLAYERS,
                ranked,
                entries: ranked ? entries : [],
                me: meOut,
            });
        }

        return sendError(res, 405, 'Méthode non autorisée.');
    } catch (err) {
        console.error('[api/league]', err);
        return sendError(res, err.statusCode || 500, err.message || 'Erreur serveur.');
    }
};
