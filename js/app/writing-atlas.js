// =========================================================================
// === L'ATLAS DES ÉCRITURES (écran de l'Atelier) ===
// =========================================================================
// Les grands alphabets et systèmes d'écriture du monde sur une carte (MapLibre, comme l'Atlas des pays et les Cartes historiques). Sans écriture
// choisie, la carte colore chaque pays selon le TYPE de son écriture principale (alphabet, abjad, abugida…) ; en touchant un pays, une zone,
// ou en cherchant/choisissant une écriture, on voit son aire de diffusion et sa fiche : type, époque, statut, un texte dans la graphie d'origine
// avec sa translittération, et les événements de l'app situés dans l'aire pendant l'époque de l'écriture.
//
// L'aire d'une écriture actuelle est composée de pays (assets/geo/countries.json, la même carte que l'Atlas des pays) ; les contours dessinés à la
// main (js/writingCore.js, assets/geo/writing.json) ne servent qu'aux États, empires et régions que les pays décrivent mal. Ils sont approximatifs et
// peuvent déborder sur la mer : le masque de mer des Cartes historiques (js/app/history-maps.js) ne laisse colorée que la terre.
// Règles et données : js/writingCore.js (pur, testé). Contenu **à relire par un enseignant**.

const WRITING_URL = 'assets/geo/writing.json';
const WRITING_DEVICE_FONT = new Set(['chinois', 'japonais', 'hangeul']);
const WRITING_HIGHLIGHT = { light: '#e8590c', dark: '#f2c14e' };

let writingData = null;            // { scripts, byId, frText, overview: Map pays → écriture, zones: Map id → [prepared] }
let writingDataPromise = null;
let writingMap = null;
let writingMapReady = false;
let writingSelected = null;
const writingEventsCache = new Map();

function writingLoad() {
    if (writingData) return Promise.resolve(true);
    if (writingDataPromise) return writingDataPromise;
    writingDataPromise = fetch(WRITING_URL).then(r => (r.ok ? r.json() : Promise.reject(r.status))).then(json => {
        writingData = {
            scripts: json.scripts,
            byId: new Map(json.scripts.map(s => [s.id, s])),
            frText: json.frText,
            overview: WritingCore.overview(json.scripts),
            zones: new Map(json.scripts.map(s => [s.id, WritingCore.preparedZones(s)]))
        };
        return true;
    }).catch(() => { writingDataPromise = null; return false; });
    return writingDataPromise;
}

function toolWritingInit() {
    const status = document.getElementById('tool-writing-status');
    status.textContent = t('tools.writing_loading');
    if (!document.getElementById('tool-writing-legend').firstChild) toolWritingRenderLegend();
    Promise.all([writingLoad(), countriesLoad(), historyLoadLand()]).then(([ok, countries, land]) => {
        if (!ok || !countries) { status.textContent = t('tools.writing_error'); return; }
        status.textContent = '';
        toolWritingRenderSelect();
        if (!writingSelected) toolWritingShowHint();
        return land && typeof atlasLoadLibrary === 'function' ? atlasLoadLibrary() : false;
    }).then(ok => {
        if (ok === undefined) return;
        if (!ok) { status.textContent = t('tools.writing_no_map'); return; }
        writingEnsureMap();
    });
}

function toolWritingShowHint() {
    const panel = document.getElementById('tool-writing-fiche');
    while (panel.firstChild) panel.removeChild(panel.firstChild);
    const p = document.createElement('p');
    p.className = 'tool-small';
    p.textContent = t('tools.writing_hint');
    panel.appendChild(p);
}

// --- La légende et le menu ---------------------------------------------------------------------------
function toolWritingRenderLegend() {
    const holder = document.getElementById('tool-writing-legend');
    WritingCore.TYPES.forEach(type => {
        const li = document.createElement('li');
        const dot = document.createElement('span');
        dot.className = 'tool-history-dot';
        dot.style.background = type.color;
        dot.setAttribute('aria-hidden', 'true');
        li.appendChild(dot);
        li.appendChild(document.createTextNode(' ' + type.id));
        holder.appendChild(li);
    });
}

// Le bouton « ? » de la légende : ce que sont les six types, chacun avec quelques écritures de l'Atlas en exemple.
function toolWritingToggleTypes() {
    const panel = document.getElementById('tool-writing-types');
    const button = document.getElementById('tool-writing-help');
    const open = panel.classList.contains('hidden');
    if (open && !panel.firstChild && writingData) toolWritingRenderTypes();
    panel.classList.toggle('hidden', !open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function toolWritingRenderTypes() {
    const panel = document.getElementById('tool-writing-types');
    WritingCore.TYPES.forEach(type => {
        const block = document.createElement('div');
        block.className = 'tool-writing-type';
        const title = document.createElement('h4');
        title.className = 'tool-h';
        const dot = document.createElement('span');
        dot.className = 'tool-history-dot';
        dot.style.background = type.color;
        dot.setAttribute('aria-hidden', 'true');
        title.append(dot, document.createTextNode(' ' + type.id));
        const about = document.createElement('p');
        about.className = 'tool-small';
        about.textContent = type.about;
        block.append(title, about);
        // Des exemples qu'on peut toucher : les écritures actuelles les plus anciennes du type, puis les autres.
        const examples = writingData.scripts.filter(s => s.type === type.id).sort((a, b) => (a.status === b.status ? a.from - b.from : a.status === 'Actif' ? -1 : 1)).slice(0, 4);
        const list = document.createElement('p');
        list.className = 'tool-small tool-writing-examples';
        list.append(document.createTextNode(t('tools.writing_examples') + ' '));
        examples.forEach((script, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tool-writing-example';
            btn.textContent = script.name;
            btn.onclick = () => toolWritingSelect(script.id);
            if (i) list.append(document.createTextNode(', '));
            list.appendChild(btn);
        });
        block.appendChild(list);
        panel.appendChild(block);
    });
}

function toolWritingRenderSelect() {
    const select = document.getElementById('tool-writing-select');
    if (select.options.length > 1) return;
    WritingCore.groupedByType(writingData.scripts).forEach(group => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.type.id;
        group.items.forEach(script => {
            const option = document.createElement('option');
            option.value = script.id;
            option.textContent = script.name;
            optgroup.appendChild(option);
        });
        select.appendChild(optgroup);
    });
}

function toolWritingPick(id) {
    if (id) toolWritingSelect(id);
}

// --- La carte ------------------------------------------------------------------------------------------
// La carte de base porte, pour chaque pays, la couleur du type de son écriture principale (`wc`) et cette écriture (`ws`).
function writingBaseCollection() {
    const features = countriesData.geo.features.map(f => {
        const sid = writingData.overview.get(f.properties.id);
        const type = sid ? WritingCore.typeOf(writingData.byId.get(sid)) : null;
        return { type: 'Feature', geometry: f.geometry, properties: { id: f.properties.id, ws: sid || '', wc: type ? type.color : '' } };
    });
    return { type: 'FeatureCollection', features };
}

function writingEnsureMap() {
    if (!countriesData || !historyLand || !writingData) return;
    if (writingMap) { writingMap.resize(); return; }
    let map;
    try {
        map = new maplibregl.Map({
            container: 'tool-writing-map',
            style: countriesBuildStyle(),
            bounds: [[-170, -58], [190, 78]],
            fitBoundsOptions: { padding: 6 },
            minZoom: -1,
            maxZoom: 8,
            renderWorldCopies: false,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false
        });
    } catch (e) {
        document.getElementById('tool-writing-status').textContent = t('tools.countries_no_webgl');
        return;
    }
    writingMap = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.touchZoomRotate.disableRotation();
    map.on('load', () => { writingAddLayers(); writingMapReady = true; if (writingSelected) writingShowOnMap(writingData.byId.get(writingSelected), true); });
    map.on('error', () => {});
}

function writingAddLayers() {
    const map = writingMap;
    const theme = countriesTheme();
    const hi = WRITING_HIGHLIGHT[theme];
    const empty = { type: 'FeatureCollection', features: [] };
    map.addSource('base', { type: 'geojson', data: writingBaseCollection() });
    map.addLayer({
        id: 'base-land', type: 'fill', source: 'base',
        paint: { 'fill-color': ['case', ['!=', ['get', 'wc'], ''], ['get', 'wc'], theme === 'dark' ? '#27323f' : '#dfe5ea'], 'fill-opacity': 0.62 }
    });
    // L'aire de l'écriture choisie : ses pays (même source), puis ses zones dessinées.
    map.addLayer({ id: 'area-countries', type: 'fill', source: 'base', filter: ['==', ['get', 'id'], ''], paint: { 'fill-color': hi, 'fill-opacity': 0.72 } });
    map.addSource('zones', { type: 'geojson', data: empty });
    map.addLayer({ id: 'zones-fill', type: 'fill', source: 'zones', paint: { 'fill-color': hi, 'fill-opacity': 0.72 } });
    map.addLayer({ id: 'zones-line', type: 'line', source: 'zones', paint: { 'line-color': hi, 'line-width': 2 } });
    map.addSource('sea', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: historyLand }, tolerance: 0, buffer: 512 });
    map.addLayer({ id: 'sea-mask', type: 'fill', source: 'sea', paint: { 'fill-color': COUNTRIES_OCEAN[theme], 'fill-opacity': 1 } });
    map.addLayer({ id: 'base-borders', type: 'line', source: 'base', paint: { 'line-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'line-width': 0.5, 'line-opacity': 0.8 } });
    // Le berceau : un point (et son nom, qui demande le réseau pour les polices — deux sources, comme les Cartes historiques).
    map.addSource('origin', { type: 'geojson', data: empty });
    map.addSource('origin-name', { type: 'geojson', data: empty });
    map.addLayer({
        id: 'origin-dot', type: 'circle', source: 'origin',
        paint: { 'circle-radius': 6, 'circle-color': theme === 'dark' ? '#f2f5f8' : '#26323f', 'circle-stroke-color': hi, 'circle-stroke-width': 2.5 }
    });
    map.addLayer({
        id: 'origin-label', type: 'symbol', source: 'origin-name',
        layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-offset': [0, 1], 'text-anchor': 'top', 'text-max-width': 8 },
        paint: { 'text-color': theme === 'dark' ? '#e8eef5' : '#26323f', 'text-halo-color': theme === 'dark' ? '#0f1a26' : '#ffffff', 'text-halo-width': 1.5 }
    });
    map.on('click', event => {
        const zone = map.queryRenderedFeatures(event.point, { layers: ['zones-fill'] })[0];
        if (zone) { toolWritingSelect(zone.properties.sid, { fromMap: true }); return; }
        const country = map.queryRenderedFeatures(event.point, { layers: ['base-land'] })[0];
        if (country && country.properties.ws) toolWritingSelect(country.properties.ws, { fromMap: true });
    });
    map.on('mouseenter', 'base-land', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'base-land', () => { map.getCanvas().style.cursor = ''; });
}

function writingShowOnMap(script, fit) {
    if (!writingMap || !writingMapReady || !script) return;
    const ids = script.countries || [];
    writingMap.setFilter('area-countries', ids.length ? ['match', ['get', 'id'], ids, true, false] : ['==', ['get', 'id'], '']);
    writingMap.setPaintProperty('base-land', 'fill-opacity', 0.3);
    writingMap.getSource('zones').setData({ type: 'FeatureCollection', features: WritingCore.zoneFeatures(script) });
    const point = { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: script.origin }, properties: { n: script.originName } }] };
    writingMap.getSource('origin').setData(point);
    writingMap.getSource('origin-name').setData(point);
    if (!fit) return;
    const box = WritingCore.areaBox(script, countriesData.prepared);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Une aire qui couvre le monde (latin) ou une seule bordure : on garde la vue d'ensemble.
    if (!box || box[2] - box[0] > 200) {
        // Une aire qui couvre le monde : si l'on regarde déjà le monde (peu de zoom), on ne bouge rien, plutôt que d'animer vers une vue presque
        // identique (la carte tremblait) ; si l'on est zoomé sur une région, on revient au monde.
        if (writingMap.getZoom() >= 1) writingMap.fitBounds([[-170, -58], [190, 78]], { padding: 6, duration: reduce ? 0 : 700 });
        return;
    }
    const o = script.origin;
    const merged = [Math.min(box[0], o[0]), Math.min(box[1], o[1]), Math.max(box[2], o[0]), Math.max(box[3], o[1])];
    writingMap.fitBounds([[merged[0], merged[1]], [merged[2], merged[3]]], { padding: 40, maxZoom: 6, duration: reduce ? 0 : 700 });
}

// --- La recherche ------------------------------------------------------------------------------------
function toolWritingSearch() {
    const input = document.getElementById('tool-writing-input');
    const list = document.getElementById('tool-writing-results');
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!writingData || !input.value.trim()) { list.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); return; }
    const hits = WritingCore.searchScripts(writingData.scripts, input.value, 8);
    if (!hits.length) {
        const li = document.createElement('li');
        li.className = 'tool-countries-none';
        li.textContent = t('tools.writing_none');
        list.appendChild(li);
    }
    hits.forEach(script => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-countries-hit tool-writing-hit';
        btn.textContent = script.name;
        const type = document.createElement('small');
        type.textContent = script.type + ' · ' + WritingCore.periodText(script);
        btn.appendChild(type);
        btn.onclick = () => toolWritingSelect(script.id, { fromSearch: true });
        li.appendChild(btn);
        list.appendChild(li);
    });
    list.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
}

function toolWritingInputKey(event) {
    if (event.key === 'Enter') {
        const first = document.querySelector('#tool-writing-results .tool-writing-hit');
        if (first) first.click();
        event.preventDefault();
    } else if (event.key === 'Escape') {
        document.getElementById('tool-writing-input').value = '';
        toolWritingSearch();
    }
}

// --- La fiche ------------------------------------------------------------------------------------------
function toolWritingSelect(id, how) {
    if (!writingData) return;
    const script = writingData.byId.get(id);
    if (!script) return;
    // Retoucher l'écriture déjà choisie, sur la carte, ne recadre rien : le recadrage animé vers une vue presque identique faisait trembler la carte.
    const again = writingSelected === id && how && how.fromMap;
    if (again) return;   // la carte et la fiche montrent déjà cette écriture : rien à refaire (ni à reconstruire, ce qui ferait clignoter la fiche)
    writingSelected = id;
    if (how && how.fromSearch) {
        document.getElementById('tool-writing-input').value = '';
        toolWritingSearch();
    }
    document.getElementById('tool-writing-select').value = id;
    writingShowOnMap(script, true);
    toolWritingRenderFiche(script);
    // On montre la CARTE, pas la fiche : la fiche est longue (texte, faits, événements), et la faire défiler dans l'écran chasserait la carte,
    // où l'on vient de voir l'aire de l'écriture. Elle est dessous ; on descend quand on veut la lire. (Un choix fait dans la recherche ou le menu,
    // au-dessus de la carte, ramène la carte à l'écran ; un toucher sur la carte ne bouge rien.)
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('tool-writing-map').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
}

function writingRow(dl, labelKey, value, note) {
    if (!value) return;
    const dt = document.createElement('dt');
    dt.textContent = t('tools.writing_' + labelKey);
    const dd = document.createElement('dd');
    dd.textContent = value;
    if (note) {
        const small = document.createElement('small');
        small.textContent = ' (' + note + ')';
        dd.appendChild(small);
    }
    dl.appendChild(dt);
    dl.appendChild(dd);
}

function toolWritingRenderFiche(script) {
    const panel = document.getElementById('tool-writing-fiche');
    while (panel.firstChild) panel.removeChild(panel.firstChild);
    const type = WritingCore.typeOf(script);
    const head = document.createElement('h3');
    head.className = 'tool-countries-name';
    head.textContent = script.name;
    panel.appendChild(head);
    const badge = document.createElement('p');
    badge.className = 'tool-countries-badge';
    badge.textContent = script.type + ' · ' + WritingCore.periodText(script) + ' · ' + script.status;
    panel.appendChild(badge);

    // Le texte dans la graphie d'origine : `lang` choisit la bonne police de l'appareil, `dir` le sens d'écriture.
    const label = document.createElement('h4');
    label.className = 'tool-h';
    label.textContent = t(script.kind === 'udhr' ? 'tools.writing_sample_udhr' : 'tools.writing_sample_words');
    panel.appendChild(label);
    const sample = document.createElement('p');
    sample.className = 'tool-writing-sample';
    sample.setAttribute('lang', script.lang);
    sample.setAttribute('dir', script.dir);
    sample.textContent = script.text;
    panel.appendChild(sample);
    if (script.translit) {
        const translit = document.createElement('p');
        translit.className = 'tool-writing-translit';
        translit.textContent = script.translit;
        panel.appendChild(translit);
    }
    const meaning = script.kind === 'udhr' ? '« ' + writingData.frText + ' »' : script.meaning;
    if (meaning) {
        const fr = document.createElement('p');
        fr.className = 'tool-small';
        fr.textContent = meaning;
        panel.appendChild(fr);
    }
    // Les écritures qui ont leur police dans l'app (css/fonts.css, « HX Ecritures ») n'ont pas besoin d'avertissement ; seuls le chinois, le
    // japonais et le coréen dépendent des polices de l'appareil (présentes partout, mais pas sur un poste sans police CJK).
    if (WRITING_DEVICE_FONT.has(script.id)) {
        const hint = document.createElement('p');
        hint.className = 'tool-small tool-writing-fonthint';
        hint.textContent = t('tools.writing_font_hint');
        panel.appendChild(hint);
    }

    const dl = document.createElement('dl');
    dl.className = 'tool-countries-facts';
    writingRow(dl, 'type', script.type, type ? type.note : '');
    writingRow(dl, 'period', WritingCore.periodText(script));
    writingRow(dl, 'status', script.status);
    writingRow(dl, 'origin', script.originName);
    writingRow(dl, 'family', script.family);
    writingRow(dl, 'languages', script.langs);
    writingRow(dl, 'where', script.where);
    panel.appendChild(dl);
    const description = document.createElement('p');
    description.className = 'tool-small';
    description.textContent = script.description;
    panel.appendChild(description);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'btn tool-writing-play';
    play.textContent = t('tools.writing_play');
    play.onclick = () => openWritingQuizMenu('screen-tool-writing');
    panel.appendChild(play);

    const events = document.createElement('div');
    events.className = 'tool-countries-events';
    events.id = 'tool-writing-events';
    panel.appendChild(events);
    toolWritingRenderEvents(script);
}

// Les événements de l'app situés dans l'aire de l'écriture, pendant son époque (de son apparition à sa disparition, ou à aujourd'hui).
function toolWritingEventsOf(script) {
    if (writingEventsCache.has(script.id)) return writingEventsCache.get(script.id);
    const zones = writingData.zones.get(script.id);
    const items = [];
    atlasModel.index.forEach(pile => {
        if (pile.prec === 'z') return;
        if (!WritingCore.inArea(script, countriesData.prepared, zones, pile.coords[0], pile.coords[1])) return;
        pile.items.forEach(item => { if (WritingCore.inSpan(script, item.year)) items.push(item); });
    });
    items.sort((a, b) => a.year - b.year);
    writingEventsCache.set(script.id, items);
    return items;
}

function toolWritingRenderEvents(script) {
    const holder = document.getElementById('tool-writing-events');
    if (!holder) return;
    while (holder.firstChild) holder.removeChild(holder.firstChild);
    if (typeof atlasEnsureData !== 'function') return;
    const status = document.createElement('p');
    status.className = 'tool-small';
    status.textContent = t('tools.countries_events_loading');
    holder.appendChild(status);
    atlasEnsureData().then(ok => {
        if (writingSelected !== script.id || document.getElementById('tool-writing-events') !== holder) return;
        while (holder.firstChild) holder.removeChild(holder.firstChild);
        if (!ok || typeof atlasModel === 'undefined' || !atlasModel) return;
        const items = toolWritingEventsOf(script);
        const title = document.createElement('h4');
        title.className = 'tool-h';
        title.textContent = items.length ? t('tools.writing_events_title', { n: items.length }) : t('tools.writing_events_none');
        holder.appendChild(title);
        if (!items.length) return;
        const list = document.createElement('div');
        list.className = 'tool-countries-event-list';
        countriesSample(items, COUNTRIES_EVENT_CAP).forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tool-countries-event';
            const year = document.createElement('strong');
            year.textContent = typeof atlasYearLabel === 'function' ? atlasYearLabel(item.year) : String(item.year);
            btn.appendChild(year);
            btn.appendChild(document.createTextNode(' ' + item.entry.event.titre));
            btn.onclick = () => atlasOpenItem(item);
            list.appendChild(btn);
        });
        holder.appendChild(list);
        if (items.length > COUNTRIES_EVENT_CAP) {
            const more = document.createElement('p');
            more.className = 'tool-small';
            more.textContent = t('tools.countries_events_more', { n: COUNTRIES_EVENT_CAP });
            holder.appendChild(more);
        }
    });
}
