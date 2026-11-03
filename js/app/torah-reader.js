// =========================================================================
// === ROULEAU DE LA TORAH (lecteur continu, paracha par paracha) ===
// =========================================================================
// Le texte intégral, en colonne justifiée comme sur un rouleau, qui défile de paracha en paracha. Un bouton en bas à droite
// affiche ou masque les voyelles et les accents ; le menu (le nom de la paracha en haut) permet d'en choisir une, ou de la
// chercher. Le texte vient de js/torahCore.js (data/torah/torah.json) et les paraschiyot de data/torah/parashot.json.
// Les textes sous `tools.torah_reader_*` de ui/fr.json. Tout ce qui vient du texte passe par textContent.

const TORAH_READER_VOWELS_KEY = 'historiaxe_torah_reader_vowels';
let torahReaderBlocks = null;
let torahReaderRanges = null;
let torahReaderData = null;   // { books, parashot } de data/torah/parashot.json
let torahReaderVowels = 'full';
let torahReaderNext = 0;      // index de la prochaine paracha à ajouter au défilement
let torahReaderObserver = null;
let torahReaderParashotPromise = null;

function torahReaderLoadParashot() {
    if (!torahReaderParashotPromise) {
        torahReaderParashotPromise = fetch('data/torah/parashot.json')
            .then(res => { if (!res.ok) throw new Error('parashot HTTP ' + res.status); return res.json(); })
            .catch(err => { torahReaderParashotPromise = null; throw err; });
    }
    return torahReaderParashotPromise;
}

function torahReaderRememberVowels() {
    try { return localStorage.getItem(TORAH_READER_VOWELS_KEY) === 'consonants' ? 'consonants' : 'full'; } catch (e) { return 'full'; }
}

function torahReaderSaveVowels(mode) {
    try { localStorage.setItem(TORAH_READER_VOWELS_KEY, mode); } catch (e) { /* stockage indisponible : le choix vaut pour cette session */ }
}

let torahReaderScrollBound = false;
function toolTorahReaderInit() {
    if (!torahReaderScrollBound) {
        toolEl('torah-reader-body').addEventListener('scroll', torahReaderTrackTitle, { passive: true });
        torahReaderScrollBound = true;
    }
    torahReaderTogglePicker(false);
    torahReaderVowels = torahReaderRememberVowels();
    torahReaderSyncVowelButton();
    const msg = toolEl('torah-reader-msg');
    msg.textContent = t('tools.torah_loading');
    toolEl('torah-reader-retry').classList.add('hidden');
    if (torahReaderBlocks) { msg.textContent = ''; torahReaderOpenFirst(); return; }
    Promise.all([TorahCore.load(), torahReaderLoadParashot()]).then(([blocks, data]) => {
        torahReaderBlocks = blocks;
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

// Ouvre le rouleau à la première paracha (la Genèse) ; un choix précédent est rappelé par torahReaderGo depuis le menu.
function torahReaderOpenFirst() {
    if (!torahReaderRanges) return;
    if (toolEl('torah-reader-body').childElementCount === 0) torahReaderGo(0);
}

// Vide le lecteur et commence à la paracha `k` ; le défilement ajoute les suivantes, avant un repère invisible en bas.
function torahReaderGo(k) {
    const body = toolEl('torah-reader-body');
    toolClear(body);
    torahReaderNext = k;
    if (torahReaderObserver) torahReaderObserver.disconnect();
    torahReaderObserver = null;
    const sentinel = document.createElement('div');
    sentinel.id = 'torah-reader-sentinel';
    body.appendChild(sentinel);
    if (typeof IntersectionObserver === 'function') {
        torahReaderObserver = new IntersectionObserver(entries => {
            if (entries.some(e => e.isIntersecting)) torahReaderAppendMore(torahReaderNext);
        }, { root: body, rootMargin: '900px 0px' });
        torahReaderObserver.observe(sentinel);
        torahReaderAppendMore(k);
    } else {
        // Sans IntersectionObserver : tout le rouleau d'un coup.
        for (let i = k; i < torahReaderRanges.length; i++) torahReaderAppendMore(i);
    }
    body.scrollTop = 0;
    torahReaderTrackTitle();
}

// Ajoute la paracha `k` juste avant le repère de fin (le repère reste donc en bas).
function torahReaderAppendMore(k) {
    if (k >= torahReaderRanges.length || k < torahReaderNext) return;
    const body = toolEl('torah-reader-body');
    torahReaderAppendParasha(k, body, document.getElementById('torah-reader-sentinel'));
    torahReaderNext = k + 1;
}

function torahReaderAppendParasha(k, body, before) {
    const p = torahReaderData.parashot[k];
    const range = torahReaderRanges[k];
    const section = document.createElement('section');
    section.className = 'torah-parasha';
    section.dataset.parasha = String(k);

    const head = document.createElement('header');
    head.className = 'torah-parasha-head';
    const he = document.createElement('h3');
    he.lang = 'he';
    he.textContent = p.he;
    const fr = document.createElement('p');
    fr.className = 'torah-parasha-fr';
    fr.textContent = p.fr;
    head.appendChild(he);
    head.appendChild(fr);
    section.appendChild(head);

    const column = document.createElement('div');
    column.className = 'torah-column';
    let chapter = null;
    for (let i = range.start; i < range.end; i++) {
        const block = torahReaderBlocks[i];
        // Le premier verset d'un chapitre : une marque « Chapitre n » au-dessus de la ligne.
        const first = block.verses.find(v => v.verse === 1);
        if (first && first.chapter !== chapter) {
            chapter = first.chapter;
            const mark = document.createElement('p');
            mark.className = 'torah-chapter-mark';
            mark.textContent = t('tools.torah_reader_chapter', { n: chapter });
            column.appendChild(mark);
        }
        const lines = TorahCore.blockLines(block, { vowels: torahReaderVowels, reading: 'qere' });
        lines.forEach((text, j) => {
            const line = document.createElement('p');
            line.className = 'torah-sline' + (block.isPetucha && j === lines.length - 1 ? ' is-petucha' : '');
            line.lang = 'he';
            line.dir = 'rtl';
            line.dataset.block = String(i);
            line.dataset.line = String(j);
            line.textContent = text;
            column.appendChild(line);
        });
    }
    section.appendChild(column);
    body.insertBefore(section, before || null);
}

// Met à jour le texte de chaque ligne affichée (changement de voyelles), sans rien reconstruire.
function torahReaderUpdateText() {
    document.querySelectorAll('#torah-reader-body .torah-sline').forEach(el => {
        const block = torahReaderBlocks[Number(el.dataset.block)];
        const lines = TorahCore.blockLines(block, { vowels: torahReaderVowels, reading: 'qere' });
        el.textContent = lines[Number(el.dataset.line)];
    });
}

function torahReaderToggleVowels() {
    torahReaderVowels = torahReaderVowels === 'full' ? 'consonants' : 'full';
    torahReaderSaveVowels(torahReaderVowels);
    torahReaderSyncVowelButton();
    torahReaderUpdateText();
}

function torahReaderSyncVowelButton() {
    const btn = toolEl('torah-reader-vowels');
    const on = torahReaderVowels === 'full';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    const label = t(on ? 'tools.torah_reader_vowels_off' : 'tools.torah_reader_vowels_on');
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

// Le nom en haut suit la paracha qui occupe la partie haute de l'écran.
let torahReaderTitleFrame = 0;
function torahReaderTrackTitle() {
    cancelAnimationFrame(torahReaderTitleFrame);
    torahReaderTitleFrame = requestAnimationFrame(() => {
        const body = toolEl('torah-reader-body');
        const sections = body.querySelectorAll('.torah-parasha');
        let current = null;
        const top = body.getBoundingClientRect().top + 90;
        sections.forEach(s => { if (s.getBoundingClientRect().top <= top) current = s; });
        if (!current) current = sections[0];
        if (current) toolEl('torah-reader-he').textContent = torahReaderData.parashot[Number(current.dataset.parasha)].he;
    });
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

// Le tableau des paraschiyot, une colonne par livre ; avec une recherche, une liste simple des résultats.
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
                col.appendChild(torahReaderPickButton(p, k));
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
