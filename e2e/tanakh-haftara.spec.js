// Tanakh, « Par paracha » : la haftara de la paracha (achkénaze et séfarade), son texte dans le livre des Prophètes avec le retour à la paracha, et « Paracha et
// haftara par date » (js/app/tanakh.js, js/haftarotCore.js, data/torah/haftarot.json et calendar.json).

const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
        openTool('tanakh', 'screen-tools');
    });
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await page.locator('#tool-tanakh-mode button', { hasText: 'Par paracha' }).click();
});

test('la haftara de la paracha : deux rites, le texte des Prophètes, retour à la paracha', async ({ page }) => {
    const cycle = page.locator('#tool-tanakh-cycle');
    await expect(cycle).toBeVisible();
    // Béréchit : Isaïe 42:5 – 43:10 (achkénaze) et 42:5 – 42:21 (séfarade).
    await expect(cycle).toContainText('Haftara');
    await expect(cycle.locator('button[data-rite="a"]')).toContainText('Achkénaze');
    await expect(cycle.locator('button[data-rite="s"]')).toContainText('Séfarade');
    await cycle.locator('button[data-rite="a"]').click();
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('Haftara de Béréchit');
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('rite achkénaze');
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('Isaïe 42:5–43:10');
    // Le texte d'Isaïe, de 42:5 à 43:10, avec un titre par chapitre ; pas de choix de chapitre.
    await expect(page.locator('#tool-tanakh-text .tanakh-chapter-title')).toHaveText(['Chapitre 42', 'Chapitre 43']);
    expect(await page.locator('#tool-tanakh-text .tanakh-block').count()).toBeGreaterThan(20);
    await expect(page.locator('#tool-tanakh-chapter')).toBeHidden();
    await expect(page.locator('#tool-tanakh-nav-bottom')).toBeHidden();
    // Retour à la paracha : Béréchit, au même endroit.
    await page.locator('#tool-tanakh-haftara-back').click();
    await expect(page.locator('#tool-tanakh-chapter')).toHaveValue('0');
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('Haftara');
});

test('une haftara des douze petits prophètes affiche les chapitres de la partie (Osée), et Vézot Ha-Bérakha n\'a pas de haftara de chabbat', async ({ page }) => {
    // Vayélekh/Chouva : Osée 14 et Michée 7, par date : le chabbat du 27 septembre 2025.
    await page.locator('.tanakh-week summary').click();
    await page.locator('#tool-tanakh-date').fill('2025-09-27');
    await expect(page.locator('#tool-tanakh-week-result')).toContainText('27 septembre 2025');
    await expect(page.locator('#tool-tanakh-week-result')).toContainText('Chabbat Chouva');
    await page.locator('#tool-tanakh-week-result button[data-rite="all"], #tool-tanakh-week-result .tanakh-haftara-chips button').first().click();
    await expect(page.locator('#tool-tanakh-text .tanakh-chapter-title').first()).toContainText('Osée');
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('Osée 14:2–10');
    await page.locator('#tool-tanakh-haftara-back').click();
    // Dernière paracha du Deutéronome.
    await page.locator('#tool-tanakh-chapter').selectOption({ index: 10 });
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('Sim\'hat Torah');
});

test('paracha et haftara par date : un chabbat ordinaire, un chabbat spécial, une fête, une date hors calendrier', async ({ page }) => {
    await page.locator('.tanakh-week summary').click();
    const date = page.locator('#tool-tanakh-date');
    const result = page.locator('#tool-tanakh-week-result');
    // Noa'h, le 25 octobre 2025.
    await date.fill('2025-10-22');
    await expect(result).toContainText('25 octobre 2025');
    await expect(result).toContainText('Noa');
    await expect(result).toContainText('Isaïe 54:1–55:5');
    // Chabbat Zakhor : le 28 février 2026 (Tétsavé), haftara de 1 Samuel 15.
    await date.fill('2026-02-28');
    await expect(result).toContainText('Chabbat Zakhor');
    await expect(result).toContainText('1 Samuel 15:2–34');
    await result.locator('#tool-tanakh-week-open').click();
    await expect(page.locator('#tool-tanakh-chapter option:checked')).toContainText('Tétsavé');
    // Un chabbat de fête (Pessa'h 2025 : le 19 avril) n'a pas de paracha ; 2040 est hors du calendrier.
    await expect(page.locator('.tanakh-week')).toHaveJSProperty('open', true);   // le choix « ouvert » est gardé d'un affichage à l'autre
    await page.locator('#tool-tanakh-date').fill('2025-04-19');
    await expect(page.locator('#tool-tanakh-week-result')).toContainText('fête');
    await page.locator('#tool-tanakh-date').fill('2040-03-03');
    await expect(page.locator('#tool-tanakh-week-result')).toContainText('2025 à 2036');
});
