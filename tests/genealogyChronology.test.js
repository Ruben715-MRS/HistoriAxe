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
