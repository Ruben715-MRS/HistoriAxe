// La déclinaison magnétique (js/geomagCore.js, WMM 2025) : les valeurs de référence OFFICIELLES du modèle (NOAA / BGS), puis des repères connus.
// tests/fixtures/wmm2025-test-values.csv : date, altitude (km), latitude, longitude, X, Y, Z, H, F, inclinaison, déclinaison.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/geomagCore.js');

const rows = fs.readFileSync(path.join(__dirname, 'fixtures', 'wmm2025-test-values.csv'), 'utf8').trim().split('\n').slice(1).map((l) => {
    const f = l.split(',').map(Number);
    return { date: f[0], alt: f[1], lat: f[2], lon: f[3], x: f[4], y: f[5], z: f[6], h: f[7], f: f[8], incl: f[9], decl: f[10] };
});

test('les 100 valeurs de référence officielles du WMM 2025 (2025 à 2029,5) : déclinaison à 0,01°, composantes à 5 nT', () => {
    assert.equal(rows.length, 100);
    rows.forEach((r) => {
        const f = G.field(r.lat, r.lon, r.alt, r.date);
        const label = `${r.date} alt ${r.alt} lat ${r.lat} lon ${r.lon}`;
        assert.ok(Math.abs(f.declination - r.decl) <= 0.01, `${label} : déclinaison ${f.declination.toFixed(3)} au lieu de ${r.decl}`);
        assert.ok(Math.abs(f.inclination - r.incl) <= 0.01, `${label} : inclinaison`);
        assert.ok(Math.abs(f.x - r.x) <= 5, `${label} : X ${f.x.toFixed(1)} au lieu de ${r.x}`);
        assert.ok(Math.abs(f.y - r.y) <= 5, `${label} : Y`);
        assert.ok(Math.abs(f.z - r.z) <= 5, `${label} : Z`);
        assert.ok(Math.abs(f.horizontal - r.h) <= 5, `${label} : H`);
        assert.ok(Math.abs(f.total - r.f) <= 5, `${label} : F`);
    });
});

test('repères : la déclinaison de New York (ouest, ≈ −12,5°), Marseille (est, ≈ +2,5°), Jérusalem (est, ≈ +5,5°), Sydney (≈ +12,5°)', () => {
    const t = Date.UTC(2026, 10, 12);
    const d = (lat, lon) => G.declination(lat, lon, t).degrees;
    assert.ok(d(40.7128, -74.006) > -13.5 && d(40.7128, -74.006) < -11.5, 'New York');
    assert.ok(d(43.3, 5.37) > 1.5 && d(43.3, 5.37) < 3.5, 'Marseille');
    assert.ok(d(31.7767, 35.2345) > 4.5 && d(31.7767, 35.2345) < 6.5, 'Jérusalem');
    assert.ok(d(-33.87, 151.21) > 11.5 && d(-33.87, 151.21) < 13.5, 'Sydney');
    assert.ok(d(34.05, -118.24) > 10.5 && d(34.05, -118.24) < 13, 'Los Angeles');
});

test('période de validité : le modèle couvre 2025 à 2029 ; au-delà, l\'écran doit le dire', () => {
    assert.equal(G.declination(43.3, 5.37, Date.UTC(2026, 5, 1)).valid, true);
    assert.equal(G.declination(43.3, 5.37, Date.UTC(2024, 5, 1)).valid, false);
    assert.equal(G.declination(43.3, 5.37, Date.UTC(2031, 0, 1)).valid, false);
    assert.ok(Math.abs(G.decimalYear(Date.UTC(2026, 6, 2)) - 2026.5) < 0.01);
    // l'altitude change à peine la déclinaison
    assert.ok(Math.abs(G.declination(43.3, 5.37, Date.UTC(2026, 5, 1), 0.5).degrees - G.declination(43.3, 5.37, Date.UTC(2026, 5, 1)).degrees) < 0.05);
});
