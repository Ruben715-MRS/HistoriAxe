// =========================================================================
// === HISTORIAXE — « SIGNALER UNE ERREUR » SUR LA FICHE D'UN ÉVÉNEMENT ===
// =========================================================================
//
// Construit le courriel prérempli (objet + corps) qui décrit l'événement concerné, et les deux liens
// qui l'ouvrent : `mailto:` (client mail de l'appareil) et Gmail (repli pour qui n'a pas de client
// configuré). Module pur, sans accès au DOM : testé dans tests/reportError.test.js.
//
// L'adresse est assemblée ici plutôt qu'écrite en dur dans le HTML, pour qu'elle ne soit pas
// ramassée telle quelle par les robots qui moissonnent les pages.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') {
        module.exports = factory();
    } else {
        root.ReportError = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    function address() {
        return ['historiaxe.app', 'gmail.com'].join('@');
    }

    // Texte sur une seule ligne, borné : un titre ne doit pas pouvoir allonger le lien sans limite.
    function clean(value, max) {
        const s = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
        return s.length > max ? s.slice(0, max - 1) + '…' : s;
    }

    // `labels` : textes déjà traduits (subject, theme, event, date, id, page, version, question, source).
    // `info`  : { titre, theme, date, id, page, version }.
    function compose(info, labels) {
        const titre = clean(info.titre, 120);
        const lines = [];
        lines.push(labels.theme + ' : ' + (clean(info.theme, 120) || '—'));
        lines.push(labels.event + ' : ' + (titre || '—'));
        if (info.date) lines.push(labels.date + ' : ' + clean(info.date, 80));
        if (info.id) lines.push(labels.id + ' : ' + clean(info.id, 60));
        if (info.page) lines.push(labels.page + ' : ' + clean(info.page, 300));
        if (info.version) lines.push(labels.version + ' : ' + clean(info.version, 30));
        lines.push('');
        lines.push(labels.question + ' ');
        lines.push('');
        lines.push(labels.source + ' ');
        return {
            to: address(),
            subject: labels.subject + (titre ? ' – ' + titre : ''),
            body: lines.join('\n'),
        };
    }

    function mailtoUrl(msg) {
        return 'mailto:' + msg.to + '?subject=' + encodeURIComponent(msg.subject) + '&body=' + encodeURIComponent(msg.body);
    }

    function gmailUrl(msg) {
        return 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(msg.to)
            + '&su=' + encodeURIComponent(msg.subject) + '&body=' + encodeURIComponent(msg.body);
    }

    return { address, compose, mailtoUrl, gmailUrl };
});
