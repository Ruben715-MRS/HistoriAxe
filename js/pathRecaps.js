// =========================================================================
// === LE CHEMIN DU TEMPS — LES LEÇONS DE FIN DE NIVEAU (textes rédigés à la main) ===
// =========================================================================
// Une entrée par niveau (clé = identifiant du niveau : `grece-3`, `grece-boss`, `monde0-2`) :
//
//     { text: « le fil conducteur du niveau, 3 à 5 phrases »,
//       keys: [« une idée à retenir », … (2 ou 3)] }
//
// Le texte raconte la PÉRIODE du niveau (ses causes, ses enchaînements, ce qui change), pas la liste de ses
// douze repères : les repères exacts dépendent du contenu du pack, et la frise automatique (pathRecapCore.js)
// les affiche. Un texte ne doit donc pas promettre un événement précis, seulement l'époque et ses grands
// faits. Au boss, la leçon récapitule le monde entier.
//
// Les entrées sont réparties en quatre fichiers (pathRecapsAntiquite.js, pathRecapsMoyenAge.js,
// pathRecapsModernes.js, pathRecapsIles.js) pour rester relisibles ; ce module les réunit. Un niveau sans
// entrée n'a que la couche automatique. Contenu en français seulement, comme les leçons du Monde 0 :
// c'est un cours, il se traduira avec le reste du Chemin. **À relire par un enseignant.**

(function (root, factory) {
    var parts = [];
    if (typeof module === 'object' && module.exports) {
        parts = [
            require('./pathRecapsAntiquite.js'), require('./pathRecapsMoyenAge.js'),
            require('./pathRecapsModernes.js'), require('./pathRecapsIles.js')
        ];
        module.exports = factory(parts);
    } else {
        parts = [root.PathRecapsAntiquite, root.PathRecapsMoyenAge, root.PathRecapsModernes, root.PathRecapsIles];
        root.PathRecaps = factory(parts);
    }
}(typeof self !== 'undefined' ? self : this, function (parts) {
    'use strict';

    var RECAPS = {};
    parts.forEach(function (part) {
        if (!part) return;
        Object.keys(part).forEach(function (id) { RECAPS[id] = part[id]; });
    });

    function get(levelId) { return Object.prototype.hasOwnProperty.call(RECAPS, levelId) ? RECAPS[levelId] : null; }
    function has(levelId) { return get(levelId) !== null; }
    function ids() { return Object.keys(RECAPS); }

    return { get: get, has: has, ids: ids };
}));
