// Commande de build sur Cloudflare Pages (après `npm run build`) : ajoute à www/ ce que Vercel servait aussi depuis la racine.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
fs.copyFileSync(path.join(root, 'admin-propositions.html'), path.join(root, 'www', 'admin-propositions.html'));
console.log('✓ admin-propositions.html ajouté à www/');
