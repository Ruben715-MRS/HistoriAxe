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

test('premier lancement : les trois profils sont proposés, et aucune bulle de tutoriel avant le choix', async ({ page }) => {
    await appareilNeuf(page);
    await expect(page.locator('#first-profile-chooser')).toBeVisible();
    const noms = await page.locator('#first-profile-chooser .first-profile-name').allInnerTexts();
    expect(noms).toEqual(['Tout public', 'Scolaire', 'Concours']);
    await page.waitForTimeout(800);
    await expect(page.locator('.onboarding-bubble')).toHaveCount(0);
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
