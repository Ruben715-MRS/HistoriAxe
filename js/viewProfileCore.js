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
    const PROFILES = ['culture', 'scolaire', 'concours', 'religieux'];
    const DEFAULT_PROFILE = 'culture';

    // Les boutons ronds de l'accueil, par rangée. Les clés sont lues par js/app/categories.js.
    // Tout public et Scolaire : la première rangée, ce qu'on fait chaque jour (les Défis en tête, qui comptent dans les
    // classements) ; la seconde, l'exploration.
    const ALL_ROW_1 = ['daily', 'resume', 'revision', 'arcade'];
    const ALL_ROW_2 = ['discover', 'tools', 'atlas', 'favoris'];
    // Profil « Religieux » : les outils de « Bible et tradition » de l'Atelier (clés = identifiants d'outil de js/app/tools.js),
    // en trois rangées thématiques : lire et étudier, le temps et l'espace, la loi et la pratique. Les vingt outils y sont
    // tous, directement ou dans le volet d'un bouton (trois choix au plus, sur une ligne) ; Siddour et Zmanim, d'usage
    // quotidien, sont à part, dans le bandeau « Aujourd'hui » au-dessus (`today`). « dictionaries » n'est pas un outil : c'est
    // un bouton qui déplie le choix entre les deux dictionnaires, hébreu (`lexicon`) et araméen (`gemara`), comme « Défis ».
    const RELIGIEUX_ROW_1 = ['commandments', 'library', 'dictionaries', 'gematria'];
    const RELIGIEUX_ROW_2 = ['hebrewCalendar', 'biblical', 'genealogy', 'mishkan'];
    const RELIGIEUX_ROW_3 = ['korbanot', 'foodlaws', 'measures', 'religiousGames'];

    // recitsCard : la carte « Récits » de l'accueil (js/app/recits.js), le récit à lire ou à reprendre. Sans elle (profil
    // « Religieux »), les récits restent dans l'Atelier.
    const LAYOUTS = {
        // Accueil complet, tel qu'il était : aucun élément masqué. C'est aussi le profil des joueurs existants.
        culture: {
            row1: ALL_ROW_1,
            row2: ALL_ROW_2,
            row3: [],
            today: false,
            rewardsBar: true,
            pathCard: true,
            recitsCard: true,
            league: true,
            greeting: true,
            moreInProfile: [],
            // Salle de jeux et Atlas sont déjà sur l'accueil : le groupe ne se répète pas dans l'Atelier.
            atelierHidden: ['play']
        },
        // Préparer un concours : quatre boutons, un accueil sans jeu. Défis et Hasard se retrouvent avec le profil
        // « Culture générale » ; la Salle de jeux et l'Atlas sont dans l'Atelier ; le Chemin, les pièces et le reste
        // sont dans « Profil et Trophées ».
        concours: {
            row1: ['favoris', 'revision', 'tools', 'resume'],
            row2: [],
            row3: [],
            today: false,
            rewardsBar: false,
            pathCard: false,
            recitsCard: true,
            league: false,
            greeting: false,
            moreInProfile: ['path', 'shop', 'album', 'friends', 'team', 'league'],
            // Ici, la Salle de jeux et l'Atlas ne sont pas sur l'accueil : ils restent dans l'Atelier.
            atelierHidden: []
        },
        // Étude religieuse : aucun élément de jeu sur l'accueil, le bandeau « Aujourd'hui » (Siddour, Zmanim), puis les
        // outils de « Bible et tradition » en trois rangées de boutons ronds, et les catégories dans un autre ordre (voir CATEGORY_HEAD). Ces outils ne se répètent pas dans
        // l'Atelier, qui reprend à la place « Jeux et exploration ». Ce que l'accueil ne montre plus (Favoris,
        // Réviser, Reprendre, le Chemin, les pièces…) est dans « Profil et Trophées ».
        religieux: {
            row1: RELIGIEUX_ROW_1,
            row2: RELIGIEUX_ROW_2,
            row3: RELIGIEUX_ROW_3,
            today: true,
            rewardsBar: false,
            pathCard: false,
            recitsCard: false,
            league: false,
            greeting: false,
            moreInProfile: ['favoris', 'revision', 'resume', 'path', 'shop', 'album', 'friends', 'team', 'league', 'tools'],
            atelierHidden: ['bible']
        },
        // Programmes scolaires : même accueil que « Culture générale », avec les programmes en tête des catégories.
        scolaire: {
            row1: ALL_ROW_1,
            row2: ALL_ROW_2,
            row3: [],
            today: false,
            rewardsBar: true,
            pathCard: true,
            recitsCard: true,
            league: true,
            greeting: true,
            moreInProfile: [],
            atelierHidden: ['play']
        }
    };

    // Les catégories mises en tête, dans l'ordre. Le reste garde l'ordre du pack.
    const CATEGORY_HEAD = {
        culture: [],
        concours: ['CAPES & Agrégation', 'Programmes scolaires', 'Histoires nationales', 'Culture générale', 'Personnages illustres'],
        scolaire: ['Programmes scolaires'],
        // « @religions » : la sous-catégorie promue (voir PROMOTED).
        religieux: ['@religions', 'Personnages illustres', 'Histoires nationales', 'Culture générale', 'Programmes scolaires', '@custom']
    };

    // Catégories absentes de l'accueil du profil (elles restent accessibles avec les autres profils).
    const CATEGORY_HIDDEN = {
        culture: [],
        scolaire: [],
        concours: [],
        religieux: ['CAPES & Agrégation']
    };

    // Sous-catégories montées au rang de catégorie sur l'accueil, avec le nom qu'elles y portent. `head` : la clé de
    // CATEGORY_HEAD qui fixe leur place.
    const PROMOTED = {
        culture: [],
        scolaire: [],
        concours: [],
        religieux: [{
            head: '@religions',
            category: 'Culture générale',
            sub: 'Religions, croyances et mythologies',
            label: 'Religions et croyances'
        }]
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
            { id: 'daily_or_categories', target: '#btn-daily' },
            { id: 'revise', target: '#btn-reviser' },
            { id: 'more', target: '#quick-actions-2' },
            { id: 'rewards', target: '.rewards-bar' },
            { id: 'path', target: '#btn-path' },
            { id: 'profile', target: '.profile-btn' }
        ],
        scolaire: [
            { id: 'welcome_scolaire', target: null },
            { id: 'daily_or_categories', target: '#btn-daily' },
            { id: 'revise', target: '#btn-reviser' },
            { id: 'more', target: '#quick-actions-2' },
            { id: 'rewards', target: '.rewards-bar' },
            { id: 'path', target: '#btn-path' },
            { id: 'profile', target: '.profile-btn' }
        ],
        concours: [
            { id: 'welcome_concours', target: null },
            { id: 'concours_rows', target: '#quick-actions-1' },
            { id: 'profile_concours', target: '.profile-btn' }
        ],
        religieux: [
            { id: 'welcome_religieux', target: null },
            { id: 'religieux_today', target: '#home-today' },
            { id: 'religieux_textes', target: '#quick-actions-1' },
            { id: 'religieux_cartes', target: '#quick-actions-2' },
            { id: 'religieux_pratique', target: '#quick-actions-3' },
            { id: 'profile_religieux', target: '.profile-btn' }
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

    // Le nom d'une sous-catégorie pour ce profil (« Religions et croyances » au lieu de « Religions, croyances et
    // mythologies » pour le profil religieux) ; le nom reçu sinon.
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
