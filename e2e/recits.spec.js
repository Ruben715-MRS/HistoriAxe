// Récits (js/app/recits.js) : la carte de l'accueil, le lecteur, les fiches, le quiz de fin et le retour au récit.
const { test, expect, visibleScreen, openHistoryCard } = require('./fixtures');

// Le catalogue réel : chaque nouveau récit change le nombre de cartes et le « dernier paru », sans que le test soit à reprendre.
const CATALOGUE = require('../assets/recits/index.json').recits;
// Le plus récemment publié ; à date égale, le dernier du catalogue.
const DERNIER = CATALOGUE.reduce((a, b) => (b.publie >= a.publie ? b : a));

test('accueil : la carte « Récits » propose le dernier récit paru et l’ouvre', async ({ page }) => {
    await page.evaluate(() => openHomeTab('today'));
    const carte = page.locator('.recits-home-card');
    await expect(carte).toBeVisible();
    await expect(carte).toContainText('Nouveau récit');
    await expect(carte).toContainText(DERNIER.titre);
    await carte.click();
    await expect(page.locator('#screen-recit')).toBeVisible();
    await expect(page.locator('#recit-article .recit-title')).toHaveText(DERNIER.titre);

    // « Retour » ramène à l'accueil, où la carte propose de reprendre la lecture.
    await page.locator('#screen-recit .recit-bar-btn').first().click();
    await expect(page.locator('.recits-home-card')).toContainText('Reprendre');
});

test('lecteur : chapitres, fiches et cartes (La chute de Constantinople, depuis la liste)', async ({ page }) => {
    await openHistoryCard(page, 'Récits');
    await page.locator('#recits-list .recit-card', { hasText: 'Constantinople' }).click();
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
    // Toucher la carte l'ouvre en grand ; « Fermer » la referme.
    await page.locator('#recit-article .recit-zoom-btn').first().click();
    await expect(page.locator('#recit-fiche.is-zoom .recit-zoom-img')).toBeVisible();
    await page.locator('#recit-fiche-close').click();
    await expect(page.locator('#recit-fiche')).toBeHidden();

    // « Retour » ramène à la liste.
    await page.locator('#screen-recit .recit-bar-btn').first().click();
    await expect(page.locator('#screen-recits')).toBeVisible();
});

test('fin du récit : le quiz porte sur les événements du récit et « Retour » ramène au récit', async ({ page }) => {
    await page.evaluate(() => openHomeTab('today'));
    await page.locator('.recits-home-card').click();
    await page.locator('#recit-dots .recit-dot').last().click();
    await expect(page.locator('#recit-bar-title')).toHaveText(/Épilogue/);
    await page.locator('#recit-article .recit-end-btn', { hasText: 'Testez-vous' }).click();
    await expect(page.locator('#screen-modes')).toBeVisible();
    await expect(page.locator('#modes-header-title')).toHaveText(`Récit : ${DERNIER.titre}`);
    await page.locator('#screen-modes .back-btn').click();
    await expect(page.locator('#screen-recit')).toBeVisible();
});

test('onglet Histoire : « Lire et explorer » mène à la liste des récits', async ({ page }) => {
    await openHistoryCard(page, 'Récits');
    await expect(page.locator('#screen-recits')).toBeVisible();
    await expect(page.locator('#recits-list .recit-card')).toHaveCount(CATALOGUE.length);
    // Dans l’ordre chronologique : le plus ancien en premier, le plus récent en dernier.
    await expect(page.locator('#recits-list .recit-card').first()).toContainText('Les guerres médiques');
    await expect(page.locator('#recits-list .recit-card').last()).toContainText('mur de Berlin');
    await page.locator('#screen-recits .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-categories');
});
