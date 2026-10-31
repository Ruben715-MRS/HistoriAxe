#!/usr/bin/env python3
"""Dictionnaire hébreu : assemble js/lexiconData.js (étape 2 sur 2, voir README.md).

Entrées : candidats.tsv (la sortie de extract.py) et glosses-fr.tsv (les traductions françaises écrites à la main).
Le fichier de traductions DÉFINIT l'ensemble des mots : un mot absent de ce fichier n'est pas dans le dictionnaire.
Sortie : js/lexiconData.js (sur la sortie standard, ou -o FICHIER).
Usage : python3 build.py candidats.tsv glosses-fr.tsv > ../../js/lexiconData.js
"""
import re, sys, json

POS = {
    'n-m': 'nom m.', 'n-f': 'nom f.', 'n': 'nom', 'n-m n-f': 'nom m. ou f.', 'v': 'verbe', 'v n-m': 'verbe', 'v n-m n-f': 'verbe', 'n-f n-pr-loc': 'nom f.', 'v n-f': 'verbe', 'v a': 'verbe',
    'a': 'adjectif', 'a-m': 'adjectif', 'a-f': 'adjectif', 'a n-m': 'adjectif', 'a n-f': 'adjectif', 'a n-m n-f': 'adjectif',
    'adv': 'adverbe', 'adv a': 'adverbe', 'prep': 'préposition', 'conj': 'conjonction', 'prt': 'particule', 'inj': 'interjection',
    'p': 'pronom', 'pron': 'pronom', 'r': 'pronom relatif', 'd': 'pronom démonstratif', 'i': 'pronom interrogatif', 'dp': 'interjection',
    'np': 'particule', 'x': 'mot', 'n-m adv': 'nom m.', 'n-m a': 'nom m.', 'n-m n-pr-m': 'nom m.',
    'n-pr-m': 'nom propre (personne)', 'n-pr-f': 'nom propre (personne)', 'n-pr': 'nom propre', 'n-pr-loc': 'nom propre (lieu)',
    'n-pr-m n-pr-loc': 'nom propre', 'n-pr-m n-pr-loc n-m': 'nom propre', 'n-m n-pr-m': 'nom m.',
}

# Le Tétragramme ne se transcrit pas : on donne la lecture traditionnelle (celle des voyelles notées).
TR_OVERRIDE = {'H3068': 'adonaï', 'H3069': 'elohim', 'H3389': 'yerouchalaïm'}

# Un même verbe compté sous deux numéros de Strong : pour la Torah, on additionne (sinon הָלַךְ, 85, paraîtrait moins courant que יָלַךְ, 229).
TORAH_MERGE = [('H1980', 'H3212')]

MARKS_DROP = re.compile('[֑-ֽֿ֯׀׃-׆]')
CONS = {'ב': 'v', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v', 'ז': 'z', 'ח': 'ḥ', 'ט': 't', 'י': 'y', 'כ': 'kh', 'ך': 'kh', 'ל': 'l', 'מ': 'm', 'ם': 'm',
        'נ': 'n', 'ן': 'n', 'ס': 's', 'ע': 'ʿ', 'פ': 'f', 'ף': 'f', 'צ': 'ts', 'ץ': 'ts', 'ק': 'q', 'ר': 'r', 'ש': 'ch', 'ת': 't', 'א': ''}
HARD = {'ב': 'b', 'כ': 'k', 'פ': 'p'}
VOWELS = {'ֱ': 'e', 'ֲ': 'a', 'ֳ': 'o', 'ִ': 'i', 'ֵ': 'é', 'ֶ': 'e', 'ַ': 'a', 'ָ': 'a',
          'ֹ': 'o', 'ֺ': 'o', 'ֻ': 'ou', 'ׇ': 'o'}

def translit(he):
    """Transcription simplifiée, à la française (ch = ש, kh = כ, ḥ = ח, ʿ = ע). Approximative : à relire."""
    s = MARKS_DROP.sub('', he)
    # Découpe en lettres suivies de leurs signes.
    units = []
    for ch in s:
        if 'א' <= ch <= 'ת':
            units.append([ch, set()])
        elif units and ('ְ' <= ch <= 'ׇ'):
            units[-1][1].add(ch)
    out = []
    n = len(units)
    prev_vowel = None
    for i, (c, marks) in enumerate(units):
        vow = [VOWELS[m] for m in marks if m in VOWELS]
        raw = [m for m in marks if m in VOWELS]
        dagesh = 'ּ' in marks
        last = i == n - 1
        if c == 'ש' and 'ׂ' in marks:
            cons = 's'
        else:
            cons = CONS[c]
            if c in HARD and dagesh:
                cons = HARD[c]
            if c == 'פ' and dagesh:
                cons = 'p'
        v = vow[0] if vow else ''
        if i == 0 and '\u05B0' in marks and not vow:
            v = 'e'                        # shéva initial : « yerouchalim », « gevoul »
        if c == 'ו' and not vow:
            if 'ֹ' in marks or 'ֺ' in marks:
                v = 'o'
            if dagesh and i > 0:  # shuruq : « ou »
                out.append('ou'); prev_vowel = 'ou'; continue
            if prev_vowel == 'o':  # holam male porté par la lettre précédente
                prev_vowel = None; continue
        if c == 'ו' and 'ֹ' in marks:
            out.append('o'); prev_vowel = 'o'; continue
        if c == 'י' and not vow and prev_vowel in ('i', 'é', 'e'):
            prev_vowel = None; continue   # yod muet après i / é / e
        if c == 'ה' and last and not vow and not dagesh and prev_vowel:
            continue                       # he final muet
        if c == 'א' and not vow:
            continue                       # alef muet
        if c in 'חע' and last and v == 'a' and prev_vowel in ('ou', 'o', 'i', 'é'):
            out.append('a' + cons); prev_vowel = None; continue   # patah furtif : « rouaḥ »
        out.append(cons + v)
        prev_vowel = v or None
    t = ''.join(out)
    t = re.sub(r'(.)\1{2,}', r'\1\1', t)
    return t or 'x'

def main(cand_path, gloss_path):
    cands = {}
    for l in open(cand_path, encoding='utf-8'):
        f = l.rstrip('\n').split('\t')
        cands[f[0]] = f
    gl = {}
    order = []
    for l in open(gloss_path, encoding='utf-8'):
        if l.startswith('#') or not l.strip():
            continue
        f = l.rstrip('\n').split('\t')
        gl[f[0]] = f
        order.append(f[0])
    torah = {n: int(c[8]) for n, c in cands.items() if len(c) > 8}
    for a, b in TORAH_MERGE:
        torah[a] = torah[b] = torah.get(a, 0) + torah.get(b, 0)
    rows = []
    for n in order:
        c = cands[n]
        g = gl[n]
        strong, occ, ref, code, he, auto_root = n, int(c[1]), c[2], c[3], c[4], c[5]
        fr = [x.strip() for x in g[1].split(';') if x.strip()]
        root = auto_root if len(g) < 3 or g[2] == '' else (None if g[2] == '-' else g[2])
        pos = g[3] if len(g) > 3 and g[3] else POS.get(code, 'mot')
        note = g[4] if len(g) > 4 and g[4] else None
        # Le signe « ? » à la place de la remarque (ou en 6e colonne) marque une traduction dont l'auteur n'est pas sûr : « à vérifier ».
        doubt = note == '?' or (len(g) > 5 and g[5] == '?')
        if note == '?':
            note = None
        entry = [he, TR_OVERRIDE.get(n) or translit(he), pos, fr, root or None, ref, note, strong, occ, torah.get(n, 0)]
        if doubt:
            entry.append(True)
        rows.append((occ, entry))
    rows.sort(key=lambda r: -r[0])
    out = []
    for _, e in rows:
        out.append('        ' + json.dumps(e, ensure_ascii=False))
    header = open(__file__.replace('build.py', 'lexiconData.header.js'), encoding='utf-8').read()
    sys.stdout.write(header + '    var ENTRIES = [\n' + ',\n'.join(out) + '\n    ];\n\n    return { ENTRIES: ENTRIES };\n});\n')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
