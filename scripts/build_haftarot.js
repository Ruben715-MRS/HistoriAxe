// Construit data/torah/haftarot.json : la haftara de chaque paracha, et celle de chaque shabbat de data/torah/calendar.json quand elle diffère (2025-2036,
// calendrier de la diaspora). Usage : npm run build:haftarot
//
// Source : @hebcal/leyning (`getLeyningForParsha`, `getLeyningOnDate`), paquet de développement comme pour build_calendar.js. Le fichier produit est COMMITÉ :
// l'application le lit tel quel.
//
// Format : { v: 1, regular: { '<indice dans parashot.json>': { a: [réf…], s: [réf…] } }, combined: { '<i>-<j>': { a, s } }, sabbaths: { 'AAAA-MM-JJ': { a, s, why } } }
//  - une réf : [livre (nom anglais de hebcal), 'chapitre:verset de début', 'chapitre:verset de fin'] ; a : rite achkénaze, s : rite séfarade (absent : le même) ;
//  - `regular` : la haftara d'une paracha lue seule ; `combined` : celle de deux parachiot lues ensemble ;
//  - `sabbaths` : uniquement les shabbats dont la haftara n'est pas l'habituelle (shabbat spécial, Rosh Hodesh, Hanoucca, entre le 17 Tamouz et Tich'a BeAv…),
//    avec `why` : la raison, en anglais (traduite par l'application).

const fs = require('node:fs');
const path = require('node:path');
const { HDate } = require('@hebcal/core');
const { getLeyningForParsha, getLeyningOnDate } = require('@hebcal/leyning');

const ROOT = path.resolve(__dirname, '..');
const parashot = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'torah', 'parashot.json'), 'utf8')).parashot;
const calendar = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'torah', 'calendar.json'), 'utf8')).sabbaths;
const OUT_FILE = path.join(ROOT, 'data', 'torah', 'haftarot.json');

const refs = (h) => (h ? [].concat(h).map((x) => [x.k, x.b, x.e]) : null);
// Un rite : { a, s? } ; `s` n'est écrit que s'il diffère de `a`.
function rites(l) {
    const a = refs(l.haft);
    const s = refs(l.seph);
    if (!a) return null;
    const out = { a: a };
    if (s && JSON.stringify(s) !== JSON.stringify(a)) out.s = s;
    return out;
}

const NAME_BY_INDEX = new Map();
for (const date of Object.keys(calendar)) {
    const [y, m, d] = date.split('-').map(Number);
    const main = getLeyningOnDate(new HDate(new Date(y, m - 1, d)), false, true).find((x) => x.type === 'shabbat');
    main.parsha.forEach((name, i) => NAME_BY_INDEX.set(calendar[date][i], name));
}

const regular = {};
NAME_BY_INDEX.forEach((name, index) => {
    const leyning = getLeyningForParsha(name, false);
    const r = leyning && rites(leyning);
    if (r) regular[index] = r;
});

const combined = {};
const sabbaths = {};
for (const date of Object.keys(calendar)) {
    const [y, m, d] = date.split('-').map(Number);
    const indices = calendar[date];
    const main = getLeyningOnDate(new HDate(new Date(y, m - 1, d)), false, true).find((x) => x.type === 'shabbat');
    const actual = rites(main);
    if (!actual) throw new Error('pas de haftara le ' + date);
    const base = indices.length > 1 ? rites(getLeyningForParsha(main.parsha, false)) : regular[indices[0]];
    if (indices.length > 1) combined[indices.join('-')] = base;
    if (JSON.stringify(base) !== JSON.stringify(actual)) {
        sabbaths[date] = Object.assign({}, actual, { why: (main.reason && main.reason.haftara) || '' });
    }
}

for (const index of Object.keys(regular)) {
    if (!parashot[index]) throw new Error('indice inconnu : ' + index);
}
fs.writeFileSync(OUT_FILE, JSON.stringify({ v: 1, source: '@hebcal/leyning, calendrier de la diaspora (il: false)', regular, combined, sabbaths }) + '\n');
console.log('haftarot.json : ' + Object.keys(regular).length + ' parachiot, ' + Object.keys(combined).length + ' semaines doubles, ' + Object.keys(sabbaths).length + ' shabbats particuliers');
