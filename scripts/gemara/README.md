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
python3 -I scripts/gemara/build.py scripts/gemara/entries.tsv scripts/gemara/abbreviations.tsv scripts/gemara/sages.tsv scripts/gemara/conjugations.tsv > js/gemaraData.js.tmp && mv js/gemaraData.js.tmp js/gemaraData.js
npm test
```

3. Augmenter `CACHE_VERSION` dans `sw.js` (les données sont dans la coque de l'application).

`build.py` refuse tout le lot à la première ligne invalide (champ manquant, catégorie ou origine inconnue, transcription hors alphabet, forme avec
voyelles, doublon). `tests/gemaraCore.test.js` vérifie en plus que les liens vers l'hébreu mènent à un mot qui existe dans `js/lexiconData.js`
(un équivalent absent du dictionnaire hébreu se laisse vide : le bouton n'apparaît pas).

## Ajouter ou corriger une abréviation

Éditer `abbreviations.tsv` (huit champs, séparés par des tabulations) : sigle (avec ״ ou ׳) · développé vocalisé · transcription · traductions · catégorie
(`question`, `raisonnement`, `source`, `texte`, `droit`, `sages`) · mot lié (facultatif : les consonnes du mot de `entries.tsv`, sans espace, lettres finales
ordinaires ; il donne le bouton « Voir le mot ») · remarque (facultatif) · sages désignés (catégorie `sages` seulement). `build.py` refuse un mot lié qui
n'existe pas, un sigle en double ou sans guillemet.

**Les sigles de maîtres** (catégorie `sages`) : on ne remplit que le sigle, la remarque et les noms français des sages désignés (séparés par « ; ») ; le
développé, la transcription et les traductions sont **tirés des fiches de `sages.tsv`**, pour qu'ils ne puissent pas se contredire. `build.py` vérifie que
le sigle est fait des initiales du nom hébreu de **chaque** sage cité (ר״ע pour רַבִּי עֲקִיבָא ; ר״ש pour רַבִּי שִׁמְעוֹן בַּר יוֹחַאי) et que chaque sage
existe. **Un sigle qui désigne plusieurs sages est « ambigu »** (ר״י, ר״א, ר״ג, ר״ח) : le sens dépend du passage ; la fiche le dit (« selon le contexte »)
et propose chaque maître en bouton, et le jeu l'écarte (pas de bonne réponse unique). N'y mettre un maître que si ce sigle le désigne vraiment dans les textes ;
la remarque dit ce qu'on sait de l'usage (« dans la Guémara, il s'agit souvent de… »), jamais plus.

## Ajouter ou corriger un sage

Éditer `sages.tsv` (dix champs, séparés par des tabulations) : nom hébreu vocalisé · transcription · **nom français usuel (unique)** · autres graphies
(séparées par « ; » : elles servent à la recherche, `Akiba`, `Rachbi`, `Resh Lakish`…) · groupe (`zougot` : les maîtres d'avant les Tannaïm, cités dans les Pirké Avot ; `tannaim`, `amoraim_israel`, `amoraim_babylonie`) ·
période (approximative) · maîtres · disciples · biographie · renommée (1 à 3). **Les sages sont rangés du plus ancien au plus récent**, groupe après groupe.
Un maître ou un disciple écrit comme le nom français d'un autre sage du fichier devient un bouton ; un nom sans fiche s'écrit avec « ~ » devant
(`~Chémaya`) et s'affiche en texte simple. `build.py` refuse un nom qui ne correspond à personne et qui n'a pas de « ~ » (c'est ainsi qu'une graphie
« Meir » contre « Meïr » a été repérée), un nom en double, un groupe inconnu, ou une lettre cyrillique égarée.
`tests/gemaraCore.test.js` vérifie que les liens se répondent : si A cite B comme disciple, B doit citer A comme maître.

**Prudence sur les faits** : chaque biographie tient en deux ou trois phrases, avec « selon le Talmud » ou « selon la tradition » quand il s'agit d'un récit ;
les dates sont approximatives et les références (traité et page) ne figurent que si elles sont sûres.

## Ajouter des mots : méthode

Avant d'ajouter, vérifier ce qui suit (les tests et `build.py` en attrapent une partie, pas tout) :
- **Le sens et la vocalisation** viennent de l'usage courant des éditions imprimées ; un mot dont on n'est pas sûr n'entre pas.
- **La racine** : trois lettres, seulement quand elle est certaine. Deux mots de même racine forment une famille que l'écran affiche : une racine fausse se voit
  (ex. `שַׁתָּא`, « année », n'a pas la racine de `מִשְׁנָה`, « répéter » : homonymes, donc pas de racine commune ; de même `עָנָה`, « il a répondu », et `עִנּוּי`/`תַּעֲנִית`, « affliger, jeûner », sont deux racines `ענה` : ne pas les ranger dans une même famille). **Relire les familles affichées par le contrôle après chaque lot.**
- **Le lien vers l'hébreu** (champ « équivalent hébreu ») : seulement si le mot existe dans le dictionnaire hébreu (`tests/gemaraCore.test.js` le vérifie).
- **Le vocabulaire d'un traité** : la catégorie `priere` regroupe celui de Berakhot, la catégorie `chabbat` celui de Chabbat, la catégorie `pessah` celui de Pessahim, la catégorie `metsia` celui de Bava Metsia, la catégorie `sanhedrin` celui de Sanhédrin, la catégorie `batra` celui de Bava Batra, la catégorie `guittin` celui de Guittin, la catégorie `ketoubot` celui de Ketoubot, les catégories `yoma`, `taanit`, `soukka`, `kama`, `rosh`, `moed`, `yevamot` et `avodazara` ceux de Yoma, de Taanit, de Soukka, de Baba Kama, de Roch Hachana, de Moed Katan, de Yevamot et d'Avoda Zara ; ce qui est propre au traité est de palier 3, ce qui sert partout (prière, bénédiction, צִיצִית, אָמֵן, `מִדְּאוֹרַיְיתָא`, `מִדְּרַבָּנַן`) est de palier 1 ou 2. Citer la source seulement au niveau où l'on est sûr : « chapitre 6 » plutôt qu'une page douteuse. Pour un nouveau traité, créer une catégorie de la même façon : l'ajouter à `CATEGORIES` **et** à `TREATISE_CATEGORIES` dans `build.py` (c'est ce qui la range sous « Par traité » dans le filtre, à part des catégories « par fonction »), puis le libellé `tools.gemara_cat_<clé>` dans `ui/fr.json`. Le test vérifie que chaque catégorie de traité a au moins un mot spécialisé.
- **Un mot de la vie quotidienne** : donner le sens courant dans les textes (« חֲמָרָא » : l'âne) et signaler les homographes dangereux (« חַמְרָא », le vin, s'écrit avec les mêmes lettres : un seul des deux entre dans le dictionnaire, la remarque prévient). Écarter un mot dont les lettres sont une forme très fréquente d'un autre (« אִימָּא », mère, est aussi « אֵימָא », « dis ! », forme de אָמַר : c'est la seconde qu'on rencontre).
- **Les traductions** : la première est la principale. Éviter qu'un synonyme proche d'un mot existant ait presque la même première traduction : le jeu ne les
  propose jamais ensemble (voir ci-dessous), mais une différence nette aide l'apprenant.
- **Les formes écrites** (verbes surtout) : les consonnes seules, **hors de l'écriture du mot lui-même et, pour une expression, hors de ses propres mots** (la recherche par un mot d'une expression est déjà couverte : `עֶרֶב שַׁבָּת` se trouve par `שבת` sans qu'il faille y mettre une forme `שבת`, qui le ferait remonter parmi les formes de `שַׁבָּת`). Aucune forme ne doit être la clé d'une autre entrée.
- **Contrôler le jeu** : `node scripts/gemara/simulate.js` joue toutes les questions de toutes les cartes (plusieurs tirages) et vérifie une seule bonne réponse, aucun doublon, aucune fausse piste qui recoupe la bonne, assez de fausses pistes. À lancer après chaque lot ; sortie 1 s'il y a un problème. Compter une demi-minute pour ~12 000 questions (le tirage des fausses pistes parcourt les cartes à chaque question, sans effet sur une partie de dix). Il remplace la simulation « à la main », devenue lente avec des centaines de cartes.
- **Une règle de droit qu'on ne peut pas garantir** : mieux vaut dire ce que la Michna *traite* (« la Michna dit si la vente d'une maison comprend l'étage », chapitre 6) que formuler la règle elle-même. Plusieurs remarques de ce genre ont été reformulées au lieu d'être gardées avec une règle douteuse (un don « à l'avance » que je ne savais pas justifier ; un partage « selon la valeur » trop précis).
- **Vérifier la frappe des mots** : une lettre manquante (`חַיָּב` au lieu de `חַיָּיב`) fausse la clé du mot, donc la recherche, l'identifiant de la carte et les formes ; le contrôle des formes qui coïncident avec une clé la révèle. Relire aussi chaque formule biblique citée contre le verset (Deutéronome 13:15 est « וְדָרַשְׁתָּ וְחָקַרְתָּ וְשָׁאַלְתָּ הֵיטֵב », non « דָּרַשְׁתָּ וְחָקַרְתָּ »).
- **Ne pas citer de mémoire** : une phrase de la Michna donnée entre guillemets doit être exacte. Dans le doute (« הַמְשִׁיכָה קוֹנָה », en 4:2 ou ailleurs ?), écrire l'énoncé avec le chapitre seulement, sans guillemets.
- **Attribuer un avis à son auteur** : quand la Michna rapporte plusieurs avis, la remarque nomme celui qu'elle donne (l'horaire d'élimination du levain est celui de Rabbi Yehouda, Rabbi Meïr en donne un autre : Pessahim 1:4), au lieu d'écrire « selon la Michna ». Quand un mot a une identification traditionnelle seulement (épeautre, avoine, seigle ; la laitue), la remarque le dit.
- **Une remarque sur une controverse** : quand les maîtres divergent (« פְּסִיק רֵישֵׁיהּ », Abayé et Rava), la remarque dit que c'est discuté, sans trancher. Vérifier chaque remarque contre ce qu'on sait de la source : plusieurs ont dû être réécrites (une définition fausse, une controverse présentée comme tranchée).

## Choix

- **Catégories** : `question`, `reponse`, `connecteur`, `source`, `raisonnement`, `droit`, `verbe` (verbes courants, au passé 3ᵉ personne, avec leurs formes conjuguées : participes, pluriel, première personne du pluriel, causatif ; une centaine, araméens et hébreux face à face) ; les noms courants (gens, temps, corps, maison, nature, animaux, métiers, termes de raisonnement et de droit) sont répartis entre `monde`, `quotidien` et `droit` ; les pronoms (avec leurs suffixes : לֵיהּ, מִינֵּיהּ, בֵּיהּ…), les prépositions et les petits mots de liaison fréquents sont dans `connecteur`, `monde` (personnes, famille, temps, nombres), `quotidien` (nourriture, maison, lieux, objets, corps, animaux, adjectifs courants), `priere` (prière et bénédictions : le vocabulaire de Berakhot), `chabbat` (le vocabulaire de Chabbat : les trente-neuf travaux, les domaines, la lumière, l'intention, la peine, le repos), `pessah` (le vocabulaire de Pessahim : le levain, les céréales, l'agneau pascal, le Séder), `metsia` (le vocabulaire de Bava Metsia : objets trouvés, dépôts et gardiens, prêts et intérêt, salariés et locations, tromperie sur le prix, acquisition, plaideurs et preuves), `sanhedrin` (le vocabulaire de Sanhédrin : tribunaux, affaires capitales, témoins, quatre peines, monde à venir, Messie), `batra` (le vocabulaire de Bava Batra : copropriété, voisins, possession, ventes et mesures, dettes et actes, héritage et dons), `guittin` (le vocabulaire de Guittin : l'acte de divorce, le messager, l'écriture et la remise, les conditions, les motifs, la bonne marche du monde), `ketoubot` (le vocabulaire de Ketoubot : le contrat de mariage et ses montants, la dot et les biens de la femme, ce que le mari doit, les statuts des femmes, les âges, les torts), `yoma` (le vocabulaire de Yoma : Kippour, le grand prêtre, le service du Saint des Saints, la faute et le pardon, les privations), `taanit` (le vocabulaire de Taanit : les jeûnes, la pluie et ses saisons, le chofar, les dates de deuil, les tours de service), `soukka` (le vocabulaire de Soukka : la cabane et ses mesures, les quatre espèces, les cérémonies du Temple pendant la fête), `kama` (le vocabulaire de Baba Kama : les quatre pères de dommages, le bœuf inoffensif ou averti, le vol et le brigandage, les cinq indemnités du blessé), `rosh` (le vocabulaire de Roch Hachana : les débuts d'année, la nouvelle lune et ses témoins, le chofar et ses sonneries, le jugement), `moed` (le vocabulaire de Moed Katan : les jours intermédiaires et leurs travaux, le deuil et ses usages, la mise au ban, les propos de Rava sur le sort), `yevamot` (le vocabulaire de Yevamot : le lévirat et la ḥalitsa, les unions interdites, le mamzer, l'épouse dont le mari a disparu, la conversion), `avodazara` (le vocabulaire d'Avoda Zara : l'idolâtrie et ses formes, les quatre services, le vin de libation, les fêtes des nations et le commerce, les trois fautes pour lesquelles on se laisse tuer) (libellés sous `tools.gemara_cat_*` de `ui/fr.json`). Pour en
  ajouter une : `CATEGORIES` dans `build.py`, puis le libellé.
- **Paliers** : un classement éditorial, pas un décompte. 1 = les mots sans lesquels on ne suit pas une discussion ; 2 = le vocabulaire de la plupart
  des pages ; 3 = les termes propres à un traité (aujourd'hui ceux de Bava Kama : dommage, amende, vol, bœuf, fosse, gardien, peruta, plus la notion d'appui sur un verset ; ceux de Berakhot : les bénédictions sur les aliments, les heures du Chema, les parties de l'Amida ; ceux de Chabbat : les travaux, les domaines, le transport, la peine ; ceux de Pessahim : le levain et sa recherche, les cinq céréales, l'agneau pascal, le Séder ; ceux de Bava Metsia : les objets trouvés, les quatre gardiens, l'intérêt, les modes d'acquisition, la preuve ; ceux de Sanhédrin : les tribunaux, les peines, le monde à venir ; ceux de Bava Batra : la copropriété, la possession, les mesures, l'héritage ; ceux de Guittin : l'acte de divorce, le messager, les formules ; ceux de Ketoubot : le contrat, la dot, les devoirs du mari ; ceux de Yoma : Kippour et le service du grand prêtre ; et ceux de Taanit : les jeûnes, la pluie, les dates de deuil ; ceux de Soukka : la cabane, les quatre espèces, la joie de la maison de puisage ; le bouton du filtre n'apparaît que quand le palier a des mots).
- **Formes** : pas de texte lemmatisé libre du Talmud ; les formes écrites rencontrées (אמרינן, אימא…) sont notées à la main dans le champ « formes »,
  pour les verbes et les mots les plus courants. Un mot sans formes se trouve quand même par son écriture, avec ou sans préfixe.
- **Préfixes** : le ד (« qui, de ») s'ajoute à ceux de l'hébreu (ו ה ב ל כ מ ש) ; ils ne sont retirés que si le mot tel quel ne donne rien.
- **Quasi-synonymes dans le jeu** : `js/gemaraGameCore.js` (`overlaps`) traite deux cartes comme se recoupant quand une traduction de l'une est celle de l'autre **ou la
  contient** (« quelle en est la raison » contient « la raison » ; « même si » contient « même »), hors mots-outils isolés. Elles ne sont jamais proposées
  ensemble. Ajouter un mot qui en recoupe beaucoup réduit ses fausses pistes ; le test exige au moins vingt candidats libres par carte.
- **Expressions** : une entrée peut compter plusieurs mots (מַאי טַעְמָא) ; on la trouve aussi par un seul de ses mots.
- **Transcription** : à la française, comme le dictionnaire hébreu (ch = ש, kh = כ, ḥ = ח, ʿ = ע), écrite à la main ici.
- **Abréviations** : un second jeu d'entrées, avec sa propre recherche (le sigle avec ou sans guillemet : מ״ט, מ"ט, מט ; le développé ou un de ses mots, préfixe collé retiré ; la traduction en français, expression comprise). Elles sont triées par catégorie, indépendantes des catégories des mots.
- **Sages** : un troisième jeu d'entrées. On les trouve par leur nom français ou une autre graphie, par leur nom hébreu avec ou sans titre (`עקיבא` trouve
  `רַבִּי עֲקִיבָא` ; `ר׳ עקיבא` aussi), ou par un mot de la biographie (« michna »). À score égal, le nom le plus court passe d'abord (« Rabbi Yohanan »
  avant « Rabban Yohanan ben Zakkaï »). Le filtre est l'époque et le lieu (Zougot, Tannaïm, Amoraïm d'Israël, Amoraïm de Babylonie). On les trouve aussi par leur
  sigle (ר״ע, ou ר״י : tous ses candidats) ; le lien vient de `abbreviations.tsv` (voir plus haut).
- **Pas de référence au Talmud sans source sûre** (traité et page) : les biographies citent la source d'un récit seulement quand elle est connue.

## Prochaines étapes prévues

Étendre les sages (les Sabouraïm, d'autres Amoraïm, d'autres sigles de maîtres : רשב״א, ר״ז…), seulement avec des faits sûrs ; relire par une personne
compétente. L'extension à 600–800 mots par paliers. Le jeu d'entraînement (« Mots de la Guémara ») lit ces trois fichiers : **tout mot, abréviation ou sage
ajouté devient aussitôt une carte du jeu** (identifiants `w:`, `a:`, `s:` + les lettres de l'écriture, stables), sans autre travail.

## Relecture des remarques

`python3 -I scripts/gemara/relecture.py > scripts/gemara/RELECTURE.md` produit la liste de relecture : toutes les remarques, classées A (renvoi au Talmud ou avis attribué à un sage : à comparer à l'édition), B (verset ou chapitre) et C (simple définition), section par section. Les remarques ont été écrites de mémoire : la relecture par une personne compétente reste à faire.

## Repli par la racine

Une forme conjuguée qui n'est pas dans le champ « formes » d'une entrée n'est plus une impasse : `GemaraCore.guessRoots(forme)` essaie de retirer les préfixes de mot (ד ו ה ב ל כ מ ש), les préfixes verbaux (י נ ת א מ קא, אית/אשת…), les terminaisons (ו י ה ת תי נא נן ינן ין, pronoms compléments ־יה ־יהו ־ינהו…), puis de reconstituer la racine de trois lettres (lettre faible intercalée : עביד → עבד ; lettre faible rendue : קמ → קום ; א initial devenu י au futur : ניזיל → אזל ; ת de אשת- : אשתכח → שכח). Seules comptent les racines que portent déjà les entrées (champ « racine ») : **donner une racine à un verbe, c'est le rendre retrouvable par toutes ses formes**. Le résultat est une hypothèse (`kind: 'guess'`, au plus trois racines, la plus simple d'abord), jamais à la place d'un mot trouvé. Ce n'est pas une grille de conjugaison : on ne génère pas de formes vocalisées.

## Grilles de conjugaison

`conjugations.tsv` donne, pour une quinzaine de verbes très fréquents (אזל, אתי, אמר, עבד, חזי, שמע, שקל, נפק, יהב, יתב, אכל, קם, בעי, עייל), un tableau de douze cases : passé (il, ils, tu, je, nous), participe (le présent : masculin, féminin, pluriel), futur, souhait, impératif, infinitif. Les écritures sont en **consonnes seules** (la vocalisation varie selon les éditions et je ne voulais pas en inventer) ; une case que je n'ai pas jugée assez sûre reste vide (`-`). `build.py` vérifie que le verbe existe dans `entries.tsv`, que les cases sont des consonnes, qu'il y en a au moins cinq. Les écritures d'une grille sont aussi des **formes** du verbe : on les retrouve par la recherche. La fiche du verbe affiche la grille sous un « Conjugaison » replié. **Tout est à faire relire** (section dédiée de `RELECTURE.md`).

## Zeraïm : un thème, pas un traité

La catégorie `zeraim` (« Zeraïm (agriculture, dîmes, Terre d'Israël) ») regroupe le vocabulaire de la terre : les dons aux prêtres, aux Lévites et aux pauvres (prélèvement, dîmes, coin du champ, épis tombés), les mélanges interdits, la septième année et le prozboul, l'omer et Chavouot, les productions du pays, les travaux et les outils du champ. Zeraïm est l'ordre de la Michna qui traite de ces lois ; le Talmud de Babylone ne le commente que par Berakhot, ces notions vivent donc dans le Talmud de Jérusalem et dans de nombreux passages des autres traités. Le filtre la range sous un troisième groupe, « Par thème » (`THEME_CATEGORIES` dans `build.py`), à côté de « Par fonction » et « Par traité » ; un autre thème s'ajouterait de la même façon (Kodachim, Taharot pour les autres ordres).

## Kodachim : le second thème

La catégorie `kodachim` (« Kodachim (sacrifices, abattage, Temple) ») est le deuxième thème du groupe « Par thème », construit comme Zeraïm. Kodachim est l'ordre de la Michna sur les sacrifices et le Temple ; à la différence de Zeraïm, **le Talmud de Babylone en commente huit traités** (Zevaḥim, Menaḥot, Ḥoulin, Bekhorot, Arakhin, Temoura, Kritout, Meïla) et une partie de Tamid ; Middot et Kinnim n'ont que la Michna. La catégorie regroupe donc le vocabulaire de ces onze traités : les espèces de sacrifices, leur service (abattage, sang, offrande), les intentions qui les invalident, les offrandes de farine, le mobilier et les lieux du Temple, les premiers-nés, les évaluations et les vœux, les fautes qui valent le karet, l'abattage rituel et les interdits de nourriture. Un nom de traité est une entrée (« Zevaḥim », « Menaḥot »…), et un mot qui sert aussi de nom de traité (Temoura, Meïla, Tamid) le dit dans sa remarque. Un thème s'ajoute dans `THEME_CATEGORIES` de `build.py` (et dans `CATEGORIES`, `fr.json` et `relecture.py`). Le troisième thème, Taharot, couvre le dernier ordre qui n'avait pas de catégorie propre ; Nachim, Nezikin et Moed sont déjà couverts par plusieurs traités.

## Taharot : le troisième thème

La catégorie `taharot` (« Taharot (pureté et impureté) ») est le troisième thème du groupe « Par thème ». Taharot est l'ordre de la Michna sur la pureté et l'impureté rituelles : de ses douze traités, **le Talmud de Babylone ne commente que Nidda**. Le thème regroupe les noms des traités (Kélim, Ohalot, Négaïm, Para, Miqvaot, Nidda, Makhchirin, Zavim, Tevoul Yom, Yadayim, Oqtsin), les degrés et les sources d'impureté (père d'impureté, mort, reptile, zav, nidda, tsaraat), les objets et la matière (récipient de terre, de bois, de métal), les purifications (bain rituel, aspersion, vache rousse, attente du soir) et quelques règles célèbres (le doute d'impureté, le mort sans personne pour l'enterrer, les livres saints qui rendent les mains impures). Les remarques citent surtout des versets du Lévitique et des Nombres ; les renvois à la Michna (Kélim 1:1 et 1:4, Miqvaot 7:1, Makhchirin 6:4, Yadayim 3:5, Nazir 7:1, Tohorot 6:1) sont à vérifier.
