// =========================================================================
// === LES LEÇONS DE FIN DE NIVEAU — les cinq îles bonus ===
// =========================================================================
// Format et règles d'écriture : voir l'en-tête de js/pathRecaps.js. **À relire par un enseignant.**

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.PathRecapsIles = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    return {
        // --- La Chine impériale --------------------------------------------------------------------
        'ile-chine-1': {
            text: "Dans la Chine des Royaumes combattants, des penseurs cherchent comment rétablir l'ordre. Confucius (VIe-Ve siècle av. J.-C.) prône la vertu, le respect des anciens et un gouvernement exemplaire ; Lao Tseu, à qui l'on attribue le Tao-tö-king, enseigne l'harmonie avec le cours naturel des choses. Confucianisme et taoïsme marqueront toute l'histoire chinoise.",
            keys: ["Confucius : morale, hiérarchie, éducation.", "Lao Tseu : le taoïsme et l'harmonie avec la nature.", "Deux écoles de pensée qui coexisteront pendant des siècles."]
        },
        'ile-chine-2': {
            text: "En 221 av. J.-C., Qin Shi Huang unifie la Chine par la force, standardise l'écriture, les poids et les mesures, et commence la Grande Muraille. Sa dynastie ne lui survit pas ; les Han (202 av. J.-C. – 220) la remplacent, installent le confucianisme comme doctrine d'État et ouvrent la route de la soie. L'empire chinois s'est fixé pour deux mille ans.",
            keys: ["Qin Shi Huang : le premier empereur, unificateur et autoritaire.", "Les Han : confucianisme officiel et route de la soie.", "Un modèle impérial qui dure jusqu'en 1912."]
        },
        'ile-chine-3': {
            text: "Après la chute des Han, la Chine se divise pendant plus de trois siècles. Les Sui la réunifient en 589 et creusent le Grand Canal ; les Tang (618-907) en font l'une des plus brillantes civilisations du monde : Chang'an est la plus grande ville de la planète, la poésie, le commerce, le bouddhisme s'y épanouissent. Une Chine ouverte, cosmopolite et puissante.",
            keys: ["Les Sui réunifient la Chine et creusent le Grand Canal.", "Les Tang : un âge d'or de la poésie et du commerce.", "Le bouddhisme s'enracine en Chine."]
        },
        'ile-chine-4': {
            text: "Sous les Song (960-1279), l'économie et les techniques font un bond : imprimerie, papier-monnaie, boussole, poudre à canon. L'administration recrute des fonctionnaires par concours. Mais la dynastie est militairement fragile et perd le Nord. L'Occident découvrira bien plus tard ces inventions, qui ont changé le monde.",
            keys: ["Imprimerie, boussole, poudre, papier-monnaie : des inventions majeures.", "Les concours recrutent des fonctionnaires lettrés.", "Prospérité économique, faiblesse militaire."]
        },
        'ile-chine-5': {
            text: "Les Mongols de Gengis Khan, puis de Kubilai, conquièrent la Chine : c'est la dynastie des Yuan (1271-1368), dont la cour accueille Marco Polo. Les Ming (1368-1644) rétablissent le pouvoir des Chinois, rebâtissent la Grande Muraille, construisent la Cité interdite et envoient les grandes expéditions de Zheng He dans l'océan Indien. Puis la Chine se referme progressivement sur elle-même.",
            keys: ["Yuan : une dynastie mongole à la tête de la Chine.", "Ming : la Cité interdite et les expéditions maritimes de Zheng He.", "Le repli sur soi se dessine à la fin de la période."]
        },
        'ile-chine-6': {
            text: "Les Qing (1644-1912), venus de Mandchourie, étendent l'empire à son maximum, mais ils se heurtent au XIXe siècle à la puissance de l'Occident. La guerre de l'Opium (1839-1842) force la Chine à ouvrir ses ports et à céder Hong Kong. Les « traités inégaux » se multiplient, et en 1911 la révolution met fin à l'empire. La Chine entre dans l'ère moderne par l'humiliation et la réforme.",
            keys: ["Qing : le dernier empire chinois, à son apogée au XVIIIe siècle.", "La guerre de l'Opium ouvre la Chine aux Occidentaux.", "1911-1912 : chute de l'empire."]
        },
        'ile-chine-boss': {
            text: "De Confucius à la chute des Qing, l'histoire de la Chine est celle d'un empire qui se défait et se reforme, dynastie après dynastie, tout en gardant une continuité remarquable : écriture, administration par les lettrés, pensée confucéenne. Des inventions majeures y sont nées. L'arrivée des Occidentaux au XIXe siècle bouscule ce monde et mène à la fin de l'empire.",
            keys: ["Cycle des dynasties : unification, apogée, déclin.", "Écriture et administration assurent la continuité.", "Le XIXe siècle remet en cause la place de la Chine."]
        },

        // --- Les Amériques précolombiennes ---------------------------------------------------------
        'ile-ameriques-1': {
            text: "Bien avant l'arrivée des Européens, l'Amérique centrale voit s'épanouir de grandes civilisations. Les Mayas bâtissent des cités-États (Tikal, Palenque, Copán), inventent une écriture, un calendrier précis et des mathématiques avancées. À leur apogée (vers 250-900), ils dominent la forêt du Yucatán et du Guatemala. Leur civilisation est complexe et brillante, sans empire unifié.",
            keys: ["Les Mayas : cités-États, écriture, calendrier.", "Des savoirs astronomiques et mathématiques avancés.", "Une civilisation d'abord classique, puis en recomposition vers 900."]
        },
        'ile-ameriques-2': {
            text: "Après le déclin des grandes cités mayas du Sud, d'autres centres prennent le relais, comme Chichén Itzá au Yucatán. Au XIVe siècle, les Aztèques (Mexicas) fondent Tenochtitlan (vers 1325) sur un lac, bâtissent un empire par alliances et conquêtes, et imposent un tribut aux peuples soumis. Rites, agriculture et commerce y structurent la vie.",
            keys: ["Chichén Itzá : un centre maya majeur.", "Tenochtitlan : la capitale aztèque, sur un lac.", "L'empire aztèque repose sur le tribut."]
        },
        'ile-ameriques-3': {
            text: "Dans les Andes, les Incas bâtissent, à partir du XVe siècle, le plus grand empire d'Amérique : un réseau de routes, des relais, des greniers, une administration sans écriture (les quipus), un travail collectif (la mita). Machu Picchu, vers 1450, est l'un de leurs sites les plus célèbres. L'empire est organisé et puissant à la veille de l'arrivée des Espagnols.",
            keys: ["Les Incas : un empire andin fondé sur les routes et l'organisation.", "Pas d'écriture, mais des quipus pour compter.", "Machu Picchu : un site exceptionnel d'altitude."]
        },
        'ile-ameriques-4': {
            text: "En 1519, Hernán Cortés débarque au Mexique avec quelques centaines d'hommes. Grâce à des alliés indiens, hostiles aux Aztèques, aux armes à feu et surtout aux épidémies, il prend Tenochtitlan en 1521. Moctezuma, l'empereur aztèque, meurt pendant la conquête. L'empire aztèque disparaît en deux ans, sur les ruines de sa capitale s'élève Mexico.",
            keys: ["Cortés s'allie à des peuples soumis par les Aztèques.", "Les maladies européennes déciment les populations.", "1521 : chute de Tenochtitlan."]
        },
        'ile-ameriques-5': {
            text: "À partir de 1531-1532, Francisco Pizarro, avec peu de soldats, s'empare de l'Empire inca profitant d'une guerre de succession et de la capture de l'empereur Atahualpa (1532), puis exécuté. Les Espagnols exploitent l'or et l'argent, notamment les mines de Potosí, par le travail forcé. Les empires précolombiens sont détruits, leurs cultures marquées durablement par la colonisation.",
            keys: ["Pizarro capture Atahualpa en 1532.", "L'or et l'argent de l'Amérique enrichissent l'Espagne.", "Les populations autochtones subissent la conquête et le travail forcé."]
        },
        'ile-ameriques-boss': {
            text: "Des cités mayas aux empires aztèque et inca, les Amériques précolombiennes ont bâti des civilisations complexes avant 1492, avec leurs écritures, calendriers, villes et routes. La conquête espagnole du XVIe siècle, faite de violences, d'alliances locales et d'épidémies, les détruit rapidement. Ces cultures n'ont pourtant pas disparu : leurs langues et leurs traditions survivent.",
            keys: ["Mayas, Aztèques, Incas : trois civilisations très différentes.", "La conquête est brutale et rapide.", "L'héritage précolombien reste vivant en Amérique latine."]
        },

        // --- L'Islam et l'Empire ottoman -----------------------------------------------------------
        'ile-islam-1': {
            text: "Vers 610, Muhammad reçoit à La Mecque, selon la tradition, les premières révélations du Coran. Persécuté, il quitte la ville pour Médine en 622 : c'est l'Hégire, point de départ du calendrier musulman. Il rassemble une communauté, la oumma, et revient prendre La Mecque en 630. À sa mort en 632, l'Arabie est unifiée autour de l'islam.",
            keys: ["622 : l'Hégire, début de l'ère musulmane.", "La oumma : une communauté de croyants.", "Mort de Muhammad en 632 : l'Arabie est unifiée."]
        },
        'ile-islam-2': {
            text: "Les califes qui lui succèdent conquièrent un immense territoire. Les Omeyyades (661-750), depuis Damas, étendent l'empire jusqu'en Espagne. Les Abbassides (750-1258) prennent le pouvoir et fondent Bagdad (762) : c'est un âge d'or des sciences, des traductions du grec et de la philosophie. Le monde musulman est un carrefour d'échanges entre l'Inde, la Chine et l'Occident.",
            keys: ["Omeyyades : un empire de l'Atlantique à l'Indus.", "Abbassides : Bagdad, capitale du savoir.", "Mathématiques, médecine, astronomie : un grand essor."]
        },
        'ile-islam-3': {
            text: "À partir du Xe siècle, le califat est divisé : les Fatimides règnent en Égypte et fondent Le Caire (969). Face aux croisés venus d'Europe, Saladin réunit l'Égypte et la Syrie, et reprend Jérusalem en 1187. Les croisades sont des affrontements, mais aussi des contacts : commerce, savoirs, techniques circulent entre les deux mondes.",
            keys: ["Fatimides : une dynastie chiite qui fonde Le Caire.", "Saladin reprend Jérusalem en 1187.", "Les croisades sont aussi des lieux d'échange."]
        },
        'ile-islam-4': {
            text: "Les Ottomans, une principauté turque d'Anatolie, grandissent au XIVe siècle, passent en Europe, battent les Serbes à Kosovo (1389) et les croisés à Nicopolis (1396). En 1453, Mehmed II prend Constantinople et met fin à l'Empire byzantin. Au XVIe siècle, les sultans conquièrent les Balkans, l'Égypte (1517), la Syrie, l'Irak. Une nouvelle puissance mondiale est née.",
            keys: ["Les Ottomans avancent dans les Balkans.", "1453 : prise de Constantinople.", "1517 : l'Égypte rejoint l'Empire."]
        },
        'ile-islam-5': {
            text: "Sous Soliman le Magnifique (1520-1566), l'Empire ottoman est à son apogée. Il assiège Vienne en 1529 et de nouveau en 1683, sans la prendre. La bataille navale de Lépante (1571) arrête son expansion en Méditerranée ; le traité de Karlowitz (1699) marque son premier grand recul territorial. L'Empire reste puissant, mais l'Europe prend l'avantage.",
            keys: ["Soliman : l'apogée de la puissance ottomane.", "Vienne, Lépante : les limites de l'expansion.", "Karlowitz (1699) : le début du recul."]
        },
        'ile-islam-6': {
            text: "Au XIXe siècle, « l'homme malade de l'Europe » tente de se moderniser : les réformes du Tanzimat (1839) cherchent à égaliser les droits, réformer l'armée et l'administration. Mais les pertes territoriales se multiplient dans les Balkans et en Afrique. Après la Première Guerre mondiale, l'Empire est vaincu et démantelé ; il est remplacé par la Turquie de Mustafa Kemal (1923), le califat est aboli en 1924.",
            keys: ["Tanzimat : une modernisation par le haut.", "Les nationalismes balkaniques fragilisent l'Empire.", "1923-1924 : la Turquie moderne, fin du sultanat et du califat."]
        },
        'ile-islam-boss': {
            text: "De la prédication de Muhammad à la fin de l'Empire ottoman, l'histoire du monde musulman court sur treize siècles : conquêtes rapides, califats successifs, âge d'or des savoirs sous les Abbassides, face-à-face avec les croisés, puissance ottomane, puis réformes et démembrement. Ce monde a toujours été en relation avec l'Occident et l'Asie, par la guerre comme par l'échange.",
            keys: ["Une expansion extrêmement rapide dès le VIIe siècle.", "Un âge d'or scientifique et culturel (Bagdad, Le Caire, Cordoue).", "L'Empire ottoman, dernier grand empire musulman."]
        },

        // --- Le Japon ------------------------------------------------------------------------------
        'ile-japon-1': {
            text: "Les débuts du Japon mêlent légendes et archéologie : culture Jomon, puis Yayoi, avec le riz et le métal. Les premiers États s'organisent autour de clans, avec l'empereur à leur tête. Au VIe siècle, le bouddhisme arrive de Corée et de Chine, au côté du shintô, religion des kami. En 710, la capitale est fixée à Nara. L'influence chinoise est profonde.",
            keys: ["Shintô et bouddhisme coexistent.", "La Chine est un modèle (écriture, administration).", "Nara (710) : la première capitale durable."]
        },
        'ile-japon-2': {
            text: "À l'époque de Heian (794-1185), la cour de Kyoto développe une culture raffinée : Le Dit du Genji, écrit par Murasaki Shikibu vers 1010, est considéré comme l'un des premiers romans du monde. Puis le pouvoir militaire s'impose : à partir de 1185, le shogun, chef des samouraïs, gouverne en réalité, l'empereur gardant un rôle symbolique. Le Japon est dominé par la classe guerrière pendant plusieurs siècles.",
            keys: ["Le Dit du Genji : un chef-d'œuvre de la littérature.", "1185 : début du pouvoir des shoguns.", "Les samouraïs forment l'élite militaire."]
        },
        'ile-japon-3': {
            text: "En 1543, des Portugais arrivent au Japon avec des armes à feu. Après un siècle de guerres civiles, Tokugawa Ieyasu devient shogun en 1603 et fonde l'époque d'Edo : paix durable, mais fermeture du pays aux étrangers (sauf quelques ports). La culture urbaine fleurit : théâtre kabuki, estampes (la Grande Vague d'Hokusai, vers 1831). Le Japon vit en paix et en autarcie.",
            keys: ["1603 : les Tokugawa fondent une longue paix.", "Le pays se ferme au monde extérieur.", "Estampes et kabuki : une riche culture urbaine."]
        },
        'ile-japon-4': {
            text: "En 1853, les « navires noirs » de l'Américain Perry forcent le Japon à s'ouvrir. En 1868, la restauration de Meiji met fin au shogunat : le Japon se modernise à marche forcée (industrie, armée, institutions) et devient une puissance. Il bat la Chine (1895) puis la Russie (1905), annexe la Corée (1910) et s'étend en Asie. Une modernisation spectaculaire, qui mène aussi à l'expansionnisme.",
            keys: ["1853 : l'arrivée de Perry met fin à l'isolement.", "1868 : l'ère Meiji, modernisation rapide.", "Victoires de 1895 et 1905 : le Japon devient une puissance."]
        },
        'ile-japon-5': {
            text: "Le Japon s'engage dans une politique militariste dans les années 1930 et entre dans la Seconde Guerre mondiale, jusqu'aux bombes atomiques d'Hiroshima et de Nagasaki (1945). Sous occupation américaine, il adopte une constitution pacifiste (1947). Il connaît ensuite un « miracle économique » : en quelques décennies, il devient la troisième économie mondiale, tout en restant marqué par son histoire.",
            keys: ["1945 : défaite après Hiroshima et Nagasaki.", "1947 : la Constitution pacifiste.", "Le miracle économique d'après-guerre."]
        },
        'ile-japon-boss': {
            text: "Entre l'archipel des origines et le Japon d'aujourd'hui, un fil : un pays insulaire qui emprunte puis réinvente (la Chine ancienne, l'Occident moderne). Il connaît l'âge de la cour de Heian, des shoguns et des samouraïs, une longue fermeture, puis une modernisation éclair. Après la défaite de 1945, il se reconstruit en puissance économique.",
            keys: ["Emprunts et réinventions : le Japon adapte ce qu'il reçoit.", "Empereur symbolique, shogun réel : un pouvoir à deux niveaux.", "Fermeture puis ouverture : deux rythmes opposés."]
        },

        // --- Histoires d'Afrique -------------------------------------------------------------------
        'ile-afrique-1': {
            text: "L'Afrique est le berceau de l'humanité et de grandes civilisations : l'Égypte, mais aussi Carthage, fondée par les Phéniciens (traditionnellement en 814 av. J.-C.), qui domine la Méditerranée occidentale avant d'être détruite par Rome en 146 av. J.-C. Le Maghreb antique est ensuite romain, puis chrétien, puis musulman à partir du VIIe siècle. Les contacts entre Afrique du Nord, subsaharienne et Méditerranée sont anciens.",
            keys: ["Carthage : une puissance commerciale et maritime.", "Le Maghreb est romain, puis arabe et musulman.", "Les routes du Sahara relient les deux rives."]
        },
        'ile-afrique-2': {
            text: "Au Moyen Âge, de grands royaumes s'enrichissent grâce au commerce de l'or et du sel à travers le Sahara : le Mali de Mansa Moussa (vers 1324) et son célèbre pèlerinage à La Mecque, Tombouctou, centre savant. En 1578, la bataille des Trois Rois au Maroc oppose Portugais et Marocains. Plus à l'ouest, les Européens commencent à établir des comptoirs, et la traite des esclaves s'organise, une tragédie qui dure plusieurs siècles.",
            keys: ["Mali et Tombouctou : une Afrique riche et savante.", "La traite atlantique touche des millions d'Africains.", "Les Européens s'installent d'abord sur les côtes."]
        },
        'ile-afrique-3': {
            text: "Au XIXe siècle, les explorateurs, comme David Livingstone, ouvrent la voie à la conquête européenne. La conférence de Berlin (1884-1885) fixe les règles du partage du continent. En moins de trente ans, presque toute l'Afrique passe sous domination coloniale, avec ses frontières souvent tracées sans tenir compte des peuples. Les Africains résistent parfois durement, mais la supériorité militaire l'emporte.",
            keys: ["Livingstone : exploration et préparation de la conquête.", "Berlin (1884-1885) : le partage de l'Afrique.", "Des frontières tracées par les colonisateurs."]
        },
        'ile-afrique-4': {
            text: "La colonisation transforme profondément les sociétés : travail forcé, cultures d'exportation, impôts, inégalités de droits. En Afrique du Sud, la guerre des Boers (1899-1902) oppose Britanniques et colons néerlandais. En Algérie, le projet Blum-Viollette (1936) de droits politiques pour une minorité de musulmans échoue. En Tunisie, le Néo-Destour (1934) défend l'indépendance. Les mouvements nationaux s'organisent.",
            keys: ["Colonisation : domination économique, politique et culturelle.", "Les revendications nationales se structurent entre les deux guerres.", "Le refus des réformes radicalise les oppositions."]
        },
        'ile-afrique-5': {
            text: "La Seconde Guerre mondiale affaiblit les puissances coloniales. Le 8 mai 1945, les manifestations de Sétif, en Algérie, sont réprimées dans le sang. Dans les années 1950-1960, les indépendances se succèdent : le Ghana (1957), puis dix-sept pays en 1960. La guerre d'Algérie s'achève par l'indépendance en 1962. Les jeunes États doivent construire leur unité, malgré les frontières héritées de la colonisation.",
            keys: ["Sétif (1945) : un massacre qui marque l'histoire de l'Algérie.", "1960 : « année de l'Afrique », nombreuses indépendances.", "Les nouveaux États héritent de frontières coloniales."]
        },
        'ile-afrique-boss': {
            text: "De Carthage aux indépendances, l'Afrique a connu des royaumes puissants, un commerce transsaharien prospère, puis la traite des esclaves, la conquête coloniale et enfin la décolonisation. Son histoire ne se résume pas à la colonisation : elle a ses propres États, ses savoirs, ses échanges. Les indépendances de 1960 ouvrent une nouvelle période, avec ses défis.",
            keys: ["Des royaumes riches et savants avant les Européens.", "Traite, colonisation, décolonisation : trois étapes douloureuses.", "Les indépendances ouvrent un autre chapitre."]
        }
    };
}));
