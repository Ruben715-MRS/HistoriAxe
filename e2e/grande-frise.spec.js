// La Grande Frise (js/app/frise-monde.js, js/friseMondeCore.js, js/friseMondeData.js) : l'écran de l'Atelier et de l'onglet « Explorer », ses voies,
// la coupe, la fiche d'une période, « Jouer cette période » et le bouton de la fiche d'un événement.

const { test, expect, visibleScreen } = require('./fixtures');

async function ouvrirLaFrise(page) {
    await page.evaluate(() => showScreen('screen-tools'));
    await page.locator('#screen-tools .arcade-card', { hasText: 'La Grande Frise' }).click();
    await page.waitForSelector('#gf-view .gf-stage');
}

test('l\'Atelier ouvre la frise : huit voies, des périodes sur chacune, la règle à paliers', async ({ page }) => {
    await ouvrirLaFrise(page);
    expect(await visibleScreen(page)).toBe('screen-tool-grandefrise');
    expect(await page.locator('.gf-lane').count()).toBe(8);
    expect(await page.locator('.gf-bar').count()).toBeGreaterThan(200);
    // Une graduation par palier au moins, et un bandeau « 1 graduation = N ans » par palier.
    expect(await page.locator('.gf-scales span').count()).toBe(6);
    await expect(page.locator('.gf-lane-head .gf-pill').first()).toContainText('Empires');
    // Retour à l'Atelier.
    await page.locator('#screen-tool-grandefrise .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('l\'onglet « Explorer » propose aussi la frise, et son retour y ramène', async ({ page }) => {
    await page.evaluate(() => openHomeTab('explore'));
    await page.locator('#btn-frise').click();
    await page.waitForSelector('#gf-view .gf-stage');
    expect(await visibleScreen(page)).toBe('screen-tool-grandefrise');
    await page.locator('#screen-tool-grandefrise .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-categories');
    await expect(page.locator('#btn-frise')).toBeVisible();
});

test('un point du jeu trace la coupe à sa date et la fiche dit ce qui se passe ailleurs', async ({ page }) => {
    await ouvrirLaFrise(page);
    await page.evaluate(() => gfScrollToYear(1300, false));
    const point = page.locator('.gf-dot-ev', { hasText: 'Constantinople' }).first();
    await expect(point).toBeVisible();
    await point.click();
    expect(await page.evaluate(() => gfCut)).toBe(1453);
    await expect(page.locator('.gf-cut b')).toHaveText('1453');
    await expect(page.locator('#gf-sheet')).toContainText('En 1453, ailleurs');
    // Une période en cours par aire : l'Empire ottoman, les Ming…
    await expect(page.locator('#gf-sheet .gf-mc', { hasText: 'Empire ottoman' })).toBeVisible();
    await expect(page.locator('#gf-sheet .gf-mc', { hasText: 'Ming' })).toBeVisible();
    // La fiche se ferme.
    await page.locator('#gf-sheet .gf-close').click();
    await expect(page.locator('#gf-sheet')).toBeHidden();
    expect(await page.evaluate(() => gfCut)).toBeNull();
});

test('un empire dit les aires qu\'il traverse et les surligne', async ({ page }) => {
    await ouvrirLaFrise(page);
    await page.locator('.gf-bar', { hasText: 'Empire ottoman' }).first().click();
    await expect(page.locator('#gf-sheet')).toContainText('Traverse');
    expect(await page.locator('.gf-ghost').count()).toBe(3);
});

test('« Jouer cette période » lance une révision limitée à la période, avec son titre', async ({ page }) => {
    await ouvrirLaFrise(page);
    await page.locator('.gf-bar', { hasText: 'Empire ottoman' }).first().click();
    const jouer = page.locator('#gf-sheet .gf-actions .btn').first();
    await expect(jouer).toBeEnabled();
    await jouer.click();
    expect(await visibleScreen(page)).toBe('screen-modes');
    const etat = await page.evaluate(() => ({ mode: revisionMode, kind: revisionKind, n: revisionEvents.length, titre: document.getElementById('modes-header-title').innerText }));
    expect(etat.mode).toBe(true);
    expect(etat.kind).toBe('periode');
    expect(etat.n).toBeGreaterThanOrEqual(6);
    expect(etat.titre).toContain('Empire ottoman');
    // Tous les événements du vivier datent de la période (1299 – 1922) et du thème de l'empire.
    const hors = await page.evaluate(() => revisionEvents.filter(e => e.date < 1299 || e.date >= 1922).length);
    expect(hors).toBe(0);
});

test('« Ma progression » colore les points d\'après la révision espacée', async ({ page }) => {
    await page.evaluate(() => srsSave({ ott12: { box: 5, lastReviewed: Date.now(), failCount: 0, successCount: 3 } }));
    await ouvrirLaFrise(page);
    await page.evaluate(() => gfScrollToYear(1300, false));
    // Sur téléphone, l'interrupteur est dans le menu des aires.
    await page.locator('#gf-menu-btn').click();
    await page.locator('#gf-mastery-menu').click();
    await expect(page.locator('#gf-mastery-menu')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#gf-menu-btn').click();
    await expect(page.locator('.gf-dot-ev.is-ok').first()).toBeVisible();
    await expect(page.locator('.gf-dot-ev.is-new').first()).toBeVisible();
});

test('la fiche d\'un événement propose de le situer sur la frise, et pas depuis la frise elle-même', async ({ page }) => {
    await page.evaluate(() => {
        const entry = getAllEventsWithLocation().find(x => x.event.id === 'ott12');
        openModal(entry.event, entry);
    });
    await expect(page.locator('#modal-frise-btn')).toBeVisible();
    await page.locator('#modal-frise-btn').click();
    await page.waitForSelector('#gf-view .gf-stage');
    expect(await visibleScreen(page)).toBe('screen-tool-grandefrise');
    expect(await page.evaluate(() => gfCut)).toBe(1453);
    // Depuis la frise, la fiche n'offre pas de bouton qui ramènerait au même endroit.
    await page.evaluate(() => { const entry = getAllEventsWithLocation().find(x => x.event.id === 'ott12'); openModal(entry.event, entry); });
    await expect(page.locator('#modal-frise-btn')).toBeHidden();
});

test('la recherche trouve une période et un événement', async ({ page }) => {
    await ouvrirLaFrise(page);
    await page.locator('.gf-tb-search').click();
    await page.fill('#gf-search', 'songha');
    const periode = page.locator('#gf-results button', { hasText: /^Empire songhaï$/ });
    await expect(periode).toBeVisible();
    await periode.click();
    await expect(page.locator('#gf-sheet')).toContainText('Empire songhaï');
});

test('masquer une aire la retire de la frise, et le choix est gardé', async ({ page }) => {
    await ouvrirLaFrise(page);
    await page.locator('#gf-menu-btn').click();
    await page.locator('#gf-aires .gf-aire-chip', { hasText: 'Afrique' }).click();
    expect(await page.locator('.gf-lane').count()).toBe(7);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_grandefrise_v1')).hidden)).toEqual(['afrique']);
});
