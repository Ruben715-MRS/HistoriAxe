// =========================================================================
// === HISTORIAXE API — QUIZ GÉOGRAPHIQUE DU JOUR (score déclaré, borné) ===
// =========================================================================
// Contrairement au Quiz historique du jour (le serveur rejoue la partie, voir api/scores.js), le serveur
// ne sait pas rejouer le Quiz géographique : neuf formes de question, cartes, saisie libre. Le score est donc
// DÉCLARÉ par le client ; le serveur en vérifie seulement la plausibilité et n'en garde qu'un par joueur et par jour.
// Le classement l'affiche comme « non vérifié ».

// Une question vaut au plus 100 points + 5 × 10 de série + 20 par indice resté caché (« Qui suis-je ? », 7 indices au plus).
// + au plus 100 points de bonus de vitesse (le défi du jour est chronométré, 20 s par question). Voir js/geoQuizSessionCore.js.
const MAX_POINTS_PER_QUESTION = 100 + 5 * 10 + 7 * 20 + 100;
const MAX_QUESTIONS = 10; // DAILY_PREFS.length
const MAX_WEEKLY_QUESTIONS = 30; // le Défi hebdomadaire : 15 questions d'histoire, 15 de géographie (js/geoWeeklyMixCore.js)

// Renvoie { score, correct, total } nettoyés, ou null si le corps n'est pas plausible.
// `maxQuestions` : 10 pour le Quiz géographique du jour (défaut), 30 pour le Défi hebdomadaire.
function sanitizeGeoDaily(body, maxQuestions) {
    if (!body || typeof body !== 'object') return null;
    const { score, correct, total } = body;
    if (![score, correct, total].every((n) => Number.isInteger(n))) return null;
    if (total < 1 || total > (maxQuestions || MAX_QUESTIONS)) return null;
    if (correct < 0 || correct > total) return null;
    if (score < 0 || score > total * MAX_POINTS_PER_QUESTION) return null;
    // Sans aucune bonne réponse, aucun point ; une bonne réponse vaut au moins 100 points.
    if (correct === 0 && score !== 0) return null;
    if (score < correct * 100) return null;
    return { score, correct, total };
}

module.exports = { sanitizeGeoDaily, MAX_POINTS_PER_QUESTION, MAX_QUESTIONS, MAX_WEEKLY_QUESTIONS };
