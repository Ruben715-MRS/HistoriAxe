// Les polices de l'Atlas des écritures (assets/fonts/writing/, css/fonts.css, scripts/writing/build_fonts.py) : tout signe d'un texte d'exemple
// doit avoir sa police, sinon l'écriture s'affiche en carrés vides sur les appareils qui n'ont pas la police système.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const scripts = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/writing.json'), 'utf8')).scripts;
const css = fs.readFileSync(path.join(root, 'css/fonts.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const build = fs.readFileSync(path.join(root, 'scripts/writing/build_fonts.py'), 'utf8');

// Les écritures que les polices de l'appareil couvrent partout (voir l'en-tête de build_fonts.py).
const SYSTEM = new Set(['latin', 'grec', 'cyrillique', 'chinois', 'japonais', 'hangeul']);
const SKIP = new Set([...' ·,.;:!?()«»’\'-–—\u0964\u0965']);

const faces = [...css.matchAll(/@font-face\s*\{[^}]*?font-family:\s*'HX Ecritures';[^}]*?url\('\.\.\/(assets\/fonts\/writing\/([a-z_]+)\.woff2)'\)[^}]*?unicode-range:\s*([^;]+);/g)]
    .map(m => ({ file: m[1], id: m[2], ranges: m[3].split(',').map(r => r.trim().replace('U+', '').split('-').map(h => parseInt(h, 16))).map(([a, b]) => [a, b === undefined ? a : b]) }));
const covered = (face, cp) => face.ranges.some(([a, b]) => cp >= a && cp <= b);

test('chaque écriture hors polices système a sa police, sur le disque, dans la feuille de style et dans le service worker', () => {
    const need = scripts.filter(s => !SYSTEM.has(s.id)).map(s => s.id).sort();
    assert.deepEqual(faces.map(f => f.id).sort(), need);
    faces.forEach(f => {
        const file = path.join(root, f.file);
        assert.ok(fs.existsSync(file), f.file + ' introuvable');
        const size = fs.statSync(file).size;
        assert.ok(size > 500 && size < 40_000, f.file + ' : un sous-ensemble, pas la police entière (' + size + ' octets)');
        assert.equal(fs.readFileSync(file).subarray(0, 4).toString('latin1'), 'wOF2', f.file + ' : pas du woff2');
        assert.ok(sw.includes("'./" + f.file + "'"), f.file + ' absent du service worker');
    });
    assert.ok(sw.includes("'./assets/geo/writing.json'"), 'les données de l\'Atlas ne sont pas précachées');
    assert.match(css, /BEGIN writing fonts/);
});

test('tout signe d\'un texte d\'exemple est couvert par l\'unicode-range de sa police', () => {
    scripts.filter(s => !SYSTEM.has(s.id)).forEach(s => {
        const face = faces.find(f => f.id === s.id);
        for (const sample of s.samples) for (const ch of sample.text) {
            if (SKIP.has(ch) || ch.codePointAt(0) < 0x80) continue;
            assert.ok(covered(face, ch.codePointAt(0)), s.id + '/' + sample.language + ' : U+' + ch.codePointAt(0).toString(16).toUpperCase() + ' (' + ch + ') hors de la police');
        }
    });
});

test('chaque face ne couvre que les signes de son écriture : aucun chevauchement entre deux écritures', () => {
    faces.forEach((a, i) => faces.slice(i + 1).forEach(b => {
        a.ranges.forEach(([x1, y1]) => b.ranges.forEach(([x2, y2]) => assert.ok(y1 < x2 || y2 < x1, a.id + ' et ' + b.id + ' se chevauchent')));
    }));
});

test('le script de construction liste les mêmes écritures que la feuille de style, et l\'écran utilise la famille', () => {
    const listed = [...build.matchAll(/'([a-z_]+)': 'Noto[A-Za-z]+'/g)].map(m => m[1]).sort();
    assert.deepEqual(listed, faces.map(f => f.id).sort());
    assert.match(fs.readFileSync(path.join(root, 'css/style.css'), 'utf8'), /\.tool-writing-sample\s*\{[^}]*font-family:\s*'HX Ecritures'/);
});
