// =========================================================================
// === RÉCOMPENSES — PIÈCES, SÉRIE DE VICTOIRES, CARTES, BOUTIQUE (écrans et effets) ===
// =========================================================================
// Les règles (combien de pièces, quelle carte tombe, ce qu'on peut acheter) sont dans js/rewardsCore.js, testé hors
// navigateur ; ici : l'état stocké, les écrans (boutique de Clio, album des personnages, révélation d'une carte), la
// barre « pièces · série · boutique · album » et les effets de fin de niveau (étoiles qui jaillissent, pièces qui
// volent jusqu'au porte-monnaie, compteur qui monte). Tous les effets respectent « réduire les animations » : on
// montre alors directement les valeurs finales.
//
// Trois portes d'entrée, appelées par le reste du jeu :
//  - rewardsOnLevelFinish : fin d'un niveau du Chemin (js/app/path.js) ;
//  - rewardsOnExpeditionFinish : fin d'une Expédition libre (js/app/expedition.js) ;
//  - rewardsOnGameEnd : fin d'une partie libre (endGame, js/app/session-end.js).

let rewardsCache = null; // { bdd, size, albums, items }
let rewardsReturn = 'screen-categories';
let rewardsReveal = null; // { cards, index } pendant la révélation

function rewardsReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Les albums du pack chargé, et un index id → fiche (pour afficher un portrait et ouvrir sa fiche).
function rewardsData() {
    const current = window.bdd || bdd || [];
    const size = current.length;
    if (rewardsCache && rewardsCache.bdd === current && rewardsCache.size === size) return rewardsCache;
    const albums = RewardsCore.buildAlbums(PathCore.WORLDS, RewardsCore.flattenPortraits(current));
    const items = new Map();
    getAllEventsWithLocation().forEach(item => { if (portraitOf(item.event)) items.set(item.event.id, item); });
    rewardsCache = { bdd: current, size, albums, items };
    return rewardsCache;
}

function rewardsState() { return RewardsCore.normalizeState(typeof rewardsLoad === 'function' ? rewardsLoad() : null); }
function rewardsCommit(state) { if (typeof rewardsSave === 'function') rewardsSave(state); }

function rewardsAlbumTotals(state) {
    const data = rewardsData();
    let have = 0, total = 0;
    Object.keys(data.albums).forEach(id => {
        const p = RewardsCore.albumProgress(state, data.albums[id]);
        have += p.have; total += p.total;
    });
    return { have, total };
}

function rewardsWorldReached(worldId) {
    const world = PathCore.findWorld(worldId);
    return !!world && PathCore.isWorldUnlocked(world, pathProgress());
}

// --- La barre pièces · série · boutique · album ----------------------------------------------------------

// Une bulle d'explication sur une pastille (pièces, série) : au survol à la souris, au focus au clavier, au
// toucher sur tactile (elle se referme en touchant ailleurs, ou toute seule après quelques secondes).
// Le texte est aussi ajouté au libellé lu par les lecteurs d'écran.
let rewardsTipTimer = null;
function rewardsCloseTips() {
    clearTimeout(rewardsTipTimer);
    document.querySelectorAll('.rewards-chip.is-tip-open').forEach(el => el.classList.remove('is-tip-open'));
}
function rewardsAttachTip(chip, text) {
    if (!chip || !text) return;
    chip.tabIndex = 0;
    chip.setAttribute('aria-label', chip.getAttribute('aria-label') + ' — ' + text);
    const tip = document.createElement('span');
    tip.className = 'rewards-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.textContent = text;
    chip.appendChild(tip);
    chip.addEventListener('click', event => {
        event.stopPropagation();
        const open = !chip.classList.contains('is-tip-open');
        rewardsCloseTips();
        if (!open) return;
        chip.classList.add('is-tip-open');
        rewardsTipTimer = setTimeout(rewardsCloseTips, 6000);
    });
    chip.addEventListener('keydown', event => { if (event.key === 'Escape') rewardsCloseTips(); });
}
document.addEventListener('click', rewardsCloseTips);

// `opts.compact` (accueil) : une seule ligne de quatre tuiles, sans les pastilles pièces et série ; les pièces s'affichent
// sous « Boutique », là où elles se dépensent, et la série (une affaire du Chemin) sur la carte du Chemin (renderPathCard).
// `opts.append` : la barre se pose à la fin du conteneur (sous les boutons ronds) au lieu d'en tête.
function renderRewardsBar(container, returnScreen, opts = {}) {
    if (!container) return;
    const old = container.querySelector(':scope > .rewards-bar');
    if (old) old.remove();
    const state = rewardsState();
    const totals = rewardsAlbumTotals(state);
    const bar = document.createElement('div');
    bar.className = 'rewards-bar' + (opts.compact ? ' is-compact' : '');
    bar.innerHTML = (opts.compact ? `
        <button type="button" class="rewards-btn rewards-shop-btn"><span aria-hidden="true">🛍️</span> <span class="rewards-btn-label"></span> <small class="rewards-coins"><b class="rewards-coins-n"></b> 🪙</small></button>` : `
        <span class="rewards-chip rewards-coins" role="img"><span aria-hidden="true">🪙</span> <b class="rewards-coins-n"></b></span>
        <span class="rewards-chip rewards-streak" role="img"><span aria-hidden="true">⚡︎</span> <b class="rewards-streak-n"></b></span>
        <button type="button" class="rewards-btn rewards-shop-btn"><span aria-hidden="true">🛍️</span> <span class="rewards-btn-label"></span></button>`) + `
        <button type="button" class="rewards-btn rewards-album-btn"><span aria-hidden="true">🎴</span> <span class="rewards-btn-label"></span> <small></small></button>
        <button type="button" class="rewards-btn rewards-friends-btn"><span aria-hidden="true">🤝</span> <span class="rewards-btn-label"></span> <small></small></button>
        <button type="button" class="rewards-btn rewards-team-btn"><span aria-hidden="true">👥</span> <span class="rewards-btn-label"></span> <small></small></button>`;
    bar.querySelector('.rewards-coins-n').innerText = state.coins;
    if (opts.compact) {
        bar.querySelector('.rewards-shop-btn').setAttribute('aria-label', t('rewards.shop') + ' — ' + t('rewards.coins_aria', { count: state.coins }));
    } else {
        bar.querySelector('.rewards-coins').setAttribute('aria-label', t('rewards.coins_aria', { count: state.coins }));
        bar.querySelector('.rewards-streak-n').innerText = state.streak.current;
        bar.querySelector('.rewards-streak').setAttribute('aria-label', t('rewards.streak_aria', { count: state.streak.current }));
        bar.querySelector('.rewards-streak').classList.toggle('is-hot', state.streak.current >= 2);
        rewardsAttachTip(bar.querySelector('.rewards-coins'), t('rewards.coins_tip'));
        rewardsAttachTip(bar.querySelector('.rewards-streak'), t('rewards.streak_tip'));
    }
    bar.querySelector('.rewards-shop-btn .rewards-btn-label').innerText = t('rewards.shop');
    bar.querySelector('.rewards-album-btn .rewards-btn-label').innerText = t('rewards.album');
    bar.querySelector('.rewards-album-btn small').innerText = totals.have + '/' + totals.total;
    bar.querySelector('.rewards-team-btn .rewards-btn-label').innerText = t('team.short');
    bar.querySelector('.rewards-team-btn small').innerText = typeof teamChipText === 'function' ? teamChipText() : '';
    // Une équipe déjà consultée : son écusson remplace l'emoji de la pastille.
    if (typeof teamCache !== 'undefined' && teamCache && teamCache.badge && typeof TeamBadge !== 'undefined') {
        const icon = bar.querySelector('.rewards-team-btn > span[aria-hidden]');
        icon.className = 'rewards-team-badge';
        icon.innerHTML = TeamBadge.render(teamCache.badge, { uid: 'chip' });
    }
    bar.querySelector('.rewards-friends-btn .rewards-btn-label').innerText = t('friends.short');
    bar.querySelector('.rewards-friends-btn small').innerText = typeof friendsChipText === 'function' ? friendsChipText() : '';
    bar.querySelector('.rewards-friends-btn').onclick = () => openFriends(returnScreen);
    // Un relevé discret des demandes d'ami en attente (au plus toutes les cinq minutes).
    if (typeof friendsPrefetch === 'function') friendsPrefetch();
    if (typeof suggestionsNewsCheck === 'function') suggestionsNewsCheck();
    bar.querySelector('.rewards-team-btn').onclick = () => openTeam(returnScreen);
    bar.querySelector('.rewards-shop-btn').onclick = () => openShop(returnScreen);
    bar.querySelector('.rewards-album-btn').onclick = () => openAlbum(returnScreen);
    if (opts.append) container.appendChild(bar);
    else container.insertBefore(bar, container.firstChild);
}

// --- Fin d'un niveau du Chemin --------------------------------------------------------------------------

// info : { worldId, won, stars, prevStars, boss, stagesDone }. Verse pièces, série et cartes ; renvoie le résumé affiché
// sur l'écran de fin (et rejoué par rewardsPlayFinal).
function rewardsOnLevelFinish(info) {
    let state = rewardsState();
    const before = state.coins;
    const streak = RewardsCore.recordStreak(state, info.won);
    state = streak.state;
    const coins = RewardsCore.levelCoins({
        won: info.won, stars: info.stars, prevStars: info.prevStars, boss: info.boss,
        stagesDone: info.stagesDone, streakAfter: streak.current
    });
    state = RewardsCore.addCoins(state, coins.total + streak.milestone);

    const world = PathCore.findWorld(info.worldId);
    const data = rewardsData();
    const album = world ? RewardsCore.albumOfWorld(data.albums, world) : [];
    const count = RewardsCore.cardCount({ won: info.won, stars: info.stars, prevStars: info.prevStars, boss: info.boss });
    let drawn = [], duplicateCoins = 0, albumBonus = 0;
    if (count > 0 && album.length) {
        const draw = RewardsCore.drawCards(state, album, count, null, !!info.boss && info.prevStars === 0);
        state = draw.state;
        drawn = draw.drawn;
        duplicateCoins = draw.coins;
        const claim = RewardsCore.claimAlbum(state, world.island ? world.parent : world.id, album);
        state = claim.state;
        albumBonus = claim.bonus;
    }
    rewardsCommit(state);
    return {
        coins: coins.total, parts: coins.parts, milestone: streak.milestone, duplicateCoins, albumBonus,
        total: coins.total + streak.milestone + duplicateCoins + albumBonus,
        streak: { current: streak.current, best: streak.best, broken: !info.won },
        cards: drawn, before, balance: state.coins, played: false
    };
}

// Expédition libre : quelques pièces, dans le plafond des parties libres.
function rewardsOnExpeditionFinish(won, stagesDone) {
    const wanted = stagesDone * 4 + (won ? 20 : 0);
    const before = rewardsState().coins;
    const res = RewardsCore.awardStandalone(rewardsState(), wanted);
    rewardsCommit(res.state);
    return { coins: res.paid, parts: {}, milestone: 0, duplicateCoins: 0, albumBonus: 0, total: res.paid, capped: res.capped,
        streak: null, cards: [], before, balance: res.state.coins, played: false };
}

// Partie libre (endGame) : renvoie { paid, capped, balance } ou null (mode sans enjeu, ou rien gagné).
function rewardsOnGameEnd(info) {
    const wanted = RewardsCore.gameCoins({
        mode: info.mode, won: info.isWin, score: info.score, perfect: info.perfect,
        daily: info.mode === 'daily' || info.mode === 'weekly'
    });
    if (wanted <= 0) return null;
    const res = RewardsCore.awardStandalone(rewardsState(), wanted);
    rewardsCommit(res.state);
    return { paid: res.paid, capped: res.capped, balance: res.state.coins };
}

// Écran de fin d'une partie libre : « +12 🪙 » qui monte, quelques pièces qui s'envolent.
let rewardsEndToken = 0; // une animation plus ancienne ne doit pas écraser la dernière partie

function rewardsShowEndCoins(info) {
    const el = document.getElementById('end-coins');
    if (!el) return;
    const token = ++rewardsEndToken;
    if (!info) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.classList.toggle('is-capped', info.paid === 0);
    if (info.paid === 0) {
        el.innerText = t('rewards.cap_reached');
        return;
    }
    replayAnimClass(el, 'xp-rise');
    animateCountUp(0, info.paid, 700, (val) => {
        if (token === rewardsEndToken) el.innerText = t('rewards.end_coins', { n: val, balance: info.balance });
    });
    if (!rewardsReducedMotion()) rewardsBurst(el, el, '🪙', Math.min(6, Math.ceil(info.paid / 4)), true);
}

// --- L'écran de fin d'un niveau : le résumé, puis les effets ---------------------------------------------------------

function rewardsPartLine(key, n, params) {
    const li = document.createElement('li');
    li.innerText = t(key, params || {}) + ' +' + n;
    return li;
}

function rewardsRenderFinal(extra, r) {
    if (!extra || !r) return;
    const box = document.createElement('div');
    box.className = 'rewards-summary';
    const head = document.createElement('div');
    head.className = 'rewards-final-head';
    head.innerHTML = '<span class="rewards-final-gain" id="rewards-final-gain"></span><span class="rewards-chip" id="rewards-final-wallet"><span aria-hidden="true">🪙</span> <b></b></span>';
    head.querySelector('#rewards-final-gain').innerText = r.played ? '+' + r.total + ' 🪙' : '+0 🪙';
    head.querySelector('b').innerText = r.played ? r.balance : r.before;
    box.appendChild(head);

    const list = document.createElement('ul');
    list.className = 'rewards-parts';
    const p = r.parts || {};
    if (p.base) list.appendChild(rewardsPartLine('rewards.part_level', p.base));
    if (p.consolation) list.appendChild(rewardsPartLine('rewards.part_consolation', p.consolation));
    if (p.firstClear) list.appendChild(rewardsPartLine('rewards.part_first', p.firstClear));
    if (p.streak) list.appendChild(rewardsPartLine('rewards.part_streak', p.streak, { n: r.streak.current }));
    if (r.milestone) list.appendChild(rewardsPartLine('rewards.part_milestone', r.milestone, { n: r.streak.current }));
    if (r.duplicateCoins) list.appendChild(rewardsPartLine('rewards.part_duplicate', r.duplicateCoins));
    if (r.albumBonus) list.appendChild(rewardsPartLine('rewards.part_album', r.albumBonus));
    if (list.children.length) box.appendChild(list);
    if (r.capped) {
        const cap = document.createElement('p');
        cap.className = 'rewards-cap';
        cap.innerText = t('rewards.cap_reached');
        box.appendChild(cap);
    }

    if (r.cards && r.cards.length) {
        const cards = document.createElement('div');
        cards.className = 'rewards-card-chips';
        r.cards.forEach(c => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'rewards-card-chip rarity-' + c.rarity;
            chip.innerText = '🎴';
            chip.setAttribute('aria-label', t('rewards.card_chip_aria', { rarity: t('rewards.rarity.' + c.rarity) }));
            chip.onclick = () => rewardsRevealCards(r.cards);
            cards.appendChild(chip);
        });
        box.appendChild(cards);
    }
    if (r.streak) {
        const s = document.createElement('p');
        s.className = 'rewards-streak-line' + (r.streak.current >= 2 ? ' is-hot' : '');
        s.innerText = r.streak.broken ? t('rewards.streak_broken', { best: r.streak.best }) : t('rewards.streak_line', { n: r.streak.current });
        box.appendChild(s);
    }
    extra.appendChild(box);
}

// Les effets d'un résumé, une seule fois : les étoiles jaillissent (CSS), le gain monte et les pièces volent vers
// le porte-monnaie, puis les cartes se retournent.
function rewardsPlayFinal(r) {
    if (!r || r.played) return;
    r.played = true;
    const gain = document.getElementById('rewards-final-gain');
    const wallet = document.getElementById('rewards-final-wallet');
    const stars = document.querySelector('.path-final-stars');
    const settle = () => {
        if (gain) gain.innerText = '+' + r.total + ' 🪙';
        if (wallet) wallet.querySelector('b').innerText = r.balance;
    };
    const reveal = () => {
        const final = document.getElementById('expedition-final');
        const onFinalScreen = !document.getElementById('screen-expedition').classList.contains('hidden') && final && !final.classList.contains('hidden');
        if (onFinalScreen && r.cards && r.cards.length) rewardsRevealCards(r.cards);
    };
    if (rewardsReducedMotion()) { settle(); reveal(); return; }
    // Les étoiles arrivent (animation CSS, 0,25 s d'écart), puis les pièces.
    setTimeout(() => {
        if (typeof playCorrectSound === 'function') playCorrectSound(1.2);
        if (r.total > 0 && wallet) rewardsBurst(stars || gain, wallet, '🪙', Math.min(12, Math.ceil(r.total / 4)));
        animateCountUp(0, r.total, 900, (val) => { if (gain) gain.innerText = '+' + val + ' 🪙'; });
        animateCountUp(r.before, r.balance, 900, (val) => { if (wallet) wallet.querySelector('b').innerText = val; });
        if (r.streak && r.streak.current >= 3 && typeof triggerConfetti === 'function') triggerConfetti(1200);
    }, stars ? 900 : 200);
    setTimeout(reveal, stars ? 2400 : 1500);
}

// Des particules (🪙, ★) qui partent d'un élément et filent vers un autre. `local` : elles restent sur place et s'élèvent.
function rewardsBurst(fromEl, toEl, glyph, count, local) {
    if (!fromEl || rewardsReducedMotion()) return;
    const a = fromEl.getBoundingClientRect();
    const b = (toEl || fromEl).getBoundingClientRect();
    for (let i = 0; i < count; i++) {
        const p = document.createElement('span');
        p.className = 'rewards-particle';
        p.setAttribute('aria-hidden', 'true');
        p.innerText = glyph;
        const x0 = a.left + a.width / 2 + (Math.random() - 0.5) * Math.min(80, a.width);
        const y0 = a.top + a.height / 2;
        p.style.left = x0 + 'px';
        p.style.top = y0 + 'px';
        document.body.appendChild(p);
        const dx = local ? (Math.random() - 0.5) * 60 : b.left + b.width / 2 - x0;
        const dy = local ? -40 - Math.random() * 30 : b.top + b.height / 2 - y0;
        const delay = i * 70;
        setTimeout(() => {
            p.style.transform = `translate(${dx}px, ${dy}px) scale(${local ? 0.8 : 0.6})`;
            p.style.opacity = local ? '0' : '0.9';
        }, 30 + delay);
        setTimeout(() => p.remove(), 1000 + delay);
    }
}

// --- La révélation d'une carte --------------------------------------------------------------------------------

function rewardsCardItem(id) { return rewardsData().items.get(id) || null; }

function rewardsCardName(item) { return item ? galleryNameOf(item.event).name : '?'; }

// Remplit une face de carte (portrait, nom, naissance, rareté) — pour la révélation comme pour l'album.
function rewardsFillCardFace(el, card, item) {
    el.innerHTML = '<div class="card-portrait"></div><div class="card-name"></div><div class="card-date"></div><div class="card-rarity"></div>';
    const img = document.createElement('img');
    img.alt = '';
    img.width = 120; img.height = 150;
    img.decoding = 'async';
    const image = item ? portraitOf(item.event) : null;
    if (image) { img.src = image.src; img.onerror = () => img.classList.add('hidden'); el.querySelector('.card-portrait').appendChild(img); }
    el.querySelector('.card-name').innerText = rewardsCardName(item);
    el.querySelector('.card-date').innerText = item ? formatYear(item.event.date) : '';
    el.querySelector('.card-rarity').innerText = '★'.repeat({ commune: 1, rare: 2, legendaire: 3 }[card.rarity] || 1) + ' ' + t('rewards.rarity.' + card.rarity);
    el.className = el.className.replace(/\brarity-\w+/g, '').trim() + ' rarity-' + card.rarity;
}

function rewardsRevealCards(cards) {
    if (!cards || !cards.length) return;
    rewardsReveal = { cards, index: 0 };
    document.getElementById('modal-card-reveal').classList.remove('hidden');
    rewardsRevealShow();
}

function rewardsRevealShow() {
    const r = rewardsReveal;
    if (!r) return;
    const card = r.cards[r.index];
    const item = rewardsCardItem(card.id);
    const flip = document.getElementById('card-flip');
    flip.classList.remove('is-flipped');
    rewardsFillCardFace(document.getElementById('card-front'), card, item);
    const world = rewardsWorldOfCard(card.id);
    const state = rewardsState();
    const prog = world ? RewardsCore.albumProgress(state, rewardsData().albums[world]) : null;
    document.getElementById('card-reveal-kicker').innerText = card.isNew ? t('rewards.card_new') : t('rewards.card_duplicate', { coins: card.coins });
    document.getElementById('card-reveal-note').innerText = prog ? t('rewards.card_progress', { have: prog.have, total: prog.total, world: pathWorldTitle(PathCore.findWorld(world)) }) : '';
    // La carte qui complète un album : Clio danse.
    const clioBox = document.getElementById('card-reveal-clio');
    clioBox.replaceChildren();
    if (card.isNew && prog && prog.complete) clioBox.appendChild(clioReaction('album', { world: pathWorldTitle(PathCore.findWorld(world)) }, 'clio-album'));
    const last = r.index >= r.cards.length - 1;
    document.getElementById('card-reveal-next').innerText = t(last ? 'rewards.card_done' : 'rewards.card_next');
    // On retourne la carte tout de suite si l'on a demandé moins d'animations, sinon après un battement.
    if (rewardsReducedMotion()) flip.classList.add('is-flipped');
    else setTimeout(() => flip.classList.add('is-flipped'), 350);
    document.getElementById('card-reveal-next').focus();
}

function rewardsWorldOfCard(cardId) {
    const albums = rewardsData().albums;
    return Object.keys(albums).find(id => albums[id].some(c => c.id === cardId)) || null;
}

function rewardsRevealNext() {
    const r = rewardsReveal;
    if (!r) return;
    if (r.index < r.cards.length - 1) { r.index += 1; rewardsRevealShow(); return; }
    rewardsRevealClose();
}

function rewardsRevealClose() {
    rewardsReveal = null;
    document.getElementById('modal-card-reveal').classList.add('hidden');
}

function rewardsRevealToAlbum() {
    rewardsRevealClose();
    openAlbum('screen-path');
}

// --- L'album des personnages -------------------------------------------------------------------------------------

function openAlbum(from) {
    rewardsReturn = from || 'screen-categories';
    showScreen('screen-album', 'forward');
    renderAlbum();
}

// La flèche des écrans de boutique et d'album : retour d'où l'on vient, redessiné (les pièces ont pu changer).
function rewardsBack() {
    showScreen(rewardsReturn, 'back');
    if (rewardsReturn === 'screen-path' && typeof renderPath === 'function') renderPath();
    else if (typeof initCategories === 'function') initCategories();
}

function renderAlbum() {
    const list = document.getElementById('album-list');
    if (!list) return;
    list.innerHTML = '';
    const data = rewardsData();
    const state = rewardsState();
    const totals = rewardsAlbumTotals(state);
    document.getElementById('album-subtitle').innerText = t('rewards.album_subtitle', { have: totals.have, total: totals.total });
    const progress = pathProgress();
    PathCore.mainWorlds().forEach(world => {
        const album = data.albums[world.id];
        if (!album) return;
        const open = PathCore.isWorldUnlocked(world, progress);
        const prog = RewardsCore.albumProgress(state, album);
        const section = document.createElement('section');
        section.className = 'album-world' + (open ? '' : ' is-locked');
        section.dataset.world = world.id;
        const head = document.createElement('h3');
        head.className = 'album-world-head';
        head.innerHTML = '<span class="album-world-icon" aria-hidden="true"></span><span class="album-world-title"></span><span class="album-world-count"></span>';
        head.querySelector('.album-world-icon').innerText = open ? world.icon : '🔒';
        head.querySelector('.album-world-title').innerText = pathWorldTitle(world);
        head.querySelector('.album-world-count').innerText = prog.complete ? '✓ ' + prog.have + '/' + prog.total : prog.have + '/' + prog.total;
        section.appendChild(head);
        if (open) {
            const grid = document.createElement('div');
            grid.className = 'album-grid';
            album.forEach(card => grid.appendChild(rewardsAlbumCard(card, !!state.cards[card.id])));
            section.appendChild(grid);
        }
        list.appendChild(section);
    });
}

function rewardsAlbumCard(card, owned) {
    const item = rewardsCardItem(card.id);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'album-card rarity-' + card.rarity + (owned && item ? ' is-owned' : ' is-missing');
    el.dataset.card = card.id;
    if (owned && item) {
        rewardsFillCardFace(el, card, item);
        el.classList.add('is-owned');
        el.setAttribute('aria-label', rewardsCardName(item) + ', ' + t('rewards.rarity.' + card.rarity));
        el.onclick = () => openModal(item.event, item);
    } else {
        el.innerHTML = '<div class="card-portrait card-unknown" aria-hidden="true">?</div><div class="card-rarity"></div>';
        el.querySelector('.card-rarity').innerText = '★'.repeat({ commune: 1, rare: 2, legendaire: 3 }[card.rarity] || 1);
        el.setAttribute('aria-label', t('rewards.card_missing_aria', { rarity: t('rewards.rarity.' + card.rarity) }));
        el.disabled = true;
    }
    return el;
}

// --- La boutique de Clio ---------------------------------------------------------------------------------------------

function openShop(from) {
    rewardsReturn = from || 'screen-categories';
    showScreen('screen-shop', 'forward');
    renderShop();
}

function rewardsCostumeName(item) { return t('rewards.costumes.' + item.world); }

// `tryOn` : un costume vient d'être acheté ou enfilé, Clio fait une pirouette pour l'essayer.
function renderShop(tryOn) {
    const state = rewardsState();
    document.getElementById('shop-coins').innerText = state.coins;
    // Clio en grand, avec le costume du moment (js/app/clio.js).
    const worn = state.equipped.costume ? RewardsCore.findItem(state.equipped.costume) : null;
    document.getElementById('shop-clio-avatar').replaceChildren(clioAvatar(tryOn && worn ? 'essaie' : (worn ? 'content' : 'repos'), 'large'));
    document.getElementById('shop-clio-caption').innerText = worn
        ? t('rewards.clio_wears', { name: rewardsCostumeName(worn) })
        : t('rewards.clio_bare');
    const list = document.getElementById('shop-list');
    list.innerHTML = '';
    RewardsCore.costumes().forEach(item => {
        const owned = state.owned.indexOf(item.id) !== -1;
        const worldOpen = rewardsWorldReached(item.world);
        const li = document.createElement('li');
        li.className = 'shop-item' + (owned ? ' is-owned' : '') + (!worldOpen && !owned ? ' is-locked' : '');
        li.dataset.item = item.id;
        li.innerHTML = '<button type="button" class="shop-item-emoji shop-item-view"></button><span class="shop-item-text"><strong></strong><small></small></span><button type="button" class="btn shop-item-btn"></button>';
        // Le costume dessiné, habillé sur Clio ; touché, il s'agrandit. Grisé tant que le monde n'est pas atteint.
        const icon = li.querySelector('.shop-item-emoji');
        const name = rewardsCostumeName(item);
        icon.setAttribute('aria-label', t('rewards.shop_zoom', { name: name }));
        if (ClioArt.hasCostume(item.world)) { icon.classList.add('is-drawn'); icon.innerHTML = ClioArt.front('repos', { costume: item.world }); }
        else icon.innerText = item.emoji;
        icon.onclick = () => shopZoomCostume(item.id);
        li.querySelector('strong').innerText = name;
        const world = PathCore.findWorld(item.world);
        li.querySelector('small').innerText = worldOpen || owned ? pathWorldTitle(world) : t('rewards.shop_locked', { world: pathWorldTitle(world) });
        const btn = li.querySelector('.shop-item-btn');
        if (owned) {
            const wearing = state.equipped.costume === item.id;
            btn.innerText = t(wearing ? 'rewards.shop_worn' : 'rewards.shop_wear');
            btn.disabled = wearing;
            btn.onclick = () => shopEquip(item.id);
        } else {
            btn.innerText = '🪙 ' + item.price;
            btn.disabled = !worldOpen || state.coins < item.price;
            btn.classList.toggle('is-short', worldOpen && state.coins < item.price);
            btn.onclick = () => shopBuy(item.id);
        }
        list.appendChild(li);
    });
    renderShopSpecials(list, state);
}

// Les costumes de fête : offerts par le calendrier de l'Avent historique, jamais en vente.
function renderShopSpecials(list, state) {
    const head = document.createElement('li');
    head.className = 'shop-section';
    head.textContent = t('rewards.shop_special');
    list.appendChild(head);
    RewardsCore.specialCostumes().forEach(item => {
        const owned = state.owned.indexOf(item.id) !== -1;
        const gift = MiniGamesCore.ADVENT_GIFTS.find(g => g.costume === item.id);
        const li = document.createElement('li');
        li.className = 'shop-item' + (owned ? ' is-owned' : ' is-locked');
        li.dataset.item = item.id;
        li.innerHTML = '<button type="button" class="shop-item-emoji shop-item-view is-drawn"></button><span class="shop-item-text"><strong></strong><small></small></span><button type="button" class="btn shop-item-btn"></button>';
        const name = rewardsCostumeName(item);
        const icon = li.querySelector('.shop-item-emoji');
        icon.setAttribute('aria-label', t('rewards.shop_zoom', { name: name }));
        icon.innerHTML = ClioArt.front('repos', { costume: item.world });
        icon.onclick = () => shopZoomCostume(item.id);
        li.querySelector('strong').innerText = name;
        // Comment le gagner : les costumes de l'Avent disent la dernière case à ouvrir ; la sorcière et le bouffon, le jeu de leur fête.
        const hints = { 'costume-sorciere': ['shop_special_locked_halloween', 'shop_special_owned_halloween'], 'costume-bouffon': ['shop_special_locked_aprilfool', 'shop_special_owned_aprilfool'],
            'costume-chinois': ['shop_special_locked_chinesenewyear', 'shop_special_owned_chinesenewyear'] };
        const hint = hints[item.id];
        li.querySelector('small').innerText = hint ? t('rewards.' + hint[owned ? 1 : 0])
            : owned ? t('rewards.shop_special_owned') : t('rewards.shop_special_locked', { day: gift ? gift.through : 25 });
        const btn = li.querySelector('.shop-item-btn');
        if (owned) {
            const wearing = state.equipped.costume === item.id;
            btn.innerText = t(wearing ? 'rewards.shop_worn' : 'rewards.shop_wear');
            btn.disabled = wearing;
            btn.onclick = () => shopEquip(item.id);
        } else {
            btn.innerText = '🔒';
            btn.disabled = true;
        }
        list.appendChild(li);
    });
}

// L'agrandissement d'un costume : Clio habillée, en grand. Fermé par le bouton, un appui à côté ou la touche Échap.
function shopZoomCostume(id) {
    const item = RewardsCore.findItem(id);
    if (!item || !ClioArt.hasCostume(item.world)) return;
    const old = document.getElementById('shop-zoom');
    if (old) old.remove();
    const state = rewardsState();
    const owned = state.owned.indexOf(item.id) !== -1;
    const worldOpen = rewardsWorldReached(item.world);
    const box = document.createElement('div');
    box.id = 'shop-zoom';
    box.className = 'shop-zoom';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', rewardsCostumeName(item));
    const card = document.createElement('div');
    card.className = 'shop-zoom-card' + (!worldOpen && !owned ? ' is-locked' : '');
    const art = document.createElement('div');
    art.className = 'shop-zoom-art';
    art.innerHTML = ClioArt.front('content', { costume: item.world, label: rewardsCostumeName(item) });
    const caption = document.createElement('p');
    caption.className = 'shop-zoom-name';
    caption.innerText = rewardsCostumeName(item);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn shop-zoom-close';
    close.innerText = t('clio.dismiss');
    const closeIt = () => { box.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') closeIt(); };
    close.onclick = closeIt;
    box.onclick = e => { if (e.target === box) closeIt(); };
    document.addEventListener('keydown', onKey);
    card.append(art, caption, close);
    box.appendChild(card);
    document.body.appendChild(box);
    close.focus();
}

function shopBuy(id) {
    const res = RewardsCore.buy(rewardsState(), id, rewardsWorldReached(RewardsCore.findItem(id).world));
    if (!res.ok) {
        showToast(t(res.reason === 'coins' ? 'rewards.shop_short' : 'rewards.shop_cannot'), 2200);
        return;
    }
    rewardsCommit(res.state);
    if (typeof playVictorySound === 'function') playVictorySound();
    if (typeof triggerConfetti === 'function') triggerConfetti(1500);
    showToast(t('rewards.shop_bought', { name: rewardsCostumeName(RewardsCore.findItem(id)) }), 2600);
    renderShop(true);
}

function shopEquip(id) {
    const item = RewardsCore.findItem(id);
    if (!item) return;
    rewardsCommit(RewardsCore.equip(rewardsState(), item.slot, id));
    renderShop(true);
}
