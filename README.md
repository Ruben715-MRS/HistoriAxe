# HistoriAxe

Quiz chronologique d'Histoire — PWA & app iOS native (Capacitor).

## Où est quoi

| Dossier | Contenu |
|---|---|
| `index.html`, `css/` | l'app (un seul HTML, ses écrans `#screen-*`) et ses styles |
| `js/` | le code, chargé dans l'ordre d'`index.html` (voir `tests/scripts-shell.test.js`) : modules `js/*.js`, `js/app/*.js` (réglages, navigation, frise, fiche…) et `js/modes/*.js` (un fichier par mode de jeu) |
| `data/fr.json` | **la source** du contenu français ; `data/pack/fr/` en est la version découpée que l'app télécharge (`npm run build:pack`) ; `data/<lang>.json` : packs de démonstration |
| `assets/` | images de tuiles (WebP), portraits (JPEG), polices, cartes (`geo/`), MapLibre, Récits (`recits/`, charte : `docs/recits-charte.md`) |
| `api/` | fonctions serverless Vercel (classement, défis, ligue, duels, synchronisation) |
| `tests/`, `e2e/` | `npm test` (sans navigateur) et `npm run test:e2e` (Playwright) |
| `scripts/` | outils de contenu et de build — voir `scripts/README.md` |
| `docs/` | journaux détaillés (panthéons, portraits) |
| `ios/` | projet Xcode (Capacitor) |
| `ui/` | textes de l'interface par langue (`ui/<lang>.json`) et maquettes de design |

## Backend — Classement mondial & synchronisation cloud

Le Quiz historique du jour dispose d'un vrai backend (fonctions serverless Vercel +
Postgres) : classement mondial validé côté serveur, et sauvegarde cloud de
la progression (XP, badges, série, points faibles/SRS, favoris, contenu
personnalisé).

### 1. Créer une base Postgres

N'importe quel Postgres fonctionne (le code utilise `pg`, aucune dépendance
propriétaire). Deux options gratuites qui s'intègrent bien à Vercel :

- **[Neon](https://neon.tech)** — créez un projet, copiez la *connection
  string* (`postgres://...?sslmode=require`).
- **[Supabase](https://supabase.com)** — créez un projet, Project Settings →
  Database → Connection string (mode "Transaction" recommandé pour du
  serverless).

### 2. Configurer Vercel

Dans votre projet Vercel → **Settings → Environment Variables**, ajoutez :

| Variable       | Valeur                                             |
|----------------|-----------------------------------------------------|
| `DATABASE_URL` | La connection string Postgres de l'étape précédente |

C'est la **seule** variable requise. Les tables (`players`, `daily_scores`,
`weekly_challenge_scores`, `player_progress`) sont créées automatiquement au
premier appel d'une fonction API (voir `api/_lib/db.js: ensureSchema`) —
aucune migration manuelle n'est nécessaire. Le schéma est aussi documenté
dans `api/_lib/schema.sql` si vous préférez l'exécuter vous-même.

Redéployez (ou déclenchez un nouveau déploiement) après avoir ajouté la
variable.

### Comptes joueurs (Supabase Auth)

Connexion facultative par e-mail + mot de passe, lien magique par e-mail ou
Google (Apple : à configurer avec le compte Apple Developer). Le client
(`js/auth.js`) parle directement à Supabase Auth ; le serveur
(`api/account.js`) vérifie le jeton, puis rattache l'appareil au joueur du
compte : tous les appareils connectés partagent alors le même `device_id`,
donc les mêmes scores, classements et sauvegarde. La progression des
appareils est fusionnée (`js/storage.js: mergeSyncableStates`).

Variable Vercel supplémentaire, **secrète**, nécessaire à la suppression de
compte : `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys →
Secret keys). L'URL du projet et la clé « publishable », publiques, sont
dans `js/auth.js` et `api/_lib/auth.js`.

Variable Vercel **secrète** pour l'outil d'administration des propositions de
la communauté : `SUGGESTIONS_ADMIN_KEY` (une longue phrase de passe au choix).
Sans elle, l'outil est désactivé. Une fois la variable ajoutée (et le projet
redéployé), ouvrir `https://histori-axe.vercel.app/admin-propositions.html`,
saisir la clé : on y publie (le récit est paru), masque, remet en vote ou
supprime les propositions des joueurs.

Côté Supabase : Authentication → URL Configuration → Site URL
`https://histori-axe.vercel.app`, Redirect URLs `https://histori-axe.vercel.app/**`.

### 3. App native iOS (Capacitor)

La PWA web fonctionne sans réglage supplémentaire (elle appelle `/api/...`
sur son propre domaine). L'app iOS/Android, elle, charge ses pages depuis un
bundle local (`capacitor://localhost` / `https://localhost`) : il faut donc
indiquer explicitement l'URL de votre déploiement Vercel au moment de builder
l'app native, par une variable d'environnement (injectée dans la copie `www/`
de `js/apiClient.js`, jamais écrite dans le dépôt) :

```sh
HISTORIAXE_API_BASE_URL=https://votre-projet.vercel.app npm run cap:build:ios
```

Sans cette variable, les scripts `cap:*` refusent de construire : l'app native
ne pourrait joindre ni classement, ni synchronisation, ni ligue, ni duels.
`capacitor.config.ts` ne définit plus `server.iosScheme` : Capacitor réserve
`capacitor://` à iOS et rejette `https` (WKWebView n'accepte pas ce schéma).

**Privacy Manifest (obligatoire à la soumission App Store depuis 2024) :**
`ios/App/App/PrivacyInfo.xcprivacy` est fourni (déclare les APIs "required
reason" UserDefaults/FileTimestamp utilisées indirectement par les plugins
Capacitor, et l'absence de tracking). Le format du projet Xcode généré ici
(objectVersion 48, pré-Xcode 16) ne référence pas automatiquement les
fichiers ajoutés au dossier — avant de builder/soumettre, ajoutez-le une
fois dans Xcode : clic droit sur le groupe "App" → *Add Files to "App"...*
→ sélectionner `PrivacyInfo.xcprivacy` (target "App" coché).

### Comment fonctionne l'anti-triche du Quiz historique du jour (et du Défi hebdomadaire)

Le score n'est **jamais** envoyé par le client. Pendant la partie, chaque
placement de carte ({ intervalle choisi, temps de réponse }) est journalisé
(`js/app.js: dailyRoundLog`/`weeklyChallengeRoundLog`, rempli dans
`checkPlacement`). À l'envoi, seul ce journal brut est transmis à
`POST /api/scores` (Quiz historique du jour) ou `POST /api/scores?period=weekly` (Défi
hebdomadaire), qui :

1. retrouve les 10 (ou 30, pour l'hebdomadaire) événements du tirage pour la
   langue donnée, à partir des vraies dates de `data/<lang>.json` ;
2. rejoue la partie coup par coup avec `js/dailyEngine.js` (le même module
   que le client, partagé pour ne jamais diverger) ;
3. enregistre le score ainsi recalculé : pour le **Quiz historique du jour, seul le
   premier envoi compte** (`on conflict do nothing`) ; le client mémorise son
   premier essai du jour (`js/daily.js: registerDailyAttempt`) et c'est
   toujours celui-là qui est envoyé, même après avoir rejoué. Défi hebdomadaire :
   idem, seul le premier envoi par joueur/semaine ISO/langue compte.

Le client joint aussi les **ids du tirage** qu'il a joué (`eventIds`) ; si le
serveur, avec son propre pack, en tire d'autres, il répond 409 plutôt que de
rejouer le journal sur de mauvaises dates. Le tirage classe les événements par
un hachage de (graine + id) (`DailyEngine.pickDailyItems`) : il ne dépend ni de
l'ordre du pack ni, pour l'essentiel, des ajouts de contenu.

Modifier le score en local (DevTools, JS altéré...) n'a donc aucun effet :
le serveur ne fait jamais confiance à un score, seulement aux actions.

Le Défi hebdomadaire (`js/weekly.js`, `api/_lib/weeklyChallenge.js`,
`api/_lib/scoresWeekly.js`, `api/_lib/leaderboardWeekly.js`) est un miroir volontaire
du Quiz historique du jour plutôt qu'une généralisation des mêmes fichiers : plus
difficile (30 événements au lieu de 10), tiré une fois par semaine ISO
(`DailyEngine.getWeeklySeedString`, frontière UTC identique à
`getDailySeedString`) plutôt qu'une fois par jour, mais mêmes règles de jeu
(3 vies, chronométré) et même mécanisme anti-triche. Accessible depuis le
bouton « Défis » de l'écran des catégories, qui déplie un choix entre les
deux plutôt que de lancer directement le Quiz historique du jour comme auparavant. Les
deux thèmes exclus du tirage (calendrier non grégorien — voir
`DailyEngine.EXCLUDED_THEME_IDS`) et les séries consécutives (Quiz historique du jour :
7 jours, trophée « Flamme Éternelle » ; Défi hebdomadaire : 4 semaines,
trophée « Pilier Hebdomadaire », `WEEKLY_CHALLENGE_STREAK_KEY` dans
`js/storage.js`) suivent le même principe des deux côtés, en parallèle plutôt
qu'en partagé — les deux défis ne tournent jamais en même temps, mais des
états séparés évitent toute ambiguïté dans les écrans/journaux partagés
(récap, sync cloud...).

### Points volontairement laissés pour une itération ultérieure

- **Sign in with Apple / Game Center** : intégration native (entitlements
  Xcode, revue App Store) — l'identité actuelle (UUID d'appareil + pseudo)
  couvre déjà le classement mondial et la sync, ceci s'ajouterait en option.
- **Vraie promotion/relégation de ligue** (paliers façon Bronze/Argent/Or
  persistés d'une semaine à l'autre) : la ligue hebdomadaire actuelle
  (`api/league.js`) recalcule un groupe à la volée par hash déterministe et
  réinitialise le classement chaque semaine ISO — volontairement sans job
  planifié ni table de cohortes, voir la section Rétention ci-dessous. Une
  vraie échelle de paliers persistés est un chantier ultérieur.
- **Fusion multi-appareils de la progression** : le modèle actuel est
  "dernière écriture gagne" (voir `api/sync.js`) — suffisant pour la sauvegarde
  de secours / changement d'appareil, pas encore une vraie fusion.
- **Capacitor 7** : les dépendances sont encore en v6 (`^6.0.0`). La v7
  ajoute le support iOS 18/Xcode 16 (SDK le plus récent, régulièrement
  exigé par Apple à la soumission) mais implique une migration native
  (Swift Package Manager, `pod install`/Xcode) qui ne peut être vérifiée
  que sur un Mac avec Xcode — à faire et tester avant une soumission App
  Store.
- **Images des tuiles : fait ; portraits : non.** Les images de catégories et de
  sous-catégories (`assets/images/`) sont en WebP, 1 200 px au plus : 3,3 Mo au lieu
  de 32 Mo (dont cinq doublons horodatés jamais référencés), vérifié par
  `tests/assets-images.test.js`. Les 2 563 portraits (`assets/portraits/`, 62 Mo)
  restent en JPEG : déjà petits (320×400, ~25 Ko), leur passage en WebP ne gagnerait
  qu'environ 26 % (mesuré sur un échantillon) pour un chantier qui touche chaque
  `image.src` de `data/fr.json`, le motif `PORTRAIT_SRC_PATTERN`, la règle de nommage
  du cache de portraits et le script de collecte. `accueil.jpg` et les écrans de
  lancement iOS restent en JPEG (le format exigé pour ces derniers).
- **Télémétrie/monitoring** (crashs, rétention J1/J7/J30, thèmes qui
  plantent) : volontairement absent — le choix d'un prestataire (Sentry,
  Plausible, Firebase Analytics...) engage la politique de confidentialité
  de l'app et mérite une décision produit, pas un ajout silencieux d'un
  service tiers qui recevrait des données de tous les joueurs.
- **`js/app.js` (variables globales)** : l'ancien fichier de 6 500 lignes est
  découpé en `js/app/*.js` (réglages, dates, contenu personnalisé, état,
  navigation, écrans, frise, fin de partie, fiche) et `js/modes/*.js` (un fichier
  par mode de jeu) ; `js/app.js` ne garde que la synchronisation cloud et
  `window.onload`. C'est un découpage **mécanique** : tout reste global, les
  fichiers se chargent dans l'ordre d'`index.html` (qui est celui de l'ancien
  fichier) et `tests/scripts-shell.test.js` vérifie que chaque script existe, est
  précaché par le service worker, et qu'aucun n’appelle à son chargement une
  fonction définie plus loin. La migration vers des modules ES (imports
  explicites) reste à faire, fichier par fichier, avec les tests de bout en bout
  comme filet — le découpage en est l'étape préalable.

## Rétention — onboarding, notifications, série, ligues & duels

- **Onboarding guidé** (`js/onboarding.js`) : des bulles d'aide contextuelles
  (coach-marks), toutes passables d'un seul bouton. **Sept bulles au menu
  principal** (bienvenue, Chemin du Temps, pièces/album/amis/équipe, Défis,
  Réviser, Salle de jeux + Atelier + Atlas, profil), qui éclairent chacune
  leur bouton et reprennent là où on s'est arrêté ; **une** à la première visite
  de la carte des mondes ; **deux** sur l'écran des modes (« Jouer », puis les
  groupes de modes) ; **une** à la fin de la première partie. Chaque pas a un
  identifiant dans `STEPS` ; le tutoriel est terminé quand tous sont vus. Textes
  dans `ui/*.json` (`onboarding.*`, français et anglais ; es, de, it, ja archivées dans la branche `archive/langues-es-de-it-ja`), repli français dans le code.
  Purement local, aucun réglage requis. Rejouable depuis Réglages → « Revoir le
  tutoriel ». `e2e/tutoriel.spec.js` le déroule. **Pour ajouter une fonction au
  tour** : une entrée dans `MENU_TOUR` (cible CSS) et `STEPS`, un texte de repli
  dans `FALLBACK`, et `onboarding.<id>_title` / `_text` en français et en anglais.
- **Notifications locales** (`js/notifications.js`, plugin
  `@capacitor/local-notifications`) : rappel de série en péril, Quiz historique du jour
  disponible, récap hebdo prêt, nudge de duel, et « Ce jour-là dans l'histoire »
  (un rappel à 12 h 30 sur les 14 prochains jours, avec le fait phare du jour ;
  **sur option, décoché par défaut** : proposé une seule fois à la première
  visite de l'écran, `onThisDayMaybeAsk` dans `js/app/onthisday.js`, puis
  réglable dans Réglages ; toucher la notification ouvre l'écran, via
  `extra.route` et `flushRoute()`). Actives uniquement dans l'app
  native iOS (no-op silencieux sur le web/PWA — aucune API de notification
  programmée fiable n'existe côté navigateur sans backend push). Après
  `npm install`, un `npx cap sync ios` est nécessaire pour que le projet Xcode
  embarque le nouveau plugin.
- **Multiplicateur d'XP lié à la série** (`js/gamification.js:
  getStreakXpMultiplier`) : de ×1.0 à ×2.0 selon la série quotidienne en
  cours, retombe à ×1.0 dès qu'un jour est manqué — volontairement sans « gel
  de série » pour garder un vrai enjeu de perte.
- **Récap hebdo/mensuel** (`js/recap.js`) : XP gagné, parties gagnées, jours
  actifs, comparaison à la période précédente. Entièrement local (journal
  compact dans `localStorage`, purgé au-delà de 35 jours), proposé
  automatiquement une fois par semaine ISO.
- **Ligue hebdomadaire** (`api/league.js`) : classement
  d'un groupe d'une trentaine de joueurs par XP **vérifié** cette semaine — celui
  des parties de Quiz historique du jour et de Défi hebdomadaire que le serveur a rejouées
  (l'XP local, invérifiable, n'est plus envoyé ; la table `weekly_xp` est
  abandonnée). Le
  groupe est recalculé à la volée par hash déterministe
  (`player_id` + semaine ISO), sans job planifié ni table de cohortes — voir
  le commentaire en tête du fichier pour les limites connues de cette
  approche volontairement légère.
- **Duels asynchrones entre amis** (`api/duels.js`, table `duels`) : lien/code
  court à partager depuis la modale de résultats du Quiz historique du jour, comparaison
  de score une fois l'adversaire ouvert le lien et joué. Sans infrastructure
  de push serveur (choix assumé pour rester livrable sans APNs), la détection
  « tu as été dépassé » se fait au mieux, à l'ouverture de l'app.

Ces fonctionnalités réutilisent l'infrastructure existante (`DATABASE_URL`,
`api/_lib/db.js: ensureSchema`) : aucune nouvelle variable d'environnement
n'est requise.

## Sommaires (fiches de synthèse dépliables)

Un thème peut porter, à côté de ses événements, un **sommaire**
(`js/mindMap.js`, écran `#screen-mindmap`) : une fiche de révision en
branches et sous-branches dépliables. Les 23 thèmes de la catégorie
« CAPES & Agrégation » en ont un ; leurs sources, ce que le cadrage du jury en dit et les points
à revérifier sont dans `docs/sommaires-capes-agregation.md`.
La frise de ces thèmes compte de 33 à 119 événements chacun (les incontournables ⭐ en tête) et reprend les
événements que le sommaire cite ; leurs descriptions suivent toutes la même forme, en trois phrases — ce
qu'est l'événement et son contexte, puis ce qui le rend déterminant pour le concours, sans le dire en toutes
lettres. Les sources sont dans `scripts/capes/` (voir son README).

Il se prend par la carte « Découverte » de l'écran des modes : pour un
thème qui propose un sommaire, elle ne lance plus la frise au premier tap
mais déplie un choix entre les deux, Frise à gauche et Sommaire à droite —
même principe que le bouton « Défis » de l'écran des catégories. Les
thèmes sans sommaire, c'est-à-dire presque tous, gardent « Découverte »
telle qu'elle était.

Le vocabulaire diffère volontairement entre l'interface et le code :
« sommaire » à l'écran, `mindMap`/`carteMentale` dans les fichiers et les
packs de données, où le terme d'origine est resté plutôt que de réécrire
des centaines de lignes de contenu au profit d'un synonyme.

Il complète la frise sans la remplacer : la frise ordonne par dates, le
sommaire donne la structure thématique (ce qui se joue en parallèle, les
notions transversales, les séries d'exemples comparables d'un empire à
l'autre) que l'ordre chronologique ne montre jamais.

Deux liens le rattachent au reste du jeu plutôt que d'en faire un document
isolé :

- une pastille **« Réviser cet axe »** en bas de branche ou de sous-branche
  prépare exactement l'état de l'écran des axes (voir `js/app.js:
  confirmAxesSelection`) et renvoie sur le choix des modes, filtré sur ce
  seul axe ;
- un **repère chronologique** qui correspond à un événement du thème
  (`eventId`) ouvre sa fiche, la même que depuis la frise.

### Format des données

Le sommaire est un champ facultatif `carteMentale` du thème, dans
`data/<lang>.json` — jamais du HTML : le pack de données ne contient que du
texte, mis en forme par `js/mindMap.js`. C'est ce qui lui permet de suivre
le thème clair/sombre, la taille de texte et la langue de l'interface, là
où un document HTML autonome resterait figé. Le seul balisage accepté dans
un texte est `**gras**` et `*italique*` (titres d'ouvrages).

```jsonc
"carteMentale": {
  "sousTitre": "Histoire moderne — thème d'agrégation",
  "esprit": "Le chapeau de la fiche : ce que le thème demande de savoir.",
  "branches": [
    {
      "titre": "Appropriation et exploitation des ressources",
      "couleur": "gold",          // palette d'axes (AXIS_PALETTE, js/app.js)
      "axe": "Économie coloniale, mines et traite",  // pastille de révision
      "intro": "Une phrase de cadrage.",
      "sousBranches": [
        {
          "titre": "Ressources exportées et économies locales",
          "axe": "…",             // facultatif, si la sous-branche vise un autre axe
          "intro": "…",           // facultatif, une phrase avant la liste
          "items": ["**Métaux précieux** : argent de Potosí…"],
          "tags": ["grandir", "apprendre"]   // au lieu d'items : mots non hiérarchisés
        }
      ]
    },
    {
      "titre": "Repères chronologiques",
      "couleur": "purple",
      "reperes": [
        { "date": "1550-1551", "texte": "Controverse de Valladolid.", "eventId": "a1" }
      ]
    }
  ]
}
```

Une branche porte soit des `sousBranches`, soit des `reperes` ; une
sous-branche porte des `items` rédigés, ou des `tags` — une série de mots
rendue en pastilles, pour une liste que rien ne hiérarchise. Les deux
références vers le reste du thème — l'`axe` d'une (sous-)branche et
l'`eventId` d'un repère — sont validées par `tests/data-schema.test.js` :
une référence morte casse les tests au lieu de ne se voir qu'en dépliant la
bonne branche au bon endroit de l'app.

## Répétition espacée (« À réviser aujourd'hui »)

Cinq boîtes de Leitner (`js/srs.js`) avec un intervalle chacune : **1, 3, 7, 14,
30 jours**. Un événement réussi **à l'échéance** monte d'une boîte et ne revient
qu'à la suivante ; raté, il retombe en boîte 1 et revient le lendemain. L'échéance
se calcule (minuit local du jour de la dernière révision + l'intervalle) : l'entrée
stockée garde sa forme `{ box, lastReviewed, failCount, successCount }`, les
données déjà enregistrées restent valides, rien n'est migré.

Avant ce changement, `lastReviewed` était écrit mais jamais lu : chaque réussite
montait d'une boîte, si bien qu'on « maîtrisait » un événement en quatre bonnes
réponses… en cinq minutes. **Une réussite avant l'échéance ne fait plus rien** (ni
montée, ni report) : c'est le temps entre deux révisions qui fait la mémoire. La
maîtrise affichée dans l'onglet Progression monte donc plus lentement, et c'est
voulu.

Côté écrans : « Réviser (n) » sur l'écran des catégories compte ce qui est **dû
aujourd'hui** ; l'écran de révision s'ouvre sur l'onglet **À réviser** (session de
10/20/30/50 événements, les plus fragiles puis les plus en retard d'abord ;
« Rejouer » en tire la suite), à côté des onglets Points faibles (échecs récents,
immédiatement rejouables) et Progression. Sans rien de dû, l'onglet annonce ce qui
arrive demain.

**Rappel « n événements à réviser »** (app iOS, `js/notifications.js`). Une
notification locale a un texte figé à la programmation : `SRS.planReminders`
calcule donc, pour chacun des **trois prochains jours**, combien d'événements seront à
échéance ce jour-là (si le joueur n'a rien révisé d'ici là) et programme « 🧠 Révisions du
jour — n événements à réviser aujourd'hui » à **18 h 30**, pour les jours où il y en a au
moins **5**. Reprogrammé à chaque ouverture de l'app et à chaque fin de partie, si bien
que le compte annoncé suit ce que le joueur a fait ; un joueur qui n'ouvre plus l'app
reçoit au plus trois rappels, pas une semaine de relances. Ids 1010-1012, annulés avec
les autres rappels quand le réglage Notifications est désactivé ; sans effet sur le web
(voir « Rétention »). Le seuil, l'heure et l'horizon sont dans `SRS.planReminders`.

## Navigation : cinq lieux et une barre d'onglets

Tout partait d'un seul accueil (une vingtaine d'entrées de même poids) et y revenait. L'app se range maintenant
en **cinq lieux**, toujours visibles dans une barre d'onglets (`#app-tabbar`, `js/app/tabs.js`) :

| Onglet | Ce qu'on y fait | Ce qui s'y range |
|---|---|---|
| **Aujourd'hui** (`#tab-today`) | jouer tout de suite | Reprendre (`#btn-resume`), les défis du jour (`#home-challenges`), les révisions dues (`#btn-reviser`), le prochain niveau du Chemin (`#btn-path`), le récit à lire |
| **Histoire** (`#tab-explore`, l'ancien Explorer) | choisir quoi apprendre en histoire | la recherche, les raccourcis Atlas, Grande Frise, Favoris, Récits, Découvrir (`#home-chips`), les catégories (`#cat-grid`) ; dessous (`#history-more`) : **Jouer** (la Salle de jeux), **Lire et explorer** (Récits, Atlas des événements) et les **13 outils d'histoire**, repliés (`#history-tools`) |
| **Géographie** (`#tab-geo`, `#screen-geo`) | choisir un territoire | l'écran des territoires (voir « Écran Géographie ») et l'atlas de géographie |
| **Chemin** (`#tab-path`) | progresser pas à pas | le Chemin du Temps, avec la Boutique, l'Album et les pièces (`#path-rewards`) |
| **Moi** (`#tab-me`, `#screen-me`) | suivre et régler | le compte, le grade, Profil et trophées, la ligue, la progression, les amis, l'équipe, les réglages |

- **L'histoire et la géographie à égalité** : l'ancien onglet « Atelier » (Salle de jeux et outils) a été réparti. Les jeux et
  outils d'histoire sont sous les catégories de l'onglet Histoire (les outils repliés par défaut, sur une ligne) ; l'Atlas des pays,
  la carte physique et l'atlas des écritures dans l'onglet Géographie ; les cartes historiques dans les deux. La clé de l'onglet
  Histoire reste `explore` (code, tests, liens). Un ancien lien vers l'Atelier (`openTab('atelier')`, `openTools()`, notification
  « Ce jour-là », widget) ouvre l'onglet Histoire, outils dépliés. Une **bulle unique** (`tabsNoticeMaybe`, clé
  `historiaxe_tabs_geo_notice_v1`) dit, une fois, à qui avait déjà l'app (tutoriel fini avant ce lancement) où sont passées les
  entrées de l'Atelier ; un nouveau joueur ne la voit jamais.
- **« Aujourd'hui » et « Histoire » sont deux vues du même écran** (`#screen-categories`, attribut `data-home-tab`,
  variable `homeTab`). Tout le code qui « revient à l'accueil » par `showScreen('screen-categories')` retrouve ainsi
  la vue d'où l'on venait : après un défi, « Aujourd'hui » ; après une liste de thèmes, « Explorer ».
  `openHomeTab('today' | 'explore')` choisit la vue.
- **La barre suit l'écran visible**, pas les appels à `showScreen` (un `MutationObserver` sur la classe des écrans) :
  elle n'apparaît que sur les écrans listés dans `TAB_SCREENS`, et disparaît en partie, dans une leçon ou un outil.
  Un écran partagé (Boutique, Amis, Récits…) garde allumé l'onglet d'où l'on vient.
- **Trois dispositions, une seule barre** : en bas sur téléphone et tablette debout ; en colonne de 220 px à gauche
  à partir de 1 024 px de large ; en rail d'icônes à gauche sur un téléphone couché. La variable CSS `--tabbar-left`
  décale ce qui est fixé au bord gauche (le bouton retour).
- **La racine d'un onglet n'a pas de flèche de retour** (Géographie, carte des mondes) : on en sort par la barre.
- **Les profils** (`js/viewProfileCore.js`) choisissent les onglets (`tabs`), le contenu de « Aujourd'hui »
  (`todayItems`) et les raccourcis d'« Histoire » (`exploreItems`). Barre : **Aujourd'hui · Histoire · Géographie · Chemin · Moi** ;
  le profil « Concours » remplace l'onglet Chemin par **Réviser** (Aujourd'hui · Histoire · Géographie · Réviser · Moi : le CAPES et
  l'agrégation d'histoire-géographie évaluent aussi la géographie) et n'affiche ni défis ni Chemin.
- **Une action mise en avant** en tête de « Aujourd'hui » (carte bleu nuit) : reprendre le dernier thème ; à défaut,
  le prochain niveau du Chemin ; à défaut, « Choisissez un premier thème ».
- Une pastille sur l'onglet « Aujourd'hui » reste allumée tant qu'un défi classé du jour reste à jouer
  (`refreshTabBadges`).
- Les tuiles de catégories portent leur texte **sous** l'image (`.cat-tile`) : lisible sur toutes les photos.

### Harmonisation visuelle

- **Une couleur par famille de modes**, pas une par carte : bleu nuit (La frise), sarcelle (Explorer), terre cuite
  (Défis), ardoise (Outils). Les jetons `--fam-*` et la variable `--fam` de chaque `.modes-group` portent la couleur ;
  le même repère coloré précède le titre du groupe. Un mode verrouillé reste gris.
- **Une pastille pour les icônes emoji** (`.arcade-card-icon`, 44 px) : les emojis changent de dessin d'un appareil à
  l'autre, rangés dans la même pastille ils se lisent comme une famille.
- **Le serif** (`--font-year`) pour les noms de thèmes, de catégories et l'action du jour ; Inter pour l'interface.

### La frise des époques d'Explorer (filtre)

Sous les raccourcis d'Explorer, un axe à sept pastilles : **Tout**, Antiquité (jusqu'à 476, Préhistoire comprise),
Moyen Âge, Temps modernes (1492-1789), XIXᵉ siècle (1789-1914), XXᵉ siècle (1914-1991), Depuis 1991. « Tout » montre les
catégories ; une époque montre **les thèmes qui la traversent**, groupés par catégorie (huit par groupe, le reste se
déplie), et filtre aussi la recherche.

- **L'époque d'un thème se déduit des dates de ses événements** (`js/eraFilterCore.js`, module pur testé dans
  `tests/eraFilterCore.test.js`), jamais d'un rattachement écrit à la main : il se périmerait à chaque ajout de contenu.
  Un thème appartient à une époque quand elle porte au moins 15 % de ses événements ou au moins 5 d'entre eux ; un
  thème qui traverse les siècles figure donc dans plusieurs époques, un thème court dans une seule. Dans une liste, les
  thèmes dont l'époque est le cœur passent d'abord.
- Sur le contenu actuel (858 thèmes, tous datés), chaque époque en retient de 100 à 570 ; la Préhistoire seule n'en
  aurait que 3, d'où sa fusion avec l'Antiquité.
- L'état (`exploreEra`) est retenu d'une visite à l'autre de l'onglet, pas d'une session à l'autre.

### Mises en page larges (iPad, site)

- **Listes sur deux colonnes dès 720 px de large, trois dès 1 500 px** : `.arcade-menu` (Atelier, Salle de jeux, Moi),
  la Boutique (`.shop-list`, titres de section sur toute la largeur) et les Récits (`.recits-list`). L'écran des modes
  ne change pas : les cases de « La frise » gardent la largeur de celles des autres groupes. Sous 720 px, rien ne change.
- **La partie grandit avec la fenêtre** : `--zoom-level` vaut `currentZoom × wideZoomBase()` (`js/app/modal.js`).
  `wideZoomBase()` est 1 sous 900 × 560 px (téléphone inchangé) puis monte jusqu'à 1,5 selon la largeur et la hauteur ;
  le réglage A− / A+ du joueur se multiplie à ce facteur. La largeur d'un repère de la frise horizontale, ses badges, la
  carte de la main et la largeur de la frise verticale suivent la même variable.

## L'écran des modes et « Reprendre »

L'écran des modes d'un thème tenait 18 cartes sur 3 500 px : « Classique », le
mode principal, démarrait sous le pli (894 px pour un écran de 727). Il s'ouvre
maintenant sur un grand bouton **Jouer** (partie classique, un tap), puis
**La frise** (Entraînement, Classique, Chrono, Expert), puis trois groupes
repliables — **Explorer** (Découverte, Pendant ce temps, Qui est-ce ?),
**Défis** (Quiz, Blitz, Curseur, Intrus, Remise en ordre, Avant/Après, Périodes,
Fil du temps, Trouve l'écart, puis Expédition en dernier), **Outils** (Sélection,
Ajouter, Multijoueurs).
Le bouton **Jouer** lance le **mode favori** du joueur — Réglages › « Mode du bouton
Jouer », `appSettings.playMode`, retenu jusqu'à ce qu'il le change ; Classique par
défaut (`js/app/play-mode.js: PLAY_MODES`). Un mode favori indisponible sur le thème
affiché (Chrono ou Expert verrouillés, Qui est-ce ? sans assez de portraits) retombe
sur Classique, et le libellé du bouton le dit. « La frise » reprend les cases des
autres groupes (deux colonnes sur toute la largeur du groupe).
Tout est déplié par défaut ; un groupe replié le reste d'une visite à l'autre
(`MODES_GROUPS_KEY`, `initModesGroups`). Les identifiants `#mode-card-*` n'ont pas
changé. Mesuré : 2 580 px au lieu de 3 540, « Classique » à 344 px.

L'onglet « Aujourd'hui » affiche en tête une carte **Reprendre** vers le dernier thème
ouvert (`lastThemeSave` dans `openThemeAt`, clé `LAST_THEME_KEY`, propre à
l'appareil et hors synchronisation). Elle ouvre le thème là où on l'avait
laissé : choix des axes s'il en a, sinon écran des modes. L'écran d'accueil
(l'image affichée pendant le chargement, quittée toute seule) n'en porte pas.

## L'Expédition : huit épreuves, trois vies pour tout le parcours

Au lieu de choisir un mode parmi vingt, le joueur enchaîne **huit épreuves** sur le thème
affiché (carte « Expédition » en dernier des Défis, ou comme mode favori du bouton
Jouer) : deux faciles (Quiz, Avant/Après), trois moyennes (frise Classique, Périodes,
Intrus), trois difficiles tirées parmi Curseur, Remise en ordre, Trouve l'écart et Fil du
temps — jamais deux fois le même mode (`planExpeditionStages`). **Trois vies pour tout le
parcours** : ce qu'on perd dans une épreuve manque à la suivante ; la dernière vie perdue
interrompt l'expédition. Il faut au moins 12 événements dans le thème.

Les modes sont de **vrais modes**, lancés par leurs fonctions d'origine ; `js/app/expedition.js`
ne touche à aucun moteur sauf par trois points d'accroche : `startingLives()` (les vies au
lancement d'une épreuve, au lieu d'un `3` écrit en dur dans chaque mode),
`expeditionCap(liste, mode)` (une épreuve fait 2 à 6 questions, pas une partie entière) et
`expeditionOnStageEnd(gagné)`, appelée au début d'`endGame` : la fin d'une épreuve rend la main
au parcours, qui garde vies et points. Un mode qui manque de matière sur le thème (il le dit
par une alerte) est détecté et l'épreuve passée sans pénalité. L'XP est versée une fois, à
la fin du parcours.

**Jokers**, gagnés après la 3ᵉ et la 6ᵉ épreuve : « passer l'épreuve » et « regagner une vie »
(jamais au-delà de trois). Ils ne dépendent d'aucun moteur — c'est pourquoi les « révéler le
siècle » et « changer la carte » imaginés au départ ne sont pas faits : chacun aurait demandé
un branchement par mode. Quitter en pleine épreuve abandonne le parcours. Le partage donne
une ligne de carrés (🟩 réussie, ⏭ passée, 🟥 échouée, ⬜ non atteinte).

## Le Chemin du Temps : un parcours commun, niveau après niveau (prototype)

Le jeu libre laisse tout choisir (834 thèmes, une vingtaine de modes) : il n'y a pas d'« étape
suivante », donc pas de raison évidente de revenir demain. Le Chemin du Temps ajoute le contraire :
**une carte unique, la même pour tous, qu'on gravit niveau après niveau** — le premier en bas, le boss du
monde en haut, le chemin parcouru qui se colore en vert, le reste en pointillé. Il **complète** le jeu
libre, il ne le remplace pas (carte « Chemin du Temps » en tête de l'écran des catégories).

- **Des mondes empilés**, qu'on gravit l'un après l'autre (le premier en bas) : un monde s'ouvre quand le
  boss du précédent est vaincu. **21 mondes** sur le chemin principal (le Monde 0, puis la Préhistoire, l'Égypte
  et l'Orient ancien, la Grèce, Rome en deux mondes, et la France de 481 à nos jours sur le modèle des
  collections Belin) et **5 îles bonus** (voir plus bas). Un monde fermé se replie en un simple en-tête : seul
  le prochain est dessiné en entier. La liste, avec les bornes et les thèmes de chaque monde, est dans
  `docs/chemin-du-temps-mondes.md`.
- **Mondes chrono-thématiques** : un monde a des bornes ET des thèmes où puiser (la Grèce ne tire que dans les
  thèmes grecs, pas dans tout ce qui s'est passé dans le monde à la même époque). La Grèce et Rome se
  chevauchent dans le temps ; c'est voulu (idée n° 3 du Monde 0 : diviser le temps est un choix).
- **Un niveau = une tranche de temps** : 12 repères, un par douzième de la tranche, jamais plus de 2 par année
  (3 en période dense). Le **boss** est la révision du monde : 20 repères répartis sur tous ses niveaux.
- **Un niveau = une mini-expédition** de 3 épreuves (6 pour le boss), 3 vies pour tout le niveau. Les
  épreuves sont de vrais modes (Quiz, Avant/Après, frise Classique, Périodes, Curseur, Remise en ordre) :
  la difficulté monte d'un niveau à l'autre en changeant leur mélange. Pas d'Intrus : il s'appuie sur les
  axes d'un seul thème.
- **Étoiles** : ★ pour finir, ★★ avec deux vies gardées, ★★★ sans la moindre erreur. Elles ne redescendent
  jamais en rejouant. Un niveau s'ouvre en réussissant le précédent (une étoile suffit) ; le **boss**
  demande en plus la moitié des étoiles possibles des niveaux du monde (`bossStarsRequired`) — de quoi
  rejouer un peu sans bloquer. Le boss offre une vie à mi-parcours (joker de l'Expédition).
- **Récompense** : XP du niveau (`PathCore.levelXp` : fraction des points, prime de réussite et d'étoiles,
  prime au premier passage, boss plus généreux), et la réussite d'un niveau **compte pour la série
  quotidienne**.
- **Contenu sans saisie à la main.** Les événements d'un niveau sont tirés des thèmes de son monde, dans sa
  tranche de temps, **un par douzième de la tranche** (répartition régulière), en préférant les
  **incontournables** (`theme.essentiel`) puis les repères **connus** : un événement que plusieurs thèmes
  racontent (même année, même nom propre dans le titre — `fame`) passe avant un événement cité par un seul
  thème. Le tirage est **déterministe** (hachage de l'id de niveau et de l'id d'événement) : même niveau,
  mêmes repères, pour tous et à chaque visite — c'est ce qui en fait une mission. Un événement ajouté au pack
  peut entrer dans un niveau sans toucher au code. Le contenu du joueur et le thème exclu des défis (calendrier
  non grégorien) sont ignorés.
- **Un fait n'apparaît qu'une fois.** Un même fait existe souvent sous plusieurs identifiants (la proclamation
  de la République dans trois thèmes) : `cluster` relie les événements de la même année qui partagent un nom
  propre ou la moitié de leurs mots, et un monde n'en tire qu'un.
- **Les bornes des niveaux sont figées** dans `js/pathWorlds.js` (généré par `scripts/path_plan.js --write`) :
  l'identifiant d'un niveau (`grece-3`) et les étoiles gagnées dessus en dépendent, un ajout de contenu ne
  doit donc pas les déplacer.

### La leçon de fin de niveau

Quand un niveau est **gagné**, l'écran de fin propose (sans l'imposer) un bouton « 📖 Revoir ce qu'on a vu » ; la
même leçon se relit depuis la fiche du niveau sur la carte, dès qu'il a une étoile. Un niveau perdu n'en propose pas.
L'écran (`#screen-level-recap`, `js/app/levelRecap.js`) a deux couches :

- **automatique, pour les 203 niveaux** (`js/pathRecapCore.js`, pur, testé) : les repères du niveau dans l'ordre du
  temps avec une phrase de leur fiche (`firstSentence`), les incontournables marqués ⭐, et un bloc **« À revoir »**
  en tête avec les repères sur lesquels le joueur s'est trompé (`expedition.missed`, alimenté à la fin de chaque
  épreuve depuis l'historique de session) ;
- **rédigée** (`js/pathRecaps.js`, qui réunit `pathRecapsAntiquite.js`, `pathRecapsMoyenAge.js`,
  `pathRecapsModernes.js`, `pathRecapsIles.js`) : une entrée par niveau, `{ text, keys }` — le fil conducteur
  (3 à 5 phrases) et 2 à 3 idées à retenir. Le texte raconte la **période** du niveau et ne promet aucun repère
  précis (les repères dépendent du pack) ; au boss, il fait le bilan du monde. Un niveau sans entrée n'a que la
  couche automatique ; un test (`tests/path-recap.test.js`) vérifie que **tous** les niveaux en ont une. Monde 0
  compris : ses niveaux 3, 4 et 6 n'ont pas de repères, leur leçon n'est que du texte.

Contenu en français seulement (comme les leçons du Monde 0). **Tout ce contenu est à relire par un enseignant.**

### Les dates sont des années : « tiers » pour les périodes denses

Les dates du jeu sont des **années**. Deux événements de 1916 ne se départagent pas, et plusieurs modes (Avant/
Après, Remise en ordre, Écart, Fil du temps) ne gardent qu'un événement par année. Un niveau doit donc couvrir
**au moins 6 années** : on ne peut pas faire un niveau par année de guerre. Pour qu'une période dense (le XXe
siècle compte cinq fois plus d'événements que l'Antiquité) ait plus de niveaux, une même tranche en donne
plusieurs (`tiers`) : le premier prend les événements les plus connus, le suivant les suivants, et ainsi de suite,
avec des épreuves plus dures. Exemples : la Révolution et l'Empire (3 tranches × 2), la Grande Guerre (1 tranche
de 6 ans × 3 niveaux). **La Grande Guerre court de 1914 à 1919** : le traité de Versailles en est la fin
officielle, l'armistice de 1918 n'en est que la fin des combats.

### Les îles bonus

Facultatives, elles évitent la monotonie d'une époque : **une île s'ouvre quand le joueur a réussi la moitié de
son monde d'attache** (le niveau `opensAfter`), et l'écran de fin du niveau qui l'ouvre l'annonce. Elle a sa
propre piste (ses niveaux, son boss, ses étoiles), s'ouvre depuis une carte sous l'en-tête de son monde, et la
flèche de retour revient à la carte des mondes. Le chemin principal ne propose jamais une île d'office, et le
boss d'une île ne mène nulle part.

| Île | Attachée à | Niveaux |
|---|---|---|
| 🐉 La Chine impériale | La Grèce antique | 6 + boss |
| 🌽 Les Amériques précolombiennes | La France avant la France | 5 + boss |
| 🕌 L'Islam et l'Empire ottoman | Féodalités | 6 + boss |
| 🗾 Le Japon | Les Renaissances | 5 + boss |
| 🌍 Histoires d'Afrique | La République et les empires | 5 + boss (jusqu'aux indépendances : après 1962, les thèmes africains ne racontent presque que des coups d'État) |

### Le Monde 0 : « Le temps des historiens »

Le chapitre introductif de Seconde sur la périodisation, et en même temps le **tutoriel du jeu**. Il est en
bas de la carte, avant la Préhistoire, qu'il ouvre quand son boss est vaincu. Un joueur qui connaît déjà peut le
**passer** (« Je connais déjà : ouvrir « La Préhistoire » ») : le monde suivant s'ouvre, le Monde 0 reste jouable.
Un monde déjà commencé n'est jamais reverrouillé.

| Niveau | Contenu |
|---|---|
| 1. Premiers pas sur la frise | Avant/Après + frise, sur 8 repères connus : **on joue tout de suite, sans leçon** |
| 2. Avant et après Jésus-Christ | leçon (pas d'an 0, compter à rebours) + Avant/Après autour de l'an 1 |
| 3. Compter les années | leçons : les ères (Hégire, calendrier hébraïque, an I) ; la réforme grégorienne |
| 4. Calendriers et fêtes | leçons : solaire / lunaire / luni-solaire, Nouvel An ; temps cyclique et temps linéaire |
| 5. Siècles et millénaires | leçon (les pièges : 1900, 2000, av. J.-C.) + Périodes & Ères |
| 6. Les noms des périodes | leçons : chrononymes ; les échelles du temps (Braudel, Hobsbawm) |
| 7. Où commence une période ? | leçon (bornes et critères : 476/496, 1453/1492, Le Goff) + frise des bornes du thème « Périodisation historique » |
| Boss · L'épreuve du temps | révision de toutes les leçons + frise + remise en ordre |

**Mini-jeu du niveau 4 : la roue des fêtes** (`js/app/wheel.js`, écran `#screen-wheel`, données et règles dans
`js/calendarWheel.js`). Un bouton de la fiche du niveau 4 l'ouvre, même avant que le niveau soit débloqué ; il est
**à côté** du niveau : il ne donne pas d'étoiles au Chemin et ne bloque rien. Un cercle de douze parts (les douze
mois d'un calendrier, écrits à plat sur la jante) et, dessous, les fêtes dans le désordre : on touche une fête, puis le
mois où elle tombe. On tourne la roue en la glissant horizontalement, avec les boutons ↺ ↻ ou les flèches du clavier.
Trente-huit roues, en deux familles choisies par deux boutons, **Religieux** et **Civil** : chacun ouvre la liste de ses calendriers,
par ordre alphabétique (choisir un calendrier referme la liste).

- **Religieux (8)** : bahaïsme, bouddhisme, christianisme, hindouisme, islam (mois de l'Hégire), judaïsme (mois de Tichri à Elloul),
  sikhisme (mois Nanakshahi), zoroastrisme (mois persans). Les calendriers bahaï (19 mois de 19 jours) et bouddhiste (un calendrier
  lunaire par pays) ne tiennent pas dans douze parts : leurs fêtes sont rangées dans les mois grégoriens.
- **Civil (30)** : Afrique du Sud, Algérie, Allemagne, Argentine, Australie, Autriche, Brésil, Canada, Chine, Colombie, Congo (RDC), Corée du Sud,
  Égypte, Espagne, États-Unis, France, Grèce, Inde, Indonésie, Italie, Japon, Maroc, Mexique, Nigéria, Royaume-Uni, Russie, Suisse,
  Tunisie, Turquie, Vietnam. Les fêtes musulmanes (Aïd…), qui parcourent toute l'année, n'y figurent pas : elles sont dans la roue de l'Islam.

Une **fête mobile** (Pâques, Pentecôte, Nouvel An lunaire…) accepte deux mois consécutifs, la date changeant chaque année. Après deux erreurs sur la
même fête, le jeu en donne la date. 3 étoiles jusqu'à 1 erreur, 2 jusqu'à 4, 1 ensuite ; le meilleur résultat de chaque roue
est gardé sur l'appareil (`historiaxe_wheel_v1`, hors synchronisation). Pour ajouter un calendrier ou une fête : le
tableau `CALENDARS` de `js/calendarWheel.js` (douze mois, un emoji unique par fête : `tests/calendarWheel.test.js`
le vérifie). **Tout ce contenu est à relire par un enseignant.**

**Autres mini-jeux du Monde 0** (tous facultatifs, sans étoiles au Chemin, dans la fiche du niveau) :

- **Le convertisseur d'ères** (niveau 3, `js/app/eras.js`, `js/eraConverter.js`) : une année de notre calendrier est donnée, on
  fait coulisser la règle d'une autre ère (juive, Hégire, républicaine, romaine, bouddhique, persane, ères japonaises Meiji à
  Reiwa) jusqu'à l'année correspondante. Là où l'ère change en cours d'année (juive, républicaine, persane), les deux réponses
  valent ; l'Hégire (années lunaires) accepte un an d'écart. La règle de conversion est expliquée après chaque réponse. 8 questions,
  3 étoiles jusqu'à 1 erreur, meilleur résultat gardé sur l'appareil (`historiaxe_eras_v1`).
- **Le Tetris des siècles** (niveau 5, et salle d'arcade) : des événements tombent dans cinq colonnes (Antiquité, Moyen Âge,
  Temps modernes, 1789-1914, depuis 1914) ; on choisit la colonne (boutons, tap, flèches). Bien rangé : vert ; sinon rouge, et le
  bloc reste. Une ligne de cinq blocs verts disparaît. Les années proches de 476 et de 1453-1492 sont exclues (bornes discutées).

**La salle de jeux** (`js/app/arcade.js`, écran `#screen-arcade` : l'identifiant a gardé l'ancien nom « salle d'arcade ») : une carte sous
« Le Chemin du Temps » sur l'écran des catégories. Un seul écran, trois sections, seize jeux (plus, en tête, trois cartes de jeux géographiques), et sur chaque carte ce que le joueur y a fait
(meilleur score, étoiles, calendriers terminés) :

| Section | Jeux | Principe |
|---|---|---|
| **Mini-jeux** | le quiz des fêtes (Nouvel An chinois, poisson d'avril, Halloween, calendrier de l'Avent), la roue des fêtes, le convertisseur d'ères, les siècles en chiffres romains | courts, liés à une notion du cours, avec des étoiles (aussi proposés dans la fiche de leur niveau du Monde 0) |
| **Jeux d'arcade** | Snake, Tetris, Pac-Man, Space Invaders, Casse-briques des repères, Flappy Clio, Course de chars de la frise | de l'adresse en temps réel, un score à battre |
| **Jeux de réflexion** | Memory, Qui suis-je ?, Cause ou conséquence ?, Chasse aux anachronismes, Pendu des dates | au tour par tour, sans minuteur |
| **Jeux religieux** | Mots hébreux essentiels, Mots de la Guémara, Maîtres et élèves | vocabulaire hébreu et araméen, et la chaîne des maîtres ; au tour par tour, sans minuteur |

**Profil « Religieux » : bouton « Réviser »** (accueil, huitième bouton, à la place de « Atelier », qui passe dans « Profil et Trophées ») : il ouvre directement la Salle de jeux réduite à la section « Jeux religieux » et à la roue des fêtes placée en tête (quatre jeux). La roue retrouve sa place dans « Mini-jeux » à la sortie ; « Retour » ramène à l'accueil et rétablit la salle entière. La fonction est `openReligiousGames` / `arcadeFocusEnter` (`js/app/arcade.js`), le bouton est `#btn-religious-games` (`js/app/categories.js`), la liste est `RELIGIEUX_ROW_2` (`js/viewProfileCore.js`). Le bouton « Réviser » reste aussi dans « Profil et Trophées », où il mène aux révisions comme avant.

**Profil « Religieux » : bouton « Sainteté »** (accueil, quatrième bouton de la première rangée, emoji 🐑 ; ex-« Sacrifices ») : comme « Généalogie » et « Dictionnaires », il déplie deux choix sous la rangée, un seul volet ouvert à la fois (`#holiness-picker`, `js/app/categories.js`) : **« Sacrifices » (קרבנות)** ouvre « Offrandes et sacrifices » et **« Unions » (עריות)** ouvre « Statuts et unions » ; « Retour » ramène à l'accueil. L'identifiant d'outil reste `korbanot` dans la disposition du profil (`js/viewProfileCore.js`) ; le bouton rond a pour id `btn-holiness`.

**Profil « Religieux » : la roue des fêtes s'ouvre sur « Judaïsme »** (`CalendarWheel.defaultCalendarId(profil)`, `js/calendarWheel.js` ; `openWheel`, `js/app/wheel.js`) : tant que le joueur n'a pas choisi lui-même un calendrier, la roue s'ouvre sur le calendrier de son profil, le calendrier juif pour « Religieux » et le calendrier chrétien (comme depuis toujours) pour les trois autres profils ; dès qu'il en choisit un, ce choix est gardé jusqu'à la fermeture de l'appli.

Les jeux d'arcade portent sur les événements connus du pack chargé (incontournables, un seul par fait) ; les jeux de réflexion sont décrits plus bas.

**Mini-jeux sur des axes choisis** : sur l'écran des axes d'un thème, le bouton **Mini-jeux** (à droite de « Continuer avec ces axes », actif dès qu'un axe est coché) ouvre la salle sur les seuls événements des axes cochés. Ici, **tous** les événements entrent, incontournables ou non (`ArcadeCore.themePool`, un seul par identifiant). La bannière indique le thème, les axes et le nombre d'événements jouables. Seuls les jeux à vivier restent affichés (Snake, Tetris, Pac-Man, Space Invaders, Casse-briques, Flappy Clio, Course, Mémoire, Pendu) ; un jeu qui refuse le vivier (`game.empty`) est grisé avec sa raison : Tetris et Space Invaders exigent des événements dans chaque grande période de l'histoire, les autres un nombre suffisant d'événements distincts. Les records de chaque sélection d'axes sont rangés à part (`historiaxe_arcade_scope_v1`, clé `ArcadeCore.scopeKey` : le thème et les axes triés), car un score sur cinq axes ne se compare pas à un score sur un seul. Quitter vers les catégories, les thèmes ou le Chemin efface la portée ; la salle de l'accueil est toujours complète.
Un jeu rend la main à l'écran d'où on l'a ouvert (`gamesBackTo` : la salle de jeux, ou le Chemin). Pour ajouter un jeu : une carte dans la section
voulue de `#screen-arcade`, ses textes dans `ui/fr.json`, et sa ligne dans `renderGamesHub`.

- **Snake chronologique** : quatre pastilles lettrées (couleur *et* lettre) et leur légende ; il faut les manger du plus ancien
  au plus récent. Une erreur, un mur ou sa queue : une vie en moins (3). Flèches, boutons ou glisser du doigt.
- **Tetris des siècles** (ci-dessus).
- **Pac-Man de la frise** : un labyrinthe (même grille pour toutes les manches), cinq pastilles qui portent des années, une consigne
  qui nomme un événement. Il faut manger la pastille de SA date ; une autre année coûte une vie et dit de quel événement elle est.
  Les fantômes (un de plus à chaque manche, jusqu'à trois) avancent un pas sur deux et poursuivent Pac-Man, avec une part de hasard.
- **Space Invaders des anachronismes** : sous l'intitulé d'une période, des cartes-événements descendent sur trois voies. On place le
  vaisseau sur une voie et on tire sur la carte la plus basse ; il faut abattre les événements HORS de la période et laisser passer
  les autres (tirer sur un événement de la période, ou en laisser passer un hors période, coûte une vie). Chaque tir ou carte
  passée est expliqué en une phrase. Le temps est un flottant (secondes) : `invStep(état, dt)` est pur et testé avec des `dt` simulés.

- **Casse-briques des repères** (`ArcadeExtraCore.createBreakout`, `js/app/arcade-extra.js`) : des briques portent des années ; seule la plus ancienne encore
  debout se casse. Toucher une autre brique coûte une vie (3) et la balle repart. La balle accélère de 6 % à chaque brique cassée. Raquette au doigt,
  à la souris ou aux flèches ; un tap lance la balle. Boucle `requestAnimationFrame` dont chaque pas `breakoutStep(état, dt)` est pur.
- **Flappy Clio** (`ArcadeExtraCore.createFlappy`) : Clio vole (un tap = un battement) entre des piliers qui portent des années ; il faut passer par
  l'ouverture qui suit l'ordre croissant, pas par le leurre (une année plus ancienne que la précédente). Le premier pilier n'a qu'une large ouverture
  pour s'échauffer ; trois vies ; huit portes par série, de plus en plus vite. **Stabilité** : la simulation avance par pas fixes de 1/120 s (la
  hauteur d'un battement ne dépend plus de la fluidité de l'écran), la chute est plafonnée, le plafond arrête Clio sans la blesser (seuls les
  piliers et le sol coûtent une vie), et après un choc le monde **attend le prochain battement** : les portes jugées disparaissent, la suivante est
  ramenée à bonne distance et Clio repart au centre d'une de ses ouvertures (avant, elle réapparaissait au milieu de l'écran, souvent *dans* un
  pilier, d'où des chocs en cascade). Une pause automatique quand l'onglet est masqué ; le canevas n'est plus réalloué à chaque image. Un test
  fait voler un pilote automatique à la cadence humaine sur 900 s sans une égratignure. **Décor 2D** (`js/app/flappy-backdrop.js`, dessiné au
  canevas, sans image) : ciel, nuages, collines, monuments et sol défilent en parallaxe et changent avec l'époque du dernier repère franchi
  (préhistoire : volcan et cromlech ; Orient : pyramides et ziggourat ; Antiquité : temple grec, aqueduc, amphithéâtre ; Moyen Âge : château,
  cathédrale, moulin ; Temps modernes : palais à dôme, caravelle ; ère industrielle : usine, locomotive ; monde contemporain : tour, gratte-ciel,
  fusée), avec un fondu entre deux époques.
- **Course de chars de la frise** (`ArcadeExtraCore.createRace`) : douze cases, **sans minuteur**. Un événement est nommé, on choisit son année parmi
  quatre ; une bonne réponse avance le cheval d'une case, une mauvaise d'aucune. La bonne réponse reste affichée **une seconde** (`RACE.PAUSE`), puis la
  question suivante s'enchaîne toute seule. Les chevaux (qui regardent à gauche) **partent de la droite, la ligne d'arrivée est à gauche**. Face à
  l'ordinateur, **l'adversaire avance sans cesse** (`raceTick`), à une vitesse en cases par seconde qui dépend de la difficulté (facile 0,10, normal 0,16,
  difficile 0,24) et qui ondule de ±18 % (des élans, des essoufflements) : s'il franchit la ligne le premier, la course s'arrête. Ou **à deux sur le
  même appareil** (tour à tour, avec un écran de passation entre les joueurs pour cacher la question ; rien n'avance seul). À la fin, un **récapitulatif**
  de toutes les questions : ✓ réussies, ✗ ratées avec la bonne année et la réponse donnée. **Musique de fond** équestre synthétisée (`startRaceMusic`,
  js/audio.js) : un galop (un coup fort, deux faibles) sous une fanfare en do majeur de huit mesures, à un tempo qui suit la difficulté ; elle se tait
  quand on quitte la course, quand l'onglet est masqué ou quand les sons sont coupés.
  **Pas de duel en ligne** : les duels existants de l'app sont asynchrones et passent par le serveur (défi quotidien) ; un duel en direct demanderait
  un canal temps réel qui n'existe pas encore.
- **Bruitages** (`playArcadeSfx`, js/audio.js, tous synthétisés, sans fichier son, et soumis au réglage « Sons ») : le tir du vaisseau et l'explosion d'une
  carte touchée (Space Invaders), le « ouaka-ouaka » de Pac-Man à chaque pas, le battement d'ailes de Flappy Clio, un tic de déplacement et un bruit de chute (Tetris).
- **Un vivier d'⭐ incontournables seulement** (`arcadePool`, `whoFigures`) : les événements et les figures tirés dans toute la salle de jeux sont ceux que les
  thèmes classent parmi leurs incontournables (4 300 faits distincts, 1 100 figures à portrait) ; un événement obscur ne se devine pas. Si un pack chargé
  en comptait trop peu (moins de 60 faits, 40 figures), on y ajoute les faits cités par plusieurs thèmes plutôt que de manquer de cartes.

Deux mini-jeux de plus, dont le contenu écrit à la main est **à relire par un enseignant** :

- **Siècles en chiffres romains** (`js/minigamesCore.js`, `js/app/minigames.js`) : le « Bon siècle » est devenu un jeu de lecture des chiffres romains,
  dix questions : lire un chiffre romain (XVIIIe) → quel siècle ? (avec ses années), quel siècle contient telle année ? (le piège des années rondes :
  l'an 1700 appartient au XVIIe ; l'an 100 av. J.-C. ouvre le IIe siècle av. J.-C.), et **remettre dans l'ordre chronologique** plusieurs siècles écrits en
  chiffres romains (av. J.-C. compris, où l'ordre s'inverse). 100 points par bonne réponse, −25 par erreur dans l'ordre. Aussi proposé dans la fiche du
  niveau 5 du Monde 0, à côté du Tetris.
- **Quiz des fêtes** (premier mini-jeu de la Salle de jeux, avant la roue des fêtes ; `openFetes` dans `js/app/minigames.js`) : un appui ouvre
  un écran qui propose les jeux de fête, chacun à ouvrir le bon jour. Ils sont **classés de la fête la plus proche à la plus lointaine**, avec en tête
  « Prochaine fête : *Halloween*, dans 12 jours » (« demain ! », « Aujourd'hui », « En ce moment » pour l'Avent, ouvert tout décembre) ; la carte de la
  Salle de jeux affiche la même ligne. Le calcul (`MiniGamesCore.fetesOrder`, dates calendaires UTC : l'heure d'été ne décale rien) et la liste des fêtes
  (`FETES`) sont dans `js/minigamesCore.js`. Ajouter une fête = une ligne dans `FETES`, une carte `data-fete` dans `screen-fetes`, un jeu. **Les périodes ne se chevauchent jamais** (règle vérifiée par un test) : une seule fête est ouverte à la fois.
  - **Nouvel An chinois : le défi des douze animaux** (`js/chineseNewYearContent.js`, `js/app/chinesenewyear.js`) — ouvert du **21 janvier au 6 mars** (période
    fixe qui couvre toujours la fête entière : le Nouvel An lunaire tombe entre le 21 janvier et le 20 février, et la fête des Lanternes, quinze jours plus tard, au plus tard le
    6 mars ; un test le vérifie pour 2024-2040). Dix défis de **quatre sortes**, mêlés : **4 « vrai ou faux »**
    (traditions et idées reçues : enveloppes rouges, monstre Nian, grand ménage, le chat absent du zodiaque…), **2 questions à choix multiple** (course de l'Empereur de
    Jade, fête des Lanternes, raviolis du réveillon, 1912…), **2 « quel animal pour cette année ? » calculés** (l'année chinoise qui commence en 1984 : le cycle de douze
    ans, 2020 = Rat — `MiniGamesCore.zodiacAnimal`) et **2 classements** (l'ordre d'arrivée de quatre animaux à la course de la légende, tirés au hasard parmi les douze ;
    les étapes de la fête). Parties illimitées ; **dix sur dix** offre la **tenue du Nouvel An chinois** de Clio (veste rouge à boutons dorés, bonnet rond).
    Contenu en français seulement, à relire par un enseignant ; meilleur score synchronisé (`historiaxe_chinesenewyear_v1`). Date moquée par `chinesenewyearNow`.
    L'écran de jeu est commun avec le poisson d'avril (`js/app/mixedgame.js`, textes `mixed.*`, moteur `mixedAnswer`/`mixedTap`/`mixedNext` du cœur).
  - **Poisson d'avril : vrai ou canular ?** (`js/aprilFoolContent.js`, `js/app/aprilfool.js`) — ouvert le **1er avril** seulement. Dix défis de trois sortes,
    tirés au hasard dans des réserves plus grandes (on peut rejouer sans retomber sur les mêmes, et un sujet n'apparaît jamais deux fois dans une partie) :
    **6 « vrai ou faux »** (3 vrais, 3 faux : événements absurdes mais réels — le procès du cochon de Falaise, la guerre des émeus, la girafe Zarafa — et canulars
    ou idées reçues — les spaghettis de la BBC, les fées de Cottingley, les Vikings à casque à cornes), **2 « la vraie guerre »** (une seule des quatre a eu lieu :
    guerre du seau, de l'oreille de Jenkins, des Pâtisseries…) et **2 listes de quatre événements à classer par date**. Chaque réponse est expliquée ; les récits
    non prouvés (origine du poisson d'avril) sont présentés comme tels. Parties illimitées ; **dix sur dix** offre le **costume de bouffon** de Clio.
    Contenu en français seulement, à relire par un enseignant ; meilleur score synchronisé (`historiaxe_aprilfool_v1`). Date moquée par `aprilfoolNow`.
  - **Quiz d'Halloween** (`js/halloweenContent.js`, `js/app/halloween.js`) — ouvert le **31 octobre** seulement (la carte est grisée les autres jours) : dix questions à choix multiple sur l'histoire de la fête (le nom, Samain, la Toussaint, les
    gâteaux d'âmes, les navets creusés, la Grande Famine irlandaise, Salem, le Día de Muertos, l'arrivée en France), mélangées à chaque partie, avec une explication
    après chaque réponse. **Parties illimitées** ; **dix sur dix** offre le **costume de sorcière** de Clio (une seule fois, porté tout de suite). Le meilleur score
    (`historiaxe_halloween_v1`) est synchronisé. Les tests moquent la date en remplaçant `halloweenNow`. Contenu en français seulement, à relire par un enseignant.
- **Calendrier de l'Avent historique** (`js/adventContent.js`, `js/app/minigames.js`) : 31 cases, une par jour de décembre, chacune un événement
  daté de ce jour. On ouvre la case, on retrouve l'année parmi quatre propositions, puis l'événement est expliqué. Le calendrier ne s'ouvre
  **qu'en décembre**, et une case **à partir de son jour** : on rattrape les cases passées, jamais les futures ;
  hors décembre, la carte de la Salle de jeux est grisée et explique que le calendrier ouvre le 1er décembre.
  Progression par année civile (`historiaxe_advent_v1`, sur l'appareil). **Deux cadeaux** : qui a ouvert **toutes les cases du 1er au 25** reçoit
  le **costume de Père Noël** de Clio, qui a ouvert **les 31** sa **tenue de fêtard** (réponses justes ou non : il suffit d'avoir joué). Les cadeaux
  sont définis dans `ADVENT_GIFTS` (`js/minigamesCore.js`) ; le rattrapage est un interrupteur (`ADVENT_CATCH_UP`, activé ; désactivé, seule la case du jour s'ouvrirait).
  **Le menu principal change chaque jour de décembre** : une carte (`adventHomeCard`) porte l'emoji du jour, une teinte propre à la date
  (`--advent-hue`) et le décompte « Plus que N jours avant Noël » (« Joyeux Noël ! » le 25, « Entre Noël et le Nouvel An » ensuite). Hors décembre,
  elle n'apparaît pas. Les tests moquent la date en remplaçant `adventNow`.

**Jeux de réflexion** (`js/reflexionCore.js`, `js/reflexionContent.js`, `js/app/reflexion.js`) ; le contenu écrit à la main (paires de causes, scènes) est **à relire par un enseignant** :

- **Memory chronologique** : douze cartes face cachée, six événements aux années différentes, chacun une fois en titre et une fois en date.
  Deux cartes qui ne vont pas ensemble (deux événements, deux dates, ou une mauvaise date) comptent une erreur et se recachent. 100 points par
  paire, −25 par erreur.
- **Qui suis-je ?** : six figures à portrait (celles des panthéons : `GameModes.whoCandidates`), à trouver parmi quatre noms voisins en date et en
  domaine. Les indices s'ajoutent un à un : domaine et pays, siècle, deux phrases de la notice, puis le portrait. **Le nom est caché** dans les
  phrases (chaque mot du nom et du nom de classement, avec ou sans accent) : un test le vérifie sur toutes les figures du pack français. On marque
  100, 80, 60, 40 ou 20 points selon le nombre d'indices vus ; une mauvaise réponse retire l'option et dévoile l'indice suivant. Les notices d'un pack
  découpé arrivent thème par thème (`Pack.ensureDescriptions`) : une figure dont la notice ne se charge pas (hors ligne) est écartée. Limite connue :
  une notice qui donne un autre nom de la figure (nom de scène, nom de naissance) le laisse passer.
  **Niveaux** : chaque figure des panthéons porte une notoriété dans le monde, `etoiles` (1 : peu connue, 2 : moyennement, 3 : connue presque partout).
  Facile tire des figures à trois étoiles avec deux indices dès le départ, moyen des figures à deux étoiles, difficile des figures à une étoile, et leurs
  mauvaises réponses sont aussi peu connues que la bonne (`ReflexionCore.whoSelect`). **Mesure** : le nombre de liens interlangues de l'élément Wikidata
  de la personne, collecté par `python3 scripts/pantheon_notoriete.py collecte` (résultat dans `scripts/notoriete/mesures.json`, repris là où il s'est arrêté),
  seuils à 60 et 150 liens, quelques corrections de jugement écrites avec leur raison dans le script (`CORRECTIONS`) ;
  `python3 scripts/pantheon_notoriete.py etoiles --ecrire` écrit `etoiles` dans `scripts/pantheon/*.json` et la liste à relire dans `scripts/notoriete/a_relire.md`
  (cas limites, corrections, liens Wikipédia qui mènent à une page d'homonymie). Puis `python3 scripts/build_pantheon.py <code>` pour chaque panthéon, et
  `npm run build:pack`. Un nouveau personnage sans `etoiles` donne un avertissement à la construction et compte pour « moyennement connu ».
  **Affichage** (`js/renown.js`, `js/app/renown.js`) : le niveau se montre comme une *renommée* — locale (1), régionale (2), mondiale (3) — par un contour
  autour du portrait : un filet bronze, deux filets argent, trois filets or, avec une étiquette (trois pastilles et le libellé) ; la couleur ne porte jamais
  seule le sens. Il décrit la diffusion d'un nom dans le monde, pas la valeur de la personne. On le voit dans la galerie (avec un filtre par niveau), sur la
  fiche d'une figure et, **seulement une fois la réponse donnée**, dans « Qui est-ce ? » et « Qui suis-je ? » (avant, il dirait si la figure est célèbre).
  La case « Afficher la renommée » de la galerie cache les contours et le filtre partout (réglage retenu : `historiaxe_renown_v1`). Le champ de données
  garde son premier nom, `etoiles`.

- **Cause ou conséquence ?** (`ReflexionContent.CAUSES`) : huit questions sur 52 paires écrites à la main (de Salamine à la crise des subprimes). Deux
  événements s'affichent, sans date ; on désigne celui qui a **provoqué** l'autre, ou celui qui est la **conséquence** de l'autre (les deux sens se mêlent,
  et la cause passe tantôt à gauche, tantôt à droite). Après chaque réponse : le lien avec les années, puis une explication qui dit le mécanisme, pas
  seulement l'ordre. 100 points par bonne réponse. Un test vérifie que la cause n'est jamais postérieure à sa conséquence.
- **Chasse aux anachronismes** (`ReflexionContent.SCENES`) : cinq scènes sur treize (banquet de Louis XIV, agora d'Athènes, camp romain, village de l'an 1100,
  port de Palos, Bastille, Verdun, New York 1925, Chine des Han, laboratoire de Lavoisier, salon des Lumières, drakkar viking, Exposition de 1900). Huit
  éléments par scène, dont **un, deux, trois ou quatre** anachronismes (le nombre varie d'une scène à l'autre et n'est jamais annoncé) ; on touche ceux qu'on croit déplacés, puis on valide : 100 points si tout est trouvé sans erreur,
  un élément à sa place désigné à tort retire autant qu'un anachronisme trouvé en rapporte. Chaque tuile se colore (trouvé, manqué, désigné à tort) et
  **chaque élément est expliqué** (quand la chose est inventée, ou pourquoi elle est bien de l'époque : le café de Louis XIV date de 1669). Les scènes
  sont décrites par du texte et des emojis : le dépôt ne contient pas d'illustrations de scènes ; en ajouter se ferait en remplaçant `icon` par une image.

- **Pendu des dates** (`ReflexionCore.createHangman`) : cinq manches ; un événement est nommé, son année est cachée sous des tirets. On devine
  chiffre par chiffre (six vies) ou on tente l'année entière ; une année entière fausse dit « plus tôt » ou « plus tard ». Score : 30 + 10 par vie
  restante. Les chiffres se tapent aussi au clavier.

Les règles sont pures (`ArcadeCore`, testées sans minuteur) ; l'écran ne fait que cadencer et dessiner. Meilleurs scores sur l'appareil
(`historiaxe_arcade_v1`, hors synchronisation). Pas de `touch-action: none` (interdit par `tests/a11y.test.js`) : le glisser du
Snake retient le défilement par un écouteur `touchmove` non passif, seulement sur le plateau.

**L'Atelier** (ex-« boîte à outils » ; `js/toolsCore.js`, `js/app/tools.js`, écrans `#screen-tools` et `#screen-tool-*`) : une carte « Atelier » sous la salle de
jeux, sur l'écran des catégories. Des utilitaires, pas des jeux : pas d'étoiles, rien n'est enregistré, le résultat s'affiche à mesure qu'on tape
(`oninput`). Les calculs sont purs et testés (`tests/toolsCore.test.js`) ; tout ce qui vient de la saisie passe par `textContent`. Le contenu écrit à la main
(leçon, périodes, notes sur les calendriers, fiches des pays) est **à relire par un enseignant**. Huit outils :

**Mots hébreux essentiels** (jeu religieux, anciennement « Mots essentiels » ; `js/lexiconGameCore.js`, `js/app/lexicon-game.js`, écran `#screen-lexgame`, carte dans la Salle de jeux, section « Jeux religieux », et bouton « S'entraîner : Mots essentiels » dans le dictionnaire) : on apprend les mots les plus fréquents de la Torah. **Étape 1** : dix questions « Que veut dire ce mot ? » (le mot hébreu vocalisé en grand, quatre traductions, une seule juste, 100 points par bonne réponse), sans minuteur ; après chaque réponse, la fiche du mot (toutes ses traductions, sa remarque) et un bouton « Voir dans le dictionnaire » (le retour ramène à la partie) ; meilleur score comme les autres jeux (clé `lexicon` de `ArcadeCore.normalizeBest`). **La transcription n'est jamais montrée** (un joueur qui apprend un mot sait déjà le prononcer). **Les mots du jeu** : les noms communs, verbes, adjectifs, adverbes et nombres du niveau « très fréquent » du dictionnaire — 107 mots sur les 143 ; sont écartés les noms propres et divins (Moïse, Israël, le Tétragramme…, qu'on lit sans les apprendre comme du vocabulaire) et les mots outils (« sur », « que », la marque du complément d'objet…, de mauvaises questions de traduction). **Pas d'ambiguïté** : deux mots qui partagent une traduction (« homme » pour אִישׁ et אָדָם, « avec », « moi ») ne sont jamais proposés ensemble, et leur libellé reçoit une seconde traduction (« homme, mari » / « homme, être humain ») ; les mauvaises réponses sont de même genre que la bonne (un verbe parmi des verbes) et ne partagent aucune traduction avec elle. **Étape 2 — la mémoire, sur le compte** : la même répétition espacée que pour les événements (`js/srs.js`, boîtes de Leitner à échéances). Un mot raté retombe en boîte 1 et revient le lendemain ; un mot réussi à l'échéance monte d'une boîte (revue après 1, 3, 7, 14, puis 30 jours) ; une réussite avant l'échéance ne change rien. Un mot est **maîtrisé** à partir de la boîte 4 (trois révisions réussies, espacées). **Chaque réponse est enregistrée aussitôt** (`lexiconRecord`, `js/storage.js`) dans la clé `historiaxe_lexicon_v1` (`{ v: 1, words: { <numéro de Strong>: { box, lastReviewed, failCount, successCount } } }`), **ajoutée à `SYNC_KEYS`** : elle part vers le compte avec le reste de la progression (`syncPushProgress` à la fin de chaque partie) et se fusionne entre appareils par la fusion générale (`mergeValues` : pour chaque mot, la révision la plus récente l'emporte, jamais deux états mélangés) ; elle est effacée à la réinitialisation. Aucune modification du serveur (`api/sync.js` accepte toute clé). **Le bilan** s'affiche à l'ouverture du jeu (« 47 mots sur 107 maîtrisés », barre de progression, mots à réviser aujourd'hui, mots nouveaux de la prochaine partie) et sur le bouton « S'entraîner » du dictionnaire ; les cartes des mots maîtrisés y portent la marque « ✓ Maîtrisé ». **Une partie mêle** (`LexiconGameCore.chooseSession`), dans cet ordre de priorité : les mots à réviser aujourd'hui (les plus fragiles d'abord : boîte basse, puis plus long retard) ; au moins deux mots nouveaux tant qu'il en reste, au plus cinq, les plus fréquents d'abord ; puis des mots déjà vus pour renforcer ; l'ordre final est mélangé. La première partie se compose de dix mots nouveaux. Le meilleur score (comme les autres jeux d'arcade) reste propre à l'appareil, hors du compte. Testé dans `tests/lexiconGameCore.test.js` (fusion entre deux appareils, ordre de priorité, plus de place que de mots dus…).

**Étape 3 — les extensions** : **cinq sortes de questions**, choisies mot par mot d'après sa maîtrise (`LexiconGameCore.pickType` : une boîte basse reste en « que veut dire ce mot ? », plus le mot est su, plus la question se corse). (1) *que veut dire ce mot ?* (mot vocalisé, quatre traductions) ; (2) *le même mot sans voyelles*, comme dans un rouleau de la Torah ; (3) *comment dit-on… en hébreu ?* (une traduction en grand, quatre mots hébreux ; les écritures proposées sont toujours distinctes) ; (4) *quelle est la racine de ce mot ?* (quatre racines de trois lettres, dont des fausses pistes qui partagent une lettre avec la bonne), réservée aux mots dérivés (dont l'écriture n'est pas celle de la racine) dont la racine a une famille d'au moins deux mots et dont le rattachement n'est pas signalé comme discuté ; la fiche donne alors la famille de la racine ; (5) *quelle est la valeur de ce mot en guématria ?* (quatre nombres, mots de quatre lettres au plus ; lettres finales ordinaires), la fiche donnant le détail (`9 + 6 + 2 = 17`). Un mot jamais vu ou raté reste en question (1) ; boîte 2 : (1) ou (3) ; boîte 3 : surtout (2) et (3), parfois (4) ; boîtes 4 et 5 : (2), (3), (4) et (5). Un type impossible pour un mot retombe sur (1). **Le mode « rouleau »** (case du bilan, réglage de l'appareil `historiaxe_lexgame_prefs_v1`) met tous les mots hébreux sans voyelles. **Le niveau « courants »** (335 mots jouables) est **verrouillé** jusqu'à ce que 80 % des mots très fréquents soient maîtrisés (86 sur 107 : 85 ne suffisent pas) ; le choix du niveau se fait au bilan, avec l'explication du verrou. Toutes les sortes de questions et le déblocage sont testés dans `tests/lexiconGameCore.test.js` (37 tests : chaque sorte sur tous les mots admissibles, distracteurs distincts, rouleau, choix adaptatif, limites du déblocage).

**Offrandes et sacrifices** (les korbanot ; `js/korbanotData.js`, `js/korbanotCore.js`, `js/app/korbanot.js`, écran `#screen-tool-korbanot`, groupe « Bible et tradition » de l'Atelier, entre « Poids et mesures bibliques » et « Textes de référence », icône 🐑) : sept onglets, du contenu rédigé d'après la Torah (chaque ligne cite son verset ou son traité) et recoupé avec un ouvrage de référence ; les textes sont écrits en propres termes, sans reprendre ses photos ni sa mise en page. **(1) Les offrandes** : le tableau de 31 circonstances (type d'offrande, collectif ou individuel, espèces, sexe, obligatoire ou volontaire, sainteté), filtrable par six critères et par recherche (sans accents) ; les sept sortes d'offrandes sont résumées dans un volet replié, avec leur nom hébreu relié au dictionnaire. 24 lignes sont suprêmement saintes (ola, 'hatat, acham, et les agneaux de paix de Chavouot), 7 de moindre sainteté (les autres chelamim, Pessa'h, premier-né, dîme du bétail). *Un point d'attention* : dans le tableau de l'ouvrage de référence, la case « sexe » de la ligne « office public de Kippour » porte « femelle » (en bleu, la couleur des mâles) ; la Torah parle de boucs (Lévitique 16:5) : c'est « mâle » qui est retenu. **(2) Moussaf** : les 14 occasions de Nombres 28-29 (Chabbat, Roch 'Hodech, Pessa'h pour ses 7 jours, Chavouot, Roch Hachana avec le moussaf de Roch 'Hodech, Kippour, les 7 jours de Souccot en taureaux décroissants 13 à 7, Chemini Atséret) ; on coche des jours ou on prend un préréglage, et l'écran additionne les taureaux, béliers, agneaux et boucs, plus la farine, l'huile et le vin qui accompagnent chaque ola (3/10 d'épha et 1/2 hin par taureau, 2/10 et 1/3 par bélier, 1/10 et 1/4 par agneau ; rien pour le bouc de 'hatat), avec l'option du tamid (deux agneaux par jour). Souccot : 70 taureaux, 14 béliers, 98 agneaux, 7 boucs. **(3) Mena'hot** : (a) *ce qui accompagne chaque animal* (nessakhim) : six lignes (taureau 3 issaron, 6 log d'huile, 6 log de vin ; bélier 2, 4, 4 ; agneau 1, 3, 3 ; chevreau 1, 3, 3 ; l'agnelle de 'hatat et l'agneau d'acham du métsora 1, 3, 3 ; 1 issaron = 1/10 d'épha, 12 log = 1 hin), avec un compteur par animal qui additionne la farine, l'huile et le vin (et un bouton « Reprendre le moussaf coché » : les chiffres du moussaf viennent de la même table, un test les recoupe) ; (b) *les quatorze offrandes de farine* (fleur de farine, poêle, poêle creuse, pains, galettes, 'havitin du cohen gadol, investiture du cohen, min'ha du pécheur, de la sotah, du Omer, et les quatre min'hot de nessakhim), filtrables par farine (blé ou orge), encens, ce qui brûle sur l'autel (une poignée et l'encens, une poignée seule, intégralement) et collectif ou individuel. *Un second point d'attention* : dans le tableau de l'ouvrage de référence, la ligne du bélier porte « jointe au Omer » alors que son titre hébreu et ses chiffres sont ceux du bélier ; c'est le titre hébreu qui est retenu (la vraie min'ha jointe au Omer est la dernière ligne : 2 issaron, 3 log). **(4) Animaux** : neuf entrées en trois familles (bovins, petit bétail, oiseaux), nom hébreu et âge. **(5) Les princes** : l'offrande de chacun des douze princes (Nombres 7) ; on coche des jours : pour les douze, 2 400 chekels d'argent, 120 d'or et 252 animaux. **(6) Dons au cohen** : les vingt-quatre dons (10 dans le Temple, 4 à Jérusalem, 10 dans le pays), filtrables ; un calcul des prélèvements et dîmes (terouma au 1/40, 1/50 ou 1/60, maasser richon, terouma de la dîme, maasser chéni ou 'ani, reste du propriétaire) ; le rachat des premiers-nés détaillé (22 300 lévites, moins 300 premiers-nés = 22 000 ; 22 273 − 22 000 = 273 ; × 5 chekels = 1 365). **(7) Prémices** : les sept espèces (reliées au dictionnaire) et la procession de Deutéronome 26 en dix étapes, à suivre une à une ou toutes ensemble. Les calculs sont dans `korbanotCore.js` (pur) ; `tests/korbanotCore.test.js` les vérifie contre les chiffres de la Torah (70 taureaux, 252 animaux, 2 400 chekels, 1 365 chekels…) et la cohérence des données et des textes. **Huitième onglet, « Rituel » (où et comment ; `js/korbanotRitualData.js`, `js/app/korbanot-ritual.js`, `tests/korbanotRitual.test.js`)** : onze sortes d'offrandes (ola de bétail et d'oiseaux, 'hatat extérieure, des oiseaux et intérieure, acham, chelamim de Chavouot, chelamim, toda et bélier du nazir, sacrifice pascal, premier-né et dîme), sept de sainteté suprême et quatre de moindre sainteté ; pour chacune : quoi, où on l'abat (au nord de l'autel, ou n'importe où dans la cour), où va le sang (angles nord-est et sud-ouest, quatre cornes, bas des parois, parokhet et autel d'or pour la 'hatat intérieure), le reste du sang (base sud, ou ouest pour la 'hatat intérieure), la viande (brûlée, mangée dans la cour par les cohanim mâles, mangée à Jérusalem, brûlée hors de Jérusalem) et le délai (jusqu'à 'hatsot, deux jours et une nuit, la nuit du 15 Nissan). L'autel est dessiné vu du dessus (nord en haut, sanctuaire à l'ouest, rampe au sud, abattage en jaune, sang en rouge) et une ligne de temps montre la plage où l'on peut manger ; versets vérifiés sur `data/tanakh`, schémas dessinés par l'application, contenu **à relire par une personne compétente**.

**Statuts et unions** (les statuts personnels et la loi des unions interdites ; `js/statutsData.js`, `js/statutsCore.js`, `js/app/statuts.js`, écran `#screen-tool-statuts`, groupe « Bible et tradition » de l'Atelier, entre « Chaîne de transmission » et « Cartes bibliques », icône 💍) : deux onglets, d'après le Rambam seul (*Hilkhot Issouré Biah*, Séfer Kédoucha, ch. 1, 12, 15, 17, 18, 19, avec la Michna Kidouchin 3:12 pour la transmission du statut). **(1) Catalogue** : 18 fiches en cinq familles (cohen, lévi, israël ; 'halal, mamzer, chétouki/assoufi, natin ; guer, Ammon-Moav, Égypte-Édom ; divorcée, veuve, 'halouça, zona, femme mariée ; non-Juif, esclave cananéen), chacune avec son nom hébreu, sa source et, pour les cinq statuts sans portée pratique ou douteux (Cohen Gadol, chétouki/assoufi, natin, Ammon-Moav, Égypte-Édom : Rambam 12:25), la raison de leur absence du triangle ; deux boutons « Essayer comme père / comme mère » ouvrent le triangle. **(2) Le triangle** : père (en haut à gauche, 7 statuts), mère (en haut à droite, 13 statuts, au féminin), enfant (en bas) ; les 91 combinaisons disent si l'union est permise (et à quel niveau d'interdit : Torah, 'erva, sages), si les kidouchin prennent, quel est le statut de l'enfant (forme masculine / féminine, sexe inconnu) et la règle suivie (l'enfant suit son père, le côté diminué, sa mère, ou la 'erva), avec les raisons et les halakhot citées, et des notes (la Juive qui s'unit à un non-Juif devient zona, la fille de deux convertis est interdite au cohen…). `StatutsCore.evaluate(père, mère)` est pur et testé (`tests/statutsCore.test.js` : cas de référence sourcés, invariants sur les 91 combinaisons, vérification que chaque raison et chaque halakha citée existe) ; `docs/statuts-personnels-regles.md` est le tableau des 91 résultats, à relire avant tout changement de règle. Hors périmètre de cette version : la parenté (mère, sœur…), le Cohen Gadol et le doute (« safek »). Outil d'étude, pas une décision halakhique ; les textes sont en français seulement.

**Tsaraat : la plaie biblique** (la « lèpre » de la Torah ; `js/tsaraatData.js`, `js/tsaraatCore.js`, `js/app/tsaraat.js`, écran `#screen-tool-tsaraat`, groupe « Bible et tradition » de l'Atelier, entre « Offrandes et sacrifices » et « Textes essentiels », icône 🩹 ; aussi proposé dans « Sainteté » de l'accueil du profil Religieux, bouton « Plaies » (צרעת), entre « Sacrifices » et « Unions ») : cinq onglets, du contenu rédigé d'après le Lévitique 13 et 14, vérifié verset par verset contre le texte hébreu de `data/tanakh/levitique.json` ; les schémas d'un ouvrage de référence ont guidé l'ordre des étapes, sans reprendre ses photos ni sa mise en page. **(1) Parcours** : on choisit où la plaie est apparue (peau, calvitie, inflammation ou brûlure, nétek, vêtements, maisons), le cohen examine, on dit ce qu'il voit, et l'écran mène à la circonstance suivante jusqu'au verdict (pur, métsora confirmé, ou « pur mais pas intact » pour le vêtement dont on déchire l'endroit), avec une frise des jours d'examen (0, 7, 14, 21), le chemin déjà fait, « Revenir en arrière » et « Voir tout l'arbre ». Les arbres sont des données (`TsaraatData.SUPPORTS[].nodes`) : chaque nœud cite son verset, et `trad: true` signale ce que la tradition précise au-delà du verset (la deuxième et la troisième semaine d'une maison, les deux poils laissés au bord du nétek). **(2) Couleurs**, **(3) Et ensuite ?** (la purification du métsora, du constat de guérison au huitième jour, avec le pauvre et le rite de la maison : Lév. 14:1-32 et 14:49-53), **(4) Cohen** (un cas tiré au sort : ce que le cohen a déjà vu, ce qu'il voit, et deux à quatre réponses ; `TsaraatCore.makeCase`), **(5) Mots**. `TsaraatCore.validate()` contrôle les arbres (aucune impasse, aucun cycle, tout est atteignable, les jours augmentent, chaque verset cité existe) ; `tests/tsaraatCore.test.js` rejoue les parcours contre le texte hébreu. *Points d'attention* : dans le schéma des maisons de l'ouvrage de référence, la branche « plaie disparue ou assombrie dès la première semaine » dit seulement « on gratte l'endroit », sans oiseaux : c'est repris tel quel, avec la mention « tradition », et l'écran le dit ; la légende « Lévitique 11,13 » de la chaîne et de la trame est une coquille (le passage est Lév. 13:47-59) et le four et le fourneau (Lév. 11:35) ne concernent pas la tsaraat : ils ne sont pas repris. Les textes sont en français seulement. Outil d'étude, pas une décision halakhique.

**Ordre du groupe « Bible et tradition »** de l'Atelier : Généalogie biblique, Chaîne de transmission (de Moïse à nos jours), Bibliothèque juive, Hassidout, Pur et impur, Statuts et unions, Cartes bibliques, Poids et mesures bibliques, Offrandes et sacrifices, Tsaraat, Textes de référence, Dictionnaire français – hébreu, Guématria — les personnes, les lieux, les mesures et les offrandes (du concret), puis trois sections purement littéraires : les textes, le dictionnaire et la guématria (le dictionnaire avant la guématria, vers laquelle chacune de ses fiches renvoie). L'icône de la Guématria est « 🔢 ».

**Dictionnaire français – hébreu** (`js/lexiconData.js` (généré), `js/lexiconCore.js`, `js/app/lexicon.js`, écran `#screen-tool-lexicon`, groupe « Bible et tradition » de l'Atelier) : **2 000 mots** de la Bible hébraïque — les 1 400 mots communs les plus fréquents, les 96 noms propres les plus fréquents, quelques mots qui complètent une famille de racine ou une lettre, et 498 mots communs (noms, adjectifs, verbes : vocabulaire du culte, du Tabernacle, de la loi) choisis par leur fréquence dans la Torah, sans nom propre ni nom de peuple ; araméen exclu. Chaque entrée : mot vocalisé, transcription, catégorie, traductions, racine à trois lettres (1 331 mots en ont une, 731 racines), première référence du mot dans la Bible (vérifiée : c'est le premier verset où il figure), nombre d'occurrences, numéro de Strong et, parfois, une remarque. Les 13 mots rares dont la traduction était incertaine (H5980, H6643, H3715, H2492, H3411, H6672, H4962, H7991, H4634, H1265, H8561, H3730, H2742) ont été vérifiés d'après les lexiques standards (BDB, HALOT, Strong, TWOT) et leurs remarques détaillent les sens. Un repérage **interne** reste possible pour la relecture (un « ? » à la place de la remarque dans `glosses-fr.tsv`, champ `doubt` des données) ; l'application n'affiche jamais de mention « à vérifier ». Les 2 000 mots couvrent environ 92 % des mots du texte hébreu (hors araméen) et 96 % de la Torah. La recherche va dans les deux sens : en français sans tenir compte des accents (« pere » trouve אָב) ; en hébreu avec ou sans voyelles, lettres finales comprises, les préfixes courants (ו ה ב ל כ מ ש) étant retirés seulement si le mot tel quel n'existe pas (הַמֶּלֶךְ trouve מֶלֶךְ, mais שבת n'est pas « ש » + « בת »). **Index des formes** (`js/lexiconForms.js`, généré par `scripts/lexicon/forms.py`) : on peut aussi taper un mot tel qu'il est écrit dans un verset, conjugué ou suffixé (יאמר, ויאמר → dire ; וילכו → aller ; ראיתי → voir) ; les formes viennent des mots lemmatisés de la Bible (préfixes retirés) et les cartes trouvées ainsi portent la mention « Trouvé par sa forme dans le texte » ; un mot dont l'écriture est exactement celle tapée passe toujours avant, et la recherche par racine ne passe pas par les formes. Une racine de trois lettres donne toute sa famille (מלך : roi, régner, royaume, royauté, reine) ; le bouton « Racine » de chaque carte y mène, et le bouton « Guématria : n » ouvre l'outil Guématria avec le mot (le retour ramène au dictionnaire). Sans saisie, tout le dictionnaire s'affiche, par pages de 40 cartes. **L'index des 22 lettres** (replié derrière un bouton « Index des lettres », qui se referme dès qu'on choisit une lettre et rappelle alors la lettre ouverte ; une fois ouvert, de droite à gauche, l'alef à droite ; chaque bouton indique son nombre de mots ou de racines) permet de feuilleter par initiale : un clic sur une lettre affiche ses mots dans l'ordre alphabétique, ou — avec le bouton « Racines » — ses racines sous forme de puces, chacune menant à sa famille de mots ; un second clic referme la lettre, et taper dans la recherche aussi. Le vav n'ouvre qu'un mot, וָו (« crochet », aussi le nom de la lettre) : c'est la seule lettre sans racine, et son bouton est grisé en vue « Racines » (presque aucun mot hébreu ne commence par vav, le ו initial étant le plus souvent la conjonction « et »). **Niveau de fréquence dans la Torah** (de 1 à 3, comme la renommée des figures) : chaque mot est compté dans les cinq livres de la Torah (Genèse à Deutéronome, 78 305 mots lemmatisés), et rangé en **très fréquent** (100 occurrences ou plus : 143 mots, qui couvrent 64 % du texte de la Torah), **courant** (20 à 99 : 378 mots, 85 % cumulés avec les précédents) ou **rare** (1 à 19 : 1 308 mots) ; 171 mots sont **absents de la Torah** (vocabulaire des Prophètes et des Écrits) et n'ont aucune marque. Chaque carte porte une pastille de trois points (1, 2 ou 3 pleins, comme les filets de la renommée, toujours avec un libellé écrit) et le pied de carte donne le compte (« 2 600 occurrences (dont 812 dans la Torah) »). La légende des seuils est repliée derrière un bouton « ? » (à côté du libellé du filtre), pour laisser la place aux cartes sur un téléphone. Un **filtre à cinq boutons** (Toutes, Très fréquents, Courants, Rares, Absents de la Torah) agit sur la liste complète, les recherches, l'index des lettres (dont les décomptes se recalculent) et les racines ; la famille d'une racine, elle, s'affiche toujours en entier. Les seuils sont dans un seul endroit, `js/lexiconCore.js` (`LEVEL_HIGH` = 100, `LEVEL_MID` = 20). Le verbe « aller » est compté sous deux numéros de Strong (הָלַךְ, 85 ; יָלַךְ, 229) : pour la Torah, les deux comptes sont additionnés (314), donc les deux entrées sont au niveau 3. Le niveau décrit la fréquence d'un mot, pas son importance : un mot rare peut être central. **Sources** : fréquences et références de l'Open Scriptures Hebrew Bible (morphhb, **CC BY 4.0**, mention des sources affichée en bas de l'écran), mot vocalisé, catégorie et étymologie du lexique de Strong (domaine public) ; les traductions françaises, les remarques et les rattachements de racine sont écrits à la main : **à relire par une personne compétente en hébreu biblique**. La transcription est automatique et simplifiée. Fabrication, correction et régénération : `scripts/lexicon/README.md` (`extract.py`, `build.py`, `glosses-fr.tsv`). Textes de l'écran sous `tools.lexicon_*` de `ui/fr.json` ; `tests/lexiconCore.test.js` vérifie les données (transcription, références, numéros de Strong uniques, ordre des fréquences, racines de trois lettres) et la recherche.
**Dictionnaire français – araméen (Guémara)** (`js/gemaraData.js` (généré), `js/gemaraCore.js`, `js/app/gemara.js`, écran `#screen-tool-gemara`, groupe « Bible et tradition » de l'Atelier, après le dictionnaire hébreu ; **1326 mots, 47 abréviations (dont 11 sigles de maîtres) et 68 sages** ; sur l'accueil du profil « Religieux », un seul bouton rond « Dictionnaires » (`#btn-dictionaries`, à la place de l'ancien bouton « Dictionnaire ») déplie sous la grille deux choix, « Hébreu » (`#btn-dictionary-hebrew`) et « Araméen » (`#btn-dictionary-aramaic`), comme « Défis » et « Hasard » (volet `#dictionaries-picker`, un seul volet à la fois ; « Retour » ramène à l'accueil)) : le vocabulaire de la Guémara (questions, objections, mots de liaison, citations, raisonnement, termes de droit). Le filtre de catégorie est **une liste déroulante** (« Catégorie ») rangée en deux groupes, « Par fonction » (ce qui sert partout : questions, réponses, liaison, sources, droit, verbes…) et « Par traité » (Berakhot, Chabbat, Pessahim, Bava Metsia, Sanhédrin, Bava Batra, Guittin, Ketoubot, Yoma, Taanit, Soukka, Baba Kama, Roch Hachana, Moed Katan, Yevamot, Avoda Zara), puis « Par thème » (Zeraïm : agriculture, dîmes, Terre d'Israël ; Kodachim : sacrifices, abattage, Temple ; Taharot : pureté et impureté), qui s'ouvre avec le sélecteur natif sur téléphone et garde les résultats en haut de l'écran ; les abréviations et les sages ont le même filtre, sans groupes. Le moteur reprend la normalisation du dictionnaire hébreu avec quatre différences : le préfixe ד s'ajoute aux préfixes hébreux ; l'index des formes est écrit à la main dans chaque entrée (pas de texte lemmatisé libre du Talmud) ; une expression de plusieurs mots (מַאי טַעְמָא) se trouve par un seul de ses mots ; les **paliers** (essentiel, courant, spécialisé : un classement éditorial) remplacent les niveaux de fréquence dans la Torah. Deux filtres qui se combinent (palier, catégorie), la racine mène à sa famille, et un bouton mène à l'équivalent du dictionnaire hébreu quand il y en a un (jamais de lien mort : `tests/gemaraCore.test.js`). Les données sont écrites à la main dans `scripts/gemara/entries.tsv` (**à relire par une personne compétente en araméen talmudique**) puis assemblées par `scripts/gemara/build.py` ; voir `scripts/gemara/README.md`. Textes sous `tools.gemara_*` de `ui/fr.json`. **Deux onglets** : « Mots » et « Abréviations » (`abbreviations.tsv`, 36 sigles : מ״ט, ת״ר, ק״ו, ב״ה…). Un sigle se cherche avec ou sans guillemet (מ״ט, מ"ט, מט), par son développé ou un de ses mots (« קל וחומר », « חומר »), ou par sa traduction en français (« a fortiori ») ; filtre par catégorie ; un bouton « Voir le mot » renvoie à l'onglet des mots quand le développé y a sa fiche ; dans l'onglet des mots, un sigle tapé propose l'onglet des abréviations. Les sigles de maîtres sont là aussi : un sigle qui désigne un seul maître (ר״ע, ר״מ, ר״ל, רשב״י, רשב״ג, ריב״ז, ר״ש) renvoie à sa fiche ; un sigle dont le sens dépend du passage (ר״י, ר״א, ר״ג, ר״ח) est marqué « selon le contexte » et propose tous ses maîtres possibles en boutons. Sur la fiche d'un maître, ses sigles sont des boutons vers l'onglet des abréviations ; taper un sigle dans l'onglet des sages donne ses candidats, et eux seuls. **Onglet « Sages »** (`sages.tsv`, 68 maîtres : les Zougot, c'est-à-dire les maîtres d'avant les Tannaïm cités dans les Pirké Avot, puis les Tannaïm, les Amoraïm d'Israël et de Babylonie, du plus ancien au plus récent ; quatre femmes citées : Bruria, Imma Chalom, Rachel, Yalta) : on les trouve par leur nom français ou une autre graphie (« Akiba », « Rachbi »), par leur nom hébreu avec ou sans titre (עקיבא), ou par un mot de la biographie (« michna ») ; chaque fiche donne l'époque, une renommée (trois points, comme les paliers), une courte biographie, et les maîtres et disciples, qui sont des boutons quand ils ont leur fiche ; filtre par époque et lieu. Le fichier est validé par `build.py` (un nom de maître qui ne correspond à personne est refusé) et par `tests/gemaraCore.test.js` (les liens maître/disciple se répondent ; chaque sigle est fait des initiales du nom hébreu de chacun de ses maîtres). **Biographies à relire par une personne compétente.** À venir : étendre les sages (Sabouraïm, autres Amoraïm). **Repli par la racine** : quand aucun mot ni aucune forme écrite ne correspond, `GemaraCore.guessRoots` retire préfixes (futur י נ ת א, participe מ, passif אית/אשת, קא…) et terminaisons (pluriel, personnes, pronoms compléments : ־ינהו, ־יה…) puis les lettres faibles, et propose la ou les racines du dictionnaire (אזלינן → אזל, ניזיל → אזל, אשתכח → שכח), avec un message qui annonce une hypothèse ; il ne remplace jamais un mot ou une forme trouvés, et reste limité aux racines des entrées (le mot de la racine d'abord). **Grilles de conjugaison** (`scripts/gemara/conjugations.tsv`) : quatorze verbes très fréquents ont un tableau de douze cases (passé, participe-présent, futur, souhait, impératif, infinitif) sous un « Conjugaison » replié de leur fiche ; écritures en consonnes seules, cases douteuses laissées vides, à relire ; ces écritures sont aussi des formes du verbe pour la recherche.

**Mots de la Guémara** (jeu religieux d'entraînement ; `js/gemaraGameCore.js`, `js/app/gemara-game.js`, écran `#screen-gemgame`, carte dans la Salle de jeux, section « Jeux religieux », et bouton « S'entraîner » du dictionnaire araméen) : le même moteur que « Mots essentiels » (dix questions à quatre choix, 100 points par bonne réponse, sans minuteur, meilleur score de l'appareil sous la clé `gemara` de `ArcadeCore.normalizeBest`), appliqué aux **1437 cartes** du dictionnaire araméen : 1326 mots, 43 abréviations, 68 sages. Les quatre sigles dont le sens dépend du passage (ר״י, ר״א, ר״ג, ר״ח) n'y sont pas : ils n'ont pas de bonne réponse unique ; les sigles d'un seul maître y sont, avec d'autres sigles de maîtres pour fausses pistes (la bonne réponse ne se devine pas à son nom propre). **Les questions** : pour un mot, « que veut dire ce mot ? » puis « comment dit-on… en araméen ? » ; pour une abréviation, « que signifie ce sigle ? » puis « quelle abréviation correspond à… ? » ; pour un sage, « qui est ce sage ? » (nom hébreu, quatre noms français, les fausses pistes d'abord de la même époque) puis « à quelle époque a-t-il enseigné ? » (quatre réponses : Zougot, Tannaïm, Amoraïm d'Israël, Amoraïm de Babylonie). **Seules des questions à réponse certaine** : jamais « qui est le disciple de… ? », dont la liste est incomplète (un vrai disciple non listé serait compté faux) ; deux mots ou abréviations qui partagent une traduction, **ou dont l'une contient l'autre** (« même » et « même si » ; « d'où ? » et « d'où le savons-nous ? »), ne sont jamais proposés ensemble (les mots-outils isolés — « que », « ce », « il » — ne comptent pas, sans quoi presque toutes les cartes se recouperaient), et leur libellé reçoit une seconde traduction quand la première est ambiguë (vérifié sur toutes les cartes et toutes leurs questions : `tests/gemaraGameCore.test.js`). **La mémoire** : la répétition espacée de `js/srs.js` (un échec revient le lendemain ; une réussite revient 3, 7, 14, puis 30 jours plus tard ; maîtrisée à partir de la boîte 4), enregistrée aussitôt (`gemaraRecord`, `js/storage.js`) dans la clé `historiaxe_gemara_v1` (`{ v: 1, cards: { <identifiant>: { box, lastReviewed, failCount, successCount } } }`), **ajoutée à `SYNC_KEYS`** et fusionnée entre appareils par `mergeValues` (la révision la plus récente de chaque carte gagne), effacée à la réinitialisation. L'identifiant d'une carte est stable quand le dictionnaire grandit : `w:` (mot), `a:` (abréviation) ou `s:` (sage) suivi des lettres de son écriture (`w:מאי`, `s:רביעקיבא`). **Le réglage de l'appareil** (`historiaxe_gemgame_prefs_v1`) : la section jouée (tout, mots, abréviations, sages), avec son effectif. Une partie mêle, dans cet ordre, les cartes à réviser aujourd'hui, au moins deux nouvelles (au plus cinq, l'essentiel d'abord), puis des cartes à renforcer ; la sorte de question suit la boîte de la carte (une carte fragile reste à la première question). Après chaque réponse, la fiche de la carte (traductions et remarque, ou biographie du sage) et « Voir dans le dictionnaire », qui ouvre la bonne fiche sur le bon onglet (le retour ramène à la partie). Dans le dictionnaire, le bouton « S'entraîner » dit où l'on en est (« 12 cartes sur 768 maîtrisées ») et les fiches des cartes maîtrisées portent « ✓ Maîtrisé ». Textes sous `gemgame.*` de `ui/fr.json`.

**Mots proches** (jeu de réflexion sur le dictionnaire d'histoire et de géographie, `assets/dictionnaire/termes.json` ; `js/dictionnaireGameCore.js`, `js/app/dictionnaire-game.js`, écran `#screen-dictgame`, carte dans la Salle de jeux, section « Jeux de réflexion », et bouton « S'entraîner » du dictionnaire) : dix questions, 100 points chacune, sans minuteur, en deux sortes, au choix ou en alternance. **« Définitions »** : le début de la définition d'un terme, le terme caché (`[…]`, accents, casse et pluriel compris, y compris l'écriture entre parenthèses), à retrouver parmi quatre ; les fausses pistes sont d'abord les autres termes de sa fiche (ceux qu'on confond avec lui), puis des termes du même domaine. **« L'intrus »** : quatre termes, dont trois sont les termes proches d'une même fiche et un quatrième vient d'une autre fiche du même domaine. Deux propositions de même nom (hors parenthèse : « Régionalisation (économie) » et « Régionalisation (géographie) ») ne sont jamais proposées ensemble. Après chaque réponse : la définition ou les termes proches, le critère décisif de la fiche et son piège. **La mémoire — les points faibles** : la répétition espacée de `js/srs.js` (même moteur que « Mots de la Guémara »), un terme par carte (identifiant `1-1`), enregistrée aussitôt (`dictgameRecord`, `js/storage.js`) dans la clé `historiaxe_dictgame_v1` (`{ v: 1, cards: { <terme>: { box, lastReviewed, failCount, successCount } } }`), **ajoutée à `SYNC_KEYS`**, fusionnée entre appareils par `mergeValues`, effacée à la réinitialisation. Une réponse « définition » touche le terme interrogé ; une réponse « intrus » juste compte pour les quatre termes montrés, une fausse pour l'intrus et pour le terme pris pour lui. Un terme est **maîtrisé** à partir de la boîte 4 ; c'est un **point faible** s'il a déjà été raté et n'a pas dépassé la boîte 2. Une partie mêle les termes à réviser aujourd'hui (les plus fragiles d'abord), au moins deux nouveaux (au plus cinq), puis des termes à renforcer ; « Réviser mes points faibles » met les points faibles en tête, et les fiches qui en contiennent passent d'abord en « intrus ». À l'ouverture, le bilan (« 12 termes sur 805 maîtrisés », ce qui est à réviser, les points faibles les plus fragiles), filtré par domaine. Réglages (sorte de questions, domaine) et meilleur score restent sur l'appareil. Contenu en français seulement, **à relire par un enseignant**. Testé dans `tests/dictionnaireGameCore.test.js`.

**Maîtres et élèves** (jeu religieux sur la chaîne de transmission ; `js/transmissionGameCore.js`, `js/app/transmission-game.js`, écran `#screen-trgame`, carte « Maîtres et élèves » (🔗) dans la Salle de jeux, section « Jeux religieux », et bouton « S'entraîner : Maîtres et élèves » de l'écran de la chaîne) : dix questions à quatre choix, 100 points chacune, deux sortes mêlées. **« Qui est un maître de… ? »** : un sage, quatre noms, un seul est un de ses maîtres. **« L'intrus »** : un maître, quatre noms, trois sont ses élèves et un n'en est pas un (au plus quatre intrus par partie, chacun sur un maître différent). Une seule réponse juste, ou la question n'est pas posée : la carte est incomplète (un vrai maître peut y manquer), donc les fausses pistes ne sont jamais « ceux qui ne sont pas liés » mais ceux qui **ne peuvent pas** l'être, d'après le rang de transmission (un élève est toujours plus bas que ses maîtres) : pour « maître de X », des sages de rang plus bas que X (deux rangs de plus si possible) ; pour l'intrus, un sage de rang égal ou plus haut que le maître (un ancien ou un contemporain). Les bonnes réponses sont des liens sûrs : jamais un lien discuté (« ? »), ni un lien de famille seul. Trois sections, comme les boutons de l'écran de la chaîne : « Pirké Avot », « Tannaïm » et « Avec les amoraïm » (choix mémorisé dans `historiaxe_trgame_prefs_v1`, propre à l'appareil, effacé à la réinitialisation). Après chaque réponse, la fiche donne les maîtres ou les élèves avec la source des liens, et « Voir la chaîne » ouvre la carte sur le sage de la question (« Retour » ramène à la partie). Meilleur score : clé `transmission` de l'arcade ; pas de répétition espacée ni de synchronisation de progression. `tests/transmissionGameCore.test.js` simule mille parties et vérifie, pour chacune, qu'une seule réponse est juste et que les fausses pistes sont impossibles.

**Guématria** (`js/gematriaCore.js`, `js/app/gematria.js`, écran `#screen-tool-gematria`, groupe « Bible et tradition » de l'Atelier) : on tape un mot en lettres hébraïques ; chaque lettre s'affiche avec sa valeur dessous (comme les chiffres romains), puis l'addition (`300 + 30 + 6 + 40 = 376`). Quatre modes : **standard** (mispar hechrechi, de 1 à 400 ; les lettres finales valent leur forme ordinaire, pas 500 à 900), **katan** (un chiffre par lettre, zéros supprimés : 30 → 3), **milui** (la lettre écrite en toutes lettres : אלף = 1 + 30 + 80 = 111 ; une seule écriture par lettre, הא pour le hé, תיו pour le tav = 416) et **atbash** (א–ת ב–ש : la lettre prend la valeur de son miroir). L'option **mispar gadol** (« Lettres finales de 500 à 900 ») donne aux cinq lettres finales leur propre valeur (ך 500, ם 600, ן 700, ף 800, ץ 900) en standard, en katan (premier chiffre : ך = 5) et en milui (les lettres finales du nom comptent aussi : אלף = 1 + 30 + 800 = 831) ; elle est sans effet en atbash (case grisée). Une case « Réduire à un seul chiffre » additionne les chiffres du total jusqu'à n'en avoir qu'un (376 → 16 → 7). Voyelles et signes de cantillation sont ignorés, ainsi que tout caractère qui n'est pas une lettre hébraïque (signalé). Textes sous `tools.gematria_*` de `ui/fr.json` ; `tests/gematriaCore.test.js` vérifie les valeurs des 22 lettres dans les quatre modes.

**Textes de référence** (`js/commandmentsCore.js`, `js/app/commandments.js`, écran `#screen-tool-commandments`, groupe « Bible et tradition » de l'Atelier) : onze listes présentées **selon la tradition juive et rabbinique**, dans cet ordre, avec des onglets et des boutons « liste précédente / suivante » — les sept lois de Noé (Sanhédrin 56a-b ; pour toute l'humanité), les dix commandements (le Décalogue, numéroté à la juive : « Je suis l'Éternel ton Dieu » est le premier ; deux tables de cinq) les trente-neuf travaux interdits le Chabbat (Michna Chabbat 7:2, regroupés 11 + 13 + 9 + 6) et les 613 commandements selon le décompte du Rambam (`js/commandments613Data.js` : 248 positifs et 365 négatifs, chacun avec son verset ; boutons « Tous (613) » / « Positifs (248) » / « Négatifs (365) » (l'onglet s'ouvre sur « Tous »), regroupements par thème (35 : 15 + 20) avec un menu déroulant qui y mène sans cacher le reste (il suit le choix de liste), recherche insensible aux accents, apostrophes et tirets, sur l'énoncé, le verset ou le numéro). Chaque élément a son numéro, son nom, sa source (verset ou traité) et son explication ; chaque liste a un chapeau et des « à savoir ». La cinquième, « Mitsvot pratiques », regroupe sept thèmes et 26 mitsvot : les trois mitsvot des femmes (Mishna Chabbat 2:6), Pessa'h et l'Omer (Pessa'him 10:5 ; Lévitique 23:15-16), les cinq afflictions de Yom Kippour (Lévitique 16:29 ; Yoma 8:1), les quatre espèces de Soukkot (Lévitique 23:40), le foyer (mezouza, bénédiction après le repas, havdala), Hanouka et Pourim, et les passages de la vie (circoncision, pidyon haben). Les sources rabbiniques y sont signalées. Un menu déroulant par thème mène à chacun sans cacher les autres. La sixième, « Principes et textes », ne contient pas de mitsvot : les treize principes de foi (Maïmonide, Sanhédrin 10), les sept règles de Hillel et les treize de Rabbi Ismaël (introduction au Sifra), et les treize attributs de miséricorde (Exode 34:6-7) et les douze Psoukim de l'éducation juive (Habad, 1976), avec un menu par thème. Les sources des douze Psoukim sont celles fournies par Habad, et le texte hébreu complet s'affiche avec le bouton « א ». La structure est dans `commandmentsCore.js` (pur), les textes sous `tools.cmd_*` de `ui/fr.json` (les autres langues retombent sur le français) ; le bouton « A / א » (comme sur la généalogie, choix mémorisé dans `commandmentsLang`) remplace la transcription des travaux du Chabbat par les lettres hébraïques et ajoute le nom hébreu des lois de Noé et des dix commandements (champ `*_he`) ; `tests/commandmentsCore.test.js` vérifie les effectifs (7, 10, 39, 248, 365), que les regroupements des 613 se suivent sans trou et qu'aucun texte ne manque. Les 613 suivent la liste de Maïmonide en tête du Mishné Torah (le Séfer ha-Mitsvot en diffère légèrement par l'ordre de quelques commandements) ; les énoncés français sont des résumés, et le verset est celui que le Rambam cite, en numérotation hébraïque. Le contenu écrit à la main est à relire par une personne compétente. La septième, « Pirkei Avot », reprend trois thèmes du traité (les trois piliers du monde, 1:2 ; les qualités pour acquérir la Torah, 6:6, en 51 formulations que le texte annonce comme quarante-huit ; une sélection de maximes), avec un menu par thème. La règle de Hillel « Ce qui t'est haïssable… » (Chabbat 31a) figure en « à savoir », car elle n'est pas dans Pirkei Avot. La huitième, « 54 parachiot », résume chacune des 54 parachiot de la Torah, rangées par livre (Genèse 12, Exode 11, Lévitique 10, Nombres 10, Deutéronome 11) et numérotées de 1 à 54 dans l'ordre de la lecture. La neuvième, « La Michna », présente les six ordres et leurs soixante-trois traités, numérotés de 1 à 63 dans l'ordre traditionnel, avec un résumé pour chaque ordre et pour chaque traité. La dixième, « 10 épreuves d'Abraham », donne deux avis qui divergent sur la liste (Bartenura, commentaire de la Michna ; Avot de Rabbi Natan 33), chacun de dix épreuves numérotées. La section ne contient aucun texte de prière : c'est un recueil de références de la Torah, de la Michna et du Talmud. La onzième, « 5 méguilot », résume chacun des cinq livres (Cantique, Ruth, Lamentations, Kohélet, Esther) et chacun de leurs chapitres, avec leur fête ou leur deuil de lecture. L'ordre des onglets va du texte à la tradition : 54 parachiot, 7 lois de Noé, 10 épreuves d'Abraham, 10 commandements, 5 méguilot, 39 travaux du Chabbat, 613 mitsvot, mitsvot pratiques, principes et textes, Pirkei Avot, puis la Michna.

**Calendrier hébraïque et fêtes** (`js/hebrewCalendarCore.js`, `js/app/hebrew-calendar.js`, écran `#screen-tool-hebrew-calendar`, groupe « Bible et tradition » de l'Atelier, après « Textes essentiels » ; tests : `tests/hebrewCalendarCore.test.js`, `e2e/outils.spec.js`) : quatre onglets. **Convertir** : un jour grégorien (champ date) donne la date hébraïque en français et en lettres (`14 Adar 5786`, י״ד אדר תשפ״ו), le jour de la semaine avec son nom hébreu, les fêtes du jour, le numéro du jour de l'Omer et Roch 'Hodesh ; l'inverse prend un jour, un mois (la liste des mois dépend de l'année : Adar I et Adar II seulement les années embolismiques) et une année, et refuse ce qui n'existe pas (« ce mois a 29 jours en 5786 »). La ligne « Aujourd'hui » est en tête. **Fêtes** : les 24 fêtes, jeûnes et jours de l'année hébraïque choisie (flèches ou saisie de l'année), chacune une fiche repliable avec ses dates grégorienne et hébraïque, sa source et un résumé ; un bouton **Diaspora / Israël** (mémorisé dans `hcalIsrael`) change les durées (Pessa'h 8 ou 7 jours, Chavouot 2 ou 1, Chemini Atséret et Sim'hat Torah 2 ou 1), un jeûne tombant un chabbat est reporté au dimanche (3 Tichri, 17 Tamouz, 9 Av) ou avancé au jeudi (jeûne d'Esther) et la fiche le dit, et les jours d'Israël moderne suivent leurs règles de déplacement (Yom Haatzmaut du 5 Iyar avancé au jeudi ou reporté au mardi, Yom HaShoah avancé ou reporté, Yom HaZikaron la veille) et n'existent qu'à partir de leur institution (1949, 1951, 1968). **Mois** : les mois de l'année choisie, de Tichri à Elloul, chacun avec sa longueur cette année-là, le jour de la semaine de son 1er, son signe du zodiaque, ses fêtes et son nom biblique ancien ; les quatre nouveaux ans de la Michna. **La règle** : calendrier lunisolaire, cycle de 19 ans (les 19 années en pastilles, les 7 embolismiques colorées, l'année choisie entourée), les six longueurs d'année, les retards de Roch Hachana (« Lo ADU Rosh »), le jour qui commence la veille, le jour de fête en plus hors d'Israël, les jeûnes déplacés, Roch 'Hodesh, l'écriture de l'année en lettres. Les calculs réutilisent l'arithmétique de `js/calendarYearCore.js` (qui exporte pour cela `hebrewMonths` et `gregorianToFixed`) : le calendrier annuel et ce convertisseur ne peuvent donc pas diverger. Années grégoriennes admises : 1583 à 2400 (hébraïques 5344 à 6160). Les tests vérifient des dates connues (Roch Hachana 5787 le 12 septembre 2026, Pessa'h 5786 le 2 avril 2026, Pourim 5784 en Adar II…), les invariants du calendrier (années de 353 à 355 ou 383 à 385 jours, Roch Hachana jamais un dimanche, un mercredi ou un vendredi, Pessa'h jamais un lundi, un mercredi ou un vendredi, Yom Kippour jamais un vendredi ou un dimanche, sept années embolismiques sur dix-neuf) et un aller-retour sur toute la plage. Le convertisseur donne la date du jour civil : le jour hébraïque commence la veille au coucher du soleil, et l'écran le rappelle (pas de calcul d'horaires). Sous les onglets, un bouton « Jouer à la roue des fêtes » ouvre la roue (`openWheel('screen-tool-hebrew-calendar', 'juif')`, `js/app/wheel.js`) sur le calendrier juif, quel que soit le profil, et « Retour » ramène à cet écran ; ce calendrier n'est imposé que pour cette ouverture (il ne compte pas comme un choix du joueur : la roue rouverte depuis la Salle de jeux reprend celui du profil). Contenu écrit à la main en français seulement (les autres langues retombent sur le français) : **à relire par une personne compétente**, en particulier les résumés des fêtes et les dates de première célébration des jours d'Israël.

**Michkan et Mikdash** (`js/mishkanCore.js` pour les données et la géométrie, `js/app/mishkan.js` pour l'écran `#screen-tool-mishkan`, groupe « Bible et tradition » de l'Atelier, après « Calendrier hébraïque et fêtes » ; tests : `tests/mishkanCore.test.js`, `e2e/outils.spec.js`) : cinq onglets, tous dessinés par l'application en SVG (en coudées, `vector-effect: non-scaling-stroke`), **sans aucune image de livre** (les illustrations des ouvrages de référence sont protégées ; seuls les faits, mesures, noms et références, qui ne le sont pas, sont repris). **Plan** : la cour de 100 × 50 coudées vue du dessus (porte de 20 coudées à l'est entre deux ailes de 15 ; piliers espacés de 5 coudées, 20 + 20 + 10 + 3 + 4 + 3 comme dans Exode 27:9-16 ; Tabernacle de 30 × 10 centré, qui finit au milieu de la cour ; autel de cuivre de 5 × 5 ; cuve et rampe marquées `approx` et dessinées sans cote, car le texte ne les mesure pas), puis le Tabernacle de l'intérieur (Saint des saints et Saint, arche, table au nord, ménorah au sud, autel d'or devant la parokhet, rideaux et leurs 4 et 5 piliers). Chaque élément est numéroté, se touche (ou s'atteint au clavier, ou par un bouton de la légende, plus grand) et ouvre une fiche : nom hébreu, source, dimensions et leur équivalent en mètres selon l'avis choisi sur la coudée (Rav Naé 48 cm, Rav Feinstein 53,975 cm, 'Hazon Ich 57,6 cm, repris de `MeasuresCore`). **Ustensiles** : arche, table, ménorah, autel d'or, autel de cuivre, cuve, chacun avec un petit schéma et une fiche repliable. **Structure** : les 48 planches vues d'en haut (20 + 20 + 6 + 2 d'angle, 96 socles ; avec ceux de la parokhet, cent socles pour cent talents, Exode 38:27), les quatre couches du toit en coupe, et les fiches des planches, barres, tentures, couvertures (les deux avis de Rabbi Né'hémia et Rabbi Yehouda sont donnés comme des avis), toiles de la cour, parokhet, rideau d'entrée. **Cohen** : une silhouette habillée par couches, avec un choix entre le prêtre ordinaire (4 vêtements), le grand prêtre (8, son turban s'appelle mitsnefet) et Yom Kippour (4 vêtements de lin blanc, Lévitique 16:4), les fiches des vêtements, et les douze pierres du pectoral (noms hébreux d'Exode 28:17-20, sans les identifier : elles sont discutées ; lues de droite à gauche comme l'hébreu : la première pierre de chaque rangée est à droite (CSS `direction: rtl` sur la grille, l'ordre du document restant l'ordre de lecture ; `displayColumn` pour la silhouette) ; chaque tuile porte la tribu de la tradition, attribuée dans l'ordre de naissance des fils de Jacob (Midrash, Bamidbar Rabba 2:7 ; le texte ne dit que « selon leurs noms », 28:21 : à relire) ; chacune a sa propre couleur, approximative, la même sur la tuile et sur le pectoral de la silhouette (la teinte en mots est dans l'infobulle), avec un texte noir ou blanc choisi selon la luminance ; les douze couleurs sont distinctes et deux pierres voisines ne se ressemblent pas, ce que vérifie `tests/mishkanCore.test.js`). **Mikdash** : quatre colonnes comparées (Michkan, premier Temple, second Temple, Temple d'Hérode) sur six lignes (qui, quand, dimensions, contenu, durée, fin), avec les dates des Sages et celles des historiens signalées ; le Temple d'Hérode est décrit d'après la Michna (Middot) ; les plans détaillés des Temples ne sont pas encore dessinés. Tous les chiffres du texte sont vérifiés par `tests/mishkanCore.test.js` (par exemple : 15 + 20 + 15 = 50, 48 planches, 96 socles, la ménorah de 18 palmes = 3 coudées, huit vêtements) et les références contre `data/tanakh`. Trois liens en bas de l'écran ouvrent « Offrandes et sacrifices », « Calendrier hébraïque et fêtes » et « Poids et mesures bibliques », et « Retour » y ramène. **Le camp** (troisième vue de l'onglet Plan, `mknCampSvg`) : le Tabernacle au centre, les trois familles lévites et Moïse et Aaron sur leurs quatre côtés (Nombres 3), puis les douze tribus, trois par côté (Nombres 2), colorées d'après les bannières du Midrash (Bamidbar Rabba 2:7 : couleur et signe de chaque drapeau) ; chaque tribu ouvre une fiche avec ses deux recensements (Nombres 1 puis 26, vérifiés sur `data/tanakh` : 603 550 puis 601 730) et le total de son camp (Juda 186 400, Ruben 151 450, Éphraïm 108 100, Dan 157 600) ; le texte donne 22 000 Lévites mais les trois familles font 22 300, ce que l'écran explique (Rachi sur 3:39). **Vêtements vus de près** (`mknZoom`) : le détail agrandi n'apparaît que pour le vêtement choisi : les douze pierres du pectoral seulement dans la section du pectoral ; la plaque d'or avec « קדש ליהוה » (orthographe d'Exode 28:36, sans vav) en deux lignes selon le Rambam, le ruban de bleu et la largeur de deux doigts ; le bord de la robe (clochettes et grenades) ; les deux épaulettes de l'éphod avec leurs six noms chacune ; le tissage de la tunique. **Les lieux, du plus large au plus saint** (onglet Mikdash) : onze marches (Michna, Kélim 1:6-9), de la terre d'Israël au Saint des saints, avec la règle d'accès de chacune ; c'est une échelle, pas un plan à l'échelle. Contenu écrit à la main en français seulement : **à relire par une personne compétente**, en particulier les emplacements du plan, les avis des Sages et les sources talmudiques (Zevachim, Yoma, Menahot, Middot).

**'Hamets, la veille de Pessa'h** (`hametsTimes` dans `js/zmanimCore.js`, carte « Veille de Pessa'h : le 'hamets » de l'écran Zmanim) : le 14 Nisan, jusqu'à quelle heure MANGER puis BRÛLER le 'hamets, selon trois usages affichés ensemble, comme dans CalJ : **'Habad** (4e et 5e heures zmaniyot du Gra depuis le lever), **Rav Posen** (4e et 5e heures dont la durée est un douzième du temps de l'aube 16,1° à la sortie des étoiles 7,083°, comptées depuis l'aube) et **Rav Ovadia Yossef** (depuis l'aube de 72 minutes proportionnelles, avec l'heure de Magen Avraham à 16,1°). Ces formules ont été RETROUVÉES à partir de relevés de CalJ puis validées sur trois autres : Marseille le 1er avril 2026 et le 21 avril 2027, New York le 21 avril 2027 (18 horaires à une minute près ; New York exact). Ce sont des limites (arrondies vers le bas) et elles ne suivent pas les opinions réglées pour les autres horaires. La veille au soir : bédikat 'hamets à la sortie des étoiles ; quand le 14 Nisan tombe un Chabbat (par exemple le 27 mars 2021), la bédika est le jeudi soir, le 'hamets se brûle le vendredi (carte « brûler » seule) et le samedi on le mange jusqu'à l'heure indiquée. Testé dans `tests/zmanimCore.test.js` et `e2e/zmanim.spec.js`.

**Boussole du Kotel** (`js/compassCore.js`, `js/geomagCore.js`, `js/app/kotel.js`, écran `#screen-tool-kotel`, groupe « Bible et tradition » de l'Atelier, et bouton « 🧭 Direction du Kotel » de l'écran Siddour) : la direction du Kotel depuis le lieu de Zmanim (ou la position de l'appareil), avec la boussole de l'appareil (elle démarre d'elle-même ; sur iPhone, où Apple n'ouvre la fenêtre d'autorisation que sur un toucher, un petit bouton « Activer la boussole » reste nécessaire la première fois). Deux calculs au choix, le **grand cercle** (le plus court chemin, défaut) ou la **ligne droite sur la carte** (loxodromie : un cap constant, l'avis de certains décisionnaires) : de loin ils diffèrent de plusieurs dizaines de degrés (New York : 54° contre 96°), et l'écran renvoie à son rabbin. Une boussole indique le nord MAGNÉTIQUE : `geomagCore.js` corrige de la déclinaison (positive à l'est) avec le **World Magnetic Model 2025** (NOAA et British Geological Survey, données publiques, valables de 2025 à 2029 : l'écran le dit au-delà), écrit ici d'après son rapport technique ; ses coefficients viennent du paquet npm `geomagnetism` (lus comme DONNÉES, son code n'est pas exécuté) et le calcul est vérifié contre les **100 valeurs de référence officielles** du modèle (déclinaison à 0,01°, composantes à 5 nT : `tests/fixtures/wmm2025-test-values.csv`). Sans correction, la boussole se tromperait de 12° à New York. Capteur : sur iPhone, `deviceorientation` avec `webkitCompassHeading` (autorisation demandée par un bouton, `NSMotionUsageDescription` dans `Info.plist`) ; sur Android, `deviceorientationabsolute` ; aiguille lissée (pas de saut 359° → 1°) ; anneau vert, retour haptique et « Tu fais face au Kotel » à ±3° ; les écouteurs sont retirés en quittant l'écran. Sans capteur (ordinateur), cadran fixe, nord en haut. **À vérifier sur un iPhone réel** : on suppose que `webkitCompassHeading` est le cap magnétique (case « Corriger la déclinaison », décochable si l'appareil donne déjà le nord vrai). Testé dans `tests/compassCore.test.js`, `tests/geomagCore.test.js` et `e2e/zmanim.spec.js` (capteur simulé). Cible : le Kotel (31,7767° N, 35,2345° E).

**Rappels des Zmanim** (`js/zmanimReminderCore.js`, `scheduleZmanim` dans `js/notifications.js`, section « 🔔 Rappels » de l'écran Zmanim) : des notifications LOCALES de l'iPhone, calculées sur l'appareil (aucun serveur), d'après les « Réglages › Rappels » de CalJ : bougies de Chabbat et de fête (15 min à 1 h 30 avant l'allumage ; pas le deuxième soir d'une fête), compte de l'Omer (à la sortie des étoiles ou au coucher, avec le compte en semaines et jours ou un simple rappel), alerte Roch 'Hodesh (la veille au soir ou le matin), Birkat haLévana (premier et dernier soir de la fenêtre), et des rappels personnalisés pour n'importe quel horaire (de 30 minutes APRÈS à 60 minutes avant, comme le « +20 min » de CalJ, aux jours de la semaine choisis). Les rappels suivent le lieu et les opinions de l'écran Zmanim. iOS ne garde que 64 notifications en attente, partagées avec le reste de l'app : on programme les 7 prochains jours, 40 rappels au plus (ids 300000 à 300039), recalculés à chaque ouverture de l'app et à chaque changement de réglage, de lieu ou d'opinion ; un utilisateur qui ne revient plus n'en reçoit donc plus au bout d'une semaine. Activer demande l'autorisation iOS (une fenêtre système) ; un refus décoche la case et le dit. Dans le navigateur, les réglages sont enregistrés mais aucune notification ne part (le module est un no-op hors app native, comme le reste de `notifications.js`). Toucher un rappel ouvre l'écran Zmanim. Testé dans `tests/zmanimReminderCore.test.js` (quoi rappeler et quand), `tests/notificationsZmanim.test.js` (programmation avec un faux plugin Capacitor) et `e2e/zmanim.spec.js`. **Pas encore testé sur un iPhone réel** : la programmation passe par le plugin Capacitor existant, mais le déclenchement à l'heure se vérifie sur l'appareil.

**Hilloulot** (`scripts/hilloulot/build.js`, `scripts/hilloulot/candidats.tsv`, `scripts/hilloulot/rapport.txt`, `data/hilloulot/hilloulot.json`, `hilloulotFor` dans `js/zmanimCore.js`, carte « Hilloulot du jour » de l'écran Zmanim) : l'anniversaire du décès de grands maîtres selon le calendrier hébraïque : le maître du jour, « ce soir commence la hilloula de… » (elle commence la veille au soir), et la liste du mois hébraïque affiché ; avec le bouton « A / א », le nom et l'année en hébreu. **Rien n'est publié « de mémoire »** : `build.js` cherche chaque personne dans Wikidata (nom anglais, être humain, mort vers l'année annoncée), exige une date de décès **au jour près**, lit le calendrier déclaré (julien ou grégorien, et l'autre lecture si le premier est faux : Wikidata se trompe parfois), cherche l'année hébraïque où le jour annoncé tombe sur cette date à un jour près (un décès de nuit change de jour hébraïque), et n'écrit l'entrée que si les deux concordent ; sinon elle est ÉCARTÉE et le rapport dit pourquoi. Ce contrôle a déjà attrapé une erreur de ma main (Rav Ovadia Yossef est mort le 3 'Hechvan, pas le 7). Résultat : 38 dates vérifiées + 8 « de tradition » (Moïse 7 Adar, Aharon 1er Av d'après Nombres 33:38, Myriam, Chmouel, David, Ra'hel, Rabbi Méïr, le Rachbi), affichées comme telles. Écartés faute de date au jour dans Wikidata ou de concordance : Ramban, Rabbi Elimélekh de Lizhensk, Rabbi 'Haïm de Volozhin, Rabbi Yaakov Abou'hatsira, Maharam de Rothenbourg, Rav Saadia, Rav Haï, Rabbi 'Haïm Vital, Tossafot Yom Tov, Rav Kotler : à reprendre avec une autre source. Adar : mort en Adar d'une année ordinaire, commémoré en Adar II d'une année embolismique, et réciproquement. Les présentations (une ligne chacune) sont de ce TSV, à relire. Testé dans `tests/zmanimCore.test.js` et `e2e/zmanim.spec.js`.

**Siddour séfarade** (`scripts/build_siddur.js`, `data/siddur/`, `js/siddurCore.js`, `js/app/siddur.js`, écran `#screen-tool-siddur`, groupe « Bible et tradition » de l'Atelier, et bouton « Siddour séfarade » du volet « Textes » du profil Religieux) : le siddour des jours de semaine, nusach Edot haMizrah, en hébreu vocalisé : réveil, minuit, Chaharit, Minha, Arvit, Omer, Birkat haLévana, Chéma du coucher, Birkat haMazon et bénédictions, Roch 'Hodesh, Hanouka, Pourim, Nissan, jeûnes et deuil, prières diverses (78 sections, 12 groupes, dont « 'Hol haMoed » : Hallel, Moussaf des fêtes, cantiques de Pessah et de Souccot), SANS les sections de Chabbat ni celles des fêtes. Source : Sefaria, « Siddur Edot HaMizrach », version « Torat Emet 357 » (domaine public) ; le script vérifie le titre de la version et sa licence section par section et s'arrête sinon, n'admet que les balises `<b>`, `<small>`, `<big>`, `<br>`, et les fichiers produits sont commités (`npm run build:siddur`). Les titres français sont de l'application (à relire). **Traduction française facultative** : le bouton « FR » du lecteur (mémorisé) affiche, sous chaque segment traduit, un français écrit pour l'application (les sources sont dans `scripts/siddur-fr/<section>.json`, indexées par segment ; `npm run`-less : `node scripts/build_siddur_fr.js` les assemble dans `data/siddur/fr/`, chaque traduction étant liée à l'empreinte du texte hébreu pour ne jamais s'afficher en face d'un autre texte). Elle est **en cours** : sont traduits le Chéma et ses bénédictions (Chaharit et Arvit), l'Amida de Chaharit, de Minha et d'Arvit (avec Qédoucha, Birkat Cohanim, Avinou Malkénou, Al hanissim), Barékhou et le Qaddich, Birkat haMazon en entier, les bénédictions courantes (Birkhot haNéhénin, mézouza, arc-en-ciel, éclairs, tonnerre…) et les passages identiques repris d'une section à l'autre (Chéma du coucher, Hallel, Moussaf, etc., en partie). Les psaumes entiers (Ps 67, 90, 91, 104, 121) reprennent la Bible du Rabbinat (1899, domaine public) des données Tanakh de l'application ; le reste est écrit pour l'application. Le script reprend automatiquement une traduction pour tout segment au texte identique. Les autres sections affichent « pas encore de traduction ». À relire par une personne compétente. Le bouton « 'Hol haMoed » de l'accueil apparaît pendant 'Hol haMoed. Le texte n'est JAMAIS retouché : `siddurCore.js` lit les consignes du livre (« בקיץ », « בחורף », « בעשרת ימי תשובה », « בראש חדש », « בחנוכה ופורים », « בתענית ציבור »…) et calcule, pour le jour HÉBRAÏQUE (qui change à la sortie des étoiles, lieu de l'écran Zmanim), si chaque variante s'applique : oui (surlignée), non (estompée, ou, pour un ajout entier comme Yaalé véyavo, Al hanissim ou Avinou Malkénou, repliée sous une ligne qui l'annonce), inconnu (un jeûne individuel : rien n'est caché). Le bouton « Tout afficher » rend le livre tel qu'il est imprimé. Saisons : Machiv haRouah du 22 Tichri au 14 Nisan ; « Barékh alénou » d'hiver (véten tal oumatar) dès le 7 'Hechvan en Israël, dès le soir du 4 décembre dans la diaspora (le 5 avant une année civile bissextile). Les consignes qui remplacent un mot (« עֹשֶׂה שָׁלוֹם [בעשרת ימי תשובה אומר: הַשָּׁלוֹם] בִּמְרוֹמָיו ») ne sont donc ni supprimées ni déplacées. Réglages : taille, voyelles, police (bouton « Aא » : les six polices du Tikkoun, Noto Serif par défaut ; le gras du livre garde la police du texte), « Tout afficher » (mémorisés) ; le siddour (et ses traductions) se garde seul pour prier sans réseau : au premier affichage il est chargé en arrière-plan, une fois, par le service worker ; un bouton discret « 🧭 Direction du Kotel » est à droite de « Prier maintenant » ; l'Omer met en valeur la ligne du jour. Un jour de Chabbat ou de fête, l'écran prévient que ce siddour est celui de la semaine. Testé dans `tests/siddurCore.test.js` (consignes, blocs de l'Amida aux bons segments, calendrier, intégrité des données) et `e2e/siddur.spec.js`. Contenu halakhique (table des consignes, dates des changements de saison) **à relire par une personne compétente**. À faire : suite de la traduction française (Pessoukéi dézimra, Hallel, Vidouï, Qorbanot, Birkat haLévana…), Chabbat et fêtes (non prévu pour l'instant).

**Zmanim : horaires du jour** (`js/zmanimCore.js`, `js/app/zmanim.js`, écran `#screen-tool-zmanim`, groupe « Bible et tradition » de l'Atelier, et bouton « Zmanim » du volet « Textes » du profil Religieux) : les horaires halakhiques d'un jour pour n'importe quel lieu de la Terre, calculés sur l'appareil (hors-ligne) avec l'algorithme solaire NOAA/Meeus (public, écrit ici : `@hebcal/core` est sous GPL et n'est pas embarqué). Un horaire est un instant UTC ; le fuseau IANA et l'heure d'été ne servent qu'à l'affichage (`Intl`), donc aucune table de fuseaux. Un horaire qui n'existe pas à cette latitude (été à Tromsø) vaut `null`, affiché « — », jamais une heure inventée. Lieu : recherche de localité (Open-Meteo, seul le nom tapé est envoyé), position de l'appareil (`js/location.js`), coordonnées saisies, favoris ; stockés dans `localStorage` (`zmanimPlace`, `zmanimFavs`, `zmanimOpts`). Horaires : aube, début des téfilin, lever, fin de la Chéma et de la Tefila (Gra et Magen Avraham), 'hatsot, Minha Guedola et Qetana, plag, coucher, sortie des étoiles, nuit de Rabénou Tam, 'hatsot laïla, heures zmaniyot, bougies et fin de Chabbat (avec la paracha). Les opinions se règlent dans l'écran (aube 16,1° ou 72 min…, étoiles 7,083° ou 8,5°…, bougies automatiques : Jérusalem 40, Haïfa 30, Israël 20, diaspora 18). Arrondi prudent : ce qui est une limite (fin de la Chéma, bougies, coucher) vers le bas, ce qui est un début (aube, lever, étoiles) vers le haut. S'y ajoutent, sans réseau : Daf Yomi (cycle de 2 711 jours depuis le 5 janvier 2020), Téhilim du mois (division en 30 jours, les jours 29 et 30 réunis dans un mois de 29 jours), Tahanoun ou non, et la fenêtre de Birkat haLevana (molad en temps moyen de Jérusalem ; 7 jours après le molad, usage séfarade, jusqu'à la mi-mois). Calés sur des relevés de CalJ (Marseille, 11-12 novembre 2026 : 15 horaires à une minute près, bougies 16:58, fin de Chabbat 18:01, Békhorot 54/55, Birkat haLevana du 16 au 23 novembre) dans `tests/zmanimCore.test.js` ; parcours dans `e2e/zmanim.spec.js`. Les réglages reprennent ceux de CalJ : « Utiliser l'altitude » (oui/non), aube (16,1° Rav Posen, ou 72 min. proportionnelles Rav Ovadia Yossef), début des téfilin (11° Rav Posen, 6 min. proportionnelles après l'aube Rav Ovadia, 10,2° Otsrot Yérouchalayim), base de Magen Avraham indépendante de l'aube affichée (aube du Rav Posen ou du Rav O. Yossef), Minha Guedola « lahoumra » (le plus tardif de 30 min. et ½ heure zmanit), étoiles (7,083° Rav Posen, 8,5°, 13,5 min. proportionnelles Rav Ovadia), Rabénou Tam (16,1° ou 72 min. proportionnelles), 'Hatsot laïla (12 h après midi, ou milieu de la nuit). Les « minutes proportionnelles » sont des minutes ZMANIYOT (1/60 d'une heure zmanit du Gra ; 72 minutes = 1,2 heure zmanit), comme dans le calendrier de Rav Ovadia Yossef ; à ne pas confondre avec les minutes fixes. Vérifié sur deux relevés de CalJ à Marseille : le 21 juin 2026, avec « 72 min. prop. » pour Rabénou Tam, ils affichent 22:54, soit exactement 72 minutes zmaniyot (1,2 heure zmanit de 1 h 16) après le coucher ; 16,1° donnerait 23:22 et 72 minutes fixes 22:34. Le 11 novembre, leur 18:46 correspondait au réglage 16,1° (le premier choix de leur liste). 'Hatsot laïla : 12 heures après midi (Michna Beroura, défaut) ou 6 heures après les étoiles (Breslev). Contenu halakhique **à relire par une personne compétente**. À faire : rappels (bougies, fin de la Chéma) par notifications locales, Hilloulot (dates de décès des sages : il manque un jeu de données vérifié avec dates hébraïques). Navigation de date sur une ligne (« ‹ date ›  Aujourd'hui »), la date civile avec la date hébraïque dessous ; le bouton ouvre un calendrier de l'application (jour civil en grand, jour hébraïque en petit, point sur Roch 'Hodesh et les fêtes, mois hébraïques couverts en en-tête), à la place du sélecteur du système qui ne montre pas l'hébraïque ; à la veille de Pessa'h, l'encadré du 'hamets s'insère entre « Matin » et « Journée ».

**Poids et mesures bibliques** (`js/measuresCore.js`, `js/app/biblical-measures.js`, écran `#screen-tool-measures`, groupe « Bible et tradition » de l'Atelier) : trois onglets — distances, volumes, monnaies — qui ont chacun un convertisseur (une valeur, une unité biblique ou moderne ; les équivalents s'affichent dans deux fenêtres repliables, « Unités bibliques » fermée par défaut et « Unités modernes » ouverte) et une leçon (tableaux des livres, opinions, notes). Chaque famille a une unité de base : le doigt (la coudée en compte 24 ; 48 cm selon Rav Naé, 57,6 cm selon le 'Hazon Ich, au choix dans le convertisseur), l'œuf ou bétsa (l'épha en compte 432 ; ≈ 22 L) et la proutah (le chékel en compte 640 ; ≈ 11,4 g d'argent). Les rapports entre unités bibliques sont donc exacts ; seule la conversion vers mètres, litres et grammes est approchée (le signe ≈ le dit). Pour les monnaies, c'est le poids d'argent qui compte, selon trois avis au choix (Rav Naé, Gueonim, Rashi) : la chaîne est commune (1 dinar = 6 ma'ot, 1 sela = 4 dinars = 768 proutot, 1 talent = 60 mines de 25 sela), et seul le poids de la proutah varie. La sela pèse 19,2 g (Rav Naé), 17 g (Gueonim) ou 14,1 g (Rashi), donc le talent ≈ 28,8 kg, 25,5 kg ou 21,15 kg. Le tableau « Vaut / Cette monnaie » est généré à partir de cette chaîne. Un bouton « A / א » affiche les noms des unités et des avis (les rabbins) en hébreu, dans chacun des quatre domaines ; le choix est mémorisé. Les distances comptent trois avis sur la coudée : Rav Naé (48 cm), Rav Moché Feinstein (21,25 pouces, soit 53,975 cm, Igrot Moshé OC 1:136) et 'Hazon Ich (57,6 cm) ; le pouce (inch) est une unité moderne. Les onglets suivent la dépendance entre mesures : distances, puis superficies (la coudée au carré), volumes, et monnaies.  Le quatrième onglet, « Superficies », mesure les surfaces à partir de la coudée carrée : le beit seah vaut 2 500 coudées², soit 576 m² (Rav Naé, coudée de 48 cm), 729 m² (Rav Moché Feinstein, 54 cm) ou 829,44 m² ('Hazon Ich, 57,6 cm) ; le beit rova en est le quart, le beit letech vaut 15 beit seah, et le beit kor 30 beit seah. Le cinquième onglet, « Temps », n'est pas un convertisseur : il compare les moments du jour selon le Gra (lever et coucher, jour de 12 heures zmaniyot) et le Magen Avraham (aube et sortie des étoiles, 72 minutes de part et d'autre). Les formules : shema à 3 heures zmaniyot, tefila à 4, midi à 6, guedola (mincha guedola) à 6½, ketana (mincha ketana) à shkia − 2½ heures zmaniyot, plag haMincha à shkia − 1¼ heure zmanit. Un exemple daté (lever 6 h, coucher 18 h) donne shema 9 h / 8 h 24, mincha ketana 15 h 30 / 16 h 12, plag 16 h 45 / 17 h 42 ; quatre avis sur la durée après le coucher sont aussi listés. Les formules sont dans `zmanimOf` (`js/measuresCore.js`), testées dans `tests/measuresCore.test.js`. Les tableaux des livres (équivalences entre monnaies, volumes en œufs) sont encodés tels quels dans `MONEY_TABLE` et `VOLUME_TABLE`, et `tests/measuresCore.test.js` vérifie que le calcul les retrouve case par case. Pour les volumes, deux avis au choix, chacun avec la valeur exacte de son œuf : Rav Naé (œuf de 57,6 mL, épha de 24,8832 L, log de 0,3456 L) ou 'Hazon Ich (épha de 43,0 L, œuf d'environ 99,5 mL, log d'environ 0,597 L). Le tableau de la leçon reproduit les valeurs de Rav Naé.

**Citations** (`js/citationsCore.js`, `js/app/citations.js`, écrans `#screen-tool-citations` et `#screen-tool-citation`, groupe « Repères » de l'Atelier) : un recueil de phrases qui ont marqué l'histoire, **sans nombre fixé** : il grossit par lots (`assets/citations/NN.json`, listés dans `assets/citations/index.json`, chargés à l'ouverture de l'écran et précachés par `sw.js`). Une recherche sans accent (texte, auteur, contexte, version originale), des filtres (époque, thème, fiabilité, « Incontournables »), deux tris (par date, par auteur) et un affichage par tranches de trente. Chaque fiche donne la phrase, son contexte, sa source précise et **sa fiabilité** : *attestée*, *attribuée* ou *apocryphe*. Les phrases apocryphes (« Qu'ils mangent de la brioche », « Et pourtant elle tourne ») sont gardées exprès, avec la vraie origine. Quand l'auteur a une carte « Naissance de… » parmi les panthéons, la fiche l'ouvre (liée par identifiant, `naissance`) et propose de jouer sur sa biographie ; sans carte, elle s'affiche sans bouton. Le recueil compte plus de cent quarante citations (sept lots), dont des maximes des **Pirké Avot** et des versets de **Kohélet** avec leur texte hébreu. Règles d'écriture, statuts de fiabilité et gabarit d'une entrée : `docs/citations.md`. `tests/citationsCore.test.js` vérifie les règles, l'unicité des identifiants, la validité de chaque entrée et l'existence des liens. Contenu en français seulement, **à relire par un enseignant**.

| Outil | Ce qu'il fait |
|---|---|
| **Convertisseur d'années** | Une année (de 3 800 av. J.-C. à 2100) dans les onze ères de `js/eraConverter.js`, avec la règle repliable ; dit quand l'ère n'existe pas encore ou plus (république de 1792 à 1805, ères japonaises), et les deux réponses quand l'ère change en cours d'année. Aussi proposé dans la fiche du niveau 3 du Monde 0. |
| **Chronologie des chefs d’État** | Liste verticale pour 40 pays : la France, de Clovis à Emmanuel Macron, et trente-neuf pays importants (États-Unis, Royaume-Uni, Russie, Chine, Iran, Allemagne, Japon, Brésil, Inde…), choisis par un bouton « Pays » (`js/stateLeadersCore.js`, `js/stateLeadersData.js`, `js/stateLeadersGouvernements.js`, `js/app/state-leaders.js`). Une dernière section du menu, **Empires et grandes puissances disparues**, liste les empires de la carte (Rome antique, de Romulus et Rémus, -753, à Romulus Augustule, 476 ; empires maya, chinois, byzantin, aztèque, inca, mongol, ottoman, perse, l’Égypte antique, la Grèce antique et la Babylonie), dans `js/stateLeadersEmpires.js` : leurs listes s'arrêtent à la fin de l'empire, sans chef « en fonction » (`historique`). Pour les régimes parlementaires qui ont une liste de chefs du gouvernement (Royaume-Uni, Israël, Canada, Australie), deux boutons permettent de choisir entre chefs d’État (par défaut) et chefs du gouvernement. : à gauche les années de début et de fin de règne ou de mandat, à droite le nom et la fonction. Le fond indique la dynastie ou le régime républicain ; un trait sépare chaque nouveau régime. Recherche par nom ou fonction. Liste indicative, testée pour l'ordre des dates et les groupes (`tests/stateLeadersCore.test.js`). |
| **Généalogie biblique** | Un seul arbre horizontal d'Adam aux enfants de Jacob (`js/genealogyCore.js`, `js/app/genealogy.js` ; environ 600 personnes : d'Adam à Jésus, selon les livres de la Bible et la généalogie de Matthieu 1 ; les personnages nommés dans les récits principaux, pas toutes les listes de noms) : lignée d'Adam à Noé, les soixante-dix nations de Genèse 10, la famille d'Abraham, d'Ésaü, la maison de Jacob arrivée en Égypte, Moïse, Aaron et Miriam. Cartes bleu clair (hommes) et rose clair (femmes), conjointes en pastilles, mère indiquée quand le père a plusieurs unions, pointillés pour les descendants lointains ; branches repliables, zoom, recherche (français ou hébreu). Sens vertical par défaut (Adam centré en haut), bouton 🔄 pour le sens horizontal. Trois boutons collés en haut à droite : « A » (français, par défaut), « א » (hébreu sans voyelles) et 🔄 (sens), choix mémorisés. **Menu « Catégories »** (à droite des repères « Hommes » et « Femmes » ; `CATEGORIES` dans `js/genealogyCore.js`, `js/app/genealogy.js`, `tests/genealogyCore.test.js`) : douze catégories en deux groupes, chacune avec sa couleur (point dans le menu, filet de la liste, contour des cartes de l'arbre). *Origines* : dix générations d'Adam à Noé, patriarches et matriarches, douze fils de Jacob, soixante-dix nations (numérotées). *Époques* : juges (15, avec Éli et Samuel), royaume uni, rois de Juda (20), rois d'Israël (13 dans l'arbre), prophètes (18, dans l'ordre des livres du Tanakh), prophétesses (6), et deux catégories à contenu propre (`js/genealogyChronology.js`, `tests/genealogyChronology.test.js`) : **Les 48 prophètes** (liste de Rachi sur Meguila 14a, tirée du Seder Olam, lue sur Sefaria : 46 noms numérotés avec leur verset, Daniel remplacé par Chemaya selon Rachi, puis les deux dont Rachi écrit « je ne sais pas » ; un bouton mène à la personne quand elle est dans l'arbre) et **Chronologie des règnes** (20 rois de Juda et 19 d'Israël avec la durée du texte ; dates roi par roi selon Thiele, Albright, Galil ou Kitchen, d'après les tableaux de Wikipédia ; et un tableau des repères des deux datations : sortie d'Égypte, David, fondation du Temple, division du royaume, destruction du premier Temple, soit 3338 pour la tradition = 423 av. J.-C. contre 586 pour les historiens). **Datation de la tradition roi par roi** (choix « Tradition (Seder Olam) » de la liste) : le Seder Olam ne donne pas de date par roi, mais des durées, des synchronismes et quatre totaux que j'ai lus dans le texte (Sefaria, Seder Olam Rabba 15 à 28) : Asa commence la 20e année de Jéroboam (SO 16), 155 ans de la fondation du Temple à la réfection de Joas (SO 18), 218 ans de celle-ci à celle de Josias (SO 24), 410 ans de Temple (Yoma 9a, jusqu'en 3338). Les 20 rois de Juda sont datés en années de la création (l'année N est 3761 − N av. J.-C.) en additionnant les durées depuis la division (2964), avec un repère ✓ (ancré par un total), ≈ (ajusté) ou rien (déduit) ; `tests/genealogyChronology.test.js` vérifie les quatre totaux sur la chaîne. Deux chevauchements : les 16 ans de Jotham sont dans les 52 d'Ozias (SO 19, et c'est le seul moyen d'obtenir les 218 ans), et Josaphat et Joram se chevauchent de 4 ans (le texte de Sefaria dit 7 ans, SO 17, mais 7 ans donneraient 152 ans au lieu de 155 : on retient 4, qui retombe aussi sur 3338 et sur le tableau de Chabad à un an près) ; Joram, Achazia, Athalie et Jotham sont donc marqués ≈. Le texte de Sefaria porte 14 ans pour Roboam, une coquille (17 + 3 = 20). Les rois d'Israël : les Rois donnent l'année du roi de Juda où chacun commence (vérifiée dans `data/tanakh`) ; on en tire la date pour Jéroboam jusqu'à Jéroboam II (ancrés sur Asa, Josaphat, Joas et Amatsia, et cohérents : Jéhu + 28 ans = Yehoachaz), et le synchronisme seul pour Zacharie, Challoum, Menahem, Pekahya, Pekah et Osée, dont les années d'Ozias se contredisent (SO 19). Un an d'écart est possible partout (comptage des années d'avènement). Absents de l'arbre, nommés dans les notes : Shamgar, Zacharie, Challoum, Menahem, Pekahya, Pekah, Osée roi d'Israël, Abdias, Malachie, Houlda. Contenu **à relire par une personne compétente**. |
| **Chaîne de transmission** (prototype) | De Moïse aux maîtres de la Michna et de la Guémara, en partant de Pirké Avot : qui a reçu la Torah de qui (`js/transmissionCore.js`, `js/app/transmission.js`, écran `#screen-tool-transmission`, groupe « Bible et tradition » de l'Atelier, après la généalogie ; 110 maîtres et groupes, une carte chacun : 54 de Pirké Avot, 29 autres tannaïm de la Michna et 27 amoraïm principaux (14 de Babylonie, 13 d'Israël) ; trois boutons choisissent ce qui s'affiche : « Pirké Avot », « Tannaïm » ou « Avec amoraïm », choix mémorisé dans `transmissionScope`). Ce n'est pas un arbre mais un graphe orienté maître → élève (un élève a parfois plusieurs maîtres : Rabbi Meïr, Rabbi Akiva et Elisha ben Abouya), rangé par rangs de transmission, Moïse en haut ; les cartes des Zougot sont violettes (rôles Nassi ♛ et Av Beth Din ⚖ de la Michna Haguiga 2:2), celles des Tannaïm bleues, celles des amoraïm d'Israël vertes et celles des amoraïm de Babylonie orange. Les amoraïm reprennent les maîtres et élèves du dictionnaire araméen (Rav, Chmouel, Rabbi Yohanan, Rav Yehouda, Abayé, Rava, Rav Papa…) et descendent de Rabbi Yehouda HaNasi. Toucher une carte met en valeur sa chaîne jusqu'à Moïse (orange) et ses élèves (vert) et ouvre sa fiche : référence dans Avot, maîtres et élèves (boutons), **source de chaque lien**, et un bouton vers sa fiche du dictionnaire araméen quand elle existe. Chaque lien a un type (maître, second maître, père, famille) et un indicateur « discuté » (pointillés, « ? ») ; un maître que les sources ne relient à personne reste sans lien plutôt qu'un lien inventé. **Mise en page** : une barre compacte (recherche, zoom, jeu, trois boutons de section), puis la carte, qui prend tout le reste de l'écran (environ 78 % de la hauteur d'un téléphone, sans rien de fixé en bas) ; un bouton « œil » (`#tr-eye-btn`, mêmes icônes que la légende des axes de la frise) masque ou montre les noms des groupes (la légende de couleurs), masqués par défaut sur un téléphone en portrait (choix mémorisé dans `transmissionLegend`) ; la fiche d'un maître est une feuille en bas, fermée par « × », qui n'existe que pour un maître choisi ; elle réserve sa hauteur (environ 24 % de l'écran, défilante), et la carte se réduit au-dessus (environ 79 % de l'écran sans fiche, environ 53 % avec). La barre de recherche est collée sous les boutons ronds. Recherche en français ou en hébreu, zoom, bouton « A / א » (choix mémorisé dans `transmissionLang`). Un rang de plus de sept cartes se range sur plusieurs lignes. Limites du prototype : Pirké Avot chapitres 1 à 5 seulement (pas le chapitre 6), 29 tannaïm de la Michna sur les quelque 150 qu'elle nomme (ceux dont la génération et les liens sont sûrs), références de mishna données seulement quand elles sont sûres (sinon le chapitre), amoraïm : les principaux seulement (pas les générations tardives ni les maîtres de seconde importance) ; leurs liens sont ceux de la tradition (Séder haDorot), à confirmer par une source écrite pour chacun. Contenu écrit à la main d'après le texte d'Avot, le Talmud et la tradition (Séder haDorot), **à relire par une personne compétente** ; `tests/transmissionCore.test.js` vérifie l'absence de cycle, les sources, les rôles des paires et l'accord avec les sages du dictionnaire araméen. |
| **Chaîne de transmission : après la Guémara** | La suite de la chaîne, jusqu'à nos jours : savoraïm et guéonim (rose), richonim (ocre : Rachi et les Tossafistes, le Rif, le Rambam, le Ramban, le Rachba, le Rosh…), 'aharonim (indigo : Rabbi Yossef Karo, le Rema, le Ari, le Maharal, le Gaon de Vilna, Volozhin, le Hatam Sofer, Rav Kook, Brisk…), soit 92 maîtres de plus avec dates, lieu, œuvres et la source de chaque lien (`js/transmissionMedievalData.js`, branché dans `js/transmissionCore.js` : grp `gueonim` / `richonim` / `aharonim`, champ `med`). Cinq portées cumulatives : Pirké Avot, Tannaïm, Amoraïm (par défaut), Moyen Âge, Jusqu'à nos jours (la Hassidout garde sa carte). Les liens discutés portent `doute` ; aucun lien lorsque les notices n'en disent rien (le Maharal, le Gaon de Vilna). La fiche d'un maître donne ses œuvres et un bouton vers la Bibliothèque ; le jeu « Maîtres et élèves » n'utilise pas ces maîtres. À relire par une personne compétente. |
| **Bibliothèque juive** | Qui a écrit quoi, quand et où : 88 œuvres de la Michna à nos jours (Michna, Tossefta, Talmud de Jérusalem et de Babylone, Midrach Rabba, Targoumim, Guéonim, Michné Torah, Choulhan Aroukh, Zohar, Tanya…), rangées par période ou par genre, avec recherche, fiche (auteur, date « vers », lieu, ce que c'est, attribution traditionnelle quand elle diffère, ex. le Zohar) et lien vers l'auteur dans la chaîne (`js/libraryCore.js`, `js/app/library.js`, écran `#screen-tool-library`, groupe « Bible et tradition » de l'Atelier, après « Chaîne de transmission », icône 📚). Aucun texte de prière, aucune image de livre. À relire par une personne compétente. |
| **Pur et impur : animaux et aliments** | Lévitique 11 et Deutéronome 14, au même format que les tableaux à filtrer des korbanot (listes déroulantes, recherche, « Effacer les filtres », cartes avec étiquettes et référence) : cinq onglets. **Signes** (quadrupèdes : pied fendu et rumination ; eau : nageoires et écailles ; oiseaux ; insectes ; rampants, avec la source de la tradition). **Animaux** : 27 lignes (les dix animaux permis de Deutéronome 14:4-5, les quatre à un seul signe : chameau, chafan, lièvre, porc ; les huit rampants impurs), filtrables par catégorie, statut, signes et texte. **Oiseaux** : les 22 noms (20 dans le Lévitique 11:13-19, 21 dans le Deutéronome 14:12-18), filtrables par verset, avec les signes de la Michna (Houlin 3:6). **Sauterelles** : les quatre sortes (arbé, solam, hargol, hagav) et une vérification des signes (Michna Houlin 3:7), avec la réserve de la mésora. **Mélanges** : kilé zéraïm, kilé hakérèm, chaatnez, kilé bhéma, bœuf et âne, viande et lait (trois mentions, trois interdits). Les noms hébreux sont vérifiés par test contre le texte de `data/tanakh` ; les noms français sont ceux de la Bible du Rabbinat (identification discutée pour beaucoup d'espèces). `js/foodLawsData.js`, `js/foodLawsCore.js`, `js/app/foodlaws.js`, écran `#screen-tool-foodlaws`, groupe « Bible et tradition » de l'Atelier, après « Hassidout », icône 🥩. Outil d'étude, pas une décision de halakha ; à relire par une personne compétente. |
| **Hassidout** (même écran, entrée « Bible et tradition » et picker « Généalogie » du profil Religieux) | Du Baal Chem Tov aux rebbes actuels : 53 personnes (Habad, Breslev, Mezeritch, Ger, Kotzk, Pshischa, Ruzhin, Sanz, Sighet, Spinka, Vizhnitz, Belz, Satmar, Karlin, Lublin). Les successions (rebbe → successeur, père → fils) sont tracées comme un lien distinct, en pointillés ; les maîtres comme les autres. Chaque fiche donne le conjoint, le statut des sources et les sources. Les données viennent de `scripts/hassidout/personnes-brouillon.tsv`, générées dans `js/hassidoutData.js` par `node scripts/hassidout/build.js` (ne pas éditer le JS à la main). Les lignes « à vérifier » sont affichées avec leur statut et leurs liens en pointillés. Mise en place à l'état actuel du brouillon, avant relecture humaine. |
| **Chiffres romains** | Nombre ↔ chiffres romains de 1 à 3 999, dans les deux sens, avec la décomposition (1994 = M + CM + XC + IV). Seule la forme usuelle est acceptée : IIII est refusé, avec la bonne forme (IV). Une **leçon** (`#screen-tool-roman-lesson`) explique les sept lettres, l'addition, la soustraction, la règle des trois répétitions (et les cadrans à IIII), la méthode et l'usage en histoire. Aussi proposé dans la fiche du niveau 5. |
| **Siècles et années** | Année → siècle, et siècle (en chiffres arabes ou romains) → années, avant et après J.-C. ; le piège des années rondes est expliqué (l'an 1700 est du XVIIe siècle). |
| **Calculateur de durées** | Années entre deux années, et année ± un nombre d'années, **sans an 0** (de 44 av. J.-C. à 14 : 57 ans). |
| **Une date dans les autres calendriers** | Un jour grégorien (de 1583 à 2500) en julien (calcul exact), juif, musulman, persan, bouddhique, japonais, copte (via `Intl`, le calendrier du navigateur) et républicain (calculé ici : 1792-1805, les débuts d'année sont dans `REPUBLICAN_STARTS`). Le calendrier musulman est arithmétique : le vrai dépend de l'observation de la lune et peut différer d'un ou deux jours, ce que l'écran dit. |
| **Repères de périodes** | Les grandes périodes de l'histoire selon **onze découpages au choix** (`js/periodSystems.js`) : France (Antiquité, Moyen Âge, Temps modernes…), Espagne (Al-Andalus et Reconquista, Rois catholiques et Habsbourg, régimes du XXe siècle), Italie (communes, Renaissance, guerres d'Italie, Risorgimento, fascisme…), Allemagne (Réforme, fin du Saint-Empire en 1806, Kaiserreich, Weimar…), monde anglophone (Early Modern, Contemporary…), Russie (Rus' de Kiev, joug mongol, Moscovie, Romanov, Empire, URSS), monde arabo-musulman (califats omeyyade et abbasside, Mamelouks, Ottomans…), Inde (Sultanat de Delhi, Moghols, domination britannique…), Chine (par dynasties, des Xia à la République populaire), Corée (Trois Royaumes, Goryeo, Joseon, colonisation, deux Corées) et Japon (par capitales et shogunats, puis par ères impériales). Chaque période a ses bornes et ce qui est discuté ; le choix est gardé sur l'appareil (`historiaxe_period_system_v1`). Une année saisie donne sa période dans le découpage choisi **et dans les dix autres** : c'est là qu'on voit qu'ils ne coupent pas aux mêmes endroits (1500 : « Temps modernes » en France, Ming en Chine, Muromachi au Japon). Les périodes d'un découpage se suivent sans trou ni recouvrement (testé), et là où des dynasties coexistaient on suit celle des manuels. |
| **Atlas des pays** | Une carte du monde actuelle (`js/app/countries.js`, `js/countriesCore.js`) : on touche un pays, ou on le cherche par son nom ou sa capitale (sans accent), et la fiche donne le drapeau (un emoji, aucune image), la capitale, les langues, la monnaie, la population **avec son année** (estimation 2024 arrondie) et la région. Les statuts disputés (Taïwan, Kosovo, Palestine, Sahara occidental) et les territoires dépendants sont dits. La fiche liste aussi les événements de l'app situés dans le pays (les points de l'Atlas des événements, retrouvés par leur position dans le contour) et en ouvre la fiche. La carte est **autonome** : les contours (`assets/geo/countries.json`, Natural Earth 1:50 m, domaine public, simplifiés, 215 entités) sont locaux, donc elle marche hors-ligne ; seuls les noms écrits sur la carte demandent le réseau (polices d'OpenFreeMap). Les fiches sont dans `assets/geo/countries-facts.json` (écrites à la main, **à relire** ; les populations sont à actualiser chaque année). Sans WebGL, la recherche et les fiches marchent quand même. Quand le pays a son thème « Histoire de … » (les « Histoires nationales », repérées par le drapeau dans leur nom), un bouton **« Jouer sur Histoire de … »** s'insère entre la fiche et les événements extraits et ouvre ce thème. La fiche compte six lignes : capitale, langues, monnaie, population, région, puis **fête nationale** (jour et événement commémoré ; « aucune fête nationale officielle » pour les 16 entités sans fête, dont le Royaume-Uni et les territoires ; les données sont dans `assets/geo/countries-facts.json`, champs `fete` et `fete_jour` `[mois, jour]`, vérifiés à la main). Le menu **Découvrir** (le dé) a un bouton **Pays** : il ouvre dans l'Atlas, carte et fiche comprises, le pays dont c'est la fête nationale aujourd'hui (bannière « Fête nationale aujourd'hui », au sort s'il y en a plusieurs ; `CountriesCore.discoverPick`), sinon un pays au hasard ; le bouton « Un autre pays », en bas d'écran, repioche sans répéter le précédent. |
| **Écran Géographie** | Les jeux de géographie partent du territoire : c'est l'**onglet Géographie** de la barre (`#screen-geo`, `js/app/geo-hub.js`) ; la Salle de jeux, rangée dans l'onglet Histoire, n'a plus de jeux de géographie. En tête, le **défi géo du jour** (le Quiz géographique du jour, avec la série), « Réviser mes pays faibles », « Ma maîtrise des pays » et « Mes scores » ; puis **Le monde** (Monde et les cinq continents, chaque tuile avec la part des pays maîtrisés au Quiz des pays), **Pays en détail** (la France en grand, puis les États-Unis, le Canada, l'Allemagne, l'Italie et la Chine), **Thèmes sans frontières** (Relief et eaux, Heures et distances, Cartes du passé, Écritures du monde), l'**Atlas** (pays, carte physique, cartes historiques, écritures) et, en bas, **les six collections** d'avant (Quiz des pays, Villes du monde…) pour qui les cherche. Toucher une tuile ouvre `#screen-geo-area` : la carte du territoire, « Que voulez-vous apprendre ? », puis ses **sujets** (pays et frontières, capitales, drapeaux, villes, distances… ; départements, préfectures, régions pour la France ; les États, Länder, provinces ou régions et leurs capitales pour un pays détaillé), chacun avec **ses façons de jouer** (l'icône du verbe, et un libellé court quand deux jeux du sujet ont le même verbe : « Sur la carte », « Silhouette »). Toucher une façon de jouer ouvre le panneau de lancement **avec le territoire déjà réglé** : la zone du Quiz des pays (aussi pour les villes et les défis) et le pays ou continent de Régions du monde ; leurs lignes « Où ? » disparaissent du panneau, son surtitre rappelle le territoire (« Reconnaître · Afrique »). **Le retour** : une partie lancée d'ici revient au territoire (« Retour » en pleine partie, « Autres jeux… » ou « Changer de réglage » en fin de partie : `geoLaunchHubBack` dans `js/app/geo-launch.js`, appelé par les menus des six collections quand on y revient sans les rouvrir). Catalogue des pages, des sujets et de leurs jeux : `js/geoHubCore.js`, pur, testé par `tests/geoHubCore.test.js` (les 45 jeux du lanceur sont tous joignables, textes en français et en anglais). Silhouettes des tuiles : `js/geoHubShapes.js` (41 Ko, chargé avec l'app, donc hors ligne), produit par `python3 scripts/geo/34_build_hub_shapes.py` à partir des contours de l'Atlas des pays ; la France reprend les 13 régions dessinées pour les aperçus. Parcours : `e2e/lanceur-geo.spec.js`. |
| **Maîtrise des territoires et passeport** | La maîtrise ne se limite plus aux pays. `js/geoMasteryCore.js` (pur, testé par `tests/geoMasteryCore.test.js`) suit, avec **la même règle que les pays** (cinq dernières réponses : *maîtrisé* = au moins 3, 80 % de justes et la dernière juste ; *à revoir* = la dernière fausse ou moins de la moitié ; *en cours* ; *jamais vu*), les **départements** et les **régions** de France (`fr-dep`, `fr-reg` : chaque réponse de Régions et départements, quelle que soit la forme ; « Dans quelle région ? » dans le sens région → département compte pour la région) et les **zones des cinq pays détaillés** (`us`, `de`, `ca`, `it`, `cn` : chaque réponse de Régions du monde ; dans « Remplir la carte », une zone trouvée du premier coup compte juste, trouvée après des erreurs ou passée compte fausse). Les **États des cinq continents** de Régions du monde sont des pays : ils nourrissent la maîtrise des pays du Quiz des pays. État : `historiaxe_geomastery_v1`, **synchronisé avec le compte** (`SYNC_KEYS`, fusion `mergeGeoMastery` : le plus grand compte par élément, les dernières réponses de l'appareil le plus récent) et effacé à la réinitialisation. **Cartes de maîtrise** (`js/app/geo-hub.js`) : sur l'écran Géographie, les tuiles du monde et des continents colorent chaque pays, la tuile de la France chaque département, et chaque tuile porte sa barre et son compte (« 10 / 101 départements maîtrisés ») ; la page d'un territoire montre sa carte en grand (le monde et les continents d'après `js/geoHubShapes.js`, la France par départements, un pays détaillé d'après les contours de Régions du monde chargés à la demande), une légende à quatre niveaux avec leurs nombres, et pour la France la part des régions. **Passeport** (`#screen-geo-passport`, « Mon passeport ») : douze tampons — le monde, les cinq continents (pays), la France (départements), les États-Unis, le Canada, l'Allemagne, l'Italie et la Chine (zones) — obtenus quand **80 %** du territoire est maîtrisé (`GeoMasteryCore.stampOf`) ; un tampon à venir montre en pointillé la part déjà maîtrisée ; toucher un tampon ouvre son territoire. **Un tampon, un costume** : chaque tampon obtenu offre un costume de Clio **au choix du joueur**, parmi les costumes du Chemin qu'il n'a pas encore (même d'un monde pas encore atteint ; les costumes de fête restent ceux de leur fête) ; le choix se fait dans le passeport (« Mon passeport · 🎁 1 » le signale), le costume est offert et porté aussitôt (`RewardsCore.grant`), et le tampon est noté dans `gifts` (`GeoMasteryCore.markGift`, synchronisé) : un tampon perdu puis regagné n'offre pas un second costume. **Remplir la carte** se joue partout : chaque continent, le **monde entier** (194 États, `admin1-wd.json`) et la **France** par départements (96, `admin1-fr.json`) et par régions (13, `admin1-frreg.json`) ; ces trois cartes, au format de Régions du monde (`AdminCore.FILL_AREAS`), sont produites sans réseau par `python3 scripts/geo/35_build_fill_maps.py` à partir des contours de Régions et départements et de l'Atlas des pays (chefs-lieux des régions écrits dans le script ; Paris, la petite couronne et le Territoire de Belfort sont aussi des points). Les départements et régions trouvés nourrissent la maîtrise `fr-dep` / `fr-reg`, les États du monde celle des pays. |
| **Lanceur des jeux de géographie** | Les six écrans de jeux de géographie (Quiz des pays, Villes du monde, Régions du monde, Régions et départements, Défis cartes et repères, Quiz des écritures) n'affichent plus de réglages en haut de page : leur menu range les jeux sous **sept façons de jouer**, toujours désignées par le même verbe et la même icône — **Situer** (toucher sur la carte), **Reconnaître** (un contour, un drapeau, une photo), **Nommer** (capitale, préfecture, numéro, fête…), **Comparer** (lequel est le plus… ? remettre dans l'ordre), **Enquêter** (des indices), **Estimer** (distances, heures), **Remplir la carte** — puis **Tout mélanger**. Toucher un jeu ouvre **le même panneau partout** (`#geolaunch-sheet`) : **un aperçu animé propre à chaque jeu, sur son territoire** (`js/app/geo-previews.js` : la vraie question et la vraie réponse — le Nigeria et Abuja en Afrique, Brasília pour le monde, le Finistère et son numéro 29 pour la France ; « Les pays sur la carte » montre la carte du territoire, « Les silhouettes » un pays seul ; les comparaisons comparent des pays nommés, les estimations des villes du territoire ; SVG dessiné sans rien charger, immobile avec « réduire les animations »), une phrase de règle, **les seuls réglages qui comptent pour ce jeu**, sous des noms identiques — *Où ?* (zone, pays ou continent de Régions du monde, territoire français, écritures), *Niveau* (un seul par jeu : Facile, Moyen, Difficile ; pour Remplir la carte, Découverte, Facile, Moyen, Difficile), *Rythme* (sans chrono, 15, 7, 3 s ; **Rafale** et **Survie** ne sont plus des jeux mais des rythmes de « Tout mélanger », grisés à deux), *Réponse* (choisir ou taper : l'ancien QCM et la saisie libre sont un même jeu, « Capitales, monnaies, langues »), *Longueur*, *Joueurs* (seul ou à deux : l'ancien Duel) — et « Jouer ». Échap, « × » ou un toucher à côté le ferment ; le clavier y reste (Tab boucle) puis revient à la carte du jeu. Les réglages restent ceux de chaque jeu (zone, niveau, chrono et longueur : les réglages partagés du Quiz des pays) ; seuls Réponse, Joueurs et Rafale/Survie sont propres au panneau (`historiaxe_geolaunch_choice`). Catalogue (les 45 jeux, leurs réglages, la forme lancée selon le choix) : `js/geoLaunchCore.js`, pur, testé par `tests/geoLaunchCore.test.js` (aucune forme perdue, textes en français et en anglais) ; écran : `js/app/geo-launch.js` ; parcours : `e2e/lanceur-geo.spec.js` (chaque jeu des six écrans ouvre son panneau). |
| **Quiz des pays** | Un jeu de questions sur les pays (`js/modes/geoquiz.js`, `js/geoQuizCore.js`, `js/geoQuizSessionCore.js`), lancé depuis l'Atlas des pays ou la Salle de jeux. **Réglages** : zone (monde, Afrique, Amériques, Asie, Europe ou Océanie), difficulté (une part des pays de la zone, les plus peuplés d'abord : facile 20 %, moyen 50 %, difficile tous les pays, avec des fausses réponses de la même région ; une petite zone garde au moins 6 pays, et l'écran donne le nombre réel), nombre de questions (5, 10, 20, 50) et chrono (sans chrono par défaut, 3 s, 7 s ou 15 s par question) ; les réglages restent sur l'appareil. **Formes** : QCM (indices et quatre réponses), drapeau → pays, « touche le pays » sur la carte, **carte → nom** (le pays est surligné, sans nom, quatre noms à choisir), **saisie libre** (nom ou capitale tapés ; accents, majuscules, article et fautes légères tolérés, sauf si la saisie est plus proche d'un autre pays), **fêtes nationales** (fête → pays ou pays → fête), **Qui suis-je ?** (indices révélés un à un, à la demande ou à chaque erreur ; chaque indice resté caché rapporte 20 points), **Pays mystère** (6 essais ; chaque proposition donne distance, direction et proximité ; 20 points par essai restant), **Rafale** (60 s pour enchaîner, la question suivante arrive seule) **Survie** (3 vies, une par erreur), **Voisins** (quel pays a une frontière terrestre avec X ; les voisins viennent de `nb` dans `assets/geo/countries-facts.json`, calculés sur les contours puis complétés à la main pour trois frontières que le tracé simplifié manque ; les trois mauvaises réponses ne sont ni voisines ni à moins d'un degré, `nr`), **Classer par superficie** et **Classer par population** (`js/rankOrderCore.js`, `js/modes/rankorder.js`, écran `#screen-rankorder`, testés dans `tests/rankOrderCore.test.js`) : des noms de pays à remettre en ordre, du plus grand au plus petit (superficie) ou du plus peuplé au moins peuplé (population) — **3 pays en facile, 4 en moyen, 5 en difficile** ; la zone et la difficulté bornent les pays comme partout, « Nombre de questions » et le chrono valent aussi (bonus de vitesse des Villes du monde). On touche les pays dans l'ordre ; la correction colore chaque carte (verte au bon rang, rouge sinon), donne les chiffres (km² ou habitants) et 100 points sont répartis entre les pays bien placés. Deux voisins du classement diffèrent d'au moins 25 % (20 % en difficile ; relâché jusqu'à 10 % si la zone est petite), parce que les sources divergent. L'Antarctique n'est jamais proposé. Les superficies sont le champ `area` (km²) de `assets/geo/countries-facts.json`, tiré de Wikidata par `scripts/geo/16_build_areas.py` (recoupé avec l'aire calculée sur les contours ; cinq valeurs corrigées à la main) ; les populations, le champ `pop` de l'Atlas des pays (estimations 2024 arrondies). Rien n'est enregistré. **Plus ou moins** (le plus peuplé, au moins 1,5 fois, ou le plus au nord, d'au moins 8° de latitude), **Chefs d'État** (qui dirigeait en telle année, d'après les listes de `js/stateLeadersCore.js` pour 33 pays ; une année n'est posée que si un seul mandat la couvre) et **Duel à deux** (deux joueurs sur le même appareil, chacun son tour, le même nombre de questions, rien d'enregistré), et **panaché**, qui mélange QCM, drapeau, carte, carte → nom, saisie, fêtes, Qui suis-je ?, voisins et plus ou moins (un pays une seule fois, jamais plus de deux fois la même forme de suite). Le chrono par question ne s'applique ni à la Rafale, ni à la Survie, ni au Pays mystère. **Maîtrise** : chaque réponse alimente le suivi du pays interrogé (vu, réussi, cinq dernières réponses) ; un pays est *maîtrisé* (au moins 3 réponses, 80 % de réussite et la dernière juste), *à revoir* (dernière fausse, ou moins de la moitié de réussite), *en cours* ou *jamais vu*. « Ma maîtrise des pays » montre les drapeaux par continent selon ce niveau ; « Réviser mes pays faibles » tire d'abord les pays à revoir (tous niveaux confondus), puis les pays en cours, puis les nouveaux, en panaché, sans chrono et hors des records. Un « Qui suis-je ? » trouvé après des erreurs ne compte pas comme su ; « plus ou moins », « chefs d'État » et le duel ne nourrissent pas la maîtrise. **Quiz géographique du jour** : dix questions panachées (monde, niveau moyen, sans chrono) tirées de la date : **7 du Quiz des pays, 2 des Villes du monde (la capitale d'un pays) et 1 de relief (« dans quel pays se trouve… ? »)**, voir `js/geoDailyMixCore.js` et `tests/geoDailyMixCore.test.js`. Les villes et le relief ne nourrissent pas la maîtrise des pays. Hors ligne, si ces données manquent, des questions de pays les remplacent (la partie reste jouable, mais n'est plus identique à celle des autres joueurs), donc les mêmes pour tous ; seule la première partie du jour compte (`daily` dans l'état), la série compte les jours de suite. **XP et trophées** : une partie donne un cinquième de ses points en XP (300 au plus ; moitié moins en révision), + 10 par pays devenu maîtrisé, + 100 pour le quiz géographique du jour ; six trophées (Globe-trotter, Cartographe, Sans-faute géographe, Voyageur assidu, Flair de détective, Rafale d'érudit). La maîtrise et le quiz géographique du jour sont synchronisés avec le compte (`mergeGeoQuiz` : plus grand compte par pays, meilleur score par jour). Le jeu de pays comprend les territoires et les entités contestées, sauf la Palestine, que le quiz exclut. **Points** : 100 par bonne réponse, + 10 par bonne réponse de suite déjà obtenue (jusqu'à + 50), + un bonus de vitesse avec un chrono : 300 divisé par le temps accordé, réduit selon le temps restant (jusqu'à 100 points à 3 s, 43 à 7 s, 20 à 15 s) ; un temps écoulé compte comme une erreur. **Scores** : le meilleur score de chaque réglage et les 50 dernières parties sont enregistrés (`historiaxe_geoquiz_v1`) et **synchronisés avec le compte** (`mergeGeoQuiz` : le meilleur score de chaque réglage, les historiques réunis sans doublon) ; « Mes scores » les montre, avec **Mes statistiques** : parties jouées, pourcentage de bonnes réponses, plus longue série et une ligne par forme (parties, réussite, meilleur score, série). « Ma progression » trace le pourcentage de bonnes réponses de chaque partie (les 50 dernières) ; « Pays les moins bien réussis » et « mieux réussis » classent les pays vus au moins deux fois (moins de 100 % pour les premiers, au moins 80 % pour les seconds). Les compteurs ne sont jamais tronqués (contrairement aux 50 dernières parties) ; à la fusion entre deux appareils, chaque compteur prend le maximum, donc une partie jouée sur un seul appareil peut ne pas apparaître dans le total de l'autre. À la fin, les erreurs sont listées avec la bonne réponse, et « Rejouer mes erreurs » en fait une partie de révision, qui n'est pas enregistrée. Tests : `tests/geoQuizCore.test.js`, `tests/geoQuizSessionCore.test.js`, `tests/sync-merge.test.js`, `e2e/geoquiz.spec.js`. |
| **Villes du monde** | Cinq jeux de villes, de dix questions, dans la section « Jeux géographiques » de la Salle de jeux (la carte « Villes du monde » ouvre un menu) : `js/modes/cities.js`, `js/cityGameCore.js`, `js/cityHistoryCore.js`. **Les villes** : `assets/geo/cities.json` (environ 1 150 villes : au moins 500 000 habitants, plus toutes les capitales, avec le nom français, le pays rattaché à l'Atlas, les coordonnées et la population maximale connue), produit par `node scripts/cities/build_cities.js` à partir de Wikidata (CC0) ; à relancer pour la mettre à jour. Le script écarte les entités administratives (« Ville de Madrid », « Métropole de Lyon », « Grand New York »), ne garde qu'une ville par nom et par pays, et corrige à la main quelques libellés (`NAME_FIXES`). Les populations sont des estimations d'années différentes : elles ne servent qu'à départager et à classer. **Les jeux** : « Capitale ou plus grande ville ? » (la capitale d'un pays ou sa plus grande ville, avec l'autre en piège parmi les réponses ; la plus grande ville n'est posée que si elle devance la suivante d'au moins 30 %), « Quelle ville est la plus au nord (ou au sud) ? » (quatre villes de pays différents, l'une nettement devant les autres : au moins 3 degrés), « Touchez la ville sur la carte » (une carte sans aucun nom, tracée avec les contours locaux, donc hors ligne ; 100 points, moins avec la distance, `exp(−d / 1 300 km)` après 10 km de tolérance), « Classer les villes par population » (quatre villes de pays différents, d'au moins 100 000 habitants, séparées d'au moins 30 % ; 25 points par ville bien placée) et **Villes de l'histoire**. Les mauvaises réponses viennent du même continent en difficulté « difficile ». **Réglages** : la zone, la difficulté et le chrono sont ceux du Quiz des pays (même choix, même enregistrement) ; la zone et la difficulté ne gardent que les villes des pays retenus. Avec un chrono, chaque question a son temps accordé : sans réponse, c'est une erreur ; une bonne réponse rapide gagne le bonus de vitesse du Quiz des pays, proportionnel à la justesse pour les jeux de carte et de classement. Rien n'est enregistré. **Villes de l'histoire** : « Où se déroule ce fait ? », un fait de l'Atlas des événements à situer en touchant la ville. Le vivier est celui du Mode Carte (lieux sûrs, sans drapeau « discutable »), limité aux lieux de **ville** qui se rattachent à une ville du jeu : à moins de 5 km de son centre, ou de 12 km avec le même nom (Röcken, où naît Nietzsche, n'est pas Leipzig). **Un fait dont le titre nomme la ville est écarté**, faute de quoi le jeu ne demanderait que de situer une ville connue. On montre le titre, l'année et le thème ; la description, qui nomme souvent la ville, vient après la réponse (elle se charge à la demande, `Pack.ensureDescriptions`). Une ville au plus par partie, tirée avec un poids racine de son nombre de faits ; au plus deux naissances ou décès. **Période** : Toutes, Antiquité (avant 500), Moyen Âge (500–1491), Époque moderne (1492–1788), Époque contemporaine (1789 →) ; le choix reste pendant la session, et une période a moins de faits, donc une partie peut être plus courte. Sur la base actuelle : environ 1 800 faits dans 360 villes. Tests : `tests/cityGameCore.test.js`, `tests/cityHistoryCore.test.js`. |
| **Carte physique du monde** | **Un relief sans pays ni villes**, sur lequel on pose des tracés par catégories (`js/app/physical-maps.js`, `js/physicalMapsCore.js`, écran `#screen-tool-physical`, groupe « Cartes » de l'Atelier, icône ⛰️) : fleuves, mers et océans (dont les mers intérieures), détroits, canaux, lacs, déserts, montagnes, plateaux, sommets, volcans, forêts, îles, péninsules, cols — 351 éléments, chacun avec son nom français, un niveau de difficulté (1 très connu, 3 difficile) et un sous-type. **Données générées** par `scripts/geo/20_build_physical.py` (voir `scripts/geo/README.md`) à partir de **Natural Earth (domaine public)** : `assets/geo/physical.json` (~660 Ko, géométries simplifiées) et `assets/geo/relief.webp` (~740 Ko, relief ombré déjà re-projeté en Mercator, posé comme `image` MapLibre par ses quatre coins, de 60° S à 80° N). La sélection et les noms sont écrits à la main dans le script (Natural Earth n'a pas de noms français pour les fleuves) ; les **canaux** et **huit détroits que Natural Earth ne livre pas (ou en poussière de polygones)** sont tracés à la main (`h: 1` : un trait pour un canal, un disque centre + rayon pour un détroit, donc approximatifs) ; `d: 1` marque une définition discutable (mer ou lac : Caspienne, Aral, mer Morte). **Deux façons de s'en servir** : *Explorer* (une liste groupée par catégorie, ou un toucher sur la carte : une bande invisible de 20 px rend un fleuve touchable au doigt, et le plus petit tracé l'emporte quand des surfaces se recouvrent, comme le Sahara et le désert de Libye ; la fiche nomme l'élément) et *Jeu « où est… ? »* (dix manches tirées selon le niveau — les plus connus reviennent plus souvent —, on pose un repère, **la distance se mesure à la forme** : 0 dedans ou sur le tracé, sinon au bord le plus proche, avec une tolérance de 30 km pour un fleuve, 15 pour un canal, 20 pour un détroit ; points = 100 × exp(−d/D), D propre à chaque genre ; rien n'est enregistré, comme dans tout l'Atelier). Les **puces de catégories** filtrent l'exploration comme le vivier du jeu. La case **« Frontières »** ajoute les contours des pays (`assets/geo/countries.json`, déjà utilisé par l'Atlas des pays), en traits seuls, sans noms : elle sert à se situer, la carte politique restant celle de l'Atlas. Aucun nom n'est écrit sur la carte (pas de police du réseau) : ils sont dans la fiche et dans l'invite. Le relief se voit net jusqu'au zoom 6, les tracés restent nets au-delà. `tests/physicalMapsCore.test.js` vérifie les données (identifiants, cadres, ancre dans la forme, couverture minimale par catégorie) et la géométrie sur de vrais repères ; Le jeu est aussi proposé dans la **Salle de jeux** (section « Jeux géographiques », carte « Relief : où est… ? », `openPhysicalGame` : le même écran, ouvert directement sur la partie ; « Retour » ramène à la Salle de jeux). `e2e/carte-physique.spec.js` parcourt l'écran (exploration, jeu, récompenses, Salle de jeux). **Fiches enrichies** (`assets/geo/physical-facts.json`, 43 Ko, **rédigées à la main**, valeurs arrondies « ≈ » ; **à relire par un enseignant**) : une fiche par élément, avec les champs de son genre (`FACT_FIELDS` dans `js/physicalMapsCore.js` : fleuve → longueur, source, embouchure, pays traversés ; mer ou océan → superficie, profondeur maximale, pays riverains ; détroit → ce qu'il relie, largeur, pays ; canal → longueur, ouverture, ce qu'il relie, pays ; lac → superficie, profondeur, pays ; désert → type, superficie, pays ; montagne → point culminant, longueur, pays) et un texte « À retenir ». Elles s'affichent en exploration et **après chaque manche du jeu** (c'est le moment où l'on retient). Le fichier est facultatif au chargement : sans lui, la carte et le jeu marchent. Le test impose une fiche par élément, des champs du bon genre et quelques repères à ne pas déformer (Everest 8 849 m, mont Blanc 4 806 m, Danube : dix pays…).
**Récompenses** (comme le Quiz des pays) : à la fin d'une partie menée à son terme, **XP = un cinquième des points** (200 au plus pour dix manches ; elle nourrit la ligue de la semaine), **la série du jour**, un **record par sélection de catégories** (`configKey` : « all », ou les genres triés ; dix manches sur les seuls fleuves ne se comparent pas à dix manches sur tout) et les 30 dernières parties, enregistrés sous `historiaxe_physical_v1` — **ajouté à `SYNC_KEYS`**, fusionné par `mergePhysical` (meilleur score de chaque sélection, historiques réunis sans doublon, compteurs au maximum) et effacé à la réinitialisation. **Trois trophées** : *Explorateur du relief* (10 parties, avec sa progression dans le profil), *Œil de géographe* (900 points sur dix manches) et *Du Nil à l'Himalaya* (700 points sur dix manches avec toutes les catégories) ; une petite sélection (cinq manches seulement pour les canaux) ne donne pas de trophée de score. Abandonner en route ne rapporte rien. **Maîtrise par élément** (même règle que les pays du Quiz des pays, `masteryOf` dans `js/physicalMapsCore.js`, testée contre celle des pays) : chaque manche alimente le suivi de l'élément interrogé — `items` dans `historiaxe_physical_v1` : manches (`n`), réussies (`ok`, soit au moins 60 points : dedans, sur le tracé ou tout près), instant et cinq dernières manches (`run`). Un élément est *maîtrisé* (au moins 3 manches, 80 % de réussite et la dernière réussie), *à revoir* (dernière ratée, ou moins de la moitié de réussite), *en cours* ou *jamais vu*. La maîtrise est enregistrée **à chaque manche** (abandonner n'en efface rien) et **synchronisée** (`mergePhysical` : le plus grand compte de chaque élément, les dernières manches de l'appareil le plus récent). L'écran du jeu affiche « Ma maîtrise : N maîtrisés · N à revoir · … » pour les catégories choisies ; en exploration, la liste marque les éléments maîtrisés (« ✓ ») et à revoir (« ↻ ») et la fiche dit où l'on en est. **« Réviser mes éléments faibles »** (proposé avant la première réponse d'une partie et à la fin d'une partie) tire dix éléments d'après la maîtrise — à revoir d'abord (les plus ratés en tête), puis en cours, puis jamais vus (les plus connus d'abord), puis maîtrisés pour compléter —, mélangés ; **sans record ni décompte de partie, moitié moins d'XP, pas de trophée de score** (comme la révision du Quiz des pays). Quatrième trophée : *Maître du relief* (50 éléments maîtrisés, avec sa progression dans le profil).
**Sommets, plateaux, forêts** (38 éléments, 244 au total) : les **plateaux** (11, dont le plateau tibétain, l'Altiplano, le Deccan, le plateau du Colorado, les hauts plateaux d'Éthiopie) viennent de Natural Earth comme les déserts ; les **sommets** (22 : Everest, K2, mont Blanc, Cervin, Elbrouz, Kilimandjaro, Aconcagua, Denali, Fuji, Etna, Vésuve, Mauna Kea…) sont des **points** (coordonnées saisies dans `PEAKS` de `scripts/geo/20_build_physical.py` ; tolérance de toucher 30 km, barème D = 200 km ; ils se touchent au doigt par une zone invisible de 18 px et passent avant les surfaces) ; les **forêts** (5 : Amazonie, bassin du Congo, taïga eurasiatique, forêt boréale d'Amérique du Nord, Bornéo) sont des **polygones grossiers dessinés à la main** (`FORESTS`, marqués `h: 1`, donc « approximatifs » dans la fiche) : Natural Earth n'a pas de couverture forestière vectorielle. Choix volontairement limité aux plus grands, aux plus hauts ou aux plus célèbres. Les fiches ont des champs propres : sommet → altitude, massif, pays, première ascension ; plateau → altitude moyenne, superficie, pays ; forêt → type, superficie, pays. **Attention** : la sélection « tout » (clé `all`) contient désormais ces trois genres ; les records déjà enregistrés sous `all` restent, mais ne se comparent plus tout à fait à ceux d'avant. **Volcans** (genre à part, 21 éléments : Etna, Vésuve, Stromboli, Santorin, piton de la Fournaise, Krakatoa, Tambora, Merapi, Pinatubo, mont Saint Helens, Yellowstone, Kīlauea, Mauna Loa, Popocatépetl, Cotopaxi, montagne Pelée, Eyjafjöll, Nyiragongo, Ol Doinyo Lengai, Erta Ale, Sakurajima ; `VOLCANOES` dans `scripts/geo/20_build_physical.py`) : des points, comme les sommets (tolérance 30 km, D = 200 km). Fiches : altitude, type (stratovolcan, volcan-bouclier, caldeira), pays, éruption marquante. Un volcan connu surtout pour son altitude (Fuji, Kilimandjaro, Mauna Kea, Elbrouz, Chimborazo) reste dans les **sommets**, et un test interdit qu'un élément soit dans les deux genres. **Îles et archipels, péninsules, cols, et cinq forêts de plus** (351 éléments au total, 14 genres) : **51 îles et archipels** (`ISLANDS`, depuis les classes Island et Island group de Natural Earth : de vraies formes pour les îles — Groenland, Madagascar, Bornéo, Grande-Bretagne, Corse, Crète, Cuba… — et une zone qui enveloppe chaque archipel — Hawaï, Canaries, Baléares, Galápagos, Grandes et Petites Antilles, Maldives, Philippines, archipel du Japon, Cyclades ; le sous-type dit « île » ou « archipel ») ; **16 péninsules** (`PENINSULAS`, classe Pen/cape : péninsule Ibérique, Scandinavie, Balkans, Arabie, Indochine, sous-continent indien, Corne de l'Afrique, Kamtchatka, Yucatán, Floride, Corée, Crimée…) ; **17 cols** (`PASSES`, des points, tolérance 25 km, saisis à la main : Grand-Saint-Bernard, Simplon, Saint-Gothard, Brenner, Roncevaux, Somport, Tourmalet, Galibier, Khyber, Khunjerab, Libertadores, Cumberland Gap, South Pass… ; à petite échelle leurs points se recouvrent dans les Alpes, il faut zoomer) ; **forêts** : Nouvelle-Guinée, forêt tempérée de feuillus du nord-est de l'Amérique du Nord, forêt pluviale du Pacifique nord-américain, Forêt-Noire et forêt des Landes (dessinées à la main, donc approximatives). Au toucher, une île passe avant l'archipel qui l'enveloppe. Fiches : île → superficie, point culminant, pays ; péninsule → superficie, pays ; col → altitude, massif, ce qu'il relie, pays. `assets/geo/physical.json` pèse désormais ~660 Ko. **Pas encore fait** : les isthmes et les caps, les détroits et les golfes de plus, davantage de forêts tempérées d'Europe et d'Asie, les fleuves secondaires. |
| **Cartes historiques** | **Trente-six entités**, rangées dans un **menu déroulant à quatre groupes d'apogée** (« jusqu'en 500 », « entre 500 et 1500 », « entre 1500 et 1800 », « depuis 1800 » : des bornes neutres plutôt que Antiquité ou Moyen Âge), car trente-six puces encombreraient l'écran (seules les deux à quatre dates de l'empire choisi restent des puces) : Mésopotamie, Égypte pharaonique, Empire maurya, Han, Empire romain, Empire d'Aksoum, Empire gupta, civilisation maya, Empire perse achéménide, Empire d'Alexandre (et royaumes des Diadoques), Empire byzantin, Califat arabe, Empire carolingien, Saint-Empire romain germanique, Empire du Mali, Empire mongol, Empire songhaï, Empire ottoman, Empire de Charles Quint, Empire aztèque, Empire inca, royaume de Kongo, Empire chinois des Qing, Empire d'Éthiopie, Empire britannique, Empire russe, Empire napoléonien, Empire austro-hongrois, Empire colonial français, Empire parthe, Empire perse sassanide, Mapungubwe et Grand Zimbabwe, Empire khmer, Empire du Japon, Empire allemand et Royaume de Prusse. Une zone formée de plusieurs anneaux (des îles, des territoires séparés) porte le même nom partout : la légende n'en fait qu'une ligne. Chacune a 2 à 4 **instantanés datés** (Rome en 14, 117 et 395 ; Byzance en 565, 1025 et 1450 ; le partage de Verdun en 843 ; les quatre khanats mongols en 1279…), souvent en plusieurs zones colorées. **Deux façons de regarder** : « Par empire » (le menu, puis une date) et « Par date » (un **curseur temporel** de 3500 av. J.-C. à 2000, à échelle irrégulière, qui montre toutes les entités existantes à l'année choisie, chacune avec la carte la plus proche ; toucher une ligne ouvre l'empire ; des dates repères en raccourci). Par empire, la carte colore la zone, la fiche donne capitale, période, un texte par date et les événements de l'app **situés dans la zone pendant la période de l'entité** (ouverture de leur fiche). **Les contours sont dessinés à la main (`js/historyMapsCore.js`) et approximatifs** : aucune source libre fiable, et un tracé « exact » serait trompeur (frontières anciennes floues, discutées). Ils peuvent déborder sur la mer : un **masque de mer** (`assets/geo/sea.json` : tout ce qui n'est pas terre, calculé une fois à partir de l'union des pays actuels et **découpé en cases de 30°** ; un seul polygone « monde moins 1 200 masses de terre » se faisait mal trianguler et laissait des bandes de mer parasites sur la terre selon le cadrage ; la source `sea` est en `tolerance: 0`) ne laisse colorée que la terre. Chaque entité a ses villes repères (`places`), en points toujours visibles et en noms (réseau). Pour ajouter une entité ou une date : un anneau `[lon, lat]` de plus dans `ENTITIES` ; `tests/historyMapsCore.test.js` refuse un contour qui se recoupe ou une ville repère mal placée (par exemple Londres dans l'Empire romain de l'an 14). |
| **Atlas des écritures** | **Trente-sept écritures** sur une carte du monde (`js/writingCore.js`, `js/app/writing-atlas.js`, écran `#screen-tool-writing`, groupe « Cartes » de l'Atelier ; données dans `assets/geo/writing.json`, chargé à la demande). Sans choix, chaque pays est coloré selon le **type** de son écriture principale (alphabet, abjad, abugida, syllabaire, logogrammes, mixte ; la légende est sous la carte) ; on touche un pays ou une zone, on cherche (par nom d'écriture, autre nom, langue ou pays, sans accent : « coree » trouve le hangeul, « inde » en trouve cinq) ou on parcourt un menu groupé par type. La fiche donne le type (avec ce que représente un signe), l'**époque** (« vers 700 av. J.-C. », ou la fourchette d'une écriture historique), le statut (actif ou historique), le berceau, la filiation, les langues, l'aire, **un texte dans la graphie d'origine** (**au moins sept mots, ou une vraie phrase, dans chaque langue** : le début de l'article 1er de la Déclaration universelle des droits de l'homme (officiel ou traduit par nos soins, pour la plupart des langues vivantes), un verset ou une devise (le Notre Père en syriaque et en vieux-slave, les Trois Refuges en tibétain, la devise de l'Inde en sanskrit, l'inscription du sarcophage d'Ahiram en phénicien, la corne de Gallehus en runes), ou une liste de sept à huit mots de base avec leur sens pour les écritures disparues ou rares (hiéroglyphes, cunéiforme, linéaire B, ogham, cherokee, n'ko, tifinagh, inuktitut, yiddish) ; chaque exemple porte `lang` et `dir` pour la bonne police et le bon sens d'écriture, et un test (`tests/writingCore.test.js`) refuse un exemple trop court) avec sa translittération et son sens. **Plusieurs langues par écriture** : la langue de l'exemple est toujours dite, et une ligne **← Langue →** sous le texte (flèches rondes, qui n'apparaissent que s'il y a une autre langue de ce côté) passe à la suivante : le latin se lit en douze langues (espagnol, français, anglais, allemand, italien, portugais, néerlandais, polonais, turc, vietnamien, indonésien, swahili), le cyrillique en quatre (russe, ukrainien, bulgare, serbe), l'écriture arabe en trois (arabe, persan, ourdou), l'alphabet hébraïque en deux (hébreu, yiddish), le devanagari en quatre (hindi, marathi, népalais, sanskrit), le chinois en simplifié et en traditionnel… (`samples` dans `assets/geo/writing.json` ; le premier exemple est repris à la racine de l'écriture). **Pays à plusieurs écritures** : l'Inde (neuf écritures) et le Sri Lanka (deux) n'ont pas d'écriture principale ; ils sont en violet-gris (« Plusieurs écritures » dans la légende) et les toucher ouvre la liste de leurs écritures à choisir (`shared` dans `writing.json`). Les écritures de l'Inde du Sud et de l'Ouest ont leur zone dessinée (Gujarat, Karnataka, Kerala, Sri Lanka cingalais…), et les événements de l'app situés dans l'aire pendant l'époque de l'écriture. **L'aire** d'une écriture actuelle est composée de pays de `assets/geo/countries.json` (la carte de l'Atlas des pays : exacte, et la recherche par pays marche) ; les **contours dessinés à la main** (`zones`, comme les Cartes historiques : approximatifs, masque de mer, anneaux contrôlés par les tests) ne servent qu'à ce que les pays décrivent mal (États de l'Inde, Mésopotamie, vallée du Nil, Scandinavie des runes…) ; les sept écritures historiques (phénicien, runes, ogham, linéaire B, cunéiforme, hiéroglyphes, glagolitique) n'ont que des zones. Le texte est **à relire par un enseignant**. **Polices** : une écriture rare s'afficherait en carrés vides sur bien des appareils ; chacune des 31 écritures hors latin, grec, cyrillique, chinois, japonais et coréen a donc sa police Noto (SIL OFL), **réduite aux seuls signes de ses textes d'exemple, dans toutes les langues** (`assets/fonts/writing/<id>.woff2`, 200 Ko en tout) et déclarée dans `css/fonts.css` (famille « HX Ecritures », une face par écriture limitée par `unicode-range` : le navigateur ne télécharge que la police dont l'écriture est à l'écran). `scripts/writing/build_fonts.py` les fabrique et réécrit le bloc de `css/fonts.css` (à relancer quand un `text` change : `tests/writingFonts.test.js` détecte un signe sans police). L'Atlas et ses polices sont précachés par le service worker : il marche dès le premier lancement hors ligne. Seuls le chinois, le japonais et le coréen s'en remettent aux polices de l'appareil, et la fiche le dit. Tests : `tests/writingCore.test.js` (données, anneaux, blocs Unicode, recherche, câblage) et `e2e/outils.spec.js`. Le **Quiz des écritures** (ci-dessous) s'ouvre depuis le bouton « Jouer sur le Quiz des écritures » de la fiche. |
| **Quiz des écritures** | Trois jeux de dix questions, dans la section « Jeux géographiques » de la Salle de jeux (la carte ouvre un menu) et depuis la fiche de l'Atlas des écritures : `js/writingQuizCore.js` (tirage et règles, pur, testé dans `tests/writingQuizCore.test.js`), `js/modes/writingquiz.js` (écran `#screen-writingquiz`). **« Quelle est cette écriture ? »** : un texte dans sa graphie (avec `lang` et `dir`), quatre noms, de préférence du même type (un abjad parmi des abjads) ; l'alphabet latin n'est jamais demandé par son texte (l'exemple est en vietnamien). **« Où est née cette écriture ? »** : le nom ou un extrait, à situer en touchant le berceau sur une carte muette ; 100 points sur place, moins avec la distance (le barème de « Touchez la ville »), puis la carte montre le berceau, le point touché et l'aire de l'écriture. **« Classer par ancienneté »** : quatre écritures de la plus ancienne à la plus récente, au moins 250 ans entre deux voisines parce que les dates d'origine sont approximatives ; 25 points par écriture bien placée, et la correction donne les dates. **Réglages** : les écritures de la partie (toutes, actuelles, historiques) et le chrono du Quiz des pays (même choix, même enregistrement ; bonus de vitesse identique aux Villes du monde). Rien n'est enregistré. |
| **Défis cartes et repères** | Douze jeux de dix questions, dans la section « Jeux géographiques » de la Salle de jeux (la carte « Défis cartes et repères » ouvre un menu ; un seul écran, `#screen-geogames`, `js/modes/geogames.js`). Mêmes réglages que le Quiz des pays (zone, difficulté, chrono, enregistrés avec lui ; la zone ne borne que les pays et les villes) et même bonus de vitesse (`CityGameCore.withSpeed`) ; rien n'est enregistré. Quatre modules purs, testés sans navigateur : **Silhouettes** (`js/silhouetteCore.js`, `tests/silhouetteCore.test.js`) — « Quel est ce pays ? » (un contour noir, QCM) et « Plus étendu » (deux contours qui remplissent chacun leur case, échelle non respectée : à la même échelle la taille à l'écran donnerait la réponse ; l'échelle réelle, en km, n'apparaît qu'après la réponse ; lequel est le plus étendu ?, écart d'au moins 1,6 ; le dessin est un SVG tiré de `assets/geo/countries.json`, centré, l'antiméridien recollé, sans les territoires lointains ni les petites îles ; ni territoire, ni entité contestée, ni pays de moins de 3 000 km² ou en archipel épars) ; **Distance à l'estime** (`js/distanceGameCore.js`) — un curseur de 0 à 20 000 km (échelle quadratique : fin pour les courtes distances), points selon l'erreur relative, et « Laquelle de ces villes est la plus proche ? » (trois villes de pays différents, écart net) d'après `assets/geo/cities.json` ; **Fleuves, lacs et sommets** (`js/reliefQuizCore.js`) — embouchure (les autres réponses viennent d'autres bassins : jamais le golfe du Mexique avec l'océan Atlantique), pays traversé, pays NON traversé (jamais un voisin du cours : la liste d'une fiche oublie parfois un pays), le plus long, le plus vaste, le plus haut (écart d'au moins 20 %), d'après `assets/geo/physical-facts.json` ; **Fuseaux horaires** (`js/timezoneGameCore.js`, `tests/timezoneGameCore.test.js`) — « Quelle heure est-il là-bas ? » (« Paris : 20:00 → Astana : ? », avec « le lendemain » ou « la veille » quand on passe minuit), « Quel est le décalage horaire ? » (+8 h, −5 h 30, +5 h 45…) et « Quelle ville a la même heure ? » (quatre villes de pays différents). Les questions portent sur le **15 janvier ou le 15 juillet** (l'heure d'été change les décalages : Paris +1 h puis +2 h, Sydney +11 h puis +10 h) : facile et moyen en janvier, difficile tire les deux saisons. Facile : capitales et villes d'au moins 2 millions d'habitants, décalages en heures entières, toujours depuis Paris, heure de départ pile ; moyen : tous décalages (Inde +5 h 30, Népal +5 h 45), départ de Paris une fois sur deux, à la demi-heure ; difficile : toutes les villes, au quart d'heure, et pour « même heure » des mauvaises villes à moins de 1 h 30 de la bonne. Les fausses réponses sont les erreurs qu'on fait vraiment (une heure de trop : l'heure d'été oubliée ; le sens du décalage inversé ; la demi-heure oubliée). **Données** : `assets/geo/city-timezones.json` (un fuseau IANA par ville et deux décalages ; 22 Ko), produit par `python3 scripts/geo/32_build_timezones.py` : fuseaux de Natural Earth « Populated Places », **recoupés avec `zone.tab` de la base IANA** (le champ de Natural Earth se trompe parfois : Lagos y est à l'heure d'Athènes), la Chine entière à l'heure de Pékin ; les décalages viennent de `zoneinfo`, et les tests les recomptent avec la base horaire de Node. Les règles horaires changent : relancer le script quand un pays abandonne l'heure d'été. **Noms d'hier** (`js/formerNamesCore.js`, `tests/formerNamesCore.test.js`) — « Noms d'hier, villes d'aujourd'hui » (84 anciens noms : Leningrad, Edo, Constantinople, Léopoldville, Lutèce…, dans les deux sens : « Aujourd'hui, comment s'appelle… ? » / « Quel est l'ancien nom de… ? ») et « Pays qui n'existent plus » (22 États du passé : URSS, Yougoslavie, Tchécoslovaquie, RDA, Zaïre, Ceylan, Haute-Volta… : « Quel pays s'appelait autrefois… ? », « Lequel de ces pays faisait partie de… ? », « Parmi ces États du passé, lequel recouvrait ce pays ? »). Les données sont **rédigées à la main** dans `assets/geo/former-names.json` (ancien nom, nom actuel, pays, période, niveau 1 à 3, note) et à relire par un enseignant ; les tests vérifient les codes pays, les successeurs (aucun territoire) et qu'une fausse réponse n'est jamais un autre nom de la même ville ni un pays issu du même État (la Serbie et le Monténégro sont tous deux issus de la Yougoslavie). La difficulté borne les entrées (niveau 1 en facile : une partie sur les États du passé y compte six questions) et, en difficile, choisit des fausses réponses de la même partie du monde ; 
**Histoire** (`js/empireGuessCore.js`) — « Devine l'empire » (une zone des Cartes historiques sur une carte muette, terre, zone puis mer par-dessus ; un candidat dont le cadre recouvre trop celui de la carte est écarté) et « Remettre les cartes d'un empire dans l'ordre » (3 ou 4 instantanés séparés d'au moins 20 ans). Les contours d'empires sont tracés à la main : ils servent à reconnaître, pas à mesurer. Contenu à relire par un enseignant. |
| **Régions et départements** | Sept jeux de dix questions sur la France, dans la section « Jeux géographiques » de la Salle de jeux (`#screen-france`, `js/modes/france.js` ; règles pures dans `js/franceCore.js`, testées par `tests/franceCore.test.js`). Départements : « Touchez le département sur la carte » (carte MapLibre muette, clic jugé par `FranceCore` : 100 points dans le bon contour, au plus 40 à côté, qui fondent avec la distance au contour), « Quel est ce département ? » (contour en couleur sur la carte de France, SVG), les numéros (56, 2A, 31… dans les deux sens), les préfectures (dans les deux sens ; Paris n'est pas posée) et « Dans quelle région ? ». Régions : « Touchez la région » et « Quelle est cette région ? ». Réglages : la **portée** (métropole, métropole et outre-mer, ou une seule région : « Réviser la Bretagne », enregistrée dans `historiaxe_france_scope`) est propre à ce jeu ; la difficulté et le chrono sont ceux du Quiz des pays. La difficulté borne les départements aux plus peuplés (35 % en facile, 65 % en moyen, tous en difficile, au moins 12) et, en difficile, choisit les fausses réponses parmi les départements les plus proches ; une région n'est jamais réduite. Les jeux de carte ne portent que sur la métropole (l'outre-mer est trop loin) ; les autres jeux, outre-mer compris, dessinent un territoire d'outre-mer seul. **Données** : `assets/geo/france.json` (fiches : 18 régions, 101 départements, préfectures et populations), `france-departements.json` et `france-regions.json` (contours, ~310 Ko), produits par `python3 scripts/geo/30_build_france.py` (IGN Admin Express 2018, simplifiés par `gregoiredavid/france-geojson` puis par Douglas-Peucker ; noms, codes, communes et populations : INSEE via `geo.api.gouv.fr`, Licence Ouverte Etalab). Les 101 préfectures sont écrites dans le script et **contrôlées** : chacune doit être une commune du département dans l'API, sinon le script s'arrête ; les tests vérifient aussi que chaque préfecture tombe dans son département (à 5 km près, les contours étant simplifiés). Contenu à relire par un enseignant. |
| **Régions du monde** | Quatre jeux sur les subdivisions de cinq pays — **États américains, Länder allemands, provinces et territoires canadiens, régions d'Italie, provinces de Chine** — **et sur les États des cinq continents** (voir « Les cinq continents » plus bas), dans la section « Jeux géographiques » de la Salle de jeux (`#screen-admin`, `js/modes/admin.js` ; règles pures dans `js/adminCore.js`, testées par `tests/adminCore.test.js`, qui réutilise la géométrie de `FranceCore`). Le pays se choisit en puces, dans deux rangées : « Régions d'un pays » (les cinq pays) et « Pays d'un continent » (Europe, Amérique, Afrique, Asie, Océanie), un seul choix pour les deux (mémorisé dans `historiaxe_admin_country` : `us|de|ca|it|cn|eu|am|af|as|oc`) ; la difficulté et le chrono sont ceux du Quiz des pays. **« Remplir la carte »** (`adFill*` dans `admin.js`, règles dans `AdminCore` : `fillBudget`, `fillQueue`, `judgeFillTap`, `colorIndexes`) : on donne le nom d'une zone, on la touche ; les zones trouvées **restent colorées** (huit couleurs, les voisines se distinguent) jusqu'à ce que toute la carte soit remplie, Alaska et Hawaï compris (la carte montre alors tout le pays). Quatre niveaux : **entraînement** (erreurs illimitées ; après trois essais ratés sur la même zone, elle clignote en orange) et **facile / moyen / difficile**, dotés d'un budget d'erreurs *proportionnel au nombre de zones* (50 %, 25 %, 10 %, au moins 2 : 25, 13 et 5 erreurs pour les 50 États ; 8, 4 et 2 pour les 16 Länder). Une erreur = toucher une autre zone non trouvée, ou passer son tour (hors entraînement) ; ne coûtent rien : toucher une zone déjà trouvée ou la mer ; une petite zone (moins de 12 000 km² : Brême, Rhode Island…) accepte un clic à quelques km. Fin : carte complétée, budget épuisé ou abandon (les zones restantes passent en orange, la carte reste affichée). Le meilleur résultat par pays et par niveau est gardé dans `historiaxe_admin_fill_best` (une carte complétée l'emporte, puis le moins d'erreurs et le plus rapide). Les trois autres jeux : « Touchez la zone sur la carte » (MapLibre muette, mêmes points que « Régions et départements »), « Quelle est cette zone ? » (contour en couleur sur la carte du pays, SVG) et « Les capitales » (dans les deux sens ; une zone dont la capitale porte son nom — Berlin, Hambourg, Brême, Québec, Pékin, Shanghai, Tianjin, Chongqing — n'est pas posée). Aucune population fiable n'existe dans les données libres : la difficulté ne borne donc pas les zones, elle règle seulement les fausses réponses (au hasard, ou les zones voisines en difficile). **Données** : un fichier par pays, `assets/geo/admin1-us|de|ca|it|cn.json` (contours, nom français, capitale, un point, superficie, vue de la carte ; 40 à 140 Ko chacun, chargés à la demande), produits par `python3 scripts/geo/31_build_admin1.py` (Natural Earth 1:10m « Admin 1 » et « Populated Places », domaine public ; demande `pip install shapely`). Les capitales sont écrites dans le script et **contrôlées** : chacune doit correspondre à un lieu de Natural Earth situé dans la zone (à 25 km près), sinon le script s'arrête. Choix éditoriaux : États-Unis = les 50 États, sans le district de Columbia (ce n'est pas un État) ; l'Alaska et Hawaï (`far`) ne sont jamais demandés sur la carte mais le sont en contour (dessinés seuls) et en capitale ; Italie = les 20 régions, obtenues en fusionnant les 110 provinces de Natural Earth ; Chine = les 31 divisions de niveau provincial de la Chine continentale, **sans Taïwan, Hong Kong, Macao ni les îles de la mer de Chine méridionale** (on ne tranche pas ces questions dans un jeu de géographie). Les superficies sont calculées sur les contours d'origine (surface terrestre : elles peuvent différer des chiffres officiels, qui comptent les eaux). **Les cinq continents** : un continent est un « pays » de plus, dont les zones sont les États : **Europe 44, Amérique 35, Afrique 54, Asie 47, Océanie 14**, soit 194 États (193 membres de l'ONU et l'observateur Vatican). Les quatre jeux s'y jouent tels quels (textes communs « pays » : `admin.ask_*_ct`, `admin.sub_ct` ; budgets d'erreurs proportionnels : 27, 14 et 6 erreurs pour les 54 États d'Afrique ; 7, 4 et 2 pour les 14 d'Océanie). **Données** : `assets/geo/admin1-eu|am|af|as|oc.json` (110 à 260 Ko, chargés à la demande), faits **sans réseau ni dépendance** par `python3 scripts/geo/33_build_continents.py` à partir des fichiers de l'Atlas des pays (`countries.json` pour les contours, `countries-facts.json` pour le nom, la capitale, la superficie, le continent et le statut) : même format que les pays, avec en plus `continent`, `context`, `lonOffset` et, par État, `tol` et `dot`. **Choix éditoriaux** : les États d'un continent sont ceux de l'Atlas (champ `cont`, aucun statut particulier) — la Russie compte en Europe ; la Turquie, Chypre, la Géorgie, l'Arménie et l'Azerbaïdjan en Asie ; l'Amérique est une seule zone (Nord, centrale, Caraïbes, Sud) ; le **Kosovo, Taïwan, la Palestine et le Sahara occidental** (statuts contestés ; la Palestine n'est pas membre de l'ONU et ses frontières sont incertaines, comme le Quiz des pays l'exclut aussi, `EXCLUDED_IDS`) et tous les territoires dépendants (Groenland, Porto Rico, Polynésie française, Hong Kong…) ne sont **pas demandés**. Chaque État est limité à son continent (`KEEP` dans le script : la Guyane française n'est pas dans la France d'Europe, ni les Canaries dans l'Espagne) ; l'Afrique du Sud a trois capitales, Pretoria est attendue. **La carte** : la vue de chaque continent est fixe (`bounds` ; `AdminCore.boundsAll` la renvoie telle quelle : la Russie s'étend jusqu'au Pacifique) ; les pays et territoires voisins qui ne sont pas demandés sont dessinés **en gris** (`context`, couche `ad-context` ; un clic dessus dit « X n'est pas dans la liste de ce continent » — verdict `context` de `judgeFillTap` — et ne coûte rien, comme la mer) ; le niveau de zoom minimal est 0,4 (la vue de l'Amérique est haute). **Micro-États** (moins de 2 500 km² : Monaco, Saint-Marin, le Vatican, Nauru, les Seychelles, les petites Antilles…) : un **point** sur la carte (`dot`, couche `ad-dots`, visible jusqu'au zoom où le contour se voit, vert/orange/couleur de la zone selon l'état) ; un clic y est jugé comme on le voit (`AdminCore.dotAt` : le point le plus proche dans son rayon d'affichage + une marge pour le doigt, calculé par `adDotReachKm`) ; en dessous de 5 000 km², une marge de clic de 4 à 25 km (`tol`, qui remplace la règle des 12 000 km² des pays). Un micro-État n'est pas posé en « Quelle est cette zone ? » (on ne reconnaît pas un contour invisible à cette échelle ; l'Océanie n'y a donc que 7 questions), mais reste une fausse réponse possible. **L'Océanie traverse l'antiméridien** (Fidji, Kiribati, Tonga, Samoa) que MapLibre ne laisse pas franchir : toutes ses longitudes sont **décalées de −60°** dans son fichier (`lonOffset`) — la carte n'a ni fond ni noms et la projection ne dépend pas d'une longitude constante, donc rien ne se voit ; **les longitudes de ce fichier ne sont pas les vraies**, mais les contours et les clics y sont dans le même repère. Tests : `tests/adminContinents.test.js` (effectifs, concordance avec l'Atlas, antiméridien, micro-États, clic sur un pays gris) et `e2e/regions-continents.spec.js` (carte WebGL, cinq continents). Contenu à relire par un enseignant. |
| **Cartes bibliques** | **Sept cartes du Levant** : six refaites à la main d'après un ouvrage de référence en culture biblique, et une septième, les royaumes autour d'Israël vers 830 av. J.-C., reprise de la version anglaise d'une carte de Wikimedia Commons (CC BY-SA 4.0), contours et couleurs inclus, noms en français (voir plus bas). Les six premières : les lieux où Abraham a séjourné (quatre autels), la guerre des rois de Genèse 14 (huit conquêtes numérotées, deux versions de la poursuite d'Abraham en puces), les lieux de Jacob et de ses enfants, les quarante-deux étapes du désert (Nombres 33, avec les guerres et la chronologie des quarante années), le mont Guerizim et le mont Ebal (Deutéronome 27) et le partage de la terre par tribu (treize zones colorées, `zones` dans `js/biblicalMapsCore.js`, recouvertes par le masque de mer des cartes historiques ; seconde carte avec la part supplémentaire de Dan, selon Rachi). **Les royaumes vers 830** ont leur propre fond (`look`, `zones` et `waters` dans `js/biblicalMapsCore.js`) : les contours ont été relevés sur l'image source par segmentation des aplats de couleur (les neuf couleurs de la source, la terre `#f6e2b9`, la mer `#c6ecff`), puis simplifiés ; l'image est posée en Mercator (`pxPerDeg`), la carte se prolonge au-delà par les bords de l'image, et le style des noms (royaumes en capitales grasses, peuples en gris, mer en italique, capitales en étoile, flèche du nord, échelle) est l'affaire de `.bib-atlas` dans `css/style.css`, dont la taille suit le zoom (`--bib-k`). Les coordonnées y sont celles de l'image, schématique : elles ne sont pas celles du terrain, d'où l'exception dans les tests. Un menu choisit la carte, des puces la vue (d'ensemble ou de détail). Pour les six autres, le fond est celui des cartes historiques (pays actuels sans frontières, lacs et fleuves dessinés à la main) ; **les lieux sont des repères HTML** (`maplibregl.Marker`), avec leur nom hébreu, sans police du réseau, et s'affichent par niveaux de détail au zoom (`lv`, `top`, `dense`, `all` dans `js/biblicalMapsCore.js`). Toucher un lieu ouvre sa note et son verset ; la fiche en donne la liste, utilisable sans WebGL. Les positions sont approximatives, `(?)` marque un emplacement discuté. `tests/biblicalMapsCore.test.js` vérifie les positions (dans leurs vues, sur la terre) et les numéros d'étapes. |
| **Calendrier annuel** | Une liste de **366 jours** (le 29 février compris), du 1er janvier au 31 décembre (`js/app/calendar.js`, règles dans `js/calendarYearCore.js`, testées). À gauche la date ; à droite les **fêtes nationales** (le nom du pays avec son drapeau émoji, données de `countries-facts.json`) et les **fêtes chrétiennes à date fixe** (Épiphanie, Chandeleur, Annonciation, Assomption, Toussaint, Noël, etc. ; les fêtes mobiles sont datées pour l'année choisie). Un **champ d'année** (1583-2400, année en cours par défaut) date les **fêtes mobiles** : Mardi gras, Mercredi des Cendres, Pâques, Ascension, Pentecôte et Fête-Dieu, calculées localement (algorithme de Meeus, calendrier grégorien, sans réseau : « 5 avril : Pâques (2026) »), et les **fêtes juives** : Roch Hachana, Yom Kippour, Souccot, Hanouka, Pourim, Pessa'h, Chavouot et Tisha B'Av, calculées par le calendrier hébraïque arithmétique (Reingold et Dershowitz), avec Pourim en Adar II les années à deux Adar. Chaque fête chrétienne porte une croix ✝️, chaque fête juive une étoile de David ✡️, sauf Hanouka qui a une ménorah 🕎. Les **fêtes musulmanes** (Nouvel an hégirien, Achoura, Mawlid, Isra et Miraj, début du ramadan, Laylat al-Qadr, Aïd al-Fitr, Aïd al-Adha) sont calculées par le calendrier hégirien arithmétique, avec le croissant ☪️ ; comme tout calcul, elles peuvent différer d'un jour de l'observation locale de la lune. Les fêtes juives et mobiles n'apparaissent qu'avec une année choisie. **Yom Haatzmaut**, fête nationale d'Israël (5 iyar, depuis 1949), y figure aussi, avec le drapeau et l'année : « 🇮🇱 Israël (2026) ». Elle est affichée à la date de sa célébration officielle (`israelCelebrationDay`) : avancée au jeudi quand le 5 iyar tombe un vendredi ou un samedi (depuis 1951), reportée au mardi quand il tombe un lundi (depuis 2004, règle du Grand Rabbinat) ; la fiche d'Israël dans l'Atlas explique la règle. Sans année (`yearDays(facts)`), le calendrier reste intemporel et ne les montre pas. Une barre de douze mois mène directement à un mois ; sur grand écran, les mois se rangent en trois colonnes. Les **journées des saints patrons des nations du Royaume-Uni** y figurent aussi (Pays de Galles 1er mars, Irlande du Nord 17 mars, Angleterre 23 avril, Écosse 30 novembre), avec le drapeau émoji quand il existe (l'Irlande du Nord n'en a pas) ; la fiche du Royaume-Uni dans l'Atlas donne les quatre journées dans une note, sans les compter comme fête nationale. Le jour courant est surligné. |

Pour ajouter un outil : une fonction pure dans `ToolsCore` (avec ses tests), un écran `screen-tool-…` dans `index.html`, ses textes dans `ui/fr.json` (groupe `tools`),
une entrée dans `TOOL_SCREENS` et une carte dans `#screen-tools`. Un outil se lance avec `openTool(id, écranDeRetour)` ; depuis le Chemin, il rend la main au Chemin
(`PATH_SIDE_GAMES` dans `js/app/path.js`, jusqu'à trois boutons par fiche).

Les **leçons** sont une nouvelle sorte d'épreuve (`js/app/lesson.js`, écran `#screen-lesson`) : des questions
**rédigées à la main** (`js/pathLessons.js` : 9 séries, 71 questions, la première réponse est la bonne et
l'ordre est mélangé à l'affichage). Après chaque réponse, juste ou fausse, l'**explication** s'affiche ; une
erreur coûte une vie. Le contenu reprend les trois idées du cours, avec une correction de l'idée 1 : toute
société combine un temps cyclique (fêtes, saisons) et un temps linéaire (une ère), plutôt qu'opposer un temps
« occidental » linéaire et un temps « juif » cyclique. **Tout ce contenu est à relire par un enseignant.**

### Mondes chrono-thématiques

Un niveau peut fixer ses événements à la main (`ids`, comme au Monde 0) ou les tirer dans une fenêtre de temps
(`from`/`to`), éventuellement **restreinte à des thèmes** (`themes`) : c'est ce qui permettra des mondes « la
Grèce », « Rome » ou « les guerres de Religion » sur le modèle des collections Belin, au lieu de tout ce qui
s'est passé dans le monde à la même époque. Avec des thèmes, les événements non incontournables entrent aussi
dans le tirage (les incontournables restent prioritaires). `PathCore.sliceWindows` propose un découpage en
niveaux d'effectifs voisins : plus le temps est dense, plus les tranches sont courtes.

### Le paysage des mondes

Chaque monde est un petit paysage, façon Castle Crumble : un pré (teinte propre au monde), la route qui serpente, des
décors de l'époque de part et d'autre (oliviers et colonnes en Grèce, tentes et bannières pendant la guerre de Cent Ans,
cratères et barbelés en 14-18, éoliennes et antennes aujourd'hui…) et, au bout du chemin, **le monument que garde le
boss** : grotte ornée, ziggurat, Parthénon, Colisée, château fort, cathédrale, Versailles, Bastille, tour Eiffel,
fort ruiné, tours de bureaux… un monument différent par monde, îles comprises. Le monument s'illumine d'or quand le
boss est vaincu ; un monde pas encore atteint reste en grisaille.

Les dessins sont des SVG à plat (`js/pathSprites.js`, aucune image à charger, pas de dégradé) ; `js/pathScenery.js`
choisit le thème de chaque monde et place les décors de façon déterministe, sans jamais en poser sur la route
(`tests/path.test.js` le vérifie, et que tout dessin cité existe). Pour changer le décor d'un monde, ou en ajouter,
c'est le tableau `THEMES` de `pathScenery.js` ; pour un nouveau dessin, une entrée dans `pathSprites.js`.

### Clio, la mascotte : où elle apparaît

En attendant ses dessins (`docs/direction-artistique.md`), Clio est un chat en emoji qui porte le costume du moment.
Toutes ses apparitions passent par `clioAvatar` (`js/app/clio.js`) : quand les vrais visuels arriveront, c'est le seul
endroit à changer.

- **Sur le Chemin** : debout près du niveau à jouer, du côté opposé à son titre ; elle **marche jusqu'au niveau suivant**
  après une première victoire (immobile si « réduire les animations » est demandé). On peut la toucher : elle encourage.
  À la toute première visite, elle se présente.
- **À la fin d'un niveau** : réaction à la mesure du résultat — contente (1-2 étoiles), ravie (3), douce après une
  défaite, ravie pour un boss.
- **Boss d'un monde vaincu** : elle propose le **costume du monde** (avec un bouton vers la boutique) ou dit ce qu'il manque
  en pièces.
- **À l'accueil, une fois par jour** : bonjour, un mot sur la série quotidienne, ou — si celle-ci s'éteint ce soir — elle dort
  et le dit. Fermable d'un tap.

**Le système de réactions** (`js/clioCore.js`, testé sans navigateur) : un événement donne une humeur (`repos`, `content`,
`ravi`, `triste`, `reflechit`, `salue`, `dort` — les poses d'animation prévues pour l'illustrateur) et une phrase tirée d'une
banque fixe et traduite (`clio.line.<événement>.<n>` dans `ui/fr.json`), jamais deux fois la même d'affilée. Aucun texte
libre ni généré. **Elle n'apparaît jamais pendant une partie chronométrée.** Pour ajouter une réaction : un événement dans
`EVENTS` (humeur + nombre de variantes), ses phrases dans `fr.json`, et un appel à `clioReaction(événement, paramètres)`.
Elle se souvient, sur l'appareil seulement (`historiaxe_clio_v1`, hors synchronisation), de la dernière salutation et des
dernières phrases. Tests : `tests/clio.test.js`, `e2e/clio.spec.js`.

### Les récompenses : pièces, série de victoires, cartes, boutique

La boucle qui donne envie de « jouer encore un niveau » (modèle : Royal Match). Les **règles** sont dans
`js/rewardsCore.js` (pur, testé : `tests/rewards.test.js`), les **écrans et effets** dans `js/app/rewards.js`
(`e2e/recompenses.spec.js`). L'état est dans `historiaxe_rewards_v1`, synchronisé dans le cloud.

- **Pièces 🪙.** Un niveau réussi paie **10 / 15 / 20** pièces selon ses étoiles (**×4** pour un boss), plus une
  **prime au premier passage** (10 ; 30 pour un boss) et une **prime de série**. Un niveau **perdu** paie quand même
  une consolation (2 pièces par épreuve réussie, 6 au plus) : on récompense l'effort. **Rejouer sans faire
  mieux ne paie que 40 %**, sans prime ni carte : on peut rejouer pour le plaisir, pas pour farmer.
- **Parties libres.** Une partie hors Chemin paie peu (8 pièces à la victoire, + points, + parfait, + défi du jour,
  2 pour une défaite) et **plafonne à 200 pièces par jour** ; aucune pièce dans les modes sans enjeu
  (Entraînement, Découverte, Mode Classe, Mode Carte, multijoueur). L'Expédition libre paie 4 pièces par épreuve
  réussie + 20 si elle est menée au bout. Le Chemin reste la source principale.
- **Série de victoires ⚡.** Chaque niveau réussi d'affilée ajoute 5 pièces de plus (25 au plus) ; une défaite la
  remet à zéro (le record reste), un abandon ne la touche pas. Des **primes de palier** tombent à 3, 5, 10 et 20
  victoires (20, 40, 100, 200 pièces). Distincte de la série quotidienne 🔥.
- **Cartes de personnages 🎴.** Un **album par monde** (20 mondes, 8 à 12 figures chacun) : les figures à portrait
  du jeu, classées dans le monde où elles ont **40 ans** (la date des portraits est celle de la naissance :
  Napoléon, né en 1769, est de la Révolution et de l'Empire), une figure dans un seul album. Une carte tombe à la
  **première réussite** d'un niveau, une de plus par étoile gagnée en plus du meilleur résultat, **trois (dont une
  rare au moins) pour un boss**. Les îles piochent dans l'album de leur monde d'attache. Rareté : **légendaire** si
  la figure a une biographie dans le jeu, **rare** si elle est incontournable de son panthéon, sinon commune. Album
  complet : +150 pièces ; carte en double : 10 / 20 / 40 pièces. Toucher une carte de l'album ouvre la fiche.
- **Boutique de Clio 🛍️.** Un **costume par monde** (21, de 100 à 600 pièces), qui ne s'achète qu'une fois le monde
  atteint. Clio est la future mascotte (un chat, qui changera de costume à chaque époque) : en attendant les
  dessins, un chat et l'emoji du costume en tiennent lieu — l'écran le dit. Cinq **costumes de fête** (Père Noël, fêtard, sorcière, bouffon, tenue du Nouvel An chinois)
  ne s'achètent pas : ils sont offerts par le calendrier de l'Avent, le quiz d'Halloween, le jeu du poisson d'avril et celui du Nouvel An chinois et rangés à part dans la boutique (`RewardsCore.specialCostumes`, `grant`).
  Le catalogue a déjà un emplacement « décors d'arrière-plan », vide. Un Chemin entièrement fait à trois étoiles rapporte à peu près de quoi tout
  acheter : ce rapport est vérifié par un test.
- **Effets.** Les étoiles jaillissent l'une après l'autre, le gain monte (`+45 🪙`) pendant que des pièces volent
  jusqu'au porte-monnaie, la série à partir de 3 lance des confettis, puis la carte se retourne. Tout se montre
  d'un coup avec « réduire les animations ».
- **Pas d'argent réel dans la boucle.** Les pièces et les cartes **ne s'achètent jamais** : ce serait des
  « loot boxes » (interdites en Belgique, surveillées en France) dans un jeu joué par des mineurs. Quand la
  monétisation viendra : publicité, retrait de la publicité, costumes ou décors cosmétiques ; jamais de contenu
  pédagogique bloqué, jamais de paquets de cartes payants pour des mineurs, et le Mode Classe reste gratuit (voir « Décisions produit »
  plus bas pour une éventuelle offre réservée aux adultes).

### Décisions produit à garder en tête (non codées)

- **Cartes payantes pour adultes** : écartées pour l'instant, mais envisageables plus tard pour un public adulte
  seulement (vérification d'âge, jamais d'accès aux mineurs). À étudier pays par pays avant toute décision : la
  Belgique interdit les « loot boxes » pour tous, pas seulement pour les mineurs ; une alternative sans hasard
  (acheter une carte précise, pas un paquet tiré au sort) évite le problème.
- **Équipes** : deux familles. **Équipe de classe** : codée (voir « L'équipe de classe » plus bas). **Équipes libres**
  (à concevoir), façon Clash of
  Clans, que tout joueur peut créer ou rejoindre (jeu tout public). Garde-fous prévus dès la conception : aucun
  texte libre entre joueurs (messages et emojis prédéfinis seulement), pseudos modérés, consentement parental sous
  15 ans (RGPD), signalement, et pas de classement public des mineurs avec leur vrai nom.

### Où est quoi

| Fichier | Rôle |
|---|---|
| `js/pathWorlds.js` | **généré** (`node scripts/path_plan.js --write`) et figé : groupes de thèmes, mondes, tranches de temps |
| `js/pathCore.js` | moteur **pur**, testé hors navigateur (`tests/path.test.js`) : construction des mondes, composition d'un niveau, doublons, étoiles, déblocage des niveaux, des mondes et des îles, XP |
| `js/pathLessons.js`, `js/app/lesson.js` | les questions des leçons (pur, testé) et l'écran qui les pose |
| `js/pathRecapCore.js`, `js/pathRecaps*.js`, `js/app/levelRecap.js` | la leçon de fin de niveau : logique pure, textes rédigés (un par niveau) et écran |
| `scripts/path_plan.js` | la liste des mondes, mesurée sur `data/fr.json` → `docs/chemin-du-temps-mondes.md` ; `--write` fige les tranches dans `js/pathWorlds.js` ; `--titles` aide à écrire les titres |
| `js/app/path.js` | l'écran `#screen-path` (carte SVG + pastilles, fiche d'un niveau), le lancement d'un niveau, la récompense (`pathOnLevelFinish`) |
| `js/app/expedition.js` | réutilisé tel quel ; `startExpedition(plan)` lance un niveau (vivier imposé via `revisionMode`, comme la révision) |
| `js/storage.js` | `PATH_PROGRESS_KEY` (`historiaxe_path_v1`), **synchronisée** dans le cloud (`SYNC_KEYS`, aucune modification de l'API) |
| `ui/fr.json` | clés `path.*` (titres des niveaux : `path.worlds.<monde>.levels.<n>`) — **français seulement** : les autres langues retombent sur le français |
| `e2e/chemin.spec.js` | la carte, le Monde 0 et ses leçons, le passage d'un monde, un niveau joué, les étoiles, le déblocage, l'abandon, le boss, et que **chaque niveau démarre avec chacune de ses épreuves** sans alerte |

### Ajouter un monde

Ajouter l'entrée au `PLAN` de `scripts/path_plan.js` (bornes, groupes de thèmes, nombre de tranches, `tiers`),
**en gardant les mondes existants tels quels** (relancer `--write` re-découperait leurs tranches si les données
ont changé : vérifier avec `git diff js/pathWorlds.js` que seules les nouvelles lignes bougent), puis écrire ses
titres dans `ui/fr.json` (`path.worlds.<id>` : `title`, `boss`, `done`, `levels`, 46 caractères au plus : le
test le vérifie). `--titles` liste, pour chaque niveau, ses repères les plus connus.

### Limites assumées de ce prototype

- **Franco-centré** pour le chemin principal à partir de 481 (suivre les collections Belin) ; le reste du monde
  est dans les îles. Les parcours nationaux et la frise personnelle qui grandit à chaque niveau n'existent pas
  encore.
- **Les titres des niveaux sont un premier jet** (195 titres écrits à la main) ; la composition des niveaux,
  elle, est automatique : un repère obscur peut subsister dans une tranche pauvre en événements connus, et les
  niveaux « pointus » (2e et 3e tiers) sont par construction moins célèbres. Une relecture historique reste à
  faire.
- **Les modes jouent sur des années** : dans une tranche courte (6 ans), l'ordre chronologique est grossier.
- **Français seulement** pour les textes ; sur un autre pack de langue, un niveau qui trouve moins de 8
  événements refuse de se lancer (`PATH_MIN_EVENTS`).
- **Aucune mesure de rétention** (voir « Télémétrie » plus haut) : on ne saura pas si le parcours retient
  mieux que le jeu libre sans cela.
- Les étoiles sont synchronisées en « dernière écriture gagne », comme le reste de la progression.
- **Plus de 190 niveaux, jamais testés par des joueurs** : la difficulté (épreuves choisies selon la place du
  niveau dans le Chemin) et la durée d'un niveau (3 à 5 minutes) sont des hypothèses.

## Le Mode Classe : une séance en direct pour une classe

L'enseignant choisit un thème (carte « Mode Classe » dans le groupe Outils de l'écran des
modes), le nombre de cartes (10, 15 ou 20) et obtient un **code de 6 caractères**
(`ABCDEFGHJKLMNPQRSTUVWXYZ23456789` : sans I, O, 0, 1, pour se dicter). Les élèves le
saisissent (Défis › « Rejoindre une classe ») avec leur prénom, patientent dans le salon,
puis **placent les mêmes cartes dans le même ordre** quand l'enseignant lance la séance. Son
écran montre le classement et l'avancement de chacun en direct ; à la fin, **les cartes les
plus ratées** de la classe — ce que l'enseignant va reprendre en cours.

- **Pas de temps réel.** Une classe, c'est ~30 requêtes de quelques Ko toutes les 2,5 s sur
  les fonctions Vercel existantes (`api/classroom.js`, une fonction de plus). Pas de websocket.
- **Le score n'est jamais déclaré par l'élève.** Comme pour le Quiz historique du jour, il envoie le
  **journal cumulatif** de ses placements (renvoyé à chaque carte) et le serveur le rejoue
  (`DailyEngine.replayDailyGame`, désormais avec `{ lives: Infinity }` et un détail carte par
  carte) : mêmes règles que la frise, mais **sans élimination** — trois vies feraient sortir
  des élèves en pleine séance. C'est aussi ce qui donne, carte par carte, qui a juste.
- **Le paquet** est fixé par l'enseignant (ids dans l'ordre de jeu, le premier est l'ancre) ;
  le serveur vérifie qu'ils existent, et **joint les fiches complètes** à la réponse de `join`
  (`cards`). Le contenu change presque chaque jour : un élève dont l'app embarque un pack plus
  ancien (app de l'App Store, onglet ouvert depuis des jours) joue avec la fiche du serveur
  quand la carte lui manque ou que sa date a été corrigée depuis (`classCard`). Le message
  « application pas à jour » ne reste que pour une carte que personne ne fournit.
- **Reconnexion.** Une page rechargée (iPhone verrouillé, onglet remis au premier plan, appli rouverte)
  ne sort plus personne de la séance. L'appareil garde une trace (`historiaxe.classSession`, effacée à
  la sortie voulue, à la fin ou à la disparition de la séance) et `classResumeSaved()` y retourne au
  lancement : l'élève redit `join` (idempotent) et le serveur lui rend son journal et les manches déjà
  notées (`resume`, colonne `class_players.logs`) — il reprend à la manche suivante de chaque mode ;
  l'enseignant retrouve son tableau. Rejoindre à la main avec le même code et le même appareil fait de
  même. La mise à jour automatique du service worker ne recharge plus la page pendant une séance
  (`window.__reloadAfterClass`), et un envoi du journal perdu est repris.
- **Pas de compte, pas de donnée durable.** L'enseignant est reconnu à l'identifiant de son
  appareil ; les élèves ne sont que des prénoms libres (nettoyés, 20 caractères, affichés comme du
  texte et jamais comme du HTML), jamais renvoyés avec un identifiant ; une séance ne vit que
  **deux jours** (purge à la création suivante) et compte au plus 60 élèves.
- Tables `class_sessions` et `class_players` (créées par `ensureSchema`, voir aussi
  `api/_lib/schema.sql`). Côté client : `js/classroom.js` (écran `#screen-class`, un seul écran,
  des panneaux qui se relaient) et le mode `'class'` de la frise (`startActualGame`).
- **Tests.** `tests/classroom.test.js` fait tourner les vrais endpoints sur **Postgres en
  mémoire** (`pg-mem`, dépendance de développement) : création, salon, départ, rejeu, classement,
  bilan, droits de l'enseignant, purge, plafond ; `e2e/classe.spec.js` vérifie l'interface contre un
  faux serveur de séance.
- **Pas fait** : pas d'export du bilan, pas de reprise d'une séance par un autre appareil de
  l'enseignant, pas de mode « cours » avec correction projetée carte par carte.

### Plusieurs modes dans une séance

L'enseignant coche, un par ligne, les modes que les élèves enchaîneront (la frise d'abord, puis le fil du temps, « Trouve l'écart », « Avant / Après », le quiz, la remise en ordre, le curseur, le blitz vrai / faux et l'intrus), et peut mélanger leur ordre. Tous jouent sur le même paquet de cartes ; les points s'additionnent au tableau, en direct.

- `js/classModes.js` (client + serveur) construit les manches de chaque mode à partir du paquet (un générateur pseudo-aléatoire initialisé par le paquet : mêmes questions pour tous, et pour le serveur) et rejoue les journaux : l'élève n'envoie jamais de score, seulement ses réponses (`logs: { frise: [...], quiz: [...], ordre: [...], ... }`). Les générateurs de `js/gameModes.js` (remise en ordre, curseur, blitz, intrus) sont réutilisés tels quels. Le blitz se joue sans chronomètre en classe, le fil du temps sans indice, le quiz sans 50/50. Un mode qui ne peut bâtir aucune manche sur un petit paquet (l'intrus) est passé. Ne sont pas proposés : Périodes & Ères, Carte, Qui est-ce ?, Pendant ce temps, ailleurs… et les jeux d'arcade (libellés propres à la langue, gestes ou jeu libre, rejeu serveur sans objet).
- Chaque mode vaut au plus 100 points par manche, pour que les scores se comparent : la frise garde son barème (combo, vitesse) ramené à cette échelle, le fil du temps retire des points selon l'écart, « Trouve l'écart » vaut 100, 80, 60… selon l'essai, « Avant / Après » 100 ou 0.
- Le bilan devient « manches les plus ratées », avec le mode ; la barre de toute la classe et le podium additionnent tous les modes.
- Colonne `class_sessions.modes` (jsonb), ajoutée par `ensureSchema`.

## L'équipe de classe : un coffre commun

L'enseignant crée une équipe (écran **Équipe**, bouton 👥 de la barre de récompenses du Chemin) : un nom, un
**code de 6 caractères** comme le Mode Classe. Les élèves la rejoignent avec ce code et leur prénom. Tout ce qu'ils
gagnent remplit un **coffre commun** :

- chaque **étoile gagnée de plus** sur un niveau du Chemin = 1 point (rejouer un niveau sans progresser ne verse rien) ;
- chaque **bonne réponse** d'une séance de Mode Classe que l'enseignant a **liée à l'équipe** (case « Compter pour
  l'équipe », cochée par défaut) = 1 point, versé une seule fois par carte (le serveur rejoue le journal des
  placements, comme pour le classement).

La cible du coffre grandit avec la classe : 12 points par élève, au moins 60. Coffre plein, **chaque membre touche
des pièces** (40, 50… 80 au plus) et **un coffre sur trois contient une carte rare pour chacun** (tirée dans l'album
du monde le plus avancé du joueur ; pièces à la place tant qu'il n'a aucun album ouvert) — le compteur de cartes
rares offertes est le trophée de la classe. Un élève qui arrive après l'ouverture d'un coffre ne le touche pas.
Les coffres se réclament automatiquement et ne paient qu'une fois, même depuis deux appareils.

**Compte personnel.** Un élève connecté (e-mail ou Google, voir `api/account.js`) garde ses points d'équipe : le
serveur les cumule sur son joueur (`players.team_points`, qui suit le compte d'un appareil à l'autre) et il touche
**une pièce de plus par point apporté**. Sans compte, les points servent le coffre mais ne restent à personne ; l'écran
l'écrit en clair pour inciter à se connecter, sans rien promettre de plus.

**Garde-fous.** Aucun texte libre entre élèves, aucun classement public : l'équipe n'est visible que de ses membres.
Les prénoms ne sont affichés qu'à l'intérieur de l'équipe. L'enseignant voit un bouton pour retirer un membre, peut
supprimer l'équipe ; un élève peut la quitter. Les étoiles du Chemin sont déclarées par l'appareil (les niveaux se
jouent hors ligne), donc **plafonnées** : 6 points par envoi et 30 par jour et par élève ; hors ligne, elles sont
gardées (60 au plus) et versées au prochain envoi réussi. Le coffre ne donne que du plaisir de jeu — jamais d'avantage
payant ni durable. Les équipes inactives depuis un an sont supprimées.

**Écusson.** L'enseignant dessine celui de son équipe, à la création puis quand il veut : un **fond**, un **motif** (douze) avec
sa couleur, une **bordure**. Les bordures se gagnent avec la classe : de la bronze (d'emblée) à la royale (18 coffres), selon
le nombre de coffres ouverts, et un médaillon donne le niveau de l'équipe (1 + coffres ouverts). Un écusson tient en quatre
petits entiers (`fond.motif.couleur.bordure`, ex. `0.2.1.0`) : le serveur ne stocke et ne valide que cela (colonne
`class_teams.badge`, action `badge` réservée à l'enseignant, bordure vérifiée contre `chest_index`) — jamais de texte libre.
Les dessins sont originaux, en SVG, dans `js/teamBadge.js` (pur, testé : `tests/teamBadge.test.js`) ; l'éditeur est dans
`js/app/team.js`.

**Qui crée une équipe.** N'importe quel joueur — enseignant, club, groupe d'amis, adulte indépendant : le créateur en est le
chef (rôle `teacher` dans le code), il modifie le profil et l'écusson et lance les défis. Une équipe est **privée par défaut** :
elle ne se rejoint qu'avec son identifiant ; la case « Visible dans la recherche » (colonne `class_teams.listed`) la rend
trouvable par son nom. Les équipes d'avant cette option sont restées listées.

**Fiche d'équipe (style « clan »).** L'écran de l'équipe montre l'écusson, l'**identifiant** unique `#ABC234` (le code de
6 caractères : c'est lui qui fait retrouver et rejoindre l'équipe), une **description** (200 caractères, texte seulement),
le **pays** et la **langue parlée** (listes fermées de codes ISO ; les noms viennent d'`Intl.DisplayNames`, rien à
traduire), les points cumulés et la liste des **membres, 50 au plus**, classés par **niveau de joueur** (celui du grade,
envoyé par chaque appareil à la jointure, à chaque versement et dès qu'il change : action `level`) puis par points, le chef
d'équipe en tête. L'enseignant modifie profil et écusson (action `profile`). Une **recherche** par nom ou identifiant
(action `search`, huit résultats au plus, jokers SQL neutralisés) sert à rejoindre une équipe comme à en défier une.
**Défi entre équipes** : l'enseignant défie une autre équipe (`challenge`), l'enseignant de celle-ci accepte ou refuse
(`challenge_reply`) ; accepté, le défi dure **sept jours** et compare les points que chaque équipe a gagnés depuis le départ
(`class_teams.points_total`, relevé à l'acceptation) ; une invitation sans réponse expire au bout de trois jours ; une équipe
n'a qu'un défi ouvert à la fois ; le score est figé à la fin. Fichiers : `js/teamProfile.js` (listes et validation, partagés
avec le serveur, testés dans `tests/teamProfile.test.js`) et `js/app/team-social.js` (fiche, membres, recherche, défis).

Fichiers : `api/team.js` (endpoint), `api/_lib/team.js` (règles pures), `api/_lib/teamStore.js` (versement,
transactionnel), `js/app/team.js` (écran), tables `class_teams` / `team_members` (+ `players.team_points`,
`class_sessions.team_code`, `class_players.credited`). Tests : `tests/team.test.js`, `e2e/equipe.spec.js`.

## La colonne des grades

Depuis la fenêtre du profil, « Voir tous les grades » ouvre une grande colonne romaine (`js/app/ranks.js`) : le premier grade à son pied, le dernier sous le chapiteau. Le fût se remplit comme un thermomètre, avec une ligne qui monte avec l'XP. Les grades ne sont pas espacés selon l'XP (le dernier en demande 42 000) : chacun a la même hauteur et la ligne monte de façon continue à l'intérieur du grade courant, signalé « Vous êtes ici ». Seuils et titres viennent de `RANKS` (`js/gamification.js`). Au-delà du grade 10 (« Maître du Temps », 42 000 XP), il n'y a plus de nouveau titre mais les niveaux continuent jusqu'au niveau 300 (`MAX_LEVEL`, `levelMinXP()`) : l'écart d'XP entre deux niveaux, 12 000 entre le 9 et le 10, grandit de 400 XP à chaque niveau (niveau 11 à 54 400 XP, niveau 300 à environ 20 millions). Une hausse de ×1,2 par niveau donnerait ~10²³ XP au niveau 300, d'où la progression linéaire. La colonne reste pleine et le dernier grade affiche le niveau réel. Test : `e2e/grades.spec.js`, `tests/gamification.test.js`.

## Amis

Un joueur **avec un compte** (e-mail, Google ou Apple) a un **identifiant d'ami** : huit caractères tirés au hasard,
présentés `K7QX-92HM` (alphabet sans I, O, 0, 1). Il est **généré**, sans aucun lien avec l'adresse e-mail ni avec
l'identifiant du compte (le module `api/_lib/friends.js` ne reçoit ni l'un ni l'autre) : le donner à quelqu'un ne
révèle rien d'autre. C'est la **seule** façon de retrouver un joueur — pas d'annuaire, pas de recherche par pseudo
ni par e-mail. Un joueur sans compte n'a pas d'identité durable (il est lié à un appareil) : les amis lui sont fermés
(réponse 403, l'écran renvoie vers la connexion des Réglages).

On envoie une **demande**, l'autre l'**accepte**, la **refuse** ou la **bloque** ; deux demandes croisées valent
acceptation. Un ami voit le **pseudo et le niveau** de l'autre (le niveau est envoyé par chaque appareil à chaque
relevé) — rien d'autre. Un joueur peut **refuser toutes les demandes** (réglage `friend_requests`) : son identifiant ne
trouve alors personne. Un identifiant inconnu, un joueur qui n'accepte pas de demandes et un joueur qui nous a bloqué
donnent **la même réponse** (404) : on ne devine ni qui existe ni qui nous a bloqué ; un blocage n'est visible que de
celui qui bloque. Limites : 200 amis, 50 demandes envoyées en attente. L'écran « Amis » est ouvert par la pastille de
l'accueil, qui annonce les demandes reçues.

Fichiers : `api/friends.js` (endpoint `POST /api/friends`, actions `list`, `request`, `respond`, `cancel`, `remove`,
`block`, `unblock`, `settings`), `api/_lib/friends.js` (identifiant, limites), `js/app/friends.js` (écran), tables
`friendships` et colonnes `players.friend_code` / `friend_requests` / `level`. Tests : `tests/friends.test.js`,
`e2e/amis.spec.js`. Ce qui n'existe pas encore (à construire sur ces liens) : inviter un ami dans son équipe, le
défier directement, comparer les progressions.

**Limite des fonctions serverless.** Avec `api/friends.js`, le dossier `api/` compte **12 fonctions** — le maximum de
l'offre gratuite de Vercel : un nouvel endpoint demande de regrouper des routes existantes (ou de changer d'offre). Les
propositions de la communauté en sont l'exemple : leur code est dans `api/_lib/suggestions.js` (un sous-dossier `_lib/` ne compte
pas) et `api/friends.js` les sert sur `POST /api/friends?r=suggestions`. Un 13e fichier dans `api/` fait échouer le déploiement
du backend (l'app affiche alors « sans connexion ») : `tests/api-functions.test.js` y veille.

**Regroupement des scores et des classements.** `api/scores.js` et `api/leaderboard.js` sont de minces aiguillages (voir
`api/_lib/period.js`) : sans paramètre, la période du jour (`api/_lib/scoresDaily.js`, `api/_lib/leaderboardDaily.js`) ; avec
`?period=weekly`, le Défi hebdomadaire (`api/_lib/scoresWeekly.js`, `api/_lib/leaderboardWeekly.js`). Les anciennes adresses
`/api/weeklyScores` et `/api/weeklyLeaderboard` sont **gardées** par des redirections dans `vercel.json` : les apps déjà installées
sur les téléphones les appellent encore. Ne pas les retirer tant que d'anciennes versions de l'app circulent. Le dossier `api/` est
ainsi passé de 12 à 10 fonctions.

**Regroupement du joueur.** `api/account.js` est aussi un aiguillage (voir `api/_lib/route.js`) : `/api/account` (le compte,
`api/_lib/account.js`), `/api/account?r=register` (`api/_lib/register.js`) et `/api/account?r=sync` (`api/_lib/sync.js`). Le compte
garde son adresse, car il reçoit des `DELETE` et des `PUT` avec jeton, qu'on ne redirige pas ; `/api/register` et `/api/sync`, encore
appelées par les apps déjà installées, sont redirigées par `vercel.json` (à ne pas retirer tant que d'anciennes versions circulent).
Le dossier `api/` compte désormais **8 fonctions** : `account`, `classroom`, `duels`, `friends`, `leaderboard`, `league`, `scores`, `team`.

## Historique des parties (comptes)

Pour un joueur connecté (e-mail, Google), chaque partie terminée est enregistrée
dans `game_history` : mode, thème, langue, score, victoire, manches, erreurs,
durée, date. Les parties jouées hors ligne attendent dans une file locale
(`historiaxe_history_outbox_v1`) et partent à la prochaine connexion ; un
identifiant par partie (`client_id`) rend l'envoi idempotent. Sans compte, rien
n'est gardé. La Découverte n'entre pas dans l'historique, et les épreuves de
l'Expédition et les manches du Mode Classe ne sont pas encore historisées.

Endpoints : `PUT /api/account` (lot de 50 parties au plus) et `GET
/api/account?limit=&offset=` (la plus récente d'abord), sur le même endpoint que
le compte : l'offre gratuite de Vercel plafonne `api/` à 12 fonctions. La
suppression du compte emporte l'historique. Ces valeurs viennent de l'appareil
et ne sont pas rejouées par le serveur : c'est un journal personnel, pas un
classement. Fichiers : `api/_lib/history.js` (validation des bornes),
`js/app/session-end.js` (enregistrement et envoi). Tests :
`tests/gameHistory.test.js`.

## Longueur de la manche

Jusqu'ici, **une partie valait le thème entier**. Médiane de 18 événements,
donc sans conséquence la plupart du temps — mais 119 thèmes (14 %) en
comptent plus de 40, « Histoire de France » 217 et « Inventions et
découvertes » 400. Avec 3 vies, les terminer est hors d'atteinte : les
thèmes les plus riches de la base étaient précisément les moins jouables, et
rien dans l'interface ne le laissait deviner avant de lancer la partie.

Un sélecteur **10 / 20 / 50 / Tout (N)** s'affiche donc sous l'en-tête de
l'écran des modes (`js/app.js: renderRoundLengthPicker`). Il est placé là,
au-dessus des modes, parce qu'il les concerne tous : c'est un cadrage de la
partie à venir, pas un mode de plus.

**La valeur par défaut est 20, et ce n'est pas neutre.** Laisser « Tout »
par défaut n'aurait rien réglé pour qui ne trouve pas le réglage — or c'est
exactement le joueur que le problème atteint. 20 passe au-dessus de la
médiane, si bien que la majorité des thèmes ne bouge pas, tout en bornant
les gros. « Tout » reste à un tap, et le choix est retenu (il appartient au
joueur, pas au thème).

Trois précisions qui expliquent le code :

- Les événements d'une manche sont **tirés au sort dans tout le thème**,
  jamais pris en tranche chronologique : sinon la fin d'un gros thème ne
  serait jamais jouée.
- Le sélecteur **suit le vivier réellement disponible**, filtre d'axes et
  ⭐ Incontournables compris — « 20 » disparaît dès que l'axe choisi n'a que
  14 événements — et **s'efface entièrement** sous 11, où les quatre choix
  joueraient la même partie.
- « 10 » et « 20 » n'apparaissent que sur un thème **strictement plus grand**
  qu'elles : à 20 pile, « 20 » et « Tout (20) » joueraient la même partie, et
  121 thèmes du pack français ont exactement 20 événements — deux boutons
  identiques partout. **« 50 » fait exception** : son seuil se lit « au
  moins 50 événements », il est donc proposé dès 50, y compris à 50 pile (29
  thèmes), où il joue la même partie que « Tout (50) ». La redondance y est
  voulue ; un seul des deux boutons est alors actif, celui que le joueur a
  choisi (`activeRoundLengthChoice`). La règle vit dans
  `roundLengthChoicesFor` : toute longueur ajoutée plus tard suit la règle
  stricte, sauf à figurer dans `ROUND_LENGTH_INCLUSIVE`.
- **La Découverte garde le thème entier** : c'est une consultation, et une
  frise amputée n'a pas de sens. Les Défis (jour, hebdomadaire,
  simultanéité) et la Révision ont chacun leur propre longueur et ne sont
  pas concernés non plus.

L'historique des scores enregistre désormais la longueur jouée (`rounds`) et
l'affiche sous le nom du mode : un score sur 10 et un score sur 217 ne se
comparent pas, et les présenter dans la même colonne sans le dire serait
trompeur. Les scores enregistrés avant cette version n'ont pas ce champ et
n'affichent donc rien plutôt qu'une longueur inventée.

Au passage, les sept modes qui piochent dans un thème partageaient le même
bloc recopié à l'identique (« les événements du thème, ou de la révision,
moins ceux qu'une Sélection a écartés »). Il vit maintenant dans
`getModePoolRaw` / `getSessionPool`, ce qui donne un seul endroit où la
longueur de manche s'applique.

## Quatre modes fabriqués depuis les seules dates

`js/gameModes.js` réunit les générateurs de **Remise en ordre**, **Blitz**,
**Le curseur** et **L'intrus**. Un seul module parce qu'ils partagent leur
nature : aucun ne demande une ligne de contenu nouvelle, tous fabriquent
leurs questions à partir des dates déjà présentes. Comme
`js/simultaneity.js`, il ne touche ni au DOM ni à `window` et tourne donc
sous `npm test` — l'écran et le score de chacun vivent, eux, dans
`js/app.js`.

Ce que chacun entraîne diffère, et c'est tout l'intérêt de les avoir côte à
côte :

| Mode | Ce qu'il demande | Ce qui le distingue |
|---|---|---|
| **Remise en ordre** | L'ordre relatif de 5 événements d'un coup | La frise n'en fait insérer qu'un dans une suite déjà triée |
| **Blitz 60 s** | « X avant Y ? », le plus vite possible | Pas de vies : le chronomètre est la contrainte |
| **Le curseur** | La date, estimée plutôt que sue | « Le fil du temps » exige l'année exacte, « Périodes » un siècle parmi quatre |
| **L'intrus** | Reconnaître ce qui ne cadre pas | Aucune date affichée : c'est le sens de l'époque |

### Remise en ordre

Cinq cartes mélangées, **sans leurs dates**. L'interaction est le toucher
seul, jamais le glisser-déposer : on touche les cartes du plus ancien au
plus récent et un rang s'inscrit sur chacune ; retoucher une carte rangée la
retire et décale les suivantes. Le glisser-déposer aurait été plus joli et
inutilisable au clavier, pénible au doigt sur une liste qui défile, et cassé
par les lecteurs d'écran — pour un gain nul, puisque l'ordre se dit aussi
bien en touchant.

La vie se perd au tout ou rien (comme Avant/Après et Périodes & Ères), mais
le score suit le nombre de rangs justes : une manche ratée de peu ne vaut
pas une manche ratée de tout. Le nombre de manches dépend des **dates
distinctes** du vivier, pas de sa taille : un thème resserré comme
« Régimes autoritaires » (72 événements sur 21 ans) n'en produit que deux ou
trois, et c'est la réponse honnête.

### Blitz 60 secondes

Le format court qui manquait : le plus rapide jusqu'ici était le Défi du
jour, dix cartes, et une partie de thème peut en faire soixante-douze.

Pas de vies — une erreur coûte **trois secondes**, ce qui punit la réponse
au hasard sans jamais interrompre la partie. La série de questions est
**exactement moitié vraie, moitié fausse** : tirée à pile ou face, elle
pencherait assez souvent pour qu'un joueur pressé gagne à répondre toujours
la même chose. Et une partie de blitz ne se perd pas : elle se termine, le
score dit ce qu'elle valait.

C'est le seul des quatre à prendre le **vivier entier** plutôt qu'une manche
(voir « Longueur de la manche ») : sa longueur est donnée par l'horloge, pas
par un nombre de cartes, et le borner à dix ferait tourner les mêmes paires
pendant une minute.

### Le curseur

L'échelle et la tolérance sont calculées sur le thème
(`GameModes.sliderScaleFor`) : **±2 ans** sur un thème de vingt ans, **±60**
sur un thème qui traverse l'Antiquité. La tolérance doit suivre ce que le
thème demande de savoir. L'échelle déborde le vivier des deux côtés, sans
quoi les événements extrêmes se devineraient en poussant le curseur à fond,
et le curseur repart du milieu à chaque manche pour ne pas laisser d'indice.

Le barème se mesure à la **tolérance**, jamais à la longueur de l'échelle :
pile = 1, à la tolérance = 2/3, au-delà de trois fois = 0. Rapportée à
l'échelle, une réponse fausse de trois siècles sur « Histoire de France »
(6 600 ans couverts) gardait encore 96 % des points.

### L'intrus

Deux familles de questions, parce qu'un thème réunit ses événements de deux
façons et qu'un mode qui n'en connaîtrait qu'une passerait à côté de la
moitié de la base :

- **période** — trois événements voisins dans le temps, un quatrième à
  l'écart. L'écart exigé est un **multiple de l'étalement du trio**, jamais
  une valeur absolue : un thème de vingt ans et un de trois millénaires
  n'ont pas la même idée de « loin » ;
- **axe** — trois événements du même fil thématique, un quatrième d'un
  autre. Ne s'applique qu'aux thèmes dont les événements portent un axe
  (85 % de la base).

L'énoncé dit toujours de quelle famille il s'agit, sans quoi la question
serait indécidable. Le révélé montre les dates que la question cachait et
rappelle ce qui liait les trois autres — sans lui, le joueur qui se trompe
n'apprendrait rien.

### Une contrainte commune : l'échelle historique

Les quatre modes **comparent** des dates, et une seule valeur hors échelle
fausse tout ce qu'ils construisent. Sur « Histoire de France », trois
événements préhistoriques étiraient l'échelle du Curseur de −486162 à
38186, avec une tolérance de ±22601 ans — un curseur sur lequel tout le
XXᵉ siècle tenait dans un pixel.

Ces modes écartent donc les dates au-delà de ±10000 (même seuil que
`js/app.js: LONG_YEAR_THRESHOLD` et que `js/simultaneity.js`). Mesuré :
**50 événements sur 19 781** (0,25 %), répartis sur 13 thèmes, et **aucun
thème ne descend sous son minimum jouable** en les retirant. Ils restent
parfaitement jouables sur la frise et dans tous les autres modes.

## L'Atlas : tous les événements sur une carte

Une carte du monde qu'on zoome au doigt, avec tous les événements qui ont un lieu (un peu
plus de la moitié de la base) : `js/atlas.js` (l'écran et la carte) et `js/atlasCore.js`
(la logique, testable sans navigateur). On y entre par la cinquième action rapide de l'écran
des catégories, ou par « 📍 Voir sur la carte » dans une fiche. Ce n'est pas un mode de jeu,
c'est une vitrine, comme la galerie des portraits.

**Les points** viennent de `assets/geo/events-geo.json` : `{ "thème:id": [lat, lon, "s|v|z",
libellé, drapeau] }`. La précision dit ce qu'est le point : `s` un site (monument, champ de
bataille), `v` une ville, `z` une zone (une région, pour la seule carte de découverte). Le drapeau
vaut 1 quand le lieu est discutable (création ≠ lieu évoqué par le titre, emplacement
disputé, déduit de mémoire) : l'Atlas le signale (« lieu approximatif »), et le futur mode de
jeu les écartera. Le fichier est produit par `scripts/geo/` (voir son README) ; l'Atlas n'écrit rien
dedans.

**Un point par fait.** Un même fait figure souvent dans plusieurs thèmes (voir « Vu aussi dans… »,
`js/linkedEvents.js`) : sur la carte il n'a qu'un point, et le toucher ouvre la fiche la plus
pertinente du groupe (`AtlasCore.scoreEntry` : une description développée sans excès, un titre
qui porte un seul fait, un thème généraliste — le même critère que le pipeline), d'où les boutons
« Vu aussi dans… » mènent aux autres. **Une pile par lieu** : Paris porte plus de 300 événements
au même endroit ; ils forment une pile (un point, un compteur) dont le toucher ouvre la liste,
triée par date.

**Filtres.** Les catégories (puces), l'époque (deux curseurs et cinq préréglages). Le curseur est
gradué par tronçons égaux (−450 000, −10 000, −3 000, −500, 0, 500, 1000, 1500, 1800, 1900, 2030) :
sur une échelle linéaire, 99 % de la course serait la préhistoire.

**La carte.** MapLibre GL (`assets/vendor/maplibre-gl/`, BSD-3), chargé à l'ouverture de l'Atlas
seulement ; fond vectoriel OpenStreetMap servi par OpenFreeMap (gratuit, sans clé, noms de lieux en
français quand OSM les connaît). **Il faut du réseau pour le fond** ; hors-ligne, les points
s'affichent sur fond uni. « © contributeurs OpenStreetMap » est porté par le contrôle de la carte
et doit y rester : les points eux-mêmes sont dérivés d'OSM (Nominatim), donc soumis à l'ODbL.

**Tests.** `tests/atlasCore.test.js` (fiche choisie, piles, filtres, échelle du temps, et sur la vraie
base : un événement n'est que dans un fait, coordonnées valides) ; `tests/geo.test.js` (le fichier
de points) ; `e2e/atlas.spec.js` (commandes, feuille, fiche, « Voir sur la carte »). La carte
elle-même (WebGL, réseau) n'est pas exercée par les e2e.

**Recherche.** Un champ en haut de l'Atlas cherche dans les titres et les noms de lieux (sans accents
ni casse, mots dans n'importe quel ordre, dès 2 lettres), hors connexion puisque tout est dans le
modèle déjà chargé. Les lieux sont regroupés par nom, puis viennent les événements (titre commençant par
la requête d'abord). Choisir un résultat lève les filtres d'époque/catégorie qui le cacheraient, cadre la
carte et ouvre la feuille ; Entrée prend le premier résultat, Échap efface. Logique : `searchAtlas` dans
`js/atlasCore.js` (`tests/atlasCore.test.js`), écran dans `js/atlas.js` (`e2e/atlas.spec.js`).

**Disposition.** Sur écran large (≥ 900 px), la fiche et les filtres s'affichent dans une colonne à gauche
(comme Google Maps) au lieu de masquer le centre de la carte ; le bouton ▤ de la colonne les remet en bas, et
le choix est mémorisé (`historiaxe_atlas_layout`). Sur téléphone, toujours en bas.

**Grandes catastrophes de transport** (`thm_catastrophes_transport`, catégorie « Société et Géopolitique ») :
54 événements en quatre axes — maritimes et fluviales, aériennes et spatiales, ferroviaires, routières et
terrestres. Les données et leurs points sont dans `scripts/transport/events.py` ; `python3
scripts/transport/build_theme.py` les écrit dans `data/fr.json` et `assets/geo/events-geo.json` (relançable). Treize
événements existaient déjà dans d'autres thèmes (aviation, espace, littoraux…) : ils reprennent leur lien Wikipédia,
donc leur point et leur « Vu aussi dans… ». Les autres liens sont des recherches Wikipédia sur le titre de l'article.

## La Grande Frise : le monde en périodes, aire par aire

Une frise qui défile de gauche à droite, où l'on voit ce qui se passe **en même temps** dans chaque aire du monde. Elle reprend le principe de la Chronologie de TorahAxe (une voie par sujet, des barres pour les durées, une fiche au toucher) et l'adapte à un jeu de 26 000 événements. Ouverte depuis le raccourci **Grande Frise** de l'onglet Explorer (`#btn-frise`), depuis la carte du groupe « Repères » de l'Atelier, et depuis une fiche d'événement (**🌐 Situer sur la Grande Frise** : la frise s'ouvre centrée sur sa date, coupe tracée ; le bouton manque quand la fiche s'ouvre depuis la frise).

- **Voies** : le **ruban du Chemin du Temps** (un monde par barre, les îles en pointillés, le bas de la barre se remplit avec les étoiles gagnées ; sa fiche donne les étoiles, ce qui se passe ailleurs et « Ouvrir sur le Chemin » ; `FriseMonde.worldPeriods`, `js/app/frise-monde.js: gfEnsureChemin`), puis une par aire (Europe et Méditerranée, Proche-Orient et monde musulman, Afrique, Inde et Asie du Sud, Asie orientale, Amériques, Océanie), plus une voie d'**empires** qui enjambent plusieurs aires (Rome, Byzance, Mongols, Ottomans, empires coloniaux…) : toucher un empire surligne les aires qu'il traverse. Une **rangée est un découpage du temps sans trou ni recouvrement** (Chine, Japon, Italie, Égypte, Andes…). Les 99 périodes de neuf découpages de `js/periodSystems.js` (Italie, Espagne, Allemagne, Russie, monde arabo-musulman, Inde, Chine, Corée, Japon) sont reprises telles quelles ; les 169 autres (dont 12 empires) sont écrites dans `js/friseMondeData.js` (`[nom, début, fin, « a » si approximatif, note]`). Ce sont des propositions **à relire** : les dates anciennes sont approximatives (≈) et les notes tiennent en une phrase.
- **Règle à paliers** (`FriseMonde.SEGS`) : le jeu a environ 650 fois plus d'événements par siècle vers 1900 que vers −2000, une échelle fixe est impossible. Chaque palier a sa vitesse, la règle écrit « 1 graduation = N ans » à chaque changement, et tout ce qui précède 3300 av. J.-C. tient dans un bloc « Avant l'écriture ». Toucher la règle trace une **coupe** : une ligne à travers toutes les voies et, dans la fiche, la période en cours dans chaque aire.
- **Trois niveaux de détail** : « Ensemble » (périodes seules, avec la bande fine de densité d'événements sous le titre de chaque aire), « Siècles » (+ les repères, `FriseMondeData.REPERES`, choisis pour leur notoriété) et « Détail » (+ les événements incontournables des thèmes, tant qu'il y a la place de les étiqueter).
- **L'aire d'un événement se calcule**, elle n'est jamais saisie : thème national (`THEME_AIRE`, un test impose qu'aucun thème des « Histoires nationales » manque), sinon code `pays` de l'événement (`COUNTRY_AIRE`). Les biographies, religions, arts et sciences, sans lieu, ne sont pas posés sur la frise (environ le tiers des événements y figurent). Un fait raconté par plusieurs thèmes n'est gardé qu'une fois (même lien Wikipédia et même année, comme `js/linkedEvents.js`).
- **Jouer une période** : la fiche d'une période propose « ▶ Jouer cette période », une session de révision (`revisionKind = 'periode'`, titre, rejouer et retour à la frise gérés dans `js/app/navigation.js`) sur ses événements : ceux du thème pour un empire, ceux des pays de la rangée pour un découpage national (le Japon ne mélange pas la Chine), sinon toute l'aire ; au moins 6, au plus 30, les incontournables d'abord.
- **Ma progression** : colore les points (vert à partir de la boîte 4 de la révision espacée, orange rencontré, vide jamais vu) et remplit le bas des barres, avec la règle de la page Progression (boîte / 5, rapportée à tous les événements). L'interrupteur est dans la barre ou, sur téléphone, dans le menu « Aires ». Les aires affichées ou repliées, le niveau de détail et cet interrupteur sont gardés sur l'appareil (`historiaxe_grandefrise_v1`).
- **Fichiers** : `js/friseMondeData.js` (données), `js/friseMondeCore.js` (moteur pur : règle, modèle, aires, coupe, mise en rangées, progression, recherche), `js/app/frise-monde.js` (écran), styles `.gf-*` de `css/style.css`, textes `grandefrise.*` de `ui/*.json`. Tests : `tests/friseMondeData.test.js`, `tests/friseMondeCore.test.js`, `e2e/grande-frise.spec.js`.
- **Disposition** : **horizontale par défaut**, sur tous les écrans téléphone compris (le temps vers la droite, une voie par aire) ; **verticale** au choix dans le menu, ou avec « automatique » sur téléphone (largeur d'écran de 600 px ou moins) : le temps descend, trois colonnes côte à côte, chacune une aire **et une de ses rangées** au choix (deux listes dans l'en-tête ; départ : Occident, monde arabo-musulman, Chine), la règle à gauche (la toucher trace une coupe horizontale), les périodes en barres au texte vertical et les événements à côté. Le menu « Aires » propose **Disposition : horizontale / verticale / automatique** (horizontale par défaut ; une préférence « automatique » enregistrée avant ce défaut repasse en horizontale, les choix « horizontale » et « verticale » sont gardés) ; en vertical les aires masquables sont remplacées par le choix des colonnes, et la voie des empires n'y figure pas (ses barres se recouvrent : elle se retrouve par la recherche et en horizontal). `FriseMonde.defaultColumns`, `columnRow`, `rowEvents`, `layoutStack`. Le choix et les colonnes sont gardés avec les autres préférences.
- **Depuis « Pendant ce temps, ailleurs… »** : le révélé de chaque question (et du Défi de simultanéité) propose **🌐 Voir sur la Grande Frise** : la frise s'ouvre sur l'année de l'ancre, coupe tracée ; « Retour » rouvre la partie telle qu'elle était (le révélé et son « Suivant »), comme depuis l'Atlas.
- **Limites** : les noms et notes des périodes sont en français seulement (comme `js/periodSystems.js`) ; les événements sans lieu ne figurent pas sur la frise ; en vertical, les mondes du Chemin du Temps ne sont pas affichés.

## Le Mode Carte : poser l'événement sur la carte

Deux temps par question, comme avant : « Où ? » puis « Quand ? » (quatre dates, inchangé).
Le « Où ? » se joue désormais sur une **carte sans aucun nom** (le fond OpenFreeMap de l'Atlas,
dont on retire toutes les couches de texte) : on pose un repère, on valide, la carte montre le
vrai lieu et la distance.

- **Points** : 80 de base × `exp(−d / D)` × combo. `D` s'adapte à la zone jouée (étendue 5ᵉ‥95ᵉ
  centile des lieux du thème ÷ 12, entre 25 et 2 500 km : environ 1 300 km pour le monde,
  120 km pour la France). Tolérance avant pénalité : 1,5 km pour un site, 10 km pour une ville.
  Aucun bonus de vitesse.
- **Verdict** : très bon ≥ 60 % des points (le combo monte), raté < 25 % (le combo retombe, une
  vie est perdue), entre les deux rien ne bouge.
- **Questions** : seulement les faits au lieu sûr (site ou ville, sans drapeau « discutable »),
  un par fait lié entre thèmes, deux au plus par lieu et par partie. Logique pure dans
  `js/geoPlace.js` (`tests/geoPlace.test.js`), écran dans `js/geoMap.js` (`e2e/carte.spec.js`).
- **Clavier** : la carte se pilote aux flèches ; Entrée pose le repère au centre.
- Le mode exige le réseau (tuiles de la carte).

### Chrono-Géo : la carte, puis l'année au curseur

Une variante du Mode Carte, proposée juste sous lui (`buildChronoGeoCard`) : même
vivier, même carte sans noms, même barème de distance, mais la question « quand ? » n'est
plus un choix parmi quatre années — le joueur **estime l'année au curseur**, avec le
barème et la tolérance du mode « Le curseur » (`GameModes.sliderScaleFor` /
`scoreSliderGuess`, échelle calculée sur toute la zone). Les points de l'espace
(80 × proximité) et du temps (100 × proximité) s'additionnent. Le partage tient en une
ligne comparable d'un joueur à l'autre : « 📍 312 km · ⏳ 14 ans en moyenne ». C'est le
même moteur (`js/geoMap.js`, `geoYearVariant = 'slider'`) : « Rejouer » garde la variante.
Pas de défi quotidien associé : un classement vérifié demanderait au serveur de rejouer
aussi la partie sur la carte.

## « Qui est-ce ? » et le portrait du jour

Les portraits des panthéons permettent un mode que rien d'autre dans la base n'autorise :
mettre un nom sur un visage. Un portrait, quatre noms, trois vies, dix portraits
(`js/gameModes.js: buildWhoQuestions`, comme les quatre modes ci-dessus : aucune donnée à
écrire). La carte n'apparaît que pour un thème dont au moins huit figures ont un portrait —
un mode sans rien à montrer ne se propose pas.

**Des mauvaises réponses qui ne se devinent pas.** Elles sont tirées du même thème que la
bonne (tout le thème, et non les seuls vingt événements de la manche), avec trois règles :
le même domaine d'abord (un chanteur parmi des chanteurs : on ne se trompe pas sur le
métier) ; parmi les figures les plus proches en date, pour qu'un portrait de la Renaissance
ne côtoie pas deux Romains dont le costume suffirait à le désigner ; et jamais deux noms de
famille identiques dans une question — Jacob et Wilhelm Grimm, ou Louis XIV et Louis XVI,
rendraient la réponse indécidable au visage.

**Une image qui donne la réponse.** Certains portraits portent le nom écrit dans l'image :
une inscription peinte (« IOAN PICVS e MIRANDVLA »), un badge de combinaison, une légende
gravée. `portrait.nomVisible` (dans `scripts/pantheon/*.json`, reporté sur `image.nomVisible`)
les écarte du mode et du portrait du jour ; la galerie les garde, puisqu'elle montre les
visages avec leurs noms. Il y en a **30** aujourd'hui : 19 repérés par reconnaissance de texte sur
les 838 premières images, 7 pour l'Espagne (Cortés, Las Casas, Vives, Cervantès, Quevedo, le Gran
Capitán et le socle de Rodrigo) et 4 pour la France (le sceau de Philippe Auguste, Du Guesclin, le
médaillon de Montesquieu, le portrait de Racine), repérés à l'œil faute d'outil de reconnaissance ; tous vérifiés à l'œil (le texte lu à 320 × 400 est celui que le joueur peut
lire aussi) : « Karolus magnus imperator » sur le Charlemagne de Dürer, « VERCINGETORIX » sur
la monnaie, « Doctor William Harvey », « LE SEIGNEUR DE MONTAIGNE »… Un nouveau portrait se
contrôle de la même façon, et la liste n'est pas une garantie : c'est un drapeau d'une ligne à poser
dès qu'on en voit un.

**Le révélé.** La légende de l'image, qui nomme la personne, n'apparaît qu'à la réponse ; le
crédit (auteur, licence, Commons) reste sous le portrait pendant la question, condition des
licences CC BY et CC BY-SA (`fillPortraitCredit`, partagé avec la fiche). Il porte la fiche de
la personne — verdict, nom, année, légende, description — et **ne se referme pas tout seul** :
on ne lit pas trois phrases en deux secondes. Un vrai bouton « Continuer » prend le focus,
Entrée suffit. Rencontrer une figure ici la débloque dans la collection, comme dans tout autre
mode.

### « Découvrir » : un événement ou un personnage

Le bouton 🎲 déplie deux choix sous la grille, comme « Défis » (un seul volet ouvert à la fois) :
**Événement**, le tirage d'avant, et **Personnage**, qui pioche une figure de la galerie des
portraits (`discoverRandomPortrait`) et ouvre sa fiche avec les mêmes accès au jeu — sa biographie
quand elle existe, son panthéon — et un bouton « Un autre personnage » qui repioche, jamais deux fois
la même de suite. La fiche n'est pas celle de la galerie : ni barre de passage entre portraits, ni
noir et blanc de la collection, puisqu'on découvre. Sans aucun portrait dans la base (pack sans
panthéons), le bouton garde son comportement d'origine et pioche un événement directement.

### Le portrait du jour

Un « Qui est-ce ? » d'**une seule question**, la même pour tous les joueurs d'un jour : un
quatrième bouton sous « Défis », à côté du Quiz historique du jour. Il est **non classé** — ni points,
ni vies, ni série, ni écran de fin — et c'est structurel : le Quiz historique du jour est classé, son
tirage et son score sont recalculés par le serveur avec le même moteur
(`js/dailyEngine.js`), et y mêler une question de portrait en fausserait l'équité. Le
portrait du jour a donc **sa propre graine** (`historiaxe_portrait_` + la date du Défi, là où le
Défi classé utilise `historiaxe_daily_`) ; un test vérifie que `generateDailyEvents()` ne
bouge pas. Les candidats sont triés par identifiant avant le tirage : le résultat ne dépend
ni de l'ordre des événements ni de l'appareil.

Une seule réponse par jour : répondu, il se rouvre tel qu'on l'a laissé (options colorées,
fiche affichée), et le bouton dit où l'on en est (« ✔ Trouvé aujourd'hui », « Revoir la fiche
du jour »). La réponse est retenue sous `historiaxe_portrait_day_v1`, avec sa date, hors de
`SYNC_KEYS` : une habitude du jour, pas une progression. Quitter sans répondre ne coûte rien
et n'enregistre rien. La fiche complète, avec ses accès au jeu, est à un bouton.

## « Pendant ce temps, ailleurs… » (simultanéité)

Tous les autres modes piochent dans **un seul thème**. On peut donc
maîtriser « Révolution française » et « Histoire de la Chine » chacun de son
côté sans jamais savoir que Qianlong régnait en 1789. Ce mode-ci
(`js/simultaneity.js` pour le moteur, `js/app.js: startSimultaneityGame`
pour l'écran `#screen-simultaneity`) est le seul qui fasse travailler les
795 thèmes ensemble.

Toute sa conception tient dans une asymétrie :

> **L'ancre vient du thème. Les réponses viennent d'ailleurs.**

Ce n'est pas qu'un cadrage. La question « lequel de ces 4 événements est
contemporain de X ? » n'est répondable que si le joueur connaît X — sans
quoi il compare quatre inconnues à une cinquième. Le thème qu'il vient
d'ouvrir est justement ce qu'il connaît. C'est aussi pourquoi le mode se
prend par thème et non depuis l'accueil : un tirage global n'offrirait pas
cette garantie.

La récompense n'est pas la question mais le **révélé** qui la suit : deux ou
trois contemporains réels, venus d'endroits différents, affichés que la
réponse soit bonne ou mauvaise. La question n'est que le prétexte.

Le SRS enregistre l'événement-**réponse**, jamais l'ancre : une session sème
donc la liste des points faibles avec des repères venus de thèmes que le
joueur n'a peut-être jamais ouverts, et « Réviser » devient une porte
d'entrée vers le reste du catalogue.

### Ce que « ailleurs » veut dire

Les cinq catégories ne sont **pas** un signal de lieu : « Histoires
nationales > Europe > Histoire de France » et « Programmes scolaires >
France » parlent du même endroit. L'étiquette est donc dérivée de
l'identifiant du thème, jamais du nom de sa catégorie — qui change d'une
langue à l'autre (même précaution que `js/geoMap.js: isGeoEligible`). Voir
`Simultaneity.themeTag` : pays connu (`assets/geo/theme-country-map.json`,
déjà là pour le Mode Carte), sinon convention `psn_<iso2>_` des programmes
scolaires nationaux ou `pan_<iso2>` du panthéon d'un pays (voir
« Personnages illustres » ; l'événement d'un panthéon de bloc porte son propre
`pays`), sinon position dans l'arbre (indices, pas noms).

### Quatre contraintes, toutes mesurées sur les données

Elles sont détaillées en tête de `js/simultaneity.js` et tenues par
`tests/simultaneity.test.js` :

1. **Dédoublonner.** 540 événements figurent dans plusieurs thèmes (6 % de
   la base) ; 0,30 % des paires candidates ont des titres seulement
   *proches* (« Lancement de Spoutnik 1 » / « Lancement de Spoutnik »).
   Sans garde, le mode proposerait l'ancre elle-même comme « ailleurs ».
2. **Exclure le calendrier non grégorien**, via
   `DailyEngine.EXCLUDED_THEME_IDS` — la même liste que les Défis, pour la
   même raison.
3. **Limiter les réponses aux ⭐ Incontournables.** C'est la contrainte de
   qualité. Sans elle la génération produit des paires exactes mais vides
   (« Invention du moteur à quatre temps (1876) » → « Part étudier le droit
   en Angleterre (1878) »), à cause des milliers de micro-événements
   biographiques. Le champ `essentiel` les écarte tous seul : vivier de
   ~2 700 réponses, dont aucune biographique. Les biographies restent
   d'excellentes **ancres**.
4. **Assumer un biais moderne.** 41 % du vivier tombe entre 1800 et 1999 ;
   avant 1500, chaque siècle n'en offre que 30 à 110. Un thème d'Antiquité
   se répétera davantage. C'est une limite du **contenu**, pas du code :
   elle se corrigera en étendant `essentiel` (absent de 0 % des Biographies
   et de 2 % des Programmes scolaires), pas en touchant le moteur.

Une catégorie **sans sous-catégories** est écartée du vivier des réponses :
tous ses thèmes partageraient la même étiquette, si bien qu'un thème
français y répondrait à une ancre française sous le titre « ailleurs ».
C'est le cas de « CAPES & Agrégation », dont les thèmes sont des
monographies — ils restent d'excellentes ancres. La règle est structurelle,
pas une liste en dur : toute future catégorie plate sera traitée pareil.

Sur le pack français, **aucun thème ne refuse le mode** : 76 % remplissent
une session complète de 12 questions, 23 % en obtiennent 8 à 11. Le
garde-fou en dessous de 4 questions (`simultaneity.not_enough`) ne sert donc
aujourd'hui qu'aux packs de démo non francophones, dont le vivier est vide.

### Le Quiz de simultanéité (version globale)

Une carte de la salle de jeux (section « Jeux de réflexion »), et non plus un
bouton du choix « Défis » (`js/modes/simultaneity.js: startSimultaneityChallenge`).
Même écran et mêmes règles que le mode par thème, mais tiré de tout l'historique
du joueur. Le choix « Défis » de l'accueil réunit désormais : Quiz historique du
jour, Quiz géographique du jour (le défi quotidien du Quiz des pays), Défi
hebdomadaire et Portrait du jour.

Il perd donc la garantie qui rend le mode par thème jouable — l'ancre n'est
plus le thème que le joueur vient d'ouvrir. **C'est la règle du tirage qui la
rétablit : les ancres sortent de ce que le joueur a déjà rencontré, jamais de
toute la base.** Le signal est le SRS (`js/storage.js: srsRecord`), alimenté
par tous les modes sans exception : y figurent exactement les événements sur
lesquels il a été interrogé au moins une fois. Le défi préfère ceux qu'il a
déjà réussis (boîte ≥ 2) et n'élargit aux simples rencontres que si le stock
est trop mince.

En dessous de **20 événements rencontrés**, le bouton reste visible mais
verrouillé, et le clic annonce ce qui l'ouvrira — un mode qu'on ne voit pas
ne donne envie de rien (même parti pris que les verrous Chrono/Expert). Le
seuil est atteint après deux ou trois parties.

**Ce défi n'est pas classé, et c'est structurel** : le tirage dépend de
l'historique de chaque joueur, donc deux joueurs ne répondent jamais aux
mêmes questions et aucun classement ne serait équitable. Aucun score n'est
envoyé au serveur, contrairement au Quiz historique du jour et au Défi hebdomadaire —
et aucun n'est rattaché à un thème non plus, faute de `theme.id` auquel
l'accrocher (même situation que le Mode Carte).

Il garde en revanche le rythme des deux autres : la graine mêle
l'identifiant d'appareil au jour courant (`DailyEngine.hashStringToSeed` +
`mulberry32`, les mêmes que le Quiz historique du jour), si bien que **les 10 questions
restent identiques jusqu'au lendemain**. Relancer le défi dans la journée
redonne exactement le même tirage — c'est ce que vérifie
`e2e/defi-simultaneite.spec.js`, avec son pendant sans DOM dans
`tests/simultaneity.test.js`.

## Personnages illustres : biographies, panthéons et portraits

**Personnages illustres** a deux sous-catégories : **Biographies** (360 thèmes, un par
vie, une date par étape) et **Panthéons** (un thème par pays ou par bloc de pays,
`pan_<iso2>`, une date par *naissance* de personnage, titrée « Naissance de X »). Les
identifiants de thème et d'événement ne bougent pas : favoris, révision et scores
n'en dépendent pas de la position dans l'arbre.

- **Sources.** Chaque panthéon vit dans `scripts/pantheon/<pays>.json` ;
  `scripts/build_pantheon.py` l'écrit dans `data/fr.json` (puis `npm run build:pack`).
  `tests/pantheon.test.js` échoue si `data/fr.json` n'est pas à jour avec les sources.
- **Portraits.** `assets/portraits/<id>.jpg` (320×400), collectés par
  `scripts/fetch_portraits.py` / `scripts/search_portraits.py`, avec auteur, licence et
  source dans le champ `image` de l'événement (règles vérifiées par
  `tests/data-schema.test.js`).
- **Galerie des portraits** (`js/gallery.js`) : trombinoscope de toutes les figures
  qui ont un portrait, trois ordres, recherche et filtres ; **Qui est-ce ?** et le
  **portrait du jour** s'appuient sur les mêmes portraits.
- **Un personnage ne figure que dans un seul panthéon** (règle pays/bloc), les
  écarts étant tranchés par les portraits disponibles.

Le détail — règles de contenu, journal de chaque pays et de chaque bloc, ce que les
images ont écarté, licences, « Ajouter un pays ou un bloc », ce qui reste à faire —
est dans **[docs/personnages-illustres.md](docs/personnages-illustres.md)**.


## Accessibilité : le clavier et le zoom

**Annonces aux lecteurs d'écran.** `A11y.announce(texte)` (`js/a11y.js`) pose un texte dans
une zone `role="status"` hors écran (`#a11y-live`, classe `.sr-only` — jamais
`display:none`, qui ne serait pas lu). La frise s'en sert : à chaque placement, le
résultat (« Correct. Brunelleschi couronne…, 1436. Placé entre 1419 et 1450. » ou
« Raté. … il se place plus haut dans la frise. Il vous reste 2 vies. ») puis la carte
suivante, **dans un seul message** — deux annonces rapprochées s'écrasent dans une
zone unique. Un raté est annoncé tout de suite, la carte suivante 2,2 s plus tard. Les
autres modes gardent leurs propres zones `aria-live` (réponses, révélations) ; ce
canal-ci n'est branché que sur la frise.

Jusqu'ici l'app ne se jouait qu'au doigt ou à la souris. Un inventaire des
écrans, fait en parcourant l'app dans un vrai navigateur (voir
`e2e/clavier.spec.js`), comptait **59 éléments cliquables sans accès
clavier** — à commencer par l'écran d'accueil tout entier, un
`<div onclick>` : au clavier, on ne pouvait littéralement pas démarrer
l'app. S'y ajoutaient l'absence de tout anneau de focus global, un champ de
recherche dont le focus était supprimé (`outline: none`), aucune gestion du
focus entre écrans ni dans les modales, et une balise viewport qui
interdisait tout zoom (`user-scalable=no`, critère WCAG 1.4.4).

### Le zoom

La balise viewport n'interdit plus de zoomer. Retirer `maximum-scale=1.0` ne
suffisait pas : il masquait en silence deux défauts, qu'il a fallu régler
avant de le supprimer.

- **Le zoom automatique d'iOS.** Sous 16 px, iOS zoome dans la page à chaque
  focus d'un champ. Huit champs (tous les `.form-input`) étaient à 15 px :
  le zoom se serait déclenché en pleine saisie d'un pseudo ou d'un thème.
- **Le zoom au double-tap.** Le Blitz enchaîne les taps en moins d'une
  demi-seconde. `touch-action: manipulation` supprime ce seul geste et garde
  le pincement (même liste que le reboot de Bootstrap ; le curseur d'année
  en est exclu, qu'on fait glisser).

### Le clavier : `role="button"` + `tabindex="0"`, pas des `<button>`

`js/a11y.js` rend activable au clavier tout ce qui se clique, avec un seul
gestionnaire de touches global : Entrée active un bouton, l'Espace aussi (au
relâchement, comme un vrai bouton) et bascule une case à cocher — jamais
Entrée, qui ne coche pas une case selon la convention ARIA. Une touche
maintenue enfoncée ne relance pas l'action.

Le `<button>` natif serait préférable en principe, mais la quarantaine de
sites concernés (cartes de mode, de catégorie, de thème, d'axe…) portent des
styles propres : les convertir demandait de réinitialiser le rendu d'un
bouton à chaque fois, avec un risque visuel réel pour un gain nul. Là où
l'élément est déjà un vrai `<button>` (créneaux de la frise, options de quiz,
pions de la carte), rien n'a changé.

Trois conséquences de conception :

- **Un `button` ne contient pas un autre `button`.** La carte-thème porte une
  étoile de favori et, pour un thème personnalisé, une corbeille. Rendre la
  carte focalisable aurait imbriqué trois contrôles : les lecteurs d'écran
  n'exposent alors pas l'intérieur. Le **titre** est le contrôle principal,
  l'étoile et la corbeille des contrôles frères, et la carte garde son clic à
  la souris. Elle se déclare `data-kbd-proxy` : son équivalent clavier est
  ailleurs. C'est aussi le cas d'une ligne de la Sélection, dont la case à
  cocher native est le contrôle clavier.
- **Un axe se coche : c'est un `role="checkbox"`** avec `aria-checked`, pas un
  bouton. Une carte de mode **verrouillée** reste atteignable et activable
  (son clic explique ce qui la débloquera) mais s'annonce `aria-disabled`.
- **Les pions du Mode Carte se nomment par leur pays** (« Option 2 : Suisse »)
  au lieu d'un « Option 2 » qui ne désigne rien pour qui ne voit pas la
  carte. Ce n'est pas un indice de plus pour les autres : un `aria-label` ne
  s'affiche jamais.

### Le focus

- **Entre écrans** (`A11y.focusScreen`, appelé par `showScreen`) : le focus
  passe au conteneur du nouvel écran, faute de quoi l'élément choisi
  disparaissait avec l'écran quitté, le focus retombait sur `<body>`, et Tab
  repartait du haut du *document*. On focalise le conteneur plutôt que le
  titre, qui se trouve souvent après un bouton de retour que Tab sauterait.
  **Jamais avant une première action** : au chargement, `showScreen` vole sinon
  le focus à l'accueil, et le premier Tab repart vers le navigateur.
- **Dans les modales** : `role="dialog"` + `aria-modal`, focus piégé (Tab ne
  sort jamais, dans les deux sens), Échap ferme la modale du dessus (celle au
  z-index le plus haut — la confirmation, à 105, s'ouvre par-dessus les
  autres), et le focus revient à l'élément qui l'avait ouverte. Le focus entre
  sur le conteneur et non sur le premier champ, pour ne pas ouvrir le clavier
  à l'écran sur mobile à chaque ouverture.
- **À chaque question** (`A11y.focusQuestion`, balise `data-focus-target`) :
  les options viennent d'être reconstruites, le bouton pressé n'existe plus.
  Le focus va à la carte-question, pas à la première option : une touche
  Entrée enfoncée trop longtemps ne doit pas répondre toute seule à la
  question suivante.
- **Après une reconstruction** (`A11y.keepFocus`) : cocher un axe, choisir une
  longueur de manche, étoiler un favori, toucher une carte de la Remise en
  ordre ou placer un repère sur la frise reconstruisent leur liste. Le focus
  est rendu à la même *position*, sans quoi chaque geste renvoyait au haut de
  l'écran.

L'anneau de focus (`:focus-visible`, donc jamais au clic ni au toucher) a une
couleur par thème : le bleu marine de l'app est invisible sur fond sombre, le
jaune illisible sur fond clair. Il est décalé de 3 px pour se dessiner sur le
fond de la page et non sur la couleur de l'élément. Deux cas particuliers :
l'accueil, dont l'image de fond et son voile sont peints *par-dessus* le
contour de leur parent (un pseudo-élément doublé d'un filet blanc les passe
au-dessus), et la carte-thème, dont l'anneau entoure la carte entière quand
son titre a le focus (`:has()`) plutôt que le seul texte posé sur le dégradé.

### Les tests

`tests/a11y.test.js` (28) couvre sans navigateur la logique de décision (quelle
touche active quoi, où va le focus piégé, quelle modale est au-dessus) et des
gardes sur les fichiers statiques : viewport, `role` + `tabindex` sur chaque
élément cliquable de `index.html`, taille des champs, anneau de focus.

`e2e/clavier.spec.js` (17) obéit à une règle : **ne jamais poser le focus à la
main avant d'agir**. On appuie sur Tab, comme quelqu'un sans souris, jusqu'à
tomber sur l'élément visé — un `locator.focus()` suivi d'Entrée prouverait que
l'élément réagit à Entrée, pas qu'on peut l'atteindre, et c'est précisément
l'atteignabilité qui manquait. Son parcours mène de l'accueil à une question
de Quiz sans toucher la souris.

Il embarque un détecteur de zones cliquables hors d'atteinte du clavier (tout
ce qui a `cursor: pointer` ou un `onclick`) lancé sur une trentaine d'écrans
(le parcours, partagé avec les contrastes, vit dans `e2e/ecrans.js`),
**et un test qui vérifie que ce détecteur détecte** : sans lui, un détecteur
qui ne trouverait jamais rien passerait pour une app irréprochable. Les
garde-fous ont par ailleurs été éprouvés par mutation — remettre
`user-scalable=no`, repasser un champ à 15 px, retirer le `tabindex` de
l'accueil, désactiver `focusScreen`, le piège à focus ou `keepFocus` : chacun
fait échouer le test qui le garde, et lui seul.

### Ce qui n'est pas fait

Cette passe porte sur le clavier et le zoom (les contrastes ont leur propre
section, ci-dessous). Restent, tels que l'audit les a mesurés :

- **Repères de page** : aucun landmark, aucun `<h1>`.
- **Annonces aux lecteurs d'écran** : score, vies et retour juste/faux d'une
  réponse ne sont pas dans une zone `aria-live` ; un changement d'écran
  n'est pas annoncé.
- **La frise au clavier est jouable, mais lente** : on parcourt les créneaux
  un à un avec Tab, sans saut direct. Le focus reste au voisinage de la carte
  posée, mais une frise de 200 repères demanderait une vraie navigation
  (flèches, saut par siècle).
- **« Le fil du temps » et « Trouve l'écart » n'acceptent pas encore la
  saisie des chiffres au clavier physique** : le pavé numérique est à l'écran
  (ses touches sont de vrais boutons, donc atteignables).

## Accessibilité : les contrastes

L'audit signalait des contrastes insuffisants (WCAG 1.4.3, niveau AA : 4,5:1
pour le texte courant, 3:1 pour le grand texte). Le chiffre alors avancé —
« 7 nœuds sur l'écran des catégories » — était inexact : il additionnait des
échecs avérés (5 en thème clair, 1 en sombre) et des éléments qu'axe-core
déclare « à vérifier » faute de pouvoir les juger. Mesuré proprement sur tout
le parcours (une trentaine d'écrans et de modales, voir `e2e/ecrans.js`) :
**114 textes distincts sous le seuil en thème clair, 12 en sombre**, plus neuf
textes (six en sombre) posés sur une photo ou un dégradé, que l'outil ne sait
pas évaluer.

### Ce qui les causait

Presque tout tenait à deux gris : `--muted-text` (`#888888`, soit 3,5:1 sur
blanc et 3,2:1 sur le fond d'écran) et `--ink-soft` (`#7A848F`, 3,8:1) en
expliquaient 108 sur 114 — un jeton utilisé soixante-dix fois, l'autre dix. Les
six autres tenaient à trois règles isolées. Une fois ceux-là corrigés, le test
des états de réponse (voir plus bas) en a trouvé d'autres, que le parcours ne
montre pas : 12 en clair, 11 en sombre.

### Ce qui a changé

- **`--muted-text` : `#646464`.** Le bon gris se choisit sur le pire fond où le
  texte se pose, pas sur le fond habituel : `#6B6B6B` passait partout sauf sur
  la teinte verte ou rouge d'une réponse juste ou fausse (4,2:1). `#646464` :
  5,9:1 sur blanc, 4,7:1 sur cette teinte.
- **`--ink-soft` : `#66717D`** (5,0:1 sur blanc).
- **Les modales passent de 78 % à 94 % d'opacité.** À 78 %, le panneau
  laissait transparaître le voile sombre et n'était plus blanc mais gris
  (`#E1E1E2` mesuré) : même avec le gris corrigé, le texte discret n'y
  atteignait que 4,1:1 — il aurait fallu assombrir toute l'app pour ce seul
  fond.
- **Les cartes de catégorie, sur photo.** Leur voile était uniforme (50 % de
  bleu marine) et le sous-titre — « 12 Sous-catégories », en bleu pâle —
  plafonnait à 2,4:1 sur certaines photos. Un voile uniforme n'y suffit pas :
  à 70 %, plus de la moitié des pixels derrière le texte restaient sous le
  seuil, pour une image entièrement assombrie. Le voile est un dégradé, épais
  en bas là où est le texte (90 %), léger en haut (40 %, donc plus de photo
  qu'avant).
- **Le rouge et le vert posés en texte ont leurs jetons** (`--danger-red-text`,
  `--success-text`) ; les aplats et les filets gardent les leurs. Le rouge
  `#BA1A1A` faisait 2,5:1 sur fond sombre — le commentaire du thème sombre le
  jugeait pourtant « excellent » — et s'éclaircit donc (`#FF8A80`). Le vert
  « juste » faisait 4,2:1 en clair et 2,8:1 en sombre, où rien ne le
  redéfinissait : `#1A6E3A` en clair, `#5ED68A` en sombre.
- **Les trophées verrouillés s'estompent par leur icône, plus par une opacité
  sur toute la carte.** À 0,65, le texte qui dit comment débloquer le trophée
  (« Réussir 5 thèmes de l'Antiquité ») tombait à 2:1 : l'information la plus
  utile de la carte en était la moins lisible.
- **Quatre règles isolées** : le badge « ⭐ essentiel » d'une carte d'axe
  (ambre `#7A5A14`, et clair en sombre), la pastille de combo « ×1.1 » des
  jeux (bleu marine sur fond sombre : 1,2:1, donc invisible), le badge
  « Niv. 1 » en sombre (4,3:1), et le multiplicateur de série du profil
  (3,5:1).

### Le test

`e2e/contrastes.spec.js` (7 tests) mesure de trois façons, parce qu'aucune ne
suffit seule :

- **axe-core**, sur tout le parcours, en thème clair puis sombre. Il calcule
  le contraste de tout texte posé sur un aplat. C'est une dépendance de
  développement (MPL-2.0), jamais livrée dans l'app. Il ne sait pas juger ce
  qui est posé sur une photo ou un dégradé, et le range alors parmi les cas
  « à vérifier » — ce que le test ignore.
- **Un échantillonnage de pixels** pour ce reste : on masque le texte, on
  photographie la zone qu'il occupait, et l'on compare chaque pixel à sa
  couleur. 95 % des pixels doivent atteindre le seuil. C'est ce qui a montré
  que le sous-titre des cartes de catégorie plafonnait à 3:1, là où axe se
  contentait de dire « à vérifier ».
- **Les états de réponse**, que le parcours n'affiche pas. Les atteindre en
  jouant voudrait dire répondre faux exprès dans chaque mode : on pose donc
  sur les vrais éléments les classes que le JS leur pose (`correct`, `wrong`…).
  C'est le couple de couleurs de la règle CSS qui est mesuré, pas la logique du
  jeu. Le « révélé » de la simultanéité et de l'intrus, lui, est construit par
  le JS : on répond pour de bon.

Un test vérifie que les mesures détectent (un texte pâle, un texte sur un
dégradé qui finit presque blanc), et chaque correction a été éprouvée par
mutation : remettre `#888888`, `#7A848F`, les modales à 78 %, le voile
uniforme, un rouge ou un vert, ou l'opacité des trophées fait échouer le test
qui la garde — quatorze mutations, quatorze attrapées.

### Ce que le test ne voit pas

- Le **Mode Carte**, la ligue, le récap, les classements et les résultats de
  défi : le parcours n'ouvre pas ces écrans et ces modales.
- Les **états de la frise** (repère raté, créneau faux).
- Le **contraste des éléments qui ne sont pas du texte** (WCAG 1.4.11 : icônes,
  bordures de champ), qui relève d'un autre critère.

## Mouvement : rien n'apparaît d'un coup

Les changements d'état passent par un court mouvement (150 à 450 ms, une seule courbe, `--ease-out`, dans `css/style.css`,
section « MOUVEMENT ») : on voit où ça se passe, et l'app perd son côté mécanique. Trois mécanismes, du plus au moins simple :

- **Du CSS seul.** Une animation démarre quand un élément passe de `display: none` à affiché, ou qu'il est inséré. Écrans
  (`body > div[id^="screen-"]`), modales (voile puis panneau), panneaux dévoilés après une réponse, `<details>` qui s'ouvrent,
  groupes de modes qui se déplient, écran de fin : rien à appeler. Les sélecteurs sont en `:where()` (spécificité nulle) pour que
  les mouvements plus précis (glissements de navigation, rebond de l'XP) gardent la main.
- **Une classe.** `.fx-cascade` sur le conteneur d'une liste (posée dans `index.html`, ou par `applyCascade()`) : ses dix premières
  cartes arrivent l'une après l'autre. `applyStagger()` fait de même sur des listes construites par le JS.
- **`js/app/motion.js`** pour ce que le CSS ne sait pas faire :
  - la **frise** : poser une carte reconstruit toute la colonne ; `timelineFlipSnapshot` / `timelineFlipPlay` notent la place de
    chaque repère (clé `data-flip`) avant la reconstruction et le font glisser jusqu'à la nouvelle (technique « FLIP »). La carte
    posée atterrit (`entryLand`), les deux intervalles qu'elle crée se déploient (`.slot-new`). La carte à placer arrive par le bas
    (`.hand-card-in`) et sa date se retourne quand on a raté (`.hand-revealed`). Le repère à animer se déclare avec
    `queueEntryFx(id, classes)` **avant** la reconstruction (`renderTimeline`) : le repère n'existe pas encore avant, et c'était
    la cause d'une animation « posée » qui ne se jouait jamais ;
  - la **dernière carte** d'une partie atterrit sous les yeux du joueur (~1 s) avant l'écran de fin. Le chrono est figé à l'instant
    du dernier clic (`timerFrozenAt`) : ce délai ne compte ni dans le temps affiché, ni dans le badge de rapidité ;
  - `animateQuestionIn(screenId)`, appelée par chaque mode au moment d'afficher une question : la carte-question, puis ses réponses
    en cascade. Le Blitz (course contre la montre) et le Mode Carte n'en ont volontairement pas ;
  - `initMotion()` : un observateur par bandeau fait « rebondir » le score quand il monte (`…hud-score`) et gonfler une vie qui
    vient d'être perdue (`…hud-lives`), pour tous les modes d'un coup.

**« Réduire les animations »** (`prefers-reduced-motion`) coupe tout : le CSS, `timelineFlipSnapshot` (qui ne note rien), `animateQuestionIn`
et le délai de la dernière carte. `e2e/mouvement.spec.js` vérifie qu'il y a bien un mouvement là où il faut, et aucun avec ce réglage.
Les tests de contraste tournent déjà dans ce mode, pour ne pas mesurer des couleurs à moitié transparentes.

## Enchaîner les questions sans appuyer sur « Question suivante » (réglage facultatif)

Un réglage **désactivé par défaut** (`appSettings.autoNext` : `off`, `fast`, `normal`, `slow` ; Réglages › « Enchaîner les questions ») fait enchaîner les jeux tout seuls : dès que le bouton « Question suivante » apparaît après une réponse, un minuteur le clique à la fin d'un **temps de lecture**, montré par une barre qui se vide sur le bouton. Règles pures et testées dans `js/autoNextCore.js` (`tests/autoNextCore.test.js`) ; le DOM, la liste des jeux et le minuteur dans `js/app/auto-next.js`.

- **Le délai** : une base + le temps de lire la correction affichée (blocs `feedback`, `reveal`, `explain`, `detail`, `note` du jeu), à la vitesse choisie, borné. Rapide : 0,7 s + 5,5 mots/s (1,2 à 5 s) ; normal : 1,2 s + 3,5 mots/s (2 à 9 s) ; lent : 2,2 s + 2,4 mots/s (3,5 à 14 s). Après une réponse **juste**, on ne compte que la moitié du texte (la fiche est un bonus) : environ 4 s en normal sur un jeu à fiche, contre 7 s après une erreur.
- **Un seul mécanisme pour tous les jeux** : un `MutationObserver` (actif seulement quand le réglage l'est) repère les boutons de la liste `AUTO_NEXT_TARGETS` dès qu'ils sont visibles. **Ajouter un jeu = ajouter une ligne à cette liste** (un sélecteur, et au besoin un `skip`). Couverts : Quiz des pays, Villes du monde, Classer par superficie, Quiz des écritures, Défis cartes et repères, Régions et départements, Régions du monde, Relief, Mode Carte, les jeux de réflexion (Qui suis-je, Cause ou conséquence, Scène, Pendu, Mots proches, Romains…), les quiz de fêtes, les modes à révélé (Simultanéité, Remise en ordre, Intrus : le bouton « Suivant » créé à la volée) et « Qui est-ce ? ».
- **Jamais déclenchés** : le **dernier bouton** (« Voir le score » : les libellés viennent des clés `finish` de la langue ; on lit sa dernière réponse et l'écran de résultat se choisit), un **duel à deux** sur le même appareil (il faut passer l'appareil), une séance du **Mode Classe** (le rythme est celui de la classe), un bouton déjà cliqué qui reste affiché.
- **Pour l'arrêter** : décocher la case « Enchaîner automatiquement » juste au-dessus du bouton (elle existe sur chaque jeu et modifie le même réglage ; la réactiver reprend la dernière vitesse choisie, `autoNextLast`), appuyer sur Échap, ou appuyer soi-même sur le bouton. Rien ne se déclenche onglet masqué (on attend son retour). Avec « réduire les animations », la barre ne s'anime pas.

## Échappement des textes insérés dans la page

Presque tout l'affichage passe par des gabarits `innerHTML`. Tout texte qui peut venir d'un joueur — nom de thème ou titre d'événement personnalisés, prénom multijoueur, pseudo, lien Wikipédia d'un contenu importé — doit donc être **échappé** :

- `escapeHtml(valeur)` (`js/escape.js`, chargé avant tous les autres scripts) neutralise `& < > " '`, y compris dans une valeur d'attribut (`value="${escapeHtml(x)}"`).
- `safeHttpUrl(url)` ne laisse passer que `http:` / `https:` ; un `javascript:` donne une chaîne vide (`href = safeHttpUrl(u) || '#'`).
- `showToast` et les zones de simple texte utilisent `textContent`.

Les packs de données (`data/fr.json`, `ui/*.json`) ne contiennent ni balisage ni entité (vérifié par test) : échapper ne change donc rien à l'affichage du contenu officiel.

Le garde-fou est `tests/escaping.test.js` : il balaie tous les gabarits de `js/**` et refuse une interpolation `${x.nom|titre|axe|name|pseudo|description|label…}` non échappée. Une valeur réellement constante se déclare par un commentaire `// html-safe: raison` sur la ligne précédente. `e2e/echappement.spec.js` vérifie en navigateur qu'un thème nommé `<img src=x onerror=…>` s'affiche en texte et n'exécute rien.

Suite possible : une Content-Security-Policy, écartée pour l'instant (scripts inline, MapLibre, Capacitor).

## Haftarot et paracha par date (écran « Tanakh : les livres », mode « Par paracha »)

Sous les aliyot, la **haftara** de la paracha affichée : un bouton par rite quand ils diffèrent (« Achkénaze : Isaïe 42:5–43:10 », « Séfarade : Isaïe 42:5–21 »). Il ouvre le texte dans le livre des Prophètes, seul (un titre par chapitre, les versets exacts), avec un bandeau et « Retour à la paracha » ; les livres en plusieurs parties (Osée, Michée… des douze petits prophètes ; 1 et 2 Samuel, 1 et 2 Rois) sont placés par partie. Vézot Ha-Bérakha n'a pas de haftara de chabbat (lue à Sim'hat Torah).

Le volet repliable **« Paracha et haftara par date »** donne, pour une date (par défaut aujourd'hui), le chabbat, sa paracha (ou ses deux parachiot lues ensemble), le nom du chabbat spécial s'il y en a un (Chékalim, Zakhor, Para, HaHodech, Chouva, Hanoucca, Roch 'Hodech…), sa haftara selon les deux rites, et un bouton qui ouvre la paracha. Calendrier de la **diaspora**, 2025 à 2036 : un chabbat de fête n'a pas de paracha, une date hors des années couvertes le dit ; en Israël, quelques chabbats diffèrent (autour de Pessa'h et de Chavouot).

Données : `data/torah/haftarot.json` (`scripts/build_haftarot.js`, d'après `@hebcal/leyning`) et `data/torah/calendar.json` ; règles : `js/haftarotCore.js` ; affichage : `js/app/tanakh.js` (`tanakhRenderCycle`). `tests/haftarotCore.test.js` vérifie chaque référence de chaque haftara contre les chapitres et versets des livres de `data/tanakh`. À relire par une personne compétente. Daf Yomi et Michna Yomit ne sont pas ici : ils relèvent plutôt du Talmud et de la Michna.

## Rachi sur la Torah (écran « Tanakh : les livres »)

Un panneau repliable « Commentateurs » (`js/app/tanakh.js`, registre `TANAKH_COMMENTATORS`) liste les exégètes, une case chacun ; aujourd'hui Rachi, Ibn Ezra, Ramban et Sforno, pour les cinq livres de la Torah. Le panneau disparaît pour un livre qu'aucun exégète ne couvre (Prophètes et Ketouvim), et plusieurs exégètes cochés s'affichent ensemble, chacun avec sa couleur et, à partir de deux, une étiquette hébraïque. Chaque verset commenté porte une pastille « 💬 n » (n exégètes le commentent ; infobulle avec leurs noms) : au toucher, elle déplie tous leurs commentaires sur ce verset, cochés ou non, et la replie ensuite. Les nombres viennent de `data/tanakh/counts-<livre>.json` (un masque de bits par verset, quelques Ko, produit par `node scripts/build_tanakh.js --only none`, à relancer quand on ajoute un exégète ; l'ordre des bits est celui du champ `order`). Pour en ajouter un : une entrée du registre, ses fichiers `data/tanakh/<préfixe><livre>.json` (même format que Rachi) et la clé qui le déclare dans `index.json`. Le commentaire s'affiche sous chaque verset, avec le mot commenté en gras. « Hébreu » montre Rachi en hébreu, « Français » sa traduction, « Hébreu et français » les deux ; sans traduction, Rachi reste en hébreu. « Sans voyelles » s'applique aussi à Rachi.

**Données.**
- `data/tanakh/rashi-<livre>.json` : le texte hébreu vocalisé de Rachi, édition Rosenbaum et Silbermann (Londres, 1929-1934), récupéré chez Sefaria (`npm run build:rashi`, `scripts/build_rashi.js`). Sefaria l'indique « Public Domain » ; ce statut n'a pas été vérifié de façon indépendante, et il est moins évident pour les volumes les plus récents (1932-1934). À vérifier avant une diffusion large.
- `data/tanakh/rashi-fr-<livre>.json` : la traduction française, alignée commentaire par commentaire sur l'hébreu (même nombre de commentaires, mêmes balises `<b>` et `<small>`).
- `data/tanakh/index.json` : `rashi` (hébreu disponible) et `rashiFr` (traduction **terminée** pour ce livre). L'application ne charge la traduction que si `rashiFr` est vrai ; un livre à moitié traduit reste donc affiché en hébreu.

**Rangée de navigation du bas** : sous le texte, les mêmes boutons précédent / suivant que ceux du haut (mêmes états grisés), avec au milieu le nom de l'endroit lu (chapitre, ou paracha et aliyah) précédé de « ↑ ». Précédent / suivant y changent de chapitre (ou de paracha, ou d'aliyah) puis remontent en douceur à la rangée du haut, qui s'illumine un instant ; le nom du milieu remonte sans rien changer. Sans animation si l'appareil réduit les animations (`prefers-reduced-motion`). Les boutons du haut, eux, ne font pas défiler l'écran.

**Choix par paracha** (Torah seulement) : deux boutons « Par chapitre / Par paracha » sous le choix du livre, une fois `data/torah/parashot.json` chargé (le même fichier que le lecteur de la Torah, via `torahReaderLoadParashot`). En mode paracha, la liste déroulante et les boutons précédent / suivant parcourent les parachiot du livre ouvert (12, 11, 10, 10 et 11), et le texte s'affiche d'un trait, du premier verset de la paracha à celui qui précède la suivante (ou à la fin du livre), avec un titre à chaque début de chapitre. Passer d'un mode à l'autre garde la place. Les pastilles, Chné Mikra et les commentaires fonctionnent de la même façon (les versets sont désignés par chapitre et verset). **Découpage par aliyah** : en mode paracha, une rangée « Toute la paracha · 1 à 7 · Maftir » (`data/torah/aliyot.json`, produit par `npm run build:aliyot` : le premier verset de chaque aliyah, tiré des marqueurs de `torah.json` ; le script vérifie sept débuts croissants, le premier au début de la paracha). Une aliyah choisie n'affiche que ses versets ; « Toute la paracha » porte un repère à chaque début d'aliyah. Le maftir reprend la fin de la septième (il ne la prolonge pas). La source n'a pas de maftir distinct pour Ékev, Nitsavim et Vézot Ha-Bérakha ; pour les deux premières, la source marque comme maftir le début de la septième aliyah (11:22 et 30:15), que le script reprend comme septième. Avec une aliyah choisie, précédent / suivant parcourent les aliyot, puis passent à la paracha voisine. Pas de passage d'un livre au suivant avec « suivant » : on change de livre avec le menu.

**Résumés** (case « Résumé » à droite de « Chné Mikra » sur la même ligne, ou à sa place quand il n'est pas proposé : texte continu, livre sans Targoum ; `data/tanakh/resume-<livre>.json`, `js/app/tanakh.js` : `tanakhLoadSummaries`, `tanakhSummaryLines`, `tests/tanakhSummaries.test.js`, `e2e/tanakh-resume.spec.js`) : **une phrase pour chacun des 929 chapitres** des 24 livres (numérotation du texte hébreu, la même que celle de l'écran : Joël 4 chapitres, Malachie 3, les Psaumes 1 à 150…), y compris ceux de la Torah qui ont déjà le résumé de leur paracha ; **une phrase par livre**, ou par partie quand le livre en a (I et II Samuel, I et II Rois, I et II Chroniques, Esdras et Néhémie, et chacun des douze prophètes, d'Osée à Malachie). Chaque fichier : `{ book, parts? (une phrase par partie), chapters[] (même ordre que les chapitres du livre) }`. Par chapitre, l'encadré au-dessus du texte donne « Le livre : … » puis « Chapitre n : … » (« I Samuel 3 : … » pour un livre en parties) ; en mode « Par paracha », « Résumé : … » (le texte de la paracha, `tools.cmd_parachiot_*`) et la phrase de chaque chapitre sous son titre ; une haftara n'a pas de résumé (la case disparaît). Cochée par défaut, le choix est mémorisé (`localStorage`, `tanakhSummary`). Les phrases sont **écrites pour l'application, en français seulement** (la case s'appelle « Summary » en anglais, mais le texte reste français), d'après le texte et la tradition, **à relire par une personne compétente**. `tests/tanakhSummaries.test.js` vérifie qu'il y en a autant que de chapitres, que chacune est une phrase propre (non vide, ponctuée, au plus 260 caractères, une seule phrase), qu'aucune n'est répétée dans un livre, et que quelques repères tombent sur le bon chapitre. Les anciens résumés des cinq méguilot (`tools.cmd_megilot_*`) restent dans « Commandements et principes » et ne sont plus lus ici.

**Texte continu** (`tanakhRenderFlowText` dans `js/app/tanakh.js`, rangée « Verset par verset / Texte continu » sous « Voyelles et accents », `tests/torahScreen.test.js`, `e2e/tanakh-continu.spec.js`) : les versets se suivent dans un même paragraphe, chacun précédé de son petit numéro (hébreu et français), au lieu d'un bloc par verset ; c'est une mise en page de lecture. Le paragraphe est coupé là où le texte le coupe (les marques (פ) et (ס) qui terminent un verset, déjà présentes dans les données) et à chaque repère d'aliyah ; avec « Hébreu et français », un paragraphe compte aussi au plus 8 versets (`TANAKH_FLOW_CHUNK`) pour que le français reste en face de son hébreu. **Commentaires en texte continu** : le numéro d'un verset que des exégètes commentent devient une pastille (bouton, `.tanakh-num-btn`, avec le nombre et les noms des exégètes en infobulle et pour le lecteur d'écran) ; au toucher, ses commentaires s'ouvrent sous le verset (titre « Commentaires sur le verset n », bouton « Masquer », tous les exégètes qui le commentent, chargés à la demande) et le paragraphe est coupé juste après le verset, puis reprend dessous. L'état « ouvert » (`tanakhState.open`) est partagé avec le mode verset par verset (la pastille 💬 du même verset y est dépliée), et la source de l'exégète est ajoutée au pied de l'écran. Les cases du panneau « Commentateurs » (caché dans ce mode) ne font rien en texte continu : seuls les versets ouverts montrent des commentaires ; elles restent cochées pour le retour en « Verset par verset ». Le Chné Mikra, lui, n'existe qu'en verset par verset (la case disparaît). `tanakhCommParagraphs` assemble les commentaires d'un verset pour les deux modes. Une barre grise sépare les trois rangées de réglages (langues, voyelles, mise en page). Le choix est mémorisé sur l'appareil (`localStorage`, clé `tanakhFlow`).

**Défilement automatique** (« prompteur » ; `js/autoScrollCore.js` pour les règles, sans DOM, `js/app/autoscroll.js` pour la barre et la boucle d'images, `tests/autoScrollCore.test.js`, `e2e/prompteur.spec.js`) : le bouton « ▶ Défilement automatique » de « Tanakh : les livres » (sous le choix de mise en page) et le bouton ▶ de la barre du lecteur de **Récits** font défiler le texte tout seul ; jamais lancé de lui-même. Un bandeau opaque, pleine largeur, collé au bord bas de l'écran (ajouté à `<body>`, au-dessus de la zone de l'indicateur d'accueil : à portée de pouce, et aucun texte ne se voit dessous ; l'écran reçoit `has-autoscroll`, une marge en bas pour que le dernier texte remonte au-dessus ; il se ferme quand l'écran est masqué ; la flèche de retour fixe de l'écran, qui recouvrirait le texte, est cachée tant qu'il est ouvert) donne ⏸/▶, « − » et « + » (sept vitesses : 8, 14, 22, 32, 46, 64 et 90 pixels par seconde ; la vitesse est mémorisée, clé `autoScrollSpeed`) et ✕ pour fermer. Le mouvement dépend du temps écoulé, pas du nombre d'images (même vitesse à 60 et 120 Hz), et la fraction de pixel est gardée d'une image à l'autre (le système ne défile que de pixels entiers : sans cela, une vitesse lente ne bougerait pas). Toucher le texte, la molette ou le clavier mettent en pause ; l'app qui passe en arrière-plan aussi. **Au bas du texte**, s'il y a un chapitre suivant (Tanakh : chapitre, aliyah ou paracha suivante selon le mode ; récit : chapitre suivant), « Passage au chapitre suivant dans 5 s », puis le chapitre change, remis en haut **sous la barre d'état** (`scroll-margin-top` de `#tool-tanakh-text`, zone de sécurité comprise + 16 px : sinon la première ligne passait sous l'heure et l'îlot dynamique ; pas plus bas, pour que le bouton « Défilement automatique » juste au-dessus du texte disparaisse tout entier au lieu d'apparaître coupé), et son début reste **immobile 4 s** (« reprise dans 4 s », `LEAD_MS` dans `js/autoScrollCore.js`, état `lead`) pour qu'on en lise les premières lignes, avant que le défilement continue ; ⏸ pendant le compte à rebours l'annule et laisse dans le chapitre, ⏸ pendant l'attente du début laisse la main (▶ reprend aussitôt). Sans chapitre suivant (dernier du livre, haftara, dernier chapitre d'un récit) : « Fin du texte ». **« Finir ce récit en X minutes »** (Récits seulement) : la pastille « Vitesse 3/7 » du bandeau, au toucher, devient « Durée 30 min » ; − et + règlent alors la durée par pas de 5 minutes (de 5 à 120), la durée proposée la première fois est celle d'une lecture normale du récit (`RecitsCore.readingMinutes`), puis la dernière choisie (`localStorage`, `autoScrollMinutes`). La vitesse n'est plus fixe : elle est **recalculée quatre fois par seconde** (`AutoScrollCore.paceSpeed`) comme ce qu'il reste à parcourir divisé par le temps qu'il reste, moins 9 s par passage de chapitre à venir (5 s de compte à rebours et 4 s d'attente), entre 4 et 240 pixels par seconde ; le bandeau affiche « fin dans n min ». Le temps restant ne baisse que pendant que ça défile ou attend : **une pause ne le consomme pas**. Ce qu'il reste à parcourir = le bas de l'écran affiché + une **estimation** de la hauteur des chapitres suivants (`RecitsCore.chapterPxEstimate` : une base par chapitre, 3,9 px par mot, 263 px par figure, le chapitre d'ouverture plus court et le dernier plus long du bloc de fin ; coefficients ajustés sur 71 chapitres réellement mesurés, erreur moyenne de 4 à 6 % sur ce qu'il reste), corrigée pour moitié par l'écart mesuré sur les chapitres déjà affichés (largeur de l'écran, taille du texte « Aa »). Comme la vitesse est recalculée en continu, une erreur d'estimation se corrige d'elle-même et au dernier chapitre il ne reste plus rien à estimer : la fin tombe à l'heure demandée, à quelques secondes près si la vitesse reste dans ses bornes (une durée trop courte pour la longueur du récit plafonne à 240 px/s et finit plus tard). Fermer le bandeau revient au réglage par vitesse. À refaire si la mise en page des récits change : `e2e/prompteur.spec.js` remesure les hauteurs (récit entier à 12 % près).

Pendant que ça défile, l'écran est maintenu allumé : dans l'app iOS par le plugin Capacitor `@capacitor-community/keep-awake` (il coupe la minuterie de verrouillage de l'iPhone, `isIdleTimerDisabled`, et la rétablit à la pause, à la fermeture, à la fin du texte et quand l'app passe en arrière-plan ; pod `CapacitorCommunityKeepAwake` dans `ios/App/Podfile`, vérifié par `tests/iosPlugins.test.js`), dans un navigateur par `navigator.wakeLock` quand il existe. **Pas encore testé sur un iPhone réel** : après `npm install`, il faut `npm run cap:sync` (qui lance `pod install`) puis un nouveau build dans Xcode pour embarquer le plugin ; une app construite avant garde l'ancien comportement (l'écran se verrouille à sa minuterie). Le défilement reste proposé avec « réduire les animations » : il ne démarre que sur un geste, et la pause est toujours visible.

**Chné Mikra** (Torah seulement) : la case « Chné Mikra » affiche chaque verset hébreu deux fois (la répétition, sans numéro, est masquée aux lecteurs d'écran) puis son Targoum Onkelos en araméen vocalisé ; l'hébreu reste affiché même en mode « Français », et « Sans voyelles » s'applique aussi à l'araméen. Données : `data/tanakh/onkelos-<livre>.json` (une chaîne par verset), produites par `npm run build:onkelos` (`scripts/build_onkelos.js`) à partir de la version « Onkelos <Livre> » de Sefaria (domaine public ; la version principale de Sefaria pour ce titre, Metsudah, est CC-BY-NC, et la version yéménite vocalisée CC-BY-SA : toutes deux exclues, le script vérifie titre et licence), puis `node scripts/build_tanakh.js --only none` pour la clé `onkelos` d'`index.json`. Environ 1,3 Mo pour les cinq livres, chargés à la coche.

**Prophètes et Écrits** (mêmes fichiers `data/tanakh/<exégète>-<livre>.json`, même script `build_commentary.js`, `index.json` et `counts-<livre>.json` pour les 24 livres ; les livres en plusieurs parties sont mis bout à bout, chaque partie ramenée à son nombre de chapitres) : **Rachi** (tous les livres sauf les Chroniques, où le texte attribué à Rachi est un pseudo-Rachi ; édition vocalisée CC0, ou « On Your Way », domaine public, pour Josué, les Rois et quatre des cinq Méguilot, où la version principale de Sefaria est CC-BY), **Ibn Ezra** (Isaïe, les douze petits prophètes, Psaumes, Proverbes, Job, les cinq Méguilot, Daniel, Esdras et Néhémie ; domaine public), **Radak** (Psaumes seulement : Leipzig 1883, domaine public) et **Malbim** (tous sauf Isaïe, Lamentations et Qohélet ; domaine public). Les notes de l'éditeur de Radak sur les Psaumes sont écartées. Quelques commentaires hors du texte (Malbim sur Juges, Psaumes 127, Esdras ; Radak sur Psaumes 28) sont rattachés au dernier verset du chapitre. **Non repris, faute de licence libre chez Sefaria** : Radak sur les Prophètes (« Radak on Nach », licence inconnue) et sur les Chroniques (CC-BY-NC), Abarbanel sur les Prophètes (Tel Aviv 1960, licence inconnue), Malbim sur Isaïe (licence inconnue). Le script refuse un texte qui n'est pas surtout en lettres hébraïques (garde-fou contre une traduction rangée parmi les versions hébraïques). Lamentations et Qohélet n'ont que Rachi et Ibn Ezra, Isaïe aussi, les Chroniques que Malbim. Poids : environ 16 Mo de plus (Malbim 8,5 Mo, Rachi 4,7 Mo).

**Autres exégètes de la Torah** (Rashbam, Radak, Daat Zekenim, Abarbanel, Kli Yakar, Or HaChaim, Netziv ; même script, même format, mêmes vérifications de licence) : Rashbam (éditions Daat, domaine public ; pour la Genèse, la version principale de Sefaria est CC-BY-SA et le script demande la version « daat »), Radak (**Genèse seulement** : Sefaria n'a pas son commentaire sur les quatre autres livres ; édition vocalisée CC0), Daat Zekenim (domaine public), Abarbanel (Varsovie 1862, domaine public, non vocalisé), Kli Yakar et Or HaChaim (éditions vocalisées CC0), Netziv / Haamek Davar (Vilna 1879, domaine public). **Baal HaTurim** : chez Sefaria, le texte complet n'existe qu'en version Wikisource (CC-BY-SA) et seulement pour Genèse 1 ; le propriétaire du projet a accepté la licence CC-BY-SA et le poids des données, mais elle n'est finalement pas nécessaire, car on reprend le **Kitzur Baal HaTurim** (l'abrégé imprimé dans les Houmachim, « On Your Way », domaine public, cinq livres ; ce n'est pas l'ouvrage complet, d'où l'intitulé « (abrégé) »). **Non repris** : le Baal HaTurim complet (voir ci-dessus) et Malbim sur la Torah (texte partiel et de structure complexe chez Sefaria : la Genèse n'a que 40 chapitres, le Lévitique n'a pas de texte simple). Poids : environ 29 Mo de plus pour ces sept exégètes (Abarbanel 9,7 Mo, Or HaChaim 7,2 Mo, Kli Yakar 4,9 Mo, Netziv 4,3 Mo), chargés seulement à la coche ou au dépliage d'une pastille, par exégète et par livre ; le serveur les compresse. `index.json` porte une clé par exégète, `counts-<livre>.json` un bit par exégète (onze, l'ordre ne change plus : on n'ajoute qu'à la fin ; un exégète sans fichier pour un livre garde son bit à 0).

**Ibn Ezra, Ramban, Sforno** : `data/tanakh/<exégète>-<livre>.json` (`ibnezra-`, `ramban-`, `sforno-`), produits par `npm run build:commentary` (`scripts/build_commentary.js`, option `--only` pour un exégète, `--books` pour un livre), puis `node scripts/build_tanakh.js --only none` pour que `index.json` les déclare. Version hébraïque principale de Sefaria : Ramban et Sforno en édition vocalisée (CC0), Ibn Ezra non vocalisé (Piotrkow 1907-1911 pour la Genèse et l'Exode, « On Your Way » pour le reste, domaine public). Le script n'accepte que « Public Domain » et « CC0 » et s'arrête sinon. Un commentaire sur plusieurs versets est rattaché au premier. Pas de traduction française. Poids : environ 8,6 Mo pour les quinze fichiers, chargés seulement à la coche, par livre ; ils ne sont pas dans le précache du service worker.

**Nature de la traduction française (à ne pas perdre de vue).** Elle est faite directement depuis l'hébreu de Rachi, puis comparée à l'anglais de Metsudah (`node scripts/rashi_fr.js check`, Metsudah étant CC-BY et ne servant que de contrôle, sans être reproduit ni adapté), mais **sans relecture humaine** : c'est une traduction automatique. Il n'existe pas de traduction française libre de droits chez Sefaria (on y trouve de l'anglais, de l'allemand et du portugais). L'application ne l'indique pas à l'écran (choix du propriétaire du projet : une mention sous chaque commentaire alourdirait l'affichage) ; ce statut est consigné ici, dans `scripts/rashi_fr.js` et dans le champ `source` de chaque fichier `rashi-fr-<livre>.json`. Les erreurs possibles sont surtout dans les gloses très concises, les renvois au Talmud et les mots en langue romane (vieux français, translittérés). Toute correction se fait dans le fichier de données, puis `node --test` vérifie l'alignement.

**Fabriquer ou compléter la traduction.** `scripts/rashi_fr.js` : `show <livre> <chapitre>` affiche l'hébreu d'un chapitre (sans voyelles), `put <livre> <chapitre> <fichier>` ajoute la traduction du chapitre (lignes `verset.rang<TAB>texte`, vérifiées : mêmes balises, aucun commentaire manquant ni en double), `check` affiche Metsudah en face de l'hébreu et de la traduction pour repérer les écarts, `status` donne l'avancement. Ordre de travail pour chaque chapitre : `show`, traduire, `put`, `check`, corriger, `put` de nouveau. Quand le dernier chapitre d'un livre est ajouté, `complete` passe à vrai ; il faut alors relancer `node scripts/build_tanakh.js --only none` pour que `index.json` active `rashiFr`, puis incrémenter `CACHE_VERSION` dans `sw.js`.

**Avancement.** Voir `node scripts/rashi_fr.js status`. Lors de la rédaction de cette section : Genèse 1 traduit et comparé à Metsudah (huit corrections, dont une omission) ; le reste de la Torah est à faire.

## Développement

### Pack de données découpé (`data/pack/`)

`data/fr.json` reste la **source** (c'est lui que les scripts de contenu
écrivent et que l'API serveur charge), mais l'app ne le télécharge plus : elle
lit `data/pack/fr/`, produit par `npm run build:pack` (`scripts/build_pack.js`) :

- `skeleton.json` (~5 Mo, ~0,9 Mo compressé) : tout l'arbre et tous les
  événements **sans le texte des fiches** (`description`, 62 % du poids), qui est
  remplacé par `dl`, sa longueur ;
- `desc/<thème>.json` : les fiches d'**un** thème, chargées à l'ouverture d'une
  fiche, d'une anecdote de fin de partie, d'une manche de Mode Carte… ;
- `manifest.json` : les empreintes. Les URL portent `?v=<empreinte>`, si bien que
  le service worker garde le squelette et les fiches indéfiniment (jamais
  périmés) sans incrémenter `DATA_CACHE` à chaque ajout de contenu.

Mesuré (Pixel 5 simulé) : données prêtes en 0,3 s au lieu de 1,2 s (1,1 s au lieu
de 3,6 s avec un processeur ralenti ×4), 16 Mo de mémoire JS au lieu de 37 Mo.

**Après avoir modifié `data/fr.json`, relancez `npm run build:pack` et commitez
`data/pack/`** — `tests/pack.test.js` échoue sinon. Côté code, un événement d'un
pack découpé n'a pas de `description` tant que `Pack.needsDescription(evt)` est
vrai : tout écran qui affiche ce texte passe par `ensureDescriptions([...])`
(`js/pack.js`), qui ne rejette jamais (hors ligne, la fiche reste sans texte).
Après un premier lancement en ligne, les fiches sont aussi réchauffées en
arrière-plan (connexion rapide uniquement) pour rester lisibles hors ligne. Les
langues de démonstration, trop petites pour être découpées, gardent leur fichier
unique ; l'app native n'embarque pas `data/fr.json`.

```bash
npm install
npm run build          # compile Tailwind (css/tailwind.generated.css) puis copie les fichiers statiques dans www/ (build iOS)
npm run cap:sync        # + npx cap sync
npm run cap:open:ios
npm test                # tests unitaires + validation du schéma des packs de données (data/*.json)
npm run test:e2e        # tests de bout en bout dans un vrai navigateur (voir ci-dessous)
```

### Tests de bout en bout

`npm test` (node --test, sans DOM) couvre les modules isolables : stockage,
gamification, moteur du Quiz historique du jour, schéma des packs de données. Il ne
peut rien dire de `js/app.js`, qui suppose un `document`, un `localStorage`
et un `fetch` — c'est-à-dire de la quasi-totalité de l'interface.

`npm run test:e2e` (Playwright, `e2e/`) comble ce trou en ouvrant un vrai
navigateur sur le site servi tel qu'il l'est en production
(`e2e/server.js`, un serveur statique sans dépendance). Treize parcours,
103 tests, environ trois minutes :

- `e2e/modes.spec.js` — chaque mode de jeu se lance et répond à une
  première interaction. C'est la famille de régressions déjà vécue ici :
  une fonction supprimée lors d'un refactor, un mode qui ne démarre plus.
- `e2e/frise-paysage.spec.js` — la disposition de la frise en paysage
  (Réglages → « Disposition en paysage ») : « Ligne », « Lignes multiples »
  (par défaut) et « Serpentin », plus la case « Une ligne par axe
  thématique ». Il vérifie les règles plus que le dessin : ces dispositions
  n'existent que sur tablette et ordinateur (un téléphone, même en paysage,
  garde une ligne et le réglage disparaît), le serpentin et les voies par axe
  ne valent qu'en Découverte (une partie repasse en lignes multiples), et une
  partie reste jouable en lignes multiples.
- `e2e/axes.spec.js` — le filtre par axe thématique : changer de thème
  repart de tous les axes, revenir au même thème conserve la sélection.
- `e2e/sommaire.spec.js` — le sommaire d'un thème : autant de branches
  affichées que la donnée en déclare, un repère daté qui ouvre la fiche du
  bon événement, une pastille qui prépare la révision du bon axe.
- `e2e/navigation.spec.js` — le seul parcours qui prend l'app par la porte :
  accueil, catégories, sous-catégories imbriquées, retours arrière,
  recherche, favoris, « Hasard », « Réviser » et « Défis ».
- `e2e/simultaneite.spec.js` — le mode « Pendant ce temps, ailleurs… » : la
  carte lance la session, l'ancre et ses quatre options s'affichent, un clic
  tranche et déplie le révélé, et surtout aucune option ne vient du thème
  dont l'ancre est issue — l'asymétrie sans laquelle « ailleurs » serait un
  mensonge. La génération elle-même, sans DOM, est couverte par `npm test`
  (`tests/simultaneity.test.js`).
- `e2e/clavier.spec.js` — l'app prise au clavier seul, et le zoom rendu : un
  parcours de l'accueil à une question de Quiz où l'on n'appuie que sur Tab,
  Entrée et Espace, les modales (focus piégé, Échap, retour du focus), les
  cases à cocher d'axe, et un détecteur de zones cliquables hors d'atteinte du
  clavier qui vérifie sa propre capacité à détecter. La logique de décision,
  sans DOM, est couverte par `npm test` (`tests/a11y.test.js`, 28 tests).
- `e2e/contrastes.spec.js` — les contrastes de couleur (WCAG AA) : axe-core
  sur tout le parcours en thème clair puis sombre, un échantillonnage de
  pixels pour le texte posé sur une photo ou un dégradé, et les états de
  réponse juste/faux. Il vérifie aussi que ses mesures détectent. Le
  parcours des écrans qu'il partage avec `clavier.spec.js` vit dans
  `e2e/ecrans.js`.
- `e2e/nouveaux-modes.spec.js` — les quatre modes fabriqués depuis les
  seules dates : chacun se lance depuis sa carte et répond à une première
  interaction, mais surtout ce qui doit rester caché le reste — aucune date
  n'est affichée en Remise en ordre ni en Intrus, puisque les montrer
  donnerait la réponse. Il vérifie aussi que l'horloge du Blitz s'arrête
  quand on quitte l'écran, sans quoi elle terminerait une partie qui n'est
  plus là. La fabrication des questions, sans DOM, est couverte par
  `npm test` (`tests/gameModes.test.js`, 20 tests).
- `e2e/manche.spec.js` — la longueur de la manche : le sélecteur propose les
  longueurs qui changent quelque chose, le choix agit réellement sur la
  partie lancée (10 ou 50 cartes, et non 72), il est retenu d'un thème à
  l'autre, la Découverte y échappe, un axe trop étroit fait disparaître le
  sélecteur, et « 50 » est bien proposé sur un thème de 50 événements pile
  (`thm_rome`, où il joue la même partie que « Tout ») sans que les deux
  boutons soient actifs ensemble.
- `e2e/defi-simultaneite.spec.js` — le Défi de simultanéité : verrouillé et
  explicite tant que l'historique est trop mince, puis 10 questions dont
  toutes les ancres sortent bien du SRS du joueur, un tirage stable d'une
  partie à l'autre dans la journée, et aucun score rattaché à un thème.
- `e2e/personnages.spec.js` — « Personnages illustres » : la navigation à
  trois étages avec la note de *chaque* étage (boîte visible, pas seulement
  son texte présent) et l'image de chaque tuile, puis la fiche d'un personnage
  — portrait réellement chargé en 320 px, légende, crédit avec lien Commons,
  bouton vers la biographie —, la pastille de chaque repère de la frise, la
  vignette de la carte « À placer », l'absence du bouton en pleine partie, et
  l'absence de tout portrait sur un thème qui n'en a pas. Éprouvé par
  mutation : remettre la note au sommet seul, ou rendre « Panthéons »
  à la règle des mythologies, fait échouer le test qui la garde.
- `e2e/shuffle.spec.js` — le seul parcours qui ne clique rien : il fait
  tourner `js/app.js: shuffleArray` 200 000 fois et vérifie que la
  distribution reste uniforme. `sort(() => Math.random() - 0.5)`, longtemps
  utilisé ici, ne mélangeait pas uniformément : la bonne réponse d'un QCM ne
  tombait pas aussi souvent sur les quatre options, et la première carte
  d'un pool de 10 ouvrait 19,5 % des parties au lieu de 10 %. Les seuils
  sont à plus de quinze écarts-types de la valeur attendue : ce test ne peut
  pas rougir par malchance.

Chaque test hérite d'une assertion du socle (`e2e/fixtures.js`) : **aucune
erreur console ni exception non rattrapée** sur les écrans traversés. C'est
la ligne la plus rentable de la suite ; elle a déjà trouvé un compteur de
progression qui se désynchronisait après un mauvais placement.

Les parcours entrent dans un thème par un raccourci assumé (choisir la
catégorie par programme, puis cliquer comme un joueur — voir
`e2e/fixtures.js: openThemeCard`), à une exception près :
`navigation.spec.js` ne clique que de vrais éléments, du premier écran au
dernier.

Le socle neutralise trois choses, chacune pour une raison précise : le
service worker (il recharge la page en plein test et relaie des requêtes
hors de portée des interceptions), les appels `/api/*` (les fonctions
serverless ne tournent pas derrière le serveur de test) et le tutoriel (ses
bulles interceptent les clics). Par défaut, Playwright utilise le Chromium
qu'il télécharge lui-même ; `E2E_CHROMIUM_PATH` permet d'en désigner un
déjà installé (image de CI, poste hors ligne).

Un test instable est traité comme un bug, pas comme un aléa : aucune
nouvelle tentative en local, une seule en CI pour distinguer une régression
d'un incident d'infrastructure.

Le site statique (`index.html`, `js/`, `css/`, `data/`...) se sert tel quel ;
`vercel.json` déploie le dossier racine et détecte automatiquement les
fonctions serverless dans `api/`. Une CI GitHub Actions (`.github/workflows/ci.yml`)
lance `npm test` et `npm run build` sur chaque pull request.

### Tailwind CSS

Le CSS Tailwind est compilé à l'avance (`tailwind.config.js` +
`css/tailwind-input.css` → `css/tailwind.generated.css`, régénéré via
`npm run build:css` ou `npm run build`) plutôt que chargé depuis le Play
CDN (`cdn.tailwindcss.com`) : ce CDN est déconseillé en production par
Tailwind lui-même (compilation JIT à chaque chargement) et, pour une app
qui se veut utilisable hors-ligne, dépendait d'un accès réseau à un
domaine tiers à chaque lancement. `css/tailwind.generated.css` est
committé (comme `css/style.css`) : après une modification de classes
Tailwind dans `index.html`/`js/*.js` ou de `tailwind.config.js`, relancez
`npm run build:css` et committez le fichier généré. Les polices Inter et
Material Symbols sont pour la même raison auto-hébergées
(`css/fonts.css` + `assets/fonts/`) plutôt que chargées depuis
`fonts.googleapis.com`.

## Classements du jour (onglet « Défi du jour » de la ligue)

L'onglet « Défi du jour » de la fenêtre de la ligue (`js/league.js: renderLeagueDaily`) affiche ensemble les deux
classements du jour :

- **Quiz historique du jour** : score **vérifié** (le serveur rejoue la partie, `api/scores.js`,
  `api/leaderboard.js`).
- **Quiz géographique du jour** : score **déclaré**. Le serveur ne sait pas rejouer le Quiz des pays (neuf formes de
  question, cartes, saisie libre) : il se contente de borner le score (`api/_lib/geoDaily.js: sanitizeGeoDaily`) et de
  ne garder que le premier score du joueur chaque jour (table `geo_daily_scores`, un tirage commun donc sans langue).
  Le classement l'indique (« Score déclaré »). Mêmes routes, avec `kind: 'geo'` (POST `/api/scores`,
  GET `/api/leaderboard?kind=geo`) : le dossier `api/` compte déjà 12 fonctions, la limite du plan gratuit de Vercel.
  L'envoi se fait depuis l'écran de fin de la partie ou depuis l'onglet (`geoQuizSubmitDailyScore`).

Tests : `tests/geoDaily.test.js`, `e2e/classement-defi-du-jour.spec.js`.

## Défi hebdomadaire mixte (15 questions d'histoire, 15 de géographie)

Le Défi hebdomadaire n'est plus la frise de 30 événements. C'est une partie de **30 questions**, les mêmes pour tous (dans
une même langue), jouée dans l'écran du Quiz des pays (`js/modes/geoquiz.js`, forme `weekly`) :

- **15 d'histoire**, trois de chaque format : Quiz « événement → année », Quiz « année → événement », Avant / Après, Blitz
  (vrai ou faux) et L'intrus. Ce sont les modes qui se jouent par choix multiple. Les modes à saisie ou à geste (Fil du temps,
  Écart, Curseur, Remise en ordre) et Qui est-ce ? (portrait) ne sont pas repris.
- **15 de géographie** : 10 du Quiz des pays, 3 des Villes du monde (capitales), 2 de relief.

Le tirage (`js/geoWeeklyMixCore.js`, testé dans `tests/geoWeeklyMixCore.test.js`) a pour graine la semaine ISO. Le score est
**déclaré** et borné par le serveur (`api/_lib/geoDaily.js`), comme celui du Quiz géographique du jour : un seul score par
joueur, par semaine et par langue (table `weekly_mix_scores`, `kind: 'mix'` sur `/api/scores?period=weekly` et
`/api/leaderboard?period=weekly`). Classement dans l'onglet « Défi hebdo » de la ligue. Le jeu de la frise (`js/weekly.js`,
`api/_lib/weeklyChallenge.js`) n'est plus proposé ; son code et ses tables restent. La ligue (XP vérifié) ne compte plus le
Défi hebdomadaire.


## Défis : premier essai, fiche des joueurs, flamme de série

- **Seul le premier essai compte**, pour les quatre défis (quiz historique du jour, quiz géographique du jour, défi hebdomadaire
  mixte, ancienne frise hebdomadaire) : `on conflict do nothing` côté serveur, et le premier essai est **envoyé tout de suite** à
  la fin de la partie quand le joueur a déjà un pseudo (`js/daily.js`, `geoQuizAutoSubmit` dans `js/modes/geoquiz.js`) — il est
  donc verrouillé avant toute nouvelle tentative, même sur un autre appareil. À la fusion de deux appareils
  (`mergeFirstChallengeGames`, `mergeDailyAttempt` dans `js/storage.js`, `mergePlayerInto` dans `api/account.js`), c'est la
  partie la plus **ancienne** (`at` / `created_at`) qui reste, jamais la meilleure.
- **Quiz géographique du jour chronométré** : 20 s par question (`DAILY_TIMER` dans `js/geoQuizSessionCore.js`), bonus de vitesse
  de 0 à 100 points proportionnel au temps restant ; le tirage reste de 7 pays, 2 villes, 1 relief.
- **Fiche publique d'un joueur** (`openPublicProfile`, `js/playerProfile.js`) : niveau, **flamme de série** (jours joués d'affilée,
  à gauche du rond du niveau — aussi sur la fiche personnelle), pays, identifiant d'ami (si le joueur accepte les demandes),
  qualificatifs et records (appel à part : `GET /api/league?profile=<pid>`). Toutes les lignes des classements (ligue, national,
  mondial, trois classements des défis) portent ces champs (`api/_lib/publicProfile.js`) ; la série est déclarée par l'appareil
  (`/api/league` POST et progression synchronisée), colonnes `players.streak` / `players.streak_date`, et n'est affichée que
  tant que le dernier jour joué est aujourd'hui ou hier. `isMe` vient du serveur : la ligne du joueur est en évidence avec
  « (vous) » et son nom ouvre sa fiche complète, jamais « Demander en ami ».
- **Équipe sur la fiche d'un joueur** : `GET /api/league?profile=<pid>` renvoie aussi son équipe (celle qu'il dirige, sinon la
  sienne), **seulement si elle est visible dans la recherche** (`listed`) — une équipe privée ne se retrouve que par son
  identifiant. Le bouton « Voir l'équipe » ouvre sa fiche (`openTeamView`, `js/app/team-social.js`) : écusson, description écrite
  par le chef, mots-clés, pays, langue, membres, et, pour qui n'en a pas déjà une, un champ prénom et « Rejoindre l'équipe ».

## Jours de repos de la série (flamme qui ne s'éteint pas)

Un **jour de repos** n'est ni joué ni manqué : la série ne grandit pas ce jour-là, mais elle ne casse pas, et son bonus d'XP reste.
La règle est la même pour tous ; chaque joueur déclare lui-même ses jours (Réglages → « Jours de repos de ta série ») :

- **un ou deux jours fixes par semaine** ;
- **le préréglage « calendrier juif »** (Diaspora ou Israël) : les samedis et les jours de **Yom Tov** (deux jours en diaspora, un en
  Israël ; `isYomTovDay` dans `js/storage.js`, d'après `js/hebrewCalendarCore.js`) — rien à faire le jour même ;
- **un congé exceptionnel**, déclaré à l'avance (jamais dans le passé) : **trois jours au plus sur toute période de 30 jours**.

Les réglages gardent leur historique (une version par changement) : un changement ne vaut que pour les jours à venir, on ne rattrape
pas un jour déjà manqué. Logique pure et testée : `js/streakCore.js` (`isRestDay`, `checkLeave`, `gapCovered`, `mergeRest`),
`tests/streakRest.test.js`. Clé synchronisée avec le compte : `STREAK_REST_KEY`. `getStreakCount` et `streakRecordToday` comptent la
flamme comme vivante quand tous les jours sautés sont des jours de repos. La fiche publique (flamme) reste inchangée ; le serveur
reçoit le nombre de jours de repos qui suivent le dernier jour joué (`players.streak_grace`) pour ne pas éteindre la flamme d'un joueur
en repos. Pas de rappel « série en danger » un jour de repos ; la carte des 7 jours montre ces jours en pointillés.

## Widgets de l'iPhone et de l'iPad (WidgetKit)

Une extension WidgetKit, `ios/App/HistoriAxeWidgets` (Swift, SwiftUI), pour iOS 17 et suivants (l'app reste compatible avec iOS 15 ;
sur iOS 15 et 16, les widgets n'apparaissent simplement pas). Les couleurs sont celles de l'app (bleu nuit `#001a4b`, or `#d4a017`) ;
en mode teinté ou transparent et sur l'écran verrouillé, iOS retire le fond et l'or devient la couleur d'accent.

- **« Ce jour-là » (H1)** : petit, moyen, grand, écran verrouillé (une ligne, rectangle). Les données sont celles de l'app,
  `assets/onthisday/fr.json`, **embarquées dans le widget** (le projet Xcode renvoie au fichier, sans copie) : le widget n'a pas besoin
  que l'app ait été ouverte. Le bouton ▸ (iOS 17, sans ouvrir l'app) fait défiler les faits du jour ; dans le moyen, la ligne
  « Aussi : … » change toutes les quatre heures.
- **« Série et Défi du jour » (H2)** : petit, moyen, écran verrouillé (rond, rectangle, une ligne). L'app dépose l'état de la série et
  du Défi (`js/widgetData.js`, testé) dans l'App Group `group.com.historiaxe.app` par le plugin natif `WidgetBridge`
  (`ios/App/App/WidgetBridgePlugin.swift`, enregistré par `MainViewController.swift`), à l'ouverture, au retour au premier plan et après
  chaque partie ; le widget en déduit seul l'état du jour (jours de repos compris) et le temps avant le prochain Défi (5 h UTC).
- **« Citation du jour » (H4)** : petit, moyen, grand, écran verrouillé. Le dossier `assets/citations` est embarqué tel quel ; la citation
  change à minuit (37 places plus loin dans le recueil chaque jour).
- **« Avant ou après ? » (H3)** : moyen, grand ; deux événements, on touche le plus ancien (bouton dans le widget, iOS 17), la réponse et le
  score s'affichent, puis « Suivante ». 40 paires par jour, tirées par l'app d'après la date (`buildPairs`) ; la place et le score sont
  gardés par le widget (`PairWidget.swift`, `PairState`).
- **« Portrait du jour » (H5)** : petit, moyen, grand ; le visage de « Qui est-ce ? » du jour, les quatre noms proposés tant qu'on n'a pas
  répondu dans l'app, puis le nom et le résultat. L'image est copiée dans l'App Group par `WidgetBridge.setImage`.
- **« À réviser » (H6)** : petit, écran verrouillé ; les révisions dues (répétition espacée) et celles de demain. L'app envoie les
  échéances groupées par jour (`revisionsOf`) : le compte monte seul à minuit.
- **Toucher un widget** ouvre `historiaxe://widget/<écran>` : `onthisday`, `daily` (lance le Défi), `today`, `citation/<id>`, `portrait`,
  `revision`.
  `js/widgetLinks.js` ouvre l'écran une fois l'accueil affiché (jamais au milieu d'une partie). Le lien arrive par deux chemins : le
  chemin natif (`SceneDelegate` dans `AppDelegate.swift` le garde dans `WidgetBridge`, la page le reprend avec `takeRoute` sur
  l'événement `axewidgetroute`) et le plugin App (`appUrlOpen`) ; l'écran ne s'ouvre qu'une fois.

Première compilation dans Xcode : choisir l'équipe de signature de la cible **HistoriAxeWidgets** si Xcode la demande. La capacité
**App Groups** (`group.com.historiaxe.app`) est dans `App/App.entitlements` et `HistoriAxeWidgets/HistoriAxeWidgets.entitlements` ; la
signature automatique l'enregistre auprès d'Apple. La version et le
numéro de build de l'extension (`MARKETING_VERSION`, `CURRENT_PROJECT_VERSION`) doivent rester **ceux de l'app** : les changer pour les
deux cibles à chaque publication.
