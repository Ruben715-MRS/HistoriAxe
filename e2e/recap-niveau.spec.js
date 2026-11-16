// La leçon de fin de niveau (js/app/levelRecap.js, js/pathRecapCore.js, js/pathRecaps.js) : proposée par un
// bouton à l'écran de fin d'un niveau gagné (jamais imposée), relisible depuis la fiche du niveau.

const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        rewardsRevealCards = () => {};
        markRecapShownThisWeek();
        localStorage.setItem('historiaxe_path_v1', JSON.stringify({ levels: {}, skipped: ['monde0'] }));
        showScreen('screen-categories');
        initCategories();
    });
});

async function jouerNiveau(page, { gagne = true } = {}) {
    const n = await page.evaluate(() => expedition.stages.length);
    for (let i = 0; i < n; i++) {
        if (await page.locator('#expedition-final').isVisible()) break;
        await page.locator('#expedition-go').click();
        await page.evaluate((gagne) => { lives = 3; score = 100; endGame(gagne); }, gagne);
    }
}

test('un niveau gagné propose la leçon (bouton), qui s\'ouvre sur le fil conducteur, la frise, et ramène à la fin du niveau', async ({ page }) => {
    await page.evaluate(() => openHomeTab('today'));
    await page.locator('#btn-path').click();
    await page.locator('.path-node[data-level="prehistoire-1"]').click();
    await page.locator('#path-sheet-play').click();
    await jouerNiveau(page);
    await expect(page.locator('#expedition-final-title')).toHaveText('Niveau réussi !');
    // La leçon est proposée, pas imposée : l'écran de fin reste affiché, avec ses étoiles.
    await expect(page.locator('#expedition-recap')).toBeVisible();
    await page.locator('#expedition-recap').click();
    await expect(page.locator('#screen-level-recap')).toBeVisible();
    await expect(page.locator('#level-recap-title')).toHaveText('Les premiers outils et le feu');
    await expect(page.locator('.level-recap-thread .level-recap-text')).not.toBeEmpty();
    await expect(page.locator('.level-recap-keys li')).not.toHaveCount(0);
    expect(await page.locator('.level-recap-frise .level-recap-item').count()).toBeGreaterThanOrEqual(8);
    await page.locator('#screen-level-recap .back-btn').click();
    await expect(page.locator('#expedition-final')).toBeVisible();
});

test('un niveau perdu ne propose pas la leçon ; un niveau réussi la rouvre depuis sa fiche', async ({ page }) => {
    await page.evaluate(() => openHomeTab('today'));
    await page.locator('#btn-path').click();
    await page.locator('.path-node[data-level="prehistoire-1"]').click();
    await page.locator('#path-sheet-play').click();
    await jouerNiveau(page, { gagne: false });
    await expect(page.locator('#expedition-final')).toBeVisible();
    await expect(page.locator('#expedition-recap')).toBeHidden();
    await page.evaluate(() => {
        localStorage.setItem('historiaxe_path_v1', JSON.stringify({ levels: { 'prehistoire-1': { stars: 1, best: 100, plays: 1 } }, skipped: ['monde0'] }));
        showScreen('screen-path');
        renderPath();
    });
    await page.locator('.path-node[data-level="prehistoire-1"]').click();
    await expect(page.locator('#path-sheet-recap')).toBeVisible();
    await page.locator('#path-sheet-recap').click();
    await expect(page.locator('#screen-level-recap')).toBeVisible();
    await page.locator('#screen-level-recap .back-btn').click();
    await expect(page.locator('#screen-path')).toBeVisible();
});

test('les repères ratés pendant le niveau sont rappelés en tête de la leçon', async ({ page }) => {
    await page.evaluate(() => openHomeTab('today'));
    await page.locator('#btn-path').click();
    await page.locator('.path-node[data-level="prehistoire-1"]').click();
    await page.locator('#path-sheet-play').click();
    const raté = await page.evaluate(() => expedition.plan.events[0].id);
    await page.evaluate((id) => { expedition.missed.push(id); }, raté);
    await jouerNiveau(page);
    await page.locator('#expedition-recap').click();
    await expect(page.locator('.level-recap-review .level-recap-item')).toHaveCount(1);
});

test('chaque boss ouvre une leçon de bilan, et le Monde 0 aussi (sans repères)', async ({ page }) => {
    const r = await page.evaluate(async () => {
        const out = [];
        for (const id of ['monde0-3', 'grece-boss', 'ile-japon-2']) {
            await openLevelRecap(id, 'screen-path', []);
            out.push({
                id,
                visible: !document.getElementById('screen-level-recap').classList.contains('hidden'),
                text: document.querySelector('.level-recap-text').innerText.length,
                items: document.querySelectorAll('.level-recap-frise .level-recap-item').length
            });
        }
        return out;
    });
    r.forEach(x => { expect(x.visible).toBe(true); expect(x.text).toBeGreaterThan(100); });
    expect(r[0].items).toBe(0);
    expect(r[1].items).toBeGreaterThanOrEqual(15);
});
