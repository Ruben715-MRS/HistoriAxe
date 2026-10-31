// =========================================================================
// === DICTIONNAIRE FRANÇAIS – HÉBREU BIBLIQUE (écran de l'Atelier, groupe « Bible et tradition ») ===
// =========================================================================
// On tape un mot français ou hébreu : les entrées correspondantes s'affichent (mot vocalisé, transcription, catégorie, traductions, verset, racine,
// valeur en guématria). Un clic sur la racine donne toute sa famille de mots ; un clic sur la valeur ouvre l'outil Guématria avec le mot. Sans
// saisie, tout le dictionnaire s'affiche, du mot le plus fréquent au moins fréquent, par pages de 40 cartes (un millier de cartes d'un coup serait lourd). La recherche est dans js/lexiconCore.js, les mots dans js/lexiconData.js, les textes sous
// `tools.lexicon_*` de ui/fr.json. Tout ce qui vient de la saisie passe par textContent, jamais par du HTML.

const LEXICON_PAGE = 40;
let lexiconShown = LEXICON_PAGE;
let lexiconLast = null;

function toolLexiconInit() {
    toolEl('tool-lexicon-input').value = '';
    toolLexiconUpdate();
}

// (U+2068 / U+2069 isolent le texte hébreu dans une phrase française : sans eux, le « : 4 » qui suit se glisse dans la lecture de droite à gauche.)
// Le nombre de mots, au singulier ou au pluriel.
function lexiconCount(n) { return t(n === 1 ? 'tools.lexicon_count_one' : 'tools.lexicon_count', { n: n }); }

function lexiconHebrew(tag, text, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.lang = 'he';
    el.dir = 'rtl';
    el.textContent = text;
    return el;
}

function lexiconCard(entry) {
    const card = document.createElement('article');
    card.className = 'tool-result lex-card';
    card.id = 'lex-entry-' + entry.id;
    card.dataset.strong = entry.strong;

    const head = document.createElement('div');
    head.className = 'lex-head';
    head.appendChild(lexiconHebrew('strong', entry.he, 'lex-he'));
    const tr = document.createElement('span');
    tr.className = 'lex-tr';
    tr.textContent = entry.tr;
    head.appendChild(tr);
    const pos = document.createElement('span');
    pos.className = 'tool-small lex-pos';
    pos.textContent = entry.pos;
    head.appendChild(pos);
    card.appendChild(head);

    const fr = document.createElement('p');
    fr.className = 'lex-fr';
    fr.textContent = entry.fr.join(', ');
    card.appendChild(fr);

    if (entry.note) {
        const note = document.createElement('p');
        note.className = 'tool-small';
        note.textContent = entry.note;
        card.appendChild(note);
    }

    const foot = document.createElement('div');
    foot.className = 'lex-foot';
    const ref = document.createElement('span');
    ref.className = 'tool-small';
    ref.textContent = t('tools.lexicon_ref') + ' ' + entry.ref + ' · ' + t(entry.occ === 1 ? 'tools.lexicon_occ_one' : 'tools.lexicon_occ', { n: entry.occ.toLocaleString('fr-FR') });
    foot.appendChild(ref);

    if (entry.root) {
        const rootBtn = document.createElement('button');
        rootBtn.type = 'button';
        rootBtn.className = 'tool-history-chip lex-chip';
        rootBtn.setAttribute('aria-label', t('tools.lexicon_root_aria', { root: entry.root }));
        rootBtn.appendChild(document.createTextNode(t('tools.lexicon_root') + ' '));
        rootBtn.appendChild(lexiconHebrew('span', entry.root));
        rootBtn.onclick = () => toolLexiconSearch(entry.root);
        foot.appendChild(rootBtn);
    }

    // La valeur du mot en guématria (mode standard) : un clic ouvre l'outil avec ce mot.
    const gem = GematriaCore.compute(entry.he, 'standard').total;
    const gemBtn = document.createElement('button');
    gemBtn.type = 'button';
    gemBtn.className = 'tool-history-chip lex-chip';
    gemBtn.textContent = t('tools.lexicon_gematria', { n: gem });
    gemBtn.onclick = () => toolLexiconToGematria(entry);
    foot.appendChild(gemBtn);

    card.appendChild(foot);
    return card;
}

// Remplit la recherche (par exemple avec une racine) et l'exécute.
function toolLexiconSearch(text) {
    toolEl('tool-lexicon-input').value = text;
    toolLexiconUpdate();
    const screen = toolEl('screen-tool-lexicon');
    if (screen) screen.scrollTop = 0;
}

// L'outil Guématria, avec le mot ; « Retour » ramène au dictionnaire.
function toolLexiconToGematria(entry) {
    openTool('gematria', 'screen-tool-lexicon');
    toolEl('tool-gematria-input').value = entry.he;
    toolGematriaUpdate();
}

function toolLexiconUpdate() {
    lexiconShown = LEXICON_PAGE;
    lexiconLast = LexiconCore.search(toolEl('tool-lexicon-input').value);
    toolLexiconRender();
}

// Les cartes déjà affichées, le message, et le bouton « Afficher la suite » s'il en reste.
function toolLexiconRender() {
    const found = lexiconLast;
    const msg = toolEl('tool-lexicon-msg');
    const list = toolEl('tool-lexicon-list');
    const more = toolEl('tool-lexicon-more');
    toolClear(list);
    if (found.kind === 'root') {
        msg.textContent = t('tools.lexicon_family', { root: '\u2068' + found.root + '\u2069', n: found.family.length });
    } else if (found.kind === 'all') {
        msg.textContent = t('tools.lexicon_all', { n: found.results.length });
    } else if (!found.results.length) {
        msg.textContent = t('tools.lexicon_none');
    } else {
        msg.textContent = lexiconCount(found.results.length);
    }
    found.results.slice(0, lexiconShown).forEach(entry => list.appendChild(lexiconCard(entry)));
    const left = found.results.length - lexiconShown;
    more.classList.toggle('hidden', left <= 0);
    more.textContent = t('tools.lexicon_more', { n: Math.min(LEXICON_PAGE, Math.max(left, 0)), left: Math.max(left, 0) });
}

function toolLexiconMore() {
    lexiconShown += LEXICON_PAGE;
    toolLexiconRender();
}
