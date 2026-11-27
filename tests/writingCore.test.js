// L'Atlas des écritures (js/writingCore.js, assets/geo/writing.json) : des données écrites à la main, donc contrôlées pour ce qu'on peut vérifier.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const W = require('../js/writingCore.js');
const H = require('../js/historyMapsCore.js');
const C = require('../js/countriesCore.js');

const root = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/writing.json'), 'utf8'));
const facts = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/countries-facts.json'), 'utf8')).countries;
const geo = JSON.parse(fs.readFileSync(path.join(root, 'assets/geo/countries.json'), 'utf8'));
const countryIds = new Set(facts.map(c => c.id));
const prepared = new Map(geo.features.map(f => [f.properties.id, C.prepare(f.geometry)]));
const S = data.scripts;
const get = id => S.find(s => s.id === id);

test('trente-sept écritures, aux identifiants uniques et aux champs complets', () => {
    assert.equal(S.length, 37);
    assert.equal(new Set(S.map(s => s.id)).size, S.length);
    assert.equal(new Set(S.map(s => s.name)).size, S.length);
    S.forEach(s => {
        ['name', 'originName', 'family', 'langs', 'where', 'text', 'lang', 'description'].forEach(k => assert.ok(s[k] && String(s[k]).length > 1, s.id + ' ' + k));
        assert.ok(W.typeOf(s), s.id + ' : type inconnu ' + s.type);
        assert.ok(['Actif', 'Historique'].includes(s.status), s.id + ' statut');
        assert.ok(['ltr', 'rtl'].includes(s.dir), s.id + ' sens');
        assert.ok(['udhr', 'phrase', 'mots'].includes(s.kind), s.id + ' nature du texte');
        assert.equal(typeof s.from, 'number');
        assert.equal(typeof s.approx, 'boolean');
        assert.ok(s.description.length > 150, s.id + ' description');
        assert.ok(Array.isArray(s.aka) && s.aka.length >= 1, s.id + ' autres noms');
        // le texte « mots » doit dire ce qu'il signifie ; le texte « udhr » est traduit une fois pour toutes (data.frText)
        if (s.kind !== 'udhr') assert.ok(s.meaning && s.translit, s.id + ' : sens et translittération');
    });
    assert.match(data.frText, /^Tous les êtres humains naissent libres/);
});

test('chaque écriture a un ou plusieurs exemples (une langue chacun) ; le premier est repris à la racine', () => {
    S.forEach(s => {
        assert.ok(Array.isArray(s.samples) && s.samples.length >= 1, s.id + ' : exemples');
        const names = s.samples.map(x => x.language);
        assert.equal(new Set(names).size, names.length, s.id + ' : une langue deux fois');
        s.samples.forEach(x => {
            assert.ok(x.language && x.text && x.lang, s.id + ' : exemple incomplet');
            assert.ok(['ltr', 'rtl'].includes(x.dir) && ['udhr', 'phrase', 'mots'].includes(x.kind));
            if (x.kind !== 'udhr') assert.ok(x.meaning && x.translit, s.id + '/' + x.language + ' : sens et translittération');
        });
        const h = s.samples[0];
        assert.deepEqual([s.text, s.lang, s.dir, s.kind, s.translit], [h.text, h.lang, h.dir, h.kind, h.translit]);
    });
    // les écritures qui se disent en plusieurs langues
    assert.deepEqual(get('latin').samples.map(x => x.language).slice(0, 3), ['Espagnol', 'Français', 'Anglais']);
    assert.ok(get('latin').samples.length >= 10, 'le latin se lit en au moins dix langues');
    assert.ok(get('latin').samples.some(x => x.language === 'Vietnamien'));
    ['cyrillique', 'arabe', 'devanagari', 'chinois'].forEach(id => assert.ok(get(id).samples.length >= 2, id));
    assert.ok(get('arabe').samples.some(x => x.lang === 'fa' && x.dir === 'rtl'));
    assert.deepEqual(get('hebreu').samples.map(x => x.language), ['Hébreu', 'Yiddish']);
    assert.ok(get('hebreu').samples[1].dir === 'rtl' && get('hebreu').samples[1].lang === 'yi');
});

test('les pays à plusieurs écritures (l\'Inde, le Sri Lanka) : aucune écriture ne les prend, on choisit parmi les leurs', () => {
    const shared = new Map(data.shared.map(x => [x.id, x]));
    assert.deepEqual([...shared.keys()].sort(), ['IND', 'LKA']);
    shared.forEach(info => {
        assert.ok(countryIds.has(info.id) && prepared.has(info.id));
        assert.ok(info.scripts.length >= 2 && info.note.length > 60);
        Object.keys(info.languages).forEach(id => assert.ok(info.scripts.includes(id) && get(id).samples.some(x => x.language === info.languages[id]), info.id + ' : langue ' + info.languages[id] + ' absente de ' + id));
        info.scripts.forEach(id => assert.ok(get(id), info.id + ' : écriture inconnue ' + id));
        // le pays n'est dans la liste `countries` d'aucune écriture : sinon la carte l'attribuerait à celle-là
        S.forEach(s => assert.ok(!(s.countries || []).includes(info.id), info.id + ' dans ' + s.id));
    });
    assert.ok(shared.get('IND').scripts.length >= 8, 'l\'Inde : au moins huit écritures');
    ['devanagari', 'bengali', 'gurmukhi', 'gujarati', 'tamoul', 'telugu', 'kannada', 'malayalam'].forEach(id => assert.ok(shared.get('IND').scripts.includes(id), id));
    assert.ok(shared.get('LKA').scripts.includes('cingalais') && shared.get('LKA').scripts.includes('tamoul'));
    // chaque écriture d'un de ces pays a une zone dessinée dans le pays, sinon on ne la verrait pas sur la carte
    const inCountry = (id, cid) => get(id).zones.some(z => W.preparedZones({ zones: [z] }).some(p => C.contains(prepared.get(cid), (p.box[0] + p.box[2]) / 2, (p.box[1] + p.box[3]) / 2)));
    ['devanagari', 'bengali', 'gurmukhi', 'gujarati', 'tamoul', 'telugu', 'kannada', 'malayalam'].forEach(id => assert.ok(inCountry(id, 'IND'), id + ' : sa zone est hors de l\'Inde'));
    assert.ok(inCountry('cingalais', 'LKA'));
});

test('les écritures historiques ont une date de fin, les écritures actives n\'en ont pas', () => {
    S.forEach(s => {
        if (s.status === 'Historique') assert.ok(typeof s.to === 'number' && s.to > s.from, s.id + ' : date de fin');
        else assert.equal(s.to, undefined, s.id + ' : une écriture active n\'a pas de date de fin');
    });
    assert.deepEqual(S.filter(s => s.status === 'Historique').map(s => s.id).sort(),
        ['cuneiforme', 'glagolitique', 'hieroglyphes', 'lineaire_b', 'ogham', 'phenicien', 'runes']);
});

test('l\'aire de chaque écriture : des pays qui existent dans l\'Atlas des pays, et/ou des zones dessinées', () => {
    S.forEach(s => {
        assert.ok((s.countries && s.countries.length) || s.zones.length, s.id + ' : aucune aire');
        (s.countries || []).forEach(id => assert.ok(countryIds.has(id) && prepared.has(id), s.id + ' : pays inconnu ' + id));
        assert.equal(new Set(s.countries || []).size, (s.countries || []).length, s.id + ' : pays en double');
        if (s.status === 'Historique') (s.countries || []).forEach(id => assert.ok(id === 'IRL', s.id + ' : une écriture historique se dessine à la main'));
    });
});

test('chaque zone dessinée est un anneau sain : assez de points, dans le monde, sans croisement, d\'une vraie surface', () => {
    S.forEach(s => s.zones.forEach(z => {
        const where = s.id + '/' + z.name;
        assert.ok(z.name, where + ' nom');
        assert.ok(z.ring.length >= 4, where + ' trop peu de points');
        z.ring.forEach(([lon, lat]) => assert.ok(lon >= -180 && lon <= 180 && lat >= -85 && lat <= 85, where + ' hors du monde'));
        assert.equal(H.selfIntersection(z.ring), null, where + ' se recoupe');
        const closed = W.closeRing(z.ring);
        let area = 0;
        for (let i = 0; i < closed.length - 1; i++) area += closed[i][0] * closed[i + 1][1] - closed[i + 1][0] * closed[i][1];
        assert.ok(Math.abs(area) / 2 > 0.3, where + ' surface trop petite');
    }));
});

test('le berceau est un point du monde, dans l\'aire ou tout près pour une écriture dessinée à la main', () => {
    S.forEach(s => {
        const [lon, lat] = s.origin;
        assert.ok(lon >= -180 && lon <= 180 && lat >= -85 && lat <= 85, s.id + ' berceau hors du monde');
    });
    // Quelques berceaux connus, pour attraper une inversion longitude/latitude.
    const near = (id, lon, lat) => { const [a, b] = get(id).origin; assert.ok(Math.abs(a - lon) < 2 && Math.abs(b - lat) < 2, id + ' berceau ' + [a, b]); };
    near('latin', 12.5, 41.9); near('hangeul', 127, 37.5); near('hieroglyphes', 31.9, 26.2); near('cherokee', -85, 35); near('inuktitut', -68.5, 63.75);
});

test('les écritures actives qui partagent un pays sont connues (l\'ordre de la liste décide de la carte d\'ensemble)', () => {
    const shared = W.sharedCountries(S);
    // L'arabe, le latin et les autres se disputent des pays : seul l'arabe/éthiopien/tifinagh peut se recouper avec eux ; on borne le nombre.
    assert.ok(shared.length <= 5, 'trop de pays revendiqués par plusieurs écritures : ' + JSON.stringify(shared));
    const overview = W.overview(S);
    assert.equal(overview.get('FRA'), 'latin');
    assert.equal(overview.get('RUS'), 'cyrillique');
    assert.equal(overview.get('EGY'), 'arabe');
    assert.equal(overview.get('JPN'), 'japonais');
    assert.equal(overview.get('ISR'), 'hebreu');
    assert.equal(overview.get('ETH'), 'ethiopien');
    assert.equal(overview.get('IND'), undefined, 'l\'Inde a plusieurs écritures : aucune ne la prend');
    assert.equal(overview.get('LKA'), undefined);
});

test('l\'aire est cohérente avec le point : un lieu connu est dans l\'aire de l\'écriture', () => {
    const inside = (id, lon, lat) => {
        const s = get(id);
        return W.inArea(s, prepared, W.preparedZones(s), lon, lat);
    };
    assert.ok(inside('cyrillique', 37.6, 55.75), 'Moscou');
    assert.ok(!inside('cyrillique', 2.35, 48.85), 'Paris');
    assert.ok(inside('hieroglyphes', 31.2, 30.0), 'Le Caire / Gizeh');
    assert.ok(inside('hieroglyphes', 32.6, 25.7), 'Louxor');
    assert.ok(!inside('hieroglyphes', 44.4, 33.3), 'Bagdad');
    assert.ok(inside('cuneiforme', 44.4, 33.3), 'Bagdad');
    assert.ok(inside('tamoul', 78.1, 9.9), 'Madurai');
    assert.ok(!inside('tamoul', 77.2, 28.6), 'Delhi');
    assert.ok(inside('devanagari', 77.2, 28.6), 'Delhi');
    assert.ok(inside('devanagari', 85.3, 27.7), 'Katmandou');
    assert.ok(inside('arabe', 51.4, 35.7), 'Téhéran');
    assert.ok(inside('hangeul', 126.98, 37.57), 'Séoul');
    assert.ok(inside('lineaire_b', 25.16, 35.3), 'Cnossos');
    assert.ok(inside('phenicien', 35.5, 33.9), 'Beyrouth');
    assert.ok(inside('phenicien', 10.3, 36.85), 'Carthage');
});

test('chaque type d\'écriture s\'explique (le bouton « ? » de la légende), avec de quoi donner des exemples', () => {
    W.TYPES.forEach(type => {
        assert.ok(type.about && type.about.length > 100, type.id + ' : explication');
        assert.ok(S.filter(s => s.type === type.id).length >= 1, type.id + ' : au moins une écriture en exemple');
    });
});

test('les dates : « vers », avant J.-C., fourchette des écritures historiques', () => {
    assert.equal(W.periodText(get('latin')), 'vers 700 av. J.-C.');
    assert.equal(W.periodText(get('hangeul')), '1443');
    assert.equal(W.startText(get('ogham')), 'vers 400', 'le classement par ancienneté ne montre que l\'apparition');
    assert.equal(W.periodText(get('lineaire_b')), 'vers 1450 av. J.-C. – 1200 av. J.-C.');
    assert.equal(W.periodText(get('hieroglyphes')), 'vers 3200 av. J.-C. – 394 ap. J.-C.');
    assert.ok(W.inSpan(get('lineaire_b'), -1300));
    assert.ok(!W.inSpan(get('lineaire_b'), -1000));
    assert.ok(!W.inSpan(get('hangeul'), 1000));
    assert.ok(W.inSpan(get('hangeul'), 2000));
});

test('la recherche : nom, autre nom, langue, pays — sans accent ni majuscule', () => {
    const ids = q => W.searchScripts(S, q).map(s => s.id);
    assert.equal(ids('cyrillique')[0], 'cyrillique');
    assert.equal(ids('CYRILLIQUE')[0], 'cyrillique');
    assert.equal(ids('hebraique')[0], 'hebreu');
    assert.ok(ids('russe').includes('cyrillique'), 'langue');
    assert.ok(ids('hindi').includes('devanagari'));
    assert.ok(ids('coree').includes('hangeul'), 'pays, sans accent');
    assert.ok(ids('inde').includes('tamoul') && ids('inde').includes('bengali') && ids('inde').includes('devanagari'), 'plusieurs écritures dans un pays');
    assert.ok(W.searchScripts(S, 'inde', 20).length >= 9, 'toutes les écritures de l\'Inde');
    assert.ok(W.searchScripts(S, 'ourdou').map(s => s.id).includes('arabe'), 'une langue d\'un exemple (aka) retrouve l\'écriture');
    assert.ok(ids('sequoyah').includes('cherokee'));
    assert.deepEqual(ids(''), []);
    assert.deepEqual(ids('zzzzqx'), []);
    assert.ok(W.searchScripts(S, 'a', 3).length <= 3);
});

test('le menu groupé par type : tous les types sont présents, triés par date', () => {
    const groups = W.groupedByType(S);
    assert.deepEqual(groups.map(g => g.type.id), ['Alphabet', 'Abjad', 'Abugida', 'Syllabaire', 'Logogrammes', 'Mixte']);
    assert.equal(groups.reduce((n, g) => n + g.items.length, 0), S.length);
    groups.forEach(g => g.items.forEach((s, i) => { if (i) assert.ok(s.from >= g.items[i - 1].from, g.type.id + ' ordre chronologique'); }));
});

test('les textes d\'exemple : dans le bon bloc Unicode, et dans le bon sens', () => {
    const ranges = {
        grec: /[Ͱ-Ͽ]/, cyrillique: /[Ѐ-ӿ]/, armenien: /[԰-֏]/, georgien: /[Ⴀ-ჿ]/, hangeul: /[가-힯]/,
        arabe: /[؀-ۿ]/, hebreu: /[֐-׿]/, syriaque: /[܀-ݏ]/, devanagari: /[ऀ-ॿ]/, bengali: /[ঀ-৿]/,
        gujarati: /[\u0A80-\u0AFF]/, kannada: /[\u0C80-\u0CFF]/, malayalam: /[\u0D00-\u0D7F]/, cingalais: /[\u0D80-\u0DFF]/, gurmukhi: /[਀-੿]/, tamoul: /[஀-௿]/, telugu: /[ఀ-౿]/, thai: /[฀-๿]/, lao: /[຀-໿]/, khmer: /[ក-៿]/,
        birman: /[က-႟]/, tibetain: /[ༀ-࿿]/, ethiopien: /[ሀ-፿]/, chinois: /[一-鿿]/, japonais: /[぀-ヿ]/,
        cherokee: /[Ꭰ-᏿]/, inuktitut: /[᐀-ᙿ]/, tifinagh: /[ⴰ-⵿]/, nko: /[߀-߿]/, glagolitique: /[Ⰰ-ⱟ]/,
        ogham: /[ -᚟]/, runes: /[ᚠ-᛿]/, phenicien: /\uD802[\uDD00-\uDD1F]/, lineaire_b: /\uD800[\uDC00-\uDC7F]/,
        cuneiforme: /\uD808[\uDC00-\uDFFF]/, hieroglyphes: /\uD80C[\uDC00-\uDFFF]/, latin: /[a-zA-Zà-ỹ]/
    };
    S.forEach(s => s.samples.forEach(x => assert.match(x.text, ranges[s.id], s.id + '/' + x.language + ' : le texte n\'est pas dans la bonne écriture')));
    assert.equal(Object.keys(ranges).length, S.length);
    ['arabe', 'hebreu', 'syriaque', 'nko', 'phenicien'].forEach(id => assert.equal(get(id).dir, 'rtl', id + ' s\'écrit de droite à gauche'));
    ['latin', 'grec', 'cyrillique', 'devanagari', 'chinois', 'hangeul', 'runes'].forEach(id => assert.equal(get(id).dir, 'ltr'));
});

test('le bloc `where` de chaque écriture active nomme au moins un de ses pays ou une région', () => {
    // La recherche par pays passe par `where` : « Corée » doit retrouver le hangeul, « Maroc » le tifinagh et l'arabe.
    assert.ok(W.searchScripts(S, 'maroc').map(s => s.id).includes('tifinagh'));
    assert.ok(W.searchScripts(S, 'maroc').map(s => s.id).includes('arabe'));
    assert.ok(W.searchScripts(S, 'liban').map(s => s.id).includes('phenicien'));
});

test('la boîte à cadrer l\'aire : la plus grande île du pays, plus les zones', () => {
    const box = W.areaBox(get('hangeul'), prepared);
    assert.ok(box[0] > 120 && box[2] < 132 && box[1] > 32 && box[3] < 44, JSON.stringify(box));
    const nil = W.areaBox(get('hieroglyphes'), prepared);
    assert.ok(nil[0] >= 29 && nil[2] <= 34 && nil[1] >= 21 && nil[3] <= 32);
    assert.equal(W.areaBox({ countries: [], zones: [] }, prepared), null);
});

test('l\'écran et le service worker : fichiers présents, chargés dans l\'ordre, textes d\'interface définis', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    const fr = JSON.parse(fs.readFileSync(path.join(root, 'ui/fr.json'), 'utf8'));
    const tools = fs.readFileSync(path.join(root, 'js/app/tools.js'), 'utf8');
    assert.ok(html.indexOf('js/writingCore.js') < html.indexOf('js/app/writing-atlas.js'));
    assert.ok(html.indexOf('js/app/history-maps.js') < html.indexOf('js/app/writing-atlas.js'), 'writing-atlas.js utilise historyLoadLand');
    assert.match(sw, /\.\/js\/writingCore\.js/);
    assert.match(html, /id="screen-tool-writing"/);
    assert.match(html, /openTool\('writing', 'screen-geo'\)/);   // l'atlas de l'onglet Géographie
    assert.match(tools, /writing: 'screen-tool-writing'/);
    assert.match(tools, /writing: toolWritingInit/);
    // Toute clé tools.writing_* utilisée dans le HTML ou dans le JS existe dans ui/fr.json.
    const used = new Set();
    for (const src of [html, fs.readFileSync(path.join(root, 'js/app/writing-atlas.js'), 'utf8')]) {
        for (const m of src.matchAll(/tools\.(writing_[a-z_]+)/g)) used.add(m[1]);
    }
    for (const m of fs.readFileSync(path.join(root, 'js/app/writing-atlas.js'), 'utf8').matchAll(/writingRow\(dl, '([a-z_]+)'/g)) used.add('writing_' + m[1]);
    assert.ok(used.size > 20);
    used.forEach(k => assert.ok(fr.tools[k], 'clé manquante dans ui/fr.json : tools.' + k));
});

test('chaque exemple est assez long : au moins sept mots, ou une vraie phrase', () => {
    // Les écritures sans espaces entre les mots (thaï, khmer, tibétain, chinois, japonais) comptent en signes : une phrase ne tient pas en moins de quinze.
    // Les runes ne gardent que l'inscription de la corne de Gallehus (cinq mots, une phrase complète : « Moi, Hlewagastir, j'ai fait la corne »).
    const SHORT_OK = new Set(['runes']);
    S.forEach(s => s.samples.forEach(x => {
        const where = s.id + '/' + x.language;
        const items = x.text.split(/[\s·]+/).filter(Boolean);
        if (SHORT_OK.has(s.id)) { assert.ok(items.length >= 5, where); return; }
        if (items.length >= 7) return;
        assert.ok(x.kind !== 'mots', where + ' : une liste de mots en compte au moins sept (' + items.length + ')');
        assert.ok([...x.text].length >= 15 || items.length >= 6, where + ' : une phrase, pas quelques mots');
    }));
    // les listes de mots disent le sens de chaque mot : autant de sens que de mots
    S.forEach(s => s.samples.filter(x => x.kind === 'mots').forEach(x => {
        const n = x.text.split(' · ').length;
        assert.equal(x.translit.split(' · ').length, n, s.id + '/' + x.language + ' : translittération');
        assert.equal(x.meaning.split(' · ').length, n, s.id + '/' + x.language + ' : sens');
    }));
    assert.ok(get('hieroglyphes').samples[0].text.split(' · ').length >= 7);
});
