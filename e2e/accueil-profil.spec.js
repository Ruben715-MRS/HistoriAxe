// Profil d'accueil (js/viewProfileCore.js) : le choix dans les réglages change l'accueil, jamais les accès.
const { test, expect } = require('./fixtures');

async function choisirProfil(page, valeur) {
    await page.locator('.settings-btn').click();
    await page.locator(`#settings-view-profile button[data-value="${valeur}"]`).click();
    await page.locator('#modal-settings .close-btn, #modal-settings [aria-label="Fermer"]').first().click();
}

test('profil « Concours » : quatre boutons dans l\'ordre, les concours en tête, pas d\'éléments de jeu sur l\'accueil', async ({ page }) => {
    await expect(page.locator('#btn-daily')).toBeVisible();
    await choisirProfil(page, 'concours');

    const rangee1 = await page.locator('#quick-actions-1 > .quick-action').evaluateAll(els => els.map(e => e.id));
    expect(rangee1).toEqual(['btn-favoris', 'btn-reviser', 'btn-tools', 'btn-resume']);
    await expect(page.locator('#quick-actions-2')).toHaveCount(0);
    await expect(page.locator('#btn-daily')).toHaveCount(0);
    await expect(page.locator('#btn-discover')).toHaveCount(0);
    await expect(page.locator('#btn-path')).toHaveCount(0);
    await expect(page.locator('.league-btn')).toBeHidden();

    const premiere = await page.locator('#cat-grid h4').first().innerText();
    expect(premiere).toBe('CAPES & Agrégation');
});

test('profil « Concours » : la Salle de jeux se trouve dans l\'Atelier, et « Retour » ramène à l\'Atelier', async ({ page }) => {
    await choisirProfil(page, 'concours');
    await page.locator('#btn-tools').click();
    await expect(page.locator('#screen-tools')).toBeVisible();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Salle de jeux' }).click();
    await expect(page.locator('#screen-arcade')).toBeVisible();
    await page.locator('#screen-arcade .back-btn').click();
    await expect(page.locator('#screen-tools')).toBeVisible();
});

test('profil « Concours » : le Chemin, les pièces et les amis restent accessibles depuis « Profil et Trophées »', async ({ page }) => {
    await choisirProfil(page, 'concours');
    await page.locator('.profile-btn').click();
    await expect(page.locator('#profile-shortcuts')).toBeVisible();
    await page.locator('#profile-shortcuts button', { hasText: 'Chemin du temps' }).click();
    await expect(page.locator('#screen-path')).toBeVisible();
});

test('profil « Culture générale » (par défaut) : l\'accueil complet est inchangé, et les accès rapides n\'apparaissent pas', async ({ page }) => {
    await expect(page.locator('#btn-daily')).toBeVisible();
    await expect(page.locator('#btn-arcade')).toBeVisible();
    await expect(page.locator('#btn-atlas')).toBeVisible();
    await page.locator('.profile-btn').click();
    await expect(page.locator('#profile-shortcuts')).toBeHidden();
});

test('profils « Culture générale » et « Scolaire » : « Jeux et exploration » n\'apparaît pas dans l\'Atelier (déjà sur l\'accueil)', async ({ page }) => {
    for (const profil of ['culture', 'scolaire']) {
        await choisirProfil(page, profil);
        await page.locator('#btn-tools').click();
        await expect(page.locator('#screen-tools .tools-group:visible .modes-group-title', { hasText: 'Jeux et exploration' })).toHaveCount(0);
        await page.locator('#screen-tools .back-btn').click();
    }
    await choisirProfil(page, 'concours');
    await page.locator('#btn-tools').click();
    await expect(page.locator('#screen-tools .tools-group:visible .modes-group-title', { hasText: 'Jeux et exploration' })).toBeVisible();
});

test('réglages : quatre profils en rectangle, « Religieux » dans le coin en bas à droite', async ({ page }) => {
    await page.locator('.settings-btn').click();
    const boutons = page.locator('#settings-view-profile button');
    await expect(boutons).toHaveText(['Tout public', 'Scolaire', 'Concours', 'Religieux']);
    const [hg, hd, bg, bd] = await boutons.evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top }; }));
    expect(hg.y).toBeCloseTo(hd.y, 0);
    expect(bg.y).toBeCloseTo(bd.y, 0);
    expect(bg.y).toBeGreaterThan(hg.y);
    expect(hd.x).toBeGreaterThan(hg.x);
    expect(bd.x).toBeGreaterThan(bg.x);
    expect(bd.x).toBeCloseTo(hd.x, 0);
});

test('profil « Religieux » : les outils de « Bible et tradition » puis l\'Atelier, rien de ludique sur l\'accueil', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    const rangee1 = await page.locator('#quick-actions-1 > .quick-action').evaluateAll(els => els.map(e => e.id));
    const rangee2 = await page.locator('#quick-actions-2 > .quick-action').evaluateAll(els => els.map(e => e.id));
    const rangee3 = await page.locator('#quick-actions-3 > .quick-action').evaluateAll(els => els.map(e => e.id));
    expect(rangee1).toEqual(['btn-textes', 'btn-tool-library', 'btn-dictionaries', 'btn-tool-gematria']);
    expect(rangee2).toEqual(['btn-tool-hebrewCalendar', 'btn-tool-biblical', 'btn-genealogy', 'btn-tool-mishkan']);
    expect(rangee3).toEqual(['btn-holiness', 'btn-tool-foodlaws', 'btn-tool-measures', 'btn-religious-games']);
    // Le bandeau « Aujourd'hui » est au-dessus des boutons ronds.
    const bandeau = await page.locator('#home-today').boundingBox();
    const grille = await page.locator('#quick-actions-1').boundingBox();
    expect(bandeau.y + bandeau.height).toBeLessThanOrEqual(grille.y);
    for (const id of ['#btn-daily', '#btn-discover', '#btn-arcade', '#btn-atlas', '#btn-path']) await expect(page.locator(id)).toHaveCount(0);
    await expect(page.locator('.league-btn')).toBeHidden();
});

test('profil « Religieux » : un outil s\'ouvre depuis l\'accueil et « Retour » ramène à l\'accueil', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    await page.locator('#btn-tool-biblical').click();
    await expect(page.locator('#screen-tool-biblical')).toBeVisible();
    await page.locator('#screen-tool-biblical .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
});

test('profil « Religieux » : « Généalogie » déplie « Tanakh » (généalogie biblique) et « Sages » (chaîne de transmission)', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    const picker = page.locator('#genealogy-picker');
    await expect(picker).toBeHidden();
    await expect(page.locator('#btn-genealogy')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#btn-genealogy').click();
    await expect(picker).toBeVisible();
    await expect(page.locator('#btn-genealogy')).toHaveAttribute('aria-expanded', 'true');
    await expect(picker.locator('button > span:last-child')).toHaveText(['Tanakh', 'Sages', 'Hassidout']);
    await expect(picker.locator('.challenge-picker-icon')).toHaveText(['תנ״ך', 'חכמים', 'חסידות']);
    // Le volet est sous la seconde rangée (où se trouve « Généalogie »), et un second appui le replie.
    const rangee = await page.locator('#quick-actions-2').boundingBox();
    const volet = await picker.boundingBox();
    expect(volet.y).toBeGreaterThan(rangee.y + rangee.height - 1);
    await page.locator('#btn-genealogy').click();
    await expect(picker).toBeHidden();
    // Tanakh : la généalogie biblique, puis « Retour » vers l'accueil.
    await page.locator('#btn-genealogy').click();
    await page.locator('#btn-genealogy-tanakh').click();
    await expect(page.locator('#screen-tool-genealogy')).toBeVisible();
    await page.locator('#screen-tool-genealogy .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
    // Sages : la chaîne de transmission, puis « Retour » vers l'accueil.
    await page.locator('#btn-genealogy').click();
    await page.locator('#btn-genealogy-sages').click();
    await expect(page.locator('#screen-tool-transmission')).toBeVisible();
    await page.locator('#screen-tool-transmission .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
});

test('profil « Religieux » : « Sainteté » (mouton) déplie « Sacrifices », « Plaies » et « Unions » ; chacun ouvre son outil, et « Retour » ramène à l\'accueil', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    const bouton = page.locator('#btn-holiness');
    await expect(bouton).toContainText('Sainteté');
    await expect(bouton.locator('.quick-action-emoji')).toHaveText('🐑');
    const picker = page.locator('#holiness-picker');
    await expect(picker).toBeHidden();
    await expect(bouton).toHaveAttribute('aria-expanded', 'false');
    await bouton.click();
    await expect(picker).toBeVisible();
    await expect(bouton).toHaveAttribute('aria-expanded', 'true');
    await expect(picker.locator('button > span:last-child')).toHaveText(['Sacrifices', 'Plaies', 'Unions']);
    await expect(picker.locator('.challenge-picker-icon')).toHaveText(['קרבנות', 'צרעת', 'עריות']);
    // Le volet est sous la troisième rangée (où se trouve « Sainteté ») ; ouvrir « Généalogie » referme « Sainteté » (un seul volet à la fois).
    const rangee = await page.locator('#quick-actions-3').boundingBox();
    const volet = await picker.boundingBox();
    expect(volet.y).toBeGreaterThan(rangee.y + rangee.height - 1);
    await page.locator('#btn-genealogy').click();
    await expect(picker).toBeHidden();
    await expect(bouton).toHaveAttribute('aria-expanded', 'false');
    // Sacrifices : « Offrandes et sacrifices », puis « Retour » vers l'accueil.
    await bouton.click();
    await page.locator('#btn-holiness-sacrifices').click();
    await expect(page.locator('#screen-tool-korbanot')).toBeVisible();
    await page.locator('#screen-tool-korbanot .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
    // Unions : « Statuts et unions », puis « Retour » vers l'accueil.
    await bouton.click();
    await page.locator('#btn-holiness-unions').click();
    await expect(page.locator('#screen-tool-statuts')).toBeVisible();
    await page.locator('#screen-tool-statuts .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
    // Plaies : « Tsaraat », puis « Retour » vers l'accueil.
    await bouton.click();
    await page.locator('#btn-holiness-tsaraat').click();
    await expect(page.locator('#screen-tool-tsaraat')).toBeVisible();
    await page.locator('#screen-tool-tsaraat .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
});

test('profil « Religieux » : la roue des fêtes s\'ouvre sur « Judaïsme », sans toucher au choix du joueur ; les autres profils gardent le calendrier chrétien', async ({ page }) => {
    // Profil par défaut : la roue s'ouvre sur le calendrier chrétien, comme toujours.
    await page.evaluate(() => { openWheel('screen-categories'); });
    await expect(page.locator('#wheel-cal')).toContainText('chrétien');
    await page.locator('#screen-wheel .back-btn').click();

    // Profil « Religieux » : elle s'ouvre sur le calendrier juif.
    await choisirProfil(page, 'religieux');
    await page.locator('#btn-religious-games').click();
    await page.locator('#screen-arcade .arcade-card', { hasText: 'La roue des fêtes' }).click();
    await expect(page.locator('#screen-wheel')).toBeVisible();
    await expect(page.locator('#wheel-cal')).toContainText('juif');
    await expect(page.locator('#wheel-svg')).toContainText('Tichri');

    // Un calendrier choisi par le joueur est gardé à la réouverture.
    await page.locator('#wheel-kind-religieux').click();
    await page.locator('#wheel-choices .wheel-choice', { hasText: 'Islam' }).click();
    await expect(page.locator('#wheel-cal')).not.toContainText('juif');
    await page.locator('#screen-wheel .back-btn').click();
    await page.locator('#screen-arcade .arcade-card', { hasText: 'La roue des fêtes' }).click();
    await expect(page.locator('#wheel-cal')).not.toContainText('juif');
});

test('profil « Religieux » : « Réviser » ouvre la Salle de jeux réduite à « Jeux religieux », avec la roue des fêtes en tête ; « Retour » rétablit la salle', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    await expect(page.locator('#btn-religious-games')).toContainText('Réviser');
    await page.locator('#btn-religious-games').click();
    await expect(page.locator('#screen-arcade')).toBeVisible();
    // Seule la section « Jeux religieux » est visible, la roue en premier : quatre jeux.
    const sections = await page.locator('#screen-arcade .games-section:visible h3').allInnerTexts();
    expect(sections).toEqual(['Jeux religieux']);
    const jeux = await page.locator('#screen-arcade .games-section:visible .arcade-card strong').allInnerTexts();
    expect(jeux).toEqual(['La roue des fêtes', 'Mots du Tanakh', 'Mots de la Guémara', 'Maîtres et élèves']);
    await expect(page.locator('#screen-arcade .arcade-card:visible')).toHaveCount(4);
    // Une roue ouverte depuis ici revient en tête à la sortie.
    await page.locator('#screen-arcade .arcade-card', { hasText: 'La roue des fêtes' }).click();
    await expect(page.locator('#screen-wheel')).toBeVisible();
    await page.locator('#screen-wheel .back-btn').click();
    await expect(page.locator('#screen-arcade')).toBeVisible();
    // « Retour » ramène à l'accueil, et la roue reprend sa place dans « Mini-jeux ».
    await page.locator('#screen-arcade .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
    expect(await page.evaluate(() => document.querySelector('#screen-arcade .arcade-card[onclick="openWheel(\'screen-arcade\')"]').closest('.games-section').getAttribute('aria-labelledby'))).toBe('games-h-mini');
});

test('profil « Religieux » : le bandeau « Aujourd\'hui » ouvre le Siddour et les Zmanim en un appui, « Retour » ramène à l\'accueil', async ({ page }) => {
    await page.evaluate(() => localStorage.removeItem('zmanimPlace'));
    await choisirProfil(page, 'religieux');
    // Sans lieu : une invitation.
    await expect(page.locator('#btn-today-siddur')).toContainText('Siddour');
    await expect(page.locator('#home-today-zmanim-live')).toHaveText('Choisir mon lieu');
    await page.locator('#btn-today-siddur').click();
    await expect(page.locator('#screen-tool-siddur')).toBeVisible();
    await page.locator('#screen-tool-siddur .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
    await page.locator('#btn-today-zmanim').click();
    await expect(page.locator('#screen-tool-zmanim')).toBeVisible();
    // Un lieu enregistré : au retour, la prière de l'heure et le prochain horaire (ou le lieu, la nuit après 'Hatsot laïla).
    await page.evaluate(() => localStorage.setItem('zmanimPlace', JSON.stringify({ name: 'Jérusalem', lat: 31.7683, lon: 35.2137, elevation: 754, tz: 'Asia/Jerusalem' })));
    await page.evaluate(() => toolBack('zmanim'));
    await expect(page.locator('#screen-categories')).toBeVisible();
    await expect(page.locator('#home-today-siddur-live')).toHaveText(/À cette heure : (Chacharit|Minha|Arvit)/);
    await expect(page.locator('#home-today-zmanim-live')).toHaveText(/\d{1,2}[:h]\d{2}|Jérusalem/);
});

test('profil « Religieux » : « Textes » déplie trois choix sur une ligne ; Bibliothèque, Calendrier, Temple et Cacherout s\'ouvrent depuis l\'accueil', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    await page.locator('#btn-textes').click();
    const picker = page.locator('#texts-picker');
    await expect(picker.locator('button > span:last-child')).toHaveText(['Essentiel', 'Tikkoun', 'Tanakh']);
    const tops = await picker.locator('button').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    for (const [bouton, ecran] of [['library', 'library'], ['hebrewCalendar', 'hebrew-calendar'], ['mishkan', 'mishkan'], ['foodlaws', 'foodlaws']]) {
        await page.locator('#btn-tool-' + bouton).click();
        await expect(page.locator('#screen-tool-' + ecran)).toBeVisible();
        await page.locator('#screen-tool-' + ecran + ' .back-btn').first().click();
        await expect(page.locator('#screen-categories')).toBeVisible();
    }
});

test('profil « Religieux » : un seul volet ouvert à la fois, entre « Généalogie » et « Dictionnaires »', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    await page.locator('#btn-genealogy').click();
    await expect(page.locator('#genealogy-picker')).toBeVisible();
    await page.locator('#btn-dictionaries').click();
    await expect(page.locator('#dictionaries-picker')).toBeVisible();
    await expect(page.locator('#genealogy-picker')).toBeHidden();
    await expect(page.locator('#btn-genealogy')).toHaveAttribute('aria-expanded', 'false');
});

test('profil « Religieux » : « Dictionnaires » déplie « Hébreu » et « Araméen » sous la grille, et chacun s\'ouvre avec « Retour » vers l\'accueil', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    const picker = page.locator('#dictionaries-picker');
    await expect(page.locator('#btn-dictionaries')).toContainText('Dictionnaires');
    await expect(picker).toBeHidden();
    await expect(page.locator('#btn-dictionaries')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#btn-dictionaries').click();
    await expect(picker).toBeVisible();
    await expect(page.locator('#btn-dictionaries')).toHaveAttribute('aria-expanded', 'true');
    await expect(picker.locator('button > span:last-child')).toHaveText(['Hébreu', 'Araméen']);
    await expect(picker.locator('.challenge-picker-icon')).toHaveText(['עברית', 'ארמית']);
    // Le volet est sous la grille de boutons ronds (« Dictionnaires » est en première rangée), pas au-dessus.
    const grille = await page.locator('#quick-actions-1').boundingBox();
    const volet = await picker.boundingBox();
    expect(volet.y).toBeGreaterThan(grille.y + grille.height - 1);
    // Un second appui replie.
    await page.locator('#btn-dictionaries').click();
    await expect(picker).toBeHidden();
    // Hébreu, puis retour à l'accueil.
    await page.locator('#btn-dictionaries').click();
    await page.locator('#btn-dictionary-hebrew').click();
    await expect(page.locator('#screen-tool-lexicon')).toBeVisible();
    await page.locator('#screen-tool-lexicon .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
    // Araméen, puis retour à l'accueil.
    await page.locator('#btn-dictionaries').click();
    await page.locator('#btn-dictionary-aramaic').click();
    await expect(page.locator('#screen-tool-gemara')).toBeVisible();
    await page.locator('#screen-tool-gemara .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
});

test('profil « Religieux » : « Religions et croyances » en premier, CAPES masqué, puis l\'ordre voulu', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    const titres = await page.locator('#cat-grid h4').allInnerTexts();
    expect(titres.slice(0, 6)).toEqual(['Religions et croyances', 'Personnages illustres', 'Histoires nationales', 'Culture générale', 'Programmes scolaires', '🎨 Mes thèmes personnalisés']);
    expect(titres.join('|')).not.toContain('CAPES');
});

test('profil « Religieux » : « Religions et croyances » s\'ouvre sur ses sous-catégories, « Retour » ramène à l\'accueil', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    await page.locator('#cat-grid h4', { hasText: 'Religions et croyances' }).click();
    await expect(page.locator('#screen-subcategories')).toBeVisible();
    await expect(page.locator('#subcategory-screen-title')).toHaveText('Religions et croyances');
    await page.locator('#screen-subcategories .back-btn').click();
    await expect(page.locator('#screen-categories')).toBeVisible();
});

test('profil « Religieux » : l\'Atelier n\'a plus « Bible et tradition » mais garde « Jeux et exploration » en dernier', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    // L'Atelier n'est plus sur l'accueil : il reste dans « Profil et Trophées ».
    await expect(page.locator('#btn-tools')).toHaveCount(0);
    await page.locator('.profile-btn').click();
    await page.locator('#profile-shortcuts button', { hasText: 'Atelier' }).click();
    const titres = await page.locator('#screen-tools .tools-group:visible .modes-group-title').allInnerTexts();
    expect(titres.join('|')).not.toContain('BIBLE');
    expect(titres[titres.length - 1].toLowerCase()).toBe('jeux et exploration');
});

test('profil « Religieux » : Favoris, Réviser et Reprendre sont dans « Profil et Trophées »', async ({ page }) => {
    await choisirProfil(page, 'religieux');
    await page.locator('.profile-btn').click();
    await expect(page.locator('#profile-shortcuts')).toBeVisible();
    await expect(page.locator('#profile-shortcuts button:visible')).toHaveCount(10);
    await page.locator('#profile-shortcuts button', { hasText: 'Réviser' }).click();
    await expect(page.locator('#screen-revision-hub')).toBeVisible();
});

test('profil « Concours » : les accès rapides restent les six d\'avant (pas de Favoris ni de Réviser en double)', async ({ page }) => {
    await choisirProfil(page, 'concours');
    await page.locator('.profile-btn').click();
    await expect(page.locator('#profile-shortcuts button:visible')).toHaveCount(6);
});
