#!/usr/bin/env python3
"""Dictionnaire français – araméen (Guémara) : assemble js/gemaraData.js à partir de entries.tsv (voir README.md).

Contrairement au dictionnaire hébreu, il n'y a pas de source lemmatisée libre : entries.tsv est écrit à la main et DÉFINIT l'ensemble des mots.
Le script valide chaque ligne (champs, catégorie, palier, transcription) et refuse tout le lot à la première erreur.
Usage : python3 -I scripts/gemara/build.py scripts/gemara/entries.tsv > js/gemaraData.js
"""
import json
import re
import sys

CATEGORIES = ['question', 'reponse', 'connecteur', 'source', 'raisonnement', 'droit']
ORIGINS = ['araméen', 'hébreu', 'commun']
TIERS = [1, 2, 3]
HEBREW = re.compile('[א-ת]')
TRANSLIT = re.compile(r"^[a-zéïḥʿ' -]+$")
CONSONANTS = re.compile('^[א-ת]+$')


def fail(n, message):
    sys.exit('entries.tsv, ligne %d : %s' % (n, message))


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


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    entries = parse(sys.argv[1])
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
        '',
        '(function (root, factory) {',
        "    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();",
        '    else root.GemaraData = factory();',
        "})(typeof self !== 'undefined' ? self : this, function () {",
        "    'use strict';",
        '',
        '    var CATEGORIES = %s;' % json.dumps(CATEGORIES),
        '',
        '    var ENTRIES = [',
    ]
    out.append(',\n'.join('        ' + json.dumps(e, ensure_ascii=False) for e in entries))
    out += [
        '    ];',
        '',
        '    return { CATEGORIES: CATEGORIES, ENTRIES: ENTRIES };',
        '});',
        '',
    ]
    sys.stdout.write('\n'.join(out))


main()
