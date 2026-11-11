// Construit data/hilloulot/hilloulot.json : les hilloulot (dates de décès, selon le calendrier hébraïque) de grands maîtres, à partir de
// scripts/hilloulot/candidats.tsv. Usage : node scripts/hilloulot/build.js
//
// Principe : on ne publie pas une date « de mémoire ». Chaque entrée « documente » du TSV donne un jour du calendrier hébraïque ; le script
//  1. cherche la personne dans Wikidata (nom anglais, année de décès proche, être humain),
//  2. lit sa date de décès (précision au JOUR exigée) et son calendrier (julien ou grégorien),
//  3. cherche l'année hébraïque pour laquelle le jour annoncé tombe sur cette date, à un jour près (un décès de nuit change de jour hébraïque),
//  4. n'écrit l'entrée que si les deux concordent ; sinon elle est ÉCARTÉE et dit pourquoi (rapport affiché, et écrit dans rapport.txt).
// Les entrées « tradition » (Moïse, Aharon, Rachbi…) n'ont pas de date historique à vérifier : elles sont publiées, marquées comme telles.
// Les présentations françaises sont de ce fichier TSV (à relire). Wikidata : données libres (CC0). Le fichier produit est COMMITÉ.
//
// Format : { v: 1, entries: [{ id, fr, he, month, day, year, gregYear, kind, bio, qid, check }] } ; `month` : un identifiant de js/hebrewCalendarCore.js
// (Tishri, Heshvan, Kislev, Tevet, Shevat, Adar, AdarII, Nisan, Iyar, Sivan, Tamuz, Av, Elul) ; `year` : l'année hébraïque du décès (null pour la tradition).

const fs = require('node:fs');
const path = require('node:path');
const CY = require('../../js/calendarYearCore.js');

const HERE = __dirname;
const OUT_DIR = path.resolve(HERE, '..', '..', 'data', 'hilloulot');
const API = 'https://www.wikidata.org/w/api.php';
const MONTHS = ['Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar', 'AdarII', 'Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul'];
const GREGORIAN = 'Q1985727', JULIAN = 'Q1985786';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
    for (let attempt = 1; attempt <= 6; attempt++) {
        try {
            const res = await fetch(url, { headers: { 'User-Agent': 'historiaxe-build/1.0 (data build script)' } });
            if (res.ok) return await res.json();
            if (res.status < 500 && res.status !== 429) throw new Error('HTTP ' + res.status);
        } catch (err) {
            if (attempt === 6) throw new Error(url + ' : ' + err.message);
        }
        await sleep(1500 * attempt);
    }
    throw new Error(url + ' : échec');
}

// Un jour julien → jour fixe (Reingold et Dershowitz).
function julianToFixed(y, m, d) {
    const year = y < 0 ? y + 1 : y;
    const leap = year % 4 === 0;
    const correction = m <= 2 ? 0 : (leap ? -1 : -2);
    return -1 - 1 + 365 * (year - 1) + Math.floor((year - 1) / 4) + Math.floor((367 * m - 362) / 12) + correction + d;
}

function readTsv() {
    return fs.readFileSync(path.join(HERE, 'candidats.tsv'), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((line) => {
        const f = line.split('\t');
        if (f.length !== 9) throw new Error(`colonnes : ${f[0]} (${f.length}, attendu 9)`);
        const [id, fr, he, search, gregYear, month, day, kind, bio] = f;
        if (!MONTHS.includes(month)) throw new Error(`${id} : mois inconnu ${month}`);
        if (!['documente', 'tradition'].includes(kind)) throw new Error(`${id} : nature inconnue ${kind}`);
        const d = Number(day);
        if (!(d >= 1 && d <= 30)) throw new Error(`${id} : jour ${day}`);
        if (!/[א-ת]/.test(he)) throw new Error(`${id} : nom hébreu absent`);
        if (!bio.trim()) throw new Error(`${id} : présentation absente`);
        return { id, fr, he, search, gregYear: Number(gregYear), month, day: d, kind, bio: bio.trim() };
    });
}

// Wikidata : la personne et sa date de décès { qid, label, fixed, model, iso } ; `why` si l'on ne peut pas conclure.
async function wikidataDeath(c) {
    const found = await getJson(`${API}?action=wbsearchentities&search=${encodeURIComponent(c.search)}&language=en&type=item&limit=10&format=json`);
    const ids = (found.search || []).map((x) => x.id);
    if (!ids.length) return { why: 'introuvable dans Wikidata' };
    const data = await getJson(`${API}?action=wbgetentities&ids=${ids.join('|')}&props=claims|labels&languages=en&format=json`);
    for (const id of ids) {
        const e = data.entities && data.entities[id];
        if (!e || !e.claims) continue;
        const human = (e.claims.P31 || []).some((s) => s.mainsnak.datavalue && s.mainsnak.datavalue.value.id === 'Q5');
        const deaths = (e.claims.P570 || []).filter((s) => s.mainsnak.datavalue);
        if (!human || !deaths.length) continue;
        const value = deaths[0].mainsnak.datavalue.value;
        const m = /^([+-])(\d+)-(\d\d)-(\d\d)T/.exec(value.time);
        if (!m) continue;
        const year = (m[1] === '-' ? -1 : 1) * Number(m[2]);
        if (Math.abs(year - c.gregYear) > 1) continue;                       // une autre personne, ou une autre date
        if (value.precision < 11) return { why: `Wikidata (${id}) : date de décès sans le jour (précision ${value.precision})`, qid: id };
        const model = value.calendarmodel.split('/').pop();
        const mo = Number(m[3]), da = Number(m[4]);
        // Wikidata indique parfois le mauvais calendrier pour une date ancienne (julien ou grégorien) : on garde les deux lectures, la déclarée en premier.
        const asJulian = julianToFixed(year, mo, da), asGregorian = CY.gregorianToFixed(year, mo, da);
        const declared = model === JULIAN ? 'julien' : 'grégorien';
        const readings = model === JULIAN ? [['julien', asJulian], ['grégorien', asGregorian]] : [['grégorien', asGregorian], ['julien', asJulian]];
        return { qid: id, label: e.labels && e.labels.en ? e.labels.en.value : id, readings, declared, iso: `${year}-${m[3]}-${m[4]}` };
    }
    return { why: `aucune personne de Wikidata ne meurt vers ${c.gregYear} parmi les résultats pour « ${c.search} »` };
}

// L'année hébraïque pour laquelle (mois, jour) tombe le plus près du décès : { year, diff } ou null.
function hebrewYearFor(c, deathFixed) {
    let best = null;
    for (let y = c.gregYear + 3758; y <= c.gregYear + 3763; y++) {
        const leap = CY.hebrewLeap(y);
        if (c.month === 'AdarII' && !leap) continue;
        let fixed;
        try { fixed = CY.hebrewToFixed(y, c.month, c.day); } catch (e) { continue; }
        const diff = fixed - deathFixed;
        if (best === null || Math.abs(diff) < Math.abs(best.diff)) best = { year: y, diff };
    }
    return best;
}

async function build() {
    const candidates = readTsv();
    const ids = new Set();
    candidates.forEach((c) => { if (ids.has(c.id)) throw new Error('identifiant en double : ' + c.id); ids.add(c.id); });
    const entries = [], report = [];
    for (const c of candidates) {
        const base = { id: c.id, fr: c.fr, he: c.he, month: c.month, day: c.day, kind: c.kind, bio: c.bio };
        if (c.kind === 'tradition') {
            entries.push(Object.assign(base, { year: null, gregYear: null, qid: null, check: 'tradition' }));
            report.push(`TRADITION  ${c.id}`);
            continue;
        }
        let wd;
        try { wd = await wikidataDeath(c); } catch (err) { wd = { why: 'Wikidata injoignable (' + err.message.slice(-40) + ')' }; }
        await sleep(400);
        if (wd.why) { report.push(`ÉCARTÉ    ${c.id} : ${wd.why}`); continue; }
        let chosen = null;
        for (const [name, fixed] of wd.readings) {
            const hy = hebrewYearFor(c, fixed);
            if (hy && Math.abs(hy.diff) <= 1) { chosen = { name, hy }; break; }
        }
        if (!chosen) {
            const near = wd.readings.map(([n, f]) => { const h = hebrewYearFor(c, f); return `${n} : ${h ? h.diff : '?'} j`; }).join(', ');
            report.push(`ÉCARTÉ    ${c.id} : le ${c.day} ${c.month} ne tombe pas sur la date de Wikidata (${wd.iso} ; écart ${near} ; ${wd.qid})`);
            continue;
        }
        const note = chosen.name !== wd.declared ? ' ; le calendrier indiqué par Wikidata (' + wd.declared + ') semble erroné, la date concorde en lecture ' + chosen.name : '';
        entries.push(Object.assign(base, {
            year: chosen.hy.year, gregYear: Number(wd.iso.split('-')[0]), qid: wd.qid,
            check: (chosen.hy.diff === 0 ? 'Wikidata : même jour' : 'Wikidata : à un jour près (décès de nuit ou changement de jour)') + note
        }));
        report.push(`CONFIRMÉ${chosen.hy.diff === 0 ? '  ' : '±1'} ${c.id} : ${c.day} ${c.month} ${chosen.hy.year} = ${wd.iso} (${chosen.name}${note ? ', calendrier déclaré ' + wd.declared + ' douteux' : ''}, ${wd.qid} ${wd.label})`);
    }
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(path.join(OUT_DIR, 'hilloulot.json'), JSON.stringify({ v: 1, source: 'Wikidata (CC0) pour la vérification des dates ; présentations de HistoriAxe', entries }));
    fs.writeFileSync(path.join(HERE, 'rapport.txt'), report.join('\n') + '\n');
    console.log(report.join('\n'));
    const dropped = report.filter((l) => l.startsWith('ÉCARTÉ')).length;
    console.log(`\n${entries.length} hilloulot publiés (${entries.filter((e) => e.kind === 'documente').length} vérifiés, ${entries.filter((e) => e.kind === 'tradition').length} de tradition), ${dropped} écartés.`);
}

build().catch((err) => { console.error(err.message); process.exit(1); });
