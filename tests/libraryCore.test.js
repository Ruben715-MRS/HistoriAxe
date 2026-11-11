const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/libraryCore.js');
const T = require('../js/transmissionCore.js');

test('bibliothèque : identifiants uniques, genres connus, dates cohérentes, noms français et hébreux', () => {
    const ids = L.WORKS.map(w => w.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    const genres = new Set(L.GENRES.map(g => g.id));
    assert.ok(L.WORKS.length >= 80);
    L.WORKS.forEach(w => {
        assert.ok(w.fr && w.author && w.desc && w.place, w.id);
        assert.ok(/[א-ת]/.test(w.he), w.id);
        assert.ok(genres.has(w.genre), w.id);
        assert.ok(Number.isInteger(w.from) && Number.isInteger(w.to) && w.to >= w.from, w.id);
    });
    L.GENRES.forEach(g => assert.ok(L.ofGenre(g.id).length > 0, 'genre vide : ' + g.id));
});

test('bibliothèque : chaque auteur désigné existe dans la chaîne de transmission, et on le retrouve par ses œuvres', () => {
    L.WORKS.filter(w => w.authorId).forEach(w => assert.ok(T.byId(w.authorId), w.id + ' → ' + w.authorId));
    assert.ok(L.worksOf('rambam').length >= 4);
    assert.ok(L.worksOf('karo').some(w => w.id === 'shulhan_aroukh'));
    assert.ok(L.worksOf('schneur').some(w => w.id === 'tanya'));
});

test('bibliothèque : chaque période a des œuvres, l’ordre est chronologique, la recherche ignore accents et apostrophes', () => {
    L.ERAS.forEach(e => assert.ok(L.ofEra(e.id).length > 0, e.id));
    for (let i = 1; i < L.WORKS.length; i++) assert.ok(L.WORKS[i].from >= L.WORKS[i - 1].from);
    assert.strictEqual(L.eraOf(L.byId('michna')), 'tannaim');
    assert.strictEqual(L.eraOf(L.byId('bavli')), 'talmud');
    assert.strictEqual(L.eraOf(L.byId('mishne_torah')), 'richonim');
    assert.strictEqual(L.eraOf(L.byId('tanya')), 'aharonim');
    assert.ok(L.search('choulhan').some(w => w.id === 'shulhan_aroukh'));
    assert.ok(L.search('Rambam').some(w => w.id === 'moreh'));
    assert.ok(L.search('זוהר').some(w => w.id === 'zohar'));
    assert.strictEqual(L.search('').length, L.WORKS.length);
});

test('bibliothèque : les œuvres traditionnellement attribuées gardent les deux versions, et la datation est lisible', () => {
    assert.ok(L.byId('zohar').trad && L.byId('zohar').author.includes('Moché de Léon'));
    assert.ok(L.byId('bavli').trad);
    assert.strictEqual(L.dating(L.byId('shulhan_aroukh')), '1555–1565');
    assert.strictEqual(L.dating(L.byId('emounot')), '933');
    assert.ok(L.dating(L.byId('michna')).startsWith('vers '));
});
