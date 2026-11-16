// La boîte à outils (js/app/tools.js) : le parcours depuis l'écran des catégories et depuis le Chemin. Les calculs sont
// testés dans tests/toolsCore.test.js.

const { test, expect, visibleScreen } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        localStorage.setItem('historiaxe_path_v1', JSON.stringify({ levels: {}, skipped: [] }));
        showScreen('screen-categories');
        initCategories();
    });
});

// Le filtre de catégorie du dictionnaire araméen est une liste déroulante : on y choisit une valeur par son identifiant.
async function choisirCategorie(page, valeur) {
    await page.locator('#tool-gemara-cats').selectOption(valeur);
}

async function ouvrir(page, texte) {
    await page.locator('#tab-atelier').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    await page.locator('#screen-tools .arcade-card', { hasText: texte }).click();
}

test('l\'Atelier s\'ouvre depuis les catégories, range ses entrées en groupes (profil « Culture générale » : sans « Jeux et exploration ») et revient', async ({ page }) => {
    await page.locator('#tab-atelier').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    await expect(page.locator('#screen-tools .arcade-card:visible')).toHaveCount(37);
    await expect(page.locator('#screen-tools .header-title')).toHaveText('Atelier');
    await expect(page.locator('#screen-tools .tools-group:visible')).toHaveCount(6);
    await expect(page.locator('#screen-tools .tools-group:visible .modes-group-title')).toHaveText(['Lire', 'Convertir et calculer', 'Calendriers', 'Repères', 'Cartes', 'Bible et tradition']);
    await expect(page.locator('#screen-tools .tools-group').nth(0).locator('.arcade-card')).toHaveCount(1);
    await expect(page.locator('#screen-tools .tools-group').nth(1).locator('.arcade-card')).toHaveCount(4);
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card')).toHaveCount(21);
    // L'ordre : les personnes, les lieux, les mesures, les offrandes (du concret), puis trois sections purement littéraires : les textes, le dictionnaire, la guématria (le dictionnaire avant la guématria, vers laquelle il renvoie).
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card strong')).toHaveText(['Généalogie biblique', 'Chaîne de transmission', 'Bibliothèque juive', 'Hassidout', 'Pur et impur : animaux et aliments', 'Statuts et unions', 'Cartes bibliques', 'Poids et mesures bibliques', 'Offrandes et sacrifices', 'Tsaraat : la plaie biblique', 'Commandements et principes', 'Calendrier hébraïque et fêtes', 'Zmanim : horaires du jour', 'Boussole du Kotel', 'Siddour séfarade', 'Michkan et Mikdash', 'Dictionnaire français – hébreu', 'Dictionnaire français – araméen (Guémara)', 'Guématria', 'Torah : le rouleau', 'Tanakh : les livres']);
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card', { hasText: 'Poids et mesures bibliques' })).toHaveCount(1);
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card', { hasText: 'Généalogie biblique' })).toHaveCount(1);
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chiffres romains' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-roman');
    await page.locator('#screen-tool-roman .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    // L'Atelier est la racine d'un onglet : on en sort par la barre, pas par une flèche de retour.
    await expect(page.locator('#screen-tools > .back-btn')).toBeHidden();
    await page.locator('#tab-today').click();
    expect(await visibleScreen(page)).toBe('screen-categories');
});

test('chiffres romains : dans les deux sens, forme refusée, leçon', async ({ page }) => {
    await ouvrir(page, 'Chiffres romains');
    const input = page.locator('#tool-roman-input');
    await input.fill('1994');
    await expect(page.locator('#tool-roman-big')).toHaveText('MCMXCIV');
    await expect(page.locator('#tool-roman-parts .tool-chip')).toHaveCount(4);
    await expect(page.locator('#tool-roman-sum')).toHaveText('1000 + 900 + 90 + 4 = 1994');
    await input.fill('xiv');
    await expect(page.locator('#tool-roman-big')).toHaveText('14');
    await input.fill('IIII');
    await expect(page.locator('#tool-roman-msg')).toContainText('IV');
    await expect(page.locator('#tool-roman-result')).toBeHidden();
    await input.fill('0');
    await expect(page.locator('#tool-roman-msg')).toContainText('zéro');
    await input.fill('4000');
    await expect(page.locator('#tool-roman-msg')).toContainText('3999');
    await input.fill('abc');
    await expect(page.locator('#tool-roman-msg')).toContainText('I, V, X');
    await page.getByRole('button', { name: /La leçon/ }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-roman-lesson');
    await expect(page.locator('#tool-lesson-body .tool-table tr')).toHaveCount(8);
    await page.getByRole('button', { name: 'Essayer avec 1994' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-roman');
    await expect(page.locator('#tool-roman-big')).toHaveText('MCMXCIV');
});

test('convertisseur d\'années : toutes les ères, les années hors ère sont dites', async ({ page }) => {
    await ouvrir(page, 'Convertisseur d\'années');
    await page.locator('#tool-eras-year').fill('1789');
    const rows = page.locator('#tool-eras-rows .tool-row');
    await expect(rows).toHaveCount(11);
    await expect(rows.filter({ hasText: 'Calendrier juif' })).toContainText('5549 ou 5550');
    await expect(rows.filter({ hasText: 'Hégire (calendrier musulman)' })).toContainText('1203');
    await expect(rows.filter({ hasText: 'Ère Reiwa' })).toContainText('pas d\'année correspondante');
    await page.locator('#tool-eras-bc').selectOption('bc');
    await page.locator('#tool-eras-year').fill('44');
    await expect(rows.filter({ hasText: 'Ère romaine' })).toContainText('710');
    await page.locator('#tool-eras-year').fill('0');
    await expect(page.locator('#tool-eras-msg')).toContainText('année entière');
    // la règle de conversion est repliée, et s'ouvre
    await page.locator('#tool-eras-year').fill('1904');
    await page.locator('#tool-eras-bc').selectOption('ad');
    await rows.filter({ hasText: 'Meiji' }).locator('summary').click();
    await expect(rows.filter({ hasText: 'Meiji' }).locator('details p')).toContainText('1867');
});

test('siècles : le piège des années rondes, dans les deux sens', async ({ page }) => {
    await ouvrir(page, 'Siècles et années');
    await page.locator('#tool-cent-year').fill('1700');
    await expect(page.locator('#tool-cent-year-result')).toContainText('XVIIe siècle');
    await expect(page.locator('#tool-cent-year-result')).toContainText('DERNIÈRE');
    await page.locator('#tool-cent-year').fill('1701');
    await expect(page.locator('#tool-cent-year-result')).toContainText('XVIIIe siècle');
    await page.locator('#tool-cent-n').fill('xx');
    await expect(page.locator('#tool-cent-n-result')).toContainText('1901 à 2000');
    await page.locator('#tool-cent-n').fill('5');
    await page.locator('#tool-cent-n-bc').selectOption('bc');
    await expect(page.locator('#tool-cent-n-result')).toContainText('500 à 401 av. J.-C.');
    await page.locator('#tool-cent-n').fill('hello');
    await expect(page.locator('#tool-cent-n-result')).toContainText('de 1 à 99');
});

test('durées : pas d\'an 0, dans les deux calculs', async ({ page }) => {
    await ouvrir(page, 'Calculateur de durées');
    // les valeurs d'exemple : de 44 av. J.-C. à 14, et 57 ans après 44 av. J.-C.
    await expect(page.locator('#tool-dur-between')).toContainText('57 ans');
    await expect(page.locator('#tool-dur-between')).toContainText('pas d\'an 0');
    await expect(page.locator('#tool-dur-add')).toContainText('14');
    await page.locator('#tool-dur-a-bc').selectOption('ad');
    await page.locator('#tool-dur-a').fill('1789');
    await page.locator('#tool-dur-b').fill('1799');
    await page.locator('#tool-dur-b-bc').selectOption('ad');
    await expect(page.locator('#tool-dur-between')).toContainText('10 ans');
    await page.locator('#tool-add-dir').selectOption('earlier');
    await page.locator('#tool-add-bc').selectOption('ad');
    await page.locator('#tool-add-year').fill('14');
    await page.locator('#tool-add-n').fill('57');
    await expect(page.locator('#tool-dur-add')).toContainText('44 av. J.-C.');
});

test('dates : le même jour dans les autres calendriers', async ({ page }) => {
    await ouvrir(page, 'autres calendriers');
    await expect(page.locator('#tool-dates-rows .tool-row')).toHaveCount(9);
    await page.locator('#tool-dates-input').fill('1794-07-27');
    const rows = page.locator('#tool-dates-rows .tool-row');
    await expect(rows.filter({ hasText: 'républicain' })).toContainText('9 thermidor an II');
    await expect(rows.filter({ hasText: 'julien' })).toContainText('16 juillet 1794');
    await page.locator('#tool-dates-input').fill('1917-11-07');
    await expect(rows.filter({ hasText: 'julien' })).toContainText('25 octobre 1917');
    await expect(rows.filter({ hasText: 'républicain' })).toContainText('hors de la période d\'usage');
    await page.getByRole('button', { name: 'Aujourd\'hui' }).click();
    await expect(rows.filter({ hasText: 'Calendrier grégorien' })).toContainText(String(new Date().getFullYear()));
});

test('périodes : la période d\'une année, et les bornes discutées', async ({ page }) => {
    await ouvrir(page, 'Repères de périodes');
    // pas de mention « à relire » dans la boîte à outils
    await expect(page.locator('#screen-tools')).not.toContainText('relire');
    await expect(page.locator('#tool-per-list .tool-row')).toHaveCount(6);
    await page.locator('#tool-per-year').fill('1000');
    await expect(page.locator('#tool-per-result')).toContainText('Moyen Âge');
    await expect(page.locator('#tool-per-list .tool-row.is-current')).toContainText('Moyen Âge');
    await page.locator('#tool-per-year').fill('476');
    await expect(page.locator('#tool-per-result')).toContainText('borne discutée');
    await page.locator('#tool-per-bc').selectOption('bc');
    await page.locator('#tool-per-year').fill('44');
    await expect(page.locator('#tool-per-result')).toContainText('Antiquité');
});

test('périodes : onze découpages au choix, et la même année vue dans chacun', async ({ page }) => {
    await ouvrir(page, 'Repères de périodes');
    await expect(page.locator('#tool-per-system option')).toHaveCount(11);
    await page.locator('#tool-per-year').fill('1500');
    // la comparaison montre l'année dans les onze découpages
    await expect(page.locator('#tool-per-compare .tool-compare-row')).toHaveCount(11);
    await expect(page.locator('#tool-per-compare')).toContainText('Ming');
    await expect(page.locator('#tool-per-compare')).toContainText('Muromachi');
    await expect(page.locator('#tool-per-compare')).toContainText('Sultanat de Delhi');
    await expect(page.locator('#tool-per-compare')).toContainText('Moscovie');
    await expect(page.locator('#tool-per-compare')).toContainText('Rois catholiques');
    await expect(page.locator('#tool-per-compare')).toContainText('Guerres d\'Italie');
    await page.locator('#tool-per-system').selectOption('chine');
    await expect(page.locator('#tool-per-list .tool-row')).toHaveCount(16);
    await expect(page.locator('#tool-per-intro')).toContainText('dynastique');
    await expect(page.locator('#tool-per-result')).toContainText('Ming');
    await expect(page.locator('#tool-per-result')).toContainText('(Chine)');
    await expect(page.locator('#tool-per-list .tool-row.is-current')).toContainText('de 1368 à 1644');
    await page.locator('#tool-per-system').selectOption('japon');
    await expect(page.locator('#tool-per-list .tool-row')).toHaveCount(15);
    await expect(page.locator('#tool-per-result')).toContainText('Muromachi');
    await page.locator('#tool-per-system').selectOption('coree');
    await expect(page.locator('#tool-per-list .tool-row')).toHaveCount(10);
    await expect(page.locator('#tool-per-result')).toContainText('Joseon');
    // avant J.-C. : les Qin en Chine
    await page.locator('#tool-per-system').selectOption('chine');
    await page.locator('#tool-per-bc').selectOption('bc');
    await page.locator('#tool-per-year').fill('215');
    await expect(page.locator('#tool-per-result')).toContainText('Qin');
    // le choix est gardé quand on revient
    await page.locator('#screen-tool-periods .back-btn').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Repères de périodes' }).click();
    await expect(page.locator('#tool-per-system')).toHaveValue('chine');
});

test('depuis le Chemin : le niveau 3 propose l\'outil des ères, le niveau 5 celui des chiffres romains, et rendent la main', async ({ page }) => {
    await page.evaluate(() => openHomeTab('today'));
    await page.locator('#btn-path').click();
    await page.evaluate(() => pathOpenSheet('monde0-3'));
    await expect(page.locator('#path-sheet-game-2')).toContainText('convertir une année');
    await page.locator('#path-sheet-game-2').click();
    expect(await visibleScreen(page)).toBe('screen-tool-eras');
    await page.locator('#screen-tool-eras .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-path');
    await page.evaluate(() => pathOpenSheet('monde0-5'));
    await expect(page.locator('#path-sheet-game-3')).toContainText('chiffres romains');
    await page.locator('#path-sheet-game-3').click();
    expect(await visibleScreen(page)).toBe('screen-tool-roman');
    await page.locator('#screen-tool-roman .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-path');
});

test('atlas des pays : la recherche donne la fiche, avec drapeau, capitale, population et année ; les événements de l\'app s\'ouvrent', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Atlas des pays');
    expect(await visibleScreen(page)).toBe('screen-tool-countries');
    await page.waitForFunction(() => typeof countriesData !== 'undefined' && countriesData !== null);
    await expect(page.locator('#tool-countries-fiche')).toContainText('Touchez un pays');
    await page.locator('#tool-countries-input').fill('japon');
    await page.locator('.tool-countries-hit', { hasText: 'Japon' }).click();
    const fiche = page.locator('#tool-countries-fiche');
    await expect(fiche.locator('.tool-countries-name')).toContainText('🇯🇵');
    await expect(fiche).toContainText('Tokyo');
    await expect(fiche).toContainText('japonais');
    await expect(fiche).toContainText('yen (JPY)');
    await expect(fiche).toContainText('estimation 2024');
    // les événements de l'app situés au Japon, repérés par leur position
    await expect(fiche.locator('.tool-countries-event').first()).toBeVisible({ timeout: 30_000 });
    expect(await fiche.locator('.tool-countries-event').count()).toBeLessThanOrEqual(10);
    await fiche.locator('.tool-countries-event').first().click();
    await expect(page.locator('#modal-details')).toBeVisible();
});

test('atlas des pays : un bouton « Jouer sur Histoire de … » entre la fiche et les événements ouvre le thème du pays', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Atlas des pays');
    await page.waitForFunction(() => typeof countriesData !== 'undefined' && countriesData !== null);
    await page.locator('#tool-countries-input').fill('france');
    await page.locator('.tool-countries-hit', { hasText: 'France' }).first().click();
    const fiche = page.locator('#tool-countries-fiche');
    const play = fiche.locator('.tool-countries-play');
    await expect(play).toHaveText('Jouer sur Histoire de France');
    // la sixième ligne de la fiche : la fête nationale, après la région
    await expect(fiche.locator('.tool-countries-facts dt').last()).toHaveText('Fête nationale');
    await expect(fiche.locator('.tool-countries-facts dd').last()).toContainText('14 juillet');
    // le bouton vient après les faits et avant les événements extraits
    const order = await fiche.evaluate(el => [...el.children].map(c => c.className || c.tagName));
    expect(order.indexOf('btn tool-countries-play')).toBeGreaterThan(order.indexOf('tool-countries-facts'));
    expect(order.indexOf('btn tool-countries-play')).toBeLessThan(order.indexOf('tool-countries-events'));
    await play.click();
    expect(['screen-modes', 'screen-axes']).toContain(await visibleScreen(page));
    expect(await page.evaluate(() => getCurrentThemeList()[selectedThemeIndex].id)).toBe('thm_fr');
});

test('Découvrir › Pays : un pays au hasard dans l\'Atlas, « Un autre pays » en bas, et le retour aux catégories', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await page.evaluate(() => { markRecapShownThisWeek(); showScreen('screen-categories'); initCategories(); });
    await page.evaluate(() => openHomeTab('explore'));
    await page.locator('#btn-discover').click();
    await page.locator('#btn-discover-country').click();
    await expect(page.locator('#screen-tool-countries')).toBeVisible();
    const fiche = page.locator('#tool-countries-fiche');
    await expect(fiche.locator('.tool-countries-name')).toBeVisible({ timeout: 30_000 });
    // la sixième ligne et la carte : la fiche de l'Atlas
    await expect(fiche.locator('.tool-countries-facts dt').last()).toHaveText('Fête nationale');
    const premier = await fiche.locator('.tool-countries-name').innerText();
    const another = page.locator('#tool-countries-another');
    await expect(another).toBeVisible();
    await expect(another).toHaveText('Un autre pays');
    // pas de bannière aujourd'hui, sauf si c'est une fête : on ne l'exige pas ici
    let differ = false;
    for (let k = 0; k < 4 && !differ; k++) {
        await another.click();
        await page.waitForTimeout(150);
        differ = (await fiche.locator('.tool-countries-name').innerText()) !== premier;
    }
    expect(differ).toBe(true);
    // retour : la boîte à outils n'est pas concernée, on revient aux catégories
    await page.locator('#screen-tool-countries .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-categories');
    // l'Atlas normal, lui, n'a pas le bouton « Un autre pays »
    await ouvrir(page, 'Atlas des pays');
    await expect(page.locator('#tool-countries-another')).toBeHidden();
});

test('Découvrir › Pays : le 14 juillet, la France d\'abord, avec la bannière « Fête nationale aujourd\'hui »', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-07-14T10:00:00'));
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await page.evaluate(() => { markRecapShownThisWeek(); showScreen('screen-categories'); initCategories(); });
    await page.evaluate(() => openHomeTab('explore'));
    await page.locator('#btn-discover').click();
    await page.locator('#btn-discover-country').click();
    await expect(page.locator('#tool-countries-fiche .tool-countries-name')).toContainText('France', { timeout: 30_000 });
    await expect(page.locator('.tool-countries-festive')).toContainText("Fête nationale aujourd'hui");
    await page.locator('#tool-countries-another').click();
    await expect(page.locator('.tool-countries-festive')).toHaveCount(0);
});

test('calendrier annuel : la liste part du 1er janvier, une fête nationale et une fête chrétienne à leur date, la barre de mois y mène', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Calendrier annuel');
    expect(await visibleScreen(page)).toBe('screen-tool-calendar');
    const annee = page.locator('#cal-year');
    await expect(annee.locator('.cal-month')).toHaveCount(12);
    await expect(annee.locator('.cal-row')).toHaveCount(366);
    // sur téléphone : pas de défilement horizontal de la page, la barre des mois tient dans l'écran
    const largeur = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, vw: window.innerWidth, barre: document.getElementById('cal-months').getBoundingClientRect().right }));
    expect(largeur.page).toBeLessThanOrEqual(largeur.vw);
    expect(largeur.barre).toBeLessThanOrEqual(largeur.vw);
    await expect(annee.locator('.cal-row').first().locator('.cal-date')).toHaveText('1er janvier');
    // le 14 juillet : la France, avec son drapeau
    const quatorze = annee.locator('.cal-row', { has: page.locator('.cal-date', { hasText: /^14 juillet$/ }) });
    await expect(quatorze.locator('.cal-country')).toHaveText('🇫🇷 France');
    // le 25 décembre : Noël, sans pays
    const noel = annee.locator('.cal-row', { has: page.locator('.cal-date', { hasText: /^25 décembre$/ }) });
    await expect(noel.locator('.cal-religious')).toHaveText('\u271D\uFE0F Noël');
    // le 29 février existe
    await expect(annee.locator('.cal-date', { hasText: /^29 février$/ })).toHaveCount(1);
    // la barre de mois : Octobre mène au titre d'Octobre, en haut de l'écran
    await page.locator('#cal-months .cal-month-btn', { hasText: 'Octobre' }).click();
    await expect.poll(async () => page.evaluate(() => Math.round(document.getElementById('cal-month-10').getBoundingClientRect().top))).toBeLessThan(200);
});

test('calendrier annuel : l\'année choisie date les fêtes mobiles, « 5 avril : Pâques (2026) »', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Calendrier annuel');
    const champ = page.locator('#cal-year-input');
    await expect(champ).toHaveValue(String(new Date().getFullYear()));
    await champ.fill('2026');
    // Israël : le 5 iyar 2026, le 22 avril, avec son drapeau et l'année
    await expect(page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^22 avril$/ }) }).locator('.cal-country')).toHaveText('\u{1F1EE}\u{1F1F1} Israël (2026)');
    const paques = page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^5 avril$/ }) });
    await expect(paques.locator('.cal-religious')).toHaveText('\u271D\uFE0F Pâques (2026)');
    await expect(page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^14 mai$/ }) }).locator('.cal-religious')).toHaveText('\u271D\uFE0F Ascension (2026)');
    // une saisie hors bornes ne touche pas au calendrier
    await champ.fill('12');
    await expect(paques.locator('.cal-religious')).toHaveText('\u271D\uFE0F Pâques (2026)');
    // une autre année : Pâques bouge
    await champ.fill('2025');
    await expect(page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^20 avril$/ }) }).locator('.cal-religious')).toHaveText('\u271D\uFE0F Pâques (2025)');
    // les fêtes juives de la même année : l'étoile de David, et la ménorah pour Hanouka
    await expect(page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^13 avril$/ }) }).locator('.cal-religious')).toHaveText('\u2721\uFE0F Pessa\u2019h (2025)');
    await expect(page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^15 décembre$/ }) }).locator('.cal-religious')).toHaveText('\u{1F54E} Hanouka (2025)');
    // les fêtes musulmanes : le croissant islamique
    await expect(page.locator('#cal-year .cal-row', { has: page.locator('.cal-date', { hasText: /^1er mars$/ }) }).locator('.cal-religious')).toHaveText('\u262A\uFE0F Début du ramadan (2025)');
});

test('calendrier annuel : « Aujourd’hui » revient à l’année en cours et fait descendre la liste jusqu’au jour', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Calendrier annuel');
    const annee = page.locator('#cal-year');
    await expect(annee.locator('.cal-row')).toHaveCount(366);
    // on part de janvier d'une autre année, puis on revient à aujourd'hui
    await page.locator('#cal-year-input').fill('1990');
    await expect(annee.locator('.cal-month').first()).toBeVisible();
    await page.locator('#cal-today').click();
    const aujourdhui = new Date();
    await expect(page.locator('#cal-year-input')).toHaveValue(String(aujourdhui.getFullYear()));
    const jour = annee.locator('.cal-row.is-today');
    await expect(jour).toHaveCount(1);
    // la ligne du jour est visible dans l'écran après la descente animée
    await expect.poll(async () => page.evaluate(() => {
        const ligne = document.querySelector('#cal-year .cal-row.is-today').getBoundingClientRect();
        const ecran = document.getElementById('screen-tool-calendar').getBoundingClientRect();
        return ligne.top >= ecran.top && ligne.bottom <= ecran.bottom;
    }), { timeout: 5_000 }).toBe(true);
});

test('atlas des pays : une capitale se cherche aussi, et un statut contesté est dit', async ({ page }) => {
    await ouvrir(page, 'Atlas des pays');
    await page.waitForFunction(() => typeof countriesData !== 'undefined' && countriesData !== null);
    await page.locator('#tool-countries-input').fill('Brasilia');
    await page.locator('.tool-countries-hit', { hasText: 'Brésil' }).click();
    await expect(page.locator('#tool-countries-fiche')).toContainText('portugais');
    await page.locator('#tool-countries-input').fill('taiwan');
    await page.locator('.tool-countries-hit', { hasText: 'Taïwan' }).click();
    await expect(page.locator('.tool-countries-badge')).toContainText('Statut contesté');
    await page.locator('#tool-countries-input').fill('zzzzz');
    await expect(page.locator('.tool-countries-none')).toBeVisible();
});

test('cartes historiques : un menu groupé par époque, des dates, une fiche, et les événements de l\'app situés dans la zone', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Cartes historiques');
    expect(await visibleScreen(page)).toBe('screen-tool-history');
    // trente-six entités, rangées en quatre groupes d'un seul menu (plus de mur de puces)
    const menu = page.locator('#tool-history-entity-select');
    await expect(menu.locator('option')).toHaveCount(36);
    await expect(menu.locator('optgroup')).toHaveCount(4);
    await expect(menu.locator('optgroup').first()).toHaveAttribute('label', 'Apogée jusqu\'en 500');
    await expect(menu.locator('optgroup[label="Apogée depuis 1800"] option')).toHaveCount(9);
    expect(await page.locator('#screen-tool-history').innerText()).not.toContain('tools.');
    // Rome au départ : trois dates, et la fiche de l'apogée
    await expect(menu).toHaveValue('rome');
    await expect(page.locator('#tool-history-snapshots .tool-history-chip')).toHaveCount(3);
    await expect(page.locator('#tool-history-fiche')).toContainText('Trajan');
    await expect(page.locator('#tool-history-fiche')).toContainText('27 av. J.-C.');
    // le partage de 395 a deux zones, et une légende
    await page.locator('#tool-history-snapshots [data-snapshot="partage"]').click();
    await expect(page.locator('.tool-history-legend li')).toHaveCount(2);
    await expect(page.locator('#tool-history-fiche')).toContainText('Empire romain d\'Orient');
    // les événements de l'app situés dans l'empire pendant sa période : on en ouvre un
    const first = page.locator('#tool-history-fiche .tool-countries-event').first();
    await expect(first).toBeVisible({ timeout: 30_000 });
    expect(await page.locator('#tool-history-fiche .tool-countries-event').count()).toBeLessThanOrEqual(10);
    await first.click();
    await expect(page.locator('#modal-details')).toBeVisible();
});

test('cartes historiques : changer d\'entité change les dates et la fiche', async ({ page }) => {
    await ouvrir(page, 'Cartes historiques');
    const menu = page.locator('#tool-history-entity-select');
    await menu.selectOption('mongol');
    await expect(page.locator('#tool-history-snapshots .tool-history-chip')).toHaveCount(2);
    await expect(page.locator('#tool-history-fiche')).toContainText('Kubilai');
    await expect(page.locator('.tool-history-legend li')).toHaveCount(4);
    await menu.selectOption('incas');
    await expect(page.locator('#tool-history-snapshots .tool-history-chip')).toHaveCount(3);
    await expect(page.locator('#tool-history-fiche')).toContainText('Cusco');
    await expect(page.locator('#tool-history-fiche')).toContainText('quipus');
    await menu.selectOption('carolingien');
    await page.locator('#tool-history-snapshots [data-snapshot="843"]').click();
    await expect(page.locator('.tool-history-legend li')).toHaveCount(3);
    await expect(page.locator('#tool-history-fiche')).toContainText('Verdun');
    await menu.selectOption('mesopotamie');
    await expect(page.locator('#tool-history-snapshots .tool-history-chip')).toHaveCount(4);
    await expect(page.locator('#tool-history-fiche')).toContainText('Tigre');
    await page.locator('#tool-history-snapshots [data-snapshot="sumer"]').click();
    await expect(page.locator('#tool-history-fiche')).toContainText('cités-États');
    await expect(page.locator('#tool-history-snapshots [data-snapshot="sumer"]')).toHaveAttribute('aria-pressed', 'true');
    // pas de légende quand toutes les zones ont la même couleur
    await menu.selectOption('britannique');
    await page.locator('#tool-history-snapshots [data-snapshot="1920"]').click();
    await expect(page.locator('.tool-history-legend')).toHaveCount(0);
    await expect(page.locator('#tool-history-fiche')).toContainText('soleil ne se couche jamais');
});

test('cartes historiques : le curseur montre tout ce qui existe à une date', async ({ page }) => {
    await ouvrir(page, 'Cartes historiques');
    await page.locator('#tool-history-mode-date').click();
    await expect(page.locator('#tool-history-mode-date')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-history-entity-block')).toBeHidden();
    await expect(page.locator('#tool-history-date-block')).toBeVisible();
    // une date repère : 117, Rome et les Han
    await page.locator('#tool-history-presets [data-year="117"]').click();
    await expect(page.locator('#tool-history-year')).toHaveText('117');
    const actifs = page.locator('#tool-history-fiche .tool-history-active');
    await expect(actifs.filter({ hasText: 'Empire romain' })).toContainText('carte de 117');
    await expect(actifs.filter({ hasText: 'Empire Han' })).toContainText('carte de 100');
    await expect(actifs.filter({ hasText: 'Empire maurya' })).toHaveCount(0);
    // le curseur : tout à gauche, 3500 av. J.-C. ; tout à droite, l'an 2000, où aucune entité n'existe plus
    const slider = page.locator('#tool-history-slider');
    await slider.fill('0');
    await expect(page.locator('#tool-history-year')).toHaveText('3500 av. J.-C.');
    await slider.fill('1000');
    await expect(page.locator('#tool-history-year')).toHaveText('2000');
    await expect(page.locator('#tool-history-fiche')).toContainText('aucune des entités');
    await page.locator('#tool-history-presets [data-year="1920"]').click();
    await expect(actifs.filter({ hasText: 'Empire britannique' })).toBeVisible();
    await expect(actifs.filter({ hasText: 'Empire colonial français' })).toContainText('carte de 1930');
    // toucher une ligne ouvre l'empire, à la carte la plus proche
    await actifs.filter({ hasText: 'Empire britannique' }).click();
    await expect(page.locator('#tool-history-mode-entity')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-history-fiche')).toContainText('soleil ne se couche jamais');
    await expect(page.locator('#tool-history-snapshots [data-snapshot="1920"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-history-entity-select')).toHaveValue('britannique');
});

test('chronologie des chefs d’État : de Clovis à Macron, barres de dynastie, recherche par nom', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chronologie des chefs d’État' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-leaders');
    const rows = page.locator('#leaders-list .leader-row');
    await expect(rows.first()).toContainText('Clovis Ier');
    await expect(rows.last()).toContainText('Emmanuel Macron');
    await expect(rows.last()).toContainText('aujourd’hui');
    await expect(page.locator('#leaders-list .leaders-divider').first()).toContainText('Dynastie mérovingienne');
    await page.locator('#leaders-search').fill('petain');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Philippe Pétain');
    await expect(page.locator('#leaders-list .leaders-divider')).toHaveCount(0);
    await page.locator('#leaders-search').fill('zzzz');
    await expect(rows).toHaveCount(0);
    await expect(page.locator('#leaders-count')).toContainText('Aucun');
    // La liste déroulante « Pays » : le Japon s'affiche, avec sa note.
    await expect(page.locator('#leaders-country option')).toHaveCount(40);
    await page.locator('#leaders-country').selectOption('japon');
    await expect(page.locator('#leaders-country')).toHaveValue('japon');
    await expect(rows.first()).toContainText('Meiji');
    await expect(rows.last()).toContainText('Naruhito');
    await expect(page.locator('#leaders-country-note')).toContainText('ère Meiji');
    await page.locator('#screen-tool-leaders .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    expect(errors).toEqual([]);
});

test('chronologie : un régime parlementaire propose les chefs du gouvernement, les chefs d’État restent par défaut', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chronologie des chefs d’État' }).click();
    const rows = page.locator('#leaders-list .leader-row');
    await expect(page.locator('#leaders-mode-vice')).toBeHidden();
    await page.locator('#leaders-country').selectOption('royaume_uni');
    await expect(page.locator('#leaders-modes')).toBeVisible();
    await expect(page.locator('#leaders-mode-etat')).toHaveAttribute('aria-pressed', 'true');
    await expect(rows.first()).toContainText('Jacques Ier');
    await page.locator('#leaders-mode-gouv').click();
    await expect(page.locator('#leaders-mode-gouv')).toHaveAttribute('aria-pressed', 'true');
    await expect(rows.first()).toContainText('Robert Walpole');
    await expect(rows.last()).toContainText('Andy Burnham');
    await page.locator('#leaders-mode-etat').click();
    await expect(rows.first()).toContainText('Jacques Ier');
    await page.locator('#leaders-country').selectOption('france');
    await expect(page.locator('#leaders-modes')).toBeVisible();
    await expect(page.locator('#leaders-mode-gouv')).toHaveText('Premiers ministres');
    // La seconde ligne dit « Président », plus « Président de la République ».
    await page.locator('#leaders-mode-gouv').click();
    await expect(page.locator('#leaders-list')).toContainText('Président : Jules Grévy');
    await expect(page.locator('#leaders-list')).not.toContainText('Président de la République');
    // L'Allemagne a son bouton « Chanceliers ».
    await page.locator('#leaders-country').selectOption('allemagne');
    await expect(page.locator('#leaders-mode-gouv')).toHaveText('Chanceliers');
    await page.locator('#leaders-mode-gouv').click();
    await expect(page.locator('#leaders-list .leader-row').first()).toContainText('Otto von Bismarck');
    await expect(page.locator('#leaders-list .leader-row').first()).toContainText('Empereur : Guillaume Ier'); // la seconde ligne remplace la fonction, comme pour la France
    await expect(page.locator('#leaders-list .leader-row').last()).toContainText('Friedrich Merz');
    expect(errors).toEqual([]);
});

test('chronologie : les États-Unis proposent les vice-présidents, en couleur selon le parti', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chronologie des chefs d’État' }).click();
    const rows = page.locator('#leaders-list .leader-row');
    await page.locator('#leaders-country').selectOption('etats_unis');
    await expect(page.locator('#leaders-mode-vice')).toBeVisible();
    await expect(page.locator('#leaders-mode-gouv')).toBeHidden();
    await expect(rows.first()).toContainText('George Washington');
    await page.locator('#leaders-mode-vice').click();
    await expect(rows.first()).toContainText('John Adams');
    await expect(rows.last()).toContainText('JD Vance');
    // Le sous-texte dit sous quel président chacun a servi.
    await expect(rows.first()).toContainText('Vice-président sous George Washington');
    await expect(rows.filter({ hasText: 'Kamala Harris' })).toContainText('Vice-présidente sous Joe Biden');
    await expect(rows.filter({ hasText: 'George Clinton' })).toContainText('Vice-président sous Thomas Jefferson, puis James Madison');
    await expect(rows.filter({ hasText: 'Kamala Harris' })).toHaveCSS('background-color', 'rgb(191, 219, 254)');
    await expect(rows.filter({ hasText: 'Mike Pence' })).toHaveCSS('background-color', 'rgb(254, 202, 202)');
    await page.locator('#leaders-mode-etat').click();
    await expect(rows.first()).toContainText('George Washington');
    expect(errors).toEqual([]);
});

test('chronologie : la Chine propose les secrétaires généraux du Parti', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chronologie des chefs d’État' }).click();
    const rows = page.locator('#leaders-list .leader-row');
    await page.locator('#leaders-country').selectOption('chine');
    await expect(page.locator('#leaders-mode-parti')).toBeVisible();
    await page.locator('#leaders-mode-parti').click();
    await expect(rows.first()).toContainText('Chen Duxiu');
    await expect(rows.last()).toContainText('Xi Jinping');
    await page.locator('#leaders-mode-etat').click();
    await expect(rows.first()).toContainText('Mao Zedong');
    expect(errors).toEqual([]);
});

test('généalogie biblique : déplier une branche qui dépasse l\'écran déplace la vue vers ses enfants ; « tout déplier » ne bouge pas la vue', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Généalogie biblique' }).click();
    await page.locator('#gen-dir').click(); // vertical : les enfants descendent, la vue doit suivre vers le bas
    await page.locator('#gen-stage .gen-card[data-id="cain"] .gen-toggle').click();
    await page.waitForTimeout(700);
    const visible = await page.evaluate(() => {
        const view = document.getElementById('gen-view').getBoundingClientRect();
        const enfant = document.querySelector('#gen-stage .gen-card[data-id="henoch_cain"]');
        const r = enfant.getBoundingClientRect();
        return r.top >= view.top - 1 && r.bottom <= view.bottom + 1;
    });
    expect(visible).toBe(true);

    // « Tout déplier » ne déplace pas la vue.
    const avant = await page.evaluate(() => document.getElementById('gen-view').scrollTop);
    await page.locator('.gen-actions .btn', { hasText: 'Tout déplier' }).click();
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => document.getElementById('gen-view').scrollTop)).toBe(avant);
});

test('généalogie biblique, à l\'horizontale : déplier une branche fait défiler vers la droite jusqu\'à ses enfants', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Généalogie biblique' }).click();
    await expect(page.locator('#gen-stage.is-vertical')).toHaveCount(0);
    await page.locator('#gen-stage .gen-card[data-id="cain"] .gen-toggle').click();
    await page.waitForTimeout(700);
    const visible = await page.evaluate(() => {
        const view = document.getElementById('gen-view').getBoundingClientRect();
        const r = document.querySelector('#gen-stage .gen-card[data-id="henoch_cain"]').getBoundingClientRect();
        return r.left >= view.left - 1 && r.right <= view.right + 1;
    });
    expect(visible).toBe(true);
});

test('dictionnaire araméen : l\'onglet « Abréviations » cherche un sigle, son développé ou sa traduction, et renvoie vers le mot', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    // Onglet des mots par défaut ; le palier n'existe que pour les mots.
    await expect(page.locator('#tool-gemara-tab-words')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-tier-block')).toBeVisible();

    await page.locator('#tool-gemara-tab-abbr').click();
    await expect(page.locator('#tool-gemara-tab-abbr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-tier-block')).toBeHidden();
    const total = await page.locator('#tool-gemara-list .lex-card').count();
    expect(total).toBeGreaterThanOrEqual(30);
    await expect(page.locator('#tool-gemara-msg')).toContainText('abréviations du dictionnaire');

    // Un sigle, avec ou sans guillemet.
    await page.locator('#tool-gemara-input').fill('מט');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('מ״ט');
    await expect(page.locator('#tool-gemara-list .lex-card').first()).toContainText('quelle en est la raison');
    // Une traduction en français, expression comprise.
    await page.locator('#tool-gemara-input').fill('a fortiori');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('ק״ו');
    // Un filtre de catégorie.
    await page.locator('#tool-gemara-input').fill('');
    await choisirCategorie(page, 'droit');
    const droit = await page.locator('#tool-gemara-list .lex-card').count();
    expect(droit).toBeGreaterThan(0);
    expect(droit).toBeLessThan(total);
    await choisirCategorie(page, 'all');

    // Le renvoi vers le mot : ת״ר → תָּנוּ רַבָּנַן dans l'onglet des mots.
    await page.locator('#tool-gemara-input').fill('ת״ר');
    await page.locator('#tool-gemara-list .lex-card').first().getByRole('button', { name: /dans les mots du dictionnaire/ }).click();
    await expect(page.locator('#tool-gemara-tab-words')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('תָּנוּ רַבָּנַן');

    // Dans l'onglet des mots, un sigle propose l'onglet des abréviations.
    await page.locator('#tool-gemara-input').fill('ק״ו');
    await expect(page.locator('#tool-gemara-abbr-hint')).toBeVisible();
    await page.locator('#tool-gemara-abbr-hint').click();
    await expect(page.locator('#tool-gemara-tab-abbr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('ק״ו');

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('dictionnaire araméen : l\'onglet « Sages » cherche un maître, affiche sa fiche et suit les liens maîtres / disciples', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    await page.locator('#tool-gemara-tab-sages').click();
    await expect(page.locator('#tool-gemara-tab-sages')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-tier-block')).toBeHidden();
    await expect(page.locator('#tool-gemara-cats-label')).toHaveText('Époque et lieu');
    const total = await page.locator('#tool-gemara-list .lex-card').count();
    expect(total).toBeGreaterThanOrEqual(30);
    await expect(page.locator('#tool-gemara-msg')).toContainText('sages du dictionnaire');
    await expect(page.locator('#tool-gemara-cats option')).toHaveText(['Toutes', 'Zougot (avant les Tannaïm)', 'Tannaïm', 'Amoraïm d’Israël', 'Amoraïm de Babylonie']);

    // Français, avec une autre graphie ; hébreu sans le titre.
    await page.locator('#tool-gemara-input').fill('Akiba');
    await expect(page.locator('#tool-gemara-list .lex-card')).toHaveCount(1);
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he')).toHaveText('רַבִּי עֲקִיבָא');
    await expect(page.locator('#tool-gemara-list .lex-card')).toContainText('Tannaïm');
    await expect(page.locator('#tool-gemara-list .lex-card')).toContainText('Très cité');
    await page.locator('#tool-gemara-input').fill('אביי');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('אַבָּיֵי');

    // Les liens : de Rabbi Akiva à l'un de ses maîtres (qui a sa fiche), puis à l'un de ses disciples, puis à son propre maître.
    await page.locator('#tool-gemara-input').fill('Rabbi Akiva');
    const fiche = page.locator('#tool-gemara-list .lex-card').first();
    await expect(fiche).toContainText('Nahoum Ich Gamzou');
    await fiche.getByRole('button', { name: /Voir la fiche de Nahoum Ich Gamzou/ }).click();
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('נַחוּם אִישׁ גַּם זוּ');
    await page.locator('#tool-gemara-list .lex-card').first().getByRole('button', { name: /Voir la fiche de Rabbi Akiva/ }).click();
    await fiche.getByRole('button', { name: /Voir la fiche de Rabbi Meïr/ }).click();
    await expect(page.locator('#tool-gemara-input')).toHaveValue('Rabbi Meïr');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('רַבִּי מֵאִיר');
    await page.locator('#tool-gemara-list .lex-card').first().getByRole('button', { name: /Voir la fiche de Rabbi Akiva/ }).click();
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('רַבִּי עֲקִיבָא');

    // Le filtre par époque et lieu, puis retour à tous.
    await page.locator('#tool-gemara-input').fill('');
    await choisirCategorie(page, 'amoraim_babylonie');
    const babylone = await page.locator('#tool-gemara-list .lex-card').count();
    expect(babylone).toBeGreaterThan(0);
    expect(babylone).toBeLessThan(total);
    await expect(page.locator('#tool-gemara-list .lex-card').first()).toContainText('Amoraïm de Babylonie');
    await choisirCategorie(page, 'all');
    await expect(page.locator('#tool-gemara-list .lex-card')).toHaveCount(total);

    // Un mot de la biographie : la Michna.
    await page.locator('#tool-gemara-input').fill('michna');
    await expect(page.locator('#tool-gemara-list .lex-card', { hasText: 'Rabbi Yehouda HaNasi' }).first()).toBeVisible();

    // Revenir aux mots remet la saisie et les filtres à zéro.
    await page.locator('#tool-gemara-tab-words').click();
    await expect(page.locator('#tool-gemara-input')).toHaveValue('');
    await expect(page.locator('#tool-gemara-tier-block')).toBeVisible();
    await expect(page.locator('#tool-gemara-cats-label')).toHaveText('Catégorie');

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('dictionnaire araméen : les sigles de maîtres — un sigle mène à ses maîtres, un maître à ses sigles, un sigle ambigu les propose tous', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    await page.locator('#tool-gemara-tab-abbr').click();
    await expect(page.locator('#tool-gemara-cats option')).toContainText(['Toutes', 'Poser une question', 'Raisonner', 'Citer une source', 'Textes et références', 'Droit', 'Désigner un sage']);

    // Un sigle ordinaire de maître : une fiche, un bouton vers le maître.
    await page.locator('#tool-gemara-input').fill('ר״ע');
    const akiva = page.locator('#tool-gemara-list .lex-card').first();
    await expect(akiva.locator('.lex-he')).toHaveText('ר״ע');
    await expect(akiva).toContainText('Désigner un sage');
    await expect(akiva).not.toContainText('selon le contexte');
    await akiva.getByRole('button', { name: /Voir la fiche de Rabbi Akiva/ }).click();
    await expect(page.locator('#tool-gemara-tab-sages')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('רַבִּי עֲקִיבָא');
    // Et le chemin inverse : la fiche du maître porte son sigle, en bouton vers l'abréviation.
    await page.locator('#tool-gemara-list .lex-card').first().getByRole('button', { name: /Voir l’abréviation ר״ע/ }).click();
    await expect(page.locator('#tool-gemara-tab-abbr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('ר״ע');

    // Un sigle ambigu : « selon le contexte », et tous les maîtres possibles en boutons.
    await page.locator('#tool-gemara-input').fill('ר״י');
    const yod = page.locator('#tool-gemara-list .lex-card').first();
    await expect(yod).toContainText('selon le contexte');
    await expect(yod).toContainText('Peut désigner');
    await expect(yod.getByRole('button', { name: /Voir la fiche de/ })).toHaveCount(5);
    await yod.getByRole('button', { name: /Voir la fiche de Rabbi Yohanan/ }).click();
    await expect(page.locator('#tool-gemara-tab-sages')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('רַבִּי יוֹחָנָן');

    // Dans l'onglet des sages, un sigle ambigu propose ses candidats, et eux seuls.
    await page.locator('#tool-gemara-input').fill('ר״ח');
    await expect(page.locator('#tool-gemara-list .lex-card')).toHaveCount(3);
    await expect(page.locator('#tool-gemara-list')).toContainText('Rav Hisda');
    // Le groupe des Zougot, et les maîtres de Hillel qui ont maintenant leur fiche.
    await page.locator('#tool-gemara-input').fill('Hillel');
    const hillel = page.locator('#tool-gemara-list .lex-card').first();
    await hillel.getByRole('button', { name: /Voir la fiche de Chémaya/ }).click();
    await expect(page.locator('#tool-gemara-list .lex-card').first()).toContainText('Zougot (avant les Tannaïm)');

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('dictionnaire araméen : le filtre de catégorie est une liste déroulante rangée par fonction et par traité', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    const liste = page.locator('#tool-gemara-cats');
    const total = await page.locator('#tool-gemara-list .lex-card').count();

    // Une liste étiquetée, sur « Toutes » au départ, avec un groupe par fonction et un groupe par traité.
    await expect(page.locator('#tool-gemara-cats-label')).toHaveText('Catégorie');
    await expect(liste).toHaveValue('all');
    await expect(liste.locator('optgroup')).toHaveCount(3);
    expect(await liste.locator('optgroup').evaluateAll(g => g.map(x => x.label))).toEqual(['Par fonction', 'Par traité', 'Par thème']);
    const traite = await page.evaluate(() => GemaraCore.TREATISE_CATEGORIES.length);
    const theme = await page.evaluate(() => GemaraCore.THEME_CATEGORIES.length);
    const fonction = await page.evaluate(() => GemaraCore.FUNCTION_CATEGORIES.length);
    await expect(liste.locator('option')).toHaveCount(1 + fonction + traite + theme);
    await expect(liste.locator('optgroup').nth(0).locator('option')).toHaveCount(fonction);
    await expect(liste.locator('optgroup').nth(1).locator('option')).toHaveCount(traite);
    await expect(liste.locator('optgroup').nth(1).locator('option').first()).toHaveText('Berakhot (prière et bénédictions)');
    await expect(liste.locator('optgroup').nth(2).locator('option')).toHaveText(['Zeraïm (agriculture, dîmes, Terre d’Israël)', 'Kodachim (sacrifices, abattage, Temple)', 'Taharot (pureté et impureté)']);

    // Choisir un traité filtre les résultats ; « Toutes » les rétablit.
    await choisirCategorie(page, 'chabbat');
    const chabbat = await page.locator('#tool-gemara-list .lex-card').count();
    expect(chabbat).toBeGreaterThan(10);
    expect(chabbat).toBeLessThan(total);
    await expect(page.locator('#tool-gemara-list .lex-card .lex-pos').first()).toHaveText('Chabbat');
    await choisirCategorie(page, 'all');
    await expect(page.locator('#tool-gemara-list .lex-card')).toHaveCount(total);

    // Les onglets des abréviations et des sages ont la même liste, sans groupes ; changer d'onglet la remet sur « Toutes ».
    await choisirCategorie(page, 'chabbat');
    await page.locator('#tool-gemara-tab-abbr').click();
    await expect(liste).toHaveValue('all');
    await expect(liste.locator('optgroup')).toHaveCount(0);

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('dictionnaire araméen : une forme conjuguée absente du dictionnaire mène à sa racine, annoncée comme une hypothèse', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    const message = page.locator('#tool-gemara-msg');
    const cartes = page.locator('#tool-gemara-list .lex-card');

    // « אזלתיה » (tu l'as suivi) n'est écrit dans aucune entrée : le mot de la racine אזל est proposé, avec l'avertissement.
    await page.locator('#tool-gemara-input').fill('אזלתיה');
    await expect(message).toContainText('hypothèse');
    await expect(message).toContainText('racine');
    await expect(cartes.first().locator('.lex-head .lex-he')).toHaveText('אֲזַל');

    // Un futur de racine faible : « ניכולו » (qu'ils mangent) mène à אֲכַל.
    await page.locator('#tool-gemara-input').fill('ניכולו');
    await expect(cartes.first().locator('.lex-head .lex-he')).toHaveText('אֲכַל');
    await expect(message).toContainText('hypothèse');

    // Un mot qui existe, lui, ne passe jamais par l'hypothèse.
    await page.locator('#tool-gemara-input').fill('דינא');
    await expect(message).not.toContainText('hypothèse');

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('dictionnaire araméen : un verbe courant a sa grille de conjugaison, repliée, en consonnes seules', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    await page.locator('#tool-gemara-input').fill('אזל');
    const carte = page.locator('#tool-gemara-list .lex-card').first();
    await expect(carte.locator('.lex-he').first()).toHaveText('אֲזַל');
    const grille = carte.locator('details.gemara-conj');
    await expect(grille).toHaveCount(1);

    // Repliée par défaut ; dépliée, elle donne les douze cases, avec l'avertissement.
    await expect(grille.locator('table')).toBeHidden();
    await grille.locator('summary').click();
    await expect(grille.locator('table')).toBeVisible();
    await expect(grille.locator('tr')).toHaveCount(12);
    await expect(grille).toContainText('sans voyelles');
    await expect(grille.locator('tr', { hasText: 'Futur' }).locator('td')).toHaveText('ניזיל');
    await expect(grille.locator('tr', { hasText: 'Impératif' }).locator('td')).toHaveText('זיל');
    await expect(grille.locator('tr', { hasText: 'Infinitif' }).locator('td')).toHaveText('למיזל');

    // Une écriture de la grille mène au verbe ; un verbe sans grille n'en montre pas.
    await page.locator('#tool-gemara-input').fill('ניזיל');
    await expect(page.locator('#tool-gemara-list .lex-card').first().locator('.lex-he').first()).toHaveText('אֲזַל');
    await page.locator('#tool-gemara-input').fill('נסב');
    await expect(page.locator('#tool-gemara-list .lex-card').first().locator('details.gemara-conj')).toHaveCount(0);

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('citations : recherche, filtre de fiabilité, tranches, fiche, lien vers la carte de naissance', async ({ page }) => {
    await ouvrir(page, 'Citations');
    expect(await visibleScreen(page)).toBe('screen-tool-citations');
    const items = page.locator('#cit-list .cit-item');
    await expect(items.first()).toBeVisible();
    const total = await page.evaluate(() => citData.length);
    expect(total).toBeGreaterThanOrEqual(100);
    // Une première tranche seulement, puis « Voir plus ».
    await expect(items).toHaveCount(30);
    await expect(page.locator('#cit-status')).toHaveText(`${total} citations`);
    await expect(page.locator('#cit-more')).toBeVisible();
    await page.locator('#cit-more').click();
    await expect(items).toHaveCount(60);

    await page.locator('#cit-search').fill('descartes');
    await expect(items).toHaveCount(2);
    await expect(page.locator('#cit-status')).toContainText(`2 sur ${total}`);
    await expect(page.locator('#cit-more')).toBeHidden();
    await page.locator('#cit-search').fill('');

    await page.locator('#cit-reliability').selectOption('apocryphe');
    expect(await items.count()).toBeGreaterThanOrEqual(3);
    await expect(items.locator('.cit-badge-apocryphe')).toHaveCount(await items.count());
    await page.locator('#cit-reliability').selectOption('all');

    await page.locator('#cit-era').selectOption('avant500');
    await expect(items.first()).toContainText('Hammurabi');
    await page.locator('#cit-era').selectOption('all');

    await page.locator('#cit-search').fill('je pense donc');
    await items.first().click();
    expect(await visibleScreen(page)).toBe('screen-tool-citation');
    await expect(page.locator('#cit-card-author')).toHaveText('René Descartes');
    await expect(page.locator('#cit-card-body .cit-quote')).toContainText('Je pense, donc je suis.');
    await expect(page.locator('#cit-card-body')).toContainText('Discours de la méthode');
    await page.getByRole('button', { name: 'Naissance de René Descartes' }).click();
    await expect(page.locator('#modal-titre')).toHaveText('Naissance de René Descartes');
    await page.evaluate(() => closeModal());
    await page.locator('#screen-tool-citation .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-citations');
    await page.locator('#screen-tool-citations .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('citations : une phrase apocryphe le dit sur sa fiche, sans lien quand l\'auteur n\'a pas de carte', async ({ page }) => {
    await ouvrir(page, 'Citations');
    await page.locator('#cit-search').fill('brioche');
    await page.locator('#cit-list .cit-item').first().click();
    await expect(page.locator('#cit-card-body .cit-status-apocryphe')).toContainText('Apocryphe');
    await expect(page.locator('#cit-card-body')).toContainText('Pourquoi ce statut');
    await expect(page.locator('#cit-card-body .cit-links')).toHaveCount(0);
});

test('Les dix épreuves d\'Abraham : les deux avis dans le menu, chacun numéroté de 1 à 10', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Commandements et principes' }).click();
    await page.locator('#tool-commandments-tab-epreuves').click();
    await expect(page.locator('#tool-commandments-tab-epreuves')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(20);
    await expect(page.locator('#tool-commandments-theme-epreuves option')).toHaveCount(3); // 2 avis + l'invite
    await page.locator('#tool-commandments-theme-epreuves').selectOption({ label: 'Avot de Rabbi Natan 33' });
    await expect(page.locator('#cmd-group-epreuves-arn')).toBeInViewport();
    await expect(page.locator('#cmd-group-epreuves-arn .cmd-item').first()).toContainText('Lekh lekha, première épreuve');
    await expect(page.locator('.cmd-nav-btn')).toHaveCount(2); // « précédent » et « 5 méguilot »
});

test('mesures : le bouton A / א passe les noms d\'unités et des avis en hébreu, dans les trois domaines', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Poids et mesures bibliques' }).click();
    await page.locator('#measures-lang-he').click();
    await expect(page.locator('#measures-lang-he')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-measures-unit option').first()).toHaveText('אצבע');
    await expect(page.locator('.measures-converter .tool-history-chips button').first()).toHaveText('הרב אברהם חיים נאה');
    await page.locator('#tool-measures-tab-money').click();
    await expect(page.locator('.measures-converter .tool-history-chips button')).toHaveCount(3);
    await expect(page.locator('#tool-measures-opinion-label')).toHaveText('משקל הסלע');
    await expect(page.locator('.measures-converter')).toHaveCSS('direction', 'rtl');
    // Les lignes de résultats : le nom à droite, la valeur à gauche.
    const ligneRtl = page.locator('#tool-measures-rows-modern .tool-row').first().locator('.tool-row-head');
    expect(await ligneRtl.evaluate(el => getComputedStyle(el).flexDirection)).toBe('row');
    const nomX = await page.locator('#tool-measures-rows-modern .tool-row').first().locator('strong').evaluate(el => el.getBoundingClientRect().left);
    const valX = await page.locator('#tool-measures-rows-modern .tool-row').first().locator('.tool-row-value').evaluate(el => el.getBoundingClientRect().left);
    expect(nomX).toBeGreaterThan(valX);
    await page.locator('#measures-lang-fr').click();
    await expect(page.locator('#tool-measures-opinion-label')).toHaveText("Poids de la sela (argent)");
});

test('superficies : le beit seah vaut 576 m² avec Rav Naé, et l\'onglet propose les trois avis', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#tab-atelier').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Poids et mesures bibliques' }).click();
    await page.locator('#tool-measures-tab-surfaces').click();
    await expect(page.locator('#tool-measures-tab-surfaces')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.measures-converter .tool-history-chips button')).toHaveCount(3);
    await expect(page.locator('#tool-measures-rows .tool-row', { hasText: 'Mètre carré' }).locator('.tool-row-value')).toHaveText('≈ 576');
    await page.locator('.measures-converter .tool-history-chips button', { hasText: 'Hazon' }).click();
    await expect(page.locator('#tool-measures-rows .tool-row', { hasText: 'Mètre carré' }).locator('.tool-row-value')).toHaveText('≈ 829,4');
    await expect(page.locator('.measures-lesson .measures-table')).toBeVisible();
});

test('« Ce jour-là dans l\'histoire » : dans le groupe Calendriers, un jour se choisit et affiche ses faits, phare en tête', async ({ page }) => {
    await ouvrir(page, 'Ce jour-là');
    expect(await visibleScreen(page)).toBe('screen-tool-onthisday');
    await page.selectOption('#otd-month', '7');
    await page.selectOption('#otd-day', '14');
    await expect(page.locator('#otd-title')).toHaveText('14 juillet');
    await expect(page.locator('#otd-list .onthisday-entry-title').first()).toHaveText('Prise de la Bastille');
    await expect(page.locator('#otd-list .onthisday-entry.is-phare')).toHaveCount(1);
    await page.selectOption('#otd-month', '2');
    await expect(page.locator('#otd-day option')).toHaveCount(29);
    await page.selectOption('#otd-day', '29');
    await expect(page.locator('#otd-list .onthisday-julian')).toHaveCount(1);
    await page.locator('#screen-tool-onthisday .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('atlas des écritures : la recherche par écriture, langue ou pays donne la fiche (texte dans sa graphie, sens d\'écriture, époque) et les événements de l\'app', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Atlas des écritures');
    expect(await visibleScreen(page)).toBe('screen-tool-writing');
    await page.waitForFunction(() => typeof writingData !== 'undefined' && writingData !== null);
    await expect(page.locator('#tool-writing-fiche')).toContainText('Touchez un pays coloré');
    await expect(page.locator('#tool-writing-legend li')).toHaveCount(7);   // six types, et « Plusieurs écritures » (l'Inde, le Sri Lanka)
    // le bouton « ? » explique les six types, avec des exemples qu'on peut toucher
    await expect(page.locator('#tool-writing-types')).toBeHidden();
    await page.locator('#tool-writing-help').click();
    await expect(page.locator('#tool-writing-help')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#tool-writing-types .tool-writing-type')).toHaveCount(6);
    await expect(page.locator('#tool-writing-types')).toContainText('Seules les consonnes sont écrites');
    await page.locator('#tool-writing-types .tool-writing-example', { hasText: 'Alphabet hébraïque' }).click();
    await expect(page.locator('#tool-writing-fiche .tool-countries-name')).toHaveText('Alphabet hébraïque');
    await page.locator('#tool-writing-help').click();
    await expect(page.locator('#tool-writing-types')).toBeHidden();
    // par langue : « russe » trouve le cyrillique
    await page.locator('#tool-writing-input').fill('russe');
    await page.locator('.tool-writing-hit', { hasText: 'Alphabet cyrillique' }).click();
    const fiche = page.locator('#tool-writing-fiche');
    await expect(fiche.locator('.tool-countries-name')).toHaveText('Alphabet cyrillique');
    // la carte reste à l'écran (la fiche est dessous, on descend pour la lire)
    await expect(page.locator('#tool-writing-map')).toBeInViewport();
    await expect(page.locator('#tool-writing-fiche')).not.toBeInViewport({ ratio: 0.5 });
    await expect(fiche.locator('.tool-countries-badge')).toContainText('Alphabet · vers 890 · Actif');
    await expect(fiche.locator('.tool-writing-sample')).toContainText('Все люди рождаются свободными');
    await expect(fiche.locator('.tool-writing-sample')).toHaveAttribute('lang', 'ru');
    await expect(fiche).toContainText('Vse lyudi');
    // la langue de l'exemple est dite, avec ← Langue → pour découvrir les autres (pas de flèche gauche sur la première)
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('Russe');
    await expect(fiche.locator('.tool-writing-arrow').first()).toBeHidden();
    await fiche.locator('.tool-writing-arrow').last().click();
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('Ukrainien');
    await expect(fiche.locator('.tool-writing-sample')).toHaveAttribute('lang', 'uk');
    await expect(fiche.locator('.tool-writing-sample')).toContainText('Всі люди народжуються');
    await expect(fiche.locator('.tool-writing-arrow').first()).toBeVisible();
    await fiche.locator('.tool-writing-arrow').first().click();
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('Russe');
    await fiche.locator('.tool-writing-arrow').last().click();
    await fiche.locator('.tool-writing-arrow').last().click();
    await fiche.locator('.tool-writing-arrow').last().click();
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('Serbe');
    await expect(fiche.locator('.tool-writing-arrow').last()).toBeHidden();   // plus de langue à droite
    await expect(fiche).toContainText('Tous les êtres humains naissent libres');
    // retoucher l'écriture déjà choisie sur la carte ne recadre rien et ne reconstruit pas la fiche (la carte tremblait)
    await page.waitForFunction(() => !writingMap.isMoving());
    const before = await page.evaluate(() => ({ z: writingMap.getZoom(), c: writingMap.getCenter() }));
    await page.evaluate(() => { window.__fiche = document.querySelector('#tool-writing-fiche .tool-countries-name'); toolWritingSelect('cyrillique', { fromMap: true }); });
    expect(await page.evaluate(() => writingMap.isMoving())).toBe(false);
    expect(await page.evaluate(() => ({ z: writingMap.getZoom(), c: writingMap.getCenter() }))).toEqual(before);
    expect(await page.evaluate(() => window.__fiche === document.querySelector('#tool-writing-fiche .tool-countries-name'))).toBe(true);
    // le menu suit la sélection
    await expect(page.locator('#tool-writing-select')).toHaveValue('cyrillique');
    // par pays, sans accent : « coree » trouve le hangeul ; puis une écriture qui va de droite à gauche
    await page.locator('#tool-writing-input').fill('coree');
    await page.locator('.tool-writing-hit', { hasText: 'Hangeul' }).click();
    await expect(fiche.locator('.tool-countries-name')).toContainText('Hangeul');
    await page.locator('#tool-writing-select').selectOption('hebreu');
    await expect(fiche.locator('.tool-writing-sample')).toHaveAttribute('dir', 'rtl');
    await expect(fiche).toContainText('Jérusalem');
    // les événements de l'app situés en Israël depuis l'apparition de l'écriture (vers 500 av. J.-C.)
    await expect(fiche.locator('.tool-countries-event').first()).toBeVisible({ timeout: 30_000 });
    expect(await fiche.locator('.tool-countries-event').count()).toBeLessThanOrEqual(10);
    // une écriture historique, dessinée à la main : la fiche donne la fourchette
    await page.locator('#tool-writing-select').selectOption('lineaire_b');
    await expect(fiche.locator('.tool-countries-badge')).toContainText('Syllabaire · vers 1450 av. J.-C. – 1200 av. J.-C. · Historique');
    await page.locator('#screen-tool-writing .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('quiz des écritures : le bouton de la fiche ouvre le menu ; texte → nom, carte du berceau, classement par ancienneté ; retour à la fiche', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Atlas des écritures');
    await page.waitForFunction(() => typeof writingData !== 'undefined' && writingData !== null);
    await page.locator('#tool-writing-select').selectOption('arabe');
    await page.locator('#tool-writing-fiche .tool-writing-play').click();
    expect(await visibleScreen(page)).toBe('screen-writingquiz');
    await expect(page.locator('#wq-menu .btn')).toHaveText(['Quelle est cette écriture ?', 'Où est née cette écriture ?', 'Classer par ancienneté']);
    await expect(page.locator('#wq-scope .geoquiz-chip')).toHaveText(['Toutes', 'Actuelles', 'Historiques']);

    // 1. un texte, quatre noms ; la correction dit le nom, le type et le berceau
    await page.locator('#wq-menu .btn').nth(0).click();
    await expect(page.locator('#wq-ask')).toHaveText('De quelle écriture est ce texte ?');
    await expect(page.locator('#wq-sample')).toBeVisible();
    await expect(page.locator('#wq-options .quiz-option')).toHaveCount(4);
    await page.locator('#wq-options .quiz-option').first().click();
    await expect(page.locator('#wq-feedback')).toContainText(/Bonne réponse|Raté/);
    await expect(page.locator('#wq-reveal')).toBeVisible();
    await page.locator('#wq-next').click();
    await expect(page.locator('#wq-progress')).toHaveText('Question 2 sur 10');
    // « Retour » ramène au menu, puis à la fiche de l'Atlas
    await page.locator('#screen-writingquiz .back-btn').click();
    await expect(page.locator('#wq-menu')).toBeVisible();

    // 2. la carte muette : un clic donne les points selon la distance, et dévoile le berceau
    await page.locator('#wq-menu .btn').nth(1).click();
    await page.waitForFunction(() => wqMapReady === true);
    await expect(page.locator('#wq-map-wrap')).toBeVisible();
    await page.evaluate(() => wqTap(0, 0));
    await expect(page.locator('#wq-feedback')).toContainText('km de');
    await expect(page.locator('#wq-next')).toBeVisible();
    await page.locator('#screen-writingquiz .back-btn').click();

    // 3. classer quatre écritures : les quatre choix, puis la correction avec les dates
    await page.locator('#wq-menu .btn').nth(2).click();
    await expect(page.locator('#wq-options .quiz-option')).toHaveCount(4);
    for (let i = 0; i < 4; i++) await page.locator('#wq-options .quiz-option:not(:disabled)').first().click();
    await expect(page.locator('#wq-feedback')).toContainText('bien placée(s)');
    // chaque carte est verte (bon rang) ou rouge (mauvais rang), comme « Remise en ordre »
    await expect(page.locator('#wq-options .quiz-option.correct, #wq-options .quiz-option.wrong')).toHaveCount(4);
    await expect(page.locator('#wq-feedback')).toContainText('L\'ordre était');
    await page.locator('#screen-writingquiz .back-btn').click();
    await page.locator('#screen-writingquiz .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-writing');
});

test('atlas des écritures : l\'Inde a plusieurs écritures : on les choisit dans une liste ; le latin se lit en plusieurs langues, l\'écriture arabe s\'ouvre sur l\'ourdou depuis l\'Inde', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    await ouvrir(page, 'Atlas des écritures');
    await page.waitForFunction(() => typeof writingData !== 'undefined' && writingData !== null && writingMapReady === true);
    // un vrai toucher sur l'Inde, qui n'est pas grisée : elle est violet-gris, « plusieurs écritures » (la carte doit avoir fini de s'installer : sous charge, le point visé bougeait)
    await page.waitForFunction(() => !writingMap.isMoving() && writingMap.loaded());
    await page.locator('#tool-writing-map').scrollIntoViewIfNeeded();
    const box = await page.locator('#tool-writing-map').boundingBox();
    const pt = await page.evaluate(() => { const p = writingMap.project([78, 22]); return { x: p.x, y: p.y }; });
    await page.mouse.click(box.x + pt.x, box.y + pt.y);
    const fiche = page.locator('#tool-writing-fiche');
    await expect(fiche.locator('.tool-countries-name')).toHaveText('Inde');
    await expect(fiche.locator('.tool-countries-badge')).toContainText('9 écritures en usage');
    await expect(fiche.locator('.tool-writing-choice')).toHaveCount(9);
    await expect(fiche.locator('.tool-writing-choice', { hasText: 'Ourdou' })).toHaveCount(1);
    await fiche.locator('.tool-writing-choice', { hasText: 'kannada' }).click();
    await expect(fiche.locator('.tool-countries-name')).toHaveText('Écriture kannada');
    await expect(fiche.locator('.tool-writing-sample')).toHaveAttribute('lang', 'kn');
    // l'écriture arabe, depuis l'Inde : l'exemple est en ourdou
    await page.evaluate(() => toolWritingSelectShared('IND'));
    await fiche.locator('.tool-writing-choice', { hasText: 'Ourdou' }).click();
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('Ourdou');
    await expect(fiche.locator('.tool-writing-sample')).toHaveAttribute('lang', 'ur');
    await expect(fiche.locator('.tool-writing-sample')).toHaveAttribute('dir', 'rtl');
    // le Sri Lanka : cingalais et tamoul
    await page.evaluate(() => toolWritingSelectShared('LKA'));
    await expect(fiche.locator('.tool-writing-choice')).toHaveCount(2);
    // le latin : douze langues, l'espagnol d'abord, le vietnamien n'est plus qu'un exemple parmi d'autres
    await page.locator('#tool-writing-select').selectOption('latin');
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('Espagnol');
    await expect(fiche.locator('.tool-writing-lang-name')).toContainText('1/12');
    await expect(fiche.locator('.tool-writing-arrow').first()).toBeHidden();
});

