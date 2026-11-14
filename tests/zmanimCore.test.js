// Les zmanim (js/zmanimCore.js) : des valeurs de référence relevées dans CalJ (Marseille, 11 et 12 novembre 2026), puis des invariants
// et des cas limites (hémisphère sud, nuit blanche, ligne de changement de date, heure d'été).

const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const Z = require('../js/zmanimCore.js');
const CY = require('../js/calendarYearCore.js');
const HC = require('../js/hebrewCalendarCore.js');

const MARSEILLE = { lat: 43.275, lon: 5.395, elevation: 0, tz: 'Europe/Paris' };
const hhmm = (ms, tz) => Z.formatTime(ms, tz);
const minutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
const near = (got, want, tolerance, label) => assert.ok(Math.abs(minutes(got) - minutes(want)) <= tolerance, `${label} : ${got} au lieu de ${want} (±${tolerance} min)`);

test('Marseille, 11 et 12 novembre 2026 : les horaires retombent à une minute près de ceux de CalJ', () => {
    const ref = {
        11: { alot: '05:59', misheyakir: '06:27', netz: '07:26', shemaMa: '09:10', shemaGra: '09:54', tefilaMa: '10:14', tefilaGra: '10:43', chatzot: '12:22', minchaGedola: '12:52', minchaKetana: '15:15', plag: '16:17', shkia: '17:18', tzeit: '17:55', rabbenuTam: '18:46', chatzotLayla: '00:22' },
        12: { alot: '06:00', misheyakir: '06:29', netz: '07:28', shemaMa: '09:11', shemaGra: '09:55', tefilaMa: '10:15', tefilaGra: '10:44', chatzot: '12:23', minchaGedola: '12:53', minchaKetana: '15:15', plag: '16:16', shkia: '17:17', tzeit: '17:54', rabbenuTam: '18:45', chatzotLayla: '00:23' }
    };
    [11, 12].forEach((day) => {
        const z = Z.zmanim(MARSEILLE, 2026, 11, day);
        Object.keys(ref[day]).forEach((key) => near(hhmm(Z.rounded(z, key), MARSEILLE.tz), ref[day][key], 1, `${key} le ${day}`));
        assert.equal(Z.formatDuration(z.shaaGra), '0:49');
        assert.equal(Z.formatDuration(z.shaaMa), '1:03');
    });
});

test('Chabbat Toldot à Marseille : bougies 16:58 (18 min), fin 18:01', () => {
    const s = Z.shabbatOf(MARSEILLE, 2026, 11, 12);
    assert.deepEqual(s.friday, { year: 2026, month: 11, day: 13 });
    assert.deepEqual(s.saturday, { year: 2026, month: 11, day: 14 });
    assert.equal(hhmm(s.candles, MARSEILLE.tz), '16:58');
    assert.equal(hhmm(s.havdalah, MARSEILLE.tz), '18:01');
    // un samedi donne le même Chabbat
    assert.deepEqual(Z.shabbatOf(MARSEILLE, 2026, 11, 14).friday, s.friday);
});

test('yomTovTimes : un jour (Yom Kippour) et deux jours (Roch Hachana, diaspora)', () => {
    const yk = HC.yomTovEve(HC.fixedOfGregorian(2026, 9, 20), true);
    const ykTimes = Z.yomTovTimes(MARSEILLE, yk.start, yk.end);
    assert.equal(ykTimes.days, 1);
    assert.equal(ykTimes.exit1, undefined);
    assert.ok(ykTimes.candles1 < ykTimes.exit);
    const rh = HC.yomTovEve(HC.fixedOfGregorian(2026, 9, 11), false);
    const rhTimes = Z.yomTovTimes(MARSEILLE, rh.start, rh.end);
    assert.equal(rhTimes.days, 2);
    // le 2e allumage, depuis une flamme existante, a lieu au même instant que la sortie intermédiaire du 1er jour.
    assert.equal(rhTimes.candles2, rhTimes.exit1);
    assert.ok(rhTimes.candles1 < rhTimes.exit1 && rhTimes.exit1 < rhTimes.exit);
});

test('les horaires d\'un jour sont dans l\'ordre de la journée, en hiver comme en été, sous plusieurs latitudes', () => {
    const places = [
        MARSEILLE, { lat: 31.778, lon: 35.235, elevation: 754, tz: 'Asia/Jerusalem' }, { lat: 40.713, lon: -74.006, elevation: 10, tz: 'America/New_York' },
        { lat: -33.87, lon: 151.21, elevation: 0, tz: 'Australia/Sydney' }, { lat: 0, lon: 36.8, elevation: 1795, tz: 'Africa/Nairobi' }, { lat: 55.75, lon: 37.62, elevation: 150, tz: 'Europe/Moscow' }
    ];
    const order = ['alot', 'misheyakir', 'netz', 'shemaMa', 'shemaGra', 'tefilaMa', 'tefilaGra', 'chatzot', 'minchaGedola', 'minchaKetana', 'plag', 'shkia', 'tzeit', 'rabbenuTam'];
    places.forEach((p) => [[2026, 1, 15], [2026, 3, 20], [2026, 6, 21], [2026, 12, 21]].forEach(([y, m, d]) => {
        const z = Z.zmanim(p, y, m, d);
        // Au-dessus de 50° de latitude, l'aube et la nuit de 16,1° n'existent pas en été : null, et l'ordre ne porte que sur les horaires qui existent.
        const chain = ['alot', 'misheyakir', 'netz', 'shemaGra', 'tefilaGra', 'chatzot', 'minchaGedola', 'minchaKetana', 'plag', 'shkia', 'tzeit', 'rabbenuTam'].filter((k) => z[k] !== null);
        for (let i = 1; i < chain.length; i++) assert.ok(z[chain[i]] > z[chain[i - 1]], `${p.tz} ${y}-${m}-${d} : ${chain[i - 1]} puis ${chain[i]}`);
        if (z.shemaMa !== null) assert.ok(z.shemaMa < z.shemaGra && z.tefilaMa < z.tefilaGra, `${p.tz} ${y}-${m}-${d} : Magen Avraham avant le Gra`);
        if (Math.abs(p.lat) < 50) assert.ok(order.every((k) => z[k] !== null), `${p.tz} ${y}-${m}-${d} : un horaire manque`);
        // la durée d'une heure zmanit est celle d'un douzième de jour
        assert.ok(Math.abs(z.shaaGra - (z.shkia - z.netz) / 12 / 60000) < 0.5 || p.elevation > 0);
    }));
});

test('les horaires tombent le bon jour civil du lieu, même loin du fuseau « naturel » (Kiritimati, Tokyo, Honolulu)', () => {
    [{ lat: 1.87, lon: -157.4, tz: 'Pacific/Kiritimati' }, { lat: 35.68, lon: 139.69, tz: 'Asia/Tokyo' }, { lat: 21.3, lon: -157.86, tz: 'Pacific/Honolulu' }, { lat: 39.9, lon: 116.4, tz: 'Asia/Shanghai' }, { lat: 39.5, lon: 76, tz: 'Asia/Shanghai' }]
        .forEach((p) => {
            const place = Object.assign({ elevation: 0 }, p);
            const z = Z.zmanim(place, 2026, 5, 10);
            const day = Z.civilDateOf(p.tz, z.chatzot);
            assert.deepEqual(day, { year: 2026, month: 5, day: 10 }, p.tz);
            const hour = Number(hhmm(z.chatzot, p.tz).slice(0, 2));
            assert.ok(hour >= 10 && hour <= 14, `${p.tz} : midi solaire à ${hhmm(z.chatzot, p.tz)}`);
        });
});

test('heure d\'été : le jour du changement, les horaires suivent la nouvelle heure', () => {
    const before = Z.zmanim(MARSEILLE, 2026, 3, 28);   // veille du passage à l'heure d'été
    const after = Z.zmanim(MARSEILLE, 2026, 3, 29);
    const diff = minutes(hhmm(after.netz, MARSEILLE.tz)) - minutes(hhmm(before.netz, MARSEILLE.tz));
    assert.ok(diff > 55 && diff < 65, `le lever avance d'environ une heure sur l'horloge (${diff} min)`);
    assert.equal(Z.tzOffsetMs('Europe/Paris', Date.UTC(2026, 6, 1)), 2 * 3600000);
    assert.equal(Z.tzOffsetMs('Europe/Paris', Date.UTC(2026, 0, 1)), 3600000);
});

test('latitudes extrêmes : un horaire impossible vaut null, jamais une heure inventée', () => {
    const tromso = { lat: 69.65, lon: 18.96, elevation: 0, tz: 'Europe/Oslo' };
    const summer = Z.zmanim(tromso, 2026, 6, 21);
    assert.equal(summer.netz, null);                    // soleil de minuit
    assert.equal(summer.shkia, null);
    assert.equal(summer.shemaGra, null);
    assert.equal(summer.candles, null);
    const winter = Z.zmanim(tromso, 2026, 12, 21);
    assert.equal(winter.netz, null);                    // nuit polaire
    // à 60° N en juin, le soleil se couche mais l'aube de 16,1° n'existe pas
    const oslo = Z.zmanim({ lat: 59.91, lon: 10.75, elevation: 0, tz: 'Europe/Oslo' }, 2026, 6, 21);
    assert.notEqual(oslo.netz, null);
    assert.equal(oslo.alot, null);
    assert.equal(oslo.shemaMa, null);
    assert.equal(Z.formatTime(oslo.alot, 'Europe/Oslo'), '—');
});

test('l\'altitude du lieu avance le lever visible et retarde le coucher visible, mais pas les heures zmaniyot', () => {
    const sea = Z.zmanim({ lat: 31.778, lon: 35.235, elevation: 0, tz: 'Asia/Jerusalem' }, 2026, 3, 20);
    const high = Z.zmanim({ lat: 31.778, lon: 35.235, elevation: 800, tz: 'Asia/Jerusalem' }, 2026, 3, 20);
    assert.ok(high.netz < sea.netz && high.shkia > sea.shkia);
    assert.equal(high.shemaGra, sea.shemaGra);
    assert.equal(high.chatzot, sea.chatzot);
});

test('bougies : Jérusalem 40 min, Haïfa 30, ailleurs en Israël 20, diaspora 18, ou une valeur choisie', () => {
    assert.equal(Z.candleMinutes({ lat: 31.778, lon: 35.235 }, 'auto'), 40);
    assert.equal(Z.candleMinutes({ lat: 32.794, lon: 34.99 }, 'auto'), 30);
    assert.equal(Z.candleMinutes({ lat: 32.08, lon: 34.78 }, 'auto'), 20);   // Tel-Aviv
    assert.equal(Z.candleMinutes(MARSEILLE, 'auto'), 18);
    assert.equal(Z.candleMinutes(MARSEILLE, 22), 22);
    const z = Z.zmanim(MARSEILLE, 2026, 11, 13, { candles: 30 });
    assert.equal(Math.round((z.shkia - z.candles) / 60000), 30);
});

test('les opinions changent les horaires dans le bon sens', () => {
    const base = Z.zmanim(MARSEILLE, 2026, 11, 11);
    const m72 = Z.zmanim(MARSEILLE, 2026, 11, 11, { dawn: 'min72' });
    assert.equal(base.netz - m72.alot, 72 * 60000);
    assert.ok(base.alot < m72.alot, 'l\'aube à 16,1° est plus tôt, en novembre à Marseille, que 72 minutes avant le lever');
    const half = Z.zmanim(MARSEILLE, 2026, 11, 11, { guedola: 'halfHour' });
    assert.equal(Math.round((half.minchaGedola - half.chatzot) / 60000), 25);
    assert.equal(Math.round((base.minchaGedola - base.chatzot) / 60000), 30);
    assert.ok(Z.zmanim(MARSEILLE, 2026, 11, 11, { havdalah: 'min72' }).havdalah > base.havdalah);
    assert.ok(Z.zmanim(MARSEILLE, 2026, 11, 11, { misheyakir: 'deg102' }).misheyakir > base.misheyakir);
});

test('arrondi à la minute : prudent (vers le bas ce qui est une limite, vers le haut ce qui est un début)', () => {
    const t = Date.UTC(2026, 0, 1, 10, 0, 30);
    assert.equal(Z.roundMinute(t, 'floor'), Date.UTC(2026, 0, 1, 10, 0, 0));
    assert.equal(Z.roundMinute(t, 'ceil'), Date.UTC(2026, 0, 1, 10, 1, 0));
    assert.equal(Z.roundMinute(null, 'ceil'), null);
    const z = Z.zmanim(MARSEILLE, 2026, 11, 11);
    assert.ok(Z.rounded(z, 'shemaGra') <= z.shemaGra, 'une limite n\'est jamais repoussée');
    assert.ok(Z.rounded(z, 'netz') >= z.netz, 'un début n\'est jamais avancé');
    assert.ok(Z.rounded(z, 'candles') <= z.candles);
    assert.equal(Z.formatDuration(49.33), '0:49');
    assert.equal(Z.formatDuration(125), '2:05');
});

test('fuseaux : validation d\'une saisie', () => {
    assert.ok(Z.isValidTimeZone('Europe/Paris'));
    assert.ok(Z.isValidTimeZone('Pacific/Kiritimati'));
    assert.ok(!Z.isValidTimeZone('Mars/Olympus'));
    assert.ok(!Z.isValidTimeZone(''));
    assert.ok(!Z.isValidTimeZone(null));
});

// --- Daf Yomi ---------------------------------------------------------------------------------------------------------------------
test('Daf Yomi : le cycle compte 2 711 jours, du 5 janvier 2020 au 7 juin 2027', () => {
    assert.equal(Z.DAF_CYCLE_LENGTH, 2711);
    const start = CY.gregorianToFixed(2020, 1, 5);
    assert.equal(Z.dafYomi(start).masechet, 'Berakhot');
    assert.equal(Z.dafYomi(start).daf, 2);
    const last = Z.dafYomi(start + 2710);
    assert.equal(last.masechet, 'Nidda');
    assert.equal(last.daf, 73);
    assert.deepEqual(CY.fixedToGregorian(start + 2710), { year: 2027, month: 6, day: 7 });
    const next = Z.dafYomi(start + 2711);
    assert.equal(next.masechet, 'Berakhot');
    assert.equal(next.cycle, 15);
    assert.equal(Z.dafYomi(start - 1), null);
});

test('Daf Yomi : Békhorot 54 le 11 novembre 2026, 55 le 12 (relevé dans CalJ), et la fin du traité à 7 puis 6 jours', () => {
    const a = Z.dafYomi(CY.gregorianToFixed(2026, 11, 11));
    const b = Z.dafYomi(CY.gregorianToFixed(2026, 11, 12));
    assert.equal(a.masechet, 'Békhorot'); assert.equal(a.daf, 54); assert.equal(a.daysLeft, 7);
    assert.equal(b.daf, 55); assert.equal(b.daysLeft, 6);
    assert.equal(a.he, 'בכורות');
});

test('Daf Yomi : chaque jour du cycle a une page, sans trou ni doublon de traité', () => {
    const start = CY.gregorianToFixed(2020, 1, 5);
    let previous = null;
    for (let i = 0; i < 2711; i++) {
        const d = Z.dafYomi(start + i);
        assert.ok(d && d.daf >= 2 && d.daf <= d.last, `jour ${i}`);
        if (previous && previous.id === d.id) assert.equal(d.daf, previous.daf + 1, `jour ${i}`);
        else if (previous) { assert.equal(d.id, previous.id + 1); assert.equal(previous.daysLeft, 0); }
        previous = d;
    }
});

// --- Téhilim, Tahanoun, molad ----------------------------------------------------------------------------------------------------
test('Téhilim du mois : les 150 psaumes sont lus une fois, dans l\'ordre', () => {
    let next = 1;
    Z.TEHILIM_DAYS.forEach((range, i) => {
        if (range.length === 2) { assert.equal(range[0], next, `jour ${i + 1}`); next = range[1] + 1; }
        else if (range[1] === 1) { assert.equal(range[0], next); assert.equal(range[2], 96); }
        else { assert.equal(range[1], 97); assert.equal(range[2], 176); next = 120; }
    });
    assert.equal(next, 151);
    assert.deepEqual(Z.tehilimOfDay(1, 30), [1, 9]);
    assert.deepEqual(Z.tehilimOfDay(30, 30), [145, 150]);
    assert.deepEqual(Z.tehilimOfDay(29, 29), [140, 150], 'un mois de 29 jours réunit les jours 29 et 30');
    assert.deepEqual(Z.tehilimOfDay(29, 30), [140, 144]);
});

test('Tahanoun : Roch Hodesh, Nisan, Hanouka, Pourim, Souccot… sans ; un jour ordinaire avec', () => {
    const f = (y, m, d) => CY.gregorianToFixed(y, m, d);
    assert.equal(Z.noTachanun(f(2026, 11, 11), false), true);    // 1 Kislev, Roch Hodesh (CalJ : « Sans Tahanoun »)
    assert.equal(Z.noTachanun(f(2026, 11, 10), false), true);    // 30 Heshvan, premier jour de Roch Hodesh
    assert.equal(Z.noTachanun(f(2026, 11, 12), false), false);   // 2 Kislev (CalJ : « Avec Tahanoun »)
    assert.equal(Z.noTachanun(f(2026, 12, 7), false), true);     // Hanouka (3e jour)
    assert.equal(Z.noTachanun(f(2026, 4, 15), false), true);     // Nisan
    assert.equal(Z.noTachanun(f(2026, 3, 3), false), true);      // Pourim 5786
    assert.equal(Z.noTachanun(f(2026, 5, 5), false), true);      // Lag baOmer 5786 (18 Iyar)
    assert.equal(Z.noTachanun(f(2026, 6, 2), false), false);     // une semaine de Sivan après le 12 ? 16 Sivan : avec
    assert.equal(Z.noTachanun(f(2026, 9, 28), false), true);     // Souccot
    assert.equal(Z.noTachanun(f(2026, 10, 5), false), true);     // Isrou 'Hag en diaspora (24 Tishri)
    assert.equal(Z.noTachanun(f(2026, 10, 5), true), false);     // ... mais pas en Israël
    assert.equal(Z.noTachanun(f(2026, 11, 14), false), true);    // un chabbat
});

test('Hanouka : le dernier jour sans Tahanoun est le 2 Tevet, ou le 3 quand Kislev a 29 jours', () => {
    for (let year = 5780; year <= 5800; year++) {
        const kislev = HC.monthsOf(year).filter((m) => m.id === 'Kislev')[0].days;
        const lastDay = kislev === 30 ? 2 : 3;
        const tevet = (d) => CY.hebrewToFixed(year, 'Tevet', d);
        const weekdayOk = (d) => HC.weekdayOf(tevet(d)) !== 6;
        if (weekdayOk(lastDay)) assert.ok(Z.noTachanun(tevet(lastDay), false), `${year}`);
        if (weekdayOk(lastDay + 1) && lastDay + 1 !== 30) assert.ok(!Z.noTachanun(tevet(lastDay + 1), false), `${year} : le lendemain`);
    }
});

test('molad : toujours la veille ou le jour de Roch Hachana, jusqu\'à deux jours avant (reports du calendrier)', () => {
    for (let year = 5700; year <= 5900; year++) {
        const molad = Z.moladOf(year, 'Tishri');
        const day = Math.floor((molad + 35.2354 * 240000) / 86400000) + 719163;
        const rosh = CY.hebrewToFixed(year, 'Tishri', 1);
        assert.ok(rosh >= day && rosh <= day + 2, `${year}`);
    }
    // le molad de Kislev 5787 : lundi 9 novembre 2026, vers 22 h 27 (temps de Jérusalem)
    const molad = Z.moladOf(5787, 'Kislev');
    const jerusalem = new Date(molad + 35.2354 * 240000);
    assert.equal(jerusalem.toISOString().slice(0, 10), '2026-11-09');
    assert.equal(jerusalem.getUTCHours(), 22);
    assert.equal(jerusalem.getUTCMinutes(), 27);
});

test('molad : deux mois consécutifs sont séparés d\'un mois moyen (29 j 12 h 44 min 3 s)', () => {
    const a = Z.moladOf(5787, 'Heshvan'), b = Z.moladOf(5787, 'Kislev');
    const month = 29 * 86400000 + 12 * 3600000 + 44 * 60000 + 3333;
    assert.ok(Math.abs((b - a) - month) < 2000);
    // une année embolismique (5784) a deux Adar
    assert.ok(Z.moladOf(5784, 'AdarII') > Z.moladOf(5784, 'Adar'));
});

test('Birkat haLevana (7 jours) : du 16 au 23 novembre 2026 à Marseille, comme dans CalJ ; avec 3 jours, dès le 12', () => {
    const w7 = Z.levanaWindow(5787, 'Kislev', 7);
    assert.deepEqual(Z.levanaEvenings(MARSEILLE, w7), { first: { year: 2026, month: 11, day: 16 }, last: { year: 2026, month: 11, day: 23 } });
    const w3 = Z.levanaWindow(5787, 'Kislev', 3);
    assert.deepEqual(Z.levanaEvenings(MARSEILLE, w3).first, { year: 2026, month: 11, day: 12 });
    assert.ok(Math.abs((w7.end - w7.molad) - (29 * 86400000 + 12 * 3600000 + 793 * 3333.3333) / 2) < 1000, 'la mi-mois est la moitié du mois moyen');
});

// --- Les lieux ------------------------------------------------------------------------------------------------------------------------
test('lieux : une position invalide est refusée, une position valide est nettoyée', () => {
    assert.equal(Z.normalizePlace(null), null);
    assert.equal(Z.normalizePlace({ lat: 95, lon: 0, tz: 'Europe/Paris' }), null);
    assert.equal(Z.normalizePlace({ lat: 10, lon: 200, tz: 'Europe/Paris' }), null);
    assert.equal(Z.normalizePlace({ lat: 'abc', lon: 0, tz: 'Europe/Paris' }), null);
    assert.equal(Z.normalizePlace({ lat: 10, lon: 10, tz: 'Nowhere/Land' }), null);
    const ok = Z.normalizePlace({ name: 'Marseille', lat: '43.3', lon: '5.4', elevation: -5, tz: 'Europe/Paris' });
    assert.deepEqual(ok, { name: 'Marseille', lat: 43.3, lon: 5.4, elevation: 0, tz: 'Europe/Paris' });
    assert.equal(Z.normalizePlace({ lat: 1, lon: 1, elevation: 99999, tz: 'UTC' }).elevation, 9000);
});

test('géocodage : la réponse du service devient des lieux, et ignore les résultats inutilisables', () => {
    const answer = {
        results: [
            { id: 1, name: 'York', latitude: 53.95, longitude: -1.08, elevation: 17, timezone: 'Europe/London', country: 'Angleterre', admin1: 'York' },
            { id: 2, name: 'York', latitude: -31.89, longitude: 116.77, timezone: 'Australia/Perth', country: 'Australie', admin1: 'Australie-Occidentale' },
            { id: 3, name: 'Sans fuseau', latitude: 1, longitude: 1, country: 'X' }
        ]
    };
    const out = Z.parseGeocoding(answer);
    assert.equal(out.length, 2);
    assert.equal(out[0].place.tz, 'Europe/London');
    assert.equal(out[0].detail, 'Angleterre');
    assert.equal(out[1].detail, 'Australie-Occidentale, Australie');
    assert.deepEqual(Z.parseGeocoding({}), []);
    assert.deepEqual(Z.parseGeocoding(null), []);
    // le lieu trouvé donne des horaires
    assert.ok(Z.zmanim(out[1].place, 2026, 11, 11).netz > 0);
    assert.ok(Z.sameSpot(out[0].place, { lat: 53.951, lon: -1.081 }));
});

// --- Les hilloulot ----------------------------------------------------------------------------------------------------------------------
const HILLOULOT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'hilloulot', 'hilloulot.json'), 'utf8')).entries;

test('hilloulot : les données sont complètes, uniques, et chaque date documentée a été vérifiée', () => {
    const MONTHS = ['Tishri', 'Heshvan', 'Kislev', 'Tevet', 'Shevat', 'Adar', 'AdarII', 'Nisan', 'Iyar', 'Sivan', 'Tamuz', 'Av', 'Elul'];
    const ids = new Set();
    assert.ok(HILLOULOT.length >= 40);
    HILLOULOT.forEach((e) => {
        assert.ok(!ids.has(e.id), 'doublon ' + e.id);
        ids.add(e.id);
        assert.ok(MONTHS.includes(e.month), e.id);
        assert.ok(e.day >= 1 && e.day <= 29, e.id + ' : jour');
        assert.ok(/[א-ת]/.test(e.he) && e.fr && e.bio, e.id);
        assert.ok(e.kind === 'documente' || e.kind === 'tradition', e.id);
        if (e.kind === 'documente') {
            assert.ok(/^Q\d+$/.test(e.qid), e.id + ' : Wikidata');
            assert.ok(e.year > 4000 && e.gregYear > 900 && /Wikidata/.test(e.check), e.id);
            // la date hébraïque annoncée existe bien dans l'année annoncée
            const hy = CY.hebrewToFixed(e.year, e.month === 'AdarII' && !CY.hebrewLeap(e.year) ? 'Adar' : e.month, e.day);
            assert.ok(Number.isFinite(hy), e.id);
            if (e.month === 'AdarII') assert.ok(CY.hebrewLeap(e.year), e.id + ' : Adar II dans une année ordinaire');
        } else {
            assert.equal(e.year, null);
            assert.equal(e.check, 'tradition');
        }
    });
});

test('hilloulot : des dates connues (année hébraïque, jour, mois) donnent bien le jour grégorien du décès', () => {
    const by = (id) => HILLOULOT.find((e) => e.id === id);
    // Le Rebbe de Loubavitch, mort le 12 juin 1994 : 3 Tamouz 5754 (grégorien)
    assert.equal(CY.hebrewToFixed(by('rebbe').year, by('rebbe').month, by('rebbe').day), CY.gregorianToFixed(1994, 6, 12));
    assert.equal(CY.hebrewToFixed(by('rav-ovadia').year, 'Heshvan', 3), CY.gregorianToFixed(2013, 10, 7));
    assert.equal(CY.hebrewToFixed(by('gaon-vilna').year, 'Tishri', 19), CY.gregorianToFixed(1797, 10, 9));
    assert.equal(by('rachbi').month + by('rachbi').day, 'Iyar18');
});

test('hilloulot : le jour hébraïque donne les maîtres du jour', () => {
    const on = (y, m, d) => Z.hilloulotFor(HILLOULOT, HC.gregorianToHebrew(y, m, d)).map((e) => e.id);
    // 3 Tamouz 5786 = 18 juin 2026
    const hd = HC.gregorianToHebrew(2026, 6, 18);
    assert.equal(hd.month + hd.day, 'Tamuz3');
    assert.ok(on(2026, 6, 18).includes('rebbe'));
    assert.ok(on(2026, 5, 5).includes('rachbi'));                // Lag baOmer 5786 : 18 Iyar
    assert.ok(on(2026, 7, 14).includes('rashi'));                // 29 Tamouz 5786
    assert.ok(!on(2026, 7, 15).includes('rashi'));
    assert.deepEqual(on(2026, 11, 11), []);                      // 1 Kislev : aucun maître dans la liste
    assert.deepEqual(Z.hilloulotFor(null, hd), []);
});

test('hilloulot : Adar et Adar II — une année embolismique commémore en Adar II, une année ordinaire en Adar', () => {
    const entries = [{ id: 'a', month: 'Adar', day: 13 }, { id: 'b', month: 'AdarII', day: 13 }, { id: 'c', month: 'Nisan', day: 13 }];
    const leapYear = 5787, plainYear = 5786;
    assert.ok(HC.leap(leapYear) && !HC.leap(plainYear));
    const ids = (h) => Z.hilloulotFor(entries, h).map((e) => e.id).join('');
    assert.equal(ids({ year: leapYear, month: 'AdarII', day: 13 }), 'ab');
    assert.equal(ids({ year: leapYear, month: 'Adar', day: 13 }), '');           // Adar I : rien
    assert.equal(ids({ year: plainYear, month: 'Adar', day: 13 }), 'ab');
    assert.equal(ids({ year: plainYear, month: 'Nisan', day: 13 }), 'c');
});

// --- Les opinions de CalJ (Rav Posen / Rav Ovadia Yossef / Otsrot Yérouchalayim) -----------------------------------------------------
test('opinions de Rav Ovadia Yossef : les minutes « proportionnelles » sont des minutes zmaniyot (1,2 heure zmanit = 72 min)', () => {
    const base = Z.zmanim(MARSEILLE, 2026, 11, 11);
    const gra = base.shaaGra * 60000;                                  // une heure zmanit, en ms
    const ov = Z.zmanim(MARSEILLE, 2026, 11, 11, { dawn: 'prop72', rabbenuTam: 'prop72', tzeit: 'zm135', misheyakir: 'alot6', maBasis: 'prop72' });
    assert.ok(Math.abs((base.netz - ov.alot) - 1.2 * gra) < 1000, 'aube : 72 minutes zmaniyot avant le lever');
    assert.ok(Math.abs((ov.rabbenuTam - base.shkia) - 1.2 * gra) < 1000, 'Rabénou Tam : 72 minutes zmaniyot après le coucher');
    assert.ok(Math.abs((ov.tzeit - base.shkia) - 13.5 / 60 * gra) < 1000, 'étoiles : 13,5 minutes zmaniyot après le coucher');
    assert.ok(Math.abs((ov.misheyakir - ov.alot) - 6 / 60 * gra) < 1000, 'téfilin : 6 minutes zmaniyot après l\'aube');
    // en hiver, une minute zmaniyot est plus courte qu'une minute fixe : l'aube est plus tard que 72 minutes fixes avant le lever
    const fixed = Z.zmanim(MARSEILLE, 2026, 11, 11, { dawn: 'min72' });
    assert.ok(ov.alot > fixed.alot);
    // en été, c'est l'inverse
    const juin = Z.zmanim(MARSEILLE, 2026, 6, 21, { dawn: 'prop72' }), juinFixe = Z.zmanim(MARSEILLE, 2026, 6, 21, { dawn: 'min72' });
    assert.ok(juin.alot < juinFixe.alot);
    // Chéma de Magen Avraham : avec l'aube de Rav Ovadia, 3 heures de 1,2 fois le jour du Gra : lever + 2,4 heures zmaniyot
    assert.ok(Math.abs(ov.shemaMa - (base.netz + 2.4 * gra)) < 1500);
});

test('la base de Magen Avraham est indépendante de l\'aube affichée', () => {
    const a = Z.zmanim(MARSEILLE, 2026, 11, 11, { dawn: 'prop72' });          // aube affichée de Rav Ovadia, Chéma de Magen Avraham selon Rav Posen
    const b = Z.zmanim(MARSEILLE, 2026, 11, 11);
    assert.equal(a.shemaMa, b.shemaMa);
    assert.notEqual(a.alot, b.alot);
    const c = Z.zmanim(MARSEILLE, 2026, 11, 11, { maBasis: 'prop72' });
    assert.notEqual(c.shemaMa, b.shemaMa);
    assert.equal(c.alot, b.alot);
});

test('Minha Guedola « lahumra » : le plus tardif de 30 minutes fixes et d\'une demi-heure zmanit', () => {
    const winter = Z.zmanim(MARSEILLE, 2026, 11, 11);                          // demi-heure zmanit = 24,7 min : 30 min
    assert.equal(Math.round((winter.minchaGedola - winter.chatzot) / 60000), 30);
    const summer = Z.zmanim(MARSEILLE, 2026, 6, 21);                           // demi-heure zmanit = 38 min : 38 min
    assert.ok(Math.round((summer.minchaGedola - summer.chatzot) / 60000) > 30);
    assert.equal(summer.minchaGedola, Z.zmanim(MARSEILLE, 2026, 6, 21, { guedola: 'halfHour' }).minchaGedola);
    assert.equal(Math.round((Z.zmanim(MARSEILLE, 2026, 6, 21, { guedola: 'fixed30' }).minchaGedola - summer.chatzot) / 60000), 30);
});

test('altitude : « non » donne le lever et le coucher du niveau de la mer', () => {
    const jerusalem = { lat: 31.778, lon: 35.235, elevation: 754, tz: 'Asia/Jerusalem' };
    const yes = Z.zmanim(jerusalem, 2026, 3, 20), no = Z.zmanim(jerusalem, 2026, 3, 20, { elevation: 'no' });
    const sea = Z.zmanim(Object.assign({}, jerusalem, { elevation: 0 }), 2026, 3, 20);
    assert.ok(yes.netz < no.netz && yes.shkia > no.shkia);
    assert.equal(no.netz, sea.netz);
    assert.equal(no.shkia, sea.shkia);
});

test('minuit de la nuit : 12 heures après midi (Michna Beroura), ou 6 heures après les étoiles (Breslev)', () => {
    const a = Z.zmanim(MARSEILLE, 2026, 6, 21), b = Z.zmanim(MARSEILLE, 2026, 6, 21, { chatzotLayla: 'stars6' });
    assert.equal(a.chatzotLayla, a.chatzot + 12 * 3600000);
    assert.equal(b.chatzotLayla, b.tzeit + 6 * 3600000);
    assert.equal(hhmm(Z.rounded(a, 'chatzotLayla'), MARSEILLE.tz), '01:40');         // CalJ, 21 juin 2026
});

test('CalJ, Marseille, dimanche 21 juin 2026 : les horaires de référence à une minute près (Rabénou Tam en minutes proportionnelles)', () => {
    const ref = { alot: '03:59', misheyakir: '04:44', netz: '05:58', shemaMa: '08:49', shemaGra: '09:49', tefilaMa: '10:26', tefilaGra: '11:06', chatzot: '13:40', minchaGedola: '14:19', minchaKetana: '18:10', plag: '19:46', shkia: '21:22', tzeit: '22:06', rabbenuTam: '22:54', chatzotLayla: '01:40' };
    const z = Z.zmanim(MARSEILLE, 2026, 6, 21, { rabbenuTam: 'prop72' });
    Object.keys(ref).forEach((key) => near(hhmm(Z.rounded(z, key), MARSEILLE.tz), ref[key], 1, key + ' le 21 juin'));
    assert.equal(Z.formatDuration(z.shaaGra), '1:16');
    assert.equal(Z.formatDuration(z.shaaMa), '1:36');
    // 16,1° et 72 minutes fixes sont loin de CalJ : « prop. » veut bien dire minutes zmaniyot (1,2 heure zmanit)
    near(hhmm(Z.rounded(Z.zmanim(MARSEILLE, 2026, 6, 21, { rabbenuTam: 'deg161' }), 'rabbenuTam'), MARSEILLE.tz), '23:22', 1, '16,1°');
    assert.ok(Math.abs(minutes(hhmm(Z.rounded(Z.zmanim(MARSEILLE, 2026, 6, 21, { rabbenuTam: 'min72' }), 'rabbenuTam'), MARSEILLE.tz)) - minutes('22:54')) > 15);
});

test('les réglages par défaut restent ceux de CalJ à Marseille (aucune régression sur les valeurs de référence)', () => {
    const z = Z.zmanim(MARSEILLE, 2026, 11, 11);
    assert.equal(hhmm(Z.rounded(z, 'alot'), MARSEILLE.tz), '05:59');
    assert.equal(hhmm(Z.rounded(z, 'minchaGedola'), MARSEILLE.tz), '12:53');
    assert.equal(hhmm(Z.rounded(z, 'rabbenuTam'), MARSEILLE.tz), '18:46');
    assert.equal(Z.DEFAULTS.guedola, 'lahumra');
    assert.equal(Z.DEFAULTS.elevation, 'yes');
});

// --- Le 'hamets, la veille de Pessa'h (relevés de CalJ : Marseille 2026 et 2027, New York 2027) ---------------------------------------------------
const NEW_YORK = { lat: 40.7128, lon: -74.006, elevation: 0, tz: 'America/New_York' };
const HAMETS_REFS = [
    { place: MARSEILLE, d: [2026, 4, 1], posen: ['10:48', '12:02'], ovadia: ['11:16', '12:34'], habad: ['11:34', '12:38'] },
    { place: MARSEILLE, d: [2027, 4, 21], posen: ['10:30', '11:49'], ovadia: ['11:00', '12:24'], habad: ['11:20', '12:28'] },
    { place: NEW_YORK, d: [2027, 4, 21], posen: ['09:52', '11:10'], ovadia: ['10:17', '11:39'], habad: ['10:39', '11:47'] }
];

test('\'hamets : manger puis brûler, selon Rav Posen, Rav Ovadia Yossef et \'Habad — les 18 horaires relevés dans CalJ, à une minute près', () => {
    HAMETS_REFS.forEach((r) => {
        const h = Z.hametsTimes(r.place, ...r.d);
        ['posen', 'ovadia', 'habad'].forEach((k) => {
            near(hhmm(h[k].eat, r.place.tz), r[k][0], 1, `${r.place.tz} ${r.d.join('-')} ${k} manger`);
            near(hhmm(h[k].burn, r.place.tz), r[k][1], 1, `${r.place.tz} ${r.d.join('-')} ${k} brûler`);
        });
    });
});

test('\'hamets : l\'ordre des heures, et \'Habad = 4e et 5e heures zmaniyot du Gra', () => {
    HAMETS_REFS.forEach((r) => {
        const h = Z.hametsTimes(r.place, ...r.d), z = Z.zmanim(r.place, ...r.d);
        ['posen', 'ovadia', 'habad'].forEach((k) => { assert.ok(h[k].eat < h[k].burn, k); assert.ok(h[k].eat > z.netz, k); assert.ok(h[k].burn < z.chatzot, k); });
        // 'Habad : la 4e heure du Gra est « Heure max Tefila Gra »
        assert.ok(Math.abs(h.habad.eat - Z.rounded(z, 'tefilaGra')) <= 60000);
        // ce sont des limites : arrondies vers le bas
        assert.equal(h.habad.eat % 60000, 0);
    });
});

test('\'hamets : sans lever (nuit polaire), rien d\'inventé', () => {
    const h = Z.hametsTimes({ lat: 69.65, lon: 18.96, elevation: 0, tz: 'Europe/Oslo' }, 2026, 12, 21);
    assert.deepEqual([h.habad.eat, h.habad.burn, h.posen.eat, h.ovadia.burn], [null, null, null, null]);
});

// --- Position automatique : ville la plus proche, distance de déplacement (calcul sur l'appareil) ---
test('nearestCity : la ville la plus proche, avec sa distance', () => {
    const cities = [
        { n: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522 },
        { n: 'Lyon', country: 'France', lat: 45.764, lon: 4.8357 },
        { n: 'Marseille', country: 'France', lat: 43.2965, lon: 5.3698 }
    ];
    const near = Z.nearestCity(45.75, 4.85, cities);
    assert.equal(near.name, 'Lyon');
    assert.equal(near.country, 'France');
    assert.ok(near.km < 2);
});

test('nearestCity : liste vide ou entrées invalides', () => {
    assert.equal(Z.nearestCity(45, 4, []), null);
    assert.equal(Z.nearestCity(45, 4, null), null);
    const near = Z.nearestCity(45, 4, [{ n: 'X', lat: 'pas un nombre', lon: 4 }, { n: 'Lyon', country: 'France', lat: 45.764, lon: 4.8357 }]);
    assert.equal(near.name, 'Lyon');
});

test('farFrom : seuil de déplacement', () => {
    const lyon = { lat: 45.764, lon: 4.8357 };
    const tout = { lat: 45.7645, lon: 4.8360 };     // quelques dizaines de mètres : même lieu
    const voisine = { lat: 45.9, lon: 4.9 };   // une quinzaine de km
    assert.equal(Z.farFrom(lyon, tout, 5), false);
    assert.equal(Z.farFrom(lyon, voisine, 5), true);
});
