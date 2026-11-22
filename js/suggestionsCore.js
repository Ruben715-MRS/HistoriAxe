// =========================================================================
// === HISTORIAXE — PROPOSITIONS DE LA COMMUNAUTÉ : RÈGLES (PUR) ===
// =========================================================================
// Les joueurs connectés proposent le NOM d'un récit (ou, plus tard, d'un thème) qu'ils aimeraient voir paraître, et votent
// pour ceux des autres. Ce module n'a aucune dépendance (ni DOM ni base) : il sert à la fois au navigateur
// (js/app/suggestions.js) et au serveur (api/_lib/suggestions.js), pour que les deux appliquent exactement les mêmes règles.
// Testé dans tests/suggestions.test.js.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.SuggestionsCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var MAX_LENGTH = 35;      // caractères d'un nom
    var MIN_LENGTH = 3;
    var MAX_PER_PLAYER = 2;   // propositions ouvertes par joueur et par sorte
    var KINDS = ['recit', 'theme'];
    var TABS = ['top', 'recent', 'mine'];
    var REPORTS_TO_HIDE = 5;  // signalements (de joueurs différents) qui masquent une proposition en attendant l'avis de l'équipe

    // Mots qu'on refuse dans un nom (comparés sur le texte normalisé, mot entier). Une liste de départ, volontairement courte :
    // l'essentiel de la modération passe par le signalement et par le masquage à la main.
    var BANNED = ['merde', 'putain', 'connard', 'connasse', 'salope', 'encule', 'nazi', 'pd', 'fuck', 'shit', 'bitch', 'nigger'];

    // Nom nettoyé : espaces superflus retirés, caractères de contrôle et de mise en forme supprimés.
    function clean(raw) {
        if (typeof raw !== 'string') return '';
        return raw.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁠﻿]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    // Forme de comparaison : sans accents, casse ni ponctuation, pour reconnaître « Napoléon » et « napoleon ! » comme le même nom.
    function normalize(raw) {
        return clean(raw).toLowerCase()
            .normalize('NFD').replace(/[̀-ͯ]/g, '')
            .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
            .replace(/[^a-z0-9]+/g, ' ').trim();
    }

    // Le motif du refus (clé i18n sans préfixe), ou null si le nom est acceptable.
    function problem(raw) {
        var s = clean(raw);
        if (s.length < MIN_LENGTH) return 'too_short';
        if (s.length > MAX_LENGTH) return 'too_long';
        if (/https?:|www\.|@|\.[a-z]{2,}\b/i.test(s)) return 'link';
        var words = normalize(s).split(' ');
        for (var i = 0; i < words.length; i++) if (BANNED.indexOf(words[i]) >= 0) return 'banned';
        if (!/[a-z]/.test(normalize(s))) return 'no_letters';
        return null;
    }

    return {
        MAX_LENGTH: MAX_LENGTH, MIN_LENGTH: MIN_LENGTH, MAX_PER_PLAYER: MAX_PER_PLAYER, KINDS: KINDS, TABS: TABS,
        REPORTS_TO_HIDE: REPORTS_TO_HIDE, clean: clean, normalize: normalize, problem: problem
    };
}));
