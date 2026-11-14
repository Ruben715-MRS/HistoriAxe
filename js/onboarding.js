// =========================================================================
// === HISTORIAXE — ONBOARDING GUIDÉ (COACH-MARKS DES 3 PREMIÈRES MINUTES) ===
// =========================================================================
// Séquence de bulles d'aide contextuelles pour un nouvel arrivant : avec une
// dizaine de boutons au menu, des centaines de thèmes et une vingtaine de modes
// de jeu, un premier lancement sans repère peut submerger. Ce module montre
// des bulles très courtes aux points d'entrée existants (showScreen()/endGame()
// dans js/app.js) : un tour du menu principal (bienvenue, Chemin du Temps,
// Défis, Réviser, le reste, profil), puis une bulle à la première visite de la
// carte des mondes, deux à celle de l'écran des modes, une à la fin de la
// première partie. Aucune navigation forcée, aucun blocage : l'utilisateur
// peut « Passer le tutoriel » à tout moment.
//
// Persistance : js/storage.js (onboardingLoad/onboardingSave, clé
// ONBOARDING_KEY), volontairement locale à l'appareil (pas de sync cloud, comme
// les réglages d'affichage).
//
// Aucune dépendance externe : un calque plein écran + une bulle positionnée
// à côté de l'élément ciblé, le "trou" en spotlight étant simplement un
// box-shadow géant sur un élément positionné par-dessus la cible (voir
// css/style.css: .onboarding-*).

var Onboarding = (function () {
    'use strict';

    // Les identifiants d'origine (welcome, daily_or_categories, modes, first_xp) sont gardés tels quels : un
    // joueur au milieu de l'ancien tutoriel ne revoit pas ce qu'il a déjà vu.
    // Le tutoriel dépend du profil d'accueil choisi (voir ViewProfile.tour dans js/viewProfileCore.js) : ses bulles du
    // menu, et les pas qui comptent pour « terminé ». Repli sur « Tout public » si le module de profil est absent.
    function currentTour() {
        var profile = (typeof currentViewProfile === 'function') ? currentViewProfile() : 'culture';
        return ViewProfile.tour(profile);
    }
    // Le bouton de la dernière bulle du menu (« C'est parti » pour la bienvenue, « Compris ! » pour le profil).
    function nextKeyFor(id) {
        if (/^welcome/.test(id)) return { key: 'onboarding.lets_go_btn', fallback: "C'est parti" };
        if (/^profile/.test(id)) return { key: 'onboarding.got_it_label', fallback: 'Compris !' };
        return null;
    }

    // Textes de repli (français), utilisés si le pack de langue n'a pas encore la clé.
    var FALLBACK = {
        welcome: ["👋 Bienvenue dans HistoriAxe !", "Remets des événements dans l'ordre, retrouve des dates, explore des cartes et des portraits… Un tour rapide en quelques bulles, à passer quand tu veux."],
        path: ["🛤️ Le Chemin du Temps", "Le parcours guidé : 21 mondes, de la Préhistoire à nos jours, niveau après niveau. Chaque niveau rapporte jusqu'à 3 étoiles ★ et des pièces 🪙 ; ta série de victoires ⚡︎ (niveaux réussis d'affilée) s'affiche ici dès qu'elle commence. Commence par le Monde 0, qui sert de tutoriel."],
        rewards: ["🛍️ Boutique, album et amis", "La Boutique pour habiller Clio, avec tes pièces 🪙 affichées dessous ; l'Album de cartes à collectionner ; tes Amis, pour se défier ; et l'Équipe, le coffre commun d'une classe."],
        daily: ["🎯 Les Défis", "Le Quiz historique du jour : 10 événements à remettre dans l'ordre, en 2 minutes chrono. C'est le point de départ de ta série quotidienne 🔥. Il y a aussi un Quiz géographique du jour, un Défi hebdomadaire et un Portrait du jour. Tant qu'un défi reste à jouer, le bouton brille : ils comptent dans les classements."],
        revise: ["🧠 Réviser", "Le jeu retient tes erreurs et te les repropose au bon moment (répétition espacée). Le chiffre entre parenthèses, c'est le nombre d'événements à revoir aujourd'hui."],
        more: ["🕹️ Et aussi…", "Découvrir pioche un événement, un personnage ou un pays au hasard ; l'Atelier regroupe convertisseurs, calendriers et cartes ; l'Atlas place tous les événements sur une carte ; Favoris garde ce que tu veux revoir. Jeux, juste au-dessus, ouvre la Salle de jeux."],
        welcome_scolaire: ["👋 Bienvenue, profil Scolaire !", "Les programmes scolaires sont en tête des catégories, et l'accueil reste complet. Remets des événements dans l'ordre, retrouve des dates, explore des cartes… Un tour rapide, à passer quand tu veux."],
        welcome_concours: ["👋 Bienvenue, profil Concours !", "Un accueil sans jeu, qui va droit au but : Favoris, Réviser, l'Atelier et Reprendre. Les catégories de concours sont en tête. Un tour rapide, à passer quand tu veux."],
        concours_rows: ["🎓 Ton accueil", "Favoris garde tes événements à revoir ; Réviser propose les révisions du jour ; l'Atelier regroupe convertisseurs, calendriers, repères et cartes, avec la Salle de jeux et l'Atlas ; Reprendre rouvre ton dernier thème."],
        profile_concours: ["🏆 Ton profil", "Le Chemin, les pièces, les amis et les trophées sont dans Profil et Trophées, en haut. Les réglages ⚙︎ te permettent de changer de profil ou de revoir ce tutoriel."],
        welcome_religieux: ["👋 Bienvenue, profil Religieux !", "L'accueil est tourné vers l'étude et la pratique : le Siddour et les Zmanim en tête, puis tous les outils de « Bible et tradition » en boutons ronds, et les catégories commencent par Religions et croyances. Un tour rapide, à passer quand tu veux."],
        religieux_today: ["🌅 Aujourd'hui", "Le Siddour et les Zmanim, en un appui. Choisis ton lieu dans Zmanim : la carte du Siddour affiche alors la prière de l'heure, et celle des Zmanim le prochain horaire du jour."],
        religieux_textes: ["📜 Lire et étudier", "Textes propose la Synthèse (les textes essentiels résumés), le Tikkoun et le Tanakh. Bibliothèque présente les grandes œuvres juives. Dictionnaires donne l'hébreu et l'araméen. Guématria calcule la valeur numérique d'un mot."],
        religieux_cartes: ["🗺️ Le temps et l'espace", "Calendrier donne les dates hébraïques et les fêtes. Cartes ouvre les cartes bibliques. Généalogie propose le Tanakh, les Sages et la Hassidout. Temple présente le Michkan et le Mikdash."],
        religieux_pratique: ["⚖️ La loi et la pratique", "Sainteté regroupe les sacrifices, la tsaraat et les unions interdites. Cacherout explique le pur et l'impur, animaux et aliments. Mesures donne les poids et mesures de la Bible. Réviser lance les jeux religieux et la roue des fêtes."],
        profile_religieux: ["🏆 Ton profil", "Le Chemin, les pièces, les amis, l'Atelier et Favoris sont dans Profil et Trophées, en haut. Les réglages ⚙︎ te permettent de changer de profil ou de revoir ce tutoriel."],
        profile: ["🏆 Ton profil", "En haut : tes trophées et ton grade 🏆, la ligue de la semaine 🥇 et les réglages ⚙︎ (c'est là que tu peux revoir ce tutoriel). Cherche un thème dans la barre de recherche, ou ouvre une catégorie plus bas."],
        path_screen: ["🗺️ La carte des mondes", "Touche un monde pour ouvrir ses niveaux. Un niveau enchaîne plusieurs épreuves ; réussis-le pour débloquer le suivant. Le Monde 0 explique comment les historiens découpent le temps : tu peux le passer si tu le connais déjà."],
        modes_play: ["▶︎ Jouer", "Un seul tap pour lancer ta partie favorite (Classique au départ). Tu peux changer ce mode dans les Réglages."],
        modes: ["🧭 Tous les modes", "En dessous : la frise (Entraînement, Classique…), des défis express (Quiz, Blitz, Curseur…) et des modes pour explorer. Pour débuter, essaie Découverte : la frise sans aucune pression, sans vie en jeu."],
        first_xp: ["🔥 Bravo, tu as gagné de l'XP !", "Reviens chaque jour jouer le Quiz historique du jour pour garder ta série : plus elle dure longtemps, plus l'XP que tu gagnes est multiplié (visible en haut du menu). Un seul jour manqué, et tout repart à zéro."]
    };
    // Le Défi du jour garde ses clés historiques `onboarding.daily_*`.
    var KEY_PREFIX = { daily_or_categories: 'daily' };
    var overlayEl = null;

    function state() {
        return (typeof onboardingLoad === 'function') ? onboardingLoad() : { completed: true, shownSteps: [] };
    }

    function isDone() {
        return !!state().completed;
    }

    function hasShown(step) {
        return (state().shownSteps || []).indexOf(step) !== -1;
    }

    function markShown(step) {
        if (typeof onboardingSave !== 'function') return;
        var s = state();
        s.shownSteps = s.shownSteps || [];
        if (s.shownSteps.indexOf(step) === -1) s.shownSteps.push(step);
        var steps = currentTour().steps;
        if (steps.every(function (id) { return s.shownSteps.indexOf(id) !== -1; })) s.completed = true;
        onboardingSave(s);
    }

    function skipAll() {
        if (typeof onboardingSave === 'function') {
            onboardingSave({ completed: true, shownSteps: currentTour().steps.slice(), skippedAt: Date.now() });
        }
        teardown();
    }

    // Relance la séquence depuis le début (bouton « Revoir le tutoriel »,
    // js/app.js: restartOnboarding, appelé depuis modal-settings).
    function restart() {
        if (typeof onboardingSave !== 'function') return;
        onboardingSave({ completed: false, shownSteps: [] });
    }

    function teardown() {
        if (overlayEl && overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl);
        overlayEl = null;
    }

    function escapeHtmlOb(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function showCoachMark(step, opts) {
        if (isDone() || hasShown(step)) return false;
        var target = opts.targetSelector ? document.querySelector(opts.targetSelector) : null;
        // Cible attendue mais absente du DOM (écran pas encore rendu, etc.) :
        // on retente une fois au lieu d'afficher une bulle sans spotlight.
        if (opts.targetSelector && !target && !opts._retried) {
            setTimeout(function () { showCoachMark(step, Object.assign({}, opts, { _retried: true })); }, 250);
            return false;
        }

        // Une cible sous le pli (petit écran) est amenée à l'écran avant d'être mesurée.
        if (target && target.scrollIntoView) {
            try { target.scrollIntoView({ block: 'center' }); } catch (e) { /* ancien navigateur */ }
        }

        teardown();
        overlayEl = document.createElement('div');
        overlayEl.className = 'onboarding-overlay';

        var rect = target ? target.getBoundingClientRect() : null;
        var spotlightHtml = '';
        var bubbleStyle = '';
        if (rect && rect.width > 0) {
            var pad = 8;
            spotlightHtml = '<div class="onboarding-spotlight" style="' +
                'top:' + Math.max(0, rect.top - pad) + 'px;' +
                'left:' + Math.max(0, rect.left - pad) + 'px;' +
                'width:' + (rect.width + pad * 2) + 'px;' +
                'height:' + (rect.height + pad * 2) + 'px;"></div>';
            var top = rect.bottom + 16;
            if (top + 200 > window.innerHeight) top = Math.max(16, rect.top - 200);
            bubbleStyle = 'top:' + top + 'px;';
        }

        overlayEl.innerHTML =
            spotlightHtml +
            '<div class="onboarding-bubble" style="' + bubbleStyle + '">' +
                '<div class="onboarding-bubble-title">' + escapeHtmlOb(opts.title || '') + '</div>' +
                '<div class="onboarding-bubble-text">' + escapeHtmlOb(opts.text || '') + '</div>' +
                '<div class="onboarding-bubble-actions">' +
                    '<button type="button" class="onboarding-skip">' + escapeHtmlOb(opts.skipLabel || (typeof t === 'function' ? t('onboarding.skip_label') : 'Passer le tutoriel')) + '</button>' +
                    '<button type="button" class="onboarding-next">' + escapeHtmlOb(opts.nextLabel || (typeof t === 'function' ? t('onboarding.next_label') : 'Suivant')) + '</button>' +
                '</div>' +
            '</div>';

        document.body.appendChild(overlayEl);
        overlayEl.querySelector('.onboarding-skip').onclick = skipAll;
        overlayEl.querySelector('.onboarding-next').onclick = function () {
            markShown(step);
            teardown();
            if (typeof opts.onNext === 'function') opts.onNext();
        };
        return true;
    }

    // --- Points d'entrée, appelés depuis js/app.js ---

    // Repli sur le texte français figé si i18n.js n'est pas encore chargé (ne
    // devrait pas arriver, l'ordre des <script> le charge avant celui-ci, mais
    // ce module est appelé depuis plusieurs points d'entrée de js/app.js).
    function ob(key, fallback) {
        if (typeof t !== 'function') return fallback;
        var val = t(key);
        return (val && val !== key) ? val : fallback;
    }

    function stepTexts(id) {
        var prefix = KEY_PREFIX[id] || id;
        var fb = FALLBACK[prefix];
        return { title: ob('onboarding.' + prefix + '_title', fb[0]), text: ob('onboarding.' + prefix + '_text', fb[1]) };
    }

    // Le prochain pas du tour du menu qui n'a pas encore été vu et dont la cible est à l'écran.
    function nextMenuStep() {
        var menu = currentTour().menu;
        for (var i = 0; i < menu.length; i++) {
            var step = menu[i];
            if (hasShown(step.id)) continue;
            if (step.target && !document.querySelector(step.target)) continue;
            return step;
        }
        return null;
    }

    function showMenuStep() {
        var screen = document.getElementById('screen-categories');
        if (isDone() || !screen || screen.classList.contains('hidden')) return;
        var step = nextMenuStep();
        if (!step) return;
        var texts = stepTexts(step.id);
        showCoachMark(step.id, {
            targetSelector: step.target || undefined,
            title: texts.title,
            text: texts.text,
            nextLabel: nextKeyFor(step.id) ? ob(nextKeyFor(step.id).key, nextKeyFor(step.id).fallback) : undefined,
            onNext: function () { setTimeout(showMenuStep, 250); }
        });
    }

    // Le menu principal est le premier écran de l'app (l'accueil n'est qu'un écran de chargement) :
    // le tour s'y déroule bulle après bulle, et reprend là où il s'était arrêté si on le quitte.
    function onCategoriesScreen() {
        // Le choix du profil (premier lancement, js/app/first-profile.js) passe avant le tutoriel : il le relance ensuite.
        if (isDone() || document.getElementById('first-profile-chooser')) return;
        setTimeout(showMenuStep, 300);
    }

    // Première visite de la carte des mondes.
    function onPathScreen() {
        if (isDone() || hasShown('path_screen')) return;
        setTimeout(function () {
            var texts = stepTexts('path_screen');
            showCoachMark('path_screen', { title: texts.title, text: texts.text });
        }, 400);
    }

    function showModesGroupsMark() {
        var texts = stepTexts('modes');
        showCoachMark('modes', {
            targetSelector: '#mode-card-discovery',
            title: texts.title,
            text: texts.text,
            nextLabel: ob('onboarding.got_it_label', 'Compris !')
        });
    }

    // Écran des modes : d'abord le bouton « Jouer », puis le reste des modes.
    function onModesScreen() {
        if (isDone()) return;
        setTimeout(function () {
            if (!hasShown('modes_play')) {
                var texts = stepTexts('modes_play');
                showCoachMark('modes_play', {
                    targetSelector: '#btn-modes-play',
                    title: texts.title,
                    text: texts.text,
                    onNext: function () { setTimeout(showModesGroupsMark, 250); }
                });
            } else if (!hasShown('modes')) {
                showModesGroupsMark();
            }
        }, 300);
    }

    function onFirstGameEnd() {
        if (isDone() || hasShown('first_xp')) return;
        setTimeout(function () {
            var hasXpChip = !!document.getElementById('end-xp-display') && !document.getElementById('end-xp-display').classList.contains('hidden');
            var texts = stepTexts('first_xp');
            showCoachMark('first_xp', {
                targetSelector: hasXpChip ? '#end-xp-display' : undefined,
                title: texts.title,
                text: texts.text,
                nextLabel: ob('onboarding.got_it_label', 'Compris !')
            });
        }, 500);
    }

    return {
        onCategoriesScreen: onCategoriesScreen,
        onPathScreen: onPathScreen,
        onModesScreen: onModesScreen,
        onFirstGameEnd: onFirstGameEnd,
        restart: restart,
        isDone: isDone
    };
})();
