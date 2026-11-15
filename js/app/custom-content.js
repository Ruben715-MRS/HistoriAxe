// Extrait de l'ancien js/app.js — Base de données, thèmes et événements personnalisés, historique des scores.
// Découpage mécanique : les fichiers se chargent dans l'ordre d'index.html, qui est celui du fichier d'origine
// (tout reste global ; une fonction ou un `let` d'un fichier est visible des suivants).
// =========================================================================
// =========================================================================
// === HISTORIAXE — GESTION DE LA BDD ET CATÉGORIE PERSONNALISÉE ===
// =========================================================================

if (typeof window.bdd === 'undefined') {
    window.bdd = [];
}
var bdd = window.bdd;

const customCategory = {
    // Nom de repli avant chargement du pack de langue — retraduit dynamiquement
    // dans ensureCustomCategoryInBdd() via custom.category_title (voir ui/<lang>.json).
    nom: "🎨 Mes thèmes personnalisés",
    isCustomCategory: true,
    themes: []
};

function getAllEventsWithLocation() {
    const all = [];
    const currentBdd = window.bdd || bdd || [];
    currentBdd.forEach((cat, ci) => {
        (function walk(node, subcatPath) {
            if (node.subcategories) {
                node.subcategories.forEach((sub, si) => walk(sub, subcatPath.concat(si)));
            } else if (node.themes) {
                node.themes.forEach((thm, ti) => {
                    if (thm.events) {
                        thm.events.forEach((evt, ei) => {
                            all.push({
                                event: evt,
                                category: cat,
                                categoryIndex: ci,
                                subcategoryIndex: subcatPath,
                                theme: thm,
                                themeIndex: ti,
                                eventIndex: ei
                            });
                        });
                    }
                });
            }
        })(cat, []);
    });
    return all;
}

function ensureCustomCategoryInBdd() {
    bdd = window.bdd || [];
    if (typeof t === 'function') {
        const translatedNom = t('custom.category_title');
        if (translatedNom && translatedNom !== 'custom.category_title') {
            customCategory.nom = translatedNom;
        }
    }
    if (!bdd.some(c => c && c.isCustomCategory)) {
        bdd.push(customCategory);

// Combien d'événements la partie en cours retient. Renseigné au lancement
// (voir getSessionPool / launchSimultaneitySession) et conservé dans
// l'historique des scores, où deux parties de longueurs différentes ne se
// comparent pas. Déclaré ici, avant tout code exécuté au chargement : si une étape plus bas échouait, un `let`
// resté non initialisé ferait planter chaque mode de thème.
let currentRoundSize = 0;
    }
    window.bdd = bdd;
    loadCustomThemesIntoBdd();
}



// === THÈMES ET ÉVÉNEMENTS PERSONNALISÉS ===




bdd.push(customCategory);

function loadCustomThemesIntoBdd() {
    customCategory.themes = customThemesLoad();
}

function saveCustomThemesToStorage() {
    customThemesSave(customCategory.themes);
}

function loadCustomThemesIntoBdd() {
    const list = customThemesLoad();
    if (customThemesMigrate(list)) customThemesSave(list);
    customCategory.themes = list;
}

function saveCustomThemesToStorage() {
    customThemesSave(customCategory.themes);
}

// --- MIGRATION DES THÈMES ENREGISTRÉS AVANT L'ATELIER ---
// Avant l'atelier, tout événement recevait d'office l'axe « Événements personnalisés » (ou l'une des suggestions
// imposées), et le thème portait une « difficulté » que rien ne lisait. Désormais : les axes sont ceux que le joueur
// crée (`axeOrder`, dans l'ordre), l'axe par défaut devient « pas d'axe », la difficulté disparaît.
// Les autres axes déjà utilisés sont conservés. Idempotent : un thème migré porte `axesV2`.
const LEGACY_DEFAULT_AXES = [
    'Événements personnalisés', 'Custom events', 'Eigene Ereignisse', 'Eventos personalizados',
    'Eventi personalizzati', 'オリジナルの出来事'
];

function customThemesMigrate(list) {
    let changed = false;
    (list || []).forEach(theme => {
        if (!theme || theme.axesV2) return;
        const legacy = new Set(LEGACY_DEFAULT_AXES.map(a => a.toLowerCase()));
        const used = [];
        (theme.events || []).forEach(e => {
            const a = normalizeCustomAxis(e && e.axe);
            if (a && legacy.has(a.toLowerCase())) { delete e.axe; return; }
            if (a) {
                e.axe = a;
                if (!used.some(u => u.toLowerCase() === a.toLowerCase())) used.push(a);
            }
        });
        theme.axeOrder = used;
        delete theme.difficulte;
        theme.axesV2 = true;
        changed = true;
    });
    return changed;
}

// --- THÈMES : CRÉATION, RENOMMAGE, SUPPRESSION ---
// La même fenêtre sert à créer et à renommer : `renamingThemeId` vaut l'id du thème renommé, ou null en création.
let renamingThemeId = null;

function openAddThemeModal() {
    renamingThemeId = null;
    document.getElementById('custom-theme-name').value = '';
    document.getElementById('custom-theme-modal-title').innerText = t('custom.create_theme_title');
    document.getElementById('custom-theme-save-btn').innerText = t('custom.create_theme_btn');
    document.getElementById('modal-add-theme').classList.remove('hidden');
    document.getElementById('custom-theme-name').focus();
}

function openRenameThemeModal(themeId) {
    const theme = customCategory.themes.find(th => th.id === themeId);
    if (!theme) return;
    renamingThemeId = themeId;
    document.getElementById('custom-theme-name').value = theme.nom;
    document.getElementById('custom-theme-modal-title').innerText = t('custom.rename_theme_title');
    document.getElementById('custom-theme-save-btn').innerText = t('custom.rename_btn');
    document.getElementById('modal-add-theme').classList.remove('hidden');
    document.getElementById('custom-theme-name').focus();
}

function closeAddThemeModal() {
    document.getElementById('modal-add-theme').classList.add('hidden');
}

function saveCustomTheme() {
    const name = document.getElementById('custom-theme-name').value.trim();
    if (!name) {
        alert(t('custom.theme_name_required'));
        return;
    }

    if (renamingThemeId) {
        const theme = customCategory.themes.find(th => th.id === renamingThemeId);
        if (theme) theme.nom = name;
        renamingThemeId = null;
        saveCustomThemesToStorage();
        closeAddThemeModal();
        if (typeof renderCustomWorkshop === 'function') renderCustomWorkshop();
        return;
    }

    const newTheme = {
        id: 'custom_thm_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        nom: name,
        events: [],
        axeOrder: [],
        axesV2: true,
        isCustom: true
    };

    customCategory.themes.push(newTheme);
    saveCustomThemesToStorage();
    closeAddThemeModal();
    initThemes();
    // Un thème vide ne se joue pas : on ouvre directement l'atelier pour le remplir.
    if (typeof openCustomWorkshopAt === 'function') openCustomWorkshopAt(customCategory.themes.length - 1);
}

function deleteCustomTheme(themeId, onDone) {
    showConfirm(t('custom.confirm_delete_theme'), () => {
        customCategory.themes = customCategory.themes.filter(t => t.id !== themeId);
        saveCustomThemesToStorage();
        if (onDone) onDone(); else initThemes();
    }, { okLabel: t('nav.delete') });
}

function loadCustomEventsIntoBdd() {
    try {
        const custom = customEventsLoad();
        function traverse(categories) {
            for (let cat of categories) {
                if (cat.isCustomCategory) continue; // Les thèmes personnalisés gèrent déjà leurs événements
                if (cat.themes) {
                    for (let theme of cat.themes) {
                        if (custom[theme.id]) {
                            theme.events.push(...custom[theme.id]);
                            theme.events.sort((a, b) => a.date - b.date);
                        }
                    }
                }
                if (cat.subcategories) traverse(cat.subcategories);
            }
        }
        traverse(bdd);
    } catch (e) { }
}

// Chargement initial : des données personnalisées illisibles ne doivent jamais empêcher le reste de l'app de se charger.
try { loadCustomThemesIntoBdd(); } catch (e) { customCategory.themes = []; }
try { loadCustomEventsIntoBdd(); } catch (e) { }


// --- AXES THÉMATIQUES D'UN THÈME PERSONNALISÉ ---
// Aucun axe n'est imposé : ceux d'un thème sont ceux que le joueur y crée (`axeOrder`), plus, par sécurité,
// ceux que ses événements portent déjà. Pour un thème officiel (où l'on ajoute des événements perso), ce sont
// les axes que le thème utilise.
const CUSTOM_AXIS_MAX_LENGTH = 60;

// Nettoie un axe saisi à la main : espaces compactés, longueur bornée. '' si rien d'exploitable.
function normalizeCustomAxis(raw) {
    return String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, CUSTOM_AXIS_MAX_LENGTH);
}

function customAxisIndexOf(list, name) {
    const key = normalizeCustomAxis(name).toLowerCase();
    return list.findIndex(a => a.toLowerCase() === key);
}

// Axes du thème, sans doublon (casse ignorée), dans l'ordre : d'abord ceux déclarés, puis ceux seulement utilisés.
function customThemeAxes(theme) {
    const out = [];
    const push = raw => {
        const a = normalizeCustomAxis(raw);
        if (a && customAxisIndexOf(out, a) < 0) out.push(a);
    };
    ((theme && theme.axeOrder) || []).forEach(push);
    ((theme && theme.events) || []).forEach(e => push(e && e.axe));
    return out;
}

// Couleur stable d'un axe : sa place parmi TOUS les axes déclarés du thème (même vide), pour que l'atelier et la
// partie montrent la même teinte (voir getAxisColor).
function customAxisColor(theme, axeName) {
    const idx = customThemeAxes(theme).findIndex(a => a === axeName);
    return AXIS_PALETTE[(idx < 0 ? 0 : idx) % AXIS_PALETTE.length];
}

function customEventsOfAxis(theme, axe) {
    return ((theme && theme.events) || []).filter(e => (axe ? e.axe === axe : !e.axe));
}

// Ajoute un axe au thème. Rend le nom retenu (celui qui existait déjà, si c'est un doublon), ou '' si vide.
function customAxisAdd(theme, raw) {
    const name = normalizeCustomAxis(raw);
    if (!name) return '';
    const axes = customThemeAxes(theme);
    const at = customAxisIndexOf(axes, name);
    if (at >= 0) return axes[at];
    theme.axeOrder = axes.concat(name);
    return name;
}

// Renomme un axe et reporte le nouveau nom sur ses événements. Fusionne si le nom existe déjà.
function customAxisRename(theme, oldName, raw) {
    const name = normalizeCustomAxis(raw);
    if (!name) return '';
    const axes = customThemeAxes(theme);
    const target = customAxisIndexOf(axes, name);
    const final = target >= 0 && axes[target] !== oldName ? axes[target] : name;
    theme.events.forEach(e => { if (e.axe === oldName) e.axe = final; });
    const renamed = axes.map(a => (a === oldName ? final : a));
    theme.axeOrder = renamed.filter((a, i) => renamed.indexOf(a) === i);
    return final;
}

// Supprime un axe ; ses événements sont conservés, sans axe.
function customAxisDelete(theme, name) {
    theme.events.forEach(e => { if (e.axe === name) delete e.axe; });
    theme.axeOrder = customThemeAxes(theme).filter(a => a !== name);
}

// --- ÉDITEUR D'ÉVÉNEMENT (ajout ou modification) ---
// `editingEventId` : id de l'événement modifié, ou null en ajout. `editorAxis` : axe choisi ('' = aucun).
let editingEventId = null;
let editorAxis = '';
let editorNewAxisOpen = false;

function renderEventEditorAxes() {
    const box = document.getElementById('custom-event-axes');
    const newInput = document.getElementById('custom-event-axe-new');
    if (!box) return;
    const theme = getCurrentTheme();
    box.innerHTML = '';
    const addChip = (label, active, onClick, color) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'axis-chip' + (active ? ' active' : '');
        chip.textContent = label;
        if (color) chip.style.setProperty('--chip-color', color);
        chip.setAttribute('aria-pressed', active ? 'true' : 'false');
        chip.onclick = onClick;
        box.appendChild(chip);
    };
    addChip(t('custom.axis_none'), !editorAxis && !editorNewAxisOpen, () => {
        editorAxis = ''; editorNewAxisOpen = false; renderEventEditorAxes();
    });
    customThemeAxes(theme).forEach(a => {
        addChip(a, editorAxis === a && !editorNewAxisOpen, () => {
            editorAxis = a; editorNewAxisOpen = false; renderEventEditorAxes();
        }, customAxisColor(theme, a).border);
    });
    addChip(t('custom.axis_new_option'), editorNewAxisOpen, () => {
        editorNewAxisOpen = true; renderEventEditorAxes();
        document.getElementById('custom-event-axe-new').focus();
    });
    if (newInput) newInput.classList.toggle('hidden', !editorNewAxisOpen);
}

function openEventEditor(eventId) {
    const theme = getCurrentTheme();
    const evt = eventId ? theme.events.find(e => e.id === eventId) : null;
    editingEventId = evt ? evt.id : null;
    editorAxis = evt ? normalizeCustomAxis(evt.axe) : '';
    editorNewAxisOpen = false;
    document.getElementById('custom-event-modal-title').innerText = t(evt ? 'custom.edit_event_title' : 'custom.create_event_title');
    document.getElementById('custom-event-year').value = evt ? String(Math.abs(evt.date)) : '';
    document.getElementById('custom-event-era').value = evt && evt.date < 0 ? '-1' : '1';
    document.getElementById('custom-event-title').value = evt ? evt.titre : '';
    document.getElementById('custom-event-desc').value = evt ? (evt.description || '') : '';
    document.getElementById('custom-event-axe-new').value = '';
    document.getElementById('custom-event-save-btn').innerText = t(evt ? 'custom.save_changes' : 'custom.create_event_btn');
    document.getElementById('custom-event-save-more-btn').classList.toggle('hidden', !!evt);
    document.getElementById('custom-event-delete-btn').classList.toggle('hidden', !evt);
    renderEventEditorAxes();
    document.getElementById('modal-add-event').classList.remove('hidden');
    document.getElementById(evt ? 'custom-event-title' : 'custom-event-year').focus();
}

// Compatibilité : la tuile « Ajouter un événement » des Outils (thèmes officiels) ouvre l'éditeur en ajout.
function openAddEventModal() { openEventEditor(null); }

function closeAddEventModal() {
    document.getElementById('modal-add-event').classList.add('hidden');
}

// L'axe choisi dans l'éditeur ('' = aucun). Un « nouvel axe » laissé vide vaut « aucun ».
function readCustomEventAxis() {
    if (!editorNewAxisOpen) return editorAxis;
    return normalizeCustomAxis(document.getElementById('custom-event-axe-new').value);
}

function saveCustomEvent(keepOpen) {
    const yearInput = document.getElementById('custom-event-year').value;
    const era = parseInt(document.getElementById('custom-event-era').value, 10);
    const title = document.getElementById('custom-event-title').value.trim();
    const desc = document.getElementById('custom-event-desc').value.trim();

    if (!yearInput || !title) {
        alert(t('custom.event_fields_required'));
        return;
    }
    const year = parseInt(yearInput, 10);
    if (!Number.isFinite(year)) {
        alert(t('custom.event_fields_required'));
        return;
    }
    const date = Math.abs(year) * era;
    const theme = getCurrentTheme();
    let axe = readCustomEventAxis();
    // Un axe créé à la volée rejoint la liste du thème (personnalisé : il y reste même si l'événement change d'axe).
    if (axe && theme.isCustom) axe = customAxisAdd(theme, axe);

    const isNewEvent = !editingEventId;
    let evt = editingEventId ? theme.events.find(e => e.id === editingEventId) : null;
    if (evt) {
        evt.date = date;
        evt.titre = title;
        evt.description = desc;
        if (axe) evt.axe = axe; else delete evt.axe;
    } else {
        evt = {
            id: 'custom_evt_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            date: date,
            titre: title,
            description: desc,
            isCustom: true
        };
        if (axe) evt.axe = axe;
        theme.events.push(evt);
    }
    theme.events.sort((a, b) => a.date - b.date);

    if (theme.isCustom) {
        saveCustomThemesToStorage();
    } else {
        // Événement perso ajouté à un thème officiel : stocké à part, rechargé à chaque démarrage.
        const custom = customEventsLoad();
        const mine = custom[theme.id] || (custom[theme.id] = []);
        const at = mine.findIndex(e => e.id === evt.id);
        if (at >= 0) mine[at] = evt; else mine.push(evt);
        customEventsSave(custom);
    }

    if (keepOpen) {
        // « Enregistrer et en ajouter un autre » : on garde la date et l'axe, on vide le titre et la description.
        editingEventId = null;
        editorAxis = axe;
        editorNewAxisOpen = false;
        document.getElementById('custom-event-title').value = '';
        document.getElementById('custom-event-desc').value = '';
        document.getElementById('custom-event-axe-new').value = '';
        renderEventEditorAxes();
        document.getElementById('custom-event-title').focus();
    } else {
        closeAddEventModal();
        if (!theme.isCustom) alert(t('custom.event_added_success'));
        else if (isNewEvent) maybeAskCustomThemeAccount();
    }
    if (typeof renderCustomWorkshop === 'function') renderCustomWorkshop();
}

// --- INVITATION À CRÉER UN COMPTE (sauvegarde cloud des thèmes personnalisés) ---
// Sans compte, un thème personnalisé ne vit que sur cet appareil : le réinstaller ou changer d'appareil le
// perd. Un compte (email/Apple/Google) le sauvegarde dans le cloud (CUSTOM_THEMES_KEY est dans SYNC_KEYS) et
// le retrouve ensuite automatiquement à la connexion. Posée une seule fois, au premier événement créé dans un
// thème personnalisé — même principe que l'invitation « Ce jour-là » (js/app/onthisday.js).
function customThemeTotalEvents() {
    return customCategory.themes.reduce((n, th) => n + ((th.events || []).length), 0);
}

function maybeAskCustomThemeAccount() {
    if (typeof Auth !== 'undefined' && Auth.isSignedIn()) return;
    if (typeof appSettings === 'undefined' || !appSettings || appSettings.customThemeAccountAsked) return;
    if (customThemeTotalEvents() !== 1) return;
    const modal = document.getElementById('modal-custom-account-nudge');
    if (modal) modal.classList.remove('hidden');
}

function answerCustomThemeAccountNudge(openAccount) {
    const modal = document.getElementById('modal-custom-account-nudge');
    if (modal) modal.classList.add('hidden');
    if (typeof appSettings !== 'undefined' && appSettings) {
        appSettings.customThemeAccountAsked = true;
        if (typeof settingsSave === 'function') settingsSave(appSettings);
    }
    if (openAccount && typeof openAccountModal === 'function') openAccountModal();
}

function deleteEditedEvent() {
    const theme = getCurrentTheme();
    const id = editingEventId;
    if (!theme || !id) return;
    showConfirm(t('selection.confirm_delete_event'), () => {
        theme.events = theme.events.filter(e => e.id !== id);
        if (typeof selectedEventsIds !== 'undefined') selectedEventsIds.delete(id);
        if (theme.isCustom) {
            saveCustomThemesToStorage();
        } else {
            const custom = customEventsLoad();
            if (custom[theme.id]) {
                custom[theme.id] = custom[theme.id].filter(e => e.id !== id);
                customEventsSave(custom);
            }
        }
        closeAddEventModal();
        if (typeof renderCustomWorkshop === 'function') renderCustomWorkshop();
    }, { okLabel: t('nav.delete') });
}

// === TABLEAU DES SCORES (LEADERBOARD) ===


function saveScoreToLeaderboard(themeId, mode, score) {
    try {
        const data = JSON.parse(localStorage.getItem(LEADERBOARD_KEY)) || {};
        if (!data[themeId]) data[themeId] = [];

        const now = new Date();
        const pad = (n) => n.toString().padStart(2, '0');
        const dateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} à ${pad(now.getHours())}:${pad(now.getMinutes())}`;

        data[themeId].push({ mode, score, rounds: currentRoundSize || undefined, date: dateStr, timestamp: now.getTime() });
        // Garder les 50 meilleurs/derniers scores par thème pour éviter la surcharge
        data[themeId].sort((a, b) => b.score - a.score);
        if (data[themeId].length > 50) data[themeId] = data[themeId].slice(0, 50);

        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(data));
    } catch (e) { }
}

function openLeaderboard() {
    const theme = getCurrentTheme();
    document.getElementById('leaderboard-subtitle').innerText = t('leaderboard.theme_label', { name: theme.nom });

    const container = document.getElementById('leaderboard-content');
    let data = {};
    try { data = JSON.parse(localStorage.getItem(LEADERBOARD_KEY)) || {}; } catch (e) { }

    const scores = data[theme.id] || [];
    if (scores.length === 0) {
        container.innerHTML = `<div class="leaderboard-empty">${t('leaderboard.empty')}</div>`;
    } else {
        const modeNames = {
            'classic': t('modes.classic.title'), 'chrono': t('modes.chrono.title'),
            'expert': t('modes.expert.title'), 'quiz': t('modes.quiz.title'),
            'avantapres': t('modes.avantapres.title'), 'fil': t('modes.fil.title'),
            'periodes': t('modes.periodes.title'), 'ecart': t('modes.ecart.title'),
            'carte': t('carte.mode_title'), 'chronogeo': t('chronogeo.mode_title'), 'simultaneity': t('simultaneity.title'),
            'ordre': t('ordre.title'), 'blitz': t('blitz.title'),
            'curseur': t('curseur.title'), 'intrus': t('intrus.title'), 'whois': t('whois.title')
        };
        let html = `<table class="leaderboard-table"><thead><tr><th>${t('leaderboard.col_mode')}</th><th>${t('leaderboard.col_score')}</th><th>${t('leaderboard.col_date')}</th></tr></thead><tbody>`;
        scores.forEach(s => {
            // `rounds` est absent des scores enregistrés avant l'arrivée des
            // manches : on n'affiche rien plutôt que d'inventer une longueur.
            const rounds = s.rounds ? `<small class="leaderboard-rounds">${t('rounds.hint', { count: escapeHtml(s.rounds) })}</small>` : '';
            html += `<tr><td>${escapeHtml(modeNames[s.mode] || s.mode)}${rounds}</td><td class="leaderboard-score">${escapeHtml(s.score)}</td><td>${escapeHtml(s.date)}</td></tr>`;
        });
        html += '</tbody></table>';
        container.innerHTML = html;
    }

    document.getElementById('modal-leaderboard').classList.remove('hidden');
}

function closeLeaderboard() {
    document.getElementById('modal-leaderboard').classList.add('hidden');
}

