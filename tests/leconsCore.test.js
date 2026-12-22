const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const LeconsCore = require('../js/leconsCore.js');
const { ORDRE, construire } = require('../scripts/lecons/construire_index.js');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const lecon = (classe, id) => JSON.parse(read(`assets/lecons/${classe}/${id}.json`));
const all = Object.keys(ORDRE).flatMap((c) => ORDRE[c].map((id) => ({ classe: c, id, l: lecon(c, id) })));

test('parseInline : gras, surligné, italique et mots définis, imbriqués ou non', () => {
    assert.deepEqual(LeconsCore.parseInline('En **843**, à *Verdun*.'), [
        { t: 'text', v: 'En ' }, { t: 'gras', c: [{ t: 'text', v: '843' }] }, { t: 'text', v: ', à ' }, { t: 'em', c: [{ t: 'text', v: 'Verdun' }] }, { t: 'text', v: '.' }]);
    assert.deepEqual(LeconsCore.parseInline('==Le [[basileus|bas]] en **527**=='), [
        { t: 'surligne', c: [{ t: 'text', v: 'Le ' }, { t: 'mot', v: 'basileus', id: 'bas' }, { t: 'text', v: ' en ' }, { t: 'gras', c: [{ t: 'text', v: '527' }] }] }]);
    assert.deepEqual(LeconsCore.parseInline(null), []);
});

test('plainText, countWords et highlights ignorent les marques', () => {
    assert.equal(LeconsCore.plainText('==Le [[basileus|bas]] en **527**== !'), 'Le basileus en 527 !');
    assert.equal(LeconsCore.countWords('« Le basileus », en 527 !'), 4);
    assert.deepEqual(LeconsCore.highlights('a ==b [[c|d]]== e ==f=='), ['b [[c|d]]', 'f']);
});

test('chaque leçon est complète et bien formée', () => {
    const events = new Set();
    (function walk(n) {
        if (Array.isArray(n)) n.forEach(walk);
        else if (n && typeof n === 'object') { if (typeof n.id === 'string') events.add(n.id); Object.values(n).forEach(walk); }
    }(JSON.parse(read('data/fr.json'))));
    all.forEach(({ classe, id, l }) => {
        assert.equal(l.id, id);
        assert.equal(l.classe, classe);
        assert.deepEqual(LeconsCore.validate(l, events), [], id);
    });
});

test('le catalogue est à jour (node scripts/lecons/construire_index.js) et sans fichier oublié', () => {
    assert.deepEqual(JSON.parse(read('assets/lecons/index.json')), construire());
    Object.keys(ORDRE).forEach((c) => {
        const files = fs.readdirSync(path.join(root, 'assets/lecons', c)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
        assert.deepEqual(files.sort(), ORDRE[c].slice().sort());
    });
});

test('les images existent, et chaque image du dossier est utilisée', () => {
    const used = new Set();
    all.forEach(({ id, l }) => {
        const srcs = l.parties.flatMap((p) => p.blocs).filter((b) => b.type === 'figure').map((b) => b.src).concat(l.image ? [l.image.src] : []);
        srcs.forEach((s) => { used.add(s); assert.ok(fs.existsSync(path.join(root, s)), `${id} : ${s} introuvable`); });
    });
    Object.keys(ORDRE).forEach((c) => fs.readdirSync(path.join(root, 'assets/lecons', c)).filter((f) => !f.endsWith('.json'))
        .forEach((f) => assert.ok(used.has(`assets/lecons/${c}/${f}`), `${f} n'est utilisée par aucune leçon`)));
});

test('une phrase surlignée se comprend seule : elle ne commence pas par un pronom', () => {
    // Les cartes et « L'essentiel » la montrent sans le reste du paragraphe.
    all.forEach(({ id, l }) => l.parties.flatMap((p) => p.blocs).filter((b) => b.type === 'p').forEach((b) => LeconsCore.highlights(b.texte).forEach((h) => {
        const s = LeconsCore.plainText(h);
        assert.doesNotMatch(s, /^(Ils?|Elles?|Celui|Celle|Ceux|Cela|Ceci|Leurs?|Lui|Il y (en|a) aussi)\s(?!y a un )/, `${id} : « ${s} »`);
        assert.match(s, /[.!?]$/, `${id} : phrase incomplète, « ${s} »`);
    })));
});

test('typographie : ni apostrophe droite, ni guillemets droits, ni tiret long', () => {
    all.forEach(({ id }) => {
        const texts = [];
        (function walk(v, k) {
            if (['id', 'src', 'evenements', 'type', 'couleur'].includes(k)) return;
            if (typeof v === 'string') texts.push(v);
            else if (v && typeof v === 'object') Object.entries(v).forEach(([a, b]) => walk(b, Array.isArray(v) ? k : a));
        }(all.find((x) => x.id === id).l, ''));
        texts.forEach((s) => assert.doesNotMatch(s, /['"—]| [?!:;]/, `${id} : ${s.slice(0, 80)}`));
    });
});

test('les bonnes réponses du quiz ne sont pas toujours à la même place', () => {
    all.forEach(({ id, l }) => assert.ok(new Set(l.quiz.map((q) => q.bonne)).size > 1, id));
});

test('les cartes : couverture, essentiel de chaque partie, chaque mot une fois, quiz, fin', () => {
    all.forEach(({ id, l }) => {
        const c = LeconsCore.cartes(l);
        const n = (t) => c.filter((x) => x.type === t).length;
        assert.equal(c[0].type, 'couverture');
        assert.equal(c[c.length - 1].type, 'fin');
        assert.equal(n('essentiel'), l.parties.length, id);
        assert.equal(n('mot'), Object.keys(l.mots).length, id);
        assert.equal(n('repere'), l.reperes.length);
        assert.equal(n('quiz'), l.quiz.length);
    });
});

test('validate repère les fautes de forme', () => {
    const bad = JSON.parse(JSON.stringify(all[0].l));
    bad.parties[0].blocs[0].texte = 'Un ==surlignage jamais fermé et un [[mot|inconnu]].';
    bad.quiz[0].bonne = 9;
    bad.parties[1].blocs.push({ type: 'surprise' });
    const errors = LeconsCore.validate(bad, new Set()).join('\n');
    ['surlignage non fermé', 'mot sans définition : inconnu', 'question 0 incomplète', 'type inconnu surprise', 'événement introuvable'].forEach((e) => assert.ok(errors.includes(e), e));
    assert.deepEqual(LeconsCore.validate(null), ['pas un objet']);
});

test('chaque leçon a un identifiant unique, toutes classes confondues : il sert à l\'ouvrir et à la marquer comme lue', () => {
    const ids = construire().lecons.map((l) => l.id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('byTheme, forEvent et next suivent l\'ordre du programme', () => {
    const cat = construire().lecons;
    assert.equal(LeconsCore.byTheme(cat, '5e', 'histoire').length, 3);
    assert.equal(LeconsCore.byTheme(cat, '5e', 'geographie').length, 3);
    assert.deepEqual(['histoire', 'geographie', 'emc'].map((m) => LeconsCore.byTheme(cat, '4e', m).reduce((n, g) => n + g.lecons.length, 0)), [10, 7, 3]);
    assert.deepEqual(['histoire', 'geographie', 'emc'].map((m) => LeconsCore.byTheme(cat, '3e', m).reduce((n, g) => n + g.lecons.length, 0)), [11, 7, 3]);
    assert.deepEqual(['histoire', 'geographie', 'emc'].map((m) => LeconsCore.byTheme(cat, '6e', m).reduce((n, g) => n + g.lecons.length, 0)), [10, 8, 3]);
    assert.deepEqual(['histoire', 'geographie', 'emc'].map((m) => LeconsCore.byTheme(cat, '2de', m).reduce((n, g) => n + g.lecons.length, 0)), [13, 10, 3]);
    assert.deepEqual(['histoire', 'geographie', 'emc'].map((m) => LeconsCore.byTheme(cat, '1re', m).reduce((n, g) => n + g.lecons.length, 0)), [12, 12, 4]);
    assert.deepEqual(['histoire', 'geographie', 'emc'].map((m) => LeconsCore.byTheme(cat, 'Tle', m).reduce((n, g) => n + g.lecons.length, 0)), [19, 11, 4]);
    assert.deepEqual(LeconsCore.byTheme(cat, 'HGGSP-1re', 'hggsp').map((g) => g.lecons.length), [4, 4, 4, 4, 4]);
    assert.deepEqual(LeconsCore.byTheme(cat, 'HGGSP-Tle', 'hggsp').map((g) => g.lecons.length), [4, 4, 4, 4, 4, 4]);
    assert.equal(LeconsCore.next(cat, 'byzance-carolingiens').id, 'islam-bagdad');
    assert.equal(LeconsCore.next(cat, 'roi-absolu'), null, 'la leçon suivante reste dans la même matière');
    assert.deepEqual(LeconsCore.forEvent(cat, ['5e_7']).map((l) => l.id), ['byzance-carolingiens']);
});

test('tous les événements de 6e, de 5e, de 4e, de 3e, de 2de, de 1re et de Terminale sont dans au moins une leçon d\'histoire', () => {
    const cat = construire().lecons;
    for (let i = 1; i <= 30; i++) assert.ok(LeconsCore.forEvent(cat, ['6e_' + i]).length, '6e_' + i);
    for (let i = 1; i <= 36; i++) assert.ok(LeconsCore.forEvent(cat, ['5e_' + i]).length, '5e_' + i);
    for (let i = 1; i <= 40; i++) assert.ok(LeconsCore.forEvent(cat, ['4e_' + i]).length, '4e_' + i);
    for (let i = 1; i <= 49; i++) if (i !== 26) assert.ok(LeconsCore.forEvent(cat, ['3e_' + i]).length, '3e_' + i); // 3e_26 n'existe pas
    Object.entries({ sp: 12, s1: 19, s2: 18, s3: 16, s4: 17, p1: 15, p2: 16, p3: 18, p4: 17, t1: 23, t2: 21, t3: 16, t4: 18 }).forEach(([p, n]) => { for (let i = 1; i <= n; i++) if (p + i !== 't118') assert.ok(LeconsCore.forEvent(cat, [p + '_' + i]).length, p + '_' + i); });
});

test('tous les événements de la spécialité HGGSP sont dans au moins une de ses leçons', () => {
    const cat = construire().lecons.filter((l) => l.matiere === 'hggsp');
    Object.entries({ hgp1: 18, hgp2: 20, hgp3: 20, hgp4: 17, hgp5: 15, hgt1: 18, hgt2: 22, hgt3: 21, hgt4: 16, hgt5: 18, hgt6: 18 }).forEach(([p, n]) => { for (let i = 1; i <= n; i++) assert.ok(LeconsCore.forEvent(cat, [p + '_' + i]).length, p + '_' + i); });
});

test('la progression des leçons est synchronisée, et effacée avec le reste', () => {
    const storage = read('js/storage.js');
    assert.match(storage, /const SYNC_KEYS = \[[^\]]*LECONS_KEY/);
    assert.match(storage, /removeItem\(LECONS_KEY\)/);
});
