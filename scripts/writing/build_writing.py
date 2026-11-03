#!/usr/bin/env python3
"""Génère assets/geo/writing.json (l'Atlas des écritures) : SOURCE des données, à modifier ici puis relancer (python3 scripts/writing/build_writing.py).
Les pays viennent des identifiants de countries-facts.json. Ensuite : python3 scripts/writing/build_fonts.py <dossier> pour les polices."""
import json, sys, unicodedata

import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')) + '/'
facts = json.load(open(ROOT + 'assets/geo/countries-facts.json'))['countries']
by_cont = lambda *c: [x['id'] for x in facts if x['cont'] in c]

# --- listes de pays ----------------------------------------------------------------------------------
CYR = ['RUS', 'UKR', 'BLR', 'BGR', 'SRB', 'MKD', 'KAZ', 'KGZ', 'TJK', 'MNG']
ARAB = ['SAU', 'YEM', 'OMN', 'ARE', 'QAT', 'BHR', 'KWT', 'IRQ', 'SYR', 'JOR', 'LBN', 'PSX', 'EGY', 'LBY', 'TUN', 'DZA', 'MAR', 'SAH',
        'SDN', 'MRT', 'DJI', 'COM', 'TCD', 'ERI', 'IRN', 'AFG', 'PAK']
OTHER_EUROPE = set(CYR) | {'GRC', 'CYP'}
LATIN = [c for c in by_cont('Europe') if c not in OTHER_EUROPE] \
    + [c for c in by_cont('Afrique') if c not in ARAB and c not in ('ETH', 'ERI')] \
    + by_cont('Amérique du Nord', 'Amérique du Sud', 'Océanie') \
    + ['TUR', 'VNM', 'IDN', 'MYS', 'BRN', 'PHL', 'TLS', 'SGP', 'AZE', 'UZB', 'TKM']

# --- textes -----------------------------------------------------------------------------------------
UDHR_FR = 'Tous les êtres humains naissent libres et égaux en dignité et en droits.'
UDHR_TITLE = 'udhr'   # le début de l'article 1er de la Déclaration universelle des droits de l'homme (1948)

def phoen(s):  # translittération consonantique -> bloc Phénicien (U+10900)
    m = {'ʾ': 'ALF', 'b': 'BET', 'g': 'GAML', 'd': 'DELT', 'h': 'HE', 'w': 'WAU', 'z': 'ZAI', 'ḥ': 'HET', 'ṭ': 'TET', 'y': 'YOD', 'k': 'KAF',
         'l': 'LAMD', 'm': 'MEM', 'n': 'NUN', 's': 'SEMK', 'ʿ': 'AIN', 'p': 'PE', 'ṣ': 'SADE', 'q': 'QOF', 'r': 'ROSH', 'š': 'SHIN', 't': 'TAU', 'ṯ': 'TAU'}
    return ''.join(unicodedata.lookup('PHOENICIAN LETTER ' + m[ch]) if ch in m else ch for ch in s)

def runes(s):
    return ''.join(RUNE.get(ch, ch) for ch in s)

RUNE = {'e': 'ᛖ', 'k': 'ᚲ', 'h': 'ᚺ', 'l': 'ᛚ', 'w': 'ᚹ', 'a': 'ᚨ', 'g': 'ᚷ', 's': 'ᛊ', 't': 'ᛏ', 'i': 'ᛁ', 'R': 'ᛉ', 'o': 'ᛟ', 'j': 'ᛃ', 'r': 'ᚱ', 'n': 'ᚾ', 'd': 'ᛞ'}

def hiero(*codes):
    return ''.join(unicodedata.lookup('EGYPTIAN HIEROGLYPH ' + c) for c in codes)

def lb(*syll):
    out = ''
    for sy in syll:
        found = [chr(c) for c in range(0x10000, 0x10080) if unicodedata.name(chr(c), '').startswith('LINEAR B SYLLABLE ') and unicodedata.name(chr(c)).endswith(' ' + sy.upper())]
        assert len(found) == 1, (sy, found)
        out += found[0]
    return out

def cun(*names):
    return ''.join(unicodedata.lookup('CUNEIFORM SIGN ' + n) for n in names)

# --- les écritures -----------------------------------------------------------------------------------
# rings : [lon, lat] ; les contours dessinés à la main sont approximatifs et peuvent déborder sur la mer (masque de mer à l'affichage).
S = []
def add(**kw): S.append(kw)

add(id='latin', name='Alphabet latin', type='Alphabet', from_=-700, approx=True, status='Actif', origin=[12.5, 41.9], originName='Rome',
    aka=['latin', 'romain'], family='Descend de l\'alphabet grec (par l\'étrusque).',
    langs='français, espagnol, anglais, allemand, portugais, vietnamien, turc, indonésien, swahili…',
    where='Europe de l\'Ouest, du Centre et du Nord, Amériques, Océanie, Afrique subsaharienne, Turquie, Viêt Nam, Indonésie, Philippines',
    countries=LATIN, zones=[],
    text='Tất cả mọi người sinh ra đều được tự do và bình đẳng về nhân phẩm và quyền.', lang='vi', dir='ltr', kind=UDHR_TITLE,
    translit='', textNote='Texte en vietnamien : cette langue ajoute des accents au latin, sans changer ses lettres de base.',
    description='L\'écriture la plus répandue du monde. Née à Rome des alphabets étrusque et grec, elle s\'étend avec l\'Empire romain puis avec l\'Église latine, '
                'et, bien plus tard, avec la colonisation, l\'imprimerie et l\'alphabétisation. Elle sert aujourd\'hui à écrire des centaines de langues, '
                'parfois avec des lettres modifiées (accents, cédille, ñ…). Des langues d\'abord écrites autrement l\'ont adoptée : le turc en 1928, le vietnamien au XVIIe siècle (alphabet quốc ngữ), l\'azéri et l\'ouzbek après 1991.')

add(id='grec', name='Alphabet grec', type='Alphabet', from_=-800, approx=True, status='Actif', origin=[23.8, 38.4], originName='Érétrie (Eubée)',
    aka=['grecque', 'hellénique'], family='Dérive de l\'alphabet phénicien ; premier à noter les voyelles.',
    langs='grec moderne', where='Grèce, Chypre', countries=['GRC', 'CYP'], zones=[],
    text='Όλοι οι άνθρωποι γεννιούνται ελεύθεροι και ίσοι στην αξιοπρέπεια και τα δικαιώματα.', lang='el', dir='ltr', kind=UDHR_TITLE,
    translit='Óloi oi ánthropoi gennioúntai eléftheroi kai ísoi stin axioprépeia kai ta dikaiómata.',
    description='Les Grecs empruntent l\'alphabet phénicien vers le VIIIe siècle av. J.-C. et transforment des signes de consonnes inutiles en voyelles : c\'est le premier '
                'véritable alphabet, au sens où chaque son, consonne ou voyelle, a sa lettre. Il donne naissance au latin, au cyrillique, au copte et à l\'arménien (par influence). '
                'Les noms de ses lettres (alpha, bêta) ont donné le mot « alphabet ».')

add(id='cyrillique', name='Alphabet cyrillique', type='Alphabet', from_=890, approx=True, status='Actif', origin=[26.8, 43.2], originName='Preslav (Bulgarie)',
    aka=['russe'], family='Adapté de l\'alphabet grec, dans l\'entourage de Cyrille et Méthode.',
    langs='russe, ukrainien, biélorusse, bulgare, serbe, macédonien, kazakh, kirghiz, mongol…',
    where='Russie, Ukraine, Biélorussie, Bulgarie, Serbie, Macédoine du Nord, Asie centrale, Mongolie',
    countries=CYR, zones=[],
    text='Все люди рождаются свободными и равными в своём достоинстве и правах.', lang='ru', dir='ltr', kind=UDHR_TITLE,
    translit='Vse lyudi rozhdayutsya svobodnymi i ravnymi v svoyom dostoinstve i pravakh.',
    description='Créé à la fin du IXe siècle dans le premier royaume bulgare, d\'après l\'onciale grecque, par des disciples de Cyrille et Méthode. Il accompagne la '
                'christianisation des Slaves orthodoxes, puis la Russie impériale et soviétique, qui l\'impose à de nombreuses langues non slaves d\'Asie centrale. '
                'Plusieurs de ces langues sont depuis revenues au latin (moldave, ouzbek, azéri, turkmène).')

add(id='armenien', name='Alphabet arménien', type='Alphabet', from_=405, approx=False, status='Actif', origin=[44.3, 40.2], originName='Vagharshapat (Arménie)',
    aka=['arménienne'], family='Création originale de Mesrop Machtots.', langs='arménien', where='Arménie, diaspora arménienne',
    countries=['ARM'], zones=[],
    text='Բոլոր մարդիկ ծնվում են ազատ ու հավասար իրենց արժանապատվությամբ և իրավունքներով։', lang='hy', dir='ltr', kind=UDHR_TITLE,
    translit='Bolor mardik tsnvum en azat u havasar irents arzhanapatvutyamb yev iravunk’nerov.',
    description='Inventé en 405 par le moine Mesrop Machtots à la demande du catholicos Sahak, pour traduire la Bible en arménien. L\'alphabet compte alors 36 lettres, deux de plus '
                'sont ajoutées au Moyen Âge. Il est resté presque inchangé depuis.')

add(id='georgien', name='Alphabet géorgien', type='Alphabet', from_=430, approx=True, status='Actif', origin=[44.7, 41.8], originName='Mtskheta (Géorgie)',
    aka=['géorgienne', 'mkhédrouli'], family='Origine discutée ; il existe trois formes successives (asomtavruli, nuskhuri, mkhedruli).', langs='géorgien',
    where='Géorgie', countries=['GEO'], zones=[],
    text='ყველა ადამიანი იბადება თავისუფალი და თანასწორი თავისი ღირსებითა და უფლებებით.', lang='ka', dir='ltr', kind=UDHR_TITLE,
    translit='Q’vela adamiani ibadeba tavisupali da tanasts’ori tavisi ghirsebita da uplebebit.',
    description='Les plus anciennes inscriptions géorgiennes datent du Ve siècle. L\'écriture a connu trois formes : l\'asomtavruli (majuscules arrondies), le nuskhuri '
                'et le mkhedruli, la forme civile d\'aujourd\'hui, qui n\'a pas de majuscules. Elle est classée par l\'UNESCO parmi les patrimoines immatériels.')

add(id='hangeul', name='Hangeul (écriture coréenne)', type='Alphabet', from_=1443, approx=False, status='Actif', origin=[126.98, 37.57], originName='Séoul',
    aka=['coréen', 'hangul', 'choson'], family='Création originale, voulue par un roi.', langs='coréen', where='Corée du Sud, Corée du Nord',
    countries=['KOR', 'PRK'], zones=[],
    text='모든 인간은 태어날 때부터 자유로우며 그 존엄과 권리에 있어 평등하다.', lang='ko', dir='ltr', kind=UDHR_TITLE,
    translit='Modeun ingan-eun taeeonal ttaebuteo jayuroumyeo geu joneomgwa gwolie isseo pyeongdeunghada.',
    description='Mis au point en 1443 et promulgué en 1446 par le roi Sejong, avec des savants de la cour, pour que le peuple apprenne à lire sans maîtriser les caractères chinois. '
                'Les lettres reproduisent la forme de la bouche et de la langue ; elles se regroupent en blocs de syllabes. C\'est l\'un des rares systèmes dont on connaît à la fois la date, l\'auteur et le principe.')

add(id='arabe', name='Alphabet arabe', type='Abjad', from_=512, approx=True, status='Actif', origin=[37.0, 28.0], originName='Nord de l\'Arabie (Hedjaz)',
    aka=['arabe', 'persan', 'ourdou', 'jawi'], family='Dérive de l\'écriture nabatéenne, elle-même issue de l\'araméen.',
    langs='arabe, persan, ourdou, pachto, kurde (sorani), ouïghour…', where='Monde arabe (Maroc, Algérie, Égypte, Arabie saoudite, Irak…), Iran, Afghanistan, Pakistan',
    countries=ARAB, zones=[],
    text='يولد جميع الناس أحراراً متساوين في الكرامة والحقوق.', lang='ar', dir='rtl', kind=UDHR_TITLE,
    translit='Yūladu jamīʿu n-nāsi aḥrāran mutasāwīna fī l-karāmati wa-l-ḥuqūq.',
    description='Elle s\'écrit de droite à gauche, ses lettres changent de forme selon leur place dans le mot, et les voyelles brèves ne sont notées que dans le Coran et les textes '
                'pédagogiques. Les plus anciens textes datés remontent au VIe siècle ; avec l\'islam, elle se répand de l\'Atlantique à l\'Asie centrale. On l\'adapte au persan, au turc ottoman, '
                'à l\'ourdou, au malais (jawi) et au swahili, en ajoutant des lettres. Le turc l\'abandonne en 1928.')

add(id='hebreu', name='Alphabet hébraïque', type='Abjad', from_=-500, approx=True, status='Actif', origin=[35.2, 31.8], originName='Jérusalem',
    aka=['hébreu', 'carré', 'ashourit'], family='Écriture « carrée », issue de l\'araméen ; le paléo-hébreu, plus ancien (vers -1000), descend du phénicien.',
    langs='hébreu, yiddish, judéo-espagnol, judéo-arabe', where='Israël, communautés juives du monde',
    countries=['ISR'], zones=[],
    text='כל בני האדם נולדו בני חורין ושווים בערכם ובזכויותיהם.', lang='he', dir='rtl', kind=UDHR_TITLE,
    translit='Kol bnei ha-adam nolad’u bnei ḥorin ve-shavim be-erkam uv-zkhuyoteihem.',
    description='Vingt-deux lettres, toutes des consonnes ; les voyelles se marquent, si besoin, par des points (niqqoud) créés par les massorètes au Moyen Âge. '
                'Après l\'exil à Babylone, les Juifs adoptent l\'écriture araméenne, qui devient l\'écriture « carrée » d\'aujourd\'hui ; l\'ancienne écriture ne survit que chez les Samaritains. '
                'Il sert aussi à écrire le yiddish et le judéo-espagnol.')

add(id='syriaque', name='Alphabet syriaque', type='Abjad', from_=6, approx=False, status='Actif', origin=[38.8, 37.2], originName='Édesse (Urfa)',
    aka=['syriaque', 'araméen', 'estranghélo'], family='Dérive de l\'araméen.', langs='syriaque (liturgie), néo-araméen',
    where='Haute-Mésopotamie, Kerala (liturgie), diaspora', countries=[], zones=[('Haute-Mésopotamie', [[38.0, 37.5], [42.0, 37.9], [44.5, 37.3], [43.5, 35.5], [41.0, 35.5], [38.5, 36.0]])],
    text=u'ܣܘܪܝܝܐ · ܫܠܡܐ', lang='syr', dir='rtl', kind='mots',
    translit='Sūryāyā · Shlāmā', meaning='« syriaque » · « paix »',
    description='La plus ancienne inscription datée est de l\'an 6, près d\'Édesse. Langue et écriture des chrétiens d\'Orient, elle a porté une grande littérature, des traductions du grec à l\'arabe '
                'et une tradition savante. Elle s\'écrit de droite à gauche, en trois formes (estranghélo, serto, madnhaya). Les Syriaques ont aussi transmis leur écriture à l\'ouest (serto) et à l\'est (Mongolie, Chine, avec l\'écriture sogdienne).')

add(id='devanagari', name='Devanagari', type='Abugida', from_=700, approx=True, status='Actif', origin=[83.0, 25.3], originName='Varanasi',
    aka=['hindi', 'sanskrit', 'marathi', 'népali', 'nagari'], family='Descend de la brahmi (via la nagari), comme presque toutes les écritures de l\'Inde.',
    langs='hindi, sanskrit, marathi, népalais, konkani, maïthili', where='Nord de l\'Inde, Népal',
    countries=['NPL'], zones=[('Ceinture hindi', [[71.5, 24.2], [75.5, 30.5], [80.0, 31.0], [84.0, 28.0], [88.0, 26.5], [87.0, 23.0], [82.0, 21.0], [76.0, 21.5]])],
    text='सभी मनुष्यों को गौरव और अधिकारों के मामले में जन्मजात स्वतन्त्रता और समानता प्राप्त है।', lang='hi', dir='ltr', kind=UDHR_TITLE,
    translit='Sabhī manuṣyoṃ ko gaurav aur adhikāroṃ ke māmale meṃ janmajāta svatantratā aur samānatā prāpta hai.',
    description='Un abugida : chaque consonne porte une voyelle « a » implicite, que des signes ajoutés autour de la lettre modifient. Elle se reconnaît à sa barre horizontale. '
                'La forme nagari apparaît vers le VIIIe siècle, la forme actuelle vers l\'an 1000. Elle note le sanskrit, et plus de 120 langues, dont le hindi, première langue d\'Inde.')

add(id='bengali', name='Écriture bengalie', type='Abugida', from_=1000, approx=True, status='Actif', origin=[90.4, 23.8], originName='Bengale (Dacca)',
    aka=['bengali', 'bangla', 'assamais'], family='Descend de la brahmi, par la branche orientale.', langs='bengali, assamais, manipuri',
    where='Bangladesh, Bengale-Occidental (Inde), Assam (Inde)', countries=['BGD'], zones=[('Bengale-Occidental', [[86.5, 26.4], [89.8, 26.6], [89.0, 24.4], [88.0, 21.7], [86.8, 22.0]])],
    text='সমস্ত মানুষ স্বাধীনভাবে সমান মর্যাদা এবং অধিকার নিয়ে জন্মগ্রহণ করে।', lang='bn', dir='ltr', kind=UDHR_TITLE,
    translit='Samasta mānuṣ svādhīnabhābe samān maryādā ebaṁ adhikār niye janmagrahaṇ kare.',
    description='Elle s\'est séparée de la nagari vers le XIe siècle. Le bengali est la langue de Rabindranath Tagore, premier prix Nobel de littérature non européen (1913). '
                'Le 21 février, jour du mouvement de la langue de 1952 au Pakistan oriental, est la Journée internationale de la langue maternelle (UNESCO).')

add(id='gurmukhi', name='Gurmukhi', type='Abugida', from_=1540, approx=True, status='Actif', origin=[75.0, 31.2], originName='Khadur Sahib (Pendjab)',
    aka=['pendjabi', 'panjabi', 'sikh'], family='Standardisée par Guru Angad à partir de scripts plus anciens (lande).', langs='pendjabi (Inde)',
    where='Pendjab (Inde)', countries=[], zones=[('Pendjab indien', [[73.9, 32.5], [76.9, 32.5], [76.5, 29.6], [74.0, 29.8]])],
    text='ਪੰਜਾਬੀ · ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ', lang='pa', dir='ltr', kind='mots', translit='Pañjābī · Sat srī akāl', meaning='« pendjabi » · formule de salutation sikhe',
    description='Son nom signifie « de la bouche du Gourou ». Elle est standardisée au XVIe siècle par Guru Angad, deuxième gourou des Sikhs, et sert à écrire le Guru Granth Sahib, le livre saint. '
                'Au Pakistan, le pendjabi s\'écrit en revanche avec l\'écriture arabe (shahmukhi).')

add(id='tamoul', name='Écriture tamoule', type='Abugida', from_=-300, approx=True, status='Actif', origin=[78.1, 9.9], originName='Madurai',
    aka=['tamoul', 'tamil'], family='Descend de la brahmi tamoule (ou tamili).', langs='tamoul', where='Tamil Nadu (Inde), nord du Sri Lanka, Singapour, diaspora',
    countries=[], zones=[('Tamil Nadu', [[76.2, 13.5], [80.3, 13.6], [80.3, 10.3], [78.2, 8.1], [77.3, 8.1], [76.2, 10.3]]), ('Jaffna', [[79.7, 9.95], [80.4, 9.95], [80.4, 9.1], [79.7, 9.2]])],
    text='தமிழ் · வணக்கம்', lang='ta', dir='ltr', kind='mots', translit='Tamiḻ · Vaṇakkam', meaning='« tamoul » · « bonjour »',
    description='Le tamoul est l\'une des plus anciennes langues littéraires vivantes. Les premières inscriptions, en brahmi tamoule, sont datées de la fin du IIIe siècle av. J.-C. '
                'Ses lettres arrondies s\'expliquent, dit-on, par l\'écriture sur feuilles de palmier, que des traits droits auraient déchirées. Langue officielle en Inde, à Singapour et au Sri Lanka.')

add(id='telugu', name='Écriture télougou', type='Abugida', from_=630, approx=True, status='Actif', origin=[80.4, 16.6], originName='Amaravati',
    aka=['télougou', 'telugu'], family='Descend de la brahmi (branche kannada-télougou).', langs='télougou', where='Andhra Pradesh et Telangana (Inde)',
    countries=[], zones=[('Andhra Pradesh et Telangana', [[77.0, 19.5], [81.5, 19.7], [84.5, 18.8], [80.2, 13.7], [77.8, 13.7], [77.0, 16.0]])],
    text='తెలుగు · నమస్కారం', lang='te', dir='ltr', kind='mots', translit='Telugu · Namaskāraṁ', meaning='« télougou » · « salutation »',
    description='Écriture très arrondie, proche du kannada avec laquelle elle forme un seul ensemble jusqu\'au XIIIe siècle. Le télougou est la langue de plus de 80 millions de personnes.')

add(id='gujarati', name='Écriture gujarati', type='Abugida', from_=1592, approx=True, status='Actif', origin=[72.6, 23.0], originName='Ahmedabad',
    aka=['gujarati', 'goudjarati'], family='Dérive du devanagari, dont elle a perdu la barre horizontale.', langs='gujarati',
    where='Gujarat (Inde), diaspora gujarati', countries=[], zones=[('Gujarat', [[68.2, 23.5], [71.0, 24.7], [73.5, 24.2], [74.2, 21.0], [72.9, 20.0], [72.6, 21.5], [70.0, 20.7], [68.5, 22.2]])],
    text='ગુજરાતી · નમસ્તે', lang='gu', dir='ltr', kind='mots', translit='Gujarātī · Namaste', meaning='« gujarati » · « bonjour »',
    description='Elle se reconnaît à l\'absence de barre horizontale, qui la distingue du devanagari dont elle est issue. Le plus ancien document connu écrit en gujarati date de la fin du XVIe siècle ; les marchands gujaratis l\'ont diffusée de l\'Afrique de l\'Est à l\'Asie du Sud-Est. Le Mahatma Gandhi écrivait en gujarati.')

add(id='kannada', name='Écriture kannada', type='Abugida', from_=450, approx=True, status='Actif', origin=[75.9, 13.3], originName='Halmidi (Karnataka)',
    aka=['kannada', 'canara'], family='Descend de la brahmi (branche kannada-télougou).', langs='kannada, tulu, kodava',
    where='Karnataka (Inde)', countries=[], zones=[('Karnataka', [[74.1, 15.5], [74.8, 18.4], [77.5, 18.1], [78.5, 15.8], [78.0, 12.0], [77.2, 11.6], [75.6, 11.8], [74.3, 13.7]])],
    text='ಕನ್ನಡ · ನಮಸ್ಕಾರ', lang='kn', dir='ltr', kind='mots', translit='Kannaḍa · Namaskāra', meaning='« kannada » · « bonjour »',
    description='L\'inscription de Halmidi, vers l\'an 450, est le plus ancien texte en kannada. L\'écriture, aux lettres très arrondies, est proche de celle du télougou avec laquelle elle forme un seul ensemble jusqu\'au XIIIe siècle.')

add(id='malayalam', name='Écriture malayalam', type='Abugida', from_=830, approx=True, status='Actif', origin=[76.6, 8.9], originName='Kollam (Kerala)',
    aka=['malayalam', 'malayalâm'], family='Dérive de l\'écriture grantha et du vatteluttu, venus du sud de l\'Inde.', langs='malayalam',
    where='Kerala (Inde)', countries=[], zones=[('Kerala', [[75.0, 12.6], [75.6, 12.4], [77.3, 9.0], [77.2, 8.3], [76.6, 8.1], [75.2, 11.0]])],
    text='മലയാളം · നമസ്കാരം', lang='ml', dir='ltr', kind='mots', translit='Malayāḷaṁ · Namaskāraṁ', meaning='« malayalam » · « bonjour »',
    description='Ses lettres très rondes comptent parmi les plus complexes des écritures indiennes : il faut plus de 500 signes, avec les ligatures, pour tout écrire. Une réforme de l\'imprimerie, dans les années 1970, a simplifié l\'usage des ligatures. Le Kerala est l\'État de l\'Inde où l\'on sait le plus lire.')

add(id='cingalais', name='Écriture cingalaise', type='Abugida', from_=800, approx=True, status='Actif', origin=[80.4, 8.35], originName='Anuradhapura',
    aka=['cingalais', 'sinhala', 'singhalais'], family='Descend de la brahmi, venue d\'Inde avec le bouddhisme.', langs='cingalais',
    where='Sri Lanka (sud et ouest)', countries=[], zones=[('Sud et centre du Sri Lanka', [[79.6, 9.0], [80.9, 9.0], [81.9, 8.0], [81.9, 6.8], [81.2, 6.0], [80.0, 5.9], [79.7, 7.5]])],
    text='සිංහල · ආයුබෝවන්', lang='si', dir='ltr', kind='mots', translit='Siṁhala · Āyubōvan', meaning='« cingalais » · « bonjour » (littéralement : « longue vie »)',
    description='Ses lettres rondes, sans angle, s\'expliquent par l\'écriture sur feuilles de palmier. Elle sert à écrire le cingalais, langue de près de trois Sri-Lankais sur quatre, et le pali des textes bouddhiques de l\'île.')

add(id='thai', name='Écriture thaïe', type='Abugida', from_=1283, approx=False, status='Actif', origin=[99.8, 17.0], originName='Sukhothaï',
    aka=['thaï', 'siamois'], family='Dérive de l\'écriture khmère, elle-même brahmique.', langs='thaï', where='Thaïlande',
    countries=['THA'], zones=[],
    text='ภาษาไทย · สวัสดี', lang='th', dir='ltr', kind='mots', translit='Phāsā Thai · Sawatdī', meaning='« langue thaïe » · « bonjour »',
    description='La tradition l\'attribue au roi Ramkhamhaeng de Sukhothaï en 1283 (une inscription dont l\'authenticité reste discutée). Elle s\'écrit sans espaces entre les mots, '
                'et ses tons sont notés par de petits signes au-dessus des consonnes.')

add(id='lao', name='Écriture lao', type='Abugida', from_=1350, approx=True, status='Actif', origin=[102.1, 19.9], originName='Luang Prabang',
    aka=['lao', 'laotien'], family='Proche du thaï, issue du khmer.', langs='lao', where='Laos', countries=['LAO'], zones=[],
    text='ພາສາລາວ · ສະບາຍດີ', lang='lo', dir='ltr', kind='mots', translit='Phasa Lao · Sabaidi', meaning='« langue lao » · « bonjour »',
    description='Plus simple que l\'écriture thaïe : les lettres de consonnes rares ont été supprimées après la réforme de 1960. Elle sert aussi à des langues minoritaires du Laos.')

add(id='khmer', name='Écriture khmère', type='Abugida', from_=611, approx=False, status='Actif', origin=[105.0, 11.0], originName='Angkor Borei',
    aka=['khmer', 'cambodgien'], family='Descend de l\'écriture pallava, venue du sud de l\'Inde.', langs='khmer', where='Cambodge', countries=['KHM'], zones=[],
    text='ភាសាខ្មែរ · សួស្តី', lang='km', dir='ltr', kind='mots', translit='Phéasa Khmêr · Suostei', meaning='« langue khmère » · « bonjour »',
    description='La plus ancienne inscription datée (611) vient d\'Angkor Borei. L\'écriture compte plus de lettres que presque toute autre : 33 consonnes, une vingtaine de voyelles. '
                'Les temples d\'Angkor portent de très nombreuses inscriptions, essentielles pour l\'histoire du Cambodge.')

add(id='birman', name='Écriture birmane', type='Abugida', from_=1035, approx=True, status='Actif', origin=[94.9, 21.2], originName='Pagan',
    aka=['birman', 'myanmar'], family='Dérive de l\'écriture môn, issue du sud de l\'Inde.', langs='birman, shan, karen', where='Birmanie (Myanmar)',
    countries=['MMR'], zones=[],
    text='မြန်မာဘာသာ · မင်္ဂလာပါ', lang='my', dir='ltr', kind='mots', translit='Myanma bhasa · Mingalaba', meaning='« langue birmane » · « bonjour »',
    description='Ses lettres sont presque toutes rondes, parce que, dit-on, l\'écriture sur feuilles de palmier se déchirait avec des traits droits. Les plus anciens textes datés viennent de Pagan, la capitale des rois birmans.')

add(id='tibetain', name='Écriture tibétaine', type='Abugida', from_=650, approx=True, status='Actif', origin=[91.1, 29.65], originName='Lhassa',
    aka=['tibétain', 'dzongkha'], family='Créée à partir d\'une écriture indienne, sur ordre du roi Songtsen Gampo.', langs='tibétain, dzongkha',
    where='Tibet (Chine), Bhoutan, Ladakh (Inde), Népal', countries=['BTN'], zones=[('Plateau tibétain', [[78.0, 36.0], [90.0, 36.0], [98.0, 33.5], [102.0, 30.0], [98.0, 27.5], [92.0, 27.8], [85.0, 28.0], [79.0, 30.5]])],
    text='བོད་ཡིག · བཀྲ་ཤིས་བདེ་ལེགས', lang='bo', dir='ltr', kind='mots', translit='Bod yig · Bkra shis bde legs', meaning='« écriture tibétaine » · « bonne chance, bonheur »',
    description='Selon la tradition, le ministre Thonmi Sambhota l\'aurait créée au VIIe siècle, envoyé en Inde par le roi. L\'orthographe, figée alors, note encore des consonnes qui ne se prononcent plus : '
                'elle reflète le tibétain ancien plus que le tibétain parlé.')

add(id='ethiopien', name='Écriture éthiopienne (guèze)', type='Abugida', from_=350, approx=True, status='Actif', origin=[38.7, 14.1], originName='Aksoum',
    aka=['guèze', 'amharique', 'tigrigna', 'fidel'], family='Dérive de l\'écriture sudarabique ; voyelles ajoutées vers le IVe siècle.', langs='amharique, tigrigna, guèze (liturgie)',
    where='Éthiopie, Érythrée', countries=['ETH', 'ERI'], zones=[],
    text='አማርኛ · ሰላም', lang='am', dir='ltr', kind='mots', translit='Amarəñña · Sälam', meaning='« amharique » · « paix, bonjour »',
    description='La seule écriture africaine autochtone à avoir servi à un empire durable. À Aksoum, les stèles du roi Ézana (IVe siècle) en témoignent. Chaque consonne a sept formes selon sa voyelle ; '
                'on parle d\'un « fidel » (« lettre ») de plus de 200 signes.')

add(id='chinois', name='Caractères chinois (han)', type='Logogrammes', from_=-1250, approx=True, status='Actif', origin=[114.3, 36.1], originName='Anyang',
    aka=['chinois', 'hanzi', 'han', 'mandarin', 'cantonais'], family='Création indépendante ; les plus anciennes traces sont les inscriptions sur os des Shang.',
    langs='chinois (mandarin, cantonais…), coréen et japonais (en partie)', where='Chine, Taïwan, Hong Kong, Macao, Singapour',
    countries=['CHN', 'TWN', 'HKG', 'MAC'], zones=[],
    text='人人生而自由,在尊严和权利上一律平等。', lang='zh', dir='ltr', kind=UDHR_TITLE,
    translit='Rénrén shēng ér zìyóu, zài zūnyán hé quánlì shàng yīlǜ píngděng.',
    description='Chaque caractère note un mot ou un morceau de mot, pas un son : la même écriture a pu servir à des langues très différentes (japonais, coréen, vietnamien d\'autrefois). '
                'Les plus anciens textes sont les inscriptions divinatoires sur os et carapaces de tortue de la dynastie Shang (vers -1250). On connaît plus de 50 000 caractères, mais 3 000 suffisent pour lire un journal. '
                'La République populaire a introduit en 1956 des formes simplifiées ; Taïwan, Hong Kong et Macao conservent les formes traditionnelles.')

add(id='japonais', name='Écriture japonaise', type='Mixte', from_=800, approx=True, status='Actif', origin=[135.8, 35.0], originName='Kyoto (Heian)',
    aka=['japonais', 'kanji', 'hiragana', 'katakana', 'kana'], family='Kanji empruntés au chinois ; kana (syllabaires) tirés de ces caractères.', langs='japonais, ryukyu',
    where='Japon', countries=['JPN'], zones=[],
    text='すべての人間は、生まれながらにして自由であり、かつ、尊厳と権利とについて平等である。', lang='ja', dir='ltr', kind=UDHR_TITLE,
    translit='Subete no ningen wa, umare nagara ni shite jiyū de ari, katsu, songen to kenri to ni tsuite byōdō de aru.',
    description='La seule grande écriture à mêler trois systèmes dans une même phrase : les kanji (caractères chinois, pour le sens), le hiragana (syllabaire, pour la grammaire) '
                'et le katakana (syllabaire, pour les mots étrangers). Les kana sont inventés vers le IXe siècle ; le hiragana, avec les femmes de la cour de Heian (Le Dit du Genji est écrit ainsi).')

add(id='cherokee', name='Syllabaire cherokee', type='Syllabaire', from_=1821, approx=False, status='Actif', origin=[-85.0, 34.9], originName='Territoire cherokee (Géorgie-Alabama)',
    aka=['cherokee', 'tsalagi', 'sequoyah'], family='Création originale de Sequoyah, qui ne savait pas lire.', langs='cherokee', where='Oklahoma, Caroline du Nord',
    countries=[], zones=[('Territoire d\'origine', [[-85.8, 35.6], [-82.5, 36.0], [-82.5, 34.4], [-85.5, 34.0]]), ('Cherokee Nation (Oklahoma)', [[-96.0, 36.8], [-94.5, 36.5], [-94.5, 35.2], [-96.0, 35.2]])],
    text='ᏣᎳᎩ · ᏣᎳᎩ ᎦᏬᏂᎯᏍᏗ', lang='chr', dir='ltr', kind='mots', translit='Tsalagi · Tsalagi gawonihisdi', meaning='« cherokee » · « langue cherokee »',
    description='Mis au point par Sequoyah entre 1809 et 1821, ce syllabaire de 85 signes (certains ressemblent à des lettres latines, mais avec un autre son) a été adopté en quelques années : '
                'dès 1828, le Cherokee Phoenix, premier journal amérindien, paraît dans les deux langues. Un des rares cas où l\'on connaît l\'inventeur d\'une écriture.')

add(id='inuktitut', name='Syllabaire inuktitut', type='Syllabaire', from_=1856, approx=True, status='Actif', origin=[-68.5, 63.75], originName='Iqaluit (Nunavut)',
    aka=['inuktitut', 'inuit', 'cri', 'syllabique autochtone canadien'], family='Adapté du syllabaire cri de James Evans (1840).', langs='inuktitut, cri, ojibwé',
    where='Nunavut, Nunavik, Labrador', countries=[], zones=[('Nunavut', [[-95.0, 69.0], [-90.0, 72.0], [-80.0, 73.0], [-70.0, 70.0], [-62.0, 66.0], [-64.0, 61.5], [-78.0, 62.5], [-94.0, 64.0]]), ('Nunavik', [[-79.5, 62.3], [-76.0, 62.5], [-71.0, 61.5], [-69.0, 58.5], [-76.0, 57.5], [-79.5, 58.5]])],
    text='ᐃᓄᒃᑎᑐᑦ · ᓄᓇᕗᑦ', lang='iu', dir='ltr', kind='mots', translit='Inuktitut · Nunavut', meaning='« à la manière des Inuits » (la langue) · « notre terre » (le territoire)',
    description='Chaque signe est un triangle, un cercle ou un arc, orienté dans une direction : la direction donne la voyelle, la forme la consonne. Les missionnaires en ont adapté l\'usage à l\'inuktitut '
                'dans les années 1850. Depuis 1999, c\'est l\'une des écritures officielles du Nunavut.')

add(id='tifinagh', name='Tifinagh', type='Abjad', from_=-300, approx=True, status='Actif', origin=[9.2, 36.4], originName='Dougga (Tunisie)',
    aka=['berbère', 'amazigh', 'tamazight', 'touareg', 'libyque'], family='Écriture libyco-berbère, d\'origine discutée (peut-être influencée par le phénicien).', langs='tamazight, tachelhit, kabyle, touareg',
    where='Maroc, Algérie, Sahara (Touaregs du Mali, du Niger…)', countries=[], zones=[('Sahara touareg', [[-5.0, 25.0], [10.0, 25.0], [12.0, 20.0], [10.0, 16.0], [2.0, 15.0], [-4.0, 18.0]]), ('Atlas et Rif', [[-10.0, 35.5], [-2.0, 35.5], [-2.0, 28.0], [-10.0, 28.0]]), ('Kabylie', [[3.0, 36.9], [6.0, 36.9], [6.0, 36.0], [3.0, 36.0]])],
    text='ⴰⵎⴰⵣⵉⵖ · ⵜⴰⵎⴰⵣⵉⵖⵜ', lang='zgh', dir='ltr', kind='mots', translit='Amaziɣ · Tamaziɣt', meaning='« homme libre » (les Berbères) · la langue berbère',
    description='Les plus anciennes inscriptions libyco-berbères datent d\'environ trois siècles avant notre ère, notamment le monument bilingue de Dougga. Les Touaregs ont conservé l\'écriture pendant '
                'deux millénaires ; l\'Institut royal de la culture amazighe (Maroc) a fixé une version moderne, le néo-tifinagh, devenue officielle au Maroc en 2003.')

add(id='nko', name='N\'Ko', type='Alphabet', from_=1949, approx=False, status='Actif', origin=[-3.9, 5.35], originName='Bingerville (Côte d\'Ivoire)',
    aka=['nko', 'mandingue', 'bambara', 'maninka', 'dioula'], family='Création originale de Solomana Kanté.', langs='mandingue (maninka, bambara, dioula)', where='Guinée, Mali, Côte d\'Ivoire, Burkina Faso',
    countries=[], zones=[('Monde mandingue', [[-14.0, 12.5], [-6.0, 16.0], [-1.0, 13.5], [-4.0, 8.0], [-9.0, 8.0], [-12.0, 9.5]])],
    text='ߒߞߏ · ߛߓߍ', lang='nqo', dir='rtl', kind='mots', translit='N’ko · Sɛbɛ', meaning='« je dis » (le nom de l\'écriture) · « écriture »',
    description='Créé en 1949 par Solomana Kanté, un Guinéen qui jugeait que les langues mandingues méritaient leur propre écriture, face à l\'arabe et au latin. Il s\'écrit de droite à gauche. '
                'Il compte aujourd\'hui des millions d\'utilisateurs et des journaux, et il a son bloc dans le standard Unicode depuis 2006.')

# --- les écritures historiques ---------------------------------------------------------------------
add(id='phenicien', name='Alphabet phénicien', type='Abjad', from_=-1050, approx=True, to=300, status='Historique', origin=[35.65, 34.12], originName='Byblos',
    aka=['phénicien', 'punique', 'carthaginois'], family='Dérive de signes proto-sinaïtiques ; ancêtre de presque tous les alphabets.', langs='phénicien, punique',
    where='Liban, Syrie, Carthage et colonies méditerranéennes', countries=[], zones=[('Côte phénicienne', [[34.5, 36.2], [36.2, 36.2], [36.2, 32.4], [35.0, 32.4], [34.3, 33.5]]), ('Carthage', [[9.5, 37.3], [11.5, 37.3], [11.5, 36.2], [9.5, 36.2]])],
    text=phoen('ʾrn z pʿl ʾṯbʿl bn ʾḥrm mlk gbl lʾḥrm ʾbh'), lang='phn', dir='rtl', kind='mots',
    translit='ʾrn z pʿl ʾṯbʿl bn ʾḥrm mlk gbl lʾḥrm ʾbh', meaning='« Ce sarcophage, Ittobaal, fils d\'Ahiram, roi de Byblos, l\'a fait pour Ahiram, son père » (début de l\'inscription du sarcophage d\'Ahiram)',
    description='22 lettres, uniquement des consonnes, qu\'on lit de droite à gauche. Les marchands phéniciens la diffusent dans toute la Méditerranée : les Grecs l\'adoptent, les Araméens aussi, et c\'est de ces deux branches '
                'que descendent presque tous les alphabets du monde. Les plus anciens textes sont gravés sur des sarcophages royaux de Byblos.')

add(id='runes', name='Runes (futhark ancien)', type='Alphabet', from_=150, approx=True, to=1500, status='Historique', origin=[10.5, 55.5], originName='Danemark',
    aka=['futhark', 'runique', 'germanique', 'vikings'], family='Dérive d\'un alphabet italique du Nord (étrusque ou latin).', langs='proto-nordique, vieux norrois, vieil anglais',
    where='Scandinavie, Danemark, îles Britanniques, Islande', countries=[], zones=[('Scandinavie et Danemark', [[5.0, 58.0], [8.0, 63.0], [14.0, 66.0], [20.0, 69.0], [23.5, 67.5], [23.5, 66.0], [21.0, 64.5], [19.0, 62.5], [17.5, 60.5], [19.0, 58.5], [16.7, 56.7], [14.3, 55.5], [13.0, 55.2], [10.5, 54.5], [8.2, 54.8], [8.0, 57.5], [10.7, 57.8]]), ('Islande', [[-24.0, 63.4], [-18.0, 63.2], [-13.5, 64.4], [-14.5, 66.4], [-22.5, 66.4]]), ('Angleterre', [[-5.0, 50.0], [1.5, 51.0], [1.8, 53.0], [-1.0, 55.5], [-3.5, 54.0], [-5.0, 51.8]])],
    text=runes('ek hlewagastiR holtijaR horna tawido'), lang='gem', dir='ltr', kind='mots',
    translit='ek hlewagastiR holtijaR horna tawido', meaning='« Moi, Hlewagastir, fils de Holt, j\'ai fait la corne » (corne d\'or de Gallehus, vers 400)',
    description='Le nom futhark vient des six premières lettres (f, u, þ, a, r, k). Les runes sont des signes anguleux, faits pour être gravés sur du bois, de la pierre ou du métal. '
                'Les plus anciennes inscriptions datent du IIe siècle ; l\'écriture s\'est ensuite raccourcie (24 lettres, puis 16 à l\'époque viking) et a survécu en Suède jusqu\'au XIXe siècle pour des usages rustiques.')

add(id='ogham', name='Ogham', type='Alphabet', from_=400, approx=True, to=1000, status='Historique', origin=[-9.5, 52.0], originName='Sud-Ouest de l\'Irlande (Munster)',
    aka=['ogam', 'irlandais', 'gaélique', 'pictes'], family='Écriture à tirets autour d\'une ligne, inspirée du latin (ou du grec).', langs='irlandais ancien, pictes, britonnique',
    where='Irlande, pays de Galles, Écosse', countries=['IRL'], zones=[('Pays de Galles', [[-5.5, 51.6], [-3.0, 52.5], [-3.0, 51.4], [-5.5, 51.4]]), ('Écosse du Nord-Est', [[-4.0, 57.8], [-2.0, 57.9], [-2.0, 56.8], [-4.0, 56.8]])],
    text='᚛' + 'ᚋᚐᚊᚔ ᚋᚒᚉᚑᚔ' + '᚜', lang='sga', dir='ltr', kind='mots', translit='maqi mucoi', meaning='« fils de » · « de la lignée de » : une formule des pierres dressées',
    description='Une écriture de trait : chaque lettre est un groupe de un à cinq tirets (ou encoches) le long d\'une arête de pierre, qu\'on lit de bas en haut. '
                'On compte environ 400 pierres, surtout dans le sud-ouest de l\'Irlande : des noms de personnes, souvent selon la formule « X, fils de Y ».')

add(id='lineaire_b', name='Linéaire B', type='Syllabaire', from_=-1450, approx=True, to=-1200, status='Historique', origin=[25.2, 35.3], originName='Cnossos (Crète)',
    aka=['mycénien', 'minoen', 'palais'], family='Dérive du linéaire A, non déchiffré.', langs='grec mycénien (le plus ancien grec connu)', where='Crète, Grèce continentale (Pylos, Mycènes)',
    countries=[], zones=[('Crète', [[23.5, 35.7], [26.4, 35.5], [26.3, 35.0], [23.5, 34.9]]), ('Péloponnèse', [[21.3, 37.5], [23.2, 38.1], [23.2, 36.6], [22.4, 36.3], [21.5, 36.9]])],
    text=None, lang='und', dir='ltr', kind='mots', translit='wa-na-ka · po-ti-ni-ja',
    meaning='« roi » (wanax) · « dame, souveraine » (potnia)',
    description='Gravé dans l\'argile des palais mycéniens, il n\'a servi qu\'à la comptabilité : stocks, offrandes, personnel. L\'ingénieur britannique Michael Ventris le déchiffre en 1952 et montre '
                'qu\'il note du grec, bien plus ancien qu\'Homère. Ses tablettes se sont conservées parce que l\'incendie des palais, vers -1200, les a cuites.')

add(id='cuneiforme', name='Cunéiforme', type='Mixte', from_=-3400, approx=True, to=75, status='Historique', origin=[45.6, 31.3], originName='Uruk (Sumer)',
    aka=['sumérien', 'akkadien', 'assyrien', 'babylonien', 'hittite'], family='Née à Uruk, pour la comptabilité ; adaptée à de nombreuses langues sans lien.', langs='sumérien, akkadien, hittite, élamite, vieux perse',
    where='Mésopotamie, Élam, Anatolie hittite, Syrie', countries=[], zones=[('Mésopotamie', [[38.0, 37.5], [42.0, 37.5], [45.0, 36.5], [48.5, 32.0], [49.0, 30.0], [47.0, 29.5], [44.0, 31.5], [41.0, 34.0], [39.0, 35.5]]), ('Élam', [[47.5, 33.0], [50.0, 33.3], [51.0, 31.0], [49.0, 30.0], [47.5, 31.5]])],
    text=None, lang='akk', dir='ltr', kind='mots', translit='lugal · dingir · kur · é', meaning='« roi, grand homme » · « dieu » · « pays » · « maison »',
    description='Les scribes impriment dans l\'argile fraîche des coins (cuneus en latin, d\'où le nom) avec un roseau taillé. À l\'origine, des dessins pour compter les sacs de grain ; '
                'au fil des siècles, les signes notent des syllabes et des mots entiers. Plus de 500 000 tablettes sont conservées. La dernière tablette datée est de l\'an 75.')

add(id='hieroglyphes', name='Hiéroglyphes égyptiens', type='Mixte', from_=-3200, approx=True, to=394, status='Historique', origin=[31.9, 26.2], originName='Abydos',
    aka=['égyptien', 'hiéroglyphique', 'pharaons', 'champollion'], family='Création indépendante ; donne naissance au hiératique, au démotique et, indirectement, au proto-sinaïtique.', langs='égyptien ancien',
    where='Égypte, Nubie', countries=[], zones=[('Vallée du Nil', [[29.5, 31.8], [33.5, 31.8], [33.2, 29.8], [32.8, 27.5], [33.0, 24.0], [32.5, 21.5], [30.5, 21.5], [30.5, 24.0], [30.2, 26.0], [30.0, 28.5], [29.3, 30.5]])],
    text=None, lang='egy', dir='ltr', kind='mots', translit='ʿnḫ · nb · ḥtp', meaning='« vivre » · « maître, tout » · « offrande, paix »',
    description='Les signes notent à la fois des sons, des idées et le sens (« déterminatifs »). Les plus anciens, sur des étiquettes de tombe d\'Abydos, sont datés d\'environ -3300. '
                'La dernière inscription date de l\'an 394, à Philae. L\'écriture est oubliée pendant 1 400 ans jusqu\'à ce que Champollion la déchiffre en 1822, grâce à la pierre de Rosette.')

add(id='glagolitique', name='Alphabet glagolitique', type='Alphabet', from_=863, approx=False, to=1900, status='Historique', origin=[28.98, 41.01], originName='Constantinople',
    aka=['glagolitique', 'vieux-slave', 'cyrille'], family='Création de Cyrille (Constantin), pour traduire la liturgie en slavon.', langs='vieux-slave, croate (liturgie)',
    where='Grande-Moravie, Bulgarie, Croatie', countries=[], zones=[('Moravie', [[16.0, 49.7], [18.5, 49.7], [19.0, 48.0], [16.0, 47.7], [15.5, 48.8]]), ('Croatie', [[13.5, 45.5], [16.0, 45.5], [18.0, 44.0], [16.5, 42.8], [14.0, 44.4]]), ('Ohrid et Preslav', [[20.5, 41.8], [23.5, 42.6], [27.5, 43.5], [27.5, 42.0], [24.0, 41.0], [20.5, 40.6]])],
    text=None, lang='cu-Glag', dir='ltr', kind='mots', translit='az · buky · vědě · glagoli · dobro · jestŭ',
    meaning='les six premières lettres : « je », « lettre », « savoir », « parler », « bien », « il est »',
    description='Inventé en 863 par Cyrille, envoyé avec son frère Méthode en Grande-Moravie. Ses lettres sont rondes et pleines de boucles. Supplanté par le cyrillique, il survit en Croatie, '
                'où des prêtres disent encore la messe en glagolitique jusqu\'au XXe siècle.')

# Textes à construire à partir de noms Unicode (vérifiés) -------------------------------------------------
def text_of(*codes, kind):
    return ''.join(unicodedata.lookup(c) for c in codes)

for s in S:
    if s['id'] == 'lineaire_b':
        s['text'] = lb('wa', 'na', 'ka') + ' · ' + lb('po', 'ti', 'ni', 'ja')
    if s['id'] == 'cuneiforme':
        s['text'] = cun('LUGAL') + ' · ' + cun('AN') + ' · ' + cun('KUR') + ' · ' + cun('E2')
    if s['id'] == 'hieroglyphes':
        # ankh (S034), nb (V030), htp (R004 + X001 + Q003)
        s['text'] = hiero('S034') + ' · ' + hiero('V030') + ' · ' + hiero('R004', 'X001', 'Q003')
    if s['id'] == 'glagolitique':
        names = ['AZU', 'BUKY', 'VEDE', 'GLAGOLI', 'DOBRO', 'YESTU']
        s['text'] = ''.join(unicodedata.lookup('GLAGOLITIC SMALL LETTER ' + n) for n in names)

# --- les langues des textes d'exemple ---------------------------------------------------------------------
# LANGUAGE : la langue du premier exemple de chaque écriture (celui qui figure dans l'add ci-dessus) ; EXTRA : les autres, dans l'ordre où
# on les découvre avec les flèches. `kind` 'udhr' = le début de l'article 1er de la Déclaration universelle des droits de l'homme (le sens est
# alors le texte français commun) ; 'mots' = quelques mots, avec leur sens.
LANGUAGE = {
    'latin': 'Espagnol', 'grec': 'Grec', 'cyrillique': 'Russe', 'armenien': 'Arménien', 'georgien': 'Géorgien', 'hangeul': 'Coréen', 'arabe': 'Arabe',
    'hebreu': 'Hébreu', 'syriaque': 'Syriaque', 'devanagari': 'Hindi', 'bengali': 'Bengali', 'gurmukhi': 'Pendjabi', 'tamoul': 'Tamoul', 'telugu': 'Télougou',
    'gujarati': 'Gujarati', 'kannada': 'Kannada', 'malayalam': 'Malayalam', 'cingalais': 'Cingalais', 'thai': 'Thaï', 'lao': 'Lao', 'khmer': 'Khmer',
    'birman': 'Birman', 'tibetain': 'Tibétain', 'ethiopien': 'Amharique', 'chinois': 'Chinois (caractères simplifiés)', 'japonais': 'Japonais',
    'cherokee': 'Cherokee', 'inuktitut': 'Inuktitut', 'tifinagh': 'Tamazight', 'nko': 'Mandingue', 'phenicien': 'Phénicien', 'runes': 'Proto-nordique',
    'ogham': 'Irlandais ancien', 'lineaire_b': 'Grec mycénien', 'cuneiforme': 'Sumérien', 'hieroglyphes': 'Égyptien ancien', 'glagolitique': 'Vieux-slave'
}
def ex(language, text, lang, translit='', meaning=None, kind='udhr', dir='ltr'):
    d = {'language': language, 'text': text, 'lang': lang, 'dir': dir, 'kind': kind, 'translit': translit}
    if meaning: d['meaning'] = meaning
    return d

UDHR_SENSE = '« ' + UDHR_FR + ' »'
def ph(language, text, lang, translit, meaning=UDHR_SENSE, dir='ltr'):
    return ex(language, text, lang, translit, meaning, 'phrase', dir)
def words(language, text, lang, translit, meaning, dir='ltr'):
    return ex(language, text, lang, translit, meaning, 'mots', dir)

def glag(cyrillic):
    m = {'о': 'ONU', 'т': 'TVRIDO', 'ь': 'YERI', 'ч': 'CHRIVI', 'е': 'YESTU', 'н': 'NASHI', 'а': 'AZU', 'ш': 'SHA', 'и': 'IZHE', 'ж': 'ZHIVETE', 'с': 'SLOVO',
         'ѣ': 'YATI', 'х': 'HERU', 'ъ': 'YERU', 'д': 'DOBRO', 'в': 'VEDE', 'ѧ': 'SMALL YUS', 'м': 'MYSLITE', 'б': 'BUKY'}
    return ''.join(' ' if ch == ' ' else unicodedata.lookup('GLAGOLITIC SMALL LETTER ' + m[ch]) for ch in cyrillic)


# Le latin : la liste complète (l'espagnol d'abord ; le vietnamien, premier exemple de la première version, n'est plus qu'un parmi d'autres).
FULL = {
  'latin': [
    ex('Espagnol', 'Todos los seres humanos nacen libres e iguales en dignidad y derechos.', 'es'),
    ex('Français', 'Tous les êtres humains naissent libres et égaux en dignité et en droits.', 'fr'),
    ex('Anglais', 'All human beings are born free and equal in dignity and rights.', 'en'),
    ex('Allemand', 'Alle Menschen sind frei und gleich an Würde und Rechten geboren.', 'de'),
    ex('Italien', 'Tutti gli esseri umani nascono liberi ed eguali in dignità e diritti.', 'it'),
    ex('Portugais', 'Todos os seres humanos nascem livres e iguais em dignidade e em direitos.', 'pt'),
    ex('Néerlandais', 'Alle mensen worden vrij en gelijk in waardigheid en rechten geboren.', 'nl'),
    ex('Polonais', 'Wszyscy ludzie rodzą się wolni i równi pod względem swej godności i swych praw.', 'pl'),
    ex('Turc', 'Bütün insanlar hür, haysiyet ve haklar bakımından eşit doğarlar.', 'tr'),
    ex('Vietnamien', 'Tất cả mọi người sinh ra đều được tự do và bình đẳng về nhân phẩm và quyền.', 'vi'),
    ex('Indonésien', 'Semua orang dilahirkan merdeka dan mempunyai martabat dan hak-hak yang sama.', 'id'),
    ex('Swahili', 'Watu wote wamezaliwa huru, hadhi na haki zao ni sawa.', 'sw'),
  ]
}
EXTRA = {
    'cyrillique': [
        ex('Ukrainien', 'Всі люди народжуються вільними і рівними у своїй гідності та правах.', 'uk', 'Vsi liudy narodzhuiutsia vilnymy i rivnymy u svoii hidnosti ta pravakh.'),
        ex('Bulgare', 'Всички хора се раждат свободни и равни по достойнство и права.', 'bg', 'Vsichki hora se razhdat svobodni i ravni po dostoinstvo i prava.'),
        ex('Serbe', 'Сва људска бића рађају се слободна и једнака у достојанству и правима.', 'sr', 'Sva ljudska bića rađaju se slobodna i jednaka u dostojanstvu i pravima.'),
    ],
    'arabe': [
        ex('Persan', 'تمام افراد بشر آزاد به دنیا می‌آیند و از لحاظ حیثیت و حقوق با هم برابرند.', 'fa', 'Tamām-e afrād-e bashar āzād be donyā mi-āyand va az lahāz-e heysiyyat va ḥoquq bā ham barābarand.', dir='rtl'),
        ex('Ourdou', 'تمام انسان آزاد اور حقوق و عزت کے اعتبار سے برابر پیدا ہوئے ہیں۔', 'ur', 'Tamām insān āzād aur ḥuqūq o ʿizzat ke iʿtibār se barābar paidā hue haiṅ.', dir='rtl'),
    ],
    'devanagari': [
        ph('Marathi', 'सर्व माणसे जन्मतः स्वतंत्र असून प्रतिष्ठा व अधिकार यांबाबतीत समान आहेत.', 'mr', 'Sarva māṇase janmataḥ svatantra asūn pratiṣṭhā va adhikār yāmbābtīta samān āhet.'),
        ph('Népalais', 'सबै मानिसहरू जन्मजात स्वतन्त्र छन् र मर्यादा र अधिकारमा समान छन्।', 'ne', 'Sabai mānisharū janmajāt svatantra chan ra maryādā ra adhikārmā samān chan.'),
        ph('Sanskrit', 'सत्यमेव जयते नानृतं सत्येन पन्था विततो देवयानः', 'sa', 'Satyam eva jayate nānṛtaṃ satyena panthā vitato devayānaḥ',
           '« La vérité seule triomphe, non le mensonge ; par la vérité s\'étend la voie qui mène aux dieux » (Mundaka Upanishad ; devise de l\'Inde)'),
    ],
    'hebreu': [
        words('Yiddish', 'ייִדיש · שלום־עליכם · װאַסער · הויז · זון · בוך · מאַמע · פֿרײַנט', 'yi', 'Yidish · Sholem-aleykhem · Vaser · Hoyz · Zun · Bukh · Mame · Fraynt',
              '« yiddish » · « paix sur vous » (bonjour) · « eau » · « maison » · « soleil » · « livre » · « mère » · « ami »', 'rtl'),
    ],
    'bengali': [
        ph('Assamais', 'সকলো মানুহ জন্মগতভাৱে স্বাধীন আৰু মৰ্যাদা আৰু অধিকাৰত সমান।', 'as', 'Sakalo mānuh janmagatabhāwe swādhīn āru marjādā āru adhikārat samān.'),
    ],
    'chinois': [
        ex('Chinois (caractères traditionnels)', '人人生而自由,在尊嚴和權利上一律平等。', 'zh-Hant', 'Rénrén shēng ér zìyóu, zài zūnyán hé quánlì shàng yīlǜ píngděng.'),
    ],
}


# --- des exemples assez longs : au moins sept mots, ou une vraie phrase -----------------------------------------------------------------
# FIRST remplace le premier exemple (celui de l'add ci-dessus) des écritures qui n'en avaient que quelques mots. 'phrase' : une phrase, avec son sens
# (un début d'article 1er traduit, un verset, une devise) ; 'mots' : sept mots ou plus, du vocabulaire de base (« eau », « maison »…), avec leur sens.
# Les phrases en langues rares sont de ma main (traductions de l'article 1er, pas le texte officiel de l'ONU) : à relire.
FIRST = {
    'syriaque': ph('Syriaque', 'ܐܒܘܢ ܕܒܫܡܝܐ ܢܬܩܕܫ ܫܡܟ ܬܐܬܐ ܡܠܟܘܬܟ ܢܗܘܐ ܨܒܝܢܟ', 'syr', 'Abun d-bashmayo nethqadash shmokh tethé malkuthokh nehwe tzevyanokh',
        '« Notre Père qui es aux cieux, que ton nom soit sanctifié, que ton règne vienne, que ta volonté soit faite » (début du Notre Père, en syriaque)', 'rtl'),
    'gurmukhi': ph('Pendjabi', 'ਸਾਰੇ ਇਨਸਾਨ ਆਜ਼ਾਦ ਅਤੇ ਇੱਜ਼ਤ ਤੇ ਹੱਕਾਂ ਵਿੱਚ ਬਰਾਬਰ ਪੈਦਾ ਹੁੰਦੇ ਹਨ।', 'pa', 'Sāre insān āzād ate izzat te hakkāṁ vicc barābar paidā hunde han.'),
    'tamoul': ph('Tamoul', 'எல்லா மனிதர்களும் சுதந்திரமாகவே பிறக்கிறார்கள்; அவர்கள் மதிப்பிலும் உரிமையிலும் சமமானவர்கள்.', 'ta', 'Ellā maṉitarkaḷum cutantiramākavē piṟakkiṟārkaḷ; avarkaḷ matippilum urimaiyilum camamāṉavarkaḷ.'),
    'telugu': ph('Télougou', 'మనుషులందరూ స్వేచ్ఛగా, గౌరవంలోనూ హక్కులలోనూ సమానంగా పుడతారు.', 'te', 'Manuṣulandarū svecchagā, gauravamlōnū hakkulalōnū samānaṅgā puḍatāru.'),
    'gujarati': ph('Gujarati', 'બધા માણસો સ્વતંત્ર અને ગૌરવ તથા અધિકારોમાં સમાન જન્મે છે.', 'gu', 'Badhā māṇaso svatantra ane gaurav tathā adhikāromā̃ samān janme che.'),
    'kannada': ph('Kannada', 'ಎಲ್ಲ ಮನುಷ್ಯರೂ ಸ್ವತಂತ್ರರಾಗಿಯೇ ಹುಟ್ಟಿದ್ದಾರೆ; ಘನತೆ ಹಕ್ಕುಗಳಲ್ಲಿ ಅವರು ಸಮಾನರು.', 'kn', 'Ella manuṣyarū svatantrarāgiyē huṭṭiddāre; ghanate hakkugaḷalli avaru samānaru.'),
    'malayalam': ph('Malayalam', 'എല്ലാ മനുഷ്യരും സ്വതന്ത്രരായാണ് ജനിക്കുന്നത്; അന്തസ്സിലും അവകാശങ്ങളിലും എല്ലാവരും തുല്യരാണ്.', 'ml', 'Ellā manuṣyarum svatantrarāyāṇ janikkunnat; antassilum avakāśaṅṅaḷilum ellāvarum tulyarāṇ.'),
    'cingalais': ph('Cingalais', 'සියලු මනුෂ්‍යයෝ නිදහස්ව උපත ලබා ඇත; ගරුත්වයෙන් හා අයිතිවාසිකම්වලින් ඔවුහු සමාන වෙති.', 'si', 'Siyalu manuṣyayō nidahasva upata labā ætæ; garutvayen hā ayitivāsikam valin ovuhu samāna veti.'),
    'thai': ph('Thaï', 'มนุษย์ทั้งหลายเกิดมามีอิสระและเสมอภาคกันในศักดิ์ศรีและสิทธิ', 'th', 'Manut thanglai koet ma mi itsara lae samoephak kan nai sakdi si lae sit'),
    'lao': ph('Lao', 'ມະນຸດທຸກຄົນເກີດມາມີເສລີພາບ ແລະ ມີກຽດສັກສີ ແລະ ສິດທິ ເທົ່າທຽມກັນ', 'lo', 'Manut thuk khon koet ma mi seli-phap lae mi kiat sak-si lae sit thao-thiam kan'),
    'khmer': ph('Khmer', 'មនុស្សទាំងអស់កើតមកមានសេរីភាព និងស្មើភាពគ្នាក្នុងសេចក្តីថ្លៃថ្នូរ និងសិទ្ធិ។', 'km', 'Mnus teang ahs kaet mok mean seripheap nenh smaeu pheap knea knong sechkdei thlai thnou nenh set.'),
    'birman': ph('Birman', 'လူတိုင်းသည် လွတ်လပ်စွာ မွေးဖွားလာကြပြီး ဂုဏ်သိက္ခာနှင့် အခွင့်အရေးများတွင် တန်းတူညီမျှ ဖြစ်သည်။', 'my', 'Lu-taing thi lutlat zwa mwe-hpwa la kya pi, gon-theikkha hnin akhwint-ayei mya twin tan-tu-nyi-hmya hpyit thi.'),
    'tibetain': ph('Tibétain', 'སངས་རྒྱས་ལ་སྐྱབས་སུ་མཆིའོ། ཆོས་ལ་སྐྱབས་སུ་མཆིའོ། དགེ་འདུན་ལ་སྐྱབས་སུ་མཆིའོ།', 'bo', "Sangs rgyas la skyabs su mchi'o; chos la skyabs su mchi'o; dge 'dun la skyabs su mchi'o.",
        '« Je prends refuge dans le Bouddha ; je prends refuge dans le Dharma ; je prends refuge dans le Sangha » (la formule des Trois Refuges)'),
    'ethiopien': ph('Amharique', 'የሰው ልጅ ሁሉ ሲወለድ ነጻና በክብርና በመብትም እኩልነት ያለው ነው።', 'am', 'Yäsäw ləǧ hullu siwäläd näṣanna bäkəbrənna bämäbtəm ʾəkkulənät yaläw näw.'),
    'cherokee': words('Cherokee', 'ᏣᎳᎩ · ᎣᏏᏲ · ᎠᎹ · ᎠᏥᎸ · ᏥᏍᏆ · ᏩᏯ · ᎡᏙᏓ', 'chr', 'Tsalagi · Osiyo · Ama · Atsilv · Tsisqua · Wahya · Edoda',
        '« cherokee » · « bonjour » · « eau » · « feu » · « oiseau » · « loup » · « père »'),
    'inuktitut': words('Inuktitut', 'ᐃᓄᒃᑎᑐᑦ · ᓄᓇᕗᑦ · ᐃᓄᒃ · ᐃᒡᓗ · ᓄᓇ · ᐃᒥᖅ · ᓇᓄᖅ · ᓯᓚ', 'iu', 'Inuktitut · Nunavut · Inuk · Iglu · Nuna · Imiq · Nanuq · Sila',
        '« inuktitut » · « Nunavut » (notre terre) · « personne » · « maison » · « terre » · « eau » · « ours polaire » · « air, temps qu\'il fait »'),
    'tifinagh': words('Tamazight', 'ⵜⴰⵎⴰⵣⵉⵖⵜ · ⴰⵣⵓⵍ · ⴰⵎⴰⵏ · ⵜⴰⴼⵓⴽⵜ · ⵜⴰⵎⵓⵔⵜ · ⴰⴷⵔⴰⵔ · ⴰⵎⴰⵣⵉⵖ · ⵢⵉⵎⵎⴰ', 'zgh', 'Tamaziɣt · Azul · Aman · Tafukt · Tamurt · Adrar · Amaziɣ · Yemma',
        '« tamazight » (la langue) · « bonjour » · « eau » · « soleil » · « terre, pays » · « montagne » · « homme libre » · « mère »'),
    'nko': words('Mandingue', 'ߒߞߏ · ߛߓߍ · ߖߌ߬ · ߛߏ · ߕߌߟߋ · ߓߊ · ߝߊ · ߘߍ߲', 'nqo', 'N’ko · Sɛbɛ · Ji · So · Tile · Ba · Fa · Den',
        '« je dis » (le nom de l\'écriture) · « écriture » · « eau » · « maison » · « jour, soleil » · « mère » · « père » · « enfant »', 'rtl'),
    'ogham': words('Irlandais ancien', '᚛ᚁ · ᚂ · ᚃ · ᚄ · ᚅ · ᚆ · ᚇ᚜', 'sga', 'B · L · F · S · N · H · D',
        '« beith » (bouleau) · « luis » (sorbier) · « fern » (aulne) · « sail » (saule) · « nin » (frêne) · « úath » (aubépine) · « dair » (chêne) : les sept premières lettres, qui portent des noms d\'arbres'),
    'lineaire_b': words('Grec mycénien', lb('wa', 'na', 'ka') + ' · ' + lb('po', 'ti', 'ni', 'ja') + ' · ' + lb('pa', 'te') + ' · ' + lb('ma', 'te') + ' · ' + lb('te', 'o') + ' · ' + lb('i', 'qo') + ' · ' + lb('ku', 'ru', 'so') + ' · ' + lb('e', 'ra', 'wo'), 'und',
        'wa-na-ka · po-ti-ni-ja · pa-te · ma-te · te-o · i-qo · ku-ru-so · e-ra-wo',
        '« roi » · « dame, souveraine » · « père » · « mère » · « dieu » · « cheval » · « or » · « huile d\'olive »'),
    'cuneiforme': words('Sumérien', ' · '.join(cun(n) for n in ['LUGAL', 'AN', 'KI', 'E2', 'A', 'UD', 'MU', 'KUR']), 'sux', 'lugal · an · ki · é · a · ud · mu · kur',
        '« roi, grand homme » · « ciel, dieu » · « terre » · « maison » · « eau » · « jour, soleil » · « nom » · « pays, montagne »'),
    'hieroglyphes': words('Égyptien ancien', hiero('S034') + ' · ' + hiero('F035') + ' · ' + hiero('V030') + ' · ' + hiero('O001') + ' · ' + hiero('N005') + ' · ' + hiero('R008') + ' · ' + hiero('R004', 'X001', 'Q003'), 'egy', 'ꜥnḫ · nfr · nb · pr · rꜥ · nṯr · ḥtp',
        '« vivre » · « beau, bon » · « seigneur, tout » · « maison » · « Rê, le soleil » · « dieu » · « offrande, paix »'),
    'glagolitique': ph('Vieux-slave', glag('отьче нашь иже еси на небесѣхъ да свѧтитъ сѧ имѧ твое'), 'cu-Glag', 'otĭče našĭ iže esi na nebesěchŭ da svętitŭ sę imę tvoe',
        '« Notre Père qui es aux cieux, que ton nom soit sanctifié » (début du Notre Père, en vieux-slave)'),
}

# Les pays où plusieurs écritures sont en usage à parts comparables : aucune écriture ne les « prend » sur la carte d'ensemble ; on touche le
# pays pour choisir parmi ses écritures. (id du pays dans assets/geo/countries.json, nom, écritures, note, langue montrée quand ce n'est pas la première
# de l'écriture : l'écriture arabe sert à l'ourdou en Inde)
SHARED = [
    ('IND', 'Inde', ['devanagari', 'bengali', 'gurmukhi', 'gujarati', 'tamoul', 'telugu', 'kannada', 'malayalam', 'arabe'],
     'L\'Inde reconnaît 22 langues officielles, écrites dans une dizaine d\'écritures différentes, presque toutes issues de la brahmi : une région, une écriture. Le hindi s\'écrit en devanagari ; l\'ourdou, avec l\'écriture arabe.', {'arabe': 'Ourdou'}),
    ('LKA', 'Sri Lanka', ['cingalais', 'tamoul'],
     'Le sud et le centre de l\'île écrivent le cingalais, le nord et l\'est le tamoul : deux langues officielles, deux écritures.', {}),
]

out = []
for s in S:
    first = {'language': LANGUAGE[s['id']], 'text': s['text'], 'lang': s['lang'], 'dir': s['dir'], 'kind': s['kind'], 'translit': s.get('translit') or ''}
    if s.get('meaning'): first['meaning'] = s['meaning']
    if s['id'] in FIRST: first = FIRST[s['id']]
    samples = FULL[s['id']] if s['id'] in FULL else [first] + EXTRA.get(s['id'], [])
    head = samples[0]
    r = {'id': s['id'], 'name': s['name'], 'type': s['type'], 'from': s['from_'], 'approx': s['approx'], 'status': s['status']}
    if 'to' in s: r['to'] = s['to']
    for k in ('origin', 'originName', 'aka', 'family', 'langs', 'where', 'countries'):
        if k in s and s[k] is not None: r[k] = s[k]
    # les champs du premier exemple restent à la racine (le quiz et la recherche les lisent) ; `samples` les contient tous, le premier compris
    for k in ('text', 'lang', 'dir', 'kind'): r[k] = head[k]
    r['translit'] = head['translit']
    if head.get('meaning'): r['meaning'] = head['meaning']
    r['description'] = s['description']
    r['samples'] = samples
    r['zones'] = [{'name': n, 'ring': ring} for n, ring in s['zones']]
    out.append(r)

shared = [{'id': cid, 'name': name, 'scripts': ids, 'note': note, 'languages': langs} for cid, name, ids, note, langs in SHARED]
json.dump({'v': 2, 'frText': UDHR_FR, 'scripts': out, 'shared': shared}, open(ROOT + 'assets/geo/writing.json', 'w'), ensure_ascii=False, indent=1)
print(len(out), 'écritures,', sum(len(r['samples']) for r in out), 'exemples')
