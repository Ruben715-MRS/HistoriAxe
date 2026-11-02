// =========================================================================
// === HISTORIAXE — DICTIONNAIRE FRANÇAIS – ARAMÉEN (GUÉMARA) (données) ===
// =========================================================================
// FICHIER GÉNÉRÉ par scripts/gemara/build.py : ne pas le modifier à la main. Les mots se corrigent dans scripts/gemara/entries.tsv,
// puis on relance l'assemblage (voir scripts/gemara/README.md).
//
// Chaque entrée : [mot vocalisé, transcription, catégorie, traductions (la première est la principale), racine à trois lettres ou null,
//    origine (araméen, hébreu ou commun), remarque ou null, formes écrites (consonnes seules, séparées par des espaces),
//    équivalent hébreu (consonnes seules) ou null, palier (1 essentiel, 2 courant, 3 spécialisé)]
// Chaque abréviation : [sigle, développé vocalisé, transcription, traductions (la première est la principale), catégorie,
//    mot lié (consonnes du mot de ENTRIES, sans espace) ou null, remarque ou null]

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();
    else root.GemaraData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var CATEGORIES = ["question", "reponse", "connecteur", "source", "raisonnement", "droit"];
    var ABBR_CATEGORIES = ["question", "raisonnement", "source", "texte", "droit"];

    var ENTRIES = [
        ["מַאי", "maï", "question", ["quoi ?", "que ?", "qu’est-ce que ?"], null, "araméen", "Le mot interrogatif le plus fréquent de la Guémara : l’équivalent araméen de מַה. Il ouvre la plupart des questions (« qu’est-ce que c’est ? », « que veut dire… ? »).", "", "מה", 1],
        ["מַאי טַעְמָא", "maï taʿma", "question", ["quelle en est la raison ?", "pourquoi ?"], null, "araméen", "On l’écrit souvent en abrégé : מ״ט. On demande ainsi à un maître de justifier son avis. Littéralement : « quel est le goût (le sens) ? ».", "", null, 1],
        ["אֲמַאי", "amaï", "question", ["pourquoi ?", "à quel titre ?"], null, "araméen", "Littéralement « à cause de quoi ? ». Il introduit une objection : « mais pourquoi alors… ? ».", "", null, 1],
        ["מִנָּלַן", "minalan", "question", ["d’où le savons-nous ?", "d’où cela vient-il ?"], null, "araméen", "On demande la source d’une règle, en général un verset. Littéralement : « d’où (vient-il) à nous ? ».", "", null, 1],
        ["מַאן", "man", "question", ["qui ?"], null, "araméen", "Surtout dans la formule « מַאן תָּנָא ? » : « qui a enseigné (cette Michna) ? », c’est-à-dire : de quel maître est cet avis ?", "", "מי", 1],
        ["מַאי שְׁנָא", "maï chena", "question", ["en quoi est-ce différent ?", "pourquoi diffère-t-il ?"], null, "araméen", "Question de distinction : on demande pourquoi deux cas voisins reçoivent un traitement différent.", "", null, 2],
        ["לֵימָא", "leïma", "question", ["disons ?", "est-ce à dire que… ?"], "אמר", "araméen", "De la même famille que « dire » (אָמַר). On propose une hypothèse sous forme de question : « Disons que ces maîtres divergent sur… ? ».", "לימא נימא", null, 2],
        ["אִיבַּעְיָא לְהוּ", "ibaʿya léhou", "question", ["ils se sont demandé", "on a posé la question"], "בעי", "araméen", "Formule qui introduit une question restée ouverte, posée par les maîtres de l’étude. Racine בעי : « demander, chercher ».", "איבעיא איבעיא להו בעי בעו", null, 2],
        ["קַשְׁיָא", "kachya", "reponse", ["c’est difficile", "objection"], "קשי", "araméen", "Le mot de l’objection : « קַשְׁיָא » (« voilà qui pose difficulté »). Voisin de l’hébreu קָשֶׁה, « dur ».", "קשיא קשיה קשיא ליה", "קשה", 1],
        ["פְּשִׁיטָא", "pchita", "reponse", ["c’est évident", "c’est simple"], "פשט", "araméen", "On l’emploie aussi pour dire qu’une question n’avait pas lieu d’être : « mais c’est évident ! ».", "פשיטא פשיט", null, 1],
        ["תְּיוּבְתָּא", "tyouvta", "reponse", ["réfutation", "preuve contraire"], "תוב", "araméen", "Une objection décisive, qui réfute l’avis qu’on soutenait. Le mot vient de la racine du retour : on est obligé de « revenir » sur son avis.", "תיובתא תיובתיה", "שוב", 2],
        ["תֵּיקוּ", "teïkou", "reponse", ["que cela reste (sans réponse)", "question laissée ouverte"], null, "araméen", "Quand une question n’a pas de réponse, la Guémara écrit : « תֵּיקוּ ». On l’explique souvent comme « que cela reste en place » ; la tradition y a aussi lu un sigle plein d’espoir : Élie le Tichbi résoudra les difficultés et les questions.", "", null, 1],
        ["בְּרָם", "baram", "reponse", ["mais", "cependant", "en revanche"], null, "araméen", "Il introduit une réserve ou une distinction : « mais pour ce qui est de… ». Moins courant que אֶלָּא.", "", null, 2],
        ["אַדְּרַבָּה", "adraba", "reponse", ["au contraire"], null, "araméen", "On l’emploie pour renverser un argument : « au contraire, c’est plutôt ceci qui… ».", "אדרבה", null, 2],
        ["הָא", "ha", "connecteur", ["ceci", "voici", "or"], null, "araméen", "Mot de liaison très employé : « or voici que… ». Souvent en couple avec הָא (« celui-ci… celui-là ») pour opposer deux cas.", "הא והא", null, 1],
        ["הָכָא", "hakha", "connecteur", ["ici", "dans ce cas"], null, "araméen", "« Ici » désigne le cas qu’on étudie. Il s’oppose à הָתָם : « ici… là-bas ».", "הכא והכא", null, 1],
        ["הָתָם", "hatam", "connecteur", ["là-bas", "dans l’autre cas"], null, "araméen", "« Là-bas » renvoie à un autre cas, ou à un autre enseignement, cité pour comparer. Il s’oppose à הָכָא.", "התם והתם", null, 1],
        ["הַשְׁתָּא", "hachta", "connecteur", ["maintenant", "or maintenant"], null, "araméen", "Fréquent dans les raisonnements a fortiori : « maintenant, si… à plus forte raison… ».", "השתא והשתא", null, 2],
        ["אִיכָּא", "ika", "connecteur", ["il y a", "il existe"], null, "araméen", "Remplace l’hébreu יֵשׁ. Il peut introduire : « il y a ceux qui disent… ».", "איכא אית איתא", "יש", 1],
        ["לֵיכָּא", "leïka", "connecteur", ["il n’y a pas", "il n’existe pas"], null, "araméen", "Contraire de אִיכָּא. Formé de לָא (« non ») et אִיכָּא.", "ליכא לית", "אין", 1],
        ["לָא", "la", "connecteur", ["non", "ne… pas"], null, "commun", "Identique en hébreu et en araméen.", "לא", "לא", 1],
        ["אִי", "i", "connecteur", ["si", "ou bien"], null, "araméen", "L’équivalent araméen de אִם. Il introduit une condition ou une alternative : « si… sinon… ».", "אי", "אם", 1],
        ["אֶלָּא", "ela", "connecteur", ["mais", "sinon", "plutôt"], null, "commun", "Il introduit une correction : « non pas… mais plutôt… ».", "אלא", null, 1],
        ["דְּ־", "de-", "connecteur", ["qui", "que", "de", "parce que"], null, "araméen", "Un préfixe, jamais un mot isolé : l’araméen ד correspond à l’hébreu אֲשֶׁר et à שֶׁ. Il est collé au mot suivant : דְּאָמַר (« qui a dit »).", "", "אשר", 1],
        ["אָמַר", "amar", "source", ["dire", "il a dit"], "אמר", "commun", "La formule la plus fréquente de la Guémara : « אָמַר רַב » (« Rav a dit »). Toute citation commence par elle.", "אמר אמרי אמרו אמרה אמרת אמרינן אמרינהו אמינא אימא", "אמר", 1],
        ["תָּנוּ רַבָּנַן", "tanou rabanan", "source", ["nos maîtres ont enseigné"], "תנה", "araméen", "Formule d’introduction d’une braïta, un enseignement des Tannaïm qui ne figure pas dans la Michna. On l’écrit souvent : ת״ר.", "תנו רבנן", null, 1],
        ["תַּנְיָא", "tanya", "source", ["il a été enseigné"], "תנה", "araméen", "On cite une braïta (ou un passage de la Michna) à l’appui d’un avis. Racine « enseigner » (תנה), parente de l’hébreu שָׁנָה.", "תניא תנינא תנן תנא", null, 1],
        ["מַתְנִיתִין", "matnitin", "source", ["notre Michna", "la Michna que nous avons"], "תנה", "araméen", "Le texte de la Michna sur lequel s’ouvre chaque passage de la Guémara. Le mot est de la racine « enseigner ».", "מתניתין", null, 1],
        ["גְּמָרָא", "guemara", "source", ["étude", "enseignement transmis", "le Talmud"], "גמר", "araméen", "À l’origine, l’enseignement transmis de bouche à oreille, par opposition à la Michna. Racine גמר : « achever, apprendre ».", "גמרא גמרי גמר", null, 1],
        ["רַבָּנַן", "rabanan", "source", ["les Sages", "nos maîtres"], null, "araméen", "Désigne les maîtres dans leur ensemble, face à un avis individuel. On y lit généralement l’avis de la majorité.", "רבנן", null, 1],
        ["כּוּלֵּי עָלְמָא", "koulé ʿalma", "source", ["tout le monde", "tous les maîtres (sont d’accord)"], null, "araméen", "Signale l’unanimité : « tous sont d’accord sur ce point ; la divergence porte sur autre chose ».", "כולי עלמא", null, 1],
        ["קָסָבַר", "kasavar", "raisonnement", ["il est d’avis que", "il pense que"], "סבר", "araméen", "On explique l’avis d’un maître en disant de quel principe il part.", "קסבר סבר סברי", null, 2],
        ["סְבָרָא", "sevara", "raisonnement", ["raisonnement", "logique", "bon sens"], "סבר", "araméen", "S’oppose à un verset (קְרָא) : une règle peut s’appuyer sur la logique plutôt que sur le texte. De la racine « penser ».", "סברא סברי", null, 1],
        ["שְׁמַע מִינַּהּ", "chema minah", "raisonnement", ["apprends-en que", "on en déduit que"], null, "araméen", "Conclusion qu’on tire d’un passage. On l’abrège : ש״מ.", "שמע מינה", null, 1],
        ["כְּגוֹן", "kégon", "raisonnement", ["par exemple", "comme dans le cas de"], null, "araméen", "Introduit un exemple ou un cas concret qui illustre la règle.", "כגון", null, 1],
        ["חַיָּיב", "ḥayav", "droit", ["tenu", "redevable", "passible"], "חוב", "hébreu", "Mot juridique de l’hébreu talmudique : celui qui doit payer, offrir un sacrifice ou subir la peine prévue.", "חייב חייבין חייבי", null, 1],
        ["פָּטוּר", "patour", "droit", ["exempt", "quitte", "non tenu"], "פטר", "hébreu", "Contraire de חַיָּיב : il n’a ni dette ni peine, ou il est dispensé d’un commandement.", "פטור פטורין פטרו", null, 1]
    ];

    var ABBREVIATIONS = [
        ["מ״ט", "מַאי טַעְמָא", "maï taʿma", ["quelle en est la raison ?", "pourquoi ?"], "question", "מאיטעמא", "On demande à un maître de justifier son avis."],
        ["ק״ו", "קַל וָחוֹמֶר", "kal vaḥomer", ["raisonnement a fortiori", "à plus forte raison"], "raisonnement", null, "Littéralement « léger et lourd » : ce qui vaut dans un cas léger vaut a fortiori dans un cas plus grave. C’est la première des treize règles d’interprétation de Rabbi Ichmaël."],
        ["ג״ש", "גְּזֵרָה שָׁוָה", "guezéra chava", ["analogie verbale", "règle d’analogie"], "raisonnement", null, "Deux versets qui emploient le même mot s’éclairent l’un l’autre : la règle d’un cas s’applique à l’autre."],
        ["כ״ש", "כָּל שֶׁכֵּן", "kol chekén", ["à plus forte raison"], "raisonnement", null, "Voisin de ק״ו : il conclut d’un cas à un autre, plus fort encore."],
        ["ה״ה", "הוּא הַדִּין", "hou hadin", ["il en va de même", "c’est la même règle"], "raisonnement", null, "Littéralement « c’est le même jugement » : la règle énoncée pour un cas vaut aussi pour un autre."],
        ["ה״נ", "הָכִי נַמִּי", "hakhi nami", ["de même", "c’est aussi le cas"], "raisonnement", null, "Une réponse qui confirme : « en effet, c’est la même chose ici »."],
        ["ס״ד", "סָלְקָא דַּעְתָּךְ", "salka daʿtakh", ["on pourrait penser", "il te vient à l’esprit"], "raisonnement", null, "Littéralement « cela monte à ton esprit ». Introduit une hypothèse, que la suite du passage corrige en général."],
        ["ה״א", "הֲוָה אֲמִינָא", "havé aminna", ["j’aurais pensé"], "raisonnement", null, "On présente ce qu’on aurait pensé avant d’entendre l’enseignement qui vient."],
        ["ל״ש", "לָא שְׁנָא", "la chena", ["il n’y a pas de différence"], "raisonnement", null, "Souvent en couple : « לָא שְׁנָא… וְלָא שְׁנָא » (« peu importe que… ou que… »)."],
        ["ה״ק", "הָכִי קָאָמַר", "hakhi kaamar", ["voici ce qu’il dit", "il veut dire ainsi"], "raisonnement", null, "Introduit une explication qui précise le sens d’une phrase."],
        ["אע״פ", "אַף עַל פִּי", "af ʿal pi", ["bien que", "même si"], "raisonnement", null, "Une concession : « même si… »."],
        ["ת״ר", "תָּנוּ רַבָּנַן", "tanou rabanan", ["nos maîtres ont enseigné"], "source", "תנורבננ", "Introduit une braïta, un enseignement des Tannaïm qui ne figure pas dans la Michna."],
        ["ש״מ", "שְׁמַע מִינַּהּ", "chema minah", ["apprends-en que", "on en déduit que"], "source", "שמעמינה", "La conclusion qu’on tire d’un passage."],
        ["ת״ש", "תָּא שְׁמַע", "ta chema", ["viens et entends", "voici une preuve"], "source", null, "Introduit une preuve tirée d’un enseignement, pour trancher une question."],
        ["ת״ק", "תַּנָּא קַמָּא", "tana kama", ["le premier Tanna", "le premier avis"], "source", null, "Le maître dont l’avis est cité en premier dans une Michna ou une braïta, avant qu’un autre ne le conteste."],
        ["מ״ד", "מַאן דְּאָמַר", "man déamar", ["celui qui dit", "selon l’avis que…"], "source", null, "Désigne une opinion sans nommer son auteur : « selon celui qui dit que… »."],
        ["כ״ע", "כּוּלֵּי עָלְמָא", "koulé ʿalma", ["tout le monde", "tous les maîtres"], "source", "כוליעלמא", "Signale l’unanimité : tous sont d’accord, et la divergence porte sur autre chose."],
        ["ב״ה", "בֵּית הִלֵּל", "beit hillel", ["l’école de Hillel"], "source", null, "Avec ב״ש, les deux grandes écoles de l’époque du Second Temple. La règle suit en général Beit Hillel."],
        ["ב״ש", "בֵּית שַׁמַּאי", "beit chamaï", ["l’école de Chammaï"], "source", null, "Voir ב״ה."],
        ["ש״ס", "שִׁשָּׁה סְדָרִים", "chicha sédarim", ["les six ordres", "le Talmud"], "texte", null, "Les six ordres de la Michna ; par extension, tout le Talmud."],
        ["ב״ק", "בָּבָא קַמָּא", "bava kama", ["Bava Kama (« la première porte »)"], "texte", null, "Traité du Talmud sur les dommages."],
        ["ב״מ", "בָּבָא מְצִיעָא", "bava métsia", ["Bava Metsia (« la porte du milieu »)"], "texte", null, "Traité du Talmud sur les litiges d’argent et d’objets trouvés ou confiés."],
        ["ב״ב", "בָּבָא בַּתְרָא", "bava batra", ["Bava Batra (« la dernière porte »)"], "texte", null, "Traité du Talmud sur la propriété, les ventes et les successions."],
        ["ע״ז", "עֲבוֹדָה זָרָה", "avoda zara", ["idolâtrie", "traité Avoda Zara"], "texte", null, null],
        ["ר״ה", "רֹאשׁ הַשָּׁנָה", "roch hachana", ["Nouvel An", "traité Roch Hachana"], "texte", null, null],
        ["ע״א", "עַמּוּד א", "ʿamoud alef", ["recto (première face d’un feuillet)"], "texte", null, "Dans une référence comme « בבא קמא ב ע״א » : feuillet 2, première face."],
        ["ע״ב", "עַמּוּד ב", "ʿamoud bet", ["verso (seconde face d’un feuillet)"], "texte", null, "Voir ע״א."],
        ["ד״ה", "דִּבּוּר הַמַּתְחִיל", "dibour hamatḥil", ["début de citation"], "texte", null, "Les commentaires de Rachi et des Tossafistes ouvrent chaque remarque par les premiers mots du passage commenté."],
        ["ע״כ", "עַד כָּאן", "ʿad kan", ["jusqu’ici"], "texte", null, "Marque la fin d’une citation."],
        ["ה״ג", "הָכִי גָּרְסִינַן", "hakhi garsinan", ["ainsi nous lisons"], "texte", null, "Dans un commentaire, l’auteur indique la leçon du texte qu’il retient."],
        ["ד״א", "דָּבָר אַחֵר", "davar aḥer", ["autre explication", "autre chose"], "texte", null, "Introduit une seconde explication."],
        ["ס״ת", "סֵפֶר תּוֹרָה", "séfer tora", ["rouleau de la Torah"], "texte", null, null],
        ["וכו׳", "וְכוּלֵּי", "vékoulé", ["et le reste", "et ainsi de suite"], "texte", null, "On cite le début d’un passage et on abrège la suite."],
        ["ב״ד", "בֵּית דִּין", "beit din", ["tribunal rabbinique", "cour de justice"], "droit", null, null],
        ["מ״ע", "מִצְוַת עֲשֵׂה", "mitsvat ʿassé", ["commandement positif"], "droit", null, "Un « tu feras ». Son contraire : ל״ת."],
        ["ל״ת", "לֹא תַעֲשֶׂה", "lo taʿassé", ["commandement négatif", "interdiction"], "droit", null, "Un « tu ne feras pas ». Son contraire : מ״ע."]
    ];

    return { CATEGORIES: CATEGORIES, ABBR_CATEGORIES: ABBR_CATEGORIES, ENTRIES: ENTRIES, ABBREVIATIONS: ABBREVIATIONS };
});
