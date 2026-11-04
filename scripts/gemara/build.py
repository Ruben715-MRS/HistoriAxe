#!/usr/bin/env python3
"""Dictionnaire français – araméen (Guémara) : assemble js/gemaraData.js à partir de entries.tsv (les mots) , abbreviations.tsv (les sigles) et sages.tsv (les sages) (voir README.md).

Contrairement au dictionnaire hébreu, il n'y a pas de source lemmatisée libre : ces deux fichiers sont écrits à la main et DÉFINISSENT l'ensemble des entrées.
Le script valide chaque ligne (champs, catégorie, palier, transcription, lien d'un sigle vers un mot) et refuse tout le lot à la première erreur.
Un cinquième fichier facultatif, conjugations.tsv, donne les grilles de conjugaison de quelques verbes.
Usage : python3 -I scripts/gemara/build.py scripts/gemara/entries.tsv scripts/gemara/abbreviations.tsv scripts/gemara/sages.tsv [scripts/gemara/conjugations.tsv] > js/gemaraData.js
"""
import json
import re
import sys

CATEGORIES = ['question', 'reponse', 'connecteur', 'source', 'raisonnement', 'droit', 'verbe', 'monde', 'quotidien', 'priere', 'chabbat', 'pessah', 'metsia', 'sanhedrin', 'batra', 'guittin', 'ketoubot', 'yoma', 'taanit', 'soukka', 'kama', 'rosh', 'moed', 'yevamot', 'zeraim', 'avodazara', 'kodachim', 'taharot']
# Les catégories propres à un traité : le filtre les range sous « Par traité », à part de celles qui servent partout (« Par fonction »).
# Un nouveau traité s'ajoute ici et dans CATEGORIES.
TREATISE_CATEGORIES = ['priere', 'chabbat', 'pessah', 'metsia', 'sanhedrin', 'batra', 'guittin', 'ketoubot', 'yoma', 'taanit', 'soukka', 'kama', 'rosh', 'moed', 'yevamot', 'avodazara']
# Les catégories qui ne sont pas un traité mais un thème transversal (l'agriculture et la Terre d'Israël : Zeraïm ; les sacrifices et le Temple : Kodachim ; la pureté et l'impureté : Taharot) : le filtre les range sous « Par thème ».
THEME_CATEGORIES = ['zeraim', 'kodachim', 'taharot']
ABBR_CATEGORIES = ['question', 'raisonnement', 'source', 'texte', 'droit', 'sages']
SAGE_GROUPS = ['zougot', 'tannaim', 'amoraim_israel', 'amoraim_babylonie']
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


def parse_abbreviations(path, word_keys, sages):
    name = 'abbreviations.tsv'
    out = []
    seen = set()
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line.strip() or line.startswith('#'):
                continue
            cols = line.split('\t')
            if len(cols) != 8:
                fail(n, '%d champs au lieu de 8' % len(cols), name)
            sigle, full, tr, fr, cat, word, note, who = [c.strip() for c in cols]
            names = [x.strip() for x in who.split(';') if x.strip()]
            if cat == 'sages':
                # Un sigle de sage : développé, transcription et traductions viennent des fiches ; chaque sage cité doit exister et avoir les initiales du sigle.
                if not names:
                    fail(n, 'catégorie « sages » : aucun sage cité', name)
                if full or tr or fr or word:
                    fail(n, 'sigle de sage : développé, transcription, traductions et mot lié se laissent vides (ils viennent de sages.tsv)', name)
                found = []
                for nm in names:
                    hit = next((x for x in sages if x[2] == nm), None)
                    if not hit:
                        fail(n, 'sage « %s » : pas de fiche dans sages.tsv' % nm, name)
                    initials = ''.join(key_of(w)[:1] for w in re.split('[\\s־]+', hit[0]) if key_of(w))
                    if not initials.startswith(key_of(sigle)):
                        fail(n, 'sigle « %s » : pas fait des initiales de « %s » (%s)' % (sigle, nm, initials), name)
                    found.append(hit)
                full = ' / '.join(h[0] for h in found)
                tr = ' ou '.join(h[1] for h in found)
                fr = '; '.join(names)
            elif names:
                fail(n, 'sages cités pour une catégorie autre que « sages »', name)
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
            out.append([sigle, full, tr, glosses, cat, word or None, note or None, names])
    return out


def parse_sages(path):
    name_file = 'sages.tsv'
    rows = []
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line.strip() or line.startswith('#'):
                continue
            cols = line.split('\t')
            if len(cols) != 10:
                fail(n, '%d champs au lieu de 10' % len(cols), name_file)
            he, tr, name, aliases, grp, period, masters, disciples, bio, fame = [c.strip() for c in cols]
            if not HEBREW.search(he):
                fail(n, 'nom sans lettre hébraïque', name_file)
            if not TRANSLIT.match(tr):
                fail(n, 'transcription « %s »' % tr, name_file)
            if not name:
                fail(n, 'nom français manquant', name_file)
            if grp not in SAGE_GROUPS:
                fail(n, 'groupe inconnu « %s »' % grp, name_file)
            if not period or not bio:
                fail(n, 'période et biographie obligatoires', name_file)
            if not fame.isdigit() or int(fame) not in (1, 2, 3):
                fail(n, 'renommée « %s » (1 à 3)' % fame, name_file)
            for text in (name, aliases, period, masters, disciples, bio):
                if re.search('[\u0400-\u04FF]', text):
                    fail(n, 'lettre cyrillique égarée dans « %s »' % text[:40], name_file)
            rows.append((n, [he, tr, name, [a.strip() for a in aliases.split(';') if a.strip()], grp, period,
                             [m.strip() for m in masters.split(';') if m.strip()], [d.strip() for d in disciples.split(';') if d.strip()], bio, int(fame)]))
    names = [r[1][2] for r in rows]
    for n, r in rows:
        if names.count(r[2]) > 1:
            fail(n, 'nom en double : ' + r[2], name_file)
        # Un maître ou un disciple est le nom d'un autre sage du fichier, ou porte un « ~ » (il n'a pas de fiche).
        for idx in (6, 7):
            cleaned = []
            for who in r[idx]:
                if who.startswith('~'):
                    cleaned.append(who[1:].strip())
                elif who in names and who != r[2]:
                    cleaned.append(who)
                else:
                    fail(n, '« %s » : pas de fiche à ce nom (ajouter « ~ » devant s\'il n\'en a pas)' % who, name_file)
            r[idx] = cleaned
    return [r for _, r in rows]


for _c in TREATISE_CATEGORIES + THEME_CATEGORIES:
    if _c not in CATEGORIES:
        sys.exit('TREATISE_CATEGORIES : « %s » n\'est pas dans CATEGORIES' % _c)


CONJ_CELLS = 12


def parse_conjugations(path, verbs):
    """Les grilles : [verbe, [12 cases : passé il, ils, tu, je, nous ; participe m, f, pl ; futur, jussif, impératif, infinitif]], une case vide valant null."""
    out = []
    seen = set()
    name = 'conjugations.tsv'
    with open(path, encoding='utf-8') as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip('\n')
            if not line.strip() or line.startswith('#'):
                continue
            cols = [c.strip() for c in line.split('\t')]
            if len(cols) != CONJ_CELLS + 1:
                fail(n, '%d champs au lieu de %d' % (len(cols), CONJ_CELLS + 1), name)
            he, cells = cols[0], cols[1:]
            if he in seen:
                fail(n, 'doublon : ' + he, name)
            seen.add(he)
            if he not in verbs:
                fail(n, 'le verbe « %s » n\'est pas une entrée de entries.tsv' % he, name)
            for c in cells:
                if c != '-' and not CONSONANTS.match(c):
                    fail(n, 'case « %s » : consonnes seules, ou « - »' % c, name)
            if sum(1 for c in cells if c != '-') < 5:
                fail(n, 'moins de cinq formes : une grille doit en valoir la peine', name)
            out.append([he, [None if c == '-' else c for c in cells]])
    return out


def main():
    if len(sys.argv) not in (4, 5):
        sys.exit(__doc__)
    entries = parse(sys.argv[1])
    sages = parse_sages(sys.argv[3])
    abbreviations = parse_abbreviations(sys.argv[2], set(key_of(e[0]) for e in entries), sages)
    conjugations = parse_conjugations(sys.argv[4], set(e[0] for e in entries)) if len(sys.argv) == 5 else []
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
        '//    mot lié (consonnes du mot de ENTRIES, sans espace) ou null, remarque ou null, sages désignés (noms français : plusieurs = sigle ambigu)]',
        '// Chaque grille de conjugaison : [verbe vocalisé (celui d\'une entrée), [12 cases en consonnes seules ou null : passé il, ils, tu, je, nous ;',
        '//    participe masculin, féminin, pluriel ; futur, jussif, impératif, infinitif]]',
        '// Chaque sage : [nom hébreu vocalisé, transcription, nom français usuel (unique), autres graphies, groupe, période (approximative),',
        '//    maîtres, disciples (noms français : ceux d\'un autre sage du fichier deviennent des liens), biographie, renommée (1 à 3)]',
        '',
        '(function (root, factory) {',
        "    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();",
        '    else root.GemaraData = factory();',
        "})(typeof self !== 'undefined' ? self : this, function () {",
        "    'use strict';",
        '',
        '    var CATEGORIES = %s;' % json.dumps(CATEGORIES),
        '    var TREATISE_CATEGORIES = %s;' % json.dumps(TREATISE_CATEGORIES),
        '    var THEME_CATEGORIES = %s;' % json.dumps(THEME_CATEGORIES),
        '    var ABBR_CATEGORIES = %s;' % json.dumps(ABBR_CATEGORIES),
        '    var SAGE_GROUPS = %s;' % json.dumps(SAGE_GROUPS),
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
        '    var SAGES = [',
        ',\n'.join('        ' + json.dumps(a, ensure_ascii=False) for a in sages),
        '    ];',
        '',
        '    var CONJUGATIONS = [',
        ',\n'.join('        ' + json.dumps(c, ensure_ascii=False) for c in conjugations),
        '    ];',
        '',
        '    return { CATEGORIES: CATEGORIES, TREATISE_CATEGORIES: TREATISE_CATEGORIES, THEME_CATEGORIES: THEME_CATEGORIES, ABBR_CATEGORIES: ABBR_CATEGORIES, SAGE_GROUPS: SAGE_GROUPS, ENTRIES: ENTRIES, ABBREVIATIONS: ABBREVIATIONS, SAGES: SAGES, CONJUGATIONS: CONJUGATIONS };',
        '});',
        '',
    ]
    sys.stdout.write('\n'.join(out))


main()
