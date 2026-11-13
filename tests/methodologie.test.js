// Méthodologie (assets/methodologie/lycee.html) : même contrainte d'autonomie que les rapports du
// jury (voir tests/rapports.test.js) — un seul document, pas de catalogue à vérifier.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const FILE = 'assets/methodologie/lycee.html';
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com(\/|$)/;

test('la fiche de méthodologie est présente', () => {
    assert.ok(fs.existsSync(path.join(root, FILE)), FILE + ' : absent');
});

test('la fiche est un document autonome : son script ne fait que des filtres, et il ne charge que des polices externes', () => {
    const html = fs.readFileSync(path.join(root, FILE), 'utf8');
    assert.ok(!/<script[^>]+src=/i.test(html), 'script externe');
    const scripts = html.match(/<script>[\s\S]*?<\/script>/g) || [];
    scripts.forEach(s => assert.ok(!/fetch\(|XMLHttpRequest|eval\(|Function\(|document\.write|localStorage|window\.open/.test(s), 'script suspect'));
    const loaded = [...html.matchAll(/<(link|img|iframe|source|video|audio)\b[^>]*>/gi)].map(m => m[0]);
    loaded.forEach(tag => {
        const urls = tag.match(/https?:\/\/[^\s"']+/g) || [];
        urls.forEach(u => assert.ok(FONTS.test(u), 'ressource externe ' + u));
    });
});

test('js/app/methodologie.js et le fichier servi s\'accordent', () => {
    const js = fs.readFileSync(path.join(root, 'js/app/methodologie.js'), 'utf8');
    const m = js.match(/const METHODOLOGIE_FILE = '([^']+)'/);
    assert.ok(m, 'METHODOLOGIE_FILE introuvable dans js/app/methodologie.js');
    assert.equal(m[1], FILE);
});

test('sw.js précache js/app/methodologie.js (rangé juste après js/app/rapports.js)', () => {
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    assert.ok(sw.includes("'./js/app/methodologie.js'"), 'absent de APP_SHELL_FILES');
});
