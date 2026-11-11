// Axes thématiques des événements personnalisés (js/app/custom-content.js) : choix proposés, saisie nettoyée,
// et textes présents dans toutes les langues de ui/.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'js/app/custom-content.js'), 'utf8');

// custom-content.js est un script classique (globals) : on l'évalue avec les quelques globals dont il dépend au chargement.
const ctx = {
    window: { bdd: [] }, document: {}, alert() {}, localStorage: { getItem: () => null, setItem() {} },
    customThemesLoad: () => [], customThemesSave() {}, customEventsLoad: () => ({}), customEventsSave() {},
    t: (k) => k,
};
vm.createContext(ctx);
vm.runInContext(src + '\nthis.api = { customAxisChoices, normalizeCustomAxis, CUSTOM_AXIS_SUGGESTION_KEYS, CUSTOM_AXIS_MAX_LENGTH };', ctx);
const api = ctx.api;
const arr = (a) => Array.from(a); // le contexte vm a ses propres Array : on ramène au realm du test

test('normalizeCustomAxis compacte les espaces, borne la longueur et vide le non-texte', () => {
    assert.equal(api.normalizeCustomAxis('  Vie   quotidienne \n'), 'Vie quotidienne');
    assert.equal(api.normalizeCustomAxis(null), '');
    assert.equal(api.normalizeCustomAxis('x'.repeat(200)).length, api.CUSTOM_AXIS_MAX_LENGTH);
});

test('customAxisChoices : axes du thème d\'abord (le plus fréquent en tête), puis suggestions, sans doublon', () => {
    const theme = { events: [{ axe: 'Guerres' }, { axe: 'Arts' }, { axe: 'Arts' }, { axe: ' arts ' }, {}] };
    const out = api.customAxisChoices(theme, ['Politique', 'GUERRES', 'Science']);
    assert.deepEqual(arr(out.slice(0, 4)), ['Arts', 'Guerres', 'Politique', 'Science']);
    assert.equal(new Set(out.map((a) => a.toLowerCase())).size, out.length);
    assert.ok(out.includes('Événements personnalisés'), 'l\'axe historique reste disponible');
});

test('customAxisChoices tolère un thème vide ou absent', () => {
    assert.deepEqual(arr(api.customAxisChoices(null, [])), ['Événements personnalisés']);
    assert.deepEqual(arr(api.customAxisChoices({ events: [] }, ['A'])), ['A', 'Événements personnalisés']);
});

test('chaque langue de ui/ traduit les textes des axes personnalisés', () => {
    const keys = api.CUSTOM_AXIS_SUGGESTION_KEYS.map((k) => k.split('.')[1])
        .concat(['axis_label', 'axis_default', 'axis_new_option', 'axis_new_placeholder', 'axis_required']);
    for (const lang of ['fr', 'en', 'de', 'es', 'it', 'ja']) {
        const custom = JSON.parse(fs.readFileSync(path.join(root, `ui/${lang}.json`), 'utf8')).custom;
        for (const k of keys) assert.ok(custom[k] && custom[k].trim(), `ui/${lang}.json : custom.${k} manquant`);
    }
});
