// Les korbanot : le rituel, où et comment (js/korbanotRitualData.js, js/app/korbanot-ritual.js).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('../js/korbanotRitualData.js');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fr = JSON.parse(read('ui/fr.json')).tools;

test('onze sortes d\'offrandes : sept de sainteté suprême et quatre de moindre sainteté, chacune bien décrite', () => {
    assert.equal(R.CATEGORIES.length, 11);
    assert.equal(new Set(R.CATEGORIES.map((c) => c.id)).size, 11);
    assert.deepEqual(R.ofLevel('kk').map((c) => c.id), ['ola', 'olaBird', 'hatatOut', 'hatatBird', 'hatatIn', 'acham', 'shavuot']);
    assert.deepEqual(R.ofLevel('kal').map((c) => c.id), ['shelamim', 'toda', 'pesach', 'bekhor']);
    R.CATEGORIES.forEach((c) => {
        ['he', 'fr', 'cases', 'slaughter', 'blood', 'residual', 'meat', 'deadlineText', 'ref'].forEach((k) => assert.ok(c[k] && c[k].length > (k === 'he' ? 2 : 5), c.id + '.' + k));
        assert.match(c.he, /[֐-׿]/, c.id);
        assert.ok(R.LEVELS[c.level], c.id);
        assert.ok(R.BLOOD_MARKS.includes(c.bloodMark), c.id + ' bloodMark');
        assert.ok(R.RESIDUAL_MARKS.includes(c.residualMark), c.id + ' residualMark');
        assert.ok(R.SLAUGHTER_MARKS.includes(c.slaughterMark), c.id + ' slaughterMark');
        assert.ok(R.DEADLINES.includes(c.deadline), c.id + ' deadline');
        assert.ok(R.EATEN.includes(c.eaten), c.id + ' eaten');
    });
});

test('les règles de la tradition : sainteté suprême = abattage au nord (ou mélika) et viande mangée dans la cour ; moindre sainteté = abattage dans la cour et viande à Jérusalem', () => {
    R.ofLevel('kk').forEach((c) => {
        assert.ok(['north', 'melika-se', 'melika-sw'].includes(c.slaughterMark), c.id);
        assert.ok(['court-cohanim', 'none', 'outside'].includes(c.eaten), c.id);
    });
    R.ofLevel('kal').forEach((c) => {
        assert.equal(c.slaughterMark, 'court', c.id);
        assert.equal(c.eaten, 'jerusalem', c.id);
    });
    // Ce qui est mangé dans la cour par les cohanim : la 'hatat extérieure et celle des oiseaux, l'acham et les chelamim de Chavouot.
    assert.deepEqual(R.CATEGORIES.filter((c) => c.eaten === 'court-cohanim').map((c) => c.id), ['hatatOut', 'hatatBird', 'acham', 'shavuot']);
    // Ce qui n'est pas mangé : les ola (tout monte sur l'autel) et la 'hatat intérieure (brûlée hors de Jérusalem).
    assert.deepEqual(R.CATEGORIES.filter((c) => c.eaten === 'none').map((c) => c.id), ['ola', 'olaBird']);
    assert.deepEqual(R.CATEGORIES.filter((c) => c.eaten === 'outside').map((c) => c.id), ['hatatIn']);
});

test('le sang : angles nord-est et sud-ouest pour la ola, l\'acham et les chelamim ; quatre cornes pour la \'hatat extérieure ; ailleurs pour la \'hatat intérieure', () => {
    const mark = (id) => R.find(id).bloodMark;
    ['ola', 'acham', 'shavuot', 'shelamim', 'toda'].forEach((id) => assert.equal(mark(id), 'ne-sw', id));
    assert.equal(mark('hatatOut'), 'horns');
    assert.equal(mark('hatatIn'), 'inner');
    assert.equal(mark('olaBird'), 'bird-upper');
    assert.equal(mark('hatatBird'), 'bird-lower');
    ['pesach', 'bekhor'].forEach((id) => assert.equal(mark(id), 'lower-once', id));
    // Le reste du sang : base sud, sauf la 'hatat intérieure, dont le reste va sur la base ouest.
    ['ola', 'hatatOut', 'acham', 'shavuot', 'shelamim', 'toda'].forEach((id) => assert.equal(R.find(id).residualMark, 'south', id));
    assert.equal(R.find('hatatIn').residualMark, 'west');
});

test('les délais : jusqu\'à minuit pour les offrandes très saintes, la toda et le nazir ; deux jours et une nuit pour les chelamim, le premier-né et la dîme ; Pessa\'h la nuit du 15', () => {
    const dl = (id) => R.find(id).deadline;
    ['hatatOut', 'hatatBird', 'acham', 'shavuot', 'toda'].forEach((id) => assert.equal(dl(id), 'midnight', id));
    ['shelamim', 'bekhor'].forEach((id) => assert.equal(dl(id), 'two', id));
    assert.equal(dl('pesach'), 'pesach');
    ['ola', 'olaBird', 'hatatIn'].forEach((id) => assert.equal(dl(id), 'none', id));
});

test('la ligne de temps : minuit tombe dans la nuit ; la plage où l\'on mange est cohérente avec chaque délai', () => {
    const T = R.TIMELINE;
    assert.ok(T.midnight > T.night[0] && T.midnight < T.night[1]);
    assert.equal(R.eatingWindow('none'), null);
    assert.deepEqual(R.eatingWindow('midnight'), [0, T.midnight]);
    assert.deepEqual(R.eatingWindow('two'), [0, T.end]);
    assert.deepEqual(R.eatingWindow('pesach'), [T.night[0], T.midnight]);
    R.CATEGORIES.forEach((c) => { const w = R.eatingWindow(c.deadline); if (w) assert.ok(w[0] < w[1], c.id); });
    // Les chelamim durent plus longtemps que les offrandes très saintes.
    assert.ok(R.eatingWindow('two')[1] > R.eatingWindow('midnight')[1]);
});

test('l\'onglet est branché : écran, scripts dans le bon ordre, cache hors ligne, tous les textes dans ui/fr.json', () => {
    const html = read('index.html'), sw = read('sw.js'), code = read('js/app/korbanot-ritual.js');
    ['js/korbanotRitualData.js', 'js/app/korbanot-ritual.js'].forEach((f) => {
        assert.ok(html.includes(`<script src="${f}"></script>`), f + ' dans index.html');
        assert.ok(sw.includes(`'./${f}'`), f + ' dans sw.js');
    });
    assert.ok(html.indexOf('js/korbanotRitualData.js') < html.indexOf('js/app/korbanot-ritual.js'));
    assert.match(read('js/app/korbanot.js'), /rituel: korRenderRitual/);
    const keys = new Set();
    for (const m of code.matchAll(/'tools\.(korbanot_ritual_[a-z_\-]+)'/g)) if (!m[1].endsWith('_')) keys.add(m[1]);
    R.EATEN.forEach((e) => keys.add('korbanot_ritual_eaten_' + e));
    keys.add('korbanot_tab_rituel'); keys.add('korbanot_lead_rituel');
    assert.ok(keys.size >= 25, 'clés relevées : ' + keys.size);
    keys.forEach((k) => assert.ok(fr[k], 'tools.' + k));
});
