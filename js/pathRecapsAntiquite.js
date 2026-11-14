// =========================================================================
// === LES LEÇONS DE FIN DE NIVEAU — Monde 0, Préhistoire, Orient, Grèce, Rome ===
// =========================================================================
// Format et règles d'écriture : voir l'en-tête de js/pathRecaps.js. **À relire par un enseignant.**

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.PathRecapsAntiquite = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    return {
        // --- Monde 0 · Le temps des historiens ----------------------------------------------------
        'monde0-1': {
            text: "Placer un événement sur une frise, c'est d'abord le situer par rapport aux autres : avant, après, tout près, très loin. La frise est l'outil de base de l'historien : une ligne orientée du passé vers le présent, graduée en années, où l'écart entre deux repères se voit d'un coup d'œil. Avant de retenir des dates, on apprend à raisonner sur l'ordre et sur la durée.",
            keys: ["Une frise se lit du plus ancien au plus récent.", "Comparer deux événements (avant / après) est déjà un raisonnement d'historien.", "L'écart entre deux dates compte autant que les dates elles-mêmes."]
        },
        'monde0-2': {
            text: "Notre calendrier compte les années depuis une origine : la naissance de Jésus, telle que le moine Denys le Petit la calcule vers 525. Il ne connaît pas le zéro : l'an 1 av. J.-C. est suivi de l'an 1 apr. J.-C. Avant J.-C., on compte à rebours : plus le nombre est grand, plus la date est ancienne. De là vient le piège des calculs d'écart, où il faut retirer une année quand on franchit l'an 1.",
            keys: ["Il n'y a pas d'an 0 : on passe de 1 av. J.-C. à 1 apr. J.-C.", "Avant J.-C., plus le nombre est grand, plus c'est ancien.", "« Avant notre ère » désigne les mêmes années, sans référence religieuse."]
        },
        'monde0-3': {
            text: "Chaque société choisit son « an 1 » : la naissance de Jésus pour les chrétiens, l'Hégire (le départ de Mahomet vers Médine, en 622) pour les musulmans, la création du monde (3761 av. J.-C.) pour la tradition juive, le début de la République en 1792 pour le calendrier révolutionnaire. Une même année porte donc plusieurs numéros. Et le calendrier lui-même a une histoire : le calendrier julien retardait sur le Soleil, d'où la réforme de Grégoire XIII en 1582, adoptée à des dates très différentes selon les pays.",
            keys: ["Une ère part d'un « an 1 » choisi par une société.", "La réforme grégorienne (1582) corrige le calendrier de Jules César ; la Russie ne l'adopte qu'en 1918.", "Dater, c'est déjà prendre parti : le calendrier n'est pas neutre."]
        },
        'monde0-4': {
            text: "Trois façons de compter l'année : le calendrier solaire suit la Terre autour du Soleil (365 jours et un quart), le calendrier lunaire compte douze lunaisons (354 ou 355 jours), et le calendrier luni-solaire ajoute de temps en temps un mois pour garder les fêtes dans leur saison. Du coup, le Nouvel An tombe à des dates différentes selon les cultures, et le ramadan traverse toutes les saisons en trente-trois ans. Derrière, deux manières de penser le temps : le temps cyclique, celui des saisons et des fêtes qui reviennent, et le temps linéaire, qui avance sans retour, comme la Bible puis les Lumières l'ont pensé.",
            keys: ["Solaire, lunaire, luni-solaire : trois logiques de calendrier.", "Le Nouvel An n'a pas la même date d'une culture à l'autre.", "Temps cyclique (les fêtes) et temps linéaire (l'histoire) coexistent dans une même société."]
        },
        'monde0-5': {
            text: "Un siècle se compte en chiffres romains et part de l'année « 01 » : le XIXe siècle va de 1801 à 1900. On prend donc les centaines et on ajoute un. Une année en « 00 » est la dernière de son siècle, ce qui explique que le XXIe siècle et le IIIe millénaire aient commencé en 2001. Avant J.-C. la règle est la même, mais à rebours : le Ier siècle av. J.-C. va de 100 à 1 av. J.-C. Ce découpage est mathématique : pratique, mais indifférent aux événements.",
            keys: ["Siècle = centaines + 1 : 1789 est dans le XVIIIe siècle.", "Une année en « 00 » termine un siècle (1900, 2000).", "Le XXIe siècle commence le 1er janvier 2001."]
        },
        'monde0-6': {
            text: "Nommer une période, c'est déjà l'interpréter. Les chrononymes décrivent ce qui la caractérise : « Trente Glorieuses » est une expression forgée après coup par Jean Fourastié, « Belle Époque » est un regard rétrospectif, « Moyen Âge » est un nom donné par ceux qui voyaient dans cette époque un entre-deux. Fernand Braudel distingue aussi trois échelles du temps : l'événement (rapide), la conjoncture (les cycles) et la longue durée (les structures qui changent à peine). Le même fait ne se raconte pas à la même échelle selon la question posée.",
            keys: ["Un nom de période porte un jugement, souvent après coup.", "Braudel : événement, conjoncture, longue durée.", "Choisir l'échelle du temps, c'est choisir une question."]
        },
        'monde0-7': {
            text: "Où commence une période ? Cela dépend du critère choisi. L'écriture sépare la Préhistoire de l'Histoire ; la chute de Rome en 476 sépare l'Antiquité du Moyen Âge pour l'Occident, mais pas à Constantinople ; le baptême de Clovis (vers 496) propose une autre borne ; 1453 (chute de Constantinople) ou 1492 (Colomb) ouvrent l'époque moderne ; 1789 ouvre l'époque contemporaine. Jacques Le Goff va jusqu'à se demander s'il faut vraiment découper l'histoire en tranches : périodiser est un outil, pas une vérité.",
            keys: ["Une borne dépend d'un critère (politique, religieux, économique…).", "Plusieurs dates peuvent servir de borne pour une même période (476 / 496, 1453 / 1492).", "Périodiser est un choix de l'historien : il se discute."]
        },
        'monde0-boss': {
            text: "Le Monde 0 a servi à apprendre à lire le temps. Il se compte à partir d'une origine choisie (et sans an 0 entre 1 av. et 1 apr. J.-C.) ; les calendriers suivent le Soleil, la Lune, ou les deux, et les sociétés mêlent temps cyclique et temps linéaire ; les siècles se comptent en chiffres romains et commencent en « 01 » ; les périodes ont des noms qui interprètent ; leurs bornes sont des choix, qui changent selon le pays et le critère. Ces outils serviront à chaque monde suivant.",
            keys: ["Compter : ères, an 0, calendriers.", "Découper : siècles, millénaires, périodes et leurs bornes.", "Nommer et borner sont des choix, pas des évidences."]
        },

        // --- La Préhistoire ------------------------------------------------------------------------
        'prehistoire-1': {
            text: "C'est le temps le plus long : plus de trois millions d'années, de la taille des premiers outils de pierre aux derniers chasseurs-cueilleurs de la glaciation. Les genres humains se succèdent en Afrique (Homo habilis, Homo erectus), puis gagnent l'Eurasie ; ils apprennent à tailler la pierre et, au fil de centaines de milliers d'années, à maîtriser le feu, qui permet de cuire, de se chauffer et de se protéger. Homo sapiens apparaît en Afrique il y a environ trois cent mille ans, et rencontre Néandertal en Europe. La Préhistoire n'a pas d'écriture : on la connaît par les outils, les ossements et les traces.",
            keys: ["Les dates préhistoriques sont des ordres de grandeur, pas des années exactes.", "Les outils de pierre, puis la maîtrise du feu, transforment la vie quotidienne.", "La Préhistoire s'arrête avec l'écriture, pas avec une date unique selon les régions."]
        },
        'prehistoire-2': {
            text: "Entre 40 000 et 9 600 av. J.-C., Homo sapiens occupe toute l'Europe et fait naître l'art : peintures des grottes (Chauvet, Lascaux), statuettes, gravures, parures. Les groupes sont encore nomades, vivent de la chasse et de la cueillette, et affrontent la dernière glaciation. Vers 10 000 ans av. J.-C., le climat se réchauffe : les glaciers reculent, les grands troupeaux se déplacent, les modes de vie changent. L'art n'est donc pas un luxe de civilisations tardives : il existe bien avant les villes et l'écriture.",
            keys: ["L'art pariétal montre que ces sociétés pensaient et symbolisaient.", "Le mode de vie reste nomade : chasse et cueillette.", "Le réchauffement vers 10 000 av. J.-C. ouvre une nouvelle époque."]
        },
        'prehistoire-3': {
            text: "C'est la révolution du Néolithique : après la fin de la glaciation, des groupes domestiquent les plantes (blé, orge) et les animaux (mouton, chèvre, bœuf) au Proche-Orient, puis partout. On cultive, on stocke, on se fixe : naissent les premiers villages, la poterie, les outils polis et plus tard les monuments mégalithiques. Vers 3300 av. J.-C., la métallurgie progresse et l'écriture apparaît en Mésopotamie : la Préhistoire laisse la place à l'Histoire. Le même passage se fait bien plus tard ailleurs : une frontière se déplace selon les régions.",
            keys: ["Agriculture et élevage permettent de se fixer : c'est la révolution néolithique.", "Villages, poterie, mégalithes : des sociétés plus nombreuses et plus organisées.", "L'écriture marque la fin de la Préhistoire (vers 3300 av. J.-C. en Mésopotamie)."]
        },
        'prehistoire-boss': {
            text: "La Préhistoire se raconte en trois grandes étapes. D'abord, les premiers outils et la maîtrise du feu ; puis l'art et l'expansion d'Homo sapiens chez des groupes de chasseurs-cueilleurs nomades ; enfin la sédentarisation et l'agriculture du Néolithique, qui préparent les villes et l'écriture. Entre ces étapes, les durées se resserrent de plus en plus : des millions d'années, puis des dizaines de milliers, puis quelques millénaires. Cette accélération se poursuivra tout au long du Chemin.",
            keys: ["Des outils au feu, de l'art aux villages : trois étapes.", "Le rythme du changement s'accélère à chaque étape.", "L'écriture ouvre l'Histoire : les sources changent de nature."]
        },

        // --- L'Égypte et l'Orient ancien -----------------------------------------------------------
        'orient-1': {
            text: "Vers 3300 av. J.-C., les premières écritures apparaissent : l'écriture cunéiforme en Mésopotamie (cités d'Uruk, de Sumer), les hiéroglyphes en Égypte. Elles servent d'abord à compter et à administrer. Un peu plus tard, vers 3100, le roi Narmer unit la Haute et la Basse-Égypte : naît le premier grand État du monde. Pharaon est à la fois roi et dieu vivant. L'Histoire commence avec l'écriture, mais aussi avec le pouvoir qui s'organise.",
            keys: ["Écriture et État naissent ensemble, au bord du Nil, du Tigre et de l'Euphrate.", "Le pharaon réunit pouvoir politique et pouvoir divin.", "L'écriture sert d'abord à administrer, avant de raconter."]
        },
        'orient-2': {
            text: "L'Ancien Empire égyptien est l'âge des pyramides : le pharaon Djéser fait élever la première, à degrés, puis Khéops, Khéphren et Mykérinos celles de Gizeh. Elles montrent la puissance d'un État capable de mobiliser des milliers d'hommes et de croire à la vie après la mort. En Mésopotamie, des rois comme Sargon d'Akkad bâtissent le premier empire en unissant les cités. Les deux régions ont des cultures voisines mais des États très différents : roi-dieu en Égypte, roi serviteur des dieux en Mésopotamie.",
            keys: ["Les pyramides sont des tombeaux de pharaons et le signe d'un État puissant.", "La Mésopotamie voit naître les premiers empires (Akkad).", "Le pouvoir change de visage entre le Nil et la Mésopotamie."]
        },
        'orient-3': {
            text: "Vers 1800 av. J.-C., Babylone s'impose en Mésopotamie : son roi Hammurabi fait graver un code de lois qui fixe les peines et affirme que le roi protège les faibles. C'est aussi l'époque de l'épopée de Gilgamesh, un des plus anciens récits de l'humanité, qui interroge la mort. En Égypte, le Moyen Empire est suivi d'une période de troubles, durant laquelle des envahisseurs, les Hyksos, s'installent dans le Delta. Les lois écrites, la littérature et la réflexion sur la mort naissent ici.",
            keys: ["Le code d'Hammurabi : l'un des premiers codes de lois écrites.", "L'épopée de Gilgamesh : un des plus anciens récits littéraires.", "Les Hyksos : l'Égypte peut être envahie et divisée."]
        },
        'orient-4': {
            text: "Le Nouvel Empire est l'Égypte conquérante : des pharaons comme Thoutmosis III étendent le royaume vers la Syrie, et Hatchepsout, une femme, règne comme pharaon. Akhenaton rompt avec la tradition en imposant le culte d'un dieu unique, le disque solaire Aton, avant que son fils Toutânkhamon ne rétablisse les anciens dieux. Son tombeau, intact, a été retrouvé en 1922. Cette période montre à quel point la religion est un instrument de pouvoir.",
            keys: ["Le Nouvel Empire est la grande époque de la puissance égyptienne.", "Akhenaton tente d'imposer un culte quasi monothéiste, sans lendemain.", "Le tombeau de Toutânkhamon, découvert en 1922, révèle la richesse des pharaons."]
        },
        'orient-5': {
            text: "Ramsès II règne plus de soixante ans et affronte les Hittites à Qadesh (vers 1274) : l'Égypte et les Hittites concluent ensuite le plus ancien traité de paix connu. Autour de 1200 av. J.-C., un effondrement général frappe l'Orient : des peuples venus de la mer, des migrations et des crises font tomber des royaumes. C'est dans ce monde bouleversé que s'installent, sur la côte du Proche-Orient, des peuples comme les Philistins et que la Bible place le temps des Juges en Canaan.",
            keys: ["Ramsès II et les Hittites : une grande bataille, puis un traité de paix.", "Vers 1200 av. J.-C., une série de crises fait s'effondrer plusieurs royaumes de l'Orient.", "Le temps des Juges est un récit biblique, à replacer dans ce monde bouleversé."]
        },
        'orient-6': {
            text: "Après le chaos de l'âge du bronze, de nouveaux royaumes apparaissent. Selon la Bible, David fait de Jérusalem sa capitale vers 1000 av. J.-C. et Salomon y bâtit le premier Temple ; à sa mort, le royaume se divise en deux, Israël au nord et Juda au sud. Sur la côte, les Phéniciens, marins et commerçants, diffusent leur alphabet et fondent des comptoirs, dont Carthage, traditionnellement en 814. L'alphabet et la mer relient désormais l'Orient à la Méditerranée.",
            keys: ["David, Jérusalem, Salomon et le Temple : le royaume d'Israël s'organise.", "Les Phéniciens diffusent l'alphabet et fondent Carthage.", "La Méditerranée devient un espace d'échanges entre Orient et Occident."]
        },
        'orient-boss': {
            text: "Entre 3300 et 800 av. J.-C., le Nil, le Tigre et l'Euphrate ont inventé tout ce qui fait une civilisation : l'écriture, l'État, les lois, les grands monuments et les religions organisées. L'Égypte est un royaume stable, centré sur le pharaon-dieu et son Nil ; la Mésopotamie, un espace de cités et d'empires qui se succèdent. Vers 1200 av. J.-C., une crise brutale rebat les cartes, et de nouveaux peuples apparaissent : Hébreux, Phéniciens. Les Grecs et les Romains hériteront de ces savoirs.",
            keys: ["Écriture, lois, monuments, religion : les bases d'une civilisation.", "L'Égypte (stabilité du Nil) et la Mésopotamie (cités et empires) suivent des chemins différents.", "La crise de 1200 av. J.-C. ouvre un nouveau monde."]
        },

        // --- La Grèce antique ----------------------------------------------------------------------
        'grece-1': {
            text: "Entre le VIIIe et le VIe siècle av. J.-C., les Grecs vivent dans des cités indépendantes, les poleis, qui partagent la même langue, les mêmes dieux et des jeux communs à Olympie (776 av. J.-C. pour les premiers). Les poèmes d'Homère, l'Iliade et l'Odyssée, forment leur culture commune. Trop nombreux sur des terres pauvres, ils partent fonder des colonies autour de la Méditerranée et de la mer Noire : Marseille est fondée vers 600. Les Grecs se sentent un peuple, sans former un État.",
            keys: ["La cité (polis) est le cadre politique de la Grèce.", "Langue, dieux, jeux et Homère unissent les Grecs sans les réunir en un État.", "La colonisation étend le monde grec jusqu'à Marseille."]
        },
        'grece-2': {
            text: "À Athènes, la cité cherche à apaiser ses conflits entre riches et pauvres. Vers 594, Solon abolit la servitude pour dettes et ouvre la vie politique selon la richesse. Après la tyrannie de Pisistrate et de ses fils, Clisthène réorganise la cité en 508 et pose les bases de la démocratie : les citoyens votent à l'assemblée, et l'ostracisme permet d'écarter un homme trop puissant. Dans le même temps, les philosophes d'Ionie cherchent à expliquer le monde par la raison. Athènes invente la démocratie, mais réservée aux citoyens hommes.",
            keys: ["Solon : abolition de la servitude pour dettes (vers 594 av. J.-C.).", "Clisthène : les débuts de la démocratie athénienne (508 av. J.-C.).", "La démocratie grecque est réservée aux citoyens : ni femmes, ni esclaves, ni étrangers."]
        },
        'grece-3': {
            text: "L'Empire perse, le plus vaste du monde, veut soumettre les cités grecques d'Ionie, qui se révoltent en 499. Les Perses de Darius sont battus à Marathon en 490 ; dix ans plus tard, Xerxès envahit la Grèce : les Spartiates tiennent aux Thermopyles, la flotte grecque l'emporte à Salamine (480), puis les Grecs achèvent la victoire à Platées en 479. Athènes prend la tête d'une alliance, la ligue de Délos. La victoire sur les Perses donne aux Grecs confiance en eux et ouvre l'âge classique, mais aussi la domination d'Athènes sur ses alliés.",
            keys: ["Marathon (490) et Salamine (480) sont des victoires grecques sur les Perses.", "Sparte et Athènes s'unissent contre le danger commun.", "Athènes sort de la guerre à la tête d'une ligue, bientôt un empire."]
        },
        'grece-4': {
            text: "Sous Périclès, élu stratège presque chaque année, Athènes est à son apogée. La démocratie s'élargit : les citoyens pauvres sont rémunérés pour siéger. La ligue de Délos devient un empire dont le trésor finance la reconstruction de l'Acropole : le Parthénon, œuvre de Phidias, est consacré à Athéna. Théâtre, sculpture, architecture, histoire (Hérodote) : l'« âge de Périclès » est le siècle d'or de la culture grecque. Mais cette puissance inquiète Sparte et les autres cités.",
            keys: ["Périclès : démocratie et impérialisme vont de pair.", "Le Parthénon : le symbole de la puissance d'Athènes et de son art.", "La rivalité avec Sparte prépare la guerre."]
        },
        'grece-5': {
            text: "En 431, Athènes et Sparte s'affrontent dans la guerre du Péloponnèse, qui va durer près de trente ans. Athènes domine la mer, Sparte la terre. Une épidémie de peste frappe Athènes assiégée en 430-429 et tue Périclès. L'historien Thucydide, témoin de la guerre, en fait un récit rigoureux. Après une paix fragile (421), les Athéniens, enhardis, envoient en 415 une grande expédition en Sicile. C'est le début de leur chute.",
            keys: ["La guerre du Péloponnèse (431-404) oppose Athènes et Sparte.", "La peste (430-429) affaiblit Athènes et emporte Périclès.", "Thucydide invente une histoire fondée sur l'enquête."]
        },
        'grece-6': {
            text: "L'expédition de Sicile (415-413) tourne au désastre : la flotte et l'armée athéniennes sont détruites. Sparte, aidée par l'argent perse, finit par anéantir la flotte d'Athènes à Aigos Potamos (405) puis affame la cité, qui capitule en 404. Elle détruit les Longs Murs et un régime oligarchique, les Trente Tyrans, s'installe brièvement. La démocratie est rétablie en 403. Athènes ne retrouvera pas sa puissance d'avant, mais elle reste un centre intellectuel et le procès de Socrate, en 399, en est le signe.",
            keys: ["La défaite d'Athènes (404) met fin à son empire.", "Les Trente Tyrans : une oligarchie brutale, vite renversée.", "Le procès de Socrate (399) montre les tensions de la démocratie rétablie."]
        },
        'grece-7': {
            text: "Condamné à mort en 399 pour impiété et corruption de la jeunesse, Socrate boit la ciguë. Son disciple Platon fonde l'Académie vers 387 et écrit des dialogues où Socrate cherche la vérité par le questionnement. Aristote, élève de Platon, entre à l'Académie en 367 avant de fonder son propre Lycée. Pendant ce temps, les cités grecques se déchirent : Sparte, puis Thèbes (Leuctres, 371), tentent de dominer la Grèce sans y parvenir. La philosophie progresse alors que la politique s'épuise.",
            keys: ["Socrate, Platon, Aristote : la philosophie grecque cherche à comprendre par la raison.", "Les écoles (Académie, Lycée) enseignent et transmettent.", "Les cités s'épuisent en luttes d'hégémonie."]
        },
        'grece-8': {
            text: "Au nord, la Macédoine devient une puissance militaire sous Philippe II, qui bat les cités grecques coalisées à Chéronée en 338 et impose son hégémonie. Son fils Alexandre, élève d'Aristote, monte sur le trône en 336 et conquiert l'Empire perse en dix ans : Granique, Issos, Gaugamèles, jusqu'à l'Inde. Il meurt à Babylone en 323 ; Aristote et Démosthène disparaissent en 322. Les conquêtes d'Alexandre répandent la culture grecque en Orient : c'est le début de la période hellénistique.",
            keys: ["Philippe II unifie la Grèce sous la domination macédonienne (Chéronée, 338).", "Alexandre conquiert l'Empire perse en une dizaine d'années.", "L'hellénisme étend la culture grecque de l'Égypte à l'Inde."]
        },
        'grece-boss': {
            text: "En cinq siècles, la Grèce passe de cités rivales à un monde entier hellénisé. Les poleis inventent la démocratie (Solon, Clisthène, Périclès), vainquent les Perses, puis se déchirent entre Athènes et Sparte. Elles donnent à l'Occident la philosophie, le théâtre, l'histoire et l'architecture du Parthénon. La Macédoine met fin à leur indépendance, mais Alexandre diffuse leur culture jusqu'en Inde. Les Romains, à leur tour, en seront les héritiers.",
            keys: ["Polis, démocratie, philosophie : l'héritage politique et intellectuel de la Grèce.", "Guerres médiques, guerre du Péloponnèse : deux guerres qui façonnent le Ve siècle av. J.-C.", "Alexandre : de la cité à l'empire, puis à la civilisation hellénistique."]
        },

        // --- Rome, naissance d'un empire -----------------------------------------------------------
        'rome1-1': {
            text: "Selon la légende, Rome est fondée par Romulus en 753 av. J.-C. ; elle est d'abord gouvernée par des rois, dont les derniers sont des Étrusques, un peuple plus avancé qui lui apprend l'urbanisme et l'écriture. Le roi Tarquin le Superbe est chassé en 509 : les Romains jurent de ne plus jamais être gouvernés par un roi. Les débuts de Rome mêlent légende et histoire : les archéologues confirment un village, pas la date précise.",
            keys: ["La fondation de Rome (753) est une légende, pas une date prouvée.", "Les Étrusques influencent fortement la Rome des rois.", "En 509, les Romains chassent le dernier roi."]
        },
        'rome1-2': {
            text: "Rome devient une république : deux consuls élus pour un an, un Sénat de grandes familles, des magistrats. Mais les plébéiens, exclus du pouvoir, obtiennent par la grève des droits : des tribuns de la plèbe qui les protègent (494), puis la loi des Douze Tables (vers 450), la première loi écrite. Le conflit entre patriciens et plébéiens est le moteur de la vie politique romaine, et il fait progresser le droit. La République est à la fois aristocratique et soucieuse de lois.",
            keys: ["La République : consuls, Sénat, magistrats élus.", "Les plébéiens arrachent des droits aux patriciens (tribuns, Douze Tables).", "La loi écrite protège chacun de l'arbitraire."]
        },
        'rome1-3': {
            text: "Rome grandit pendant des siècles de guerres contre ses voisins. Elle subit un grave revers vers 390, quand les Gaulois prennent la ville, puis elle se relève et bat les Samnites, les Latins et enfin Pyrrhus, roi d'Épire, venu au secours des Grecs d'Italie. En 264, elle domine toute l'Italie du Sud grâce à un système d'alliances et à un réseau de routes. L'armée de citoyens-soldats, les alliances et les colonies sont la clé de sa puissance.",
            keys: ["Le sac de Rome par les Gaulois (vers 390) est un traumatisme fondateur.", "Rome conquiert l'Italie par la guerre et par les alliances.", "En 264, elle est la première puissance d'Italie et s'apprête à affronter Carthage."]
        },
        'rome1-4': {
            text: "Rome et Carthage, la grande puissance maritime du Maghreb, se disputent la Méditerranée occidentale dans trois guerres, dites puniques. La première (264-241) donne à Rome la Sicile et une flotte. Dans la deuxième (218-201), Hannibal traverse les Alpes et écrase les Romains à Cannes (216) ; mais Scipion, porté en Afrique, le bat à Zama (202). Rome écrase ensuite la Macédoine (Pydna, 168) et domine la Méditerranée. Aucune cité du monde ne peut plus lui résister.",
            keys: ["Trois guerres puniques opposent Rome à Carthage.", "Hannibal remporte des batailles, Rome remporte la guerre (Zama, 202).", "Vers 168 av. J.-C., Rome est la puissance dominante de la Méditerranée."]
        },
        'rome1-5': {
            text: "En 146, Rome détruit Carthage et Corinthe : elle ne tolère plus de rival. Mais la conquête a un coût : les paysans-soldats, ruinés, abandonnent la terre aux grands domaines cultivés par des esclaves. Les frères Gracques tentent une réforme agraire (133 et 123) et sont tués. Marius ouvre l'armée aux pauvres, qui deviennent fidèles à leur général plus qu'à la cité. La République est menacée par ce qui l'a fait grandir : la guerre et la richesse.",
            keys: ["146 av. J.-C. : Carthage et Corinthe détruites, Rome sans rival.", "Les inégalités et l'esclavage ébranlent la société romaine.", "Les Gracques échouent : la violence entre dans la vie politique."]
        },
        'rome1-6': {
            text: "Le Ier siècle av. J.-C. est celui des généraux : Sylla prend la ville et se fait dictateur, Spartacus mène une révolte d'esclaves (73-71), Pompée triomphe en Orient. César, après le triumvirat avec Pompée et Crassus, conquiert la Gaule (58-52) et bat Vercingétorix à Alésia ; en 49, il franchit le Rubicon et fait la guerre à Pompée. Ses victoires lui donnent un pouvoir immense. La République s'effondre dans les guerres civiles.",
            keys: ["Les chefs militaires deviennent plus puissants que les institutions.", "La guerre des Gaules (58-52) fait de César un chef victorieux.", "Franchir le Rubicon (49), c'est entrer en guerre contre la République."]
        },
        'rome1-7': {
            text: "César, dictateur à vie, est assassiné aux ides de mars 44 par des sénateurs qui veulent sauver la République. Mais la guerre civile reprend : Octave, son fils adoptif, s'allie à Antoine puis le bat avec Cléopâtre à Actium en 31. L'Égypte devient une province romaine. Octave reçoit en 27 le titre d'Auguste et reste en fait le seul maître, tout en préservant les apparences de la République. Un régime nouveau commence : l'Empire.",
            keys: ["L'assassinat de César (44) ne sauve pas la République.", "Actium (31) : Octave seul maître de la Méditerranée.", "En 27, le titre d'Auguste fonde le Principat."]
        },
        'rome1-boss': {
            text: "En sept siècles, Rome passe d'un village du Latium à la maîtresse de la Méditerranée. Elle devient république en chassant ses rois, grandit par la guerre et les alliances, vainc Carthage, puis conquiert la Grèce et la Gaule. Mais cette victoire déséquilibre la République : inégalités, armées dévouées à leur chef, guerres civiles. Elle finit par faire place à l'Empire d'Auguste, qui conserve les formes anciennes tout en concentrant le pouvoir.",
            keys: ["Royauté, République, Empire : trois régimes en sept siècles.", "Les guerres puniques font de Rome une puissance méditerranéenne.", "La conquête fragilise la République et prépare l'Empire."]
        },

        // --- Rome, la fin d'un empire --------------------------------------------------------------
        'rome2-1': {
            text: "Auguste établit le Principat : il garde les institutions de la République, mais concentre l'armée, la religion et l'administration. Il offre la paix (la « paix romaine »), une monnaie, des routes et des provinces mieux gouvernées. Ses successeurs, la dynastie julio-claudienne, de Tibère à Néron, sont plus inégaux. Sous Tibère, en Judée, Jésus est crucifié vers l'an 30 : un événement alors discret, qui va changer le monde. L'Empire est d'abord un régime de paix et de prospérité.",
            keys: ["Auguste fonde un régime durable en gardant les apparences de la République.", "La paix romaine favorise les échanges, les routes et les villes.", "Le christianisme naît en Judée, province romaine, sous le règne de Tibère."]
        },
        'rome2-2': {
            text: "En 64, un incendie ravage Rome ; Néron en accuse les chrétiens et les persécute. Mort en 68, il laisse l'Empire dans le chaos : quatre empereurs se succèdent en un an. Vespasien rétablit l'ordre et fonde la dynastie des Flaviens, qui construit le Colisée. Son fils Titus prend Jérusalem et détruit le Temple en 70 ; l'éruption du Vésuve ensevelit Pompéi en 79. Sous Trajan, l'Empire poursuit ses conquêtes, jusqu'en Dacie.",
            keys: ["Néron et l'incendie de Rome (64) : les premières persécutions de chrétiens.", "Les Flaviens rétablissent l'ordre : Colisée, Temple de Jérusalem détruit (70).", "Pompéi (79) : la vie quotidienne d'une ville romaine figée par le Vésuve."]
        },
        'rome2-3': {
            text: "Le IIe siècle est l'apogée : l'Empire atteint sa plus grande extension sous Trajan (117), puis Hadrien le fortifie (le mur d'Hadrien en Bretagne), embellit Rome (Panthéon) et voyage dans les provinces. Les « bons empereurs », choisis par adoption, assurent la prospérité. Marc Aurèle, empereur-philosophe stoïcien, doit pourtant mener des guerres sur le Danube et affronter une épidémie de peste. Avec son fils Commode, l'adoption cède la place à l'hérédité, et l'ère de stabilité se referme.",
            keys: ["Trajan, Hadrien, Marc Aurèle : le siècle des « bons empereurs ».", "L'Empire atteint sa plus grande étendue en 117.", "Les premières menaces apparaissent aux frontières."]
        },
        'rome2-4': {
            text: "En 212, Caracalla accorde la citoyenneté romaine à tous les hommes libres de l'Empire : Rome est désormais partout. Mais, à partir de 235, l'Empire entre dans l'anarchie militaire : une cinquantaine d'années de guerres civiles où les empereurs-soldats se succèdent, pendant que Germains et Perses attaquent les frontières (l'empereur Valérien est capturé en 260). Des morceaux de l'Empire se détachent un temps. La crise est politique, militaire, économique, et elle va transformer Rome.",
            keys: ["212 : l'édit de Caracalla étend la citoyenneté à tous les hommes libres.", "Le IIIe siècle est une crise : guerres civiles, invasions, inflation.", "L'Empire tient, mais sera profondément réorganisé."]
        },
        'rome2-5': {
            text: "Dioclétien rétablit l'ordre en 284 : il crée la tétrarchie, un gouvernement à quatre pour mieux défendre un empire trop vaste, et réorganise l'administration et les impôts. Il lance aussi la dernière grande persécution contre les chrétiens (303). Constantin, vainqueur au pont Milvius (312), rétablit l'unité ; avec l'édit de Milan (313), le christianisme est toléré dans tout l'Empire. L'État devient plus autoritaire et plus lourd, et il commence à s'appuyer sur une nouvelle religion.",
            keys: ["Tétrarchie : à quatre, on gouverne mieux un empire trop vaste.", "La persécution de Dioclétien (303) est la dernière.", "L'édit de Milan (313) donne aux chrétiens la liberté de culte."]
        },
        'rome2-6': {
            text: "Constantin soutient l'Église : il préside le concile de Nicée (325), qui fixe le credo des chrétiens, et fonde en 330 une nouvelle capitale à l'est, Constantinople, sur le Bosphore. Il est baptisé peu avant sa mort (337). Après lui, ses fils se disputent le pouvoir, et Julien, dit l'Apostat, tente brièvement de restaurer les anciens cultes (361-363). Le centre de gravité de l'Empire se déplace vers l'Orient, et le christianisme devient une force politique.",
            keys: ["Nicée (325) : l'Empire s'occupe des doctrines de l'Église.", "Constantinople (330) : un nouveau centre pour l'Empire.", "Julien l'Apostat échoue à restaurer les cultes païens."]
        },
        'rome2-7': {
            text: "En 378, l'empereur Valens est vaincu et tué par les Goths à Andrinople : l'armée romaine n'est plus invincible. Théodose, qui lui succède, fait du christianisme la religion de l'Empire (380) et interdit les cultes païens, jusqu'aux jeux olympiques. À sa mort en 395, il partage l'Empire entre ses deux fils : Orient et Occident, désormais séparés. Le monde antique est devenu chrétien, et chacune des deux moitiés va suivre sa route.",
            keys: ["Andrinople (378) : la défaite qui révèle la fragilité de l'Empire.", "Théodose : le christianisme devient religion de l'Empire (380).", "395 : l'Empire est partagé entre Orient et Occident."]
        },
        'rome2-8': {
            text: "L'Occident est submergé par des peuples que Rome a fait entrer sur son sol ou n'a pu repousser : les Wisigoths d'Alaric prennent Rome en 410, les Vandales s'emparent de l'Afrique du Nord (Carthage, 439), les Huns d'Attila sont arrêtés aux champs Catalauniques (451). Les empereurs ne sont plus que des figures sans pouvoir. En 476, Odoacre dépose Romulus Augustule et renvoie les insignes impériaux à Constantinople : l'Empire d'Occident est fini. L'Empire d'Orient, lui, survit près d'un millénaire.",
            keys: ["410 : Rome prise par Alaric, un choc pour tout le monde antique.", "Les peuples germaniques fondent des royaumes sur les terres de l'Empire d'Occident.", "476 : fin de l'Empire d'Occident ; l'Orient continue."]
        },
        'rome2-boss': {
            text: "L'Empire romain, de la naissance d'Auguste à la chute de 476, a connu un apogée de paix et de prospérité, puis une crise profonde au IIIe siècle, un redressement autoritaire avec Dioclétien et Constantin, et enfin le partage et l'effondrement de l'Occident. Entre-temps, il a changé de religion : persécuté, le christianisme devient celui de l'Empire. Sa chute n'est pas un événement unique mais une lente transformation, que la date de 476 résume de façon commode.",
            keys: ["Paix romaine, crise du IIIe siècle, redressement, partage : quatre temps.", "Le christianisme passe de religion persécutée à religion d'État.", "476 est une borne commode pour un long processus."]
        }
    };
}));
