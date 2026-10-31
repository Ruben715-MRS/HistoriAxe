// =========================================================================
// === HISTORIAXE — « MOTS ESSENTIELS » : LES RÈGLES DU JEU DE VOCABULAIRE HÉBREU (sans DOM) ===
// =========================================================================
// Un jeu de réflexion, sans minuteur : on apprend les mots les plus fréquents de la Torah (les niveaux de fréquence du
// dictionnaire, js/lexiconCore.js). Ici, seulement les règles (états purs, sans DOM ni stockage) ; l'écran est dans
// js/app/lexicon-game.js. Testé dans tests/lexiconGameCore.test.js.
//
// Ce qu'on apprend : le mot hébreu vocalisé et sa traduction. La transcription n'est jamais montrée (un joueur qui veut apprendre
// un mot sait déjà le prononcer). Dix questions à quatre choix ; une bonne réponse vaut 100 points.
//
// Les mots du jeu (`isPlayable`) : les noms communs, verbes, adjectifs, adverbes et nombres. Sont écartés les noms propres et
// divins (Moïse, Israël, le Tétragramme… : on les lit, on ne les apprend pas comme du vocabulaire) et les mots outils (« sur »,
// « vers », « que », la marque du complément d'objet… : « marque du complément d'objet » est une mauvaise question de traduction).
//
// La mémoire (étape 2) : la même répétition espacée que pour les événements (js/srs.js, boîtes de Leitner à échéances). Un mot raté
// retombe en boîte 1 et revient le lendemain ; un mot réussi à l'échéance monte d'une boîte (1, 3, 7, 14, puis 30 jours). Un mot est
// « maîtrisé » à partir de la boîte 4 : trois révisions réussies, espacées. Chaque partie mêle, dans cet ordre de priorité, les mots
// à réviser aujourd'hui, au moins deux mots nouveaux (jusqu'à cinq, les plus fréquents d'abord) tant qu'il en reste, puis des mots déjà vus
// pour renforcer. La progression se range par numéro de Strong et se synchronise avec le compte (js/storage.js, `LEXICON_KEY`).
//
// Pas d'ambiguïté : deux mots qui partagent une traduction (« homme » pour אִישׁ et אָדָם, « avec », « moi ») ne sont jamais
// proposés ensemble, et leur libellé reçoit une seconde traduction (« homme, mari » / « homme, être humain ») pour qu'une seule
// réponse soit juste.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./lexiconCore.js'), require('./arcadeCore.js'), require('./srs.js'));
    else root.LexiconGameCore = factory(root.LexiconCore, root.ArcadeCore, root.SRS);
}(typeof self !== 'undefined' ? self : this, function (Lexicon, Arcade, SRS) {
    'use strict';

    var ROUNDS = 10;          // questions par partie
    var CHOICES = 4;          // réponses proposées
    var POINTS = 100;         // par bonne réponse
    var MASTERED_BOX = 4;     // boîte à partir de laquelle un mot est « maîtrisé » (intervalle de 14 jours atteint)
    var NEW_PER_SESSION = 5;  // mots nouveaux au plus par partie…
    var MIN_NEW = 2;          // …et au moins deux tant qu'il en reste, même quand beaucoup de mots sont à réviser

    // --- Quels mots jouer -----------------------------------------------------------------------------------------------
    function isName(e) { return /^(nom propre|nom divin|nom \(peuple\)|titre)/.test(e.pos); }
    function isFunctionWord(e) { return /^(préposition|particule|pronom|interjection|conjonction|adverbe de négation)/.test(e.pos); }
    function isPlayable(e) {
        return !isName(e) && !isFunctionWord(e) && !/araméen/.test(e.pos) && /^(verbe|nom|adjectif|adverbe|numéral)/.test(e.pos);
    }

    // Le genre d'un mot : les mauvaises réponses sont de même genre que la bonne (un verbe parmi des verbes).
    function kindOf(e) {
        if (/^verbe/.test(e.pos)) return 'verbe';
        if (/numéral/.test(e.pos)) return 'nombre';
        if (/^adjectif/.test(e.pos)) return 'adjectif';
        if (/^adverbe/.test(e.pos)) return 'adverbe';
        return 'nom';
    }

    // Les mots jouables d'un niveau de fréquence (3 : très fréquents, 2 : courants), du plus fréquent au moins fréquent.
    function poolOf(level) {
        return Lexicon.ENTRIES.filter(function (e) { return e.level === level && isPlayable(e); });
    }

    // --- Le libellé d'une traduction -------------------------------------------------------------------------------------
    function glossKeys(e) { return e.fr.map(Lexicon.normalizeFrench); }
    function overlaps(a, b) {
        var kb = glossKeys(b);
        return glossKeys(a).some(function (k) { return kb.indexOf(k) >= 0; });
    }

    // Combien de mots jouables partagent chaque première traduction : si plusieurs, on ajoute la seconde au libellé.
    var firstCount = null;
    function countFirsts() {
        firstCount = {};
        Lexicon.ENTRIES.filter(isPlayable).forEach(function (e) {
            var k = Lexicon.normalizeFrench(e.fr[0]);
            firstCount[k] = (firstCount[k] || 0) + 1;
        });
    }

    // La traduction affichée comme réponse : la première, plus la seconde si la première est ambiguë.
    function labelOf(e) {
        if (!firstCount) countFirsts();
        var shared = firstCount[Lexicon.normalizeFrench(e.fr[0])] > 1;
        return shared && e.fr.length > 1 ? e.fr[0] + ', ' + e.fr[1] : e.fr[0];
    }

    // --- Les mauvaises réponses ------------------------------------------------------------------------------------------
    // `count` mots du `pool`, de même genre que `word` d'abord, qui ne partagent aucune traduction avec lui et dont le libellé diffère.
    function distractors(word, pool, rng, count) {
        var taken = {};
        taken[labelOf(word)] = true;
        var candidates = Arcade.shuffle(pool.filter(function (e) {
            return e.strong !== word.strong && !overlaps(word, e);
        }), rng);
        var same = candidates.filter(function (e) { return kindOf(e) === kindOf(word); });
        var other = candidates.filter(function (e) { return kindOf(e) !== kindOf(word); });
        var out = [];
        same.concat(other).forEach(function (e) {
            var label = labelOf(e);
            if (out.length >= count || taken[label]) return;
            taken[label] = true;
            out.push(e);
        });
        return out;
    }

    // --- La progression ------------------------------------------------------------------------------------------------------
    // { v: 1, words: { <numéro de Strong>: { box, lastReviewed, failCount, successCount } } } : tout ce qui est abîmé est écarté.
    function normalizeProgress(raw) {
        var out = { v: 1, words: {} };
        var words = raw && typeof raw === 'object' && raw.words && typeof raw.words === 'object' ? raw.words : {};
        Object.keys(words).forEach(function (id) {
            var e = words[id];
            if (!/^H\d+$/.test(id) || !e || typeof e !== 'object') return;
            out.words[id] = {
                box: Math.min(SRS.MAX_BOX, Math.max(1, Math.round(e.box) || 1)),
                lastReviewed: e.lastReviewed > 0 ? e.lastReviewed : 0,
                failCount: e.failCount > 0 ? Math.floor(e.failCount) : 0,
                successCount: e.successCount > 0 ? Math.floor(e.successCount) : 0
            };
        });
        return out;
    }

    function isMastered(entry) { return !!entry && entry.box >= MASTERED_BOX; }

    // Une réponse sur un mot : la progression suivante (rien n'est écrit : voir `lexiconRecord` dans js/storage.js pour la version stockée).
    function recordResult(progress, strong, right, now) {
        var next = normalizeProgress(progress);
        next.words[strong] = SRS.applyResult(next.words[strong], !!right, now);
        return next;
    }

    // Le bilan d'un niveau : { total, mastered, learning (vus, pas encore maîtrisés), unseen, due (vus et à réviser aujourd'hui) }.
    function summary(progress, level, now) {
        var p = normalizeProgress(progress);
        var t = now || Date.now();
        var out = { total: 0, mastered: 0, learning: 0, unseen: 0, due: 0 };
        poolOf(level === 2 ? 2 : 3).forEach(function (e) {
            var entry = p.words[e.strong];
            out.total += 1;
            if (!entry) { out.unseen += 1; return; }
            if (isMastered(entry)) out.mastered += 1; else out.learning += 1;
            if (SRS.isDue(entry, t)) out.due += 1;
        });
        return out;
    }

    // Les mots d'une partie : `{ progress, level, now, rng, rounds }` → { wordIds, due, fresh, extra }.
    //  1. les mots à réviser aujourd'hui, les plus fragiles d'abord (boîte basse, puis plus long retard) ;
    //  2. des mots nouveaux (au moins deux tant qu'il en reste, au plus cinq), les plus fréquents d'abord ;
    //  3. des mots déjà vus et pas encore dus, pour renforcer ;
    //  4. enfin, si la partie n'est pas pleine, d'autres mots nouveaux.
    // L'ordre final est mélangé : les mots nouveaux ne s'amassent pas au début.
    function chooseSession(options) {
        var random = options.rng || Math.random;
        var now = options.now || Date.now();
        var rounds = options.rounds || ROUNDS;
        var level = options.level === 2 ? 2 : 3;
        var p = normalizeProgress(options.progress);
        var seen = [], unseen = [];
        poolOf(level).forEach(function (e) { (p.words[e.strong] ? seen : unseen).push(e); });
        var due = seen.filter(function (e) { return SRS.isDue(p.words[e.strong], now); }).sort(function (a, b) {
            return SRS.compareUrgency({ entry: p.words[a.strong] }, { entry: p.words[b.strong] });
        });
        var notDue = seen.filter(function (e) { return due.indexOf(e) < 0; });
        var reserved = Math.min(MIN_NEW, unseen.length);
        var picks = due.slice(0, rounds - reserved);
        var fresh = unseen.slice(0, Math.min(unseen.length, rounds - picks.length, NEW_PER_SESSION));
        picks = picks.concat(fresh);
        var extra = Arcade.shuffle(notDue, random).slice(0, rounds - picks.length);
        picks = picks.concat(extra);
        if (picks.length < rounds) {
            var more = unseen.slice(fresh.length, fresh.length + rounds - picks.length);
            fresh = fresh.concat(more);
            picks = picks.concat(more);
        }
        return {
            wordIds: Arcade.shuffle(picks, random).map(function (e) { return e.strong; }),
            due: Math.min(due.length, rounds - reserved), fresh: fresh.length, extra: extra.length
        };
    }

    // --- La partie ---------------------------------------------------------------------------------------------------------
    // Une question « que veut dire ce mot ? » : le mot hébreu vocalisé, quatre traductions (une seule juste).
    function makeQuestion(word, pool, rng) {
        var wrong = distractors(word, pool, rng, CHOICES - 1);
        var options = Arcade.shuffle([word].concat(wrong), rng).map(function (e) { return { strong: e.strong, label: labelOf(e) }; });
        return {
            type: 'he-fr',
            strong: word.strong,
            word: word,
            options: options,
            answer: options.findIndex(function (o) { return o.strong === word.strong; })
        };
    }

    // `options` : { level: 3, rng, rounds, wordIds } ; `wordIds` (numéros de Strong), s'il est donné, fixe les mots et leur ordre.
    // Les distractors viennent du niveau choisi, complété par les mots jouables des autres niveaux si le niveau est trop petit.
    function createGame(options) {
        options = options || {};
        var random = options.rng || Math.random;
        var level = options.level === 2 ? 2 : 3;
        var pool = poolOf(level);
        var everyone = Lexicon.ENTRIES.filter(isPlayable);
        var byStrong = {};
        everyone.forEach(function (e) { byStrong[e.strong] = e; });
        var rounds = options.rounds || ROUNDS;
        var words = options.wordIds
            ? options.wordIds.map(function (id) { return byStrong[id]; }).filter(Boolean)
            : Arcade.shuffle(pool, random);
        words = words.slice(0, rounds);
        var distractPool = pool.length >= 12 ? pool : everyone;
        var questions = words.map(function (w) { return makeQuestion(w, distractPool, random); });
        return {
            level: level, questions: questions, index: 0, score: 0, found: 0, results: [], resolved: null, picked: null,
            over: !questions.length, empty: !questions.length
        };
    }

    function question(state) { return state.questions[state.index] || null; }

    // Répond en choisissant une proposition (0 à 3). Renvoie la liste des événements : ['right'] ou ['wrong'] ; vide si rien ne se passe.
    function answer(state, choice) {
        var q = question(state);
        if (state.over || !q || state.resolved || !(choice >= 0 && choice < q.options.length)) return [];
        var right = choice === q.answer;
        state.resolved = right ? 'right' : 'wrong';
        state.picked = choice;
        if (right) { state.score += POINTS; state.found += 1; }
        state.results.push({ strong: q.strong, right: right, type: q.type });
        return [state.resolved];
    }

    // Passe à la question suivante. Renvoie ['done'] à la fin de la partie, [] si elle continue (ou si la question n'est pas répondue).
    function next(state) {
        if (state.over || !state.resolved) return [];
        state.resolved = null;
        state.picked = null;
        state.index += 1;
        if (state.index >= state.questions.length) { state.over = true; return ['done']; }
        return [];
    }

    return {
        ROUNDS: ROUNDS, CHOICES: CHOICES, POINTS: POINTS, MASTERED_BOX: MASTERED_BOX, NEW_PER_SESSION: NEW_PER_SESSION, MIN_NEW: MIN_NEW,
        normalizeProgress: normalizeProgress, isMastered: isMastered, recordResult: recordResult, summary: summary, chooseSession: chooseSession,
        isName: isName, isFunctionWord: isFunctionWord, isPlayable: isPlayable, kindOf: kindOf, poolOf: poolOf,
        labelOf: labelOf, overlaps: overlaps, distractors: distractors,
        createGame: createGame, question: question, answer: answer, next: next
    };
}));
