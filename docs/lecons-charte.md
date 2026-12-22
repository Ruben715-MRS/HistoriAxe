# Leçons : la charte d'écriture

Les leçons sont dans « Programmes scolaires ». Elles s'adressent à l'élève, chapitre par chapitre, en histoire, en géographie
et en EMC. Chacune est écrite **une seule fois** et s'affiche de deux façons : le **cahier**, pour apprendre, et les
**cartes**, pour réviser.

La spécialité HGGSP a aussi les siennes, dans les dossiers `HGGSP-1re` et `HGGSP-Tle`, avec la matière `hggsp`. Quatre leçons
par thème : l'introduction, l'axe 1, l'axe 2 et l'objet de travail conclusif. L'écran de la classe n'a alors pas d'onglets.

Format technique : en tête de `js/leconsCore.js`. Vérification automatique : `tests/leconsCore.test.js` (`npm test`).

## Le contenu

- **Partir du programme en vigueur** et de sa fiche Éduscol : titre du chapitre, notions, repères, erreurs à éviter. Les deux
  sont cités dans `sources`.
- **Une question, une scène, des réponses.** La leçon s'ouvre sur une scène datée, ou un fait concret, puis répond à la
  question en deux à quatre parties.
- **3 à 6 minutes de lecture** (170 mots par minute ; la durée est calculée, jamais écrite à la main).
- **Le doute est dit.** Une anecdote précise toujours d'où elle vient (`fiabilite`). Un chiffre discuté est donné comme tel.
- **Pas de simplification trompeuse** : ni « le Nord riche, le Sud pauvre », ni un islam uniforme, ni un roi tout-puissant.

## La langue

- On tutoie l'élève. Phrases courtes, au présent, une idée par phrase.
- Tout mot difficile est défini (`mots`), en une phrase ou deux, sans autre mot difficile.
- Apostrophe typographique, guillemets français, espaces insécables, pas de tiret long. Le test le vérifie.

## Les marques

- `**gras**` : noms et dates à connaître.
- `==surligné==` : une ou deux phrases par partie au moins. Une phrase surlignée **doit se comprendre seule**, car les cartes
  et « L'essentiel » la montrent sans le reste : pas de « il » ni de « cela » au début.
- `[[mot|id]]` : mot défini. Chaque définition sert au moins une fois.

## Les blocs

`figure` (carte, document, avec des questions), `anecdote`, `idee` (idée reçue), `cas` (situation à juger, surtout en EMC),
`citation`, `tableau`, `barres`. Trois paragraphes au plus sans respiration.

## Les images et les cartes

- Images du domaine public ou créées pour l'app, toujours créditées. Les portraits d'`assets/portraits/` sont réutilisables
  après lecture de leur licence dans `data/fr.json`.
- Cartes et schémas : `node scripts/lecons/cartes.js`. Les chiffres des cartes du monde sont dans `scripts/lecons/donnees.json`.

## Ajouter une leçon

1. Écrire `assets/lecons/<classe>/<id>.json`.
2. L'ajouter à sa place dans `ORDRE` (`scripts/lecons/construire_index.js`), puis lancer ce script.
3. Pour une nouvelle classe : ajouter son thème à `CLASSES` dans `js/leconsCore.js`. Au lycée, une classe est un dossier de thèmes : ajouter son
   premier thème à `CLASSES_LYCEE`. La carte « Les leçons de la classe » apparaît alors en tête de ses thèmes, qui ouvrent toujours le jeu.
4. `npm test`, puis `npm run test:e2e -- --trace off e2e/lecons.spec.js`.
5. Augmenter `CACHE_VERSION` dans `sw.js` si le code change.
