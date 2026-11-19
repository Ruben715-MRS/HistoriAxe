// =========================================================================
// === LES LIENS DES WIDGETS DE L'IPHONE ===
// =========================================================================
// Toucher un widget d'HistoriAxe (ios/App/HistoriAxeWidgets) ouvre l'app sur un lien historiaxe://widget/<écran>. Ce fichier lit ce lien
// et ouvre l'écran voulu, comme le fait js/notifications.js pour une notification touchée : au démarrage à froid, le lien est mis en
// attente jusqu'à ce que l'accueil soit affiché (flush(), appelé par js/app.js). Une partie en cours n'est jamais interrompue.
//
// Le lien arrive par deux chemins, et l'écran ne s'ouvre qu'une fois :
//  - le chemin natif : SceneDelegate (ios/App/App/AppDelegate.swift) le garde dans le plugin WidgetBridge et prévient la page (événement
//    « axewidgetroute ») ; la page le reprend avec WidgetBridge.takeRoute(). Ce chemin ne dépend pas du plugin App ;
//  - le plugin App (appUrlOpen ; à froid, l'événement est gardé jusqu'à ce que la page l'écoute). getLaunchUrl n'est pas utilisé : il
//    renvoie le dernier lien reçu pendant toute la vie de l'app, et rouvrirait l'écran à chaque rechargement de la page.
//
// Écrans : « onthisday » (Ce jour-là), « daily » (lance le Défi du jour), « today » (l'accueil, vue Aujourd'hui), « citation/<id> » (la fiche
// d'une citation). Un écran inconnu (widget d'une version future) laisse l'app sur l'accueil.
// Les liens de connexion (historiaxe://auth…) restent l'affaire de js/auth.js. routeOf est testé dans tests/widgetLinks.test.js.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.HistoriAxeWidgetLinks = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var PREFIX = /^historiaxe:\/\/widget\/([a-z]+(?:\/[A-Za-z0-9_-]+)?)/;
    var pending = null;
    var ready = false;
    var last = { route: null, at: 0 };

    // « historiaxe://widget/onthisday » → « onthisday » ; « historiaxe://widget/citation/cit_x » → « citation/cit_x » ; tout autre lien → null.
    function routeOf(url) {
        var m = PREFIX.exec(String(url || ''));
        return m ? m[1] : null;
    }

    function visible(id) {
        var el = typeof document !== 'undefined' ? document.getElementById(id) : null;
        return !!(el && !el.classList.contains('hidden'));
    }

    function go(route) {
        var parts = route.split('/');
        if (parts[0] === 'onthisday' && typeof openTool === 'function') openTool('onthisday', 'screen-tools');
        else if (parts[0] === 'daily' && typeof startDailyChallenge === 'function') startDailyChallenge();
        else if (parts[0] === 'today' && typeof openHomeTab === 'function') openHomeTab('today', 'back');
        else if (parts[0] === 'citation' && typeof openTool === 'function') {
            openTool('citations', 'screen-tools');
            if (parts[1] && typeof citationsLoad === 'function') {
                citationsLoad().then(function (ok) { if (ok && typeof citationOpen === 'function') citationOpen(parts[1]); });
            }
        }
    }

    function open(route) {
        if (!route) return;
        if (!ready) { pending = route; return; }
        var now = Date.now();
        if (last.route === route && now - last.at < 3000) return;   // le même lien, arrivé par l'autre chemin
        last = { route: route, at: now };
        try {
            if (visible('screen-game') || visible('screen-quiz')) return;
            go(route);
        } catch (e) {}
    }

    function capacitor() {
        var c = typeof window !== 'undefined' ? window.Capacitor : null;
        return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins ? c.Plugins : null;
    }

    // Le lien gardé par l'app native, s'il y en a un.
    function takeRoute() {
        var plugins = capacitor();
        var bridge = plugins && plugins.WidgetBridge;
        if (!bridge || !bridge.takeRoute) return;
        try {
            bridge.takeRoute().then(function (res) { if (res && res.route) open(res.route); }).catch(function () {});
        } catch (e) {}
    }

    // Les données des widgets (js/widgetData.js), quand ce fichier est chargé.
    function pushData() {
        if (typeof HistoriAxeWidgetData !== 'undefined') HistoriAxeWidgetData.push();
    }

    // À appeler au démarrage (js/app.js) : les liens reçus pendant que l'app tourne, et celui qui l'a lancée.
    function listen() {
        var plugins = capacitor();
        if (!plugins) return;
        if (typeof window !== 'undefined') window.addEventListener('axewidgetroute', takeRoute);
        var app = plugins.App;
        if (!app) return;
        try {
            app.addListener('appUrlOpen', function (ev) { open(routeOf(ev && ev.url)); });
            app.addListener('appStateChange', function (state) { if (state && state.isActive) { takeRoute(); pushData(); } });
        } catch (e) {}
    }

    // À appeler une fois l'accueil affiché.
    function flush() {
        ready = true;
        var route = pending;
        pending = null;
        open(route);
        takeRoute();
        pushData();
    }

    return { routeOf: routeOf, listen: listen, flush: flush };
}));
