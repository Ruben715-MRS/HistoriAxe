// Leçons (js/app/lecons.js) : l'écran de la classe, le cahier, les cartes, le jeu et les retours.
const { test, expect, visibleScreen } = require('./fixtures');

async function ouvrirClasse(page, id, nom) {
    await page.waitForFunction(t => getAllThemesWithPath().some(x => x.theme.id === t), id, { timeout: 45_000 });
    await page.evaluate(id => {
        const t = getAllThemesWithPath().find(x => x.theme.id === id);
        selectedCategoryIndex = t.ci; selectedSubcategoryIndex = t.si; showScreen('screen-themes');
    }, id);
    await page.locator('#themes-container').getByText(nom).first().click();
    await expect(page.locator('#screen-classe')).toBeVisible();
}
const ouvrirLa5e = page => ouvrirClasse(page, 'thm_5e', 'Classe de 5ᵉ');

test('la carte « Classe de 5ᵉ » ouvre les trois matières, et le jeu de toute la classe y ramène', async ({ page }) => {
    await ouvrirLa5e(page);
    await expect(page.locator('.lecon-row')).toHaveCount(8);
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(6);
    await page.locator('#classe-tab-geographie').press('ArrowRight');
    await expect(page.locator('#classe-tab-emc')).toBeFocused();
    await expect(page.locator('.lecon-row')).toHaveCount(3);

    await page.locator('#classe-tab-histoire').click();
    await page.locator('.classe-play').click();
    await expect(page.locator('#screen-axes')).toBeVisible();
    await page.locator('#screen-axes .back-btn').click();
    await expect(page.locator('#screen-classe')).toBeVisible();
    await page.locator('#screen-classe .back-btn').click();
    await expect(page.locator('#screen-themes')).toBeVisible();
});

test('« Classe de Seconde » : la carte des leçons s’ajoute aux thèmes, « Année entière » ramène à la classe', async ({ page }) => {
    await page.waitForFunction(() => getAllThemesWithPath().some(x => x.theme.id === 'sec_t1'), null, { timeout: 45_000 });
    await page.evaluate(() => {
        const t = getAllThemesWithPath().find(x => x.theme.id === 'sec_t1');
        selectedCategoryIndex = t.ci; selectedSubcategoryIndex = t.si; showScreen('screen-themes');
    });
    await page.locator('.classe-launcher button').click();
    await expect(page.locator('#classe-title')).toHaveText('Classe de Seconde');
    await expect(page.locator('.lecon-row')).toHaveCount(13);
    await page.locator('.classe-play').click();
    await page.locator('#screen-axes .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-classe');
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(10);
    await page.locator('#classe-tab-emc').click();
    await expect(page.locator('.lecon-row')).toHaveCount(3);
    await page.locator('#screen-classe .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-themes');
    // La carte d'un thème ouvre toujours le jeu.
    await page.evaluate(() => openThemeAt(selectedCategoryIndex, selectedSubcategoryIndex, 1));
    expect(await visibleScreen(page)).not.toBe('screen-classe');
});

test('« Classe de Première » : le tronc commun a ses leçons dans les trois matières', async ({ page }) => {
    await page.waitForFunction(() => getAllThemesWithPath().some(x => x.theme.id === 'pre_t1'), null, { timeout: 45_000 });
    await page.evaluate(() => {
        const t = getAllThemesWithPath().find(x => x.theme.id === 'pre_t1');
        selectedCategoryIndex = t.ci; selectedSubcategoryIndex = t.si; showScreen('screen-themes');
    });
    await page.locator('.classe-launcher button').click();
    await expect(page.locator('#classe-title')).toHaveText('Classe de Première — Tronc commun');
    await expect(page.locator('.lecon-row')).toHaveCount(12);
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(12);
    await page.locator('#classe-tab-emc').click();
    await expect(page.locator('.lecon-row')).toHaveCount(4);
});

test('« Classe de Terminale » : le tronc commun a ses leçons dans les trois matières', async ({ page }) => {
    await page.waitForFunction(() => getAllThemesWithPath().some(x => x.theme.id === 'ter_t1'), null, { timeout: 45_000 });
    await page.evaluate(() => {
        const t = getAllThemesWithPath().find(x => x.theme.id === 'ter_t1');
        selectedCategoryIndex = t.ci; selectedSubcategoryIndex = t.si; showScreen('screen-themes');
    });
    await page.locator('.classe-launcher button').click();
    await expect(page.locator('#classe-title')).toHaveText('Classe de Terminale — Tronc commun');
    await expect(page.locator('.lecon-row')).toHaveCount(19);
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(11);
    await page.locator('#classe-tab-emc').click();
    await expect(page.locator('.lecon-row')).toHaveCount(4);
});

test('« HGGSP » : la spécialité a ses leçons, sans onglets de matière, et rend les onglets à la classe suivante', async ({ page }) => {
    await page.waitForFunction(() => getAllThemesWithPath().some(x => x.theme.id === 'hggsp_pre_t1'), null, { timeout: 45_000 });
    const ouvrir = async (id) => {
        await page.evaluate((themeId) => {
            const t = getAllThemesWithPath().find(x => x.theme.id === themeId);
            selectedCategoryIndex = t.ci; selectedSubcategoryIndex = t.si; showScreen('screen-themes');
        }, id);
        await page.locator('.classe-launcher button').click();
    };
    await ouvrir('hggsp_pre_t1');
    await expect(page.locator('#classe-title')).toHaveText('Classe de Première — HGGSP');
    await expect(page.locator('.classe-tabs')).toBeHidden();
    await expect(page.locator('.lecon-row')).toHaveCount(20);
    await expect(page.locator('.classe-play')).toBeVisible();
    await page.locator('.lecon-row').first().getByRole('button', { name: /^Lire/ }).click();
    await expect(page.locator('.lecon-hero-theme')).toContainText('HGGSP · 1re · ');
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await ouvrir('hggsp_ter_t1');
    await expect(page.locator('#classe-title')).toHaveText('Classe de Terminale — HGGSP');
    await expect(page.locator('.lecon-row')).toHaveCount(24);
    await ouvrir('ter_t1');
    await expect(page.locator('.classe-tabs')).toBeVisible();
    await expect(page.locator('.lecon-row')).toHaveCount(19);
});

test('cahier : définition, carte agrandie, essentiel, quiz, leçon marquée comme lue', async ({ page }) => {
    await ouvrirLa5e(page);
    await page.locator('.lecon-row', { hasText: 'Byzance' }).getByRole('button', { name: /^Lire/ }).click();
    await expect(page.locator('#lecon-cahier h1')).toHaveText('Byzance et l’Europe carolingienne');
    await page.locator('.lecon-mot', { hasText: 'basileus' }).first().click();
    await expect(page.locator('#recit-fiche-title')).toHaveText('Basileus');
    await page.locator('#recit-fiche-close').click();
    await page.locator('.lecon-zoom').first().click();
    await expect(page.locator('#recit-fiche.is-zoom')).toBeVisible();
    await page.locator('#recit-fiche-close').click();
    await page.locator('.lecon-essentiel-btn').click();
    await expect(page.locator('#lecon-cahier .lecon-box.is-anecdote').first()).toBeHidden();
    await expect(page.locator('#lecon-cahier mark').first()).toBeVisible();
    await page.locator('.lecon-essentiel-btn').click();

    const q = page.locator('.lecon-quiz').first();
    await q.getByRole('button', { name: 'Rome', exact: true }).click();
    await expect(q.locator('.lecon-quiz-result')).toContainText('Pas tout à fait');
    await expect(q.locator('.is-right')).toHaveText('Constantinople');
    await page.evaluate(() => { const s = document.getElementById('screen-lecon'); s.scrollTop = s.scrollHeight; });
    await page.waitForFunction(() => leconsStore().lues['byzance-carolingiens']);
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await expect(page.locator('.lecon-row', { hasText: 'Byzance' })).toContainText('Lue');
});

test('cartes : on les parcourt toutes, le score est enregistré et reste le meilleur', async ({ page }) => {
    await ouvrirLa5e(page);
    await page.locator('.lecon-row', { hasText: 'Byzance' }).getByRole('button', { name: /^Réviser/ }).click();
    const suivant = page.locator('#lecon-carte-next');
    await expect(suivant).toBeVisible();
    for (let i = 0; i < 60 && await suivant.isVisible(); i++) {
        const flip = page.locator('.lecon-flip');
        if (await flip.count()) { await flip.click(); await expect(flip).toHaveAttribute('aria-expanded', 'true'); }
        if (await page.locator('#lecon-carte .lecon-quiz').count()) {
            const bonne = await page.evaluate(() => leconCurrent.quiz[LeconsCore.cartes(leconCurrent)[leconCarte].index].bonne);
            await page.locator('#lecon-carte .lecon-quiz-btn').nth(bonne).click();
        }
        await suivant.click();
    }
    await expect(page.locator('.lecon-carte-score')).toHaveText('4 / 4');
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await expect(page.locator('.lecon-row', { hasText: 'Byzance' })).toContainText('Quiz : 4 sur 4');
});

test('jouer une leçon : ses seuls événements, et « Retour » ramène à la classe', async ({ page }) => {
    await ouvrirLa5e(page);
    await page.locator('.lecon-row', { hasText: 'Byzance' }).getByRole('button', { name: /^Jouer/ }).click();
    await expect(page.locator('#modes-header-title')).toHaveText('Byzance et l’Europe carolingienne');
    expect(await page.evaluate(() => revisionEvents.length)).toBe(6);
    await page.locator('#screen-modes .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-classe');
});

test('la fiche d’un événement propose sa leçon, et « Retour » ramène à l’écran de départ', async ({ page }) => {
    await page.waitForFunction(() => getAllThemesWithPath().some(x => x.theme.id === 'thm_5e'), null, { timeout: 45_000 });
    await page.evaluate(() => { showScreen('screen-categories'); openModal(recitFindEvent('5e_7').event); });
    await page.locator('#modal-lecon-row .btn').first().click();
    await expect(page.locator('#lecon-cahier h1')).toHaveText('Byzance et l’Europe carolingienne');
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await expect(page.locator('#screen-categories')).toBeVisible();
});

test('la classe de 4e a ses leçons : elles s\'ouvrent avec leurs cartes, et le retour ramène à la bonne classe', async ({ page }) => {
    await ouvrirClasse(page, 'thm_4e', 'Classe de 4ᵉ');
    await expect(page.locator('.lecon-row')).toHaveCount(10);
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(7);
    await page.locator('.lecon-row').first().getByRole('button', { name: /^Lire/ }).click();
    await expect(page.locator('#screen-lecon')).toBeVisible();
    await expect(page.locator('#screen-lecon img[src*="lecons/4e/"]').first()).toBeVisible();
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await expect(page.locator('#screen-classe')).toBeVisible();
    await expect(page.locator('#screen-classe')).toContainText('4ᵉ');
});

test('la classe de 6e a ses leçons : elles s\'ouvrent avec leurs cartes, et le retour ramène à la bonne classe', async ({ page }) => {
    await ouvrirClasse(page, 'col_6e', 'Classe de 6ᵉ');
    await expect(page.locator('.lecon-row')).toHaveCount(10);
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(8);
    await page.locator('.lecon-row').first().getByRole('button', { name: /^Lire/ }).click();
    await expect(page.locator('#screen-lecon')).toBeVisible();
    await expect(page.locator('#screen-lecon img[src*="lecons/6e/"]').first()).toBeVisible();
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await expect(page.locator('#screen-classe')).toBeVisible();
    await expect(page.locator('#screen-classe')).toContainText('6ᵉ');
});

test('la classe de 3e a ses leçons : elles s\'ouvrent avec leurs cartes, et le retour ramène à la bonne classe', async ({ page }) => {
    await ouvrirClasse(page, 'thm_3e', 'Classe de 3ᵉ');
    await expect(page.locator('.lecon-row')).toHaveCount(11);
    await page.locator('#classe-tab-geographie').click();
    await expect(page.locator('.lecon-row')).toHaveCount(7);
    await page.locator('.lecon-row').first().getByRole('button', { name: /^Lire/ }).click();
    await expect(page.locator('#screen-lecon')).toBeVisible();
    await expect(page.locator('#screen-lecon img[src*="lecons/3e/"]').first()).toBeVisible();
    await page.locator('#screen-lecon .lecon-bar-btn').first().click();
    await expect(page.locator('#screen-classe')).toBeVisible();
    await expect(page.locator('#screen-classe')).toContainText('3ᵉ');
});
