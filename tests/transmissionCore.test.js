const test = require('node:test');
const assert = require('node:assert');
const T = require('../js/transmissionCore.js');
const GemaraData = require('../js/gemaraData.js');

test('transmission : identifiants uniques, liens entre maîtres qui existent, noms français et hébreux', () => {
    const ids = T.SAGES.map(p => p.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    T.SAGES.forEach(p => {
        assert.ok(p.fr && p.he && /[א-ת]/.test(p.he), p.id);
        assert.ok(['sinai', 'zougot', 'tannaim', 'amoraim_israel', 'amoraim_babylonie', 'gueonim', 'richonim', 'aharonim', 'hassidout'].includes(p.grp), p.id);
        assert.ok(Number.isInteger(p.row) && p.row >= 0, p.id);
    });
    const seen = new Set();
    T.EDGES.forEach(e => {
        assert.ok(T.byId(e.from), 'maître inconnu : ' + e.from);
        assert.ok(T.byId(e.to), 'élève inconnu : ' + e.to);
        assert.ok(['maitre', 'second', 'pere', 'beaupere', 'famille', 'succession'].includes(e.kind), e.from + '>' + e.to);
        assert.ok(e.src, 'source manquante : ' + e.from + '>' + e.to);
        const k = e.from + '>' + e.to;
        assert.ok(!seen.has(k), 'lien en double : ' + k);
        seen.add(k);
    });
});

test('transmission : un élève est toujours rangé plus bas que ses maîtres (graphe sans cycle)', () => {
    T.EDGES.forEach(e => assert.ok(T.byId(e.to).row > T.byId(e.from).row, e.from + ' → ' + e.to));
});

test('transmission : les maîtres de la chaîne principale remontent tous à Moïse', () => {
    ['josue', 'anciens', 'prophetes', 'grande_assemblee', 'chimon_tsadik', 'antigonos', 'hillel', 'chammai', 'yohanan_zakkai', 'akiva', 'meir', 'yehouda_nassi', 'gamliel3'].forEach(id => {
        assert.ok(T.mastersOf(id).length > 0, id + ' sans maître');
        assert.ok(T.ancestorsOf(id).includes('moche'), id + ' non relié à Moïse');
    });
    // Les autres maîtres d'Avot restent sans lien tant qu'aucune source ne nomme leur maître (ils sont rangés par époque) : pas de lien inventé.
    const unlinked = T.SAGES.filter(p => p.id !== 'moche' && !T.ancestorsOf(p.id).includes('moche')).map(p => p.id);
    ['akavya', 'tarfon', 'elazar_azarya', 'elazar_modai', 'hanania_teradion', 'halafta', 'yohanan_berokah', 'elisha_abouya', 'elazar_hisma'].forEach(id => assert.ok(unlinked.includes(id), id));
});

test('transmission : la chaîne de Pirké Avot 1:1 à 2:8, dans l\'ordre', () => {
    const chain = T.chainTo('yohanan_zakkai');
    ['hillel', 'chammai', 'chemaya', 'avtalyon', 'chimon_chetah', 'yehouda_tabai', 'nittai', 'yehoshoua_perahia', 'yossi_yoezer', 'yossi_yohanan',
        'antigonos', 'chimon_tsadik', 'grande_assemblee', 'prophetes', 'anciens', 'josue', 'moche'].forEach(id => assert.ok(chain.ids.includes(id), id));
    assert.strictEqual(chain.ids[0], 'yohanan_zakkai');
    assert.strictEqual(T.studentsOf('yohanan_zakkai').filter(e => e.src === 'Avot 2:8').length, 5); // ses cinq élèves ; Hanina ben Dossa s'y ajoute (Berakhot 34b)
});

test('transmission : plusieurs maîtres pour un élève, plusieurs élèves pour un maître', () => {
    assert.deepStrictEqual(T.mastersOf('meir').map(e => e.from).sort(), ['akiva', 'elisha_abouya']);
    assert.strictEqual(T.studentsOf('akiva').filter(e => e.src === 'Yévamot 62b').length, 5); // les cinq de Yévamot 62b ; Ben Azzaï, Nehemia et Yohanan HaSandlar s'y ajoutent
    assert.strictEqual(T.mastersOf('hillel').length, 2);
});

test('transmission : Nassi et Av Beth Din des paires (Haguiga 2:2) : le premier nommé est Nassi, le second Av Beth Din', () => {
    [['yossi_yoezer', 'yossi_yohanan'], ['yehoshoua_perahia', 'nittai'], ['yehouda_tabai', 'chimon_chetah'], ['chemaya', 'avtalyon'], ['hillel', 'chammai']].forEach(pair => {
        assert.strictEqual(T.byId(pair[0]).role, 'nassi', pair[0]);
        assert.strictEqual(T.byId(pair[1]).role, 'avbeitdin', pair[1]);
        assert.strictEqual(T.byId(pair[0]).row, T.byId(pair[1]).row);
    });
});

test('transmission : chaque fiche du dictionnaire araméen citée existe', () => {
    const names = new Set(GemaraData.SAGES.map(s => s[2]));
    T.SAGES.filter(p => p.dict).forEach(p => assert.ok(names.has(p.dict), p.id + ' : fiche « ' + p.dict + ' » introuvable'));
});

test('transmission : les maîtres et élèves du dictionnaire araméen sont d\'accord avec la carte', () => {
    // Pour deux maîtres que les deux sources connaissent, le dictionnaire ne doit pas dire l'inverse de la carte.
    const byDict = {};
    T.SAGES.filter(p => p.dict).forEach(p => { byDict[p.dict] = p.id; });
    GemaraData.SAGES.forEach(s => {
        const id = byDict[s[2]];
        if (!id) return;
        s[6].forEach(m => {
            if (!byDict[m]) return;
            assert.ok(T.mastersOf(id).some(e => e.from === byDict[m]), s[2] + ' a pour maître ' + m + ' dans le dictionnaire, pas sur la carte');
        });
    });
});

test('transmission : la recherche trouve en français (sans accents ni apostrophes) et en hébreu', () => {
    assert.strictEqual(T.search('akiva')[0].id, 'akiva');
    assert.ok(T.search('nittai').some(p => p.id === 'nittai'));
    assert.ok(T.search('הלל').some(p => p.id === 'hillel'));
    assert.deepStrictEqual(T.search(''), []);
});

test('transmission : la mise en page ne fait jamais se chevaucher deux cartes d\'une même ligne, et ne dépasse pas la largeur', () => {
    [0, 6].forEach(maxPerLine => {
        const L = T.layout({ cardWidth: 100, gap: 10, rowGap: 20, rowHeight: () => 50, maxPerLine });
        assert.strictEqual(Object.keys(L.nodes).length, T.SAGES.length);
        const byLine = {};
        Object.keys(L.nodes).forEach(id => { (byLine[L.nodes[id].line] = byLine[L.nodes[id].line] || []).push(L.nodes[id]); });
        Object.keys(byLine).forEach(li => {
            const line = byLine[li].sort((a, b) => a.left - b.left);
            if (maxPerLine) assert.ok(line.length <= maxPerLine, 'ligne trop longue');
            for (let i = 1; i < line.length; i++) assert.ok(line[i].left >= line[i - 1].left + 100 + 10 - 0.001);
            line.forEach(n => { assert.ok(n.left >= -0.001 && n.left + 100 <= L.width + 0.001); assert.strictEqual(n.top, line[0].top); });
        });
        // Une ligne plus bas que les précédentes : un rang plus loin est toujours plus bas, Moïse est tout en haut.
        T.EDGES.forEach(e => assert.ok(L.nodes[e.to].top > L.nodes[e.from].top, e.from + ' → ' + e.to));
        assert.strictEqual(L.nodes.moche.top, 0);
    });
});

test('transmission : le mode « Pirké Avot » masque les ajouts de la Michna et garde la chaîne entière', () => {
    const avot = T.layout({ only: p => !p.more });
    const more = T.SAGES.filter(p => p.more);
    assert.ok(more.length >= 50);
    assert.strictEqual(Object.keys(avot.nodes).length, T.SAGES.length - more.length);
    avot.edges.forEach(e => assert.ok(avot.nodes[e.from] && avot.nodes[e.to]));
    // Dans ce mode, la chaîne de Moïse à Rabbi Yehouda HaNasi reste d'un seul tenant.
    assert.ok(avot.edges.some(e => e.from === 'akiva' && e.to === 'meir'));
    assert.ok(avot.nodes.yehouda_nassi && !avot.nodes.nehemia);
});

test('transmission : les pères, beaux-pères et élèves ajoutés de la Michna', () => {
    assert.deepStrictEqual(T.mastersOf('elazar_chimon').map(e => [e.from, e.kind]), [['chimon_yohai', 'pere']]);
    assert.deepStrictEqual(T.mastersOf('pinhas_yair').map(e => [e.from, e.kind]), [['chimon_yohai', 'beaupere']]);
    assert.ok(T.mastersOf('yonatan_ouziel').some(e => e.from === 'hillel'));
    assert.ok(T.ancestorsOf('bar_kappara').length === 1);
});

test('transmission : les amoraïm principaux descendent de Rabbi Yehouda HaNasi, et la chaîne remonte jusqu\'à Moïse', () => {
    const amoraim = T.SAGES.filter(p => p.grp.indexOf('amoraim') === 0);
    assert.ok(amoraim.length >= 25);
    assert.ok(amoraim.every(p => p.more), 'un amora est toujours un ajout hors Pirké Avot');
    ['rav', 'hanina_hama', 'yannai', 'yohanan', 'rech_lakich', 'zeira', 'rav_yehouda', 'abaye', 'rava', 'rav_papa'].forEach(id => {
        assert.ok(T.ancestorsOf(id).includes('yehouda_nassi'), id + ' ne descend pas de Rabbi Yehouda HaNasi');
        assert.ok(T.ancestorsOf(id).includes('moche'), id + ' non relié à Moïse');
    });
    assert.deepStrictEqual(T.mastersOf('rav_papa').map(e => e.from).sort(), ['abaye', 'rava']);
    assert.deepStrictEqual(T.mastersOf('yohanan').map(e => e.from).sort(), ['hanina_hama', 'yannai']);
    assert.strictEqual(T.byId('rav').grp, 'amoraim_babylonie');
    assert.strictEqual(T.byId('yohanan').grp, 'amoraim_israel');
});

// --- La hassidout (js/hassidoutData.js, généré par scripts/hassidout/build.js) ---
const fsH = require('node:fs');
const pathH = require('node:path');
const HD = require('../js/hassidoutData.js');

test('hassidout : le fichier généré correspond au brouillon (mêmes personnes, sources et statuts présents)', () => {
    const rows = fsH.readFileSync(pathH.join(__dirname, '..', 'scripts', 'hassidout', 'personnes-brouillon.tsv'), 'utf8')
        .split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('\t'));
    assert.strictEqual(HD.PEOPLE.length, rows.length);
    rows.forEach(f => {
        const p = HD.PEOPLE.find(q => q.id === f[0]);
        assert.ok(p, f[0] + ' absent des données générées');
        assert.ok(f[10] && f[10].trim(), f[0] + ' : sans source');
        assert.ok(f[8] && f[8].trim(), f[0] + ' : sans statut');
    });
});

test('hassidout : chaque personne a un courant, et les successions sont dans le graphe (rang après les amoraïm)', () => {
    HD.PEOPLE.forEach(p => {
        assert.ok(p.courant, p.id + ' : sans courant');
        const t = T.byId(p.id);
        assert.ok(t && t.hass, p.id + ' : absent du graphe');
        assert.ok(t.row >= 23, p.id + ' : rang trop haut');
    });
    const succ = T.EDGES.filter(x => x.kind === 'succession');
    assert.ok(succ.length >= 10);
    succ.forEach(x => assert.ok(T.byId(x.to).row > T.byId(x.from).row, x.from + ' → ' + x.to));
});

test('hassidout : les liens de succession ne sont jamais des liens de maîtrise (pas de jeu « qui est le maître de… ? » sur eux)', () => {
    const succ = T.EDGES.filter(x => x.kind === 'succession');
    assert.ok(succ.length > 0);
    succ.forEach(x => assert.ok(!['maitre', 'second', 'pere', 'beaupere'].includes(x.kind)));
});

test('transmission : après la Guémara — dates, lieux, œuvres, et chaîne jusqu’à Moïse', () => {
    const med = T.SAGES.filter(p => p.med);
    assert.ok(med.length >= 60);
    med.forEach(p => {
        assert.ok(['gueonim', 'richonim', 'aharonim'].includes(p.grp), p.id);
        assert.ok(p.more && p.row >= 24, p.id);
        if (p.born !== null && p.died !== null) assert.ok(p.died > p.born, p.id);
        if (!p.group && p.id !== 'yaakov_yakar') assert.ok(p.place, 'lieu manquant : ' + p.id);
    });
    // Le Rambam, Rachi (par Rabbénou Guershom) et le Rema remontent jusqu’à Moïse par la Guémara.
    assert.ok(T.ancestorsOf('rachi').includes('moche'));
    assert.ok(T.ancestorsOf('karo').includes('rav_achi') || T.byId('karo').row > 24);
    assert.ok(T.ancestorsOf('rambam').includes('moche'));
    assert.ok(T.ancestorsOf('rif').includes('rav_achi'));
    assert.ok(T.mastersOf('rambam').some(x => x.from === 'maimon_dayan' && x.kind === 'pere'));
    assert.ok(T.mastersOf('rachi').some(x => x.from === 'yaakov_yakar'));
    assert.ok(T.mastersOf('rema').some(x => x.from === 'chakhna'));
    // Les maîtres de la Hassidout ne sont pas mêlés à ceux-ci.
    assert.ok(!T.SAGES.some(p => p.med && p.hass));
});
