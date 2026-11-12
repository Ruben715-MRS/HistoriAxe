#!/usr/bin/env node
// Synchronise les textes par défaut d'index.html avec ui/fr.json.
//
// Règle du projet : tout texte visible porte une clé data-i18n (ou data-i18n-attr pour un attribut) ET contient déjà
// son texte français dans le HTML. Le français s'affiche ainsi même si i18n.applyTranslations() ne tourne pas, et
// aucun texte n'échappe à la traduction.
//
// Ce script remplit, à partir de ui/fr.json :
//   - le contenu des éléments data-i18n qui sont vides (les paramètres data-i18n-params sont appliqués, comme le fait
//     applyTranslations) ;
//   - les attributs listés dans data-i18n-attr (« attribut:clé;attribut:clé ») qui sont absents ou vides.
// Un texte déjà présent n'est JAMAIS modifié : seuls les vides sont remplis. Le script est idempotent.
//
// Usage :
//   node scripts/sync-i18n-html.js                       remplit index.html
//   node scripts/sync-i18n-html.js --check               signale les écarts sans rien modifier (code 1 s'il y en a)
//   node scripts/sync-i18n-html.js --only=#screen-tools,#screen-arcade   limite aux éléments contenus dans ces id
//   node scripts/sync-i18n-html.js --verbose             liste aussi les textes présents mais différents de fr.json
//   node scripts/sync-i18n-html.js --file=chemin.html    autre fichier que index.html

'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea']);

function resolveKey(obj, key) {
    let cur = obj;
    for (const part of key.split('.')) {
        if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
        cur = cur[part];
    }
    return cur;
}

function applyParams(value, params) {
    if (typeof value !== 'string' || !params || typeof params !== 'object') return value;
    let out = value;
    for (const [k, v] of Object.entries(params)) out = out.split('{' + k + '}').join(String(v));
    return out;
}

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unescapeHtml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// Découpe le HTML en éléments : { tag, attrs, openStart, openEnd, closeStart, closeEnd }.
function parseElements(html) {
    const elements = [];
    const stack = [];
    const tagRe = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
    let m;
    while ((m = tagRe.exec(html))) {
        if (m[0].startsWith('<!')) continue;
        if (m[1]) {
            const name = m[1].toLowerCase();
            for (let i = stack.length - 1; i >= 0; i--) {
                if (stack[i].tag === name) {
                    const el = stack[i];
                    el.closeStart = m.index;
                    el.closeEnd = m.index + m[0].length;
                    stack.length = i;
                    break;
                }
            }
            continue;
        }
        const name = m[2].toLowerCase();
        const raw = m[3] || '';
        const el = { tag: name, rawAttrs: raw, openStart: m.index, openEnd: m.index + m[0].length, closeStart: null, closeEnd: null, selfClosed: /\/\s*$/.test(raw) };
        el.attrs = parseAttrs(raw);
        el.parent = stack.length ? stack[stack.length - 1] : null;
        elements.push(el);
        if (VOID.has(name) || el.selfClosed) continue;
        if (RAW.has(name)) {
            const closeRe = new RegExp('</' + name + '\\s*>', 'ig');
            closeRe.lastIndex = tagRe.lastIndex;
            const c = closeRe.exec(html);
            if (c) {
                el.closeStart = c.index;
                el.closeEnd = c.index + c[0].length;
                tagRe.lastIndex = el.closeEnd;
            }
            continue;
        }
        stack.push(el);
    }
    return elements;
}

// Élément de premier niveau du <body> qui contient `el` (un écran, une fenêtre modale…), ou null.
function topLevelOf(el) {
    let cur = el;
    while (cur && cur.parent) {
        if (cur.parent.tag === 'body') return cur;
        cur = cur.parent;
    }
    return null;
}

function parseAttrs(raw) {
    const attrs = {};
    const re = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let m;
    while ((m = re.exec(raw))) {
        const v = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
        attrs[m[1].toLowerCase()] = v;
    }
    return attrs;
}

// « aria-label:cle;placeholder:cle2 » → [{ attr, key }]. Même découpage que i18n.applyTranslations().
function parseAttrPairs(value) {
    return value.split(';').map((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        return { attr, key, raw: pair };
    }).filter((p) => p.attr && p.key);
}

function analyse(html, fr, only) {
    const elements = parseElements(html);
    let ranges = null;
    if (only && only.length) {
        ranges = [];
        for (const id of only) {
            const el = elements.find((e) => e.attrs.id === id.replace(/^#/, ''));
            if (!el || el.closeEnd === null) throw new Error('Élément introuvable dans le HTML : ' + id);
            ranges.push([el.openStart, el.closeEnd]);
        }
    }
    const inScope = (el) => !ranges || ranges.some(([a, b]) => el.openStart >= a && el.openStart < b);

    const edits = [];      // { start, end, text } : remplacements de texte
    const attrEdits = [];  // { el, attr, value } : attributs à poser
    const issues = [];     // { type, line, tag, key, detail }
    const diverging = [];

    const lineAt = (pos) => html.slice(0, pos).split('\n').length;

    for (const el of elements) {
        if (!inScope(el)) continue;
        const a = el.attrs;
        if (a['data-i18n'] !== undefined) {
            const key = a['data-i18n'];
            let params;
            if (a['data-i18n-params']) {
                try { params = JSON.parse(unescapeHtml(a['data-i18n-params'])); } catch (e) { params = undefined; }
            }
            const base = resolveKey(fr, key);
            if (typeof base !== 'string') {
                issues.push({ el, type: 'missing-key', line: lineAt(el.openStart), tag: el.tag, key, detail: 'clé absente de ui/fr.json (ou non textuelle)' });
            } else if (el.closeStart !== null) {
                const inner = html.slice(el.openEnd, el.closeStart);
                if (inner.trim() === '') {
                    const text = applyParams(base, params);
                    edits.push({ start: el.openEnd, end: el.closeStart, text: escText(text) });
                    issues.push({ el, type: 'empty', line: lineAt(el.openStart), tag: el.tag, key, detail: 'élément vide' });
                } else if (!/<[a-z]/i.test(inner)) {
                    const current = unescapeHtml(inner.replace(/\s+/g, ' ').trim());
                    const expected = applyParams(base, params).replace(/\s+/g, ' ').trim();
                    if (current !== expected) diverging.push({ line: lineAt(el.openStart), key, current, expected });
                }
            }
        }
        if (a['data-i18n-attr'] !== undefined) {
            for (const { attr, key, raw } of parseAttrPairs(a['data-i18n-attr'])) {
                const base = resolveKey(fr, key);
                if (typeof base !== 'string') {
                    issues.push({ el, type: 'missing-key', line: lineAt(el.openStart), tag: el.tag, key, detail: 'clé absente de ui/fr.json (attribut « ' + attr + ' », paire « ' + raw.trim() + ' »)' });
                    continue;
                }
                const cur = a[attr];
                if (cur === undefined || cur.trim() === '') {
                    attrEdits.push({ el, attr, value: base });
                    issues.push({ el, type: 'empty-attr', line: lineAt(el.openStart), tag: el.tag, key, detail: 'attribut « ' + attr + ' » ' + (cur === undefined ? 'absent' : 'vide') });
                } else if (unescapeHtml(cur) !== base) {
                    diverging.push({ line: lineAt(el.openStart), key, current: unescapeHtml(cur), expected: base, attr });
                }
            }
        }
    }
    return { elements, edits, attrEdits, issues, diverging };
}

function applyEdits(html, { edits, attrEdits }) {
    // Réécriture de la balise ouvrante pour chaque élément dont des attributs sont à poser.
    const byEl = new Map();
    for (const ae of attrEdits) {
        if (!byEl.has(ae.el)) byEl.set(ae.el, []);
        byEl.get(ae.el).push(ae);
    }
    const all = edits.map((e) => ({ start: e.start, end: e.end, text: e.text }));
    for (const [el, list] of byEl) {
        let open = html.slice(el.openStart, el.openEnd);
        for (const { attr, value } of list) {
            const val = escAttr(value);
            const re = new RegExp('(\\s' + attr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?:\\s*=\\s*(?:"[^"]*"|\'[^\']*\'|[^\\s>]*))?(?=[\\s>/])', 'i');
            if (re.test(open)) open = open.replace(re, (_, name) => name + '="' + val + '"');
            else open = open.replace(/(\s*\/?>)$/, ' ' + attr + '="' + val + '"$1');
        }
        all.push({ start: el.openStart, end: el.openEnd, text: open });
    }
    all.sort((a, b) => b.start - a.start);
    let out = html;
    for (const e of all) out = out.slice(0, e.start) + e.text + out.slice(e.end);
    return out;
}

function main() {
    const args = process.argv.slice(2);
    const check = args.includes('--check');
    const verbose = args.includes('--verbose');
    const onlyArg = args.find((a) => a.startsWith('--only='));
    const only = onlyArg ? onlyArg.slice(7).split(',').map((s) => s.trim()).filter(Boolean) : null;
    const fileArg = args.find((a) => a.startsWith('--file='));
    const file = fileArg ? path.resolve(fileArg.slice(7)) : path.join(ROOT, 'index.html');

    const fr = JSON.parse(fs.readFileSync(path.join(ROOT, 'ui', 'fr.json'), 'utf8'));
    const html = fs.readFileSync(file, 'utf8');
    const result = analyse(html, fr, only);

    const missing = result.issues.filter((i) => i.type === 'missing-key');
    const toFill = result.issues.filter((i) => i.type !== 'missing-key');

    for (const i of missing) console.log('CLÉ ABSENTE  l.' + i.line + ' <' + i.tag + '> ' + i.key + ' — ' + i.detail);
    for (const i of toFill) console.log((check ? 'À REMPLIR    ' : 'rempli       ') + 'l.' + i.line + ' <' + i.tag + '> ' + i.key + ' — ' + i.detail);
    if (verbose) for (const d of result.diverging) console.log('DIFFÉRENT    l.' + d.line + ' ' + d.key + (d.attr ? ' [' + d.attr + ']' : '') + '\n   html : ' + d.current + '\n   fr   : ' + d.expected);

    console.log('\n' + toFill.length + ' à remplir, ' + missing.length + ' clé(s) absente(s), ' + result.diverging.length + ' texte(s) différent(s) de fr.json (non modifiés).');

    if (check) process.exit(toFill.length || missing.length ? 1 : 0);
    if (toFill.length) {
        fs.writeFileSync(file, applyEdits(html, result));
        console.log('→ ' + path.relative(ROOT, file) + ' mis à jour.');
    }
    process.exit(missing.length ? 1 : 0);
}

if (require.main === module) main();
module.exports = { analyse, applyEdits, parseElements, topLevelOf, parseAttrPairs, resolveKey, applyParams };
