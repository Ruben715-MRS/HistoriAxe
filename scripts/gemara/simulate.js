#!/usr/bin/env node
// Contrôle du jeu « Mots de la Guémara » : joue chaque question possible de chaque carte (plusieurs tirages) et vérifie qu'il n'y a qu'une bonne réponse,
// aucune proposition en double, et aucune mauvaise réponse qui recoupe la bonne (même traduction, ou une traduction qui en contient une autre).
// À lancer après avoir ajouté des mots : `node scripts/gemara/simulate.js [tirages par question, 10 par défaut]`. Sortie 1 s'il y a un problème.
// Les tables sont précalculées (la liste des cartes se trie une fois, pas à chaque question) : une demi-minute pour une douzaine de milliers de questions.
const path = require('node:path');
const G = require(path.join(__dirname, '..', '..', 'js', 'gemaraGameCore.js'));

const all = G.cards('all');
const byLabel = {}, byHebrew = {};
all.forEach(c => {
    if (c.kind === 's') return;
    const l = c.kind + '|' + G.labelOf(c), h = c.kind + '|' + G.hebrewOf(c);
    (byLabel[l] = byLabel[l] || []).push(c);
    (byHebrew[h] = byHebrew[h] || []).push(c);
});

const reps = Number(process.argv[2]) || 10;
let questions = 0, problems = 0;
const report = (what, c, type, extra) => { problems++; console.log(what, c.id, type, extra || ''); };

for (const c of all) {
    for (const type of G.typesFor(c)) {
        for (let rep = 0; rep < reps; rep++) {
            const q = G.createGame({ cardIds: [c.id], types: { [c.id]: type } }).questions[0];
            questions++;
            const labels = q.options.map(o => o.label);
            if (new Set(labels).size !== labels.length) report('proposition en double :', c, type);
            const expected = type === 'ar-fr' || type === 'sigle-fr' || type === 'sage-name' ? G.labelOf(c)
                : type === 'sage-era' ? c.ref.grp : G.hebrewOf(c);
            if (q.options[q.answer].label !== expected) report('mauvaise bonne réponse :', c, type);
            if (c.kind === 's') continue;
            q.options.forEach((o, i) => {
                if (i === q.answer) return;
                const table = type.startsWith('fr') ? byHebrew : byLabel;
                const cards = table[c.kind + '|' + o.label] || [];
                if (!cards.length) report('proposition sans carte :', c, type, o.label);
                else if (cards.some(x => G.overlaps(c, x))) report('proposition qui recoupe la bonne :', c, type, o.label);
            });
        }
    }
}

// Chaque mot ou abréviation doit garder assez de fausses pistes (le test en exige vingt).
['words', 'abbr'].forEach(section => {
    const cards = G.cards(section);
    cards.forEach(c => {
        const free = cards.filter(x => x.id !== c.id && !G.overlaps(c, x)).length;
        if (free < 20) report('trop peu de fausses pistes :', c, section, String(free));
    });
});

console.log('cartes ' + all.length + ', questions simulées ' + questions + ', problèmes ' + problems);
process.exit(problems ? 1 : 0);
