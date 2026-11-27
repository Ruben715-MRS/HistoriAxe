// La Grande Frise (js/app/frise-monde.js, js/friseMondeCore.js, js/friseMondeData.js) : l'écran de l'Atelier et de l'onglet « Explorer », ses voies,
// la coupe, la fiche d'une période, « Jouer cette période » et le bouton de la fiche d'un événement.

const { test, expect, visibleScreen, openThemeModes } = require('./fixtures');

// Ouvre la frise par la carte de l'Atelier. La disposition par défaut est l'horizontale, y compris sur téléphone (le viewport des tests) ;
// `orient: 'v'` demande la verticale ; `orient: 'auto'` ne touche pas au réglage enregistré.
async function ouvrirLaFrise(page, orient = 'h') {
    await page.evaluate(() => showScreen('screen-tools'));
    await page.locator('#screen-tools .arcade-card', { hasText: 'La Grande Frise' }).click();
    await page.waitForSelector('#gf-view .gf-stage, #gf-view .gf-vstage');
    if (orient !== 'auto') {
        await page.evaluate(o => gfSetOrient(o), orient);
        await page.waitForSelector(orient === 'h' ? '#gf-view .gf-stage' : '#gf-view .gf-vstage');
    }
}

test('l\'Atelier ouvre la frise : huit voies, des périodes sur chacune, la règle à paliers', async ({ page }) => {
    await ouvrirLaFrise(page);
    expect(await visibleScreen(page)).toBe('screen-tool-grandefrise');
    // Les huit voies, plus le ruban des mondes du Chemin du Temps.
    expect(await page.locator('.gf-lane').count()).toBe(9);
    expect(await page.locator('.gf-bar').count()).toBeGreaterThan(200);
    // Une graduation par palier au moins, et un bandeau « 1 graduation = N ans » par palier.
    expect(await page.locator('.gf-scales span').count()).toBe(6);
    // Le ruban du Chemin du Temps ouvre la liste, puis la voie des empires.
    await expect(page.locator('.gf-lane-head .gf-pill').nth(0)).toContainText('Chemin du Temps');
    await expect(page.locator('.gf-lane-head .gf-pill').nth(1)).toContainText('Empires');
    // Retour à l'Atelier.
    await page.locator('#screen-tool-grandefrise .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('l\'onglet « Explorer » propose aussi la frise, et son retour y ramène', async ({ page }) => {
    await page.evaluate(() => openHomeTab('explore'));
    await page.locator('#btn-frise').click();
    await page.waitForSelector('#gf-view .gf-stage, #gf-view .gf-vstage');
    expect(await visibleScreen(page)).toBe('screen-tool-grandefrise');
    await page.locator('#screen-tool-grandefrise .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-categories');
    await expect(page.locator('#btn-frise')).toBeVisible();
});

test('horizontale : une période choisie dans « Pendant ce temps » se centre entre l\'en-tête des siècles et la fiche', async ({ page }) => {
    await ouvrirLaFrise(page, 'h');
    // La fiche de Rome, puis le clic sur l'Antiquité proposée dans « Pendant ce temps » : la rangée est plus bas que l'écran.
    await page.locator('.gf-bar', { hasText: /^Rome$/ }).first().click();
    await page.locator('#gf-sheet .gf-mc', { hasText: 'Antiquité' }).first().click();
    await expect(page.locator('#gf-view .gf-bar.is-selected')).toHaveText(/Antiquité/);
    // Le défilement est doux : on attend que la rangée soit centrée (à quelques pixels près).
    await expect.poll(() => page.evaluate(() => {
        const view = document.getElementById('gf-view');
        const bar = view.querySelector('.gf-bar.is-selected').getBoundingClientRect();
        const hdr = view.querySelector('.gf-hdr').getBoundingClientRect();
        const vue = view.getBoundingClientRect();
        const centre = (bar.top + bar.bottom) / 2, milieu = (hdr.bottom + vue.bottom) / 2;
        return Math.abs(centre - milieu);
    })).toBeLessThan(12);
    // Entièrement visible, sous l'en-tête et au-dessus de la fiche.
    const visible = await page.evaluate(() => {
        const view = document.getElementById('gf-view');
        const bar = view.querySelector('.gf-bar.is-selected').getBoundingClientRect();
        const hdr = view.querySelector('.gf-hdr').getBoundingClientRect();
        const vue = view.getBoundingClientRect();
        return bar.top >= hdr.bottom - 1 && bar.bottom <= vue.bottom + 1;
    });
    expect(visible).toBe(true);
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
    await page.locator('.gf-lane[data-aire="empires"] .gf-bar', { hasText: 'Empire ottoman' }).click();
    await expect(page.locator('#gf-sheet')).toContainText('Traverse');
    expect(await page.locator('.gf-ghost').count()).toBe(3);
});

test('« Jouer cette période » lance une révision limitée à la période, avec son titre', async ({ page }) => {
    await ouvrirLaFrise(page);
    await page.locator('.gf-lane[data-aire="empires"] .gf-bar', { hasText: 'Empire ottoman' }).click();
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
    await page.waitForSelector('#gf-view .gf-stage, #gf-view .gf-vstage');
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
    expect(await page.locator('.gf-lane').count()).toBe(8);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_grandefrise_v1')).hidden)).toEqual(['afrique']);
});

test('sur téléphone, la frise est verticale : trois colonnes, des périodes, des points et une coupe', async ({ page }) => {
    await ouvrirLaFrise(page, 'v');
    await expect(page.locator('.gf-vstage')).toBeVisible();
    expect(await page.locator('.gf-vcol').count()).toBe(3);
    expect(await page.locator('.gf-vcolhead select').count()).toBe(6);
    // Les colonnes de départ : l'Occident, le monde arabo-musulman, la Chine.
    await expect(page.locator('.gf-vcolhead').nth(1).locator('.gf-vsel-row')).toHaveValue('islam');
    await page.evaluate(() => gfScrollToYear(1300, false));
    await expect(page.locator('.gf-vcol').nth(1).locator('.gf-vbar', { hasText: 'Mamelouks' })).toBeAttached();
    // Rien ne dépasse de l'écran : pas de défilement horizontal.
    expect(await page.evaluate(() => { const v = document.getElementById('gf-view'); return v.scrollWidth <= v.clientWidth + 1; })).toBe(true);
    // Un point trace la coupe ; la fiche dit ce qui se passe ailleurs.
    const point = page.locator('.gf-vdot', { hasText: 'Constantinople' }).first();
    await expect(point).toBeAttached();
    await point.scrollIntoViewIfNeeded();
    await point.click();
    expect(await page.evaluate(() => gfCut)).toBe(1453);
    await expect(page.locator('.gf-vcut b')).toHaveText('1453');
    await expect(page.locator('#gf-sheet')).toContainText('En 1453, ailleurs');
});

test('vertical : on change l\'aire et la rangée d\'une colonne, et le choix est gardé', async ({ page }) => {
    await ouvrirLaFrise(page, 'v');
    await page.locator('.gf-vcolhead').first().locator('select').first().selectOption('afrique');
    // La rangée change avec l'aire : la première de l'Afrique est le Maghreb.
    await expect(page.locator('.gf-vcolhead').first().locator('.gf-vsel-row')).toHaveValue('maghreb');
    await page.locator('.gf-vcolhead').first().locator('.gf-vsel-row').selectOption('ouest');
    await expect(page.locator('.gf-vcol').first().locator('.gf-vbar', { hasText: 'Empire du Mali' })).toBeAttached();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_grandefrise_v1')).columns[0])).toEqual({ aire: 'afrique', row: 'ouest' });
});

test('toucher la règle verticale trace une coupe', async ({ page }) => {
    await ouvrirLaFrise(page, 'v');
    await page.evaluate(() => gfScrollToYear(1500, false));
    const boite = await page.locator('.gf-vruler').boundingBox();
    const vue = await page.locator('#gf-view').boundingBox();
    // Un point de la règle visible à l'écran, un tiers plus bas que le haut de la vue.
    await page.mouse.click(boite.x + 20, vue.y + vue.height / 3);
    expect(await page.evaluate(() => gfCut)).toBeGreaterThan(1300);
    await expect(page.locator('.gf-vcut')).toBeAttached();
});

test('la disposition se choisit dans le menu : horizontale, verticale, automatique', async ({ page }) => {
    await ouvrirLaFrise(page, 'auto');
    await page.locator('#gf-menu-btn').click();
    await page.locator('#gf-orient button', { hasText: 'Horizontale' }).click();
    await expect(page.locator('.gf-stage')).toBeVisible();
    await expect(page.locator('#gf-aires')).toBeVisible();
    await page.locator('#gf-orient button', { hasText: 'Verticale' }).click();
    await expect(page.locator('.gf-vstage')).toBeVisible();
    // En vertical, on choisit trois colonnes : les aires masquables disparaissent du menu.
    await expect(page.locator('#gf-aires')).toBeHidden();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_grandefrise_v1')).orient)).toBe('v');
});

test('la frise s\'ouvre en horizontale par défaut, même sur téléphone ; l\'ancien « automatique » est remplacé', async ({ page }) => {
    // Sans préférence enregistrée : l'horizontale, alors que « Automatique » donnerait la verticale sur ce téléphone.
    await page.evaluate(() => showScreen('screen-tools'));
    await page.locator('#screen-tools .arcade-card', { hasText: 'La Grande Frise' }).click();
    await page.waitForSelector('#gf-view .gf-stage, #gf-view .gf-vstage');
    expect(await page.evaluate(() => gfOrient)).toBe('h');
    await expect(page.locator('#gf-view .gf-stage')).toBeVisible();
    // Une préférence « auto » écrite avant ce changement de défaut n'est pas un choix : elle devient l'horizontale.
    // Le « v » d'avant, lui, est un choix : il reste.
    await page.evaluate(() => localStorage.setItem('historiaxe_grandefrise_v1', JSON.stringify({ orient: 'auto' })));
    await page.evaluate(() => { gfLoaded = false; gfLoadPrefs(); });
    expect(await page.evaluate(() => gfOrient)).toBe('h');
    await page.evaluate(() => localStorage.setItem('historiaxe_grandefrise_v1', JSON.stringify({ orient: 'v' })));
    await page.evaluate(() => { gfLoaded = false; gfLoadPrefs(); });
    expect(await page.evaluate(() => gfOrient)).toBe('v');
    // Un « auto » choisi après ce changement se garde.
    await page.evaluate(() => gfSetOrient('auto'));
    await page.evaluate(() => { gfLoaded = false; gfLoadPrefs(); });
    expect(await page.evaluate(() => gfOrient)).toBe('auto');
});

test('le ruban du Chemin du Temps : un monde par barre, ses étoiles, et l\'accès au Chemin', async ({ page }) => {
    // Le monde « Féodalités » : une étoile gagnée au premier niveau.
    await page.evaluate(() => pathProgressSave(PathCore.recordResult(pathProgress(), 'feodalites-1', 2, 100)));
    await ouvrirLaFrise(page);
    const nb = await page.evaluate(() => PathCore.WORLDS.length);
    expect(await page.locator('.gf-lane[data-aire="chemin"] .gf-bar').count()).toBe(nb);
    await page.evaluate(() => gfScrollToYear(1000, false));
    await page.locator('.gf-lane[data-aire="chemin"] .gf-bar', { hasText: 'Féodalités' }).first().click();
    await expect(page.locator('#gf-sheet')).toContainText('2 étoiles sur');
    await expect(page.locator('#gf-sheet')).toContainText('Pendant ce temps');
    await page.locator('#gf-sheet .btn', { hasText: 'Ouvrir sur le Chemin' }).click();
    expect(await visibleScreen(page)).toBe('screen-path');
});

test('« Pendant ce temps, ailleurs… » : le révélé propose de voir la date sur la Grande Frise, et « Retour » rouvre la partie', async ({ page }) => {
    await openThemeModes(page, 'thm_aut');
    await page.locator('#mode-card-simultaneity').click();
    await expect(page.locator('#screen-simultaneity')).toBeVisible();
    const annee = await page.evaluate(() => simulQuestions[simulIndex].anchor.date);
    await page.locator('#simul-options .simul-option').first().click();
    const bouton = page.locator('#simul-reveal .simul-frise-btn');
    await expect(bouton).toBeVisible();
    await bouton.click();
    await page.waitForSelector('#gf-view .gf-stage, #gf-view .gf-vstage');
    expect(await visibleScreen(page)).toBe('screen-tool-grandefrise');
    expect(await page.evaluate(() => gfCut)).toBe(Math.max(-3300, Math.min(2025, annee)));
    await page.locator('#screen-tool-grandefrise .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-simultaneity');
    // La partie n'a pas bougé : le révélé est toujours là, avec son « Suivant ».
    await expect(page.locator('#simul-reveal')).toBeVisible();
    await expect(page.locator('#simul-reveal .simul-next-btn')).toBeVisible();
});
