// =========================================================================
// === LA GRANDE FRISE (écran de l'Atelier et de l'onglet « Explorer ») ===
// =========================================================================
// Une frise du monde qui défile de gauche à droite : en haut la règle (à paliers : elle change de vitesse, et le dit) et le ruban des repères français,
// dessous une voie par aire (Europe, Proche-Orient, Afrique, Inde, Asie orientale, Amériques, Océanie) et une voie d'empires qui les traverse. Une rangée = un
// découpage du temps ; les événements du jeu sont des points posés dessus. On touche une période pour sa fiche (et pour la jouer), un point pour tracer une coupe à sa
// date (ce qui se passe ailleurs au même moment), la règle pour tracer une coupe où l'on veut. « Ma progression » colore les points et les barres d'après la
// révision espacée. Les données sont dans js/friseMondeData.js, le moteur dans js/friseMondeCore.js (testé). Tout ce qui vient des données passe par textContent.

const GF_KEY = 'historiaxe_grandefrise_v1';
const GF_GUT = 84;                 // largeur (px) de la gouttière des noms de rangées
const GF_ROW_H = 24;
const GF_ROW_GAP = 3;
const GF_VGUT = 46;                // largeur (px) de la règle de la vue verticale
const GF_VHDR = 66;                // hauteur (px) de l'en-tête des colonnes de la vue verticale
const GF_VERTICAL_MAX = 600;       // sous cette largeur d'écran, la disposition « automatique » est verticale
const GF_MIN_EVENTS = 6;           // en dessous, une période n'est pas jouable
const GF_QUIZ_MAX = 30;
let gfModel = null;
let gfEvents = null;               // événements indexés (voir FriseMonde.indexEvents)
let gfEventsBdd = null;
let gfIndex = null;                // { byAire, byTheme, heat, byId }
let gfPeriodCache = new Map();     // identifiant de période → ses événements
let gfLevel = 1;                   // indice dans FriseMonde.LEVELS
let gfMastery = false;
let gfSelected = null;             // { kind: 'period' | 'event', id }
let gfCut = null;                  // année de la coupe
const gfHidden = new Set();        // aires masquées
const gfFolded = new Set();        // aires repliées
let gfQuizEvents = [];             // les événements de la période en cours de jeu (rejouer)
let gfQuizTitle = '';
let gfLoaded = false;
let gfOrient = 'h';                // 'h' | 'v' | 'auto' : la disposition de la frise (horizontale par défaut, même sur téléphone)
let gfColumns = null;              // les trois colonnes de la vue verticale : [{ aire, row }]
let gfLastVertical = false;
let gfResizeTimer = 0;

function gfNode(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}
function gfView() { return toolEl('gf-view'); }
function gfScale() { return FriseMonde.scale(FriseMonde.LEVELS[gfLevel].k); }
function gfIsVertical() {
    return gfOrient === 'v' || (gfOrient === 'auto' && window.innerWidth <= GF_VERTICAL_MAX);
}
function gfAireName(id) {
    const a = FriseMondeData.AIRES.find(x => x.id === id);
    const fallback = a ? a.name : (id === 'chemin' ? 'Le Chemin du Temps' : id);
    const key = 'grandefrise.aire_' + id.replace('-', '_');
    const label = t(key);
    return label && label !== key ? label : fallback;
}
function gfAireShort(id) {
    const a = FriseMondeData.AIRES.find(x => x.id === id);
    const key = 'grandefrise.aire_short_' + id.replace('-', '_');
    const label = t(key);
    return label && label !== key ? label : (a ? a.short : (id === 'chemin' ? 'Chemin du Temps' : id));
}

// --- Préférences -----------------------------------------------------------------------------------------------------------------------
function gfLoadPrefs() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(GF_KEY)); } catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') return;
    if (Number.isInteger(raw.level) && raw.level >= 0 && raw.level < FriseMonde.LEVELS.length) gfLevel = raw.level;
    gfMastery = raw.mastery === true;
    gfHidden.clear(); (Array.isArray(raw.hidden) ? raw.hidden : []).forEach(id => gfHidden.add(String(id)));
    gfFolded.clear(); (Array.isArray(raw.folded) ? raw.folded : []).forEach(id => gfFolded.add(String(id)));
    // « orientVer » marque les préférences écrites depuis que l'horizontale est le défaut. Avant, le défaut était « auto » (verticale sur téléphone) :
    // un « auto » sans cette marque n'est donc pas un choix, il devient l'horizontale. Les « h » et « v » d'avant sont des choix, on les garde.
    const orientOk = raw.orientVer === 2 ? ['h', 'v', 'auto'].includes(raw.orient) : ['h', 'v'].includes(raw.orient);
    gfOrient = orientOk ? raw.orient : 'h';
    if (Array.isArray(raw.columns) && raw.columns.length === 3 && raw.columns.every(c => c && typeof c.aire === 'string')) {
        gfColumns = raw.columns.map(c => ({ aire: c.aire, row: typeof c.row === 'string' ? c.row : null }));
    }
}
function gfSavePrefs() {
    try { localStorage.setItem(GF_KEY, JSON.stringify({ level: gfLevel, mastery: gfMastery, hidden: [...gfHidden], folded: [...gfFolded], orient: gfOrient, orientVer: 2, columns: gfColumns })); } catch (e) { /* stockage indisponible */ }
}

// --- Données ---------------------------------------------------------------------------------------------------------------------------
// Les événements sont indexés une fois par base chargée (langue, thème ajouté) ; le modèle des périodes une fois pour toutes.
function gfEnsureData() {
    if (!gfModel) gfModel = FriseMonde.build();
    if (!gfEvents || gfEventsBdd !== window.bdd) {
        gfEvents = FriseMonde.indexEvents(getAllEventsWithLocation());
        gfEventsBdd = window.bdd;
        const byAire = {}, byTheme = {}, byId = {}, byKey = {};
        gfEvents.forEach(e => {
            byId[e.id] = e;
            byKey[e.key] = e;
            if (e.aire) (byAire[e.aire] = byAire[e.aire] || []).push(e);
            (byTheme[e.themeId] = byTheme[e.themeId] || []).push(e);
        });
        gfIndex = { byAire, byTheme, byId, byKey, heat: FriseMonde.heat(gfEvents) };
        gfPeriodCache = new Map();
    }
    gfEnsureChemin();
}
// Les mondes du Chemin du Temps, en ruban : une période par monde, avec ses étoiles (js/pathCore.js). Recalculé à chaque ouverture : les étoiles bougent, et
// les titres suivent la langue.
function gfEnsureChemin() {
    if (!gfModel) return;
    if (typeof PathCore === 'undefined' || typeof pathWorldTitle !== 'function') { gfModel.chemin = []; return; }
    const progress = typeof pathProgress === 'function' ? pathProgress() : null;
    gfModel.chemin = FriseMonde.worldPeriods(PathCore.WORLDS, w => pathWorldTitle(w));
    gfModel.chemin.forEach(p => {
        const w = PathCore.WORLDS.find(x => x.id === p.world);
        p.stars = w ? PathCore.worldStars(w, progress) : 0;
        p.maxStars = w ? PathCore.worldMaxStars(w) : 0;
        gfModel.byId[p.id] = p;
    });
}
function gfPeriodEvents(period) {
    let list = gfPeriodCache.get(period.id);
    if (!list) {
        const pool = period.theme ? (gfIndex.byTheme[period.theme] || []) : (gfIndex.byAire[period.aire] || []);
        list = FriseMonde.periodEvents(period, pool);
        gfPeriodCache.set(period.id, list);
    }
    return list;
}

// --- Ouverture -------------------------------------------------------------------------------------------------------------------------
function toolGrandeFriseInit() {
    if (!gfLoaded) { gfLoadPrefs(); gfLoaded = true; }
    gfEnsureData();
    gfSelected = null;
    gfCut = null;
    gfCloseSearch();
    gfToggleMenu(false);
    const input = toolEl('gf-search');
    if (input && !input.dataset.bound) {
        input.dataset.bound = '1';
        input.addEventListener('input', gfOnSearch);
    }
    gfRender(false);
    gfScrollToYear(-800, false);
}

// L'écran visible (hors fenêtres) : c'est là qu'on revient quand on a ouvert la frise depuis une fiche.
function gfCurrentScreenId() {
    const open = Array.from(document.querySelectorAll('body > div')).find(d => d.id && d.id.startsWith('screen-') && !d.classList.contains('hidden'));
    return open ? open.id : 'screen-categories';
}

// Ouvre la frise depuis une autre fiche. `target` : { year, event } (l'événement de la fiche) ou { periodId }.
function openGrandeFrise(from, target) {
    openTool('grandefrise', from || 'screen-categories');
    if (!target) return;
    gfEnsureData();
    if (target.periodId && gfModel.byId[target.periodId]) {
        gfSelected = { kind: 'period', id: target.periodId };
        gfCut = null;
        gfRender(false);
        gfScrollToYear(FriseMonde.midYear(gfModel.byId[target.periodId]), false);
    } else if (typeof target.year === 'number') {
        const evt = target.event;
        const e = evt ? (gfIndex.byKey[FriseMonde.factKey(evt)] || gfIndex.byId[evt.id]) : null;
        gfCut = Math.max(FriseMonde.START, Math.min(FriseMonde.END, target.year));
        gfSelected = e && e.aire ? { kind: 'event', id: e.id } : null;
        // Un point n'est montré qu'à partir du niveau « Siècles » : on y passe pour que l'événement soit visible.
        if (gfSelected && FriseMonde.LEVELS[gfLevel].rang < 2) gfLevel = Math.max(gfLevel, e.rang <= 1 ? 1 : 2);
        gfRender(false);
        gfScrollToYear(gfCut, false);
    }
}

// --- Commandes -------------------------------------------------------------------------------------------------------------------------
function gfSetLevel(index) {
    if (index === gfLevel || index < 0 || index >= FriseMonde.LEVELS.length) return;
    const view = gfView();
    // On garde au centre de l'écran l'année qui y était.
    const vertical = gfIsVertical();
    const centerYear = vertical ? gfScale().year(view.scrollTop + view.clientHeight / 2 - GF_VHDR)
        : gfScale().year(view.scrollLeft + view.clientWidth / 2 - GF_GUT);
    gfLevel = index;
    gfSavePrefs();
    gfRender(true);
    if (vertical) view.scrollTop = Math.max(0, GF_VHDR + gfScale().x(centerYear) - view.clientHeight / 2);
    else view.scrollLeft = Math.max(0, GF_GUT + gfScale().x(centerYear) - view.clientWidth / 2);
}
function gfToggleMastery() {
    gfMastery = !gfMastery;
    gfSavePrefs();
    gfRender(true);
}
function gfToggleAire(id) {
    if (gfHidden.has(id)) gfHidden.delete(id); else gfHidden.add(id);
    gfSavePrefs();
    gfRender(true);
}
function gfSetOrient(mode) {
    if (mode !== 'auto' && mode !== 'h' && mode !== 'v') return;
    gfOrient = mode;
    gfSavePrefs();
    gfRender(false);
    gfScrollToYear(gfCut !== null ? gfCut : -800, false);
}
function gfSetColumn(i, aire, row) {
    if (!gfColumns) gfColumns = FriseMonde.defaultColumns(gfModel);
    gfColumns[i] = { aire, row };
    gfSavePrefs();
    gfRender(true);
}
function gfToggleFold(id) {
    if (gfFolded.has(id)) gfFolded.delete(id); else gfFolded.add(id);
    gfSavePrefs();
    gfRender(true);
}
// `top` (horizontal seulement) : la position verticale à garder ; absente, la frise remonte en haut.
function gfScrollToYear(year, smooth, top) {
    const view = gfView();
    if (!view) return;
    const calm = typeof motionReduced === 'function' ? motionReduced() : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = smooth && !calm ? 'smooth' : 'auto';
    if (gfIsVertical()) view.scrollTo({ left: 0, top: Math.max(0, GF_VHDR + gfScale().x(year) - view.clientHeight / 3), behavior });
    else view.scrollTo({ left: Math.max(0, GF_GUT + gfScale().x(year) - view.clientWidth / 3), top: top === undefined ? 0 : top, behavior });
}
// Horizontale : la position verticale qui met la rangée de la période au centre de la zone visible, c'est-à-dire
// sous l'en-tête collé (la règle des siècles) et au-dessus de la fiche. Sans rangée trouvée, la position ne change pas.
function gfCenteredTopFor(id) {
    const view = gfView();
    if (!view || gfIsVertical()) return undefined;
    const bar = Array.from(view.querySelectorAll('[data-period]')).find(el => el.dataset.period === id);
    if (!bar) return view.scrollTop;
    const hdr = view.querySelector('.gf-hdr');
    const headerH = hdr ? hdr.offsetHeight : 0;
    const viewRect = view.getBoundingClientRect(), barRect = bar.getBoundingClientRect();
    const barCentre = barRect.top - viewRect.top - view.clientTop + view.scrollTop + barRect.height / 2;
    const bandCentre = headerH + (view.clientHeight - headerH) / 2;
    const maxTop = Math.max(0, view.scrollHeight - view.clientHeight);
    return Math.min(maxTop, Math.max(0, Math.round(barCentre - bandCentre)));
}
function gfSelect(kind, id, scroll) {
    gfSelected = { kind, id };
    gfCut = null;
    let year = null;
    if (kind === 'event') {
        const e = gfIndex.byId[id];
        if (e) { gfCut = e.date; year = e.date; }
    } else {
        const p = gfModel.byId[id];
        if (p) year = FriseMonde.midYear(p);
    }
    gfRender(true);
    if (scroll && year !== null) gfScrollToYear(year, true, kind === 'period' ? gfCenteredTopFor(id) : undefined);
}
function gfSetCut(year, scroll) {
    gfSelected = null;
    gfCut = year;
    gfRender(true);
    if (scroll) gfScrollToYear(year, true);
}
function gfClearSheet() {
    gfSelected = null;
    gfCut = null;
    gfRender(true);
}

// --- Barre d'outils ---------------------------------------------------------------------------------------------------------------------
function gfToggleMenu(force) {
    const menu = toolEl('gf-menu'), btn = toolEl('gf-menu-btn');
    if (!menu || !btn) return;
    const open = typeof force === 'boolean' ? force : menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) gfCloseSearch();
}
function gfOpenSearch() {
    gfToggleMenu(false);
    toolEl('gf-toolbar').classList.add('hidden');
    toolEl('gf-searchrow').classList.remove('hidden');
    toolEl('gf-search').focus();
}
function gfCloseSearch() {
    const row = toolEl('gf-searchrow');
    if (!row) return;
    row.classList.add('hidden');
    toolEl('gf-toolbar').classList.remove('hidden');
    const input = toolEl('gf-search');
    if (input) input.value = '';
    gfOnSearch();
}
function gfOnSearch() {
    const box = toolEl('gf-results');
    if (!box) return;
    toolClear(box);
    const q = toolEl('gf-search') ? toolEl('gf-search').value : '';
    if (!gfModel || !q.trim()) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const found = FriseMonde.search(gfModel, gfEvents, q, 12);
    if (!found.length) { box.appendChild(gfNode('span', 'tool-small', t('grandefrise.search_none'))); return; }
    found.forEach(r => {
        const label = r.kind === 'period' ? r.item.name : r.item.titre;
        const b = gfNode('button', 'tool-history-chip', label);
        b.type = 'button';
        b.onclick = () => {
            gfCloseSearch();
            if (r.kind === 'period') {
                gfSelect('period', r.item.id, true);
            } else {
                if (FriseMonde.LEVELS[gfLevel].rang < r.item.rang) gfLevel = Math.min(2, r.item.rang);
                gfSavePrefs();
                gfSelect('event', r.item.id, true);
            }
        };
        box.appendChild(b);
    });
}
function gfRenderControls() {
    const seg = toolEl('gf-levels');
    toolClear(seg);
    ['overview', 'centuries', 'detail'].forEach((id, i) => {
        const b = gfNode('button', 'tool-history-chip', t('grandefrise.level_' + id));
        b.type = 'button';
        b.setAttribute('aria-pressed', gfLevel === i ? 'true' : 'false');
        b.onclick = () => gfSetLevel(i);
        seg.appendChild(b);
    });
    // Le même interrupteur dans la barre (écrans larges) et dans le menu (téléphone).
    ['gf-mastery', 'gf-mastery-menu'].forEach(id => toolEl(id).setAttribute('aria-pressed', gfMastery ? 'true' : 'false'));
    const vertical = gfIsVertical();
    const orient = toolEl('gf-orient');
    toolClear(orient);
    ['auto', 'h', 'v'].forEach(id => {
        const b = gfNode('button', 'tool-history-chip', t('grandefrise.orient_' + id));
        b.type = 'button';
        b.setAttribute('aria-pressed', gfOrient === id ? 'true' : 'false');
        b.onclick = () => gfSetOrient(id);
        orient.appendChild(b);
    });
    // Les aires masquables n'ont de sens qu'en disposition horizontale : en vertical, on choisit trois colonnes.
    toolEl('gf-aires-title').classList.toggle('hidden', vertical);
    toolEl('gf-aires').classList.toggle('hidden', vertical);
    const aires = toolEl('gf-aires');
    toolClear(aires);
    [{ id: 'chemin' }].concat(FriseMondeData.AIRES).forEach(a => {
        const b = gfNode('button', 'tool-history-chip gf-aire-chip');
        b.type = 'button';
        b.style.setProperty('--gf-c', 'var(--gf-' + a.id + ')');
        b.setAttribute('aria-pressed', gfHidden.has(a.id) ? 'false' : 'true');
        b.appendChild(gfNode('i', 'gf-dot'));
        b.appendChild(document.createTextNode(gfAireShort(a.id)));
        b.onclick = () => gfToggleAire(a.id);
        aires.appendChild(b);
    });
    const jumps = toolEl('gf-jumps');
    toolClear(jumps);
    gfModel.ribbon.forEach(p => {
        const b = gfNode('button', 'tool-history-chip', p.name);
        b.type = 'button';
        b.onclick = () => { gfToggleMenu(false); gfScrollToYear(p.from === null ? -800 : p.from, true); };
        jumps.appendChild(b);
    });
}

// --- Rendu -----------------------------------------------------------------------------------------------------------------------------
function gfBar(p, sc, mastery) {
    const cutL = p.from === null || p.from < FriseMonde.START, cutR = p.to === null;
    const left = GF_GUT + (cutL ? 0 : sc.x(p.f));
    const right = GF_GUT + (p.to === null ? sc.x(FriseMonde.END) : sc.x(Math.min(p.t, FriseMonde.END)));
    const el = gfNode('button', 'gf-bar' + (p.approx ? ' is-approx' : '') + (cutL ? ' is-cut-left' : '') + (cutR ? ' is-cut-right' : '')
        + (gfSelected && gfSelected.kind === 'period' && gfSelected.id === p.id ? ' is-selected' : ''));
    el.type = 'button';
    el.dataset.period = p.id;
    el.style.left = left + 'px';
    el.style.width = Math.max(3, right - left) + 'px';
    el.setAttribute('aria-label', p.name + ', ' + FriseMonde.spanLabel(p));
    el.title = p.name + ' (' + FriseMonde.spanLabel(p) + ')';
    el.appendChild(gfNode('span', 'gf-lb', p.name));
    if (p.world) {
        // Un monde du Chemin : le bas de la barre se remplit avec ses étoiles.
        if (p.maxStars && p.stars) {
            const fill = gfNode('span', 'gf-fill');
            fill.style.width = Math.min(100, Math.round(p.stars / p.maxStars * 100)) + '%';
            el.appendChild(fill);
        }
        if (p.icon) el.firstChild.textContent = p.icon + ' ' + p.name;
        if (p.island) el.classList.add('is-island');
    } else if (mastery) {
        const m = FriseMonde.mastery(gfPeriodEvents(p), mastery);
        if (m.pct !== null) {
            const fill = gfNode('span', 'gf-fill');
            fill.style.width = Math.min(100, m.pct) + '%';
            el.appendChild(fill);
        }
    }
    el.onclick = () => gfSelect('period', p.id);
    return el;
}

function gfRender(keepScroll) {
    const view = gfView();
    if (!view || !gfModel) return;
    gfEnsureChemin();
    gfRenderControls();
    const vertical = gfIsVertical();
    gfLastVertical = vertical;
    document.getElementById('screen-tool-grandefrise').classList.toggle('is-vertical', vertical);
    const left = view.scrollLeft, top = view.scrollTop;
    toolClear(view);
    if (vertical) gfBuildVertical(view); else gfBuildHorizontal(view);
    if (keepScroll) { view.scrollLeft = left; view.scrollTop = top; }
    gfRenderSheet();
}

// La disposition horizontale : le temps vers la droite, une voie par aire.
function gfBuildHorizontal(view) {
    const level = FriseMonde.LEVELS[gfLevel], sc = gfScale();
    const width = GF_GUT + sc.width + 220;
    const srs = gfMastery && typeof srsLoad === 'function' ? srsLoad() : null;
    const stage = gfNode('div', 'gf-stage' + (gfMastery ? ' is-mastery' : ''));
    stage.style.width = width + 'px';
    const stub = gfNode('div', 'gf-stubfull');
    stage.appendChild(stub);

    // L'en-tête collé en haut : règle, paliers, repères français.
    const hdr = gfNode('div', 'gf-hdr');
    hdr.style.width = width + 'px';
    const ruler = gfNode('div', 'gf-ruler');
    ruler.style.width = width + 'px';
    const stubHead = gfNode('div', 'gf-stub');
    stubHead.appendChild(gfNode('b', '', t('grandefrise.before_writing')));
    ruler.appendChild(stubHead);
    FriseMonde.ticks(level.k).forEach(tk => {
        const el = gfNode('div', 'gf-tick' + (tk.major ? ' is-major' : ''));
        el.style.left = (GF_GUT + tk.x) + 'px';
        el.appendChild(gfNode('span', '', tk.label));
        ruler.appendChild(el);
    });
    ruler.onclick = ev => {
        const rect = ruler.getBoundingClientRect();
        const x = ev.clientX - rect.left - GF_GUT;
        if (x < FriseMonde.STUB) return;
        gfSetCut(sc.year(x), false);
    };
    hdr.appendChild(ruler);
    const scales = gfNode('div', 'gf-scales');
    scales.style.width = width + 'px';
    scales.appendChild(gfNode('div', 'gf-glab'));
    FriseMonde.strips(level.k).forEach(s => {
        const el = gfNode('span', '', t('grandefrise.scale_step', { n: s.step }));
        el.style.left = (GF_GUT + s.x) + 'px';
        el.style.width = s.w + 'px';
        scales.appendChild(el);
    });
    hdr.appendChild(scales);
    const rib = gfNode('div', 'gf-rib');
    rib.style.width = width + 'px';
    rib.appendChild(gfNode('div', 'gf-glab', t('grandefrise.reperes')));
    gfModel.ribbon.forEach(p => {
        const b = gfBar(p, sc, null);
        b.classList.add('is-rib');
        b.onclick = () => gfSetCut(FriseMonde.midYear(p), false);
        rib.appendChild(b);
    });
    hdr.appendChild(rib);
    stage.appendChild(hdr);

    // Les voies.
    const selectedPeriod = gfSelected && gfSelected.kind === 'period' ? gfModel.byId[gfSelected.id] : null;
    // Le ruban des mondes du Chemin du Temps ouvre la liste des voies.
    const lanes = (gfModel.chemin && gfModel.chemin.length ? [{ id: 'chemin', transversal: true, rows: [{ periods: gfModel.chemin }] }] : []).concat(gfModel.aires);
    lanes.forEach(aire => {
        if (gfHidden.has(aire.id)) return;
        const folded = gfFolded.has(aire.id);
        const lane = gfNode('div', 'gf-lane');
        lane.style.setProperty('--gf-c', 'var(--gf-' + aire.id + ')');
        lane.style.width = width + 'px';
        lane.dataset.aire = aire.id;
        const head = gfNode('div', 'gf-lane-head');
        const pill = gfNode('button', 'gf-pill', (folded ? '▸ ' : '▾ ') + gfAireName(aire.id));
        pill.type = 'button';
        pill.setAttribute('aria-expanded', folded ? 'false' : 'true');
        pill.onclick = () => gfToggleFold(aire.id);
        head.appendChild(pill);
        lane.appendChild(head);
        // Un empire sélectionné : sa durée est surlignée dans chaque aire qu'il traverse.
        if (selectedPeriod && selectedPeriod.aires && selectedPeriod.aires.indexOf(aire.id) >= 0) {
            const ghost = gfNode('div', 'gf-ghost');
            ghost.style.left = (GF_GUT + sc.x(selectedPeriod.f)) + 'px';
            ghost.style.width = Math.max(3, sc.x(selectedPeriod.t) - sc.x(selectedPeriod.f)) + 'px';
            lane.appendChild(ghost);
        }
        if (!folded) {
            const heat = gfNode('div', 'gf-heat');
            heat.title = t('grandefrise.heat_title');
            FriseMonde.heatCells(gfIndex.heat[aire.id], sc).forEach(c => {
                const i = gfNode('i');
                i.style.left = (GF_GUT + c.x) + 'px';
                i.style.width = (c.w + 0.5) + 'px';
                i.style.opacity = c.v.toFixed(2);
                heat.appendChild(i);
            });
            lane.appendChild(heat);
            if (aire.transversal) {
                FriseMonde.packRows(aire.rows[0].periods, sc).forEach(row => {
                    const r = gfNode('div', 'gf-row');
                    row.forEach(p => r.appendChild(gfBar(p, sc, srs)));
                    lane.appendChild(r);
                });
            } else {
                aire.rows.forEach(row => {
                    const r = gfNode('div', 'gf-row');
                    r.appendChild(gfNode('div', 'gf-glab', row.name));
                    row.periods.forEach(p => r.appendChild(gfBar(p, sc, srs)));
                    lane.appendChild(r);
                });
                if (level.rang > 0) {
                    const items = (gfIndex.byAire[aire.id] || [])
                        .filter(e => e.rang <= level.rang && e.date >= FriseMonde.START && e.date < FriseMonde.END)
                        .map(e => ({ id: e.id, year: e.date, label: e.titre, e: e }));
                    const placed = FriseMonde.layoutLabels(items, sc, { maxRows: level.rang >= 2 ? 4 : 3 });
                    if (placed.length) {
                        const rows = Math.max(...placed.map(p => p.row)) + 1;
                        const evRow = gfNode('div', 'gf-events');
                        evRow.style.height = (rows * 20) + 'px';
                        evRow.appendChild(gfNode('div', 'gf-glab', t('grandefrise.row_events')));
                        placed.forEach(p => {
                            const e = p.item.e;
                            const dot = gfNode('button', 'gf-dot-ev' + (srs ? ' is-' + FriseMonde.eventState(e.id, srs) : '')
                                + (gfSelected && gfSelected.kind === 'event' && gfSelected.id === e.id ? ' is-selected' : ''));
                            dot.type = 'button';
                            dot.style.left = (GF_GUT + p.x - 5) + 'px';
                            dot.style.top = (p.row * 20) + 'px';
                            dot.setAttribute('aria-label', e.titre + ', ' + FriseMonde.yearLabel(e.date));
                            dot.title = e.titre + ' (' + FriseMonde.yearLabel(e.date) + ')';
                            dot.appendChild(gfNode('span', '', e.titre));
                            dot.onclick = () => gfSelect('event', e.id);
                            evRow.appendChild(dot);
                        });
                        lane.appendChild(evRow);
                    }
                }
            }
        }
        stage.appendChild(lane);
    });
    if (gfCut !== null) {
        const cut = gfNode('div', 'gf-cut');
        cut.style.left = (GF_GUT + sc.x(gfCut)) + 'px';
        cut.appendChild(gfNode('b', '', FriseMonde.yearLabel(gfCut)));
        stage.appendChild(cut);
    }
    view.appendChild(stage);
}

// La disposition verticale (téléphone) : le temps vers le bas, trois colonnes (une aire et une de ses rangées chacune) à comparer.
function gfColumnHead(col, i) {
    const { aire, row } = FriseMonde.columnRow(gfModel, col);
    const wrap = gfNode('div', 'gf-vcolhead');
    wrap.style.setProperty('--gf-c', 'var(--gf-' + aire.id + ')');
    const selAire = gfNode('select', 'gf-vsel');
    selAire.setAttribute('aria-label', t('grandefrise.col_aire_aria', { n: i + 1 }));
    FriseMonde.columnChoices(gfModel).forEach(a => {
        const o = gfNode('option', '', gfAireShort(a.id));
        o.value = a.id;
        o.selected = a.id === aire.id;
        selAire.appendChild(o);
    });
    selAire.onchange = () => gfSetColumn(i, selAire.value, null);
    const selRow = gfNode('select', 'gf-vsel gf-vsel-row');
    selRow.setAttribute('aria-label', t('grandefrise.col_row_aria', { n: i + 1 }));
    aire.rows.forEach(r => {
        const o = gfNode('option', '', r.name);
        o.value = r.id;
        o.selected = r.id === row.id;
        selRow.appendChild(o);
    });
    selRow.onchange = () => gfSetColumn(i, aire.id, selRow.value);
    wrap.appendChild(selAire);
    wrap.appendChild(selRow);
    return wrap;
}
function gfVBar(p, sc, srs) {
    const cutT = p.from === null || p.from < FriseMonde.START, cutB = p.to === null;
    const top = cutT ? 0 : sc.x(p.f);
    const bottom = p.to === null ? sc.x(FriseMonde.END) : sc.x(Math.min(p.t, FriseMonde.END));
    const el = gfNode('button', 'gf-vbar' + (p.approx ? ' is-approx' : '') + (cutT ? ' is-cut-top' : '') + (cutB ? ' is-cut-bottom' : '')
        + (gfSelected && gfSelected.kind === 'period' && gfSelected.id === p.id ? ' is-selected' : ''));
    el.type = 'button';
    el.dataset.period = p.id;
    el.style.top = top + 'px';
    el.style.height = Math.max(3, bottom - top) + 'px';
    el.setAttribute('aria-label', p.name + ', ' + FriseMonde.spanLabel(p));
    el.title = p.name + ' (' + FriseMonde.spanLabel(p) + ')';
    el.appendChild(gfNode('span', 'gf-lb', p.name));
    if (srs) {
        const m = FriseMonde.mastery(gfPeriodEvents(p), srs);
        if (m.pct !== null) {
            const fill = gfNode('span', 'gf-fill');
            fill.style.height = Math.min(100, m.pct) + '%';
            el.appendChild(fill);
        }
    }
    el.onclick = () => gfSelect('period', p.id);
    return el;
}
function gfBuildVertical(view) {
    const level = FriseMonde.LEVELS[gfLevel], sc = gfScale();
    const srs = gfMastery && typeof srsLoad === 'function' ? srsLoad() : null;
    if (!gfColumns) gfColumns = FriseMonde.defaultColumns(gfModel);
    const stage = gfNode('div', 'gf-vstage' + (gfMastery ? ' is-mastery' : ''));
    stage.style.height = (GF_VHDR + sc.width + 120) + 'px';
    const stub = gfNode('div', 'gf-vstub');
    stub.style.top = GF_VHDR + 'px';
    stub.style.height = FriseMonde.STUB + 'px';
    stub.appendChild(gfNode('b', '', t('grandefrise.before_writing')));
    stage.appendChild(stub);
    const hdr = gfNode('div', 'gf-vhdr');
    hdr.appendChild(gfNode('span', 'gf-vcorner'));
    gfColumns.forEach((col, i) => hdr.appendChild(gfColumnHead(col, i)));
    stage.appendChild(hdr);
    // La règle, à gauche : toucher une année y trace la coupe.
    const ruler = gfNode('div', 'gf-vruler');
    ruler.style.top = GF_VHDR + 'px';
    ruler.style.height = sc.width + 'px';
    FriseMonde.ticks(level.k).forEach(tk => {
        const el = gfNode('div', 'gf-vtick' + (tk.major ? ' is-major' : ''));
        el.style.top = tk.x + 'px';
        el.appendChild(gfNode('span', '', tk.label));
        ruler.appendChild(el);
    });
    ruler.onclick = ev => {
        const y = ev.clientY - ruler.getBoundingClientRect().top;
        if (y < FriseMonde.STUB) return;
        gfSetCut(sc.year(y), false);
    };
    stage.appendChild(ruler);
    gfColumns.forEach((col, i) => {
        const { aire, row } = FriseMonde.columnRow(gfModel, col);
        const c = gfNode('div', 'gf-vcol');
        c.style.setProperty('--gf-i', String(i));
        c.style.setProperty('--gf-c', 'var(--gf-' + aire.id + ')');
        c.style.top = GF_VHDR + 'px';
        c.style.height = sc.width + 'px';
        const heat = gfNode('div', 'gf-vheat');
        FriseMonde.heatCells(gfIndex.heat[aire.id], sc).forEach(cell => {
            const el = gfNode('i');
            el.style.top = cell.x + 'px';
            el.style.height = (cell.w + 0.5) + 'px';
            el.style.opacity = cell.v.toFixed(2);
            heat.appendChild(el);
        });
        c.appendChild(heat);
        row.periods.forEach(p => c.appendChild(gfVBar(p, sc, srs)));
        if (level.rang > 0) {
            const pool = FriseMonde.rowEvents(gfIndex.byAire[aire.id] || [], aire, row)
                .filter(e => e.rang <= level.rang && e.date >= FriseMonde.START && e.date < FriseMonde.END)
                .map(e => ({ id: e.id, year: e.date, e: e }));
            FriseMonde.layoutStack(pool, sc, 26, 2).forEach(pl => {
                const e = pl.item.e;
                const dot = gfNode('button', 'gf-vdot' + (srs ? ' is-' + FriseMonde.eventState(e.id, srs) : '')
                    + (gfSelected && gfSelected.kind === 'event' && gfSelected.id === e.id ? ' is-selected' : ''));
                dot.type = 'button';
                dot.style.top = (pl.y - 5) + 'px';
                dot.setAttribute('aria-label', e.titre + ', ' + FriseMonde.yearLabel(e.date));
                dot.title = e.titre + ' (' + FriseMonde.yearLabel(e.date) + ')';
                dot.appendChild(gfNode('span', '', e.titre));
                dot.onclick = () => gfSelect('event', e.id);
                c.appendChild(dot);
            });
        }
        stage.appendChild(c);
    });
    if (gfCut !== null) {
        const cut = gfNode('div', 'gf-vcut');
        cut.style.top = (GF_VHDR + sc.x(gfCut)) + 'px';
        cut.appendChild(gfNode('b', '', FriseMonde.yearLabel(gfCut)));
        stage.appendChild(cut);
    }
    view.appendChild(stage);
}

// --- La fiche ----------------------------------------------------------------------------------------------------------------------------
function gfChips(periods) {
    const row = gfNode('div', 'gf-chips');
    periods.forEach(p => {
        const b = gfNode('button', 'gf-mc', p.name);
        b.type = 'button';
        b.style.setProperty('--gf-c', 'var(--gf-' + p.aire + ')');
        b.onclick = () => gfSelect('period', p.id, true);
        row.appendChild(b);
    });
    return row;
}
function gfBadge(text, aireId) {
    const b = gfNode('span', 'gf-badge', text);
    if (aireId) b.style.setProperty('--gf-c', 'var(--gf-' + aireId + ')');
    return b;
}
function gfRenderSheet() {
    const box = toolEl('gf-sheet');
    toolClear(box);
    const has = !!gfSelected || gfCut !== null;
    box.classList.toggle('hidden', !has);
    document.getElementById('screen-tool-grandefrise').classList.toggle('has-sheet', has);
    if (!has) return;
    const card = gfNode('article', 'tool-result gf-card');
    const close = gfNode('button', 'gf-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', t('grandefrise.sheet_close'));
    close.onclick = gfClearSheet;
    card.appendChild(close);
    const skip = {};
    gfHidden.forEach(id => { skip[id] = true; });

    if (gfSelected && gfSelected.kind === 'period') {
        const p = gfModel.byId[gfSelected.id];
        if (!p) { box.classList.add('hidden'); return; }
        if (p.world) { gfWorldSheet(card, p, skip); box.appendChild(card); return; }
        card.appendChild(gfNode('h3', 'gf-title', p.name));
        const badges = gfNode('div', 'gf-badges');
        badges.appendChild(gfBadge(gfAireName(p.aire) + (p.row ? ' · ' + p.row : ''), p.aire));
        badges.appendChild(gfBadge(FriseMonde.spanLabel(p)));
        const list = gfPeriodEvents(p);
        if (list.length) badges.appendChild(gfBadge(t('grandefrise.events_count', { count: list.length })));
        card.appendChild(badges);
        if (p.note) card.appendChild(gfNode('p', 'tool-small', p.note));
        if (p.debated) card.appendChild(gfNode('p', 'tool-small tool-debated', t('tools.debated') + ' ' + p.debated));
        if (p.approx) card.appendChild(gfNode('p', 'tool-small', t('grandefrise.approx')));
        if (p.aires) {
            const row = gfNode('div', 'gf-chips');
            row.appendChild(gfNode('span', 'tool-small', t('grandefrise.crosses')));
            p.aires.forEach(a => {
                const c = gfNode('span', 'gf-mc is-static', gfAireShort(a));
                c.style.setProperty('--gf-c', 'var(--gf-' + a + ')');
                row.appendChild(c);
            });
            card.appendChild(row);
        }
        if (typeof srsLoad === 'function' && list.length) {
            const m = FriseMonde.mastery(list, srsLoad());
            if (m.pct !== null) {
                const bar = gfNode('div', 'gf-mbar');
                const fill = gfNode('i');
                fill.style.width = Math.min(100, m.pct) + '%';
                bar.appendChild(fill);
                card.appendChild(bar);
                card.appendChild(gfNode('p', 'tool-small', t('grandefrise.mastery_line', { pct: m.pct, tested: m.tested, total: m.total })));
            }
        }
        const near = p.aire === 'reperes' ? [] : FriseMonde.contemporains(gfModel, p, skip);
        if (near.length) {
            const row = gfNode('div', 'gf-chips');
            row.appendChild(gfNode('span', 'tool-small', t('grandefrise.same_time', { year: FriseMonde.yearLabel(FriseMonde.midYear(p)) })));
            card.appendChild(row);
            card.appendChild(gfChips(near));
        }
        const actions = gfNode('div', 'gen-actions gf-actions');
        const play = gfNode('button', 'btn', t('grandefrise.play'));
        play.type = 'button';
        play.disabled = list.length < GF_MIN_EVENTS;
        play.onclick = () => gfPlay(p);
        actions.appendChild(play);
        const cut = gfNode('button', 'btn btn-secondary', t('grandefrise.cut'));
        cut.type = 'button';
        cut.onclick = () => gfSetCut(FriseMonde.midYear(p), false);
        actions.appendChild(cut);
        card.appendChild(actions);
        if (list.length < GF_MIN_EVENTS) card.appendChild(gfNode('p', 'tool-small', t('grandefrise.play_none')));
    } else if (gfSelected && gfSelected.kind === 'event') {
        const e = gfIndex.byId[gfSelected.id];
        if (!e) { box.classList.add('hidden'); return; }
        card.appendChild(gfNode('h3', 'gf-title', e.titre));
        const badges = gfNode('div', 'gf-badges');
        if (e.aire) badges.appendChild(gfBadge(gfAireName(e.aire), e.aire));
        badges.appendChild(gfBadge(FriseMonde.yearLabel(e.date)));
        if (typeof srsLoad === 'function') {
            const state = FriseMonde.eventState(e.id, srsLoad());
            badges.appendChild(gfBadge(t('grandefrise.state_' + state)));
        }
        card.appendChild(badges);
        card.appendChild(gfElsewhere(e.date, skip));
        const actions = gfNode('div', 'gen-actions gf-actions');
        const open = gfNode('button', 'btn', t('grandefrise.open_event'));
        open.type = 'button';
        open.onclick = () => { if (e.ref && typeof openModal === 'function') openModal(e.ref, null); };
        actions.appendChild(open);
        card.appendChild(actions);
    } else {
        card.appendChild(gfNode('h3', 'gf-title', t('grandefrise.cut_title', { year: FriseMonde.yearLabel(gfCut) })));
        card.appendChild(gfElsewhere(gfCut, skip));
    }
    box.appendChild(card);
}
// La fiche d'un monde du Chemin du Temps : ses bornes, ses étoiles, ce qui se passe ailleurs, et l'accès au Chemin.
function gfWorldSheet(card, p, skip) {
    card.appendChild(gfNode('h3', 'gf-title', p.name));
    const badges = gfNode('div', 'gf-badges');
    badges.appendChild(gfBadge(gfAireName('chemin'), 'chemin'));
    badges.appendChild(gfBadge(FriseMonde.spanLabel(p)));
    badges.appendChild(gfBadge(t('grandefrise.world_stars', { n: p.stars || 0, max: p.maxStars || 0 })));
    card.appendChild(badges);
    const near = FriseMonde.contemporains(gfModel, p, skip);
    if (near.length) {
        card.appendChild(gfNode('p', 'tool-small', t('grandefrise.same_time', { year: FriseMonde.yearLabel(FriseMonde.midYear(p)) })));
        card.appendChild(gfChips(near));
    }
    const actions = gfNode('div', 'gen-actions gf-actions');
    const open = gfNode('button', 'btn', t('grandefrise.open_path'));
    open.type = 'button';
    open.onclick = () => { if (typeof openPath === 'function') openPath(p.island ? p.world : undefined); };
    actions.appendChild(open);
    const cut = gfNode('button', 'btn btn-secondary', t('grandefrise.cut'));
    cut.type = 'button';
    cut.onclick = () => gfSetCut(FriseMonde.midYear(p), false);
    actions.appendChild(cut);
    card.appendChild(actions);
}
// Les périodes en cours une année donnée, une ou deux par aire.
function gfElsewhere(year, skip) {
    const wrap = gfNode('div', 'gf-else');
    wrap.appendChild(gfNode('p', 'tool-small', t('grandefrise.elsewhere', { year: FriseMonde.yearLabel(year) })));
    const act = FriseMonde.activeAt(gfModel, year, skip);
    const list = [];
    Object.keys(act).forEach(id => act[id].slice(0, id === 'empires' ? 3 : 2).forEach(p => list.push(p)));
    wrap.appendChild(gfChips(list));
    return wrap;
}

// --- Jouer une période --------------------------------------------------------------------------------------------------------------------
// Une session de révision limitée aux événements de la période (les incontournables d'abord) : l'écran des modes, puis le jeu choisi ; la fin ramène ici.
function gfPlay(period) {
    const list = gfPeriodEvents(period).filter(e => e.ref);
    if (list.length < GF_MIN_EVENTS) return;
    const essential = shuffleArray(list.filter(e => e.rang <= 2)), others = shuffleArray(list.filter(e => e.rang > 2));
    const picked = essential.concat(others).slice(0, GF_QUIZ_MAX).map(e => e.ref);
    gfQuizEvents = picked;
    gfQuizTitle = period.name;
    revisionKind = 'periode';
    revisionRequestedSize = picked.length;
    revisionMode = true;
    favoritesMode = false;
    dailyChallengeMode = false;
    weeklyChallengeMode = false;
    revisionEvents = shuffleArray(picked.slice());
    showScreen('screen-modes', 'forward');
}

// --- Depuis une fiche d'événement : « Situer sur la Grande Frise » --------------------------------------------------------------------------
// Appelée par openModal. Le bouton manque quand la fiche s'ouvre depuis la frise elle-même, et pour un événement d'avant l'écriture.
function renderModalFriseButton(evt) {
    const row = document.getElementById('modal-frise-row');
    const btn = document.getElementById('modal-frise-btn');
    if (!row || !btn) return;
    const screen = document.getElementById('screen-tool-grandefrise');
    const onFrise = !!screen && !screen.classList.contains('hidden');
    const ready = !onFrise && typeof FriseMonde !== 'undefined' && !!evt && typeof evt.date === 'number' && evt.date >= FriseMonde.START && evt.date <= FriseMonde.END;
    row.classList.toggle('hidden', !ready);
    btn.onclick = ready ? function () {
        const from = gfCurrentScreenId();
        closeModal();
        openGrandeFrise(from, { year: evt.date, event: evt });
    } : null;
}

// Tourner le téléphone (ou redimensionner la fenêtre) change la disposition « automatique » : on redessine quand elle bascule.
window.addEventListener('resize', () => {
    clearTimeout(gfResizeTimer);
    gfResizeTimer = setTimeout(() => {
        const screen = document.getElementById('screen-tool-grandefrise');
        if (!screen || screen.classList.contains('hidden') || !gfModel) return;
        if (gfIsVertical() !== gfLastVertical) { gfRender(false); gfScrollToYear(gfCut !== null ? gfCut : -800, false); }
    }, 150);
});
