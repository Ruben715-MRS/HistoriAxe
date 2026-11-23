// =========================================================================
// === ENCHAÎNER LES QUESTIONS SANS APPUYER (« Question suivante » automatique) : RÈGLES, SANS DOM ===
// =========================================================================
// Un réglage facultatif (désactivé par défaut) : quand il est actif, le bouton « Question suivante » d'un jeu se déclenche tout seul, après un temps de lecture.
// Ici, seulement les règles : les vitesses, le calcul du délai d'après le texte à lire (la correction), et la reconnaissance du dernier bouton (« Voir le score »),
// qu'on ne déclenche jamais : la dernière réponse mérite qu'on la lise, et l'écran de résultat se choisit. js/app/auto-next.js s'en sert (le DOM, les jeux, le réglage).
// Testé dans tests/autoNextCore.test.js.
//
// LE DÉLAI. Une base (le temps de voir qu'on a juste ou faux), plus le temps de lire la correction à la vitesse choisie (mots par seconde), borné :
//   rapide  : 0,7 s + 5,5 mots/s, entre 1,2 s et 5 s ; normal : 1,2 s + 3,5 mots/s, entre 2 s et 9 s ; lent : 2,2 s + 2,4 mots/s, entre 3,5 s et 14 s.
// Après une réponse JUSTE, le texte compté est réduit de moitié (CORRECT_SHARE) : la fiche qui suit est un bonus qu'on lira si l'on veut, alors qu'après une erreur c'est
// la correction qu'il faut lire. Une réponse juste sans commentaire attend le minimum ; une correction de deux phrases (une trentaine de mots) en normal : 9 s, le plafond.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.AutoNextCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var MODES = ['off', 'fast', 'normal', 'slow'];
    var PROFILES = {
        fast: { base: 700, wps: 5.5, min: 1200, max: 5000 },
        normal: { base: 1200, wps: 3.5, min: 2000, max: 9000 },
        slow: { base: 2200, wps: 2.4, min: 3500, max: 14000 }
    };
    var CORRECT_SHARE = 0.5;

    function normalizeMode(mode) { return MODES.indexOf(mode) === -1 ? 'off' : mode; }

    // Le nombre de mots d'un texte : les suites de lettres ou de chiffres (« 1 234 km » en fait deux : la lecture d'un nombre n'est pas une affaire de mots).
    function countWords(text) {
        var found = String(text == null ? '' : text).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu);
        return found ? found.length : 0;
    }

    // Le délai (ms) avant la question suivante, ou null si le réglage est désactivé. `text` : tout ce que le joueur doit lire (correction, explication) ;
    // `correct` : la réponse était juste (on compte alors la moitié du texte).
    function delayMs(mode, text, correct) {
        var profile = PROFILES[normalizeMode(mode)];
        if (!profile) return null;
        var raw = profile.base + countWords(text) * (correct ? CORRECT_SHARE : 1) / profile.wps * 1000;
        return Math.round(Math.min(profile.max, Math.max(profile.min, raw)));
    }

    function normalizeLabel(text) {
        return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().toLowerCase();
    }

    // Le bouton est-il le dernier (« Voir le résultat », « Voir le score ») ? `finishLabels` : les libellés de fin, dans la langue de l'appli.
    function isFinishLabel(label, finishLabels) {
        var wanted = normalizeLabel(label);
        return !!wanted && (finishLabels || []).some(function (l) { return normalizeLabel(l) === wanted; });
    }

    return { MODES: MODES, PROFILES: PROFILES, CORRECT_SHARE: CORRECT_SHARE, normalizeMode: normalizeMode, countWords: countWords, delayMs: delayMs, isFinishLabel: isFinishLabel };
}));
