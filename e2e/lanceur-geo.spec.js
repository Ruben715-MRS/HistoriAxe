// Le lanceur des jeux de géographie (js/app/geo-launch.js, js/geoLaunchCore.js) : dans les six écrans de jeux, les jeux sont rangés
// par façon de jouer, et chacun s'ouvre sur le même panneau (aperçu, règle, réglages du jeu, « Jouer »).

const { test, expect, visibleScreen, launchGeoGame, reglageChip } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
    });
});

const MENUS = [
    ['geoquiz', 'openGeoQuizMenu', 'screen-geoquiz', 13], ['cities', 'openCitiesMenu', 'screen-cities', 6],
    ['admin', 'openAdminMenu', 'screen-admin', 4], ['france', 'openFranceMenu', 'screen-france', 7],
    ['geogames', 'openGeoGamesMenu', 'screen-geogames', 12], ['writingquiz', 'openWritingQuizMenu', 'screen-writingquiz', 3]
];

test('chaque jeu des six écrans ouvre son panneau : un aperçu, une règle, au moins un réglage, « Jouer »', async ({ page }) => {
    for (const [screen, open, id, count] of MENUS) {
        await page.evaluate(fn => window[fn]('screen-arcade'), open);
        expect(await visibleScreen(page)).toBe(id);
        const cards = page.locator('#geolaunch-' + screen + ' .gl-card');
        await expect(cards).toHaveCount(count);
        // Les groupes suivent l'ordre des façons de jouer ; aucun n'est vide.
        const groups = await page.locator('#geolaunch-' + screen + ' .gl-group').evaluateAll(els => els.map(g => g.querySelectorAll('.gl-card').length));
        expect(groups.every(n => n > 0)).toBe(true);
        for (let i = 0; i < count; i++) {
            await cards.nth(i).click();
            const sheet = page.locator('#geolaunch-sheet');
            await expect(sheet).toBeVisible();
            await expect(page.locator('#geolaunch-title')).not.toBeEmpty();
            await expect(page.locator('#geolaunch-rule')).not.toBeEmpty();
            await expect(page.locator('#geolaunch-preview > svg')).toHaveCount(1);
            expect(await page.locator('#geolaunch-rows .gl-row').count()).toBeGreaterThan(0);
            await expect(page.locator('#geolaunch-play')).toBeFocused();
            await page.keyboard.press('Escape');
            await expect(sheet).toBeHidden();
            await expect(cards.nth(i)).toBeFocused();
        }
    }
});

test('le panneau garde le clavier (Tab boucle), se ferme d\'un toucher à côté', async ({ page }) => {
    await page.evaluate(() => openWritingQuizMenu('screen-arcade'));
    await launchGeoGame(page, 'writingquiz.order', [], { jouer: false });
    // close, 3 écritures, 4 rythmes, Jouer : Tab depuis « Jouer » revient au début.
    await page.keyboard.press('Tab');
    await expect(page.locator('#geolaunch-sheet .gl-close')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#geolaunch-play')).toBeFocused();
    await page.mouse.click(10, 10);
    await expect(page.locator('#geolaunch-sheet')).toBeHidden();
});

test('Régions et départements : le territoire se choisit dans le panneau ; « Les régions » sur la carte n\'a que le rythme', async ({ page }) => {
    await page.evaluate(() => openFranceMenu('screen-arcade'));
    await expect(page.locator('#geolaunch-france .gl-group-title')).toHaveText(['Situer', 'Reconnaître', 'Nommer']);
    await launchGeoGame(page, 'france.reg_locate', [], { jouer: false });
    await expect(page.locator('#geolaunch-rows .gl-row')).toHaveCount(1);
    await expect(page.locator('#geolaunch-rows [data-row="pace"]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await launchGeoGame(page, 'france.dep_code', [['level', 'Difficile']], { jouer: false });
    await expect(page.locator('#fr-scope option')).toHaveCount(15);   // métropole, tout, 13 régions
    await page.locator('#fr-scope').selectOption('53');
    await expect(page.locator('#geolaunch-sheet [data-row="level"] .gl-row-hint')).toHaveText('4 départements dans ce territoire et cette difficulté.');
    expect(await page.evaluate(() => localStorage.getItem('historiaxe_france_scope'))).toBe('53');
    await page.locator('#geolaunch-play').click();
    await page.locator('#fr-play').waitFor({ state: 'visible' });
    await expect(page.locator('#fr-options .quiz-option').first()).toBeVisible();
});

test('Défis cartes et repères : « Où ? » seulement pour les silhouettes, les distances et les fuseaux ; une partie se lance', async ({ page }) => {
    await page.evaluate(() => openGeoGamesMenu('screen-arcade'));
    await expect(page.locator('#geolaunch-geogames .gl-group-title')).toHaveText(['Reconnaître', 'Nommer', 'Comparer', 'Estimer']);
    await launchGeoGame(page, 'geogames.who', [], { jouer: false });
    await expect(page.locator('#geolaunch-sheet [data-row="zone"]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await launchGeoGame(page, 'geogames.closest', [['zone', 'Europe'], ['pace', '15 s']]);
    await page.locator('#gg-play').waitFor({ state: 'visible' });
    await expect(page.locator('#gg-timer')).toBeVisible();
    expect(await page.evaluate(() => geoQuizPrefsNow().zone)).toBe('europe');
});
