// Extrait de l'ancien js/app.js — Écrans des catégories et des sous-catégories.
// Découpage mécanique : les fichiers se chargent dans l'ordre d'index.html, qui est celui du fichier d'origine
// (tout reste global ; une fonction ou un `let` d'un fichier est visible des suivants).
function quickLabel(key, fallback) {
    return typeof t === 'function' ? t(key) : fallback;
}

// Une ligne de l'accueil : pastille, titre, sous-titre, chevron. Les identifiants (#btn-…) sont ceux que visent
// les tests et le reste de l'app.
function homeLine(id, emoji, title, sub) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'home-line';
    btn.id = id;
    btn.innerHTML = `<span class="home-line-icon" aria-hidden="true">${emoji}</span>
        <span class="home-line-text"><strong></strong><small></small></span>
        <span class="home-line-chevron" aria-hidden="true">›</span>`;
    btn.querySelector('strong').textContent = title;
    btn.querySelector('small').textContent = sub || '';
    if (!sub) btn.querySelector('small').remove();
    return btn;
}

// Un raccourci de l'onglet « Explorer » (Atlas, Favoris, Récits, Au hasard) : une pastille sur une ligne qui passe à la suivante.
function homeChip(id, emoji, label, attrs = '') {
    return `<button type="button" class="home-chip" id="${id}" ${attrs}><span aria-hidden="true">${emoji}</span> <span>${escapeHtml(label)}</span></button>`;
}

// Les défis du moment, joués ou non sur cet appareil : le Quiz historique du jour (premier essai enregistré, js/daily.js), le
// Quiz géographique du jour et le Défi hebdomadaire (état du Quiz des pays, js/geoQuizSessionCore.js). Ce sont eux qui comptent
// dans les classements : le bouton « Défis » brille tant qu'il en reste un à jouer (voir refreshHomeChallenges).
function homeChallengesStatus() {
    const status = { daily: false, geo: false, weekly: false };
    try {
        if (typeof dailyAttemptLoad === 'function') status.daily = !!dailyAttemptLoad();
        if (typeof geoQuizStateLoad === 'function' && typeof DailyEngine !== 'undefined') {
            const geo = geoQuizStateLoad();
            status.geo = !!(geo.daily && geo.daily[DailyEngine.getDailySeedString()]);
            status.weekly = !!(geo.weekly && geo.weekly[DailyEngine.getWeeklySeedString()]);
        }
    } catch (e) { /* état illisible : on considère les défis comme à jouer */ }
    return status;
}

function refreshHomeChallenges() {
    if (typeof refreshTabBadges === 'function') refreshTabBadges();
    const count = document.getElementById('home-challenges-count');
    if (!count) return;
    const status = homeChallengesStatus();
    const left = ['daily', 'geo', 'weekly'].filter((k) => !status[k]).length;
    count.textContent = left > 0 ? t('categories.challenges_left', { n: left }) : t('categories.challenges_all_done');
    count.classList.toggle('is-done', left === 0);
    [['daily', '#btn-challenge-daily'], ['geo', '#btn-challenge-geo-daily'], ['weekly', '#btn-challenge-weekly']].forEach(([k, sel]) => {
        const el = document.querySelector(sel + ' .challenge-status');
        if (!el) return;
        el.textContent = status[k] ? t('categories.challenge_done') : t('categories.challenge_todo');
        el.classList.toggle('is-done', status[k]);
    });
}

// Revenir sur l'application (téléphone sorti de veille, onglet retrouvé) : l'heure a changé, le bandeau et les défis suivent.
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) return;
        refreshHomeChallenges();
        // Un défi a pu être joué sur un autre appareil du compte pendant ce temps.
        if (typeof syncProgress === 'function') {
            syncProgress().then(changed => { if (changed) refreshHomeChallenges(); }).catch(() => {});
        }
    });
}

// Notes « Note importante » (sous-catégories, thèmes, axes) : repliées par défaut, le titre sert de bouton.
function toggleImportantNote(titleBtn) {
    const box = titleBtn.closest('.subcategory-note');
    const open = box.classList.toggle('is-open');
    titleBtn.setAttribute('aria-expanded', String(open));
}

// À appeler quand une note est remplacée par celle d'un autre nœud : elle repart repliée.
function collapseImportantNote(box) {
    box.classList.remove('is-open');
    box.querySelector('.subcategory-note-title').setAttribute('aria-expanded', 'false');
}

// INIT CATÉGORIES (Dossiers)
// Le profil d'accueil choisi dans les réglages (« culture » par défaut, voir js/viewProfileCore.js).
function currentViewProfile() {
    return ViewProfile.normalize(settingsLoad().viewProfile);
}

// Réaffiche l'accueil après un changement de profil : l'attribut du body sert au CSS (la Ligue, voir style.css).
function applyViewProfile() {
    initCategories();
}

function initCategories() {
    updateHeaderProfileBar();
    clearThemeSearch();
    const profile = currentViewProfile();
    const layout = ViewProfile.layout(profile);
    document.body.dataset.viewProfile = profile;
    if (typeof renderTabBar === 'function') renderTabBar();
    const screen = document.getElementById('screen-categories');
    const container = document.getElementById('categories-container');
    if (!container || !screen) return;
    const view = (typeof homeTab !== 'undefined' && homeTab === 'explore') ? 'explore' : 'today';
    screen.dataset.homeTab = view;
    container.innerHTML = '';
    container.className = 'home-view home-view-' + view;

    // L'en-tête : le nom de la vue, et la date du jour au-dessus de « Aujourd'hui ».
    const titleEl = document.getElementById('home-title');
    if (titleEl) titleEl.textContent = t('tabs.' + view);
    const dateEl = document.getElementById('home-date');
    if (dateEl) {
        const lang = (typeof i18n !== 'undefined' && i18n.currentLang) || 'fr';
        dateEl.textContent = view === 'today' ? new Date().toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
        dateEl.classList.toggle('hidden', view !== 'today');
    }
    const streakBadge = document.getElementById('header-streak-badge');
    if (streakBadge) streakBadge.classList.toggle('home-head-off', view !== 'today');
    document.getElementById('home-search').classList.toggle('hidden', view !== 'explore');
    // Sous les catégories de l'onglet Histoire : la Salle de jeux, « Lire et explorer » et les outils d'histoire (index.html, #history-more).
    const historyMore = document.getElementById('history-more');
    if (historyMore) historyMore.classList.toggle('hidden', view !== 'explore');

    const currentBdd = window.bdd || bdd || [];
    const nonCustomCategories = currentBdd.filter(c => c && !c.isCustomCategory);

    // Si la base de données est en cours de téléchargement, afficher un indicateur de chargement propre
    if (nonCustomCategories.length === 0 && typeof i18n !== 'undefined' && i18n.isLoading) {
        const loadingBox = document.createElement('div');
        loadingBox.className = 'flex flex-col items-center justify-center p-8 text-center';
        loadingBox.style.padding = '60px 20px';
        loadingBox.style.textAlign = 'center';
        loadingBox.innerHTML = `
                    <div style="font-size: 40px; margin-bottom: 16px; animation: spin 2s linear infinite;">⏳</div>
                    <h3 style="font-size: 20px; font-weight: 700; color: var(--primary-blue, #001a4b); margin-bottom: 8px;">${t('themes.loading_title')}</h3>
                    <p style="color: var(--text-muted, #64748b); font-size: 14px; max-width: 400px; margin: 0 auto;">${t('themes.loading_subtitle', { events: '16 664', themes: '646' })}</p>
                `;
        container.appendChild(loadingBox);
        return;
    }

    if (view === 'today') renderHomeToday(container, layout);
    else renderHomeExplore(container, layout, profile, currentBdd);
}

// --- ONGLET « AUJOURD'HUI » ---
// Une seule action mise en avant (reprendre le dernier thème ; à défaut, le prochain niveau du Chemin ; à défaut,
// choisir un thème), puis ce qui est propre au jour : les défis, les révisions dues, le Chemin, le récit.
function renderHomeToday(container, layout) {
    const items = layout.todayItems;
    const has = (k) => items.indexOf(k) !== -1;
    renderHomeHeader(container, layout);

    const resume = has('resume') ? resumeTarget() : null;
    const pathOn = has('path') && typeof renderPathCard === 'function' && typeof PathCore !== 'undefined';
    if (resume) {
        const hero = document.createElement('button');
        hero.type = 'button';
        hero.className = 'home-hero';
        hero.id = 'btn-resume';
        hero.setAttribute('aria-label', t('categories.resume') + ' : ' + resume.theme.nom);
        hero.innerHTML = `<small class="home-hero-kicker">${escapeHtml(t('categories.resume'))}</small>
            <strong class="home-hero-title"></strong>
            <span class="home-hero-cta"><span aria-hidden="true">▶</span> ${escapeHtml(t('categories.hero_continue'))}</span>`;
        hero.querySelector('.home-hero-title').textContent = resume.theme.nom;
        hero.onclick = () => openThemeAt(resume.ci, resume.si, resume.ti);
        container.appendChild(hero);
    } else if (!pathOn) {
        // Ni thème à reprendre ni Chemin (profil « Concours », premier jour) : la première chose à faire est de choisir un thème.
        const hero = document.createElement('button');
        hero.type = 'button';
        hero.className = 'home-hero';
        hero.id = 'btn-start';
        hero.innerHTML = `<small class="home-hero-kicker">${escapeHtml(t('categories.hero_start_kicker'))}</small>
            <strong class="home-hero-title">${escapeHtml(t('categories.hero_start_title'))}</strong>
            <span class="home-hero-cta">${escapeHtml(t('tabs.explore'))} <span aria-hidden="true">›</span></span>`;
        hero.onclick = () => openHomeTab('explore', 'forward');
        container.appendChild(hero);
    }
    // Sans thème à reprendre, le Chemin est l'action du jour : sa carte monte en tête, habillée comme telle.
    if (pathOn && !resume) {
        renderPathCard(container);
        const card = container.querySelector('#btn-path');
        if (card) card.classList.add('is-hero');
    }

    if (has('challenges')) {
        const section = document.createElement('section');
        section.className = 'home-challenges';
        section.id = 'home-challenges';
        section.setAttribute('aria-labelledby', 'home-challenges-title');
        section.innerHTML = `
        <div class="home-section-head">
            <h2 class="home-section-title" id="home-challenges-title">${escapeHtml(t('categories.challenges_title'))}</h2>
            <span class="home-section-count" id="home-challenges-count"></span>
        </div>
        <div class="challenge-picker" id="challenge-picker">
            <button type="button" class="challenge-picker-btn" id="btn-challenge-daily">
                <span class="challenge-picker-icon" aria-hidden="true">⏳</span>
                <span>${t('categories.special_daily')}</span>
                <small class="challenge-status"></small>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-challenge-geo-daily">
                <span class="challenge-picker-icon" aria-hidden="true">🌍</span>
                <span>${t('categories.special_geo_daily')}</span>
                <small class="challenge-status"></small>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-challenge-weekly">
                <span class="challenge-picker-icon" aria-hidden="true">🗓️</span>
                <span>${t('categories.special_weekly')}</span>
                <small class="challenge-status"></small>
            </button>
            <button type="button" class="challenge-picker-btn portrait-day-btn hidden" id="btn-challenge-portrait">
                <span class="challenge-picker-icon" aria-hidden="true">🖼️</span>
                <span class="portrait-day-text">
                    <span class="portrait-day-title">${t('whois.daily_title')}</span>
                    <small class="portrait-day-status" id="portrait-day-status"></small>
                </span>
            </button>
        </div>`;
        container.appendChild(section);
        section.querySelector('#btn-challenge-daily').onclick = () => startDailyChallenge();
        section.querySelector('#btn-challenge-weekly').onclick = () => startGeoQuizWeeklyFrom('screen-categories');
        // Quiz géographique du jour : le défi quotidien du Quiz des pays, lancé directement d'ici
        // (le retour ramène à l'accueil, comme pour le Quiz historique du jour).
        section.querySelector('#btn-challenge-geo-daily').onclick = () => startGeoQuizDailyFrom('screen-categories');
        // Portrait du jour : un compagnon non classé du Défi du jour, qui n'apparaît que si la base a des portraits.
        const btnPortrait = section.querySelector('#btn-challenge-portrait');
        btnPortrait.onclick = () => startPortraitOfTheDay();
        refreshPortraitDayButton(btnPortrait);
    }

    if (has('revision')) {
        // n = ce qui est dû AUJOURD'HUI (js/srs.js), pas la liste des points faibles.
        const due = (typeof getDueSummary === 'function') ? getDueSummary().due : 0;
        const line = homeLine('btn-reviser', '🧠', `${quickLabel('categories.special_revision', 'Réviser')} (${due})`,
            due > 0 ? t('categories.revise_due', { n: due }) : t('categories.revise_none'));
        line.classList.toggle('is-due', due > 0);
        line.onclick = () => showScreen('screen-revision-hub');
        container.appendChild(line);
    }

    // Le Chemin du Temps, quand il n'est pas déjà en tête.
    if (pathOn && resume) renderPathCard(container);

    // Le récit à lire ou à reprendre (js/app/recits.js).
    if (has('recits') && typeof renderRecitsHomeCard === 'function') renderRecitsHomeCard(container);

    refreshHomeChallenges();
}

// --- ONGLET « EXPLORER » ---
// La recherche (dans la page, au-dessus), une ligne de raccourcis, puis les catégories.
function renderHomeExplore(container, layout, profile, currentBdd) {
    const items = layout.exploreItems;
    const has = (k) => items.indexOf(k) !== -1;
    const favCount = (typeof favoritesLoad === 'function') ? favoritesLoad().length : 0;

    const chips = {
        atlas: homeChip('btn-atlas', '🗺️', quickLabel('categories.special_atlas', 'Atlas')),
        frise: homeChip('btn-frise', '🌐', quickLabel('grandefrise.chip', 'Grande Frise')),
        favoris: homeChip('btn-favoris', '⭐', `${quickLabel('categories.special_favorites', 'Favoris')} (${favCount})`),
        recits: homeChip('btn-recits', '📖', quickLabel('recits.title', 'Récits')),
        discover: homeChip('btn-discover', '🎲', quickLabel('categories.special_discover', 'Découvrir'), 'aria-expanded="false" aria-controls="discover-picker"')
    };
    const gridSection = document.createElement('section');
    gridSection.className = 'home-shortcuts';
    gridSection.innerHTML = `
        <div class="home-chips" id="home-chips">${items.map((k) => chips[k] || '').join('')}</div>
        <div class="challenge-picker hidden" id="discover-picker">
            <button type="button" class="challenge-picker-btn" id="btn-discover-event">
                <span class="challenge-picker-icon" aria-hidden="true">🕰️</span>
                <span>${t('categories.discover_event')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-discover-person">
                <span class="challenge-picker-icon" aria-hidden="true">👤</span>
                <span>${t('categories.discover_person')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-discover-country">
                <span class="challenge-picker-icon" aria-hidden="true">🚩</span>
                <span>${t('categories.discover_country')}</span>
            </button>
        </div>`;
    container.appendChild(gridSection);

    const btnAtlas = gridSection.querySelector('#btn-atlas');
    if (btnAtlas) btnAtlas.onclick = () => { atlasReturnScreen = 'screen-categories'; showScreen('screen-atlas', 'forward'); };
    const btnFrise = gridSection.querySelector('#btn-frise');
    if (btnFrise) btnFrise.onclick = () => openGrandeFrise('screen-categories');
    const btnFav = gridSection.querySelector('#btn-favoris');
    if (btnFav) btnFav.onclick = () => openFavorites();
    const btnRecits = gridSection.querySelector('#btn-recits');
    if (btnRecits) btnRecits.onclick = () => openRecits('screen-categories');
    // « Découvrir » propose un événement, un personnage ou un pays, en trois boutons dépliés sous les raccourcis.
    // Sans aucun portrait dans la base (pack sans panthéons), il n'y a pas de choix à offrir : il pioche un
    // événement directement.
    const btnDisc = gridSection.querySelector('#btn-discover');
    const discoverPicker = gridSection.querySelector('#discover-picker');
    if (btnDisc) {
        btnDisc.onclick = () => {
            if (getDiscoverablePortraits().length === 0) { discoverRandomEvent(); return; }
            const nowOpen = discoverPicker.classList.toggle('hidden') === false;
            btnDisc.setAttribute('aria-expanded', String(nowOpen));
        };
        gridSection.querySelector('#btn-discover-event').onclick = () => discoverRandomEvent();
        gridSection.querySelector('#btn-discover-person').onclick = () => discoverRandomPortrait();
        gridSection.querySelector('#btn-discover-country').onclick = () => discoverCountry();
    }

    // --- La frise des époques, puis les résultats : les catégories, ou les thèmes de l'époque choisie ---
    container.appendChild(buildEraFrise(container, profile, currentBdd));
    const results = document.createElement('section');
    results.className = 'home-cats';
    results.id = 'explore-results';
    container.appendChild(results);
    renderExploreResults(results, profile, currentBdd);
}

// L'époque choisie dans la frise d'Explorer (null : toutes) ; retenue d'une visite à l'autre de l'onglet.
let exploreEra = null;
let exploreEraExpanded = {};

// La frise : un axe, une pastille par époque. C'est un filtre : « Tout » montre les catégories, une époque montre
// les thèmes qui la traversent (voir EraFilter, js/eraFilterCore.js).
function buildEraFrise(container, profile, currentBdd) {
    const wrap = document.createElement('nav');
    wrap.className = 'era-frise';
    wrap.id = 'explore-era-frise';
    wrap.setAttribute('aria-label', t('explore_eras.aria'));
    const stops = [{ id: null, label: t('explore_eras.all') }].concat(EraFilter.ERAS.map((e) => ({ id: e.id, label: t('explore_eras.' + e.id) })));
    wrap.innerHTML = '<div class="era-track">' + stops.map((st) => `
        <button type="button" class="era-stop" id="era-${st.id || 'all'}" data-era="${st.id || ''}" aria-pressed="${(exploreEra || null) === st.id}">
            <span class="era-dot" aria-hidden="true"></span>
            <span class="era-label">${escapeHtml(st.label)}</span>
        </button>`).join('') + '</div>';
    wrap.querySelectorAll('.era-stop').forEach((btn) => {
        btn.onclick = () => {
            exploreEra = btn.dataset.era || null;
            exploreEraExpanded = {};
            wrap.querySelectorAll('.era-stop').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
            // La pastille choisie se centre : sur un téléphone, la frise dépasse l'écran et se fait défiler.
            if (btn.scrollIntoView) btn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
            renderExploreResults(document.getElementById('explore-results'), profile, currentBdd);
            // La recherche tapée suit le filtre.
            const input = document.getElementById('theme-search-input');
            if (input && input.value) onThemeSearchInput(input.value);
        };
    });
    return wrap;
}

// Sous la frise : les catégories (« Tout »), ou les thèmes de l'époque, groupés par catégorie.
function renderExploreResults(host, profile, currentBdd) {
    if (!host) return;
    host.innerHTML = '';
    if (exploreEra && EraFilter.isEra(exploreEra)) renderEraThemes(host, exploreEra);
    else renderExploreCategories(host, profile, currentBdd);
}

// Les thèmes qui traversent l'époque : un titre, puis un groupe par catégorie (les huit premiers, le reste se déplie).
function renderEraThemes(host, eraId) {
    host.innerHTML = '';
    const items = EraFilter.filter(getAllThemesWithPath(), eraId);
    const head = document.createElement('div');
    head.className = 'era-head';
    head.innerHTML = `<h3 class="era-head-title">${escapeHtml(t('explore_eras.' + eraId))}</h3>
        <p class="era-head-sub">${escapeHtml(t('explore_eras.range_' + eraId))} · ${escapeHtml(t('explore_eras.result_count', { count: items.length }))}</p>`;
    host.appendChild(head);
    if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'era-empty';
        empty.textContent = t('explore_eras.empty');
        host.appendChild(empty);
        return;
    }
    // Un groupe par catégorie, dans l'ordre des catégories ; dans chaque groupe, les thèmes dont l'époque est le cœur d'abord.
    const byCategory = new Map();
    items.forEach((item) => {
        if (!byCategory.has(item.ci)) byCategory.set(item.ci, { name: item.pathNames[0], list: [] });
        byCategory.get(item.ci).list.push(item);
    });
    const groups = new Map();
    Array.from(byCategory.keys()).sort((x, y) => x - y).forEach((ci) => groups.set(byCategory.get(ci).name, byCategory.get(ci).list));
    const LIMIT = 8;
    groups.forEach((list, name) => {
        const section = document.createElement('section');
        section.className = 'era-group';
        const expanded = !!exploreEraExpanded[name];
        const shown = expanded ? list : list.slice(0, LIMIT);
        section.innerHTML = `<div class="home-section-head"><h4 class="home-section-title">${escapeHtml(name)}</h4><span class="home-section-count era-group-count">${list.length}</span></div>
            <div class="era-rows"></div>`;
        const rows = section.querySelector('.era-rows');
        shown.forEach(({ theme, ci, si, ti, pathNames }) => {
            const span = EraFilter.span(theme, eraId);
            const years = span ? (span.from === span.to ? formatYear(span.from) : formatYear(span.from) + ' – ' + formatYear(span.to)) : '';
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'era-row';
            row.innerHTML = `<span class="era-row-title"></span><span class="era-row-meta"></span>`;
            row.querySelector('.era-row-title').textContent = theme.nom;
            row.querySelector('.era-row-meta').textContent = [pathNames.slice(1).join(' › '), years].filter(Boolean).join(' · ');
            row.onclick = () => openThemeAt(ci, si, ti);
            rows.appendChild(row);
        });
        if (list.length > LIMIT) {
            const more = document.createElement('button');
            more.type = 'button';
            more.className = 'era-more';
            more.textContent = expanded ? t('explore_eras.show_less') : t('explore_eras.show_more', { count: list.length - LIMIT });
            more.setAttribute('aria-expanded', String(expanded));
            more.onclick = () => { exploreEraExpanded[name] = !expanded; renderEraThemes(host, eraId); };
            section.appendChild(more);
        }
        host.appendChild(section);
    });
}

// Les catégories, en tuiles.
function renderExploreCategories(host, profile, currentBdd) {
    const catGrid = document.createElement('div');
    catGrid.id = 'cat-grid';
    catGrid.className = 'cat-grid';
    host.appendChild(catGrid);

    // Catégories entières, et sous-catégories promues au rang de catégorie par le profil (voir ViewProfile.homeEntries).
    ViewProfile.homeEntries(profile, currentBdd)
        .map((entry) => {
            const root = currentBdd[entry.ci];
            const cat = entry.kind === 'sub' ? resolveSubcategory(root, entry.path) : root;
            return { cat, index: entry.ci, entry };
        })
        .forEach(({ cat, index, entry }) => {
        let bgImg = 'assets/images/cat_culture_generale.webp';
        if (cat.nom.toLowerCase().includes('culture')) bgImg = 'assets/images/cat_culture_generale.webp';
        if (cat.nom.toLowerCase().includes('illustres')) bgImg = 'assets/images/cat_personnages_illustres.webp';
        else if (cat.nom.toLowerCase().includes('bio')) bgImg = 'assets/images/cat_biographies.webp';
        if (cat.nom.toLowerCase().includes('nationale')) bgImg = 'assets/images/cat_histoires_nationales.webp';
        if (cat.nom.toLowerCase().includes('programmes')) bgImg = 'assets/images/cat_programmes_scolaires.webp';
        if (cat.nom.toLowerCase().includes('capes') || cat.nom.toLowerCase().includes('agrég')) bgImg = 'assets/images/cat_agregation.webp';
        if (cat.isCustomCategory || cat.nom.toLowerCase().includes('personnalisé')) bgImg = 'assets/images/cat_themes_personnalises.webp';
        if (entry.kind === 'sub') bgImg = 'assets/images/sub_religions_croyances.webp';
        const cardName = entry.kind === 'sub' ? entry.label : cat.nom;

        // Le texte est SOUS l'image, sur le fond de la carte : lisible quelle que soit la photo, sans voile ni ombre.
        const card = document.createElement('div');
        card.className = 'cat-tile';
        card.innerHTML = `
                    <div class="cat-tile-img" style="background-image: url('${bgImg}')"></div>
                    <div class="cat-tile-text">
                        <h4 class="cat-tile-title">${escapeHtml(cardName)}</h4>
                        <p class="cat-tile-sub">${cat.subcategories ? t('themes.subcategories_count', { count: cat.subcategories.length }) : (cat.isCustomCategory ? t('themes.your_themes') : t('themes.select_cta'))}</p>
                    </div>
                `;
        card.onclick = () => {
            selectedCategoryIndex = index;
            // Une sous-catégorie promue s'ouvre directement ; « Retour » ramène alors à l'accueil (backFromSubcategories).
            subcategoryEntryPath = entry.kind === 'sub' ? entry.path.slice() : null;
            selectedSubcategoryIndex = entry.kind === 'sub' ? entry.path.slice() : (cat.subcategories ? [] : null);

            if (entry.kind === 'category' && (cat.nom === "CAPES & Agrégation" || cat.isCustomCategory)) {
                showScreen('screen-themes', 'forward');
            } else {
                showScreen('screen-subcategories', 'forward');
                // Première ouverture de « Personnages illustres » : on demande si les portraits
                // se collectionnent (voir js/gallery.js).
                maybeAskPortraitCollection(cat);
            }
        };
        A11y.activatable(card);
        catGrid.appendChild(card);
    });
    applyStagger(catGrid);
}

// Images d'illustration des pays de « Programmes scolaires » (clé : nom du pays en minuscules).
const PROGRAMMES_PAYS_IMAGES = {
    'france': 'prog_france.webp',
    'afrique du sud': 'prog_afrique_du_sud.webp',
    'algérie': 'prog_algerie.webp',
    'allemagne': 'prog_allemagne.webp',
    'argentine': 'prog_argentine.webp',
    'australie': 'prog_australie.webp',
    'autriche': 'prog_autriche.webp',
    'belgique': 'prog_belgique.webp',
    'canada': 'prog_canada.webp',
    'colombie': 'prog_colombie.webp',
    'espagne': 'prog_espagne.webp',
    'états-unis': 'prog_etats_unis.webp',
    'inde': 'prog_inde.webp',
    'irlande': 'prog_irlande.webp',
    'italie': 'prog_italie.webp',
    'japon': 'prog_japon.webp',
    'maroc': 'prog_maroc.webp',
    'mexique': 'prog_mexique.webp',
    'royaume-uni': 'prog_royaume_uni.webp',
    'suisse': 'prog_suisse.webp',
    'tunisie': 'prog_tunisie.webp',
};

// Images des régions de « Histoires nationales » (clé : nom de la région en minuscules).
const HISTOIRES_NATIONALES_REGIONS_IMAGES = {
    "europe de l'ouest": 'prog_france.webp',
    "europe du sud": 'prog_italie.webp',
    "europe du nord": 'nat_europe_du_nord.webp',
    "europe de l'est": 'nat_europe_de_l_est.webp',
    "asie du sud-est": 'nat_asie_du_sud_est.webp',
    "asie centrale & caucase": 'nat_asie_centrale_caucase.webp',
    "amérique du nord": 'prog_etats_unis.webp',
    "amérique du sud": 'prog_argentine.webp',
    "asie de l'est": 'prog_japon.webp',
    "asie du sud": 'prog_inde.webp',
    "afrique du nord": 'prog_maroc.webp',
    "afrique australe": 'prog_afrique_du_sud.webp',
    "afrique de l'ouest": 'nat_afrique_de_l_ouest.webp',
    "afrique centrale": 'nat_afrique_centrale.webp',
    "afrique de l'est": 'nat_afrique_de_l_est.webp',
    "amérique centrale & caraïbes": 'nat_amerique_centrale_caraibes.webp',
};

// INIT SOUS-CATÉGORIES (régions, niveaux scolaires, etc. — potentiellement imbriquées)
function initSubcategories() {
    const container = document.getElementById('subcategories-container');
    container.innerHTML = '';

    // Appliquer le style conteneur Tailwind (similaire à l'accueil)
    container.className = 'w-full max-w-7xl mx-auto space-y-lg md:space-y-xl mt-sm md:mt-xl pb-32';

    const category = bdd[selectedCategoryIndex];
    let node = resolveSubcategory(category, selectedSubcategoryIndex);
    if (!node || !node.subcategories) {
        // Chemin invalide (ex. navigation corrompue par un double-tap) : on revient
        // à la racine des sous-catégories plutôt que de planter sur cet écran.
        selectedSubcategoryIndex = [];
        node = category;
    }
    // Figé au moment du rendu : les cartes ci-dessous appendent toujours à CE chemin,
    // jamais à `selectedSubcategoryIndex` (qui peut déjà avoir changé si une autre
    // carte de cet écran a été touchée avant que la navigation précédente n'ait eu le
    // temps de basculer d'écran — double-tap, ou deux cartes cliquées coup sur coup).
    const basePath = selectedSubcategoryIndex;

    // Update Header title style
    const titleEl = document.getElementById('subcategory-screen-title');
    titleEl.innerText = ViewProfile.displayName(currentViewProfile(), node.nom);
    titleEl.style.fontWeight = '700';
    titleEl.style.fontSize = '24px';
    titleEl.style.color = 'var(--text-dark)';
    titleEl.style.textAlign = 'center';
    titleEl.style.marginBottom = '24px';

    // La note est celle du nœud AFFICHÉ, à n'importe quelle profondeur : au
    // sommet c'est celle de la catégorie (node === category), plus bas celle de
    // la sous-catégorie ouverte. Elle ne se limitait autrefois qu'au sommet, ce
    // qui aurait fait disparaître l'explication d'une sous-catégorie qui porte
    // elle-même des sous-catégories (« Personnages illustres > Biographies »).
    const noteBox = document.getElementById('subcategory-note');
    if (node.note) {
        document.getElementById('subcategory-note-text').innerText = node.note;
        collapseImportantNote(noteBox);
        noteBox.classList.remove('hidden');
    } else {
        noteBox.classList.add('hidden');
    }

    // Grille pour les sous-catégories
    const gridSection = document.createElement('div');
    gridSection.className = 'grid grid-cols-1 md:grid-cols-3 gap-sm md:gap-md';
    gridSection.style.display = 'grid';
    gridSection.style.gap = '16px';
    if (window.innerWidth >= 768) {
        gridSection.style.gridTemplateColumns = 'repeat(3, minmax(0, 1fr))';
    }
    container.appendChild(gridSection);

    // Mode Carte (voir js/geoMap.js) : accessible dès que cette zone contient
    // assez d'événements géolocalisables, quel que soit le niveau de la
    // hiérarchie régionale où l'on se trouve (monde entier, un continent, ou
    // une sous-région) — c'est ce nœud qui devient le périmètre de la partie.
    // La galerie des portraits (voir plus bas) rejoint cette rangée quand elle existe.
    const pantheon = typeof findPantheonNode === 'function' ? findPantheonNode(node) : null;
    const launcher = pantheon ? buildGalleryLauncher(pantheon) : null;
    // La fiche « Méthodologie » (voir js/app/methodologie.js) rejoint cette rangée, à l'écran
    // « Programmes du lycée » lui-même seulement (pas sur chaque classe, qui a déjà « Année entière »).
    const methodologie = typeof buildMethodologieCard === 'function' && node.nom === LYCEE_PROGRAMS_NAME
        ? buildMethodologieCard() : null;
    const geoEligible = typeof isGeoEligible === 'function' && isGeoEligible(node);
    if (geoEligible) {
        gridSection.appendChild(buildGeoModeRow(node, node.nom, [launcher, methodologie].filter(Boolean)));
    }

    node.subcategories.forEach((sub, index) => {
        const nbThemes = countThemesRecursive(sub);
        let textThemes = nbThemes === 0 ? t('themes.soon_available') : t('categories.themes_count', { count: nbThemes });

        let bgImg = 'assets/images/cat_culture_generale.webp'; // default fallback
        const nomLower = sub.nom.toLowerCase();

        // Mappings for available images
        // « Personnages illustres » d'abord : « Panthéons » contient « panth »,
        // que la règle des mythologies (plus bas) lui volerait. Égalité stricte,
        // et non `includes` : « Mythologies et panthéons antiques » doit garder
        // sa propre image.
        // « Programmes scolaires » : une image par pays, testée avant les règles par mot-clé
        // (« Afrique du Sud » contient « afrique » et prendrait sinon l'image du continent).
        const progPays = category.nom.toLowerCase().includes('scolaire') && node === category
            ? PROGRAMMES_PAYS_IMAGES[nomLower] : null;
        // « Histoires nationales » : régions (sous-continents) illustrées par un pays emblématique
        // quand une image adaptée existe ; sinon on retombe sur l'image du continent.
        const natRegion = category.nom.toLowerCase().includes('nationale') && node !== category
            ? HISTOIRES_NATIONALES_REGIONS_IMAGES[nomLower] : null;
        if (progPays) bgImg = 'assets/images/' + progPays;
        else if (natRegion) bgImg = 'assets/images/' + natRegion;
        else if (nomLower === 'panthéons' || nomLower === 'pantheons') bgImg = 'assets/images/sub_pantheons.webp';
        else if (nomLower === 'biographies') bgImg = 'assets/images/cat_biographies.webp';
        else if (nomLower.includes('europe')) bgImg = 'assets/images/sub_europe.webp';
        else if (nomLower.includes('amérique')) bgImg = 'assets/images/sub_ameriques.webp';
        else if (nomLower.includes('asie')) bgImg = 'assets/images/sub_asie.webp';
        else if (nomLower.includes('moyen-orient')) bgImg = 'assets/images/sub_moyen_orient.webp';
        else if (nomLower.includes('afrique')) bgImg = 'assets/images/sub_afrique.webp';
        else if (nomLower.includes('océanie')) bgImg = 'assets/images/sub_oceanie.webp';
        else if (nomLower.includes('empires')) bgImg = 'assets/images/sub_empires.webp';
        else if (nomLower.includes('récompenses')) bgImg = 'assets/images/sub_prix_recompenses.webp';
        else if (nomLower.includes('sciences')) bgImg = 'assets/images/sub_sciences_techniques.webp';
        else if (nomLower.includes('arts') || nomLower.includes('spectacle')) bgImg = 'assets/images/sub_arts_litterature.webp';
        else if (nomLower.includes('juda')) bgImg = 'assets/images/sub_judaisme.webp';
        else if (nomLower.includes('islam')) bgImg = 'assets/images/sub_islam.webp';
        else if (nomLower.includes('christianisme')) bgImg = 'assets/images/sub_christianisme.webp';
        else if (nomLower.includes('hindouisme')) bgImg = 'assets/images/sub_hindouisme.webp';
        else if (nomLower.includes('bouddhisme')) bgImg = 'assets/images/sub_bouddhisme.webp';
        else if (nomLower.includes('panth')) bgImg = 'assets/images/sub_mythologies.webp';
        else if (nomLower.includes('grandes religions')) bgImg = 'assets/images/sub_grandes_religions.webp';
        else if (nomLower.includes('religions') || nomLower.includes('croyances')) bgImg = 'assets/images/sub_religions_croyances.webp';
        else if (nomLower.includes('société') || nomLower.includes('societe') || nomLower.includes('géopolitique') || nomLower.includes('geopolitique') || nomLower.includes('généraux')) bgImg = 'assets/images/sub_themes_generaux.webp';
        else if (nomLower.includes('rois, reines')) bgImg = 'assets/images/sub_rois_reines.webp';
        else if (nomLower.includes('chefs militaires')) bgImg = 'assets/images/sub_chefs_militaires.webp';
        else if (nomLower.includes('savants, scientifiques')) bgImg = 'assets/images/sub_savants_scientifiques.webp';
        else if (nomLower.includes('philosophes et penseurs')) bgImg = 'assets/images/sub_philosophes_penseurs.webp';
        else if (nomLower.includes('crivains et po')) bgImg = 'assets/images/sub_ecrivains_poetes.webp';
        else if (nomLower.includes('artistes et musiciens')) bgImg = 'assets/images/sub_artistes_musiciens.webp';
        else if (nomLower.includes('explorateurs et grands voyageurs')) bgImg = 'assets/images/sub_explorateurs_voyageurs.webp';
        else if (nomLower.includes('figures religieuses')) bgImg = 'assets/images/sub_figures_religieuses.webp';
        else if (nomLower.includes('militants, r')) bgImg = 'assets/images/sub_militants_resistants.webp';
        else if (nomLower.includes('acteurs, chanteurs')) bgImg = 'assets/images/sub_acteurs_chanteurs.webp';
        else if (nomLower.includes('architectes, designers')) bgImg = 'assets/images/sub_architectes_designers.webp';
        else if (nomLower.includes('entrepreneurs et magnats')) bgImg = 'assets/images/sub_entrepreneurs_magnats.webp';
        else if (nomLower.includes('sportifs et ath')) bgImg = 'assets/images/sub_sportifs_athletes.webp';
        else if (nomLower === 'classe de seconde') bgImg = 'assets/images/sub_classe_seconde.webp';
        else if (nomLower === 'classe de première — tronc commun') bgImg = 'assets/images/sub_premiere_tronc_commun.webp';
        else if (nomLower === 'classe de première — hggsp') bgImg = 'assets/images/sub_premiere_hggsp.webp';
        else if (nomLower === 'classe de terminale — tronc commun') bgImg = 'assets/images/sub_terminale_tronc_commun.webp';
        else if (nomLower === 'classe de terminale — hggsp') bgImg = 'assets/images/sub_terminale_hggsp.webp';
        else if (nomLower.includes('idées')) bgImg = 'assets/images/cat_histoire_des_idees.webp';
        else if (nomLower.includes('collège') || node.nom.toLowerCase().includes('collège')) bgImg = 'assets/images/sub_programmes_college.webp';
        else if (nomLower.includes('lycée') || node.nom.toLowerCase().includes('lycée')) bgImg = 'assets/images/sub_programmes_lycee.webp';
        else if (category.nom.toLowerCase().includes('scolaire')) bgImg = 'assets/images/cat_programmes_scolaires.webp';
        else if (category.nom.toLowerCase().includes('bio')) bgImg = 'assets/images/cat_biographies.webp';
        else if (category.nom.toLowerCase().includes('capes') || category.nom.toLowerCase().includes('agrég')) bgImg = 'assets/images/cat_agregation.webp';
        else if (category.nom.toLowerCase().includes('nationale')) bgImg = 'assets/images/cat_histoires_nationales.webp';

        const card = document.createElement('div');
        card.className = 'relative h-32 md:h-40 rounded-[24px] overflow-hidden group cursor-pointer shadow-executive';
        card.style.height = '140px';
        card.style.borderRadius = '24px';
        card.style.overflow = 'hidden';
        card.style.position = 'relative';
        card.style.boxShadow = '0px 10px 30px rgba(0, 26, 75, 0.05)';
        card.style.marginBottom = '12px';

        // Handle missing image loading fallback
        card.innerHTML = `
                    <div class="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105" style="background-image: url('${bgImg}'); background-color: var(--primary-blue); position: absolute; inset: 0;"></div>
                    <div class="category-card-veil"></div>
                    <div class="absolute bottom-0 left-0 p-md w-full" style="position: absolute; bottom: 0; left: 0; padding: 16px;">
                        <h4 class="font-headline-md text-on-primary" style="color: white; font-weight: 700; font-size: 20px; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">${escapeHtml(ViewProfile.displayName(currentViewProfile(), sub.nom))}</h4>
                        <p class="font-label-sm text-primary-fixed-dim mt-xs" style="color: #fff; font-size: 12px; margin-top: 4px; text-shadow: 0 1px 4px rgba(0,0,0,0.7);">${textThemes}</p>
                    </div>
                `;

        const canEnter = nbThemes > 0 || !!sub.subcategories || !!sub.note;
        card.onclick = () => {
            if (canEnter) {
                selectedSubcategoryIndex = [...basePath, index];
                showScreen(sub.subcategories ? 'screen-subcategories' : 'screen-themes', 'forward');
            }
        };
        // Une carte sans thème ni sous-niveau n'ouvre rien : elle reste
        // atteignable (on peut y lire son nom) mais se déclare indisponible.
        A11y.activatable(card, { disabled: !canEnter });
        gridSection.appendChild(card);
    });
    applyStagger(gridSection);

    // Galerie des portraits (voir js/gallery.js) : hors de la grille des sous-catégories, parce qu'elle n'est
    // ni une sous-catégorie ni un mode de jeu. Elle n'apparaît qu'au niveau qui porte les « Panthéons » :
    // à côté des modes carte quand ils sont là, sinon sous la grille.
    if (launcher && !geoEligible) container.appendChild(launcher);
}


// Construit une carte-thème standard (titre, étoile de favori, chevron). Partagée
// entre la liste de thèmes normale et la liste des favoris, qui ne diffèrent que
// par la provenance des thèmes affichés et par ce qui se passe au clic.
function createThemeCard(theme, onOpen, opts = {}) {
    const card = document.createElement('div');
    card.className = 'data-card';
    const fav = isFavorite(theme.id);
    const badgeHtml = opts.badge != null ? `<span class="data-card-badge">${opts.badge}</span>` : '';
    // Carte d'un thème personnalisé dans « Mes thèmes personnalisés » (opts.onPlay) : un résumé du contenu et un bouton
    // « Jouer » direct ; toucher la carte ouvre l'atelier, où l'on supprime le thème.
    const workshopCard = theme.isCustom && typeof opts.onPlay === 'function';
    const deleteHtml = theme.isCustom && !workshopCard ? `<span class="data-card-delete" role="button" tabindex="0" title="${t('themes.delete_theme_title')}">🗑️</span>` : '';
    const metaHtml = workshopCard ? `<small class="data-card-meta">${escapeHtml(customThemeSummary(theme))}</small>` : '';
    // Un thème ne se joue qu'à partir de 2 événements (voir custom-workshop.js: playWorkshopTheme).
    const canPlay = workshopCard && (theme.events || []).length > 1;
    const playHtml = workshopCard ? `<span class="data-card-play${canPlay ? '' : ' is-disabled'}" role="button" tabindex="0" ${canPlay ? '' : 'aria-disabled="true"'}>${t('custom.play')}</span>` : '';
    // Trois contrôles FRÈRES, et non une carte focalisable qui en contiendrait
    // deux autres : un rôle `button` ne doit pas en contenir un second, les
    // lecteurs d'écran n'exposent alors pas l'intérieur. Le titre est le
    // contrôle principal (Entrée l'ouvre, le clic remonte à la carte), l'étoile
    // et la corbeille les secondaires. La carte garde son clic à la souris et
    // se déclare `data-kbd-proxy` : son équivalent clavier est son titre.
    card.innerHTML = `
                <span class="data-card-main"><span class="data-card-title" role="button" tabindex="0">${escapeHtml(theme.nom)}</span>${metaHtml}</span>
                ${badgeHtml}
                ${deleteHtml}
                <span class="data-card-fav ${fav ? 'is-fav' : ''}" role="button" tabindex="0" aria-pressed="${fav}" title="${fav ? t('themes.remove_favorite') : t('themes.add_favorite')}">${fav ? '★' : '☆'}</span>
                ${playHtml}
                <span class="data-card-icon" aria-hidden="true">›</span>
            `;
    card.dataset.kbdProxy = 'title';
    card.onclick = onOpen;
    // Étoile et corbeille répondent à « de quel thème ? » : dans une liste de
    // cinquante cartes, « Ajouter aux favoris » seul ne dit rien. Posé par
    // setAttribute et non dans le gabarit : un nom de thème personnalisé peut
    // contenir un guillemet, qui casserait l'attribut.
    // html-safe: libellé posé par setAttribute (jamais interprété comme du HTML)
    const favLabel = isFav => `${isFav ? t('themes.remove_favorite') : t('themes.add_favorite')} — ${theme.nom}`;
    card.querySelector('.data-card-fav').setAttribute('aria-label', favLabel(fav));
    const delEl = card.querySelector('.data-card-delete');
    if (delEl) delEl.setAttribute('aria-label', `${t('themes.delete_theme_title')} — ${theme.nom}`);
    if (theme.isCustom) {
        const delBtn = card.querySelector('.data-card-delete');
        if (delBtn) {
            delBtn.onclick = (e) => {
                e.stopPropagation();
                deleteCustomTheme(theme.id);
            };
        }
    }
    const playBtn = card.querySelector('.data-card-play');
    if (playBtn) {
        playBtn.setAttribute('aria-label', `${t('custom.play')} — ${theme.nom}`);
        playBtn.onclick = (e) => {
            e.stopPropagation();
            if (!playBtn.classList.contains('is-disabled')) opts.onPlay();
        };
    }
    const favBtn = card.querySelector('.data-card-fav');
    favBtn.onclick = (e) => {
        e.stopPropagation();
        toggleFavoriteStorage(theme.id);
        if (opts.onFavoriteToggle) {
            opts.onFavoriteToggle();
        } else {
            const nowFav = isFavorite(theme.id);
            favBtn.classList.toggle('is-fav', nowFav);
            favBtn.innerText = nowFav ? '★' : '☆';
            favBtn.title = nowFav ? t('themes.remove_favorite') : t('themes.add_favorite');
            favBtn.setAttribute('aria-pressed', String(nowFav));
            favBtn.setAttribute('aria-label', favLabel(nowFav));
        }
    };
    return card;
}

