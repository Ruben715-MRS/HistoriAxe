// =========================================================================
// === QUALIFICATIFS (mots-clés d'équipe et qualificatifs personnels) ===
// =========================================================================
// Listes fermées, comme les pays du profil d'équipe : le joueur ou le chef d'équipe ne choisit que parmi
// ces identifiants (les libellés sont dans ui/<lang>.json, clés tags.team.<id> et tags.personal.<id>).
// Pur : ni DOM ni base. Utilisé par api/team.js, api/_lib/account.js et le client.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.PlayerTags = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Mots-clés d'une équipe (le chef en choisit au plus MAX_TEAM_KEYWORDS).
    var TEAM_KEYWORDS = [
        'revision', 'quiz', 'defis', 'frise', 'antiquite', 'moyen_age', 'temps_modernes', 'contemporain',
        'competitif', 'detendu', 'accueillant', 'entraide', 'studieux', 'scolaire', 'religion', 'international'
    ];
    var MAX_TEAM_KEYWORDS = 5;

    // Qualificatifs personnels (un joueur en choisit au plus MAX_PERSONAL_TAGS).
    var PERSONAL_TAGS = [
        'curieux', 'passionne', 'competiteur', 'regulier', 'studieux', 'perfectionniste',
        'archiviste', 'explorateur', 'bavard', 'discret', 'drole', 'mentor',
        'ponctuel', 'bienveillant', 'erudit', 'observateur'
    ];
    var MAX_PERSONAL_TAGS = 5;

    // Liste de qualificatifs : tableau d'identifiants connus, sans doublon, bornée. null si la forme ou un identifiant est invalide.
    function sanitizeTags(raw, catalog, max) {
        if (!Array.isArray(raw)) return null;
        var out = [];
        for (var i = 0; i < raw.length; i++) {
            var v = raw[i];
            if (typeof v !== 'string' || catalog.indexOf(v) < 0) return null;
            if (out.indexOf(v) < 0) out.push(v);
        }
        return out.length <= max ? out : null;
    }

    return {
        TEAM_KEYWORDS: TEAM_KEYWORDS, MAX_TEAM_KEYWORDS: MAX_TEAM_KEYWORDS,
        PERSONAL_TAGS: PERSONAL_TAGS, MAX_PERSONAL_TAGS: MAX_PERSONAL_TAGS,
        sanitizeTeamKeywords: function (raw) { return sanitizeTags(raw, TEAM_KEYWORDS, MAX_TEAM_KEYWORDS); },
        sanitizePersonalTags: function (raw) { return sanitizeTags(raw, PERSONAL_TAGS, MAX_PERSONAL_TAGS); }
    };
}));
