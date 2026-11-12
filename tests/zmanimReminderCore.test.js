// Les rappels des Zmanim (js/zmanimReminderCore.js) : ce qu'on rappelle et quand. La programmation (notifications iPhone) est testée dans tests/notifications.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../js/zmanimReminderCore.js');
const Z = require('../js/zmanimCore.js');

const MARSEILLE = { lat: 43.275, lon: 5.395, elevation: 0, tz: 'Europe/Paris' };
const at = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h, mi || 0);          // un instant UTC
const local = (ms) => Z.formatTime(ms, MARSEILLE.tz);
const on = (patch) => Object.assign(R.defaults(), { on: true }, patch);

test('réglages : tout est éteint par défaut, et des valeurs enregistrées abîmées retombent sur des défauts', () => {
    assert.equal(R.anyEnabled(R.defaults()), false);
    assert.deepEqual(R.plan(R.defaults(), MARSEILLE, {}, at(2026, 11, 11, 8), 7), []);
    const n = R.normalize({ on: true, candles: { on: true, before: 7 }, omer: { on: 'oui', at: 'x', text: 'y' }, days: [1, 1, 9, 'a', 3], custom: { netz: 5, shkia: 1234, inconnu: 5 } });
    assert.equal(n.candles.before, 60);
    assert.equal(n.omer.on, false);
    assert.equal(n.omer.at, 'tzeit');
    assert.deepEqual(n.days, [1, 3]);
    assert.deepEqual(n.custom, { netz: 5 });
    assert.deepEqual(R.normalize(null), R.defaults());
    assert.deepEqual(R.normalize('abc'), R.defaults());
    // le réglage général éteint tout
    assert.equal(R.anyEnabled(Object.assign(on({ candles: { on: true, before: 60 } }), { on: false })), false);
    assert.equal(R.plan(on({}), MARSEILLE, {}, at(2026, 11, 11, 8), 7).length, 0);
});

test('bougies : 1 h avant l\'allumage le vendredi de Toledot (16:58 → 15:58), pas les autres jours', () => {
    const list = R.plan(on({ candles: { on: true, before: 60 } }), MARSEILLE, {}, at(2026, 11, 11, 8), 7);
    assert.equal(list.length, 1);
    assert.equal(list[0].kind, 'candles');
    assert.equal(local(list[0].time), '16:58');
    assert.equal(local(list[0].at), '15:58');
    assert.equal(list[0].yomTov, false);
    const d = R.describe(list[0], (k, p) => k + JSON.stringify(p || {}), MARSEILLE);
    assert.match(d.title, /zmr_candles_title/);
    assert.match(d.body, /"n":60.*"time":"16:58"/);
});

test('bougies : la veille d\'une fête aussi (Roch Hachana 5787 : vendredi 11 septembre au soir), pas le 2e soir', () => {
    const list = R.plan(on({ candles: { on: true, before: 30 } }), MARSEILLE, {}, at(2026, 9, 8, 8), 6);
    const days = list.map((x) => Z.civilDateOf(MARSEILLE.tz, x.time).day);
    assert.deepEqual(days, [11]);                                    // vendredi : Roch Hachana et Chabbat le même soir
    assert.equal(list[0].yomTov, false);                             // le lendemain est aussi un chabbat
    const later = R.plan(on({ candles: { on: true, before: 30 } }), MARSEILLE, {}, at(2026, 9, 12, 12), 3);   // samedi → dimanche : 2e jour, pas de rappel
    assert.equal(later.length, 0);
    const kippour = R.plan(on({ candles: { on: true, before: 30 } }), MARSEILLE, {}, at(2026, 9, 18, 8), 4);  // Kippour : dimanche 20 septembre au soir
    assert.equal(kippour.length, 2);                                 // vendredi 18 (Chabbat) et dimanche 20 (veille de Kippour)
    assert.equal(kippour[1].yomTov, true);
});

test('Omer : ce soir, jour N, à la sortie des étoiles ; rien hors de la période', () => {
    // 15 Nisan 5787 = 22 avril 2027 (jeudi) : le soir du 22 commence le 16 Nisan, jour 1 ; le 21 au soir : c'est Pessa'h (jour de fête) → 15 Nisan, pas encore d'Omer
    const list = R.plan(on({ omer: { on: true, at: 'tzeit', text: 'count' } }), MARSEILLE, {}, at(2027, 4, 21, 8), 3);
    assert.deepEqual(list.map((x) => x.day), [1, 2, 3]);             // soirs des 22, 23 et 24 avril
    assert.ok(list.every((x) => x.kind === 'omer'));
    assert.equal(local(list[0].at), local(Z.rounded(Z.zmanim(MARSEILLE, 2027, 4, 22), 'tzeit')));
    const shkia = R.plan(on({ omer: { on: true, at: 'shkia', text: 'count' } }), MARSEILLE, {}, at(2027, 4, 21, 8), 3);
    assert.ok(shkia[0].at < list[0].at);
    assert.deepEqual(R.plan(on({ omer: { on: true, at: 'tzeit', text: 'count' } }), MARSEILLE, {}, at(2026, 11, 11, 8), 10), []);
    // le dernier soir : jour 49 (le 5 Sivan)
    const fin = R.plan(on({ omer: { on: true, at: 'tzeit', text: 'count' } }), MARSEILLE, {}, at(2027, 6, 7, 8), 4);
    assert.ok(fin.some((x) => x.day === 49));
    assert.ok(!fin.some((x) => x.day === 50));
});

test('Omer : le texte du compte (semaines et jours)', () => {
    const tr = (k, p) => k.replace('tools.zmr_omer_', '') + (p ? ':' + Object.values(p).join('/') : '');
    assert.equal(R.omerCount(1, tr), '1');
    assert.equal(R.omerCount(5, tr), 'days:5');
    assert.equal(R.omerCount(7, tr), 'exact:7/week_1');
    assert.equal(R.omerCount(8, tr), 'full:8/week_1/day_1');
    assert.equal(R.omerCount(33, tr), 'full:33/weeks:4/days_n:5');
    assert.equal(R.omerCount(49, tr), 'exact:49/weeks:7');
});

test('Roch \'Hodesh : la veille au soir (jour 30 puis jour 1), ou le matin', () => {
    // Roch 'Hodesh Kislev 5787 : mardi 10 et mercredi 11 novembre 2026
    const eve = R.plan(on({ roshChodesh: { on: true, when: 'eve' } }), MARSEILLE, {}, at(2026, 11, 8, 8), 4);
    assert.equal(eve.length, 2);
    assert.deepEqual(eve.map((x) => Z.civilDateOf(MARSEILLE.tz, x.time).day), [9, 10]);   // soirs du 9 et du 10
    assert.equal(eve[0].twoDays, true);
    const morning = R.plan(on({ roshChodesh: { on: true, when: 'morning' } }), MARSEILLE, {}, at(2026, 11, 8, 8), 4);
    assert.deepEqual(morning.map((x) => Z.civilDateOf(MARSEILLE.tz, x.time).day), [10, 11]);
    assert.ok(eve[0].at < eve[0].time);
});

test('Birkat haLévana : le premier soir (16 novembre 2026) et le dernier (23 novembre)', () => {
    const list = R.plan(on({ levana: { on: true } }), MARSEILLE, {}, at(2026, 11, 11, 8), 14);
    assert.equal(list.length, 2);
    assert.deepEqual(list.map((x) => Z.civilDateOf(MARSEILLE.tz, x.time).day), [16, 23]);
    assert.deepEqual(list.map((x) => x.last), [false, true]);
    const d = R.describe(list[1], (k) => k, MARSEILLE);
    assert.equal(d.body, 'tools.zmr_levana_last');
});

test('rappels personnalisés : un décalage, des jours de la semaine, et seulement le futur', () => {
    const s = on({ days: [1, 2, 3], custom: { shkia: 30, shemaGra: 0 } });                    // lundi, mardi, mercredi
    const list = R.plan(s, MARSEILLE, {}, at(2026, 11, 9, 4), 6);                             // lundi 9 novembre 05:00 → …
    assert.ok(list.length >= 6);
    list.forEach((x) => {
        const wd = new Date(Date.UTC(2026, 10, Z.civilDateOf(MARSEILLE.tz, x.time).day)).getUTCDay();
        assert.ok([1, 2, 3].includes(wd), 'un jour non choisi : ' + local(x.time));
        assert.ok(x.at > at(2026, 11, 9, 4));
    });
    const shkia = list.find((x) => x.key === 'shkia');
    assert.equal(shkia.at, shkia.time - 30 * 60000);
    const shema = list.find((x) => x.key === 'shemaGra');
    assert.equal(shema.at, shema.time);
    // triée
    for (let i = 1; i < list.length; i++) assert.ok(list[i].at >= list[i - 1].at);
    // le Chéma du jour déjà passé n'est pas reprogrammé
    const afterNoon = R.plan(on({ custom: { shemaGra: 0 } }), MARSEILLE, {}, at(2026, 11, 9, 12), 0);
    assert.equal(afterNoon.length, 0);
    const d = R.describe(shkia, (k, p) => k + JSON.stringify(p || {}), MARSEILLE);
    assert.match(d.body, /zmr_custom_before.*"n":30/);
    assert.match(R.describe(shema, (k, p) => k + JSON.stringify(p || {}), MARSEILLE).body, /zmr_custom_now/);
});

test('un horaire qui n\'existe pas (été à Tromsø) n\'est jamais rappelé', () => {
    const tromso = { lat: 69.65, lon: 18.96, elevation: 0, tz: 'Europe/Oslo' };
    const list = R.plan(on({ custom: { netz: 0, shkia: 0, shemaGra: 0 } }), tromso, {}, Date.UTC(2026, 5, 20, 0), 3);
    assert.equal(list.length, 0);
});

test('au plus 40 rappels (limite de 64 notifications en attente sous iOS, partagée avec le reste de l\'app)', () => {
    const all = {};
    R.CUSTOM_KEYS.forEach((k) => { all[k] = 0; });
    const list = R.plan(on({ custom: all, candles: { on: true, before: 60 } }), MARSEILLE, {}, at(2026, 11, 9, 4), 30);
    assert.equal(list.length, R.MAX_PENDING);
    for (let i = 1; i < list.length; i++) assert.ok(list[i].at >= list[i - 1].at);
});

test('les opinions choisies décalent les rappels (Rav Ovadia : aube en minutes proportionnelles)', () => {
    const base = R.plan(on({ custom: { alot: 0 } }), MARSEILLE, {}, at(2026, 11, 11, 0), 0);
    const ov = R.plan(on({ custom: { alot: 0 } }), MARSEILLE, { dawn: 'prop72' }, at(2026, 11, 11, 0), 0);
    assert.ok(ov[0].at > base[0].at);
});

test('Omer : le texte du rappel — le compte, ou un simple rappel', () => {
    const tr = (k, p) => k + (p ? JSON.stringify(p) : '');
    const count = R.plan(on({ omer: { on: true, at: 'tzeit', text: 'count' } }), MARSEILLE, {}, at(2027, 4, 21, 8), 1)[0];
    const simple = R.plan(on({ omer: { on: true, at: 'tzeit', text: 'simple' } }), MARSEILLE, {}, at(2027, 4, 21, 8), 1)[0];
    assert.match(R.describe(count, tr, MARSEILLE).body, /zmr_omer_body/);
    assert.equal(R.describe(simple, tr, MARSEILLE).body, 'tools.zmr_omer_simple');
    assert.match(R.describe(simple, tr, MARSEILLE).title, /zmr_omer_title.*"n":1/);
});

test('rappels après l\'horaire (le « +20 min » de CalJ) : un décalage négatif, et son texte', () => {
    assert.ok(R.OFFSETS.includes(-20) && R.OFFSETS.includes(60) && R.OFFSETS.includes(0));
    assert.equal(R.normalize({ on: true, custom: { shkia: -20 } }).custom.shkia, -20);
    assert.equal(R.normalize({ on: true, custom: { shkia: -17 } }).custom.shkia, undefined);
    const list = R.plan(on({ custom: { shkia: -20 } }), MARSEILLE, {}, at(2026, 11, 11, 0), 0);
    assert.equal(list.length, 1);
    assert.equal(list[0].at, list[0].time + 20 * 60000, '20 minutes APRÈS le coucher');
    const tr = (k, p) => k + (p ? JSON.stringify(p) : '');
    assert.match(R.describe(list[0], tr, MARSEILLE).body, /zmr_custom_after.*"n":20/);
    // avant : inchangé
    const before = R.plan(on({ custom: { shkia: 30 } }), MARSEILLE, {}, at(2026, 11, 11, 0), 0);
    assert.equal(before[0].at, before[0].time - 30 * 60000);
});
