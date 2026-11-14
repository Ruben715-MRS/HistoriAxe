// Défilement automatique (« prompteur ») : Tanakh et récits (js/app/autoscroll.js, js/autoScrollCore.js).

const { test, expect } = require('./fixtures');

async function openTanakh(page) {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
        openTool('tanakh', 'screen-tools');
    });
    await expect(page.locator('#tool-tanakh-text .tanakh-block').first()).toBeVisible();
}

const scrollTop = (page, id) => page.evaluate((i) => document.getElementById(i).scrollTop, id);

test('Tanakh : le défilement démarre, se règle, se met en pause au toucher, et se ferme', async ({ page }) => {
    await openTanakh(page);
    const auto = page.locator('#tool-tanakh-auto');
    await auto.scrollIntoViewIfNeeded();
    await auto.click();
    const bar = page.locator('#screen-tool-tanakh .autoscroll-bar');
    await expect(bar).toBeVisible();
    await expect(auto).toHaveAttribute('aria-pressed', 'true');
    await expect(bar.locator('.autoscroll-level')).toHaveText('3/7');
    // vitesse maximale pour que le test soit court
    for (let i = 0; i < 4; i++) await bar.getByRole('button', { name: 'Défiler plus vite' }).click();
    await expect(bar.locator('.autoscroll-level')).toHaveText('7/7');
    await expect(bar.getByRole('button', { name: 'Défiler plus vite' })).toBeDisabled();
    expect(await page.evaluate(() => localStorage.getItem('autoScrollSpeed'))).toBe('6');
    const y0 = await scrollTop(page, 'screen-tool-tanakh');
    await expect.poll(() => scrollTop(page, 'screen-tool-tanakh')).toBeGreaterThan(y0 + 40);
    // pause avec le bouton, puis le texte ne bouge plus
    await bar.getByRole('button', { name: 'Mettre en pause' }).click();
    await expect(bar.getByRole('button', { name: 'Reprendre le défilement' })).toBeVisible();
    const y1 = await scrollTop(page, 'screen-tool-tanakh');
    await page.waitForTimeout(400);
    expect(await scrollTop(page, 'screen-tool-tanakh')).toBe(y1);
    // reprise, puis un toucher sur le texte remet en pause
    await bar.getByRole('button', { name: 'Reprendre le défilement' }).click();
    await expect.poll(() => scrollTop(page, 'screen-tool-tanakh')).toBeGreaterThan(y1);
    await page.locator('#tool-tanakh-text .tanakh-verse').first().dispatchEvent('pointerdown');
    await expect(bar.getByRole('button', { name: 'Reprendre le défilement' })).toBeVisible();
    await bar.getByRole('button', { name: 'Fermer le défilement automatique' }).click();
    await expect(bar).toBeHidden();
    await expect(auto).toHaveAttribute('aria-pressed', 'false');
});

test('Tanakh : au bas du chapitre, un compte à rebours puis le chapitre suivant, et la pause l\'annule', async ({ page }) => {
    await openTanakh(page);
    await page.evaluate(() => { tanakhState.show = 'he'; tanakhRender(); });
    const chapterBefore = await page.locator('#tool-tanakh-chapter').inputValue();
    await page.evaluate(() => {
        const s = document.getElementById('screen-tool-tanakh');
        s.scrollTop = s.scrollHeight;
    });
    const auto = page.locator('#tool-tanakh-auto');
    await auto.scrollIntoViewIfNeeded();
    await page.evaluate(() => { const s = document.getElementById('screen-tool-tanakh'); s.scrollTop = s.scrollHeight; });
    await page.evaluate(() => autoScrollToggle('tanakh'));
    const bar = page.locator('#screen-tool-tanakh .autoscroll-bar');
    await expect(bar.locator('.autoscroll-status')).toContainText('Passage au chapitre suivant');
    await expect(bar.locator('.autoscroll-count')).toContainText(/dans [1-5] s/);
    // la pause annule : on reste dans le chapitre
    await bar.getByRole('button', { name: 'Mettre en pause' }).click();
    await page.waitForTimeout(500);
    expect(await page.locator('#tool-tanakh-chapter').inputValue()).toBe(chapterBefore);
    // sans pause : le chapitre change après 5 s, et le texte est remis au début
    await bar.getByRole('button', { name: 'Reprendre le défilement' }).click();
    await expect(page.locator('#tool-tanakh-chapter')).not.toHaveValue(chapterBefore, { timeout: 9000 });
    await expect(bar.locator('.autoscroll-status')).not.toContainText('Passage');
    const y = await scrollTop(page, 'screen-tool-tanakh');
    const info = await page.evaluate(() => ({ top: document.getElementById('tool-tanakh-text').getBoundingClientRect().top, h: document.getElementById('screen-tool-tanakh').getBoundingClientRect().top }));
    expect(y).toBeGreaterThan(0);
    expect(Math.abs(info.top - info.h)).toBeLessThan(120);
});

test('Tanakh : au dernier chapitre du livre, « Fin du texte »', async ({ page }) => {
    await openTanakh(page);
    await page.evaluate(() => { const sel = document.getElementById('tool-tanakh-chapter'); sel.value = String(sel.options.length - 1); tanakhSelectChapter(sel.value); });
    await page.evaluate(() => { const s = document.getElementById('screen-tool-tanakh'); s.scrollTop = s.scrollHeight; });
    await page.evaluate(() => autoScrollToggle('tanakh'));
    const bar = page.locator('#screen-tool-tanakh .autoscroll-bar');
    await expect(bar.locator('.autoscroll-status')).toContainText('Fin du texte');
    await expect(bar.getByRole('button', { name: 'Reprendre le défilement' })).toBeVisible();
});

test('Récits : le bouton ▶ de la barre fait défiler le récit, et le quitter ferme la barre', async ({ page }) => {
    await page.evaluate(() => { markRecapShownThisWeek(); showScreen('screen-categories'); initCategories(); });
    const id = await page.evaluate(async () => {
        const res = await fetch('assets/recits/index.json');
        const idx = await res.json();
        const list = Array.isArray(idx) ? idx : (idx.recits || idx.items || []);
        return list[0].id;
    });
    await page.evaluate((i) => openRecit(i, 'screen-categories'), id);
    await expect(page.locator('#recit-article .recit-p').first()).toBeVisible();
    await page.locator('#recit-auto-btn').click();
    const bar = page.locator('#screen-recit .autoscroll-bar');
    await expect(bar).toBeVisible();
    await expect(page.locator('#recit-auto-btn')).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 4; i++) await bar.getByRole('button', { name: 'Défiler plus vite' }).click();
    await expect.poll(() => scrollTop(page, 'screen-recit')).toBeGreaterThan(60);
    await page.evaluate(() => recitBack());
    await expect(bar).toBeHidden();
});

test('écran gardé allumé : le plugin natif (app iOS) est sollicité au départ et rendu à la pause, à la fermeture et en arrière-plan', async ({ page }) => {
    await openTanakh(page);
    // Un faux plugin, comme celui que Capacitor expose dans l'app : Capacitor.Plugins.KeepAwake
    await page.evaluate(() => {
        window.__awake = [];
        window.Capacitor = window.Capacitor || {};
        window.Capacitor.Plugins = Object.assign(window.Capacitor.Plugins || {}, {
            KeepAwake: { keepAwake: async () => { window.__awake.push('on'); }, allowSleep: async () => { window.__awake.push('off'); } }
        });
    });
    const calls = () => page.evaluate(() => window.__awake.join(','));
    await page.evaluate(() => autoScrollToggle('tanakh'));
    await expect.poll(calls).toBe('on');
    const bar = page.locator('#screen-tool-tanakh .autoscroll-bar');
    await bar.getByRole('button', { name: 'Mettre en pause' }).click();
    await expect.poll(calls).toBe('on,off');
    await bar.getByRole('button', { name: 'Reprendre le défilement' }).click();
    await expect.poll(calls).toBe('on,off,on');
    await bar.getByRole('button', { name: 'Fermer le défilement automatique' }).click();
    await expect.poll(calls).toBe('on,off,on,off');
    // l'app passe en arrière-plan pendant la lecture : pause, donc l'écran peut se verrouiller
    await page.evaluate(() => autoScrollToggle('tanakh'));
    await expect.poll(calls).toBe('on,off,on,off,on');
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await expect.poll(calls).toBe('on,off,on,off,on,off');
    await expect(bar.getByRole('button', { name: 'Reprendre le défilement' })).toBeVisible();
});
