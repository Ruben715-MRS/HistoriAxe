// =========================================================================
// === LES LIENS DES WIDGETS DE L'IPHONE ===
// =========================================================================
// Toucher un widget d'HistoriAxe (ios/App/HistoriAxeWidgets) ouvre l'app sur un lien historiaxe://widget/<écran>. Ce fichier lit ce
// lien et ouvre l'écran voulu, comme le fait js/notifications.js pour une notification touchée : au démarrage à froid, le lien est mis en
// attente jusqu'à ce que l'accueil soit affiché (flush(), appelé par js/app.js). Une partie en cours n'est jamais interrompue.
// Écrans : « onthisday » (Ce jour-là dans l'histoire). Un écran inconnu (widget d'une version future) laisse l'app sur l'accueil.
// Les liens de connexion (historiaxe://auth…) restent l'affaire de js/auth.js. routeOf est testé dans tests/widgetLinks.test.js.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.HistoriAxeWidgetLinks = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var PREFIX = /^historiaxe:\/\/widget\/([a-z]+)/;
    var pending = null;
    var ready = false;

    // « historiaxe://widget/onthisday » → « onthisday » ; tout autre lien → null.
    function routeOf(url) {
        var m = PREFIX.exec(String(url || ''));
        return m ? m[1] : null;
    }

    function visible(id) {
        var el = typeof document !== 'undefined' ? document.getElementById(id) : null;
        return !!(el && !el.classList.contains('hidden'));
    }

    function open(route) {
        if (!route) return;
        if (!ready) { pending = route; return; }
        try {
            if (visible('screen-game') || visible('screen-quiz')) return;
            if (route === 'onthisday' && typeof openTool === 'function') openTool('onthisday', 'screen-tools');
        } catch (e) {}
    }

    function appPlugin() {
        var c = typeof window !== 'undefined' ? window.Capacitor : null;
        return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.App ? c.Plugins.App : null;
    }

    // À appeler au démarrage (js/app.js) : les liens reçus pendant que l'app tourne, et celui qui l'a lancée.
    function listen() {
        var app = appPlugin();
        if (!app) return;
        try {
            app.addListener('appUrlOpen', function (ev) { open(routeOf(ev && ev.url)); });
            app.getLaunchUrl().then(function (res) { open(routeOf(res && res.url)); }).catch(function () {});
        } catch (e) {}
    }

    // À appeler une fois l'accueil affiché.
    function flush() {
        ready = true;
        var route = pending;
        pending = null;
        open(route);
    }

    return { routeOf: routeOf, listen: listen, flush: flush };
}));
