// =========================================================================
// === LES CHEFS D'ÉTAT : DONNÉES DE TRENTE-NEUF PAYS (complète js/stateLeadersCore.js, qui a la France : quarante pays) ===
// =========================================================================
// Même forme que la France : [début, fin (null = en fonction), nom, fonction, groupe]. Chaque pays a ses groupes (dynastie ou régime),
// dont la couleur de fond et le nom apparaissent quand le régime change. Liste indicative, « à relire par un enseignant ».
// Le début de chaque liste est dit dans sa note : on ne remonte pas plus haut que le régime actuel ou la dynastie donnée.

(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.StateLeadersData = factory();
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    function G(label, color) { return { label: label, color: color }; }
    var REP = '#d1fae5', EMP = '#fed7aa', MIL = '#e5e7eb';

    return {
        etats_unis: {
            name: "États-Unis", note: "Depuis George Washington (1789) : le président est chef de l’État. Couleur : bleu pour les démocrates, rouge pour les républicains, jaune pour un autre parti ou aucun. Avant 1860, les partis d’alors (fédéralistes, whigs…) ne sont pas ceux d’aujourd’hui.",
            groups: { presidence: G("Présidence des États-Unis", REP) },
            rows: [
                [1789, 1797, "George Washington", "Président", "presidence", "aucun"],
                [1797, 1801, "John Adams", "Président", "presidence", "autre"],
                [1801, 1809, "Thomas Jefferson", "Président", "presidence", "autre"],
                [1809, 1817, "James Madison", "Président", "presidence", "autre"],
                [1817, 1825, "James Monroe", "Président", "presidence", "autre"],
                [1825, 1829, "John Quincy Adams", "Président", "presidence", "autre"],
                [1829, 1837, "Andrew Jackson", "Président", "presidence", "democrate"],
                [1837, 1841, "Martin Van Buren", "Président", "presidence", "democrate"],
                [1841, 1841, "William Henry Harrison", "Président", "presidence", "autre"],
                [1841, 1845, "John Tyler", "Président", "presidence", "autre"],
                [1845, 1849, "James K. Polk", "Président", "presidence", "democrate"],
                [1849, 1850, "Zachary Taylor", "Président", "presidence", "autre"],
                [1850, 1853, "Millard Fillmore", "Président", "presidence", "autre"],
                [1853, 1857, "Franklin Pierce", "Président", "presidence", "democrate"],
                [1857, 1861, "James Buchanan", "Président", "presidence", "democrate"],
                [1861, 1865, "Abraham Lincoln", "Président", "presidence", "republicain"],
                [1865, 1869, "Andrew Johnson", "Président", "presidence", "autre"],
                [1869, 1877, "Ulysses S. Grant", "Président", "presidence", "republicain"],
                [1877, 1881, "Rutherford B. Hayes", "Président", "presidence", "republicain"],
                [1881, 1881, "James A. Garfield", "Président", "presidence", "republicain"],
                [1881, 1885, "Chester A. Arthur", "Président", "presidence", "republicain"],
                [1885, 1889, "Grover Cleveland", "Président", "presidence", "democrate"],
                [1889, 1893, "Benjamin Harrison", "Président", "presidence", "republicain"],
                [1893, 1897, "Grover Cleveland", "Président (second mandat)", "presidence", "democrate"],
                [1897, 1901, "William McKinley", "Président", "presidence", "republicain"],
                [1901, 1909, "Theodore Roosevelt", "Président", "presidence", "republicain"],
                [1909, 1913, "William Howard Taft", "Président", "presidence", "republicain"],
                [1913, 1921, "Woodrow Wilson", "Président", "presidence", "democrate"],
                [1921, 1923, "Warren G. Harding", "Président", "presidence", "republicain"],
                [1923, 1929, "Calvin Coolidge", "Président", "presidence", "republicain"],
                [1929, 1933, "Herbert Hoover", "Président", "presidence", "republicain"],
                [1933, 1945, "Franklin D. Roosevelt", "Président", "presidence", "democrate"],
                [1945, 1953, "Harry S. Truman", "Président", "presidence", "democrate"],
                [1953, 1961, "Dwight D. Eisenhower", "Président", "presidence", "republicain"],
                [1961, 1963, "John F. Kennedy", "Président", "presidence", "democrate"],
                [1963, 1969, "Lyndon B. Johnson", "Président", "presidence", "democrate"],
                [1969, 1974, "Richard Nixon", "Président", "presidence", "republicain"],
                [1974, 1977, "Gerald Ford", "Président", "presidence", "republicain"],
                [1977, 1981, "Jimmy Carter", "Président", "presidence", "democrate"],
                [1981, 1989, "Ronald Reagan", "Président", "presidence", "republicain"],
                [1989, 1993, "George H. W. Bush", "Président", "presidence", "republicain"],
                [1993, 2001, "Bill Clinton", "Président", "presidence", "democrate"],
                [2001, 2009, "George W. Bush", "Président", "presidence", "republicain"],
                [2009, 2017, "Barack Obama", "Président", "presidence", "democrate"],
                [2017, 2021, "Donald Trump", "Président", "presidence", "republicain"],
                [2021, 2025, "Joe Biden", "Président", "presidence", "democrate"],
                [2025, null, "Donald Trump", "Président (second mandat)", "presidence", "republicain"]
            ]
        },

        royaume_uni: {
            name: "Royaume-Uni", note: "Depuis l’union des couronnes (1603). Liste des souverains : les Premiers ministres ne sont pas chefs de l’État.",
            groups: {
                stuart: G("Maison Stuart", "#e0e7ff"), commonwealth: G("République (Commonwealth)", REP),
                hanovre: G("Maison de Hanovre", "#dbeafe"), saxe: G("Maison de Saxe-Cobourg-Gotha", "#fef3c7"),
                windsor: G("Maison de Windsor (depuis 1917)", "#fce7f3")
            },
            rows: [
                [1603, 1625, "Jacques Ier (Jacques VI d’Écosse)", "Roi d’Angleterre et d’Écosse", "stuart"],
                [1625, 1649, "Charles Ier", "Roi", "stuart"],
                [1653, 1658, "Oliver Cromwell", "Lord Protecteur", "commonwealth"],
                [1658, 1659, "Richard Cromwell", "Lord Protecteur", "commonwealth"],
                [1660, 1685, "Charles II", "Roi", "stuart"],
                [1685, 1688, "Jacques II", "Roi", "stuart"],
                [1689, 1702, "Guillaume III d’Orange", "Roi (avec Marie II jusqu’en 1694)", "stuart"],
                [1702, 1714, "Anne", "Reine", "stuart"],
                [1714, 1727, "George Ier", "Roi", "hanovre"],
                [1727, 1760, "George II", "Roi", "hanovre"],
                [1760, 1820, "George III", "Roi", "hanovre"],
                [1820, 1830, "George IV", "Roi", "hanovre"],
                [1830, 1837, "Guillaume IV", "Roi", "hanovre"],
                [1837, 1901, "Victoria", "Reine", "hanovre"],
                [1901, 1910, "Édouard VII", "Roi", "saxe"],
                [1910, 1936, "George V", "Roi", "windsor"],
                [1936, 1936, "Édouard VIII", "Roi", "windsor"],
                [1936, 1952, "George VI", "Roi", "windsor"],
                [1952, 2022, "Élisabeth II", "Reine", "windsor"],
                [2022, null, "Charles III", "Roi", "windsor"]
            ]
        },

        allemagne: {
            name: "Allemagne", note: "Depuis la proclamation de l’Empire allemand (1871). Les présidents de la RDA ne sont pas donnés.",
            groups: {
                empire: G("Empire allemand", EMP), weimar: G("République de Weimar", REP),
                reich3: G("Troisième Reich", MIL), rfa: G("République fédérale d’Allemagne", REP)
            },
            rows: [
                [1871, 1888, "Guillaume Ier", "Empereur allemand", "empire"],
                [1888, 1888, "Frédéric III", "Empereur allemand", "empire"],
                [1888, 1918, "Guillaume II", "Empereur allemand", "empire"],
                [1919, 1925, "Friedrich Ebert", "Président du Reich", "weimar"],
                [1925, 1934, "Paul von Hindenburg", "Président du Reich", "weimar"],
                [1934, 1945, "Adolf Hitler", "Führer et chancelier", "reich3"],
                [1949, 1959, "Theodor Heuss", "Président fédéral", "rfa"],
                [1959, 1969, "Heinrich Lübke", "Président fédéral", "rfa"],
                [1969, 1974, "Gustav Heinemann", "Président fédéral", "rfa"],
                [1974, 1979, "Walter Scheel", "Président fédéral", "rfa"],
                [1979, 1984, "Karl Carstens", "Président fédéral", "rfa"],
                [1984, 1994, "Richard von Weizsäcker", "Président fédéral", "rfa"],
                [1994, 1999, "Roman Herzog", "Président fédéral", "rfa"],
                [1999, 2004, "Johannes Rau", "Président fédéral", "rfa"],
                [2004, 2010, "Horst Köhler", "Président fédéral", "rfa"],
                [2010, 2012, "Christian Wulff", "Président fédéral", "rfa"],
                [2012, 2017, "Joachim Gauck", "Président fédéral", "rfa"],
                [2017, null, "Frank-Walter Steinmeier", "Président fédéral", "rfa"]
            ]
        },

        italie: {
            name: "Italie", note: "Depuis la proclamation du Royaume d’Italie (1861). Mussolini n’était pas chef de l’État, mais chef du gouvernement.",
            groups: {
                savoie: G("Maison de Savoie", "#dbeafe"), fascisme: G("Fascisme", MIL), republique: G("République italienne", REP)
            },
            rows: [
                [1861, 1878, "Victor-Emmanuel II", "Roi d’Italie", "savoie"],
                [1878, 1900, "Humbert Ier", "Roi", "savoie"],
                [1900, 1946, "Victor-Emmanuel III", "Roi", "savoie"],
                [1922, 1943, "Benito Mussolini", "Chef du gouvernement", "fascisme"],
                [1946, 1948, "Enrico De Nicola", "Chef provisoire de l’État", "republique"],
                [1948, 1955, "Luigi Einaudi", "Président", "republique"],
                [1955, 1962, "Giovanni Gronchi", "Président", "republique"],
                [1962, 1964, "Antonio Segni", "Président", "republique"],
                [1964, 1971, "Giuseppe Saragat", "Président", "republique"],
                [1971, 1978, "Giovanni Leone", "Président", "republique"],
                [1978, 1985, "Sandro Pertini", "Président", "republique"],
                [1985, 1992, "Francesco Cossiga", "Président", "republique"],
                [1992, 1999, "Oscar Luigi Scalfaro", "Président", "republique"],
                [1999, 2006, "Carlo Azeglio Ciampi", "Président", "republique"],
                [2006, 2015, "Giorgio Napolitano", "Président", "republique"],
                [2015, null, "Sergio Mattarella", "Président", "republique"]
            ]
        },

        espagne: {
            name: "Espagne", note: "Depuis les Rois Catholiques (Isabelle en 1474, Ferdinand en 1479). Les souverains et les présidents.",
            groups: {
                trastamare: G("Maison de Trastamare", "#fef3c7"), habsbourg: G("Maison de Habsbourg", "#e0e7ff"),
                bourbon: G("Maison de Bourbon", "#fce7f3"), bonaparte: G("Joseph Bonaparte", EMP),
                savoie: G("Maison de Savoie", "#dbeafe"), republique1: G("Première République", REP),
                republique2: G("IIe République", REP), franquisme: G("Régime de Franco", MIL)
            },
            rows: [
                [1474, 1504, "Isabelle Ire la Catholique", "Reine de Castille", "trastamare"],
                [1479, 1516, "Ferdinand II le Catholique", "Roi d’Aragon, co-souverain", "trastamare"],
                [1516, 1556, "Charles Ier (Charles Quint)", "Roi", "habsbourg"],
                [1556, 1598, "Philippe II", "Roi", "habsbourg"],
                [1598, 1621, "Philippe III", "Roi", "habsbourg"],
                [1621, 1665, "Philippe IV", "Roi", "habsbourg"],
                [1665, 1700, "Charles II", "Roi", "habsbourg"],
                [1700, 1724, "Philippe V", "Premier roi Bourbon", "bourbon"],
                [1724, 1724, "Louis Ier", "Roi", "bourbon"],
                [1724, 1746, "Philippe V", "Roi (retour sur le trône)", "bourbon"],
                [1746, 1759, "Ferdinand VI", "Roi", "bourbon"],
                [1759, 1788, "Charles III", "Roi", "bourbon"],
                [1788, 1808, "Charles IV", "Roi", "bourbon"],
                [1808, 1808, "Ferdinand VII", "Roi (abdication)", "bourbon"],
                [1808, 1813, "Joseph Bonaparte", "Roi d’Espagne", "bonaparte"],
                [1813, 1833, "Ferdinand VII", "Roi (retour sur le trône)", "bourbon"],
                [1833, 1868, "Isabelle II", "Reine", "bourbon"],
                [1871, 1873, "Amédée Ier de Savoie", "Roi", "savoie"],
                [1873, 1874, "Première République", "Présidents successifs", "republique1"],
                [1874, 1885, "Alphonse XII", "Roi", "bourbon"],
                [1886, 1931, "Alphonse XIII", "Roi", "bourbon"],
                [1931, 1936, "Niceto Alcalá-Zamora", "Président de la IIe République", "republique2"],
                [1936, 1939, "Manuel Azaña", "Président de la République", "republique2"],
                [1936, 1975, "Francisco Franco", "Chef de l’État (Caudillo)", "franquisme"],
                [1975, 2014, "Juan Carlos Ier", "Roi", "bourbon"],
                [2014, null, "Felipe VI", "Roi", "bourbon"]
            ]
        },

        belgique: {
            name: "Belgique", note: "Depuis l’indépendance (1831). Les rois sont chefs de l’État.",
            groups: { saxe: G("Maison de Saxe-Cobourg-Gotha", "#dbeafe") },
            rows: [
                [1831, 1865, "Léopold Ier", "Roi des Belges", "saxe"],
                [1865, 1909, "Léopold II", "Roi des Belges", "saxe"],
                [1909, 1934, "Albert Ier", "Roi des Belges", "saxe"],
                [1934, 1951, "Léopold III", "Roi des Belges", "saxe"],
                [1951, 1993, "Baudouin Ier", "Roi des Belges", "saxe"],
                [1993, 2013, "Albert II", "Roi des Belges", "saxe"],
                [2013, null, "Philippe Ier", "Roi des Belges", "saxe"]
            ]
        },

        pays_bas: {
            name: "Pays-Bas", note: "Depuis la création du Royaume des Pays-Bas (1815). Les souverains sont chefs de l’État.",
            groups: { orange: G("Maison d’Orange-Nassau", "#ffedd5") },
            rows: [
                [1815, 1840, "Guillaume Ier", "Roi", "orange"],
                [1840, 1849, "Guillaume II", "Roi", "orange"],
                [1849, 1890, "Guillaume III", "Roi", "orange"],
                [1890, 1948, "Wilhelmine", "Reine", "orange"],
                [1948, 1980, "Juliana", "Reine", "orange"],
                [1980, 2013, "Béatrix", "Reine", "orange"],
                [2013, null, "Willem-Alexander", "Roi", "orange"]
            ]
        },

        suede: {
            name: "Suède", note: "Depuis l’avènement de la dynastie Bernadotte (1818).",
            groups: { bernadotte: G("Maison Bernadotte", "#ecfccb") },
            rows: [
                [1818, 1844, "Charles XIV Jean", "Roi", "bernadotte"],
                [1844, 1859, "Oscar Ier", "Roi", "bernadotte"],
                [1859, 1872, "Charles XV", "Roi", "bernadotte"],
                [1872, 1907, "Oscar II", "Roi", "bernadotte"],
                [1907, 1950, "Gustave V", "Roi", "bernadotte"],
                [1950, 1973, "Gustave VI Adolphe", "Roi", "bernadotte"],
                [1973, null, "Charles XVI Gustave", "Roi", "bernadotte"]
            ]
        },

        danemark: {
            name: "Danemark", note: "Depuis l’avènement de Christian IX (1863). Les souverains sont chefs de l’État.",
            groups: { glucksbourg: G("Maison de Glücksburg", "#ffe4e6") },
            rows: [
                [1863, 1906, "Christian IX", "Roi", "glucksbourg"],
                [1906, 1912, "Frédéric VIII", "Roi", "glucksbourg"],
                [1912, 1947, "Christian X", "Roi", "glucksbourg"],
                [1947, 1972, "Frédéric IX", "Roi", "glucksbourg"],
                [1972, 2024, "Margrethe II", "Reine", "glucksbourg"],
                [2024, null, "Frédéric X", "Roi", "glucksbourg"]
            ]
        },

        norvege: {
            name: "Norvège", note: "Depuis l’indépendance (1905). Les souverains sont chefs de l’État.",
            groups: { glucksbourg: G("Maison de Glücksburg", "#ffe4e6") },
            rows: [
                [1905, 1957, "Haakon VII", "Roi", "glucksbourg"],
                [1957, 1991, "Olav V", "Roi", "glucksbourg"],
                [1991, null, "Harald V", "Roi", "glucksbourg"]
            ]
        },

        japon: {
            name: "Japon", note: "Depuis l’ère Meiji (1867). Les empereurs antérieurs ne sont pas donnés.",
            groups: { imperiale: G("Dynastie impériale", "#fecaca") },
            rows: [
                [1867, 1912, "Meiji", "Empereur", "imperiale"],
                [1912, 1926, "Taishō", "Empereur", "imperiale"],
                [1926, 1989, "Shōwa (Hirohito)", "Empereur", "imperiale"],
                [1989, 2019, "Akihito", "Empereur", "imperiale"],
                [2019, null, "Naruhito", "Empereur", "imperiale"]
            ]
        },

        inde: {
            name: "Inde", note: "Depuis la République (1950). Liste des présidents de la République.",
            groups: { presidence: G("Présidence de la République", REP) },
            rows: [
                [1950, 1962, "Rajendra Prasad", "Président", "presidence"],
                [1962, 1967, "Sarvepalli Radhakrishnan", "Président", "presidence"],
                [1967, 1969, "Zakir Husain", "Président", "presidence"],
                [1969, 1974, "V. V. Giri", "Président", "presidence"],
                [1974, 1977, "Fakhruddin Ali Ahmed", "Président", "presidence"],
                [1977, 1982, "Neelam Sanjiva Reddy", "Président", "presidence"],
                [1982, 1987, "Zail Singh", "Président", "presidence"],
                [1987, 1992, "Ramaswamy Venkataraman", "Président", "presidence"],
                [1992, 1997, "Shankar Dayal Sharma", "Président", "presidence"],
                [1997, 2002, "Kocheril Raman Narayanan", "Président", "presidence"],
                [2002, 2007, "A. P. J. Abdul Kalam", "Président", "presidence"],
                [2007, 2012, "Pratibha Patil", "Présidente", "presidence"],
                [2012, 2017, "Pranab Mukherjee", "Président", "presidence"],
                [2017, 2022, "Ram Nath Kovind", "Président", "presidence"],
                [2022, null, "Droupadi Murmu", "Présidente", "presidence"]
            ]
        },

        bresil: {
            name: "Brésil", note: "Depuis l’indépendance (1822) : l’empereur, puis les présidents à partir de la République (1889).",
            groups: {
                empire: G("Empire du Brésil", EMP), republique1: G("Première République (1889-1930)", REP),
                vargas: G("Ère Vargas (1930-1945)", MIL), republique2: G("République (1945-1964)", REP),
                militaire: G("Régime militaire (1964-1985)", MIL), nouvelle: G("Nouvelle République", REP)
            },
            rows: [
                [1822, 1831, "Pierre Ier", "Empereur du Brésil", "empire"],
                [1831, 1889, "Pierre II", "Empereur", "empire"],
                [1889, 1891, "Deodoro da Fonseca", "Président provisoire", "republique1"],
                [1891, 1894, "Floriano Peixoto", "Président", "republique1"],
                [1894, 1898, "Prudente de Morais", "Président", "republique1"],
                [1898, 1902, "Campos Sales", "Président", "republique1"],
                [1902, 1906, "Rodrigues Alves", "Président", "republique1"],
                [1906, 1909, "Afonso Pena", "Président", "republique1"],
                [1909, 1910, "Nilo Peçanha", "Président", "republique1"],
                [1910, 1914, "Hermes da Fonseca", "Président", "republique1"],
                [1914, 1918, "Wenceslau Brás", "Président", "republique1"],
                [1918, 1919, "Delfim Moreira", "Président", "republique1"],
                [1919, 1922, "Epitácio Pessoa", "Président", "republique1"],
                [1922, 1926, "Artur Bernardes", "Président", "republique1"],
                [1926, 1930, "Washington Luís", "Président", "republique1"],
                [1930, 1945, "Getúlio Vargas", "Chef du gouvernement provisoire puis dictateur", "vargas"],
                [1945, 1946, "José Linhares", "Président (transition)", "republique2"],
                [1946, 1951, "Eurico Gaspar Dutra", "Président", "republique2"],
                [1951, 1954, "Getúlio Vargas", "Président élu", "republique2"],
                [1954, 1955, "Café Filho", "Président", "republique2"],
                [1955, 1956, "Nereu Ramos", "Président par intérim", "republique2"],
                [1956, 1961, "Juscelino Kubitschek", "Président", "republique2"],
                [1961, 1961, "Jânio Quadros", "Président", "republique2"],
                [1961, 1964, "João Goulart", "Président", "republique2"],
                [1964, 1967, "Humberto de Alencar Castelo Branco", "Président (régime militaire)", "militaire"],
                [1967, 1969, "Artur da Costa e Silva", "Président", "militaire"],
                [1969, 1974, "Emílio Garrastazu Médici", "Président", "militaire"],
                [1974, 1979, "Ernesto Geisel", "Président", "militaire"],
                [1979, 1985, "João Figueiredo", "Président", "militaire"],
                [1985, 1985, "Tancredo Neves", "Président élu, non investi", "nouvelle"],
                [1985, 1990, "José Sarney", "Président", "nouvelle"],
                [1990, 1992, "Fernando Collor de Mello", "Président", "nouvelle"],
                [1992, 1995, "Itamar Franco", "Président", "nouvelle"],
                [1995, 2003, "Fernando Henrique Cardoso", "Président", "nouvelle"],
                [2003, 2011, "Luiz Inácio Lula da Silva", "Président", "nouvelle"],
                [2011, 2016, "Dilma Rousseff", "Présidente", "nouvelle"],
                [2016, 2019, "Michel Temer", "Président", "nouvelle"],
                [2019, 2023, "Jair Bolsonaro", "Président", "nouvelle"],
                [2023, null, "Luiz Inácio Lula da Silva", "Président (second mandat)", "nouvelle"]
            ]
        },

        mexique: {
            name: "Mexique", note: "Depuis la Constitution de 1917 : liste des présidents de la République.",
            groups: { presidence: G("Présidence de la République", REP) },
            rows: [
                [1917, 1920, "Venustiano Carranza", "Président", "presidence"],
                [1920, 1920, "Adolfo de la Huerta", "Président intérimaire", "presidence"],
                [1920, 1924, "Álvaro Obregón", "Président", "presidence"],
                [1924, 1928, "Plutarco Elías Calles", "Président", "presidence"],
                [1928, 1930, "Emilio Portes Gil", "Président", "presidence"],
                [1930, 1932, "Pascual Ortiz Rubio", "Président", "presidence"],
                [1932, 1934, "Abelardo Rodríguez", "Président", "presidence"],
                [1934, 1940, "Lázaro Cárdenas", "Président", "presidence"],
                [1940, 1946, "Manuel Ávila Camacho", "Président", "presidence"],
                [1946, 1952, "Miguel Alemán Valdés", "Président", "presidence"],
                [1952, 1958, "Adolfo Ruiz Cortines", "Président", "presidence"],
                [1958, 1964, "Adolfo López Mateos", "Président", "presidence"],
                [1964, 1970, "Gustavo Díaz Ordaz", "Président", "presidence"],
                [1970, 1976, "Luis Echeverría Álvarez", "Président", "presidence"],
                [1976, 1982, "José López Portillo", "Président", "presidence"],
                [1982, 1988, "Miguel de la Madrid", "Président", "presidence"],
                [1988, 1994, "Carlos Salinas de Gortari", "Président", "presidence"],
                [1994, 2000, "Ernesto Zedillo", "Président", "presidence"],
                [2000, 2006, "Vicente Fox", "Président", "presidence"],
                [2006, 2012, "Felipe Calderón", "Président", "presidence"],
                [2012, 2018, "Enrique Peña Nieto", "Président", "presidence"],
                [2018, 2024, "Andrés Manuel López Obrador", "Président", "presidence"],
                [2024, null, "Claudia Sheinbaum", "Présidente", "presidence"]
            ]
        },

        argentine: {
            name: "Argentine", note: "Depuis la Constitution de 1853-1854. Les régimes militaires sont en gris.",
            groups: {
                confederation: G("Confédération argentine", "#fef3c7"), republique: G("République argentine", REP),
                militaire: G("Régimes militaires", MIL)
            },
            rows: [
                [1854, 1860, "Justo José de Urquiza", "Président de la Confédération", "confederation"],
                [1862, 1868, "Bartolomé Mitre", "Président", "republique"],
                [1868, 1874, "Domingo Faustino Sarmiento", "Président", "republique"],
                [1874, 1880, "Nicolás Avellaneda", "Président", "republique"],
                [1880, 1886, "Julio Argentino Roca", "Président", "republique"],
                [1886, 1890, "Miguel Juárez Celman", "Président", "republique"],
                [1890, 1892, "Carlos Pellegrini", "Président", "republique"],
                [1892, 1895, "Luis Sáenz Peña", "Président", "republique"],
                [1895, 1898, "José Evaristo Uriburu", "Président", "republique"],
                [1898, 1904, "Julio Argentino Roca", "Président (second mandat)", "republique"],
                [1904, 1906, "Manuel Quintana", "Président", "republique"],
                [1906, 1910, "José Figueroa Alcorta", "Président", "republique"],
                [1910, 1914, "Roque Sáenz Peña", "Président", "republique"],
                [1914, 1916, "Victorino de la Plaza", "Président", "republique"],
                [1916, 1922, "Hipólito Yrigoyen", "Président", "republique"],
                [1922, 1928, "Marcelo T. de Alvear", "Président", "republique"],
                [1928, 1930, "Hipólito Yrigoyen", "Président (second mandat)", "republique"],
                [1930, 1932, "José Félix Uriburu", "Chef du gouvernement militaire", "militaire"],
                [1932, 1938, "Agustín P. Justo", "Président", "republique"],
                [1938, 1942, "Roberto M. Ortiz", "Président", "republique"],
                [1942, 1943, "Ramón Castillo", "Président", "republique"],
                [1943, 1944, "Pedro Pablo Ramírez", "Régime militaire", "militaire"],
                [1944, 1946, "Edelmiro Farrell", "Régime militaire", "militaire"],
                [1946, 1955, "Juan Domingo Perón", "Président", "republique"],
                [1955, 1955, "Eduardo Lonardi", "Président provisoire après le coup d’État", "militaire"],
                [1955, 1958, "Pedro Eugenio Aramburu", "Régime militaire", "militaire"],
                [1958, 1962, "Arturo Frondizi", "Président", "republique"],
                [1962, 1963, "José María Guido", "Président (militaire)", "militaire"],
                [1963, 1966, "Arturo Illia", "Président", "republique"],
                [1966, 1970, "Juan Carlos Onganía", "Régime militaire", "militaire"],
                [1970, 1971, "Roberto Marcelo Levingston", "Régime militaire", "militaire"],
                [1971, 1973, "Alejandro Lanusse", "Régime militaire", "militaire"],
                [1973, 1973, "Héctor José Cámpora", "Président", "republique"],
                [1973, 1973, "Raúl Alberto Lastiri", "Président par intérim", "republique"],
                [1973, 1974, "Juan Domingo Perón", "Président (retour au pouvoir)", "republique"],
                [1974, 1976, "Isabel Perón", "Présidente", "republique"],
                [1976, 1981, "Jorge Rafael Videla", "Régime militaire", "militaire"],
                [1981, 1981, "Roberto Eduardo Viola", "Régime militaire", "militaire"],
                [1981, 1982, "Leopoldo Galtieri", "Régime militaire", "militaire"],
                [1982, 1983, "Reynaldo Bignone", "Régime militaire", "militaire"],
                [1983, 1989, "Raúl Alfonsín", "Président", "republique"],
                [1989, 1999, "Carlos Menem", "Président", "republique"],
                [1999, 2001, "Fernando de la Rúa", "Président", "republique"],
                [2001, 2002, "Adolfo Rodríguez Saá", "Président intérimaire", "republique"],
                [2002, 2003, "Eduardo Duhalde", "Président", "republique"],
                [2003, 2007, "Néstor Kirchner", "Président", "republique"],
                [2007, 2015, "Cristina Fernández de Kirchner", "Présidente", "republique"],
                [2015, 2019, "Mauricio Macri", "Président", "republique"],
                [2019, 2023, "Alberto Fernández", "Président", "republique"],
                [2023, null, "Javier Milei", "Président", "republique"]
            ]
        },

        canada: {
            name: "Canada", note: "Depuis la Confédération (1867) : le souverain britannique est chef de l’État ; le gouverneur général le représente.",
            groups: { couronne: G("Monarchie canadienne", "#dbeafe") },
            rows: [
                [1867, 1901, "Victoria", "Reine", "couronne"],
                [1901, 1910, "Édouard VII", "Roi", "couronne"],
                [1910, 1936, "George V", "Roi", "couronne"],
                [1936, 1936, "Édouard VIII", "Roi", "couronne"],
                [1936, 1952, "George VI", "Roi", "couronne"],
                [1952, 2022, "Élisabeth II", "Reine", "couronne"],
                [2022, null, "Charles III", "Roi", "couronne"]
            ]
        },

        australie: {
            name: "Australie", note: "Depuis la Fédération (1901) : le souverain britannique est chef de l’État ; le gouverneur général le représente.",
            groups: { couronne: G("Monarchie australienne", "#dbeafe") },
            rows: [
                [1901, 1910, "Édouard VII", "Roi", "couronne"],
                [1910, 1936, "George V", "Roi", "couronne"],
                [1936, 1936, "Édouard VIII", "Roi", "couronne"],
                [1936, 1952, "George VI", "Roi", "couronne"],
                [1952, 2022, "Élisabeth II", "Reine", "couronne"],
                [2022, null, "Charles III", "Roi", "couronne"]
            ]
        },

        turquie: {
            name: "Turquie", note: "Depuis la proclamation de la République (1923). Les présidents de la République sont chefs de l’État.",
            groups: { republique: G("République de Turquie", REP), militaire: G("Régime militaire (1980-1982)", MIL) },
            rows: [
                [1923, 1938, "Mustafa Kemal Atatürk", "Président", "republique"],
                [1938, 1950, "İsmet İnönü", "Président", "republique"],
                [1950, 1960, "Celâl Bayar", "Président", "republique"],
                [1960, 1966, "Cemal Gürsel", "Président (après le coup d’État de 1960)", "republique"],
                [1966, 1973, "Cevdet Sunay", "Président", "republique"],
                [1973, 1980, "Fahri Korutürk", "Président", "republique"],
                [1980, 1989, "Kenan Evren", "Chef de l’État (junte puis président)", "militaire"],
                [1989, 1993, "Turgut Özal", "Président", "republique"],
                [1993, 2000, "Süleyman Demirel", "Président", "republique"],
                [2000, 2007, "Ahmet Necdet Sezer", "Président", "republique"],
                [2007, 2014, "Abdullah Gül", "Président", "republique"],
                [2014, null, "Recep Tayyip Erdoğan", "Président", "republique"]
            ]
        },

        egypte: {
            name: "Égypte", note: "Depuis la proclamation de la République (1953). Les présidents de la République sont chefs de l’État.",
            groups: { republique: G("République égyptienne", REP), militaire: G("Pouvoir militaire (2011-2012)", MIL) },
            rows: [
                [1953, 1954, "Mohamed Naguib", "Président", "republique"],
                [1954, 1970, "Gamal Abdel Nasser", "Président", "republique"],
                [1970, 1981, "Anouar el-Sadate", "Président", "republique"],
                [1981, 2011, "Hosni Moubarak", "Président", "republique"],
                [2011, 2012, "Hussein Tantawi", "Chef du Conseil suprême des forces armées", "militaire"],
                [2012, 2013, "Mohamed Morsi", "Président", "republique"],
                [2013, 2014, "Adly Mansour", "Président par intérim", "republique"],
                [2014, null, "Abdel Fattah al-Sissi", "Président", "republique"]
            ]
        },

        israel: {
            name: "Israël", note: "Depuis la proclamation de l’État (1948). Les présidents de l’État sont chefs de l’État ; le Premier ministre ne l’est pas.",
            groups: { presidence: G("Présidence de l’État d’Israël", REP) },
            rows: [
                [1948, 1952, "Chaim Weizmann", "Président", "presidence"],
                [1952, 1963, "Yitzhak Ben-Zvi", "Président", "presidence"],
                [1963, 1973, "Zalman Shazar", "Président", "presidence"],
                [1973, 1978, "Ephraim Katzir", "Président", "presidence"],
                [1978, 1983, "Yitzhak Navon", "Président", "presidence"],
                [1983, 1993, "Chaim Herzog", "Président", "presidence"],
                [1993, 2000, "Ezer Weizman", "Président", "presidence"],
                [2000, 2007, "Moshe Katsav", "Président", "presidence"],
                [2007, 2014, "Shimon Peres", "Président", "presidence"],
                [2014, 2021, "Reuven Rivlin", "Président", "presidence"],
                [2021, null, "Isaac Herzog", "Président", "presidence"]
            ]
        },
        russie: {
            name: "Russie",
            note: "Depuis la dynastie des Romanov (1613). Pour l’URSS, la liste donne le chef formel de l’État (président du Comité exécutif, puis du Présidium du Soviet suprême) : Lénine et Staline n’exerçaient pas cette fonction. Dates : celles de la fonction, avec les intérims.",
            groups: {
                romanov: G("Dynastie des Romanov (tsars puis empereurs)", "#ede9fe"),
                provisoire: G("Gouvernement provisoire (1917)", "#e0e7ff"),
                urss: G("Union soviétique (URSS)", "#fecaca"),
                federation: G("Fédération de Russie", REP)
            },
            rows: [
                [1613, 1645, "Michel Ier Romanov", "Tsar de Russie", "romanov"],
                [1645, 1676, "Alexis Ier", "Tsar de Russie", "romanov"],
                [1676, 1682, "Fédor III", "Tsar de Russie", "romanov"],
                [1682, 1696, "Ivan V et Pierre Ier", "Tsars (co-souverains)", "romanov"],
                [1696, 1725, "Pierre Ier le Grand", "Tsar, puis empereur de toutes les Russies (1721)", "romanov"],
                [1725, 1727, "Catherine Ire", "Impératrice", "romanov"],
                [1727, 1730, "Pierre II", "Empereur", "romanov"],
                [1730, 1740, "Anne Ire", "Impératrice", "romanov"],
                [1740, 1741, "Ivan VI", "Empereur", "romanov"],
                [1741, 1762, "Élisabeth Ire", "Impératrice", "romanov"],
                [1762, 1762, "Pierre III", "Empereur", "romanov"],
                [1762, 1796, "Catherine II la Grande", "Impératrice", "romanov"],
                [1796, 1801, "Paul Ier", "Empereur", "romanov"],
                [1801, 1825, "Alexandre Ier", "Empereur", "romanov"],
                [1825, 1855, "Nicolas Ier", "Empereur", "romanov"],
                [1855, 1881, "Alexandre II", "Empereur", "romanov"],
                [1881, 1894, "Alexandre III", "Empereur", "romanov"],
                [1894, 1917, "Nicolas II", "Empereur (abdication en mars 1917)", "romanov"],
                [1917, 1917, "Gueorgui Lvov", "Président du gouvernement provisoire", "provisoire"],
                [1917, 1917, "Alexandre Kerenski", "Président du gouvernement provisoire", "provisoire"],
                [1917, 1919, "Iakov Sverdlov", "Président du Comité exécutif central panrusse (chef formel de l’État)", "urss"],
                [1919, 1946, "Mikhaïl Kalinine", "Président du Comité exécutif central (1919-1938), puis du Présidium du Soviet suprême (1938-1946)", "urss"],
                [1946, 1953, "Nikolaï Chvernik", "Président du Présidium du Soviet suprême", "urss"],
                [1953, 1960, "Kliment Vorochilov", "Président du Présidium du Soviet suprême", "urss"],
                [1960, 1964, "Leonid Brejnev", "Président du Présidium du Soviet suprême", "urss"],
                [1964, 1965, "Anastase Mikoyan", "Président du Présidium du Soviet suprême", "urss"],
                [1965, 1977, "Nikolaï Podgorny", "Président du Présidium du Soviet suprême", "urss"],
                [1977, 1982, "Leonid Brejnev", "Président du Présidium du Soviet suprême", "urss"],
                [1982, 1983, "Vassili Kouznetsov", "Président par intérim", "urss"],
                [1983, 1984, "Iouri Andropov", "Président du Présidium du Soviet suprême", "urss"],
                [1984, 1984, "Vassili Kouznetsov", "Président par intérim", "urss"],
                [1984, 1985, "Konstantin Tchernenko", "Président du Présidium du Soviet suprême", "urss"],
                [1985, 1988, "Andreï Gromyko", "Président du Présidium du Soviet suprême", "urss"],
                [1988, 1991, "Mikhaïl Gorbatchev", "Président du Présidium du Soviet suprême, puis président de l’URSS (1990)", "urss"],
                [1991, 1999, "Boris Eltsine", "Président de la Russie", "federation"],
                [1999, 2008, "Vladimir Poutine", "Président (intérim fin 1999, élu en 2000)", "federation"],
                [2008, 2012, "Dmitri Medvedev", "Président", "federation"],
                [2012, null, "Vladimir Poutine", "Président (de nouveau depuis 2012)", "federation"]
            ]
        },

        chine: {
            name: "Chine",
            note: "Depuis la proclamation de la République populaire de Chine (1949). Ni les empereurs ni la République de Chine (1912-1949) ne sont donnés. Entre 1975 et 1978, aucun chef de l’État n’est nommé dans cette liste.",
            groups: { prc: G("République populaire de Chine", "#fee2e2") },
            rows: [
                [1949, 1959, "Mao Zedong", "Président de la République populaire", "prc"],
                [1959, 1968, "Liu Shaoqi", "Président de la République populaire", "prc"],
                [1968, 1975, "Dong Biwu", "Président par intérim", "prc"],
                [1978, 1983, "Ye Jianying", "Président du Comité permanent de l’Assemblée nationale populaire (chef de l’État)", "prc"],
                [1983, 1988, "Li Xiannian", "Président de la République", "prc"],
                [1988, 1993, "Yang Shangkun", "Président de la République", "prc"],
                [1993, 2003, "Jiang Zemin", "Président de la République", "prc"],
                [2003, 2013, "Hu Jintao", "Président de la République", "prc"],
                [2013, null, "Xi Jinping", "Président de la République", "prc"]
            ]
        },

        iran: {
            name: "Iran",
            note: "Depuis la dynastie qajare (1796). Depuis 1979, le chef de l’État est le Guide suprême ; le président de la République est chef du gouvernement et n’est pas donné ici.",
            groups: {
                qajar: G("Dynastie qajare", "#fef3c7"), pahlavi: G("Dynastie Pahlavi", "#e0e7ff"),
                islamique: G("République islamique (Guide suprême)", REP)
            },
            rows: [
                [1796, 1797, "Agha Mohammad Khan", "Chah", "qajar"],
                [1797, 1834, "Fath-Ali Chah", "Chah", "qajar"],
                [1834, 1848, "Mohammad Chah", "Chah", "qajar"],
                [1848, 1896, "Naser al-Din Chah", "Chah", "qajar"],
                [1896, 1907, "Mozaffar al-Din Chah", "Chah", "qajar"],
                [1907, 1909, "Mohammad Ali Chah", "Chah", "qajar"],
                [1909, 1925, "Ahmad Chah", "Chah", "qajar"],
                [1925, 1941, "Reza Chah", "Chah, fondateur de la dynastie Pahlavi", "pahlavi"],
                [1941, 1979, "Mohammad Reza Chah", "Chah", "pahlavi"],
                [1979, 1989, "Ruhollah Khomeini", "Guide suprême de la révolution", "islamique"],
                [1989, 2026, "Ali Khamenei", "Guide suprême", "islamique"],
                [2026, null, "Mojtaba Khamenei", "Guide suprême (successeur d’Ali Khamenei)", "islamique"]
            ]
        },

        ukraine: {
            name: "Ukraine",
            note: "Depuis l’indépendance (1991). Liste des présidents (un intérim en 2014 est donné).",
            groups: { presidence: G("Présidence de la République", REP) },
            rows: [
                [1991, 1994, "Léonid Kravtchouk", "Président", "presidence"],
                [1994, 2005, "Leonid Koutchma", "Président", "presidence"],
                [2005, 2010, "Viktor Iouchtchenko", "Président", "presidence"],
                [2010, 2014, "Viktor Ianoukovytch", "Président", "presidence"],
                [2014, 2014, "Oleksandr Tchynov", "Président par intérim", "presidence"],
                [2014, 2019, "Petro Porochenko", "Président", "presidence"],
                [2019, null, "Volodymyr Zelensky", "Président", "presidence"]
            ]
        },

        pologne: {
            name: "Pologne",
            note: "Depuis 1990 : présidents de la République, élus au suffrage universel direct.",
            groups: { presidence: G("Présidence de la République", REP) },
            rows: [
                [1990, 1995, "Lech Wałęsa", "Président", "presidence"],
                [1995, 2005, "Aleksander Kwaśniewski", "Président", "presidence"],
                [2005, 2010, "Lech Kaczyński", "Président", "presidence"],
                [2010, 2015, "Bronisław Komorowski", "Président", "presidence"],
                [2015, 2025, "Andrzej Duda", "Président", "presidence"],
                [2025, null, "Karol Nawrocki", "Président", "presidence"]
            ]
        },

        coree_du_sud: {
            name: "Corée du Sud",
            note: "Depuis la proclamation de la République de Corée (1948). Les intérims ne sont pas donnés.",
            groups: {
                republique1: G("Première et Deuxième Républiques (1948-1961)", REP),
                autoritaire: G("Régimes autoritaires (1961-1987)", MIL),
                republique2: G("République actuelle (depuis 1987)", REP)
            },
            rows: [
                [1948, 1960, "Syngman Rhee", "Président", "republique1"],
                [1960, 1962, "Yun Po-seon", "Président", "republique1"],
                [1963, 1979, "Park Chung-hee", "Président", "autoritaire"],
                [1979, 1980, "Choi Kyu-hah", "Président", "autoritaire"],
                [1980, 1988, "Chun Doo-hwan", "Président", "autoritaire"],
                [1988, 1993, "Roh Tae-woo", "Président", "republique2"],
                [1993, 1998, "Kim Young-sam", "Président", "republique2"],
                [1998, 2003, "Kim Dae-jung", "Président", "republique2"],
                [2003, 2008, "Roh Moo-hyun", "Président", "republique2"],
                [2008, 2013, "Lee Myung-bak", "Président", "republique2"],
                [2013, 2017, "Park Geun-hye", "Présidente", "republique2"],
                [2017, 2022, "Moon Jae-in", "Président", "republique2"],
                [2022, 2025, "Yoon Suk-yeol", "Président (destitué en avril 2025)", "republique2"],
                [2025, null, "Lee Jae-myung", "Président", "republique2"]
            ]
        },

        afrique_du_sud: {
            name: "Afrique du Sud",
            note: "Depuis la présidence de la République (1984). Les présidents de l’apartheid sont en gris.",
            groups: {
                apartheid: G("Présidence sous l’apartheid (1984-1994)", MIL),
                democratie: G("Démocratie (depuis 1994)", REP)
            },
            rows: [
                [1984, 1989, "Pieter Willem Botha", "Président", "apartheid"],
                [1989, 1994, "Frederik de Klerk", "Président", "apartheid"],
                [1994, 1999, "Nelson Mandela", "Président", "democratie"],
                [1999, 2008, "Thabo Mbeki", "Président", "democratie"],
                [2008, 2009, "Kgalema Motlanthe", "Président par intérim puis président", "democratie"],
                [2009, 2018, "Jacob Zuma", "Président", "democratie"],
                [2018, null, "Cyril Ramaphosa", "Président", "democratie"]
            ]
        },

        nigeria: {
            name: "Nigeria",
            note: "Depuis l’indépendance (1960) : premier président en 1963, puis régimes militaires et civils. Les chefs militaires sont en gris.",
            groups: {
                civil1: G("République civile (1963-1966)", REP),
                militaire1: G("Régimes militaires (1966-1979)", MIL),
                civil2: G("République civile (1979-1983)", REP),
                militaire2: G("Régimes militaires (1983-1999)", MIL),
                civil3: G("République civile (depuis 1999)", REP)
            },
            rows: [
                [1963, 1966, "Nnamdi Azikiwe", "Président", "civil1"],
                [1966, 1966, "Johnson Aguiyi-Ironsi", "Chef militaire", "militaire1"],
                [1966, 1975, "Yakubu Gowon", "Chef militaire", "militaire1"],
                [1975, 1976, "Murtala Mohammed", "Chef militaire", "militaire1"],
                [1976, 1979, "Olusegun Obasanjo", "Chef militaire", "militaire1"],
                [1979, 1983, "Shehu Shagari", "Président", "civil2"],
                [1983, 1985, "Muhammadu Buhari", "Chef militaire", "militaire2"],
                [1985, 1993, "Ibrahim Babangida", "Chef militaire", "militaire2"],
                [1993, 1993, "Ernest Shonekan", "Chef du gouvernement intérimaire", "militaire2"],
                [1993, 1998, "Sani Abacha", "Chef militaire", "militaire2"],
                [1998, 1999, "Abdulsalami Abubakar", "Chef militaire", "militaire2"],
                [1999, 2007, "Olusegun Obasanjo", "Président élu", "civil3"],
                [2007, 2010, "Umaru Musa Yar’Adua", "Président", "civil3"],
                [2010, 2015, "Goodluck Jonathan", "Président", "civil3"],
                [2015, 2023, "Muhammadu Buhari", "Président", "civil3"],
                [2023, null, "Bola Tinubu", "Président", "civil3"]
            ]
        },

        arabie_saoudite: {
            name: "Arabie saoudite",
            note: "Depuis la fondation du royaume (1932). Les rois sont chefs de l’État.",
            groups: { saoud: G("Maison de Saoud", "#d1fae5") },
            rows: [
                [1932, 1953, "Abdelaziz Ibn Saoud", "Roi", "saoud"],
                [1953, 1964, "Saoud ben Abdelaziz", "Roi", "saoud"],
                [1964, 1975, "Fayçal ben Abdelaziz", "Roi", "saoud"],
                [1975, 1982, "Khalid ben Abdelaziz", "Roi", "saoud"],
                [1982, 2005, "Fahd ben Abdelaziz", "Roi", "saoud"],
                [2005, 2015, "Abdallah ben Abdelaziz", "Roi", "saoud"],
                [2015, null, "Salmane ben Abdelaziz", "Roi", "saoud"]
            ]
        },

        indonesie: {
            name: "Indonésie",
            note: "Depuis la proclamation de l’indépendance (1945). Les intérims ne sont pas donnés.",
            groups: {
                sukarno: G("Présidence de Sukarno (1945-1967)", REP),
                suharto: G("Nouvel Ordre de Suharto (1967-1998)", MIL),
                reformes: G("Réformes (depuis 1998)", REP)
            },
            rows: [
                [1945, 1967, "Sukarno", "Président", "sukarno"],
                [1967, 1998, "Suharto", "Président", "suharto"],
                [1998, 1999, "B. J. Habibie", "Président", "reformes"],
                [1999, 2001, "Abdurrahman Wahid", "Président", "reformes"],
                [2001, 2004, "Megawati Sukarnoputri", "Présidente", "reformes"],
                [2004, 2014, "Susilo Bambang Yudhoyono", "Président", "reformes"],
                [2014, 2024, "Joko Widodo", "Président", "reformes"],
                [2024, null, "Prabowo Subianto", "Président", "reformes"]
            ]
        },

        pakistan: {
            name: "Pakistan",
            note: "Depuis la première présidence (1956). Les régimes militaires sont en gris ; les intérims ne sont pas tous donnés.",
            groups: {
                civil1: G("Première République (1956-1958)", REP),
                militaire1: G("Régimes militaires (1958-1971)", MIL),
                civil2: G("Présidence civile (1971-1978)", REP),
                militaire2: G("Régime de Zia-ul-Haq (1978-1988)", MIL),
                civil3: G("Présidence civile (depuis 1988)", REP)
            },
            rows: [
                [1956, 1958, "Iskander Mirza", "Président", "civil1"],
                [1958, 1969, "Ayub Khan", "Président (régime militaire)", "militaire1"],
                [1969, 1971, "Yahya Khan", "Président (régime militaire)", "militaire1"],
                [1971, 1973, "Zulfikar Ali Bhutto", "Président", "civil2"],
                [1973, 1978, "Fazal Ilahi Chaudhry", "Président", "civil2"],
                [1978, 1988, "Muhammad Zia-ul-Haq", "Président", "militaire2"],
                [1988, 1993, "Ghulam Ishaq Khan", "Président", "civil3"],
                [1993, 1997, "Farooq Leghari", "Président", "civil3"],
                [1998, 2001, "Mohammad Rafiq Tarar", "Président", "civil3"],
                [2001, 2008, "Pervez Musharraf", "Président (régime militaire)", "militaire2"],
                [2008, 2013, "Asif Ali Zardari", "Président", "civil3"],
                [2013, 2018, "Mamnoon Hussain", "Président", "civil3"],
                [2018, 2023, "Arif Alvi", "Président", "civil3"],
                [2023, 2024, "Sadiq Sanjrani", "Président par intérim", "civil3"],
                [2024, null, "Asif Ali Zardari", "Président (de nouveau élu en 2024)", "civil3"]
            ]
        },

        algerie: {
            name: "Algérie",
            note: "Depuis l’indépendance (1962). Liste des présidents de la République ; les intérims ne sont pas donnés.",
            groups: {
                fln: G("Ère du FLN (1963-1992)", REP),
                ouvert: G("Présidence depuis 1992", REP)
            },
            rows: [
                [1963, 1965, "Ahmed Ben Bella", "Président", "fln"],
                [1965, 1978, "Houari Boumediene", "Président", "fln"],
                [1979, 1992, "Chadli Bendjedid", "Président", "fln"],
                [1992, 1992, "Mohamed Boudiaf", "Président du Haut Comité d’État", "ouvert"],
                [1992, 1994, "Ali Kafi", "Président du Haut Comité d’État", "ouvert"],
                [1994, 1999, "Liamine Zéroual", "Président", "ouvert"],
                [1999, 2019, "Abdelaziz Bouteflika", "Président", "ouvert"],
                [2019, null, "Abdelmadjid Tebboune", "Président", "ouvert"]
            ]
        },

        vatican: {
            name: "Papes (Saint-Siège)", note: "Depuis saint Pierre (vers 30). Le pape est d’abord chef de l’Église : il n’est chef d’État que pour les États pontificaux (756-1870) et pour la Cité du Vatican (depuis 1929). Les dates des premiers siècles sont approximatives. Le drapeau indique le pays d’origine (les papes des premiers siècles sont souvent d’origine incertaine). Les antipapes, non reconnus par l’Église, sont séparés dans leur propre groupe. Les numéros et les noms de naissance viennent de Wikipédia (en) : cette liste compte Benoît IX trois fois, d’où 267 numéros pour 265 papes. Les noms de naissance sont absents pour les premiers papes.",
            groups: {
                antiquite: G("Papes des premiers siècles (jusqu’en 590)", "#fef3c7"),
                moyen_age: G("Haut Moyen Âge (590-1046)", "#e0e7ff"),
                reforme: G("Réforme grégorienne et Moyen Âge central (1046-1305)", "#dbeafe"),
                avignon: G("Papauté d’Avignon (1305-1377)", "#ede9fe"),
                schisme: G("Grand Schisme (1378-1417)", "#fce7f3"),
                renaissance: G("Renaissance (1417-1545)", "#d1fae5"),
                contre_reforme: G("Contre-Réforme et Ancien Régime (1545-1799)", "#fed7aa"),
                restauration: G("Révolution, Empire et Restauration (1800-1846)", "#e5e7eb"),
                etats_pontificaux: G("États pontificaux (1846-1870)", "#fde68a"),
                prisonniers: G("Papes « prisonniers » du Vatican (1878-1922)", "#bae6fd"),
                vatican: G("Papes du XXe siècle à aujourd’hui (Cité du Vatican depuis 1929)", REP),
                antipapes: G("Antipapes (non reconnus)", MIL)
            },
            rows: [
                [30, 64, "Pierre", "Pape", "antiquite", null, "n° 1 · 🇮🇱 Israël", "Simon bar Jonah"],
                [67, 76, "Lin", "Pape", "antiquite", null, "n° 2 · 🇮🇹 Italie", null],
                [76, 88, "Anaclet", "Pape", "antiquite", null, "n° 3 · 🇮🇹 Italie", null],
                [88, 97, "Clément Ier", "Pape", "antiquite", null, "n° 4 · 🇮🇹 Italie", null],
                [97, 105, "Évariste", "Pape", "antiquite", null, "n° 5 · 🇬🇷 Grèce", null],
                [105, 115, "Alexandre Ier", "Pape", "antiquite", null, "n° 6 · 🇮🇹 Italie", null],
                [115, 125, "Sixte Ier", "Pape", "antiquite", null, "n° 7 · 🇮🇹 Italie", null],
                [125, 136, "Télesphore", "Pape", "antiquite", null, "n° 8 · 🇬🇷 Grèce", null],
                [136, 140, "Hygin", "Pape", "antiquite", null, "n° 9 · 🇬🇷 Grèce", null],
                [140, 155, "Pie Ier", "Pape", "antiquite", null, "n° 10 · 🇮🇹 Italie", null],
                [155, 166, "Anicet", "Pape", "antiquite", null, "n° 11 · 🇸🇾 Syrie", null],
                [166, 175, "Soter", "Pape", "antiquite", null, "n° 12 · 🇮🇹 Italie", null],
                [175, 189, "Éleuthère", "Pape", "antiquite", null, "n° 13 · 🇬🇷 Grèce", null],
                [189, 199, "Victor Ier", "Pape", "antiquite", null, "n° 14 · 🌍 Afrique du Nord", null],
                [199, 217, "Zéphyrin", "Pape", "antiquite", null, "n° 15 · 🇮🇹 Italie", null],
                [217, 222, "Calliste Ier", "Pape", "antiquite", null, "n° 16 · 🇮🇹 Italie", null],
                [222, 230, "Urbain Ier", "Pape", "antiquite", null, "n° 17 · 🇮🇹 Italie", null],
                [230, 235, "Pontien", "Pape", "antiquite", null, "n° 18 · 🇮🇹 Italie", null],
                [235, 236, "Anthère", "Pape", "antiquite", null, "n° 19 · 🇬🇷 Grèce", null],
                [236, 250, "Fabien", "Pape", "antiquite", null, "n° 20 · 🇮🇹 Italie", null],
                [251, 253, "Corneille", "Pape", "antiquite", null, "n° 21 · 🇮🇹 Italie", null],
                [253, 254, "Lucius Ier", "Pape", "antiquite", null, "n° 22 · 🇮🇹 Italie", null],
                [254, 257, "Étienne Ier", "Pape", "antiquite", null, "n° 23 · 🇮🇹 Italie", null],
                [257, 258, "Sixte II", "Pape", "antiquite", null, "n° 24 · 🇬🇷 Grèce", null],
                [259, 268, "Denys", "Pape", "antiquite", null, "n° 25 · 🇮🇹 Italie", null],
                [269, 274, "Félix Ier", "Pape", "antiquite", null, "n° 26 · 🇮🇹 Italie", null],
                [275, 283, "Eutychien", "Pape", "antiquite", null, "n° 27 · 🇮🇹 Italie", null],
                [283, 296, "Caius", "Pape", "antiquite", null, "n° 28 · 🇭🇷 Dalmatie", null],
                [296, 304, "Marcellin", "Pape", "antiquite", null, "n° 29 · 🇮🇹 Italie", null],
                [308, 309, "Marcel Ier", "Pape", "antiquite", null, "n° 30 · 🇮🇹 Italie", null],
                [309, 310, "Eusèbe", "Pape", "antiquite", null, "n° 31 · 🇬🇷 Grèce", null],
                [311, 314, "Melchiade", "Pape", "antiquite", null, "n° 32 · 🌍 Afrique du Nord", null],
                [314, 335, "Sylvestre Ier", "Pape", "antiquite", null, "n° 33 · 🇮🇹 Italie", null],
                [336, 336, "Marc", "Pape", "antiquite", null, "n° 34 · 🇮🇹 Italie", null],
                [337, 352, "Jules Ier", "Pape", "antiquite", null, "n° 35 · 🇮🇹 Italie", null],
                [352, 366, "Libère", "Pape", "antiquite", null, "n° 36 · 🇮🇹 Italie", null],
                [366, 384, "Damase Ier", "Pape", "antiquite", null, "n° 37 · 🇪🇸 Espagne", null],
                [384, 399, "Sirice", "Pape", "antiquite", null, "n° 38 · 🇮🇹 Italie", null],
                [399, 401, "Anastase Ier", "Pape", "antiquite", null, "n° 39 · 🇮🇹 Italie", null],
                [401, 417, "Innocent Ier", "Pape", "antiquite", null, "n° 40 · 🇮🇹 Italie", null],
                [417, 418, "Zosime", "Pape", "antiquite", null, "n° 41 · 🇬🇷 Grèce", null],
                [418, 422, "Boniface Ier", "Pape", "antiquite", null, "n° 42 · 🇮🇹 Italie", null],
                [422, 432, "Célestin Ier", "Pape", "antiquite", null, "n° 43 · 🇮🇹 Italie", null],
                [432, 440, "Sixte III", "Pape", "antiquite", null, "n° 44 · 🇮🇹 Italie", null],
                [440, 461, "Léon Ier le Grand", "Pape", "antiquite", null, "n° 45 · 🇮🇹 Italie", null],
                [461, 468, "Hilaire", "Pape", "antiquite", null, "n° 46 · 🇮🇹 Italie", null],
                [468, 483, "Simplice", "Pape", "antiquite", null, "n° 47 · 🇮🇹 Italie", null],
                [483, 492, "Félix III", "Pape", "antiquite", null, "n° 48 · 🇮🇹 Italie", null],
                [492, 496, "Gélase Ier", "Pape", "antiquite", null, "n° 49 · 🌍 Afrique du Nord", null],
                [496, 498, "Anastase II", "Pape", "antiquite", null, "n° 50 · 🇮🇹 Italie", null],
                [498, 514, "Symmaque", "Pape", "antiquite", null, "n° 51 · 🇮🇹 Italie", null],
                [514, 523, "Hormisdas", "Pape", "antiquite", null, "n° 52 · 🇮🇹 Italie", null],
                [523, 526, "Jean Ier", "Pape", "antiquite", null, "n° 53 · 🇮🇹 Italie", null],
                [526, 530, "Félix IV", "Pape", "antiquite", null, "n° 54 · 🇮🇹 Italie", null],
                [530, 532, "Boniface II", "Pape", "antiquite", null, "n° 55 · 🇮🇹 Italie", null],
                [533, 535, "Jean II", "Pape", "antiquite", null, "n° 56 · 🇮🇹 Italie", "Mercurius"],
                [535, 536, "Agapet Ier", "Pape", "antiquite", null, "n° 57 · 🇮🇹 Italie", null],
                [536, 537, "Silvère", "Pape", "antiquite", null, "n° 58 · 🇮🇹 Italie", null],
                [537, 555, "Vigile", "Pape", "antiquite", null, "n° 59 · 🇮🇹 Italie", null],
                [556, 561, "Pélage Ier", "Pape", "antiquite", null, "n° 60 · 🇮🇹 Italie", null],
                [561, 574, "Jean III", "Pape", "antiquite", null, "n° 61 · 🇮🇹 Italie", "Catelinus"],
                [575, 579, "Benoît Ier", "Pape", "antiquite", null, "n° 62 · 🇮🇹 Italie", null],
                [579, 590, "Pélage II", "Pape", "antiquite", null, "n° 63 · 🇮🇹 Italie", null],
                [590, 604, "Grégoire Ier le Grand", "Pape", "moyen_age", null, "n° 64 · 🇮🇹 Italie", null],
                [604, 606, "Sabinien", "Pape", "moyen_age", null, "n° 65 · 🇮🇹 Italie", null],
                [607, 607, "Boniface III", "Pape", "moyen_age", null, "n° 66 · 🇮🇹 Italie", null],
                [608, 615, "Boniface IV", "Pape", "moyen_age", null, "n° 67 · 🇮🇹 Italie", null],
                [615, 618, "Adéodat Ier", "Pape", "moyen_age", null, "n° 68 · 🇮🇹 Italie", null],
                [619, 625, "Boniface V", "Pape", "moyen_age", null, "n° 69 · 🇮🇹 Italie", null],
                [625, 638, "Honorius Ier", "Pape", "moyen_age", null, "n° 70 · 🇮🇹 Italie", null],
                [640, 640, "Séverin", "Pape", "moyen_age", null, "n° 71 · 🇮🇹 Italie", null],
                [640, 642, "Jean IV", "Pape", "moyen_age", null, "n° 72 · 🇭🇷 Dalmatie", null],
                [642, 649, "Théodore Ier", "Pape", "moyen_age", null, "n° 73 · 🇵🇸 Palestine", null],
                [649, 655, "Martin Ier", "Pape", "moyen_age", null, "n° 74 · 🇮🇹 Italie", null],
                [654, 657, "Eugène Ier", "Pape", "moyen_age", null, "n° 75 · 🇮🇹 Italie", null],
                [657, 672, "Vitalien", "Pape", "moyen_age", null, "n° 76 · 🇮🇹 Italie", null],
                [672, 676, "Adéodat II", "Pape", "moyen_age", null, "n° 77 · 🇮🇹 Italie", null],
                [676, 678, "Donus", "Pape", "moyen_age", null, "n° 78 · 🇮🇹 Italie", null],
                [678, 681, "Agathon", "Pape", "moyen_age", null, "n° 79 · 🇮🇹 Italie", null],
                [682, 683, "Léon II", "Pape", "moyen_age", null, "n° 80 · 🇮🇹 Italie", null],
                [684, 685, "Benoît II", "Pape", "moyen_age", null, "n° 81 · 🇮🇹 Italie", null],
                [685, 686, "Jean V", "Pape", "moyen_age", null, "n° 82 · 🇸🇾 Syrie", null],
                [686, 687, "Conon", "Pape", "moyen_age", null, "n° 83 · 🇬🇷 Grèce", null],
                [687, 701, "Serge Ier", "Pape", "moyen_age", null, "n° 84 · 🇮🇹 Italie", null],
                [701, 705, "Jean VI", "Pape", "moyen_age", null, "n° 85 · 🇬🇷 Grèce", null],
                [705, 707, "Jean VII", "Pape", "moyen_age", null, "n° 86 · 🇬🇷 Grèce", null],
                [708, 708, "Sisinnius", "Pape", "moyen_age", null, "n° 87 · 🇸🇾 Syrie", null],
                [708, 715, "Constantin", "Pape", "moyen_age", null, "n° 88 · 🇸🇾 Syrie", null],
                [715, 731, "Grégoire II", "Pape", "moyen_age", null, "n° 89 · 🇮🇹 Italie", null],
                [731, 741, "Grégoire III", "Pape", "moyen_age", null, "n° 90 · 🇸🇾 Syrie", null],
                [741, 752, "Zacharie", "Pape", "moyen_age", null, "n° 91 · 🇬🇷 Grèce", "Zacharias"],
                [752, 757, "Étienne II", "Pape", "moyen_age", null, "n° 92 · 🇮🇹 Italie", "Stephanus"],
                [757, 767, "Paul Ier", "Pape", "moyen_age", null, "n° 93 · 🇮🇹 Italie", "Paulus"],
                [768, 772, "Étienne III", "Pape", "moyen_age", null, "n° 94 · 🇮🇹 Italie", "Stephanus"],
                [772, 795, "Adrien Ier", "Pape", "moyen_age", null, "n° 95 · 🇮🇹 Italie", "Hadrianus"],
                [795, 816, "Léon III", "Pape", "moyen_age", null, "n° 96 · 🇮🇹 Italie", "Leo"],
                [816, 817, "Étienne IV", "Pape", "moyen_age", null, "n° 97 · 🇮🇹 Italie", "Stephanus"],
                [817, 824, "Pascal Ier", "Pape", "moyen_age", null, "n° 98 · 🇮🇹 Italie", "Paschalis"],
                [824, 827, "Eugène II", "Pape", "moyen_age", null, "n° 99 · 🇮🇹 Italie", "Eugenius"],
                [827, 827, "Valentin", "Pape", "moyen_age", null, "n° 100 · 🇮🇹 Italie", "Valentinus"],
                [827, 844, "Grégoire IV", "Pape", "moyen_age", null, "n° 101 · 🇮🇹 Italie", "Gregorius"],
                [844, 847, "Serge II", "Pape", "moyen_age", null, "n° 102 · 🇮🇹 Italie", "Sergius"],
                [847, 855, "Léon IV", "Pape", "moyen_age", null, "n° 103 · 🇮🇹 Italie", "Leo"],
                [855, 858, "Benoît III", "Pape", "moyen_age", null, "n° 104 · 🇮🇹 Italie", "Benedictus"],
                [858, 867, "Nicolas Ier le Grand", "Pape", "moyen_age", null, "n° 105 · 🇮🇹 Italie", "Nicolaus"],
                [867, 872, "Adrien II", "Pape", "moyen_age", null, "n° 106 · 🇮🇹 Italie", "Hadrianus"],
                [872, 882, "Jean VIII", "Pape", "moyen_age", null, "n° 107 · 🇮🇹 Italie", "Ioannes"],
                [882, 884, "Marin Ier", "Pape", "moyen_age", null, "n° 108 · 🇮🇹 Italie", "Marinus"],
                [884, 885, "Adrien III", "Pape", "moyen_age", null, "n° 109 · 🇮🇹 Italie", "Hadrianus"],
                [885, 891, "Étienne V", "Pape", "moyen_age", null, "n° 110 · 🇮🇹 Italie", "Stephanus"],
                [891, 896, "Formose", "Pape", "moyen_age", null, "n° 111 · 🇵🇹 Portugal", "Formosus"],
                [896, 896, "Boniface VI", "Pape", "moyen_age", null, "n° 112 · 🇮🇹 Italie", "Bonifatius"],
                [896, 897, "Étienne VI", "Pape", "moyen_age", null, "n° 113 · 🇮🇹 Italie", "Stephanus"],
                [897, 897, "Romain", "Pape", "moyen_age", null, "n° 114 · 🇮🇹 Italie", "Romanus"],
                [897, 897, "Théodore II", "Pape", "moyen_age", null, "n° 115 · 🇮🇹 Italie", "Theodorus"],
                [898, 900, "Jean IX", "Pape", "moyen_age", null, "n° 116 · 🇮🇹 Italie", "Ioannes"],
                [900, 903, "Benoît IV", "Pape", "moyen_age", null, "n° 117 · 🇮🇹 Italie", "Benedictus"],
                [903, 903, "Léon V", "Pape", "moyen_age", null, "n° 118 · 🇮🇹 Italie", "Leo"],
                [903, 904, "Christophe", "Antipape", "antipapes", null, "🇮🇹 Italie", null],
                [904, 911, "Serge III", "Pape", "moyen_age", null, "n° 119 · 🇮🇹 Italie", "Sergius"],
                [911, 913, "Anastase III", "Pape", "moyen_age", null, "n° 120 · 🇮🇹 Italie", "Anastasius"],
                [913, 914, "Landon", "Pape", "moyen_age", null, "n° 121 · 🇮🇹 Italie", "Landus"],
                [914, 928, "Jean X", "Pape", "moyen_age", null, "n° 122 · 🇮🇹 Italie", "Ioannes"],
                [928, 928, "Léon VI", "Pape", "moyen_age", null, "n° 123 · 🇮🇹 Italie", "Leo"],
                [928, 931, "Étienne VII", "Pape", "moyen_age", null, "n° 124 · 🇮🇹 Italie", "Stephanus de Gabrielli"],
                [931, 935, "Jean XI", "Pape", "moyen_age", null, "n° 125 · 🇮🇹 Italie", "Ioannes"],
                [936, 939, "Léon VII", "Pape", "moyen_age", null, "n° 126 · 🇮🇹 Italie", "Leo"],
                [939, 942, "Étienne VIII", "Pape", "moyen_age", null, "n° 127 · 🇮🇹 Italie", "Stephanus"],
                [942, 946, "Marin II", "Pape", "moyen_age", null, "n° 128 · 🇮🇹 Italie", "Marinus"],
                [946, 955, "Agapet II", "Pape", "moyen_age", null, "n° 129 · 🇮🇹 Italie", "Agapitus"],
                [955, 964, "Jean XII", "Pape", "moyen_age", null, "n° 130 · 🇮🇹 Italie", "Ottaviano"],
                [963, 965, "Léon VIII", "Pape", "moyen_age", null, "n° 132 · 🇮🇹 Italie", "Leo"],
                [964, 966, "Benoît V", "Pape", "moyen_age", null, "n° 131 · 🇮🇹 Italie", "Benedetto"],
                [965, 972, "Jean XIII", "Pape", "moyen_age", null, "n° 133 · 🇮🇹 Italie", "Giovanni"],
                [973, 974, "Benoît VI", "Pape", "moyen_age", null, "n° 134 · 🇮🇹 Italie", "Benedetto"],
                [974, 983, "Benoît VII", "Pape", "moyen_age", null, "n° 135 · 🇮🇹 Italie", "Benedetto"],
                [983, 984, "Jean XIV", "Pape", "moyen_age", null, "n° 136 · 🇮🇹 Italie", "Pietro Canepanova"],
                [985, 996, "Jean XV", "Pape", "moyen_age", null, "n° 137 · 🇮🇹 Italie", "Giovanni di Gallina Alba"],
                [996, 999, "Grégoire V", "Pape", "moyen_age", null, "n° 138 · 🇩🇪 Allemagne", "Bruno von Kärnten"],
                [999, 1003, "Sylvestre II", "Pape", "moyen_age", null, "n° 139 · 🇫🇷 France", "Gerbert d'Aurillac"],
                [1003, 1003, "Jean XVII", "Pape", "moyen_age", null, "n° 140 · 🇮🇹 Italie", "Giovanni Sicco"],
                [1004, 1009, "Jean XVIII", "Pape", "moyen_age", null, "n° 141 · 🇮🇹 Italie", "Giovanni Fasano"],
                [1009, 1012, "Serge IV", "Pape", "moyen_age", null, "n° 142 · 🇮🇹 Italie", "Pietro Martino Boccadiporco"],
                [1012, 1024, "Benoît VIII", "Pape", "moyen_age", null, "n° 143 · 🇮🇹 Italie", "Teofilatto di Tuscolo"],
                [1024, 1032, "Jean XIX", "Pape", "moyen_age", null, "n° 144 · 🇮🇹 Italie", "Romano di Tuscolo"],
                [1032, 1044, "Benoît IX", "Pape", "moyen_age", null, "n° 145, 147 et 150 · 🇮🇹 Italie", "Teofilatto di Tuscolo"],
                [1045, 1045, "Silvestre III", "Pape", "reforme", null, "n° 146 · 🇮🇹 Italie", "Giovanni dei Crescenzi-Ottaviani"],
                [1045, 1046, "Grégoire VI", "Pape", "reforme", null, "n° 148 · 🇮🇹 Italie", "Giovanni Graziano Pierleoni"],
                [1046, 1047, "Clément II", "Pape", "reforme", null, "n° 149 · 🇩🇪 Allemagne", "Suidger von Morsleben-Hornburg"],
                [1048, 1048, "Damase II", "Pape", "reforme", null, "n° 151 · 🇩🇪 Allemagne", "Poppo von Brixen"],
                [1049, 1054, "Léon IX", "Pape", "reforme", null, "n° 152 · 🇫🇷 Alsace", "Bruno von Egisheim-Dagsburg"],
                [1055, 1057, "Victor II", "Pape", "reforme", null, "n° 153 · 🇩🇪 Allemagne", "Gebhard von Dollnstein-Hirschberg"],
                [1057, 1058, "Étienne IX", "Pape", "reforme", null, "n° 154 · 🇫🇷 France", "Friedrich Gozzelon von Lothringen"],
                [1058, 1061, "Nicolas II", "Pape", "reforme", null, "n° 155 · 🇫🇷 France", "Gerald de Bourgogne"],
                [1061, 1073, "Alexandre II", "Pape", "reforme", null, "n° 156 · 🇮🇹 Italie", "Anselmo da Baggio"],
                [1073, 1085, "Grégoire VII", "Pape", "reforme", null, "n° 157 · 🇮🇹 Italie", "Ildebrando di Soana"],
                [1086, 1087, "Victor III", "Pape", "reforme", null, "n° 158 · 🇮🇹 Italie", "Desiderio da Montecassino"],
                [1088, 1099, "Urbain II", "Pape", "reforme", null, "n° 159 · 🇫🇷 France", "Odon de Lagery"],
                [1099, 1118, "Pascal II", "Pape", "reforme", null, "n° 160 · 🇮🇹 Italie", "Raniero di Bleda"],
                [1118, 1119, "Gélase II", "Pape", "reforme", null, "n° 161 · 🇮🇹 Italie", "Giovanni Caetani"],
                [1119, 1124, "Calixte II", "Pape", "reforme", null, "n° 162 · 🇫🇷 France", "Gui de Bourgogne"],
                [1124, 1130, "Honorius II", "Pape", "reforme", null, "n° 163 · 🇮🇹 Italie", "Lamberto Scannabecchi da Fiagnano"],
                [1130, 1143, "Innocent II", "Pape", "reforme", null, "n° 164 · 🇮🇹 Italie", "Gregorio Papareschi"],
                [1143, 1144, "Célestin II", "Pape", "reforme", null, "n° 165 · 🇮🇹 Italie", "Guido Guelfuccio di Castello"],
                [1144, 1145, "Lucius II", "Pape", "reforme", null, "n° 166 · 🇮🇹 Italie", "Gherardo Caccianemici dall'Orso"],
                [1145, 1153, "Eugène III", "Pape", "reforme", null, "n° 167 · 🇮🇹 Italie", "Bernardo Pignatelli"],
                [1153, 1154, "Anastase IV", "Pape", "reforme", null, "n° 168 · 🇮🇹 Italie", "Corrado Demetri della Suburra"],
                [1154, 1159, "Adrien IV", "Pape", "reforme", null, "n° 169 · 🇬🇧 Angleterre", "Nicholas Breakspear"],
                [1159, 1181, "Alexandre III", "Pape", "reforme", null, "n° 170 · 🇮🇹 Italie", "Rolando Bandinelli"],
                [1181, 1185, "Lucius III", "Pape", "reforme", null, "n° 171 · 🇮🇹 Italie", "Ubaldo Allucignoli"],
                [1185, 1187, "Urbain III", "Pape", "reforme", null, "n° 172 · 🇮🇹 Italie", "Uberto Crivelli"],
                [1187, 1187, "Grégoire VIII", "Pape", "reforme", null, "n° 173 · 🇮🇹 Italie", "Alberto di Morra"],
                [1187, 1191, "Clément III", "Pape", "reforme", null, "n° 174 · 🇮🇹 Italie", "Paolo Scolari"],
                [1191, 1198, "Célestin III", "Pape", "reforme", null, "n° 175 · 🇮🇹 Italie", "Giacinto Bobone Orsini"],
                [1198, 1216, "Innocent III", "Pape", "reforme", null, "n° 176 · 🇮🇹 Italie", "Lotario dei Conti di Segni"],
                [1216, 1227, "Honorius III", "Pape", "reforme", null, "n° 177 · 🇮🇹 Italie", "Cencio Savelli"],
                [1227, 1241, "Grégoire IX", "Pape", "reforme", null, "n° 178 · 🇮🇹 Italie", "Ugolino dei Conti di Segni"],
                [1241, 1241, "Célestin IV", "Pape", "reforme", null, "n° 179 · 🇮🇹 Italie", "Goffredo Castiglioni"],
                [1243, 1254, "Innocent IV", "Pape", "reforme", null, "n° 180 · 🇮🇹 Italie", "Sinibaldo Fieschi"],
                [1254, 1261, "Alexandre IV", "Pape", "reforme", null, "n° 181 · 🇮🇹 Italie", "Rinaldo dei Conti di Segni"],
                [1261, 1264, "Urbain IV", "Pape", "reforme", null, "n° 182 · 🇫🇷 France", "Jacques Pantaléon"],
                [1265, 1268, "Clément IV", "Pape", "reforme", null, "n° 183 · 🇫🇷 France", "Gui Foucois"],
                [1271, 1276, "Grégoire X", "Pape", "reforme", null, "n° 184 · 🇮🇹 Italie", "Teobaldo Visconti"],
                [1276, 1276, "Innocent V", "Pape", "reforme", null, "n° 185 · 🇫🇷 Savoie", "Pierre de Tarentaise"],
                [1276, 1276, "Adrien V", "Pape", "reforme", null, "n° 186 · 🇮🇹 Italie", "Ottobuono Fieschi"],
                [1276, 1277, "Jean XXI", "Pape", "reforme", null, "n° 187 · 🇵🇹 Portugal", "Pedro Julião"],
                [1277, 1280, "Nicolas III", "Pape", "reforme", null, "n° 188 · 🇮🇹 Italie", "Giovanni Gaetano Orsini"],
                [1281, 1285, "Martin IV", "Pape", "reforme", null, "n° 189 · 🇫🇷 France", "Simon de Brion"],
                [1285, 1287, "Honorius IV", "Pape", "reforme", null, "n° 190 · 🇮🇹 Italie", "Giacomo Savelli"],
                [1288, 1292, "Nicolas IV", "Pape", "reforme", null, "n° 191 · 🇮🇹 Italie", "Girolamo Masci"],
                [1294, 1294, "Célestin V", "Pape", "reforme", null, "n° 192 · 🇮🇹 Italie", null],
                [1294, 1303, "Boniface VIII", "Pape", "reforme", null, "n° 193 · 🇮🇹 Italie", "Benedetto Caetani"],
                [1303, 1304, "Benoît XI", "Pape", "reforme", null, "n° 194 · 🇮🇹 Italie", "Niccolò Boccasini"],
                [1305, 1314, "Clément V", "Pape", "avignon", null, "n° 195 · 🇫🇷 France", "Raymond Bertrand de Got"],
                [1316, 1334, "Jean XXII", "Pape", "avignon", null, "n° 196 · 🇫🇷 France", "Jacques Duèze"],
                [1334, 1342, "Benoît XII", "Pape", "avignon", null, "n° 197 · 🇫🇷 France", "Jacques Fournier"],
                [1342, 1352, "Clément VI", "Pape", "avignon", null, "n° 198 · 🇫🇷 France", "Pierre Roger"],
                [1352, 1362, "Innocent VI", "Pape", "avignon", null, "n° 199 · 🇫🇷 France", "Étienne Aubert"],
                [1362, 1370, "Urbain V", "Pape", "avignon", null, "n° 200 · 🇫🇷 France", "Guillaume de Grimoard"],
                [1370, 1378, "Grégoire XI", "Pape", "avignon", null, "n° 201 · 🇫🇷 France", "Pierre Roger de Beaufort"],
                [1378, 1394, "Clément VII", "Antipape", "antipapes", null, "🇨🇭 Suisse (Genève)", null],
                [1378, 1389, "Urbain VI", "Pape", "schisme", null, "n° 202 · 🇮🇹 Italie", "Bartolomeo Prignano"],
                [1389, 1404, "Boniface IX", "Pape", "schisme", null, "n° 203 · 🇮🇹 Italie", "Pietro Cybo Tomacelli"],
                [1394, 1423, "Benoît XIII", "Antipape", "antipapes", null, "🇪🇸 Espagne", null],
                [1404, 1406, "Innocent VII", "Pape", "schisme", null, "n° 204 · 🇮🇹 Italie", "Cosimo Gentile Migliorati"],
                [1406, 1415, "Grégoire XII", "Pape", "schisme", null, "n° 205 · 🇮🇹 Italie", "Angelo Correr"],
                [1409, 1410, "Alexandre V", "Antipape", "antipapes", null, "🇬🇷 Grèce", null],
                [1410, 1415, "Jean XXIII", "Antipape", "antipapes", null, "🇮🇹 Italie", null],
                [1417, 1431, "Martin V", "Pape", "renaissance", null, "n° 206 · 🇮🇹 Italie", "Oddone Colonna"],
                [1431, 1447, "Eugène IV", "Pape", "renaissance", null, "n° 207 · 🇮🇹 Italie", "Gabriele Condulmer"],
                [1439, 1449, "Félix V", "Antipape", "antipapes", null, "🇫🇷 Savoie", null],
                [1447, 1455, "Nicolas V", "Pape", "renaissance", null, "n° 208 · 🇮🇹 Italie", "Tommaso Parentucelli"],
                [1455, 1458, "Calixte III", "Pape", "renaissance", null, "n° 209 · 🇪🇸 Espagne", "Alfons de Borja"],
                [1458, 1464, "Pie II", "Pape", "renaissance", null, "n° 210 · 🇮🇹 Italie", "Enea Silvio Bartolomeo Piccolomini"],
                [1464, 1471, "Paul II", "Pape", "renaissance", null, "n° 211 · 🇮🇹 Italie", "Pietro Barbo"],
                [1471, 1484, "Sixte IV", "Pape", "renaissance", null, "n° 212 · 🇮🇹 Italie", "Francesco della Rovere"],
                [1484, 1492, "Innocent VIII", "Pape", "renaissance", null, "n° 213 · 🇮🇹 Italie", "Giovanni Battista Cybo"],
                [1492, 1503, "Alexandre VI", "Pape", "renaissance", null, "n° 214 · 🇪🇸 Espagne", "Roderic Llançol i de Borja"],
                [1503, 1503, "Pie III", "Pape", "renaissance", null, "n° 215 · 🇮🇹 Italie", "Francesco Todeschini-Piccolomini"],
                [1503, 1513, "Jules II", "Pape", "renaissance", null, "n° 216 · 🇮🇹 Italie", "Giuliano della Rovere"],
                [1513, 1521, "Léon X", "Pape", "renaissance", null, "n° 217 · 🇮🇹 Italie", "Giovanni di Lorenzo de' Medici"],
                [1522, 1523, "Adrien VI", "Pape", "renaissance", null, "n° 218 · 🇳🇱 Pays-Bas", "Adriaan Floriszoon Boeyens"],
                [1523, 1534, "Clément VII", "Pape", "renaissance", null, "n° 219 · 🇮🇹 Italie", "Giulio di Giuliano de' Medici"],
                [1534, 1549, "Paul III", "Pape", "renaissance", null, "n° 220 · 🇮🇹 Italie", "Alessandro Farnese"],
                [1550, 1555, "Jules III", "Pape", "contre_reforme", null, "n° 221 · 🇮🇹 Italie", "Giovanni Maria Ciocchi del Monte"],
                [1555, 1555, "Marcel II", "Pape", "contre_reforme", null, "n° 222 · 🇮🇹 Italie", "Marcello Cervini degli Spannochi"],
                [1555, 1559, "Paul IV", "Pape", "contre_reforme", null, "n° 223 · 🇮🇹 Italie", "Gian Pietro Carafa"],
                [1559, 1565, "Pie IV", "Pape", "contre_reforme", null, "n° 224 · 🇮🇹 Italie", "Giovanni Angelo Medici"],
                [1566, 1572, "Pie V", "Pape", "contre_reforme", null, "n° 225 · 🇮🇹 Italie", "Antonio Ghislieri"],
                [1572, 1585, "Grégoire XIII", "Pape", "contre_reforme", null, "n° 226 · 🇮🇹 Italie", "Ugo Boncompagni"],
                [1585, 1590, "Sixte V", "Pape", "contre_reforme", null, "n° 227 · 🇮🇹 Italie", "Felice Piergentile"],
                [1590, 1590, "Urbain VII", "Pape", "contre_reforme", null, "n° 228 · 🇮🇹 Italie", "Giovanni Battista Castagna"],
                [1590, 1591, "Grégoire XIV", "Pape", "contre_reforme", null, "n° 229 · 🇮🇹 Italie", "Niccolò Sfondrati"],
                [1591, 1591, "Innocent IX", "Pape", "contre_reforme", null, "n° 230 · 🇮🇹 Italie", "Giovanni Antonio Facchinetti"],
                [1592, 1605, "Clément VIII", "Pape", "contre_reforme", null, "n° 231 · 🇮🇹 Italie", "Ippolito Aldobrandini"],
                [1605, 1605, "Léon XI", "Pape", "contre_reforme", null, "n° 232 · 🇮🇹 Italie", "Alessandro Ottaviano de' Medici"],
                [1605, 1621, "Paul V", "Pape", "contre_reforme", null, "n° 233 · 🇮🇹 Italie", "Camillo Borghese"],
                [1621, 1623, "Grégoire XV", "Pape", "contre_reforme", null, "n° 234 · 🇮🇹 Italie", "Alessandro Ludovisi"],
                [1623, 1644, "Urbain VIII", "Pape", "contre_reforme", null, "n° 235 · 🇮🇹 Italie", "Maffeo Vincenzo Barberini"],
                [1644, 1655, "Innocent X", "Pape", "contre_reforme", null, "n° 236 · 🇮🇹 Italie", "Giovanni Battista Pamphili"],
                [1655, 1667, "Alexandre VII", "Pape", "contre_reforme", null, "n° 237 · 🇮🇹 Italie", "Fabio Chigi"],
                [1667, 1669, "Clément IX", "Pape", "contre_reforme", null, "n° 238 · 🇮🇹 Italie", "Giulio Rospigliosi"],
                [1670, 1676, "Clément X", "Pape", "contre_reforme", null, "n° 239 · 🇮🇹 Italie", "Emilio Bonaventura Altieri"],
                [1676, 1689, "Innocent XI", "Pape", "contre_reforme", null, "n° 240 · 🇮🇹 Italie", "Benedetto Odescalchi"],
                [1689, 1691, "Alexandre VIII", "Pape", "contre_reforme", null, "n° 241 · 🇮🇹 Italie", "Pietro Vito Ottoboni"],
                [1691, 1700, "Innocent XII", "Pape", "contre_reforme", null, "n° 242 · 🇮🇹 Italie", "Antonio Pignatelli"],
                [1700, 1721, "Clément XI", "Pape", "contre_reforme", null, "n° 243 · 🇮🇹 Italie", "Giovanni Francesco Albani"],
                [1721, 1724, "Innocent XIII", "Pape", "contre_reforme", null, "n° 244 · 🇮🇹 Italie", "Michelangelo dei Conti"],
                [1724, 1730, "Benoît XIII", "Pape", "contre_reforme", null, "n° 245 · 🇮🇹 Italie", "Pierfrancesco Orsini"],
                [1730, 1740, "Clément XII", "Pape", "contre_reforme", null, "n° 246 · 🇮🇹 Italie", "Lorenzo Corsini"],
                [1740, 1758, "Benoît XIV", "Pape", "contre_reforme", null, "n° 247 · 🇮🇹 Italie", "Prospero Lorenzo Lambertini"],
                [1758, 1769, "Clément XIII", "Pape", "contre_reforme", null, "n° 248 · 🇮🇹 Italie", "Carlo della Torre di Rezzonico"],
                [1769, 1774, "Clément XIV", "Pape", "contre_reforme", null, "n° 249 · 🇮🇹 Italie", "Giovanni Vincenzo Antonio Ganganelli"],
                [1775, 1799, "Pie VI", "Pape", "contre_reforme", null, "n° 250 · 🇮🇹 Italie", "Angelo Onofrio Melchiorre Natale Giovanni Antonio Braschi"],
                [1800, 1823, "Pie VII", "Pape", "restauration", null, "n° 251 · 🇮🇹 Italie", "Barnaba Niccolò Maria Luigi Chiaramonti"],
                [1823, 1829, "Léon XII", "Pape", "restauration", null, "n° 252 · 🇮🇹 Italie", "Annibale Francesco Clemente Melchiorre Girolamo Nicola della Genga"],
                [1829, 1830, "Pie VIII", "Pape", "restauration", null, "n° 253 · 🇮🇹 Italie", "Francesco Saverio Maria Felice Castiglioni"],
                [1831, 1846, "Grégoire XVI", "Pape", "restauration", null, "n° 254 · 🇮🇹 Italie", "Bartolomeo Alberto Cappellari"],
                [1846, 1878, "Pie IX", "Pape", "etats_pontificaux", null, "n° 255 · 🇮🇹 Italie", "Giovanni Maria Battista Pietro Pellegrino Isidoro Mastai-Ferretti"],
                [1878, 1903, "Léon XIII", "Pape", "prisonniers", null, "n° 256 · 🇮🇹 Italie", "Gioacchino Vincenzo Raffaele Luigi Pecci"],
                [1903, 1914, "Pie X", "Pape", "prisonniers", null, "n° 257 · 🇮🇹 Italie", "Giuseppe Melchiorre Sarto"],
                [1914, 1922, "Benoît XV", "Pape", "prisonniers", null, "n° 258 · 🇮🇹 Italie", "Giacomo Paolo Giovanni Battista della Chiesa"],
                [1922, 1939, "Pie XI", "Pape", "vatican", null, "n° 259 · 🇮🇹 Italie", "Ambrogio Damiano Achille Ratti"],
                [1939, 1958, "Pie XII", "Pape", "vatican", null, "n° 260 · 🇮🇹 Italie", "Eugenio Maria Giuseppe Giovanni Pacelli"],
                [1958, 1963, "Jean XXIII", "Pape", "vatican", null, "n° 261 · 🇮🇹 Italie", "Angelo Giuseppe Roncalli"],
                [1963, 1978, "Paul VI", "Pape", "vatican", null, "n° 262 · 🇮🇹 Italie", "Giovanni Battista Enrico Antonio Maria Montini"],
                [1978, 1978, "Jean-Paul Ier", "Pape", "vatican", null, "n° 263 · 🇮🇹 Italie", "Albino Luciani"],
                [1978, 2005, "Jean-Paul II", "Pape", "vatican", null, "n° 264 · 🇵🇱 Pologne", "Karol Józef Wojtyła"],
                [2005, 2013, "Benoît XVI", "Pape", "vatican", null, "n° 265 · 🇩🇪 Allemagne", "Joseph Aloisius Ratzinger"],
                [2013, 2025, "François", "Pape", "vatican", null, "n° 266 · 🇦🇷 Argentine", "Jorge Mario Bergoglio"],
                [2025, null, "Léon XIV", "Pape", "vatican", null, "n° 267 · 🇺🇸 États-Unis", "Robert Francis Prevost"]
            ]
        },

        maroc: {
            name: "Maroc",
            note: "Sultans puis rois du Maroc depuis 1549 : dynasties saadienne, dilaïte, puis alaouite (depuis 1666). Le roi est chef de l’État ; le Premier ministre ne l’est pas. À Marrakech et à Fès, des branches saadiennes se disputent le pouvoir de 1603 à 1627, d’où les chevauchements. Les dates anciennes sont à vérifier : la source elle-même signale un manque de sources secondaires.",
            groups: {
                saadiens: G("Dynastie saadienne (1549-1659)", "#fde68a"),
                dilaites: G("Mouvement dilaïte (1659-1666)", "#e5e7eb"),
                alaouites_anciens: G("Dynastie alaouite : XVIIe-XVIIIe siècles (1666-1822)", "#fef3c7"),
                alaouites_xix: G("Dynastie alaouite : XIXe siècle et protectorat (1822-1956)", "#ede9fe"),
                alaouites_rois: G("Rois depuis l’indépendance (1957)", "#d1fae5")
            },
            rows: [
                [1549, 1557, "Mohammed el-Cheikh", "Sultan", "saadiens"],
                [1557, 1574, "Abdallah el-Ghalib", "Sultan", "saadiens"],
                [1574, 1576, "Mohammed II (el-Mottouakil)", "Sultan", "saadiens"],
                [1576, 1578, "Abou Merouane Abd el-Malik", "Sultan", "saadiens"],
                [1578, 1603, "Ahmed el-Mansour el-Dahabi", "Sultan", "saadiens"],
                [1603, 1608, "Abou Faris (Marrakech)", "Sultan", "saadiens"],
                [1603, 1608, "Mohamed ech Cheikh II el Mamoun (Fès)", "Sultan", "saadiens"],
                [1608, 1627, "Zidane el-Nasser (Marrakech)", "Sultan", "saadiens"],
                [1613, 1623, "Abdallah II (Fès)", "Sultan", "saadiens"],
                [1623, 1627, "Abd al-Malik ibn Abdallah (Fès)", "Sultan", "saadiens"],
                [1627, 1631, "Abou Marwan Abd al-Malik II", "Sultan", "saadiens"],
                [1631, 1636, "El-Oualid", "Sultan", "saadiens"],
                [1636, 1654, "Mohammed III (ech-Cheikh es-Seghir)", "Sultan", "saadiens"],
                [1654, 1659, "Ahmad al-Abbas", "Sultan", "saadiens"],
                [1659, 1663, "Mohammed al-Hajj ad-Dila’i", "Sultan", "dilaites"],
                [1666, 1672, "Moulay Rachid", "Sultan", "alaouites_anciens"],
                [1672, 1727, "Moulay Ismaïl", "Sultan", "alaouites_anciens"],
                [1727, 1728, "Moulay Ahmed (1er règne)", "Sultan", "alaouites_anciens"],
                [1728, 1728, "Moulay Abdelmalek", "Sultan", "alaouites_anciens"],
                [1728, 1729, "Moulay Ahmed (2e règne)", "Sultan", "alaouites_anciens"],
                [1729, 1734, "Moulay Abdallah II (1er règne)", "Sultan", "alaouites_anciens"],
                [1734, 1736, "Moulay Ali", "Sultan", "alaouites_anciens"],
                [1736, 1736, "Moulay Abdallah (2e règne)", "Sultan", "alaouites_anciens"],
                [1736, 1738, "Mohammed II", "Sultan", "alaouites_anciens"],
                [1738, 1740, "Moulay Mostadi (1er règne)", "Sultan", "alaouites_anciens"],
                [1740, 1741, "Moulay Abdallah (3e règne)", "Sultan", "alaouites_anciens"],
                [1741, 1741, "Moulay Zine El Abidine", "Sultan", "alaouites_anciens"],
                [1741, 1742, "Moulay Abdallah (4e règne)", "Sultan", "alaouites_anciens"],
                [1742, 1743, "Moulay Mostadi (2e règne)", "Sultan", "alaouites_anciens"],
                [1743, 1747, "Moulay Abdallah (5e règne)", "Sultan", "alaouites_anciens"],
                [1747, 1748, "Moulay Mostadi (3e règne)", "Sultan", "alaouites_anciens"],
                [1748, 1757, "Moulay Abdallah (6e règne)", "Sultan", "alaouites_anciens"],
                [1757, 1790, "Mohammed III", "Sultan", "alaouites_anciens"],
                [1790, 1792, "Moulay Yazid", "Sultan", "alaouites_anciens"],
                [1792, 1822, "Moulay Slimane", "Sultan", "alaouites_anciens"],
                [1822, 1859, "Moulay Abderrahmane", "Sultan", "alaouites_xix"],
                [1859, 1873, "Mohammed IV", "Sultan", "alaouites_xix"],
                [1873, 1894, "Hassan Ier", "Sultan", "alaouites_xix"],
                [1894, 1908, "Moulay Abdelaziz", "Sultan", "alaouites_xix"],
                [1908, 1912, "Moulay Abdelhafid", "Sultan", "alaouites_xix"],
                [1912, 1927, "Moulay Youssef", "Sultan", "alaouites_xix"],
                [1927, 1961, "Mohammed V", "Sultan puis roi", "alaouites_rois"],
                [1961, 1999, "Hassan II", "Roi", "alaouites_rois"],
                [1999, null, "Mohammed VI", "Roi", "alaouites_rois"]
            ]
        },

        tunisie: {
            name: "Tunisie",
            note: "Depuis l’indépendance (1956) : les beys, puis la République (1957). Les intérims sont donnés.",
            groups: {
                bourguiba: G("Présidence de Bourguiba (1957-1987)", REP),
                ben_ali: G("Présidence de Ben Ali (1987-2011)", EMP),
                apres2011: G("Depuis la révolution (2011)", MIL)
            },
            rows: [
                [1957, 1987, "Habib Bourguiba", "Président", "bourguiba"],
                [1987, 2011, "Zine el-Abidine Ben Ali", "Président", "ben_ali"],
                [2011, 2011, "Fouad Mebazaa", "Président par intérim", "apres2011"],
                [2011, 2014, "Moncef Marzouki", "Président", "apres2011"],
                [2014, 2019, "Béji Caïd Essebsi", "Président", "apres2011"],
                [2019, 2019, "Mohamed Ennaceur", "Président par intérim", "apres2011"],
                [2019, null, "Kaïs Saïed", "Président", "apres2011"]
            ]
        },

        senegal: {
            name: "Sénégal",
            note: "Depuis l’indépendance (1960). Les présidents élus au suffrage universel sont donnés ; les intérims ne le sont pas.",
            groups: {
                senghor: G("Présidence de Senghor (1960-1980)", REP),
                ouvert: G("Depuis 1981", MIL)
            },
            rows: [
                [1960, 1980, "Léopold Sédar Senghor", "Président", "senghor"],
                [1981, 2000, "Abdou Diouf", "Président", "ouvert"],
                [2000, 2012, "Abdoulaye Wade", "Président", "ouvert"],
                [2012, 2024, "Macky Sall", "Président", "ouvert"],
                [2024, null, "Bassirou Diomaye Faye", "Président", "ouvert"]
            ]
        },

        cote_divoire: {
            name: "Côte d’Ivoire",
            note: "Depuis l’indépendance (1960). Les présidents sont donnés ; les intérims ne le sont pas.",
            groups: {
                houphouet: G("Présidence d’Houphouët-Boigny (1960-1993)", REP),
                ouvert: G("Depuis 1993", MIL)
            },
            rows: [
                [1960, 1993, "Félix Houphouët-Boigny", "Président", "houphouet"],
                [1993, 1999, "Henri Konan Bédié", "Président", "ouvert"],
                [1999, 2000, "Robert Guéï", "Président", "ouvert"],
                [2000, 2011, "Laurent Gbagbo", "Président", "ouvert"],
                [2011, null, "Alassane Ouattara", "Président", "ouvert"]
            ]
        },

        rdc: {
            name: "RDC",
            note: "Depuis l’indépendance (1960) : Congo, puis Zaïre (1971-1997), puis RDC. Les intérims ne sont pas donnés.",
            groups: {
                kasa: G("Premières années (1960-1965)", "#fef3c7"),
                mobutu: G("Mobutu (1965-1997)", EMP),
                kabila: G("Depuis 1997", REP)
            },
            rows: [
                [1960, 1965, "Joseph Kasa-Vubu", "Président", "kasa"],
                [1965, 1997, "Mobutu Sese Seko", "Président", "mobutu"],
                [1997, 2001, "Laurent-Désiré Kabila", "Président", "kabila"],
                [2001, 2019, "Joseph Kabila", "Président", "kabila"],
                [2019, null, "Félix Tshisekedi", "Président", "kabila"]
            ]
        },

        panama: {
            name: "Panama",
            note: "Présidents depuis l’indépendance (1903), à partir de 1904. Les intérims et la junte de 1968 ne sont pas donnés. De 1968 à 1989, le pouvoir réel appartient aux chefs militaires (Omar Torrijos, puis Manuel Noriega) : ils sont indiqués sur une seule ligne, et les présidents civils de la période sont listés en dessous.",
            groups: {
                premiere: G("Premières décennies (1904-1931)", "#fef3c7"),
                entre_deux: G("Entre-deux-guerres et années 1940 (1932-1951)", "#ede9fe"),
                coalition: G("Coalition patriotique (1952-1968)", "#e0e7ff"),
                militaire: G("Régime militaire (1968-1989) : présidents civils", MIL),
                democratie: G("Démocratie depuis 1989", REP)
            },
            rows: [
                [1904, 1908, "Manuel Amador Guerrero", "Président", "premiere"],
                [1908, 1910, "José Domingo de Obaldía", "Président", "premiere"],
                [1912, 1916, "Belisario Porras", "Président", "premiere"],
                [1916, 1918, "Ramón Maximiliano Valdés", "Président", "premiere"],
                [1920, 1924, "Belisario Porras", "Président", "premiere"],
                [1924, 1928, "Rodolfo Chiari", "Président", "premiere"],
                [1928, 1931, "Florencio Harmodio Arosemena", "Président", "premiere"],
                [1932, 1936, "Harmodio Arias Madrid", "Président", "entre_deux"],
                [1936, 1939, "Juan Demóstenes Arosemena", "Président", "entre_deux"],
                [1940, 1941, "Arnulfo Arias", "Président", "entre_deux"],
                [1941, 1945, "Ricardo Adolfo de la Guardia", "Président", "entre_deux"],
                [1945, 1948, "Enrique A. Jiménez", "Président", "entre_deux"],
                [1948, 1949, "Domingo Díaz Arosemena", "Président", "entre_deux"],
                [1949, 1949, "Daniel Chanis Pinzón", "Président", "entre_deux"],
                [1949, 1951, "Arnulfo Arias", "Président", "entre_deux"],
                [1951, 1952, "Alcibíades Arosemena", "Président", "entre_deux"],
                [1952, 1955, "José Antonio Remón Cantera", "Président", "coalition"],
                [1955, 1955, "José Ramón Guizado", "Président", "coalition"],
                [1955, 1956, "Ricardo Arias Espinosa", "Président", "coalition"],
                [1956, 1960, "Ernesto de la Guardia", "Président", "coalition"],
                [1960, 1964, "Roberto F. Chiari", "Président", "coalition"],
                [1964, 1968, "Marco Aurelio Robles", "Président", "coalition"],
                [1968, 1989, "Chefs militaires", "Pouvoir réel (voir la note)", "militaire", null, null, null, true],
                [1968, 1968, "Arnulfo Arias", "Président", "militaire"],
                [1969, 1978, "Demetrio B. Lakas", "Président", "militaire"],
                [1978, 1982, "Arístides Royo", "Président", "militaire"],
                [1982, 1984, "Ricardo de la Espriella", "Président", "militaire"],
                [1984, 1984, "Jorge Illueca", "Président", "militaire"],
                [1984, 1985, "Nicolás Ardito Barletta", "Président", "militaire"],
                [1985, 1988, "Eric Arturo Delvalle", "Président", "militaire"],
                [1989, 1994, "Guillermo Endara", "Président", "democratie"],
                [1994, 1999, "Ernesto Pérez Balladares", "Président", "democratie"],
                [1999, 2004, "Mireya Moscoso", "Président", "democratie"],
                [2004, 2009, "Martín Torrijos", "Président", "democratie"],
                [2009, 2014, "Ricardo Martinelli", "Président", "democratie"],
                [2014, 2019, "Juan Carlos Varela", "Président", "democratie"],
                [2019, 2024, "Laurentino Cortizo", "Président", "democratie"],
                [2024, null, "José Raúl Mulino", "Président", "democratie"]
            ]
        }
    };
}));
