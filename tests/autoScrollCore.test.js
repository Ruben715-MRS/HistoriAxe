const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../js/autoScrollCore.js');

const mid = { top: 100, height: 5000, client: 800 };
const bottom = { top: 4200, height: 5000, client: 800 };

// Fait tourner `seconds` secondes d'images à `fps` images par seconde ; rend le total de pixels défilés et l'état final.
function run(state, seconds, fps, metrics, hasNext) {
    let px = 0;
    let actions = [];
    const dt = 1000 / fps;
    for (let i = 0; i < Math.round(seconds * fps); i++) {
        const r = A.frame(state, dt, metrics, hasNext);
        state = r.state;
        px += r.scroll;
        if (r.action) actions.push(r.action);
    }
    return { state, px, actions };
}

test('la vitesse est en pixels par seconde : même distance à 30, 60 ou 120 images par seconde', () => {
    const running = A.start(A.create(2));   // 22 px/s
    for (const fps of [30, 60, 120]) {
        const r = run(running, 10, fps, mid, true);
        assert.ok(Math.abs(r.px - 220) <= 1, fps + ' i/s : ' + r.px);
    }
});

test('à vitesse lente, la fraction de pixel est gardée : le texte avance quand même', () => {
    const running = A.start(A.create(0));   // 8 px/s, soit 0,13 px par image à 60 Hz
    const r = run(running, 10, 60, mid, true);
    assert.ok(Math.abs(r.px - 80) <= 1, String(r.px));
    assert.ok(r.px > 0);
});

test('une image très en retard ne fait pas sauter le texte', () => {
    const running = A.start(A.create(6));   // 90 px/s
    const r = A.frame(running, 5000, mid, true);
    assert.ok(r.scroll <= 9, 'au plus 100 ms de mouvement : ' + r.scroll);
});

test('les vitesses sont bornées et croissantes', () => {
    let s = A.create(0);
    assert.equal(A.slower(s).speed, 0);
    for (let i = 0; i < 20; i++) s = A.faster(s);
    assert.equal(s.speed, A.SPEEDS.length - 1);
    for (let i = 1; i < A.SPEEDS.length; i++) assert.ok(A.SPEEDS[i] > A.SPEEDS[i - 1]);
    assert.equal(A.clampSpeed('abc'), A.DEFAULT_SPEED);
    assert.equal(A.clampSpeed(-4), 0);
});

test('en pause ou à l\'arrêt, rien ne défile', () => {
    const idle = A.create();
    assert.equal(A.frame(idle, 16, mid, true).scroll, 0);
    const paused = A.pause(A.start(idle));
    assert.equal(paused.mode, 'paused');
    assert.equal(A.frame(paused, 16, mid, true).scroll, 0);
    assert.equal(A.toggle(paused).mode, 'running');
    assert.equal(A.toggle(A.toggle(paused)).mode, 'paused');
});

test('au bas du texte avec un chapitre suivant : compte à rebours de 5 s, puis « next »', () => {
    let r = A.frame(A.start(A.create()), 16, bottom, true);
    assert.equal(r.state.mode, 'countdown');
    assert.equal(A.countdownSeconds(r.state), 5);
    r = run(r.state, 4.5, 60, bottom, true);
    assert.equal(r.state.mode, 'countdown');
    assert.equal(A.countdownSeconds(r.state), 1);
    assert.deepEqual(r.actions, []);
    r = run(r.state, 0.55, 60, bottom, true);
    assert.deepEqual(r.actions, ['next']);
    assert.equal(r.state.mode, 'running');
});

test('après « next », le nouveau chapitre s\'installe : le bas de l\'ancien texte ne relance pas un compte à rebours', () => {
    let state = A.frame(A.start(A.create()), 16, bottom, true).state;
    let r = { state, actions: [] };
    while (!r.actions.length) r = run(r.state, 1 / 60, 60, bottom, true);   // image par image, jusqu'au « next »
    assert.deepEqual(r.actions, ['next']);
    // le texte n'est pas encore remis en haut : les métriques sont encore celles du bas
    const early = A.frame(r.state, 16, bottom, true);
    assert.equal(early.state.mode, 'running');
    assert.equal(early.action, null);
    const later = run(r.state, 1, 60, mid, true);
    assert.ok(later.px > 0, 'le défilement reprend sur le nouveau chapitre');
});

test('pause pendant le compte à rebours : on reste dans le chapitre', () => {
    const counting = A.frame(A.start(A.create()), 16, bottom, true).state;
    const paused = A.pause(counting);
    assert.equal(paused.mode, 'paused');
    assert.deepEqual(run(paused, 10, 60, bottom, true).actions, []);
});

test('au bas du dernier texte (rien ne suit) : « finished » et arrêt', () => {
    const r = A.frame(A.start(A.create()), 16, bottom, false);
    assert.equal(r.action, 'finished');
    assert.equal(r.state.mode, 'idle');
});

test('atEnd tolère l\'arrondi du défilement et un texte plus court que l\'écran', () => {
    assert.equal(A.atEnd(4199, 5000, 800), true);
    assert.equal(A.atEnd(4190, 5000, 800), false);
    assert.equal(A.atEnd(0, 600, 800), true);
});

test('les états ne sont jamais modifiés en place', () => {
    const s = A.create(3);
    const frozen = Object.freeze(Object.assign({}, s));
    assert.doesNotThrow(() => { A.start(frozen); A.pause(A.start(frozen)); A.faster(frozen); A.frame(A.start(frozen), 16, mid, true); });
});
