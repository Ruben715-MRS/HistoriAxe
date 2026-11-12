// Règle unique pour les textes visibles d'index.html : tout texte porte une clé data-i18n (ou data-i18n-attr) ET
// contient déjà son texte français par défaut dans le HTML. Le français s'affiche ainsi même si
// i18n.applyTranslations() ne tourne pas, et aucun texte n'échappe à la traduction.
//
// Ce test échoue si :
//   1. un élément data-i18n est vide (ou un attribut data-i18n-attr est vide ou absent) ;
//   2. une clé utilisée dans index.html est absente de ui/fr.json ou de ui/en.json ;
//   3. ui/fr.json ou ui/en.json contient une clé en double dans un même objet (le second bloc écrasait le premier : c'était
//      le cas de « recap ») ;
//   4. une carte (.arcade-card) ou un titre de groupe contient du texte écrit en dur, sans data-i18n.
//
// Pour corriger 1 : `node scripts/sync-i18n-html.js` remplit les textes vides à partir de ui/fr.json.
//
// Exception : data-i18n-ignore="raison" sur un élément dont le texte n'est volontairement pas traduit depuis le HTML
// (rempli par le JS au chargement — appliquer data-i18n l'écraserait au changement de langue —, nom de marque, symbole).
// La raison est obligatoire et lisible ; l'élément ne doit pas porter aussi data-i18n.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyse, parseElements, topLevelOf, parseAttrPairs, resolveKey } = require('../scripts/sync-i18n-html.js');

const root = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const html = read('index.html');
const fr = JSON.parse(read('ui/fr.json'));
const en = JSON.parse(read('ui/en.json'));
const result = analyse(html, fr, null);
const lineOf = (pos) => html.slice(0, pos).split('\n').length;

function screenOf(el) {
    const top = topLevelOf(el);
    return top ? (top.attrs.id || '<' + top.tag + '>') : '(racine)';
}

// Regroupe des écarts { el, msg } par écran, pour un message lisible.
function report(items) {
    const byScreen = new Map();
    for (const { el, msg } of items) {
        const s = screenOf(el);
        if (!byScreen.has(s)) byScreen.set(s, []);
        byScreen.get(s).push('  l.' + lineOf(el.openStart) + ' ' + msg);
    }
    return [...byScreen].map(([s, l]) => s + ' (' + l.length + ')\n' + l.slice(0, 8).join('\n') + (l.length > 8 ? '\n  …' : '')).join('\n');
}

// --- 1. Textes par défaut présents ---
const emptyIssues = result.issues
    .filter((i) => i.type === 'empty' || i.type === 'empty-attr')
    .map((i) => ({ el: i.el, msg: '<' + i.tag + ' data-i18n' + (i.type === 'empty-attr' ? '-attr' : '') + '="' + i.key + '"> ' + i.detail }));

test('aucun élément data-i18n vide dans index.html', () => {
    const bad = emptyIssues;
    assert.equal(bad.length, 0, 'Texte par défaut manquant — lancer `node scripts/sync-i18n-html.js` :\n' + report(bad));
});

// --- 2. Clés présentes dans fr.json et en.json ---
function usedKeys() {
    const used = [];
    for (const el of result.elements) {
        const a = el.attrs;
        if (a['data-i18n'] !== undefined) used.push({ el, key: a['data-i18n'] });
        if (a['data-i18n-attr'] !== undefined) {
            for (const { key } of parseAttrPairs(a['data-i18n-attr'])) used.push({ el, key });
        }
    }
    return used;
}

for (const [name, dict] of [['fr', fr], ['en', en]]) {
    test('toute clé utilisée dans index.html existe dans ui/' + name + '.json', () => {
        const bad = usedKeys()
            .filter(({ el, key }) => typeof resolveKey(dict, key) !== 'string')
            .map(({ el, key }) => ({ el, msg: key }));
        assert.equal(bad.length, 0, 'Clés absentes de ui/' + name + '.json :\n' + report(bad));
    });
}

// --- 3. Pas de clé en double dans un même objet ---
// JSON.parse garde silencieusement la dernière : il faut lire le texte pour voir les doublons.
function findDuplicateKeys(text) {
    const dups = [];
    let i = 0;
    const ws = () => { while (i < text.length && /\s/.test(text[i])) i++; };
    function str() {
        const start = i;
        i++;
        while (text[i] !== '"') { if (text[i] === '\\') i++; i++; }
        i++;
        return JSON.parse(text.slice(start, i));
    }
    function value(pathParts) {
        ws();
        const c = text[i];
        if (c === '{') {
            i++;
            const seen = new Set();
            ws();
            if (text[i] === '}') { i++; return; }
            for (;;) {
                ws();
                const k = str();
                if (seen.has(k)) dups.push(pathParts.concat(k).join('.'));
                seen.add(k);
                ws(); i++; // ':'
                value(pathParts.concat(k));
                ws();
                if (text[i] === ',') { i++; continue; }
                i++; // '}'
                return;
            }
        } else if (c === '[') {
            i++;
            ws();
            if (text[i] === ']') { i++; return; }
            for (;;) {
                value(pathParts.concat('[]'));
                ws();
                if (text[i] === ',') { i++; continue; }
                i++; // ']'
                return;
            }
        } else if (c === '"') {
            str();
        } else {
            while (i < text.length && !/[,}\]\s]/.test(text[i])) i++;
        }
    }
    value([]);
    return dups;
}

test('le détecteur de doublons repère un objet à clé répétée', () => {
    assert.deepEqual(findDuplicateKeys('{"a":{"x":1,"x":2},"b":[{"y":1,"y":2}],"c":{"x":1}}'), ['a.x', 'b.[].y']);
    assert.deepEqual(findDuplicateKeys('{"a":{"x":1},"b":{"x":2}}'), []);
});

for (const f of ['ui/fr.json', 'ui/en.json']) {
    test(f + ' : aucune clé en double dans un même objet', () => {
        const dups = findDuplicateKeys(read(f));
        assert.deepEqual(dups, [], 'Clés en double (la dernière écrase les autres) : ' + dups.join(', '));
    });
}

// --- 4. Pas de texte en dur dans les cartes et les titres de groupe ---
const hasClass = (el, cls) => (el.attrs.class || '').split(/\s+/).includes(cls);
const isGroupTitle = (el) => hasClass(el, 'modes-group-title') || ((el.tag === 'h2' || el.tag === 'h3') && el.parent && el.parent.tag === 'section');
const isCard = (el) => hasClass(el, 'arcade-card');

// Texte propre d'un élément : son contenu sans celui de ses éléments enfants.
function ownText(el, children) {
    if (el.closeStart === null) return '';
    let out = '';
    let pos = el.openEnd;
    for (const ch of children.filter((c) => c.parent === el).sort((a, b) => a.openStart - b.openStart)) {
        out += html.slice(pos, ch.openStart);
        pos = ch.closeEnd !== null ? ch.closeEnd : ch.openEnd;
    }
    return out + html.slice(pos, el.closeStart);
}

function hardcodedIn(root) {
    const inside = result.elements.filter((e) => e.openStart >= root.openStart && e.openStart < (root.closeEnd || root.openEnd));
    const bad = [];
    for (const el of inside) {
        if (el.tag === 'script' || el.tag === 'style') continue;
        const text = ownText(el, inside).replace(/<!--[\s\S]*?-->/g, '').replace(/&[a-z#0-9]+;/gi, ' ');
        if (!/[A-Za-zÀ-ÖØ-öø-ÿŒœ]{2,}/.test(text)) continue; // vide, icône (emoji, symbole) ou autre écriture (hébreu…)
        let covered = false;
        for (let cur = el; cur; cur = cur.parent) {
            if (cur.attrs['data-i18n'] !== undefined || (cur.attrs['data-i18n-ignore'] || '').trim()) { covered = true; break; }
            if (cur === root.parent) break;
        }
        if (!covered) bad.push({ el, msg: '<' + el.tag + '> « ' + text.trim().replace(/\s+/g, ' ').slice(0, 60) + ' » sans data-i18n' });
    }
    return bad;
}

test('cartes et titres de groupe : aucun texte écrit en dur sans data-i18n', () => {
    const bad = [];
    for (const el of result.elements.filter((e) => isCard(e) || isGroupTitle(e))) {
        bad.push(...hardcodedIn(el));
    }
    assert.equal(bad.length, 0, 'Texte en dur — lui donner une clé data-i18n (ui/fr.json et ui/en.json) :\n' + report(bad));
});

// --- Exceptions data-i18n-ignore ---
test('data-i18n-ignore : raison renseignée, jamais combiné avec data-i18n', () => {
    const bad = [];
    for (const el of result.elements) {
        if (el.attrs['data-i18n-ignore'] === undefined) continue;
        if (!el.attrs['data-i18n-ignore'].trim()) bad.push({ el, msg: 'data-i18n-ignore sans raison' });
        if (el.attrs['data-i18n'] !== undefined) bad.push({ el, msg: 'data-i18n-ignore et data-i18n sur le même élément' });
    }
    assert.equal(bad.length, 0, report(bad));
});

// Même contrôle étendu à tout le <body> : aucun texte visible en dur, nulle part dans index.html.
test('aucun texte visible écrit en dur sans data-i18n (ni data-i18n-ignore) dans tout index.html', () => {
    const bad = [];
    for (const el of result.elements.filter((e) => e.parent && e.parent.tag === 'body' && e.tag !== 'script' && e.tag !== 'style')) {
        bad.push(...hardcodedIn(el));
    }
    assert.equal(bad.length, 0, 'Texte en dur — data-i18n (ui/fr.json et ui/en.json), ou data-i18n-ignore="raison" si le JS le remplit :\n' + report(bad));
});
