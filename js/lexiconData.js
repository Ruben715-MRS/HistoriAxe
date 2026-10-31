// =========================================================================
// === HISTORIAXE — DICTIONNAIRE FRANÇAIS – HÉBREU BIBLIQUE (données du prototype) ===
// =========================================================================
// Une soixantaine de mots très fréquents de la Bible hébraïque, choisis pour que plusieurs racines aient une petite famille (מלך, דבר, שלם, לחם, אדם,
// קדש, זכר, ברך, שבת…). Chaque entrée : [mot vocalisé, transcription, catégorie, traductions (la première est la principale), racine à trois lettres
// (sans voyelles) ou null, un verset où le mot figure, remarque facultative]. La forme donnée est celle du dictionnaire : le nom au singulier,
// le verbe à l'accompli, 3e personne du masculin singulier (« il a fait »). Le verset est donné par sa référence, en numérotation hébraïque,
// sans citer le texte. Les racines sont celles des lexiques classiques (BDB, Strong), dont le sens se discute parfois : la remarque le dit.
// Transcription : ch = ש, kh = כ, ts = צ, q = ק, ḥ = ח, ʿ = ע. L'ordre des entrées est celui de l'écran quand on ne cherche rien.
// Contenu écrit à la main, à relire par une personne compétente en hébreu biblique avant extension. Voir js/lexiconCore.js pour la recherche.

(function (root, factory) {
    if (typeof module === 'object' && typeof module.exports === 'object') module.exports = factory();
    else root.LexiconData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var ENTRIES = [
        // --- Création et monde
        ['אֱלֹהִים', 'elohim', 'nom m. pl.', ['Dieu', 'dieux'], null, 'Genèse 1:1', 'Pluriel de forme, mais accordé au singulier quand il désigne le Dieu d\'Israël.'],
        ['בָּרָא', 'bara', 'verbe', ['créer'], 'ברא', 'Genèse 1:1', 'Dans la Bible, ce verbe a toujours Dieu pour sujet.'],
        ['עָשָׂה', 'ʿassa', 'verbe', ['faire', 'accomplir'], 'עשה', 'Genèse 1:7'],
        ['אָמַר', 'amar', 'verbe', ['dire'], 'אמר', 'Genèse 1:3'],
        ['שָׁמַיִם', 'chamayim', 'nom m. pl.', ['ciel', 'cieux'], null, 'Genèse 1:1'],
        ['אֶרֶץ', 'erets', 'nom f.', ['terre', 'pays'], null, 'Genèse 1:1'],
        ['מַיִם', 'mayim', 'nom m. pl.', ['eau', 'eaux'], null, 'Genèse 1:2'],
        ['אוֹר', 'or', 'nom m.', ['lumière'], 'אור', 'Genèse 1:3'],
        ['יוֹם', 'yom', 'nom m.', ['jour'], null, 'Genèse 1:5'],
        ['לַיְלָה', 'layla', 'nom m.', ['nuit'], null, 'Genèse 1:5'],
        ['רוּחַ', 'rouaḥ', 'nom f.', ['souffle', 'esprit', 'vent'], null, 'Genèse 1:2'],
        ['טוֹב', 'tov', 'adjectif', ['bon', 'bien'], 'טוב', 'Genèse 1:4'],
        ['רַע', 'raʿ', 'adjectif', ['mauvais', 'mal'], 'רעע', 'Genèse 2:9'],
        ['גָּדוֹל', 'gadol', 'adjectif', ['grand'], 'גדל', 'Genèse 1:16'],
        ['גָּדַל', 'gadal', 'verbe', ['grandir', 'devenir grand'], 'גדל', 'Genèse 21:8'],
        ['אֶחָד', 'eḥad', 'numéral', ['un', 'unique'], null, 'Deutéronome 6:4'],

        // --- L'être humain et la famille
        ['אָדָם', 'adam', 'nom m.', ['homme', 'être humain', 'Adam'], 'אדם', 'Genèse 1:26', 'Un mot de la même famille que « terre » (אֲדָמָה) : l\'être humain, tiré du sol.'],
        ['אֲדָמָה', 'adama', 'nom f.', ['terre', 'sol'], 'אדם', 'Genèse 2:7'],
        ['אָדֹם', 'adom', 'adjectif', ['rouge'], 'אדם', 'Genèse 25:30', 'La couleur de la terre rougeâtre ; aussi le nom d\'Édom, « le Roux ».'],
        ['אִישׁ', 'ich', 'nom m.', ['homme', 'mari'], null, 'Genèse 2:23'],
        ['אִשָּׁה', 'icha', 'nom f.', ['femme', 'épouse'], null, 'Genèse 2:23'],
        ['אָב', 'av', 'nom m.', ['père', 'ancêtre'], null, 'Genèse 2:24'],
        ['אֵם', 'em', 'nom f.', ['mère'], null, 'Genèse 2:24'],
        ['בֵּן', 'ben', 'nom m.', ['fils', 'enfant'], 'בנה', 'Genèse 4:25'],
        ['בַּיִת', 'bayit', 'nom m.', ['maison', 'famille'], null, 'Genèse 7:1'],
        ['שֵׁם', 'chem', 'nom m.', ['nom', 'renom'], null, 'Genèse 2:19'],
        ['נֶפֶשׁ', 'nefech', 'nom f.', ['âme', 'vie', 'personne', 'gorge'], null, 'Genèse 2:7', 'Le mot n\'est pas l\'« âme » immortelle des Grecs : il désigne l\'être vivant, ou sa vie.'],
        ['לֵב', 'lev', 'nom m.', ['cœur', 'esprit'], null, 'Genèse 6:5', 'Le cœur est le siège de la pensée et de la volonté, pas seulement des sentiments.'],
        ['חַיִּים', 'ḥayim', 'nom m. pl.', ['vie', 'vivants'], 'חיה', 'Genèse 2:7'],
        ['חָיָה', 'ḥaya', 'verbe', ['vivre'], 'חיה', 'Genèse 3:22'],
        ['מָוֶת', 'mavet', 'nom m.', ['mort'], 'מות', 'Genèse 2:17'],

        // --- Roi et royaume
        ['מֶלֶךְ', 'melekh', 'nom m.', ['roi'], 'מלך', '1 Samuel 8:5'],
        ['מָלַךְ', 'malakh', 'verbe', ['régner', 'être roi'], 'מלך', 'Exode 15:18'],
        ['מַמְלָכָה', 'mamlakha', 'nom f.', ['royaume', 'règne'], 'מלך', 'Exode 19:6', 'Dans ce verset, la forme est « mamleket » (état construit) : « un royaume de prêtres ».'],
        ['מַלְכָּה', 'malka', 'nom f.', ['reine'], 'מלך', '1 Rois 10:1'],

        // --- Parole
        ['דָּבָר', 'davar', 'nom m.', ['parole', 'chose', 'affaire'], 'דבר', 'Genèse 15:1', 'Le même mot dit « parole » et « chose » : ce que l\'on dit est aussi ce qui arrive.'],
        ['דִּבֶּר', 'diber', 'verbe (piel)', ['parler'], 'דבר', 'Genèse 12:4'],
        ['מִדְבָּר', 'midbar', 'nom m.', ['désert', 'steppe'], 'דבר', 'Exode 3:1', 'Le rattachement à cette racine est discuté : on y voit le lieu où l\'on mène (דבר) les troupeaux, la steppe de pâture.'],
        ['שָׁמַע', 'chamaʿ', 'verbe', ['entendre', 'écouter', 'obéir'], 'שמע', 'Deutéronome 6:4', 'En hébreu, écouter et obéir sont un seul verbe.'],

        // --- Paix, guerre, pain
        ['שָׁלוֹם', 'chalom', 'nom m.', ['paix', 'bien-être', 'salut'], 'שלם', 'Genèse 43:27', 'Au sens large : que tout soit en bon état, complet. C\'est aussi la formule de salutation.'],
        ['שָׁלֵם', 'chalem', 'adjectif', ['complet', 'entier', 'intègre'], 'שלם', 'Genèse 15:16'],
        ['שִׁלֵּם', 'chilem', 'verbe (piel)', ['payer', 'rendre', 'dédommager'], 'שלם', 'Exode 21:34', 'Remettre les choses « au complet » : régler une dette.'],
        ['לֶחֶם', 'leḥem', 'nom m.', ['pain', 'nourriture'], 'לחם', 'Genèse 3:19', 'Même suite de lettres que « combattre » (לָחַם) : les lexiques y voient deux racines distinctes.'],
        ['מִלְחָמָה', 'milḥama', 'nom f.', ['guerre', 'bataille'], 'לחם', 'Exode 13:17'],
        ['לָחַם', 'laḥam', 'verbe', ['combattre', 'faire la guerre'], 'לחם', 'Exode 1:10'],

        // --- Le sacré
        ['קָדוֹשׁ', 'qadoch', 'adjectif', ['saint'], 'קדש', 'Lévitique 19:2', 'Au départ : « mis à part », séparé de l\'usage ordinaire.'],
        ['קָדַשׁ', 'qadach', 'verbe', ['être saint', 'sanctifier'], 'קדש', 'Genèse 2:3'],
        ['מִקְדָּשׁ', 'miqdach', 'nom m.', ['sanctuaire', 'lieu saint'], 'קדש', 'Exode 25:8'],
        ['כֹּהֵן', 'kohen', 'nom m.', ['prêtre'], 'כהן', 'Genèse 14:18'],
        ['תּוֹרָה', 'tora', 'nom f.', ['Torah', 'enseignement', 'loi'], 'ירה', 'Exode 24:12', 'Le mot vient de « diriger, enseigner » (יָרָה) : la Torah est d\'abord une instruction, pas seulement une loi.'],
        ['יָרָה', 'yara', 'verbe', ['jeter', 'enseigner', 'montrer'], 'ירה', 'Exode 15:25', 'Dans le verset cité, la forme est celle du hifil : « il lui montra ».'],
        ['שַׁבָּת', 'chabbat', 'nom', ['chabbat', 'repos'], 'שבת', 'Exode 20:8'],
        ['שָׁבַת', 'chavat', 'verbe', ['cesser', 'se reposer'], 'שבת', 'Genèse 2:2', 'Le chabbat est, au sens propre, le jour où l\'on « cesse ».'],
        ['שָׁמַר', 'chamar', 'verbe', ['garder', 'observer', 'surveiller'], 'שמר', 'Genèse 2:15'],
        ['זָכַר', 'zakhar', 'verbe', ['se souvenir', 'se rappeler'], 'זכר', 'Genèse 8:1'],
        ['זִכָּרוֹן', 'zikaron', 'nom m.', ['mémorial', 'souvenir'], 'זכר', 'Exode 12:14'],
        ['זָכָר', 'zakhar', 'nom m.', ['mâle'], 'זכר', 'Genèse 1:27', 'Même suite de lettres que « se souvenir » ; les lexiques y voient deux racines distinctes.'],
        ['בָּרַךְ', 'barakh', 'verbe', ['bénir'], 'ברך', 'Genèse 1:22'],
        ['בְּרָכָה', 'beracha', 'nom f.', ['bénédiction'], 'ברך', 'Genèse 12:2'],
        ['בֶּרֶךְ', 'berekh', 'nom f.', ['genou'], 'ברך', 'Genèse 30:3', 'On rattache souvent « bénir » au geste de s\'agenouiller ; le lien reste débattu.'],

        // --- Savoir et aimer
        ['יָדַע', 'yadaʿ', 'verbe', ['connaître', 'savoir'], 'ידע', 'Genèse 4:1'],
        ['דַּעַת', 'daʿat', 'nom f.', ['connaissance', 'savoir'], 'ידע', 'Genèse 2:9'],
        ['אָהַב', 'ahav', 'verbe', ['aimer'], 'אהב', 'Genèse 22:2'],
        ['אַהֲבָה', 'ahava', 'nom f.', ['amour'], 'אהב', 'Deutéronome 7:8'],
        ['הָלַךְ', 'halakh', 'verbe', ['marcher', 'aller'], 'הלך', 'Genèse 12:1']
    ];

    return { ENTRIES: ENTRIES };
});
