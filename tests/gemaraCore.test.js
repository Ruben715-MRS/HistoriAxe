// Dictionnaire français – araméen, Guémara (js/gemaraData.js, js/gemaraCore.js) : intégrité des données, recherche dans les deux sens,
// filtres, et accord entre la source (scripts/gemara/entries.tsv), les données générées, l'écran et le service worker.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const G = require('../js/gemaraCore.js');
const L = require('../js/lexiconCore.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const he = (r) => r.results.map(e => e.he);
const firstHe = (q) => { const r = G.search(q).results[0]; return r && r.he; };
const byKey = (k) => G.ENTRIES.find(e => e.key === L.normalizeHebrew(k));

test('les données : chaque mot est complet et cohérent', () => {
    assert.ok(G.ENTRIES.length >= 100, 'effectif : ' + G.ENTRIES.length);
    const seen = new Set();
    G.ENTRIES.forEach(e => {
        assert.ok(e.he !== e.key, e.he + ' : le mot doit être vocalisé');
        assert.ok(!seen.has(e.he), 'doublon : ' + e.he);
        seen.add(e.he);
        assert.match(e.tr, /^[a-zéïḥʿ' -]+$/, e.he + ' : transcription « ' + e.tr + ' »');
        assert.ok(G.CATEGORIES.includes(e.cat), e.he + ' : catégorie ' + e.cat);
        assert.ok(e.fr.length >= 1 && e.fr.every(f => f.length > 0), e.he);
        assert.ok(['araméen', 'hébreu', 'commun'].includes(e.origin), e.he + ' : origine');
        assert.ok(G.TIERS.includes(e.tier), e.he + ' : palier');
        if (e.root) assert.match(e.root, /^[א-ת]{3}$/, e.he + ' : racine');
        e.forms.forEach(f => assert.match(f, /^[א-ת]+$/, e.he + ' : forme « ' + f + ' »'));
    });
});

test('les données : les mots-clés de la Guémara y sont, avec la bonne traduction principale', () => {
    const expected = { 'מאי': 'quoi ?', 'מנלן': 'd’où le savons-nous ?', 'קשיא': 'c’est difficile', 'תיקו': 'que cela reste (sans réponse)',
        'תיובתא': 'réfutation', 'פשיטא': 'c’est évident', 'אמר': 'dire', 'הכא': 'ici', 'התם': 'là-bas', 'סברא': 'raisonnement', 'חייב': 'tenu', 'פטור': 'exempt' };
    Object.keys(expected).forEach(k => {
        const e = byKey(k);
        assert.ok(e, k + ' absent');
        assert.equal(e.fr[0], expected[k], k);
    });
});

test('les liens vers le dictionnaire hébreu ne sont jamais morts', () => {
    const linked = G.ENTRIES.filter(e => e.heb);
    assert.ok(linked.length >= 5);
    linked.forEach(e => {
        const key = L.normalizeHebrew(e.heb);
        assert.ok(L.ENTRIES.some(x => x.key === key), e.he + ' : « ' + e.heb + ' » n’est pas dans le dictionnaire hébreu');
    });
});

test('recherche en araméen : avec ou sans voyelles, lettres finales comprises', () => {
    assert.equal(firstHe('מאי'), 'מַאי');
    assert.equal(firstHe('מַאי'), 'מַאי');
    assert.equal(firstHe('מאן'), 'מַאן');
    assert.equal(firstHe('תיקו'), 'תֵּיקוּ');
    assert.equal(firstHe('הכא'), 'הָכָא');
});

test('recherche en araméen : un mot exact passe avant un début de mot', () => {
    const r = G.search('מאי');
    assert.equal(r.results[0].he, 'מַאי');
    assert.ok(he(r).includes('מַאי טַעְמָא') && he(r).includes('מַאי שְׁנָא'), 'les expressions qui commencent par מאי suivent');
});

test('recherche en araméen : une expression se trouve par un de ses mots', () => {
    assert.ok(he(G.search('טעמא')).includes('מַאי טַעְמָא'));
    assert.ok(he(G.search('רבנן')).includes('תָּנוּ רַבָּנַן'));
    assert.equal(firstHe('רבנן'), 'רַבָּנַן', 'le mot lui-même passe avant les expressions qui le contiennent');
    assert.equal(firstHe('מאי טעמא'), 'מַאי טַעְמָא', 'une expression entière, espaces compris');
});

test('recherche en araméen : les préfixes, dont le ד, sont retirés quand le mot tel quel ne donne rien', () => {
    assert.equal(firstHe('דהכא'), 'הָכָא');
    assert.equal(firstHe('והתם'), 'הָתָם');
    assert.equal(firstHe('דליכא'), 'לֵיכָּא');
    assert.equal(firstHe('ואמר'), 'אָמַר', 'ו + une forme');
    // Un mot dont l'écriture commence comme un préfixe n'est pas coupé quand il existe tel quel.
    assert.equal(firstHe('מתניתין'), 'מַתְנִיתִין');
    assert.equal(firstHe('אדרבה'), 'אַדְּרַבָּה');
});

test('recherche en araméen : les formes écrites du texte mènent au mot', () => {
    const r = G.search('אמרינן');
    assert.equal(r.kind, 'aramaic');
    assert.equal(r.results[0].he, 'אָמַר');
    assert.ok(r.formHits.length >= 1, 'trouvé par sa forme');
    assert.equal(firstHe('אימא'), 'אָמַר');
    assert.equal(firstHe('לית'), 'לֵיכָּא');
});

test('recherche par racine : toute la famille, dans l\'ordre du dictionnaire', () => {
    const r = G.search('סבר');
    assert.equal(r.kind, 'root');
    assert.deepEqual(r.family.map(e => e.he), ['קָסָבַר', 'סְבָרָא', 'מִסְתַּבְּרָא', 'סָבַר']);
    // La famille de « enseigner » : tout ce qui s'enseigne (la braïta, la Michna, « nous avons appris »), dans l'ordre du dictionnaire.
    const tana = G.search('תנה').family.map(e => e.he);
    ['תָּנוּ רַבָּנַן', 'תַּנְיָא', 'מַתְנִיתִין', 'תָּנָא', 'תְּנַן', 'מַתְנִיתָא'].forEach(w => assert.ok(tana.includes(w), w + ' dans la famille de תנה'));
    assert.ok(!tana.includes('מִשְׁנָה'), 'la Michna vient de « répéter » (שנה), pas de « enseigner »');
    assert.deepEqual(G.family('סְבַר').map(e => e.he), ['קָסָבַר', 'סְבָרָא', 'מִסְתַּבְּרָא', 'סָבַר'], 'la racine peut être vocalisée');
});

test('recherche en français : sans accents ni majuscules, du plus exact au plus lointain', () => {
    assert.equal(firstHe('pourquoi'), 'אֲמַאי');
    assert.equal(firstHe('POURQUOI'), 'אֲמַאי');
    assert.equal(firstHe('evident'), 'פְּשִׁיטָא');
    assert.ok(he(G.search('raison')).includes('מַאי טַעְמָא'), 'dans une traduction');
    assert.equal(firstHe('rais'), 'סְבָרָא', 'un début de traduction');
    assert.equal(G.search('xyzzy').results.length, 0);
    assert.equal(G.search('   ').kind, 'all');
    assert.equal(G.search('').results.length, G.ENTRIES.length);
});

test('les filtres : palier et catégorie se combinent', () => {
    const all = G.ENTRIES;
    const tier1 = G.filter(all, { tier: 1 });
    assert.ok(tier1.length > 0 && tier1.length < all.length);
    assert.ok(tier1.every(e => e.tier === 1));
    const q1 = G.filter(all, { tier: 1, cat: 'question' });
    assert.ok(q1.length > 0 && q1.every(e => e.tier === 1 && e.cat === 'question'));
    assert.equal(G.filter(all, { tier: 'all', cat: 'all' }).length, all.length);
    assert.equal(G.filter(all).length, all.length);
    // Le palier « spécialisé » : les termes propres à un traité (ici, les dommages de Bava Kama) et la notion d'appui sur un verset.
    const specialized = G.filter(all, { tier: 3 });
    assert.ok(specialized.length >= 5 && specialized.every(e => e.tier === 3));
    assert.ok(specialized.some(e => e.he === 'נֶזֶק') && specialized.some(e => e.he === 'שׁוֹר'));
    assert.ok(G.filter(all, { tier: 3, cat: 'droit' }).length >= 5);
});

test('les catégories : chacune est utilisée, et le total y est', () => {
    const stats = G.categoryStats();
    assert.deepEqual(stats.map(s => s.cat), G.CATEGORIES);
    stats.forEach(s => assert.ok(s.count > 0, s.cat + ' est vide'));
    assert.equal(stats.reduce((n, s) => n + s.count, 0), G.ENTRIES.length);
});

test('la source, les données générées, l\'écran et le service worker sont d\'accord', () => {
    const rows = read('scripts/gemara/entries.tsv').split('\n').filter(l => l.trim() && !l.startsWith('#'));
    assert.equal(rows.length, G.ENTRIES.length, 'entries.tsv et js/gemaraData.js : régénérer avec scripts/gemara/build.py');
    const abbrRows = read('scripts/gemara/abbreviations.tsv').split('\n').filter(l => l.trim() && !l.startsWith('#'));
    assert.equal(abbrRows.length, G.ABBREVIATIONS.length, 'abbreviations.tsv et js/gemaraData.js : régénérer avec scripts/gemara/build.py');
    abbrRows.forEach((row, i) => assert.equal(row.split('\t')[0], G.ABBREVIATIONS[i].sigle, 'abréviation, ligne ' + (i + 1)));
    const sageRows = read('scripts/gemara/sages.tsv').split('\n').filter(l => l.trim() && !l.startsWith('#'));
    assert.equal(sageRows.length, G.SAGES.length, 'sages.tsv et js/gemaraData.js : régénérer avec scripts/gemara/build.py');
    sageRows.forEach((row, i) => assert.equal(row.split('\t')[0], G.SAGES[i].he, 'sage, ligne ' + (i + 1)));
    rows.forEach((row, i) => assert.equal(row.split('\t')[0], G.ENTRIES[i].he, 'ligne ' + (i + 1)));
    const sw = read('sw.js');
    ['js/gemaraData.js', 'js/gemaraCore.js', 'js/app/gemara.js'].forEach(f => assert.ok(sw.includes("'./" + f + "'"), f + ' absent de sw.js'));
    const html = read('index.html');
    const at = (s) => html.indexOf(s);
    assert.ok(at('js/lexiconCore.js') < at('js/gemaraCore.js') && at('js/gemaraData.js') < at('js/gemaraCore.js') && at('js/gemaraCore.js') < at('js/app/gemara.js'), 'ordre des scripts');
    assert.ok(html.includes('id="screen-tool-gemara"') && html.includes("openTool('gemara', 'screen-tools')"));
    const tools = read('js/app/tools.js');
    assert.ok(tools.includes("gemara: 'screen-tool-gemara'") && tools.includes('gemara: toolGemaraInit'));
});

test('les textes de l\'écran existent tous dans ui/fr.json', () => {
    const ui = JSON.parse(read('ui/fr.json')).tools;
    const used = new Set();
    for (const f of ['index.html', 'js/app/gemara.js']) {
        for (const m of read(f).matchAll(/(?:data-i18n(?:-attr)?="(?:[a-z-]+:)?tools\.|t\('tools\.)(gemara_[a-zéè_0-9]+)/g)) { if (!m[1].endsWith('_')) used.add(m[1]); }
    }
    G.CATEGORIES.forEach(c => used.add('gemara_cat_' + c));
    G.ABBR_CATEGORIES.forEach(c => used.add('gemara_abbr_cat_' + c));
    G.SAGE_GROUPS.forEach(g => used.add('gemara_grp_' + g));
    [1, 2, 3].forEach(n => used.add('gemara_sage_fame_' + n));
    G.ENTRIES.forEach(e => used.add('gemara_origin_' + e.origin));
    [1, 2, 3].forEach(n => { used.add('gemara_tier_' + n); used.add('gemara_badge_' + n); });
    assert.ok(used.size > 20);
    used.forEach(k => assert.ok(typeof ui[k] === 'string' && ui[k].length > 0, 'tools.' + k + ' manque dans ui/fr.json'));
});

// --- Les abréviations ---------------------------------------------------------------------------------------------------------------

const sigles = (r) => r.results.map(a => a.sigle);
const firstSigle = (q) => { const r = G.searchAbbreviations(q).results[0]; return r && r.sigle; };

test('abréviations : chaque sigle est complet, unique, et son mot lié existe', () => {
    assert.ok(G.ABBREVIATIONS.length >= 30, 'effectif : ' + G.ABBREVIATIONS.length);
    const keys = new Set();
    G.ABBREVIATIONS.forEach(a => {
        assert.match(a.sigle, /[״׳"']/, a.sigle + ' : le sigle porte un guillemet ou une apostrophe');
        assert.ok(a.key.length >= 2 && !keys.has(a.key), a.sigle + ' : sigle trop court ou en double');
        keys.add(a.key);
        assert.ok(a.full !== a.wordKeys.join('') && /[א-ת]/.test(a.full), a.sigle + ' : développé vocalisé');
        assert.match(a.tr, /^[a-zéïḥʿ' -]+$/, a.sigle + ' : transcription « ' + a.tr + ' »');
        assert.ok(a.fr.length >= 1 && a.fr.every(f => f.length > 0), a.sigle);
        assert.ok(G.ABBR_CATEGORIES.includes(a.cat), a.sigle + ' : catégorie ' + a.cat);
        if (a.wordKey) assert.ok(G.wordOf(a), a.sigle + ' : le mot lié « ' + a.wordKey + ' » n’existe pas dans les mots');
    });
    G.ABBR_CATEGORIES.forEach(c => assert.ok(G.ABBREVIATIONS.some(a => a.cat === c), c + ' est vide'));
});

test('abréviations : le sigle initial est bien celui du développé (les lettres, dans l\'ordre)', () => {
    // Un sigle est fait de la première lettre de chaque mot du développé (hors préfixe collé) ; le seul écart connu est listé.
    const known = new Set(['וכו׳']);        // « וכולי » : le sigle garde trois lettres du mot
    G.ABBREVIATIONS.forEach(a => {
        if (known.has(a.sigle) || a.cat === 'sages') return;     // les sigles de sages : voir plus bas (initiales du nom hébreu de chaque sage)
        const initials = a.wordKeys.map(w => w.charAt(0)).join('');
        assert.equal(a.key, initials, a.sigle + ' ≠ initiales de « ' + a.full + ' »');
    });
});

test('recherche d\'une abréviation : avec ou sans guillemet, quelle que soit sa forme', () => {
    ['מ״ט', 'מ"ט', 'מט', 'מ״ט '].forEach(q => assert.equal(firstSigle(q), 'מ״ט', q));
    assert.equal(firstSigle('ת״ר'), 'ת״ר');
    assert.equal(firstSigle('כ״ע'), 'כ״ע');
    assert.equal(firstSigle('אעפ'), 'אע״פ');
    assert.equal(firstSigle('וכו'), 'וכו׳');
});

test('recherche d\'une abréviation : par le développé ou un de ses mots, préfixe collé compris', () => {
    assert.equal(firstSigle('קל וחומר'), 'ק״ו', 'développé entier, espaces compris');
    assert.equal(firstSigle('קַל וָחוֹמֶר'), 'ק״ו', 'avec voyelles');
    assert.ok(sigles(G.searchAbbreviations('חומר')).includes('ק״ו'), 'par « חומר », le ו collé étant retiré');
    assert.ok(sigles(G.searchAbbreviations('טעמא')).includes('מ״ט'));
    assert.ok(sigles(G.searchAbbreviations('אמר')).includes('מ״ד'), 'par « אמר », le ד collé étant retiré');
});

test('recherche d\'une abréviation : en français, sans accents, expression comprise', () => {
    assert.equal(firstSigle('pourquoi'), 'מ״ט');
    assert.ok(sigles(G.searchAbbreviations('a fortiori')).includes('ק״ו'), 'une expression au milieu d\'une traduction');
    assert.ok(sigles(G.searchAbbreviations('ecole')).includes('ב״ה') && sigles(G.searchAbbreviations('ecole')).includes('ב״ש'));
    assert.equal(G.searchAbbreviations('xyzzy').results.length, 0);
    assert.equal(G.searchAbbreviations('').results.length, G.ABBREVIATIONS.length);
});

test('les abréviations : le filtre par catégorie, et le renvoi vers le mot du dictionnaire', () => {
    const all = G.ABBREVIATIONS;
    const droit = G.filterAbbreviations(all, { cat: 'droit' });
    assert.ok(droit.length > 0 && droit.length < all.length && droit.every(a => a.cat === 'droit'));
    assert.equal(G.filterAbbreviations(all, { cat: 'all' }).length, all.length);
    assert.equal(G.wordOf(all.find(a => a.sigle === 'ת״ר')).he, 'תָּנוּ רַבָּנַן');
    assert.equal(G.wordOf(all.find(a => a.sigle === 'מ״ט')).he, 'מַאי טַעְמָא');
    assert.equal(G.wordOf(all.find(a => a.sigle === 'ק״ו')), null, 'pas de mot lié : null');
});

test('la recherche de mots : une expression au milieu d\'une traduction se trouve aussi', () => {
    assert.ok(he(G.search('que cela reste')).includes('תֵּיקוּ'));
    assert.ok(he(G.search('a ete enseigne')).includes('תַּנְיָא'));
});

// --- Les sages ----------------------------------------------------------------------------------------------------------------------

const names = (r) => r.results.map(a => a.name);
const firstSage = (q) => { const r = G.searchSages(q).results[0]; return r && r.name; };
const sage = (name) => G.sageByName(name);

test('sages : chaque fiche est complète, les noms sont uniques', () => {
    assert.ok(G.SAGES.length >= 30, 'effectif : ' + G.SAGES.length);
    const seen = new Set();
    G.SAGES.forEach(a => {
        assert.ok(a.he !== a.key && /[א-ת]/.test(a.he), a.name + ' : nom hébreu vocalisé');
        assert.ok(!seen.has(a.name), 'doublon : ' + a.name);
        seen.add(a.name);
        assert.match(a.tr, /^[a-zéïḥʿ' -]+$/, a.name + ' : transcription « ' + a.tr + ' »');
        assert.ok(G.SAGE_GROUPS.includes(a.grp), a.name + ' : groupe ' + a.grp);
        assert.ok(a.period.length > 0 && a.bio.length >= 60, a.name + ' : période et biographie');
        assert.ok([1, 2, 3].includes(a.fame), a.name + ' : renommée');
        assert.ok(!/[\u0400-\u04FF]/.test(a.name + a.bio + a.period), a.name + ' : lettre cyrillique égarée');
    });
    G.SAGE_GROUPS.forEach(g => assert.ok(G.SAGES.some(a => a.grp === g), g + ' est vide'));
});

test('sages : rangés du plus ancien au plus récent (les groupes se suivent)', () => {
    const order = G.SAGES.map(a => G.SAGE_GROUPS.indexOf(a.grp));
    assert.deepEqual(order.slice().sort((x, y) => x - y), order, 'tannaïm, puis amoraïm d\'Israël, puis de Babylonie');
});

test('sages : maîtres et disciples — un lien pointe vers une fiche, jamais vers soi-même, et les liens se répondent', () => {
    G.SAGES.forEach(a => {
        a.masters.concat(a.disciples).forEach(n => assert.notEqual(n, a.name, a.name + ' : son propre maître ou disciple'));
    });
    // Si A cite B comme disciple, alors B ne doit pas citer A comme disciple (ni l'inverse pour les maîtres).
    G.SAGES.forEach(a => a.disciples.forEach(n => { const b = sage(n); if (b) assert.ok(!b.disciples.includes(a.name), a.name + ' et ' + n + ' : disciples réciproques'); }));
    G.SAGES.forEach(a => a.masters.forEach(n => { const b = sage(n); if (b) assert.ok(!b.masters.includes(a.name), a.name + ' et ' + n + ' : maîtres réciproques'); }));
    // Quand les deux fiches existent, une relation « disciple » de A vers B doit aussi apparaître comme « maître » de B vers A (et inversement).
    G.SAGES.forEach(a => a.disciples.forEach(n => { const b = sage(n); if (b) assert.ok(b.masters.includes(a.name), n + ' devrait citer ' + a.name + ' comme maître'); }));
    G.SAGES.forEach(a => a.masters.forEach(n => { const b = sage(n); if (b) assert.ok(b.disciples.includes(a.name), n + ' devrait citer ' + a.name + ' comme disciple'); }));
    assert.equal(sage('Rabbi Akiva').name, 'Rabbi Akiva');
    assert.equal(sage('rabbi akiva').name, 'Rabbi Akiva', 'sans tenir compte de la casse');
    assert.equal(sage('Nahoum Ich Gamzou').name, 'Nahoum Ich Gamzou', 'le maître de Rabbi Akiva a sa fiche');
    assert.equal(sage('Quelqu\'un qui n\'est pas dans le dictionnaire'), null, 'sans fiche : du texte simple');
});

test('sages : quelques faits sûrs, pour garder les données honnêtes', () => {
    assert.equal(sage('Rabbi Yehouda HaNasi').grp, 'tannaim');
    assert.equal(sage('Rav').grp, 'amoraim_babylonie');
    assert.equal(sage('Rabbi Yohanan').grp, 'amoraim_israel');
    assert.ok(sage('Rabbi Yehouda HaNasi').bio.includes('Michna'), 'Rabbi a ordonné la Michna');
    assert.ok(sage('Rav Achi').bio.includes('Ravina') && sage('Ravina').bio.includes('Rav Achi'), 'Rav Achi et Ravina vont ensemble');
    assert.ok(sage('Abayé').bio.includes('Rava') && sage('Rava').bio.includes('Abayé'));
    assert.ok(sage('Rech Lakich').masters.includes('Rabbi Yohanan'), 'Rech Lakich est l\'élève de Rabbi Yohanan');
    assert.equal(sage('Hillel').fame, 3);
});

test('recherche d\'un sage en français : nom, autre graphie, sans accents, sans majuscule', () => {
    assert.equal(firstSage('akiva'), 'Rabbi Akiva');
    assert.equal(firstSage('Akiba'), 'Rabbi Akiva', 'autre graphie');
    assert.equal(firstSage('RACHBI'), 'Rabbi Chimon bar Yohaï');
    assert.equal(firstSage('resh lakish'), 'Rech Lakich');
    assert.equal(firstSage('meir'), 'Rabbi Meïr', 'sans le tréma');
    assert.equal(firstSage('Abaye'), 'Abayé');
    assert.equal(firstSage('rav ashi'), 'Rav Achi');
    assert.equal(firstSage('Rabbi Akiva'), 'Rabbi Akiva');
    assert.equal(G.searchSages('xyzzy').results.length, 0);
    assert.equal(G.searchSages('').results.length, G.SAGES.length);
});

test('recherche d\'un sage : à score égal, le nom le plus court passe avant', () => {
    assert.equal(firstSage('yohanan'), 'Rabbi Yohanan', 'avant Rabban Yohanan ben Zakkaï');
    assert.ok(names(G.searchSages('yohanan')).includes('Rabban Yohanan ben Zakkaï'));
});

test('recherche d\'un sage : un mot de la biographie arrive après les noms', () => {
    const r = G.searchSages('michna');
    assert.ok(names(r).includes('Rabbi Yehouda HaNasi') && names(r).includes('Rabbi Meïr'));
    assert.equal(G.searchSages('mi').results.length >= 0, true);
    assert.deepEqual(names(G.searchSages('hillel')).slice(0, 1), ['Hillel'], 'le nom d\'abord, les fiches qui le citent ensuite');
    assert.ok(names(G.searchSages('hillel')).length > 1, 'Chammaï cite Hillel');
});

test('recherche d\'un sage en hébreu : avec ou sans le titre, avec ou sans voyelles', () => {
    assert.equal(firstSage('עקיבא'), 'Rabbi Akiva');
    assert.equal(firstSage('רבי עקיבא'), 'Rabbi Akiva');
    assert.equal(firstSage('רַבִּי עֲקִיבָא'), 'Rabbi Akiva');
    assert.equal(firstSage('ר׳ עקיבא'), 'Rabbi Akiva', 'ר׳ comme titre abrégé');
    assert.equal(firstSage('אביי'), 'Abayé');
    assert.equal(firstSage('שמואל'), 'Chmouel');
    assert.equal(firstSage('רב'), 'Rav', 'Rav lui-même avant les noms qui commencent par רב');
    assert.equal(firstSage('הלל'), 'Hillel');
});

test('les sages : le filtre par époque et lieu', () => {
    const all = G.SAGES;
    const tannaim = G.filterSages(all, { grp: 'tannaim' });
    assert.ok(tannaim.length > 0 && tannaim.length < all.length && tannaim.every(a => a.grp === 'tannaim'));
    assert.equal(G.filterSages(all, { grp: 'all' }).length, all.length);
    assert.equal(G.filterSages(all).length, all.length);
    const sum = G.SAGE_GROUPS.reduce((n, g) => n + G.filterSages(all, { grp: g }).length, 0);
    assert.equal(sum, all.length);
});

// --- Les sigles de sages et les nouveaux groupes -------------------------------------------------------------------------------------

test('les sigles de sages : chaque sage cité existe, et le sigle est fait des initiales de son nom hébreu', () => {
    const sageSigles = G.ABBREVIATIONS.filter(a => a.cat === 'sages');
    assert.ok(sageSigles.length >= 8, 'effectif : ' + sageSigles.length);
    sageSigles.forEach(a => {
        assert.ok(a.sages.length >= 1, a.sigle);
        const designated = G.sagesOf(a);
        assert.equal(designated.length, a.sages.length, a.sigle + ' : un sage cité n\'a pas de fiche');
        designated.forEach(s => {
            const initials = s.he.split(/[\s־]+/).map(w => L.normalizeHebrew(w).charAt(0)).join('');
            assert.ok(initials.startsWith(a.key), a.sigle + ' n\'est pas fait des initiales de ' + s.name + ' (' + initials + ')');
            assert.ok(s.sigles.includes(a), s.name + ' devrait connaître le sigle ' + a.sigle);
        });
        // Développé, transcription et traductions viennent des fiches : elles ne peuvent pas se contredire.
        assert.equal(a.full, designated.map(s => s.he).join(' / '));
        assert.deepEqual(a.fr, designated.map(s => s.name));
        assert.equal(a.ambiguous, a.sages.length > 1);
    });
    G.SAGES.forEach(s => s.sigles.forEach(a => assert.ok(a.sages.includes(s.name), s.name + ' / ' + a.sigle)));
});

test('les sigles ambigus sont là, avec tous leurs candidats : ר״י, ר״א, ר״ג, ר״ח', () => {
    const by = (sigle) => G.ABBREVIATIONS.find(a => a.sigle === sigle);
    ['ר״י', 'ר״א', 'ר״ג', 'ר״ח'].forEach(sg => assert.ok(by(sg) && by(sg).ambiguous, sg + ' est ambigu'));
    ['ר״ע', 'ר״מ', 'ר״ל', 'רשב״י', 'רשב״ג', 'ריב״ז', 'ר״ש'].forEach(sg => assert.ok(by(sg) && !by(sg).ambiguous, sg + ' désigne un seul maître'));
    assert.ok(by('ר״י').sages.includes('Rabbi Yohanan') && by('ר״י').sages.length >= 4);
    assert.deepEqual(by('ר״ג').sages, ['Rabban Gamliel de Yavné', 'Rabban Gamliel l’Ancien']);
    assert.ok(by('ר״ח').note.includes('ראש חודש'), 'ר״ח peut aussi être « début du mois »');
    assert.equal(by('ר״ע').sages[0], 'Rabbi Akiva');
});

test('recherche : un sigle trouve ses maîtres (et eux seuls), un maître trouve son sigle', () => {
    assert.deepEqual(names(G.searchSages('ר״ע')), ['Rabbi Akiva']);
    assert.deepEqual(names(G.searchSages('רע')), ['Rabbi Akiva'], 'sans guillemet');
    const yod = names(G.searchSages('ר״י'));
    assert.ok(yod.length >= 4 && yod.includes('Rabbi Yohanan') && yod.includes('Rabbi Yehouda bar Ilaï'));
    assert.ok(!yod.includes('Rech Lakich'), 'pas les noms qui commencent par les mêmes lettres');
    assert.deepEqual(names(G.searchSages('ר״ח')).sort(), ['Rabbi Hanina bar Hama', 'Rabbi Hiyya', 'Rav Hisda'].sort());
    assert.equal(firstSigle('akiva'), 'ר״ע', 'par le nom du maître, dans les abréviations');
    assert.ok(sigles(G.searchAbbreviations('Yohanan')).includes('ר״י') && sigles(G.searchAbbreviations('Yohanan')).includes('ריב״ז'));
    assert.deepEqual(G.sageByName('Rabbi Akiva').sigles.map(a => a.sigle), ['ר״ע']);
    assert.deepEqual(G.sageByName('Rabbi Chimon bar Yohaï').sigles.map(a => a.sigle).sort(), ['רשב״י', 'ר״ש'].sort());
});

test('le groupe des Zougot : les maîtres d\'avant les Tannaïm, rangés avant eux', () => {
    const zougot = G.SAGES.filter(a => a.grp === 'zougot');
    assert.ok(zougot.length >= 8, 'effectif : ' + zougot.length);
    assert.equal(G.SAGES[0].grp, 'zougot');
    assert.deepEqual(['Chémaya', 'Avtalyon'].map(n => sage(n).grp), ['zougot', 'zougot']);
    assert.deepEqual(sage('Hillel').masters, ['Chémaya', 'Avtalyon'], 'les maîtres de Hillel ont maintenant leur fiche');
    assert.equal(sage('Hillel').grp, 'tannaim');
    assert.ok(sage('Chimon HaTsadik').disciples.includes('Antigonos de Sokho'));
    zougot.forEach(a => assert.ok(a.period.includes('av. J.-C.'), a.name + ' : une époque avant notre ère'));
});

test('les femmes citées : elles ont leur fiche, avec la source du récit', () => {
    ['Bruria', 'Imma Chalom', 'Rachel (épouse de Rabbi Akiva)', 'Yalta'].forEach(n => {
        const a = sage(n);
        assert.ok(a, n);
        assert.match(a.bio, /\([A-Z][^)]*\d+[ab]/, n + ' : la source du récit (traité et page)');
    });
    assert.equal(sage('Yalta').grp, 'amoraim_babylonie');
    assert.ok(G.searchSages('rachel').results.some(a => a.name.startsWith('Rachel')));
});

test('recherche d\'une abréviation : un sigle exact ne ramène pas ceux qui commencent par les mêmes lettres', () => {
    assert.deepEqual(sigles(G.searchAbbreviations('ר״י')), ['ר״י']);
    assert.deepEqual(sigles(G.searchAbbreviations('ר״ש')), ['ר״ש']);
    assert.deepEqual(sigles(G.searchAbbreviations('רשב')).sort(), ['רשב״י', 'רשב״ג'].sort(), 'une saisie partielle propose encore les sigles qui commencent ainsi');
});

test('un sigle tapé exactement est reconnu, même quand des mots commencent par les mêmes lettres', () => {
    assert.equal(G.sigleOf('ק״ו').sigle, 'ק״ו');
    assert.equal(G.sigleOf('קו').sigle, 'ק״ו', 'sans guillemet');
    assert.equal(G.sigleOf('מ"ט').sigle, 'מ״ט');
    assert.equal(G.sigleOf('אמר'), null, 'un mot n\'est pas un sigle');
    assert.equal(G.sigleOf('ק'), null, 'une seule lettre : trop court');
    assert.equal(G.sigleOf('pourquoi'), null);
    // Dans les mots, « קו » ramène des mots qui commencent ainsi (c'est ce qui masquait la piste vers les abréviations).
    assert.ok(G.search('קו').results.length > 0, 'des mots commencent par קו');
    assert.ok(!G.search('קו').results.some(e => e.key === 'קו'), 'mais aucun ne s\'écrit קו');
});

test('les catégories se rangent en trois groupes : par fonction, par traité et par thème, sans rien perdre ni compter deux fois', () => {
    assert.ok(G.TREATISE_CATEGORIES.length >= 6);
    G.TREATISE_CATEGORIES.forEach(c => assert.ok(G.CATEGORIES.includes(c), c + ' est une catégorie'));
    G.TREATISE_CATEGORIES.forEach(c => assert.ok(!G.FUNCTION_CATEGORIES.includes(c), c + ' n\'est pas aussi « par fonction »'));
    G.THEME_CATEGORIES.forEach(c => assert.ok(G.CATEGORIES.includes(c) && !G.FUNCTION_CATEGORIES.includes(c) && !G.TREATISE_CATEGORIES.includes(c), c + ' : un thème, ni fonction ni traité'));
    assert.deepEqual(G.THEME_CATEGORIES, ['zeraim', 'kodachim', 'taharot'], 'les thèmes : l\'agriculture et la Terre d\'Israël, les sacrifices et le Temple, la pureté');
    assert.deepEqual(G.FUNCTION_CATEGORIES.concat(G.TREATISE_CATEGORIES, G.THEME_CATEGORIES).sort(), G.CATEGORIES.slice().sort(), 'à eux trois, toutes les catégories');
    // Les catégories qui servent partout restent « par fonction » ; chaque traité a la sienne.
    ['question', 'reponse', 'connecteur', 'source', 'raisonnement', 'droit', 'verbe', 'monde', 'quotidien'].forEach(c => assert.ok(G.FUNCTION_CATEGORIES.includes(c), c));
    ['priere', 'chabbat', 'pessah', 'metsia', 'sanhedrin', 'batra', 'guittin'].forEach(c => assert.ok(G.TREATISE_CATEGORIES.includes(c), c));
    // Un mot de traité est de palier 3, ou de palier 1 ou 2 quand il sert partout : chaque catégorie de traité a des mots spécialisés.
    G.TREATISE_CATEGORIES.concat(G.THEME_CATEGORIES).forEach(c => assert.ok(G.filter(G.ENTRIES, { tier: 3, cat: c }).length > 0, c + ' n\'a aucun mot spécialisé'));
});

test('repli par la racine : une forme conjuguée absente de l\'index renvoie à la racine, annoncée comme une hypothèse', () => {
    // Futur, pluriel, 1ʳᵉ personne, passif, pronom complément, préfixe de mot : la racine est retrouvée sans que la forme soit écrite à la main.
    const cases = { 'אזלתיה': 'אזל', 'ניזילו': 'אזל', 'איתעביד': 'עבד', 'עבידנא': 'עבד', 'כתבינהו': 'כתב', 'אמרוה': 'אמר', 'אשתכח': 'שכח', 'משתכח': 'שכח',
        'חזיתיה': 'חזי', 'ניתיה': 'אתי', 'ליכלינהו': 'אכל', 'ניכולו': 'אכל', 'וקטלו': 'קטל', 'שמעתיה': 'שמע', 'אפקיה': 'נפק', 'נסבו': 'נסב', 'קאמרי': 'אמר' };
    Object.keys(cases).forEach(form => {
        const r = G.search(form);
        assert.equal(r.kind, 'guess', form + ' : une hypothèse');
        assert.equal(r.roots[0], cases[form], form + ' → ' + cases[form]);
        assert.ok(r.results.length > 0 && r.results.every(e => e.rootKey && r.roots.includes(e.rootKey)), form + ' : seulement des mots de ces racines');
    });
    // Le mot de la racine passe en premier : « אמרוה » commence par אָמַר.
    assert.equal(G.search('אמרוה').results[0].he, 'אָמַר');
    assert.equal(G.search('ניזילו').results[0].he, 'אֲזַל');
});

test('repli par la racine : jamais à la place d\'un mot ou d\'une forme trouvés, jamais pour du bruit', () => {
    // Un mot, une forme écrite, une racine tapée, un préfixe : la recherche ordinaire répond, sans hypothèse.
    ['דינא', 'אמרי', 'יהב', 'מצי', 'עלמא', 'בית', 'דכתיב'].forEach(w => assert.notEqual(G.search(w).kind, 'guess', w));
    // Du texte sans lien avec une racine du dictionnaire, ou trop court, ne donne rien.
    assert.deepEqual(G.guessRoots('אב'), []);
    assert.deepEqual(G.guessRoots(''), []);
    assert.equal(G.search('ששששש').results.length, 0);
    // Les hypothèses les plus lointaines sont écartées : au plus trois racines, la plus simple d'abord.
    const r = G.search('כתבינהו');
    assert.ok(r.roots.length <= 3);
    assert.equal(G.guessRoots('כתבינהו')[0].root, 'כתב');
    // Chaque racine proposée existe dans le dictionnaire.
    Object.keys({ 'אזלתיה': 1, 'שקלתיה': 1, 'נפקתיה': 1 }).forEach(f => G.guessRoots(f).forEach(g => assert.ok(G.family(g.root).length > 0, g.root)));
});

test('grilles de conjugaison : chaque verbe a ses cases, et chaque écriture de la grille mène à son verbe', () => {
    const withGrid = G.ENTRIES.filter(e => e.conj);
    assert.ok(withGrid.length >= 14, 'au moins quatorze verbes ont une grille');
    const cells = G.CONJUGATION_ROWS.reduce((all, g) => all.concat(g.rows), []);
    assert.equal(cells.length, 12);
    withGrid.forEach(e => {
        assert.deepEqual(Object.keys(e.conj), cells, e.he + ' : douze cases, dans l\'ordre');
        const filled = cells.filter(c => e.conj[c]);
        assert.ok(filled.length >= 5, e.he + ' : au moins cinq formes');
        filled.forEach(c => {
            assert.match(e.conj[c], /^[א-ת]+$/, e.he + ' / ' + c + ' : consonnes seules');
            // La recherche d'une écriture de la grille donne le verbe (parmi les résultats : certaines écritures sont aussi d'autres mots).
            assert.ok(G.search(e.conj[c]).results.some(r => r.id === e.id), e.he + ' / ' + c + ' → ' + e.conj[c]);
        });
    });
    // Un exemple vérifié à la main : אזל.
    const azal = G.ENTRIES.find(e => e.he === 'אֲזַל');
    assert.equal(azal.conj.fut, 'ניזיל');
    assert.equal(azal.conj.imp, 'זיל');
    assert.equal(azal.conj.inf, 'למיזל');
    assert.equal(G.search('ניזיל').results[0].he, 'אֲזַל');
    // Un verbe sans grille n'en a pas.
    assert.equal(G.ENTRIES.find(e => e.he === 'נְסַב').conj, undefined);
});
