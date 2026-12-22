// Leçons : l'écran d'une classe (Histoire, Géographie, EMC), la leçon en « cahier » (la page à lire) et en « cartes » (la révision).
// Le format et ses règles sont dans js/leconsCore.js, la charte d'écriture dans docs/lecons-charte.md. Comme pour les récits, tout le
// texte passe par textContent : aucune leçon ne peut injecter de HTML. Briques reprises des récits (js/app/recits.js, chargé
// avant) : recitEl, la fiche d'un mot (#recit-fiche), l'agrandissement d'une carte, la taille du texte.

let leconsCatalog = null;
const leconsFiles = {};
let classeCurrent = null;        // la classe ouverte (« 5e »)
let classeMatiere = 'histoire';  // l'onglet ouvert
let classeReturn = 'screen-themes';
let classeReturnPending = false; // une partie lancée depuis l'écran de la classe y ramène (voir galleryReturnTarget)
let leconCurrent = null;
let leconReturn = 'screen-classe';
let leconVue = 'cahier';
let leconEssentiel = false;
let leconCarte = 0;              // la carte de révision affichée
let leconScore = {};             // les réponses de la révision en cours : { <numéro de question>: juste ? }
let leconQuizEvents = [];
let leconQuizReturn = 'screen-lecon';

const LECONS_ICONS = { histoire: '🏛️', geographie: '🌍', emc: '⚖️' };
const LECONS_ROMAINS = ['I', 'II', 'III', 'IV', 'V'];

// --- Données ---------------------------------------------------------------------------------------------------
function leconsLoadCatalog() {
    if (leconsCatalog) return Promise.resolve(leconsCatalog);
    return fetch('assets/lecons/index.json')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(d => { leconsCatalog = Array.isArray(d.lecons) ? d.lecons : []; return leconsCatalog; });
}

function leconsLoad(entry) {
    if (leconsFiles[entry.id]) return Promise.resolve(leconsFiles[entry.id]);
    return fetch('assets/lecons/' + entry.classe + '/' + entry.id + '.json')
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(d => { leconsFiles[entry.id] = d; return d; });
}

function leconsStore() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(LECONS_KEY)); } catch (e) { d = null; }
    if (!d || typeof d !== 'object') d = {};
    if (!d.lues || typeof d.lues !== 'object') d.lues = {};
    if (!d.quiz || typeof d.quiz !== 'object') d.quiz = {};
    return d;
}

function leconsStoreSave(d) {
    try { localStorage.setItem(LECONS_KEY, JSON.stringify(d)); } catch (e) {}
    if (typeof syncPushProgress === 'function') syncPushProgress();
}

function leconMarkRead() {
    if (!leconCurrent) return;
    const d = leconsStore();
    if (d.lues[leconCurrent.id]) return;
    d.lues[leconCurrent.id] = Date.now();
    leconsStoreSave(d);
}

// --- L'écran d'une classe ---------------------------------------------------------------------------------------
// La carte d'un thème qui a des leçons (la classe de 5e) ouvre cet écran au lieu d'aller droit au jeu. Hors ligne et jamais ouvert, le
// catalogue manque : on garde alors l'ancien chemin (`fallback`), pour ne jamais bloquer le jeu.
function openClasse(classe, from, fallback) {
    leconsLoadCatalog().then(() => {
        classeCurrent = classe;
        if (classe.startsWith('HGGSP')) classeMatiere = 'hggsp';
        else if (classeMatiere === 'hggsp') classeMatiere = 'histoire';
        classeReturn = from || 'screen-themes';
        showScreen('screen-classe', 'forward');
    }).catch(() => (fallback ? fallback() : showToast(t('lecons.offline'))));
}

function classeBack() {
    showScreen(classeReturn, 'back');
}

function classeThemeId(classe) {
    const all = Object.assign({}, LeconsCore.CLASSES, LeconsCore.CLASSES_LYCEE);
    return Object.keys(all).find(id => all[id] === classe) || null;
}

// Au lycée : la classe (« 2de ») d'un dossier de thèmes, ou null.
function lyceeClasseOf(node) {
    const theme = (node.themes || []).find(th => LeconsCore.CLASSES_LYCEE[th.id]);
    return theme ? LeconsCore.CLASSES_LYCEE[theme.id] : null;
}

// La carte « Les leçons de la classe », en tête des thèmes d'une classe de lycée.
function buildClasseLauncher(classe) {
    const wrap = recitEl('div', 'gallery-launcher classe-launcher');
    const btn = recitEl('button', 'gallery-launcher-btn');
    btn.type = 'button';
    const icon = recitEl('span', 'gallery-launcher-icon', '📖');
    icon.setAttribute('aria-hidden', 'true');
    const txt = recitEl('span', 'gallery-launcher-text');
    txt.appendChild(recitEl('span', 'gallery-launcher-title', t('lecons.launcher_title')));
    txt.appendChild(recitEl('span', 'gallery-launcher-sub', t('lecons.launcher_sub')));
    const chevron = recitEl('span', 'gallery-launcher-chevron', '›');
    chevron.setAttribute('aria-hidden', 'true');
    btn.append(icon, txt, chevron);
    btn.onclick = () => openClasse(classe, 'screen-themes');
    wrap.appendChild(btn);
    return wrap;
}

// Les matières qui ont un onglet.
function classeOnglets() {
    return LeconsCore.MATIERES.filter(m => m !== 'hggsp');
}

// « HGGSP-1re » est un dossier : à l'écran, la matière dit déjà « HGGSP ».
function classeNom(classe) {
    return classe.replace('HGGSP-', '');
}

function classeSetMatiere(m) {
    classeMatiere = m;
    renderClasse();
}

function renderClasse() {
    if (!classeCurrent || !leconsCatalog) return;
    const loc = recitFindTheme(classeThemeId(classeCurrent));
    // Au lycée, la classe est le dossier qui contient le thème : son jeu est « Année entière ».
    const lycee = loc && LeconsCore.CLASSES_LYCEE[loc.theme.id] ? resolveSubcategory(bdd[loc.categoryIndex], loc.subcategoryIndex) : null;
    document.getElementById('classe-title').textContent = lycee ? lycee.nom : loc ? loc.theme.nom : classeCurrent;
    // La spécialité HGGSP n'a qu'une matière : pas d'onglets, et la liste prend le nom du dossier.
    const seule = classeMatiere === 'hggsp';
    document.querySelector('.classe-tabs').classList.toggle('hidden', seule);
    classeOnglets().forEach(m => {
        const tab = document.getElementById('classe-tab-' + m);
        const on = m === classeMatiere;
        tab.classList.toggle('active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
    });
    const list = document.getElementById('classe-list');
    list.className = 'classe-list lecon-' + classeMatiere;
    list.setAttribute('role', seule ? 'region' : 'tabpanel');
    list.setAttribute('aria-labelledby', seule ? 'classe-title' : 'classe-tab-' + classeMatiere);
    list.replaceChildren();

    // L'histoire (et la spécialité) garde le jeu de la classe entière, avec ses axes et tous ses modes.
    if ((classeMatiere === 'histoire' || seule) && loc) {
        const play = recitEl('button', 'classe-play');
        play.type = 'button';
        const txt = recitEl('span', 'classe-play-text');
        txt.appendChild(recitEl('span', 'classe-play-title', t('lecons.play_class')));
        txt.appendChild(recitEl('span', 'classe-play-sub', t('lecons.play_class_sub', { count: (lycee ? buildYearTheme(lycee) : loc.theme).events.length })));
        play.appendChild(txt);
        const chevron = recitEl('span', 'gallery-launcher-chevron', '›');
        chevron.setAttribute('aria-hidden', 'true');
        play.appendChild(chevron);
        play.onclick = () => {
            if (lycee) {
                selectedCategoryIndex = loc.categoryIndex;
                selectedSubcategoryIndex = loc.subcategoryIndex;
                openYearTheme(lycee);
            } else openThemeAt(loc.categoryIndex, loc.subcategoryIndex, loc.themeIndex);
            classeReturnPending = true;
        };
        list.appendChild(play);
    }

    const store = leconsStore();
    LeconsCore.byTheme(leconsCatalog, classeCurrent, classeMatiere).forEach((g, i, all) => {
        const sec = recitEl('section', 'classe-theme');
        const h = recitEl('h3', 'classe-theme-title', all.length > 1 ? t('lecons.theme_n', { n: i + 1 }) + ' · ' + g.theme : g.theme);
        h.lang = 'fr';
        sec.appendChild(h);
        g.lecons.forEach(l => sec.appendChild(leconRow(l, store)));
        list.appendChild(sec);
    });
}

function leconRow(entry, store) {
    const row = recitEl('article', 'lecon-row');
    const body = recitEl('div', 'lecon-row-body');
    const title = recitEl('h4', 'lecon-row-title', entry.titre);
    title.lang = 'fr';
    body.appendChild(title);
    const sub = recitEl('p', 'lecon-row-resume', entry.resume);
    sub.lang = 'fr';
    body.appendChild(sub);
    const meta = recitEl('p', 'lecon-row-meta');
    meta.appendChild(recitEl('span', null, t('lecons.minutes', { min: entry.minutes })));
    if (store.lues[entry.id]) meta.appendChild(recitEl('span', 'lecon-row-done', '✓ ' + t('lecons.read_done')));
    const best = store.quiz[entry.id];
    if (best && best.total) meta.appendChild(recitEl('span', 'lecon-row-done', t('lecons.best', { score: best.best, total: best.total })));
    body.appendChild(meta);
    row.appendChild(body);
    const actions = recitEl('div', 'lecon-row-actions');
    const add = (label, cls, fn) => {
        const b = recitEl('button', 'lecon-row-btn ' + cls, label);
        b.type = 'button';
        b.setAttribute('aria-label', label + ' : ' + entry.titre);
        b.onclick = fn;
        actions.appendChild(b);
    };
    add(t('lecons.read'), 'is-main', () => openLecon(entry.id, 'screen-classe', 'cahier'));
    add(t('lecons.revise'), '', () => openLecon(entry.id, 'screen-classe', 'cartes'));
    if ((entry.evenements || []).length >= 3) add(t('lecons.play'), '', () => startLeconJeu(entry, 'screen-classe'));
    row.appendChild(actions);
    return row;
}

// Flèches gauche et droite entre les onglets, comme l'attend un lecteur d'écran.
function classeTabsKey(e) {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const list = classeOnglets();
    classeSetMatiere(list[(list.indexOf(classeMatiere) + step + list.length) % list.length]);
    document.getElementById('classe-tab-' + classeMatiere).focus();
}

// --- Ouvrir une leçon --------------------------------------------------------------------------------------------
function openLecon(id, from, vue) {
    leconsLoadCatalog().then(list => {
        const entry = list.find(l => l.id === id);
        if (!entry) throw new Error('leçon inconnue');
        return leconsLoad(entry);
    }).then(lecon => {
        leconCurrent = lecon;
        leconReturn = from || 'screen-classe';
        classeCurrent = lecon.classe;
        classeMatiere = lecon.matiere;
        leconEssentiel = false;
        leconCarte = 0;
        leconScore = {};
        showScreen('screen-lecon', 'forward');
        leconSetVue(vue || 'cahier');
    }).catch(() => showToast(t('lecons.offline')));
}

function leconBack() {
    showScreen(leconReturn, 'back');
}

function leconSetVue(vue) {
    leconVue = vue;
    const screen = document.getElementById('screen-lecon');
    LeconsCore.MATIERES.forEach(m => screen.classList.toggle('lecon-' + m, m === leconCurrent.matiere));
    ['cahier', 'cartes'].forEach(v => {
        const btn = document.getElementById('lecon-vue-' + v);
        btn.classList.toggle('active', v === vue);
        btn.setAttribute('aria-pressed', v === vue ? 'true' : 'false');
        document.getElementById('lecon-' + v).classList.toggle('hidden', v !== vue);
    });
    leconApplySize();
    if (vue === 'cahier') renderLeconCahier(); else renderLeconCarte();
    screen.scrollTop = 0;
}

function leconApplySize() {
    const size = recitsPrefSize();
    const screen = document.getElementById('screen-lecon');
    RECITS_SIZES.forEach(x => screen.classList.toggle('lecon-size-' + x, x === size));
}

function leconCycleSize() {
    const next = RECITS_SIZES[(RECITS_SIZES.indexOf(recitsPrefSize()) + 1) % RECITS_SIZES.length];
    try { localStorage.setItem(RECITS_PREFS_KEY, JSON.stringify({ size: next })); } catch (e) {}
    const screen = document.getElementById('screen-lecon');
    const y = recitScrollRatio(screen);
    leconApplySize();
    requestAnimationFrame(() => { screen.scrollTop = Math.round((screen.scrollHeight - screen.clientHeight) * y); });
}

// Le bas du cahier atteint : la leçon est lue.
function leconOnScroll() {
    const screen = document.getElementById('screen-lecon');
    if (leconVue === 'cahier' && leconCurrent && recitScrollRatio(screen) > 0.9) leconMarkRead();
}

// --- Le texte balisé --------------------------------------------------------------------------------------------
function leconInline(parent, text) {
    (function walk(box, parts) {
        parts.forEach(p => {
            if (p.t === 'text') box.appendChild(document.createTextNode(p.v));
            else if (p.t === 'mot') {
                const a = recitEl('a', 'lecon-mot', p.v);
                a.href = '#';
                a.setAttribute('role', 'button');
                a.onclick = (e) => { e.preventDefault(); leconOpenMot(p.id, a); };
                box.appendChild(a);
            } else {
                const el = recitEl({ surligne: 'mark', gras: 'strong', em: 'em' }[p.t]);
                walk(el, p.c);
                box.appendChild(el);
            }
        });
    }(parent, LeconsCore.parseInline(text)));
    return parent;
}

function leconText(tag, cls, text) {
    return leconInline(recitEl(tag, cls), text);
}

function leconOpenMot(id, opener) {
    const m = leconCurrent && leconCurrent.mots[id];
    if (!m) return;
    recitFicheOpener = opener || null;
    const body = document.getElementById('recit-fiche-body');
    const title = recitEl('h3', 'recit-fiche-title', m.mot);
    title.id = 'recit-fiche-title';
    body.replaceChildren(title, recitEl('p', 'recit-fiche-text', m.def));
    document.getElementById('recit-fiche').classList.remove('hidden');
    document.getElementById('recit-fiche-close').focus();
}

// --- Les blocs, communs au cahier et aux cartes -------------------------------------------------------------------
function leconBox(cls, label, titre) {
    const box = recitEl('aside', 'lecon-box ' + cls);
    box.appendChild(recitEl('p', 'lecon-box-label', label));
    if (titre) box.appendChild(recitEl('h4', 'lecon-box-title', titre));
    return box;
}

function leconQuestion(q, r) {
    const d = recitEl('details', 'lecon-question');
    d.appendChild(recitEl('summary', null, q));
    d.appendChild(leconText('p', null, r));
    return d;
}

// 1850000 -> « 1 850 000 », 52.4 -> « 52,4 » : l'écriture française, comme le reste de la leçon.
const leconNombre = n => String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

function leconBloc(b) {
    if (b.type === 'p') return leconText('p', 'lecon-p', b.texte);
    if (b.type === 'figure') {
        const fig = recitEl('figure', 'lecon-figure lecon-doc');
        fig.appendChild(recitEl('h4', 'lecon-doc-title', b.titre));
        const img = recitEl('img');
        img.src = b.src;
        img.alt = b.alt;
        if (/\.svg$/.test(b.src)) {
            const zoom = recitEl('button', 'lecon-zoom');
            zoom.type = 'button';
            zoom.setAttribute('aria-label', t('recits.zoom') + ' : ' + b.titre);
            zoom.onclick = () => recitZoomFigure(b.src, b.alt, zoom);
            zoom.appendChild(img);
            fig.appendChild(zoom);
        } else {
            fig.classList.add('is-photo');
            fig.appendChild(img);
        }
        if (b.cle) {
            const key = recitEl('ul', 'lecon-cle');
            b.cle.forEach(k => {
                const li = recitEl('li');
                const dot = recitEl('span', 'lecon-cle-dot');
                dot.style.background = k.couleur;
                li.append(dot, document.createTextNode(k.texte));
                key.appendChild(li);
            });
            fig.appendChild(key);
        }
        const cap = recitEl('figcaption');
        if (b.legende) leconInline(cap, b.legende);
        cap.appendChild(recitEl('span', 'lecon-credit', b.credit));
        fig.appendChild(cap);
        (b.questions || []).forEach(q => fig.appendChild(leconQuestion(q[0], q[1])));
        return fig;
    }
    if (b.type === 'anecdote') {
        const box = leconBox('is-anecdote', t('lecons.anecdote'), b.titre);
        box.appendChild(leconText('p', null, b.texte));
        box.appendChild(recitEl('p', 'lecon-box-note', b.fiabilite));
        return box;
    }
    if (b.type === 'idee') {
        const box = leconBox('is-idee', t('lecons.idee'), '«\u00a0' + b.affirmation + '\u00a0»');
        const p = recitEl('p');
        p.appendChild(recitEl('strong', null, b.verdict + ' '));
        box.appendChild(leconInline(p, b.texte));
        return box;
    }
    if (b.type === 'cas') {
        const box = leconBox('is-cas', t('lecons.cas'), b.titre);
        box.appendChild(leconText('p', null, b.texte));
        box.appendChild(leconQuestion(b.question, b.reponse));
        return box;
    }
    if (b.type === 'citation') {
        const q = recitEl('blockquote', 'lecon-citation');
        q.appendChild(recitEl('p', null, '«\u00a0' + b.texte + '\u00a0»'));
        q.appendChild(recitEl('cite', null, b.source));
        return q;
    }
    if (b.type === 'tableau') {
        const fig = recitEl('figure', 'lecon-doc');
        const table = recitEl('table', 'lecon-tableau');
        table.appendChild(recitEl('caption', 'lecon-doc-title', b.titre));
        const head = recitEl('tr');
        head.appendChild(recitEl('td'));
        b.colonnes.forEach(c => { const th = recitEl('th', null, c); th.scope = 'col'; head.appendChild(th); });
        const thead = recitEl('thead');
        thead.appendChild(head);
        const tbody = recitEl('tbody');
        b.lignes.forEach(l => {
            const tr = recitEl('tr');
            l.forEach((c, i) => { const cell = leconText(i ? 'td' : 'th', null, c); if (!i) cell.scope = 'row'; tr.appendChild(cell); });
            tbody.appendChild(tr);
        });
        table.append(thead, tbody);
        fig.appendChild(table);
        if (b.source) { const cap = recitEl('figcaption'); cap.appendChild(recitEl('span', 'lecon-credit', b.source)); fig.appendChild(cap); }
        return fig;
    }
    if (b.type === 'barres') {
        const fig = recitEl('figure', 'lecon-doc');
        fig.appendChild(recitEl('h4', 'lecon-doc-title', b.titre));
        // « % » suit chaque valeur ; une unité plus longue se lit une seule fois, sous le titre.
        const percent = b.unite === '%';
        if (b.unite && !percent) fig.appendChild(recitEl('p', 'lecon-barres-unite', b.unite));
        const max = Math.max(...b.lignes.map(l => l.valeur));
        const list = recitEl('ul', 'lecon-barres');
        b.lignes.forEach(l => {
            const li = recitEl('li');
            li.appendChild(recitEl('span', 'lecon-barre-nom', l.nom));
            const track = recitEl('span', 'lecon-barre-piste');
            const bar = recitEl('span', 'lecon-barre' + (l.prevision ? ' is-prevision' : ''));
            // La valeur, écrite au bout de la barre, garde sa place (5em), et les barres restent proportionnelles entre elles.
            bar.style.width = `calc((100% - 5em) * ${Math.max(0.01, l.valeur / max).toFixed(4)})`;
            track.append(bar, recitEl('span', 'lecon-barre-valeur', leconNombre(l.valeur) + (percent ? '\u00a0%' : '')));
            li.appendChild(track);
            list.appendChild(li);
        });
        fig.appendChild(list);
        const cap = recitEl('figcaption');
        if (b.lignes.some(l => l.prevision)) cap.appendChild(document.createTextNode(t('lecons.forecast')));
        cap.appendChild(recitEl('span', 'lecon-credit', b.source));
        fig.appendChild(cap);
        return fig;
    }
    return document.createTextNode('');
}

function leconReperes(lecon) {
    const dl = recitEl('dl', 'lecon-reperes');
    lecon.reperes.forEach(r => {
        const row = recitEl('div');
        row.append(recitEl('dt', null, r.date), leconText('dd', null, r.texte));
        dl.appendChild(row);
    });
    return dl;
}

function leconRetenir(lecon) {
    const box = recitEl('section', 'lecon-retenir');
    box.appendChild(recitEl('h3', null, t('lecons.keep')));
    const ul = recitEl('ul');
    lecon.retenir.forEach(x => ul.appendChild(leconText('li', null, x)));
    box.appendChild(ul);
    return box;
}

// Une question à choix : la bonne réponse et son explication apparaissent dès qu'on a répondu.
function leconQuizEl(q, onAnswer) {
    const box = recitEl('div', 'lecon-quiz');
    box.appendChild(recitEl('p', 'lecon-quiz-question', q.question));
    const result = recitEl('p', 'lecon-quiz-result');
    result.setAttribute('role', 'status');
    const buttons = q.reponses.map((r, i) => {
        const b = recitEl('button', 'lecon-quiz-btn', r);
        b.type = 'button';
        b.onclick = () => {
            const ok = i === q.bonne;
            buttons.forEach((x, j) => {
                // aria-disabled plutôt que disabled : le focus reste sur la réponse choisie.
                x.setAttribute('aria-disabled', 'true');
                x.onclick = null;
                if (j === q.bonne) x.classList.add('is-right');
                else if (j === i) x.classList.add('is-wrong');
            });
            result.append(recitEl('strong', null, t(ok ? 'lecons.right' : 'lecons.wrong') + ' '), document.createTextNode(q.explication));
            if (onAnswer) onAnswer(ok);
        };
        box.appendChild(b);
        return b;
    });
    box.appendChild(result);
    return box;
}

function leconActions(lecon, vue) {
    const box = recitEl('div', 'lecon-actions');
    const add = (label, cls, fn) => {
        const b = recitEl('button', 'btn ' + cls, label);
        b.type = 'button';
        b.onclick = fn;
        box.appendChild(b);
    };
    if (vue === 'cahier') add('🃏 ' + t('lecons.to_cards'), '', () => { leconMarkRead(); leconCarte = 0; leconScore = {}; leconSetVue('cartes'); });
    else add('📖 ' + t('lecons.to_notebook'), '', () => leconSetVue('cahier'));
    if ((lecon.evenements || []).length >= 3) add('🎯 ' + t('lecons.play_events', { count: lecon.evenements.length }), 'btn-secondary', () => startLeconJeu(lecon, 'screen-lecon'));
    const suite = LeconsCore.next(leconsCatalog, lecon.id);
    if (suite) add(t('lecons.next', { titre: suite.titre }) + ' ›', 'btn-secondary', () => openLecon(suite.id, leconReturn, 'cahier'));
    return box;
}

// --- Le cahier ---------------------------------------------------------------------------------------------------
function renderLeconCahier() {
    const l = leconCurrent;
    const art = document.getElementById('lecon-cahier');
    art.replaceChildren();

    const hero = recitEl('header', 'lecon-hero' + (l.image ? ' has-image' : ''));
    if (l.image) {
        const img = recitEl('img', 'lecon-hero-img');
        img.src = l.image.src;
        img.alt = l.image.alt;
        if (l.image.position) img.style.objectPosition = l.image.position;
        hero.appendChild(img);
    }
    const head = recitEl('div', 'lecon-hero-text');
    head.appendChild(recitEl('p', 'lecon-hero-theme', t('lecons.matiere_' + l.matiere) + ' · ' + classeNom(l.classe) + ' · ' + l.theme));
    head.appendChild(recitEl('h1', 'lecon-hero-title', l.titre));
    head.appendChild(recitEl('p', 'lecon-hero-question', l.question));
    head.appendChild(recitEl('p', 'lecon-hero-meta', t('lecons.minutes', { min: LeconsCore.readingMinutes(l) })));
    hero.appendChild(head);
    art.appendChild(hero);

    const body = recitEl('div', 'lecon-corps' + (leconEssentiel ? ' is-essentiel' : ''));
    const ess = recitEl('button', 'lecon-essentiel-btn', '🖍️ ' + t('lecons.essential'));
    ess.type = 'button';
    ess.setAttribute('aria-pressed', leconEssentiel ? 'true' : 'false');
    ess.onclick = () => {
        leconEssentiel = !leconEssentiel;
        body.classList.toggle('is-essentiel', leconEssentiel);
        ess.setAttribute('aria-pressed', leconEssentiel ? 'true' : 'false');
    };
    body.appendChild(ess);
    body.appendChild(leconText('p', 'lecon-accroche', l.accroche));
    const rep = recitEl('section', 'lecon-reperes-box');
    rep.appendChild(recitEl('h3', null, t(l.matiere === 'geographie' ? 'lecons.figures' : 'lecons.landmarks')));
    rep.appendChild(leconReperes(l));
    body.appendChild(rep);

    const seen = {};
    l.parties.forEach((p, i) => {
        const sec = recitEl('section', 'lecon-partie');
        const col = recitEl('div', 'lecon-partie-texte');
        col.appendChild(recitEl('h2', 'lecon-partie-titre', LECONS_ROMAINS[i] + '. ' + p.titre));
        p.blocs.forEach(b => {
            const el = leconBloc(b);
            if (b.type !== 'p') el.classList.add('lecon-hors-essentiel');
            col.appendChild(el);
        });
        sec.appendChild(col);
        // Sur grand écran, les définitions de la partie passent dans la marge (masquées ailleurs : on touche le mot).
        const words = LeconsCore.wordsOfPart(p).filter(id => !seen[id]);
        const marge = recitEl('aside', 'lecon-marge');
        marge.setAttribute('aria-label', t('lecons.words'));
        words.forEach(id => {
            seen[id] = true;
            const d = recitEl('div');
            d.append(recitEl('strong', null, l.mots[id].mot), recitEl('p', null, l.mots[id].def));
            marge.appendChild(d);
        });
        sec.appendChild(marge);
        body.appendChild(sec);
    });

    body.appendChild(leconRetenir(l));

    const quiz = recitEl('section', 'lecon-exercices');
    quiz.appendChild(recitEl('h2', 'lecon-partie-titre', t('lecons.check')));
    l.quiz.forEach(q => quiz.appendChild(leconQuizEl(q)));
    body.appendChild(quiz);
    const write = leconBox('is-cas', t('lecons.train'));
    write.appendChild(leconText('p', null, l.ecrire));
    body.appendChild(write);
    body.appendChild(leconActions(l, 'cahier'));

    const src = recitEl('section', 'lecon-sources');
    src.appendChild(recitEl('h3', null, t('lecons.sources')));
    const ul = recitEl('ul');
    l.sources.forEach(s => ul.appendChild(recitEl('li', null, s)));
    src.appendChild(ul);
    body.appendChild(src);
    art.appendChild(body);
}

// --- Les cartes ---------------------------------------------------------------------------------------------------
function renderLeconCarte(moveFocus) {
    const l = leconCurrent;
    const cartes = LeconsCore.cartes(l);
    leconCarte = Math.min(Math.max(0, leconCarte), cartes.length - 1);
    const c = cartes[leconCarte];
    const last = leconCarte === cartes.length - 1;
    const box = document.getElementById('lecon-carte');
    box.replaceChildren(leconCarteEl(l, c));
    box.className = 'lecon-carte is-' + c.type;
    document.getElementById('lecon-carte-n').textContent = t('lecons.card_of', { n: leconCarte + 1, total: cartes.length });
    document.getElementById('lecon-progres-fill').style.width = Math.round((leconCarte + 1) / cartes.length * 100) + '%';
    document.getElementById('lecon-carte-prev').disabled = leconCarte === 0;
    document.getElementById('lecon-carte-next').classList.toggle('hidden', last);
    if (last) leconFinishCards(l);
    document.getElementById('screen-lecon').scrollTop = 0;
    if (moveFocus) box.focus({ preventScroll: true });
}

function leconGoCarte(step) {
    const n = LeconsCore.cartes(leconCurrent).length;
    const to = leconCarte + step;
    if (to < 0 || to >= n) return;
    leconCarte = to;
    renderLeconCarte(true);
}

function leconCarteEl(l, c) {
    const box = recitEl('div', 'lecon-carte-in');
    if (c.type === 'couverture') {
        if (l.image) {
            const img = recitEl('img', 'lecon-carte-img');
            img.src = l.image.src;
            img.alt = l.image.alt;
            if (l.image.position) img.style.objectPosition = l.image.position;
            box.appendChild(img);
        }
        box.appendChild(recitEl('p', 'lecon-carte-label', t('lecons.matiere_' + l.matiere) + ' · ' + classeNom(l.classe)));
        box.appendChild(recitEl('h1', 'lecon-carte-titre', l.titre));
        box.appendChild(recitEl('p', 'lecon-carte-question', l.question));
    } else if (c.type === 'essentiel') {
        box.appendChild(recitEl('p', 'lecon-carte-label', LECONS_ROMAINS[c.partie] + '. ' + c.titre));
        const ul = recitEl('ul', 'lecon-carte-phrases');
        c.phrases.forEach(p => ul.appendChild(leconText('li', null, p)));
        box.appendChild(ul);
    } else if (c.type === 'document') {
        box.appendChild(recitEl('p', 'lecon-carte-label', LECONS_ROMAINS[c.partie] + '. ' + c.titre));
        box.appendChild(leconBloc(c.bloc));
    } else if (c.type === 'mot' || c.type === 'repere') {
        // Recto, verso : on cherche d'abord la réponse de tête, puis on retourne la carte.
        box.appendChild(recitEl('p', 'lecon-carte-label', t(c.type === 'mot' ? 'lecons.card_word' : (l.matiere === 'geographie' ? 'lecons.card_figure' : 'lecons.card_date'))));
        const flip = recitEl('button', 'lecon-flip');
        flip.type = 'button';
        flip.setAttribute('aria-expanded', 'false');
        flip.appendChild(recitEl('span', 'lecon-flip-recto', c.recto));
        const verso = recitEl('span', 'lecon-flip-verso', t('lecons.flip'));
        flip.appendChild(verso);
        flip.onclick = () => {
            const open = flip.getAttribute('aria-expanded') === 'true';
            flip.setAttribute('aria-expanded', open ? 'false' : 'true');
            verso.replaceChildren();
            if (open) verso.textContent = t('lecons.flip'); else leconInline(verso, c.verso);
        };
        box.appendChild(flip);
    } else if (c.type === 'retenir') {
        box.appendChild(leconRetenir(l));
    } else if (c.type === 'quiz') {
        box.appendChild(recitEl('p', 'lecon-carte-label', t('lecons.question_of', { n: c.index + 1, total: l.quiz.length })));
        const done = c.index in leconScore;
        // Revenir sur une question déjà faite permet de la refaire, mais seule la première réponse compte.
        box.appendChild(leconQuizEl(l.quiz[c.index], ok => { if (!done) leconScore[c.index] = ok; }));
    } else if (c.type === 'fin') {
        const ok = Object.values(leconScore).filter(Boolean).length;
        box.appendChild(recitEl('p', 'lecon-carte-label', t('lecons.end_title')));
        box.appendChild(recitEl('p', 'lecon-carte-score', ok + ' / ' + l.quiz.length));
        const all = Object.keys(leconScore).length === l.quiz.length;
        box.appendChild(recitEl('p', 'lecon-carte-question', t(!all ? 'lecons.end_partial' : ok === l.quiz.length ? 'lecons.end_perfect' : 'lecons.end_good')));
        const again = recitEl('button', 'btn btn-secondary', '↻ ' + t('lecons.again'));
        again.type = 'button';
        again.onclick = () => { leconCarte = 0; leconScore = {}; renderLeconCarte(true); };
        const actions = leconActions(l, 'cartes');
        actions.insertBefore(again, actions.firstChild);
        box.appendChild(actions);
    }
    return box;
}

// Le meilleur score, une fois toutes les questions faites.
function leconFinishCards(l) {
    if (Object.keys(leconScore).length !== l.quiz.length) return;
    const ok = Object.values(leconScore).filter(Boolean).length;
    const d = leconsStore();
    const prev = d.quiz[l.id];
    if (prev && prev.total === l.quiz.length && prev.best >= ok) return;
    d.quiz[l.id] = { best: ok, total: l.quiz.length };
    leconsStoreSave(d);
}

// --- Jouer les événements d'une leçon -------------------------------------------------------------------------------
// Une session de révision sur ces seuls événements, comme le quiz de fin d'un récit ; « Retour » ramène d'où l'on vient.
function startLeconJeu(source, from) {
    const events = (source.evenements || []).map(id => recitFindEvent(id)).filter(Boolean).map(item => item.event);
    if (events.length < 3) { showToast(t('recits.unavailable')); return; }
    leconQuizEvents = events;
    leconQuizReturn = from;
    leconQuizTitle = source.titre;
    revisionKind = 'lecon';
    revisionRequestedSize = events.length;
    revisionMode = true;
    favoritesMode = false;
    dailyChallengeMode = false;
    weeklyChallengeMode = false;
    revisionEvents = shuffleArray(events.slice());
    showScreen('screen-modes', 'forward');
}
let leconQuizTitle = '';

// --- « Lire la leçon » dans la fiche d'un événement -------------------------------------------------------------------
// Mêmes règles que « Lire le récit » : jamais pendant une partie.
function renderModalLeconButtons(evt) {
    const row = document.getElementById('modal-lecon-row');
    if (!row) return;
    row.replaceChildren();
    row.classList.add('hidden');
    const gameScreen = document.getElementById('screen-game');
    const gameRunning = !!gameScreen && !gameScreen.classList.contains('hidden') && currentMode !== 'discovery';
    if (gameRunning || !evt || !evt.id) return;
    leconsLoadCatalog().then(list => {
        if (!currentModal || currentModal.evt !== evt) return;
        const ids = (typeof LinkedEvents !== 'undefined' && typeof getLinkIndex === 'function') ? getLinkIndex().idsFor(evt) : [evt.id];
        const lecons = LeconsCore.forEvent(list, ids);
        if (!lecons.length) return;
        row.replaceChildren();
        lecons.forEach(l => {
            const btn = recitEl('button', 'btn btn-secondary', '📓 ' + t('lecons.read_named', { classe: l.matiere === 'hggsp' ? t('lecons.matiere_hggsp') + ' ' + classeNom(l.classe) : l.classe, titre: l.titre }));
            btn.type = 'button';
            btn.onclick = () => {
                const from = visibleScreenId() || 'screen-categories';
                closeModal();
                openLecon(l.id, from, 'cahier');
            };
            row.appendChild(btn);
        });
        row.classList.remove('hidden');
    }).catch(() => {});
}

// Glisser d'une carte à l'autre (téléphone) et flèches du clavier (ordinateur).
document.addEventListener('DOMContentLoaded', () => {
    const zone = document.getElementById('lecon-cartes');
    if (!zone) return;
    let start = null;
    zone.addEventListener('touchstart', e => { start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    zone.addEventListener('touchend', e => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
        start = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) leconGoCarte(dx < 0 ? 1 : -1);
    }, { passive: true });
    zone.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') { e.preventDefault(); leconGoCarte(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); leconGoCarte(-1); }
    });
});
