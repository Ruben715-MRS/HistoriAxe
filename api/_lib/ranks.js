// =========================================================================
// === CLASSEMENTS PASSÉS : meilleures positions par semaine (phase 1) ===
// =========================================================================
// Même XP vérifié que la ligue (voir api/league.js) : les défis rejoués par le serveur, semaine par semaine.
// Une semaine terminée est calculée une seule fois et figée dans player_week_ranks : le classement national
// garde alors le pays qu'avait le joueur cette semaine-là. Les semaines sont calculées à la demande (pas de tâche
// planifiée) ; une requête en calcule au plus WEEKS_PER_CALL, le reste suit aux requêtes suivantes.
// Une semaine sans classement affiché (moins de MIN_RANKED_PLAYERS joueurs ayant marqué) ne compte pour personne.

const { query } = require('./db');
const { getIsoWeekString } = require('../../js/storage.js');

const MIN_RANKED_PLAYERS = 5;
const WEEKS_PER_CALL = 20;

// XP d'une partie de défi vérifiée : même barème que la fin de partie du
// client (js/app.js: endGame) SANS les éléments invérifiables côté serveur
// (multiplicateur de série, bonus « sans faute »). Les parties jugées
// suspectes (temps de réaction impossibles) ne comptent pas.
const CHALLENGE_XP_SQL = 'round(score * 0.5)::int + case when won then 50 else 0 end + 100';

// Table virtuelle `w` (player_id, xp) : XP vérifié d'une semaine ISO. Les paramètres sont passés en
// chaînes ('$1', '$5', '$6' dans la ligue) : semaine ISO, lundi et dimanche.
function verifiedXpCte(pWeek, pMonday, pSunday) {
    return `
    with w as (
        select player_id, sum(x)::int as xp from (
            select player_id, ${CHALLENGE_XP_SQL} as x
              from daily_scores
             where challenge_date between ${pMonday}::date and ${pSunday}::date and not suspicious
            union all
            select player_id, ${CHALLENGE_XP_SQL} as x
              from weekly_challenge_scores
             where challenge_week = ${pWeek} and not suspicious
        ) u group by player_id
    )`;
}

// Lundi et dimanche (YYYY-MM-DD) d'une semaine ISO « YYYY-Www ».
function isoWeekBounds(isoWeek) {
    const [y, w] = isoWeek.split('-W').map(Number);
    const jan4 = new Date(Date.UTC(y, 0, 4));
    const mondayOfWeek1 = new Date(jan4.getTime() - ((jan4.getUTCDay() + 6) % 7) * 86400000);
    const monday = new Date(mondayOfWeek1.getTime() + (w - 1) * 7 * 86400000);
    const sunday = new Date(monday.getTime() + 6 * 86400000);
    const f = (d) => d.toISOString().slice(0, 10);
    return [f(monday), f(sunday)];
}

function addDays(isoDate, n) {
    return new Date(Date.parse(isoDate + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
}

// Semaine ISO d'une date YYYY-MM-DD (midi UTC pour éviter tout décalage de fuseau).
function isoWeekOfDate(isoDate) {
    return getIsoWeekString(new Date(isoDate + 'T12:00:00Z'));
}

// Dernière semaine terminée : celle qui précède la semaine en cours.
function lastCompletedWeek(now) {
    const currentMonday = isoWeekBounds(getIsoWeekString(now))[0];
    return isoWeekOfDate(addDays(currentMonday, -1));
}

// Calcule et fige les positions d'une semaine (monde, puis par pays), et marque la semaine comme traitée.
async function computeWeek(isoWeek) {
    const [monday, sunday] = isoWeekBounds(isoWeek);
    const cte = verifiedXpCte('$1', '$2', '$3');
    await query(
        `${cte}
         insert into player_week_ranks (player_id, iso_week, scope, country, rank, xp)
         select player_id, $1, 'world', country, rank, xp from (
             select w.player_id, p.country, w.xp, rank() over (order by w.xp desc) as rank, count(*) over () as pool
               from w join players p on p.id = w.player_id
              where w.xp > 0
         ) r where pool >= $4
         on conflict do nothing`,
        [isoWeek, monday, sunday, MIN_RANKED_PLAYERS]
    );
    await query(
        `${cte}
         insert into player_week_ranks (player_id, iso_week, scope, country, rank, xp)
         select player_id, $1, 'country', country, rank, xp from (
             select w.player_id, p.country, w.xp,
                    rank() over (partition by p.country order by w.xp desc) as rank,
                    count(*) over (partition by p.country) as pool
               from w join players p on p.id = w.player_id
              where w.xp > 0 and p.country <> ''
         ) r where pool >= $4
         on conflict do nothing`,
        [isoWeek, monday, sunday, MIN_RANKED_PLAYERS]
    );
    await query('insert into ranked_weeks (iso_week) values ($1) on conflict do nothing', [isoWeek]);
}

// Calcule les semaines terminées qui manquent, de la première à la dernière (au plus WEEKS_PER_CALL par appel).
async function ensureWeeksComputed(now = new Date()) {
    const first = (await query('select min(challenge_date)::text as first from daily_scores')).rows[0];
    if (!first || !first.first) return 0;
    const last = lastCompletedWeek(now);
    const done = new Set((await query('select iso_week from ranked_weeks')).rows.map((r) => r.iso_week));
    let monday = isoWeekBounds(isoWeekOfDate(first.first))[0];
    let computed = 0;
    while (computed < WEEKS_PER_CALL) {
        const week = isoWeekOfDate(monday);
        if (week > last) break;
        if (!done.has(week)) {
            await computeWeek(week);
            computed += 1;
        }
        monday = addDays(monday, 7);
    }
    return computed;
}

// Paliers de présence : compteurs cumulés (un top 3 compte aussi dans le top 10 et le top 50).
// Top 3 / 10 / 50 et non Top 10 : avec beaucoup de joueurs, le top 10 ne serait accessible à presque personne.
const TOP_LEVELS = [3, 10, 50];

// Meilleure position d'un joueur (mondiale, et nationale dans le pays qu'il avait cette semaine-là),
// et nombre de semaines passées dans chaque palier.
async function bestRecords(playerId) {
    const { rows } = await query(
        `select scope, rank, xp, iso_week, country from player_week_ranks
          where player_id = $1 order by scope, rank asc, iso_week desc`,
        [playerId]
    );
    const best = {};
    for (const r of rows) {
        if (!best[r.scope]) best[r.scope] = { rank: Number(r.rank), xp: r.xp, week: r.iso_week, country: r.country };
    }
    const counts = (await query(
        `select scope,
                count(*) filter (where rank <= 3)::int  as t3,
                count(*) filter (where rank <= 10)::int as t10,
                count(*) filter (where rank <= 50)::int as t50
           from player_week_ranks where player_id = $1 group by scope`,
        [playerId]
    )).rows;
    const tops = (scope) => {
        const c = counts.find((r) => r.scope === scope) || {};
        return { 3: c.t3 || 0, 10: c.t10 || 0, 50: c.t50 || 0 };
    };
    const pick = (b) => (b ? { rank: b.rank, xp: b.xp, week: b.week, country: b.country || null } : null);
    return {
        world: pick(best.world), national: pick(best.country),
        topsWorld: tops('world'), topsNational: tops('country'),
    };
}

module.exports = { MIN_RANKED_PLAYERS, TOP_LEVELS, CHALLENGE_XP_SQL, verifiedXpCte, isoWeekBounds, ensureWeeksComputed, bestRecords, lastCompletedWeek };
