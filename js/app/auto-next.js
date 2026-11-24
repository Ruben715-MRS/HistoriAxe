// =========================================================================
// === ENCHAÎNER LES QUESTIONS SANS APPUYER : le réglage, la case des jeux et le minuteur ===
// =========================================================================
// Réglage facultatif (appSettings.autoNext : 'off' par défaut, 'fast', 'normal', 'slow' ; règles et délais : AutoNextCore, js/autoNextCore.js). Quand il est actif, dès que le
// bouton « Question suivante » d'un jeu apparaît (après une réponse), un minuteur se lance ; il clique le bouton à la fin du temps de lecture de la correction. Une barre
// qui se vide sur le bouton montre le temps qui reste.
//
// UN SEUL MÉCANISME POUR TOUS LES JEUX. Au lieu de brancher chaque jeu, on observe la page (MutationObserver, seulement quand le réglage est actif) et l'on repère les boutons
// de la liste AUTO_NEXT_TARGETS dès qu'ils sont visibles. Ajouter un jeu = ajouter une ligne à cette liste.
// CE QU'ON NE DÉCLENCHE JAMAIS : le dernier bouton (« Voir le score » : on lit sa dernière réponse, et l'écran de résultat se choisit), un duel à deux sur le même appareil (il faut passer
// l'appareil), une séance du Mode Classe (le rythme est celui de la classe), un bouton déjà cliqué qui reste affiché.
// POUR L'ARRÊTER : décocher la case juste au-dessus du bouton, appuyer sur Échap, ou appuyer soi-même sur le bouton. Rien ne se déclenche onglet masqué (on attend son retour).
// Les boutons créés à la volée (« Suivant » des modes à révélé) n'ont pas de case : le réglage des Réglages les couvre.

const AUTO_NEXT_TARGETS = [
    { sel: '#geoquiz-next', skip: () => typeof geoQuizDuel !== 'undefined' && !!geoQuizDuel },
    { sel: '#cities-next' }, { sel: '#ro-next' }, { sel: '#wq-next' }, { sel: '#gg-next' }, { sel: '#fr-next' }, { sel: '#ad-next' },
    { sel: '#who-next' }, { sel: '#cause-next' }, { sel: '#scene-next' }, { sel: '#roman-next' }, { sel: '#hangman-next' }, { sel: '#dictgame-next' }, { sel: '#eras-next' },
    { sel: '#aprilfool-next' }, { sel: '#chinesenewyear-next' }, { sel: '#halloween-next' }, { sel: '#tool-physical-next' }, { sel: '#geo-continue-btn' },
    { sel: '#whois-continue', toggle: false }, { sel: '.simul-next-btn', toggle: false }
];

let autoNextObserver = null;
let autoNextTimer = null;
let autoNextButton = null;        // le bouton dont le minuteur tourne
let autoNextHandled = null;       // le dernier bouton cliqué : on ne le réarme pas tant qu'il reste affiché
let autoNextFrame = 0;

function autoNextMode() { return AutoNextCore.normalizeMode(appSettings.autoNext); }

// Les libellés des derniers boutons (« Voir le résultat », « Voir le score »…) : toutes les sections de la langue qui ont une clé « finish ».
function autoNextFinishLabels() {
    const labels = [];
    const sections = (typeof i18n !== 'undefined' && i18n.uiStrings) ? Object.values(i18n.uiStrings) : [];
    sections.forEach(section => { if (section && typeof section === 'object' && typeof section.finish === 'string') labels.push(section.finish); });
    return labels;
}

function autoNextVisible(el) {
    return !!el && el.isConnected && !el.disabled && !el.closest('.hidden') && el.getClientRects().length > 0;
}

// Tout ce que le joueur doit lire près du bouton : la correction, l'explication (les blocs « feedback », « reveal », « explain », « detail »).
function autoNextReadingText(button) {
    const scope = button.closest('.geoquiz-play, .list-screen, [id^="screen-"]') || button.parentElement || document.body;
    const blocks = Array.from(scope.querySelectorAll('[class*="feedback"], [class*="reveal"], [class*="explain"], [class*="detail"], [class*="note"]'))
        .filter(el => autoNextVisible(el) || el.getClientRects().length > 0);
    return blocks.map(el => el.innerText || el.textContent || '').join(' ');
}

// La réponse qu'on vient de donner était-elle juste ? Aucun bouton, carte ou ligne marqué « faux » dans le jeu (les jeux marquent les erreurs `wrong`).
function autoNextWasCorrect(button) {
    const scope = button.closest('.geoquiz-play, .list-screen, [id^="screen-"]') || document.body;
    return !Array.from(scope.querySelectorAll('.wrong, .incorrect, .is-wrong, [class*="wrong"]')).some(el => el.getClientRects().length > 0);
}

function autoNextFindVisibleButton() {
    for (const target of AUTO_NEXT_TARGETS) {
        if (target.skip && target.skip()) continue;
        for (const el of document.querySelectorAll(target.sel)) if (autoNextVisible(el)) return el;
    }
    return null;
}

function autoNextCancel() {
    if (autoNextTimer !== null) clearTimeout(autoNextTimer);
    autoNextTimer = null;
    if (autoNextButton) autoNextButton.classList.remove('auto-next-pending');
    autoNextButton = null;
}

function autoNextFire(button) {
    if (autoNextButton !== button) return;
    if (document.hidden) { autoNextTimer = setTimeout(() => autoNextFire(button), 500); return; }   // onglet masqué : on attend son retour
    if (!autoNextVisible(button) || autoNextMode() === 'off') { autoNextCancel(); return; }
    autoNextHandled = button;
    autoNextCancel();
    button.click();
}

function autoNextArm(button) {
    const delay = AutoNextCore.delayMs(autoNextMode(), autoNextReadingText(button), autoNextWasCorrect(button));
    if (delay === null) return;
    autoNextButton = button;
    button.style.setProperty('--auto-next-ms', delay + 'ms');
    button.classList.remove('auto-next-pending');
    void button.offsetWidth;                       // relance l'animation de la barre
    button.classList.add('auto-next-pending');
    button.addEventListener('click', () => { autoNextHandled = button; autoNextCancel(); }, { once: true });
    autoNextTimer = setTimeout(() => autoNextFire(button), delay);
}

// Regarde la page : un bouton visible et pas encore traité déclenche le minuteur ; plus de bouton visible, on remet tout à zéro.
function autoNextScan() {
    autoNextFrame = 0;
    if (autoNextMode() === 'off' || (typeof classState !== 'undefined' && classState)) { autoNextCancel(); return; }
    const button = autoNextFindVisibleButton();
    if (!button) { autoNextCancel(); autoNextHandled = null; return; }
    if (button === autoNextButton || button === autoNextHandled) return;
    autoNextCancel();
    if (AutoNextCore.isFinishLabel(button.textContent, autoNextFinishLabels())) { autoNextHandled = button; return; }
    autoNextArm(button);
}

function autoNextSchedule() {
    if (!autoNextFrame) autoNextFrame = requestAnimationFrame(autoNextScan);
}

// Les cases « Enchaîner automatiquement », une au-dessus de chaque bouton « Question suivante » (créées une fois, mises à jour au changement de réglage).
function autoNextEnsureToggles() {
    AUTO_NEXT_TARGETS.forEach(target => {
        if (target.toggle === false) return;
        document.querySelectorAll(target.sel).forEach(button => {
            if (button.previousElementSibling && button.previousElementSibling.classList.contains('auto-next-toggle')) return;
            const label = document.createElement('label');
            label.className = 'auto-next-toggle';
            const box = document.createElement('input');
            box.type = 'checkbox';
            const text = document.createElement('span');
            text.className = 'auto-next-toggle-text';
            // data-i18n : si ui/*.json n'est pas encore chargé à la création (DOMContentLoaded arrive avant),
            // i18n.applyTranslations() remplit le texte dès que la langue est prête.
            text.setAttribute('data-i18n', 'autonext.toggle');
            box.addEventListener('change', () => autoNextSetFromToggle(box.checked));
            label.append(box, text);
            button.insertAdjacentElement('beforebegin', label);
        });
    });
    document.querySelectorAll('.auto-next-toggle').forEach(label => {
        label.querySelector('input').checked = autoNextMode() !== 'off';
        label.querySelector('.auto-next-toggle-text').textContent = t('autonext.toggle');
    });
}

// La case active le réglage à la vitesse « normale » (ou à la dernière vitesse choisie dans les Réglages), la décocher le désactive.
function autoNextSetFromToggle(on) {
    appSettings.autoNext = on ? (AutoNextCore.normalizeMode(appSettings.autoNextLast) === 'off' ? 'normal' : appSettings.autoNextLast) : 'off';
    settingsSave(appSettings);
    autoNextRefresh();
    if (typeof renderSettingsUI === 'function') renderSettingsUI();
}

// Après un changement de réglage : observer la page, ou ne plus l'observer.
function autoNextRefresh() {
    autoNextCancel();
    autoNextEnsureToggles();
    const on = autoNextMode() !== 'off';
    if (on && !autoNextObserver) {
        autoNextObserver = new MutationObserver(autoNextSchedule);
        autoNextObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'disabled'] });
    } else if (!on && autoNextObserver) {
        autoNextObserver.disconnect();
        autoNextObserver = null;
    }
    if (on) autoNextSchedule();
}

// Le choix de vitesse, depuis les Réglages.
function autoNextSetMode(mode) {
    appSettings.autoNext = AutoNextCore.normalizeMode(mode);
    if (appSettings.autoNext !== 'off') appSettings.autoNextLast = appSettings.autoNext;
    settingsSave(appSettings);
    autoNextRefresh();
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && autoNextButton) { autoNextHandled = autoNextButton; autoNextCancel(); }
});

window.addEventListener('DOMContentLoaded', autoNextRefresh);
