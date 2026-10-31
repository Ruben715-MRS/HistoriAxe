#!/usr/bin/env python3
"""Dictionnaire hébreu : l'index des formes (étape 3 sur 3, voir README.md).

Relie chaque forme écrite du texte biblique (consonnes seules) au mot du dictionnaire dont elle vient : « יאמר » → אָמַר. C'est ce qui permet de
taper dans la recherche un mot tel qu'on le lit dans un verset, conjugué ou avec son suffixe.

Entrées : le dossier des sources (wlc/*.xml, comme pour extract.py), les candidats (la sortie de extract.py : on y lit la forme du dictionnaire de chaque mot)
et glosses-fr.tsv (qui dit quels mots sont dans le dictionnaire).
Sortie : js/lexiconForms.js (sur la sortie standard).

Dans le texte source, « / » sépare les préfixes (« et », « le », « dans »…) et le suffixe pronominal du radical : `בְּ/רֵאשִׁ֖ית`, `אֹתָ֛/ם`. Le lemme porte le même découpage
(`b/7225`) : les segments de tête qui précèdent le numéro du radical sont des préfixes, retirés ; la forme gardée est le radical avec son suffixe (`אֹתָם`).
Usage : python3 forms.py DOSSIER candidats.tsv glosses-fr.tsv > ../../js/lexiconForms.js
"""
import re, sys, os, json
from collections import defaultdict

BOOKS = ['Gen', 'Exod', 'Lev', 'Num', 'Deut', 'Josh', 'Judg', 'Ruth', '1Sam', '2Sam', '1Kgs', '2Kgs', '1Chr', '2Chr', 'Ezra', 'Neh', 'Esth', 'Job', 'Ps',
         'Prov', 'Eccl', 'Song', 'Isa', 'Jer', 'Lam', 'Ezek', 'Dan', 'Hos', 'Joel', 'Amos', 'Obad', 'Jonah', 'Mic', 'Nah', 'Hab', 'Zeph', 'Hag', 'Zech', 'Mal']
FINALS = {'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ'}

def normalize(text):
    """Les lettres hébraïques seules, finales ramenées à la lettre ordinaire (comme LexiconCore.normalizeHebrew)."""
    return ''.join(FINALS.get(c, c) for c in text if 'א' <= c <= 'ת')

def main(folder, cand_path, gloss_path):
    words = [l.split('\t')[0] for l in open(gloss_path, encoding='utf-8') if l.startswith('H')]
    wanted = set(words)
    key = {}
    for l in open(cand_path, encoding='utf-8'):
        f = l.rstrip('\n').split('\t')
        if f[0] in wanted:
            key[f[0]] = normalize(f[4])
    forms = defaultdict(set)
    count = defaultdict(int)
    tokens = hit = 0
    for book in BOOKS:
        text = open(os.path.join(folder, 'wlc', book + '.xml'), encoding='utf-8').read()
        for attrs, body in re.findall(r'<w ([^>]*)>(.*?)</w>', text, re.S):
            m = re.search(r'lemma="([^"]+)"', attrs)
            if not m:
                continue
            tokens += 1
            lemma = m.group(1).split('/')
            numeric = [i for i, tok in enumerate(lemma) if re.match(r'^\d+', tok.strip())]
            if not numeric:
                continue
            at = numeric[-1]
            strong = 'H' + re.match(r'^(\d+)', lemma[at].strip()).group(1)
            if strong not in wanted:
                continue
            segments = re.sub(r'<[^>]+>', '', body).split('/')
            form = normalize(''.join(segments[at:] if at < len(segments) else segments[-1:]))
            if not form:
                continue
            hit += 1
            count[(strong, form)] += 1
            if form != key.get(strong):     # la forme du dictionnaire se trouve déjà par son écriture
                forms[strong].add(form)
    out = []
    for strong in words:
        if strong in forms:
            # les formes les plus fréquentes d'abord
            ordered = sorted(forms[strong], key=lambda f: (-count[(strong, f)], f))
            out.append('        %s: %s' % (json.dumps(strong), json.dumps(' '.join(ordered), ensure_ascii=False)))
    header = '''// =========================================================================
// === HISTORIAXE — DICTIONNAIRE HÉBREU : L'INDEX DES FORMES (données) ===
// =========================================================================
// FICHIER GÉNÉRÉ par scripts/lexicon/forms.py : ne pas le modifier à la main (voir scripts/lexicon/README.md).
//
// Pour chaque mot du dictionnaire (numéro de Strong), les formes sous lesquelles il paraît dans le texte hébreu de la Bible (conjugaisons, pluriels,
// états construits, suffixes pronominaux), écrites en consonnes seules, lettres finales ramenées à la lettre ordinaire, séparées par des espaces, la plus
// fréquente d'abord. La forme du dictionnaire elle-même n'y figure pas (la recherche la trouve par son écriture). Les préfixes (« et », « le »,
// « dans »…) en sont retirés : la recherche les retire elle aussi. Source : Open Scriptures Hebrew Bible (morphhb), licence CC BY 4.0.
// Usage : js/lexiconCore.js (recherche d'un mot tel qu'on le lit dans un verset).

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.LexiconForms = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // %d mots du texte examinés ; %d (%.1f %%) rattachés à un mot du dictionnaire.
    var FORMS = {
''' % (tokens, hit, 100 * hit / tokens)
    sys.stdout.write(header + ',\n'.join(out) + '\n    };\n\n    return { FORMS: FORMS };\n}));\n')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
