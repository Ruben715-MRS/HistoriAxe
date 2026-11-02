// =========================================================================
// === NOUVEL AN CHINOIS : LE DÉFI DES DOUZE ANIMAUX — LES DÉFIS ===
// =========================================================================
// Quatre sortes de défis, tirés au hasard dans des réserves plus grandes que ce qu'une partie utilise (10 défis : 4 « vrai ou faux »,
// 2 questions à choix multiple, 2 « quel animal pour cette année ? » calculés, 2 « à classer »). Contenu écrit à la main, en français
// seulement ; **à relire par un enseignant**. Les récits de légende (la course de l'Empereur de Jade, le monstre Nian) sont présentés comme tels.
//
// Un `topic` identifie un sujet : une partie n'en traite jamais deux fois le même (un défi ne doit pas donner la réponse d'un autre).
//  - TRUE_OR_FALSE : { topic, text, real, explain }
//  - PICKS         : { topic, text, answer, wrongs: [3 propositions], explain } — `answer` est la bonne proposition.
//  - ORDER_SETS    : { topics, title, items: [4 × { label, rank }] (dans le bon ordre), explain } — à classer par rang croissant.
//  - ANIMALS       : les douze animaux dans l'ordre du cycle (et de la course de la légende) ; l'année chinoise qui COMMENCE en l'an Y (calendrier
//                    grégorien) est celle de ANIMALS[(Y - 4) mod 12] : 2020 = Rat, 2026 = Cheval. Le calcul est dans js/minigamesCore.js.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.ChineseNewYearContent = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var ANIMALS = [
        { id: 'rat', name: "Le Rat", icon: '🐀' }, { id: 'ox', name: "Le Bœuf", icon: '🐂' }, { id: 'tiger', name: "Le Tigre", icon: '🐅' },
        { id: 'rabbit', name: "Le Lapin", icon: '🐇' }, { id: 'dragon', name: "Le Dragon", icon: '🐉' }, { id: 'snake', name: "Le Serpent", icon: '🐍' },
        { id: 'horse', name: "Le Cheval", icon: '🐎' }, { id: 'goat', name: "La Chèvre", icon: '🐐' }, { id: 'monkey', name: "Le Singe", icon: '🐒' },
        { id: 'rooster', name: "Le Coq", icon: '🐓' }, { id: 'dog', name: "Le Chien", icon: '🐕' }, { id: 'pig', name: "Le Cochon", icon: '🐖' }
    ];

    var TRUE_OR_FALSE = [
        // --- Vrai ---
        { topic: 'movable', real: true, text: "Le Nouvel An chinois tombe à une date différente chaque année, toujours entre la fin janvier et la mi-février.",
            explain: "Vrai. Il suit la Lune : il commence à une nouvelle lune, entre le 21 janvier et le 20 février selon les années. C'est pourquoi la fête du Printemps ne tombe jamais à la même date que le 1er janvier." },
        { topic: 'envelopes', real: true, text: "Pendant la fête, on offre aux enfants des enveloppes rouges contenant de l'argent.",
            explain: "Vrai : ce sont les « hongbao ». Le rouge est la couleur de la chance et protège du mauvais sort ; l'argent offert aux enfants est censé leur porter bonheur pour l'année." },
        { topic: 'lantern', real: true, text: "La fête dure quinze jours et se termine par la fête des Lanternes.",
            explain: "Vrai : les festivités vont du Nouvel An au quinzième jour de la première lune, où l'on allume des lanternes et l'on mange des boulettes de riz glutineux sucrées (« tangyuan »)." },
        { topic: 'nian', real: true, text: "D'après la légende, les pétards et les feux d'artifice servent à faire fuir un monstre appelé Nian.",
            explain: "Vrai, selon la légende : le monstre Nian sortait chaque hiver pour dévorer les villages, mais il avait peur du rouge et du bruit. D'où les affiches rouges, les pétards et les feux d'artifice." },
        { topic: 'migration', real: true, text: "À l'approche du Nouvel An, la Chine connaît la plus grande migration humaine annuelle du monde.",
            explain: "Vrai : le « chunyun » désigne la période où des centaines de millions de personnes rentrent en famille. On compte près de trois milliards de trajets, en train, en car, en voiture ou en avion, sur quarante jours." },
        { topic: 'vietnam', real: true, text: "Le Vietnam et la Corée fêtent eux aussi le Nouvel An lunaire.",
            explain: "Vrai : le Vietnam l'appelle Tết, la Corée Seollal. D'autres peuples d'Asie, comme les Tibétains avec le Losar, fêtent aussi un nouvel an lunaire à des dates proches." },
        { topic: 'horse2026', real: true, text: "L'année chinoise qui a commencé le 17 février 2026 est celle du Cheval.",
            explain: "Vrai : 2026 est une année du Cheval (de feu, dans le cycle des cinq éléments). Le cycle des douze animaux recommence tous les douze ans : 2014 était déjà un Cheval." },
        { topic: 'lunisolar', real: true, text: "Le calendrier chinois traditionnel suit à la fois la Lune et le Soleil.",
            explain: "Vrai : les mois suivent la Lune, mais on ajoute un mois supplémentaire environ tous les trois ans pour que les saisons restent à leur place. On dit que le calendrier est « luni-solaire »." },
        // --- Faux ---
        { topic: 'japan', real: false, text: "Au Japon, on fête toujours le Nouvel An à la date du Nouvel An chinois.",
            explain: "Faux : depuis 1873, à l'ère Meiji, le Japon utilise le calendrier grégorien et fête le Nouvel An le 1er janvier (Shōgatsu)." },
        { topic: 'red', real: false, text: "Pendant la fête, il faut éviter de porter du rouge, car cette couleur porte malheur.",
            explain: "Faux : c'est exactement l'inverse. Le rouge est la couleur du bonheur et de la chance, et on s'en habille. Le blanc, lié au deuil, est plutôt évité." },
        { topic: 'cleaning', real: false, text: "Le jour du Nouvel An, on fait le grand ménage pour chasser la poussière de la maison.",
            explain: "Faux : le grand ménage se fait avant la fête, pour chasser les malheurs de l'année passée. Le jour même, on évite de balayer : on risquerait de balayer la chance." },
        { topic: 'cat', real: false, text: "Le chat fait partie des douze animaux du zodiaque chinois.",
            explain: "Faux : une légende raconte que le chat a manqué la course ou a été trompé par le rat, et n'a pas eu de place. (Dans le zodiaque vietnamien, c'est le chat qui remplace le lapin.)" },
        { topic: 'purelunar', real: false, text: "Le calendrier chinois ne suit que la Lune : il n'a jamais besoin de mois supplémentaire.",
            explain: "Faux : un calendrier purement lunaire dérive par rapport aux saisons (c'est le cas du calendrier musulman). Le calendrier chinois ajoute un mois supplémentaire environ tous les trois ans." },
        { topic: 'dragonevil', real: false, text: "En Chine, le dragon est un monstre maléfique que l'on doit vaincre, comme dans les légendes médiévales d'Europe.",
            explain: "Faux : le dragon chinois est un symbole de puissance, de chance et de pluie bienfaisante. Il fut longtemps l'emblème de l'empereur, et on le danse pendant la fête." }
    ];

    var PICKS = [
        { topic: 'race', text: "Selon la légende, quel animal est arrivé en premier à la course organisée par l'Empereur de Jade ?",
            answer: "Le Rat", wrongs: ["Le Tigre", "Le Dragon", "Le Bœuf"],
            explain: "Le rat est monté sur le dos du bœuf, qui nageait avec courage, puis a sauté devant lui juste avant la ligne d'arrivée. Le bœuf est arrivé deuxième, et le rat ouvre depuis le cycle des douze années." },
        { topic: 'lantern', text: "Comment s'appelle la fête qui clôt les festivités, quinze jours après le Nouvel An ?",
            answer: "La fête des Lanternes", wrongs: ["La fête de la Lune", "La fête des Bateaux-dragons", "La fête de Qingming"],
            explain: "La fête des Lanternes, au quinzième jour de la première lune, termine la fête du Printemps. La fête de la Lune est en automne, la fête des Bateaux-dragons en été, et Qingming, au printemps, honore les ancêtres." },
        { topic: 'dumpling', text: "Quel plat est traditionnellement mangé au réveillon dans le nord de la Chine, et a la forme d'anciens lingots d'argent ?",
            answer: "Les raviolis (jiaozi)", wrongs: ["Les nems", "Le riz cantonais", "Les nouilles froides"],
            explain: "Les « jiaozi » ressemblent aux lingots d'argent d'autrefois : en manger au réveillon est un vœu de prospérité. Souvent, on cache une pièce dans l'un d'eux pour porter chance à celui qui la trouve." },
        { topic: 'republic', text: "En quelle année la jeune République de Chine adopte-t-elle le calendrier grégorien, la fête du Nouvel An traditionnel devenant la « fête du Printemps » ?",
            answer: "1912", wrongs: ["1949", "1840", "1976"],
            explain: "En 1912, après la chute du dernier empereur, la République de Chine adopte le calendrier grégorien pour les affaires publiques. Le Nouvel An lunaire reçoit alors le nom de « fête du Printemps » (Chunjie), qu'il porte toujours." },
        { topic: 'snake2025', text: "Quel animal ouvre l'année chinoise qui a commencé le 29 janvier 2025 ?",
            answer: "Le Serpent", wrongs: ["Le Dragon", "Le Cheval", "La Chèvre"],
            explain: "2025 est une année du Serpent. Le Dragon était l'animal de 2024, le Cheval est celui de 2026 et la Chèvre celui de 2027." },
        { topic: 'nian', text: "Quel monstre de la légende a peur du rouge et du bruit, ce qui explique les pétards du Nouvel An ?",
            answer: "Le Nian", wrongs: ["Le Taotie", "Le Qilin", "Le Pixiu"],
            explain: "Le Nian sortait chaque hiver pour dévorer les villages. Les trois autres sont aussi des créatures de la mythologie chinoise : le Taotie est un monstre vorace, le Qilin une chimère bienfaisante, le Pixiu un gardien qui attire la richesse." }
    ];

    var ORDER_SETS = [
        { topics: ['days', 'lantern', 'cleaning', 'envelopes'], title: "Les étapes de la fête du Printemps : de la première à la dernière",
            items: [
                { label: "Le grand ménage de la maison", rank: 1 },
                { label: "Le dîner de réveillon en famille", rank: 2 },
                { label: "Les enveloppes rouges et les visites aux proches", rank: 3 },
                { label: "La fête des Lanternes, quinze jours plus tard", rank: 4 }
            ],
            explain: "Dans l'ordre : on nettoie avant (pour chasser les malheurs), on dîne en famille la veille du Nouvel An, on se rend visite et on offre les enveloppes rouges les jours suivants, et la fête s'achève avec la fête des Lanternes." }
    ];

    return { ANIMALS: ANIMALS, TRUE_OR_FALSE: TRUE_OR_FALSE, PICKS: PICKS, ORDER_SETS: ORDER_SETS };
}));
