// Le bandeau de la série (js/app/streak-card.js) doit apparaître à la fin de la première partie du jour,
// quel que soit le mode : Défi du jour, jeux d'arcade… (point d'entrée : streakOnGameFinished).

const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        localStorage.removeItem('historiaxe_streak_v1');
        showScreen('screen-categories');
        initCategories();
    });
});

test('Défi du jour : le bandeau apparaît à la fin de la partie', async ({ page }) => {
    await page.evaluate(() => { startDailyChallenge(); });
    await page.evaluate(() => { score = 100; endGame(true); });
    await expect(page.locator('#streak-card')).toHaveCount(1);
    // L'écran de fin s'ouvre juste après : le bandeau doit rester visible (showScreen masque les `body > div`).
    await page.waitForTimeout(500);
    await expect(page.locator('#streak-card')).toBeVisible();
});

test('Fin d\'un jeu d\'arcade : le bandeau apparaît, une seule fois par jour', async ({ page }) => {
    await page.evaluate(() => { arcadeRecord('snake', 10); });
    await expect(page.locator('#streak-card')).toHaveCount(1);
    const second = await page.evaluate(() => { streakCardClear(); arcadeRecord('snake', 20); return !!document.getElementById('streak-card'); });
    expect(second).toBe(false);
});
