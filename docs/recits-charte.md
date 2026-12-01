# Récits : la charte d'écriture

Les « Récits » sont de longs articles d'histoire, à lire comme un livre (25 à 35 minutes), puis à tester par un quiz
chronologique. Ils reprennent ce qui a fait le succès des applications de lecture d'histoire : un récit plutôt qu'un cours,
des chapitres, des cartes faites pour l'article, des mots soulignés qui ouvrent une fiche. Cette charte fixe le ton et la
forme, pour que tous les récits se ressemblent.

Format technique : en tête de `js/recitsCore.js`. Vérification automatique : `tests/recitsCore.test.js` (`npm test`).

## Ce que veut le lecteur

1. **Comprendre en se faisant plaisir.** On raconte une histoire, avec des personnages, une tension et un dénouement. Le
   lecteur doit avoir envie de passer au chapitre suivant.
2. **De la précision sans jargon.** Les dates, les chiffres et les noms sont exacts ; les mots difficiles sont expliqués
   ou renvoyés à une fiche.
3. **Avoir envie d'aller plus loin.** Chaque récit se termine par un quiz, des thèmes à jouer et des lectures.

## La structure

- **Introduction** (300 à 600 mots) : une scène datée, au plus près de l'action, puis les questions auxquelles le récit
  va répondre. Elle se termine par un renvoi en arrière (« Pour le comprendre, il faut remonter… »).
- **3 à 5 chapitres** numérotés en chiffres romains (« I – … »), de 900 à 1 800 mots, chacun découpé par des intertitres
  (blocs `h`) tous les 3 à 6 paragraphes.
- **Un épilogue** (« Et après ? ») : les conséquences, la mémoire de l'événement, ce que disent les historiens.
- **Longueur totale** : 5 800 à 8 000 mots (25 à 35 minutes à 230 mots par minute). Le test vérifie que la durée annoncée
  dans `assets/recits/index.json` correspond au nombre de mots.

## Le style

- **Ouvrir sur une scène, jamais sur une définition.** « Le 28 mai 1453, un silence inhabituel tombe sur le camp
  ottoman… »
- **Des titres qui annoncent une tension** : « Un empire réduit à une ville », « Le brûlot trahi », « Des navires sur la
  colline ».
- **Chaque paragraphe fait avancer le récit**, et le relie au précédent par une cause ou une conséquence (« C'est alors
  que… », « Les conséquences sont immédiates. »).
- **Des chiffres concrets et des contrastes** : sept mille défenseurs pour vingt kilomètres de remparts.
- **Un retournement par chapitre** (« Pourtant… », « Puis survient le miracle. »).
- **Une fin de chapitre qui donne envie de continuer** : une phrase courte, en suspens (« On se trompe lourdement. »,
  « Le 6 avril, le siège commence. »).
- **Des paragraphes courts** : 3 à 6 phrases. Des phrases simples, au présent de narration.
- **Le doute est dit.** Quand une anecdote ne repose que sur un chroniqueur, ou quand les chiffres sont discutés, on le
  dit dans le texte (« selon Doukas », « des chiffres impossibles à vérifier »). Les citations ont toujours une source.
- **Typographie** : apostrophe typographique (’), guillemets français (« … ») avec espaces, siècles en chiffres romains
  (XVe siècle), nombres en chiffres au-delà de cent sauf dans une phrase où les lettres sont plus parlantes.

## Les compléments

- **Fiches** (`fiches` + `[[mot|fiche:id]]`) : 50 à 120 mots, pour un lieu, une institution, un objet, un personnage
  secondaire. Environ une fiche pour 400 mots de texte.
- **Événements de l'app** (`[[mot|evt:id]]`) : ouvrent la fiche d'un événement de `data/fr.json`, avec son portrait
  éventuel. À utiliser pour les grandes dates et les personnages qui ont un portrait (identifiants `pan_…`).
- **Encadrés** (`encadre`) : un par chapitre au plus, pour un point de méthode (« Comment sait-on tout cela ? »), un chiffre
  discuté, une idée reçue.
- **Frise** (`frise`) : pour résumer un enchaînement de dates avant de passer à la suite.
- **Images** : uniquement du domaine public ou de nos propres créations, toujours avec légende et crédit. Les portraits de
  `assets/portraits/` sont réutilisables. Les cartes sont dessinées par un script (voir `scripts/recits/`) et rangées dans
  `assets/recits/<id>/`.
- **Quiz** (`evenements`) : 10 à 20 événements de `data/fr.json` cités dans le récit, aux dates bien distinctes.
- **Thèmes** (`themes`) : les thèmes de l'app à proposer en fin de lecture.
- **Sources** : 3 à 5 lectures accessibles en français, plus les sources d'époque si elles existent en traduction.

## Publier un récit

1. Écrire `assets/recits/<id>.json`, et ses cartes dans `assets/recits/<id>/`.
2. L'ajouter à `assets/recits/index.json`, avec `minutes` = la fourchette que donne `RecitsCore.readingRange`, `publie`
   = la date de mise en ligne, `evenements` = la même liste que celle du récit (elle fait apparaître le bouton « Lire le
   récit » sur la fiche de ces événements ; le test vérifie qu'elles concordent) et `annee` = l'année de l'événement central (négative avant notre ère) : la liste des récits
   est rangée dans l'ordre chronologique, du plus ancien au plus récent.
   Si le récit vient d'une proposition de la communauté : une fois le récit en ligne, sur `/admin-propositions.html`,
   **Publier** la proposition en donnant l'`id` du récit. Cela (1) prévient à l'ouverture de l'app chaque joueur qui l'a soutenue
   ou faite, avec un bouton « Lire le récit », et (2) ajoute **automatiquement** le badge « Proposé par la communauté » sur la
   carte et à l'ouverture du récit (rien à écrire dans `index.json` ; dépublier retire le badge). `"communaute": true` dans
   `index.json` reste possible pour un récit à badge permanent sans passer par une proposition.
3. `npm test`, puis relecture humaine des faits avant publication.
4. Rythme visé : un nouveau récit toutes les deux semaines. La régularité est ce que les lecteurs réclament le plus.
