// Tests unitaires sur les fonctions pures de js/storage.js (dates/semaines
// ISO) — le reste du fichier touche localStorage et n'est pas testé ici (voir
// le bloc `module.exports` en bas de storage.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    getIsoWeekString, getLocalDateString, getDaysDifference, getTodayStringUTC,
    DEFAULT_SETTINGS, ROUND_LENGTH_CHOICES, resolveRoundLength, roundLengthChoicesFor,
    activeRoundLengthChoice
} = require('../js/storage.js');

// --- getIsoWeekString ---
// Référence croisée avec les semaines ISO 8601 connues (ex: iso8601-weeknum.appspot.com).

test('getIsoWeekString reconnaît des dates de référence connues', () => {
    assert.equal(getIsoWeekString(new Date('2026-01-01T12:00:00')), '2026-W01'); // jeudi
    assert.equal(getIsoWeekString(new Date('2025-12-29T12:00:00')), '2026-W01'); // lundi de la même semaine ISO
    assert.equal(getIsoWeekString(new Date('2025-12-28T12:00:00')), '2025-W52'); // dimanche, semaine précédente
    assert.equal(getIsoWeekString(new Date('2026-09-01T12:00:00')), '2026-W36');
});

test('getIsoWeekString couvre la semaine 53 quand elle existe (ex: 2020)', () => {
    assert.equal(getIsoWeekString(new Date('2020-12-31T12:00:00')), '2020-W53');
});

test('getIsoWeekString est stable du lundi au dimanche d\'une même semaine', () => {
    const monday = getIsoWeekString(new Date('2026-09-07T08:00:00'));
    for (let i = 0; i < 7; i++) {
        const d = new Date('2026-09-07T08:00:00');
        d.setDate(d.getDate() + i);
        assert.equal(getIsoWeekString(d), monday, `jour +${i} devrait être dans la même semaine ISO`);
    }
});

// --- getLocalDateString ---

test('getLocalDateString formate en YYYY-MM-DD avec zero-padding', () => {
    assert.equal(getLocalDateString(new Date(2026, 0, 5)), '2026-01-05'); // 5 janvier (mois 0-indexé)
    assert.equal(getLocalDateString(new Date(2026, 11, 25)), '2026-12-25');
});

// --- getDaysDifference / getTodayStringUTC (déjà en place, non testées ailleurs) ---

test('getDaysDifference calcule un écart de jours simple', () => {
    assert.equal(getDaysDifference('2026-01-01', '2026-01-02'), 1);
    assert.equal(getDaysDifference('2026-01-01', '2026-01-01'), 0);
    assert.equal(getDaysDifference('2026-01-05', '2026-01-01'), -4);
});

test('getTodayStringUTC renvoie une date au format YYYY-MM-DD', () => {
    assert.match(getTodayStringUTC(), /^\d{4}-\d{2}-\d{2}$/);
});

// --- LONGUEUR DE LA MANCHE ---
// Jusqu'ici une partie valait le thème entier. Médiane de 18 événements, donc
// sans conséquence la plupart du temps — mais « Histoire de France » en compte
// 217 et « Inventions et découvertes » 400, que 3 vies rendent impossibles à
// terminer. Ces tests tiennent les deux bords : borner les gros thèmes sans
// toucher aux petits.

test('par défaut, une manche borne les gros thèmes et laisse les petits intacts', () => {
    assert.equal(DEFAULT_SETTINGS.roundLength, 20);
    // Le thème médian (18 événements) ne bouge pas.
    assert.equal(resolveRoundLength(undefined, 18), 18);
    // « Histoire de France » cesse d'être une partie de 217 placements.
    assert.equal(resolveRoundLength(undefined, 217), 20);
});

test('« Tout » rend bien le thème entier', () => {
    assert.equal(resolveRoundLength(0, 217), 217);
    assert.equal(resolveRoundLength(0, 6), 6);
});

test('une manche ne dépasse jamais le vivier disponible', () => {
    // Sinon le décompte affiché en cours de partie (« 1 / 20 ») mentirait.
    assert.equal(resolveRoundLength(20, 12), 12);
    assert.equal(resolveRoundLength(10, 4), 4);
    assert.equal(resolveRoundLength(20, 0), 0);
    // « 50 » sur un thème plus petit joue le thème entier, pas 50 cartes
    // fantômes.
    assert.equal(resolveRoundLength(50, 30), 30);
});

test('« 50 » joue bien 50 événements sur un thème assez grand', () => {
    assert.equal(resolveRoundLength(50, 217), 50);
    assert.equal(resolveRoundLength(50, 400), 50);
});

test('un réglage aberrant retombe sur la valeur par défaut', () => {
    [null, 'beaucoup', -5, NaN].forEach(mauvais => {
        assert.equal(resolveRoundLength(mauvais, 217), DEFAULT_SETTINGS.roundLength,
            `réglage ${String(mauvais)} : devrait retomber sur la valeur par défaut`);
    });
});

test('le sélecteur ne propose que des longueurs qui changent quelque chose', () => {
    // Un thème de 8 événements : les quatre choix y joueraient les 8, le
    // sélecteur se cache donc entièrement.
    assert.deepEqual(roundLengthChoicesFor(8), []);
    // 18 événements : « 20 » et « 50 » n'apporteraient rien de plus que « Tout ».
    assert.deepEqual(roundLengthChoicesFor(18), [10, 0]);
    // 40 événements : « 20 » a un sens, mais « 50 » dépasse le thème entier —
    // même règle que « 20 » sur un thème de 18.
    assert.deepEqual(roundLengthChoicesFor(40), [10, 20, 0]);
    // 217 : les quatre ont un sens, dans l'ordre 10 < 20 < 50 < Tout.
    assert.deepEqual(roundLengthChoicesFor(217), [10, 20, 50, 0]);
});

test('« 50 » s’offre dès 50 événements, à 50 pile comprise', () => {
    // Le seuil se lit « au moins 50 événements » : « 50 » est proposé à partir
    // de 50 et non seulement au-delà. À 50 pile il joue la même partie que
    // « Tout (50) » — redondance voulue, et limitée aux thèmes de cette taille.
    assert.deepEqual(roundLengthChoicesFor(49), [10, 20, 0]);
    assert.deepEqual(roundLengthChoicesFor(50), [10, 20, 50, 0]);
    assert.deepEqual(roundLengthChoicesFor(51), [10, 20, 50, 0]);
});

test('10 et 20 restent masqués à leur propre taille', () => {
    // Contrairement à « 50 » : sur un thème de 20 événements (plus d'une
    // centaine dans le pack français), « 20 » et « Tout (20) » seraient deux
    // boutons identiques ; à 10, le sélecteur entier se cache.
    assert.deepEqual(roundLengthChoicesFor(10), []);
    assert.deepEqual(roundLengthChoicesFor(11), [10, 0]);
    assert.deepEqual(roundLengthChoicesFor(20), [10, 0]);
    assert.deepEqual(roundLengthChoicesFor(21), [10, 20, 0]);
});

test('un seul bouton est actif, même quand deux jouent la même partie', () => {
    // Thème de 50 pile : « 50 » et « Tout (50) » sont tous deux affichés et
    // désignent la même partie. On retient celui que le joueur a choisi.
    const choix = roundLengthChoicesFor(50);
    assert.equal(activeRoundLengthChoice(choix, 50, 50), 50);
    assert.equal(activeRoundLengthChoice(choix, 0, 50), 0);
    // Le réglage par défaut (20) ne fait pas confusion avec les deux autres.
    assert.equal(activeRoundLengthChoice(choix, 20, 50), 20);
});

test('le bouton actif suit la taille effective quand le réglage est masqué', () => {
    // Thème de 20 : « 20 » n'est pas proposé, c'est « Tout (20) » qui joue la
    // partie réglée — il doit sortir actif.
    assert.equal(activeRoundLengthChoice(roundLengthChoicesFor(20), 20, 20), 0);
    // Thème de 40 : « 50 » est masqué, il joue le thème entier.
    assert.equal(activeRoundLengthChoice(roundLengthChoicesFor(40), 50, 40), 0);
    // Un réglage numérique hors liste ne correspond à aucun bouton : aucun actif.
    assert.equal(activeRoundLengthChoice(roundLengthChoicesFor(217), 25, 217), undefined);
});

test('« Tout » ferme toujours la liste des choix', () => {
    ROUND_LENGTH_CHOICES.filter(n => n > 0).forEach(n => {
        const choix = roundLengthChoicesFor(n * 100);
        assert.equal(choix[choix.length - 1], 0);
    });
});

// --- Thèmes et événements personnalisés venus du compte ---
// Une valeur mal formée ne doit pas faire planter le chargement de custom-content.js (et, avec lui, tous les
// modes de jeu des thèmes : `currentRoundSize` restait alors non initialisé).
const { sanitizeCustomThemes, sanitizeCustomEvents } = require('../js/storage.js');

test('sanitizeCustomThemes : tout ce qui n\'est pas une liste de thèmes devient une liste vide ou est écarté', () => {
    assert.deepEqual(sanitizeCustomThemes({ a: 1 }), []);
    assert.deepEqual(sanitizeCustomThemes('abc'), []);
    assert.deepEqual(sanitizeCustomThemes(null), []);
    assert.deepEqual(sanitizeCustomThemes([null, 3, [], { nom: 'sans id' }]), []);
});

test('sanitizeCustomThemes : `events` est toujours une liste d\'objets', () => {
    const out = sanitizeCustomThemes([
        { id: 'a', nom: 'A', events: { x: 1 } },
        { id: 'b', nom: 'B' },
        { id: 'c', nom: 'C', events: [null, { id: 'e', date: 1 }, 'x'] }
    ]);
    assert.deepEqual(out.map(t => t.events.length), [0, 0, 1]);
});

test('sanitizeCustomEvents : un objet { thème: [événements] }, le reste est écarté', () => {
    assert.deepEqual(sanitizeCustomEvents([1]), {});
    assert.deepEqual(sanitizeCustomEvents(null), {});
    assert.deepEqual(sanitizeCustomEvents({ a: 'x', b: [null, { id: 1 }] }), { b: [{ id: 1 }] });
});
