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

test('dans « Défis », le nom d’un joueur ouvre sa fiche (flamme de série, pays, records) et la ligne « vous » est en évidence', async ({ page }) => {
    await page.goto('/');
    await page.locator('#screen-categories').waitFor({ state: 'visible', timeout: 45_000 });
    await simulerLeServeur(page);
    await page.evaluate(() => {
        const ana = { pid: '11111111-1111-4111-8111-111111111111', level: 9, tags: ['curieux'], country: 'FR', streak: 12, friendCode: 'ABCD2345', isFriend: false, isMe: false };
        const moi = { pid: '22222222-2222-4222-8222-222222222222', level: 7, tags: [], country: '', streak: 0, friendCode: null, isFriend: false, isMe: true };
        HistoriAxeAPI.getDailyLeaderboard = () => Promise.resolve({ ok: true, data: { entries: [
            Object.assign({ rank: 1, pseudo: 'Ana', score: 900, timeSeconds: 40 }, ana),
            Object.assign({ rank: 2, pseudo: 'Moi', score: 800, timeSeconds: 50 }, moi)], me: null } });
        window.__recordsDemandes = [];
        HistoriAxeAPI.getPlayerRecords = (o) => { window.__recordsDemandes.push(o.pid); return Promise.resolve({ ok: true, data: { records: { world: { rank: 2, xp: 900, week: '2026-W40' }, national: null, topsWorld: { 3: 1, 10: 1, 50: 1 }, topsNational: { 3: 0, 10: 0, 50: 0 }, challenges: null }, team: { code: 'ABC234', name: 'Les Chronos', badge: '0.2.1.0', leader: false } } }); };
        HistoriAxeAPI.getTeam = () => Promise.resolve({ ok: true, data: { code: 'ABC234', name: 'Les Chronos', badge: '0.2.1.0', description: 'On joue chaque jour.', keywords: [], country: 'FR', lang: 'fr', maxMembers: 50, memberCount: 2, totalPoints: 40, isMember: false, isTeacher: false, leader: { name: 'Chef', level: 5 }, members: [{ name: 'Léo', level: 3, points: 10 }] } });
        openLeagueModal();
    });
    await page.locator('#league-scope-tabs button[data-value="daily"]').click();
    // La ligne du joueur est en évidence, avec « (vous) », même quand elle est dans le haut du classement.
    await expect(page.locator('#league-list-container .leaderboard-row-me').first()).toContainText('Moi');
    await page.locator('#league-list-container .leaderboard-pseudo', { hasText: 'Ana' }).click();
    const fiche = page.locator('#modal-public-profile');
    await expect(fiche).toBeVisible();
    await expect(fiche.locator('#public-profile-name')).toHaveText('Ana');
    await expect(fiche.locator('#public-profile-streak')).toBeVisible();
    await expect(fiche.locator('#public-profile-streak-n')).toHaveText('12');
    await expect(fiche.locator('#public-profile-details')).toContainText('ABCD-2345');
    await expect(fiche.locator('#public-profile-records')).toContainText('#2');
    expect(await page.evaluate(() => window.__recordsDemandes)).toEqual(['11111111-1111-4111-8111-111111111111']);
    // L'équipe du joueur : bouton vers sa fiche (description, membres), puis pour la rejoindre.
    await fiche.locator('#public-profile-team button').click();
    const equipe = page.locator('#modal-team-view');
    await expect(equipe.locator('#team-view-name')).toHaveText('Les Chronos');
    await expect(equipe.locator('#team-view-desc')).toHaveText('On joue chaque jour.');
    await expect(equipe.locator('#team-view-members')).toContainText('Léo');
    await expect(equipe.locator('#team-view-join-btn')).toBeVisible();
    await page.evaluate(() => closeTeamView());
    await page.evaluate(() => closePublicProfileModal());
    // Son propre nom : jamais de « Demander en ami » (sans compte : la fiche publique, sans bouton ; sans flamme à 0 jour).
    await page.locator('#league-list-container .leaderboard-pseudo', { hasText: 'Moi' }).click();
    await expect(fiche).toBeVisible();
    await expect(fiche.locator('#public-profile-friend-btn')).toBeHidden();
    await expect(fiche.locator('#public-profile-streak')).toBeHidden();
});
