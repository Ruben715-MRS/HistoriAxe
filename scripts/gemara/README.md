# Dictionnaire français – araméen (Guémara) : fabrication des données

`js/gemaraData.js` est **généré** : on ne le modifie pas à la main. Les mots se corrigent et s'ajoutent dans `entries.tsv`, puis on régénère.

Contrairement au dictionnaire hébreu (`scripts/lexicon/`), il n'y a pas de source lemmatisée libre pour l'araméen talmudique : **`entries.tsv` est écrit à la
main et définit l'ensemble des mots**. Il est à relire par une personne compétente en araméen talmudique (vocalisations, traductions, remarques).

## Ajouter ou corriger un mot

1. Éditer `entries.tsv` (une ligne par mot, champs séparés par des **tabulations**, dix champs) :
   mot vocalisé · transcription · catégorie · traductions (« ; », la première est la principale) · racine (trois lettres, `-` = aucune) ·
   origine (`araméen`, `hébreu` ou `commun`) · formes écrites (consonnes seules, séparées par des espaces ; facultatif) · équivalent hébreu
   (consonnes seules, pour le bouton vers le dictionnaire hébreu ; facultatif) · palier (1 essentiel, 2 courant, 3 spécialisé) · remarque (facultatif).
2. Régénérer, puis lancer les tests :

```
python3 -I scripts/gemara/build.py scripts/gemara/entries.tsv > js/gemaraData.js
npm test
```

3. Augmenter `CACHE_VERSION` dans `sw.js` (les données sont dans la coque de l'application).

`build.py` refuse tout le lot à la première ligne invalide (champ manquant, catégorie ou origine inconnue, transcription hors alphabet, forme avec
voyelles, doublon). `tests/gemaraCore.test.js` vérifie en plus que les liens vers l'hébreu mènent à un mot qui existe dans `js/lexiconData.js`
(un équivalent absent du dictionnaire hébreu se laisse vide : le bouton n'apparaît pas).

## Choix

- **Catégories** : `question`, `reponse`, `connecteur`, `source`, `raisonnement`, `droit` (libellés sous `tools.gemara_cat_*` de `ui/fr.json`). Pour en
  ajouter une : `CATEGORIES` dans `build.py`, puis le libellé.
- **Paliers** : un classement éditorial, pas un décompte. 1 = les mots sans lesquels on ne suit pas une discussion ; 2 = le vocabulaire de la plupart
  des pages ; 3 = les termes propres à un traité (aucun pour l'instant : le bouton du filtre n'apparaît que quand le palier a des mots).
- **Formes** : pas de texte lemmatisé libre du Talmud ; les formes écrites rencontrées (אמרינן, אימא…) sont notées à la main dans le champ « formes »,
  pour les verbes et les mots les plus courants. Un mot sans formes se trouve quand même par son écriture, avec ou sans préfixe.
- **Préfixes** : le ד (« qui, de ») s'ajoute à ceux de l'hébreu (ו ה ב ל כ מ ש) ; ils ne sont retirés que si le mot tel quel ne donne rien.
- **Expressions** : une entrée peut compter plusieurs mots (מַאי טַעְמָא) ; on la trouve aussi par un seul de ses mots.
- **Transcription** : à la française, comme le dictionnaire hébreu (ch = ש, kh = כ, ḥ = ח, ʿ = ע), écrite à la main ici.
- **Pas de référence au Talmud pour l'instant** : une référence à un passage n'est donnée que si elle a été vérifiée.

## Prochaines étapes prévues

Les abréviations (ת״ר, מ״ט, ש״מ…, avec une recherche directe), les sages cités avec leur courte biographie (un onglet distinct), le jeu
d'entraînement sur le modèle de « Mots essentiels », puis l'extension à 600–800 mots par paliers.
