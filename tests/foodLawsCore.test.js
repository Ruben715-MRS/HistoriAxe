const test = require('node:test');
const assert = require('node:assert');
const D = require('../js/foodLawsData.js');
const C = require('../js/foodLawsCore.js');
const fs = require('node:fs');

const strip = s => s.replace(/[֑-ׇ]/g, '');

test('animaux : identifiants uniques, catégories et statuts connus, hébreu et références', () => {
    const ids = D.ANIMALS.map(a => a.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    D.ANIMALS.forEach(a => {
        assert.ok(D.CATEGORIES[a.cat] && D.STATUS[a.status] && D.SIGNS[a.signs], a.id);
        assert.ok(/[א-ת]/.test(a.he) && a.fr && a.ref, a.id);
    });
    assert.strictEqual(C.filterAnimals({ cat: 'terre', status: 'pur' }).length, 10);
    // Quatre animaux à un seul signe : le chameau, le chafan, le lièvre ruminent sans pied fendu ; le porc a le pied fendu sans ruminer.
    assert.deepStrictEqual(C.filterAnimals({ cat: 'terre', status: 'impur' }).map(a => a.id), ['gamal', 'chafan', 'arnevet', 'hazir']);
    assert.strictEqual(C.filterAnimals({ signs: 'hoof' }).length, 1);
    assert.strictEqual(C.filterAnimals({ signs: 'cud', status: 'impur' }).length, 3);
    D.ANIMALS.filter(a => a.cat === 'terre' && a.status === 'pur').forEach(a => assert.ok(a.hoof && a.cud, a.id));
    D.ANIMALS.filter(a => a.cat === 'terre' && a.status === 'impur').forEach(a => assert.ok(a.hoof !== a.cud, a.id));
    assert.strictEqual(C.filterAnimals({ cat: 'rampant' }).length, 9);
    assert.ok(C.filterAnimals({ query: 'Lièvre' }).some(a => a.id === 'arnevet'));
    assert.ok(C.filterAnimals({ query: 'חזיר' }).some(a => a.id === 'hazir'));
    assert.strictEqual(C.filterAnimals({}).length, D.ANIMALS.length);
});

test('oiseaux : les listes du Lévitique 11:13-19 et du Deutéronome 14:12-18 sont celles du texte', () => {
    const strip = s => s.replace(/[֑-ׇ]/g, '');
    const lev = JSON.parse(fs.readFileSync(__dirname + '/../data/tanakh/levitique.json', 'utf8')).chapters[10];
    const dt = JSON.parse(fs.readFileSync(__dirname + '/../data/tanakh/deuteronome.json', 'utf8')).chapters[13];
    const unfinal = x => x.replace(/ם/g, 'מ').replace(/ן/g, 'נ').replace(/ך/g, 'כ').replace(/ף/g, 'פ').replace(/ץ/g, 'צ');
    const verse = (chap, a, b) => unfinal(strip(chap.slice(a - 1, b).join(' ')).replace(/־/g, ''));
    const levText = verse(lev, 13, 19), dtText = verse(dt, 12, 18);
    D.BIRDS.forEach(b => {
        const name = unfinal(b.he.replace(/ /g, ''));
        if (b.lev) assert.ok(levText.replace(/ /g, '').includes(name), 'Lévitique : ' + b.he);
        if (b.dt) assert.ok(dtText.replace(/ /g, '').includes(name), 'Deutéronome : ' + b.he);
        assert.ok(b.lev || b.dt, b.id);
    });
    assert.strictEqual(D.BIRDS.filter(b => b.lev).length, 20);
    assert.strictEqual(D.BIRDS.filter(b => b.dt).length, 21);
    assert.deepStrictEqual(C.filterBirds({ source: 'lev' }).map(b => b.id), ['daa']);
    assert.deepStrictEqual(C.filterBirds({ source: 'dt' }).map(b => b.id), ['raa', 'daya']);
    assert.strictEqual(C.filterBirds({ source: 'both' }).length, 19);
    assert.ok(C.filterBirds({ query: 'chauve' }).length === 1);
    assert.strictEqual(D.BIRD_SIGNS.filter(s => s.pure).length, 3);
});

test('animaux : les dix animaux permis et les quatre impurs figurent dans le texte hébreu', () => {
    const dt = JSON.parse(fs.readFileSync(__dirname + '/../data/tanakh/deuteronome.json', 'utf8')).chapters[13];
    const text = strip(dt.slice(3, 5).join(' ')).replace(/־/g, ' ');
    ['שור', 'כשבים', 'עזים', 'איל', 'צבי', 'יחמור', 'אקו', 'דישן', 'תאו', 'זמר'].forEach(w => assert.ok(text.includes(w), w));
    const lev = JSON.parse(fs.readFileSync(__dirname + '/../data/tanakh/levitique.json', 'utf8')).chapters[10];
    const l = strip(lev.slice(3, 7).join(' ')).replace(/־/g, '');
    ['הגמל', 'השפן', 'הארנבת', 'החזיר'].forEach(w => assert.ok(l.includes(w), w));
    const l2 = strip(lev.slice(28, 30).join(' ')).replace(/־/g, '');
    ['החלד', 'והעכבר', 'והצב', 'והאנקה', 'והכח', 'והלטאה', 'והחמט', 'והתנשמת'].forEach(w => assert.ok(l2.includes(w), w));
    const l3 = strip(lev[21]).replace(/־/g, '');
    D.LOCUSTS.forEach(x => assert.ok(l3.includes(x.he), x.he));
});

test('sauterelles : les signes et le verdict', () => {
    assert.strictEqual(D.LOCUSTS.length, 4);
    assert.strictEqual(C.checkLocust([]).ok, false);
    assert.strictEqual(C.checkLocust(['legs', 'jump', 'wings']).missing.join(), 'cover');
    const all = C.checkLocust(['legs', 'jump', 'wings', 'cover']);
    assert.ok(all.ok && !all.nameKnown);
    assert.ok(C.checkLocust(['legs', 'jump', 'wings', 'cover', 'name']).nameKnown);
});

test('mélanges : catégories, filtres, sources', () => {
    assert.strictEqual(D.MIXTURES.length, 6);
    D.MIXTURES.forEach(m => assert.ok(D.MIXTURES_CATS[m.cat] && /[א-ת]/.test(m.he) && m.ref && m.sources && m.text, m.id));
    assert.strictEqual(C.filterMixtures({ cat: 'animaux' }).length, 2);
    assert.strictEqual(C.filterMixtures({ query: 'laine' }).length, 1);
    assert.ok(C.filterMixtures({ query: 'cuire' }).some(m => m.id === 'basar-halav'));
    assert.strictEqual(D.SIGN_CARDS.length, 5);
});

test('écran « Pur et impur » : branché (scripts, carte, écran, registre, textes)', () => {
    const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
    const tools = fs.readFileSync(__dirname + '/../js/app/tools.js', 'utf8');
    const fr = JSON.parse(fs.readFileSync(__dirname + '/../ui/fr.json', 'utf8')).tools;
    assert.ok(html.includes("openTool('foodlaws'") && html.includes('id="screen-tool-foodlaws"') && html.includes('js/app/foodlaws.js'));
    assert.ok(tools.includes('foodlaws: toolFoodLawsInit'));
    ['title', 'desc', 'intro', 'tab_signes', 'tab_animaux', 'tab_oiseaux', 'tab_sauterelles', 'tab_melanges', 'tab_poissons', 'lead_signes', 'lead_melanges', 'lead_poissons', 'fish_note', 'fish_alias', 'fish_excl', 'fish_count'].forEach(k => assert.ok(fr['food_' + k], k));
});

test('poissons du Consistoire : 80 entrées, noms uniques, exceptions, filtre', () => {
    const P = D.CONSISTOIRE_POISSONS;
    assert.strictEqual(P.length, 80);
    const names = P.map(p => p.fr);
    assert.strictEqual(new Set(names).size, names.length, 'doublon de nom');
    P.forEach(p => assert.ok(p.fr && p.fr.trim() && (p.alias === undefined || p.alias.trim()) && (p.excl === undefined || p.excl.trim()), p.fr));
    // Les exceptions écrites sur la page (Barbue, Carpe, Loup, Saumon) restent dans leur champ.
    assert.deepStrictEqual(P.filter(p => p.excl).map(p => p.fr), ['Barbue', 'Carpe', 'Loup', 'Saumon']);
    assert.strictEqual(C.filterFish({ query: 'cabilleau' }).length, 1);
    assert.strictEqual(C.filterFish({ query: 'turbot' })[0].fr, 'Barbue');
    assert.strictEqual(C.filterFish({ query: '' }).length, 80);
    // Nom latin : chaîne non vide quand il est renseigné ; recherche par nom latin.
    P.filter(p => p.lat !== undefined).forEach(p => assert.ok(typeof p.lat === 'string' && p.lat.trim(), p.fr));
    assert.strictEqual(P.filter(p => p.lat).length, 67);
    assert.strictEqual(C.filterFish({ query: 'gadus morhua' }).length, 2);
});

test('animaux terrestres contemporains : groupes connus, noms uniques, filtre', () => {
    const L = D.LAND_CONTEMPORARY;
    assert.strictEqual(L.length, 51);
    L.forEach(a => assert.ok(D.LAND_GROUPS[a.group] && a.fr && a.fr.trim(), a.fr));
    assert.strictEqual(L.filter(a => a.group === 'domestique').length, 6);
    assert.strictEqual(C.filterLand({ query: '' }).length, 51);
    assert.strictEqual(C.filterLand({ query: 'girafe' }).length, 1);
    assert.strictEqual(C.filterLand({ query: 'bison' }).length, 2);
    assert.strictEqual(C.filterLand({ query: 'Bos taurus' }).length, 1);
    // Aucun camélidé ni cheval dans la liste casher.
    assert.strictEqual(C.filterLand({ query: 'chameau' }).length, 0);
});

test('oiseaux contemporains réputés casher : statuts connus, noms uniques, filtre', () => {
    const B = D.BIRDS_CASHER;
    assert.strictEqual(B.length, 22);
    B.forEach(b => assert.ok(D.BIRDS_CASHER_STATUS[b.status] && b.fr && b.fr.trim(), b.fr));
    assert.strictEqual(B.filter(b => b.status === 'courant').length, 6);
    assert.strictEqual(B.filter(b => b.status === 'litigieux').length, 4);
    assert.strictEqual(C.filterCasherBirds({ query: '' }).length, 22);
    assert.strictEqual(C.filterCasherBirds({ query: 'barbarie' })[0].status, 'litigieux');
    assert.ok(C.filterCasherBirds({ query: 'dinde' }).some(b => b.fr.startsWith('Dinde')));
    assert.strictEqual(C.filterCasherBirds({ query: 'autruche' })[0].status, 'refuse');
    assert.strictEqual(C.filterCasherBirds({ query: 'Gallus' }).length, 1);
    const html = fs.readFileSync(__dirname + '/../ui/fr.json', 'utf8');
    assert.ok(JSON.parse(html).tools.food_tab_oiseaux_casher && JSON.parse(html).tools.food_lead_oiseaux_casher);
});
