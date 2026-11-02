# Dictionnaire français – araméen (Guémara) : fabrication des données

`js/gemaraData.js` est **généré** : on ne le modifie pas à la main. Les mots se corrigent et s'ajoutent dans `entries.tsv`, les abréviations dans `abbreviations.tsv`, les sages dans `sages.tsv`, puis on régénère.

Contrairement au dictionnaire hébreu (`scripts/lexicon/`), il n'y a pas de source lemmatisée libre pour l'araméen talmudique : **`entries.tsv` est écrit à la
main et définit l'ensemble des mots**. Il est à relire par une personne compétente en araméen talmudique (vocalisations, traductions, remarques).

## Ajouter ou corriger un mot

1. Éditer `entries.tsv` (une ligne par mot, champs séparés par des **tabulations**, dix champs) :
   mot vocalisé · transcription · catégorie · traductions (« ; », la première est la principale) · racine (trois lettres, `-` = aucune) ·
   origine (`araméen`, `hébreu` ou `commun`) · formes écrites (consonnes seules, séparées par des espaces ; facultatif) · équivalent hébreu
   (consonnes seules, pour le bouton vers le dictionnaire hébreu ; facultatif) · palier (1 essentiel, 2 courant, 3 spécialisé) · remarque (facultatif).
2. Régénérer, puis lancer les tests :

```
python3 -I scripts/gemara/build.py scripts/gemara/entries.tsv scripts/gemara/abbreviations.tsv scripts/gemara/sages.tsv > js/gemaraData.js.tmp && mv js/gemaraData.js.tmp js/gemaraData.js
npm test
```

3. Augmenter `CACHE_VERSION` dans `sw.js` (les données sont dans la coque de l'application).

`build.py` refuse tout le lot à la première ligne invalide (champ manquant, catégorie ou origine inconnue, transcription hors alphabet, forme avec
voyelles, doublon). `tests/gemaraCore.test.js` vérifie en plus que les liens vers l'hébreu mènent à un mot qui existe dans `js/lexiconData.js`
(un équivalent absent du dictionnaire hébreu se laisse vide : le bouton n'apparaît pas).

## Ajouter ou corriger une abréviation

Éditer `abbreviations.tsv` (sept champs, séparés par des tabulations) : sigle (avec ״ ou ׳) · développé vocalisé · transcription · traductions · catégorie
(`question`, `raisonnement`, `source`, `texte`, `droit`) · mot lié (facultatif : les consonnes du mot de `entries.tsv`, sans espace, lettres finales
ordinaires ; il donne le bouton « Voir le mot ») · remarque (facultatif). `build.py` refuse un mot lié qui n'existe pas, un sigle en double ou sans guillemet.
**Les sigles ambigus sont volontairement absents** (ר״י : Rabbi Yéhouda, Rabbi Yohanan ou Rabbi Yéhochoua selon le passage ; ר״ח…) : ils iront avec
l'onglet « Sages », où le contexte les lève.

## Ajouter ou corriger un sage

Éditer `sages.tsv` (dix champs, séparés par des tabulations) : nom hébreu vocalisé · transcription · **nom français usuel (unique)** · autres graphies
(séparées par « ; » : elles servent à la recherche, `Akiba`, `Rachbi`, `Resh Lakish`…) · groupe (`tannaim`, `amoraim_israel`, `amoraim_babylonie`) ·
période (approximative) · maîtres · disciples · biographie · renommée (1 à 3). **Les sages sont rangés du plus ancien au plus récent**, groupe après groupe.
Un maître ou un disciple écrit comme le nom français d'un autre sage du fichier devient un bouton ; un nom sans fiche s'écrit avec « ~ » devant
(`~Chémaya`) et s'affiche en texte simple. `build.py` refuse un nom qui ne correspond à personne et qui n'a pas de « ~ » (c'est ainsi qu'une graphie
« Meir » contre « Meïr » a été repérée), un nom en double, un groupe inconnu, ou une lettre cyrillique égarée.
`tests/gemaraCore.test.js` vérifie que les liens se répondent : si A cite B comme disciple, B doit citer A comme maître.

**Prudence sur les faits** : chaque biographie tient en deux ou trois phrases, avec « selon le Talmud » ou « selon la tradition » quand il s'agit d'un récit ;
les dates sont approximatives et les références (traité et page) ne figurent que si elles sont sûres.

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
- **Abréviations** : un second jeu d'entrées, avec sa propre recherche (le sigle avec ou sans guillemet : מ״ט, מ"ט, מט ; le développé ou un de ses mots, préfixe collé retiré ; la traduction en français, expression comprise). Elles sont triées par catégorie, indépendantes des catégories des mots.
- **Sages** : un troisième jeu d'entrées. On les trouve par leur nom français ou une autre graphie, par leur nom hébreu avec ou sans titre (`עקיבא` trouve
  `רַבִּי עֲקִיבָא` ; `ר׳ עקיבא` aussi), ou par un mot de la biographie (« michna »). À score égal, le nom le plus court passe d'abord (« Rabbi Yohanan »
  avant « Rabban Yohanan ben Zakkaï »). Le filtre est l'époque et le lieu (Tannaïm, Amoraïm d'Israël, Amoraïm de Babylonie). Les sages cités plusieurs fois
  sous un même sigle ambigu (ר״י…) pourront être rapprochés de ce sigle dans une étape ultérieure.
- **Pas de référence au Talmud pour l'instant** : une référence à un passage n'est donnée que si elle a été vérifiée.

## Prochaines étapes prévues

Étendre les sages à 80–120 (les écoles, les générations suivantes, les femmes savantes citées), rapprocher les sigles ambigus de leurs sages, l'extension à 600–800 mots par paliers. Le jeu d'entraînement (« Mots de la Guémara ») lit ces trois fichiers : **tout mot, abréviation ou sage ajouté devient aussitôt une carte du jeu** (identifiants `w:`, `a:`, `s:` + les lettres de l'écriture, stables), sans autre travail.
