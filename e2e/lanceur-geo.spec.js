// Le lanceur des jeux de géographie (js/app/geo-launch.js, js/geoLaunchCore.js) : dans les six écrans de jeux, les jeux sont rangés
// par façon de jouer, et chacun s'ouvre sur le même panneau (aperçu, règle, réglages du jeu, « Jouer »).

const { test, expect, visibleScreen, launchGeoGame, reglageChip, openSalleDeJeux } = require('./fixtures');
const GeoHubCore = require('../js/geoHubCore.js');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-categories');
        initCategories();
    });
});

const MENUS = [
    ['geoquiz', 'openGeoQuizMenu', 'screen-geoquiz', 13], ['cities', 'openCitiesMenu', 'screen-cities', 6],
    ['admin', 'openAdminMenu', 'screen-admin', 4], ['france', 'openFranceMenu', 'screen-france', 7],
    ['geogames', 'openGeoGamesMenu', 'screen-geogames', 12], ['writingquiz', 'openWritingQuizMenu', 'screen-writingquiz', 3]
];

test('chaque jeu des six écrans ouvre son panneau : un aperçu, une règle, au moins un réglage, « Jouer »', async ({ page }) => {
    for (const [screen, open, id, count] of MENUS) {
        await page.evaluate(fn => window[fn]('screen-arcade'), open);
        expect(await visibleScreen(page)).toBe(id);
        const cards = page.locator('#geolaunch-' + screen + ' .gl-card');
        await expect(cards).toHaveCount(count);
        // Les groupes suivent l'ordre des façons de jouer ; aucun n'est vide.
        const groups = await page.locator('#geolaunch-' + screen + ' .gl-group').evaluateAll(els => els.map(g => g.querySelectorAll('.gl-card').length));
        expect(groups.every(n => n > 0)).toBe(true);
        for (let i = 0; i < count; i++) {
            await cards.nth(i).click();
            const sheet = page.locator('#geolaunch-sheet');
            await expect(sheet).toBeVisible();
            await expect(page.locator('#geolaunch-title')).not.toBeEmpty();
            await expect(page.locator('#geolaunch-rule')).not.toBeEmpty();
            await expect(page.locator('#geolaunch-preview > svg')).toHaveCount(1);
            expect(await page.locator('#geolaunch-rows .gl-row').count()).toBeGreaterThan(0);
            await expect(page.locator('#geolaunch-play')).toBeFocused();
            await page.keyboard.press('Escape');
            await expect(sheet).toBeHidden();
            await expect(cards.nth(i)).toBeFocused();
        }
    }
});

test('le panneau garde le clavier (Tab boucle), se ferme d\'un toucher à côté', async ({ page }) => {
    await page.evaluate(() => openWritingQuizMenu('screen-arcade'));
    await launchGeoGame(page, 'writingquiz.order', [], { jouer: false });
    // close, 3 écritures, 4 rythmes, Jouer : Tab depuis « Jouer » revient au début.
    await page.keyboard.press('Tab');
    await expect(page.locator('#geolaunch-sheet .gl-close')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#geolaunch-play')).toBeFocused();
    await page.mouse.click(10, 10);
    await expect(page.locator('#geolaunch-sheet')).toBeHidden();
});

test('Régions et départements : le territoire se choisit dans le panneau ; « Les régions » sur la carte n\'a que le rythme', async ({ page }) => {
    await page.evaluate(() => openFranceMenu('screen-arcade'));
    await expect(page.locator('#geolaunch-france .gl-group-title')).toHaveText(['Situer', 'Reconnaître', 'Nommer']);
    await launchGeoGame(page, 'france.reg_locate', [], { jouer: false });
    await expect(page.locator('#geolaunch-rows .gl-row')).toHaveCount(1);
    await expect(page.locator('#geolaunch-rows [data-row="pace"]')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await launchGeoGame(page, 'france.dep_code', [['level', 'Difficile']], { jouer: false });
    await expect(page.locator('#fr-scope option')).toHaveCount(15);   // métropole, tout, 13 régions
    await page.locator('#fr-scope').selectOption('53');
    await expect(page.locator('#geolaunch-sheet [data-row="level"] .gl-row-hint')).toHaveText('4 départements dans ce territoire et cette difficulté.');
    expect(await page.evaluate(() => localStorage.getItem('historiaxe_france_scope'))).toBe('53');
    await page.locator('#geolaunch-play').click();
    await page.locator('#fr-play').waitFor({ state: 'visible' });
    await expect(page.locator('#fr-options .quiz-option').first()).toBeVisible();
});

test('Défis cartes et repères : « Où ? » seulement pour les silhouettes, les distances et les fuseaux ; une partie se lance', async ({ page }) => {
    await page.evaluate(() => openGeoGamesMenu('screen-arcade'));
    await expect(page.locator('#geolaunch-geogames .gl-group-title')).toHaveText(['Reconnaître', 'Nommer', 'Comparer', 'Estimer']);
    await launchGeoGame(page, 'geogames.who', [], { jouer: false });
    await expect(page.locator('#geolaunch-sheet [data-row="zone"]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await launchGeoGame(page, 'geogames.closest', [['zone', 'Europe'], ['pace', '15 s']]);
    await page.locator('#gg-play').waitFor({ state: 'visible' });
    await expect(page.locator('#gg-timer')).toBeVisible();
    expect(await page.evaluate(() => geoQuizPrefsNow().zone)).toBe('europe');
});

// --- L'écran Géographie (js/app/geo-hub.js, js/geoHubCore.js) ------------------------------------------

test('onglet Géographie : le monde, les pays détaillés (la France en tête), les thèmes ; plus de jeux de géographie dans la Salle de jeux', async ({ page }) => {
    await openSalleDeJeux(page);
    await expect(page.locator('#screen-arcade .games-section h3')).toHaveText(['Mini-jeux', "Jeux d'arcade", 'Jeux de réflexion']);
    await page.locator('#tab-geo').click();
    expect(await visibleScreen(page)).toBe('screen-geo');
    await expect(page.locator('#geohub-world .geohub-tile strong')).toHaveText(['Monde', 'Europe', 'Afrique', 'Asie', 'Amériques', 'Océanie']);
    await expect(page.locator('#geohub-detail .geohub-tile strong')).toHaveText(['France', 'États-Unis', 'Canada', 'Allemagne', 'Italie', 'Chine']);
    await expect(page.locator('#geohub-theme .geohub-tile strong')).toHaveText(['Relief et eaux', 'Heures et distances', 'Cartes du passé', 'Écritures du monde']);
    // La part maîtrisée vient du Quiz des pays : rien au départ.
    await expect(page.locator('#geohub-world [data-page="africa"] small')).toHaveText(/^0 \/ \d+ pays maîtrisés$/);
    await expect(page.locator('#geohub-daily-title')).toHaveText('10 questions, tout mélangé');
    // La racine d'un onglet : on en sort par la barre.
    await expect(page.locator('#screen-geo > .back-btn')).toHaveCount(0);
    await expect(page.locator('#tab-geo')).toHaveAttribute('aria-current', 'page');
});

// Un test par territoire ou thème : tous à la suite, ils dépassaient la minute accordée à un test sur les machines de GitHub.
test('les pages vérifiées une à une ci-dessous sont bien toutes celles de l\'app', async ({ page }) => {
    expect(await page.evaluate(() => GeoHubCore.PAGES.map(p => p.id))).toEqual(GeoHubCore.PAGES.map(p => p.id));
});
for (const { id } of GeoHubCore.PAGES) {
    test(`chaque façon de jouer ouvre son panneau, sans redemander le territoire : ${id}`, async ({ page }) => {
        await page.evaluate(() => openGeoHub('screen-arcade'));
        await page.evaluate(i => openGeoArea(i), id);
        const pills = page.locator('#geoarea-subjects .geoarea-pill[data-game]');
        const count = await pills.count();
        expect(count, id).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await pills.nth(i).click();
            await expect(page.locator('#geolaunch-sheet')).toBeVisible();
            if (await page.evaluate(i => !!GeoHubCore.page(i).ctx.zone, id)) await expect(page.locator('#geolaunch-sheet [data-row="zone"]')).toHaveCount(0);
            if (await page.evaluate(i => !!GeoHubCore.page(i).ctx.area, id)) await expect(page.locator('#geolaunch-sheet [data-row="area"]')).toHaveCount(0);
            await page.keyboard.press('Escape');
            await expect(page.locator('#geolaunch-sheet')).toBeHidden();
        }
    });
}

test('un continent règle la zone : drapeaux d\'Afrique, puis « Retour » ramène à l\'Afrique', async ({ page }) => {
    await page.evaluate(() => openGeoHub('screen-arcade'));
    await page.locator('#geohub-world [data-page="africa"]').click();
    expect(await visibleScreen(page)).toBe('screen-geo-area');
    await expect(page.locator('#geoarea-title')).toHaveText('Afrique');
    await page.locator('#geoarea-subjects [data-game="geoquiz.flag"]').click();
    await expect(page.locator('#geolaunch-verb')).toHaveText('Reconnaître · Afrique');
    await expect(page.locator('#geolaunch-sheet [data-row="zone"]')).toHaveCount(0);
    await reglageChip(page, 'length', '5').click();
    await page.locator('#geolaunch-play').click();
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    const continents = await page.evaluate(() => [...new Set(geoQuizQuestions.map(q => countriesData.byId.get(q.target).cont))]);
    expect(continents).toEqual(['Afrique']);
    // En pleine partie, « Retour » revient au territoire, pas au menu du Quiz des pays.
    await page.locator('#screen-geoquiz .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-geo-area');
    await expect(page.locator('#geoarea-title')).toHaveText('Afrique');
});

test('un pays détaillé règle le pays de Régions du monde : l\'Italie, ses contours, et le retour à l\'Italie', async ({ page }) => {
    await page.evaluate(() => openGeoHub('screen-arcade'));
    await page.locator('#geohub-detail [data-page="it"]').click();
    await expect(page.locator('#geoarea-subjects h3')).toHaveText(['Les régions', 'Les capitales']);
    await page.locator('#geoarea-subjects [data-game="admin.shape"]').click();
    await expect(page.locator('#geolaunch-sheet [data-row="area"]')).toHaveCount(0);
    await page.locator('#geolaunch-play').click();
    await page.locator('#ad-play').waitFor({ state: 'visible' });
    expect(await page.evaluate(() => adCountry)).toBe('it');
    await page.locator('#screen-admin .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-geo-area');
    await expect(page.locator('#geoarea-title')).toHaveText('Italie');
});

test('France : les numéros des départements, la fin de partie ramène à la France ; « Retour » à l\'écran Géographie', async ({ page }) => {
    await page.evaluate(() => openGeoHub('screen-arcade'));
    await page.locator('#geohub-detail [data-page="france"]').click();
    await expect(page.locator('#geoarea-subjects h3')).toHaveText(['Les départements', 'Les préfectures', 'Les régions']);
    await page.locator('#geoarea-subjects .geoarea-pill', { hasText: 'Numéros' }).click();
    await page.locator('#geolaunch-play').click();
    await page.locator('#fr-play').waitFor({ state: 'visible' });
    // « Autres jeux sur la France » en fin de partie : on y vient en jouant les dix questions.
    for (let i = 0; i < 10; i++) {
        await page.locator('#fr-options .quiz-option').first().click();
        const next = page.locator('#fr-next');
        if (await next.isVisible()) await next.click();
    }
    await expect(page.locator('#fr-end')).toBeVisible();
    await page.locator('#fr-end .btn', { hasText: 'Autres jeux sur la France' }).click();
    expect(await visibleScreen(page)).toBe('screen-geo-area');
    await page.locator('#screen-geo-area .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-geo');
});

// --- La barre d'onglets : Histoire et Géographie (js/app/tabs.js, js/viewProfileCore.js) ---------------------------

test('la bulle « la géographie a son onglet » : une fois pour qui avait déjà l\'app, et plus jamais une fois comprise', async ({ page }) => {
    await page.evaluate(() => {
        localStorage.removeItem('historiaxe_tabs_geo_notice_v1');
        sessionStorage.setItem('historiaxe_bulle_onglets', '1');
    });
    await page.reload();
    const bulle = page.locator('#tabs-notice');
    await expect(bulle).toBeVisible();
    await expect(bulle).toContainText('la géographie a son onglet');
    await bulle.locator('.tabs-notice-ok').click();
    await expect(bulle).toHaveCount(0);
    await page.reload();
    await page.waitForFunction(() => typeof openGeoHub === 'function');
    await expect(page.locator('#app-tabbar .app-tab')).toHaveCount(5);
    await expect(page.locator('#tabs-notice')).toHaveCount(0);
});

test('un nouveau joueur ne voit jamais la bulle : il n\'a pas connu l\'Atelier', async ({ page }) => {
    await page.evaluate(() => {
        localStorage.removeItem('historiaxe_tabs_geo_notice_v1');
        localStorage.removeItem('historiaxe_onboarding_v1');
        sessionStorage.setItem('historiaxe_bulle_onglets', '1');
        sessionStorage.setItem('historiaxe_premier_lancement', '1');
    });
    await page.reload();
    await page.waitForFunction(() => typeof renderTabBar === 'function');
    await page.evaluate(() => renderTabBar());
    await expect(page.locator('#tabs-notice')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('historiaxe_tabs_geo_notice_v1'))).toBe('1');
});

// --- La maîtrise des départements et des zones, les cartes, le passeport (js/geoMasteryCore.js) ------------------------------

test('jouer les numéros de France colore les départements interrogés ; la page et le passeport le montrent', async ({ page }) => {
    await page.evaluate(() => { localStorage.removeItem('historiaxe_geomastery_v1'); openGeoHub(); });
    await page.locator('#geohub-detail [data-page="france"]').click();
    await expect(page.locator('#geoarea-map path.geohub-m-new')).toHaveCount(96);
    await page.locator('#geoarea-subjects .geoarea-pill', { hasText: 'Numéros' }).click();
    await page.locator('#geolaunch-play').click();
    await page.locator('#fr-play').waitFor({ state: 'visible' });
    // Dix bonnes réponses : chaque département interrogé est vu une fois, juste.
    const asked = [];
    for (let i = 0; i < 10; i++) {
        const q = await page.evaluate(() => { const q = frQuestions[frIndex]; return { answer: q.answer, target: q.target, reg: (q.ask === 'dep_region' && q.sub === 'r2d') || q.level === 'reg' }; });
        asked.push(q);
        await page.locator(`#fr-options .quiz-option[data-key="${q.answer}"]`).click();
        const next = page.locator('#fr-next');
        if (await next.isVisible()) await next.click();
    }
    const state = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geomastery_v1')));
    asked.filter(q => !q.reg).forEach(q => expect(state.layers['fr-dep'][q.target].run).toBe('1'));
    await page.locator('#fr-end .btn', { hasText: 'Autres jeux sur la France' }).click();
    // Une réponse juste : « en cours » (il en faut trois pour « maîtrisé »).
    const metro = asked.filter(q => !q.reg && !q.target.startsWith('97')).map(q => q.target);
    for (const code of metro) await expect(page.locator(`#geoarea-map path[data-code="${code}"]`)).toHaveClass(/geohub-m-learning/);
    await expect(page.locator('#geoarea-bar .geoarea-legend')).toContainText('en cours · ' + new Set(asked.filter(q => !q.reg).map(q => q.target)).size);
    // Le passeport : douze tampons, aucun encore obtenu.
    await page.evaluate(() => { showScreen('screen-geo'); openGeoPassport(); });
    await expect(page.locator('#geopassport-stamps .geopassport-stamp')).toHaveCount(12);
    await expect(page.locator('#geopassport-stamps .is-earned')).toHaveCount(0);
    await expect(page.locator('#geopassport-sub')).toHaveText('0 tampon(s) sur 12');
});

test('un tampon : 80 % des Länder maîtrisés ; la carte de l\'Allemagne se colore zone par zone', async ({ page }) => {
    await page.evaluate(() => {
        const ids = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN'];
        return adLoad('de').then(() => {
            const items = adIndexes.de.items.map(it => it.id).slice(0, 13);
            const layer = {};
            items.forEach(id => { layer[id] = { n: 3, ok: 3, last: 1, run: '111' }; });
            localStorage.setItem('historiaxe_geomastery_v1', JSON.stringify({ v: 1, layers: { de: layer } }));
            return ids;
        });
    });
    await page.evaluate(() => openGeoHub());
    await expect(page.locator('#geohub-detail [data-page="de"] small')).toHaveText('13 / 16 Länder maîtrisés');
    await page.locator('#geohub-detail [data-page="de"]').click();
    await expect(page.locator('#geoarea-map path.geohub-zone')).toHaveCount(16);
    await expect(page.locator('#geoarea-map path.geohub-m-mastered')).toHaveCount(13);
    await page.evaluate(() => { showScreen('screen-geo'); openGeoPassport(); });
    await expect(page.locator('#geopassport-stamps [data-stamp="de"]')).toHaveClass(/is-earned/);
    await expect(page.locator('#geopassport-sub')).toHaveText('1 tampon(s) sur 12');
    // Toucher un tampon ouvre son territoire.
    await page.locator('#geopassport-stamps [data-stamp="de"]').click();
    await expect(page.locator('#geoarea-title')).toHaveText('Allemagne');
});

// --- « Remplir la carte » de la France et du monde entier (assets/geo/admin1-fr|frreg|wd.json) --------------------------------------

for (const [page_, subject, cc, count, ask] of [
    ['france', 'Les départements', 'fr', 96, 'Touchez ce département sur la carte.'],
    ['france', 'Les régions', 'frreg', 13, 'Touchez cette région sur la carte.'],
    ['world', 'Pays et frontières', 'wd', 194, 'Touchez ce pays sur la carte.']
]) {
    test('Remplir la carte : ' + cc + ', ' + count + ' zones, depuis la page ' + page_ + ' ; une zone trouvée du premier coup compte pour la maîtrise', async ({ page }) => {
        await page.evaluate(p => { localStorage.removeItem('historiaxe_geomastery_v1'); localStorage.removeItem('historiaxe_geoquiz_v1'); openGeoHub(); openGeoArea(p); }, page_);
        await page.locator('.geoarea-subject', { hasText: subject }).locator('[data-game="admin.fill"]').click();
        await expect(page.locator('#geolaunch-sheet [data-row="area"]')).toHaveCount(0);   // le territoire est déjà choisi
        await page.locator('#geolaunch-play').click();
        const started = await page.waitForFunction(() => adFill && adFill.active && adMapReady, null, { timeout: 20_000 }).then(() => true, () => false);
        test.skip(!started, 'la carte (WebGL) n\'est pas disponible dans ce navigateur');
        expect(await page.evaluate(() => adCountry)).toBe(cc);
        await expect(page.locator('#ad-progress')).toHaveText('Trouvées : 0 sur ' + count);
        await expect(page.locator('#ad-ask')).toHaveText(ask);
        // La zone demandée, touchée en son point (ou son centre) : trouvée.
        const target = await page.evaluate(() => {
            const it = adItem(adFill.target);
            const spot = it.dot || it.c;
            adFillTap(spot[0], spot[1]);
            return it.id;
        });
        await expect(page.locator('#ad-progress')).toHaveText('Trouvées : 1 sur ' + count);
        const mastery = await page.evaluate(id => {
            const geo = JSON.parse(localStorage.getItem('historiaxe_geomastery_v1') || '{}');
            const quiz = JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1') || '{}');
            return { geo: geo.layers || {}, quiz: (quiz.countries || {})[id] };
        }, target);
        if (cc === 'wd') expect(mastery.quiz.run).toBe('1');
        else expect(mastery.geo[cc === 'fr' ? 'fr-dep' : 'fr-reg'][target].run).toBe('1');
        // « Abandonner », puis « Autres modes » ramène à la page du territoire.
        await page.locator('#ad-fill-actions .btn', { hasText: 'Abandonner' }).click();
        await page.locator('#ad-fill-end .btn', { hasText: 'Autres modes' }).click();
        expect(await visibleScreen(page)).toBe('screen-geo-area');
    });
}

test('un tampon, un costume de Clio au choix : on le choisit, Clio le porte, le tampon ne l\'offre qu\'une fois', async ({ page }) => {
    await page.evaluate(() => adLoad('de').then(() => {
        const layer = {};
        adIndexes.de.items.slice(0, 13).forEach(it => { layer[it.id] = { n: 3, ok: 3, last: 1, run: '111' }; });
        localStorage.setItem('historiaxe_geomastery_v1', JSON.stringify({ v: 1, layers: { de: layer } }));
    }));
    await page.evaluate(() => openGeoHub());
    await expect(page.locator('#geohub-passport-btn')).toHaveText('Mon passeport · 🎁 1');
    await page.locator('#geohub-passport-btn').click();
    const gift = page.locator('#geopassport-gift');
    await expect(gift).toBeVisible();
    await expect(page.locator('#geopassport-gift-title')).toHaveText('Un costume à choisir pour Clio (1)');
    // Tous les costumes du Chemin, même d'un monde pas encore atteint ; pas ceux des fêtes.
    const count = await page.evaluate(() => RewardsCore.costumes().length);
    await expect(page.locator('#geopassport-costumes .geopassport-costume')).toHaveCount(count);
    await expect(page.locator('#geopassport-costumes [data-costume="costume-noel"]')).toHaveCount(0);
    await page.locator('#geopassport-costumes [data-costume="costume-revolution"]').click();
    await expect(gift).toBeHidden();
    const after = await page.evaluate(() => ({ owned: rewardsState().owned, worn: rewardsState().equipped.costume, gifts: JSON.parse(localStorage.getItem('historiaxe_geomastery_v1')).gifts }));
    expect(after.owned).toContain('costume-revolution');
    expect(after.worn).toBe('costume-revolution');
    expect(after.gifts).toEqual(['de']);
    // Revenir ne propose plus rien.
    await page.evaluate(() => { showScreen('screen-geo'); openGeoPassport(); });
    await expect(gift).toBeHidden();
});

test('l\'aperçu montre le jeu sur son territoire : le Nigeria en Afrique, la capitale du Brésil dans le monde, le numéro du Finistère', async ({ page }) => {
    await page.evaluate(() => { openGeoHub(); openGeoArea('africa'); });
    await page.locator('#geoarea-subjects [data-game="geoquiz.map"]').click();
    await expect(page.locator('#geolaunch-preview > svg')).toHaveAttribute('aria-label', 'Nigeria ?');
    await page.keyboard.press('Escape');
    await page.locator('#geoarea-subjects [data-game="geoquiz.flag"]').click();
    await expect(page.locator('#geolaunch-preview > svg')).toHaveAttribute('aria-label', 'Nigeria');
    await page.keyboard.press('Escape');
    await page.evaluate(() => openGeoArea('world'));
    await page.locator('#geoarea-subjects [data-game="geoquiz.names"]').click();
    await expect(page.locator('#geolaunch-preview')).toContainText('Brasília');
    await page.keyboard.press('Escape');
    // « Les pays sur la carte » et « Les silhouettes » ne se ressemblent plus : une carte, un pays seul.
    await page.locator('#geoarea-subjects [data-game="geoquiz.mapname"]').click();
    const onMap = await page.locator('#geolaunch-preview path').count();
    await page.keyboard.press('Escape');
    await page.locator('#geoarea-subjects [data-game="geogames.name"]').click();
    expect(await page.locator('#geolaunch-preview path').count()).toBe(1);
    expect(onMap).toBeGreaterThan(50);
    await page.keyboard.press('Escape');
    await page.evaluate(() => openGeoArea('france'));
    await page.locator('#geoarea-subjects .geoarea-pill', { hasText: 'Numéros' }).click();
    await expect(page.locator('#geolaunch-preview')).toContainText('Finistère');
    await expect(page.locator('#geolaunch-preview')).toContainText('29');
});
