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

function view([x0, x1, y0, y1]) {
    const c = Math.cos((y0 + y1) / 2 * Math.PI / 180), k = W / ((x1 - x0) * c), h = Math.round((y1 - y0) * k);
    const P = ([x, y]) => [(x - x0) * c * k, (y1 - y) * k];
    const clamp = ([x, y]) => [Math.max(x0 - 3, Math.min(x1 + 3, x)), Math.max(y0 - 3, Math.min(y1 + 3, y))];
    const ring = (r) => {
        const out = []; let last = null;
        for (const q of r) { const p = P(clamp(q)).map((v) => Math.round(v * 2) / 2); if (!last || p[0] !== last[0] || p[1] !== last[1]) out.push(p.join(' ')); last = p; }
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
function map(name, box, zones, places, extra) {
    const v = view(box);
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
