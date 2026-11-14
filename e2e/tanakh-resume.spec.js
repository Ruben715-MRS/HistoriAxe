// Tanakh : les résumés (case « Résumé ») : la phrase du livre et celle du chapitre ouvert, la paracha affichée (mode « Par paracha ») ; et les renvois de
// « Commandements et principes » vers le Tanakh, la Bibliothèque juive et la Chaîne de transmission (js/app/tanakh.js, js/app/commandments.js).
// Les textes des chapitres sont ceux de data/tanakh/resume-<livre>.json ; ceux des parachiot, de ui/fr.json (`tools.cmd_parachiot_*`).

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

test('par chapitre : la phrase du livre et celle du chapitre, pour tous les livres, et elles suivent le chapitre', async ({ page }) => {
    const resume = page.locator('#tool-tanakh-summary');
    await expect(resume).toBeVisible();
    await expect(resume).toContainText('Le livre :');
    await expect(resume).toContainText('Chapitre 1 :');
    await expect(resume).toContainText('six jours');
    await page.locator('#tool-tanakh-next').click();
    await expect(resume).toContainText('Chapitre 2 :');
    await expect(resume).not.toContainText('six jours');
    // Job, qui n'avait pas de résumé, en a un, comme les 23 autres livres
    await page.locator('#tool-tanakh-book').selectOption('job');
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await expect(resume).toBeVisible();
    await expect(resume).toContainText('Job, homme intègre');
});

test('livres en parties : le chapitre porte le nom de sa partie, et le livre la phrase de sa partie', async ({ page }) => {
    const resume = page.locator('#tool-tanakh-summary');
    await page.locator('#tool-tanakh-book').selectOption('samuel');
    await expect(resume).toContainText('Le premier livre de Samuel');
    await expect(resume).toContainText('I Samuel 1 :');
    await page.locator('#tool-tanakh-chapter').selectOption({ index: 31 });   // 32e chapitre : II Samuel 1
    await expect(resume).toContainText('Le second livre de Samuel');
    await expect(resume).toContainText('II Samuel 1 :');
    await page.locator('#tool-tanakh-book').selectOption('douze');
    await page.locator('#tool-tanakh-chapter').selectOption({ index: 28 });   // Jonas 1
    await expect(resume).toContainText('Jonas, envoyé à Ninive');
    await expect(resume).toContainText('Jonas 1 :');
});

test('mode « Par paracha » : le résumé de la paracha, et le résumé de chaque chapitre sous son titre', async ({ page }) => {
    const resume = page.locator('#tool-tanakh-summary');
    await page.locator('#tool-tanakh-mode button', { hasText: 'Par paracha' }).click();
    await expect(resume).toBeVisible();
    await expect(resume).toContainText('Résumé');
    await expect(resume).toContainText('La création du monde en six jours');
    // Béréchit couvre Genèse 1 à 6:8 : un titre par chapitre, avec sa phrase dessous
    const titles = page.locator('#tool-tanakh-text .tanakh-chapter-title');
    expect(await titles.count()).toBeGreaterThanOrEqual(6);
    const summaries = page.locator('#tool-tanakh-text .tanakh-chapter-summary');
    expect(await summaries.count()).toBe(await titles.count());
    await expect(summaries.first()).toContainText('six jours');
    await page.locator('#tool-tanakh-next').click();
    await expect(resume).not.toContainText('La création du monde en six jours');
    await expect(resume).toContainText('Résumé');
    expect(await page.locator('#screen-tool-tanakh').innerText()).not.toContain('tools.');
});

test('les cinq méguilot : la phrase du livre et celle du chapitre ouvert, qui change avec le chapitre', async ({ page }) => {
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
});

test('la case « Résumé » masque et affiche les résumés, et le choix est mémorisé', async ({ page }) => {
    const resume = page.locator('#tool-tanakh-summary');
    const box = page.locator('#tool-tanakh-summary-on');
    await expect(box).toBeChecked();   // cochée par défaut
    await expect(resume).toBeVisible();
    await box.uncheck();
    await expect(resume).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('tanakhSummary'))).toBe('0');
    // en mode « Par paracha », plus de résumé de paracha ni de chapitre
    await page.locator('#tool-tanakh-mode button', { hasText: 'Par paracha' }).click();
    await expect(resume).toBeHidden();
    await expect(page.locator('#tool-tanakh-text .tanakh-chapter-summary')).toHaveCount(0);
    // un autre livre garde le choix
    await page.locator('#tool-tanakh-book').selectOption('ruth');
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await expect(box).not.toBeChecked();
    await expect(resume).toBeHidden();
    await box.check();
    await expect(resume).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('tanakhSummary'))).toBe('1');
});

test('la case « Résumé » est à droite de « Chné Mikra » sur la même ligne, et prend sa place quand il n\'y en a pas', async ({ page }) => {
    const chne = page.locator('#tool-tanakh-chne-label');
    const sum = page.locator('#tool-tanakh-summary-label');
    await expect(chne).toBeVisible();   // la Genèse a son Targoum
    const a = await chne.boundingBox();
    const b = await sum.boundingBox();
    expect(Math.abs((a.y + a.height / 2) - (b.y + b.height / 2))).toBeLessThan(4);   // même ligne
    expect(b.x).toBeGreaterThan(a.x + a.width - 1);                                    // à droite
    // un livre sans Targoum : « Chné Mikra » disparaît, « Résumé » reprend la première place
    await page.locator('#tool-tanakh-book').selectOption('ruth');
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
    await expect(chne).toBeHidden();
    const c = await sum.boundingBox();
    expect(Math.abs(c.x - a.x)).toBeLessThan(4);
    // en texte continu (pas de Chné Mikra non plus), même chose pour un livre de la Torah
    await page.locator('#tool-tanakh-book').selectOption('genesis');
    await page.locator('#tool-tanakh-flow button', { hasText: 'Texte continu' }).click();
    await expect(chne).toBeHidden();
    const d = await sum.boundingBox();
    expect(Math.abs(d.x - a.x)).toBeLessThan(4);
});

test('une haftara n\'a pas de résumé : la case disparaît', async ({ page }) => {
    await page.locator('#tool-tanakh-mode button', { hasText: 'Par paracha' }).click();
    await page.locator('#tool-tanakh-cycle button[data-rite="a"]').click();   // haftara de Béréchit (Isaïe 42-43)
    await expect(page.locator('#tool-tanakh-cycle')).toContainText('Haftara de Béréchit');
    await expect(page.locator('#tool-tanakh-text .tanakh-chapter-title').first()).toBeVisible();
    await expect(page.locator('#tool-tanakh-summary')).toBeHidden();
    await expect(page.locator('#tool-tanakh-summary-label')).toBeHidden();
    await expect(page.locator('#tool-tanakh-text .tanakh-chapter-summary')).toHaveCount(0);
});

test('« Commandements et principes » : trois renvois, vers le Tanakh, la Bibliothèque juive et la Chaîne de transmission', async ({ page }) => {
    for (const [outil, ecran] of [['tanakh', 'screen-tool-tanakh'], ['library', 'screen-tool-library'], ['transmission', 'screen-tool-transmission']]) {
        await page.evaluate(() => openTool('commandments', 'screen-tools'));
        await page.locator('#tool-commandments-see-' + outil).click();
        expect(await visibleScreen(page)).toBe(ecran);
    }
});
