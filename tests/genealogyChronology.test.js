// Les 48 prophètes de Rachi et la chronologie des règnes (js/genealogyChronology.js).

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/genealogyChronology.js');
const G = require('../js/genealogyCore.js');

test('la liste de Rachi : 46 prophètes nommés, numérotés de 1 à 46, puis les deux qu\'il ne connaît pas (47 et 48)', () => {
    const named = C.PROPHETS48.filter((p) => !p.unknown);
    assert.equal(named.length, 46);
    named.forEach((p, i) => assert.equal(p.n, i + 1));
    const unknown = C.PROPHETS48.filter((p) => p.unknown);
    assert.equal(unknown.length, 1);
    assert.equal(unknown[0].unknown, 2);
    assert.equal(unknown[0].n + unknown[0].unknown - 1, 48);
    named.forEach((p) => { assert.match(p.he, /[\u0590-\u05FF]/, p.fr); assert.ok(p.fr.length > 2, p.n); });
    // Les noms que Rachi donne en premier : les patriarches, Moïse, Aaron, Josué, Pin'has.
    assert.deepEqual(named.slice(0, 7).map((p) => p.he), ['אברהם', 'יצחק', 'יעקב', 'משה', 'אהרן', 'יהושע', 'פנחס']);
    assert.equal(named[45].he, 'מרדכי בלשן');
    // Chaque prophète nommé a un verset, sauf Éli (sans verset précis).
    named.filter((p) => p.n !== 9).forEach((p) => assert.ok(p.ref, p.fr));
    // Daniel est remplacé par Chemaya (Rachi, Meguila 3a et 14a).
    assert.match(named[37].fr, /Chemaya/);
    assert.match(named[37].note, /Daniel/);
    assert.match(C.PROPHETS48_SOURCE, /Meguila 14a/);
});

test('les prophètes de la liste qui sont dans l\'arbre renvoient à des personnes qui existent', () => {
    const linked = C.PROPHETS48.filter((p) => p.id);
    assert.ok(linked.length >= 25, 'liés : ' + linked.length);
    linked.forEach((p) => assert.ok(G.byId(p.id), p.id));
    assert.equal(new Set(linked.map((p) => p.id)).size, linked.length);
});

test('les règnes : 20 rois de Juda et 19 rois d\'Israël, chacun avec sa durée et les dates des quatre chronologues', () => {
    assert.equal(C.JUDAH.length, 20);
    assert.equal(C.ISRAEL.length, 19);
    assert.deepEqual(C.SCHOLARS, ['thiele', 'albright', 'galil', 'kitchen']);
    [...C.JUDAH, ...C.ISRAEL].forEach((k) => {
        assert.ok(k.fr && k.length, k.fr);
        C.SCHOLARS.forEach((s) => assert.match(k.dates[s], /^\d{3}(–\d{3})?(\/\d{2})?(–\d{3})?(\/\d{2})?$/, k.fr + ' ' + s));
        if (k.id) assert.ok(G.byId(k.id), k.id);
    });
    assert.equal(C.JUDAH[0].fr, 'Roboam');
    assert.equal(C.JUDAH[19].fr, 'Sédécias');
    assert.equal(C.ISRAEL[0].fr, 'Jéroboam');
    assert.equal(C.ISRAEL[18].fr, 'Osée');
    // Les rois de Juda dans l'arbre sont les mêmes que la liste « Rois de Juda » ; ceux d'Israël dans l'arbre, les 13 premiers.
    assert.deepEqual(C.JUDAH.map((k) => k.id), G.ROLES.judah);
    assert.deepEqual(C.ISRAEL.filter((k) => k.id).map((k) => k.id), G.ROLES.israel);
    // Thiele : Roboam 931–913 ; la destruction de Jérusalem en 586 ; la chute de Samarie en 722.
    assert.equal(C.dateOf(C.JUDAH[0], 'thiele'), '931–913');
    assert.equal(C.dateOf(C.JUDAH[19], 'thiele'), '597–586');
    assert.equal(C.dateOf(C.ISRAEL[18], 'thiele'), '732–722');
    assert.equal(C.dateOf(C.JUDAH[0], 'inconnu'), '931–913');
});

test('les dates sont cohérentes : chaque règne finit où le suivant commence (à un ou deux ans près) pour Thiele, en Juda', () => {
    const years = (d) => d.split('–').map((x) => parseInt(x, 10));
    for (let i = 1; i < C.JUDAH.length; i++) {
        const prevEnd = years(C.JUDAH[i - 1].dates.thiele).pop();
        const start = years(C.JUDAH[i].dates.thiele)[0];
        // Ozias et Jotham, Jotham et Achaz, Achaz et Ézéchias : des corégences, d'où des écarts plus grands.
        assert.ok(Math.abs(prevEnd - start) <= 8, C.JUDAH[i].fr + ' : ' + prevEnd + ' / ' + start);
    }
    // La durée du texte et l'écart de Thiele concordent pour les règnes isolés (± 2 ans) : Josias 31 ans = 641–609 ; Manassé 55 ans = 687–643 (44 : corégence).
    assert.equal(parseInt(C.JUDAH[15].length, 10), 31);
    const [a, b] = C.JUDAH[15].dates.thiele.split('–').map(Number);
    assert.ok(Math.abs((a - b) - 31) <= 2);
});

test('les deux datations : les repères en années de la création, convertis en années avant J.-C.', () => {
    assert.equal(C.CREATION_OFFSET, 3761);
    const bce = Object.fromEntries(C.ANCHORS.map((a) => [a.id, C.anchorBce(a)]));
    assert.equal(bce.exodus, 1313);
    assert.equal(bce.david, 877);
    assert.equal(bce.temple, 833);
    assert.equal(bce.division, 797);
    assert.equal(bce.destruction, 423);                      // la destruction du premier Temple, 3338, selon la tradition
    // Écart avec les historiens à la destruction : 586 - 423 = 163 ans.
    assert.equal(586 - bce.destruction, 163);
    // Entre la fondation du Temple et sa destruction : 410 ans (Yoma 9a) ; le Temple est bâti 480 ans après la sortie d'Égypte (1 Rois 6:1).
    assert.equal(C.ANCHORS.find((a) => a.id === 'destruction').am - C.ANCHORS.find((a) => a.id === 'temple').am, 410);
    assert.equal(C.ANCHORS.find((a) => a.id === 'temple').am - C.ANCHORS.find((a) => a.id === 'exodus').am, 480);
    // David et Salomon règnent chacun quarante ans : de David à la division, 80 ans.
    assert.equal(C.ANCHORS.find((a) => a.id === 'division').am - C.ANCHORS.find((a) => a.id === 'david').am, 80);
    C.ANCHORS.forEach((a) => assert.ok(a.historians && a.ref, a.id));
});

test('la datation traditionnelle roi par roi : les quatre totaux du Seder Olam se vérifient sur la chaîne', () => {
    const T = C.TRAD, L = (id) => C.JUDAH.find((k) => k.id === id);
    const len = (id) => parseInt(L(id).length, 10);
    // Chaque roi de Juda est daté, avec une durée qui colle à celle du texte (sauf les règnes de trois mois et Jotham/Joram, voir plus bas).
    assert.equal(Object.keys(T).length, 20);
    C.JUDAH.forEach((k) => assert.ok(T[k.id], k.id));
    ['rehoboam', 'abijam', 'asa_roi', 'josaphat', 'joas', 'amatsia', 'azaria', 'achaz', 'ezechias', 'manasse_roi', 'amon_roi', 'josias', 'jehoiakim', 'zedekiah'].forEach((id) => {
        assert.equal(T[id][1] - T[id][0], len(id), id + ' : la durée du texte');
    });
    // 1. Roboam commence à la division (2964) ; Asa commence la 20e année de Jéroboam : 17 + 3 = 20 (SO 16).
    assert.equal(T.rehoboam[0], 2964);
    assert.equal(T.asa_roi[0] - T.rehoboam[0], 20);
    assert.equal(T.asa_roi[1] - T.asa_roi[0], 41);
    // 2. Les règnes se suivent : la fin de l'un est le début du suivant, sauf Joram (chevauche Josaphat de 4 ans) et Jotham (dans les années d'Ozias).
    const order = C.JUDAH.map((k) => k.id).filter((id) => id !== 'jotham_roi');
    for (let i = 1; i < order.length; i++) {
        const prev = T[order[i - 1]], cur = T[order[i]];
        if (order[i] === 'joram_roi') assert.equal(prev[1] - cur[0], 4, 'chevauchement de Josaphat et de Joram');
        else assert.equal(cur[0], prev[1], order[i] + ' commence où finit ' + order[i - 1]);
    }
    assert.ok(T.jotham_roi[0] > T.azaria[0] && T.jotham_roi[1] === T.azaria[1], 'Jotham finit avec Ozias');
    assert.equal(T.jotham_roi[1] - T.jotham_roi[0], 16);
    // 3. 155 ans de la fondation du Temple (2928) à la réfection de Joas, en sa 23e année (SO 18).
    const temple = C.ANCHORS.find((a) => a.id === 'temple').am;
    assert.equal(T.joas[0] + 22 - temple, 155);
    // 4. 218 ans de la réfection de Joas à celle de Josias, en sa 18e année (SO 24).
    assert.equal((T.josias[0] + 17) - (T.joas[0] + 22), 218);
    // 5. Le premier Temple tient 410 ans : la 11e année de Sédécias est 3338 (à un an près : deux règnes de trois mois).
    assert.ok(Math.abs(C.ANCHORS.find((a) => a.id === 'destruction').am - T.zedekiah[1]) <= 1);
    // Le tableau de Chabad (Ézéchias 3199, Manassé 3228) à un an près.
    assert.ok(Math.abs(T.ezechias[0] - 3199) <= 1);
    assert.ok(Math.abs(T.manasse_roi[0] - 3228) <= 1);
    // Le total des durées (Jotham étant dans Ozias), moins les 4 ans de chevauchement, retombe sur les 374 ans de 2964 à 3338, à un an près (les mois).
    const sum = ['rehoboam', 'abijam', 'asa_roi', 'josaphat', 'joram_roi', 'achazia', 'athalie', 'joas', 'amatsia', 'azaria', 'achaz', 'ezechias', 'manasse_roi', 'amon_roi', 'josias', 'jehoiakim', 'zedekiah'].reduce((n, id) => n + len(id), 0);
    assert.equal(sum, 17 + 3 + 41 + 25 + 8 + 1 + 6 + 40 + 29 + 52 + 16 + 29 + 55 + 2 + 31 + 11 + 11);
    assert.ok(Math.abs(sum - 4 - 374) <= 1, 'durées moins le chevauchement = 374 ans (± les mois)');
});

test('la conversion en années avant J.-C. : l\'année N de la création est 3761 − N', () => {
    const k = C.JUDAH[0];
    const t = C.traditional(k);
    assert.equal(t.startBce, 797);
    assert.equal(t.endBce, 780);
    assert.equal(C.traditional(C.JUDAH[19]).endBce, 3761 - 3337);
    ['anchor', 'chain', 'approx'].forEach((st) => assert.ok(C.JUDAH.some((x) => C.traditional(x).status === st), st));
    assert.match(C.TRADITION_METHOD, /Seder Olam/);
    assert.match(C.TRADITION_METHOD, /155/);
    assert.match(C.TRADITION_METHOD, /218/);
});

test('les rois d\'Israël : synchronismes des Rois, dates déduites pour ceux dont le roi de Juda est ancré, synchronisme seul ensuite', () => {
    const find = (fr) => C.ISRAEL.find((k) => k.fr === fr);
    const at = (fr) => C.traditional(find(fr));
    assert.equal(at('Jéroboam').start, 2964);
    assert.equal(at('Nadab').start, C.TRAD.asa_roi[0] + 1);          // la 2e année d'Asa (1 Rois 15:25)
    assert.equal(at('Baasha').start, C.TRAD.asa_roi[0] + 2);
    assert.equal(at('Omri').start, C.TRAD.asa_roi[0] + 30);          // la 31e année d'Asa
    assert.equal(at('Achab').start, C.TRAD.asa_roi[0] + 37);         // la 38e année d'Asa
    assert.equal(at('Jéhu').start, C.TRAD.joas[0] - 6);              // Joas commence la 7e année de Jéhu (2 Rois 12:2)
    assert.equal(at('Yehoachaz').start, C.TRAD.joas[0] + 22);        // la 23e année de Joas
    assert.equal(at('Jéroboam II').start, C.TRAD.amatsia[0] + 14);   // la 15e année d'Amatsia
    // Cohérence : Jéhu règne 28 ans, et son fils Yehoachaz commence où il finit.
    assert.equal(at('Jéhu').start + 28, at('Yehoachaz').start);
    // Ceux qui sont rattachés aux années d'Ozias ne sont pas datés, seulement situés.
    ['Zacharie', 'Challoum', 'Menahem', 'Pekahya', 'Pekah', 'Osée'].forEach((fr) => {
        assert.equal(at(fr).status, 'sync', fr);
        assert.equal(at(fr).start, undefined, fr);
        assert.ok(at(fr).sync.ref.startsWith('2 Rois'), fr);
    });
    assert.equal(at('Zacharie').sync.year, 38);
    assert.equal(at('Pekah').sync.year, 52);
    assert.equal(at('Osée').sync.of, 'achaz');
});
