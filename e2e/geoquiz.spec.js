// Le quiz des pays (js/modes/geoquiz.js, js/geoQuizSessionCore.js) : réglages, partie, points, records, révision des erreurs, chrono,
// panaché, scores. Le moteur de questions est testé dans tests/geoQuizCore.test.js et tests/geoQuizSessionCore.test.js.

const { test, expect, visibleScreen, launchGeoGame, reglageChip, openGeoCollection, openSalleDeJeux } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        ['historiaxe_geoquiz_v1', 'historiaxe_geoquiz_prefs_v1'].forEach(k => localStorage.removeItem(k));
        showScreen('screen-categories');
        initCategories();
    });
});

async function openQuiz(page) {
    await openGeoCollection(page, 'Quiz des pays');
    expect(await visibleScreen(page)).toBe('screen-geoquiz');
}

// Les jeux se lancent par le panneau commun des jeux de géographie (js/app/geo-launch.js). `regle` note un réglage, que le prochain
// lancement (`play`) applique dans le panneau avant « Jouer ».
const pending = new WeakMap();
const regle = (page, row, label) => { pending.set(page, (pending.get(page) || []).concat([[row, label]])); };
const GAME = {
    'QCM': ['geoquiz.names', [['answer', 'Choisir']]],
    'Saisie libre': ['geoquiz.names', [['answer', 'Taper']]],
    'Drapeau': ['geoquiz.flag'],
    'Panaché': ['geoquiz.mix', [['players', 'Seul'], ['pace', 'Sans chrono']]],
    'Rafale': ['geoquiz.mix', [['players', 'Seul'], ['pace', 'Rafale 60 s']]],
    'Survie': ['geoquiz.mix', [['players', 'Seul'], ['pace', 'Survie 3 vies']]],
    'Fêtes nationales': ['geoquiz.fete'],
    'Qui suis-je': ['geoquiz.who'],
    'Pays mystère': ['geoquiz.mystery'],
    'Carte → nom': ['geoquiz.mapname'],
    'Voisins': ['geoquiz.neighbor'],
    'Plus ou moins': ['geoquiz.more'],
    'Chefs d': ['geoquiz.leader'],
    'Classer par superficie': ['geoquiz.area'],
    'Classer par population': ['geoquiz.pop']
};
async function play(page, label, opts) {
    const [id, base = []] = GAME[label];
    const reglages = (pending.get(page) || []).concat(base);
    pending.delete(page);
    await launchGeoGame(page, id, reglages, opts);
}

// L'indice de la bonne réponse de la question affichée (QCM et drapeau).
const correctIndex = page => page.evaluate(() => {
    const q = geoQuizQuestions[geoQuizIndex];
    return q.options.findIndex(o => o.id === (q.right || q.target));
});

// Joue la question affichée : bonne réponse, ou mauvaise si `right` est faux ; touche le centre du pays pour la carte.
async function playQuestion(page, right) {
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    const kind = await page.evaluate(() => geoQuizQuestions[geoQuizIndex].kind);
    if (kind === 'typed') {
        const answer = await page.evaluate(() => geoQuizQuestions[geoQuizIndex].answers[0]);
        await page.locator('#geoquiz-typed-input').fill(right ? answer : 'zzzz');
        await page.locator('#geoquiz-typed-input').press('Enter');
    } else if (kind === 'map') {
        await page.evaluate(right => {
            const q = geoQuizQuestions[geoQuizIndex];
            const target = countriesData.byId.get(q.target);
            // Une mauvaise réponse : le point opposé de la planète. La longitude bascule vraiment d'un demi-tour : en ne
            // changeant que le signe de la latitude, un pays sur l'équateur était touché quand même, et comptait juste.
            const antipodeLon = target.c[0] > 0 ? target.c[0] - 180 : target.c[0] + 180;
            geoQuizTap(right ? target.c[0] : antipodeLon, right ? target.c[1] : -target.c[1]);
        }, right);
    } else if (kind === 'who' && !right) {
        // « Qui suis-je ? » : chaque erreur montre un indice de plus ; quand il ne reste que la bonne réponse, on la choisit.
        const good = await correctIndex(page);
        const buttons = page.locator('#geoquiz-options .quiz-option');
        for (let k = 0; k < 4 && !(await page.locator('#geoquiz-next').isVisible()); k++) {
            if (k !== good) await buttons.nth(k).click();
        }
        if (!(await page.locator('#geoquiz-next').isVisible())) await buttons.nth(good).click();
    } else {
        const good = await correctIndex(page);
        const count = await page.locator('#geoquiz-options .quiz-option').count();
        await page.locator('#geoquiz-options .quiz-option').nth(right ? good : (good + 1) % count).click();
    }
    await page.locator('#geoquiz-next').click();
}

test('le menu range les jeux par façon de jouer ; le panneau propose les seuls réglages du jeu (sans chrono par défaut) et les retient', async ({ page }) => {
    await openQuiz(page);
    await expect(page.locator('#geolaunch-geoquiz .gl-group-title')).toHaveText(['Situer', 'Reconnaître', 'Nommer', 'Comparer', 'Enquêter', 'Tout mélanger']);
    await expect(page.locator('#geolaunch-geoquiz .gl-card')).toHaveCount(13);
    await expect(page.locator('#geoquiz-menu > .btn')).toHaveCount(4);   // défi du jour, pays faibles, maîtrise, « Mes scores »
    await launchGeoGame(page, 'geoquiz.names', [], { jouer: false });
    await expect(page.locator('#geolaunch-title')).toHaveText('Capitales, monnaies, langues');
    await expect(page.locator('#geolaunch-verb')).toHaveText('Nommer');
    for (const [row, label] of [['zone', 'Monde'], ['level', 'Facile'], ['length', '10'], ['pace', 'Sans chrono'], ['answer', 'Choisir']]) {
        await expect(reglageChip(page, row, label)).toHaveAttribute('aria-pressed', 'true');
    }
    await expect(page.locator('#geolaunch-sheet [data-row="zone"] .geoquiz-chip')).toHaveCount(6);   // le monde, l'Afrique, les Amériques, l'Asie, l'Europe, l'Océanie
    // Rafale et Survie n'appartiennent qu'à « Tout mélanger » : ici, quatre valeurs de rythme.
    await expect(page.locator('#geolaunch-sheet [data-row="pace"] .geoquiz-chip')).toHaveCount(4);
    const levelHint = page.locator('#geolaunch-sheet [data-row="level"] .gl-row-hint');
    await expect(levelHint).toContainText(/20 %.*\d+ pays/);   // facile : 20 % des pays de la zone
    await reglageChip(page, 'level', 'Difficile').click();
    await expect(levelHint).toContainText(/Tous les \d+ pays/);   // difficile : tout le continent
    await reglageChip(page, 'pace', '7 s').click();
    await reglageChip(page, 'zone', 'Europe').click();
    await expect(reglageChip(page, 'zone', 'Europe')).toHaveAttribute('aria-pressed', 'true');
    await expect(reglageChip(page, 'zone', 'Monde')).toHaveAttribute('aria-pressed', 'false');
    await expect(reglageChip(page, 'zone', 'Europe')).toBeFocused();   // le clavier reste sur le choix qu'on vient de faire
    await page.keyboard.press('Escape');
    await expect(page.locator('#geolaunch-sheet')).toBeHidden();
    await expect(page.locator('[data-game="geoquiz.names"]')).toBeFocused();
    // Le Pays mystère n'a pas de chrono : pas de ligne « Rythme ».
    await launchGeoGame(page, 'geoquiz.mystery', [], { jouer: false });
    await expect(page.locator('#geolaunch-sheet [data-row="pace"]')).toHaveCount(0);
    await page.locator('#geolaunch-sheet .gl-close').click();
    // Les réglages restent sur l'appareil : ils survivent à un retour au menu.
    await page.locator('#screen-geoquiz .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-geo');
    await openGeoCollection(page, 'Quiz des pays');
    await launchGeoGame(page, 'geoquiz.flag', [], { jouer: false });
    await expect(reglageChip(page, 'level', 'Difficile')).toHaveAttribute('aria-pressed', 'true');
    await expect(reglageChip(page, 'pace', '7 s')).toHaveAttribute('aria-pressed', 'true');
    const prefs = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_prefs_v1')));
    expect(prefs).toEqual({ zone: 'europe', level: 'hard', length: 10, timer: 7 });
});

test('« Tout mélanger » : Rafale et Survie se jouent seul ; à deux, elles se grisent', async ({ page }) => {
    await openQuiz(page);
    await launchGeoGame(page, 'geoquiz.mix', [['pace', 'Rafale 60 s']], { jouer: false });
    await expect(page.locator('#geolaunch-sheet [data-row="length"]')).toHaveCount(0);   // la Rafale dure 60 secondes
    await reglageChip(page, 'players', 'À deux').click();
    await expect(reglageChip(page, 'pace', 'Rafale 60 s')).toBeDisabled();
    await expect(reglageChip(page, 'pace', 'Survie 3 vies')).toBeDisabled();
    await expect(page.locator('#geolaunch-sheet [data-row="length"]')).toHaveCount(1);
    await expect(page.locator('#geoquiz-duel-p1')).toBeVisible();
});

test('QCM sans faute : points avec série, premier record enregistré, synchronisé avec le compte', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await play(page, 'QCM');
    await expect(page.locator('#geoquiz-progress')).toHaveText('Question 1 sur 5');
    await expect(page.locator('#geoquiz-timer')).toBeHidden();
    for (let i = 0; i < 5; i++) {
        await expect(page.locator('#geoquiz-progress')).toHaveText(`Question ${i + 1} sur 5`);
        await playQuestion(page, true);
    }
    // 100 + 110 + 120 + 130 + 140
    await expect(page.locator('#geoquiz-score')).toHaveText('600 pts');
    await expect(page.locator('#geoquiz-detail')).toContainText('5 bonne(s) réponse(s) sur 5 · meilleure série : 5');
    await expect(page.locator('#geoquiz-record')).toContainText('Premier score enregistré');
    await expect(page.locator('#geoquiz-errors-title')).toHaveText('Sans faute : bravo !');
    await expect(page.locator('#geoquiz-replay-errors')).toBeHidden();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(saved.best['qcm|world|easy|5|0'].score).toBe(600);
    expect(saved.history).toHaveLength(1);
    // Le compte : la clé fait partie de ce qui est envoyé au cloud.
    expect(await page.evaluate(() => Object.keys(exportSyncableState()))).toContain('historiaxe_geoquiz_v1');
});

test('les erreurs se listent et se rejouent, sans enregistrer la partie de révision ; le record ne baisse pas', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await play(page, 'Drapeau');
    for (let i = 0; i < 5; i++) await playQuestion(page, i >= 2);   // deux erreurs, puis trois bonnes réponses
    await expect(page.locator('#geoquiz-errors-title')).toHaveText('À revoir');
    await expect(page.locator('#geoquiz-errors li')).toHaveCount(2);
    await expect(page.locator('#geoquiz-errors li').first()).toContainText(/bonne réponse/i);
    await expect(page.locator('#geoquiz-errors li').first()).toContainText(/votre réponse/i);
    await expect(page.locator('#geoquiz-score')).toHaveText('330 pts');   // 0 + 0 + 100 + 110 + 120
    const first = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(first.history).toHaveLength(1);
    // Rejouer les deux erreurs : une partie de révision, qui ne s'enregistre pas.
    await page.locator('#geoquiz-replay-errors').click();
    await expect(page.locator('#geoquiz-progress')).toHaveText('Question 1 sur 2');
    await playQuestion(page, true);
    await playQuestion(page, true);
    await expect(page.locator('#geoquiz-record')).toContainText('Partie de révision');
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(after.history).toHaveLength(1);
    // « Rejouer » relance une vraie partie (nouvelles questions, même forme), enregistrée.
    await page.locator('#geoquiz-end .btn', { hasText: /^Rejouer$/ }).click();
    await expect(page.locator('#geoquiz-progress')).toHaveText('Question 1 sur 5');
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-record')).toContainText('Nouveau record');
    const final = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(final.history).toHaveLength(2);
    expect(final.best['flag|world|easy|5|0'].score).toBe(600);
});

test('chrono : la barre s\'affiche, un temps écoulé compte comme une erreur sans réponse', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    regle(page, 'pace', '15 s');
    await play(page, 'QCM');
    await expect(page.locator('#geoquiz-timer')).toBeVisible();
    await expect(page.locator('#geoquiz-timer-text')).toHaveText(/^1[45] s$/);
    // On fait écouler le temps de la question affichée.
    await page.evaluate(() => { geoQuizTimerStart -= 20000; });
    await expect(page.locator('#geoquiz-feedback')).toContainText('Temps écoulé', { timeout: 3000 });
    await expect(page.locator('#geoquiz-options .quiz-option.correct')).toHaveCount(1);
    await expect(page.locator('#geoquiz-options .quiz-option:not([disabled])')).toHaveCount(0);
    await expect(page.locator('#geoquiz-points')).toHaveText('0 pts');
    await page.locator('#geoquiz-next').click();
    // Une réponse rapide rapporte le bonus de vitesse : 300 / 15 s = 20 points au plus (100 points à 3 s, 43 à 7 s).
    await playQuestion(page, true);
    const points = await page.evaluate(() => geoQuizAnswers[1].points);
    expect(points).toBeGreaterThanOrEqual(110);
    expect(points).toBeLessThanOrEqual(120);
    for (let i = 0; i < 3; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-errors-title')).toHaveText('À revoir');
    await expect(page.locator('#geoquiz-errors li').first()).toContainText('temps écoulé');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(Object.keys(saved.best)).toEqual(['qcm|world|easy|5|15']);
});

test('panaché : plusieurs formes dans une partie, chacune jouable, puis le score est enregistré', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '20');
    await play(page, 'Panaché');
    await expect(page.locator('#geoquiz-progress')).toHaveText('Question 1 sur 20');
    const kinds = await page.evaluate(() => geoQuizQuestions.map(q => q.kind));
    expect(kinds).toHaveLength(20);
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(2);
    expect(kinds.every(k => ['qcm', 'flag', 'map', 'mapname', 'typed', 'fete', 'who', 'neighbor', 'more'].includes(k))).toBe(true);
    const targets = await page.evaluate(() => geoQuizQuestions.map(q => q.target));
    expect(new Set(targets).size).toBe(20);
    for (let i = 0; i < 20; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-score')).toContainText(/^\d+ pts$/);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(Object.keys(saved.best)[0]).toBe('mix|world|easy|20|0');
});

test('la zone et la difficulté bornent les pays interrogés ; la Palestine n\'est jamais interrogée', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'zone', 'Afrique');
    regle(page, 'level', 'Moyen');
    regle(page, 'length', '20');
    await play(page, 'QCM');
    await expect(page.locator('#geoquiz-progress')).toHaveText('Question 1 sur 20');
    const check = await page.evaluate(() => {
        const ids = geoQuizQuestions.map(q => q.target);
        return {
            allAfrica: ids.every(id => countriesData.byId.get(id).cont === 'Afrique'),
            palestine: GeoQuizSessionCore.quizPool(countriesData.facts, { level: 'hard' }).some(c => c.id === 'PSX'),
            withTerritories: GeoQuizSessionCore.quizPool(countriesData.facts, { level: 'hard' }).some(c => c.id === 'TWN')
        };
    });
    expect(check.allAfrica).toBe(true);
    expect(check.palestine).toBe(false);
    expect(check.withTerritories).toBe(true);
});

test('« Mes scores » : les records par réglage et les dernières parties ; vide au départ', async ({ page }) => {
    await openQuiz(page);
    await page.locator('#geoquiz-menu .btn', { hasText: 'Mes scores' }).click();
    await expect(page.locator('#geoquiz-scores-none')).toBeVisible();
    await page.locator('#geoquiz-scores .btn').click();
    regle(page, 'length', '5');
    await play(page, 'QCM');
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();
    await page.locator('#geoquiz-menu .btn', { hasText: 'Mes scores' }).click();
    await expect(page.locator('#geoquiz-scores-none')).toBeHidden();
    await expect(page.locator('#geoquiz-records li')).toHaveCount(1);
    await expect(page.locator('#geoquiz-records li').first()).toContainText('600 pts');
    await expect(page.locator('#geoquiz-records li').first()).toContainText('QCM · Monde · Facile · 5 questions · Sans chrono');
    await expect(page.locator('#geoquiz-recent li')).toHaveCount(1);
});

// --- Les nouveaux modes -------------------------------------------------------------------------

// Lance une forme et attend que la partie soit affichée (sinon les questions ne sont pas encore tirées).
const startForm = async (page, label) => {
    await play(page, label);
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
};
const strip = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

test('saisie libre : accents, majuscules et fautes légères tolérés ; « je ne sais pas » et mauvaise réponse listées', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await startForm(page, 'Saisie libre');
    await expect(page.locator('#geoquiz-typed')).toBeVisible();
    await expect(page.locator('#geoquiz-options')).toBeHidden();
    // 1. une mauvaise réponse
    await page.locator('#geoquiz-typed-input').fill('zzzz');
    await page.locator('#geoquiz-typed .btn', { hasText: 'Valider' }).click();
    await expect(page.locator('#geoquiz-feedback')).toContainText('La bonne réponse était');
    await page.locator('#geoquiz-next').click();
    // 2. « Je ne sais pas »
    await page.locator('#geoquiz-typed .btn', { hasText: 'Je ne sais pas' }).click();
    await expect(page.locator('#geoquiz-feedback')).toContainText('La bonne réponse était');
    await expect(page.locator('#geoquiz-typed-input')).toBeDisabled();
    await page.locator('#geoquiz-next').click();
    // 3. sans accents ni majuscules, 4. avec majuscules, 5. exactement comme dans l'Atlas
    for (const mode of ['strip', 'upper', 'exact']) {
        const answer = await page.evaluate(() => geoQuizQuestions[geoQuizIndex].answers[0]);
        await page.locator('#geoquiz-typed-input').fill(mode === 'strip' ? strip(answer) : mode === 'upper' ? answer.toUpperCase() : answer);
        await page.locator('#geoquiz-typed-input').press('Enter');
        await expect(page.locator('#geoquiz-feedback')).toContainText('Bonne réponse');
        await page.locator('#geoquiz-next').click();
    }
    await expect(page.locator('#geoquiz-score')).toHaveText('330 pts');   // 0 + 0 + 100 + 110 + 120
    await expect(page.locator('#geoquiz-errors li')).toHaveCount(2);
    await expect(page.locator('#geoquiz-errors li').first()).toContainText('votre réponse : zzzz');
    await expect(page.locator('#geoquiz-errors li').nth(1)).toContainText('sans réponse');
});

test('fêtes nationales : une fête désigne le pays, ou un pays sa fête', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await startForm(page, 'Fêtes nationales');
    const kinds = await page.evaluate(() => geoQuizQuestions.map(q => [q.kind, q.ask]));
    expect(kinds).toHaveLength(5);
    expect(kinds.every(([kind, ask]) => kind === 'fete' && (ask === 'name' || ask === 'fete'))).toBe(true);
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-score')).toHaveText('600 pts');
});

test('qui suis-je ? : un indice de plus à chaque erreur ou à la demande ; chaque indice caché rapporte des points', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await startForm(page, 'Qui suis-je');
    await expect(page.locator('#geoquiz-clues li')).toHaveCount(1);
    const total = await page.evaluate(() => geoQuizQuestions[geoQuizIndex].clues.length);
    expect(total).toBeGreaterThanOrEqual(4);
    // Une mauvaise réponse : la proposition est écartée, un indice de plus apparaît, la question continue.
    const good = await correctIndex(page);
    await page.locator('#geoquiz-options .quiz-option').nth((good + 1) % 4).click();
    await expect(page.locator('#geoquiz-clues li')).toHaveCount(2);
    await expect(page.locator('#geoquiz-feedback')).toContainText('un indice de plus');
    await expect(page.locator('#geoquiz-options .quiz-option').nth((good + 1) % 4)).toBeDisabled();
    await expect(page.locator('#geoquiz-next')).toBeHidden();
    await page.locator('#geoquiz-options .quiz-option').nth(good).click();
    await page.locator('#geoquiz-next').click();
    const first = await page.evaluate(() => geoQuizAnswers[0].points);
    expect(first).toBe(100 + (total - 2) * 20);
    // La question suivante : demander un indice, puis répondre juste (série de 1 : + 10).
    const total2 = await page.evaluate(() => geoQuizQuestions[geoQuizIndex].clues.length);
    await page.locator('#geoquiz-who-more').click();
    await expect(page.locator('#geoquiz-clues li')).toHaveCount(2);
    await page.locator('#geoquiz-options .quiz-option').nth(await correctIndex(page)).click();
    await page.locator('#geoquiz-next').click();
    expect(await page.evaluate(() => geoQuizAnswers[1].points)).toBe(100 + 10 + (total2 - 2) * 20);
    // Le dernier indice montré : le bouton disparaît.
    for (let i = 0; i < 3; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-score')).toContainText(/^\d+ pts$/);
});

test('pays mystère : distance et direction à chaque proposition, nom inconnu ou déjà proposé refusés', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await startForm(page, 'Pays mystère');
    await expect(page.locator('#geoquiz-mystery')).toBeVisible();
    await expect(page.locator('#geoquiz-timer')).toBeHidden();
    await expect(page.locator('#geoquiz-mystery-tries')).toHaveText('Essai 1 sur 6');
    // Tout nom proposé par la liste de suggestions est reconnu, y compris « Birmanie (Myanmar) » ; chaque moitié l'est aussi.
    expect(await page.evaluate(() => [...document.querySelectorAll('#geoquiz-names option')].map(o => o.value)
        .filter(n => (geoQuizCountryNamed(n) || {}).n !== n))).toEqual([]);
    expect(await page.evaluate(() => ['Birmanie', 'Myanmar'].map(n => geoQuizCountryNamed(n).n))).toEqual(['Birmanie (Myanmar)', 'Birmanie (Myanmar)']);
    const names = await page.evaluate(() => {
        const q = geoQuizQuestions[geoQuizIndex];
        const others = geoQuizEveryCountry().filter(c => c.id !== q.target).slice(0, 8).map(c => c.n);
        return { target: countriesData.byId.get(q.target).n, others };
    });
    const guess = async name => {
        await page.locator('#geoquiz-mystery-input').fill(name);
        await page.locator('#geoquiz-mystery-form .btn').click();
    };
    await guess('Zorglubland');
    await expect(page.locator('#geoquiz-feedback')).toContainText('pas dans la liste');
    await expect(page.locator('#geoquiz-guesses li')).toHaveCount(0);
    await guess(names.others[0]);
    await expect(page.locator('#geoquiz-guesses li')).toHaveCount(1);
    await expect(page.locator('#geoquiz-guesses li').first()).toContainText(/\d.* km .* % de proximité/);
    await expect(page.locator('#geoquiz-mystery-tries')).toHaveText('Essai 2 sur 6');
    await guess(names.others[0]);
    await expect(page.locator('#geoquiz-feedback')).toContainText('déjà proposé');
    await guess(names.target);
    await expect(page.locator('#geoquiz-feedback')).toContainText('Trouvé en 2 essai');
    await expect(page.locator('#geoquiz-points')).toHaveText(`${100 + 4 * 20} pts`);
    await page.locator('#geoquiz-next').click();
    // Six erreurs : le pays est révélé, la question compte pour rien.
    const second = await page.evaluate(() => {
        const q = geoQuizQuestions[geoQuizIndex];
        return { target: countriesData.byId.get(q.target).n, others: geoQuizEveryCountry().filter(c => c.id !== q.target).slice(0, 6).map(c => c.n) };
    });
    for (const name of second.others) await guess(name);
    await expect(page.locator('#geoquiz-feedback')).toContainText(`le pays mystère était ${second.target}`);
    await page.locator('#geoquiz-next').click();
    for (let i = 0; i < 3; i++) {
        const target = await page.evaluate(() => countriesData.byId.get(geoQuizQuestions[geoQuizIndex].target).n);
        await guess(target);
        await page.locator('#geoquiz-next').click();
    }
    await expect(page.locator('#geoquiz-errors li')).toHaveCount(1);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(Object.keys(saved.best)).toEqual(['mystery|world|easy|5|0']);
});

test('carte → nom : le pays est surligné sur la carte, sans nom écrit, quatre noms à choisir', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await startForm(page, 'Carte → nom');
    const started = await page.locator('#geoquiz-play').waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false);
    test.skip(!started, 'la carte (WebGL) n\'est pas disponible dans ce navigateur');
    await expect(page.locator('#geoquiz-locate')).toBeVisible();
    await expect(page.locator('#geoquiz-card')).toBeHidden();
    await expect(page.locator('#geoquiz-options .quiz-option')).toHaveCount(4);
    await expect(page.locator('#geoquiz-locate-ask')).toContainText('Quel est ce pays');
    // Un clic sur la carte ne répond pas : seules les propositions comptent.
    await page.evaluate(() => geoQuizTap(0, 0));
    await expect(page.locator('#geoquiz-feedback')).toHaveText('');
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-score')).toHaveText('600 pts');
});

test('rafale : 60 secondes pour tout, la question suivante arrive seule, la partie s\'arrête au bout du temps', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'pace', '15 s');   // sans effet en Rafale
    await play(page, 'Rafale');
    await expect(page.locator('#geoquiz-timer')).toBeVisible();
    await expect(page.locator('#geoquiz-timer-text')).toHaveText(/^(60|59) s$/);
    await expect(page.locator('#geoquiz-progress')).toHaveText('Question 1');
    for (let i = 1; i <= 3; i++) {
        await page.locator('#geoquiz-options .quiz-option').nth(await correctIndex(page)).click();
        await expect(page.locator('#geoquiz-next')).toBeHidden();
        await expect(page.locator('#geoquiz-progress')).toHaveText(`Question ${i + 1}`, { timeout: 3000 });
    }
    expect(await page.evaluate(() => geoQuizAnswers.map(a => a.points))).toEqual([100, 110, 120]);
    // Le temps s'écoule : la partie s'arrête, la question en cours n'est pas comptée.
    await page.evaluate(() => { geoQuizTimerStart -= 61000; });
    await expect(page.locator('#geoquiz-end')).toBeVisible({ timeout: 3000 });
    await expect(page.locator('#geoquiz-score')).toHaveText('330 pts');
    await expect(page.locator('#geoquiz-detail')).toContainText('3 bonne(s) réponse(s) sur 3 question(s)');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(Object.keys(saved.best)).toEqual(['burst|world|easy|0|0']);
    // Rien ne repart après la fin.
    await page.waitForTimeout(1600);
    await expect(page.locator('#geoquiz-end')).toBeVisible();
});

test('survie : trois vies, une par erreur ; la partie finit à la dernière', async ({ page }) => {
    await openQuiz(page);
    await play(page, 'Survie');
    await expect(page.locator('#geoquiz-lives')).toHaveAttribute('aria-label', 'Vies : 3');
    await playQuestion(page, true);
    await expect(page.locator('#geoquiz-lives')).toHaveAttribute('aria-label', 'Vies : 3');
    // Trois erreurs : on ne peut plus continuer. (Les formes « qui suis-je ? » et « carte » se jouent différemment : on les passe.)
    let lost = 0;
    while (lost < 3) {
        const kind = await page.evaluate(() => geoQuizQuestions[geoQuizIndex].kind);
        if (kind === 'who') { await playQuestion(page, true); continue; }
        await playQuestion(page, false);
        lost++;
        if (lost < 3) await expect(page.locator('#geoquiz-lives')).toHaveAttribute('aria-label', `Vies : ${3 - lost}`);
    }
    await expect(page.locator('#geoquiz-end')).toBeVisible();
    await expect(page.locator('#geoquiz-errors li')).toHaveCount(3);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));
    expect(Object.keys(saved.best)).toEqual(['survival|world|easy|0|0']);
});

// --- Lot 3 : défi du jour, pays faibles, maîtrise ------------------------------------------------

const quizState = page => page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')));

test('défi du jour : dix questions identiques à chaque tirage, seule la première partie compte, XP et série', async ({ page }) => {
    await openQuiz(page);
    await expect(page.locator('#geoquiz-daily-btn')).toContainText('Quiz géographique du jour');
    await page.locator('#geoquiz-daily-btn').click();
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    const first = await page.evaluate(() => geoQuizQuestions.map(q => q.kind + ':' + q.target));
    expect(first).toHaveLength(10);
    const xpBefore = await page.evaluate(() => gamificationLoad().xp);
    for (let i = 0; i < 10; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-record')).toContainText('Quiz géographique du jour enregistré');
    await expect(page.locator('#geoquiz-record')).toContainText('1 jour');
    await expect(page.locator('#geoquiz-reward')).toContainText('XP');
    expect(await page.evaluate(() => gamificationLoad().xp)).toBeGreaterThan(xpBefore);
    const state = await quizState(page);
    const today = await page.evaluate(() => geoQuizToday());
    expect(state.daily[today].total).toBe(10);
    expect(state.daily[today].correct).toBe(10);
    expect(state.history).toEqual([]);   // ni record ni historique par réglage
    // Rejouer : les mêmes questions, et la partie ne compte plus pour le défi.
    await page.locator('#geoquiz-end .btn', { hasText: 'Rejouer' }).first().click();
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    expect(await page.evaluate(() => geoQuizQuestions.map(q => q.kind + ':' + q.target))).toEqual(first);
    for (let i = 0; i < 10; i++) await playQuestion(page, false);
    await expect(page.locator('#geoquiz-record')).toContainText('Entraînement');
    expect((await quizState(page)).daily[today].correct).toBe(10);
    await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();
    await expect(page.locator('#geoquiz-daily-btn')).toContainText('fait');
    await expect(page.locator('#geoquiz-daily-line')).toContainText('Série : 1');
});

test('pays faibles : les erreurs sont retenues, la révision reprend ces pays, la carte de maîtrise les montre', async ({ page }) => {
    await openQuiz(page);
    await expect(page.locator('#geoquiz-weak-line')).toContainText('Jouez quelques parties');
    regle(page, 'length', '5');
    await play(page, 'QCM');
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    const missed = await page.evaluate(() => geoQuizQuestions.map(q => q.target));
    for (let i = 0; i < 5; i++) await playQuestion(page, false);
    const state = await quizState(page);
    expect(Object.keys(state.countries).sort()).toEqual(missed.slice().sort());
    expect(state.countries[missed[0]]).toMatchObject({ n: 1, ok: 0, run: '0' });
    await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();
    await expect(page.locator('#geoquiz-weak-line')).toContainText('5 pays à revoir · 0 maîtrisés');
    // La carte de maîtrise : tous les pays, les cinq ratés « à revoir ».
    await page.locator('#geoquiz-menu .btn', { hasText: 'Ma maîtrise des pays' }).click();
    await expect(page.locator('#geoquiz-mastery-total')).toContainText('0 pays maîtrisés sur');
    await expect(page.locator('.geoquiz-cell.geoquiz-m-weak')).toHaveCount(5);
    expect(await page.locator('.geoquiz-cell').count()).toBeGreaterThan(190);
    await expect(page.locator('#geoquiz-mastery-legend')).toContainText('À revoir : 5');
    await page.locator('#geoquiz-mastery .btn', { hasText: 'Retour aux réglages' }).click();
    // La révision : ces cinq pays, d'abord ; la partie n'entre pas dans les records.
    await page.locator('#geoquiz-menu .btn', { hasText: 'Réviser mes pays faibles' }).click();
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    expect((await page.evaluate(() => geoQuizQuestions.map(q => q.target))).sort()).toEqual(missed.slice().sort());
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-record')).toContainText('Partie de révision');
    const after = await quizState(page);
    expect(after.history).toHaveLength(1);   // seule la première partie (QCM) est enregistrée
    expect(after.countries[missed[0]]).toMatchObject({ n: 2, ok: 1, run: '01' });
});

// --- Lot 4 : voisins, plus ou moins, chefs d'État, duel -----------------------------------------

test('voisins, plus ou moins, chefs d’État : la bonne réponse est celle des données, les erreurs sont listées', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    await startForm(page, 'Voisins');
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    await expect(page.locator('#geoquiz-ask')).toContainText('frontière terrestre');
    await expect(page.locator('#geoquiz-options .quiz-option')).toHaveCount(4);
    const nb = await page.evaluate(() => {
        const q = geoQuizQuestions[geoQuizIndex];
        return { kind: q.kind, ok: countriesData.byId.get(q.target).nb.includes(q.right), bad: q.options.filter(o => o.id !== q.right).some(o => countriesData.byId.get(q.target).nb.includes(o.id)) };
    });
    expect(nb).toEqual({ kind: 'neighbor', ok: true, bad: false });
    await playQuestion(page, false);
    for (let i = 0; i < 4; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-errors li')).toHaveCount(1);
    // Les pays visés par « voisins » nourrissent la maîtrise ; « plus ou moins » et « chefs d'État » non.
    expect(Object.keys((await quizState(page)).countries)).toHaveLength(5);
    await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();

    await startForm(page, 'Plus ou moins');
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    await expect(page.locator('#geoquiz-options .quiz-option')).toHaveCount(2);
    await expect(page.locator('#geoquiz-ask')).toContainText(/plus (peuplé|au nord)/);
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-score')).toContainText('pts');
    expect(Object.keys((await quizState(page)).countries)).toHaveLength(5);
    await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();

    await startForm(page, 'Chefs d');
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    await expect(page.locator('#geoquiz-ask')).toContainText('chef de l');
    await expect(page.locator('#geoquiz-clues li').nth(1)).toContainText(/Année : \d{4}/);
    await expect(page.locator('#geoquiz-options .quiz-option')).toHaveCount(4);
    for (let i = 0; i < 5; i++) await playQuestion(page, true);
    await expect(page.locator('#geoquiz-score')).toContainText('600');
    const records = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('historiaxe_geoquiz_v1')).best));
    expect(records.sort()).toEqual(['leader|world|easy|5|0', 'more|world|easy|5|0', 'neighbor|world|easy|5|0']);
});

test('duel à deux : les joueurs se relaient, chacun ses points et sa série, rien n’est enregistré', async ({ page }) => {
    await openQuiz(page);
    await launchGeoGame(page, 'geoquiz.mix', [['length', '5'], ['players', 'À deux']], { jouer: false });
    await page.locator('#geoquiz-duel-p1').fill('Ana');
    await page.locator('#geoquiz-duel-p2').fill('Ben');
    await page.locator('#geolaunch-play').click();
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    expect(await page.evaluate(() => geoQuizQuestions.length)).toBe(10);
    await expect(page.locator('#geoquiz-progress')).toContainText('Au tour de Ana');
    for (let i = 0; i < 10; i++) {
        await expect(page.locator('#geoquiz-progress')).toContainText(i % 2 ? 'Au tour de Ben' : 'Au tour de Ana');
        await playQuestion(page, i % 2 === 0);
    }
    const result = await page.evaluate(() => ({ scores: geoQuizDuel.scores.slice(), players: geoQuizAnswers.map(a => a.player) }));
    expect(result.players).toEqual([0, 1, 0, 1, 0, 1, 0, 1, 0, 1]);
    const [a, b] = result.scores;
    await expect(page.locator('#geoquiz-score')).toContainText(a === b ? 'Égalité' : (a > b ? 'Ana' : 'Ben') + ' l\'emporte');
    await expect(page.locator('#geoquiz-detail')).toContainText('Ana : ' + a + ' pts');
    await expect(page.locator('#geoquiz-detail')).toContainText('Ben : ' + b + ' pts');
    await expect(page.locator('#geoquiz-record')).toContainText('rien n\'est enregistré');
    expect(await page.evaluate(() => localStorage.getItem('historiaxe_geoquiz_v1'))).toBeNull();
});

test('« Mes scores » : les statistiques par forme, après une partie', async ({ page }) => {
    await openQuiz(page);
    await page.locator('#geoquiz-menu .btn', { hasText: 'Mes scores' }).click();
    await expect(page.locator('#geoquiz-stats-none')).toBeVisible();
    await page.locator('#geoquiz-scores .btn').click();
    regle(page, 'length', '5');
    await play(page, 'QCM');
    await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
    for (let i = 0; i < 4; i++) await playQuestion(page, true);
    await playQuestion(page, false);
    await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();
    await page.locator('#geoquiz-menu .btn', { hasText: 'Mes scores' }).click();
    await expect(page.locator('#geoquiz-stats-none')).toBeHidden();
    await expect(page.locator('#geoquiz-stats-total')).toContainText('1 partie(s) jouée(s) · 80 % de bonnes réponses');
    await expect(page.locator('#geoquiz-stats-forms li').first()).toContainText('QCM');
    await expect(page.locator('#geoquiz-stats-forms li').first()).toContainText('1 partie(s) · 80 % de réussite');
});

test('« Mes scores » : la progression se dessine après deux parties ; les pays classés apparaissent', async ({ page }) => {
    await openQuiz(page);
    regle(page, 'length', '5');
    for (const right of [true, false]) {
        await play(page, 'QCM');
        await page.locator('#geoquiz-play').waitFor({ state: 'visible' });
        for (let i = 0; i < 5; i++) await playQuestion(page, right);
        await page.locator('#geoquiz-end .btn', { hasText: 'Changer de réglage' }).click();
    }
    await page.locator('#geoquiz-menu .btn', { hasText: 'Mes scores' }).click();
    await expect(page.locator('#geoquiz-progress-none')).toBeHidden();
    await expect(page.locator('#geoquiz-progress-chart svg')).toBeVisible();
    await expect(page.locator('#geoquiz-progress-chart .geoquiz-chart-dot')).toHaveCount(2);
    await expect(page.locator('#geoquiz-progress-chart svg')).toHaveAttribute('aria-label', /Progression sur 2 parties/);
});

test('classer par superficie ou par population : 3, 4 ou 5 pays selon la difficulté ; la correction colore chaque carte et donne les chiffres', async ({ page }) => {
    await openQuiz(page);
    for (const [bouton, titre, ordre, unite, ask] of [
        ['Classer par superficie', 'Classer par superficie', 'du plus grand au plus petit', 'km²', 'du plus grand au plus petit'],
        ['Classer par population', 'Classer par population', 'du plus peuplé au moins peuplé', 'habitants', 'du plus peuplé au moins peuplé']
    ]) {
        for (const [level, size] of [['Facile', 3], ['Moyen', 4], ['Difficile', 5]]) {
            regle(page, 'level', level);
            await play(page, bouton);
            expect(await visibleScreen(page)).toBe('screen-rankorder');
            await expect(page.locator('#ro-title')).toHaveText(titre);
            await expect(page.locator('#ro-ask')).toHaveText('Classez ces ' + size + ' pays, ' + ask + '.');
            await expect(page.locator('#ro-options .quiz-option')).toHaveCount(size);
            if (level === 'Facile') {
                // un classement juste : tout est vert, 100 points ; les chiffres sont rappelés dans l'ordre
                const order = await page.evaluate(() => { const q = roQuestions[0]; return q.ids.map(id => q.options.findIndex(o => o.id === id)); });
                for (const i of order) await page.locator('#ro-options .quiz-option').nth(i).click();
                await expect(page.locator('#ro-options .quiz-option.correct')).toHaveCount(3);
                await expect(page.locator('#ro-feedback')).toContainText('3 pays bien placé(s) sur 3 : 100 pts');
                await expect(page.locator('#ro-reveal li')).toHaveCount(3);
                await expect(page.locator('#ro-reveal')).toContainText(unite);
                await expect(page.locator('#ro-reveal')).toContainText(ordre.replace('du plus grand au plus petit', 'Du plus grand au plus petit').replace('du plus peuplé', 'Du plus peuplé'));
                await page.locator('#ro-next').click();
                await expect(page.locator('#ro-progress')).toHaveText('Question 2 sur 10');
                // un classement à l'envers : rouge aux extrémités (le milieu reste vert), moins de points
                const reversed = await page.evaluate(() => { const q = roQuestions[1]; return q.ids.slice().reverse().map(id => q.options.findIndex(o => o.id === id)); });
                for (const i of reversed) await page.locator('#ro-options .quiz-option').nth(i).click();
                await expect(page.locator('#ro-options .quiz-option.wrong')).toHaveCount(2);
                await expect(page.locator('#ro-feedback')).toContainText('1 pays bien placé(s) sur 3 : 33 pts');
            }
            await page.locator('#screen-rankorder .back-btn').click();
            expect(await visibleScreen(page)).toBe('screen-geoquiz');
        }
    }
});
