// La barre d'onglets : les cinq lieux de l'app.
//
//   Aujourd'hui  — ce qu'on fait maintenant : reprendre, défis du jour, révisions dues, Chemin, récit ;
//   Explorer     — choisir quoi apprendre : recherche, catégories, Atlas, favoris, récits, hasard ;
//   Chemin       — le Chemin du Temps, avec la Boutique et l'Album (profil « Concours » : Réviser à la place) ;
//   Atelier      — la Salle de jeux et les outils ;
//   Moi          — compte, grade, trophées, ligue, progression, amis, équipe, réglages.
//
// « Aujourd'hui » et « Explorer » sont deux vues du même écran (#screen-categories, voir initCategories) : tout
// le code qui « revient à l'accueil » par showScreen('screen-categories') retrouve ainsi la vue d'où l'on venait.
//
// La barre n'apparaît que sur les écrans où l'on navigue (TAB_SCREENS) ; en partie, dans une leçon ou un outil,
// elle disparaît. Elle suit l'écran VISIBLE (observateur ci-dessous) et non les appels à showScreen : un écran
// affiché par un autre chemin est donc pris en compte aussi.

// La vue de l'accueil : 'today' ou 'explore'.
let homeTab = 'today';
// L'onglet allumé. Un écran partagé (Boutique, Amis, Récits…) garde celui d'où l'on vient.
let activeTab = 'today';

// Icônes au trait, d'une seule couleur (currentColor) : une même famille pour toute la barre.
const TAB_ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    explore: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    path: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
    revision: '<path d="M19 12a7 7 0 0 1-12.3 4.6M5 12a7 7 0 0 1 12.3-4.6"/><path d="M17.5 3.5v4h-4M6.5 20.5v-4h4"/>',
    atelier: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><circle cx="16.75" cy="16.75" r="3.25"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-5.5 7.5-5.5s6.500 1.500 7.500 5.500"/>'
};

// L'écran → son onglet. '' : l'écran montre la barre sans changer l'onglet allumé. Un écran absent d'ici la masque.
const TAB_SCREENS = {
    'screen-categories': null, // suit homeTab
    'screen-subcategories': 'explore',
    'screen-themes': 'explore',
    'screen-gallery': 'explore',
    'screen-recits': '',
    'screen-path': 'path',
    'screen-shop': '',
    'screen-album': '',
    'screen-revision-hub': 'revision',
    'screen-tools': 'atelier',
    'screen-arcade': 'atelier',
    'screen-geo': 'atelier',
    'screen-geo-area': 'atelier',
    'screen-me': 'me',
    'screen-ranks': 'me',
    'screen-friends': '',
    'screen-team': ''
};

function tabsOfProfile() {
    return ViewProfile.layout(currentViewProfile()).tabs;
}

function openHomeTab(view, direction) {
    homeTab = view === 'explore' ? 'explore' : 'today';
    showScreen('screen-categories', direction);
}

function openMe() {
    showScreen('screen-me');
    if (typeof updateHeaderProfileBar === 'function') updateHeaderProfileBar();
}

// « Progression » (onglet Moi) : le hub de révision, ouvert sur son onglet de progression.
function meOpenProgress() {
    showScreen('screen-revision-hub', 'forward');
    if (typeof switchRevisionHubTab === 'function') switchRevisionHubTab('progress');
}

function openTab(key) {
    if (key === 'today' || key === 'explore') openHomeTab(key);
    else if (key === 'path') openPath();
    else if (key === 'revision') showScreen('screen-revision-hub');
    else if (key === 'atelier') openTools();
    else if (key === 'me') openMe();
}

// Construit les boutons de la barre pour le profil courant (voir ViewProfile.layout().tabs).
function renderTabBar() {
    const bar = document.getElementById('app-tabbar');
    if (!bar || typeof ViewProfile === 'undefined') return;
    const label = (key) => (typeof t === 'function' ? t('tabs.' + key) : key);
    bar.innerHTML = tabsOfProfile().map((key) => `
        <button type="button" class="app-tab" id="tab-${key}" data-tab="${key}">
            <span class="app-tab-icon"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${TAB_ICONS[key]}</svg><span class="app-tab-dot hidden" aria-hidden="true"></span></span>
            <span class="app-tab-label">${escapeHtml(label(key))}</span>
        </button>`).join('');
    bar.querySelectorAll('.app-tab').forEach((btn) => { btn.onclick = () => openTab(btn.dataset.tab); });
    // Un relevé discret des demandes d'ami en attente (au plus toutes les cinq minutes), pour la pastille de « Moi ».
    if (typeof friendsPrefetch === 'function') friendsPrefetch();
    if (typeof suggestionsNewsCheck === 'function') suggestionsNewsCheck();
    syncTabBar();
    refreshTabBadges();
}

function visibleScreenId() {
    const screen = Array.from(document.querySelectorAll('body > div[id^="screen-"]')).find((d) => !d.classList.contains('hidden'));
    return screen ? screen.id : null;
}

// Montre ou masque la barre selon l'écran affiché, et allume l'onglet de cet écran.
function syncTabBar() {
    const bar = document.getElementById('app-tabbar');
    if (!bar) return;
    const screenId = visibleScreenId();
    const known = screenId !== null && Object.prototype.hasOwnProperty.call(TAB_SCREENS, screenId);
    bar.classList.toggle('hidden', !known);
    document.body.classList.toggle('has-tabbar', known);
    if (!known) return;
    let tab = TAB_SCREENS[screenId];
    if (screenId === 'screen-categories') tab = homeTab;
    const tabs = tabsOfProfile();
    // Un onglet absent de ce profil (Réviser hors « Concours », le Chemin en « Concours ») n'allume rien de neuf.
    if (tab && tabs.indexOf(tab) !== -1) activeTab = tab;
    if (tabs.indexOf(activeTab) === -1) activeTab = 'today';
    bar.querySelectorAll('.app-tab').forEach((btn) => {
        const on = btn.dataset.tab === activeTab;
        btn.classList.toggle('is-active', on);
        if (on) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
    });
}

// Les pastilles de la barre. « Aujourd'hui » : il reste un défi classé à jouer (profils qui ont les défis).
// « Moi » : des demandes d'ami attendent ; leur nombre s'affiche aussi sur la ligne « Amis » de l'onglet.
function refreshTabBadges() {
    const dot = document.querySelector('#tab-today .app-tab-dot');
    if (dot && typeof homeChallengesStatus === 'function') {
        const shown = ViewProfile.layout(currentViewProfile()).todayItems.indexOf('challenges') !== -1;
        const status = homeChallengesStatus();
        const left = ['daily', 'geo', 'weekly'].filter((k) => !status[k]).length;
        dot.classList.toggle('hidden', !shown || left === 0);
    }
    const pending = typeof friendsPendingCount === 'function' ? friendsPendingCount() : 0;
    const meDot = document.querySelector('#tab-me .app-tab-dot');
    if (meDot) meDot.classList.toggle('hidden', pending === 0);
    const count = document.getElementById('me-friends-count');
    if (count) {
        count.textContent = pending > 0 ? String(pending) : '';
        count.classList.toggle('hidden', pending === 0);
    }
}

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        let queued = false;
        const observer = new MutationObserver(() => {
            if (queued) return;
            queued = true;
            Promise.resolve().then(() => { queued = false; syncTabBar(); });
        });
        document.querySelectorAll('body > div[id^="screen-"]').forEach((screen) => {
            observer.observe(screen, { attributes: true, attributeFilter: ['class'] });
        });
    });
}
