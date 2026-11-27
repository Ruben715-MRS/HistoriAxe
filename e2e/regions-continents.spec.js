// Régions du monde, les cinq continents (js/modes/admin.js, js/adminCore.js) : le menu propose les continents après les cinq pays, et « Remplir la carte » se joue sur
// chacun d'eux : la carte se charge (les contours, les pays voisins en gris, les points des micro-États), les clics sont jugés, la partie se termine. Les règles
// et les données sont testées dans tests/adminCore.test.js et tests/adminContinents.test.js ; ici, l'enchaînement des écrans, la carte WebGL et les erreurs JavaScript.

const { test, expect, visibleScreen, launchGeoGame, reglageChip } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
    });
});

async function openMenu(page) {
    await page.locator('#tab-atelier').click(); await page.locator('#screen-tools .arcade-card').first().click();
    await page.locator('.arcade-card', { hasText: 'Régions du monde' }).click();
    expect(await visibleScreen(page)).toBe('screen-admin');
}

// Un point à l'intérieur de la zone demandée : le milieu du segment entre deux sommets éloignés suffirait mal pour un contour concave, on cherche donc un point
// du plus grand polygone qui soit bien dans le contour (la grille du cadre, du centre vers l'extérieur).
async function tapInside(page, id) {
    return page.evaluate(zone => {
        const f = adFeature(zone);
        const polys = f.geometry.coordinates.slice().sort((a, b) => b[0].length - a[0].length);
        const ring = polys[0][0];
        const box = ring.reduce((u, p) => [Math.min(u[0], p[0]), Math.min(u[1], p[1]), Math.max(u[2], p[0]), Math.max(u[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
        let spot = null;
        for (let k = 1; k <= 12 && !spot; k++) {
            for (let i = 0; i < k * 6 && !spot; i++) {
                const x = box[0] + (box[2] - box[0]) * (i % 12) / 11, y = box[1] + (box[3] - box[1]) * Math.floor(i / 12) / 11;
                if (AdminCore.contains(f.geometry, x, y)) spot = [x, y];
            }
        }
        if (!spot) spot = adItem(zone).dot || adItem(zone).c;
        adFillTap(spot[0], spot[1]);
        return spot;
    }, id);
}

const countryChips = page => page.locator('#geolaunch-sheet [data-row="area"] .geoquiz-chips').nth(0).locator('.geoquiz-chip');
const continentChips = page => page.locator('#geolaunch-sheet [data-row="area"] .geoquiz-chips').nth(1).locator('.geoquiz-chip');

test('le menu range les quatre jeux ; le panneau propose cinq pays puis cinq continents, un seul niveau ; le choix reste', async ({ page }) => {
    await openMenu(page);
    await expect(page.locator('#geolaunch-admin .gl-group-title')).toHaveText(['Situer', 'Reconnaître', 'Nommer', 'Remplir la carte']);
    await launchGeoGame(page, 'admin.fill', [], { jouer: false });
    await expect(countryChips(page)).toHaveCount(5);
    await expect(continentChips(page)).toHaveText(['Europe', 'Amérique', 'Afrique', 'Asie', 'Océanie']);
    // Remplir la carte : un seul niveau (Découverte, Facile, Moyen, Difficile), pas de chrono.
    await expect(page.locator('#geolaunch-sheet [data-row="fillmode"] .geoquiz-chip')).toHaveText(['Découverte', 'Facile', 'Moyen', 'Difficile']);
    await expect(page.locator('#geolaunch-sheet [data-row="level"]')).toHaveCount(0);
    await expect(page.locator('#geolaunch-sheet [data-row="pace"]')).toHaveCount(0);
    await continentChips(page).filter({ hasText: 'Afrique' }).click();
    await expect(continentChips(page).and(page.locator('[aria-pressed="true"]'))).toHaveText('Afrique');
    await expect(countryChips(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(0);
    await expect(page.locator('#geolaunch-sheet [data-row="area"] .gl-row-hint')).toHaveText('54 zones : les États d\'Afrique.');
    await expect(page.locator('#geolaunch-sheet [data-row="fillmode"] .gl-row-hint')).toContainText('54 zones');
    expect(await page.evaluate(() => localStorage.getItem('historiaxe_admin_country'))).toBe('af');
    // Le choix d'un pays reprend la main.
    await countryChips(page).filter({ hasText: 'Italie' }).click();
    await expect(continentChips(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(0);
    // Les autres jeux ont le niveau et le rythme communs.
    await page.keyboard.press('Escape');
    await launchGeoGame(page, 'admin.shape', [], { jouer: false });
    await expect(page.locator('#geolaunch-sheet [data-row="level"] .geoquiz-chip')).toHaveText(['Facile', 'Moyen', 'Difficile']);
    await expect(page.locator('#geolaunch-sheet [data-row="fillmode"]')).toHaveCount(0);
});

// Pour chaque continent : son nom, ses États, un État quelconque (pour une mauvaise réponse) et un point en mer (les longitudes de l'Océanie sont décalées de −60°).
for (const [cc, name, count, first, sea] of [
    ['eu', 'Europe', 44, 'FRA', [-20, 45]], ['am', 'Amérique', 35, 'BRA', [-140, 0]], ['af', 'Afrique', 54, 'EGY', [-30, 0]],
    ['as', 'Asie', 47, 'JPN', [80, -35]], ['oc', 'Océanie', 14, 'AUS', [105, -35]]
]) {
    const sea_ = sea;
    test('Remplir la carte : ' + name + ', ' + count + ' États, la carte se charge et les clics sont jugés', async ({ page }) => {
        await openMenu(page);
        await launchGeoGame(page, 'admin.fill', [], { jouer: false });
        await continentChips(page).filter({ hasText: name }).click();
        await page.locator('#geolaunch-play').click();
        await page.locator('#ad-play').waitFor({ state: 'visible' });
        await page.waitForFunction(() => adFill && adFill.active && adMapReady);
        await expect(page.locator('#ad-progress')).toHaveText('Trouvées : 0 sur ' + count);
        await expect(page.locator('#ad-ask')).toHaveText('Touchez ce pays sur la carte.');
        await expect(page.locator('#ad-sub')).toContainText('Pays : ');
        await expect(page.locator('#ad-credit')).toContainText(name + ' : ' + count + ' États');
        // Toutes les zones sont dans la file, une fois.
        expect(await page.evaluate(() => [adFill.target].concat(adFill.queue).length)).toBe(count);
        // La mer : rien ne coûte. (Les coordonnées de la carte, pas de l'écran.)
        const sea = await page.evaluate(point => { adFillTap(point[0], point[1]); return adEl('feedback').textContent; }, sea_);
        expect(sea).toContain('mer');
        expect(await page.evaluate(() => adFill.mistakes)).toBe(0);
        // Une bonne réponse : la zone est trouvée, et la suivante est demandée.
        const target = await page.evaluate(() => adFill.target);
        await tapInside(page, target);
        await expect(page.locator('#ad-progress')).toHaveText('Trouvées : 1 sur ' + count);
        await expect(page.locator('#ad-feedback')).toContainText('Bravo');
        // Une mauvaise réponse coûte une erreur ; le point central de la zone demandée n'est pas celui d'une autre zone.
        const other = await page.evaluate(first => {
            const wrongId = adFill.target === first ? adIndex().items.find(i => i.id !== first && !adFill.found.has(i.id)).id : first;
            return adFill.found.has(wrongId) ? null : wrongId;
        }, first);
        if (other) {
            await tapInside(page, other);
            await expect(page.locator('#ad-score-now')).toContainText('Erreurs : 1');
        }
        // La carte dessine les pays voisins en gris.
        const layers = await page.evaluate(() => ({ context: adMap.getSource('ad-context')._data.features.length, dots: adMap.getSource('ad-dots')._data.features.length }));
        expect(layers.context).toBeGreaterThan(10);
        expect(layers.dots).toBe(await page.evaluate(() => adIndex().items.filter(i => i.dot).length));
        // L'abandon met fin à la partie : les zones restantes passent en orange.
        await page.locator('#ad-fill-actions .btn', { hasText: 'Abandonner' }).click();
        await expect(page.locator('#ad-fill-end')).toBeVisible();
        await expect(page.locator('#ad-sub')).toContainText('Abandon');
    });
}

test('Remplir la carte : le continent entier, du premier au dernier pays, donne la carte complétée', async ({ page }) => {
    await openMenu(page);
    await launchGeoGame(page, 'admin.fill', [['fillmode', 'Découverte']], { jouer: false });
    await continentChips(page).filter({ hasText: 'Océanie' }).click();
    await page.locator('#geolaunch-play').click();
    await page.waitForFunction(() => adFill && adFill.active && adMapReady);
    // Chaque État est touché en son centre (un point à l'intérieur de son contour, ou son point pour un micro-État, avec le rayon du point au zoom d'ensemble).
    for (let i = 0; i < 14; i++) {
        const target = await page.evaluate(() => adFill.target);
        await tapInside(page, target);
    }
    await expect(page.locator('#ad-ask')).toHaveText('Carte complétée !');
    await expect(page.locator('#ad-sub')).toContainText('Les 14 zones');
    expect(await page.evaluate(() => AdminCore.fillBudget('training', 14))).toBeNull();
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_admin_fill_best')));
    expect(best.oc.training.complete).toBe(true);
});

test('les trois autres jeux se jouent sur un continent : contour, capitales, carte', async ({ page }) => {
    await openMenu(page);
    // Le contour : quatre pays, un seul bon.
    await launchGeoGame(page, 'admin.shape', [], { jouer: false });
    await continentChips(page).filter({ hasText: 'Europe' }).click();
    await page.locator('#geolaunch-play').click();
    await page.locator('#ad-play').waitFor({ state: 'visible' });
    await expect(page.locator('#ad-ask')).toHaveText('Quel est ce pays ?');
    await expect(page.locator('#ad-options .quiz-option')).toHaveCount(4);
    await expect(page.locator('#ad-visual svg path.fr-context').first()).toBeAttached();
    await expect(page.locator('#ad-visual svg path.fr-hit')).toHaveCount(1);
    // Les capitales.
    await page.evaluate(() => openAdminMenu());
    await launchGeoGame(page, 'admin.capital');
    await page.locator('#ad-play').waitFor({ state: 'visible' });
    await expect(page.locator('#ad-ask')).toContainText(/capitale/);
    await expect(page.locator('#ad-options .quiz-option')).toHaveCount(4);
    // La carte : « Touchez ce pays » ; un clic en mer donne tout de même un résultat.
    await page.evaluate(() => openAdminMenu());
    await launchGeoGame(page, 'admin.locate');
    await page.waitForFunction(() => adMapReady && !adEl('map-wrap').classList.contains('hidden'));
    await expect(page.locator('#ad-ask')).toHaveText('Touchez ce pays sur la carte.');
    await page.evaluate(() => adTap(-20, 45));
    await expect(page.locator('#ad-feedback')).toContainText('hors liste');
});
