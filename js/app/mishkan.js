// =========================================================================
// === LE MICHKAN ET LE MIKDASH (écran de l'Atelier) ===
// =========================================================================
// Cinq onglets : le plan (la cour, puis le Tabernacle de l'intérieur), les ustensiles, la structure (planches, tentures), les vêtements des
// prêtres, et les Temples. Les données et les mesures sont dans js/mishkanCore.js (pur, testé). Les schémas sont dessinés ici, en SVG, en
// coudées : aucune image de livre. Tout ce qui vient des données passe par textContent, jamais par du HTML.

let mknTab = 'plan';
let mknView = 'court';
let mknOpinion = 'nae';
let mknSelected = null;
let mknWho = 'high';       // le groupe de vêtements affiché : 'all' (prêtre), 'high' (grand prêtre), 'kippur' (lin blanc)
const MKN_TABS = [
    { id: 'plan', icon: '🗺️' }, { id: 'utensils', icon: '🕯️' }, { id: 'structure', icon: '🏕️' },
    { id: 'cohen', icon: '👘' }, { id: 'mikdash', icon: '🏛️' }
];
// Les numéros des éléments sur le plan, par vue.
const MKN_NUMBERS = {
    court: ['court', 'entrance', 'tabernacle', 'altar', 'laver', 'ramp'],
    tabernacle: ['holyOfHolies', 'holy', 'ark', 'table', 'menorah', 'goldAltar', 'parokhet', 'massakh']
};
const MKN_SVG_NS = 'http://www.w3.org/2000/svg';

function mknEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

function mknPara(parent, text, className) {
    const p = mknEl('p', className || 'tool-small', text);
    parent.appendChild(p);
    return p;
}

function mknHe(parent, text, className) {
    const p = mknEl('p', className || 'hcal-he', text);
    p.lang = 'he';
    p.dir = 'rtl';
    parent.appendChild(p);
    return p;
}

// Un élément SVG avec ses attributs, ajouté à `parent` si donné.
function mknSvg(tag, attrs, parent, text) {
    const el = document.createElementNS(MKN_SVG_NS, tag);
    Object.keys(attrs || {}).forEach(k => el.setAttribute(k, attrs[k]));
    if (text !== undefined) el.textContent = text;
    if (parent) parent.appendChild(el);
    return el;
}

function mknRoot(viewBox, label) {
    const svg = mknSvg('svg', { viewBox: viewBox, class: 'mkn-svg', role: 'img', 'aria-label': label, preserveAspectRatio: 'xMidYMid meet' });
    return svg;
}

function mknNum(n) { return n.toLocaleString((typeof i18n !== 'undefined' && i18n.currentLang) || 'fr', { maximumFractionDigits: 2 }); }

// --- Écran --------------------------------------------------------------------------------------------------------------
function toolMishkanInit() {
    const tabs = toolEl('tool-mkn-tabs');
    toolClear(tabs);
    MKN_TABS.forEach(tab => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.id = 'tool-mkn-tab-' + tab.id;
        btn.setAttribute('aria-pressed', tab.id === mknTab ? 'true' : 'false');
        btn.textContent = tab.icon + ' ' + t('tools.mkn_tab_' + tab.id);
        btn.onclick = () => { mknTab = tab.id; mknSelected = null; toolMishkanInit(); };
        tabs.appendChild(btn);
    });
    mknRender();
}

function mknRender() {
    const body = toolEl('tool-mkn-body');
    toolClear(body);
    ({ plan: mknPlanTab, utensils: mknUtensilsTab, structure: mknStructureTab, cohen: mknCohenTab, mikdash: mknMikdashTab }[mknTab])(body);
}

// =========================================================================
// La fiche d'un élément (commune aux onglets)
// =========================================================================
// `entry` : { he, fr, ref, dims, text, facts, highHe, material } ; `sizeId` : l'identifiant de MishkanCore.SIZES pour l'affichage en mètres.
function mknFillSheet(box, entry, sizeId) {
    toolClear(box);
    if (!entry) { mknPara(box, t('tools.mkn_sheet_hint')); return; }
    const head = mknEl('div', 'mkn-sheet-head');
    head.appendChild(mknEl('strong', 'mkn-sheet-name', entry.fr));
    const he = mknEl('span', 'mkn-sheet-he', entry.he);
    he.lang = 'he';
    he.dir = 'rtl';
    head.appendChild(he);
    box.appendChild(head);
    if (entry.dims) mknPara(box, entry.dims + mknMetresText(sizeId), 'tool-small mkn-dims');
    if (entry.material) mknPara(box, t('tools.mkn_material', { material: entry.material }), 'tool-small mkn-dims');
    mknPara(box, entry.text);
    if (entry.facts && entry.facts.length) {
        const ul = mknEl('ul', 'hcal-list');
        entry.facts.forEach(f => ul.appendChild(mknEl('li', '', f)));
        box.appendChild(ul);
    }
    mknPara(box, t('tools.mkn_source', { src: entry.ref }), 'tool-small hcal-source');
}

// « (≈ 48 × 24 m) » : la mesure du texte en mètres, selon l'avis choisi sur la longueur de la coudée.
function mknMetresText(sizeId) {
    const sizes = sizeId && MishkanCore.SIZES[sizeId];
    if (!sizes) return '';
    const parts = sizes.map(c => mknNum(MishkanCore.metres(c, mknOpinion)));
    return ' (≈ ' + parts.join(' × ') + ' m)';
}

function mknOpinionControl(parent, onChange) {
    const field = mknEl('div', 'tool-field');
    const label = mknEl('label', '', t('tools.mkn_opinion_label'));
    label.setAttribute('for', 'tool-mkn-opinion');
    const select = document.createElement('select');
    select.id = 'tool-mkn-opinion';
    select.className = 'tool-input';
    MishkanCore.CUBIT_OPINIONS.forEach(op => {
        const opt = document.createElement('option');
        opt.value = op;
        opt.textContent = t('tools.mkn_opinion_' + op, { cm: mknNum(MishkanCore.cubitMetres(op) * 100) });
        select.appendChild(opt);
    });
    select.value = mknOpinion;
    select.onchange = () => { mknOpinion = select.value; onChange(); };
    field.appendChild(label);
    field.appendChild(select);
    parent.appendChild(field);
}

// =========================================================================
// Onglet « Plan »
// =========================================================================
function mknPlanTab(body) {
    const panel = mknEl('section', 'tool-panel');
    const views = mknEl('div', 'tool-history-chips');
    views.setAttribute('role', 'group');
    views.setAttribute('aria-label', t('tools.mkn_view_aria'));
    ['court', 'tabernacle'].forEach(v => {
        const btn = mknEl('button', 'tool-history-chip', t('tools.mkn_view_' + v));
        btn.type = 'button';
        btn.id = 'tool-mkn-view-' + v;
        btn.setAttribute('aria-pressed', mknView === v ? 'true' : 'false');
        btn.onclick = () => { mknView = v; mknSelected = null; mknRender(); };
        views.appendChild(btn);
    });
    panel.appendChild(views);
    mknPara(panel, t('tools.mkn_plan_note_' + mknView));
    panel.appendChild(mknPlanSvg(mknView));
    // La légende : des boutons (accessibles au clavier et assez grands au doigt) qui doublent les éléments du dessin.
    const legend = mknEl('div', 'mkn-legend');
    MKN_NUMBERS[mknView].forEach((id, i) => {
        const btn = mknEl('button', 'mkn-legend-btn', (i + 1) + ' · ' + MishkanCore.ITEMS[id].fr);
        btn.type = 'button';
        btn.dataset.id = id;
        btn.setAttribute('aria-pressed', mknSelected === id ? 'true' : 'false');
        btn.onclick = () => mknSelect(id);
        legend.appendChild(btn);
    });
    panel.appendChild(legend);
    mknOpinionControl(panel, () => { mknRender(); });
    body.appendChild(panel);

    const sheet = mknEl('section', 'tool-panel mkn-sheet');
    sheet.id = 'tool-mkn-sheet';
    body.appendChild(sheet);
    mknFillSheet(sheet, mknSelected ? MishkanCore.ITEMS[mknSelected] : null, mknSelected);
}

function mknSelect(id) {
    mknSelected = id;
    document.querySelectorAll('#tool-mkn-body .mkn-item').forEach(g => g.classList.toggle('is-selected', g.dataset.id === id));
    document.querySelectorAll('#tool-mkn-body .mkn-legend-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'));
    const sheet = toolEl('tool-mkn-sheet');
    if (sheet) mknFillSheet(sheet, MishkanCore.ITEMS[id], id);
}

// Rend un élément du dessin sélectionnable (souris, doigt, clavier).
function mknMakeItem(g, id) {
    g.setAttribute('class', 'mkn-item' + (mknSelected === id ? ' is-selected' : ''));
    g.dataset.id = id;
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', MishkanCore.ITEMS[id].fr);
    g.addEventListener('click', () => mknSelect(id));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mknSelect(id); } });
    return g;
}

// Un trait de cote : une ligne avec deux butées et son texte. `vertical` : le texte est tourné.
function mknDim(svg, x1, y1, x2, y2, label, size) {
    const fs = size || 2.4;
    mknSvg('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'mkn-dim' }, svg);
    const vertical = x1 === x2;
    const tick = 0.6;
    if (vertical) { mknSvg('line', { x1: x1 - tick, y1: y1, x2: x1 + tick, y2: y1, class: 'mkn-dim' }, svg); mknSvg('line', { x1: x1 - tick, y1: y2, x2: x1 + tick, y2: y2, class: 'mkn-dim' }, svg); }
    else { mknSvg('line', { x1: x1, y1: y1 - tick, x2: x1, y2: y1 + tick, class: 'mkn-dim' }, svg); mknSvg('line', { x1: x2, y1: y2 - tick, x2: x2, y2: y2 + tick, class: 'mkn-dim' }, svg); }
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
    const text = mknSvg('text', { x: vertical ? cx - fs * 0.45 : cx, y: vertical ? cy : cy - fs * 0.4, class: 'mkn-dim-text', 'font-size': fs, 'text-anchor': 'middle' }, svg, label);
    if (vertical) text.setAttribute('transform', 'rotate(-90 ' + (cx - fs * 0.45) + ' ' + cy + ')');
}

function mknBadge(parent, n, cx, cy, r) {
    mknSvg('circle', { cx: cx, cy: cy, r: r, class: 'mkn-badge' }, parent);
    mknSvg('text', { x: cx, y: cy + r * 0.38, 'font-size': r * 1.15, class: 'mkn-badge-text', 'text-anchor': 'middle' }, parent, String(n));
}

function mknPlanSvg(view) {
    const M = MishkanCore;
    const num = id => MKN_NUMBERS[view].indexOf(id) + 1;
    if (view === 'court') {
        const svg = mknRoot('-9 -10 124 77', t('tools.mkn_view_court'));
        // La cour : un rectangle de toiles et ses piliers, tous espacés de 5 coudées (20 + 20 + 10 + 3 + 4 + 3 d'après Exode 27).
        const court = mknMakeItem(mknSvg('g', {}, svg), 'court');
        mknSvg('rect', { x: 0, y: 0, width: 100, height: 50, class: 'mkn-court' }, court);
        for (let i = 0; i < 20; i++) { mknSvg('circle', { cx: 2.5 + 5 * i, cy: 0, r: 0.6, class: 'mkn-pillar' }, court); mknSvg('circle', { cx: 2.5 + 5 * i, cy: 50, r: 0.6, class: 'mkn-pillar' }, court); }
        for (let i = 0; i < 10; i++) { mknSvg('circle', { cx: 0, cy: 2.5 + 5 * i, r: 0.6, class: 'mkn-pillar' }, court); }
        [2.5, 7.5, 12.5, 37.5, 42.5, 47.5, 17.5, 22.5, 27.5, 32.5].forEach(y => mknSvg('circle', { cx: 100, cy: y, r: 0.6, class: 'mkn-pillar' }, court));
        // La porte : un rideau de 20 coudées à l'est, entre deux ailes de 15.
        const gate = mknMakeItem(mknSvg('g', {}, svg), 'entrance');
        mknSvg('line', { x1: 100, y1: 15, x2: 100, y2: 35, class: 'mkn-gate' }, gate);
        mknSvg('line', { x1: 100, y1: 15, x2: 100, y2: 35, class: 'mkn-hit' }, gate);
        // Les rectangles du plan.
        const rect = (id) => M.planItem(id);
        const tab = rect('tabernacle');
        const g1 = mknMakeItem(mknSvg('g', {}, svg), 'tabernacle');
        mknSvg('rect', { x: tab.x, y: tab.y, width: tab.w, height: tab.h, class: 'mkn-room' }, g1);
        const altar = rect('altar');
        const ramp = rect('ramp');
        const gr = mknMakeItem(mknSvg('g', {}, svg), 'ramp');
        mknSvg('polygon', { points: [ramp.x, altar.y + altar.h, ramp.x + ramp.w, altar.y + altar.h, ramp.x + ramp.w * 0.7, ramp.y + ramp.h, ramp.x + ramp.w * 0.3, ramp.y + ramp.h].join(' '), class: 'mkn-ramp' }, gr);
        const ga = mknMakeItem(mknSvg('g', {}, svg), 'altar');
        mknSvg('rect', { x: altar.x, y: altar.y, width: altar.w, height: altar.h, class: 'mkn-copper' }, ga);
        [[altar.x, altar.y], [altar.x + altar.w, altar.y], [altar.x, altar.y + altar.h], [altar.x + altar.w, altar.y + altar.h]].forEach(p => mknSvg('rect', { x: p[0] - 0.5, y: p[1] - 0.5, width: 1, height: 1, class: 'mkn-horn' }, ga));
        const laver = rect('laver');
        const gl = mknMakeItem(mknSvg('g', {}, svg), 'laver');
        mknSvg('circle', { cx: laver.x + laver.w / 2, cy: laver.y + laver.h / 2, r: laver.w / 2, class: 'mkn-copper' }, gl);
        // Les numéros.
        mknBadge(svg, num('court'), 7, 7, 3.2);
        mknBadge(svg, num('entrance'), 94.5, 25, 3.2);
        mknBadge(svg, num('tabernacle'), tab.x + tab.w / 2, tab.y + tab.h / 2, 3.2);
        mknBadge(svg, num('altar'), altar.x + altar.w / 2, altar.y + altar.h / 2 - 0.5, 3);
        mknBadge(svg, num('laver'), laver.x + laver.w / 2, laver.y + laver.h + 3.6, 3);
        mknBadge(svg, num('ramp'), ramp.x + ramp.w / 2, ramp.y + ramp.h * 0.6, 3);
        // Cotes et orientation.
        mknDim(svg, 0, 55, 100, 55, t('tools.mkn_dim_cubits', { n: 100 }), 3.6);
        mknDim(svg, -5, 0, -5, 50, t('tools.mkn_dim_cubits', { n: 50 }), 3.6);
        mknDim(svg, 105, 15, 105, 35, '20', 3.6);
        mknDim(svg, 105, 0, 105, 15, '15', 3.2);
        mknDim(svg, 105, 35, 105, 50, '15', 3.2);
        mknDim(svg, 20, 17.5, 50, 17.5, '30', 3.2);
        mknSvg('text', { x: 0, y: -3, class: 'mkn-compass', 'font-size': 3.4, 'text-anchor': 'start' }, svg, t('tools.mkn_west'));
        mknSvg('text', { x: 50, y: -3, class: 'mkn-compass', 'font-size': 3.4, 'text-anchor': 'middle' }, svg, t('tools.mkn_north'));
        mknSvg('text', { x: 100, y: -3, class: 'mkn-compass', 'font-size': 3.4, 'text-anchor': 'end' }, svg, t('tools.mkn_east'));
        return svg;
    }
    // Le Tabernacle de l'intérieur : 30 × 10 coudées, du Saint des saints à l'ouest jusqu'au rideau d'entrée à l'est.
    const svg = mknRoot('11 10.5 48 26.5', t('tools.mkn_view_tabernacle'));
    const walls = mknSvg('rect', { x: 20, y: 20, width: 30, height: 10, class: 'mkn-walls' }, svg);
    const hh = M.planItem('holyOfHolies'), holy = M.planItem('holy');
    const g1 = mknMakeItem(mknSvg('g', {}, svg), 'holyOfHolies');
    mknSvg('rect', { x: hh.x, y: hh.y, width: hh.w, height: hh.h, class: 'mkn-room is-holy' }, g1);
    const g2 = mknMakeItem(mknSvg('g', {}, svg), 'holy');
    mknSvg('rect', { x: holy.x, y: holy.y, width: holy.w, height: holy.h, class: 'mkn-room' }, g2);
    mknSvg('text', { x: hh.x + hh.w / 2, y: hh.y + hh.h + 1.7, class: 'mkn-room-name', 'font-size': 1.3, 'text-anchor': 'middle' }, svg, t('tools.mkn_room_hh'));
    mknSvg('text', { x: holy.x + holy.w / 2, y: holy.y + holy.h + 1.7, class: 'mkn-room-name', 'font-size': 1.3, 'text-anchor': 'middle' }, svg, t('tools.mkn_room_holy'));
    // Les rideaux et leurs piliers.
    M.CURTAINS.forEach(c => {
        const g = mknMakeItem(mknSvg('g', {}, svg), c.id);
        mknSvg('line', { x1: c.x, y1: 20, x2: c.x, y2: 30, class: 'mkn-curtain is-' + c.id }, g);
        mknSvg('line', { x1: c.x, y1: 20, x2: c.x, y2: 30, class: 'mkn-hit' }, g);
        for (let i = 0; i < c.pillars; i++) mknSvg('circle', { cx: c.x, cy: 20 + (10 / c.pillars) * (i + 0.5), r: 0.42, class: c.id === 'parokhet' ? 'mkn-pillar is-gold' : 'mkn-pillar is-gold' }, g);
    });
    const draw = (id, cls, extra) => {
        const r = M.planItem(id);
        const g = mknMakeItem(mknSvg('g', {}, svg), id);
        mknSvg('rect', { x: r.x, y: r.y, width: r.w, height: r.h, class: cls }, g);
        if (extra) extra(g, r);
    };
    draw('ark', 'mkn-gold');
    draw('table', 'mkn-wood');
    draw('menorah', 'mkn-gold', (g, r) => mknSvg('circle', { cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.w / 2, class: 'mkn-gold' }, g));
    draw('goldAltar', 'mkn-gold');
    // Les numéros, à côté de chaque élément.
    const at = { holyOfHolies: [26, 28.3], holy: [43, 25], ark: [25, 22.9], table: [41.3, 21.5], menorah: [41, 28.6], goldAltar: [33.5, 27.2], parokhet: [30, 18.9], massakh: [50, 18.9] };
    Object.keys(at).forEach(id => mknBadge(svg, num(id), at[id][0], at[id][1], 1.15));
    mknDim(svg, 20, 34.2, 50, 34.2, t('tools.mkn_dim_cubits', { n: 30 }), 1.7);
    mknDim(svg, 20, 16.5, 30, 16.5, '10', 1.5);
    mknDim(svg, 30, 16.5, 50, 16.5, '20', 1.5);
    mknDim(svg, 17.8, 20, 17.8, 30, '10', 1.5);
    mknSvg('text', { x: 11.8, y: 12.6, class: 'mkn-compass', 'font-size': 1.5, 'text-anchor': 'start' }, svg, t('tools.mkn_west'));
    mknSvg('text', { x: 35, y: 12.6, class: 'mkn-compass', 'font-size': 1.5, 'text-anchor': 'middle' }, svg, t('tools.mkn_north'));
    mknSvg('text', { x: 58.2, y: 12.6, class: 'mkn-compass', 'font-size': 1.5, 'text-anchor': 'end' }, svg, t('tools.mkn_east'));
    return svg;
}

// =========================================================================
// Onglet « Ustensiles »
// =========================================================================
// Les petits dessins : une vue de face, en 100 × 80, dans les couleurs de la matière (or, cuivre, bois).
const MKN_ICONS = {
    ark(s) {
        mknSvg('rect', { x: 26, y: 40, width: 48, height: 28, class: 'mkn-gold' }, s);
        mknSvg('line', { x1: 26, y1: 46, x2: 74, y2: 46, class: 'mkn-line' }, s);
        mknSvg('rect', { x: 26, y: 36, width: 48, height: 4, class: 'mkn-gold' }, s);
        mknSvg('line', { x1: 8, y1: 62, x2: 92, y2: 62, class: 'mkn-bar' }, s);
        [[26, 62], [74, 62]].forEach(p => mknSvg('circle', { cx: p[0], cy: p[1], r: 2.5, class: 'mkn-ring' }, s));
        // Deux kerouvim, ailes déployées vers le haut, face à face.
        mknSvg('path', { d: 'M46 36 L46 24 Q40 8 30 10 Q38 14 40 26', class: 'mkn-gold-line' }, s);
        mknSvg('path', { d: 'M54 36 L54 24 Q60 8 70 10 Q62 14 60 26', class: 'mkn-gold-line' }, s);
    },
    table(s) {
        mknSvg('rect', { x: 18, y: 36, width: 64, height: 5, class: 'mkn-gold' }, s);
        [[22, 41], [74, 41]].forEach(p => mknSvg('rect', { x: p[0], y: p[1], width: 4, height: 28, class: 'mkn-gold' }, s));
        // Douze gâteaux de pain, en deux piles de six.
        [[26, 0], [58, 0]].forEach(p => { for (let i = 0; i < 6; i++) mknSvg('rect', { x: p[0], y: 33 - 3.6 * (i + 1), width: 16, height: 3, class: 'mkn-bread' }, s); });
    },
    menorah(s) {
        const cx = 50, top = 14;
        mknSvg('rect', { x: 36, y: 68, width: 28, height: 6, class: 'mkn-gold' }, s);
        mknSvg('line', { x1: cx, y1: 68, x2: cx, y2: top, class: 'mkn-gold-line' }, s);
        // Trois branches de chaque côté, de plus en plus longues, partant de la tige à trois hauteurs.
        [[1, 52], [2, 44], [3, 36]].forEach(b => {
            const dx = b[0] * 11, y = b[1];
            mknSvg('path', { d: 'M' + cx + ' ' + y + ' A' + dx + ' ' + (y - top) + ' 0 0 0 ' + (cx + dx) + ' ' + top, class: 'mkn-gold-line' }, s);
            mknSvg('path', { d: 'M' + cx + ' ' + y + ' A' + dx + ' ' + (y - top) + ' 0 0 1 ' + (cx - dx) + ' ' + top, class: 'mkn-gold-line' }, s);
        });
        for (let i = -3; i <= 3; i++) {
            mknSvg('rect', { x: cx + i * 11 - 2.5, y: top - 3, width: 5, height: 4, class: 'mkn-gold' }, s);
            mknSvg('ellipse', { cx: cx + i * 11, cy: top - 7, rx: 1.6, ry: 3, class: 'mkn-flame' }, s);
        }
    },
    goldAltar(s) {
        mknSvg('rect', { x: 38, y: 24, width: 24, height: 46, class: 'mkn-gold' }, s);
        mknSvg('rect', { x: 36, y: 22, width: 28, height: 3, class: 'mkn-gold' }, s);
        [[36, 14], [60, 14]].forEach(p => mknSvg('rect', { x: p[0], y: p[1], width: 4, height: 8, class: 'mkn-gold' }, s));
        mknSvg('line', { x1: 14, y1: 56, x2: 86, y2: 56, class: 'mkn-bar' }, s);
        [[38, 56], [62, 56]].forEach(p => mknSvg('circle', { cx: p[0], cy: p[1], r: 2.4, class: 'mkn-ring' }, s));
        mknSvg('path', { d: 'M46 10 Q42 4 46 0 M54 10 Q50 4 54 0', class: 'mkn-smoke' }, s);
    },
    altar(s) {
        mknSvg('rect', { x: 20, y: 28, width: 60, height: 40, class: 'mkn-copper' }, s);
        [[20, 22], [74, 22]].forEach(p => mknSvg('rect', { x: p[0], y: p[1], width: 6, height: 8, class: 'mkn-horn' }, s));
        [[20, 56], [74, 56]].forEach(p => mknSvg('rect', { x: p[0], y: p[1], width: 6, height: 0.01, class: 'mkn-line' }, s));
        mknSvg('rect', { x: 18, y: 42, width: 64, height: 4, class: 'mkn-copper-dark' }, s);
        // La grille de cuivre en réseau sous le contour.
        for (let x = 22; x <= 78; x += 6) { mknSvg('line', { x1: x, y1: 46, x2: x + 12, y2: 66, class: 'mkn-line' }, s); mknSvg('line', { x1: x + 12, y1: 46, x2: x, y2: 66, class: 'mkn-line' }, s); }
        mknSvg('polygon', { points: '80,68 96,68 80,36', class: 'mkn-ramp' }, s);
        mknSvg('path', { d: 'M44 24 Q40 14 46 8 M54 24 Q50 14 56 8', class: 'mkn-smoke' }, s);
    },
    laver(s) {
        mknSvg('ellipse', { cx: 50, cy: 28, rx: 26, ry: 7, class: 'mkn-copper' }, s);
        mknSvg('path', { d: 'M24 28 Q28 50 42 52 L58 52 Q72 50 76 28', class: 'mkn-copper' }, s);
        mknSvg('rect', { x: 44, y: 52, width: 12, height: 14, class: 'mkn-copper' }, s);
        mknSvg('ellipse', { cx: 50, cy: 68, rx: 20, ry: 5, class: 'mkn-copper' }, s);
        mknSvg('ellipse', { cx: 50, cy: 28, rx: 21, ry: 4.5, class: 'mkn-water' }, s);
    }
};

function mknIcon(id) {
    const svg = mknSvg('svg', { viewBox: '0 0 100 80', class: 'mkn-icon', 'aria-hidden': 'true', focusable: 'false' });
    if (MKN_ICONS[id]) MKN_ICONS[id](svg);
    return svg;
}

function mknCard(entry, iconNode, open, sizeId) {
    const details = mknEl('details', 'hcal-feast mkn-card');
    if (open) details.open = true;
    const summary = document.createElement('summary');
    summary.className = 'mkn-card-summary';
    if (iconNode) summary.appendChild(iconNode);
    const head = mknEl('span', 'hcal-feast-head');
    head.appendChild(mknEl('strong', 'hcal-feast-name', entry.fr));
    if (entry.dims) head.appendChild(mknEl('span', 'hcal-feast-date', entry.dims));
    summary.appendChild(head);
    details.appendChild(summary);
    const content = mknEl('div', 'hcal-feast-body');
    const sheet = mknEl('div', 'mkn-card-sheet');
    mknFillSheet(sheet, entry, sizeId);
    const hebrew = sheet.querySelector('.mkn-sheet-head');
    if (hebrew) hebrew.classList.add('is-compact');
    content.appendChild(sheet);
    details.appendChild(content);
    return details;
}

function mknUtensilsTab(body) {
    const panel = mknEl('section', 'tool-panel');
    mknPara(panel, t('tools.mkn_utensils_intro'));
    mknOpinionControl(panel, () => mknRender());
    body.appendChild(panel);
    const list = mknEl('div', 'hcal-feasts');
    MishkanCore.UTENSIL_ORDER.forEach(id => list.appendChild(mknCard(MishkanCore.ITEMS[id], mknIcon(id), false, id)));
    body.appendChild(list);
    const note = mknEl('section', 'tool-panel');
    note.appendChild(mknEl('h3', 'tool-h', t('tools.mkn_makers_title')));
    mknPara(note, t('tools.mkn_makers'));
    body.appendChild(note);
}

// =========================================================================
// Onglet « Structure »
// =========================================================================
function mknStructureTab(body) {
    const M = MishkanCore;
    const planks = mknEl('section', 'tool-panel');
    planks.appendChild(mknEl('h3', 'tool-h', t('tools.mkn_planks_title')));
    mknPara(planks, t('tools.mkn_planks_intro', { planks: M.plankCount(), sockets: M.socketCount() }));
    planks.appendChild(mknPlanksSvg());
    const keys = mknEl('div', 'mkn-keys');
    [['mkn-key-plank', 'tools.mkn_key_plank'], ['mkn-key-corner', 'tools.mkn_key_corner'], ['mkn-key-post', 'tools.mkn_key_post']].forEach(k => {
        const li = mknEl('span', 'mkn-key');
        li.appendChild(mknEl('i', k[0]));
        li.appendChild(document.createTextNode(' ' + t(k[1])));
        keys.appendChild(li);
    });
    planks.appendChild(keys);
    body.appendChild(planks);

    const layers = mknEl('section', 'tool-panel');
    layers.appendChild(mknEl('h3', 'tool-h', t('tools.mkn_layers_title')));
    mknPara(layers, t('tools.mkn_layers_intro'));
    layers.appendChild(mknLayersSvg());
    const legend = mknEl('div', 'mkn-keys');
    M.LAYERS.forEach(l => {
        const li = mknEl('span', 'mkn-key');
        li.appendChild(mknEl('i', 'mkn-layer is-' + l.color));
        li.appendChild(document.createTextNode(' ' + t('tools.mkn_layer_' + l.id)));
        legend.appendChild(li);
    });
    layers.appendChild(legend);
    body.appendChild(layers);

    const list = mknEl('div', 'hcal-feasts');
    M.STRUCTURE_ORDER.forEach(id => list.appendChild(mknCard(M.STRUCTURE[id], null, false)));
    ['parokhet', 'massakh'].forEach(id => list.appendChild(mknCard(M.ITEMS[id], null, false)));
    body.appendChild(list);
}

// Les planches vues d'en haut : 20 au sud, 20 au nord, 6 à l'ouest et 2 d'angle (les 48 planches de Exode 26:18-25).
function mknPlanksSvg() {
    const M = MishkanCore;
    const svg = mknRoot('14 14 44 23', t('tools.mkn_planks_title'));
    const w = M.TABERNACLE.planks.plankWidth;
    // Rangées nord (y 19) et sud (y 30) : 20 planches de 1,5 coudée, de x = 20 à 50 ; épaisseur d'une coudée.
    for (let i = 0; i < 20; i++) {
        mknSvg('rect', { x: 20 + i * w, y: 19, width: w, height: 1, class: 'mkn-plank' }, svg);
        mknSvg('rect', { x: 20 + i * w, y: 30, width: w, height: 1, class: 'mkn-plank' }, svg);
    }
    // L'ouest : 6 planches de 1,5 coudée entre les deux angles (9 coudées), et 2 planches d'angle.
    for (let i = 0; i < 6; i++) mknSvg('rect', { x: 19, y: 20.5 + i * w, width: 1, height: w, class: 'mkn-plank' }, svg);
    mknSvg('rect', { x: 19, y: 19, width: 1, height: 1.5, class: 'mkn-plank is-corner' }, svg);
    mknSvg('rect', { x: 19, y: 29.5, width: 1, height: 1.5, class: 'mkn-plank is-corner' }, svg);
    // L'est : ouvert, avec le rideau d'entrée sur cinq piliers, et la parokhet sur quatre.
    mknSvg('line', { x1: 50, y1: 20, x2: 50, y2: 30, class: 'mkn-curtain is-massakh' }, svg);
    mknSvg('line', { x1: 30, y1: 20, x2: 30, y2: 30, class: 'mkn-curtain is-parokhet' }, svg);
    for (let i = 0; i < 5; i++) mknSvg('circle', { cx: 50, cy: 21 + 2 * i, r: 0.45, class: 'mkn-pillar is-gold' }, svg);
    for (let i = 0; i < 4; i++) mknSvg('circle', { cx: 30, cy: 21.25 + 2.5 * i, r: 0.45, class: 'mkn-pillar is-gold' }, svg);
    mknDim(svg, 20, 34.6, 50, 34.6, t('tools.mkn_planks_dim'), 1.7);
    mknSvg('text', { x: 35, y: 17.2, class: 'mkn-compass', 'font-size': 1.4, 'text-anchor': 'middle' }, svg, t('tools.mkn_planks_north'));
    mknSvg('text', { x: 18.4, y: 25.3, class: 'mkn-compass', 'font-size': 1.2, 'text-anchor': 'end' }, svg, t('tools.mkn_west'));
    mknSvg('text', { x: 51.2, y: 25.3, class: 'mkn-compass', 'font-size': 1.2, 'text-anchor': 'start' }, svg, t('tools.mkn_east_short'));
    return svg;
}

// Les quatre couches de la toiture, vues en coupe de face : planches d'or, puis tentures de lin, poil de chèvre, béliers rouges, tahach.
function mknLayersSvg() {
    const M = MishkanCore;
    const svg = mknRoot('0 0 100 66', t('tools.mkn_layers_title'));
    const base = 58, left = 30, right = 70;   // un Tabernacle de 10 coudées de large et de haut, dessiné à 4 unités par coudée
    mknSvg('rect', { x: left, y: base - 40, width: right - left, height: 40, class: 'mkn-room' }, svg);
    mknSvg('rect', { x: left - 1.5, y: base - 40, width: 1.5, height: 40, class: 'mkn-plank' }, svg);
    mknSvg('rect', { x: right, y: base - 40, width: 1.5, height: 40, class: 'mkn-plank' }, svg);
    M.LAYERS.forEach((l, i) => {
        const o = 3 + i * 3.2;
        mknSvg('path', { d: 'M' + (left - o) + ' ' + base + ' V' + (base - 40 - o) + ' H' + (right + o) + ' V' + base, class: 'mkn-layer-line is-' + l.color, fill: 'none' }, svg);
    });
    mknSvg('text', { x: 50, y: 64.5, class: 'mkn-dim-text', 'font-size': 3, 'text-anchor': 'middle' }, svg, t('tools.mkn_layers_caption'));
    return svg;
}

// =========================================================================
// Onglet « Cohen »
// =========================================================================
function mknCohenTab(body) {
    const M = MishkanCore;
    const panel = mknEl('section', 'tool-panel');
    const modes = mknEl('div', 'tool-history-chips');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', t('tools.mkn_who_aria'));
    ['all', 'high', 'kippur'].forEach(w => {
        const btn = mknEl('button', 'tool-history-chip', t('tools.mkn_who_' + w));
        btn.type = 'button';
        btn.id = 'tool-mkn-who-' + w;
        btn.setAttribute('aria-pressed', mknWho === w ? 'true' : 'false');
        btn.onclick = () => { mknWho = w; mknSelected = null; mknRender(); };
        modes.appendChild(btn);
    });
    panel.appendChild(modes);
    mknPara(panel, t('tools.mkn_who_note_' + mknWho));
    panel.appendChild(mknFigureSvg());
    // La légende : les vêtements du groupe affiché.
    const list = mknGarmentsOf(mknWho);
    const legend = mknEl('div', 'mkn-legend');
    list.forEach((g, i) => {
        const btn = mknEl('button', 'mkn-legend-btn', (i + 1) + ' · ' + mknGarmentName(g));
        btn.type = 'button';
        btn.dataset.id = g.id;
        btn.setAttribute('aria-pressed', mknSelected === g.id ? 'true' : 'false');
        btn.onclick = () => mknSelectGarment(g.id);
        legend.appendChild(btn);
    });
    panel.appendChild(legend);
    body.appendChild(panel);

    const sheet = mknEl('section', 'tool-panel mkn-sheet');
    sheet.id = 'tool-mkn-sheet';
    body.appendChild(sheet);
    mknFillGarmentSheet(sheet, mknSelected);

    const stones = mknEl('section', 'tool-panel');
    stones.appendChild(mknEl('h3', 'tool-h', t('tools.mkn_stones_title')));
    mknPara(stones, t('tools.mkn_stones_intro'));
    const grid = mknEl('div', 'mkn-stones');
    M.HOSHEN_STONES.forEach((row, r) => row.forEach((st, c) => {
        const cell = mknEl('div', 'mkn-stone');
        cell.style.background = st.color;
        cell.style.color = M.readableOn(st.color);
        const he = mknEl('span', 'mkn-stone-he', st.he);
        he.lang = 'he';
        he.dir = 'rtl';
        cell.appendChild(he);
        cell.appendChild(mknEl('span', 'mkn-stone-fr', st.fr));
        const tribe = mknEl('span', 'mkn-stone-tribe', st.tribe.fr);
        cell.appendChild(tribe);
        cell.title = st.fr + ' · ' + st.tribe.fr + ' · ' + st.hint;
        grid.appendChild(cell);
    }));
    stones.appendChild(grid);
    mknPara(stones, t('tools.mkn_stones_note'));
    body.appendChild(stones);
}

// Les vêtements d'un groupe, dans l'ordre d'affichage.
function mknGarmentsOf(who) {
    const M = MishkanCore;
    if (who === 'all') return M.garmentsOf('all');
    if (who === 'kippur') return M.YOM_KIPPUR_GARMENTS.map(id => M.GARMENTS.find(g => g.id === id));
    return M.garmentsOf('all').concat(M.garmentsOf('high'));
}

// Le nom français d'un vêtement : pour le grand prêtre, le turban s'appelle mitsnefet.
function mknGarmentName(g) { return g.id === 'migbaat' && mknWho === 'high' ? g.highFr : g.fr; }
function mknGarmentHe(g) { return g.id === 'migbaat' && mknWho === 'high' ? g.highHe : g.he; }

function mknFillGarmentSheet(box, id) {
    if (!id) { mknFillSheet(box, null); return; }
    const g = MishkanCore.GARMENTS.find(x => x.id === id);
    mknFillSheet(box, { fr: mknGarmentName(g), he: mknGarmentHe(g), ref: g.ref, text: g.text, material: mknWho === 'kippur' ? t('tools.mkn_linen_white') : g.material });
}

function mknSelectGarment(id) {
    mknSelected = id;
    document.querySelectorAll('#tool-mkn-body .mkn-item').forEach(g => g.classList.toggle('is-selected', g.dataset.id === id));
    document.querySelectorAll('#tool-mkn-body .mkn-legend-btn').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'));
    const sheet = toolEl('tool-mkn-sheet');
    if (sheet) mknFillGarmentSheet(sheet, id);
}

function mknMakeGarment(g, id) {
    const gm = MishkanCore.GARMENTS.find(x => x.id === id);
    g.setAttribute('class', 'mkn-item' + (mknSelected === id ? ' is-selected' : ''));
    g.dataset.id = id;
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', mknGarmentName(gm));
    g.addEventListener('click', () => mknSelectGarment(id));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mknSelectGarment(id); } });
    return g;
}

// La silhouette du prêtre, avec ses vêtements dessinés par couches : tunique, robe, éphod, pectoral, ceinture, turban, plaque. Le caleçon, porté
// dessous, n'est pas visible : il n'apparaît que dans la légende.
function mknFigureSvg() {
    const who = mknWho;
    const list = mknGarmentsOf(who);
    const has = id => list.some(g => g.id === id);
    const linen = who === 'kippur' ? ' is-white' : '';
    const svg = mknRoot('0 -12 160 274', t('tools.mkn_who_' + who));
    svg.classList.add('is-figure');
    const num = id => list.findIndex(g => g.id === id) + 1;
    const badge = (id, x, y) => { if (has(id)) mknBadge(svg, num(id), x, y, 7.5); };
    // Corps : tête, cou, mains.
    mknSvg('circle', { cx: 80, cy: 34, r: 14, class: 'mkn-skin' }, svg);
    mknSvg('rect', { x: 74, y: 44, width: 12, height: 14, class: 'mkn-skin' }, svg);
    mknSvg('circle', { cx: 27, cy: 140, r: 5.5, class: 'mkn-skin' }, svg);
    mknSvg('circle', { cx: 133, cy: 140, r: 5.5, class: 'mkn-skin' }, svg);
    // La tunique : longue, manches jusqu'aux poignets.
    if (has('ketonet')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'ketonet');
        mknSvg('path', { d: 'M62 54 L98 54 L124 72 L134 140 L122 142 L112 94 L112 244 L48 244 L48 94 L38 142 L26 140 L36 72 Z', class: 'mkn-linen' + linen }, g);
        // La robe bleue remplace la partie haute à l'écran : on ne voit alors que le bas et les manches de la tunique.
    }
    if (has('meil')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'meil');
        mknSvg('path', { d: 'M62 54 L98 54 L120 70 L126 120 L112 124 L112 204 L48 204 L48 124 L34 120 L40 70 Z', class: 'mkn-blue' }, g);
        // La bordure : clochettes d'or et grenades en alternance.
        for (let i = 0; i < 8; i++) {
            const x = 52 + i * 8;
            mknSvg(i % 2 === 0 ? 'circle' : 'ellipse', i % 2 === 0 ? { cx: x, cy: 207, r: 2.8, class: 'mkn-bell' } : { cx: x, cy: 207, rx: 2.6, ry: 3.4, class: 'mkn-pomegranate' }, g);
        }
    }
    if (has('efod')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'efod');
        mknSvg('path', { d: 'M62 56 L70 54 L72 74 L88 74 L90 54 L98 56 L108 76 L108 168 L52 168 L52 76 Z', class: 'mkn-efod' }, g);
        [[64, 54], [90, 54]].forEach(p => mknSvg('rect', { x: p[0], y: p[1] - 4, width: 6, height: 8, class: 'mkn-gold' }, g));
    }
    if (has('hoshen')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'hoshen');
        mknSvg('rect', { x: 62, y: 80, width: 36, height: 38, class: 'mkn-gold' }, g);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) mknSvg('rect', { x: 65 + MishkanCore.displayColumn(c) * 10.4, y: 83 + r * 8.6, width: 8.6, height: 7, class: 'mkn-gem', fill: MishkanCore.HOSHEN_STONES[r][c].color }, g);
    }
    if (has('avnet')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'avnet');
        mknSvg('rect', { x: 50, y: 124, width: 60, height: 12, class: 'mkn-belt' + linen }, g);
        mknSvg('path', { d: 'M82 136 L88 158 L96 156 L90 136 Z', class: 'mkn-belt' + linen }, g);
    }
    // Le turban : une coiffe conique de lin ; chez le grand prêtre, avec la plaque d'or sur le front.
    if (has('migbaat')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'migbaat');
        mknSvg('path', { d: 'M64 28 Q66 -2 80 -4 Q94 -2 96 28 Q80 34 64 28 Z', class: 'mkn-linen' + linen }, g);
        for (let i = 0; i < 4; i++) mknSvg('path', { d: 'M65 ' + (14 + i * 4) + ' Q80 ' + (19 + i * 4) + ' 95 ' + (14 + i * 4), class: 'mkn-line' }, g);
    }
    if (has('tsits')) {
        const g = mknMakeGarment(mknSvg('g', {}, svg), 'tsits');
        mknSvg('rect', { x: 68, y: 22, width: 24, height: 7, rx: 1.5, class: 'mkn-gold' }, g);
    }
    // Les numéros, à côté des vêtements, de chaque côté de la silhouette.
    const pos = { migbaat: [112, 14], tsits: [112, 36], hoshen: [132, 100], efod: [28, 96], meil: [136, 190], ketonet: [28, 226], avnet: [136, 142], michnasayim: [80, 252] };
    Object.keys(pos).forEach(id => {
        if (id === 'michnasayim') { if (has('michnasayim')) { mknBadge(svg, num('michnasayim'), 80, 252, 7.5); mknSvg('text', { x: 80, y: 238, class: 'mkn-compass', 'font-size': 8, 'text-anchor': 'middle' }, svg, t('tools.mkn_under')); } return; }
        badge(id, pos[id][0], pos[id][1]);
    });
    return svg;
}

// =========================================================================
// Onglet « Mikdash »
// =========================================================================
function mknMikdashTab(body) {
    const M = MishkanCore;
    const intro = mknEl('section', 'tool-panel');
    mknPara(intro, t('tools.mkn_mikdash_intro'));
    body.appendChild(intro);
    const list = mknEl('div', 'hcal-feasts');
    M.TEMPLE_COLUMNS.forEach((col, i) => {
        const details = mknEl('details', 'hcal-feast mkn-temple is-' + col);
        details.id = 'mkn-temple-' + col;
        if (i === 0) details.open = true;
        const summary = document.createElement('summary');
        const head = mknEl('span', 'hcal-feast-head');
        head.appendChild(mknEl('strong', 'hcal-feast-name', t('tools.mkn_col_' + col)));
        head.appendChild(mknEl('span', 'hcal-feast-date', t('tools.mkn_col_' + col + '_sub')));
        summary.appendChild(head);
        details.appendChild(summary);
        const content = mknEl('div', 'hcal-feast-body');
        M.TEMPLE_ROWS.forEach(row => {
            const block = mknEl('div', 'mkn-row');
            block.appendChild(mknEl('strong', 'mkn-row-label', t('tools.mkn_row_' + row.id)));
            block.appendChild(mknEl('p', 'tool-small', row[col]));
            content.appendChild(block);
        });
        details.appendChild(content);
        list.appendChild(details);
    });
    body.appendChild(list);
    const quote = mknEl('section', 'tool-panel');
    const q = mknEl('blockquote', 'mkn-quote', '« ' + M.TEMPLE_QUOTE.text + ' »');
    quote.appendChild(q);
    mknPara(quote, t('tools.mkn_source', { src: M.TEMPLE_QUOTE.ref }), 'tool-small hcal-source');
    body.appendChild(quote);
    const cal = mknEl('section', 'tool-panel');
    cal.appendChild(mknEl('h3', 'tool-h', t('tools.mkn_year_title')));
    mknPara(cal, t('tools.mkn_year_text'));
    const ul = mknEl('ul', 'hcal-list');
    M.TEMPLE_CALENDAR.forEach(id => ul.appendChild(mknEl('li', '', t('tools.hcal_f_' + id + '_name'))));
    cal.appendChild(ul);
    body.appendChild(cal);
}

// Les liens vers les cartes voisines : on y va depuis ici, « Retour » ramène ici.
function mknOpen(toolId) { openTool(toolId, 'screen-tool-mishkan'); }
