// =========================================================================
// === TORAH (texte hébreu, écran de l'Atelier, groupe « Bible et tradition ») ===
// =========================================================================
// Le Pentateuque avec ses voyelles et ses accents (data/torah/torah.json, lu par js/torahCore.js). On choisit un livre et un
// chapitre, puis l'affichage : voyelles et accents, voyelles seules, ou consonnes seules ; et la lecture, qere (ce qu'on lit)
// ou ketiv (ce qui est écrit). Le texte se télécharge à l'ouverture de l'écran, une seule fois. Les textes sous `tools.torah_*`
// de ui/fr.json. Tout ce qui vient du texte passe par textContent, jamais par du HTML.
//
// Granularité : la source ne place pas les versets dans la ligne. Un numéro de verset est donc affiché au début du bloc où le
// verset commence (le texte peut en précéder le numéro d'une fraction de ligne).

const TORAH_BOOKS = [1, 2, 3, 4, 5];
let torahState = { book: 1, chapter: 1, vowels: 'full', reading: 'qere' };
let torahChapters = null; // index des chapitres, une fois le texte chargé
let torahBlocks = null;

function toolTorahInit() {
    torahRenderControls();
    torahLoadAndRender();
}

function torahLoadAndRender() {
    const msg = toolEl('tool-torah-msg');
    if (torahBlocks) { torahRender(); return; }
    msg.textContent = t('tools.torah_loading');
    torahSetRetry(false);
    TorahCore.load().then(blocks => {
        torahBlocks = blocks;
        torahChapters = TorahCore.chapterIndex(blocks);
        msg.textContent = '';
        torahRenderControls();
        torahRender();
    }).catch(() => {
        msg.textContent = t('tools.torah_error');
        torahSetRetry(true);
        toolClear(toolEl('tool-torah-text'));
    });
}

function torahSetRetry(show) {
    toolEl('tool-torah-retry').classList.toggle('hidden', !show);
}

// Les chapitres d'un livre, dans l'ordre (les blocs se trouvent dans torahChapters).
function torahChaptersOf(book) {
    return torahChapters.filter(c => c.book === book);
}

function torahCurrent() {
    return torahChapters.find(c => c.book === torahState.book && c.chapter === torahState.chapter) || torahChapters[0];
}

// Les boutons de livre, la liste des chapitres, les choix d'affichage : tout ce qui se reconstruit à chaque changement d'état.
function torahRenderControls() {
    const books = toolEl('tool-torah-books');
    toolClear(books);
    TORAH_BOOKS.forEach(book => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.id = 'tool-torah-book-' + book;
        btn.setAttribute('aria-pressed', book === torahState.book ? 'true' : 'false');
        btn.textContent = t('tools.torah_book_' + book);
        btn.onclick = () => torahPickBook(book);
        books.appendChild(btn);
    });

    const select = toolEl('tool-torah-chapter');
    toolClear(select);
    if (torahChapters) {
        torahChaptersOf(torahState.book).forEach(c => {
            const opt = document.createElement('option');
            opt.value = String(c.chapter);
            opt.textContent = t('tools.torah_chapter_option', { n: c.chapter });
            if (c.chapter === torahState.chapter) opt.selected = true;
            select.appendChild(opt);
        });
        const at = torahChapters.indexOf(torahCurrent());
        toolEl('tool-torah-prev').disabled = at <= 0;
        toolEl('tool-torah-next').disabled = at >= torahChapters.length - 1;
    } else {
        toolEl('tool-torah-prev').disabled = true;
        toolEl('tool-torah-next').disabled = true;
    }

    torahChoiceChips('tool-torah-vowels', TorahCore.MODES, 'tools.torah_vowels_', torahState.vowels, mode => {
        torahState.vowels = mode;
        torahRenderControls();
        torahRender();
    });
    torahChoiceChips('tool-torah-reading', TorahCore.READINGS, 'tools.torah_reading_', torahState.reading, reading => {
        torahState.reading = reading;
        torahRenderControls();
        torahRender();
    });
}

// Une rangée de boutons à choix unique (aria-pressed), à partir de clés `<prefixe><valeur>`.
function torahChoiceChips(containerId, values, keyPrefix, current, onPick) {
    const box = toolEl(containerId);
    toolClear(box);
    values.forEach(value => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.id = containerId + '-' + value;
        btn.setAttribute('aria-pressed', value === current ? 'true' : 'false');
        btn.textContent = t(keyPrefix + value);
        btn.onclick = () => onPick(value);
        box.appendChild(btn);
    });
}

function torahPickBook(book) {
    torahState.book = book;
    torahState.chapter = torahChaptersOf(book)[0].chapter;
    torahRenderControls();
    torahRender();
}

function toolTorahPickChapter(value) {
    torahState.chapter = Number(value);
    torahRenderControls();
    torahRender();
}

// Chapitre précédent ou suivant, dans l'ordre de la Torah (il passe d'un livre à l'autre).
function toolTorahStep(delta) {
    if (!torahChapters) return;
    const at = torahChapters.indexOf(torahCurrent());
    const next = torahChapters[at + delta];
    if (!next) return;
    torahState = Object.assign(torahState, { book: next.book, chapter: next.chapter });
    torahRenderControls();
    torahRender();
}

// Le texte du chapitre courant : une ligne par ligne de la source, avec les aliyot et les numéros de versets.
function torahRender() {
    const box = toolEl('tool-torah-text');
    toolClear(box);
    if (!torahBlocks) return;
    const chapter = torahCurrent();
    const frag = document.createDocumentFragment();
    for (let i = chapter.start; i < chapter.end; i++) {
        const block = torahBlocks[i];
        block.aliyot.forEach(item => torahAliyahLabels(item).forEach(el => frag.appendChild(el)));
        const lines = TorahCore.blockLines(block, { vowels: torahState.vowels, reading: torahState.reading });
        lines.forEach((text, k) => {
            const p = document.createElement('p');
            p.className = 'torah-line' + (block.isPetucha && k === lines.length - 1 ? ' is-petucha' : '');
            p.lang = 'he';
            p.dir = 'rtl';
            // Numéros de versets : au début de la ligne (à droite, en lecture hébraïque), seulement sur la première ligne du bloc.
            if (k === 0) {
                block.verses.forEach(v => p.appendChild(torahVerseNumber(v.verse)));
            }
            const span = document.createElement('span');
            span.textContent = text;
            p.appendChild(span);
            frag.appendChild(p);
        });
    }
    box.appendChild(frag);
}

function torahVerseNumber(n) {
    const el = document.createElement('span');
    el.className = 'torah-verse';
    el.textContent = String(n);
    el.title = t('tools.torah_verse_label', { n });
    return el;
}

// Une aliyah de la source peut porter une valeur standard, une valeur double, ou les deux.
function torahAliyahLabels(item) {
    const labels = [];
    const add = (className, key, n) => {
        const el = document.createElement('p');
        el.className = 'torah-aliyah ' + className;
        el.textContent = t(key, { n });
        labels.push(el);
    };
    if (item.standard !== undefined) add('is-standard', 'tools.torah_aliyah', item.standard);
    if (item.double !== undefined) add('is-double', 'tools.torah_aliyah_double', item.double);
    return labels;
}
