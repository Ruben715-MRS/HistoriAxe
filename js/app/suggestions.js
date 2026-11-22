// =========================================================================
// === HISTORIAXE — PROPOSITIONS DE LA COMMUNAUTÉ (écran) ===
// =========================================================================
// Les joueurs connectés proposent le nom d'un récit qu'ils aimeraient voir paraître (deux au plus, 35 caractères) et votent
// pour ceux des autres. Trois onglets : les plus demandés, les plus récents, mes propositions (où l'on peut supprimer la
// sienne pour retrouver sa place). Les règles de nom sont dans js/suggestionsCore.js (partagé avec le serveur) ; les données
// et les règles de vote dans api/_lib/suggestions.js. Lire est ouvert à tous ; proposer, voter et signaler demandent un compte.
// Le même écran sert deux « sortes » (kind) : 'recit' (depuis la liste des récits) et 'theme' (depuis « Mes thèmes
// personnalisés » : on propose seulement le nom d'un thème, pas son contenu).
// Tout le texte d'une proposition passe par textContent.

let suggestionsKind = 'recit';
let suggestionsTab = 'top';
let suggestionsReturn = 'screen-recits';
let suggestionsData = { items: [], used: 0, max: SuggestionsCore.MAX_PER_PLAYER };
let suggestionsLoaded = false;
let suggestionsBusy = false;
let suggestionsConfirmId = null;   // la proposition dont la suppression attend sa confirmation
let suggestionsRequestSeq = 0;     // pour ignorer la réponse d'un onglet quitté entre-temps

function suggestionsApiReady() {
    return typeof HistoriAxeAPI !== 'undefined' && HistoriAxeAPI.isConfigured();
}

function suggestionsSignedIn() {
    return typeof Auth !== 'undefined' && Auth.isSignedIn();
}

function suggestionsMessage(text, isError) {
    const el = document.getElementById('suggestions-msg');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'friends-msg' + (text ? (isError ? ' is-error' : ' is-ok') : ' hidden');
}

// Le texte d'une erreur de l'API, traduit d'après son état (les messages du serveur sont en français seulement).
function suggestionsErrorText(res) {
    if (res.offline) return t('suggestions.offline');
    if (res.status === 403) return t('suggestions.need_account');
    if (res.status === 409) return t('suggestions.err_conflict');
    return t('suggestions.err_generic');
}

function openSuggestions(kind, from) {
    suggestionsKind = kind || 'recit';
    suggestionsReturn = from || 'screen-recits';
    suggestionsTab = 'top';
    suggestionsLoaded = false;
    suggestionsConfirmId = null;
    suggestionsData = { items: [], used: 0, max: SuggestionsCore.MAX_PER_PLAYER };
    showScreen('screen-suggestions', 'forward');
    suggestionsMessage('');
    // Titre, sous-titre et champ selon la sorte (récit ou thème).
    document.getElementById('suggestions-title').textContent = t('suggestions.title_' + suggestionsKind);
    document.getElementById('suggestions-subtitle').textContent = t('suggestions.subtitle_' + suggestionsKind);
    const input = document.getElementById('suggestions-input');
    if (input) {
        input.value = '';
        input.maxLength = SuggestionsCore.MAX_LENGTH;
        input.placeholder = t('suggestions.placeholder_' + suggestionsKind);
        input.setAttribute('aria-label', t('suggestions.placeholder_' + suggestionsKind));
    }
    suggestionsRender();
    suggestionsRefresh();
}

function suggestionsBack() {
    showScreen(suggestionsReturn, 'back');
}

function suggestionsSetTab(tab) {
    if (!SuggestionsCore.TABS.includes(tab) || tab === suggestionsTab) return;
    suggestionsTab = tab;
    suggestionsConfirmId = null;
    suggestionsLoaded = false;
    suggestionsMessage('');
    suggestionsRender();
    suggestionsRefresh();
}

function suggestionsRefresh() {
    if (!suggestionsApiReady()) { suggestionsLoaded = true; suggestionsRender(); return Promise.resolve(false); }
    const seq = ++suggestionsRequestSeq;
    return HistoriAxeAPI.suggestions('list', { deviceId: getOrCreateDeviceId(), kind: suggestionsKind, tab: suggestionsTab }).then(res => {
        if (seq !== suggestionsRequestSeq) return false;
        suggestionsLoaded = true;
        if (res.ok) {
            suggestionsData = { items: res.data.items || [], used: res.data.used || 0, max: res.data.max || SuggestionsCore.MAX_PER_PLAYER };
        } else {
            suggestionsData = { items: [], used: 0, max: SuggestionsCore.MAX_PER_PLAYER };
            suggestionsMessage(suggestionsErrorText(res), true);
        }
        suggestionsRender();
        return res.ok;
    });
}

// --- Affichage ----------------------------------------------------------------------------------------------

function suggestionsRender() {
    document.querySelectorAll('#suggestions-tabs button').forEach(b => {
        const on = b.dataset.value === suggestionsTab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const signedIn = suggestionsSignedIn();
    const left = Math.max(0, suggestionsData.max - suggestionsData.used);
    const account = document.getElementById('suggestions-account');
    const form = document.getElementById('suggestions-add');
    const quota = document.getElementById('suggestions-quota');
    if (account) account.classList.toggle('hidden', signedIn);
    if (form) form.classList.toggle('hidden', !signedIn);
    if (quota) {
        quota.classList.toggle('hidden', !signedIn);
        quota.textContent = left > 0 ? t('suggestions.quota_left', { left: left, max: suggestionsData.max }) : t('suggestions.quota_full', { max: suggestionsData.max });
    }
    const input = document.getElementById('suggestions-input');
    const submit = document.getElementById('suggestions-submit');
    if (input) input.disabled = left <= 0 && signedIn;
    if (submit) submit.disabled = suggestionsBusy || (left <= 0 && signedIn);
    suggestionsUpdateCount();

    const box = document.getElementById('suggestions-list');
    if (!box) return;
    box.replaceChildren();
    if (!suggestionsLoaded) { box.appendChild(recitEl('p', 'tool-small', t('suggestions.loading'))); return; }
    if (!suggestionsApiReady()) { box.appendChild(recitEl('p', 'tool-small', t('suggestions.offline'))); return; }
    if (suggestionsTab === 'mine' && !signedIn) { box.appendChild(recitEl('p', 'tool-small', t('suggestions.mine_signin'))); return; }
    if (!suggestionsData.items.length) { box.appendChild(recitEl('p', 'tool-small', t('suggestions.empty_' + suggestionsTab))); return; }
    suggestionsData.items.forEach(item => box.appendChild(suggestionRow(item)));
}

function suggestionsUpdateCount() {
    const input = document.getElementById('suggestions-input');
    const count = document.getElementById('suggestions-count');
    if (count && input) count.textContent = input.value.length + '/' + SuggestionsCore.MAX_LENGTH;
}

function suggestionRow(item) {
    const row = recitEl('div', 'suggestion-row' + (item.status && item.status !== 'open' ? ' is-' + item.status : ''));
    const main = recitEl('div', 'suggestion-main');
    main.appendChild(recitEl('span', 'suggestion-title', item.title));
    if (suggestionsTab === 'mine') {
        main.appendChild(recitEl('span', 'suggestion-status', t('suggestions.status_' + (item.status || 'open'))));
    }
    row.appendChild(main);

    const side = recitEl('div', 'suggestion-side');
    if (item.mine) {
        side.appendChild(recitEl('span', 'suggestion-votes', t('suggestions.votes', { count: item.votes })));
        if (suggestionsTab === 'mine') side.appendChild(suggestionDeleteButton(item));
    } else {
        const vote = recitEl('button', 'suggestion-vote' + (item.voted ? ' is-voted' : ''));
        vote.type = 'button';
        vote.setAttribute('aria-pressed', item.voted ? 'true' : 'false');
        vote.setAttribute('aria-label', t(item.voted ? 'suggestions.unvote_aria' : 'suggestions.vote_aria', { title: item.title }));
        vote.appendChild(recitEl('span', 'suggestion-vote-icon', '▲'));
        vote.appendChild(recitEl('span', 'suggestion-vote-count', String(item.votes)));
        vote.onclick = () => suggestionToggleVote(item);
        side.appendChild(vote);
        const flag = recitEl('button', 'suggestion-report', '⚑');
        flag.type = 'button';
        flag.setAttribute('aria-label', t('suggestions.report_aria', { title: item.title }));
        flag.title = t('suggestions.report');
        flag.onclick = () => suggestionReport(item);
        side.appendChild(flag);
    }
    row.appendChild(side);
    return row;
}

function suggestionDeleteButton(item) {
    const confirming = suggestionsConfirmId === item.id;
    const btn = recitEl('button', 'suggestion-delete' + (confirming ? ' is-confirm' : ''), t(confirming ? 'suggestions.delete_confirm' : 'suggestions.delete'));
    btn.type = 'button';
    btn.onclick = () => {
        if (!confirming) { suggestionsConfirmId = item.id; suggestionsRender(); return; }
        suggestionsConfirmId = null;
        HistoriAxeAPI.suggestions('delete', { deviceId: getOrCreateDeviceId(), kind: suggestionsKind, id: item.id }).then(res => {
            suggestionsMessage(res.ok ? t('suggestions.msg_deleted') : suggestionsErrorText(res), !res.ok);
            suggestionsRefresh();
        });
    };
    return btn;
}

// --- Actions ------------------------------------------------------------------------------------------------

function suggestionsOpenSettings() {
    if (typeof openSettings === 'function') openSettings();
}

function suggestionsSubmit(event) {
    if (event) event.preventDefault();
    if (suggestionsBusy) return;
    if (!suggestionsSignedIn()) { suggestionsMessage(t('suggestions.need_account'), true); return; }
    const input = document.getElementById('suggestions-input');
    const title = SuggestionsCore.clean(input.value);
    const why = SuggestionsCore.problem(title);
    if (why) { suggestionsMessage(t('suggestions.problem_' + why, { min: SuggestionsCore.MIN_LENGTH, max: SuggestionsCore.MAX_LENGTH }), true); return; }
    suggestionsBusy = true;
    suggestionsRender();
    HistoriAxeAPI.suggestions('propose', { deviceId: getOrCreateDeviceId(), kind: suggestionsKind, title: title }).then(res => {
        suggestionsBusy = false;
        if (res.ok) {
            input.value = '';
            suggestionsMessage(t(res.data.status === 'voted' ? 'suggestions.msg_voted' : 'suggestions.msg_created'), false);
        } else {
            suggestionsMessage(suggestionsErrorText(res), true);
        }
        return suggestionsRefresh();
    });
}

function suggestionToggleVote(item) {
    if (!suggestionsSignedIn()) { suggestionsMessage(t('suggestions.need_account'), true); return; }
    const wasVoted = item.voted;
    item.voted = !wasVoted;
    item.votes += wasVoted ? -1 : 1;
    suggestionsRender();
    HistoriAxeAPI.suggestions(wasVoted ? 'unvote' : 'vote', { deviceId: getOrCreateDeviceId(), kind: suggestionsKind, id: item.id }).then(res => {
        if (res.ok) return;
        suggestionsMessage(suggestionsErrorText(res), true);
        suggestionsRefresh();
    });
}

function suggestionReport(item) {
    if (!suggestionsSignedIn()) { suggestionsMessage(t('suggestions.need_account'), true); return; }
    HistoriAxeAPI.suggestions('report', { deviceId: getOrCreateDeviceId(), kind: suggestionsKind, id: item.id }).then(res => {
        suggestionsMessage(res.ok ? t('suggestions.msg_reported') : suggestionsErrorText(res), !res.ok);
    });
}

// --- Avis de parution -----------------------------------------------------------------------------------------
// Pas de serveur de notifications : à l'ouverture de l'accueil (au plus toutes les 30 minutes), on demande au serveur si une
// proposition que le joueur a faite ou soutenue vient d'être publiée (api/_lib/suggestions.js, action news). Une fenêtre l'annonce, avec
// un lien vers le récit s'il est dans le catalogue ; la fermer acquitte les avis affichés (ils ne reviennent pas).
const SUGGESTIONS_NEWS_EVERY_MS = 30 * 60 * 1000;
let suggestionsNewsAt = 0;
let suggestionsNewsIds = [];

function suggestionsNewsCheck() {
    if (!suggestionsApiReady() || !suggestionsSignedIn()) return;
    if (Date.now() - suggestionsNewsAt < SUGGESTIONS_NEWS_EVERY_MS) return;
    // Pas d'interruption au milieu d'une fenêtre déjà ouverte : on réessaiera à la prochaine ouverture de l'accueil.
    if (document.querySelector('.modal-overlay:not(.hidden)')) return;
    suggestionsNewsAt = Date.now();
    HistoriAxeAPI.suggestions('news', { deviceId: getOrCreateDeviceId() }).then(res => {
        if (!res.ok || !res.data || !res.data.items || !res.data.items.length) return;
        recitsLoadCatalog().then(catalog => suggestionsNewsShow(res.data.items, catalog));
    });
}

function suggestionsNewsShow(items, catalog) {
    const modal = document.getElementById('modal-suggestion-news');
    const box = document.getElementById('suggestion-news-list');
    if (!modal || !box) return;
    suggestionsNewsIds = items.map(i => i.id);
    box.replaceChildren();
    items.forEach(item => {
        const row = recitEl('div', 'suggestion-news-item');
        row.appendChild(recitEl('p', 'suggestion-news-text', t('suggestions.news_' + item.kind + '_' + (item.mine ? 'mine' : 'voted'), { title: item.title })));
        if (item.kind === 'recit' && item.ref && (catalog || []).some(r => r.id === item.ref)) {
            const read = recitEl('button', 'btn btn-secondary', t('suggestions.news_read'));
            read.type = 'button';
            read.onclick = () => { suggestionsNewsClose(); openRecit(item.ref, 'screen-categories'); };
            row.appendChild(read);
        }
        box.appendChild(row);
    });
    modal.classList.remove('hidden');
}

function suggestionsNewsClose() {
    const modal = document.getElementById('modal-suggestion-news');
    if (modal) modal.classList.add('hidden');
    const ids = suggestionsNewsIds;
    suggestionsNewsIds = [];
    // Acquittement : si le réseau lâche, l'avis reviendra à la prochaine ouverture plutôt que de se perdre.
    if (ids.length && suggestionsApiReady() && suggestionsSignedIn()) HistoriAxeAPI.suggestions('ack', { deviceId: getOrCreateDeviceId(), ids: ids });
}
