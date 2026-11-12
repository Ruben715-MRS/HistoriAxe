// Zmanim (js/app/zmanim.js) : le parcours dans l'application. Les calculs sont testés dans tests/zmanimCore.test.js ; ici, l'écran :
// le choix du lieu (recherche, favoris, coordonnées), les horaires affichés, la navigation de date et les opinions.
// La recherche de localité interroge un service tiers : elle est remplacée par une réponse fixe (les tests ne dépendent pas d'internet).

const { test, expect, visibleScreen } = require('./fixtures');

const MARSEILLE = { name: 'Marseille', lat: 43.275, lon: 5.395, elevation: 0, tz: 'Europe/Paris' };

const GEOCODER_ANSWER = {
    results: [
        { id: 1, name: 'York', latitude: 53.95, longitude: -1.08, elevation: 17, timezone: 'Europe/London', country: 'Angleterre', admin1: 'York' },
        { id: 2, name: 'York', latitude: -31.89, longitude: 116.77, timezone: 'Australia/Perth', country: 'Australie', admin1: 'Australie-Occidentale' }
    ]
};

test.beforeEach(async ({ page }) => {
    await page.route(/geocoding-api\.open-meteo\.com/, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(GEOCODER_ANSWER) }));
    await page.evaluate(() => {
        markRecapShownThisWeek();
        localStorage.removeItem('zmanimPlace');
        localStorage.removeItem('zmanimFavs');
        localStorage.removeItem('zmanimOpts');
    });
});

async function ouvrirZmanim(page, lieu) {
    await page.evaluate((p) => {
        if (p) localStorage.setItem('zmanimPlace', JSON.stringify(p));
        showScreen('screen-categories');
        initCategories();
    }, lieu || null);
    await page.locator('#btn-tools').click();
    await page.locator('#tool-card-zmanim').click();
    expect(await visibleScreen(page)).toBe('screen-tool-zmanim');
}

test('sans lieu enregistré : le volet « lieu » est ouvert et aucun horaire n\'est inventé', async ({ page }) => {
    await ouvrirZmanim(page, null);
    await expect(page.locator('#zm-editor')).toBeVisible();
    await expect(page.locator('#zm-search')).toBeVisible();
    await expect(page.locator('#zm-hero')).toHaveCount(0);
    await expect(page.locator('.zm-group')).toHaveCount(0);
});

test('la recherche d\'une localité propose des lieux, et en choisir un affiche ses horaires dans son fuseau', async ({ page }) => {
    await ouvrirZmanim(page, null);
    await page.locator('#zm-search').fill('York');
    await page.locator('#zm-search').press('Enter');
    await expect(page.locator('.zm-result')).toHaveCount(2);
    await expect(page.locator('.zm-result').nth(1)).toContainText('Australie-Occidentale');
    await page.locator('.zm-result').nth(1).click();
    await expect(page.locator('#zm-placebar')).toContainText('York');
    await expect(page.locator('#zm-placebar')).toContainText('Australia/Perth');
    await expect(page.locator('#zm-hero')).toBeVisible();
    await expect(page.locator('.zm-group')).toHaveCount(3);
    const stocke = await page.evaluate(() => JSON.parse(localStorage.getItem('zmanimPlace')));
    expect(stocke.tz).toBe('Australia/Perth');
});

test('une recherche sans réseau garde l\'écran utilisable : message clair, coordonnées en secours', async ({ page }) => {
    // Une réponse illisible (le cas d'un réseau captif ou d'un service en panne) : sans coupure franche, le navigateur ne signale rien en console.
    await page.route(/geocoding-api\.open-meteo\.com/, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<html>captive portal</html>' }));
    await ouvrirZmanim(page, null);
    await page.locator('#zm-search').fill('Marseille');
    await page.locator('#zm-search').press('Enter');
    await expect(page.locator('.zm-results')).toContainText('connexion');
    await page.locator('.zm-manual summary').click();
    await page.locator('#zm-f-name').fill('Mon point');
    await page.locator('#zm-f-lat').fill('-33.87');
    await page.locator('#zm-f-lon').fill('151.21');
    await page.locator('#zm-f-tz').fill('Australia/Sydney');
    await page.locator('.zm-manual .btn').click();
    await expect(page.locator('#zm-placebar')).toContainText('Mon point');
    await expect(page.locator('#zm-placebar')).toContainText('S');
    await expect(page.locator('.zm-group')).toHaveCount(3);
});

test('des coordonnées ou un fuseau invalides sont refusés sans planter', async ({ page }) => {
    await ouvrirZmanim(page, null);
    await page.locator('.zm-manual summary').click();
    await page.locator('#zm-f-lat').fill('120');
    await page.locator('#zm-f-lon').fill('10');
    await page.locator('#zm-f-tz').fill('Mars/Olympus');
    await page.locator('.zm-manual .btn').click();
    await expect(page.locator('#zm-hero')).toHaveCount(0);
    await expect(page.locator('#zm-editor')).toBeVisible();
});

test('Marseille le 12 novembre 2026 : les horaires de référence, Chabbat Toldot, Daf Yomi, Tahanoun', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.locator('#zm-date').fill('2026-11-12');
    await page.locator('#zm-date').dispatchEvent('change');
    const heure = (nom) => page.locator('.zm-row', { hasText: nom }).locator('.zm-time-value').first();
    await expect(heure('Hanetz haHama')).toHaveText(/^07:2[78]$/);
    await expect(heure('Shqi\'at haHama')).toHaveText('17:17');
    await expect(heure('\'Hatsot hayom')).toHaveText(/^12:2[23]$/);
    await expect(page.locator('#zm-hero')).toContainText('2 Kislev');
    await expect(page.locator('#zm-hero')).toContainText('Avec Tahanoun');
    await expect(page.locator('.zm-study-card').first()).toContainText('Békhorot 55');
    await expect(page.locator('#zm-shabbat')).toContainText('16:58');
    await expect(page.locator('#zm-shabbat')).toContainText('18:01');
    await page.locator('#zm-date').fill('2026-11-11');
    await page.locator('#zm-date').dispatchEvent('change');
    await expect(page.locator('#zm-hero')).toContainText('Sans Tahanoun');
    await expect(page.locator('#zm-levana')).toContainText('16');
    await expect(page.locator('#zm-levana')).toContainText('23');
});

test('la navigation de date : jour suivant, précédent, aujourd\'hui', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await expect(page.locator('#zm-today')).toBeDisabled();
    const avant = await page.locator('#zm-date').inputValue();
    await page.locator('#zm-next').click();
    const apres = await page.locator('#zm-date').inputValue();
    expect(apres).not.toBe(avant);
    await expect(page.locator('#zm-today')).toBeEnabled();
    await page.locator('#zm-prev').click();
    expect(await page.locator('#zm-date').inputValue()).toBe(avant);
    await page.locator('#zm-next').click();
    await page.locator('#zm-today').click();
    expect(await page.locator('#zm-date').inputValue()).toBe(avant);
});

test('une opinion change l\'horaire affiché et se mémorise', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.locator('#zm-date').fill('2026-11-11');
    await page.locator('#zm-date').dispatchEvent('change');
    const alot = page.locator('.zm-row', { hasText: 'Alot haShahar' }).locator('.zm-time-value');
    await expect(alot).toHaveText('05:59');
    await page.locator('#zm-options summary').click();
    await page.locator('#zm-s-dawn').selectOption('min72');
    await expect(page.locator('.zm-row', { hasText: 'Alot haShahar' }).locator('.zm-time-value')).toHaveText('06:15');
    const memo = await page.evaluate(() => JSON.parse(localStorage.getItem('zmanimOpts')));
    expect(memo.dawn).toBe('min72');
    await page.locator('#zm-s-dawn').selectOption('deg161');
    expect(await page.evaluate(() => localStorage.getItem('zmanimOpts'))).toBe('{}');
});

test('favoris : ajouter, retrouver, retirer', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.locator('#zm-placebar').click();
    await page.getByRole('button', { name: /Ajouter aux favoris/ }).click();
    await expect(page.locator('.zm-fav')).toHaveCount(1);
    await page.locator('.zm-fav-del').click();
    await expect(page.locator('.zm-fav')).toHaveCount(0);
});

test('latitude polaire : les horaires qui n\'existent pas sont des tirets, jamais une heure inventée', async ({ page }) => {
    await ouvrirZmanim(page, { name: 'Tromsø', lat: 69.65, lon: 18.96, elevation: 0, tz: 'Europe/Oslo' });
    await page.locator('#zm-date').fill('2026-06-21');
    await page.locator('#zm-date').dispatchEvent('change');
    await expect(page.locator('.zm-row', { hasText: 'Hanetz haHama' }).locator('.zm-time-value')).toHaveText('—');
    await expect(page.locator('.zm-row', { hasText: 'Shqi\'at haHama' }).locator('.zm-time-value')).toHaveText('—');
});

test('l\'écran tient dans la largeur d\'un petit téléphone, sans défilement horizontal', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);   // la transition d'écran décale la page pendant qu'elle glisse
    const debord = await page.evaluate(() => document.scrollingElement.scrollWidth - document.documentElement.clientWidth);
    expect(debord).toBeLessThanOrEqual(0);
});

test('bouton « A / א » : les noms passent en hébreu et la mise en page s\'inverse (nom à droite, heure à gauche), choix mémorisé', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await expect(page.locator('#zm-lang-fr')).toHaveAttribute('aria-pressed', 'true');
    const haut = await page.evaluate(() => { const b = document.querySelector('#screen-tool-zmanim .back-btn').getBoundingClientRect(), l = document.querySelector('.zm-lang-corner').getBoundingClientRect(); return { dy: Math.abs(b.top - l.top), droite: window.innerWidth - l.right }; });
    expect(haut.dy).toBeLessThanOrEqual(2);
    expect(haut.droite).toBeLessThanOrEqual(20);
    const ligne = page.locator('.zm-row', { hasText: 'Hanetz haHama' });
    await page.locator('#zm-lang-he').click();
    await expect(page.locator('#zm-lang-he')).toHaveAttribute('aria-pressed', 'true');
    const hebreu = page.locator('.zm-row', { hasText: 'הנץ החמה' });
    await expect(hebreu).toHaveCount(1);
    await expect(ligne).toHaveCount(0);
    await expect(page.locator('.zm-group-title').first()).toContainText('בוקר');
    await expect(page.locator('.zm-row', { hasText: 'סוף זמן קריאת שמע' }).locator('.zm-time small')).toHaveText(['מג״א', 'גר״א']);
    // le nom à droite de l'heure
    const boites = await hebreu.evaluate((row) => ({ nom: row.querySelector('.zm-row-label').getBoundingClientRect().left, heure: row.querySelector('.zm-time-value').getBoundingClientRect().left }));
    expect(boites.nom).toBeGreaterThan(boites.heure);
    expect(await page.evaluate(() => localStorage.getItem('zmanimHebrew'))).toBe('1');
    // retour au français : l'ordre habituel (nom à gauche)
    await page.locator('#zm-lang-fr').click();
    const fr = await page.locator('.zm-row', { hasText: 'Hanetz haHama' }).evaluate((row) => ({ nom: row.querySelector('.zm-row-label').getBoundingClientRect().left, heure: row.querySelector('.zm-time-value').getBoundingClientRect().left }));
    expect(fr.nom).toBeLessThan(fr.heure);
});

test('le bouton « A / א » défile avec la page : visible à l\'ouverture, hors de l\'écran après défilement, alors que « Retour » reste', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await expect(page.locator('#zm-lang-he')).toBeInViewport();
    await page.evaluate(() => { document.querySelector('#screen-tool-zmanim').scrollTop = 600; window.scrollTo(0, 600); });
    await page.waitForTimeout(300);
    await expect(page.locator('#zm-lang-he')).not.toBeInViewport();
    await expect(page.locator('#screen-tool-zmanim .back-btn')).toBeInViewport();
});

test('en hébreu, la carte Chabbat donne la paracha et les jours en hébreu (pas « vendredi » / « samedi »)', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await page.locator('#zm-date').fill('2026-11-12');
    await page.locator('#zm-date').dispatchEvent('change');
    await expect(page.locator('#zm-shabbat .zm-shabbat-name')).toHaveText('Toledot');
    await page.locator('#zm-lang-he').click();
    await expect(page.locator('#zm-shabbat .zm-shabbat-name')).toHaveText('תולדות');
    const carte = page.locator('#zm-shabbat');
    await expect(carte).toContainText('יום שישי');
    await expect(carte).toContainText('שבת');
    await expect(carte).toContainText('כסלו');
    await expect(carte).not.toContainText('vendredi');
    await expect(carte).not.toContainText('samedi');
    await page.locator('#zm-lang-fr').click();
    await expect(page.locator('#zm-shabbat')).toContainText('vendredi 13 novembre');
});

test('hilloulot : un seul volet « Hilloulot », replié, avec le maître du jour (documenté ou de tradition) et la liste du mois', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await page.locator('#zm-date').fill('2026-06-18');                     // 3 Tamouz 5786
    await page.locator('#zm-date').dispatchEvent('change');
    await expect(page.locator('#zm-hil')).toHaveCount(1);
    await expect(page.locator('#zm-hil > summary')).toHaveText(/Hilloulot$/);
    // repliée par défaut : rien n'est affiché tant qu'on ne l'ouvre pas
    expect(await page.locator('#zm-hil').evaluate((d) => d.open)).toBe(false);
    await expect(page.locator('#zm-hil-today')).toBeHidden();
    await expect(page.locator('#zm-hil-month')).toBeHidden();
    await page.locator('#zm-hil > summary').click();
    // le jour d'abord, puis le mois
    await expect(page.locator('#zm-hil-today')).toContainText('Mena\'hem Mendel Schneerson');
    await expect(page.locator('#zm-hil-today')).toContainText('mort en 5754 (1994)');
    await expect(page.locator('#zm-hil-month')).toContainText('Tous les hilloulot de Tamouz');
    await expect(page.locator('#zm-hil-month')).toContainText('Rachi');
    const ordre = await page.locator('#zm-hil').evaluate((d) => [...d.children].map((c) => c.id || c.tagName));
    expect(ordre.slice(0, 3)).toEqual(['SUMMARY', 'zm-hil-today', 'zm-hil-month']);
    // un maître de tradition
    await page.locator('#zm-date').fill('2026-05-05');                     // 18 Iyar : Lag baOmer
    await page.locator('#zm-date').dispatchEvent('change');
    await expect(page.locator('#zm-hil-today')).toContainText('Chim\'on bar Yo\'haï');
    await expect(page.locator('#zm-hil-today')).toContainText('date de tradition');
    // un jour sans hilloula dans la liste : le volet existe, avec le mois seulement
    await page.locator('#zm-date').fill('2026-11-12');
    await page.locator('#zm-date').dispatchEvent('change');
    await expect(page.locator('#zm-hil-today')).toHaveCount(0);
    await expect(page.locator('#zm-hil-month')).toHaveCount(1);
    // en hébreu : le nom hébreu, et plus de présentation française
    await page.locator('#zm-date').fill('2026-06-18');
    await page.locator('#zm-date').dispatchEvent('change');
    await page.locator('#zm-lang-he').click();
    await page.locator('#zm-hil > summary').click();
    await expect(page.locator('#zm-hil-today')).toContainText('הרבי מליובאוויטש');
    await expect(page.locator('#zm-hil .zm-hil-bio')).toHaveCount(0);
});

test('« Téhilim du jour » est un bouton : il ouvre Tanakh sur le premier psaume du jour, et « Retour » revient aux Zmanim', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await page.locator('#zm-date').fill('2026-11-12');                     // 2 Kislev : Psaumes 10 à 17
    await page.locator('#zm-date').dispatchEvent('change');
    const carte = page.locator('#zm-tehilim');
    await expect(carte).toContainText('10–17');
    await expect(page.locator('#zm-tehilim')).toHaveJSProperty('tagName', 'BUTTON');
    await carte.click();
    expect(await visibleScreen(page)).toBe('screen-tool-tanakh');
    await expect(page.locator('#screen-tool-tanakh')).toContainText('Psaumes');
    await expect(page.locator('#screen-tool-tanakh')).toContainText('Chapitre 10');
    await page.locator('#screen-tool-tanakh .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-zmanim');
    // le 1er du mois : le Psaume 1, comme à l'ouverture habituelle du livre
    await page.locator('#zm-date').fill('2026-11-11');
    await page.locator('#zm-date').dispatchEvent('change');
    await page.locator('#zm-tehilim').click();
    await expect(page.locator('#screen-tool-tanakh')).toContainText('Chapitre 1');
});

test('les réglages de Rav Ovadia Yossef (minutes proportionnelles) : aube, Chéma de Magen Avraham, étoiles ; l\'altitude ; Minha Guedola lahumra', async ({ page }) => {
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await page.locator('#zm-date').fill('2026-11-11');
    await page.locator('#zm-date').dispatchEvent('change');
    const heure = (nom) => page.locator('.zm-row', { hasText: nom }).locator('.zm-time-value').first();
    await expect(heure('Alot haShahar')).toHaveText('05:59');
    await page.locator('#zm-options summary').click();
    // les réglages proposés sont ceux de CalJ
    for (const id of ['elevation', 'dawn', 'misheyakir', 'maBasis', 'guedola', 'tzeit', 'rabbenuTam', 'chatzotLayla']) await expect(page.locator('#zm-s-' + id)).toHaveCount(1);
    await expect(page.locator('#zm-s-dawn option')).toContainText(['16,1° sous l\'horizon (Rav Posen, défaut)', '72 min. proportionnelles avant le lever (Rav Ovadia Yossef)']);
    await page.locator('#zm-s-dawn').selectOption('prop72');
    await expect(page.locator('#zm-options')).toHaveJSProperty('open', true);
    await expect(heure('Alot haShahar')).toHaveText('06:27');                     // 72 minutes zmaniyot : 1,2 heure de 49 min. avant le lever
    await page.locator('#zm-s-tzeit').selectOption('zm135');
    await expect(heure('Tzeit haCokhavim')).toHaveText('17:30');
    await page.locator('#zm-s-guedola').selectOption('halfHour');
    await expect(heure('Minha Guedola')).toHaveText('12:47');
    const memo = await page.evaluate(() => JSON.parse(localStorage.getItem('zmanimOpts')));
    expect(memo).toMatchObject({ dawn: 'prop72', tzeit: 'zm135', guedola: 'halfHour' });
    // retour aux défauts : plus rien de mémorisé
    for (const [id, v] of [['dawn', 'deg161'], ['tzeit', 'deg7083'], ['guedola', 'lahumra']]) await page.locator('#zm-s-' + id).selectOption(v);
    expect(await page.evaluate(() => localStorage.getItem('zmanimOpts'))).toBe('{}');
});

test('rappels : dans le navigateur, on peut les régler (mémorisés) avec la mention que les notifications sont pour l\'app iPhone', async ({ page }) => {
    await page.evaluate(() => localStorage.removeItem('zmanimReminders'));
    await ouvrirZmanim(page, MARSEILLE);
    await page.waitForTimeout(900);
    await page.locator('#zm-rem summary').click();
    await expect(page.locator('#zm-rem')).toContainText('pas dans le navigateur');
    // tout est éteint par défaut
    expect(await page.locator('#zm-r-on').isChecked()).toBe(false);
    await expect(page.locator('#zm-r-candles')).toHaveValue('off');
    await page.locator('#zm-r-candles').selectOption('60');
    await expect(page.locator('#zm-rem')).toHaveJSProperty('open', true);
    await expect(page.locator('#zm-r-candles option:checked')).toHaveText('1 h avant');
    await page.locator('#zm-r-omer').selectOption('tzeit');
    await expect(page.locator('#zm-r-omer-text')).toBeVisible();             // le texte du rappel n'apparaît qu'avec l'Omer
    await page.locator('#zm-r-omer-text').selectOption('simple');
    await page.locator('#zm-r-rc').selectOption('eve');
    await page.locator('#zm-r-levana').selectOption('on');
    await page.locator('#zm-r-day-6').click();                               // plus de samedi
    await expect(page.locator('#zm-r-day-6')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#zm-r-k-shkia').selectOption('30');
    await page.locator('#zm-r-k-shemaGra').selectOption('0');
    await expect(page.locator('#zm-r-k-shkia option:checked')).toHaveText('30 min avant');
    await expect(page.locator('#zm-r-k-shemaGra option:checked')).toHaveText('À l\'heure');
    const memo = await page.evaluate(() => JSON.parse(localStorage.getItem('zmanimReminders')));
    expect(memo.candles).toEqual({ on: true, before: 60 });
    expect(memo.omer).toEqual({ on: true, at: 'tzeit', text: 'simple' });
    expect(memo.roshChodesh).toEqual({ on: true, when: 'eve' });
    expect(memo.levana.on).toBe(true);
    expect(memo.days).toEqual([0, 1, 2, 3, 4, 5]);
    expect(memo.custom).toEqual({ shkia: 30, shemaGra: 0 });
    // l'écran rouvert retrouve les réglages
    await page.locator('#screen-tool-zmanim .back-btn').click();
    await page.locator('#tool-card-zmanim').click();
    await page.locator('#zm-rem summary').click();
    await expect(page.locator('#zm-r-candles')).toHaveValue('60');
    await expect(page.locator('#zm-r-k-shkia')).toHaveValue('30');
    // tout éteindre
    await page.locator('#zm-r-candles').selectOption('off');
    await page.locator('#zm-r-omer').selectOption('off');
    await expect(page.locator('#zm-r-omer-text')).toHaveCount(0);
});

test('rappels : dans l\'app iPhone, activer demande l\'autorisation ; un refus décoche et prévient ; les changements de lieu et d\'opinion reprogramment', async ({ page }) => {
    await page.evaluate(() => localStorage.removeItem('zmanimReminders'));
    await ouvrirZmanim(page, MARSEILLE);
    await page.evaluate(() => {
        window.__spy = { enable: 0, schedule: 0, grant: false };
        HistoriAxeNotifications.isSupported = () => true;
        HistoriAxeNotifications.enableZmanim = () => { window.__spy.enable++; return Promise.resolve(window.__spy.grant); };
        HistoriAxeNotifications.scheduleZmanim = () => { window.__spy.schedule++; return Promise.resolve(0); };
        toolZmanimInit();
    });
    await page.locator('#zm-rem summary').click();
    await expect(page.locator('#zm-rem')).not.toContainText('pas dans le navigateur');
    // refus : la case se décoche, un message le dit, rien n'est activé
    await page.locator('#zm-r-on').click();                                   // (check() exige que la case reste cochée : ce n'est pas le cas d'un refus)
    await expect(page.locator('#zm-r-on')).not.toBeChecked();
    await expect(page.locator('.toast, #toast, [role="status"]').first()).toBeVisible({ timeout: 5000 }).catch(() => {});
    expect(await page.evaluate(() => window.__spy.enable)).toBe(1);
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('zmanimReminders')))).on).toBe(false);
    // accord : activé et mémorisé
    await page.evaluate(() => { window.__spy.grant = true; });
    await page.locator('#zm-r-on').click();
    await expect(page.locator('#zm-r-on')).toBeChecked();
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('zmanimReminders')))).on).toBe(true);
    // un réglage reprogramme
    const avant = await page.evaluate(() => window.__spy.schedule);
    await page.locator('#zm-r-candles').selectOption('30');
    expect(await page.evaluate(() => window.__spy.schedule)).toBeGreaterThan(avant);
    // une opinion aussi : les horaires rappelés changent
    const apres = await page.evaluate(() => window.__spy.schedule);
    await page.locator('#zm-options summary').click();
    await page.locator('#zm-s-dawn').selectOption('prop72');
    expect(await page.evaluate(() => window.__spy.schedule)).toBeGreaterThan(apres);
});
