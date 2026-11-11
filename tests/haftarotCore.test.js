const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../js/haftarotCore.js');

const root = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const data = read('data/torah/haftarot.json');
const calendar = read('data/torah/calendar.json');
const parashot = read('data/torah/parashot.json').parashot;
const loaded = {};
const book = id => loaded[id] || (loaded[id] = read('data/tanakh/' + id + '.json'));

// Chaque référence de chaque haftara existe dans les livres : chapitre et versets compris.
function allRefs() {
    const out = [];
    const add = (where, e) => { if (!e) return; out.push([where + ' (a)', e.a]); if (e.s) out.push([where + ' (s)', e.s]); };
    Object.keys(data.regular).forEach(k => add('paracha ' + k, data.regular[k]));
    Object.keys(data.combined).forEach(k => add('semaine ' + k, data.combined[k]));
    Object.keys(data.sabbaths).forEach(k => add('shabbat ' + k, data.sabbaths[k]));
    return out;
}

test('haftarot : chaque référence existe dans le livre (chapitres et versets) ; un seul livre sauf un cas séfarade', () => {
    allRefs().forEach(([where, refs]) => {
        assert.ok(H.groupByBook(refs).length >= 1 && H.groupByBook(refs).length <= 2, where + ' : livres inconnus');
        refs.forEach(ref => {
            const p = H.parseRef(ref);
            assert.ok(p, where + ' ' + ref);
            const b = book(p.id);
            const partFirst = p.part ? b.parts.find(x => x.fr === p.part).first : 0;
            const lengths = b.chapters.map(c => c.length);
            const seg = H.segments(ref, partFirst, lengths);
            assert.ok(seg.length >= 1, where);
            seg.forEach(s => {
                assert.ok(b.chapters[s.c], where + ' : chapitre absent ' + ref);
                assert.ok(s.from >= 0 && s.to <= b.chapters[s.c].length && s.to > s.from, where + ' : versets hors du chapitre ' + ref.join(' '));
            });
            // Le chapitre suivant la partie ne doit pas être dépassé (Osée 14 ne passe pas dans Joël).
            if (p.part) {
                const next = b.parts.find(x => x.first > partFirst);
                if (next) assert.ok(seg[seg.length - 1].c < next.first, where + ' : déborde sur la partie suivante');
            }
        });
    });
});

test('haftarot : les 53 parachiot lues seules ont une haftara ; Vézot Ha-Bérakha (lue à Sim’hat Torah) n’en a pas', () => {
    for (let i = 0; i < 53; i++) {
        const inCombined = Object.keys(data.combined).some(k => k.split('-').map(Number).includes(i));
        assert.ok(H.regular(data, i) || inCombined, parashot[i].fr);
    }
    assert.strictEqual(H.regular(data, 53), null);
    assert.deepStrictEqual(H.regular(data, 1).a, [['Isaiah', '54:1', '55:5']]);
    assert.deepStrictEqual(H.regular(data, 1).s, [['Isaiah', '54:1', '54:10']]);
    assert.strictEqual(H.refsLabel(H.regular(data, 1).a), 'Isaïe 54:1–55:5');
    assert.strictEqual(H.refsLabel(H.regular(data, 1).s), 'Isaïe 54:1–10');
    assert.strictEqual(H.refsLabel(H.regular(data, 16).a), 'Isaïe 6:1–7:6 ; 9:5–6');
});

test('haftarot : un shabbat — la paracha, la haftara habituelle, un shabbat spécial, une semaine double, une fête', () => {
    // Noa'h : le shabbat du 25 octobre 2025.
    const noah = H.sabbathInfo(calendar, data, new Date(2025, 9, 20));
    assert.strictEqual(noah.key, '2025-10-25');
    assert.deepStrictEqual(noah.indices, [1]);
    assert.strictEqual(noah.why, '');
    assert.strictEqual(H.refsLabel(noah.haftara.a), 'Isaïe 54:1–55:5');
    // Le jour même d'un samedi compte ; Chabbat Zakhor 2026 (Tetsavé) lit 1 Samuel 15:2-34.
    const zakhor = H.sabbathInfo(calendar, data, new Date(2026, 1, 28));
    assert.strictEqual(zakhor.key, '2026-02-28');
    assert.strictEqual(zakhor.why, 'Chabbat Zakhor');
    assert.strictEqual(H.refsLabel(zakhor.haftara.a), '1 Samuel 15:2–34');
    // Une semaine double a sa haftara.
    const double = H.sabbathInfo(calendar, data, new Date(2025, 2, 19));
    assert.ok(double.indices.length === 1 || double.haftara);
    const dbl = Object.keys(calendar.sabbaths).find(k => calendar.sabbaths[k].length === 2);
    const info = H.sabbathInfo(calendar, data, new Date(dbl + 'T12:00:00'));
    assert.strictEqual(info.indices.length, 2);
    assert.ok(info.haftara && info.haftara.a.length);
    // Un shabbat de fête n'a pas de paracha ; hors du calendrier : null.
    assert.strictEqual(H.sabbathInfo(calendar, data, new Date(2025, 3, 19)), null);
    assert.strictEqual(H.sabbathInfo(calendar, data, new Date(2040, 0, 1)), null);
    assert.strictEqual(H.sabbathInfo(null, data, new Date()), null);
    const range = H.calendarRange(calendar);
    assert.ok(range.first.startsWith('2025') && range.last.startsWith('2036'));
});

test('haftarot : les motifs sont traduits, les références nommées en français', () => {
    Object.keys(data.sabbaths).forEach(k => assert.ok(H.whyLabel(data.sabbaths[k].why), k + ' : ' + data.sabbaths[k].why));
    assert.strictEqual(H.whyLabel('Shabbat HaChodesh (on Rosh Chodesh)'), 'Chabbat HaHodech');
    assert.strictEqual(H.refLabel(['II Kings', '12:1', '12:17']), '2 Rois 12:1–17');
    assert.strictEqual(H.refLabel(['Hosea', '14:2', '14:10']), 'Osée 14:2–10');
    assert.strictEqual(H.sabbathKey(new Date(2026, 0, 17)), '2026-01-17');
    assert.strictEqual(H.sabbathKey(new Date(2026, 0, 18)), '2026-01-24');
});

test('haftarot : les références se rangent par livre ; seul le rite séfarade du 26 juillet 2025 mêle deux livres', () => {
    const mixed = [];
    Object.keys(data.sabbaths).forEach(k => ['a', 's'].forEach(r => { if (data.sabbaths[k][r] && H.groupByBook(data.sabbaths[k][r]).length > 1) mixed.push(k + r); }));
    assert.deepStrictEqual(mixed, ['2025-07-26s']);
    Object.keys(data.regular).forEach(k => ['a', 's'].forEach(r => { if (data.regular[k][r]) assert.strictEqual(H.groupByBook(data.regular[k][r]).length, 1, k); }));
    assert.deepStrictEqual(H.groupByBook(data.sabbaths['2025-07-26'].s).map(g => g.id), ['jeremie', 'isaie']);
    assert.deepStrictEqual(H.groupByBook(data.sabbaths['2025-09-27'].a).map(g => g.id), ['douze']);
});
