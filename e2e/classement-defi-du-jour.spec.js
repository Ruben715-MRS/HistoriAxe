// L'onglet « Défis » de la ligue (quatre cases : ligue, défis, national, mondial) : les classements du Quiz historique du jour (score vérifié par le
// serveur) et du Quiz géographique du jour (score déclaré) s'affichent ensemble. Le serveur est simulé.

const { test, expect } = require('./fixtures');

async function simulerLeServeur(page) {
    await page.evaluate(() => {
        HistoriAxeAPI.isConfigured = () => true;
        HistoriAxeAPI.setWeeklyLeagueCountry = () => Promise.resolve({ ok: true });
        HistoriAxeAPI.getDailyLeaderboard = () => Promise.resolve({ ok: true, data: { entries: [{ rank: 1, pseudo: 'Ana', score: 900, timeSeconds: 40 }], me: null } });
        HistoriAxeAPI.getGeoDailyLeaderboard = () => Promise.resolve({ ok: true, data: { entries: [{ rank: 1, pseudo: 'Zed', score: 1100, correct: 10, total: 10 }], me: null } });
        HistoriAxeAPI.getWeeklyMixLeaderboard = () => Promise.resolve({ ok: true, data: { entries: [{ rank: 1, pseudo: 'Léa', score: 2400, correct: 27, total: 30 }], me: null } });
        HistoriAxeAPI.submitWeeklyMixScore = (payload) => { window.__hebdoEnvoye = payload; return Promise.resolve({ ok: true, data: { rank: 2, totalPlayers: 2, bestScore: payload.score, alreadyRanked: false } }); };
        HistoriAxeAPI.submitGeoDailyScore = (payload) => { window.__geoEnvoye = payload; return Promise.resolve({ ok: true, data: { rank: 2, totalPlayers: 2, bestScore: payload.score, alreadyRanked: false } }); };
    });
}

test('l’onglet « Défis » montre les deux classements du jour', async ({ page }) => {
    await page.goto('/');
    // L'app doit avoir fini de démarrer : son premier affichage de l'accueil refermerait la fenêtre des classements.
    await page.locator('#screen-categories').waitFor({ state: 'visible', timeout: 45_000 });
    await simulerLeServeur(page);
    await page.evaluate(() => openLeagueModal());
    await page.locator('#league-scope-tabs button[data-value="daily"]').click();
    const liste = page.locator('#league-list-container');
    await expect(liste).toContainText('Quiz historique du jour');
    await expect(liste).toContainText('Quiz géographique du jour');
    await expect(liste).toContainText('Ana');
    await expect(liste).toContainText('Zed');
    await expect(liste).toContainText('Défi hebdomadaire');
    // Le score géographique est déclaré, pas vérifié : l'écran le dit.
    await expect(liste).toContainText('Score déclaré');
});

test('une partie géographique du jour déjà jouée peut être envoyée depuis l’onglet', async ({ page }) => {
    await page.goto('/');
    // L'app doit avoir fini de démarrer : son premier affichage de l'accueil refermerait la fenêtre des classements.
    await page.locator('#screen-categories').waitFor({ state: 'visible', timeout: 45_000 });
    await simulerLeServeur(page);
    await page.evaluate(() => {
        const st = geoQuizStateLoad();
        st.daily[geoQuizToday()] = { score: 640, correct: 6, total: 10 };
        geoQuizStateSave(st);
        openLeagueModal();
    });
    await page.locator('#league-scope-tabs button[data-value="daily"]').click();
    await page.locator('#league-geo-pseudo').fill('Moi');
    await page.locator('.league-geo-submit button').click();
    const envoye = await page.evaluate(() => window.__geoEnvoye);
    expect(envoye).toMatchObject({ pseudo: 'Moi', score: 640, correct: 6, total: 10 });
});

test('l’onglet « Défis » montre aussi le classement de la semaine et permet d’envoyer sa partie', async ({ page }) => {
    await page.goto('/');
    // L'app doit avoir fini de démarrer : son premier affichage de l'accueil refermerait la fenêtre des classements.
    await page.locator('#screen-categories').waitFor({ state: 'visible', timeout: 45_000 });
    await simulerLeServeur(page);
    await page.evaluate(() => {
        const st = geoQuizStateLoad();
        st.weekly[DailyEngine.getWeeklySeedString()] = { score: 1800, correct: 20, total: 30 };
        geoQuizStateSave(st);
        openLeagueModal();
    });
    await page.locator('#league-scope-tabs button[data-value="daily"]').click();
    await expect(page.locator('#league-list-container')).toContainText('Léa');
    await expect(page.locator('#league-list-container')).toContainText('27/30');
    await page.locator('#league-weekly-pseudo').fill('Moi');
    await page.locator('.league-geo-submit button').click();
    expect(await page.evaluate(() => window.__hebdoEnvoye)).toMatchObject({ pseudo: 'Moi', score: 1800, correct: 20, total: 30 });
});
