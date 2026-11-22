// Choix de la période d'une requête vers /api/scores ou /api/leaderboard : « daily » (le jour) ou « weekly » (la semaine).
// Ces deux endpoints regroupent chacun deux anciennes fonctions (le dossier api/ est limité à 12 fonctions sur l'offre gratuite de
// Vercel). Les apps déjà installées appellent encore /api/weeklyScores et /api/weeklyLeaderboard : vercel.json les redirige vers
// /api/scores?period=weekly et /api/leaderboard?period=weekly. Par prudence, on reconnaît aussi « weekly » dans le chemin d'origine.

function periodOf(req) {
    let url = null;
    try { url = new URL((req && req.url) || '', 'http://localhost'); } catch (e) { url = null; }
    if (url) {
        const p = url.searchParams.get('period');
        if (p === 'weekly' || p === 'daily') return p;
        if (/weekly/i.test(url.pathname)) return 'weekly';
    }
    return 'daily';
}

// Le gestionnaire de l'endpoint : `daily` et `weekly` sont des fonctions qui renvoient le module de la route (chargé à la demande,
// pour ne lire que ce qu'il faut : le jeu de données d'événements pèse 24 Mo).
function byPeriod(daily, weekly) {
    return (req, res) => (periodOf(req) === 'weekly' ? weekly() : daily())(req, res);
}

module.exports = { periodOf, byPeriod };
