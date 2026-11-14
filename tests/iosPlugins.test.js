// Chaque plugin Capacitor de package.json doit être dans le Podfile du projet Xcode : un plugin oublié ici ne se voit qu'au build sur un Mac
// (« Capacitor.Plugins.X » n'existe alors pas dans l'app, et le code qui s'en sert retombe silencieusement sur son repli).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const podfile = fs.readFileSync(path.join(root, 'ios/App/Podfile'), 'utf8');

test('chaque plugin Capacitor (hors core, ios, cli) de package.json est dans le Podfile, avec le bon chemin', () => {
    const plugins = Object.keys(pkg.dependencies).filter((n) => /^@capacitor(-community)?\//.test(n) && !['@capacitor/core', '@capacitor/ios'].includes(n));
    assert.ok(plugins.length >= 8);
    for (const name of plugins) {
        assert.ok(podfile.includes(`:path => '../../node_modules/${name}'`), 'absent du Podfile : ' + name);
    }
});

test('le plugin qui garde l\'écran allumé est installé et utilisé par le défilement automatique', () => {
    assert.ok(pkg.dependencies['@capacitor-community/keep-awake']);
    assert.match(podfile, /pod 'CapacitorCommunityKeepAwake', :path => '..\/..\/node_modules\/@capacitor-community\/keep-awake'/);
    const src = fs.readFileSync(path.join(root, 'js/app/autoscroll.js'), 'utf8');
    assert.match(src, /Capacitor\.Plugins\.KeepAwake/);
    assert.match(src, /keepAwake\(\)/);
    assert.match(src, /allowSleep\(\)/);
});
