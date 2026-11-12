// Le siddour séfarade des jours de semaine : la lecture des consignes (js/siddurCore.js), le calendrier du jour hébraïque, et l'intégrité des
// données générées (data/siddur/, voir scripts/build_siddur.js).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('../js/siddurCore.js');
const CY = require('../js/calendarYearCore.js');

const DATA = path.join(__dirname, '..', 'data', 'siddur');
const readSection = (id) => JSON.parse(fs.readFileSync(path.join(DATA, id + '.json'), 'utf8'));
const fixed = (y, m, d) => CY.gregorianToFixed(y, m, d);

// Les variantes annotées d'un segment : [{ role, atoms, label }]
function variants(html) {
    const out = [];
    (function walk(n) {
        if (n.m) out.push({ role: n.m.role, atoms: n.m.atoms.join('+'), label: n.m.label || '', id: n.m.id });
        (n.c || []).forEach((c) => walk(c));
    }(S.analyseSegment(html, { n: 1 })));
    return out;
}

test('lecture du HTML restreint : arbre, texte brut, entités', () => {
    const tree = S.parse('<b>בָּרוּךְ</b> אַתָּה <small>בקיץ:</small> &lt;&lt;x&gt;&gt;');
    assert.equal(S.plain(tree), 'בָּרוּךְ אַתָּה בקיץ: <<x>>');
    assert.equal(tree.c[0].n, 'b');
    assert.equal(tree.c[2].n, 'small');
    const nested = S.parse('<small><small>א</small> ב</small>');
    assert.equal(nested.c[0].c[0].n, 'small');
    assert.equal(S.stripNiqqud('בָּרוּךְ'), 'ברוך');
    assert.equal(S.parse('a<br>b').c[1].n, 'br');
});

test('consignes : les variantes du jour sont reconnues, les phrases ordinaires non', () => {
    const atoms = (t) => { const c = S.conditionOf(t); return c ? c.atoms.join('+') : null; };
    assert.equal(atoms('בקיץ:'), 'summer');
    assert.equal(atoms('בחורף:'), 'winter');
    assert.equal(atoms('בעשרת ימי תשובה:'), 'aseret');
    assert.equal(atoms('בעשרת ימי תשובה אומרים:'), 'aseret');
    assert.equal(atoms('בראש חדש:'), 'rc');
    assert.equal(atoms('בראש חודש:'), 'rc');
    assert.equal(atoms('בראש חודש ובחול המועד מוסיפים:'), 'rc+ch');
    assert.equal(atoms('בחוה"מ פסח:'), 'chPesach');
    assert.equal(atoms('בחוה"מ סוכות:'), 'chSukkot');
    assert.equal(atoms('בחנוכה ופורים אומרים כאן על הניסים:'), 'purim+hanukkah'.split('+').sort().reverse().join('+') === 'purim+hanukkah' ? 'hanukkah+purim' : 'hanukkah+purim');
    assert.equal(atoms('בתענית ציבור, אומר כאן שליח הציבור בחזרה עננו'), 'fastPublic');
    assert.equal(atoms('בתשעה באב מוסיפים:'), 'tishaBav');
    assert.equal(atoms('בראש השנה:'), 'roshHashana');
    assert.equal(atoms('בשבת מוסיפים:'), 'shabbat');
    assert.equal(atoms('בימים שאין בהם תחנון יש אומרים יהי שם'), 'noTachanun');
    // ce n'est pas une variante du jour
    assert.equal(atoms('ואומר החזן קדיש תתקבל'), null);
    assert.equal(atoms('אם שכח לומר "יעלה ויבוא" בראש חודש ונזכר לפני שהתחיל ברכת "הטוב והמטיב" יאמר:'), null);
    assert.equal(atoms('בלחש:'), null);
    assert.equal(atoms(''), null);
    // un texte vocalisé (le corps d'une variante) n'est pas une consigne
    assert.equal(atoms('חַג הַמַּצּוֹת הַזֶּה, בְּיוֹם מִקְרָא קֹדֶשׁ הַזֶּה'), null);
});

test('un segment : « été / hiver » en ligne, et un mot remplacé en dix jours de pénitence', () => {
    const dew = variants('<small>בקיץ:</small> מוֹרִיד הַטָּל. <small>בחורף:</small> מַשִּׁיב הָרוּחַ וּמוֹרִיד הַגֶּשֶׁם.');
    assert.deepEqual(dew.map((v) => v.role + ':' + v.atoms), ['marker:dewSummer', 'body:dewSummer', 'marker:dewWinter', 'body:dewWinter']);
    const one = variants('עֹשֶׂה שָׁלוֹם <small>בעשרת ימי תשובה אומר: הַשָּׁלוֹם</small> בִּמְרוֹמָיו');
    assert.equal(one.length, 1);
    assert.equal(one[0].role, 'self');
    assert.equal(one[0].atoms, 'aseret');
    // marqueur suivi d'une balise <small> de corps
    const m = variants('בְּאַהֲבָה, <small>בעשרת ימי תשובה:</small> <small>זָכְרֵנוּ לְחַיִּים</small> מֶלֶךְ');
    assert.deepEqual(m.map((v) => v.role + ':' + v.atoms), ['marker:aseret', 'body:aseret']);
    // « Barékh alénou » et « Machiv haRouah » se distinguent par le corps
    const barech = variants('<small>בחורף:</small> בָּרֵךְ עָלֵינוּ יְהֹוָה אֱלֹהֵינוּ וְתֵן טַל וּמָטָר לִבְרָכָה');
    assert.equal(barech[0].atoms, 'barechWinter');
    assert.equal(variants('<small>בקיץ:</small> בַּרְכֵנוּ יְהֹוָה אֱלֹהֵינוּ')[0].atoms, 'barechSummer');
    // une consigne sans corps ne forme pas de variante : on la met en valeur sans rien estomper
    assert.equal(variants('<small>בראש חדש יש לומר כאן הלל ...</small>')[0].role, 'rubric');
    // le corps vocalisé d'une variante n'est pas pris pour une consigne (Birkat haMazon, fêtes)
    const fest = variants('<small>בפסח:</small> <small>חַג הַמַּצּוֹת הַזֶּה, בְּיוֹם <small>ביום טוב מוסיפים: <b>טוב</b></small> מִקְרָא קֹדֶשׁ הַזֶּה, </small>');
    assert.deepEqual(fest.map((v) => v.role + ':' + v.atoms), ['marker:pesach', 'body:pesach', 'self:yomTov']);
});

test('blocs : l\'Amida de Chaharit a ses six ajouts, aux bons segments', () => {
    const seg = readSection('chacharit-amida').segments;
    const g = S.groups(seg);
    assert.deepEqual(g.map((x) => [x.header, x.from, x.to, x.atoms.join('+')]), [
        [14, 15, 16, 'fastPublic'],                 // « Anénou » du chantre, les jours de jeûne public
        [18, 19, 19, 'barechSummer'],               // Barékhénou (été)
        [20, 21, 21, 'barechWinter'],               // Barékh alénou (hiver, avec « וְתֵן טַל וּמָטָר »)
        [36, 37, 41, 'rc+ch'],                      // Yaalé véyavo
        [46, 47, 49, 'hanukkah+purim'],             // Al hanissim
        [72, 73, 104, 'aseret']                     // Avinou Malkénou
    ]);
    assert.ok(S.plain(S.parse(seg[21])).includes('טַל וּמָטָר'));
    assert.ok(S.plain(S.parse(seg[37])).includes('יַעֲלֶה'));
    assert.ok(S.stripNiqqud(S.plain(S.parse(seg[73]))).includes('אבינו מלכנו'));
    // le texte qui suit un bloc n'y est pas rattaché
    assert.ok(!S.plain(S.parse(seg[42])).includes('יַעֲלֶה'));
    assert.ok(!S.stripNiqqud(S.plain(S.parse(seg[17]))).includes('צום התענית'));
});

test('blocs : Minha, Arvit et Birkat haMazon', () => {
    const minha = S.groups(readSection('minha-amida').segments).map((x) => x.atoms.join('+'));
    assert.deepEqual(minha, ['fastPublic', 'barechSummer', 'barechWinter', 'tishaBav', 'rc+ch', 'hanukkah+purim', 'aseret']);
    const arvit = S.groups(readSection('arvit-amida').segments).map((x) => x.atoms.join('+'));
    assert.deepEqual(arvit, ['barechSummer', 'barechWinter', 'tishaBav', 'rc+ch', 'hanukkah+purim']);
    const mazon = S.groups(readSection('birkat-hamazon').segments).map((x) => x.atoms.join('+'));
    assert.deepEqual(mazon, ['hanukkah+purim', 'shabbat', 'rc+ch+yomTov']);
});

// --- Le calendrier du jour hébraïque -----------------------------------------------------------------------------------------------
test('saison : Machiv haRouah du 22 Tichri au 14 Nisan, Morid hatal le reste', () => {
    const c = (y, m, d) => S.contextFor(fixed(y, m, d), false).flags;
    assert.equal(c(2026, 9, 14).dewWinter, false);     // 3 Tichri
    assert.equal(c(2026, 10, 5).dewWinter, true);      // 24 Tichri 5787 (après Simhat Tora en diaspora)
    assert.equal(c(2026, 11, 11).dewWinter, true);
    assert.equal(c(2027, 4, 21).dewWinter, true);      // 14 Nisan 5787 : la veille de Pessa'h
    assert.equal(c(2027, 4, 24).dewWinter, false);     // 'Hol haMoed Pessa'h
    assert.equal(c(2027, 7, 1).dewSummer, true);
});

test('Barékh alénou d\'hiver : diaspora dès le soir du 4 décembre (le 5 avant une année civile bissextile), Israël dès le 7 \'Hechvan', () => {
    const d = (y, m, day) => S.contextFor(fixed(y, m, day), false).flags.barechWinter;
    assert.equal(d(2026, 12, 4), false);
    assert.equal(d(2026, 12, 5), true);                // le jour hébraïque qui suit le soir du 4 décembre
    assert.equal(d(2027, 12, 5), false);               // 2028 est bissextile : une journée de plus
    assert.equal(d(2027, 12, 6), true);
    assert.equal(d(2027, 4, 21), true);                // jusqu'à la veille de Pessa'h
    assert.equal(d(2027, 4, 24), false);
    assert.equal(d(2026, 9, 20), false);               // l'automne ne retombe pas sur le décembre de l'an dernier
    assert.equal(d(2026, 11, 11), false);
    const il = (y, m, day) => S.contextFor(fixed(y, m, day), true).flags.barechWinter;
    assert.equal(il(2026, 10, 17), false);             // 6 'Hechvan 5787
    assert.equal(il(2026, 10, 18), true);              // 7 'Hechvan
    assert.equal(S.decemberStart(2026), fixed(2026, 12, 5));
    assert.equal(S.decemberStart(2027), fixed(2027, 12, 6));
    assert.equal(S.decemberStart(2099), fixed(2099, 12, 5));
});

test('jours particuliers : Roch Hodesh, dix jours, Hanouka, Pourim, jeûnes, \'Hol haMoed, fêtes, Chabbat', () => {
    const c = (y, m, d, israel) => S.contextFor(fixed(y, m, d), israel || false);
    assert.equal(c(2026, 11, 11).flags.rc, true);      // 1 Kislev
    assert.equal(c(2026, 11, 10).flags.rc, true);      // 30 'Hechvan, premier jour de Roch Hodesh
    assert.equal(c(2026, 11, 12).flags.rc, false);
    assert.equal(c(2026, 9, 15).flags.aseret, true);   // 4 Tichri
    assert.equal(c(2026, 10, 1).flags.aseret, false);
    assert.equal(c(2026, 12, 8).flags.hanukkah, true);
    assert.equal(c(2026, 12, 20).flags.hanukkah, false);
    assert.equal(c(2027, 3, 23).flags.purim, true);    // 14 Adar II 5787
    assert.equal(c(2027, 3, 24).flags.purim, false);   // Chouchan Pourim
    assert.equal(c(2026, 9, 14).fast, 'guedalia');
    assert.equal(c(2026, 9, 14).flags.fastPublic, true);
    assert.equal(c(2026, 9, 15).flags.fastPublic, false);
    assert.equal(c(2027, 4, 24).flags.chPesach, true);
    assert.equal(c(2027, 4, 22).flags.chPesach, false);                 // 15 Nisan : jour de fête
    assert.equal(c(2027, 4, 22).flags.yomTov, true);
    assert.equal(c(2027, 4, 23).flags.yomTov, true);                    // 16 Nisan : deuxième jour en diaspora
    assert.equal(c(2027, 4, 23, true).flags.chPesach, true);            // … 'Hol haMoed en Israël
    assert.equal(c(2026, 10, 2).flags.chSukkot, true);                  // 'Hochana Rabba, 21 Tichri : encore 'Hol haMoed
    assert.equal(c(2026, 10, 3).flags.chSukkot, false);                 // 22 Tichri : Chémini Atséret, un jour de fête
    assert.equal(c(2026, 10, 3).flags.yomTov, true);
    assert.equal(c(2026, 9, 28).flags.chSukkot, true);
    assert.equal(c(2026, 9, 26).flags.yomTov, true);
    assert.equal(c(2026, 11, 14).flags.shabbat, true);
    assert.equal(c(2026, 11, 13).flags.shabbat, false);
    assert.equal(c(2026, 11, 11).flags.noTachanun, true);
    assert.equal(c(2026, 11, 12).flags.noTachanun, false);
});

test('évaluation : oui, non, ou inconnu', () => {
    const ctx = S.contextFor(fixed(2026, 11, 11), false);
    assert.equal(S.evaluate(['rc'], ctx), 'on');
    assert.equal(S.evaluate(['hanukkah', 'purim'], ctx), 'off');
    assert.equal(S.evaluate(['rc', 'ch'], ctx), 'on');                  // l'une OU l'autre
    assert.equal(S.evaluate(['fastIndividual'], ctx), 'unknown');       // seul le fidèle sait s'il jeûne
    assert.equal(S.evaluate(['fastPublic', 'fastIndividual'], ctx), 'unknown');
    assert.equal(S.evaluate(['summer'], ctx), 'unknown');               // consigne non précisée : on ne devine pas
    assert.equal(S.evaluate(['dewWinter'], ctx), 'on');
    assert.equal(S.evaluate(['dewSummer'], ctx), 'off');
});

test('le jour hébraïque change à la sortie des étoiles (Marseille, 11 novembre 2026)', () => {
    const place = { lat: 43.275, lon: 5.395, elevation: 0, tz: 'Europe/Paris' };
    const at = (h, m) => Date.UTC(2026, 10, 11, h - 1, m);                 // l'heure locale de Paris en novembre est UTC+1
    assert.equal(S.hebrewDayFixed(place, at(12, 0), {}), fixed(2026, 11, 11));
    assert.equal(S.hebrewDayFixed(place, at(17, 30), {}), fixed(2026, 11, 11));
    assert.equal(S.hebrewDayFixed(place, at(19, 0), {}), fixed(2026, 11, 12));
    assert.equal(S.hebrewDayFixed(place, at(23, 59), {}), fixed(2026, 11, 12));
});

test('résumé du jour : de quoi parler aujourd\'hui', () => {
    const n = (y, m, d) => S.notesFor(S.contextFor(fixed(y, m, d), false));
    assert.deepEqual(n(2026, 11, 11), ['machiv', 'noTal', 'rc', 'noTachanun']);
    assert.ok(n(2026, 12, 8).includes('tal') && n(2026, 12, 8).includes('hanukkah'));
    assert.ok(n(2026, 9, 14).includes('fast') && n(2026, 9, 14).includes('aseret'));
    assert.ok(n(2026, 11, 14).includes('shabbat'));
    assert.ok(n(2027, 4, 24).includes('ch'));
    assert.ok(n(2027, 5, 10).includes('omer'));
});

test('Omer : 49 lignes, dans l\'ordre, et la bonne pour chaque jour', () => {
    const seg = readSection('omer').segments;
    let last = -1;
    for (let day = 1; day <= 49; day++) {
        const i = S.omerSegment(seg, day);
        assert.ok(i > last, `jour ${day}`);
        last = i;
    }
    assert.equal(S.omerSegment(seg, 50), -1);
    assert.ok(S.stripNiqqud(S.plain(S.parse(seg[S.omerSegment(seg, 1)]))).includes('יום אחד'));
    assert.ok(S.stripNiqqud(S.plain(S.parse(seg[S.omerSegment(seg, 49)]))).includes('תשעה וארבעים'));
    assert.ok(S.stripNiqqud(S.plain(S.parse(seg[S.omerSegment(seg, 33)]))).includes('שלשה ושלשים'));
});

// --- Les données ------------------------------------------------------------------------------------------------------------------------
test('données : l\'index et les fichiers concordent, édition et licence vérifiées', () => {
    const index = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
    assert.equal(index.edition, 'Torat Emet 357');
    assert.equal(index.license, 'Public Domain');
    const ids = new Set();
    index.groups.forEach((g) => {
        assert.ok(g.fr && g.sections.length, g.id);
        g.sections.forEach((s) => {
            assert.ok(!ids.has(s.id), 'doublon ' + s.id);
            ids.add(s.id);
            assert.match(s.id, /^[a-z0-9-]+$/);
            const file = readSection(s.id);
            assert.equal(file.id, s.id);
            assert.equal(file.segments.length, s.segments);
            assert.ok(/[א-ת]/.test(s.he), s.id + ' : titre hébreu');
            assert.ok(s.fr.length > 2);
        });
    });
    const files = fs.readdirSync(DATA).filter((f) => f.endsWith('.json') && f !== 'index.json');
    assert.equal(files.length, ids.size, 'un fichier de plus ou de moins que l\'index');
    assert.ok(ids.size >= 70);
});

test('données : seules les balises <b>, <small>, <big>, <br> ; texte vocalisé ; ni Chabbat ni fêtes de pèlerinage', () => {
    const index = JSON.parse(fs.readFileSync(path.join(DATA, 'index.json'), 'utf8'));
    let vowelled = 0, letters = 0;
    index.groups.forEach((g) => g.sections.forEach((s) => {
        assert.ok(!/shabbat|kabbalat|havdal|zakhor|mishna/i.test(s.id), 'section de Chabbat : ' + s.id);
        const file = readSection(s.id);
        file.segments.forEach((html, i) => {
            for (const m of html.matchAll(/<\/?([a-z0-9]+)[^>]*>/gi)) assert.ok(['b', 'small', 'big', 'br'].includes(m[1].toLowerCase()), `${s.id}[${i}] : <${m[1]}>`);
            assert.ok(!/<[a-z]+\s+[a-z]/i.test(html), `${s.id}[${i}] : attribut`);
            assert.ok(!/&(?!lt;|gt;)[#a-z0-9]+;/i.test(html), `${s.id}[${i}] : entité`);
            assert.ok(S.plain(S.parse(html)).trim(), `${s.id}[${i}] : segment vide`);
            assert.ok(!/(javascript:|onerror|onload)/i.test(html));
        });
        const text = file.segments.join('');
        vowelled += (text.match(/[ְ-ׇ]/g) || []).length;
        letters += (text.match(/[א-ת]/g) || []).length;
    }));
    assert.ok(vowelled / letters > 0.4, 'le texte est vocalisé');
});

test('données : la prière du matin et le Birkat haMazon contiennent les textes attendus', () => {
    const text = (id) => readSection(id).segments.map((s) => S.plain(S.parse(s))).join(' ');
    assert.ok(S.stripNiqqud(text('birkat-hamazon')).includes('על הארץ ועל המזון'));
    assert.ok(S.stripNiqqud(text('chacharit-chema')).includes('שמע ישראל'));
    assert.ok(S.stripNiqqud(text('chacharit-amida')).includes('מגן אברהם'));
    assert.ok(S.stripNiqqud(text('tefilat-haderekh')).includes('יהי רצון'));
    assert.ok(S.stripNiqqud(text('chema-coucher')).includes('שמע ישראל'));
});

test('traduction française : chaque traduction est liée au texte hébreu de son segment, et le groupe Hol haMoed existe', () => {
    const dir = path.join(__dirname, '..', 'data', 'siddur', 'fr');
    const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
    assert.ok(Object.keys(index.sections).length >= 30);
    for (const id of Object.keys(index.sections)) {
        const fr = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
        const section = readSection(id);
        const entries = Object.entries(fr.t);
        assert.equal(entries.length, index.sections[id]);
        entries.forEach(([i, [h, text]]) => {
            assert.equal(h, S.fingerprint(section.segments[i]), `${id}[${i}] : empreinte`);
            assert.ok(text.trim().length > 3 && !/[<>]/.test(text), `${id}[${i}] : texte`);
        });
    }
    const idx = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'siddur', 'index.json'), 'utf8'));
    const hm = idx.groups.find((g) => g.id === 'hol-hamoed');
    assert.ok(hm && hm.sections.map((s) => s.id).includes('hm-hallel') && hm.sections.map((s) => s.id).includes('hm-moussaf'));
});
