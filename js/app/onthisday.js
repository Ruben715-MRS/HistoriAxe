// =========================================================================
// === CE JOUR-LÀ DANS L'HISTOIRE (écran de la boîte à outils) ===
// =========================================================================
// Un mois et un jour se choisissent dans deux listes ; la journée s'affiche avec son fait phare en tête, puis les autres faits du
// plus ancien au plus récent. Les règles sont dans js/onThisDayCore.js (testé) ; les données dans assets/onthisday/fr.json (chargées une
// seule fois). Tout ce qui vient des données passe par textContent, jamais par du HTML.

let onThisDayData = null;      // le contenu de assets/onthisday/fr.json, une fois chargé
let onThisDayLoading = null;   // la promesse du chargement, pour ne pas le lancer deux fois
let onThisDayBuilt = false;

function toolOnThisDayInit() {
    if (!onThisDayBuilt) buildOnThisDayPickers();
    const now = new Date();
    document.getElementById('otd-month').value = String(now.getMonth() + 1);
    onThisDayFillDays(now.getDate());
    onThisDayLoad().then(ok => {
        if (!ok) { setOnThisDayStatus(t('tools.onthisday_error')); return; }
        onThisDayRender();
    });
    onThisDayMaybeAsk();
}

// Première visite de l'écran : invite à recevoir « Ce jour-là » chaque jour par notification. Seulement dans l'app native (c'est
// là que les rappels existent), et une seule fois : oui ou non, la réponse est définitive jusqu'aux Réglages.
function onThisDayMaybeAsk() {
    if (typeof HistoriAxeNotifications === 'undefined' || !HistoriAxeNotifications.shouldAskOnThisDay()) return;
    document.getElementById('modal-otd-notif').classList.remove('hidden');
}

function onThisDayAnswer(accepted) {
    document.getElementById('modal-otd-notif').classList.add('hidden');
    if (typeof HistoriAxeNotifications !== 'undefined') HistoriAxeNotifications.answerOnThisDay(accepted);
}

// Les deux listes déroulantes : les mois, puis les jours (le nombre de jours dépend du mois).
function buildOnThisDayPickers() {
    const monthSel = document.getElementById('otd-month');
    OnThisDayCore.MONTHS.forEach((name, i) => {
        const opt = document.createElement('option');
        opt.value = String(i + 1);
        opt.textContent = name.charAt(0).toUpperCase() + name.slice(1);
        monthSel.appendChild(opt);
    });
    onThisDayBuilt = true;
}

// Remplit la liste des jours du mois choisi. `wanted` : le jour à garder s'il existe dans ce mois.
function onThisDayFillDays(wanted) {
    const month = Number(document.getElementById('otd-month').value);
    const daySel = document.getElementById('otd-day');
    const keep = wanted !== undefined ? wanted : Number(daySel.value) || 1;
    while (daySel.firstChild) daySel.removeChild(daySel.firstChild);
    const count = OnThisDayCore.daysInMonth(month);
    for (let d = 1; d <= count; d++) {
        const opt = document.createElement('option');
        opt.value = String(d);
        opt.textContent = String(d);
        daySel.appendChild(opt);
    }
    daySel.value = String(Math.min(keep, count));
}

// Changer de mois recale la liste des jours, puis réaffiche la journée.
function onThisDayMonthChanged() {
    onThisDayFillDays();
    onThisDayRender();
}

// Charge assets/onthisday/fr.json une seule fois. Renvoie true si les données sont disponibles.
function onThisDayLoad() {
    if (onThisDayData) return Promise.resolve(true);
    if (!onThisDayLoading) {
        onThisDayLoading = fetch('assets/onthisday/fr.json')
            .then(res => { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
            .then(json => { onThisDayData = json; return true; })
            .catch(() => { onThisDayLoading = null; return false; });
    }
    setOnThisDayStatus(t('tools.onthisday_loading'));
    return onThisDayLoading;
}

function setOnThisDayStatus(text) {
    document.getElementById('otd-status').textContent = text;
}

// Affiche la journée choisie. Un jour sans contenu le dit franchement plutôt que de paraître vide par erreur.
function onThisDayRender() {
    if (!onThisDayData) return;
    const month = Number(document.getElementById('otd-month').value);
    const day = Number(document.getElementById('otd-day').value);
    const key = OnThisDayCore.dayKey(month, day);
    const title = document.getElementById('otd-title');
    const list = document.getElementById('otd-list');
    while (list.firstChild) list.removeChild(list.firstChild);

    title.textContent = OnThisDayCore.dayLabel(month, day);
    const entries = (onThisDayData.days && onThisDayData.days[key]) || [];
    if (!entries.length) {
        setOnThisDayStatus(t('tools.onthisday_empty'));
        return;
    }
    setOnThisDayStatus('');
    OnThisDayCore.sortEntries(entries).forEach(entry => list.appendChild(onThisDayEntryNode(entry)));
}

// Une entrée : l'année (avec le décompte depuis l'événement quand il a un sens), le titre, l'explication, et le lien Wikipédia.
function onThisDayEntryNode(entry) {
    const li = document.createElement('li');
    li.className = 'onthisday-entry' + (entry.phare ? ' is-phare' : '');

    if (entry.phare) {
        const badge = document.createElement('span');
        badge.className = 'onthisday-badge';
        badge.textContent = t('tools.onthisday_phare');
        li.appendChild(badge);
    }

    const year = document.createElement('p');
    year.className = 'onthisday-year';
    const ago = OnThisDayCore.yearsAgo(entry.annee);
    year.textContent = OnThisDayCore.yearLabel(entry.annee) + (ago !== null ? ' · ' + t('tools.onthisday_years_ago', { n: ago }) : '');
    li.appendChild(year);

    const title = document.createElement('h3');
    title.className = 'onthisday-entry-title';
    title.textContent = entry.titre;
    li.appendChild(title);

    const text = document.createElement('p');
    text.className = 'onthisday-text';
    text.textContent = entry.explication;
    li.appendChild(text);

    if (OnThisDayCore.isJulianStyle(entry)) {
        const note = document.createElement('p');
        note.className = 'tool-small onthisday-julian';
        note.textContent = t('tools.onthisday_julian');
        li.appendChild(note);
    }

    if (typeof entry.wikipedia === 'string' && entry.wikipedia.startsWith('https://')) {
        const link = document.createElement('a');
        link.className = 'onthisday-link';
        link.href = entry.wikipedia;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = t('tools.onthisday_wikipedia');
        li.appendChild(link);
    }
    return li;
}
