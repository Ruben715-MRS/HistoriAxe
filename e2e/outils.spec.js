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
    await page.locator('#btn-tools').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    await page.locator('#screen-tools .arcade-card', { hasText: texte }).click();
}

test('l\'Atelier s\'ouvre depuis les catégories, range ses entrées en groupes (profil « Culture générale » : sans « Jeux et exploration ») et revient', async ({ page }) => {
    await page.locator('#btn-tools').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    await expect(page.locator('#screen-tools .arcade-card:visible')).toHaveCount(37);
    await expect(page.locator('#screen-tools .header-title')).toHaveText('Atelier');
    await expect(page.locator('#screen-tools .tools-group:visible')).toHaveCount(6);
    await expect(page.locator('#screen-tools .tools-group:visible .modes-group-title')).toHaveText(['Lire', 'Convertir et calculer', 'Calendriers', 'Repères', 'Cartes', 'Bible et tradition']);
    await expect(page.locator('#screen-tools .tools-group').nth(0).locator('.arcade-card')).toHaveCount(1);
    await expect(page.locator('#screen-tools .tools-group').nth(1).locator('.arcade-card')).toHaveCount(4);
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card')).toHaveCount(21);
    // L'ordre : les personnes, les lieux, les mesures, les offrandes (du concret), puis trois sections purement littéraires : les textes, le dictionnaire, la guématria (le dictionnaire avant la guématria, vers laquelle il renvoie).
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card strong')).toHaveText(['Généalogie biblique', 'Chaîne de transmission', 'Bibliothèque juive', 'Hassidout', 'Pur et impur : animaux et aliments', 'Statuts et unions', 'Cartes bibliques', 'Poids et mesures bibliques', 'Offrandes et sacrifices', 'Tsaraat : la plaie biblique', 'Textes essentiels : synthèses', 'Calendrier hébraïque et fêtes', 'Zmanim : horaires du jour', 'Boussole du Kotel', 'Siddour séfarade', 'Michkan et Mikdash', 'Dictionnaire français – hébreu', 'Dictionnaire français – araméen (Guémara)', 'Guématria', 'Torah : le rouleau', 'Tanakh : les livres']);
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card', { hasText: 'Poids et mesures bibliques' })).toHaveCount(1);
    await expect(page.locator('#screen-tools .tools-group').nth(5).locator('.arcade-card', { hasText: 'Généalogie biblique' })).toHaveCount(1);
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chiffres romains' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-roman');
    await page.locator('#screen-tool-roman .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    await page.locator('#screen-tools .back-btn').click();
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

test('cartes bibliques : sept cartes, des vues, des lieux avec leur verset, et la poursuite d\'Abraham en deux versions', async ({ page }) => {
    await ouvrir(page, 'Cartes bibliques');
    expect(await visibleScreen(page)).toBe('screen-tool-biblical');
    const menu = page.locator('#tool-biblical-select');
    await expect(menu.locator('option')).toHaveCount(7);
    expect(await page.locator('#screen-tool-biblical').innerText()).not.toContain('tools.');
    // Abraham : deux vues, quatre autels, une note par lieu
    await expect(page.locator('#tool-biblical-views .tool-history-chip')).toHaveCount(2);
    await page.locator('#tool-biblical-views [data-view="canaan"]').click();
    await expect(page.locator('.bib-pin.bib-altar, .bib-flame')).toHaveCount(4, { timeout: 20_000 });
    await page.locator('.bib-pin[data-place="chekhem"]').click();
    await expect(page.locator('.bib-popup')).toContainText('Genèse 12,6-7');
    // la guerre des rois : deux versions de la poursuite, un seul Dan à la fois
    await menu.selectOption('guerre');
    await expect(page.locator('#tool-biblical-fiche')).toContainText('Genèse 14');
    await expect(page.locator('.bib-pin[data-place="dan"]')).toHaveCount(1);
    await expect(page.locator('.bib-pin[data-place="dan2"]')).toHaveCount(0);
    await page.locator('#tool-biblical-variants [data-variant="v2"]').click();
    await expect(page.locator('.bib-pin[data-place="dan"]')).toHaveCount(0);
    await expect(page.locator('.bib-pin[data-place="dan2"]')).toHaveCount(1);
    // les quarante-deux étapes : la liste des lieux ouvre la note, la chronologie des quarante années est dans la fiche
    await menu.selectOption('desert');
    await expect(page.locator('#tool-biblical-views .tool-history-chip')).toHaveCount(3);
    await expect(page.locator('.bib-timeline')).toContainText('Entrée en Erets Israël');
    await page.locator('#tool-biblical-fiche summary').click();
    await page.locator('#tool-biblical-fiche [data-place="mont-hor"]').click();
    await expect(page.locator('.bib-popup')).toContainText('Aaron y meurt');
    // le partage par tribu : treize zones, et la seconde carte ajoute Dan au nord
    await menu.selectOption('tribus');
    await expect(page.locator('.bib-pin[data-place="dan-nord"]')).toHaveCount(0);
    await page.locator('#tool-biblical-variants [data-variant="dan"]').click();
    await expect(page.locator('.bib-pin[data-place="dan-nord"]')).toHaveCount(1);
    // Guerizim et Ebal
    await menu.selectOption('ebal');
    await expect(page.locator('#tool-biblical-fiche')).toContainText('Sur le mont Ebal');
    // les royaumes vers 830 : la carte de la source (ses couleurs, ses capitales en étoile), sans les pays actuels, avec le crédit
    await menu.selectOption('royaumes');
    await expect(page.locator('#tool-biblical-map.bib-atlas')).toHaveCount(1);
    await expect(page.locator('.bib-pin.bib-city.is-capital')).toHaveCount(5);
    await expect(page.locator('.bib-pin[data-place="israel-r"]')).toContainText('ROYAUME');
    await expect(page.locator('#tool-biblical-fiche')).toContainText('CC BY-SA 4.0');
    await page.locator('.bib-pin[data-place="jerusalem"]').click();
    await expect(page.locator('.bib-popup')).toContainText('2 Rois 12,5-17');
    // et le fond habituel revient sur les autres cartes
    await menu.selectOption('abraham');
    await expect(page.locator('#tool-biblical-map.bib-atlas')).toHaveCount(0);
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

test('généalogie biblique : un arbre, hommes en bleu et femmes en rose, bascule français / hébreu, repli et recherche', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Généalogie biblique' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-genealogy');
    // Ni titre ni consigne à l'écran (la place revient à l'arbre) ; ils restent pour les lecteurs d'écran.
    for (const sel of ['#screen-tool-genealogy .header-title', '#screen-tool-genealogy .modes-header-subtitle']) {
        const boite = await page.locator(sel).boundingBox();
        expect(boite.width).toBeLessThanOrEqual(2);
        expect(boite.height).toBeLessThanOrEqual(2);
    }
    await expect(page.locator('#screen-tool-genealogy .header-title')).toHaveText('Généalogie biblique');
    await expect(page.locator('#gen-search')).toBeVisible();
    // À l'ouverture : Adam et ses trois fils, les autres branches repliées.
    await expect(page.locator('#gen-stage .gen-card')).toHaveCount(4);
    await expect(page.locator('#gen-stage .gen-card[data-id="seth"]')).toHaveCount(1);
    await page.locator('.gen-actions .btn', { hasText: 'Tout déplier' }).click();
    await expect(page.locator('#gen-stage .gen-card')).toHaveCount(await page.evaluate(() => Object.keys(GenealogyCore.layout({}, () => 40).nodes).length));
    await expect(page.locator('#gen-stage .gen-card[data-id="josue"] .gen-name')).toHaveText('Josué');
    // À la souris, glisser (bouton maintenu) fait défiler l'arbre sans replier ni déplier une branche.
    const genBox = await page.locator('#gen-view').boundingBox();
    const genCards = await page.locator('#gen-stage .gen-card').count();
    const genPos0 = await page.locator('#gen-view').evaluate(el => el.scrollLeft + el.scrollTop);
    await page.mouse.move(genBox.x + genBox.width - 60, genBox.y + genBox.height - 60);
    await page.mouse.down();
    await page.mouse.move(genBox.x + genBox.width - 200, genBox.y + genBox.height - 200, { steps: 6 });
    await page.mouse.up();
    expect(await page.locator('#gen-view').evaluate(el => el.scrollLeft + el.scrollTop)).toBeGreaterThan(genPos0 + 50);
    await expect(page.locator('#gen-stage .gen-card')).toHaveCount(genCards);
    // Sur téléphone en portrait, l'arbre s'ouvre à l'horizontale (on lit de gauche à droite).
    await expect(page.locator('#gen-stage.is-vertical')).toHaveCount(0);
    await page.locator('#gen-dir').click();
    // En vertical : Adam en haut, Caïn et Seth plus bas.
    await expect(page.locator('#gen-stage.is-vertical')).toHaveCount(1);
    expect(await page.locator('#gen-stage .gen-card[data-id="adam"]').evaluate(el => el.offsetTop)).toBeLessThan(await page.locator('#gen-stage .gen-card[data-id="cain"]').evaluate(el => el.offsetTop));
    await page.locator('#gen-dir').click();
    await expect(page.locator('#gen-stage.is-vertical')).toHaveCount(0);
    await page.locator('#gen-dir').click();
    await expect(page.locator('#gen-lang-fr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#gen-stage .gen-card[data-id="adam"] .gen-name')).toHaveText('Adam');
    const bg = id => page.locator(`#gen-stage .gen-card[data-id="${id}"]`).evaluate(el => getComputedStyle(el).backgroundColor);
    expect(await bg('adam')).toBe('rgb(219, 234, 254)');
    expect(await bg('naama')).toBe('rgb(252, 231, 243)');
    await page.locator('#gen-lang-he').click();
    await expect(page.locator('#gen-lang-he')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#gen-stage .gen-card[data-id="adam"] .gen-name')).toHaveText('אדם');
    await page.locator('#gen-lang-fr').click();
    // Replier Noé cache ses descendants.
    await page.locator('#gen-stage .gen-card[data-id="noe"] .gen-toggle').click();
    await expect(page.locator('#gen-stage .gen-card[data-id="sem"]')).toHaveCount(0);
    await page.locator('#gen-search').fill('moise');
    await page.locator('.gen-result', { hasText: 'Moïse' }).click();
    await expect(page.locator('#gen-stage .gen-card.is-focus .gen-name')).toHaveText('Moïse');
    // Tsippora, mariée à Moïse, porte le nom de son mari dans sa carte (encadré bleu).
    await expect(page.locator('#gen-stage .gen-card[data-id="tsippora"] .gen-spouse.is-man')).toContainText('Moïse');
    await page.locator('#screen-tool-genealogy .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    expect(errors).toEqual([]);
});

test('chaîne de transmission (Pirké Avot) : de Moïse à Rabbi Yehouda HaNasi, chaîne mise en valeur, fiche, bascule français / hébreu', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chaîne de transmission' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    expect(await page.locator('#screen-tool-transmission').innerText()).not.toContain('tools.');
    await expect(page.locator('#tr-stage .tr-card')).toHaveCount(await page.evaluate(() => TransmissionCore.SAGES.filter(p => !p.hass && !p.med).length));
    await expect(page.locator('#tr-stage .tr-card[data-id="moche"] .tr-name')).toHaveText('Moïse');
    // Rien n'est collé en bas de l'écran tant qu'aucun maître n'est choisi : la fiche est une feuille flottante.
    await expect(page.locator('#tr-info')).toBeHidden();
    // L'œil masque ou montre les noms des groupes (la légende) ; le choix est gardé.
    const ouvert = (await page.locator('#tr-eye-btn').getAttribute('aria-pressed')) === 'true';
    await expect(page.locator('#tr-legend')).toBeVisible({ visible: ouvert });
    await page.locator('#tr-eye-btn').click();
    await expect(page.locator('#tr-eye-btn')).toHaveAttribute('aria-pressed', ouvert ? 'false' : 'true');
    await expect(page.locator('#tr-legend')).toBeVisible({ visible: !ouvert });
    expect(await page.evaluate(() => localStorage.getItem('transmissionLegend'))).toBe(ouvert ? 'hidden' : 'shown');
    await page.locator('#tr-eye-btn').click();
    await expect(page.locator('#tr-legend')).toBeVisible({ visible: ouvert });
    // La fiche se ferme par « × » (le maître reste trouvé, mais rien n'est plus choisi).
    await page.locator('#tr-search').fill('hillel');
    await page.locator('#tr-results .gen-result').first().click();
    await expect(page.locator('#tr-info')).toBeVisible();
    await page.locator('#tr-info .tr-info-close').click();
    await expect(page.locator('#tr-info')).toBeHidden();
    await expect(page.locator('#tr-stage .tr-card.is-focus')).toHaveCount(0);
    // Le bouton « ? » explique les signes, les lignes et les groupes ; il se ferme par « × » ou Échap.
    await expect(page.locator('#tr-help')).toBeHidden();
    await page.locator('#tr-help-btn').click();
    await expect(page.locator('#tr-help')).toBeVisible();
    await expect(page.locator('#tr-help-btn')).toHaveAttribute('aria-expanded', 'true');
    for (const mot of ['Nassi', 'Av Beth Din', 'Trait discontinu', 'Zougot', 'Tannaïm', 'Du Sinaï à la Grande Assemblée']) await expect(page.locator('#tr-help')).toContainText(mot);
    expect(await page.locator('#tr-help').innerText()).not.toContain('tools.');
    await page.locator('#tr-help .tr-help-close').click();
    await expect(page.locator('#tr-help')).toBeHidden();
    await page.locator('#tr-help-btn').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#tr-help')).toBeHidden();
    // À la souris, glisser (bouton maintenu) fait défiler la carte ; un glissement ne choisit pas la carte survolée, un simple clic oui.
    const box = await page.locator('#tr-view').boundingBox();
    const view = page.locator('#tr-view');
    const top0 = await view.evaluate(el => el.scrollTop);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 40);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 140, { steps: 6 });
    await page.mouse.up();
    expect(await view.evaluate(el => el.scrollTop)).toBeGreaterThan(top0 + 50);
    await expect(page.locator('#tr-stage .tr-card.is-focus')).toHaveCount(0);
    await page.locator('#tr-stage .tr-card[data-id="moche"]').evaluate(el => el.scrollIntoView({ block: 'center', inline: 'center' }));
    await page.locator('#tr-stage .tr-card[data-id="moche"]').click();
    await expect(page.locator('#tr-stage .tr-card.is-focus .tr-name')).toHaveText('Moïse');
    await page.locator('#tr-info .btn', { hasText: 'Tout afficher' }).click();
    // Le bouton « S'entraîner » lance le jeu « Maîtres et élèves » ; « Retour » ramène à la carte.
    await page.locator('#tr-play-btn').click();
    expect(await visibleScreen(page)).toBe('screen-trgame');
    await page.locator('#screen-trgame .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    // « Pirké Avot » masque les tannaïm ajoutés de la Michna ; chercher l'un d'eux ramène à « Tous les tannaïm ».
    const avotOnly = await page.evaluate(() => TransmissionCore.SAGES.filter(p => !p.more).length);
    const sansAmoraim = await page.evaluate(() => TransmissionCore.SAGES.filter(p => p.grp.indexOf('amoraim') !== 0 && !p.hass && !p.med).length);
    await page.locator('#tr-scope-tannaim').click();
    await expect(page.locator('#tr-stage .tr-card')).toHaveCount(sansAmoraim);
    await expect(page.locator('#tr-stage .tr-card[data-id="rav_papa"]')).toHaveCount(0);
    await page.locator('#tr-scope-amoraim').click();
    await expect(page.locator('#tr-stage .tr-card[data-id="rav_papa"]')).toHaveCount(1);
    await expect(page.locator('#tr-stage .tr-card[data-id="rachi"]')).toHaveCount(0);
    // « Moyen Âge » ajoute les Guéonim et les Richonim (Rachi, le Rambam), mais pas encore les 'Aharonim ; « Jusqu'à nos jours » les montre tous.
    await page.locator('#tr-scope-moyenage').click();
    await expect(page.locator('#tr-stage .tr-card[data-id="rambam"]')).toHaveCount(1);
    await expect(page.locator('#tr-stage .tr-card[data-id="karo"]')).toHaveCount(0);
    await page.locator('#tr-scope-all').click();
    await expect(page.locator('#tr-stage .tr-card[data-id="karo"]')).toHaveCount(1);
    // La fiche d'un Richon donne ses dates, son lieu, ses œuvres, et mène à la Bibliothèque juive.
    await page.locator('#tr-search').fill('maimonide');
    await page.locator('#tr-results .gen-result').first().click();
    await expect(page.locator('#tr-info')).toContainText('1138–1204');
    await expect(page.locator('#tr-info')).toContainText('Michné Torah');
    await page.locator('#tr-info .btn', { hasText: 'Bibliothèque juive' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-library');
    await expect(page.locator('#tool-lib-list .lib-item')).toHaveCount(await page.evaluate(() => LibraryCore.worksOf('rambam').length));
    await page.locator('#screen-tool-library .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    await page.locator('#tr-scope-avot').click();
    await expect(page.locator('#tr-stage .tr-card')).toHaveCount(avotOnly);
    await expect(page.locator('#tr-scope-avot')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#tr-search').fill('nehemia');
    await page.locator('#tr-results .gen-result').first().click();
    await expect(page.locator('#tr-scope-all')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tr-stage .tr-card.is-focus .tr-name')).toHaveText('Rabbi Nehemia');
    await expect(page.locator('#tr-info')).toContainText('Rabbi Akiva');
    await page.locator('#tr-info .btn', { hasText: 'Tout afficher' }).click();
    // Une recherche mène à un maître : sa chaîne jusqu'à Moïse est en valeur, les autres cartes s'estompent, sa fiche s'ouvre.
    await page.locator('#tr-search').fill('meir');
    await page.locator('#tr-results .gen-result').first().click();
    await expect(page.locator('#tr-stage .tr-card.is-focus .tr-name')).toHaveText('Rabbi Meïr');
    await expect(page.locator('#tr-stage .tr-card[data-id="moche"]')).toHaveClass(/is-chain/);
    await expect(page.locator('#tr-stage .tr-card[data-id="ben_zoma"]')).toHaveClass(/is-dim/);
    await expect(page.locator('#tr-info')).toContainText('Rabbi Akiva');
    await expect(page.locator('#tr-info')).toContainText('Elisha ben Abouya (second maître)');
    await expect(page.locator('#tr-info')).toContainText('Yévamot 62b');
    // Un bouton de la fiche mène au maître cité.
    await page.locator('#tr-info .lex-chip', { hasText: 'Rabbi Akiva' }).click();
    await expect(page.locator('#tr-stage .tr-card.is-focus .tr-name')).toHaveText('Rabbi Akiva');
    // « א » : noms en hébreu.
    await page.locator('#tr-lang-he').click();
    await expect(page.locator('#tr-stage .tr-card[data-id="moche"] .tr-name')).toHaveText('משה');
    await page.locator('#tr-lang-fr').click();
    // Le bouton de la fiche ouvre le dictionnaire araméen sur ce sage, et « Retour » revient à la carte.
    await page.locator('#tr-info .btn', { hasText: 'Fiche du dictionnaire' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-gemara');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('רַבִּי עֲקִיבָא');
    await page.locator('#screen-tool-gemara .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    await page.locator('#screen-tool-transmission .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
    expect(errors).toEqual([]);
});

test('chronologie des chefs d’État : de Clovis à Macron, barres de dynastie, recherche par nom', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.locator('#btn-tools').click();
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
    await page.locator('#btn-tools').click();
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
    await page.locator('#btn-tools').click();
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
    await page.locator('#btn-tools').click();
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
    await page.locator('#btn-tools').click();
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
    await page.locator('#btn-tools').click();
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

test('dictionnaire français – hébreu : recherche dans les deux sens, famille d\'une racine, lien vers la guématria', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Dictionnaire français – hébreu' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    expect(await page.locator('#screen-tool-lexicon').innerText()).not.toContain('tools.');

    // Sans saisie : le dictionnaire du plus fréquent au moins fréquent, par pages de 40.
    await expect(page.locator('#tool-lexicon-list .lex-card')).toHaveCount(40);
    await expect(page.locator('#tool-lexicon-more')).toBeVisible();
    await page.locator('#tool-lexicon-more').click();
    await expect(page.locator('#tool-lexicon-list .lex-card')).toHaveCount(80);

    // Français : « roi » → מֶלֶךְ en premier.
    await page.locator('#tool-lexicon-input').fill('roi');
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toHaveAttribute('data-strong', 'H4428');
    await expect(page.locator('#tool-lexicon-more')).toBeHidden();

    // Hébreu sans voyelles, avec préfixe : « le roi ».
    await page.locator('#tool-lexicon-input').fill('המלך');
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toHaveAttribute('data-strong', 'H4428');

    // Un mot tel qu'il est écrit dans un verset (forme conjuguée) : « et il dit ».
    await page.locator('#tool-lexicon-input').fill('ויאמר');
    await expect(page.locator('#tool-lexicon-list .lex-card[data-strong="H559"]')).toContainText('Trouvé par sa forme dans le texte');
    await expect(page.locator('#tool-lexicon-msg')).toContainText('forme');

    // Un clic sur la racine : toute la famille (6 mots). La carte à cliquer est celle de « roi », pas celle de « ויאמר » (racine אמר).
    await page.locator('#tool-lexicon-input').fill('roi');
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toHaveAttribute('data-strong', 'H4428');
    await page.locator('#tool-lexicon-list .lex-card').first().getByRole('button', { name: /Voir tous les mots de la racine/ }).click();
    await expect(page.locator('#tool-lexicon-input')).toHaveValue('מלך');
    await expect(page.locator('#tool-lexicon-list .lex-card')).toHaveCount(6);
    await expect(page.locator('#tool-lexicon-msg')).toContainText('6 mots');

    // L'index des lettres : 22 boutons ; le shin ouvre ses mots (dans l'ordre alphabétique), puis ses racines.
    // L'index est replié derrière un bouton ; il s'ouvre, puis se referme quand on choisit une lettre (le bouton rappelle alors la lettre).
    await expect(page.locator('#tool-lexicon-index')).toBeHidden();
    await expect(page.locator('#tool-lexicon-index-btn')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#tool-lexicon-index-btn').click();
    await expect(page.locator('#tool-lexicon-index-btn')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#tool-lexicon-index .lex-letter')).toHaveCount(22);
    await page.locator('#tool-lexicon-index .lex-letter', { hasText: 'ש' }).click();
    await expect(page.locator('#tool-lexicon-index')).toBeHidden();
    await expect(page.locator('#tool-lexicon-index-btn')).toContainText('shin');
    await expect(page.locator('#tool-lexicon-msg')).toContainText('Mots commençant par');
    await expect(page.locator('#tool-lexicon-input')).toHaveValue('');
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toBeVisible();
    await page.locator('#tool-lexicon-view-roots').click();
    await expect(page.locator('#tool-lexicon-view-roots')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-lexicon-msg')).toContainText('Racines commençant par');
    expect(await page.locator('#tool-lexicon-list .lex-root-chip').count()).toBeGreaterThan(20);
    // Une racine mène à sa famille ; taper dans la recherche referme l'index.
    await page.locator('#tool-lexicon-list .lex-root-chip', { hasText: 'שבת' }).click();
    await expect(page.locator('#tool-lexicon-list .lex-card')).toHaveCount(3);
    await expect(page.locator('#tool-lexicon-view')).toBeHidden();
    await page.locator('#tool-lexicon-input').fill('מלך');
    await expect(page.locator('#tool-lexicon-list .lex-card')).toHaveCount(6);

    // La légende des niveaux est repliée derrière le bouton « ? » ; un clic la déplie, un second la replie.
    await expect(page.locator('#tool-lexicon-level-help')).toBeHidden();
    await expect(page.locator('#tool-lexicon-level-help-btn')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#tool-lexicon-level-help-btn').click();
    await expect(page.locator('#tool-lexicon-level-help')).toBeVisible();
    await expect(page.locator('#tool-lexicon-level-help')).toContainText('100 occurrences ou plus');
    await page.locator('#tool-lexicon-level-help-btn').click();
    await expect(page.locator('#tool-lexicon-level-help')).toBeHidden();

    // Le filtre par fréquence dans la Torah : très fréquents (143 mots, pastille à trois points), absents (171 mots, sans pastille).
    await page.locator('#tool-lexicon-input').fill('');
    await page.locator('#tool-lexicon-level-3').click();
    await expect(page.locator('#tool-lexicon-level-3')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-lexicon-msg')).toContainText('143 mots');
    await expect(page.locator('#tool-lexicon-list .lex-card').first().locator('.lex-level-3')).toContainText('Très fréquent dans la Torah');
    await page.locator('#tool-lexicon-level-0').click();
    await expect(page.locator('#tool-lexicon-msg')).toContainText('171 mots');
    await expect(page.locator('#tool-lexicon-list .lex-level')).toHaveCount(0);
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toContainText('absent de la Torah');
    // Le filtre agit aussi sur l'index : un second clic le retire.
    await page.locator('#tool-lexicon-level-0').click();
    await expect(page.locator('#tool-lexicon-level-all')).toHaveAttribute('aria-pressed', 'true');

    // Le bouton « Guématria » ouvre l'outil avec le mot : מלך = 40 + 30 + 20 = 90.
    await page.locator('#tool-lexicon-list .lex-card[data-strong="H4428"]').getByRole('button', { name: /Guématria/ }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-gematria');
    await expect(page.locator('#tool-gematria-big')).toHaveText('90');
    await page.locator('#screen-tool-gematria .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
});

test('dictionnaire français – araméen (Guémara) : recherche dans les deux sens, préfixe ד, famille d\'une racine, filtres, lien vers l\'hébreu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Dictionnaire français – araméen');
    expect(await visibleScreen(page)).toBe('screen-tool-gemara');
    expect(await page.locator('#screen-tool-gemara').innerText()).not.toContain('tools.');

    // Sans saisie : tout le dictionnaire.
    const total = await page.locator('#tool-gemara-list .lex-card').count();
    expect(total).toBeGreaterThanOrEqual(30);
    await expect(page.locator('#tool-gemara-msg')).toContainText('mots du dictionnaire');

    // Français : « pourquoi » → אֲמַאי en premier.
    await page.locator('#tool-gemara-input').fill('pourquoi');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('אֲמַאי');

    // Araméen sans voyelles, avec le préfixe ד : « dans le cas d'ici » → הָכָא.
    await page.locator('#tool-gemara-input').fill('דהכא');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-he').first()).toHaveText('הָכָא');

    // Une forme écrite dans le texte : « nous disons » → אָמַר, avec la mention.
    await page.locator('#tool-gemara-input').fill('אמרינן');
    await expect(page.locator('#tool-gemara-list .lex-card').first()).toContainText('Trouvé par sa forme dans le texte');

    // Un clic sur la racine : toute la famille (קָסָבַר, סְבָרָא, מִסְתַּבְּרָא et סָבַר).
    await page.locator('#tool-gemara-input').fill('סברא');
    await page.locator('#tool-gemara-list .lex-card').first().getByRole('button', { name: /Voir tous les mots de la racine/ }).click();
    await expect(page.locator('#tool-gemara-input')).toHaveValue('סבר');
    await expect(page.locator('#tool-gemara-list .lex-card')).toHaveCount(4);
    await expect(page.locator('#tool-gemara-msg')).toContainText('4 mots');

    // Les filtres se combinent ; le tier se désactive par un second clic, la catégorie par « Toutes ».
    await page.locator('#tool-gemara-input').fill('');
    await choisirCategorie(page, 'question');
    await expect(page.locator('#tool-gemara-cats')).toHaveValue('question');
    const questions = await page.locator('#tool-gemara-list .lex-card').count();
    expect(questions).toBeGreaterThan(0);
    expect(questions).toBeLessThan(total);
    await page.locator('#tool-gemara-tier-2').click();
    expect(await page.locator('#tool-gemara-list .lex-card').count()).toBeLessThan(questions);
    await page.locator('#tool-gemara-tier-2').click();
    await choisirCategorie(page, 'all');
    await expect(page.locator('#tool-gemara-list .lex-card')).toHaveCount(total);

    // L'aide des paliers est repliée par défaut.
    await expect(page.locator('#tool-gemara-tier-help')).toBeHidden();
    await page.locator('#tool-gemara-tier-help-btn').click();
    await expect(page.locator('#tool-gemara-tier-help')).toBeVisible();

    // Le lien vers l'hébreu : la fiche de מַאי mène au dictionnaire hébreu (מָה), et « Retour » ramène ici.
    await page.locator('#tool-gemara-input').fill('מאי');
    await page.locator('#tool-gemara-list .lex-card').first().getByRole('button', { name: /dans le dictionnaire français – hébreu/ }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    await expect(page.locator('#tool-lexicon-input')).toHaveValue('מָה');
    await page.locator('#screen-tool-lexicon .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-gemara');

    // Pas de défilement horizontal sur un téléphone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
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

test('offrandes et sacrifices : huit onglets à filtrer, additionner et parcourir', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Offrandes et sacrifices');
    expect(await visibleScreen(page)).toBe('screen-tool-korbanot');
    expect(await page.locator('#screen-tool-korbanot').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-korbanot-tabs button')).toHaveText(['Les offrandes', 'Moussaf', 'Mena\'hot', 'Animaux', 'Les princes', 'Dons au cohen', 'Prémices', 'Rituel']);

    // 1. Le tableau : 31 lignes, filtrées par type, par collectif ou individuel, par sexe et par recherche.
    await expect(page.locator('#kor-msg')).toHaveText('31 offrandes sur 31.');
    await page.locator('#kor-f-type').selectOption('ola');
    await page.locator('#kor-f-scope').selectOption('collectif');
    await expect(page.locator('#kor-msg')).toHaveText('5 offrandes sur 31.');
    await expect(page.locator('#kor-rows .kor-card')).toHaveCount(5);
    await page.locator('#kor-reset').click();
    await page.locator('#kor-f-sex').selectOption('F');
    await expect(page.locator('#kor-msg')).toHaveText('7 offrandes sur 31.');
    await page.locator('#kor-reset').click();
    await page.locator('#kor-f-query').fill('kippour');
    await expect(page.locator('#kor-rows .kor-card')).toHaveCount(4);
    await page.locator('#kor-f-query').fill('zzzz');
    await expect(page.locator('#kor-msg')).toHaveText('Aucune offrande ne correspond à ces filtres.');

    // 2. Le moussaf : Souccot compte 70 taureaux, 14 béliers, 98 agneaux et 7 boucs ; le tamid ajoute deux agneaux par jour.
    await page.locator('#tool-korbanot-tab-moussaf').click();
    await expect(page.locator('#kor-totals')).toContainText('Cochez au moins un jour');
    await page.locator('#kor-preset-souccot').click();
    await expect(page.locator('#kor-totals')).toContainText('189 animaux · 7 jours');
    await expect(page.locator('#kor-totals')).toContainText('70 taureaux · 14 béliers · 98 agneaux');
    await page.locator('#kor-tamid').check();
    await expect(page.locator('#kor-totals')).toContainText('112 agneaux');
    await page.locator('#kor-preset-none').click();
    await page.locator('#kor-days input[data-day="chabbat"]').check();
    await expect(page.locator('#kor-totals')).toContainText('4 agneaux');

    // 3. Les mena'hot : ce qui accompagne chaque animal (farine, huile, vin), repris du moussaf ; les quatorze offrandes de farine, filtrables.
    await page.locator('#tool-korbanot-tab-menahot').click();
    await expect(page.locator('#kor-acc-totals')).toContainText('Farine : 6 issaron, soit 6/10 d\'épha');
    await expect(page.locator('#kor-acc-totals')).toContainText('Vin (pour la libation) : 13 log, soit 1 hin et 1/12');
    await page.locator('#tool-korbanot-tab-moussaf').click();
    await page.locator('#kor-preset-souccot').click();
    // Le tamid, coché plus haut, reste coché : il ajoute 14 agneaux (une issaron de farine et trois logs d'huile chacun) ; on le retire ici.
    await page.locator('#kor-tamid').uncheck();
    await page.locator('#tool-korbanot-tab-menahot').click();
    await page.locator('#kor-acc-moussaf').click();
    await expect(page.locator('#kor-acc-totals')).toContainText('Farine : 336 issaron, soit 33,6 épha');
    await expect(page.locator('#kor-acc-totals')).toContainText('Huile : 770 log, soit 64 hin et 1/6');
    await page.locator('#kor-acc-zero').click();
    await expect(page.locator('#kor-acc-totals')).toContainText('Entrez au moins un animal');
    await page.locator('input[data-acc="bull"]').fill('2');
    await expect(page.locator('#kor-acc-totals')).toContainText('Farine : 6 issaron');
    await expect(page.locator('#kor-m-rows .kor-card')).toHaveCount(14);
    await page.locator('#kor-m-flour').selectOption('orge');
    await expect(page.locator('#kor-m-msg')).toHaveText('2 offrandes de farine sur 14.');
    await page.locator('#kor-m-flour').selectOption('all');
    await page.locator('#kor-m-burned').selectOption('integral');
    await expect(page.locator('#kor-m-rows .kor-card')).toHaveCount(6);

    // 4. Les animaux : neuf entrées, filtrables par famille.
    await page.locator('#tool-korbanot-tab-animaux').click();
    await expect(page.locator('#screen-tool-korbanot .kor-animal')).toHaveCount(9);
    await page.locator('#tool-korbanot-body .kor-chips button', { hasText: 'Oiseaux' }).click();
    await expect(page.locator('#screen-tool-korbanot .kor-animal')).toHaveCount(2);

    // 5. Les princes : douze jours cochés au départ, soit 252 animaux et 2 400 chekels d'argent ; on décoche.
    await page.locator('#tool-korbanot-tab-princes').click();
    await expect(page.locator('#kor-princes-totals')).toContainText('12 princes · 252 animaux');
    await expect(page.locator('#kor-princes-totals')).toContainText('2 400 chekels');
    await page.locator('#kor-princes-none').click();
    await page.locator('#kor-princes input[data-prince="1"]').check();
    await expect(page.locator('#kor-princes-totals')).toContainText('1 prince · 21 animaux');

    // 6. Les dons au cohen : 24, filtrables ; le calcul des dîmes ; le rachat des premiers-nés.
    await page.locator('#tool-korbanot-tab-dons').click();
    await expect(page.locator('#screen-tool-korbanot .kor-gift')).toHaveCount(24);
    await page.locator('#tool-korbanot-body .kor-chips button', { hasText: 'À Jérusalem' }).click();
    await expect(page.locator('#screen-tool-korbanot .kor-gift')).toHaveCount(4);
    await page.locator('#tool-korbanot-body .kor-chips button', { hasText: 'Tous' }).click();
    await expect(page.locator('#kor-tithe-out')).toContainText('Pour le propriétaire : 79,38');
    await page.locator('#kor-tithe-total').fill('1000');
    await page.locator('#kor-tithe-kind').selectOption('ani');
    await expect(page.locator('#kor-tithe-out')).toContainText('remis aux pauvres');
    await expect(page.locator('#kor-tithe-out')).toContainText('Pour le propriétaire : 793,8');
    await expect(page.locator('.kor-levites')).toContainText('273 × 5 chekels = 1 365 chekels');

    // 7. Les prémices : sept espèces et dix étapes, une à une, ou toutes ensemble ; un mot hébreu mène au dictionnaire et en revient.
    await page.locator('#tool-korbanot-tab-premices').click();
    await expect(page.locator('#screen-tool-korbanot .kor-species-card')).toHaveCount(7);
    await expect(page.locator('#kor-step-card')).toContainText('Étape 1 sur 10');
    await expect(page.locator('#kor-step-prev')).toBeDisabled();
    await page.locator('#kor-step-next').click();
    await expect(page.locator('#kor-step-card')).toContainText('Étape 2 sur 10');
    await page.locator('#kor-all-steps').check();
    await expect(page.locator('#screen-tool-korbanot .kor-steps .kor-step')).toHaveCount(10);
    await page.locator('#kor-all-steps').uncheck();
    await page.locator('#screen-tool-korbanot .kor-species-card .kor-dict').first().click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toBeVisible();
    await page.locator('#screen-tool-lexicon .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-korbanot');
    await expect(page.locator('#kor-step-card')).toBeVisible();
});

test('guématria : les quatre modes, la valeur sous chaque lettre et la réduction', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Guématria' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-gematria');
    expect(await page.locator('#screen-tool-gematria').innerText()).not.toContain('tools.');

    // Standard : שלום = 300 + 30 + 6 + 40 (le ם final vaut 40).
    await page.locator('#tool-gematria-input').fill('שלום');
    await expect(page.locator('#tool-gematria-mode-standard')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gematria-parts .gem-chip')).toHaveCount(4);
    await expect(page.locator('#tool-gematria-big')).toHaveText('376');
    await expect(page.locator('#tool-gematria-sum')).toHaveText('300 + 30 + 6 + 40 = 376');

    // Katan : 3 + 3 + 6 + 4.
    await page.locator('#tool-gematria-mode-katan').click();
    await expect(page.locator('#tool-gematria-big')).toHaveText('16');

    // Milui : א = אלף = 111.
    await page.locator('#tool-gematria-input').fill('א');
    await page.locator('#tool-gematria-mode-milui').click();
    await expect(page.locator('#tool-gematria-big')).toHaveText('111');
    await expect(page.locator('#tool-gematria-parts')).toContainText('אלף');

    // Atbash : א prend la valeur de ת.
    await page.locator('#tool-gematria-mode-atbash').click();
    await expect(page.locator('#tool-gematria-big')).toHaveText('400');

    // Mispar gadol : le ם final compte 600 (936), sauf en atbash où la case est grisée.
    await page.locator('#tool-gematria-input').fill('שלום');
    await page.locator('#tool-gematria-mode-standard').click();
    await page.locator('#tool-gematria-gadol').check();
    await expect(page.locator('#tool-gematria-big')).toHaveText('936');
    await expect(page.locator('#tool-gematria-sum')).toHaveText('300 + 30 + 6 + 600 = 936');
    await page.locator('#tool-gematria-mode-atbash').click();
    await expect(page.locator('#tool-gematria-gadol')).toBeDisabled();
    await page.locator('#tool-gematria-mode-standard').click();
    await page.locator('#tool-gematria-gadol').uncheck();

    // Réduction à un chiffre : 376 → 16 → 7.
    await page.locator('#tool-gematria-input').fill('שלום');
    await page.locator('#tool-gematria-mode-standard').click();
    await page.locator('#tool-gematria-reduce').check();
    await expect(page.locator('#tool-gematria-big')).toHaveText('7');
    await expect(page.locator('#tool-gematria-reduced')).toContainText('376 → 16 → 7');
});

test('textes de référence : navigation entre les sections, par les onglets', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Textes essentiels' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-commandments');
    expect(await page.locator('#screen-tool-commandments').innerText()).not.toContain('tools.');

    // La section s'ouvre sur les 54 parachiot.
    await expect(page.locator('#tool-commandments-tab-parachiot')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(54);

    // Puis les lois de Noé : sept, avec leur source.
    await page.locator('#tool-commandments-tab-noah').click();
    await expect(page.locator('#tool-commandments-tab-noah')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(7);
    await expect(page.locator('#tool-commandments-body')).toContainText('Genèse 9:6');

    // Le bouton « suivant » ouvre le Décalogue : dix paroles, deux tables.
    await page.locator('#tool-commandments-tab-decalogue').click();
    await expect(page.locator('#tool-commandments-tab-decalogue')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(10);
    await expect(page.locator('#tool-commandments-body .cmd-group-title').first()).toContainText('Première table');

    // Puis les travaux du Chabbat : trente-neuf, dans l'ordre de la Michna ; plus de bouton « suivant ».
    await page.locator('#tool-commandments-tab-shabbat').click();
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(39);
    await expect(page.locator('#tool-commandments-body .cmd-item').first()).toContainText('Semer');
    await expect(page.locator('#tool-commandments-body .cmd-item').last()).toContainText('Transporter');

    // Le bouton « A / א » remplace la transcription des noms par les lettres hébraïques (et se retire pour les 613).
    await expect(page.locator('#tool-commandments-lang-fr')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item').first().locator('.cmd-heb')).toHaveText('Zoré\'a');
    await page.locator('#tool-commandments-lang-he').click();
    await expect(page.locator('#tool-commandments-lang-he')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item').first().locator('.cmd-heb')).toHaveText('זורע');
    await expect(page.locator('#tool-commandments-body .cmd-item').first().locator('.cmd-heb')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(39);

    // Enfin les 613 : « Tous » d'abord (à gauche de « Positifs »), avec le verset de chaque commandement ; plus de bouton « suivant ».
    await page.locator('#tool-commandments-tab-mitzvot').click();
    await expect(page.locator('#tool-commandments-lang')).toBeHidden();
    await expect(page.locator('#tool-commandments-tab-mitzvot')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-kind-all')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.locator('#tool-commandments-kind-all').evaluate(b => b.nextElementSibling.id)).toBe('tool-commandments-kind-pos');
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toHaveCount(613);
    await expect(page.locator('#tool-commandments-613 .cmd-item').first()).toContainText('Savoir qu\'il y a un Dieu');
    await expect(page.locator('#tool-commandments-613 .cmd-item').first()).toContainText('Exode 20:2');
    await expect(page.locator('#tool-commandments-count')).toContainText('613 commandements sur 613');

    // Le menu des thèmes en compte 35, sous deux intitulés ; en choisir un y mène sans cacher les autres commandements.
    await expect(page.locator('#tool-commandments-theme optgroup')).toHaveCount(2);
    await expect(page.locator('#tool-commandments-theme option')).toHaveCount(36); // 35 thèmes + l'invite
    await page.locator('#tool-commandments-theme').selectOption({ label: 'Relations interdites et mariages interdits' });
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toHaveCount(613);
    await expect(page.locator('#cmd-613-group-neg-arayot')).toBeInViewport();
    await expect(page.locator('#tool-commandments-theme')).toHaveValue('');

    // Les 248 positifs : 15 thèmes seulement.
    await page.locator('#tool-commandments-kind-pos').click();
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toHaveCount(248);
    await expect(page.locator('#tool-commandments-count')).toContainText('248 commandements sur 248');
    await expect(page.locator('#tool-commandments-theme option')).toHaveCount(16);
    await expect(page.locator('#tool-commandments-theme optgroup')).toHaveCount(0);

    // Les 365 négatifs, puis la recherche : un mot, ou un verset ; le numéro affiché reste celui du commandement.
    await page.locator('#tool-commandments-kind-neg').click();
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toHaveCount(365);
    await expect(page.locator('#tool-commandments-theme option')).toHaveCount(21);
    await page.locator('#tool-commandments-search').fill('convoiter');
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toHaveCount(1);
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toContainText('Ne pas convoiter');
    expect(await page.locator('#tool-commandments-613 .cmd-item').evaluate(li => li.value)).toBe(265);
    await page.locator('#tool-commandments-search').fill('Exode 20:12');
    await expect(page.locator('#tool-commandments-count')).toContainText('Aucun commandement');
    await page.locator('#tool-commandments-kind-pos').click();
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toHaveCount(1);
    await expect(page.locator('#tool-commandments-613 .cmd-item')).toContainText('Honorer son père et sa mère');
    expect(await page.locator('#screen-tool-commandments').innerText()).not.toContain('tools.');

    // Enfin les « Mitsvot pratiques » : dix mitsvot en trois listes ; le menu mène à chacune sans cacher les autres.
    await page.locator('#tool-commandments-tab-pratiques').click();
    await expect(page.locator('#tool-commandments-tab-pratiques')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(26);
    await expect(page.locator('#tool-commandments-body .cmd-group-title').first()).toContainText('Les trois mitsvot des femmes');
    await expect(page.locator('#tool-commandments-theme-pratiques option')).toHaveCount(8); // 7 thèmes + l'invite
    await page.locator('#tool-commandments-theme-pratiques').selectOption({ label: 'Les quatre espèces de Soukkot' });
    await expect(page.locator('#cmd-group-pratiques-soukkot')).toBeInViewport();
    // Le menu mène à la liste sans cacher les autres : les 26 mitsvot restent affichées.
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(26);
    await expect(page.locator('#cmd-group-pratiques-soukkot .cmd-item').first()).toContainText('L\'étrog');
    await page.locator('#tool-commandments-lang-he').click();
    await expect(page.locator('#cmd-group-pratiques-soukkot .cmd-item').first().locator('.cmd-heb')).toHaveText('אתרוג');
    await page.locator('#tool-commandments-lang-fr').click();

    // Enfin « Principes et textes » : six thèmes, 68 textes, et le menu mène à celui qu'on choisit.
    await page.locator('#tool-commandments-tab-principes').click();
    await expect(page.locator('#tool-commandments-tab-principes')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(68);
    await expect(page.locator('#tool-commandments-body .cmd-group-title').first()).toContainText('Les dix rappels');
    await expect(page.locator('#tool-commandments-theme-principes option')).toHaveCount(7); // 6 thèmes + l'invite
    await page.locator('#tool-commandments-theme-principes').selectOption({ label: 'Les treize attributs de miséricorde' });
    await expect(page.locator('#cmd-group-principes-mercy')).toBeInViewport();
    await expect(page.locator('#cmd-group-principes-mercy .cmd-item').first()).toContainText('Adonaï');

    // Enfin « Pirkei Avot » : trois thèmes, 65 textes ; le menu mène à la qualité voulue sans cacher les autres.
    await page.locator('#tool-commandments-tab-avot').click();
    await expect(page.locator('#tool-commandments-tab-avot')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(65);
    await expect(page.locator('#tool-commandments-theme-avot option')).toHaveCount(4); // 3 thèmes + l'invite
    await page.locator('#tool-commandments-theme-avot').selectOption({ label: 'Les 48 qualités pour acquérir la Torah (6:6)' });
    await expect(page.locator('#cmd-group-avot-qualites')).toBeInViewport();
    await expect(page.locator('#cmd-group-avot-qualites .cmd-item').first()).toContainText("L'étude");

    // Les onglets font aussi revenir en arrière ; avec le choix « א » (repris à la main), les lois de Noé s'affichent avec leur nom hébreu.
    await page.locator('#tool-commandments-tab-noah').click();
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(7);
    await page.locator('#tool-commandments-lang-he').click();
    await expect(page.locator('#tool-commandments-body .cmd-item').first().locator('.cmd-heb')).toHaveText('עבודה זרה');
});

test('poids et mesures bibliques : l\'onglet Temps compare Gra et Magen Avraham, sans convertisseur', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Poids et mesures bibliques' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-measures');
    await expect(page.locator('#tool-measures-tabs button')).toHaveCount(5);
    await page.locator('#tool-measures-tab-temps').click();
    await expect(page.locator('#tool-measures-tab-temps')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.measures-converter')).toHaveCount(0);
    // Exemple : lever 6 h, coucher 18 h (Gra) ; aube 72 min avant, nuit 72 min après (Magen Avraham).
    // Chema 9 h / 8 h 24 ; Mincha ketana 15 h 30 / 16 h 12 ; Plag 16 h 45 / 17 h 42.
    const temps = page.locator('.measures-temps');
    await expect(temps).toContainText('09:00');
    await expect(temps).toContainText('08:24');
    await expect(temps).toContainText('15:30');
    await expect(temps).toContainText('16:12');
    await expect(temps).toContainText('16:45');
    await expect(temps).toContainText('17:42');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator('#screen-tool-measures .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('poids et mesures bibliques : distances, volumes et monnaies se convertissent, dans les deux sens, avec la leçon dessous', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Poids et mesures bibliques' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-measures');
    const ligne = nom => page.locator('#tool-measures-rows .tool-row', { has: page.locator('strong', { hasText: new RegExp('^' + nom) }) }).locator('.tool-row-value');

    // Distances : une coudée = 48 cm (Rav Naé), 57,6 cm ('Hazon Ich) ; 24 doigts, 2 empans, 6 palmes ; temps de marche.
    await expect(page.locator('#tool-measures-tab-distances')).toHaveAttribute('aria-pressed', 'true');
    await expect(ligne('Centimètre')).toHaveText('≈ 48');
    await expect(ligne('Doigt')).toHaveText('24');
    await expect(ligne('Empan')).toHaveText('2');
    await expect(ligne('Palme')).toHaveText('6');
    await page.locator('.measures-converter .tool-history-chips button', { hasText: 'Hazon Ich' }).click();
    await expect(ligne('Centimètre')).toHaveText('≈ 57,6');
    await page.locator('.measures-converter .tool-history-chips button', { hasText: 'Rav Naé' }).click();
    // Dans l'autre sens : 960 mètres, c'est un mil, soit 18 minutes de marche.
    await page.locator('#tool-measures-unit').selectOption('m');
    await page.locator('#tool-measures-value').fill('960');
    await expect(ligne('Mil')).toHaveText('≈ 1');
    await expect(page.locator('#tool-measures-rows .tool-row', { hasText: 'Temps de marche' })).toContainText('18 min');

    // La leçon : tableaux, deux opinions.
    await expect(page.locator('.measures-lesson .measures-table').first()).toBeVisible();
    await expect(page.locator('.measures-lesson')).toContainText('57,6 cm');

    // Volumes (Rav Naé) : un épha ≈ 24,88 L, 3 séa, 432 œufs ; 44 litres font ≈ 1,768 épha.
    await page.locator('#tool-measures-tab-volumes').click();
    await expect(ligne('Litre')).toHaveText('≈ 24,88');
    await expect(ligne('Séa')).toHaveText('3');
    await expect(ligne('Œuf')).toHaveText('432');
    await page.locator('#tool-measures-unit').selectOption('l');
    await page.locator('#tool-measures-value').fill('44');
    await expect(ligne('Épha')).toHaveText('≈ 1,768');
    await expect(page.locator('.measures-lesson')).toContainText('432');

    // Monnaies (Rav Naé) : un talent ≈ 28,8 kg d'argent, 1 500 sela ; un talent pour usages sacrés ≈ 57,6 kg ; le tableau des équivalences.
    await page.locator('#tool-measures-tab-money').click();
    await expect(ligne('Kilogramme')).toHaveText('≈ 28,8');
    await expect(ligne('Chékel')).toHaveText('1 500');
    await page.locator('#tool-measures-unit').selectOption('talent_sacre');
    await expect(ligne('Kilogramme')).toHaveText('≈ 57,6');
    // Avec l'avis de Gueonim, la sela pèse 17 g : le talent ordinaire vaut 25,5 kg.
    await page.locator('#tool-measures-unit').selectOption('talent');
    await page.locator('.measures-converter .tool-history-chips button', { hasText: 'Gueonim' }).click();
    await expect(ligne('Kilogramme')).toHaveText('≈ 25,5');
    await page.locator('#tool-measures-unit').selectOption('kg');
    await page.locator('#tool-measures-value').fill('57,6');
    // L'avis de Gueonim reste choisi (il règle aussi la sela) : c'est l'avis Rav Naé qui donne 57,6 kg pour le talent des usages sacrés.
    await page.locator('.measures-converter .tool-history-chips button', { hasText: 'Rav Naé' }).click();
    await expect(ligne('Talent pour usages sacrés')).toHaveText('≈ 1');
    await expect(page.locator('.measures-table.is-matrix')).toBeVisible();
    await expect(page.locator('.measures-table.is-matrix tbody tr')).toHaveCount(8);
    // Rien ne déborde de l'écran en largeur (les tableaux défilent dans leur cadre).
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Saisie vide ou invalide : un message, pas de résultat.
    await page.locator('#tool-measures-value').fill('');
    await expect(page.locator('#tool-measures-msg')).not.toBeEmpty();
    await expect(page.locator('#tool-measures-rows .tool-row')).toHaveCount(0);
    await page.locator('#tool-measures-value').fill('abc');
    await expect(page.locator('#tool-measures-msg')).not.toBeEmpty();
    await page.locator('#screen-tool-measures .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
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

test('54 parachiot : les cinq livres dans le menu, et la numérotation continue jusqu\'à 54', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Textes essentiels' }).click();
    await page.locator('#tool-commandments-tab-parachiot').click();
    await expect(page.locator('#tool-commandments-tab-parachiot')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(54);
    await expect(page.locator('#tool-commandments-theme-parachiot option')).toHaveCount(6); // 5 livres + l'invite
    await page.locator('#tool-commandments-theme-parachiot').selectOption({ label: 'Lévitique' });
    await expect(page.locator('#cmd-group-parachiot-levitique')).toBeInViewport();
    await expect(page.locator('#cmd-group-parachiot-levitique .cmd-item').first()).toContainText('Vayikra');
    // Le numéro est dessiné par CSS (counter(list-item)) à partir du début de la liste : la liste du Lévitique commence à 24.
    await expect(page.locator('#cmd-group-parachiot-levitique ol.cmd-list')).toHaveJSProperty('start', 24);
    await expect(page.locator('.cmd-nav-btn')).toHaveCount(1); // « précédent » seulement : c'est la dernière section
});

test('La Michna : les six ordres dans le menu, et la numérotation continue jusqu\'à 63', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Textes essentiels' }).click();
    await page.locator('#tool-commandments-tab-michna').click();
    await expect(page.locator('#tool-commandments-tab-michna')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(63);
    await expect(page.locator('#tool-commandments-body .cmd-group-summary').first()).toContainText('Les lois agricoles');
    await expect(page.locator('#tool-commandments-theme-michna option')).toHaveCount(7); // 6 ordres + l'invite
    await page.locator('#tool-commandments-theme-michna').selectOption({ label: 'Taharot (Pureté)' });
    await expect(page.locator('#cmd-group-michna-tahorot')).toBeInViewport();
    await expect(page.locator('#cmd-group-michna-tahorot .cmd-item').first()).toContainText('Kélim');
    await expect(page.locator('.cmd-nav-btn')).toHaveCount(1); // « précédent » seulement : dernière section
});

test('Les dix épreuves d\'Abraham : les deux avis dans le menu, chacun numéroté de 1 à 10', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Textes essentiels' }).click();
    await page.locator('#tool-commandments-tab-epreuves').click();
    await expect(page.locator('#tool-commandments-tab-epreuves')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(20);
    await expect(page.locator('#tool-commandments-theme-epreuves option')).toHaveCount(3); // 2 avis + l'invite
    await page.locator('#tool-commandments-theme-epreuves').selectOption({ label: 'Avot de Rabbi Natan 33' });
    await expect(page.locator('#cmd-group-epreuves-arn')).toBeInViewport();
    await expect(page.locator('#cmd-group-epreuves-arn .cmd-item').first()).toContainText('Lekh lekha, première épreuve');
    await expect(page.locator('.cmd-nav-btn')).toHaveCount(2); // « précédent » et « 5 méguilot »
});

test('5 méguilot : les cinq livres dans le menu, et les chapitres numérotés dans chaque livre', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Textes essentiels' }).click();
    await page.locator('#tool-commandments-tab-megilot').click();
    await expect(page.locator('#tool-commandments-tab-megilot')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-commandments-body .cmd-item')).toHaveCount(39);
    await expect(page.locator('#tool-commandments-theme-megilot option')).toHaveCount(6); // 5 livres + l'invite
    await page.locator('#tool-commandments-theme-megilot').selectOption({ label: 'Ruth' });
    await expect(page.locator('#cmd-group-megilot-ruth')).toBeInViewport();
    await expect(page.locator('#cmd-group-megilot-ruth .cmd-item').first()).toContainText('retour de Naomi');
    await expect(page.locator('.cmd-nav-btn')).toHaveCount(2); // « précédent » et « suivant » : le Chabbat
});

test('mesures : le bouton A / א passe les noms d\'unités et des avis en hébreu, dans les trois domaines', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#btn-tools').click();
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
    await page.locator('#btn-tools').click();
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

test('généalogie biblique, sur un téléphone : la barre de recherche est collée sous les boutons ronds', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Généalogie biblique' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-genealogy');
    const gap = await page.evaluate(() => document.getElementById('gen-search').getBoundingClientRect().top - document.getElementById('gen-dir').getBoundingClientRect().bottom);
    expect(gap).toBeLessThan(24);
});

test('hassidout : l’Atelier ouvre un écran à part (53 personnes), une fiche indique le courant, le conjoint et le statut', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Hassidout' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-hassidout');
    const n = await page.evaluate(() => TransmissionCore.SAGES.filter(p => p.hass).length);
    expect(n).toBe(53);
    await expect(page.locator('#hd-stage .tr-card')).toHaveCount(n);
    await page.locator('#hd-search').fill('Schneerson');
    await page.locator('#hd-results .gen-result').first().click();
    await expect(page.locator('#hd-info')).toContainText('Habad');
    await expect(page.locator('#hd-info')).toContainText('Statut');
    await page.locator('#hd-info .tr-info-close').click();
    await page.locator('#screen-tool-hassidout .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('hassidout : absente de la chaîne de transmission (Pirké Avot, Tannaïm, avec amoraïm) et des questions « Maîtres et élèves »', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chaîne de transmission' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    await expect(page.locator('#tr-scope-hassidout')).toHaveCount(0);
    await expect(page.locator('#tr-legend')).not.toContainText('Hassidout');
    await page.locator('#tr-scope-all').click();
    const cartes = await page.locator('#tr-stage .tr-card').count();
    const hors = await page.evaluate(() => TransmissionCore.SAGES.filter(p => !p.hass).length);
    expect(cartes).toBe(hors);
    expect(await page.evaluate(() => TransmissionGameCore.sagesOf('all').some(p => p.hass))).toBe(false);
});

test('chaîne de transmission, sur un téléphone : la carte occupe au moins les trois quarts de la hauteur, noms des groupes masqués par défaut', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chaîne de transmission' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    await expect(page.locator('#tr-legend')).toBeHidden();
    // L'œil est centré dans son bouton, dans les deux états.
    const centre = async () => page.evaluate(() => {
        const b = document.getElementById('tr-eye-btn').getBoundingClientRect();
        const s = document.querySelector('#tr-eye-btn svg').getBoundingClientRect();
        return Math.hypot(s.left + s.width / 2 - (b.left + b.width / 2), s.top + s.height / 2 - (b.top + b.height / 2));
    });
    expect(await centre()).toBeLessThan(1);
    const ratio = async () => (await page.locator('#tr-view').boundingBox()).height / 844;
    expect(await ratio()).toBeGreaterThan(0.72);
    await page.locator('#tr-eye-btn').click();
    await expect(page.locator('#tr-legend')).toBeVisible();
    expect(await centre()).toBeLessThan(1);
    expect(await ratio()).toBeGreaterThan(0.62);
    // Barre de recherche juste sous les boutons ronds : pas d'espace vide entre les deux.
    const gap = await page.evaluate(() => document.getElementById('tr-search').getBoundingClientRect().top - document.getElementById('tr-help-btn').getBoundingClientRect().bottom);
    expect(gap).toBeLessThan(24);
    // Une fiche ouverte réserve sa place en bas : la carte se réduit au-dessus d'elle, elle n'est pas recouverte.
    await page.locator('#tr-eye-btn').click();
    await page.locator('#tr-search').fill('akiva');
    await page.locator('#tr-results .gen-result').first().click();
    await expect(page.locator('#tr-info')).toBeVisible();
    const bords = await page.evaluate(() => [document.getElementById('tr-view').getBoundingClientRect().bottom, document.getElementById('tr-info').getBoundingClientRect().top]);
    expect(bords[0]).toBeLessThanOrEqual(bords[1] + 1);
    expect(await ratio()).toBeGreaterThan(0.45);
    await page.locator('#tr-info .tr-info-close').click();
    await expect(page.locator('#tr-info')).toBeHidden();
});

test('tsaraat : le parcours par étapes jusqu\'au verdict, les couleurs, « Et ensuite ? », puis un cas de cohen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Tsaraat');
    expect(await visibleScreen(page)).toBe('screen-tool-tsaraat');
    expect(await page.locator('#screen-tool-tsaraat').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-tsaraat-tabs button')).toHaveText(['Parcours', 'Couleurs', 'Et ensuite ?', 'Cohen', 'Mots']);

    // Le parcours de la peau : une question à la fois, la frise avance, le chemin déjà fait s'affiche.
    await expect(page.locator('#screen-tool-tsaraat .tsa-supports button')).toHaveCount(6);
    await expect(page.locator('#screen-tool-tsaraat .tsa-question')).toContainText('Une plaie suspecte apparaît sur la peau');
    await expect(page.locator('#screen-tool-tsaraat .tsa-day')).toHaveCount(3);
    await expect(page.locator('#tsa-back')).toBeDisabled();
    await page.locator('.tsa-option[data-option="1"]').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-question')).toContainText('isolée pendant sept jours');
    await expect(page.locator('#screen-tool-tsaraat .tsa-day.is-reached')).toHaveCount(2);
    await expect(page.locator('#screen-tool-tsaraat .tsa-trail-step')).toHaveCount(1);
    await page.locator('.tsa-option[data-option="1"]').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-day.is-reached')).toHaveCount(3);
    await page.locator('.tsa-option[data-option="0"]').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-verdict.is-pur')).toContainText('Déclaré pur');
    await expect(page.locator('#screen-tool-tsaraat .tsa-verdict')).toContainText('Lévitique 13:6-8');
    await expect(page.locator('#tsa-after')).toHaveCount(0);

    // « Revenir en arrière » rouvre la dernière question ; un verdict « métsora » mène à « Et ensuite ? ».
    await page.locator('#tsa-back').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-verdict')).toHaveCount(0);
    await page.locator('.tsa-option[data-option="1"]').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-verdict.is-metsora')).toBeVisible();
    await page.locator('#tsa-after').click();
    await expect(page.locator('#tool-tsaraat-tab-ensuite')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#screen-tool-tsaraat .tsa-step')).toHaveCount(6);
    await expect(page.locator('#screen-tool-tsaraat .tsa-step[data-step="offrandes"]')).toContainText('trois dixièmes de fleur de farine');

    // La maison : jusqu'à quatre jours d'examen sur la frise, et six parcours dans l'arbre complet.
    await page.locator('#tool-tsaraat-tab-parcours').click();
    await page.locator('.tsa-supports button[data-support="maison"]').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-day')).toHaveCount(4);
    await page.locator('#screen-tool-tsaraat .tsa-tree-details summary').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-tree-leaf')).toHaveCount(6);

    // Les couleurs et les mots.
    await page.locator('#tool-tsaraat-tab-couleurs').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-color-row')).toHaveCount(8);
    await page.locator('#tool-tsaraat-tab-mots').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-word').first()).toContainText('Tsaraat');

    // Cohen : un cas, une réponse, l'explication et le score.
    await page.locator('#tool-tsaraat-tab-cohen').click();
    await expect(page.locator('#screen-tool-tsaraat .tsa-score')).toContainText('0 bonne(s) réponse(s) sur 0');
    const reponses = page.locator('#screen-tool-tsaraat .tsa-case .tsa-option');
    expect(await reponses.count()).toBeGreaterThanOrEqual(2);
    await reponses.first().click();
    await expect(page.locator('#tsa-feedback')).toBeVisible();
    await expect(page.locator('#screen-tool-tsaraat .tsa-case .tsa-option.is-right')).toHaveCount(1);
    await expect(page.locator('#screen-tool-tsaraat .tsa-score')).toContainText('sur 1');
    await page.locator('#tsa-next-case').click();
    await expect(page.locator('#tsa-feedback')).toHaveCount(0);

    await page.locator('#screen-tool-tsaraat .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('statuts et unions : le catalogue, puis le triangle père · mère · enfant, avec raisons et sources', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Statuts et unions');
    expect(await visibleScreen(page)).toBe('screen-tool-statuts');
    expect(await page.locator('#screen-tool-statuts').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-statuts-tabs button')).toHaveText(['Catalogue', 'Le triangle']);

    // Le catalogue : 18 fiches, en cinq familles ; les statuts hors calculateur le disent.
    await expect(page.locator('#screen-tool-statuts .sta-card')).toHaveCount(18);
    await expect(page.locator('#screen-tool-statuts .sta-group')).toHaveCount(5);
    await expect(page.locator('#screen-tool-statuts .sta-card[data-status="ammoni"]')).toContainText('Sennachérib');
    await expect(page.locator('#screen-tool-statuts .sta-card[data-status="ammoni"]')).toContainText('Pas dans le triangle');
    await expect(page.locator('#screen-tool-statuts .sta-card[data-status="ammoni"] .sta-try-btn')).toHaveCount(0);

    // « Essayer comme père » ouvre le triangle avec ce père déjà choisi.
    await page.locator('#screen-tool-statuts .sta-card[data-status="cohen"] .sta-try-btn[data-role="father"]').click();
    await expect(page.locator('#tool-statuts-tab-triangle')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#sta-father')).toHaveValue('cohen');
    await expect(page.locator('#sta-verdict')).toContainText('Choisissez un père et une mère');

    // Cohen + divorcée : interdit par la Torah, l'enfant est 'halal, avec la source.
    await page.locator('#sta-mother').selectOption('gerushah');
    await expect(page.locator('#sta-verdict')).toContainText('Union interdite par la Torah');
    await expect(page.locator('#sta-verdict')).toContainText('ils prennent effet');
    await expect(page.locator('#sta-child .sta-child-name')).toHaveText("'Halal / 'Halala");
    await expect(page.locator('#sta-why')).toContainText('Issouré Biah 17:1');
    await expect(page.locator('#sta-father')).toBeVisible();
    await expect(page.locator('#sta-he-father')).toHaveText('כהן');

    // Cohen + veuve : permis, l'enfant est cohen.
    await page.locator('#sta-mother').selectOption('almanah');
    await expect(page.locator('#sta-verdict')).toContainText('Union permise');
    await expect(page.locator('#sta-child .sta-child-name')).toHaveText('Cohen / Bat cohen');

    // Un non-Juif et une Juive : pas de kidouchin, l'enfant suit sa mère ; la note sur la zona.
    await page.locator('#sta-father').selectOption('nochri');
    await page.locator('#sta-mother').selectOption('israel');
    await expect(page.locator('#sta-verdict')).toContainText('sans effet');
    await expect(page.locator('#sta-child .sta-child-name')).toHaveText('Israël / Bat Israël');
    await expect(page.locator('#sta-why .sta-notes')).toContainText('zona');

    // Deux personnes hors du peuple juif : hors du champ, sans enfant.
    await page.locator('#sta-mother').selectOption('nochri');
    await expect(page.locator('#sta-verdict')).toContainText('Hors du champ');
    await expect(page.locator('#sta-child .sta-child-name')).toHaveText('—');

    // Effacer remet tout à zéro.
    await page.locator('#sta-reset').click();
    await expect(page.locator('#sta-father')).toHaveValue('');
    await expect(page.locator('#sta-mother')).toHaveValue('');

    // Pas de défilement horizontal sur un téléphone ; retour à l'Atelier.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.locator('#screen-tool-statuts .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('calendrier hébraïque : conversion dans les deux sens, fêtes de l\'année (diaspora puis Israël), mois, règle', async ({ page }) => {
    await ouvrir(page, 'Calendrier hébraïque et fêtes');
    expect(await visibleScreen(page)).toBe('screen-tool-hebrew-calendar');
    expect(await page.locator('#screen-tool-hebrew-calendar').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-hcal-tabs button')).toHaveText(['🔁 Convertir', '🕯️ Fêtes', '🌙 Mois', '📐 La règle']);

    // Grégorien → hébraïque : le 3 mars 2026 est le 14 Adar 5786, Pourim.
    await page.locator('#tool-hcal-greg').fill('2026-03-03');
    await expect(page.locator('#tool-hcal-greg-result .tool-big')).toHaveText('14 Adar 5786');
    await expect(page.locator('#tool-hcal-greg-result')).toContainText('Pourim');
    await expect(page.locator('#tool-hcal-greg-result')).toContainText('י״ד אדר תשפ״ו');
    await page.locator('#tool-hcal-greg').fill('2026-05-05');
    await expect(page.locator('#tool-hcal-greg-result')).toContainText('33e jour de l\'Omer');

    // Hébraïque → grégorien : 1 Tichri 5787 est le samedi 12 septembre 2026 ; Adar II n'existe qu'en année embolismique.
    await page.locator('#tool-hcal-year').fill('5787');
    await page.locator('#tool-hcal-month').selectOption('Tishri');
    await page.locator('#tool-hcal-day').fill('1');
    await expect(page.locator('#tool-hcal-heb-result')).toContainText('12 septembre 2026');
    await expect(page.locator('#tool-hcal-heb-result')).toContainText('Roch Hachana');
    await page.locator('#tool-hcal-year').fill('5786');
    await expect(page.locator('#tool-hcal-month option')).toHaveCount(12);
    await page.locator('#tool-hcal-year').fill('5784');
    await expect(page.locator('#tool-hcal-month option')).toHaveCount(13);
    await page.locator('#tool-hcal-month').selectOption('Nisan');
    await page.locator('#tool-hcal-day').fill('31');
    await expect(page.locator('#tool-hcal-heb-msg')).toContainText('30 jours');

    // Fêtes : l'année 5786, diaspora (Pessa'h dure 8 jours), puis Israël (7 jours).
    await page.locator('#tool-hcal-tab-feasts').click();
    await page.locator('#tool-hcal-year-nav').fill('5786');
    await page.locator('#tool-hcal-year-nav').dispatchEvent('change');
    await expect(page.locator('#hcal-feast-pessah .hcal-feast-date')).toContainText('2 avril');
    await expect(page.locator('#hcal-feast-pessah .hcal-feast-date')).toContainText('9 avril 2026');
    await page.locator('#tool-hcal-where-israel').click();
    await expect(page.locator('#hcal-feast-pessah .hcal-feast-date')).toContainText('8 avril 2026');
    await expect(page.locator('#hcal-feast-pourimkatan')).toHaveCount(0);
    await page.locator('#hcal-feast-pourim > summary').click();
    await expect(page.locator('#hcal-feast-pourim')).toContainText('Livre d\'Esther 9:20-32');
    await page.locator('#tool-hcal-where-diaspora').click();

    // Mois : 12 mois en année ordinaire, 13 en embolismique avec Adar I et Adar II.
    await page.locator('#tool-hcal-tab-months').click();
    await expect(page.locator('#tool-hcal-body .hcal-month')).toHaveCount(12);
    await page.locator('#tool-hcal-year-nav').fill('5787');
    await page.locator('#tool-hcal-year-nav').dispatchEvent('change');
    await expect(page.locator('#tool-hcal-body .hcal-month')).toHaveCount(13);
    await expect(page.locator('#tool-hcal-body .hcal-month-name', { hasText: 'Adar II' })).toHaveCount(1);

    // La règle : le cycle de 19 ans, sept années embolismiques.
    await page.locator('#tool-hcal-tab-rules').click();
    await expect(page.locator('.hcal-cycle-year')).toHaveCount(19);
    await expect(page.locator('.hcal-cycle-year.is-leap')).toHaveCount(7);
    await expect(page.locator('.hcal-cycle-year.is-chosen')).toHaveText('11');

    // Un lien vers la roue des fêtes, qui s'ouvre sur le judaïsme (même sous un profil qui ouvre le calendrier chrétien) et ramène ici.
    await page.locator('#tool-hcal-wheel').click();
    expect(await visibleScreen(page)).toBe('screen-wheel');
    await expect(page.locator('#wheel-cal')).toContainText('juif');
    await expect(page.locator('#wheel-svg')).toContainText('Tichri');
    await page.locator('#screen-wheel .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-hebrew-calendar');

    await page.locator('#screen-tool-hebrew-calendar .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('Michkan et Mikdash : plan (cour et Tabernacle, fiches, mètres), ustensiles, structure, vêtements des prêtres, Temples, liens', async ({ page }) => {
    await ouvrir(page, 'Michkan et Mikdash');
    expect(await visibleScreen(page)).toBe('screen-tool-mishkan');
    expect(await page.locator('#screen-tool-mishkan').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-mkn-tabs button')).toHaveText(['🗺️ Plan', '🕯️ Ustensiles', '🏕️ Structure', '👘 Cohen', '🏛️ Mikdash']);

    // Plan de la cour : six éléments numérotés ; l'autel de cuivre en fiche, avec ses mètres selon l'avis sur la coudée.
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn')).toHaveCount(6);
    await expect(page.locator('#tool-mkn-body .mkn-svg .mkn-item')).toHaveCount(6);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'autel de cuivre' }).click();
    await expect(page.locator('#tool-mkn-sheet')).toContainText('5 × 5 × 3 coudées');
    await expect(page.locator('#tool-mkn-sheet')).toContainText('≈ 2,4 × 2,4 × 1,44 m');
    await page.locator('#tool-mkn-opinion').selectOption('hazon');
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'autel de cuivre' }).click();
    await expect(page.locator('#tool-mkn-sheet')).toContainText('≈ 2,88 × 2,88 × 1,73 m');
    // Un élément du dessin se touche aussi.
    await page.locator('#tool-mkn-body .mkn-svg .mkn-item[data-id="tabernacle"]').dispatchEvent('click');
    await expect(page.locator('#tool-mkn-sheet')).toContainText('30 × 10 coudées');

    // Le Tabernacle de l'intérieur : huit éléments, la ménorah (18 palmes, sept lampes).
    await page.locator('#tool-mkn-view-tabernacle').click();
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn')).toHaveCount(8);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'ménorah' }).click();
    await expect(page.locator('#tool-mkn-sheet')).toContainText('18 palmes');
    await expect(page.locator('#tool-mkn-sheet')).toContainText('7 lampes');

    // Le camp : douze tribus, quatre côtés des Lévites, le Tabernacle ; une tribu en fiche, avec ses deux recensements.
    await page.locator('#tool-mkn-view-camp').click();
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn')).toHaveCount(16);
    await expect(page.locator('#tool-mkn-body .mkn-svg .mkn-item')).toHaveCount(17);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'Juda' }).click();
    await expect(page.locator('#tool-mkn-sheet')).toContainText('74 600');
    await expect(page.locator('#tool-mkn-sheet')).toContainText('76 500');
    await expect(page.locator('#tool-mkn-sheet')).toContainText('porte la bannière du camp');
    await expect(page.locator('#tool-mkn-sheet')).toContainText('bleu ciel');
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'Kéhat' }).click();
    await expect(page.locator('#tool-mkn-sheet')).toContainText('8 600');
    await expect(page.locator('#tool-mkn-sheet')).toContainText("l'arche");

    // Ustensiles : six fiches, avec un dessin chacune.
    await page.locator('#tool-mkn-tab-utensils').click();
    await expect(page.locator('#tool-mkn-body .mkn-card')).toHaveCount(6);
    await expect(page.locator('#tool-mkn-body .mkn-card .mkn-icon')).toHaveCount(6);
    await page.locator('#tool-mkn-body .mkn-card', { hasText: "L'arche de l'alliance" }).locator('summary').click();
    await expect(page.locator('#tool-mkn-body .mkn-card', { hasText: "L'arche de l'alliance" })).toContainText('Exode 25:10-22');

    // Structure : 48 planches dessinées (20 + 20 + 6 + 2), quatre couches de toit, fiches.
    await page.locator('#tool-mkn-tab-structure').click();
    await expect(page.locator('#tool-mkn-body .mkn-svg').first().locator('.mkn-plank')).toHaveCount(48);
    await expect(page.locator('#tool-mkn-body .mkn-svg').first().locator('.mkn-plank.is-corner')).toHaveCount(2);
    await expect(page.locator('#tool-mkn-body .mkn-layer-line')).toHaveCount(4);
    await expect(page.locator('#tool-mkn-body .mkn-card')).toHaveCount(8);

    // Cohen : quatre vêtements du prêtre, huit pour le grand prêtre (turban : mitsnefet), quatre en lin blanc à Yom Kippour ; douze pierres.
    await page.locator('#tool-mkn-tab-cohen').click();
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn')).toHaveCount(8);
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'mitsnefet' })).toHaveCount(1);
    // Le pectoral détaillé n'apparaît que dans la section du pectoral ; la plaque d'or a le sien.
    await expect(page.locator('#tool-mkn-body .mkn-stone')).toHaveCount(0);
    await expect(page.locator('#tool-mkn-zoom')).toHaveCount(0);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'pectoral' }).click();
    await expect(page.locator('#tool-mkn-body .mkn-stone')).toHaveCount(12);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'pectoral' }).click();
    // Les pierres se lisent de droite à gauche : Odem (la première) est à droite de Pitda, qui est à droite de Bareket ; chaque tuile porte sa tribu.
    const stoneX = async (name) => (await page.locator('#tool-mkn-body .mkn-stone', { hasText: name }).boundingBox()).x;
    expect(await stoneX('Odem')).toBeGreaterThan(await stoneX('Pitda'));
    expect(await stoneX('Pitda')).toBeGreaterThan(await stoneX('Bareket'));
    await expect(page.locator('#tool-mkn-body .mkn-stone', { hasText: 'Odem' })).toContainText('Ruben');
    await expect(page.locator('#tool-mkn-body .mkn-stone', { hasText: 'Yachpé' })).toContainText('Benjamin');
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'plaque frontale' }).click();
    await expect(page.locator('#tool-mkn-body .mkn-stone')).toHaveCount(0);
    await expect(page.locator('#tool-mkn-sheet')).toContainText('Consacré à l\'Éternel');
    await expect(page.locator('#tool-mkn-zoom .mkn-engraving')).toHaveCount(2);
    await expect(page.locator('#tool-mkn-zoom')).toContainText('Soucca 5a');
    await expect(page.locator('#tool-mkn-zoom')).toContainText('Raavad');
    await page.locator('#tool-mkn-tsits-one').click();
    await expect(page.locator('#tool-mkn-zoom .mkn-engraving')).toHaveCount(1);
    await expect(page.locator('#tool-mkn-zoom')).toContainText('Rome');
    await page.locator('#tool-mkn-tsits-two').click();
    await expect(page.locator('#tool-mkn-zoom .mkn-engraving')).toHaveCount(2);
    await expect(page.locator('#tool-mkn-zoom')).toContainText('קדש ליהוה');
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'robe' }).click();
    await expect(page.locator('#tool-mkn-zoom')).toContainText('clochette');
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'éphod' }).click();
    await expect(page.locator('#tool-mkn-zoom .mkn-name')).toHaveCount(12);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'ceinture' }).click();
    await expect(page.locator('#tool-mkn-zoom')).toHaveCount(0);
    await page.locator('#tool-mkn-who-all').click();
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn')).toHaveCount(4);
    await page.locator('#tool-mkn-who-kippur').click();
    await expect(page.locator('#tool-mkn-body .mkn-legend-btn')).toHaveCount(4);
    await page.locator('#tool-mkn-body .mkn-legend-btn', { hasText: 'ceinture' }).click();
    await expect(page.locator('#tool-mkn-sheet')).toContainText('lin blanc');

    // Mikdash : quatre édifices, six lignes chacun.
    await page.locator('#tool-mkn-tab-mikdash').click();
    await expect(page.locator('#tool-mkn-body .mkn-temple')).toHaveCount(4);
    await page.locator('#mkn-temple-first > summary').click();
    await expect(page.locator('#mkn-temple-first .mkn-row')).toHaveCount(6);
    await expect(page.locator('#mkn-temple-first')).toContainText('60 × 20 × 30 coudées');

    // Les lieux, du plus large au plus saint : onze marches, une règle par lieu.
    await expect(page.locator('#tool-mkn-holiness .mkn-step')).toHaveCount(11);
    await page.locator('#tool-mkn-holiness .mkn-legend-btn', { hasText: 'parvis des femmes' }).click();
    await expect(page.locator('#tool-mkn-holiness')).toContainText('tevoul yom');
    await page.locator('#tool-mkn-holiness .mkn-legend-btn', { hasText: 'Saint des saints' }).click();
    await expect(page.locator('#tool-mkn-holiness')).toContainText('Yom Kippour');

    // Liens vers les cartes voisines, et retour ici.
    await page.locator('#tool-mkn-link-calendar').click();
    expect(await visibleScreen(page)).toBe('screen-tool-hebrew-calendar');
    await page.locator('#screen-tool-hebrew-calendar .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-mishkan');
    await page.locator('#screen-tool-mishkan .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('offrandes et sacrifices : le rituel, où et comment (abattage, sang sur l\'autel, viande, délai)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Offrandes et sacrifices');
    await page.locator('#tool-korbanot-tab-rituel').click();
    expect(await page.locator('#screen-tool-korbanot').innerText()).not.toContain('tools.');
    await expect(page.locator('#tool-korbanot-body .kor-chips button')).toHaveCount(11);
    await expect(page.locator('#kor-ritual-card')).toContainText('Ola de bétail');
    await expect(page.locator('#kor-ritual-card')).toContainText('au côté nord de l\'autel');
    await expect(page.locator('#kor-ritual-card .kor-ritual-blood')).toHaveCount(2);        // angles nord-est et sud-ouest
    // La \'hatat extérieure : les quatre cornes, la viande mangée dans la cour, jusqu'à minuit.
    await page.locator('#kor-ritual-hatatOut').click();
    await expect(page.locator('#kor-ritual-card .kor-ritual-horn.is-blood')).toHaveCount(4);
    await expect(page.locator('#kor-ritual-card')).toContainText('cohanim mâles');
    await expect(page.locator('#kor-ritual-card .kor-ritual-eat')).toHaveCount(1);
    // Les chelamim : abattus partout dans la cour, mangés pendant deux jours et une nuit.
    await page.locator('#kor-ritual-shelamim').click();
    await expect(page.locator('#kor-ritual-card')).toContainText('Deux jours et la nuit');
    await expect(page.locator('#kor-ritual-card .kor-ritual-slaughter.is-court')).toHaveCount(1);
    // La \'hatat intérieure : pas de sang sur l'autel extérieur, rien à manger.
    await page.locator('#kor-ritual-hatatIn').click();
    await expect(page.locator('#kor-ritual-card .kor-ritual-blood')).toHaveCount(0);
    await expect(page.locator('#kor-ritual-card')).toContainText('Rien à manger');
    await expect(page.locator('#kor-ritual-card .kor-ritual-eat')).toHaveCount(0);
});

test('généalogie : le menu « Catégories » (origines et époques), les 48 prophètes de Rachi et la chronologie des deux datations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await ouvrir(page, 'Généalogie biblique');
    expect(await visibleScreen(page)).toBe('screen-tool-genealogy');
    // Le menu est à droite des repères « Hommes » et « Femmes », et fermé.
    await expect(page.locator('.gen-legend #gen-cat-toggle')).toBeVisible();
    await expect(page.locator('#gen-cat-menu')).toBeHidden();
    await page.locator('#gen-cat-toggle').click();
    await expect(page.locator('#gen-cat-menu')).toBeVisible();
    await expect(page.locator('#gen-cat-menu .gen-cat-btn')).toHaveCount(12);
    await expect(page.locator('#gen-cat-menu .gen-cat-group')).toHaveText(['Origines', 'Époques']);
    // Une catégorie d'origines : dix générations d'Adam à Noé.
    await page.locator('#gen-cat-ten').click();
    await expect(page.locator('#gen-cat-menu')).toBeHidden();
    await expect(page.locator('#gen-cat-panel')).toBeVisible();
    await expect(page.locator('#gen-cat-panel .gen-result')).toHaveCount(10);
    await expect(page.locator('#gen-cat-toggle')).toContainText('Dix générations');
    await expect(page.locator('#gen-cat-panel .gen-result').last()).toHaveText('Noé');
    // Les soixante-dix nations, numérotées.
    await page.locator('#gen-cat-toggle').click();
    await page.locator('#gen-cat-nations').click();
    await expect(page.locator('#gen-cat-panel .gen-result')).toHaveCount(70);
    await expect(page.locator('#gen-cat-panel .gen-result').first()).toContainText('1 ·');
    // Les rois de Juda : un nom mène à sa place, la carte est mise en valeur et entourée de la couleur de la catégorie.
    await page.locator('#gen-cat-toggle').click();
    await page.locator('#gen-cat-judah').click();
    await expect(page.locator('#gen-cat-panel .gen-result')).toHaveCount(20);
    await page.locator('#gen-cat-panel .gen-result', { hasText: 'Josaphat' }).click();
    await expect(page.locator('#gen-stage .gen-card.is-focus')).toContainText('Josaphat');
    await expect(page.locator('#gen-stage .gen-card.is-cat').first()).toBeVisible();
    // Les prophétesses sont des femmes.
    await page.locator('#gen-cat-toggle').click();
    await page.locator('#gen-cat-prophetesses').click();
    await expect(page.locator('#gen-cat-panel .gen-result.is-woman')).toHaveCount(6);
    // Les 48 prophètes : 46 noms numérotés puis la ligne des deux inconnus, avec le verset de chacun.
    await page.locator('#gen-cat-toggle').click();
    await page.locator('#gen-cat-prophets48').click();
    await expect(page.locator('#gen-cat-panel .gen-p48-row')).toHaveCount(47);
    await expect(page.locator('#gen-cat-panel .gen-p48-row').first()).toContainText('Abraham');
    await expect(page.locator('#gen-cat-panel .gen-p48-row').first()).toContainText('Genèse 20:7');
    await expect(page.locator('#gen-cat-panel .gen-p48-row.is-unknown')).toContainText('47–48');
    await expect(page.locator('#gen-cat-panel')).toContainText('Rachi');
    await expect(page.locator('#gen-cat-panel .gen-p48-row', { hasText: 'Chemaya' })).toContainText('Daniel');
    // La chronologie : les repères des deux datations (423 contre 586), puis les règnes selon le chronologue choisi.
    await page.locator('#gen-cat-toggle').click();
    await page.locator('#gen-cat-chrono').click();
    await expect(page.locator('#gen-cat-panel .gen-chrono-anchors')).toContainText('423 av. J.-C.');
    await expect(page.locator('#gen-cat-panel .gen-chrono-anchors')).toContainText('586 av. J.-C.');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row')).toHaveCount(39);
    await expect(page.locator('#gen-cat-panel .gen-chrono-row').first()).toContainText('931–913');
    await page.locator('#gen-chrono-scholar').selectOption('galil');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row').first()).toContainText('931–914');
    // La datation de la tradition, roi par roi : années de la création, ancrées sur les totaux du Seder Olam.
    await page.locator('#gen-chrono-scholar').selectOption('tradition');
    await expect(page.locator('#gen-cat-panel')).toContainText('155 ans');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row').first()).toContainText('2964–2981 AM');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row').first()).toContainText('797–780 av. J.-C.');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row', { hasText: 'Joas' }).first()).toContainText('3061–3101 AM');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row', { hasText: 'Sédécias' })).toContainText('3326–3337 AM');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row', { hasText: 'Pekah' }).last()).toContainText('en l\'an 52 d\'Ozias');
    await page.locator('#gen-chrono-scholar').selectOption('galil');
    await expect(page.locator('#gen-cat-panel .gen-chrono-row').first()).toContainText('931–914');
    // Fermer la catégorie.
    await page.locator('#gen-cat-panel .gen-cat-close').click();
    await expect(page.locator('#gen-cat-panel')).toBeHidden();
    await expect(page.locator('#gen-cat-toggle')).toContainText('Catégories');
});


test('bibliothèque juive : œuvres par période ou par genre, recherche, fiche, lien vers l’auteur dans la chaîne', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Bibliothèque juive' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-library');
    expect(await page.locator('#screen-tool-library').innerText()).not.toContain('tools.');
    const total = await page.evaluate(() => LibraryCore.WORKS.length);
    await expect(page.locator('#tool-lib-list .lib-item')).toHaveCount(total);
    // Par période : les œuvres des Richonim seulement.
    await page.locator('#tool-lib-filters .tool-history-chip', { hasText: 'Richonim' }).click();
    await expect(page.locator('#tool-lib-list .lib-item')).toHaveCount(await page.evaluate(() => LibraryCore.ofEra('richonim').length));
    // Par genre : la Kabbale.
    await page.locator('#tool-lib-modes .tool-history-chip', { hasText: 'Par genre' }).click();
    await page.locator('#tool-lib-filters .tool-history-chip', { hasText: 'Kabbale' }).click();
    await expect(page.locator('#tool-lib-list .lib-item')).toHaveCount(await page.evaluate(() => LibraryCore.ofGenre('kabbale').length));
    // Recherche, puis fiche d'une œuvre : l'attribution traditionnelle et le lien vers l'auteur.
    await page.locator('#tool-lib-filters .tool-history-chip', { hasText: 'Tout' }).click();
    await page.locator('#tool-lib-search').fill('zohar');
    await expect(page.locator('#tool-lib-list .lib-item')).toHaveCount(1);
    await page.locator('#tool-lib-list .lib-head').click();
    await expect(page.locator('#tool-lib-list .lib-body')).toContainText('Chimon bar Yohaï');
    await page.locator('#tool-lib-list .lib-body .btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    await expect(page.locator('#tr-stage .tr-card.is-focus .tr-name')).toContainText('Moché de Léon');
    await page.locator('#screen-tool-transmission .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-library');
});


test('pur et impur : signes, tableau filtré, oiseaux, sauterelles, mélanges', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Pur et impur' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-foodlaws');
    expect(await page.locator('#screen-tool-foodlaws').innerText()).not.toContain('tools.');
    // Signes : cinq fiches ; la première parle du pied fendu et de la rumination.
    await expect(page.locator('#tool-food-body [data-sign]')).toHaveCount(5);
    await expect(page.locator('#tool-food-body [data-sign="terre"]')).toContainText('rumination');
    // Animaux : filtrer les quadrupèdes interdits donne les quatre à un seul signe.
    await page.locator('#tool-food-tab-animaux').click();
    await expect(page.locator('#food-rows .kor-card')).toHaveCount(await page.evaluate(() => FoodLawsData.ANIMALS.length));
    await page.locator('#food-f-cat').selectOption('terre');
    await page.locator('#food-f-status').selectOption('impur');
    await expect(page.locator('#food-rows .kor-card')).toHaveCount(4);
    await expect(page.locator('#food-rows')).toContainText('Le porc');
    await page.locator('#food-f-signs').selectOption('hoof');
    await expect(page.locator('#food-rows .kor-card')).toHaveCount(1);
    await page.locator('#food-reset').click();
    await expect(page.locator('#food-rows .kor-card')).toHaveCount(await page.evaluate(() => FoodLawsData.ANIMALS.length));
    // Oiseaux : 22 noms ; ceux du Deutéronome seul sont deux.
    await page.locator('#tool-food-tab-oiseaux').click();
    await expect(page.locator('#food-b-rows .kor-card')).toHaveCount(22);
    await page.locator('#food-f-source').selectOption('dt');
    await expect(page.locator('#food-b-rows .kor-card')).toHaveCount(2);
    // Sauterelles : tous les signes cochés donnent un verdict positif.
    await page.locator('#tool-food-tab-sauterelles').click();
    await expect(page.locator('#food-locust-verdict')).toContainText('Il manque');
    for (const id of ['legs', 'jump', 'wings', 'cover']) await page.locator('#food-locust-' + id).check();
    await expect(page.locator('#food-locust-verdict')).toContainText('quatre signes sont réunis');
    // Mélanges : viande et lait.
    await page.locator('#tool-food-tab-melanges').click();
    await page.locator('#food-f-mix').selectOption('viande');
    await expect(page.locator('#food-m-rows .kor-card')).toHaveCount(1);
    await expect(page.locator('#food-m-rows')).toContainText('trois');
    // Aujourd'hui : une seule entrée dans la rangée principale ; elle ouvre trois liens sur une ligne (Quadrupèdes | Poissons | Oiseaux).
    await expect(page.locator('#tool-food-today')).toBeHidden();
    await page.locator('#tool-food-tab-today').click();
    await expect(page.locator('#tool-food-today .final-link')).toHaveText(['Quadrupèdes', 'Poissons', 'Oiseaux']);
    await page.locator('#tool-food-tab-poissons').click();
    await expect(page.locator('#tool-food-tab-poissons')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-food-tab-today')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#tool-food-tab-signes').click();
    await expect(page.locator('#tool-food-today')).toBeHidden();
    await page.locator('#screen-tool-foodlaws .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('arbres (généalogie, chaîne de transmission) : deux doigts qui s\'écartent agrandissent, qui se rapprochent rétrécissent ; les boutons − / + restent', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const cdp = await page.context().newCDPSession(page);
    const pincer = async (selecteur, depart, arrivee) => {
        const box = await page.locator(selecteur).boundingBox();
        const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
        const doigts = d => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }];
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: doigts(depart) });
        const pas = 10;
        const sens = arrivee > depart ? 1 : -1;
        for (let d = depart + sens * pas; sens > 0 ? d <= arrivee : d >= arrivee; d += sens * pas) {
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: doigts(d) });
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const echelle = id => page.locator(`#${id}`).evaluate(el => el.getBoundingClientRect().width / el.offsetWidth);

    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Généalogie biblique' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-genealogy');
    const gen0 = await echelle('gen-stage');
    await pincer('#gen-view', 20, 90);
    const gen1 = await echelle('gen-stage');
    expect(gen1).toBeGreaterThan(gen0);
    await pincer('#gen-view', 90, 10);
    expect(await echelle('gen-stage')).toBeLessThan(gen1);
    // Le bouton − rétrécit toujours, depuis le plus grand cran.
    await pincer('#gen-view', 20, 90);
    const gen2 = await echelle('gen-stage');
    await page.locator('#screen-tool-genealogy .btn[aria-label="Rétrécir"]').click();
    expect(await echelle('gen-stage')).toBeLessThan(gen2);
    // « Retour » ramène à l'Atelier, d'où l'outil a été ouvert.
    await page.locator('#screen-tool-genealogy .back-btn').click();
    await expect(page.locator('#screen-tools')).toBeVisible();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Chaîne de transmission' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    const tr0 = await echelle('tr-stage');
    await pincer('#tr-view', 20, 90);
    expect(await echelle('tr-stage')).toBeGreaterThan(tr0);
    expect(errors).toEqual([]);
});
