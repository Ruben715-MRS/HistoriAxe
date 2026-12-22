// =========================================================================
// === HISTORIAXE — MODULE DE STOCKAGE PERSISTANT (STORAGE & SRS) ===
// =========================================================================

const SETTINGS_KEY = 'historiaxe_settings';
const SRS_KEY = 'historiaxe_srs_v1';
const PROGRESS_KEY = 'historiaxe_progress_v1';
const FAVORITES_KEY = 'historiaxe_favorites';
const CUSTOM_THEMES_KEY = 'historiaxe_custom_themes';
const CUSTOM_EVENTS_KEY = 'historiaxe_custom_events';
const LEADERBOARD_KEY = 'historiaxe_daily_leaderboard_v1';
const STREAK_KEY = 'historiaxe_streak_v1';
// Jours de repos de la série (js/streakCore.js) : jours fixes, préréglage « calendrier juif », congés. Synchronisé avec le compte.
const STREAK_REST_KEY = 'historiaxe_streak_rest_v1';
const GAMIFICATION_KEY = 'historiaxe_gamification_v1';
const LANG_KEY = 'historiaxe_language_v1';
const INSTALLED_LANGS_KEY = 'historiaxe_installed_languages_v1';
const DEVICE_ID_KEY = 'historiaxe_device_id_v1';
const PSEUDO_KEY = 'historiaxe_pseudo_v1';
const ONBOARDING_KEY = 'historiaxe_onboarding_v1';
const RECAP_LOG_KEY = 'historiaxe_recap_log_v1';
const WEEKLY_XP_KEY = 'historiaxe_weekly_xp_v1';
// Portrait du jour (voir js/app.js: startPortraitOfTheDay) : la réponse du joueur à celui d'aujourd'hui,
// { date, chosenId, correct }. Propre à l'appareil et volontairement hors de SYNC_KEYS : c'est une
// habitude du jour, pas une progression, et elle ne vaut que pour la date qu'elle porte.
// Premier essai du Quiz historique du jour (voir js/daily.js) : synchronisé avec le compte, pour qu'un défi joué sur un
// appareil apparaisse comme joué sur les autres (fusion : mergeDailyAttempt).
const DAILY_FIRST_ATTEMPT_KEY = 'historiaxe_daily_first_attempt_v1';
const PORTRAIT_DAY_KEY = 'historiaxe_portrait_day_v1';
// Série de semaines consécutives au Défi hebdomadaire (voir
// weeklyChallengeStreakRecordToday ci-dessous) — sans rapport avec
// WEEKLY_XP_KEY (ligue hebdomadaire par XP cumulé, feature distincte).
// Dernier thème ouvert (« Reprendre » sur l'écran des catégories) : { themeId, at }. Une habitude de
// l'appareil, hors de SYNC_KEYS comme PORTRAIT_DAY_KEY. Les groupes repliés de l'écran des modes
// ({ express: true… }) suivent le même principe.
const LAST_THEME_KEY = 'historiaxe_last_theme_v1';
const MODES_GROUPS_KEY = 'historiaxe_modes_groups_v1';
const WEEKLY_CHALLENGE_STREAK_KEY = 'historiaxe_weekly_challenge_streak_v1';
// Le Chemin du Temps : étoiles et meilleur score par niveau (js/pathCore.js: normalizeProgress).
// Synchronisé : c'est de la progression, on ne la perd pas en changeant d'appareil.
const PATH_PROGRESS_KEY = 'historiaxe_path_v1';
// Les récompenses : pièces, série de victoires, cartes de personnages, achats de la boutique
// (js/rewardsCore.js: normalizeState). Synchronisé, comme le reste de la progression.
const REWARDS_KEY = 'historiaxe_rewards_v1';
// L'équipe de classe rejointe ou créée ({ code, role: 'member' | 'teacher', name }) : synchronisée, pour qu'un élève
// connecté à un compte retrouve son équipe sur tous ses appareils.
const TEAM_KEY = 'historiaxe_team_v1';
// Les records et l'historique du quiz des pays ({ v, best: { <réglage>: { score, correct, total, at } }, history: [parties] },
// js/geoQuizSessionCore.js) : synchronisés avec le compte, fusionnés par mergeGeoQuiz. Les réglages de la dernière partie
// (zone, difficulté, longueur, chrono) sont propres à l'appareil, hors de SYNC_KEYS.
const GEOQUIZ_KEY = 'historiaxe_geoquiz_v1';
const GEOQUIZ_PREFS_KEY = 'historiaxe_geoquiz_prefs_v1';
// Les records et les dernières parties du jeu « Relief : où est… ? » ({ v, best: { <sélection>: { score, at } }, history, games, exact },
// js/physicalMapsCore.js) : synchronisés avec le compte, fusionnés par mergePhysical.
const PHYSICAL_KEY = 'historiaxe_physical_v1';
// Maîtrise des départements, des régions de France et des zones des cinq pays détaillés (js/geoMasteryCore.js) : synchronisée avec le
// compte, fusionnée par mergeGeoMastery. Les pays ont la leur dans l'état du Quiz des pays.
const GEOMASTERY_KEY = 'historiaxe_geomastery_v1';
// Le vocabulaire hébreu du jeu « Mots essentiels » (js/lexiconGameCore.js) : { v: 1, words: { <numéro de Strong>: { box, lastReviewed,
// failCount, successCount } } }, les mêmes boîtes à échéances que la révision des événements (js/srs.js). Synchronisé avec le compte :
// la fusion entre appareils est la fusion générale (mergeValues), qui garde, mot par mot, la révision la plus récente.
const LEXICON_KEY = 'historiaxe_lexicon_v1';
// Le vocabulaire araméen du jeu « Mots de la Guémara » (js/gemaraGameCore.js) : { v: 1, cards: { <identifiant>: { box, lastReviewed, failCount,
// successCount } } }, l'identifiant étant un préfixe (w mot, a abréviation, s sage) et les lettres de l'écriture (« w:מאי »). Mêmes boîtes à échéances
// que le vocabulaire hébreu, même fusion entre appareils (mergeValues : la révision la plus récente de chaque carte gagne).
const GEMARA_KEY = 'historiaxe_gemara_v1';
// Le choix de la section jouée (tout, mots, abréviations, sages) : propre à l'appareil, hors de SYNC_KEYS.
const GEMARA_PREFS_KEY = 'historiaxe_gemgame_prefs_v1';
// La mémoire du jeu « Mots proches » (js/dictionnaireGameCore.js, dictionnaire d'histoire et de géographie) : { v: 1, cards: { <identifiant de terme, « 1-1 »>:
// { box, lastReviewed, failCount, successCount } } } — mêmes boîtes que les autres jeux de vocabulaire. Synchronisée avec le compte (SYNC_KEYS).
const DICTGAME_KEY = 'historiaxe_dictgame_v1';
// Le choix de la sorte de questions et du domaine, et le meilleur score : propres à l'appareil, hors de SYNC_KEYS.
const DICTGAME_PREFS_KEY = 'historiaxe_dictgame_prefs_v1';
const DICTGAME_BEST_KEY = 'historiaxe_dictgame_best_v1';
// Le choix de la section du jeu « Maîtres et élèves » (Pirké Avot, tannaïm, tout) : propre à l'appareil, hors de SYNC_KEYS.
const TRANSMISSION_PREFS_KEY = 'historiaxe_trgame_prefs_v1';
// Calendrier de l'Avent historique : { <année civile>: { <jour>: true | false } } (js/app/minigames.js). Synchronisé : une case ouverte
// sur un appareil l'est sur les autres, sinon les cadeaux de l'Avent dépendraient de l'appareil. La fusion générique suffit (union des cases).
const ADVENT_KEY = 'historiaxe_advent_v1';
// Quiz d'Halloween : { best, plays } (js/app/halloween.js). Synchronisé : la fusion générique garde le meilleur score des appareils.
const HALLOWEEN_KEY = 'historiaxe_halloween_v1';
// Poisson d'avril : { best, plays } (js/app/aprilfool.js), synchronisé de la même façon.
const APRILFOOL_KEY = 'historiaxe_aprilfool_v1';
// Nouvel An chinois : { best, plays } (js/app/chinesenewyear.js), synchronisé de la même façon.
const CHINESENEWYEAR_KEY = 'historiaxe_chinesenewyear_v1';
// Récits (js/app/recits.js) : { etat: { <id du récit>: { ch, y, at } }, finis: { <id du récit>: date } } — le chapitre ouvert, la
// part lue de ce chapitre et la date de la dernière lecture ; à part, la date de fin de lecture. Synchronisé : la fusion
// générique garde, pour chaque récit, la position la plus récente (champ `at`), et un récit fini sur un appareil l'est partout.
const RECITS_KEY = 'historiaxe_recits_v1';
// Taille du texte des récits : propre à l'appareil, hors de SYNC_KEYS.
const RECITS_PREFS_KEY = 'historiaxe_recits_prefs_v1';
// Leçons (js/app/lecons.js) : { lues: { <id>: date }, quiz: { <id>: { best, total } } }. Synchronisé : la fusion générique garde
// l'union des leçons lues et le meilleur score de chaque quiz.
const LECONS_KEY = 'historiaxe_lecons_v1';
const GEOQUIZ_HISTORY_MAX = 50;
// Ce que Clio sait du joueur ({ greetedDate, introSeen, last: { <événement>: <dernière phrase> } }) : propre à l'appareil,
// hors de SYNC_KEYS — une salutation par jour et par appareil, pas par compte.
const CLIO_KEY = 'historiaxe_clio_v1';

// Clés dont le contenu est envoyé/reçu par la synchronisation cloud
// (api/_lib/sync.js) — progression de jeu uniquement, jamais les préférences
// d'affichage (SETTINGS_KEY), qui restent propres à chaque appareil.
const SYNC_KEYS = [SRS_KEY, PROGRESS_KEY, FAVORITES_KEY, CUSTOM_THEMES_KEY, CUSTOM_EVENTS_KEY, STREAK_KEY, STREAK_REST_KEY, GAMIFICATION_KEY, WEEKLY_CHALLENGE_STREAK_KEY, PATH_PROGRESS_KEY, REWARDS_KEY, TEAM_KEY, GEOQUIZ_KEY, PHYSICAL_KEY, GEOMASTERY_KEY, LEXICON_KEY, GEMARA_KEY, DICTGAME_KEY, ADVENT_KEY, HALLOWEEN_KEY, APRILFOOL_KEY, CHINESENEWYEAR_KEY, RECITS_KEY, LECONS_KEY, DAILY_FIRST_ATTEMPT_KEY];

const DEFAULT_SETTINGS = {
    orientation: 'auto',
    // Disposition de la frise en paysage (voir effectiveLandscapeFlow, js/app.js) :
    // 'line' = une seule ligne qui défile de gauche à droite ; 'wrap' = lignes
    // multiples, la frise revient à la ligne comme un texte (toujours lue de gauche
    // à droite) ; 'snake' = serpentin, une ligne sur deux se lit de droite à gauche
    // (Découverte seulement). Les deux dernières ne s'appliquent qu'aux grands
    // écrans (tablette, ordinateur, téléphone pliant) : un téléphone ordinaire
    // reste sur une ligne, quel que soit ce réglage.
    landscapeFlow: 'wrap',
    // Avec 'wrap' : une ligne par axe thématique (Découverte, thèmes à plusieurs axes).
    landscapeByAxis: false,
    appearance: 'auto',
    // Enchaîner les questions sans appuyer sur « Question suivante » (voir js/autoNextCore.js, js/app/auto-next.js) : 'off', 'fast', 'normal' ou 'slow'.
    autoNext: 'off',
    // La dernière vitesse choisie (pour la case des jeux, qui réactive le réglage à cette vitesse).
    autoNextLast: 'normal',
    // Fond d'écran derrière toute l'appli : 'none' (fond d'origine), 'sand', 'sky', 'sage' ou 'slate' (voir css/style.css).
    wallpaper: 'none',
    // Motif superposé au fond : 'none', 'dots', 'grid' ou 'meander' ; intensité 'low', 'medium' ou 'high'.
    wallpaperMotif: 'none',
    wallpaperIntensity: 'medium',
    axesLegendPinned: true,
    // Le nom de l'axe thématique sous chaque événement : toujours en Découverte, à la demande en partie
    // (le liseré de couleur de la carte suffit à le signaler).
    axisUnderEvents: false,
    sound: true,
    haptics: true,
    notifications: true,
    // Un réglage par type de rappel (voir js/notifications.js) ; le général ci-dessus les coiffe tous.
    notifStreak: true,
    notifDaily: true,
    notifRecap: true,
    notifReview: true,
    notifDuel: true,
    notifMilestone: true,
    notifComeback: true,
    // « Ce jour-là dans l'histoire » : sur option, décoché tant que le joueur n'a pas accepté (invitation à sa première visite
    // de l'écran, voir js/app/onthisday.js). onThisDayAsked : l'invitation a été posée, on ne la redemande plus.
    notifOnThisDay: false,
    onThisDayAsked: false,
    // Invitation à créer un compte, posée une seule fois au premier événement d'un thème personnalisé (voir
    // js/app/custom-content.js : customThemeAccountNudgeDue). Sans compte, ces créations ne vivent que sur cet
    // appareil ; un compte les sauvegarde dans le cloud (voir SYNC_KEYS) et les retrouve après réinstallation.
    customThemeAccountAsked: false,
    lang: 'fr',
    // Longueur d'une manche : combien d'événements une partie retient du
    // thème. 0 = le thème entier.
    //
    // La valeur par défaut n'est pas 0, et c'est délibéré. Jusqu'ici une
    // partie valait le thème entier : médiane de 18 événements, donc sans
    // conséquence la plupart du temps — mais « Histoire de France » en
    // compte 217 et « Inventions et découvertes » 400. Avec 3 vies, les
    // terminer est hors d'atteinte, si bien que les thèmes les plus riches
    // de la base étaient précisément les moins jouables. 20 passe au-dessus
    // de la médiane (la majorité des thèmes ne bouge donc pas) tout en
    // bornant les gros, et « Tout » reste à un tap sur l'écran des modes.
    roundLength: 20,
    // Mode que lance le bouton « Jouer » de l'écran des modes (voir js/app/play-mode.js) : un id de PLAY_MODES.
    playMode: 'classic',
    // Portraits de la galerie (js/gallery.js) : 'bw' = en noir et blanc tant que le
    // personnage n'a pas été rencontré en jeu, avec un compteur de collection ;
    // 'color' = tous en couleur, sans progression. null = la question n'a pas encore
    // été posée : elle l'est à la première ouverture de « Personnages illustres »,
    // parce que certains joueurs veulent s'instruire sans progression ni compétition.
    portraitCollection: null
};

// Longueurs proposées, dans l'ordre d'affichage. 0 = le thème entier, et
// ferme toujours la liste. Une valeur n'apparaît que sur un thème assez grand
// (voir roundLengthChoicesFor).
const ROUND_LENGTH_CHOICES = [10, 20, 50, 0];

// Les longueurs proposées dès que le thème en compte AUTANT (au moins N) ; les
// autres exigent un thème STRICTEMENT plus grand.
//
// La règle stricte évite deux boutons équivalents : sur un thème de 20
// événements, « 20 » et « Tout (20) » joueraient la même partie — et plus
// d'une centaine de thèmes du pack français ont exactement 20 événements.
// « 50 » fait exception parce que son seuil se lit « au moins 50 événements » :
// il est proposé à 50 pile, où il joue la même partie que « Tout (50) ». La
// redondance y est voulue, et ne touche que les thèmes de cette taille exacte.
const ROUND_LENGTH_INCLUSIVE = [50];

// Combien d'événements retenir, pour un réglage et un vivier donnés.
// Toujours borné par le vivier : demander 20 sur un thème de 12 en joue 12,
// sans quoi le décompte affiché en cours de partie mentirait.
function resolveRoundLength(setting, poolSize) {
    const size = Math.max(0, poolSize || 0);
    // Number(null), Number('') et Number(false) valent tous 0 — c'est-à-dire
    // « le thème entier ». Coercer sans regarder le type ferait donc qu'un
    // réglage absent ou corrompu rendrait silencieusement les parties de 217
    // placements que cette notion existe pour éviter. On n'accepte qu'un
    // nombre, ou une chaîne non vide qui en est un.
    const numeric = typeof setting === 'number'
        || (typeof setting === 'string' && setting.trim() !== '');
    const asked = numeric ? Number(setting) : NaN;
    if (!Number.isFinite(asked) || asked < 0) return Math.min(DEFAULT_SETTINGS.roundLength, size);
    if (asked === 0) return size;
    return Math.min(asked, size);
}

// Longueurs qui ont un sens pour un vivier donné, plus « Tout » : celles
// strictement inférieures à sa taille, ou égales pour ROUND_LENGTH_INCLUSIVE.
// Un thème de 8 événements n'a rien à choisir — toutes les options y joueraient
// les 8 — et le sélecteur se cache alors plutôt que d'afficher des boutons
// équivalents.
function roundLengthChoicesFor(poolSize) {
    const size = Math.max(0, poolSize || 0);
    const useful = ROUND_LENGTH_CHOICES.filter(n => n > 0
        && (ROUND_LENGTH_INCLUSIVE.includes(n) ? n <= size : n < size));
    return useful.length ? useful.concat(0) : [];
}

// Le bouton à marquer actif parmi ceux qu'affiche le sélecteur. On compare les
// tailles effectives et non les réglages bruts : « 20 » et « Tout » désignent
// la même partie sur un thème de 20, où seul « Tout » est proposé.
//
// Quand deux boutons affichés jouent la même partie — « 50 » et « Tout (50) »
// sur un thème de 50 pile — on retient celui que le joueur a réellement
// choisi : en marquer deux actifs n'aurait aucun sens. Renvoie undefined si
// aucun bouton ne correspond (réglage numérique hors liste, par exemple).
function activeRoundLengthChoice(choices, setting, poolSize) {
    const current = resolveRoundLength(setting, poolSize);
    const same = choices.filter(c => resolveRoundLength(c, poolSize) === current);
    return same.includes(setting) ? setting : same[0];
}

// --- RÉGLAGES ---
function settingsLoad() {
    try {
        return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {});
    } catch (e) {
        return Object.assign({}, DEFAULT_SETTINGS);
    }
}

function settingsSave(data) {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
    } catch (e) {}
}

function lastThemeLoad() {
    try { return JSON.parse(localStorage.getItem(LAST_THEME_KEY)) || null; }
    catch (e) { return null; }
}

function lastThemeSave(themeId) {
    try { localStorage.setItem(LAST_THEME_KEY, JSON.stringify({ themeId: themeId, at: Date.now() })); } catch (e) {}
}

function modesGroupsLoad() {
    try { return JSON.parse(localStorage.getItem(MODES_GROUPS_KEY)) || {}; }
    catch (e) { return {}; }
}

function modesGroupsSave(data) {
    try { localStorage.setItem(MODES_GROUPS_KEY, JSON.stringify(data)); } catch (e) {}
}

function portraitDayLoad() {
    try { return JSON.parse(localStorage.getItem(PORTRAIT_DAY_KEY)) || null; }
    catch (e) { return null; }
}

function portraitDaySave(data) {
    try { localStorage.setItem(PORTRAIT_DAY_KEY, JSON.stringify(data)); } catch (e) {}
}

// --- SRS (RÉPÉTITION ESPACÉE / POINTS FAIBLES) ---
function srsLoad() {
    try { return JSON.parse(localStorage.getItem(SRS_KEY)) || {}; }
    catch (e) { return {}; }
}

function srsSave(data) {
    try { localStorage.setItem(SRS_KEY, JSON.stringify(data)); } catch (e) {}
}

function srsRecord(eventId, isSuccess) {
    if (!eventId) return;
    const data = srsLoad();
    // Boîtes à échéances (js/srs.js) : une réussite avant l'échéance ne change rien.
    data[eventId] = SRS.applyResult(data[eventId], isSuccess, Date.now());
    srsSave(data);
}

// --- VOCABULAIRE HÉBREU (jeu « Mots essentiels ») ---
function lexiconLoad() {
    try {
        const raw = JSON.parse(localStorage.getItem(LEXICON_KEY));
        if (raw && typeof raw === 'object' && raw.words && typeof raw.words === 'object') return raw;
    } catch (e) { /* stockage absent ou illisible : aucune progression */ }
    return { v: 1, words: {} };
}

function lexiconSave(data) {
    try { localStorage.setItem(LEXICON_KEY, JSON.stringify(data)); } catch (e) {}
}

// Enregistre une réponse sur un mot (numéro de Strong) : mêmes boîtes que srsRecord, une réussite avant l'échéance ne change rien.
function lexiconRecord(strong, isSuccess) {
    if (!strong) return;
    const data = lexiconLoad();
    data.words[strong] = SRS.applyResult(data.words[strong], isSuccess, Date.now());
    lexiconSave(data);
}

// --- VOCABULAIRE ARAMÉEN (jeu « Mots de la Guémara ») ---
function gemaraLoad() {
    try {
        const raw = JSON.parse(localStorage.getItem(GEMARA_KEY));
        if (raw && typeof raw === 'object' && raw.cards && typeof raw.cards === 'object') return raw;
    } catch (e) { /* stockage absent ou illisible : aucune progression */ }
    return { v: 1, cards: {} };
}

function gemaraSave(data) {
    try { localStorage.setItem(GEMARA_KEY, JSON.stringify(data)); } catch (e) {}
}

// Enregistre une réponse sur une carte (identifiant « w:… », « a:… » ou « s:… ») : mêmes boîtes que lexiconRecord.
function gemaraRecord(id, isSuccess) {
    if (!id) return;
    const data = gemaraLoad();
    data.cards[id] = SRS.applyResult(data.cards[id], isSuccess, Date.now());
    gemaraSave(data);
}

// --- MÉMOIRE DU DICTIONNAIRE (jeu « Mots proches ») ---
function dictgameLoad() {
    try {
        const raw = JSON.parse(localStorage.getItem(DICTGAME_KEY));
        if (raw && typeof raw === 'object' && raw.cards && typeof raw.cards === 'object') return raw;
    } catch (e) { /* stockage absent ou illisible : aucune progression */ }
    return { v: 1, cards: {} };
}

function dictgameSave(data) {
    try { localStorage.setItem(DICTGAME_KEY, JSON.stringify(data)); } catch (e) {}
}

// Enregistre une réponse sur un terme (identifiant « 1-1 ») : mêmes boîtes que gemaraRecord.
function dictgameRecord(id, isSuccess) {
    if (!id) return;
    const data = dictgameLoad();
    data.cards[id] = SRS.applyResult(data.cards[id], isSuccess, Date.now());
    dictgameSave(data);
}

// Note : getWeakEvents() (liste des événements « points faibles » du SRS,
// utilisée pour les modes de révision) vit dans js/app.js — elle a besoin de
// getAllEventsWithLocation() pour retrouver le thème d'origine de chaque
// événement, une info que ce module (sans dépendance au reste de l'app) n'a
// pas.

// --- RÉCOMPENSES (pièces, cartes, boutique) ---
function rewardsLoad() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(REWARDS_KEY)); } catch (e) { raw = null; }
    return typeof RewardsCore !== 'undefined' ? RewardsCore.normalizeState(raw) : (raw || {});
}

function rewardsSave(state) {
    try { localStorage.setItem(REWARDS_KEY, JSON.stringify(state)); } catch (e) {}
}

// --- QUIZ DES PAYS (records, historique, réglages) ---
function geoQuizStateLoad() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(GEOQUIZ_KEY)); } catch (e) { raw = null; }
    return typeof GeoQuizSessionCore !== 'undefined' ? GeoQuizSessionCore.normalizeState(raw) : (raw || {});
}

function geoQuizStateSave(state) {
    try { localStorage.setItem(GEOQUIZ_KEY, JSON.stringify(state)); } catch (e) {}
}

// --- RELIEF : OÙ EST… ? (records, historique) ---
function physicalStateLoad() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(PHYSICAL_KEY)); } catch (e) { raw = null; }
    return typeof PhysicalMapsCore !== 'undefined' ? PhysicalMapsCore.normalizeState(raw) : (raw || {});
}

function physicalStateSave(state) {
    try { localStorage.setItem(PHYSICAL_KEY, JSON.stringify(state)); } catch (e) {}
}

// --- MAÎTRISE DES DÉPARTEMENTS, DES RÉGIONS ET DES ZONES ---
function geoMasteryLoad() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(GEOMASTERY_KEY)); } catch (e) { raw = null; }
    return typeof GeoMasteryCore !== 'undefined' ? GeoMasteryCore.normalizeState(raw) : (raw || { v: 1, layers: {} });
}

function geoMasterySave(state) {
    try { localStorage.setItem(GEOMASTERY_KEY, JSON.stringify(state)); } catch (e) {}
}

// Une réponse de plus sur un département, une région ou une zone (`layer` : voir GeoMasteryCore.LAYERS).
function geoMasteryTrack(layer, id, ok) {
    if (typeof GeoMasteryCore === 'undefined') return;
    geoMasterySave(GeoMasteryCore.track(geoMasteryLoad(), layer, id, ok));
}

// Deux appareils : voir GeoMasteryCore.merge (le plus grand compte, les dernières réponses de l'appareil le plus récent).
function mergeGeoMastery(a, b) {
    if (!isPlainObject(a)) return b;
    if (!isPlainObject(b)) return a;
    const core = typeof GeoMasteryCore !== 'undefined' ? GeoMasteryCore : require('./geoMasteryCore.js');
    return core.merge(a, b);
}

function geoQuizPrefsLoad() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(GEOQUIZ_PREFS_KEY)); } catch (e) { raw = null; }
    return typeof GeoQuizSessionCore !== 'undefined' ? GeoQuizSessionCore.normalizePrefs(raw) : (raw || {});
}

function geoQuizPrefsSave(prefs) {
    try { localStorage.setItem(GEOQUIZ_PREFS_KEY, JSON.stringify(prefs)); } catch (e) {}
}

// --- CLIO (mascotte) ---
function clioLoad() {
    try {
        var raw = JSON.parse(localStorage.getItem(CLIO_KEY)) || {};
        return {
            greetedDate: typeof raw.greetedDate === 'string' ? raw.greetedDate : null,
            introSeen: !!raw.introSeen,
            last: raw.last && typeof raw.last === 'object' ? raw.last : {}
        };
    } catch (e) {
        return { greetedDate: null, introSeen: false, last: {} };
    }
}

function clioSave(state) {
    try { localStorage.setItem(CLIO_KEY, JSON.stringify(state)); } catch (e) {}
}

// --- ÉQUIPE DE CLASSE ---
function teamLoad() {
    try {
        var raw = JSON.parse(localStorage.getItem(TEAM_KEY));
        if (raw && typeof raw.code === 'string' && /^[A-Z0-9]{6}$/.test(raw.code)) {
            return {
                code: raw.code, role: raw.role === 'teacher' ? 'teacher' : 'member', name: String(raw.name || '').slice(0, 40),
                // Étoiles gagnées hors ligne, à verser au coffre au prochain envoi réussi.
                pending: Math.max(0, Math.min(60, parseInt(raw.pending, 10) || 0)),
                // Dernier niveau de joueur communiqué au serveur (classement des membres) : évite de le renvoyer à chaque rafraîchissement.
                levelSent: Math.max(0, Math.min(50, parseInt(raw.levelSent, 10) || 0))
            };
        }
    } catch (e) {}
    return null;
}

function teamSave(team) {
    try {
        if (team) localStorage.setItem(TEAM_KEY, JSON.stringify(team));
        else localStorage.removeItem(TEAM_KEY);
    } catch (e) {}
}

// --- LE CHEMIN DU TEMPS ---
function pathProgressLoad() {
    try { return JSON.parse(localStorage.getItem(PATH_PROGRESS_KEY)) || null; }
    catch (e) { return null; }
}

function pathProgressSave(data) {
    try { localStorage.setItem(PATH_PROGRESS_KEY, JSON.stringify(data)); } catch (e) {}
}

// --- PROGRESSION & HISTORIQUE DES THEMES ---
function progressLoad() {
    try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || {}; }
    catch (e) { return {}; }
}

function progressSave(data) {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(data)); } catch (e) {}
}

function recordThemeCompletion(themeId, score, isWin) {
    if (!themeId) return;
    const p = progressLoad();
    const prev = p[themeId] || { plays: 0, wins: 0, bestScore: 0, lastPlayed: 0 };
    prev.plays += 1;
    if (isWin) prev.wins += 1;
    prev.bestScore = Math.max(prev.bestScore, score || 0);
    prev.lastPlayed = Date.now();
    p[themeId] = prev;
    progressSave(p);
}

// --- DÉVERROUILLAGE DES MODES CHRONO / EXPERT (par thème) ---
// Découverte, Entraînement et Classique sont toujours libres d'accès.
// Réussir Classique sur un thème déverrouille Chrono sur ce même thème ;
// réussir Chrono déverrouille ensuite Expert, toujours sur ce thème.
function progressRecordWin(themeId, mode) {
    if (!themeId || (mode !== 'classic' && mode !== 'chrono')) return;
    const data = progressLoad();
    const entry = data[themeId] || { classicWon: false, chronoWon: false };
    if (mode === 'classic') entry.classicWon = true;
    if (mode === 'chrono') entry.chronoWon = true;
    data[themeId] = entry;
    progressSave(data);
}

function isChronoUnlocked(themeId) {
    const data = progressLoad();
    return !!(data[themeId] && data[themeId].classicWon);
}

function isExpertUnlocked(themeId) {
    const data = progressLoad();
    return !!(data[themeId] && data[themeId].chronoWon);
}

// --- FAVORIS ---
function favoritesLoad() {
    try { return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []; }
    catch (e) { return []; }
}

function favoritesSave(list) {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(list)); } catch (e) {}
}

function isFavorite(themeId) {
    return favoritesLoad().includes(themeId);
}

function toggleFavoriteStorage(themeId) {
    const list = favoritesLoad();
    const idx = list.indexOf(themeId);
    if (idx === -1) list.push(themeId);
    else list.splice(idx, 1);
    favoritesSave(list);
    return idx === -1;
}

// --- CONTENU PERSONNALISÉ (THÈMES & ÉVÉNEMENTS) ---
// Les thèmes personnalisés peuvent venir du compte (CUSTOM_THEMES_KEY est synchronisé) : une valeur mal formée
// (pas une liste, entrée nulle, `events` qui n'est pas une liste…) ne doit jamais faire planter le chargement de
// js/app/custom-content.js, qui emporterait avec lui tous les modes de jeu des thèmes. On ne garde que ce qui est
// exploitable ; le reste est ignoré.
function sanitizeCustomThemes(raw) {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter(th => th && typeof th === 'object' && !Array.isArray(th) && typeof th.id === 'string')
        .map(th => {
            th.events = Array.isArray(th.events) ? th.events.filter(e => e && typeof e === 'object') : [];
            return th;
        });
}

// Événements ajoutés par le joueur aux thèmes officiels : { idDuThème: [événement, …] }.
function sanitizeCustomEvents(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    Object.keys(raw).forEach(id => {
        if (Array.isArray(raw[id])) out[id] = raw[id].filter(e => e && typeof e === 'object');
    });
    return out;
}

function customThemesLoad() {
    try { return sanitizeCustomThemes(JSON.parse(localStorage.getItem(CUSTOM_THEMES_KEY))); }
    catch (e) { return []; }
}

function customThemesSave(list) {
    try { localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(list)); } catch (e) {}
}

function customEventsLoad() {
    try { return sanitizeCustomEvents(JSON.parse(localStorage.getItem(CUSTOM_EVENTS_KEY))); }
    catch (e) { return {}; }
}

function customEventsSave(data) {
    try { localStorage.setItem(CUSTOM_EVENTS_KEY, JSON.stringify(data)); } catch (e) {}
}

// --- SÉRIES QUOTIDIENNES (STREAKS) ---
function streakLoad() {
    try {
        return JSON.parse(localStorage.getItem(STREAK_KEY)) || { currentStreak: 0, maxStreak: 0, lastPlayedDate: null };
    } catch (e) {
        return { currentStreak: 0, maxStreak: 0, lastPlayedDate: null };
    }
}

function streakSave(data) {
    try {
        localStorage.setItem(STREAK_KEY, JSON.stringify(data));
    } catch (e) {}
}

function getDaysDifference(dateStr1, dateStr2) {
    if (!dateStr1 || !dateStr2) return null;
    const d1 = new Date(dateStr1 + 'T00:00:00Z');
    const d2 = new Date(dateStr2 + 'T00:00:00Z');
    const diffTime = d2.getTime() - d1.getTime();
    return Math.round(diffTime / (1000 * 60 * 60 * 24));
}

function getTodayStringUTC() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Jour compté pour la série : la date locale du joueur (la carte des 7 jours montre des jours de calendrier ; le Défi
// du jour garde sa frontière UTC, voir getTodayStringUTC, pour que tout le monde ait les mêmes questions).
function getStreakDayString() {
    return getLocalDateString();
}

// js/streakCore.js : chargé avant ce fichier dans le navigateur, importé ici sous Node (tests).
function streakCore() {
    return (typeof StreakCore !== 'undefined') ? StreakCore : require('./streakCore.js');
}

// Les jours joués d'une série (le journal `days`, déduit des anciennes séries qui n'en avaient pas).
function streakDays(data) {
    const core = streakCore();
    return Array.isArray(data.days) ? core.normalizeDays(data.days) : core.backfillDays(data);
}

// --- Jours de repos (voir js/streakCore.js) ---
function streakRestLoad() {
    try { return streakCore().normalizeRest(JSON.parse(localStorage.getItem(STREAK_REST_KEY))); }
    catch (e) { return streakCore().emptyRest(); }
}

function streakRestSave(rest) {
    try { localStorage.setItem(STREAK_REST_KEY, JSON.stringify(streakCore().normalizeRest(rest))); } catch (e) {}
}

// Vrai si le jour 'YYYY-MM-DD' est un jour de Yom Tov (jour de fête où le travail est interdit) : Israël (un jour de moins) ou diaspora.
const yomTovDaysCache = {};
function isYomTovDay(day, israel) {
    const H = (typeof HebrewCalendarCore !== 'undefined') ? HebrewCalendarCore : (typeof require === 'function' ? require('./hebrewCalendarCore.js') : null);
    if (!H) return false;
    const y = +day.slice(0, 4), m = +day.slice(5, 7), d = +day.slice(8, 10);
    if (!H.isSupportedGregorian(y, m, d)) return false;
    const fixed = H.fixedOfGregorian(y, m, d);
    const year = H.hebrewFromFixed(fixed).year;
    const key = year + (israel ? 'i' : 'd');
    if (!yomTovDaysCache[key]) yomTovDaysCache[key] = H.yomTovOfYear(year, israel);
    return yomTovDaysCache[key].some(seg => fixed >= seg.start && fixed <= seg.end);
}

function isStreakRestDay(day, rest) {
    return streakCore().isRestDay(rest || streakRestLoad(), day, isYomTovDay);
}

// Enregistre une partie finie aujourd'hui. Renvoie la série à jour, avec `isNewDay` (non enregistré) à vrai quand c'est la
// première partie du jour : c'est ce qui déclenche la carte des 7 jours (js/app/streak-card.js).
function streakRecordToday() {
    const core = streakCore();
    const data = streakLoad();
    const today = getStreakDayString();
    data.days = streakDays(data);

    const diff = data.lastPlayedDate ? getDaysDifference(data.lastPlayedDate, today) : null;
    // Déjà compté aujourd'hui, ou horloge/fuseau revenus en arrière : rien à ajouter.
    if (diff !== null && diff <= 0) {
        if (diff === 0 && data.days.indexOf(today) === -1) {
            data.days = core.addDay(data.days, today);
            streakSave(data);
        }
        return Object.assign({}, data, { isNewDay: false });
    }

    if (diff === null) {
        data.currentStreak = 1;
    } else if (diff === 1) {
        data.currentStreak += 1;
    } else if (streakCore().gapCovered(streakRestLoad(), data.lastPlayedDate, today, isYomTovDay)) {
        // Les jours sautés étaient tous des jours de repos : la flamme n'est pas éteinte.
        data.currentStreak += 1;
    } else {
        data.currentStreak = 1;
    }

    data.maxStreak = Math.max(data.maxStreak || 0, data.currentStreak);
    data.lastPlayedDate = today;
    data.days = core.addDay(data.days, today);
    streakSave(data);
    // La série des widgets de l'iPhone (js/widgetData.js).
    if (typeof HistoriAxeWidgetData !== 'undefined') HistoriAxeWidgetData.push();
    return Object.assign({}, data, { isNewDay: true });
}

// Date locale (fuseau de l'appareil) au format YYYY-MM-DD — contrairement à
// getTodayStringUTC() ci-dessus (frontière UTC 05h00, choisie pour l'équité du
// Défi du jour entre fuseaux), le récap hebdo/mensuel (js/recap.js) et le
// regroupement en ligues hebdomadaires (js/apiClient.js) sont des vues
// personnelles sans enjeu d'équité entre joueurs : la date ressentie par le
// joueur (son propre fuseau) est plus juste ici.
function getLocalDateString(refDate) {
    const d = refDate || new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Semaine ISO 8601 (ex: '2026-W36') de la date locale donnée (par défaut :
// aujourd'hui). Algorithme standard (jeudi de la semaine ISO courante).
function getIsoWeekString(refDate) {
    const d = refDate ? new Date(refDate.getTime()) : new Date();
    d.setHours(0, 0, 0, 0);
    const dayNum = (d.getDay() + 6) % 7; // Lundi=0 ... Dimanche=6
    d.setDate(d.getDate() - dayNum + 3); // Jeudi de cette semaine ISO
    const firstThursday = new Date(d.getFullYear(), 0, 4);
    const diffDays = Math.round((d.getTime() - firstThursday.getTime()) / 86400000);
    const week = 1 + Math.round(diffDays / 7);
    return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

function getStreakCount() {
    const data = streakLoad();
    const today = getStreakDayString();
    if (!data.lastPlayedDate) return 0;
    const diff = getDaysDifference(data.lastPlayedDate, today);
    if (diff === 0 || diff === 1) {
        return data.currentStreak;
    }
    // Plus d'un jour sans jouer : la flamme tient si tous les jours sautés (sans aujourd'hui, pas fini) sont des jours de repos.
    if (diff > 1 && streakCore().gapCovered(streakRestLoad(), data.lastPlayedDate, today, isYomTovDay)) return data.currentStreak;
    return 0;
}

// --- SÉRIE DE SEMAINES CONSÉCUTIVES (Défi hebdomadaire) ---
// Même logique que la série quotidienne ci-dessus, mais par semaine ISO
// (DailyEngine.getWeeklySeedString — frontière UTC, cf. commentaire de cette
// fonction) plutôt que par jour. Alimente le trophée « pilier_hebdomadaire »
// (voir js/gamification.js).
function weeklyChallengeStreakLoad() {
    try {
        return JSON.parse(localStorage.getItem(WEEKLY_CHALLENGE_STREAK_KEY)) || { currentStreak: 0, maxStreak: 0, lastPlayedWeek: null };
    } catch (e) {
        return { currentStreak: 0, maxStreak: 0, lastPlayedWeek: null };
    }
}

function weeklyChallengeStreakSave(data) {
    try {
        localStorage.setItem(WEEKLY_CHALLENGE_STREAK_KEY, JSON.stringify(data));
    } catch (e) {}
}

// Semaine ISO (frontière UTC) immédiatement précédant celle de `refDate` —
// on recule de 7 jours puis on relit la graine hebdo plutôt que d'arithmétiser
// '2026-W36' à la main (déborderait sur les années à semaine 53).
function previousWeeklySeedString(refDate) {
    return DailyEngine.getWeeklySeedString(new Date((refDate || new Date()).getTime() - 7 * 24 * 3600 * 1000));
}

function weeklyChallengeStreakRecordThisWeek() {
    const data = weeklyChallengeStreakLoad();
    const thisWeek = DailyEngine.getWeeklySeedString();

    if (data.lastPlayedWeek === thisWeek) {
        return data;
    }

    if (!data.lastPlayedWeek) {
        data.currentStreak = 1;
    } else if (data.lastPlayedWeek === previousWeeklySeedString()) {
        data.currentStreak += 1;
    } else {
        data.currentStreak = 1;
    }

    data.maxStreak = Math.max(data.maxStreak || 0, data.currentStreak);
    data.lastPlayedWeek = thisWeek;
    weeklyChallengeStreakSave(data);
    return data;
}

function getWeeklyChallengeStreakCount() {
    const data = weeklyChallengeStreakLoad();
    if (!data.lastPlayedWeek) return 0;
    const thisWeek = DailyEngine.getWeeklySeedString();
    if (data.lastPlayedWeek === thisWeek || data.lastPlayedWeek === previousWeeklySeedString()) {
        return data.currentStreak;
    }
    return 0;
}

// --- JOURNAL DU RÉCAP HEBDO/MENSUEL (voir js/recap.js) ---
// Journal compact, un point par jour joué : [{date:'YYYY-MM-DD', xp, themesWon}].
// Alimenté par gamification.js: awardXP() (xp) et recordThemeCompletion()
// ci-dessous (themesWon). Purgé au-delà de 35 jours glissants — largement
// suffisant pour comparer une semaine/un mois au précédent (voir
// computeWeeklyRecap/computeMonthlyRecap dans js/recap.js), inutile de
// conserver un historique illimité en localStorage.
const RECAP_LOG_MAX_DAYS = 35;

function recapLogLoad() {
    try {
        const data = JSON.parse(localStorage.getItem(RECAP_LOG_KEY));
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

function recapLogSave(list) {
    try { localStorage.setItem(RECAP_LOG_KEY, JSON.stringify(list)); } catch (e) {}
}

function addRecapLogEntry(xpDelta, themesWonDelta) {
    const today = getLocalDateString();
    const list = recapLogLoad();
    let entry = list.find(e => e.date === today);
    if (!entry) {
        entry = { date: today, xp: 0, themesWon: 0 };
        list.push(entry);
    }
    entry.xp += Math.max(0, Math.round(xpDelta) || 0);
    entry.themesWon += Math.max(0, Math.round(themesWonDelta) || 0);

    const cutoff = Date.now() - RECAP_LOG_MAX_DAYS * 24 * 3600 * 1000;
    const pruned = list.filter(e => {
        const t = new Date(e.date + 'T00:00:00').getTime();
        return isFinite(t) && t >= cutoff;
    });
    recapLogSave(pruned);
}

// --- XP HEBDOMADAIRE (ligues, voir js/league.js + api/league.js) ---
// Accumulateur local, remis à zéro automatiquement au changement de semaine
// ISO (voir getIsoWeekString ci-dessus) — c'est le total envoyé tel quel au
// backend (pas un delta, voir api/league.js pour la raison).
function weeklyXpLoad() {
    const currentWeek = getIsoWeekString();
    try {
        const data = JSON.parse(localStorage.getItem(WEEKLY_XP_KEY));
        if (data && data.isoWeek === currentWeek && typeof data.xp === 'number') return data;
    } catch (e) {}
    return { isoWeek: currentWeek, xp: 0 };
}

function weeklyXpAdd(delta) {
    const data = weeklyXpLoad(); // Remis à zéro ci-dessus si la semaine a changé.
    data.xp += Math.max(0, Math.round(delta) || 0);
    try { localStorage.setItem(WEEKLY_XP_KEY, JSON.stringify(data)); } catch (e) {}
    return data;
}

// --- ONBOARDING (coach-marks des 3 premières minutes, voir js/onboarding.js) ---
// Volontairement non synchronisé (SYNC_KEYS) : c'est une préférence d'affichage
// propre à cet appareil, comme SETTINGS_KEY, pas une donnée de progression.
function onboardingLoad() {
    try {
        return Object.assign({ completed: false, shownSteps: [] }, JSON.parse(localStorage.getItem(ONBOARDING_KEY)) || {});
    } catch (e) {
        return { completed: false, shownSteps: [] };
    }
}

function onboardingSave(data) {
    try { localStorage.setItem(ONBOARDING_KEY, JSON.stringify(data)); } catch (e) {}
}

// --- IDENTITÉ JOUEUR (classement mondial & sync cloud) ---
// Identifiant d'appareil généré une seule fois, au tout premier lancement :
// c'est l'identité utilisée par le backend (voir api/_lib/players.js) pour
// retrouver/mettre à jour un joueur, sans compte ni mot de passe.
var fallbackDeviceId = null;
function getOrCreateDeviceId() {
    try {
        var existing = localStorage.getItem(DEVICE_ID_KEY);
        if (existing) return existing;
        var id = (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
                var r = Math.random() * 16 | 0;
                var v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        localStorage.setItem(DEVICE_ID_KEY, id);
        return id;
    } catch (e) {
        // localStorage indisponible (navigation privée stricte...) : on
        // retombe sur un identifiant de session, non persistant.
        // Le MÊME à chaque appel : sinon chaque requête arrive sous une identité différente (en classe, l'élève
        // rejoint la séance sous un identifiant puis joue sous d'autres, et le serveur ne le reconnaît plus).
        if (!fallbackDeviceId) fallbackDeviceId = 'anon-' + Date.now() + '-' + Math.floor(Math.random() * 1e6);
        return fallbackDeviceId;
    }
}

function pseudoLoad() {
    try { return localStorage.getItem(PSEUDO_KEY) || ''; } catch (e) { return ''; }
}

function pseudoSave(pseudo) {
    try { localStorage.setItem(PSEUDO_KEY, (pseudo || '').trim().slice(0, 20)); } catch (e) {}
}

// --- SYNCHRONISATION CLOUD DE LA PROGRESSION ---
// Sérialise/restaure le sous-ensemble "progression de jeu" du localStorage
// (voir SYNC_KEYS) pour l'envoyer à / recevoir de api/_lib/sync.js. Best-effort :
// la progression locale reste toujours la source de vérité immédiate, le
// cloud n'est qu'une sauvegarde de secours (changement d'appareil,
// réinstallation, ou appareils d'un même compte) — voir syncProgress dans js/app.js.
function exportSyncableState() {
    var out = {};
    SYNC_KEYS.forEach(function (key) {
        try {
            var raw = localStorage.getItem(key);
            if (raw != null) out[key] = JSON.parse(raw);
        } catch (e) {}
    });
    return out;
}

function importSyncableState(data) {
    if (!data || typeof data !== 'object') return;
    SYNC_KEYS.forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(data, key)) {
            try { localStorage.setItem(key, JSON.stringify(data[key])); } catch (e) {}
        }
    });
}

// Date (updatedAt renvoyé par api/_lib/sync.js) de la dernière sauvegarde cloud que
// cet appareil a lue ou écrite. Si le cloud porte encore cette date, personne
// d'autre ne l'a modifiée depuis : la progression locale peut l'écraser sans
// fusion. Propre à l'appareil, hors de SYNC_KEYS.
const SYNC_META_KEY = 'historiaxe_sync_meta_v1';

function syncMetaLoad() {
    try { return localStorage.getItem(SYNC_META_KEY) || null; } catch (e) { return null; }
}

function syncMetaSave(updatedAt) {
    try {
        if (updatedAt) localStorage.setItem(SYNC_META_KEY, String(updatedAt));
        else localStorage.removeItem(SYNC_META_KEY);
    } catch (e) {}
}

// Change l'identité de l'appareil auprès du backend : à la connexion, le
// device_id du compte (api/account.js) ; à la déconnexion, un nouvel
// identifiant anonyme (newId vide).
function setDeviceId(newId) {
    try {
        if (newId) localStorage.setItem(DEVICE_ID_KEY, newId);
        else localStorage.removeItem(DEVICE_ID_KEY);
    } catch (e) {}
    syncMetaSave(null);
    return getOrCreateDeviceId();
}

// --- FUSION DE DEUX PROGRESSIONS (deux appareils sur un même compte) ---
// Fonctions pures. Règle générale : on ne perd rien. Nombres → le plus grand
// (XP, pièces, étoiles, meilleurs scores) ; listes → union ; objets → fusion
// clé par clé ; une entrée datée (lastReviewed du SRS, updatedAt…) → la plus
// récente entière, pour ne pas mélanger deux états incompatibles.
const MERGE_DATE_FIELDS = ['lastReviewed', 'updatedAt', 'at', 'date'];

function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function datedEntryStamp(o) {
    for (const f of MERGE_DATE_FIELDS) {
        if (typeof o[f] === 'number' || (typeof o[f] === 'string' && o[f])) return o[f];
    }
    return null;
}

function mergeValues(a, b) {
    if (a === undefined || a === null) return b;
    if (b === undefined || b === null) return a;
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (typeof a === 'boolean' && typeof b === 'boolean') return a || b;
    if (Array.isArray(a) && Array.isArray(b)) {
        const seen = new Set(a.map(x => JSON.stringify(x)));
        const out = a.slice();
        b.forEach(x => { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
        return out;
    }
    if (isPlainObject(a) && isPlainObject(b)) {
        const sa = datedEntryStamp(a), sb = datedEntryStamp(b);
        if (sa !== null && sb !== null && typeof sa === typeof sb && sa !== sb) return sb > sa ? b : a;
        const out = {};
        new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { out[k] = mergeValues(a[k], b[k]); });
        return out;
    }
    return a; // types différents ou chaînes : la valeur locale prime
}

// Série (quotidienne : lastPlayedDate ; hebdomadaire : lastPlayedWeek) : la
// série en cours est celle de l'appareil qui a joué le plus récemment, le
// record est le meilleur des deux.
function mergeStreaks(a, b, dateField) {
    if (!isPlainObject(a)) return b;
    if (!isPlainObject(b)) return a;
    const da = a[dateField] || '', db = b[dateField] || '';
    const latest = da === db
        ? ((a.currentStreak || 0) >= (b.currentStreak || 0) ? a : b)
        : (da > db ? a : b);
    const out = Object.assign({}, b, a, latest);
    out.maxStreak = Math.max(a.maxStreak || 0, b.maxStreak || 0, latest.currentStreak || 0);
    // Série quotidienne : les jours joués sur l'un ou l'autre appareil comptent tous pour la carte des 7 jours.
    if (dateField === 'lastPlayedDate' && (Array.isArray(a.days) || Array.isArray(b.days))) {
        out.days = streakCore().mergeDays(a.days, b.days);
    }
    return out;
}

// Quiz des pays : pour chaque réglage, le meilleur score des deux appareils ; l'historique réuni (une partie jouée sur les deux n'est
// comptée qu'une fois), le plus récent d'abord, GEOQUIZ_HISTORY_MAX parties au plus.
function mergeGeoQuiz(a, b) {
    if (!isPlainObject(a)) return b;
    if (!isPlainObject(b)) return a;
    const best = {};
    [a.best, b.best].forEach(src => {
        if (!isPlainObject(src)) return;
        Object.keys(src).forEach(k => {
            const e = src[k];
            if (isPlainObject(e) && typeof e.score === 'number' && (!best[k] || e.score > best[k].score)) best[k] = e;
        });
    });
    const seen = new Set();
    const history = [].concat(Array.isArray(a.history) ? a.history : [], Array.isArray(b.history) ? b.history : [])
        .filter(g => isPlainObject(g) && typeof g.at === 'number')
        .filter(g => {
            const id = g.at + '|' + g.form + '|' + g.score;
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
        })
        .sort((x, y) => y.at - x.at)
        .slice(0, GEOQUIZ_HISTORY_MAX);
    // Maîtrise des pays : pour chaque pays, le plus grand compte des deux appareils (jamais de double comptage), les dernières réponses
    // de l'appareil le plus récent. Défis du jour et de la semaine : la première partie des deux (voir mergeFirstChallengeGames).
    const countries = {};
    [a.countries, b.countries].forEach(src => {
        if (!isPlainObject(src)) return;
        Object.keys(src).forEach(id => {
            const e = src[id];
            if (!isPlainObject(e) || typeof e.n !== 'number') return;
            const c = countries[id];
            if (!c) { countries[id] = Object.assign({}, e); return; }
            const newer = (e.last || 0) > (c.last || 0) ? e : c;
            countries[id] = { n: Math.max(c.n, e.n), ok: Math.max(c.ok || 0, e.ok || 0), last: Math.max(c.last || 0, e.last || 0), run: newer.run };
        });
    });
    const daily = mergeFirstChallengeGames(a.daily, b.daily);
    const weekly = mergeFirstChallengeGames(a.weekly, b.weekly);
    // Compteurs par forme : pris par champ au maximum (une partie jouée sur les deux appareils n'est jamais comptée deux fois, mais
    // une partie jouée seulement sur l'un des deux peut ne pas se retrouver dans le total de l'autre).
    const forms = {};
    [a.forms, b.forms].forEach(src => {
        if (!isPlainObject(src)) return;
        Object.keys(src).forEach(f => {
            const e = src[f];
            if (!isPlainObject(e)) return;
            const c = forms[f] || { games: 0, correct: 0, total: 0, best: 0, streak: 0 };
            forms[f] = {
                games: Math.max(c.games, e.games || 0), correct: Math.max(c.correct, e.correct || 0), total: Math.max(c.total, e.total || 0),
                best: Math.max(c.best, e.best || 0), streak: Math.max(c.streak, e.streak || 0)
            };
        });
    });
    return { v: 1, best, history, countries, daily, weekly, forms };
}

// Parties des défis (une par jour ou par semaine) de deux appareils : seule la PREMIÈRE partie compte, jamais la meilleure
// (sinon rejouer sur un autre appareil changerait le score classé). La première est celle dont `at` est le plus petit ; une partie
// sans `at` (état d'avant ce champ) cède devant une partie datée, et, faute de date des deux côtés, le score le plus bas est gardé.
function mergeFirstChallengeGames(a, b) {
    const out = {};
    const older = (x, y) => {
        const hx = typeof x.at === 'number', hy = typeof y.at === 'number';
        if (hx && hy) return x.at <= y.at;
        if (hx !== hy) return hx;
        return x.score <= y.score;
    };
    [a, b].forEach(src => {
        if (!isPlainObject(src)) return;
        Object.keys(src).forEach(k => {
            const e = src[k];
            if (isPlainObject(e) && typeof e.score === 'number' && (!out[k] || (!older(out[k], e)))) out[k] = e;
        });
    });
    return out;
}

// Relief : pour chaque sélection, le meilleur score des deux appareils ; l'historique réuni sans doublon (le plus récent d'abord, 30 au plus) ;
// les compteurs au maximum (une partie jouée sur les deux appareils n'est jamais comptée deux fois).
function mergePhysical(a, b) {
    if (!isPlainObject(a)) return b;
    if (!isPlainObject(b)) return a;
    const best = {};
    [a.best, b.best].forEach(src => {
        if (!isPlainObject(src)) return;
        Object.keys(src).forEach(k => {
            const e = src[k];
            if (isPlainObject(e) && typeof e.score === 'number' && (!best[k] || e.score > best[k].score)) best[k] = e;
        });
    });
    const seen = new Set();
    const history = [].concat(Array.isArray(a.history) ? a.history : [], Array.isArray(b.history) ? b.history : [])
        .filter(g => isPlainObject(g) && typeof g.at === 'number')
        .filter(g => {
            const id = g.at + '|' + g.key + '|' + g.score;
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
        })
        .sort((x, y) => y.at - x.at)
        .slice(0, 30);
    // Maîtrise par élément : le plus grand compte des deux appareils (jamais de double comptage), les dernières manches de l'appareil le plus récent.
    const items = {};
    [a.items, b.items].forEach(src => {
        if (!isPlainObject(src)) return;
        Object.keys(src).forEach(id => {
            const e = src[id];
            if (!isPlainObject(e) || typeof e.n !== 'number') return;
            const c = items[id];
            if (!c) { items[id] = Object.assign({}, e); return; }
            const newer = (e.last || 0) > (c.last || 0) ? e : c;
            items[id] = { n: Math.max(c.n, e.n), ok: Math.max(c.ok || 0, e.ok || 0), last: Math.max(c.last || 0, e.last || 0), run: newer.run };
        });
    });
    return { v: 1, best, history, games: Math.max(a.games || 0, b.games || 0), exact: Math.max(a.exact || 0, b.exact || 0), items };
}

// Premier essai du jour : le plus récent des deux jours l'emporte ; à date égale on garde l'essai le plus ancien (`at`), à défaut le local
// (jamais de fusion champ à champ, qui mélangerait les manches de deux essais).
function mergeDailyAttempt(a, b) {
    if (!isPlainObject(a)) return b;
    if (!isPlainObject(b)) return a;
    const da = String(a.date || ''), db = String(b.date || '');
    if (db !== da) return db > da ? b : a;
    // Même jour : le premier essai (le plus ancien) reste, c'est le seul qui compte au classement.
    return typeof b.at === 'number' && (typeof a.at !== 'number' || b.at < a.at) ? b : a;
}

function mergeSyncableStates(local, cloud) {
    local = isPlainObject(local) ? local : {};
    cloud = isPlainObject(cloud) ? cloud : {};
    const out = {};
    new Set([...Object.keys(local), ...Object.keys(cloud)]).forEach(key => {
        if (key === STREAK_KEY) out[key] = mergeStreaks(local[key], cloud[key], 'lastPlayedDate');
        else if (key === STREAK_REST_KEY) out[key] = streakCore().mergeRest(local[key], cloud[key]);
        else if (key === WEEKLY_CHALLENGE_STREAK_KEY) out[key] = mergeStreaks(local[key], cloud[key], 'lastPlayedWeek');
        else if (key === DAILY_FIRST_ATTEMPT_KEY) out[key] = mergeDailyAttempt(local[key], cloud[key]);
        else if (key === GEOQUIZ_KEY) out[key] = mergeGeoQuiz(local[key], cloud[key]);
        else if (key === PHYSICAL_KEY) out[key] = mergePhysical(local[key], cloud[key]);
        else if (key === GEOMASTERY_KEY) out[key] = mergeGeoMastery(local[key], cloud[key]);
        else out[key] = mergeValues(local[key], cloud[key]);
    });
    return out;
}

// --- FILE D'ATTENTE DE L'HISTORIQUE DES PARTIES (comptes, voir js/app/session-end.js) ---
// Chaque partie terminée y entre avant d'être envoyée, et n'en sort qu'à la confirmation du serveur :
// une partie jouée hors ligne n'est pas perdue. Entrées : { owner: e-mail du compte, game }. Propre à
// l'appareil, hors de SYNC_KEYS : c'est un envoi en attente, pas une progression.
const HISTORY_OUTBOX_KEY = 'historiaxe_history_outbox_v1';
const HISTORY_OUTBOX_MAX = 500;

// Fonctions pures : la file est renvoyée, jamais modifiée sur place.
function historyOutboxWith(list, entry, max) {
    const next = list.concat([entry]);
    return next.length > max ? next.slice(next.length - max) : next;
}

function historyOutboxWithout(list, clientIds) {
    const gone = new Set(clientIds);
    return list.filter(e => !gone.has(e.game.clientId));
}

function historyOutboxLoad() {
    try {
        const data = JSON.parse(localStorage.getItem(HISTORY_OUTBOX_KEY));
        return Array.isArray(data) ? data : [];
    } catch (e) {
        return [];
    }
}

function historyOutboxSave(list) {
    try { localStorage.setItem(HISTORY_OUTBOX_KEY, JSON.stringify(list)); } catch (e) {}
}

// --- RÉINITIALISATION GLOBALE ---
function resetAllGameData() {
    try { localStorage.removeItem(FAVORITES_KEY); } catch (e) {}
    try { localStorage.removeItem(SRS_KEY); } catch (e) {}
    try { localStorage.removeItem(PROGRESS_KEY); } catch (e) {}
    try { localStorage.removeItem(CUSTOM_THEMES_KEY); } catch (e) {}
    try { localStorage.removeItem(CUSTOM_EVENTS_KEY); } catch (e) {}
    try { localStorage.removeItem(LEADERBOARD_KEY); } catch (e) {}
    try { localStorage.removeItem(STREAK_KEY); } catch (e) {}
    try { localStorage.removeItem(STREAK_REST_KEY); } catch (e) {}
    try { localStorage.removeItem(WEEKLY_CHALLENGE_STREAK_KEY); } catch (e) {}
    try { localStorage.removeItem(PATH_PROGRESS_KEY); } catch (e) {}
    try { localStorage.removeItem(REWARDS_KEY); } catch (e) {}
    try { localStorage.removeItem(TEAM_KEY); } catch (e) {}
    try { localStorage.removeItem(CLIO_KEY); } catch (e) {}
    try { localStorage.removeItem(GEOQUIZ_KEY); } catch (e) {}
    try { localStorage.removeItem(GEOQUIZ_PREFS_KEY); } catch (e) {}
    try { localStorage.removeItem(PHYSICAL_KEY); } catch (e) {}
    try { localStorage.removeItem(GEOMASTERY_KEY); } catch (e) {}
    try { localStorage.removeItem(LEXICON_KEY); } catch (e) {}
    try { localStorage.removeItem(GEMARA_KEY); } catch (e) {}
    try { localStorage.removeItem(GEMARA_PREFS_KEY); } catch (e) {}
    try { localStorage.removeItem(DICTGAME_KEY); } catch (e) {}
    try { localStorage.removeItem(DICTGAME_PREFS_KEY); } catch (e) {}
    try { localStorage.removeItem(DICTGAME_BEST_KEY); } catch (e) {}
    try { localStorage.removeItem(TRANSMISSION_PREFS_KEY); } catch (e) {}
    try { localStorage.removeItem(ADVENT_KEY); } catch (e) {}
    try { localStorage.removeItem(HALLOWEEN_KEY); } catch (e) {}
    try { localStorage.removeItem(APRILFOOL_KEY); } catch (e) {}
    try { localStorage.removeItem(CHINESENEWYEAR_KEY); } catch (e) {}
    try { localStorage.removeItem(RECITS_KEY); } catch (e) {}
    try { localStorage.removeItem(LECONS_KEY); } catch (e) {}
    try { localStorage.removeItem(DAILY_FIRST_ATTEMPT_KEY); } catch (e) {}
    try { localStorage.removeItem(RECITS_PREFS_KEY); } catch (e) {}
    try { localStorage.removeItem(GAMIFICATION_KEY); } catch (e) {}
    try { localStorage.removeItem(LAST_THEME_KEY); } catch (e) {}
}

// Export CommonJS pour les tests unitaires (node --test tests/), même
// principe que js/gamification.js et js/dailyEngine.js : no-op dans le
// navigateur. Seules les fonctions pures (sans DOM/localStorage) sont
// exposées ici.
if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = {
        sanitizeCustomThemes, sanitizeCustomEvents,
        STREAK_REST_KEY, streakRestLoad, streakRestSave, isYomTovDay, isStreakRestDay,
        getIsoWeekString, getLocalDateString, getDaysDifference, getTodayStringUTC, getStreakDayString, streakRecordToday, streakLoad, getStreakCount,
        DEFAULT_SETTINGS, ROUND_LENGTH_CHOICES, resolveRoundLength, roundLengthChoicesFor,
        activeRoundLengthChoice, mergeSyncableStates, mergeValues, mergeStreaks,
        STREAK_KEY, WEEKLY_CHALLENGE_STREAK_KEY, DAILY_FIRST_ATTEMPT_KEY, mergeDailyAttempt, GEOQUIZ_KEY, mergeGeoQuiz, PHYSICAL_KEY, mergePhysical, GEOMASTERY_KEY, mergeGeoMastery, LEXICON_KEY, GEMARA_KEY, DICTGAME_KEY, ADVENT_KEY, HALLOWEEN_KEY, APRILFOOL_KEY, CHINESENEWYEAR_KEY, RECITS_KEY,
        historyOutboxWith, historyOutboxWithout, HISTORY_OUTBOX_MAX
    };
}
