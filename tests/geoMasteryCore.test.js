// La maîtrise des départements, des régions et des zones des pays détaillés (js/geoMasteryCore.js) : la règle des pays, les comptes,
// le passeport, la fusion de deux appareils, l'enregistrement dans les jeux et la synchronisation avec le compte.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/geoMasteryCore.js');
const Session = require('../js/geoQuizSessionCore.js');
const Storage = require('../js/storage.js');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('la règle de maîtrise est celle des pays du Quiz des pays', () => {
    ['', '1', '0', '11', '111', '1101', '10111', '11110', '01111', '00111', '1111'].forEach(run => {
        const e = run ? { n: run.length, ok: 0, last: 1, run } : null;
        assert.equal(M.masteryOf(e), Session.masteryOf(e), run);
    });
});

test('track : une réponse de plus ; cinq dernières réponses ; couche inconnue ignorée', () => {
    let s = M.normalizeState(null);
    for (const ok of [true, false, true, true, true, true]) s = M.track(s, 'fr-dep', '29', ok, 100);
    assert.deepEqual(s.layers['fr-dep']['29'], { n: 6, ok: 5, last: 100, run: '01111' });
    assert.equal(M.levelOf(s, 'fr-dep', '29'), 'mastered');
    assert.equal(M.levelOf(s, 'fr-dep', '56'), 'new');
    s = M.track(s, 'fr-dep', '29', false, 200);
    assert.equal(M.levelOf(s, 'fr-dep', '29'), 'weak');
    const same = M.track(s, 'mars', 'x', true);
    assert.deepEqual(same, M.normalizeState(s));
});

test('counts : avec la liste des éléments, ou avec le total connu de la couche', () => {
    let s = M.normalizeState(null);
    for (let i = 0; i < 3; i++) s = M.track(s, 'us', 'TX', true, i);
    s = M.track(s, 'us', 'CA', false, 9);
    s = M.track(s, 'us', 'NY', true, 9);
    assert.deepEqual(M.counts(s, 'us'), { mastered: 1, learning: 1, weak: 1, new: 47, total: 50 });
    assert.deepEqual(M.counts(s, 'us', ['TX', 'CA', 'WA']), { mastered: 1, learning: 0, weak: 1, new: 1, total: 3 });
});

test('les totaux connus correspondent aux fichiers de données', () => {
    const france = JSON.parse(read('assets/geo/france.json'));
    assert.equal(M.TOTALS['fr-dep'], france.departements.length);
    assert.equal(M.TOTALS['fr-reg'], france.regions.length);
    ['us', 'de', 'ca', 'it', 'cn'].forEach(cc => {
        const d = JSON.parse(read('assets/geo/admin1-' + cc + '.json'));
        assert.equal(M.TOTALS[cc], d.items.length, cc);
    });
});

test('passeport : un tampon à 80 % maîtrisé', () => {
    assert.equal(M.stampOf(80, 100).earned, true);
    assert.equal(M.stampOf(79, 100).earned, false);
    assert.equal(M.stampOf(0, 0).earned, false);
    assert.equal(M.stampOf(13, 13).share, 1);
});

test('fusion de deux appareils : le plus grand compte, les dernières réponses du plus récent, rien de perdu', () => {
    const a = { v: 1, layers: { 'fr-dep': { '29': { n: 4, ok: 3, last: 10, run: '1011' } }, de: { BY: { n: 1, ok: 1, last: 5, run: '1' } } } };
    const b = { v: 1, layers: { 'fr-dep': { '29': { n: 6, ok: 3, last: 20, run: '11000' }, '56': { n: 1, ok: 0, last: 3, run: '0' } } } };
    const m = M.merge(a, b);
    assert.deepEqual(m.layers['fr-dep']['29'], { n: 6, ok: 3, last: 20, run: '11000' });
    assert.ok(m.layers['fr-dep']['56'] && m.layers.de.BY);
    assert.deepEqual(M.merge(b, a), m, 'symétrique');
    // Par le stockage : la clé est synchronisée et fusionnée par mergeGeoMastery.
    const merged = Storage.mergeSyncableStates({ [Storage.GEOMASTERY_KEY]: a }, { [Storage.GEOMASTERY_KEY]: b });
    assert.deepEqual(merged[Storage.GEOMASTERY_KEY], m);
    assert.match(read('js/storage.js'), /const SYNC_KEYS = \[[^\]]*GEOMASTERY_KEY/);
    assert.match(read('js/storage.js'), /localStorage\.removeItem\(GEOMASTERY_KEY\)/, 'effacé à la réinitialisation');
});

test('les jeux enregistrent la maîtrise : Régions et départements, Régions du monde (pays détaillés ; continents → pays)', () => {
    const france = read('js/modes/france.js');
    ['frPick', 'frTimeout', 'frTap'].forEach(fn => assert.match(france.slice(france.indexOf('function ' + fn)), /^function \w+\([^)]*\) \{[\s\S]*?frTrack\(q, /, fn));
    const admin = read('js/modes/admin.js');
    ['adPick', 'adTimeout', 'adTap', 'adFillTap', 'adminFillSkip'].forEach(fn => assert.match(admin.slice(admin.indexOf('function ' + fn + '(')), /^function \w+\([^)]*\) \{[\s\S]*?adTrack\(/, fn));
    assert.match(admin, /adIsContinent\(\)\) \{\s*if \(typeof geoQuizStateSave === 'function'\) geoQuizStateSave\(GeoQuizSessionCore\.trackAnswer/);
});

test('un tampon, un costume : les tampons obtenus non encore récompensés ; un don noté une fois ; fusion des dons de deux appareils', () => {
    let s = M.normalizeState(null);
    assert.deepEqual(M.giftsDue(s, ['de', 'europe']), ['de', 'europe']);
    s = M.markGift(s, 'de');
    s = M.markGift(s, 'de');
    assert.deepEqual(s.gifts, ['de']);
    assert.deepEqual(M.giftsDue(s, ['de', 'europe']), ['europe']);
    // Un tampon perdu puis regagné n'offre pas un second costume.
    assert.deepEqual(M.giftsDue(s, []), []);
    assert.deepEqual(M.giftsDue(s, ['de']), []);
    const m = M.merge({ gifts: ['de'] }, { gifts: ['europe', 'de'] });
    assert.deepEqual(m.gifts.sort(), ['de', 'europe']);
    assert.deepEqual(M.normalizeState({ gifts: ['x', 3, '', 'x'] }).gifts, ['x'], 'un stockage altéré est nettoyé');
});
