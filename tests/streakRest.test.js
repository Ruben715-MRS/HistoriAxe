// Jours de repos de la série (js/streakCore.js, js/storage.js) : jours fixes, calendrier juif (Chabbat et Yom Tov), congés bornés.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../js/streakCore.js');

const store = {};
global.localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; }
};
const St = require('../js/storage.js');

const today = () => St.getStreakDayString();
const ago = (n) => S.shiftDay(today(), -n);
function reset(streak, rest) {
    Object.keys(store).forEach((k) => delete store[k]);
    if (streak) store[St.STREAK_KEY] = JSON.stringify(streak);
    if (rest) store[St.STREAK_REST_KEY] = JSON.stringify(rest);
}

test('Yom Tov : Souccot 5787 = 2 jours en diaspora (26-27 sept. 2026), 1 en Israël ; le Chabbat suit le calendrier', () => {
    assert.equal(St.isYomTovDay('2026-09-26', false), true);
    assert.equal(St.isYomTovDay('2026-09-27', false), true);
    assert.equal(St.isYomTovDay('2026-09-28', false), false, 'Hol HaMoed : pas un Yom Tov');
    assert.equal(St.isYomTovDay('2026-09-26', true), true);
    assert.equal(St.isYomTovDay('2026-09-27', true), false, 'en Israël, un seul jour');
    assert.equal(St.isYomTovDay('2026-09-12', false), true, 'Roch Hachana');
    assert.equal(St.isYomTovDay('2026-11-14', false), false);
    const rest = S.setRule(S.emptyRest(), '2026-01-01', [], 'diaspora');
    assert.equal(S.isRestDay(rest, '2026-11-14', St.isYomTovDay), true, 'samedi');
    assert.equal(S.isRestDay(rest, '2026-11-13', St.isYomTovDay), false);
    assert.equal(S.isRestDay(S.setRule(S.emptyRest(), '2026-01-01', [], ''), '2026-11-14', St.isYomTovDay), false, 'sans préréglage, rien');
});

test('jours fixes : au plus deux, et un changement ne vaut que pour les jours à venir', () => {
    assert.deepEqual(S.setRule(S.emptyRest(), '2026-11-01', [0, 3, 5], '').rules[0].weekdays, [0, 3]);
    let r = S.setRule(S.emptyRest(), '2026-11-10', [], '');
    r = S.setRule(r, '2026-11-14', [3], '');   // mercredi ajouté le samedi 14
    assert.equal(S.isRestDay(r, '2026-11-11', St.isYomTovDay), false, 'le mercredi passé reste un jour manqué');
    assert.equal(S.isRestDay(r, '2026-11-18', St.isYomTovDay), true);
    assert.equal(S.isRestDay(r, '2026-11-04', St.isYomTovDay), false, 'avant le premier réglage');
});

test('congé : jamais dans le passé, trois jours au plus sur toute période de 30 jours', () => {
    const t0 = '2026-11-10';
    assert.equal(S.addLeave(S.emptyRest(), '2026-11-09', '2026-11-09', t0).reason, 'past');
    assert.equal(S.addLeave(S.emptyRest(), '2026-11-12', '2026-11-15', t0).reason, 'limit', 'quatre jours d\'affilée');
    const a = S.addLeave(S.emptyRest(), '2026-11-12', '2026-11-14', t0);
    assert.equal(a.ok, true);
    assert.equal(S.addLeave(a.rest, '2026-11-25', '2026-11-25', t0).reason, 'limit', 'déjà trois jours dans la période');
    assert.equal(S.addLeave(a.rest, '2026-12-14', '2026-12-14', t0).ok, true, 'plus de 30 jours après le début : permis');
    const split = S.addLeave(S.addLeave(S.emptyRest(), '2026-11-12', '2026-11-12', t0).rest, '2026-11-20', '2026-11-21', t0);
    assert.equal(split.ok, true, '1 + 2 = 3');
    assert.equal(S.addLeave(split.rest, '2026-11-30', '2026-11-30', t0).reason, 'limit');
    assert.equal(S.addLeave(S.emptyRest(), '2026-11-14', '2026-11-12', t0).reason, 'invalid');
});

test('série : les jours de repos sautés ne cassent pas la flamme, sans la faire grandir', () => {
    // Samedi + Yom Tov : on joue le vendredi, puis le lundi (samedi et dimanche de repos).
    reset({ currentStreak: 5, maxStreak: 5, lastPlayedDate: ago(3), days: [ago(3)] }, { rules: [{ from: ago(10), weekdays: [ (new Date(ago(2) + 'T00:00:00Z')).getUTCDay(), (new Date(ago(1) + 'T00:00:00Z')).getUTCDay() ], calendar: '' }], leaves: [] });
    assert.equal(St.getStreakCount(), 5, 'la flamme tient avant même de rejouer');
    const next = St.streakRecordToday();
    assert.equal(next.currentStreak, 6, 'elle reprend où elle en était : +1 pour aujourd\'hui seulement');
});

test('série : un seul jour non reposant dans le trou, et la flamme s\'éteint', () => {
    const wd = (n) => new Date(ago(n) + 'T00:00:00Z').getUTCDay();
    reset({ currentStreak: 5, maxStreak: 5, lastPlayedDate: ago(3), days: [ago(3)] }, { rules: [{ from: ago(10), weekdays: [wd(1)], calendar: '' }], leaves: [] });
    assert.equal(St.getStreakCount(), 0, 'ago(2) n\'est pas un jour de repos');
    assert.equal(St.streakRecordToday().currentStreak, 1);
});

test('série : un congé déclaré à l\'avance couvre ses jours, pas ceux d\'avant', () => {
    reset({ currentStreak: 7, maxStreak: 7, lastPlayedDate: ago(3), days: [ago(3)] }, { rules: [], leaves: [{ from: ago(2), to: ago(1) }] });
    assert.equal(St.getStreakCount(), 7);
    reset({ currentStreak: 7, maxStreak: 7, lastPlayedDate: ago(4), days: [ago(4)] }, { rules: [], leaves: [{ from: ago(2), to: ago(1) }] });
    assert.equal(St.getStreakCount(), 0, 'ago(3) manqué');
});

test('fusion : les congés des deux appareils, les réglages réunis par version', () => {
    const a = { rules: [{ from: '2026-11-01', weekdays: [6], calendar: '' }], leaves: [{ from: '2026-11-20', to: '2026-11-21' }] };
    const b = { rules: [{ from: '2026-11-08', weekdays: [], calendar: 'israel' }], leaves: [{ from: '2026-11-20', to: '2026-11-21' }, { from: '2026-12-25', to: '2026-12-25' }] };
    const m = St.mergeSyncableStates({ [St.STREAK_REST_KEY]: a }, { [St.STREAK_REST_KEY]: b })[St.STREAK_REST_KEY];
    assert.equal(m.rules.length, 2);
    assert.equal(m.leaves.length, 2);
    assert.deepEqual(St.mergeSyncableStates({ [St.STREAK_REST_KEY]: b }, { [St.STREAK_REST_KEY]: a })[St.STREAK_REST_KEY], m, 'dans les deux sens');
});

test('pastilles de la carte : un jour de repos n\'est pas « manqué »', () => {
    const rest = S.setRule(S.emptyRest(), '2026-10-01', [4], '');   // jeudi
    const w = S.windowFor('2026-10-30', ['2026-10-25', '2026-10-27'], (d) => S.isRestDay(rest, d));
    assert.equal(w.find((s) => s.date === '2026-10-29').state, 'rest');   // jeudi 29
    assert.equal(w.find((s) => s.date === '2026-10-28').state, 'missed');
});

test('grâce envoyée au serveur : les jours de repos qui suivent le dernier jour joué', () => {
    const rest = S.setRule(S.emptyRest(), '2026-09-01', [], 'diaspora');
    assert.equal(S.graceAfter(rest, '2026-09-25', St.isYomTovDay), 2, 'vendredi 25 : samedi 26 (Chabbat et 1er jour de Souccot) et dimanche 27 (2e jour)');
});
