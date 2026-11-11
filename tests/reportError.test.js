// « Signaler une erreur » (js/reportError.js) : le courriel prérempli décrit l'événement et reste un lien valide.
const test = require('node:test');
const assert = require('node:assert/strict');
const ReportError = require('../js/reportError.js');

const labels = {
    subject: '[HistoriAxe] Erreur signalée', theme: 'Thème', event: 'Événement', date: 'Date affichée',
    id: 'Identifiant', page: 'Page', question: "Quelle est l'erreur ?", source: 'Correction proposée / source :',
};

test('le courriel nomme le thème, l\'événement, la date et l\'identifiant', () => {
    const msg = ReportError.compose({ titre: 'Bataille d\'Alésia', theme: 'Rome & Gaule', date: '52 av. J.-C.', id: 'rom12' }, labels);
    assert.equal(msg.to, 'historiaxe.app@gmail.com');
    assert.equal(msg.subject, "[HistoriAxe] Erreur signalée – Bataille d'Alésia");
    assert.match(msg.body, /Thème : Rome & Gaule/);
    assert.match(msg.body, /Événement : Bataille d'Alésia/);
    assert.match(msg.body, /Date affichée : 52 av\. J\.-C\./);
    assert.match(msg.body, /Identifiant : rom12/);
});

test('les liens encodent accents, esperluettes et sauts de ligne', () => {
    const msg = ReportError.compose({ titre: 'A & B = « C »', theme: 'T?x=1&y=2' }, labels);
    const mailto = ReportError.mailtoUrl(msg);
    assert.ok(mailto.startsWith('mailto:historiaxe.app@gmail.com?subject='));
    assert.equal((mailto.match(/\?/g) || []).length, 1, 'un seul « ? »');
    const params = new URLSearchParams(mailto.split('?')[1]);
    assert.equal(params.get('subject'), msg.subject);
    assert.equal(params.get('body'), msg.body);
    const gmail = new URL(ReportError.gmailUrl(msg));
    assert.equal(gmail.host, 'mail.google.com');
    assert.equal(gmail.searchParams.get('to'), 'historiaxe.app@gmail.com');
    assert.equal(gmail.searchParams.get('body'), msg.body);
});

test('un titre démesuré ou multiligne ne gonfle pas le lien', () => {
    const msg = ReportError.compose({ titre: 'x\n'.repeat(500), theme: '' }, labels);
    assert.ok(!msg.subject.includes('\n'));
    assert.ok(msg.subject.length < 200);
    assert.match(msg.body, /Thème : —/);
});
