// L'onglet « Défi du jour » de la ligue : les classements du Quiz historique du jour (score vérifié par le
// serveur) et du Quiz géographique du jour (score déclaré) s'affichent ensemble. Le serveur est simulé.

const { test, expect } = require('./fixtures');

async function simulerLeServeur(page) {
    await page.evaluate(() => {
        HistoriAxeAPI.isConfigured = () => true;
        HistoriAxeAPI.setWeeklyLeagueCountry = () => Promise.resolve({ ok: true });
        HistoriAxeAPI.getDailyLeaderboard = () => Promise.resolve({ ok: true, data: { entries: [{ rank: 1, pseudo: 'Ana', score: 900, timeSeconds: 40 }], me: null } });
        HistoriAxeAPI.getGeoDailyLeaderboard = () => Promise.resolve({ ok: true, data: { entries: [{ rank: 1, pseudo: 'Zed', score: 1100, correct: 10, total: 10 }], me: null } });
        HistoriAxeAPI.submitGeoDailyScore = (payload) => { window.__geoEnvoye = payload; return Promise.resolve({ ok: true, data: { rank: 2, totalPlayers: 2, bestScore: payload.score, alreadyRanked: false } }); };
    });
}

test('l’onglet « Défi du jour » montre les deux classements du jour', async ({ page }) => {
    await page.goto('/');
    await simulerLeServeur(page);
    await page.evaluate(() => openLeagueModal());
    await page.locator('#league-scope-tabs button[data-value="daily"]').click();
    const liste = page.locator('#league-list-container');
    await expect(liste).toContainText('Quiz historique du jour');
    await expect(liste).toContainText('Quiz géographique du jour');
    await expect(liste).toContainText('Ana');
    await expect(liste).toContainText('Zed');
    // Le score géographique est déclaré, pas vérifié : l'écran le dit.
    await expect(liste).toContainText('Score déclaré');
});

test('une partie géographique du jour déjà jouée peut être envoyée depuis l’onglet', async ({ page }) => {
    await page.goto('/');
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
