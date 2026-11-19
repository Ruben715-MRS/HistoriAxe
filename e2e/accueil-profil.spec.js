// Profil d'accueil (js/viewProfileCore.js) : le choix dans les réglages change l'accueil, jamais les accès.
const { test, expect } = require('./fixtures');

// Les réglages s'ouvrent depuis l'onglet « Moi ».
async function ouvrirReglages(page) {
    await page.locator('#tab-me').click();
    await page.locator('#me-settings').click();
}

async function choisirProfil(page, valeur) {
    await ouvrirReglages(page);
    await page.locator(`#settings-view-profile button[data-value="${valeur}"]`).click();
    await page.locator('#modal-settings .close-btn, #modal-settings [aria-label="Fermer"]').first().click();
}

test('réglages : trois profils en grille à deux colonnes, « Concours » seul sur la deuxième ligne', async ({ page }) => {
    await ouvrirReglages(page);
    const boutons = page.locator('#settings-view-profile button');
    await expect(boutons).toHaveText(['Tout public', 'Scolaire', 'Concours']);
    const [hg, hd, bg] = await boutons.evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top }; }));
    expect(hg.y).toBeCloseTo(hd.y, 0);
    expect(bg.y).toBeGreaterThan(hg.y);
    expect(hd.x).toBeGreaterThan(hg.x);
    expect(bg.x).toBeCloseTo(hg.x, 0);
});

test('profil « Concours » : « Réviser » remplace le Chemin dans la barre, les concours en tête, pas d\'éléments de jeu', async ({ page }) => {
    await expect(page.locator('#home-challenges')).toBeVisible();
    const onglets = () => page.locator('#app-tabbar .app-tab').evaluateAll(els => els.map(e => e.id));
    expect(await onglets()).toEqual(['tab-today', 'tab-explore', 'tab-path', 'tab-atelier', 'tab-me']);
    await choisirProfil(page, 'concours');
    expect(await onglets()).toEqual(['tab-today', 'tab-explore', 'tab-revision', 'tab-atelier', 'tab-me']);
    await expect(page.locator('#me-league')).toBeHidden();

    // « Aujourd'hui » : ni défis ni Chemin ; sans thème à reprendre, on propose d'en choisir un.
    await page.locator('#tab-today').click();
    await expect(page.locator('#home-challenges')).toHaveCount(0);
    await expect(page.locator('#btn-path')).toHaveCount(0);
    await expect(page.locator('#btn-reviser')).toBeVisible();
    await page.locator('#btn-start').click();

    // « Explorer » : Favoris et Récits, sans Atlas ni Découvrir ; les concours en tête des catégories.
    await expect(page.locator('#tab-explore')).toHaveAttribute('aria-current', 'page');
    expect(await page.locator('#home-chips > button').evaluateAll(els => els.map(e => e.id))).toEqual(['btn-favoris', 'btn-recits']);
    const premiere = await page.locator('#cat-grid h4').first().innerText();
    expect(premiere).toBe('CAPES & Agrégation');

    await page.locator('#tab-revision').click();
    await expect(page.locator('#screen-revision-hub')).toBeVisible();
    await expect(page.locator('#tab-revision')).toHaveAttribute('aria-current', 'page');
});

test('la Salle de jeux se trouve dans l\'Atelier, en tête, et « Retour » ramène à l\'Atelier', async ({ page }) => {
    for (const profil of ['concours', 'culture']) {
        await choisirProfil(page, profil);
        await page.locator('#tab-atelier').click();
        await expect(page.locator('#screen-tools')).toBeVisible();
        await expect(page.locator('#screen-tools .tools-group .modes-group-title').first()).toHaveText('Jeux et exploration');
        // La racine d'un onglet n'a pas de flèche de retour.
        await expect(page.locator('#screen-tools > .back-btn')).toBeHidden();
        await page.locator('#screen-tools .arcade-card', { hasText: 'Salle de jeux' }).click();
        await expect(page.locator('#screen-arcade')).toBeVisible();
        await expect(page.locator('#tab-atelier')).toHaveAttribute('aria-current', 'page');
        await page.locator('#screen-arcade .back-btn').click();
        await expect(page.locator('#screen-tools')).toBeVisible();
    }
});

test('profil « Concours » : le Chemin, les pièces et les amis restent accessibles depuis « Profil et trophées »', async ({ page }) => {
    await choisirProfil(page, 'concours');
    await page.locator('#me-profile').click();
    await expect(page.locator('#profile-shortcuts')).toBeVisible();
    await page.locator('#profile-shortcuts button', { hasText: 'Chemin du temps' }).click();
    await expect(page.locator('#screen-path')).toBeVisible();
});

test('profil « Tout public » (par défaut) : défis, Chemin et raccourcis d\'exploration sont là, et les accès rapides du profil n\'apparaissent pas', async ({ page }) => {
    await expect(page.locator('#home-challenges')).toBeVisible();
    await expect(page.locator('#btn-path')).toBeVisible();
    await page.locator('#tab-explore').click();
    expect(await page.locator('#home-chips > button').evaluateAll(els => els.map(e => e.id))).toEqual(['btn-favoris', 'btn-discover', 'btn-atlas', 'btn-recits']);
    await page.locator('#tab-me').click();
    await page.locator('#me-profile').click();
    await expect(page.locator('#profile-shortcuts')).toBeHidden();
});

test('profil « Concours » : les accès rapides restent les six d\'avant (pas de Favoris ni de Réviser en double)', async ({ page }) => {
    await choisirProfil(page, 'concours');
    await page.locator('#me-profile').click();
    await expect(page.locator('#profile-shortcuts button:visible')).toHaveCount(6);
});
