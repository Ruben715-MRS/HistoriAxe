// Vercel (offre gratuite) plafonne le dossier api/ à 12 fonctions serverless : chaque fichier .js directement dans api/ en est une
// (les sous-dossiers _lib/ n'en sont pas). Une 13e fait ÉCHOUER LE DÉPLOIEMENT du backend : l'app reçoit alors des erreurs réseau
// (« sans connexion »), sans que rien ne casse localement. Un nouvel endpoint se range dans api/_lib/ et passe par une fonction
// existante (voir api/friends.js pour les propositions de la communauté).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('api/ compte 12 fonctions serverless au plus', () => {
    const dir = path.join(__dirname, '..', 'api');
    const fns = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && /\.(js|mjs|cjs|ts)$/.test(e.name)).map((e) => e.name);
    assert.ok(fns.length <= 12, `${fns.length} fonctions dans api/ (${fns.join(', ')}) : maximum 12 sur l'offre gratuite de Vercel`);
});
