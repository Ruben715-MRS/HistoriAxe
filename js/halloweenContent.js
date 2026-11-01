// =========================================================================
// === LE QUIZ D'HALLOWEEN — DIX QUESTIONS SUR L'HISTOIRE DE LA FÊTE ===
// =========================================================================
// Dix questions à choix multiple (quatre propositions), de l'origine du mot « Halloween » à son arrivée en France. Contenu écrit à la
// main, en français seulement ; **à relire par un enseignant** (les liens entre Samain et Halloween sont débattus : l'explication le dit).
//
// Format : { q, options, answer, explain }. `answer` est l'indice de la bonne proposition dans `options` ; le jeu mélange l'ordre des
// questions et des propositions à chaque partie. `explain` raconte le fait, sans jamais contredire une mauvaise proposition.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.HalloweenContent = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var QUESTIONS = [
        {
            q: "D'où vient le nom « Halloween » ?",
            options: ["De « All Hallows' Eve », la veille de la Toussaint", "Du mot celte « Halloweena », la lune noire", "Du nom d'un roi d'Irlande, Hallo Wen", "De « hollow green », la citrouille creuse"],
            answer: 0,
            explain: "« All Hallows' Eve » signifie « la veille de la fête de tous les saints ». L'expression s'est contractée en « Hallow-e'en », puis « Halloween » : c'est la nuit du 31 octobre, juste avant la Toussaint."
        },
        {
            q: "Quelle fête celte, célébrée autour du 1er novembre, est souvent présentée comme l'ancêtre d'Halloween ?",
            options: ["Samain", "Beltaine", "Imbolc", "Lugnasad"],
            answer: 0,
            explain: "Samain marquait chez les Celtes la fin de l'été et des récoltes, et le début de l'hiver : on pensait que la frontière avec l'autre monde s'amincissait cette nuit-là. Beltaine (1er mai), Imbolc (1er février) et Lugnasad (1er août) rythment les autres saisons. Le lien direct entre Samain et Halloween reste débattu par les historiens."
        },
        {
            q: "Quelle fête chrétienne tombe le 1er novembre, le lendemain d'Halloween ?",
            options: ["La Toussaint", "L'Assomption", "L'Épiphanie", "La Pentecôte"],
            answer: 0,
            explain: "La Toussaint honore tous les saints, connus ou inconnus. À Rome, la fête est attestée à cette date dès le VIIIe siècle, puis elle s'étend à toute la chrétienté."
        },
        {
            q: "En 998, quel abbé de Cluny demande de prier pour tous les défunts le 2 novembre ?",
            options: ["Odilon", "Bernard de Clairvaux", "Suger", "Pierre le Vénérable"],
            answer: 0,
            explain: "Saint Odilon, abbé de Cluny, fait prier ses monastères pour les morts le lendemain de la Toussaint. Cette commémoration des défunts, le 2 novembre, gagne ensuite toute l'Église latine : c'est l'origine de la « fête des morts »."
        },
        {
            q: "Au Moyen Âge, que donnait-on aux pauvres qui priaient pour les morts à la Toussaint, ancêtre des bonbons d'Halloween ?",
            options: ["Des gâteaux d'âmes (« soul cakes »)", "Des pommes d'amour", "Des pièces d'argent", "Des galettes de sarrasin"],
            answer: 0,
            explain: "Les « soul cakes » étaient de petits gâteaux offerts, en Angleterre et en Irlande, en échange de prières pour les âmes des défunts. Cette coutume du « souling » est l'une des origines du « trick or treat » (« des bonbons ou un sort »)."
        },
        {
            q: "Avant la citrouille, quel légume les Irlandais creusaient-ils pour en faire une lanterne ?",
            options: ["Le navet", "La carotte", "Le poireau", "Le chou"],
            answer: 0,
            explain: "En Irlande et en Écosse, on creusait des navets (parfois des betteraves) pour y glisser une braise : c'est la « lanterne de Jack » d'une vieille légende. Arrivés en Amérique, les émigrés ont adopté la citrouille, plus grosse et plus facile à sculpter."
        },
        {
            q: "Quel drame, entre 1845 et 1852, pousse des centaines de milliers d'Irlandais à émigrer vers les États-Unis ?",
            options: ["La Grande Famine", "La guerre de Sécession", "La ruée vers l'or", "La Prohibition"],
            answer: 0,
            explain: "La Grande Famine, déclenchée par le mildiou de la pomme de terre, fait environ un million de morts et autant d'émigrés. Ces Irlandais emportent leurs traditions, dont Halloween, qui s'installe aux États-Unis et y devient une grande fête populaire."
        },
        {
            q: "En 1692, quelle ville du Massachusetts connaît un célèbre procès de sorcellerie, devenu le symbole de la « chasse aux sorcières » ?",
            options: ["Salem", "Boston", "Plymouth", "Providence"],
            answer: 0,
            explain: "À Salem, plus de deux cents personnes sont accusées de sorcellerie en 1692-1693, et une vingtaine sont exécutées. Le procès reste dans la mémoire américaine ; les sorcières font depuis partie de l'imagerie d'Halloween."
        },
        {
            q: "Quelle fête mexicaine des 1er et 2 novembre est inscrite par l'UNESCO au patrimoine culturel immatériel en 2008 ?",
            options: ["Le Día de Muertos (jour des morts)", "Le Cinco de Mayo", "Las Posadas", "Le carnaval de Veracruz"],
            answer: 0,
            explain: "Pour le Día de Muertos, les familles dressent des autels (ofrendas) de fleurs de cempasúchil, de pain des morts et de photographies. Cette fête mêle des traditions indigènes et la Toussaint apportée par les Espagnols ; elle n'a rien d'effrayant : on y célèbre les défunts."
        },
        {
            q: "Dans quelle décennie Halloween devient-il populaire en France ?",
            options: ["Les années 1990", "Les années 1950", "Les années 1970", "Les années 2010"],
            answer: 0,
            explain: "Halloween est resté une fête américaine, irlandaise et britannique jusqu'aux années 1990, quand le commerce, la télévision et le cinéma américains le répandent en France. Il y est donc bien plus récent que la Toussaint, fêtée depuis des siècles."
        }
    ];

    return { QUESTIONS: QUESTIONS };
}));
