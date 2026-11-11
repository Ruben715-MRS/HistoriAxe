// Les barres fixes ou collantes suivent le fond d'écran choisi (au lieu du gris d'origine).
// Vérifié sur la couleur calculée, en clair et en sombre, avec des captures pour relecture.

const path = require('node:path');
const { test, expect, openThemeCard } = require('./fixtures');

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

const SHOTS = process.env.FOND_SHOTS || path.join(__dirname, '..', 'test-results', 'fond-barres');

async function appliquer(page, apparence) {
    await page.evaluate(a => {
        Object.assign(appSettings, { appearance: a, wallpaper: 'sand', wallpaperMotif: 'none' });
        settingsSave(appSettings);
        applyAppearance();
        applyWallpaper();
    }, apparence);
    await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))));
}

// Couleur calculée d'un élément (ou de son pseudo-élément), et couleur de référence --wp-bar.
async function couleurs(page, selecteur, pseudo = null) {
    return page.evaluate(([sel, ps]) => {
        const el = document.querySelector(sel);
        const cible = getComputedStyle(el, ps);
        const probe = document.createElement('div');
        probe.style.background = getComputedStyle(document.documentElement).getPropertyValue('--wp-bar');
        document.body.appendChild(probe);
        const attendu = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return { reel: cible.backgroundColor, attendu };
    }, [selecteur, pseudo]);
}

for (const apparence of ['light', 'dark']) {
    test(`barres du fond « Sable » en thème ${apparence === 'light' ? 'clair' : 'sombre'}`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.goto('/index.html');
        await page.waitForFunction(() => window.bdd && window.bdd.length > 0, null, { timeout: 45_000 });
        await page.locator('#screen-categories').waitFor({ state: 'visible', timeout: 15_000 });
        await appliquer(page, apparence);

        const tete = await couleurs(page, '.categories-topbar');
        expect(tete.reel, 'barre du haut des catégories').toBe(tete.attendu);
        const bandeEtat = await couleurs(page, 'body', '::before');
        expect(bandeEtat.reel, 'bande d\'état').toBe(bandeEtat.attendu);
        await page.screenshot({ path: path.join(SHOTS, `categories-${apparence}.png`) });

        await openThemeCard(page, 'thm_aut');
        if (await page.locator('#screen-axes').isVisible()) {
            await page.screenshot({ path: path.join(SHOTS, `axes-${apparence}.png`) });
            const bas = await couleurs(page, '.axes-action-bar');
            expect(bas.reel, 'barre d\'action des axes').toBe(bas.attendu);
        }
    });
}
