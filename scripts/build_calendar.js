// Construit data/torah/calendar.json : la paracha lue chaque shabbat, de 2025 à 2036 (calendrier de la diaspora).
// Usage : npm run build:calendar
//
// Source : @hebcal/core (calendrier, `getSedra`) et @hebcal/leyning (numéro de paracha, aliyot), deux paquets de développement.
// Le fichier produit est COMMITÉ : l'application le lit telle quelle, sans ces paquets.
//
// Vérifications faites à chaque génération :
//  - chaque paracha reconnue par hebcal doit avoir le même verset de début que data/torah/parashot.json ;
//  - les indices produits sont ceux de parashot.json (0 à 53).
// Vézot Ha-Bérakha n'est lue qu'à Simhat Torah (une fête, pas un shabbat) : elle n'apparaît donc pas dans ce calendrier.
//
// Format : { v: 1, sabbaths: { 'AAAA-MM-JJ': [indices de parashot.json] } } ; une entrée par shabbat ayant une paracha.
// Deux paraschiyot le même shabbat (semaines doubles) donnent deux indices, dans l'ordre de la lecture.

const fs = require('node:fs');
const path = require('node:path');
const { getSedra, HDate } = require('@hebcal/core');
const { getLeyningForParsha } = require('@hebcal/leyning');

const ROOT = path.resolve(__dirname, '..');
const PARASHOT_FILE = path.join(ROOT, 'data', 'torah', 'parashot.json');
const OUT_FILE = path.join(ROOT, 'data', 'torah', 'calendar.json');
const FIRST_YEAR = 2025;
const LAST_YEAR = 2036;
const BOOK_NUMBER = { Genesis: 1, Exodus: 2, Leviticus: 3, Numbers: 4, Deuteronomy: 5 };

const parashot = JSON.parse(fs.readFileSync(PARASHOT_FILE, 'utf8')).parashot;

// Nom hebcal -> index de notre liste, après vérification du verset de début.
const indexByName = new Map();
function recognise(name) {
    if (indexByName.has(name)) return indexByName.get(name);
    let result = null;
    try {
        const leyning = getLeyningForParsha(name, false);
        if (leyning && leyning.parshaNum) {
            const index = leyning.parshaNum - 1;
            const ours = parashot[index];
            const first = leyning.fullkriyah['1'];
            const [chapter, verse] = first.b.split(':').map(Number);
            if (BOOK_NUMBER[first.k] !== ours.book || chapter !== ours.c || verse !== ours.v) {
                throw new Error(`verset de début différent pour ${ours.fr} : hebcal ${first.k} ${first.b}, ici ${ours.book} ${ours.c}:${ours.v}`);
            }
            result = index;
        }
    } catch (err) {
        if (err.message.startsWith('verset de début')) throw err;
        result = null; // ce n'est pas une paracha (fête, jeûne…)
    }
    indexByName.set(name, result);
    return result;
}

const pad = (n) => (n < 10 ? '0' + n : String(n));
const sabbaths = {};
const sedraByYear = new Map();
for (let date = new Date(FIRST_YEAR, 0, 1); date.getFullYear() <= LAST_YEAR; date.setDate(date.getDate() + 1)) {
    if (date.getDay() !== 6) continue;
    const hd = new HDate(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
    const year = hd.getFullYear();
    if (!sedraByYear.has(year)) sedraByYear.set(year, getSedra(year, false));
    const names = sedraByYear.get(year).get(hd) || [];
    const indices = names.map(recognise).filter((i) => i !== null);
    if (indices.length) {
        sabbaths[`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`] = indices;
    }
}

const out = {
    v: 1,
    source: '@hebcal/core et @hebcal/leyning, calendrier de la diaspora (il: false)',
    sabbaths,
};
fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, JSON.stringify(out));
const count = Object.keys(sabbaths).length;
const covered = new Set(Object.values(sabbaths).flat()).size;
console.log(`Écrit ${path.relative(ROOT, OUT_FILE)} : ${count} shabbats, ${covered} paraschiyot couvertes sur 54.`);
