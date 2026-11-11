// =========================================================================
// === LA CARTE PHYSIQUE DU MONDE (écran de l'Atelier) ===
// =========================================================================
// Un relief sans pays ni villes (assets/geo/relief.webp, Natural Earth, déjà projeté en Mercator), sur lequel on pose, par catégories, les fleuves,
// mers, détroits, canaux, lacs, déserts et montagnes de assets/geo/physical.json (voir scripts/geo/20_build_physical.py). Deux façons de s'en servir :
//  - EXPLORER : on touche un tracé (ou on le choisit dans la liste) et la fiche le nomme, la carte s'y cadre ;
//  - JOUER (« où est… ? ») : un nom est donné, on pose un repère, la distance à la FORME donne les points (js/physicalMapsCore.js). Dix manches.
// La case « Frontières » ajoute les contours des pays (ceux de la carte des pays, sans noms) pour mieux se situer : rien de plus, la carte politique est
// celle de l'Atlas. Comme partout dans l'Atelier, rien n'est enregistré, tout texte passe par textContent, et aucun nom n'est écrit sur la carte
// (donc aucune police du réseau) : les noms sont dans la fiche et dans l'invite du jeu.

const PHYS_DATA_URL = 'assets/geo/physical.json';
const PHYS_FACTS_URL = 'assets/geo/physical-facts.json';
const PHYS_RELIEF_URL = 'assets/geo/relief.webp';
// L'image couvre toute la longitude, de 60° S à 80° N (voir build_relief).
const PHYS_RELIEF_COORDS = [[-180, 80], [180, 80], [180, -60], [-180, -60]];
const PHYS_SEA = { light: '#a9c9e3', dark: '#16283a' };
const PHYS_BORDER = { light: '#5b4636', dark: '#e7d9c2' };

let physData = null;          // { items, byId, facts } (facts : { <id>: fiche }, vide si le fichier des fiches n'est pas venu)
let physDataPromise = null;
let physMap = null;
let physMapReady = false;
let physMode = 'explore';
let physWantPlay = false;   // ouvert depuis la Salle de jeux : directement en partie
let physKinds = new Set(PhysicalMapsCore.KINDS.map(k => k.id));
let physSelectedId = null;
let physBordersOn = false;
let physBordersLoaded = false;
let physGuessMarker = null;
let physPopup = null;
let physGame = null;          // { rounds, index, score, phase: 'place' | 'reveal' | 'end', guess, results }

function physLoad() {
    if (physData) return Promise.resolve(true);
    if (physDataPromise) return physDataPromise;
    const get = url => fetch(url).then(r => (r.ok ? r.json() : Promise.reject(r.status)));
    // Les fiches enrichies sont un plus : sans elles (hors-ligne, fichier manquant), la carte, la liste et le jeu marchent quand même.
    const facts = get(PHYS_FACTS_URL).then(doc => doc.facts || {}).catch(() => ({}));
    physDataPromise = Promise.all([get(PHYS_DATA_URL), facts]).then(([doc, factsDoc]) => {
        physData = { items: doc.items, byId: new Map(doc.items.map(it => [it.id, it])), facts: factsDoc };
        return true;
    }).catch(() => {
        physDataPromise = null;   // on pourra réessayer au retour du réseau
        return false;
    });
    return physDataPromise;
}

function physEl(id) { return document.getElementById(id); }

function physTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

// L'entrée de la Salle de jeux (« Jeux géographiques ») : le même écran, ouvert sur le jeu ; « Retour » ramène à la Salle de jeux.
function openPhysicalGame(from) {
    physWantPlay = true;
    openTool('physical', from);
}

function toolPhysicalInit() {
    const status = physEl('tool-physical-status');
    status.textContent = t('tools.physical_loading');
    // On rouvre toujours en exploration (sauf depuis la Salle de jeux), sans partie ni sélection restées de la visite précédente.
    physMode = physWantPlay ? 'play' : 'explore';
    physWantPlay = false;
    physGame = null;
    physSelectedId = null;
    physClearGuess();
    physClosePopup();
    physSetAnswer(null);
    physRenderKinds();
    physApplyMode();
    physLoad().then(ok => {
        if (!ok) { status.textContent = t('tools.physical_error'); return; }
        status.textContent = '';
        physRenderSelect();
        if (physMode === 'play') toolPhysicalStart(); else physShowHint();
        return typeof atlasLoadLibrary === 'function' ? atlasLoadLibrary() : false;
    }).then(ok => {
        if (ok === undefined) return;
        if (!ok) { status.textContent = t('tools.countries_no_map'); return; }
        physEnsureMap();
    });
}

// --- Les choix : mode, catégories, frontières ----------------------------------------------------------------
function physRenderKinds() {
    const box = physEl('tool-physical-kinds');
    while (box.firstChild) box.removeChild(box.firstChild);
    PhysicalMapsCore.KINDS.forEach(kind => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'tool-history-chip';
        chip.setAttribute('aria-pressed', physKinds.has(kind.id) ? 'true' : 'false');
        chip.textContent = kind.icon + ' ' + kind.plural;
        chip.addEventListener('click', () => toolPhysicalKind(kind.id));
        box.appendChild(chip);
    });
}

function toolPhysicalKind(id) {
    if (physKinds.has(id)) physKinds.delete(id); else physKinds.add(id);
    physRenderKinds();
    if (physData) physRenderSelect();
    physApplyFilters();
    if (physSelectedId && !physKinds.has(physData.byId.get(physSelectedId).k)) physSelect(null);
    if (physData) physUpdateMastery();
    // En jeu, changer de catégories ne change pas la partie en cours : elles comptent à la prochaine.
}

function toolPhysicalMode(mode) {
    if (mode === physMode) return;
    physMode = mode;
    physApplyMode();
    physClosePopup();
    if (mode === 'play') {
        physSelect(null);
        if (physData) toolPhysicalStart();
    } else {
        physClearGuess();
        physSetAnswer(null);
        physGame = null;
        // Les marques de maîtrise (« ✓ », « ↻ ») de la liste ont pu changer pendant la partie.
        if (physData) physRenderSelect();
        physShowHint();
    }
}

function physApplyMode() {
    const play = physMode === 'play';
    ['explore', 'play'].forEach(m => physEl('tool-physical-mode-' + m).setAttribute('aria-pressed', m === physMode ? 'true' : 'false'));
    physEl('tool-physical-explore').classList.toggle('hidden', play);
    physEl('tool-physical-play').classList.toggle('hidden', !play);
    physApplyFilters();
}

function toolPhysicalBorders(on) {
    physBordersOn = !!on;
    if (!physBordersOn) { physApplyBorders(); return; }
    // Les contours viennent de la carte des pays (js/app/countries.js) : déjà chargés si l'on y est passé, sinon un seul fichier à aller chercher.
    countriesLoad().then(ok => {
        if (!ok) {
            physEl('tool-physical-borders').checked = false;
            physBordersOn = false;
            physEl('tool-physical-status').textContent = t('tools.countries_error');
            return;
        }
        physApplyBorders();
    });
}

// --- Liste et fiche ------------------------------------------------------------------------------------------
function physSortedActive() {
    return PhysicalMapsCore.KINDS.filter(k => physKinds.has(k.id)).map(kind => ({
        kind,
        items: physData.items.filter(it => it.k === kind.id).sort((a, b) => a.n.localeCompare(b.n, 'fr'))
    }));
}

function physRenderSelect() {
    const select = physEl('tool-physical-select');
    while (select.firstChild) select.removeChild(select.firstChild);
    const first = document.createElement('option');
    first.value = '';
    first.textContent = t('tools.physical_select_placeholder');
    select.appendChild(first);
    const state = physicalStateLoad();
    physSortedActive().forEach(group => {
        const og = document.createElement('optgroup');
        og.label = group.kind.icon + ' ' + group.kind.plural;
        group.items.forEach(it => {
            const option = document.createElement('option');
            option.value = it.id;
            const level = PhysicalMapsCore.masteryOf(state.items[it.id]);
            option.textContent = (level === 'mastered' ? '✓ ' : level === 'weak' ? '↻ ' : '') + PhysicalMapsCore.capitalize(it.n);
            og.appendChild(option);
        });
        select.appendChild(og);
    });
    select.value = physSelectedId && physKinds.has(physData.byId.get(physSelectedId).k) ? physSelectedId : '';
}

function physFiche() {
    const panel = physEl('tool-physical-fiche');
    while (panel.firstChild) panel.removeChild(panel.firstChild);
    return panel;
}

function physShowHint() {
    if (physMode !== 'explore') return;
    const p = document.createElement('p');
    p.className = 'tool-small';
    p.textContent = t('tools.physical_hint');
    physFiche().appendChild(p);
}

function physShowItem(item) {
    const panel = physFiche();
    const kind = PhysicalMapsCore.kindById(item.k);
    const title = document.createElement('h3');
    title.className = 'tool-countries-name';
    title.textContent = kind.icon + ' ' + PhysicalMapsCore.capitalize(item.n);
    panel.appendChild(title);
    physFactsInto(panel, item);
}

// Le sous-type, les lignes de la fiche (longueur, source, pays…), « À retenir », et les mises en garde (tracé à la main, définition discutable).
function physFactsInto(panel, item) {
    const sub = document.createElement('p');
    sub.className = 'tool-small';
    sub.textContent = PhysicalMapsCore.capitalize(item.s);
    panel.appendChild(sub);
    const fact = physData.facts[item.id];
    const rows = PhysicalMapsCore.factRows(item, fact);
    if (rows.length) {
        const list = document.createElement('dl');
        list.className = 'phys-facts';
        rows.forEach(r => {
            const dt = document.createElement('dt');
            dt.textContent = r.label;
            const dd = document.createElement('dd');
            dd.textContent = r.value;
            list.appendChild(dt);
            list.appendChild(dd);
        });
        panel.appendChild(list);
    }
    if (fact && fact.n) {
        const note = document.createElement('p');
        note.className = 'phys-note';
        const lead = document.createElement('strong');
        lead.textContent = t('tools.physical_remember') + ' ';
        note.appendChild(lead);
        note.appendChild(document.createTextNode(fact.n));
        panel.appendChild(note);
    }
    physMasteryInto(panel, item);
    [[item.h, 'tools.physical_hand'], [item.d, 'tools.physical_doubt']].forEach(([flag, key]) => {
        if (!flag) return;
        const warn = document.createElement('p');
        warn.className = 'tool-small';
        warn.textContent = t(key);
        panel.appendChild(warn);
    });
}

// Où l'on en est avec cet élément (rien s'il n'a jamais été joué).
function physMasteryInto(panel, item) {
    const entry = physicalStateLoad().items[item.id];
    const level = PhysicalMapsCore.masteryOf(entry);
    if (level === 'new') return;
    const p = document.createElement('p');
    p.className = 'phys-mastery is-' + level;
    p.textContent = level === 'mastered' ? t('tools.physical_status_mastered')
        : level === 'weak' ? t('tools.physical_status_weak', { ok: entry.ok, n: entry.n })
        : t('tools.physical_status_learning', { ok: entry.ok, n: entry.n });
    panel.appendChild(p);
}

function toolPhysicalPick(id) {
    if (!id) { physSelect(null); return; }
    physSelect(id, true);
}

// Sélectionne un élément (null : aucun) : fiche, surbrillance, cadrage.
function physSelect(id, fit) {
    physSelectedId = id;
    physClosePopup();
    if (physData) physEl('tool-physical-select').value = id || '';
    physApplyHighlight(id);
    if (!id) { physFiche(); physShowHint(); return; }
    const item = physData.byId.get(id);
    physShowItem(item);
    if (fit && physMapReady) physFit(item);
}

function physFit(item, extra) {
    const b = item.b;
    let box = [[b[0], b[1]], [b[2], b[3]]];
    if (extra) box = [[Math.min(box[0][0], extra[0]), Math.min(box[0][1], extra[1])], [Math.max(box[1][0], extra[0]), Math.max(box[1][1], extra[1])]];
    physMap.fitBounds(box, { padding: 36, maxZoom: 5, duration: 500 });
}

// --- La carte ------------------------------------------------------------------------------------------------
function physKindColorExpression() {
    const expr = ['match', ['get', 'k']];
    PhysicalMapsCore.KINDS.forEach(k => expr.push(k.id, k.color));
    expr.push('#444444');
    return expr;
}

function physBuildStyle() {
    const theme = physTheme();
    return {
        version: 8,
        sources: {
            relief: { type: 'image', url: PHYS_RELIEF_URL, coordinates: PHYS_RELIEF_COORDS }
        },
        layers: [
            { id: 'sea', type: 'background', paint: { 'background-color': PHYS_SEA[theme] } },
            { id: 'relief', type: 'raster', source: 'relief', paint: { 'raster-fade-duration': 0, 'raster-brightness-max': theme === 'dark' ? 0.62 : 1, 'raster-resampling': 'linear' } }
        ]
    };
}

function physEnsureMap() {
    if (!physData) return;
    if (physMap) { physMap.resize(); return; }
    let map;
    try {
        map = new maplibregl.Map({
            container: 'tool-physical-map',
            style: physBuildStyle(),
            bounds: [[-180, -58], [180, 78]],
            fitBoundsOptions: { padding: 4 },
            minZoom: -1,
            maxZoom: 6,
            renderWorldCopies: false,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false
        });
    } catch (e) {
        physEl('tool-physical-status').textContent = t('tools.countries_no_webgl');
        return;
    }
    physMap = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.touchZoomRotate.disableRotation();
    map.on('load', () => { physAddLayers(); physMapReady = true; physApplyFilters(); physApplyBorders(); if (physSelectedId) physApplyHighlight(physSelectedId); });
    map.on('click', physOnMapClick);
    // Une image ou un fichier qui ne vient pas (hors-ligne) n'empêche rien : la liste et la fiche marchent sans la carte.
    map.on('error', () => {});
}

function physFeatureCollection() {
    return {
        type: 'FeatureCollection',
        features: physData.items.map(it => ({ type: 'Feature', geometry: it.g, properties: { id: it.id, k: it.k, o: it.s === 'océan' ? 1 : 0 } }))
    };
}

function physAddLayers() {
    const color = physKindColorExpression();
    const polygon = ['==', ['geometry-type'], 'Polygon'];
    const line = ['==', ['geometry-type'], 'LineString'];
    const point = ['==', ['geometry-type'], 'Point'];
    physMap.addSource('phys', { type: 'geojson', data: physFeatureCollection() });
    physMap.addSource('link', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    // Les tracés d'une catégorie, discrets : ils montrent ce qu'on peut toucher sans masquer le relief. Un océan est touchable mais invisible (0,01).
    physMap.addLayer({ id: 'phys-fill', type: 'fill', source: 'phys', filter: polygon, paint: { 'fill-color': color, 'fill-opacity': ['case', ['==', ['get', 'o'], 1], 0.01, 0.1] } });
    physMap.addLayer({ id: 'phys-outline', type: 'line', source: 'phys', filter: polygon, paint: { 'line-color': color, 'line-width': 1, 'line-opacity': 0.6 } });
    physMap.addLayer({ id: 'phys-line', type: 'line', source: 'phys', filter: line, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': ['interpolate', ['linear'], ['zoom'], -1, 1.2, 5, 3], 'line-opacity': 0.85 } });
    // Une bande invisible plus large : un fleuve de 1 pixel ne se toucherait pas au doigt.
    physMap.addLayer({ id: 'phys-hit', type: 'line', source: 'phys', filter: line, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#000000', 'line-width': 20, 'line-opacity': 0.01 } });
    // Les sommets : des points, avec une zone de toucher large (un point de 4 pixels ne se toucherait pas au doigt).
    physMap.addLayer({ id: 'phys-dot', type: 'circle', source: 'phys', filter: point, paint: { 'circle-color': color, 'circle-radius': 4.5, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1.5 } });
    physMap.addLayer({ id: 'phys-dot-hit', type: 'circle', source: 'phys', filter: point, paint: { 'circle-color': '#000000', 'circle-opacity': 0.01, 'circle-radius': 18 } });
    // L'élément choisi (explorer) ou la bonne réponse (jeu).
    physMap.addLayer({ id: 'sel-fill', type: 'fill', source: 'phys', filter: ['all', polygon, ['==', ['get', 'id'], '']], paint: { 'fill-color': color, 'fill-opacity': 0.38 } });
    physMap.addLayer({ id: 'sel-casing', type: 'line', source: 'phys', filter: ['==', ['get', 'id'], ''], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 6.5, 'line-opacity': 0.9 } });
    physMap.addLayer({ id: 'sel-line', type: 'line', source: 'phys', filter: ['==', ['get', 'id'], ''], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': 3.5 } });
    physMap.addLayer({ id: 'sel-dot', type: 'circle', source: 'phys', filter: ['all', point, ['==', ['get', 'id'], '']], paint: { 'circle-color': color, 'circle-radius': 9, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 3 } });
    physMap.addLayer({ id: 'link-line', type: 'line', source: 'link', paint: { 'line-color': '#111827', 'line-width': 2, 'line-dasharray': [2, 2] } });
}

// Frontières : une couche de traits seuls (aucun remplissage, aucun nom), ajoutée au premier besoin et sous les tracés.
function physApplyBorders() {
    if (!physMapReady) return;
    if (physBordersOn && !physBordersLoaded && typeof countriesData !== 'undefined' && countriesData) {
        physMap.addSource('borders', { type: 'geojson', data: countriesData.geo });
        const theme = physTheme();
        physMap.addLayer({
            id: 'borders', type: 'line', source: 'borders',
            paint: { 'line-color': PHYS_BORDER[theme], 'line-width': ['interpolate', ['linear'], ['zoom'], -1, 0.5, 5, 1.2], 'line-opacity': 0.75 }
        }, 'phys-fill');
        physBordersLoaded = true;
    }
    if (physBordersLoaded) physMap.setLayoutProperty('borders', 'visibility', physBordersOn ? 'visible' : 'none');
}

// Ce qui est visible : en exploration, les catégories cochées ; en jeu, rien (ce serait la réponse).
function physApplyFilters() {
    if (!physMapReady) return;
    const kinds = ['literal', Array.from(physKinds)];
    const inKinds = ['in', ['get', 'k'], kinds];
    const polygon = ['==', ['geometry-type'], 'Polygon'];
    const line = ['==', ['geometry-type'], 'LineString'];
    const play = physMode === 'play';
    const shown = play ? ['==', ['get', 'id'], ''] : inKinds;
    physMap.setFilter('phys-fill', ['all', polygon, shown]);
    // Pas de contour aux mers : le leur, tracé en polygones simplifiés, ferait des traits droits en plein océan ; seule la sélection les cerne.
    physMap.setFilter('phys-outline', ['all', polygon, shown, ['!=', ['get', 'k'], 'sea']]);
    physMap.setFilter('phys-line', ['all', line, shown]);
    physMap.setFilter('phys-hit', ['all', line, play ? ['==', ['get', 'id'], ''] : inKinds]);
    const point = ['==', ['geometry-type'], 'Point'];
    physMap.setFilter('phys-dot', ['all', point, shown]);
    physMap.setFilter('phys-dot-hit', ['all', point, shown]);
}

function physApplyHighlight(id) {
    if (!physMapReady) return;
    const same = ['==', ['get', 'id'], id || ''];
    physMap.setFilter('sel-fill', ['all', ['==', ['geometry-type'], 'Polygon'], same]);
    physMap.setFilter('sel-casing', same);
    physMap.setFilter('sel-line', same);
    physMap.setFilter('sel-dot', ['all', ['==', ['geometry-type'], 'Point'], same]);
}

function physSetAnswer(id) {
    physApplyHighlight(id);
    if (physMapReady) physMap.getSource('link').setData({ type: 'FeatureCollection', features: [] });
}

function physClosePopup() {
    if (physPopup) { physPopup.remove(); physPopup = null; }
}

function physOnMapClick(e) {
    if (physMode === 'play') { physPlaceGuess(e.lngLat.lng, e.lngLat.lat); return; }
    const hits = physMap.queryRenderedFeatures(e.point, { layers: ['phys-hit', 'phys-dot-hit', 'phys-fill'] });
    const ids = [];
    hits.forEach(f => { if (ids.indexOf(f.properties.id) === -1) ids.push(f.properties.id); });
    if (ids.length === 0) { physSelect(null); return; }
    const best = PhysicalMapsCore.hitOrder(ids.map(id => physData.byId.get(id)))[0];
    physSelect(best.id, false);
    // Le nom, au doigt, sur la carte : une bulle à texte brut (textContent), sans police du réseau.
    physPopup = new maplibregl.Popup({ closeButton: false, offset: 8 }).setLngLat(e.lngLat).setText(PhysicalMapsCore.capitalize(best.n)).addTo(physMap);
}

// --- Le jeu « où est… ? » ------------------------------------------------------------------------------------
// `review` vrai : « Réviser mes éléments faibles » — dix éléments choisis d'après la maîtrise (à revoir d'abord, puis en cours, puis jamais vus),
// mélangés ; ni record ni trophée de score, moitié moins d'XP. (Appelée par un bouton sans argument : seul `true` compte.)
function toolPhysicalStart(review) {
    const status = physEl('tool-physical-status');
    status.textContent = '';
    if (!physData) return;
    const core = PhysicalMapsCore;
    const items = core.pool(physData.items, Array.from(physKinds));
    if (items.length === 0) {
        physFiche();
        physEl('tool-physical-prompt').textContent = t('tools.physical_empty');
        physEl('tool-physical-progress').textContent = '';
        physUpdateMastery();
        return;
    }
    const isReview = review === true;
    const rounds = isReview
        ? core.draw(core.weakTargets(physicalStateLoad(), items, core.ROUNDS, Math.random), core.ROUNDS, Math.random, true)
        : core.draw(items, core.ROUNDS, Math.random);
    physGame = { kinds: Array.from(physKinds), review: isReview, rounds: rounds, index: 0, score: 0, phase: 'place', guess: null, results: [] };
    physShowRound();
}

// La maîtrise des éléments des catégories choisies : combien de maîtrisés, à revoir, en cours, jamais vus.
function physUpdateMastery() {
    const line = physEl('tool-physical-mastery');
    if (!physData) { line.textContent = ''; return; }
    const c = PhysicalMapsCore.masteryCounts(physicalStateLoad(), PhysicalMapsCore.pool(physData.items, Array.from(physKinds)));
    line.textContent = c.total === 0 ? '' : t('tools.physical_mastery', { mastered: c.mastered, weak: c.weak, learning: c.learning, new: c.new, total: c.total });
}

function physRound() { return physGame.rounds[physGame.index]; }

function physSetButtons(validate, next, again, weak) {
    physEl('tool-physical-validate').classList.toggle('hidden', !validate);
    physEl('tool-physical-next').classList.toggle('hidden', !next);
    physEl('tool-physical-again').classList.toggle('hidden', !again);
    physEl('tool-physical-weak').classList.toggle('hidden', !weak);
}

function physRoundLabel() {
    return t(physGame.review ? 'tools.physical_round_review' : 'tools.physical_round', { n: physGame.index + 1, total: physGame.rounds.length, score: physGame.score });
}

function physShowRound() {
    physClearGuess();
    physSetAnswer(null);
    physClosePopup();
    physGame.phase = 'place';
    physGame.guess = null;
    const item = physRound();
    physEl('tool-physical-progress').textContent = physRoundLabel();
    physEl('tool-physical-prompt').textContent = t('tools.physical_prompt', { name: PhysicalMapsCore.capitalize(item.n), type: item.s });
    physEl('tool-physical-validate').disabled = true;
    // Le choix de réviser n'est offert qu'avant la première réponse : après, il jetterait une partie commencée.
    physSetButtons(true, false, false, physGame.index === 0 && !physGame.review);
    physUpdateMastery();
    const panel = physFiche();
    const hint = document.createElement('p');
    hint.className = 'tool-small';
    hint.textContent = t('tools.physical_tap');
    panel.appendChild(hint);
    if (physMapReady) physMap.fitBounds([[-180, -58], [180, 78]], { padding: 4, duration: 400 });
}

function physClearGuess() {
    if (physGuessMarker) { physGuessMarker.remove(); physGuessMarker = null; }
}

function physPlaceGuess(lon, lat) {
    if (!physGame || physGame.phase !== 'place') return;
    physGame.guess = [lon, lat];
    if (!physGuessMarker) {
        const dot = document.createElement('div');
        dot.className = 'phys-guess';
        physGuessMarker = new maplibregl.Marker({ element: dot }).setLngLat([lon, lat]).addTo(physMap);
    } else {
        physGuessMarker.setLngLat([lon, lat]);
    }
    physEl('tool-physical-validate').disabled = false;
    const panel = physFiche();
    const p = document.createElement('p');
    p.className = 'tool-small';
    p.textContent = t('tools.physical_placed');
    panel.appendChild(p);
}

function toolPhysicalValidate() {
    if (!physGame || physGame.phase !== 'place' || !physGame.guess) return;
    const item = physRound();
    const verdict = PhysicalMapsCore.judge(item, physGame.guess[0], physGame.guess[1]);
    physGame.phase = 'reveal';
    physGame.score += verdict.points;
    physGame.results.push({ item, points: verdict.points, verdict: verdict.verdict });
    // La maîtrise est enregistrée à chaque manche : abandonner ensuite n'en efface rien.
    physicalStateSave(PhysicalMapsCore.trackRound(physicalStateLoad(), item.id, verdict.points >= PhysicalMapsCore.CLOSE_POINTS));
    physSetAnswer(item.id);
    if (physMapReady && verdict.km > 0) {
        physMap.getSource('link').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [physGame.guess, verdict.nearest] } }] });
    }
    physFit(item, physGame.guess);
    physEl('tool-physical-progress').textContent = physRoundLabel();
    const panel = physFiche();
    const result = document.createElement('p');
    result.className = 'phys-result is-' + verdict.verdict;
    result.textContent = t('tools.physical_' + (verdict.verdict === 'exact' ? 'exact' : verdict.verdict === 'close' ? 'close' : 'far'), {
        name: PhysicalMapsCore.capitalize(item.n), km: PhysicalMapsCore.formatKm(verdict.km), points: verdict.points
    });
    panel.appendChild(result);
    physShowItemInto(panel, item);
    const last = physGame.index === physGame.rounds.length - 1;
    physEl('tool-physical-next').textContent = t(last ? 'tools.physical_finish' : 'tools.physical_next');
    physSetButtons(false, true, false);
}

// La fiche complète de l'élément, à la suite du résultat : c'est le moment où l'on retient.
function physShowItemInto(panel, item) {
    const kind = PhysicalMapsCore.kindById(item.k);
    const title = document.createElement('h3');
    title.className = 'tool-countries-name';
    title.textContent = kind.icon + ' ' + PhysicalMapsCore.capitalize(item.n);
    panel.appendChild(title);
    physFactsInto(panel, item);
}

function toolPhysicalNext() {
    if (!physGame || physGame.phase !== 'reveal') return;
    if (physGame.index < physGame.rounds.length - 1) {
        physGame.index++;
        physShowRound();
    } else {
        physShowEnd();
    }
}

function physShowEnd() {
    physGame.phase = 'end';
    physClearGuess();
    physSetAnswer(null);
    const max = physGame.rounds.length * 100;
    physEl('tool-physical-progress').textContent = '';
    physEl('tool-physical-prompt').textContent = t('tools.physical_end', { score: physGame.score, max: max });
    const panel = physFiche();
    const sorted = physGame.results.slice().sort((a, b) => b.points - a.points);
    [[sorted[0], 'tools.physical_end_best'], [sorted[sorted.length - 1], 'tools.physical_end_worst']].forEach(([r, key]) => {
        // Rien à distinguer si toutes les manches valent autant (partie parfaite, ou toutes ratées) ; « à revoir » seulement s'il y a mieux.
        if (!r || sorted[0].points === sorted[sorted.length - 1].points) return;
        const p = document.createElement('p');
        p.className = 'tool-small';
        p.textContent = t(key, { name: PhysicalMapsCore.capitalize(r.item.n), points: r.points });
        panel.appendChild(p);
    });
    physSetButtons(false, false, true, true);
    physRewardLines(panel);
    physUpdateMastery();
    if (physMapReady) physMap.fitBounds([[-180, -58], [180, 78]], { padding: 4, duration: 400 });
}

// Fin d'une partie menée à son terme : placements dans la cible, record de la sélection (enregistré et synchronisé), XP (un cinquième des points,
// comme le Quiz des pays : elle nourrit aussi la ligue de la semaine), trophées, et la série du jour. Ajoute ses lignes à la fiche.
function physRewardLines(panel) {
    const core = PhysicalMapsCore;
    const add = (text, strong) => {
        const p = document.createElement('p');
        p.className = strong ? 'phys-result is-exact' : 'tool-small';
        p.textContent = text;
        panel.appendChild(p);
    };
    const total = physGame.rounds.length;
    const exact = physGame.results.filter(r => r.verdict === 'exact').length;
    add(t('tools.physical_end_exact', { exact: exact, total: total }));
    const key = core.configKey(physGame.kinds);
    // Une révision n'entre ni dans les records ni dans le décompte des parties ; la maîtrise, elle, est déjà enregistrée manche par manche.
    let state = physicalStateLoad();
    if (physGame.review) {
        add(t('tools.physical_review_note'));
    } else {
        const rec = core.recordGame(state, { at: Date.now(), key: key, score: physGame.score, exact: exact, total: total });
        state = rec.state;
        physicalStateSave(state);
        if (!rec.previous) add(t('tools.physical_record_first', { score: physGame.score }));
        else if (rec.isRecord) add(t('tools.physical_record_new', { previous: rec.previous.score }), true);
        else add(t('tools.physical_record_best', { best: rec.previous.score }));
    }
    if (typeof syncPushProgress === 'function') syncPushProgress();
    const xp = core.xpFor(physGame.score, { review: physGame.review });
    if (xp > 0 && typeof awardXP === 'function') {
        const info = awardXP(xp, 'Relief : où est… ?');
        const awarded = info ? info.xpAwarded : 0;
        if (awarded > 0) {
            if (typeof addRecapLogEntry === 'function') addRecapLogEntry(awarded, 0);
            add(t('tools.physical_reward_xp', { n: awarded }), true);
        }
    }
    if (typeof unlockBadge === 'function') {
        const mastered = Object.keys(state.items).filter(id => physData.byId.has(id) && core.masteryOf(state.items[id]) === 'mastered').length;
        const info = { score: physGame.score, total: total, key: key, games: state.games, mastered: mastered };
        // Les trophées de score et de nombre de parties ne se gagnent pas en révision.
        core.badgesEarned(info).filter(id => !physGame.review || id === 'relief_maitre').forEach(unlockBadge);
    }
    if (typeof streakOnGameFinished === 'function') streakOnGameFinished();
}
