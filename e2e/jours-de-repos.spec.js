// Réglages « Jours de repos de ta série » : jours fixes, préréglage calendrier juif, congé borné à trois jours sur 30.
const { test, expect } = require('./fixtures');

test('réglages : jours fixes (deux au plus), préréglage calendrier, congé borné', async ({ page }) => {
    await page.goto('/');
    await page.locator('#screen-categories').waitFor({ state: 'visible', timeout: 45_000 });
    await page.evaluate(() => openSettings());
    const groupe = page.locator('#settings-group-rest');
    await groupe.scrollIntoViewIfNeeded();
    await expect(groupe).toBeVisible();

    // Jours fixes : le troisième est refusé.
    const jours = groupe.locator('.rest-weekday');
    await jours.nth(0).click();
    await jours.nth(1).click();
    await jours.nth(2).click();
    await expect(groupe.locator('.rest-weekday.active')).toHaveCount(2);
    await expect(page.locator('#settings-rest-status')).toContainText('Deux jours fixes');

    // Préréglage calendrier : il se retient.
    await groupe.locator('#settings-rest-calendar button[data-value="diaspora"]').click();
    await expect(groupe.locator('#settings-rest-calendar button.active')).toHaveText('Diaspora');
    const rule = await page.evaluate(() => streakRestCurrentRule());
    expect(rule.calendar).toBe('diaspora');
    expect(rule.weekdays).toHaveLength(2);

    // Congé : quatre jours refusés, trois acceptés, un quatrième dans la période refusé, un congé passé refusé.
    const iso = (n) => page.evaluate((k) => StreakCore.shiftDay(getStreakDayString(), k), n);
    await page.fill('#settings-rest-from', await iso(2));
    await page.fill('#settings-rest-to', await iso(5));
    await groupe.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.locator('#settings-rest-status')).toContainText('Trois jours de congé au plus');
    await page.fill('#settings-rest-to', await iso(4));
    await groupe.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.locator('#settings-rest-leaves li')).toHaveCount(1);
    await page.fill('#settings-rest-from', await iso(10));
    await page.fill('#settings-rest-to', await iso(10));
    await groupe.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.locator('#settings-rest-status')).toContainText('Trois jours de congé au plus');
    await page.fill('#settings-rest-from', await iso(-1));
    await page.fill('#settings-rest-to', await iso(-1));
    await groupe.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.locator('#settings-rest-status')).toContainText('à l\'avance');
    // Capture facultative, pour relire l'écran à l'œil : seulement si un chemin d'image est donné.
    if (process.env.REST_SHOT) await groupe.screenshot({ path: process.env.REST_SHOT });
});
