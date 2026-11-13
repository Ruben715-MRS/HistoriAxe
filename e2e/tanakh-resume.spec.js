// Tanakh : le résumé de la paracha affichée (mode « Par paracha ») et, pour les cinq méguilot, celui du livre et du chapitre ouvert ; et les renvois de
// « Commandements et principes » vers le Tanakh, la Bibliothèque juive et la Chaîne de transmission (js/app/tanakh.js, js/app/commandments.js).
// Les textes sont ceux de ui/fr.json (`tools.cmd_parachiot_*`, `tools.cmd_megilot_*`), qui n'ont plus d'écran à eux.

const { test, expect, visibleScreen } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
        openTool('tanakh', 'screen-tools');
    });
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
});

test('mode « Par paracha » : le résumé de la paracha, qui suit la paracha choisie', async ({ page }) => {
    const resume = page.locator('#tool-tanakh-summary');
    // Par chapitre, pas de résumé.
    await expect(resume).toBeHidden();
    await page.locator('#tool-tanakh-mode button', { hasText: 'Par paracha' }).click();
    await expect(resume).toBeVisible();
    await expect(resume).toContainText('Résumé');
    await expect(resume).toContainText('La création du monde en six jours');
    await page.locator('#tool-tanakh-next').click();
    await expect(resume).not.toContainText('La création du monde en six jours');
    await expect(resume).toContainText('Résumé');
    expect(await page.locator('#screen-tool-tanakh').innerText()).not.toContain('tools.');
});

test('les cinq méguilot : le résumé du livre et celui du chapitre ouvert, qui change avec le chapitre', async ({ page }) => {
    const resume = page.locator('#tool-tanakh-summary');
    await page.locator('#tool-tanakh-book').selectOption('ruth');
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await expect(resume).toBeVisible();
    await expect(resume).toContainText('Le livre :');
    await expect(resume).toContainText('Chapitre 1 :');
    const premier = await resume.innerText();
    await page.locator('#tool-tanakh-chapter').selectOption({ index: 1 });
    await expect(resume).toContainText('Chapitre 2 :');
    expect(await resume.innerText()).not.toBe(premier);
    // Un livre sans résumé (Job) : l'encadré se retire.
    await page.locator('#tool-tanakh-book').selectOption('job');
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await expect(resume).toBeHidden();
});

test('« Commandements et principes » : trois renvois, vers le Tanakh, la Bibliothèque juive et la Chaîne de transmission', async ({ page }) => {
    for (const [outil, ecran] of [['tanakh', 'screen-tool-tanakh'], ['library', 'screen-tool-library'], ['transmission', 'screen-tool-transmission']]) {
        await page.evaluate(() => openTool('commandments', 'screen-tools'));
        await page.locator('#tool-commandments-see-' + outil).click();
        expect(await visibleScreen(page)).toBe(ecran);
    }
});
