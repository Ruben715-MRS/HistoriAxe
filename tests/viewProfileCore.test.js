// Profil d'accueil (js/viewProfileCore.js) : la disposition ne change que l'affichage, jamais l'accès aux fonctions.
const test = require('node:test');
const assert = require('node:assert/strict');

const ViewProfile = require('../js/viewProfileCore.js');

test('un profil inconnu ou absent tombe sur « culture » : les joueurs existants ne voient aucun changement', () => {
    assert.equal(ViewProfile.normalize(undefined), 'culture');
    assert.equal(ViewProfile.normalize('n-importe-quoi'), 'culture');
    assert.equal(ViewProfile.normalize('concours'), 'concours');
    assert.deepEqual(ViewProfile.layout(undefined), ViewProfile.layout('culture'));
});

test('« culture » : l\'accueil complet, rien de masqué', () => {
    const l = ViewProfile.layout('culture');
    assert.deepEqual(l.row1, ['favoris', 'daily', 'discover', 'resume']);
    assert.deepEqual(l.row2, ['revision', 'arcade', 'tools', 'atlas']);
    assert.equal(l.rewardsBar && l.pathCard && l.league && l.greeting, true);
    assert.deepEqual(l.moreInProfile, []);
});

test('« concours » : quatre boutons dans l\'ordre demandé, et aucun élément de jeu sur l\'accueil', () => {
    const l = ViewProfile.layout('concours');
    assert.deepEqual(l.row1, ['favoris', 'revision', 'tools', 'resume']);
    assert.deepEqual(l.row2, []);
    assert.equal(l.rewardsBar, false);
    assert.equal(l.pathCard, false);
    assert.equal(l.league, false);
    assert.equal(l.greeting, false);
});

test('« concours » : rien ne disparaît, chaque élément masqué a une porte d\'entrée (profil ou Atelier)', () => {
    const accueil = ViewProfile.layout('concours');
    const toutes = ['favoris', 'daily', 'discover', 'resume', 'revision', 'arcade', 'tools', 'atlas'];
    const visibles = accueil.row1.concat(accueil.row2);
    // Défis et Hasard : retour au profil « culture » ; Salle de jeux et Atlas : Atelier (voir js/app/tools.js).
    const retires = toutes.filter((k) => visibles.indexOf(k) === -1);
    assert.deepEqual(retires.sort(), ['arcade', 'atlas', 'daily', 'discover']);
    for (const item of ['path', 'shop', 'album', 'friends', 'team', 'league']) {
        assert.ok(accueil.moreInProfile.indexOf(item) !== -1, item + ' doit être dans Profil et Trophées');
    }
});

test('ordre des catégories : « concours » met les concours en tête, le reste garde l\'ordre du pack', () => {
    const pack = ['Culture générale', 'Personnages illustres', 'Histoires nationales', 'Programmes scolaires', 'CAPES & Agrégation', 'Mes thèmes'];
    const ordre = ViewProfile.categoryOrder('concours', pack).map((i) => pack[i]);
    assert.deepEqual(ordre, ['CAPES & Agrégation', 'Programmes scolaires', 'Histoires nationales', 'Culture générale', 'Personnages illustres', 'Mes thèmes']);
});

test('ordre des catégories : « scolaire » met seulement les programmes en tête ; « culture » ne change rien', () => {
    const pack = ['Culture générale', 'Personnages illustres', 'Histoires nationales', 'Programmes scolaires', 'CAPES & Agrégation'];
    assert.deepEqual(ViewProfile.categoryOrder('scolaire', pack).map((i) => pack[i]),
        ['Programmes scolaires', 'Culture générale', 'Personnages illustres', 'Histoires nationales', 'CAPES & Agrégation']);
    assert.deepEqual(ViewProfile.categoryOrder('culture', pack), [0, 1, 2, 3, 4]);
});

test('atelier : « culture » et « scolaire » masquent « Jeux et exploration » (déjà sur l\'accueil) ; « concours » le garde', () => {
    assert.deepEqual(ViewProfile.layout('culture').atelierHidden, ['play']);
    assert.deepEqual(ViewProfile.layout('scolaire').atelierHidden, ['play']);
    assert.deepEqual(ViewProfile.layout('concours').atelierHidden, []);
    // Les jeux et l'Atlas sont bien sur l'accueil de ces deux profils.
    for (const p of ['culture', 'scolaire']) {
        assert.ok(ViewProfile.layout(p).row2.indexOf('arcade') !== -1);
        assert.ok(ViewProfile.layout(p).row2.indexOf('atlas') !== -1);
    }
});

test('les quatre profils, dans l\'ordre de la grille des réglages (haut gauche, haut droit, bas gauche, bas droit)', () => {
    assert.deepEqual(ViewProfile.PROFILES, ['culture', 'scolaire', 'concours', 'religieux']);
    assert.equal(ViewProfile.normalize('religieux'), 'religieux');
});

test('« religieux » : Textes, Dictionnaires, Guématria et Réviser en première rangée, les outils Cartes, Généalogie, Mesures et Sainteté en seconde, aucun élément de jeu', () => {
    const l = ViewProfile.layout('religieux');
    assert.deepEqual(l.row1, ['commandments', 'dictionaries', 'gematria', 'religiousGames']);
    assert.deepEqual(l.row2, ['biblical', 'genealogy', 'measures', 'korbanot']);
    // L'Atelier n'est plus sur l'accueil : il reste dans « Profil et Trophées ».
    assert.ok(ViewProfile.layout('religieux').moreInProfile.indexOf('tools') !== -1);
    assert.equal(l.rewardsBar || l.pathCard || l.league || l.greeting, false);
    for (const jeu of ['daily', 'discover', 'arcade', 'atlas']) {
        assert.ok(l.row1.concat(l.row2).indexOf(jeu) === -1, jeu + ' ne doit pas être sur l\'accueil religieux');
    }
});

test('« religieux » : l\'Atelier masque « Bible et tradition » (sur l\'accueil) mais garde « Jeux et exploration »', () => {
    assert.deepEqual(ViewProfile.layout('religieux').atelierHidden, ['bible']);
    for (const p of ['culture', 'scolaire', 'concours']) assert.ok(ViewProfile.layout(p).atelierHidden.indexOf('bible') === -1, p);
});

test('« religieux » : rien ne disparaît, Favoris, Réviser, Reprendre et le reste sont dans Profil et Trophées', () => {
    const l = ViewProfile.layout('religieux');
    for (const item of ['favoris', 'revision', 'resume', 'path', 'shop', 'album', 'friends', 'team', 'league']) {
        assert.ok(l.moreInProfile.indexOf(item) !== -1, item);
    }
});

test('« religieux » : catégories dans l\'ordre voulu (Religions et croyances, Personnages illustres, Histoires nationales, Culture générale, Programmes scolaires, Mes thèmes), CAPES masqué', () => {
    const pack = [
        { nom: 'Culture générale', subcategories: [{ nom: 'Arts' }, { nom: 'Religions, croyances et mythologies' }] },
        { nom: 'Personnages illustres', subcategories: [] },
        { nom: 'Histoires nationales', subcategories: [] },
        { nom: 'Programmes scolaires', subcategories: [] },
        { nom: 'CAPES & Agrégation', subcategories: [] },
        { nom: '🎨 Mes thèmes personnalisés', isCustomCategory: true, themes: [] }
    ];
    const entries = ViewProfile.homeEntries('religieux', pack);
    const noms = entries.map((e) => e.kind === 'sub' ? e.label : pack[e.ci].nom);
    assert.deepEqual(noms, ['Religions et croyances', 'Personnages illustres', 'Histoires nationales', 'Culture générale', 'Programmes scolaires', '🎨 Mes thèmes personnalisés']);
    assert.deepEqual(entries[0], { kind: 'sub', ci: 0, path: [1], label: 'Religions et croyances' });
});

test('les autres profils : mêmes catégories qu\'avant, aucune masquée ni promue', () => {
    const pack = [{ nom: 'Culture générale', subcategories: [] }, { nom: 'Personnages illustres' }, { nom: 'Programmes scolaires' }, { nom: 'CAPES & Agrégation' }];
    for (const p of ['culture', 'scolaire', 'concours']) {
        const entries = ViewProfile.homeEntries(p, pack);
        assert.ok(entries.every((e) => e.kind === 'category'), p);
        assert.deepEqual(entries.map((e) => e.ci), ViewProfile.categoryOrder(p, pack.map((c) => c.nom)), p);
    }
});

test('« Religions, croyances et mythologies » ne s\'appelle « Religions et croyances » que pour le profil religieux', () => {
    assert.equal(ViewProfile.displayName('religieux', 'Religions, croyances et mythologies'), 'Religions et croyances');
    assert.equal(ViewProfile.displayName('culture', 'Religions, croyances et mythologies'), 'Religions, croyances et mythologies');
    assert.equal(ViewProfile.displayName('religieux', 'Autre'), 'Autre');
});
