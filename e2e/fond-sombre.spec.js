// Le mode sombre sur les écrans de jeu, avec un fond d'écran choisi (étape 4).
// Captures d'écran pour relecture (dossier SCREENSHOTS), et une mesure :
// aucun texte ne doit tomber sous 4,5:1 sur les écrans de jeu, avec chaque
// fond et motif, en thème sombre.

const path = require('node:path');
const { test, expect, openThemeModes } = require('./fixtures');

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

const SCREENSHOTS = process.env.FOND_SHOTS || path.join(__dirname, '..', 'test-results', 'fond-sombre');
const AXE = require.resolve('axe-core/axe.min.js');

const CAS = [
    ['aucun', { wallpaper: 'none', wallpaperMotif: 'none' }],
    ['ardoise-points', { wallpaper: 'slate', wallpaperMotif: 'dots', wallpaperIntensity: 'high' }],
];

async function appliquer(page, reglages) {
    await page.evaluate(r => {
        Object.assign(appSettings, { appearance: 'dark' }, r);
        settingsSave(appSettings);
        applyAppearance();
        applyWallpaper();
    }, reglages);
}

async function echecsAxe(page) {
    return page.evaluate(async () => {
        const res = await axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] }, resultTypes: ['violations'] });
        return res.violations.flatMap(v => v.nodes.map(n => ({ cible: n.target[n.target.length - 1], texte: (document.querySelector(n.target[n.target.length - 1])?.innerText || '').trim().slice(0, 40), resume: n.failureSummary })));
    });
}

for (const [nom, reglages] of CAS) {
    test(`frise et quiz en sombre, fond « ${nom} » : texte lisible`, async ({ page }) => {
        test.setTimeout(180_000);
        await openThemeModes(page, 'thm_aut');
        await page.addScriptTag({ path: AXE });
        await appliquer(page, reglages);

        await page.locator('#mode-card-classic').click();
        await page.waitForSelector('#screen-game:not(.hidden)');
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(SCREENSHOTS, `frise-${nom}.png`) });
        const frise = await echecsAxe(page);

        await page.evaluate(() => showScreen('screen-modes'));
        await page.locator('.quiz-card').first().click();
        await page.waitForTimeout(800);
        await page.screenshot({ path: path.join(SCREENSHOTS, `quiz-${nom}.png`) });
        const quiz = await echecsAxe(page);

        const tous = [...frise.map(e => ['frise', e]), ...quiz.map(e => ['quiz', e])];
        expect(tous.map(([ecran, e]) => `${ecran} › ${e.cible} « ${e.texte} » : ${e.resume}`)).toEqual([]);
    });
}
