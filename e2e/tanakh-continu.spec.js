// Tanakh, « Texte continu » : les versets se suivent dans un même paragraphe, sans retour à la ligne (js/app/tanakh.js, tanakhRenderFlowText).

const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
        openTool('tanakh', 'screen-tools');
    });
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
});

const flowChip = (page, name) => page.locator('#tool-tanakh-flow button', { hasText: name });

test('texte continu : plusieurs versets dans un même paragraphe, et le choix est mémorisé', async ({ page }) => {
    const verses = await page.locator('#tool-tanakh-text .tanakh-verse').count();
    expect(verses).toBeGreaterThan(8);   // verset par verset : un paragraphe hébreu par verset
    await flowChip(page, 'Texte continu').click();
    await expect(flowChip(page, 'Texte continu')).toHaveAttribute('aria-pressed', 'true');
    const he = page.locator('#tool-tanakh-text .tanakh-verse.tanakh-flow');
    expect(await he.count()).toBeLessThan(verses);
    const first = he.first();
    expect(await first.locator('.tanakh-num').count()).toBeGreaterThan(1);
    // le français suit l'hébreu de la même tranche de versets, avec les mêmes numéros
    const fr = page.locator('#tool-tanakh-text .tanakh-fr.tanakh-flow').first();
    expect(await fr.locator('.tanakh-num').count()).toBe(await first.locator('.tanakh-num').count());
    await expect(page.locator('#tool-tanakh-flow-note')).toBeVisible();
    await expect(page.locator('#tool-tanakh-chne-label')).toBeHidden();   // pas de Chné Mikra en texte continu
    await expect(page.locator('#tool-tanakh-text .tanakh-comm-badge')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('tanakhFlow'))).toBe('text');
    // retour au verset par verset
    await flowChip(page, 'Verset par verset').click();
    await expect(page.locator('#tool-tanakh-text .tanakh-verse')).toHaveCount(verses);
    await expect(page.locator('#tool-tanakh-flow-note')).toBeHidden();
    await expect(page.locator('#tool-tanakh-chne-label')).toBeVisible();
});

test('une barre grise sépare les langues, les voyelles et la mise en page', async ({ page }) => {
    const seps = page.locator('#screen-tool-tanakh .tanakh-chips-sep');
    await expect(seps).toHaveCount(2);
    const y = (sel) => page.locator(sel).evaluate(el => el.getBoundingClientRect().top);
    expect(await y('#tool-tanakh-show')).toBeLessThan(await seps.nth(0).evaluate(el => el.getBoundingClientRect().top));
    expect(await seps.nth(0).evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(await y('#tool-tanakh-vowels'));
    expect(await y('#tool-tanakh-vowels')).toBeLessThan(await seps.nth(1).evaluate(el => el.getBoundingClientRect().top));
    expect(await seps.nth(1).evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(await y('#tool-tanakh-flow'));
});

test('texte continu : hébreu seul, coupé aux marques du texte', async ({ page }) => {
    await flowChip(page, 'Texte continu').click();
    await page.locator('#tool-tanakh-show button', { hasText: /^Hébreu$/ }).click();
    expect(await page.locator('#tool-tanakh-text .tanakh-verse.tanakh-flow').count()).toBeLessThan(10);
    await expect(page.locator('#tool-tanakh-text .tanakh-fr')).toHaveCount(0);
});

test('texte continu : une aliyah coupe le paragraphe, et le texte n\'est pas dupliqué', async ({ page }) => {
    await page.locator('#tool-tanakh-mode button', { hasText: 'Par paracha' }).click();
    await flowChip(page, 'Texte continu').click();
    await expect(page.locator('#tool-tanakh-text .tanakh-aliyah-title').first()).toBeVisible();
    const verseNums = await page.locator('#tool-tanakh-text .tanakh-verse.tanakh-flow .tanakh-num').count();
    await flowChip(page, 'Verset par verset').click();
    await expect(page.locator('#tool-tanakh-text .tanakh-verse')).toHaveCount(verseNums);
});

test('texte continu : un paragraphe se coupe après une marque (פ) du texte', async ({ page }) => {
    await flowChip(page, 'Texte continu').click();
    await page.locator('#tool-tanakh-show button', { hasText: /^Hébreu$/ }).click();
    // Genèse 1 : marques après les versets 5, 8, 13, 19 et 23 (celle du verset 31 clôt le chapitre), soit six paragraphes ; le deuxième commence au verset 6 (ו, vav)
    const paragraphs = page.locator('#tool-tanakh-text .tanakh-verse.tanakh-flow');
    await expect(paragraphs).toHaveCount(6);
    await expect(paragraphs.nth(1).locator('.tanakh-num').first()).toHaveText('ו');
});

test('texte continu : le numéro d\'un verset commenté ouvre ses commentaires sous lui, et « Masquer » les referme', async ({ page }) => {
    await flowChip(page, 'Texte continu').click();
    await page.locator('#tool-tanakh-show button', { hasText: /^Hébreu$/ }).click();
    const paragraphs = page.locator('#tool-tanakh-text .tanakh-verse.tanakh-flow');
    const before = await paragraphs.count();
    const num = page.locator('#tool-tanakh-text .tanakh-num-btn').first();
    await expect(num).toBeVisible();
    await expect(num).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#tool-tanakh-text .tanakh-comm')).toHaveCount(0);
    await num.click();
    // les commentaires (chargés à la demande) s'ouvrent sous le verset, le paragraphe est coupé juste après lui
    const flowComm = page.locator('#tool-tanakh-text .tanakh-flow-comm');
    await expect(flowComm).toHaveCount(1);
    await expect(flowComm.locator('.tanakh-comm').first()).toBeVisible();
    await expect(flowComm.locator('.tanakh-flow-comm-head')).toContainText('Commentaires sur le verset 1');
    await expect(page.locator('#tool-tanakh-text .tanakh-num-btn').first()).toHaveAttribute('aria-expanded', 'true');
    expect(await paragraphs.count()).toBe(before + 1);
    await expect(page.locator('#tool-tanakh-text .tanakh-comm-badge')).toHaveCount(0);
    await expect(page.locator('#tool-tanakh-source')).toContainText('Rachi');   // la source de l'exégète s'affiche
    // « Masquer » referme, et le paragraphe se recolle
    await flowComm.getByRole('button', { name: 'Masquer' }).click();
    await expect(page.locator('#tool-tanakh-text .tanakh-flow-comm')).toHaveCount(0);
    expect(await paragraphs.count()).toBe(before);
    // l'état ouvert est partagé avec le verset par verset : la pastille 💬 du verset 1 y est dépliée
    await page.locator('#tool-tanakh-text .tanakh-num-btn').first().click();
    await flowChip(page, 'Verset par verset').click();
    await expect(page.locator('#tool-tanakh-text .tanakh-comm-badge').first()).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#tool-tanakh-text .tanakh-comm').first()).toBeVisible();
});

test('texte continu : les cases du panneau « Commentateurs » ne font pas apparaître de commentaires', async ({ page }) => {
    await page.locator('#tool-tanakh-comm summary').click();
    await page.locator('#tool-tanakh-comm-rashi').check();
    await expect(page.locator('#tool-tanakh-text .tanakh-comm').first()).toBeVisible();   // verset par verset : sous chaque verset
    await flowChip(page, 'Texte continu').click();
    await expect(page.locator('#tool-tanakh-comm')).toBeHidden();
    await expect(page.locator('#tool-tanakh-text .tanakh-comm')).toHaveCount(0);
    await flowChip(page, 'Verset par verset').click();
    await expect(page.locator('#tool-tanakh-comm-rashi')).toBeChecked();   // la case est gardée
    await expect(page.locator('#tool-tanakh-text .tanakh-comm').first()).toBeVisible();
});

test('texte continu : au clavier, Entrée sur un numéro ouvre les commentaires et le focus y reste', async ({ page }) => {
    await flowChip(page, 'Texte continu').click();
    await page.locator('#tool-tanakh-show button', { hasText: /^Hébreu$/ }).click();
    const num = page.locator('#tool-tanakh-text .tanakh-num-btn').first();
    await num.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#tool-tanakh-text .tanakh-flow-comm')).toHaveCount(1);
    await expect(page.locator('#tool-tanakh-text .tanakh-num-btn').first()).toBeFocused();
});
