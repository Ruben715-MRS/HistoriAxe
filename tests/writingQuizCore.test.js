// Le Quiz des écritures (js/writingQuizCore.js) : des questions bien formées, sans réponse ambiguë, avec un tirage reproductible.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Q = require('../js/writingQuizCore.js');
const W = require('../js/writingCore.js');

const root = path.join(__dirname, '..');
const S = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/writing.json'), 'utf8')).scripts;
const get = id => S.find(s => s.id === id);
// Un générateur reproductible (mulberry32).
const seeded = seed => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('« Quelle est cette écriture ? » : dix questions, quatre réponses distinctes dont la bonne, jamais deux fois la même écriture', () => {
    for (let seed = 1; seed <= 30; seed++) {
        const game = Q.generate(S, 'name', { rng: seeded(seed) });
        assert.equal(game.length, 10);
        assert.equal(new Set(game.map(q => q.target)).size, 10, 'une écriture ne revient pas dans la partie');
        game.forEach(q => { assert.ok(Q.isValid(q, S), JSON.stringify(q)); assert.notEqual(q.target, 'latin', 'le latin n\'est pas demandé par son texte'); });
    }
});

test('les fausses réponses sont du même type que la bonne quand le pool le permet', () => {
    const game = Q.generate(S, 'name', { rng: seeded(7), count: 30 });
    game.forEach(q => {
        const target = get(q.target);
        const sameType = S.filter(s => s.type === target.type && s.id !== target.id).length;
        const got = q.options.filter(o => o.id !== q.target).filter(o => get(o.id).type === target.type).length;
        assert.equal(got, Math.min(3, sameType), q.target + ' : ' + got + ' réponses du même type (' + sameType + ' possibles)');
    });
});

test('les parties « actuelles » et « historiques » ne piochent que dans leur groupe', () => {
    Q.generate(S, 'name', { scope: 'historic', rng: seeded(3) }).forEach(q => {
        assert.equal(get(q.target).status, 'Historique');
        q.options.forEach(o => assert.equal(get(o.id).status, 'Historique', 'les sept historiques suffisent pour quatre réponses'));
    });
    Q.generate(S, 'map', { scope: 'active', rng: seeded(3) }).forEach(q => assert.equal(get(q.target).status, 'Actif'));
    assert.equal(Q.generate(S, 'map', { scope: 'historic', rng: seeded(3) }).length, 7);
    assert.equal(Q.generate(S, 'name', { scope: 'historic', rng: seeded(3) }).length, 7);
});

test('« Où est née cette écriture ? » : un nom ou un extrait, jamais le texte du latin', () => {
    let byText = 0, byName = 0;
    for (let seed = 1; seed <= 40; seed++) {
        Q.generate(S, 'map', { rng: seeded(seed) }).forEach(q => {
            assert.ok(Q.isValid(q, S));
            if (q.ask === 'text') { byText++; assert.notEqual(q.target, 'latin'); } else byName++;
        });
    }
    assert.ok(byText > 50 && byName > 50, 'les deux consignes se répartissent : ' + byText + ' / ' + byName);
});

test('« Classer par ancienneté » : quatre écritures, au moins 250 ans entre deux voisines, de la plus ancienne à la plus récente', () => {
    for (let seed = 1; seed <= 40; seed++) {
        const game = Q.generate(S, 'order', { rng: seeded(seed) });
        assert.equal(game.length, 10);
        assert.equal(new Set(game.map(q => q.ids.join('|'))).size, 10, 'pas deux fois le même classement');
        game.forEach(q => {
            assert.ok(Q.isValid(q, S));
            const years = q.ids.map(id => get(id).from);
            assert.deepEqual(years.slice().sort((a, b) => a - b), years, 'ids dans l\'ordre chronologique');
            for (let i = 1; i < 4; i++) assert.ok(years[i] - years[i - 1] >= Q.MIN_GAP, q.ids + ' : deux dates trop proches');
            assert.notDeepEqual(q.options.map(o => o.id), q.ids, 'les réponses ne sont pas déjà dans le bon ordre');
        });
    }
});

test('les classements des écritures historiques sont possibles (sept écritures, des dates espacées)', () => {
    const game = Q.generate(S, 'order', { scope: 'historic', rng: seeded(11) });
    assert.ok(game.length >= 3, 'au moins quelques classements : ' + game.length);
    game.forEach(q => assert.ok(Q.isValid(q, S)));
});

test('un pool trop petit ne donne pas de partie, plutôt qu\'une partie bancale', () => {
    const few = S.slice(0, 3);
    assert.deepEqual(Q.generate(few, 'order', { rng: seeded(1) }), []);
    assert.deepEqual(Q.generate(few, 'name', { rng: seeded(1) }), []);
});

test('isValid refuse une question mal formée', () => {
    const q = Q.generate(S, 'name', { rng: seeded(2) })[0];
    assert.ok(Q.isValid(q, S));
    assert.ok(!Q.isValid(Object.assign({}, q, { options: q.options.slice(0, 3) }), S));
    assert.ok(!Q.isValid(Object.assign({}, q, { target: 'inconnu' }), S));
    assert.ok(!Q.isValid({ form: 'map', ask: 'text', target: 'latin' }, S));
    assert.ok(!Q.isValid({ form: 'order', ids: ['latin', 'grec', 'cyrillique', 'hangeul'], options: [] }, S));
});

test('l\'écran : la carte de la Salle de jeux, le bouton de la fiche de l\'Atlas, les scripts et les textes d\'interface', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    const fr = JSON.parse(fs.readFileSync(path.join(root, 'ui/fr.json'), 'utf8'));
    const mode = fs.readFileSync(path.join(root, 'js/modes/writingquiz.js'), 'utf8');
    const atlas = fs.readFileSync(path.join(root, 'js/app/writing-atlas.js'), 'utf8');
    assert.match(html, /openWritingQuizMenu\('screen-geo'\)/);   // la collection, en bas de l'écran Géographie
    assert.match(atlas, /openWritingQuizMenu\('screen-tool-writing'\)/);
    ['wq-menu', 'wq-play', 'wq-end', 'wq-status', 'wq-map', 'wq-options', 'wq-feedback', 'wq-next'].forEach(id => assert.match(html, new RegExp('id="' + id + '"'), id));
    assert.ok(html.indexOf('js/writingCore.js') < html.indexOf('js/writingQuizCore.js'));
    assert.match(sw, /\.\/js\/writingQuizCore\.js/);
    assert.match(sw, /\.\/js\/modes\/writingquiz\.js/);
    const used = new Set();
    for (const src of [html, mode]) for (const m of src.matchAll(/(?:data-i18n(?:-attr)?="(?:[a-z-]+:)?|t\(')writingquiz\.([a-z_]+)(?=["'])/g)) { if (!m[1].endsWith('_')) used.add(m[1]); }
    ['scope_all', 'scope_active', 'scope_historic'].forEach(k => used.add(k));   // construites : t('writingquiz.scope_' + key)
    assert.ok(used.size > 15, 'clés trouvées : ' + used.size);
    used.forEach(k => assert.ok(fr.writingquiz[k], 'clé manquante : writingquiz.' + k));
    assert.ok(fr.tools.writing_play);
});
