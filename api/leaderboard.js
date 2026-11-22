// GET /api/leaderboard?scope=daily|allTime&lang=&date=&deviceId=&limit=          — classement du Quiz historique du jour (kind=geo : Quiz géographique).
// GET /api/leaderboard?period=weekly&scope=weekly|allTime&lang=&isoWeek=&...      — classement du Défi hebdomadaire (kind=mix : Défi mixte).
// (Ancienne adresse du second : GET /api/weeklyLeaderboard, redirigée ici par vercel.json pour les apps déjà installées.)
//
// Une seule fonction serverless pour les deux : le dossier api/ est limité à 12 fonctions (offre gratuite de Vercel). Le code de
// chaque période est dans api/_lib/leaderboardDaily.js et api/_lib/leaderboardWeekly.js (voir api/_lib/period.js).

const { byPeriod } = require('./_lib/period');

module.exports = byPeriod(() => require('./_lib/leaderboardDaily'), () => require('./_lib/leaderboardWeekly'));
