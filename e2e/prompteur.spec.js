// Défilement automatique (« prompteur ») : récits (js/app/autoscroll.js, js/autoScrollCore.js).

const { test, expect } = require('./fixtures');

const scrollTop = (page, id) => page.evaluate((i) => document.getElementById(i).scrollTop, id);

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
    const bar = page.locator('#autoscroll-bar-recit');
    await expect(bar).toBeVisible();
    await expect(page.locator('#recit-auto-btn')).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 4; i++) await bar.getByRole('button', { name: 'Défiler plus vite' }).click();
    await expect.poll(() => scrollTop(page, 'screen-recit')).toBeGreaterThan(60);
    await page.evaluate(() => recitBack());
    await expect(bar).toBeHidden();
});

async function openFirstRecit(page) {
    await page.evaluate(() => { markRecapShownThisWeek(); showScreen('screen-categories'); initCategories(); });
    const id = await page.evaluate(async () => {
        const idx = await (await fetch('assets/recits/index.json')).json();
        const list = Array.isArray(idx) ? idx : (idx.recits || idx.items || []);
        return list[0].id;
    });
    await page.evaluate((i) => openRecit(i, 'screen-categories'), id);
    await expect(page.locator('#recit-article .recit-p').first()).toBeVisible();
}

test('Récits : « finir en X minutes » règle la vitesse pour tenir la durée, se mémorise, et la pause ne consomme pas le temps', async ({ page }) => {
    await openFirstRecit(page);
    await page.locator('#recit-auto-btn').click();
    const bar = page.locator('#autoscroll-bar-recit');
    const mode = bar.locator('.autoscroll-mode');
    await expect(mode).toHaveText('Vitesse 3/7');
    // pas de pastille de mode pour le Tanakh : seulement le récit propose une durée
    // on passe en mode durée : la durée proposée est celle d'une lecture normale (multiple de 5, entre 5 et 120)
    await mode.click();
    await expect(mode).toHaveText(/^Durée \d+ min$/);
    const proposed = Number((await mode.textContent()).match(/\d+/)[0]);
    expect(proposed % 5).toBe(0);
    expect(proposed).toBeGreaterThanOrEqual(5);
    // − tant qu'on peut : 5 minutes, le plus court
    for (let i = 0; i < 30; i++) { if (await bar.getByRole('button', { name: /Finir plus tôt/ }).isDisabled()) break; await bar.getByRole('button', { name: /Finir plus tôt/ }).click(); }
    await expect(mode).toHaveText('Durée 5 min');
    await expect(bar.getByRole('button', { name: /Finir plus tôt/ })).toBeDisabled();
    expect(await page.evaluate(() => localStorage.getItem('autoScrollMinutes'))).toBe('5');
    // le texte file nettement plus vite qu'à la vitesse 3 (22 px/s : environ 33 px en 1,5 s)
    const y0 = await scrollTop(page, 'screen-recit');
    await page.waitForTimeout(1500);
    const moved = (await scrollTop(page, 'screen-recit')) - y0;
    expect(moved).toBeGreaterThan(60);
    await expect(bar.locator('.autoscroll-status')).toContainText(/fin dans \d+ min/);
    // la pause fige le texte et le temps restant ; la reprise repart
    await bar.getByRole('button', { name: 'Mettre en pause' }).click();
    const yPause = await scrollTop(page, 'screen-recit');
    await page.waitForTimeout(500);
    expect(await scrollTop(page, 'screen-recit')).toBe(yPause);
    // retour au réglage par vitesse : on retrouve le rang 3, et − règle de nouveau la vitesse
    await mode.click();
    await expect(mode).toHaveText('Vitesse 3/7');
    await bar.getByRole('button', { name: 'Défiler plus lentement' }).click();
    await expect(mode).toHaveText('Vitesse 2/7');
    // fermer puis rouvrir : repart du réglage par vitesse, et la durée choisie est proposée à nouveau
    await bar.getByRole('button', { name: 'Fermer le défilement automatique' }).click();
    await page.locator('#recit-auto-btn').click();
    await expect(mode).toHaveText('Vitesse 2/7');
    await mode.click();
    await expect(mode).toHaveText('Durée 5 min');
});

test('Récits : les boutons du bandeau tiennent sur une ligne à 360 px de large', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openFirstRecit(page);
    await page.locator('#recit-auto-btn').click();
    const bar = page.locator('#autoscroll-bar-recit');
    await expect(bar).toBeVisible();
    const rows = await bar.locator('.autoscroll-row').evaluate(row => {
        const w = row.getBoundingClientRect();
        const kids = [...row.children].map(c => c.getBoundingClientRect());
        return { left: w.left, right: w.right, tops: [...new Set(kids.map(k => Math.round(k.top + k.height / 2)))].length,   // centres : les boutons n'ont pas tous la même hauteur
         over: kids.some(k => k.left < 0 || k.right > innerWidth) };
    });
    expect(rows.tops).toBe(1);
    expect(rows.over).toBe(false);
});

test('Récits : l\'estimation de hauteur des chapitres (finir en X minutes) reste proche des hauteurs réellement mesurées', async ({ page }) => {
    await openFirstRecit(page);
    const r = await page.evaluate(async () => {
        const sleep = (ms) => new Promise(res => setTimeout(res, ms));
        const screen = document.getElementById('screen-recit');
        const chs = recitCurrent.chapitres;
        let actual = 0, estimated = 0, worst = 0;
        for (let i = 0; i < chs.length; i++) {
            recitGoChapter(i);
            await sleep(350);
            const real = screen.scrollHeight - screen.clientHeight;
            const est = RecitsCore.chapterPxEstimate(recitCurrent, i);
            actual += real; estimated += est;
            worst = Math.max(worst, Math.abs(est - real) / real);
        }
        return { actual, estimated, worst, total: Math.abs(estimated - actual) / actual };
    });
    expect(r.total).toBeLessThan(0.12);   // le récit entier à 12 % près
    expect(r.worst).toBeLessThan(0.35);   // et chaque chapitre à 35 % près
});
