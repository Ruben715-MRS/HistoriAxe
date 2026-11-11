// =========================================================================
// === SÉLECTEUR DE QUALIFICATIFS (puces cochables, plafonnées) ===
// =========================================================================
// Utilisé par l'éditeur d'équipe (mots-clés) et par la fiche joueur (qualificatifs personnels).
// Les libellés viennent de t(labelPrefix + identifiant) ; rien n'est saisi librement.

function qualifierPicker(host, opts) {
    host.innerHTML = '';
    host.classList.add('qualifier-picker');
    const selected = new Set((opts.selected || []).filter(id => opts.catalog.indexOf(id) >= 0));
    const counter = document.createElement('small');
    counter.className = 'qualifier-count';
    const chips = [];
    const refresh = () => {
        const full = selected.size >= opts.max;
        chips.forEach(c => {
            const on = selected.has(c.id);
            c.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            c.btn.disabled = !on && full;
        });
        counter.textContent = selected.size + ' / ' + opts.max;
    };
    opts.catalog.forEach(id => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'qualifier-chip';
        btn.textContent = t(opts.labelPrefix + id);
        btn.onclick = () => {
            if (selected.has(id)) selected.delete(id);
            else if (selected.size < opts.max) selected.add(id);
            refresh();
        };
        chips.push({ id, btn });
        host.appendChild(btn);
    });
    host.appendChild(counter);
    refresh();
    return { get: () => opts.catalog.filter(id => selected.has(id)) };
}
