// =========================================================================
// === GÉNÉALOGIE : LES 48 PROPHÈTES ET LA CHRONOLOGIE DES RÈGNES (données, sans DOM) ===
// =========================================================================
// Deux jeux de données pour les catégories de js/app/genealogy.js :
//  - les 48 prophètes : le Talmud en donne le nombre (Meguila 14a) sans les nommer ; la liste est celle de Rachi (Meguila 14a, « Nevoua chehoutserkha
//    ledorot »), tirée du Seder Olam : 46 noms, puis « pour deux, je ne sais pas ». Texte de Rachi lu sur Sefaria. Les versets sont ceux où l'on trouve
//    le prophète, vérifiés quand c'est dans data/tanakh ; `id` renvoie à la personne de l'arbre (null : elle n'y est pas) ;
//  - les règnes : les durées sont celles du texte (Rois, Chroniques) ; les dates absolues sont celles de quatre chronologues (Albright, Thiele, Galil,
//    Kitchen), recopiées du tableau de Wikipédia « Kings of Judah » et « Kings of Israel and Judah » ; la tradition rabbinique (Seder Olam) ne donne ici
//    que des repères, car elle tranche les règnes qui se chevauchent cas par cas.
// Contenu écrit à la main en français : **à relire par une personne compétente**. Testé dans tests/genealogyChronology.test.js.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.GenealogyChronology = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // --- Les 48 prophètes selon Rachi (Meguila 14a) ---------------------------------------------------------------------------------
    var PROPHETS48 = [
        { n: 1, fr: 'Abraham', he: 'אברהם', id: 'abraham', ref: 'Genèse 20:7' },
        { n: 2, fr: 'Isaac', he: 'יצחק', id: 'isaac', ref: 'Genèse 26:2-5' },
        { n: 3, fr: 'Jacob', he: 'יעקב', id: 'jacob', ref: 'Genèse 28:12-15 ; 35:9-12' },
        { n: 4, fr: 'Moïse', he: 'משה', id: 'moise', ref: 'Deutéronome 34:10' },
        { n: 5, fr: 'Aaron', he: 'אהרן', id: 'aaron', ref: 'Exode 7:1' },
        { n: 6, fr: 'Josué', he: 'יהושע', id: 'josue', ref: 'Josué 1:1' },
        { n: 7, fr: "Pin'has", he: 'פנחס', id: 'pinhas', ref: "Juges 2:1 (l'ange de l'Éternel, selon Rachi)" },
        { n: 8, fr: 'Elkana', he: 'אלקנה', id: 'elkana', ref: "1 Samuel 2:27 (l'homme de Dieu, selon Rachi)" },
        { n: 9, fr: 'Éli', he: 'עלי', id: 'eli', ref: '', note: 'Nommé par Rachi, sans verset précis.' },
        { n: 10, fr: 'Samuel', he: 'שמואל', id: 'samuel', ref: '1 Samuel 3:20' },
        { n: 11, fr: 'Gad (le voyant)', he: 'גד', id: null, ref: '1 Samuel 22:5 ; 2 Samuel 24:11' },
        { n: 12, fr: 'Nathan', he: 'נתן', id: 'nathan_prophete', ref: '2 Samuel 7:2 ; 12:1' },
        { n: 13, fr: 'David', he: 'דוד', id: 'david', ref: '2 Samuel 23:2' },
        { n: 14, fr: 'Salomon', he: 'שלמה', id: 'salomon', ref: '1 Rois 3:5 ; 11:9' },
        { n: 15, fr: 'Iddo', he: 'עידו', id: null, ref: "1 Rois 13:1-2 (celui qui crie contre l'autel de Béthel, selon Rachi) ; 2 Chroniques 9:29" },
        { n: 16, fr: 'Michaïhou fils de Yimla', he: 'מיכיהו בן ימלה', id: null, ref: '1 Rois 22:8' },
        { n: 17, fr: 'Abdias', he: 'עובדיה', id: null, ref: 'Abdias 1:1' },
        { n: 18, fr: 'Ahiya le Chilonite', he: 'אחיה השילוני', id: null, ref: '1 Rois 11:29' },
        { n: 19, fr: 'Jéhu fils de Hanani', he: 'יהוא בן חנני', id: null, ref: '1 Rois 16:1' },
        { n: 20, fr: 'Azaria fils d’Oded', he: 'עזריה בן עודד', id: null, ref: '2 Chroniques 15:1' },
        { n: 21, fr: 'Yahaziel, descendant de Matthania', he: 'יחזיאל', id: null, ref: '2 Chroniques 20:14' },
        { n: 22, fr: 'Éliézer fils de Dodavahou, de Marécha', he: 'אליעזר בן דודו ממרשה', id: null, ref: '2 Chroniques 20:37' },
        { n: 23, fr: 'Osée', he: 'הושע', id: 'hosea', ref: 'Osée 1:1' },
        { n: 24, fr: 'Amos', he: 'עמוס', id: 'amos', ref: 'Amos 1:1' },
        { n: 25, fr: 'Michée de Morécheth', he: 'מיכה המורשתי', id: 'micah', ref: 'Michée 1:1' },
        { n: 26, fr: 'Amots', he: 'אמוץ', id: 'amoz', ref: '2 Chroniques 25:15-16 (le prophète qui parle à Amatsia, selon Rachi)' },
        { n: 27, fr: 'Élie', he: 'אליהו', id: 'elijah', ref: '1 Rois 17:1' },
        { n: 28, fr: 'Élisée', he: 'אלישע', id: 'elisha', ref: '2 Rois 2:15' },
        { n: 29, fr: 'Jonas fils d’Amitaï', he: 'יונה בן אמיתי', id: 'jonah', ref: '2 Rois 14:25 ; Jonas 1:1' },
        { n: 30, fr: 'Isaïe', he: 'ישעיהו', id: 'isaiah', ref: 'Isaïe 1:1' },
        { n: 31, fr: 'Joël', he: 'יואל', id: 'joel_prophete', ref: 'Joël 1:1' },
        { n: 32, fr: 'Nahoum', he: 'נחום', id: 'nahum', ref: 'Nahoum 1:1' },
        { n: 33, fr: 'Habacuc', he: 'חבקוק', id: 'habakkuk', ref: 'Habacuc 1:1' },
        { n: 34, fr: 'Sophonie', he: 'צפניה', id: 'zephaniah', ref: 'Sophonie 1:1' },
        { n: 35, fr: 'Ouriyahou de Qiryat-Yéarim', he: 'אוריה מקרית יערים', id: null, ref: 'Jérémie 26:20' },
        { n: 36, fr: 'Jérémie', he: 'ירמיהו', id: 'jeremiah', ref: 'Jérémie 1:1' },
        { n: 37, fr: 'Ézéchiel', he: 'יחזקאל', id: 'ezekiel', ref: 'Ézéchiel 1:3' },
        { n: 38, fr: 'Chemaya (à la place de Daniel)', he: 'שמעיה', id: null, ref: '1 Rois 12:22-24 ; 2 Chroniques 11:2',
            note: "Le Seder Olam compte ici Daniel. Rachi l'écarte (Meguila 3a : les autres sont prophètes, lui non) et le remplace par Chemaya, qui parle à Roboam." },
        { n: 39, fr: 'Baruch', he: 'ברוך', id: null, ref: 'Jérémie 36:4' },
        { n: 40, fr: 'Nériya', he: 'נריה', id: null, ref: 'Jérémie 32:12' },
        { n: 41, fr: 'Seraya fils de Nériya', he: 'שריה', id: null, ref: 'Jérémie 51:59' },
        { n: 42, fr: 'Mahseya', he: 'מחסיה', id: null, ref: 'Jérémie 32:12' },
        { n: 43, fr: 'Aggée', he: 'חגי', id: 'haggai', ref: 'Aggée 1:1' },
        { n: 44, fr: 'Zacharie', he: 'זכריה', id: 'zechariah', ref: 'Zacharie 1:1' },
        { n: 45, fr: 'Malachie', he: 'מלאכי', id: null, ref: 'Malachie 1:1' },
        { n: 46, fr: 'Mardochée Bilchan', he: 'מרדכי בלשן', id: 'mordechai', ref: 'Esther 2:5 ; Esdras 2:2' },
        { n: 47, fr: 'Deux prophètes que Rachi ne connaît pas', he: 'שנים לא ידעתי', id: null, ref: '', unknown: 2,
            note: 'Rachi ne nomme que 46 prophètes et écrit : « pour deux, je ne sais pas ». Les 48 comptent donc ces deux-là.' }
    ];
    var PROPHETS48_SOURCE = 'Rachi, Meguila 14a (« Nevoua chehoutserkha ledorot »), d\'après le Seder Olam';

    // --- Les règnes -----------------------------------------------------------------------------------------------------------
    // Pour chaque roi : l'identifiant dans l'arbre (null : il n'y est pas), le nom, la durée selon le texte, et les dates (av. J.-C.) de quatre chronologues.
    var SCHOLARS = ['thiele', 'albright', 'galil', 'kitchen'];
    var SCHOLAR_NAMES = { thiele: 'Thiele', albright: 'Albright', galil: 'Galil', kitchen: 'Kitchen' };
    function k(id, fr, length, albright, thiele, galil, kitchen) {
        return { id: id, fr: fr, length: length, dates: { albright: albright, thiele: thiele, galil: galil, kitchen: kitchen } };
    }
    var JUDAH = [
        k('rehoboam', 'Roboam', '17 ans', '922–915', '931–913', '931–914', '931–915'),
        k('abijam', 'Abija', '3 ans', '915–913', '913–911', '914–911', '915–912'),
        k('asa_roi', 'Asa', '41 ans', '913–873', '911–870', '911–870', '912–871'),
        k('josaphat', 'Josaphat', '25 ans', '873–849', '870–848', '870–845', '871–849'),
        k('joram_roi', 'Joram', '8 ans', '849–842', '848–841', '851–843', '849–842'),
        k('achazia', 'Achazia', '1 an', '842', '841', '843–842', '842–841'),
        k('athalie', 'Athalie (reine)', '6 ans', '842–837', '841–835', '842–835', '841–835'),
        k('joas', 'Joas', '40 ans', '837–800', '835–796', '835–802', '835–796'),
        k('amatsia', 'Amatsia', '29 ans', '800–783', '796–767', '805–776', '796–776'),
        k('azaria', 'Ozias (Azaria)', '52 ans', '783–742', '767–740', '788–736', '776–736'),
        k('jotham_roi', 'Jotham', '16 ans', '742–735', '740–732', '758–742', '750–735/30'),
        k('achaz', 'Achaz', '16 ans', '735–715', '732–716', '742–726', '735/31–715'),
        k('ezechias', 'Ézéchias', '29 ans', '715–687', '716–687', '726–697', '715–687'),
        k('manasse_roi', 'Manassé', '55 ans', '687–642', '687–643', '697–642', '687–642'),
        k('amon_roi', 'Amon', '2 ans', '642–640', '643–641', '642–640', '642–640'),
        k('josias', 'Josias', '31 ans', '640–609', '641–609', '640–609', '640–609'),
        k('shallum_josias', 'Yehoachaz (Schallum)', '3 mois', '609', '609', '609', '609'),
        k('jehoiakim', 'Yehoyakim (Jojakim)', '11 ans', '609–598', '609–598', '609–598', '609–598'),
        k('jeconiah', 'Yehoyakhin (Jéconias)', '3 mois et 10 jours', '598', '598', '598–597', '598–597'),
        k('zedekiah', 'Sédécias', '11 ans', '597–587', '597–586', '597–586', '597–586')
    ];
    var ISRAEL = [
        k('jeroboam', 'Jéroboam', '22 ans', '922–901', '931–910', '931–909', '931–911'),
        k('nadab_jer', 'Nadab', '2 ans', '901–900', '910–909', '909–908', '911–910'),
        k('baasha', 'Baasha', '24 ans', '900–877', '909–886', '908–885', '910–887'),
        k('elah_israel', 'Éla', '2 ans', '877–876', '886–885', '885–884', '887–886'),
        k('zimri', 'Zimri', '7 jours', '876', '885', '884', '886'),
        k('omri', 'Omri', '12 ans', '876–869', '885–874', '884–873', '886–875'),
        k('achab', 'Achab', '22 ans', '869–850', '874–853', '873–852', '875–853'),
        k('achazia_israel', 'Achazia', '2 ans', '850–849', '853–852', '852–851', '853–852'),
        k('joram_israel', 'Joram', '12 ans', '849–842', '852–841', '851–842', '852–841'),
        k('jehu', 'Jéhu', '28 ans', '842–815', '841–814', '842–815', '841–814'),
        k('jehoachaz_israel', 'Yehoachaz', '17 ans', '815–801', '814–798', '819–804', '814–806'),
        k('joas_israel', 'Joas', '16 ans', '801–786', '798–782', '805–790', '806–791'),
        k('jeroboam_ii', 'Jéroboam II', '41 ans', '786–746', '782–753', '790–750', '791–750'),
        k(null, 'Zacharie', '6 mois', '746', '753', '750–749', '750'),
        k(null, 'Challoum', '1 mois', '745', '752', '749', '749'),
        k(null, 'Menahem', '10 ans', '745–738', '752–742', '749–738', '749–739'),
        k(null, 'Pekahya', '2 ans', '738–737', '742–740', '738–736', '739–737'),
        k(null, 'Pekah', '20 ans', '737–732', '740–732', '736–732', '737–732'),
        k(null, 'Osée', '9 ans', '732–722', '732–722', '732–722', '732–722')
    ];
    var CHRONOLOGY_SOURCE = 'Durées : 1 et 2 Rois, 2 Chroniques. Dates : tableaux de Wikipédia (Kings of Judah ; Kings of Israel and Judah), d\'après Albright, Thiele, Galil et Kitchen.';

    // --- Les repères des deux datations ---------------------------------------------------------------------------------------
    // La tradition rabbinique (Seder Olam) compte les années depuis la création, et place l'an 1 en 3761 av. J.-C. : l'année N de la création est donc
    // 3761 − N av. J.-C. (le début de l'année, à Tichri). Les historiens datent d'après les sources assyriennes et babyloniennes.
    var CREATION_OFFSET = 3761;
    function bce(am) { return CREATION_OFFSET - am; }
    var ANCHORS = [
        { id: 'exodus', am: 2448, historians: 'XIIIe siècle av. J.-C. (très discuté)', ref: 'Seder Olam' },
        { id: 'david', am: 2884, historians: 'vers 1010 av. J.-C.', ref: '2 Samuel 5:4' },
        { id: 'temple', am: 2928, historians: 'vers 966 av. J.-C.', ref: '1 Rois 6:1 ; Seder Olam 15' },
        { id: 'division', am: 2964, historians: '931 av. J.-C.', ref: '1 Rois 11:42' },
        { id: 'destruction', am: 3338, historians: '586 av. J.-C.', ref: '2 Rois 25:8-9 ; Seder Olam 28' }
    ];
    // Le Seder Olam fixe ces années, mais pas chaque roi : il traite les règnes qui se chevauchent cas par cas (par exemple Ozias et Jotham, Seder Olam 19).

    function dateOf(king, scholar) { return king.dates[scholar] || king.dates.thiele; }
    function anchorBce(a) { return bce(a.am); }

    return { PROPHETS48: PROPHETS48, PROPHETS48_SOURCE: PROPHETS48_SOURCE, SCHOLARS: SCHOLARS, SCHOLAR_NAMES: SCHOLAR_NAMES, JUDAH: JUDAH, ISRAEL: ISRAEL,
        CHRONOLOGY_SOURCE: CHRONOLOGY_SOURCE, ANCHORS: ANCHORS, CREATION_OFFSET: CREATION_OFFSET, bce: bce, dateOf: dateOf, anchorBce: anchorBce };
}));
