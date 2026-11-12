// =========================================================================
// === LE CHEMIN DU TEMPS — LA LEÇON DE FIN DE NIVEAU (écran) ===
// =========================================================================
// Proposée (jamais imposée) à l'écran de fin d'un niveau gagné, et relisible depuis la fiche du niveau sur
// la carte. Elle reprend ce qu'on vient de voir : le fil conducteur et les idées à retenir (texte rédigé,
// js/pathRecaps.js), les repères sur lesquels on s'est trompé, puis la frise des repères du niveau avec une
// phrase de chaque fiche. La logique est dans js/pathRecapCore.js (pur, testé).

let levelRecapReturn = 'screen-path';
let levelRecapEssentials = null; // { bdd, ids } : les identifiants des incontournables, calculés une fois

function levelRecapEssentialIds() {
    const current = window.bdd || bdd || [];
    if (levelRecapEssentials && levelRecapEssentials.bdd === current) return levelRecapEssentials.ids;
    const ids = new Set();
    PathCore.flattenEvents(current).forEach(item => { if (item.essential) ids.add(item.id); });
    levelRecapEssentials = { bdd: current, ids };
    return ids;
}

function levelRecapEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.innerText = text;
    return el;
}

// Un repère : année, titre, et une phrase de sa fiche.
function levelRecapItem(item) {
    const li = levelRecapEl('li', 'level-recap-item' + (item.missed ? ' is-missed' : ''));
    const head = levelRecapEl('div', 'level-recap-item-head');
    head.appendChild(levelRecapEl('span', 'level-recap-year', formatYear(item.date)));
    head.appendChild(levelRecapEl('strong', 'level-recap-name', item.title));
    if (item.essential) {
        const star = levelRecapEl('span', 'level-recap-essential', '⭐');
        star.setAttribute('role', 'img');
        star.setAttribute('aria-label', t('levelrecap.essential_aria'));
        head.appendChild(star);
    }
    li.appendChild(head);
    if (item.line) li.appendChild(levelRecapEl('p', 'level-recap-line', item.line));
    return li;
}

function levelRecapSection(title, className) {
    const section = levelRecapEl('section', 'level-recap-section' + (className ? ' ' + className : ''));
    section.appendChild(levelRecapEl('h3', 'level-recap-heading', title));
    return section;
}

function renderLevelRecap(located, recap) {
    const { world, level } = located;
    document.getElementById('level-recap-title').innerText = (level.boss ? '👑 ' : '') + pathLevelTitle(world, level);
    const body = document.getElementById('level-recap-body');
    body.innerHTML = '';

    body.appendChild(levelRecapEl('p', 'level-recap-kicker',
        level.boss ? t('levelrecap.kicker_boss', { world: pathWorldTitle(world) }) : t('levelrecap.kicker', { n: level.n, world: pathWorldTitle(world) })));

    if (recap.text) {
        const thread = levelRecapSection(t('levelrecap.thread'), 'level-recap-thread');
        thread.appendChild(levelRecapEl('p', 'level-recap-text', recap.text));
        body.appendChild(thread);
    }
    if (recap.keys.length) {
        const keys = levelRecapSection(t('levelrecap.keys'), 'level-recap-keys');
        const ul = levelRecapEl('ul', 'level-recap-list');
        recap.keys.forEach(k => ul.appendChild(levelRecapEl('li', '', k)));
        keys.appendChild(ul);
        body.appendChild(keys);
    }
    if (recap.review.length) {
        const review = levelRecapSection(t('levelrecap.review'), 'level-recap-review');
        review.appendChild(levelRecapEl('p', 'level-recap-hint', t('levelrecap.review_hint')));
        const ul = levelRecapEl('ul', 'level-recap-timeline');
        recap.review.forEach(item => ul.appendChild(levelRecapItem(item)));
        review.appendChild(ul);
        body.appendChild(review);
    }
    if (recap.timeline.length) {
        const frise = levelRecapSection(t('levelrecap.timeline'), 'level-recap-frise');
        const ul = levelRecapEl('ul', 'level-recap-timeline');
        recap.timeline.forEach(item => ul.appendChild(levelRecapItem(item)));
        frise.appendChild(ul);
        body.appendChild(frise);
    }
    if (!recap.text && !recap.timeline.length) {
        body.appendChild(levelRecapEl('p', 'level-recap-empty', t('levelrecap.empty')));
    }
    body.scrollTop = 0;
}

// `missed` : identifiants des repères ratés pendant le niveau (vide si on relit la leçon depuis la carte).
async function openLevelRecap(levelId, fromScreen, missed) {
    const located = pathLocateLevel(levelId);
    if (!located) return;
    levelRecapReturn = fromScreen || 'screen-path';
    const events = pathLevelEvents(levelId);
    // Les fiches sont chargées à la demande : on les attend (sans jamais bloquer si le réseau manque).
    try { await ensureDescriptions(events); } catch (e) { /* la frise s'affiche sans les phrases */ }
    const essentials = levelRecapEssentialIds();
    const recap = PathRecapCore.build({
        levelId,
        boss: located.level.boss,
        events: events.map(e => ({ id: e.id, date: e.date, titre: e.titre, description: e.description, essential: essentials.has(e.id) })),
        missed: missed || [],
        authored: typeof PathRecaps !== 'undefined' ? PathRecaps.get(levelId) : null
    });
    showScreen('screen-level-recap', 'forward');
    renderLevelRecap(located, recap);
    if (typeof A11y !== 'undefined' && A11y.focusQuestion) A11y.focusQuestion('screen-level-recap');
}

function levelRecapBack() {
    gamesBackTo(levelRecapReturn);
}
