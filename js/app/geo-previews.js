// =========================================================================
// === LES APERÇUS ANIMÉS DES JEUX DE GÉOGRAPHIE (panneau de lancement, js/app/geo-launch.js) ===
// =========================================================================
//
// Un aperçu par jeu, qui montre CE jeu, sur LE territoire choisi : sur la page Afrique, « Situer · Les pays » fait tomber l'épingle sur le
// Nigeria ; « Les drapeaux » montre le drapeau du Nigeria ; sur la France, « Les numéros » demande celui du Finistère. Une douzaine de
// gabarits, tous dans le même style (fond vert d'eau, terres grises, cible verte, épingle rouge, étiquettes blanches), et un exemple
// par zone (GEO_PV_EX) : des faits vrais, choisis pour être reconnus, et cohérents entre eux (le pays situé, sa capitale, sa fête…).
// Les cartes sont dessinées sans rien charger : les pays de js/geoHubShapes.js, les départements et les régions de la France ; les
// zones des pays détaillés quand Régions du monde les a déjà chargées (sinon la silhouette du pays). « Réduire les animations » : l'état final.

const GEO_PV_W = 240, GEO_PV_H = 120;

// Le cadre (x = longitude, y = −latitude) de chaque zone du Quiz des pays.
const GEO_PV_VIEW = {
    world: [-168, -78, 356, 134], europe: [-24, -71, 66, 37], africa: [-20, -38, 74, 75], asia: [26, -60, 122, 72],
    americas: [-168, -74, 136, 132], oceania: [110, -4, 72, 54], med: [-12, -50, 52, 30]
};

// Un exemple par zone. c : le pays (ISO3), at : son centre [lon, lat] ; les autres champs, un exemple par jeu.
const GEO_PV_EX = {
    world: {
        c: 'BRA', n: 'Brésil', at: [-52, -10], cap: 'Brasília', others: ['Argentine', 'Pérou'],
        flag: 'fr', flagName: 'France', flagOthers: ['Italie', 'Irlande'], fete: ['14 juillet', 'France'], leader: ['France · 1962', 'Charles de Gaulle'],
        nb: 'ARG', nbAt: [-64, -34], guess: 'MEX', guessAt: [-102, 23],
        area3: ['Russie', 'Canada', 'Brésil'], pop3: ['Inde', 'Chine', 'États-Unis'], more: ['Nigeria', 'Japon'],
        city: ['Tokyo', 139.7, 35.7], cityOrder: ['Tokyo', 'Le Caire', 'Lima'], north: [['Oslo', 10.7, 59.9], ['Le Caire', 31.2, 30], ['Lima', -77, -12]],
        capOrBig: ['Canada', 'Toronto', 'Ottawa'], km: [['Paris', 2.35, 48.85], ['New York', -74, 40.7], '5 840'],
        closest: [['Paris', 2.35, 48.85], [['Londres', -0.1, 51.5], ['Moscou', 37.6, 55.75], ['Dakar', -17.4, 14.7]]],
        tz: ['Paris', '20:00', 'Tokyo', '04:00'], gap: ['Paris', 'New York', '−6 h'], same: ['Paris', ['Rome', 'Londres', 'Moscou']],
        sil: 'ITA', silName: 'Italie', silOthers: ['Grèce', 'Croatie'], bigger: [['BRA', 'Brésil'], ['ARG', 'Argentine']]
    },
    europe: {
        c: 'POL', n: 'Pologne', at: [19.4, 52], cap: 'Varsovie', others: ['Ukraine', 'Hongrie'],
        flag: 'it', flagName: 'Italie', flagOthers: ['Irlande', 'Hongrie'], fete: ['3 mai', 'Pologne'], leader: ['Pologne · 1993', 'Lech Wałęsa'],
        nb: 'DEU', nbAt: [10.4, 51.1], guess: 'ESP', guessAt: [-3.7, 40.4],
        area3: ['Russie', 'Ukraine', 'France'], pop3: ['Russie', 'Allemagne', 'France'], more: ['Allemagne', 'Espagne'],
        city: ['Varsovie', 21, 52.2], cityOrder: ['Londres', 'Rome', 'Lisbonne'], north: [['Oslo', 10.7, 59.9], ['Paris', 2.35, 48.85], ['Rome', 12.5, 41.9]],
        capOrBig: ['Turquie', 'Istanbul', 'Ankara'], km: [['Paris', 2.35, 48.85], ['Rome', 12.5, 41.9], '1 110'],
        closest: [['Paris', 2.35, 48.85], [['Bruxelles', 4.35, 50.85], ['Madrid', -3.7, 40.4], ['Varsovie', 21, 52.2]]],
        tz: ['Paris', '20:00', 'Londres', '19:00'], gap: ['Paris', 'Athènes', '+1 h'], same: ['Paris', ['Berlin', 'Londres', 'Athènes']],
        sil: 'ITA', silName: 'Italie', silOthers: ['Grèce', 'Croatie'], bigger: [['UKR', 'Ukraine'], ['POL', 'Pologne']]
    },
    africa: {
        c: 'NGA', n: 'Nigeria', at: [8, 9.5], cap: 'Abuja', others: ['Ghana', 'Cameroun'],
        flag: 'ng', flagName: 'Nigeria', flagOthers: ['Ghana', 'Sénégal'], fete: ['1er octobre', 'Nigeria'], leader: ['Afrique du Sud · 1995', 'Nelson Mandela'],
        nb: 'NER', nbAt: [9.4, 17.6], guess: 'KEN', guessAt: [37.9, 0.2],
        area3: ['Algérie', 'RD Congo', 'Soudan'], pop3: ['Nigeria', 'Éthiopie', 'Égypte'], more: ['Égypte', 'Maroc'],
        city: ['Kinshasa', 15.3, -4.3], cityOrder: ['Le Caire', 'Nairobi', 'Dakar'], north: [['Tunis', 10.2, 36.8], ['Dakar', -17.4, 14.7], ['Le Cap', 18.4, -33.9]],
        capOrBig: ['Nigeria', 'Lagos', 'Abuja'], km: [['Dakar', -17.4, 14.7], ['Le Caire', 31.2, 30], '5 270'],
        closest: [['Dakar', -17.4, 14.7], [['Bamako', -8, 12.6], ['Le Caire', 31.2, 30], ['Nairobi', 36.8, -1.3]]],
        tz: ['Dakar', '20:00', 'Nairobi', '23:00'], gap: ['Dakar', 'Le Caire', '+2 h'], same: ['Dakar', ['Abidjan', 'Lagos', 'Nairobi']],
        sil: 'MDG', silName: 'Madagascar', silOthers: ['Maurice', 'Comores'], bigger: [['DZA', 'Algérie'], ['EGY', 'Égypte']]
    },
    asia: {
        c: 'THA', n: 'Thaïlande', at: [101, 15], cap: 'Bangkok', others: ['Viêt Nam', 'Laos'],
        flag: 'jp', flagName: 'Japon', flagOthers: ['Corée du Sud', 'Bangladesh'], fete: ['11 février', 'Japon'], leader: ['Inde · 1950', 'Jawaharlal Nehru'],
        nb: 'LAO', nbAt: [102.5, 19.5], guess: 'IND', guessAt: [79, 22],
        area3: ['Chine', 'Inde', 'Kazakhstan'], pop3: ['Inde', 'Chine', 'Indonésie'], more: ['Japon', 'Corée du Sud'],
        city: ['Bangkok', 100.5, 13.75], cityOrder: ['Tokyo', 'Séoul', 'Oulan-Bator'], north: [['Oulan-Bator', 106.9, 47.9], ['Pékin', 116.4, 39.9], ['Singapour', 103.8, 1.35]],
        capOrBig: ['Viêt Nam', 'Hô Chi Minh-Ville', 'Hanoï'], km: [['Tokyo', 139.7, 35.7], ['Pékin', 116.4, 39.9], '2 100'],
        closest: [['Tokyo', 139.7, 35.7], [['Séoul', 127, 37.6], ['Bangkok', 100.5, 13.75], ['Delhi', 77.2, 28.6]]],
        tz: ['Tokyo', '20:00', 'Pékin', '19:00'], gap: ['Pékin', 'Delhi', '−2 h 30'], same: ['Pékin', ['Singapour', 'Tokyo', 'Bangkok']],
        sil: 'JPN', silName: 'Japon', silOthers: ['Philippines', 'Taïwan'], bigger: [['IND', 'Inde'], ['PAK', 'Pakistan']]
    },
    americas: {
        c: 'PER', n: 'Pérou', at: [-75, -9.5], cap: 'Lima', others: ['Bolivie', 'Équateur'],
        flag: 'pe', flagName: 'Pérou', flagOthers: ['Canada', 'Chili'], fete: ['28 juillet', 'Pérou'], leader: ['Brésil · 1960', 'Juscelino Kubitschek'],
        nb: 'BRA', nbAt: [-52, -10], guess: 'MEX', guessAt: [-102, 23],
        area3: ['Canada', 'États-Unis', 'Brésil'], pop3: ['États-Unis', 'Brésil', 'Mexique'], more: ['Mexique', 'Argentine'],
        city: ['Lima', -77, -12], cityOrder: ['São Paulo', 'Lima', 'Montréal'], north: [['Montréal', -73.6, 45.5], ['Mexico', -99.1, 19.4], ['Buenos Aires', -58.4, -34.6]],
        capOrBig: ['Brésil', 'São Paulo', 'Brasília'], km: [['New York', -74, 40.7], ['Mexico', -99.1, 19.4], '3 360'],
        closest: [['New York', -74, 40.7], [['Montréal', -73.6, 45.5], ['Mexico', -99.1, 19.4], ['Lima', -77, -12]]],
        tz: ['New York', '20:00', 'Los Angeles', '17:00'], gap: ['New York', 'Rio de Janeiro', '+2 h'], same: ['New York', ['Toronto', 'Chicago', 'Mexico']],
        sil: 'CHL', silName: 'Chili', silOthers: ['Argentine', 'Pérou'], bigger: [['ARG', 'Argentine'], ['CHL', 'Chili']]
    },
    oceania: {
        c: 'NZL', n: 'Nouvelle-Zélande', at: [172, -41], cap: 'Wellington', others: ['Fidji', 'Australie'],
        flag: 'pw', flagName: 'Palaos', flagOthers: ['Micronésie', 'Nauru'], fete: ['6 février', 'Nouvelle-Zélande'], leader: ['Australie · 1950', 'Robert Menzies'],
        nb: 'IDN', nbAt: [138, -4], guess: 'AUS', guessAt: [134, -25], c2: 'PNG', c2At: [145, -6.5],
        area3: ['Australie', 'Papouasie-N.-G.', 'Nouvelle-Zélande'], pop3: ['Australie', 'Papouasie-N.-G.', 'Nouvelle-Zélande'], more: ['Australie', 'Fidji'],
        city: ['Sydney', 151.2, -33.9], cityOrder: ['Sydney', 'Auckland', 'Suva'], north: [['Port Moresby', 147.2, -9.4], ['Sydney', 151.2, -33.9], ['Hobart', 147.3, -42.9]],
        capOrBig: ['Australie', 'Sydney', 'Canberra'], km: [['Sydney', 151.2, -33.9], ['Auckland', 174.8, -36.8], '2 160'],
        closest: [['Sydney', 151.2, -33.9], [['Melbourne', 145, -37.8], ['Perth', 115.9, -32], ['Auckland', 174.8, -36.8]]],
        tz: ['Sydney', '20:00', 'Perth', '17:00'], gap: ['Sydney', 'Auckland', '+2 h'], same: ['Sydney', ['Melbourne', 'Perth', 'Auckland']],
        sil: 'NZL', silName: 'Nouvelle-Zélande', silOthers: ['Fidji', 'Samoa'], bigger: [['AUS', 'Australie'], ['NZL', 'Nouvelle-Zélande']]
    }
};
// Les voisins d'Océanie : la Papouasie-Nouvelle-Guinée et l'Indonésie (la Nouvelle-Zélande n'a pas de frontière terrestre).

// Les pays et continents de Régions du monde → la zone de leurs exemples ; les pays détaillés : une zone, sa capitale, deux autres zones.
const GEO_PV_AREA_ZONE = { eu: 'europe', am: 'americas', af: 'africa', as: 'asia', oc: 'oceania', wd: 'world' };
const GEO_PV_AREA_EX = {
    us: { id: 'CA', n: 'Californie', cap: 'Sacramento', at: [-120, 37.3], others: ['Oregon', 'Nevada'], iso: 'USA' },
    ca: { id: 'ON', n: 'Ontario', cap: 'Toronto', at: [-85, 50], others: ['Québec', 'Manitoba'], iso: 'CAN' },
    de: { id: 'BY', n: 'Bavière', cap: 'Munich', at: [11.5, 48.9], others: ['Saxe', 'Hesse'], iso: 'DEU' },
    it: { id: 'toscana', n: 'Toscane', cap: 'Florence', at: [11.2, 43.4], others: ['Ombrie', 'Latium'], iso: 'ITA' },
    cn: { id: 'SC', n: 'Sichuan', cap: 'Chengdu', at: [102.3, 30.2], others: ['Yunnan', 'Gansu'], iso: 'CHN' },
    fr: { id: '29', n: 'Finistère', cap: 'Quimper', at: [-4.1, 48.25], others: ['Morbihan', "Côtes-d'Armor"] },
    frreg: { id: '53', n: 'Bretagne', cap: 'Rennes', at: [-2.9, 48.2], others: ['Normandie', 'Pays de la Loire'] }
};
// La Méditerranée de l'Empire romain (Devine l'empire), dessinée avec les pays d'aujourd'hui.
const GEO_PV_ROME = ['ITA', 'ESP', 'PRT', 'FRA', 'GRC', 'TUR', 'EGY', 'TUN', 'LBY', 'SYR', 'ISR', 'LBN', 'HRV', 'ALB', 'BGR', 'MKD', 'SRB', 'BIH', 'MNE', 'SVN', 'JOR', 'CYP', 'DZA', 'MAR', 'BEL', 'CHE', 'AUT'];

function geoPvEsc(s) { return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s); }

// --- Briques de dessin ----------------------------------------------------------------------------------

// Un cadre : un dessin en unités `vb` [x, y, w, h], posé dans la boîte [x, y, w, h] de l'aperçu, proportions gardées.
// `pt(px, py)` : un point du dessin, en coordonnées de l'aperçu (pour poser une épingle, une flèche, un nom).
function geoPvFrame(vb, box) {
    const s = Math.min(box[2] / vb[2], box[3] / vb[3]);
    const ox = box[0] + (box[2] - vb[2] * s) / 2, oy = box[1] + (box[3] - vb[3] * s) / 2;
    return {
        open: '<svg x="' + box[0] + '" y="' + box[1] + '" width="' + box[2] + '" height="' + box[3] + '" viewBox="' + vb.join(' ') + '" preserveAspectRatio="xMidYMid meet">',
        pt: (px, py) => [ox + (px - vb[0]) * s, oy + (py - vb[1]) * s]
    };
}

// Les pays (pour une zone : tous, la carte est rognée). `cls(id)` : la classe d'un pays.
function geoPvWorld(cls) {
    if (typeof GEO_HUB_SHAPES === 'undefined') return '';
    return Object.keys(GEO_HUB_SHAPES.world).map(id => '<path d="' + GEO_HUB_SHAPES.world[id][1] + '" class="' + (cls(id) || 'gl-pv-land') + '" style="--i:' + (id.charCodeAt(0) + id.charCodeAt(1)) % 14 + '"/>').join('');
}

// La France : départements (`dep`) ou régions (GL_FR), dans la boîte de 100 de large ; un point [lon, lat] → coordonnées de ce dessin.
const GEO_PV_FR_VB = [-2, -2, 104, 100];
function geoPvFrPoint(lon, lat) {
    const k = Math.cos(46.5 * Math.PI / 180), s = 100 / ((9.6 + 5.2) * k);
    return [(lon + 5.2) * k * s, (51.15 - lat) * s];
}
function geoPvFrance(level, cls) {
    const shapes = level === 'reg' ? GL_FR : (typeof GEO_HUB_SHAPES !== 'undefined' ? GEO_HUB_SHAPES.frdep : {});
    return Object.keys(shapes).map((code, i) => '<path d="' + shapes[code] + '" class="' + (cls(code) || 'gl-pv-land') + '" style="--i:' + i % 14 + '"/>').join('');
}

// Une carte : { vb, inner(cls), pt(lon, lat) en unités du dessin }. `kind` : une zone du Quiz des pays, 'fr-dep', 'fr-reg', ou un pays détaillé.
function geoPvMap(kind) {
    if (kind === 'fr-dep' || kind === 'fr-reg') {
        return { vb: GEO_PV_FR_VB, inner: cls => geoPvFrance(kind === 'fr-reg' ? 'reg' : 'dep', cls), pt: geoPvFrPoint };
    }
    const area = GEO_PV_AREA_EX[kind];
    if (area && area.iso) {
        // Un pays détaillé : ses zones si Régions du monde les a chargées ; sinon sa silhouette.
        const index = typeof adIndexes !== 'undefined' && adIndexes[kind];
        if (index) {
            const near = index.items.filter(it => !it.far);
            const feature = id => index.features.find(f => f.properties.id === id);
            const frame = AdminCore.frameOf(near.map(it => feature(it.id).geometry), 0.03);
            const vb = AdminCore.viewBoxOf(frame);
            const sx = vb.w / (frame.maxLon - frame.minLon), sy = vb.h / (frame.maxLat - frame.minLat);
            return {
                vb: [0, 0, vb.w, vb.h],
                inner: cls => near.map((it, i) => '<path d="' + AdminCore.pathOf(feature(it.id).geometry, frame) + '" fill-rule="evenodd" class="' + (cls(it.id) || 'gl-pv-land') + ' gl-pv-zone" style="--i:' + i % 14 + '"/>').join(''),
                pt: (lon, lat) => [(lon - frame.minLon) * sx, (frame.maxLat - lat) * sy]
            };
        }
        const b = { us: [-126, -50, 60, 27], ca: [-142, -72, 92, 32], de: [5, -55.5, 11, 8.8], it: [6, -47.5, 13, 11.2], cn: [72, -54, 64, 36] }[kind];
        return {
            vb: b, inner: cls => typeof GEO_HUB_SHAPES !== 'undefined' ? '<path d="' + GEO_HUB_SHAPES.countries[area.iso] + '" class="' + (cls('*') || 'gl-pv-land') + ' gl-pv-solo"/>' : '',
            pt: (lon, lat) => [lon, -lat]
        };
    }
    return { vb: GEO_PV_VIEW[kind] || GEO_PV_VIEW.world, inner: cls => geoPvWorld(cls), pt: (lon, lat) => [lon, -lat] };
}

function geoPvSvg(inner, label) {
    return '<svg viewBox="0 0 ' + GEO_PV_W + ' ' + GEO_PV_H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + geoPvEsc(label || '') + '" focusable="false">' + inner + '</svg>';
}

// Une étiquette (pilule blanche) ; `cls` : une animation ; `ok` : la bonne réponse (cerclée de vert à la fin).
function geoPvPill(x, y, w, text, opts) {
    const o = opts || {};
    const h = o.h || 22;
    return '<g class="' + (o.cls || '') + (o.ok ? ' gl-pv-ok' : '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>'
        + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '" class="gl-pv-chip"/>'
        + '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 4) + '" text-anchor="middle" class="gl-pv-text" font-size="' + (o.size || 10.5) + '" font-weight="' + (o.bold ? 800 : 600) + '">' + geoPvEsc(text) + '</text></g>';
}

function geoPvTextW(text, size) { return Math.min(150, Math.round(String(text).length * (size || 10.5) * 0.58) + 22); }

// Une épingle qui tombe sur [x, y], avec son onde.
function geoPvPin(x, y) {
    return '<circle class="gl-pv-ring" cx="' + x + '" cy="' + y + '" r="6"/>'
        + '<g class="gl-pv-pin"><path d="M' + x + ' ' + y + 'c-4.5-6-7-9-7-12.5a7 7 0 0 1 14 0c0 3.5-2.5 6.5-7 12.5z" class="gl-pv-pinbody"/><circle cx="' + x + '" cy="' + (y - 12.5) + '" r="2.6" class="gl-pv-pindot"/></g>';
}

// Trois propositions à droite, la bonne au milieu.
function geoPvOptions(right, others) {
    const names = [others[0], right, others[1]];
    return names.map((n, i) => geoPvPill(146, 22 + i * 28, 88, n, { cls: 'gl-pv-opt', ok: i === 1, size: n.length > 14 ? 9 : 10.5 })).join('');
}

// --- Les gabarits ----------------------------------------------------------------------------------------

// SITUER : la carte, une question (« Nigeria ? »), l'épingle tombe sur la cible, qui se colore.
function geoPvLocate(kind, targetId, at, name, dotOnly) {
    const map = geoPvMap(kind);
    const f = geoPvFrame(map.vb, [4, 4, 232, 112]);
    const p = map.pt(at[0], at[1]);
    const [x, y] = f.pt(p[0], p[1]);
    const label = name + ' ?';
    const w = geoPvTextW(label, 11);
    // La question en haut à gauche, sauf si la cible y est (le Finistère, la Bretagne) : elle descend en bas.
    const by = x < w + 24 && y < 52 ? 90 : 8;
    return geoPvSvg(f.open + map.inner(id => !dotOnly && id === targetId ? 'gl-pv-land gl-pv-target' : '') + '</svg>'
        + (dotOnly ? '<circle cx="' + x + '" cy="' + y + '" r="3.2" class="gl-pv-citydot"/>' : '')
        + geoPvPill(8, by, w, label, { bold: true, size: 11 }) + geoPvPin(x, y), label);
}

// RECONNAÎTRE SUR LA CARTE : la carte, une zone colorée, trois noms.
function geoPvHighlight(kind, targetId, right, others) {
    const map = geoPvMap(kind);
    const f = geoPvFrame(map.vb, [4, 6, 136, 108]);
    return geoPvSvg(f.open + map.inner(id => id === targetId ? 'gl-pv-land gl-pv-hl' : '') + '</svg>' + geoPvOptions(right, others), right);
}

// RECONNAÎTRE À LA SILHOUETTE : un pays seul, sans rien autour, trois noms.
function geoPvSilhouette(iso, right, others) {
    if (typeof GEO_HUB_SHAPES === 'undefined' || !GEO_HUB_SHAPES.world[iso]) return geoPvSvg(geoPvOptions(right, others), right);
    const d = GEO_HUB_SHAPES.world[iso][1];
    const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
    const vb = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    const f = geoPvFrame(vb, [14, 10, 116, 100]);
    return geoPvSvg(f.open + '<path d="' + d + '" class="gl-pv-shape"/></svg>' + geoPvOptions(right, others), right);
}

// Les drapeaux : dessinés simplement (bandes et disques), aux vraies couleurs.
const GEO_PV_FLAGS = {
    fr: '<rect width="30" height="60" fill="#002395"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#ed2939"/>',
    it: '<rect width="30" height="60" fill="#009246"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#ce2b37"/>',
    ng: '<rect width="30" height="60" fill="#008751"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#008751"/>',
    jp: '<rect width="90" height="60" fill="#fff"/><circle cx="45" cy="30" r="18" fill="#bc002d"/>',
    pe: '<rect width="30" height="60" fill="#d91023"/><rect x="30" width="30" height="60" fill="#fff"/><rect x="60" width="30" height="60" fill="#d91023"/>',
    pw: '<rect width="90" height="60" fill="#4aadd6"/><circle cx="40" cy="30" r="16" fill="#ffde00"/>'
};
function geoPvFlag(code, right, others) {
    return geoPvSvg('<g class="gl-pv-shape" transform="translate(22 30)"><rect x="-1" y="-1" width="92" height="62" rx="3" class="gl-pv-flagframe"/><svg width="90" height="60" viewBox="0 0 90 60">' + GEO_PV_FLAGS[code] + '</svg></g>'
        + geoPvOptions(right, others), right);
}

// NOMMER : une question (le lieu, la date…), la réponse qui s'écrit, la coche.
function geoPvAnswer(prompt, answer) {
    const w = Math.max(110, geoPvTextW(answer, 13) + 14);
    const x = (GEO_PV_W - w) / 2;
    const pw = geoPvTextW(prompt, 12.5);
    return geoPvSvg(geoPvPill((GEO_PV_W - pw) / 2, 12, pw, prompt, { bold: true, size: 12.5, h: 26 })
        + '<rect x="' + x + '" y="48" width="' + w + '" height="30" rx="9" class="gl-pv-input"/>'
        + '<svg x="' + (x + 10) + '" y="48" width="' + (w - 20) + '" height="30"><text x="0" y="20" class="gl-pv-text" font-size="13" font-weight="700">' + geoPvEsc(answer) + '</text>'
        + '<g class="gl-pv-type"><rect x="0" y="4" width="' + w + '" height="22" class="gl-pv-cover"/><rect x="0" y="7" width="1.6" height="16" class="gl-pv-caret"/></g></svg>'
        + '<g class="gl-pv-check"><circle cx="120" cy="99" r="10"/><path d="m115 99 3.5 3.5 6.5-6.5"/></g>', prompt + ' : ' + answer);
}

// NOMMER EN CHOISISSANT : une question, deux propositions, la bonne cerclée.
function geoPvChoose(prompt, wrong, right) {
    const pw = geoPvTextW(prompt, 12.5);
    return geoPvSvg(geoPvPill((GEO_PV_W - pw) / 2, 14, pw, prompt, { bold: true, size: 12.5, h: 26 })
        + geoPvPill(26, 62, 88, wrong, { cls: 'gl-pv-opt' }) + geoPvPill(126, 62, 88, right, { cls: 'gl-pv-opt', ok: true }), prompt);
}

// COMPARER EN CLASSANT : trois noms qui se remettent dans l'ordre (le premier descend, les deux autres remontent), le rang à gauche.
function geoPvOrder(sorted, hint) {
    // Chaque carte est à sa place finale ; l'animation part du désordre (la dernière en haut). Au repos : l'ordre juste.
    const cls = ['gl-pv-o-down', 'gl-pv-o-down', 'gl-pv-o-up'];
    const rows = sorted.map((n, i) => '<g class="' + cls[i] + '"><rect x="34" y="' + (4 + i * 37) + '" width="172" height="27" rx="9" class="gl-pv-card"/>'
        + '<text x="120" y="' + (22 + i * 37) + '" text-anchor="middle" class="gl-pv-text" font-size="12" font-weight="700">' + geoPvEsc(n) + '</text></g>').join('');
    return geoPvSvg(geoPvRanks() + rows + (hint ? '<text x="120" y="117" text-anchor="middle" class="gl-pv-hint" font-size="9.5" font-weight="700">' + geoPvEsc(hint) + '</text>' : ''), sorted.join(', '));
}

function geoPvRanks() {
    return [1, 2, 3].map(r => '<text x="20" y="' + (22 + (r - 1) * 37) + '" text-anchor="middle" class="gl-pv-rank" font-size="12" font-weight="800">' + r + '</text>').join('');
}

// COMPARER DEUX : la question, deux cartes, la bonne cerclée.
function geoPvTwo(question, a, b) {
    const qw = geoPvTextW(question, 11.5);
    return geoPvSvg(geoPvPill((GEO_PV_W - qw) / 2, 10, qw, question, { bold: true, size: 11.5, h: 24 })
        + '<g class="gl-pv-opt gl-pv-ok"><rect x="20" y="46" width="96" height="56" rx="12" class="gl-pv-chip"/><text x="68" y="79" text-anchor="middle" class="gl-pv-text" font-size="12" font-weight="700">' + geoPvEsc(a) + '</text></g>'
        + '<g class="gl-pv-opt"><rect x="124" y="46" width="96" height="56" rx="12" class="gl-pv-chip"/><text x="172" y="79" text-anchor="middle" class="gl-pv-text" font-size="12" font-weight="700">' + geoPvEsc(b) + '</text></g>', question);
}

// LE PLUS ÉTENDU : deux silhouettes chacune dans sa case (pas à l'échelle : c'est la question), la plus grande cerclée.
function geoPvBigger(a, b) {
    const cell = (iso, name, x, ok) => {
        if (typeof GEO_HUB_SHAPES === 'undefined' || !GEO_HUB_SHAPES.world[iso]) return '';
        const d = GEO_HUB_SHAPES.world[iso][1];
        const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
        const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
        const vb = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
        const f = geoPvFrame(vb, [x + 10, 12, 76, 64]);
        return '<g class="gl-pv-opt' + (ok ? ' gl-pv-ok' : '') + '"><rect x="' + x + '" y="6" width="96" height="108" rx="12" class="gl-pv-chip"/></g>'
            + f.open + '<path d="' + d + '" class="gl-pv-shape"/></svg>'
            + '<text x="' + (x + 48) + '" y="100" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="700">' + geoPvEsc(name) + '</text>';
    };
    return geoPvSvg(cell(a[0], a[1], 20, true) + cell(b[0], b[1], 124, false), a[1] + ' / ' + b[1]);
}

// LE PLUS AU NORD : une flèche nord, trois villes à leur latitude ; la plus au nord cerclée.
function geoPvNorth(cities) {
    const lats = cities.map(c => c[2]);
    const top = Math.max(...lats), bottom = Math.min(...lats);
    const y = lat => 34 + (top - lat) / (top - bottom || 1) * 70;
    const xs = [70, 130, 190];
    return geoPvSvg('<path d="M28 108V14" class="gl-pv-axis"/><path d="M28 10l-6 10h12z" class="gl-pv-axishead"/><text x="28" y="118" text-anchor="middle" class="gl-pv-rank" font-size="10" font-weight="800">N</text>'
        + cities.map((c, i) => '<circle cx="' + xs[i] + '" cy="' + y(c[2]) + '" r="4.5" class="gl-pv-citydot"/>'
            + geoPvPill(xs[i] - 34, y(c[2]) - 26, 68, c[0], { cls: 'gl-pv-opt', ok: c[2] === top, size: 10 })).join(''), cities.map(c => c[0]).join(', '));
}

// ENQUÊTER — LES VOISINS : la carte, le pays donné en vert, un voisin qui s'allume.
function geoPvNeighbor(zone, ex) {
    const map = geoPvMap(zone);
    const f = geoPvFrame(map.vb, [4, 4, 232, 112]);
    const self = ex.c2 || ex.c;
    const label = (typeof t === 'function' ? t('geolaunch.pv_neighbor') : 'Un voisin ?');
    const w = geoPvTextW(label, 11);
    return geoPvSvg(f.open + map.inner(id => id === self ? 'gl-pv-land gl-pv-hl' : id === ex.nb ? 'gl-pv-land gl-pv-target' : '') + '</svg>'
        + geoPvPill(8, 8, w, label, { bold: true, size: 11 }), label);
}

// ENQUÊTER — LE PAYS MYSTÈRE : un pays proposé, une flèche vers le pays caché et la distance.
function geoPvMystery(zone, ex) {
    const map = geoPvMap(zone);
    const f = geoPvFrame(map.vb, [4, 4, 232, 112]);
    const g = map.pt(ex.guessAt[0], ex.guessAt[1]), tgt = map.pt(ex.at[0], ex.at[1]);
    const [x1, y1] = f.pt(g[0], g[1]), [x2, y2] = f.pt(tgt[0], tgt[1]);
    const km = Math.round(geoPvKm(ex.guessAt, ex.at) / 100) * 100;
    const label = km.toLocaleString('fr-FR') + ' km';
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    return geoPvSvg(f.open + map.inner(id => id === ex.guess ? 'gl-pv-land gl-pv-guess' : '') + '</svg>'
        + '<path d="M' + x1 + ' ' + y1 + 'L' + (x1 + (x2 - x1) * 0.82) + ' ' + (y1 + (y2 - y1) * 0.82) + '" class="gl-pv-arc gl-pv-arrow"/>'
        + '<g class="gl-pv-check-in">' + geoPvPill(Math.max(4, Math.min(170, mx - 34)), Math.max(4, my - 30), 68, label, { bold: true, size: 10.5 }) + '</g>', label);
}

function geoPvKm(a, b) {
    const r = Math.PI / 180;
    const d = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(d));
}

// ENQUÊTER — QUI SUIS-JE : trois indices qui arrivent, la loupe, la silhouette qui apparaît.
function geoPvWho(ex) {
    const clue = (n, y, w) => '<g class="gl-pv-clue gl-pv-c' + n + '"><rect x="14" y="' + y + '" width="128" height="24" rx="8" class="gl-pv-input"/><circle cx="28" cy="' + (y + 12) + '" r="5" class="gl-pv-dot"/><rect x="40" y="' + (y + 10) + '" width="' + w + '" height="4" rx="2" class="gl-pv-line"/></g>';
    let sil = '';
    if (typeof GEO_HUB_SHAPES !== 'undefined' && GEO_HUB_SHAPES.world[ex.c]) {
        const d = GEO_HUB_SHAPES.world[ex.c][1];
        const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
        const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
        const vb = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
        sil = '<g class="gl-pv-check-in">' + geoPvFrame(vb, [156, 16, 72, 70]).open + '<path d="' + d + '" class="gl-pv-shape"/></svg>'
            + '<text x="192" y="104" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + geoPvEsc(ex.n) + '</text></g>';
    }
    return geoPvSvg(clue(1, 14, 84) + clue(2, 48, 66) + clue(3, 82, 94) + sil, ex.n);
}

// Une carte cadrée sur des villes [nom, lon, lat] (avec de la marge), pour qu'on lise leurs noms.
function geoPvCityMap(cities, ratio) {
    const xs = cities.map(c => c[1]), ys = cities.map(c => -c[2]);
    let w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
    w = Math.max(w * 1.5, 14); h = Math.max(h * 1.6, 8);
    if (w / h < ratio) w = h * ratio; else h = w / ratio;
    return { vb: [cx - w / 2, cy - h / 2, w, h], inner: cls => geoPvWorld(cls), pt: (lon, lat) => [lon, -lat] };
}

// ESTIMER — LA DISTANCE : la carte pâle, deux villes, l'arc, le curseur et les kilomètres.
function geoPvKmPreview(zone, ex) {
    const map = geoPvCityMap([ex.km[0], ex.km[1]], 232 / 86);
    const f = geoPvFrame(map.vb, [4, 4, 232, 86]);
    const [a, b, km] = ex.km;
    const pa = map.pt(a[1], a[2]), pb = map.pt(b[1], b[2]);
    const [x1, y1] = f.pt(pa[0], pa[1]), [x2, y2] = f.pt(pb[0], pb[1]);
    const cx = (x1 + x2) / 2, cy = Math.min(y1, y2) - 18;
    return geoPvSvg(f.open + map.inner(() => 'gl-pv-land gl-pv-faint') + '</svg>'
        + '<path class="gl-pv-arc" d="M' + x1 + ' ' + y1 + 'Q' + cx + ' ' + cy + ' ' + x2 + ' ' + y2 + '"/>'
        + '<circle cx="' + x1 + '" cy="' + y1 + '" r="4" class="gl-pv-pinbody"/><circle cx="' + x2 + '" cy="' + y2 + '" r="4" class="gl-pv-pinbody"/>'
        + '<text x="' + x1 + '" y="' + (y1 - 7) + '" text-anchor="middle" class="gl-pv-text gl-pv-halo" font-size="10" font-weight="800">' + geoPvEsc(a[0]) + '</text>'
        + '<text x="' + x2 + '" y="' + (y2 + 15) + '" text-anchor="middle" class="gl-pv-text gl-pv-halo" font-size="10" font-weight="800">' + geoPvEsc(b[0]) + '</text>'
        + '<rect x="30" y="102" width="130" height="5" rx="2.5" class="gl-pv-track"/><g class="gl-pv-thumb"><circle cx="50" cy="104.5" r="7.5"/></g>'
        + '<text x="226" y="109" text-anchor="end" class="gl-pv-text" font-size="11" font-weight="800">≈ ' + km + ' km</text>', a[0] + ' – ' + b[0]);
}

// ESTIMER — LA PLUS PROCHE : la ville de départ à gauche, trois villes au bout de traits à l'échelle de leur distance ; la plus proche cerclée.
function geoPvClosest(zone, ex) {
    const [c, others] = ex.closest;
    const dists = others.map(o => geoPvKm([c[1], c[2]], [o[1], o[2]]));
    const max = Math.max(...dists), best = dists.indexOf(Math.min(...dists));
    const rows = others.map((o, i) => {
        const y = 22 + i * 38, x = 64 + dists[i] / max * 104;
        return '<path d="M40 60L' + x + ' ' + y + '" class="gl-pv-arc' + (i === best ? ' gl-pv-arc-ok' : '') + '"/>'
            + '<circle cx="' + x + '" cy="' + y + '" r="3.5" class="gl-pv-citydot"/>'
            + geoPvPill(x + 6, y - 11, Math.min(232 - x - 6, geoPvTextW(o[0], 10)), o[0], { cls: 'gl-pv-opt', ok: i === best, size: 10 });
    }).join('');
    return geoPvSvg(rows + '<circle cx="40" cy="60" r="6" class="gl-pv-pinbody"/>'
        + '<text x="40" y="84" text-anchor="middle" class="gl-pv-text gl-pv-halo" font-size="11" font-weight="800">' + geoPvEsc(c[0]) + '</text>', c[0]);
}

// Une horloge à l'heure dite.
function geoPvClock(x, y, time, cls) {
    const [h, m] = time.split(':').map(Number);
    const ah = ((h % 12) + m / 60) * 30 * Math.PI / 180, am = m * 6 * Math.PI / 180;
    return '<g class="' + (cls || '') + '"><circle cx="' + x + '" cy="' + y + '" r="20" class="gl-pv-clock"/>'
        + '<path d="M' + x + ' ' + y + 'L' + (x + 10 * Math.sin(ah)) + ' ' + (y - 10 * Math.cos(ah)) + 'M' + x + ' ' + y + 'L' + (x + 15 * Math.sin(am)) + ' ' + (y - 15 * Math.cos(am)) + '" class="gl-pv-hands"/></g>';
}

// ESTIMER — L'HEURE LÀ-BAS, LE DÉCALAGE, LA MÊME HEURE.
function geoPvTime(form, ex) {
    if (form === 'tz_time') {
        const [a, ta, b, tb] = ex.tz;
        return geoPvSvg(geoPvClock(62, 50, ta) + '<text x="62" y="90" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + geoPvEsc(a) + '</text>'
            + '<text x="62" y="106" text-anchor="middle" class="gl-pv-hint" font-size="10.5">' + ta + '</text>'
            + '<path d="M96 50h44" class="gl-pv-arc"/><path d="M140 44l8 6-8 6z" class="gl-pv-axishead"/>'
            + geoPvClock(178, 50, tb, 'gl-pv-check-in') + '<text x="178" y="90" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + geoPvEsc(b) + '</text>'
            + '<g class="gl-pv-check-in"><text x="178" y="106" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + tb + '</text></g>', a + ' → ' + b);
    }
    if (form === 'tz_gap') {
        const [a, b, gap] = ex.gap;
        return geoPvSvg(geoPvClock(52, 46, '12:00') + '<text x="52" y="84" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + geoPvEsc(a) + '</text>'
            + geoPvClock(188, 46, '12:00') + '<text x="188" y="84" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + geoPvEsc(b) + '</text>'
            + '<path d="M80 46h80" class="gl-pv-arc"/>'
            + '<g class="gl-pv-check-in">' + geoPvPill(84, 92, 72, gap, { bold: true, size: 12, h: 22 }) + '</g>', a + ' / ' + b);
    }
    const [a, list] = ex.same;
    return geoPvSvg(geoPvClock(44, 46, '20:00') + '<text x="44" y="86" text-anchor="middle" class="gl-pv-text" font-size="11" font-weight="800">' + geoPvEsc(a) + '</text>'
        + geoPvPill(98, 16, 120, list[2], { cls: 'gl-pv-opt', size: 10.5 }) + geoPvPill(98, 46, 120, list[0], { cls: 'gl-pv-opt', ok: true, size: 10.5 }) + geoPvPill(98, 76, 120, list[1], { cls: 'gl-pv-opt', size: 10.5 }), a);
}

// REMPLIR LA CARTE : les zones du territoire se colorent tour à tour.
function geoPvFill(kind) {
    const map = geoPvMap(kind);
    const f = geoPvFrame(map.vb, [4, 4, 232, 112]);
    const inZone = GEO_PV_ZONE_CONT[kind];
    return geoPvSvg(f.open + map.inner(id => !inZone || (typeof GEO_HUB_SHAPES !== 'undefined' && GEO_HUB_SHAPES.world[id] && GEO_HUB_SHAPES.world[id][0] === inZone) ? 'gl-pv-land gl-pv-fill' : 'gl-pv-land gl-pv-faint') + '</svg>', '');
}
const GEO_PV_ZONE_CONT = { europe: 'eu', africa: 'af', asia: 'as', americas: 'am', oceania: 'oc' };

// DEVINE L'EMPIRE : la Méditerranée, l'Empire romain en hachures, trois empires.
function geoPvEmpire(names) {
    const map = geoPvMap('med');
    const f = geoPvFrame(map.vb, [4, 8, 136, 104]);
    return geoPvSvg(f.open + map.inner(id => GEO_PV_ROME.includes(id) ? 'gl-pv-land gl-pv-hl gl-pv-empire' : '') + '</svg>' + geoPvOptions(names[0], [names[1], names[2]]), names[0]);
}

// LES CARTES D'UN EMPIRE DANS L'ORDRE : trois petites cartes, l'empire grandit ; elles se remettent dans l'ordre.
function geoPvEmpireOrder() {
    // Rome : l'Italie (avant les guerres puniques, −264), la Méditerranée occidentale et la Grèce (−44), l'empire à son apogée (117).
    const order = [['ITA'], ['ITA', 'ESP', 'FRA', 'GRC', 'TUN'], GEO_PV_ROME];
    const years = ['−264', '−44', '117'];
    const cls = ['gl-pv-o-down', 'gl-pv-o-down', 'gl-pv-o-up'];
    const map = geoPvMap('med');
    return geoPvSvg(order.map((set, i) => {
        const f = geoPvFrame(map.vb, [40, 5 + i * 37, 110, 25]);
        return '<g class="' + cls[i] + '"><rect x="34" y="' + (4 + i * 37) + '" width="172" height="27" rx="9" class="gl-pv-card"/>' + f.open + map.inner(id => set.includes(id) ? 'gl-pv-land gl-pv-hl' : 'gl-pv-land gl-pv-faint') + '</svg>'
            + '<text x="198" y="' + (22 + i * 37) + '" text-anchor="end" class="gl-pv-text" font-size="11" font-weight="800">' + years[i] + '</text></g>';
    }).join('') + geoPvRanks(), '');
}

// FLEUVES : le Nil sur la carte de l'Afrique, et son embouchure à trouver.
function geoPvRiver() {
    const map = geoPvMap('africa');
    const f = geoPvFrame(map.vb, [4, 6, 136, 108]);
    const nile = [[33, -1.5], [32.6, 3.5], [31.6, 9.5], [32.5, 15.6], [33.6, 19], [31, 22.5], [32.6, 26], [31.2, 30], [31.4, 31.4]];
    const d = 'M' + nile.map(p => { const q = map.pt(p[0], p[1]); const r = f.pt(q[0], q[1]); return r[0].toFixed(1) + ' ' + r[1].toFixed(1); }).join('L');
    return geoPvSvg(f.open + map.inner(() => '') + '</svg>' + '<path d="' + d + '" class="gl-pv-river"/>'
        + geoPvOptions('Méditerranée', ['Mer Rouge', 'Océan Indien']), 'Nil');
}

// UNE PHOTO DE VILLE : un cadre, la silhouette d'un monument, trois noms.
function geoPvPhoto() {
    return geoPvSvg('<g class="gl-pv-shape"><rect x="18" y="14" width="112" height="92" rx="8" class="gl-pv-photo"/>'
        + '<circle cx="104" cy="34" r="8" class="gl-pv-sun"/><path d="M74 96 L80 72 L77 72 L80 50 L78 50 L82 26 L86 50 L84 50 L87 72 L84 72 L90 96 Z M78 86 h8" class="gl-pv-monument"/>'
        + '<path d="M18 96h112v10H18z" class="gl-pv-ground"/></g>' + geoPvOptions('Paris', ['Lyon', 'Bruxelles']), 'Paris');
}

// UNE ÉCRITURE : un mot écrit dans sa graphie, trois noms.
function geoPvScript() {
    return geoPvSvg('<g class="gl-pv-shape"><rect x="16" y="28" width="116" height="64" rx="10" class="gl-pv-card"/>'
        + '<text x="74" y="68" text-anchor="middle" class="gl-pv-text" font-size="20" font-weight="700">Ελληνικά</text></g>' + geoPvOptions('Grec', ['Cyrillique', 'Arménien']), 'Ελληνικά');
}

// --- Le choix de l'aperçu ------------------------------------------------------------------------------------

// La zone (Quiz des pays) et la carte de Régions du monde de l'aperçu : celles du territoire, sinon les réglages en cours.
function geoPvZone(ctx) {
    const z = (ctx && ctx.zone) || (typeof geoQuizPrefsNow === 'function' ? geoQuizPrefsNow().zone : 'world');
    return GEO_PV_EX[z] ? z : 'world';
}
function geoPvArea(ctx) {
    return (ctx && ctx.area) || (typeof adCountry !== 'undefined' ? adCountry : 'us');
}

function geoPreview(game, ctx) {
    const zone = geoPvZone(ctx);
    const ex = GEO_PV_EX[zone];
    const id = game.id;
    const area = geoPvArea(ctx);
    const areaZone = GEO_PV_AREA_ZONE[area];
    const zx = areaZone ? GEO_PV_EX[areaZone] : null;          // un continent ou le monde : ses pays
    const ax = GEO_PV_AREA_EX[area];                            // un pays détaillé ou la France : ses zones
    const tt = key => (typeof t === 'function' ? t('geolaunch.' + key) : key);
    switch (id) {
        case 'geoquiz.map': return geoPvLocate(zone, ex.c, ex.at, ex.n);
        case 'geoquiz.mapname': return geoPvHighlight(zone, ex.c, ex.n, ex.others);
        case 'geoquiz.flag': return geoPvFlag(ex.flag, ex.flagName, ex.flagOthers);
        case 'geoquiz.names': return geoPvAnswer(ex.n, ex.cap);
        case 'geoquiz.fete': return geoPvAnswer(ex.fete[0], ex.fete[1]);
        case 'geoquiz.leader': return geoPvAnswer(ex.leader[0], ex.leader[1]);
        case 'geoquiz.more': return geoPvTwo(tt('pv_more_pop'), ex.more[0], ex.more[1]);
        case 'geoquiz.area': return geoPvOrder(ex.area3, tt('pv_by_area'));
        case 'geoquiz.pop': return geoPvOrder(ex.pop3, tt('pv_by_pop'));
        case 'geoquiz.who': return geoPvWho(ex);
        case 'geoquiz.mystery': return geoPvMystery(zone, ex);
        case 'geoquiz.neighbor': return geoPvNeighbor(zone, ex);
        case 'geoquiz.mix': return geoPvMix();
        case 'cities.touch': return geoPvLocate(zone, null, [ex.city[1], ex.city[2]], ex.city[0], true);
        case 'cities.history': return geoPvLocate('europe', null, [2.35, 48.85], '1789 · ' + tt('pv_bastille'), true);
        case 'cities.photo': return geoPvPhoto();
        case 'cities.capital': return geoPvChoose(ex.capOrBig[0], ex.capOrBig[1], ex.capOrBig[2]);
        case 'cities.latitude': return geoPvNorth(ex.north);
        case 'cities.order': return geoPvOrder(ex.cityOrder, tt('pv_by_pop'));
        case 'admin.locate': return ax ? geoPvLocate(ax.iso ? area : area === 'fr' ? 'fr-dep' : 'fr-reg', ax.id, ax.at, ax.n) : geoPvLocate(areaZone, zx.c, zx.at, zx.n);
        case 'admin.shape': return ax ? geoPvHighlight(ax.iso ? area : area === 'fr' ? 'fr-dep' : 'fr-reg', ax.id, ax.n, ax.others) : geoPvHighlight(areaZone, zx.c, zx.n, zx.others);
        case 'admin.capital': return ax ? geoPvAnswer(ax.n, ax.cap) : geoPvAnswer(zx.n, zx.cap);
        case 'admin.fill': return geoPvFill(ax ? (ax.iso ? area : area === 'fr' ? 'fr-dep' : 'fr-reg') : areaZone);
        case 'france.dep_locate': return geoPvLocate('fr-dep', '29', [-4.1, 48.25], 'Finistère');
        case 'france.reg_locate': return geoPvLocate('fr-reg', '53', [-2.9, 48.2], 'Bretagne');
        case 'france.dep_shape': return geoPvHighlight('fr-dep', '29', 'Finistère', ['Morbihan', "Côtes-d'Armor"]);
        case 'france.reg_shape': return geoPvHighlight('fr-reg', '53', 'Bretagne', ['Normandie', 'Pays de la Loire']);
        case 'france.dep_code': return geoPvAnswer('Finistère', '29');
        case 'france.dep_pref': return geoPvAnswer('Gironde', 'Bordeaux');
        case 'france.dep_region': return geoPvAnswer('Finistère', 'Bretagne');
        case 'geogames.name': return geoPvSilhouette(ex.sil, ex.silName, ex.silOthers);
        case 'geogames.who': return geoPvEmpire([tt('pv_empire_rome'), tt('pv_empire_mongol'), tt('pv_empire_inca')]);
        case 'geogames.relief': return geoPvRiver();
        case 'geogames.cities_past': return geoPvAnswer('Edo', 'Tokyo');
        case 'geogames.states_past': return geoPvAnswer('Ceylan', 'Sri Lanka');
        case 'geogames.bigger': return geoPvBigger(ex.bigger[0], ex.bigger[1]);
        case 'geogames.order': return geoPvEmpireOrder();
        case 'geogames.km': return geoPvKmPreview(zone, ex);
        case 'geogames.closest': return geoPvClosest(zone, ex);
        case 'geogames.tz_time': case 'geogames.tz_gap': case 'geogames.tz_same': return geoPvTime(game.form, ex);
        case 'writingquiz.map': return geoPvLocate('world', null, [45.6, 31.3], tt('pv_cuneiform'), true);
        case 'writingquiz.name': return geoPvScript();
        case 'writingquiz.order': return geoPvOrder([tt('pv_cuneiform'), tt('pv_greek'), tt('pv_cyrillic')], tt('pv_oldest'));
        default: return geoPvMix();
    }
}

// TOUT MÉLANGER : les façons de jouer défilent tour à tour.
function geoPvMix() {
    const verbs = ['situer', 'reconnaitre', 'nommer', 'comparer'];
    return geoPvSvg(verbs.map((v, i) => '<g class="gl-pv-mix" style="--i:' + i + '" transform="translate(' + (40 + i * 44) + ' 48)"><rect x="-6" y="-6" width="36" height="36" rx="10"/>'
        + '<svg width="24" height="24" viewBox="0 0 24 24" class="gl-pv-mixicon">' + GL_ICONS[v] + '</svg></g>').join(''), '');
}
