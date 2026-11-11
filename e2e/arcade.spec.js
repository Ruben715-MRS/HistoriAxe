// La salle d'arcade (js/app/arcade.js : Snake chronologique, Tetris des siècles) et le convertisseur d'ères
// (js/app/eras.js) : le parcours depuis l'écran des catégories et la fiche du Chemin. Les règles sont testées
// dans tests/arcadeCore.test.js et tests/eraConverter.test.js.

const { test, expect, visibleScreen } = require('./fixtures');

test.beforeEach(async ({ page }) => {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        ['historiaxe_arcade_v1', 'historiaxe_lexicon_v1', 'historiaxe_lexgame_prefs_v1', 'historiaxe_gemara_v1', 'historiaxe_gemgame_prefs_v1', 'historiaxe_arcade_difficulty_v1', 'historiaxe_eras_v1', 'historiaxe_wheel_v1', 'historiaxe_advent_v1', 'historiaxe_halloween_v1', 'historiaxe_aprilfool_v1', 'historiaxe_chinesenewyear_v1'].forEach(k => localStorage.removeItem(k));
        localStorage.setItem('historiaxe_path_v1', JSON.stringify({ levels: {}, skipped: [] }));
        showScreen('screen-categories');
        initCategories();
    });
});

test('la salle d\'arcade s\'ouvre depuis les catégories et mène aux deux jeux', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
    await expect(page.locator('#arcade-best-snake')).toContainText('Pas encore joué');
    await page.locator('.arcade-card', { hasText: 'Snake' }).click();
    expect(await visibleScreen(page)).toBe('screen-snake');
    await page.locator('#screen-snake .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
    await page.locator('.arcade-card', { hasText: 'Tetris' }).click();
    expect(await visibleScreen(page)).toBe('screen-tetris');
    await page.locator('#screen-tetris .back-btn').click();
    await page.locator('#screen-arcade .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-categories');
});

test('Snake : trois pastilles lettrées (niveau moyen), un serpent qui avance, une fin de partie qui garde le score', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Snake' }).click();
    await expect(page.locator('#snake-difficulty .is-active')).toHaveText('Moyen');
    await page.locator('#snake-start').click();
    await expect(page.locator('#snake-legend .snake-legend-item')).toHaveCount(3);
    await expect(page.locator('#snake-status')).toContainText('♥︎♥︎♥︎');
    const x0 = await page.evaluate(() => snakeGame.snake[0].x);
    await expect.poll(() => page.evaluate(() => snakeGame.snake[0].x), { timeout: 12000 }).toBeGreaterThan(x0);
    // Tourner : la direction suivante est prise en compte.
    await page.locator('#screen-snake .arcade-key-down').click();
    expect(await page.evaluate(() => snakeGame.nextDir.y)).toBe(1);
    // Fin : on mange dans le désordre jusqu'à la dernière vie.
    await page.evaluate(() => {
        for (let i = 0; i < 3; i++) {
            const g = snakeGame;
            const food = g.foods.find(f => f.item === g.order[g.order.length - 1]);
            g.dir = g.nextDir = ArcadeCore.DIRS.right;
            food.x = g.snake[0].x + 1; food.y = g.snake[0].y;
            ArcadeCore.snakeStep(g);
        }
        snakeFinish();
    });
    await expect(page.locator('#snake-over')).toBeVisible();
    await expect(page.locator('#snake-over-list li').first()).toContainText('avant');
});

test('Tetris : un bloc bien rangé rapporte 10 points, un mauvais est rouge ; la partie se termine', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Tetris' }).click();
    await expect(page.locator('#tetris-heads .tetris-head')).toHaveCount(5);
    await page.locator('#tetris-start').click();
    await expect(page.locator('#tetris-banner')).toContainText('Dans quelle période');
    await page.evaluate(() => { ArcadeCore.tetrisMoveTo(tetrisGame, ArcadeCore.periodOf(tetrisGame.piece.event.date)); });
    await page.locator('#screen-tetris .arcade-key-wide').click();
    await expect(page.locator('#tetris-status')).toContainText('10 pts');
    // Le bouton d'une période y envoie le bloc.
    await page.locator('#tetris-heads .tetris-head').nth(4).click();
    expect(await page.evaluate(() => tetrisGame.piece.col)).toBe(4);
    // On empile jusqu'à la fin, dans la mauvaise colonne.
    await page.evaluate(() => {
        for (let i = 0; i < 60 && !tetrisGame.over; i++) { ArcadeCore.tetrisMoveTo(tetrisGame, 2); tetrisAfter(ArcadeCore.tetrisDrop(tetrisGame)); }
    });
    await expect(page.locator('#tetris-over')).toBeVisible();
    await page.locator('#screen-tetris .back-btn').click();
    await expect(page.locator('#arcade-best-tetris')).toContainText('Meilleur score');
});

test('Convertisseur d\'ères : ouvert depuis la fiche du niveau 3, huit questions, des étoiles à la fin', async ({ page }) => {
    await page.locator('#btn-path').click();
    await page.evaluate(() => pathOpenSheet('monde0-3'));
    await expect(page.locator('#path-sheet-game')).toContainText('convertisseur');
    await page.locator('#path-sheet-game').click();
    expect(await visibleScreen(page)).toBe('screen-eras');
    for (let i = 0; i < 8; i++) {
        await expect(page.locator('#eras-greg .eras-cell')).toHaveCount(5);
        if (i === 0) {
            // Une mauvaise réponse : la règle est expliquée.
            await page.evaluate(() => erasSlide(erasCurrent().era.max));
            await page.locator('#eras-check').click();
            await expect(page.locator('#eras-feedback-title')).toHaveText('Pas tout à fait…');
        } else {
            await page.evaluate(() => { const { q, era } = erasCurrent(); erasSlide(era.answers(q.g)[0]); });
            await page.locator('#eras-check').click();
            await expect(page.locator('#eras-feedback-title')).toHaveText('Juste !');
        }
        await page.locator('#eras-next').click();
    }
    await expect(page.locator('#eras-done')).toBeVisible();
    await expect(page.locator('#eras-done-stars')).toHaveText('★★★');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_eras_v1')))).toEqual({ stars: 3, errors: 1 });
});

test('Le niveau 5 propose les siècles romains et le Tetris ; aucun mini-jeu sur le niveau 2', async ({ page }) => {
    await page.locator('#btn-path').click();
    await page.evaluate(() => pathOpenSheet('monde0-5'));
    await expect(page.locator('#path-sheet-game')).toContainText('chiffres romains');
    await expect(page.locator('#path-sheet-game-2')).toContainText('Tetris');
    await page.locator('#path-sheet-game-2').click();
    expect(await visibleScreen(page)).toBe('screen-tetris');
    await page.locator('#screen-tetris .back-btn').click();
    await expect(page.locator('#screen-path')).toBeVisible();
    await page.evaluate(() => pathOpenSheet('monde0-5'));
    await page.locator('#path-sheet-game').click();
    expect(await visibleScreen(page)).toBe('screen-roman');
    await page.locator('#screen-roman .back-btn').click();
    await page.evaluate(() => pathOpenSheet('monde0-2'));
    await expect(page.locator('#path-sheet-game')).toBeHidden();
    await expect(page.locator('#path-sheet-game-2')).toBeHidden();
});

test('Pac-Man : un labyrinthe, une consigne, un bon et un mauvais bonbon, une partie qui se termine', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Pac-Man' }).click();
    expect(await visibleScreen(page)).toBe('screen-pacman');
    // Trois niveaux au choix avant de jouer ; moyen par défaut.
    await expect(page.locator('#pacman-difficulty .arcade-difficulty-btn')).toHaveCount(3);
    await expect(page.locator('#pacman-difficulty .is-active')).toHaveText('Moyen');
    await page.locator('#pacman-start').click();
    await expect(page.locator('#pacman-banner')).toContainText('Où est la date de');
    await expect(page.locator('#pacman-status')).toContainText('♥︎♥︎♥︎');
    // La consigne est lisible pendant le compte à rebours, et Pac-Man ne bouge pas avant le « Go ! ».
    await expect(page.locator('#pacman-countdown')).toBeVisible();
    const frozenAt = await page.evaluate(() => JSON.stringify(pacGame.player));
    expect(await page.evaluate(() => pacGame.frozen)).toBe(true);
    await expect(page.locator('#pacman-countdown')).toHaveText('Go !', { timeout: 6000 });
    await expect(page.locator('#pacman-countdown')).toBeHidden();
    // Pac-Man avance tout seul.
    const before = await page.evaluate(() => JSON.stringify(pacGame.player));
    await expect.poll(() => page.evaluate(() => JSON.stringify(pacGame.player))).not.toBe(before);
    // La bonne pastille : on le place à côté et on le laisse avancer.
    await page.evaluate(() => {
        pacmanStop();
        const g = pacGame;
        g.ghosts = [];
        g.lives = 3;
        ArcadeCore.pacRelease(g);
        const p = g.pellets.find(it => it.event === ArcadeCore.pacTarget(g));
        g.player = { x: p.x - 1, y: p.y };
        if (!ArcadeCore.pacOpen(g.player.x, g.player.y)) g.player = { x: p.x + 1, y: p.y };
        g.dir = g.nextDir = g.player.x < p.x ? ArcadeCore.DIRS.right : ArcadeCore.DIRS.left;
        pacmanLoop();
        pacmanStop();
    });
    await expect(page.locator('#pacman-message')).toContainText('Bien vu');
    // Une mauvaise : un message qui dit de quel événement il s'agit.
    await page.evaluate(() => {
        const g = pacGame;
        const p = g.pellets.find(it => it.event !== ArcadeCore.pacTarget(g));
        g.ghosts = [];
        ArcadeCore.pacRelease(g);
        g.player = { x: p.x - 1, y: p.y };
        if (!ArcadeCore.pacOpen(g.player.x, g.player.y)) g.player = { x: p.x + 1, y: p.y };
        g.dir = g.nextDir = g.player.x < p.x ? ArcadeCore.DIRS.right : ArcadeCore.DIRS.left;
        pacmanLoop();
        pacmanStop();
    });
    await expect(page.locator('#pacman-message')).toContainText('Pas celle-là');
    // Une vie perdue : le jeu se fige (le compte à rebours repart ensuite).
    expect(await page.evaluate(() => pacGame.frozen)).toBe(true);
    await page.evaluate(() => { pacGame.lives = 0; pacGame.over = true; pacmanFinish(); });
    await expect(page.locator('#pacman-over')).toBeVisible();
    await expect(page.locator('#pacman-over-list li').first()).toContainText('au lieu de');
});

test('Space Invaders : une période, des cartes qui descendent, un tir sur un anachronisme', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Space Invaders' }).click();
    expect(await visibleScreen(page)).toBe('screen-invaders');
    await page.locator('#invaders-start').click();
    await expect(page.locator('#invaders-banner')).toContainText('Période');
    // Les cartes arrivent d\'elles-mêmes.
    await expect.poll(() => page.evaluate(() => invGame.cards.length), { timeout: 8000 }).toBeGreaterThan(0);
    // Un anachronisme dans la voie du vaisseau : le tir le touche et dit pourquoi.
    await page.evaluate(() => {
        invadersStop();
        const g = invGame;
        const bad = g.queue.find(c => !c.good) || g.cards.find(c => !c.good);
        g.cards = [{ event: bad.event, good: false, lane: g.lane, y: 0.4 }];
        g.cooldown = 0;
    });
    await page.locator('#screen-invaders .arcade-key-wide').click();
    await expect(page.locator('#invaders-message')).toContainText('Bien vu');
    expect(await page.evaluate(() => invGame.score)).toBe(10);
    // Une carte de la période : un tir de trop coûte une vie.
    await page.evaluate(() => {
        const g = invGame;
        const good = g.queue.find(c => c.good) || { event: g.pool.find(e => ArcadeCore.periodOf(e.date) === g.period) };
        g.cards = [{ event: good.event, good: true, lane: g.lane, y: 0.4 }];
        g.cooldown = 0;
    });
    await page.locator('#screen-invaders .arcade-key-wide').click();
    await expect(page.locator('#invaders-message')).toContainText('Raté');
    expect(await page.evaluate(() => invGame.lives)).toBe(2);
    // Les boutons ◀ ▶ changent de voie.
    await page.locator('#screen-invaders .arcade-controls .arcade-key').first().click();
    expect(await page.evaluate(() => invGame.lane)).toBe(0);
    await page.evaluate(() => { invGame.lives = 0; invGame.over = true; invadersFinish(); });
    await expect(page.locator('#invaders-over')).toBeVisible();
});

test('la salle de jeux : cinq sections, vingt-cinq jeux, des mini-jeux qui reviennent au menu', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await expect(page.locator('#screen-arcade h2')).toHaveText('Salle de jeux');
    await expect(page.locator('#screen-arcade .games-section h3')).toHaveText(['Jeux géographiques', 'Mini-jeux', "Jeux d'arcade", 'Jeux de réflexion', 'Jeux religieux']);
    // Jeux géographiques (4, en tête : Quiz des pays, Villes du monde, Relief, Quiz des écritures), Mini-jeux (4), Jeux d'arcade (7),
    // Jeux de réflexion (7, dont « Mots proches ») et Jeux religieux (3). Le calendrier de l'Avent et le Quiz d'Halloween sont rangés
    // dans la carte « Quiz des fêtes ».
    await expect(page.locator('#screen-arcade .games-section')).toHaveCount(5);
    const parSection = await page.locator('#screen-arcade .games-section').evaluateAll(els => els.map(s => s.querySelectorAll('.arcade-card').length));
    expect(parSection).toEqual([4, 4, 7, 7, 3]);
    await expect(page.locator('#screen-arcade .arcade-card')).toHaveCount(25);
    // Les cartes du menu disent où l'on en est.
    await expect(page.locator('#arcade-best-wheel')).toContainText('Pas encore joué');
    await page.evaluate(() => {
        localStorage.setItem('historiaxe_wheel_v1', JSON.stringify({ juif: { stars: 3, errors: 0 }, sikh: { stars: 2, errors: 3 } }));
        localStorage.setItem('historiaxe_eras_v1', JSON.stringify({ stars: 2, errors: 3 }));
    });
    // Un mini-jeu : la roue s'ouvre depuis le menu et y revient, avec sa progression à jour.
    await page.locator('#screen-arcade .arcade-card', { hasText: 'La roue des fêtes' }).click();
    expect(await visibleScreen(page)).toBe('screen-wheel');
    await page.locator('#screen-wheel .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
    await expect(page.locator('#arcade-best-wheel')).toContainText('2 / 38 calendriers terminés');
    await expect(page.locator('#arcade-best-eras')).toContainText('★★☆');
    await page.locator('#screen-arcade .arcade-card', { hasText: "convertisseur d'ères" }).click();
    expect(await visibleScreen(page)).toBe('screen-eras');
    await page.locator('#screen-eras .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
});

test('Mots du Tanakh : quatre choix, la fiche du mot sans transcription, dix questions, le meilleur score au menu', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await expect(page.locator('#arcade-best-lexicon')).toContainText('Pas encore joué');
    await page.locator('.arcade-card', { hasText: 'Mots du Tanakh' }).click();
    expect(await visibleScreen(page)).toBe('screen-lexgame');
    // Le bilan d'abord : aucun mot maîtrisé, dix mots nouveaux au départ.
    await expect(page.locator('#lexgame-progress-text')).toHaveText('0 mot sur 107 maîtrisé');
    await expect(page.locator('#lexgame-bar')).toHaveAttribute('aria-valuenow', '0');
    await page.locator('#lexgame-setup .btn').click();
    await expect(page.locator('#lexgame-word')).toHaveAttribute('lang', 'he');
    await expect(page.locator('#lexgame-options .lexgame-option')).toHaveCount(4);
    // Une mauvaise réponse d'abord : la bonne passe au vert, la fiche s'affiche (le mot et ses traductions, jamais sa transcription).
    const wrong = await page.evaluate(() => (LexiconGameCore.question(lexgame).answer + 1) % 4);
    await page.locator('#lexgame-options .lexgame-option').nth(wrong).click();
    await expect(page.locator('#lexgame-options .correct')).toHaveCount(1);
    await expect(page.locator('#lexgame-options .wrong')).toHaveCount(1);
    await expect(page.locator('#lexgame-feedback')).toBeVisible();
    await expect(page.locator('#lexgame-feedback-title')).toHaveText('Pas tout à fait');
    // La fiche donne les traductions françaises ; le mot hébreu y est seul, sans lettres latines de transcription après lui.
    await expect(page.locator('#lexgame-feedback-text')).toContainText(':');
    await page.locator('#lexgame-next').click();
    // Les neuf autres, toutes justes : 900 points.
    for (let i = 0; i < 9; i++) {
        const right = await page.evaluate(() => LexiconGameCore.question(lexgame).answer);
        await page.locator('#lexgame-options .lexgame-option').nth(right).click();
        await page.locator('#lexgame-next').click();
    }
    await expect(page.locator('#lexgame-over')).toBeVisible();
    await expect(page.locator('#lexgame-over-text')).toContainText('9 bonnes réponses sur 10 : 900 points');
    // Chaque réponse est enregistrée aussitôt, mot par mot, dans les boîtes de révision (la clé qui part vers le compte) :
    // neuf mots réussis (boîte 2), un mot raté (boîte 1).
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_lexicon_v1')));
    expect(Object.keys(stored.words)).toHaveLength(10);
    expect(Object.values(stored.words).filter(w => w.box === 2)).toHaveLength(9);
    expect(Object.values(stored.words).filter(w => w.box === 1)).toHaveLength(1);
    await expect(page.locator('#lexgame-over-progress')).toContainText('0 mot sur 107 maîtrisé');
    await page.locator('#screen-lexgame .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
    await expect(page.locator('#arcade-best-lexicon')).toContainText('900');
});

test('Mots du Tanakh : le niveau « courants » se débloque à 80 %, le mode rouleau retire les voyelles, les questions se corsent', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Mots du Tanakh' }).click();
    // Le niveau « courants » est verrouillé, avec son explication.
    await expect(page.locator('#lexgame-level-2')).toBeDisabled();
    await expect(page.locator('#lexgame-level-note')).toContainText('80 %');
    // 85 mots maîtrisés : encore verrouillé ; 86 : débloqué.
    const seed = (n) => page.evaluate((count) => {
        const words = {};
        LexiconGameCore.poolOf(3).slice(0, count).forEach(e => { words[e.strong] = { box: 4, lastReviewed: Date.now() - 20 * 86400000, failCount: 0, successCount: 3 }; });
        localStorage.setItem('historiaxe_lexicon_v1', JSON.stringify({ v: 1, words }));
        lexgameSetup();
    }, n);
    await seed(85);
    await expect(page.locator('#lexgame-level-2')).toBeDisabled();
    await seed(86);
    await expect(page.locator('#lexgame-level-2')).toBeEnabled();
    await page.locator('#lexgame-level-2').click();
    await expect(page.locator('#lexgame-level-2')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#lexgame-progress-text')).toContainText('sur 335');
    // Le mode rouleau : tous les mots hébreux sans voyelles, réglage gardé sur l'appareil.
    await page.locator('#lexgame-level-3').click();
    await page.locator('#lexgame-scroll').check();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_lexgame_prefs_v1')).scroll)).toBe(true);
    await page.locator('#lexgame-setup .btn').click();
    for (let i = 0; i < 10; i++) {
        const info = await page.evaluate(() => { const q = LexiconGameCore.question(lexgame); return { type: q.type, answer: q.answer }; });
        const shown = await page.locator('#lexgame-word').innerText();
        expect(shown).not.toMatch(/[\u0591-\u05C7]/);
        await page.locator('#lexgame-options .lexgame-option').nth(info.answer).click();
        await page.locator('#lexgame-next').click();
    }
    await expect(page.locator('#lexgame-over')).toBeVisible();
    // Sans le réglage, les mots sont vocalisés ; avec une progression avancée, d'autres sortes de questions apparaissent.
    await page.locator('#screen-lexgame .back-btn').click();
    await page.locator('.arcade-card', { hasText: 'Mots du Tanakh' }).click();
    await page.locator('#lexgame-scroll').uncheck();
    await page.locator('#lexgame-setup .btn').click();
    const types = new Set();
    for (let i = 0; i < 10; i++) {
        const info = await page.evaluate(() => { const q = LexiconGameCore.question(lexgame); return { type: q.type, answer: q.answer }; });
        types.add(info.type);
        await page.locator('#lexgame-options .lexgame-option').nth(info.answer).click();
        await page.locator('#lexgame-next').click();
    }
    expect(types.size).toBeGreaterThan(1);
});

test('Mots du Tanakh : on rejoint le jeu depuis le dictionnaire, et on y revient', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Dictionnaire français – hébreu' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    // Le bouton dit où l'on en est ; une carte porte la marque « Maîtrisé » quand le mot l'est.
    await expect(page.locator('#tool-lexicon-train-progress')).toHaveText('0 mot sur 107 maîtrisé');
    await page.evaluate(() => {
        const old = Date.now() - 20 * 24 * 3600 * 1000;
        localStorage.setItem('historiaxe_lexicon_v1', JSON.stringify({ v: 1, words: { H4428: { box: 4, lastReviewed: old, failCount: 0, successCount: 3 } } }));
        toolLexiconUpdate();
    });
    await expect(page.locator('#tool-lexicon-train-progress')).toHaveText('1 mot sur 107 maîtrisé');
    await expect(page.locator('#tool-lexicon-list .lex-card[data-strong="H4428"] .lex-mastered')).toHaveText('✓ Maîtrisé');
    await page.locator('#screen-tool-lexicon .lex-train-btn').click();
    expect(await visibleScreen(page)).toBe('screen-lexgame');
    await page.locator('#lexgame-setup .btn').click();
    // Après une réponse, « Voir dans le dictionnaire » ouvre le mot ; le retour ramène à la partie en cours.
    await page.locator('#lexgame-options .lexgame-option').first().click();
    await page.locator('#lexgame-feedback .lexgame-dict-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    await expect(page.locator('#tool-lexicon-list .lex-card').first()).toBeVisible();
    await page.locator('#screen-tool-lexicon .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-lexgame');
    await expect(page.locator('#lexgame-feedback')).toBeVisible();
    // La partie rend la main au dictionnaire.
    await page.locator('#screen-lexgame .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    // Et le dictionnaire, ouvert d'abord depuis le hub, revient au hub : pas de va-et-vient entre le jeu et le dictionnaire.
    await page.locator('#screen-tool-lexicon .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('Mots du Tanakh : dictionnaire, partie, « Voir dans le dictionnaire », puis Retour jusqu’au menu (sans boucle)', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Dictionnaire français – hébreu' }).click();
    await page.locator('#tool-lexicon-train-progress').waitFor();
    await page.locator('#screen-tool-lexicon .lex-train-btn').click();
    await page.locator('#lexgame-setup .btn').click();
    await page.locator('#lexgame-options .lexgame-option').first().click();
    await page.locator('#lexgame-feedback .lexgame-dict-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    // Retour du dictionnaire : la partie en cours.
    await page.locator('#screen-tool-lexicon .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-lexgame');
    // Retour de la partie : le dictionnaire, puis son retour d’origine (le hub), en deux pas au plus.
    await page.locator('#screen-lexgame .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-lexicon');
    await page.locator('#screen-tool-lexicon .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tools');
});

test('Mots de la Guémara : une partie de dix questions, la progression enregistrée aussitôt, le meilleur score au menu', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await expect(page.locator('#arcade-best-gemara')).toContainText('Pas encore joué');
    await page.locator('.arcade-card', { hasText: 'Mots de la Guémara' }).click();
    expect(await visibleScreen(page)).toBe('screen-gemgame');
    expect(await page.locator('#screen-gemgame').innerText()).not.toContain('gemgame.');
    // Les effectifs viennent du dictionnaire : ils grandissent avec lui.
    const total = await page.evaluate(() => ({ all: GemaraGameCore.cards('all').length, words: GemaraGameCore.cards('words').length, abbr: GemaraGameCore.cards('abbr').length, sages: GemaraGameCore.cards('sages').length }));
    expect(total.all).toBe(total.words + total.abbr + total.sages);
    await expect(page.locator('#gemgame-progress-text')).toHaveText('0 carte sur ' + total.all + ' maîtrisée');
    await expect(page.locator('#gemgame-sections button')).toHaveText(['Tout (' + total.all + ')', 'Mots (' + total.words + ')', 'Abréviations (' + total.abbr + ')', 'Sages (' + total.sages + ')']);
    await expect(page.locator('#gemgame-section-all')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#gemgame-setup .btn').click();
    await expect(page.locator('#gemgame-status')).toContainText('Question 1 sur 10');
    // Une erreur : la bonne réponse en vert, la mauvaise en rouge, la fiche de la carte.
    const wrong = await page.evaluate(() => { const q = GemaraGameCore.question(gemgame); return q.options.findIndex((_, i) => i !== q.answer); });
    await page.locator('#gemgame-options .lexgame-option').nth(wrong).click();
    await expect(page.locator('#gemgame-feedback-title')).toHaveText('Pas tout à fait');
    await expect(page.locator('#gemgame-options .correct')).toHaveCount(1);
    await expect(page.locator('#gemgame-options .wrong')).toHaveCount(1);
    await expect(page.locator('#gemgame-feedback-text')).toContainText(':');
    await page.locator('#gemgame-next').click();
    // Les neuf autres, toutes justes : 900 points.
    for (let i = 0; i < 9; i++) {
        const right = await page.evaluate(() => GemaraGameCore.question(gemgame).answer);
        await page.locator('#gemgame-options .lexgame-option').nth(right).click();
        await expect(page.locator('#gemgame-feedback-title')).toHaveText('Bonne réponse');
        await page.locator('#gemgame-next').click();
    }
    await expect(page.locator('#gemgame-over')).toBeVisible();
    await expect(page.locator('#gemgame-over-text')).toContainText('9 bonnes réponses sur 10 : 900 points');
    // Chaque réponse est enregistrée aussitôt, carte par carte (la clé qui part vers le compte) : neuf réussies (boîte 2), une ratée (boîte 1).
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_gemara_v1')));
    expect(Object.keys(stored.cards)).toHaveLength(10);
    Object.keys(stored.cards).forEach(id => expect(id).toMatch(/^[was]:/));
    expect(Object.values(stored.cards).filter(c => c.box === 2)).toHaveLength(9);
    expect(Object.values(stored.cards).filter(c => c.box === 1)).toHaveLength(1);
    await expect(page.locator('#gemgame-over-progress')).toContainText('0 carte sur ' + total.all + ' maîtrisée');
    await page.locator('#screen-gemgame .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
    await expect(page.locator('#arcade-best-gemara')).toContainText('900');
});

test('Mots de la Guémara : on choisit ce qu\'on révise, le choix est gardé, et l\'époque d\'un sage a trois réponses', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Mots de la Guémara' }).click();
    await page.locator('#gemgame-section-sages').click();
    await expect(page.locator('#gemgame-section-sages')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#gemgame-progress-text')).toHaveText('0 carte sur ' + await page.evaluate(() => GemaraGameCore.cards('sages').length) + ' maîtrisée');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_gemgame_prefs_v1')).section)).toBe('sages');
    // Seuls des sages : « Qui est ce sage ? », le nom hébreu en grand.
    await page.locator('#gemgame-setup .btn').click();
    await expect(page.locator('#gemgame-question')).toHaveText('Qui est ce sage ?');
    expect(await page.evaluate(() => gemgame.questions.every(q => q.card.kind === 's'))).toBe(true);
    await expect(page.locator('#gemgame-word')).toHaveAttribute('lang', 'he');
    await expect(page.locator('#gemgame-options .lexgame-option')).toHaveCount(4);
    // L'époque : trois réponses dans l'ordre chronologique, le nom français en grand.
    await page.evaluate(() => {
        const card = GemaraGameCore.cards('sages').find(c => c.ref.name === 'Rabbi Akiva');
        gemgame = GemaraGameCore.createGame({ section: 'sages', cardIds: [card.id], types: { [card.id]: 'sage-era' } });
        gemgameRender();
    });
    await expect(page.locator('#gemgame-question')).toHaveText('À quelle époque ce sage a-t-il enseigné ?');
    await expect(page.locator('#gemgame-word')).toHaveText('Rabbi Akiva');
    await expect(page.locator('#gemgame-word')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('#gemgame-options .lexgame-option')).toHaveText(['Zougot (avant les Tannaïm)', 'Tannaïm', 'Amoraïm d’Israël', 'Amoraïm de Babylonie']);
    await page.locator('#gemgame-options .lexgame-option').nth(1).click();
    await expect(page.locator('#gemgame-feedback-title')).toHaveText('Bonne réponse');
    await expect(page.locator('#gemgame-feedback-text')).toContainText('Tannaïm');
    await expect(page.locator('#gemgame-feedback-note')).toContainText('Bar Kokhba');
    // Le choix est retrouvé à la réouverture.
    await page.locator('#screen-gemgame .back-btn').click();
    await page.locator('.arcade-card', { hasText: 'Mots de la Guémara' }).click();
    await expect(page.locator('#gemgame-section-sages')).toHaveAttribute('aria-pressed', 'true');
});

test('Mots de la Guémara : on rejoint le jeu depuis le dictionnaire, la fiche porte la marque « Maîtrisé », et on y revient', async ({ page }) => {
    await page.locator('#btn-tools').click();
    await page.locator('#screen-tools .arcade-card', { hasText: 'Dictionnaire français – araméen' }).click();
    expect(await visibleScreen(page)).toBe('screen-tool-gemara');
    const all = await page.evaluate(() => GemaraGameCore.cards('all').length);
    await expect(page.locator('#tool-gemara-train-progress')).toHaveText('0 carte sur ' + all + ' maîtrisée');
    await page.evaluate(() => {
        const old = Date.now() - 20 * 24 * 3600 * 1000;
        const card = GemaraGameCore.cards('words')[0];
        const cards = {};
        cards[card.id] = { box: 4, lastReviewed: old, failCount: 0, successCount: 3 };
        localStorage.setItem('historiaxe_gemara_v1', JSON.stringify({ v: 1, cards }));
        toolGemaraUpdate();
    });
    await expect(page.locator('#tool-gemara-train-progress')).toHaveText('1 carte sur ' + all + ' maîtrisée');
    await expect(page.locator('#tool-gemara-list .lex-card .lex-mastered')).toHaveCount(1);
    await expect(page.locator('#tool-gemara-list .lex-card .lex-mastered')).toHaveText('✓ Maîtrisé');
    await page.locator('#screen-tool-gemara .lex-train-btn').click();
    expect(await visibleScreen(page)).toBe('screen-gemgame');
    await page.locator('#gemgame-setup .btn').click();
    // Après une réponse, « Voir dans le dictionnaire » ouvre la fiche de la carte, sur le bon onglet ; le retour ramène à la partie en cours.
    const first = await page.evaluate(() => { const c = GemaraGameCore.question(gemgame).card; return { kind: c.kind, id: c.id }; });
    await page.locator('#gemgame-options .lexgame-option').first().click();
    await page.locator('#gemgame-feedback .lexgame-dict-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-gemara');
    const tab = first.kind === 'a' ? 'abbr' : first.kind === 's' ? 'sages' : 'words';
    await expect(page.locator('#tool-gemara-tab-' + tab)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#tool-gemara-list .lex-card').first()).toBeVisible();
    await page.locator('#screen-tool-gemara .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-gemgame');
    await expect(page.locator('#gemgame-feedback')).toBeVisible();
    // La partie rend la main au dictionnaire.
    await page.locator('#screen-gemgame .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-gemara');
});

test('Maîtres et élèves : une partie de dix questions (maître, intrus), une fiche après chaque réponse, le meilleur score au menu', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await expect(page.locator('#arcade-best-transmission')).toContainText('Pas encore joué');
    await page.locator('.arcade-card', { hasText: 'Maîtres et élèves' }).click();
    expect(await visibleScreen(page)).toBe('screen-trgame');
    expect(await page.locator('#screen-trgame').innerText()).not.toContain('trgame.');
    await expect(page.locator('#trgame-sections button')).toHaveText([/^Pirké Avot \(\d+\)$/, /^Tannaïm \(\d+\)$/, /^Avec les amoraïm \(\d+\)$/]);
    // Le choix de la section est gardé.
    await page.locator('#trgame-section-avot').click();
    await expect(page.locator('#trgame-section-avot')).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_trgame_prefs_v1')).section)).toBe('avot');
    await page.locator('#trgame-section-all').click();
    await page.locator('#trgame-setup .btn').first().click();
    await expect(page.locator('#trgame-status')).toContainText('Question 1 sur 10');
    await expect(page.locator('#trgame-options .lexgame-option')).toHaveCount(4);
    // Une mauvaise réponse : la bonne s'affiche en vert, la fiche donne les liens et leur source.
    const wrong = await page.evaluate(() => { const q = TransmissionGameCore.question(trgame); return q.options.findIndex((_, i) => i !== q.answer); });
    await page.locator('#trgame-options .lexgame-option').nth(wrong).click();
    await expect(page.locator('#trgame-feedback-title')).toHaveText('Pas tout à fait');
    await expect(page.locator('#trgame-options .correct')).toHaveCount(1);
    await expect(page.locator('#trgame-options .wrong')).toHaveCount(1);
    await expect(page.locator('#trgame-feedback-text')).not.toBeEmpty();
    await expect(page.locator('#trgame-feedback-note')).toContainText('Sources :');
    // « Voir la chaîne » ouvre la carte sur le sage de la question ; « Retour » ramène à la partie.
    const subject = await page.evaluate(() => TransmissionGameCore.question(trgame).subject.fr);
    await page.locator('#trgame-feedback .lexgame-dict-btn').click();
    expect(await visibleScreen(page)).toBe('screen-tool-transmission');
    await expect(page.locator('#tr-stage .tr-card.is-focus .tr-name')).toHaveText(subject);
    await page.locator('#screen-tool-transmission .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-trgame');
    await expect(page.locator('#trgame-feedback')).toBeVisible();
    await page.locator('#trgame-next').click();
    for (let i = 1; i < 10; i++) {
        const right = await page.evaluate(() => TransmissionGameCore.question(trgame).answer);
        await page.locator('#trgame-options .lexgame-option').nth(right).click();
        await expect(page.locator('#trgame-feedback-title')).toHaveText('Bonne réponse');
        await page.locator('#trgame-next').click();
    }
    await expect(page.locator('#trgame-over')).toBeVisible();
    await expect(page.locator('#trgame-over-text')).toContainText('9 bonnes réponses sur 10 : 900 points');
    await page.locator('#screen-trgame .back-btn').click();
    await expect(page.locator('#arcade-best-transmission')).toContainText('900');
});

test('Memory : douze cartes, une erreur recachée, toutes les paires, un meilleur score au menu', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Memory' }).click();
    expect(await visibleScreen(page)).toBe('screen-memory');
    await expect(page.locator('#memory-difficulty .is-active')).toHaveText('Moyen');
    await page.locator('#memory-setup .btn').click();
    await expect(page.locator('#memory-grid .memory-card')).toHaveCount(12);
    await expect(page.locator('#memory-grid .is-back-date')).toHaveCount(0);
    await expect(page.locator('#memory-status')).toContainText('0 / 6');
    // Deux événements ne font pas une paire : message, erreur, puis les cartes se recachent.
    const events = await page.evaluate(() => memoryGame.cards.map((c, i) => c.side === 'event' ? i : -1).filter(i => i >= 0));
    await page.locator('#memory-grid .memory-card').nth(events[0]).click();
    await page.locator('#memory-grid .memory-card').nth(events[1]).click();
    await expect(page.locator('#memory-message')).toContainText('un événement ET une date');
    await expect(page.locator('#memory-status')).toContainText('Erreurs : 1');
    await expect(page.locator('#memory-grid .memory-card.is-up')).toHaveCount(2);
    await expect(page.locator('#memory-grid .memory-card.is-up')).toHaveCount(0);
    // Les six paires.
    for (let pair = 0; pair < 6; pair++) {
        const idx = await page.evaluate((pair) => [memoryGame.cards.findIndex(c => c.pair === pair && c.side === 'event'), memoryGame.cards.findIndex(c => c.pair === pair && c.side === 'date')], pair);
        await page.locator('#memory-grid .memory-card').nth(idx[0]).click();
        await page.locator('#memory-grid .memory-card').nth(idx[1]).click();
        await expect(page.locator('#memory-message')).toContainText('✓');
    }
    await expect(page.locator('#memory-over')).toBeVisible();
    await expect(page.locator('#memory-over-text')).toContainText('1 erreurs, 575 points');
    await page.locator('#screen-memory .back-btn').click();
    await expect(page.locator('#arcade-best-memory')).toContainText('575');
});

test('Qui suis-je ? : des indices un à un, une mauvaise réponse dévoile le suivant, six manches', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Qui suis-je' }).click();
    expect(await visibleScreen(page)).toBe('screen-who');
    await expect(page.locator('#who-difficulty .is-active')).toHaveText('Moyen');
    await page.locator('#who-setup .btn').click();
    await expect(page.locator('#who-status')).toContainText('Manche 1 / 6');
    await expect(page.locator('#who-options .who-option')).toHaveCount(4);
    // Un seul indice au départ ; « Un indice de plus » en ajoute un, sans le portrait avant la fin.
    await expect(page.locator('#who-clues .who-clue')).toHaveCount(1);
    await expect(page.locator('#who-portrait')).toBeHidden();
    await page.locator('#who-more').click();
    await expect(page.locator('#who-clues .who-clue')).toHaveCount(2);
    // Une mauvaise réponse : l'option est retirée et un indice de plus apparaît.
    const wrong = await page.evaluate(() => { const q = ReflexionCore.whoQuestion(whoGame); return q.options.find(o => o.id !== q.correctId).name; });
    await page.locator('#who-options .who-option', { hasText: wrong }).first().click();
    await expect(page.locator('#who-clues .who-clue')).toHaveCount(3);
    await expect(page.locator('#who-options .who-option.wrong')).toHaveCount(1);
    // Les six manches, en trouvant à chaque fois.
    for (let round = 0; round < 6; round++) {
        const name = await page.evaluate(() => ReflexionCore.whoQuestion(whoGame).name);
        await page.locator('#who-options .who-option:not([disabled])', { hasText: name }).first().click();
        await expect(page.locator('#who-feedback')).toBeVisible();
        await expect(page.locator('#who-portrait')).toBeVisible();
        await page.locator('#who-next').click();
    }
    await expect(page.locator('#who-over')).toBeVisible();
    await expect(page.locator('#who-over-text')).toContainText('6 figures trouvées sur 6');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_arcade_v1')).who)).toBeGreaterThan(0);
    await page.locator('#screen-who .back-btn').click();
    await expect(page.locator('#arcade-best-who')).toContainText('Meilleur score');
});

test('Cause ou conséquence ? : deux cartes, une explication à chaque réponse, huit questions', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Cause ou conséquence' }).click();
    expect(await visibleScreen(page)).toBe('screen-cause');
    await expect(page.locator('#cause-status')).toContainText('Question 1 / 8');
    await expect(page.locator('#cause-cards .cause-card')).toHaveCount(2);
    // Une mauvaise réponse : la bonne carte est montrée, avec le lien et l'explication.
    const wrongSide = await page.evaluate(() => { const q = ReflexionCore.causeQuestion(causeGame); return 1 - (q.kind === 'cause' ? q.causeSide : 1 - q.causeSide); });
    await page.locator(`#cause-cards .cause-card[data-side="${wrongSide}"]`).click();
    await expect(page.locator('#cause-feedback-title')).toHaveText('Pas tout à fait…');
    await expect(page.locator('#cause-cards .cause-card.correct')).toHaveCount(1);
    await expect(page.locator('#cause-cards .cause-card.wrong')).toHaveCount(1);
    await expect(page.locator('#cause-feedback-links')).toContainText('a provoqué');
    await expect(page.locator('#cause-feedback-text')).not.toBeEmpty();
    await page.locator('#cause-next').click();
    // Les sept autres, justes.
    for (let i = 0; i < 7; i++) {
        const side = await page.evaluate(() => { const q = ReflexionCore.causeQuestion(causeGame); return q.kind === 'cause' ? q.causeSide : 1 - q.causeSide; });
        await page.locator(`#cause-cards .cause-card[data-side="${side}"]`).click();
        await expect(page.locator('#cause-feedback-title')).toHaveText('Juste !');
        await page.locator('#cause-next').click();
    }
    await expect(page.locator('#cause-over')).toBeVisible();
    await expect(page.locator('#cause-over-text')).toContainText('7 bonnes réponses sur 8, 700 points');
    await page.locator('#screen-cause .back-btn').click();
    await expect(page.locator('#arcade-best-cause')).toContainText('700');
});

test('Chasse aux anachronismes : désigner, valider, voir pourquoi, cinq scènes', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Chasse aux anachronismes' }).click();
    expect(await visibleScreen(page)).toBe('screen-scene');
    await page.locator('#scene-setup .btn').click();
    await expect(page.locator('#scene-status')).toContainText('Scène 1 / 5');
    await expect(page.locator('#scene-grid .scene-tile')).toHaveCount(8);
    await expect(page.locator('#scene-check')).toContainText('Rien à signaler');
    // Première scène : un élément à sa place désigné à tort, un seul anachronisme trouvé.
    const first = await page.evaluate(() => {
        const scene = ReflexionCore.sceneRound(sceneGame).scene;
        return { bad: scene.elements.findIndex(e => e.anachronism), ok: scene.elements.findIndex(e => !e.anachronism), total: ReflexionCore.sceneTotal(scene) };
    });
    await page.locator(`#scene-grid .scene-tile[data-index="${first.bad}"]`).click();
    await page.locator(`#scene-grid .scene-tile[data-index="${first.ok}"]`).click();
    await expect(page.locator('#scene-check')).toContainText('2 désigné');
    await expect(page.locator(`#scene-grid .scene-tile[data-index="${first.ok}"]`)).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#scene-check').click();
    await expect(page.locator('#scene-grid .scene-tile.is-found')).toHaveCount(1);
    await expect(page.locator('#scene-grid .scene-tile.is-wrong')).toHaveCount(1);
    await expect(page.locator('#scene-grid .scene-tile.is-missed')).toHaveCount(first.total - 1);
    await expect(page.locator('#scene-feedback-list li')).toHaveCount(first.total + 1);
    await expect(page.locator('#scene-feedback-list')).toContainText('Pas un anachronisme');
    await page.locator('#scene-next').click();
    // Les quatre autres, parfaites.
    for (let i = 0; i < 4; i++) {
        const bad = await page.evaluate(() => ReflexionCore.sceneRound(sceneGame).scene.elements.map((e, i) => e.anachronism ? i : -1).filter(i => i >= 0));
        for (const idx of bad) await page.locator(`#scene-grid .scene-tile[data-index="${idx}"]`).click();
        await page.locator('#scene-check').click();
        await expect(page.locator('#scene-feedback-title')).toContainText('+100 pts');
        await page.locator('#scene-next').click();
    }
    await expect(page.locator('#scene-over')).toBeVisible();
    await expect(page.locator('#scene-over-list li')).toHaveCount(5);
    await page.locator('#screen-scene .back-btn').click();
    await expect(page.locator('#arcade-best-scene')).toContainText('Meilleur score');
});

test('Siècles en chiffres romains : dix questions de quatre sortes, un siècle remis à l\'ordre, un meilleur score', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Siècles en chiffres romains' }).click();
    expect(await visibleScreen(page)).toBe('screen-roman');
    await expect(page.locator('#roman-status')).toContainText('Question 1 / 10');
    // La première question est un chiffre romain à lire : il s'affiche en grand.
    await expect(page.locator('#roman-numeral')).toBeVisible();
    const wrong = await page.evaluate(() => { const q = MiniGamesCore.romanQuestion(romanGame); return (q.answer + 1) % 4; });
    await page.locator(`#roman-options .quiz-option[data-choice="${wrong}"]`).click();
    await expect(page.locator('#roman-feedback-title')).toHaveText('Pas tout à fait…');
    await expect(page.locator('#roman-options .quiz-option.correct')).toHaveCount(1);
    await expect(page.locator('#roman-feedback-text')).toContainText('=');
    await page.locator('#roman-next').click();
    // Les neuf autres, justes ; les questions d'ordre se jouent en touchant les siècles un à un.
    for (let i = 0; i < 9; i++) {
        const q = await page.evaluate(() => { const x = MiniGamesCore.romanQuestion(romanGame); return { type: x.type, answer: x.answer, order: x.order }; });
        if (q.type === 'order') {
            await expect(page.locator('#roman-prompt')).toContainText('du plus ancien au plus récent');
            // Un mauvais siècle d'abord : message, puis le bon ordre.
            await page.locator(`#roman-options .roman-tile[data-item="${q.order[3]}"]`).click();
            await expect(page.locator('#roman-feedback-title')).toContainText('Pas celui-là');
            for (const item of q.order) await page.locator(`#roman-options .roman-tile[data-item="${item}"]`).click();
            await expect(page.locator('#roman-feedback-title')).toContainText('1 erreur');
        } else {
            await page.locator(`#roman-options .quiz-option[data-choice="${q.answer}"]`).click();
            await expect(page.locator('#roman-feedback-title')).toHaveText('Juste !');
        }
        await page.locator('#roman-next').click();
    }
    await expect(page.locator('#roman-over')).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('historiaxe_arcade_v1')).roman)).toBeGreaterThan(500);
    await page.locator('#screen-roman .back-btn').click();
    await expect(page.locator('#arcade-best-roman')).toContainText('Meilleur score');
});

test('Calendrier de l\'Avent : un 12 décembre, les cases passées se rattrapent, les futures restent fermées', async ({ page }) => {
    await page.evaluate(() => { adventNow = () => new Date(2026, 11, 12); initCategories(); });
    // Le menu principal : une carte spéciale, avec la case du jour.
    const card = page.locator('#btn-advent');
    await expect(card).toBeVisible();
    await expect(card).toContainText('12 décembre');
    await expect(card).toContainText('Plus que 13 jour');
    await expect(card).toContainText('premier signal radio');
    await expect(card).toContainText('Case du jour à ouvrir');
    await card.click();
    expect(await visibleScreen(page)).toBe('screen-advent');
    await expect(page.locator('#advent-grid .advent-day')).toHaveCount(31);
    await expect(page.locator('#advent-grid .advent-day.is-open')).toHaveCount(12);
    await expect(page.locator('#advent-grid .advent-day.is-locked')).toHaveCount(19);
    await expect(page.locator('#advent-grid .advent-day.is-missed')).toHaveCount(0);
    await expect(page.locator('#advent-grid .advent-day.is-selected')).toHaveText('12');
    await expect(page.locator('#advent-case-question')).toContainText('en quelle année');
    await expect(page.locator('#advent-options .advent-option')).toHaveCount(4);
    // Une case future dit quand elle s'ouvrira ; une case passée se rattrape.
    await page.locator('#advent-grid .advent-day[data-day="13"]').click();
    await expect(page.locator('#advent-case-question')).toContainText("s'ouvrira le 13 décembre");
    await expect(page.locator('#advent-options .advent-option')).toHaveCount(0);
    await page.locator('#advent-grid .advent-day[data-day="1"]').click();
    await expect(page.locator('#advent-case-question')).toContainText('en quelle année');
    await expect(page.locator('#advent-options .advent-option')).toHaveCount(4);
    // Les cadeaux restent à portée : rien n'est perdu tant qu'on peut rattraper.
    await expect(page.locator('#advent-gifts .advent-gift')).toHaveCount(2);
    await expect(page.locator('#advent-gifts .advent-gift.is-lost')).toHaveCount(0);
    // La case du jour : on répond, elle se marque et ne se rejoue pas.
    await page.locator('#advent-grid .advent-day[data-day="12"]').click();
    await page.locator('#advent-options .advent-option', { hasText: '1901' }).click();
    await expect(page.locator('#advent-feedback-title')).toHaveText('Juste !');
    await expect(page.locator('#advent-feedback-text')).toContainText('Marconi');
    await expect(page.locator('#advent-grid .advent-day[data-day="12"]')).toHaveClass(/is-right/);
    await expect(page.locator('#advent-status')).toContainText('1 cases ouvertes · 1 trouvées');
    await page.locator('#advent-grid .advent-day[data-day="12"]').click();
    await expect(page.locator('#advent-feedback-title')).toContainText('déjà ouverte');
    await expect(page.locator('#advent-options .advent-option')).toHaveCount(0);
    // Retour au menu : la carte du jour dit que la case est ouverte.
    await page.locator('#screen-advent .back-btn').click();
    await expect(page.locator('#btn-advent')).toContainText('Case du jour ouverte');
});

test('Calendrier de l\'Avent : chaque jour de décembre a son affichage ; hors décembre, pas de carte et le calendrier reste fermé', async ({ page }) => {
    const seen = await page.evaluate(() => {
        const out = [];
        for (let day = 1; day <= 31; day++) {
            adventNow = () => new Date(2026, 11, day);
            const card = adventHomeCard();
            out.push({ icon: card.querySelector('.advent-card-icon').textContent, kicker: card.querySelector('.resume-card-kicker').textContent, hue: card.style.getPropertyValue('--advent-hue') });
        }
        return out;
    });
    expect(new Set(seen.map(c => c.icon)).size).toBe(31);
    expect(new Set(seen.map(c => c.hue)).size).toBeGreaterThan(25);
    expect(seen[0].kicker).toContain('Plus que 24 jour');
    expect(seen[23].kicker).toContain('Plus que 1 jour');
    expect(seen[24].kicker).toContain('Joyeux Noël');
    expect(seen[30].kicker).toContain('Entre Noël et le Nouvel An');
    for (const [month, day] of [[10, 30], [6, 4], [0, 1]]) {
        await page.evaluate(([m, d]) => { adventNow = () => new Date(2026, m, d); initCategories(); }, [month, day]);
        await expect(page.locator('#btn-advent')).toHaveCount(0);
        await page.locator('#btn-arcade').click();
        await page.locator('#arcade-card-fetes').click();
        expect(await visibleScreen(page)).toBe('screen-fetes');
        const entry = page.locator('#arcade-card-advent');
        await expect(entry).toHaveClass(/is-closed/);
        await expect(page.locator('#arcade-best-advent')).toHaveText('Ouvre le 1er décembre');
        // `aria-disabled` : la carte est annoncée comme indisponible mais reste touchable, pour expliquer pourquoi.
        await entry.click({ force: true });
        expect(await visibleScreen(page)).toBe('screen-fetes');
        await expect(page.locator('#app-toast')).toContainText('1er décembre');
        // Même appelé directement, le calendrier ne s'ouvre pas.
        await page.evaluate(() => openAdvent('screen-fetes', 12));
        expect(await visibleScreen(page)).toBe('screen-fetes');
        await page.locator('#screen-fetes .back-btn').click();
        expect(await visibleScreen(page)).toBe('screen-arcade');
        await page.locator('#screen-arcade .back-btn').click();
    }
    await page.evaluate(() => { adventNow = () => new Date(2026, 11, 3); });
    await page.locator('#btn-arcade').click();
    await page.locator('#arcade-card-fetes').click();
    await expect(page.locator('#arcade-card-advent')).not.toHaveClass(/is-closed/);
    await page.locator('#arcade-card-advent').click();
    expect(await visibleScreen(page)).toBe('screen-advent');
    // Retour : on retrouve l'écran des fêtes, d'où l'on venait.
    await page.locator('#screen-advent .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-fetes');
});

test('Calendrier de l\'Avent : jouer toutes les cases offre le costume de Père Noël le 25 puis celui de fêtard le 31, et rien tant qu\'une case reste à ouvrir', async ({ page }) => {
    await page.evaluate(() => { localStorage.removeItem('historiaxe_rewards_v1'); });
    const playDay = (day, right) => page.evaluate(([d, ok]) => {
        adventNow = () => new Date(2026, 11, d);
        const year = MiniGamesCore.adventContent(d).year;
        adventAnswer(d, ok ? year : year + 1);
        return rewardsState();
    }, [day, right]);
    let state;
    for (let day = 1; day <= 24; day++) state = await playDay(day, day % 2 === 0);
    expect(state.owned).toEqual([]);
    state = await playDay(25, false);
    expect(state.owned).toEqual(['costume-noel']);
    expect(state.equipped.costume).toBe('costume-noel');
    await expect(page.locator('#app-toast')).toContainText('Père Noël');
    for (let day = 26; day <= 30; day++) state = await playDay(day, true);
    expect(state.owned).toEqual(['costume-noel']);
    state = await playDay(31, true);
    expect(state.owned).toEqual(['costume-noel', 'costume-fete']);
    expect(state.equipped.costume).toBe('costume-fete');
    // Clio porte le costume, la boutique le range avec les costumes de fête.
    await page.evaluate(() => { adventNow = () => new Date(2026, 11, 31); openShop('screen-categories'); });
    await expect(page.locator('#shop-clio-caption')).toContainText('Tenue de fêtard');
    await expect(page.locator('.shop-item[data-item="costume-noel"]')).toHaveClass(/is-owned/);
    await expect(page.locator('.shop-item[data-item="costume-fete"]')).toHaveClass(/is-owned/);
    await page.locator('.shop-item[data-item="costume-noel"] .shop-item-btn').click();
    await expect(page.locator('#shop-clio-caption')).toContainText('Costume de Père Noël');
    // Une case oubliée (le 9) : ni le Père Noël (1 à 25) ni le fêtard (1 à 31) tant qu'elle n'est pas rattrapée.
    await page.evaluate(() => { localStorage.removeItem('historiaxe_rewards_v1'); localStorage.removeItem('historiaxe_advent_v1'); });
    for (let day = 1; day <= 31; day++) if (day !== 9) state = await playDay(day, true);
    expect(state.owned).toEqual([]);
    await page.evaluate(() => { openShop('screen-categories'); });
    await expect(page.locator('.shop-item[data-item="costume-noel"]')).toHaveClass(/is-locked/);
    await expect(page.locator('.shop-item[data-item="costume-noel"] .shop-item-btn')).toBeDisabled();
    // Rattrapée le 31 : la case du 9 s'ouvre, et les deux cadeaux arrivent d'un coup (le fêtard, dernier offert, est porté).
    state = await page.evaluate(() => {
        adventNow = () => new Date(2026, 11, 31);
        adventAnswer(9, MiniGamesCore.adventContent(9).year);
        return rewardsState();
    });
    expect(state.owned).toEqual(['costume-noel', 'costume-fete']);
    expect(state.equipped.costume).toBe('costume-fete');
});

test('Quiz des fêtes : le premier mini-jeu, avant la roue des fêtes, qui propose les jeux de fête de la plus proche à la plus lointaine', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    const mini = page.locator('section[aria-labelledby="games-h-mini"] .arcade-card');
    await expect(mini).toHaveCount(4);
    await expect(mini.nth(0)).toContainText('Quiz des fêtes');
    await expect(mini.nth(1)).toContainText('La roue des fêtes');
    await expect(mini.nth(3)).toContainText('Siècles en chiffres romains');
    await expect(page.locator('#screen-arcade #arcade-card-advent, #screen-arcade #arcade-card-halloween, #screen-arcade #arcade-card-aprilfool, #screen-arcade #arcade-card-chinesenewyear')).toHaveCount(0);
    const setDay = (m, d) => page.evaluate(([mo, da]) => {
        const day = () => new Date(2026, mo, da);
        fetesNow = day; adventNow = day; halloweenNow = day; aprilfoolNow = day; chinesenewyearNow = day;
        renderGamesHub();
    }, [m, d]);
    // Le 1er novembre : l'Avent d'abord (dans 30 jours), puis le Nouvel An chinois (85), le poisson d'avril (151) et Halloween (364).
    await setDay(10, 1);
    await expect(page.locator('#arcade-best-fetes')).toHaveText("Prochaine fête : Calendrier de l'Avent, dans 30 jours");
    await mini.nth(0).click();
    expect(await visibleScreen(page)).toBe('screen-fetes');
    await expect(page.locator('#screen-fetes h2')).toHaveText('Quiz des fêtes');
    await expect(page.locator('#fetes-next')).toHaveText("Prochaine fête : Calendrier de l'Avent, dans 30 jours");
    await expect(page.locator('#fetes-menu .arcade-card')).toHaveCount(4);
    expect(await page.locator('#fetes-menu .arcade-card').evaluateAll(cards => cards.map(c => c.dataset.fete))).toEqual(['advent', 'chinesenewyear', 'aprilfool', 'halloween']);
    await page.locator('#screen-fetes .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
    // Le 25 octobre : Halloween en tête, dans 6 jours ; la veille, « demain » ; le jour même, « Aujourd'hui ».
    for (const [d, text, first] of [[25, 'Prochaine fête : Halloween, dans 6 jours', 'halloween'], [30, 'Prochaine fête : Halloween, demain !', 'halloween'], [31, "Aujourd'hui : Halloween !", 'halloween']]) {
        await page.evaluate(([mo, da]) => { const day = () => new Date(2026, mo, da); fetesNow = day; halloweenNow = day; openFetes('screen-arcade'); }, [9, d]);
        await expect(page.locator('#fetes-next')).toHaveText(text);
        expect((await page.locator('#fetes-menu .arcade-card').first().evaluate(c => c.dataset.fete))).toBe(first);
    }
    // Le 20 janvier : le Nouvel An chinois s'ouvre demain ; le 21, « En ce moment » (fête de plusieurs jours).
    await page.evaluate(() => { const day = () => new Date(2026, 0, 20); fetesNow = day; chinesenewyearNow = day; renderFetes(); });
    await expect(page.locator('#fetes-next')).toHaveText('Prochaine fête : Nouvel An chinois, demain !');
    await page.evaluate(() => { const day = () => new Date(2026, 0, 21); fetesNow = day; chinesenewyearNow = day; renderFetes(); });
    await expect(page.locator('#fetes-next')).toHaveText('En ce moment : Nouvel An chinois !');
    expect((await page.locator('#fetes-menu .arcade-card').first().evaluate(c => c.dataset.fete))).toBe('chinesenewyear');
    // En décembre, l'Avent est ouvert tout le mois : « En ce moment ».
    await page.evaluate(() => { const day = () => new Date(2026, 11, 15); fetesNow = day; adventNow = day; halloweenNow = day; chinesenewyearNow = day; renderFetes(); });
    await expect(page.locator('#fetes-next')).toHaveText("En ce moment : Calendrier de l'Avent !");
    expect((await page.locator('#fetes-menu .arcade-card').first().evaluate(c => c.dataset.fete))).toBe('advent');
});

test('Poisson d\'avril : fermé tous les jours sauf le 1er avril', async ({ page }) => {
    for (const [month, day] of [[2, 31], [3, 2], [9, 31], [11, 25]]) {
        await page.evaluate(([m, d]) => { aprilfoolNow = () => new Date(2026, m, d); showScreen('screen-fetes'); renderFetes(); }, [month, day]);
        const card = page.locator('#arcade-card-aprilfool');
        await expect(card).toHaveClass(/is-closed/);
        await expect(page.locator('#arcade-best-aprilfool')).toHaveText('Ouvre le 1er avril');
        await card.click({ force: true });
        expect(await visibleScreen(page)).toBe('screen-fetes');
        await expect(page.locator('#app-toast')).toContainText('1er avril');
        await page.evaluate(() => openAprilFool('screen-fetes'));
        expect(await visibleScreen(page)).toBe('screen-fetes');
    }
    await page.evaluate(() => { aprilfoolNow = () => new Date(2026, 3, 1); renderFetes(); });
    await expect(page.locator('#arcade-card-aprilfool')).not.toHaveClass(/is-closed/);
    await page.locator('#arcade-card-aprilfool').click();
    expect(await visibleScreen(page)).toBe('screen-aprilfool');
});

test('Poisson d\'avril : trois sortes de défis, une erreur n\'offre rien, dix sur dix offre le costume de bouffon (parties illimitées)', async ({ page }) => {
    await page.evaluate(() => { localStorage.removeItem('historiaxe_rewards_v1'); aprilfoolNow = () => new Date(2026, 3, 1); showScreen('screen-fetes'); renderFetes(); });
    await expect(page.locator('#arcade-best-aprilfool')).toHaveText('Pas encore joué');
    await page.locator('#arcade-card-aprilfool').click();
    expect(await visibleScreen(page)).toBe('screen-aprilfool');
    await expect(page.locator('#aprilfool-status')).toContainText('Défi 1 / 10');
    const kinds = new Set();
    // Un défi : bonne ou mauvaise réponse selon sa sorte (vrai/faux, vraie guerre, classement), puis « suivant ».
    const playRound = async (wrong) => {
        const q = await page.evaluate(() => { const r = aprilfoolGame.questions[aprilfoolGame.index]; return { type: r.type, real: r.real, answer: r.answer, order: r.order }; });
        kinds.add(q.type);
        if (q.type === 'order') {
            await expect(page.locator('#aprilfool-options .roman-tile')).toHaveCount(4);
            if (wrong) {
                await page.locator(`#aprilfool-options .roman-tile[data-item="${q.order[1]}"]`).click();
                await expect(page.locator('#aprilfool-feedback-title')).toContainText('Pas celui-là');
            }
            for (const item of q.order) await page.locator(`#aprilfool-options .roman-tile[data-item="${item}"]`).click();
            await expect(page.locator('#aprilfool-feedback-title')).toContainText(wrong ? 'erreur' : 'Bien classé');
        } else {
            const good = q.type === 'tf' ? (q.real ? 0 : 1) : q.answer;
            const choice = wrong ? (q.type === 'tf' ? 1 - good : (good + 1) % 4) : good;
            await expect(page.locator('#aprilfool-options .quiz-option')).toHaveCount(q.type === 'tf' ? 2 : 4);
            await page.locator(`#aprilfool-options .quiz-option[data-choice="${choice}"]`).click();
            await expect(page.locator('#aprilfool-feedback-title')).toHaveText(wrong ? 'Pas tout à fait…' : 'Juste !');
            await expect(page.locator('#aprilfool-options .quiz-option.correct')).toHaveCount(1);
        }
        await expect(page.locator('#aprilfool-feedback-text')).not.toBeEmpty();
        await page.locator('#aprilfool-next').click();
    };
    const play = async (wrongAt) => { for (let i = 0; i < 10; i++) await playRound(wrongAt.includes(i)); };
    // Neuf sur dix : pas de costume, on recommence tout de suite.
    await play([3]);
    await expect(page.locator('#aprilfool-over-title')).toHaveText('9 / 10 défis réussis');
    await expect(page.locator('#aprilfool-over-text')).toContainText('Recommencez autant de fois');
    expect((await page.evaluate(() => rewardsState())).owned).toEqual([]);
    // Dix sur dix à la partie suivante : le costume, porté tout de suite.
    await page.locator('#aprilfool-over .btn').click();
    await expect(page.locator('#aprilfool-status')).toContainText('Défi 1 / 10');
    await play([]);
    await expect(page.locator('#aprilfool-over-title')).toHaveText('10 / 10 défis réussis');
    await expect(page.locator('#aprilfool-over-text')).toContainText('bouffon');
    await expect(page.locator('#app-toast')).toContainText('bouffon');
    const state = await page.evaluate(() => rewardsState());
    expect(state.owned).toEqual(['costume-bouffon']);
    expect(state.equipped.costume).toBe('costume-bouffon');
    expect(await page.evaluate(() => aprilfoolProgress())).toEqual({ best: 10, plays: 2 });
    // Les trois sortes de défis sont passées au moins une fois sur les deux parties.
    expect([...kinds].sort()).toEqual(['order', 'pick', 'tf']);
    // Une troisième partie parfaite n'ajoute rien.
    await page.locator('#aprilfool-over .btn').click();
    await play([]);
    await expect(page.locator('#aprilfool-over-text')).toContainText('déjà');
    expect((await page.evaluate(() => rewardsState())).owned).toEqual(['costume-bouffon']);
    // Retour à l'écran des fêtes : le meilleur score ; Clio le porte dans la boutique.
    await page.locator('#screen-aprilfool .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-fetes');
    await expect(page.locator('#arcade-best-aprilfool')).toHaveText('Meilleur score : 10 / 10');
    await page.evaluate(() => openShop('screen-fetes'));
    await expect(page.locator('#shop-clio-caption')).toContainText('Costume de bouffon');
    await expect(page.locator('#shop-clio-avatar svg.clio-art')).toHaveAttribute('data-costume', 'bouffon');
});

test('Nouvel An chinois : fermé tous les jours sauf du 21 janvier au 6 mars', async ({ page }) => {
    for (const [month, day] of [[0, 20], [2, 7], [3, 1], [9, 31], [11, 25]]) {
        await page.evaluate(([m, d]) => { chinesenewyearNow = () => new Date(2026, m, d); showScreen('screen-fetes'); renderFetes(); }, [month, day]);
        const card = page.locator('#arcade-card-chinesenewyear');
        await expect(card).toHaveClass(/is-closed/);
        await expect(page.locator('#arcade-best-chinesenewyear')).toHaveText('Ouvre du 21 janvier au 6 mars');
        await card.click({ force: true });
        expect(await visibleScreen(page)).toBe('screen-fetes');
        await expect(page.locator('#app-toast')).toContainText('21 janvier au 6 mars');
        await page.evaluate(() => openChineseNewYear('screen-fetes'));
        expect(await visibleScreen(page)).toBe('screen-fetes');
    }
    for (const [month, day] of [[0, 21], [1, 10], [2, 6]]) {
        await page.evaluate(([m, d]) => { chinesenewyearNow = () => new Date(2026, m, d); renderFetes(); }, [month, day]);
        await expect(page.locator('#arcade-card-chinesenewyear')).not.toHaveClass(/is-closed/);
    }
    await page.locator('#arcade-card-chinesenewyear').click();
    expect(await visibleScreen(page)).toBe('screen-chinesenewyear');
});

test('Nouvel An chinois : quatre sortes de défis, une erreur n\'offre rien, dix sur dix offre la tenue du Nouvel An (parties illimitées)', async ({ page }) => {
    await page.evaluate(() => { localStorage.removeItem('historiaxe_rewards_v1'); chinesenewyearNow = () => new Date(2026, 1, 10); showScreen('screen-fetes'); renderFetes(); });
    await expect(page.locator('#arcade-best-chinesenewyear')).toHaveText('Pas encore joué');
    await page.locator('#arcade-card-chinesenewyear').click();
    expect(await visibleScreen(page)).toBe('screen-chinesenewyear');
    await expect(page.locator('#chinesenewyear-status')).toContainText('Défi 1 / 10');
    const kinds = new Set();
    const playRound = async (wrong) => {
        const q = await page.evaluate(() => { const r = chinesenewyearGame.questions[chinesenewyearGame.index]; return { type: r.type, topic: r.topic || '', real: r.real, answer: r.answer, order: r.order }; });
        kinds.add(q.type === 'pick' && q.topic.startsWith('zodiac-') ? 'zodiac' : q.type);
        if (q.type === 'order') {
            await expect(page.locator('#chinesenewyear-options .roman-tile')).toHaveCount(4);
            if (wrong) {
                await page.locator(`#chinesenewyear-options .roman-tile[data-item="${q.order[1]}"]`).click();
                await expect(page.locator('#chinesenewyear-feedback-title')).toContainText('Pas celui-là');
            }
            for (const item of q.order) await page.locator(`#chinesenewyear-options .roman-tile[data-item="${item}"]`).click();
            await expect(page.locator('#chinesenewyear-feedback-title')).toContainText(wrong ? 'erreur' : 'Bien classé');
        } else {
            const good = q.type === 'tf' ? (q.real ? 0 : 1) : q.answer;
            const choice = wrong ? (q.type === 'tf' ? 1 - good : (good + 1) % 4) : good;
            await expect(page.locator('#chinesenewyear-options .quiz-option')).toHaveCount(q.type === 'tf' ? 2 : 4);
            await page.locator(`#chinesenewyear-options .quiz-option[data-choice="${choice}"]`).click();
            await expect(page.locator('#chinesenewyear-feedback-title')).toHaveText(wrong ? 'Pas tout à fait…' : 'Juste !');
            await expect(page.locator('#chinesenewyear-options .quiz-option.correct')).toHaveCount(1);
        }
        await expect(page.locator('#chinesenewyear-feedback-text')).not.toBeEmpty();
        await page.locator('#chinesenewyear-next').click();
    };
    const play = async (wrongAt) => { for (let i = 0; i < 10; i++) await playRound(wrongAt.includes(i)); };
    await play([6]);
    await expect(page.locator('#chinesenewyear-over-title')).toHaveText('9 / 10 défis réussis');
    await expect(page.locator('#chinesenewyear-over-text')).toContainText('Recommencez autant de fois');
    expect((await page.evaluate(() => rewardsState())).owned).toEqual([]);
    await page.locator('#chinesenewyear-over .btn').click();
    await expect(page.locator('#chinesenewyear-status')).toContainText('Défi 1 / 10');
    await play([]);
    await expect(page.locator('#chinesenewyear-over-title')).toHaveText('10 / 10 défis réussis');
    await expect(page.locator('#chinesenewyear-over-text')).toContainText('Nouvel An chinois');
    await expect(page.locator('#app-toast')).toContainText('Nouvel An chinois');
    const state = await page.evaluate(() => rewardsState());
    expect(state.owned).toEqual(['costume-chinois']);
    expect(state.equipped.costume).toBe('costume-chinois');
    expect(await page.evaluate(() => chinesenewyearProgress())).toEqual({ best: 10, plays: 2 });
    // Toutes les sortes de défis sont passées : vrai/faux, choix, animal d'une année, classement.
    expect([...kinds].sort()).toEqual(['order', 'pick', 'tf', 'zodiac']);
    await page.locator('#screen-chinesenewyear .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-fetes');
    await expect(page.locator('#arcade-best-chinesenewyear')).toHaveText('Meilleur score : 10 / 10');
    await page.evaluate(() => openShop('screen-fetes'));
    await expect(page.locator('#shop-clio-caption')).toContainText('Tenue du Nouvel An chinois');
    await expect(page.locator('#shop-clio-avatar svg.clio-art')).toHaveAttribute('data-costume', 'tangzhuang');
});

test('Quiz d\'Halloween : fermé tous les jours sauf le 31 octobre', async ({ page }) => {
    for (const [month, day] of [[9, 30], [10, 1], [6, 4], [11, 25]]) {
        await page.evaluate(([m, d]) => { halloweenNow = () => new Date(2026, m, d); showScreen('screen-fetes'); renderFetes(); }, [month, day]);
        const card = page.locator('#arcade-card-halloween');
        await expect(card).toHaveClass(/is-closed/);
        await expect(page.locator('#arcade-best-halloween')).toHaveText('Ouvre le 31 octobre');
        await card.click({ force: true });
        expect(await visibleScreen(page)).toBe('screen-fetes');
        await expect(page.locator('#app-toast')).toContainText('31 octobre');
        await page.evaluate(() => openHalloween('screen-fetes'));
        expect(await visibleScreen(page)).toBe('screen-fetes');
    }
    await page.evaluate(() => { halloweenNow = () => new Date(2026, 9, 31); renderFetes(); });
    await expect(page.locator('#arcade-card-halloween')).not.toHaveClass(/is-closed/);
    await page.locator('#arcade-card-halloween').click();
    expect(await visibleScreen(page)).toBe('screen-halloween');
});

test('Quiz d\'Halloween : dix questions, un faux pas n\'offre rien, dix sur dix offre le costume de sorcière (parties illimitées)', async ({ page }) => {
    await page.evaluate(() => { localStorage.removeItem('historiaxe_rewards_v1'); halloweenNow = () => new Date(2026, 9, 31); showScreen('screen-fetes'); renderFetes(); });
    await expect(page.locator('#arcade-best-halloween')).toHaveText('Pas encore joué');
    await page.locator('#arcade-card-halloween').click();
    expect(await visibleScreen(page)).toBe('screen-halloween');
    await expect(page.locator('#halloween-status')).toContainText('Question 1 / 10');
    await expect(page.locator('#halloween-options .quiz-option')).toHaveCount(4);
    const play = async (wrongAt) => {
        for (let i = 0; i < 10; i++) {
            const answer = await page.evaluate(() => halloweenGame.questions[halloweenGame.index].answer);
            const wrong = wrongAt.includes(i);
            await page.locator(`#halloween-options .quiz-option[data-choice="${wrong ? (answer + 1) % 4 : answer}"]`).click();
            await expect(page.locator('#halloween-feedback-title')).toHaveText(wrong ? 'Pas tout à fait…' : 'Juste !');
            await expect(page.locator('#halloween-options .quiz-option.correct')).toHaveCount(1);
            await expect(page.locator('#halloween-options .quiz-option.wrong')).toHaveCount(wrong ? 1 : 0);
            await expect(page.locator('#halloween-feedback-text')).not.toBeEmpty();
            await page.locator('#halloween-next').click();
        }
    };
    // Neuf sur dix : pas de costume, on peut recommencer tout de suite.
    await play([4]);
    await expect(page.locator('#halloween-over-title')).toHaveText('9 / 10 bonnes réponses');
    await expect(page.locator('#halloween-over-text')).toContainText('Recommencez autant de fois');
    expect((await page.evaluate(() => rewardsState())).owned).toEqual([]);
    // Dix sur dix à la deuxième partie : le costume, porté tout de suite.
    await page.locator('#halloween-over .btn').click();
    await expect(page.locator('#halloween-status')).toContainText('Question 1 / 10');
    await play([]);
    await expect(page.locator('#halloween-over-title')).toHaveText('10 / 10 bonnes réponses');
    await expect(page.locator('#halloween-over-text')).toContainText('costume de sorcière');
    await expect(page.locator('#app-toast')).toContainText('sorcière');
    let state = await page.evaluate(() => rewardsState());
    expect(state.owned).toEqual(['costume-sorciere']);
    expect(state.equipped.costume).toBe('costume-sorciere');
    expect(await page.evaluate(() => halloweenProgress())).toEqual({ best: 10, plays: 2 });
    // Une troisième partie parfaite n'ajoute rien.
    await page.locator('#halloween-over .btn').click();
    await play([]);
    await expect(page.locator('#halloween-over-text')).toContainText('déjà');
    expect((await page.evaluate(() => rewardsState())).owned).toEqual(['costume-sorciere']);
    // Retour à la salle de jeux : le meilleur score ; la boutique range le costume avec les costumes de fête.
    await page.locator('#screen-halloween .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-fetes');
    await expect(page.locator('#arcade-best-halloween')).toHaveText('Meilleur score : 10 / 10');
    await page.evaluate(() => openShop('screen-arcade'));
    await expect(page.locator('#shop-clio-caption')).toContainText('Costume de sorcière');
    await expect(page.locator('.shop-item[data-item="costume-sorciere"]')).toHaveClass(/is-owned/);
    await expect(page.locator('#shop-clio-avatar svg.clio-art')).toHaveAttribute('data-costume', 'sorciere');
});

test('Casse-briques : cinq briques, la balle part au lancer, la plus ancienne se casse, une autre coûte une vie', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Casse-briques' }).click();
    expect(await visibleScreen(page)).toBe('screen-breakout');
    await expect(page.locator('#breakout-difficulty .is-active')).toHaveText('Moyen');
    await page.locator('#breakout-start').click();
    await expect(page.locator('#breakout-status')).toContainText('♥︎♥︎♥︎');
    expect(await page.evaluate(() => boGame.bricks.length)).toBe(5);
    expect(await page.evaluate(() => boGame.ball.stuck)).toBe(true);
    await page.locator('#screen-breakout .arcade-key-wide').click();
    await expect.poll(() => page.evaluate(() => boGame.ball.stuck)).toBe(false);
    // On fige la boucle pour viser : la balle sous la plus ancienne brique.
    await page.evaluate(() => {
        breakoutStop();
        const target = ArcadeExtraCore.breakoutTarget(boGame);
        boGame.ball.x = target.x + target.w / 2; boGame.ball.y = target.y + target.h + 9; boGame.ball.vx = 0; boGame.ball.vy = -ArcadeExtraCore.breakoutSpeed(boGame);
        breakoutAfter(ArcadeExtraCore.breakoutStep(boGame, 0.05));
    });
    await expect(page.locator('#breakout-message')).toContainText('✓');
    expect(await page.evaluate(() => boGame.bricks.length)).toBe(4);
    await page.evaluate(() => {
        const target = ArcadeExtraCore.breakoutTarget(boGame);
        const other = boGame.bricks.find(b => b !== target);
        boGame.ball.x = other.x + other.w / 2; boGame.ball.y = other.y + other.h + 9; boGame.ball.vx = 0; boGame.ball.vy = -ArcadeExtraCore.breakoutSpeed(boGame);
        breakoutAfter(ArcadeExtraCore.breakoutStep(boGame, 0.05));
    });
    await expect(page.locator('#breakout-message')).toContainText('Pas celle-ci');
    await expect(page.locator('#breakout-status')).toContainText('♥︎♥︎ ');
    await page.evaluate(() => { boGame.lives = 0; boGame.over = true; breakoutFinish(); });
    await expect(page.locator('#breakout-over')).toBeVisible();
    await expect(page.locator('#breakout-over-list li').first()).toContainText('avant');
    await page.locator('#screen-breakout .back-btn').click();
    await expect(page.locator('#arcade-best-breakout')).toContainText('Meilleur score');
});

test('Flappy Clio : Clio attend le premier battement, vole, passe une porte et finit sa partie', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Flappy Clio' }).click();
    expect(await visibleScreen(page)).toBe('screen-flappy');
    await expect(page.locator('#flappy-difficulty .is-active')).toHaveText('Moyen');
    await page.locator('#flappy-start').click();
    await expect(page.locator('#flappy-banner')).toContainText('grande ouverture');
    // La porte de départ n'a pas de choix : le bandeau des deux événements est masqué.
    await expect(page.locator('#flappy-choices')).toBeHidden();
    expect(await page.evaluate(() => flGame.gates.length)).toBe(8);
    const y0 = await page.evaluate(() => flGame.clio.y);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => flGame.clio.y)).toBe(y0);
    await page.locator('#screen-flappy .arcade-key-wide').click();
    await expect.poll(() => page.evaluate(() => flGame.started)).toBe(true);
    // Une porte franchie par la bonne ouverture : le banner donne le repère.
    await page.evaluate(() => {
        flappyStop();
        flGame.invulnerable = 0; flGame.started = true; flGame.waiting = false;
        const gate = flGame.gates.find(g => !g.done);
        gate.x = flGame.clio.x - gate.w / 2;
        flGame.clio.y = gate.gaps.find(p => p.correct).y; flGame.clio.vy = 0;
        flappyAfter(ArcadeExtraCore.flappyStep(flGame, 0.01));
    });
    await expect(page.locator('#flappy-message')).toContainText('✓');
    await expect(page.locator('#flappy-banner')).toContainText('Dernier repère');
    await page.evaluate(() => { flGame.lives = 0; flGame.over = true; flappyFinish(); });
    await expect(page.locator('#flappy-over')).toBeVisible();
    await page.locator('#screen-flappy .back-btn').click();
    await expect(page.locator('#arcade-best-flappy')).toContainText('Meilleur score');
});

test('Course de chars : pas de minuteur, l\'adversaire avance seul, départ à droite, récapitulatif ; puis à deux avec passage de l\'appareil', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Course de chars' }).click();
    expect(await visibleScreen(page)).toBe('screen-race');
    await expect(page.locator('#race-setup .btn')).toHaveCount(4);
    await page.locator('#race-setup .btn', { hasText: 'facile' }).click();
    await expect(page.locator('#race-track .race-lane')).toHaveCount(2);
    await expect(page.locator('#race-options .advent-option')).toHaveCount(4);
    await expect(page.locator('#race-timer-fill, #race-next')).toHaveCount(0);
    // Les chevaux partent de la droite, la ligne d'arrivée est à gauche.
    const lefts = () => page.evaluate(() => raceCars.map(c => parseFloat(c.style.left)));
    const flagLeft = await page.evaluate(() => { const f = document.querySelector('.race-flag'); const r = f.getBoundingClientRect(), road = f.parentElement.getBoundingClientRect(); return r.left - road.left; });
    expect(flagLeft).toBeLessThan(20);
    const start = await lefts();
    expect(start[0]).toBeGreaterThan(90);
    expect(start[1]).toBeGreaterThan(90);
    // L'adversaire avance sans qu'on réponde.
    await expect.poll(async () => (await lefts())[1], { timeout: 15_000 }).toBeLessThan(start[1] - 1);
    expect((await lefts())[0]).toBe(start[0]);
    // Une bonne réponse : une case, la bonne réponse reste visible, puis la question suivante arrive d'elle-même.
    const first = await page.evaluate(() => ({ answer: raceGame.question.answer, title: raceGame.question.event.title }));
    await page.locator(`#race-options .advent-option[data-year="${first.answer}"]`).click();
    await expect(page.locator('#race-feedback-title')).toContainText('Juste');
    await expect(page.locator('#race-options .advent-option.correct')).toHaveCount(1);
    await expect(page.locator('#race-status')).toContainText(/1 \/ 12/);
    await expect(page.locator('#race-feedback')).toBeHidden({ timeout: 3_000 });
    await expect(page.locator('#race-question')).not.toContainText(first.title);
    expect((await lefts())[0]).toBeLessThan(start[0] - 5);
    // Une mauvaise réponse : pas d'avance.
    const wrongYear = await page.evaluate(() => raceGame.question.options.find(y => y !== raceGame.question.answer));
    const posBefore = await page.evaluate(() => raceGame.pos[0]);
    await page.locator(`#race-options .advent-option[data-year="${wrongYear}"]`).click();
    await expect(page.locator('#race-feedback-title')).toHaveText('Pas tout à fait…');
    expect(await page.evaluate(() => raceGame.pos[0])).toBe(posBefore);
    await expect(page.locator('#race-feedback')).toBeHidden({ timeout: 3_000 });
    // Jusqu'à l'arrivée : douze bonnes réponses en tout, sans autre bouton que les années.
    for (let i = 0; i < 14; i++) {
        if (await page.locator('#race-over').isVisible()) break;
        await page.locator('#race-options .advent-option:not([disabled])').first().waitFor();
        const a = await page.evaluate(() => raceGame.question.answer);
        await page.locator(`#race-options .advent-option[data-year="${a}"]`).click();
        await page.waitForTimeout(1_150);
    }
    await expect(page.locator('#race-over')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('#race-over-title')).toHaveText('Victoire !');
    // Le récapitulatif : toutes les questions, avec leurs réussites et l'erreur.
    const total = await page.evaluate(() => raceGame.history.length);
    await expect(page.locator('#race-over-list li')).toHaveCount(total);
    await expect(page.locator('#race-over-list li.race-recap-wrong')).toHaveCount(1);
    await expect(page.locator('#race-over-list li.race-recap-wrong')).toContainText('réponse donnée');
    await expect(page.locator('#race-over-list li.race-recap-right').first()).toContainText('✓');
    await expect(page.locator('#race-recap-title')).toContainText(`12 bonne(s) réponse(s) sur ${total}`);
    await page.locator('#race-over .btn').click();
    await expect(page.locator('#race-setup')).toBeVisible();
    // À deux : la question du joueur 2 reste cachée jusqu'au « Prêt ».
    await page.locator('#race-setup .race-duo').click();
    await expect(page.locator('#race-turn')).toContainText('Joueur 1');
    const a1 = await page.evaluate(() => raceGame.question.answer);
    await page.locator(`#race-options .advent-option[data-year="${a1}"]`).click();
    await expect(page.locator('#race-handover')).toBeVisible({ timeout: 3_000 });
    await expect(page.locator('#race-play')).toBeHidden();
    await expect(page.locator('#race-handover-title')).toContainText('Joueur 2');
    await page.locator('#race-handover .btn').click();
    await expect(page.locator('#race-play')).toBeVisible();
    await expect(page.locator('#race-turn')).toContainText('Joueur 2');
    await page.locator('#screen-race .back-btn').click();
    expect(await visibleScreen(page)).toBe('screen-arcade');
});

test('Course de chars : l\'adversaire qui franchit la ligne le premier met fin à la course, récapitulatif compris', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Course de chars' }).click();
    await page.locator('#race-setup .btn', { hasText: 'difficile' }).click();
    await page.evaluate(() => { raceGame.pos[1] = raceGame.length - 0.05; });
    await expect(page.locator('#race-over')).toBeVisible({ timeout: 5_000 });
    await expect(page.locator('#race-over-title')).toHaveText('Défaite…');
    await expect(page.locator('#race-play')).toBeHidden();
    await expect(page.locator('#race-recap-title')).toContainText('0 bonne(s) réponse(s) sur 0');
    expect(await page.evaluate(() => raceMusicTimer)).toBe(0);
});

test('la salle de jeux ne tire que des événements ⭐ incontournables ; « Qui suis-je ? » tire ses figures selon leur notoriété (étoiles)', async ({ page }) => {
    await page.waitForFunction(() => window.bdd && window.bdd.some(c => (c.themes || []).some(t => t.id === 'thm_aut')), null, { timeout: 45_000 });
    const result = await page.evaluate(() => {
        const items = PathCore.flattenEvents(window.bdd);
        const essential = new Set(items.filter(i => i.essential).map(i => i.id));
        const pool = arcadePool();
        const candidates = whoFigures().candidates;
        const tier = d => ReflexionCore.whoSelect(candidates, d).correct;
        return {
            pool: pool.length,
            poolOutside: pool.filter(e => !essential.has(e.id)).length,
            easy: tier('easy').length, easyWrong: tier('easy').filter(e => e.etoiles !== 3).length,
            normal: tier('normal').length, normalWrong: tier('normal').filter(e => e.etoiles !== 2).length,
            hard: tier('hard').length, hardWrong: tier('hard').filter(e => e.etoiles !== 1).length
        };
    });
    expect(result.pool).toBeGreaterThan(100);
    expect(result.poolOutside).toBe(0);
    expect(result.easy).toBeGreaterThan(100);
    expect(result.normal).toBeGreaterThan(500);
    expect(result.hard).toBeGreaterThan(1000);
    expect(result.easyWrong + result.normalWrong + result.hardWrong).toBe(0);
});

test('Pendu des dates : des chiffres à proposer, une année entière avec « plus tôt / plus tard », cinq événements', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Pendu des dates' }).click();
    expect(await visibleScreen(page)).toBe('screen-hangman');
    await page.locator('#hangman-setup .btn').click();
    await expect(page.locator('#hangman-status')).toContainText('Événement 1 / 5');
    await expect(page.locator('#hangman-pad .hangman-digit')).toHaveCount(10);
    const info = await page.evaluate(() => { const q = ReflexionCore.hangmanQuestion(hangmanGame); return { digits: q.digits, date: q.event.date }; });
    await expect(page.locator('#hangman-slots .hangman-slot')).toHaveCount(info.digits.length);
    // Un chiffre qui n'y est pas : une vie de moins.
    const absent = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(d => !info.digits.includes(String(d)));
    await page.locator(`#hangman-pad .hangman-digit[data-digit="${absent}"]`).click();
    await expect(page.locator('#hangman-lives')).toHaveAttribute('aria-label', '3 vies');
    await expect(page.locator(`#hangman-pad .hangman-digit[data-digit="${absent}"]`)).toHaveClass(/wrong/);
    // Un chiffre qui y est : il se dévoile.
    await page.locator(`#hangman-pad .hangman-digit[data-digit="${info.digits[0]}"]`).click();
    await expect(page.locator('#hangman-slots .hangman-slot.is-found').first()).toHaveText(info.digits[0]);
    // Une année entière fausse : « plus tôt » ou « plus tard ».
    const tooLate = Math.abs(info.date) + 400 > 9999 ? 9999 : Math.abs(info.date) + 400;
    await page.locator('#hangman-year').fill(String(tooLate));
    if (info.date < 0) await page.locator('#hangman-year-bc').check();
    await page.locator('#hangman-try button').click();
    await expect(page.locator('#hangman-hint')).toBeVisible();
    await expect(page.locator('#hangman-hint')).toContainText(/plus (TÔT|TARD)/);
    // La bonne année : gagné.
    await page.locator('#hangman-year').fill(String(Math.abs(info.date)));
    if (info.date < 0) await page.locator('#hangman-year-bc').check(); else await page.locator('#hangman-year-bc').uncheck();
    await page.locator('#hangman-try button').click();
    await expect(page.locator('#hangman-feedback-title')).toContainText('Trouvé');
    await page.locator('#hangman-next').click();
    for (let i = 0; i < 4; i++) {
        const d = await page.evaluate(() => ReflexionCore.hangmanQuestion(hangmanGame).event.date);
        await page.locator('#hangman-year').fill(String(Math.abs(d)));
        if (d < 0) await page.locator('#hangman-year-bc').check();
        await page.locator('#hangman-try button').click();
        await page.locator('#hangman-next').click();
    }
    await expect(page.locator('#hangman-over')).toBeVisible();
    await expect(page.locator('#hangman-over-list li')).toHaveCount(5);
    await page.locator('#screen-hangman .back-btn').click();
    await expect(page.locator('#arcade-best-hangman')).toContainText('Meilleur score');
});

test('Difficulté : le niveau choisi est retenu, change les règles (pendu, anachronismes) et pèse sur le score', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    // Pendu, facile : six vies et le premier chiffre offert.
    await page.locator('.arcade-card', { hasText: 'Pendu des dates' }).click();
    await page.locator('#hangman-difficulty .arcade-difficulty-btn', { hasText: 'Facile' }).click();
    await expect(page.locator('#hangman-difficulty')).toContainText('premier chiffre offert');
    await page.locator('#hangman-setup .btn').click();
    await expect(page.locator('#hangman-lives')).toHaveAttribute('aria-label', '6 vies');
    const info = await page.evaluate(() => { const q = ReflexionCore.hangmanQuestion(hangmanGame); return { digits: q.digits }; });
    if (info.digits.length >= 3) {
        await expect(page.locator('#hangman-slots .hangman-slot.is-found').first()).toHaveText(info.digits[0]);
        await expect(page.locator(`#hangman-pad .hangman-digit[data-digit="${info.digits[0]}"]`)).toBeDisabled();
    }
    // Le score compté : ×0,5 en facile.
    await page.evaluate(() => { hangmanGame.score = 200; hangmanGame.over = true; hangmanFinish(); });
    await expect(page.locator('#hangman-over-text')).toContainText('Facile ×0,5 : 100 pts comptés');
    await expect(page.locator('#hangman-over-text')).toContainText('Meilleur score : 100');
    await page.locator('#screen-hangman .back-btn').click();
    // Retenu d'une visite à l'autre.
    await page.locator('.arcade-card', { hasText: 'Pendu des dates' }).click();
    await expect(page.locator('#hangman-difficulty .is-active')).toHaveText('Facile');
    await page.locator('#hangman-difficulty .arcade-difficulty-btn', { hasText: 'Difficile' }).click();
    await page.locator('#hangman-setup .btn').click();
    await expect(page.locator('#hangman-lives')).toHaveAttribute('aria-label', '3 vies');
    await page.locator('#screen-hangman .back-btn').click();
    // Anachronismes, facile : le nombre d'intrus est annoncé.
    await page.locator('.arcade-card', { hasText: 'Chasse aux anachronismes' }).click();
    await page.locator('#scene-difficulty .arcade-difficulty-btn', { hasText: 'Facile' }).click();
    await page.locator('#scene-setup .btn').click();
    await expect(page.locator('#scene-intro')).toContainText('Intrus à trouver :');
});

test('Memory : facile, le dos des cartes dit leur genre (couleur et symbole) ; difficile, dix-huit cartes', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Memory' }).click();
    await page.locator('#memory-difficulty .arcade-difficulty-btn', { hasText: 'Facile' }).click();
    await page.locator('#memory-setup .btn').click();
    await expect(page.locator('#memory-grid .memory-card')).toHaveCount(12);
    await expect(page.locator('#memory-grid .is-back-date')).toHaveCount(6);
    await expect(page.locator('#memory-grid .is-back-event')).toHaveCount(6);
    await expect(page.locator('#memory-grid .is-back-date').first()).toHaveText('📅');
    await expect(page.locator('#memory-grid .is-back-event').first()).toHaveAttribute('aria-label', /face cachée : événement/);
    // Retourner une carte la montre face visible, sans la couleur du dos.
    await page.locator('#memory-grid .is-back-date').first().click();
    await expect(page.locator('#memory-grid .memory-card.is-up')).toHaveCount(1);
    await expect(page.locator('#memory-grid .is-back-date')).toHaveCount(5);
    await page.locator('#screen-memory .back-btn').click();

    await page.locator('.arcade-card', { hasText: 'Memory' }).click();
    await page.locator('#memory-difficulty .arcade-difficulty-btn', { hasText: 'Difficile' }).click();
    await page.locator('#memory-setup .btn').click();
    await expect(page.locator('#memory-grid .memory-card')).toHaveCount(18);
    await expect(page.locator('#memory-status')).toContainText('0 / 9');
    await expect(page.locator('#memory-grid .is-back-date')).toHaveCount(0);
    for (let pair = 0; pair < 9; pair++) {
        const idx = await page.evaluate((pair) => [memoryGame.cards.findIndex(c => c.pair === pair && c.side === 'event'), memoryGame.cards.findIndex(c => c.pair === pair && c.side === 'date')], pair);
        await page.locator('#memory-grid .memory-card').nth(idx[0]).click();
        await page.locator('#memory-grid .memory-card').nth(idx[1]).click();
    }
    await expect(page.locator('#memory-over')).toBeVisible();
    await expect(page.locator('#memory-over-text')).toContainText('0 erreurs, 900 points');
    await expect(page.locator('#memory-over-text')).toContainText('Difficile ×1,5 : 1350 pts comptés');
});

test('Casse-briques : le niveau règle la raquette et la balle ; en facile, la brique à casser est entourée', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Casse-briques' }).click();
    await page.locator('#breakout-difficulty .arcade-difficulty-btn', { hasText: 'Facile' }).click();
    await expect(page.locator('#breakout-difficulty')).toContainText('Raquette large');
    await page.locator('#breakout-start').click();
    expect(await page.evaluate(() => ({ w: boGame.paddle.w, bricks: boGame.bricks.length, d: boGame.difficulty, target: boGame.level.showTarget })))
        .toEqual({ w: 96, bricks: 4, d: 'easy', target: true });
    await page.evaluate(() => { breakoutStop(); boGame.score = 100; boGame.over = true; breakoutFinish(); });
    await expect(page.locator('#breakout-over-text')).toContainText('Facile ×0,5 : 50 pts comptés');
    await page.locator('#breakout-difficulty .arcade-difficulty-btn', { hasText: 'Difficile' }).click();
    await page.locator('#breakout-over .btn').click();
    expect(await page.evaluate(() => ({ w: boGame.paddle.w, d: boGame.difficulty }))).toEqual({ w: 72, d: 'hard' });
    await page.evaluate(() => breakoutStop());
});

test('Flappy Clio : le bandeau donne les deux événements de la prochaine porte (↑ haut, ↓ bas), sans date sur les ouvertures ; le niveau règle la vitesse', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Flappy Clio' }).click();
    await page.locator('#flappy-difficulty .arcade-difficulty-btn', { hasText: 'Facile' }).click();
    await expect(page.locator('#flappy-difficulty')).toContainText('Défilement lent');
    await page.locator('#flappy-start').click();
    expect(await page.evaluate(() => ({ d: flGame.difficulty, speed: ArcadeExtraCore.flappySpeed(flGame) }))).toEqual({ d: 'easy', speed: 65 });
    // On franchit la porte de départ : la porte suivante a deux événements, dans le bandeau, dans l'ordre des ouvertures.
    await page.evaluate(() => {
        flappyStop();
        flGame.invulnerable = 0; flGame.started = true; flGame.waiting = false;
        const gate = flGame.gates.find(g => !g.done);
        gate.x = flGame.clio.x - gate.w / 2;
        flGame.clio.y = gate.gaps[0].y; flGame.clio.vy = 0;
        flappyAfter(ArcadeExtraCore.flappyStep(flGame, 0.01));
        flappyRenderChoices();
    });
    await expect(page.locator('#flappy-choices')).toBeVisible();
    const expected = await page.evaluate(() => {
        const gate = flGame.gates.find(g => !g.done);
        const sorted = gate.gaps.slice().sort((a, b) => a.y - b.y);
        return { up: '↑ ' + sorted[0].event.title, down: '↓ ' + sorted[1].event.title, last: flGame.last.title };
    });
    await expect(page.locator('#flappy-choice-up')).toHaveText(expected.up);
    await expect(page.locator('#flappy-choice-down')).toHaveText(expected.down);
    await expect(page.locator('#flappy-banner')).toContainText(expected.last);
    // La mauvaise ouverture : le message nomme les deux événements.
    await page.evaluate(() => {
        const gate = flGame.gates.find(g => !g.done);
        gate.x = flGame.clio.x - gate.w / 2;
        flGame.clio.y = gate.gaps.find(p => !p.correct).y; flGame.clio.vy = 0;
        flappyAfter(ArcadeExtraCore.flappyStep(flGame, 0.01));
    });
    await expect(page.locator('#flappy-message')).toContainText('est plus ancien que le dernier repère');
    await page.evaluate(() => { flGame.score = 100; flGame.over = true; flappyFinish(); });
    await expect(page.locator('#flappy-over-text')).toContainText('Facile ×0,5 : 50 pts comptés');
    await expect(page.locator('#flappy-over-list li').first()).toContainText('au lieu de');
});

test('Qui suis-je ? : le niveau choisit les figures (étoiles) et les indices montrés au départ', async ({ page }) => {
    await page.locator('#btn-arcade').click();
    await page.locator('.arcade-card', { hasText: 'Qui suis-je' }).click();
    await page.locator('#who-difficulty .arcade-difficulty-btn', { hasText: 'Facile' }).click();
    await expect(page.locator('#who-difficulty')).toContainText('connues presque partout');
    await page.locator('#who-setup .btn').click();
    await expect(page.locator('#who-status')).toContainText('Manche 1 / 6');
    // Facile : des figures à trois étoiles, deux indices dès le départ, mauvaises réponses de toutes notoriétés.
    expect(await page.evaluate(() => ({ d: whoGame.difficulty, stars: whoGame.questions.map(q => q.event.etoiles) }))).toEqual({ d: 'easy', stars: [3, 3, 3, 3, 3, 3] });
    await expect(page.locator('#who-clues .who-clue')).toHaveCount(2);
    const name = await page.evaluate(() => ReflexionCore.whoQuestion(whoGame).name);
    // Pas de contour de renommée avant la réponse (il dirait que la figure est célèbre), le contour or et l'étiquette après.
    await expect(page.locator('#who-portrait-img')).not.toHaveClass(/renown/);
    await page.locator('#who-options .who-option', { hasText: name }).first().click();
    await expect(page.locator('#who-feedback-title')).toContainText('80');
    await expect(page.locator('#who-portrait-img')).toHaveClass(/renown-img renown-3/);
    await expect(page.locator('#who-feedback-renown')).toContainText('Renommée mondiale');
    // Difficile : des figures à une étoile, un seul indice.
    await page.evaluate(() => { whoGame.over = true; whoFinish(); });
    await expect(page.locator('#who-over-text')).toContainText('Facile ×0,5');
    await page.locator('#who-difficulty-over .arcade-difficulty-btn', { hasText: 'Difficile' }).click();
    await page.locator('#who-over .btn').click();
    await expect(page.locator('#who-status')).toContainText('Manche 1 / 6');
    expect(await page.evaluate(() => ({ d: whoGame.difficulty, stars: [...new Set(whoGame.questions.map(q => q.event.etoiles))] }))).toEqual({ d: 'hard', stars: [1] });
    await expect(page.locator('#who-clues .who-clue')).toHaveCount(1);
});
