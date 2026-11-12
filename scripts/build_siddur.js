// Construit data/siddur/ : le siddour séfarade (nusach Edot haMizrah) des jours de semaine, en hébreu vocalisé, depuis l'API de Sefaria.
// Usage :
//
//   npm run build:siddur
//
// Édition : « Siddur Edot HaMizrach », version hébraïque « Torat Emet 357 » (domaine public). On la demande PAR SON TITRE et l'on vérifie
// le titre et la licence de chaque section ; sinon la génération s'arrête (la version principale de Sefaria pour ce livre est une autre
// édition, sous une autre licence). Les fichiers produits sont COMMITÉS : l'application les lit sans réseau vers Sefaria.
//
// Périmètre : tout le siddour des jours de semaine (réveil, Chaharit, Minha, Arvit, Omer, Birkat haLévana, Chéma du coucher, Birkat
// haMazon et bénédictions, Roch 'Hodesh, Hanouka, Pourim, Nissan, jeûnes et deuil, prières diverses), SANS les sections de Chabbat
// (Kabbalat Chabbat, Arvit, Chaharit, Moussaf, Minha, repas, Havdala, mishnayot de Chabbat) et SANS celles des fêtes (les trois fêtes
// de pèlerinage, Chabbat Zakhor). Les consignes du texte qui évoquent Chabbat ou les fêtes (« בשבת », « בפסח ») restent, telles quelles,
// dans les sections de semaine : on ne retouche pas le texte.
//
// Le texte n'est PAS retouché : chaque section est la suite de segments de la source, réduite aux balises <b>, <small>, <big>, <br>
// (vérifiées, toute autre fait échouer la génération) ; les espaces sont normalisés et les segments vides retirés. Les titres français
// sont de ce fichier (à relire).
//
// Format de data/siddur/<id>.json : { v: 1, id, he, fr, ref, segments: [html] }. data/siddur/index.json : { v: 1, source, edition, license,
// groups: [{ id, fr, sections: [{ id, he, fr, segments }] }] }.

const fs = require('node:fs');
const path = require('node:path');

const OUT_DIR = path.resolve(__dirname, '..', 'data', 'siddur');
const BOOK = 'Siddur Edot HaMizrach';
const VERSION_TITLE = 'Torat Emet 357';
const LICENSE = 'Public Domain';
const ALLOWED_TAGS = new Set(['b', 'small', 'big', 'br']);

// [id, chemin dans le livre (anglais, tel que Sefaria le nomme), titre français]
const GROUPS = [
    { id: 'reveil', fr: 'Au réveil', sections: [
        ['modeh-ani', 'Preparatory Prayers, Modeh Ani', 'Modé Ani'],
        ['birkhot-hachahar', 'Preparatory Prayers, Morning Blessings', 'Birkhot haChahar (bénédictions du matin)'],
        ['birkhot-hatorah', 'Preparatory Prayers, Torah Blessings', 'Birkhot haTora (bénédictions de la Tora)']
    ] },
    { id: 'hatsot', fr: 'Minuit (Tikoun \'Hatsot)', sections: [
        ['leshem-yihoud', 'The Midnight Rite, LeShem Yichud', 'Léchem Yi\'houd'],
        ['tikoun-rahel', 'The Midnight Rite, Tikkun Rachel', 'Tikoun Ra\'hel'],
        ['tikoun-lea', 'The Midnight Rite, Tikkun Leah', 'Tikoun Léa']
    ] },
    { id: 'chacharit', fr: 'Chaharit (jours de semaine)', sections: [
        ['chacharit-petihat-eliyahou', 'Weekday Shacharit, Petichat Eliyahu', 'Pethi\'hat Eliyahou'],
        ['chacharit-talit', 'Weekday Shacharit, Order of Talit', 'Mise du talit'],
        ['chacharit-tefilin', 'Weekday Shacharit, Order of Tefillin', 'Mise des téfilin'],
        ['chacharit-hana', 'Weekday Shacharit, Hanna\'s Prayer', 'Prière de \'Hana'],
        ['chacharit-debut', 'Weekday Shacharit, Morning Prayer', 'Prière du matin (Adon Olam, Akéda…)'],
        ['chacharit-ketoret', 'Weekday Shacharit, Incense Offering', 'Pitoum haQétoret (l\'encens)'],
        ['chacharit-hodou', 'Weekday Shacharit, Hodu', 'Hodou'],
        ['chacharit-pessoukei', 'Weekday Shacharit, Pesukei D\'Zimra', 'Pessoukei dézimra'],
        ['chacharit-chema', 'Weekday Shacharit, The Shema', 'Chéma et ses bénédictions'],
        ['chacharit-amida', 'Weekday Shacharit, Amida', 'Amida'],
        ['chacharit-vidoui', 'Weekday Shacharit, Vidui', 'Vidouï et Tahanoun'],
        ['chacharit-tora', 'Weekday Shacharit, Torah Reading', 'Lecture de la Tora'],
        ['chacharit-achre', 'Weekday Shacharit, Ashrei', 'Achré'],
        ['chacharit-ouva-letsion', 'Weekday Shacharit, Uva LeSion', 'Ouva lé-Tsion'],
        ['chacharit-beit-yaakov', 'Weekday Shacharit, Beit Yaakov', 'Beit Yaakov'],
        ['chacharit-chir-chel-yom', 'Weekday Shacharit, Song of the Day', 'Chir chel yom (le psaume du jour)'],
        ['chacharit-qave', 'Weekday Shacharit, Kaveh', 'Qavé'],
        ['chacharit-alenou', 'Weekday Shacharit, Alenu', 'Alénou'],
        ['chacharit-treize-principes', 'Additions for Shacharit, Thirteen Principles of Faith', 'Les treize principes de la foi'],
        ['chacharit-dix-souvenirs', 'Additions for Shacharit, Ten Remembrances', 'Les dix souvenirs']
    ] },
    { id: 'minha', fr: 'Minha (jours de semaine)', sections: [
        ['minha-qorbanot', 'Weekday Mincha, Offerings', 'Qorbanot (les offrandes)'],
        ['minha-amida', 'Weekday Mincha, Amida', 'Amida'],
        ['minha-vidoui', 'Weekday Mincha, Vidui', 'Vidouï et Tahanoun'],
        ['minha-alenou', 'Weekday Mincha, Alenu', 'Alénou']
    ] },
    { id: 'arvit', fr: 'Arvit (jours de semaine)', sections: [
        ['arvit-barekhou', 'Weekday Arvit, Barchu', 'Barékhou'],
        ['arvit-chema', 'Weekday Arvit, The Shema', 'Chéma et ses bénédictions'],
        ['arvit-amida', 'Weekday Arvit, Amidah', 'Amida'],
        ['arvit-alenou', 'Weekday Arvit, Alenu', 'Alénou']
    ] },
    { id: 'rituels', fr: 'Omer, lune, coucher', sections: [
        ['omer', 'Counting of the Omer', 'Sefirat haOmer (le compte de l\'Omer)'],
        ['birkat-halevana', 'Blessing of the Moon', 'Birkat haLévana (la bénédiction de la lune)'],
        ['chema-coucher', 'Bedtime Shema', 'Chéma du coucher']
    ] },
    { id: 'repas', fr: 'Après les repas et bénédictions', sections: [
        ['birkat-hamazon', 'Post Meal Blessing', 'Birkat haMazon'],
        ['al-hamihya', 'Al Hamihya', 'Bérakha méeïn chalosh (Al haMih\'ya)'],
        ['birkhot-hanehenin', 'Blessings on Enjoyments', 'Birkhot haNéhénin (bénédictions de jouissance)']
    ] },
    { id: 'roch-hodech', fr: 'Roch \'Hodesh', sections: [
        ['rh-ordre', 'Rosh Hodesh, Rosh Hodesh', 'Ordre de Roch \'Hodesh'],
        ['rh-hallel', 'Rosh Hodesh, Hallel', 'Hallel'],
        ['rh-ouva-letsion', 'Rosh Hodesh, Uva LeSion', 'Ouva lé-Tsion'],
        ['rh-chir-chel-yom', 'Rosh Hodesh, Song of the Day', 'Chir chel yom'],
        ['rh-moussaf', 'Rosh Hodesh, Mussaf', 'Moussaf'],
        ['rh-barkhi-nafchi', 'Rosh Hodesh, Barchi Nafshi', 'Barkhi nafchi'],
        ['rh-qave', 'Rosh Hodesh, Kaveh', 'Qavé'],
        ['rh-ketoret', 'Rosh Hodesh, Incense Offering', 'Pitoum haQétoret'],
        ['rh-alenou', 'Rosh Hodesh, Alenu', 'Alénou']
    ] },
    { id: 'hol-hamoed', fr: '\'Hol haMoed (Pessah, Souccot)', sections: [
        ['hm-hallel', 'Rosh Hodesh, Hallel', 'Hallel (demi-Hallel à Pessah, Hallel complet à Souccot)'],
        ['hm-moussaf', 'Prayers for Three Festivals, Mussaf', 'Moussaf des trois fêtes (pour mémoire)'],
        ['hm-chir-pessah', 'Prayers for Three Festivals, Song for Passover', 'Cantique de Pessah (Chir haChirim)'],
        ['hm-chir-souccot', 'Prayers for Three Festivals, Song for Sukkot', 'Cantique de Souccot (Qohélet)']
    ] },
    { id: 'temps', fr: 'Hanouka, Pourim, Nissan', sections: [
        ['hanouka-allumage', 'Hanukkah, Menorah Lighting', 'Hanouka : l\'allumage'],
        ['hanouka-chacharit', 'Hanukkah, Shacharit', 'Hanouka : Chaharit'],
        ['pourim-meguila', 'Purim, Megillah Reading', 'Pourim : lecture de la Méguila'],
        ['pourim-jour', 'Purim, Purim Day', 'Pourim : le jour'],
        ['nissan-ilanot', 'Nissan, Blessing of the Trees', 'Nissan : Birkat haIlanot (les arbres en fleurs)'],
        ['nissan-etude', 'Nissan, Learning of the Day', 'Nissan : étude du jour']
    ] },
    { id: 'jeunes', fr: 'Jeûnes et deuil', sections: [
        ['jeune-guedalia', 'Fast Days and Mourning, Fast of Gedalya', 'Sélihot du jeûne de Guédalia'],
        ['jeune-tevet', 'Fast Days and Mourning, Tenth of Tevet', 'Sélihot du 10 Tévet'],
        ['jeune-esther', 'Fast Days and Mourning, Fast of Esther', 'Sélihot du jeûne d\'Esther'],
        ['jeune-tamouz', 'Fast Days and Mourning, Seventeenth of Tammuz', 'Sélihot du 17 Tamouz'],
        ['jeune-tora', 'Fast Days and Mourning, Torah Reading for Fast Days', 'Lecture de la Tora des jeûnes'],
        ['deuil', 'Fast Days and Mourning, Mourning', 'Deuil']
    ] },
    { id: 'divers', fr: 'Bénédictions et prières diverses', sections: [
        ['fiancailles', 'Assorted Blessings and Prayers, Marriage', 'Fiançailles et mariage'],
        ['cheva-berakhot', 'Assorted Blessings and Prayers, Sheva Berachot', 'Chéva berakhot (les sept bénédictions)'],
        ['brit-mila', 'Assorted Blessings and Prayers, Brit Mila', 'Brit Mila'],
        ['pidyon-haben', 'Assorted Blessings and Prayers, Redeeming the First Born', 'Pidyon haBen'],
        ['mezouza', 'Assorted Blessings and Prayers, Mezuza', 'Bénédiction de la mézouza'],
        ['maake', 'Assorted Blessings and Prayers, Building a Fence', 'Bénédiction du garde-fou (maaké)'],
        ['hala', 'Assorted Blessings and Prayers, Separating Hallah', 'Prélèvement de la \'halla'],
        ['tevilat-kelim', 'Assorted Blessings and Prayers, Tevillat Kelim', 'Immersion des ustensiles'],
        ['terouma-maasser', 'Assorted Blessings and Prayers, Separating Tithes', 'Prélèvement de la térouma et des maassérot'],
        ['arc-en-ciel', 'Assorted Blessings and Prayers, Rainbow', 'Bénédiction de l\'arc-en-ciel'],
        ['eclairs-tonnerre', 'Assorted Blessings and Prayers, Blessings on Lighting and Thunder', 'Éclairs et tonnerre'],
        ['remede', 'Assorted Blessings and Prayers, Prayer for Taking Medicine', 'Prière de celui qui prend un remède'],
        ['tefilat-haderekh', 'Assorted Blessings and Prayers, Traveler\'s Prayer', 'Tefilat haDérékh (la prière du voyageur)']
    ] }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url) {
    for (let attempt = 1; attempt <= 4; attempt++) {
        try {
            const res = await fetch(url);
            if (res.ok) return await res.json();
            if (res.status < 500 && res.status !== 429) throw new Error(`HTTP ${res.status}`);
        } catch (err) {
            if (attempt === 4) throw new Error(`${url} : ${err.message}`);
        }
        await sleep(600 * attempt);
    }
    throw new Error(`${url} : échec`);
}

// Les titres hébreux des sections, lus dans le schéma du livre : { "Weekday Shacharit, Amida": "עמידה" }.
async function hebrewTitles() {
    const schema = await getJson(`https://www.sefaria.org/api/v2/raw/index/${encodeURIComponent(BOOK.replace(/ /g, '_'))}`);
    const out = {};
    const title = (node, lang) => { const t = (node.titles || []).find((x) => x.primary && x.lang === lang); return t ? t.text : ''; };
    const walk = (node, en, he) => {
        if (node.nodes) {
            const e = node.titles ? en.concat(title(node, 'en')) : en;
            const h = node.titles ? he.concat(title(node, 'he')) : he;
            node.nodes.forEach((child) => walk(child, e, h));
        } else {
            out[en.concat(title(node, 'en')).join(', ')] = he.concat(title(node, 'he')).join(' › ');
        }
    };
    schema.schema.nodes.forEach((child) => walk(child, [], []));
    return out;
}

// Une section : suite de segments réduite aux balises admises, espaces normalisés, segments vides retirés.
function clean(rawText, ref) {
    const flat = (x) => (Array.isArray(x) ? x.flatMap(flat) : [x]);
    const out = [];
    flat(rawText).forEach((raw, i) => {
        if (typeof raw !== 'string') throw new Error(`${ref} : segment ${i} n'est pas du texte`);
        const html = raw.replace(/\s+/g, ' ').replace(/> </g, '> <').trim();
        for (const m of html.matchAll(/<\/?([a-zA-Z0-9]+)[^>]*>/g)) {
            if (!ALLOWED_TAGS.has(m[1].toLowerCase())) throw new Error(`${ref} : balise inattendue <${m[1]}> au segment ${i}`);
            if (/\s/.test(m[0].replace(/^<\/?[a-z]+/i, '').replace(/\/?>$/, '').trim()) || /[a-z]+\s+[a-z]+=/i.test(m[0])) throw new Error(`${ref} : attribut inattendu dans ${m[0]}`);
        }
        const entities = html.match(/&[#a-zA-Z0-9]+;/g) || [];
        entities.forEach((e) => { if (e !== '&lt;' && e !== '&gt;') throw new Error(`${ref} : entité inattendue ${e}`); });
        if (/[<>]/.test(html.replace(/<\/?(b|small|big|br)\s*\/?>/gi, ''))) throw new Error(`${ref} : chevron isolé au segment ${i}`);
        const text = html.replace(/<[^>]+>/g, '').replace(/&lt;|&gt;/g, '').trim();
        if (text) out.push(html);
    });
    return out;
}

async function build() {
    const titles = await hebrewTitles();
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const index = { v: 1, source: `Sefaria : ${BOOK}, version « ${VERSION_TITLE} » (domaine public)`, edition: VERSION_TITLE, license: LICENSE, groups: [] };
    let total = 0, segmentsTotal = 0;
    for (const group of GROUPS) {
        const entry = { id: group.id, fr: group.fr, sections: [] };
        for (const [id, enPath, fr] of group.sections) {
            const ref = `${BOOK}, ${enPath}`;
            const data = await getJson(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${encodeURIComponent('hebrew|' + VERSION_TITLE)}`);
            const version = (data.versions || [])[0];
            if (!version || !version.text) throw new Error(`${ref} : version « ${VERSION_TITLE} » introuvable`);
            if (version.versionTitle !== VERSION_TITLE) throw new Error(`${ref} : version inattendue (${version.versionTitle})`);
            if (version.license !== LICENSE) throw new Error(`${ref} : licence ${version.license}, attendue : ${LICENSE}`);
            const he = titles[enPath];
            if (!he) throw new Error(`${ref} : titre hébreu introuvable dans le schéma`);
            const segments = clean(version.text, ref);
            if (!segments.length) throw new Error(`${ref} : section vide`);
            const section = { v: 1, id, he, fr, ref, segments };
            fs.writeFileSync(path.join(OUT_DIR, `${id}.json`), JSON.stringify(section));
            entry.sections.push({ id, he, fr, segments: segments.length });
            total++;
            segmentsTotal += segments.length;
            await sleep(120);
        }
        index.groups.push(entry);
    }
    fs.writeFileSync(path.join(OUT_DIR, 'index.json'), JSON.stringify(index));
    console.log(`Siddour : ${total} sections, ${segmentsTotal} segments, ${GROUPS.length} groupes (${VERSION_TITLE}, ${LICENSE}).`);
}

build().catch((err) => {
    console.error(err.message);
    process.exit(1);
});
