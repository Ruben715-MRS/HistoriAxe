// =========================================================================
// === HISTORIAXE — LEÇONS : LE FORMAT D'UNE LEÇON ET SES RÈGLES (PUR) ===
// =========================================================================
// Une leçon suit un chapitre du programme officiel (histoire, géographie ou EMC). Elle est écrite UNE fois et s'affiche de deux
// façons : le « cahier » (la page à lire) et les « cartes » (la révision, une idée par écran), que `cartes()` tire du même texte.
// Fichiers : assets/lecons/index.json (catalogue, produit par scripts/lecons/construire_index.js) et assets/lecons/<classe>/<id>.json.
// Charte d'écriture : docs/lecons-charte.md. Aucune dépendance au DOM : testé par tests/leconsCore.test.js, qui vérifie aussi
// chaque leçon publiée.
//
// Une leçon : { id, classe, matiere, theme, titre, resume, question, accroche, image?: { src, alt, position? (cadrage, par exemple « 50% 0% ») }, mots: { <id>: { mot, def } },
//   reperes: [{ date, texte }], parties: [{ titre, blocs: [...] }], retenir: [<texte>], quiz: [{ question, reponses, bonne,
//   explication }], ecrire, evenements?: [<id d'événement de data/fr.json>], sources: [<texte>] }.
// Un bloc : { type: 'p', texte } | { type: 'figure', titre, src, alt, credit, legende?, cle?: [{ couleur, texte }], questions?: [[q, r]] }
//   | { type: 'anecdote', titre, texte, fiabilite } | { type: 'idee', affirmation, verdict, texte }
//   | { type: 'cas', titre, texte, question, reponse } | { type: 'citation', texte, source }
//   | { type: 'tableau', titre, colonnes, lignes, source? } | { type: 'barres', titre, lignes: [{ nom, valeur, prevision? }], source, unite? }
//     (unite : « % », écrit après chaque valeur, ou une phrase courte comme « En millions », écrite sous le titre).
// Dans les textes : **gras** (noms, dates), ==surligné== (une phrase entière à retenir), *italique* (titres d'œuvres, mots
// étrangers) et [[mot affiché|<id du mot>]] (sa définition).

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.LeconsCore = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Un élève de collège lit un cours moins vite qu'un adulte lit un récit (RecitsCore : 230).
    var WORDS_PER_MINUTE = 170;
    // La spécialité HGGSP mêle les disciplines : ses classes n'ont qu'une matière, donc pas d'onglets.
    var MATIERES = ['histoire', 'geographie', 'emc', 'hggsp'];
    var BLOCK_TYPES = ['p', 'figure', 'anecdote', 'idee', 'cas', 'citation', 'tableau', 'barres'];
    // Les classes qui ont des leçons : le thème de l'app dont la carte ouvre l'écran de la classe.
    var CLASSES = { col_6e: '6e', thm_5e: '5e', thm_4e: '4e', thm_3e: '3e' };
    // Au lycée, une classe est un dossier de plusieurs thèmes : on la reconnaît à son premier thème. Ses thèmes ouvrent toujours le jeu,
    // et une carte de plus, sur l'écran des thèmes, ouvre les leçons (js/app/lecons.js, buildClasseLauncher).
    var CLASSES_LYCEE = { sec_t1: '2de', pre_t1: '1re', ter_t1: 'Tle', hggsp_pre_t1: 'HGGSP-1re', hggsp_ter_t1: 'HGGSP-Tle' };

    // Les marques, de la plus englobante à la plus petite : un surlignage peut contenir du gras et des mots définis.
    var MARKS = [
        { t: 'surligne', re: /==(.+?)==/g },
        { t: 'gras', re: /\*\*(.+?)\*\*/g },
        { t: 'mot', re: /\[\[([^\]|]+)\|([a-z0-9\-]+)\]\]/g },
        { t: 'em', re: /\*(.+?)\*/g }
    ];

    // Découpe un texte en morceaux : { t: 'text', v } | { t: 'mot', v, id } | { t: 'surligne' | 'gras' | 'em', c: [morceaux] }.
    function parseInline(text, level) {
        var s = String(text == null ? '' : text);
        level = level || 0;
        if (!s) return [];
        if (level >= MARKS.length) return [{ t: 'text', v: s }];
        var mark = MARKS[level];
        var re = new RegExp(mark.re.source, 'g');
        var out = [], last = 0, m;
        while ((m = re.exec(s)) !== null) {
            out = out.concat(parseInline(s.slice(last, m.index), level + 1));
            if (mark.t === 'mot') out.push({ t: 'mot', v: m[1], id: m[2] });
            else out.push({ t: mark.t, c: parseInline(m[1], level + 1) });
            last = re.lastIndex;
        }
        return out.concat(parseInline(s.slice(last), level + 1));
    }

    function flat(parts) {
        return parts.map(function (p) { return p.c ? flat(p.c) : p.v; }).join('');
    }
    function plainText(text) { return flat(parseInline(text)); }

    function countWords(text) {
        return plainText(text).split(/[\s\u00a0\u202f]+/).filter(function (w) { return /[0-9A-Za-zÀ-ÿ]/.test(w); }).length;
    }

    // Les phrases surlignées d'un texte, sans les marques == ==.
    function highlights(text) {
        var out = [], m, re = /==(.+?)==/g;
        while ((m = re.exec(String(text || ''))) !== null) out.push(m[1]);
        return out;
    }

    function blockTexts(b) {
        if (!b) return [];
        switch (b.type) {
            case 'p': return [b.texte];
            case 'figure': return [b.titre, b.legende].concat.apply([b.titre, b.legende], b.questions || []);
            case 'anecdote': return [b.titre, b.texte, b.fiabilite];
            case 'idee': return [b.affirmation, b.verdict, b.texte];
            case 'cas': return [b.titre, b.texte, b.question, b.reponse];
            case 'citation': return [b.texte, b.source];
            case 'tableau': return [b.titre].concat.apply([b.titre], [b.colonnes || []].concat(b.lignes || []));
            case 'barres': return [b.titre];
            default: return [];
        }
    }

    function blocks(lecon) {
        return (lecon.parties || []).reduce(function (a, p) { return a.concat(p.blocs || []); }, []);
    }

    // Tous les textes balisés d'une leçon (l'accroche, les blocs, ce qu'il faut retenir).
    function allTexts(lecon) {
        var out = [lecon.accroche];
        blocks(lecon).forEach(function (b) { out = out.concat(blockTexts(b)); });
        return out.concat(lecon.retenir || []).filter(function (t) { return t != null; });
    }

    function wordCount(lecon) {
        var n = countWords(lecon.titre) + countWords(lecon.question);
        (lecon.parties || []).forEach(function (p) { n += countWords(p.titre); });
        (lecon.reperes || []).forEach(function (r) { n += countWords(r.date) + countWords(r.texte); });
        return allTexts(lecon).reduce(function (a, t) { return a + countWords(t); }, n);
    }
    function readingMinutes(lecon) { return Math.max(1, Math.round(wordCount(lecon) / WORDS_PER_MINUTE)); }

    // Les identifiants des mots définis dans un texte, dans l'ordre.
    function wordIds(text) {
        var out = [];
        (function walk(parts) { parts.forEach(function (p) { if (p.t === 'mot') out.push(p.id); else if (p.c) walk(p.c); }); }(parseInline(text)));
        return out;
    }
    // Les mots définis d'une partie, chacun une fois : pour la marge du cahier et les cartes.
    function wordsOfPart(part) {
        var seen = {};
        (part.blocs || []).forEach(function (b) { blockTexts(b).forEach(function (t) { wordIds(t).forEach(function (id) { seen[id] = true; }); }); });
        return Object.keys(seen);
    }

    // Les cartes de révision, tirées du même texte : la question, puis par partie l'essentiel (les phrases surlignées), les cartes et
    // graphiques, le vocabulaire ; ensuite les repères, ce qu'il faut retenir et le quiz.
    function cartes(lecon) {
        var out = [{ type: 'couverture' }];
        var seen = {};
        (lecon.parties || []).forEach(function (part, i) {
            var phrases = [];
            (part.blocs || []).forEach(function (b) { if (b.type === 'p') phrases = phrases.concat(highlights(b.texte)); });
            if (phrases.length) out.push({ type: 'essentiel', partie: i, titre: part.titre, phrases: phrases });
            (part.blocs || []).forEach(function (b) {
                if (b.type === 'figure' || b.type === 'tableau' || b.type === 'barres') out.push({ type: 'document', partie: i, titre: part.titre, bloc: b });
            });
            wordsOfPart(part).forEach(function (id) {
                if (seen[id] || !lecon.mots[id]) return;
                seen[id] = true;
                out.push({ type: 'mot', recto: lecon.mots[id].mot, verso: lecon.mots[id].def });
            });
        });
        (lecon.reperes || []).forEach(function (r) { out.push({ type: 'repere', recto: r.date, verso: r.texte }); });
        out.push({ type: 'retenir' });
        (lecon.quiz || []).forEach(function (q, i) { out.push({ type: 'quiz', index: i }); });
        out.push({ type: 'fin' });
        return out;
    }

    // Les erreurs de forme d'une leçon (liste vide : elle est publiable).
    function validate(lecon, knownEvents) {
        var errors = [];
        if (!lecon || typeof lecon !== 'object') return ['pas un objet'];
        ['id', 'classe', 'theme', 'titre', 'resume', 'question', 'accroche', 'ecrire'].forEach(function (k) {
            if (typeof lecon[k] !== 'string' || !lecon[k].trim()) errors.push('champ manquant : ' + k);
        });
        if (MATIERES.indexOf(lecon.matiere) < 0) errors.push('matière inconnue : ' + lecon.matiere);
        if (lecon.image && (!lecon.image.src || !lecon.image.alt)) errors.push('image sans source ou sans description');
        var mots = lecon.mots || {};
        Object.keys(mots).forEach(function (id) { if (!mots[id].mot || !mots[id].def) errors.push('mot incomplet : ' + id); });
        if (!Array.isArray(lecon.reperes) || lecon.reperes.length < 3) errors.push('il faut au moins trois repères');
        (lecon.reperes || []).forEach(function (r) { if (!r.date || !r.texte) errors.push('repère incomplet'); });
        if (!Array.isArray(lecon.parties) || lecon.parties.length < 2) errors.push('il faut au moins deux parties');
        (lecon.parties || []).forEach(function (p, pi) {
            var hl = 0;
            if (!p.titre) errors.push('partie ' + pi + ' sans titre');
            (p.blocs || []).forEach(function (b, bi) {
                var where = 'partie ' + pi + ', bloc ' + bi;
                var need = { p: ['texte'], figure: ['titre', 'src', 'alt', 'credit'], anecdote: ['titre', 'texte', 'fiabilite'],
                    idee: ['affirmation', 'verdict', 'texte'], cas: ['titre', 'texte', 'question', 'reponse'], citation: ['texte', 'source'],
                    tableau: ['titre', 'colonnes', 'lignes'], barres: ['titre', 'lignes', 'source'] }[b.type];
                if (!need) { errors.push(where + ' : type inconnu ' + b.type); return; }
                need.forEach(function (k) { if (!b[k] || !b[k].length) errors.push(where + ' : ' + k + ' manque'); });
                if (b.type === 'p') hl += highlights(b.texte).length;
                if (b.type === 'tableau') (b.lignes || []).forEach(function (l) { if (l.length !== b.colonnes.length + 1) errors.push(where + ' : ligne de tableau incomplète'); });
                if (b.type === 'barres') (b.lignes || []).forEach(function (l) { if (!l.nom || !(l.valeur >= 0)) errors.push(where + ' : barre incomplète'); });
            });
            if (!hl) errors.push('partie ' + pi + ' : aucune phrase surlignée');
        });
        allTexts(lecon).forEach(function (t) {
            if ((String(t).match(/==/g) || []).length % 2) errors.push('surlignage non fermé : ' + String(t).slice(0, 40));
            if (/==|\*|\[\[|\]\]/.test(plainText(t))) errors.push('balise non fermée ou mal imbriquée : ' + String(t).slice(0, 40));
            wordIds(t).forEach(function (id) { if (!mots[id]) errors.push('mot sans définition : ' + id); });
        });
        // Tout mot défini doit être utilisé dans une partie : sinon il n'apparaît ni dans la marge, ni dans les cartes.
        var used = {};
        (lecon.parties || []).forEach(function (p) { wordsOfPart(p).forEach(function (id) { used[id] = true; }); });
        Object.keys(mots).forEach(function (id) { if (!used[id]) errors.push('mot jamais utilisé : ' + id); });
        if (!Array.isArray(lecon.retenir) || lecon.retenir.length < 3) errors.push('il faut au moins trois points à retenir');
        if (!Array.isArray(lecon.quiz) || lecon.quiz.length < 4) errors.push('il faut au moins quatre questions');
        (lecon.quiz || []).forEach(function (q, i) {
            if (!q.question || !q.explication || !Array.isArray(q.reponses) || q.reponses.length < 3 || !q.reponses[q.bonne]) errors.push('question ' + i + ' incomplète');
            else if (new Set(q.reponses).size !== q.reponses.length) errors.push('question ' + i + ' : réponses en double');
        });
        if (!Array.isArray(lecon.sources) || !lecon.sources.length) errors.push('sources manquantes');
        (lecon.evenements || []).forEach(function (id) { if (knownEvents && !knownEvents.has(id)) errors.push('événement introuvable : ' + id); });
        return errors;
    }

    // L'entrée du catalogue d'une leçon.
    function entry(lecon) {
        return { id: lecon.id, classe: lecon.classe, matiere: lecon.matiere, theme: lecon.theme, titre: lecon.titre, resume: lecon.resume,
            minutes: readingMinutes(lecon), evenements: lecon.evenements || [] };
    }

    // Les leçons d'une classe et d'une matière, groupées par thème du programme, dans l'ordre du catalogue.
    function byTheme(catalog, classe, matiere) {
        var out = [];
        (catalog || []).forEach(function (l) {
            if (l.classe !== classe || l.matiere !== matiere) return;
            var g = out.filter(function (x) { return x.theme === l.theme; })[0];
            if (!g) { g = { theme: l.theme, lecons: [] }; out.push(g); }
            g.lecons.push(l);
        });
        return out;
    }

    // Les leçons qui racontent un événement (un même fait a un identifiant par thème : voir LinkedEvents.idsFor).
    function forEvent(catalog, eventIds) {
        var ids = [].concat(eventIds || []).filter(Boolean);
        return (catalog || []).filter(function (l) { return ids.some(function (id) { return (l.evenements || []).indexOf(id) !== -1; }); });
    }

    // La leçon qui suit dans la même matière et la même classe.
    function next(catalog, id) {
        var cur = (catalog || []).filter(function (l) { return l.id === id; })[0];
        if (!cur) return null;
        var list = catalog.filter(function (l) { return l.classe === cur.classe && l.matiere === cur.matiere; });
        return list[list.indexOf(cur) + 1] || null;
    }

    return {
        WORDS_PER_MINUTE: WORDS_PER_MINUTE, MATIERES: MATIERES, CLASSES: CLASSES, CLASSES_LYCEE: CLASSES_LYCEE,
        parseInline: parseInline, plainText: plainText, countWords: countWords, highlights: highlights, wordCount: wordCount,
        readingMinutes: readingMinutes, wordsOfPart: wordsOfPart, cartes: cartes, validate: validate, entry: entry,
        byTheme: byTheme, forEvent: forEvent, next: next
    };
}));
