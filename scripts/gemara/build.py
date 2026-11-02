#!/usr/bin/env python3
"""Dictionnaire français – araméen (Guémara) : assemble js/gemaraData.js à partir de entries.tsv (les mots) et abbreviations.tsv (les sigles) (voir README.md).

Contrairement au dictionnaire hébreu, il n'y a pas de source lemmatisée libre : ces deux fichiers sont écrits à la main et DÉFINISSENT l'ensemble des entrées.
Le script valide chaque ligne (champs, catégorie, palier, transcription, lien d'un sigle vers un mot) et refuse tout le lot à la première erreur.
Usage : python3 -I scripts/gemara/build.py scripts/gemara/entries.tsv scripts/gemara/abbreviations.tsv > js/gemaraData.js
"""
import json
import re
import sys

CATEGORIES = ['question', 'reponse', 'connecteur', 'source', 'raisonnement', 'droit']
ABBR_CATEGORIES = ['question', 'raisonnement', 'source', 'texte', 'droit']
ORIGINS = ['araméen', 'hébreu', 'commun']
TIERS = [1, 2, 3]
HEBREW = re.compile('[א-ת]')
TRANSLIT = re.compile(r"^[a-zéïḥʿ' -]+$")
CONSONANTS = re.compile('^[א-ת]+$')


def fail(n, message, name='entries.tsv'):
    sys.exit('%s, ligne %d : %s' % (name, n, message))


def parse(path):
    entries = []
    seen = set()
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line.strip() or line.startswith('#'):
                continue
            cols = line.split('\t')
            if len(cols) != 10:
                fail(n, '%d champs au lieu de 10' % len(cols))
            he, tr, cat, fr, root, origin, forms, heb, tier, note = [c.strip() for c in cols]
            if not HEBREW.search(he):
                fail(n, 'mot sans lettre hébraïque')
            if he in seen:
                fail(n, 'doublon : ' + he)
            seen.add(he)
            if not TRANSLIT.match(tr):
                fail(n, 'transcription « %s »' % tr)
            if cat not in CATEGORIES:
                fail(n, 'catégorie inconnue « %s »' % cat)
            glosses = [g.strip() for g in fr.split(';') if g.strip()]
            if not glosses:
                fail(n, 'aucune traduction')
            if root != '-' and not (len(root) == 3 and CONSONANTS.match(root)):
                fail(n, 'racine « %s » : trois lettres ou « - »' % root)
            if origin not in ORIGINS:
                fail(n, 'origine inconnue « %s »' % origin)
            form_list = forms.split() if forms else []
            for form in form_list:
                if not CONSONANTS.match(form):
                    fail(n, 'forme « %s » : consonnes seules' % form)
            if heb and not CONSONANTS.match(heb):
                fail(n, 'équivalent hébreu « %s » : consonnes seules' % heb)
            if not tier.isdigit() or int(tier) not in TIERS:
                fail(n, 'palier « %s »' % tier)
            entries.append([he, tr, cat, glosses, None if root == '-' else root, origin, note or None, ' '.join(form_list), heb or None, int(tier)])
    return entries


SIGLE = re.compile('^[א-ת]+[״׳"\']?[א-ת]*[׳\']?$')


def key_of(text):
    """Les lettres hébraïques seules (sans voyelles ni ponctuation), lettres finales ramenées à la forme ordinaire."""
    finals = {'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ'}
    return ''.join(finals.get(c, c) for c in text if 'א' <= c <= 'ת')


def parse_abbreviations(path, word_keys):
    name = 'abbreviations.tsv'
    out = []
    seen = set()
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line.strip() or line.startswith('#'):
                continue
            cols = line.split('\t')
            if len(cols) != 7:
                fail(n, '%d champs au lieu de 7' % len(cols), name)
            sigle, full, tr, fr, cat, word, note = [c.strip() for c in cols]
            if not HEBREW.search(sigle) or not any(m in sigle for m in '״׳"\''):
                fail(n, 'sigle « %s » : lettres hébraïques et guillemet (״) ou apostrophe (׳)' % sigle, name)
            k = key_of(sigle)
            if len(k) < 2 or k in seen:
                fail(n, 'sigle « %s » : trop court ou en double' % sigle, name)
            seen.add(k)
            if not HEBREW.search(full):
                fail(n, 'développé sans lettre hébraïque', name)
            if not TRANSLIT.match(tr):
                fail(n, 'transcription « %s »' % tr, name)
            glosses = [g.strip() for g in fr.split(';') if g.strip()]
            if not glosses:
                fail(n, 'aucune traduction', name)
            if cat not in ABBR_CATEGORIES:
                fail(n, 'catégorie inconnue « %s »' % cat, name)
            word = key_of(word)
            if word and word not in word_keys:
                fail(n, 'mot lié « %s » : absent de entries.tsv' % word, name)
            out.append([sigle, full, tr, glosses, cat, word or None, note or None])
    return out


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    entries = parse(sys.argv[1])
    abbreviations = parse_abbreviations(sys.argv[2], set(key_of(e[0]) for e in entries))
    out = [
        '// =========================================================================',
        '// === HISTORIAXE — DICTIONNAIRE FRANÇAIS – ARAMÉEN (GUÉMARA) (données) ===',
        '// =========================================================================',
        '// FICHIER GÉNÉRÉ par scripts/gemara/build.py : ne pas le modifier à la main. Les mots se corrigent dans scripts/gemara/entries.tsv,',
        '// puis on relance l\'assemblage (voir scripts/gemara/README.md).',
        '//',
        '// Chaque entrée : [mot vocalisé, transcription, catégorie, traductions (la première est la principale), racine à trois lettres ou null,',
        '//    origine (araméen, hébreu ou commun), remarque ou null, formes écrites (consonnes seules, séparées par des espaces),',
        '//    équivalent hébreu (consonnes seules) ou null, palier (1 essentiel, 2 courant, 3 spécialisé)]',
        '// Chaque abréviation : [sigle, développé vocalisé, transcription, traductions (la première est la principale), catégorie,',
        '//    mot lié (consonnes du mot de ENTRIES, sans espace) ou null, remarque ou null]',
        '',
        '(function (root, factory) {',
        "    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();",
        '    else root.GemaraData = factory();',
        "})(typeof self !== 'undefined' ? self : this, function () {",
        "    'use strict';",
        '',
        '    var CATEGORIES = %s;' % json.dumps(CATEGORIES),
        '    var ABBR_CATEGORIES = %s;' % json.dumps(ABBR_CATEGORIES),
        '',
        '    var ENTRIES = [',
    ]
    out.append(',\n'.join('        ' + json.dumps(e, ensure_ascii=False) for e in entries))
    out += [
        '    ];',
        '',
        '    var ABBREVIATIONS = [',
        ',\n'.join('        ' + json.dumps(a, ensure_ascii=False) for a in abbreviations),
        '    ];',
        '',
        '    return { CATEGORIES: CATEGORIES, ABBR_CATEGORIES: ABBR_CATEGORIES, ENTRIES: ENTRIES, ABBREVIATIONS: ABBREVIATIONS };',
        '});',
        '',
    ]
    sys.stdout.write('\n'.join(out))


main()
