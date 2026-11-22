// POST /api/scores                   — score du Quiz historique du jour (ou, avec `kind: 'geo'`, du Quiz géographique du jour).
// POST /api/scores?period=weekly     — score du Défi hebdomadaire (ou, avec `kind: 'mix'`, du Défi mixte).
// (Ancienne adresse du second : POST /api/weeklyScores, redirigée ici par vercel.json pour les apps déjà installées.)
//
// Une seule fonction serverless pour les deux : le dossier api/ est limité à 12 fonctions (offre gratuite de Vercel). Le code de
// chaque période est dans api/_lib/scoresDaily.js et api/_lib/scoresWeekly.js (voir api/_lib/period.js).

const { byPeriod } = require('./_lib/period');

module.exports = byPeriod(() => require('./_lib/scoresDaily'), () => require('./_lib/scoresWeekly'));
