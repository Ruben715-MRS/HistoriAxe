// =========================================================================
// === LA CHAÎNE DE TRANSMISSION — PIRKÉ AVOT (écran de la boîte à outils) ===
// =========================================================================
// De Moïse aux maîtres cités dans Pirké Avot : une carte par maître, rangés du haut (Moïse) vers le bas, des traits entre un maître et ses élèves.
// Un maître a souvent plusieurs élèves et un élève plusieurs maîtres : c'est un graphe, pas un arbre (voir js/transmissionCore.js, testé).
// Toucher une carte met en valeur la chaîne qui la relie à Moïse et ouvre sa fiche (maîtres, élèves, source de chaque lien, bouton vers le
// dictionnaire araméen). « A » / « א » choisit la langue des noms. Tout le texte passe par textContent.

const TR_CARD_W = 140;
const TR_ROW_H = 64;
const TR_GAP = 14;
const TR_ROW_GAP = 46;
const TR_ZOOMS = [0.4, 0.55, 0.7, 0.85, 1, 1.25];
let trLang = 'fr';
let trZoomIdx = 3;
let trBuilt = false;
let trBoxes = {};
let trSelected = '';
let trScope = 'all';
const TR_MAX_PER_LINE = 7;

try {
    if (localStorage.getItem('transmissionLang') === 'he') trLang = 'he';
    if (localStorage.getItem('transmissionScope') === 'avot') trScope = 'avot';
} catch (e) { /* stockage indisponible */ }

// Le mode « Pirké Avot » ne montre que les maîtres du traité ; « Tous les tannaïm » y ajoute les autres tannaïm de la Michna (`more`).
function trShown(p) { return trScope === 'all' || !p.more; }

function trName(p) { return trLang === 'he' ? p.he : p.fr; }

function toolTransmissionInit() {
    if (!trBuilt) {
        trBuilt = true;
        document.getElementById('tr-search').addEventListener('input', trOnSearch);
        trEnableMouseDrag(document.getElementById('tr-view'));
        document.addEventListener('keydown', e => { if (e.key === 'Escape') trToggleHelp(false); });
    }
    trToggleHelp(false);
    trSelected = '';
    trApplyLangButtons();
    trApplyScopeButtons();
    trRender();
    trRenderInfo();
    trScrollTo('moche');
}

function trApplyLangButtons() {
    document.getElementById('tr-lang-fr').setAttribute('aria-pressed', trLang === 'fr' ? 'true' : 'false');
    document.getElementById('tr-lang-he').setAttribute('aria-pressed', trLang === 'he' ? 'true' : 'false');
    document.getElementById('tr-view').setAttribute('lang', trLang);
}

function trSetLang(lang) {
    trLang = lang === 'he' ? 'he' : 'fr';
    try { localStorage.setItem('transmissionLang', trLang); } catch (e) { /* stockage indisponible */ }
    trApplyLangButtons();
    trRender();
    trRenderInfo();
}

function trApplyScopeButtons() {
    const total = TransmissionCore.SAGES.length;
    const inAvot = TransmissionCore.SAGES.filter(p => !p.more).length;
    const avot = document.getElementById('tr-scope-avot');
    const all = document.getElementById('tr-scope-all');
    avot.textContent = t('tools.transmission_scope_avot', { n: inAvot });
    all.textContent = t('tools.transmission_scope_all', { n: total });
    avot.setAttribute('aria-pressed', trScope === 'avot' ? 'true' : 'false');
    all.setAttribute('aria-pressed', trScope === 'all' ? 'true' : 'false');
}

function trSetScope(scope) {
    trScope = scope === 'avot' ? 'avot' : 'all';
    try { localStorage.setItem('transmissionScope', trScope); } catch (e) { /* stockage indisponible */ }
    const sel = trSelected && TransmissionCore.byId(trSelected);
    if (sel && !trShown(sel)) trSelected = '';
    trApplyScopeButtons();
    trRender();
    trRenderInfo();
}

function trRole(p) {
    if (!p.role) return '';
    return t('tools.transmission_role_' + p.role);
}

function trBuildCard(p) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'gen-card tr-card is-' + p.grp + (p.group ? ' is-group' : '');
    card.dataset.id = p.id;
    card.setAttribute('lang', trLang);
    card.title = trName(p);
    const name = document.createElement('div');
    name.className = 'gen-name tr-name';
    name.textContent = trName(p);
    card.appendChild(name);
    const role = trRole(p);
    if (role) {
        const badge = document.createElement('span');
        badge.className = 'tr-role is-' + p.role;
        badge.textContent = p.role === 'nassi' ? '♛' : '⚖';
        badge.title = role;
        card.appendChild(badge);
    }
    card.onclick = () => trSelect(p.id);
    return card;
}

// Les maîtres et les liens à mettre en valeur : la chaîne de la personne choisie jusqu'à Moïse, et ses élèves directs.
function trHighlight() {
    if (!trSelected) return null;
    const chain = TransmissionCore.chainTo(trSelected);
    const ids = {};
    chain.ids.forEach(id => { ids[id] = true; });
    const students = {};
    TransmissionCore.studentsOf(trSelected).forEach(x => { students[x.to] = true; });
    const edges = {};
    chain.edges.forEach(x => { edges[x.from + '>' + x.to] = true; });
    TransmissionCore.studentsOf(trSelected).forEach(x => { edges[x.from + '>' + x.to] = 'student'; });
    return { ids: ids, students: students, edges: edges };
}

function trRender() {
    const L = TransmissionCore.layout({ cardWidth: TR_CARD_W, gap: TR_GAP, rowGap: TR_ROW_GAP, rowHeight: () => TR_ROW_H, maxPerLine: TR_MAX_PER_LINE, only: trShown });
    trBoxes = {};
    Object.keys(L.nodes).forEach(id => {
        const n = L.nodes[id];
        trBoxes[id] = { left: n.left, top: n.top, w: TR_CARD_W, h: n.h };
    });
    const scale = TR_ZOOMS[trZoomIdx];
    const sizer = document.getElementById('tr-sizer');
    const stage = document.getElementById('tr-stage');
    sizer.style.width = Math.ceil(L.width * scale + 24) + 'px';
    sizer.style.height = Math.ceil(L.height * scale + 24) + 'px';
    stage.style.width = L.width + 'px';
    stage.style.height = L.height + 'px';
    stage.style.transform = 'scale(' + scale + ')';
    while (stage.firstChild) stage.removeChild(stage.firstChild);

    const hl = trHighlight();
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'gen-lines');
    svg.setAttribute('width', String(L.width));
    svg.setAttribute('height', String(L.height));
    svg.setAttribute('aria-hidden', 'true');
    L.edges.forEach(e => {
        const a = trBoxes[e.from], b = trBoxes[e.to];
        const x1 = a.left + a.w / 2, y1 = a.top + a.h, x2 = b.left + b.w / 2, y2 = b.top, mid = y1 + (y2 - y1) / 2;
        const path = document.createElementNS(NS, 'path');
        path.setAttribute('d', 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + mid + ' ' + x2 + ' ' + mid + ' ' + x2 + ' ' + y2);
        let cls = 'gen-line tr-line is-' + e.kind + (e.doubt ? ' is-far' : '');
        if (hl) cls += hl.edges[e.from + '>' + e.to] ? ' is-chain' : ' is-dim';
        path.setAttribute('class', cls);
        svg.appendChild(path);
    });
    stage.appendChild(svg);

    TransmissionCore.SAGES.filter(trShown).forEach(p => {
        const b = trBoxes[p.id];
        const card = trBuildCard(p);
        card.style.left = b.left + 'px';
        card.style.top = b.top + 'px';
        card.style.width = TR_CARD_W + 'px';
        card.style.height = TR_ROW_H + 'px';
        if (hl) {
            if (hl.ids[p.id]) card.classList.add('is-chain');
            else if (hl.students[p.id]) card.classList.add('is-student');
            else card.classList.add('is-dim');
        }
        if (p.id === trSelected) card.classList.add('is-focus');
        stage.appendChild(card);
    });
}

// Centre la vue sur un maître.
function trScrollTo(id) {
    const b = trBoxes[id];
    if (!b) return;
    const view = document.getElementById('tr-view');
    const scale = TR_ZOOMS[trZoomIdx];
    view.scrollTo({
        left: Math.max(0, (b.left + b.w / 2) * scale - view.clientWidth / 2),
        top: Math.max(0, (b.top + b.h / 2) * scale - view.clientHeight / 3)
    });
}

function trSelect(id) {
    trSelected = trSelected === id ? '' : id;
    trRender();
    trRenderInfo();
}

function trClear() {
    trSelected = '';
    trRender();
    trRenderInfo();
}

function trZoom(delta) {
    const next = Math.min(TR_ZOOMS.length - 1, Math.max(0, trZoomIdx + delta));
    if (next === trZoomIdx) return;
    trZoomIdx = next;
    trRender();
    if (trSelected) trScrollTo(trSelected);
}

function trOnSearch() {
    const box = document.getElementById('tr-results');
    while (box.firstChild) box.removeChild(box.firstChild);
    TransmissionCore.search(document.getElementById('tr-search').value, 8).forEach(p => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'gen-result is-man';
        b.textContent = trName(p);
        b.onclick = () => trGoTo(p.id);
        li.appendChild(b);
        box.appendChild(li);
    });
}

function trGoTo(id) {
    if (!trShown(TransmissionCore.byId(id))) { trScope = 'all'; trApplyScopeButtons(); }
    trSelected = id;
    document.getElementById('tr-search').value = '';
    trOnSearch();
    trRender();
    trRenderInfo();
    trScrollTo(id);
}

// Une ligne « maître / élève » de la fiche : un bouton qui mène à lui, et la source du lien.
function trRelationRow(label, edges, otherKey) {
    const row = document.createElement('div');
    row.className = 'lex-rel';
    const lab = document.createElement('span');
    lab.className = 'tool-small';
    lab.textContent = label;
    row.appendChild(lab);
    edges.filter(x => trShown(TransmissionCore.byId(x[otherKey]))).forEach(x => {
        const other = TransmissionCore.byId(x[otherKey]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip lex-chip';
        btn.textContent = trName(other) + (x.kind === 'pere' ? ' (' + t('tools.transmission_kind_pere') + ')' : x.kind === 'beaupere' ? ' (' + t('tools.transmission_kind_beaupere') + ')' : x.kind === 'second' ? ' (' + t('tools.transmission_kind_second') + ')' : '') + (x.doubt ? ' ?' : '');
        btn.title = x.src;
        btn.onclick = () => trGoTo(other.id);
        row.appendChild(btn);
    });
    return row;
}

function trRenderInfo() {
    const box = document.getElementById('tr-info');
    while (box.firstChild) box.removeChild(box.firstChild);
    if (!trSelected) {
        const hint = document.createElement('p');
        hint.className = 'tool-small tr-hint';
        hint.textContent = t('tools.transmission_hint');
        box.appendChild(hint);
        return;
    }
    const p = TransmissionCore.byId(trSelected);
    const card = document.createElement('article');
    card.className = 'tool-result lex-card';
    const head = document.createElement('div');
    head.className = 'lex-head';
    const he = document.createElement('strong');
    he.className = 'lex-he';
    he.setAttribute('lang', 'he');
    he.setAttribute('dir', 'rtl');
    he.textContent = p.he;
    head.appendChild(he);
    const fr = document.createElement('span');
    fr.className = 'tool-small lex-pos';
    fr.textContent = p.fr;
    head.appendChild(fr);
    card.appendChild(head);

    const facts = [t('tools.transmission_grp_' + p.grp)];
    if (p.avot) facts.push(t('tools.transmission_avot', { ref: p.avot }));
    else facts.push(t(p.more ? 'tools.transmission_other_tanna' : 'tools.transmission_not_in_avot'));
    const role = trRole(p);
    if (role) facts.push(role);
    const meta = document.createElement('p');
    meta.className = 'lex-bio';
    meta.textContent = facts.join(' · ');
    card.appendChild(meta);

    const masters = TransmissionCore.mastersOf(p.id);
    const students = TransmissionCore.studentsOf(p.id);
    if (masters.length) card.appendChild(trRelationRow(t('tools.transmission_masters'), masters, 'from'));
    else if (p.id !== 'moche') {
        const none = document.createElement('p');
        none.className = 'tool-small';
        none.textContent = t('tools.transmission_no_master');
        card.appendChild(none);
    }
    if (students.length) card.appendChild(trRelationRow(t('tools.transmission_students'), students, 'to'));

    if (masters.length) {
        const src = document.createElement('p');
        src.className = 'tool-small';
        src.textContent = t('tools.transmission_sources') + ' ' + masters.map(x => x.src).filter((v, i, a) => v && a.indexOf(v) === i).join(' ; ');
        card.appendChild(src);
    }

    const actions = document.createElement('div');
    actions.className = 'gen-actions';
    if (p.dict && typeof toolGemaraShow === 'function') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn';
        btn.textContent = t('tools.transmission_open_dict');
        btn.onclick = () => { openTool('gemara', 'screen-tool-transmission'); toolGemaraShow('sages', p.dict); };
        actions.appendChild(btn);
    }
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'btn';
    clear.textContent = t('tools.transmission_clear');
    clear.onclick = trClear;
    actions.appendChild(clear);
    card.appendChild(actions);
    box.appendChild(card);
}

// L'aide « ? » : ce que veulent dire les signes des cartes (♛ ⚖), les lignes et les groupes. `open` force l'état ; sans lui, elle bascule.
function trToggleHelp(open) {
    const box = document.getElementById('tr-help');
    const show = typeof open === 'boolean' ? open : box.classList.contains('hidden');
    box.classList.toggle('hidden', !show);
    document.getElementById('tr-help-btn').setAttribute('aria-expanded', show ? 'true' : 'false');
    if (show) box.scrollTop = 0;
}

// Au doigt, la carte défile toute seule ; à la souris, il faut le faire à la main : maintenir le bouton et glisser déplace la vue.
// Un clic sans déplacement (moins de 5 px) reste un clic sur la carte ; après un glissement, le clic qui suit est ignoré, pour ne pas
// choisir une carte par erreur.
function trEnableMouseDrag(view) {
    let drag = null;
    let moved = false;
    view.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop, active: false };
    });
    view.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.active) {
            if (Math.abs(dx) + Math.abs(dy) < 5) return;
            drag.active = true;
            view.classList.add('is-dragging');
            try { view.setPointerCapture(e.pointerId); } catch (err) { /* capture impossible : le glissement marche quand même dans la vue */ }
        }
        view.scrollLeft = drag.left - dx;
        view.scrollTop = drag.top - dy;
    });
    const end = () => {
        if (!drag) return;
        if (drag.active) {
            moved = true;
            setTimeout(() => { moved = false; }, 0);
        }
        view.classList.remove('is-dragging');
        drag = null;
    };
    view.addEventListener('pointerup', end);
    view.addEventListener('pointercancel', end);
    view.addEventListener('click', e => {
        if (!moved) return;
        e.stopPropagation();
        e.preventDefault();
    }, true);
}
