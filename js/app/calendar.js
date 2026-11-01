// =========================================================================
// === LE CALENDRIER ANNUEL (écran de la boîte à outils) ===
// =========================================================================
// Une longue liste qui commence au 1er janvier et finit au 31 décembre : à gauche la date, à droite les fêtes du jour (le nom des pays
// qui fêtent leur fête nationale, avec leur drapeau émoji, et les fêtes chrétiennes à date fixe). Une barre de mois permet d'aller
// directement à un mois. Sur grand écran, les mois se rangent en colonnes. Les règles sont dans js/calendarYearCore.js (testé).

let calendarBuilt = false;
const CALENDAR_YEAR_MIN = 1583;   // début du calendrier grégorien
const CALENDAR_YEAR_MAX = 2400;
let calendarYear = new Date().getFullYear();

function toolCalendarInit() {
    const status = document.getElementById('cal-status');
    status.textContent = t('tools.countries_loading');
    document.getElementById('cal-year-input').value = String(calendarYear);
    if (!calendarBuilt) buildCalendarMonthBar();
    countriesLoad().then(ok => {
        if (!ok) { status.textContent = t('tools.countries_error'); return; }
        status.textContent = '';
        renderCalendarYear();
    });
}

// La barre des mois : douze boutons, qui font défiler la page jusqu'au titre du mois.
function buildCalendarMonthBar() {
    const bar = document.getElementById('cal-months');
    CalendarYearCore.MONTHS.forEach((name, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-month-btn';
        btn.textContent = name.charAt(0).toUpperCase() + name.slice(1);
        btn.onclick = () => {
            const title = document.getElementById('cal-month-' + (i + 1));
            const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            title.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        };
        bar.appendChild(btn);
    });
    calendarBuilt = true;
}

// Le choix d'année : une année entière, dans les bornes du calendrier grégorien. Une saisie incomplète ou hors bornes ne change rien.
function calendarSetYear(value) {
    const y = Number(value);
    if (!Number.isInteger(y) || y < CALENDAR_YEAR_MIN || y > CALENDAR_YEAR_MAX) return;
    if (y === calendarYear && document.querySelector('#cal-year .cal-row')) return;
    calendarYear = y;
    if (countriesData) renderCalendarYear();
}

// « Aujourd'hui » : revient à l'année en cours si besoin, puis fait descendre la liste jusqu'à la ligne du jour.
// La descente est animée à la main (environ 0,7 s, ralentissement en fin de course) ; elle est instantanée si le système
// demande moins de mouvement. Le défilement se fait sur l'écran lui-même (c'est lui qui a la barre de défilement).
const CALENDAR_TODAY_SCROLL_MS = 700;

function calendarGoToToday() {
    const y = new Date().getFullYear();
    if (y !== calendarYear) {
        calendarYear = y;
        document.getElementById('cal-year-input').value = String(y);
        if (countriesData) renderCalendarYear();
    }
    const row = document.querySelector('#cal-year .cal-row.is-today');
    if (!row) return;
    const screen = document.getElementById('screen-tool-calendar');
    // La ligne du jour se place au tiers haut de l'écran, pour voir aussi les jours qui précèdent.
    const screenRect = screen.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const target = Math.max(0, screen.scrollTop + (rowRect.top - screenRect.top) - screen.clientHeight / 3);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { screen.scrollTop = target; return; }
    const start = screen.scrollTop;
    const delta = target - start;
    const t0 = performance.now();
    const step = now => {
        const p = Math.min(1, (now - t0) / CALENDAR_TODAY_SCROLL_MS);
        const eased = 1 - Math.pow(1 - p, 3);   // départ franc, arrivée douce
        screen.scrollTop = start + delta * eased;
        if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

function renderCalendarYear() {
    const year = document.getElementById('cal-year');
    while (year.firstChild) year.removeChild(year.firstChild);
    const now = new Date();
    const todayM = now.getMonth() + 1, todayD = now.getDate();
    const days = CalendarYearCore.yearDays(countriesData.facts, calendarYear);
    let section = null;
    days.forEach(d => {
        if (d.day === 1) {
            section = document.createElement('section');
            section.className = 'cal-month';
            const h = document.createElement('h3');
            h.className = 'cal-month-title';
            h.id = 'cal-month-' + d.month;
            h.textContent = CalendarYearCore.monthName(d.month).replace(/^./, c => c.toUpperCase());
            section.appendChild(h);
            year.appendChild(section);
        }
        const row = document.createElement('div');
        const feasts = d.religious.length + d.countries.length;
        row.className = 'cal-row' + (feasts ? '' : ' is-empty') + (d.month === todayM && d.day === todayD ? ' is-today' : '');
        const date = document.createElement('span');
        date.className = 'cal-date';
        date.textContent = CalendarYearCore.dateLabel(d.month, d.day);
        const list = document.createElement('span');
        list.className = 'cal-feasts';
        d.countries.forEach(c => {
            const line = document.createElement('span');
            line.className = 'cal-country';
            line.textContent = (c.flag !== undefined ? c.flag : CountriesCore.flagEmoji(c.iso2)) + (c.flag || c.iso2 ? ' ' : '') + c.n + (c.year ? ' (' + c.year + ')' : '');
            list.appendChild(line);
        });
        d.religious.forEach(label => {
            const line = document.createElement('span');
            line.className = 'cal-religious';
            line.textContent = label;
            list.appendChild(line);
        });
        row.appendChild(date);
        row.appendChild(list);
        section.appendChild(row);
    });
}
