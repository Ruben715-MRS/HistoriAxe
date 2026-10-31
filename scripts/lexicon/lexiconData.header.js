// =========================================================================
// === HISTORIAXE — DICTIONNAIRE FRANÇAIS – HÉBREU BIBLIQUE (données) ===
// =========================================================================
// FICHIER GÉNÉRÉ par scripts/lexicon/build.py : ne pas le modifier à la main. Les traductions se corrigent dans scripts/lexicon/glosses-fr.tsv,
// puis on relance l'assemblage (voir scripts/lexicon/README.md).
//
// Quinze cents mots de la Bible hébraïque : les 1 400 plus fréquents (hors noms propres) et les cent noms propres les plus fréquents, plus quelques mots
// moins fréquents qui complètent une famille de racine ou une lettre (le vav n'ouvre que dix mots de la Bible), rangés du plus fréquent au moins fréquent. Chaque entrée :
//   [mot vocalisé, transcription, catégorie, traductions (la première est la principale), racine à trois lettres (sans voyelles) ou null,
//    première référence du mot dans la Bible, remarque ou null, numéro de Strong, nombre d'occurrences dans la Bible hébraïque,
//    nombre d'occurrences dans la Torah (Genèse à Deutéronome) : le niveau de fréquence s'en déduit (seuils dans js/lexiconCore.js),
//    et `true` en dernière position si la traduction est à vérifier (repérage interne pour la relecture, jamais affiché)]
// La forme donnée est celle du dictionnaire : le nom au singulier, le verbe à l'accompli, 3e personne du masculin singulier (« il a fait »).
// Le nombre d'occurrences compte toutes les formes du mot dans le texte hébreu (Open Scriptures Hebrew Bible), hors araméen. Le même verbe
// peut être compté sous deux numéros (l'inaccompli de « aller » dépend de יָלַךְ, par exemple).
//
// Sources : le texte hébreu lemmatisé de l'Open Scriptures Hebrew Bible (https://github.com/openscriptures/morphhb, licence CC BY 4.0) pour
// les fréquences et les références ; le lexique de Strong (domaine public) pour le mot vocalisé, la catégorie et l'étymologie d'où l'on
// déduit la racine. Les traductions françaises et les remarques sont écrites à la main, à relire par une personne compétente en hébreu biblique.
// Les racines sont celles des lexiques classiques (BDB, Strong), dont le rattachement est parfois discuté ; la transcription est
// automatique et simplifiée (ch = ש, kh = כ, ḥ = ח, ʿ = ע ; sans distinction des consonnes doublées).

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();
    else root.LexiconData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

