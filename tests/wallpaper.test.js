// Le réglage « Fond d'écran » : ses cinq valeurs doivent concorder entre
// le réglage par défaut (js/storage.js), la liste utilisée à l'application
// (js/app/settings.js), les boutons (index.html), les teintes (css/style.css)
// et les traductions (ui/*.json). Une valeur oubliée à l'un de ces endroits
// ne casse rien à l'écran : elle échoue en silence, d'où ce test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const VALUES = ['none', 'sand', 'sky', 'sage', 'slate'];
const LANGS = ['fr', 'en', 'es', 'de', 'it', 'ja'];

test("le réglage par défaut est « none »", () => {
    assert.match(read('js/storage.js'), /wallpaper: 'none'/);
});

test('la liste de applyWallpaper contient les mêmes valeurs', () => {
    const m = read('js/app/settings.js').match(/const WALLPAPERS = \[([^\]]+)\]/);
    assert.ok(m, 'WALLPAPERS introuvable');
    const values = m[1].split(',').map((v) => v.trim().replace(/'/g, ''));
    assert.deepEqual(values, VALUES);
});

test('chaque valeur a un bouton dans le menu principal', () => {
    const html = read('index.html');
    const block = html.match(/id="settings-wallpaper">([\s\S]*?)<\/div>/);
    assert.ok(block, 'bloc #settings-wallpaper introuvable');
    for (const v of VALUES) {
        assert.ok(block[1].includes(`data-value="${v}"`), `bouton manquant : ${v}`);
    }
});

test('chaque teinte claire et sombre est définie en CSS', () => {
    const css = read('css/style.css');
    for (const v of VALUES.slice(1)) {
        assert.ok(css.includes(`html[data-wallpaper="${v}"]`), `teinte claire manquante : ${v}`);
        assert.ok(css.includes(`:root[data-theme="dark"][data-wallpaper="${v}"]`), `teinte sombre manquante : ${v}`);
    }
});

test('les traductions du réglage existent dans toutes les langues', () => {
    const keys = ['wallpaper_label', 'wallpaper_hint', ...VALUES.slice(0).map((v) => v === 'none' ? 'wallpaper_none' : `wallpaper_${v}`)];
    for (const lang of LANGS) {
        const doc = JSON.parse(read(`ui/${lang}.json`));
        for (const k of keys) {
            assert.ok(typeof doc.settings[k] === 'string' && doc.settings[k].length > 0, `${lang}: settings.${k} manquant`);
        }
    }
});

// Étape 2 : motifs et intensités, mêmes vérifications que pour les fonds.
const MOTIFS = ['none', 'dots', 'grid', 'meander'];
const INTENSITIES = ['low', 'medium', 'high'];

test('la liste des motifs et des intensités concorde entre JS, HTML et CSS', () => {
    const js = read('js/app/settings.js');
    const motifs = js.match(/const WALLPAPER_MOTIFS = \[([^\]]+)\]/)[1].split(',').map((v) => v.trim().replace(/'/g, ''));
    const ints = js.match(/const WALLPAPER_INTENSITIES = \[([^\]]+)\]/)[1].split(',').map((v) => v.trim().replace(/'/g, ''));
    assert.deepEqual(motifs, MOTIFS);
    assert.deepEqual(ints, INTENSITIES);
    const html = read('index.html');
    for (const v of MOTIFS) assert.ok(html.includes(`id="settings-motif"`) && html.includes(`data-value="${v}"`) || v === 'none' && html.includes('data-value="none"'), `bouton motif manquant : ${v}`);
    for (const v of INTENSITIES) assert.ok(html.includes(`data-value="${v}"`), `bouton intensité manquant : ${v}`);
    const css = read('css/style.css');
    for (const v of MOTIFS.slice(1)) {
        assert.ok(css.includes(`html[data-motif="${v}"]`), `motif CSS manquant : ${v}`);
        assert.ok(css.includes(`:root[data-theme="dark"][data-motif="${v}"]`), `motif sombre manquant : ${v}`);
    }
    for (const v of INTENSITIES) assert.ok(css.includes(`html[data-motif-intensity="${v}"]`), `intensité CSS manquante : ${v}`);
});

test('les traductions du motif existent dans toutes les langues', () => {
    const keys = ['motif_label', 'motif_none', 'motif_dots', 'motif_grid', 'motif_meander',
        'motif_intensity_low', 'motif_intensity_medium', 'motif_intensity_high', 'motif_hint'];
    for (const lang of LANGS) {
        const doc = JSON.parse(read(`ui/${lang}.json`));
        for (const k of keys) assert.ok(typeof doc.settings[k] === 'string' && doc.settings[k].length > 0, `${lang}: settings.${k} manquant`);
    }
});
