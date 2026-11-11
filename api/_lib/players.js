// =========================================================================
// === HISTORIAXE API — IDENTITÉ JOUEUR (device_id + pseudo) ===
// =========================================================================
// Authentification légère volontairement minimale (voir README) : chaque
// appareil génère un identifiant unique côté client (crypto.randomUUID(),
// stocké dans localStorage) au premier lancement — pas de compte, pas de
// mot de passe. Le pseudo est libre et modifiable ; il ne sert qu'à
// l'affichage du classement, jamais à l'authentification.

const crypto = require('crypto');
const { query } = require('./db');
const { acceptableLevel, LEVEL_DAILY_CAP_FROM } = require('./levelRules');

function sanitizePseudo(raw) {
    if (typeof raw !== 'string') return null;
    const cleaned = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
    return cleaned.slice(0, 20) || null;
}

function isValidDeviceId(id) {
    return typeof id === 'string' && id.length >= 8 && id.length <= 100 && /^[a-zA-Z0-9_-]+$/.test(id);
}

// Crée le joueur s'il n'existe pas encore (device_id inconnu), ou met à jour
// son pseudo/dernière connexion sinon. `pseudo` peut être omis (null) : dans
// ce cas le pseudo existant est conservé (utile pour les appels de sync qui
// ne connaissent pas forcément le dernier pseudo choisi par le joueur).
async function upsertPlayer(deviceId, pseudo) {
    const id = crypto.randomUUID();
    const cleanPseudo = sanitizePseudo(pseudo);
    const { rows } = await query(
        `insert into players (id, device_id, pseudo, created_at, last_seen_at)
         values ($1, $2, coalesce($3, 'Anonyme'), now(), now())
         on conflict (device_id) do update
           set pseudo = coalesce($3, players.pseudo),
               last_seen_at = now()
         returning id, pseudo`,
        [id, deviceId, cleanPseudo]
    );
    return rows[0];
}

async function findPlayerByDeviceId(deviceId) {
    const { rows } = await query('select id, pseudo, country, level, tags from players where device_id = $1', [deviceId]);
    return rows[0] || null;
}

// Pays déclaré (classement national). '' retire le pays ; la validation (liste fermée) est faite par l'appelant.
async function setPlayerCountry(deviceId, country) {
    await query('update players set country = $2 where device_id = $1', [deviceId, country]);
}

// Niveau affiché (rond à côté du nom dans la ligue, les amis et les classements) : déclaré par l'appareil, donc
// encadré par le serveur. Règles :
//  - il ne baisse jamais (un appareil aux données locales plus anciennes ne peut pas faire reculer le joueur) ;
//  - jusqu'au niveau 10 : pas de limite de progression ;
//  - à partir du niveau 10 : un seul niveau gagné par période de 24 heures.
// Un niveau déclaré trop haut n'est pas refusé : il est ramené à la valeur autorisée, et le client le renverra.
// Applique le niveau déclaré à un joueur (par son identifiant) ; renvoie le niveau retenu.
async function applyPlayerLevelById(playerId, declared, now = Date.now()) {
    const { rows } = await query('select level, level_updated_at from players where id = $1', [playerId]);
    if (!rows[0]) return null;
    const accepted = acceptableLevel(rows[0].level, declared, rows[0].level_updated_at, now);
    if (accepted > rows[0].level) {
        await query('update players set level = $2, level_updated_at = now() where id = $1', [playerId, accepted]);
    }
    return accepted;
}

async function setPlayerLevel(deviceId, declared, now = Date.now()) {
    const { rows } = await query('select id from players where device_id = $1', [deviceId]);
    if (!rows[0]) return null;
    return applyPlayerLevelById(rows[0].id, declared, now);
}

module.exports = {
    upsertPlayer, findPlayerByDeviceId, setPlayerCountry, setPlayerLevel, applyPlayerLevelById, acceptableLevel,
    sanitizePseudo, isValidDeviceId, LEVEL_DAILY_CAP_FROM,
};
