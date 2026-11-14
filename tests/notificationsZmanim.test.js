// La programmation des rappels des Zmanim (js/notifications.js : scheduleZmanim), avec un faux plugin Capacitor et un faux localStorage.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const Z = require('../js/zmanimCore.js');
const R = require('../js/zmanimReminderCore.js');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'notifications.js'), 'utf8');

const MARSEILLE = { name: 'Marseille', lat: 43.275, lon: 5.395, elevation: 0, tz: 'Europe/Paris' };

function load({ supported = true, enabled = true, storage = {}, now = Date.UTC(2026, 10, 11, 8), permission = 'granted', requestResult = 'granted' } = {}) {
    const calls = { scheduled: [], cancelled: [], opened: [], requested: 0 };
    class FakeDate extends Date {
        constructor(...a) { if (a.length) super(...a); else super(now); }
        static now() { return now; }
    }
    const store = Object.assign({}, storage);
    const sandbox = {
        window: supported ? { Capacitor: { isNativePlatform: () => true, Plugins: { LocalNotifications: {
            schedule: (o) => calls.scheduled.push(...o.notifications),
            cancel: (o) => calls.cancelled.push(...o.notifications.map((n) => n.id)),
            checkPermissions: async () => ({ display: permission }),
            requestPermissions: async () => { calls.requested++; return { display: requestResult }; },
            getPending: async () => ({ notifications: [] }),
            addListener: (name, fn) => { calls.listener = fn; }
        } } } } : {},
        localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
        ZmanimCore: Z, ZmanimReminderCore: R,
        appSettings: { notifications: enabled, lang: 'fr' },
        t: (key, params) => key + (params ? ':' + JSON.stringify(params) : ''),
        openTool: (id, from) => calls.opened.push([id, from]),
        document: { getElementById: () => ({ classList: { contains: () => true } }) },   // aucun écran de jeu visible
        Date: FakeDate, Math, Promise, console, setTimeout, JSON, Object, Array
    };
    vm.createContext(sandbox);
    vm.runInContext(src + '\nthis.N = HistoriAxeNotifications;', sandbox);
    return { N: sandbox.N, calls, store };
}

const SETTINGS = JSON.stringify({ on: true, candles: { on: true, before: 60 }, custom: { shkia: 30 } });

test('scheduleZmanim : programme les rappels choisis, avec leurs textes, à l\'instant calculé, et un identifiant propre aux Zmanim', async () => {
    const { N, calls } = load({ storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify(MARSEILLE) } });
    const n = await N.scheduleZmanim();
    assert.ok(n >= 7);
    assert.equal(calls.scheduled.length, n);
    calls.scheduled.forEach((x, i) => {
        assert.equal(x.id, 300000 + i);
        assert.ok(x.title && x.body);
        assert.ok(x.schedule.at instanceof Date);
        assert.equal(x.extra.route, 'zmanim');
        assert.ok(x.schedule.at.getTime() > Date.UTC(2026, 10, 11, 8));
    });
    const candles = calls.scheduled.find((x) => x.title === 'tools.zmr_candles_title');
    assert.ok(candles, 'les bougies du vendredi');
    assert.equal(Z.formatTime(candles.schedule.at.getTime(), MARSEILLE.tz), '15:58');
    assert.ok(calls.cancelled.length >= 40, 'les anciens rappels sont d\'abord annulés');
    assert.ok(calls.cancelled.every((id) => id >= 300000 && id < 300040));
});

test('scheduleZmanim : rien d\'activé, pas de lieu, notifications coupées ou hors app native → rien n\'est programmé', async () => {
    assert.equal(await load({ storage: { zmanimPlace: JSON.stringify(MARSEILLE) } }).N.scheduleZmanim(), 0);
    assert.equal(await load({ storage: { zmanimReminders: SETTINGS } }).N.scheduleZmanim(), 0);
    const off = load({ enabled: false, storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify(MARSEILLE) } });
    assert.equal(await off.N.scheduleZmanim(), 0);
    assert.equal(off.calls.scheduled.length, 0);
    assert.ok(off.calls.cancelled.length >= 40, 'les rappels déjà en attente sont annulés');
    const web = load({ supported: false, storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify(MARSEILLE) } });
    assert.equal(await web.N.scheduleZmanim(), 0);
    // des réglages abîmés ne plantent pas
    assert.equal(await load({ storage: { zmanimReminders: '{pas du json', zmanimPlace: JSON.stringify(MARSEILLE) } }).N.scheduleZmanim(), 0);
    assert.equal(await load({ storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify({ lat: 999, lon: 0, tz: 'Nope/Land' }) } }).N.scheduleZmanim(), 0);
});

test('enableZmanim : demande l\'autorisation puis programme ; un refus ne programme rien', async () => {
    const ok = load({ permission: 'prompt', storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify(MARSEILLE) } });
    assert.equal(await ok.N.enableZmanim(), true);
    assert.equal(ok.calls.requested, 1);
    assert.ok(ok.calls.scheduled.length > 0);
    const refused = load({ permission: 'prompt', requestResult: 'denied', storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify(MARSEILLE) } });
    assert.equal(await refused.N.enableZmanim(), false);
    assert.equal(refused.calls.scheduled.length, 0);
    assert.equal(await load({ supported: false }).N.enableZmanim(), false);
});

test('refreshAll reprogramme aussi les rappels des Zmanim, et cancelAll les annule', async () => {
    const { N, calls } = load({ storage: { zmanimReminders: SETTINGS, zmanimPlace: JSON.stringify(MARSEILLE) } });
    N.refreshAll();
    await new Promise((r) => setTimeout(r, 20));
    assert.ok(calls.scheduled.some((x) => x.id >= 300000 && x.id < 300040));
    calls.cancelled.length = 0;
    N.cancelAll();
    assert.ok(calls.cancelled.filter((id) => id >= 300000 && id < 300040).length === 40);
});

test('les identifiants des Zmanim ne rencontrent aucun autre type de rappel', () => {
    // les rappels de duel vont de 2000 à 101999 ; les autres sont sous 1100
    assert.ok(300000 > 101999);
    const ids = [...src.matchAll(/(?:BASE_ID|_MIN|_MAX|STREAK_REMINDER|DAILY_AVAILABLE|WEEKLY_RECAP|STREAK_MILESTONE)\s*[:=]\s*(\d+)/g)].map((m) => Number(m[1]));
    assert.ok(ids.every((id) => id < 300000 || id === 300000));
});

test('toucher un rappel des Zmanim ouvre l\'écran Zmanim', () => {
    const { N, calls } = load({});
    N.listenForTaps();
    calls.listener({ notification: { extra: { route: 'zmanim' } } });
    N.flushRoute();
    assert.equal(calls.opened.length, 1);
    assert.equal(calls.opened[0][0], 'zmanim');
    assert.equal(calls.opened[0][1], 'screen-categories');
});
