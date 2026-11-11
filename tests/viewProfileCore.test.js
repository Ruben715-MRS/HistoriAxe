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
    // Rangée 1 : ce qu'on fait chaque jour, les Défis en tête ; rangée 2 : l'exploration.
    assert.deepEqual(l.row1, ['daily', 'resume', 'revision', 'arcade']);
    assert.deepEqual(l.row2, ['discover', 'tools', 'atlas', 'favoris']);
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
        const l = ViewProfile.layout(p);
        assert.ok(l.row1.concat(l.row2).indexOf('arcade') !== -1);
        assert.ok(l.row1.concat(l.row2).indexOf('atlas') !== -1);
    }
});

test('les quatre profils, dans l\'ordre de la grille des réglages (haut gauche, haut droit, bas gauche, bas droit)', () => {
    assert.deepEqual(ViewProfile.PROFILES, ['culture', 'scolaire', 'concours', 'religieux']);
    assert.equal(ViewProfile.normalize('religieux'), 'religieux');
});

test('« religieux » : le bandeau « Aujourd\'hui », puis trois rangées (lire et étudier, le temps et l\'espace, la loi et la pratique), aucun élément de jeu', () => {
    const l = ViewProfile.layout('religieux');
    assert.equal(l.today, true);
    assert.deepEqual(l.row1, ['commandments', 'library', 'dictionaries', 'gematria']);
    assert.deepEqual(l.row2, ['hebrewCalendar', 'biblical', 'genealogy', 'mishkan']);
    assert.deepEqual(l.row3, ['korbanot', 'foodlaws', 'measures', 'religiousGames']);
    for (const p of ['culture', 'scolaire', 'concours']) {
        assert.deepEqual(ViewProfile.layout(p).row3, [], p);
        assert.equal(ViewProfile.layout(p).today, false, p);
    }
    // L'Atelier n'est plus sur l'accueil : il reste dans « Profil et Trophées ».
    assert.ok(ViewProfile.layout('religieux').moreInProfile.indexOf('tools') !== -1);
    assert.equal(l.rewardsBar || l.pathCard || l.league || l.greeting, false);
    for (const jeu of ['daily', 'discover', 'arcade', 'atlas']) {
        assert.ok(l.row1.concat(l.row2, l.row3).indexOf(jeu) === -1, jeu + ' ne doit pas être sur l\'accueil religieux');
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

test('premier lancement : le choix du profil est proposé une fois, et jamais à un joueur existant', () => {
    // Aucun réglage ni tutoriel enregistré : on propose le choix.
    assert.equal(ViewProfile.needsChoice(null, false), true);
    // Des réglages sans profil (un joueur qui a déjà changé un autre réglage) : on propose aussi.
    assert.equal(ViewProfile.needsChoice({ portraitCollection: 'color' }, false), true);
    // Un profil déjà choisi : rien.
    assert.equal(ViewProfile.needsChoice({ viewProfile: 'religieux' }, false), false);
    // Un tutoriel déjà enregistré (joueur existant) : rien, même sans profil.
    assert.equal(ViewProfile.needsChoice(null, true), false);
    // Un profil inconnu n'est pas un choix.
    assert.equal(ViewProfile.needsChoice({ viewProfile: 'n-importe-quoi' }, false), true);
});

test('tutoriel par profil : chaque profil a son premier pas de bienvenue et son pas de profil, sans identifiant en double', () => {
    for (const p of ViewProfile.PROFILES) {
        const { menu, steps } = ViewProfile.tour(p);
        const ids = menu.map((s) => s.id);
        assert.equal(new Set(ids).size, ids.length, p + ' : identifiants de pas en double');
        assert.equal(new Set(steps).size, steps.length, p + ' : pas en double');
        assert.ok(ids[0].indexOf('welcome') === 0, p + ' commence par la bienvenue');
        assert.ok(ids[ids.length - 1].indexOf('profile') === 0, p + ' finit par le profil');
        // Les pas des écrans qui suivent sont communs à tous les profils.
        assert.deepEqual(steps.slice(-4), ['path_screen', 'modes_play', 'modes', 'first_xp'], p);
    }
});

test('tutoriel par profil : chaque bulle éclaire un élément qui existe sur l\'accueil de son profil', () => {
    for (const p of ViewProfile.PROFILES) {
        const l = ViewProfile.layout(p);
        for (const step of ViewProfile.tour(p).menu) {
            if (step.target === '#quick-actions-1') assert.ok(l.row1.length > 0, p + ' : ' + step.id + ' vise une rangée absente');
            if (step.target === '#quick-actions-2') assert.ok(l.row2.length > 0, p + ' : ' + step.id + ' vise une rangée absente');
            if (step.target === '#quick-actions-3') assert.ok(l.row3.length > 0, p + ' : ' + step.id + ' vise une rangée absente');
            if (step.target === '#home-today') assert.equal(l.today, true, p + ' : ' + step.id);
            if (step.target === '.rewards-bar') assert.equal(l.rewardsBar, true, p + ' : ' + step.id);
        }
    }
});

test('tutoriel « Religieux » : le bandeau « Aujourd\'hui », les trois rangées des outils, puis le profil ; pas de pas Défis ni Chemin', () => {
    const ids = ViewProfile.tour('religieux').menu.map((s) => s.id);
    assert.deepEqual(ids, ['welcome_religieux', 'religieux_today', 'religieux_textes', 'religieux_cartes', 'religieux_pratique', 'profile_religieux']);
});

test('tutoriel « Concours » : la rangée Favoris, Réviser, Atelier, Reprendre, puis le profil', () => {
    const ids = ViewProfile.tour('concours').menu.map((s) => s.id);
    assert.deepEqual(ids, ['welcome_concours', 'concours_rows', 'profile_concours']);
});

test('tutoriel « Tout public » : les bulles suivent l\'ordre de l\'écran (Défis, Réviser, seconde rangée, récompenses, Chemin)', () => {
    const ids = ViewProfile.tour('culture').menu.map((s) => s.id);
    assert.deepEqual(ids, ['welcome', 'daily_or_categories', 'revise', 'more', 'rewards', 'path', 'profile']);
});

test('« scolaire » : le même accueil que « Tout public » (boutons, récompenses, Chemin, tutoriel) ; seule la tête des catégories change', () => {
    assert.deepEqual(ViewProfile.layout('scolaire'), ViewProfile.layout('culture'));
    const pas = (p) => ViewProfile.tour(p).menu.map((s) => s.id).slice(1);
    assert.deepEqual(pas('scolaire'), pas('culture'));
    assert.deepEqual(ViewProfile.categoryOrder('scolaire', ['Culture générale', 'Personnages illustres', 'Programmes scolaires']), [2, 0, 1]);
});
