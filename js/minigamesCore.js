// =========================================================================
// === LES MINI-JEUX DU COURS — RÈGLES : SIÈCLES EN CHIFFRES ROMAINS, CALENDRIER DE L'AVENT HISTORIQUE, QUIZ D'HALLOWEEN ===
// =========================================================================
// Trois mini-jeux, états purs sans DOM (les écrans sont dans js/app/minigames.js). Testé dans tests/minigamesCore.test.js.
//
//  - SIÈCLES EN CHIFFRES ROMAINS : dix questions de quatre sortes. Lire un chiffre romain (XIX = 19), dire les années d'un siècle
//    (XVIIIe siècle = 1701 à 1800, pas 1700 à 1799), dire le siècle d'une année (1900 est du XIXe, 2000 du XXe, 44 av. J.-C. du
//    Ier siècle av. J.-C.), et ranger quatre siècles dans l'ordre chronologique (avant J.-C., on compte à rebours).
//  - CALENDRIER DE L'AVENT HISTORIQUE : une case par jour de décembre (js/adventContent.js), un événement arrivé ce jour-là,
//    une question d'année à quatre choix. Le calendrier ne s'ouvre qu'en décembre, une case à partir de son jour (on rattrape les
//    cases passées, jamais les futures). Cadeaux : les costumes de Clio « Père Noël » (cases 1 à 25 ouvertes) et « fêtard » (1 à 31).
//  - POISSON D'AVRIL : VRAI OU CANULAR ? (js/aprilFoolContent.js) : dix défis mêlant « vrai ou faux » sur des événements drôles ou des canulars, « la vraie
//    guerre » parmi trois noms inventés, et des événements loufoques à classer par date ; ouvert le 1er avril seulement, autant de parties qu'on veut ;
//    dix défis réussis sur dix offrent le costume de bouffon de Clio.
//  - QUIZ DES FÊTES : le calendrier des fêtes (FETES) — quel jeu s'ouvre quand, et dans combien de jours.
//  - QUIZ D'HALLOWEEN (js/halloweenContent.js) : dix questions à choix multiple sur l'histoire de la fête, ouvert le 31 octobre seulement,
//    autant de parties qu'on veut ; dix bonnes réponses sur dix offrent le costume de sorcière de Clio.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./arcadeCore.js'), require('./adventContent.js'), require('./halloweenContent.js'), require('./aprilFoolContent.js'), require('./chineseNewYearContent.js'));
    else root.MiniGamesCore = factory(root.ArcadeCore, root.AdventContent, root.HalloweenContent, root.AprilFoolContent, root.ChineseNewYearContent);
}(typeof self !== 'undefined' ? self : this, function (Arcade, Advent, Halloween, AprilFool, ChineseNewYear) {
    'use strict';

    var shuffle = Arcade.shuffle;

    // --- Chiffres romains et siècles ---------------------------------------------------------------------
    var ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    var ROMAN_VALUES = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

    function toRoman(n) {
        var out = '';
        ROMAN.forEach(function (pair) { while (n >= pair[0]) { out += pair[1]; n -= pair[0]; } });
        return out;
    }

    // XIV → 14 ; un plus petit devant un plus grand se retranche.
    function fromRoman(text) {
        var total = 0;
        for (var i = 0; i < text.length; i++) {
            var v = ROMAN_VALUES[text.charAt(i)];
            var next = ROMAN_VALUES[text.charAt(i + 1)];
            total += next && v < next ? -v : v;
        }
        return total;
    }

    // Le siècle d'une année : 1789 → { n: 18, bc: false }, 1900 → 19, 2000 → 20, −44 → { n: 1, bc: true }. Pas d'an 0.
    function centuryOf(year) {
        return { n: Math.ceil(Math.abs(year) / 100), bc: year < 0 };
    }

    // « XVIIIe siècle », « Ier siècle av. J.-C. »
    function centuryName(c) {
        return toRoman(c.n) + (c.n === 1 ? 'er' : 'e') + ' siècle' + (c.bc ? ' av. J.-C.' : '');
    }

    // Les années d'un siècle, dans l'ordre où on les lit : « 1701 à 1800 » ; avant J.-C., on compte à rebours : « 300 à 201 av. J.-C. ».
    function centurySpan(c) {
        if (c.bc) return (c.n * 100) + ' à ' + ((c.n - 1) * 100 + 1) + ' av. J.-C.';
        return ((c.n - 1) * 100 + 1) + ' à ' + (c.n * 100);
    }

    // Place d'un siècle dans le temps (négative avant J.-C. : le Ve siècle av. J.-C. précède le IVe).
    function centuryRank(c) {
        return c.bc ? -c.n : c.n;
    }

    function pickOptions(correct, wrongs, rng) {
        var seen = {};
        seen[correct] = 1;
        var out = [correct];
        wrongs.forEach(function (w) { if (!seen[w] && out.length < 4) { seen[w] = 1; out.push(w); } });
        return out.length === 4 ? shuffle(out, rng) : null;
    }

    function pick(list, rng) { return list[Math.floor((rng || Math.random)() * list.length)]; }

    // 1. Lire un chiffre romain : le nombre, parmi des confusions classiques (IX / XI, XIV / XVI, ± 1, ± 10).
    var NUMERALS = [4, 6, 9, 11, 14, 16, 19, 21, 24, 29, 34, 39, 44];
    function numeralQuestion(rng) {
        var n = pick(NUMERALS, rng);
        var roman = toRoman(n);
        // L'écriture « à l'envers » : IX lu comme XI, XIV comme XVI…
        var mirrored = fromRoman(roman.split('').reverse().join(''));
        var options = pickOptions(String(n), [String(mirrored), String(n + 1), String(n - 1), String(n + 10), String(n - 10), String(n + 2)], rng);
        return { type: 'numeral', roman: roman, options: options, answer: options.indexOf(String(n)), explain: roman + ' = ' + n + '. Un chiffre plus petit placé devant un plus grand se retranche (IX = 10 − 1) ; placé après, il s\'ajoute (XI = 10 + 1).' };
    }

    // 2. Les années d'un siècle. Le piège : XVIIIe siècle = 1701 à 1800, et non 1700 à 1799.
    var SPAN_CENTURIES = [{ n: 5 }, { n: 9 }, { n: 12 }, { n: 15 }, { n: 16 }, { n: 17 }, { n: 18 }, { n: 19 }, { n: 20 }, { n: 21 }, { n: 3, bc: true }, { n: 5, bc: true }, { n: 2, bc: true }];
    function spanQuestion(rng) {
        var c = pick(SPAN_CENTURIES, rng);
        c = { n: c.n, bc: !!c.bc };
        var off = c.bc ? ((c.n) * 100) + ' à ' + ((c.n - 1) * 100) + ' av. J.-C.' : ((c.n - 1) * 100) + ' à ' + (c.n * 100 - 1);
        var mirrored = c.bc ? (((c.n - 1) * 100 + 1) + ' à ' + (c.n * 100)) : (c.n * 100 + ' à ' + ((c.n - 1) * 100 + 1) + ' av. J.-C.');
        var options = pickOptions(centurySpan(c), [off, centurySpan({ n: c.n + 1, bc: c.bc }), centurySpan({ n: c.n - 1 || 1, bc: c.bc }), mirrored], rng);
        var explain = c.bc
            ? centuryName(c) + ' : de ' + centurySpan(c) + '. Avant J.-C., on compte à rebours : ce siècle va de l\'année ' + (c.n * 100) + ' jusqu\'à l\'année ' + ((c.n - 1) * 100 + 1) + ' avant J.-C.'
            : centuryName(c) + ' : de ' + centurySpan(c) + '. Le Ier siècle va de l\'an 1 à l\'an 100 : un siècle commence donc à l\'année ' + ((c.n - 1) * 100 + 1) + ', et non à ' + ((c.n - 1) * 100) + '.';
        return { type: 'span', label: centuryName(c), options: options, answer: options.indexOf(centurySpan(c)), explain: explain };
    }

    // 3. Le siècle d'une année, dont les années rondes (1900, 2000, 100) qui sont les dernières d'un siècle.
    var YEARS = [
        { year: 1789, label: 'La Révolution française' }, { year: 1900, label: "L'Exposition universelle de Paris" },
        { year: 2000, label: 'Le passage à l\'an 2000' }, { year: 1000, label: "L'an mil" }, { year: 800, label: 'Le couronnement de Charlemagne' },
        { year: 476, label: "La chute de l'Empire romain d'Occident" }, { year: 1492, label: "La découverte de l'Amérique" },
        { year: 1815, label: 'Waterloo' }, { year: 1914, label: 'Le début de la Grande Guerre' }, { year: 1945, label: 'La fin de la Seconde Guerre mondiale' },
        { year: 1700, label: 'Une année ronde' }, { year: 1801, label: 'Le Concordat' }, { year: 2001, label: 'Les attentats du 11 septembre' },
        { year: 100, label: 'Une année ronde, tout au début de notre ère' }, { year: 101, label: 'Le lendemain d\'une année ronde' },
        { year: -44, label: "L'assassinat de César" }, { year: -753, label: 'La fondation légendaire de Rome' }, { year: -480, label: 'La bataille de Salamine' },
        { year: -27, label: 'Octave devient Auguste' }, { year: -100, label: 'Une année ronde avant J.-C.' }
    ];
    function whichQuestion(rng) {
        var item = pick(YEARS, rng);
        var c = centuryOf(item.year);
        var wrongs = [centuryName({ n: c.n + 1, bc: c.bc }), centuryName({ n: c.n - 1 || 1, bc: c.bc })];
        // Le piège du décalage : 1900 est du XIXe, pas du XXe. Et, tout près de l'an 1, le même numéro avant ou après J.-C.
        if (c.n <= 6) wrongs.push(centuryName({ n: c.n, bc: !c.bc }));
        var options = pickOptions(centuryName(c), wrongs.concat([centuryName({ n: c.n + 2, bc: c.bc })]), rng);
        var yearText = item.year < 0 ? (-item.year) + ' av. J.-C.' : String(item.year);
        var explain = yearText + ' est du ' + centuryName(c) + ' : on prend le nombre de centaines de l\'année, ' + (Math.abs(item.year) % 100 === 0
            ? (c.bc ? 'mais une année ronde avant J.-C. OUVRE son siècle, puisqu\'on compte à rebours (' + yearText + ' ouvre le ' + centuryName(c) + ')' : 'mais une année ronde est la DERNIÈRE de son siècle (' + yearText + ' ferme le ' + centuryName(c) + ')')
            : 'et on ajoute un') + '.';
        return { type: 'which', year: item.year, yearText: yearText, label: item.label, options: options, answer: options.indexOf(centuryName(c)), explain: explain };
    }

    // 4. Ranger quatre siècles dans l'ordre chronologique : `items` dans l'ordre d'affichage, `order` l'ordre attendu (indices).
    function orderQuestion(rng) {
        // Un mélange d'avant et d'après J.-C. : c'est là que l'on se trompe.
        var pool = [{ n: 5, bc: true }, { n: 3, bc: true }, { n: 1, bc: true }, { n: 1 }, { n: 4 }, { n: 8 }, { n: 12 }, { n: 16 }, { n: 19 }, { n: 2, bc: true }];
        var picks = shuffle(pool, rng).slice(0, 4).map(function (c) { return { n: c.n, bc: !!c.bc }; });
        var hasBc = picks.some(function (c) { return c.bc; });
        // Au moins un avant J.-C. une fois sur deux : le piège de l'ordre inversé.
        if (!hasBc) picks[0] = { n: 3, bc: true };
        var items = picks.map(function (c) { return { name: centuryName(c), rank: centuryRank(c) }; });
        var order = items.map(function (it, i) { return i; }).sort(function (a, b) { return items[a].rank - items[b].rank; });
        var chronological = order.map(function (i) { return items[i].name; }).join(' → ');
        return { type: 'order', items: items, order: order, explain: 'Dans l\'ordre : ' + chronological + '. Avant J.-C., les siècles se comptent à rebours : le Ve siècle av. J.-C. vient avant le IVe.' };
    }

    var ROMAN_PLAN = ['numeral', 'which', 'numeral', 'span', 'which', 'order', 'span', 'which', 'order', 'span'];
    var BUILDERS = { numeral: numeralQuestion, span: spanQuestion, which: whichQuestion, order: orderQuestion };
    var ROMAN_POINTS = 100;
    var ORDER_ERROR_COST = 25;

    function createRoman(rng) {
        var random = rng || Math.random;
        var questions = [];
        var seen = {};
        ROMAN_PLAN.forEach(function (type) {
            // Jamais deux fois la même question dans une partie.
            for (var tries = 0; tries < 20; tries++) {
                var q = BUILDERS[type](random);
                var key = type + ':' + (q.roman || q.label || q.yearText || q.items.map(function (i) { return i.name; }).join(','));
                if (!seen[key]) { seen[key] = 1; questions.push(q); return; }
            }
        });
        return { questions: questions, index: 0, score: 0, found: 0, results: [], resolved: null, progress: 0, errors: 0, over: false };
    }

    function romanQuestion(state) { return state.questions[state.index] || null; }

    // Choix multiple : `choice` est l'indice de l'option. Renvoie 'right' ou 'wrong'.
    function romanAnswer(state, choice) {
        var q = romanQuestion(state);
        if (state.over || !q || state.resolved || q.type === 'order' || !(choice >= 0 && choice < q.options.length)) return [];
        var right = choice === q.answer;
        state.resolved = right ? 'right' : 'wrong';
        if (right) { state.score += ROMAN_POINTS; state.found += 1; }
        state.results.push({ type: q.type, right: right, points: right ? ROMAN_POINTS : 0 });
        return [state.resolved];
    }

    // Ordre : on désigne les siècles un à un, du plus ancien au plus récent ; `item` est l'indice dans q.items. Renvoie 'ok', 'miss'
    // (la mauvaise carte : une erreur de plus, la bonne reste attendue) ou 'done' (le dernier siècle placé).
    function romanTap(state, item) {
        var q = romanQuestion(state);
        if (state.over || !q || state.resolved || q.type !== 'order' || !q.items[item]) return [];
        if (q.order.slice(0, state.progress).indexOf(item) !== -1) return [];
        if (q.order[state.progress] !== item) { state.errors += 1; return ['miss']; }
        state.progress += 1;
        if (state.progress < q.order.length) return ['ok'];
        var points = Math.max(0, ROMAN_POINTS - ORDER_ERROR_COST * state.errors);
        state.resolved = state.errors === 0 ? 'right' : 'wrong';
        if (state.errors === 0) state.found += 1;
        state.score += points;
        state.results.push({ type: 'order', right: state.errors === 0, points: points });
        return ['ok', 'done'];
    }

    function romanNext(state) {
        if (state.over || !state.resolved) return [];
        state.index += 1;
        state.resolved = null;
        state.progress = 0;
        state.errors = 0;
        if (state.index >= state.questions.length) { state.over = true; return ['done']; }
        return ['next'];
    }

    // --- Calendrier de l'Avent historique ---------------------------------------------------------------
    var ADVENT_DAYS = 31;
    var ADVENT_MONTH = 11; // décembre pour Date#getMonth

    // Le jour de décembre d'une date (1 à 31), ou null un autre mois.
    function adventToday(now) {
        return now.getMonth() === ADVENT_MONTH ? now.getDate() : null;
    }

    // Le calendrier ne s'ouvre qu'en décembre ; une case s'ouvre à partir de son jour : on rattrape les cases passées, jamais les
    // futures. Passer ADVENT_CATCH_UP à false n'ouvrirait que la case du jour (une case passée serait perdue).
    var ADVENT_CATCH_UP = true;

    function adventOpen(day, now, catchUp) {
        var today = adventToday(now);
        if (today === null) return false;
        return (catchUp === undefined ? ADVENT_CATCH_UP : catchUp) ? day <= today : day === today;
    }

    // Une case jamais ouverte dont le jour est passé (en décembre) : elle reste fermée pour toujours.
    function adventMissed(day, now, progress, calendarYear, catchUp) {
        var today = adventToday(now);
        if (today === null || day >= today || adventOpen(day, now, catchUp)) return false;
        return (normalizeAdvent(progress)[String(calendarYear)] || {})[day] === undefined;
    }

    // Les cadeaux : un costume de Clio pour qui a ouvert chaque case de décembre du 1er jusqu'au jour `through`.
    var ADVENT_GIFTS = [
        { id: 'noel', through: 25, costume: 'costume-noel', icon: '🎅' },
        { id: 'fete', through: 31, costume: 'costume-fete', icon: '🪩' }
    ];

    // Où en est un cadeau : { id, through, done (cases ouvertes parmi les `through` premières), earned, lost }.
    // `lost` : une case nécessaire n'a pas été ouverte son jour — le cadeau ne peut plus être gagné cette année.
    function adventGift(gift, progress, calendarYear, now, catchUp) {
        var days = normalizeAdvent(progress)[String(calendarYear)] || {};
        var done = 0, lost = false;
        for (var d = 1; d <= gift.through; d++) {
            if (days[d] !== undefined) done++;
            else if (adventMissed(d, now, progress, calendarYear, catchUp)) lost = true;
        }
        var earned = done === gift.through;
        return { id: gift.id, through: gift.through, done: done, earned: earned, lost: !earned && lost, icon: gift.icon, costume: gift.costume };
    }

    function adventGifts(progress, calendarYear, now, catchUp) {
        return ADVENT_GIFTS.map(function (g) { return adventGift(g, progress, calendarYear, now, catchUp); });
    }

    function adventContent(day) {
        return Advent.DAYS[day - 1] || null;
    }

    // Un petit générateur déterministe : une case propose toujours les mêmes quatre années, et leur ordre ne bouge pas d'une
    // ouverture à l'autre.
    function seeded(seed) {
        var s = seed % 2147483647;
        if (s <= 0) s += 2147483646;
        return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    }

    // La question d'une case : `year`, quatre propositions dont la bonne. Les fausses sont proches (de quelques années à quelques
    // décennies, plus larges pour les époques anciennes), jamais après `maxYear` ni égales à zéro.
    function adventQuestion(day, maxYear) {
        var item = adventContent(day);
        var limit = maxYear || 2026;
        var scale = item.year >= 1900 ? 1 : item.year >= 1500 ? 2 : 4;
        var offsets = [-30, -12, -5, 5, 12, 30].map(function (o) { return o * scale; });
        var rng = seeded(day * 7919 + 13);
        var wrongs = shuffle(offsets, rng).map(function (o) { return item.year + o; })
            .filter(function (y) { return y <= limit && y !== 0; });
        var options = [item.year].concat(wrongs.slice(0, 3));
        return { day: day, item: item, options: shuffle(options, rng), answer: item.year };
    }

    // Progression : { <année civile>: { <jour>: true (trouvé) | false (raté) } }.
    function normalizeAdvent(raw) {
        var out = {};
        if (raw && typeof raw === 'object') {
            Object.keys(raw).forEach(function (year) {
                if (!/^\d{4}$/.test(year) || !raw[year] || typeof raw[year] !== 'object') return;
                out[year] = {};
                Object.keys(raw[year]).forEach(function (d) {
                    var n = Number(d);
                    if (n >= 1 && n <= ADVENT_DAYS && typeof raw[year][d] === 'boolean') out[year][n] = raw[year][d];
                });
            });
        }
        return out;
    }

    // Enregistre la réponse à une case. Une case déjà ouverte ne change pas (on ne rejoue pas pour corriger).
    function adventRecord(progress, calendarYear, day, right) {
        var next = normalizeAdvent(progress);
        var key = String(calendarYear);
        next[key] = next[key] || {};
        if (next[key][day] === undefined) next[key][day] = !!right;
        return next;
    }

    function adventCounts(progress, calendarYear) {
        var days = normalizeAdvent(progress)[String(calendarYear)] || {};
        var opened = Object.keys(days).length;
        var right = Object.keys(days).filter(function (d) { return days[d]; }).length;
        return { opened: opened, right: right };
    }

    // --- Quiz d'Halloween -------------------------------------------------------------------------------------
    // Dix questions à choix multiple (js/halloweenContent.js), ouvertes le 31 octobre seulement, autant de fois qu'on veut. Dix bonnes
    // réponses sur dix offrent le costume de sorcière de Clio.
    var HALLOWEEN_MONTH = 9; // octobre pour Date#getMonth
    var HALLOWEEN_DAY = 31;
    var HALLOWEEN_GIFT = { id: 'sorciere', costume: 'costume-sorciere', icon: '🧙‍♀️' };

    function halloweenOpen(now) {
        return now.getMonth() === HALLOWEEN_MONTH && now.getDate() === HALLOWEEN_DAY;
    }

    // Une partie : les dix questions dans un ordre mêlé, et leurs quatre propositions mêlées aussi (la bonne n'est jamais à la même place).
    function createHalloween(rng) {
        var random = rng || Math.random;
        var questions = shuffle(Halloween.QUESTIONS, random).map(function (q) {
            var options = shuffle(q.options.map(function (text, i) { return { text: text, right: i === q.answer }; }), random);
            return { text: q.q, explain: q.explain, options: options.map(function (o) { return o.text; }), answer: options.map(function (o) { return o.right; }).indexOf(true) };
        });
        return { questions: questions, index: 0, score: 0, resolved: null, over: false };
    }

    function halloweenQuestion(state) { return state.questions[state.index] || null; }

    // `choice` : l'indice de la proposition. Renvoie ['right'] ou ['wrong'] (rien si la réponse n'est pas recevable).
    function halloweenAnswer(state, choice) {
        var q = halloweenQuestion(state);
        if (state.over || !q || state.resolved || !(choice >= 0 && choice < q.options.length)) return [];
        var right = choice === q.answer;
        state.resolved = right ? 'right' : 'wrong';
        if (right) state.score += 1;
        return [state.resolved];
    }

    function halloweenNext(state) {
        if (state.over || !state.resolved) return [];
        state.index += 1;
        state.resolved = null;
        if (state.index >= state.questions.length) { state.over = true; return ['done']; }
        return ['next'];
    }

    // Dix sur dix : la seule façon de gagner le costume.
    function halloweenPerfect(state) { return state.over && state.score === state.questions.length; }

    // Progression d'un jeu de fête : { best (meilleur score, de 0 à `total`), plays (parties terminées) }, tolérante à un stockage altéré.
    function normalizeBest(raw, total) {
        var int = function (v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; };
        var src = raw && typeof raw === 'object' ? raw : {};
        return { best: Math.min(total, int(src.best)), plays: int(src.plays) };
    }

    function recordBest(progress, score, total) {
        var p = normalizeBest(progress, total);
        return { best: Math.max(p.best, normalizeBest({ best: score }, total).best), plays: p.plays + 1 };
    }

    function normalizeHalloween(raw) { return normalizeBest(raw, Halloween.QUESTIONS.length); }
    function halloweenRecord(progress, score) { return recordBest(progress, score, Halloween.QUESTIONS.length); }

    // --- Poisson d'avril : vrai ou canular ? ------------------------------------------------------------------------
    var APRILFOOL_MONTH = 3; // avril pour Date#getMonth
    var APRILFOOL_DAY = 1;
    var APRILFOOL_GIFT = { id: 'bouffon', costume: 'costume-bouffon', icon: '🃏' };
    var APRILFOOL_PLAN = { tf: 6, pick: 2, order: 2 };

    // Un défi « à classer » : `items` ({ name, rank }) sont mêlés ; `order` donne leurs indices du plus petit rang au plus grand. `showYears` : le rang est
    // une année, que l'on rappelle après la réponse.
    function orderRound(title, items, explain, showYears, random) {
        var shown = shuffle(items, random);
        var order = shown.map(function (it, i) { return i; }).sort(function (a, b) { return shown[a].rank - shown[b].rank; });
        return { type: 'order', title: title, items: shown, order: order, explain: explain, showYears: !!showYears };
    }

    function aprilfoolOpen(now) {
        return now.getMonth() === APRILFOOL_MONTH && now.getDate() === APRILFOOL_DAY;
    }

    function pickWithout(pool, count, used, random) {
        var fresh = shuffle(pool, random).filter(function (item) { return !(item.topic ? used[item.topic] : item.topics.some(function (t) { return used[t]; })); });
        var out = fresh.slice(0, count);
        out.forEach(function (item) { (item.topics || [item.topic]).forEach(function (t) { used[t] = true; }); });
        return out;
    }

    // Les dix défis d'une partie : « la vraie guerre » d'abord, puis les listes à classer, puis les « vrai ou faux » (trois vrais, trois faux) :
    // un sujet n'apparaît jamais deux fois (un défi ne doit pas donner la réponse d'un autre). Le tout est mêlé.
    function createAprilFool(rng) {
        var random = rng || Math.random;
        var used = {};
        var rounds = [];
        pickWithout(AprilFool.REAL_WAR, APRILFOOL_PLAN.pick, used, random).forEach(function (w) {
            var options = shuffle([{ text: w.answer, right: true }].concat(w.fakes.map(function (f) { return { text: f, right: false }; })), random);
            rounds.push({ type: 'pick', topic: w.topic, options: options.map(function (o) { return o.text; }), answer: options.map(function (o) { return o.right; }).indexOf(true), explain: w.explain });
        });
        pickWithout(AprilFool.ORDER_SETS, APRILFOOL_PLAN.order, used, random).forEach(function (set) {
            rounds.push(orderRound(set.title, set.items.map(function (it) { return { name: it.label, rank: it.year, year: it.year }; }), set.explain, true, random));
        });
        var half = APRILFOOL_PLAN.tf / 2;
        var real = pickWithout(AprilFool.TRUE_OR_FALSE.filter(function (q) { return q.real; }), half, used, random);
        var fake = pickWithout(AprilFool.TRUE_OR_FALSE.filter(function (q) { return !q.real; }), half, used, random);
        real.concat(fake).forEach(function (q) { rounds.push({ type: 'tf', topic: q.topic, text: q.text, real: q.real, explain: q.explain }); });
        return { questions: shuffle(rounds, random), index: 0, score: 0, resolved: null, progress: 0, errors: 0, over: false };
    }

    function mixedQuestion(state) { return state.questions[state.index] || null; }

    // Moteur commun aux jeux de défis mêlés (poisson d'avril, Nouvel An chinois) : l'état d'une partie est { questions, index, score, resolved, progress,
    // errors, over } ; un défi est de type tf (vrai ou faux), pick (une bonne proposition parmi quatre) ou order (à classer).
    // « Vrai ou faux » : choix 0 = « vrai », 1 = « faux ». « La vraie guerre » : `choice` est l'indice de la proposition.
    // Renvoie ['right'] ou ['wrong'] (rien si la réponse n'est pas recevable ou si le défi est à classer).
    function mixedAnswer(state, choice) {
        var q = mixedQuestion(state);
        if (state.over || !q || state.resolved || q.type === 'order') return [];
        var right;
        if (q.type === 'tf') {
            if (choice !== 0 && choice !== 1) return [];
            right = (choice === 0) === q.real;
        } else {
            if (!(choice >= 0 && choice < q.options.length)) return [];
            right = choice === q.answer;
        }
        state.resolved = right ? 'right' : 'wrong';
        if (right) state.score += 1;
        return [state.resolved];
    }

    // À classer : on touche les événements du plus ancien au plus récent ; `item` est l'indice dans q.items. Renvoie ['ok'], ['miss'] (une erreur de
    // plus, le bon reste attendu) ou ['ok', 'done'] (le dernier placé : le défi est réussi s'il n'y a eu aucune erreur).
    function mixedTap(state, item) {
        var q = mixedQuestion(state);
        if (state.over || !q || state.resolved || q.type !== 'order' || !q.items[item]) return [];
        if (q.order.slice(0, state.progress).indexOf(item) !== -1) return [];
        if (q.order[state.progress] !== item) { state.errors += 1; return ['miss']; }
        state.progress += 1;
        if (state.progress < q.order.length) return ['ok'];
        state.resolved = state.errors === 0 ? 'right' : 'wrong';
        if (state.errors === 0) state.score += 1;
        return ['ok', 'done'];
    }

    function mixedNext(state) {
        if (state.over || !state.resolved) return [];
        state.index += 1;
        state.resolved = null;
        state.progress = 0;
        state.errors = 0;
        if (state.index >= state.questions.length) { state.over = true; return ['done']; }
        return ['next'];
    }

    function mixedPerfect(state) { return state.over && state.score === state.questions.length; }
    var aprilfoolQuestion = mixedQuestion, aprilfoolAnswer = mixedAnswer, aprilfoolTap = mixedTap, aprilfoolNext = mixedNext, aprilfoolPerfect = mixedPerfect;
    function normalizeAprilFool(raw) { return normalizeBest(raw, APRILFOOL_TOTAL); }
    function aprilfoolRecord(progress, score) { return recordBest(progress, score, APRILFOOL_TOTAL); }
    var APRILFOOL_TOTAL = APRILFOOL_PLAN.tf + APRILFOOL_PLAN.pick + APRILFOOL_PLAN.order;

    // --- Nouvel An chinois : le défi des douze animaux ---------------------------------------------------------------
    // Ouvert du 21 janvier au 6 mars (voir FETES) : le Nouvel An chinois tombe entre le 21 janvier et le 20 février, et la fête des Lanternes, quinze jours plus tard,
    // au plus tard le 6 mars — la fête entière est donc toujours couverte. Dix défis : 4 « vrai ou faux », 2 questions à choix multiple, 2 « quel animal pour cette année ? »
    // calculés au hasard, 2 « à classer » (l'ordre d'arrivée d'animaux à la course de l'Empereur de Jade, et les étapes de la fête). Dix sur dix offre la
    // tenue du Nouvel An chinois de Clio. Le moteur des défis (mixedAnswer, mixedTap, mixedNext, mixedPerfect) est celui du poisson d'avril.
    var CNY_PLAN = { tf: 4, pick: 2, zodiac: 2, order: 2 };
    var CNY_TOTAL = CNY_PLAN.tf + CNY_PLAN.pick + CNY_PLAN.zodiac + CNY_PLAN.order;
    var CNY_GIFT = { id: 'chinois', costume: 'costume-chinois', icon: '🧧' };
    var CNY_ANIMALS = ChineseNewYear.ANIMALS;

    // L'animal de l'année chinoise qui COMMENCE en l'an `year` du calendrier grégorien : 2020 est une année du Rat, et le cycle compte douze ans.
    function zodiacIndex(year) { return (((year - 4) % 12) + 12) % 12; }
    function zodiacAnimal(year) { return CNY_ANIMALS[zodiacIndex(year)]; }
    function animalLabel(animal) { return animal.icon + ' ' + animal.name; }

    // Un défi « quel animal ? » pour l'animal d'indice `index` : une année du passé au hasard (de 1948 à 2023), quatre propositions.
    function zodiacRound(index, random) {
        var first = 1948 + ((index - zodiacIndex(1948) + 12) % 12);
        var years = [];
        for (var y = first; y <= 2023; y += 12) years.push(y);
        var year = years[Math.floor(random() * years.length)];
        var animal = CNY_ANIMALS[index];
        var others = shuffle(CNY_ANIMALS.filter(function (a) { return a !== animal; }), random).slice(0, 3);
        var options = shuffle([{ text: animalLabel(animal), right: true }].concat(others.map(function (a) { return { text: animalLabel(a), right: false }; })), random);
        var rat = year - index;
        return { type: 'pick', topic: 'zodiac-' + animal.id, text: "L'année chinoise qui commence en " + year + " est celle de quel animal ?",
            options: options.map(function (o) { return o.text; }), answer: options.map(function (o) { return o.right; }).indexOf(true),
            explain: animal.name + ". Repère : " + rat + " est une année du Rat (2020 aussi : le cycle revient tous les douze ans), puis on avance de " + index + (index > 1 ? " animaux" : " animal") + " dans l'ordre " +
                CNY_ANIMALS.map(function (a) { return a.name.replace(/^(Le|La) /, ''); }).join(', ') + ". Attention : l'année chinoise ne commence qu'entre la fin janvier et la mi-février ; une personne née en janvier appartient donc à l'animal de l'année précédente." };
    }

    // L'ordre d'arrivée de quatre animaux à la course de la légende (les douze se classent dans l'ordre du cycle : le Rat premier, le Cochon dernier).
    function raceRound(random) {
        var picks = shuffle(CNY_ANIMALS.map(function (a, i) { return i; }), random).slice(0, 4).sort(function (a, b) { return a - b; });
        var items = picks.map(function (i) { return { name: animalLabel(CNY_ANIMALS[i]), rank: i }; });
        return orderRound("Dans la course de l'Empereur de Jade : du premier au dernier arrivé", items,
            "Dans l'ordre d'arrivée de la légende : " + picks.map(function (i) { return CNY_ANIMALS[i].name.replace(/^(Le|La) /, ''); }).join(', ') +
            ". Les douze animaux se classent ainsi : le Rat est premier, le Cochon dernier ; c'est aussi l'ordre des années du cycle.", false, random);
    }

    function createChineseNewYear(rng) {
        var random = rng || Math.random;
        var used = { race: true };
        var rounds = [raceRound(random)];
        pickWithout(ChineseNewYear.ORDER_SETS, CNY_PLAN.order - 1, used, random).forEach(function (set) {
            rounds.push(orderRound(set.title, set.items.map(function (it) { return { name: it.label, rank: it.rank }; }), set.explain, false, random));
        });
        pickWithout(ChineseNewYear.PICKS, CNY_PLAN.pick, used, random).forEach(function (q) {
            var options = shuffle([{ text: q.answer, right: true }].concat(q.wrongs.map(function (w) { return { text: w, right: false }; })), random);
            rounds.push({ type: 'pick', topic: q.topic, text: q.text, options: options.map(function (o) { return o.text; }), answer: options.map(function (o) { return o.right; }).indexOf(true), explain: q.explain });
        });
        shuffle(CNY_ANIMALS.map(function (a, i) { return i; }), random).slice(0, CNY_PLAN.zodiac).forEach(function (index) { rounds.push(zodiacRound(index, random)); });
        var half = CNY_PLAN.tf / 2;
        var real = pickWithout(ChineseNewYear.TRUE_OR_FALSE.filter(function (q) { return q.real; }), half, used, random);
        var fake = pickWithout(ChineseNewYear.TRUE_OR_FALSE.filter(function (q) { return !q.real; }), half, used, random);
        real.concat(fake).forEach(function (q) { rounds.push({ type: 'tf', topic: q.topic, text: q.text, real: q.real, explain: q.explain }); });
        return { questions: shuffle(rounds, random), index: 0, score: 0, resolved: null, progress: 0, errors: 0, over: false };
    }

    function chinesenewyearOpen(now) { return feteOpenOn('chinesenewyear', now); }
    function normalizeChineseNewYear(raw) { return normalizeBest(raw, CNY_TOTAL); }
    function chinesenewyearRecord(progress, score) { return recordBest(progress, score, CNY_TOTAL); }

    // --- Le quiz des fêtes : quel jeu s'ouvre quand ------------------------------------------------------------------
    // Chaque fête s'ouvre sur une période de dates fixes (début et fin incluses, mois de 0 à 11, dans la même année).
    // RÈGLE : les périodes ne se chevauchent JAMAIS (une seule fête ouverte à la fois, et « Prochaine fête » n'en cache aucune) ;
    // tests/minigamesCore.test.js le vérifie, ne pas en ajouter qui touchent une autre.
    var FETES = [
        { id: 'aprilfool', month: 3, day: 1, endMonth: 3, endDay: 1 },
        { id: 'halloween', month: 9, day: 31, endMonth: 9, endDay: 31 },
        { id: 'advent', month: 11, day: 1, endMonth: 11, endDay: 31 },
        { id: 'chinesenewyear', month: 0, day: 21, endMonth: 2, endDay: 6 }
    ];

    // Dans combien de jours une fête s'ouvre : 0 si elle est ouverte aujourd'hui, sinon le nombre de jours jusqu'à sa prochaine ouverture (l'an prochain
    // si elle est passée). Comparaison par dates calendaires (UTC) : l'heure d'été ne décale jamais d'un jour.
    function feteDaysUntil(fete, now) {
        var key = function (m, d) { return m * 100 + d; };
        var today = key(now.getMonth(), now.getDate());
        if (today >= key(fete.month, fete.day) && today <= key(fete.endMonth, fete.endDay)) return 0;
        var year = now.getFullYear() + (today < key(fete.month, fete.day) ? 0 : 1);
        return Math.round((Date.UTC(year, fete.month, fete.day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    }

    // La fête `id` est-elle ouverte ce jour-là ?
    function feteOpenOn(id, now) {
        for (var i = 0; i < FETES.length; i++) if (FETES[i].id === id) return feteDaysUntil(FETES[i], now) === 0;
        return false;
    }

    // Les fêtes de la plus proche à la plus lointaine : [{ id, days, window }] (`window` : ouverte sur plusieurs jours, comme l'Avent).
    function fetesOrder(now) {
        return FETES.map(function (f, i) {
            return { id: f.id, days: feteDaysUntil(f, now), window: f.endMonth !== f.month || f.endDay !== f.day, index: i };
        }).sort(function (a, b) { return a.days - b.days || a.index - b.index; }).map(function (f) { return { id: f.id, days: f.days, window: f.window }; });
    }

    return {
        APRILFOOL_TOTAL: APRILFOOL_TOTAL, APRILFOOL_GIFT: APRILFOOL_GIFT, aprilfoolOpen: aprilfoolOpen, createAprilFool: createAprilFool,
        aprilfoolQuestion: aprilfoolQuestion, aprilfoolAnswer: aprilfoolAnswer, aprilfoolTap: aprilfoolTap, aprilfoolNext: aprilfoolNext,
        aprilfoolPerfect: aprilfoolPerfect, normalizeAprilFool: normalizeAprilFool, aprilfoolRecord: aprilfoolRecord,
        mixedQuestion: mixedQuestion, mixedAnswer: mixedAnswer, mixedTap: mixedTap, mixedNext: mixedNext, mixedPerfect: mixedPerfect,
        CNY_TOTAL: CNY_TOTAL, CNY_GIFT: CNY_GIFT, createChineseNewYear: createChineseNewYear, chinesenewyearOpen: chinesenewyearOpen, zodiacAnimal: zodiacAnimal,
        normalizeChineseNewYear: normalizeChineseNewYear, chinesenewyearRecord: chinesenewyearRecord,
        FETES: FETES, feteDaysUntil: feteDaysUntil, feteOpenOn: feteOpenOn, fetesOrder: fetesOrder,
        HALLOWEEN_TOTAL: Halloween.QUESTIONS.length, HALLOWEEN_GIFT: HALLOWEEN_GIFT, halloweenOpen: halloweenOpen,
        createHalloween: createHalloween, halloweenQuestion: halloweenQuestion, halloweenAnswer: halloweenAnswer,
        halloweenNext: halloweenNext, halloweenPerfect: halloweenPerfect, normalizeHalloween: normalizeHalloween, halloweenRecord: halloweenRecord,
        toRoman: toRoman, fromRoman: fromRoman, centuryOf: centuryOf, centuryName: centuryName, centurySpan: centurySpan, centuryRank: centuryRank,
        ROMAN_PLAN: ROMAN_PLAN, createRoman: createRoman, romanQuestion: romanQuestion, romanAnswer: romanAnswer, romanTap: romanTap, romanNext: romanNext,
        ADVENT_DAYS: ADVENT_DAYS, ADVENT_CATCH_UP: ADVENT_CATCH_UP, ADVENT_GIFTS: ADVENT_GIFTS,
        adventToday: adventToday, adventOpen: adventOpen, adventMissed: adventMissed, adventGifts: adventGifts,
        adventContent: adventContent, adventQuestion: adventQuestion,
        normalizeAdvent: normalizeAdvent, adventRecord: adventRecord, adventCounts: adventCounts
    };
}));
