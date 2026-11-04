// La tsaraat (js/tsaraatData.js, js/tsaraatCore.js) : les arbres de décision vérifiés contre le Lévitique 13-14 (texte hébreu de data/tanakh/levitique.json)
// et contre les schémas de l'ouvrage de référence, les contrôles de cohérence, le mode « cohen », puis le branchement de l'écran (js/app/tsaraat.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/tsaraatData.js');
const C = require('../js/tsaraatCore.js');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const fr = JSON.parse(read('ui/fr.json')).tools;
const lev = JSON.parse(read('data/tanakh/levitique.json'));

// Le verset hébreu sans voyelles ni cantillation : « 13:50 » → les consonnes.
const heb = (ch, v) => lev.chapters[ch - 1][v - 1].replace(/[\u0591-\u05C7]/g, '');
// Le verset contient ces mots, dans cet ordre (les espaces et le maqaf ne comptent pas : le texte du dépôt les place parfois autrement).
const has = (ch, v, ...parts) => {
    let rest = heb(ch, v).replace(/[\s\u05BE]/g, '');
    parts.forEach(part => {
        const at = rest.indexOf(part.replace(/\s/g, ''));
        assert.ok(at >= 0, `Lévitique ${ch}:${v} ne contient pas « ${part} »`);
        rest = rest.slice(at);
    });
};

// Le verdict et la ligne de résultat d'un parcours : (support, [numéros d'options]) → { id, verdict, short }.
function end(support, choices) {
    const w = C.walk(support, choices);
    assert.equal(w.error, null, support + ' ' + JSON.stringify(choices));
    assert.ok(w.done, support + ' ' + JSON.stringify(choices) + ' ne finit pas sur un verdict');
    return { id: w.nodeId, verdict: w.node.verdict, short: w.node.short };
}

test('les arbres sont cohérents : pas d\'impasse, pas de cycle, tout est atteignable, les jours augmentent, les versets existent', () => {
    assert.deepEqual(C.validate(), []);
});

test('le nombre de versets des chapitres 13 et 14 correspond au texte du dépôt', () => {
    assert.equal(lev.chapters[12].length, C.VERSES[13]);
    assert.equal(lev.chapters[13].length, C.VERSES[14]);
});

test('parseRef lit les versets cités', () => {
    assert.deepEqual(C.parseRef('13:3, 13:10-11'), [{ ch: 13, from: 3, to: 3 }, { ch: 13, from: 10, to: 11 }]);
    assert.deepEqual(C.parseRef('Lévitique 14:33-53'), [{ ch: 14, from: 33, to: 53 }]);
    assert.deepEqual(C.parseRef(''), []);
});

test('les contrôles repèrent bien une impasse, un cycle et un verset inexistant', () => {
    const peau = D.SUPPORTS.find(s => s.id === 'peau');
    const saved = JSON.stringify(peau.nodes);
    try {
        peau.nodes.sem1.options[0].to = 'start';
        peau.nodes.sem2.options = [];
        peau.nodes.sem1.ref = '13:99';
        const p = C.validate().join('\n');
        assert.match(p, /cycle/);
        assert.match(p, /impasse/);
        assert.match(p, /inexistant/);
    } finally {
        peau.nodes = JSON.parse(saved);
        D.SUPPORTS.forEach(s => { if (s.id === 'calvitie') s.nodes = peau.nodes; });
    }
    assert.deepEqual(C.validate(), []);
});

test('la peau : les cinq issues du schéma, au verset près (13:3-8, 13:10)', () => {
    assert.equal(end('peau', [0]).verdict, 'metsora');          // poil blanc ou chair saine : impur tout de suite
    assert.equal(end('peau', [1, 0]).verdict, 'metsora');       // étendue après sept jours
    assert.equal(end('peau', [1, 1, 0]).verdict, 'pur');        // assombrie après la deuxième semaine
    assert.equal(end('peau', [1, 1, 1]).verdict, 'metsora');    // inchangée ou étendue
    assert.equal(C.allPaths('peau').length, 4);
    assert.ok(D.SUPPORTS.find(s => s.id === 'peau').nodes.pur.later.includes('13:7-8'));
    // Le verset : poil blanc (13:3), chair saine (13:10), « isoler sept jours » (13:4), « une deuxième fois » (13:5), « assombrie » (13:6).
    has(13, 3, 'שער בנגע הפך לבן');
    has(13, 10, 'מחית בשר חי');
    has(13, 4, 'שבעת ימים');
    has(13, 5, 'שבעת ימים שנית');
    has(13, 6, 'כהה הנגע');
});

test('la calvitie suit les lois de la peau (13:42-44)', () => {
    const peau = D.SUPPORTS.find(s => s.id === 'peau');
    const bald = D.SUPPORTS.find(s => s.id === 'calvitie');
    assert.equal(bald.nodes, peau.nodes);
    assert.equal(end('calvitie', [1, 1, 0]).verdict, 'pur');
    has(13, 42, 'בקרחת או בגבחת');
});

test('l\'inflammation, la blessure ou la brûlure : une seule semaine (13:18-28)', () => {
    assert.equal(end('inflammation', [0]).verdict, 'metsora');
    assert.equal(end('inflammation', [1, 0]).verdict, 'metsora');
    assert.equal(end('inflammation', [1, 1]).verdict, 'pur');
    assert.equal(D.SUPPORTS.find(s => s.id === 'inflammation').maxDay, 7);
    has(13, 21, 'שבעת ימים');
    has(13, 23, 'צרבת השחין');
    has(13, 28, 'צרבת המכוה');
});

test('le nétek : trois cas au départ, rasage autour du nétek, deux semaines (13:30-37)', () => {
    assert.equal(end('netek', [0]).verdict, 'pur');            // des poils, aucun jaune (13:37)
    assert.equal(end('netek', [1]).verdict, 'metsora');         // un poil jaune (13:30)
    assert.equal(end('netek', [2, 0]).verdict, 'metsora');
    assert.equal(end('netek', [2, 1, 0]).verdict, 'metsora');
    assert.equal(end('netek', [2, 1, 1]).verdict, 'pur');
    assert.equal(C.allPaths('netek').length, 5);
    has(13, 30, 'שער צהב');
    has(13, 37, 'שער שחר צמח');
    has(13, 33, 'והתגלח ואת הנתק לא יגלח');
    has(13, 34, 'וכבס בגדיו וטהר');
    const sem2 = D.SUPPORTS.find(s => s.id === 'netek').nodes.sem2;
    assert.ok(sem2.q.includes('deux poils') && sem2.trad, 'les deux poils sont une précision de la tradition');
});

test('les vêtements : brûler, déchirer et réparer, ou rien (13:47-59)', () => {
    assert.equal(end('vetement', [0, 0]).verdict, 'metsora');           // étendue après sept jours : on brûle
    assert.match(end('vetement', [0, 0]).short, /brûle/);
    assert.equal(end('vetement', [0, 1, 0]).verdict, 'pur');            // disparue après le lavage
    assert.equal(end('vetement', [0, 1, 1]).verdict, 'partiel');        // assombrie : on déchire
    assert.match(end('vetement', [0, 1, 1]).short, /déchire/);
    assert.equal(end('vetement', [0, 1, 2]).verdict, 'metsora');        // inchangée : on brûle
    assert.match(end('vetement', [0, 1, 2]).short, /brûle/);
    assert.ok(D.SUPPORTS.find(s => s.id === 'vetement').nodes.dechire.later.includes('13:57'));
    has(13, 52, 'באש תשרף');
    has(13, 54, 'וכבסו', 'שנית');
    has(13, 55, 'לא הפך הנגע את עינו');
    has(13, 56, 'וקרע אתו');
    has(13, 57, 'באש תשרפנו');
    has(13, 58, 'וכבס שנית וטהר');
    has(13, 48, 'בשתי או בערב');
});

test('les maisons : jusqu\'à trois semaines, démolition ou deux oiseaux (14:33-53)', () => {
    assert.equal(end('maison', [0, 0, 0]).id, 'pur_oiseaux');          // étendue, pierres remplacées, pas réapparue
    assert.equal(end('maison', [0, 0, 1]).id, 'demolition');           // étendue, réapparue
    assert.equal(end('maison', [0, 1]).id, 'pur_gratte');              // disparue ou assombrie dès la première semaine
    assert.equal(end('maison', [0, 2, 0]).id, 'pur_oiseaux');          // inchangée, puis disparue
    assert.equal(end('maison', [0, 2, 1, 0]).id, 'pur_oiseaux');       // troisième semaine, pas réapparue
    assert.equal(end('maison', [0, 2, 1, 1]).id, 'demolition');        // troisième semaine, réapparue
    assert.equal(C.allPaths('maison').length, 6);
    assert.equal(D.SUPPORTS.find(s => s.id === 'maison').maxDay, 21);
    // Les semaines que le verset ne dit pas portent la mention « tradition » : la deuxième semaine d'une maison qui n'a pas bougé, et la troisième.
    const n = D.SUPPORTS.find(s => s.id === 'maison').nodes;
    assert.ok(n.sem2.trad && n.pierres2.trad && n.sem1.options[1].trad && n.sem1.options[2].trad);
    assert.ok(!n.pierres.trad, 'le remplacement des pierres après une plaie étendue est dans le verset (14:39-43)');
    has(14, 36, 'ופנו את הבית');
    has(14, 38, 'והסגיר את הבית שבעת ימים');
    has(14, 40, 'וחלצו');
    has(14, 45, 'ונתץ את הבית');
    has(14, 48, 'וטהר הכהן את הבית');
    has(14, 49, 'שתי צפרים');
    has(14, 46, 'יטמא עד הערב');
});

test('la frise : les jours d\'examen de chaque support, et le dernier jour atteint', () => {
    D.SUPPORTS.forEach(s => {
        const tl = C.timeline(s.id, []);
        assert.equal(tl.marks[0], 0);
        assert.equal(tl.marks[tl.marks.length - 1], s.maxDay);
        assert.equal(tl.reached, 0);
    });
    assert.deepEqual(C.timeline('peau', []).marks, [0, 7, 14]);
    assert.deepEqual(C.timeline('maison', []).marks, [0, 7, 14, 21]);
    assert.deepEqual(C.timeline('inflammation', []).marks, [0, 7]);
    assert.equal(C.timeline('peau', [1]).reached, 7);
    assert.equal(C.timeline('peau', [1, 1]).reached, 14);
    assert.equal(C.timeline('maison', [0, 2, 1]).reached, 21);
    assert.equal(C.timeline('peau', [1, 1, 0]).reached, 14, 'le verdict garde le dernier jour d\'examen');
});

test('walk signale une option inconnue et un parcours trop long', () => {
    assert.equal(C.walk('peau', [9]).error, 'option');
    assert.equal(C.walk('peau', [0, 0]).error, 'trop de choix');
    assert.equal(C.walk('inconnu', []).error, 'support');
    assert.equal(C.walk('peau', []).nodeId, 'start');
});

test('le mode « cohen » : un cas bien formé, une bonne réponse qui est vraiment la suite du parcours', () => {
    let seed = 11;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const seen = new Set();
    for (let i = 0; i < 1500; i++) {
        const k = C.makeCase(random);
        seen.add(k.support);
        assert.ok(k.choices.length >= 2 && k.choices.length <= 4, 'réponses : ' + k.choices.length);
        assert.equal(new Set(k.choices).size, k.choices.length, 'des réponses en double');
        assert.equal(k.choices[k.answer], k.explain.label);
        assert.ok(C.checkCase(k, k.answer));
        assert.ok(!C.checkCase(k, (k.answer + 1) % k.choices.length));
        assert.ok(k.observation && k.explain.ref && k.q);
        // L'histoire est une suite de jours qui augmentent, et se termine avant la décision.
        let day = -1;
        k.story.forEach(s => { assert.ok(s.day > day); day = s.day; });
        assert.ok(k.day >= day);
        // Rejouer : l'histoire et l'observation sont bien les choix d'un parcours réel de l'arbre.
        const paths = C.allPaths(k.support);
        const nodes = C.SUPPORT_BY_ID[k.support].nodes;
        const ok = paths.some(p => {
            const w = C.walk(k.support, p.choices.slice(0, k.story.length));
            if (w.steps.length !== k.story.length) return false;
            const texts = w.steps.map(s => C.observation(nodes[s.nodeId], nodes[s.nodeId].options[s.optionIndex]));
            if (texts.join('|') !== k.story.map(s => s.text).join('|')) return false;
            const node = w.node;
            return node.options.some(o => C.observation(node, o) === k.observation && C.outcomeLabel(k.support, o.to) === k.explain.label);
        });
        assert.ok(ok, 'cas non rejouable : ' + JSON.stringify(k));
    }
    assert.equal(seen.size, D.SUPPORTS.length, 'tous les supports sortent');
});

test('le mode « cohen » respecte le support demandé, et les mauvaises réponses ne sont jamais une étape déjà passée', () => {
    let seed = 5;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 300; i++) {
        const k = C.makeCase(random, 'maison');
        assert.equal(k.support, 'maison');
        if (k.day >= 7) assert.ok(!k.choices.includes('La maison est isolée sept jours'));
    }
});

test('la purification du métsora : l\'ordre des jours et les chiffres du texte (14:1-32)', () => {
    const days = D.PURIFICATION.map(s => s.day);
    assert.deepEqual(days, [null, 0, 0, 0, 7, 8]);
    D.PURIFICATION.concat([D.POOR, D.HOUSE_PURIFICATION]).forEach(s => {
        C.parseRef(s.ref).forEach(c => assert.ok(c.from >= 1 && c.to <= C.VERSES[c.ch], s.title));
        assert.ok(s.lines.length >= 1);
    });
    // Les chiffres cités dans le texte, contre le verset.
    has(14, 10, 'שני כבשים תמימים', 'וכבשה אחת בת שנתה תמימה', 'ושלשה עשרנים');
    has(14, 10, 'ולג אחד שמן');
    has(14, 7, 'שבע פעמים');
    has(14, 9, 'גבת עיניו');
    has(14, 8, 'שבעת ימים');
    has(14, 14, 'תנוך אזן המטהר הימנית', 'בהן ידו הימנית', 'בהן רגלו הימנית');
    has(14, 21, 'ועשרון סלת אחד');
    has(14, 22, 'שתי תרים או שני בני יונה');
    has(14, 4, 'שתי צפרים חיות טהרות ועץ ארז ושני תולעת ואזב');
    const offerings = D.PURIFICATION.find(s => s.id === 'offrandes').lines.join(' ');
    assert.match(offerings, /deux agneaux sans défaut, une brebis d'un an/);
    assert.match(offerings, /trois dixièmes de fleur de farine/);
    assert.match(D.POOR.lines.join(' '), /un dixième de fleur de farine/);
});

test('le lexique et les couleurs : des mots, des versets existants', () => {
    D.GLOSSARY.forEach(g => { assert.ok(g.he && g.fr && g.text.length > 20, g.fr); });
    D.COLORS.clothes.concat(D.COLORS.houses).forEach(c => C.parseRef(c.ref).forEach(r => assert.ok(r.to <= C.VERSES[r.ch])));
    assert.equal(D.COLORS.skin.length, 4);
    assert.equal(D.COLORS.skin.filter(c => c.derived).length, 2);
    has(13, 49, 'ירקרק או אדמדם');
    has(14, 37, 'שקערורת ירקרקת או אדמדמת');
});

test('l\'écran : textes présents, écran et scripts branchés dans l\'index, le service worker, la boîte à outils et l\'accueil', () => {
    const code = read('js/app/tsaraat.js');
    const keys = new Set();
    for (const m of code.matchAll(/'tools\.(tsaraat_[a-z0-9_]+)'/g)) if (!m[1].endsWith('_')) keys.add(m[1]);
    ['parcours', 'couleurs', 'ensuite', 'cohen', 'mots'].forEach(tab => { keys.add('tsaraat_tab_' + tab); keys.add('tsaraat_lead_' + tab); });
    ['title', 'desc', 'intro', 'tabs_aria'].forEach(k => keys.add('tsaraat_' + k));
    assert.ok(keys.size >= 30, 'clés relevées : ' + keys.size);
    keys.forEach(k => assert.ok(fr[k], 'tools.' + k));
    assert.match(fr.tsaraat_day, /\{n\}/);
    assert.match(fr.tsaraat_score, /\{ok\}.*\{total\}/);
    assert.match(fr.tsaraat_answer_is, /\{label\}/);
    assert.match(fr.tsaraat_source, /\{ref\}/);
    assert.match(fr.tsaraat_timeline_aria, /\{reached\}.*\{max\}/);
    assert.ok(JSON.parse(read('ui/fr.json')).categories.holiness_tsaraat);

    const html = read('index.html');
    assert.ok(html.includes('id="screen-tool-tsaraat"'));
    assert.ok(html.includes('id="tool-tsaraat-tabs"') && html.includes('id="tool-tsaraat-body"'));
    assert.ok(html.includes("openTool('tsaraat', 'screen-tools')"));
    const order = ['js/tsaraatData.js', 'js/tsaraatCore.js', 'js/app/tsaraat.js'].map(f => html.indexOf(`<script src="${f}">`));
    order.forEach(i => assert.ok(i > 0));
    assert.ok(order[0] < order[1] && order[1] < order[2]);
    assert.ok(read('sw.js').includes("'./js/tsaraatData.js'") && read('sw.js').includes("'./js/tsaraatCore.js'") && read('sw.js').includes("'./js/app/tsaraat.js'"));
    const tools = read('js/app/tools.js');
    assert.ok(tools.includes("tsaraat: 'screen-tool-tsaraat'") && tools.includes('tsaraat: toolTsaraatInit'));
    assert.ok(read('js/app/categories.js').includes("openTool('tsaraat', 'screen-categories')"));
});
