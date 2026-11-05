// Invitation à mettre à jour (js/appUpdate.js) : la comparaison de versions doit
// être exacte (« 1.10 » > « 1.9 », « 2.0 » = « 2 »), et chaque langue doit
// pouvoir afficher le message et le bouton sans retomber sur le français.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const { compareVersions, APP_STORE_URL } = require('../js/appUpdate.js');

test('compareVersions : ordre numérique, pas alphabétique', () => {
    assert.equal(compareVersions('1.10', '1.9') > 0, true);
    assert.equal(compareVersions('1.9', '1.10') < 0, true);
    assert.equal(compareVersions('2.0', '1.9.9') > 0, true);
});

test('compareVersions : les segments manquants valent 0', () => {
    assert.equal(compareVersions('2', '2.0'), 0);
    assert.equal(compareVersions('2.0.0', '2.0'), 0);
    assert.equal(compareVersions('1.0', '1.0.1') < 0, true);
});

test('compareVersions : une version installée égale ou plus récente ne déclenche rien', () => {
    assert.ok(compareVersions('2.0', '2.0') >= 0);
    assert.ok(compareVersions('2.1', '2.0') >= 0);
    assert.ok(compareVersions('1.0', '2.0') < 0);
});

test('l’URL de la fiche App Store est celle de HistoriAxe', () => {
    assert.equal(APP_STORE_URL, 'https://apps.apple.com/fr/app/historiaxe/id6827736918');
});

test('chaque langue définit update.message (avec {version}) et update.action', () => {
    for (const lang of ['fr', 'en', 'de', 'es', 'it', 'ja']) {
        const data = JSON.parse(fs.readFileSync(path.join(root, 'ui', `${lang}.json`), 'utf8'));
        assert.ok(data.update, `${lang}: bloc update absent`);
        assert.match(data.update.message, /\{version\}/, `${lang}: {version} absent du message`);
        assert.ok(data.update.action && data.update.action.length > 0, `${lang}: action vide`);
    }
});

test('appUpdate.js est précaché par le service worker', () => {
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    assert.ok(sw.includes("'./js/appUpdate.js'"));
});
