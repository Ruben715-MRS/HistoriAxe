// =========================================================================
// === HISTORIAXE — PROFIL D'ACCUEIL : DISPOSITION PAR PROFIL (PUR) ===
// =========================================================================
// Le profil ne change que l'AFFICHAGE de l'accueil : quels boutons sont en tête, quels éléments de jeu sont
// masqués, et l'ordre des catégories. Rien ici ne touche au score, à la synchronisation ni aux records ; toutes les
// fonctions restent accessibles avec chaque profil (les éléments masqués se retrouvent dans l'Atelier ou dans
// « Profil et Trophées »). Ce module n'a aucune dépendance au DOM : il est testé hors navigateur
// (tests/viewProfileCore.test.js).

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.ViewProfile = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Dans l'ordre d'affichage des réglages (grille de deux colonnes : haut gauche, haut droit, bas gauche, bas droit).
    // Les clés ne changent pas quand un libellé change : « culture » s'affiche « Tout public », et c'est le profil des
    // joueurs existants.
    const PROFILES = ['culture', 'scolaire', 'concours'];
    const DEFAULT_PROFILE = 'culture';

    // L'app se range en cinq lieux, les onglets de la barre de navigation (js/app/tabs.js) : Aujourd'hui, les deux
    // disciplines à égalité — Histoire (clé « explore », l'ancien Explorer, avec la Salle de jeux et les outils d'histoire)
    // et Géographie (l'écran des territoires, js/app/geo-hub.js) —, puis un onglet propre au profil (le Chemin du Temps, ou
    // « Réviser » quand on prépare un concours), et Moi. L'ancien onglet « Atelier » est réparti entre Histoire et Géographie.
    const TABS = ['today', 'explore', 'geo', 'path', 'me'];
    const TABS_CONCOURS = ['today', 'explore', 'geo', 'revision', 'me'];

    // Ce que montre l'onglet « Aujourd'hui », de haut en bas (js/app/categories.js) : `resume` (le dernier thème
    // ouvert), `challenges` (les défis du jour, qui comptent dans les classements), `revision` (les événements dus),
    // `path` (le prochain niveau du Chemin), `recits` (le récit à lire ou à reprendre).
    const TODAY_ALL = ['resume', 'challenges', 'revision', 'path', 'recits'];
    // Les raccourcis de l'onglet « Explorer », sous la recherche : l'Atlas, la Grande Frise, les favoris, les récits, le tirage au hasard.
    const EXPLORE_ALL = ['favoris', 'discover', 'atlas', 'frise', 'recits'];

    const LAYOUTS = {
        // Tout public : tout est là. C'est aussi le profil des joueurs existants.
        culture: {
            tabs: TABS,
            todayItems: TODAY_ALL,
            exploreItems: EXPLORE_ALL,
            today: false,
            league: true,
            greeting: true,
            moreInProfile: []
        },
        // Préparer un concours : un « Aujourd'hui » sans jeu (ni défis ni Chemin), et « Réviser » en onglet à la place
        // du Chemin. Défis et Hasard se retrouvent avec le profil « Tout public » ; la Salle de jeux, l'Atlas et la Grande Frise sont
        // dans l'Atelier ; le Chemin, les pièces et le reste sont dans « Profil et trophées » (onglet Moi).
        concours: {
            tabs: TABS_CONCOURS,
            todayItems: ['resume', 'revision', 'recits'],
            exploreItems: ['favoris', 'recits'],
            today: false,
            league: false,
            greeting: false,
            moreInProfile: ['path', 'shop', 'album', 'friends', 'team', 'league']
        },
        // Programmes scolaires : mêmes onglets que « Tout public », avec les programmes en tête des catégories.
        scolaire: {
            tabs: TABS,
            todayItems: TODAY_ALL,
            exploreItems: EXPLORE_ALL,
            today: false,
            league: true,
            greeting: true,
            moreInProfile: []
        }
    };

    // Les catégories mises en tête, dans l'ordre. Le reste garde l'ordre du pack.
    const CATEGORY_HEAD = {
        culture: [],
        concours: ['CAPES & Agrégation', 'Programmes scolaires', 'Histoires nationales', 'Culture générale', 'Personnages illustres'],
        scolaire: ['Programmes scolaires']
    };

    // Catégories absentes de l'accueil du profil (elles restent accessibles avec les autres profils).
    const CATEGORY_HIDDEN = {
        culture: [],
        scolaire: [],
        concours: []
    };

    // Sous-catégories montées au rang de catégorie sur l'accueil, avec le nom qu'elles y portent. `head` : la clé de
    // CATEGORY_HEAD qui fixe leur place.
    const PROMOTED = {
        culture: [],
        scolaire: [],
        concours: []
    };

    // Premier lancement : le choix du profil est proposé une seule fois, avant le tutoriel. `stored` : les réglages
    // enregistrés (ou null) ; `hasOnboarding` : vrai dès qu'un tutoriel a déjà été enregistré sur cet appareil (un joueur
    // existant n'est donc jamais interrompu, même s'il n'a jamais choisi de profil).
    function needsChoice(stored, hasOnboarding) {
        if (hasOnboarding) return false;
        return !(stored && PROFILES.indexOf(stored.viewProfile) !== -1);
    }

    // Le tutoriel du menu, par profil. Chaque pas est une bulle : `target` est le sélecteur qu'elle éclaire (null : bulle
    // centrée). Un pas dont la cible est absente de l'accueil est sauté. `TOUR_TAIL` : les pas des écrans qui suivent
    // (Chemin, modes, premier gain d'XP), communs à tous les profils. Le tutoriel est terminé quand tous ses pas ont été vus.
    const TOUR_TAIL = ['path_screen', 'modes_play', 'modes', 'first_xp'];
    const TOURS = {
        culture: [
            { id: 'welcome', target: null },
            { id: 'daily_or_categories', target: '#home-challenges' },
            { id: 'revise', target: '#btn-reviser' },
            { id: 'path', target: '#btn-path' },
            { id: 'more', target: '#tab-explore' },
            { id: 'rewards', target: '#tab-path' },
            { id: 'profile', target: '#tab-me' }
        ],
        scolaire: [
            { id: 'welcome_scolaire', target: null },
            { id: 'daily_or_categories', target: '#home-challenges' },
            { id: 'revise', target: '#btn-reviser' },
            { id: 'path', target: '#btn-path' },
            { id: 'more', target: '#tab-explore' },
            { id: 'rewards', target: '#tab-path' },
            { id: 'profile', target: '#tab-me' }
        ],
        concours: [
            { id: 'welcome_concours', target: null },
            { id: 'concours_rows', target: '#tab-explore' },
            { id: 'profile_concours', target: '#tab-me' }
        ]
    };

    // Le tutoriel d'un profil : `menu` (les bulles du menu, dans l'ordre) et `steps` (les pas qui comptent pour « terminé »).
    function tour(profile) {
        const menu = TOURS[normalize(profile)];
        return { menu: menu, steps: menu.map((s) => s.id).concat(TOUR_TAIL) };
    }

    function normalize(value) {
        return PROFILES.indexOf(value) !== -1 ? value : DEFAULT_PROFILE;
    }

    function layout(profile) {
        return LAYOUTS[normalize(profile)];
    }

    // Les indices de `names` dans l'ordre d'affichage. Stable : deux catégories hors tête gardent leur ordre.
    function categoryOrder(profile, names) {
        const head = CATEGORY_HEAD[normalize(profile)];
        const rank = (name) => {
            const i = head.indexOf(name);
            return i === -1 ? head.length : i;
        };
        return names.map((_, i) => i).sort((a, b) => (rank(names[a]) - rank(names[b])) || (a - b));
    }

    // Le nom d'une sous-catégorie pour ce profil, si une promotion lui en donne un autre ; le nom reçu sinon.
    function displayName(profile, name) {
        const hit = PROMOTED[normalize(profile)].find((p) => p.sub === name);
        return hit ? hit.label : name;
    }

    // Ce que l'accueil affiche, dans l'ordre : des catégories entières ({ kind: 'category', ci }) et des sous-
    // catégories promues ({ kind: 'sub', ci, path, label }). `categories` : le pack ({ nom, isCustomCategory,
    // subcategories }). Les catégories masquées du profil n'y sont pas ; une promotion dont la catégorie ou la
    // sous-catégorie est introuvable est ignorée. Stable : deux entrées hors tête gardent leur ordre.
    function homeEntries(profile, categories) {
        const p = normalize(profile);
        const head = CATEGORY_HEAD[p];
        const hidden = CATEGORY_HIDDEN[p];
        const entries = [];
        categories.forEach((c, ci) => {
            if (!c || hidden.indexOf(c.nom) !== -1) return;
            entries.push({ kind: 'category', ci, key: c.isCustomCategory ? '@custom' : c.nom });
        });
        PROMOTED[p].forEach((pr) => {
            const ci = categories.findIndex((c) => c && c.nom === pr.category);
            if (ci === -1) return;
            const si = (categories[ci].subcategories || []).findIndex((s) => s.nom === pr.sub);
            if (si === -1) return;
            entries.push({ kind: 'sub', ci, path: [si], label: pr.label, key: pr.head });
        });
        const rank = (e) => {
            const i = head.indexOf(e.key);
            return i === -1 ? head.length : i;
        };
        return entries
            .map((e, i) => ({ e, i }))
            .sort((a, b) => (rank(a.e) - rank(b.e)) || (a.i - b.i))
            .map((x) => {
                const out = { kind: x.e.kind, ci: x.e.ci };
                if (x.e.kind === 'sub') { out.path = x.e.path; out.label = x.e.label; }
                return out;
            });
    }

    return { PROFILES, DEFAULT_PROFILE, normalize, layout, categoryOrder, displayName, homeEntries, needsChoice, tour };
});
