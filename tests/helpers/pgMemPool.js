// Un Postgres en mémoire (pg-mem) prêt pour les endpoints : rend la classe Pool à mettre à la place de celle de `pg`.
//
// Deux tournures de la fiche publique (api/_lib/publicProfile.js), valides et vérifiées sur un vrai Postgres, dépassent
// pg-mem. On les traduit ici, dans le montage des tests, plutôt que de plier le SQL de production à l'outil :
//  1. `une_date::text`          → « cannot cast type date to text » ;
//  2. le `exists (…)` de « ami du demandeur », qui se réfère à la requête extérieure → « column "p.id" does not exist ».
// Tout le reste de la requête est inchangé. Si ce SQL change dans l'API, la traduction ne s'applique plus et les tests
// échouent avec l'un de ces deux messages : c'est ici qu'il faut alors regarder.
const DATE_AS_TEXT = /\b((?:\w+\.)?\w+_date)::text\b/g;
const IS_FRIEND = new RegExp([
    'exists \\( select 1 from friendships f join players me on me\\.device_id = (\\$\\d+::text)',
    "where f\\.status = 'accepted'",
    'and \\(\\(f\\.requester_id = me\\.id and f\\.addressee_id = (\\w+)\\.id\\)',
    'or \\(f\\.requester_id = \\2\\.id and f\\.addressee_id = me\\.id\\)\\) \\)',
].join(' ').replace(/ /g, '\\s+'), 'g');

function toPgMemSql(sql) {
    return sql
        .replace(DATE_AS_TEXT, (_, column) => `pgmem_date_text(${column})`)
        .replace(IS_FRIEND, (_, device, player) => `${player}.id in (
            select case when f.requester_id = me.id then f.addressee_id else f.requester_id end
              from friendships f join players me on me.device_id = ${device}
             where f.status = 'accepted' and (f.requester_id = me.id or f.addressee_id = me.id))`);
}

function createMemPool(pgMem) {
    const db = pgMem.newDb();
    const { DataType } = pgMem;
    db.public.registerFunction({
        name: 'pgmem_date_text', args: [DataType.date], returns: DataType.text,
        implementation: (d) => new Date(d).toISOString().slice(0, 10),   // comme Postgres : AAAA-MM-JJ (null reste null)
    });
    const { Pool } = db.adapters.createPg();
    return class extends Pool {
        query(text, ...rest) {
            return super.query(typeof text === 'string' ? toPgMemSql(text) : text, ...rest);
        }
    };
}

module.exports = { createMemPool };
