// L'endpoint du joueur : regroupe trois anciennes fonctions, car le dossier api/ est limité à 12 fonctions (offre gratuite de Vercel).
//
//   /api/account              le compte (liaison, suppression, fiche, qualificatifs, historique des parties) — api/_lib/account.js
//   /api/account?r=register   création du joueur de cet appareil                                            — api/_lib/register.js
//   /api/account?r=sync       sauvegarde et lien entre appareils (progression)                              — api/_lib/sync.js
//
// L'adresse /api/account est restée celle du compte : elle porte des requêtes DELETE et PUT avec jeton, qu'on ne redirige pas. Les
// anciennes adresses /api/register et /api/sync, encore appelées par les apps déjà installées, sont redirigées par vercel.json.

const { byRoute } = require('./_lib/route');

module.exports = byRoute({
    account: () => require('./_lib/account'),
    register: () => require('./_lib/register'),
    sync: () => require('./_lib/sync'),
}, 'account');
