// Axes et migration des thèmes personnalisés (js/app/custom-content.js) : axes créés par le joueur, saisie nettoyée,
// renommage / suppression, migration des thèmes d'avant l'atelier, et textes présents dans toutes les langues de ui/.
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
    t: (k) => k, AXIS_PALETTE: [{ border: 'a' }, { border: 'b' }],
};
vm.createContext(ctx);
vm.runInContext(src + '\nthis.api = { customThemeAxes, customAxisAdd, customAxisRename, customAxisDelete, customThemesMigrate, customAxisColor, customEventsOfAxis, normalizeCustomAxis, CUSTOM_AXIS_MAX_LENGTH };', ctx);
const api = ctx.api;
const arr = (a) => Array.from(a); // le contexte vm a ses propres Array : on ramène au realm du test

test('normalizeCustomAxis compacte les espaces, borne la longueur et vide le non-texte', () => {
    assert.equal(api.normalizeCustomAxis('  Vie   quotidienne \n'), 'Vie quotidienne');
    assert.equal(api.normalizeCustomAxis(null), '');
    assert.equal(api.normalizeCustomAxis('x'.repeat(200)).length, api.CUSTOM_AXIS_MAX_LENGTH);
});

test('un thème neuf n\'a aucun axe imposé ; ceux créés s\'ajoutent sans doublon (casse ignorée)', () => {
    const theme = { events: [], axeOrder: [] };
    assert.deepEqual(arr(api.customThemeAxes(theme)), []);
    assert.equal(api.customAxisAdd(theme, '  Famille '), 'Famille');
    assert.equal(api.customAxisAdd(theme, 'famille'), 'Famille');
    assert.equal(api.customAxisAdd(theme, '   '), '');
    api.customAxisAdd(theme, 'Études');
    assert.deepEqual(arr(api.customThemeAxes(theme)), ['Famille', 'Études']);
});

test('customThemeAxes : axes déclarés d\'abord, puis ceux que seuls les événements portent', () => {
    const theme = { axeOrder: ['B'], events: [{ axe: 'A' }, { axe: 'b' }, {}] };
    assert.deepEqual(arr(api.customThemeAxes(theme)), ['B', 'A']);
    assert.deepEqual(arr(api.customThemeAxes(null)), []);
});

test('renommer un axe le reporte sur ses événements ; supprimer l\'axe garde les événements, sans axe', () => {
    const theme = { axeOrder: ['Famille', 'Études'], events: [{ id: 1, axe: 'Famille' }, { id: 2, axe: 'Études' }] };
    api.customAxisRename(theme, 'Famille', 'Proches');
    assert.deepEqual(arr(theme.axeOrder), ['Proches', 'Études']);
    assert.equal(theme.events[0].axe, 'Proches');
    api.customAxisRename(theme, 'Proches', 'études'); // fusion avec l'axe existant
    assert.deepEqual(arr(theme.axeOrder), ['Études']);
    assert.equal(theme.events[0].axe, 'Études');
    api.customAxisDelete(theme, 'Études');
    assert.deepEqual(arr(theme.axeOrder), []);
    assert.equal(theme.events.length, 2);
    assert.ok(theme.events.every((e) => !e.axe));
    assert.equal(api.customEventsOfAxis(theme, '').length, 2);
});

test('la couleur d\'un axe suit sa place parmi les axes déclarés', () => {
    const theme = { axeOrder: ['A', 'B'], events: [] };
    assert.equal(api.customAxisColor(theme, 'A').border, 'a');
    assert.equal(api.customAxisColor(theme, 'B').border, 'b');
});

test('migration : l\'axe par défaut devient « pas d\'axe », la difficulté disparaît, les autres axes restent', () => {
    const list = [{
        id: 't', nom: 'Vieux thème', difficulte: 'Tous niveaux',
        events: [{ id: 1, axe: 'Événements personnalisés' }, { id: 2, axe: 'Guerres et conflits' }, { id: 3, axe: 'Guerres et conflits' }],
    }];
    assert.equal(api.customThemesMigrate(list), true);
    assert.ok(!('axe' in list[0].events[0]));
    assert.deepEqual(arr(list[0].axeOrder), ['Guerres et conflits']);
    assert.ok(!('difficulte' in list[0]));
    assert.equal(api.customThemesMigrate(list), false, 'idempotente');
});

test('chaque langue de ui/ traduit les textes de l\'atelier et ne garde plus la difficulté', () => {
    const keys = ['axis_label', 'axis_label_optional', 'axis_new_option', 'axis_new_placeholder', 'axis_none', 'axis_none_label',
        'play', 'summary', 'count_events_one', 'count_events_other', 'count_axes_one', 'count_axes_other', 'empty_theme',
        'tab_events', 'tab_axes', 'add_event_btn', 'edit_event_title', 'save_changes', 'save_and_add', 'delete_event', 'axes_intro',
        'axes_new_placeholder', 'axes_add_aria', 'axis_rename', 'axis_delete', 'axis_rename_prompt', 'confirm_delete_axis',
        'axis_exists', 'play_with', 'play_empty', 'empty_events', 'rename_theme_title', 'rename_btn', 'delete_theme_btn',
        'edit_theme_tile_title', 'edit_theme_tile_desc', 'era_aria'];
    for (const lang of ['fr', 'en', 'de', 'es', 'it', 'ja']) {
        const custom = JSON.parse(fs.readFileSync(path.join(root, `ui/${lang}.json`), 'utf8')).custom;
        for (const k of keys) assert.ok(custom[k] && custom[k].trim(), `ui/${lang}.json : custom.${k} manquant`);
        for (const k of ['theme_diff_label', 'theme_diff_placeholder', 'difficulty_all_levels']) assert.ok(!(k in custom), `ui/${lang}.json : custom.${k} devrait avoir disparu`);
    }
});
