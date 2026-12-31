// Les redirections de vercel.json. Module à part : l'outil de build de Cloudflare Pages (wrangler 3) refuse
// `import … with { type: 'json' }`, que Node exige pour importer du JSON depuis un module ES.
module.exports = require('../vercel.json').rewrites;
