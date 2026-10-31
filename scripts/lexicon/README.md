# Dictionnaire français – hébreu biblique : fabrication des données

`js/lexiconData.js` est **généré** : on ne le modifie pas à la main. Les traductions françaises se corrigent dans `glosses-fr.tsv`, puis on
régénère le fichier.

## Corriger ou ajouter un mot

1. Éditer `glosses-fr.tsv` (une ligne par mot, séparée par des **tabulations**) :
   `numéro de Strong` · `traductions` (séparées par « ; », la première est la principale) · `racine` (trois lettres ; `-` = aucune ; vide = celle
   que déduit `extract.py`) · `catégorie` (facultatif) · `remarque` (facultatif ; un « ? » seul, à la place de la remarque, marque une **traduction à vérifier** : repérage interne pour la relecture, jamais affiché dans l'application).
2. Régénérer (voir ci-dessous). Le fichier de traductions **définit** l'ensemble des mots : un mot absent n'est pas dans le dictionnaire, et un
   mot ajouté doit figurer dans les candidats (tous les lemmes de la Bible hébraïque, hors araméen).

## Régénérer

Les sources ne sont pas dans le dépôt (elles sont libres, mais volumineuses). Les télécharger dans un dossier à part :

```
mkdir -p /chemin/src/wlc && cd /chemin/src
for b in Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal; do
  curl -sS -o wlc/$b.xml https://raw.githubusercontent.com/openscriptures/morphhb/master/wlc/$b.xml; done
curl -sS -o HebrewStrong.xml https://raw.githubusercontent.com/openscriptures/HebrewLexicon/master/HebrewStrong.xml
```

Puis, depuis la racine du dépôt :

```
python3 -I scripts/lexicon/extract.py /chemin/src > /chemin/candidats.tsv
python3 -I scripts/lexicon/build.py /chemin/candidats.tsv scripts/lexicon/glosses-fr.tsv > js/lexiconData.js
npm test
```

Penser à augmenter `CACHE_VERSION` dans `sw.js` (les données sont dans la coque de l'application).

## Ce qui vient d'où

| Donnée | Source |
|---|---|
| Fréquence (nombre d'occurrences), nombre d'occurrences dans la Torah, première référence | Open Scriptures Hebrew Bible, texte hébreu lemmatisé (morphhb), licence **CC BY 4.0** |
| Mot vocalisé, catégorie, étymologie (d'où la racine) | Lexique de Strong, via Open Scriptures Hebrew Lexicon (Strong 1890, domaine public) |
| Traductions françaises, remarques | Écrites à la main (`glosses-fr.tsv`) : **à relire par une personne compétente en hébreu biblique** |
| Transcription | Automatique et simplifiée (`build.py`, fonction `translit`) : ni consonnes doublées, ni distinction de toutes les voyelles |

## Choix

- **Niveaux de fréquence dans la Torah** : `extract.py` compte chaque mot dans les cinq premiers livres (dernière colonne des candidats) ; `build.py` l'écrit
  dans les données (9ᵉ champ de chaque entrée) ; le niveau se déduit du compte dans `js/lexiconCore.js` (`LEVEL_HIGH` = 100 : très fréquent ; `LEVEL_MID` = 20 :
  courant ; en dessous, rare ; 0 : absent de la Torah). Pour changer un seuil, ne modifier que ces deux constantes. Un même verbe compté sous deux numéros de
  Strong est additionné pour la Torah dans `build.py` (`TORAH_MERGE` : הָלַךְ + יָלַךְ).
- **2 000 mots** : environ 1 900 mots communs (noms, adjectifs, verbes, mots outils) — les 1 400 plus fréquents de la Bible, puis 498 mots choisis par leur fréquence **dans la Torah** (au moins 2 occurrences ; vocabulaire du culte, du Tabernacle, de la loi et de la vie quotidienne), **sans nom propre ni nom de peuple** —, plus les 96 noms propres les plus fréquents (jusqu'à 42
  occurrences), plus quelques mots moins fréquents qui complètent une famille de racine ou une lettre (le vav). Ils couvrent environ 92 % des mots
  du texte. Les mots araméens sont exclus.
- **Fréquences** : elles suivent la lemmatisation de l'OSHB et la numérotation de Strong. Un même verbe peut y être compté sous deux numéros
  (l'inaccompli de « aller » est rangé sous יָלַךְ, l'accompli sous הָלַךְ).
- **Racines** : déduites de l'étymologie de Strong (un verbe « racine primitive » de trois lettres), puis corrigées à la main dans `glosses-fr.tsv`.
  Les rattachements discutés sont signalés par une remarque (et par un `-` quand le lien est trop incertain).
- **Le Tétragramme** (H3068, H3069) ne se transcrit pas : on donne la lecture traditionnelle (« adonaï », « elohim »).

## Index des formes

`forms.py` produit `js/lexiconForms.js` (formes écrites rencontrées dans le texte pour chaque numéro de Strong, préfixes retirés, les plus fréquentes d'abord) :

```
python3 -I scripts/lexicon/forms.py /chemin/src /chemin/candidats.tsv scripts/lexicon/glosses-fr.tsv > js/lexiconForms.js
```

À relancer après toute modification de `glosses-fr.tsv`.
