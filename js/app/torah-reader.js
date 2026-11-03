// =========================================================================
// === ROULEAU DE LA TORAH (lecteur page par page, rendu façon Tikkoun Korim) ===
// =========================================================================
// Une page du lecteur = une page de la source (data/torah/torah.json, lu par js/torahCore.js), avec les mêmes lignes, les mêmes
// colonnes et les mêmes marges que tikkun.io (akivajgordon/tikkun.io, MIT) : versets à droite, aliyot en bleu à droite, lignes
// justifiées, séparation entre les pages. Le bouton en bas à droite alterne avec voyelles (le qere est surligné) et sans voyelles
// (les consonnes du ketiv) ; la touche Maj. fait la même chose. Le nom en haut suit la paracha visible. Le menu choisit une paracha.
// Les styles `.tk-*` sont adaptés de css/page.css et css/master.css du dépôt tikkun.io. Tout ce qui vient du texte passe par
// textContent (les accolades du qere sont traduites en éléments, jamais en HTML).

const TORAH_READER_ANNOTATIONS_KEY = 'historiaxe_torah_reader_annotations';
let torahReaderBlocks = null;
let torahReaderRanges = null;   // paraschiyot : [{ index, start, end }]
let torahReaderData = null;     // { books, parashot } de data/torah/parashot.json
let torahReaderPages = null;    // pages de la source : [{ start, end }]
let torahReaderFirst = 0;       // première page rendue
let torahReaderNext = 0;        // page suivante à ajouter en bas
let torahReaderParashotPromise = null;
let torahReaderScrollBound = false;
let torahReaderTitleFrame = 0;
const TORAH_READER_PULL_MAX = 120;  // px : de quoi révéler la colonne des aliyot
let torahReaderTouchX = null;
let torahReaderTouchY = null;
let torahReaderPulling = false;

function torahReaderLoadParashot() {
    if (!torahReaderParashotPromise) {
        torahReaderParashotPromise = fetch('data/torah/parashot.json')
            .then(res => { if (!res.ok) throw new Error('parashot HTTP ' + res.status); return res.json(); })
            .catch(err => { torahReaderParashotPromise = null; throw err; });
    }
    return torahReaderParashotPromise;
}

function torahReaderBody() { return toolEl('torah-reader-body'); }

function toolTorahReaderInit() {
    if (!torahReaderScrollBound) {
        torahReaderBody().addEventListener('scroll', torahReaderScheduleTitle, { passive: true });
        torahReaderBody().addEventListener('touchstart', torahReaderTouchStart, { passive: true });
        torahReaderBody().addEventListener('touchmove', torahReaderTouchMove, { passive: true });
        torahReaderBody().addEventListener('touchend', torahReaderTouchEnd, { passive: true });
        torahReaderBody().addEventListener('touchcancel', torahReaderTouchEnd, { passive: true });
        document.addEventListener('keydown', torahReaderShiftKey);
        torahReaderScrollBound = true;
    }
    torahReaderTogglePicker(false);
    torahReaderApplyAnnotations(torahReaderRemembered());
    const msg = toolEl('torah-reader-msg');
    msg.textContent = t('tools.torah_loading');
    toolEl('torah-reader-retry').classList.add('hidden');
    if (torahReaderBlocks) { msg.textContent = ''; torahReaderOpenFirst(); return; }
    Promise.all([TorahCore.load(), torahReaderLoadParashot()]).then(([blocks, data]) => {
        torahReaderBlocks = blocks;
        torahReaderPages = blocks.pages;
        torahReaderData = data;
        torahReaderRanges = TorahCore.parashaRanges(blocks, data.parashot.map(p => ({ book: p.book, c: p.c, v: p.v })));
        msg.textContent = '';
        torahReaderBuildList();
        torahReaderOpenFirst();
    }).catch(() => {
        msg.textContent = t('tools.torah_error');
        toolEl('torah-reader-retry').classList.remove('hidden');
    });
}

function torahReaderOpenFirst() {
    if (torahReaderRanges && torahReaderBody().childElementCount === 0) torahReaderGo(0);
}

// --- Annotations : avec voyelles (qere surligné) ou sans voyelles (ketiv) ----------------------

function torahReaderRemembered() {
    try { return localStorage.getItem(TORAH_READER_ANNOTATIONS_KEY) === 'off' ? 'off' : 'on'; } catch (e) { return 'on'; }
}

// Comme tikkun.io : « on » = annotations activées (avec voyelles), « off » = sans voyelles.
function torahReaderApplyAnnotations(state) {
    const root = toolEl('screen-torah-reader');
    root.classList.toggle('tk-annotations-on', state === 'on');
    root.classList.toggle('tk-annotations-off', state !== 'on');
    const btn = toolEl('torah-reader-vowels');
    const on = state === 'on';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const label = t(on ? 'tools.torah_reader_vowels_off' : 'tools.torah_reader_vowels_on');
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

function torahReaderToggleVowels() {
    const next = toolEl('screen-torah-reader').classList.contains('tk-annotations-on') ? 'off' : 'on';
    try { localStorage.setItem(TORAH_READER_ANNOTATIONS_KEY, next); } catch (e) { /* stockage indisponible : valable pour cette session */ }
    torahReaderApplyAnnotations(next);
}

// La touche Maj. bascule, comme dans tikkun.io, sauf quand on tape dans un champ.
function torahReaderShiftKey(event) {
    if (event.key !== 'Shift' || event.repeat) return;
    if (toolEl('screen-torah-reader').classList.contains('hidden')) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    torahReaderToggleVowels();
}

// --- Rendu des pages ----------------------------------------------------------------------------

// Vide le lecteur et commence à la page qui contient la première ligne de la paracha `k`. Une page avant et les suivantes
// se chargent au défilement (torahReaderLoadAround) : on peut donc remonter comme descendre.
function torahReaderGo(k) {
    const body = torahReaderBody();
    toolClear(body);
    const startBlock = torahReaderRanges[k].start;
    const page = torahReaderPageOf(startBlock);
    torahReaderFirst = page;
    torahReaderNext = page;
    torahReaderAppendPage();
    torahReaderLoadAround();
    const row = body.querySelector('tr[data-block="' + startBlock + '"]');
    if (row) row.scrollIntoView({ block: 'center' });
    else body.scrollTop = 0;
    // Le titre affiche la paracha choisie tout de suite ; le défilement le mettra ensuite à jour.
    toolEl('torah-reader-he').textContent = torahReaderData.parashot[k].he;
    torahReaderScheduleTitle();
}

function torahReaderPageOf(block) {
    for (let k = 0; k < torahReaderPages.length; k++) {
        if (block >= torahReaderPages[k].start && block < torahReaderPages[k].end) return k;
    }
    return 0;
}

// Ajoute la page suivante, en bas.
function torahReaderAppendPage() {
    if (torahReaderNext >= torahReaderPages.length) return false;
    torahReaderBody().appendChild(torahReaderPageNode(torahReaderPages[torahReaderNext], torahReaderNext));
    torahReaderNext += 1;
    return true;
}

// Ajoute la page précédente, en haut, en gardant la même ligne sous les yeux.
function torahReaderPrependPage() {
    if (torahReaderFirst <= 0) return false;
    const body = torahReaderBody();
    const heightBefore = body.scrollHeight;
    torahReaderFirst -= 1;
    body.insertBefore(torahReaderPageNode(torahReaderPages[torahReaderFirst], torahReaderFirst), body.firstChild);
    body.scrollTop += body.scrollHeight - heightBefore;
    return true;
}

// Charge les pages nécessaires autour de la position actuelle : en haut près du début, en bas près de la fin.
const TORAH_READER_MARGIN = 1200;
function torahReaderLoadAround() {
    const body = torahReaderBody();
    while (body.scrollTop < TORAH_READER_MARGIN && torahReaderPrependPage()) { /* on remonte */ }
    while (body.scrollHeight - body.scrollTop - body.clientHeight < TORAH_READER_MARGIN && torahReaderAppendPage()) { /* on descend */ }
}

// Étiquettes d'aliyot par bloc, calculées une fois par paracha (torahCore.aliyahLabels).
const torahReaderLabelCache = {};
function torahReaderLabelsOf(parashaIndex) {
    if (!torahReaderLabelCache[parashaIndex]) {
        const r = torahReaderRanges[parashaIndex];
        torahReaderLabelCache[parashaIndex] = TorahCore.aliyahLabels(torahReaderBlocks, r.start, r.end, torahReaderData.parashot[parashaIndex].he);
    }
    return torahReaderLabelCache[parashaIndex];
}

function torahReaderParashaOf(block) {
    for (let k = 0; k < torahReaderRanges.length; k++) {
        if (block >= torahReaderRanges[k].start && block < torahReaderRanges[k].end) return k;
    }
    return 0;
}

function torahReaderPageNode(page, pageIndex) {
    const node = document.createElement('div');
    node.className = 'tk-page';
    node.dataset.page = String(pageIndex);
    const table = document.createElement('table');
    for (let b = page.start; b < page.end; b++) {
        const labels = torahReaderLabelsOf(torahReaderParashaOf(b))[b] || [];
        table.appendChild(torahReaderRow(b, labels));
    }
    node.appendChild(table);
    return node;
}

// Une ligne de la source : une colonne par texte de la ligne, un fragment par segment, avec les deux vues (annotée et non).
function torahReaderRow(index, labels) {
    const block = torahReaderBlocks[index];
    const row = document.createElement('tr');
    row.className = 'tk-row';
    row.dataset.block = String(index);
    const td = document.createElement('td');
    td.className = 'tk-line' + (block.isPetucha ? ' tk-petucha' : '');
    block.text.forEach(column => {
        const col = document.createElement('div');
        col.className = 'tk-column';
        column.forEach(fragment => {
            col.appendChild(torahReaderFragment(fragment, column.length > 1, true));
            col.appendChild(torahReaderFragment(fragment, column.length > 1, false));
        });
        td.appendChild(col);
    });
    const verses = document.createElement('span');
    verses.className = 'tk-verses';
    verses.textContent = TorahCore.versesRangeLabel(block.verses);
    td.appendChild(verses);
    if (labels && labels.length) {
        const aliyot = document.createElement('span');
        aliyot.className = 'tk-aliyot';
        labels.forEach(label => {
            const el = document.createElement('span');
            el.className = 'tk-aliyah';
            el.textContent = label;
            aliyot.appendChild(el);
        });
        td.appendChild(aliyot);
    }
    row.appendChild(td);
    return row;
}

// `annotated` : vue avec voyelles (le qere entre accolades devient un élément surligné) ; sinon les consonnes du ketiv.
function torahReaderFragment(text, setuma, annotated) {
    const span = document.createElement('span');
    span.className = 'tk-fragment ' + (annotated ? 'tk-on' : 'tk-off') + (setuma ? ' tk-setuma' : '');
    const filtered = annotated ? TorahCore.ketivText(text) : TorahCore.kriText(text);
    // Les accolades de la vue annotée marquent les mots surlignés (qere) ; le texte reste en textContent.
    const parts = filtered.split(/([{}])/);
    let inside = false;
    parts.forEach(part => {
        if (part === '{') { inside = true; return; }
        if (part === '}') { inside = false; return; }
        if (!part) return;
        if (inside) {
            const mark = document.createElement('span');
            mark.className = 'tk-ktiv-kri';
            mark.textContent = part;
            span.appendChild(mark);
        } else {
            span.appendChild(document.createTextNode(part));
        }
    });
    return span;
}

// --- Titre : le nom de la paracha au centre de l'écran ----------------------------------------

function torahReaderScheduleTitle() {
    cancelAnimationFrame(torahReaderTitleFrame);
    torahReaderTitleFrame = requestAnimationFrame(() => {
        torahReaderLoadAround();
        torahReaderUpdateTitle();
    });
}

// La dernière ligne qui commence au-dessus du centre donne la paracha. Sans ligne trouvée, le titre ne change pas.
function torahReaderUpdateTitle() {
    if (!torahReaderRanges) return;
    const body = torahReaderBody();
    const rect = body.getBoundingClientRect();
    const centre = rect.top + rect.height / 2;
    let found = null;
    outer: for (const page of body.querySelectorAll('.tk-page')) {
        if (page.getBoundingClientRect().bottom < rect.top) continue;
        for (const row of page.querySelectorAll('.tk-row')) {
            if (row.getBoundingClientRect().top > centre) break outer;
            found = Number(row.dataset.block);
        }
    }
    if (found === null) return;
    const p = torahReaderData.parashot[torahReaderParashaOf(found)];
    toolEl('torah-reader-he').textContent = p.he;
}

// --- Menu des paraschiyot ----------------------------------------------------------------------

function torahReaderNormalize(s) {
    return s.normalize('NFD').replace(/[̀-֑ͯ-ׇ־'’\-\s]/g, '').toLowerCase();
}

function torahReaderBuildList() {
    const list = toolEl('torah-reader-list');
    toolClear(list);
    list.appendChild(torahReaderTable(''));
}

// Les paraschiyot, une colonne par livre ; avec une recherche, une liste des résultats.
function torahReaderTable(query) {
    const wrap = document.createElement('div');
    const q = torahReaderNormalize(query);
    if (!q) {
        const grid = document.createElement('div');
        grid.className = 'torah-picker-table';
        torahReaderData.books.forEach((bookName, b) => {
            const col = document.createElement('div');
            col.className = 'torah-picker-col';
            const h = document.createElement('h4');
            h.lang = 'he';
            h.textContent = bookName;
            col.appendChild(h);
            torahReaderData.parashot.forEach((p, k) => {
                if (p.book - 1 !== b) return;
                col.appendChild(torahReaderPickButton(p, k, false));
            });
            grid.appendChild(col);
        });
        wrap.appendChild(grid);
        return wrap;
    }
    const matches = torahReaderData.parashot
        .map((p, k) => ({ p, k }))
        .filter(({ p }) => torahReaderNormalize(p.he).includes(q) || torahReaderNormalize(p.fr).includes(q));
    if (!matches.length) {
        const none = document.createElement('p');
        none.className = 'tool-small';
        none.textContent = t('tools.torah_reader_none');
        wrap.appendChild(none);
        return wrap;
    }
    const list = document.createElement('div');
    list.className = 'torah-picker-results';
    matches.forEach(({ p, k }) => list.appendChild(torahReaderPickButton(p, k, true)));
    wrap.appendChild(list);
    return wrap;
}

function torahReaderPickButton(p, k, withFr) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'torah-picker-item';
    btn.lang = 'he';
    btn.textContent = p.he;
    if (withFr) {
        const fr = document.createElement('small');
        fr.textContent = ' · ' + p.fr;
        fr.lang = 'fr';
        btn.appendChild(fr);
    } else {
        btn.title = p.fr;
    }
    btn.onclick = () => torahReaderPick(k);
    return btn;
}

function torahReaderSearch(value) {
    const list = toolEl('torah-reader-list');
    toolClear(list);
    list.appendChild(torahReaderTable(value));
}

function torahReaderPick(k) {
    torahReaderTogglePicker(false);
    torahReaderGo(k);
}

function torahReaderTogglePicker(force) {
    const picker = toolEl('torah-reader-picker');
    const open = typeof force === 'boolean' ? force : picker.classList.contains('hidden');
    picker.classList.toggle('hidden', !open);
    toolEl('torah-reader-title').setAttribute('aria-expanded', String(open));
    if (open) {
        toolEl('torah-reader-search').value = '';
        torahReaderSearch('');
        toolEl('torah-reader-search').focus();
    }
}

// Glissement vers la gauche : la page se décale pour révéler les aliyot (en bleu, à droite) ; elle revient au relâchement.
function torahReaderTouchStart(event) {
    const touch = event.touches[0];
    torahReaderTouchX = touch.clientX;
    torahReaderTouchY = touch.clientY;
    torahReaderPulling = false;
}

function torahReaderTouchMove(event) {
    if (torahReaderTouchX === null) return;
    const touch = event.touches[0];
    const dx = touch.clientX - torahReaderTouchX;
    const dy = touch.clientY - torahReaderTouchY;
    if (!torahReaderPulling) {
        // Seul un geste nettement horizontal vers la gauche tire la page ; le reste défile normalement.
        if (dx >= 0 || Math.abs(dy) > Math.abs(dx)) return;
        torahReaderPulling = true;
    }
    const body = torahReaderBody();
    body.classList.remove('tk-pull-releasing');
    body.style.setProperty('--pull-translation', Math.max(dx, -TORAH_READER_PULL_MAX) + 'px');
}

function torahReaderTouchEnd() {
    const body = torahReaderBody();
    if (torahReaderPulling) {
        body.classList.add('tk-pull-releasing');
        body.style.setProperty('--pull-translation', '0px');
    }
    torahReaderTouchX = null;
    torahReaderPulling = false;
}
