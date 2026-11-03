// Mini-jeux du cours (js/minigamesCore.js) : siècles en chiffres romains et calendrier de l'Avent historique. Pur, sans navigateur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/minigamesCore.js');
const A = require('../js/adventContent.js');
const H = require('../js/halloweenContent.js');
const AF = require('../js/aprilFoolContent.js');
const CN = require('../js/chineseNewYearContent.js');

const root = path.resolve(__dirname, '..');
const ui = JSON.parse(fs.readFileSync(path.join(root, 'ui', 'fr.json'), 'utf8'));

function seeded(seed) {
    let s = seed;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// --- Chiffres romains et siècles ---------------------------------------------------------------------------
test('chiffres romains : lecture et écriture, dont la soustraction (IX, XIV, XL, MCMXCIV)', () => {
    [[4, 'IV'], [9, 'IX'], [14, 'XIV'], [19, 'XIX'], [24, 'XXIV'], [40, 'XL'], [44, 'XLIV'], [1994, 'MCMXCIV'], [2026, 'MMXXVI']].forEach(([n, r]) => {
        assert.equal(M.toRoman(n), r);
        assert.equal(M.fromRoman(r), n);
    });
});

test('siècles : 1900 et 2000 sont les derniers de leur siècle, 1789 est du XVIIIe, 1 à 100 forment le Ier', () => {
    const name = (y) => M.centuryName(M.centuryOf(y));
    assert.equal(name(1789), 'XVIIIe siècle');
    assert.equal(name(1900), 'XIXe siècle');
    assert.equal(name(1901), 'XXe siècle');
    assert.equal(name(2000), 'XXe siècle');
    assert.equal(name(2001), 'XXIe siècle');
    assert.equal(name(1), 'Ier siècle');
    assert.equal(name(100), 'Ier siècle');
    assert.equal(name(101), 'IIe siècle');
    assert.equal(name(476), 'Ve siècle');
    assert.equal(name(1000), 'Xe siècle');
});

test('siècles avant J.-C. : 44 av. J.-C. et 100 av. J.-C. sont du Ier ; 753 av. J.-C. du VIIIe ; on compte à rebours', () => {
    const name = (y) => M.centuryName(M.centuryOf(y));
    assert.equal(name(-44), 'Ier siècle av. J.-C.');
    assert.equal(name(-1), 'Ier siècle av. J.-C.');
    assert.equal(name(-100), 'Ier siècle av. J.-C.');
    assert.equal(name(-101), 'IIe siècle av. J.-C.');
    assert.equal(name(-753), 'VIIIe siècle av. J.-C.');
    assert.equal(M.centurySpan({ n: 18, bc: false }), '1701 à 1800');
    assert.equal(M.centurySpan({ n: 3, bc: true }), '300 à 201 av. J.-C.');
    assert.equal(M.centurySpan({ n: 1, bc: true }), '100 à 1 av. J.-C.');
    // Le Ve siècle av. J.-C. précède le IVe, et tous précèdent le Ier siècle de notre ère.
    assert.ok(M.centuryRank({ n: 5, bc: true }) < M.centuryRank({ n: 4, bc: true }));
    assert.ok(M.centuryRank({ n: 1, bc: true }) < M.centuryRank({ n: 1, bc: false }));
});

test('une partie : dix questions, quatre sortes, jamais de doublon, une seule bonne réponse parmi quatre options distinctes', () => {
    for (let seed = 1; seed <= 25; seed++) {
        const g = M.createRoman(seeded(seed));
        assert.equal(g.questions.length, 10, `graine ${seed}`);
        assert.deepEqual(g.questions.map((q) => q.type), M.ROMAN_PLAN);
        g.questions.forEach((q) => {
            if (q.type === 'order') {
                assert.equal(q.items.length, 4);
                assert.equal(new Set(q.items.map((i) => i.name)).size, 4);
                return;
            }
            assert.equal(q.options.length, 4, `${q.type}`);
            assert.equal(new Set(q.options).size, 4, `${q.type} : options distinctes`);
            assert.ok(q.answer >= 0 && q.answer < 4);
            assert.ok(q.explain.length > 20);
        });
    }
});

test('les réponses sont justes : chaque question à choix a pour bonne option la vraie valeur', () => {
    for (let seed = 1; seed <= 40; seed++) {
        M.createRoman(seeded(seed)).questions.forEach((q) => {
            if (q.type === 'numeral') assert.equal(Number(q.options[q.answer]), M.fromRoman(q.roman));
            if (q.type === 'which') assert.equal(q.options[q.answer], M.centuryName(M.centuryOf(q.year)));
            if (q.type === 'span') {
                const label = q.label;
                const n = M.fromRoman(label.split(/e|er/)[0]);
                const bc = /av\. J\.-C\./.test(label);
                assert.equal(q.options[q.answer], M.centurySpan({ n, bc }), label);
            }
        });
    }
});

test('le piège classique est proposé : XVIIIe siècle = 1701 à 1800, jamais seul avec 1700 à 1799 écarté', () => {
    let seen = false;
    for (let seed = 1; seed <= 200 && !seen; seed++) {
        M.createRoman(seeded(seed)).questions.filter((q) => q.type === 'span' && q.label === 'XVIIIe siècle').forEach((q) => {
            assert.equal(q.options[q.answer], '1701 à 1800');
            assert.ok(q.options.includes('1700 à 1799'), 'le décalage d\'une année est dans les options');
            seen = true;
        });
    }
    assert.ok(seen);
});

test('choix : 100 points pour une bonne réponse, une question résolue ne se rejoue pas', () => {
    const g = M.createRoman(seeded(3));
    const q = M.romanQuestion(g);
    assert.deepEqual(M.romanAnswer(g, 9), [], 'option inexistante');
    assert.deepEqual(M.romanAnswer(g, q.answer), ['right']);
    assert.equal(g.score, 100);
    assert.deepEqual(M.romanAnswer(g, q.answer), []);
    assert.deepEqual(M.romanNext(g), ['next']);
    const q2 = M.romanQuestion(g);
    assert.deepEqual(M.romanAnswer(g, (q2.answer + 1) % 4), ['wrong']);
    assert.equal(g.score, 100);
});

test('ordre : on touche les siècles du plus ancien au plus récent ; une erreur coûte 25 points', () => {
    const g = M.createRoman(seeded(5));
    while (M.romanQuestion(g).type !== 'order') {
        const q = M.romanQuestion(g);
        M.romanAnswer(g, q.answer);
        M.romanNext(g);
    }
    const q = M.romanQuestion(g);
    assert.deepEqual(M.romanAnswer(g, 0), [], 'une question d\'ordre ne se répond pas par choix');
    // Le mauvais d'abord : le dernier de l'ordre attendu.
    const wrongFirst = q.order[q.order.length - 1];
    assert.deepEqual(M.romanTap(g, wrongFirst), ['miss']);
    assert.equal(g.errors, 1);
    let last = [];
    q.order.forEach((item) => { last = M.romanTap(g, item); });
    assert.deepEqual(last, ['ok', 'done']);
    assert.equal(g.resolved, 'wrong');
    assert.equal(g.results[g.results.length - 1].points, 75);
    assert.deepEqual(M.romanTap(g, 0), []);
    // Parfait : 100.
    M.romanNext(g);
    while (M.romanQuestion(g).type !== 'order') { const x = M.romanQuestion(g); M.romanAnswer(g, x.answer); M.romanNext(g); }
    const q2 = M.romanQuestion(g);
    q2.order.forEach((item) => M.romanTap(g, item));
    assert.equal(g.results[g.results.length - 1].points, 100);
    assert.equal(g.resolved, 'right');
});

test('ordre : avant J.-C., le siècle le plus grand est le plus ancien', () => {
    for (let seed = 1; seed <= 60; seed++) {
        M.createRoman(seeded(seed)).questions.filter((q) => q.type === 'order').forEach((q) => {
            const ranks = q.order.map((i) => q.items[i].rank);
            assert.deepEqual(ranks, ranks.slice().sort((a, b) => a - b));
            assert.ok(q.items.some((i) => i.rank < 0), 'au moins un siècle avant J.-C. : c\'est là qu\'on se trompe');
        });
    }
});

test('dix bonnes réponses : 1000 points, la partie se termine', () => {
    const g = M.createRoman(seeded(11));
    let last = [];
    while (!g.over) {
        const q = M.romanQuestion(g);
        if (q.type === 'order') q.order.forEach((i) => M.romanTap(g, i));
        else M.romanAnswer(g, q.answer);
        last = M.romanNext(g);
    }
    assert.deepEqual(last, ['done']);
    assert.equal(g.score, 1000);
    assert.equal(g.found, 10);
    assert.deepEqual(M.romanNext(g), []);
});

// --- Calendrier de l'Avent ---------------------------------------------------------------------------------
test('Avent : une case par jour de décembre, un titre qui ne donne pas l\'année, une explication qui la dit', () => {
    assert.equal(A.DAYS.length, 31);
    A.DAYS.forEach((d, i) => {
        assert.equal(d.day, i + 1);
        assert.ok(d.icon && d.title && d.explain.length > 40, String(d.day));
        assert.ok(Number.isInteger(d.year) && d.year > 0 && d.year <= 2026, String(d.day));
        assert.ok(!d.title.includes(String(d.year)), `${d.day} : le titre donne l'année`);
        assert.ok(d.explain.includes(String(d.year)) || d.day === 25, `${d.day} : l'explication cite l'année ${d.year}`);
    });
    assert.equal(new Set(A.DAYS.map((d) => d.icon)).size, 31, 'un emoji par jour : c\'est lui que l\'on voit sur le menu');
    assert.equal(new Set(A.DAYS.map((d) => d.title)).size, 31);
});

test('Avent : le jour de décembre, et l\'ouverture des cases (seulement en décembre, du jour même en avant : on rattrape, on ne devance pas)', () => {
    assert.equal(M.adventToday(new Date(2026, 11, 12)), 12);
    assert.equal(M.adventToday(new Date(2026, 10, 30)), null);
    assert.equal(M.adventToday(new Date(2027, 0, 1)), null);
    const dec12 = new Date(2026, 11, 12);
    assert.equal(M.ADVENT_CATCH_UP, true);
    assert.ok(M.adventOpen(1, dec12) && M.adventOpen(11, dec12) && M.adventOpen(12, dec12), 'les cases passées se rattrapent');
    assert.ok(!M.adventOpen(13, dec12) && !M.adventOpen(31, dec12), 'jamais les futures');
    ['2026-11-30', '2026-07-04', '2027-01-01', '2026-11-01'].forEach((day) => {
        const [y, m, d] = day.split('-').map(Number);
        for (let c = 1; c <= 31; c++) assert.ok(!M.adventOpen(c, new Date(y, m - 1, d)), `hors décembre, la case ${c} reste fermée (${day})`);
    });
    assert.ok(M.adventOpen(30, new Date(2026, 11, 31)) && M.adventOpen(31, new Date(2026, 11, 31)));
    // Sans rattrapage : la case du jour seulement.
    assert.ok(M.adventOpen(12, dec12, false));
    assert.ok(!M.adventOpen(1, dec12, false) && !M.adventOpen(11, dec12, false) && !M.adventOpen(13, dec12, false));
    assert.ok(!M.adventOpen(1, new Date(2026, 6, 4), true));
});

test('Avent : sans rattrapage, une case dont le jour est passé sans qu\'on l\'ait ouverte est manquée ; avec, elle ne l\'est jamais', () => {
    const dec12 = new Date(2026, 11, 12);
    let p = M.adventRecord(null, 2026, 11, false);
    assert.equal(M.adventMissed(10, dec12, p, 2026, false), true);
    assert.equal(M.adventMissed(11, dec12, p, 2026, false), false, 'ouverte (même ratée) : pas manquée');
    assert.equal(M.adventMissed(12, dec12, p, 2026, false), false, 'c\'est son jour');
    assert.equal(M.adventMissed(13, dec12, p, 2026, false), false, 'son jour n\'est pas venu');
    assert.equal(M.adventMissed(10, dec12, p, 2025, false), true, 'une autre année ne compte pas');
    assert.equal(M.adventMissed(10, new Date(2026, 6, 4), p, 2026, false), false, 'hors décembre : rien n\'est manqué');
    assert.equal(M.adventMissed(10, dec12, p, 2026), false, 'par défaut (rattrapage), elle est encore à ouvrir');
});

test('Avent : les cadeaux — Père Noël (cases 1 à 25) et fêtard (cases 1 à 31)', () => {
    assert.deepEqual(M.ADVENT_GIFTS.map((g) => [g.id, g.through, g.costume]), [['noel', 25, 'costume-noel'], ['fete', 31, 'costume-fete']]);
    const open = (upTo, skip) => {
        let p = null;
        for (let d = 1; d <= upTo; d++) if (d !== skip) p = M.adventRecord(p, 2026, d, d % 3 === 0);
        return p;
    };
    // Tout ouvert jusqu'au 24 : le Père Noël n'est pas encore gagné, il se gagne en ouvrant la case du 25.
    let g = M.adventGifts(open(24), 2026, new Date(2026, 11, 25));
    assert.deepEqual(g.map((x) => [x.id, x.done, x.earned, x.lost]), [['noel', 24, false, false], ['fete', 24, false, false]]);
    g = M.adventGifts(open(25), 2026, new Date(2026, 11, 25));
    assert.deepEqual(g.map((x) => [x.earned, x.lost]), [[true, false], [false, false]], 'les réponses ratées comptent : il suffit d\'avoir joué');
    g = M.adventGifts(open(31), 2026, new Date(2026, 11, 31));
    assert.ok(g[0].earned && g[1].earned);
    // Avec rattrapage, une case oubliée n'est pas perdue : il reste à l'ouvrir, et le cadeau vient alors.
    g = M.adventGifts(open(25, 7), 2026, new Date(2026, 11, 25));
    assert.deepEqual(g.map((x) => [x.done, x.earned, x.lost]), [[24, false, false], [24, false, false]]);
    // Sans rattrapage, elle est perdue pour cette année ; la case 28 oubliée ne touche que le fêtard.
    g = M.adventGifts(open(25, 7), 2026, new Date(2026, 11, 25), false);
    assert.deepEqual(g.map((x) => [x.done, x.earned, x.lost]), [[24, false, true], [24, false, true]]);
    g = M.adventGifts(open(31, 28), 2026, new Date(2026, 11, 31), false);
    assert.deepEqual(g.map((x) => [x.earned, x.lost]), [[true, false], [false, true]]);
    // Une autre année n'hérite de rien.
    assert.deepEqual(M.adventGifts(open(31), 2027, new Date(2027, 11, 1)).map((x) => x.done), [0, 0]);
});

test('Avent : quatre années distinctes dont la bonne, toujours les mêmes pour une case, aucune dans le futur', () => {
    for (let day = 1; day <= 31; day++) {
        const q = M.adventQuestion(day, 2026);
        assert.equal(q.options.length, 4, `case ${day}`);
        assert.equal(new Set(q.options).size, 4, `case ${day}`);
        assert.ok(q.options.includes(q.answer));
        assert.equal(q.answer, A.DAYS[day - 1].year);
        q.options.forEach((y) => assert.ok(y > 0 && y <= 2026, `case ${day} : ${y}`));
        assert.deepEqual(M.adventQuestion(day, 2026).options, q.options, 'stable d\'une ouverture à l\'autre');
    }
});

test('Avent : la progression garde la première réponse, par année civile', () => {
    let p = M.adventRecord(null, 2026, 12, true);
    p = M.adventRecord(p, 2026, 13, false);
    p = M.adventRecord(p, 2026, 12, false);
    assert.deepEqual(M.adventCounts(p, 2026), { opened: 2, right: 1 });
    assert.deepEqual(M.adventCounts(p, 2027), { opened: 0, right: 0 });
    p = M.adventRecord(p, 2027, 1, true);
    assert.deepEqual(M.adventCounts(p, 2027), { opened: 1, right: 1 });
    assert.deepEqual(M.normalizeAdvent('n\'importe quoi'), {});
    assert.deepEqual(M.normalizeAdvent({ abc: { 1: true }, 2026: { 0: true, 32: true, 5: 'oui', 6: false } }), { 2026: { 6: false } });
});

test('Halloween : dix questions à quatre propositions dont une bonne, sans doublon, avec une explication', () => {
    assert.equal(H.QUESTIONS.length, 10);
    assert.equal(M.HALLOWEEN_TOTAL, 10);
    H.QUESTIONS.forEach((q, i) => {
        assert.equal(q.options.length, 4, `question ${i + 1}`);
        assert.equal(new Set(q.options).size, 4, `question ${i + 1} : propositions distinctes`);
        assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `question ${i + 1}`);
        assert.ok(q.q.endsWith('?') && q.explain.length > 60, `question ${i + 1}`);
    });
    assert.equal(new Set(H.QUESTIONS.map((q) => q.q)).size, 10);
});

test('Halloween : le quiz ne s\'ouvre que le 31 octobre', () => {
    assert.ok(M.halloweenOpen(new Date(2026, 9, 31)));
    assert.ok(M.halloweenOpen(new Date(2027, 9, 31, 23, 59)));
    [[2026, 9, 30], [2026, 10, 1], [2026, 11, 31], [2026, 0, 31], [2026, 6, 4], [2026, 11, 25]].forEach(([y, m, d]) => {
        assert.ok(!M.halloweenOpen(new Date(y, m, d)), `${y}-${m + 1}-${d}`);
    });
});

test('Halloween : une partie mêle les questions et les propositions, et la bonne réponse suit le mélange', () => {
    const seeded = (seed) => { let x = seed; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; };
    const orders = new Set();
    const places = new Set();
    for (let seed = 1; seed <= 30; seed++) {
        const g = M.createHalloween(seeded(seed));
        assert.equal(g.questions.length, 10);
        assert.deepEqual(g.questions.map((q) => q.text).sort(), H.QUESTIONS.map((q) => q.q).sort(), 'les dix questions, une seule fois chacune');
        orders.add(g.questions.map((q) => q.text).join('|'));
        g.questions.forEach((q) => {
            const original = H.QUESTIONS.find((o) => o.q === q.text);
            assert.equal(q.options[q.answer], original.options[original.answer], 'la bonne réponse reste la bonne');
            assert.deepEqual(q.options.slice().sort(), original.options.slice().sort());
            places.add(q.answer);
        });
    }
    assert.ok(orders.size > 20, 'l\'ordre change d\'une partie à l\'autre');
    assert.equal(places.size, 4, 'la bonne réponse change de place');
});

test('Halloween : dix sur dix, et seulement dix sur dix, est parfait ; on peut rejouer autant qu\'on veut', () => {
    const play = (wrongAt) => {
        const g = M.createHalloween();
        for (let i = 0; i < 10; i++) {
            const q = M.halloweenQuestion(g);
            assert.deepEqual(M.halloweenAnswer(g, wrongAt.includes(i) ? (q.answer + 1) % 4 : q.answer), [wrongAt.includes(i) ? 'wrong' : 'right']);
            assert.deepEqual(M.halloweenAnswer(g, q.answer), [], 'une question ne se répond qu\'une fois');
            assert.deepEqual(M.halloweenNext(g), i === 9 ? ['done'] : ['next']);
        }
        return g;
    };
    const perfect = play([]);
    assert.equal(perfect.score, 10);
    assert.ok(M.halloweenPerfect(perfect));
    [[0], [9], [3, 4], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]].forEach((wrong) => {
        const g = play(wrong);
        assert.equal(g.score, 10 - wrong.length);
        assert.ok(!M.halloweenPerfect(g));
    });
    // Pas de « parfait » avant la fin, pas de réponse hors des choix, pas de passage sans réponse.
    const g = M.createHalloween();
    assert.ok(!M.halloweenPerfect(g));
    assert.deepEqual(M.halloweenAnswer(g, 4), []);
    assert.deepEqual(M.halloweenAnswer(g, -1), []);
    assert.deepEqual(M.halloweenNext(g), []);
});

test('Halloween : la progression garde le meilleur score et le nombre de parties, et tolère un stockage altéré', () => {
    let p = M.halloweenRecord(null, 7);
    assert.deepEqual(p, { best: 7, plays: 1 });
    p = M.halloweenRecord(p, 4);
    assert.deepEqual(p, { best: 7, plays: 2 });
    p = M.halloweenRecord(p, 10);
    assert.deepEqual(p, { best: 10, plays: 3 });
    assert.deepEqual(M.normalizeHalloween('n\'importe quoi'), { best: 0, plays: 0 });
    assert.deepEqual(M.normalizeHalloween({ best: 99, plays: -3 }), { best: 10, plays: 0 });
    assert.deepEqual(M.normalizeHalloween({ best: 'x', plays: 2.7 }), { best: 0, plays: 2 });
    assert.deepEqual(M.HALLOWEEN_GIFT, { id: 'sorciere', costume: 'costume-sorciere', icon: '🧙‍♀️' });
});

test('Poisson d\'avril : un contenu cohérent (sujets uniques, quatre noms, années distinctes, assez de choix pour rejouer)', () => {
    const topics = [...AF.TRUE_OR_FALSE.map((q) => q.topic), ...AF.REAL_WAR.map((q) => q.topic)];
    assert.equal(new Set(AF.TRUE_OR_FALSE.map((q) => q.topic)).size, AF.TRUE_OR_FALSE.length);
    assert.equal(new Set(AF.REAL_WAR.map((q) => q.topic)).size, AF.REAL_WAR.length);
    assert.ok(topics.length > 0);
    AF.TRUE_OR_FALSE.forEach((q) => assert.ok(typeof q.real === 'boolean' && q.text.length > 15 && q.explain.length > 60 && /^(Vrai|Faux)/.test(q.explain) && (q.real === q.explain.startsWith('Vrai')), q.topic));
    assert.ok(AF.TRUE_OR_FALSE.filter((q) => q.real).length >= 6 && AF.TRUE_OR_FALSE.filter((q) => !q.real).length >= 6, 'de quoi rejouer');
    AF.REAL_WAR.forEach((w) => {
        assert.equal(w.fakes.length, 3, w.topic);
        assert.equal(new Set([w.answer, ...w.fakes]).size, 4, w.topic);
        assert.ok(w.explain.includes('inventés'), `${w.topic} : l'explication dit que les autres noms sont inventés`);
    });
    assert.ok(AF.REAL_WAR.length >= 4 && AF.ORDER_SETS.length >= 3);
    AF.ORDER_SETS.forEach((set) => {
        assert.equal(set.items.length, 4, set.title);
        const years = set.items.map((i) => i.year);
        assert.equal(new Set(years).size, 4, `${set.title} : années distinctes`);
        assert.deepEqual(years, years.slice().sort((a, b) => a - b), `${set.title} : écrit dans l'ordre chronologique`);
        years.forEach((y) => assert.ok(set.explain.includes(String(y)), `${set.title} : l'explication cite ${y}`));
    });
    // Les listes à classer ne se chevauchent pas, et ne répètent pas un sujet d'un autre défi sans le déclarer.
    const orderTopics = AF.ORDER_SETS.flatMap((s) => s.topics);
    assert.equal(new Set(orderTopics).size, orderTopics.length, 'un sujet dans une seule liste à classer');
});

test('Poisson d\'avril : le jeu ne s\'ouvre que le 1er avril', () => {
    assert.ok(M.aprilfoolOpen(new Date(2026, 3, 1)));
    assert.ok(M.aprilfoolOpen(new Date(2027, 3, 1, 23, 59)));
    [[2026, 2, 31], [2026, 3, 2], [2026, 9, 31], [2026, 11, 25], [2026, 0, 1], [2026, 3, 30]].forEach(([y, m, d]) => assert.ok(!M.aprilfoolOpen(new Date(y, m, d)), `${y}-${m + 1}-${d}`));
});

test('Poisson d\'avril : une partie = 6 vrai/faux (3 vrais, 3 faux), 2 « vraie guerre », 2 listes à classer, sans jamais répéter un sujet', () => {
    const seeded = (seed) => { let x = seed; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; };
    const signatures = new Set();
    for (let seed = 1; seed <= 60; seed++) {
        const g = M.createAprilFool(seeded(seed));
        assert.equal(g.questions.length, 10);
        const by = (type) => g.questions.filter((q) => q.type === type);
        assert.equal(by('tf').length, 6);
        assert.equal(by('tf').filter((q) => q.real).length, 3, 'trois vrais, trois faux');
        assert.equal(by('pick').length, 2);
        assert.equal(by('order').length, 2);
        // Un sujet n'apparaît qu'une fois : ni deux fois le même, ni un « vrai ou faux » sur le sujet d'une liste à classer ou d'une « vraie guerre ».
        const used = [...by('tf').map((q) => q.topic), ...by('pick').map((q) => q.topic),
            ...by('order').flatMap((q) => AF.ORDER_SETS.find((s) => s.title === q.title).topics)];
        assert.equal(new Set(used).size, used.length, `sujets distincts (graine ${seed})`);
        by('pick').forEach((q) => {
            const w = AF.REAL_WAR.find((x) => x.topic === q.topic);
            assert.equal(q.options.length, 4);
            assert.equal(q.options[q.answer], w.answer, 'la bonne réponse suit le mélange');
        });
        by('order').forEach((q) => {
            assert.deepEqual(q.order.map((i) => q.items[i].year), q.order.map((i) => q.items[i].year).slice().sort((a, b) => a - b));
        });
        signatures.add(g.questions.map((q) => q.topic || q.title).join('|'));
    }
    assert.ok(signatures.size > 40, 'les parties diffèrent : on peut rejouer');
});

test('Poisson d\'avril : réponses, classement par touches, erreurs, et dix sur dix seulement est parfait', () => {
    const play = (mistakeAt) => {
        const g = M.createAprilFool();
        for (let i = 0; i < 10; i++) {
            const q = M.aprilfoolQuestion(g);
            const wrong = mistakeAt.includes(i);
            if (q.type === 'order') {
                assert.deepEqual(M.aprilfoolAnswer(g, 0), [], 'un classement ne se répond pas par un choix');
                if (wrong) {
                    const bad = q.order[1]; // le deuxième plus ancien, touché trop tôt
                    assert.deepEqual(M.aprilfoolTap(g, bad), ['miss']);
                    assert.equal(g.errors, 1);
                }
                q.order.forEach((item, k) => assert.deepEqual(M.aprilfoolTap(g, item), k === 3 ? ['ok', 'done'] : ['ok']));
                assert.deepEqual(M.aprilfoolTap(g, q.order[0]), [], 'un classement terminé ne se rejoue pas');
                assert.equal(g.resolved, wrong ? 'wrong' : 'right');
            } else {
                assert.deepEqual(M.aprilfoolTap(g, 0), [], 'on ne classe que les listes à classer');
                const good = q.type === 'tf' ? (q.real ? 0 : 1) : q.answer;
                const choice = wrong ? (q.type === 'tf' ? 1 - good : (good + 1) % 4) : good;
                assert.deepEqual(M.aprilfoolAnswer(g, choice), [wrong ? 'wrong' : 'right']);
                assert.deepEqual(M.aprilfoolAnswer(g, good), [], 'un défi ne se répond qu\'une fois');
            }
            assert.deepEqual(M.aprilfoolNext(g), i === 9 ? ['done'] : ['next']);
        }
        return g;
    };
    const perfect = play([]);
    assert.equal(perfect.score, 10);
    assert.ok(M.aprilfoolPerfect(perfect));
    [[0], [9], [2, 5], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]].forEach((wrong) => {
        const g = play(wrong);
        assert.equal(g.score, 10 - wrong.length);
        assert.ok(!M.aprilfoolPerfect(g));
    });
    const g = M.createAprilFool();
    assert.ok(!M.aprilfoolPerfect(g));
    assert.deepEqual(M.aprilfoolNext(g), [], 'pas de passage sans réponse');
    assert.deepEqual(M.aprilfoolAnswer(g, 9), []);
});

test('Poisson d\'avril : progression (meilleur score, parties) et costume offert', () => {
    assert.equal(M.APRILFOOL_TOTAL, 10);
    let p = M.aprilfoolRecord(null, 8);
    p = M.aprilfoolRecord(p, 5);
    assert.deepEqual(p, { best: 8, plays: 2 });
    assert.deepEqual(M.normalizeAprilFool({ best: 99, plays: 'x' }), { best: 10, plays: 0 });
    assert.deepEqual(M.APRILFOOL_GIFT, { id: 'bouffon', costume: 'costume-bouffon', icon: '🃏' });
});

test('Quiz des fêtes : les fêtes sont classées de la plus proche à la plus lointaine, avec le nombre de jours', () => {
    const order = (y, m, d) => M.fetesOrder(new Date(y, m - 1, d)).map((f) => `${f.id}:${f.days}`);
    // Le 1er novembre : l'Avent dans 30 jours, le Nouvel An chinois (21 janvier) dans 81, le poisson d'avril dans 151, Halloween dans 364.
    assert.deepEqual(order(2026, 11, 1), ['advent:30', 'chinesenewyear:81', 'aprilfool:151', 'halloween:364']);
    // Le jour de fête, la fête est à 0 jour ; une fête de décembre est ouverte tout le mois.
    assert.deepEqual(order(2026, 10, 31), ['halloween:0', 'advent:31', 'chinesenewyear:82', 'aprilfool:152']);
    assert.deepEqual(order(2027, 4, 1), ['aprilfool:0', 'halloween:213', 'advent:244', 'chinesenewyear:295']);
    // Le Nouvel An chinois : ouvert du 21 janvier au 6 mars inclus, la veille à 1 jour, le lendemain repart dans un an.
    assert.deepEqual(order(2026, 1, 20)[0], 'chinesenewyear:1');
    assert.deepEqual(order(2026, 1, 21)[0], 'chinesenewyear:0');
    assert.deepEqual(order(2026, 3, 6)[0], 'chinesenewyear:0');
    assert.deepEqual(order(2026, 3, 7).pop(), 'chinesenewyear:320');
    assert.deepEqual(order(2026, 12, 15).slice(0, 1), ['advent:0']);
    assert.equal(M.fetesOrder(new Date(2026, 11, 15))[0].window, true, 'l\'Avent est une fête de plusieurs jours');
    assert.equal(M.fetesOrder(new Date(2026, 9, 31))[0].window, false);
    // Le lendemain d'une fête, elle repart dans un an (le 29 février 2028, année bissextile, compte dans l'attente d'avril 2027 à avril 2028).
    assert.deepEqual(order(2026, 4, 2).pop(), 'aprilfool:364');
    assert.deepEqual(order(2027, 4, 2).pop(), 'aprilfool:365');
    // L'heure d'été ne décale rien : la veille d'Halloween, avant et après le changement d'heure d'octobre.
    assert.equal(M.feteDaysUntil(M.FETES.find((f) => f.id === 'halloween'), new Date(2026, 9, 24, 23, 30)), 7);
    assert.equal(M.feteDaysUntil(M.FETES.find((f) => f.id === 'halloween'), new Date(2026, 9, 25, 0, 30)), 6);
    // Chaque jour de l'année : un seul ordre cohérent, jamais de nombre négatif, les jours croissent.
    for (let d = new Date(2026, 0, 1); d.getFullYear() === 2026; d.setDate(d.getDate() + 1)) {
        const days = M.fetesOrder(d).map((f) => f.days);
        assert.ok(days.every((n) => n >= 0 && n <= 366), String(d));
        assert.deepEqual(days, days.slice().sort((a, b) => a - b), String(d));
    }
});

test('Quiz des fêtes : les périodes ne se chevauchent jamais, et une seule fête est ouverte chaque jour de l\'année', () => {
    const key = (m, d) => m * 100 + d;
    M.FETES.forEach((f) => {
        assert.ok(f.month >= 0 && f.month <= 11 && f.endMonth >= 0 && f.endMonth <= 11, f.id);
        assert.ok(key(f.endMonth, f.endDay) >= key(f.month, f.day), `${f.id} : la période reste dans la même année`);
    });
    for (let i = 0; i < M.FETES.length; i++) {
        for (let j = i + 1; j < M.FETES.length; j++) {
            const a = M.FETES[i], b = M.FETES[j];
            const apart = key(a.endMonth, a.endDay) < key(b.month, b.day) || key(b.endMonth, b.endDay) < key(a.month, a.day);
            assert.ok(apart, `${a.id} et ${b.id} se chevauchent`);
        }
    }
    // Vérifié jour par jour (année bissextile comprise) : jamais deux fêtes ouvertes ensemble.
    for (let d = new Date(2028, 0, 1); d.getFullYear() === 2028; d.setDate(d.getDate() + 1)) {
        const open = M.fetesOrder(d).filter((f) => f.days === 0);
        assert.ok(open.length <= 1, `${d.toDateString()} : ${open.map((f) => f.id).join(' + ')}`);
    }
});

test('Nouvel An chinois : un contenu cohérent (animaux, sujets uniques, bonnes réponses, rangs)', () => {
    assert.equal(CN.ANIMALS.length, 12);
    assert.deepEqual(CN.ANIMALS.map((a) => a.id), ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig']);
    assert.equal(new Set(CN.ANIMALS.map((a) => a.icon)).size, 12);
    assert.equal(new Set(CN.TRUE_OR_FALSE.map((q) => q.topic)).size, CN.TRUE_OR_FALSE.length);
    CN.TRUE_OR_FALSE.forEach((q) => assert.ok(q.text.length > 20 && q.explain.length > 60 && q.explain.startsWith(q.real ? 'Vrai' : 'Faux'), q.topic));
    assert.ok(CN.TRUE_OR_FALSE.filter((q) => q.real).length >= 4 && CN.TRUE_OR_FALSE.filter((q) => !q.real).length >= 4, 'de quoi rejouer');
    assert.equal(new Set(CN.PICKS.map((q) => q.topic)).size, CN.PICKS.length);
    assert.ok(CN.PICKS.length >= 5);
    CN.PICKS.forEach((q) => {
        assert.equal(q.wrongs.length, 3, q.topic);
        assert.equal(new Set([q.answer, ...q.wrongs]).size, 4, q.topic);
        assert.ok(q.text.endsWith('?') && q.explain.length > 60, q.topic);
    });
    CN.ORDER_SETS.forEach((set) => {
        assert.equal(set.items.length, 4, set.title);
        const ranks = set.items.map((i) => i.rank);
        assert.deepEqual(ranks, [1, 2, 3, 4], `${set.title} : écrit dans le bon ordre`);
    });
});

test('Nouvel An chinois : l\'animal d\'une année chinoise (le cycle de douze ans, 2020 = Rat)', () => {
    const name = (y) => M.zodiacAnimal(y).id;
    assert.equal(name(2020), 'rat');
    assert.equal(name(2024), 'dragon');
    assert.equal(name(2025), 'snake');
    assert.equal(name(2026), 'horse');
    assert.equal(name(2027), 'goat');
    assert.equal(name(1984), 'rat');
    assert.equal(name(1949), 'ox');
    assert.equal(name(1900), 'rat');
    assert.equal(name(1948), 'rat');
    assert.equal(name(2008), 'rat');
    assert.equal(name(2043), 'pig');
    for (let y = 1900; y <= 2100; y++) assert.equal(name(y), name(y + 12), String(y));
});

test('Nouvel An chinois : le jeu est ouvert du 21 janvier au 6 mars inclus', () => {
    [[2026, 0, 21], [2026, 1, 1], [2026, 1, 17], [2026, 1, 28], [2026, 2, 1], [2026, 2, 6], [2028, 1, 29], [2028, 2, 6]].forEach(([y, m, d]) => assert.ok(M.chinesenewyearOpen(new Date(y, m, d)), `${y}-${m + 1}-${d}`));
    [[2026, 0, 20], [2026, 2, 7], [2026, 0, 1], [2026, 3, 1], [2026, 9, 31], [2026, 11, 25]].forEach(([y, m, d]) => assert.ok(!M.chinesenewyearOpen(new Date(y, m, d)), `${y}-${m + 1}-${d}`));
});

test('Nouvel An chinois : la période couvre toujours la fête entière, du Nouvel An à la fête des Lanternes (15 jours)', () => {
    // Dates du Nouvel An chinois de 2024 à 2040 (la plus précoce : 23 janvier 2031, la plus tardive : 19 février 2034).
    const dates = [[2024, 2, 10], [2025, 1, 29], [2026, 2, 17], [2027, 2, 6], [2028, 1, 26], [2029, 2, 13], [2030, 2, 3], [2031, 1, 23], [2032, 2, 11],
        [2033, 1, 31], [2034, 2, 19], [2035, 2, 8], [2036, 1, 28], [2037, 2, 15], [2038, 2, 4], [2039, 1, 24], [2040, 2, 12]];
    dates.forEach(([year, month, day]) => {
        for (let k = 0; k < 15; k++) {
            const d = new Date(year, month - 1, day + k);
            assert.ok(M.chinesenewyearOpen(d), `${year} : le jour ${k + 1} de la fête (${d.toDateString()}) est dans la période`);
        }
    });
    // Au plus tôt le 21 janvier, au plus tard le 20 février : même ces extrêmes (non atteints entre 2024 et 2040) tiennent dans la période.
    [[1, 21], [2, 20]].forEach(([m, d]) => { for (let k = 0; k < 15; k++) assert.ok(M.chinesenewyearOpen(new Date(2029, m - 1, d + k)), `${m}/${d} + ${k}`); });
});

test('Nouvel An chinois : une partie = 4 vrai/faux (2 + 2), 2 choix, 2 « quel animal ? » calculés, 2 classements, sans sujet répété', () => {
    const seeded = (seed) => { let x = seed; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; };
    const signatures = new Set();
    for (let seed = 1; seed <= 80; seed++) {
        const g = M.createChineseNewYear(seeded(seed));
        assert.equal(g.questions.length, 10);
        assert.equal(M.CNY_TOTAL, 10);
        const by = (type) => g.questions.filter((q) => q.type === type);
        assert.equal(by('tf').length, 4);
        assert.equal(by('tf').filter((q) => q.real).length, 2, 'deux vrais, deux faux');
        assert.equal(by('order').length, 2);
        assert.equal(by('pick').length, 4, '2 choix + 2 animaux d\'une année');
        const zodiac = by('pick').filter((q) => q.topic.startsWith('zodiac-'));
        assert.equal(zodiac.length, 2);
        assert.equal(new Set(zodiac.map((q) => q.topic)).size, 2, 'deux animaux différents');
        zodiac.forEach((q) => {
            const year = Number(q.text.match(/\b(\d{4})\b/)[1]);
            assert.ok(year >= 1948 && year <= 2023, String(year));
            assert.equal(q.options.length, 4);
            assert.equal(new Set(q.options).size, 4);
            assert.ok(q.options[q.answer].endsWith(M.zodiacAnimal(year).name), `${year} : la bonne réponse suit le cycle`);
            assert.ok(q.explain.startsWith(M.zodiacAnimal(year).name));
        });
        by('pick').filter((q) => !q.topic.startsWith('zodiac-')).forEach((q) => {
            const original = CN.PICKS.find((x) => x.topic === q.topic);
            assert.equal(q.options[q.answer], original.answer, 'la bonne réponse suit le mélange');
        });
        by('order').forEach((q) => {
            assert.equal(q.items.length, 4);
            assert.deepEqual(q.order.map((i) => q.items[i].rank), q.order.map((i) => q.items[i].rank).slice().sort((a, b) => a - b));
            assert.ok(!q.showYears, 'les rangs ne sont pas des années');
        });
        // Un sujet n'apparaît qu'une fois : jamais deux défis sur le même thème, jamais la course (premier = rat) à la fois classée et demandée.
        const topics = [...by('tf').map((q) => q.topic), ...by('pick').map((q) => q.topic)];
        assert.equal(new Set(topics).size, topics.length, `sujets distincts (graine ${seed})`);
        assert.ok(!topics.includes('race'), 'la question « premier à la course » ne sort pas quand la course est à classer');
        assert.ok(!topics.includes('lantern') || !by('order').some((q) => /Lanternes/.test(q.items.map((i) => i.name).join())), 'la fête des Lanternes n\'est pas demandée si elle est dans le classement des étapes');
        signatures.add(g.questions.map((q) => q.topic || q.title).join('|'));
    }
    assert.ok(signatures.size > 50, 'les parties diffèrent : on peut rejouer');
});

test('Nouvel An chinois : on joue avec le moteur commun, dix sur dix seulement est parfait', () => {
    const play = (mistakeAt) => {
        const g = M.createChineseNewYear();
        for (let i = 0; i < 10; i++) {
            const q = M.mixedQuestion(g);
            const wrong = mistakeAt.includes(i);
            if (q.type === 'order') {
                if (wrong) assert.deepEqual(M.mixedTap(g, q.order[1]), ['miss']);
                q.order.forEach((item) => M.mixedTap(g, item));
            } else {
                const good = q.type === 'tf' ? (q.real ? 0 : 1) : q.answer;
                M.mixedAnswer(g, wrong ? (q.type === 'tf' ? 1 - good : (good + 1) % 4) : good);
            }
            assert.equal(g.resolved, wrong ? 'wrong' : 'right');
            M.mixedNext(g);
        }
        return g;
    };
    assert.ok(M.mixedPerfect(play([])));
    [[0], [9], [3, 7]].forEach((wrong) => { const g = play(wrong); assert.equal(g.score, 10 - wrong.length); assert.ok(!M.mixedPerfect(g)); });
    let p = M.chinesenewyearRecord(null, 7);
    p = M.chinesenewyearRecord(p, 4);
    assert.deepEqual(p, { best: 7, plays: 2 });
    assert.deepEqual(M.CNY_GIFT, { id: 'chinois', costume: 'costume-chinois', icon: '🧧' });
});

test('textes, scripts et écrans des mini-jeux', () => {
    const need = {
        roman: ['title', 'desc', 'entry', 'status', 'ask_numeral', 'ask_span', 'ask_which', 'ask_order', 'right', 'wrong', 'order_done', 'order_errors', 'order_miss', 'next', 'finish', 'found'],
        mixed: ['status', 'kind_tf', 'kind_pick', 'kind_order', 'tf_true', 'tf_false', 'right', 'wrong', 'order_done', 'order_errors', 'order_miss', 'next', 'finish', 'result'],
        aprilfool: ['title', 'desc', 'not_yet', 'closed', 'best', 'ask_pick', 'retry', 'perfect_won', 'perfect_owned', 'gift_won'],
        chinesenewyear: ['title', 'desc', 'not_yet', 'closed', 'best', 'retry', 'perfect_won', 'perfect_owned', 'gift_won'],
        halloween: ['title', 'desc', 'not_yet', 'closed', 'best', 'status', 'right', 'wrong', 'next', 'finish', 'result', 'retry', 'perfect_won', 'perfect_owned', 'gift_won'],
        advent: ['title', 'desc', 'grid_aria', 'rule_december', 'not_yet', 'missed', 'day_closed', 'gift_progress', 'gift_earned', 'gift_lost', 'gift_won', 'status', 'case_title', 'question', 'locked', 'right', 'wrong', 'answer', 'closed', 'home_kicker', 'home_countdown', 'home_christmas', 'home_after', 'home_open', 'home_done']
    };
    Object.keys(need).forEach((g) => need[g].forEach((k) => assert.ok(ui[g] && ui[g][k], `${g}.${k}`)));
    assert.ok(ui.arcade.advent_progress && ui.arcade.advent_closed);
    assert.ok(ui.fetes.title && ui.fetes.desc && ['name_aprilfool', 'name_halloween', 'name_advent', 'name_chinesenewyear', 'next', 'next_tomorrow', 'today', 'now'].every((k) => ui.fetes[k]) && ui.rewards.costumes.sorciere && ui.rewards.costumes.bouffon && ui.rewards.costumes.chinois);
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
    ['js/adventContent.js', 'js/halloweenContent.js', 'js/aprilFoolContent.js', 'js/chineseNewYearContent.js', 'js/minigamesCore.js', 'js/app/minigames.js', 'js/app/halloween.js', 'js/app/mixedgame.js', 'js/app/aprilfool.js', 'js/app/chinesenewyear.js'].forEach((f) => {
        assert.ok(html.includes(`<script src="${f}">`), f + ' dans index.html');
        assert.ok(sw.includes(`'./${f}'`), f + ' dans sw.js');
    });
    ['screen-roman', 'screen-advent', 'screen-halloween', 'screen-aprilfool', 'screen-chinesenewyear', 'screen-fetes'].forEach((id) => assert.ok(html.includes(`id="${id}"`), id));
});
