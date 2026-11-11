// Tanakh : le panneau « Commentateurs » et la case « Rachi » (js/app/tanakh.js). Le panneau n'existe que pour les cinq livres de
// la Torah ; Rachi coché, le commentaire s'affiche en hébreu sous les versets.

const { test, expect } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
        openTool('tanakh', 'screen-tools');
    });
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await page.locator('#tool-tanakh-comm summary').click();   // le panneau est replié au départ
});

test('la case « Rachi » affiche le commentaire sous les versets de la Torah, avec le mot commenté en gras', async ({ page }) => {
    const rachi = page.locator('#tool-tanakh-comm-rashi');
    await expect(page.locator('#tool-tanakh-comm')).toBeVisible();
    await expect(rachi).not.toBeChecked();
    await expect(page.locator('.tanakh-comm')).toHaveCount(0);
    await rachi.check();
    await expect(page.locator('.tanakh-comm').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm b').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm').first()).toHaveAttribute('lang', 'he');
    await rachi.uncheck();
    await expect(page.locator('.tanakh-comm')).toHaveCount(0);
});

test('un livre des Prophètes ou des Écrits garde le panneau, avec les seuls exégètes qui le couvrent ; le choix de Rachi revient d\'un livre à l\'autre', async ({ page }) => {
    await page.locator('#tool-tanakh-comm-rashi').check();
    await expect(page.locator('.tanakh-comm').first()).toBeVisible();
    await page.locator('#tool-tanakh-book').selectOption('isaie');
    await expect(page.locator('#tool-tanakh-comm')).toBeVisible();
    await expect(page.locator('#tool-tanakh-comm-ramban')).toBeDisabled();   // Ramban ne commente que la Torah
    await expect(page.locator('#tool-tanakh-comm-ibnezra')).toBeEnabled();
    await expect(page.locator('#tool-tanakh-comm-rashi')).toBeChecked();
    await expect(page.locator('.tanakh-comm-rashi').first()).toBeVisible();   // Rachi sur Isaïe
    await page.locator('#tool-tanakh-book').selectOption('psaumes');
    await expect(page.locator('#tool-tanakh-comm-radak')).toBeEnabled();      // Radak : Genèse et Psaumes
    await page.locator('#tool-tanakh-book').selectOption('exode');
    await expect(page.locator('#tool-tanakh-comm-radak')).toBeDisabled();
    await expect(page.locator('#tool-tanakh-comm-rashi')).toBeChecked();
    await expect(page.locator('.tanakh-comm').first()).toBeVisible();
});

test('« Sans voyelles » retire aussi les voyelles de Rachi', async ({ page }) => {
    await page.locator('#tool-tanakh-comm-rashi').check();
    await expect(page.locator('.tanakh-comm').first()).toBeVisible();
    await page.locator('#tool-tanakh-vowels button', { hasText: 'Sans voyelles' }).click();
    const texte = await page.locator('.tanakh-comm').first().textContent();
    expect(texte).not.toMatch(/[֑-ׇ]/);
});

test('Rachi en français : « Français » montre la traduction, « Hébreu et français » les deux, « Hébreu » l\'hébreu seul', async ({ page }) => {
    // Aucun livre n'est encore entièrement traduit : on active la traduction de la Genèse (chapitre 1 déjà traduit) pour ce test.
    await page.evaluate(() => {
        tanakhIndex.books.find(b => b.id === 'genesis').rashiFr = true;
        delete tanakhCommLoaded.rashi;
    });
    await page.locator('#tool-tanakh-comm-rashi').check();
    await expect(page.locator('.tanakh-comm-fr').first()).toBeVisible();
    const fr = page.locator('.tanakh-comm-fr').first();
    await expect(fr).toHaveAttribute('lang', 'fr');
    await expect(fr.locator('b').first()).toHaveText('Au commencement.');
    await expect(page.locator('.tanakh-comm:not(.tanakh-comm-fr)').first()).toBeVisible();   // « Hébreu et français » (par défaut) : les deux
    await page.locator('#tool-tanakh-show button', { hasText: /^Français$/ }).click();
    await expect(page.locator('.tanakh-comm:not(.tanakh-comm-fr)')).toHaveCount(0);
    await expect(page.locator('.tanakh-comm-fr').first()).toBeVisible();
    await page.locator('#tool-tanakh-show button', { hasText: /^Hébreu$/ }).click();
    await expect(page.locator('.tanakh-comm-fr')).toHaveCount(0);
    await expect(page.locator('.tanakh-comm').first()).toBeVisible();
    // Un chapitre pas encore traduit retombe sur l'hébreu, même en mode « Français ».
    await page.locator('#tool-tanakh-show button', { hasText: /^Français$/ }).click();
    await page.locator('#tool-tanakh-next').click();
    await expect(page.locator('.tanakh-comm').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm-fr')).toHaveCount(0);
});

test('plusieurs commentateurs cochés s\'affichent ensemble, chacun avec son étiquette hébraïque', async ({ page }) => {
    await page.locator('#tool-tanakh-comm-rashi').check();
    await expect(page.locator('.tanakh-comm-rashi').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm-tag')).toHaveCount(0);   // un seul exégète : pas d'étiquette
    await page.locator('#tool-tanakh-comm-ramban').check();
    await expect(page.locator('.tanakh-comm-ramban').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm-tag').first()).toBeVisible();
    await expect(page.locator('#tool-tanakh-comm-summary')).toContainText('Rachi, Ramban');
    await page.locator('#tool-tanakh-comm-rashi').uncheck();
    await expect(page.locator('.tanakh-comm-rashi')).toHaveCount(0);
    await expect(page.locator('.tanakh-comm-ramban').first()).toBeVisible();
});

test('la pastille d\'un verset donne le nombre d\'exégètes et déplie tous leurs commentaires, cochés ou non', async ({ page }) => {
    const badge = page.locator('.tanakh-comm-badge').first();
    await expect(badge).toHaveText('💬 11');   // Genèse 1:1 : tous sauf Rashbam et Malbim (Radak ne couvre que la Genèse et les Psaumes)
    await expect(badge).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.tanakh-comm')).toHaveCount(0);   // aucune case cochée : rien n'est affiché
    await badge.click();
    await expect(badge).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.tanakh-comm-sforno').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm-rashi').first()).toBeVisible();
    await expect(page.locator('.tanakh-comm-tag')).toHaveCount(11);
    await expect(badge).toBeFocused();
    await badge.click();
    await expect(page.locator('.tanakh-comm')).toHaveCount(0);
    // Isaïe : Rachi et Ibn Ezra seulement, donc au plus deux exégètes par pastille.
    await page.locator('#tool-tanakh-book').selectOption('isaie');
    await expect(page.locator('.tanakh-comm-badge').first()).toBeVisible();
    // On attend le nouveau rendu (la pastille de la Genèse, « 💬 11 », est encore là juste après le changement de livre).
    await expect(page.locator('.tanakh-comm-badge').first()).toHaveText(/^💬 [12]$/);
});

test('Chné Mikra : chaque verset deux fois puis son Targoum en araméen, seulement pour la Torah', async ({ page }) => {
    const chne = page.locator('#tool-tanakh-chne');
    await expect(page.locator('#tool-tanakh-chne-label')).toBeVisible();
    await expect(page.locator('.tanakh-targum')).toHaveCount(0);
    await chne.check();
    await expect(page.locator('.tanakh-targum').first()).toBeVisible();
    await expect(page.locator('.tanakh-targum').first()).toHaveAttribute('lang', 'arc');
    // Genèse 1:1. Le texte d'Onkelos place le daguech avant le chva (בּ + ְ) : la chaîne attendue suit le même ordre.
    await expect(page.locator('.tanakh-targum').first()).toContainText('\u05d1\u05bc\u05b0\u05e7\u05b7\u05d3\u05b0\u05de\u05b4\u05d9\u05df');
    const n = await page.locator('.tanakh-block').count();
    await expect(page.locator('.tanakh-targum')).toHaveCount(n);
    await expect(page.locator('.tanakh-verse-repeat')).toHaveCount(n);
    await expect(page.locator('.tanakh-verse-repeat').first()).toHaveAttribute('aria-hidden', 'true');
    // Même en mode « Français », l'hébreu reste (le mode en a besoin) ; « Sans voyelles » retire aussi celles de l'araméen.
    await page.locator('#tool-tanakh-show button', { hasText: /^Français$/ }).click();
    await expect(page.locator('.tanakh-verse-repeat').first()).toBeVisible();
    await page.locator('#tool-tanakh-vowels button', { hasText: 'Sans voyelles' }).click();
    expect(await page.locator('.tanakh-targum').first().textContent()).not.toMatch(/[֑-ׇ]/);
    await chne.uncheck();
    await expect(page.locator('.tanakh-targum')).toHaveCount(0);
    await chne.check();
    await page.locator('#tool-tanakh-book').selectOption('isaie');
    await expect(page.locator('#tool-tanakh-chne-label')).toBeHidden();
    await expect(page.locator('.tanakh-targum')).toHaveCount(0);
});

test('choix par paracha : la paracha s\'affiche d\'un trait sur plusieurs chapitres, avec un titre par chapitre', async ({ page }) => {
    const modes = page.locator('#tool-tanakh-mode button');
    await expect(modes).toHaveText(['Par chapitre', 'Par paracha']);
    await modes.nth(1).click();
    await expect(page.locator('#tool-tanakh-chapter option:checked')).toHaveText(/Béréchit/);
    await expect(page.locator('.tanakh-block')).toHaveCount(146);   // Genèse 1:1 à 6:8
    await expect(page.locator('.tanakh-chapter-title')).toHaveText(['Chapitre 1', 'Chapitre 2', 'Chapitre 3', 'Chapitre 4', 'Chapitre 5', 'Chapitre 6']);
    await page.locator('#tool-tanakh-next').click();
    await expect(page.locator('#tool-tanakh-chapter option:checked')).toHaveText(/Noa'h/);
    await expect(page.locator('.tanakh-block')).toHaveCount(153);   // Genèse 6:9 à 11:32
    await expect(page.locator('.tanakh-chapter-title').first()).toHaveText('Chapitre 6');
    // Revenir au chapitre : on garde la place (Noa'h commence au chapitre 6).
    await modes.nth(0).click();
    await expect(page.locator('#tool-tanakh-chapter option:checked')).toHaveText('Chapitre 6');
    await expect(page.locator('.tanakh-chapter-title')).toHaveCount(0);
    // Les Prophètes n'ont pas ce choix.
    await modes.nth(1).click();
    await page.locator('#tool-tanakh-book').selectOption('isaie');
    await expect(page.locator('#tool-tanakh-mode')).toBeHidden();
    await expect(page.locator('#tool-tanakh-chapter option').first()).toHaveText('Chapitre 1');
});

test('découpage par aliyah : une aliyah n\'affiche que ses versets, précédent et suivant parcourent les aliyot', async ({ page }) => {
    await expect(page.locator('#tool-tanakh-aliyah')).toBeHidden();   // pas en mode chapitre
    await page.locator('#tool-tanakh-mode button').nth(1).click();
    const chips = page.locator('#tool-tanakh-aliyah button');
    await expect(chips).toHaveText(['Toute la paracha', '1', '2', '3', '4', '5', '6', '7', 'Maftir']);
    await expect(page.locator('.tanakh-aliyah-title')).toHaveCount(8);   // un repère par aliyah, et le maftir
    await chips.nth(1).click();
    await expect(page.locator('.tanakh-block')).toHaveCount(34);   // Genèse 1:1 à 2:3
    await chips.nth(8).click();
    await expect(page.locator('.tanakh-block')).toHaveCount(4);    // maftir : Genèse 6:5-8
    await page.locator('#tool-tanakh-prev').click();
    await expect(chips.nth(7)).toHaveAttribute('aria-pressed', 'true');   // la septième
    await chips.nth(0).click();
    await expect(page.locator('.tanakh-block')).toHaveCount(146);
    // Une paracha sans maftir à part (Vézot Ha-Bérakha) n'a que sept aliyot.
    await page.locator('#tool-tanakh-book').selectOption('deuteronome');
    // La liste des parachiot du Deutéronome doit être chargée avant le choix (sinon « 10 » désigne Vayigach, dans la Genèse).
    await expect(page.locator('#tool-tanakh-chapter option[value="10"]')).toContainText('Vézot');
    await page.locator('#tool-tanakh-chapter').selectOption('10');
    await expect(chips).toHaveCount(8);
});

test('rangée du bas : précédent / suivant changent de chapitre et remontent au choix du chapitre', async ({ page }) => {
    const bottom = page.locator('#tool-tanakh-nav-bottom');
    await expect(page.locator('#tool-tanakh-nav-label')).toHaveText('↑ Chapitre 1');
    await expect(page.locator('#tool-tanakh-prev2')).toBeDisabled();
    await bottom.scrollIntoViewIfNeeded();
    await page.locator('#tool-tanakh-next2').click();
    await expect(page.locator('#tool-tanakh-chapter option:checked')).toHaveText('Chapitre 2');
    await expect(page.locator('#tool-tanakh-nav-label')).toHaveText('↑ Chapitre 2');
    // Le défilement revient en haut : la rangée du haut est de nouveau visible à l'écran.
    await expect(page.locator('#tool-tanakh-next')).toBeInViewport();
    await expect(page.locator('#tool-tanakh-prev2')).toBeEnabled();
    // Le nom au milieu remonte aussi, sans changer de chapitre.
    await bottom.scrollIntoViewIfNeeded();
    await page.locator('#tool-tanakh-nav-label').click();
    await expect(page.locator('#tool-tanakh-next')).toBeInViewport();
    await expect(page.locator('#tool-tanakh-chapter option:checked')).toHaveText('Chapitre 2');
});
