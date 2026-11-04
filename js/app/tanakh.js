// =========================================================================
// === TANAKH (livres de la Bible hébraïque, écran de l'Atelier) ===
// =========================================================================
// Le texte hébreu avec voyelles et accents, livre par livre : data/tanakh/<livre>.json, produit par scripts/build_tanakh.js
// (édition « Tanach with Ta'amei Hamikra », domaine public). Pour l'instant : Ruth. Même convention que le rouleau pour le
// ketiv et le qere (js/torahCore.js). Les textes sous `tools.tanakh_*` de ui/fr.json. Tout ce qui vient du texte passe par textContent.

let tanakhIndex = null;   // data/tanakh/index.json
const tanakhLoaded = {};  // id -> livre chargé
let tanakhState = { book: null, chapter: 1, vowels: 'full' };

function toolTanakhInit() {
    if (tanakhIndex) { tanakhRender(); return; }
    const msg = toolEl('tool-tanakh-msg');
    msg.textContent = t('tools.torah_loading');
    fetch('data/tanakh/index.json')
        .then(res => { if (!res.ok) throw new Error('index HTTP ' + res.status); return res.json(); })
        .then(index => {
            tanakhIndex = index;
            msg.textContent = '';
            tanakhOpen(index.books[0].id);
        })
        .catch(() => { msg.textContent = t('tools.torah_error'); });
}

// Ouvre un livre (chargé une fois) au premier chapitre.
function tanakhOpen(id) {
    const msg = toolEl('tool-tanakh-msg');
    const show = (book) => {
        tanakhLoaded[id] = book;
        tanakhState = { book: id, chapter: 1, vowels: tanakhState.vowels };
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

function tanakhCurrent() {
    return tanakhLoaded[tanakhState.book];
}

function tanakhRender() {
    const book = tanakhCurrent();
    if (!book) return;
    tanakhRenderBooks();
    tanakhRenderChapters(book);
    tanakhRenderVowels();
    tanakhRenderText(book);
    toolEl('tool-tanakh-source').textContent = t('tools.tanakh_source', { edition: book.edition });
}

function tanakhRenderBooks() {
    const box = toolEl('tool-tanakh-books');
    toolClear(box);
    tanakhIndex.books.forEach(b => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.setAttribute('aria-pressed', b.id === tanakhState.book ? 'true' : 'false');
        btn.textContent = b.fr;
        btn.lang = 'fr';
        btn.onclick = () => tanakhOpen(b.id);
        box.appendChild(btn);
    });
}

function tanakhRenderChapters(book) {
    const box = toolEl('tool-tanakh-chapters');
    toolClear(box);
    book.chapters.forEach((_, i) => {
        const n = i + 1;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.setAttribute('aria-pressed', n === tanakhState.chapter ? 'true' : 'false');
        btn.textContent = t('tools.tanakh_chapter_option', { n });
        btn.onclick = () => { tanakhState.chapter = n; tanakhRender(); };
        box.appendChild(btn);
    });
    toolEl('tool-tanakh-prev').disabled = tanakhState.chapter <= 1;
    toolEl('tool-tanakh-next').disabled = tanakhState.chapter >= book.chapters.length;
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

// Un verset par paragraphe, numéroté. Le qere est lu (accolades retirées) ; « sans voyelles » garde les consonnes du ketiv.
function tanakhRenderText(book) {
    const box = toolEl('tool-tanakh-text');
    toolClear(box);
    const verses = book.chapters[tanakhState.chapter - 1];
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

function tanakhGoChapter(delta) {
    const book = tanakhCurrent();
    const next = tanakhState.chapter + delta;
    if (!book || next < 1 || next > book.chapters.length) return;
    tanakhState.chapter = next;
    tanakhRender();
    toolEl('tool-tanakh-text').scrollIntoView({ block: 'start' });
}
