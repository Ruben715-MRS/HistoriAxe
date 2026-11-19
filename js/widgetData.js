// =========================================================================
// === LES DONNÉES DES WIDGETS DE L'IPHONE ===
// =========================================================================
// « Ce jour-là » (H1) et la citation du jour (H4) n'ont besoin de rien : leurs données sont embarquées dans le widget. La série et le Défi du
// jour (H2), eux, n'existent que dans l'app : elle les dépose ici, à l'ouverture, à chaque retour au premier plan et après chaque partie,
// dans l'espace partagé de l'app et de ses widgets (plugin natif WidgetBridge, ios/App/App/WidgetBridgePlugin.swift, App Group
// « group.com.historiaxe.app »). Le widget (ios/App/HistoriAxeWidgets/StreakWidget.swift) en déduit seul l'état du jour, même si l'app
// n'est pas rouverte : la série tient-elle encore, le défi d'aujourd'hui est-il joué.
//
// build() est pur (testé dans tests/widgetData.test.js) ; push() lit l'état de l'app (js/storage.js, js/daily.js) et l'envoie.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.HistoriAxeWidgetData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var VERSION = 1;
    var DAY_MS = 86400000;
    var REST_HORIZON = 14;   // les jours de repos à venir, pour que le widget sache si la série tient sans rouvrir l'app

    // « 2026-11-19 » + n jours
    function addDays(day, n) {
        var d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) + n * DAY_MS);
        return d.toISOString().slice(0, 10);
    }

    // input : { streak: { currentStreak, maxStreak, lastPlayedDate }, count (getStreakCount), today ('YYYY-MM-DD', jour local de la série),
    //           isRestDay(day) → bool, daily: premier essai du jour ({ date, score }) ou null, dailySeed (getDailySeedString), nowMs }
    function build(input) {
        input = input || {};
        var s = input.streak || {};
        var today = input.today;
        var rest = [];
        if (today && typeof input.isRestDay === 'function') {
            // Du lendemain du dernier jour joué (au plus 60 jours en arrière) jusqu'à deux semaines devant : les jours de repos.
            var from = s.lastPlayedDate && s.lastPlayedDate < today ? addDays(s.lastPlayedDate, 1) : today;
            if (from < addDays(today, -60)) from = addDays(today, -60);
            for (var day = from; day <= addDays(today, REST_HORIZON); day = addDays(day, 1)) {
                if (input.isRestDay(day)) rest.push(day);
            }
        }
        var daily = input.daily && input.daily.date === input.dailySeed ? input.daily : null;
        return {
            v: VERSION,
            generatedAt: typeof input.nowMs === 'number' ? input.nowMs : Date.now(),
            streak: {
                count: Math.max(0, input.count || 0),
                current: Math.max(0, s.currentStreak || 0),
                best: Math.max(0, s.maxStreak || 0),
                lastPlayedDate: s.lastPlayedDate || null,
                restDays: rest
            },
            daily: { seed: input.dailySeed || null, done: !!daily, score: daily ? Math.round(daily.score || 0) : null }
        };
    }

    function plugin() {
        var c = typeof window !== 'undefined' ? window.Capacitor : null;
        return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.WidgetBridge ? c.Plugins.WidgetBridge : null;
    }

    var timer = null;
    // Le dernier envoi, pour le diagnostic des Réglages (js/widgetLinks.js) : { at, ok, error }.
    var lastPush = null;

    // Envoie l'état de l'app aux widgets (regroupe les appels rapprochés). Sans effet hors de l'app native.
    function push() {
        if (!plugin()) return;
        clearTimeout(timer);
        timer = setTimeout(function () {
            var p = plugin();
            if (!p) return;
            try {
                var data = build({
                    streak: streakLoad(),
                    count: getStreakCount(),
                    today: getStreakDayString(),
                    isRestDay: function (day) { return isStreakRestDay(day); },
                    daily: dailyAttemptLoad(),
                    dailySeed: getDailySeedString(),
                    nowMs: Date.now()
                });
                p.setData({ json: JSON.stringify(data) })
                    .then(function () { lastPush = { at: Date.now(), ok: true, count: data.streak.count }; })
                    .catch(function (err) { lastPush = { at: Date.now(), ok: false, error: String((err && err.message) || err) }; });
            } catch (e) {
                // les widgets ne doivent jamais gêner le jeu
                lastPush = { at: Date.now(), ok: false, error: String((e && e.message) || e) };
            }
        }, 300);
    }

    return { VERSION: VERSION, build: build, push: push, addDays: addDays, lastPush: function () { return lastPush; } };
}));
