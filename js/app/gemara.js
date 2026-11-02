// =========================================================================
// === DICTIONNAIRE FRANÇAIS – ARAMÉEN, GUÉMARA (écran de l'Atelier, groupe « Bible et tradition ») ===
// =========================================================================
// On tape un mot français ou araméen : les entrées correspondantes s'affichent (mot vocalisé, transcription, catégorie, traductions, remarque,
// langue d'origine, racine). Sans saisie, tout le dictionnaire s'affiche (il est petit : pas de pagination). Deux filtres, qui se combinent : le
// palier (essentiel, courant, spécialisé : un classement éditorial) et la catégorie (poser une question, répondre, mots de liaison…). Un clic sur la
// racine donne toute sa famille ; quand un mot a un équivalent dans le dictionnaire hébreu, un bouton y mène (« Retour » ramène ici).
// La recherche est dans js/gemaraCore.js, les mots dans js/gemaraData.js (généré), les textes sous `tools.gemara_*` de ui/fr.json.
// L'écran emprunte les classes du dictionnaire hébreu (`lex-*`, css/style.css). Tout ce qui vient de la saisie passe par textContent.

let gemaraTier = 'all';
let gemaraCat = 'all';
let gemaraLast = null;

function toolGemaraInit() {
    toolEl('tool-gemara-input').value = '';
    gemaraTier = 'all';
    gemaraCat = 'all';
    toolGemaraTierHelp(false);
    toolGemaraUpdate();
}

function gemaraHebrew(tag, text, className) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.lang = 'he';
    el.dir = 'rtl';
    el.textContent = text;
    return el;
}

function gemaraCount(n) { return t(n === 1 ? 'tools.gemara_count_one' : 'tools.gemara_count', { n: n }); }

// La recherche, puis les deux filtres (la famille d'une racine, elle, s'affiche toujours en entier).
function gemaraCompute() {
    const found = GemaraCore.search(toolEl('tool-gemara-input').value);
    if (found.kind !== 'root') found.results = GemaraCore.filter(found.results, { tier: gemaraTier, cat: gemaraCat });
    return found;
}

// Les boutons d'un filtre : « Tous » puis une valeur par bouton ; un second clic sur le bouton actif revient à « Tous ».
function gemaraChips(holderId, values, current, labelOf, onPick, idPrefix) {
    const holder = toolEl(holderId);
    toolClear(holder);
    ['all'].concat(values).forEach(value => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tool-history-chip';
        btn.id = idPrefix + value;
        btn.setAttribute('aria-pressed', value === current ? 'true' : 'false');
        btn.textContent = labelOf(value);
        btn.onclick = () => onPick(value === current ? 'all' : value);
        holder.appendChild(btn);
    });
}

function toolGemaraTierPick(tier) {
    gemaraTier = tier;
    toolGemaraUpdate();
}

function toolGemaraCatPick(cat) {
    gemaraCat = cat;
    toolGemaraUpdate();
}

// Le bouton « ? » : déplie ou replie l'explication des paliers.
function toolGemaraTierHelp(open) {
    const help = toolEl('tool-gemara-tier-help');
    const show = typeof open === 'boolean' ? open : help.classList.contains('hidden');
    help.classList.toggle('hidden', !show);
    toolEl('tool-gemara-tier-help-btn').setAttribute('aria-expanded', show ? 'true' : 'false');
}

// La pastille du palier : trois points (essentiel = 3 pleins), toujours avec un libellé écrit, comme les niveaux du dictionnaire hébreu.
function gemaraTierBadge(tier) {
    const badge = document.createElement('span');
    badge.className = 'lex-level lex-level-' + (4 - tier);
    const pips = document.createElement('span');
    pips.className = 'lex-pips';
    pips.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) pips.appendChild(document.createElement('i'));
    badge.appendChild(pips);
    badge.appendChild(document.createTextNode(t('tools.gemara_badge_' + tier)));
    return badge;
}

// L'équivalent hébreu d'un mot, tel que le dictionnaire hébreu l'écrit (vocalisé), ou null s'il n'y est pas (pas de lien mort).
function gemaraHebrewTarget(entry) {
    if (!entry.heb || typeof LexiconCore === 'undefined') return null;
    const key = LexiconCore.normalizeHebrew(entry.heb);
    const hit = LexiconCore.ENTRIES.find(e => e.key === key);
    return hit ? hit.he : null;
}

function gemaraCard(entry) {
    const card = document.createElement('article');
    card.className = 'tool-result lex-card';
    card.id = 'gem-entry-' + entry.id;

    const head = document.createElement('div');
    head.className = 'lex-head';
    head.appendChild(gemaraHebrew('strong', entry.he, 'lex-he'));
    const tr = document.createElement('span');
    tr.className = 'lex-tr';
    tr.textContent = entry.tr;
    head.appendChild(tr);
    const cat = document.createElement('span');
    cat.className = 'tool-small lex-pos';
    cat.textContent = t('tools.gemara_cat_' + entry.cat);
    head.appendChild(cat);
    head.appendChild(gemaraTierBadge(entry.tier));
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
    const origin = document.createElement('span');
    origin.className = 'tool-small';
    origin.textContent = t('tools.gemara_origin', { lang: t('tools.gemara_origin_' + entry.origin) });
    foot.appendChild(origin);

    if (entry.root) {
        const rootBtn = document.createElement('button');
        rootBtn.type = 'button';
        rootBtn.className = 'tool-history-chip lex-chip';
        rootBtn.setAttribute('aria-label', t('tools.gemara_root_aria', { root: entry.root }));
        rootBtn.appendChild(document.createTextNode(t('tools.gemara_root') + ' '));
        rootBtn.appendChild(gemaraHebrew('span', entry.root));
        rootBtn.onclick = () => toolGemaraSearch(entry.root);
        foot.appendChild(rootBtn);
    }

    const hebrew = gemaraHebrewTarget(entry);
    if (hebrew) {
        const hebBtn = document.createElement('button');
        hebBtn.type = 'button';
        hebBtn.className = 'tool-history-chip lex-chip';
        hebBtn.setAttribute('aria-label', t('tools.gemara_hebrew_link_aria', { word: hebrew }));
        const [before, after] = t('tools.gemara_hebrew_link', { word: '\u0000' }).split('\u0000');
        hebBtn.appendChild(document.createTextNode(before));
        hebBtn.appendChild(gemaraHebrew('span', hebrew));
        hebBtn.appendChild(document.createTextNode(after || ''));
        hebBtn.onclick = () => {
            openTool('lexicon', 'screen-tool-gemara');
            toolLexiconSearch(hebrew);
        };
        foot.appendChild(hebBtn);
    }

    card.appendChild(foot);
    return card;
}

// Remplit la recherche (par exemple avec une racine) et l'exécute.
function toolGemaraSearch(text) {
    toolEl('tool-gemara-input').value = text;
    toolGemaraUpdate();
    const screen = toolEl('screen-tool-gemara');
    if (screen) screen.scrollTop = 0;
}

// Recalcule et affiche (à chaque saisie, et quand un filtre change : la saisie reste).
function toolGemaraUpdate() {
    gemaraLast = gemaraCompute();
    toolGemaraRender();
}

function toolGemaraRender() {
    const found = gemaraLast;
    const msg = toolEl('tool-gemara-msg');
    const list = toolEl('tool-gemara-list');
    toolClear(list);
    // Un palier sans mot (« spécialisé », pour l'instant) n'a pas de bouton : il ne mènerait qu'à une liste vide.
    const tiers = GemaraCore.TIERS.filter(tier => GemaraCore.filter(GemaraCore.ENTRIES, { tier: tier }).length > 0);
    gemaraChips('tool-gemara-tiers', tiers, gemaraTier, v => t(v === 'all' ? 'tools.gemara_tier_all' : 'tools.gemara_tier_' + v), toolGemaraTierPick, 'tool-gemara-tier-');
    gemaraChips('tool-gemara-cats', GemaraCore.CATEGORIES, gemaraCat, v => t(v === 'all' ? 'tools.gemara_cat_all' : 'tools.gemara_cat_' + v), toolGemaraCatPick, 'tool-gemara-cat-');
    if (found.kind === 'root') {
        msg.textContent = t('tools.gemara_family', { root: '⁨' + found.root + '⁩', n: found.family.length });
    } else if (found.kind === 'all' && gemaraTier === 'all' && gemaraCat === 'all') {
        msg.textContent = t('tools.gemara_all', { n: found.results.length });
    } else if (!found.results.length) {
        msg.textContent = t('tools.gemara_none');
    } else if (found.formHits && found.formHits.length) {
        const n = found.formHits.length;
        msg.textContent = t(n === 1 ? 'tools.gemara_form_one' : 'tools.gemara_form_many', { form: '⁨' + toolEl('tool-gemara-input').value.trim() + '⁩', n: n }) + ' ' + gemaraCount(found.results.length);
    } else {
        msg.textContent = gemaraCount(found.results.length);
    }
    found.results.forEach(entry => {
        const card = gemaraCard(entry);
        if (found.formHits && found.formHits.indexOf(entry) !== -1) {
            const tag = document.createElement('p');
            tag.className = 'tool-small';
            tag.textContent = t('tools.gemara_via_form');
            card.insertBefore(tag, card.querySelector('.lex-foot'));
        }
        list.appendChild(card);
    });
}
