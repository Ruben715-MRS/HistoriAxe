// =========================================================================
// === L'ATLAS DES ÉCRITURES — DONNÉES ET RÈGLES (outil de l'Atelier) ===
// =========================================================================
// Les grands alphabets et systèmes d'écriture du monde : où on les écrit, depuis quand, de quel type, avec un texte dans la graphie d'origine.
// Pur, sans DOM : testé dans tests/writingCore.test.js. L'écran et la carte (MapLibre) sont dans js/app/writing-atlas.js.
// Les données sont dans assets/geo/writing.json (chargé à la demande). Contenu en français seulement ; **à relire par un enseignant**.
//
// Une écriture : { id, name, type, from (année signée : −700 = 700 av. J.-C.), approx (vrai si « vers »), to? (dernière date d'usage, écritures
//   historiques), status: 'Actif' | 'Historique', origin: [lon, lat] (le berceau, un point), originName, aka[] (autres noms, pour la recherche),
//   family, langs, where (en toutes lettres : sert à la recherche par pays), countries[] (identifiants de assets/geo/countries.json : l'aire
//   d'usage actuelle ou principale), zones[] ({ name, ring } : contours dessinés à la main pour ce que les pays ne décrivent pas — un État
//   de l'Inde, un empire disparu), text, lang (code BCP 47 du texte, pour la police), dir, kind: 'udhr' | 'mots', translit, meaning?, description }.
//
// Pourquoi deux sortes d'aires : pour les écritures actuelles, composer l'aire à partir des pays de l'Atlas des pays est exact et cohérent
// (et la recherche par pays marche) ; les contours à la main ne servent qu'à ce que les frontières actuelles décrivent mal (les États de l'Inde,
// l'Égypte des pharaons, la Mésopotamie). Ils sont approximatifs et peuvent déborder sur la mer : l'écran les masque avec le masque de mer
// des Cartes historiques.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./countriesCore.js'));
    else root.WritingCore = factory(root.CountriesCore);
}(typeof self !== 'undefined' ? self : this, function (CountriesCore) {
    'use strict';

    // Les types d'écriture, du plus fréquent au plus rare ; `note` dit en une phrase ce qu'un signe représente.
    var TYPES = [
        { id: 'Alphabet', color: '#2f7bd0', note: 'chaque son, consonne ou voyelle, a sa lettre',
          about: 'Chaque son élémentaire, consonne comme voyelle, a sa propre lettre : on lit en les mettant bout à bout. Le grec a été le premier à noter aussi les voyelles ; le latin et le cyrillique en descendent.' },
        { id: 'Abjad', color: '#d98a1f', note: 'on n\'écrit que les consonnes ; le lecteur devine les voyelles',
          about: 'Seules les consonnes sont écrites ; le lecteur retrouve les voyelles grâce à la langue et au contexte (des signes facultatifs les précisent dans les textes sacrés ou pour les enfants). C\'est le cas de l\'arabe et de l\'hébreu, qui s\'écrivent de droite à gauche. Le mot vient des premières lettres de l\'alphabet arabe : alif, ba, jim, dal.' },
        { id: 'Abugida', color: '#2a9d6a', note: 'chaque signe est une consonne, avec une voyelle de base que des marques modifient',
          about: 'Chaque signe note une consonne suivie d\'une voyelle de base (souvent « a ») ; pour une autre voyelle, on ajoute une marque au-dessus, au-dessous ou à côté de la consonne. C\'est le principe de la plupart des écritures de l\'Inde et de l\'Asie du Sud-Est, et de l\'éthiopien.' },
        { id: 'Syllabaire', color: '#c04a8c', note: 'chaque signe est une syllabe',
          about: 'Chaque signe note une syllabe entière (« ka », « mi »), sans lien visible entre « ka » et « ki ». Il faut apprendre autant de signes qu\'il y a de syllabes : une centaine tout au plus pour le cherokee ou les kana japonais.' },
        { id: 'Logogrammes', color: '#d0463c', note: 'chaque signe est un mot, ou un morceau de mot',
          about: 'Chaque signe représente un mot, ou un morceau de mot qui a un sens, et non un son : on peut le lire dans des langues différentes. Les caractères chinois en sont l\'exemple vivant ; il en faut des milliers pour lire couramment.' },
        { id: 'Mixte', color: '#7a5cc9', note: 'plusieurs sortes de signes dans un même texte',
          about: 'Plusieurs principes se mêlent dans un même texte : le japonais associe des caractères chinois (le sens) à deux syllabaires (la grammaire, les mots étrangers) ; les hiéroglyphes et le cunéiforme mêlent des signes de mots, de syllabes et de sens.' }
    ];

    // Les pays où plusieurs écritures se partagent le pays (l'Inde) : une teinte à part, pas celle d'un type.
    var SHARED_COLOR = '#9a8fb0';

    function typeOf(script) {
        for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === script.type) return TYPES[i];
        return null;
    }

    // --- Dates ------------------------------------------------------------------------------------------
    function yearText(y) { return y < 0 ? (-y) + ' av. J.-C.' : String(y); }

    // « vers 700 av. J.-C. » ; pour une écriture historique, la fourchette : « vers 1450 av. J.-C. – vers 1200 av. J.-C. ».
    function startText(script) { return (script.approx ? 'vers ' : '') + yearText(script.from); }

    function periodText(script) {
        var start = startText(script);
        if (script.to == null) return start;
        // « vers 3200 av. J.-C. – 394 ap. J.-C. » : quand la fourchette passe l'an 1, la fin dit de quelle ère elle est.
        return start + ' – ' + yearText(script.to) + (script.from < 0 && script.to > 0 ? ' ap. J.-C.' : '');
    }

    // L'écriture est-elle employée à l'année `year` ? (pour retrouver les événements de l'app de son époque)
    function inSpan(script, year) {
        return year >= script.from && (script.to == null || year <= script.to);
    }

    // --- Recherche ---------------------------------------------------------------------------------------
    // Par nom d'écriture, autre nom (« cyrillique » → russe), langue ou pays, sans accent ni majuscule : les noms qui commencent par la saisie
    // d'abord, puis les autres champs.
    function searchScripts(list, query, limit) {
        var q = CountriesCore.normalize(query);
        if (!q) return [];
        var starts = [], contains = [];
        list.forEach(function (s) {
            var name = CountriesCore.normalize(s.name);
            var rest = CountriesCore.normalize([(s.aka || []).join(' '), s.langs, s.where, s.originName].join(' '));
            if (name.indexOf(q) === 0 || name.split(' ').some(function (w) { return q.length > 2 && w.indexOf(q) === 0; })) starts.push(s);
            else if (name.indexOf(q) !== -1 || rest.indexOf(q) !== -1) contains.push(s);
        });
        var byName = function (a, b) { return a.name.localeCompare(b.name, 'fr'); };
        starts.sort(byName); contains.sort(byName);
        return starts.concat(contains).slice(0, limit || 8);
    }

    // Les écritures rangées par type, dans l'ordre de TYPES, puis par date : { type, items }[] (pour un menu groupé).
    function groupedByType(list) {
        return TYPES.map(function (type) {
            return { type: type, items: list.filter(function (s) { return s.type === type.id; }).sort(function (a, b) { return a.from - b.from; }) };
        }).filter(function (g) { return g.items.length; });
    }

    // --- Géométrie ----------------------------------------------------------------------------------------
    function closeRing(ring) {
        var first = ring[0], last = ring[ring.length - 1];
        return first[0] === last[0] && first[1] === last[1] ? ring : ring.concat([first]);
    }

    function zoneFeatures(script) {
        return (script.zones || []).map(function (zone, i) {
            return { type: 'Feature', properties: { sid: script.id, name: zone.name, i: i }, geometry: { type: 'Polygon', coordinates: [closeRing(zone.ring)] } };
        });
    }

    // Les zones dessinées d'une écriture, prêtes pour CountriesCore.contains : [prepared].
    function preparedZones(script) {
        return (script.zones || []).map(function (zone) { return CountriesCore.prepare({ type: 'Polygon', coordinates: [closeRing(zone.ring)] }); });
    }

    // Un point est-il dans l'aire de l'écriture ? `preparedCountries` : Map id → CountriesCore.prepare(pays) ; `zones` : preparedZones(script).
    function inArea(script, preparedCountries, zones, lon, lat) {
        return (script.countries || []).some(function (id) {
            var p = preparedCountries.get(id);
            return p && CountriesCore.containsNear(p, lon, lat);
        }) || zones.some(function (z) { return CountriesCore.contains(z, lon, lat); });
    }

    // La boîte [ouest, sud, est, nord] à cadrer pour voir l'aire : la plus grande île de chaque pays (la boîte de la France entière, avec la
    // Guyane, couvrirait l'Atlantique) et les zones. null si l'aire est vide.
    function areaBox(script, preparedCountries) {
        var boxes = [];
        (script.countries || []).forEach(function (id) { var p = preparedCountries.get(id); if (p) boxes.push(p.largest); });
        preparedZones(script).forEach(function (z) { boxes.push(z.box); });
        if (!boxes.length) return null;
        return boxes.reduce(function (a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; });
    }

    // La carte d'ensemble : chaque pays pris par UNE écriture actuelle (la première de la liste qui le revendique). Map pays → id d'écriture.
    function overview(list) {
        var map = new Map();
        list.forEach(function (s) {
            if (s.status !== 'Actif') return;
            (s.countries || []).forEach(function (id) { if (!map.has(id)) map.set(id, s.id); });
        });
        return map;
    }

    // Deux écritures partagent-elles des pays ? (pour avertir que l'ordre de la carte d'ensemble compte)
    function sharedCountries(list) {
        var seen = new Map(), shared = [];
        list.forEach(function (s) {
            if (s.status !== 'Actif') return;
            (s.countries || []).forEach(function (id) { if (seen.has(id)) shared.push([id, seen.get(id), s.id]); else seen.set(id, s.id); });
        });
        return shared;
    }

    return {
        TYPES: TYPES, SHARED_COLOR: SHARED_COLOR, typeOf: typeOf, yearText: yearText, startText: startText, periodText: periodText, inSpan: inSpan, searchScripts: searchScripts,
        groupedByType: groupedByType, closeRing: closeRing, zoneFeatures: zoneFeatures, preparedZones: preparedZones, inArea: inArea,
        areaBox: areaBox, overview: overview, sharedCountries: sharedCountries
    };
}));
