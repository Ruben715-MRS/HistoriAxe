// =========================================================================
// === POISSON D'AVRIL : VRAI OU CANULAR ? — LES DÉFIS (événements drôles, canulars, drôles de guerres) ===
// =========================================================================
// Trois sortes de défis, tirés au hasard dans des réserves plus grandes que ce qu'une partie utilise (10 défis : 6 « vrai ou faux »,
// 2 « la vraie guerre », 2 « à classer ») : on peut rejouer sans retomber sur les mêmes. Contenu écrit à la main, en français seulement ;
// **à relire par un enseignant**. Chaque fait doit rester vérifiable : les récits populaires non prouvés (origine du poisson d'avril,
// cause de la « guerre du seau ») sont présentés comme tels dans l'explication.
//
// Un `topic` identifie un sujet : une partie n'en traite jamais deux fois le même (un défi ne doit pas donner la réponse d'un autre).
//  - TRUE_OR_FALSE : { topic, text, real, explain } — `real` : cela a-t-il vraiment eu lieu / est-ce vrai ?
//  - REAL_WAR      : { topic, answer, fakes: [3 noms inventés], explain } — la vraie guerre se cache parmi trois noms inventés.
//  - ORDER_SETS    : { topics, title, items: [4 × { label, year }], explain } — à classer du plus ancien au plus récent (années distinctes).

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.AprilFoolContent = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var TRUE_OR_FALSE = [
        // --- Vrai, et pourtant ça paraît inventé ---
        { topic: 'falaise', real: true, text: "En 1386, à Falaise, un cochon a été jugé, condamné à mort et pendu pour avoir tué un enfant.",
            explain: "Vrai. Du Moyen Âge au XVIIIe siècle, des animaux (cochons, rats, charançons…) ont comparu devant des tribunaux. Le cochon de Falaise, en 1386, est l'un des cas les mieux connus : il fut exécuté en public." },
        { topic: 'emus', real: true, text: "En 1932, des soldats australiens armés de mitrailleuses sont partis en « guerre » contre des émeus… et ont dû se retirer.",
            explain: "Vrai : c'est la « guerre des émeus », fin 1932, en Australie-Occidentale. Les oiseaux, rapides et dispersés, ont échappé aux soldats, qui ont fini par abandonner l'opération." },
        { topic: 'pigwar', real: true, text: "En 1859, un cochon tué dans un potager a failli provoquer une guerre entre les États-Unis et le Royaume-Uni.",
            explain: "Vrai. Sur l'île de San Juan, un Américain tue un cochon appartenant à un Britannique. Les deux pays envoient des troupes, mais personne ne tire sur un homme : la « guerre du cochon » n'a fait qu'une victime, le cochon. Un arbitrage règle le litige en 1872." },
        { topic: 'dance', real: true, text: "En 1518, des habitants de Strasbourg se sont mis à danser pendant des jours, sans pouvoir s'arrêter.",
            explain: "Vrai : c'est la « peste dansante » de l'été 1518. Les archives de la ville la décrivent ; sa cause (stress, intoxication, transe collective ?) est encore débattue." },
        { topic: 'laughter', real: true, text: "En 1962, une épidémie de fous rires a obligé à fermer des écoles dans l'actuelle Tanzanie.",
            explain: "Vrai : l'« épidémie de rire du Tanganyika » part d'une école de filles de Kashasha, en janvier 1962, et gagne d'autres villages. Les médecins l'expliquent par une hystérie collective." },
        { topic: 'pastry', real: true, text: "En 1838, la France a envoyé une flotte au Mexique, notamment à cause d'un pâtissier qui réclamait des dommages.",
            explain: "Vrai : c'est la « guerre des Pâtisseries » (1838-1839). La boutique d'un pâtissier français de Mexico avait été pillée par des officiers en 1828 ; ce fut l'un des prétextes pour exiger des indemnités. La flotte française bloque Veracruz." },
        { topic: 'bucket', real: true, text: "En 1325, les villes de Modène et de Bologne se sont affrontées dans une bataille à cause d'un seau de bois volé.",
            explain: "Vrai, d'après la tradition : des soldats de Modène auraient dérobé un seau dans un puits de Bologne. La rivalité entre les deux villes comptait en réalité plus que le seau ; la bataille de Zappolino (1325) fit de nombreux morts et Modène garda son trophée." },
        { topic: 'giraffe', real: true, text: "En 1827, une girafe offerte au roi Charles X a traversé la France à pied, de Marseille à Paris.",
            explain: "Vrai. Zarafa, cadeau du pacha d'Égypte Méhémet Ali, parcourt près de 900 km en accompagnant ses trois vaches, qui la nourrissent de lait. Elle déclenche une « girafomanie » : on porte des coiffures et des tissus « à la girafe »." },
        { topic: 'zanzibar', real: true, text: "La guerre la plus courte de l'histoire a duré moins d'une heure, en 1896.",
            explain: "Vrai : la guerre anglo-zanzibarienne du 27 août 1896 dure entre 38 et 45 minutes, le temps que la flotte britannique bombarde le palais du sultan." },
        // --- Faux : canulars célèbres et idées reçues ---
        { topic: 'spaghetti', real: false, text: "Les spaghettis poussent sur des arbres, en Suisse.",
            explain: "Faux, et c'est un canular célèbre : le 1er avril 1957, l'émission « Panorama » de la BBC montre une famille suisse cueillant des spaghettis. De nombreux téléspectateurs téléphonent pour savoir comment en faire pousser." },
        { topic: 'cottingley', real: false, text: "En 1917, deux cousines anglaises ont photographié de vraies fées au fond d'un jardin.",
            explain: "Faux : les photographies des « fées de Cottingley » montraient des découpages de papier. L'écrivain Arthur Conan Doyle, le père de Sherlock Holmes, y a cru ; les deux cousines n'ont avoué la supercherie qu'en 1983." },
        { topic: 'piltdown', real: false, text: "En 1912, on a découvert en Angleterre le crâne du « chaînon manquant » entre le singe et l'homme.",
            explain: "Faux : l'« homme de Piltdown » assemblait un crâne humain récent et une mâchoire d'orang-outan. La supercherie n'a été démasquée qu'en 1953, après quarante ans de débats de savants." },
        { topic: 'scilly', real: false, text: "Pendant 335 ans, les Pays-Bas ont été en guerre contre les îles Scilly, sans qu'un seul coup de feu soit tiré.",
            explain: "Faux : c'est une légende moderne, sans aucune trace d'une déclaration de guerre. L'histoire s'est répandue au XXe siècle, avec une « paix » de 1986 qui tenait de la plaisanterie." },
        { topic: 'moon', real: false, text: "En 1835, des astronomes ont observé des hommes-chauves-souris vivant sur la Lune.",
            explain: "Faux : c'est le « grand canular de la Lune ». En août 1835, le journal new-yorkais The Sun publie une série d'articles attribués à l'astronome John Herschel, qui n'y était pour rien. Les ventes explosent." },
        { topic: 'brioche', real: false, text: "Marie-Antoinette a dit : « Qu'ils mangent de la brioche ! »",
            explain: "Faux : aucune source ne le prouve. Rousseau prête cette phrase à « une grande princesse » dans ses Confessions, écrites vers 1765, avant même que Marie-Antoinette arrive en France." },
        { topic: 'vikings', real: false, text: "Les Vikings portaient des casques à cornes.",
            explain: "Faux : on n'en a retrouvé aucun dans les sépultures vikings. L'image vient des costumes d'opéra du XIXe siècle, notamment ceux de Wagner (L'Anneau du Nibelung, 1876)." },
        { topic: 'napoleon', real: false, text: "Napoléon était minuscule.",
            explain: "Faux : il mesurait environ 1,68 m, dans la moyenne de son époque. Le mythe vient d'une confusion entre pieds français et pieds anglais, et des caricatures britanniques." }
    ];

    var REAL_WAR = [
        { topic: 'bucket', answer: "La guerre du seau (1325)", fakes: ["La guerre des Pantoufles (1412)", "La guerre de la Moustache (1789)", "La guerre des Parapluies (1850)"],
            explain: "La « guerre du seau » oppose Modène et Bologne, deux villes italiennes rivales, à la bataille de Zappolino. Les trois autres noms sont inventés." },
        { topic: 'jenkins', answer: "La guerre de l'oreille de Jenkins (1739)", fakes: ["La guerre des Chaussettes (1623)", "La guerre de la Soupe (1702)", "La guerre des Perruques (1788)"],
            explain: "Un capitaine britannique, Robert Jenkins, affirme qu'un garde-côte espagnol lui a coupé l'oreille en 1731 et la montre au Parlement en 1738. L'affaire envenime les relations : la guerre éclate en 1739 entre le Royaume-Uni et l'Espagne. Les trois autres noms sont inventés." },
        { topic: 'football', answer: "La guerre du football (1969)", fakes: ["La guerre du Tennis (1912)", "La guerre du Bowling (1958)", "La guerre du Basket (1984)"],
            explain: "En juillet 1969, le Salvador et le Honduras se battent pendant une centaine d'heures. Des matchs de qualification pour la Coupe du monde ont servi d'étincelle, mais les causes étaient surtout des tensions sur les terres et l'immigration. Les trois autres noms sont inventés." },
        { topic: 'pastry', answer: "La guerre des Pâtisseries (1838)", fakes: ["La guerre des Croissants (1792)", "La guerre des Baguettes (1871)", "La guerre des Éclairs (1914)"],
            explain: "La France bloque Veracruz en 1838, entre autres parce qu'un pâtissier français du Mexique réclamait des dommages. Les trois autres noms sont inventés." },
        { topic: 'emus', answer: "La guerre des émeus (1932)", fakes: ["La guerre des Kangourous (1901)", "La guerre des Koalas (1954)", "La guerre des Wombats (1888)"],
            explain: "En 1932, l'armée australienne tente d'éliminer des émeus qui ravagent les cultures, sans y parvenir. Les trois autres noms sont inventés." },
        { topic: 'pigwar', answer: "La guerre du cochon (1859)", fakes: ["La guerre du Mouton (1870)", "La guerre de l'Oie (1812)", "La guerre du Veau (1794)"],
            explain: "Sur l'île de San Juan, la mort d'un cochon dresse les États-Unis et le Royaume-Uni l'un contre l'autre en 1859, sans un seul tir sur un homme. Les trois autres noms sont inventés." }
    ];

    var ORDER_SETS = [
        { topics: ['bucket', 'falaise', 'dance', 'jenkins'], title: "Drôles d'affaires, du Moyen Âge à l'Ancien Régime : du plus ancien au plus récent",
            items: [
                { label: "La guerre du seau entre Modène et Bologne", year: 1325 },
                { label: "Le procès du cochon de Falaise", year: 1386 },
                { label: "La peste dansante de Strasbourg", year: 1518 },
                { label: "L'oreille de Jenkins déclenche une guerre", year: 1739 }
            ],
            explain: "Dans l'ordre : la guerre du seau (1325), le cochon de Falaise (1386), la peste dansante (1518), l'oreille de Jenkins (1739)." },
        { topics: ['moon', 'piltdown', 'cottingley', 'spaghetti'], title: "Quatre canulars célèbres : du plus ancien au plus récent",
            items: [
                { label: "Des hommes-chauves-souris sur la Lune (journal The Sun)", year: 1835 },
                { label: "L'homme de Piltdown, faux « chaînon manquant »", year: 1912 },
                { label: "Les fées de Cottingley en photographie", year: 1917 },
                { label: "Les spaghettis qui poussent sur les arbres (BBC)", year: 1957 }
            ],
            explain: "Dans l'ordre : la Lune (1835), Piltdown (1912), les fées de Cottingley (1917), les spaghettis de la BBC (1957)." },
        { topics: ['pigwar', 'zanzibar', 'emus', 'football'], title: "Quatre drôles de guerres : de la plus ancienne à la plus récente",
            items: [
                { label: "La guerre du cochon", year: 1859 },
                { label: "La guerre anglo-zanzibarienne, en moins d'une heure", year: 1896 },
                { label: "La guerre des émeus", year: 1932 },
                { label: "La guerre du football", year: 1969 }
            ],
            explain: "Dans l'ordre : le cochon (1859), Zanzibar (1896), les émeus (1932), le football (1969)." },
        { topics: ['roussillon', 'gregorien', 'pluto', 'tacobell'], title: "Le 1er avril dans l'histoire : du plus ancien au plus récent",
            items: [
                { label: "L'édit de Roussillon place le début de l'année au 1er janvier", year: 1564 },
                { label: "Le calendrier grégorien entre en vigueur en France", year: 1582 },
                { label: "« Sautez à 9 h 47 ! » : la BBC annonce que Jupiter et Pluton vont réduire la gravité", year: 1976 },
                { label: "Une chaîne de fast-food « achète » la Liberty Bell", year: 1996 }
            ],
            explain: "Dans l'ordre : l'édit de Roussillon (1564), le calendrier grégorien (1582), le canular de la BBC (1976), la Liberty Bell (1996). Selon une explication populaire, mais non prouvée, le poisson d'avril viendrait du décalage du nouvel an : quand l'année a commencé le 1er janvier, on aurait continué à s'offrir de fausses étrennes le 1er avril." }
    ];

    return { TRUE_OR_FALSE: TRUE_OR_FALSE, REAL_WAR: REAL_WAR, ORDER_SETS: ORDER_SETS };
}));
