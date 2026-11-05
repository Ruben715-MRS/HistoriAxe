// =========================================================================
// === HISTORIAXE — INVITATION À METTRE À JOUR (app iOS native) ===
// =========================================================================
// Apple ne prévient pas l'app quand une nouvelle version est acceptée. On
// interroge donc, à chaque ouverture de l'app, l'API publique de recherche
// de l'App Store (itunes.apple.com/lookup), qui donne la version actuellement
// publiée. Si elle est plus récente que la version installée, une boîte de
// dialogue propose « Annuler » ou « Mettre à jour » (page App Store).
//
// Limites connues :
//  - la version n'apparaît dans l'API qu'une fois la mise à jour réellement
//    publiée (pas au moment de l'acceptation par Apple) ; Apple peut aussi
//    mettre quelques heures à la refléter ;
//  - la version installée vient de CFBundleShortVersionString (MARKETING_VERSION
//    dans Xcode) : elle doit être augmentée à chaque release, sinon aucune
//    invitation n'apparaît ;
//  - l'app ne fait rien hors iOS natif (web/PWA, Android) : une no-op silencieuse.
//
// Toutes les fonctions sont best-effort : une panne réseau ne doit jamais
// gêner le démarrage ni le jeu.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.HistoriAxeAppUpdate = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var APP_STORE_ID = '6827736918';
    var APP_STORE_URL = 'https://apps.apple.com/fr/app/historiaxe/id6827736918';
    var LOOKUP_URL = 'https://itunes.apple.com/lookup?id=' + APP_STORE_ID + '&country=fr';
    var TIMEOUT_MS = 8000;
    // La boîte de dialogue ne doit pas se superposer à l'onboarding, au récap
    // ou au choix de profil : on réessaie tant qu'une autre fenêtre est ouverte.
    var RETRY_MS = 3000;
    var MAX_RETRIES = 20;

    var promptedThisLaunch = false;

    // Comparaison de numéros de version « 2.0 », « 1.10.1 »… : négatif si a < b,
    // 0 si égales, positif si a > b. Les segments manquants valent 0.
    function compareVersions(a, b) {
        var pa = String(a || '0').split('.');
        var pb = String(b || '0').split('.');
        var n = Math.max(pa.length, pb.length);
        for (var i = 0; i < n; i++) {
            var x = parseInt(pa[i] || '0', 10) || 0;
            var y = parseInt(pb[i] || '0', 10) || 0;
            if (x !== y) return x < y ? -1 : 1;
        }
        return 0;
    }

    function isNativeIos() {
        try {
            var cap = window.Capacitor;
            return !!(cap && cap.isNativePlatform && cap.isNativePlatform() &&
                cap.getPlatform && cap.getPlatform() === 'ios');
        } catch (e) {
            return false;
        }
    }

    function installedVersion() {
        try {
            var appPlugin = window.Capacitor.Plugins.App;
            return Promise.resolve(appPlugin.getInfo()).then(function (info) {
                return info && info.version ? String(info.version) : null;
            });
        } catch (e) {
            return Promise.resolve(null);
        }
    }

    function storeVersion() {
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var timer = setTimeout(function () { if (controller) controller.abort(); }, TIMEOUT_MS);
        return fetch(LOOKUP_URL, { cache: 'no-store', signal: controller ? controller.signal : undefined })
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (data) {
                clearTimeout(timer);
                var item = data && data.results && data.results[0];
                return item && item.version ? String(item.version) : null;
            })
            .catch(function () {
                clearTimeout(timer);
                return null;
            });
    }

    function anotherDialogOpen() {
        return !!document.querySelector('.modal-overlay:not(.hidden)');
    }

    function showPrompt(installed, store, attempt) {
        if (anotherDialogOpen() && attempt < MAX_RETRIES) {
            setTimeout(function () { showPrompt(installed, store, attempt + 1); }, RETRY_MS);
            return;
        }
        if (anotherDialogOpen() || typeof showConfirm !== 'function') return;
        promptedThisLaunch = true;
        var message = t('update.message', { version: store });
        // « Annuler » ferme sans rien faire ; « Mettre à jour » ouvre la fiche
        // App Store. window.open est appelé directement depuis le clic : iOS
        // le confie alors à l'App Store (et non à la WebView).
        showConfirm(message, function () {
            window.open(APP_STORE_URL, '_blank');
        }, { okLabel: t('update.action') });
    }

    // Point d'entrée : à appeler une fois au démarrage de l'app.
    function checkAndPrompt() {
        if (promptedThisLaunch || !isNativeIos()) return Promise.resolve(false);
        return Promise.all([installedVersion(), storeVersion()]).then(function (versions) {
            var installed = versions[0];
            var store = versions[1];
            if (!installed || !store) return false;
            if (compareVersions(installed, store) >= 0) return false;
            showPrompt(installed, store, 0);
            return true;
        }).catch(function () {
            return false;
        });
    }

    return {
        APP_STORE_URL: APP_STORE_URL,
        compareVersions: compareVersions,
        checkAndPrompt: checkAndPrompt
    };
});
