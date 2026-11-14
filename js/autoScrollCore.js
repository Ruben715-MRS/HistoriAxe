// =========================================================================
// === DÉFILEMENT AUTOMATIQUE (« prompteur » ; règles, sans DOM) ===
// =========================================================================
// La lecture d'un long texte (Tanakh, récits) défile toute seule, à une vitesse choisie ; au bas du texte, un compte à rebours mène au chapitre
// suivant. Ici : la machine à états et le calcul du mouvement, sans rien toucher à la page (js/app/autoscroll.js s'en sert). Testé dans
// tests/autoScrollCore.test.js.
//
// États : 'idle' (rien ne défile, ou le texte est fini), 'running', 'paused', 'countdown' (au bas du texte, avant le chapitre suivant).
// Un état est un objet { mode, speed, carry, remaining, settle } qu'on ne modifie pas : chaque fonction en rend un nouveau.
//   speed     : rang dans SPEEDS ;
//   carry     : la fraction de pixel pas encore appliquée (le défilement du système ne prend que des pixels entiers : à vitesse lente, sans ce reste, le texte
//               ne bougerait pas) ;
//   remaining : millisecondes restantes du compte à rebours ;
//   settle    : millisecondes pendant lesquelles on laisse le nouveau chapitre s'installer (il se remet en haut de l'écran un instant après) sans
//               regarder si l'on est au bas du texte.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.AutoScrollCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Pixels par seconde ; une seconde est la même sur un écran à 60 ou à 120 Hz, car le mouvement dépend du temps écoulé, pas du nombre d'images.
    var SPEEDS = [8, 14, 22, 32, 46, 64, 90];
    var DEFAULT_SPEED = 2;
    var COUNTDOWN_MS = 5000;
    var SETTLE_MS = 400;
    var MAX_FRAME_MS = 100;   // une image très en retard (onglet en arrière-plan) ne fait pas sauter le texte
    var END_TOLERANCE = 2;    // pixels : « au bas » tolère l'arrondi du défilement

    function clampSpeed(i) {
        var n = Math.round(Number(i));
        if (!isFinite(n)) return DEFAULT_SPEED;
        return Math.max(0, Math.min(SPEEDS.length - 1, n));
    }

    function create(speed) {
        return { mode: 'idle', speed: clampSpeed(speed === undefined ? DEFAULT_SPEED : speed), carry: 0, remaining: 0, settle: 0 };
    }

    function with_(state, changes) {
        var out = {};
        Object.keys(state).forEach(function (k) { out[k] = state[k]; });
        Object.keys(changes).forEach(function (k) { out[k] = changes[k]; });
        return out;
    }

    // Les pixels entiers à défiler pendant `dtMs`, et ce qui reste de la fraction.
    function advance(carry, dtMs, pxPerSec) {
        var dt = Math.max(0, Math.min(Number(dtMs) || 0, MAX_FRAME_MS));
        var total = (carry || 0) + (pxPerSec * dt) / 1000;
        var px = Math.floor(total);
        return { px: px, carry: total - px };
    }

    // Le bas du texte est-il atteint ?
    function atEnd(scrollTop, scrollHeight, clientHeight) {
        return scrollHeight - clientHeight - scrollTop <= END_TOLERANCE;
    }

    function start(state) {
        if (state.mode === 'running' || state.mode === 'countdown') return state;
        return with_(state, { mode: 'running', carry: 0, remaining: 0 });
    }

    function pause(state) {
        if (state.mode !== 'running' && state.mode !== 'countdown') return state;
        return with_(state, { mode: 'paused', carry: 0, remaining: 0 });   // pendant le compte à rebours, pause = on reste dans ce chapitre
    }

    function stop(state) {
        return with_(state, { mode: 'idle', carry: 0, remaining: 0, settle: 0 });
    }

    function toggle(state) {
        return state.mode === 'running' || state.mode === 'countdown' ? pause(state) : start(state);
    }

    function faster(state) { return with_(state, { speed: clampSpeed(state.speed + 1) }); }
    function slower(state) { return with_(state, { speed: clampSpeed(state.speed - 1) }); }

    // Les secondes entières affichées par le compte à rebours (5, 4, 3, 2, 1).
    function countdownSeconds(state) {
        return Math.max(0, Math.ceil(state.remaining / 1000));
    }

    // Une image. `metrics` : { top, height, client } de l'écran qui défile ; `hasNext` : y a-t-il un chapitre après celui-ci ?
    // Rend { state, scroll, action } : `scroll` = pixels entiers à ajouter à scrollTop ; `action` = null, 'next' (passer au chapitre suivant)
    // ou 'finished' (le texte est fini, rien ne suit).
    function frame(state, dtMs, metrics, hasNext) {
        var dt = Math.max(0, Math.min(Number(dtMs) || 0, MAX_FRAME_MS));
        if (state.mode === 'countdown') {
            var left = state.remaining - dt;
            if (left > 0) return { state: with_(state, { remaining: left }), scroll: 0, action: null };
            return { state: with_(state, { mode: 'running', carry: 0, remaining: 0, settle: SETTLE_MS }), scroll: 0, action: 'next' };
        }
        if (state.mode !== 'running') return { state: state, scroll: 0, action: null };
        if (state.settle > 0) return { state: with_(state, { settle: Math.max(0, state.settle - dt) }), scroll: 0, action: null };
        if (atEnd(metrics.top, metrics.height, metrics.client)) {
            if (hasNext) return { state: with_(state, { mode: 'countdown', carry: 0, remaining: COUNTDOWN_MS }), scroll: 0, action: null };
            return { state: stop(state), scroll: 0, action: 'finished' };
        }
        var step = advance(state.carry, dt, SPEEDS[state.speed]);
        return { state: with_(state, { carry: step.carry }), scroll: step.px, action: null };
    }

    return {
        SPEEDS: SPEEDS, DEFAULT_SPEED: DEFAULT_SPEED, COUNTDOWN_MS: COUNTDOWN_MS, SETTLE_MS: SETTLE_MS, MAX_FRAME_MS: MAX_FRAME_MS,
        clampSpeed: clampSpeed, create: create, advance: advance, atEnd: atEnd, start: start, pause: pause, stop: stop, toggle: toggle,
        faster: faster, slower: slower, countdownSeconds: countdownSeconds, frame: frame
    };
}));
