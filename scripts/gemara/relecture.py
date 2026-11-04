#!/usr/bin/env python3
"""Prépare la liste de relecture des remarques du dictionnaire araméen (RELECTURE.md).

Usage : python3 -I scripts/gemara/relecture.py > scripts/gemara/RELECTURE.md

Chaque remarque est classée selon ce qu'elle affirme, c'est-à-dire selon ce qu'il faut aller vérifier :
  A  une référence au Talmud (« Soukka 1:1 », « Roch Hachana 16b ») ou un avis attribué à un sage ou à une école : à comparer à l'édition ;
  B  un verset de la Bible ou un renvoi à un chapitre : se vérifie vite ;
  C  ni référence ni attribution : une définition, à relire pour le sens seulement.
"""
import re
import sys
from collections import OrderedDict

HERE = __file__.rsplit('/', 1)[0]
BIBLE = ('Genèse', 'Exode', 'Lévitique', 'Nombres', 'Deutéronome', 'Josué', 'Juges', 'Samuel', 'Rois', 'Isaïe', 'Jérémie',
         'Ézéchiel', 'Osée', 'Joël', 'Amos', 'Michée', 'Psaumes', 'Proverbes', 'Job', 'Esther', 'Daniel', 'Néhémie', 'Chroniques', 'Ruth')
TRAITES = ('Berakhot', 'Chabbat', 'Pessahim', 'Bava Metsia', 'Sanhédrin', 'Bava Batra', 'Guittin', 'Ketoubot', 'Yoma', 'Taanit', 'Soukka',
           'Baba Kama', 'Bava Kama', 'Roch Hachana', 'Moed Katan', 'Yevamot', 'Michna', 'Guémara', 'Makkot', 'Nazir', 'Kiddouchin', 'Eroubin')
SAGES = re.compile(r'\b(Rabbi|Rabban|Rava|Rav|Abayé|Chammaï|Hillel|Chemouel|Rachi|Maïmonide|Ravina|Yehouda Hanassi)\b')
ATTRIB = re.compile(r'\b(selon|d’après|d\'après|avis|dispute|discute|rapporte|attribu|dit que|dit :)', re.I)

LABELS = OrderedDict([
    ('question', 'Poser une question'), ('reponse', 'Répondre'), ('connecteur', 'Relier les idées'), ('source', 'Citer une source'),
    ('raisonnement', 'Raisonner'), ('droit', 'Droit'), ('verbe', 'Verbes courants'), ('monde', 'Personnes, famille, temps, nombres'),
    ('quotidien', 'Vie quotidienne'), ('priere', 'Berakhot (prière et bénédictions)'), ('chabbat', 'Chabbat'), ('pessah', 'Pessahim'),
    ('metsia', 'Bava Metsia'), ('sanhedrin', 'Sanhédrin'), ('batra', 'Bava Batra'), ('guittin', 'Guittin'), ('ketoubot', 'Ketoubot'),
    ('yoma', 'Yoma'), ('taanit', 'Taanit'), ('soukka', 'Soukka'), ('kama', 'Baba Kama'), ('rosh', 'Roch Hachana'),
    ('moed', 'Moed Katan'), ('yevamot', 'Yevamot'), ('avodazara', 'Avoda Zara (idolâtrie, rapports avec les nations)'), ('kodachim', 'Kodachim (sacrifices, abattage, Temple)'), ('taharot', 'Taharot (pureté et impureté)'), ('zeraim', 'Zeraïm (agriculture, dîmes, Terre d\'Israël)'),
])


def refs(text):
    """Les renvois qu'on peut vérifier dans le texte : (talmudiques, bibliques, chapitres)."""
    talmud, bible, chap = [], [], []
    for m in re.finditer(r'((?:[A-ZÉ][\wéèïî’\']+ ?){1,2}) (\d+(?:[:\-–,.]\d+)*[ab]?(?:[\-–]\d+[ab]?)*|\d+[ab](?:-[ab])?)', text):
        name = m.group(1).strip()
        ref = name + ' ' + m.group(2)
        if any(name.startswith(b) for b in BIBLE):
            bible.append(ref)
        else:
            talmud.append(ref)
    for m in re.finditer(r'(chapitres? \d+(?: et \d+)?|chapitre|derniers chapitres|premiers chapitres)', text):
        chap.append(m.group(1))
    return talmud, bible, chap


def classify(text):
    talmud, bible, chap = refs(text)
    attributed = bool(SAGES.search(text)) or bool(ATTRIB.search(text))
    if talmud or (attributed and SAGES.search(text)):
        return 'A', talmud + bible
    if bible or chap or attributed:
        return 'B', bible + chap
    return 'C', []


def esc(text):
    return text.replace('|', '/').replace('\n', ' ').strip()


def read(path):
    out = []
    for line in open(HERE + '/' + path, encoding='utf8'):
        if line.startswith('#') or not line.strip():
            continue
        out.append(line.rstrip('\n').split('\t'))
    return out


def main():
    entries = read('entries.tsv')
    sages = read('sages.tsv')
    abbrs = read('abbreviations.tsv')
    conjs = read('conjugations.tsv')
    sections = OrderedDict((k, []) for k in LABELS)
    for f in entries:
        note = f[9].strip() if len(f) > 9 else ''
        prio, rs = classify(note) if note else ('-', [])
        sections[f[2]].append((prio, f[0], f[3].split(';')[0].strip(), note, rs))
    sage_rows = [(classify(f[8])[0], f[0], f[2], f[5], f[8]) for f in sages]
    abbr_rows = []
    for f in abbrs:
        note = f[6].strip() if len(f) > 6 else ''
        abbr_rows.append((classify(note)[0] if note else '-', f[0], f[1] or f[7], note))

    total = {'A': 0, 'B': 0, 'C': 0, '-': 0}
    total['A'] += len(conjs)
    for rows in sections.values():
        for r in rows:
            total[r[0]] += 1
    for r in sage_rows:
        total[r[0]] += 1
    for r in abbr_rows:
        total[r[0]] += 1

    p = sys.stdout.write
    p('# Relecture des remarques du dictionnaire araméen\n\n')
    p('Ce document est produit par `scripts/gemara/relecture.py` à partir des fichiers de données. Le relancer après chaque lot le met à jour.\n\n')
    p('## Comment relire\n\n')
    p('Les remarques ont été écrites de mémoire, sans édition du Talmud sous les yeux. Chacune est classée selon ce qu\'elle affirme :\n\n')
    p('- **A, à vérifier d\'abord** : elle cite un passage du Talmud (traité, chapitre et mishna, ou page) ou attribue un avis à un sage ou à une école. Il faut comparer à l\'édition : le renvoi est-il exact, l\'avis est-il bien celui de cette personne ?\n')
    p('- **B, vérification rapide** : elle cite un verset de la Bible ou renvoie à un chapitre entier.\n')
    p('- **C, relecture de sens** : une simple définition, sans référence ni attribution.\n\n')
    p('Pour chaque remarque, dites-moi : « exact », « à corriger : … », ou « à supprimer ». Je modifie alors les fichiers de données et je republie.\n\n')
    p(f'**Total : {total["A"]} remarques en A, {total["B"]} en B, {total["C"]} en C**, plus {total["-"]} lignes sans remarque.\n\n')
    p('## Vue d\'ensemble\n\n| Section | A | B | C | Sans remarque |\n|---|---:|---:|---:|---:|\n')
    for k, rows in sections.items():
        n = {x: sum(1 for r in rows if r[0] == x) for x in 'ABC-'}
        p(f'| {LABELS[k]} | {n["A"]} | {n["B"]} | {n["C"]} | {n["-"]} |\n')
    n = {x: sum(1 for r in sage_rows if r[0] == x) for x in 'ABC'}
    p(f'| Sages (biographies) | {n["A"]} | {n["B"]} | {n["C"]} | 0 |\n')
    n = {x: sum(1 for r in abbr_rows if r[0] == x) for x in 'ABC-'}
    p(f'| Abréviations | {n["A"]} | {n["B"]} | {n["C"]} | {n["-"]} |\n\n')

    p('## Ordre conseillé\n\n')
    p('1. Les **sages** : une erreur de date, de maître ou de disciple se répète dans plusieurs fiches et dans le jeu.\n')
    p('2. Les remarques **A des lots récents** (Soukka, Baba Kama, Roch Hachana, Moed Katan, Yevamot), dont les références de mishna sont les moins sûres.\n')
    p('3. Les remarques A des autres traités, puis les B et les C.\n\n')

    def table(rows, head):
        p('| ' + ' | '.join(head) + ' |\n|' + '---|' * len(head) + '\n')
        for r in rows:
            p('| ' + ' | '.join(esc(c) for c in r) + ' |\n')
        p('\n')

    order = {'A': 0, 'B': 1, 'C': 2, '-': 3}
    p('## Sages\n\n')
    table([(r[0], r[1], r[2], r[3], r[4]) for r in sorted(sage_rows, key=lambda r: order[r[0]])], ['Prio', 'Nom', 'Français', 'Période', 'Biographie'])
    p('## Grilles de conjugaison\n\n')
    p('Écrites de mémoire, en consonnes seules, **toutes à vérifier** (priorité A) : chaque case est-elle bien attestée et à la bonne personne ? Les cases vides sont celles que je n\'ai pas jugées assez sûres.\n\n')
    table([('A', f[0]) + tuple(c if c != '-' else '' for c in f[1:]) for f in conjs],
          ['Prio', 'Verbe', 'il', 'ils', 'tu', 'je', 'nous', 'part. m', 'part. f', 'part. pl', 'futur', 'souhait', 'impératif', 'infinitif'])
    p('## Abréviations\n\n')
    table(sorted(abbr_rows, key=lambda r: order[r[0]]), ['Prio', 'Sigle', 'Sens', 'Remarque'])
    for k, rows in sections.items():
        rows = [r for r in rows if r[0] != '-']
        if not rows:
            continue
        p(f'## {LABELS[k]}\n\n')
        table([(r[0], r[1], r[2], r[3], ', '.join(r[4])) for r in sorted(rows, key=lambda r: order[r[0]])],
              ['Prio', 'Mot', 'Traduction', 'Remarque', 'Renvois à vérifier'])


main()
