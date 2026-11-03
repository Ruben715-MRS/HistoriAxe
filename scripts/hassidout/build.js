// Génère js/hassidoutData.js à partir de scripts/hassidout/personnes-brouillon.tsv.
// Usage : node scripts/hassidout/build.js
// Règles : un lien « maître » vient de la colonne maîtres ; un lien « succession » vient de la colonne succession (prédécesseur ou père).
// Un lien est pointillé (doute) si le statut de la personne contient « à vérifier », « à confirmer » ou « contradiction ».
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..', '..');
const src = path.join(root, 'scripts', 'hassidout', 'personnes-brouillon.tsv');
const out = path.join(root, 'js', 'hassidoutData.js');

// Un nom de courant par groupe affiché (les valeurs brutes du TSV sont trop irrégulières pour l'affichage).
const COURANT = {
  'Baal Shem Tov': 'Premier cercle du Baal Shem Tov', 'fondateur': 'Premier cercle du Baal Shem Tov',
  'Mezeritch': 'Mezeritch (le Maggid)', 'Habad': 'Habad', 'Breslov': 'Breslev', 'Breslev': 'Breslev',
  'Ger': 'Ger', 'Kotzk': 'Kotzk', 'Pshischa': 'Pshischa', 'Ruzhin': 'Ruzhin', 'Sanz': 'Sanz', 'Sighet': 'Sighet',
  'Spinka': 'Spinka', 'Vizhnitz': 'Vizhnitz', 'Belz': 'Belz', 'Satmar': 'Satmar', 'Karlin': 'Karlin', 'Lublin': 'Lublin (le Voyant)'
};

const lines = fs.readFileSync(src, 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
const people = lines.map(l => {
  const f = l.split('\t');
  if (f.length !== 11) throw new Error('colonnes : ' + f[0] + ' (' + f.length + ')');
  const cour = COURANT[f[3]];
  if (!cour) throw new Error('courant inconnu : ' + f[3] + ' (' + f[0] + ')');
  return {
    id: f[0], fr: f[1], he: f[2], courant: cour,
    naissance: f[4], deces: f[5],
    maitres: f[6].split(';').map(x => x.trim()).filter(Boolean),
    succession: f[7].trim() || null,
    statut: f[8], conjoint: f[9], sources: f[10],
    doute: /à vérifier|à confirmer|contradiction/.test(f[8] + ' ' + f[10])
  };
});
const ids = new Set(people.map(p => p.id));
if (ids.size !== people.length) throw new Error('identifiants en double');
const edges = [];
people.forEach(p => {
  p.maitres.forEach(m => { if (!ids.has(m)) throw new Error(p.id + ' : maître inconnu ' + m); edges.push({ from: m, to: p.id, kind: 'maitre', doubt: p.doute }); });
  if (p.succession) { if (!ids.has(p.succession)) throw new Error(p.id + ' : succession inconnue ' + p.succession); edges.push({ from: p.succession, to: p.id, kind: 'succession', doubt: p.doute }); }
});
// Le graphe doit être sans cycle (un prédécesseur ne peut pas être son propre ancêtre).
const parents = {}; people.forEach(p => { parents[p.id] = p.maitres.concat(p.succession ? [p.succession] : []); });
const state = {};
function visit(id) { if (state[id] === 1) throw new Error('cycle autour de ' + id); if (state[id] === 2) return; state[id] = 1; parents[id].forEach(visit); state[id] = 2; }
people.forEach(p => visit(p.id));

const body = `// GÉNÉRÉ par scripts/hassidout/build.js à partir de scripts/hassidout/personnes-brouillon.tsv. Ne pas éditer à la main.
// Données de la hassidout (fondateurs, Habad, Breslev, Gur, Satmar, etc.) : personnes, maîtres, successions, conjoints, statut et sources.
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.HassidoutData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';
    return ${JSON.stringify({ PEOPLE: people, EDGES: edges }, null, 1)};
}));
`;
fs.writeFileSync(out, body, 'utf8');
console.log('personnes', people.length, 'liens', edges.length, 'doutes', people.filter(p => p.doute).length);
