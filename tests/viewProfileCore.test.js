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

test('« culture » : les cinq onglets, et rien de masqué', () => {
    const l = ViewProfile.layout('culture');
    assert.deepEqual(l.tabs, ['today', 'explore', 'geo', 'path', 'me']);
    // « Aujourd'hui », de haut en bas : reprendre, les défis du jour, les révisions dues, le Chemin, le récit.
    assert.deepEqual(l.todayItems, ['resume', 'challenges', 'revision', 'path', 'recits']);
    assert.deepEqual(l.exploreItems, ['favoris', 'discover', 'atlas', 'frise', 'recits']);
    assert.equal(l.league && l.greeting, true);
    assert.deepEqual(l.moreInProfile, []);
});

test('« concours » : « Réviser » remplace le Chemin dans la barre, et aucun élément de jeu dans « Aujourd\'hui »', () => {
    const l = ViewProfile.layout('concours');
    assert.deepEqual(l.tabs, ['today', 'explore', 'geo', 'revision', 'me']);
    assert.deepEqual(l.todayItems, ['resume', 'revision', 'recits']);
    assert.deepEqual(l.exploreItems, ['favoris', 'recits']);
    assert.equal(l.league, false);
    assert.equal(l.greeting, false);
});

test('« concours » : rien ne disparaît, chaque élément masqué a une porte d\'entrée (profil ou Atelier)', () => {
    const l = ViewProfile.layout('concours');
    const complet = ViewProfile.layout('culture');
    // Défis et Hasard : retour au profil « culture » ; Salle de jeux, Atlas et Grande Frise : onglet Histoire (voir index.html, #history-more).
    assert.deepEqual(complet.todayItems.filter((k) => l.todayItems.indexOf(k) === -1), ['challenges', 'path']);
    assert.deepEqual(complet.exploreItems.filter((k) => l.exploreItems.indexOf(k) === -1), ['discover', 'atlas', 'frise']);
    for (const item of ['path', 'shop', 'album', 'friends', 'team', 'league']) {
        assert.ok(l.moreInProfile.indexOf(item) !== -1, item + ' doit être dans Profil et trophées');
    }
});

test('chaque profil a cinq onglets, « Aujourd\'hui » en premier et « Moi » en dernier', () => {
    for (const p of ViewProfile.PROFILES) {
        const tabs = ViewProfile.layout(p).tabs;
        assert.equal(tabs.length, 5, p);
        assert.equal(new Set(tabs).size, 5, p);
        assert.equal(tabs[0], 'today', p);
        assert.equal(tabs[4], 'me', p);
        assert.ok(tabs.indexOf('explore') !== -1 && tabs.indexOf('geo') !== -1, p);   // Histoire et Géographie, à égalité, pour chaque profil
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

test('les trois profils, dans l\'ordre de la grille des réglages (haut gauche, haut droit, bas gauche)', () => {
    assert.deepEqual(ViewProfile.PROFILES, ['culture', 'scolaire', 'concours']);
});

test('les profils : mêmes catégories qu\'avant, aucune masquée ni promue', () => {
    const pack = [{ nom: 'Culture générale', subcategories: [] }, { nom: 'Personnages illustres' }, { nom: 'Programmes scolaires' }, { nom: 'CAPES & Agrégation' }];
    for (const p of ['culture', 'scolaire', 'concours']) {
        const entries = ViewProfile.homeEntries(p, pack);
        assert.ok(entries.every((e) => e.kind === 'category'), p);
        assert.deepEqual(entries.map((e) => e.ci), ViewProfile.categoryOrder(p, pack.map((c) => c.nom)), p);
    }
});

test('displayName : aucun profil ne renomme de sous-catégorie (aucune promotion définie)', () => {
    for (const p of ['culture', 'scolaire', 'concours']) {
        assert.equal(ViewProfile.displayName(p, 'Religions, croyances et mythologies'), 'Religions, croyances et mythologies');
        assert.equal(ViewProfile.displayName(p, 'Autre'), 'Autre');
    }
});

test('premier lancement : le choix du profil est proposé une fois, et jamais à un joueur existant', () => {
    // Aucun réglage ni tutoriel enregistré : on propose le choix.
    assert.equal(ViewProfile.needsChoice(null, false), true);
    // Des réglages sans profil (un joueur qui a déjà changé un autre réglage) : on propose aussi.
    assert.equal(ViewProfile.needsChoice({ portraitCollection: 'color' }, false), true);
    // Un profil déjà choisi : rien.
    assert.equal(ViewProfile.needsChoice({ viewProfile: 'concours' }, false), false);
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

test('tutoriel par profil : chaque bulle éclaire un élément que son profil affiche', () => {
    for (const p of ViewProfile.PROFILES) {
        const l = ViewProfile.layout(p);
        for (const step of ViewProfile.tour(p).menu) {
            const m = /^#tab-(\w+)$/.exec(step.target || '');
            if (m) assert.ok(l.tabs.indexOf(m[1]) !== -1, p + ' : ' + step.id + ' vise un onglet absent');
            if (step.target === '#home-challenges') assert.ok(l.todayItems.indexOf('challenges') !== -1, p + ' : ' + step.id);
            if (step.target === '#btn-reviser') assert.ok(l.todayItems.indexOf('revision') !== -1, p + ' : ' + step.id);
            if (step.target === '#btn-path') assert.ok(l.todayItems.indexOf('path') !== -1, p + ' : ' + step.id);
            if (step.target === '#home-today') assert.equal(l.today, true, p + ' : ' + step.id);
        }
    }
});

test('tutoriel « Concours » : la bienvenue, les onglets, puis le profil', () => {
    const ids = ViewProfile.tour('concours').menu.map((s) => s.id);
    assert.deepEqual(ids, ['welcome_concours', 'concours_rows', 'profile_concours']);
});

test('tutoriel « Tout public » : d\'abord « Aujourd\'hui » de haut en bas (défis, réviser, Chemin), puis les onglets', () => {
    const ids = ViewProfile.tour('culture').menu.map((s) => s.id);
    assert.deepEqual(ids, ['welcome', 'daily_or_categories', 'revise', 'path', 'more', 'rewards', 'profile']);
});

test('« scolaire » : le même accueil que « Tout public » (onglets, défis, Chemin, tutoriel) ; seule la tête des catégories change', () => {
    assert.deepEqual(ViewProfile.layout('scolaire'), ViewProfile.layout('culture'));
    const pas = (p) => ViewProfile.tour(p).menu.map((s) => s.id).slice(1);
    assert.deepEqual(pas('scolaire'), pas('culture'));
    assert.deepEqual(ViewProfile.categoryOrder('scolaire', ['Culture générale', 'Personnages illustres', 'Programmes scolaires']), [2, 0, 1]);
});
