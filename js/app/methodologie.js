// =========================================================================
// === HISTORIAXE — MÉTHODOLOGIE (lycée) ===
// =========================================================================
// Une fiche HTML autonome (assets/methodologie/lycee.html) qui réunit la méthode et les grilles
// d'évaluation de la question problématisée, de l'analyse de documents et du croquis — même
// esthétique et même contrainte d'autonomie que les rapports du jury (voir js/app/rapports.js :
// pas de script hors filtres d'affichage, aucune ressource externe hors polices).
// La carte rejoint la rangée Mode Carte / Chrono-Géo, à droite, mais seulement sur l'écran
// « Programmes du lycée » lui-même (pas sur chaque classe) : même emplacement et même couleur
// qu'« Année entière » (voir js/app/themes-screens.js : LYCEE_PROGRAMS_NAME).

const METHODOLOGIE_FILE = 'assets/methodologie/lycee.html';

function buildMethodologieCard() {
    const card = document.createElement('div');
    card.className = 'special-card geo-mode-card methodo-mode-card';
    card.style.background = 'linear-gradient(135deg, #7D4A0B, #A65F0E)';
    card.innerHTML = `
        <div class="special-card-title">${t('methodologie.mode_title')}</div>
        <div class="special-card-subtitle">${t('methodologie.mode_subtitle')}</div>
    `;
    card.onclick = openMethodologie;
    A11y.activatable(card);
    return card;
}

// Un seul document : on ouvre directement le cadre, sans passer par une liste intermédiaire.
function openMethodologie() {
    const frame = document.getElementById('methodologie-frame');
    frame.title = t('methodologie.title');
    frame.src = METHODOLOGIE_FILE;
    showScreen('screen-methodologie', 'forward');
}

// Sortir vide le cadre : le document cesse de tourner en arrière-plan.
function closeMethodologie() {
    document.getElementById('methodologie-frame').removeAttribute('src');
    showScreen('screen-subcategories', 'back');
}
