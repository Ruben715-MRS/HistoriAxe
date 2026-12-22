// Le parcours des écrans de l'app, partagé par les tests qui doivent « tout
// voir » : l'inventaire clavier (e2e/clavier.spec.js) et les contrastes
// (e2e/contrastes.spec.js).
//
// Deux tests, un seul parcours : un écran ajouté ici est contrôlé des deux
// côtés à la fois. Avec deux parcours recopiés, ils s'écarteraient dès le
// premier écran oublié dans l'un des deux.

const { openThemeCard } = require('./fixtures');

async function attendreLePack(page) {
    await page.waitForFunction(
        () => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')),
        null,
        { timeout: 45_000 }
    );
}

// Le révélé d'un mode apparaît par un fondu : le mesurer en route, c'est mesurer des couleurs à moitié
// transparentes (un « #dc9ea0 » là où le texte est rouge). On attend donc la fin des animations.
async function revelationPosee(page) {
    await page.waitForSelector('#whois-reveal:not(.hidden)');
    await page.evaluate(() => Promise.all(document.getAnimations().map(a => a.finished.catch(() => null))));
}

// Parcourt une trentaine d'écrans et de modales, et appelle
// `surChaqueEcran(etape)` quand chacun est affiché. `etape` est un libellé
// lisible, pour que l'échec d'un test dise OÙ regarder.
async function parcourirLesEcrans(page, surChaqueEcran) {
    await attendreLePack(page);

    // Un historique, pour que le hub de révision et le Défi de simultanéité aient du contenu.
    await page.evaluate(() => {
        const srs = {}; let n = 0;
        (function w(ns) { ns.forEach(x => { (x.themes || []).forEach(t => (t.events || []).forEach(e => { if (n < 40 && typeof e.date === 'number') { srs[e.id] = { box: 1, lastReviewed: Date.now(), failCount: 2, successCount: 0 }; n++; } })); if (x.subcategories) w(x.subcategories); }); })(window.bdd);
        localStorage.setItem('historiaxe_srs_v1', JSON.stringify(srs));
    });

    await surChaqueEcran('accueil');
    await page.evaluate(() => showScreen('screen-categories')); await surChaqueEcran('catégories');
    await page.evaluate(() => openHomeTab('explore')); await surChaqueEcran('explorer');
    await page.locator('#tab-geo').click(); await surChaqueEcran('géographie');
    await page.evaluate(() => openGeoArea('france')); await surChaqueEcran('géographie : France');
    // La Grande Frise : l'écran, puis la fiche d'une période d'empire (sa voie, ses aires surlignées).
    await page.evaluate(() => openTool('grandefrise', 'screen-categories'));
    await page.waitForSelector('#gf-view .gf-stage'); await surChaqueEcran('grande frise : horizontale (défaut, téléphone)');
    await page.evaluate(() => gfSetOrient('v')); await page.waitForSelector('#gf-view .gf-vstage'); await surChaqueEcran('grande frise : verticale (choix du menu)');
    await page.evaluate(() => gfSetOrient('h')); await page.waitForSelector('#gf-view .gf-stage');
    await page.evaluate(() => { gfScrollToYear(1450, false); gfSelect('period', gfModel.periods.find(p => p.name === 'Empire ottoman').id); });
    await surChaqueEcran('grande frise : fiche d’une période');
    await page.evaluate(() => { gfOpenSearch(); toolEl('gf-search').value = 'rome'; gfOnSearch(); });
    await surChaqueEcran('grande frise : recherche');
    await page.evaluate(() => { gfCloseSearch(); gfSetOrient('h'); gfSelect('period', gfModel.chemin[0].id); });
    await surChaqueEcran('grande frise : horizontale, fiche d’un monde du Chemin');
    await page.evaluate(() => { gfSetOrient('auto'); openHomeTab('explore'); });
    await page.locator('#tab-me').click(); await surChaqueEcran('moi');
    await page.evaluate(() => openHomeTab('today'));
    await page.locator('#btn-challenge-portrait').click(); await surChaqueEcran('portrait du jour');
    await page.locator('#whois-options .whois-option').first().click();
    await revelationPosee(page); await surChaqueEcran('portrait du jour : révélé');
    await page.locator('#whois-continue').click();
    await page.evaluate(() => openHomeTab('explore'));
    await page.locator('#theme-search-input').fill('rome');
    await page.waitForTimeout(400); await surChaqueEcran('résultats de recherche');
    await page.evaluate(() => clearThemeSearch());
    await page.evaluate(() => showScreen('screen-revision-hub')); await surChaqueEcran('hub de révision');
    await page.evaluate(() => switchRevisionHubTab('progress'));
    await page.waitForTimeout(300); await surChaqueEcran('progression');
    // L'Atlas : l'écran, puis sa feuille d'événements ouverte sur la plus grosse pile de lieu précis. La carte
    // (WebGL, fond réseau) n'est pas attendue : on ne regarde que les commandes que le DOM porte.
    await page.evaluate(() => showScreen('screen-atlas'));
    await page.waitForFunction(() => typeof atlasModel !== 'undefined' && atlasModel !== null, null, { timeout: 30_000 });
    await surChaqueEcran('atlas');
    await page.evaluate(() => {
        let best = null;
        atlasModel.index.forEach((pile, key) => { if (pile.prec !== 'z' && (!best || pile.items.length > best.items.length)) best = Object.assign({ key }, pile); });
        atlasShowPiles([best.key]);
    });
    await surChaqueEcran('atlas : événements d\u2019un lieu');
    await page.evaluate(() => { closeAtlasSheet(); showScreen('screen-categories'); });
    await page.evaluate(() => { const ci = bdd.findIndex(c => c.subcategories); selectedCategoryIndex = ci; selectedSubcategoryIndex = null; showScreen('screen-subcategories'); }); await surChaqueEcran('sous-catégories');
    // Personnages illustres : le bouton de la galerie et ses trois ordres, la galerie, une fiche ouverte de là.
    await page.evaluate(() => { selectedCategoryIndex = bdd.findIndex(c => c.nom === 'Personnages illustres'); selectedSubcategoryIndex = []; showScreen('screen-subcategories'); }); await surChaqueEcran('personnages illustres');
    await page.evaluate(() => document.getElementById('modal-collection').classList.remove('hidden')); await surChaqueEcran('choix de la collection de portraits');
    await page.locator('#modal-collection .close-btn').click();
    await page.locator('#btn-gallery').click(); await surChaqueEcran('galerie : choix de l’ordre');
    await page.locator('#gallery-order-picker [data-order="famille"]').click();
    await page.waitForSelector('#gallery-container .gallery-card'); await surChaqueEcran('galerie des portraits');
    await page.locator('#gallery-container .gallery-card').first().click(); await surChaqueEcran('fiche ouverte depuis la galerie');
    await page.locator('#modal-details .close-btn').click();
    // Mode collection : cartes en noir et blanc, compteur, fiche d'un personnage pas encore rencontré.
    await page.evaluate(() => { appSettings.portraitCollection = 'bw'; settingsSave(appSettings); initGallery(); });
    await surChaqueEcran('galerie en mode collection');
    await page.locator('#gallery-container .gallery-card').first().click(); await surChaqueEcran('fiche d’un portrait à débloquer');
    await page.locator('#modal-details .close-btn').click();
    await page.evaluate(() => { appSettings.portraitCollection = 'color'; settingsSave(appSettings); });
    await page.evaluate(() => { const ci = bdd.findIndex(c => (c.themes || []).length); selectedCategoryIndex = ci; selectedSubcategoryIndex = null; showScreen('screen-themes'); }); await surChaqueEcran('thèmes');

    // Leçons : la classe de 5e, une leçon en cahier avec un quiz corrigé, « L'essentiel », puis les principales sortes de cartes.
    await page.evaluate(() => openClasse('5e', 'screen-themes')); await page.waitForSelector('#classe-list .lecon-row');
    for (const m of ['histoire', 'emc']) { await page.evaluate(x => classeSetMatiere(x), m); await surChaqueEcran('classe de 5e : ' + m); }
    await page.evaluate(() => openLecon('changement-climatique', 'screen-classe', 'cahier'));
    await page.waitForSelector('#lecon-cahier .lecon-quiz-btn');
    await page.evaluate(() => document.querySelectorAll('#lecon-cahier .lecon-quiz-btn:last-of-type').forEach(b => b.click())); await surChaqueEcran('leçon : cahier, quiz corrigé');
    await page.locator('.lecon-essentiel-btn').click(); await surChaqueEcran('leçon : l’essentiel');
    await page.evaluate(() => leconSetVue('cartes'));
    for (const type of ['couverture', 'essentiel', 'mot', 'fin']) {
        await page.evaluate(x => { leconCarte = LeconsCore.cartes(leconCurrent).findIndex(c => c.type === x); renderLeconCarte(); const f = document.querySelector('.lecon-flip'); if (f) f.click(); }, type);
        await surChaqueEcran('leçon : carte ' + type);
    }

    await openThemeCard(page, 'thm_aut'); await surChaqueEcran('axes');
    await page.locator('#axes-continue-btn').click(); await surChaqueEcran('modes');
    await page.evaluate(() => openSelectionMode()); await surChaqueEcran('sélection');
    await page.evaluate(() => showScreen('screen-modes'));
    await page.locator('#mode-card-classic').click(); await page.waitForSelector('#screen-game:not(.hidden)'); await surChaqueEcran('frise');
    await page.evaluate(() => showScreen('screen-modes'));
    for (const [carte, etape] of [['.quiz-card', 'quiz'], ['.periodes-card', 'périodes'], ['.avap-card', 'avant/après'],
        ['.fil-card', 'fil du temps'], ['.ecart-card', 'écart'], ['#mode-card-simultaneity', 'simultanéité'],
        ['#mode-card-ordre', 'remise en ordre'], ['#mode-card-curseur', 'curseur'], ['#mode-card-intrus', 'intrus']]) {
        await page.locator(carte).click(); await surChaqueEcran(etape);
        await page.evaluate(() => { currentMode = 'classic'; showScreen('screen-modes'); });
    }
    // Qui est-ce ? : un panthéon, son mode, la question, puis la fiche révélée.
    await page.evaluate(() => { const t = getAllThemesWithPath().find(x => x.theme.id === 'pan_fr'); openThemeAt(t.ci, t.si, t.ti); });
    await page.waitForSelector('#screen-axes:not(.hidden), #screen-modes:not(.hidden)');
    if (await page.locator('#screen-axes').isVisible()) await page.locator('#axes-continue-btn').click();
    await surChaqueEcran('modes d’un panthéon');
    await page.locator('#mode-card-whois').click(); await surChaqueEcran('qui est-ce');
    await page.locator('#whois-options .whois-option').first().click();
    await revelationPosee(page); await surChaqueEcran('qui est-ce : révélé');
    await page.evaluate(() => { currentMode = 'classic'; showScreen('screen-modes'); });
    await page.evaluate(() => showScreen('screen-end')); await surChaqueEcran('fin de partie');
    await page.evaluate(() => { openProfileModal(); }); await surChaqueEcran('profil');
    await page.evaluate(() => closeProfileModal());
    // Villes du monde : le menu, un QCM avec sa correction, puis « Ville de l'histoire » (la carte, la fiche du fait et sa description).
    await page.evaluate(() => openCitiesMenu('screen-arcade')); await surChaqueEcran('villes du monde : menu');
    await page.evaluate(() => openCityGame('capital')); await page.waitForSelector('#cities-play:not(.hidden)'); await surChaqueEcran('villes du monde : question');
    await page.evaluate(() => { const q = cityGameQuestions[cityGameIndex]; document.querySelectorAll('#cities-options .quiz-option')[q.options.findIndex(o => o.id !== q.target)].click(); });
    await surChaqueEcran('villes du monde : mauvaise réponse corrigée');
    await page.evaluate(() => { openCitiesMenu(); openCityGame('history'); });
    await page.waitForSelector('#cities-play:not(.hidden)'); await surChaqueEcran('ville de l’histoire : question');
    await page.evaluate(() => { const c = cityGameById(cityGameQuestions[cityGameIndex].target); cityGameTap(c.lon, c.lat); });
    await page.waitForSelector('#cities-fact-desc:not(.hidden)'); await surChaqueEcran('ville de l’histoire : réponse et description');
    for (const ouvrir of ['openSettings()', 'openLeaderboard()', 'openAddThemeModal()', 'openAddEventModal()', 'openScoringInfo()']) {
        await page.evaluate(code => { try { (new Function(code))(); } catch (e) { } }, ouvrir);
        await surChaqueEcran('modale ' + ouvrir);
        await page.evaluate(() => document.querySelectorAll('.modal-overlay').forEach(m => m.classList.add('hidden')));
    }
}

module.exports = { attendreLePack, parcourirLesEcrans };
