// Atelier d'un thème personnalisé : créer un thème, y ajouter / modifier / supprimer des événements, créer des
// axes, puis jouer. Aucun axe n'est imposé, et la difficulté n'existe plus.

const { test, expect } = require('./fixtures');

async function versListeDesThemesPerso(page) {
    await page.evaluate(() => {
        selectedCategoryIndex = bdd.findIndex(c => c.isCustomCategory);
        selectedSubcategoryIndex = [];
        showScreen('screen-themes');
    });
}

test('créer un thème (sans difficulté), le remplir dans l\'atelier avec axes et description, puis y jouer', async ({ page }) => {
    await versListeDesThemesPerso(page);
    // Deux cartes : créer un thème, et proposer le nom d'un thème à la communauté.
    await expect(page.locator('.special-card')).toHaveCount(2);
    await page.locator('.special-card', { hasText: 'Créer un nouveau thème' }).click();
    await expect(page.locator('#modal-add-theme')).toBeVisible();
    await expect(page.locator('#custom-theme-diff')).toHaveCount(0);
    await page.fill('#custom-theme-name', 'Histoire de ma vie');
    await page.click('#custom-theme-save-btn');

    // Un thème neuf ouvre l'atelier ; rien n'est jouable, aucun axe n'est imposé.
    await expect(page.locator('#screen-custom-theme')).toBeVisible();
    await expect(page.locator('#workshop-title')).toHaveText('Histoire de ma vie');
    await expect(page.locator('#workshop-play-btn')).toBeDisabled();

    // Axes : on part d'une page blanche.
    await page.click('#workshop-tab-axes');
    await expect(page.locator('#workshop-axes-list .workshop-axis')).toHaveCount(0);
    await page.fill('#workshop-axis-input', 'Famille');
    await page.press('#workshop-axis-input', 'Enter');
    await page.fill('#workshop-axis-input', 'Études');
    await page.press('#workshop-axis-input', 'Enter');
    await expect(page.locator('#workshop-axes-list .workshop-axis')).toHaveCount(2);

    // Événement avec axe et description, puis « en ajouter un autre ».
    await page.click('#workshop-tab-events');
    await page.click('.workshop-add');
    await page.fill('#custom-event-year', '1984');
    await page.fill('#custom-event-title', 'Naissance');
    await page.locator('#custom-event-axes .axis-chip', { hasText: 'Famille' }).click();
    await page.fill('#custom-event-desc', 'Un mardi matin');
    await page.click('#custom-event-save-more-btn');
    await expect(page.locator('#modal-add-event')).toBeVisible();
    await page.fill('#custom-event-title', 'Entrée au collège');
    await page.fill('#custom-event-year', '1996');
    await page.locator('#custom-event-axes .axis-chip', { hasText: 'Études' }).click();
    await page.click('#custom-event-save-btn');
    await expect(page.locator('#modal-add-event')).toBeHidden();
    await expect(page.locator('#workshop-events-list .workshop-event')).toHaveCount(2);
    await expect(page.locator('#workshop-subtitle')).toContainText('2 événements');

    // Modification : le titre change, la description est conservée.
    await page.locator('#workshop-events-list .workshop-event', { hasText: 'Naissance' }).click();
    await expect(page.locator('#custom-event-desc')).toHaveValue('Un mardi matin');
    await page.fill('#custom-event-title', 'Ma naissance');
    await page.click('#custom-event-save-btn');
    await expect(page.locator('#workshop-events-list')).toContainText('Ma naissance');

    // Le thème et ses données survivent à un rechargement des données du stockage.
    const saved = await page.evaluate(() => customThemesLoad()[0]);
    expect(saved.difficulte).toBeUndefined();
    expect(saved.axeOrder).toEqual(['Famille', 'Études']);
    expect(saved.events.map(e => e.titre)).toEqual(['Ma naissance', 'Entrée au collège']);

    // Jouer : l'écran des axes propose les deux axes créés.
    await page.click('#workshop-play-btn');
    await expect(page.locator('#screen-axes')).toBeVisible();
    await expect(page.locator('#axes-container .axis-card')).toHaveCount(2);
    await page.click('#axes-continue-btn');
    await expect(page.locator('#screen-modes')).toBeVisible();
    // Dans les modes, l'atelier remplace « Ajouter un événement ».
    await expect(page.locator('#mode-card-add-event')).toBeHidden();
    await page.locator('#mode-card-edit-theme').click();
    await expect(page.locator('#screen-custom-theme')).toBeVisible();

    // Supprimer un axe garde ses événements, « sans axe ».
    await page.click('#workshop-tab-axes');
    page.once('dialog', d => d.accept());
    await page.locator('#workshop-axes-list .workshop-axis', { hasText: 'Études' }).getByRole('button', { name: /Supprimer l'axe/ }).click();
    await page.click('#confirm-ok-btn');
    await expect(page.locator('#workshop-axes-list .workshop-axis')).toHaveCount(2); // Famille + « Sans axe »
    await expect(page.locator('#workshop-axes-list')).toContainText('Sans axe');
});

test('un thème sans axe passe directement aux modes ; un thème d\'avant l\'atelier perd l\'axe par défaut', async ({ page }) => {
    await page.evaluate(() => {
        localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify([{
            id: 'custom_thm_old', nom: 'Ancien', difficulte: 'Tous niveaux', isCustom: true,
            events: [{ id: 'custom_evt_1', titre: 'A', date: 1900, axe: 'Événements personnalisés', isCustom: true },
                     { id: 'custom_evt_2', titre: 'B', date: 1950, axe: 'Événements personnalisés', isCustom: true }]
        }]));
        loadCustomThemesIntoBdd();
    });
    const t = await page.evaluate(() => customThemesLoad()[0]);
    expect(t.events.every(e => !e.axe)).toBe(true);
    expect(t.difficulte).toBeUndefined();

    await versListeDesThemesPerso(page);
    await expect(page.locator('.data-card-meta')).toContainText('2 événements');
    await page.locator('.data-card-play').click();
    await expect(page.locator('#screen-modes')).toBeVisible();
});
