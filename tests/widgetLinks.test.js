const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../js/widgetLinks.js');

test('les liens des widgets donnent leur écran', () => {
    assert.equal(L.routeOf('historiaxe://widget/onthisday'), 'onthisday');
    assert.equal(L.routeOf('historiaxe://widget/onthisday?d=11-19'), 'onthisday');
});

test('les autres liens ne sont pas ceux des widgets', () => {
    assert.equal(L.routeOf('historiaxe://auth#access_token=x'), null);
    assert.equal(L.routeOf('https://histori-axe.vercel.app/widget/onthisday'), null);
    assert.equal(L.routeOf(''), null);
    assert.equal(L.routeOf(undefined), null);
});

test('sans app native, écouter et vider la file ne fait rien', () => {
    assert.doesNotThrow(() => { L.listen(); L.flush(); });
});
