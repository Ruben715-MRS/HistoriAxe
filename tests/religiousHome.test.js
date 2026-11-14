// Accueil du profil « Religieux » (js/viewProfileCore.js, js/app/categories.js) : les vingt outils de « Bible et tradition »
// y sont tous joignables, puisque ce profil masque ce groupe dans l'Atelier ; et chaque volet tient sur une ligne (trois choix au plus).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ViewProfile = require('../js/viewProfileCore.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const cat = fs.readFileSync(path.join(root, 'js/app/categories.js'), 'utf8');

function bibleTools() {
    const start = html.indexOf('data-tools-group="bible"');
    const end = html.indexOf('data-tools-group="play"');
    return [...html.slice(start, end).matchAll(/openTool\('([a-zA-Z]+)', 'screen-tools'\)/g)].map((m) => m[1]);
}

test('profil « Religieux » : chaque outil de « Bible et tradition » s\'ouvre depuis l\'accueil', () => {
    const l = ViewProfile.layout('religieux');
    assert.ok(l.atelierHidden.indexOf('bible') !== -1, 'le groupe est masqué dans l\'Atelier : l\'accueil doit tout porter');
    // Les outils ouverts depuis l'accueil : boutons ronds directs (#btn-tool-<outil>), volets et bandeau « Aujourd'hui ».
    const fromHome = new Set([...cat.matchAll(/openTool\('([a-zA-Z]+)', 'screen-categories'\)/g)].map((m) => m[1]));
    const direct = l.row1.concat(l.row2, l.row3).filter((k) => new RegExp('^\\s+' + k + ": \\['", 'm').test(cat));
    direct.forEach((k) => fromHome.add(k));
    const tools = bibleTools();
    assert.equal(tools.length, 21);
    // La boussole du Kotel s'ouvre depuis l'écran Zmanim (le bandeau « Aujourd'hui » porte Zmanim).
    const viaZmanim = new Set(['kotel']);
    const missing = tools.filter((tool) => !fromHome.has(tool) && !viaZmanim.has(tool));
    assert.deepEqual(missing, [], 'outils sans accès depuis l\'accueil religieux');
});

test('profil « Religieux » : trois rangées de quatre, et des volets de trois choix au plus', () => {
    const l = ViewProfile.layout('religieux');
    for (const row of [l.row1, l.row2, l.row3]) assert.equal(row.length, 4);
    const pickers = [...cat.matchAll(/<div class="challenge-picker hidden" id="(genealogy|holiness|dictionaries|texts)-picker">([\s\S]*?)<\/div>/g)];
    assert.equal(pickers.length, 4);
    for (const [, id, body] of pickers) {
        const n = (body.match(/class="challenge-picker-btn"/g) || []).length;
        assert.ok(n >= 2 && n <= 3, id + ' : ' + n + ' choix');
    }
});

test('Atelier « Bible et tradition » : un émoji par outil, sans doublon', () => {
    const start = html.indexOf('data-tools-group="bible"');
    const seg = html.slice(start, html.indexOf('data-tools-group="play"'));
    const emojis = [...seg.matchAll(/arcade-card-icon[^>]*>([^<]+)</g)].map((m) => m[1].trim());
    assert.equal(emojis.length, 21, 'une icône par carte');
    assert.equal(new Set(emojis).size, emojis.length, 'émojis en double : ' + emojis.join(' '));
});
