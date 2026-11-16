// La frise des époques de l'onglet « Explorer » (js/app/categories.js, js/eraFilterCore.js) : un filtre.
const { test, expect, visibleScreen } = require('./fixtures');

test('« Explorer » : la frise liste ses sept pastilles, « Tout » montre les catégories', async ({ page }) => {
    await page.locator('#tab-explore').click();
    await expect(page.locator('#explore-era-frise .era-stop')).toHaveCount(7);
    await expect(page.locator('#era-all')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#cat-grid')).toBeVisible();
});

test('choisir une époque remplace les catégories par les thèmes qui la traversent, groupés par catégorie', async ({ page }) => {
    await page.locator('#tab-explore').click();
    await page.locator('#era-moyen-age').click();
    await expect(page.locator('#era-moyen-age')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#era-all')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#cat-grid')).toHaveCount(0);
    await expect(page.locator('.era-head-title')).toHaveText('Moyen Âge');
    await expect(page.locator('.era-head-sub')).toContainText('476 – 1492');
    expect(await page.locator('.era-group').count()).toBeGreaterThan(1);
    expect(await page.locator('.era-row').count()).toBeGreaterThan(8);
    // Un groupe long n'en montre que huit, le reste se déplie.
    const plus = page.locator('.era-more').first();
    await expect(plus).toBeVisible();
    const avant = await page.locator('.era-row').count();
    await plus.click();
    expect(await page.locator('.era-row').count()).toBeGreaterThan(avant);
    // « Tout » rend les catégories.
    await page.locator('#era-all').click();
    await expect(page.locator('#cat-grid')).toBeVisible();
    await expect(page.locator('.era-head-title')).toHaveCount(0);
});

test('un thème de la liste s\'ouvre, et ce thème a bien des événements de l\'époque', async ({ page }) => {
    await page.locator('#tab-explore').click();
    await page.locator('#era-antiquite').click();
    const premier = page.locator('.era-row').first();
    const titre = await premier.locator('.era-row-title').innerText();
    await premier.click();
    await page.waitForSelector('#screen-axes:not(.hidden), #screen-modes:not(.hidden)');
    const ok = await page.evaluate((nom) => {
        const th = getCurrentTheme();
        return th.nom === nom && th.events.some(e => EraFilter.eraOf(e.date) === 'antiquite');
    }, titre);
    expect(ok).toBe(true);
});

test('la recherche suit l\'époque choisie', async ({ page }) => {
    await page.locator('#tab-explore').click();
    await page.locator('#theme-search-input').fill('rome');
    await expect(page.locator('.search-result-item').first()).toBeVisible();
    const tous = await page.locator('.search-result-item').count();
    await page.locator('#era-present').click();
    await expect(page.locator('#theme-search-input')).toHaveValue('rome');
    const surLEpoque = await page.locator('.search-result-item').count();
    expect(surLEpoque).toBeLessThan(tous);
});

test('la frise s\'atteint au clavier', async ({ page }) => {
    await page.locator('#tab-explore').click();
    await page.locator('#era-xix').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#era-xix')).toHaveAttribute('aria-pressed', 'true');
    expect(await visibleScreen(page)).toBe('screen-categories');
});
