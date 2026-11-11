// Premier lancement (js/app/first-profile.js) : le choix du profil d'accueil, puis le tutoriel adapté à ce choix.
const { test, expect } = require('./fixtures');

// Un appareil neuf : ni réglage de profil, ni tutoriel enregistré. Le socle (fixtures.js) pose le tutoriel « terminé » ;
// le drapeau de session le lui fait oublier pour ce test seulement.
async function appareilNeuf(page) {
    await page.evaluate(() => {
        sessionStorage.setItem('historiaxe_premier_lancement', '1');
        localStorage.removeItem('historiaxe_onboarding_v1');
        localStorage.removeItem('historiaxe_settings');
    });
    await page.reload();
}

test('premier lancement : les quatre profils sont proposés, et aucune bulle de tutoriel avant le choix', async ({ page }) => {
    await appareilNeuf(page);
    await expect(page.locator('#first-profile-chooser')).toBeVisible();
    const noms = await page.locator('#first-profile-chooser .first-profile-name').allInnerTexts();
    expect(noms).toEqual(['Tout public', 'Scolaire', 'Concours', 'Religieux']);
    await page.waitForTimeout(800);
    await expect(page.locator('.onboarding-bubble')).toHaveCount(0);
});

test('choisir « Religieux » : accueil religieux, puis le tutoriel religieux, et le choix est gardé', async ({ page }) => {
    await appareilNeuf(page);
    await expect(page.locator('#first-profile-chooser')).toBeVisible();
    await page.locator('#first-profile-chooser .first-profile-choice[data-value="religieux"]').click();
    await expect(page.locator('#first-profile-chooser')).toHaveCount(0);
    const rangee1 = await page.locator('#quick-actions-1 > .quick-action').evaluateAll(els => els.map(e => e.id));
    expect(rangee1).toEqual(['btn-textes', 'btn-tool-library', 'btn-dictionaries', 'btn-tool-gematria']);
    // Le tutoriel s'ouvre sur sa bienvenue religieuse, puis le bandeau « Aujourd'hui », ses trois rangées, puis le profil.
    await expect(page.locator('.onboarding-bubble-title')).toHaveText('👋 Bienvenue, profil Religieux !');
    await page.locator('.onboarding-next').click();
    await expect(page.locator('.onboarding-bubble-title')).toHaveText('🌅 Aujourd\'hui');
    await page.locator('.onboarding-next').click();
    await expect(page.locator('.onboarding-bubble-title')).toHaveText('📜 Lire et étudier');
    await page.locator('.onboarding-next').click();
    await expect(page.locator('.onboarding-bubble-title')).toHaveText('🗺️ Le temps et l\'espace');
    await page.locator('.onboarding-next').click();
    await expect(page.locator('.onboarding-bubble-title')).toHaveText('⚖️ La loi et la pratique');
    await page.locator('.onboarding-next').click();
    await expect(page.locator('.onboarding-bubble-title')).toHaveText('🏆 Ton profil');
    // Le réglage est enregistré : au lancement suivant, pas de nouveau choix.
    const reglages = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_settings')));
    expect(reglages.viewProfile).toBe('religieux');
    await page.reload();
    await expect(page.locator('#first-profile-chooser')).toHaveCount(0);
});

test('un joueur qui a déjà un tutoriel enregistré n\'est jamais interrompu par le choix', async ({ page }) => {
    await page.evaluate(() => {
        sessionStorage.setItem('historiaxe_premier_lancement', '1');
        localStorage.removeItem('historiaxe_settings');
        localStorage.setItem('historiaxe_onboarding_v1', JSON.stringify({ completed: false, shownSteps: [] }));
    });
    await page.reload();
    await page.waitForTimeout(800);
    await expect(page.locator('#first-profile-chooser')).toHaveCount(0);
});
