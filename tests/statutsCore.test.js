// Les statuts personnels (js/statutsData.js, js/statutsCore.js) : le calculateur « père + mère → union et enfant », vérifié cas par cas contre le Rambam
// (Hilkhot Issouré Biah, ch. 1, 12, 15, 17, 18, 19) et la Michna Kidouchin 3:12, puis par des invariants sur toutes les combinaisons.
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/statutsData.js');
const S = require('../js/statutsCore.js');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const fr = JSON.parse(read('ui/fr.json')).tools;

// Un cas : [père, mère, union permise ?, niveau, statut de l'enfant, règle, source du cas]
const GOLD = [
    // Les trois tribus entre elles : l'enfant suit le père (19:15)
    ['cohen', 'cohen', true, 'permise', 'cohen', 'pere', '19:15'],
    ['cohen', 'levi', true, 'permise', 'cohen', 'pere', '19:15'],
    ['cohen', 'israel', true, 'permise', 'cohen', 'pere', '19:15'],
    ['levi', 'cohen', true, 'permise', 'levi', 'pere', '19:15'],
    ['levi', 'israel', true, 'permise', 'levi', 'pere', '19:15'],
    ['israel', 'cohen', true, 'permise', 'israel', 'pere', '19:15'],
    ['israel', 'levi', true, 'permise', 'israel', 'pere', '19:15'],

    // Le cohen : divorcée, zona, 'halala, convertie interdites (17:1, 18:3, 19:11) ; 'halouça par décret (17:7) ; veuve permise (17:1)
    ['cohen', 'gerushah', false, 'lav', 'halal', 'pagoum', '17:1, 19:3'],
    ['cohen', 'zonah', false, 'lav', 'halal', 'pagoum', '17:1, 19:3'],
    ['cohen', 'halal', false, 'lav', 'halal', 'pagoum', '17:1, 19:3'],
    ['cohen', 'ger', false, 'lav', 'halal', 'pagoum', '18:3, 19:6'],
    ['cohen', 'halutzah', false, 'rabbinique', 'halal', 'pagoum', '17:7, 19:8'],
    ['cohen', 'almanah', true, 'permise', 'cohen', 'pere', '17:1'],
    ['cohen', 'mamzer', false, 'lav', 'mamzer', 'pagoum', '15:2'],

    // Lévi, Israël et le guer avec les mêmes femmes : permis, l'enfant suit le père (19:15, 19:16)
    ['levi', 'gerushah', true, 'permise', 'levi', 'pere', '19:15'],
    ['israel', 'gerushah', true, 'permise', 'israel', 'pere', '19:15'],
    ['israel', 'halutzah', true, 'permise', 'israel', 'pere', '17:7'],
    ['israel', 'zonah', true, 'permise', 'israel', 'pere', '18:1'],
    ['israel', 'almanah', true, 'permise', 'israel', 'pere', '19:15'],
    ['israel', 'ger', true, 'permise', 'israel', 'pere', '19:16'],
    ['levi', 'ger', true, 'permise', 'levi', 'pere', '19:16'],
    ['israel', 'halal', true, 'permise', 'israel', 'pere', '19:14'],

    // Le 'halal : le statut passe de père en fils pour toujours (19:14) ; il épouse une divorcée (19:10), pas une mamzeret
    ['halal', 'israel', true, 'permise', 'halal', 'pere', '19:14'],
    ['halal', 'gerushah', true, 'permise', 'halal', 'pere', '19:10'],
    ['halal', 'cohen', true, 'permise', 'halal', 'pere', '19:11'],
    ['halal', 'ger', true, 'permise', 'halal', 'pere', '19:16'],
    ['halal', 'mamzer', false, 'lav', 'mamzer', 'pagoum', '15:2'],

    // Le guer (19:16, 15:7, 15:9, 19:11)
    ['ger', 'israel', true, 'permise', 'israel', 'pere', '15:9, 19:16'],
    ['ger', 'cohen', true, 'permise', 'israel', 'pere', '19:11, 19:16'],
    ['ger', 'levi', true, 'permise', 'israel', 'pere', '19:16'],
    ['ger', 'halal', true, 'permise', 'israel', 'pere', '19:16'],
    ['ger', 'gerushah', true, 'permise', 'israel', 'pere', '19:16'],
    ['ger', 'ger', true, 'permise', 'israel', 'pere', '19:12'],
    ['ger', 'mamzer', true, 'permise', 'mamzer', 'pagoum', '15:7, 19:11'],

    // Le mamzer et la mamzeret (15:2, 15:7, 15:33)
    ['israel', 'mamzer', false, 'lav', 'mamzer', 'pagoum', '15:2'],
    ['levi', 'mamzer', false, 'lav', 'mamzer', 'pagoum', '15:2'],
    ['mamzer', 'israel', false, 'lav', 'mamzer', 'pagoum', '15:2'],
    ['mamzer', 'cohen', false, 'lav', 'mamzer', 'pagoum', '15:2'],
    ['mamzer', 'gerushah', false, 'lav', 'mamzer', 'pagoum', '15:2'],
    ['mamzer', 'halal', false, 'lav', 'mamzer', 'pagoum', '15:2'],
    ['mamzer', 'mamzer', true, 'permise', 'mamzer', 'pagoum', '15:33'],
    ['mamzer', 'ger', true, 'permise', 'mamzer', 'pagoum', '15:7'],

    // La femme mariée : 'erva, pas de kidouchin, l'enfant est mamzer (15:1)
    ['cohen', 'eshet_ish', false, 'erva', 'mamzer', 'erva', '15:1'],
    ['levi', 'eshet_ish', false, 'erva', 'mamzer', 'erva', '15:1'],
    ['israel', 'eshet_ish', false, 'erva', 'mamzer', 'erva', '15:1'],
    ['halal', 'eshet_ish', false, 'erva', 'mamzer', 'erva', '15:1'],
    ['ger', 'eshet_ish', false, 'erva', 'mamzer', 'erva', '15:1'],
    ['mamzer', 'eshet_ish', false, 'erva', 'mamzer', 'erva', '15:1'],

    // Un non-Juif et une Juive : l'enfant suit sa mère, donc kasher ; mamzer si elle est mamzeret (15:3)
    ['nochri', 'israel', false, 'lav', 'israel', 'mere', '15:3'],
    ['nochri', 'cohen', false, 'lav', 'israel', 'mere', '15:3'],
    ['nochri', 'gerushah', false, 'lav', 'israel', 'mere', '15:3'],
    ['nochri', 'halal', false, 'lav', 'israel', 'mere', '15:3'],
    ['nochri', 'mamzer', false, 'lav', 'mamzer', 'mere', '15:3'],
    ['nochri', 'eshet_ish', false, 'erva', 'israel', 'mere', '15:3, 15:19'],

    // Un Juif et une non-Juive : l'enfant est non-Juif (15:4)
    ['israel', 'nochri', false, 'lav', 'nochri', 'mere', '12:1, 15:4'],
    ['cohen', 'nochri', false, 'lav', 'nochri', 'mere', '12:3, 17:6'],
    ['levi', 'nochri', false, 'lav', 'nochri', 'mere', '12:1'],
    ['mamzer', 'nochri', false, 'lav', 'nochri', 'mere', '15:3'],
    ['ger', 'nochri', false, 'lav', 'nochri', 'mere', '12:1'],

    // La shifha : permise au seul mamzer (15:4), interdite par les sages à l'homme libre (12:11) ; l'enfant est esclave (15:3)
    ['mamzer', 'eved', true, 'permise', 'eved', 'mere', '15:4'],
    ['israel', 'eved', false, 'rabbinique', 'eved', 'mere', '12:11'],
    ['levi', 'eved', false, 'rabbinique', 'eved', 'mere', '12:11'],
    ['ger', 'eved', false, 'rabbinique', 'eved', 'mere', '12:11'],
    ['cohen', 'eved', false, 'lav', 'eved', 'mere', '18:1, 17:6']
];

test('les cas de référence : union, niveau d\'interdit, enfant et règle', () => {
    GOLD.forEach(([f, m, allowed, level, child, rule, src]) => {
        const r = S.evaluate(f, m);
        const where = f + ' + ' + m + ' (' + src + ')';
        assert.ok(r, where + ' : un résultat');
        assert.equal(r.union.allowed, allowed, where + ' : permise ?');
        assert.equal(r.union.level, level, where + ' : niveau');
        assert.equal(r.child.status, child, where + ' : enfant');
        assert.equal(r.rule, rule, where + ' : règle');
    });
});

test('les kidouchin prennent entre deux Juifs sans \'erva ; jamais avec une non-Juive, une shifha ou une femme mariée', () => {
    S.matrix().forEach(({ father, mother, result: r }) => {
        if (r.scope === 'hors-champ') return;
        const fJew = S.JEWISH_MEN.indexOf(father) >= 0;
        const mJew = S.JEWISH_WOMEN.indexOf(mother) >= 0;
        const valid = fJew && mJew && mother !== 'eshet_ish';
        assert.equal(r.kiddushin, valid ? 'valides' : 'sans-effet', father + ' + ' + mother);
    });
});

test('cas hors du champ : deux personnes hors du peuple juif', () => {
    ['nochri'].forEach(f => ['nochri', 'eved'].forEach(m => {
        const r = S.evaluate(f, m);
        assert.equal(r.scope, 'hors-champ', f + ' + ' + m);
        assert.equal(r.union, null);
        assert.equal(r.child, null);
        assert.deepEqual(r.notes, ['hors-champ']);
    }));
});

test('une demande invalide donne null', () => {
    assert.equal(S.evaluate('gerushah', 'israel'), null, 'une divorcée n\'est pas un père');
    assert.equal(S.evaluate('eshet_ish', 'cohen'), null);
    assert.equal(S.evaluate('cohen', 'cohen_gadol'), null, 'le Cohen Gadol est au catalogue seulement');
    assert.equal(S.evaluate('cohen', 'inconnu'), null);
    assert.equal(S.evaluate(undefined, 'israel'), null);
    assert.equal(S.evaluate('eved', 'israel'), null, 'l\'esclave n\'est proposé que comme mère');
});

// --- Les notes précises --------------------------------------------------------------------------------------------------
test('les notes : zona, convertis, \'halala, bat cohen, veuve', () => {
    assert.ok(S.evaluate('nochri', 'israel').notes.includes('mere-zona'), 'la Juive devient zona (18:3)');
    assert.ok(!S.evaluate('nochri', 'zonah').notes.includes('mere-zona'), 'elle l\'est déjà');
    assert.ok(S.evaluate('nochri', 'eshet_ish').notes.includes('mere-zona'));
    assert.ok(S.evaluate('cohen', 'nochri').notes.includes('cohen-nochri'), '12:3, 17:6');
    assert.ok(!S.evaluate('israel', 'nochri').notes.includes('cohen-nochri'));
    assert.ok(S.evaluate('ger', 'ger').notes.includes('convertis-fille'), '19:12');
    assert.ok(!S.evaluate('ger', 'israel').notes.includes('convertis-fille'));
    assert.ok(S.evaluate('israel', 'halal').notes.includes('halal-fille-israel'), '19:14');
    assert.ok(S.evaluate('halal', 'cohen').notes.includes('bat-cohen-ger-halal'), '19:11');
    assert.ok(S.evaluate('ger', 'cohen').notes.includes('bat-cohen-ger-halal'), '19:11');
    assert.ok(S.evaluate('cohen', 'almanah').notes.includes('almanah-cohen'), '17:1');
    assert.ok(S.evaluate('israel', 'eved').notes.includes('enfant-affranchi'), '15:3');
    assert.ok(S.evaluate('israel', 'nochri').notes.includes('enfant-converti'), '15:3');
});

// --- Invariants sur toutes les combinaisons -------------------------------------------------------------------------------
test('la matrice : 7 pères × 13 mères = 91 combinaisons, toutes calculées', () => {
    assert.equal(S.FATHERS.length, 7);
    assert.equal(S.MOTHERS.length, 13);
    const m = S.matrix();
    assert.equal(m.length, 91);
    assert.equal(new Set(m.map(x => x.father + '|' + x.mother)).size, 91);
    m.forEach(x => assert.ok(x.result, x.father + ' + ' + x.mother));
});

test('invariants : le cohen, le lévi et l\'esclave ne naissent que de leur père ou de leur mère selon la règle', () => {
    S.matrix().forEach(({ father, mother, result: r }) => {
        if (r.scope === 'hors-champ') return;
        const where = father + ' + ' + mother;
        const child = r.child.status;
        // Un enfant cohen ou lévi a un père cohen ou lévi, et une union permise (le statut de tribu passe par le père, et seulement sans faute).
        if (child === 'cohen' || child === 'levi') {
            assert.equal(child, father, where);
            assert.equal(r.union.allowed, true, where);
            assert.equal(r.rule, 'pere', where);
        }
        // Un enfant 'halal : soit père 'halal (permis), soit cohen avec une femme qui lui est interdite.
        if (child === 'halal') assert.ok(father === 'halal' || father === 'cohen', where);
        if (child === 'halal' && father === 'cohen') assert.equal(r.union.allowed, false, where);
        // Un enfant mamzer a un parent mamzer, ou naît d'une 'erva (femme mariée), ou d'un cohen/Israël avec une mamzeret, ou d'un non-Juif avec une mamzeret.
        if (child === 'mamzer') assert.ok(father === 'mamzer' || mother === 'mamzer' || mother === 'eshet_ish', where);
        // La règle « suit la mère » ne s'applique que lorsque les kidouchin n'ont pas d'effet ; la 'erva a sa règle.
        if (r.rule === 'mere') assert.equal(r.kiddushin, 'sans-effet', where);
        if (r.rule === 'erva') assert.equal(r.kiddushin, 'sans-effet', where);
        if (r.kiddushin === 'valides') assert.ok(r.rule === 'pere' || r.rule === 'pagoum', where);
        // Union permise ⇔ niveau « permise » ; une union interdite a au moins une raison.
        assert.equal(r.union.allowed, r.union.level === 'permise', where);
        assert.ok(r.union.reasons.length >= 1, where);
        assert.ok(r.child.reasons.length >= 1, where);
    });
});

test('invariants : un non-Juif ou un esclave ne fait jamais une union permise, hors le mamzer avec la shifha', () => {
    S.matrix().forEach(({ father, mother, result: r }) => {
        if (r.scope === 'hors-champ') return;
        if (father === 'nochri' || mother === 'nochri') assert.equal(r.union.allowed, false, father + ' + ' + mother);
        if (mother === 'eved') assert.equal(r.union.allowed, father === 'mamzer', father + ' + ' + mother);
    });
});

test('invariants : le résultat est toujours le même pour une même demande (pas d\'état caché)', () => {
    const a = JSON.stringify(S.matrix());
    const b = JSON.stringify(S.matrix());
    assert.equal(a, b);
});

// --- explain, libellés ---------------------------------------------------------------------------------------------------
test('explain : chaque raison et chaque note existe dans les données, avec un texte', () => {
    S.matrix().forEach(({ father, mother, result: r }) => {
        const e = S.explain(r);
        e.union.concat(e.child, e.notes).forEach(x => {
            assert.match(x.fr, /\p{L}/u, father + ' + ' + mother + ' : ' + x.id);
            assert.equal(typeof x.ref, 'string');
        });
    });
    assert.deepEqual(S.explain(null), { union: [], child: [], notes: [] });
});

test('toutes les raisons et toutes les notes des données servent à quelque chose', () => {
    const usedReasons = new Set();
    const usedNotes = new Set();
    S.matrix().forEach(({ result: r }) => {
        if (r.union) r.union.reasons.forEach(id => usedReasons.add(id));
        if (r.child) r.child.reasons.forEach(id => usedReasons.add(id));
        r.notes.forEach(id => usedNotes.add(id));
    });
    Object.keys(D.REASONS).forEach(id => assert.ok(usedReasons.has(id), 'raison inutilisée : ' + id));
    Object.keys(D.NOTES).forEach(id => assert.ok(usedNotes.has(id), 'note inutilisée : ' + id));
});

test('libellés : masculin, féminin, et enfant au sexe inconnu', () => {
    assert.equal(S.label('cohen', false), 'Cohen');
    assert.equal(S.label('cohen', true), 'Bat cohen');
    assert.equal(S.label('gerushah', true), 'Divorcée', 'pas de forme masculine : la même');
    assert.equal(S.label('ger', true), 'Guiyoret');
    assert.equal(S.childLabel('halal'), '\'Halal / \'Halala');
    assert.equal(S.childLabel('eved'), 'Esclave cananéen / Shifha');
    assert.equal(S.label('inconnu'), '');
});

// --- Les données ---------------------------------------------------------------------------------------------------------
test('les données : chaque statut est complet, sourcé, dans une famille existante', () => {
    const groups = new Set(D.GROUPS.map(g => g.id));
    assert.equal(new Set(D.STATUSES.map(s => s.id)).size, D.STATUSES.length, 'identifiants uniques');
    assert.equal(D.STATUSES.length, 18);
    D.STATUSES.forEach(s => {
        assert.ok(groups.has(s.group), s.id + ' : famille');
        assert.match(s.fr, /\p{L}/u, s.id);
        assert.match(s.he, /[א-ת]/, s.id + ' : hébreu');
        assert.ok(s.summary.length > 60, s.id + ' : résumé');
        assert.match(s.ref, /Issouré Biah \d+:\d+/, s.id + ' : source');
        assert.equal(typeof s.father, 'boolean');
        assert.equal(typeof s.mother, 'boolean');
        // Un statut absent du calculateur dit pourquoi ; un statut présent n'a pas de raison d'absence.
        if (!s.father && !s.mother) assert.ok(s.skip && s.skip.length > 10, s.id + ' : raison d\'absence');
        else assert.equal(s.skip, undefined, s.id);
        if (s.heF) assert.match(s.heF, /[א-ת]/, s.id + ' : hébreu féminin');
    });
    D.GROUPS.forEach(g => assert.ok(D.STATUSES.some(s => s.group === g.id), g.id + ' : famille vide'));
});

test('les données : toute source citée est une halakha d\'Issouré Biah d\'un chapitre étudié, ou la Michna Kidouchin 3:12', () => {
    const chapters = [1, 12, 15, 17, 18, 19];
    const all = []
        .concat(D.STATUSES.map(s => s.ref))
        .concat(Object.keys(D.REASONS).map(k => D.REASONS[k].ref))
        .concat(Object.keys(D.NOTES).map(k => D.NOTES[k].ref));
    all.forEach(ref => {
        if (ref === '') return;
        // La Michna est citée à part ; ce qui reste doit être « Issouré Biah » suivi de halakhot « chapitre:halakha ».
        const rest = ref.replace('Michna Kidouchin 3:12', '').replace(/^[ ;]+/, '');
        if (rest === '') return;
        assert.match(rest, /^Issouré Biah \d+:\d+(, \d+:\d+)*$/, 'source mal formée : ' + ref);
        (rest.match(/\d+:\d+/g) || []).forEach(c => {
            assert.ok(chapters.indexOf(parseInt(c, 10)) >= 0, 'chapitre non étudié : ' + c + ' dans « ' + ref + ' »');
        });
    });
});

test('les données : le Cohen Gadol, le chétouki, le natin, Ammon/Moav et Égypte/Édom sont au catalogue seulement', () => {
    ['kohen_gadol', 'shetuki', 'natin', 'ammoni', 'mitsri'].forEach(id => {
        assert.equal(S.FATHERS.some(s => s.id === id), false, id);
        assert.equal(S.MOTHERS.some(s => s.id === id), false, id);
        assert.ok(S.BY_ID[id], id + ' : au catalogue');
    });
    assert.match(S.BY_ID.ammoni.summary, /Sennachérib/, '12:25');
});

// --- Les textes et l'intégration -----------------------------------------------------------------------------------------------
test('chaque texte de l\'écran existe dans ui/fr.json', () => {
    const code = read('js/app/statuts.js');
    const keys = new Set();
    // Les préfixes construits (`statuts_tab_` + onglet, `statuts_verdict_` + niveau…) se terminent par « _ » : leurs clés complètes sont ajoutées plus bas.
    for (const m of code.matchAll(/'tools\.(statuts_[a-z0-9_-]+)'/g)) if (!m[1].endsWith('_')) keys.add(m[1]);
    ['catalogue', 'triangle'].forEach(tab => { keys.add('statuts_tab_' + tab); keys.add('statuts_lead_' + tab); });
    ['permise', 'rabbinique', 'lav', 'erva'].forEach(l => keys.add('statuts_verdict_' + l));
    ['valides', 'sans-effet'].forEach(k => keys.add('statuts_kiddushin_' + k));
    ['pere', 'pagoum', 'mere', 'erva'].forEach(r => keys.add('statuts_rule_' + r));
    ['title', 'desc', 'intro', 'tabs_aria'].forEach(k => keys.add('statuts_' + k));
    assert.ok(keys.size >= 30, 'clés relevées : ' + keys.size);
    keys.forEach(k => assert.ok(fr[k], 'tools.' + k));
    assert.match(fr.statuts_skip, /\{why\}/);
    assert.match(fr.statuts_kiddushin, /\{v\}/);
    // Toute règle que le moteur peut renvoyer a son texte.
    S.matrix().forEach(({ result: r }) => {
        if (!r.rule) return;
        assert.ok(fr['statuts_rule_' + r.rule], r.rule);
        assert.ok(fr['statuts_verdict_' + r.union.level], r.union.level);
        assert.ok(fr['statuts_kiddushin_' + r.kiddushin], r.kiddushin);
    });
});

test('l\'outil est branché : écran, carte de l\'Atelier, scripts, cache hors ligne', () => {
    const html = read('index.html');
    const sw = read('sw.js');
    assert.ok(html.includes('id="screen-tool-statuts"'));
    assert.ok(html.includes('id="tool-statuts-tabs"') && html.includes('id="tool-statuts-body"'));
    assert.ok(html.includes("openTool('statuts', 'screen-tools')"));
    const files = ['js/statutsData.js', 'js/statutsCore.js', 'js/app/statuts.js'];
    files.forEach(f => {
        assert.ok(html.includes(`<script src="${f}"></script>`), f + ' dans index.html');
        assert.ok(sw.includes(`'./${f}'`), f + ' dans sw.js');
    });
    // Les données avant le calcul, le calcul avant l'écran.
    const order = files.map(f => html.indexOf(`<script src="${f}">`));
    assert.ok(order[0] < order[1] && order[1] < order[2]);
    assert.match(read('js/app/statuts.js'), /const STA_TABS = \['catalogue', 'triangle'\];/);
    const tools = read('js/app/tools.js');
    assert.match(tools, /statuts: 'screen-tool-statuts'/);
    assert.match(tools, /statuts: toolStatutsInit/);
    // La carte suit « Chaîne de transmission » (les personnes, puis leurs statuts) et précède « Cartes bibliques ».
    const at = (x) => html.indexOf(x);
    assert.ok(at("openTool('transmission', 'screen-tools')") < at("openTool('statuts', 'screen-tools')"));
    assert.ok(at("openTool('statuts', 'screen-tools')") < at("openTool('biblical', 'screen-tools')"));
});

test('l\'écran n\'écrit jamais de HTML : tout passe par textContent', () => {
    const code = read('js/app/statuts.js');
    assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(code));
});
