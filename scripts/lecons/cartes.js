// Dessine les cartes et les schémas des leçons (assets/lecons/<classe>/*.svg). Usage : node scripts/lecons/cartes.js
// Fond : assets/geo/countries.json (Natural Earth, domaine public). Empires : js/historyMapsCore.js. Chiffres : donnees.json.
// Une carte s'affiche à 330 px de large sur un téléphone pour 640 unités : les textes font donc au moins 21 unités.
const fs = require('node:fs');
const path = require('node:path');
const R = path.resolve(__dirname, '../..');
const H = require(path.join(R, 'js/historyMapsCore.js'));
const read = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const geo = read('assets/geo/countries.json');
const physical = read('assets/geo/physical.json').items;
const data = read('scripts/lecons/donnees.json');
let classe = '5e'; // le dossier de la classe en cours
const W = 640;
const SEA = '#DBE8EF', LAND = '#F3ECDD', INK = '#1F2933';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const polys = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const doc = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Inter, Arial, sans-serif">${body}</svg>\n`;
const save = (name, svg) => { fs.writeFileSync(path.join(R, 'assets/lecons', classe, name + '.svg'), svg); console.log(name, Math.round(svg.length / 1024) + ' Ko'); };

function view([x0, x1, y0, y1], step = 0) { // step : écart minimal entre deux points, pour alléger une carte très découpée
    const c = Math.cos((y0 + y1) / 2 * Math.PI / 180), k = W / ((x1 - x0) * c), h = Math.round((y1 - y0) * k);
    const P = ([x, y]) => [(x - x0) * c * k, (y1 - y) * k];
    const clamp = ([x, y]) => [Math.max(x0 - 3, Math.min(x1 + 3, x)), Math.max(y0 - 3, Math.min(y1 + 3, y))];
    const ring = (r) => {
        const out = []; let last = null;
        for (const q of r) { const p = P(clamp(q)).map((v) => Math.round(v * 2) / 2); if (step && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < step) continue; if (!last || p[0] !== last[0] || p[1] !== last[1]) out.push(p.join(' ')); last = p; }
        return out.length > 2 ? 'M' + out.join('L') + 'Z' : '';
    };
    let land = '';
    for (const f of geo.features) for (const poly of polys(f.geometry)) {
        const xs = poly[0].map((q) => q[0]), ys = poly[0].map((q) => q[1]);
        if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...ys) < y0 || Math.min(...ys) > y1) continue;
        land += ring(poly[0]);
    }
    return { P, h, ring, land };
}

function label(x, y, text, anchor = 'start', size = 21, weight = 600) {
    return `<text x="${Math.round(x)}" y="${Math.round(y)}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${INK}" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${esc(text)}</text>`;
}

// Une carte à zones et à lieux. places : [nom, [lon, lat], ancre, décalage x, décalage y, couleur du point].
function map(name, box, zones, places, extra, step) {
    const v = view(box, step);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><clipPath id="t"><path d="${v.land}"/></clipPath><path d="${v.land}" fill="${LAND}"/><g clip-path="url(#t)">`;
    for (const z of zones) for (const r of z.rings) s += `<path d="${v.ring(r)}" fill="${z.color}" fill-opacity="${z.opacity || 0.8}"/>`;
    s += '</g>' + (extra ? extra(v) : '');
    for (const [, q, , , , color] of places) { const [x, y] = v.P(q).map(Math.round); s += `<circle cx="${x}" cy="${y}" r="6.5" fill="${color || INK}" stroke="#fff" stroke-width="2.5"/>`; }
    for (const [n, q, a, dx, dy] of places) { const [x, y] = v.P(q); s += label(x + (dx ?? 11), y + (dy ?? 7), n, a || 'start'); }
    save(name, doc(W, v.h, s));
}
const rings = (id, year, pick) => H.ENTITIES.find((e) => e.id === id).snapshots.find((s) => s.year === year).zones.filter((z, i) => !pick || pick(z, i)).map((z) => z.ring);

// Projection Equal Earth, à surfaces égales : la seule honnête pour colorier des pays.
function equalEarth([lon, lat]) {
    const A = [1.340264, -0.081106, 0.000893, 0.003796], M = Math.sqrt(3) / 2;
    const t = Math.asin(M * Math.sin(lat * Math.PI / 180)), t2 = t * t, t6 = t2 * t2 * t2;
    return [lon * Math.PI / 180 * Math.cos(t) / (M * (A[0] + 3 * A[1] * t2 + t6 * (7 * A[2] + 9 * A[3] * t2))), t * (A[0] + A[1] * t2 + t6 * (A[2] + A[3] * t2))];
}
const NODATA = '#D5D8DC';
// Une seule teinte, du clair au foncé, pour chaque carte : 5 classes.
const RAMPS = {
    violet: ['#EDE3F4', '#CDB2DF', '#A67FC4', '#7D4FA3', '#512A73'], vert: ['#DDF0E9', '#A9D8C8', '#68B39B', '#2F8570', '#0B5344'],
    bleu: ['#DEEBF7', '#A9CBE8', '#66A0D0', '#2F70AB', '#113F70'], orange: ['#FBE8D3', '#F5C28E', '#E3914A', '#B9611E', '#7A3A0B'], rouge: ['#F9E1DC', '#EFB3A8', '#D97B6C', '#B0463B', '#731F1B']
};
function world(name, key, limits, ramp) {
    const k = W / (2 * equalEarth([180, 0])[0]), top = equalEarth([0, 83])[1], bottom = equalEarth([0, -56])[1], h = Math.round((top - bottom) * k);
    const P = (q) => { const [x, y] = equalEarth(q); return [Math.round((W / 2 + x * k) * 2) / 2, Math.round((top - y) * k * 2) / 2]; };
    let s = `<rect width="${W}" height="${h}" fill="#EEF3F6"/><g stroke="#fff" stroke-width="0.7" stroke-linejoin="round">`;
    for (const f of geo.features) {
        if (f.properties.id === 'ATA') continue;
        let d = '';
        for (const poly of polys(f.geometry)) {
            const out = []; let last = '';
            for (const q of poly[0]) { const p = P(q).join(' '); if (p !== last) out.push(p); last = p; }
            if (out.length > 2) d += 'M' + out.join('L') + 'Z';
        }
        if (!d) continue;
        const val = data[key][f.properties.id];
        s += `<path d="${d}" fill="${val == null ? NODATA : RAMPS[ramp][limits.filter((l) => val >= l).length]}"/>`;
    }
    save(name, doc(W, h, s + '</g>'));
}

// --- Histoire ---
map('byzance-565', [-9, 41, 27, 50], [{ rings: rings('byzance', 565, (z, i) => i === 0), color: '#8D2F86' }, { rings: rings('byzance', 565, (z, i) => i > 0), color: '#D98BD0' }],
    [['Constantinople', [28.98, 41.01], 'middle', 0, -14], ['Ravenne', [12.2, 44.42], 'middle', 0, -13], ['Rome', [12.5, 41.9], 'end', -12, 7], ['Carthage', [10.32, 36.85], 'middle', 0, 28], ['Alexandrie', [29.92, 31.2], 'middle', 0, 28], ['Jérusalem', [35.22, 31.77], 'middle', -8, -13]]);
map('carolingien-814', [-9, 31, 35.5, 56], [{ rings: rings('carolingien', 814), color: '#2F5FA8', opacity: 0.6 }],
    [['Aix-la-Chapelle', [6.08, 50.78]], ['Rome', [12.5, 41.9]], ['Paris', [2.35, 48.86], 'end', -12, 7], ['Barcelone', [2.17, 41.39], 'middle', 0, 28], ['Constantinople', [28.98, 41.01], 'end', -4, 30], ['Verdun', [5.38, 49.16], 'start', 11, 16]]);
map('islam-750', [-12, 74, 8, 50], [{ rings: rings('califat', 750), color: '#7CC0A6' }, { rings: rings('califat', 661), color: '#1F7A5C' }],
    [['La Mecque', [39.83, 21.42], 'middle', 0, 28], ['Médine', [39.6, 24.47], 'end', -10, 4], ['Damas', [36.3, 33.5], 'end', -10, 4], ['Bagdad', [44.4, 33.3], 'start', 10, 4], ['Cordoue', [-4.78, 37.89], 'middle', 14, 28], ['Poitiers', [0.34, 46.58], 'start', 10, 4], ['Constantinople', [28.98, 41.01], 'middle', 0, -13], ['Samarcande', [66.97, 39.65], 'end', 14, -13]]);
map('villes-moyen-age', [-6, 22, 41, 56.5], [],
    [['Paris', [2.35, 48.86], 'end', -12, 7], ['Londres', [-0.12, 51.5], 'end', -12, 7], ['Bruges', [3.22, 51.21], 'end', 10, -13], ['Gand', [3.72, 51.05], 'start', 11, 10], ['Cologne', [6.96, 50.94], 'start', 11, 10], ['Lübeck', [10.69, 53.87]], ['Troyes', [4.08, 48.3], 'start', 11, 14, '#B4531A'], ['Provins', [3.3, 48.56], 'start', 10, -8, '#B4531A'], ['Lyon', [4.84, 45.76]], ['Milan', [9.19, 45.46], 'middle', 0, -13], ['Venise', [12.33, 45.44]], ['Gênes', [8.93, 44.41], 'end', -10, 12], ['Florence', [11.25, 43.77]], ['Montpellier', [3.88, 43.61], 'end', -10, 7]]);
map('empires-1520', [-10, 50, 24, 56], [{ rings: rings('charles-quint', 1519), color: '#C4791B' }, { rings: rings('ottoman', 1520), color: '#1F7A5C' }],
    [['Madrid', [-3.7, 40.42], 'middle', 0, -13], ['Bruxelles', [4.35, 50.85], 'end', -10, 7], ['Vienne', [16.37, 48.21], 'start', 10, -6], ['Paris', [2.35, 48.86], 'end', -10, 7], ['Rome', [12.5, 41.9], 'end', -11, 4], ['Istanbul', [28.98, 41.01], 'middle', 0, -13], ['Lépante', [21.83, 38.39], 'end', -8, 22], ['Le Caire', [31.24, 30.04], 'middle', 0, 28], ['La Mecque →', [40, 24.4], 'end', 80, 0]].slice(0, 8));
map('reformes', [-7, 24, 41, 58], [],
    [['Wittenberg', [12.65, 51.87], 'start', 11, 0, '#B4531A'], ['Worms', [8.36, 49.63], 'start', 11, 7, '#B4531A'], ['Genève', [6.14, 46.2], 'end', -11, 4, '#2F5FA8'], ['Londres', [-0.12, 51.5], 'end', -11, 7, '#6B2A63'], ['Paris', [2.35, 48.86], 'end', -11, 7], ['Nantes', [-1.55, 47.22], 'middle', 0, 28], ['Trente', [11.12, 46.07], 'start', 11, 2, '#8A6D00'], ['Rome', [12.5, 41.9], 'end', -11, 7, '#8A6D00'], ['Mayence', [8.27, 50.0], 'end', -11, -4]]);
// Les voyages : une carte du monde simple, sur laquelle on trace trois routes (tracés simplifiés).
(function () {
    const v = view([-128, 155, -57, 62]);
    const line = (pts, color, dash) => `<path d="M${pts.map((q) => v.P(q).map(Math.round).join(' ')).join('L')}" fill="none" stroke="${color}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}" stroke="#CBBE9F" stroke-width="0.6"/>`;
    s += line([[-6.9, 37.2], [-15.5, 28], [-30, 26.5], [-50, 25.5], [-66, 25], [-74.5, 24]], '#B4531A');
    s += line([[-9.1, 38.7], [-19, 27], [-25, 15], [-22, 3], [-25, -12], [-14, -29], [10, -35], [18.5, -35.5], [32, -31], [40, -16], [41.5, -4], [55, 6], [75.5, 11.5]], '#1F7A5C', '2 9');
    s += line([[-6.4, 36.8], [-18, 25], [-21, 8], [-33, -8], [-42, -23], [-56, -36], [-65, -47], [-68.5, -52.5], [-76, -52], [-80, -38], [-98, -20], [-128, -8]], '#2F5FA8', '13 9');
    s += line([[155, 11], [144.8, 13.4], [126, 10.5], [124, 6], [127.5, 0.5], [124, -9], [100, -22], [70, -37], [40, -40], [18, -37], [0, -18], [-18, 2], [-25, 15], [-17, 30], [-6.4, 36.8]], '#2F5FA8', '13 9');
    s += label(...v.P([-66, 30]), 'Colomb', 'middle') + label(...v.P([64, -8]), 'Vasco de Gama', 'middle') + label(...v.P([-92, -37]), 'Magellan', 'middle', 21) + label(...v.P([95, -36]), 'et Elcano', 'middle');
    save('voyages', doc(W, v.h, s));
}());
// La seigneurie : un schéma, pas un lieu réel.
(function () {
    const tree = (x, y) => `<path d="M${x} ${y - 30}l15 30h-30z" fill="#2F6B45"/><rect x="${x - 3}" y="${y}" width="6" height="8" fill="#6B4A2B"/>`;
    const house = (x, y, w = 28) => `<rect x="${x}" y="${y}" width="${w}" height="16" fill="#EBD9B4" stroke="#7A5A34" stroke-width="2"/><path d="M${x - 4} ${y}l${w / 2 + 4} -14l${w / 2 + 4} 14z" fill="#A85B32"/>`;
    const strips = (x, y, n, w, h, c) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * w}" y="${y}" width="${w - 3}" height="${h}" fill="${c[i % c.length]}"/>`).join('');
    let s = '<rect width="640" height="520" fill="#DCE7C3"/>';
    s += '<path d="M0 0H640V96Q540 120 430 98T210 104T0 92Z" fill="#A9C795"/>' + [40, 85, 130, 180, 235, 420, 470, 520, 570, 612, 60, 205, 500, 590].map((x, i) => tree(x, i < 10 ? 52 : 82)).join('');
    s += '<path d="M640 330Q520 320 470 380T330 440T0 470" fill="none" stroke="#8FBEDB" stroke-width="22"/><path d="M322 170Q330 260 250 300T120 420" fill="none" stroke="#E6D3A8" stroke-width="12"/>';
    s += strips(370, 150, 8, 31, 120, ['#C9A23C', '#D9BB62']) + strips(20, 150, 9, 21, 110, ['#8DAF4F', '#C9A23C', '#B7CB82']) + strips(30, 340, 6, 25, 76, ['#B7CB82', '#8DAF4F', '#C9A23C']);
    s += '<ellipse cx="312" cy="168" rx="58" ry="24" fill="#B59A6A"/><rect x="284" y="104" width="56" height="60" fill="#B9BEC4" stroke="#59626B" stroke-width="3"/><path d="M284 104v-12h11v12zM306 104v-12h12v12zM329 104v-12h11v12z" fill="#B9BEC4" stroke="#59626B" stroke-width="3"/><rect x="304" y="138" width="16" height="26" fill="#59626B"/>';
    s += '<rect x="262" y="306" width="46" height="28" fill="#E6E1D5" stroke="#59626B" stroke-width="2"/><rect x="308" y="284" width="20" height="50" fill="#E6E1D5" stroke="#59626B" stroke-width="2"/><path d="M308 284l10 -26l10 26zM258 306l27 -16l27 16z" fill="#59626B"/>';
    s += house(212, 330) + house(222, 366) + house(268, 366) + house(312, 362) + house(346, 330);
    s += house(500, 318, 36) + '<circle cx="492" cy="342" r="19" fill="none" stroke="#6B4A2B" stroke-width="5"/><path d="M473 342h38M492 323v38M479 329l26 26M505 329l-26 26" stroke="#6B4A2B" stroke-width="3"/>';
    s += label(312, 214, 'Château', 'middle') + label(494, 300, 'Réserve du seigneur', 'middle') + label(106, 290, 'Tenures', 'middle') + label(104, 334, 'Tenures', 'middle') + label(280, 412, 'Village et église', 'middle') + label(520, 398, 'Moulin', 'middle') + label(330, 40, 'Forêt', 'middle');
    save('seigneurie', doc(640, 520, s));
}());

// --- Géographie ---
world('fecondite', 'fecondite', [1.5, 2.1, 3, 4.5], 'violet');
world('idh', 'idh', [0.55, 0.7, 0.8, 0.9], 'vert');
world('faim', 'faim', [5, 10, 20, 30], 'orange');
world('co2', 'co2', [1, 3, 6, 12], 'rouge');
map('nil', [21, 45, -1.5, 32.5], [], [['Le Caire', [31.24, 30.04], 'end', -12, 4], ['Barrage d’Assouan', [32.88, 23.97], 'end', -12, 7, '#B4531A'], ['Khartoum', [32.53, 15.6], 'end', -12, 7], ['Barrage de la', [35.09, 11.21], 'start', 16, -2, '#B4531A']],
    (v) => {
        let s = '';
        for (const it of physical) if (it.k === 'river' && /nil/i.test(it.id + it.n) && it.g) {
            const lines = it.g.type === 'LineString' ? [it.g.coordinates] : it.g.coordinates;
            for (const l of lines) s += `<path d="M${l.map((q) => v.P(q).map(Math.round).join(' ')).join('L')}" fill="none" stroke="#2F70AB" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
        }
        // Le lac Nasser et le Nil Bleu manquent au fond de carte : tracés à la main, simplifiés.
        for (const l of [[[32.88, 23.97], [32.7, 23.1], [31.9, 22.4], [31.2, 21.8]], [[32.53, 15.6], [33.5, 14.4], [34.3, 12.6], [35.09, 11.21], [35.9, 10.1], [37.3, 10.0], [38.4, 10.6], [38.1, 11.2], [37.4, 11.6]]]) {
            s += `<path d="M${l.map((q) => v.P(q).map(Math.round).join(' ')).join('L')}" fill="none" stroke="#2F70AB" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
        }
        const w = (x, y, tx) => { const p = v.P([x, y]); return label(p[0], p[1], tx, 'middle', 25, 700); };
        const p = v.P([35.09, 11.21]);
        return s + w(27, 27.3, 'ÉGYPTE') + w(27.5, 12.5, 'SOUDAN') + w(40, 6.4, 'ÉTHIOPIE') + label(p[0] + 16, p[1] + 23, 'Renaissance');
    });
// Le risque : la rencontre d'un aléa et d'une population exposée.
(function () {
    let s = '<rect width="640" height="330" fill="#F6F4EE"/><circle cx="235" cy="160" r="145" fill="#2F70AB" fill-opacity="0.28" stroke="#2F70AB" stroke-width="3"/><circle cx="405" cy="160" r="145" fill="#E3914A" fill-opacity="0.32" stroke="#B9611E" stroke-width="3"/>';
    s += label(168, 130, 'ALÉA', 'middle', 27, 700) + label(168, 168, 'cyclone, crue,', 'middle') + label(168, 194, 'séisme…', 'middle');
    s += label(474, 130, 'ENJEUX', 'middle', 27, 700) + label(474, 168, 'habitants,', 'middle') + label(474, 194, 'bâtiments…', 'middle');
    s += label(320, 168, 'RISQUE', 'middle', 29, 800);
    save('schema-risque', doc(640, 330, s));
}());

// =========================================================================
// 4e
// =========================================================================
classe = '4e';
const country = (id) => polys(geo.features.find((f) => f.properties.id === id).geometry).map((p) => p[0]);
const zone = (ids, color, opacity = 0.75) => ({ rings: ids.flatMap(country), color, opacity });
const trace = (v, pts, color, dash, width = 4.5) => `<path d="M${pts.map((q) => v.P(q).map(Math.round).join(' ')).join('L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
// Une flèche courbe d'un point à un autre ; `bend` : écart de la courbe, en unités de la carte.
function arrow(v, a, b, color, bend = 40, width = 6, dash = '') {
    const [x1, y1] = v.P(a), [x2, y2] = v.P(b), dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy);
    const cx = (x1 + x2) / 2 - dy / n * bend, cy = (y1 + y2) / 2 + dx / n * bend;
    const t = Math.atan2(y2 - cy, x2 - cx), p = (r, o) => `${Math.round(x2 + r * Math.cos(t + o))} ${Math.round(y2 + r * Math.sin(t + o))}`;
    const e = [x2 - 14 * Math.cos(t), y2 - 14 * Math.sin(t)].map(Math.round).join(' ');
    return `<path d="M${Math.round(x1)} ${Math.round(y1)}Q${Math.round(cx)} ${Math.round(cy)} ${e}" fill="none" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/><path d="M${p(0, 0)}L${p(-24, 0.42)}L${p(-24, -0.42)}Z" fill="${color}"/>`;
}

// --- Histoire ---
map('traites', [-120, 62, -40, 60], [], [['Nantes', [-1.55, 47.2], 'start', 11, 10], ['Liverpool', [-3, 53.4], 'end', -10, 0], ['Saint-Domingue', [-72.3, 18.9], 'end', 8, -13], ['Gorée', [-17.4, 14.7], 'end', -4, -12], ['Ouidah', [2.1, 6.4], 'start', 6, -13], ['Île Bourbon', [55.5, -21.1], 'end', -4, 30], ['Rio de Janeiro', [-43.2, -22.9], 'end', -8, 26]],
    (v) => arrow(v, [-3, 45], [-19, 17], '#1D4E9E', -30) + arrow(v, [-2, 5], [-68, 16.5], '#B0463B', -34, 11) + arrow(v, [3, 3], [-38, -14], '#B0463B', 24, 11) + arrow(v, [40, -12], [54, -19], '#B0463B', -10, 7) + arrow(v, [-68, 21.5], [-6, 47.5], '#D98A1F', -46));
map('lumieres', [-9, 34, 40, 62], [],
    [['Paris', [2.35, 48.86], 'end', -11, 7, '#B4531A'], ['Londres', [-0.12, 51.5], 'end', -11, 7], ['Édimbourg', [-3.19, 55.95], 'start', 10, -4], ['Amsterdam', [4.9, 52.37], 'middle', 0, -13], ['Berlin', [13.4, 52.52], 'start', 11, 7, '#1F7A5C'], ['Königsberg', [20.5, 54.7], 'middle', 0, -14], ['Genève', [6.14, 46.2], 'start', 11, 7], ['Milan', [9.19, 45.46], 'start', 9, 22], ['Saint-Pétersbourg', [30.3, 59.93], 'end', -11, 4, '#1F7A5C']]);
map('empire-1812', [-10, 33, 35.5, 57], [{ rings: rings('napoleon', 1812, (z) => /satellites/.test(z.name)), color: '#8FB8E8', opacity: 1 }, { rings: rings('napoleon', 1812, (z) => !/satellites/.test(z.name)), color: '#4A64A8', opacity: 1 }],
    [['Paris', [2.35, 48.86], 'middle', 0, -13], ['Madrid', [-3.7, 40.42], 'middle', 0, -13], ['Rome', [12.5, 41.9], 'end', -12, 16], ['Hambourg', [9.99, 53.55], 'middle', 4, -13], ['Austerlitz', [16.76, 49.13], 'start', 10, 6, '#B4531A'], ['Waterloo', [4.4, 50.7], 'end', -9, -3, '#B4531A'], ['Trafalgar', [-6.03, 36.3], 'start', 11, 6, '#B4531A'], ['Varsovie', [21, 52.2], 'start', 10, 0], ['vers Moscou →', [27, 55.4], 'middle', 0, 7, 'none']]);
map('unites', [-3, 26, 36, 56], [{ rings: rings('allemand', 1871), color: '#D9A441', opacity: 0.55 }, { rings: rings('prusse', 1866), color: '#8A5A00', opacity: 0.6 }, zone(['ITA'], '#1F7A5C', 0.6)],
    [['Berlin', [13.4, 52.52], 'start', 10, 7], ['Versailles', [2.13, 48.8], 'middle', 0, 28], ['Sedan', [4.94, 49.7], 'end', -9, -2, '#B4531A'], ['Francfort', [8.68, 50.11], 'start', 10, 7], ['Munich', [11.58, 48.14], 'start', 10, 7], ['Turin', [7.69, 45.07], 'end', -10, 4], ['Rome', [12.5, 41.9], 'end', -10, 7], ['Marsala', [12.44, 37.8], 'end', -10, 7], ['Vienne', [16.37, 48.21], 'start', 10, 7]]);
// Le monde colonial en 1914, sur les frontières d'aujourd'hui : une carte simplifiée, et elle le dit dans sa légende.
const COLONIES = {
    '#1D4E9E': 'FRA DZA TUN MAR MRT SEN MLI GIN CIV BFA BEN NER TCD CAF COG GAB MDG COM DJI VNM LAO KHM GUF NCL PYF GLP MTQ REU MYT',
    '#D98A1F': 'GBR IRL IND PAK BGD LKA MMR MYS SGP BRN HKG AUS NZL CAN JAM TTO GUY BLZ BHS BRB EGY SDN SSD UGA KEN NGA GHA SLE GMB ZAF ZWE ZMB MWI BWA LSO SWZ CYP MLT FJI SLB BHR KWT ARE SOL',
    '#A35C8F': 'DEU TGO CMR NAM TZA RWA BDI PNG BEL COD PRT AGO MOZ GNB CPV STP TLS ITA LBY ERI SOM ESP ESH GNQ NLD IDN SUR DNK GRL ISL'
};
function worldBase(fillOf, extra) {
    const k = W / (2 * equalEarth([180, 0])[0]), top = equalEarth([0, 83])[1], bottom = equalEarth([0, -56])[1], h = Math.round((top - bottom) * k);
    const P = (q) => { const [x, y] = equalEarth(q); return [Math.round((W / 2 + x * k) * 2) / 2, Math.round((top - y) * k * 2) / 2]; };
    let s = `<rect width="${W}" height="${h}" fill="#EEF3F6"/><g stroke="#fff" stroke-width="0.7" stroke-linejoin="round">`;
    for (const f of geo.features) {
        if (f.properties.id === 'ATA') continue;
        let d = '';
        for (const poly of polys(f.geometry)) {
            const out = []; let last = '';
            for (const q of poly[0]) { const p = P(q).join(' '); if (p !== last) out.push(p); last = p; }
            if (out.length > 2) d += 'M' + out.join('L') + 'Z';
        }
        if (d) s += `<path d="${d}" fill="${fillOf(f.properties.id)}"/>`;
    }
    return doc(W, h, s + '</g>' + (extra ? extra(P) : ''));
}
save('colonies-1914', worldBase((id) => Object.keys(COLONIES).find((c) => COLONIES[c].split(' ').includes(id)) || NODATA,
    (P) => [['Fachoda', [32.1, 9.9], 'start', 9, 2], ['Suez', [32.5, 30], 'start', 9, 2]].map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="5.5" fill="${INK}" stroke="#fff" stroke-width="2.5"/>` + label(x + dx, y + dy, n, a); }).join('')));
// Les régimes politiques de 1815 à 1914 : une frise verticale, à l'échelle (5 unités par an), avec ceux qui votent.
(function () {
    const Y = (y) => 14 + (y - 1815) * 5.4, regimes = [[1815, 1830, 'Restauration', '#5B7DB8', 'Vote censitaire'], [1830, 1848, 'Monarchie de Juillet', '#8CA6D1', 'Vote censitaire'], [1848, 1852, 'Deuxième République', '#2F8570', 'Tous les hommes'], [1852, 1870, 'Second Empire', '#D9A441', 'Tous les hommes, sous contrôle'], [1870, 1914, 'Troisième République', '#2F8570', 'Tous les hommes, librement']];
    let s = `<rect width="${W}" height="566" fill="#F6F4EE"/>`;
    for (const [a, b, n, c, who] of regimes) {
        const y = Y(a), h = Y(b) - y, small = h < 40, mid = y + h / 2;
        s += `<rect x="86" y="${y}" width="70" height="${h - 3}" fill="${c}"/>` + (small ? label(172, mid + 6, n + ' : tous les hommes', 'start', 21, 600) : label(172, mid - 4, n, 'start', 25, 700) + label(172, mid + 24, who, 'start', 21, 500));
        s += label(76, y + (a === 1852 ? 14 : 7), a, 'end', 21, 700);
    }
    save('regimes', doc(W, 566, s + label(76, Y(1914) + 4, 1914, 'end', 21, 700)));
}());

// --- Géographie ---
world('urbain', 'urbain', [30, 50, 65, 80], 'orange');
world('migrants', 'migrants', [2, 5, 10, 25], 'bleu');
save('villes-mondiales', worldBase(() => '#DDE3E8', (P) => {
    const pts = [['New York', [-74, 40.7], 'start', 10, 4, 1], ['Londres', [-0.12, 51.5], 'end', -9, 0, 1], ['Paris', [2.35, 48.86], 'start', 9, 14, 1], ['Dubaï', [55.3, 25.2], 'end', -9, 6, 1], ['Singapour', [103.8, 1.35], 'start', 10, 8, 1], ['Hong Kong', [114.2, 22.3], 'start', 10, 14, 1], ['Shanghai', [121.5, 31.2], 'start', 10, 8, 1], ['Pékin', [116.4, 39.9], 'end', -8, -8, 1], ['Tokyo', [139.7, 35.7], 'start', 8, -4, 1],
        ['Detroit', [-83, 42.3], 'end', -9, -4, 0], ['Lagos', [3.4, 6.5], 'end', -9, 14, 0], ['Kinshasa', [15.3, -4.3], 'start', 9, 14, 0], ['Dhaka', [90.4, 23.8], 'middle', -4, 28, 0]];
    return pts.map(([, q, , , , m]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="${m ? 8 : 6.5}" fill="${m ? '#B4531A' : '#2F5FA8'}" stroke="#fff" stroke-width="2.5"/>`; }).join('') + pts.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a, 21); }).join('');
}));
// Une grande ville des Suds : un modèle, pas un plan.
(function () {
    let s = '<rect width="640" height="560" fill="#EAF0DC"/><path d="M0 0H190Q150 140 196 270T150 560H0Z" fill="#DBE8EF"/>';
    s += '<ellipse cx="372" cy="280" rx="258" ry="262" fill="#F0D9B8"/><ellipse cx="318" cy="286" rx="152" ry="172" fill="#E3B27C"/><ellipse cx="262" cy="300" rx="76" ry="88" fill="#B9611E"/><path d="M0 0H190Q150 140 196 270T150 560H0Z" fill="#DBE8EF"/>';
    s += '<path d="M262 300L600 96M262 300L560 500" stroke="#8B95A1" stroke-width="7"/><path d="M262 300L600 96M262 300L560 500" stroke="#fff" stroke-width="2" stroke-dasharray="12 9"/>';
    s += [[238, 268, 60], [256, 250, 84], [276, 262, 66]].map(([x, y, h]) => `<rect x="${x}" y="${y - h / 2}" width="15" height="${h}" fill="#263746"/>`).join('');
    const slum = (x, y) => Array.from({ length: 12 }, (_, i) => `<rect x="${x + (i % 4) * 15}" y="${y + Math.floor(i / 4) * 13}" width="12" height="10" fill="${['#7D4FA3', '#A67FC4', '#512A73'][i % 3]}"/>`).join('');
    s += slum(310, 134) + slum(470, 356) + slum(330, 452);
    s += '<rect x="536" y="76" width="64" height="44" rx="6" fill="#2F70AB"/><path d="M545 100h46M568 84v32" stroke="#fff" stroke-width="5"/><rect x="150" y="372" width="52" height="30" fill="#2F70AB"/>';
    s += '<g fill="#2F8570">' + [[500, 214], [526, 206], [552, 218], [512, 238], [542, 242]].map(([x, y]) => `<rect x="${x}" y="${y}" width="18" height="15"/>`).join('') + '</g>';
    s += label(276, 346, 'Centre des affaires', 'middle', 23, 700) + label(340, 197, 'Bidonvilles', 'middle') + label(500, 418, 'Bidonvilles', 'middle') + label(530, 284, 'Quartiers fermés', 'middle') + label(568, 62, 'Aéroport', 'middle') + label(120, 430, 'Port', 'middle') + label(340, 60, 'Périphérie', 'middle', 23, 700) + label(78, 250, 'Mer', 'middle', 23, 500);
    save('modele-ville', doc(640, 560, s));
}());
(function () {
    const v = view([-128, 155, -45, 62]);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}" stroke="#CBBE9F" stroke-width="0.6"/>`;
    const R1 = '#2F70AB';
    s += trace(v, [[155, 39], [142, 33], [122, 29.5], [116, 20], [108, 8], [104, 1.2], [100, 3.5], [95, 6], [80, 5.3], [60, 11], [51, 12.5], [43.3, 12.5], [38, 20], [32.6, 30], [32.3, 31.6], [20, 34.5], [11, 37.6], [-5.6, 35.9], [-10, 38], [-9.5, 44], [-4, 49], [4, 52]], R1, '', 6);
    s += trace(v, [[-128, 41], [-122, 35], [-118.3, 33.6]], R1, '', 6) + trace(v, [[-5, 49], [-30, 46], [-55, 42], [-74, 40.3]], R1, '', 5) + trace(v, [[-118.3, 33.6], [-105, 17], [-86, 7], [-79.6, 8.9], [-79.8, 9.6], [-74, 19], [-74, 40.3]], R1, '', 4) + trace(v, [[56.4, 26.4], [60, 24], [64, 16], [72, 7], [80, 5.3]], R1, '', 4);
    s += trace(v, [[51, 12.5], [53, 0], [42, -25], [30, -35], [18, -36], [5, -22], [-18, 8], [-18, 28], [-11, 43]], '#6A8CAF', '4 9', 4);
    for (const [q, c] of [[[103.5, 1.3], 0], [[56.4, 26.4], 0], [[43.3, 12.6], 0], [[32.5, 30.5], 0], [[-5.6, 35.95], 0], [[-79.7, 9.1], 0], [[121.6, 31], 1], [[4.2, 51.95], 1], [[-118.3, 33.7], 1]]) { const [x, y] = v.P(q).map(Math.round); s += `<circle cx="${x}" cy="${y}" r="7" fill="${c ? INK : '#B4531A'}" stroke="#fff" stroke-width="2.5"/>`; }
    for (const [n, q, a, dx, dy] of [['Malacca', [103.5, 1.3], 'middle', 6, 28], ['Ormuz', [56.4, 26.4], 'start', 9, 0], ['Bab el-Mandeb', [43.3, 12.6], 'middle', 2, 29], ['Suez', [32.5, 30.5], 'end', -7, 22], ['Gibraltar', [-5.6, 35.95], 'end', -9, 14], ['Panama', [-79.7, 9.1], 'end', -9, 14], ['Shanghai', [121.6, 31], 'middle', 0, -13], ['Rotterdam', [4.2, 51.95], 'start', 9, -6], ['Los Angeles', [-118.3, 33.7], 'start', 10, 2]]) { const [x, y] = v.P(q); s += label(x + dx, y + dy, n, a); }
    save('routes-maritimes', doc(W, v.h, s));
}());
(function () {
    const us = read('assets/geo/admin1-us.json').geo.features.filter((f) => !['AK', 'HI'].includes(f.properties.id));
    const v = view([-125.5, -66, 23.5, 50]);
    const REG = { '#2F70AB': 'ME NH VT MA RI CT NY NJ PA DE MD DC OH MI IN IL WI', '#E3914A': 'CA NV AZ NM TX LA MS AL GA FL SC NC TN VA' };
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="#E9EDF0"/>`;
    for (const it of us) s += `<path d="${polys(it.geometry).map((p) => v.ring(p[0])).join('')}" fill="${Object.keys(REG).find((c) => REG[c].split(' ').includes(it.properties.id)) || '#E8DDB9'}" fill-opacity="0.75" stroke="#fff" stroke-width="1.2"/>`;
    const pl = [['New York', [-74, 40.7], 'end', -10, 0], ['Washington', [-77, 38.9], 'end', -9, 8], ['Chicago', [-87.6, 41.9], 'end', -9, 6], ['Detroit', [-83, 42.3], 'middle', 0, -15], ['Miami', [-80.2, 25.8], 'end', -10, 6], ['Atlanta', [-84.4, 33.7], 'middle', 0, -13], ['Houston', [-95.4, 29.8], 'end', -9, 10], ['Los Angeles', [-118.2, 34], 'start', 9, -8], ['San Francisco', [-122.4, 37.8], 'start', 9, 2], ['Seattle', [-122.3, 47.6], 'start', 10, 4]];
    for (const [, q] of pl) { const [x, y] = v.P(q).map(Math.round); s += `<circle cx="${x}" cy="${y}" r="7" fill="${INK}" stroke="#fff" stroke-width="2.5"/>`; }
    for (const [n, q, a, dx, dy] of pl) { const [x, y] = v.P(q); s += label(x + dx, y + dy, n, a); }
    const m = v.P([-104, 25.6]); save('etats-unis', doc(W, v.h, s + label(m[0], m[1], 'MEXIQUE', 'middle', 21, 700) + label(...v.P([-103, 45.3]), 'Grandes Plaines', 'middle', 21, 500)));
}());
map('afrique-ouest', [-18.5, 17, 2.5, 25.5], [zone(['MLI', 'BFA', 'NER'], '#E3B27C', 0.85), zone(['SEN', 'GMB', 'GNB', 'GIN', 'SLE', 'LBR', 'CIV', 'GHA', 'TGO', 'BEN', 'NGA', 'MRT', 'CPV'], '#7CC0A6', 0.85)],
    [['Dakar', [-17.4, 14.7], 'start', 10, 6], ['Abidjan', [-4, 5.35], 'end', -10, 14], ['Accra', [-0.2, 5.6], 'middle', 2, 29], ['Lagos', [3.4, 6.5], 'start', 6, 26], ['Abuja', [7.5, 9.06], 'start', 10, 6], ['Ouagadougou', [-1.5, 12.37], 'middle', 0, 28], ['Bamako', [-8, 12.64], 'middle', 0, -13], ['Niamey', [2.1, 13.5], 'start', 9, -6]],
    (v) => {
        const borders = ['MLI', 'BFA', 'NER', 'SEN', 'GMB', 'GNB', 'GIN', 'SLE', 'LBR', 'CIV', 'GHA', 'TGO', 'BEN', 'NGA', 'MRT'].map((id) => `<path d="${country(id).map(v.ring).join('')}" fill="none" stroke="#fff" stroke-width="1.6"/>`).join('');
        const w = (q, t) => label(...v.P(q), t, 'middle', 21, 500);
        return borders + trace(v, [[-4, 5.35], [-2, 5.1], [-0.2, 5.6], [1.2, 6.1], [2.4, 6.4], [3.4, 6.5]], '#B4531A', '', 6) + w([-2, 18.5], 'MALI') + w([9.5, 17.5], 'NIGER') + w([8.2, 11.4], 'NIGERIA') + w([-11, 20.3], 'MAURITANIE') + w([-5.7, 8.2], 'CÔTE D’IVOIRE');
    });

// --- EMC ---
// Les deux ordres de juridiction, du premier jugement à la cour suprême.
(function () {
    const box = (x, y, w, h, c, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="3"/>` + lines.map((l, i) => label(x + w / 2, y + h / 2 + 8 + (i - (lines.length - 1) / 2) * 27, l, 'middle', i ? 21 : 23, i ? 500 : 700)).join('');
    const up = (x, y1, y2) => `<path d="M${x} ${y1}V${y2 + 12}" stroke="#59626B" stroke-width="5"/><path d="M${x - 11} ${y2 + 15}h22l-11 -15z" fill="#59626B"/>`;
    const A = '#2F70AB', B = '#6B2A63';
    let s = '<rect width="640" height="610" fill="#F6F4EE"/>' + label(165, 36, 'Justice judiciaire', 'middle', 25, 700) + label(480, 36, 'Justice administrative', 'middle', 25, 700);
    s += box(16, 60, 300, 78, A, ['Cour de cassation', 'vérifie le droit']) + box(330, 60, 294, 78, B, ['Conseil d’État', 'vérifie le droit']);
    s += up(165, 208, 142) + up(477, 208, 142) + box(16, 208, 300, 78, A, ['Cour d’appel', 'rejuge l’affaire']) + box(330, 208, 294, 78, B, ['Cour administrative', 'd’appel']);
    s += up(165, 356, 290) + up(477, 356, 290) + box(16, 356, 300, 238, A, ['Premier jugement', 'Tribunal judiciaire', 'Juge des enfants', 'Tribunal correctionnel', 'Cour criminelle', 'Cour d’assises']) + box(330, 356, 294, 78, B, ['Premier jugement', 'Tribunal administratif']);
    s += label(477, 480, 'Un litige avec l’État,', 'middle', 21, 500) + label(477, 508, 'une mairie, un préfet…', 'middle', 21, 500);
    save('justice', doc(640, 610, s));
}());

// =========================================================================
// 3e
// =========================================================================
classe = '3e';
const dots = (v, list) => list.map(([, q, , , , color]) => { const [x, y] = v.P(q).map(Math.round); return `<circle cx="${x}" cy="${y}" r="7" fill="${color || INK}" stroke="#fff" stroke-width="2.5"/>`; }).join('')
    + list.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + (dx ?? 11), y + (dy ?? 7), n, a || 'start'); }).join('');
const borders = (v, ids, color = '#fff', width = 1.4) => ids.map((id) => `<path d="${country(id).map(v.ring).join('')}" fill="none" stroke="${color}" stroke-width="${width}"/>`).join('');

// --- Histoire ---
map('alliances-1914', [-11, 46, 35, 61], [zone(['FRA', 'GBR'], '#1D4E9E', 0.6), { rings: rings('russe', 1895), color: '#1D4E9E', opacity: 0.6 }, { rings: rings('allemand', 1914, (z) => z.name === 'Reich allemand'), color: '#D98A1F', opacity: 0.9 }, { rings: rings('austro-hongrois', 1914), color: '#D98A1F', opacity: 0.65 }, { rings: rings('ottoman', 1914), color: '#D98A1F', opacity: 0.45 }],
    [['Paris', [2.35, 48.86], 'end', -10, 12], ['Londres', [-0.12, 51.5], 'end', -9, 2], ['Berlin', [13.4, 52.52], 'middle', 0, -13], ['Vienne', [16.37, 48.21], 'middle', 0, 28], ['Saint-Pétersbourg', [30.3, 59.93], 'middle', 10, 27], ['Verdun', [5.38, 49.16], 'start', 9, 8, '#B0463B'], ['Sarajevo', [18.41, 43.86], 'middle', 0, 28, '#B0463B'], ['Constantinople', [28.98, 41.01], 'middle', 8, -13]]);
// L'Europe sous domination nazie à la fin de 1942 : pays d'aujourd'hui, et la partie de la Russie à l'ouest du front.
map('europe-1942', [-10, 47, 35.5, 61.5], [
    { rings: [[[27.5, 59.4], [30.2, 59.6], [31.5, 58.5], [32.5, 56.5], [34.5, 54.5], [37, 52.5], [39.3, 51.5], [40.5, 49.8], [44, 48.8], [44.6, 47.5], [44.5, 43.5], [38, 44.4], [33, 44], [28, 45], [20, 48], [20, 56]]], color: '#C08A86', opacity: 1 },
    zone(['POL', 'EST', 'LVA', 'LTU', 'FRA', 'BEL', 'NLD', 'LUX', 'DEU', 'AUT', 'CZE', 'DNK', 'NOR', 'GRC', 'ALB', 'MKD', 'SRB', 'KOS', 'MNE', 'BIH', 'HRV', 'SVN', 'ITA', 'HUN', 'ROU', 'BGR', 'SVK', 'FIN'], '#C08A86', 1)],
    [['Paris', [2.35, 48.86], 'end', -10, 7], ['Londres', [-0.12, 51.5], 'end', -9, 2], ['Berlin', [13.4, 52.52], 'middle', 0, -13], ['Stalingrad', [44.5, 48.7], 'end', 6, -13], ['Moscou', [37.6, 55.75], 'middle', 0, -13], ['Auschwitz', [19.2, 50.03], 'middle', 0, 28, INK], ['Treblinka', [22.05, 52.63], 'start', 9, -4, INK], ['Leningrad', [30.3, 59.93], 'middle', 0, 28], ['Rome', [12.5, 41.9], 'end', -10, 7]],
    (v) => [[23.8, 51.45], [23.46, 50.37], [18.72, 52.15], [22.6, 51.22]].map((q) => { const [x, y] = v.P(q).map(Math.round); return `<circle cx="${x}" cy="${y}" r="5.5" fill="${INK}" stroke="#fff" stroke-width="2"/>`; }).join(''));
// La France coupée en deux, de juin 1940 à novembre 1942 (ligne de démarcation simplifiée).
const FR_BOX = [-5.6, 9.9, 41.2, 51.4];
const deps = read('assets/geo/france-departements.json').features;
(function () {
    const v = view(FR_BOX), fr = deps.filter((f) => f.properties.id.length < 3 || /^2[AB]$/.test(f.properties.id));
    const path = (f) => polys(f.geometry).map((p) => v.ring(p[0])).join('');
    const line = [[6.1, 46.25], [5.8, 46.6], [5.5, 47.05], [4.85, 46.78], [4.1, 46.45], [3.33, 46.6], [2.7, 46.85], [2.07, 47.2], [1.3, 47.3], [0.95, 47.2], [0.75, 46.6], [0.55, 46.1], [0.35, 45.65], [0.1, 45.1], [0, 44.8], [-0.25, 44.5], [-0.45, 43.9], [-0.75, 43.5], [-1.15, 43.2], [-1.3, 43.05]];
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/><clipPath id="f"><path d="${fr.map(path).join('')}"/></clipPath>`;
    s += `<g clip-path="url(#f)"><rect width="${W}" height="${v.h}" fill="#C9B3D9"/><path d="${v.ring([...line, [-3, 43], [-8, 44], [-8, 53], [10, 53], [10, 46.25]])}" fill="#A86F6F"/></g>`;
    s += fr.filter((f) => ['67', '68', '57'].includes(f.properties.id)).map((f) => `<path d="${path(f)}" fill="#5B3A3A"/>`).join('') + trace(v, line, '#fff', '', 6) + trace(v, line, INK, '10 7', 3);
    s += dots(v, [['Paris', [2.35, 48.86], 'end', -10, 9], ['Vichy', [3.43, 46.13], 'start', 11, 9, '#B4531A'], ['Lyon', [4.84, 45.76], 'start', 11, 9], ['Drancy', [2.45, 48.93], 'start', 9, -10], ['Bordeaux', [-0.58, 44.84], 'end', -10, 7], ['Strasbourg', [7.75, 48.58], 'end', 0, -12], ['Montoire', [0.87, 47.75], 'middle', 0, -13], ['Marseille', [5.37, 43.3], 'middle', 0, -13]]);
    save('france-1940', doc(W, v.h, s));
}());
// Les années d'indépendance en Afrique et en Asie depuis 1945.
const INDEP = {
    '#0B5344': 'IND PAK LKA MMR IDN PHL LAO KHM VNM LBY JOR SYR LBN ISR KOR PRK',
    '#2F8570': 'TUN MAR SDN SDS GHA MYS GIN CMR SEN TGO MDG COD SOM BEN NER BFA CIV TCD CAF COG GAB MLI NGA MRT CYP',
    '#8CC9B5': 'SLE KWT TZA BDI RWA DZA UGA KEN MWI ZMB GMB MDV SGP BWA LSO GUY JAM TTO MUS SWZ GNQ YEM',
    '#D98A1F': 'GNB AGO MOZ CPV COM STP PNG SUR SYC DJI ZWE BRN VUT NAM ERI TLS BGD QAT BHR ARE'
};
map('independances', [-19, 131, -36, 46], [], [], (v) => {
    let s = '';
    for (const f of geo.features) { const c = Object.keys(INDEP).find((k) => INDEP[k].split(' ').includes(f.properties.id)); const d = country(f.properties.id).map((r) => { const xs = r.map((q) => q[0]); return Math.max(...xs) < -19 || Math.min(...xs) > 131 ? '' : v.ring(r); }).join(''); if (d) s += `<path d="${d}" fill="${c || NODATA}" stroke="#fff" stroke-width="0.8"/>`; }
    return s + [['INDE', [79, 21]], ['ALGÉRIE', [2.6, 27]], ['INDONÉSIE', [115, -9.5]], ['ANGOLA', [17.5, -13]], ['SÉNÉGAL', [-1.5, 12.2]], ['VIETNAM', [113, 14.5]]].map(([n, q]) => label(...v.P(q), n, 'middle', 21, 700)).join('');
}, 2.5);
// Les blocs en 1955. L'Allemagne de l'Est : les Länder d'aujourd'hui, à peu près ses frontières.
(function () {
    const v = view([-11, 41, 35, 61.5]), land = read('assets/geo/admin1-de.json').geo.features.filter((f) => ['BB', 'BE', 'MV', 'SN', 'ST', 'TH'].includes(f.properties.id));
    const W1 = '#2F70AB', E1 = '#B0463B', fill = (ids, c) => ids.map((id) => `<path d="${country(id).map(v.ring).join('')}" fill="${c}" fill-opacity="0.75"/>`).join('');
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/>` + fill(['GBR', 'FRA', 'BEL', 'NLD', 'LUX', 'DNK', 'NOR', 'PRT', 'ITA', 'GRC', 'TUR', 'ISL', 'DEU'], W1) + fill(['RUS', 'UKR', 'BLR', 'MDA', 'EST', 'LVA', 'LTU', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BGR', 'ALB', 'GEO'], E1);
    s += land.map((f) => `<path d="${polys(f.geometry).map((p) => v.ring(p[0])).join('')}" fill="#C4766D" stroke="#C4766D"/>`).join('');
    s += trace(v, [[10.9, 54.1], [10.8, 53.4], [11.5, 53], [10.7, 52.5], [10.6, 51.5], [10, 50.8], [10.5, 50.3], [12, 50.3], [12.6, 49.5], [13.8, 48.75], [16, 48.75], [17, 48], [16.2, 47], [16.5, 46.5], [18.8, 45.9], [20.3, 46.1], [21.4, 44.9], [22.6, 44.3], [22.9, 42.5], [23, 41.35], [26.3, 41.75], [28, 42]], INK, '', 5);
    s += dots(v, [['Berlin', [13.4, 52.52], 'start', 10, -3], ['Moscou', [37.6, 55.75], 'middle', -8, -13], ['Washington ←', [-8, 45.5], 'middle', 34, 0, SEA], ['Prague', [14.42, 50.09], 'start', 10, 7], ['Budapest', [19.04, 47.5], 'start', 10, 7], ['Varsovie', [21, 52.2], 'start', 10, 7], ['Bonn', [7.1, 50.7], 'end', -8, 6], ['Paris', [2.35, 48.86], 'end', -10, 7]].filter(([n]) => n !== 'Washington ←'));
    save('blocs-1955', doc(W, v.h, s));
}());
// L'Union européenne, élargissement après élargissement.
const UE = { 1957: 'FRA DEU ITA BEL NLD LUX', 1973: 'IRL DNK', 1986: 'GRC ESP PRT', 1995: 'AUT SWE FIN', 2013: 'EST LVA LTU POL CZE SVK HUN SVN MLT CYP ROU BGR HRV' };
const UE_COLORS = { 1957: '#113F70', 1973: '#2F70AB', 1986: '#66A0D0', 1995: '#A9CBE8', 2013: '#E0B04A' };
const UE_IDS = Object.values(UE).join(' ').split(' ');
(function () {
    const v = view([-11, 35, 34.5, 66]);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/><pattern id="h" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="11" height="11" fill="${LAND}"/><rect width="5" height="11" fill="#2F70AB"/></pattern>`;
    for (const y of Object.keys(UE)) for (const id of UE[y].split(' ')) s += `<path d="${country(id).map(v.ring).join('')}" fill="${UE_COLORS[y]}" stroke="#fff" stroke-width="1.2"/>`;
    s += `<path d="${country('GBR').map(v.ring).join('')}" fill="url(#h)" stroke="#fff" stroke-width="1.2"/>`;
    save('elargissements', doc(W, v.h, s + dots(v, [['Bruxelles', [4.35, 50.85], 'end', -4, -12, '#B4531A'], ['Strasbourg', [7.75, 48.58], 'start', 9, 14, '#B4531A'], ['Rome', [12.5, 41.9], 'end', -10, 7, '#B4531A'], ['Maastricht', [5.69, 50.85], 'start', 9, 14, '#B4531A']])));
}());
save('conflits-1989', worldBase(() => '#DDE3E8', (P) => {
    const pts = [['New York', [-74, 40.7], 'end', -9, 6, 1], ['Sarajevo', [18.4, 43.86], 'end', -9, 14, 0], ['Kiev', [30.5, 50.45], 'middle', 0, -13, 0], ['Bagdad', [44.4, 33.3], 'start', 6, 24, 0], ['Kaboul', [69.2, 34.5], 'middle', 14, -13, 0], ['Kigali', [30.06, -1.95], 'start', 9, 12, 0], ['Soudan', [30, 14], 'start', 9, 8, 0], ['Mali', [-3, 17], 'end', -9, 6, 0], ['Gaza', [34.4, 31.5], 'end', -9, 14, 0]];
    return pts.map(([, q, , , , m]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="7" fill="${m ? '#2F5FA8' : '#B0463B'}" stroke="#fff" stroke-width="2.5"/>`; }).join('') + pts.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a); }).join('');
}));
// Les présidents de la Ve République : une frise verticale à l'échelle, avec les trois cohabitations.
(function () {
    const Y = (y) => 14 + (y - 1959) * 11, H1 = Y(2027.4) + 14, D = '#2F70AB', G = '#C4766D', C = '#8B95A1';
    const list = [[1959, 1969.3, 'Charles de Gaulle', D], [1969.45, 1974.25, 'Georges Pompidou', D], [1974.4, 1981.4, 'Valéry Giscard d’Estaing', '#8CA6D1'], [1981.4, 1995.4, 'François Mitterrand', G], [1995.4, 2007.4, 'Jacques Chirac', D], [2007.4, 2012.4, 'Nicolas Sarkozy', D], [2012.4, 2017.4, 'François Hollande', G], [2017.4, 2027.4, 'Emmanuel Macron', '#8CA6D1']];
    let s = `<rect width="${W}" height="${Math.round(H1)}" fill="#F6F4EE"/>`;
    for (const [a, b, n, c] of list) s += `<rect x="86" y="${Math.round(Y(a))}" width="70" height="${Math.round(Y(b) - Y(a) - 3)}" fill="${c}"/>` + label(204, (Y(a) + Y(b)) / 2 + 7, n, 'start', 24, 700) + label(76, Y(a) + 14, Math.floor(a), 'end', 21, 700);
    for (const [a, b, n] of [[1986.2, 1988.4, 'Cohabitation 1986-1988'], [1993.2, 1995.4, 'Cohabitation 1993-1995'], [1997.4, 2002.4, 'Cohabitation 1997-2002']]) s += `<rect x="162" y="${Math.round(Y(a))}" width="16" height="${Math.round(Y(b) - Y(a))}" fill="${INK}"/>` + label(626, (Y(a) + Y(b)) / 2 + (a < 1990 ? 0 : a < 1995 ? 5 : 20), n.replace('Cohabitation ', ''), 'end', 21, 500);
    save('presidents', doc(W, Math.round(H1), s));
}());

// --- Géographie ---
// Une carte de France : un fond, des départements colorés si besoin, puis ce que `extra` ajoute.
function france(name, fillOf, extra) {
    const v = view(FR_BOX);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="#E9EDF0"/>`;
    for (const f of deps) if (f.properties.id.length < 3) s += `<path d="${polys(f.geometry).map((p) => v.ring(p[0])).join('')}" fill="${fillOf(f)}" stroke="${fillOf(f) === LAND ? LAND : '#fff'}" stroke-width="0.8"/>`;
    save(name, doc(W, v.h, s + extra(v)));
}
const plain = () => LAND;
const FR_CITIES = { Paris: [2.35, 48.86], Lyon: [4.84, 45.76], Marseille: [5.37, 43.3], Lille: [3.06, 50.63], Toulouse: [1.44, 43.6], Bordeaux: [-0.58, 44.84], Nantes: [-1.55, 47.22], Strasbourg: [7.75, 48.58], Montpellier: [3.88, 43.61], Rennes: [-1.68, 48.11], Grenoble: [5.72, 45.19], Nice: [7.27, 43.7] };
france('aires-attraction', plain, (v) => {
    const r = { Paris: 40, Lyon: 21, Marseille: 21, Lille: 21, Toulouse: 21, Bordeaux: 21, Nantes: 21 };
    const lab = { Lille: ['start', 24, 4], Paris: ['middle', 0, -48], Rennes: ['middle', 0, -20], Nantes: ['end', -25, 8], Strasbourg: ['end', -16, 6], Grenoble: ['start', 16, 12], Nice: ['middle', -2, -16], Montpellier: ['middle', -4, -20], Marseille: ['middle', 6, 44], Lyon: ['start', 25, 0], Toulouse: ['end', -25, 8], Bordeaux: ['start', 25, 6] };
    return Object.entries(FR_CITIES).map(([n, q]) => { const [x, y] = v.P(q).map(Math.round); return `<circle cx="${x}" cy="${y}" r="${r[n] || 13}" fill="${n === 'Paris' ? '#7A3A0B' : r[n] ? '#B9611E' : '#E3914A'}" fill-opacity="0.85" stroke="#fff" stroke-width="2"/>`; }).join('') + Object.entries(FR_CITIES).map(([n, q]) => { const [x, y] = v.P(q), [a, dx, dy] = lab[n]; return label(x + dx, y + dy, n, a); }).join('');
});
// Une aire d'attraction : un modèle, pas un plan.
(function () {
    const house = (x, y) => `<rect x="${x}" y="${y}" width="16" height="12" fill="#fff" stroke="#7A5A34" stroke-width="1.5"/><path d="M${x - 3} ${y}l11 -9l11 9z" fill="#A85B32"/>`;
    let s = '<rect width="640" height="520" fill="#DCE7C3"/><ellipse cx="320" cy="262" rx="290" ry="232" fill="#F5DDB4"/><ellipse cx="320" cy="262" rx="158" ry="132" fill="#E9AE6C"/><ellipse cx="320" cy="262" rx="72" ry="62" fill="#B9611E"/>';
    s += '<path d="M0 470L250 300M640 60L385 225M320 520V322" stroke="#8B95A1" stroke-width="8"/><path d="M0 470L250 300M640 60L385 225M320 520V322" stroke="#fff" stroke-width="2" stroke-dasharray="12 9"/>';
    s += [[292, 58], [312, 78], [334, 50]].map(([x, h]) => `<rect x="${x}" y="${258 - h}" width="15" height="${h}" fill="#263746"/>`).join('');
    s += [[86, 210], [120, 180], [70, 290], [520, 300], [552, 270], [500, 380], [214, 432], [250, 446], [410, 440], [150, 372], [440, 78], [250, 60]].map(([x, y]) => house(x, y)).join('') + '<rect x="180" y="204" width="38" height="26" fill="#6B2A63"/><rect x="398" y="296" width="42" height="26" fill="#6B2A63"/>';
    s += label(320, 288, 'Ville-centre', 'middle', 23, 700) + label(320, 164, 'Banlieue', 'middle', 23, 700) + label(320, 32 + 82, 'Couronne périurbaine', 'middle', 23, 700) + label(150, 254, 'Zone d’activité', 'middle', 21, 500) + label(88, 40, 'Hors de l’aire', 'middle', 21, 500);
    save('aire-modele', doc(640, 520, s));
}());
france('espaces-productifs', plain, (v) => {
    const B = '#1F62C4', V = '#0F8040', O = '#E88A1A', M = '#C23B80';
    // Une forme par activité, pour ne pas compter sur la seule couleur.
    const SHAPES = { [B]: '<circle r="7"', [V]: '<rect x="-6.5" y="-6.5" width="13" height="13"', [M]: '<path d="M0 -9L9 0L0 9L-9 0Z"', [O]: '<path d="M0 -9L9 7H-9Z"' };
    const places = [['Dunkerque', [2.38, 51.03], 'start', 10, 8, B], ['Le Havre', [0.11, 49.49], 'end', -9, 4, B], ['La Défense', [2.24, 48.89], 'end', -9, 8, M], ['Roissy', [2.55, 49.01], 'middle', 14, -13, M], ['Champagne', [4.03, 49.0], 'start', 10, 10, V], ['Beauce', [1.6, 48.1], 'start', 10, 10, V], ['Bretagne', [-3, 48.2], 'middle', 0, -13, V], ['Bordelais', [-0.4, 44.9], 'start', 10, 7, V], ['Toulouse', [1.44, 43.6], 'middle', 0, -13, B], ['Fos-Marseille', [4.95, 43.42], 'middle', -10, 30, B], ['Grenoble', [5.72, 45.19], 'end', -9, 8, B], ['Alpes du Nord', [6.6, 45.5], 'middle', 18, -13, O], ['Côte d’Azur', [7.1, 43.6], 'middle', 0, -13, O], ['Lyon', [4.84, 45.76], 'end', -9, 2, M]];
    return places.map(([, q, , , , c]) => { const [x, y] = v.P(q).map(Math.round); return `${SHAPES[c]} transform="translate(${x} ${y})" fill="${c}" stroke="#fff" stroke-width="2"/>`; }).join('') + places.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a); }).join('');
});
// La densité par département : population de l'Insee et surface calculée sur le fond de carte.
const area = (f) => Math.abs(polys(f.geometry).reduce((sum, p) => sum + p[0].reduce((a, [x, y], i, r) => { const [x2, y2] = r[(i + 1) % r.length], k = Math.PI / 180; return a + (x2 - x) * k * (Math.sin(y * k) + Math.sin(y2 * k)) / 2; }, 0) * 6371 * 6371, 0));
const density = (f) => data.population_departements[f.properties.id] / area(f);
france('densites', (f) => RAMPS.violet[[30, 60, 120, 300].filter((l) => density(f) >= l).length], (v) => dots(v, [['Paris', FR_CITIES.Paris, 'start', 12, 5], ['Lozère', [3.5, 44.52], 'middle', 0, -13], ['Creuse', [2.05, 46.08], 'middle', 0, -13], ['Meuse', [5.38, 49], 'middle', 0, -13], ['Lyon', FR_CITIES.Lyon, 'start', 10, 7], ['Landes', [-0.77, 43.95], 'middle', 0, -13]]));
france('amenagement', plain, (v) => {
    const P1 = FR_CITIES, L = '#2F70AB';
    let s = [[P1.Paris, [2.9, 49.9], P1.Lille, [1.85, 50.95]], [P1.Paris, [3.3, 47.8], [4.3, 46.6], P1.Lyon, [4.89, 44.95], [4.8, 43.95], P1.Marseille], [[4.8, 43.95], [4.36, 43.83], P1.Montpellier], [P1.Paris, [0.2, 48], P1.Rennes], [P1.Paris, [0.7, 47.4], [0.34, 46.58], P1.Bordeaux], [P1.Paris, [4.03, 49.2], [6.17, 48.95], P1.Strasbourg], [[5.3, 47.22], [6.02, 47.32], [6.85, 47.6]]].map((l) => trace(v, l, L, '', 5)).join('');
    s += trace(v, [P1.Bordeaux, [0.6, 44.2], P1.Toulouse], '#B4531A', '9 8', 5) + trace(v, [P1.Lyon, [5.9, 45.57], [6.7, 45.2], [7.68, 45.07]], '#B4531A', '9 8', 5);
    return s + dots(v, [['Paris', P1.Paris, 'end', -10, -4], ['Lille', P1.Lille, 'start', 10, 4], ['Lyon', P1.Lyon, 'start', 8, -12], ['Marseille', P1.Marseille, 'start', 10, 18], ['Bordeaux', P1.Bordeaux, 'end', -10, 7], ['Toulouse', P1.Toulouse, 'end', -10, 10], ['Rennes', P1.Rennes, 'middle', 0, -13], ['Strasbourg', P1.Strasbourg, 'end', -8, 26], ['Turin', [7.68, 45.07], 'middle', 14, 28], ['Nantes', P1.Nantes, 'middle', 0, 28], ['Clermont-Ferrand', [3.08, 45.78], 'middle', -36, 30], ['Montpellier', P1.Montpellier, 'middle', -4, 30]]);
});
save('outre-mer', worldBase((id) => (['FRA', 'GUF', 'NCL'].includes(id) ? '#2F70AB' : '#DDE3E8'), (P) => {
    const pts = [['Hexagone', [2.35, 47], 'start', 9, -8, 1], ['Guadeloupe', [-61.5, 16.2], 'end', -9, -2, 0], ['Martinique', [-61, 14.6], 'end', -9, 20, 0], ['Guyane', [-53, 4], 'start', 11, 8, 0], ['La Réunion', [55.5, -21.1], 'end', -9, 16, 0], ['Mayotte', [45.2, -12.8], 'start', 9, 0, 0], ['Polynésie', [-149.5, -17.6], 'middle', 14, 28, 1], ['Nouvelle-Calédonie', [165.5, -21.3], 'end', 30, 30, 1], ['St-Pierre-et-Miquelon', [-56.3, 46.8], 'end', -2, 30, 1], ['Wallis', [-176.2 + 360 - 360, -13.3], 'start', 8, -8, 1]];
    return pts.map(([, q, , , , m]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="6.5" fill="${m ? '#2F5FA8' : '#B4531A'}" stroke="#fff" stroke-width="2.5"/>`; }).join('') + pts.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a); }).join('');
}));
(function () {
    const v = view([-11, 35, 34.5, 66]);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="#E9EDF0"/>`;
    for (const id of UE_IDS) s += `<path d="${country(id).map(v.ring).join('')}" fill="${RAMPS.vert[[75, 90, 105, 130].filter((l) => data.pib_ue[id] >= l).length]}" stroke="#fff" stroke-width="1.2"/>`;
    save('richesse-ue', doc(W, v.h, s + [['France', [2.5, 46.6]], ['Bulgarie', [25.2, 42.6]], ['Pologne', [19.3, 52]], ['Espagne', [-3.7, 40]], ['Irlande', [-8, 53.2]], ['Suède', [15.2, 61.5]]].map(([n, q]) => label(...v.P(q), n, 'middle')).join('')));
}());
// La France et l'Union européenne dans le monde : l'Union, les territoires français, deux bases militaires à l'étranger.
save('france-monde', worldBase((id) => (id === 'FRA' || id === 'GUF' || id === 'NCL' ? '#2F70AB' : UE_IDS.includes(id) ? '#8CC9B5' : '#DDE3E8'), (P) => {
    const pts = [['Antilles', [-61.2, 15.4], 'end', -9, 4, '#2F5FA8'], ['Guyane', [-53, 4], 'start', 11, 8, '#2F5FA8'], ['La Réunion', [55.5, -21.1], 'end', -9, 16, '#2F5FA8'], ['Nouvelle-Calédonie', [165.5, -21.3], 'end', 30, 30, '#2F5FA8'], ['Polynésie', [-149.5, -17.6], 'middle', 14, 28, '#2F5FA8'], ['Djibouti', [43.1, 11.6], 'end', -10, 14, '#B4531A'], ['Émirats', [54.4, 24.4], 'start', 9, 6, '#B4531A'], ['New York (ONU)', [-74, 40.7], 'end', -9, 6, INK], ['Bruxelles', [4.35, 50.85], 'end', -9, -6, INK]];
    return pts.map(([, q, , , , c]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="6.5" fill="${c}" stroke="#fff" stroke-width="2.5"/>`; }).join('') + pts.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a); }).join('');
}));
// Le Rhin supérieur : trois pays, une région où l'on passe la frontière chaque jour.
(function () {
    const v = view([6.55, 9.25, 47.25, 49.2]);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/>`;
    s += [['FRA', '#CFE0F1'], ['DEU', '#F6E3BF'], ['CHE', '#F0D0CB']].map(([id, c]) => `<path d="${country(id).map(v.ring).join('')}" fill="${c}" stroke="#fff" stroke-width="3"/>`).join('');
    const rhin = [[8.2, 47.6], [7.85, 47.57], [7.59, 47.57], [7.54, 47.7], [7.56, 48.05], [7.75, 48.35], [7.8, 48.58], [8.1, 48.82], [8.25, 48.98], [8.38, 49.2]];
    s += trace(v, rhin, '#2F70AB', '', 9);
    s += arrow(v, [7.25, 47.72], [7.5, 47.53], '#6B2A63', 14, 6) + arrow(v, [7.45, 48.42], [7.95, 48.38], '#6B2A63', 16, 6) + arrow(v, [7.95, 48.92], [8.33, 48.93], '#6B2A63', -14, 6);
    save('rhin-superieur', doc(W, v.h, s + dots(v, [['Strasbourg', [7.75, 48.58], 'end', -10, 7], ['Kehl', [7.83, 48.57], 'start', 12, 8], ['Mulhouse', [7.34, 47.75], 'end', -10, 7], ['Bâle', [7.59, 47.55], 'start', 8, 26], ['Karlsruhe', [8.4, 49.01], 'start', 10, 7], ['Fribourg', [7.85, 48], 'start', 10, 7], ['Colmar', [7.36, 48.08], 'end', -10, 7]]) + label(76, 42, 'FRANCE', 'middle', 25, 700) + label(...v.P([8.75, 48.25]), 'ALLEMAGNE', 'middle', 25, 700) + label(...v.P([8.35, 47.36]), 'SUISSE', 'middle', 25, 700)));
}());

// --- EMC ---
// Le chemin d'une loi, de l'idée au Journal officiel.
(function () {
    const box = (x, y, w, h, c, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="3"/>` + lines.map((l, i) => label(x + w / 2, y + h / 2 + 8 + (i - (lines.length - 1) / 2) * 27, l, 'middle', i ? 21 : 23, i ? 500 : 700)).join('');
    const down = (x, y1, y2) => `<path d="M${x} ${y1}V${y2 - 12}" stroke="#59626B" stroke-width="5"/><path d="M${x - 11} ${y2 - 15}h22l-11 15z" fill="#59626B"/>`;
    const A = '#2F70AB', B = '#6B2A63', C = '#2F8570';
    let s = '<rect width="640" height="640" fill="#F6F4EE"/>';
    s += box(16, 14, 294, 92, A, ['Projet de loi', 'écrit par le', 'gouvernement']) + box(330, 14, 294, 92, B, ['Proposition de loi', 'écrite par un député', 'ou un sénateur']) + down(163, 108, 158) + down(477, 108, 158);
    s += box(16, 160, 270, 108, B, ['Assemblée nationale', 'débat, modifie,', 'vote']) + box(354, 160, 270, 108, B, ['Sénat', 'débat, modifie,', 'vote']);
    s += '<path d="M302 200H338M338 230H302" stroke="#59626B" stroke-width="5"/><path d="M334 189v22l15 -11zM306 219v22l-15 -11z" fill="#59626B"/>' + label(320, 302, 'La navette : le texte va et vient', 'middle', 21, 500);
    s += down(320, 314, 354) + box(100, 356, 440, 78, C, ['Conseil constitutionnel', 'vérifie la loi, si on le saisit']) + down(320, 436, 480) + box(100, 482, 440, 62, A, ['Le président promulgue la loi']) + down(320, 546, 584);
    save('chemin-loi', doc(640, 640, s + label(320, 614, 'Journal officiel : elle s’applique à tous', 'middle', 23, 700)));
}());
(function () {
    const box = (x, y, w, h, c, lines) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="3"/>` + lines.map((l, i) => label(x + w / 2, y + h / 2 + 8 + (i - (lines.length - 1) / 2) * 27, l, 'middle', i ? 21 : 23, i ? 500 : 700)).join('');
    const go = (d, x, y, a) => `<path d="${d}" stroke="#59626B" stroke-width="5" fill="none"/><path d="M0 0l-16 -11v22z" fill="#59626B" transform="translate(${x} ${y}) rotate(${a})"/>`;
    const A = '#2F70AB', B = '#6B2A63', C = '#2F8570', D = '#B4531A';
    let s = '<rect width="640" height="590" fill="#F6F4EE"/>' + box(16, 14, 608, 66, D, ['Le peuple : tous les citoyens, dès 18 ans']) + go('M44 82V142', 44, 158, 90) + label(56, 112, 'élit', 'start') + go('M596 82V142', 596, 158, 90) + label(584, 112, 'élit', 'end');
    s += label(196, 144, 'Pouvoir exécutif', 'middle', 23, 700) + label(452, 144, 'Pouvoir législatif', 'middle', 23, 700);
    s += box(16, 160, 284, 78, A, ['Président', 'élu pour 5 ans']) + box(16, 336, 284, 98, A, ['Premier ministre', 'et gouvernement', 'mènent la politique']);
    s += box(382, 160, 242, 104, B, ['Assemblée', '577 députés', 'élus pour 5 ans']) + box(382, 336, 242, 98, B, ['Sénat', '348 sénateurs', 'élus pour 6 ans']);
    s += go('M100 240V318', 100, 334, 90) + label(112, 294, 'nomme', 'start') + go('M302 196H364', 380, 196, 0) + label(341, 182, 'dissout', 'middle') + go('M380 248L312 334', 303, 346, 128) + label(334, 300, 'renverse', 'middle');
    s += box(16, 494, 608, 78, C, ['Conseil constitutionnel', 'vérifie que les lois respectent la Constitution']);
    save('institutions', doc(640, 590, s));
}());
classe = '6e';
// Un fleuve ou un relief de assets/geo/physical.json, sur une carte (v) ou sur le monde ({ P }).
const lignes = (g) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : polys(g).map((p) => p[0]));
const fleuve = (v, nom, width = 4) => physical.filter((i) => i.k === 'river' && i.n === nom).flatMap((i) => lignes(i.g)).map((l) => trace(v, l, '#5C9CC9', '', width)).join('');
const relief = (P, noms, couleur, opacite = 0.8) => physical.filter((i) => noms.includes(i.n)).flatMap((i) => lignes(i.g)).map((l) => `<path d="M${l.map((q) => P(q).join(' ')).join('L')}Z" fill="${couleur}" fill-opacity="${opacite}"/>`).join('');
const bulle = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="#fff" stroke-width="2.5"/>`;

// --- Histoire ---
(function () {
    let s = '<rect width="640" height="430" fill="#fff"/>' + label(20, 34, '3,3 millions d’années d’outils', 'start', 23, 700);
    const X = (an) => 20 + 600 * (3.3e6 - an) / 3.3e6, Y = (an) => 20 + 600 * (40000 - an) / 40000;
    s += `<rect x="20" y="62" width="600" height="46" fill="#E9D9B8"/><rect x="${X(3e5)}" y="62" width="${620 - X(3e5)}" height="46" fill="#B4531A"/>`;
    s += `<path d="M${X(4e5)} 56V120" stroke="${INK}" stroke-width="3"/>` + label(32, 93, 'Premiers outils', 'start') + label(X(4e5) - 8, 138, 'Feu : 400 000 ans', 'end') + label(620, 166, 'Homo sapiens : 300 000 ans', 'end', 21, 700);
    s += `<path d="M612 108L20 214H620Z" fill="#B4531A" fill-opacity="0.13"/>` + label(20, 204, 'Les 40 000 dernières années', 'start', 23, 700);
    s += `<rect x="20" y="222" width="600" height="46" fill="#E9A070"/><rect x="${Y(11500)}" y="222" width="${620 - Y(11500)}" height="46" fill="#2F8570"/><rect x="${Y(5300)}" y="222" width="${620 - Y(5300)}" height="46" fill="#2F5FA8"/>`;
    s += `<path d="M${Y(36000)} 262V292M${Y(20000)} 262V292" stroke="${INK}" stroke-width="3"/>` + label(Y(36000) - 6, 314, 'Chauvet', 'start') + label(Y(36000) - 6, 339, 'il y a 36 000 ans', 'start', 21, 500) + label(Y(20000), 314, 'Lascaux', 'middle') + label(Y(20000) + 14, 339, '20 000 ans', 'middle', 21, 500);
    s += '<rect x="20" y="368" width="20" height="20" fill="#2F8570"/><rect x="20" y="398" width="20" height="20" fill="#2F5FA8"/>' + label(50, 385, 'Agriculture : il y a 11 500 ans') + label(50, 415, 'Écriture : il y a 5 300 ans');
    save('frise-prehistoire', doc(640, 430, s));
}());
save('migrations-sapiens', worldBase(() => '#E9DFC6', (P) => {
    const v = { P }, C = '#B4531A', a = (p, q, b) => arrow(v, p, q, C, b, 4.5);
    const pts = [['300 000 ans', [22, 2], 'middle', 0, 30], ['45 000 ans', [8, 50], 'end', 14, -14], ['60 000 ans', [112, 20], 'start', 2, 6], ['50 000 ans', [135, -25], 'middle', -10, 36], ['20 000 ans', [-105, 45], 'middle', 2, 32], ['14 500 ans', [-65, -30], 'middle', 0, 22]];
    return bulle(...P([22, 2]), 11, C) + a([26, 6], [38, 31], -10) + a([38, 33], [12, 49], 14) + a([42, 31], [78, 22], 12) + a([82, 22], [112, 30], 8) + a([84, 17], [131, -20], 16) + a([80, 28], [100, 56], -10) + a([104, 58], [168, 66], -8) + a([-166, 65], [-112, 50], -10) + a([-104, 36], [-68, -20], 18)
        + pts.map(([n, q, an, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, an); }).join('');
}));
map('croissant-fertile', [-8, 52, 28, 55], [{ rings: [[[34, 30.8], [34.8, 33], [35.7, 35.6], [36.4, 37.3], [39, 38.2], [42, 38], [44.6, 36.6], [47, 33.6], [48.6, 31.4], [47.4, 30.4], [45.6, 31.6], [43.4, 34], [41, 35.6], [38.4, 36.2], [37, 35], [36.4, 33], [35.8, 31]]], color: '#D9A441', opacity: 0.95 }],
    [['Çatalhöyük', [32.83, 37.67], 'middle', -8, 28]], (v) => arrow(v, [36, 37.6], [25, 40], '#2F8570', 20) + arrow(v, [22.6, 40.4], [10.5, 48.6], '#2F8570', 12) + arrow(v, [21, 38.6], [5, 43], '#2F8570', -30)
        + label(...v.P([44, 40.3]), '9500 av. J.-C.', 'middle') + label(632, v.h - 14, 'Croissant fertile', 'end', 23, 700) + label(...v.P([21, 33.4]), '7000 av. J.-C.', 'middle') + label(...v.P([2.5, 46.4]), '5500 av. J.-C.', 'middle') + label(...v.P([13, 50]), '5500 av. J.-C.', 'middle'));
map('orient-ancien', [24, 53, 22, 40], [{ rings: rings('egypte', -2500), color: '#D9A441', opacity: 0.75 }, { rings: rings('mesopotamie', -2500), color: '#B4531A', opacity: 0.6 }],
    [['Memphis', [31.25, 29.85], 'end', -11, 7], ['Thèbes', [32.64, 25.72], 'start', 12, 8], ['Uruk', [45.64, 31.32], 'end', -9, 16], ['Ur', [46.1, 30.96], 'start', 12, 12], ['Babylone', [44.42, 32.54], 'end', -12, 2]],
    (v) => ['Nil', 'Tigre', 'Euphrate'].map((n) => fleuve(v, n)).join('') + label(...v.P([28, 27.2]), 'ÉGYPTE', 'middle', 23, 700) + label(...v.P([41.4, 36.9]), 'MÉSOPOTAMIE', 'middle', 23, 700) + label(...v.P([34.4, 23.4]), 'Nil', 'start', 21, 500) + label(...v.P([44, 35.2]), 'Tigre', 'start', 21, 500) + label(...v.P([39.6, 34.2]), 'Euphrate', 'end', 21, 500) + label(...v.P([29.4, 34]), 'Mer Méditerranée', 'middle', 21, 500));
map('monde-grec', [-1, 41, 30, 48.5], [], [['Massalia', [5.37, 43.3], 'middle', 0, -13, '#2F70AB'], ['Syracuse', [15.29, 37.07], 'end', 10, -12, '#2F70AB'], ['Cyrène', [21.86, 32.8], 'middle', 0, 28, '#2F70AB'], ['Byzance', [28.97, 41], 'start', 10, 0, '#2F70AB'], ['Athènes', [23.73, 37.98], 'start', 10, -1, '#2F70AB'], ['Sparte', [22.42, 37.07], 'start', 7, 24, '#2F70AB'], ['Néapolis', [14.25, 40.85], 'end', -10, 2, '#2F70AB'], ['Milet', [27.28, 37.53], 'start', 10, 14, '#2F70AB'], ['Olbia', [31.9, 46.7], 'start', 11, 5, '#2F70AB'], ['Olympie', [21.63, 37.64], 'end', 2, 28, '#B4531A'], ['Delphes', [22.5, 38.48], 'end', -9, -5, '#B4531A'], ['Carthage', [10.32, 36.85], 'end', -10, 12, '#7D4FA3'], ['Tyr', [35.2, 33.27], 'start', 10, 6, '#7D4FA3']],
    (v) => label(...v.P([26.5, 34.2]), 'Mer Méditerranée', 'middle', 21, 500) + label(...v.P([34.6, 43.2]), 'Mer Noire', 'middle', 21, 500));
// Athènes au Ve siècle avant J.-C. : un plan simplifié, orienté au nord.
(function () {
    let s = '<rect width="640" height="540" fill="#E9E3CC"/><path d="M150 96L300 46L452 78L560 190L574 330L470 440L330 474L196 452L92 356L78 226Z" fill="#F6EFDD" stroke="#7A6A4F" stroke-width="9" stroke-linejoin="round"/>';
    s += '<ellipse cx="396" cy="330" rx="108" ry="56" fill="#D9BE8C"/><ellipse cx="396" cy="320" rx="86" ry="40" fill="#C7A667"/><ellipse cx="190" cy="330" rx="66" ry="42" fill="#D9BE8C"/>';
    s += '<rect x="222" y="184" width="86" height="66" fill="#E8D9AE" stroke="#A48D5C" stroke-width="3"/>';
    s += '<g fill="#fff" stroke="#59626B" stroke-width="2.5"><rect x="372" y="312" width="66" height="20"/><path d="M366 312l39 -18l39 18z"/></g><path d="M384 314v16M396 314v16M408 314v16M420 314v16" stroke="#59626B" stroke-width="3"/>';
    s += '<path d="M150 350a44 30 0 0 0 80 0z" fill="#B59A6A"/>';
    s += '<path d="M172 100Q210 150 236 190L300 262Q318 300 334 312" fill="none" stroke="#B4531A" stroke-width="8" stroke-dasharray="15 9"/><path d="M356 322L328 324L340 298Z" fill="#B4531A"/>' + bulle(168, 94, 9, INK);
    s += label(28, 60, 'Porte du Dipylon') + label(318, 214, 'Agora', 'start', 23, 700) + label(405, 394, 'Acropole', 'middle', 23, 700) + label(405, 266, 'Parthénon', 'middle') + label(190, 320, 'Pnyx', 'middle', 23, 700) + label(216, 398, '(l’assemblée)', 'middle', 21, 500) + label(410, 134, 'Remparts', 'middle', 21, 500);
    s += '<path d="M22 510H72" stroke="#B4531A" stroke-width="8" stroke-dasharray="15 9"/>' + label(84, 517, 'Procession des Panathénées') + '<path d="M600 74V34M600 26l-9 16h18z" stroke="#1F2933" stroke-width="3" fill="#1F2933"/>' + label(600, 98, 'N', 'middle');
    save('panathenees', doc(640, 540, s));
}());
map('alexandre', [17, 80, 20, 47], [{ rings: rings('alexandre', -323), color: '#7D4FA3', opacity: 0.5 }], [['Pella', [22.5, 40.76], 'end', 14, -14], ['Athènes', [23.73, 37.98], 'middle', -8, 30], ['Alexandrie', [29.92, 31.2], 'end', -10, 12, '#B4531A'], ['Babylone', [44.42, 32.54], 'middle', 0, -14], ['Persépolis', [52.89, 29.93], 'middle', 0, 28], ['', [62.2, 34.35], 'start', 0, 0, '#B4531A'], ['', [65.7, 31.6], 'start', 0, 0, '#B4531A'], ['', [69.6, 40.3], 'start', 0, 0, '#B4531A']],
    (v) => label(...v.P([61.4, 35.8]), 'Alexandrie', 'middle') + label(...v.P([66.8, 31]), 'Alexandrie') + label(...v.P([67, 42.2]), 'Alexandrie', 'middle') + label(...v.P([74.6, 25]), 'INDE', 'middle', 23, 700) + label(...v.P([55, 32.9]), 'PERSE', 'middle', 23, 700) + label(...v.P([28.6, 25.6]), 'ÉGYPTE', 'middle', 23, 700));
map('enee', [6, 32, 32.5, 45], [], [['Troie', [26.24, 39.96], 'start', 11, 2, '#B4531A'], ['Délos', [25.27, 37.4], 'start', 10, 10], ['Crète', [24.9, 35.2], 'middle', 0, 28], ['Buthrote', [20.03, 39.75], 'middle', 14, -14], ['Carthage', [10.32, 36.85], 'end', -11, 10], ['Rome', [12.5, 41.9], 'end', -12, 0, '#B4531A']],
    (v) => trace(v, [[26, 39.8], [25.3, 38.8], [25.27, 37.4], [25, 36.2], [24.2, 35.8], [22.6, 36.1], [20.6, 37.6], [19.9, 39.5], [18.8, 39.6], [17.2, 38.4], [16, 36.9], [14.4, 36.3], [12.2, 37.4], [11.4, 37.3], [10.5, 37]], '#B4531A', '11 8', 5) + trace(v, [[10.7, 37.3], [11.6, 38.3], [13, 39.6], [13.4, 40.7], [12.4, 41.5]], '#B4531A', '11 8', 5) + label(...v.P([14.3, 37.75]), 'Sicile', 'middle', 21, 500) + label(...v.P([22.4, 39.2]), 'Grèce', 'middle', 21, 500));
map('exil', [28, 51, 27, 39], [{ rings: rings('mesopotamie', -580), color: '#C9A9D6', opacity: 0.9 }, { rings: [[[34.9, 32], [34.95, 32.85], [35.55, 33.25], [35.65, 32]]], color: '#2F5FA8', opacity: 1 }, { rings: [[[34.65, 31.1], [34.8, 31.95], [35.55, 31.95], [35.45, 31.1]]], color: '#113F70', opacity: 1 }],
    [['Jérusalem', [35.22, 31.78], 'end', -14, 8, '#B4531A'], ['Babylone', [44.42, 32.54], 'middle', 14, 32]],
    (v) => ['Nil', 'Tigre', 'Euphrate'].map((n) => fleuve(v, n)).join('') + arrow(v, [35.7, 32.1], [43.9, 32.9], '#B4531A', -58) + arrow(v, [43.8, 32.2], [36, 31.5], '#2F8570', -26) + label(...v.P([33.9, 33.1]), 'Israël', 'end') + label(...v.P([33.9, 30.5]), 'Juda', 'end') + label(...v.P([30.6, 28.4]), 'ÉGYPTE', 'middle', 23, 700) + label(...v.P([42.4, 37.4]), 'ASSYRIE', 'middle', 23, 700) + label(...v.P([40, 34.1]), 'l’exil', 'middle', 21, 700) + label(...v.P([40, 29.6]), 'le retour', 'middle', 21, 700));
map('empire-romain', [-11, 50, 22, 58], [{ rings: rings('rome', 117), color: '#E0A59B', opacity: 1 }, { rings: rings('rome', 14), color: '#B0463B', opacity: 0.8 }],
    [['Rome', [12.5, 41.9], 'start', 11, 2], ['Alésia', [4.5, 47.54], 'start', 11, 2], ['Carthage', [10.32, 36.85], 'middle', 6, 29], ['Alexandrie', [29.92, 31.2], 'middle', -8, -13], ['Vindolanda', [-2.36, 54.99], 'start', 11, 4], ['Jérusalem', [35.22, 31.78], 'start', 11, 10]],
    (v) => label(...v.P([24, 34.3]), 'Méditerranée', 'middle', 21, 500));
// Une ville romaine : un modèle, pas une ville réelle.
(function () {
    let s = '<rect width="640" height="560" fill="#DCE7C3"/><rect x="92" y="92" width="456" height="386" fill="#EFE3C8" stroke="#8A7A5C" stroke-width="9"/>';
    const xs = [104, 190, 334, 420, 500], toits = ['#C4683E', '#B4582F', '#CF7A50'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
        const x = 108 + c * 73, y = 106 + r * 74;
        if ((r === 2 && (c === 2 || c === 3)) || (r === 1 && c === 2) || (r === 1 && c === 3) || (r === 0 && c === 4) || (r === 3 && c === 1) || (r === 0 && c === 5)) continue;
        for (let i = 0; i < 4; i++) s += `<rect x="${x + (i % 2) * 29}" y="${y + Math.floor(i / 2) * 29}" width="25" height="25" fill="${toits[(r + c + i) % 3]}"/>`;
    }
    s += '<path d="M320 60V520M60 325H580" stroke="#D8CBA8" stroke-width="17"/><path d="M320 60V520M60 325H580" stroke="#A79A78" stroke-width="2" stroke-dasharray="9 7"/>';
    s += '<rect x="252" y="178" width="136" height="134" fill="#F7F1E1" stroke="#8A7A5C" stroke-width="3"/><rect x="294" y="190" width="52" height="40" fill="#fff" stroke="#59626B" stroke-width="2.5"/><path d="M288 190l32 -16l32 16z" fill="#fff" stroke="#59626B" stroke-width="2.5"/><path d="M304 192v36M314 192v36M326 192v36M336 192v36" stroke="#59626B" stroke-width="3"/>';
    s += '<rect x="400" y="104" width="136" height="60" fill="#8FBEDB" stroke="#2F5FA8" stroke-width="3"/><path d="M414 134h30M456 134h30M498 134h26" stroke="#fff" stroke-width="5"/>';
    s += '<path d="M182 392a32 32 0 0 1 62 0z" fill="#fff" stroke="#59626B" stroke-width="3"/><path d="M193 392a21 21 0 0 1 40 0M203 392a10 10 0 0 1 20 0" fill="none" stroke="#59626B" stroke-width="2.5"/>';
    s += '<ellipse cx="596" cy="452" rx="38" ry="56" fill="#fff" stroke="#59626B" stroke-width="3"/><ellipse cx="596" cy="452" rx="25" ry="41" fill="none" stroke="#59626B" stroke-width="2.5"/><ellipse cx="596" cy="452" rx="12" ry="25" fill="#E8D3A2"/>';
    s += '<path d="M640 20L470 100" stroke="#6E7781" stroke-width="13"/><path d="M640 20L470 100" stroke="#8FBEDB" stroke-width="5"/>';
    s += label(320, 288, 'Forum', 'middle', 23, 700) + label(362, 212, 'Temple') + label(468, 190, 'Thermes', 'middle') + label(213, 418, 'Théâtre', 'middle') + label(630, 536, 'Amphithéâtre', 'end') + label(520, 34, 'Aqueduc', 'end') + label(20, 74, 'Rempart') + label(334, 548, 'Grande rue (cardo)', 'middle', 21, 500);
    save('ville-romaine', doc(640, 560, s));
}());
map('chretiens', [-4, 42, 28, 49], [{ rings: rings('rome', 117), color: '#EBD3CE', opacity: 1 }], [['Jérusalem', [35.22, 31.78], 'middle', 14, -13, '#B4531A'], ['Antioche', [36.16, 36.2], 'middle', 4, -14, '#B4531A'], ['Éphèse', [27.34, 37.94], 'middle', 18, 28, '#B4531A'], ['Corinthe', [22.9, 37.9], 'end', -10, 8, '#B4531A'], ['Rome', [12.5, 41.9], 'start', 11, 2, '#B4531A'], ['Alexandrie', [29.92, 31.2], 'end', -11, 10, '#B4531A'], ['Carthage', [10.32, 36.85], 'middle', 0, 29, '#B4531A'], ['Lyon', [4.83, 45.76], 'end', -11, 7, '#B4531A'], ['Nicée', [29.72, 40.43], 'middle', 10, -14, '#2F5FA8'], ['Milan', [9.19, 45.46], 'start', 11, 6, '#2F5FA8']],
    (v) => label(...v.P([21.6, 34.3]), 'Méditerranée', 'middle', 21, 500));
map('route-soie', [-8, 124, -1, 56], [{ rings: rings('rome', 117), color: '#B0463B', opacity: 0.65 }, { rings: rings('parthes', -53), color: '#D9B52E', opacity: 0.75 }, { rings: rings('han', 100), color: '#2F8570', opacity: 0.65 }],
    [['Rome', [12.5, 41.9], 'middle', -4, -13], ['Antioche', [36.16, 36.2], 'middle', 6, -14], ['Samarcande', [67, 39.6], 'middle', 0, -14], ['Chang’an', [108.9, 34.3], 'middle', 14, -13], ['Muziris', [76.2, 10.1], 'start', 11, 8]],
    (v) => trace(v, [[36.2, 36.2], [44.6, 33.1], [51, 35.6], [62, 37.6], [67, 39.6], [76, 39.5], [86, 41.5], [94.7, 40.1], [103, 36.5], [108.9, 34.3]], '#7A3A0B', '', 5) + trace(v, [[12.5, 41.6], [16.5, 37.4], [24, 34], [32, 31.6], [34, 27], [39, 19], [43.3, 12.6], [52, 13], [64, 13], [76, 10.1], [80, 5.3], [92, 7], [97, 6], [103.8, 1.2], [106, 6], [110, 13], [108, 19.5], [106.6, 20.6]], '#1D4E9E', '9 8', 4)
        + label(...v.P([92, 50]), 'Route de terre', 'middle', 21, 500) + label(...v.P([64, 4]), 'Route de mer', 'middle', 21, 500) + label(...v.P([111, 26.4]), 'HAN', 'middle', 23, 700) + label(...v.P([55, 30]), 'PARTHES', 'middle', 23, 700));

// --- Géographie ---
map('grandes-villes', [22, 150, -15, 50], [], [['Le Caire', [31.24, 30.04], 'start', 12, 4, '#B4531A'], ['New Delhi', [77.2, 28.6], 'middle', 0, -14, '#B4531A'], ['Mumbai', [72.88, 19.08], 'end', -11, 7, '#2F5FA8'], ['Kolkata', [88.4, 22.6], 'start', 2, 29, '#B4531A'], ['Dhaka', [90.4, 23.8], 'start', 11, 3, '#B4531A'], ['Guangzhou', [113.3, 23.1], 'start', 11, 12, '#B4531A'], ['Shanghai', [121.5, 31.2], 'start', 11, 10, '#B4531A'], ['Séoul', [127, 37.6], 'end', -8, -8, '#B4531A'], ['Tokyo', [139.7, 35.7], 'middle', 0, -14, '#B4531A'], ['Manille', [121, 14.6], 'start', 11, 7, '#B4531A'], ['Jakarta', [106.8, -6.2], 'end', -11, 12, '#B4531A']], null, 1.2);
// Un quartier durable : un dessin, pas un lieu réel.
(function () {
    const arbre = (x, y, r = 20) => `<rect x="${x - 3}" y="${y}" width="6" height="22" fill="#6B4A2B"/><circle cx="${x}" cy="${y - r / 2}" r="${r}" fill="#3F8F5B"/>`;
    const immeuble = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>` + Array.from({ length: Math.floor(h / 34) }, (_, r) => Array.from({ length: Math.floor(w / 32) }, (_, k) => `<rect x="${x + 10 + k * 32}" y="${y + 12 + r * 34}" width="16" height="18" fill="#DCEBF5"/>`).join('')).join('');
    let s = '<rect width="640" height="560" fill="#E4F0F7"/><rect y="286" width="640" height="274" fill="#CFE3B4"/>';
    s += immeuble(34, 132, 110, 154, '#E8C79A') + immeuble(170, 96, 110, 190, '#D9A98A') + immeuble(500, 150, 110, 136, '#E8C79A');
    s += '<path d="M170 96q14 -20 28 0q14 -22 28 0q14 -20 28 0q14 -18 26 0z" fill="#3F8F5B"/>' + [44, 82, 510, 548].map((x, i) => `<path d="M${x} ${i < 2 ? 130 : 148}l10 -22h26l-10 22z" fill="#1D4E9E" stroke="#fff" stroke-width="2"/>`).join('');
    s += '<rect x="330" y="206" width="130" height="80" fill="#F2DDB0"/><path d="M322 206l73 -40l73 40z" fill="#B4582F"/><rect x="384" y="244" width="24" height="42" fill="#7A3A0B"/>' + [344, 424].map((x) => `<rect x="${x}" y="222" width="24" height="24" fill="#DCEBF5"/>`).join('');
    s += '<rect y="318" width="640" height="46" fill="#A9C795"/><path d="M0 332H640M0 350H640" stroke="#59626B" stroke-width="3"/><rect x="60" y="292" width="180" height="52" rx="10" fill="#2F70AB"/>' + [74, 116, 158, 200].map((x) => `<rect x="${x}" y="302" width="30" height="20" fill="#fff"/>`).join('') + '<circle cx="96" cy="346" r="8" fill="#1F2933"/><circle cx="204" cy="346" r="8" fill="#1F2933"/>';
    s += '<rect y="378" width="640" height="30" fill="#D98A5C"/><path d="M0 393H640" stroke="#fff" stroke-width="2" stroke-dasharray="16 12"/><g fill="none" stroke="#1F2933" stroke-width="3"><circle cx="440" cy="394" r="11"/><circle cx="474" cy="394" r="11"/><path d="M440 394l12 -18h16l6 18M452 376l8 18l8 -18"/></g>';
    s += '<ellipse cx="180" cy="490" rx="112" ry="36" fill="#8FBEDB"/>' + arbre(40, 450) + arbre(320, 446) + arbre(80, 526, 18) + arbre(300, 520, 18) + arbre(478, 262, 16) + arbre(310, 262, 16);
    s += Array.from({ length: 4 }, (_, i) => `<rect x="${430 + i * 46}" y="452" width="36" height="58" fill="${['#8DAF4F', '#C9A23C', '#6F9A3A', '#B7CB82'][i]}" stroke="#7A5A34" stroke-width="3"/>`).join('');
    s += label(12, 36, 'Panneaux solaires') + '<path d="M88 46V102" stroke="#1F2933" stroke-width="2.5"/>' + label(232, 70, 'Toit végétal', 'middle') + label(395, 156, 'École', 'middle') + label(262, 340, 'Tramway') + label(632, 400, 'Piste cyclable', 'end') + label(180, 497, 'Parc et bassin', 'middle') + label(516, 440, 'Jardin partagé', 'middle');
    save('quartier-durable', doc(640, 560, s));
}());
save('contraintes', worldBase(() => '#E3E4E0', (P) => {
    let land = '';
    for (const f of geo.features) if (f.properties.id !== 'ATA') for (const poly of polys(f.geometry)) { // contour allégé : il ne sert qu'à découper les zones
        const out = []; let last = [-9, -9];
        for (const q of poly[0]) { const p = P(q); if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 1.5) { out.push(p.join(' ')); last = p; } }
        if (out.length > 2) land += 'M' + out.join('L') + 'Z';
    }
    const nord = [[-180, 62], [-150, 62], [-130, 61], [-110, 59], [-95, 57], [-80, 54], [-65, 55], [-50, 59], [-40, 60], [-25, 68], [15, 68], [30, 67.5], [45, 66], [65, 64], [90, 61], [120, 59], [150, 60], [180, 62], [180, 83], [-180, 83]];
    let s = `<clipPath id="t"><path d="${land}"/></clipPath><g clip-path="url(#t)"><path d="M${nord.map((q) => P(q).join(' ')).join('L')}Z" fill="#7FB2E5"/>`;
    s += relief(P, physical.filter((i) => i.k === 'desert').map((i) => i.n), '#E9B93C', 1) + relief(P, ['forêt amazonienne', 'forêt du bassin du Congo', 'forêt de Bornéo', 'forêt de Nouvelle-Guinée'], '#1E7A4A', 0.9);
    s += relief(P, ['cordillère des Andes', 'montagnes Rocheuses', 'Himalaya', 'Karakoram', 'Pamir', 'Kunlun', 'Tian Shan', 'Hindou Kouch', 'Alpes', 'Caucase'], '#8A4B2A', 0.9) + '</g>';
    return s + [['Nunavut', [-95, 68], 'middle', 0, 4], ['Sahara', [8, 23], 'middle', 0, 7], ['Himalaya', [86, 28], 'middle', 4, 26], ['Amazonie', [-60, -5], 'start', 6, -14], ['Andes', [-72, -20], 'end', -8, 8]].map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a); }).join('');
}));
// Les Andes par étages : un schéma, altitudes approximatives.
(function () {
    const etages = [['#E8F1F7', 40, 128, 'Glaciers', 'plus de 5 000 m'], ['#C9C79A', 128, 214, 'Lamas et alpagas', '4 200 à 5 000 m'], ['#D9BE6A', 214, 306, 'Pommes de terre, quinoa', '3 300 à 4 200 m'], ['#A9C064', 306, 398, 'Maïs, blé', '1 500 à 3 300 m'], ['#4F9A5F', 398, 500, 'Cacao, bananes', 'moins de 1 500 m']];
    let s = '<rect width="640" height="520" fill="#EEF3F6"/><clipPath id="m"><path d="M10 500L74 398L120 306L168 214L214 128L262 40L300 92L330 128L356 214L392 306L420 398L448 500Z"/></clipPath><g clip-path="url(#m)">';
    s += etages.map(([c, a, b]) => `<rect x="0" y="${a}" width="640" height="${b - a}" fill="${c}"/>`).join('') + '</g><path d="M10 500H630" stroke="#59626B" stroke-width="4"/>';
    s += etages.slice(0, 4).map(([, , b]) => `<path d="M${b === 128 ? 340 : b === 214 ? 364 : b === 306 ? 398 : 428} ${b}H630" stroke="#8B95A1" stroke-width="1.5" stroke-dasharray="6 6"/>`).join('');
    save('etagement-andes', doc(640, 520, s + etages.map(([, a, b, n, alt], i) => label(630, (a + b) / 2 + (i ? 0 : 6), n, 'end', 21, 700) + label(630, (a + b) / 2 + (i ? 26 : 32), alt, 'end', 21, 500)).join('')));
}());
// Un grand port, de la ville à la mer : schéma inspiré de Rotterdam.
(function () {
    let s = '<rect width="640" height="520" fill="#E3ECD0"/><path d="M0 0H92Q120 100 104 176L640 214V262L106 232Q118 380 84 520H0Z" fill="#9CC7E0"/>';
    s += '<path d="M104 236H262V352H112Z" fill="#E8DDB9" stroke="#A48D5C" stroke-width="3"/><path d="M150 236v54h26v-54zM210 236v54h26v-54z" fill="#9CC7E0"/><path d="M276 246H452V346H276Z" fill="#D8D3E3" stroke="#7D6A9A" stroke-width="3"/><path d="M330 250v34h24v-34z" fill="#9CC7E0"/>';
    s += [[120, 304], [150, 304], [180, 304], [210, 304], [135, 322], [165, 322], [195, 322]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="27" height="15" fill="${['#B4531A', '#2F70AB', '#2F8570'][i % 3]}"/>`).join('');
    s += [294, 370, 412].map((x) => `<ellipse cx="${x + 12}" cy="306" rx="15" ry="7" fill="#fff" stroke="#59626B" stroke-width="2.5"/><path d="M${x - 3} 306v20a15 7 0 0 0 30 0v-20" fill="#fff" stroke="#59626B" stroke-width="2.5"/>`).join('');
    s += '<g stroke="#fff" stroke-width="1.5">' + [[478, 128, 40, 74], [526, 104, 34, 100], [568, 138, 44, 72], [490, 268, 44, 60], [544, 268, 36, 78], [590, 272, 34, 56]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#C4683E"/>`).join('') + '</g>';
    s += '<path d="M14 206l10 24h84l12 -24z" fill="#263746"/><path d="M24 188h84v18h-84z" fill="#B4531A"/><path d="M45 188v18M66 188v18M87 188v18" stroke="#fff" stroke-width="2"/>';
    s += '<path d="M246 356V430H616" fill="none" stroke="#59626B" stroke-width="7"/><path d="M246 356V430H616" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 8"/><path d="M640 430l-24 -13v26z" fill="#59626B"/><path d="M640 238l-24 -13v26z" fill="#2F5FA8"/><path d="M480 236H616" stroke="#2F5FA8" stroke-width="5" stroke-dasharray="12 8"/>';
    s += label(48, 60, 'Mer', 'middle', 23, 700) + label(48, 84, 'du Nord', 'middle', 21, 500) + label(174, 384, 'Conteneurs', 'middle', 21, 700) + label(364, 374, 'Raffineries', 'middle', 21, 700) + label(560, 92, 'La ville', 'middle', 23, 700) + label(300, 190, 'Le Rhin', 'middle', 21, 500) + label(606, 464, 'Trains et camions', 'end') + label(606, 488, 'vers l’Allemagne, la Suisse…', 'end', 21, 500) + label(228, 140, 'Navires de plus en plus grands', 'middle', 21, 500) + '<path d="M420 152H120" stroke="#1F2933" stroke-width="3"/><path d="M106 152l20 -9v18z" fill="#1F2933"/>';
    save('port-rotterdam', doc(640, 520, s));
}());
// Cancún : un schéma, le nord en haut.
(function () {
    let s = '<rect width="640" height="560" fill="#8FC7DE"/><path d="M0 0H250L270 96L300 128L312 180Q262 236 268 330T300 470L330 560H0Z" fill="#E3ECD0"/>';
    s += '<path d="M296 130L420 108Q470 104 474 150L452 300Q430 420 316 486" fill="none" stroke="#F2DDA0" stroke-width="30" stroke-linejoin="round"/>';
    s += [[330, 124], [362, 118], [394, 113], [426, 110], [462, 128], [469, 160], [464, 194], [459, 228], [454, 262], [449, 296], [440, 330], [424, 366], [403, 398], [378, 428]].map(([x, y]) => `<rect x="${x - 8}" y="${y - 9}" width="16" height="18" fill="#B4531A" stroke="#fff" stroke-width="1.5"/>`).join('');
    s += '<path d="M96 60H236V210H96Z" fill="#D9C3A8"/>' + Array.from({ length: 20 }, (_, i) => `<rect x="${104 + (i % 5) * 26}" y="${68 + Math.floor(i / 5) * 35}" width="20" height="26" fill="#7A6A4F"/>`).join('');
    s += '<g fill="#3F8F5B">' + [[268, 226], [252, 262], [250, 300], [256, 338], [268, 376], [282, 412]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13"/>`).join('') + '</g>';
    s += '<rect x="106" y="446" width="92" height="50" rx="8" fill="#2F70AB"/><path d="M118 471h68M152 454v34" stroke="#fff" stroke-width="6"/>';
    s += '<path d="M118 212V444M200 470H296" fill="none" stroke="#59626B" stroke-width="5"/>';
    s += label(166, 44, 'La ville', 'middle', 23, 700) + label(364, 270, 'Lagune', 'middle', 23, 700) + label(490, 84, 'Les hôtels', 'middle', 23, 700) + label(540, 262, 'Mer des', 'middle', 21, 500) + label(540, 288, 'Caraïbes', 'middle', 21, 500) + label(152, 524, 'Aéroport', 'middle') + label(236, 292, 'Mangrove', 'end') + label(536, 420, 'Récif', 'end') + '<path d="M630 130Q622 350 500 520" fill="none" stroke="#D97B6C" stroke-width="8" stroke-dasharray="3 12" stroke-linecap="round"/>' + '<path d="M600 74V34M600 26l-9 16h18z" stroke="#1F2933" stroke-width="3" fill="#1F2933"/>' + label(600, 98, 'N', 'middle');
    save('cancun', doc(640, 560, s));
}());
save('densite-monde', worldBase((id) => { const v = data.densite[id]; return v == null ? NODATA : RAMPS.bleu[[10, 50, 150, 400].filter((l) => v >= l).length]; }, (P) => {
    const foyer = (q, rx, ry, n, lx, ly) => { const [x, y] = P(q); return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#B4531A" stroke-width="4"/>` + label(x + lx, y + ly, n, 'middle', 21, 700); };
    return foyer([80, 20], 27, 26, 'Asie du Sud', -14, 48) + foyer([120, 32], 33, 26, 'Asie de l’Est', -4, -34) + foyer([12, 49], 32, 20, 'Europe', -4, -28);
}));
// Trois formes d'habitat, vues du ciel.
(function () {
    const maison = (x, y) => `<rect x="${x - 9}" y="${y - 7}" width="18" height="14" fill="#B4582F" stroke="#fff" stroke-width="1.5"/>`;
    const champs = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    const cadre = (y) => champs(0, y, 300, 170, '#CFE3B4') + champs(0, y, 110, 70, '#B7CB82') + champs(110, y, 100, 54, '#DCC77A') + champs(210, y, 90, 84, '#A9C795') + champs(0, y + 112, 90, 58, '#DCC77A') + champs(200, y + 104, 100, 66, '#B7CB82');
    let s = '<rect width="640" height="550" fill="#fff"/>';
    s += cadre(10) + '<path d="M0 95H300M150 10V180" stroke="#F6EFDD" stroke-width="8"/>' + [[118, 72], [140, 66], [164, 66], [186, 74], [108, 92], [196, 94], [116, 114], [138, 122], [164, 122], [186, 114], [96, 74], [208, 114], [128, 92], [174, 92]].map((p) => maison(...p)).join('');
    s += cadre(190) + '<path d="M0 275H300M80 190V360M230 190V360" stroke="#F6EFDD" stroke-width="5"/>' + [[36, 220], [140, 208], [268, 232], [58, 322], [160, 306], [262, 338]].map((p) => maison(...p)).join('');
    s += cadre(370) + '<path d="M0 470Q90 430 150 460T300 446" fill="none" stroke="#5C9CC9" stroke-width="14"/><path d="M0 446Q90 406 150 436T300 422" fill="none" stroke="#F6EFDD" stroke-width="6"/>' + [[18, 424], [48, 412], [78, 406], [108, 410], [138, 420], [168, 424], [198, 420], [228, 412], [258, 406], [286, 404]].map((p) => maison(...p)).join('');
    s += [['Habitat groupé', 'Maisons serrées,', 'autour d’une place'], ['Habitat dispersé', 'Fermes isolées,', 'au milieu des champs'], ['Habitat linéaire', 'Maisons alignées,', 'le long de l’eau']].map((t, i) => label(324, 76 + i * 180, t[0], 'start', 25, 700) + label(324, 108 + i * 180, t[1], 'start', 22, 500) + label(324, 136 + i * 180, t[2], 'start', 22, 500)).join('');
    save('formes-habitat', doc(640, 550, s));
}());

// --- EMC ---
(function () {
    const marche = [['Dans la classe', 'les délégués', '#A9CBE8'], ['Au collège', 'les élus des élèves', '#66A0D0'], ['Dans la commune', 'le maire et le conseil municipal', '#2F70AB'], ['Dans le pays', 'les députés, le président', '#113F70']];
    let s = '<rect width="640" height="470" fill="#fff"/>';
    marche.forEach(([a, b, c], i) => { const y = 366 - i * 110, w = 348 + i * 84; s += `<rect x="20" y="${y}" width="${w}" height="92" rx="12" fill="${c}"/><g fill="${i < 2 ? INK : '#fff'}" font-size="24"><text x="40" y="${y + 40}" font-weight="700">${esc(a)}</text><text x="40" y="${y + 70}" font-size="21" font-weight="500">${esc(b)}</text></g>`; });
    save('echelles-representation', doc(640, 470, s));
}());
(function () {
    const cercles = [[300, '#DDF0E9', 'Tout le monde', 'une chanson que j’aime'], [232, '#A9D8C8', 'Mes camarades', 'mes loisirs, mes idées'], [164, '#68B39B', 'Mes proches', 'mes soucis, mon adresse'], [76, '#0B5344', 'Moi', 'mes secrets']];
    let s = '<rect width="640" height="630" fill="#fff"/>' + cercles.map(([r, c]) => `<circle cx="320" cy="${620 - r}" r="${r}" fill="${c}"/>`).join('');
    const y = [70, 214, 360, 536];
    s += cercles.map(([, , a, b], i) => `<g text-anchor="middle" fill="${i === 3 ? '#fff' : INK}"><text x="320" y="${y[i]}" font-size="25" font-weight="700">${esc(a)}</text><text x="320" y="${y[i] + 29}" font-size="21" font-weight="500">${esc(b)}</text></g>`).join('');
    save('cercles-vie-privee', doc(640, 630, s));
}());

// =========================================================================
// 2de
// =========================================================================
classe = '2de';
const boite = (x, y, w, h, c, lignesTexte, taille = 21) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="3"/>`
    + lignesTexte.map((l, i) => label(x + w / 2, y + h / 2 + 8 + (i - (lignesTexte.length - 1) / 2) * (taille + 6), l, 'middle', i ? 21 : taille, i ? 500 : 700)).join('');
const fleche = (x1, y1, x2, y2, c = '#59626B') => { const a = Math.atan2(y2 - y1, x2 - x1), q = (d, t) => `${Math.round(x2 - d * Math.cos(a + t))} ${Math.round(y2 - d * Math.sin(a + t))}`; return `<path d="M${x1} ${y1}L${q(12, 0)}" stroke="${c}" stroke-width="5" fill="none"/><path d="M${x2} ${y2}L${q(20, 0.5)}L${q(20, -0.5)}z" fill="${c}"/>`; };

// --- Histoire ---
(function () {
    // À l'échelle : 1 unité = 6,5 ans environ, de 3200 av. J.-C. à 2026.
    const top = 30, H2 = 800, Y = (a) => Math.round(top + (a + 3200) / 5226 * H2);
    const P2 = [[-3200, 476, 'Antiquité', '#D98A1F'], [476, 1492, 'Moyen Âge', '#2F8570'], [1492, 1789, 'Époque moderne', '#2F70AB'], [1789, 2026, 'Époque contemporaine', '#B0463B']];
    let s = `<rect width="640" height="${H2 + 60}" fill="#fff"/>`;
    s += P2.map(([a, b, n, c]) => `<rect x="170" y="${Y(a) + 1}" width="70" height="${Y(b) - Y(a) - 2}" fill="${c}"/>`).join('');
    s += label(262, 310, 'Antiquité', 'start', 27, 700) + label(262, 340, 'environ 3 700 ans', 'start', 22, 500) + label(262, 664, 'Moyen Âge', 'start', 27, 700) + label(262, 692, 'environ 1 000 ans', 'start', 22, 500);
    s += label(262, 770, 'Époque moderne : 297 ans', 'start', 23, 700) + label(262, 822, 'Contemporaine : depuis 1789', 'start', 23, 700);
    s += [[-3200, 'vers −3200'], [476, '476'], [1492, '1492'], [1789, '1789'], [2026, 'Aujourd’hui']].map(([a, n], i) => `<path d="M158 ${Y(a)}h84" stroke="${INK}" stroke-width="2.5"/>` + label(150, Y(a) + [8, 8, -2, 4, 18][i], n, 'end', 22, 600)).join('');
    s += label(262, Y(-3200) + 8, 'Premières écritures', 'start', 21, 500);
    save('frise', doc(640, H2 + 60, s));
}());
map('ligue-delos', [19.8, 30, 34.7, 41.6], [],
    [['Athènes', [23.73, 37.98], 'middle', 4, -14, '#6B2A63'], ['Sparte', [22.43, 37.07], 'end', -10, 7, '#B4531A'], ['Corinthe', [22.93, 37.9], 'end', -10, 0, '#B4531A'], ['Délos', [25.27, 37.4], 'middle', 6, 28, '#2F70AB'], ['Samos', [26.98, 37.75], 'middle', 30, 28, '#2F70AB'], ['Éphèse', [27.34, 37.94], 'start', 10, 0, '#2F70AB'], ['Chios', [26.13, 38.37], 'start', 9, -5, '#2F70AB'], ['Rhodes', [28.2, 36.4], 'middle', 0, 28, '#2F70AB'], ['Thasos', [24.7, 40.77], 'middle', 0, 28, '#2F70AB'], ['Byzance', [28.98, 41.01], 'middle', -8, -14, '#2F70AB'], ['Potidée', [23.33, 40.2], 'end', -10, 7, '#2F70AB'], ['', [26.4, 40.2], '', 0, 0, '#2F70AB'], ['', [24.3, 39.9], '', 0, 0, '#2F70AB']],
    (v) => `<text x="${Math.round(v.P([25.1, 39.1])[0])}" y="${Math.round(v.P([25.1, 39.1])[1])}" text-anchor="middle" font-size="23" font-style="italic" fill="#3D6A85">Mer Égée</text>`);
map('rome-395', [-11, 45, 22, 56.5], [{ rings: rings('rome', 395, (z, i) => i === 0), color: '#B0463B', opacity: 0.75 }, { rings: rings('rome', 395, (z, i) => i === 1), color: '#8D2F86', opacity: 0.75 }],
    [['Rome', [12.5, 41.9], 'end', -11, 7], ['Milan', [9.19, 45.46], 'middle', -8, -13], ['Ravenne', [12.2, 44.42], 'start', 11, 2], ['Constantinople', [28.98, 41.01], 'middle', 0, -14], ['Trèves', [6.64, 49.75], 'middle', 0, -13], ['Carthage', [10.32, 36.85], 'middle', 0, 28], ['Alexandrie', [29.92, 31.2], 'middle', 0, 28], ['Antioche', [36.16, 36.2], 'middle', 14, -13]], null, 1);
map('croisade-2', [-3.5, 45, 28.5, 53], [],
    [['Vézelay', [3.75, 47.47], 'end', -10, 7], ['Metz', [6.17, 49.12], 'middle', 0, -13], ['Vienne', [16.37, 48.21], 'middle', 6, -14], ['Constantinople', [28.98, 41.01], 'middle', 0, -16], ['Antioche', [36.16, 36.2], 'end', -12, 6], ['Édesse', [38.79, 37.16], 'middle', 12, -13, '#1F7A5C'], ['Damas', [36.3, 33.5], 'start', 11, 7, '#1F7A5C'], ['Jérusalem', [35.22, 31.78], 'end', -12, 9], ['Rome', [12.5, 41.9], 'end', -10, 7]],
    (v) => trace(v, [[6.17, 49.12], [8.36, 49.63], [12.1, 49.02], [16.37, 48.21], [19, 47.4], [20.5, 44.8], [23.3, 42.7], [26.55, 41.67], [28.98, 41.01], [29.7, 40.4], [27.6, 39.2], [27.4, 37.9], [29.1, 37.8], [30.7, 36.9]], '#B4531A') + trace(v, [[30.7, 36.7], [32.5, 35.9], [35.8, 36.1]], '#B4531A', '2 9') + trace(v, [[36.1, 36], [35.6, 34], [35.2, 32], [35.9, 32.7], [36.3, 33.4]], '#B4531A'), 1);
map('venise', [-11.5, 43, 28.5, 56], [],
    [['Venise', [12.34, 45.44], 'middle', 0, -14, '#B4531A'], ['Bruges', [3.22, 51.21], 'start', 10, 0], ['Londres', [-0.12, 51.5], 'middle', 2, -14], ['Lisbonne', [-9.14, 38.72], 'start', 11, 7], ['Constantinople', [28.98, 41.01], 'middle', -30, -14], ['La Tana', [39.4, 47.2], 'middle', -6, -14], ['Candie', [25.14, 35.34], 'end', -2, 28], ['Alexandrie', [29.92, 31.2], 'end', -10, 20], ['Acre', [35.07, 32.92], 'start', 10, 7], ['Corfou', [19.92, 39.62], 'start', 10, 0]],
    (v) => trace(v, [[12.6, 45.1], [15.5, 43], [18.9, 40.8], [19.4, 39.2], [20.8, 37], [22.6, 36], [25.1, 35.8]], '#6B2A63') + trace(v, [[22.6, 36], [24.6, 37.6], [26, 39.8], [28, 40.8], [29.1, 41.4], [32, 43], [36.4, 44.9], [38.2, 46.8]], '#6B2A63') + trace(v, [[25.8, 35.6], [29.6, 31.7]], '#6B2A63') + trace(v, [[26.4, 35.4], [32, 34.2], [34.8, 33]], '#6B2A63') + trace(v, [[19.4, 39], [17, 37.2], [15.2, 36.2], [11.3, 37.8], [5, 38.2], [0, 36.8], [-5.6, 35.95], [-8.6, 36.7], [-9.8, 38.6], [-9.8, 43.4], [-5.8, 48.8], [-1.5, 50.2], [1.3, 50.9], [2.8, 51.5]], '#6B2A63'), 1);
(function () {
    const v = view([-122, 40, -40, 58], 1.2);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}" stroke="#CBBE9F" stroke-width="0.6"/>`;
    const A = '#59626B', S = '#D98A1F', E = '#B0463B';
    s += arrow(v, [-66, -20], [-77, -12.5], A, -10, 5) + trace(v, [[-78.5, -11], [-82, -4], [-80, 7]], A, '', 5) + trace(v, [[-79, 10], [-76, 21], [-66, 30]], A, '', 5) + arrow(v, [-66, 30], [-8, 37], A, -30, 6) + arrow(v, [-95.5, 20], [-70, 29], A, -10, 5) + arrow(v, [-101, 15.5], [-121, 11], A, 6, 5);
    s += arrow(v, [-34, -8.5], [-11, 36], S, 60, 6);
    s += arrow(v, [11, -6.5], [-31, -12], E, 30, 7) + arrow(v, [-18, 13], [-60, 14], E, 20, 6);
    s += dots(v, [['Séville', [-5.98, 37.39], 'start', 9, -2], ['Lisbonne', [-9.14, 38.72], 'end', -8, -10], ['Potosí', [-65.75, -19.58], 'middle', 14, 30], ['Mexico', [-99.13, 19.43], 'middle', -2, -14], ['Lima', [-77.04, -12.05], 'end', -10, 8], ['Salvador', [-38.5, -12.97], 'end', -9, 14], ['Luanda', [13.23, -8.84], 'start', 10, 10], ['Anvers', [4.4, 51.22], 'start', 9, 0]]);
    s += label(v.P([-119, 5])[0], v.P([-119, 5])[1], 'vers Manille', 'start', 21, 500);
    save('atlantique', doc(W, v.h, s));
}());
map('erasme', [-6, 17, 40.5, 54], [],
    [['Rotterdam', [4.48, 51.92], 'start', 10, -4, '#B4531A'], ['Louvain', [4.7, 50.88], 'start', 10, 9], ['Paris', [2.35, 48.86], 'end', -10, 7], ['Cambridge', [0.12, 52.2], 'end', -4, -11], ['Londres', [-0.12, 51.5], 'end', -10, 10], ['Bâle', [7.59, 47.56], 'end', -10, 11], ['Fribourg', [7.85, 47.99], 'start', 10, 0], ['Turin', [7.69, 45.07], 'end', -10, 7], ['Venise', [12.34, 45.44], 'middle', 0, -14], ['Bologne', [11.34, 44.49], 'middle', 0, 28], ['Rome', [12.5, 41.9], 'end', -10, 7]],
    (v) => trace(v, [[4.48, 51.92], [4.7, 50.88], [2.35, 48.86], [-0.12, 51.5], [0.12, 52.2]], '#6B2A63', '2 9', 4) + trace(v, [[2.35, 48.86], [7.69, 45.07], [11.34, 44.49], [12.34, 45.44]], '#6B2A63', '2 9', 4) + trace(v, [[11.34, 44.49], [12.5, 41.9]], '#6B2A63', '2 9', 4) + trace(v, [[4.7, 50.88], [7.85, 47.99], [7.59, 47.56]], '#6B2A63', '2 9', 4));
(function () {
    const A = '#2F70AB', B = '#B4531A';
    let s = '<rect width="640" height="560" fill="#fff"/>' + boite(220, 16, 200, 66, '#6B2A63', ['Le roi et son conseil'].flatMap(() => ['Le roi', 'et son conseil']), 25);
    s += label(155, 128, 'Ses moyens', 'middle', 25, 700) + label(485, 128, 'Ce qui lui résiste', 'middle', 25, 700);
    [['Les ordonnances', 'une loi pour tous'], ['Les impôts', 'taille, gabelle'], ['Les officiers', 'ils ont payé leur charge'], ['Les intendants', 'le roi peut les renvoyer']].forEach((t, i) => { s += boite(14, 146 + i * 101, 288, 86, A, t, 24); });
    [['Les grands nobles', 'complots et révoltes'], ['Les parlements', 'ils discutent ses lois'], ['Les provinces', 'fières de leurs privilèges'], ['Les paysans', 'révoltes contre l’impôt']].forEach((t, i) => { s += boite(338, 146 + i * 101, 288, 86, B, t, 24); });
    save('etat-royal', doc(640, 560, s));
}());
const frDeps = deps.filter((f) => f.properties.id.length < 3 || /^2[AB]$/.test(f.properties.id));
const depPath = (v, f) => polys(f.geometry).map((p) => v.ring(p[0])).join('');
(function () {
    const v = view(FR_BOX, 0.8), gain = ['62', '66', '59', '25', '39', '70', '67', '68'], pas = ['2A', '2B', '73', '74', '06', '54', '55', '57', '88', '84'];
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/>`;
    s += frDeps.filter((f) => !pas.includes(f.properties.id)).map((f) => { const c = gain.includes(f.properties.id) ? '#D98A1F' : '#B9CBE0'; return `<path d="${depPath(v, f)}" fill="${c}" stroke="${c}" stroke-width="1.2"/>`; }).join('');
    s += dots(v, [['Paris', [2.35, 48.86], 'middle', 8, -13], ['Versailles', [2.13, 48.8], 'end', -10, 12], ['Lille, 1668', [3.06, 50.63], 'start', 11, 6], ['Arras, 1659', [2.78, 50.29], 'end', -11, 8], ['Strasbourg, 1681', [7.75, 48.58], 'end', 30, -34], ['Besançon, 1678', [6.02, 47.24], 'end', -11, 7], ['Perpignan, 1659', [2.9, 42.7], 'end', -11, 4], ['Lorient', [-3.37, 47.75], 'start', 9, 20], ['La Rochelle', [-1.15, 46.16], 'start', 10, 7]]);
    save('france-1715', doc(W, v.h, s));
}());
(function () {
    const A = '#2F70AB', B = '#B0463B';
    let s = '<rect width="640" height="590" fill="#fff"/>' + label(160, 38, 'La France', 'middle', 28, 700) + label(160, 66, 'de Louis XIV', 'middle', 22, 500) + label(480, 38, 'L’Angleterre', 'middle', 28, 700) + label(480, 66, 'après 1689', 'middle', 22, 500);
    [[['Le roi tient son pouvoir', 'de Dieu'], ['Le roi accepte', 'une déclaration des droits']], [['La loi', 'le roi la fait'], ['La loi', 'le Parlement la vote']], [['L’impôt', 'le roi le décide'], ['L’impôt', 'le Parlement le vote']], [['La prison', 'sur ordre du roi'], ['La prison', 'un juge contrôle']], [['La religion', 'une seule, dès 1685'], ['La religion', 'cultes protestants tolérés']]].forEach(([a, b], i) => { s += boite(12, 84 + i * 100, 300, 84, A, a, 23) + boite(328, 84 + i * 100, 300, 84, B, b, 23); });
    save('deux-monarchies', doc(640, 590, s));
}());
(function () {
    const v = view([-91, -64, 29, 47.6], 0.8), us = read('assets/geo/admin1-us.json').geo.features, C = ['NH', 'MA', 'ME', 'RI', 'CT', 'NY', 'NJ', 'PA', 'DE', 'MD', 'VA', 'NC', 'SC', 'GA'];
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/>`;
    s += us.filter((f) => C.includes(f.properties.id)).map((f) => `<path d="${polys(f.geometry).map((p) => v.ring(p[0])).join('')}" fill="#2F70AB" fill-opacity="0.65" stroke="#fff" stroke-width="1.4"/>`).join('');
    s += dots(v, [['Boston', [-71.06, 42.36], 'start', 10, 10], ['New York', [-74, 40.71], 'start', 10, 12], ['Philadelphie', [-75.16, 39.95], 'end', -10, 8], ['Saratoga', [-73.65, 43], 'end', -10, 6, '#B4531A'], ['Yorktown', [-76.51, 37.24], 'end', -10, 8, '#B4531A'], ['Charleston', [-79.93, 32.78], 'start', 10, 10]]);
    s += label(...v.P([-86.3, 38.6]), 'Terres', 'middle', 23, 500) + label(...v.P([-86.3, 37.7]), 'indiennes', 'middle', 23, 500) + label(...v.P([-74, 46]), 'Québec', 'middle', 23, 500);
    save('treize-colonies', doc(W, v.h, s));
}());
(function () {
    const F = '#59626B';
    let s = '<rect width="640" height="620" fill="#EEF3F6"/><path d="M0 400H640V620H0Z" fill="#CDB899"/><rect x="66" y="400" width="66" height="220" fill="#5B4A3A"/><rect x="66" y="560" width="66" height="60" fill="#5C9CC9"/>';
    s += '<path d="M290 400V150H342V400Z" fill="#B59A6A"/><path d="M72 128L560 128" stroke="#6B4A2B" stroke-width="22" stroke-linecap="round"/><circle cx="316" cy="140" r="15" fill="#263746"/><path d="M99 132V566" stroke="#263746" stroke-width="7"/><path d="M520 132V236" stroke="#263746" stroke-width="7"/>';
    s += `<path d="M466 172V352H574V172" fill="#fff" stroke="${F}" stroke-width="8"/><rect x="472" y="228" width="96" height="32" fill="#263746"/><text x="520" y="252" text-anchor="middle" font-size="21" font-weight="700" fill="#fff">Piston</text><g fill="#C9D4DB">${[[492, 330], [520, 310], [548, 328], [505, 282], [538, 284]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13"/>`).join('')}</g>`;
    s += '<path d="M448 400Q440 356 520 356Q600 356 592 400Z" fill="#B4531A"/><path d="M470 440q10 -34 20 0q10 -40 22 0q10 -34 20 0q10 -40 22 0q8 -30 16 0z" fill="#E3914A"/>';
    s += '<path d="M400 226H440Q452 226 452 240V318H466" fill="none" stroke="#2F70AB" stroke-width="7"/><rect x="370" y="196" width="46" height="46" fill="#5C9CC9" stroke="#2F70AB" stroke-width="3"/>';
    s += label(320, 98, 'Balancier', 'middle', 23, 700) + label(520, 212, 'Air', 'middle', 21, 700) + label(520, 302, 'Vapeur', 'middle', 21, 700) + label(520, 388, 'Chaudière', 'middle', 21, 700) + label(402, 182, 'Eau froide', 'middle', 21, 700) + label(152, 486, 'Pompe', 'start', 23, 700) + label(152, 600, 'Eau de la mine', 'start', 23, 700) + label(520, 474, 'Foyer', 'middle', 21, 700);
    save('newcomen', doc(640, 620, s));
}());
(function () {
    const v = view([-6.2, 6, 42.6, 51.3], 0.8);
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/>`;
    const L = [['Nantes', [-1.8, 47.2], 1400, 'start', 60, -8], ['La Rochelle', [-1.4, 46.1], 430, 'start', 36, 8], ['Bordeaux', [-0.75, 44.95], 410, 'start', 36, 8], ['Le Havre', [0.1, 49.55], 400, 'middle', 0, -42], ['Saint-Malo', [-2.0, 48.75], 220, 'end', -28, 0]];
    s += L.map(([, q, n]) => { const [x, y] = v.P(q).map(Math.round); return bulle(x, y, Math.round(Math.sqrt(n) * 1.45), '#B0463B'); }).join('').replace(/fill="#B0463B"/g, 'fill="#B0463B" fill-opacity="0.85"');
    s += L.map(([n, q, k, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 23, 700) + label(x + dx, y + dy + 25, String(k).replace(/(\d)(\d{3})$/, '$1 $2'), a, 21, 500); }).join('').replace(/<text[^>]*>400<\/text>/, '');
    const [hx, hy] = v.P([0.1, 49.55]); s += label(hx + 38, hy + 8, '400', 'start', 21, 500);
    save('ports-negriers', doc(W, v.h, s));
}());

// --- Géographie ---
save('catastrophes', worldBase(() => '#DDE3E8', (P) => {
    const L = [[95, 3, 227, '2004', 0, 0], [-72.5, 18.6, 200, '2010', 0, 0], [96, 17, 138, '2008', 0, 0], [103, 31, 87, '2008', 0, 0], [73, 34, 80, '2005', 0, 0], [6, 47, 70, '2003', 0, 0], [37, 37, 59, '2023', 0, 0], [54, 41, 0, '', 0, 0], [143, 38, 18, '2011', 0, 0], [124.5, 11, 7, '2013', 0, 0], [22, 32.5, 6, '2023', 0, 0]].filter((l) => l[2]);
    const noms = [['Océan Indien', [95, 3], 'middle', 0, 40], ['Haïti', [-72.5, 18.6], 'end', -24, 4], ['Cachemire', [73, 34], 'middle', 0, -18], ['Europe', [6, 47], 'middle', -8, -20], ['Japon', [143, 38], 'middle', 0, -14]];
    return L.map(([x, y, n]) => { const [a, b] = P([x, y]); return `<circle cx="${a}" cy="${b}" r="${Math.max(4, Math.round(Math.sqrt(n) * 1.35))}" fill="#B0463B" fill-opacity="0.75" stroke="#fff" stroke-width="1.5"/>`; }).join('') + noms.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a, 21, 700); }).join('');
}));
world('eau', 'eau', [25, 50, 75, 95], 'bleu');
(function () {
    // Projection azimutale équidistante centrée sur le pôle Nord ; 0° de longitude en bas.
    const R0 = 310, C0 = 320, LIM = 48, k = R0 / (90 - LIM), P = ([lon, lat]) => { const r = (90 - lat) * k, t = lon * Math.PI / 180; return [Math.round((C0 + r * Math.sin(t)) * 2) / 2, Math.round((C0 + r * Math.cos(t)) * 2) / 2]; };
    const v = { P };
    let d = '';
    for (const f of geo.features) for (const poly of polys(f.geometry)) {
        if (Math.max(...poly[0].map((q) => q[1])) < LIM - 4) continue;
        const out = []; let last = null;
        for (const q of poly[0]) { const p = P([q[0], Math.max(q[1], 25)]); if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 1) continue; out.push(p.join(' ')); last = p; }
        if (out.length > 2) d += `<path d="M${out.join('L')}Z" fill="${{ RUS: '#E0C9A6', CAN: '#E9DFC6', GRL: '#F6F1E4', USA: '#D9CDB5', NOR: '#D9CDB5' }[f.properties.id] || LAND}" stroke="#A89878" stroke-width="0.8"/>`;
    }
    let s = `<rect width="640" height="640" fill="#fff"/><clipPath id="c"><circle cx="${C0}" cy="${C0}" r="${R0}"/></clipPath><circle cx="${C0}" cy="${C0}" r="${R0}" fill="${SEA}"/><g clip-path="url(#c)">${d}</g>`;
    s += `<circle cx="${C0}" cy="${C0}" r="${Math.round((90 - 66.56) * k)}" fill="none" stroke="#5C9CC9" stroke-width="2.5" stroke-dasharray="8 7"/><circle cx="${C0}" cy="${C0}" r="${R0}" fill="none" stroke="#8A98A5" stroke-width="2"/>`;
    s += trace(v, [[6, 62], [14, 68], [24, 72], [40, 72.5], [54, 72.5], [62, 77], [80, 76.5], [104, 78.4], [125, 75], [142, 74], [160, 71.5], [178, 70.2], [190, 66.2], [186, 61]], '#B0463B', '', 5) + trace(v, [[-50, 60], [-58, 66], [-66, 72.5], [-80, 74.2], [-95, 74.4], [-105, 73.8], [-116, 73.4], [-126, 71.4], [-140, 70.6], [-157, 71.9], [-167, 68.5], [-170, 63]], '#8D2F86', '10 7', 5);
    s += [[70, 71.2], [-148.5, 70], [22, 71.4]].map((q) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="9" fill="#D98A1F" stroke="#fff" stroke-width="2.5"/>`; }).join('') + `<circle cx="${C0}" cy="${C0}" r="5" fill="${INK}"/>`;
    s += label(C0 + 8, C0 + 26, 'Pôle Nord', 'middle', 21, 600) + label(...P([100, 63]), 'RUSSIE', 'middle', 25, 700) + label(...P([-108, 62]), 'CANADA', 'middle', 25, 700) + label(...P([-41, 73]), 'GROENLAND', 'middle', 21, 700) + label(...P([-152, 62.5]), 'ALASKA', 'middle', 21, 700) + label(...P([10, 58]), 'NORVÈGE', 'middle', 21, 700);
    const [yx, yy] = P([70, 71.2]); s += label(yx + 14, yy + 8, 'Yamal', 'start', 21, 600);
    save('arctique', doc(640, 640, s));
}());
(function () {
    const v = view(FR_BOX, 0.8);
    let s = `<rect width="${W}" height="${v.h + 120}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/>` + `<path d="${frDeps.map((f) => depPath(v, f)).join('')}" fill="#DCE8D2" stroke="#DCE8D2"/>`;
    const G = '#2F8570';
    s += dots(v, [['Vanoise', [6.85, 45.38], 'end', -10, -2, G], ['Écrins', [6.33, 44.87], 'end', -10, 8, G], ['Mercantour', [7.05, 44.15], 'end', -10, 0, G], ['Calanques', [5.45, 43.21], 'end', -10, 12, G], ['Port-Cros', [6.4, 43], 'start', 10, 16, G], ['Cévennes', [3.6, 44.25], 'end', -10, 7, G], ['Pyrénées', [-0.1, 42.85], 'start', 4, -12, G], ['Forêts', [5.05, 47.9], 'end', -10, 7, G]]);
    s += `<path d="M0 ${v.h}H640V${v.h + 120}H0Z" fill="#fff"/>` + ['Guadeloupe', 'Guyane', 'La Réunion'].map((n, i) => `<circle cx="${36 + i * 208}" cy="${v.h + 76}" r="7" fill="${G}"/>` + label(52 + i * 208, v.h + 84, n, 'start', 23, 700)).join('') + label(24, v.h + 38, 'Et trois outre-mer :', 'start', 22, 500);
    save('parcs', doc(W, v.h + 120, s));
}());
(function () {
    const v = view(FR_BOX, 0.8), lim = [12.5, 15, 17.5, 20];
    let s = `<rect width="${W}" height="${v.h}" fill="#EEF3F6"/>` + frDeps.map((f) => { const n = data.pauvrete_departements[f.properties.id]; return `<path d="${depPath(v, f)}" fill="${RAMPS.orange[lim.filter((l) => n >= l).length]}" stroke="#fff" stroke-width="1"/>`; }).join('');
    s += label(...v.P([2.9, 49.85]), 'Seine-Saint-Denis', 'start', 21, 700) + `<path d="M${v.P([2.5, 48.95]).map(Math.round).join(' ')}L${v.P([3.1, 49.72]).map(Math.round).join(' ')}" stroke="${INK}" stroke-width="2.5"/>` + label(...v.P([-2.25, 46.7]), 'Vendée', 'end', 21, 700);
    save('pauvrete', doc(W, v.h, s));
}());
save('destinations', worldBase(() => '#DDE3E8', (P) => {
    const L = [['France', [1, 47], 102, 'end', -30, -8], ['Espagne', [-4, 39], 97, 'end', -28, 20], ['États-Unis', [-98, 39], 68, 'middle', 0, -32], ['Turquie', [35, 39], 62, 'start', 28, 0], ['Italie', [13, 42], 61, 'middle', 14, 48], ['Mexique', [-102, 23], 48, 'middle', 0, 42], ['Japon', [139, 37], 43, 'middle', -6, 42]];
    return L.map(([, q, n]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="${Math.round(Math.sqrt(n) * 2.4)}" fill="#2F70AB" fill-opacity="0.78" stroke="#fff" stroke-width="2"/>`; }).join('') + L.map(([n, q, , a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a, 21, 700); }).join('');
}));
(function () {
    const v = view(FR_BOX, 0.8), R1 = '#B0463B', Q = '#2F70AB', pa = [2.35, 48.86], ly = [4.84, 45.76];
    let s = `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${LAND}"/><path d="${frDeps.map((f) => depPath(v, f)).join('')}" fill="#F6EFDD" stroke="#D9CDB5" stroke-width="0.8"/>`;
    s += [[pa, [2.7, 49.8], [3.06, 50.63]], [[3.06, 50.63], [1.85, 50.95]], [pa, [4.03, 49.2], [6.2, 48.95], [7.75, 48.58]], [pa, [3.6, 47.9], [4.4, 46.6], ly], [ly, [4.9, 44.9], [4.8, 43.95], [5.37, 43.3]], [[4.7, 43.85], [3.88, 43.6]], [pa, [1.2, 48.2], [0.2, 48], [-1.67, 48.11]], [[1.4, 48.1], [0.69, 47.4], [0.34, 46.58], [-0.58, 44.84]], [[5.2, 47.3], [6.02, 47.24], [7.1, 47.65]]].map((l) => trace(v, l, R1, '', 6)).join('');
    s += trace(v, [[-0.58, 44.84], [0.6, 44.2], [1.44, 43.6]], Q, '4 10', 6) + trace(v, [ly, [6.1, 45.4], [7.69, 45.07]], Q, '4 10', 6);
    s += dots(v, [['Paris', pa, 'end', -11, -8], ['Lille', [3.06, 50.63], 'start', 11, 4], ['Strasbourg', [7.75, 48.58], 'end', 10, 30], ['Lyon', ly, 'end', -11, 8], ['Marseille', [5.37, 43.3], 'middle', 18, 28], ['Montpellier', [3.88, 43.6], 'middle', -10, 28], ['Rennes', [-1.67, 48.11], 'middle', 0, 28], ['Bordeaux', [-0.58, 44.84], 'end', -10, 8], ['Toulouse', [1.44, 43.6], 'end', -11, 14], ['Turin', [7.69, 45.07], 'middle', 0, 28]]);
    save('lgv', doc(W, v.h, s));
}());
map('afrique-australe', [8.5, 51.5, -36, -3], [zone(['ZAF', 'NAM', 'BWA', 'ZWE', 'ZMB', 'AGO', 'MOZ', 'MWI', 'LSO', 'SWZ', 'MDG', 'TZA', 'COD'], '#E6D9B8', 1)], [], (v) => {
    const M = '#D98A1F', C = '#2F70AB';
    const el = (q, rx, ry, c, o) => { const [x, y] = v.P(q).map(Math.round); return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" fill-opacity="${o}"/>`; };
    let s = borders(v, ['ZAF', 'NAM', 'BWA', 'ZWE', 'ZMB', 'AGO', 'MOZ', 'MWI', 'LSO', 'SWZ', 'MDG', 'TZA', 'COD'], '#fff', 2);
    s += fleuve(v, 'Zambèze', 4) + fleuve(v, 'Orange', 4) + el([23.5, -18], 58, 34, '#2F8570', 0.5) + el([27, -11.8], 34, 18, M, 0.85) + el([28, -25.2], 34, 24, M, 0.85) + el([24.8, -28.6], 13, 11, M, 0.85) + el([24.6, -21.4], 13, 9, M, 0.85) + el([30, -19.6], 13, 20, M, 0.85) + el([20.4, -9.4], 13, 10, M, 0.85);
    s += trace(v, [[27, -11.6], [23.5, -10.8], [17, -12.3], [13.55, -12.36]], C, '', 5) + trace(v, [[28.05, -26.2], [30.5, -25.6], [32.57, -25.97]], C, '', 5) + trace(v, [[28.05, -26.2], [30, -28.4], [31.03, -29.85]], C, '', 5) + trace(v, [[28.5, -13], [33, -9.2], [39.2, -6.8]], C, '', 5);
    s += dots(v, [['Johannesburg', [28.05, -26.2], 'end', -14, 6], ['Le Cap', [18.42, -33.93], 'start', 11, 12], ['Durban', [31.03, -29.85], 'start', 11, 8], ['Maputo', [32.57, -25.97], 'start', 11, 8], ['Luanda', [13.23, -8.84], 'start', 10, -4], ['Lobito', [13.55, -12.36], 'start', 6, 28], ['Dar es Salaam', [39.2, -6.8], 'middle', 6, -13], ['Lusaka', [28.28, -15.42], 'start', 11, 0], ['Harare', [31.05, -17.83], 'start', 11, 6], ['Windhoek', [17.08, -22.56], 'middle', 0, 28]]);
    return s + label(...v.P([46.8, -19.5]), 'Madagascar', 'middle', 21, 500);
}, 1.5);

// --- EMC ---
(function () {
    const N2 = [['Constitution', 'et bloc de constitutionnalité', '#4B1D47'], ['Traités internationaux', 'Union européenne, droits de l’homme', '#6B2A63'], ['Lois', 'votées par le Parlement', '#2F70AB'], ['Décrets', 'pris par le gouvernement', '#66A0D0'], ['Arrêtés', 'ministres, préfets, maires', '#A9CBE8']];
    let s = '<rect width="640" height="560" fill="#fff"/>';
    N2.forEach(([a, b, c], i) => { const w = 372 + i * 58, y = 14 + i * 108, f = i > 2 ? INK : '#fff'; s += `<path d="M${320 - w / 2 + 22} ${y}H${320 + w / 2 - 22}L${320 + w / 2} ${y + 98}H${320 - w / 2}Z" fill="${c}"/><g text-anchor="middle" fill="${f}"><text x="320" y="${y + 44}" font-size="26" font-weight="700">${esc(a)}</text><text x="320" y="${y + 74}" font-size="21" font-weight="500">${esc(b)}</text></g>`; });
    save('pyramide', doc(640, 560, s));
}());
(function () {
    let s = '<rect width="640" height="470" fill="#fff"/>';
    [['Qui parle ?', 'Un média, un inconnu, un compte tout neuf ?', '#2F70AB'], ['D’où vient l’image ?', 'Recherche inversée : date et lieu d’origine', '#2F8570'], ['Qui d’autre le dit ?', 'Cherche deux sources sans lien entre elles', '#B9611E'], ['Qu’est-ce que je ressens ?', 'En colère ou effrayé : attends avant de partager', '#8D2F86']].forEach(([a, b, c], i) => { const y = 14 + i * 114; s += `<rect x="12" y="${y}" width="616" height="98" rx="14" fill="${c}" fill-opacity="0.16"/><circle cx="60" cy="${y + 49}" r="31" fill="${c}"/><text x="60" y="${y + 60}" text-anchor="middle" font-size="31" font-weight="700" fill="#fff">${i + 1}</text>` + label(108, y + 42, a, 'start', 26, 700) + label(108, y + 74, b, 'start', 22, 500); });
    save('verifier', doc(640, 470, s));
}());
(function () {
    let s = '<rect width="640" height="640" fill="#fff"/>';
    const E2 = [['Le projet', 'route, usine, retenue d’eau', '#59626B'], ['L’étude d’impact', 'quels effets sur la nature ?', '#2F8570'], ['L’enquête publique', 'chacun peut donner son avis', '#B9611E'], ['La décision', 'le préfet autorise ou refuse', '#2F70AB'], ['Le recours', 'un juge peut tout annuler', '#8D2F86']];
    E2.forEach(([a, b, c], i) => { s += boite(80, 12 + i * 126, 480, 88, c, [a, b], 27) + (i < 4 ? fleche(320, 102 + i * 126, 320, 136 + i * 126) : ''); });
    save('decision', doc(640, 640, s));
}());

classe = '1re';
const surface = (v, body, fond = LAND) => `<rect width="${W}" height="${v.h}" fill="${SEA}"/><path d="${v.land}" fill="${fond}"/>` + body;
const FR_FOND = (v) => surface(v, `<path d="${frDeps.map((f) => depPath(v, f)).join('')}" fill="#F6EFDD" stroke="#D9CDB5" stroke-width="0.8"/>`, '#E9EDF0');
const nomPays = (v, liste, taille = 21, graisse = 600) => liste.map(([n, q]) => label(...v.P(q), n, 'middle', taille, graisse)).join('');

// --- Histoire ---
(function () {
    const Y = (a) => Math.round(24 + (a - 1789.4) * 23.5);
    const L = [[1789.4, 1792.7, 'Monarchie constitutionnelle', '1789-1792', '#2F70AB'], [1792.7, 1795.8, 'Convention', '1792-1795', '#B0463B'], [1795.8, 1799.85, 'Directoire', '1795-1799', '#D98A1F'], [1799.85, 1804.4, 'Consulat', '1799-1804', '#2F8570'], [1804.4, 1815.45, 'Empire', '1804-1815', '#6B2A63']];
    let s = `<rect width="640" height="${Y(1815.45) + 24}" fill="#fff"/>`;
    s += L.map(([a, b, n, d, c]) => `<rect x="110" y="${Y(a) + 1}" width="60" height="${Y(b) - Y(a) - 2}" fill="${c}"/>` + label(192, (Y(a) + Y(b)) / 2 - 3, n, 'start', 26, 700) + label(192, (Y(a) + Y(b)) / 2 + 24, d, 'start', 21, 500)).join('');
    s += [1790, 1795, 1800, 1805, 1810, 1815].map((a) => `<path d="M94 ${Y(a)}h16" stroke="${INK}" stroke-width="2.5"/>` + label(86, Y(a) + 8, String(a), 'end', 22, 600)).join('');
    save('regimes-1789-1815', doc(640, Y(1815.45) + 24, s));
}());
map('revolutions-1815-1848', [-10.5, 29.5, 35.6, 55], [],
    [['Naples', [14.25, 40.85], 'end', -10, 10, '#1F7A5C'], ['Cadix', [-6.29, 36.53], 'middle', 14, -13, '#1F7A5C'], ['Grèce', [22.4, 38.6], 'middle', 2, -13, '#1F7A5C'],
        ['Bruxelles', [4.35, 50.85], 'middle', 2, -14, '#D98A1F'], ['Varsovie', [21.01, 52.23], 'middle', 0, -14, '#D98A1F'], ['Paris', [2.0, 48.86], 'end', -10, 7, '#D98A1F'], ['', [2.8, 48.75], 'end', -10, 7, '#B0463B'],
        ['Palerme', [13.36, 38.12], 'end', -10, 12, '#B0463B'], ['Vienne', [16.37, 48.21], 'end', -8, -9, '#B0463B'], ['Berlin', [13.4, 52.52], 'end', -10, 7, '#B0463B'], ['Milan', [9.19, 45.46], 'end', -10, 4, '#B0463B'], ['Venise', [12.34, 45.44], 'middle', 6, -13, '#B0463B'], ['Budapest', [19.04, 47.5], 'start', 11, 7, '#B0463B'], ['Prague', [14.42, 50.08], 'end', -10, 4, '#B0463B'], ['Rome', [12.5, 41.9], 'start', 11, -2, '#B0463B']], null, 0.8);
(function () {
    const v = view(FR_BOX, 0.8), pa = [2.35, 48.86], ly = [4.84, 45.76], C = '#59626B';
    let s = FR_FOND(v);
    s += [[pa, [2.3, 49.9], [2.78, 50.29], [3.06, 50.63]], [pa, [3.4, 49.05], [4.36, 48.95], [6.18, 48.69], [7.75, 48.58]], [pa, [3.3, 47.95], [5.04, 47.32], [4.84, 46.78], ly, [4.83, 44.93], [4.8, 43.95], [5.37, 43.3]], [pa, [1.91, 47.9], [0.69, 47.39], [0.34, 46.58], [-0.58, 44.84]], [[0.69, 47.39], [-0.55, 47.47], [-1.55, 47.22]], [pa, [1.48, 48.45], [0.2, 48], [-1.68, 48.11], [-2.76, 48.51], [-4.49, 48.39]], [pa, [1.15, 49.02], [-0.37, 49.18], [-1.62, 49.64]], [pa, [1.1, 49.44], [0.11, 49.49]], [[-0.58, 44.84], [0.62, 44.2], [1.44, 43.6], [2.35, 43.21], [3.0, 43.18], [3.7, 43.4]]].map((l) => trace(v, l, '#fff', '', 8) + trace(v, l, C, '', 4.5)).join('');
    s += dots(v, [['Paris', pa, 'end', 6, -14, '#B0463B'], ['Lille', [3.06, 50.63], 'start', 11, 4], ['Strasbourg', [7.75, 48.58], 'end', 4, 30], ['Lyon', ly, 'start', 11, 8], ['Marseille', [5.37, 43.3], 'middle', 18, 28], ['Bordeaux', [-0.58, 44.84], 'end', -10, 8], ['Toulouse', [1.44, 43.6], 'end', -10, 16], ['Sète', [3.7, 43.4], 'middle', 4, -13], ['Nantes', [-1.55, 47.22], 'end', -9, 14], ['Brest', [-4.49, 48.39], 'middle', 10, 28], ['Cherbourg', [-1.62, 49.64], 'end', -11, 4], ['Le Havre', [0.11, 49.49], 'middle', -4, -13]]);
    save('rail-1870', doc(W, v.h, s));
}());
(function () {
    const v = view(FR_BOX, 0.8), G = '#2F70AB', B = '#B0463B';
    const nice = (f) => polys(f.geometry).map((p) => p[0]);
    let s = FR_FOND(v);
    const fill = (ids, c) => frDeps.filter((f) => ids.includes(f.properties.id)).map((f) => `<path d="${depPath(v, f)}" fill="${c}" fill-opacity="0.85" stroke="#fff" stroke-width="1"/>`).join('');
    s += fill(['73', '74'], G) + fill(['57', '67', '68'], B);
    // Le comté de Nice : la partie des Alpes-Maritimes à l'est du Var (limite simplifiée).
    const [vx] = v.P([7.13, 43.7]); s += `<clipPath id="var"><rect x="${Math.round(vx)}" y="0" width="200" height="${v.h}"/></clipPath><g clip-path="url(#var)">${frDeps.filter((f) => f.properties.id === '06').map((f) => `<path d="${nice(f).map(v.ring).join('')}" fill="${G}" fill-opacity="0.85"/>`).join('')}</g>`;
    s += dots(v, [['Paris', [2.35, 48.86], 'end', -10, 7], ['Sedan', [4.94, 49.7], 'end', -9, 0], ['Metz', [6.18, 49.12], 'middle', -12, -13], ['Strasbourg', [7.75, 48.58], 'end', -50, 12], ['Belfort', [6.86, 47.64], 'end', -10, 9], ['Chambéry', [5.92, 45.57], 'end', -10, 8], ['Nice', [7.27, 43.7], 'end', -14, 12]]);
    s += label(...v.P([8.6, 45.75]), 'Savoie', 'middle', 25, 700);
    save('france-1860-1871', doc(W, v.h, s));
}());
map('fachoda', [-19, 53, -35.5, 37.5], [], [['Dakar', [-17.44, 14.7], 'start', 8, -12], ['Djibouti', [43.15, 11.59], 'middle', 14, 30], ['Le Caire', [31.24, 30.04], 'end', -11, 0], ['Le Cap', [18.42, -33.93], 'start', 11, 10], ['Brazzaville', [15.28, -4.27], 'end', -10, 12], ['Fachoda', [32.1, 9.9], 'end', -14, 34, '#6B2A63']],
    (v) => fleuve(v, 'Nil', 4) + trace(v, [[-17.44, 14.7], [-8, 13], [0, 14], [13, 13], [22, 10], [32.1, 9.9], [38, 10], [43.15, 11.59]], '#2F70AB', '', 8) + trace(v, [[31.24, 30.04], [32.5, 24], [31, 19], [32.5, 15.6], [32.1, 9.9], [31.6, 4], [31, -2], [30.5, -9], [28, -16], [28, -25], [18.42, -33.93]], '#B0463B', '', 8), 1);
map('fronts-1914-1918', [-6.5, 47, 35.5, 60], [], [],
    (v) => {
        const F = '#B0463B', B = '#2F70AB';
        let s = [[[2.72, 51.15], [2.9, 50.7], [2.8, 50.1], [2.95, 49.5], [3.9, 49.25], [5.35, 49.2], [6.0, 48.85], [7.1, 48.1], [7.1, 47.45]], [[24, 57.05], [26.4, 56], [26.5, 54.5], [26.1, 52.3], [25.3, 50.5], [24.8, 49], [25.8, 47.6], [26.7, 46], [27.6, 45.4], [29.7, 45.1]], [[10.5, 46.5], [11, 45.85], [12.2, 46.6], [13.5, 46.3], [13.75, 45.75]], [[19.4, 40.5], [20.8, 40.9], [22, 41.15], [23.7, 40.8]], [[37.6, 41], [39.6, 39.7], [41.5, 38.7], [43, 38.2]]].map((l) => trace(v, l, '#fff', '', 11) + trace(v, l, F, '', 7)).join('');
        s += dots(v, [['Marne', [3.6, 48.95], 'end', -6, 26, B], ['Verdun', [5.4, 49.16], 'start', 12, 2, B], ['Somme', [2.7, 49.97], 'end', -10, 2, B], ['Tannenberg', [20.2, 53.5], 'middle', -6, 30, B], ['Caporetto', [13.55, 46.25], 'middle', 12, -15, B], ['Dardanelles', [26.3, 40.2], 'end', -8, 26, B], ['Sarikamich', [42.6, 40.33], 'middle', -14, -15, B]]);
        return s + label(...v.P([28.6, 54]), 'Front de l’Est', 'start', 23, 700) + label(...v.P([1.5, 52.9]), 'Front de l’Ouest', 'middle', 23, 700) + label(...v.P([42, 36.9]), 'Caucase', 'middle', 23, 700) + label(...v.P([19.6, 42.6]), 'Balkans', 'middle', 23, 700) + label(...v.P([10.2, 43.9]), 'Italie', 'middle', 23, 700);
    }, 0.8);
map('genocide-armeniens', [26.5, 45.5, 33, 43], [], [],
    (v) => {
        const C = '#B0463B', al = [37.16, 36.2], dz = [40.14, 35.34];
        let s = borders(v, ['TUR', 'SYR', 'IRQ', 'ARM', 'GEO', 'IRN'], '#CBBE9F', 1.4) + fleuve(v, 'Euphrate', 4);
        s += [[[28.98, 41.01], [30.5, 39.8], [32.5, 37.9], [35.3, 37], al], [[32.86, 39.93], [32.5, 37.9]], [[41.27, 39.9], [39.5, 39.75], [38.3, 38.35], al], [[39.72, 41], [39.5, 39.75]], [[37.02, 39.75], [38.3, 38.35]], [[43.38, 38.5], [40.22, 37.91], [38.8, 37.15], al]].map((l) => trace(v, l, C, '', 5)).join('') + arrow(v, al, dz, C, 14, 10);
        s += dots(v, [['Constantinople', [28.98, 41.01], 'middle', 26, -14], ['Angora', [32.86, 39.93], 'middle', 0, -14], ['Trébizonde', [39.72, 41], 'middle', 0, -14], ['Erzurum', [41.27, 39.9], 'middle', 10, -14], ['Sivas', [37.02, 39.75], 'middle', -6, -14], ['Van', [43.38, 38.5], 'middle', 6, -14], ['Diyarbakir', [40.22, 37.91], 'start', 10, 24], ['Kharpout', [39.25, 38.68], 'start', 10, 4], ['Alep', al, 'end', -11, 12, '#6B2A63'], ['Deir ez-Zor', dz, 'middle', 10, 34, '#6B2A63']]);
        return s + label(...v.P([39.2, 33.5]), 'Désert de Syrie', 'middle', 22, 500);
    }, 0.8);
map('europe-apres-1918', [-10, 46, 34.5, 66], [{ rings: rings('allemand', 1914, (z, i) => i === 0), color: '#59626B', opacity: 0.6 }, { rings: rings('austro-hongrois', 1914), color: '#D98A1F', opacity: 0.65 }, { rings: rings('russe', 1895), color: '#1F7A5C', opacity: 0.5 }, { rings: rings('ottoman', 1914), color: '#8D2F86', opacity: 0.55 }], [],
    (v) => nomPays(v, [['Finlande', [26, 63]], ['Estonie', [25.8, 58.6]], ['Lettonie', [25.4, 56.7]], ['Lituanie', [23.9, 54.9]], ['Pologne', [20.5, 52]], ['Tchécoslovaquie', [17.8, 49.3]], ['Autriche', [11.6, 47.4]], ['Hongrie', [20.8, 46.7]], ['Yougoslavie', [18.8, 43.8]], ['Turquie', [33.5, 38.9]]], 21, 700)
        + nomPays(v, [['Allemagne', [9.8, 51.6]], ['URSS', [38, 55]], ['Roumanie', [26.6, 44.8]]], 21, 500), 0.8);

// --- Géographie ---
map('megalopole', [-80.6, -68.4, 37.6, 44], [], [], (v) => {
    const us = read('assets/geo/admin1-us.json').geo.features, C = '#B0463B', K = [['Boston', [-71.06, 42.36], 5, 'middle', 0, -30], ['New York', [-74, 40.71], 20, 'end', -46, -4], ['Philadelphie', [-75.16, 39.95], 6.3, 'end', -28, 4], ['Baltimore', [-76.61, 39.29], 2.8, 'end', -22, -2], ['Washington', [-77.04, 38.91], 6.4, 'end', -29, 22]];
    let s = us.map((f) => `<path d="${polys(f.geometry).map((p) => v.ring(p[0])).join('')}" fill="none" stroke="#CBBE9F" stroke-width="1.4"/>`).join('') + trace(v, K.map((k) => k[1]).flatMap((q, i) => (i === 1 ? [[-71.41, 41.82], [-72.92, 41.31], q] : [q])), C, '', 7);
    s += K.map(([, q, n]) => { const [x, y] = v.P(q).map(Math.round); return `<circle cx="${x}" cy="${y}" r="${Math.round(Math.sqrt(n) * 9)}" fill="${C}" fill-opacity="0.8" stroke="#fff" stroke-width="2.5"/>`; }).join('');
    s += K.map(([n, q, , a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 24, 700); }).join('');
    return s + label(...v.P([-70.6, 39.3]), 'Océan', 'middle', 23, 500) + label(...v.P([-70.6, 38.9]), 'Atlantique', 'middle', 23, 500) + label(...v.P([-78.3, 42.7]), 'ÉTATS-UNIS', 'middle', 23, 600);
}, 0.8);
(function () {
    let s = '<rect width="640" height="600" fill="#DCE7C3"/><path d="M60 240Q90 60 320 50T590 260Q610 450 420 540T110 470Q30 380 60 240Z" fill="#F1E3C8"/><path d="M640 130Q470 190 400 300T230 420T0 500" fill="none" stroke="#8FBEDB" stroke-width="26"/>';
    const t = (x, y, h, c = '#263746') => `<rect x="${x}" y="${y - h}" width="18" height="${h}" fill="${c}"/>`;
    s += '<ellipse cx="320" cy="262" rx="76" ry="52" fill="#E9AE6C"/><path d="M296 262v-34l12 -18l12 18v34zM324 262v-22h26v22z" fill="#8A4B2A"/>';
    s += '<ellipse cx="190" cy="196" rx="74" ry="50" fill="#C9D6E4"/>' + t(150, 206, 56) + t(172, 206, 78) + t(194, 206, 64) + t(216, 206, 44);
    s += '<ellipse cx="470" cy="330" rx="82" ry="52" fill="#D5C3DF"/>' + '<path d="M426 338v-30l18 12v-12l18 12v-12l18 12v-34h14v52z" fill="#6B2A63"/>';
    s += '<ellipse cx="500" cy="478" rx="86" ry="50" fill="#D3DADF"/><path d="M446 484L548 452" stroke="#59626B" stroke-width="14"/><path d="M470 456l34 12l14 -8l6 4l-12 10l10 22l-8 2l-14 -18l-16 6l-2 10l-5 1l-2 -14z" fill="#fff" stroke="#263746" stroke-width="1.5"/>';
    s += '<ellipse cx="452" cy="138" rx="72" ry="42" fill="#CBE3D8"/><path d="M424 146v-26h22v26zM452 146v-36h26v36z" fill="#2F8570"/>';
    s += '<ellipse cx="146" cy="352" rx="72" ry="44" fill="#F3CFC6"/>' + [[106, 352], [130, 346], [154, 354], [178, 346], [118, 372], [146, 374], [170, 372]].map(([x, y]) => `<rect x="${x}" y="${y - 14}" width="18" height="14" fill="#B0463B"/>`).join('');
    s += '<ellipse cx="300" cy="500" rx="74" ry="40" fill="#E4D7AE"/>' + [[250, 498], [270, 490], [288, 502], [306, 490], [324, 500], [262, 514], [300, 516], [338, 512]].map(([x, y]) => `<path d="M${x} ${y}h16v-10l-8 -4l-8 4z" fill="#8A7A4A"/>`).join('');
    s += label(320, 334, 'Centre historique', 'middle', 23, 700) + label(178, 108, 'Quartier d’affaires', 'middle', 23, 700) + label(470, 404, 'Friche reconvertie', 'middle', 23, 700) + label(496, 552, 'Aéroport et bureaux', 'middle', 23, 700) + label(474, 82, 'Technopôle', 'middle', 23, 700) + label(140, 420, 'Quartier populaire', 'middle', 23, 700) + label(236, 566, 'Quartier informel', 'middle', 23, 700) + label(318, 30, 'Banlieue aisée', 'middle', 23, 700);
    save('metropole-modele', doc(640, 600, s));
}());
(function () {
    const v = view(FR_BOX, 0.8);
    const G = '#B0463B', M = '#2F70AB';
    const L = [['Paris', [2.35, 48.86], 'end', -28, 10, '#6B2A63', 24], ['Lyon', [4.84, 45.76], 'start', 18, 4, G, 14], ['Marseille', [5.37, 43.3], 'end', -16, 14, G, 14], ['Lille', [3.06, 50.63], 'start', 18, 4, G, 14], ['Toulouse', [1.44, 43.6], 'middle', 0, 30, M, 9], ['Bordeaux', [-0.58, 44.84], 'end', -13, 8, M, 9], ['Nantes', [-1.55, 47.22], 'end', -13, 10, M, 9], ['Strasbourg', [7.75, 48.58], 'end', 8, 32, M, 9], ['Montpellier', [3.88, 43.61], 'middle', -10, -14, M, 9], ['Rennes', [-1.68, 48.11], 'middle', 0, -14, M, 9], ['Grenoble', [5.72, 45.19], 'middle', 14, 30, M, 9], ['Nice', [7.27, 43.7], 'middle', 0, -14, M, 9], ['Toulon', [5.93, 43.12], 'start', 13, 14, M, 9], ['Saint-Étienne', [4.39, 45.44], 'end', -8, 24, M, 9], ['Clermont-Fd', [3.08, 45.78], 'end', -12, 2, M, 9], ['Tours', [0.69, 47.39], 'middle', 0, 30, M, 9], ['Orléans', [1.91, 47.9], 'start', 12, 10, M, 9], ['Dijon', [5.04, 47.32], 'end', -12, 8, M, 9], ['Nancy', [6.18, 48.69], 'end', -12, 10, M, 9], ['Metz', [6.18, 49.12], 'middle', 0, -14, M, 9], ['Rouen', [1.1, 49.44], 'middle', -4, -14, M, 9], ['Brest', [-4.49, 48.39], 'middle', 12, 30, M, 9]];
    const s = FR_FOND(v) + L.map(([, q, , , , c, r]) => { const [x, y] = v.P(q).map(Math.round); return bulle(x, y, r, c); }).join('') + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a); }).join('');
    save('france-metropoles', doc(W, v.h, s));
}());
(function () {
    const E = [['Recherche', 100], ['Marque', 175], ['Pièces', 268], ['Assemblage', 330], ['Transport', 262], ['Vente', 170], ['Services', 100]], X = (i) => 78 + i * 81, c = ['#2F70AB', '#2F70AB', '#D98A1F', '#B0463B', '#D98A1F', '#2F70AB', '#2F70AB'];
    let s = '<rect width="640" height="480" fill="#fff"/><path d="M34 40V400H622" fill="none" stroke="#59626B" stroke-width="3"/><path d="M34 26l-8 18h16zM636 400l-18 -8v16z" fill="#59626B"/>';
    s += `<path d="M${X(0)} 100C${X(1)} 190 ${X(1.6)} 330 ${X(3)} 330S${X(5)} 190 ${X(6)} 100" fill="none" stroke="#6B2A63" stroke-width="8" stroke-linecap="round"/>`;
    s += [[0, 100], [1, 209], [2, 303], [3, 330], [4, 303], [5, 209], [6, 100]].map(([i, y]) => bulle(X(i), y, 13, c[i])).join('');
    s += label(X(0) + 22, 92, 'Recherche', 'start', 23, 700) + label(X(1) + 24, 208, 'Marque', 'start', 23, 700) + label(X(2) - 16, 326, 'Pièces', 'end', 23, 700) + label(X(3), 368, 'Assemblage', 'middle', 25, 700) + label(X(4) + 16, 326, 'Transport', 'start', 23, 700) + label(X(5) - 24, 208, 'Vente', 'end', 23, 700) + label(X(6) - 22, 92, 'Services', 'end', 23, 700);
    s += label(48, 36, 'Valeur ajoutée', 'start', 22, 500) + label(330, 440, 'Étapes de la production, du début à la fin', 'middle', 22, 500);
    save('chaine-valeur', doc(640, 480, s));
}());
save('ports-2025', worldBase(() => '#DDE3E8', (P) => {
    const L = [['Shanghai', [121.8, 31.2], 55.1], ['Singapour', [103.8, 1.3], 44.7], ['Ningbo', [122, 29.2], 43.9], ['Shenzhen', [114, 22.5], 35.4], ['Qingdao', [120.4, 36.1], 32.9], ['Busan', [129, 35.1], 24.9], ['Los Angeles', [-118.2, 33.7], 10.2], ['Haropa', [0.1, 49.5], 3.2]];
    const T = [['Suez', [32.5, 30], 'middle', 0, -14], ['Panama', [-79.7, 9.1], 'end', -12, 8], ['Gibraltar', [-5.5, 36], 'end', -12, 8], ['Malacca', [99, 4.5], 'end', -12, 2]];
    let s = L.map(([, q, n]) => { const [x, y] = P(q); return `<circle cx="${x}" cy="${y}" r="${Math.max(5, Math.round(Math.sqrt(n) * 2.2))}" fill="#2F70AB" fill-opacity="0.72" stroke="#fff" stroke-width="1.8"/>`; }).join('');
    s += T.map(([, q]) => { const [x, y] = P(q); return `<path d="M${x} ${y - 10}l10 10l-10 10l-10 -10z" fill="#B0463B" stroke="#fff" stroke-width="2"/>`; }).join('');
    const N = [['Shanghai', [121.8, 31.2], 'middle', 0, -36], ['Singapour', [103.8, 1.3], 'middle', 14, 36], ['Le Havre', [0.1, 49.5], 'middle', -6, -12], ['Los Angeles', [-118.2, 33.7], 'middle', 10, -14]];
    return s + N.concat(T).map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a, 21, 700); }).join('');
}));
map('airbus', [-9.5, 14.5, 36, 56], [zone(['FRA', 'DEU', 'GBR', 'ESP'], '#E6D9B8', 1)], [], (v) => {
    const T = [1.36, 43.63], C = '#2F70AB';
    const L = [['Broughton : ailes', [-2.98, 53.17], 'middle', -10, -15, 20], ['Hambourg', [9.84, 53.54], 'middle', 4, -15, -30], ['Brême', [8.8, 53.05], 'end', -11, 10, -24], ['Nantes', [-1.6, 47.16], 'end', -11, 12, 16], ['Saint-Nazaire', [-2.2, 47.31], 'end', -10, -8, 26], ['Getafe', [-3.73, 40.3], 'middle', 0, 30, -16]];
    let s = borders(v, ['FRA', 'DEU', 'GBR', 'ESP'], '#fff', 2) + L.map(([, q, , , , b]) => arrow(v, q, T, C, b, 5)).join('') + dots(v, L.map((l) => [l[0], l[1], l[2], l[3], l[4]]));
    const [x, y] = v.P(T).map(Math.round); s += bulle(x, y, 14, '#B0463B') + label(x + 20, y + 22, 'Toulouse', 'start', 27, 700);
    return s + label(...v.P([11.9, 51.2]), 'Allemagne', 'middle', 21, 500) + label(...v.P([3.6, 47.8]), 'France', 'middle', 21, 500) + label(...v.P([-5.2, 38.2]), 'Espagne', 'middle', 21, 500);
}, 0.8);
world('agriculture-emploi', 'agriculture', [5, 15, 30, 50], 'vert');
(function () {
    const eclair = (x, y) => `<path d="M${x} ${y - 20}l-14 22h11l-6 20l20 -26h-12l8 -16z" fill="#B0463B" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>`;
    const maison = (x, y) => `<rect x="${x}" y="${y}" width="30" height="22" fill="#fff" stroke="#7A5A34" stroke-width="2"/><path d="M${x - 5} ${y}l20 -16l20 16z" fill="#A85B32"/>`;
    const arbre = (x, y) => `<path d="M${x} ${y - 34}l17 34h-34z" fill="#2F6B45"/><rect x="${x - 3}" y="${y}" width="6" height="9" fill="#6B4A2B"/>`;
    const eolienne = (x, y) => `<path d="M${x} ${y}v-74" stroke="#8B95A1" stroke-width="6"/><path d="M${x} ${y - 74}l0 -36M${x} ${y - 74}l31 18M${x} ${y - 74}l-31 18" stroke="#59626B" stroke-width="6" stroke-linecap="round"/>`;
    let s = '<rect width="640" height="600" fill="#DCE7C3"/><path d="M0 0H640V150Q480 190 330 150T0 160Z" fill="#C3D6A4"/>';
    s += Array.from({ length: 9 }, (_, i) => `<rect x="${206 + i * 26}" y="232" width="22" height="128" fill="${['#C9A23C', '#D9BB62', '#B7CB82'][i % 3]}"/>`).join('');
    s += [[24, 96], [60, 78], [98, 100], [136, 76], [172, 98]].map(([x, y]) => arbre(x, y)).join('') + eolienne(400, 146) + eolienne(476, 132) + eolienne(552, 146);
    s += [[34, 246], [86, 232], [138, 250], [30, 300], [84, 292], [136, 306]].map(([x, y]) => maison(x, y)).join('');
    s += '<path d="M500 230l116 8l-6 78l-118 -10z" fill="#5C9CC9" stroke="#59626B" stroke-width="6"/>';
    s += '<path d="M0 420Q200 392 330 420T640 410" fill="none" stroke="#8B95A1" stroke-width="20"/><path d="M0 420Q200 392 330 420T640 410" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="14 10"/>';
    s += '<rect x="60" y="462" width="190" height="66" fill="#B9BEC4" stroke="#59626B" stroke-width="3"/><path d="M60 462l24 -16h190l-24 16z" fill="#8B95A1"/><path d="M80 528v-36h32v36zM132 528v-36h32v36zM184 528v-36h32v36z" fill="#59626B"/>';
    s += [[420, 510], [474, 524], [528, 508]].map(([x, y]) => `<path d="M${x} ${y}l26 -42l26 42z" fill="#D98A1F" stroke="#fff" stroke-width="2"/>`).join('');
    s += [[192, 262], [474, 268], [380, 206], [300, 392]].map(([x, y]) => eclair(x, y)).join('');
    s += label(100, 136, 'Zone protégée', 'middle', 23, 700) + label(476, 186, 'Éoliennes', 'middle', 23, 700) + label(98, 356, 'Lotissement', 'middle', 23, 700) + label(322, 306, 'Champs', 'middle', 27, 700) + label(556, 350, 'Réserve d’eau', 'middle', 23, 700) + label(156, 562, 'Entrepôt', 'middle', 23, 700) + label(500, 562, 'Camping', 'middle', 23, 700);
    save('conflits-usages', doc(640, 600, s));
}());
const CN = read('assets/geo/admin1-cn.json').geo.features, CN_BOX = [73, 136, 17.5, 54];
const provinces = (v, fillOf) => CN.map((f) => `<path d="${polys(f.geometry).map((p) => v.ring(p[0])).join('')}" fill="${fillOf(f.properties.id)}" stroke="#fff" stroke-width="1"/>`).join('');
(function () {
    const v = view(CN_BOX, 1), lim = [65000, 80000, 100000, 140000], n = data.pib_provinces_chine;
    let s = surface(v, provinces(v, (id) => RAMPS.violet[lim.filter((l) => n[id] >= l).length]), '#E9EDF0');
    s += dots(v, [['Pékin', [116.4, 39.9], 'end', -10, -4], ['Shanghai', [121.47, 31.23], 'start', 8, -8], ['Canton', [113.26, 23.13], 'middle', 0, 30], ['Chongqing', [106.55, 29.56], 'middle', 0, 28]]);
    s += label(...v.P([87, 31.6]), 'Tibet', 'middle', 21, 500) + label(...v.P([85, 41.5]), 'Xinjiang', 'middle', 21, 500) + label(...v.P([101.5, 38.2]), 'Gansu', 'middle', 21, 500) + label(...v.P([111, 42.6]), 'Mongolie-Int.', 'middle', 21, 500);
    save('chine-richesse', doc(W, v.h, s));
}());
map('chine-eau', [96, 124.5, 25.5, 43], [], [], (v) => {
    const T = '#B0463B';
    let s = `<path d="${v.ring([[96, 34], [104, 34.2], [112, 33.6], [118, 33], [121.5, 33], [126, 33], [126, 46], [93, 46], [93, 34]])}" fill="#E3B873" fill-opacity="0.4" clip-path="url(#t)"/>`;
    s += fleuve(v, 'Yangzi Jiang (fleuve Bleu)', 7) + fleuve(v, 'Fleuve Jaune (Huang He)', 5);
    s += [[[111.5, 32.7], [113.2, 33.8], [113.6, 34.9], [114.4, 36.6], [114.6, 38], [116.3, 39.8]], [[119.4, 32.4], [118.9, 33.6], [117.6, 34.6], [116.6, 35.6], [116.1, 36.5], [116.6, 38], [117.2, 39.1]]].map((l) => trace(v, l, '#fff', '', 10) + trace(v, l, T, '', 6.5)).join('');
    s += dots(v, [['Pékin', [116.4, 39.9], 'end', -11, -2], ['Tianjin', [117.2, 39.12], 'start', 12, 8], ['Danjiangkou', [111.5, 32.6], 'end', -11, 4], ['Shanghai', [121.47, 31.23], 'end', -10, 24], ['Wuhan', [114.3, 30.6], 'middle', 0, 30], ['Chongqing', [106.55, 29.56], 'middle', -6, 32]]);
    return s + label(...v.P([103, 40.6]), 'Nord sec', 'middle', 27, 700) + label(...v.P([111, 27]), 'Sud humide', 'middle', 27, 700) + label(...v.P([105.6, 37]), 'Fleuve Jaune', 'middle', 21, 500) + label(...v.P([101.5, 28.4]), 'Yangzi', 'middle', 21, 500);
}, 0.8);
(function () {
    const v = view(CN_BOX, 1), G = '#B0463B', S = '#8D2F86';
    const el = (q, rx, ry) => { const [x, y] = v.P(q).map(Math.round); return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${G}" fill-opacity="0.8" stroke="#fff" stroke-width="2.5"/>`; };
    const est = ['BJ', 'TJ', 'HE', 'SD', 'JS', 'SH', 'ZJ', 'FJ', 'GD', 'HI', 'LN'], ouest = ['XJ', 'XZ', 'QH', 'GS', 'NX', 'NM'];
    let s = surface(v, provinces(v, (id) => (est.includes(id) ? '#E9B98C' : ouest.includes(id) ? '#F3ECDD' : '#F1D9B8')), '#E9EDF0');
    s += trace(v, [[121.4, 31.6], [118.8, 32.05], [116.5, 30.4], [114.3, 30.6], [111.3, 30.6], [106.55, 29.56]], '#2F70AB', '', 9);
    s += trace(v, [[106.55, 29.56], [104.1, 30.7], [106, 34.4], [103.8, 36.06], [95, 40.4], [87.6, 43.8], [80.4, 44.2], [74, 45]], S, '3 10', 6);
    s += el([117, 39.4], 24, 20) + el([120.6, 31.4], 24, 19) + el([113.7, 22.8], 24, 17);
    s += dots(v, [['Wuhan', [114.3, 30.6], 'middle', 0, 30], ['Chongqing', [106.55, 29.56], 'middle', -4, 30], ['Ürümqi', [87.6, 43.8], 'middle', 0, 30], ['Lanzhou', [103.8, 36.06], 'end', -11, 6], ['Harbin', [126.6, 45.8], 'middle', 0, -13]]);
    s += label(...v.P([112.8, 40.6]), 'Pékin', 'middle', 24, 700) + label(...v.P([126.6, 32.5]), 'Shanghai', 'middle', 24, 700) + label(...v.P([113.7, 19.2]), 'Canton-Hong Kong', 'middle', 24, 700) + label(...v.P([88, 32.5]), 'Ouest peu peuplé', 'middle', 23, 600) + label(...v.P([81.5, 47.6]), 'vers l’Europe', 'middle', 21, 500);
    save('chine-organisation', doc(W, v.h, s));
}());

// ===== Terminale =====
classe = 'Tle';
(function () {
    const R1 = '#B0463B', B = '#2F70AB';
    let s = '<rect width="640" height="640" fill="#fff"/>';
    s += boite(150, 14, 340, 62, R1, ['Krach de Wall Street', 'octobre 1929']);
    s += boite(330, 150, 290, 66, R1, ['Banques en faillite']) + boite(330, 290, 290, 66, R1, ['Moins de crédit']) + boite(330, 430, 290, 66, R1, ['Usines fermées', 'et licenciements']);
    s += boite(20, 430, 250, 66, R1, ['Moins d’achats']) + boite(20, 290, 250, 66, R1, ['Les prix baissent']);
    s += fleche(400, 80, 460, 146) + fleche(475, 220, 475, 286) + fleche(475, 360, 475, 426) + fleche(326, 463, 276, 463) + fleche(145, 426, 145, 360) + fleche(150, 286, 326, 192);
    s += boite(20, 556, 285, 70, B, ['Capitaux retirés', 'd’Europe']) + boite(335, 556, 285, 70, B, ['Droits de douane', 'plus élevés']) + label(320, 538, 'La crise passe les frontières', 'middle', 23, 700);
    save('crise-mecanisme', doc(640, 640, s));
}());
(function () {
    const A = '#2F70AB', S = '#B0463B', v = view([-9.5, 34, 36, 58.5]);
    let s = surface(v, '') + borders(v, ['FRA', 'DEU', 'ITA', 'POL', 'ESP', 'BLR', 'UKR', 'CZE', 'AUT'], '#D9CDB5', 1.5);
    s += arrow(v, [-1.3, 50.6], [1.9, 48.6], A, 10, 9) + arrow(v, [8.2, 41.6], [5.6, 44.6], A, -14, 9) + arrow(v, [14.6, 40.6], [11.4, 44], A, 8, 9);
    s += arrow(v, [32.2, 54.7], [28.2, 53.9], S, 6, 10) + arrow(v, [31, 52.4], [27.4, 53.3], S, -8, 10) + arrow(v, [26.6, 53.4], [22, 52.4], S, 8, 10) + arrow(v, [30.5, 48], [26.4, 44.9], S, -10, 9);
    s += dots(v, [['Normandie', [-0.6, 49.35], 'end', -10, 12], ['Paris', [2.35, 48.86], 'middle', 14, 30], ['Provence', [6.5, 43.2], 'end', -8, 26], ['Rome', [12.5, 41.9], 'start', 12, 8], ['Minsk', [27.56, 53.9], 'middle', 0, -15], ['Varsovie', [21, 52.2], 'middle', -6, 30], ['Berlin', [13.4, 52.52], 'middle', 0, -14], ['Bucarest', [26.1, 44.43], 'end', -12, 8]]);
    s += label(...v.P([0.2, 51.9]), '6 juin', 'middle', 22, 700) + label(...v.P([9.3, 40.4]), '15 août', 'middle', 22, 700) + label(...v.P([29.4, 56.2]), '22 juin', 'middle', 22, 700);
    save('fronts-1944', doc(W, v.h, s));
}());
(function () {
    const v = view([5, 31, 41, 60]), C = '#B0463B';
    let s = surface(v, ['POL', 'HUN', 'CZE', 'SVK', 'BGR', 'ROU', 'EST', 'LVA', 'LTU'].map((id) => `<path d="${country(id).map(v.ring).join('')}" fill="${['EST', 'LVA', 'LTU'].includes(id) ? '#CDB2DF' : '#EFB3A8'}" stroke="#fff" stroke-width="2"/>`).join('')
        + read('assets/geo/admin1-de.json').geo.features.filter((f) => ['BB', 'BE', 'MV', 'SN', 'ST', 'TH'].includes(f.properties.id)).map((f) => `<path d="${polys(f.geometry).map((p) => v.ring(p[0])).join('')}" fill="#EFB3A8" stroke="#EFB3A8"/>`).join(''));
    s += trace(v, [[24.75, 59.44], [24.1, 56.95], [25.28, 54.69]], '#7D4FA3', '', 8);
    const L = [[1, 'Varsovie, juin', [21, 52.2], 'middle', 0, 38], [2, 'Budapest', [19.04, 47.5], 'middle', 10, 38], [3, 'Berlin, 9 nov.', [13.4, 52.52], 'middle', -10, -24], [4, 'Prague, nov.', [14.42, 50.09], 'middle', 8, 36], [5, 'Sofia, nov.', [23.3, 42.7], 'middle', -10, 36], [6, 'Bucarest, déc.', [26.1, 44.43], 'middle', -18, -24]];
    for (const [n, t, q, a, dx, dy] of L) { const [x, y] = v.P(q).map(Math.round); s += bulle(x, y, 16, C) + `<text x="${x}" y="${y + 8}" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">${n}</text>` + label(x + dx, y + dy, t, a, 22, 700); }
    save('revolutions-1989', doc(W, v.h, s + label(...v.P([21.8, 57.9]), 'Voie balte, août', 'middle', 22, 700)));
}());
(function () {
    const v = view([12.8, 23.6, 40.4, 47.2]), Cc = { SVN: '#A9D8C8', HRV: '#A9CBE8', BIH: '#EFB3A8', SRB: '#F5C28E', MNE: '#CDB2DF', MKD: '#E6D9B8' };
    const kosovo = geo.features.find((f) => f.properties.id === 'KOS');
    let s = surface(v, Object.keys(Cc).map((id) => `<path d="${country(id).map(v.ring).join('')}" fill="${Cc[id]}" stroke="#fff" stroke-width="2.5"/>`).join('') + (kosovo ? `<path d="${country(kosovo.properties.id).map(v.ring).join('')}" fill="#F9E1A8" stroke="#fff" stroke-width="2.5"/>` : ''));
    s += dots(v, [['Sarajevo', [18.41, 43.86], 'end', -10, 12], ['Srebrenica', [19.3, 44.1], 'end', -8, -14, '#B0463B'], ['Vukovar', [19, 45.35], 'middle', -8, -14, '#B0463B'], ['Belgrade', [20.46, 44.8], 'start', 10, 0]]);
    for (const [t, q] of [['Slovénie', [14.8, 46.2]], ['Croatie', [15.9, 45.35]], ['Bosnie-Herz.', [17.3, 44.62]], ['Serbie', [21.1, 43.85]], ['Monténégro', [18.8, 42.62]], ['Kosovo', [20.95, 42.55]], ['Macédoine du N.', [21.6, 41.5]]]) s += label(...v.P(q), t, 'middle', 22, 700);
    save('ex-yougoslavie', doc(W, v.h, s));
}());
save('detroits', worldBase(() => '#DDE3E8', (P) => {
    const R1 = '#B0463B', B = '#2F70AB';
    const L = [['Panama', [-79.7, 9.1], 'end', -12, 8, B], ['Gibraltar', [-5.5, 36], 'end', -12, 8, B], ['Bosphore', [29, 41.1], 'middle', 0, -15, B], ['Suez', [32.5, 30], 'end', -12, 12, R1], ['Bab el-Mandeb', [43.4, 12.6], 'middle', 6, 34, R1], ['Ormuz', [56.4, 26.5], 'start', 12, 8, R1], ['Malacca', [100.5, 3.5], 'middle', -6, 34, B], ['Béring', [-168.5, 65.8], 'start', 13, 10, B], ['Bonne-Espérance', [18.5, -34.8], 'middle', 26, 26, B]];
    return L.map(([, q, , , , c]) => { const [x, y] = P(q); return `<path d="M${x} ${y - 11}l11 11l-11 11l-11 -11z" fill="${c}" stroke="#fff" stroke-width="2"/>`; }).join('') + L.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a, 21, 700); }).join('');
}));
(function () {
    let s = '<rect width="640" height="470" fill="#EEF5FA"/><path d="M96 170H640V470H96Z" fill="#8FBEDB"/><path d="M96 170H236V470H96Z" fill="#3F7FB5"/><path d="M236 170H470V470H236Z" fill="#6BA6D3"/>';
    s += '<path d="M0 130H70L112 170L150 236L330 268L420 292L470 400L560 430H640V470H0Z" fill="#D9BE8C"/><path d="M0 130H70L112 170L96 186L0 176Z" fill="#8DAE6A"/>';
    for (const x of [236, 470]) s += `<path d="M${x} 96V430" stroke="#1F2933" stroke-width="2.5" stroke-dasharray="8 7"/>`;
    s += '<path d="M300 158h70l-10 16h-50zM326 158v-16h22v16z" fill="#263746"/><path d="M540 152h76l-10 22h-58zM556 152v-14h12v14zM574 152v-14h12v14zM592 152v-14h12v14z" fill="#B0463B"/>';
    s += label(48, 118, 'Côte', 'middle', 23, 700) + label(166, 40, 'Mer territoriale', 'middle', 23, 700) + label(166, 70, '12 milles', 'middle', 21, 500) + label(362, 40, 'ZEE', 'middle', 25, 700) + label(362, 70, '200 milles', 'middle', 21, 500) + label(556, 40, 'Haute mer', 'middle', 23, 700) + label(556, 70, 'à personne', 'middle', 21, 500);
    s += label(236, 330, 'Plateau continental', 'middle', 23, 700) + label(236, 358, '(jusqu’à 350 milles parfois)', 'middle', 21, 500) + label(548, 358, 'Grands fonds', 'middle', 23, 700);
    save('zones-mer', doc(640, 470, s));
}());
(function () {
    const v = view([97, 126, -1, 26.5]), C = '#B0463B';
    let s = surface(v, '', '#EFE6D2') + borders(v, ['CHN', 'VNM', 'LAO', 'KHM', 'THA', 'MYS', 'IDN', 'PHL', 'MMR', 'BRN'], '#C9BB9B', 1.6);
    s += trace(v, [[108.2, 17.2], [110.2, 14.6], [110.1, 11.2], [109.6, 7], [111.6, 3.8], [114.2, 5.1], [116.4, 7.6], [118.8, 10.8], [119.3, 14.8], [119.8, 18.2], [121.2, 21.2]], C, '16 13', 6);
    s += trace(v, [[98.5, 6], [101.2, 2.6], [104.3, 1.2], [106.5, 5], [111, 10.5], [114.5, 17], [118.6, 22.6], [122, 26.4]], '#59626B', '3 9', 5);
    s += dots(v, [['Hainan', [109.8, 19.2], 'end', -12, 4], ['Paracels', [112, 16.5], 'start', 10, -2, C], ['Spratleys', [114.2, 9.6], 'middle', 6, 32, C], ['Singapour', [103.8, 1.3], 'end', -10, 24], ['Manille', [121, 14.6], 'start', 9, 8]]);
    for (const [t, q] of [['CHINE', [110, 24.4]], ['Taïwan', [122.8, 23.6]], ['VIETNAM', [106.2, 12.9]], ['PHILIPPINES', [121.8, 11.4]], ['MALAISIE', [113.6, 2.3]], ['Brunei', [116.2, 4.6]], ['Malacca', [99.6, 3.3]]]) s += label(...v.P(q), t, 'middle', 22, 700);
    save('mer-chine', doc(W, v.h, s));
}());
(function () {
    const O = { '#2F70AB': 'USA CAN MEX', '#D98A1F': 'BRA ARG URY PRY BOL', '#1F7A5C': UE_IDS.join(' '), '#8D2F86': 'BEN CPV CIV GMB GHA GIN GNB LBR NGA SEN SLE TGO', '#B0463B': 'IDN MYS SGP THA PHL VNM LAO KHM MMR BRN TLS' };
    save('organisations', worldBase((id) => Object.keys(O).find((c) => O[c].split(' ').includes(id)) || '#DDE3E8', (P) => [['ACEUM', [-103, 44]], ['Mercosur', [-58, -22]], ['UE', [14, 49]], ['CEDEAO', [-6, -7]], ['ASEAN', [113, 12]]].map(([n, q]) => { const [x, y] = P(q); return label(x, y + 8, n, 'middle', 24, 700); }).join('')));
}());
(function () {
    const v = view([-24, 35, 34.5, 70.5]), hors = ['SWE', 'DNK', 'POL', 'CZE', 'HUN', 'ROU'], ass = ['NOR', 'ISL', 'CHE', 'LIE'], sans = ['IRL', 'CYP'];
    const p = (id, c) => `<path d="${country(id).map(v.ring).join('')}" fill="${c}" stroke="#fff" stroke-width="1.4"/>`;
    const has = (id) => geo.features.some((f) => f.properties.id === id);
    let s = surface(v, UE_IDS.map((id) => p(id, hors.includes(id) ? '#66A0D0' : sans.includes(id) ? '#8D2F86' : '#113F70')).join('') + ass.filter(has).map((id) => p(id, '#D98A1F')).join(''));
    for (const [t, q] of [['Irlande', [-11, 51.2]], ['Suisse', [8.2, 45.5]], ['Norvège', [6, 63.6]], ['Islande', [-18.6, 62.6]], ['Suède', [16, 61.5]], ['Pologne', [19.4, 52]], ['Roumanie', [25, 45.6]], ['Chypre', [30.6, 35.6]], ['France', [2.4, 47]]]) s += label(...v.P(q), t, 'middle', 21, 700);
    save('euro-schengen', doc(W, v.h, s));
}());
(function () {
    const v = view(FR_BOX, 0.8), C = '#B0463B';
    let s = FR_FOND(v);
    s += arrow(v, [5.9, 47.1], [7.6, 46.75], C, -8, 19) + arrow(v, [5.6, 48.75], [6.25, 49.75], C, -6, 13) + arrow(v, [7.1, 48.7], [8.6, 48.75], C, -6, 7) + arrow(v, [3.4, 50], [4.2, 50.75], C, 6, 7) + arrow(v, [6.6, 43.75], [7.75, 43.55], C, -8, 6);
    s += trace(v, [[-1.2, 43.1], [-1.9, 42.7]], C, '', 3) + trace(v, [[7, 44.7], [7.7, 44.8]], C, '', 3);
    for (const [t, q, a] of [['Suisse', [8, 46.15], 'middle'], ['Luxembourg', [7.1, 50.25], 'middle'], ['Allemagne', [8.25, 48.05], 'middle'], ['Belgique', [5.6, 50.95], 'middle'], ['Monaco', [8.2, 43], 'middle'], ['Italie', [8.6, 44.75], 'middle'], ['Espagne', [-2.4, 42.1], 'middle'], ['France', [2.4, 46.9], 'middle']]) s += label(...v.P(q), t, a, t === 'France' ? 27 : 23, 700);
    save('frontaliers', doc(W, v.h, s));
}());
(function () {
    const v = view(FR_BOX, 0.8), A = '#59626B', B = '#2F70AB', G = '#B0463B';
    let s = FR_FOND(v), PA = [2.35, 48.86];
    s += trace(v, [[3.06, 50.63], PA, [4.84, 45.76], [5.37, 43.3]], A, '', 13);
    for (const l of [[PA, [0.1, 49.5]], [PA, [7.75, 48.58]], [PA, [-1.55, 47.22]], [PA, [-0.58, 44.84], [1.44, 43.6]], [PA, [-1.68, 48.11]]]) s += trace(v, l, A, '', 6);
    s += arrow(v, [3.5, 50.75], [4.6, 51.25], B, 4, 7) + arrow(v, [8, 48.7], [9.4, 49.1], B, 4, 7) + arrow(v, [5.4, 45.9], [7.6, 46.5], B, -8, 7) + arrow(v, [5.6, 45.5], [8, 45], B, 6, 7) + arrow(v, [-0.9, 44.3], [-2.1, 42.7], B, 4, 7) + arrow(v, [-0.3, 49.7], [-2.4, 50.2], B, 4, 7) + arrow(v, [5.2, 43], [4.9, 41.6], B, 4, 7);
    const L = [['Paris', PA, 'end', -26, 34, 22], ['Lyon', [4.84, 45.76], 'end', -20, 6, 14], ['Marseille', [5.37, 43.3], 'start', 18, 12, 14], ['Lille', [3.06, 50.63], 'end', -16, 6, 12], ['Toulouse', [1.44, 43.6], 'middle', 0, 34, 12], ['Bordeaux', [-0.58, 44.84], 'start', 16, -8, 12], ['Nantes', [-1.55, 47.22], 'middle', 8, 34, 12], ['Strasbourg', [7.75, 48.58], 'middle', -14, 34, 12], ['Rennes', [-1.68, 48.11], 'middle', -16, -18, 10], ['Le Havre', [0.1, 49.5], 'middle', 26, -16, 10]];
    s += L.map(([, q, , , , r]) => { const [x, y] = v.P(q).map(Math.round); return bulle(x, y, r, G); }).join('') + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22, 700); }).join('');
    save('france-axes', doc(W, v.h, s));
}());
(function () {
    const X = 40, L = 560, row = (y, t, d, part, c, n) => label(X, y, t, 'start', 25, 700) + `<rect x="${X}" y="${y + 14}" width="${L}" height="44" fill="#E4E8EC"/><rect x="${X}" y="${y + 14}" width="${Math.round(L * part)}" height="44" fill="${c}"/><path d="M${X + Math.round(L * part)} ${y + 6}v60" stroke="${INK}" stroke-width="4"/>` + label(X, y + 88, n, 'start', 22, 500) + label(X, y + 116, d, 'start', 22, 500);
    let s = '<rect width="640" height="520" fill="#fff"/>';
    s += row(38, 'Voter une loi', 'Les absents ne changent pas le calcul.', 0.5, '#2F70AB', 'Plus de la moitié des votes exprimés.');
    s += row(210, 'Renverser le gouvernement', 'Absents et abstentions aident le gouvernement.', 289 / 577, '#B0463B', '289 voix sur 577 députés.');
    s += row(382, 'Réviser la Constitution', 'Députés et sénateurs réunis en Congrès.', 0.6, '#7D4FA3', 'Trois cinquièmes des votes exprimés.');
    save('majorites', doc(640, 520, s));
}());

// =========================================================================
// Spécialité HGGSP, classe de première
// =========================================================================
classe = 'HGGSP-1re';
// Une étape sur un fond blanc, avec un titre : les schémas à deux colonnes.
const colonne = (x, w, titre, couleur, etapes, y0 = 96, h = 74, pas = 104) => label(x + w / 2, 40, titre[0], 'middle', 24, 700) + (titre[1] ? label(x + w / 2, 70, titre[1], 'middle', 24, 700) : '')
    + etapes.map((e, i) => boite(x, y0 + i * pas, w, h, couleur, e, 22) + (i ? fleche(x + w / 2, y0 + i * pas - (pas - h), x + w / 2, y0 + i * pas) : '')).join('');
save('direct-representatif', doc(640, 500, '<rect width="640" height="500" fill="#fff"/>'
    + colonne(20, 285, ['Démocratie', 'directe'], '#2F70AB', [['Les citoyens', 'se réunissent'], ['Ils débattent'], ['Ils votent la loi']])
    + colonne(335, 285, ['Démocratie', 'représentative'], '#B0463B', [['Les citoyens', 'élisent des députés'], ['Les députés', 'débattent'], ['Les députés', 'votent la loi'], ['Les citoyens jugent', 'à l’élection suivante']])));
save('circuits-information', doc(640, 606, '<rect width="640" height="606" fill="#fff"/>'
    + colonne(20, 285, ['Circuit vertical', 'la rédaction'], '#2F70AB', [['Un fait'], ['Un journaliste', 'enquête'], ['On vérifie'], ['On publie'], ['Le public lit']])
    + colonne(335, 285, ['Circuit horizontal', 'le réseau'], '#B0463B', [['Un fait'], ['Un témoin publie'], ['L’algorithme trie'], ['Des milliers', 'de partages'], ['On vérifie…', 'parfois']])));
save('etats-religions', doc(640, 560, '<rect width="640" height="560" fill="#fff"/>'
    + [['Théocratie', 'Les religieux dirigent : Iran', '#7D2E27'], ['Religion officielle', 'Danemark, Arabie saoudite', '#B0463B'], ['Coopération', 'Un impôt pour les Églises : Allemagne', '#D98A1F'], ['Séparation', 'France, États-Unis, Mexique', '#2F70AB'], ['Hostilité', 'Cultes interdits : Corée du Nord', '#59626B']]
        .map(([t, d, c], i) => boite(20, 14 + i * 108, 600, 92, c, [t, d], 25)).join('')));
map('ottoman-1683', [-4, 60, 11, 53], [{ rings: rings('ottoman', 1683), color: '#8CC9B5', opacity: 1 }, { rings: rings('ottoman', 1520), color: '#1F7A5C', opacity: 1 }],
    [['Constantinople', [28.98, 41.01], 'middle', 12, -14], ['Le Caire', [31.24, 30.04], 'end', -10, 8], ['La Mecque', [39.83, 21.42], 'start', 10, 6], ['Bagdad', [44.4, 33.3], 'start', 10, 6], ['Alger', [3.06, 36.75], 'middle', 12, 30], ['Vienne', [16.37, 48.21], 'end', -10, 0, '#B0463B'], ['Lépante', [21.83, 38.39], 'end', -8, 22, '#B0463B'], ['Tunis', [10.2, 36.8], 'middle', 14, -13]]);
map('routes-soie-2013', [-8, 136, -14, 62], [zone(['CHN'], '#E3C9A8', 1)], [], (v) => {
    const T = '#B0463B', M = '#2F70AB';
    let s = trace(v, [[108.9, 34.3], [103.8, 36], [87.6, 43.8], [76.9, 43.2], [61, 51], [37.6, 55.75], [27.6, 53.9], [21, 52.2], [6.76, 51.43]], T, '', 6);
    s += trace(v, [[121.5, 31.2], [119, 23.5], [110, 14], [104.5, 1], [98, 5.6], [81.1, 5.9], [66, 14], [52, 13], [43.3, 12], [38, 20], [32.6, 29.8], [31.5, 32.5], [24.5, 35], [23.6, 37.9]], M, '', 6) + trace(v, [[75.9, 39.5], [73, 33.6], [62.3, 25.1]], T, '10 9', 4);
    const L = [['Xi’an', [108.9, 34.3], 'middle', -8, -14], ['Shanghai', [121.5, 31.2], 'middle', 14, 30], ['Almaty', [76.9, 43.2], 'middle', 0, -14], ['Moscou', [37.6, 55.75], 'middle', 0, -14], ['Duisbourg', [6.76, 51.43], 'middle', 24, 32], ['Le Pirée', [23.6, 37.9], 'end', -10, 6], ['Suez', [32.6, 29.8], 'end', -12, 6], ['Djibouti', [43.1, 11.6], 'end', -12, 14], ['Gwadar', [62.3, 25.1], 'end', -10, 8], ['Hambantota', [81.1, 6.1], 'middle', 0, 34], ['Singapour', [103.8, 1.3], 'middle', 6, 34]];
    return s + dots(v, L) + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a); }).join('');
}, 0.8);
(function () {
    const OTAN = 'CAN GBR FRA DEU ITA BEL NLD LUX DNK NOR ISL PRT ESP GRC TUR POL CZE HUN SVK SVN ROU BGR HRV ALB MNE MKD EST LVA LTU FIN SWE GRL'.split(' '), ASIE = 'JPN KOR PHL AUS'.split(' ');
    save('etats-unis-appuis', worldBase((id) => (id === 'USA' ? '#113F70' : OTAN.includes(id) || ASIE.includes(id) ? '#7FB0DB' : '#DDE3E8'), (P) => {
        const L = [['Ramstein', [7.6, 49.4], 'end', -10, -4], ['Bahreïn', [50.6, 26.2], 'start', 10, -4], ['Djibouti', [43.1, 11.6], 'end', -10, 12], ['Diego Garcia', [72.4, -7.3], 'middle', 0, 32], ['Guam', [144.8, 13.4], 'middle', 12, 32], ['Okinawa', [127.8, 26.4], 'start', 11, 6], ['Guantánamo', [-75.2, 19.9], 'middle', 0, 32]];
        return L.map(([, q]) => { const [x, y] = P(q); return bulle(x, y, 7.5, '#B0463B'); }).join('') + L.map(([n, q, a, dx, dy]) => { const [x, y] = P(q); return label(x + dx, y + dy, n, a, 21, 700); }).join('');
    }));
}());
map('limes-rhenan', [4.6, 13.4, 46.9, 51.8], [], [], (v) => {
    const LI = [[7.33, 50.5], [7.9, 50.3], [8.3, 50.28], [8.57, 50.33], [8.8, 50.5], [9, 50.2], [9, 49.98], [9.22, 49.7], [9.45, 49.35], [9.7, 48.82], [10.2, 48.97], [10.8, 49.1], [11.4, 48.98], [11.85, 48.87]];
    let s = fleuve(v, 'Rhin', 6) + fleuve(v, 'Danube', 6) + trace(v, [[8.22, 48.98], [8.02, 48.75], [7.82, 48.58], [7.6, 48.1], [7.56, 47.62], [8.2, 47.6], [8.9, 47.68]], '#5B9BC9', '', 6) + trace(v, LI, '#B0463B', '', 7);
    const L = [['Cologne', [6.96, 50.94], 'end', -11, 6], ['Mayence', [8.27, 50], 'end', -11, 6], ['Saalburg', [8.57, 50.27], 'middle', 20, -30, '#B0463B'], ['Strasbourg', [7.75, 48.58], 'end', -11, 6], ['Augsbourg', [10.9, 48.37], 'middle', 0, 30], ['Ratisbonne', [12.1, 49.02], 'middle', 14, -15]];
    s += dots(v, L) + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22); }).join('');
    return s + [['EMPIRE ROMAIN', [6.6, 49.35]], ['GERMANIE', [11, 50.7]], ['Limes', [10.3, 49.45]], ['Rhin', [5.75, 51.55]], ['Danube', [9.3, 47.8]]].map(([t, q], i) => label(...v.P(q), t, 'middle', i < 2 ? 25 : 22, 700)).join('');
});
map('coree-dmz', [123.2, 131.8, 33.6, 43.1], [zone(['PRK'], '#D9A09A', 1), zone(['KOR'], '#9CC3E3', 1)], [], (v) => {
    const s = trace(v, [[123.2, 38], [131.8, 38]], '#59626B', '4 11', 4) + trace(v, [[126.1, 37.78], [126.68, 37.96], [127.1, 38.2], [127.6, 38.32], [128, 38.3], [128.36, 38.62]], '#8A1F14', '', 9);
    const L = [['Pyongyang', [125.75, 39.03], 'middle', 14, -14], ['Séoul', [126.98, 37.56], 'start', 12, 14], ['Kaesong', [126.55, 37.97], 'end', -12, -6], ['Busan', [129.07, 35.18], 'end', -12, 0]];
    return s + dots(v, L) + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 24); }).join('') + [['CORÉE DU NORD', [127.1, 40.4]], ['CORÉE DU SUD', [128, 36.4]], ['CHINE', [125.2, 42]], ['38e parallèle', [130.3, 38.15]]].map(([t, q], i) => label(...v.P(q), t, 'middle', i < 3 ? 25 : 22, 700)).join('');
});
(function () {
    const v = view([6, 30, 47, 56.3]);
    const p = (pts) => v.ring(pts), pol = country('POL').map(v.ring).join('');
    const OUEST = [[13, 55], [18.02, 54.95], [17.9, 54.4], [17.4, 53.9], [17, 53.5], [16.85, 53.15], [16, 52.85], [15.9, 52.3], [16.2, 51.9], [17.2, 51.6], [17.9, 51.2], [18.6, 50.9], [18.95, 50.6], [18.5, 50.25], [18.5, 49.8], [13, 49.8]];
    const PRUSSE = [[18.4, 54.75], [18.4, 54.2], [18.8, 54], [18.9, 53.75], [19.6, 53.5], [20.5, 53.3], [21.6, 53.5], [22.4, 53.8], [22.9, 54.4], [22.7, 54.8]];
    const EST = [[22.6, 49.1], [23.4, 48.5], [24.6, 47.95], [25.2, 47.95], [26.2, 48.5], [26.2, 49.6], [26.4, 50.4], [27.3, 51.3], [27.8, 52.1], [27.2, 53], [26.8, 53.9], [27.4, 54.6], [28.1, 55.6], [27, 55.8], [26.4, 55.6], [25.6, 54.9], [24.6, 54.3], [23.5, 54.1], [22, 54], [22, 50]];
    let s = surface(v, borders(v, ['DEU', 'CZE', 'SVK', 'UKR', 'BLR', 'LTU', 'AUT', 'HUN', 'ROU', 'LVA', 'RUS'], '#C9BB9B', 1.4), '#EFE6D2');
    s += `<path d="${p(EST)}" fill="#E3A6B4"/><path d="${pol}" fill="#F3ECDD"/><clipPath id="po"><path d="${pol}"/></clipPath><g clip-path="url(#po)"><path d="${p(OUEST)}${p(PRUSSE)}" fill="#EBC24B"/></g><path d="${pol}" fill="none" stroke="${INK}" stroke-width="3"/>`;
    s += trace(v, [[14.25, 53.9], [14.4, 53.2], [14.15, 52.85], [14.65, 52.55], [14.6, 52.1], [14.72, 51.6], [15, 51.3], [14.85, 50.87]], '#B0463B', '', 8);
    const L = [['Berlin', [13.4, 52.52], 'end', -10, 6], ['Varsovie', [21, 52.23], 'middle', 0, -13], ['Dantzig', [18.65, 54.35], 'middle', -8, -15], ['Wrocław', [17.03, 51.1], 'middle', 4, 30], ['Lviv', [24.03, 49.84], 'middle', 0, -13], ['Vilnius', [25.28, 54.69], 'middle', 0, -13]];
    s += dots(v, L) + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22); }).join('');
    s += [['ALLEMAGNE', [10.2, 50.8]], ['POLOGNE', [20.6, 51.35]], ['URSS', [28.7, 53]], ['Oder-Neisse', [11.9, 51.75]]].map(([t, q], i) => label(...v.P(q), t, i === 2 ? 'middle' : 'middle', i < 3 ? 25 : 22, 700)).join('');
    save('oder-neisse', doc(W, v.h, s));
}());
map('empires-800', [-11, 66, 14, 56], [{ rings: rings('califat', 750), color: '#8CC9B5', opacity: 1 },
    { rings: [[[-10, 35.9], [-5.3, 35.9], [1, 37.5], [4, 41], [2, 43.4], [-10, 44]], [[-14, 24], [-3, 29], [-1, 36], [-5.2, 36], [-12, 34]]], color: LAND, opacity: 1 },
    { rings: [[[26, 40.4], [29, 41.6], [35, 42.4], [38.8, 41.2], [39, 39.5], [37.4, 38], [35.4, 37], [32, 35.8], [27.5, 36], [26, 38.5]], [[20, 39.9], [22.4, 40.9], [26, 42.1], [28.6, 42.2], [29.2, 41.1], [26, 40.2], [24.2, 38], [24, 36.2], [22, 36], [20.6, 37.6]], [[23.3, 35.7], [26.5, 35.5], [26.4, 34.8], [23.3, 35]], [[12, 38.3], [15.6, 38.4], [16.6, 39.4], [17.2, 39], [16, 37.8], [15.4, 36.4], [12, 37.2]]], color: '#B98AC2', opacity: 1 },
    { rings: rings('carolingien', 814), color: '#7C9BD1', opacity: 1 }],
    [['Aix', [6.08, 50.78], 'middle', 0, -13], ['Rome', [12.5, 41.9], 'end', -10, 12], ['Constantinople', [28.98, 41.01], 'middle', 10, -14], ['Bagdad', [44.4, 33.3], 'start', 10, 6], ['La Mecque', [39.83, 21.42], 'middle', 0, 30], ['Cordoue', [-4.78, 37.89], 'middle', 10, -13]],
    (v) => [['Francs', [4, 46.4]], ['Byzantins', [33.5, 38.4]], ['Califat abbasside', [40, 27.2]]].map(([t, q]) => label(...v.P(q), t, 'middle', 24, 700)).join(''));
map('inde-partition', [60.5, 98, 5.5, 37.5], [zone(['IND'], '#F0C98A', 1), zone(['PAK', 'BGD'], '#8CC9B5', 1)], [], (v) => {
    const s = borders(v, ['IND', 'PAK', 'BGD', 'NPL', 'BTN', 'MMR'], '#fff', 2) + arrow(v, [73, 30.4], [76.6, 28.6], '#B0463B', 14, 7) + arrow(v, [75.6, 31.5], [72.6, 32.2], '#1F7A5C', 14, 7) + arrow(v, [90.4, 25.6], [86.6, 24.6], '#B0463B', 14, 7) + arrow(v, [87, 22.4], [90.2, 22.8], '#1F7A5C', 14, 7);
    const L = [['Delhi', [77.2, 28.6], 'start', 11, 14], ['Karachi', [67, 24.86], 'start', 11, 10], ['Lahore', [74.3, 31.55], 'end', -10, -6], ['Ayodhya', [82.2, 26.8], 'middle', 12, 30], ['Dacca', [90.4, 23.8], 'start', 11, 10], ['Bombay', [72.85, 19.1], 'start', 11, 6]];
    return s + dots(v, L) + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22); }).join('') + [['INDE', [79, 21.5]], ['PAKISTAN', [66.6, 29.4]], ['Cachemire', [77, 35]], ['Pakistan', [93, 27.6]], ['oriental', [93, 26.2]]].map(([t, q], i) => label(...v.P(q), t, 'middle', i < 2 ? 26 : 22, 700)).join('');
}, 0.6);

// =========================================================================
// Spécialité HGGSP, classe terminale
// =========================================================================
classe = 'HGGSP-Tle';
save('altitudes', doc(640, 640, '<defs><linearGradient id="ciel" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#CFE4F4"/><stop offset=".24" stop-color="#5C8FC2"/><stop offset="1" stop-color="#0E1B33"/></linearGradient></defs><rect width="640" height="640" fill="url(#ciel)"/><ellipse cx="320" cy="668" rx="520" ry="86" fill="#7FAE73"/>'
    + [['Lune', '384 000 km', '#E3E6EA'], ['Orbite géostationnaire', 'vers 36 000 km : télévision, météo', '#EBC24B'], ['Satellites de navigation', 'vers 20 000 km : GPS, Galileo', '#8CC9B5'], ['Station internationale', 'vers 400 km', '#F0A48F'], ['Ligne de Kármán', '100 km : l’espace commence', '#FFFFFF']]
        .map(([t, d, c], i) => { const y = 66 + i * 112; return `<path d="M30 ${y + 40}H610" stroke="${c}" stroke-width="3" stroke-dasharray="10 9"/><circle cx="62" cy="${y}" r="${i ? 13 : 24}" fill="${c}"/><text x="102" y="${y - 4}" font-size="27" font-weight="700" fill="#fff">${t}</text><text x="102" y="${y + 25}" font-size="22" fill="#fff">${d}</text>`; }).join('')
    + label(320, 622, 'La Terre', 'middle', 26, 700)));
save('types-conflits', doc(640, 500, '<rect width="640" height="500" fill="#fff"/>'
    + [['Guerre entre États', 'Deux armées', 'Russie contre Ukraine', '#2F70AB'], ['Guerre civile', 'Deux camps d’un même pays', 'Soudan depuis 2023', '#D98A1F'], ['Conflit asymétrique', 'Une armée, un groupe clandestin', 'Djihadistes au Sahel', '#B0463B']]
        .map(([t, a, b, c], i) => boite(20, 16 + i * 128, 600, 112, c, [t, a, b], 24)).join('') + boite(20, 404, 600, 80, '#59626B', ['Souvent : des puissances étrangères', 'donnent armes, argent ou soldats'], 23)));
save('histoire-memoire-justice', doc(640, 420, '<rect width="640" height="420" fill="#fff"/>'
    + [['La mémoire', 'se souvient', '#B0463B', ['Témoins', 'Émotion', 'Fidélité']], ['L’histoire', 'explique', '#2F70AB', ['Sources', 'Critique', 'Vérité']], ['La justice', 'juge', '#7A4513', ['Preuves', 'Loi', 'Verdict']]]
        .map(([t, v, c, l], i) => { const x = 14 + i * 208; return boite(x, 16, 196, 96, c, [t, v], 25) + l.map((e, k) => fleche(x + 98, 112 + k * 98, x + 98, 142 + k * 98) + boite(x, 142 + k * 98, 196, 66, c, [e], 24)).join(''); }).join('')));
save('cyber-couches', doc(640, 420, '<rect width="640" height="420" fill="#fff"/>'
    + [['Couche informationnelle', 'Messages, images, données', 'Menace : faux contenus, vols', '#B0463B'], ['Couche logicielle', 'Programmes, protocoles', 'Menace : virus, rançongiciels', '#D98A1F'], ['Couche matérielle', 'Câbles, serveurs, satellites', 'Menace : coupure, sabotage', '#2F70AB']]
        .map(([t, a, b, c], i) => boite(20, 16 + i * 134, 600, 118, c, [t, a, b], 25)).join('')));
map('westphalie-1648', [-2, 25, 43, 60.5], [{ rings: rings('saint-empire', 1648), color: '#C9B3D6', opacity: 1 }],
    [['Münster', [7.63, 51.96], 'end', -10, 10, '#B0463B'], ['Osnabrück', [8.05, 52.28], 'start', 10, -4, '#B0463B'], ['Paris', [2.35, 48.86], 'middle', 0, -13], ['Vienne', [16.37, 48.21], 'middle', 6, -14], ['Prague', [14.42, 50.08], 'middle', 0, -13], ['Stockholm', [18.07, 59.33], 'middle', 0, 30], ['Strasbourg', [7.75, 48.58], 'middle', 0, 30], ['Amsterdam', [4.9, 52.37], 'middle', -10, -14]],
    (v) => label(...v.P([11.5, 51]), 'SAINT-EMPIRE', 'middle', 25, 700));
map('guerres-golfe', [33.5, 60, 21.5, 39.5], [zone(['IRQ'], '#EBC24B', 1), zone(['KWT'], '#B0463B', 1), zone(['IRN'], '#D5DCD2', 1)], [], (v) => {
    const s = borders(v, ['IRQ', 'KWT', 'IRN', 'SAU', 'SYR', 'JOR', 'TUR', 'ISR', 'ARE', 'QAT'], '#A79E88', 2) + arrow(v, [46.6, 26.2], [47.7, 28.9], '#2F70AB', -14, 9) + arrow(v, [47, 29.9], [44.8, 32.9], '#B0463B', -22, 9);
    const L = [['Bagdad', [44.4, 33.3], 'end', -11, 0], ['Mossoul', [43.13, 36.34], 'end', -11, 6], ['Koweït', [47.98, 29.37], 'start', 12, 10], ['Riyad', [46.72, 24.69], 'end', -11, 6], ['Téhéran', [51.4, 35.7], 'middle', 0, -14], ['Damas', [36.3, 33.5], 'middle', 6, -13], ['Jérusalem', [35.2, 31.8], 'start', 10, 14]];
    return s + dots(v, L) + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22); }).join('') + [['IRAK', [42.2, 31.9]], ['IRAN', [55, 33]], ['ARABIE SAOUDITE', [41.2, 27.4]], ['2003', [48.3, 31.6]], ['1991', [45.3, 28.1]]].map(([t, q], i) => label(...v.P(q), t, 'middle', i < 3 ? 25 : 23, 700)).join('');
});
map('patrimoine-menace', [-12, 112, 2, 54], [], [], (v) => {
    const V = '#1F7A5C', O = '#D98A1F', R = '#B0463B';
    const L = [['Venise', [12.33, 45.44], 'middle', 0, -15, O], ['Odessa', [30.73, 46.48], 'start', 13, -4, O], ['Palmyre', [38.27, 34.55], 'start', 13, 4, R], ['Abou Simbel', [31.63, 22.34], 'start', 13, 8, V], ['Tombouctou', [-3, 16.77], 'start', 13, 8, R], ['Bâmiyân', [67.83, 34.83], 'start', 13, 8, R], ['Angkor', [103.87, 13.41], 'end', -13, 4, V]];
    return L.map(([, q, , , , c]) => { const [x, y] = v.P(q); return bulle(x, y, 9, c); }).join('') + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22, 700); }).join('');
}, 0.8);
map('etats-unis-environnement', [-126, -66, 23.5, 50], [zone(['USA'], '#E9D8B4', 1)], [], (v) => {
    const V = '#1F7A5C', R = '#B0463B';
    const L = [['Yellowstone', [-110.5, 44.6], 'middle', 0, -15, V], ['Yosemite', [-119.5, 37.8], 'middle', 22, -15, V], ['Grand Canyon', [-112.1, 36.1], 'middle', 4, 33, V], ['Everglades', [-80.9, 25.6], 'end', -13, 6, V], ['Bassin permien', [-102.5, 31.8], 'middle', 0, 33, R], ['Dust Bowl', [-101, 37], 'start', 13, 7, R], ['Flint', [-83.7, 43], 'end', -13, 8, R], ['Love Canal', [-78.9, 43.1], 'middle', 14, 33, R]];
    return L.map(([, q, , , , c]) => { const [x, y] = v.P(q); return bulle(x, y, 9, c); }).join('') + L.map(([n, q, a, dx, dy]) => { const [x, y] = v.P(q); return label(x + dx, y + dy, n, a, 22, 700); }).join('');
}, 0.8);
map('inde-savoir', [66, 98, 6, 37], [zone(['IND'], '#F0C98A', 1)],
    [['Delhi', [77.2, 28.6], 'start', 11, 6], ['Bombay', [72.85, 19.1], 'end', -10, -4], ['Pune', [73.86, 18.5], 'start', 11, 10], ['Hyderabad', [78.47, 17.4], 'start', 11, -2], ['Bangalore', [77.6, 12.97], 'end', -10, 4], ['Chennai', [80.27, 13.08], 'start', 11, 14], ['Sriharikota', [80.23, 13.73], 'start', 11, -8, '#B0463B'], ['Kharagpur', [87.3, 22.33], 'middle', -30, -14]],
    (v) => label(...v.P([79, 23.3]), 'INDE', 'middle', 26, 700));
