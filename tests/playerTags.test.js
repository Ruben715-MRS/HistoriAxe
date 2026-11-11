// Qualificatifs (mots-clés d'équipe et qualificatifs personnels) : listes fermées, sans doublon, bornées.
const test = require('node:test');
const assert = require('node:assert/strict');
const PlayerTags = require('../js/playerTags.js');

test('qualificatifs personnels : identifiants connus, sans doublon, au plus 5', () => {
    assert.deepEqual(PlayerTags.sanitizePersonalTags(['curieux', 'mentor']), ['curieux', 'mentor']);
    assert.deepEqual(PlayerTags.sanitizePersonalTags(['curieux', 'curieux']), ['curieux']);
    assert.deepEqual(PlayerTags.sanitizePersonalTags([]), []);
    assert.equal(PlayerTags.sanitizePersonalTags(['inconnu']), null);
    assert.equal(PlayerTags.sanitizePersonalTags('curieux'), null);
    assert.equal(PlayerTags.sanitizePersonalTags(PlayerTags.PERSONAL_TAGS.slice(0, 6)), null);
});

test('mots-clés d\'équipe : liste fermée, au plus 5', () => {
    assert.deepEqual(PlayerTags.sanitizeTeamKeywords(['revision', 'quiz']), ['revision', 'quiz']);
    assert.equal(PlayerTags.sanitizeTeamKeywords(['<script>']), null);
    assert.equal(PlayerTags.sanitizeTeamKeywords(PlayerTags.TEAM_KEYWORDS.slice(0, 6)), null);
    assert.equal(PlayerTags.sanitizeTeamKeywords(null), null);
});
