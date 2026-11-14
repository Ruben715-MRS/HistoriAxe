// Extrait de l'ancien js/app.js — Écrans des catégories et des sous-catégories.
// Découpage mécanique : les fichiers se chargent dans l'ordre d'index.html, qui est celui du fichier d'origine
// (tout reste global ; une fonction ou un `let` d'un fichier est visible des suivants).
// Un bouton rond de la grille d'accueil : pastille, emoji, légende. Les identifiants (#btn-…) sont ceux
// que visent les tests et le reste de l'app ; `attrs` ajoute les attributs propres à un bouton (aria-…).
function quickLabel(key, fallback) {
    return typeof t === 'function' ? t(key) : fallback;
}

function quickAction(id, emoji, label, attrs = '', disabled = false, badge = false) {
    return `<div class="quick-action${disabled ? ' is-disabled' : ''}" id="${id}" role="button" tabindex="0"${disabled ? ' aria-disabled="true"' : ''} ${attrs}>
                        <div class="quick-action-circle"><span class="quick-action-emoji" aria-hidden="true">${emoji}</span>${badge ? '<span class="quick-action-badge" aria-hidden="true"></span>' : ''}</div>
                        <span class="quick-action-label">${label}</span>
                    </div>`;
}

// Les outils de « Bible et tradition » en boutons ronds de l'accueil (profil « Religieux », voir js/viewProfileCore.js) :
// clé = identifiant d'outil de js/app/tools.js ; [emoji, libellé court de repli, clé du titre complet (tools.*) si elle ne
// suit pas le modèle « <outil>_title »]. Le libellé court tient sous un rond de 64 px ; le titre complet est dans l'infobulle.
// Un outil = un émoji, le même ici et sur sa carte de l'Atelier (index.html).
// Les volets dépliés sous la grille (Défis, Hasard, Dictionnaires, Généalogie, Sainteté) : un seul ouvert à la fois. `keepPicker` : le volet qu'on ouvre.
const HOME_PICKERS = [['#discover-picker', '#btn-discover'], ['#challenge-picker', '#btn-daily'], ['#dictionaries-picker', '#btn-dictionaries'], ['#genealogy-picker', '#btn-genealogy'], ['#holiness-picker', '#btn-holiness'], ['#texts-picker', '#btn-textes']];
function closePickersExcept(root, keepPicker) {
    HOME_PICKERS.forEach(([pickerSel, btnSel]) => {
        if (pickerSel === keepPicker) return;
        const picker = root.querySelector(pickerSel);
        if (picker) picker.classList.add('hidden');
        const btn = root.querySelector(btnSel);
        if (btn) btn.setAttribute('aria-expanded', 'false');
    });
}

const HOME_TOOL_BUTTONS = {
    commandments: ['🕎', 'Textes'],
    library: ['📚', 'Bibliothèque'],
    gematria: ['🔢', 'Guématria'],
    hebrewCalendar: ['🗓️', 'Calendrier', 'hcal_title'],
    biblical: ['🗺️', 'Cartes'],
    genealogy: ['🌳', 'Généalogie'],
    mishkan: ['⛺', 'Temple', 'mkn_title'],
    korbanot: ['🐑', 'Sainteté'],
    foodlaws: ['🥩', 'Cacherout', 'food_title'],
    measures: ['⚖️', 'Mesures']
};

// Le bandeau « Aujourd'hui » du profil « Religieux » : Siddour et Zmanim, d'usage quotidien, toujours visibles au-dessus des
// boutons ronds. Avec un lieu enregistré dans Zmanim, chaque carte dit ce qui vient : la prière de l'heure (comme l'accueil
// du siddour, sdCurrentPrayer) et le prochain horaire du jour (comme l'écran Zmanim, zmTimeline). Sans lieu : une invitation.
function homeTodayLines() {
    const lines = { siddur: quickLabel('categories.today_siddur_hint', 'Prier maintenant'), zmanim: quickLabel('categories.today_zmanim_hint', 'Choisir mon lieu') };
    try {
        if (typeof zmLoad !== 'function' || typeof sdReadPlace !== 'function') return lines;
        zmLoad();
        if (!zmPlace) return lines;
        sdPlace = sdReadPlace();
        const prayer = sdCurrentPrayer();
        if (prayer) lines.siddur = t('categories.today_siddur_now', { prayer: t('tools.sd_p_' + prayer) });
        const d = zmToday();
        const z = ZmanimCore.zmanim(zmPlace, d.year, d.month, d.day, zmOpts);
        const now = Date.now();
        const next = zmTimeline(z).filter((e) => e.ms > now)[0];
        lines.zmanim = next ? zmZmanName(next.key, false) + ' · ' + zmTime(next.ms) : zmPlace.name;
    } catch (e) { /* un lieu illisible ou un calcul impossible : on garde l'invitation */ }
    return lines;
}

function refreshHomeToday() {
    const box = document.getElementById('home-today');
    if (!box) return;
    const lines = homeTodayLines();
    box.querySelector('#home-today-siddur-live').textContent = lines.siddur;
    box.querySelector('#home-today-zmanim-live').textContent = lines.zmanim;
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
    const btn = document.getElementById('btn-daily');
    if (!btn) return;
    const status = homeChallengesStatus();
    const left = ['daily', 'geo', 'weekly'].filter((k) => !status[k]).length;
    btn.classList.toggle('is-pending', left > 0);
    btn.classList.toggle('is-done', left === 0);
    const badge = btn.querySelector('.quick-action-badge');
    if (badge) badge.textContent = left > 0 ? String(left) : '✓';
    const label = quickLabel('categories.special_challenges', 'Défis');
    btn.setAttribute('aria-label', left > 0 ? t('categories.challenges_left_aria', { label, n: left }) : t('categories.challenges_done_aria', { label }));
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
        refreshHomeToday();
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
    // L'Atelier : les groupes déjà présents sur l'accueil du profil sont masqués (voir atelierHidden dans js/viewProfileCore.js).
    document.querySelectorAll('[data-tools-group]').forEach((g) => {
        g.classList.toggle('hidden', layout.atelierHidden.indexOf(g.dataset.toolsGroup) !== -1);
    });
    const container = document.getElementById('categories-container');
    if (!container) return;
    container.innerHTML = '';
    container.className = 'w-full max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop space-y-lg md:space-y-xl mt-sm md:mt-xl pb-32';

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

    // « Réviser (n) » : n = ce qui est dû AUJOURD'HUI (js/srs.js), pas la liste des points faibles.
    const weakCount = (typeof getDueSummary === 'function') ? getDueSummary().due : 0;
    const favCount = (typeof favoritesLoad === 'function') ? favoritesLoad().length : 0;

    renderHomeHeader(container, layout);
    // « Reprendre » est un bouton rond permanent : sans dernier thème, il reste affiché mais renvoie un message.
    const resume = resumeTarget();
    const resumeAttrs = resume
        ? `aria-label="${escapeHtml(t('categories.resume') + ' : ' + resume.theme.nom)}" title="${escapeHtml(resume.theme.nom)}"`
        : '';

    // --- QUICK ACTION GRID ---
    // Chaque bouton rond, par clé ; la disposition de chaque profil choisit lesquels s'affichent, et dans quel ordre.
    const quick = {
        favoris: quickAction('btn-favoris', '⭐', `${quickLabel('categories.special_favorites', 'Favoris')} (${favCount})`),
        // « Défis » brille et porte le nombre de défis restants tant qu'il en reste à jouer (voir refreshHomeChallenges).
        daily: quickAction('btn-daily', '🎯', quickLabel('categories.special_challenges', 'Défis'), 'aria-expanded="false" aria-controls="challenge-picker"', false, true),
        discover: quickAction('btn-discover', '🎲', quickLabel('categories.special_discover', 'Hasard'), 'aria-expanded="false" aria-controls="discover-picker"'),
        resume: quickAction('btn-resume', '▶️', quickLabel('categories.resume', 'Reprendre'), resumeAttrs, !resume),
        revision: quickAction('btn-reviser', '🧠', `${quickLabel('categories.special_revision', 'Réviser')} (${weakCount})`),
        // « Jeux » (court, sur une ligne) : le titre complet « Salle de jeux » est dans l'infobulle.
        arcade: quickAction('btn-arcade', '🕹️', quickLabel('categories.qa_arcade', 'Jeux'), `title="${escapeHtml(quickLabel('arcade.title', 'Salle de jeux'))}"`),
        tools: quickAction('btn-tools', '🛠️', quickLabel('tools.title', 'Atelier')),
        // « Réviser » du profil Religieux : pas les révisions, mais la Salle de jeux réduite à « Jeux religieux » (voir openReligiousGames).
        religiousGames: quickAction('btn-religious-games', '🧠', quickLabel('categories.special_revision', 'Réviser')),
        atlas: quickAction('btn-atlas', '🗺️', quickLabel('categories.special_atlas', 'Atlas')),
        // Un seul bouton pour les deux dictionnaires : il déplie « Hébreu » et « Araméen » sous la grille (comme « Défis » et « Hasard »).
        dictionaries: quickAction('btn-dictionaries', '🔤', quickLabel('viewprofile.qa_dictionaries', 'Dictionnaires'),
            `title="${escapeHtml(quickLabel('tools.dictionaries_title', 'Dictionnaires'))}" aria-expanded="false" aria-controls="dictionaries-picker"`)
    };
    Object.keys(HOME_TOOL_BUTTONS).forEach((tool) => {
        const [emoji, fallback, titleKey] = HOME_TOOL_BUTTONS[tool];
        const full = quickLabel('tools.' + (titleKey || tool + '_title'), fallback);
        quick[tool] = quickAction('btn-tool-' + tool, emoji, quickLabel('viewprofile.qa_' + tool, fallback),
            `title="${escapeHtml(full)}" aria-label="${escapeHtml(full)}"`);
    });
    // « Généalogie » déplie deux choix, « Tanakh » (la généalogie biblique) et « Sages » (la chaîne de transmission), comme « Dictionnaires ».
    quick.genealogy = quickAction('btn-genealogy', HOME_TOOL_BUTTONS.genealogy[0], quickLabel('viewprofile.qa_genealogy', 'Généalogie'),
        `title="${escapeHtml(quickLabel('tools.genealogy_title', 'Généalogie biblique'))}" aria-expanded="false" aria-controls="genealogy-picker"`);
    // « Sainteté » (le mouton, ex-« Sacrifices ») déplie deux choix, « Sacrifices » (offrandes et sacrifices) et « Unions » (statuts et unions interdites).
    quick.korbanot = quickAction('btn-holiness', HOME_TOOL_BUTTONS.korbanot[0], quickLabel('viewprofile.qa_korbanot', HOME_TOOL_BUTTONS.korbanot[1]),
        `title="${escapeHtml(quickLabel('viewprofile.qa_korbanot', HOME_TOOL_BUTTONS.korbanot[1]))}" aria-expanded="false" aria-controls="holiness-picker"`);
    // « Textes » (profil Religieux) déplie trois choix : « Mitsvot » (commandements et principes, avec leurs sources), « Tikkoun » (le rouleau) et « Tanakh ».
    quick.commandments = quickAction('btn-textes', HOME_TOOL_BUTTONS.commandments[0], quickLabel('viewprofile.qa_commandments', HOME_TOOL_BUTTONS.commandments[1]),
        `title="${escapeHtml(quickLabel('viewprofile.qa_commandments', HOME_TOOL_BUTTONS.commandments[1]))}" aria-expanded="false" aria-controls="texts-picker"`);
    const gridSection = document.createElement('section');
    // Pas de marge propre sur téléphone : la grille suit la carte de niveau de près (voir .home-quick-grid).
    gridSection.className = 'w-full home-quick-grid';
    // Les volets dépliés sous une rangée (un seul ouvert à la fois, voir HOME_PICKERS) : chacun suit le bouton
    // qui l'ouvre, où que la disposition du profil place ce bouton (clé = bouton rond).
    const PICKERS = {
        genealogy: `
        <div class="challenge-picker hidden" id="genealogy-picker">
            <button type="button" class="challenge-picker-btn" id="btn-genealogy-tanakh">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">תנ״ך</span>
                <span>${t('categories.genealogy_tanakh')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-genealogy-sages">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">חכמים</span>
                <span>${t('categories.genealogy_sages')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-genealogy-hassidout">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">חסידות</span>
                <span>${t('categories.genealogy_hassidout')}</span>
            </button>
        </div>
        `,
        korbanot: `
        <div class="challenge-picker hidden" id="holiness-picker">
            <button type="button" class="challenge-picker-btn" id="btn-holiness-sacrifices">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">קרבנות</span>
                <span>${t('categories.holiness_sacrifices')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-holiness-tsaraat">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">צרעת</span>
                <span>${t('categories.holiness_tsaraat')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-holiness-unions">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">עריות</span>
                <span>${t('categories.holiness_unions')}</span>
            </button>
        </div>
        `,
        discover: `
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
        </div>
        `,
        daily: `
        <div class="challenge-picker hidden" id="challenge-picker">
            <button type="button" class="challenge-picker-btn" id="btn-challenge-daily">
                <span class="challenge-picker-icon" aria-hidden="true">⏳</span>
                <span>${(typeof t === 'function' ? t('categories.special_daily') : 'Quiz historique du jour')}</span>
                <small class="challenge-status"></small>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-challenge-geo-daily">
                <span class="challenge-picker-icon" aria-hidden="true">🌍</span>
                <span>${(typeof t === 'function' ? t('categories.special_geo_daily') : 'Quiz géographique du jour')}</span>
                <small class="challenge-status"></small>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-challenge-weekly">
                <span class="challenge-picker-icon">🗓️</span>
                <span>${(typeof t === 'function' ? t('categories.special_weekly') : 'Défi hebdomadaire')}</span>
                <small class="challenge-status"></small>
            </button>
            <button type="button" class="challenge-picker-btn portrait-day-btn hidden" id="btn-challenge-portrait">
                <span class="challenge-picker-icon" aria-hidden="true">🖼️</span>
                <span class="portrait-day-text">
                    <span class="portrait-day-title">${t('whois.daily_title')}</span>
                    <small class="portrait-day-status" id="portrait-day-status"></small>
                </span>
            </button>
        </div>
        `,
        dictionaries: `
        <div class="challenge-picker hidden" id="dictionaries-picker">
            <button type="button" class="challenge-picker-btn" id="btn-dictionary-hebrew">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">עברית</span>
                <span>${t('categories.dictionaries_hebrew')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-dictionary-aramaic">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">ארמית</span>
                <span>${t('categories.dictionaries_aramaic')}</span>
            </button>
        </div>
        `,
        commandments: `
        <div class="challenge-picker hidden" id="texts-picker">
            <button type="button" class="challenge-picker-btn" id="btn-texts-saints">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">מצוות</span>
                <span>${t('categories.texts_essentiel')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-texts-torah">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">תיקון</span>
                <span>${t('categories.texts_torah')}</span>
            </button>
            <button type="button" class="challenge-picker-btn" id="btn-texts-tanakh">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">תנ״ך</span>
                <span>${t('categories.texts_tanakh')}</span>
            </button>
        </div>
        `,
    };
    const rowHtml = (keys, id) => `<div class="quick-actions-row" id="${id}">${keys.map((k) => quick[k]).join('')}</div>${keys.map((k) => PICKERS[k] || '').join('')}`;
    // Un volet dont le bouton n'est pas sur cette disposition (ex. « Défis » hors du profil « Religieux ») reste dans le DOM, à la fin.
    const placed = layout.row1.concat(layout.row2, layout.row3);
    const strays = Object.keys(PICKERS).filter((k) => placed.indexOf(k) === -1).map((k) => PICKERS[k]).join('');
    // Le bandeau « Aujourd'hui » (profil « Religieux ») : deux cartes au-dessus des boutons ronds, ouvertes en un appui.
    const todayHtml = layout.today ? `
        <div class="home-today" id="home-today" role="group" aria-label="${escapeHtml(quickLabel('categories.today_title', "Aujourd'hui"))}">
            <button type="button" class="challenge-picker-btn home-today-btn" id="btn-today-siddur">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">סידור</span>
                <span>${quickLabel('categories.today_siddur', 'Siddour')}</span>
                <small class="home-today-live" id="home-today-siddur-live"></small>
            </button>
            <button type="button" class="challenge-picker-btn home-today-btn" id="btn-today-zmanim">
                <span class="challenge-picker-icon" lang="he" dir="rtl" aria-hidden="true">זמנים</span>
                <span>${quickLabel('categories.today_zmanim', 'Zmanim')}</span>
                <small class="home-today-live" id="home-today-zmanim-live"></small>
            </button>
        </div>` : '';
    gridSection.innerHTML = `
                ${todayHtml}
                ${rowHtml(layout.row1, 'quick-actions-1')}
                ${layout.row2.length ? rowHtml(layout.row2, 'quick-actions-2') : ''}
                ${layout.row3.length ? rowHtml(layout.row3, 'quick-actions-3') : ''}
                ${strays}
            `;
    container.appendChild(gridSection);
    // Boutique (avec les pièces), Album, Amis, Équipe : une ligne sous les boutons ronds.
    if (layout.rewardsBar && typeof renderRewardsBar === 'function') renderRewardsBar(container, 'screen-categories', { compact: true, append: true });
    refreshHomeChallenges();
    if (layout.today) {
        refreshHomeToday();
        gridSection.querySelector('#btn-today-siddur').onclick = () => openTool('siddur', 'screen-categories');
        gridSection.querySelector('#btn-today-zmanim').onclick = () => openTool('zmanim', 'screen-categories');
    }

    const btnResume = gridSection.querySelector('#btn-resume');
    if (btnResume) {
        btnResume.onclick = () => {
            if (!resume) { showToast(t('categories.resume_none')); return; }
            openThemeAt(resume.ci, resume.si, resume.ti);
        };
    }
    const btnArcade = gridSection.querySelector('#btn-arcade');
    if (btnArcade) btnArcade.onclick = () => openArcade();
    const btnTools = gridSection.querySelector('#btn-tools');
    if (btnTools) btnTools.onclick = () => openTools();
    // « Retour » d'un outil ouvert d'ici ramène à l'accueil (toolBack, js/app/tools.js).
    Object.keys(HOME_TOOL_BUTTONS).forEach((tool) => {
        const btn = gridSection.querySelector('#btn-tool-' + tool);
        if (btn) btn.onclick = () => openTool(tool, 'screen-categories');
    });
    const btnAtlas = gridSection.querySelector('#btn-atlas');
    if (btnAtlas) btnAtlas.onclick = () => { atlasReturnScreen = 'screen-categories'; showScreen('screen-atlas', 'forward'); };
    const btnFav = gridSection.querySelector('#btn-favoris');
    if (btnFav) btnFav.onclick = () => openFavorites();
    const btnDisc = gridSection.querySelector('#btn-discover');
    // « Découvrir » propose un événement ou un personnage, sous forme de deux boutons dépliés sous la grille
    // (comme « Défis »). Sans aucun portrait dans la base (pack sans panthéons), il n'y a pas de choix à
    // offrir : il pioche un événement directement, comme avant.
    const discoverPicker = gridSection.querySelector('#discover-picker');
    if (btnDisc && discoverPicker) {
        btnDisc.onclick = () => {
            if (getDiscoverablePortraits().length === 0) { discoverRandomEvent(); return; }
            const nowOpen = discoverPicker.classList.toggle('hidden') === false;
            btnDisc.setAttribute('aria-expanded', String(nowOpen));
            // Un seul volet à la fois.
            if (nowOpen) closePickersExcept(gridSection, '#discover-picker');
        };
        gridSection.querySelector('#btn-discover-event').onclick = () => discoverRandomEvent();
        gridSection.querySelector('#btn-discover-person').onclick = () => discoverRandomPortrait();
        gridSection.querySelector('#btn-discover-country').onclick = () => discoverCountry();
    }
    // Le bouton « Défis » ne lance plus directement le Défi du jour : il
    // déplie/replie un choix entre Défi du jour et Défi hebdomadaire, sous
    // forme de boutons côte à côte sous la grille (voir #challenge-picker
    // en CSS).
    const btnDay = gridSection.querySelector('#btn-daily');
    const challengePicker = gridSection.querySelector('#challenge-picker');
    if (btnDay && challengePicker) {
        btnDay.onclick = () => {
            const nowOpen = challengePicker.classList.toggle('hidden') === false;
            btnDay.setAttribute('aria-expanded', String(nowOpen));
            if (nowOpen) closePickersExcept(gridSection, '#challenge-picker');
        };
    }
    const btnChallengeDaily = gridSection.querySelector('#btn-challenge-daily');
    if (btnChallengeDaily) btnChallengeDaily.onclick = () => startDailyChallenge();
    const btnChallengeWeekly = gridSection.querySelector('#btn-challenge-weekly');
    if (btnChallengeWeekly) btnChallengeWeekly.onclick = () => startGeoQuizWeeklyFrom('screen-categories');
    // Quiz géographique du jour : le défi quotidien du Quiz des pays, lancé directement d'ici
    // (le retour ramène à l'accueil, comme pour le Quiz historique du jour).
    const btnChallengeGeoDaily = gridSection.querySelector('#btn-challenge-geo-daily');
    if (btnChallengeGeoDaily) btnChallengeGeoDaily.onclick = () => startGeoQuizDailyFrom('screen-categories');
    // Le Quiz de simultanéité vit désormais dans la salle de jeux (carte « Jeux de réflexion »).
    // Portrait du jour : un compagnon non classé du Défi du jour, qui n'apparaît que si la base a des portraits.
    const btnPortrait = gridSection.querySelector('#btn-challenge-portrait');
    if (btnPortrait) {
        btnPortrait.onclick = () => startPortraitOfTheDay();
        refreshPortraitDayButton(btnPortrait);
    }
    // « Dictionnaires » (profil « Religieux ») : déplie « Hébreu » et « Araméen » sous la grille, comme « Défis » ; un seul volet à la fois.
    // « Retour » d'un dictionnaire ouvert d'ici ramène à l'accueil.
    // « Généalogie » (profil « Religieux ») : déplie « Tanakh » (la généalogie biblique) et « Sages » (la chaîne de transmission).
    // Un seul volet à la fois, parmi « Défis », « Hasard », « Dictionnaires », « Généalogie » et « Sainteté ».
    const btnGen = gridSection.querySelector('#btn-genealogy');
    const genPicker = gridSection.querySelector('#genealogy-picker');
    if (btnGen && genPicker) {
        btnGen.onclick = () => {
            const nowOpen = genPicker.classList.toggle('hidden') === false;
            btnGen.setAttribute('aria-expanded', String(nowOpen));
            if (nowOpen) closePickersExcept(gridSection, '#genealogy-picker');
        };
        gridSection.querySelector('#btn-genealogy-tanakh').onclick = () => openTool('genealogy', 'screen-categories');
        gridSection.querySelector('#btn-genealogy-sages').onclick = () => openTool('transmission', 'screen-categories');
        gridSection.querySelector('#btn-genealogy-hassidout').onclick = () => openTool('hassidout', 'screen-categories');
    }
    // « Sainteté » (profil « Religieux ») : déplie « Sacrifices » (offrandes et sacrifices), « Plaies » (la tsaraat) et « Unions » (statuts et unions).
    // « Retour » d'un de ces outils ramène à l'accueil.
    const btnHoliness = gridSection.querySelector('#btn-holiness');
    const holinessPicker = gridSection.querySelector('#holiness-picker');
    if (btnHoliness && holinessPicker) {
        btnHoliness.onclick = () => {
            const nowOpen = holinessPicker.classList.toggle('hidden') === false;
            btnHoliness.setAttribute('aria-expanded', String(nowOpen));
            if (nowOpen) closePickersExcept(gridSection, '#holiness-picker');
        };
        gridSection.querySelector('#btn-holiness-sacrifices').onclick = () => openTool('korbanot', 'screen-categories');
        gridSection.querySelector('#btn-holiness-unions').onclick = () => openTool('statuts', 'screen-categories');
        gridSection.querySelector('#btn-holiness-tsaraat').onclick = () => openTool('tsaraat', 'screen-categories');
    }
    const btnDicts = gridSection.querySelector('#btn-dictionaries');
    const dictsPicker = gridSection.querySelector('#dictionaries-picker');
    if (btnDicts && dictsPicker) {
        btnDicts.onclick = () => {
            const nowOpen = dictsPicker.classList.toggle('hidden') === false;
            btnDicts.setAttribute('aria-expanded', String(nowOpen));
            if (nowOpen) closePickersExcept(gridSection, '#dictionaries-picker');
        };
        gridSection.querySelector('#btn-dictionary-hebrew').onclick = () => openTool('lexicon', 'screen-categories');
        gridSection.querySelector('#btn-dictionary-aramaic').onclick = () => openTool('gemara', 'screen-categories');
    }
    const btnTexts = gridSection.querySelector('#btn-textes');
    const textsPicker = gridSection.querySelector('#texts-picker');
    if (btnTexts && textsPicker) {
        btnTexts.onclick = () => {
            const nowOpen = textsPicker.classList.toggle('hidden') === false;
            btnTexts.setAttribute('aria-expanded', String(nowOpen));
            if (nowOpen) closePickersExcept(gridSection, '#texts-picker');
        };
        gridSection.querySelector('#btn-texts-torah').onclick = () => openTool('torahReader', 'screen-categories');
        gridSection.querySelector('#btn-texts-saints').onclick = () => openTool('commandments', 'screen-categories');
        gridSection.querySelector('#btn-texts-tanakh').onclick = () => openTool('tanakh', 'screen-categories');
    }
    const btnReligious = gridSection.querySelector('#btn-religious-games');
    if (btnReligious) btnReligious.onclick = () => openReligiousGames('screen-categories');
    const btnRev = gridSection.querySelector('#btn-reviser');
    if (btnRev) btnRev.onclick = () => showScreen('screen-revision-hub');

    // Le récit à lire ou à reprendre (js/app/recits.js), sous les boutons ronds.
    if (layout.recitsCard && typeof renderRecitsHomeCard === 'function') renderRecitsHomeCard(container);

    // Le bandeau des mondes / niveaux, entre les boutons ronds et les catégories.
    if (layout.pathCard) renderPathBanner(container);

    // --- BROWSE ARCHIVES (Categories) ---
    const catSection = document.createElement('section');
    catSection.className = 'w-full pb-xl';
    catSection.style.paddingBottom = '80px';
    const catGrid = document.createElement('div');
    catGrid.id = 'cat-grid';
    catGrid.style.display = 'grid';
    catGrid.style.gridTemplateColumns = (typeof window !== 'undefined' && window.innerWidth >= 768) ? 'repeat(3, minmax(0, 1fr))' : 'repeat(1, minmax(0, 1fr))';
    catGrid.style.gap = '16px';
    catGrid.style.marginTop = '32px';
    catSection.appendChild(catGrid);
    container.appendChild(catSection);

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

        const card = document.createElement('div');
        card.className = 'relative h-32 md:h-40 rounded-[24px] overflow-hidden group cursor-pointer shadow-executive';
        card.style.height = '140px';
        card.style.borderRadius = '24px';
        card.style.overflow = 'hidden';
        card.style.position = 'relative';
        card.style.boxShadow = '0px 10px 30px rgba(0, 26, 75, 0.05)';
        card.style.marginBottom = '12px';
        card.style.cursor = 'pointer';

        card.innerHTML = `
                    <div class="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105" style="background-image: url('${bgImg}'); background-color: var(--primary-blue, #001a4b); position: absolute; inset: 0;"></div>
                    <div class="category-card-veil"></div>
                    <div class="absolute bottom-0 left-0 p-md w-full" style="position: absolute; bottom: 0; left: 0; padding: 16px;">
                        <h4 class="font-headline-md text-on-primary" style="color: white; font-weight: 700; font-size: 20px; text-shadow: 0 2px 4px rgba(0,0,0,0.5);">${escapeHtml(cardName)}</h4>
                        <p class="font-label-sm text-primary-fixed-dim mt-xs" style="color: #fff; font-size: 12px; margin-top: 4px; text-shadow: 0 1px 4px rgba(0,0,0,0.7);">${cat.subcategories ? t('themes.subcategories_count', { count: cat.subcategories.length }) : (cat.isCustomCategory ? t('themes.your_themes') : t('themes.select_cta'))}</p>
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

