// Atelier d'un thème personnalisé : une page dédiée, avant le choix des modes, pour construire le thème
// (événements : ajout, modification, suppression, description ; axes : création, renommage, suppression).
// Les données et l'éditeur d'événement vivent dans js/app/custom-content.js ; ici, seulement l'écran.
let workshopTab = 'events';

function customCount(key, count) {
    return t(count === 1 ? `custom.${key}_one` : `custom.${key}_other`, { count });
}

// « 5 événements · 3 axes » (ou « Vide · à construire »).
function customThemeSummary(theme) {
    const events = (theme.events || []).length;
    if (events === 0 && customThemeAxes(theme).length === 0) return t('custom.empty_theme');
    return t('custom.summary', { events: customCount('count_events', events), axes: customCount('count_axes', customThemeAxes(theme).length) });
}

function openCustomWorkshopAt(index) {
    selectedThemeIndex = index;
    selectedYearTheme = null;
    workshopTab = 'events';
    showScreen('screen-custom-theme', 'forward');
}

// Depuis l'écran des modes (tuile « Modifier ce thème »).
function openCustomWorkshop() {
    workshopTab = 'events';
    showScreen('screen-custom-theme', 'forward');
}

function setWorkshopTab(tab) {
    workshopTab = tab;
    A11y.keepFocus(document.getElementById('screen-custom-theme'), renderCustomWorkshop);
}

function renameWorkshopTheme() {
    const theme = getCurrentTheme();
    if (theme && theme.isCustom) openRenameThemeModal(theme.id);
}

function playWorkshopTheme() {
    const theme = getCurrentTheme();
    if (!theme || (theme.events || []).length < 2) return;
    startTheme(theme);
}

function addWorkshopAxis(ev) {
    ev.preventDefault();
    const theme = getCurrentTheme();
    const input = document.getElementById('workshop-axis-input');
    const before = customThemeAxes(theme).length;
    const name = customAxisAdd(theme, input.value);
    if (!name) return;
    if (customThemeAxes(theme).length === before) { alert(t('custom.axis_exists')); return; }
    saveCustomThemesToStorage();
    input.value = '';
    renderCustomWorkshop();
    input.focus();
}

function renameWorkshopAxis(axe) {
    const theme = getCurrentTheme();
    const answer = window.prompt(t('custom.axis_rename_prompt'), axe);
    if (answer == null) return;
    if (!customAxisRename(theme, axe, answer)) return;
    saveCustomThemesToStorage();
    renderCustomWorkshop();
}

function deleteWorkshopAxis(axe) {
    const theme = getCurrentTheme();
    const count = customEventsOfAxis(theme, axe).length;
    showConfirm(t('custom.confirm_delete_axis', { name: axe, count }), () => {
        customAxisDelete(theme, axe);
        saveCustomThemesToStorage();
        renderCustomWorkshop();
    }, { okLabel: t('nav.delete') });
}

function deleteWorkshopTheme() {
    const theme = getCurrentTheme();
    if (!theme) return;
    deleteCustomTheme(theme.id, () => showScreen('screen-themes', 'back'));
}

function renderCustomWorkshop() {
    const theme = getCurrentTheme();
    if (!theme || !theme.isCustom) return;
    const events = theme.events || [];
    const axes = customThemeAxes(theme);

    document.getElementById('workshop-title').textContent = theme.nom;
    document.getElementById('workshop-subtitle').textContent = customThemeSummary(theme);

    [['events', t('custom.tab_events'), events.length], ['axes', t('custom.tab_axes'), axes.length]].forEach(([id, label, n]) => {
        const tab = document.getElementById(`workshop-tab-${id}`);
        tab.textContent = `${label} · ${n}`;
        const active = workshopTab === id;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.getElementById('workshop-panel-events').classList.toggle('hidden', workshopTab !== 'events');
    document.getElementById('workshop-panel-axes').classList.toggle('hidden', workshopTab !== 'axes');

    renderWorkshopEvents(theme, events);
    renderWorkshopAxes(theme, axes);
    document.getElementById('workshop-delete-theme').textContent = '🗑️ ' + t('custom.delete_theme_btn');

    // Il faut au moins 2 événements pour qu'une partie ait un sens (comparer, situer dans le temps...).
    const playBtn = document.getElementById('workshop-play-btn');
    playBtn.disabled = events.length < 2;
    playBtn.textContent = events.length === 0 ? t('custom.play_empty')
        : events.length === 1 ? t('custom.play_need_more')
        : t('custom.play_with', { count: events.length });
}

function renderWorkshopEvents(theme, events) {
    const list = document.getElementById('workshop-events-list');
    list.innerHTML = '';
    if (!events.length) {
        const empty = document.createElement('p');
        empty.className = 'workshop-empty';
        empty.textContent = t('custom.empty_events');
        list.appendChild(empty);
        return;
    }
    events.forEach(e => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'workshop-event';
        row.onclick = () => openEventEditor(e.id);

        const year = document.createElement('span');
        year.className = 'workshop-event-year';
        year.textContent = formatYear(e.date);

        const body = document.createElement('span');
        body.className = 'workshop-event-body';
        const title = document.createElement('span');
        title.className = 'workshop-event-title';
        title.textContent = e.titre;
        body.appendChild(title);
        if (e.description) {
            const desc = document.createElement('small');
            desc.textContent = e.description;
            body.appendChild(desc);
        }

        row.append(year, body);
        if (e.axe) {
            const chip = document.createElement('span');
            chip.className = 'axis-chip static';
            chip.textContent = e.axe;
            chip.style.setProperty('--chip-color', customAxisColor(theme, e.axe).border);
            row.appendChild(chip);
        }
        row.setAttribute('aria-label', `${formatYear(e.date)} — ${e.titre}`);
        list.appendChild(row);
    });
}

function renderWorkshopAxes(theme, axes) {
    const list = document.getElementById('workshop-axes-list');
    list.innerHTML = '';
    const makeRow = (axe, color) => {
        const count = customEventsOfAxis(theme, axe).length;
        const row = document.createElement('div');
        row.className = 'workshop-axis' + (axe ? '' : ' none');
        const dot = document.createElement('span');
        dot.className = 'workshop-axis-dot';
        if (color) dot.style.background = color;
        const name = document.createElement('span');
        name.className = 'workshop-axis-name';
        name.textContent = axe || t('custom.axis_none_label');
        const small = document.createElement('small');
        small.textContent = customCount('count_events', count);
        name.appendChild(small);
        row.append(dot, name);
        if (axe) {
            [['✎', 'custom.axis_rename', () => renameWorkshopAxis(axe)], ['🗑️', 'custom.axis_delete', () => deleteWorkshopAxis(axe)]].forEach(([icon, key, fn]) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'workshop-icon-btn';
                btn.textContent = icon;
                btn.setAttribute('aria-label', `${t(key)} — ${axe}`);
                btn.title = t(key);
                btn.onclick = fn;
                row.appendChild(btn);
            });
        }
        list.appendChild(row);
    };
    axes.forEach(a => makeRow(a, customAxisColor(theme, a).border));
    if (customEventsOfAxis(theme, '').length) makeRow('', null);
}
