// =========================================================================
// === HISTORIAXE API — FICHE PUBLIQUE D'UN JOUEUR (champs communs à tous les classements) ===
// =========================================================================
// Chaque ligne d'un classement (ligue, national, mondial, défis) porte de quoi ouvrir la fiche du joueur sans nouvel appel :
// niveau, qualificatifs, pays, série de jours, identifiant d'ami (seulement s'il accepte les demandes), ami du demandeur ou non,
// et `isMe` (c'est le demandeur). `pid` est l'identifiant interne du joueur : il sert à demander ses records (GET /api/league?profile=),
// il ne donne aucun pouvoir — l'authentification passe par le device_id, qui n'est jamais renvoyé.

const { liveStreak } = require('./players');

// Fragment SQL à ajouter au `select` d'une requête où `alias` désigne la table players. `devParam` : le paramètre ($n) qui
// porte le device_id du demandeur (peut être nul : isMe et isFriend sont alors faux).
function profileSelect(alias, devParam) {
    const d = `${devParam}::text`;
    return `${alias}.id as pid, ${alias}.level, ${alias}.tags, ${alias}.country, ${alias}.streak, ${alias}.streak_date::text as streak_date, ${alias}.streak_grace,
            ${alias}.friend_code, ${alias}.friend_requests,
            (${alias}.device_id = ${d}) as is_me,
            exists (
                select 1 from friendships f join players me on me.device_id = ${d}
                 where f.status = 'accepted'
                   and ((f.requester_id = me.id and f.addressee_id = ${alias}.id)
                     or (f.requester_id = ${alias}.id and f.addressee_id = me.id))
            ) as is_friend`;
}

// Les champs de fiche d'une ligne issue de profileSelect.
function profileOf(row, now) {
    return {
        pid: row.pid,
        level: row.level,
        tags: row.tags || [],
        country: row.country || '',
        streak: liveStreak(row.streak, row.streak_date, now, row.streak_grace),
        friendCode: row.friend_requests && row.friend_code ? row.friend_code : null,
        isFriend: row.is_friend === true,
        isMe: row.is_me === true,
    };
}

module.exports = { profileSelect, profileOf };
