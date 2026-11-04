// =========================================================================
// === TANAKH (les 24 livres de la Bible hébraïque, écran de l'Atelier) ===
// =========================================================================
// Le texte hébreu avec voyelles et accents, livre par livre : data/tanakh/<livre>.json, produit par scripts/build_tanakh.js
// (édition « Tanach with Ta'amei Hamikra », domaine public). Les livres sont rangés comme dans la tradition : Torah, Nevi'im,
// Ketouvim. Les livres de la Torah s'ouvrent dans le rouleau (tikkun), les autres dans cet écran, s'ils sont générés.
// Les livres en plusieurs parties (Samuel, Rois, les douze petits prophètes…) gardent leurs chapitres numérotés par partie.
// Ketiv et qere : même convention que le rouleau (js/torahCore.js). Tout ce qui vient du texte passe par textContent.

const TANAKH_GROUPS = [['torah', 'tools.tanakh_group_torah'], ['nevi', 'tools.tanakh_group_nevi'], ['ketouvim', 'tools.tanakh_group_ketouvim']];
let tanakhIndex = null;   // data/tanakh/index.json
const tanakhLoaded = {};  // id -> livre chargé
let tanakhState = { book: null, chapter: 0, vowels: 'full' };  // chapter : index dans le livre (0 = premier)

function toolTanakhInit() {
    if (tanakhIndex) { tanakhRender(); return; }
    const msg = toolEl('tool-tanakh-msg');
    msg.textContent = t('tools.torah_loading');
    fetch('data/tanakh/index.json')
        .then(res => { if (!res.ok) throw new Error('index HTTP ' + res.status); return res.json(); })
        .then(index => {
            tanakhIndex = index;
            msg.textContent = '';
            const first = index.books.find(b => b.available);
            if (first) tanakhOpen(first.id);
            else tanakhRender();
        })
        .catch(() => { msg.textContent = t('tools.torah_error'); });
}

// Ouvre un livre disponible (chargé une fois) au premier chapitre.
function tanakhOpen(id) {
    const msg = toolEl('tool-tanakh-msg');
    const show = (book) => {
        tanakhLoaded[id] = book;
        tanakhState = { book: id, chapter: 0, vowels: tanakhState.vowels };
        msg.textContent = '';
        tanakhRender();
    };
    if (tanakhLoaded[id]) { show(tanakhLoaded[id]); return; }
    msg.textContent = t('tools.torah_loading');
    fetch('data/tanakh/' + id + '.json')
        .then(res => { if (!res.ok) throw new Error('livre HTTP ' + res.status); return res.json(); })
        .then(show)
        .catch(() => { msg.textContent = t('tools.torah_error'); });
}

// Un livre de la Torah s'ouvre dans le rouleau, qui contient le Pentateuque entier.
function tanakhPickBook(entry) {
    if (entry.group === 'torah') {
        openTool('torahReader', 'screen-tool-tanakh');
        return;
    }
    tanakhOpen(entry.id);
}

function tanakhCurrent() {
    return tanakhLoaded[tanakhState.book];
}

function tanakhRender() {
    tanakhRenderBooks();
    const book = tanakhCurrent();
    if (!book) return;
    tanakhRenderChapters(book);
    tanakhRenderVowels();
    tanakhRenderText(book);
    toolEl('tool-tanakh-source').textContent = t('tools.tanakh_source', { edition: book.edition });
}

// Les 24 livres, groupés par tradition. Un livre non généré est affiché mais désactivé.
function tanakhRenderBooks() {
    const box = toolEl('tool-tanakh-books');
    toolClear(box);
    if (!tanakhIndex) return;
    TANAKH_GROUPS.forEach(([group, labelKey]) => {
        const block = document.createElement('div');
        block.className = 'tanakh-group';
        const title = document.createElement('h3');
        title.className = 'tanakh-group-title';
        title.textContent = t(labelKey);
        block.appendChild(title);
        const chips = document.createElement('div');
        chips.className = 'tool-history-chips';
        chips.setAttribute('role', 'group');
        chips.setAttribute('aria-label', t(labelKey));
        tanakhIndex.books.filter(b => b.group === group).forEach(entry => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tool-history-chip';
            const inRouleau = entry.group === 'torah';
            const enabled = inRouleau || entry.available;
            btn.disabled = !enabled;
            btn.setAttribute('aria-pressed', entry.id === tanakhState.book ? 'true' : 'false');
            btn.textContent = entry.fr;
            btn.lang = 'fr';
            btn.title = inRouleau ? t('tools.tanakh_torah_rouleau') : (entry.available ? entry.he : t('tools.tanakh_unavailable'));
            btn.onclick = () => tanakhPickBook(entry);
            chips.appendChild(btn);
        });
        block.appendChild(chips);
        box.appendChild(block);
    });
}

// Une liste déroulante des chapitres ; un livre en parties affiche le nom de la partie devant le numéro.
function tanakhRenderChapters(book) {
    const select = toolEl('tool-tanakh-chapter');
    toolClear(select);
    book.chapters.forEach((_, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        const part = book.parts ? tanakhPartOf(book, i) : null;
        const n = part ? i - part.first + 1 : i + 1;
        opt.textContent = part ? t('tools.tanakh_part_chapter', { part: part.fr, n }) : t('tools.tanakh_chapter_option', { n });
        if (i === tanakhState.chapter) opt.selected = true;
        select.appendChild(opt);
    });
    toolEl('tool-tanakh-prev').disabled = tanakhState.chapter <= 0;
    toolEl('tool-tanakh-next').disabled = tanakhState.chapter >= book.chapters.length - 1;
}

// La partie à laquelle appartient le chapitre `i`.
function tanakhPartOf(book, i) {
    let current = book.parts[0];
    book.parts.forEach(part => { if (part.first <= i) current = part; });
    return current;
}

function tanakhRenderVowels() {
    const box = toolEl('tool-tanakh-vowels');
    toolClear(box);
    [['full', 'tools.tanakh_vowels_full'], ['consonants', 'tools.tanakh_vowels_consonants']].forEach(([mode, key]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.setAttribute('aria-pressed', mode === tanakhState.vowels ? 'true' : 'false');
        btn.textContent = t(key);
        btn.onclick = () => { tanakhState.vowels = mode; tanakhRender(); };
        box.appendChild(btn);
    });
}

// Un verset par paragraphe, numéroté dans son chapitre. Le qere est lu ; « sans voyelles » garde les consonnes du ketiv.
function tanakhRenderText(book) {
    const box = toolEl('tool-tanakh-text');
    toolClear(box);
    const verses = book.chapters[tanakhState.chapter];
    if (!verses) return;
    verses.forEach((verse, i) => {
        const p = document.createElement('p');
        p.className = 'tanakh-verse';
        p.lang = 'he';
        p.dir = 'rtl';
        const num = document.createElement('span');
        num.className = 'tanakh-num';
        num.textContent = TorahCore.hebrewNumeral(i + 1);
        p.appendChild(num);
        const text = tanakhState.vowels === 'full'
            ? TorahCore.ketivText(verse).replace(/[{}]/g, '')
            : TorahCore.kriText(verse);
        p.appendChild(document.createTextNode(' ' + text));
        box.appendChild(p);
    });
}

function tanakhSelectChapter(value) {
    tanakhState.chapter = Number(value);
    tanakhRender();
}

function tanakhGoChapter(delta) {
    const book = tanakhCurrent();
    const next = tanakhState.chapter + delta;
    if (!book || next < 0 || next >= book.chapters.length) return;
    tanakhState.chapter = next;
    tanakhRender();
    toolEl('tool-tanakh-text').scrollIntoView({ block: 'start' });
}
