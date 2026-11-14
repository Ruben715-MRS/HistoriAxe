// =========================================================================
// === HISTORIAXE — SÉRIE QUOTIDIENNE : JOURS JOUÉS ET CARTE DES 7 JOURS (logique pure) ===
// =========================================================================
// La série garde la liste des jours (dates locales YYYY-MM-DD) où le joueur a fini une partie. La carte qui s'affiche
// une fois par jour, juste après la première partie terminée, montre sept pastilles : jusqu'à cinq jours d'avant (pas avant
// le premier jour joué), aujourd'hui, puis des jours à venir toujours vides. Pour un joueur installé, aujourd'hui est la sixième.
//
// Module UMD testé hors navigateur (tests/streakCore.test.js) ; js/app/streak-card.js en fait la carte à l'écran.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.StreakCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Assez pour la carte (7 jours) et pour un futur calendrier du mois.
    var MAX_DAYS = 40;
    var DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

    function isDay(s) { return typeof s === 'string' && DAY_RE.test(s); }

    // 'YYYY-MM-DD' décalé de n jours (calcul en UTC pour qu'un changement d'heure ne décale jamais d'un jour).
    function shiftDay(dateStr, n) {
        var d = new Date(dateStr + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + n);
        return d.toISOString().slice(0, 10);
    }

    // Jour de la semaine (0 = dimanche … 6 = samedi) d'une date 'YYYY-MM-DD'.
    function weekdayOf(dateStr) {
        return new Date(dateStr + 'T00:00:00Z').getUTCDay();
    }

    // Liste propre : dates valides, sans doublon, triées, les MAX_DAYS dernières.
    function normalizeDays(days) {
        var seen = {};
        var out = [];
        (Array.isArray(days) ? days : []).forEach(function (d) {
            if (isDay(d) && !seen[d]) { seen[d] = true; out.push(d); }
        });
        out.sort();
        return out.slice(-MAX_DAYS);
    }

    // Les séries enregistrées avant ce journal n'ont que { currentStreak, lastPlayedDate } : on en déduit les jours
    // (la série en cours se termine à lastPlayedDate).
    function backfillDays(data) {
        var last = data && data.lastPlayedDate;
        var n = data && data.currentStreak | 0;
        if (!isDay(last) || n < 1) return [];
        var out = [];
        for (var i = Math.min(n, MAX_DAYS) - 1; i >= 0; i--) out.push(shiftDay(last, -i));
        return out;
    }

    // Ajoute un jour au journal.
    function addDay(days, day) {
        return normalizeDays((Array.isArray(days) ? days : []).concat(isDay(day) ? [day] : []));
    }

    // Union de deux journaux (synchronisation entre appareils).
    function mergeDays(a, b) {
        return normalizeDays((Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []));
    }

    // Nombre de jours entre deux dates 'YYYY-MM-DD' (b - a), calculé en UTC.
    function daysBetween(a, b) {
        return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
    }

    // Les sept pastilles de la carte autour d'aujourd'hui. Chaque pastille : { date, weekday, state } avec state =
    //   'done'    un jour d'avant où une partie a été finie
    //   'missed'  un jour d'avant sans partie
    //   'today'   aujourd'hui, partie pas encore finie
    //   'todayDone' aujourd'hui, partie finie
    //   'future'  un jour à venir (toujours vide)
    //   'rest' / 'futureRest'  un jour de repos (voir plus bas) : ni joué ni manqué (`isRest(date)` facultatif)
    // La fenêtre commence cinq jours avant aujourd'hui, mais jamais avant le premier jour joué : un joueur neuf n'a pas
    // « manqué » des jours qui précèdent son inscription. Aujourd'hui est alors la première pastille (ou la deuxième,
    // la troisième… selon le nombre de jours d'historique, jusqu'à la sixième), et les suivantes sont des jours à venir.
    function windowFor(today, days, isRest) {
        var list = normalizeDays(days);
        var played = {};
        list.forEach(function (d) { played[d] = true; });
        var first = list.length && list[0] < today ? list[0] : today;
        var back = Math.min(5, Math.max(0, daysBetween(first, today)));
        var out = [];
        for (var offset = -back; offset <= 6 - back; offset++) {
            var date = shiftDay(today, offset);
            var state;
            if (offset < 0) state = played[date] ? 'done' : (typeof isRest === 'function' && isRest(date) ? 'rest' : 'missed');
            else if (offset === 0) state = played[date] ? 'todayDone' : 'today';
            else state = typeof isRest === 'function' && isRest(date) ? 'futureRest' : 'future';
            out.push({ date: date, weekday: weekdayOf(date), state: state });
        }
        return out;
    }

    // --- LES JOURS DE REPOS : des jours qui ne cassent pas la flamme ---------------------------------------------------------------
    // Un jour de repos n'est ni joué ni manqué : la série ne grandit pas ce jour-là, mais elle ne s'éteint pas non plus (et son bonus
    // d'XP reste). Trois façons de le déclarer, toutes à l'initiative du joueur et sans rapport avec une religion en particulier :
    //   - des jours fixes de la semaine (au plus MAX_WEEKDAYS) ;
    //   - le préréglage « calendrier juif » : le samedi (Chabbat) et les jours de Yom Tov, selon Israël ou la diaspora ;
    //   - un congé exceptionnel (de ... à ...), déclaré à l'avance : pas plus de MAX_LEAVE_DAYS jours sur toute période de LEAVE_WINDOW_DAYS.
    // Les réglages gardent leur historique (`rules`, une version par changement) : un changement ne vaut que pour les jours à venir,
    // jamais pour des jours déjà passés (on ne rattrape pas un jour manqué en l'ajoutant après coup).
    //
    // `isYomTov(jour, israel)` est fourni par l'appelant (js/hebrewCalendarCore.js), pour garder ce module sans dépendance.
    var MAX_WEEKDAYS = 2;
    var MAX_LEAVE_DAYS = 3;
    var LEAVE_WINDOW_DAYS = 30;
    var CALENDARS = ['', 'diaspora', 'israel'];
    var MAX_RULES = 12;
    var MAX_LEAVES = 12;

    function emptyRest() { return { rules: [], leaves: [] }; }

    function cleanWeekdays(list) {
        var seen = {};
        var out = [];
        (Array.isArray(list) ? list : []).forEach(function (d) {
            if (typeof d === 'number' && d >= 0 && d <= 6 && d === Math.floor(d) && !seen[d]) { seen[d] = true; out.push(d); }
        });
        out.sort();
        return out.slice(0, MAX_WEEKDAYS);
    }

    function normalizeRest(raw) {
        var out = emptyRest();
        if (!raw || typeof raw !== 'object') return out;
        var byFrom = {};
        (Array.isArray(raw.rules) ? raw.rules : []).forEach(function (r) {
            if (!r || !isDay(r.from)) return;
            byFrom[r.from] = { from: r.from, weekdays: cleanWeekdays(r.weekdays), calendar: CALENDARS.indexOf(r.calendar) !== -1 ? r.calendar : '' };
        });
        out.rules = Object.keys(byFrom).sort().map(function (k) { return byFrom[k]; }).slice(-MAX_RULES);
        (Array.isArray(raw.leaves) ? raw.leaves : []).forEach(function (l) {
            if (l && isDay(l.from) && isDay(l.to) && l.from <= l.to && daysBetween(l.from, l.to) < MAX_LEAVE_DAYS) out.leaves.push({ from: l.from, to: l.to });
        });
        out.leaves.sort(function (a, b) { return a.from < b.from ? -1 : a.from > b.from ? 1 : 0; });
        out.leaves = out.leaves.slice(-MAX_LEAVES);
        return out;
    }

    // La version des réglages en vigueur un jour donné : la plus récente dont `from` n'est pas après ce jour (aucune : pas de règle).
    function ruleAt(rest, day) {
        var rule = null;
        rest.rules.forEach(function (r) { if (r.from <= day) rule = r; });
        return rule;
    }

    function leaveDays(leaves) {
        var set = {};
        (leaves || []).forEach(function (l) {
            for (var d = l.from; d <= l.to; d = shiftDay(d, 1)) set[d] = true;
        });
        return set;
    }

    function isRestDay(rest, day, isYomTov) {
        if (!isDay(day)) return false;
        var r = normalizeRest(rest);
        if (leaveDays(r.leaves)[day]) return true;
        var rule = ruleAt(r, day);
        if (!rule) return false;
        var wd = weekdayOf(day);
        if (rule.weekdays.indexOf(wd) !== -1) return true;
        if (rule.calendar) {
            if (wd === 6) return true;   // Chabbat
            return typeof isYomTov === 'function' && !!isYomTov(day, rule.calendar === 'israel');
        }
        return false;
    }

    // Les nouveaux réglages hebdomadaires à partir d'aujourd'hui (jamais dans le passé). Renvoie le nouvel état.
    function setRule(rest, today, weekdays, calendar) {
        var r = normalizeRest(rest);
        var rule = { from: today, weekdays: cleanWeekdays(weekdays), calendar: CALENDARS.indexOf(calendar) !== -1 ? calendar : '' };
        r.rules = r.rules.filter(function (x) { return x.from !== today; }).concat([rule]);
        return pruneRest(r, today);
    }

    // Un congé de `from` à `to` (inclus) est-il permis ? Pas dans le passé ; au plus MAX_LEAVE_DAYS jours de congé sur toute période de
    // LEAVE_WINDOW_DAYS jours consécutifs, congés déjà posés compris. Renvoie { ok, reason } (reason : 'invalid' | 'past' | 'limit').
    function checkLeave(rest, from, to, today) {
        if (!isDay(from) || !isDay(to) || from > to) return { ok: false, reason: 'invalid' };
        if (from < today) return { ok: false, reason: 'past' };
        if (daysBetween(from, to) >= MAX_LEAVE_DAYS) return { ok: false, reason: 'limit' };
        var set = leaveDays(normalizeRest(rest).leaves);
        for (var d = from; d <= to; d = shiftDay(d, 1)) set[d] = true;
        var days = Object.keys(set).sort();
        for (var i = 0; i < days.length; i++) {
            var n = 0;
            for (var j = 0; j <= i; j++) if (daysBetween(days[j], days[i]) < LEAVE_WINDOW_DAYS) n++;
            if (n > MAX_LEAVE_DAYS) return { ok: false, reason: 'limit' };
        }
        return { ok: true, reason: '' };
    }

    function addLeave(rest, from, to, today) {
        var check = checkLeave(rest, from, to, today);
        if (!check.ok) return { rest: normalizeRest(rest), ok: false, reason: check.reason };
        var r = normalizeRest(rest);
        r.leaves.push({ from: from, to: to });
        return { rest: pruneRest(r, today), ok: true, reason: '' };
    }

    function removeLeave(rest, from, to) {
        var r = normalizeRest(rest);
        r.leaves = r.leaves.filter(function (l) { return !(l.from === from && l.to === to); });
        return r;
    }

    // Ne garde que ce qui peut encore servir : les congés finis depuis plus de LEAVE_WINDOW_DAYS jours sortent (ils ne comptent plus dans la
    // période), et des versions de réglages, la dernière d'avant 60 jours et celles d'après.
    function pruneRest(rest, today) {
        var r = normalizeRest(rest);
        r.leaves = r.leaves.filter(function (l) { return daysBetween(l.to, today) <= LEAVE_WINDOW_DAYS; });
        var cutoff = shiftDay(today, -60);
        var keepFrom = 0;
        r.rules.forEach(function (x, i) { if (x.from <= cutoff) keepFrom = i; });
        r.rules = r.rules.slice(keepFrom);
        return r;
    }

    // Fusion de deux appareils : les congés des deux, et les versions de réglages réunies (à date égale, celle de `a`, l'appareil local).
    function mergeRest(a, b) {
        var x = normalizeRest(a), y = normalizeRest(b);
        var rules = {};
        y.rules.concat(x.rules).forEach(function (r) { rules[r.from] = r; });
        var seen = {};
        var leaves = [];
        x.leaves.concat(y.leaves).forEach(function (l) { var k = l.from + '|' + l.to; if (!seen[k]) { seen[k] = true; leaves.push(l); } });
        return normalizeRest({ rules: Object.keys(rules).map(function (k) { return rules[k]; }), leaves: leaves });
    }

    // Tous les jours STRICTEMENT entre `last` (dernier jour joué) et `today` sont-ils des jours de repos ? Aujourd'hui n'est pas compté : il
    // n'est pas fini, la série peut encore s'y jouer.
    function gapCovered(rest, last, today, isYomTov) {
        if (!isDay(last) || !isDay(today)) return false;
        var n = daysBetween(last, today);
        if (n <= 1) return true;
        if (n > 30) return false;
        for (var d = shiftDay(last, 1); d < today; d = shiftDay(d, 1)) if (!isRestDay(rest, d, isYomTov)) return false;
        return true;
    }

    // Le nombre de jours de repos qui suivent `last` d'affilée (au plus 10) : autant de jours de grâce avant que la flamme ne s'éteigne.
    function graceAfter(rest, last, isYomTov) {
        if (!isDay(last)) return 0;
        var n = 0;
        while (n < 10 && isRestDay(rest, shiftDay(last, n + 1), isYomTov)) n++;
        return n;
    }

    return {
        MAX_WEEKDAYS: MAX_WEEKDAYS, MAX_LEAVE_DAYS: MAX_LEAVE_DAYS, LEAVE_WINDOW_DAYS: LEAVE_WINDOW_DAYS, CALENDARS: CALENDARS,
        emptyRest: emptyRest, normalizeRest: normalizeRest, ruleAt: ruleAt, isRestDay: isRestDay, setRule: setRule, checkLeave: checkLeave,
        addLeave: addLeave, removeLeave: removeLeave, pruneRest: pruneRest, mergeRest: mergeRest, gapCovered: gapCovered, graceAfter: graceAfter,
        daysBetween: daysBetween,
        MAX_DAYS: MAX_DAYS,
        isDay: isDay,
        shiftDay: shiftDay,
        weekdayOf: weekdayOf,
        normalizeDays: normalizeDays,
        backfillDays: backfillDays,
        addDay: addDay,
        mergeDays: mergeDays,
        windowFor: windowFor
    };
});
