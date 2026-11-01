// =========================================================================
// === POISSON D'AVRIL : VRAI OU CANULAR ? (écran) ===
// =========================================================================
// Les règles sont dans js/minigamesCore.js (pur, testé), les défis dans js/aprilFoolContent.js, l'écran dans js/app/mixedgame.js. Le jeu se lance depuis
// l'écran « Quiz des fêtes » (`screen-fetes`), le 1er avril seulement, et lui rend la main. Dix défis de trois sortes — « vrai ou faux », « la vraie guerre »
// parmi quatre noms, quatre événements à classer par date — autant de parties qu'on veut ; dix sur dix offre à Clio son costume de bouffon.

// La date d'aujourd'hui : une fonction à part, que les tests remplacent pour jouer « un 1er avril ».
function aprilfoolNow() {
    return new Date();
}

const aprilfoolScreen = createMixedScreen({
    id: 'aprilfool', i18n: 'aprilfool', storageKey: () => APRILFOOL_KEY, now: () => aprilfoolNow(),
    isOpen: now => MiniGamesCore.aprilfoolOpen(now), create: () => MiniGamesCore.createAprilFool(),
    normalize: raw => MiniGamesCore.normalizeAprilFool(raw), record: (p, score) => MiniGamesCore.aprilfoolRecord(p, score), gift: MiniGamesCore.APRILFOOL_GIFT
});

// La partie en cours (lue par les tests) et les actions du HTML.
Object.defineProperty(window, 'aprilfoolGame', { get: () => aprilfoolScreen.game });
function aprilfoolProgress() { return aprilfoolScreen.progress(); }
function aprilfoolIsOpen() { return aprilfoolScreen.isOpen(); }
function openAprilFool(fromScreen) { aprilfoolScreen.open(fromScreen); }
function aprilfoolBack() { aprilfoolScreen.back(); }
function aprilfoolStart() { aprilfoolScreen.start(); }
function aprilfoolContinue() { aprilfoolScreen.continue(); }
