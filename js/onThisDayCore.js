// =========================================================================
// === CE JOUR-LÀ DANS L'HISTOIRE — RÈGLES (outil de la boîte à outils) ===
// =========================================================================
// Pour chacun des 366 jours d'une année civile (29 février compris), la liste des grands faits qui se sont produits ce jour-là, de
// l'Antiquité à nos jours. Les données sont dans assets/onthisday/fr.json, indexées par « MM-DD » ; ce fichier ne fait que valider,
// trier et décrire les entrées. Pur, sans DOM : testé dans tests/onThisDayCore.test.js.
//
// Une entrée : { annee, style, titre, explication, wikipedia?, phare?, ref? }
//   - annee : entier. Négatif = avant J.-C. (0 n'existe pas : 1 av. J.-C. = -1).
//   - style : « gregorien » ou « julien ». Avant le 15 octobre 1582, la date d'un fait est donnée selon le calendrier julien.
//   - phare : true pour l'événement mis en avant en tête de la journée (un seul par jour, recommandé).
//   - ref : identifiant d'un événement déjà présent dans data/fr.json (pour renvoyer vers sa fiche). Pas encore branché à l'écran.
//
// Contenu écrit à la main, en français seulement ; **à relire par un enseignant**.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.OnThisDayCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    // Février compte 29 jours : une année bissextile existe toujours dans le calendrier de référence.
    var DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var STYLES = ['gregorien', 'julien'];
    // Dernière date du calendrier julien (le 4 octobre 1582 est suivi du 15 octobre 1582 dans le calendrier grégorien).
    var GREGORIAN_START = { year: 1582, month: 10, day: 15 };

    // Clé d'un jour : « MM-DD » (ex. « 02-29 »). Les jours et mois hors bornes donnent null.
    function dayKey(month, day) {
        if (!isValidDay(month, day)) return null;
        return String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    }

    // Lit une clé « MM-DD ». Renvoie { month, day } ou null si elle est mal formée ou n'existe pas (ex. « 02-30 »).
    function parseDayKey(key) {
        var m = /^(\d{2})-(\d{2})$/.exec(String(key));
        if (!m) return null;
        var month = Number(m[1]), day = Number(m[2]);
        return isValidDay(month, day) ? { month: month, day: day } : null;
    }

    function isValidDay(month, day) {
        return Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 &&
            day >= 1 && day <= DAYS_IN_MONTH[month - 1];
    }

    // Les 366 clés de l'année, dans l'ordre (29 février compris).
    function allDayKeys() {
        var keys = [];
        for (var m = 1; m <= 12; m++) {
            for (var d = 1; d <= DAYS_IN_MONTH[m - 1]; d++) keys.push(dayKey(m, d));
        }
        return keys;
    }

    function monthName(month) { return MONTHS[month - 1] || ''; }

    function daysInMonth(month) { return DAYS_IN_MONTH[month - 1] || 0; }

    // « 14 juillet » : libellé d'un jour, sans année.
    function dayLabel(month, day) { return day + ' ' + monthName(month); }

    // Une année lisible : « 1789 », « 44 av. J.-C. ». Négatif = avant J.-C.
    function yearLabel(annee) {
        if (annee < 0) return (-annee) + ' av. J.-C.';
        return String(annee);
    }

    // Vrai si la date de l'événement est donnée selon le calendrier julien (avant le 15 octobre 1582).
    function isJulianStyle(entry) {
        return entry.style === 'julien';
    }

    // Une entrée est valide si elle a une année entière, un style connu, un titre et une explication non vides.
    // Renvoie la liste des problèmes trouvés (tableau vide = entrée valide). Ne lève jamais d'exception.
    function validateEntry(entry) {
        var errors = [];
        if (!entry || typeof entry !== 'object') return ['entrée absente ou non objet'];
        if (!Number.isInteger(entry.annee) || entry.annee === 0) errors.push('annee doit être un entier non nul');
        if (STYLES.indexOf(entry.style) === -1) errors.push('style inconnu : ' + entry.style);
        if (typeof entry.titre !== 'string' || !entry.titre.trim()) errors.push('titre vide');
        if (typeof entry.explication !== 'string' || !entry.explication.trim()) errors.push('explication vide');
        if (entry.phare !== undefined && typeof entry.phare !== 'boolean') errors.push('phare doit être un booléen');
        if (entry.ref !== undefined && (typeof entry.ref !== 'string' || !entry.ref.trim())) errors.push('ref doit être un identifiant non vide');
        if (entry.wikipedia !== undefined && typeof entry.wikipedia !== 'string') errors.push('wikipedia doit être une chaîne');
        return errors;
    }

    // Valide un jour complet : une liste d'entrées, au plus une phare. Renvoie les messages d'erreur (vide si tout va bien).
    function validateDay(entries) {
        if (!Array.isArray(entries)) return ['la journée doit être une liste'];
        var errors = [];
        entries.forEach(function (e, i) {
            validateEntry(e).forEach(function (msg) { errors.push('entrée ' + (i + 1) + ' : ' + msg); });
        });
        var phares = entries.filter(function (e) { return e && e.phare === true; }).length;
        if (phares > 1) errors.push('plus d\'une entrée phare (' + phares + ')');
        return errors;
    }

    // Ordre d'affichage d'une journée : l'événement phare d'abord, puis du plus ancien au plus récent.
    // Ne modifie pas le tableau d'origine.
    function sortEntries(entries) {
        return entries.slice().sort(function (a, b) {
            if (!!a.phare !== !!b.phare) return a.phare ? -1 : 1;
            return a.annee - b.annee;
        });
    }

    // Nombre d'années écoulées depuis l'événement, par rapport à une année de référence (par défaut l'année courante).
    // Un fait avant J.-C. ou une année nulle ne sont pas comparés (renvoie null) : le décompte n'a pas de sens pour eux.
    function yearsAgo(annee, referenceYear) {
        var ref = referenceYear === undefined ? new Date().getFullYear() : referenceYear;
        if (annee <= 0) return null;
        return ref - annee;
    }

    // Vrai si la date civile (année, mois, jour) est julienne : le calendrier julien s'applique avant le 15 octobre 1582.
    function isBeforeGregorianReform(year, month, day) {
        if (year !== GREGORIAN_START.year) return year < GREGORIAN_START.year;
        if (month !== GREGORIAN_START.month) return month < GREGORIAN_START.month;
        return day < GREGORIAN_START.day;
    }

    return {
        MONTHS: MONTHS,
        DAYS_IN_MONTH: DAYS_IN_MONTH,
        STYLES: STYLES,
        dayKey: dayKey,
        parseDayKey: parseDayKey,
        isValidDay: isValidDay,
        allDayKeys: allDayKeys,
        monthName: monthName,
        daysInMonth: daysInMonth,
        dayLabel: dayLabel,
        yearLabel: yearLabel,
        isJulianStyle: isJulianStyle,
        validateEntry: validateEntry,
        validateDay: validateDay,
        sortEntries: sortEntries,
        yearsAgo: yearsAgo,
        isBeforeGregorianReform: isBeforeGregorianReform
    };
}));
