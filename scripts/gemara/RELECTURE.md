# Relecture des remarques du dictionnaire araméen

Ce document est produit par `scripts/gemara/relecture.py` à partir des fichiers de données. Le relancer après chaque lot le met à jour.

## Comment relire

Les remarques ont été écrites de mémoire, sans édition du Talmud sous les yeux. Chacune est classée selon ce qu'elle affirme :

- **A, à vérifier d'abord** : elle cite un passage du Talmud (traité, chapitre et mishna, ou page) ou attribue un avis à un sage ou à une école. Il faut comparer à l'édition : le renvoi est-il exact, l'avis est-il bien celui de cette personne ?
- **B, vérification rapide** : elle cite un verset de la Bible ou renvoie à un chapitre entier.
- **C, relecture de sens** : une simple définition, sans référence ni attribution.

Pour chaque remarque, dites-moi : « exact », « à corriger : … », ou « à supprimer ». Je modifie alors les fichiers de données et je republie.

**Total : 360 remarques en A, 322 en B, 767 en C**, plus 6 lignes sans remarque.

## Vue d'ensemble

| Section | A | B | C | Sans remarque |
|---|---:|---:|---:|---:|
| Poser une question | 0 | 2 | 18 | 0 |
| Répondre | 1 | 2 | 13 | 0 |
| Relier les idées | 0 | 3 | 81 | 0 |
| Citer une source | 2 | 4 | 13 | 0 |
| Raisonner | 0 | 1 | 10 | 0 |
| Droit | 1 | 2 | 44 | 0 |
| Verbes courants | 2 | 3 | 96 | 0 |
| Personnes, famille, temps, nombres | 1 | 1 | 76 | 0 |
| Vie quotidienne | 1 | 1 | 125 | 0 |
| Berakhot (prière et bénédictions) | 13 | 10 | 24 | 0 |
| Chabbat | 11 | 7 | 61 | 0 |
| Pessahim | 25 | 9 | 15 | 0 |
| Bava Metsia | 16 | 12 | 23 | 0 |
| Sanhédrin | 28 | 5 | 9 | 0 |
| Bava Batra | 3 | 19 | 14 | 0 |
| Guittin | 11 | 8 | 14 | 0 |
| Ketoubot | 14 | 12 | 7 | 0 |
| Yoma | 11 | 10 | 3 | 0 |
| Taanit | 12 | 8 | 3 | 0 |
| Soukka | 22 | 9 | 2 | 0 |
| Baba Kama | 11 | 16 | 3 | 0 |
| Roch Hachana | 27 | 5 | 0 | 0 |
| Moed Katan | 13 | 7 | 3 | 0 |
| Yevamot | 12 | 7 | 2 | 0 |
| Avoda Zara (idolâtrie, rapports avec les nations) | 17 | 14 | 5 | 0 |
| Kodachim (sacrifices, abattage, Temple) | 11 | 66 | 13 | 0 |
| Taharot (pureté et impureté) | 9 | 39 | 14 | 0 |
| Zeraïm (agriculture, dîmes, Terre d'Israël) | 1 | 32 | 46 | 0 |
| Sages (biographies) | 62 | 4 | 2 | 0 |
| Abréviations | 9 | 4 | 28 | 6 |

## Ordre conseillé

1. Les **sages** : une erreur de date, de maître ou de disciple se répète dans plusieurs fiches et dans le jeu.
2. Les remarques **A des lots récents** (Soukka, Baba Kama, Roch Hachana, Moed Katan, Yevamot), dont les références de mishna sont les moins sûres.
3. Les remarques A des autres traités, puis les B et les C.

## Sages

| Prio | Nom | Français | Période | Biographie |
|---|---|---|---|---|
| A | אַנְטִיגְנוֹס אִישׁ סוֹכוֹ | Antigonos de Sokho | IIIᵉ – IIᵉ siècle av. J.-C. | Il reçut la tradition de Chimon HaTsadik (Avot 1:3). On lui attribue : « Ne soyez pas comme des serviteurs qui servent leur maître pour recevoir une récompense ; soyez comme ceux qui le servent sans en attendre une ». |
| A | יוֹסֵי בֶּן יוֹעֶזֶר | Yossi ben Yoezer | IIᵉ siècle av. J.-C. | Premier des « paires » (zougot) de maîtres, avec Yossi ben Yohanan. Avot 1:4 : « Que ta maison soit un lieu de rencontre pour les sages ; couvre-toi de la poussière de leurs pieds ». |
| A | יְהוֹשֻׁעַ בֶּן פְּרַחְיָה | Yehoshoua ben Perahia | IIᵉ – Iᵉʳ siècle av. J.-C. | Avot 1:6 : « Fais-toi un maître, acquiers-toi un compagnon, et juge chaque homme à son avantage ». Il forme une paire avec Nittaï d’Arbel. |
| A | נִתַּאי הָאַרְבֵּלִי | Nittaï d’Arbel | IIᵉ – Iᵉʳ siècle av. J.-C. | Avot 1:7 : « Éloigne-toi du mauvais voisin, ne t’associe pas au méchant et ne désespère pas de la rétribution ». Il forme une paire avec Yehoshoua ben Perahia. |
| A | שִׁמְעוֹן בֶּן שֶׁטַח | Chimon ben Chétah | Iᵉʳ siècle av. J.-C. | Selon le Talmud, frère de la reine Chélomtsion (Berakhot 48a). On lui attribue l’institution de la ketouba, l’acte qui protège l’épouse (Ketoubot 82b). Avot 1:9 : « Examine bien les témoins ». |
| A | שְׁמַעְיָה | Chémaya | Iᵉʳ siècle av. J.-C. | Avot 1:10 : « Aime le travail, hais la domination, ne te fais pas connaître des autorités ». Selon le Talmud (Yoma 71b), lui et Avtalyon descendaient de convertis. Maître de Hillel. |
| A | אַבְטַלְיוֹן | Avtalyon | Iᵉʳ siècle av. J.-C. | Avot 1:11 : « Sages, soyez prudents dans vos paroles ». Avec Chémaya, il forme la dernière paire de maîtres avant Hillel et Chammaï. Maître de Hillel. |
| A | חוֹנִי הַמְעַגֵּל | Honi HaMéaguel | Iᵉʳ siècle av. J.-C. | Selon le Talmud (Taanit 23a), il traça un cercle et jura de n’en pas sortir avant que Dieu n’envoie la pluie, qui tomba. Chimon ben Chétah lui reprocha son audace, tout en reconnaissant son crédit auprès de Dieu. |
| A | הִלֵּל | Hillel | fin du Iᵉʳ siècle av. J.-C. – début du Iᵉʳ siècle | Venu de Babylonie à Jérusalem, il y vécut très pauvre pour pouvoir étudier. Fondateur de l’école de Beit Hillel, dont l’avis l’emporte le plus souvent. On lui attribue la formule : « Ce qui t’est odieux, ne le fais pas à ton prochain : c’est toute la Torah, le reste n’est que commentaire » (Chabbat 31a). |
| A | שַׁמַּאי | Chammaï | fin du Iᵉʳ siècle av. J.-C. – début du Iᵉʳ siècle | Contemporain de Hillel et fondateur de l’école de Beit Chammaï, en général plus stricte que celle de Hillel. Le Talmud le montre exigeant, en contraste avec la patience de Hillel (Chabbat 31a). |
| A | רַבָּן גַּמְלִיאֵל הַזָּקֵן | Rabban Gamliel l’Ancien | Iᵉʳ siècle | Selon la tradition, petit-fils de Hillel et Nassi au Iᵉʳ siècle. On lui attribue des ordonnances (takanot) pour la bonne marche de la société, notamment à propos du divorce et des témoins. |
| A | חֲנִינָא בֶּן דּוֹסָא | Rabbi Hanina ben Dossa | Iᵉʳ siècle | Connu pour sa piété et ses miracles. Selon le Talmud (Taanit 24b), une voix céleste dit : « Le monde entier est nourri par la vertu de Hanina, mon fils, et Hanina se contente d’une mesure de caroubes d’un vendredi à l’autre ». |
| A | רַבָּן גַּמְלִיאֵל דְּיַבְנֶה | Rabban Gamliel de Yavné | fin du Iᵉʳ – début du IIᵉ siècle | Nassi (président) de l’académie de Yavné à la fin du Iᵉʳ siècle. Le Talmud raconte qu’il fut destitué un temps après un conflit avec Rabbi Yehoshua, puis rétabli (Berakhot 27b). |
| A | רַבִּי אֱלִיעֶזֶר בֶּן הוּרְקָנוֹס | Rabbi Eliezer ben Hyrcanus | fin du Iᵉʳ – début du IIᵉ siècle | Disciple de Rabban Yohanan ben Zakkaï, attaché à la tradition reçue telle quelle. Dans le récit du « four d’Akhnaï » (Bava Metsia 59b), ses collègues refusent de suivre son avis malgré les prodiges qu’il invoque : la Torah « n’est plus dans le ciel ». |
| A | רַבִּי יְהוֹשֻׁעַ בֶּן חֲנַנְיָה | Rabbi Yehoshua ben Hananya | fin du Iᵉʳ – début du IIᵉ siècle | Disciple de Rabban Yohanan ben Zakkaï, souvent en désaccord avec Rabbi Eliezer, son collègue. Le Talmud le montre conciliant, et lui prête des réponses aux questions de non-Juifs, notamment des Romains. |
| A | רַבִּי אֶלְעָזָר בֶּן עֲזַרְיָה | Rabbi Elazar ben Azaria | fin du Iᵉʳ – début du IIᵉ siècle | Selon le Talmud, il fut nommé Nassi à la place de Rabban Gamliel, malgré sa jeunesse : « Je suis comme un homme de soixante-dix ans » (Berakhot 27b–28a). Le Talmud le cite aussi à propos de la mention de la sortie d’Égypte la nuit (Berakhot 12b). |
| A | רַבִּי אֶלְעָזָר בֶּן עֲרָךְ | Rabbi Elazar ben Arakh | fin du Iᵉʳ siècle | Disciple de Rabban Yohanan ben Zakkaï, qui le comparait à « une source qui jaillit sans cesse » (Avot 2:8). |
| A | אִמָּא שָׁלוֹם | Imma Chalom | fin du Iᵉʳ – début du IIᵉ siècle | Épouse de Rabbi Eliezer et sœur de Rabban Gamliel de Yavné. Un récit du Talmud la montre avec son frère face à un juge qui se laissait corrompre (Chabbat 116a–b). |
| A | אֱלִישָׁע בֶּן אֲבוּיָה | Elisha ben Abouya | début du IIᵉ siècle | Surnommé « Aher » (« l’autre ») parce qu’il aurait quitté la voie de la Torah. Maître de Rabbi Meir, qui continua à apprendre de lui, selon le récit de Haguiga 15a. |
| A | רַבִּי טַרְפוֹן | Rabbi Tarfon | fin du Iᵉʳ – début du IIᵉ siècle | Contemporain de Rabbi Akiva ; le Talmud le décrit comme riche, généreux et cohen. On cite de lui : « Le jour est court, la tâche est grande, les ouvriers sont paresseux, le salaire est abondant et le maître de la maison presse » (Pirké Avot 2:15). |
| A | נַחוּם אִישׁ גַּם זוּ | Nahoum Ich Gamzou | fin du Iᵉʳ siècle | Maître de Rabbi Akiva selon la tradition. Son surnom vient de sa formule « Gam zou létova » (« cela aussi est pour le bien », Taanit 21a). |
| A | רָחֵל | Rachel (épouse de Rabbi Akiva) | Iᵉʳ – IIᵉ siècle | Selon le Talmud, fille du riche Kalba Savoua, elle épousa Akiva alors qu’il n’était encore qu’un berger, et l’encouragea à étudier (Ketoubot 62b–63a). |
| A | שִׁמְעוֹן בֶּן עַזַּאי | Ben Azzaï | début du IIᵉ siècle | L’un des quatre qui « entrèrent au Pardès » (Haguiga 14b), avec Rabbi Akiva, Ben Zoma et Elisha ben Abouya. Le Talmud le montre tout entier voué à l’étude. |
| A | שִׁמְעוֹן בֶּן זוֹמָא | Ben Zoma | début du IIᵉ siècle | Avot 4:1 : « Qui est sage ? Celui qui apprend de tout homme ». L’un des quatre qui « entrèrent au Pardès » (Haguiga 14b). |
| A | רַבִּי יִשְׁמָעֵאל | Rabbi Ichmaël | première moitié du IIᵉ siècle | Contemporain et interlocuteur de Rabbi Akiva. On lui doit les treize règles d’interprétation de la Torah, que l’on récite dans la prière du matin. Le midrach Mekhilta porte son nom, car il relève de son école. |
| A | חֲנִינָא בֶּן תְּרַדְיוֹן | Rabbi Hanina ben Teradion | première moitié du IIᵉ siècle | Père de Bruria. Selon le Talmud, les Romains le brûlèrent avec un rouleau de la Torah, parce qu’il enseignait la Torah en public (Avoda Zara 17b–18a). |
| A | יְהוּדָה בֶּן בָּבָא | Rabbi Yehouda ben Bava | première moitié du IIᵉ siècle | Selon le Talmud, il ordonna cinq disciples de Rabbi Akiva en secret, malgré l’interdiction des Romains, puis fut tué (Sanhédrin 14a). |
| A | רַבִּי מֵאִיר | Rabbi Meïr | milieu du IIᵉ siècle | Élève de Rabbi Akiva, et aussi d’Elisha ben Abouya. Selon le Talmud, une Michna anonyme exprime en général son avis (Sanhédrin 86a). Son épouse Bruria est l’une des rares femmes savantes citées dans le Talmud. |
| A | בְּרוּרְיָה | Bruria | IIᵉ siècle | Fille de Rabbi Hanina ben Teradion et épouse de Rabbi Meir. Le Talmud rapporte plusieurs de ses enseignements et de ses échanges avec des sages (Pessahim 62b ; Berakhot 10a). |
| A | רַבִּי יְהוּדָה בַּר אִלְעָאי | Rabbi Yehouda bar Ilaï | milieu du IIᵉ siècle | Élève de Rabbi Akiva et de Rabbi Tarfon. Dans la Michna, « Rabbi Yehouda » sans précision désigne en général ce maître ; selon le Talmud, le Sifra anonyme suit son avis (Sanhédrin 86a). |
| A | רַבִּי יוֹסֵי בֶּן חֲלַפְתָּא | Rabbi Yossi ben Halafta | milieu du IIᵉ siècle | Originaire de Sépphoris, élève de Rabbi Akiva. « Rabbi Yossé » sans précision désigne en général ce maître dans la Michna. On lui attribue le Séder Olam Rabba, chronologie de l’histoire biblique. |
| A | רַבִּי אֶלְעָזָר בֶּן שַׁמּוּעַ | Rabbi Elazar ben Chamoua | milieu du IIᵉ siècle | Élève de Rabbi Akiva, l’un des cinq disciples ordonnés par Rabbi Yehouda ben Bava (Sanhédrin 14a). |
| A | רַבִּי שִׁמְעוֹן בַּר יוֹחַאי | Rabbi Chimon bar Yohaï | milieu du IIᵉ siècle | Élève de Rabbi Akiva, connu par le sigle Rachbi. Le Talmud raconte qu’il se cacha douze ans dans une grotte avec son fils pour échapper aux Romains (Chabbat 33b). La tradition lui attribue le Zohar, ce que la recherche conteste. |
| A | רַבָּן שִׁמְעוֹן בֶּן גַּמְלִיאֵל | Rabban Chimon ben Gamliel | milieu du IIᵉ siècle | Nassi et père de Rabbi Yehouda HaNasi. Après la révolte de Bar Kokhba, le Sanhédrin se reconstitua à Oucha sous sa présidence. |
| A | רַבִּי יְהוּדָה הַנָּשִׂיא | Rabbi Yehouda HaNasi | fin du IIᵉ – début du IIIᵉ siècle | Dit simplement « Rabbi ». Nassi de la communauté de Terre d’Israël vers l’an 200, il réunit et ordonna la Michna, texte de base du Talmud. Il vécut à Beit Chéarim, puis à Sépphoris. On l’appelle aussi « notre saint maître ». |
| A | רַבִּי חִיָּיא | Rabbi Hiyya | fin du IIᵉ – début du IIIᵉ siècle | Né en Babylonie, il vint en Terre d’Israël, où il fut proche de Rabbi Yehouda HaNasi. Le Talmud lui attribue de nombreuses braïtot, et la tradition en fait l’oncle de Rav. |
| A | רַבִּי חֲנִינָא בַּר חָמָא | Rabbi Hanina bar Hama | début du IIIᵉ siècle | Disciple de Rabbi Yehouda HaNasi. Il dirigea l’académie de Sépphoris et compte parmi les premiers amoraïm de Terre d’Israël. |
| A | רַבִּי יַנַּאי | Rabbi Yannaï | début du IIIᵉ siècle | Disciple de Rabbi Yehouda HaNasi et maître de Rabbi Yohanan. L’un des premiers amoraïm de Terre d’Israël. |
| A | רַבִּי יוֹחָנָן | Rabbi Yohanan | IIIᵉ siècle | Maître de l’académie de Tibériade, dont les enseignements forment le cœur du Talmud de Jérusalem. Selon le Talmud, la mort de Rech Lakich, son beau-frère et partenaire d’étude, l’accabla (Bava Metsia 84a). |
| A | רֵישׁ לָקִישׁ | Rech Lakich | IIIᵉ siècle | Chimon ben Lakich. Selon le Talmud, il aurait été gladiateur ou brigand avant de se consacrer à l’étude, sous l’influence de Rabbi Yohanan, dont il épousa la sœur (Bava Metsia 84a). Leurs débats ouvrent de nombreuses discussions de la Guémara. |
| A | רַבִּי אֶלְעָזָר בֶּן פְּדָת | Rabbi Elazar ben Pedat | IIIᵉ siècle | Né en Babylonie, il monta en Terre d’Israël et devint l’élève de Rabbi Yohanan. Il lui succéda à la tête de l’académie de Tibériade. |
| A | רַבִּי שִׂמְלַאי | Rabbi Simlaï | IIIᵉ siècle | Prédicateur du IIIᵉ siècle. Il enseigna que 613 commandements furent donnés à Moïse : 365 interdictions et 248 commandements positifs (Makkot 23b). |
| A | רַבִּי אַמִּי | Rabbi Ami | fin du IIIᵉ – début du IVᵉ siècle | Disciple de Rabbi Yohanan. Avec Rabbi Assi, il est tenu pour l’un des juges de Terre d’Israël à Tibériade ; on les cite souvent ensemble. |
| A | רַבִּי אַסִּי | Rabbi Assi | fin du IIIᵉ – début du IVᵉ siècle | Disciple de Rabbi Yohanan. Avec Rabbi Ami, il est tenu pour l’un des juges de Terre d’Israël à Tibériade ; on les cite souvent ensemble. |
| A | רַבִּי אַבָּהוּ | Rabbi Abahou | fin du IIIᵉ – début du IVᵉ siècle | Chef de la communauté de Césarée et élève de Rabbi Yohanan. Le Talmud le montre dans des discussions avec des non-Juifs, notamment des chrétiens. |
| A | רַבִּי זֵירָא | Rabbi Zeira | fin du IIIᵉ – début du IVᵉ siècle | Né en Babylonie, il monta en Terre d’Israël et y étudia auprès de Rabbi Yohanan et de Rabbi Elazar. Il fait ainsi le lien entre les deux grands centres d’étude. |
| A | רַב | Rav | IIIᵉ siècle | Abba Arikha (« le grand »). Élève de Rabbi Yehouda HaNasi en Terre d’Israël, il revint en Babylonie vers 219 et fonda l’académie de Soura, qui fit de la Babylonie un grand centre d’étude. Ses avis, avec ceux de Chmouel, structurent le Talmud de Babylone. |
| A | שְׁמוּאֵל | Chmouel | IIIᵉ siècle | Chef de l’académie de Néhardéa et collègue de Rav. Médecin et astronome selon la tradition. On lui doit le principe « la loi du royaume est la loi » (dina demalkhouta dina), qui oblige à respecter le droit civil du pays (Guittin 10b). |
| A | מָר עוּקְבָא | Mar Oukba | IIIᵉ siècle | Contemporain de Chmouel. Le Talmud le cite pour sa discrétion dans la charité (Ketoubot 67b). |
| A | רַב הוּנָא | Rav Houna | IIIᵉ siècle | Élève de Rav, il lui succéda à la tête de l’académie de Soura, qu’il dirigea de longues années. |
| A | רַב יְהוּדָה | Rav Yehouda | IIIᵉ siècle | Rav Yehouda bar Yehezkel, élève de Rav et de Chmouel. Il fonda l’académie de Poumbedita, qui rivalisa avec celle de Soura pendant des siècles. |
| A | רַב חִסְדָּא | Rav Hisda | fin du IIIᵉ – début du IVᵉ siècle | Élève de Rav, chef de l’académie de Soura, réputé pour sa subtilité et pour sa très longue vie. |
| A | רַב שֵׁשֶׁת | Rav Chéchet | fin du IIIᵉ – début du IVᵉ siècle | Maître réputé pour sa mémoire des enseignements des Tannaïm. Aveugle, selon le Talmud (Berakhot 58a). |
| A | רַבָּה | Rabba | première moitié du IVᵉ siècle | Rabba bar Nahmani, élève de Rav Houna et de Rav Yehouda. Il dirigea l’académie de Poumbedita. Le Talmud le surnomme « déracineur de montagnes », pour son acuité dans la discussion (Berakhot 64a). |
| A | רַב יוֹסֵף | Rav Yossef | première moitié du IVᵉ siècle | Surnommé « Sinaï » pour l’étendue de sa mémoire des traditions, par opposition à Rabba, plus analytique (Berakhot 64a). Aveugle, selon le Talmud, il dirigea Poumbedita après Rabba. |
| A | אַבָּיֵי | Abayé | IVᵉ siècle | Orphelin élevé par son oncle Rabba, il prit la tête de Poumbedita après Rav Yossef. Ses discussions avec Rava forment le couple de maîtres le plus célèbre du Talmud. La loi suit Rava, sauf dans six cas, que résume le mnémotechnique « Yaal Kegam ». |
| A | רָבָא | Rava | IVᵉ siècle | Rava bar Yossef bar Hama, de Mahoza, où il dirigea l’académie. Partenaire d’étude et adversaire d’Abayé : la loi suit Rava, sauf dans six cas (« Yaal Kegam »). |
| A | רַב נַחְמָן | Rav Nahman | fin du IIIᵉ – début du IVᵉ siècle | Rav Nahman bar Yaakov, de Néhardéa. Élève de Chmouel et juge reconnu en droit civil. Il épousa Yalta, fille de l’exilarque, selon le Talmud. |
| A | יַלְתָּא | Yalta | IIIᵉ – IVᵉ siècle | Épouse de Rav Nahman, fille de l’exilarque selon le Talmud. Elle apparaît dans plusieurs récits où elle s’exprime avec assurance (Berakhot 51b). |
| A | רַב פַּפָּא | Rav Papa | IVᵉ siècle | Élève d’Abayé et de Rava. Il fonda une académie à Naresh. Le Talmud le montre à la fois savant et brasseur de bière. |
| A | רַב אָשִׁי | Rav Achi | fin du IVᵉ – début du Vᵉ siècle | Chef de l’académie de Soura pendant plus de cinquante ans. Avec Ravina, il est associé à la mise en forme finale du Talmud de Babylone : « Rav Achi et Ravina sont la fin de l’enseignement » (Bava Metsia 86a). |
| A | רָבִינָא | Ravina | Vᵉ siècle | Contemporain de Rav Achi, avec qui il est associé à la mise en forme du Talmud de Babylone (Bava Metsia 86a). Les traditions distinguent deux Ravina : l’un est contemporain de Rav Achi, l’autre meurt vers 500. |
| B | שִׁמְעוֹן הַצַּדִּיק | Chimon HaTsadik | IIIᵉ siècle av. J.-C. (identité discutée) | Selon les Pirké Avot (1:2), l’un des derniers membres de la Grande Assemblée. Il enseignait que le monde repose sur trois choses : la Torah, le service du Temple et les actes de bonté. Les historiens discutent de son identité. |
| B | יְהוּדָה בֶּן טַבַּאי | Yehouda ben Tabaï | Iᵉʳ siècle av. J.-C. | Il forme une paire avec Chimon ben Chétah. Les Pirké Avot (1:8) lui attribuent des conseils de prudence pour celui qui rend la justice. |
| B | רַבָּן יוֹחָנָן בֶּן זַכַּאי | Rabban Yohanan ben Zakkaï | Iᵉʳ siècle | Après la destruction du Temple (70), il obtint des Romains, selon le Talmud, de s’installer à Yavné, où il fonda l’académie qui reprit le rôle du Sanhédrin. Il y établit des ordonnances (takanot) pour que la vie juive puisse continuer sans le Temple. |
| B | רַבִּי עֲקִיבָא | Rabbi Akiva | v. 50 – v. 135 | Berger sans instruction jusqu’à l’âge de quarante ans, selon la tradition, il devint le plus grand maître de sa génération. Il organisa la matière de la Torah orale et tira un enseignement de chaque détail du texte. Il soutint la révolte de Bar Kokhba et fut exécuté par les Romains. |
| C | רַבִּי יְהוֹשֻׁעַ בֶּן לֵוִי | Rabbi Yehoshua ben Levi | IIIᵉ siècle | Maître de Lod. Le Talmud lui prête des rencontres avec le prophète Élie et de nombreux enseignements sur la vie quotidienne et la prière. |
| C | רַבִּי יִרְמְיָה | Rabbi Yirmiya | fin du IIIᵉ – début du IVᵉ siècle | Né en Babylonie, il monta en Terre d’Israël. Le Talmud lui prête de nombreuses questions subtiles, dont certaines restent sans réponse (teïkou). |

## Grilles de conjugaison

Écrites de mémoire, en consonnes seules, **toutes à vérifier** (priorité A) : chaque case est-elle bien attestée et à la bonne personne ? Les cases vides sont celles que je n'ai pas jugées assez sûres.

| Prio | Verbe | il | ils | tu | je | nous | part. m | part. f | part. pl | futur | souhait | impératif | infinitif |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A | אֲזַל | אזל | אזלו | אזלת | אזלית | אזלינן | אזיל | אזלא | אזלי | ניזיל | ליזיל | זיל | למיזל |
| A | אֲתָא | אתא | אתו |  |  |  | אתי | אתיא | אתו | ניתי | ליתי | תא | למיתי |
| A | אָמַר | אמר | אמרו | אמרת | אמרית | אמרינן | אמר |  | אמרי | נימא | לימא | אימא | למימר |
| A | עֲבַד | עבד | עבדו | עבדת | עבדית | עבדינן | עביד | עבידא | עבדי | ניעביד | ליעביד | עביד | למיעבד |
| A | חֲזָא | חזא | חזו | חזית |  | חזינן | חזי |  |  | ניחזי | ליחזי | חזי | למיחזי |
| A | שְׁמַע | שמע | שמעו | שמעת | שמעית | שמעינן | שמע |  |  |  |  | שמע |  |
| A | שְׁקַל | שקל | שקלו | שקלת | שקלית | שקלינן | שקיל |  | שקלי | נשקול | לישקול | שקול | למישקל |
| A | נְפַק | נפק | נפקו | נפקת | נפקית | נפקינן | נפיק |  | נפקי | ניפוק | ליפוק | פוק | למיפק |
| A | יְהַב | יהב | יהבו | יהבת | יהבית | יהבינן | יהיב |  | יהבי |  |  | הב | למיהב |
| A | יְתֵיב | יתיב | יתבו | יתבת | יתבית | יתבינן | יתיב |  | יתבי | ניתיב | ליתיב | תיב | למיתב |
| A | אֲכַל | אכל | אכלו | אכלת | אכלית | אכלינן | אכיל |  | אכלי | ניכול | ליכול | אכול | למיכל |
| A | קָם | קם | קמו |  |  |  | קאי | קיימא | קיימי | ניקום | ליקום | קום | למיקם |
| A | בָּעֵי | בעי | בעו | בעית |  | בעינן | בעי |  |  | ניבעי | ליבעי | בעי | למיבעי |
| A | עָיֵיל | על | עלו |  |  |  | עייל | עיילא | עיילי | ניעול | ליעול | עול | למיעל |

## Abréviations

| Prio | Sigle | Sens | Remarque |
|---|---|---|---|
| A | ק״ו | קַל וָחוֹמֶר | Littéralement « léger et lourd » : ce qui vaut dans un cas léger vaut a fortiori dans un cas plus grave. C’est la première des treize règles d’interprétation de Rabbi Ichmaël. |
| A | ב״ה | בֵּית הִלֵּל | Avec ב״ש, les deux grandes écoles de l’époque du Second Temple. La règle suit en général Beit Hillel. |
| A | ד״ה | דִּבּוּר הַמַּתְחִיל | Les commentaires de Rachi et des Tossafistes ouvrent chaque remarque par les premiers mots du passage commenté. |
| A | ר״ע | Rabbi Akiva | Dans la Michna et la Guémara, le sigle désigne Rabbi Akiva. |
| A | ר״מ | Rabbi Meïr | Rabbi Meïr : une Michna anonyme exprime en général son avis (Sanhédrin 86a). |
| A | ר״ש | Rabbi Chimon bar Yohaï | Dans la Michna, « Rabbi Chimon » sans précision désigne en général Rabbi Chimon bar Yohaï. |
| A | ר״י | Rabbi Yehouda bar Ilaï; Rabbi Yohanan; Rabbi Yehoshua ben Hananya; Rabbi Ichmaël; Rabbi Yossi ben Halafta | Le sens dépend du passage ; dans la Guémara, il s’agit souvent de Rabbi Yohanan. |
| A | ר״א | Rabbi Eliezer ben Hyrcanus; Rabbi Elazar ben Pedat; Rabbi Elazar ben Azaria; Rabbi Elazar ben Chamoua | Le sens dépend du passage : Rabbi Eliezer dans la Michna, Rabbi Elazar (ben Pedat) souvent dans la Guémara. |
| A | ר״ג | Rabban Gamliel de Yavné; Rabban Gamliel l’Ancien | Dans la Michna, « Rabban Gamliel » désigne en général celui de Yavné. |
| B | מ״ט | מַאי טַעְמָא | On demande à un maître de justifier son avis. |
| B | ת״ק | תַּנָּא קַמָּא | Le maître dont l’avis est cité en premier dans une Michna ou une braïta, avant qu’un autre ne le conteste. |
| B | מ״ד | מַאן דְּאָמַר | Désigne une opinion sans nommer son auteur : « selon celui qui dit que… ». |
| B | ר״ח | Rabbi Hanina bar Hama; Rabbi Hiyya; Rav Hisda | Peut aussi vouloir dire « ראש חודש » (le début du mois), selon le passage. |
| C | ג״ש | גְּזֵרָה שָׁוָה | Deux versets qui emploient le même mot s’éclairent l’un l’autre : la règle d’un cas s’applique à l’autre. |
| C | כ״ש | כָּל שֶׁכֵּן | Voisin de ק״ו : il conclut d’un cas à un autre, plus fort encore. |
| C | ה״ה | הוּא הַדִּין | Littéralement « c’est le même jugement » : la règle énoncée pour un cas vaut aussi pour un autre. |
| C | ה״נ | הָכִי נַמִּי | Une réponse qui confirme : « en effet, c’est la même chose ici ». |
| C | ס״ד | סָלְקָא דַּעְתָּךְ | Littéralement « cela monte à ton esprit ». Introduit une hypothèse, que la suite du passage corrige en général. |
| C | ה״א | הֲוָה אֲמִינָא | On présente ce qu’on aurait pensé avant d’entendre l’enseignement qui vient. |
| C | ל״ש | לָא שְׁנָא | Souvent en couple : « לָא שְׁנָא… וְלָא שְׁנָא » (« peu importe que… ou que… »). |
| C | ה״ק | הָכִי קָאָמַר | Introduit une explication qui précise le sens d’une phrase. |
| C | אע״פ | אַף עַל פִּי | Une concession : « même si… ». |
| C | ת״ר | תָּנוּ רַבָּנַן | Introduit une braïta, un enseignement des Tannaïm qui ne figure pas dans la Michna. |
| C | ש״מ | שְׁמַע מִינַּהּ | La conclusion qu’on tire d’un passage. |
| C | ת״ש | תָּא שְׁמַע | Introduit une preuve tirée d’un enseignement, pour trancher une question. |
| C | כ״ע | כּוּלֵּי עָלְמָא | Signale l’unanimité : tous sont d’accord, et la divergence porte sur autre chose. |
| C | ב״ש | בֵּית שַׁמַּאי | Voir ב״ה. |
| C | ש״ס | שִׁשָּׁה סְדָרִים | Les six ordres de la Michna ; par extension, tout le Talmud. |
| C | ב״ק | בָּבָא קַמָּא | Traité du Talmud sur les dommages. |
| C | ב״מ | בָּבָא מְצִיעָא | Traité du Talmud sur les litiges d’argent et d’objets trouvés ou confiés. |
| C | ב״ב | בָּבָא בַּתְרָא | Traité du Talmud sur la propriété, les ventes et les successions. |
| C | ע״א | עַמּוּד א | Dans une référence comme « בבא קמא ב ע״א » : feuillet 2, première face. |
| C | ע״ב | עַמּוּד ב | Voir ע״א. |
| C | ע״כ | עַד כָּאן | Marque la fin d’une citation. |
| C | ה״ג | הָכִי גָּרְסִינַן | Dans un commentaire, l’auteur indique la leçon du texte qu’il retient. |
| C | ד״א | דָּבָר אַחֵר | Introduit une seconde explication. |
| C | וכו׳ | וְכוּלֵּי | On cite le début d’un passage et on abrège la suite. |
| C | מ״ע | מִצְוַת עֲשֵׂה | Un « tu feras ». Son contraire : ל״ת. |
| C | ל״ת | לֹא תַעֲשֶׂה | Un « tu ne feras pas ». Son contraire : מ״ע. |
| C | ר״ל | Rech Lakich | Dans l’usage moderne, le même sigle veut aussi dire « Rahmana litzlan » (« que le Miséricordieux nous préserve »). |
| C | רשב״י | Rabbi Chimon bar Yohaï | On l’appelle aussi Rachbi. |
| - | ע״ז | עֲבוֹדָה זָרָה |  |
| - | ר״ה | רֹאשׁ הַשָּׁנָה |  |
| - | ס״ת | סֵפֶר תּוֹרָה |  |
| - | ב״ד | בֵּית דִּין |  |
| - | רשב״ג | Rabban Chimon ben Gamliel |  |
| - | ריב״ז | Rabban Yohanan ben Zakkaï |  |

## Poser une question

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| B | מַאי טַעְמָא | quelle en est la raison ? | On l’écrit souvent en abrégé : מ״ט. On demande ainsi à un maître de justifier son avis. Littéralement : « quel est le goût (le sens) ? ». |  |
| B | מַאן | qui ? | Surtout dans la formule « מַאן תָּנָא ? » : « qui a enseigné (cette Michna) ? », c’est-à-dire : de quel maître est cet avis ? |  |
| C | מַאי | quoi ? | Le mot interrogatif le plus fréquent de la Guémara : l’équivalent araméen de מַה. Il ouvre la plupart des questions (« qu’est-ce que c’est ? », « que veut dire… ? »). |  |
| C | אֲמַאי | pourquoi ? | Littéralement « à cause de quoi ? ». Il introduit une objection : « mais pourquoi alors… ? ». |  |
| C | מִנָּלַן | d’où le savons-nous ? | On demande la source d’une règle, en général un verset. Littéralement : « d’où (vient-il) à nous ? ». |  |
| C | מַאי שְׁנָא | en quoi est-ce différent ? | Question de distinction : on demande pourquoi deux cas voisins reçoivent un traitement différent. |  |
| C | לֵימָא | disons ? | De la même famille que « dire » (אָמַר). On propose une hypothèse sous forme de question : « Disons que ces maîtres divergent sur… ? ». |  |
| C | אִיבַּעְיָא לְהוּ | ils se sont demandé | Formule qui introduit une question restée ouverte, posée par les maîtres de l’étude. Racine בעי : « demander, chercher ». |  |
| C | מִנַּיִן | d’où ? | Version hébraïque de מִנָּלַן : on demande d’où vient une règle, en général quel verset l’enseigne. |  |
| C | הֵיכִי | comment ? | Il ouvre une question sur la manière : « comment cela se peut-il ? ». |  |
| C | הֵיכִי דָּמֵי | de quel cas s’agit-il ? | On demande de préciser le cas dont parle un enseignement : « comment est-ce, concrètement ? ». |  |
| C | מַאי נָפְקָא מִינָּהּ | quelle différence cela fait-il ? | On demande ce que change, en pratique, une divergence ou une explication : s’il n’y a aucune conséquence, la discussion est théorique. |  |
| C | לָמָּה לִי | à quoi bon ? | Souvent suivi de « קְרָא » : à quoi bon un verset pour enseigner cela, puisque la logique suffit ? |  |
| C | מִנָּא הָנֵי מִילֵּי | d’où ces paroles ? | On demande la source d’une règle énoncée ; la réponse cite un verset ou un raisonnement. |  |
| C | אֶלָּא מַאי | alors quoi ? | Une relance : si l’explication précédente est rejetée, quelle autre faut-il donner ? |  |
| C | מַאי אִירְיָא | pourquoi donc… en particulier ? | On s’étonne qu’un enseignement choisisse tel cas plutôt qu’un autre, ou une formulation plutôt qu’une autre. |  |
| C | הֵיכִי מַשְׁכַּחַתְּ לַהּ | dans quel cas peut-on le trouver ? | On demande un cas concret où la règle s’appliquerait : sans cas possible, la règle n’aurait pas de sens. Racine « trouver ». |  |
| C | בְּמַאי פְּלִיגִי | sur quoi divergent-ils ? | On cherche le point exact de désaccord entre deux maîtres. |  |
| C | מַהוּ דְּתֵימָא | qu’aurait-on pu dire ? | Introduit l’erreur qu’on aurait pu faire sans l’enseignement qui vient : il explique pourquoi cet enseignement n’était pas inutile. Racine « dire ». |  |
| C | מַאי קָא מַשְׁמַע לַן | qu’est-ce que cela nous apprend ? | On se demande ce qu’un enseignement ajoute, quand il semble aller de soi. |  |

## Répondre

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | מַתְקֵיף | il objecte (avec force) | Une objection plus directe : « מַתְקֵיף לַהּ רַב… » (Rav un tel objecte). |  |
| B | תְּיוּבְתָּא | réfutation | Une objection décisive, qui réfute l’avis qu’on soutenait. Le mot vient de la racine du retour : on est obligé de « revenir » sur son avis. |  |
| B | מוֹתִיב | il oppose (une source) | Il oppose un enseignement à l’avis qu’on soutient : de la même racine que « תְּיוּבְתָּא » (réfutation). |  |
| C | קַשְׁיָא | c’est difficile | Le mot de l’objection : « קַשְׁיָא » (« voilà qui pose difficulté »). Voisin de l’hébreu קָשֶׁה, « dur ». |  |
| C | פְּשִׁיטָא | c’est évident | On l’emploie aussi pour dire qu’une question n’avait pas lieu d’être : « mais c’est évident ! ». |  |
| C | תֵּיקוּ | que cela reste (sans réponse) | Quand une question n’a pas de réponse, la Guémara écrit : « תֵּיקוּ ». On l’explique souvent comme « que cela reste en place » ; la tradition y a aussi lu un sigle plein d’espoir : Élie le Tichbi résoudra les difficultés et les questions. |  |
| C | בְּרָם | mais | Il introduit une réserve ou une distinction : « mais pour ce qui est de… ». Moins courant que אֶלָּא. |  |
| C | אַדְּרַבָּה | au contraire | On l’emploie pour renverser un argument : « au contraire, c’est plutôt ceci qui… ». |  |
| C | קָא מַשְׁמַע לַן | il nous apprend (que…) | La réponse à « מַאי קָא מַשְׁמַע לַן » : l’enseignement a un apport que l’on n’aurait pas deviné. |  |
| C | צְרִיכָא | c’était nécessaire | Conclusion d’une discussion : deux enseignements voisins étaient tous deux nécessaires, car l’un ne suffisait pas à déduire l’autre. |  |
| C | דַּיְקָא | précisément | On tire un enseignement de la formulation exacte d’une phrase : « c’est précisément cela qu’elle dit ». |  |
| C | שַׁפִּיר | bien | Réponse qui approuve un raisonnement : « c’est bien dit ». |  |
| C | אִי בָּעֵית אֵימָא | si tu veux, je dirai (autrement) | Après une première réponse, on en propose une seconde : « sinon, on peut dire aussi que… ». |  |
| C | פָּרֵיךְ | il objecte | Il soulève une objection de raisonnement, sans citer de source. |  |
| C | מְתָרֵץ | il résout | Il apporte la réponse qui lève la difficulté. |  |
| C | וְהָתְנַן | mais n’avons-nous pas appris ? | L’objection tirée de la Michna : une Michna semble contredire ce qu’on vient de dire. |  |

## Relier les idées

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| B | הָכִי | ainsi | Il renvoie à ce qui vient d’être dit : « voici ce qu’il veut dire ». |  |
| B | כְּוָותֵיהּ | comme lui | Se dit de la règle qui s’accorde avec son avis. |  |
| B | אֵין | oui | Selon le contexte, un « oui » ou « il n’y a pas ». |  |
| C | הָא | ceci | Mot de liaison très employé : « or voici que… ». Souvent en couple avec הָא (« celui-ci… celui-là ») pour opposer deux cas. |  |
| C | הָכָא | ici | « Ici » désigne le cas qu’on étudie. Il s’oppose à הָתָם : « ici… là-bas ». |  |
| C | הָתָם | là-bas | « Là-bas » renvoie à un autre cas, ou à un autre enseignement, cité pour comparer. Il s’oppose à הָכָא. |  |
| C | הַשְׁתָּא | maintenant | Fréquent dans les raisonnements a fortiori : « maintenant, si… à plus forte raison… ». |  |
| C | אִיכָּא | il y a | Remplace l’hébreu יֵשׁ. Il peut introduire : « il y a ceux qui disent… ». |  |
| C | לֵיכָּא | il n’y a pas | Contraire de אִיכָּא. Formé de לָא (« non ») et אִיכָּא. |  |
| C | לָא | non | Identique en hébreu et en araméen. |  |
| C | אִי | si | L’équivalent araméen de אִם. Il introduit une condition ou une alternative : « si… sinon… ». |  |
| C | אֶלָּא | mais | Il introduit une correction : « non pas… mais plutôt… ». |  |
| C | דְּ־ | qui | Un préfixe, jamais un mot isolé : l’araméen ד correspond à l’hébreu אֲשֶׁר et à שֶׁ. Il est collé au mot suivant : דְּאָמַר (« qui a dit »). |  |
| C | אִי הָכִי | s’il en est ainsi | Une objection : si l’on accepte cette explication, alors une autre conséquence en découle, qui pose problème. |  |
| C | נַמִּי | aussi | Il se colle souvent à un autre mot : « הָכִי נַמִּי » (c’est aussi le cas ici). |  |
| C | אֲבָל | mais | Le « mais » de l’hébreu mishnaïque, par rapport à בְּרָם qui est araméen. |  |
| C | אַף | même | Il ajoute un élément : « même cela ». |  |
| C | אֲפִילּוּ | même (si) | Il introduit un cas extrême : « même dans ce cas ». |  |
| C | כִּי | quand | Plus souvent « quand » qu’« car » dans la Guémara. |  |
| C | דִּילְמָא | peut-être | Il introduit une hypothèse ou une objection : « peut-être que… ». |  |
| C | הַאי | ce | Démonstratif au singulier : « ce cas-ci ». |  |
| C | הָנֵי | ces | Démonstratif au pluriel : « ces cas-là ». |  |
| C | הָהוּא | ce (certain) | Souvent au début d’un récit : « un certain homme… » (הָהוּא גַּבְרָא). |  |
| C | הָהִיא | cette (certaine) | Le féminin de הָהוּא : « une certaine femme… ». |  |
| C | אִידַּךְ | l’autre | Pour l’autre des deux maîtres, ou des deux cas. |  |
| C | קַמָּא | premier | Dans « תַּנָּא קַמָּא » (le premier Tanna) et dans le nom du traité « בָּבָא קַמָּא » (la première porte). |  |
| C | בַּתְרָא | dernier | Dans le nom du traité « בָּבָא בַּתְרָא » (la dernière porte). |  |
| C | אֶפְשָׁר | possible | Souvent dans « אִי אֶפְשָׁר » (c’est impossible) ou « אֶפְשָׁר דְּ… » (se peut-il que… ?). |  |
| C | אֲנָא | moi | Le pronom de la première personne, dans les paroles d’un maître : אֲנָא « moi ». |  |
| C | אֲנַן | nous | Le pronom de la première personne du pluriel. |  |
| C | אַתְּ | toi | Le pronom de la deuxième personne. |  |
| C | הוּא | lui | Le pronom de la troisième personne, aussi « c’est (celui-ci) ». |  |
| C | הִיא | elle | Le pronom féminin, aussi « c’est (celle-ci) ». |  |
| C | אִינְהוּ | eux | Le pronom de la troisième personne du pluriel. |  |
| C | הָנְהוּ | ces (personnes ou choses-là) | Pluriel de הָהוּא : « certains… » dans un récit. |  |
| C | הַיְינוּ | c’est-à-dire | Une explication ou une identité : הַיְינוּ « c’est exactement cela ». |  |
| C | מַנּוּ | qui est-ce ? | Se dit pour demander de quel maître on parle : מַנּוּ « de qui s’agit-il ? ». |  |
| C | לֵיהּ | à lui | Se colle à beaucoup de verbes : אָמַר לֵיהּ « il lui dit ». |  |
| C | לַהּ | à elle | Le pendant féminin de לֵיהּ. |  |
| C | לַן | à nous | Voir קָא מַשְׁמַע לַן. |  |
| C | לְהוּ | à eux | Voir אִיבַּעְיָא לְהוּ. |  |
| C | מִינֵּיהּ | de lui | Souvent dans « il a demandé de lui » : בָּעֵי מִינֵּיהּ. |  |
| C | בֵּיהּ | en lui | Se dit de ce qui concerne cette personne ou cette chose. |  |
| C | בְּהוּ | en eux | Pluriel de בֵּיהּ. |  |
| C | קַמֵּיהּ | devant lui | Devant un maître ou devant un tribunal. |  |
| C | דִּידֵיהּ | le sien | Marque la possession : דִּידֵיהּ « de lui ». |  |
| C | דִּידִי | le mien | Marque la possession à la première personne. |  |
| C | גַּבֵּי | à propos de | Très fréquent pour annoncer le cas dont on parle : גַּבֵּי « à propos de… ». |  |
| C | בָּתַר | après | Le temps ou l’ordre : « après ». |  |
| C | בַּהֲדֵי | avec | La compagnie ou la simultanéité. |  |
| C | אִיפְּכָא | inversement | On renverse un raisonnement ou une affirmation. |  |
| C | אַלְמָא | il en résulte donc que | Tire une conclusion de ce qui vient d’être dit. |  |
| C | מִיהוּ | toutefois | Introduit une réserve ou une nuance. |  |
| C | מִיהָא | en tout cas | Ce qu’on peut retenir malgré le doute. |  |
| C | תּוּב | encore | Ajoute une difficulté ou un cas. |  |
| C | אֲחֵרִינָא | un autre | Désigne une autre version, un autre cas. |  |
| C | כְּדֵי | afin de | Dit le but ou la mesure suffisante. |  |
| C | הוֹאִיל | attendu que | Introduit la raison d’une règle ou d’un cas. |  |
| C | כֵּיוָן | du moment que | Introduit une raison : « du moment qu’il en est ainsi ». |  |
| C | מִשּׁוּם | à cause de | Dit la raison ou l’intention. |  |
| C | אִם כֵּן | s’il en est ainsi | Équivalent hébreu de אִי הָכִי. |  |
| C | אַף עַל פִּי | bien que | Introduit une concession. |  |
| C | לְפִיכָךְ | c’est pourquoi | Introduit la conclusion d’un raisonnement. |  |
| C | אֶלָּא אִם כֵּן | sauf si | Pose une exception à une règle. |  |
| C | בִּלְבַד | seulement | Limite une règle ou pose une condition. |  |
| C | חוּץ מִן | sauf | Exclut un cas de la règle. |  |
| C | לְעוֹלָם | toujours | Dans la discussion, introduit « en réalité, je maintiens ». |  |
| C | לָאו | non | Une négation forte, souvent en question. |  |
| C | כֵּן | ainsi | Confirme ou renvoie à ce qui précède. |  |
| C | מָה | quoi | Interrogatif ou comparatif : מָה לִי « qu’est-ce que cela me fait ? ». |  |
| C | לָמָּה | pourquoi | Interrogatif hébreu ; voir aussi אֲמַאי. |  |
| C | הֵיכָא | où | Demande un lieu ou un cas. |  |
| C | אֵימַת | quand | Demande un moment. |  |
| C | כַּמָּה | combien | Demande une quantité ou une mesure. |  |
| C | בֵּין | entre | Dans « soit par erreur, soit volontairement » : בֵּין שׁוֹגֵג בֵּין מֵזִיד. |  |
| C | כָּל | tout | Un principe général : כָּל הַ… « tout… ». |  |
| C | כּוּלָּהּ | en entier | La totalité d’une chose. |  |
| C | מִקְצָת | une partie | Une partie de l’ensemble. |  |
| C | יוֹתֵר | plus | Une quantité plus grande. |  |
| C | פָּחוֹת | moins | Une quantité plus petite. |  |
| C | טוּבָא | en abondance | Dit le grand nombre ou l’excès. |  |
| C | כִּדְאִיתָא | comme il se doit | Renvoie à une explication déjà donnée ailleurs. |  |
| C | עַל כָּרְחָךְ | de force | Une conclusion qu’on est contraint de tirer. |  |
| C | כִּי הֵיכִי דְּ־ | pour que | Introduit un but : « afin que… ». |  |

## Citer une source

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | אָמַר | dire | La formule la plus fréquente de la Guémara : « אָמַר רַב » (« Rav a dit »). Toute citation commence par elle. |  |
| A | מִשְׁנָה | Michna | Le texte réuni par Rabbi Yehouda HaNasi, base du Talmud. Le mot vient de « répéter » (שָׁנָה). |  |
| B | תַּנְיָא | il a été enseigné | On cite une braïta (ou un passage de la Michna) à l’appui d’un avis. Racine « enseigner » (תנה), parente de l’hébreu שָׁנָה. |  |
| B | רַבָּנַן | les Sages | Désigne les maîtres dans leur ensemble, face à un avis individuel. On y lit généralement l’avis de la majorité. |  |
| B | מַתְנִיתָא | enseignement | Un enseignement transmis ; selon le contexte, la Michna ou une braïta. |  |
| B | הֲלָכָה | règle pratique | Ce qu’on doit faire, par opposition à ce que l’on discute. La halakha suit en général certains maîtres, avec des règles de décision. |  |
| C | תָּנוּ רַבָּנַן | nos maîtres ont enseigné | Formule d’introduction d’une braïta, un enseignement des Tannaïm qui ne figure pas dans la Michna. On l’écrit souvent : ת״ר. |  |
| C | מַתְנִיתִין | notre Michna | Le texte de la Michna sur lequel s’ouvre chaque passage de la Guémara. Le mot est de la racine « enseigner ». |  |
| C | גְּמָרָא | étude | À l’origine, l’enseignement transmis de bouche à oreille, par opposition à la Michna. Racine גמר : « achever, apprendre ». |  |
| C | כּוּלֵּי עָלְמָא | tout le monde | Signale l’unanimité : « tous sont d’accord sur ce point ; la divergence porte sur autre chose ». |  |
| C | תָּנָא | le Tanna | Désigne un maître de la Michna, ou l’auteur d’un enseignement : « מַאן תָּנָא ? » (de qui est cet enseignement ?). |  |
| C | תְּנַן | nous avons appris (dans la Michna) | On cite la Michna : « תְּנַן » renvoie à un passage de la Michna que l’on étudie. |  |
| C | בָּרַיְיתָא | braïta (enseignement extérieur à la Michna) | Un enseignement des Tannaïm qui n’a pas été retenu dans la Michna, cité dans la Guémara ; on l’introduit par « תַּנְיָא » ou « תָּנוּ רַבָּנַן ». |  |
| C | תַּלְמוּד | Talmud | Le mot signifie « étude », « enseignement ». Il désigne l’ensemble Michna et Guémara. |  |
| C | סוּגְיָא | passage | Une discussion complète sur un sujet, avec ses questions, ses réponses et sa conclusion. |  |
| C | קְרָא | le verset | Le verset de la Torah, en opposition à סְבָרָא (le raisonnement) : « קְרָא » ou « סְבָרָא » ? |  |
| C | מַחֲלוֹקֶת | désaccord | Un désaccord entre maîtres, que la Guémara cherche à expliquer. |  |
| C | פְּלִיגִי | ils divergent | Voir « בְּמַאי פְּלִיגִי » (sur quoi divergent-ils ?). |  |
| C | מוֹדֶה | il admet | Un maître reconnaît la position de l’autre sur un point. |  |

## Raisonner

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| B | קָסָבַר | il est d’avis que | On explique l’avis d’un maître en disant de quel principe il part. |  |
| C | סְבָרָא | raisonnement | S’oppose à un verset (קְרָא) : une règle peut s’appuyer sur la logique plutôt que sur le texte. De la racine « penser ». |  |
| C | שְׁמַע מִינַּהּ | apprends-en que | Conclusion qu’on tire d’un passage. On l’abrège : ש״מ. |  |
| C | כְּגוֹן | par exemple | Introduit un exemple ou un cas concret qui illustre la règle. |  |
| C | טַעְמָא | la raison | Dans « מַאי טַעְמָא » (quelle en est la raison ?), et quand on cherche le motif d’une règle. |  |
| C | מִסְתַּבְּרָא | c’est logique | On préfère une explication parce qu’elle est logique, par opposition à celle qui s’appuie sur un verset. |  |
| C | סָלְקָא דַּעְתָּךְ | on pourrait penser | Voir ס״ד. On expose une hypothèse que la suite corrige. |  |
| C | הֲוָה אֲמִינָא | j’aurais pensé | Voir ה״א. On annonce l’idée qu’on aurait eue avant l’enseignement qui vient. |  |
| C | אַסְמַכְתָּא | appui (d’une règle sur un verset) | Une règle d’origine rabbinique que l’on rattache à un verset sans que ce soit sa vraie source. Notion qui sert dans plusieurs traités. |  |
| C | תָּא שְׁמַע | viens entendre (voici une preuve) | Introduit une source citée comme preuve. |  |
| C | הָכִי נַמִּי | c’est bien ainsi | Se dit pour admettre : « effectivement ». |  |

## Droit

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | טָעָה | il s’est trompé | Celui qui se trompe en priant, ou l’officiant qui se trompe : la Michna dit comment procéder (Berakhot 5:3). | Berakhot 5:3 |
| B | שׁוֹמֵר | gardien | Celui à qui un objet est confié : la loi distingue plusieurs sortes de gardiens, selon qu’ils sont payés ou non. |  |
| B | סָפֵק | doute | Un cas douteux : « סְפֵיקָא » en araméen. Les maîtres discutent de la décision à prendre en cas de doute. |  |
| C | חַיָּיב | tenu | Mot juridique de l’hébreu talmudique : celui qui doit payer, offrir un sacrifice ou subir la peine prévue. |  |
| C | פָּטוּר | exempt | Contraire de חַיָּיב : il n’a ni dette ni peine, ou il est dispensé d’un commandement. |  |
| C | אָסוּר | interdit | Le contraire de מֻתָּר. |  |
| C | מֻתָּר | permis | Le contraire de אָסוּר. |  |
| C | כָּשֵׁר | apte | Se dit d’un objet ou d’un acte conforme à la loi. |  |
| C | פָּסוּל | invalide | Le contraire de כָּשֵׁר. |  |
| C | טָמֵא | impur | L’état d’impureté rituelle, par opposition à טָהוֹר. |  |
| C | טָהוֹר | pur | L’état de pureté rituelle, par opposition à טָמֵא. |  |
| C | מִצְוָה | commandement | Un commandement de la Torah, au sens large ; aussi une bonne action. |  |
| C | עֲבֵרָה | transgression | Le fait d’enfreindre un commandement. |  |
| C | שַׁבָּת | chabbat | Le jour de repos. Dans le Talmud, שַׁבְּתָא (araméen) est aussi employé. |  |
| C | דִּין | loi | Aussi dans « בֵּית דִּין » (tribunal) : la règle de droit comme le procès qui l’applique. |  |
| C | דַּיָּין | juge | Celui qui rend la justice, dans le tribunal rabbinique. |  |
| C | עֵד | témoin | Un témoin ; en droit, deux témoins en général sont requis. |  |
| C | שְׁבוּעָה | serment | Un serment, par lequel on confirme ou on nie une chose devant le tribunal. |  |
| C | קָרְבָּן | offrande | Ce qu’on rapproche de l’autel : offrande ou sacrifice. |  |
| C | מָמוֹנָא | argent | Dans « דִּינֵי מָמוֹנוֹת » : le droit civil, par opposition au droit pénal. |  |
| C | זוּזָא | zouz (pièce de monnaie) | Une pièce d’argent, unité courante dans les récits de la Guémara. |  |
| C | פְּרוּטָה | peruta (la plus petite monnaie) | La plus petite valeur : une somme inférieure à une peruta n’est pas due. |  |
| C | נֶזֶק | dommage | Au cœur du traité Bava Kama, consacré aux dommages. |  |
| C | קְנָס | amende | Une somme due en punition, et non en réparation d’un dommage. |  |
| C | גְּנֵבָה | vol | Le vol, traité dans Bava Kama. |  |
| C | שׁוֹר | bœuf | Le bœuf, exemple type d’animal qui cause un dommage dans Bava Kama. |  |
| C | בּוֹר | fosse | Une fosse creusée, dans laquelle un animal peut tomber : l’un des cas de dommage. |  |
| C | מִדְּאוֹרַיְיתָא | de source toranique | Une obligation qui vient de la Torah elle-même, par opposition à « מִדְּרַבָּנַן ». |  |
| C | מִדְּרַבָּנַן | de source rabbinique | Une règle instituée par les Sages : la différence entre les deux sources compte quand on hésite (en cas de doute, on est plus indulgent pour une règle rabbinique). |  |
| C | גְּזֵרָה | décret rabbinique | Une règle que les Sages ajoutent pour éviter qu’on en transgresse une autre. Voir aussi « גְּזֵרָה שָׁוָה ». |  |
| C | דִּינָא | jugement | Un cas jugé ou la règle qui s’y applique. |  |
| C | בֵּי דִינָא | tribunal | La cour qui juge. |  |
| C | שִׁעְבּוּדָא | hypothèque | La garantie qu’un créancier a sur les biens de son débiteur. |  |
| C | אַגְרָא | salaire | Ce qu’on reçoit pour un travail ou pour un commandement. |  |
| C | פִּסְקָא | décision tranchée | Une décision prise, ou la coupure qui sépare deux passages. |  |
| C | תֵּירוּצָא | solution | La réponse qui résout une difficulté. |  |
| C | פִּירְכָא | réfutation | Une objection qui détruit un raisonnement. |  |
| C | שְׁמַעְתָּא | enseignement | Un enseignement transmis, ou un sujet de discussion. |  |
| C | הִלְכְתָא | la règle pratique | Ce que l’on retient comme règle à suivre. |  |
| C | עוֹבָדָא | fait | Un événement réel, cité comme exemple. |  |
| C | לִישָּׁנָא | formule | La manière dont un texte est formulé, ou une version d’un enseignement. |  |
| C | שִׁיעוּרָא | mesure | La quantité à partir de laquelle une règle s’applique. |  |
| C | כַּזַּיִת | gros comme une olive | Une mesure de nourriture, souvent exigée pour accomplir un commandement. |  |
| C | כַּבֵּיצָה | gros comme un œuf | Une autre mesure de nourriture. |  |
| C | קַב | kav (mesure de volume) | Une mesure de grains ou de liquide. |  |
| C | סְאָה | séa (mesure de volume) | Une mesure de volume plus grande que le kav. |  |
| C | לוֹג | log (mesure de liquide) | Une petite mesure de liquide. |  |

## Verbes courants

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | יְתֵיב | il est assis | Pour un maître qui siège et enseigne : « יָתֵיב רַב… » (Rav siégeait…). |  |
| A | בָּעֵי | il demande | Dans « בָּעֵי רַבִּי… » : Rabbi un tel pose la question. Voir אִיבַּעְיָא לְהוּ. |  |
| B | הֲדַר | il est revenu | Dans « הָדַר בֵּיהּ » : il est revenu sur son avis. |  |
| B | חָזַר | il est revenu | Le « revenir » de l’hébreu : on dit aussi « חָזַר בּוֹ » pour changer d’avis. |  |
| B | סָבַר | il pense | Voisin de קָסָבַר ; introduit l’avis d’un maître. |  |
| C | אֲתָא | il est venu | « הָא אֲתָא » : « le voici qui vient ». Aussi : « אָתֵי » (il vient). |  |
| C | אֲזַל | il est allé | Dans les récits : « אֲזַל » (il est allé) et « אָזֵיל » (il va). |  |
| C | עֲבַד | il a fait | Le verbe « faire » en araméen, à côté de « עָבַד » (servir) en hébreu. |  |
| C | חֲזָא | il a vu | Dans « חֲזֵי » (vois) et « מַאי חָזֵית » (qu’as-tu vu ? : pourquoi ce choix ?). |  |
| C | שְׁמַע | il a entendu | Dans « שְׁמַע מִינַּהּ » (apprends-en que) et « תָּא שְׁמַע » (viens et entends). |  |
| C | נְפַק | il est sorti | Dans « מַאי נָפְקָא מִינָּהּ » (quelle différence cela fait-il ?). |  |
| C | יְהַב | il a donné | Le « donner » araméen, que l’hébreu dit נָתַן. |  |
| C | שְׁקַל | il a pris | Aussi « payer » : il a pris et pesé l’argent. |  |
| C | קָאֵי | il se tient | « בְּמַאי קָאֵי ? » : de quel cas parle-t-il ? Se dit aussi d’un enseignement qui s’applique à tel cas. |  |
| C | הֲוָה | il était | Le verbe « être » : « הֲוָה קָאֵי » (il se tenait). Il sert aussi à exprimer le passé habituel. |  |
| C | כְּתִיב | il est écrit (dans le verset) | Il introduit une citation du verset : « דִּכְתִיב » (comme il est écrit). |  |
| C | אִית לֵיהּ | il est d’avis que | Pour dire la position d’un maître : « אִית לֵיהּ » (il tient que…), à l’opposé de « לֵית לֵיהּ » (il n’admet pas). |  |
| C | לֵית לֵיהּ | il n’est pas d’avis que | Le contraire de « אִית לֵיהּ » : le maître ne reconnaît pas ce principe. |  |
| C | אֲכַל | il a mangé | Le verbe « manger » dans les lois de la nourriture et les récits. |  |
| C | יְדַע | il a su | Dans « לָא יָדַעְנָא » (je ne sais pas) : un maître avoue ne pas connaître la réponse. |  |
| C | שְׁכַח | il a trouvé | « מַשְׁכַּחַתְּ » (tu trouves : dans quel cas ?) et « שָׁכִיחַ » (courant : ce qu’on trouve souvent) en viennent. |  |
| C | קָרֵי | il lit | Le verbe de la lecture du verset, et de la récitation du Chema : « קָרֵי קְרִיַּת שְׁמַע ». |  |
| C | דָּרַשׁ | il a interprété (le verset) | Celui qui tire des enseignements d’un verset (דְּרָשָׁה, d’où « midrach »). |  |
| C | יָלֵיף | il déduit (par analogie) | Le verbe de la déduction par analogie : « יָלֵיף מִ… » (il le déduit de…). |  |
| C | חָשֵׁשׁ | il craint | Un maître « tient compte » d’une possibilité : « חָיְישִׁינַן » (nous craignons que…). |  |
| C | פָּסַק | il a tranché | Le verbe de la décision de la loi : celui qui « tranche » la halakha. |  |
| C | קִבֵּל | il a reçu | Il reçoit un enseignement (la tradition) ou accepte une obligation. |  |
| C | זְבַן | il a acheté | Le verbe araméen du commerce : le sens (acheter ou vendre) dépend du récit. |  |
| C | מָכַר | il a vendu | Le « vendre » de l’hébreu : « הַמּוֹכֵר » (le vendeur). |  |
| C | לָקַח | il a pris | Dans les lois du commerce : « הַלּוֹקֵחַ » (l’acheteur). |  |
| C | שִׁלֵּם | il a payé | Il paie ce qu’il doit : « מְשַׁלֵּם » (il doit payer). |  |
| C | נְפַל | il est tombé | Tomber : une chose qui tombe dans une fosse, une maison qui s’écroule. |  |
| C | מֵת | il est mort | Le mot est identique en hébreu et en araméen. |  |
| C | קְטַל | il a tué | Dans les récits et les lois sur le meurtre. |  |
| C | נְסַב | il a pris | Dans « נְסִיבָא לֵיהּ » : il l’a épousée. |  |
| C | סָלֵיק | il monte | Monter à Jérusalem, en Terre d’Israël, ou remonter d’un raisonnement à une conclusion. |  |
| C | נָחֵית | il descend | Descendre ; aussi « descendre » à un raisonnement, ou en Babylonie. |  |
| C | קָא | marque l’action en cours ou l’insistance (« il est en train de dire ») | Petit mot placé devant un verbe pour dire qu’on est en train de faire quelque chose, ou pour insister : קָא אָמַר « il dit (là) », קָא מִיפַּלְגִי « ils sont en désaccord sur ceci ». |  |
| C | מָצֵי | il peut | Verbe très fréquent dans le raisonnement : לָא מָצֵי « il ne peut pas (dire cela) ». |  |
| C | נִיחָא | ça va | Se dit quand une explication ou un cas se comprend sans difficulté : הָא נִיחָא « cela, c’est clair ». |  |
| C | אַקְשִׁי | il a objecté | Il pose une question difficile sur ce qui vient d’être dit ; le participe מַקְשֵׁי introduit l’objection. |  |
| C | רָמֵי | il oppose (un texte à un autre) | On confronte deux sources qui se contredisent : רָמֵי « ceci contredit cela », רָמִינְהוּ « on les a opposés ». |  |
| C | שָׁרֵי | il permet | Le contraire d’אָסוּר. Peut aussi vouloir dire « il commence » dans certains contextes. |  |
| C | אָסַר | il a interdit | Le contraire de שָׁרֵי ou de הִתִּיר. |  |
| C | עָיֵיל | il entre | Se dit de quelqu’un qui entre dans un lieu ou dans une discussion. |  |
| C | מְטָא | il est arrivé | Se dit aussi d’un moment qui arrive : מְטָא זְמַן « le moment est venu ». |  |
| C | שְׁבַק | il a laissé | Sert aussi dans les formules de renoncement à un bien ou à un droit. |  |
| C | שְׁדָא | il a jeté | Se dit aussi d’un acte qu’on « rejette » sur quelqu’un. |  |
| C | נְקַט | il a tenu | Dans la discussion : « il a pris tel cas pour exemple ». |  |
| C | פְּלִיג | il diverge | Le singulier de פְּלִיגִי. |  |
| C | אִיתְמַר | il a été dit | Introduit un enseignement des maîtres transmis : אִיתְמַר « on a dit ». |  |
| C | אַיְיתֵי | il a apporté | On amène un verset, une preuve ou un objet : מַיְיתֵי « il apporte (comme preuve) ». |  |
| C | אַפֵּיק | il a sorti | Forme causative de נָפַק : « il a sorti ». |  |
| C | קָם | il s’est levé | Aussi dans les formules légales où l’on « se tient » sur un cas. |  |
| C | תְּפַס | il a saisi | Il tient fermement une chose. |  |
| C | אַחְזֵי | il a montré | La forme causative de חֲזָא : « il a fait voir ». |  |
| C | שְׁאֵיל | il a demandé (une question) | Sert aussi dans le contexte de l’emprunt. |  |
| C | קְבַע | il a fixé | Un lieu, une règle ou un moment qu’on fixe. |  |
| C | חֲשִׁיב | il compte | Se dit de ce qui a de la valeur ou de ce qu’on prend en compte. |  |
| C | צָרִיךְ | il faut | Verbe de nécessité : צָרִיךְ לוֹמַר « il faut dire ». |  |
| C | פָּטַר | il a exempté | Le verbe de פָּטוּר. |  |
| C | אוֹדִי | il a reconnu | Reconnaître un fait ou un tort : voir aussi מוֹדֶה. |  |
| C | תְּבַע | il a réclamé (une dette) | Celui qui réclame son dû. |  |
| C | מְחַל | il a pardonné | Renoncement à une créance ou pardon d’une offense. |  |
| C | נָתַן | il a donné | L’équivalent hébreu de יְהַב. |  |
| C | גָּנַב | il a volé | Le verbe de גְּנֵבָה. |  |
| C | גָּזַל | il a pris de force | Le verbe de גְּזֵלָה. |  |
| C | קָרַב | il s’est approché | Aussi : l’offrande qu’on « approche » de l’autel. |  |
| C | חָלַק | il a partagé | Partager un bien, ou ne pas être d’accord. |  |
| C | דָּחֵי | il repousse | Écarter une preuve ou une explication : דָּחֵי « il la repousse ». |  |
| C | סַיֵּיעַ | il a soutenu | Apporter une preuve à une opinion : מְסַיֵּיעַ לֵיהּ « il l’appuie ». |  |
| C | לָמַד | il a appris | Le verbe de la déduction : « il l’a appris de… ». |  |
| C | הוֹרָה | il a enseigné la règle | Rendre une décision de halakha. |  |
| C | הִתִּיר | il a rendu permis | Le contraire d’אָסַר. |  |
| C | טִהֵר | il a rendu pur | Rendre pur ; le contraire de טִמֵּא. |  |
| C | זָכָה | il a gagné | Obtenir un droit ou un mérite : « il a acquis ». |  |
| C | קָנָה | il a acquis | Le verbe de קִנְיָן. |  |
| C | הִקְנָה | il a transféré la propriété | Faire acquérir à un autre. |  |
| C | שָׁמַר | il a gardé | Le verbe de שׁוֹמֵר. |  |
| C | כָּתַב | il a écrit | Le verbe de כְּתִיב. |  |
| C | הָלַךְ | il est allé | L’équivalent hébreu de אֲזַל. |  |
| C | בָּא | il est venu | L’équivalent hébreu de אֲתָא. |  |
| C | יָצָא | il est sorti | L’équivalent hébreu de נְפַק. |  |
| C | נִכְנַס | il est entré | Entrer dans un lieu ou dans une période. |  |
| C | עָמַד | il s’est tenu debout | Verbe de position et d’arrêt. |  |
| C | יָשַׁב | il s’est assis | L’équivalent hébreu de יְתֵיב. |  |
| C | שָׁאַל | il a demandé | L’équivalent hébreu de שְׁאֵיל. |  |
| C | הֵשִׁיב | il a répondu | Répondre, ou rendre un bien. |  |
| C | הוֹסִיף | il a ajouté | Ajouter à un montant ou à une règle. |  |
| C | הִתְחִיל | il a commencé | Entamer une action ou un discours. |  |
| C | גָּמַר | il a terminé | Terminer, ou conclure. Voisin de גְּמָרָא. |  |
| C | שָׁתָה | il a bu | Le verbe de la boisson. |  |
| C | לָבַשׁ | il a porté (un vêtement) | Se vêtir. |  |
| C | נָשָׂא | il a porté | Porter un fardeau, ou épouser une femme. |  |
| C | עָשָׂה | il a fait | L’équivalent hébreu de עֲבַד. |  |
| C | הָיָה | il a été | L’équivalent hébreu de הֲוָה. |  |
| C | רָאָה | il a vu | L’équivalent hébreu de חֲזָא. |  |
| C | הֵבִיא | il a apporté | L’équivalent hébreu de אַיְיתֵי. |  |
| C | קִיֵּים | il a accompli | Accomplir un commandement ou maintenir une règle. |  |
| C | בִּטֵּל | il a annulé | Annuler un acte, une règle ou un contrat. |  |
| C | מִיבָּעֵי לֵיהּ | il aurait dû dire | Une objection : si le texte voulait dire cela, il aurait dû l’exprimer ainsi. |  |

## Personnes, famille, temps, nombres

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | רַבִּי | mon maître | Le titre des maîtres de la Terre d’Israël ; « רַבִּי » seul désigne Rabbi Yehouda HaNasi. |  |
| B | דַּעְתָּא | esprit | La pensée ou l’avis de quelqu’un. |  |
| C | אִינִישׁ | homme | « אִינִישׁ » : quelqu’un, un homme quelconque. |  |
| C | גַּבְרָא | homme | Dans les récits : « הָהוּא גַּבְרָא » (un certain homme). |  |
| C | אִתְּתָא | femme | Aussi « אִיתְּתֵיהּ » (sa femme). |  |
| C | בַּר | fils de | Dans les noms (רַבִּי יְהוּדָה בַּר אִלְעַאי), où il correspond à l’hébreu בֶּן. |  |
| C | חַבְרֵיהּ | son compagnon | Dans les textes de droit : « חַבְרֵיהּ » désigne l’autre personne, le prochain. |  |
| C | מָרֵיהּ | son maître | Le maître d’un esclave ou d’un animal, le propriétaire d’un bien. |  |
| C | מָר | maître | Titre de politesse : « מָר » s’adresse à un maître respecté. |  |
| C | רַב | maître | Le titre des maîtres de Babylonie ; « רַב » seul désigne souvent Abba Arikha. |  |
| C | יוֹמָא | jour | Dans « הָהוּא יוֹמָא » (ce jour-là) et dans le nom du traité Yoma, le jour de Kippour. |  |
| C | לֵילְיָא | nuit | La nuit, par opposition à יוֹמָא. |  |
| C | שַׁתָּא | année | Aussi : « בְּהָא שַׁתָּא » (cette année-là). |  |
| C | עָלְמָא | monde | Dans « כּוּלֵּי עָלְמָא » (tout le monde) et « אָמַר עָלְמָא » (les gens disent). |  |
| C | מַיָּא | eau | L’eau, dans les lois de pureté et dans les récits. |  |
| C | בֵּיתָא | maison | La maison, dans les lois et les récits. |  |
| C | מִילְּתָא | chose | Un mot courant pour « une chose », « une question » : « מִילְּתָא » ou « הָנֵי מִילֵּי ». |  |
| C | חַד | un | Le chiffre un, aussi « un certain » : « חַד גַּבְרָא » (un homme). |  |
| C | תְּרֵי | deux | Deux : « תְּרֵי » (masculin) et « תַּרְתֵּי » (féminin). |  |
| C | תְּלָתָא | trois | Trois : le masculin « תְּלָתָא », le féminin « תְּלָת ». |  |
| C | אַרְבְּעָה | quatre | Quatre ; le féminin est « אַרְבַּע ». |  |
| C | חַמְשָׁה | cinq | Cinq ; le féminin est « חָמֵשׁ ». |  |
| C | שִׁיתָּא | six | Six en araméen ; l’hébreu dit « שִׁשָּׁה ». |  |
| C | שִׁבְעָה | sept | Sept ; le féminin est « שֶׁבַע ». |  |
| C | עַשְׂרָה | dix | Dix ; le féminin est « עֶשֶׂר » ; aussi un « minyan », dix hommes. |  |
| C | אַבָּא | père | Père ; aussi titre d’honneur (« Abba » Chaoul, Abba Arikha). |  |
| C | אָחָא | frère | Frère ; « אֲחוּהּ » (son frère) apparaît souvent dans les lois de succession. |  |
| C | בְּרָא | fils | Fils, en araméen : « בְּרֵיהּ » (son fils). |  |
| C | בְּרַתָּא | fille | Fille, en araméen : « בְּרָתֵיהּ » (sa fille). |  |
| C | סָבָא | vieillard | Le vieux, l’ancien ; aussi le grand-père. |  |
| C | יַנּוּקָא | petit enfant | Un très jeune enfant ; « תִּינוֹק » en hébreu. |  |
| C | עַבְדָּא | esclave | L’esclave cananéen et le serviteur, dans les lois de la vente et de l’affranchissement. |  |
| C | בַּעְלָהּ | son mari | Le mari ; « בַּעַל » est aussi le propriétaire, le maître d’une chose. |  |
| C | כֹּהֵן | prêtre | Le descendant d’Aaron, qui bénit le peuple et reçoit certains dons. |  |
| C | תַּלְמִידָא | disciple | Celui qui étudie auprès d’un maître. |  |
| C | עַנְיָא | pauvre | Celui qui n’a pas de quoi vivre ; l’aumône lui est due. |  |
| C | עַתִּירָא | riche | Le contraire de עַנְיָא. |  |
| C | מַלְכָּא | roi | Un souverain ; aussi dans les paraboles de la Guémara. |  |
| C | סָהֲדָא | témoin | Celui qui atteste un fait devant le tribunal. |  |
| C | נָשֵׁי | les femmes | Pluriel de אִתְּתָא. |  |
| C | אַרְמַלְתָּא | veuve | La femme dont le mari est mort. |  |
| C | יְתוֹמָא | orphelin | L’enfant qui a perdu son père. |  |
| C | עַמָּא | peuple | Un peuple ; les gens en général. |  |
| C | נָכְרִי | non-juif | Celui qui n’appartient pas au peuple juif. |  |
| C | גּוֹי | non-juif | Une nation ; le mot désigne aussi une personne non juive. |  |
| C | שְׁלִיחָא | envoyé | Celui qui agit au nom d’un autre. |  |
| C | צַפְרָא | le matin | Le début du jour. |  |
| C | רַמְשָׁא | le soir | Le moment où le jour finit. |  |
| C | יַרְחָא | mois | Un mois du calendrier. |  |
| C | שִׁבְתָּא | semaine | Le mot désigne la semaine et aussi le jour du chabbat. |  |
| C | זִמְנָא | fois | Une fois ; l’occasion où quelque chose arrive. |  |
| C | עִדָּנָא | période | Un temps donné ; une saison. |  |
| C | שַׁעְתָּא | heure | Un instant précis. |  |
| C | שְׁמַיָּא | le ciel | Le ciel, ou Dieu quand on évite son nom (« le Ciel »). |  |
| C | קוּדְשָׁא בְּרִיךְ הוּא | le Saint, béni soit-Il | La façon habituelle de nommer Dieu dans la Guémara. |  |
| C | שְׁכִינְתָּא | la Présence divine | L’aspect de Dieu qui réside parmi les hommes. |  |
| C | אוֹרַיְיתָא | la Torah | La Loi écrite et son enseignement ; voir aussi מִדְּאוֹרַיְיתָא. |  |
| C | בֵּי כְנִישְׁתָּא | synagogue | La maison où l’on se réunit pour prier. |  |
| C | בֵּי מִדְרָשָׁא | maison d’étude | Le lieu où l’on étudie et où l’on enseigne. |  |
| C | מָחָר | demain | Le jour qui suit. |  |
| C | אֶתְמוֹל | hier | Le jour qui précède. |  |
| C | אִמָּא | mère | Celle qui a enfanté. |  |
| C | אַחְתָּא | sœur | La sœur. |  |
| C | חֲתַנָּא | gendre | Celui qui épouse, ou le mari de sa fille. |  |
| C | כַּלְתָּא | belle-fille | Celle qui épouse, ou la femme de son fils. |  |
| C | בַּר נָשׁ | un homme | Une personne indéterminée. |  |
| C | בְּנֵי נָשָׁא | les gens | Les hommes en général. |  |
| C | דַּרְדְּקֵי | enfants | Les petits enfants qu’on instruit. |  |
| C | רַחֲמָנָא | le Miséricordieux (Dieu | Dans la Guémara, « רַחֲמָנָא אָמַר » veut dire « la Torah dit », ou « Dieu a dit ». |  |
| C | אֱלָהָא | Dieu | Le mot araméen pour Dieu. |  |
| C | מַלְאָכָא | ange | Un envoyé de Dieu. |  |
| C | שָׂטָנָא | l’accusateur | Celui qui accuse devant Dieu. |  |
| C | עָלְמָא דְאָתֵי | le monde à venir | L’autre monde, où les justes ont leur part. |  |
| C | שְׁלָמָא | paix | Dit aussi « admettons » dans la discussion : שְׁלָמָא… אֶלָּא. |  |
| C | חִידּוּשָׁא | nouveauté | Ce qu’un texte apprend de nouveau. |  |
| C | פִּלְפּוּלָא | discussion serrée | Un raisonnement subtil. |  |
| C | מַעֲלִיוּתָא | supériorité | Ce qui rend un cas préférable. |  |
| C | חֲסִירוּתָא | manque | Ce qui fait défaut. |  |

## Vie quotidienne

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | זוּטָא | petit | Petit : « זוּטָא » ou « זוּטְרָא » ; aussi « Rav Zoutra », « le petit ». |  |
| B | אַתְרָא | lieu | Dans « בְּאַתְרָא » (à tel endroit) : on dit que la règle dépend du lieu, de la coutume locale. |  |
| C | לַחְמָא | pain | Le pain, aliment de base, dans les lois de la bénédiction et du repas. |  |
| C | בִּישְׂרָא | viande | La viande ; « בָּשָׂר וְחָלָב » est aussi une catégorie de lois alimentaires. |  |
| C | חַלְבָּא | lait | Le lait, par opposition à la viande. |  |
| C | בֵּיעֲתָא | œuf | Un œuf, dans les lois de la nourriture, du commerce et des signes de pureté. |  |
| C | מִילְחָא | sel | Le sel, qui assaisonne, conserve et sert à saler la viande. |  |
| C | מִשְׁחָא | huile | L’huile, pour manger, s’éclairer ou s’oindre. |  |
| C | גוּבְנָא | fromage | Le fromage, dans les lois de la nourriture (viande et lait). |  |
| C | תַּמְרֵי | dattes | La datte, fruit courant en Babylonie. |  |
| C | חִטֵּי | blé | Le blé, céréale de base. |  |
| C | פֵּירֵי | fruits | Les fruits, et plus largement ce que la terre produit. |  |
| C | בָּבָא | porte | La porte, et par image une grande division : Bava Kama, Bava Metsia, Bava Batra (« la première, la médiane, la dernière porte »). |  |
| C | אַרְעָא | terre | Le sol, la terre, aussi le pays : « אַרְעָא דְיִשְׂרָאֵל » (la Terre d’Israël). |  |
| C | גַּגָּא | toit | Le toit plat des maisons, avec son parapet. |  |
| C | כּוּתְלָא | mur | Le mur d’une maison ou d’une cour. |  |
| C | אִילָנָא | arbre | Un arbre, dans les lois des fruits et des limites des champs. |  |
| C | דִּיקְלָא | palmier | Le palmier-dattier, arbre courant en Babylonie. |  |
| C | חַקְלָא | champ | Le champ cultivé, dans les lois agricoles et civiles. |  |
| C | כַּרְמָא | vigne | La vigne, dans les lois des mélanges et des fruits. |  |
| C | נַהֲרָא | fleuve | Un fleuve ; en Babylonie, un canal d’irrigation. |  |
| C | בִּירָא | puits | Un puits, point d’eau et danger de chute. |  |
| C | שׁוּקָא | marché | Le marché, la rue où l’on commerce. |  |
| C | מָתָא | ville | Une ville ; « אֲנָשֵׁי מָתָא » (les gens de la ville). |  |
| C | אוֹרְחָא | chemin | Le chemin, et par image l’usage : « אוֹרְחֵיהּ » (sa manière habituelle). |  |
| C | כְּלִי | récipient | Un objet qui sert : récipient, outil. Il est central dans les lois de pureté (traité Kélim). |  |
| C | כְּסוּתָא | vêtement | Ce dont on se couvre : vêtement, étoffe. |  |
| C | סַכִּינָא | couteau | Le couteau, en particulier celui de l’abattage rituel. |  |
| C | מַקְלָא | bâton | Le bâton, pour marcher ou frapper. |  |
| C | חַבְלָא | corde | La corde, pour attacher ou puiser l’eau. |  |
| C | מַפְתְּחָא | clé | La clé, dans les lois de la garde et du chabbat. |  |
| C | שְׁטָרָא | acte écrit | Un document juridique : « שְׁטָר » est l’acte qui prouve une dette, un mariage ou une vente. |  |
| C | רֵישָׁא | début | Dans « רֵישָׁא וְסֵיפָא » : le début et la fin d’une Michna ; on se demande si les deux parties disent la même chose. |  |
| C | סֵיפָא | fin | Le contraire de רֵישָׁא : la fin d’une Michna, sa seconde partie. |  |
| C | גּוּפָא | corps | Il reprend le texte de la Michna après une digression : « גּוּפָא » (revenons au fond). |  |
| C | יְדָא | main | La main, dans les lois de pureté (lavage) et de l’action. |  |
| C | עֵינָא | œil | L’œil, aussi « mauvais œil » et « coup d’œil ». |  |
| C | לִבָּא | cœur | Le cœur, siège de l’intention : « רַחֲמָנָא לִבָּא בָּעֵי » (le Miséricordieux veut le cœur). |  |
| C | פּוּמָא | bouche | La bouche, de la parole et du repas. |  |
| C | אוּדְנָא | oreille | L’oreille, aussi du serviteur (lois de l’esclave). |  |
| C | רַגְלָא | pied | Le pied ; aussi « רֶגֶל » (fête de pèlerinage) en hébreu. |  |
| C | חֲמָרָא | âne | L’âne. À ne pas confondre avec « חַמְרָא » (le vin), qui s’écrit avec les mêmes lettres. |  |
| C | גַּמְלָא | chameau | Le chameau, animal de caravane. |  |
| C | כַּלְבָּא | chien | Le chien, de garde ou errant. |  |
| C | אַרְיָא | lion | Le lion, dans les lois des dommages et les récits. |  |
| C | בְּעִירָא | bétail | Un animal domestique, que l’on possède ou garde. |  |
| C | נוּנָא | poisson | Le poisson, dans les lois alimentaires et les récits. |  |
| C | טָב | bon | Bon : « טָב » est l’adjectif courant de l’araméen. |  |
| C | בִּישׁ | mauvais | Mauvais, par opposition à טָב. |  |
| C | סַגִּי | beaucoup | Il suffit : « סַגִּי » dans « לָא סַגִּי » (ce n’est pas suffisant). Aussi « beaucoup ». |  |
| C | פַּלְגָּא | moitié | La moitié : « פַּלְגָּא » (moitié), « פְּלוֹג » (partager). |  |
| C | אֶצְבְּעָא | doigt | Un doigt de la main. |  |
| C | כַּרְסָא | ventre | Le ventre. |  |
| C | שִׁנָּא | dent | Une dent. |  |
| C | שַׂעֲרָא | cheveu | Un cheveu ou un poil. |  |
| C | נַפְשָׁא | âme | Le souffle de vie ; la personne même. |  |
| C | רוּחָא | esprit | Le souffle, le vent ou l’esprit. |  |
| C | עַרְסָא | lit | Le meuble où l’on dort. |  |
| C | כּוּרְסְיָא | chaise | Le siège ou le trône. |  |
| C | פָּתוֹרָא | table | La table où l’on mange. |  |
| C | סִפְלָא | bassine | Un récipient creux. |  |
| C | תַּנּוּרָא | four | Le four où l’on cuit le pain. |  |
| C | נוּרָא | feu | La flamme et le feu. |  |
| C | קִיטְמָא | cendre | Ce qui reste du feu. |  |
| C | שְׁרָגָא | lampe | La lampe qu’on allume. |  |
| C | סְפִינְתָּא | bateau | Le navire. |  |
| C | טוּרָא | montagne | Une montagne. |  |
| C | יַמָּא | mer | La mer. |  |
| C | שִׁמְשָׁא | astre du jour | Le soleil. |  |
| C | סִיהֲרָא | lune | La lune. |  |
| C | כּוֹכְבָא | étoile | Une étoile. |  |
| C | עַפְרָא | poussière | La poussière du sol. |  |
| C | אַבְנָא | pierre | Une pierre. |  |
| C | אִימְּרָא | agneau | Un jeune mouton. |  |
| C | עִיזָּא | chèvre | Une chèvre. |  |
| C | חַיְיתָא | bête | Un animal. |  |
| C | צִיפֹּרָא | oiseau | Un oiseau. |  |
| C | תַּרְנְגוֹלָא | coq | Le coq ou la poule. |  |
| C | דֻּבָּא | ours | Un ours. |  |
| C | נַחְתּוֹמָא | boulanger | Celui qui fait le pain. |  |
| C | אֻמָּנָא | artisan | Celui qui exerce un métier. |  |
| C | נַגָּרָא | menuisier | Celui qui travaille le bois. |  |
| C | טַבָּחָא | boucher | Celui qui abat et vend la viande. |  |
| C | גַּרְדִּיָּא | tisserand | Celui qui tisse les étoffes. |  |
| C | אָסְיָא | médecin | Celui qui soigne les malades. |  |
| C | כּוּזָא | cruche | Un récipient pour l’eau. |  |
| C | דַּנָּא | jarre | Un grand récipient. |  |
| C | חַצְבָּא | cruche d’argile | Un récipient en terre cuite. |  |
| C | קַנְקַנָּא | jarre à vin | Un récipient pour le vin. |  |
| C | סַלָּא | panier | Un panier de fruits ou de pain. |  |
| C | כִּיסָא | bourse | Un petit sac qui contient de l’argent. |  |
| C | מַנְעוּלָא | serrure | Ce qui ferme une porte. |  |
| C | פִּיתְחָא | entrée | L’ouverture d’une maison. |  |
| C | דַּרְגָּא | marche | Une marche d’escalier. |  |
| C | מִגְדָּלָא | tour | Un bâtiment élevé. |  |
| C | גִּישְׁרָא | pont | Ce qui traverse un fleuve. |  |
| C | אִדְרָא | aire de battage | Le lieu où l’on bat le grain. |  |
| C | סוּדָרָא | foulard | Un morceau de tissu. |  |
| C | גְּלִימָא | manteau | Un vêtement de dessus. |  |
| C | חָלוּקָא | tunique | Un vêtement de dessous. |  |
| C | מְסָאנָא | chaussure | Ce qu’on met aux pieds. |  |
| C | חוּטָא | fil | Un fil de laine ou de lin. |  |
| C | מַחַטָא | aiguille | Une aiguille à coudre. |  |
| C | דּוּבְשָׁא | miel | Le miel d’abeille ou de dattes. |  |
| C | בִּצְלָא | oignon | Un légume. |  |
| C | שׁוּמָא | ail | Un bulbe de cuisine. |  |
| C | אֲגוֹזָא | noix | Un fruit à coque. |  |
| C | תְּאֵנְתָּא | figue | Un fruit de figuier. |  |
| C | עִנְבָּא | raisin | Le fruit de la vigne. |  |
| C | רִימּוֹנָא | grenade | Un fruit à nombreux grains. |  |
| C | חוֹמְצָא | vinaigre | Un liquide acide. |  |
| C | תּוֹרָא | bœuf | L’animal de labour. |  |
| C | עֶגְלָא | veau | Un jeune bovin. |  |
| C | גַּדְיָא | chevreau | Un jeune de la chèvre. |  |
| C | סוּסְיָא | cheval | Un cheval. |  |
| C | אַרְנְבָא | lièvre | Un lièvre. |  |
| C | חִוְיָא | serpent | Un serpent. |  |
| C | עַקְרַבָּא | scorpion | Un scorpion. |  |
| C | נִשְׁרָא | aigle | Un grand oiseau de proie. |  |
| C | פִּילָא | éléphant | Le plus grand des animaux. |  |
| C | צַבָּעָא | teinturier | Celui qui teint les étoffes. |  |
| C | סַנְדְּלָרָא | cordonnier | Celui qui fait les chaussures. |  |
| C | חַיָּיטָא | tailleur | Celui qui coud les vêtements. |  |
| C | נַפָּחָא | forgeron | Celui qui travaille le métal. |  |
| C | דַּיָּיגָא | pêcheur | Celui qui prend des poissons. |  |
| C | רְעִיָּא | berger | Celui qui garde le troupeau. |  |
| C | בַּלָּנָא | baigneur | Celui qui tient un bain public. |  |

## Berakhot (prière et bénédictions)

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | שֶׁבַח | louange | Les trois premières bénédictions de l’Amida sont des louanges (Berakhot 34a). | Berakhot 34a |
| A | בַּקָּשָׁה | demande | Les bénédictions du milieu de l’Amida sont des demandes (Berakhot 34a). | Berakhot 34a |
| A | הוֹדָאָה | remerciement | Les trois dernières bénédictions de l’Amida sont des remerciements (Berakhot 34a). Même racine que « admettre ». | Berakhot 34a |
| A | בֵּית הַמִּדְרָשׁ | la maison d’étude | Le lieu où l’on étudie. Le Talmud dit que Dieu aime plus les lieux d’étude que les synagogues (Berakhot 8a). | Berakhot 8a |
| A | תְּפִלַּת הַדֶּרֶךְ | la prière du voyageur | La prière que dit celui qui part en voyage, pour demander d’être protégé en chemin (Berakhot 29b-30a). | Berakhot 29b-30a |
| A | יְהֵא שְׁמֵיהּ רַבָּא | que son grand Nom soit (béni) | Le début de la réponse en araméen du Kaddich ; le Talmud la cite (Berakhot 3a). | Berakhot 3a |
| A | הֲנָאָה | jouissance | Le profit que l’on tire d’un bien. Il est interdit de jouir de ce monde sans dire de bénédiction (Berakhot 35a). | Berakhot 35a |
| A | אַשְׁמוּרָה | veille (de la nuit) | La nuit se divise en veilles : la Michna fixe l’heure du Chema du soir jusqu’à la fin de la première veille (Berakhot 1:1). | Berakhot 1:1 |
| A | עֲמוּד הַשַּׁחַר | le lever de l’aurore | La première lueur de l’aube : elle marque la limite après laquelle on ne peut plus dire le Chema du soir (Berakhot 1:1-2). | Berakhot 1:1-2 |
| A | נֵץ הַחַמָּה | le lever du soleil | Le moment où le soleil se montre : selon la Michna, on peut dire le Chema du matin jusqu’à cette heure (Berakhot 1:2). | Berakhot 1:2 |
| A | תְּכֵלֶת | bleu d’azur | Le fil bleu des franges. On distingue le matin « entre le bleu et le blanc » (Berakhot 1:2). | Berakhot 1:2 |
| A | חָתָן | marié | Le marié est dispensé de la lecture du Chema, la première nuit (Berakhot 2:5). | Berakhot 2:5 |
| A | מֵתוֹ מוּטָּל לְפָנָיו | dont le mort est devant lui | Celui qui doit enterrer un proche est dispensé du Chema, de la prière et des commandements, jusqu’à l’enterrement (Berakhot 3:1). | Berakhot 3:1 |
| B | צִיצִית | franges | Les franges attachées aux quatre coins d’un vêtement (Nombres 15:37-41). | Nombres 15:37-41 |
| B | כַּוָּנָה | intention | L’attention que l’on met en priant : les maîtres discutent de ce qu’il faut avoir à l’esprit. |  |
| B | שֶׁהֶחֱיָנוּ | « qui nous a fait vivre » | La bénédiction que l’on dit pour une nouveauté ou une joie (Berakhot, chapitre 9). Elle commence par ce mot. | chapitre 9 |
| B | זִמּוּן | l’invitation (à dire ensemble les grâces) | L’invitation qu’on fait à ceux qui ont mangé ensemble de dire la bénédiction après le repas (Berakhot, chapitre 7). | chapitre 7 |
| B | כּוֹס | coupe | La « coupe de bénédiction » : on dit les grâces sur une coupe de vin (Berakhot, chapitre 7). | chapitre 7 |
| B | בִּרְכַּת הַמָּזוֹן | les grâces après le repas | Les bénédictions dites après avoir mangé du pain à satiété (Berakhot, chapitre 7). | chapitre 7 |
| B | הַמּוֹצִיא | « qui fait sortir (le pain de la terre) » | La bénédiction du pain, qui commence par ce mot (Berakhot, chapitre 6). | chapitre 6 |
| B | בּוֹרֵא פְּרִי הָעֵץ | « qui crée le fruit de l’arbre » | La bénédiction des fruits d’arbre (Berakhot, chapitre 6). | chapitre 6 |
| B | בּוֹרֵא פְּרִי הָאֲדָמָה | « qui crée le fruit de la terre » | La bénédiction des légumes et des plantes (Berakhot, chapitre 6). | chapitre 6 |
| B | בּוֹרֵא מִינֵי מְזוֹנוֹת | « qui crée des sortes d’aliments » | La bénédiction des aliments de céréales qui ne sont pas du pain (Berakhot, chapitre 6). | chapitre 6 |
| C | בְּרָכָה | bénédiction | Une bénédiction : ce que l’on dit avant ou après avoir joui d’un bien, ou à l’occasion d’un événement. Berakhot est le traité des bénédictions. |  |
| C | מְבָרֵךְ | il bénit | Celui qui prononce la bénédiction : « עַל מָה מְבָרֵךְ ? » (quelle bénédiction dit-on sur cela ?). |  |
| C | תְּפִלָּה | prière | La prière, en particulier celle qu’on dit debout trois fois par jour (l’Amida). |  |
| C | מִתְפַּלֵּל | il prie | Celui qui prie : « הַמִּתְפַּלֵּל » (celui qui prie). |  |
| C | קְרִיאַת שְׁמַע | la lecture du Chema | Les trois passages (« Écoute, Israël… ») que l’on lit matin et soir. La Michna ouvre Berakhot sur l’heure de cette lecture. |  |
| C | שַׁחֲרִית | prière du matin | Le matin ; la prière dite le matin. |  |
| C | מִנְחָה | prière de l’après-midi | La prière de l’après-midi, qui correspond à l’offrande du soir ; le mot désigne aussi l’offrande de farine. |  |
| C | עַרְבִית | prière du soir | La prière du soir, dite après la tombée de la nuit. |  |
| C | שְׁמוֹנֶה עֶשְׂרֵה | les dix-huit (bénédictions) | Le nom de la prière centrale, qui comptait dix-huit bénédictions à l’origine (une dix-neuvième fut ajoutée plus tard). |  |
| C | עֲמִידָה | la prière debout | La prière que l’on dit debout, les pieds joints. |  |
| C | תְּפִלִּין | tefilin | Les deux boîtiers de cuir contenant des passages de la Torah, que l’on porte sur le bras et sur la tête. |  |
| C | מְזוּזָה | mezouza | Le parchemin fixé au montant de la porte, avec des passages de la Torah. |  |
| C | אָמֵן | amen | La réponse à une bénédiction : on confirme ce qu’un autre vient de dire. |  |
| C | תַּחֲנוּנִים | supplications | Des supplications que l’on ajoute à la prière, à titre personnel. |  |
| C | צִבּוּר | communauté | La communauté ; « תְּפִלַּת הַצִּבּוּר » est la prière dite en assemblée. |  |
| C | שְׁלִיחַ צִבּוּר | l’officiant | Celui qui dit la prière à voix haute pour la communauté. |  |
| C | בֵּית הַכְּנֶסֶת | la synagogue | Le lieu de prière et de réunion de la communauté. |  |
| C | עָנָה | il a répondu | Celui qui « répond » amen à une bénédiction : « הָעוֹנֶה אָמֵן ». |  |
| C | הֶפְסֵק | interruption | Ce qui interrompt entre une bénédiction et l’acte qu’elle accompagne : il peut obliger à la redire. |  |
| C | מָזוֹן | nourriture | Ce qui nourrit. « בִּרְכַּת הַמָּזוֹן » est la bénédiction dite après le repas. |  |
| C | פַּת | pain | Le pain, dans les lois de la bénédiction et du repas ; le mot araméen est לַחְמָא. |  |
| C | יַיִן | vin | Le vin, que l’on bénit avant de le boire et sur lequel on dit les grâces. |  |
| C | עֵץ | arbre | Dans « פְּרִי הָעֵץ » (le fruit de l’arbre) : la bénédiction des fruits d’arbre. |  |
| C | אֲדָמָה | terre | Dans « פְּרִי הָאֲדָמָה » (le fruit de la terre) : la bénédiction des légumes et des plantes. |  |

## Chabbat

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | מְלָאכָה | travail (interdit le chabbat) | Le travail interdit le chabbat n’est pas l’effort, mais l’une des trente-neuf activités créatrices que la Michna énumère (Chabbat 7:2), modelées sur la construction du Sanctuaire. | Chabbat 7:2 |
| A | רְשׁוּת הָרַבִּים | le domaine public | La rue ou la place large où la foule passe : on n’y transporte rien d’un lieu à l’autre le chabbat (Chabbat 1:1). | Chabbat 1:1 |
| A | זוֹרֵעַ | il sème | L’une des trente-neuf activités (Chabbat 7:2), la première de la liste. | Chabbat 7:2 |
| A | נֵר חֲנֻכָּה | la lumière de Hanoucca | La lampe allumée pour Hanoucca : le traité Chabbat dit comment elle s’allume (Chabbat 21b). | Chabbat 21b |
| A | דָּבָר שֶׁאֵינוֹ מִתְכַּוֵּן | un acte dont on n’a pas l’intention du résultat | Une conséquence qu’on ne cherche pas : elle est permise à certaines conditions. Un débat célèbre entre Rabbi Yehouda et Rabbi Chimon. |  |
| A | פְּסִיק רֵישֵׁיהּ | la conséquence inévitable (« coupe-lui la tête ») | Quand le résultat est certain, comme couper la tête d’un animal (il mourra) : peut-on dire qu’on n’en avait pas l’intention ? Les maîtres en discutent (Chabbat 75a). Une expression célèbre du traité. | Chabbat 75a |
| A | חַטָּאת | sacrifice d’expiation (pour une faute involontaire) | L’offrande que l’on doit pour avoir transgressé le chabbat par erreur (Chabbat 7:1). | Chabbat 7:1 |
| A | בֵּין הַשְּׁמָשׁוֹת | le crépuscule | Le moment indécis entre le jour et la nuit : on doute s’il appartient encore au jour (Chabbat 34b). | Chabbat 34b |
| A | לֶחֶם מִשְׁנֶה | les deux pains (du chabbat) | On prend deux pains entiers pour les repas du chabbat, en souvenir de la manne (Chabbat 117b). | Chabbat 117b |
| A | עֹנֶג | plaisir | Appeler le chabbat « délice » (Isaïe 58:13) : on le fête par un bon repas (Chabbat 118a). | Chabbat 118a, Isaïe 58:13 |
| A | יוֹלֶדֶת | femme qui accouche | La femme qui accouche : on transgresse le chabbat pour elle (Chabbat 18:3). | Chabbat 18:3 |
| B | בּוֹרֵר | il trie | Trier : séparer le bon du mauvais. Le Talmud discute des conditions où cela reste permis (à la main, pour un usage immédiat). |  |
| B | מַבְעִיר | il allume (un feu) | Allumer un feu : l’activité qui interdit de faire du feu le chabbat (Exode 35:3). | Exode 35:3 |
| B | הַדְלָקָה | allumage (d’une lampe) | Allumer la lampe avant l’entrée du chabbat, ou celle de Hanoucca : le Talmud discute des mèches et des huiles qu’on peut y mettre (Chabbat, chapitre 2). | chapitre 2 |
| B | שֶׁמֶן | huile (de lampe) | Le combustible des lampes : le Talmud dit quelles huiles brûlent bien, et lesquelles on ne peut pas utiliser pour la lumière du chabbat (Chabbat, chapitre 2). | chapitre 2 |
| B | פְּתִילָה | mèche | La mèche de la lampe : on discute des matières dont elle peut être faite. |  |
| B | מֻקְצֶה | ce qui est mis de côté (qu’on ne manipule pas) | Ce qui n’est pas destiné à servir le chabbat et qu’on ne déplace pas : les maîtres discutent ce que couvre cette règle. |  |
| B | מִילָה | circoncision | La circoncision au huitième jour, qui repousse même le chabbat (Chabbat, chapitre 19). | chapitre 19 |
| C | אָב | père | Chacune des trente-neuf activités interdites est un « père » (אָב) ; ce qui s’en rapproche en est un « dérivé » (תּוֹלָדָה). |  |
| C | תּוֹלָדָה | dérivé (d’un travail principal) | Une activité qui ressemble à l’une des trente-neuf, et qui est interdite pour la même raison. Même racine que « enfanter ». |  |
| C | רְשׁוּת הַיָּחִיד | le domaine privé | Un espace clos et élevé, comme une maison ou une cour, qui est celui d’une personne ou d’un groupe. |  |
| C | כַּרְמְלִית | carmelit (domaine intermédiaire) | Un lieu qui n’est ni vraiment public ni vraiment privé (mer, champ, ruelle large). Transporter y est interdit par les Sages, non par la Torah. |  |
| C | מָקוֹם פָּטוּר | lieu exempt | Un espace trop petit, ou trop peu élevé, pour compter comme un domaine : on peut y déposer sans transgresser. |  |
| C | הוֹצָאָה | transport (d’un domaine à l’autre) | Faire sortir un objet d’un domaine à l’autre : l’une des trente-neuf activités interdites. Même racine que « sortir ». |  |
| C | עֲקִירָה | levée | Le premier temps du transport : on soulève l’objet de sa place. On ne transgresse qu’avec la levée et le dépôt. |  |
| C | הַנָּחָה | dépôt | Le second temps du transport : on pose l’objet dans l’autre domaine. |  |
| C | תְּחוּם | limite (de déplacement le chabbat) | La distance qu’on peut parcourir le chabbat au-delà de la ville : deux mille coudées. |  |
| C | עֵרוּב | érouv | Un acte symbolique qui permet de considérer plusieurs domaines comme un seul, ou de prolonger sa limite : le traité Eroubin lui est consacré. |  |
| C | אַמָּה | coudée (mesure) | Environ cinquante centimètres : l’unité de mesure des distances, des hauteurs et des limites. |  |
| C | אַרְבַּע אַמּוֹת | quatre coudées (l’espace d’une personne) | L’espace qui entoure une personne : il compte comme un domaine pour celui qui s’y tient. |  |
| C | טֶפַח | palme (largeur de la main) | Une mesure de largeur, d’environ huit centimètres : c’est avec elle que l’on définit les domaines. |  |
| C | אֲוִיר | espace | L’espace au-dessus d’un domaine, qui en fait partie jusqu’à une certaine hauteur. |  |
| C | כִּיס | poche | L’endroit où l’on porte un objet : ce qu’on porte dans sa poche est transporté. |  |
| C | חָצֵר | cour | Une cour commune à plusieurs maisons ; c’est un domaine privé, avec ses règles d’érouv. |  |
| C | מִרְפֶּסֶת | balcon | Une construction ouverte en saillie, dont le statut dépend de ce qui l’entoure. |  |
| C | מָבוֹי | ruelle | Une ruelle ouverte d’un côté, que l’on peut fermer par un montant pour la traiter comme un domaine privé. |  |
| C | מְחִיצָה | cloison | Un mur ou une clôture qui délimite un domaine. |  |
| C | חוֹרֵשׁ | il laboure | Le labour : la deuxième activité de la liste. |  |
| C | קוֹצֵר | il moissonne | La moisson : la troisième activité de la liste. |  |
| C | טוֹחֵן | il moud | La mouture des grains : l’une des activités de préparation du pain. |  |
| C | לָשׁ | il pétrit | Pétrir la pâte : l’une des activités de préparation du pain. |  |
| C | אוֹפֶה | il cuit au four | Cuire le pain : la dernière activité de la chaîne qui mène du grain au pain. |  |
| C | גּוֹזֵז | il tond (la laine) | Tondre : l’une des activités de préparation du vêtement. |  |
| C | צוֹבֵעַ | il teint | Teindre la laine ou le tissu. |  |
| C | טוֹוֶה | il file (la laine) | Filer le fil à partir de la laine. |  |
| C | אוֹרֵג | il tisse | Tisser le tissu à partir du fil. |  |
| C | קוֹשֵׁר | il noue | Faire un nœud durable : l’une des trente-neuf activités. |  |
| C | מַתִּיר | il dénoue | Défaire un nœud durable ; le même mot veut dire « permettre ». Voir אָסוּר et מֻתָּר. |  |
| C | תּוֹפֵר | il coud | Coudre deux étoffes : au moins deux points. |  |
| C | קוֹרֵעַ | il déchire | Déchirer pour recoudre ensuite : l’une des trente-neuf activités. |  |
| C | שׁוֹחֵט | il abat (un animal) | Abattre un animal : l’une des trente-neuf activités. |  |
| C | כּוֹתֵב | il écrit | Écrire au moins deux lettres : l’une des trente-neuf activités. |  |
| C | מוֹחֵק | il efface | Effacer pour écrire à la place : l’une des trente-neuf activités. |  |
| C | בּוֹנֶה | il construit | Construire, même une petite chose : l’une des trente-neuf activités. |  |
| C | סוֹתֵר | il démolit | Démolir pour reconstruire. |  |
| C | מְכַבֶּה | il éteint | Éteindre un feu ou une flamme : l’une des trente-neuf activités. |  |
| C | מַכֶּה בַּפַּטִּישׁ | il frappe avec le marteau (travail de finition) | La dernière des trente-neuf : le geste qui termine un ouvrage, quand on y met la dernière main. |  |
| C | נֵר | lampe | La lampe qu’on allume avant l’entrée du chabbat. |  |
| C | כִּבּוּי | extinction | Éteindre un feu ou une lampe : voir מְכַבֶּה. |  |
| C | חֲנֻכָּה | Hanoucca | La fête des lumières. La Guémara demande « מַאי חֲנֻכָּה ? » (qu’est-ce que Hanoucca ?) dans le traité Chabbat (21b). |  |
| C | בִּשּׁוּל | cuisson | Cuire ou chauffer un aliment : l’une des trente-neuf activités. |  |
| C | אֲפִיָּה | cuisson au four | La cuisson du pain ou de la pâte au four. |  |
| C | תַּבְשִׁיל | plat cuit | Un plat cuit ; l’« érouv des plats » permet de préparer le chabbat un jour de fête. |  |
| C | טִלְטוּל | déplacement (d’un objet) | Déplacer un objet à l’intérieur d’un domaine, sans le sortir : interdit par les Sages pour certains objets. |  |
| C | שְׁבוּת | interdit rabbinique | Un acte que les Sages ont interdit le chabbat, par précaution, bien qu’il ne fasse pas partie des trente-neuf. Même racine que « chabbat ». |  |
| C | שׁוֹגֵג | involontaire | Celui qui transgresse sans le savoir : il est en général tenu d’un sacrifice, alors que le délibéré (מֵזִיד) encourt une peine plus lourde. |  |
| C | מֵזִיד | volontaire | Celui qui transgresse en connaissance de cause, par opposition à שׁוֹגֵג. |  |
| C | מִתְכַּוֵּן | il a l’intention | Celui qui a l’intention de faire ce qui arrive. Même racine que « intention » (כַּוָּנָה). |  |
| C | סְקִילָה | lapidation | La peine capitale de la Torah pour qui profane le chabbat de façon délibérée, avec avertissement et témoins. |  |
| C | כָּרֵת | retranchement (peine céleste) | Une peine que la Torah laisse à Dieu : pour un acte délibéré sans témoins ni avertissement. |  |
| C | הַתְרָאָה | avertissement (avant la faute) | L’avertissement que deux témoins doivent donner avant l’acte, pour que la peine soit appliquée. |  |
| C | קִדּוּשׁ | sanctification (récitée sur le vin) | La bénédiction par laquelle on proclame la sainteté du jour, sur une coupe de vin. |  |
| C | הַבְדָּלָה | séparation (à la fin du chabbat) | La bénédiction qui sépare le chabbat des jours profanes, à la sortie du chabbat. |  |
| C | עֶרֶב שַׁבָּת | la veille du chabbat | Le vendredi : on y prépare le chabbat, et les lampes s’y allument avant la nuit. |  |
| C | מוֹצָאֵי שַׁבָּת | la sortie du chabbat | Le samedi soir, à l’apparition des étoiles : la Havdala s’y dit. |  |
| C | סְעוּדָה | repas | Le repas : on en fait trois le chabbat. |  |
| C | פִּקּוּחַ נֶפֶשׁ | sauvegarde de la vie | Quand une vie est en jeu, on transgresse le chabbat pour la sauver : c’est la règle qui prime sur presque tout interdit. |  |
| C | סַכָּנָה | danger | Un danger pour la vie, qui permet de transgresser le chabbat. |  |
| C | חוֹלֶה | malade | Un malade : le chabbat est transgressé pour lui s’il est en danger ; sinon, des allégements limités s’appliquent. |  |

## Pessahim

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | מַצָּה | pain azyme | Le pain non levé, qu’on mange la nuit du Séder. La Michna dit avec quelles céréales on l’accomplit (Pessahim 2:5). | Pessahim 2:5 |
| A | בְּדִיקַת חָמֵץ | la recherche du levain | La recherche qu’on fait la nuit du 14, avant la fête : c’est la première Michna du traité (Pessahim 1:1). | Pessahim 1:1 |
| A | אוֹר לְאַרְבָּעָה עָשָׂר | la nuit qui commence le 14 | Les premiers mots de la Michna : « אוֹר » veut dire ici la nuit, ce que précise la Guémara (Pessahim 2a). | Pessahim 2a |
| A | לְאוֹר הַנֵּר | à la lumière de la bougie | On cherche le levain à la lumière d’une lampe (Pessahim 1:1) ; la Guémara explique ce choix. | Pessahim 1:1 |
| A | חוֹרִין וּסְדָקִים | trous et fissures | Les cachettes où le levain peut se trouver : la Michna en parle à propos de la recherche (Pessahim 1:2). | Pessahim 1:2 |
| A | בִּעוּר חָמֵץ | l’élimination du levain | On brûle ou on fait disparaître le levain : selon Rabbi Yehouda dans la Michna, on le mange jusqu’à la quatrième heure du jour, on le garde jusqu’à la cinquième et on le brûle au début de la sixième (Pessahim 1:4). Rabbi Meïr donne un autre horaire. | Pessahim 1:4 |
| A | שְׂעוֹרִים | orge | L’une des cinq céréales de la Michna qui peuvent devenir du levain (Pessahim 2:5). | Pessahim 2:5 |
| A | כֻּסְמִין | épeautre | L’une des cinq céréales de la Michna (Pessahim 2:5) ; l’identification en épeautre est la traditionnelle. | Pessahim 2:5 |
| A | שִׁבֹּלֶת שׁוּעָל | avoine | L’une des cinq céréales de la Michna (Pessahim 2:5) ; l’identification en avoine est la traditionnelle. | Pessahim 2:5 |
| A | שִׁיפּוֹן | seigle | L’une des cinq céréales de la Michna (Pessahim 2:5) ; l’identification en seigle est la traditionnelle. | Pessahim 2:5 |
| A | בֵּין הָעַרְבַּיִם | entre les deux soirs (l’après-midi) | Le moment où l’on égorge l’agneau, l’après-midi du 14 (Exode 12:6) ; la Michna fixe l’heure (Pessahim 5:1). | Pessahim 5:1, Exode 12:6 |
| A | תָּמִיד | sacrifice perpétuel | L’offrande quotidienne du Temple, qu’on offre avant l’agneau pascal (Pessahim 5:1). | Pessahim 5:1 |
| A | עֲזָרָה | le parvis du Temple | La cour du Temple où l’on égorgeait l’agneau, par groupes (Pessahim 5:5). | Pessahim 5:5 |
| A | צָלִי | rôti | L’agneau doit être rôti ; la Michna interdit de le manger cru ou bouilli (Pessahim 7:1). | Pessahim 7:1 |
| A | אֲפִיקוֹמָן | ce qu’on mange après le repas | Un mot d’origine grecque. La Michna interdit de terminer le repas de l’agneau par un autre aliment ou une autre compagnie ; le sens exact du mot est discuté (Pessahim 10:8). | Pessahim 10:8 |
| A | דֶּרֶךְ רְחוֹקָה | un voyage lointain | Un des cas qui reporte à la seconde Pâque : la Michna dit à partir d’où l’on est « loin » (Pessahim 9:2). | Pessahim 9:2 |
| A | הַגָּדָה | récit | Le récit de la sortie d’Égypte, que chacun doit se faire comme s’il y était sorti (Pessahim 10:5). | Pessahim 10:5 |
| A | מַה נִּשְׁתַּנָּה | en quoi est-ce différent ? | Les mots d’une question que l’enfant pose le soir du Séder, selon la Michna (Pessahim 10:4). | Pessahim 10:4 |
| A | אַרְבַּע כּוֹסוֹת | les quatre coupes (de vin) | On boit quatre coupes de vin à la table du Séder : même le plus pauvre ne doit pas en recevoir moins (Pessahim 10:1). | Pessahim 10:1 |
| A | מָרוֹר | herbes amères | Les herbes amères que l’on mange avec l’agneau et les azymes (Exode 12:8) ; la Michna énumère lesquelles conviennent (Pessahim 2:6). | Pessahim 2:6, Exode 12:8 |
| A | חֲזֶרֶת | laitue (herbe amère) | Première des herbes amères que nomme la Michna (Pessahim 2:6) ; l’identification en laitue est la traditionnelle. | Pessahim 2:6 |
| A | חֲרוֹסֶת | ḥaroset (purée de fruits) | La purée dans laquelle on trempe les herbes amères : la Michna dit que ce n’est pas un commandement (Pessahim 10:3). | Pessahim 10:3 |
| A | הֲסָבָּה | s’accouder (en signe de liberté) | Manger accoudé, comme les hommes libres : même le plus pauvre ne mange pas avant de s’accouder (Pessahim 10:1). | Pessahim 10:1 |
| A | חֵרוּת | liberté | Le passage « de l’esclavage à la liberté », que la Michna met dans le récit (Pessahim 10:5). | Pessahim 10:5 |
| A | הַלֵּל | Hallel (psaumes de louange) | Les psaumes 113 à 118, qu’on dit à la fête (Pessahim 5:7 ; 10:6). | Pessahim 5:7 |
| B | חָמֵץ | levain | Une pâte de l’une des cinq céréales qui a eu le temps de lever : on ne peut ni le manger ni le posséder à Pâque (Exode 12:19). | Exode 12:19 |
| B | שְׂאוֹר | levain (pâte qui fait lever) | La pâte fermentée qu’on met pour faire lever : la Torah interdit aussi de le garder (« שְׂאֹר לֹא יִמָּצֵא בְּבָתֵּיכֶם », Exode 12:19). | Exode 12:19 |
| B | בַּל יֵרָאֶה וּבַל יִמָּצֵא | qu’il ne soit ni vu ni trouvé | La double interdiction de la Torah à propos du levain pendant la fête (Exode 13:7 ; 12:19). | Exode 13:7 |
| B | בֶּצֶק | pâte | La pâte non cuite : celle qui lève devient du levain (Pessahim, chapitre 3). | chapitre 3 |
| B | נָא | cru | L’agneau ne se mange ni cru ni bouilli (Exode 12:9). | Exode 12:9 |
| B | מְבֻשָּׁל | bouilli | Cuit à l’eau, ce qui est interdit pour l’agneau pascal (Exode 12:9). | Exode 12:9 |
| B | חֲבוּרָה | groupe (qui mange l’agneau ensemble) | Le groupe qui s’inscrit à l’avance pour manger l’agneau ensemble : on ne le partage pas à n’importe qui (Pessahim, chapitre 8). | chapitre 8 |
| B | עֶצֶם | os | On ne brise aucun os de l’agneau pascal (Exode 12:46). | Exode 12:46 |
| B | פֶּסַח שֵׁנִי | la seconde Pâque | Un mois plus tard (le 14 iyar), pour ceux qui n’ont pu offrir l’agneau à temps, par impureté ou voyage lointain (Nombres 9 ; Pessahim, chapitre 9). | Nombres 9, chapitre 9 |
| C | פֶּסַח | Pâque | À la fois la fête (le 15 nissan) et l’agneau qu’on offrait l’après-midi du 14, puis qu’on mangeait la nuit. Le traité Pessahim (« les Pâques ») lui est consacré. |  |
| C | בִּיטּוּל | annulation | Une déclaration par laquelle on renonce au levain qu’on n’a pas trouvé ; la formule traditionnelle est en araméen. |  |
| C | קֶמַח | farine | La farine, que l’eau transforme en pâte. |  |
| C | קָרְבַּן פֶּסַח | l’agneau pascal | L’agneau offert au Temple l’après-midi du 14 et mangé la nuit, rôti, avec des azymes et des herbes amères. |  |
| C | שֶׂה | agneau | La bête de l’offrande : un agneau ou un chevreau, âgé d’un an, sans défaut. |  |
| C | בֵּית הַמִּקְדָּשׁ | le Temple | Le Temple de Jérusalem, où l’on offre l’agneau pascal. |  |
| C | מִזְבֵּחַ | autel | L’autel du Temple, sur lequel on verse le sang. |  |
| C | דָּם | sang | Le sang de l’agneau : on l’asperge sur l’autel. |  |
| C | זְרִיקָה | aspersion (du sang) | Le geste par lequel on jette le sang sur l’autel. |  |
| C | אֵשׁ | feu | L’agneau pascal ne se mange que rôti au feu. |  |
| C | סֵדֶר | ordre | L’ordre : le repas de la première nuit de Pâque suit des étapes fixes. |  |
| C | יְצִיאַת מִצְרַיִם | la sortie d’Égypte | L’événement que la fête rappelle : on le raconte, on le mange (azymes, herbes amères) et on le boit (quatre coupes). |  |
| C | זֵכֶר | souvenir | Tout ce qu’on fait le soir du Séder est un souvenir de la sortie d’Égypte et du Temple. |  |
| C | יוֹם טוֹב | jour de fête | Un jour de fête, où l’on s’interdit la plupart des travaux, sauf ce qui sert à manger. |  |
| C | חַג | fête | Pâque, Chavouot et Soukkot sont les trois fêtes de pèlerinage. |  |

## Bava Metsia

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | שׁוֹמֵר חִנָּם | gardien gratuit (non payé) | Il garde sans rien recevoir : il jure qu’il n’a pas été négligent et ne rembourse pas, sauf négligence (Bava Metsia 7:8). | Bava Metsia 7:8 |
| A | שׁוֹמֵר שָׂכָר | gardien payé | Il garde contre paiement : il rembourse le vol et la perte, et jure pour les cas de mort, de blessure ou de capture (Bava Metsia 7:8). | Bava Metsia 7:8 |
| A | שׁוֹאֵל | emprunteur (d’un objet) | Il emprunte gratuitement : il rembourse tout, même en cas de force majeure, sauf si le propriétaire travaille avec lui (Bava Metsia 7:8). | Bava Metsia 7:8 |
| A | שׂוֹכֵר | locataire | Il loue un objet ou une bête : la Michna lui applique le régime du gardien payé (Bava Metsia 7:8). | Bava Metsia 7:8 |
| A | גְּנֵבָה וַאֲבֵדָה | vol et perte | Les deux cas dont le gardien payé répond (Bava Metsia 7:8) : le vol et la perte, par opposition à la mort ou à la capture de la bête. | Bava Metsia 7:8 |
| A | נֶשֶׁךְ | intérêt (sur un prêt d’argent) | Le mot biblique : « איזהו נשך ? » (qu’est-ce que le néchekh ?) ouvre le chapitre 5 (Bava Metsia 5:1), pour un prêt d’argent. | Bava Metsia 5:1 |
| A | תַּרְבִּית | intérêt (sur une denrée) | L’intérêt pris sur un prêt de denrées : la Michna la distingue du néchekh (Bava Metsia 5:1). | Bava Metsia 5:1 |
| A | מַשְׁכּוֹן | gage (laissé en garantie) | Un objet que le débiteur laisse en garantie : la Michna dit qu’on ne saisit pas un gage sans le tribunal (Bava Metsia 9:13). | Bava Metsia 9:13 |
| A | אוֹנָאָה | tromperie sur le prix | Un écart d’un sixième du prix oblige à rendre la différence ; au-delà, la vente peut être annulée ; en deçà, on ne peut rien réclamer (Bava Metsia 4:3). | Bava Metsia 4:3 |
| A | כֶּסֶף | argent (monnaie) | L’argent, monnaie courante. La Michna dit pourtant que l’or acquiert l’argent, et non l’inverse (Bava Metsia 4:1). | Bava Metsia 4:1 |
| A | זָהָב | or | La Michna dit que l’or acquiert l’argent, et non l’inverse (Bava Metsia 4:1) : l’argent est alors traité comme une marchandise. | Bava Metsia 4:1 |
| A | מַטְבֵּעַ | pièce de monnaie | Une pièce frappée, qui sert de monnaie (Bava Metsia 4:1). | Bava Metsia 4:1 |
| A | שְׁנַיִם אוֹחֲזִין בְּטַלִּית | deux tiennent un manteau | Les premiers mots du traité (Bava Metsia 1:1) : deux personnes se disputent un manteau, chacune disant « il est à moi ». | Bava Metsia 1:1 |
| A | אוֹחֵז | il tient | Celui qui tient l’objet en main : c’est de ce fait que part la discussion sur le propriétaire (Bava Metsia 1:1). | Bava Metsia 1:1 |
| A | יַחֲלוֹקוּ | ils partageront | La solution de la première Michna : chacun jure et ils se partagent le manteau (Bava Metsia 1:1). | Bava Metsia 1:1 |
| A | מִנְהַג הַמְּדִינָה | la coutume du lieu | Quand rien n’est précisé, on suit l’usage local : « הַכֹּל כְּמִנְהַג הַמְּדִינָה » (Bava Metsia 7:1). | Bava Metsia 7:1 |
| B | מְצִיאָה | objet trouvé | Ce qu’on trouve et qui n’a pas de maître connu : la Michna dit ce qu’on garde et ce qu’on doit rendre (Bava Metsia, chapitre 2). | chapitre 2 |
| B | אֲבֵדָה | objet perdu | La Torah ordonne de rendre un objet perdu à son maître (Deutéronome 22:1-3). | Deutéronome 22:1-3 |
| B | הֲשָׁבַת אֲבֵדָה | la restitution d’un objet perdu | Rendre l’objet perdu à son propriétaire : un commandement positif (Deutéronome 22:1-3). | Deutéronome 22:1-3 |
| B | פִּקָּדוֹן | dépôt | Un objet qu’on confie à quelqu’un pour qu’il le garde (Bava Metsia, chapitre 3). | chapitre 3 |
| B | הַלְוָאָה | prêt (d’argent) | Un prêt d’argent : la Torah interdit d’y prélever un intérêt (Exode 22:24). | Exode 22:24 |
| B | רִבִּית | intérêt | Ce qu’on prend en plus du capital : la Torah l’interdit entre Juifs. Le chapitre 5 en détaille les formes. | chapitre 5 |
| B | עֲבוֹט | gage (pris à un débiteur) | Le gage pris sur un vêtement : la Torah demande de le rendre avant la nuit (Exode 22:25-26). | Exode 22:25-26 |
| B | שָׂכָר | salaire | Ce qu’on reçoit pour un travail ; la Torah demande de payer le jour même (Deutéronome 24:15). | Deutéronome 24:15 |
| B | אֲרִיסוּת | métayage | Cultiver un champ contre une part de la récolte (Bava Metsia, chapitre 9), par opposition à la location à somme fixe. | chapitre 9 |
| B | קִנְיָן | acquisition (acte qui transfère la propriété) | L’acte par lequel on devient propriétaire : l’argent, la traction, le soulèvement ou la possession, selon le cas. |  |
| B | מְשִׁיכָה | traction (acquérir en tirant à soi) | Acquérir un bien meuble en le tirant à soi : l’un des actes qui concluent une vente, que la Michna étudie au chapitre 4. | chapitre 4 |
| B | מוֹדֶה בְּמִקְצָת | qui admet une partie (de la dette) | Celui qui admet devoir une partie de la somme réclamée : il doit alors jurer pour le reste (Bava Metsia, chapitre 1). | chapitre 1 |
| C | סִימָן | signe (qui identifie l’objet) | Un signe par lequel le propriétaire prouve que l’objet est le sien : il permet de le lui rendre. |  |
| C | יֵאוּשׁ | renonciation (à retrouver l’objet) | Le propriétaire perd l’espoir de retrouver son bien : la discussion porte sur ce qui permet alors à celui qui l’a trouvé de le garder. |  |
| C | פְּשִׁיעָה | négligence | Une négligence grave : même le gardien gratuit paie pour la perte qu’elle cause. |  |
| C | אֹנֶס | force majeure | Un événement qu’on ne peut pas empêcher : le gardien en est quitte. |  |
| C | מַלְוֶה | prêteur | Celui qui prête de l’argent. |  |
| C | לֹוֶה | emprunteur (d’argent) | Celui qui reçoit un prêt d’argent. |  |
| C | אֲבַק רִבִּית | « poussière d’intérêt » (intérêt d’origine rabbinique) | Un avantage indirect qui ressemble à un intérêt, et que les Sages interdisent par précaution. |  |
| C | קֶרֶן | capital | La somme prêtée, sans l’intérêt. Le mot veut aussi dire « corne ». |  |
| C | שְׂכִירוּת | location | Le contrat par lequel on loue un objet, un bien ou son travail. |  |
| C | שָׂכִיר | salarié | L’ouvrier engagé pour un travail : le patron doit le payer à temps. |  |
| C | פּוֹעֵל | ouvrier | Celui qui travaille pour un patron. |  |
| C | בַּעַל הַבַּיִת | patron | Le propriétaire qui engage des ouvriers. |  |
| C | חוֹכֵר | locataire (d’un champ, à somme fixe) | Il loue un champ contre un loyer fixe, quelle que soit la récolte, à la différence de l’aris. |  |
| C | מִקָּח | achat | La vente ou l’achat. « מִקָּח טָעוּת » est une vente entachée d’erreur. |  |
| C | הַגְבָּהָה | soulèvement (acquérir en soulevant) | Acquérir un objet en le soulevant du sol. |  |
| C | חֲזָקָה | possession | Ce qu’on tient depuis un temps fait présumer qu’on en est le propriétaire. |  |
| C | טוֹעֵן | plaideur | Celui qui soutient une prétention devant le tribunal. |  |
| C | נִטְעָן | défendeur | Celui à qui l’on réclame quelque chose. |  |
| C | כּוֹפֵר | celui qui nie | Celui qui nie devoir ce qu’on lui réclame. |  |
| C | רְאָיָה | preuve | Ce qui établit un fait ; la même racine que « voir ». |  |
| C | עָלָיו הָרְאָיָה | c’est à lui d’apporter la preuve | La règle de base : « הַמּוֹצִיא מֵחֲבֵרוֹ עָלָיו הָרְאָיָה » : celui qui réclame à autrui doit prouver. |  |
| C | נֶאֱמָן | digne de foi | Celui qu’on croit sur sa parole, sans autre preuve. |  |
| C | מִגּוֹ | puisqu’il aurait pu (dire autrement) | Un argument : puisqu’il aurait pu dire une chose plus avantageuse et ne l’a pas dite, on croit ce qu’il dit. |  |

## Sanhédrin

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | סַנְהֶדְרִין | Sanhédrin | Du grec « synédrion » (assemblée). Le grand Sanhédrin siégeait au Temple avec soixante et onze juges (Sanhédrin 1:5). | Sanhédrin 1:5 |
| A | בֵּית דִּין | tribunal | Le tribunal rabbinique : trois juges pour les affaires d’argent (Sanhédrin 1:1), vingt-trois pour les affaires capitales (1:4). | Sanhédrin 1:1 |
| A | סַנְהֶדְרִין גְּדוֹלָה | le grand Sanhédrin (soixante et onze juges) | La cour suprême, de soixante et onze juges (Sanhédrin 1:5), qui siégeait dans la salle de la Pierre Taillée, au Temple. | Sanhédrin 1:5 |
| A | בֵּית דִּין שֶׁל עֶשְׂרִים וּשְׁלֹשָׁה | tribunal de vingt-trois juges | Le tribunal qui juge les affaires capitales (Sanhédrin 1:4) ; on l’appelle aussi « petit Sanhédrin ». | Sanhédrin 1:4 |
| A | דִּינֵי מָמוֹנוֹת | affaires d’argent | Les litiges d’argent : trois juges suffisent (Sanhédrin 1:1), et la majorité d’une voix décide, pour l’acquittement comme pour la condamnation (4:1). | Sanhédrin 1:1 |
| A | דִּינֵי נְפָשׁוֹת | affaires capitales | Il faut vingt-trois juges ; pour acquitter, la majorité d’une voix suffit, mais pour condamner il en faut deux de plus (Sanhédrin 4:1). | Sanhédrin 4:1 |
| A | נָשִׂיא | président | Le président de l’assemblée des Sages ; Rabbi Yehouda HaNasi (« le Prince ») en porte le titre. |  |
| A | גְּמַר דִּין | verdict | Le moment où le jugement est prononcé : la Michna décrit ce qui suit, pour un condamné à mort (Sanhédrin 6:1). | Sanhédrin 6:1 |
| A | דְּרִישָׁה וַחֲקִירָה | enquête et interrogatoire | « וְדָרַשְׁתָּ וְחָקַרְתָּ וְשָׁאַלְתָּ הֵיטֵב » (Deutéronome 13:15) : le tribunal enquête et interroge les témoins avec soin, surtout dans les affaires capitales (Sanhédrin 5:1). | Sanhédrin 5:1, Deutéronome 13:15 |
| A | חֲקִירָה | interrogatoire | Dans les affaires capitales, la Michna énumère sept questions que l’on pose aux témoins : à quelle semaine, quelle année, quel mois, quel jour, quelle heure, quel lieu… (Sanhédrin 5:1). | Sanhédrin 5:1 |
| A | זָכוּת | mérite | Dans une affaire capitale, on commence par plaider en faveur de l’accusé (Sanhédrin 4:1). | Sanhédrin 4:1 |
| A | וִדּוּי | confession | Le condamné à mort confesse ses fautes avant l’exécution, en disant que sa mort expie toutes ses fautes (Sanhédrin 6:2). | Sanhédrin 6:2 |
| A | מִיתָה | mort | La peine capitale : la Michna en énumère quatre (Sanhédrin 7:1). | Sanhédrin 7:1 |
| A | אַרְבַּע מִיתוֹת בֵּית דִּין | les quatre peines capitales du tribunal | Lapidation, crémation, décapitation et étranglement (Sanhédrin 7:1). | Sanhédrin 7:1 |
| A | שְׂרֵפָה | crémation | La deuxième peine : on verse du plomb fondu dans la gorge du condamné (Sanhédrin 7:2). | Sanhédrin 7:2 |
| A | הֶרֶג | décapitation | La troisième peine : on tranche la tête à l’épée (Sanhédrin 7:3). | Sanhédrin 7:3 |
| A | חֶנֶק | étranglement | La quatrième peine : on serre le cou du condamné avec un linge (Sanhédrin 7:3). | Sanhédrin 7:3 |
| A | מְגַדֵּף | blasphémateur | Le blasphémateur n’est condamné que s’il prononce le Nom divin lui-même (Sanhédrin 7:5). | Sanhédrin 7:5 |
| A | מֵסִית | séducteur (qui incite à l’idolâtrie) | Celui qui pousse quelqu’un à servir des idoles (Deutéronome 13:7-12 ; Sanhédrin 7:10). | Sanhédrin 7:10, Deutéronome 13:7-12 |
| A | נָבִיא שֶׁקֶר | faux prophète | Celui qui parle au nom de Dieu sans en avoir reçu l’ordre : la Torah le condamne à mort (Deutéronome 18:20 ; Sanhédrin 11:5). | Sanhédrin 11:5, Deutéronome 18:20 |
| A | בֵּן סוֹרֵר וּמוֹרֶה | le fils rebelle et révolté | Le cas du fils que ses parents amènent devant le tribunal (Deutéronome 21:18-21 ; Sanhédrin 8:1). Selon Rabbi Chimon, ce cas n’a jamais existé (Sanhédrin 71a). | Sanhédrin 8:1, Sanhédrin 71a, Deutéronome 21:18-21 |
| A | עִיר הַנִּדַּחַת | la ville séduite (idolâtre) | La ville où la majorité des habitants a été entraînée à l’idolâtrie (Deutéronome 13:13-19) ; le Talmud limite fortement son application (Sanhédrin 10:4-6). | Sanhédrin 10:4-6, Deutéronome 13:13-19 |
| A | נֶפֶשׁ | âme | Dans les affaires capitales, « נְפָשׁוֹת » désigne les vies. Selon la Michna, détruire une seule vie, c’est détruire un monde entier (Sanhédrin 4:5). | Sanhédrin 4:5 |
| A | אָדָם | homme | Selon la Michna, l’homme fut créé seul pour que nul ne dise « mon père est plus grand que le tien » (Sanhédrin 4:5). | Sanhédrin 4:5 |
| A | עוֹלָם הַבָּא | le monde à venir | Le monde qui suit celui-ci : « כָּל יִשְׂרָאֵל יֵשׁ לָהֶם חֵלֶק לָעוֹלָם הַבָּא » (tout Israël a une part au monde à venir), ouvre le chapitre 10 (Sanhédrin 10:1). | Sanhédrin 10:1 |
| A | תְּחִיַּית הַמֵּתִים | la résurrection des morts | La Michna met hors du monde à venir celui qui nie que la résurrection soit enseignée par la Torah (Sanhédrin 10:1). | Sanhédrin 10:1 |
| A | מָשִׁיחַ | Messie | L’oint, le roi qui doit venir : le chapitre 10 de Sanhédrin, dans la Guémara, parle longuement des temps messianiques (Sanhédrin 97-99). | Sanhédrin 97-99 |
| A | חֶבְלֵי מָשִׁיחַ | les douleurs (de l’enfantement) du Messie | Les épreuves qui précèderaient la venue du Messie, selon la Guémara (Sanhédrin 98b). | Sanhédrin 98b |
| B | שׁוֹפֵט | juge | Le juge, dans la Torah : « שֹׁפְטִים וְשֹׁטְרִים » (juges et agents, Deutéronome 16:18). | Deutéronome 16:18 |
| B | שׁוֹטֵר | agent de justice | Celui qui fait appliquer la décision du juge, avec le juge dans la Torah (Deutéronome 16:18). | Deutéronome 16:18 |
| B | צֶדֶק | justice | « צֶדֶק צֶדֶק תִּרְדֹּף » (Deutéronome 16:20) : la justice, que le Talmud commente à propos du choix d’un bon tribunal. | Deutéronome 16:20 |
| B | עֵדִים זוֹמְמִין | témoins convaincus de faux | Des témoins dont d’autres prouvent qu’ils étaient ailleurs : ils subissent la peine qu’ils voulaient faire subir à l’accusé (Deutéronome 19:16-19). | Deutéronome 19:16-19 |
| B | גְּאֻלָּה | rédemption | La délivrance de l’exil : le Talmud en discute les temps et les signes dans le chapitre 10 de Sanhédrin. | chapitre 10 |
| C | מִשְׁפָּט | jugement | Le jugement rendu, et plus largement le droit. |  |
| C | צַדִּיק | juste | Le juste, par opposition à רָשָׁע ; aussi celui que le tribunal acquitte. |  |
| C | רָשָׁע | méchant | Celui qui est dans son tort, ou que le tribunal condamne. |  |
| C | פְּסַק דִּין | jugement | La décision que le tribunal rend à la fin du procès. |  |
| C | חוֹבָה | dette | L’argument qui charge l’accusé, par opposition à זָכוּת. Même racine que « חַיָּיב » (tenu). |  |
| C | אֲנַן סָהֲדֵי | nous sommes témoins (c’est évident pour nous) | Un argument qui revient dans toute la Guémara : « nous le savons, nous en sommes témoins », sans qu’il faille de preuve. |  |
| C | חַיָּיב מִיתָה | passible de mort | Celui que la Torah condamne à la peine capitale pour sa faute. |  |
| C | רוֹצֵחַ | meurtrier | Celui qui tue volontairement : il n’est exécuté que si des témoins l’ont vu et averti avant l’acte. |  |
| C | עוֹלָם הַזֶּה | ce monde | Le monde où l’on vit, par opposition à « הָעוֹלָם הַבָּא ». |  |

## Bava Batra

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | שֻׁתָּפוּת | association | Posséder ou exploiter un bien à plusieurs : le traité s’ouvre sur des associés qui veulent séparer leur cour par une cloison (Bava Batra 1:1). | Bava Batra 1:1 |
| A | הֶיזֵּק רְאִיָּה | dommage de vue (être vu chez soi) | Le dommage qu’on subit quand un voisin peut voir dans sa cour : le Talmud dit que la vue est un dommage et discute ce qu’il faut faire (Bava Batra 2b). | Bava Batra 2b |
| A | שָׁלֹשׁ שָׁנִים | trois ans (de possession) | Celui qui occupe un bien trois ans de suite sans protestation en est présumé propriétaire (Bava Batra 3:1). | Bava Batra 3:1 |
| B | חֲלוּקָה | partage (d’un bien commun) | Le partage d’un bien que plusieurs possèdent : la Michna dit à quelles conditions on peut y obliger un associé (Bava Batra, chapitre 1). | chapitre 1 |
| B | בַּיִת | maison | La maison ; la Michna dit ce que la vente d’une maison comprend (Bava Batra, chapitre 4 et 6). | chapitre 4 et 6 |
| B | עֲלִיָּה | étage | La chambre au-dessus d’une maison : la Michna dit si la vente de la maison comprend l’étage (Bava Batra, chapitre 6). | chapitre 6 |
| B | סְפִינָה | navire | La vente d’un navire fait l’objet d’une Michna : on dit ce qu’elle comprend (Bava Batra, chapitre 5). | chapitre 5 |
| B | מְחָאָה | protestation | Celui qui proteste devant témoins empêche que la possession fasse présumer la propriété (Bava Batra, chapitre 3). | chapitre 3 |
| B | מִדָּה | mesure | Les fausses mesures sont interdites (Lévitique 19:35-36 ; Bava Batra, chapitre 5). Le mot veut aussi dire « qualité », « trait de caractère ». | Lévitique 19:35-36, chapitre 5 |
| B | מִשְׁקָל | poids | Les poids dont on se sert pour peser ; on doit les vérifier (Bava Batra, chapitre 5). | chapitre 5 |
| B | מֹאזְנַיִם | balance | La balance : « מֹאזְנֵי צֶדֶק » (balances justes, Lévitique 19:36). | Lévitique 19:36 |
| B | אֵיפָה | épha (mesure de volume) | Une mesure de capacité pour les grains, de plusieurs dizaines de litres selon les avis : « אֵיפַת צֶדֶק » (Lévitique 19:36). | Lévitique 19:36 |
| B | שְׁטַר חוֹב | reconnaissance de dette | L’acte écrit qui prouve une dette ; le chapitre 10 de Bava Batra traite des actes. | chapitre 10 |
| B | יְרוּשָׁה | héritage | Ce qui passe aux héritiers à la mort de quelqu’un : le chapitre 8 de Bava Batra en règle l’ordre. | chapitre 8 |
| B | נַחֲלָה | héritage | Le patrimoine qu’on reçoit : « סֵדֶר נַחֲלוֹת » est l’ordre des héritiers (Nombres 27:8-11 ; Bava Batra, chapitre 8). | Nombres 27:8-11, chapitre 8 |
| B | יוֹרֵשׁ | héritier | Celui qui reçoit l’héritage : les fils d’abord, puis les filles, puis les frères du défunt (Nombres 27:8-11 ; Bava Batra, chapitre 8). | Nombres 27:8-11, chapitre 8 |
| B | בְּכוֹר | premier-né | Le fils aîné reçoit une part double de l’héritage de son père (Deutéronome 21:17 ; Bava Batra, chapitre 8). | Deutéronome 21:17, chapitre 8 |
| B | פִּי שְׁנַיִם | part double | La part de l’aîné dans l’héritage de son père : deux parts, quand les autres n’en reçoivent qu’une (Deutéronome 21:17). | Deutéronome 21:17 |
| B | צַוָּאָה | testament | L’acte par lequel on dispose de ses biens avant de mourir. La Michna dit ce qu’on peut changer à l’ordre de l’héritage, et ce qu’on ne peut pas, car la Torah l’a fixé (Bava Batra, chapitre 8). | chapitre 8 |
| B | מַתָּנָה | don | Ce qu’on donne sans rien recevoir en retour : la Michna distingue le don qu’on fait de son vivant de celui qu’on fait en vue de sa mort (Bava Batra, chapitre 9). | chapitre 9 |
| B | שְׁכִיב מְרַע | moribond | Celui dont la maladie est grave : ses dispositions sont traitées avec plus de souplesse que celles d’un homme en bonne santé (Bava Batra, chapitre 9). | chapitre 9 |
| B | מַתְּנַת שְׁכִיב מְרַע | don d’un moribond | Le don que fait celui qui se croit mourant : le Talmud dit qu’il vaut sans les formalités qu’exige un don ordinaire (Bava Batra, chapitre 9). | chapitre 9 |
| C | שׁוּתָּף | associé | Celui qui partage un bien ou une affaire avec un autre. |  |
| C | נְכָסִים | biens | L’ensemble de ce que quelqu’un possède, meubles et immeubles. |  |
| C | קַרְקַע | terre | Les biens immobiliers, que la loi distingue des biens meubles pour la vente, la garantie et la possession. |  |
| C | מִטַּלְטְלִין | biens meubles | Ce qu’on peut déplacer, par opposition à la terre. |  |
| C | מְכִירָה | vente | Le fait de vendre : le traité énumère ce qu’une vente comprend et ne comprend pas. |  |
| C | מוֹכֵר | vendeur | Celui qui vend ; la Michna dit ce qu’il garde et ce qu’il transmet. |  |
| C | לוֹקֵחַ | acheteur | Celui qui achète. |  |
| C | חוֹב | dette | La somme qu’on doit : le débiteur doit la payer, de ses biens si besoin. |  |
| C | בַּעַל חוֹב | créancier | Celui à qui l’on doit de l’argent : il peut se faire payer sur les biens du débiteur. |  |
| C | שׁוֹבֵר | quittance | L’écrit par lequel le créancier reconnaît qu’il a été payé. |  |
| C | שִׁעְבּוּד | hypothèque | Le droit du créancier sur les biens du débiteur : un bien déjà engagé ne peut pas être vendu comme s’il était libre. |  |
| C | אַחֲרָיוּת | garantie | La garantie par laquelle les biens répondent d’une dette ou d’une vente. |  |
| C | תַּשְׁלוּמִין | paiement | Ce que l’on paie pour réparer un tort ou régler une dette. |  |
| C | מוֹרִישׁ | celui qui laisse en héritage (le défunt) | Le défunt dont on hérite. |  |

## Guittin

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | הַמֵּבִיא גֵּט | celui qui apporte un acte de divorce | Les premiers mots du traité (Guittin 1:1) : celui qui apporte un acte d’outre-mer doit dire comment il a été écrit. | Guittin 1:1 |
| A | מְדִינַת הַיָּם | le pays d’outre-mer | Un pays hors de la Terre d’Israël : la Michna y pose des règles particulières pour l’acte de divorce (Guittin 1:1). | Guittin 1:1 |
| A | בְּפָנַי נִכְתַּב וּבְפָנַי נֶחְתַּם | devant moi il a été écrit et devant moi il a été signé | La déclaration que fait celui qui apporte l’acte d’outre-mer (Guittin 1:1). | Guittin 1:1 |
| A | לִשְׁמָהּ | pour elle (en vue d’elle) | L’acte doit être écrit en vue de ce mari et de cette femme : sinon il est invalide (Guittin 3:1). | Guittin 3:1 |
| A | תִּקּוּן הָעוֹלָם | la bonne marche du monde (de la société) | La raison que la Michna donne à plusieurs règles qui protègent la femme ou le créancier : « מִפְּנֵי תִּקּוּן הָעוֹלָם » (Guittin 4:2-3). | Guittin 4:2-3 |
| A | מִפְּנֵי דַּרְכֵי שָׁלוֹם | pour les voies de la paix | La raison de règles qui évitent les conflits : on nourrit aussi les pauvres des autres peuples, par exemple (Guittin 5:8-9). | Guittin 5:8-9 |
| A | שִׁחְרוּר | affranchissement | L’acte par lequel un maître libère son esclave (Guittin 4:4-5). Même racine que « liberté ». | Guittin 4:4-5 |
| A | הֲרֵי זֶה גִּטֵּךְ | voici ton acte de divorce | La formule par laquelle le mari remet l’acte, parfois avec une condition (Guittin 7:1). | Guittin 7:1 |
| A | הֲרֵי אַתְּ מֻתֶּרֶת לְכָל אָדָם | tu es permise à tout homme | Selon la Michna, l’essentiel de l’acte de divorce : ce qui libère la femme du mari (Guittin 9:3). | Guittin 9:3 |
| A | עֶרְוַת דָּבָר | chose honteuse (motif du divorce) | Le motif que la Torah donne au divorce (Deutéronome 24:1). Beit Chammaï n’y voient que l’adultère, Beit Hillel sont plus larges, Rabbi Akiva plus encore (Guittin 9:10). | Guittin 9:10, Deutéronome 24:1 |
| A | גֵּט מְעֻשֶּׂה | acte de divorce donné sous contrainte | Un acte que le mari a donné de force : la Michna dit quand il reste valide (Guittin 9:8). | Guittin 9:8 |
| B | גֵּט | acte de divorce | L’acte écrit par lequel le mari renvoie sa femme (Deutéronome 24:1-3). Le traité Guittin (« les actes de divorce ») lui est consacré. | Deutéronome 24:1-3 |
| B | סֵפֶר כְּרִיתוּת | acte de séparation (acte de divorce) | Le nom biblique de l’acte de divorce : « וְכָתַב לָהּ סֵפֶר כְּרִיתֻת » (Deutéronome 24:1). | Deutéronome 24:1 |
| B | גֵּרוּשִׁין | divorce | Le divorce, que la Torah fait dépendre d’un acte écrit remis à la femme (Deutéronome 24:1-3). | Deutéronome 24:1-3 |
| B | שָׁלִיחַ | messager | Quelqu’un qui agit au nom d’un autre : pour porter ou recevoir l’acte de divorce, par exemple (Guittin, chapitre 6). | chapitre 6 |
| B | מְסִירָה | remise | L’acte doit être remis à la femme : « וְנָתַן בְּיָדָהּ » (il le donnera dans sa main, Deutéronome 24:1). | Deutéronome 24:1 |
| B | זְמַן | date | La date inscrite sur l’acte : le Talmud en discute la nécessité. |  |
| B | תְּנַאי | condition | Une condition posée à un acte : l’acte de divorce peut en comporter, ce que la Michna règle (Guittin, chapitre 7). | chapitre 7 |
| B | עַל מְנָת | à condition que | La formule de la condition : « הֲרֵי זֶה גִּטֵּךְ עַל מְנָת… » (voici ton acte, à condition que…) (Guittin, chapitre 7). | chapitre 7 |
| C | גְּרוּשָׁה | divorcée | La femme à qui l’acte de divorce a été remis. |  |
| C | אִשָּׁה | femme | La femme, l’épouse : l’acte de divorce la libère de son mari. |  |
| C | בַּעַל | mari | Le mari de la femme, mais aussi le propriétaire d’un bien. |  |
| C | שְׁלִיחַ הוֹלָכָה | messager qui porte (l’acte) | Celui que le mari charge de porter l’acte à sa femme. |  |
| C | שְׁלִיחַ קַבָּלָה | messager qui reçoit (l’acte) | Celui que la femme charge de recevoir l’acte à sa place. |  |
| C | סוֹפֵר | scribe | Celui qui écrit l’acte de divorce à la demande du mari. |  |
| C | כְּתִיבָה | écriture | L’acte de divorce doit être écrit, et non seulement dit. |  |
| C | חֲתִימָה | signature | L’acte est signé par des témoins. |  |
| C | עֵדֵי חֲתִימָה | les témoins de la signature | Les témoins dont la signature rend l’acte valide. |  |
| C | עֵדֵי מְסִירָה | les témoins de la remise (de l’acte) | Les témoins qui voient le mari remettre l’acte à sa femme. |  |
| C | שְׁטָר | acte écrit | Un document juridique : acte de divorce, de dette, de vente… Voir aussi « שְׁטָרָא » (araméen). |  |
| C | שָׁלוֹם | paix | La paix ; aussi le salut qu’on se dit en se rencontrant. |  |
| C | עֲגוּנָה | femme « enchaînée » (dont le mari a disparu) | La femme dont le mari a disparu sans lui remettre d’acte : elle ne peut pas se remarier. Les Sages ont assoupli certaines règles pour lui venir en aide. |  |
| C | קִדּוּשִׁין | fiançailles | L’acte par lequel un homme consacre une femme à lui seul : le traité Kiddouchin lui est consacré. Le divorce le dissout. |  |

## Ketoubot

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | כְּתוּבָּה | contrat de mariage | L’acte qui fixe ce que le mari doit à sa femme s’il divorce ou meurt. Le traité Ketoubot lui est consacré ; la Michna fixe deux cents zouz pour une vierge, cent pour une veuve (Ketoubot 1:2). | Ketoubot 1:2 |
| A | תּוֹסֶפֶת כְּתוּבָּה | supplément à la ketouba | Une somme que le mari ajoute de son plein gré au montant de la ketouba (Ketoubot 5:1). | Ketoubot 5:1 |
| A | מָאתַיִם | deux cents (zouz) | Le montant de la ketouba d’une vierge (Ketoubot 1:2). | Ketoubot 1:2 |
| A | מָנֶה | maneh (cent zouz) | Le montant de la ketouba d’une veuve ou d’une divorcée (Ketoubot 1:2). | Ketoubot 1:2 |
| A | נִכְסֵי מְלוֹג | biens « de plume » (dont le mari a l’usufruit) | Les biens dont la femme garde la propriété et dont le mari ne jouit que des fruits (Ketoubot 8:1). | Ketoubot 8:1 |
| A | אוֹכֵל פֵּרוֹת | usufruitier (qui mange les fruits) | Celui qui jouit des fruits d’un bien sans en être le propriétaire : le mari, pour les biens de la femme (Ketoubot 8:1). | Ketoubot 8:1 |
| A | מְזוֹנוֹת | nourriture | Ce que le mari doit pour faire vivre sa femme (Ketoubot 5:8). Même racine que « nourriture » (מָזוֹן). | Ketoubot 5:8 |
| A | כְּסוּת | vêtement | Avec la nourriture et le devoir conjugal, ce que le mari doit à sa femme (Exode 21:10 ; Ketoubot 5:6). | Ketoubot 5:6, Exode 21:10 |
| A | עוֹנָה | devoir conjugal | Le troisième devoir du mari envers sa femme dans la Torah (Exode 21:10) ; la Michna en règle la fréquence (Ketoubot 5:6-7). | Ketoubot 5:6-7, Exode 21:10 |
| A | מַעֲשֵׂה יָדֶיהָ | le travail de ses mains | La femme travaille pour son mari en échange de sa subsistance : la Michna énumère ses travaux (Ketoubot 5:5). | Ketoubot 5:5 |
| A | מוֹרֶדֶת | épouse rebelle (qui refuse son mari) | La femme qui refuse à son mari ce qu’elle lui doit : la Michna dit ce qu’elle perd (Ketoubot 5:7). | Ketoubot 5:7 |
| A | בְּתוּלָה | vierge | Selon la Michna, la vierge se marie le mercredi et la veuve le jeudi (Ketoubot 1:1). | Ketoubot 1:1 |
| A | אַלְמָנָה | veuve | La femme dont le mari est mort : sa ketouba est de cent zouz (Ketoubot 1:2). | Ketoubot 1:2 |
| A | שֶׁבַע בְּרָכוֹת | les sept bénédictions (du mariage) | Les bénédictions dites sous la houppa et pendant sept jours après la noce (Ketoubot 7b). | Ketoubot 7b |
| B | מֹהַר | prix de la fiancée | Ce qu’on versait pour la fiancée, dans la Torah (Exode 22:16) ; le Talmud en parle à propos de la ketouba (Ketoubot, chapitre 1). | Exode 22:16, chapitre 1 |
| B | נְדוּנְיָה | dot (apportée par la femme) | Les biens que la femme apporte en se mariant : le mari en a la jouissance, la Michna dit à quelles conditions (Ketoubot, chapitres 6 et 8). | chapitres 6 et 8 |
| B | נִכְסֵי צֹאן בַּרְזֶל | biens « de fer » (dont le mari garantit la valeur) | Des biens de la femme dont le mari répond comme s’il les avait reçus à son compte : il doit en rendre la valeur (Ketoubot, chapitre 8). | chapitre 8 |
| B | בְּתוּלִים | virginité | Une affaire que la Torah traite (Deutéronome 22:13-21) et dont la Michna parle (Ketoubot, chapitre 1). | Deutéronome 22:13-21, chapitre 1 |
| B | טַעֲנַת בְּתוּלִים | accusation de non-virginité | L’accusation d’un mari contre sa femme sur sa virginité : le tribunal examine les preuves (Ketoubot, chapitre 1). | chapitre 1 |
| B | מוֹצִיא שֵׁם רָע | celui qui lance une mauvaise réputation | Un mari qui accuse à tort sa femme de ne pas avoir été vierge, et la peine que la Torah lui prévoit (Deutéronome 22:13-19). | Deutéronome 22:13-19 |
| B | קְטַנָּה | mineure | Une fille de moins de douze ans, selon le Talmud : ses droits ne sont pas ceux d’une adulte (Ketoubot, chapitre 3). | chapitre 3 |
| B | נַעֲרָה | jeune fille (de douze ans à douze ans et demi) | Le Talmud donne à cet âge un statut particulier, que la Michna utilise dans les lois sur la ketouba et les torts (Ketoubot, chapitre 3). | chapitre 3 |
| B | אֲנוּסָה | jeune fille violentée | Le cas que la Torah règle (Deutéronome 22:28-29) : la Michna dit ce que doit l’auteur du tort (Ketoubot, chapitre 3). | Deutéronome 22:28-29, chapitre 3 |
| B | מְפֻתָּה | jeune fille séduite | Le cas que la Torah règle (Exode 22:15-16) : la Michna dit ce que doit celui qui l’a séduite (Ketoubot, chapitre 3). | Exode 22:15-16, chapitre 3 |
| B | בֹּשֶׁת | honte | L’une des indemnités qui s’ajoutent, dans ces cas (Ketoubot, chapitre 3). | chapitre 3 |
| B | פְּגָם | dépréciation | L’indemnité pour la perte de valeur que subit la jeune fille, dans ces cas (Ketoubot, chapitre 3). | chapitre 3 |
| C | אֵשֶׁת אִישׁ | femme mariée | La femme qui est l’épouse d’un homme : elle est interdite à tout autre. |  |
| C | אֲרוּסָה | fiancée (mariage conclu, non encore consommé) | La femme dont le mariage est conclu (קִדּוּשִׁין) mais qui n’est pas encore entrée sous la houppa. |  |
| C | נְשׂוּאָה | mariée (mariage accompli) | La femme dont le mariage est accompli, après la houppa. Même racine que « porter » et « prince » (נָשִׂיא). |  |
| C | נִשּׂוּאִין | mariage | Les noces : la houppa et les sept bénédictions. |  |
| C | חֻפָּה | dais nuptial | Le dais sous lequel le mariage est célébré ; le mot désigne aussi le moment où la mariée entre chez son mari. |  |
| C | כַּלָּה | mariée | La mariée, aussi la fiancée avant la noce. |  |
| C | בּוֹגֶרֶת | majeure (après douze ans et demi) | La femme adulte, par opposition à la mineure et à la jeune fille. |  |

## Yoma

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | תְּשׁוּבָה | repentir | Selon la Michna, le jour de Kippour n’expie pas ce qu’on a fait contre autrui tant qu’on ne s’est pas réconcilié avec lui (Yoma 8:9). | Yoma 8:9 |
| A | מְחִילָה | pardon | Le pardon qu’on accorde à celui qui nous a fait du tort, ou la renonciation à ce qu’il nous doit (Yoma 8:9). | Yoma 8:9 |
| A | חֵטְא | faute | Dans la confession du grand prêtre, le Talmud distingue la faute involontaire (חֵטְא), la faute délibérée (עָוֹן) et la révolte (פֶּשַׁע), selon un enseignement de Yoma 36b. | Yoma 36b |
| A | עָוֹן | faute délibérée | La faute commise en connaissance de cause, dans la distinction du Talmud (Yoma 36b). | Yoma 36b |
| A | פֶּשַׁע | révolte | La faute commise par défi, dans la distinction du Talmud (Yoma 36b). | Yoma 36b |
| A | עִנּוּי | mortification | Le jour de Kippour, on s’afflige : on ne mange pas, on ne boit pas, on ne se lave pas, on ne s’oint pas, on ne se chausse pas, et l’on s’abstient de relations conjugales (Lévitique 16:29-31 ; Yoma 8:1). | Yoma 8:1, Lévitique 16:29-31 |
| A | מַחְתָּה | brasero | Le récipient dans lequel le grand prêtre apporte les braises et l’encens (Yoma 4:4). | Yoma 4:4 |
| A | אֶבֶן שְׁתִיָּה | la pierre de fondation | La pierre qui occupait la place de l’arche dans le Saint des Saints, selon la Michna (Yoma 5:2). | Yoma 5:2 |
| A | אָרוֹן | arche | Le coffre sacré du Saint des Saints du premier Temple ; la Michna dit qu’après qu’elle fut cachée, la pierre de fondation resta à sa place (Yoma 5:2). | Yoma 5:2 |
| A | טְבִילָה | immersion (dans le bain rituel) | Le grand prêtre se plonge plusieurs fois dans le bain rituel pendant ce jour (Yoma 3:3). | Yoma 3:3 |
| A | הַשֵּׁם הַמְפֹרָשׁ | le Nom explicite | Le Nom divin que le grand prêtre prononçait ce jour-là et que le peuple entendait en se prosternant (Yoma 6:2). | Yoma 6:2 |
| B | יוֹם הַכִּפּוּרִים | Yom Kippour | Le dixième jour de tichri, jour de jeûne et d’expiation (Lévitique 16 ; 23:27-32). Le traité Yoma (« le jour ») lui est consacré. | Lévitique 16 |
| B | כַּפָּרָה | expiation | Ce par quoi une faute est effacée : au Temple, le sang et l’encens ; aujourd’hui, le repentir et le jour lui-même (Lévitique 16). | Lévitique 16 |
| B | כֹּהֵן גָּדוֹל | grand prêtre | Celui qui accomplit seul le service du jour de Kippour : la Michna le décrit étape par étape (Yoma, chapitres 1 à 7). | chapitres 1 |
| B | שָׂעִיר לַעֲזָאזֵל | le bouc émissaire | Le bouc qu’on envoie dans le désert chargé des fautes du peuple (Lévitique 16:8-10, 21-22 ; Yoma, chapitre 6). | Lévitique 16:8-10, chapitre 6 |
| B | גּוֹרָל | sort | On tire au sort lequel des deux boucs sera pour Dieu et lequel pour Azazel (Lévitique 16:8 ; Yoma, chapitre 4). | Lévitique 16:8, chapitre 4 |
| B | קֹדֶשׁ הַקָּדָשִׁים | le Saint des Saints | Le lieu le plus saint du Temple : le grand prêtre n’y entre qu’une fois par an, le jour de Kippour (Lévitique 16:2 ; Yoma, chapitre 5). | Lévitique 16:2, chapitre 5 |
| B | פָּרֹכֶת | rideau (du Saint des Saints) | Le rideau qui sépare le Saint des Saints du reste du Sanctuaire (Yoma, chapitre 5). | chapitre 5 |
| B | קְטֹרֶת | encens | L’encens que le grand prêtre fait brûler dans le Saint des Saints (Lévitique 16:12-13 ; Yoma, chapitres 4 et 5). | Lévitique 16:12-13, chapitres 4 et 5 |
| B | בִּגְדֵי לָבָן | les habits blancs (du service du jour) | Les vêtements de lin blanc dans lesquels le grand prêtre entre au Saint des Saints (Lévitique 16:4 ; Yoma, chapitre 3). | Lévitique 16:4, chapitre 3 |
| B | לְשׁוֹן שֶׁל זְהוֹרִית | fil de laine écarlate | Un fil de laine rouge qu’on attachait au bouc émissaire (Yoma, chapitres 4 et 6) ; selon la tradition, il blanchissait quand le pardon était accordé. | chapitres 4 et 6 |
| C | סְלִיחָה | pardon (accordé par Dieu) | Le pardon d’une faute : les « sélikhot » sont les prières qui le demandent. |  |
| C | הֵיכָל | sanctuaire | Le bâtiment central du Temple, devant le Saint des Saints. |  |
| C | עֲבוֹדָה | service (du Temple) | Le service du Temple : le traité Yoma décrit celui du grand prêtre le jour de Kippour. |  |

## Taanit

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | צוֹם | jeûne | Le mot biblique du jeûne. Zacharie 8:19 parle des quatre jeûnes du souvenir de la destruction. | Zacharie 8:19 |
| A | תַּעֲנִית צִבּוּר | jeûne public | Un jeûne que la communauté s’impose ; la Michna règle quand le décréter selon le retard des pluies (Taanit 1:4-7). | Taanit 1:4-7 |
| A | גֶּשֶׁם | pluie | La pluie, objet de la prière en saison. La Michna ouvre Taanit sur l’heure où l’on mentionne la pluie dans l’Amida (Taanit 1:1). | Taanit 1:1 |
| A | גְּבוּרוֹת גְּשָׁמִים | la puissance (de Dieu) sur la pluie | La mention « מַשִּׁיב הָרוּחַ וּמוֹרִיד הַגֶּשֶׁם » dans l’Amida : Rabbi Eliezer la commence à la fin de Soukkot, Rabbi Yehoshua au début (Taanit 1:1). | Taanit 1:1 |
| A | אֵפֶר | cendre | Aux jeûnes, on met de la cendre sur l’arche et sur la tête (Taanit 2:1). | Taanit 2:1 |
| A | תֵּבָה | coffre | Le coffre des rouleaux de la Torah, qu’aux jeûnes on sort sur la place de la ville (Taanit 2:1). | Taanit 2:1 |
| A | שִׁבְעָה עָשָׂר בְּתַמּוּז | le dix-sept de Tamouz | Jour de jeûne : on y rappelle, entre autres malheurs, les tables brisées et la brèche faite dans les murs de Jérusalem (Taanit 4:6). | Taanit 4:6 |
| A | תִּשְׁעָה בְּאָב | le neuf d’Av | Le jour de jeûne où l’on rappelle la destruction des deux Temples et d’autres malheurs (Taanit 4:6). | Taanit 4:6 |
| A | מִשֶּׁנִּכְנַס אָב מְמַעֲטִין בְּשִׂמְחָה | dès que commence Av, on diminue la joie | La règle de deuil du mois d’Av : dès qu’il commence, on diminue la joie (Taanit 4:6). | Taanit 4:6 |
| A | חֲמִשָּׁה עָשָׂר בְּאָב | le quinze d’Av | La Michna dit qu’il n’y eut pas de jours plus joyeux pour Israël que le quinze d’Av et Kippour (Taanit 4:8). | Taanit 4:8 |
| A | מַעֲמָד | délégation (des représentants du peuple au Temple) | Un groupe d’Israélites qui représentait le peuple pendant la semaine de service des prêtres et jeûnait pour lui (Taanit 4:2). | Taanit 4:2 |
| A | מִשְׁמָר | tour de service (des prêtres) | Chacune des divisions de prêtres qui servaient au Temple à tour de rôle pendant une semaine (Taanit 4:2). | Taanit 4:2 |
| B | מָטָר | pluie (bienfaisante) | Un autre mot pour la pluie, dans la Torah : « וְנָתַתִּי מְטַר אַרְצְכֶם » (Deutéronome 11:14). | Deutéronome 11:14 |
| B | יוֹרֶה | la première pluie (d’automne) | La première pluie de la saison, qui détrempe la terre : « יוֹרֶה וּמַלְקוֹשׁ » (Deutéronome 11:14). | Deutéronome 11:14 |
| B | מַלְקוֹשׁ | la dernière pluie (de printemps) | La pluie de la fin de la saison : « יוֹרֶה וּמַלְקוֹשׁ » (Deutéronome 11:14). | Deutéronome 11:14 |
| B | עֲצִירַת גְּשָׁמִים | l’arrêt des pluies (sécheresse) | La sécheresse, qui fait décréter des jeûnes de plus en plus sévères (Taanit, chapitres 1 à 3). | chapitres 1 |
| B | שְׁאֵלָה | demande (de la pluie, dans la prière) | La demande de pluie qu’on ajoute à la prière en saison (Taanit, chapitre 1). | chapitre 1 |
| B | שׁוֹפָר | chofar | La corne qu’on sonne : lors des jeûnes pour la pluie (Taanit, chapitre 2), à Roch Hachana et à Kippour. | chapitre 2 |
| B | תְּקִיעָה | sonnerie longue (du chofar) | Le son long et continu du chofar : on l’enchaîne avec la téroua (Taanit, chapitre 2). | chapitre 2 |
| B | תְּרוּעָה | sonnerie courte (du chofar) | Le son saccadé du chofar, que la Torah prescrit (Nombres 29:1). | Nombres 29:1 |
| C | תַּעֲנִית | jeûne | Le jeûne qu’on décrète en cas de sécheresse ou de malheur. Le traité Taanit lui est consacré. |  |
| C | טַל | rosée | L’eau du matin, qu’on mentionne dans la prière de la saison sèche. |  |
| C | חֻרְבָּן | destruction (du Temple) | La destruction de Jérusalem et du Temple, que le jeûne du neuf d’Av rappelle. |  |

## Soukka

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | דֹּפֶן | paroi (de la soucca) | Chacun des côtés de la cabane ; la Michna exige qu’elle en ait trois (Soukka 1:1). | Soukka 1:1 |
| A | שְׁלֹשָׁה דְּפָנוֹת | trois parois | Selon la Michna, une soucca qui n’a pas trois parois est invalide (Soukka 1:1). | Soukka 1:1 |
| A | עֲשָׂרָה טְפָחִים | dix largeurs de main (hauteur minimale) | La Michna invalide une soucca de moins de dix largeurs de main de haut (Soukka 1:1). | Soukka 1:1 |
| A | עֶשְׂרִים אַמָּה | vingt coudées (hauteur maximale) | La Michna invalide une soucca plus haute que vingt coudées ; Rabbi Yehouda la déclare valide (Soukka 1:1). | Soukka 1:1 |
| A | חַמָּה | soleil | Dans la Michna, la soucca où le soleil est plus abondant que l’ombre est invalide (Soukka 1:1). | Soukka 1:1 |
| A | צֵל | ombre | L’ombre que donne le toit : la Michna la prend pour critère de la soucca (Soukka 1:1). | Soukka 1:1 |
| A | דִּירַת קֶבַע | habitation stable | La Michna dit que, pendant la fête, on fait de la soucca son logis fixe et de la maison un logis passager (Soukka 2:9). | Soukka 2:9 |
| A | דִּירַת עֲרַאי | habitation passagère | Le statut de la maison pendant la fête : un logis de passage (Soukka 2:9). | Soukka 2:9 |
| A | תֵּשְׁבוּ כְּעֵין תָּדוּרוּ | vous habiterez comme vous demeurez | Formule de la Guémara : on vit dans la soucca comme on vit dans sa maison (Soukka 26a). | Soukka 26a |
| A | הַמִּצְטַעֵר פָּטוּר מִן הַסֻּכָּה | celui qui souffre est dispensé de la soucca | Règle de la Michna (Soukka 2:4) ; elle illustre le cas par la pluie qui tombe dans la soucca (Soukka 2:9). | Soukka 2:4, Soukka 2:9 |
| A | עוֹסֵק בְּמִצְוָה פָּטוּר מִן הַמִּצְוָה | celui qui s’occupe d’un commandement est dispensé d’un autre | Principe que la Guémara pose à propos de la soucca (Soukka 25a) ; les commentateurs en précisent les limites. | Soukka 25a |
| A | שֻׁלְחָן | table | La Michna rapporte une dispute entre Beit Chammaï et Beit Hillel sur celui qui a la tête dans la soucca et la table dans la maison. |  |
| A | עֲנָנֵי כָּבוֹד | nuées de gloire | Selon la Guémara, Rabbi Eliezer voit dans les cabanes des fils d’Israël les nuées de gloire du désert, et Rabbi Akiva de vraies cabanes (Soukka 11b). | Soukka 11b |
| A | עֲרָבָה | saule (branche de) | Les « saules du torrent » des quatre espèces (Lévitique 23:40) ; la Michna en décrit aussi les branches qu’on dressait contre l’autel (Soukka 4:5). | Soukka 4:5, Lévitique 23:40 |
| A | יָבֵשׁ | sec | La Michna déclare invalide un loulav sec (Soukka 3:1). | Soukka 3:1 |
| A | גָּזוּל | volé | La Michna déclare invalide un loulav volé (Soukka 3:1). | Soukka 3:1 |
| A | נִקְטַם | coupé (au bout) | La Michna invalide un loulav dont la pointe est coupée (Soukka 3:1). | Soukka 3:1 |
| A | נַעֲנוּעַ | agitation (du loulav) | Le geste d’agiter le loulav à certains moments du Hallel (Soukka 3:9). | Soukka 3:9 |
| A | הַקָּפָה | tour (de l’autel) | Le tour de l’autel avec les branches pendant la fête (Soukka 4:5). | Soukka 4:5 |
| A | נִסּוּךְ הַמַּיִם | libation de l’eau | La cérémonie où l’on versait de l’eau sur l’autel pendant la fête (Soukka 4:9). | Soukka 4:9 |
| A | שִׂמְחַת בֵּית הַשּׁוֹאֵבָה | joie de la maison de puisage (de l’eau) | Les réjouissances nocturnes de la fête au Temple ; la Michna dit que qui ne les a pas vues n’a jamais vu de joie (Soukka 5:1). | Soukka 5:1 |
| A | חָלִיל | flûte | L’instrument dont on jouait à l’occasion des réjouissances (Soukka 5:1). | Soukka 5:1 |
| B | חַג הַסֻּכּוֹת | la fête des Cabanes (Souccot) | La fête de sept jours qui commence le quinze du mois de Tichri (Lévitique 23:34). Le traité Soukka en règle la cabane, le loulav, l’étrog et les cérémonies du Temple. | Lévitique 23:34 |
| B | סֻכָּה | cabane | Le nom du traité : la cabane au toit de feuillage où l’on demeure pendant la fête (Lévitique 23:42). | Lévitique 23:42 |
| B | אַרְבָּעָה מִינִים | les quatre espèces | Le loulav, l’étrog, la myrte et la saule, que l’on prend pendant la fête (Lévitique 23:40). | Lévitique 23:40 |
| B | לוּלָב | loulav (palme) | La palme du bouquet des quatre espèces (Lévitique 23:40, « branches de palmiers »). | Lévitique 23:40 |
| B | אֶתְרוֹג | étrog (cédrat) | Le fruit des quatre espèces, que la tradition reconnaît dans le « fruit de l’arbre magnifique » (Lévitique 23:40). | Lévitique 23:40 |
| B | הֲדַס | myrte | La branche de myrte des quatre espèces ; la Torah l’appelle « rameau d’arbre touffu » (Lévitique 23:40). | Lévitique 23:40 |
| B | כַּפּוֹת תְּמָרִים | branches de palmiers | L’expression du verset sur les quatre espèces (Lévitique 23:40), que la tradition applique au loulav. | Lévitique 23:40 |
| B | פְּרִי עֵץ הָדָר | fruit de l’arbre magnifique | L’expression du verset (Lévitique 23:40) que la tradition applique à l’étrog. | Lévitique 23:40 |
| B | שְׁמִינִי עֲצֶרֶת | huitième jour de clôture | La fête qui suit les sept jours de Souccot (Lévitique 23:36). | Lévitique 23:36 |
| C | סְכָךְ | toit de feuillage (de la soucca) | Le couvert végétal posé sur la cabane ; la Michna et la Guémara précisent ce qu’on peut y mettre. |  |
| C | אֲכִילַת עֲרַאי | repas occasionnel (en-cas) | Un repas de peu d’importance, que la Michna traite autrement que le repas fixe. |  |

## Baba Kama

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | אַרְבָּעָה אָבוֹת נְזִיקִין | les quatre pères de dommages | Le début de la Michna Baba Kama énumère le bœuf, la fosse, le dévorant et le feu (Baba Kama 1:1). Chacun est une catégorie de dommage dont d’autres dérivent. | Baba Kama 1:1 |
| A | מַבְעֶה | dévorant (le dégât causé en mangeant) | Le deuxième père de dommage selon la Michna (Baba Kama 1:1). La Guémara en discute le sens et l’identifie en général au dégât que l’animal cause en mangeant. | Baba Kama 1:1 |
| A | הֶבְעֵר | feu (le dommage du feu) | Le quatrième père de dommage de la Michna (Baba Kama 1:1) : le feu qu’on a allumé et qui se propage (Exode 22:5). | Baba Kama 1:1, Exode 22:5 |
| A | שֵׁן וָרֶגֶל | la dent et le pied (dégâts de l’animal) | Dégâts de l’animal qui mange et qui piétine (Baba Kama 1:4). Le propriétaire les paie en entier. | Baba Kama 1:4 |
| A | תָּם | bœuf inoffensif (qui n’a pas l’habitude de donner des coups) | Le bœuf non averti : s’il blesse, son maître paie la moitié du dommage (Exode 21:35 ; Baba Kama 1:4). | Baba Kama 1:4, Exode 21:35 |
| A | אָדָם מוּעָד לְעוֹלָם | l’homme est toujours averti | Règle de la Michna : l’homme répond toujours de ses dommages, qu’il ait agi par inadvertance ou volontairement (Baba Kama 2:6). | Baba Kama 2:6 |
| A | חוֹבֵל | celui qui blesse | Celui qui blesse autrui ; la Michna dit qu’il doit payer sous cinq chefs (Baba Kama 8:1). | Baba Kama 8:1 |
| A | חֲמִשָּׁה דְּבָרִים | cinq chefs d’indemnité | Les cinq paiements du blessé : dommage, douleur, soins, interruption de travail et humiliation (Baba Kama 8:1). | Baba Kama 8:1 |
| A | צַעַר | douleur (indemnité de douleur) | L’un des cinq chefs : l’indemnité pour la douleur endurée (Baba Kama 8:1). | Baba Kama 8:1 |
| A | רִפּוּי | soins (frais de guérison) | Les frais de guérison, l’un des cinq chefs d’indemnité (Baba Kama 8:1 ; voir Exode 21:19). | Baba Kama 8:1, Exode 21:19 |
| A | שִׁבְתּוֹ | son interruption de travail (perte de revenus) | Le manque à gagner pendant l’arrêt, l’un des cinq chefs d’indemnité (Baba Kama 8:1 ; Exode 21:19). | Baba Kama 8:1, Exode 21:19 |
| B | מוּעָד | bœuf averti (qui a l’habitude de donner des coups) | Le bœuf qui a déjà blessé et dont le maître a été averti : il paie le dommage en entier (Exode 21:36). | Exode 21:36 |
| B | נֶזֶק שָׁלֵם | dommage entier | La réparation complète du dommage (Exode 21:36) ; le contraire du demi-dommage. | Exode 21:36 |
| B | חֲצִי נֶזֶק | demi-dommage | La moitié du dommage, due pour un coup du bœuf inoffensif (Exode 21:35). | Exode 21:35 |
| B | שׁוֹר הַנִּסְקָל | bœuf qu’on lapide | Le bœuf qui a tué une personne est lapidé (Exode 21:28) et on ne mange pas sa chair. | Exode 21:28 |
| B | כֹּפֶר | rançon (que le maître paie) | Dans le cas du bœuf qui tue un homme et dont le maître était averti, celui-ci paie une rançon (Exode 21:30). | Exode 21:30 |
| B | שְׁלֹשִׁים שֶׁקֶל | trente sicles (prix d’un esclave tué) | Le prix fixé quand le bœuf tue un esclave ou une servante (Exode 21:32). | Exode 21:32 |
| B | תַּשְׁלוּמֵי כֶפֶל | paiement du double | Le voleur doit rendre le double de ce qu’il a pris (Exode 22:3). | Exode 22:3 |
| B | אַרְבָּעָה וַחֲמִשָּׁה | quatre et cinq (le voleur qui égorge ou vend) | Le voleur d’un bœuf qui l’égorge ou le vend rend cinq bœufs ; pour un mouton, quatre (Exode 21:37). | Exode 21:37 |
| B | טָבַח | il a égorgé | Dans la loi du vol : l’animal volé et égorgé (Exode 21:37). | Exode 21:37 |
| B | גַּזְלָן | brigand (qui prend de force) | Celui qui prend par la force, par opposition au voleur qui prend en cachette (Baba Kama, chapitre 9). | chapitre 9 |
| B | גְּזֵלָה | bien volé par la force | L’objet qu’on a pris de force ; la Torah demande de le rendre (Lévitique 5:23). | Lévitique 5:23 |
| B | חֹמֶשׁ | cinquième (ajouté à la restitution) | Celui qui jure faussement au sujet d’un dépôt ajoute un cinquième à sa restitution (Lévitique 5:24). | Lévitique 5:24 |
| B | עַיִן תַּחַת עַיִן | œil pour œil | Le verset d’Exode 21:24. La tradition rabbinique, que suit la Guémara, l’entend comme une indemnité en argent. | Exode 21:24 |
| B | פֶּצַע | plaie (blessure) | L’une des blessures du verset d’Exode 21:25, avec la brûlure et la meurtrissure. | Exode 21:25 |
| B | כְּוִיָּה | brûlure | L’une des blessures du verset d’Exode 21:25, avec la plaie et la meurtrissure. | Exode 21:25 |
| B | חַבּוּרָה תַּחַת חַבּוּרָה | meurtrissure pour meurtrissure | La fin du verset d’Exode 21:25. Ne pas confondre avec חֲבוּרָה, le groupe qui mange l’agneau pascal. | Exode 21:25 |
| C | נְזִיקִין | dommages (au sens du droit) | Le mot qui donne son nom à l’ordre de la Michna sur le droit des dommages et du civil ; Baba Kama en est le premier traité. |  |
| C | מַזִּיק | celui qui abîme le bien d’autrui | Dans l’exposé d’un cas : l’auteur du dommage, qui doit réparer. |  |
| C | הַנִּזָּק | la victime (qui subit le dommage) | Dans l’exposé d’un cas : la victime, à qui l’on doit réparation. |  |

## Roch Hachana

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | רֹאשׁ הַשָּׁנָה | Roch Hachana (le nouvel an) | Le nom du traité et de la fête du premier du mois de Tichri. La Michna y distingue quatre « débuts d’année » selon l’usage (Roch Hachana 1:1). | Roch Hachana 1:1 |
| A | אַרְבָּעָה רָאשֵׁי שָׁנִים | les quatre débuts d’année | Selon la Michna, le premier Nissan pour les rois et les fêtes, le premier Elloul pour la dîme du bétail, le premier Tichri pour les années, la shemita et le jubilé, et une date en Chevat pour les arbres, que Beit Chammaï et Beit Hillel ne fixent pas au même jour (Roch Hachana 1:1). | Roch Hachana 1:1 |
| A | קִדּוּשׁ הַחֹדֶשׁ | sanctification du mois | La proclamation par le tribunal que le mois commence : le président dit « consacré, consacré » (Roch Hachana 2:7). | Roch Hachana 2:7 |
| A | צוּרוֹת הַלְּבָנָה | figures de la lune | Selon la Michna, Rabban Gamliel avait une planche montrant les formes de la lune pour interroger les témoins (Roch Hachana 2:8). | Roch Hachana 2:8 |
| A | מַשּׂוּאוֹת | feux de signalisation | Des feux qu’on allumait de colline en colline pour annoncer la nouvelle lune (Roch Hachana 2:2-4). | Roch Hachana 2:2-4 |
| A | הַר הַמִּשְׁחָה | le mont des Oliviers | Le point de départ des feux de la nouvelle lune d’après la Michna (Roch Hachana 2:2). | Roch Hachana 2:2 |
| A | בֵּית יַעְזֵק | Beit Yaʿzeq (lieu de réunion du tribunal) | Un lieu où le tribunal se réunissait pour entendre les témoins de la lune (Roch Hachana 2:5). | Roch Hachana 2:5 |
| A | שׁוֹפָר שֶׁל יָעֵל | chofar de bouquetin | La Michna précise que le chofar de Roch Hachana est celui d’un yaël, droit, dont l’embouchure est plaquée d’or (Roch Hachana 3:2). | Roch Hachana 3:2 |
| A | שׁוֹפָר כָּפוּף | chofar recourbé | La Michna distingue le chofar droit de Roch Hachana du chofar recourbé des jours de jeûne (Roch Hachana 3:2-5). | Roch Hachana 3:2-5 |
| A | חֲצוֹצְרוֹת | trompettes | Instruments de métal, distincts du chofar, dont la Michna règle l’emploi les jours de jeûne et de fête (Roch Hachana 3:3-4). | Roch Hachana 3:3-4 |
| A | שְׁבָרִים | chevarim (sons brisés) | Une des sonneries du chofar ; la Guémara discute si la teroua est faite de chevarim ou de sanglots (Roch Hachana 33b-34a). | Roch Hachana 33b-34a |
| A | יְבָבָה | sanglot (sonnerie du chofar) | Le mot qui sert à décrire la teroua comme une plainte ; il vient de Juges 5:28 (Roch Hachana 33b). | Roch Hachana 33b, Juges 5:28 |
| A | תְּקִיעָה תְּרוּעָה תְּקִיעָה | tekia, teroua, tekia (la série de sonneries) | La série de base du chofar que la Michna prescrit trois fois (Roch Hachana 4:9). | Roch Hachana 4:9 |
| A | מַלְכֻיּוֹת זִכְרוֹנוֹת וְשׁוֹפָרוֹת | royautés, souvenirs et sonneries | Les trois séries de versets que la Michna demande dans la prière additionnelle de la fête (Roch Hachana 4:5-6). | Roch Hachana 4:5-6 |
| A | כִּבְנֵי מָרוֹן | comme les fils de Maron | La Michna dit que tous les êtres passent devant Dieu à Roch Hachana « comme les fils de Maron » (Roch Hachana 1:2). La Guémara en donne plusieurs explications (Roch Hachana 18a). | Roch Hachana 1:2, Roch Hachana 18a |
| A | שְׁלֹשָׁה סְפָרִים | trois livres | Selon la Guémara, trois livres s’ouvrent à Roch Hachana : celui des justes parfaits, celui des méchants parfaits et celui des moyens (Roch Hachana 16b). | Roch Hachana 16b |
| A | בֵּינוֹנִים | les moyens (ni tout à fait justes ni tout à fait méchants) | Dans la Guémara, ceux dont le jugement reste en suspens jusqu’à Kippour (Roch Hachana 16b). | Roch Hachana 16b |
| A | עֲקֵדַת יִצְחָק | ligature d’Isaac | La Guémara dit que Dieu demande de sonner du chofar de bélier pour se souvenir de la ligature d’Isaac (Roch Hachana 16a). | Roch Hachana 16a |
| A | שְׁמִטָּה | année sabbatique | L’une des années comptées à partir de Tichri selon la Michna (Roch Hachana 1:1). | Roch Hachana 1:1 |
| A | יוֹבֵל | jubilé | L’année du jubilé, annoncée par le chofar, dont la Michna fait commencer le compte à Tichri (Roch Hachana 1:1 ; Lévitique 25:9). | Roch Hachana 1:1, Lévitique 25:9 |
| A | תִּשְׁרֵי | Tichri (mois) | Le mois du nouvel an. Le Talmud de Jérusalem rapporte que les noms des mois sont venus de Babylone (Roch Hachana 1:2). | Roch Hachana 1:2 |
| A | אֱלוּל | Elloul (mois) | Le mois qui précède Tichri ; son premier jour est le début de l’année pour la dîme du bétail (Roch Hachana 1:1). | Roch Hachana 1:1 |
| A | נִיסָן | Nissan (mois) | Son premier jour est le début de l’année pour les rois et les fêtes (Roch Hachana 1:1). | Roch Hachana 1:1 |
| A | מַעְשַׂר בְּהֵמָה | dîme du bétail | Le dixième des jeunes bêtes, dont l’année commence au premier Elloul selon la Michna (Roch Hachana 1:1). | Roch Hachana 1:1 |
| A | כִּוֵּן לִבּוֹ | il a dirigé son cœur (avec l’intention voulue) | Selon la Michna, celui qui entend le chofar s’acquitte s’il a eu l’intention voulue, sinon non (Roch Hachana 3:7). | Roch Hachana 3:7 |
| A | תְּפִלַּת מוּסָף | prière additionnelle | La prière ajoutée les jours de fête ; à Roch Hachana, la Michna y place les trois séries de versets (Roch Hachana 4:5). | Roch Hachana 4:5 |
| A | תִּקֵּן רַבָּן יוֹחָנָן בֶּן זַכַּאי | Rabban Yoḥanan ben Zakkaï a institué | Après la destruction du Temple, il fit sonner le chofar à Roch Hachana, même un chabbat, partout où siège un tribunal (Roch Hachana 4:1). | Roch Hachana 4:1 |
| B | רֹאשׁ חֹדֶשׁ | début du mois | Le premier jour du mois, fixé d’après l’observation de la nouvelle lune (chapitres 1 et 2). | chapitres 1 et 2 |
| B | עֵדֵי הַחֹדֶשׁ | témoins de la nouvelle lune | Les personnes qui viennent déclarer au tribunal qu’elles ont vu la nouvelle lune (chapitres 1 et 2). | chapitres 1 et 2 |
| B | יוֹם תְּרוּעָה | jour de sonnerie | Le nom de la fête dans le livre des Nombres (Nombres 29:1). | Nombres 29:1 |
| B | זִכְרוֹן תְּרוּעָה | commémoration de sonneries | Le nom de la fête dans le livre du Lévitique (Lévitique 23:24). | Lévitique 23:24 |
| B | יוֹצֵא יְדֵי חוֹבָתוֹ | il s’est acquitté de son obligation | La formule qui dit qu’on a accompli le commandement. La Michna l’emploie pour celui qui entend le chofar (Roch Hachana, chapitre 3). | chapitre 3 |

## Moed Katan

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | בֵּית הַשְּׁלָחִין | champ irrigué artificiellement | Le premier cas de la Michna : on peut arroser ce champ pendant les jours intermédiaires (Moed Katan 1:1). | Moed Katan 1:1 |
| A | אֵין נוֹשְׂאִין נָשִׁים בַּמּוֹעֵד | on ne se marie pas pendant les jours intermédiaires | Règle de la Michna (Moed Katan 1:7). | Moed Katan 1:7 |
| A | אֵין מְעָרְבִין שִׂמְחָה בְּשִׂמְחָה | on ne mêle pas une joie à une autre joie | Principe de la Guémara qui explique l’interdit du mariage pendant la fête (Moed Katan 8b). | Moed Katan 8b |
| A | סְעוּדַת הַבְרָאָה | repas de consolation | Le premier repas que les amis offrent à l’endeuillé après l’enterrement (Moed Katan 27b). | Moed Katan 27b |
| A | גִּלּוּחַ | rasage | Interdit pendant les jours intermédiaires et pendant le deuil, avec des exceptions que la Michna énumère (Moed Katan 3:1). | Moed Katan 3:1 |
| A | הַבָּא מִמְּדִינַת הַיָּם | celui qui vient d’outre-mer | La Michna cite parmi ceux qui peuvent se raser pendant la fête celui qui revient d’un pays lointain ou de captivité (Moed Katan 3:1). | Moed Katan 3:1 |
| A | קְרִיעָה | déchirure (du vêtement, en signe de deuil) | Le geste du deuil dont la Michna règle les cas (Moed Katan 3:7-8). | Moed Katan 3:7-8 |
| A | הֶסְפֵּד | éloge funèbre | Le discours qu’on prononce pour le défunt ; la Guémara y consacre de longs développements (Moed Katan 27b-28b). | Moed Katan 27b-28b |
| A | קִינָה | complainte (chant de deuil) | Le chant de deuil, que la Michna distingue de la simple lamentation (Moed Katan 3:9). | Moed Katan 3:9 |
| A | נִדּוּי | mise au ban | La mise au ban prononcée par le tribunal ; la Guémara en traite dans le chapitre 3 (Moed Katan 14b-17a). | Moed Katan 14b-17a |
| A | חֵרֶם | anathème | Une mise au ban plus grave que le nidouï ; la Guémara en parle avec lui (Moed Katan 14b-17a). | Moed Katan 14b-17a |
| A | חַיֵּי בְּנֵי וּמְזוֹנֵי | vie, enfants et subsistance | Rava dit dans la Guémara que ces trois biens ne dépendent pas du mérite, mais du sort (Moed Katan 28a). | Moed Katan 28a |
| A | מַזָּלָא | sort | Le mot par lequel Rava explique que la vie, les enfants et la subsistance tiennent au sort (Moed Katan 28a). | Moed Katan 28a |
| B | צָרְכֵי הַמּוֹעֵד | besoins de la fête | Les travaux permis pendant les jours intermédiaires parce qu’ils servent la fête (Moed Katan, chapitre 1). | chapitre 1 |
| B | דָּבָר הָאָבֵד | chose qui se perdrait (perte à éviter) | Un travail qu’on peut faire pendant les jours intermédiaires pour éviter une perte (Moed Katan, chapitre 1). | chapitre 1 |
| B | מְלֶאכֶת אֻמָּן | travail d’artisan | Travail d’un métier, que la Michna et la Guémara limitent pendant les jours intermédiaires (Moed Katan, chapitre 1). | chapitre 1 |
| B | אֲבֵלוּת | deuil | L’ensemble des règles de deuil traitées dans le troisième chapitre. | chapitre |
| B | שְׁלֹשִׁים | les trente jours (de deuil) | La période de trente jours, dont les sept premiers sont les plus stricts ; certaines restrictions durent jusqu’à elle (Moed Katan, chapitre 3). | chapitre 3 |
| B | נְעִילַת הַסַּנְדָּל | le fait de se chausser | L’endeuillé s’en abstient pendant la période qui suit l’enterrement (Moed Katan, chapitre 3). | chapitre 3 |
| B | שְׁמוּעָה קְרוֹבָה | nouvelle récente (d’un décès) | La Michna distingue la nouvelle récente de la nouvelle ancienne pour la durée du deuil (Moed Katan, chapitre 3). | chapitre 3 |
| C | מוֹעֵד קָטָן | Moed Katan (« petite fête ») | Le nom du traité, qui traite des jours intermédiaires des fêtes et des règles du deuil. |  |
| C | חֹל הַמּוֹעֵד | jours intermédiaires de la fête | Les jours entre le premier et le dernier jour de Pessah ou de Souccot. On y limite le travail et on y garde le caractère de fête. |  |
| C | נִחוּם אֲבֵלִים | consolation des endeuillés | Le commandement de consoler ceux qui sont en deuil. |  |

## Yevamot

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | צָרָה | coépouse (rivale) | Une autre femme du même mari ; la Michna parle des femmes qui libèrent leurs coépouses du lévirat (Yevamot 1:1). | Yevamot 1:1 |
| A | חֲמֵשׁ עֶשְׂרֵה נָשִׁים | quinze femmes | La première Michna énumère quinze femmes qui, avec leurs coépouses, sont libérées du lévirat et de la ḥalitsa (Yevamot 1:1). | Yevamot 1:1 |
| A | עֶרְוָה | union interdite | Les unions interdites du Lévitique 18, qui empêchent le lévirat quand la veuve est parente proche du beau-frère (Yevamot 1:1). | Yevamot 1:1, Lévitique 18 |
| A | לֹא נִמְנְעוּ בֵּית שַׁמַּאי מִלִּשָּׂא נָשִׁים מִבֵּית הִלֵּל | Beit Chammaï ne se sont pas abstenus d’épouser des femmes de Beit Hillel | Malgré leurs désaccords sur ces unions, les deux écoles ne se sont pas fermé les mariages (Yevamot 1:4). | Yevamot 1:4 |
| A | לֹא תִּתְגּוֹדְדוּ | ne vous faites pas d’incisions | Le verset (Deutéronome 14:1) interdit des incisions de deuil ; la Guémara y lit aussi : ne formez pas deux pratiques séparées dans une même ville (Yevamot 13b). | Yevamot 13b, Deutéronome 14:1 |
| A | פְּרִיָּה וּרְבִיָּה | croissez et multipliez-vous | Le commandement de la procréation (Genèse 1:28). La Michna rapporte que Beit Chammaï le remplissent avec deux garçons, et Beit Hillel avec un garçon et une fille (Yevamot 6:6). | Yevamot 6:6, Genèse 1:28 |
| A | מַמְזֵר | enfant d’une union interdite (mamzer) | Le statut de l’enfant né d’une union que la Torah interdit absolument (Deutéronome 23:3 ; Yevamot 4:13). | Yevamot 4:13, Deutéronome 23:3 |
| A | עֵד אֶחָד נֶאֱמָן | un seul témoin est cru | Pour attester la mort du mari absent, la Michna accepte un seul témoin (Yevamot 16:7). | Yevamot 16:7 |
| A | גֵּר | converti (prosélyte) | Celui qui rejoint le peuple juif ; la Guémara décrit les étapes de sa conversion (Yevamot 46a-47b). | Yevamot 46a-47b |
| A | גִּיּוּר | conversion | L’ensemble des étapes pour devenir juif, que décrit la Guémara à partir de Yevamot 46a. | Yevamot 46a |
| A | מִילָה וּטְבִילָה | circoncision et immersion | Deux étapes de la conversion ; la Guémara rapporte que Rabbi Eliezer et Rabbi Yehoshua se contentent chacun d’une seule, et que les sages exigent les deux (Yevamot 46a). | Yevamot 46a |
| A | קַבָּלַת עֹל מִצְוֹת | acceptation du joug des commandements | L’engagement du candidat à la conversion, que la Guémara place avant l’immersion (Yevamot 47a-b). | Yevamot 47a |
| B | יִבּוּם | mariage avec la veuve du frère (lévirat) | Le frère du mort sans enfant épouse sa veuve (Deutéronome 25:5). | Deutéronome 25:5 |
| B | יָבָם | beau-frère (frère du mari mort) | Celui à qui la Torah demande d’épouser la veuve de son frère, ou de lui accorder la ḥalitsa (Deutéronome 25:5-9). | Deutéronome 25:5-9 |
| B | חֲלִיצָה | cérémonie de déchaussage (qui délie la veuve) | Si le beau-frère ne veut pas épouser la veuve, elle lui retire sa chaussure et il est libéré (Deutéronome 25:9). | Deutéronome 25:9 |
| B | בֵּית חֲלוּץ הַנָּעַל | maison de celui qui a été déchaussé | Le surnom que le verset donne à la famille de celui qui refuse (Deutéronome 25:10). | Deutéronome 25:10 |
| B | יָקוּם עַל שֵׁם אָחִיו | il se lèvera au nom de son frère | Le premier fils du lévirat relève le nom du frère mort (Deutéronome 25:6). | Deutéronome 25:6 |
| B | מֵיאוּן | refus (d’une jeune fille mariée avant sa majorité) | Le droit d’une mineure mariée par sa mère ou ses frères de refuser ce mariage (Yevamot, chapitre 13). | chapitre 13 |
| B | סָרִיס | eunuque | Un chapitre du traité traite des eunuques et de leurs unions (Yevamot, chapitre 8). | chapitre, chapitre 8 |
| C | יְבָמוֹת | Yevamot (« belles-sœurs ») | Le nom du traité, qui traite du mariage avec la veuve du frère mort sans enfant, et de nombreuses règles sur les unions interdites et le statut de la femme. |  |
| C | יְבָמָה | veuve du frère (belle-sœur) | La femme que son mari a laissée sans enfant et dont le beau-frère doit décider du sort. |  |

## Avoda Zara (idolâtrie, rapports avec les nations)

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | הַזּוֹבֵחַ | celui qui sacrifie (à une idole) | Le premier des quatre services qu’on ne rend qu’à Dieu (Sanhédrin 7:6). | Sanhédrin 7:6 |
| A | הַמְקַטֵּר | celui qui brûle de l’encens (à une idole) | Un des quatre services (Sanhédrin 7:6). | Sanhédrin 7:6 |
| A | הַמְנַסֵּךְ | celui qui verse une libation (à une idole) | Un des quatre services (Sanhédrin 7:6). | Sanhédrin 7:6 |
| A | הַמִּשְׁתַּחֲוֶה | celui qui se prosterne (devant une idole) | Un des quatre services (Sanhédrin 7:6). | Sanhédrin 7:6 |
| A | אִסּוּר הֲנָאָה | interdit de tirer profit | Une chose dont on ne peut ni manger ni tirer profit, comme certains objets de l’idolâtrie (Avoda Zara 2:3). | Avoda Zara 2:3 |
| A | אֵיד | fête idolâtre | La fête d’une religion étrangère : la Michna interdit le commerce avec les idolâtres avant ces fêtes (Avoda Zara 1:1). | Avoda Zara 1:1 |
| A | לִפְנֵי אֵידֵיהֶן | avant leurs fêtes | Selon la Michna, pendant les trois jours qui précèdent leurs fêtes, on ne fait pas d’affaires avec eux (Avoda Zara 1:1). | Avoda Zara 1:1 |
| A | לָשֵׂאת וְלָתֵת | faire du commerce | Littéralement « prendre et donner » : la Michna emploie cette formule pour le commerce (Avoda Zara 1:1). | Avoda Zara 1:1 |
| A | קַלָּנְדָּא | Calendes (fête romaine) | La Michna cite parmi les fêtes des idolâtres les calendes, le premier jour de l’an romain (Avoda Zara 1:3). | Avoda Zara 1:3 |
| A | יוֹם גְּנוּסְיָא | anniversaire (des rois) | Le jour de naissance d’un roi, que la Michna compte parmi les fêtes interdites (Avoda Zara 1:3). | Avoda Zara 1:3 |
| A | לִפְנֵי עִוֵּר | devant l’aveugle | « Devant l’aveugle, tu ne mettras pas d’obstacle » (Lévitique 19:14) ; la Guémara y voit aussi l’interdit d’aider quelqu’un à fauter (Avoda Zara 6b). | Avoda Zara 6b, Lévitique 19:14 |
| A | דַּרְכֵי הָאֱמוֹרִי | les usages de l’Amorite (superstitions) | Des pratiques superstitieuses d’origine idolâtre, que la Michna et la Guémara interdisent (Chabbat 6:10). | Chabbat 6:10 |
| A | שֶׁבַע מִצְווֹת בְּנֵי נֹחַ | les sept commandements des fils de Noé | Les lois qui s’appliquent à tous les hommes, dont l’interdit de l’idolâtrie (Sanhédrin 56a). | Sanhédrin 56a |
| A | גֵּר תּוֹשָׁב | résident étranger (qui a renoncé à l’idolâtrie) | Selon la Guémara, un non-juif qui s’engage à ne pas pratiquer l’idolâtrie et vit en Terre d’Israël (Avoda Zara 64b). | Avoda Zara 64b |
| A | יֵהָרֵג וְאַל יַעֲבֹר | qu’il se laisse tuer plutôt que de transgresser | La règle de Sanhédrin 74a : pour l’idolâtrie, les relations interdites et le meurtre, on préfère mourir plutôt que de les commettre. | Sanhédrin 74a |
| A | גִּלּוּי עֲרָיוֹת | relations interdites (mot à mot : « découvrir la nudité ») | Les unions interdites de Lévitique 18 ; avec l’idolâtrie et le meurtre, les trois fautes pour lesquelles on se laisse tuer (Sanhédrin 74a). | Sanhédrin 74a, Lévitique 18 |
| A | שְׁפִיכוּת דָּמִים | effusion de sang (meurtre) | Le meurtre, une des trois fautes pour lesquelles on se laisse tuer (Sanhédrin 74a). | Sanhédrin 74a |
| B | אֱלִיל | idole | Le mot de la Bible pour une idole, qui dit aussi « rien » (Lévitique 19:4). | Lévitique 19:4 |
| B | פֶּסֶל | image taillée | « Tu ne te feras pas d’image taillée » (Exode 20:4). | Exode 20:4 |
| B | תְּמוּנָה | image | « …ni aucune représentation » (Exode 20:4). | Exode 20:4 |
| B | מַסֵּכָה | statue fondue | « Tu ne te feras pas de dieux de métal fondu » (Exode 34:17). | Exode 34:17 |
| B | גִּלּוּלִים | idoles (mot méprisant) | Un des noms que la Bible donne aux idoles (Lévitique 26:30). | Lévitique 26:30 |
| B | אֲשֵׁרָה | arbre sacré (de l’idolâtrie) | Un arbre qu’on adore ou planté près d’un autel (Deutéronome 16:21) ; la Michna en règle l’usage au chapitre 3. | Deutéronome 16:21, chapitre 3 |
| B | מַצֵּבָה | stèle (de culte) | Une pierre dressée pour un culte étranger (Deutéronome 16:22). | Deutéronome 16:22 |
| B | סְתַם יֵינָם | le vin ordinaire des non-juifs | Le vin d’un non-juif dont on ne sait pas s’il a servi à une libation : les Sages l’ont interdit par précaution (Avoda Zara, chapitre 2). | chapitre 2 |
| B | בִּטּוּל עֲבוֹדָה זָרָה | annulation d’une idole | La Michna décrit comment une idole perd son caractère interdit (Avoda Zara, chapitre 4). | chapitre 4 |
| B | חֻקּוֹת הַגּוֹי | les coutumes des nations | Les usages des autres peuples qu’on n’imite pas (Lévitique 18:3). | Lévitique 18:3 |
| B | מוֹלֶךְ | Molekh (idole) | Une idole à qui l’on faisait passer des enfants (Lévitique 18:21). | Lévitique 18:21 |
| B | פְּעוֹר | Pe’or (idole) | L’idole de Moab, adorée par Israël à Chittim (Nombres 25:3). | Nombres 25:3 |
| B | אוֹב וְיִדְּעוֹנִי | nécromancien et devin | Ceux qui interrogent les morts (Deutéronome 18:11). | Deutéronome 18:11 |
| B | מְכַשֵּׁף | sorcier | « La sorcière, tu ne la laisseras pas vivre » (Exode 22:17). | Exode 22:17 |
| C | עֲבוֹדָה זָרָה | Avoda Zara (l’idolâtrie) | Le nom du traité : le culte rendu à une autre divinité que Dieu, et les règles qui séparent le juif de l’idolâtre (commerce, nourriture, fêtes). |  |
| C | עֲבוֹדַת כּוֹכָבִים | culte des astres (l’idolâtrie) | Une autre expression pour l’idolâtrie, fréquente dans les éditions imprimées ; la censure l’a souvent mise à la place d’appellations plus directes. |  |
| C | עוֹבֵד כּוֹכָבִים | adorateur des astres (l’idolâtre) | Celui qui pratique l’idolâtrie ; dans les éditions imprimées, la censure a souvent remplacé par cette expression des termes plus directs. |  |
| C | יֵין נֶסֶךְ | vin de libation (pour une idole) | Le vin qu’on verse en libation à une idole est interdit même à en tirer profit. |  |
| C | מַרְאִית הָעַיִן | apparence (faire croire à une faute) | On évite un acte permis qui ferait croire à un acte interdit. |  |

## Kodachim (sacrifices, abattage, Temple)

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | שְׁלֹשִׁים וְשֵׁשׁ כְּרֵיתוֹת | trente-six retranchements | La première Michna de Kritout énumère les trente-six fautes qui valent le karet (Kritout 1:1). | Kritout 1:1 |
| A | חוּץ לִזְמַנּוֹ | hors de son temps | L’intention de manger ou de brûler le sacrifice hors du délai (Zevaḥim 2:2-3). | Zevaḥim 2:2-3 |
| A | חוּץ לִמְקוֹמוֹ | hors de son lieu | L’intention de manger ou de brûler le sacrifice hors du lieu permis (Zevaḥim 2:2-3). | Zevaḥim 2:2-3 |
| A | שֶׁלֹּא לִשְׁמָהּ | non pour son propre nom (pour un autre sacrifice) | Un sacrifice offert sous le nom d’un autre : la Michna dit qu’il est valide, mais ne compte pas pour le propriétaire (Zevaḥim 1:1). | Zevaḥim 1:1 |
| A | צָפוֹן | le nord | Là où l’on égorge les sacrifices les plus saints (Lévitique 1:11 ; Zevaḥim 5:1). | Zevaḥim 5:1, Lévitique 1:11 |
| A | לִשְׁכַּת הַגָּזִית | chambre de pierre taillée | Là où siégeait le grand tribunal (Middot 5:4). | Middot 5:4 |
| A | שְׁהִיָּיה | pause (pendant l’abattage) | Un arrêt qui rend l’abattage invalide (Houlin 1:2). | Houlin 1:2 |
| A | דְּרָסָה | pression (du couteau) | Appuyer le couteau au lieu de le faire glisser invalide l’abattage (Houlin 1:2). | Houlin 1:2 |
| A | חֲלָדָה | dissimulation (du couteau) | Cacher le couteau sous un objet ou dans la peau pendant l’abattage l’invalide (Houlin 1:2). | Houlin 1:2 |
| A | הַגְרָמָה | coupure au mauvais endroit | Égorger hors de la zone permise l’invalide (Houlin 1:2). | Houlin 1:2 |
| A | עִקּוּר | arrachement (du gosier) | Arracher le gosier au lieu de l’égorger l’invalide (Houlin 1:2). | Houlin 1:2 |
| B | עֲרָכִין | Arakhin (« évaluations ») | Les promesses d’une valeur pour le Temple (Lévitique 27) : évaluer une personne, un champ, une maison, un bien consacré. | Lévitique 27 |
| B | תְּמוּרָה | substitution (d’un animal consacré) | Celui qui remplace un animal consacré par un autre : les deux deviennent sacrés (Lévitique 27:10) ; c’est aussi le nom d’un traité. | Lévitique 27:10 |
| B | הוּא וּתְמוּרָתוֹ | lui et sa substitution | Les deux animaux sont consacrés (Lévitique 27:10). | Lévitique 27:10 |
| B | עוֹלֶה וְיוֹרֵד | sacrifice « qui monte et qui descend » | Un sacrifice dont la valeur dépend des moyens de l’offrant : une brebis, deux oiseaux, ou de la farine (Lévitique 5:7-11). | Lévitique 5:7-11 |
| B | אָשָׁם תָּלוּי | sacrifice de culpabilité en suspens | Celui qui doute d’avoir commis une faute passible de karet l’apporte (Lévitique 5:17-19). | Lévitique 5:17-19 |
| B | מְעִילָה | détournement (d’un bien consacré) | Utiliser pour soi ce qui appartient au Temple (Lévitique 5:15) ; c’est aussi le nom d’un traité. | Lévitique 5:15 |
| B | אָשָׁם מְעִילוֹת | sacrifice pour détournement de biens consacrés | Le sacrifice de réparation, avec ajout d’un cinquième (Lévitique 5:15-16). | Lévitique 5:15-16 |
| B | קָרְבַּן תָּמִיד | sacrifice perpétuel (du matin et du soir) | Deux agneaux offerts chaque jour, matin et soir (Nombres 28:3-4) ; c’est aussi le nom d’un traité qui décrit le service quotidien du Temple. | Nombres 28:3-4 |
| B | תּוֹרִים וּבְנֵי יוֹנָה | tourterelles et jeunes pigeons | Les oiseaux des offrandes de ceux qui n’ont pas les moyens d’un animal (Lévitique 1:14 ; 5:7). | Lévitique 1:14 |
| B | קָדְשֵׁי קָדָשִׁים | le plus saint (sacrifices de rang supérieur) | Sacrifices dont la chair se mange seulement dans le Temple et par les prêtres (Lévitique 6:18). | Lévitique 6:18 |
| B | עוֹלָה | holocauste | Le sacrifice entièrement brûlé sur l’autel (Lévitique 1). | Lévitique 1 |
| B | אָשָׁם | sacrifice de culpabilité | Sacrifice qui répare certaines fautes (Lévitique 5:14-26 ; 7:1-7). | Lévitique 5:14-26 |
| B | שְׁלָמִים | sacrifice de paix | Sacrifice dont l’offrant mange une part (Lévitique 3 ; 7:11-21). | Lévitique 3 |
| B | קָרְבַּן מִנְחָה | offrande de farine | Une offrande de farine fine, d’huile et d’encens (Lévitique 2). | Lévitique 2 |
| B | פִּגּוּל | sacrifice invalidé (par l’intention de le manger hors du temps) | Le sacrifice dont l’officiant a eu l’intention de manger hors de son temps (Lévitique 7:18 ; Zevaḥim, chapitre 2). | Lévitique 7:18, chapitre 2 |
| B | נוֹתָר | reste (de sacrifice, après le délai) | La part qu’on a laissée au-delà du délai : elle est brûlée (Lévitique 7:17). | Lévitique 7:17 |
| B | סְמִיכָה | appui des mains (sur l’animal) | Le propriétaire appuie les mains sur la tête de l’animal (Lévitique 1:4). | Lévitique 1:4 |
| B | תְּנוּפָה | geste de balancement (de l’offrande) | L’offrande est balancée devant Dieu (Lévitique 7:30). | Lévitique 7:30 |
| B | הַגָּשָׁה | approche (de l’offrande à l’autel) | La farine est apportée à l’autel (Lévitique 2:8). | Lévitique 2:8 |
| B | מְלִיקָה | nipper (le cou d’un oiseau) | Le prêtre coupe le cou de l’oiseau avec l’ongle (Lévitique 1:15). | Lévitique 1:15 |
| B | הַקְטָרָה | fait de brûler (sur l’autel) | Brûler sur l’autel la part qui lui revient (Lévitique 1:9). | Lévitique 1:9 |
| B | אֵימוּרִין | parties brûlées sur l’autel (graisses) | Les graisses et organes de l’animal que l’on brûle (Lévitique 3:3-5). | Lévitique 3:3-5 |
| B | תְּרוּמַת הַדֶּשֶׁן | prélèvement des cendres | Chaque matin, le prêtre retire un peu de cendres de l’autel (Lévitique 6:3). | Lévitique 6:3 |
| B | מַעֲרָכָה | bûcher (de l’autel) | Le tas de bois de l’autel (Lévitique 1:7). | Lévitique 1:7 |
| B | מוּם | défaut (qui écarte un animal ou un prêtre) | Un défaut physique rend l’animal impropre au Temple (Lévitique 22:20-25) et le prêtre impropre au service (Lévitique 21:17-23). | Lévitique 22:20-25, Lévitique 21:17-23 |
| B | תָּמִים | sans défaut | L’animal sans défaut exigé pour le sacrifice (Lévitique 22:21). | Lévitique 22:21 |
| B | קֹמֶץ | poignée (de farine) | Le prêtre prend une poignée de farine de l’offrande et la brûle (Lévitique 2:2). | Lévitique 2:2 |
| B | קְמִיצָה | le fait de prendre la poignée | Le geste qui prélève le קֹמֶץ ; c’est la part qui se consacre à l’autel (Menaḥot, chapitre 1). | chapitre 1 |
| B | לְבוֹנָה | encens (oliban) | Résine parfumée qui accompagne l’offrande de farine (Lévitique 2:1-2). | Lévitique 2:1-2 |
| B | סֹלֶת | fleur de farine | La farine fine de l’offrande (Lévitique 2:1). | Lévitique 2:1 |
| B | מַחֲבַת | poêle plate | Où l’on prépare une offrande de farine (Lévitique 6:14). | Lévitique 6:14 |
| B | מַרְחֶשֶׁת | casserole profonde | Où l’on prépare une autre offrande de farine (Lévitique 2:7). | Lévitique 2:7 |
| B | נְסָכִים | libations (de vin, d’huile et de farine) | Les libations qui accompagnent les sacrifices (Nombres 15:5 ; Menaḥot, chapitre 9). | Nombres 15:5, chapitre 9 |
| B | לֶחֶם הַפָּנִים | pain de proposition | Douze pains placés chaque chabbat sur la table du Temple (Lévitique 24:5-9 ; Menaḥot, chapitre 11). | Lévitique 24:5-9, chapitre 11 |
| B | שֻׁלְחַן הַפָּנִים | table du pain de proposition | La table d’or où l’on dispose le pain (Exode 25:23-30). | Exode 25:23-30 |
| B | מְנוֹרָה | chandelier (de sept branches) | Le chandelier d’or du Temple (Exode 25:31-40). | Exode 25:31-40 |
| B | הֲטָבַת הַנֵּרוֹת | entretien des lampes | Chaque matin, le prêtre nettoie et remet de l’huile dans les lampes (Exode 30:7-8 ; Tamid, chapitre 3). | Exode 30:7-8, chapitre 3 |
| B | מִזְבַּח הַזָּהָב | autel d’or (de l’encens) | L’autel où l’on brûle l’encens (Exode 30:1-10). | Exode 30:1-10 |
| B | כִּיּוֹר | bassin (pour se laver les mains et les pieds) | Le bassin d’airain où les prêtres se purifient (Exode 30:18-21). | Exode 30:18-21 |
| B | פַּיִס | tirage au sort (des services du Temple) | On tirait au sort les prêtres chargés des services du jour (Yoma, chapitre 2 ; Tamid, chapitre 1). | chapitre 2, chapitre 1 |
| B | הַר הַבַּיִת | le mont du Temple | L’esplanade, large de cinq cents coudées sur cinq cents (Middot, chapitre 2). | chapitre 2 |
| B | אוּלָם | vestibule (du Temple) | La partie qui précède la salle principale (Middot, chapitre 3). | chapitre 3 |
| B | לִשְׁכָּה | chambre (du Temple) | Une des salles qui entourent le Temple (Middot, chapitres 1 et 2). | chapitres 1 et 2 |
| B | עֶזְרַת נָשִׁים | parvis des femmes | La cour où se rassemblaient les femmes (Middot, chapitre 2). | chapitre 2 |
| B | שַׁעַר נִיקָנוֹר | porte de Nicanor | Une des portes du Temple, entre le parvis des femmes et celui d’Israël (Middot, chapitre 1). | chapitre 1 |
| B | בֶּדֶק הַבַּיִת | réparation du Temple | Les biens consacrés pour entretenir le Temple (2 Rois 12:6). | Rois 12:6 |
| B | עֲרָכִים | évaluations (valeurs fixées pour le Temple) | Les valeurs que la Torah fixe selon l’âge et le sexe de la personne promise (Lévitique 27:2-8). | Lévitique 27:2-8 |
| B | חֲרָמִים | biens voués (au Temple) | Les biens qu’on consacre sans retour (Lévitique 27:28). | Lévitique 27:28 |
| B | שְׂדֵה אֲחֻזָּה | champ de propriété (héritage) | Un champ hérité, qu’on peut consacrer (Lévitique 27:16). | Lévitique 27:16 |
| B | בַּיִת בְּעִיר חוֹמָה | maison d’une ville fortifiée | Le droit de rachat de la maison ne dure qu’une année (Lévitique 25:29-30 ; Arakhin, chapitre 9). | Lévitique 25:29-30, chapitre 9 |
| B | בְּכוֹר בְּהֵמָה | premier-né d’un animal | Le premier-né d’un animal pur est consacré (Exode 13:2 ; Deutéronome 15:19-22). | Exode 13:2, Deutéronome 15:19-22 |
| B | פֶּטֶר רֶחֶם | premier fruit du ventre | Le premier-né de la mère (Exode 13:12). | Exode 13:12 |
| B | פֶּטֶר חֲמוֹר | premier-né de l’ânesse | On le rachète par un agneau, ou on lui brise la nuque (Exode 13:13). | Exode 13:13 |
| B | עֲרִיפָה | nuque brisée (du premier-né de l’âne) | Si le propriétaire ne le rachète pas (Exode 13:13). | Exode 13:13 |
| B | פִּדְיוֹן הַבֵּן | rachat du fils aîné | Le père rachète son premier-né, au prix de cinq sicles, auprès d’un prêtre (Nombres 18:15-16). | Nombres 18:15-16 |
| B | קָנֶה וָוֶשֶׁט | trachée et œsophage | Les deux conduits qu’on tranche pour l’abattage (Houlin, chapitre 1). | chapitre 1 |
| B | טְרֵפָה | animal fatalement atteint | L’animal dont une blessure ou une maladie le condamne : sa chair est interdite (Exode 22:30). | Exode 22:30 |
| B | נְבֵלָה | bête morte non abattue | La chair d’un animal mort sans abattage, interdite à la consommation (Deutéronome 14:21). | Deutéronome 14:21 |
| B | בָּשָׂר בְּחָלָב | viande avec du lait | « Tu ne feras pas cuire le chevreau dans le lait de sa mère » (Exode 23:19 ; 34:26 ; Deutéronome 14:21) ; la Guémara en tire l’interdit de mêler viande et lait (Houlin, chapitre 8). | Exode 23:19, Deutéronome 14:21, chapitre 8 |
| B | גִּיד הַנָּשֶׁה | nerf sciatique | On ne le mange pas (Genèse 32:33 ; Houlin, chapitre 7). | Genèse 32:33, chapitre 7 |
| B | חֵלֶב | graisse (interdite) | La graisse de certains animaux est interdite à manger (Lévitique 7:23). | Lévitique 7:23 |
| B | כִּסּוּי הַדָּם | couverture du sang | On recouvre de terre le sang d’une bête sauvage ou d’un oiseau qu’on a égorgé (Lévitique 17:13 ; Houlin, chapitre 6). | Lévitique 17:13, chapitre 6 |
| B | שִׁלּוּחַ הַקֵּן | renvoi de la mère (de l’oiseau) | On chasse la mère avant de prendre les petits (Deutéronome 22:6-7 ; Houlin, chapitre 12). | Deutéronome 22:6-7, chapitre 12 |
| B | אוֹתוֹ וְאֶת בְּנוֹ | elle et son petit | On n’égorge pas la bête et son petit le même jour (Lévitique 22:28 ; Houlin, chapitre 5). | Lévitique 22:28, chapitre 5 |
| B | זְרוֹעַ לְחָיַיִם וְקֵיבָה | épaule, mâchoires et estomac | Les parts de chaque bête abattue qui reviennent au prêtre (Deutéronome 18:3 ; Houlin, chapitre 10). | Deutéronome 18:3, chapitre 10 |
| B | רֵאשִׁית הַגֵּז | première tonte | La première laine, qu’on donne au prêtre (Deutéronome 18:4 ; Houlin, chapitre 11). | Deutéronome 18:4, chapitre 11 |
| C | קָדָשִׁים | Kodachim (« choses saintes ») | Le cinquième ordre de la Michna : les sacrifices, les offrandes, l’abattage des animaux, les premiers-nés, les évaluations consacrées et la description du Temple. Le Talmud de Babylone commente huit de ses traités ; Middot et Kinnim n’ont pas de Guémara, et Tamid n’en a qu’une partie. |  |
| C | זְבָחִים | Zevaḥim (« sacrifices ») | Le premier traité de l’ordre : les sacrifices d’animaux, leur offrande, ce qui les rend valides ou invalides. |  |
| C | מְנָחוֹת | Menaḥot (« offrandes végétales ») | Les offrandes de farine, d’huile et de vin, le pain de proposition ; le traité traite aussi des tefilin et des tsitsit. |  |
| C | חוּלִּין | Houlin (« choses profanes ») | Les animaux mangés hors du Temple : l’abattage rituel, les interdits de nourriture, la viande et le lait. |  |
| C | בְּכוֹרוֹת | Bekhorot (« premiers-nés ») | Les premiers-nés des animaux et des hommes, leur rachat ; ce traité parle aussi de la dîme du bétail et des défauts qui écartent un prêtre. |  |
| C | כְּרִיתוֹת | Kritout (« retranchements ») | Les fautes qui valent le retranchement du peuple (karet) et les sacrifices qui les réparent ; la Michna ouvre par la liste des trente-six cas. |  |
| C | מִדּוֹת | Middot (« mesures ») | Les dimensions et l’ordonnance du Temple ; un traité sans Guémara. |  |
| C | קִנִּים | Kinnim (« nids ») | Les offrandes d’oiseaux, tourterelles et jeunes pigeons, et leurs mélanges ; un traité sans Guémara. |  |
| C | קָדָשִׁים קַלִּים | sacrifices de rang moindre | Sacrifices dont la chair peut se manger dans toute Jérusalem. |  |
| C | זֶבַח | sacrifice (d’un animal) | Le mot général pour un sacrifice qu’on égorge. |  |
| C | שְׁחִיטָה | abattage (rituel) | Égorger l’animal avec un couteau sans défaut ; c’est le premier service du sacrifice et la condition pour manger de la viande. |  |
| C | קַבָּלָה | recueil du sang | Le prêtre recueille le sang de l’animal dans un vase ; deuxième des quatre services du sang (Zevaḥim). |  |
| C | הוֹלָכָה | transport du sang | Le prêtre porte le sang jusqu’à l’autel ; troisième des quatre services du sang (Zevaḥim). |  |

## Taharot (pureté et impureté)

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | אֲבִי אֲבוֹת הַטֻּמְאָה | père des pères d’impureté (le cadavre) | Selon la Michna, l’impureté d’un mort est la plus forte des sources d’impureté (Kélim 1:4). | Kélim 1:4 |
| A | אָב הַטֻּמְאָה | père d’impureté (source principale) | Une source qui rend impur ce qu’elle touche : par exemple un reptile, une émission séminale, un mort (Kélim 1:1). | Kélim 1:1 |
| A | צָרַעַת | tsaraat (mal de peau de la Torah) | Une atteinte de la peau décrite en Lévitique 13. La Guémara y voit le châtiment de la médisance (Arakhin 15b). | Arakhin 15b, Lévitique 13 |
| A | אַרְבָּעָה מַרְאוֹת נְגָעִים | les quatre aspects de la plaie | La Michna énumère quatre aspects de base, d’où dérivent huit blancs (Négaïm 1:1). | Négaïm 1:1 |
| A | שִׁבְעָה מַשְׁקִין | les sept liquides | La Michna cite la rosée, l’eau, le vin, l’huile, le sang, le lait et le miel (Makhchirin 6:4). | Makhchirin 6:4 |
| A | אַרְבָּעִים סְאָה | quarante séa (volume minimal du bain) | La Michna fixe à quarante séa l’eau d’un bain rituel (Miqvaot 7:1). | Miqvaot 7:1 |
| A | סְפֵק טֻמְאָה | doute d’impureté | La Michna : dans un espace privé, le doute est impur ; dans un espace public, il est pur (Tohorot 6:1). | Tohorot 6:1 |
| A | מְטַמֵּא אֶת הַיָּדַיִם | rend impures les mains | Les livres saints rendent impures les mains qui les touchent (Yadayim 3:5). | Yadayim 3:5 |
| A | מֵת מִצְוָה | mort sans personne pour l’enterrer | Même un prêtre ou un nazir s’en occupe (Nazir 7:1). | Nazir 7:1 |
| B | כֵּלִים | Kélim (« ustensiles ») | Le plus long traité de la Michna : l’impureté des objets, selon leur matière et leur forme. |  |
| B | נְגָעִים | Négaïm (« plaies ») | Les signes de la tsaraat sur la peau, les vêtements et les maisons (Lévitique 13-14). | Lévitique 13-14 |
| B | פָּרָה | Para (la vache rousse) | Le traité de la vache rousse et de l’eau qui purifie du contact d’un mort (Nombres 19). | Nombres 19 |
| B | טְבוּל יוֹם | celui qui s’est immergé dans la journée | Il est encore impur jusqu’au coucher du soleil, bien qu’il se soit immergé (Lévitique 22:6-7) ; c’est aussi le nom d’un traité. | Lévitique 22:6-7 |
| B | טֻמְאַת מֵת | impureté du mort | Celui qui touche un mort est impur sept jours (Nombres 19:11-16). | Nombres 19:11-16 |
| B | טֻמְאַת אֹהֶל | impureté de la tente (le toit commun) | Celui qui est sous le même toit qu’un mort devient impur (Nombres 19:14). | Nombres 19:14 |
| B | צָמִיד פָּתִיל | couvercle scellé (qui préserve de l’impureté) | Un récipient clos d’un couvercle attaché échappe à l’impureté de la tente (Nombres 19:15). | Nombres 19:15 |
| B | שֶׁרֶץ | reptile | Le contact d’un des huit reptiles de la Torah rend impur (Lévitique 11:29-31). | Lévitique 11:29-31 |
| B | מַשָּׂא | fait de porter (une source d’impureté) | Porter une source d’impureté suffit à devenir impur (Lévitique 11:25, 28). | Lévitique 11:25 |
| B | זָב | homme ayant un écoulement | Il est impur et rend impurs ce qu’il touche (Lévitique 15:2). | Lévitique 15:2 |
| B | זָבָה | femme ayant un écoulement (hors règles) | Une femme qui perd du sang en dehors de la période de ses règles (Lévitique 15:25). | Lévitique 15:25 |
| B | מִשְׁכָּב | lit (qui devient impur) | Ce sur quoi le zav couche devient impur (Lévitique 15:4-5). | Lévitique 15:4-5 |
| B | מוֹשָׁב | siège (qui devient impur) | Ce sur quoi le zav s’assied devient impur (Lévitique 15:6). | Lévitique 15:6 |
| B | בַּעַל קֶרִי | homme qui a eu une émission séminale | Il est impur jusqu’au soir et doit se laver (Lévitique 15:16-17). | Lévitique 15:16-17 |
| B | נִדָּה | femme en période de règles | Elle est impure sept jours (Lévitique 15:19) et on ne s’approche pas d’elle (Lévitique 18:19). C’est le nom du seul traité de Taharot que le Talmud de Babylone commente : l’impureté de la femme en période de règles, de l’accouchée et de la perte de sang. | Lévitique 15:19, Lévitique 18:19 |
| B | וֶסֶת | cycle (de la femme) | L’habitude des jours où une femme a ses règles (Nidda, chapitre 1). | chapitre 1 |
| B | כֶּתֶם | tache (de sang suspecte) | Une tache sur un vêtement ou un drap dont on ignore l’origine (Nidda, chapitre 8). | chapitre 8 |
| B | שִׁבְעָה נְקִיִּים | sept jours propres | La période sans écoulement qu’on compte avant l’immersion (Lévitique 15:13, 28). | Lévitique 15:13 |
| B | טֻמְאַת יוֹלֶדֶת | impureté de l’accouchée | Sept jours après la naissance d’un garçon, quatorze après celle d’une fille, puis un temps de sang pur (Lévitique 12:2-5). | Lévitique 12:2-5 |
| B | דְּמֵי טֹהַר | sang de pureté | Les jours qui suivent, pendant lesquels elle reste sans pouvoir toucher aux choses saintes (Lévitique 12:4). | Lévitique 12:4 |
| B | מְצֹרָע | celui qui souffre de tsaraat | Il est impur ; il vit hors du camp jusqu’à sa purification (Lévitique 13:45-46 ; 14). | Lévitique 13:45-46 |
| B | בַּהֶרֶת | tache claire | Un des signes de la tsaraat (Lévitique 13:2). | Lévitique 13:2 |
| B | הֶסְגֵּר | mise en quarantaine | Le prêtre enferme celui qui présente un signe douteux pendant sept jours (Lévitique 13:4). | Lévitique 13:4 |
| B | נִגְעֵי בָתִּים | plaies des maisons | Des taches sur les murs d’une maison, que le prêtre examine (Lévitique 14:33-53). | Lévitique 14:33-53 |
| B | כְּלִי חֶרֶס | ustensile de terre cuite | Il devient impur par ce qui tombe à l’intérieur, et on le brise (Lévitique 11:33). | Lévitique 11:33 |
| B | אֲוִיר כְּלִי חֶרֶס | l’intérieur d’un récipient de terre | La Michna dit qu’un récipient de terre est atteint par l’impureté qui entre dans son intérieur vide, sans qu’on le touche (Kélim, chapitre 2). | chapitre 2 |
| B | כְּלִי עֵץ | ustensile de bois | Un des objets qui contractent l’impureté (Lévitique 11:32). | Lévitique 11:32 |
| B | כְּלֵי מַתָּכוֹת | ustensiles de métal | Les objets de métal qu’on purifie par le feu et par l’eau (Nombres 31:22-23). | Nombres 31:22-23 |
| B | הֶכְשֵׁר | ce qui rend apte (à devenir impur) | Des liquides sur une récolte la rendent capable de contracter l’impureté (Lévitique 11:37-38 ; Makhchirin). | Lévitique 11:37-38 |
| B | מִקְוֶה | bain rituel | Un réservoir d’eau où l’on s’immerge pour se purifier (Lévitique 11:36). | Lévitique 11:36 |
| B | מַעְיָן | source | Une eau vive qui purifie (Lévitique 11:36). | Lévitique 11:36 |
| B | הַזָּאָה | aspersion | On asperge d’eau de la vache rousse celui qui s’est approché d’un mort (Nombres 19:18-19). | Nombres 19:18-19 |
| B | פָּרָה אֲדֻמָּה | vache rousse | Ses cendres, mêlées à l’eau, purifient du contact d’un mort (Nombres 19). | Nombres 19 |
| B | מֵי חַטָּאת | eau de purification | L’eau mêlée aux cendres de la vache rousse (Nombres 19:9). | Nombres 19:9 |
| B | אֵזוֹב | hysope | La plante avec laquelle on asperge l’eau de purification (Nombres 19:18). | Nombres 19:18 |
| B | טָמֵא עַד הָעֶרֶב | impur jusqu’au soir | La durée de l’impureté de beaucoup de contacts : on s’immerge, et il faut attendre la nuit (Lévitique 11:24). | Lévitique 11:24 |
| B | מְחוּסַּר כִּפּוּרִים | celui à qui manque le sacrifice d’expiation | Il s’est immergé, mais ne peut manger les choses saintes avant d’avoir offert son sacrifice (Lévitique 12:6-8). | Lévitique 12:6-8 |
| B | נְטִילַת יָדַיִם | lavage des mains | Verser de l’eau sur les mains avant de manger du pain (Yadayim, chapitre 1). | chapitre 1 |
| B | טֻמְאַת כֹּהֲנִים | impureté des prêtres (le prêtre et les morts) | Le prêtre ne se rend pas impur pour un mort, sauf pour ses proches (Lévitique 21:1-3). | Lévitique 21:1-3 |
| C | טָהֳרוֹת | Taharot (« puretés ») | Le sixième ordre de la Michna : la pureté et l’impureté rituelles. Son traité du même nom règle l’impureté des aliments. Le Talmud de Babylone ne commente que Nidda ; le reste n’existe que dans la Michna et la Tossefta. |  |
| C | אֳהָלוֹת | Ohalot (« tentes ») | L’impureté d’un mort, qui se transmet sous un même toit. |  |
| C | מִקְוָאוֹת | Miqvaot (« bains rituels ») | Les bains rituels : leur eau, leur mesure, leur construction. |  |
| C | מַכְשִׁירִין | Makhchirin (« ce qui rend apte ») | Les liquides qui rendent une récolte capable de contracter l’impureté. |  |
| C | זָבִים | Zavim (« ceux qui ont un écoulement ») | L’impureté de l’homme ayant un écoulement et celle de ce qui le touche. |  |
| C | יָדַיִם | Yadayim (« les mains ») | Le lavage rituel des mains, et l’impureté que causent les livres saints. |  |
| C | עֻקְצִין | Oqtsin (« tiges des fruits ») | La façon dont la queue d’un fruit transmet l’impureté, ou la protège. |  |
| C | טֻמְאָה | impureté (rituelle) | Un état qui empêche d’entrer au Temple ou de manger des aliments saints ; il se transmet par contact, par porter, ou en étant sous le même toit. |  |
| C | טָהֳרָה | pureté (rituelle) | L’état de celui qui peut s’approcher des choses saintes. |  |
| C | וְלַד הַטֻּמְאָה | descendant d’impureté | Ce qui est devenu impur par contact avec un père d’impureté. |  |
| C | רִאשׁוֹן לְטֻמְאָה | premier degré d’impureté | Un objet qui a touché directement un père d’impureté. |  |
| C | שֵׁנִי לְטֻמְאָה | second degré d’impureté | Un objet qui a touché ce qui était au premier degré. |  |
| C | מַגָּע | contact (qui transmet l’impureté) | Toucher une source d’impureté la transmet. |  |
| C | מִדְרָס | ce qui est foulé (par le zav) | Un objet porteur ou foulé par un zav ; c’est la source d’impureté la plus forte parmi les objets. |  |

## Zeraïm (agriculture, dîmes, Terre d'Israël)

| Prio | Mot | Traduction | Remarque | Renvois à vérifier |
|---|---|---|---|---|
| A | פְּרוֹזְבּוּל | prozboul (acte qui sauve les dettes de l’annulation) | Selon la Michna, Hillel l’Ancien l’a institué pour que les gens ne refusent pas de prêter avant la septième année (Chevi’it 10:3-4 ; Guittin 4:3). | Chevi’it 10:3-4, Guittin 4:3 |
| B | שִׁבְעַת הַמִּינִים | les sept espèces | Les productions qui font la gloire du pays : blé, orge, vigne, figuier, grenadier, olivier, miel de dattes (Deutéronome 8:8). | Deutéronome 8:8 |
| B | בִּכּוּרִים | premières récoltes (offertes au Temple) | On apporte à Jérusalem les premiers fruits mûrs d’une des sept espèces (Deutéronome 26:1-11) ; c’est aussi le nom d’un traité. | Deutéronome 26:1-11 |
| B | תְּרוּמָה | prélèvement (pour le prêtre) | La part de la récolte qu’on met de côté pour le prêtre (Nombres 18:8-12) ; c’est aussi le nom d’un traité. | Nombres 18:8-12 |
| B | מַעֲשֵׂר רִאשׁוֹן | première dîme | Un dixième de la récolte, qu’on donne au Lévite (Nombres 18:21). | Nombres 18:21 |
| B | מַעֲשֵׂר שֵׁנִי | seconde dîme | Un second dixième, que le propriétaire mange à Jérusalem (Deutéronome 14:22-26) ; c’est aussi le nom d’un traité. | Deutéronome 14:22-26 |
| B | מַעֲשֵׂר עָנִי | dîme du pauvre | Dans les troisième et sixième années, la seconde dîme est donnée aux pauvres (Deutéronome 14:28-29). | Deutéronome 14:28-29 |
| B | תְּרוּמַת מַעֲשֵׂר | prélèvement sur la dîme | Le Lévite prélève un dixième de la dîme qu’il a reçue, pour le prêtre (Nombres 18:26). | Nombres 18:26 |
| B | חַלָּה | part de pâte (pour le prêtre) | La part de pâte qu’on met de côté (Nombres 15:18-21) ; c’est aussi le nom d’un traité. | Nombres 15:18-21 |
| B | מַתְּנוֹת כְּהֻנָּה | dons du prêtre | Les parts de nourriture que la Torah assigne aux prêtres (Nombres 18). | Nombres 18 |
| B | פֵּאָה | coin du champ (laissé aux pauvres) | On ne moissonne pas le coin du champ (Lévitique 19:9) ; c’est aussi le nom d’un traité. | Lévitique 19:9 |
| B | לֶקֶט | épis tombés | Les épis tombés pendant la moisson, laissés aux pauvres (Lévitique 19:9). | Lévitique 19:9 |
| B | שִׁכְחָה | gerbe oubliée | La gerbe oubliée dans le champ, laissée aux pauvres (Deutéronome 24:19). | Deutéronome 24:19 |
| B | עוֹלֵלוֹת | grappillons | Les grappes incomplètes de la vigne, laissées aux pauvres (Lévitique 19:10). | Lévitique 19:10 |
| B | פֶּרֶט | grains tombés de la vigne | Les grains tombés pendant la vendange, laissés aux pauvres (Lévitique 19:10). | Lévitique 19:10 |
| B | הַגֵּר לַיָּתוֹם וְלָאַלְמָנָה | à l’étranger, à l’orphelin et à la veuve | Les bénéficiaires des dons du champ : le verset les désigne ensemble (Deutéronome 24:19-21). | Deutéronome 24:19-21 |
| B | עָרְלָה | fruits des trois premières années (interdits) | Les fruits d’un arbre pendant ses trois premières années sont interdits (Lévitique 19:23) ; c’est aussi le nom d’un traité. | Lévitique 19:23 |
| B | רְבָעִי | fruits de la quatrième année | Les fruits de la quatrième année sont consacrés (Lévitique 19:24). | Lévitique 19:24 |
| B | כִּלְאַיִם | mélanges interdits | On ne sème pas deux espèces ensemble, on n’attelle pas deux animaux différents (Lévitique 19:19 ; Deutéronome 22:9-11) ; c’est aussi le nom d’un traité. | Lévitique 19:19, Deutéronome 22:9-11 |
| B | שַׁעַטְנֵז | mélange de laine et de lin | On ne porte pas de vêtement mêlé de laine et de lin (Deutéronome 22:11). | Deutéronome 22:11 |
| B | שְׁבִיעִית | septième année | L’année où la terre se repose (Lévitique 25:1-7) ; c’est aussi le nom d’un traité. | Lévitique 25:1-7 |
| B | שְׁמִטַּת כְּסָפִים | annulation des dettes | À la fin de la septième année, on lâche les dettes (Deutéronome 15:1-2). | Deutéronome 15:1-2 |
| B | עֹמֶר | omer (gerbe offerte) | La première gerbe d’orge qu’on offre (Lévitique 23:10-14) ; le mot dit aussi une gerbe (Deutéronome 24:19). | Lévitique 23:10-14, Deutéronome 24:19 |
| B | סְפִירַת הָעֹמֶר | le compte de l’omer | On compte sept semaines pleines à partir de l’omer jusqu’à Chavouot (Lévitique 23:15). | Lévitique 23:15 |
| B | חָדָשׁ | nouvelle récolte (de céréales) | Le grain nouveau est interdit jusqu’à l’offrande de l’omer (Lévitique 23:14). | Lévitique 23:14 |
| B | חַג הַשָּׁבוּעוֹת | fête des semaines (Chavouot) | La fête de la moisson du blé, sept semaines après la Pâque (Exode 34:22). | Exode 34:22 |
| B | שְׁתֵּי הַלֶּחֶם | les deux pains | Les deux pains qu’on offre à Chavouot (Lévitique 23:17). | Lévitique 23:17 |
| B | עֲרוּגָה | planche de jardin | Un carré de jardin où l’on sème ; la Michna y règle les mélanges (Kilayim, chapitre 3). | chapitre 3 |
| B | תִּירוֹשׁ | vin nouveau | Le jus de raisin avant qu’il ne fermente ; avec דָּגָן et יִצְהָר, la récolte soumise à la dîme (Deutéronome 14:23). | Deutéronome 14:23 |
| B | קָמָה | blé sur pied | Le blé qui n’est pas encore moissonné (Deutéronome 23:26). | Deutéronome 23:26 |
| B | גָּדִישׁ | meule de gerbes | Un tas de gerbes qu’on a rassemblées (Exode 22:5). | Exode 22:5 |
| B | זָר | non-prêtre | Dans les lois de la trouma : celui qui n’est pas prêtre (Lévitique 22:10). | Lévitique 22:10 |
| B | וִדּוּי מַעֲשֵׂר | déclaration de la dîme | La déclaration qu’on faisait après avoir donné toutes les dîmes (Deutéronome 26:13-15). | Deutéronome 26:13-15 |
| C | זְרָעִים | Zeraïm (« semences ») | Le premier des six ordres de la Michna : lois de l’agriculture, des dîmes, des dons aux prêtres et aux pauvres, et de la Terre d’Israël. Berakhot, sur les prières, y figure aussi. Le Talmud de Babylone ne commente que ce traité-là ; les autres sont commentés dans le Talmud de Jérusalem. |  |
| C | אֶרֶץ יִשְׂרָאֵל | la Terre d’Israël | Le pays où s’appliquent en plein les lois agricoles de ce thème. |  |
| C | חוּצָה לָאָרֶץ | hors de la Terre (la diaspora) | Le pays hors d’Israël, où beaucoup de ces lois ne s’appliquent pas ou s’appliquent moins. |  |
| C | גָּלִיל | la Galilée | La région du nord du pays, citée dans la Michna. |  |
| C | יְהוּדָה | la Judée | La région du sud du pays autour de Jérusalem. |  |
| C | יַרְדֵּן | le Jourdain | Le fleuve qui borde l’est du pays. |  |
| C | טֶבֶל | récolte non encore prélevée | Un produit dont on n’a pas encore ôté les parts sacrées : il est interdit à la consommation. |  |
| C | הַפְרָשָׁה | le fait de mettre à part (les prélèvements) | Séparer la part due avant de consommer le reste. |  |
| C | דְּמַאי | produit douteux | Un produit dont on ignore si les dîmes ont été séparées ; c’est aussi le nom d’un traité. |  |
| C | מַתְּנוֹת עֲנִיִּים | dons aux pauvres | Les parts de récolte qui reviennent aux pauvres : coin, épis tombés, gerbe oubliée, grappillons, grains tombés. |  |
| C | שְׂדֵה בַּעַל | champ qui boit l’eau de pluie (sans arrosage) | Par opposition au champ qu’on arrose : la Michna traite de façon différente les deux champs. |  |
| C | זֶרַע | semence | Ce qu’on sème ; le mot dit aussi la descendance. |  |
| C | שָׂדֶה | champ | La terre cultivée. |  |
| C | כֶּרֶם | vigne | Un champ de vigne. |  |
| C | גִּנָּה | jardin | Un jardin potager. |  |
| C | גֶּפֶן | vigne (la plante) | Le cep de vigne. |  |
| C | זַיִת | olivier | L’arbre et son fruit. |  |
| C | תְּאֵנָה | figuier | L’arbre et son fruit. |  |
| C | רִמּוֹן | grenadier | L’arbre et son fruit. |  |
| C | שִׁקְמָה | sycomore | Un arbre à fruit, dont le bois sert à construire. |  |
| C | דָּגָן | céréale | Le grain des champs. |  |
| C | יִצְהָר | huile fraîche | L’huile d’olive sortant du pressoir. |  |
| C | תְּבוּאָה | récolte | Les céréales qu’on moissonne. |  |
| C | יָרָק | légume | Ce qui pousse vert dans le jardin. |  |
| C | קִטְנִית | légumineuse | Les pois, les lentilles et les haricots. |  |
| C | אֲלֻמָּה | gerbe | Un faisceau d’épis moissonnés. |  |
| C | חָרִישׁ | labour | Le travail de la charrue. |  |
| C | קָצִיר | moisson | La coupe des céréales. |  |
| C | בָּצִיר | vendange | La cueillette du raisin. |  |
| C | בּוֹצֵר | vendangeur | Celui qui cueille le raisin. |  |
| C | קוֹטֵף | cueilleur | Celui qui cueille les fruits. |  |
| C | זוֹמֵר | celui qui taille la vigne | Celui qui émonde la vigne. |  |
| C | מְנַכֵּשׁ | celui qui sarcle | Celui qui arrache les mauvaises herbes. |  |
| C | הַשְׁקָאָה | arrosage | L’irrigation du champ. |  |
| C | גֹּרֶן | aire de battage | Le lieu où l’on bat les céréales. |  |
| C | יֶקֶב | cuve du pressoir | La cuve où coule le jus de la vendange. |  |
| C | גַּת | pressoir à vin | Le lieu où l’on foule le raisin. |  |
| C | בֵּית הַבַּד | pressoir à huile | Le lieu où l’on presse les olives. |  |
| C | מַחֲרֵשָׁה | charrue | L’instrument du labour. |  |
| C | עֹל | joug | Ce qui attelle les bœufs à la charrue. |  |
| C | צֶמֶד | paire (de bœufs) | Deux bêtes attelées ensemble. |  |
| C | מַגָּל | faucille | L’instrument de la moisson. |  |
| C | מַעְדֵּר | houe | L’outil qui sert à biner la terre. |  |
| C | לֵוִי | Lévite | Le descendant de la tribu de Lévi, qui reçoit la première dîme. |  |
| C | עָנִי | pauvre | Celui qui a droit aux dons du champ. |  |
| C | הֶקְדֵּשׁ | bien consacré (au Temple) | Un bien mis à part pour le Temple ; on ne l’utilise pas pour soi. |  |

