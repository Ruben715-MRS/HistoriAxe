// Le calendrier hébraïque et les fêtes (js/hebrewCalendarCore.js) : des dates connues du calendrier, puis les invariants du calendrier.

const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../js/hebrewCalendarCore.js');

const greg = (g) => `${g.year}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`;
const fixedToIso = (fixed) => {
    const d = new Date((fixed - 719163) * 86400000);
    return d.toISOString().slice(0, 10);
};
const feast = (year, id, israel = false) => H.feastsOf(year, israel).find((f) => f.id === id);
const WEEKDAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

test('date grégorienne → date hébraïque : des dates connues', () => {
    const cases = [
        [[2026, 9, 12], { year: 5787, month: 'Tishri', day: 1 }],   // Roch Hachana 5787 (un chabbat)
        [[2025, 10, 2], { year: 5786, month: 'Tishri', day: 10 }],  // Yom Kippour 5786
        [[2026, 4, 2], { year: 5786, month: 'Nisan', day: 15 }],    // premier jour de Pessa'h 5786
        [[2025, 12, 15], { year: 5786, month: 'Kislev', day: 25 }], // premier jour de Hanouka
        [[2026, 3, 3], { year: 5786, month: 'Adar', day: 14 }],     // Pourim 5786 (année ordinaire)
        [[2024, 3, 24], { year: 5784, month: 'AdarII', day: 14 }],  // Pourim 5784 (Adar II)
        [[2000, 1, 1], { year: 5760, month: 'Tevet', day: 23 }]
    ];
    cases.forEach(([[y, m, d], want]) => {
        const got = H.gregorianToHebrew(y, m, d);
        assert.equal(got.year, want.year, `${y}-${m}-${d}`);
        assert.equal(got.month, want.month, `${y}-${m}-${d}`);
        assert.equal(got.day, want.day, `${y}-${m}-${d}`);
    });
});

test('date hébraïque → date grégorienne : le contraire, jour de la semaine compris', () => {
    const g = H.hebrewToGregorian(5787, 'Tishri', 1);
    assert.equal(greg(g), '2026-09-12');
    assert.equal(g.weekday, WEEKDAYS.sat);
    assert.equal(greg(H.hebrewToGregorian(5786, 'Nisan', 15)), '2026-04-02');
    assert.equal(greg(H.hebrewToGregorian(5784, 'AdarII', 14)), '2024-03-24');
});

test('dates impossibles : Adar II dans une année ordinaire, le 30 d\'un mois de 29 jours, hors des bornes', () => {
    assert.equal(H.hebrewToGregorian(5786, 'AdarII', 1), null);
    assert.equal(H.hebrewToGregorian(5786, 'Tevet', 30), null);
    assert.equal(H.hebrewToGregorian(5786, 'Nisan', 31), null);
    assert.equal(H.hebrewToGregorian(5786, 'Nisan', 0), null);
    assert.equal(H.hebrewToGregorian(H.HEBREW_MIN - 1, 'Nisan', 1), null);
    assert.equal(H.gregorianToHebrew(2026, 2, 30), null);
    assert.equal(H.gregorianToHebrew(1582, 12, 31), null);
    assert.equal(H.gregorianToHebrew(2401, 1, 1), null);
    assert.notEqual(H.gregorianToHebrew(1583, 1, 1), null);
    assert.notEqual(H.gregorianToHebrew(2400, 12, 31), null);
});

test('aller-retour : chaque jour de la première à la dernière année admise retrouve sa date grégorienne (échantillon tous les 7 jours)', () => {
    const start = H.yearInfo(H.HEBREW_MIN).start, end = H.yearInfo(H.HEBREW_MAX).end;
    for (let f = start; f <= end; f += 7) {
        const h = H.hebrewFromFixed(f);
        assert.ok(h.day >= 1 && h.day <= 30);
        const back = H.hebrewToGregorian(h.year, h.month, h.day);
        assert.ok(back, `année ${h.year} ${h.month} ${h.day}`);
        assert.equal(back.fixed, f);
    }
});

test('les bornes de l\'année hébraïque suivent celles de l\'année grégorienne', () => {
    assert.equal(H.gregorianToHebrew(1583, 1, 1).year, H.HEBREW_MIN - 1);
    assert.equal(H.gregorianToHebrew(2400, 12, 31).year, H.HEBREW_MAX + 1);
    assert.equal(H.yearInfo(H.HEBREW_MIN).start > H.fixedOfGregorian(1583, 1, 1), true);
    assert.equal(H.yearInfo(H.HEBREW_MAX).end < H.fixedOfGregorian(2401, 1, 1), true);
});

test('le cycle de 19 ans : les années 3, 6, 8, 11, 14, 17 et 19 sont embolismiques, et 7 années sur 19 partout', () => {
    for (let y = H.HEBREW_MIN; y <= H.HEBREW_MAX; y++) {
        assert.equal(H.leap(y), H.LEAP_CYCLE_YEARS.includes(H.cycleYear(y)), `année ${y}`);
    }
    assert.deepEqual(H.LEAP_CYCLE_YEARS, [3, 6, 8, 11, 14, 17, 19]);
    for (const start of [5344, 5800]) {
        let n = 0;
        for (let y = start; y < start + 19; y++) if (H.leap(y)) n++;
        assert.equal(n, 7);
    }
    assert.equal(H.cycleYear(5784), 8);     // 5784 (2023-2024) est embolismique : Adar I et Adar II
    assert.equal(H.cycleYear(5787), 11);    // 5787 (2026-2027) aussi : Pourim 2027 est en Adar II
    assert.equal(H.leap(5786), false);
});

test('la durée des années : 353, 354, 355 jours, ou 383, 384, 385 ; Roch Hachana ne tombe jamais un dimanche, un mercredi ou un vendredi', () => {
    for (let y = H.HEBREW_MIN; y <= H.HEBREW_MAX; y++) {
        const info = H.yearInfo(y);
        const allowed = info.leap ? [383, 384, 385] : [353, 354, 355];
        assert.ok(allowed.includes(info.length), `année ${y} : ${info.length}`);
        assert.equal(info.months.length, info.leap ? 13 : 12);
        assert.equal(info.months.reduce((n, m) => n + m.days, 0), info.length);
        assert.ok(![WEEKDAYS.sun, WEEKDAYS.wed, WEEKDAYS.fri].includes(info.newYearWeekday), `Roch Hachana ${y}`);
        assert.equal(info.kind, { 3: 'deficient', 4: 'regular', 5: 'complete' }[info.length % 10]);
    }
});

test('Pessa\'h ne tombe jamais un lundi, un mercredi ou un vendredi (« Lo BaDU Pessa\'h »)', () => {
    for (let y = H.HEBREW_MIN; y <= H.HEBREW_MAX; y++) {
        assert.ok(![WEEKDAYS.mon, WEEKDAYS.wed, WEEKDAYS.fri].includes(feast(y, 'pessah').weekday), `Pessa'h ${y}`);
    }
});

test('les fêtes de l\'année 5786 (2025-2026) tombent aux dates du calendrier', () => {
    const dates = {
        rosh: '2025-09-23', guedalia: '2025-09-25', kippour: '2025-10-02', souccot: '2025-10-07', chemini: '2025-10-14',
        hanouka: '2025-12-15', tevet10: '2025-12-30', tubichvat: '2026-02-02', esther: '2026-03-02', pourim: '2026-03-03', chouchan: '2026-03-04',
        pessah: '2026-04-02', lagbaomer: '2026-05-05', chavouot: '2026-05-22', tamouz17: '2026-07-02', tichabav: '2026-07-23', tubeav: '2026-07-29'
    };
    Object.keys(dates).forEach((id) => assert.equal(fixedToIso(feast(5786, id).fixed), dates[id], id));
});

test('les durées : Roch Hachana 2 jours ; Souccot 7 ; Hanouka 8 ; Pessa\'h 7 en Israël, 8 ailleurs ; Chavouot 1 ou 2 ; Chemini Atséret 1 ou 2', () => {
    assert.equal(feast(5786, 'rosh').days, 2);
    assert.equal(feast(5786, 'souccot').days, 7);
    assert.equal(feast(5786, 'hanouka').days, 8);
    assert.equal(fixedToIso(feast(5786, 'hanouka').last), '2025-12-22');
    assert.equal(feast(5786, 'pessah', true).days, 7);
    assert.equal(feast(5786, 'pessah', false).days, 8);
    assert.equal(fixedToIso(feast(5786, 'pessah', false).last), '2026-04-09');
    assert.equal(feast(5786, 'chavouot', true).days, 1);
    assert.equal(feast(5786, 'chavouot', false).days, 2);
    assert.equal(feast(5786, 'chemini', true).days, 1);
    assert.equal(feast(5786, 'chemini', false).days, 2);
});

test('un jeûne qui tombe un chabbat est reporté au dimanche : le 9 Av 5779 (2019), le 17 Tamouz 5782 (2022), Guédalia 5785 (2024)', () => {
    const tichabav = feast(5779, 'tichabav');
    assert.equal(fixedToIso(tichabav.fixed), '2019-08-11');   // le 9 Av était le samedi 10 août
    assert.equal(tichabav.shifted, true);
    assert.equal(tichabav.weekday, WEEKDAYS.sun);
    const tamouz = feast(5782, 'tamouz17');
    assert.equal(fixedToIso(tamouz.fixed), '2022-07-17');     // le 17 Tamouz était le samedi 16 juillet
    assert.equal(tamouz.shifted, true);
    const guedalia = feast(5785, 'guedalia');
    assert.equal(fixedToIso(guedalia.fixed), '2024-10-06');   // le 3 Tichri était le samedi 5 octobre
    assert.equal(guedalia.shifted, true);
    // Le 9 Av 5785 est un dimanche (3 août 2025) : pas de report.
    assert.equal(fixedToIso(feast(5785, 'tichabav').fixed), '2025-08-03');
    assert.equal(feast(5785, 'tichabav').shifted, false);
    assert.equal(feast(5786, 'tichabav').shifted, false);
});

test('le jeûne d\'Esther tombant un chabbat est avancé au jeudi ; Pourim reste le 14', () => {
    const esther = feast(5784, 'esther');
    assert.equal(fixedToIso(esther.fixed), '2024-03-21');   // le 13 Adar II était le samedi 23 mars
    assert.equal(esther.shifted, true);
    assert.equal(esther.weekday, WEEKDAYS.thu);
    assert.equal(fixedToIso(feast(5784, 'pourim').fixed), '2024-03-24');
    assert.equal(feast(5784, 'pourim').shifted, false);
});

test('Pourim a lieu en Adar II dans une année embolismique ; Pourim Katan (14 Adar I) n\'existe que dans ces années', () => {
    assert.equal(feast(5784, 'pourim').month, 'AdarII');
    assert.equal(feast(5786, 'pourim').month, 'Adar');
    assert.ok(feast(5784, 'pourimkatan'));
    assert.equal(fixedToIso(feast(5784, 'pourimkatan').fixed), '2024-02-23');
    assert.equal(feast(5786, 'pourimkatan'), undefined);
});

test('Yom Haatzmaut : jeudi si le 5 Iyar est un vendredi ou un chabbat, mardi si c\'est un lundi ; Yom HaZikaron la veille', () => {
    // 2025 : 5 Iyar = samedi 3 mai -> jeudi 1er mai ; 2024 : 5 Iyar = lundi 13 mai -> mardi 14 mai ; 2023 : 5 Iyar = mercredi 26 avril.
    assert.equal(fixedToIso(feast(5785, 'atzmaut').fixed), '2025-05-01');
    assert.equal(fixedToIso(feast(5785, 'zikaron').fixed), '2025-04-30');
    assert.equal(fixedToIso(feast(5784, 'atzmaut').fixed), '2024-05-14');
    assert.equal(fixedToIso(feast(5784, 'zikaron').fixed), '2024-05-13');
    assert.equal(fixedToIso(feast(5783, 'atzmaut').fixed), '2023-04-26');
    assert.equal(fixedToIso(feast(5783, 'zikaron').fixed), '2023-04-25');
});

test('Yom HaShoah : le 27 Nisan, avancé au jeudi si c\'est un vendredi, reporté au lundi si c\'est un dimanche', () => {
    for (let y = 5719; y <= 5900; y++) {
        const f = feast(y, 'shoah');
        const base = H.hebrewToGregorian(y, 'Nisan', 27).fixed;
        const wd = H.weekdayOf(base);
        if (wd === WEEKDAYS.fri) assert.equal(f.fixed, base - 1, String(y));
        else if (wd === WEEKDAYS.sun) assert.equal(f.fixed, base + 1, String(y));
        else assert.equal(f.fixed, base, String(y));
        assert.ok(![WEEKDAYS.fri, WEEKDAYS.sat, WEEKDAYS.sun].includes(f.weekday));
    }
});

test('les jours d\'Israël modernes n\'existent qu\'à partir de leur institution (1949, 1951, 1968)', () => {
    assert.equal(feast(5708, 'atzmaut'), undefined);      // 1947-1948
    assert.ok(feast(5709, 'atzmaut'));                    // mai 1949
    assert.equal(feast(5710, 'shoah'), undefined);        // avril 1950
    assert.ok(feast(5711, 'shoah'));                      // avril 1951
    assert.equal(feast(5727, 'yerushalayim'), undefined); // 1967
    assert.ok(feast(5728, 'yerushalayim'));               // 1968
});

test('l\'Omer : le 1er jour est le 16 Nisan, le 33e le 18 Iyar (Lag baOmer), le 49e le 5 Sivan, la veille de Chavouot', () => {
    for (const y of [5784, 5785, 5786, 5787]) {
        const omer = feast(y, 'omer');
        assert.equal(omer.days, 49);
        const first = H.hebrewFromFixed(omer.fixed);
        assert.deepEqual([first.month, first.day], ['Nisan', 16]);
        assert.equal(omer.fixed + 32, feast(y, 'lagbaomer').fixed);
        const last = H.hebrewFromFixed(omer.last);
        assert.deepEqual([last.month, last.day], ['Sivan', 5]);
        assert.equal(omer.last + 1, feast(y, 'chavouot').fixed);
    }
});

test('dayInfo : les fêtes du jour, le numéro de l\'Omer et Roch Hodesh', () => {
    const rh = H.dayInfo(H.fixedOfGregorian(2025, 9, 23), false);
    assert.deepEqual(rh.feasts.map((f) => f.id), ['rosh']);
    assert.equal(rh.roshChodesh, false);   // le 1er Tishri est Roch Hachana, pas un Roch Hodesh ordinaire
    const second = H.dayInfo(H.fixedOfGregorian(2025, 9, 24), false);
    assert.deepEqual(second.feasts.map((f) => f.id), ['rosh']);   // le deuxième jour de Roch Hachana
    const lag = H.dayInfo(H.fixedOfGregorian(2026, 5, 5), false);
    assert.equal(lag.omer, 33);
    assert.deepEqual(lag.feasts.map((f) => f.id), ['lagbaomer']);
    const plain = H.dayInfo(H.fixedOfGregorian(2026, 1, 20), false);
    assert.equal(plain.feasts.length, 0);
    assert.equal(plain.omer, 0);
    // Roch Hodesh = le 1er du mois et, quand le mois a 30 jours, le 30 du mois précédent.
    const thirty = H.dayInfo(H.hebrewToGregorian(5786, 'Kislev', 30).fixed, false);
    assert.equal(thirty.roshChodesh, true);
    const first = H.dayInfo(H.hebrewToGregorian(5786, 'Tevet', 1).fixed, false);
    assert.equal(first.roshChodesh, true);
    // Hanouka couvre huit jours, dont le 1er Tevet.
    assert.ok(first.feasts.some((f) => f.id === 'hanouka'));
});

test('yomTovEve : Roch Hachana (toujours deux jours), Yom Kippour (un jour), et le passage d\'Elloul à Tichri', () => {
    // 29 Elloul 5786 (11 septembre 2026) : la veille de Roch Hachana 5787, qui dure deux jours en Israël comme en diaspora.
    const erevRH = H.fixedOfGregorian(2026, 9, 11);
    assert.equal(H.hebrewFromFixed(erevRH).day, 29);
    assert.equal(H.hebrewFromFixed(erevRH).month, 'Elul');
    const rhIsrael = H.yomTovEve(erevRH, true), rhDiaspora = H.yomTovEve(erevRH, false);
    assert.equal(rhIsrael.id, 'rosh');
    assert.equal(rhIsrael.end - rhIsrael.start, 1);   // deux jours
    assert.deepEqual(rhIsrael, rhDiaspora);
    // Yom Kippour : un seul jour, en Israël comme en diaspora.
    const erevYK = H.fixedOfGregorian(2026, 9, 20);
    const yk = H.yomTovEve(erevYK, true);
    assert.equal(yk.id, 'kippour');
    assert.equal(yk.start, yk.end);
    // Un jour sans fête le lendemain : aucun segment.
    assert.equal(H.yomTovEve(H.fixedOfGregorian(2026, 1, 20), false), null);
});

test('yomTovEve : Souccot et Pessa\'h ont du \'Hol HaMoed (un jour de Yom Tov de plus en diaspora, au début et, pour Pessa\'h, à la fin)', () => {
    // Souccot (15 Tichri) : un jour de Yom Tov en Israël, deux en diaspora ; le reste (jusqu'au 21) est du 'Hol HaMoed, sans case.
    const erevSouccot = H.fixedOfGregorian(2026, 9, 25);
    const sIsrael = H.yomTovEve(erevSouccot, true), sDiaspora = H.yomTovEve(erevSouccot, false);
    assert.equal(sIsrael.end - sIsrael.start, 0);
    assert.equal(sDiaspora.end - sDiaspora.start, 1);
    assert.equal(H.yomTovEve(erevSouccot + 1, true), null);   // le 2e jour (Hol HaMoed en Israël) n'est pas une veille de Yom Tov
    // Pessa'h (5786) : deux segments de Yom Tov, au début et à la fin de la fête, séparés par le 'Hol HaMoed.
    const segmentsIsrael = H.yomTovOfYear(5786, true).filter((s) => s.id === 'pessah');
    const segmentsDiaspora = H.yomTovOfYear(5786, false).filter((s) => s.id === 'pessah');
    assert.equal(segmentsIsrael.length, 2);
    assert.equal(segmentsDiaspora.length, 2);
    assert.equal(segmentsIsrael[0].end - segmentsIsrael[0].start, 0);
    assert.equal(segmentsIsrael[1].end - segmentsIsrael[1].start, 0);
    assert.equal(segmentsDiaspora[0].end - segmentsDiaspora[0].start, 1);
    assert.equal(segmentsDiaspora[1].end - segmentsDiaspora[1].start, 1);
    assert.equal(segmentsIsrael[1].start - segmentsIsrael[0].start, 6);     // 1er puis 7e jour
    assert.equal(segmentsDiaspora[1].start - segmentsDiaspora[0].start, 6); // 1er-2e puis 7e-8e jour
});

test('isCholHamoed : Yom Tov et \'Hol HaMoed, jour par jour, pour Souccot (diaspora) et Pessa\'h (Israël)', () => {
    // Souccot 5787, en diaspora : 15-16 Tichri Yom Tov, 17-21 'Hol HaMoed, 22 (Chemini Atséret) de nouveau Yom Tov (une autre fête).
    const souccot = feast(5787, 'souccot', false);
    for (let d = souccot.fixed; d <= souccot.last; d++) {
        const expected = d > souccot.fixed + 1;   // Yom Tov les deux premiers jours seulement
        assert.equal(H.isCholHamoed(souccot, false, d), expected, 'Souccot, jour ' + (d - souccot.fixed + 1));
    }
    // Pessa'h 5786, en Israël : 1er jour Yom Tov, 2-6 'Hol HaMoed, 7e jour de nouveau Yom Tov.
    const pessah = feast(5786, 'pessah', true);
    for (let d = pessah.fixed; d <= pessah.last; d++) {
        const expected = d !== pessah.fixed && d !== pessah.last;
        assert.equal(H.isCholHamoed(pessah, true, d), expected, 'Pessa\'h, jour ' + (d - pessah.fixed + 1));
    }
    // Une fête sans 'Hol HaMoed (Roch Hachana) : jamais du 'Hol HaMoed.
    const rosh = feast(5787, 'rosh', false);
    assert.equal(H.isCholHamoed(rosh, false, rosh.fixed), false);
    assert.equal(H.isCholHamoed(rosh, false, rosh.last), false);
    // Une fête qui n'est pas 'moed' (Hanouka) : jamais du 'Hol HaMoed, par définition.
    const hanouka = feast(5787, 'hanouka', false);
    assert.equal(H.isCholHamoed(hanouka, false, hanouka.fixed), false);
});

test('les nombres en lettres hébraïques : 5787 → תשפ״ז, 25 → כ״ה, 15 → ט״ו, 16 → ט״ז, 30 → ל׳, 1 → א׳, 400 → ת׳', () => {
    assert.equal(H.hebrewNumeral(5787), 'תשפ״ז');
    assert.equal(H.hebrewNumeral(5784), 'תשפ״ד');
    assert.equal(H.hebrewNumeral(25), 'כ״ה');
    assert.equal(H.hebrewNumeral(15), 'ט״ו');
    assert.equal(H.hebrewNumeral(16), 'ט״ז');
    assert.equal(H.hebrewNumeral(30), 'ל׳');
    assert.equal(H.hebrewNumeral(1), 'א׳');
    assert.equal(H.hebrewNumeral(400), 'ת׳');
    assert.equal(H.hebrewNumeral(800), 'ת״ת');
    assert.equal(H.hebrewNumeral(0), '');
});

test('les noms de mois : Adar devient Adar I dans une année embolismique', () => {
    assert.equal(H.monthLabelId(5784, 'Adar'), 'AdarI');
    assert.equal(H.monthLabelId(5784, 'AdarII'), 'AdarII');
    assert.equal(H.monthLabelId(5786, 'Adar'), 'Adar');
    assert.equal(H.monthLabelId(5786, 'Nisan'), 'Nisan');
    assert.equal(H.monthHebrew(5784, 'Adar'), 'אדר א׳');
    assert.equal(H.monthHebrew(5786, 'Adar'), 'אדר');
    assert.equal(H.monthHebrew(5784, 'AdarII'), 'אדר ב׳');
    assert.equal(H.MONTHS.length, 13);
    assert.equal(H.MONTHS[0].id, 'Nisan');   // « le premier des mois » (Exode 12:2)
    H.MONTHS.forEach((m) => assert.ok(m.he.length > 0));
    H.monthsOf(5784).forEach((m) => assert.ok(H.monthData(m.id)));
});

test('le jeûne du 10 Tévet ne tombe jamais un chabbat, donc n\'est jamais déplacé', () => {
    for (let y = H.HEBREW_MIN; y <= H.HEBREW_MAX; y++) {
        const f = feast(y, 'tevet10');
        assert.notEqual(f.weekday, WEEKDAYS.sat, `10 Tévet ${y}`);
        assert.equal(f.shifted, false);
    }
});

test('Yom Kippour ne tombe jamais un vendredi ou un dimanche, Hocha\'ana Raba jamais un chabbat (les raisons de « Lo ADU Rosh »)', () => {
    for (let y = H.HEBREW_MIN; y <= H.HEBREW_MAX; y++) {
        assert.ok(![WEEKDAYS.fri, WEEKDAYS.sun].includes(feast(y, 'kippour').weekday), `Yom Kippour ${y}`);
        const hoshanaRaba = feast(y, 'souccot').last;   // le 21 Tichri
        assert.notEqual(H.weekdayOf(hoshanaRaba), WEEKDAYS.sat, `Hocha'ana Raba ${y}`);
    }
});
