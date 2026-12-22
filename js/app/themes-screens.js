// Extrait de l'ancien js/app.js — Recherche, liste des thèmes, révision, écran des modes.
// Découpage mécanique : les fichiers se chargent dans l'ordre d'index.html, qui est celui du fichier d'origine
// (tout reste global ; une fonction ou un `let` d'un fichier est visible des suivants).
// === RECHERCHE DE THÈMES (barre en tête de l'écran des catégories) ===
// Aplatit tout l'arbre bdd en une liste de thèmes, chacun avec ses indices
// exacts (ci/si/ti, au format attendu par openThemeAt) et le chemin de noms
// de catégories/sous-catégories qui mène jusqu'à lui, pour affichage et pour
// élargir la recherche au-delà du seul nom du thème.
function getAllThemesWithPath() {
    const all = [];
    bdd.forEach((cat, ci) => {
        (function walk(node, path, pathNames) {
            if (node.subcategories) {
                node.subcategories.forEach((sub, idx) => walk(sub, [...path, idx], [...pathNames, sub.nom]));
            } else {
                node.themes.forEach((theme, ti) => {
                    all.push({ theme, ci, si: path.length ? path : null, ti, pathNames });
                });
            }
        })(cat, [], [cat.nom]);
    });
    return all;
}

// Normalise pour une comparaison insensible aux accents et à la casse
// (« général » doit matcher « general », dès la première lettre tapée).
function normalizeSearchText(str) {
    return (str || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ł/g, 'l').trim();
}

function onThemeSearchInput(rawValue) {
    const clearBtn = document.getElementById('theme-search-clear');
    const resultsBox = document.getElementById('theme-search-results');
    if (clearBtn) clearBtn.classList.toggle('hidden', !rawValue);

    const query = normalizeSearchText(rawValue);
    if (!query) {
        resultsBox.classList.add('hidden');
        resultsBox.innerHTML = '';
        return;
    }

    // `motsCles` : des mots que le nom du thème ne contient pas mais que l'on
    // tape pour le trouver — les pays d'un panthéon de région (« mexique » doit
    // mener à « Grandes figures d'Amérique hispanique »).
    // Une époque choisie dans la frise d'Explorer (js/app/categories.js) filtre aussi la recherche.
    const era = typeof exploreEra !== 'undefined' && typeof EraFilter !== 'undefined' && EraFilter.isEra(exploreEra) ? exploreEra : null;
    const matches = getAllThemesWithPath().filter(item => (!era || EraFilter.themeEras(item.theme).indexOf(era) !== -1) && (
        normalizeSearchText(item.theme.nom).includes(query) ||
        normalizeSearchText(item.pathNames.join(' ')).includes(query) ||
        (item.theme.motsCles || []).some(mot => normalizeSearchText(mot).includes(query))
    ));
    renderThemeSearchResults(matches);
}

function renderThemeSearchResults(matches) {
    const resultsBox = document.getElementById('theme-search-results');
    resultsBox.innerHTML = '';
    resultsBox.classList.remove('hidden');

    if (matches.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'search-empty';
        empty.innerText = t('categories.search_empty');
        resultsBox.appendChild(empty);
        return;
    }

    // Limite d'affichage pour garder la liste lisible, même sur une recherche
    // très large (ex. une seule lettre fréquente).
    matches.slice(0, 40).forEach(({ theme, ci, si, ti, pathNames }) => {
        const item = document.createElement('div');
        item.className = 'search-result-item';
        item.innerHTML = `
                    <span class="search-result-title">${escapeHtml(theme.nom)}</span>
                    <span class="search-result-path">${escapeHtml(pathNames.join(' › '))}</span>
                `;
        item.onclick = () => {
            clearThemeSearch();
            openThemeAt(ci, si, ti);
        };
        A11y.activatable(item);
        resultsBox.appendChild(item);
    });
}

function clearThemeSearch() {
    const input = document.getElementById('theme-search-input');
    const clearBtn = document.getElementById('theme-search-clear');
    const resultsBox = document.getElementById('theme-search-results');
    if (input) input.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    if (resultsBox) { resultsBox.classList.add('hidden'); resultsBox.innerHTML = ''; }
}

// Ouvre le thème indiqué par ses indices exacts dans bdd (utilisé aussi bien
// depuis la liste de thèmes normale que depuis les favoris ou la fiche de
// découverte, qui ont besoin de retrouver un thème hors de son contexte courant).
function openThemeAt(ci, si, ti) {
    classeReturnPending = false;
    selectedCategoryIndex = ci;
    selectedSubcategoryIndex = si;
    selectedThemeIndex = ti;
    selectedYearTheme = null;
    startTheme(getCurrentThemeList()[ti]);
}

// Lance un thème, réel ou « Année entière » : mêmes réglages et même écran d'entrée dans les deux cas.
function startTheme(theme) {
    revisionMode = false;
    essentialFilterActive = false;
    axisFilterActive = false;
    isSelectionActive = false;
    lastThemeSave(theme.id);
    currentThemeAxes = [...new Set(theme.events.map(e => e.axe).filter(Boolean))];
    if (theme.axeOrder) {
        currentThemeAxes = theme.axeOrder.filter(a => currentThemeAxes.includes(a));
    }
    const hasAxes = theme.events.some(e => e.axe);
    showScreen(hasAxes ? 'screen-axes' : 'screen-modes', 'forward');
}

// --- ANNÉE ENTIÈRE (lycée) ---
// Une classe du lycée (« Classe de Seconde », etc.) est un nœud dont le parent est « Programmes du lycée ».
// Le collège n'est pas concerné : ses classes sont déjà un thème par année, découpé en axes.
const LYCEE_PROGRAMS_NAME = 'Programmes du lycée';

function isLyceeClass(node) {
    const isChildOfLycee = n => !!n.subcategories && (
        (n.nom === LYCEE_PROGRAMS_NAME && n.subcategories.includes(node)) ||
        n.subcategories.some(isChildOfLycee)
    );
    return bdd.some(isChildOfLycee);
}

// Un thème qui réunit tous les thèmes de la classe. Un événement présent dans deux thèmes n'est compté qu'une fois.
function buildYearTheme(node) {
    const themes = geoThemesOf(node);
    const seen = new Set();
    const events = [];
    themes.forEach(theme => theme.events.forEach(event => {
        if (seen.has(event.id)) return;
        seen.add(event.id);
        events.push(event);
    }));
    const axeOrder = [...new Set(themes.flatMap(theme => [...(theme.axeOrder || []), ...theme.events.map(e => e.axe)]))].filter(Boolean);
    return { id: 'annee-' + node.nom, nom: node.nom, events, axeOrder };
}

function openYearTheme(node) {
    selectedYearTheme = buildYearTheme(node);
    startTheme(selectedYearTheme);
}

// Carte « Année entière », placée à droite de Chrono-Géo dans la rangée des modes (voir buildGeoModeRow).
function buildYearCard(node) {
    const card = document.createElement('div');
    card.className = 'special-card geo-mode-card year-mode-card';
    card.style.background = 'linear-gradient(135deg, #7D4A0B, #A65F0E)';
    const label = escapeHtml(node.nom);
    card.innerHTML = `
        <div class="special-card-title">${t('yearTheme.mode_title')}</div>
        <div class="special-card-subtitle">${t('yearTheme.mode_subtitle', { label })}</div>
    `;
    card.onclick = () => openYearTheme(node);
    A11y.activatable(card);
    return card;
}

function backFromModes() {
    isSelectionActive = false;
    showScreen(screenAfterGame(), 'back');
}

// INIT THÈMES (Sous-dossiers / quiz)
function initThemes() {
    const container = document.getElementById('themes-container');
    container.innerHTML = '';

    if (favoritesMode) {
        renderFavoritesThemes(container);
        return;
    }

    const category = bdd[selectedCategoryIndex];
    const themeList = getCurrentThemeList();
    const node = category.subcategories ? resolveSubcategory(category, selectedSubcategoryIndex) : category;
    document.getElementById('theme-screen-title').innerText = node.nom;

    // Note explicative éventuelle rattachée à ce nœud précis (ex. renvoi vers
    // une autre catégorie pour un pan d'histoire déjà traité ailleurs) — même
    // mécanisme visuel que la note de catégorie affichée sur l'écran des
    // sous-catégories (voir initSubcategories), mais au niveau du thème.
    const themeNoteBox = document.getElementById('theme-screen-note');
    if (node.note) {
        document.getElementById('theme-screen-note-text').innerText = node.note;
        collapseImportantNote(themeNoteBox);
        themeNoteBox.classList.remove('hidden');
    } else {
        themeNoteBox.classList.add('hidden');
    }

    if (category.isCustomCategory) {
        const addCard = document.createElement('div');
        addCard.className = 'special-card';
        addCard.style.background = 'linear-gradient(135deg, #1E8449, #2ECC71)';
        addCard.style.gridColumn = '1 / -1';
        addCard.style.maxWidth = '450px';
        addCard.style.margin = '0 auto 10px auto';
        addCard.style.width = '100%';
        addCard.innerHTML = `
                    <div class="special-card-title">${t('custom.new_theme_btn')}</div>
                    <div class="special-card-subtitle">${t('custom.new_theme_subtitle')}</div>
                `;
        addCard.onclick = openAddThemeModal;
        A11y.activatable(addCard);
        container.appendChild(addCard);

        // Proposer le nom d'un thème à la communauté (js/app/suggestions.js) : même mécanique que pour les récits.
        const proposeCard = document.createElement('div');
        proposeCard.className = 'special-card';
        proposeCard.style.background = 'linear-gradient(135deg, #1B4F9C, #3B82F6)';
        proposeCard.style.gridColumn = '1 / -1';
        proposeCard.style.maxWidth = '450px';
        proposeCard.style.margin = '0 auto 10px auto';
        proposeCard.style.width = '100%';
        proposeCard.innerHTML = `
                    <div class="special-card-title">${t('suggestions.propose_theme_btn')}</div>
                    <div class="special-card-subtitle">${t('suggestions.propose_theme_sub')}</div>
                `;
        proposeCard.onclick = () => openSuggestions('theme', 'screen-themes');
        A11y.activatable(proposeCard);
        container.appendChild(proposeCard);

        if (themeList.length === 0) {
            const emptyMsg = document.createElement('div');
            emptyMsg.className = 'empty-msg';
            emptyMsg.innerText = t('custom.empty_custom_themes');
            emptyMsg.style.gridColumn = '1 / -1';
            container.appendChild(emptyMsg);
            return;
        }
    }

    // Une classe de lycée qui a des leçons les propose en tête (js/app/lecons.js).
    const lyceeClasse = category.isCustomCategory ? null : lyceeClasseOf(node);
    if (lyceeClasse) container.appendChild(buildClasseLauncher(lyceeClasse));

    // Mode Carte (voir js/geoMap.js), même logique qu'à l'écran des
    // sous-catégories : disponible dès que ce nœud — ici le dernier niveau
    // avant la liste de thèmes — contient assez d'événements géolocalisables.
    // Les rapports du jury (js/app/rapports.js) rejoignent cette rangée, sur la catégorie « CAPES & Agrégation » elle-même.
    const rapports = category.nom === RAPPORTS_CATEGORY && node === category ? buildRapportsLauncher() : null;
    // « Année entière » rejoint la rangée Mode Carte / Chrono-Géo, à droite, pour les classes du lycée seulement.
    const geoEligible = !category.isCustomCategory && typeof isGeoEligible === 'function' && isGeoEligible(node);
    const yearCard = geoEligible && isLyceeClass(node) ? buildYearCard(node) : null;
    if (geoEligible) {
        container.appendChild(buildGeoModeRow(node, node.nom, [rapports, yearCard].filter(Boolean)));
    } else if (rapports) {
        container.appendChild(rapports);
    }

    if (themeList.length === 0 && !category.isCustomCategory) {
        // Sous-catégorie déjà créée (ex. futur pays d'un programme scolaire)
        // mais dont les thèmes n'ont pas encore été intégrés.
        const emptyMsg = document.createElement('div');
        emptyMsg.className = 'empty-msg';
        emptyMsg.innerText = t('themes.empty_themes');
        emptyMsg.style.gridColumn = '1 / -1';
        container.appendChild(emptyMsg);
    }

    themeList.forEach((theme, index) => {
        // « Mes thèmes personnalisés » : la carte ouvre l'atelier du thème, son bouton « Jouer » lance la partie.
        const opts = category.isCustomCategory ? { onPlay: () => openThemeAt(selectedCategoryIndex, selectedSubcategoryIndex, index) } : {};
        const open = category.isCustomCategory
            ? () => openCustomWorkshopAt(index)
            : () => openThemeAt(selectedCategoryIndex, selectedSubcategoryIndex, index);
        // Une classe qui a des leçons ouvre d'abord son écran : Histoire, Géographie, EMC (js/app/lecons.js).
        const classe = LeconsCore.CLASSES[theme.id];
        const openCard = classe ? () => openClasse(classe, 'screen-themes', open) : open;
        const card = createThemeCard(theme, openCard, opts);
        container.appendChild(card);
    });
    applyStagger(container);
}

// Liste des thèmes marqués en favoris, retrouvés à travers tout l'arbre bdd
// (catégories plates ou à sous-catégories), avec leur chemin d'accès exact.
function renderFavoritesThemes(container) {
    container.innerHTML = '';
    document.getElementById('theme-screen-title').innerText = t('themes.favorites_title');

    const favIds = favoritesLoad();
    const matches = [];
    bdd.forEach((cat, ci) => {
        (function walk(node, path) {
            if (node.subcategories) {
                node.subcategories.forEach((sub, idx) => walk(sub, [...path, idx]));
            } else {
                node.themes.forEach((theme, ti) => {
                    if (favIds.includes(theme.id)) matches.push({ theme, ci, si: path.length ? path : null, ti });
                });
            }
        })(cat, []);
    });

    if (matches.length === 0) {
        const msg = document.createElement('div');
        msg.className = 'empty-msg';
        msg.innerText = t('themes.favorites_empty');
        container.appendChild(msg);
        return;
    }

    matches.forEach(({ theme, ci, si, ti }) => {
        const card = createThemeCard(theme, () => {
            openThemeAt(ci, si, ti);
        }, { onFavoriteToggle: () => A11y.keepFocus(container, () => renderFavoritesThemes(container)) });
        container.appendChild(card);
    });
    applyStagger(container);
}

// Bascule entre les deux onglets de l'écran « Réviser » : Points faibles (par
// défaut) et Progression, en affichant/masquant leurs conteneurs respectifs.
function switchRevisionHubTab(tab) {
    document.querySelectorAll('#revision-hub-tabs button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.value === tab);
    });
    document.getElementById('revision-hub-due-container').classList.toggle('hidden', tab !== 'due');
    document.getElementById('revision-hub-weak-container').classList.toggle('hidden', tab !== 'weak');
    document.getElementById('revision-hub-progress-container').classList.toggle('hidden', tab !== 'progress');
    if (tab === 'progress') initProgress();
}

// Écran de choix affiché après avoir sélectionné « Réviser mes points faibles » :
// soit une session mélangée de taille choisie, soit la reprise d'un thème entier.
// Comporte aussi l'onglet Progression (radar + barres de maîtrise par thème).
// Onglet « À réviser » : ce qui est dû aujourd'hui, et à défaut ce qui arrive demain.
function renderDueTab() {
    const summary = getDueSummary();
    const subtitle = document.getElementById('revision-due-subtitle');
    const empty = document.getElementById('revision-due-empty');
    const content = document.getElementById('revision-due-content');
    if (summary.due === 0) {
        subtitle.innerText = '';
        empty.innerText = summary.tomorrow > 0
            ? t('revision.due_empty_tomorrow', { count: summary.tomorrow })
            : t('revision.due_empty');
        empty.classList.remove('hidden');
        content.classList.add('hidden');
        return;
    }
    empty.classList.add('hidden');
    content.classList.remove('hidden');
    subtitle.innerText = summary.overdue > 0
        ? t('revision.due_subtitle_overdue', { count: summary.due, overdue: summary.overdue })
        : t('revision.due_subtitle', { count: summary.due });
}

function initRevisionHub() {
    document.querySelectorAll('#revision-hub-tabs button').forEach(btn => {
        btn.onclick = () => switchRevisionHubTab(btn.dataset.value);
    });
    switchRevisionHubTab('due');
    renderDueTab();

    const weak = getWeakEvents();
    const weakThemes = getWeakThemes();

    document.getElementById('reset-srs-btn-hub').onclick = resetRevisionTracking;

    const subtitle = document.getElementById('revision-hub-subtitle');
    const emptyState = document.getElementById('revision-hub-empty');
    const content = document.getElementById('revision-hub-content');

    if (weak.length === 0) {
        subtitle.innerText = '';
        emptyState.classList.remove('hidden');
        content.classList.add('hidden');
        return;
    }
    emptyState.classList.add('hidden');
    content.classList.remove('hidden');
    subtitle.innerText = t('revision.weak_count_subtitle', { count: weak.length, themeCount: weakThemes.length });

    const themesContainer = document.getElementById('revision-themes-container');
    themesContainer.innerHTML = '';
    weakThemes.forEach(({ theme, ci, si, ti, count }) => {
        const card = createThemeCard(theme, () => {
            openThemeAt(ci, si, ti);
        }, { badge: count });
        themesContainer.appendChild(card);
    });
    applyStagger(themesContainer);
}

// VERROUS DE MODE (Chrono / Expert) — recalculés à chaque ouverture de l'écran des modes
// Carte « Découverte » de l'écran des modes. Elle lance la frise, sauf pour
// un thème qui propose un sommaire : elle déplie alors le choix entre les
// deux, juste en dessous (voir js/mindMap.js: refreshDiscoveryPicker, qui
// renseigne data-available à chaque arrivée sur l'écran).
// Groupes repliables de l'écran des modes (voir index.html : .modes-group). Ouverts par défaut :
// tout reste visible tant que le joueur n'a rien replié, et son choix est retenu.
function initModesGroups() {
    const state = modesGroupsLoad();
    document.querySelectorAll('.modes-group[data-group]').forEach(section => {
        const key = section.dataset.group;
        const head = section.querySelector('.modes-group-head');
        const apply = collapsed => {
            section.classList.toggle('collapsed', collapsed);
            head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        };
        apply(!!state[key]);
        head.onclick = () => {
            const collapsed = !section.classList.contains('collapsed');
            apply(collapsed);
            const saved = modesGroupsLoad();
            saved[key] = collapsed;
            modesGroupsSave(saved);
        };
    });
}

// « Reprendre » : un tap pour retrouver le dernier thème ouvert, au lieu de refaire six écrans. C'est un
// bouton rond de la grille d'accueil (js/app/categories.js) ; ici, le thème qu'il ouvre, ou null.
function resumeTarget() {
    const last = lastThemeLoad();
    if (!last || !last.themeId) return null;
    return getAllThemesWithPath().find(item => item.theme.id === last.themeId) || null;
}

// Le Chemin du Temps (bandeau entre les boutons ronds et les catégories) : le parcours proposé à tous.
function renderPathBanner(container) {
    if (typeof renderPathCard === 'function' && typeof PathCore !== 'undefined') renderPathCard(container);
}

function openDiscoveryMode() {
    const picker = document.getElementById('discovery-picker');
    if (picker && picker.dataset.available === 'yes') {
        picker.classList.toggle('hidden');
        return;
    }
    startActualGame('discovery');
}

function updateModeLocks() {
    // La session de révision traverse plusieurs thèmes : la notion de progression
    // « par thème » ne s'y applique pas, tous les modes y restent donc accessibles.
    let chronoUnlocked = true;
    let expertUnlocked = true;

    if (!revisionMode) {
        const theme = getCurrentTheme();
        chronoUnlocked = isChronoUnlocked(theme.id);
        expertUnlocked = chronoUnlocked && isExpertUnlocked(theme.id);
    }

    renderModeCard('mode-card-chrono', 'chrono', chronoUnlocked,
        t('modes.chrono.title'), t('modes.chrono.desc'),
        t('modes.chrono_lock'));

    renderModeCard('mode-card-expert', 'expert', expertUnlocked,
        t('modes.expert.title'), t('modes.expert.desc'),
        t('modes.expert_lock'));
}

function renderModeCard(cardId, mode, unlocked, title, description, lockMessage) {
    const card = document.getElementById(cardId);
    card.classList.toggle('locked', !unlocked);
    // Verrouillée, la carte reste atteignable et activable (le clic explique ce
    // qui la débloquera) mais s'annonce comme indisponible.
    if (unlocked) card.removeAttribute('aria-disabled');
    else card.setAttribute('aria-disabled', 'true');
    if (unlocked) {
        card.innerHTML = `<h3>${title}</h3><p>${description}</p>`;
        card.onclick = () => startActualGame(mode);
    } else {
        card.innerHTML = `<h3><span class="mode-lock-icon" aria-hidden="true">🔒</span>${title}</h3><p class="mode-unlock-hint">${lockMessage}</p>`;
        card.onclick = () => showConfirm(lockMessage, null, { alertOnly: true });
    }
}


