// =========================================================================
// === HISTORIAXE — LA GRANDE FRISE : MOTEUR (pur, sans DOM) ===
// =========================================================================
// Une frise du monde où l'on voit, au même endroit, ce qui se passe en même temps dans chaque aire : les périodes en barres (une rangée =
// un découpage sans trou ni recouvrement), les événements du jeu en points. Le principe vient de la Chronologie de TorahAxe ; ce qui change :
//   - la règle est À PALIERS : le jeu compte ~600 fois plus d'événements par siècle vers 1900 que vers −2000, une échelle fixe est
//     impossible. Chaque palier a sa vitesse (px par année), la règle le dit, et tout ce qui est avant −3300 tient en un bloc (« avant l'écriture ») ;
//   - l'aire d'un événement se CALCULE (thème national, sinon code pays) : rien n'est saisi sur les événements ;
//   - les périodes viennent de deux sources : js/periodSystems.js (déjà rédigées) et js/friseMondeData.js (écrites pour la frise).
// Testé dans tests/friseMondeCore.test.js.
//
// Un événement de la frise : { id, date, titre, aire, pays, themeId, rang } ; `rang` 1 = repère (montré dès « Siècles »), 2 = incontournable
// du thème (montré en « Détail »), 3 = autre (jamais montré comme point, mais compté dans la densité et dans « Jouer »).
// Une période : { id, name, from, to, f, t, approx, note, st ('ex' | 'new'), aire, rowId, row, aires?, theme?, pays? } ; from/to null = ouvert, f/t = ±Infinity.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./friseMondeData.js'), require('./periodSystems.js'));
    else root.FriseMonde = factory(root.FriseMondeData, root.PeriodSystems);
}(typeof self !== 'undefined' ? self : this, function (Data, PS) {
    'use strict';

    var START = -3300;      // avant : un seul bloc, « avant l'écriture »
    var END = 2025;
    var STUB = 78;          // largeur (px) du bloc d'avant l'écriture
    // Les paliers : vitesse (px par année à l'échelle 1) et taille des cases de la bande de densité.
    var SEGS = [
        { a: -3300, b: -800, k: 0.10, bin: 250 },
        { a: -800, b: 500, k: 0.22, bin: 100 },
        { a: 500, b: 1500, k: 0.30, bin: 100 },
        { a: 1500, b: 1800, k: 0.90, bin: 50 },
        { a: 1800, b: 1900, k: 2.40, bin: 25 },
        { a: 1900, b: 2025, k: 3.40, bin: 25 }
    ];
    // Les niveaux de détail : échelle et événements montrés (rang maximal ; 0 = les périodes seules).
    var LEVELS = [
        { id: 'overview', k: 0.8, rang: 0 },
        { id: 'centuries', k: 1.7, rang: 1 },
        { id: 'detail', k: 3.4, rang: 2 }
    ];
    var STEPS = [5, 10, 25, 50, 100, 250, 500, 1000];

    // --- Années ------------------------------------------------------------------------------------------------------------------------
    function yearLabel(y) { return y < 0 ? (-y) + ' av. J.-C.' : String(y); }
    function spanLabel(p) {
        var ap = p.approx ? '≈ ' : '';
        return ap + (p.from === null ? '…' : yearLabel(p.from)) + ' – ' + (p.to === null ? '…' : yearLabel(p.to));
    }
    function tickLabel(y) { return y === 0 ? 'J.-C.' : (y < 0 ? (-y) + ' av.' : String(y)); }

    // --- L'échelle à paliers -------------------------------------------------------------------------------------------------------------
    // x(année) en px depuis le bord gauche de la frise (le bloc d'avant l'écriture occupe [0, STUB]) ; year(x) en est l'inverse.
    function scale(k) {
        function x(y) {
            if (y === null || y <= START) return STUB;
            var px = STUB;
            for (var i = 0; i < SEGS.length; i++) {
                var s = SEGS[i];
                if (y >= s.b) px += (s.b - s.a) * s.k * k;
                else return px + (y - s.a) * s.k * k;
            }
            return px;
        }
        function year(px) {
            if (px <= STUB) return START;
            var rest = px - STUB;
            for (var i = 0; i < SEGS.length; i++) {
                var s = SEGS[i], w = (s.b - s.a) * s.k * k;
                if (rest <= w) return Math.round(s.a + rest / (s.k * k));
                rest -= w;
            }
            return END;
        }
        return { k: k, x: x, year: year, width: x(END) };
    }
    // Pas de graduation d'un palier : le plus petit qui laisse au moins 50 px entre deux repères.
    function stepFor(seg, k) {
        for (var i = 0; i < STEPS.length; i++) if (STEPS[i] * seg.k * k >= 50) return STEPS[i];
        return STEPS[STEPS.length - 1];
    }
    // Les graduations de la règle : { year, x, label, major }.
    function ticks(k) {
        var sc = scale(k), out = [];
        SEGS.forEach(function (s) {
            var st = stepFor(s, k);
            for (var y = Math.ceil(s.a / st) * st; y < s.b; y += st) {
                out.push({ year: y, x: sc.x(y), label: tickLabel(y), major: y === 0 || y % (st * 2) === 0 });
            }
        });
        out.push({ year: END, x: sc.x(END), label: String(END), major: true });
        return out;
    }
    // Les bandes « 1 graduation = N ans », une par palier.
    function strips(k) {
        var sc = scale(k);
        return SEGS.map(function (s) { return { from: s.a, to: s.b, x: sc.x(s.a), w: sc.x(s.b) - sc.x(s.a), step: stepFor(s, k) }; });
    }

    // --- Le modèle : aires, rangées, périodes -----------------------------------------------------------------------------------------------
    function makePeriod(aire, row, tuple, i) {
        var from = tuple[1], to = tuple[2];
        var p = {
            id: aire.id + '/' + row.id + '/' + i, name: tuple[0], from: from, to: to,
            f: from === null ? -Infinity : from, t: to === null ? Infinity : to,
            approx: (tuple[3] || '').indexOf('a') >= 0, note: tuple[4] || '', st: 'new', aire: aire.id, rowId: row.id, row: row.name
        };
        var extra = tuple[5];
        if (typeof extra === 'string') p.theme = extra;
        else if (Array.isArray(extra)) p.aires = extra.slice();
        if (typeof tuple[6] === 'string') p.theme = tuple[6];
        if (!p.theme && row.theme) p.theme = row.theme;
        if (row.pays) p.pays = row.pays.slice();
        return p;
    }
    function systemPeriods(aire, row) {
        var sys = (PS.byId ? (typeof PS.byId === 'function' ? PS.byId(row.systeme) : PS.byId[row.systeme]) : null) || PS.SYSTEMS.filter(function (s) { return s.id === row.systeme; })[0];
        if (!sys) return [];
        return sys.periods.slice(row.skip || 0).map(function (p, i) {
            return {
                id: aire.id + '/' + row.id + '/' + (p.id || i), name: p.name.replace(/ \(vers [^)]*\)/, ''), from: p.start, to: p.end,
                f: p.start === null ? -Infinity : p.start, t: p.end === null ? Infinity : p.end, approx: false, note: p.bounds || '', debated: p.debated || '',
                st: 'ex', aire: aire.id, rowId: row.id, row: row.name, pays: row.pays ? row.pays.slice() : undefined, systeme: row.systeme
            };
        });
    }
    // Le modèle complet. { aires: [{ id, name, short, transversal, rows: [{ id, name, pays, periods }] }], ribbon, periods, byId }.
    function build() {
        var aires = Data.AIRES.map(function (a) {
            var rows;
            if (a.transversal) {
                rows = [{ id: 'empires', name: '', periods: Data.EMPIRES.map(function (t, i) {
                    var p = makePeriod(a, { id: 'empires', name: '' }, [t[0], t[1], t[2], t[3], t[4], t[5], t[6]], i);
                    return p;
                }) }];
            } else {
                rows = (Data.ROWS[a.id] || []).map(function (r) {
                    var periods = r.systeme ? systemPeriods(a, r) : r.periods.map(function (t, i) { return makePeriod(a, r, t, i); });
                    return { id: r.id, name: r.name, pays: r.pays || null, periods: periods };
                });
            }
            return { id: a.id, name: a.name, short: a.short, transversal: !!a.transversal, rows: rows };
        });
        var france = PS.SYSTEMS.filter(function (s) { return s.id === 'france'; })[0];
        var ribbon = france.periods.map(function (p, i) {
            return { id: 'reperes/' + i, name: p.name, from: p.start, to: p.end, f: p.start === null ? -Infinity : p.start, t: p.end === null ? Infinity : p.end, st: 'ex', aire: 'reperes', note: p.bounds || '', debated: p.debated || '' };
        });
        var periods = [], byId = {};
        aires.forEach(function (a) { a.rows.forEach(function (r) { r.periods.forEach(function (p) { periods.push(p); byId[p.id] = p; }); }); });
        ribbon.forEach(function (p) { byId[p.id] = p; });
        return { aires: aires, ribbon: ribbon, periods: periods, byId: byId };
    }

    // --- Ce qui se passe en même temps ------------------------------------------------------------------------------------------------------
    // Les périodes en cours une année donnée, par aire : { idAire: [période, …] }. `skip` : des aires masquées.
    function activeAt(model, year, skip) {
        var out = {};
        model.aires.forEach(function (a) {
            if (skip && skip[a.id]) return;
            var list = [];
            a.rows.forEach(function (r) { r.periods.forEach(function (p) { if (p.f <= year && year < p.t) list.push(p); }); });
            if (list.length) out[a.id] = list;
        });
        return out;
    }
    function midYear(p) {
        var f = p.f === -Infinity ? START : Math.max(p.f, START), t = p.t === Infinity ? END : Math.min(p.t, END);
        return Math.round((f + t) / 2);
    }
    // Pendant la période, ailleurs : dans chaque autre aire, la période en cours à la mi-période qui s'y trouve le plus au centre.
    function contemporains(model, period, skip) {
        var mid = midYear(period), act = activeAt(model, mid, skip), out = [];
        Object.keys(act).forEach(function (id) {
            if (id === period.aire || id === 'empires') return;
            var best = act[id].slice().sort(function (a, b) { return Math.abs(midYear(a) - mid) - Math.abs(midYear(b) - mid); })[0];
            out.push(best);
        });
        return out;
    }

    // --- Mise en rangées ----------------------------------------------------------------------------------------------------------------------
    // Les barres qui se chevauchent (la voie des empires) vont sur des rangées différentes : renvoie un tableau de rangées de périodes.
    function packRows(periods, sc) {
        var ends = [], rows = [];
        periods.slice().sort(function (a, b) { return a.f - b.f || a.t - b.t; }).forEach(function (p) {
            var left = sc.x(p.f), right = sc.x(p.t) + 4, i = 0;
            while (ends[i] !== undefined && ends[i] > left) i++;
            ends[i] = right;
            (rows[i] = rows[i] || []).push(p);
        });
        return rows;
    }
    // Les étiquettes des points : au plus `maxRows` rangées, un point qui ne trouve pas de place est écarté.
    // items : [{ id, year, label }] triés par l'appelant ou non ; renvoie [{ item, x, row }].
    function layoutLabels(items, sc, opts) {
        var o = opts || {}, charW = o.charW || 5.4, pad = o.pad || 22, gap = o.gap || 6, maxRows = o.maxRows || 3;
        var ends = [], placed = [];
        items.slice().sort(function (a, b) { return a.year - b.year; }).forEach(function (item) {
            var x = sc.x(item.year), w = pad + item.label.length * charW, i = 0;
            while (i < maxRows && ends[i] !== undefined && ends[i] > x) i++;
            if (i >= maxRows) return;
            ends[i] = x + w + gap;
            placed.push({ item: item, x: x, row: i });
        });
        return placed;
    }

    // Étiquettes empilées sur UNE colonne (la vue verticale : le temps descend, une étiquette tient sur `h` px) : une étiquette qui chevaucherait
    // la précédente est écartée. items : [{ id, year }] ; renvoie [{ item, y }], y en px depuis le haut de la frise.
    function layoutStack(items, sc, h, gap) {
        var end = -Infinity, placed = [];
        items.slice().sort(function (a, b) { return a.year - b.year; }).forEach(function (item) {
            var y = sc.x(item.year);
            if (y < end) return;
            end = y + (h || 24) + (gap || 2);
            placed.push({ item: item, y: y });
        });
        return placed;
    }

    // --- La vue verticale : trois colonnes, chacune une rangée d'une aire --------------------------------------------------------------------
    // Les rangées qu'on peut mettre en colonne : celles des aires (pas la voie des empires, dont les barres se recouvrent).
    function columnChoices(model) {
        return model.aires.filter(function (a) { return !a.transversal && a.rows.length; });
    }
    // Les colonnes de départ : l'Occident, le monde arabo-musulman et la Chine.
    function defaultColumns(model) {
        var wanted = [['europe', 'occident'], ['mo', 'islam'], ['asie-est', 'chine']], choices = columnChoices(model);
        return wanted.map(function (w, i) {
            var a = choices.filter(function (x) { return x.id === w[0]; })[0] || choices[i % choices.length];
            var r = a.rows.filter(function (x) { return x.id === w[1]; })[0] || a.rows[0];
            return { aire: a.id, row: r.id };
        });
    }
    // Une colonne { aire, row } → { aire, row } du modèle ; une rangée qui n'existe plus devient la première de l'aire, une aire inconnue la première.
    function columnRow(model, col) {
        var choices = columnChoices(model);
        var a = choices.filter(function (x) { return x.id === (col && col.aire); })[0] || choices[0];
        var r = a.rows.filter(function (x) { return x.id === (col && col.row); })[0] || a.rows[0];
        return { aire: a, row: r };
    }
    // Les événements d'une rangée : ceux de son aire, restreints aux pays de la rangée quand elle en a.
    function rowEvents(events, aire, row) {
        return events.filter(function (e) {
            if (e.aire !== aire.id) return false;
            return !(row.pays && row.pays.length) || (!!e.pays && row.pays.indexOf(e.pays) >= 0);
        });
    }

    // --- Les mondes du Chemin du Temps, en ruban ----------------------------------------------------------------------------------------------
    // worlds : PathCore.WORLDS ({ id, from, to, island?, icon }) ; titleOf(world) donne le nom affiché. Une période par monde, sur la voie « chemin ».
    function worldPeriods(worlds, titleOf) {
        return worlds.map(function (w) {
            var from = w.from < START ? null : w.from, to = w.to > END ? null : w.to;
            return {
                id: 'chemin/' + w.id, name: titleOf ? titleOf(w) : w.id, from: from, to: to,
                f: from === null ? -Infinity : from, t: to === null ? Infinity : to, approx: false, note: '', st: 'ex', aire: 'chemin',
                rowId: 'chemin', row: '', world: w.id, island: !!w.island, icon: w.icon || ''
            };
        });
    }

    // --- L'aire d'un événement ------------------------------------------------------------------------------------------------------------------
    // Thème national, sinon code pays de l'événement ; null sans lieu (biographies, religions, arts… ne sont pas posés sur la frise).
    function countryOfTheme(themeId) {
        var m = /^thm_(.+)$/.exec(themeId || '');
        if (!m) return null;
        var c = Data.THEME_ISO_FIX[m[1]] || m[1];
        return /^[a-z]{2,4}$/.test(c) ? c : null;
    }
    function aireOf(themeId, pays) {
        var t = Data.THEME_AIRE[themeId];
        if (t) return { aire: t[0], pays: t[0] === 'empires' ? null : countryOfTheme(themeId) };
        var iso = typeof pays === 'string' && /^[A-Za-z]{2}$/.test(pays) ? pays.toUpperCase() : '';
        if (iso && Data.COUNTRY_AIRE[iso]) return { aire: Data.COUNTRY_AIRE[iso], pays: iso.toLowerCase() };
        return { aire: null, pays: iso ? iso.toLowerCase() : null };
    }
    function factKey(evt) {
        return evt.wikipedia ? String(evt.wikipedia).toLowerCase() + '|' + evt.date : 'id:' + evt.id;
    }
    // identifiant d'un repère → son aire (Data.REPERES : { aire: [identifiants] }).
    function reperesMap(reperes) {
        var map = {};
        Object.keys(reperes).forEach(function (aire) { reperes[aire].forEach(function (id) { map[id] = aire; }); });
        return map;
    }
    // Les événements de la frise, depuis les entrées { event, theme } de getAllEventsWithLocation(). Un même fait raconté par plusieurs thèmes
    // n'est gardé qu'une fois, de préférence avec une aire. `reperes` : { identifiant: aire } ; un repère garde son titre et son aire, quel que soit le thème
    // qui le porte.
    function indexEvents(entries, reperes) {
        var rep = reperes || reperesMap(Data.REPERES);
        var byKey = {}, out = [];
        entries.forEach(function (entry) {
            var evt = entry.event, theme = entry.theme;
            if (!evt || typeof evt.date !== 'number' || !theme) return;
            if (entry.category && entry.category.isCustomCategory) return;
            var loc = aireOf(theme.id, evt.pays);
            var essential = !!(theme.essentiel && theme.essentiel.indexOf(evt.id) >= 0);
            var repAire = rep[evt.id] || null;
            var item = { id: evt.id, date: evt.date, titre: evt.titre, aire: repAire || loc.aire, pays: loc.pays, themeId: theme.id, rang: repAire ? 1 : (essential ? 2 : 3), ref: evt, key: factKey(evt) };
            var key = item.key, seen = byKey[key];
            if (!seen) { byKey[key] = item; out.push(item); return; }
            if (repAire) {
                // Le repère a la priorité : son titre, son aire, sa fiche.
                seen.id = evt.id; seen.titre = evt.titre; seen.ref = evt; seen.aire = repAire; seen.rang = 1;
                return;
            }
            if (!seen.aire && item.aire) { seen.aire = item.aire; seen.pays = item.pays; seen.themeId = item.themeId; }
            if (item.rang < seen.rang) seen.rang = item.rang;
        });
        return out;
    }
    function eventsOfAire(events, aire) { return events.filter(function (e) { return e.aire === aire; }); }

    // --- Densité d'événements (la bande fine sous le titre d'une aire) -------------------------------------------------------------------------
    // { idAire: [[comptes d'un palier], …] } ; une case = `bin` années.
    function heat(events) {
        var out = {};
        events.forEach(function (e) {
            if (!e.aire || e.date < START || e.date >= END) return;
            var h = out[e.aire] || (out[e.aire] = SEGS.map(function (s) { var n = Math.ceil((s.b - s.a) / s.bin), a = []; for (var i = 0; i < n; i++) a.push(0); return a; }));
            for (var i = 0; i < SEGS.length; i++) {
                var s = SEGS[i];
                if (e.date >= s.a && e.date < s.b) { h[i][Math.floor((e.date - s.a) / s.bin)]++; break; }
            }
        });
        return out;
    }
    // Les cases visibles d'une aire : [{ x, w, v }], v entre 0 et 1.
    function heatCells(h, sc) {
        if (!h) return [];
        var max = 1; h.forEach(function (a) { a.forEach(function (v) { if (v > max) max = v; }); });
        var cells = [];
        SEGS.forEach(function (s, i) {
            h[i].forEach(function (v, j) {
                if (!v) return;
                var a = s.a + j * s.bin, b = Math.min(a + s.bin, s.b);
                cells.push({ x: sc.x(a), w: sc.x(b) - sc.x(a), v: 0.18 + 0.82 * Math.sqrt(v / max) });
            });
        });
        return cells;
    }

    // --- Jouer une période / progression ----------------------------------------------------------------------------------------------------------
    // Les événements du jeu d'une période : ceux de son thème si elle en a un (les empires), sinon ceux des pays de sa rangée dans la fenêtre,
    // sinon ceux de l'aire entière.
    function periodEvents(period, events) {
        return events.filter(function (e) {
            if (e.date < period.f || e.date >= period.t) return false;
            if (period.theme) return e.themeId === period.theme;
            if (period.aire === 'empires') return false;
            if (e.aire !== period.aire) return false;
            if (period.pays && period.pays.length) return !!e.pays && period.pays.indexOf(e.pays) >= 0;
            return true;
        });
    }
    // Progression d'une liste d'événements d'après les boîtes de révision espacée (js/srs.js) : { total, tested, weak, pct } ; pct null si rien n'est testé.
    // Même règle que la page Progression : boîte / 5 pour chaque événement rencontré, rapportée à tous les événements.
    function mastery(list, srs) {
        var tested = 0, weak = 0, sum = 0;
        list.forEach(function (e) {
            var s = srs && srs[e.id];
            if (!s) return;
            tested++; sum += (s.box || 1) / 5 * 100;
            if (s.failCount > 0 && s.box < 5) weak++;
        });
        return { total: list.length, tested: tested, weak: weak, pct: tested > 0 ? Math.round(sum / list.length) : null };
    }
    // Couleur d'un point : 'ok' (boîte 4 ou 5), 'todo' (rencontré, à consolider), 'new' (jamais rencontré).
    function eventState(id, srs) {
        var s = srs && srs[id];
        if (!s) return 'new';
        return (s.box || 1) >= 4 ? 'ok' : 'todo';
    }

    // --- Recherche -------------------------------------------------------------------------------------------------------------------------------
    function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' '); }
    // Périodes et repères dont le nom contient la requête, les périodes d'abord. Renvoie [{ kind: 'period' | 'event', item }].
    function search(model, events, query, max) {
        var q = norm(query).trim();
        if (!q) return [];
        var out = [];
        model.periods.forEach(function (p) { if (norm(p.name).indexOf(q) >= 0) out.push({ kind: 'period', item: p }); });
        events.forEach(function (e) { if (e.aire && e.rang <= 2 && norm(e.titre).indexOf(q) >= 0) out.push({ kind: 'event', item: e }); });
        return out.slice(0, max || 12);
    }

    return {
        START: START, END: END, STUB: STUB, SEGS: SEGS, LEVELS: LEVELS,
        yearLabel: yearLabel, spanLabel: spanLabel, tickLabel: tickLabel,
        scale: scale, stepFor: stepFor, ticks: ticks, strips: strips,
        build: build, activeAt: activeAt, midYear: midYear, contemporains: contemporains,
        packRows: packRows, layoutLabels: layoutLabels, layoutStack: layoutStack,
        columnChoices: columnChoices, defaultColumns: defaultColumns, columnRow: columnRow, rowEvents: rowEvents, worldPeriods: worldPeriods,
        countryOfTheme: countryOfTheme, aireOf: aireOf, factKey: factKey, reperesMap: reperesMap, indexEvents: indexEvents, eventsOfAire: eventsOfAire,
        heat: heat, heatCells: heatCells, periodEvents: periodEvents, mastery: mastery, eventState: eventState, search: search
    };
}));
