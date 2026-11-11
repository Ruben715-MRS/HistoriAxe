// Récits (js/app/recits.js) : la carte de l'accueil, le lecteur, les fiches, le quiz de fin et le retour au récit.
const { test, expect } = require('./fixtures');

test('accueil : la carte « Récits » ouvre le récit, ses chapitres et ses fiches', async ({ page }) => {
    const carte = page.locator('.recits-home-card');
    await expect(carte).toBeVisible();
    await expect(carte).toContainText('La chute de Constantinople');
    await carte.click();
    await expect(page.locator('#screen-recit')).toBeVisible();
    await expect(page.locator('#recit-article .recit-title')).toHaveText('La chute de Constantinople');
    await expect(page.locator('#recit-dots .recit-dot')).toHaveCount(6);

    // Un mot souligné ouvre sa fiche, que « Fermer » referme.
    await page.locator('#recit-article .recit-link', { hasText: 'Sainte-Sophie' }).first().click();
    await expect(page.locator('#recit-fiche')).toBeVisible();
    await expect(page.locator('#recit-fiche-title')).toHaveText('Sainte-Sophie');
    await page.locator('#recit-fiche-close').click();
    await expect(page.locator('#recit-fiche')).toBeHidden();

    // Chapitre suivant : la carte de l'étau ottoman est là.
    await page.locator('#recit-article .recit-nav-btn', { hasText: 'Suivant' }).click();
    await expect(page.locator('#recit-bar-title')).toHaveText(/^I – /);
    await expect(page.locator('#recit-article img[src$="etau.svg"]')).toBeVisible();

    // « Retour » ramène à l'accueil, où la carte propose de reprendre la lecture.
    await page.locator('#screen-recit .recit-bar-btn').first().click();
    await expect(page.locator('.recits-home-card')).toContainText('Reprendre');
});

test('fin du récit : le quiz porte sur les événements du récit et « Retour » ramène au récit', async ({ page }) => {
    await page.locator('.recits-home-card').click();
    await page.locator('#recit-dots .recit-dot').last().click();
    await expect(page.locator('#recit-bar-title')).toHaveText(/Épilogue/);
    await page.locator('#recit-article .recit-end-btn', { hasText: 'Testez-vous' }).click();
    await expect(page.locator('#screen-modes')).toBeVisible();
    await expect(page.locator('#modes-header-title')).toHaveText('Récit : La chute de Constantinople');
    await page.locator('#screen-modes .back-btn').click();
    await expect(page.locator('#screen-recit')).toBeVisible();
});

test('Atelier : le groupe « Lire » mène à la liste des récits', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Récits' }).click();
    await expect(page.locator('#screen-recits')).toBeVisible();
    await expect(page.locator('#recits-list .recit-card')).toHaveCount(1);
    await page.locator('#screen-recits .back-btn').click();
    await expect(page.locator('#screen-tools')).toBeVisible();
});
