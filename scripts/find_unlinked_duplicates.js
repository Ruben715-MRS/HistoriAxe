// Repère les événements qui semblent être le même fait mais ne sont PAS
// reliés par js/linkedEvents.js (même année + même lien Wikipédia).
//   node scripts/find_unlinked_duplicates.js [--min=0.75] [--json]
// Deux événements de thèmes différents, de même date, dont les titres sont
// proches (similarité de mots) ou dont les descriptions se recoupent, mais
// dont l'URL Wikipédia diffère : candidats à un alignement des URL.
// Lecture seule : ne modifie aucun fichier.

const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/linkedEvents.js');

const args = process.argv.slice(2);
const min = parseFloat((args.find(a => a.startsWith('--min=')) || '--min=0.75').slice(6));
const asJson = args.includes('--json');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'fr.json'), 'utf8'));

const entries = [];
(function walk(n, theme) {
    if (Array.isArray(n)) return n.forEach(x => walk(x, theme));
    if (!n || typeof n !== 'object') return;
    if (n.events) theme = n;
    if (typeof n.date === 'number' && n.titre) { entries.push({ event: n, theme: theme || { id: '?' } }); return; }
    Object.values(n).forEach(x => walk(x, theme));
})(data.categories, null);

const STOP = new Set('de du des la le les l d un une et en au aux par pour sur dans a à the of'.split(' '));
const words = s => new Set(String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length > 2 && !STOP.has(w)));
function jaccard(a, b) {
    if (!a.size || !b.size) return 0;
    let i = 0; a.forEach(w => { if (b.has(w)) i++; });
    return i / (a.size + b.size - i);
}

const byDate = new Map();
entries.forEach(e => {
    e.tw = words(e.event.titre);
    e.dw = words(e.event.description);
    if (!byDate.has(e.event.date)) byDate.set(e.event.date, []);
    byDate.get(e.event.date).push(e);
});

const out = [];
byDate.forEach(group => {
    for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
        const a = group[i], b = group[j];
        if (a.theme.id === b.theme.id) continue;
        const ka = L.factKey(a.event), kb = L.factKey(b.event);
        if (ka && ka === kb) continue; // déjà reliés
        const t = jaccard(a.tw, b.tw), d = jaccard(a.dw, b.dw);
        const score = Math.max(t, d * 0.9);
        if (score >= min) out.push({ score, date: a.event.date, a, b });
    }
});
out.sort((x, y) => y.score - x.score || x.date - y.date);

const row = o => ({
    score: +o.score.toFixed(2), date: o.date,
    a: { theme: o.a.theme.id, id: o.a.event.id, titre: o.a.event.titre, wikipedia: o.a.event.wikipedia || null },
    b: { theme: o.b.theme.id, id: o.b.event.id, titre: o.b.event.titre, wikipedia: o.b.event.wikipedia || null }
});
if (asJson) console.log(JSON.stringify(out.map(row), null, 2));
else {
    out.forEach(o => {
        const r = row(o);
        console.log(`${r.score}  ${r.date}\n  ${r.a.theme}:${r.a.id}  ${r.a.titre}\n    ${r.a.wikipedia}\n  ${r.b.theme}:${r.b.id}  ${r.b.titre}\n    ${r.b.wikipedia}\n`);
    });
    console.log(`${out.length} paire(s) candidate(s) (seuil ${min}).`);
}
