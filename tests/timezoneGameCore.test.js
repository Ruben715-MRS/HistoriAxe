// Fuseaux horaires : intégrité des données (recoupées avec la base horaire de Node), décalages, questions et fausses réponses.
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../js/timezoneGameCore.js');
const cities = require('../assets/geo/cities.json').cities;
const tzDoc = require('../assets/geo/city-timezones.json');
const countries = require('../assets/geo/countries-facts.json').countries;
const all = T.makeCities(cities, tzDoc);
const byName = (n, cc) => all.find(c => c.n === n && (!cc || c.cc === cc));

function seeded(seed) {
    let a = seed;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Le décalage d'un fuseau à une date, d'après la base horaire de Node (indépendante de celle de Python qui a produit le fichier).
function nodeOffset(tz, isoDate) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' }).formatToParts(new Date(isoDate + 'T12:00:00Z'));
    const name = parts.find(p => p.type === 'timeZoneName').value;   // « GMT+05:30 » ou « GMT »
    const m = /GMT([+−-])(\d{1,2}):?(\d{2})?/.exec(name);
    return m ? (m[1] === '+' ? 1 : -1) * (Number(m[2]) * 60 + Number(m[3] || 0)) : 0;
}

test('données : toutes les villes ont un fuseau, et les décalages sont ceux de la base horaire de Node', () => {
    assert.equal(all.length, cities.length, 'une ville sans fuseau');
    tzDoc.zones.forEach(([tz, jan, jul]) => {
        assert.equal(jan, nodeOffset(tz, tzDoc.ref.jan), tz + ' en janvier');
        assert.equal(jul, nodeOffset(tz, tzDoc.ref.jul), tz + ' en juillet');
        assert.ok(jan >= -720 && jan <= 840 && jul >= -720 && jul <= 840, tz);
    });
});

test('données : des villes connues dans le bon fuseau', () => {
    const check = (name, cc, jan, jul) => { const c = byName(name, cc); assert.ok(c, name); assert.deepEqual([c.jan, c.jul], [jan, jul], name); };
    check('Paris', 'FR', 60, 120);
    check('Tokyo', 'JP', 540, 540);
    check('New York', 'US', -300, -240);
    check('Delhi', 'IN', 330, 330);
    check('Katmandou', 'NP', 345, 345);
    check('Pékin', 'CN', 480, 480);
    check('Sydney', 'AU', 660, 600);
    check('Téhéran', 'IR', 210, 210);
    check('Lagos', 'NG', 60, 60);
    check('Moscou', 'RU', 180, 180);
    // La Chine entière suit l'heure de Pékin, même à l'ouest.
    all.filter(c => c.cc === 'CN').forEach(c => assert.equal(c.jan, 480, c.n));
});

test('données : les villes d\'un même pays à un seul fuseau ont le même décalage', () => {
    ['FR', 'DE', 'ES', 'IT', 'GB', 'JP', 'IN', 'EG', 'TR', 'KR'].forEach(cc => {
        const set = new Set(all.filter(c => c.cc === cc).map(c => c.jan + '/' + c.jul));
        assert.equal(set.size, 1, cc);
    });
    // Les pays à plusieurs fuseaux en ont plusieurs.
    ['US', 'RU', 'BR'].forEach(cc => assert.ok(new Set(all.filter(c => c.cc === cc).map(c => c.jan)).size > 1, cc));
});

test('formats : décalages, heures UTC, heures de la journée', () => {
    assert.equal(T.formatGap(480), '+8 h');
    assert.equal(T.formatGap(-330), '−5 h 30');
    assert.equal(T.formatGap(345), '+5 h 45');
    assert.equal(T.formatGap(0), '0 h');
    assert.equal(T.formatUtc(345), 'UTC+5:45');
    assert.equal(T.formatUtc(-180), 'UTC−3');
    assert.equal(T.formatUtc(0), 'UTC');
    assert.deepEqual(T.clock(12 * 60 + 5), { label: '12:05', day: 0 });
    assert.deepEqual(T.clock(26 * 60), { label: '02:00', day: 1 });
    assert.deepEqual(T.clock(-60), { label: '23:00', day: -1 });
});

test('décalage entre deux villes : Paris–Tokyo, Paris–New York, et l\'heure d\'été', () => {
    const paris = byName('Paris', 'FR'), tokyo = byName('Tokyo', 'JP'), ny = byName('New York', 'US'), sydney = byName('Sydney', 'AU');
    assert.equal(T.gapOf(paris, tokyo, 'jan'), 480);
    assert.equal(T.gapOf(paris, tokyo, 'jul'), 420, 'Paris est à l\'heure d\'été en juillet, pas Tokyo');
    assert.equal(T.gapOf(paris, ny, 'jan'), -360);
    assert.equal(T.gapOf(paris, ny, 'jul'), -360, 'les deux changent d\'heure ensemble');
    assert.equal(T.gapOf(paris, sydney, 'jan'), 600);
    assert.equal(T.gapOf(paris, sydney, 'jul'), 480);
    assert.equal(T.gapOf(tokyo, paris, 'jan'), -480);
    assert.ok(T.hasDst(paris) && !T.hasDst(tokyo));
});

test('la difficulté borne les villes', () => {
    const easy = T.eligible(all, 'easy'), medium = T.eligible(all, 'medium');
    assert.ok(easy.length >= 40 && easy.length < medium.length && medium.length < T.eligible(all, 'hard').length);
    easy.forEach(c => { assert.ok(c.jan % 60 === 0 && c.jul % 60 === 0, c.n); assert.ok(c.cap || c.pop >= 2000000, c.n); });
    assert.ok(medium.some(c => c.jan % 60 !== 0), 'moyen : l\'Inde et le Népal');
});

const homeId = byName('Paris', 'FR').id;

test('« tz_time » : la bonne heure est dans les options, jamais deux heures identiques', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        const qs = T.generate('tz_time', all, { level, count: 10, rng: seeded(i + 1), homeId });
        assert.equal(qs.length, 10, level);
        const targets = new Set();
        qs.forEach(q => {
            const from = all.find(c => c.id === q.from), to = all.find(c => c.id === q.to);
            assert.notEqual(from.cc, to.cc);
            assert.ok(!targets.has(q.to)); targets.add(q.to);
            assert.equal(q.options.length, T.OPTIONS);
            assert.equal(new Set(q.options.map(o => o.label + '|' + o.day)).size, T.OPTIONS);
            const [h, m] = q.clock.split(':').map(Number);
            const expected = T.clock(h * 60 + m + T.gapOf(from, to, q.season));
            const right = q.options.find(o => o.key === q.answer);
            assert.deepEqual([right.label, right.day], [expected.label, expected.day]);
            if (level !== 'hard') assert.equal(q.season, 'jan');
            if (level === 'easy') { assert.equal(m, 0); assert.equal(q.from, homeId, 'facile : toujours depuis l\'accueil'); assert.ok(to.jan % 60 === 0); }
            if (level === 'medium') assert.ok(m === 0 || m === 30);
        });
    });
});

test('« tz_time » : les fausses réponses sont les erreurs qu\'on fait (une heure de trop, le sens inversé)', () => {
    const paris = byName('Paris', 'FR'), tokyo = byName('Tokyo', 'JP');
    let found = 0;
    for (let s = 0; s < 40; s++) {
        T.generate('tz_time', all, { level: 'easy', count: 10, rng: seeded(s), homeId }).filter(q => q.to === tokyo.id).forEach(q => {
            found++;
            const [h] = q.clock.split(':').map(Number);
            const labels = q.options.map(o => o.label + '|' + o.day);
            const plus1 = T.clock(h * 60 + 480 + 60), minus1 = T.clock(h * 60 + 480 - 60), flipped = T.clock(h * 60 - 480);
            [plus1, minus1, flipped].forEach(c => assert.ok(labels.includes(c.label + '|' + c.day), 'erreur type absente : ' + c.label));
        });
    }
    assert.ok(found > 0);
});

test('« tz_gap » : le bon décalage, des erreurs plausibles, aucun décalage nul ni absurde', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        const qs = T.generate('tz_gap', all, { level, count: 10, rng: seeded(20 + i), homeId });
        assert.equal(qs.length, 10, level);
        qs.forEach(q => {
            const from = all.find(c => c.id === q.from), to = all.find(c => c.id === q.to);
            assert.equal(q.gap, T.gapOf(from, to, q.season));
            assert.equal(q.options.length, T.OPTIONS);
            assert.equal(new Set(q.options.map(o => o.label)).size, T.OPTIONS);
            const right = q.options.find(o => o.key === q.answer);
            assert.equal(right.label, T.formatGap(q.gap));
            q.options.forEach(o => { assert.notEqual(o.key, '0'); assert.ok(Math.abs(Number(o.key)) <= 14 * 60); });
            assert.ok(q.options.some(o => Number(o.key) === -q.gap), 'le sens inversé est proposé');
        });
    });
});

test('« tz_same » : la bonne ville a la même heure, les autres non, quatre pays distincts', () => {
    ['easy', 'medium', 'hard'].forEach((level, i) => {
        const qs = T.generate('tz_same', all, { level, count: 10, rng: seeded(30 + i), homeId });
        assert.ok(qs.length >= 8, level + ' : ' + qs.length);
        const answers = new Set();
        qs.forEach(q => {
            const from = all.find(c => c.id === q.from);
            const off = T.offsetOf(from, q.season);
            assert.equal(q.options.length, T.OPTIONS);
            assert.equal(new Set(q.options.map(o => o.cc).concat(from.cc)).size, T.OPTIONS + 1, 'pays distincts');
            q.options.forEach(o => {
                const c = all.find(x => x.id === o.key);
                assert.equal(T.offsetOf(c, q.season) === off, o.key === q.answer, from.n + ' / ' + c.n);
            });
            assert.ok(!answers.has(q.answer)); answers.add(q.answer);
        });
    });
});

test('« tz_same » difficile : les mauvaises villes sont à une heure ou deux de la bonne (on s\'y trompe)', () => {
    let near = 0, total = 0;
    for (let s = 0; s < 15; s++) T.generate('tz_same', all, { level: 'hard', count: 10, rng: seeded(60 + s) }).forEach(q => {
        const from = all.find(c => c.id === q.from);
        q.options.filter(o => o.key !== q.answer).forEach(o => { total++; if (Math.abs(T.offsetOf(all.find(c => c.id === o.key), q.season) - T.offsetOf(from, q.season)) <= 90) near++; });
    });
    assert.ok(near / total > 0.8, near + '/' + total);
});

test('difficile : janvier et juillet sont tous deux tirés', () => {
    const seasons = new Set(T.generate('tz_time', all, { level: 'hard', count: 30, rng: seeded(70) }).map(q => q.season));
    assert.deepEqual([...seasons].sort(), ['jan', 'jul']);
});

test('forme inconnue ou peu de villes : rien, sans plantage', () => {
    assert.deepEqual(T.generate('x', all, {}), []);
    assert.deepEqual(T.generate('tz_time', all.slice(0, 3), {}), []);
    assert.ok(countries.length > 0);
});
