// Frise des époques d'Explorer (js/eraFilterCore.js) : l'époque d'un thème se déduit des dates de ses événements.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const EraFilter = require('../js/eraFilterCore.js');

const theme = (nom, years) => ({ nom, events: years.map((date, i) => ({ id: nom + i, date })) });

test('les bornes : 476, 1492, 1789, 1914 et 1991 ouvrent l\'époque suivante ; la Préhistoire rejoint l\'Antiquité', () => {
    assert.equal(EraFilter.eraOf(-3000000), 'antiquite');
    assert.equal(EraFilter.eraOf(475), 'antiquite');
    assert.equal(EraFilter.eraOf(476), 'moyen-age');
    assert.equal(EraFilter.eraOf(1491), 'moyen-age');
    assert.equal(EraFilter.eraOf(1492), 'modernes');
    assert.equal(EraFilter.eraOf(1789), 'xix');
    assert.equal(EraFilter.eraOf(1914), 'xx');
    assert.equal(EraFilter.eraOf(1991), 'present');
    assert.equal(EraFilter.eraOf(2025), 'present');
});

test('chaque année tombe dans une seule époque, et les époques se suivent sans trou', () => {
    for (let i = 1; i < EraFilter.ERAS.length; i++) assert.equal(EraFilter.ERAS[i].from, EraFilter.ERAS[i - 1].to);
    for (const y of [-5000, -1, 0, 1, 800, 1500, 1800, 1950, 2000]) {
        const hits = EraFilter.ERAS.filter((e) => y >= e.from && y < e.to);
        assert.equal(hits.length, 1, String(y));
    }
});

test('un thème court tient dans une époque ; un thème qui traverse les siècles figure dans plusieurs (un seul événement sur douze ne suffit pas)', () => {
    assert.deepEqual(EraFilter.themeEras(theme('thatchérisme', [1979, 1982, 1984, 1990])), ['xx']);
    const long = theme('Islande', [874, 930, 1262, 1550, 1944, 1944, 1980, 2008, 2008, 2010, 2015, 2020]);
    assert.deepEqual(EraFilter.themeEras(long), ['moyen-age', 'xx', 'present']);
});

test('une époque à peine représentée (un événement sur beaucoup) n\'inclut pas le thème', () => {
    const years = [1800, 1810, 1820, 1830, 1840, 1850, 1860, 1870, 1880, 1890, 1900, 1990 - 2000]; // un seul événement antique
    const t = theme('XIXe', years.map((y, i) => (i === 11 ? 100 : y)));
    assert.equal(EraFilter.themeEras(t).indexOf('antiquite'), -1);
    assert.deepEqual(EraFilter.themeEras(t), ['xix']);
});

test('un thème daté figure toujours dans au moins une époque ; un thème sans date dans aucune', () => {
    const t = theme('dispersé', [100, 600, 1600, 1800, 1950, 2000]);
    assert.ok(EraFilter.themeEras(t).length >= 1);
    assert.deepEqual(EraFilter.themeEras({ nom: 'vide', events: [] }), []);
    assert.deepEqual(EraFilter.themeEras({ nom: 'sans dates', events: [{ id: 'a' }, { id: 'b', date: 'x' }] }), []);
});

test('filter : les thèmes dont l\'époque est le cœur d\'abord, puis les plus fournis, puis par nom', () => {
    const items = [
        { theme: theme('mixte', [1500, 1600, 1700, 1800, 1850, 1900, 1950, 1980]) },
        { theme: theme('pur court', [1500, 1520, 1540]) },
        { theme: theme('pur long', [1500, 1520, 1540, 1560, 1580, 1600, 1620]) },
        { theme: theme('absent', [1950, 1960, 1970]) }
    ];
    const noms = EraFilter.filter(items, 'modernes').map((i) => i.theme.nom);
    assert.deepEqual(noms, ['pur long', 'pur court', 'mixte']);
});

test('span : les années extrêmes des événements qui tombent dans l\'époque', () => {
    const t = theme('t', [900, 1000, 1500, 1600]);
    assert.deepEqual(EraFilter.span(t, 'moyen-age'), { from: 900, to: 1000 });
    assert.equal(EraFilter.span(t, 'xix'), null);
});

test('sur le vrai contenu : chaque thème daté est dans une époque, et chaque époque a de quoi remplir une liste', () => {
    const doc = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'pack', 'fr', 'skeleton.json'), 'utf8'));
    const themes = [];
    (function walk(n) { (n.themes || []).forEach((t) => themes.push(t)); (n.subcategories || []).forEach(walk); })({ subcategories: doc.categories });
    assert.ok(themes.length > 500);
    const parEpoque = Object.fromEntries(EraFilter.ids().map((id) => [id, 0]));
    for (const t of themes) {
        const eras = EraFilter.themeEras(t);
        if (t.events.some((e) => typeof e.date === 'number')) assert.ok(eras.length >= 1, t.nom);
        eras.forEach((id) => parEpoque[id]++);
    }
    for (const id of EraFilter.ids()) assert.ok(parEpoque[id] >= 50, `${id} : ${parEpoque[id]} thèmes seulement`);
});

test('chaque époque a son libellé et sa période dans ui/fr.json et ui/en.json', () => {
    for (const lang of ['fr', 'en']) {
        const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', lang + '.json'), 'utf8')).explore_eras;
        assert.ok(d && d.all && d.aria, lang);
        for (const id of EraFilter.ids()) {
            assert.ok(d[id], `${lang} : ${id}`);
            assert.ok(d['range_' + id], `${lang} : range_${id}`);
        }
    }
});
