// La direction du Kotel (js/compassCore.js) : des repères géographiques connus, les deux calculs de cap, la correction de la déclinaison et l'angle à tourner.

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/compassCore.js');

const near = (got, want, tol, label) => assert.ok(Math.abs(C.signed(got - want)) <= tol, `${label} : ${got.toFixed(2)}° au lieu de ${want}° (±${tol}°)`);

test('grand cercle : des directions connues de Jérusalem (New York au nord-est, Sydney au nord-ouest, Paris au sud-est)', () => {
    const k = C.KOTEL;
    near(C.greatCircleBearing(40.7128, -74.006, k.lat, k.lon), 54.6, 1.5, 'New York');                // ≈ 55° (nord-est)
    near(C.greatCircleBearing(48.8566, 2.3522, k.lat, k.lon), 112.5, 1, 'Paris');                     // ≈ 112° (est-sud-est)
    near(C.greatCircleBearing(51.5, -0.12, k.lat, k.lon), 113.6, 1, 'Londres');                       // ≈ 114°
    near(C.greatCircleBearing(43.3, 5.37, k.lat, k.lon), 106.1, 1, 'Marseille');                      // ≈ 106° (est-sud-est)
    near(C.greatCircleBearing(-33.8688, 151.2093, k.lat, k.lon), 286.7, 1, 'Sydney');                 // ≈ 287° (ouest-nord-ouest)
    near(C.greatCircleBearing(34.0522, -118.2437, k.lat, k.lon), 23.8, 1, 'Los Angeles');             // ≈ 24° (nord-nord-est, par le pôle)
    near(C.greatCircleBearing(31.0, 35.2345, k.lat, k.lon), 0, 0.5, 'plein nord');
    near(C.greatCircleBearing(32.5, 35.2345, k.lat, k.lon), 180, 0.5, 'plein sud');
    near(C.greatCircleBearing(31.7767, 30, k.lat, k.lon), 90, 2, 'presque plein est (le grand cercle remonte un peu vers le pôle)');
});

test('loxodromie : une ligne droite sur la carte ; elle diffère nettement du grand cercle depuis New York, très peu de Jérusalem', () => {
    const k = C.KOTEL;
    const ny = C.rhumbBearing(40.7128, -74.006, k.lat, k.lon);
    assert.ok(ny > 90 && ny < 100, 'New York : presque plein est, un peu au sud, ' + ny.toFixed(1));
    assert.ok(Math.abs(ny - C.greatCircleBearing(40.7128, -74.006, k.lat, k.lon)) > 15, 'des dizaines de degrés d\'écart');
    near(C.rhumbBearing(31.0, 35.2345, k.lat, k.lon), 0, 0.01, 'plein nord');
    near(C.rhumbBearing(31.7767, 20, k.lat, k.lon), 90, 0.01, 'plein est le long d\'un parallèle');
    // depuis Marseille, la différence est de quelques degrés
    assert.ok(Math.abs(C.rhumbBearing(43.3, 5.37, k.lat, k.lon) - C.greatCircleBearing(43.3, 5.37, k.lat, k.lon)) < 12, 'quelques degrés de Marseille (10° ici)');
    // par le chemin le plus court en longitude (de l'Asie de l'Est à l'ouest, de l'Amérique à l'est)
    const tokyo = C.rhumbBearing(35.68, 139.69, k.lat, k.lon);
    assert.ok(tokyo > 255 && tokyo < 280, 'Tokyo : vers l\'ouest ' + tokyo.toFixed(1));
    const la = C.rhumbBearing(34.05, -118.24, k.lat, k.lon);
    assert.ok(la > 85 && la < 95, 'Los Angeles : vers l\'est ' + la.toFixed(1));
});

test('distance : Paris ≈ 3 330 km, Marseille ≈ 2 900 km, New York ≈ 9 170 km, Sydney ≈ 14 100 km ; au Kotel, on y est', () => {
    const k = C.KOTEL;
    assert.ok(Math.abs(C.distanceKm(48.8566, 2.3522, k.lat, k.lon) - 3333) < 40);
    assert.ok(Math.abs(C.distanceKm(43.3, 5.37, k.lat, k.lon) - 2907) < 40);
    assert.ok(Math.abs(C.distanceKm(-33.8688, 151.2093, k.lat, k.lon) - 14128) < 100);
    assert.ok(Math.abs(C.distanceKm(40.7128, -74.006, k.lat, k.lon) - 9170) < 120);
    const here = C.toKotel(31.7767, 35.2345, 'great');
    assert.equal(here.here, true);
    assert.equal(here.bearing, null);
    const near100 = C.toKotel(31.7772, 35.2347, 'great');
    assert.equal(near100.here, true);                                   // à 60 m
    const far = C.toKotel(43.3, 5.37, 'rhumb');
    assert.equal(far.here, false);
    assert.ok(far.bearing > 110 && far.bearing < 120, 'la loxodromie de Marseille : ' + far.bearing.toFixed(1));
    assert.notEqual(C.toKotel(40.7128, -74.006, 'rhumb').bearing, C.toKotel(40.7128, -74.006, 'great').bearing);
    assert.equal(C.toKotel(40.7128, -74.006).bearing, C.toKotel(40.7128, -74.006, 'great').bearing, 'le grand cercle est le défaut');
});

test('boussole : le cap vrai ajoute la déclinaison ; l\'angle à tourner est le plus court, signé', () => {
    assert.equal(C.trueHeading(350, 12), 2);                            // 350° magnétique + 12° est
    assert.equal(C.trueHeading(10, -12.5), 357.5);                      // New York : nord magnétique à l'ouest
    assert.equal(C.trueHeading(90), 90);
    assert.equal(C.turnBy(108, 95), 13);                                // il faut tourner de 13° vers la droite
    assert.equal(C.turnBy(10, 350), 20);                                // par-dessus le nord
    assert.equal(C.turnBy(350, 10), -20);
    assert.equal(C.turnBy(180, 0), 180);
    assert.equal(C.turnBy(90, 90), 0);
    assert.equal(C.norm(-30), 330);
    assert.equal(C.norm(725), 5);
    assert.equal(C.signed(270), -90);
});

test('lissage : l\'aiguille ne fait pas le tour à l\'envers quand le cap passe de 359° à 1°', () => {
    assert.equal(C.smooth(null, 120, 0.3), 120);
    const s = C.smooth(359, 1, 0.5);
    assert.ok(s === 0, 'passe par le nord : ' + s);                     // 359 + 0,5 × 2 = 360 = 0
    const t = C.smooth(10, 350, 0.5);
    assert.equal(t, 0);
    assert.equal(C.smooth(100, 110, 0), 100);
    assert.equal(C.smooth(100, 110, 1), 110);
});

test('les 16 vents', () => {
    assert.equal(C.wind(0), 'N');
    assert.equal(C.wind(359), 'N');
    assert.equal(C.wind(90), 'E');
    assert.equal(C.wind(108), 'ESE');
    assert.equal(C.wind(114), 'ESE');
    assert.equal(C.wind(135), 'SE');
    assert.equal(C.wind(270), 'O');
    assert.equal(C.wind(306), 'NO');
    assert.equal(C.WINDS.length, 16);
});
