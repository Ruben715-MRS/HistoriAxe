// Aiguillage d'un endpoint qui regroupe plusieurs anciennes fonctions (le dossier api/ est limité à 12 fonctions sur l'offre gratuite
// de Vercel). La route se lit dans ?r=<nom> ; à défaut, dans le dernier segment du chemin d'origine (/api/sync, si Vercel le garde
// après redirection) ; à défaut, la route par défaut. Chaque route est chargée à la demande.

function routeOf(req, names, fallback) {
    let url = null;
    try { url = new URL((req && req.url) || '', 'http://localhost'); } catch (e) { url = null; }
    if (url) {
        const r = url.searchParams.get('r');
        if (names.includes(r)) return r;
        const last = url.pathname.split('/').filter(Boolean).pop();
        if (names.includes(last)) return last;
    }
    return fallback;
}

// `routes` : { nom: () => module de la route } ; `fallback` : le nom de la route par défaut.
function byRoute(routes, fallback) {
    const names = Object.keys(routes);
    return (req, res) => routes[routeOf(req, names, fallback)]()(req, res);
}

module.exports = { routeOf, byRoute };
