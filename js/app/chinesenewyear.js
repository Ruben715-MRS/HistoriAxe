// =========================================================================
// === NOUVEL AN CHINOIS : LE DÉFI DES DOUZE ANIMAUX (écran) ===
// =========================================================================
// Les règles sont dans js/minigamesCore.js (pur, testé), les défis dans js/chineseNewYearContent.js, l'écran dans js/app/mixedgame.js. Le jeu se lance
// depuis l'écran « Quiz des fêtes » (`screen-fetes`), du 25 janvier au 19 février seulement, et lui rend la main. Dix défis : « vrai ou faux » sur les
// traditions, questions à choix multiple, « quel animal pour cette année ? » calculés, et deux classements (la course des animaux, les étapes de la fête) —
// autant de parties qu'on veut ; dix sur dix offre à Clio sa tenue du Nouvel An chinois.

// La date d'aujourd'hui : une fonction à part, que les tests remplacent pour jouer « un 10 février ».
function chinesenewyearNow() {
    return new Date();
}

const chinesenewyearScreen = createMixedScreen({
    id: 'chinesenewyear', i18n: 'chinesenewyear', storageKey: () => CHINESENEWYEAR_KEY, now: () => chinesenewyearNow(),
    isOpen: now => MiniGamesCore.chinesenewyearOpen(now), create: () => MiniGamesCore.createChineseNewYear(),
    normalize: raw => MiniGamesCore.normalizeChineseNewYear(raw), record: (p, score) => MiniGamesCore.chinesenewyearRecord(p, score), gift: MiniGamesCore.CNY_GIFT
});

Object.defineProperty(window, 'chinesenewyearGame', { get: () => chinesenewyearScreen.game });
function chinesenewyearProgress() { return chinesenewyearScreen.progress(); }
function chinesenewyearIsOpen() { return chinesenewyearScreen.isOpen(); }
function openChineseNewYear(fromScreen) { chinesenewyearScreen.open(fromScreen); }
function chinesenewyearBack() { chinesenewyearScreen.back(); }
function chinesenewyearStart() { chinesenewyearScreen.start(); }
function chinesenewyearContinue() { chinesenewyearScreen.continue(); }
