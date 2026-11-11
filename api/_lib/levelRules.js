// =========================================================================
// === RÈGLES DU NIVEAU DÉCLARÉ (pur : sans base, testé dans tests/levelRules.test.js) ===
// =========================================================================
// Le niveau est calculé par l'appareil à partir de son XP local : le serveur ne peut pas le vérifier.
// Il l'encadre donc :
//  - il ne baisse jamais ;
//  - jusqu'au niveau 10 : pas de limite de progression ;
//  - à partir du niveau 10 : un seul niveau gagné par période de 24 heures.
// Un niveau déclaré trop haut n'est pas refusé : il est ramené à la valeur autorisée.

const LEVEL_DAILY_CAP_FROM = 10;
const DAY_MS = 24 * 3600 * 1000;

function acceptableLevel(current, declared, lastChangedAt, now = Date.now()) {
    if (declared <= current) return current;
    if (current < LEVEL_DAILY_CAP_FROM) return Math.min(declared, LEVEL_DAILY_CAP_FROM);
    const last = lastChangedAt ? new Date(lastChangedAt).getTime() : 0;
    if (now - last < DAY_MS) return current;
    return Math.min(declared, current + 1);
}

module.exports = { LEVEL_DAILY_CAP_FROM, DAY_MS, acceptableLevel };
