// =========================================================================
// === LES DONNÉES DES WIDGETS DE L'IPHONE ===
// =========================================================================
// « Ce jour-là » (H1) et la citation du jour (H4) n'ont besoin de rien : leurs données sont embarquées dans le widget. Le reste n'existe que
// dans l'app, qui le dépose ici, à l'ouverture, à chaque retour au premier plan et après chaque partie :
//  - la série et le Défi du jour (H2, StreakWidget.swift) ;
//  - les paires « Avant ou après ? » (H3, PairWidget.swift) : 40 paires d'événements datés, tirées d'après le jour (deux envois le même
//    jour donnent les mêmes paires, et le widget garde sa place) ;
//  - le portrait du jour (H5, PortraitWidget.swift) : la question de « Qui est-ce ? » du jour, sa réponse si elle est donnée, et l'image,
//    copiée par le plugin dans l'espace partagé (setImage) ;
//  - les révisions (H6, RevisionWidget.swift) : combien d'événements arrivent à échéance, par jour, pour que le widget compte seul.
// Tout est déposé dans l'espace partagé de l'app et de ses widgets (plugin natif WidgetBridge, ios/App/App/WidgetBridgePlugin.swift,
// App Group « group.com.historiaxe.app »). Les widgets en déduisent seuls l'état du moment, même si l'app n'est pas rouverte : la série
// tient-elle encore, le défi d'aujourd'hui est-il joué, combien de révisions sont dues.
//
// build() est pur (testé dans tests/widgetData.test.js) ; push() lit l'état de l'app (js/storage.js, js/daily.js) et l'envoie.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.HistoriAxeWidgetData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var VERSION = 2;
    var PAIR_COUNT = 40;
    var DAY_MS = 86400000;
    var REST_HORIZON = 14;   // les jours de repos à venir, pour que le widget sache si la série tient sans rouvrir l'app

    // « 2026-11-19 » + n jours
    function addDays(day, n) {
        var d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) + n * DAY_MS);
        return d.toISOString().slice(0, 10);
    }

    // Les paires « Avant ou après ? » : deux événements à date unique (sans date de fin), d'années différentes d'au moins 3 ans et d'au plus
    // 150, de thèmes différents. `events` : [{ id, titre, date, theme }] ; `rng` : un générateur pseudo-aléatoire (DailyEngine.mulberry32).
    // Chaque événement ne sert qu'une fois. Renvoie [{ a: { title, year }, b: { title, year } }], les années étant des entiers.
    function buildPairs(events, rng, count) {
        var pool = (events || []).filter(function (e) {
            return e && typeof e.date === 'number' && Math.round(e.date) === e.date && (e.dateFin == null || e.dateFin === e.date) && e.titre;
        });
        var used = {};
        var out = [];
        var tries = 0;
        while (out.length < (count || PAIR_COUNT) && tries < 4000 && pool.length > 1) {
            tries++;
            var a = pool[Math.floor(rng() * pool.length)];
            if (used[a.id]) continue;
            var b = null;
            for (var k = 0; k < 40 && !b; k++) {
                var c = pool[Math.floor(rng() * pool.length)];
                var gap = Math.abs(c.date - a.date);
                if (!used[c.id] && c.id !== a.id && gap >= 3 && gap <= 150 && c.theme !== a.theme && c.titre !== a.titre) b = c;
            }
            if (!b) continue;
            used[a.id] = used[b.id] = true;
            out.push({ a: { title: a.titre, year: a.date }, b: { title: b.titre, year: b.date } });
        }
        return out;
    }

    // Les révisions à venir : [[échéance (ms), nombre], …], triées. Une échéance tombe toujours à minuit (js/srs.js) : un tableau court.
    // Les échéances passées sont réunies en une seule (la plus ancienne), car le widget n'a besoin que de leur total.
    function revisionsOf(dueTimes, nowMs) {
        var byAt = {};
        var past = 0, pastAt = null;
        (dueTimes || []).forEach(function (at) {
            if (typeof at !== 'number') return;
            if (at <= nowMs) { past++; if (pastAt === null || at < pastAt) pastAt = at; return; }
            byAt[at] = (byAt[at] || 0) + 1;
        });
        var out = Object.keys(byAt).map(function (k) { return [Number(k), byAt[k]]; }).sort(function (x, y) { return x[0] - y[0]; });
        if (past) out.unshift([pastAt, past]);
        return out;
    }

    // input : { streak: { currentStreak, maxStreak, lastPlayedDate }, count (getStreakCount), today ('YYYY-MM-DD', jour local de la série),
    //           isRestDay(day) → bool, daily: premier essai du jour ({ date, score }) ou null, dailySeed (getDailySeedString), nowMs,
    //           pairs, pairsSeed (facultatifs, voir buildPairs), portrait ({ seed, name, options, image, answered, correct, chosen }, facultatif),
    //           dueTimes (échéances des révisions, en ms, facultatif) }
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
            daily: { seed: input.dailySeed || null, done: !!daily, score: daily ? Math.round(daily.score || 0) : null },
            pairs: { seed: input.pairsSeed || null, list: input.pairs || [] },
            portrait: input.portrait || null,
            revisions: revisionsOf(input.dueTimes, typeof input.nowMs === 'number' ? input.nowMs : Date.now())
        };
    }

    function plugin() {
        var c = typeof window !== 'undefined' ? window.Capacitor : null;
        return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.WidgetBridge ? c.Plugins.WidgetBridge : null;
    }

    var timer = null;
    // Le dernier envoi, pour le diagnostic des Réglages (js/widgetLinks.js) : { at, ok, error }.
    var lastPush = null;

    // Ce que l'app sait et que le widget ne peut pas calculer. Chaque partie est facultative : une erreur n'empêche pas le reste.
    function gather() {
        var out = { pairs: [], pairsSeed: null, portrait: null, dueTimes: [] };
        var items = [];
        try { items = getAllEventsWithLocation(); } catch (e) {}
        try {
            var seed = 'historiaxe_widget_pairs_' + getLocalDateString();
            var events = items.filter(function (it) { return it && it.event && !it.event.isCustom && !(it.theme && it.theme.isCustom); })
                .map(function (it) { return { id: it.event.id, titre: it.event.titre, date: it.event.date, dateFin: it.event.dateFin, theme: it.theme && it.theme.id }; });
            out.pairs = buildPairs(events, DailyEngine.mulberry32(DailyEngine.hashStringToSeed(seed)), PAIR_COUNT);
            out.pairsSeed = seed;
        } catch (e) {}
        try {
            var q = getPortraitDayQuestion();
            if (q && q.correct && q.correct.image) {
                var saved = portraitDayLoad();
                var seedDay = DailyEngine.getDailySeedString();
                var answered = !!saved && saved.date === seedDay;
                out.portrait = {
                    seed: seedDay,
                    name: q.name,
                    dates: typeof formatEventDate === 'function' ? String(formatEventDate(q.correct)) : String(q.correct.date),
                    options: q.options.map(function (o) { return o.name; }),
                    image: q.correct.image.src,
                    answered: answered,
                    correct: answered ? !!saved.correct : null
                };
            }
        } catch (e) {}
        try {
            var data = srsLoad();
            out.dueTimes = items.map(function (it) { return data[it.event.id]; }).filter(Boolean).map(function (entry) { return SRS.dueAt(entry); });
        } catch (e) {}
        return out;
    }

    // Envoie l'état de l'app aux widgets (regroupe les appels rapprochés). Sans effet hors de l'app native.
    function push() {
        if (!plugin()) return;
        clearTimeout(timer);
        timer = setTimeout(function () {
            var p = plugin();
            if (!p) return;
            try {
                var extra = gather();
                var data = build({
                    streak: streakLoad(),
                    count: getStreakCount(),
                    today: getStreakDayString(),
                    isRestDay: function (day) { return isStreakRestDay(day); },
                    daily: dailyAttemptLoad(),
                    dailySeed: getDailySeedString(),
                    nowMs: Date.now(),
                    pairs: extra.pairs,
                    pairsSeed: extra.pairsSeed,
                    portrait: extra.portrait,
                    dueTimes: extra.dueTimes
                });
                // L'image du portrait du jour : copiée de l'app vers l'espace partagé (le widget ne lit pas les fichiers de l'app).
                if (extra.portrait && extra.portrait.image && p.setImage) {
                    p.setImage({ path: extra.portrait.image, name: 'portrait.jpg' }).catch(function () {});
                }
                p.setData({ json: JSON.stringify(data) })
                    .then(function () { lastPush = { at: Date.now(), ok: true, count: data.streak.count }; })
                    .catch(function (err) { lastPush = { at: Date.now(), ok: false, error: String((err && err.message) || err) }; });
            } catch (e) {
                // les widgets ne doivent jamais gêner le jeu
                lastPush = { at: Date.now(), ok: false, error: String((e && e.message) || e) };
            }
        }, 300);
    }

    return { VERSION: VERSION, build: build, push: push, addDays: addDays, buildPairs: buildPairs, revisionsOf: revisionsOf,
        lastPush: function () { return lastPush; } };
}));
