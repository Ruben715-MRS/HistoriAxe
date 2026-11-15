// =========================================================================
// === LES LIEUX POUR NOMMER LA POSITION : construction de assets/geo/places.json ===
// =========================================================================
// Source : GeoNames, fichier cities15000 (CC BY 4.0, https://www.geonames.org). On garde les localités d'au moins MIN_POP habitants,
// sous la forme compacte [nom, code pays, latitude, longitude]. Sert à nommer la position de l'appareil dans les Zmanim (calcul sur
// l'appareil : la position ne part nulle part).
//
// Usage : node scripts/cities/build_places.js chemin/vers/cities15000.txt

const fs = require('node:fs');
const path = require('node:path');

const MIN_POP = 100000;
const src = process.argv[2];
if (!src) { console.error('Usage : node scripts/cities/build_places.js cities15000.txt'); process.exit(1); }

const places = fs.readFileSync(src, 'utf8').split('\n').filter(Boolean).map(line => line.split('\t'))
    .filter(f => f[6] === 'P' && Number(f[14]) >= MIN_POP)
    .sort((a, b) => Number(b[14]) - Number(a[14]))
    .map(f => [f[1], f[8], Math.round(Number(f[4]) * 1000) / 1000, Math.round(Number(f[5]) * 1000) / 1000]);

const out = { v: 1, source: 'GeoNames (CC BY 4.0), cities15000, population >= ' + MIN_POP, places };
fs.writeFileSync(path.join(__dirname, '..', '..', 'assets', 'geo', 'places.json'), JSON.stringify(out) + '\n');
console.log(places.length + ' lieux');
