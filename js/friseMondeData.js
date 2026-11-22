// =========================================================================
// === HISTORIAXE — LA GRANDE FRISE : DONNÉES (aires, rangées, périodes, repères) ===
// =========================================================================
// La Grande Frise range le monde en AIRES (voies) ; chaque aire a des RANGÉES, et chaque rangée est un découpage du temps
// sans trou ni recouvrement (les mêmes règles que js/periodSystems.js). Deux sources de périodes :
//   - les découpages déjà rédigés dans js/periodSystems.js (Chine, Japon, Corée, Inde, Italie, Espagne, Allemagne, Russie,
//     monde arabo-musulman), repris tels quels : une rangée porte alors `systeme` ;
//   - les périodes écrites ici (Orient ancien, Afrique, Amériques, Océanie, Asie du Sud-Est, Grèce, France…) : un tableau
//     [nom, début, fin, drapeaux, note]. Début et fin sont des années signées (−221 = 221 av. J.-C.) ; `null` = ouvert.
//     Drapeaux : « a » (dates approximatives, affichées ≈).
// Une voie transversale, « Empires et grandes puissances », reçoit les empires qui enjambent plusieurs aires : chaque empire
// liste les aires qu'il traverse (`aires`) et le thème du jeu qui le raconte (`theme`), s'il existe.
// `pays` (codes ISO, en minuscules) restreint une rangée aux événements d'un pays : « Jouer cette période » ne mélange
// pas alors le Japon et la Chine.
//
// THEME_AIRE rattache chaque thème national de data/fr.json (« Histoires nationales ») à son aire et à son pays ;
// tests/friseMondeData.test.js vérifie qu'aucun thème national n'y manque. COUNTRY_AIRE sert aux événements qui portent
// un champ `pays` (codes ISO), comme les panthéons de région. Rien n'est saisi à la main sur les événements : l'aire se
// calcule (voir js/friseMondeCore.js).

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.FriseMondeData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // --- Les aires --------------------------------------------------------------------------------------------------------------
    var AIRES = [
        { id: 'empires', name: 'Empires et grandes puissances', short: 'Empires', transversal: true },
        { id: 'europe', name: 'Europe et Méditerranée', short: 'Europe' },
        { id: 'mo', name: 'Proche-Orient et monde musulman', short: 'Proche-Orient' },
        { id: 'afrique', name: 'Afrique', short: 'Afrique' },
        { id: 'asie-sud', name: 'Inde et Asie du Sud', short: 'Asie du Sud' },
        { id: 'asie-est', name: 'Asie orientale', short: 'Asie orientale' },
        { id: 'ameriques', name: 'Amériques', short: 'Amériques' },
        { id: 'oceanie', name: 'Océanie', short: 'Océanie' }
    ];

    // --- Les thèmes nationaux : identifiant → [aire, pays] ------------------------------------------------------------------------
    var THEME_AIRE = {};
    function themes(aire, pairs) { pairs.split(' ').forEach(function (id) { THEME_AIRE['thm_' + id] = [aire, id]; }); }
    themes('europe', 'de at be fr li lu mc nl ch dk ee fi ie is lv lt no gb se al ad ba hr es gr it mk mt me pt sm rs si va by bg hu md pl ro sk cz ua ru');
    themes('mo', 'sa bh cy eg eau irq ir jo isr kw lb om qa sy tr ye arm az ge');
    themes('afrique', 'dz ly ma sd tn bj bf cv ci gm gh gn gw lr ml mr ne ng sn sl tg cm cg ga gq cd cf st td bi km dj er et ke mg mu ug rw sc so ss tz za ao bw sz ls mw mz na zm zw');
    themes('asie-sud', 'af bd bt in mv np pk lk');
    themes('asie-est', 'cn kr kp jp mn mm bn kh id la my ph sg th tl vn kz kg uz tj tm');
    themes('ameriques', 'amfr ca usa mx ag bs bb bz cr cu dm sv gd gt ht hn jm ni pa do kn vc lc tt ar bo br cl co ec gy py pe sr uy ve');
    themes('oceanie', 'au nz pg pac');
    // Quelques identifiants de thème ne sont pas le code ISO du pays : on les ramène au code ISO (minuscules).
    var THEME_ISO_FIX = { irq: 'iq', isr: 'il', eau: 'ae', arm: 'am', usa: 'us' };
    // Les empires disparus : pas de lieu, ils vont dans la voie transversale.
    ['maya', 'rom', 'chn', 'byz', 'azt', 'inca', 'mgl', 'ott', 'por', 'hes', 'ebr', 'ecf', 'urss', 'aho'].forEach(function (id) { THEME_AIRE['thm_' + id] = ['empires', null]; });

    // --- Les pays (champ `pays` des événements) : code ISO → aire --------------------------------------------------------------
    var COUNTRY_AIRE = {};
    function countries(aire, codes) { codes.split(' ').forEach(function (c) { COUNTRY_AIRE[c] = aire; }); }
    countries('europe', 'AD AL AT BA BE BG BY CH CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK NL NO PL PT RO RS RU SE SI SK SM UA VA XK GP MQ GF RE YT');
    countries('mo', 'AE AM AZ BH CY EG GE IQ IR IL JO KW LB OM PS QA SA SY TR YE');
    countries('afrique', 'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW');
    countries('asie-sud', 'AF BD BT IN LK MV NP PK');
    countries('asie-est', 'BN CN ID JP KG KH KP KR KZ LA MM MN MY PH SG TH TJ TL TM TW UZ VN');
    countries('ameriques', 'AG AR BB BO BR BS BZ CA CL CO CR CU DM DO EC GD GT GY HN HT JM KN LC MX NI PA PE PR PY SR SV TT US UY VC VE');
    countries('oceanie', 'AS AU CK FJ FM GU KI MH MP NC NR NU NZ PF PG PN PW SB TO TV VU WF WS');

    // --- Les périodes -------------------------------------------------------------------------------------------------------------
    // [nom, début, fin, drapeaux, note]
    var E = null; // « ouvert » : de l'origine ou jusqu'à aujourd'hui

    var EMPIRES = [
        ["Empire d'Alexandre", -336, -323, '', "En treize ans, Alexandre conquiert l'Égypte, la Perse et atteint l'Indus ; l'empire se partage à sa mort entre ses généraux.", ['europe', 'mo', 'afrique', 'asie-sud']],
        ['Empire perse achéménide', -550, -330, '', "Fondé par Cyrus, le plus vaste empire de son temps, de l'Égée à l'Indus, tenu par des satrapes et la Route royale.", ['mo', 'europe', 'afrique', 'asie-sud']],
        ['Rome', -753, 476, '', "De la cité du Latium à l'empire qui entoure la Méditerranée : monarchie, République (509 av. J.-C.), puis Empire (27 av. J.-C.).", ['europe', 'mo', 'afrique'], 'thm_rom'],
        ['Empire byzantin', 330, 1453, '', "L'Empire romain d'Orient, de la fondation de Constantinople à sa prise par les Ottomans.", ['europe', 'mo', 'afrique'], 'thm_byz'],
        ['Empire mongol', 1206, 1368, '', "Gengis Khan unit les tribus en 1206 ; en un siècle, de la Chine à la Russie, le plus grand empire continu de l'histoire.", ['asie-est', 'mo', 'europe', 'asie-sud'], 'thm_mgl'],
        ['Empire ottoman', 1299, 1922, '', "De la principauté d'Osman en Anatolie à l'empire des trois continents, jusqu'à l'abolition du sultanat.", ['mo', 'europe', 'afrique'], 'thm_ott'],
        ['Empire portugais', 1415, 1999, '', "De la prise de Ceuta (1415) à la rétrocession de Macao (1999) : comptoirs d'Afrique, des Indes, du Brésil.", ['europe', 'afrique', 'ameriques', 'asie-sud', 'asie-est'], 'thm_por'],
        ['Empire espagnol', 1492, 1975, '', "Des conquêtes de Colomb et de Cortés aux Philippines : un empire où « le soleil ne se couche jamais ».", ['europe', 'ameriques', 'asie-est', 'afrique'], 'thm_hes'],
        ['Empire néerlandais', 1602, 1975, '', "Compagnie des Indes orientales (1602), puis comptoirs d'Indonésie, des Antilles et du Suriname.", ['europe', 'asie-est', 'ameriques', 'afrique']],
        ['Empire britannique', 1497, 1997, '', "Des voyages de Cabot à la rétrocession de Hong Kong : le plus vaste empire colonial, sur tous les continents.", ['europe', 'afrique', 'asie-sud', 'ameriques', 'oceanie', 'mo'], 'thm_ebr'],
        ['Empire colonial français', 1534, 1980, '', "De Jacques Cartier aux dernières indépendances : Nouvelle-France, Antilles, Afrique, Indochine, Pacifique.", ['europe', 'afrique', 'ameriques', 'asie-est', 'mo', 'oceanie'], 'thm_ecf'],
        ['Empire russe puis URSS', 1547, 1991, '', "Du tsarat d'Ivan IV, qui s'étend jusqu'au Pacifique, à la dissolution de l'Union soviétique.", ['europe', 'asie-est', 'mo'], 'thm_urss']
    ];

    var GRECE = [
        ['Minoens et Mycéniens', -2700, -1100, 'a', 'Premières civilisations égéennes : palais de Cnossos en Crète, cités fortifiées de Mycènes et de Pylos.'],
        ['Siècles obscurs', -1100, -800, 'a', "Après l'effondrement des palais, l'écriture disparaît ; c'est le monde d'Homère."],
        ['Époque archaïque', -800, -480, '', "Naissance de la cité (polis), colonisation de la Méditerranée, alphabet, premiers Jeux olympiques."],
        ['Époque classique', -480, -323, '', "De Salamine à la mort d'Alexandre : Athènes de Périclès, Sparte, théâtre, philosophie."],
        ['Monde hellénistique', -323, -31, '', "Les royaumes des successeurs d'Alexandre ; Alexandrie en est la capitale intellectuelle ; Rome les absorbe."],
        ['Grèce romaine puis byzantine', -31, 1453, '', "Province romaine, puis cœur de l'Empire byzantin, jusqu'à la chute de Constantinople."],
        ['Domination ottomane', 1453, 1821, '', 'Quatre siècles sous les sultans ; la Grèce se réveille avec les Lumières.'],
        ['Grèce indépendante', 1821, E, '', "De la guerre d'indépendance au royaume, puis à la république et à l'Union européenne."]
    ];
    var OCCIDENT = [
        ['Néolithique et âges des métaux', E, -800, 'a', "Premiers agriculteurs, mégalithes, âge du bronze, puis premier âge du fer."],
        ['Haut Moyen Âge', 476, 1000, '', "Royaumes germaniques, Église, Carolingiens, invasions vikings, naissance de la féodalité."],
        ['Moyen Âge central', 1000, 1300, '', "L'essor : défrichements, villes, croisades, cathédrales gothiques, universités."],
        ['Bas Moyen Âge', 1300, 1492, '', "Crises : peste noire, guerre de Cent Ans, schisme ; puis imprimerie et États renforcés."],
        ['Renaissances et Réformes', 1492, 1648, '', "Humanisme, Grandes Découvertes, Réforme protestante, guerres de Religion, jusqu'aux traités de Westphalie."],
        ['Absolutisme et Lumières', 1648, 1789, '', "Monarchies absolues, révolution scientifique, philosophie des Lumières."],
        ['Révolutions et nations', 1789, 1914, '', 'Révolution française, révolutions industrielle et libérales, naissance des nations.'],
        ['Guerres mondiales', 1914, 1945, '', 'Deux guerres mondiales, la crise de 1929 et les totalitarismes.'],
        ['Guerre froide et Europe unie', 1945, E, '', "Division en deux blocs, construction européenne, chute du mur de Berlin (1989)."]
    ];
    var FRANCE = [
        ['Gaule indépendante et romaine', -600, 476, 'a', "Des Celtes à la conquête de César (58-51 av. J.-C.), puis la Gaule romaine."],
        ['Mérovingiens', 481, 751, '', "De Clovis à la déposition du dernier roi : le royaume franc, converti au christianisme."],
        ['Carolingiens', 751, 987, '', "Pépin le Bref et Charlemagne (empereur en 800), puis l'éclatement du royaume."],
        ['Capétiens directs', 987, 1328, '', "D'Hugues Capet à Charles IV : le domaine royal grandit, de Philippe Auguste à Philippe le Bel."],
        ['Valois', 1328, 1589, '', "Guerre de Cent Ans, Renaissance et guerres de Religion."],
        ['Bourbons, monarchie absolue', 1589, 1789, '', "D'Henri IV à Louis XVI : Louis XIV, les Lumières, la crise de l'Ancien Régime."],
        ['Révolution et Premier Empire', 1789, 1815, '', "De la prise de la Bastille à Waterloo : République, Terreur, Consulat, Empire de Napoléon."],
        ['Monarchies et Second Empire', 1815, 1870, '', "Restauration, monarchie de Juillet, IIe République (1848), Napoléon III."],
        ['IIIe République', 1870, 1940, '', "De Sedan à la défaite de 1940 : école républicaine, Grande Guerre, Front populaire."],
        ['Vichy et Libération', 1940, 1946, '', "L'Occupation, la Résistance, puis la Libération et le gouvernement provisoire."],
        ['IVe et Ve Républiques', 1946, E, '', "La IVe République (1946-1958), puis la Ve de de Gaulle, jusqu'à aujourd'hui."]
    ];

    var IRAN = [
        ['Sumer et Akkad', -3300, -2000, 'a', "Les premières villes (Uruk), l'écriture cunéiforme (vers 3300), puis le premier empire, celui de Sargon d'Akkad."],
        ['Babylone et Assyrie', -2000, -539, 'a', "Hammurabi de Babylone, puis les rois d'Assyrie (Ninive) et le royaume néo-babylonien de Nabuchodonosor."],
        ['Perse achéménide', -539, -330, '', "Cyrus prend Babylone (539 av. J.-C.) ; l'empire dure jusqu'à Alexandre."],
        ['Séleucides et Parthes', -312, 224, 'a', "Héritiers hellénistiques de la Perse, puis les Parthes, rivaux de Rome."],
        ['Sassanides', 224, 651, '', "Dernier empire perse avant l'islam, zoroastrien, rival de Byzance."],
        ['Califats et dynasties iraniennes', 651, 1501, 'a', "Conquête arabe, puis Samanides, Seldjoukides, Mongols, Timourides : la Perse devient musulmane."],
        ['Safavides', 1501, 1736, '', "Chah Ismaïl impose le chiisme duodécimain ; Ispahan sous Abbas Ier."],
        ['Afcharides, Zands et Qajars', 1736, 1925, 'a', "Dynasties turques et iraniennes, face à la Russie et à l'Empire britannique."],
        ['Pahlavi', 1925, 1979, '', "Reza Chah puis son fils Mohammad Reza : modernisation autoritaire, nationalisation du pétrole."],
        ['République islamique', 1979, E, '', "La révolution de 1979 renverse le chah ; Khomeini fonde la République islamique."]
    ];
    var EGYPTE = [
        ['Époque thinite', -3100, -2686, 'a', "Unification de la Haute et de la Basse-Égypte autour de Narmer et Ménès ; naissance de l'écriture hiéroglyphique."],
        ['Ancien Empire', -2686, -2181, 'a', "L'âge des pyramides : Djéser, puis Khéops, Khéphren, Mykérinos à Gizeh."],
        ['Moyen Empire', -2055, -1650, 'a', "Réunification par Thèbes, puis l'Égypte classique ; fin sous l'invasion des Hyksôs."],
        ['Nouvel Empire', -1550, -1069, 'a', "Les grands conquérants : Hatshepsout, Thoutmosis III, Akhenaton, Toutânkhamon, Ramsès II."],
        ['Basse Époque', -1069, -332, 'a', "Pharaons libyens, koushites, saïtes, puis la domination perse ; Alexandre libère l'Égypte (332)."],
        ['Ptolémées', -305, -30, '', "Dynastie grecque fondée par un général d'Alexandre ; Alexandrie, sa Bibliothèque ; dernière reine, Cléopâtre VII."],
        ['Égypte romaine et byzantine', -30, 641, '', "Après Actium, grenier à blé de Rome ; christianisation ; la conquête arabe y met fin."],
        ['Conquête arabe et Fatimides', 641, 1171, '', "Fondation du Caire par les Fatimides (969), al-Azhar."],
        ['Ayyoubides et Mamelouks', 1171, 1517, '', "Saladin, puis le sultanat mamelouk qui arrête les Mongols à Aïn Djalout (1260)."],
        ['Égypte ottomane', 1517, 1805, '', "Province de l'Empire ottoman ; bref intermède de l'expédition de Bonaparte (1798-1801)."],
        ['Dynastie de Méhémet Ali', 1805, 1952, '', "Modernisation, canal de Suez (1869), protectorat britannique (1882-1922), royaume."],
        ['République arabe d\'Égypte', 1952, E, '', "Nasser, Sadate, Moubarak : nationalisation de Suez, guerres avec Israël, paix de 1979."]
    ];
    var LEVANT = [
        ['Hittites', -1650, -1180, 'a', "Royaume d'Anatolie centrale, rival de l'Égypte (bataille de Qadesh, vers 1274) ; il disparaît avec les Peuples de la mer."],
        ['Cités-États du Levant', -1180, -539, 'a', "Phéniciens (Tyr, Sidon) marins et marchands de l'alphabet, Araméens, Philistins."],
        ['États latins et Seldjoukides de Rum', 1077, 1308, 'a', "Croisés sur la côte levantine, Turcs seldjoukides en Anatolie."],
        ['Mandats et indépendances', 1920, 1948, '', "Mandats britannique et français, naissance des États du Levant."],
        ['Israël, Palestine, Liban, Syrie, Jordanie', 1948, E, '', "Guerres israélo-arabes, accords de paix, guerres civiles."]
    ];

    var ISRAEL = [
        ["Royaumes d'Israël et de Juda", -1000, -586, 'a', "De David et Salomon à la destruction du Premier Temple par Nabuchodonosor ; voir la Chronologie de TorahAxe."],
        ['Judée sous les empires', -539, 135, '', "Retour de l'exil, Hasmonéens, domination romaine, révoltes juives écrasées en 70 et 135."]
    ];
    var MAGHREB = [
        ['Carthage', -814, -146, '', "Colonie phénicienne de Tyr, puissance de la Méditerranée occidentale, détruite par Rome à la fin de la troisième guerre punique."],
        ['Afrique romaine', -146, 439, '', "Province d'Afrique, greniers à blé, Septime Sévère, saint Augustin."],
        ['Vandales et Byzantins', 439, 698, '', "Royaume vandale de Carthage, puis la reconquête de Justinien."],
        ['Maghreb arabo-berbère', 698, 1500, 'a', "Conquête arabe, Idrissides, Fatimides, Almoravides, Almohades, Hafsides : l'âge des grandes dynasties berbères."],
        ['Maghreb ottoman et sultanats', 1500, 1830, 'a', "Régences d'Alger, Tunis et Tripoli, sultanat du Maroc des Saadiens et des Alaouites."],
        ['Colonisation européenne', 1830, 1956, '', "Conquête de l'Algérie (1830), protectorats en Tunisie (1881) et au Maroc (1912), Libye italienne."],
        ['Maghreb indépendant', 1956, E, '', "Indépendances du Maroc et de la Tunisie (1956), guerre d'Algérie (1954-1962), Libye (1951)."]
    ];
    var NUBIE = [
        ['Kerma', -2500, -1500, 'a', "Premier royaume africain à l'écriture du sud de l'Égypte, avec ses grands tumulus."],
        ['Koush (Napata et Méroé)', -1070, 350, 'a', "Royaume noir au sud de l'Égypte : ses rois règnent sur l'Égypte (XXVe dynastie, vers 750 av. J.-C.), puis Méroé, centre du fer."],
        ['Royaumes chrétiens de Nubie', 550, 1504, 'a', "Nobatie, Makourie et Alodie, christianisées au VIe siècle."],
        ['Sultanat de Sennar', 1504, 1821, '', "Les Founj, sultanat musulman du Nil bleu."],
        ['Soudan turco-égyptien et mahdiste', 1821, 1898, '', "Conquête égyptienne, puis État du Mahdi jusqu'à Omdurman."],
        ['Condominium et Soudan indépendant', 1899, E, '', "Soudan anglo-égyptien, indépendant en 1956."]
    ];
    var ETHIOPIE = [
        ['Aksoum', 100, 940, 'a', "Puissant royaume commercial de la mer Rouge ; conversion au christianisme vers 330 avec le roi Ezana."],
        ['Dynastie zagwé', 940, 1270, 'a', "Églises monolithes de Lalibela."],
        ['Dynastie salomonide', 1270, 1974, '', "L'empire d'Éthiopie, qui résiste à l'Italie à Adoua (1896)."],
        ['Derg et République', 1974, E, '', "Chute de Haïlé Sélassié, régime militaire, puis République fédérale."]
    ];
    var OUEST = [
        ['Culture de Nok', -1000, 300, 'a', "Premières sculptures en terre cuite d'Afrique de l'Ouest et premiers fourneaux à fer."],
        ['Empire du Ghana (Wagadou)', 300, 1100, 'a', "Royaume soninké de l'or et du sel, entre Sénégal et Niger."],
        ['Empire du Mali', 1235, 1460, '', "Soundiata Keïta (1235) ; Mansa Moussa fait le pèlerinage de La Mecque en 1324 ; Tombouctou."],
        ['Empire songhaï', 1464, 1591, '', "Sonni Ali Ber puis les Askia ; chute devant l'armée marocaine à Tondibi."],
        ['Empires peuls et résistances', 1804, 1884, '', "Djihad d'Ousmane dan Fodio (califat de Sokoto), empire toucouleur d'El Hadj Omar."],
        ['Colonisation', 1884, 1960, '', "Du partage de la conférence de Berlin aux indépendances."],
        ['États indépendants', 1960, E, '', "Indépendances de 1960 (l'« année de l'Afrique »), coups d'État, démocratisations."]
    ];
    var GUINEE = [
        ['Royaumes du golfe de Guinée', 1100, 1897, 'a', "Ifé, Bénin, Oyo, Ashanti, Dahomey : puissances forestières et côtières, au cœur de la traite atlantique (XVIe-XIXe siècles)."]
    ];
    var CENTRE = [
        ['Expansion bantoue', -1000, 1000, 'a', "Migration des peuples bantouphones du Cameroun vers le centre, l'est et le sud du continent."],
        ['Royaumes du Kongo, Luba et Lunda', 1390, 1884, 'a', "Le royaume du Kongo, en contact avec les Portugais dès 1483, et les royaumes luba et lunda."],
        ['Congo colonial', 1885, 1960, '', "État indépendant du Congo (Léopold II), puis Congo belge ; indépendance en 1960."],
        ['Afrique centrale indépendante', 1960, E, '', "Indépendances et crises (Congo, Rwanda)."]
    ];
    var AUSTRALE = [
        ['Mapungubwe et Grand Zimbabwe', 1075, 1450, 'a', "Royaumes de l'or et du bétail, avec les grandes enceintes de pierre du Zimbabwe."],
        ['Royaume du Mutapa', 1450, 1760, 'a', "État shona qui commerce avec les Portugais de la côte."]
    ];
    var AFSUD = [
        ['Colonie du Cap', 1652, 1910, '', "Fondée par la Compagnie néerlandaise des Indes orientales, annexée par les Britanniques (1806) ; Grand Trek, guerres des Boers."],
        ["Union d'Afrique du Sud", 1910, 1948, '', "Dominion britannique, ségrégation raciale croissante."],
        ['Apartheid', 1948, 1994, '', "Séparation légale des « races » ; mouvement de Mandela et de l'ANC."],
        ['Afrique du Sud démocratique', 1994, E, '', "Premières élections multiraciales, présidence de Nelson Mandela."]
    ];
    var EST = [
        ['Cités-États swahilies', 800, 1500, 'a', "Kilwa, Mombasa, Zanzibar : commerce de l'océan Indien, mélange de cultures bantoues et arabes."],
        ['Portugais et sultanat d’Oman', 1500, 1885, 'a', "Forts portugais, puis les sultans omanais de Zanzibar."],
        ['Colonisation britannique et allemande', 1885, 1961, 'a', "Kenya, Ouganda, Tanganyika."],
        ["Afrique de l'Est indépendante", 1961, E, '', "Indépendances du Tanganyika (1961), de l'Ouganda (1962) et du Kenya (1963)."]
    ];

    var INDE_ANCIENNE = [
        ["Civilisation de l'Indus", -2600, -1900, 'a', "Mohenjo-daro et Harappa : villes planifiées, sceaux ; l'écriture reste indéchiffrée."],
        ['Âge védique', -1500, -600, 'a', "Les Védas, naissance des castes et de l'hindouisme ancien."],
        ['Mahajanapadas et Magadha', -600, -322, 'a', "Seize royaumes ; Bouddha et Mahavira ; le Magadha l'emporte."],
        ['Empire maurya', -322, -185, '', "Chandragupta, puis Ashoka, qui se convertit au bouddhisme après Kalinga."],
        ['Kouchans et Satavahana', -185, 320, 'a', "Royaumes entre l'Inde et l'Asie centrale ; routes de la soie, art du Gandhara."],
        ['Empire gupta', 320, 550, '', "Âge classique : mathématiques (zéro), astronomie, théâtre de Kalidasa."]
    ];

    var SUD_EST_CONT = [
        ['Funan et Chenla', 100, 802, 'a', "Premiers États hindouisés du delta du Mékong."],
        ['Empire khmer', 802, 1431, '', "De Jayavarman II à la chute d'Angkor : Angkor Vat (XIIe siècle)."],
        ['Royaumes thaï et birman', 1431, 1858, 'a', "Ayutthaya (1351-1767), puis le Siam des Chakri, qui échappe à la colonisation ; royaumes birmans."],
        ['Colonisation et guerres d’Indochine', 1858, 1975, 'a', "Indochine française, Birmanie britannique ; guerres d'Indochine et du Viêt Nam."]
    ];
    var SUD_EST_INS = [
        ['Srivijaya', 650, 1293, 'a', "Thalassocratie de Sumatra, maîtresse du détroit de Malacca."],
        ['Majapahit', 1293, 1527, '', "Dernier grand empire hindou-bouddhiste de Java."],
        ['Sultanats et comptoirs européens', 1527, 1800, 'a', "Malacca, Aceh, Mataram ; Portugais, puis Néerlandais et Espagnols (Manille, 1571)."],
        ['Colonisation', 1800, 1945, '', "Indes néerlandaises, Philippines, Malaisie britannique."],
        ['Indépendances', 1945, E, '', "Indonésie (1945-1949), Philippines (1946), Malaisie (1957)."]
    ];
    var STEPPES = [
        ['Scythes et peuples des steppes', -700, -209, 'a', "Cavaliers nomades de la steppe eurasienne, de la mer Noire à l'Altaï."],
        ['Xiongnu', -209, 93, '', "Confédération nomade qui menace la Chine des Han ; la Grande Muraille leur répond."],
        ['Empire turc', 552, 744, '', "Premier empire turc (Göktürks), des frontières de la Chine à la mer Noire."],
        ['Samanides, Karakhanides et Seldjoukides', 819, 1220, 'a', "Conversion de l'Asie centrale à l'islam ; Samarcande et Boukhara."],
        ['Timourides', 1370, 1507, '', "Tamerlan et ses descendants : Samarcande, capitale artistique."],
        ['Khanats et conquête russe', 1507, 1991, 'a', "Khanats de Boukhara et de Khiva, puis conquête russe, puis République soviétique."]
    ];

    var MESOAMERIQUE = [
        ['Olmèques', -1200, -400, 'a', "La « civilisation mère » : têtes colossales, premiers sites (San Lorenzo, La Venta)."],
        ['Teotihuacan', -100, 550, 'a', "Plus grande cité du continent, la pyramide du Soleil."],
        ['Toltèques', 900, 1150, 'a', "Tula ; héritage guerrier repris par les Aztèques."],
        ['Aztèques', 1325, 1521, '', "Fondation de Tenochtitlan (1325), puis la Triple Alliance (1428) ; chute devant Cortés.", 'thm_azt'],
        ['Nouvelle-Espagne', 1521, 1821, '', "Vice-royauté du Mexique, mines d'argent, évangélisation."],
        ['Mexique indépendant', 1821, E, '', "Indépendance, guerre avec les États-Unis, Révolution (1910), Mexique contemporain."]
    ];
    var MAYAS = [
        ['Préclassique', -2000, 250, 'a', "Premiers villages agricoles, premières villes (El Mirador), premières écritures."],
        ['Classique', 250, 900, '', "Âge d'or : Tikal, Calakmul, Palenque ; calendrier et écriture glyphique."],
        ['Postclassique', 900, 1697, 'a', "Chichén Itzá, Mayapán ; la conquête espagnole s'achève avec la prise de Tayasal."]
    ];
    var ANDES = [
        ['Caral', -3000, -1800, 'a', "Plus ancienne cité des Amériques, au Pérou, sans céramique."],
        ['Chavín', -900, -200, 'a', "Centre religieux des Andes."],
        ['Nazca et Moche', -100, 650, 'a', "Lignes de Nazca ; céramique et or des Moche."],
        ['Wari et Tiwanaku', 650, 1000, 'a', "Deux États de l'altiplano, avec routes et terrasses."],
        ['Chimú', 1000, 1438, 'a', "Royaume côtier, capitale Chan Chan."],
        ['Incas', 1438, 1533, '', "L'Empire du Soleil de Pachacutec : Cuzco, quipus, routes ; mort d'Atahualpa en 1533.", 'thm_inca'],
        ['Pérou espagnol', 1533, 1821, '', "Vice-royauté du Pérou ; mine d'argent de Potosí."],
        ['Pérou indépendant', 1821, E, '', "Indépendance proclamée par San Martín, puis les républiques andines."]
    ];
    var USA = [
        ['Peuples autochtones', E, 1607, 'a', "Des centaines de nations et de cultures, de l'Arctique à la Floride."],
        ['Treize colonies', 1607, 1776, '', "De Jamestown (1607) à l'indépendance : colonies de peuplement britanniques."],
        ['Jeune République', 1776, 1861, '', "Constitution (1787), expansion vers l'ouest, esclavage."],
        ['Guerre de Sécession et Reconstruction', 1861, 1877, '', "Guerre civile (1861-1865), abolition de l'esclavage, Reconstruction."],
        ['Âge doré et impérialisme', 1877, 1914, '', "Industrialisation, immigration, empire (Cuba, Philippines)."],
        ['Entre-deux-guerres', 1914, 1945, '', "Première Guerre mondiale, crise de 1929, New Deal, Seconde Guerre mondiale."],
        ['Superpuissance', 1945, E, '', "Guerre froide, droits civiques, hyperpuissance."]
    ];
    var LATINE = [
        ['Conquête et vice-royautés', 1492, 1810, '', "Conquête, mines, encomienda, traite négrière ; Brésil portugais (1500)."],
        ['Indépendances', 1810, 1830, '', "Bolívar, San Martín, indépendance du Brésil (1822)."],
        ['États-nations et caudillos', 1830, 1914, '', "Exportation de matières premières, caudillos, guerres entre États."],
        ['Réformes, dictatures et démocratisations', 1914, E, '', "Populismes, révolution cubaine (1959), dictatures militaires, retour de la démocratie."]
    ];

    var AUSTRALIE = [
        ['Peuples aborigènes', E, 1788, 'a', "Présents depuis au moins 60 000 ans ; plus de 250 langues."],
        ['Colonisation britannique', 1788, 1901, '', "First Fleet (1788), colonies pénitentiaires, ruée vers l'or."],
        ['Australie fédérée', 1901, E, '', "Création du Commonwealth (1901), puis Dominion indépendant."]
    ];
    var NZ = [
        ['Aotearoa des Māori', 1300, 1840, 'a', "Arrivée des Māori par la mer vers 1300 ; Tasman l'aperçoit en 1642."],
        ['Colonie et Dominion', 1840, 1947, '', "Traité de Waitangi (1840), colonie britannique, Dominion en 1907."],
        ['Nouvelle-Zélande indépendante', 1947, E, '', "Statut de Westminster adopté en 1947 ; droit de vote des femmes dès 1893."]
    ];
    var PACIFIQUE = [
        ['Expansion lapita', -1600, -500, 'a', "Navigateurs qui peuplent Mélanésie, Fidji, Tonga et Samoa, reconnaissables à leur poterie."],
        ['Grandes traversées polynésiennes', 1000, 1300, 'a', "Peuplement de Tahiti, Hawaï, île de Pâques et de la Nouvelle-Zélande."],
        ['Royaumes et chefferies', 1300, 1767, 'a', "Tonga, Hawaï, Tahiti, île de Pâques : moaï et chefferies."],
        ['Contacts européens et missions', 1767, 1842, 'a', "Après Cook (1768) : baleiniers, missionnaires, maladies."],
        ['Colonies et protectorats', 1842, 1962, 'a', "France, Royaume-Uni, Allemagne, États-Unis se partagent le Pacifique."],
        ['Pacifique indépendant', 1962, E, '', "Samoa (1962), Fidji (1970), Papouasie (1975)."]
    ];

    // --- Les rangées (par aire) -------------------------------------------------------------------------------------------------
    var ROWS = {
        europe: [
            { id: 'grece', name: 'Grèce', periods: GRECE, pays: ['gr'] },
            { id: 'occident', name: 'Occident', periods: OCCIDENT },
            { id: 'france', name: 'France', periods: FRANCE, pays: ['fr'] },
            { id: 'italie', name: 'Italie', systeme: 'italie', pays: ['it', 'va', 'sm'] },
            { id: 'espagne', name: 'Espagne', systeme: 'espagne', pays: ['es', 'ad'] },
            { id: 'allemagne', name: 'Allemagne', systeme: 'allemagne', pays: ['de', 'at', 'ch'] },
            { id: 'russie', name: 'Russie', systeme: 'russie', pays: ['ru', 'ua', 'by'] }
        ],
        mo: [
            { id: 'mesopotamie', name: 'Mésopotamie et Iran', periods: IRAN, pays: ['iq', 'ir'] },
            { id: 'egypte', name: 'Égypte', periods: EGYPTE, pays: ['eg'] },
            { id: 'israel', name: 'Israël et Judée', periods: ISRAEL, pays: ['il', 'ps'] },
            { id: 'levant', name: 'Levant et Anatolie', periods: LEVANT, pays: ['il', 'ps', 'lb', 'sy', 'jo', 'tr', 'cy'] },
            { id: 'islam', name: 'Monde arabo-musulman', systeme: 'arabo-musulman', skip: 1 }
        ],
        afrique: [
            { id: 'maghreb', name: 'Maghreb', periods: MAGHREB, pays: ['dz', 'ma', 'tn', 'ly'] },
            { id: 'nubie', name: 'Nubie et Soudan', periods: NUBIE, pays: ['sd', 'ss'] },
            { id: 'ethiopie', name: 'Éthiopie', periods: ETHIOPIE, pays: ['et', 'er', 'dj', 'so'] },
            { id: 'ouest', name: 'Afrique de l’Ouest', periods: OUEST, pays: ['bj', 'bf', 'cv', 'ci', 'gm', 'gh', 'gn', 'gw', 'lr', 'ml', 'mr', 'ne', 'ng', 'sn', 'sl', 'tg'] },
            { id: 'guinee', name: 'Golfe de Guinée', periods: GUINEE, pays: ['ng', 'gh', 'bj', 'tg', 'ci'] },
            { id: 'centre', name: 'Afrique centrale', periods: CENTRE, pays: ['cm', 'cg', 'ga', 'gq', 'cd', 'cf', 'st', 'td', 'bi', 'rw', 'ao'] },
            { id: 'australe', name: 'Afrique australe', periods: AUSTRALE, pays: ['zw', 'bw', 'mz', 'zm', 'mw', 'na'] },
            { id: 'afsud', name: 'Afrique du Sud', periods: AFSUD, pays: ['za', 'ls', 'sz'] },
            { id: 'est', name: 'Afrique de l’Est', periods: EST, pays: ['ke', 'tz', 'ug', 'mg', 'mu', 'sc', 'km'] }
        ],
        'asie-sud': [
            { id: 'inde', name: 'Inde', systeme: 'inde', pays: ['in', 'pk', 'bd', 'lk', 'np', 'bt', 'mv', 'af'] },
            { id: 'inde-ancienne', name: 'Inde ancienne', periods: INDE_ANCIENNE, pays: ['in', 'pk', 'bd'] }
        ],
        'asie-est': [
            { id: 'chine', name: 'Chine', systeme: 'chine', pays: ['cn', 'mn'] },
            { id: 'coree', name: 'Corée', systeme: 'coree', pays: ['kr', 'kp'] },
            { id: 'japon', name: 'Japon', systeme: 'japon', pays: ['jp'] },
            { id: 'sud-est-cont', name: 'Asie du Sud-Est continentale', periods: SUD_EST_CONT, pays: ['mm', 'kh', 'la', 'th', 'vn'] },
            { id: 'sud-est-ins', name: 'Asie du Sud-Est insulaire', periods: SUD_EST_INS, pays: ['id', 'my', 'ph', 'sg', 'bn', 'tl'] },
            { id: 'steppes', name: 'Asie centrale et steppes', periods: STEPPES, pays: ['kz', 'kg', 'uz', 'tj', 'tm'] }
        ],
        ameriques: [
            { id: 'mesoamerique', name: 'Mésoamérique', periods: MESOAMERIQUE, pays: ['mx', 'gt', 'bz', 'hn', 'sv'] },
            { id: 'mayas', name: 'Mayas', periods: MAYAS, theme: 'thm_maya' },
            { id: 'andes', name: 'Andes', periods: ANDES, pays: ['pe', 'bo', 'ec'] },
            { id: 'usa', name: 'États-Unis', periods: USA, pays: ['us'] },
            { id: 'latine', name: 'Amérique latine', periods: LATINE, pays: ['br', 'ar', 'cl', 'co', 've', 'uy', 'py', 'cu', 'ht', 'do', 'cr', 'ni', 'pa', 'jm'] }
        ],
        oceanie: [
            { id: 'australie', name: 'Australie', periods: AUSTRALIE, pays: ['au'] },
            { id: 'nz', name: 'Nouvelle-Zélande', periods: NZ, pays: ['nz'] },
            { id: 'pacifique', name: 'Pacifique', periods: PACIFIQUE, pays: ['pg', 'pac', 'fj', 'ws', 'to', 'vu', 'sb', 'ki', 'nc', 'pf', 'fm', 'mh', 'pw', 'nr', 'tv', 'ck', 'nu'] }
        ]
    };

    // --- Les repères : événements du jeu (identifiants de data/fr.json) montrés dès le niveau « Siècles » -------------------------------------------
    // Un repère est choisi pour sa notoriété, et rangé dans l'aire où l'on s'attend à le voir (« Prise de Bagdad » au Proche-Orient, même si le thème
    // qui le porte est celui de l'Empire mongol). tests/friseMondeData.test.js vérifie que chaque identifiant existe encore.
    var REPERES = {
        europe: ['s1_1', 'b1', 'fr41', 'med_1', '4e_7', 'p4_6', '3e_31', '6e_20', 'rom68', 'rom132', 'b12', 'gb10', '5e_21', '5e_27', 'b40', 'ru24', '3e_12'],
        mo: ['eg2', 'irq1', 'zor_15', 'sp_10', 'isl_42', 'mgl21', 'ott12', 'ott20', 'eg9', 'rel_15', 'sa3'],
        afrique: ['tn1', 'sd1', 'et2', 'ml2', 'cg1', 'ml5', 'ebr30', 'ebr40', 'za11', 'mon78', 'ml1', 'ml4', 'ao1'],
        'asie-sud': ['hin_18', 'af5', 'psn_in_t5_4', 'pan_indien_ashoka', 'pan_indien_babur', 'pan_indien_gandhi'],
        'asie-est': ['cn1', 'cn6', 'chn25', 'chn43', 'cn22', 'jp34', 'xxs19', 'xxs34', 'chn3', 'chn38', 'mgl37', 'psn_jp_t1_7', 'psn_jp_t2_1', 'pan_mn_gengis'],
        ameriques: ['maya1', 'mx1', 'azt4', 'hes2', 'hes9', 'hes13', 'a26', 'ebr20', 'hes39', 'pacf22', 'maya4', 'pe4', 'trt9'],
        oceanie: ['nz1', 'nz2', 'exp30', 'au6', 'nz4', 'au20', 'ppol3']
    };

    return { AIRES: AIRES, THEME_AIRE: THEME_AIRE, THEME_ISO_FIX: THEME_ISO_FIX, COUNTRY_AIRE: COUNTRY_AIRE, EMPIRES: EMPIRES, ROWS: ROWS, REPERES: REPERES };
}));
