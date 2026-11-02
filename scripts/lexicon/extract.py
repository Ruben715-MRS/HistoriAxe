#!/usr/bin/env python3
"""Dictionnaire hébreu : extrait les mots les plus fréquents de la Bible hébraïque (étape 1 sur 2, voir README.md).

Entrée : un dossier contenant
  wlc/*.xml          — les 39 livres de l'Open Scriptures Hebrew Bible (morphhb, CC BY 4.0), lemmatisés par numéro de Strong
  HebrewStrong.xml   — le lexique de Strong (Open Scriptures Hebrew Lexicon ; Strong 1890, domaine public)
Sortie (sur la sortie standard, une ligne par mot, séparée par des tabulations) :
  strong, fréquence, première référence, catégorie Strong, mot vocalisé, racine déduite, définition anglaise, étymologie Strong, fréquence dans la Torah
(la Torah : la Genèse, l'Exode, le Lévitique, les Nombres et le Deutéronome ; la dernière colonne a été ajoutée à la fin pour ne rien décaler)
Les mots araméens sont exclus. Les noms propres sont conservés (catégorie « n-pr… ») : le choix se fait à l'étape suivante.
Usage : python3 extract.py DOSSIER > candidats.tsv
"""
import re, sys, os, glob
from collections import Counter

BOOKS = {  # identifiant OSIS → nom français (celui des références du dictionnaire)
    'Gen': 'Genèse', 'Exod': 'Exode', 'Lev': 'Lévitique', 'Num': 'Nombres', 'Deut': 'Deutéronome', 'Josh': 'Josué', 'Judg': 'Juges',
    'Ruth': 'Ruth', '1Sam': '1 Samuel', '2Sam': '2 Samuel', '1Kgs': '1 Rois', '2Kgs': '2 Rois', '1Chr': '1 Chroniques',
    '2Chr': '2 Chroniques', 'Ezra': 'Esdras', 'Neh': 'Néhémie', 'Esth': 'Esther', 'Job': 'Job', 'Ps': 'Psaumes', 'Prov': 'Proverbes',
    'Eccl': 'Ecclésiaste', 'Song': 'Cantique', 'Isa': 'Isaïe', 'Jer': 'Jérémie', 'Lam': 'Lamentations', 'Ezek': 'Ézéchiel',
    'Dan': 'Daniel', 'Hos': 'Osée', 'Joel': 'Joël', 'Amos': 'Amos', 'Obad': 'Abdias', 'Jonah': 'Jonas', 'Mic': 'Michée',
    'Nah': 'Nahoum', 'Hab': 'Habacuc', 'Zeph': 'Sophonie', 'Hag': 'Aggée', 'Zech': 'Zacharie', 'Mal': 'Malachie'}
ORDER = list(BOOKS)

def consonants(s):
    s = re.sub(r'[֑-ׇ]', '', s)
    return ''.join(c for c in s if 'א' <= c <= 'ת')

TORAH = ['Gen', 'Exod', 'Lev', 'Num', 'Deut']

def main(folder):
    count, first, torah = Counter(), {}, Counter()
    for book in ORDER:
        path = os.path.join(folder, 'wlc', book + '.xml')
        verse = None
        for line in open(path, encoding='utf-8'):
            m = re.search(r'<verse osisID="([^"]+)"', line)
            if m:
                parts = m.group(1).split('.')
                verse = '%s %s:%s' % (BOOKS[parts[0]], parts[1], parts[2])
            for w in re.finditer(r'<w [^>]*lemma="([^"]+)"', line):
                for token in w.group(1).split('/'):
                    m2 = re.match(r'^(\d+)', token.strip())
                    if m2:
                        n = 'H' + m2.group(1)
                        count[n] += 1
                        if book in TORAH:
                            torah[n] += 1
                        first.setdefault(n, verse)
    xml = open(os.path.join(folder, 'HebrewStrong.xml'), encoding='utf-8').read()
    entries = {}
    for m in re.finditer(r'<entry id="(H\d+)">(.*?)</entry>', xml, re.S):
        body = m.group(2)
        w = re.search(r'<w pos="([^"]*)"[^>]*xml:lang="([^"]*)"[^>]*>([^<]*)</w>', body)
        if not w:
            continue
        src = re.search(r'<source>(.*?)</source>', body, re.S)
        mean = re.search(r'<meaning>(.*?)</meaning>', body, re.S)
        entries[m.group(1)] = {
            'pos': w.group(1), 'lang': w.group(2), 'he': w.group(3).strip(),
            'src': src.group(1) if src else '', 'mean': mean.group(1) if mean else ''}

    def clean(s):
        return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s)).strip()

    def root_of(n, depth=0):
        """La racine à trois lettres : celle du verbe d'où vient le mot (en suivant l'étymologie de Strong), sinon rien."""
        e = entries.get(n)
        if not e or depth > 3:
            return ''
        # Particules, prépositions, pronoms, noms propres… : pas de racine (le lien avec un verbe serait fortuit).
        if not re.match(r'^(v|n|n-m|n-f|a|a-m|a-f|n-m n-f|v n-m|a n-m)$', e['pos']):
            return ''
        c = consonants(e['he'])
        if e['pos'] == 'v' and 'primitive root' in e['src'] and len(c) == 3:
            return c
        ref = re.search(r'<w src="(H\d+)"', e['src'])
        if ref and ref.group(1) != n and ('from' in e['src'] or 'prolonged' in e['src'] or 'by' in e['src']):
            return root_of(ref.group(1), depth + 1)
        return ''

    for n, k in count.most_common():
        e = entries.get(n)
        if not e or e['lang'] not in ('heb', 'x-pn'):
            continue
        print('\t'.join([n, str(k), first[n], e['pos'], e['he'], root_of(n), clean(e['mean']), clean(e['src']), str(torah[n])]))

if __name__ == '__main__':
    main(sys.argv[1])
