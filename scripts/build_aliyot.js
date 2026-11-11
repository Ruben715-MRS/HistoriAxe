// Construit data/torah/aliyot.json : le premier verset de chacune des sept aliyot (et du maftir) de chaque paracha, pour le découpage par
// aliyah de l'écran Tanakh (js/app/tanakh.js). Usage :
//
//   npm run build:aliyot
//
// Source : les marqueurs d'aliyot de data/torah/torah.json (tikkun.io), lus par js/torahCore.js : une aliyah commence au premier verset de son
// bloc (voir aliyahLabels). On ne garde que les aliyot « standard » (1 à 7, puis 8 pour le maftir) ; les aliyot « doubles » des parachiot
// réunies ne servent pas ici. Les parachiot sont celles de data/torah/parashot.json, dans le même ordre. Le script vérifie que chacune a
// sept débuts (et un maftir quand il y en a un), croissants, que le premier est le début de la paracha, et que tous existent dans le texte. Le fichier produit est COMMITÉ.
//
// Format : { v: 1, parashot: [[[chapitre, verset] × 7, maftir ou null] × 54] }. Les débuts 1 à 7 sont les aliyot, le huitième est le maftir
// (null quand la paracha n'en a pas de distinct : Ékev, Nitsavim, Vézot Ha-Bérakha).

const fs = require('node:fs');
const path = require('node:path');
const TorahCore = require('../js/torahCore.js');

const DIR = path.resolve(__dirname, '..', 'data', 'torah');
const torah = JSON.parse(fs.readFileSync(path.join(DIR, 'torah.json'), 'utf8'));
const { parashot } = JSON.parse(fs.readFileSync(path.join(DIR, 'parashot.json'), 'utf8'));
const blocks = TorahCore.decode(torah);
const ranges = TorahCore.parashaRanges(blocks, parashot.map((p) => ({ book: p.book, c: p.c, v: p.v })));

const out = ranges.map((range, k) => {
    const label = `${parashot[k].fr} (${parashot[k].book}:${parashot[k].c}:${parashot[k].v})`;
    const starts = {};
    for (let b = range.start; b < range.end; b++) {
        const first = blocks[b].verses[0];
        if (!first) continue;
        for (const a of blocks[b].aliyot) {
            if (a.standard === undefined) continue;
            if (starts[a.standard]) throw new Error(`${label} : aliyah ${a.standard} en double`);
            starts[a.standard] = [first.chapter, first.verse];
        }
    }
    // Trois cas particuliers de la source : Ékev et Nitsavim n'ont pas de septième aliyah distincte, la source n'y marque que le maftir, qui
    // commence là où la septième commence (11:22 et 30:15) : on le garde comme septième aliyah, sans maftir à part. Vézot Ha-Bérakha n'a pas de maftir
    // distinct (la lecture de 34:1-12 est celle du septième ; le maftir y répète la fin de la Torah).
    if (!starts[7] && starts[8]) { starts[7] = starts[8]; starts[8] = null; }
    const list = [];
    for (let n = 1; n <= 7; n++) {
        if (!starts[n]) throw new Error(`${label} : aliyah ${n} introuvable`);
        list.push(starts[n]);
    }
    list.push(starts[8] || null);
    if (list[0][0] !== parashot[k].c || list[0][1] !== parashot[k].v) throw new Error(`${label} : la première aliyah ne commence pas la paracha (${list[0]})`);
    list.forEach((s, i) => { if (s && i && (s[0] < list[i - 1][0] || (s[0] === list[i - 1][0] && s[1] <= list[i - 1][1]))) throw new Error(`${label} : aliyot dans le désordre`); });
    return list;
});
fs.writeFileSync(path.join(DIR, 'aliyot.json'), JSON.stringify({ v: 1, parashot: out }));
console.log(`aliyot : ${out.length} parachiot, 7 aliyot chacune, plus le maftir.`);
