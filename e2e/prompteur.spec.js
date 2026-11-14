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
    const bar = page.locator('#autoscroll-bar-tanakh');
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
    await page.evaluate(() => { const s = document.getElementById('screen-tool-tanakh'); s.scrollTop = s.scrollHeight; });   // le bandeau ajoute une marge en bas : on repart du vrai bas
    const bar = page.locator('#autoscroll-bar-tanakh');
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
    // le début du nouveau chapitre reste immobile quelques secondes, avec un minuteur, avant que le défilement reprenne
    await expect(bar.locator('.autoscroll-status')).toContainText('Chapitre');
    await expect(bar.locator('.autoscroll-count')).toContainText(/reprise dans [1-4] s/);
    const still = await scrollTop(page, 'screen-tool-tanakh');
    await page.waitForTimeout(1500);
    expect(await scrollTop(page, 'screen-tool-tanakh')).toBe(still);
    await expect.poll(() => scrollTop(page, 'screen-tool-tanakh'), { timeout: 10000 }).toBeGreaterThan(still);
    await expect(bar.locator('.autoscroll-count')).toHaveText('');
    const y = await scrollTop(page, 'screen-tool-tanakh');
    expect(y).toBeGreaterThan(0);
    // le premier verset est visible, pas collé au bord haut ; et le bouton « Défilement automatique » n'apparaît pas coupé en haut de l'écran : il est tout entier
    // au-dessus (ici sans encoche, la zone de sécurité est nulle ; sur iPhone, la zone de l'îlot dynamique s'y ajoute des deux côtés)
    const geometry = await page.evaluate(() => ({
        first: document.querySelector('#tool-tanakh-text .tanakh-block').getBoundingClientRect().top,
        launcherBottom: document.getElementById('tool-tanakh-auto').getBoundingClientRect().bottom
    }));
    expect(geometry.first).toBeGreaterThanOrEqual(-10);
    expect(geometry.first).toBeLessThan(100);
    expect(geometry.launcherBottom).toBeLessThanOrEqual(0);   // jamais un bouton coupé en haut : soit tout entier visible, soit tout entier caché
    // la flèche de retour ne recouvre pas le texte tant que le bandeau est ouvert, et revient à sa fermeture
    await expect(page.locator('#screen-tool-tanakh > .back-btn')).toBeHidden();
    await bar.getByRole('button', { name: 'Fermer le défilement automatique' }).click();
    await expect(page.locator('#screen-tool-tanakh > .back-btn')).toBeVisible();
});

test('Tanakh : au dernier chapitre du livre, « Fin du texte »', async ({ page }) => {
    await openTanakh(page);
    await page.evaluate(() => { const sel = document.getElementById('tool-tanakh-chapter'); sel.value = String(sel.options.length - 1); tanakhSelectChapter(sel.value); });
    await page.evaluate(() => { const s = document.getElementById('screen-tool-tanakh'); s.scrollTop = s.scrollHeight; });
    await page.evaluate(() => autoScrollToggle('tanakh'));
    await page.evaluate(() => { const s = document.getElementById('screen-tool-tanakh'); s.scrollTop = s.scrollHeight; });   // idem : le bandeau ajoute une marge en bas
    const bar = page.locator('#autoscroll-bar-tanakh');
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
    const bar = page.locator('#autoscroll-bar-recit');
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
    const bar = page.locator('#autoscroll-bar-tanakh');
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

test('le bandeau est collé au bord bas de l\'écran, opaque, et le texte peut remonter au-dessus', async ({ page }) => {
    await openTanakh(page);
    await page.evaluate(() => autoScrollToggle('tanakh'));
    const bar = page.locator('#autoscroll-bar-tanakh');
    await expect(bar).toBeVisible();
    const box = await bar.evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, vh: innerHeight, vw: innerWidth, bg: getComputedStyle(el).backgroundColor }; });
    expect(Math.abs(box.bottom - box.vh)).toBeLessThanOrEqual(1);   // contre le bord bas
    expect(box.left).toBe(0);
    expect(box.right).toBe(box.vw);                                  // pleine largeur
    expect(box.bg).not.toMatch(/rgba\(.*, 0\)|transparent/);          // opaque : aucun texte ne se voit dessous
    expect(box.vh - box.top).toBeLessThan(150);                      // et pas plus haut que nécessaire
    await expect(page.locator('#screen-tool-tanakh')).toHaveClass(/has-autoscroll/);
    // le dernier élément de l'écran peut défiler au-dessus du bandeau
    await bar.getByRole('button', { name: 'Mettre en pause' }).click();
    await page.evaluate(() => { const s = document.getElementById('screen-tool-tanakh'); s.scrollTop = s.scrollHeight; });
    const gap = await page.evaluate(() => document.getElementById('tool-tanakh-source').getBoundingClientRect().bottom);
    const top = await bar.evaluate(el => el.getBoundingClientRect().top);
    expect(gap).toBeLessThanOrEqual(top);
    // quitter l'écran ferme le bandeau, qui n'est plus dans l'écran
    await page.evaluate(() => showScreen('screen-tools'));
    await expect(bar).toBeHidden();
    await expect(page.locator('#screen-tool-tanakh')).not.toHaveClass(/has-autoscroll/);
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

test('Tanakh : pas de réglage de durée (la pastille reste un simple rang de vitesse)', async ({ page }) => {
    await openTanakh(page);
    await page.evaluate(() => autoScrollToggle('tanakh'));
    const bar = page.locator('#autoscroll-bar-tanakh');
    await expect(bar.locator('.autoscroll-level')).toHaveText('3/7');
    await expect(bar.locator('.autoscroll-mode')).toHaveCount(0);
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
