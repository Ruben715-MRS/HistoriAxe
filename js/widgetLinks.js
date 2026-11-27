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
// d'une citation), « portrait » (le portrait du jour), « revision » (les révisions). Un écran inconnu (widget d'une version future) laisse l'app sur l'accueil.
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
    var received = null;   // le dernier lien reçu par la page : { route, via, at }, pour le diagnostic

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
        if (parts[0] === 'onthisday' && typeof openTool === 'function') openTool('onthisday', 'screen-categories');
        else if (parts[0] === 'daily' && typeof startDailyChallenge === 'function') startDailyChallenge();
        else if (parts[0] === 'today' && typeof openHomeTab === 'function') openHomeTab('today', 'back');
        else if (parts[0] === 'portrait' && typeof startPortraitOfTheDay === 'function') startPortraitOfTheDay();
        else if (parts[0] === 'revision') showScreen('screen-revision-hub', 'forward');
        else if (parts[0] === 'citation' && typeof openTool === 'function') {
            openTool('citations', 'screen-categories');
            if (parts[1] && typeof citationsLoad === 'function') {
                citationsLoad().then(function (ok) { if (ok && typeof citationOpen === 'function') citationOpen(parts[1]); });
            }
        }
    }

    function open(route, via) {
        if (!route) return;
        received = { route: route, via: via || '?', at: Date.now(), ready: ready };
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
            bridge.takeRoute().then(function (res) { if (res && res.route) open(res.route, 'natif'); }).catch(function () {});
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
            app.addListener('appUrlOpen', function (ev) { open(routeOf(ev && ev.url), 'App'); });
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

    function time(ms) {
        var d = new Date(ms);
        return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
    }

    // Une ligne de diagnostic pour les Réglages (js/app/settings.js) : de quoi savoir, sans outil, où un lien ou un envoi se perd.
    // Résout vers null hors de l'app native.
    function diagnostic() {
        var plugins = capacitor();
        if (!plugins) return Promise.resolve(null);
        var bridge = plugins.WidgetBridge;
        var parts = ['Widgets v4', 'pont natif : ' + (bridge ? 'oui' : 'non')];
        var push = typeof HistoriAxeWidgetData !== 'undefined' ? HistoriAxeWidgetData.lastPush() : null;
        parts.push('données : ' + (!push ? 'pas encore envoyées' : push.ok ? 'envoyées à ' + time(push.at) + ' (série ' + push.count + ')' : 'erreur « ' + push.error + ' »'));
        parts.push('lien reçu par la page : ' + (received ? received.route + ' (' + received.via + ') à ' + time(received.at) : 'aucun'));
        if (!bridge || !bridge.diagnostic) return Promise.resolve(parts.join(' · '));
        return bridge.diagnostic().then(function (d) {
            parts.push('espace partagé : ' + (d && d.appGroup ? 'oui' : 'non'));
            parts.push('lien reçu par l\'app : ' + (d && d.lastRoute ? d.lastRoute + ' à ' + time(d.lastRouteAt) : 'aucun'));
            return parts.join(' · ');
        }).catch(function () { return parts.join(' · '); });
    }

    return { routeOf: routeOf, listen: listen, flush: flush, diagnostic: diagnostic };
}));
