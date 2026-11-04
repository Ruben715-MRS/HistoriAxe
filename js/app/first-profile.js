// Premier lancement : le choix du profil d'accueil (« Tout public », « Scolaire », « Concours », « Religieux ») est
// proposé avant le tutoriel. La décision est dans ViewProfile.needsChoice (js/viewProfileCore.js) : seul un appareil
// sans tutoriel enregistré et sans profil choisi voit l'écran. Le choix se change ensuite dans les réglages.

// Les quatre profils, dans l'ordre des réglages. Textes de repli français, comme le tutoriel (js/onboarding.js).
const FIRST_PROFILE_CHOICES = [
    { value: 'culture', label: 'Tout public', desc: "L'expérience complète pour explorer l'Histoire en toute liberté ! Idéal pour les curieux et les passionnés." },
    { value: 'scolaire', label: 'Scolaire', desc: "Pensé pour les collégiens et lycéens : révise efficacement tes cours et maîtrise tes programmes !" },
    { value: 'concours', label: 'Concours', desc: "Taillé pour les candidats au CAPES et à l'agrégation : un espace épuré, sans distraction pour aller à l'essentiel." },
    { value: 'religieux', label: 'Religieux', desc: "Conçu pour l'étude biblique au quotidien : intègre et approfondis les textes fondamentaux ainsi que la tradition juive." }
];

// Le texte de la langue si la clé existe, sinon le repli français (une clé absente de ui/*.json rend la clé elle-même).
function firstProfileLabel(key, fallback) {
    if (typeof t !== 'function') return fallback;
    const val = t(key);
    return (val && val !== key) ? val : fallback;
}

// Vrai si l'écran doit s'afficher : lecture protégée, car le stockage peut être indisponible.
function profileChoiceNeeded() {
    let stored = null;
    let hasOnboarding = false;
    try { stored = JSON.parse(localStorage.getItem(SETTINGS_KEY)); } catch (e) { stored = null; }
    try { hasOnboarding = localStorage.getItem(ONBOARDING_KEY) !== null; } catch (e) { hasOnboarding = true; }
    return ViewProfile.needsChoice(stored, hasOnboarding);
}

function showFirstProfileChooser() {
    if (document.getElementById('first-profile-chooser')) return;
    const overlay = document.createElement('div');
    overlay.id = 'first-profile-chooser';
    overlay.className = 'first-profile-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'first-profile-title');
    const choices = FIRST_PROFILE_CHOICES.map((c) => `
            <button type="button" class="first-profile-choice" data-value="${c.value}">
                <span class="first-profile-name">${escapeHtml(firstProfileLabel('viewprofile.choice_' + c.value, c.label))}</span>
                <span class="first-profile-desc">${escapeHtml(c.desc)}</span>
            </button>`).join('');
    overlay.innerHTML = `
        <div class="first-profile-card">
            <h2 id="first-profile-title" class="first-profile-title">${escapeHtml(firstProfileLabel('firstprofile.title', 'Quel accueil te convient ?'))}</h2>
            <p class="first-profile-intro">${escapeHtml(firstProfileLabel('firstprofile.intro', "Choisis ce qui s'affiche en premier. Tu peux le changer à tout moment dans les réglages ⚙."))}</p>
            <div class="first-profile-choices">${choices}
            </div>
        </div>`;
    document.body.appendChild(overlay);
    overlay.querySelectorAll('.first-profile-choice').forEach((btn) => {
        btn.onclick = () => chooseFirstProfile(btn.dataset.value);
    });
    const first = overlay.querySelector('.first-profile-choice');
    if (first) first.focus();
}

// Enregistre le profil, retire l'écran, réaffiche l'accueil, puis lance le tutoriel (retenu tant que l'écran était là).
function chooseFirstProfile(value) {
    const profile = ViewProfile.normalize(value);
    const settings = settingsLoad();
    settings.viewProfile = profile;
    settingsSave(settings);
    if (typeof appSettings !== 'undefined') appSettings.viewProfile = profile;
    const overlay = document.getElementById('first-profile-chooser');
    if (overlay) overlay.remove();
    applyViewProfile();
    if (typeof Onboarding !== 'undefined') Onboarding.onCategoriesScreen();
}
