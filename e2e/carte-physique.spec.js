// La carte physique du monde (js/app/physical-maps.js, js/physicalMapsCore.js) : le relief se charge pour de bon (MapLibre, WebGL, image locale),
// on explore par la liste ou au toucher, on joue (« où est… ? »), et la case « Frontières » ajoute les contours des pays.
// Les placements du jeu passent par physPlaceGuess(lon, lat), comme geoSetGuess dans carte.spec.js.

const { test, expect, visibleScreen } = require('./fixtures');

async function ouvrir(page) {
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Carte physique du monde' }).click();
    await expect(page.locator('#screen-tool-physical')).toBeVisible();
    await page.waitForFunction(() => physMap && physMapReady, null, { timeout: 30_000 });
}

test('l\'écran s\'ouvre depuis l\'Atelier, sans texte non traduit, avec toutes les catégories', async ({ page }) => {
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Carte physique du monde' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-physical');
    await page.waitForFunction(() => physMap && physMapReady, null, { timeout: 30_000 });
    expect(await page.locator('#screen-tool-physical').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-physical-kinds .tool-history-chip')).toHaveCount(14);
    expect(await page.locator('#tool-physical-select option').count()).toBeGreaterThan(150);
});

test('explorer : choisir un élément dans la liste le nomme, le met en surbrillance et cadre la carte', async ({ page }) => {
    await ouvrir(page);
    await page.selectOption('#tool-physical-select', 'river-nil');
    await expect(page.locator('#tool-physical-fiche')).toContainText('Nil');
    await expect(page.locator('#tool-physical-fiche')).toContainText('Fleuve');
    // La fiche enrichie : longueur, source, pays, et « À retenir ».
    await expect(page.locator('#tool-physical-fiche .phys-facts')).toContainText('≈ 6 650 km');
    await expect(page.locator('#tool-physical-fiche .phys-facts')).toContainText('Égypte');
    await expect(page.locator('#tool-physical-fiche .phys-note')).toContainText('À retenir');
    expect(await page.evaluate(() => physMap.getFilter('sel-line'))).toEqual(['==', ['get', 'id'], 'river-nil']);
    // Décocher « Fleuves » retire les fleuves de la liste et efface la sélection.
    await page.locator('#tool-physical-kinds .tool-history-chip', { hasText: 'Fleuves' }).click();
    expect(await page.locator('#tool-physical-select option[value="river-nil"]').count()).toBe(0);
    await expect(page.locator('#tool-physical-fiche')).toContainText('Touchez');
});

test('explorer : toucher le Nil sur la carte le sélectionne', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#tool-physical-map').scrollIntoViewIfNeeded();
    await page.evaluate(() => physMap.jumpTo({ center: [31.3, 27], zoom: 4 }));
    await page.waitForFunction(() => physMap.loaded());
    const pt = await page.evaluate(() => { const p = physMap.project([31.5, 26.2]); const r = physMap.getContainer().getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y }; });
    await page.mouse.click(pt.x, pt.y);
    await expect(page.locator('#tool-physical-fiche')).toContainText('Nil');
});

test('les frontières : une case, une couche de traits, retirée quand on la décoche', async ({ page }) => {
    await ouvrir(page);
    expect(await page.evaluate(() => !!physMap.getLayer('borders'))).toBe(false);
    await page.locator('#tool-physical-borders').check();
    await page.waitForFunction(() => physMap.getLayer('borders') && physMap.getLayoutProperty('borders', 'visibility') === 'visible');
    expect(await page.evaluate(() => physMap.getLayer('borders').type)).toBe('line');
    await page.locator('#tool-physical-borders').uncheck();
    await page.waitForFunction(() => physMap.getLayoutProperty('borders', 'visibility') === 'none');
});

test('le jeu : dix manches, la distance à la forme donne les points, rien n\'est affiché sur la carte avant la réponse', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#tool-physical-mode-play').click();
    await expect(page.locator('#tool-physical-prompt')).toContainText('Où se trouve');
    await expect(page.locator('#tool-physical-validate')).toBeDisabled();
    expect(await page.evaluate(() => physGame.rounds.length)).toBe(10);
    // Aucun tracé visible : ce serait la réponse.
    expect(await page.evaluate(() => physMap.getFilter('phys-line'))).toEqual(['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'id'], '']]);

    for (let i = 0; i < 10; i++) {
        const [lon, lat] = await page.evaluate(() => { const it = physRound(); return it.c; });
        // Manche paire : en plein dans la réponse ; impaire : à l'autre bout du monde.
        const tir = i % 2 === 0 ? [lon, lat] : [lon + 150 > 180 ? lon - 150 : lon + 150, -lat];
        await page.evaluate(([x, y]) => physPlaceGuess(x, y), tir);
        await expect(page.locator('#tool-physical-validate')).toBeEnabled();
        await page.locator('#tool-physical-validate').click();
        await expect(page.locator('.phys-result')).toBeVisible();
        // La fiche de la bonne réponse suit le résultat.
        await expect(page.locator('#tool-physical-fiche .phys-note')).toBeVisible();
        const points = await page.evaluate(() => physGame.results[physGame.results.length - 1].points);
        if (i % 2 === 0) expect(points).toBe(100); else expect(points).toBeLessThan(30);
        await page.locator('#tool-physical-next').click();
    }
    await expect(page.locator('#tool-physical-prompt')).toContainText('Partie terminée');
    await expect(page.locator('#tool-physical-again')).toBeVisible();
    // Les récompenses : XP (un cinquième des points), premier score enregistré et synchronisable, une partie comptée.
    await expect(page.locator('#tool-physical-fiche')).toContainText('XP');
    await expect(page.locator('#tool-physical-fiche')).toContainText('Premier score enregistré');
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_physical_v1')));
    expect(state.games).toBe(1);
    expect(state.best.all.score).toBeGreaterThan(400);
    expect(await page.evaluate(() => Object.keys(exportSyncableState()))).toContain('historiaxe_physical_v1');
    expect(await page.evaluate(() => gamificationLoad().xp)).toBeGreaterThanOrEqual(80);
    await page.locator('#tool-physical-again').click();
    await expect(page.locator('#tool-physical-prompt')).toContainText('Où se trouve');
    // Revenir à « Explorer » rend la carte à la liste et efface la partie.
    await page.locator('#tool-physical-mode-explore').click();
    await expect(page.locator('#tool-physical-explore')).toBeVisible();
});

test('depuis l\'écran Géographie (Relief et eaux) : l\'écran s\'ouvre directement sur le jeu, et « Retour » ramène au thème', async ({ page }) => {
    await page.evaluate(() => { showScreen('screen-categories'); showScreen('screen-arcade'); });
    await page.locator('#screen-arcade .arcade-card[onclick^="openGeoHub"]').click();
    await page.locator('#screen-geo [data-page="relief"]').click();
    await page.locator('#screen-geo-area .geoarea-pill', { hasText: 'Situer' }).click();
    await expect(page.locator('#screen-tool-physical')).toBeVisible();
    await expect(page.locator('#tool-physical-prompt')).toContainText('Où se trouve', { timeout: 30_000 });
    await expect(page.locator('#tool-physical-explore')).toBeHidden();
    await page.locator('#screen-tool-physical .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-geo-area');
    // Ouvert depuis l'Atelier ensuite, il revient en exploration.
    await page.evaluate(() => openTool('physical', 'screen-tools'));
    await expect(page.locator('#tool-physical-explore')).toBeVisible();
});

test('explorer : un sommet se touche (point) et sa fiche donne altitude et première ascension ; forêts et plateaux sont dans la liste', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#tool-physical-map').scrollIntoViewIfNeeded();
    await page.evaluate(() => physMap.jumpTo({ center: [86.9, 28.0], zoom: 5 }));
    await page.waitForFunction(() => physMap.loaded());
    const pt = await page.evaluate(() => { const p = physMap.project([86.925, 27.988]); const r = physMap.getContainer().getBoundingClientRect(); return { x: r.left + p.x + 3, y: r.top + p.y + 2 }; });
    await page.mouse.click(pt.x, pt.y);
    await expect(page.locator('#tool-physical-fiche')).toContainText('Everest');
    await expect(page.locator('#tool-physical-fiche .phys-facts')).toContainText('8 849 m');
    await expect(page.locator('#tool-physical-fiche .phys-facts')).toContainText('Hillary');
    for (const id of ['forest-foret-amazonienne', 'plateau-plateau-tibetain', 'peak-mont-blanc', 'volcano-vesuve', 'island-corse', 'peninsula-peninsule-iberique', 'pass-col-du-tourmalet']) {
        expect(await page.locator(`#tool-physical-select option[value="${id}"]`).count()).toBe(1);
    }
});

test('maîtrise : les manches la nourrissent, la liste et la fiche la montrent, et « Réviser mes éléments faibles » reprend d\'abord les ratés', async ({ page }) => {
    await ouvrir(page);
    await page.locator('#tool-physical-mode-play').click();
    await expect(page.locator('#tool-physical-mastery')).toContainText('Ma maîtrise : 0 maîtrisés · 0 à revoir');
    await expect(page.locator('#tool-physical-weak')).toBeVisible();
    // Un fleuve raté, un autre réussi : le raté devient « à revoir ».
    const ids = await page.evaluate(() => { physGame.rounds[0] = physData.byId.get('river-nil'); physGame.rounds[1] = physData.byId.get('river-danube'); physShowRound(); return [physRound().id]; });
    await page.evaluate(() => physPlaceGuess(-60, -60));
    await page.locator('#tool-physical-validate').click();
    await expect(page.locator('#tool-physical-fiche .phys-mastery')).toContainText('À revoir');
    await page.locator('#tool-physical-next').click();
    await page.evaluate(() => { const c = physRound().c; physPlaceGuess(c[0], c[1]); });
    await page.locator('#tool-physical-validate').click();
    const items = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_physical_v1')).items);
    expect(items['river-nil'].run).toBe('0');
    expect(items['river-danube'].run).toBe('1');
    // Le choix de réviser n'est plus offert en cours de partie.
    await expect(page.locator('#tool-physical-weak')).toBeHidden();
    // Retour à l'exploration : « ↻ » devant le Nil dans la liste.
    await page.locator('#tool-physical-mode-explore').click();
    await expect(page.locator('#tool-physical-select option[value="river-nil"]')).toHaveText('↻ Nil');
    // Une révision : le Nil y est, et elle ne compte pas comme une partie.
    await page.locator('#tool-physical-mode-play').click();
    await page.locator('#tool-physical-weak').click();
    await expect(page.locator('#tool-physical-progress')).toContainText('Révision');
    expect(await page.evaluate(() => physGame.review && physGame.rounds.some(r => r.id === 'river-nil'))).toBe(true);
    for (let i = 0; i < 10; i++) {
        await page.evaluate(() => { const c = physRound().c; physPlaceGuess(c[0], c[1]); });
        await page.locator('#tool-physical-validate').click();
        await page.locator('#tool-physical-next').click();
    }
    await expect(page.locator('#tool-physical-fiche')).toContainText('Partie de révision');
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_physical_v1')));
    expect(state.games).toBe(0);
    expect(state.best).toEqual({});
    expect(await page.evaluate(() => gamificationLoad().xp)).toBeGreaterThanOrEqual(40);
});
