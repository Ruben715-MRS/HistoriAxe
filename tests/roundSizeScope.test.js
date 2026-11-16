// `currentRoundSize` est lu et écrit par une dizaine de fichiers (modes de jeu, historique des scores). Il doit donc
// être déclaré au niveau du fichier js/app/custom-content.js. Régression : la déclaration s'était retrouvée dans le
// bloc d'un `if`, à l'intérieur d'une fonction — invisible de tous les autres fichiers, et l'enregistrement des
// scores (saveScoreToLeaderboard) échouait en silence tant qu'aucun mode ne l'avait écrite.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('currentRoundSize est une variable du fichier, visible des autres scripts', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'app', 'custom-content.js'), 'utf8');
    const declarations = source.match(/^.*\b(?:let|var)\s+currentRoundSize\b.*$/gm) || [];
    assert.equal(declarations.length, 1, 'une seule déclaration attendue');
    assert.match(declarations[0], /^let currentRoundSize = 0;/, 'la déclaration doit être au niveau du fichier (sans retrait)');
    // Et elle l'est vraiment : avant elle, toutes les accolades ouvertes sont refermées.
    const before = source.slice(0, source.indexOf(declarations[0])).replace(/\/\/.*$/gm, '').replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '');
    assert.equal((before.match(/\{/g) || []).length, (before.match(/\}/g) || []).length, 'la déclaration est dans un bloc');
    assert.doesNotThrow(() => new vm.Script(source), 'js/app/custom-content.js doit rester un script valide');
});
