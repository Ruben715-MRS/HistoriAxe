// Méthodologie (js/app/methodologie.js) : la carte rejoint Mode Carte / Chrono-Géo, même emplacement
// et même couleur qu'« Année entière », mais seulement sur l'écran « Programmes du lycée » lui-même
// (pas sur chaque classe, qui a déjà sa propre carte « Année entière »).

const { test, expect, visibleScreen } = require('./fixtures');

async function ouvrirProgrammesDuLycee(page) {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        const ci = bdd.findIndex(c => c.nom === 'Programmes scolaires');
        const france = bdd[ci].subcategories.findIndex(s => s.nom === 'France');
        const lycee = bdd[ci].subcategories[france].subcategories.findIndex(s => s.nom === 'Programmes du lycée');
        selectedCategoryIndex = ci;
        selectedSubcategoryIndex = [france, lycee];
        showScreen('screen-subcategories');
    });
    await expect(page.locator('#screen-subcategories')).toBeVisible();
}

test('« Programmes du lycée » : la carte « Méthodologie » ouvre la fiche dans un cadre isolé', async ({ page }) => {
    await ouvrirProgrammesDuLycee(page);
    const card = page.locator('.methodo-mode-card');
    await expect(card).toBeVisible();
    await card.click();
    expect(await visibleScreen(page)).toBe('screen-methodologie');
    const frame = page.locator('#methodologie-frame');
    await expect(frame).toHaveAttribute('src', 'assets/methodologie/lycee.html');
    await expect(frame).toHaveAttribute('sandbox', /allow-scripts/);
    await page.locator('#screen-methodologie .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-subcategories');
    await expect(page.locator('#methodologie-frame')).not.toHaveAttribute('src', /.+/);
});

test('« Classe de Seconde » : pas de carte « Méthodologie » (elle a déjà « Année entière »)', async ({ page }) => {
    await ouvrirProgrammesDuLycee(page);
    await page.locator('h4', { hasText: 'Classe de Seconde' }).first().click();
    await expect(page.locator('#screen-themes')).toBeVisible();
    // L'écran des sous-catégories, masqué, garde sa propre carte : on regarde l'écran de la classe.
    await expect(page.locator('#screen-themes .methodo-mode-card')).toHaveCount(0);
    await expect(page.locator('#screen-themes .year-mode-card')).toBeVisible();
});
