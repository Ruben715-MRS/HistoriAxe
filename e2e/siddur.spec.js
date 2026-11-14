// Siddour séfarade (js/app/siddur.js) : le parcours dans l'application. Les consignes, le calendrier et les données sont testés dans
// tests/siddurCore.test.js ; ici, l'écran : l'accueil, la lecture, la variante du jour mise en valeur, les blocs repliés, les réglages.
// Le jour est fixé en remplaçant Date.now (un lieu enregistré, Marseille) : le résultat ne dépend pas du jour où le test tourne.

const { test, expect, visibleScreen } = require('./fixtures');

const MARSEILLE = { name: 'Marseille', lat: 43.275, lon: 5.395, elevation: 0, tz: 'Europe/Paris' };

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        localStorage.removeItem('siddurPrefs');
        localStorage.removeItem('siddurOffline');
    });
});

// Ouvre le siddour, « maintenant » étant l'instant donné (UTC, ISO), le lieu Marseille (ou aucun).
async function ouvrir(page, iso, lieu) {
    await page.evaluate(([instant, place]) => {
        if (instant) { const t0 = Date.parse(instant); Date.now = () => t0; }
        if (place) localStorage.setItem('zmanimPlace', JSON.stringify(place)); else localStorage.removeItem('zmanimPlace');
        showScreen('screen-categories');
        initCategories();
    }, [iso, lieu === undefined ? MARSEILLE : lieu]);
    await page.locator('#btn-tools').click();
    await page.locator('#tool-card-siddur').click();
    expect(await visibleScreen(page)).toBe('screen-tool-siddur');
    await expect(page.locator('#sd-hero')).toBeVisible();
}

// Le texte d'un élément sans voyelles : on compare des lettres, pas l'ordre des signes de vocalisation.
const sansVoyelles = (locator) => locator.evaluate((e) => e.textContent.replace(/[\u0591-\u05C7]/g, ''));

async function lire(page, section) {
    await page.locator('#sd-card-' + (section.groupe)).evaluate((d) => { d.open = true; });
    await page.locator(`[data-section="${section.id}"]`).click();
    await expect(page.locator('#sd-reader .sd-seg').first()).toBeVisible();
}

test('l\'accueil : le jour hébraïque, les consignes du jour, les trois prières, tout le livre en groupes', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await page.waitForTimeout(900);
    await expect(page.locator('#sd-hero')).toContainText('1 Kislev 5787');
    await expect(page.locator('.sd-note')).toContainText(['Machiv haRouah', 'Barekh alénou : véten bérakha', 'Roch \'Hodesh', 'Sans Tahanoun']);
    await expect(page.locator('.sd-quick-btn')).toHaveCount(3);
    await expect(page.locator('.sd-group-card')).toHaveCount(12);
    // à 11 h (heure de Paris), c'est l'heure de Chaharit
    await expect(page.locator('#sd-quick-chacharit')).toHaveClass(/is-now/);
});

test('la prière de l\'heure change avec la journée, et le jour hébraïque avec la sortie des étoiles', async ({ page }) => {
    await ouvrir(page, '2026-11-11T14:00:00Z');                 // 15 h à Marseille
    await page.waitForTimeout(900);
    await expect(page.locator('#sd-quick-minha')).toHaveClass(/is-now/);
    await expect(page.locator('#sd-hero')).toContainText('1 Kislev');
    await ouvrir(page, '2026-11-11T18:30:00Z');                 // 19 h 30 : la nuit est tombée, c'est le 2 Kislev
    await expect(page.locator('#sd-quick-arvit')).toHaveClass(/is-now/);
    await expect(page.locator('#sd-hero')).toContainText('2 Kislev 5787');
    await expect(page.locator('.sd-note')).toContainText(['Avec Tahanoun']);
});

test('Amida de Chaharit à Roch \'Hodesh : Yaalé véyavo et « Barékhénou » en valeur ; Anénou, Al hanissim, Avinou Malkénou repliés ; hiver en valeur, été estompé', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await lire(page, { groupe: 'chacharit', id: 'chacharit-amida' });
    await expect(page.locator('.sd-group.is-on')).toHaveCount(2);
    await expect(page.locator('.sd-group.is-on').first()).toContainText('Barékhénou');
    await expect(page.locator('.sd-group.is-on').nth(1)).toContainText('Roch \'Hodesh');
    await expect(page.locator('.sd-group.is-on').nth(1)).toContainText('יַעֲלֶה');
    // les ajouts qui ne s'appliquent pas : repliés, annoncés, rien n'est supprimé
    const off = page.locator('details.sd-group.is-off');
    await expect(off).toHaveCount(4);
    await expect(off.first().locator('summary')).toContainText('ne s\'applique pas aujourd\'hui');
    await expect(off.last().locator('summary')).toContainText('dix jours de pénitence');
    expect(await off.last().evaluate((d) => d.open)).toBe(false);
    await off.last().locator('summary').click();
    expect(await sansVoyelles(off.last().locator('.sd-seg').nth(1))).toContain('אבינו מלכנו');
    // Machiv haRouah (hiver) en valeur, Morid hatal (été) estompé, dans le même segment
    const dew = page.locator('.sd-seg', { hasText: 'מוֹרִיד הַטָּל' });
    await expect(dew.locator('.sd-v.is-on').filter({ hasText: 'מַשִּׁיב הָרוּחַ' })).toHaveCount(1);
    await expect(dew.locator('.sd-v.is-off').filter({ hasText: 'מוֹרִיד הַטָּל' })).toHaveCount(1);
    // « עֹשֶׂה שָׁלוֹם … בעשרת ימי תשובה אומר : הַשָּׁלוֹם » : le mot de remplacement reste dans la phrase, estompé
    const shalom = page.locator('.sd-seg', { hasText: 'עֹשֶׂה שָׁלוֹם' });
    await expect(shalom.locator('.sd-v.is-off')).toHaveCount(1);
    await expect(shalom).toContainText('בִּמְרוֹמָיו');
});

test('« Tout afficher » rend le livre tel qu\'il est imprimé : plus rien d\'estompé ni de replié', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await lire(page, { groupe: 'chacharit', id: 'chacharit-amida' });
    await expect(page.locator('details.sd-group.is-off')).toHaveCount(4);
    await page.locator('#sd-all').click();
    await expect(page.locator('#sd-all')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('details.sd-group.is-off')).toHaveCount(0);
    await expect(page.locator('.sd-v.is-off').filter({ hasNot: page.locator('.is-rubric') })).toHaveCount(0);
    const nombre = await page.locator('.sd-seg').evaluateAll((els) => els.filter((e) => e.textContent.replace(/[\u0591-\u05C7]/g, '').includes('אבינו מלכנו') && e.offsetParent !== null).length);
    expect(nombre).toBeGreaterThan(20);                           // les 32 versets d'Avinou Malkénou sont visibles
    // le choix est mémorisé
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('siddurPrefs')).all)).toBe(true);
});

test('un jour ordinaire d\'été : Morid hatal en valeur, pas de Yaalé véyavo, « véten bérakha »', async ({ page }) => {
    await ouvrir(page, '2027-06-30T10:00:00Z');                  // 25 Sivan 5787
    await lire(page, { groupe: 'chacharit', id: 'chacharit-amida' });
    await expect(page.locator('.sd-group.is-on')).toHaveCount(1);
    await expect(page.locator('.sd-group.is-on')).toContainText('Barékhénou');
    await expect(page.locator('details.sd-group.is-off')).toHaveCount(5);
    const dew = page.locator('.sd-seg', { hasText: 'מוֹרִיד הַטָּל' });
    await expect(dew.locator('.sd-v.is-on').filter({ hasText: 'מוֹרִיד הַטָּל' })).toHaveCount(1);
    await expect(dew.locator('.sd-v.is-off').filter({ hasText: 'מַשִּׁיב הָרוּחַ' })).toHaveCount(1);
});

test('un jeûne public : Anénou en valeur ; dix jours de pénitence : Avinou Malkénou en valeur', async ({ page }) => {
    await ouvrir(page, '2026-09-14T10:00:00Z');                  // 3 Tichri : jeûne de Guédalia, et dix jours de pénitence
    await lire(page, { groupe: 'chacharit', id: 'chacharit-amida' });
    await expect(page.locator('.sd-group.is-on').filter({ hasText: 'jeûne public' })).toHaveCount(1);
    await expect(page.locator('.sd-group.is-on').filter({ hasText: 'dix jours de pénitence' })).toHaveCount(1);
    const shalom = page.locator('.sd-seg', { hasText: 'עֹשֶׂה שָׁלוֹם' });
    await expect(shalom.locator('.sd-v.is-on')).toHaveCount(1);
});

test('Chabbat : l\'écran prévient que ce siddour est celui de la semaine', async ({ page }) => {
    await ouvrir(page, '2026-11-14T10:00:00Z');
    await expect(page.locator('.sd-warning')).toContainText('Chabbat');
});

test('sans lieu : l\'écran le dit et renvoie vers Zmanim', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z', null);
    await expect(page.locator('.sd-warning')).toContainText('Choisis ton lieu');
    await page.locator('.sd-link').click();
    expect(await visibleScreen(page)).toBe('screen-tool-zmanim');
});

test('Omer : la ligne du jour est mise en valeur', async ({ page }) => {
    await ouvrir(page, '2027-05-04T10:00:00Z');                  // 27 Nisan 5787 : 12e jour... (le décompte vient du calendrier)
    const jour = await page.evaluate(() => sdCtx && sdCtx.omer);
    await lire(page, { groupe: 'rituels', id: 'omer' });
    await expect(page.locator('.sd-omer-note')).toContainText('jour ' + jour);
    await expect(page.locator('.sd-omer-today')).toHaveCount(1);
    await expect(page.locator('.sd-omer-today')).toContainText('לָעֹמֶר');
});

test('réglages de lecture : taille, voyelles ; mémorisés', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await lire(page, { groupe: 'chacharit', id: 'chacharit-chema' });
    const taille = () => page.locator('.sd-content').evaluate((e) => parseFloat(getComputedStyle(e.querySelector('.sd-seg')).fontSize));
    const avant = await taille();
    await page.locator('#sd-bigger').click();
    expect(await taille()).toBeGreaterThan(avant);
    await page.locator('#sd-smaller').click();
    await page.locator('#sd-smaller').click();
    expect(await taille()).toBeLessThan(avant);
    await expect(page.locator('.sd-seg', { hasText: 'שְׁמַע' }).first()).toBeVisible();
    await page.locator('#sd-niqqud').click();
    expect(await page.locator('.sd-content').evaluate((e) => /[\u0591-\u05C7]/.test(e.textContent))).toBe(false);
    const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('siddurPrefs')));
    expect(prefs.niqqud).toBe(false);
});

test('lire tout un groupe : sections à la suite, menu pour sauter, précédent / suivant pour une section seule', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await page.locator('#sd-quick-arvit').click();
    await expect(page.locator('.sd-sec-head')).toHaveCount(4);
    await expect(page.locator('#sd-jump option')).toHaveCount(4);
    await page.locator('#sd-jump').selectOption('arvit-amida');
    await page.locator('.back-btn:visible').click();
    await expect(page.locator('#sd-hero')).toBeVisible();
    await page.locator('#sd-card-arvit').evaluate((d) => { d.open = true; });
    await page.locator('[data-section="arvit-chema"]').click();
    await page.locator('.sd-next').click();
    await expect(page.locator('#sd-reader .sd-reader-title')).toContainText('Amida');
    await page.locator('.sd-prev').click();
    await expect(page.locator('#sd-reader .sd-reader-title')).toContainText('Chéma');
});

test('« Retour » : de la lecture à l\'accueil du siddour, puis à l\'Atelier', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await page.locator('#sd-quick-minha').click();
    await expect(page.locator('#sd-reader')).toBeVisible();
    await page.locator('#screen-tool-siddur .back-btn').click();
    await expect(page.locator('#sd-hero')).toBeVisible();
    await page.locator('#screen-tool-siddur .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('le texte du livre est inséré sans HTML : aucune balise de la source ne reste visible', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await page.locator('#sd-quick-chacharit').click();
    await expect(page.locator('#sd-reader .sd-seg').first()).toBeVisible({ timeout: 20000 });
    const texte = await page.locator('.sd-content').evaluate((e) => e.textContent);
    expect(texte).not.toMatch(/<\/?(b|small|big|br)>/);
    expect(texte).not.toContain('&lt;');
});

test('traduction française facultative : le bouton FR affiche le français sous l\'hébreu, et le choix est mémorisé', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await page.locator('#sd-card-divers').evaluate((d) => { d.open = true; });
    await page.locator('[data-section="mezouza"]').click();
    await expect(page.locator('.sd-fr-seg')).toHaveCount(0);
    await page.locator('#sd-fr').click();
    await expect(page.locator('.sd-fr-seg').first()).toContainText('mézouza');
    await expect(page.locator('.sd-fr-note')).toBeVisible();
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('siddurPrefs')))).fr).toBe(true);
    await page.locator('#sd-fr').click();
    await expect(page.locator('.sd-fr-seg')).toHaveCount(0);
});

test('\'Hol haMoed : un bouton de l\'accueil ouvre le Hallel et le Moussaf', async ({ page }) => {
    // 30 septembre 2026 : 'Hol haMoed Souccot
    await ouvrir(page, '2026-09-30T09:00:00Z');
    await page.waitForTimeout(900);
    await expect(page.locator('#sd-quick-hol-hamoed')).toBeVisible();
    await page.locator('#sd-quick-hol-hamoed').click();
    await expect(page.locator('.sd-sec-head')).toHaveCount(2);
});

test('la boussole du Kotel est à droite de « Prier maintenant » ; plus de bouton de téléchargement (le siddour se garde seul)', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await expect(page.locator('.sd-quick-head #sd-kotel-link')).toContainText('Direction du Kotel');
    await expect(page.locator('#sd-offline')).toHaveCount(0);
    await expect(page.locator('#screen-tool-siddur')).not.toContainText('Télécharger');
    await page.waitForFunction(() => localStorage.getItem('siddurOffline') === '1', null, { timeout: 30000 });
});

test('police du siddour : le gras garde la police du texte ; le bouton « Aא » propose les polices du Tikkoun et mémorise le choix', async ({ page }) => {
    await ouvrir(page, '2026-11-11T10:00:00Z');
    await lire(page, { groupe: 'chacharit', id: 'chacharit-chema' });
    // le premier mot (gras du livre) et le reste d'un paragraphe : même famille de police, pas de gras synthétique ni de police de remplacement
    const police = await page.locator('.sd-seg').first().evaluate((p) => {
        const strong = p.querySelector('strong');
        return strong ? [getComputedStyle(strong).fontFamily, getComputedStyle(p).fontFamily, getComputedStyle(strong).fontWeight] : null;
    });
    if (police) { expect(police[0]).toBe(police[1]); expect(police[2]).toBe('400'); }
    await expect(page.locator('#sd-fonts')).toHaveCount(0);
    await page.locator('#sd-font').click();
    await expect(page.locator('.sd-font-option')).toHaveCount(6);
    await page.locator('.sd-font-option[data-font="frank"]').click();
    expect(await page.locator('.sd-content').evaluate((e) => e.style.getPropertyValue('--sd-font'))).toContain('HX Frank');
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('siddurPrefs')))).font).toBe('frank');
    await expect(page.locator('.sd-font-option[data-font="frank"]')).toHaveAttribute('aria-checked', 'true');
});
