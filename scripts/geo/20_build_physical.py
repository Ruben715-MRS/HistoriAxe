#!/usr/bin/env python3
"""Carte physique du monde : génère assets/geo/physical.json et assets/geo/relief.webp.

Sources (toutes du DOMAINE PUBLIC — Natural Earth, https://www.naturalearthdata.com) :
  - vecteurs 10 m : ne_10m_rivers_lake_centerlines, ne_10m_lakes, ne_10m_geography_marine_polys,
    ne_10m_geography_regions_polys (GeoJSON, dépôt nvkelso/natural-earth-vector) ;
  - raster : NE2_50M_SR_W (relief ombré naturel, sans aucun nom écrit), TIFF 10800 × 5400.

Usage :
    python3 scripts/geo/20_build_physical.py --ne-dir <dossier des GeoJSON> --raster <NE2_50M_SR_W.tif>
        [--out assets/geo] [--no-relief]

Ce qui est choisi, nommé et classé est écrit ICI, à la main (tables RIVERS, SEAS, …) : Natural Earth ne
fournit pas de noms français pour les fleuves, et sa sélection est bien plus large que ce qu'on veut jouer.
Ce qui est dessiné à la main : les canaux (CANALS) et les détroits que Natural Earth n'a pas (HAND_STRAITS,
des disques dont on donne le centre et le rayon — une « zone » honnête plutôt qu'un faux tracé).
Un élément demandé et introuvable fait échouer le script : on ne livre pas une carte à trous sans le savoir.

Un élément : { id, k (type), s (sous-type affiché), n (nom français), t (niveau 1 = très connu … 3 = difficile),
               c [lon, lat] (un point DANS l'élément, pour l'étiqueter), b [ouest, sud, est, nord],
               g (géométrie GeoJSON : LineString/MultiLineString ou Polygon/MultiPolygon),
               h: 1 si tracé à la main, d: 1 si la définition est discutable }
"""
import argparse
import json
import math
import os
import sys

# ---------------------------------------------------------------------------------------------------
# LA SÉLECTION : (nom Natural Earth [ou liste de noms à fusionner], nom français, niveau, sous-type, drapeaux)
# ---------------------------------------------------------------------------------------------------
RIVERS = [
    (['Nile', 'El Bahr el Abyad', 'Bahr el Jebel', 'Albert Nile', 'Victoria Nile'], 'Nil', 1, 'fleuve'),
    (['Amazonas'], 'Amazone', 1, 'fleuve'),
    (['Chang Jiang', 'Yangtze'], 'Yangzi Jiang (fleuve Bleu)', 1, 'fleuve'),
    (['Mississippi'], 'Mississippi', 1, 'fleuve'),
    (['Missouri'], 'Missouri', 2, 'rivière'),
    (['Congo', 'Lualaba'], 'Congo', 1, 'fleuve'),
    (['Danube', 'Donau'], 'Danube', 1, 'fleuve'),
    (['Rhein', 'Rhine'], 'Rhin', 1, 'fleuve'),
    (['Volga'], 'Volga', 1, 'fleuve'),
    (['Ganges'], 'Gange', 1, 'fleuve'),
    (['Indus'], 'Indus', 2, 'fleuve'),
    (['Mekong', 'Lancang'], 'Mékong', 2, 'fleuve'),
    (['Huang'], 'Fleuve Jaune (Huang He)', 2, 'fleuve'),
    (['Niger'], 'Niger', 2, 'fleuve'),
    (['Zambezi'], 'Zambèze', 2, 'fleuve'),
    (['Tigris'], 'Tigre', 1, 'fleuve'),
    (['Euphrates', 'Al Furat', 'Firat'], 'Euphrate', 1, 'fleuve'),
    (['Jordan'], 'Jourdain', 2, 'fleuve'),
    (['Rhône'], 'Rhône', 1, 'fleuve'),
    (['Loire'], 'Loire', 1, 'fleuve'),
    (['Seine'], 'Seine', 1, 'fleuve'),
    (['Garonne'], 'Garonne', 2, 'fleuve'),
    (['Elbe'], 'Elbe', 2, 'fleuve'),
    (['Oder'], 'Oder', 3, 'fleuve'),
    (['Vistula'], 'Vistule', 3, 'fleuve'),
    (['Dnipro'], 'Dniepr', 2, 'fleuve'),
    (['Don'], 'Don', 3, 'fleuve'),
    (['Ural'], 'Oural (fleuve)', 3, 'fleuve'),
    (['Tajo'], 'Tage', 2, 'fleuve'),
    (['Ebro'], 'Èbre', 3, 'fleuve'),
    (['Po'], 'Pô', 2, 'fleuve'),
    (['Ob'], 'Ob', 2, 'fleuve'),
    (['Yenisey', 'Verkhniy Yenisey', 'Malyy Yenisey', 'Bol’shoy Yenisey'], 'Ienisseï', 2, 'fleuve'),
    (['Lena'], 'Léna', 2, 'fleuve'),
    (['Amur', 'Heilong Jiang', 'Argun’'], 'Amour', 2, 'fleuve'),
    (['Brahmaputra', 'Yarlung', 'Dihang'], 'Brahmapoutre', 2, 'fleuve'),
    (['Amu  Darya'], 'Amou-Daria', 3, 'fleuve'),
    (['Syr  Darya'], 'Syr-Daria', 3, 'fleuve'),
    (['Mackenzie'], 'Mackenzie', 3, 'fleuve'),
    (['Yukon'], 'Yukon', 3, 'fleuve'),
    (['St. Lawrence'], 'Saint-Laurent', 2, 'fleuve'),
    (['Rio Grande'], 'Rio Grande', 3, 'fleuve'),
    (['Orinoco'], 'Orénoque', 2, 'fleuve'),
    (['Paraná'], 'Paraná', 2, 'fleuve'),
    (['Uruguay'], 'Uruguay', 3, 'fleuve'),
    (['Magdalena'], 'Magdalena', 3, 'fleuve'),
    (['Murray'], 'Murray', 2, 'fleuve'),
    (['Orange'], 'Orange', 3, 'fleuve'),
    (['Limpopo'], 'Limpopo', 3, 'fleuve'),
]

# Natural Earth « marine polys » : (nom NE ou liste, français, niveau, sous-type, drapeaux)
OCEANS = [
    (['North Atlantic Ocean', 'South Atlantic Ocean'], 'océan Atlantique', 1, 'océan'),
    (['North Pacific Ocean', 'South Pacific Ocean'], 'océan Pacifique', 1, 'océan'),
    (['INDIAN OCEAN'], 'océan Indien', 1, 'océan'),
    (['Arctic Ocean'], 'océan Arctique', 1, 'océan'),
    (['SOUTHERN OCEAN'], 'océan Austral', 2, 'océan'),
]
SEAS = [
    (['Mediterranean Sea'], 'mer Méditerranée', 1, 'mer'),
    (['Black Sea'], 'mer Noire', 1, 'mer intérieure'),
    (['Caspian Sea'], 'mer Caspienne', 1, 'mer intérieure', 'd'),
    (['Red Sea'], 'mer Rouge', 1, 'mer'),
    (['Baltic Sea'], 'mer Baltique', 1, 'mer intérieure'),
    (['North Sea'], 'mer du Nord', 1, 'mer'),
    (['Adriatic Sea'], 'mer Adriatique', 2, 'mer'),
    (['Aegean Sea'], 'mer Égée', 2, 'mer'),
    (['Ionian Sea'], 'mer Ionienne', 3, 'mer'),
    (['Sea of Azov'], "mer d'Azov", 3, 'mer intérieure'),
    (['Irish Sea'], "mer d'Irlande", 3, 'mer'),
    (['Norwegian Sea'], 'mer de Norvège', 3, 'mer'),
    (['Barents Sea'], 'mer de Barents', 3, 'mer'),
    (['Arabian Sea'], "mer d'Arabie", 2, 'mer'),
    (['Caribbean Sea'], 'mer des Caraïbes', 1, 'mer'),
    (['South China Sea'], 'mer de Chine méridionale', 2, 'mer'),
    (['East China Sea'], 'mer de Chine orientale', 3, 'mer'),
    (['Sea of Japan'], 'mer du Japon', 2, 'mer'),
    (['Yellow Sea'], 'mer Jaune', 3, 'mer'),
    (['Coral Sea'], 'mer de Corail', 3, 'mer'),
    (['Tasman Sea'], 'mer de Tasman', 3, 'mer'),
    (['Bering Sea'], 'mer de Béring', 2, 'mer'),
    (['Sea of Okhotsk'], "mer d'Okhotsk", 3, 'mer'),
    (['Labrador Sea'], 'mer du Labrador', 3, 'mer'),
    (['Sargasso Sea'], 'mer des Sargasses', 3, 'mer'),
    (['Java Sea'], 'mer de Java', 3, 'mer'),
    (['Philippine Sea'], 'mer des Philippines', 3, 'mer'),
    (['Kattegat'], 'Cattégat', 3, 'mer'),
    (['Persian Gulf'], 'golfe Persique', 1, 'golfe'),
    (['Gulf of Mexico'], 'golfe du Mexique', 1, 'golfe'),
    (['Gulf of Aden'], "golfe d'Aden", 3, 'golfe'),
    (['Gulf of Guinea'], 'golfe de Guinée', 2, 'golfe'),
    (['Bay of Bengal'], 'golfe du Bengale', 1, 'golfe'),
    (['Gulf of Bothnia'], 'golfe de Botnie', 3, 'golfe'),
    (['Gulf of Finland'], 'golfe de Finlande', 3, 'golfe'),
    (['Hudson Bay'], "baie d'Hudson", 2, 'baie'),
    (['Gulf of Oman'], "golfe d'Oman", 3, 'golfe'),
    (['Bay of Biscay'], 'golfe de Gascogne', 2, 'golfe'),
    (['Great Australian Bight'], 'Grande Baie australienne', 3, 'golfe'),
    (['Golfo de California'], 'golfe de Californie', 3, 'golfe'),
    (['Gulf of Saint Lawrence'], 'golfe du Saint-Laurent', 3, 'golfe'),
    (['Gulf of Carpentaria'], 'golfe de Carpentarie', 3, 'golfe'),
    (['Gulf of Suez'], 'golfe de Suez', 3, 'golfe'),
    (['Gulf of Aqaba'], "golfe d'Aqaba", 3, 'golfe'),
    (['Golfe du Lion'], 'golfe du Lion', 2, 'golfe'),
    (['Gulf of Thailand'], 'golfe de Thaïlande', 3, 'golfe'),
    (['Gulf of Tonkin'], 'golfe du Tonkin', 3, 'golfe'),
    (['Baffin Bay'], 'baie de Baffin', 3, 'baie'),
    (['Gulf of Sidra'], 'golfe de Syrte', 3, 'golfe'),
]
STRAITS = [
    (['Strait of Gibraltar'], 'détroit de Gibraltar', 1, 'détroit'),
    (['Bosporus'], 'Bosphore', 1, 'détroit'),
    (['Dardanelles'], 'Dardanelles', 1, 'détroit'),
    (['Strait of Malacca'], 'détroit de Malacca', 2, 'détroit'),
    (['English Channel'], 'Manche', 1, 'bras de mer'),
    (['Estrecho de Magellanes'], 'détroit de Magellan', 2, 'détroit'),
    (['Mozambique Channel'], 'canal du Mozambique', 2, 'bras de mer'),
    (['Torres Strait'], 'détroit de Torrès', 3, 'détroit'),
    (['Bass Strait'], 'détroit de Bass', 3, 'détroit'),
    (['Cook Strait'], 'détroit de Cook', 3, 'détroit'),
    (['Taiwan Strait'], 'détroit de Taïwan', 2, 'détroit'),
    (['Korea Strait'], 'détroit de Corée', 3, 'détroit'),
    (['Palk Strait'], 'détroit de Palk', 3, 'détroit'),
    (['Davis Strait'], 'détroit de Davis', 3, 'détroit'),
    (['Denmark Strait'], 'détroit du Danemark', 3, 'détroit'),
    (['Hudson Strait'], "détroit d'Hudson", 3, 'détroit'),
    (['La Pérouse Strait'], 'détroit de La Pérouse', 3, 'détroit'),
    (['Øresund'], 'Øresund (le Sund)', 2, 'détroit'),
    (['Straits of Florida'], 'détroit de Floride', 3, 'détroit'),
    (['Makassar Strait'], 'détroit de Macassar', 3, 'détroit'),
]
# Détroits que Natural Earth n'a pas : un disque (centre, rayon en km), dessiné à la main.
HAND_STRAITS = [
    ('Bering Strait', 'détroit de Béring', 1, [-168.9, 65.9], 130),
    ('Strait of Hormuz', "détroit d'Ormuz", 1, [56.45, 26.55], 75),
    ('Strait of Dover', 'Pas de Calais (détroit du Pas-de-Calais)', 1, [1.5, 50.95], 45),
    # Natural Earth ne le livre que comme un trait sans surface : disque autour de l'étranglement (Perim).
    ('Bab el Mandeb', 'Bab-el-Mandeb', 2, [43.35, 12.65], 50),
    ('Yucatan Channel', 'canal du Yucatán', 3, [-85.9, 21.75], 90),
    ('Strait of Messina', 'détroit de Messine', 3, [15.62, 38.2], 25),
    ('Strait of Bonifacio', 'bouches de Bonifacio', 3, [9.2, 41.3], 30),
    ('Kerch Strait', 'détroit de Kertch', 3, [36.6, 45.3], 30),
    ('Sunda Strait', 'détroit de la Sonde', 3, [105.9, -5.95], 70),
    ('Lombok Strait', 'détroit de Lombok', 3, [115.75, -8.75], 50),
    # Natural Earth n'en livre qu'une poussière de polygones sans surface : disque approximatif.
    ('Drake Passage', 'passage de Drake', 2, [-64.5, -59.0], 330),
]
# Les canaux : tracés à la main (point par point, [lon, lat]), du premier port au second.
CANALS = [
    ('Suez Canal', 'canal de Suez', 1, [[32.31, 31.27], [32.30, 30.95], [32.27, 30.59], [32.38, 30.40], [32.40, 30.28], [32.50, 30.10], [32.55, 29.93]]),
    ('Panama Canal', 'canal de Panama', 1, [[-79.92, 9.36], [-79.89, 9.27], [-79.80, 9.20], [-79.72, 9.12], [-79.61, 9.02], [-79.57, 8.95]]),
    ('Kiel Canal', 'canal de Kiel', 2, [[9.13, 53.90], [9.35, 54.01], [9.70, 54.28], [10.14, 54.37]]),
    ('Corinth Canal', 'canal de Corinthe', 3, [[22.98, 37.94], [23.00, 37.91]]),
    ('Canal du Midi', 'canal du Midi', 3, [[1.44, 43.60], [1.95, 43.32], [2.35, 43.21], [3.21, 43.34], [3.60, 43.40]]),
]
LAKES = [  # ne_10m_lakes
    (['Lake Superior'], 'lac Supérieur', 1, 'lac'),
    (['Lake Michigan'], 'lac Michigan', 2, 'lac'),
    (['Lake Huron'], 'lac Huron', 2, 'lac'),
    (['Lake Erie'], 'lac Érié', 2, 'lac'),
    (['Lake Ontario'], 'lac Ontario', 2, 'lac'),
    (['Lake Victoria'], 'lac Victoria', 1, 'lac'),
    (['Lake Tanganyika'], 'lac Tanganyika', 2, 'lac'),
    (['Lake Malawi'], 'lac Malawi (lac Nyassa)', 2, 'lac'),
    (['Lake Baikal'], 'lac Baïkal', 1, 'lac'),
    (['Lake Ladoga'], 'lac Ladoga', 3, 'lac'),
    (['Lago Titicaca'], 'lac Titicaca', 1, 'lac'),
    (['Great Bear Lake'], "Grand lac de l'Ours", 3, 'lac'),
    (['Great Slave Lake'], 'Grand lac des Esclaves', 3, 'lac'),
    (['Lake Chad'], 'lac Tchad', 2, 'lac'),
    (['Lake Balkhash'], 'lac Balkhach', 3, 'lac'),
    (['South Aral Sea', 'North Aral Sea'], "mer d'Aral", 2, 'mer intérieure', 'd'),
    (['Dead Sea'], 'mer Morte', 1, 'mer intérieure', 'd'),
    (['Lake Geneva'], 'lac Léman', 2, 'lac'),
]
DESERTS = [  # ne_10m_geography_regions_polys : classe Desert
    (['SAHARA'], 'Sahara', 1, 'désert'),
    (['GOBI DESERT'], 'désert de Gobi', 1, 'désert'),
    (['KALAHARI DESERT'], 'désert du Kalahari', 2, 'désert'),
    (['RUB’ AL KHALI'], 'Rub al-Khali (Quart vide)', 2, 'désert'),
    (['NAMIB DESERT'], 'désert du Namib', 2, 'désert'),
    (['DESIERTO DE ATACAMA'], "désert d'Atacama", 2, 'désert'),
    (['TAKLIMAKAN DESERT'], 'désert du Taklamakan', 2, 'désert'),
    (['THAR DESERT'], 'désert du Thar', 3, 'désert'),
    (['GARAGUM DESERT'], 'désert du Karakoum', 3, 'désert'),
    (['QIZILQUM DESERT'], 'désert du Kyzylkoum', 3, 'désert'),
    (['LIBYAN DESERT'], 'désert de Libye', 3, 'désert'),
    (['NUBIAN DESERT'], 'désert de Nubie', 3, 'désert'),
    (['SYRIAN DESERT'], 'désert de Syrie', 3, 'désert'),
    (['GREAT VICTORIA DESERT'], 'Grand désert de Victoria', 3, 'désert'),
    (['GREAT SANDY DESERT'], 'Grand désert de sable', 3, 'désert'),
    (['SONORAN DESERT'], 'désert de Sonora', 3, 'désert'),
    (['CHIHUAHUAN DESERT'], 'désert de Chihuahua', 3, 'désert'),
    (['Negev Desert'], 'désert du Néguev', 3, 'désert'),
]
MOUNTAINS = [  # classe Range/mtn (et un massif classé plateau)
    (['ALPS'], 'Alpes', 1, 'chaîne de montagnes'),
    (['PYRENEES'], 'Pyrénées', 1, 'chaîne de montagnes'),
    (['HIMALAYAS'], 'Himalaya', 1, 'chaîne de montagnes'),
    (['ANDES'], 'cordillère des Andes', 1, 'chaîne de montagnes'),
    (['ROCKY MOUNTAINS'], 'montagnes Rocheuses', 1, 'chaîne de montagnes'),
    (['URAL MOUNTAINS'], 'Oural', 1, 'chaîne de montagnes'),
    (['CAUCASUS MTS.'], 'Caucase', 1, 'chaîne de montagnes'),
    (['ATLAS MOUNTAINS'], 'Atlas', 2, 'chaîne de montagnes'),
    (['APPALACHIAN MTS.'], 'Appalaches', 2, 'chaîne de montagnes'),
    (['CARPATHIAN MOUNTAINS'], 'Carpates', 2, 'chaîne de montagnes'),
    (['HINDU KUSH'], 'Hindou Kouch', 2, 'chaîne de montagnes'),
    (['TIAN SHAN'], 'Tian Shan', 2, 'chaîne de montagnes'),
    (['DRAKENSBERG'], 'Drakensberg', 2, 'chaîne de montagnes'),
    (['GREAT DIVIDING RANGE'], 'Cordillère australienne (Grande Cordillère)', 2, 'chaîne de montagnes'),
    (['APPENNINI'], 'Apennins', 2, 'chaîne de montagnes'),
    (['KJØLEN MOUNTAINS'], 'Alpes scandinaves (monts Kjølen)', 2, 'chaîne de montagnes'),
    (['ALTAY MOUNTAINS'], 'Altaï', 3, 'chaîne de montagnes'),
    (['KARAKORAM RA.'], 'Karakoram', 3, 'chaîne de montagnes'),
    (['PAMIRS'], 'Pamir', 3, 'chaîne de montagnes'),
    (['ZAGROS MOUNTAINS'], 'monts Zagros', 3, 'chaîne de montagnes'),
    (['WESTERN GHATS'], 'Ghâts occidentaux', 3, 'chaîne de montagnes'),
    (['Taurus Mts.'], 'Taurus', 3, 'chaîne de montagnes'),
    (['CASCADE RANGE'], 'chaîne des Cascades', 3, 'chaîne de montagnes'),
    (['KUNLUN MOUNTAINS'], 'Kunlun', 3, 'chaîne de montagnes'),
    (['AHAGGAR MTS.'], 'Hoggar (Ahaggar)', 3, 'massif'),
    (['TIBESTI MTS.'], 'Tibesti', 3, 'massif'),
    (['Balkan Mts.'], 'Balkans (Grand Balkan)', 3, 'chaîne de montagnes'),
    (['Dinaric Alps'], 'Alpes dinariques', 3, 'chaîne de montagnes'),
    (['SOUTHERN ALPS'], 'Alpes néo-zélandaises', 3, 'chaîne de montagnes'),
    (['ALASKA RANGE'], "chaîne d'Alaska", 3, 'chaîne de montagnes'),
    (['Massif Central'], 'Massif central', 2, 'massif'),
]

PLATEAUS = [  # classe Plateau de ne_10m_geography_regions_polys (et les hauts plateaux d'Éthiopie, classés montagne)
    (['PLATEAU OF TIBET'], 'plateau tibétain', 1, 'plateau'),
    (['ALTIPLANO'], 'Altiplano', 1, 'plateau'),
    (['DECCAN PLATEAU'], 'Deccan', 2, 'plateau'),
    (['COLORADO PLATEAU'], 'plateau du Colorado', 2, 'plateau'),
    (['CENTRAL SIBERIAN PLATEAU'], 'plateau de Sibérie centrale', 2, 'plateau'),
    (['MONGOLIAN PLATEAU'], 'plateau mongol', 2, 'plateau'),
    (['BRAZILIAN HIGHLANDS'], 'plateau brésilien', 2, 'plateau'),
    (['ALTI-PLANICIE MEXICANA'], 'plateau mexicain', 3, 'plateau'),
    (['Loess Plateau'], 'plateau de Lœss', 3, 'plateau'),
    (['YUNGUI PLATEAU'], 'plateau du Yunnan-Guizhou', 3, 'plateau'),
    (['ETHIOPIAN HIGHLANDS'], "hauts plateaux d'Éthiopie", 2, 'plateau'),
]
# Les sommets : (clé, nom, niveau, [lon, lat]). Un point : la carte ne donne aucun contour.
PEAKS = [
    ('Everest', 'Everest', 1, [86.925, 27.988]),
    ('K2', 'K2', 1, [76.513, 35.882]),
    ('Kangchenjunga', 'Kangchenjunga', 3, [88.148, 27.703]),
    ('Mont Blanc', 'mont Blanc', 1, [6.865, 45.833]),
    ('Matterhorn', 'Cervin', 2, [7.659, 45.976]),
    ('Elbrus', 'Elbrouz', 2, [42.438, 43.355]),
    ('Ararat', 'mont Ararat', 2, [44.298, 39.702]),
    ('Olympus', 'mont Olympe', 2, [22.359, 40.086]),
    ('Fuji', 'mont Fuji', 1, [138.727, 35.361]),
    ('Kilimanjaro', 'Kilimandjaro', 1, [37.356, -3.067]),
    ('Mount Kenya', 'mont Kenya', 3, [37.308, -0.152]),
    ('Aconcagua', 'Aconcagua', 1, [-70.011, -32.653]),
    ('Chimborazo', 'Chimborazo', 2, [-78.818, -1.469]),
    ('Denali', 'Denali (mont McKinley)', 1, [-151.007, 63.069]),
    ('Pico de Orizaba', "pic d'Orizaba", 3, [-97.27, 19.03]),
    ('Mauna Kea', 'Mauna Kea', 2, [-155.468, 19.821]),
    ('Aoraki', 'Aoraki (mont Cook)', 2, [170.142, -43.595]),
    ('Puncak Jaya', 'Puncak Jaya', 3, [137.183, -4.083]),
    ('Kosciuszko', 'mont Kosciuszko', 3, [148.264, -36.456]),
]
# Les volcans : (clé, nom, niveau, [lon, lat]). Des points, comme les sommets ; un volcan connu surtout pour son altitude (le Fuji, le Kilimandjaro) reste dans les sommets.
VOLCANOES = [
    ('Etna', 'Etna', 1, [14.993, 37.751]),
    ('Vesuvius', 'Vésuve', 1, [14.429, 40.822]),
    ('Stromboli', 'Stromboli', 2, [15.213, 38.789]),
    ('Santorini', 'Santorin', 2, [25.396, 36.404]),
    ('Piton de la Fournaise', 'piton de la Fournaise', 2, [55.708, -21.244]),
    ('Krakatoa', 'Krakatoa', 1, [105.423, -6.102]),
    ('Tambora', 'Tambora', 2, [118.0, -8.25]),
    ('Merapi', 'Merapi', 3, [110.446, -7.541]),
    ('Pinatubo', 'Pinatubo', 2, [120.35, 15.13]),
    ('Mount St. Helens', 'mont Saint Helens', 2, [-122.196, 46.191]),
    ('Yellowstone', 'Yellowstone (supervolcan)', 1, [-110.67, 44.43]),
    ('Kilauea', 'Kīlauea', 2, [-155.287, 19.421]),
    ('Mauna Loa', 'Mauna Loa', 2, [-155.608, 19.475]),
    ('Popocatepetl', 'Popocatépetl', 2, [-98.622, 19.023]),
    ('Cotopaxi', 'Cotopaxi', 3, [-78.438, -0.684]),
    ('Montagne Pelee', 'montagne Pelée', 1, [-61.165, 14.809]),
    ('Eyjafjallajokull', 'Eyjafjöll (Eyjafjallajökull)', 2, [-19.633, 63.633]),
    ('Nyiragongo', 'Nyiragongo', 3, [29.25, -1.52]),
    ('Ol Doinyo Lengai', 'Ol Doinyo Lengai', 3, [35.914, -2.764]),
    ('Erta Ale', 'Erta Ale', 3, [40.67, 13.6]),
    ('Sakurajima', 'Sakurajima', 3, [130.657, 31.585]),
]
ISLANDS = [  # classes Island et Island group de ne_10m_geography_regions_polys (un archipel est une zone qui enveloppe ses îles)
    (['GREENLAND'], 'Groenland', 1, 'île'),
    (['MADAGASCAR'], 'Madagascar', 1, 'île'),
    (['ICELAND'], 'Islande', 1, 'île'),
    (['NEW GUINEA'], 'Nouvelle-Guinée', 2, 'île'),
    (['BORNEO'], 'Bornéo', 2, 'île'),
    (['SUMATRA'], 'Sumatra', 2, 'île'),
    (['GREAT BRITAIN'], 'Grande-Bretagne', 1, 'île'),
    (['IRELAND'], 'Irlande', 1, 'île'),
    (['HONSHÜ'], 'Honshū', 2, 'île'),
    (['HOKKAIDÖ'], 'Hokkaidō', 3, 'île'),
    (['SOUTH ISLAND'], 'île du Sud (Nouvelle-Zélande)', 2, 'île'),
    (['NORTH ISLAND'], 'île du Nord (Nouvelle-Zélande)', 2, 'île'),
    (['TASMANIA'], 'Tasmanie', 2, 'île'),
    (['SRI LANKA'], 'Sri Lanka', 2, 'île'),
    (['BAFFIN ISLAND'], 'île de Baffin', 2, 'île'),
    (['ELLESMERE  ISLAND'], "île d'Ellesmere", 3, 'île'),
    (['SULAWESI'], 'Célèbes (Sulawesi)', 3, 'île'),
    (['ISLAND OF NEWFOUNDLAND'], 'Terre-Neuve', 2, 'île'),
    (['JAVA'], 'Java', 2, 'île'),
    (['SAKHALIN'], 'Sakhaline', 3, 'île'),
    (['LUZON'], 'Luçon', 3, 'île'),
    (['TIERRA DEL FUEGO'], 'Terre de Feu', 2, 'île'),
    (['Sicilia'], 'Sicile', 1, 'île'),
    (['Sardegna'], 'Sardaigne', 1, 'île'),
    (['Corse'], 'Corse', 1, 'île'),
    (['Crete'], 'Crète', 1, 'île'),
    (['Cyprus'], 'Chypre', 2, 'île'),
    (['Mallorca'], 'Majorque', 3, 'île'),
    (['CUBA'], 'Cuba', 1, 'île'),
    (['HISPANIOLA'], 'Hispaniola', 2, 'île'),
    (['Jamaica'], 'Jamaïque', 3, 'île'),
    (['Puerto Rico'], 'Porto Rico', 3, 'île'),
    (['TAIWAN'], 'Taïwan', 2, 'île'),
    (['HAINAN'], 'Hainan', 3, 'île'),
    (['Spitsbergen'], 'Spitzberg', 3, 'île'),
    (['Reunion'], 'La Réunion', 2, 'île'),
    (['Mauritius'], 'île Maurice', 3, 'île'),
    (['HAWAIIAN ISLANDS'], "archipel d'Hawaï", 1, 'archipel'),
    (['ISLAS CANARIAS'], 'îles Canaries', 1, 'archipel'),
    (['Balearic Islands'], 'îles Baléares', 2, 'archipel'),
    (['ARCHIPIÉLAGO DE COLÓN'], 'îles Galápagos', 1, 'archipel'),
    (['GREATER ANTILLES'], 'Grandes Antilles', 2, 'archipel'),
    (['LESSER ANTILLES'], 'Petites Antilles', 2, 'archipel'),
    (['BAHAMA ISLANDS'], 'îles Bahamas', 3, 'archipel'),
    (['Maldive Islands'], 'Maldives', 2, 'archipel'),
    (['SEYCHELLES'], 'Seychelles', 3, 'archipel'),
    (['Føroyar'], 'îles Féroé', 3, 'archipel'),
    (['FIJI'], 'Fidji', 3, 'archipel'),
    (['PHILIPPINES'], 'Philippines', 2, 'archipel'),
    (['JAPAN'], 'archipel du Japon', 2, 'archipel'),
    (['Cyclades'], 'Cyclades', 2, 'archipel'),
]
PENINSULAS = [  # classe Pen/cape (et la péninsule Ibérique, classée plateau)
    (['PENÍNSULA IBÉRICA'], 'péninsule Ibérique', 1, 'péninsule'),
    (['SCANDINAVIA'], 'Scandinavie', 1, 'péninsule'),
    (['BALKAN PEN.'], 'péninsule des Balkans', 1, 'péninsule'),
    (['ARABIAN PENINSULA'], "péninsule d'Arabie", 1, 'péninsule'),
    (['INDOCHINA PENINSULA'], 'péninsule indochinoise', 2, 'péninsule'),
    (['INDIA'], 'sous-continent indien', 2, 'sous-continent'),
    (['SOMALI PENINSULA'], "Corne de l'Afrique", 2, 'péninsule'),
    (['KAMCHATKA PENINSULA'], 'Kamtchatka', 2, 'péninsule'),
    (['PEN. DE YUCATÁN'], 'péninsule du Yucatán', 2, 'péninsule'),
    (['FLORIDA'], 'Floride', 2, 'péninsule'),
    (['KOREA'], 'péninsule de Corée', 2, 'péninsule'),
    (['CRIMEA'], 'Crimée', 2, 'péninsule'),
    (['BAJA CALIFORNIA'], 'Basse-Californie', 3, 'péninsule'),
    (['MALAY PENINSULA'], 'péninsule Malaise', 3, 'péninsule'),
    (['KOLA PENINSULA'], 'péninsule de Kola', 3, 'péninsule'),
    (['YAMAL PENINSULA'], 'Yamal', 3, 'péninsule'),
]
# Les cols : (clé, nom, niveau, [lon, lat]). Des points ; tolérance de toucher de 25 km.
PASSES = [
    ('Grand-Saint-Bernard', 'col du Grand-Saint-Bernard', 1, [7.171, 45.869]),
    ('Petit-Saint-Bernard', 'col du Petit-Saint-Bernard', 3, [6.884, 45.679]),
    ('Mont-Cenis', 'col du Mont-Cenis', 3, [6.902, 45.247]),
    ('Montgenevre', 'col du Montgenèvre', 3, [6.722, 44.934]),
    ('Simplon', 'col du Simplon', 2, [8.033, 46.251]),
    ('Saint-Gothard', 'col du Saint-Gothard', 2, [8.561, 46.559]),
    ('Brenner', 'col du Brenner', 2, [11.507, 47.004]),
    ('Roncevaux', 'col de Roncevaux', 1, [-1.319, 42.998]),
    ('Somport', 'col du Somport', 3, [-0.53, 42.79]),
    ('Tourmalet', 'col du Tourmalet', 2, [0.145, 42.909]),
    ('Galibier', 'col du Galibier', 2, [6.408, 45.064]),
    ('Khyber', 'passe de Khyber', 1, [71.1, 34.1]),
    ('Khunjerab', 'col du Khunjerab', 3, [75.42, 36.85]),
    ('Nathu La', 'Nathu La', 3, [88.831, 27.386]),
    ('Libertadores', 'passage des Libertadores (Cristo Redentor)', 2, [-70.093, -32.824]),
    ('Cumberland Gap', 'Cumberland Gap', 2, [-83.67, 36.6]),
    ('South Pass', 'South Pass', 3, [-108.883, 42.367]),
]
# Les grandes forêts : des polygones grossiers dessinés à la main, [lon, lat] ; Natural Earth n'a pas de couverture forestière vectorielle.
FORESTS = [
    ('forêt amazonienne', 1, 'forêt tropicale humide', [[-78.0, 0.5], [-76.0, 2.5], [-72.0, 2.0], [-67.0, 3.5], [-64.0, 4.0], [-60.0, 5.0], [-57.0, 4.5], [-54.0, 3.8], [-51.5, 4.2], [-50.0, 1.5], [-48.5, -1.0], [-46.0, -2.5], [-44.0, -3.0], [-46.5, -5.5], [-49.0, -7.5], [-50.0, -9.5], [-54.0, -11.5], [-58.0, -12.5], [-61.0, -13.5], [-64.0, -12.5], [-66.5, -14.0], [-69.0, -13.0], [-73.0, -11.0], [-75.0, -8.5], [-77.0, -6.0], [-78.0, -3.5], [-78.5, -1.0]]),
    ('forêt du bassin du Congo', 1, 'forêt tropicale humide', [[9.0, -0.5], [9.5, 2.5], [12.0, 4.5], [15.5, 4.8], [18.5, 4.2], [22.0, 4.5], [26.0, 4.0], [28.5, 3.0], [30.0, 1.5], [29.0, -1.5], [27.5, -4.0], [25.0, -5.5], [22.0, -5.5], [19.0, -5.0], [15.0, -4.5], [13.0, -5.0], [12.0, -4.0], [11.0, -3.0], [10.0, -1.5]]),
    ('taïga eurasiatique', 1, 'forêt boréale (conifères)', [[10.0, 64.0], [20.0, 68.0], [30.0, 68.5], [40.0, 67.0], [50.0, 67.0], [60.0, 67.5], [70.0, 67.0], [80.0, 69.0], [90.0, 70.0], [100.0, 70.5], [110.0, 70.0], [125.0, 71.0], [140.0, 70.0], [150.0, 68.0], [160.0, 65.0], [160.0, 59.0], [150.0, 59.0], [140.0, 57.0], [135.0, 54.0], [132.0, 47.0], [128.0, 50.0], [120.0, 53.0], [110.0, 52.0], [100.0, 52.0], [90.0, 53.0], [80.0, 55.0], [70.0, 56.0], [60.0, 56.0], [50.0, 56.0], [40.0, 57.0], [32.0, 58.0], [26.0, 59.0], [20.0, 59.5], [16.0, 58.0], [12.0, 59.5], [8.0, 62.0]]),
    ('forêt boréale d\'Amérique du Nord', 1, 'forêt boréale (conifères)', [[-160.0, 68.0], [-150.0, 68.0], [-135.0, 69.0], [-125.0, 68.0], [-115.0, 66.0], [-105.0, 62.0], [-100.0, 60.0], [-94.0, 58.5], [-88.0, 56.0], [-80.0, 55.0], [-76.0, 57.0], [-70.0, 58.0], [-64.0, 58.5], [-60.0, 55.0], [-56.0, 52.0], [-58.0, 50.0], [-65.0, 49.0], [-70.0, 47.0], [-75.0, 46.0], [-80.0, 47.0], [-88.0, 48.0], [-95.0, 50.0], [-102.0, 52.0], [-110.0, 54.0], [-118.0, 55.0], [-125.0, 55.0], [-130.0, 56.0], [-135.0, 58.0], [-140.0, 60.0], [-148.0, 61.0], [-155.0, 60.0], [-160.0, 62.0], [-165.0, 64.0]]),
    ('forêt de Bornéo', 2, 'forêt tropicale humide', [[109.5, 1.5], [111.0, 2.5], [114.0, 3.5], [116.5, 4.5], [117.5, 2.0], [117.0, 0.0], [116.5, -1.5], [114.0, -3.0], [111.0, -2.5], [110.0, -1.0], [109.0, 0.5]]),
    ('forêt de Nouvelle-Guinée', 2, 'forêt tropicale humide', [[133.0, -1.0], [136.0, -2.0], [139.0, -2.5], [142.0, -3.0], [145.5, -4.5], [147.5, -6.0], [148.5, -8.5], [146.5, -8.5], [144.0, -8.0], [141.0, -7.5], [139.0, -8.0], [137.5, -5.0], [135.0, -4.0], [133.5, -3.0]]),
    ('forêt tempérée du nord-est de l\'Amérique du Nord', 2, 'forêt tempérée de feuillus', [[-93.0, 46.0], [-88.0, 46.0], [-83.0, 46.0], [-77.0, 45.0], [-71.0, 45.0], [-69.0, 44.0], [-70.0, 42.0], [-74.0, 40.0], [-76.0, 37.0], [-78.0, 34.0], [-82.0, 33.0], [-86.0, 33.0], [-90.0, 34.0], [-92.0, 36.0], [-94.0, 38.0], [-96.0, 41.0], [-95.0, 44.0]]),
    ('forêt pluviale tempérée du Pacifique nord-américain', 2, 'forêt pluviale tempérée', [[-137.0, 58.8], [-134.0, 56.3], [-131.5, 53.8], [-128.5, 51.0], [-126.5, 49.5], [-125.0, 48.3], [-124.2, 46.5], [-124.3, 43.5], [-124.2, 40.5], [-122.8, 40.5], [-122.6, 43.5], [-122.2, 46.5], [-122.0, 48.5], [-123.5, 50.0], [-125.5, 52.0], [-128.0, 54.5], [-130.5, 56.5], [-133.5, 58.8], [-135.5, 60.0]]),
    ('Forêt-Noire (Schwarzwald)', 2, 'forêt de montagne (sapins et épicéas)', [[8.2, 48.9], [8.7, 48.9], [8.9, 48.3], [8.8, 47.8], [8.3, 47.55], [7.6, 47.6], [7.7, 48.2], [8.0, 48.7]]),
    ('forêt des Landes', 2, 'forêt cultivée de pins maritimes', [[-1.2, 45.2], [-0.6, 45.1], [-0.1, 44.6], [-0.2, 44.0], [-0.9, 43.8], [-1.4, 44.0], [-1.3, 44.7]]),

]

# Précision de la simplification (degrés) et de l'arrondi des coordonnées
EPS = {'island': 0.01, 'peninsula': 0.05, 'river': 0.012, 'canal': 0, 'sea': 0.04, 'lake': 0.01, 'desert': 0.06, 'mountain': 0.05, 'strait': 0.01, 'plateau': 0.06}
MIN_AREA = {'island': 0.0, 'peninsula': 0.3, 'sea': 0.15, 'lake': 0.0, 'desert': 0.3, 'mountain': 0.25, 'strait': 0.0, 'plateau': 0.3}


def slug(text):
    import re
    import unicodedata
    text = text.replace('œ', 'oe').replace('Œ', 'oe')
    s = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def rdp(points, eps):
    """Douglas-Peucker itératif (pas de récursion : certaines lignes ont des milliers de points)."""
    if eps <= 0 or len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        (ax, ay), (bx, by) = points[a], points[b]
        dx, dy = bx - ax, by - ay
        norm = dx * dx + dy * dy
        far, far_i = 0.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            if norm == 0:
                d = math.hypot(px - ax, py - ay)
            else:
                u = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / norm))
                d = math.hypot(px - (ax + u * dx), py - (ay + u * dy))
            if d > far:
                far, far_i = d, i
        if far > eps:
            keep[far_i] = True
            stack.append((a, far_i))
            stack.append((far_i, b))
    return [p for p, k in zip(points, keep) if k]


def rnd(points):
    out = []
    for lon, lat in points:
        p = [round(lon, 2), round(lat, 2)]
        if not out or out[-1] != p:
            out.append(p)
    return out


def ring_area(ring):
    s = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


def simplify_ring(ring, eps):
    if ring[0] == ring[-1]:
        ring = ring[:-1]
    ring = rdp(ring + [ring[0]], eps)[:-1]
    ring = rnd(ring)
    if len(ring) < 3:
        return None
    return ring + [ring[0]]


def polygons_of(geom):
    if geom['type'] == 'Polygon':
        return [geom['coordinates']]
    if geom['type'] == 'MultiPolygon':
        return geom['coordinates']
    return []


def lines_of(geom):
    if geom['type'] == 'LineString':
        return [geom['coordinates']]
    if geom['type'] == 'MultiLineString':
        return geom['coordinates']
    return []


def build_polygon_geom(feats, eps, min_area):
    polys = []
    for f in feats:
        for rings in polygons_of(f['geometry']):
            outer = simplify_ring(rings[0], eps)
            if outer is None or ring_area(outer) < min_area:
                continue
            holes = [h for h in (simplify_ring(r, eps) for r in rings[1:]) if h and ring_area(h) >= max(min_area, 0.05)]
            polys.append([outer] + holes)
    if not polys:
        return None
    return {'type': 'Polygon', 'coordinates': polys[0]} if len(polys) == 1 else {'type': 'MultiPolygon', 'coordinates': polys}


def build_line_geom(feats, eps):
    lines = []
    for f in feats:
        for line in lines_of(f['geometry']):
            line = rnd(rdp([tuple(p[:2]) for p in line], eps))
            if len(line) >= 2:
                lines.append(line)
    if not lines:
        return None
    return {'type': 'LineString', 'coordinates': lines[0]} if len(lines) == 1 else {'type': 'MultiLineString', 'coordinates': lines}


def all_points(geom):
    if geom['type'] == 'Point':
        return [geom['coordinates']]
    if geom['type'] == 'LineString':
        return geom['coordinates']
    if geom['type'] == 'MultiLineString':
        return [p for l in geom['coordinates'] for p in l]
    if geom['type'] == 'Polygon':
        return [p for r in geom['coordinates'] for p in r]
    return [p for poly in geom['coordinates'] for r in poly for p in r]


def bbox(geom):
    pts = all_points(geom)
    if geom['type'] == 'Point':
        x, y = pts[0]
        return [round(x - 0.6, 2), round(y - 0.6, 2), round(x + 0.6, 2), round(y + 0.6, 2)]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return [round(min(xs), 2), round(min(ys), 2), round(max(xs), 2), round(max(ys), 2)]


def in_ring(ring, x, y):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def dist_to_ring(ring, x, y):
    best = 1e9
    for (ax, ay), (bx, by) in zip(ring, ring[1:]):
        dx, dy = bx - ax, by - ay
        n = dx * dx + dy * dy
        u = 0 if n == 0 else max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / n))
        best = min(best, math.hypot(x - (ax + u * dx), y - (ay + u * dy)))
    return best


def anchor(geom):
    """Un point DANS la forme : le milieu d'une ligne, ou le point d'un polygone le plus loin de ses bords."""
    if geom['type'] == 'Point':
        return list(geom['coordinates'])
    if geom['type'] in ('LineString', 'MultiLineString'):
        lines = [geom['coordinates']] if geom['type'] == 'LineString' else geom['coordinates']
        longest = max(lines, key=len)
        return list(longest[len(longest) // 2])
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    biggest = max(polys, key=lambda p: ring_area(p[0]))
    outer = biggest[0]
    xs, ys = [p[0] for p in outer], [p[1] for p in outer]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    best, best_d = None, -1
    # Une forme fine (un détroit) rate souvent la grille large : on affine jusqu'à trouver un point dedans.
    for n in (22, 80, 240):
        for i in range(n + 1):
            for j in range(n + 1):
                x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n
                if not in_ring(outer, x, y) or any(in_ring(h, x, y) for h in biggest[1:]):
                    continue
                d = dist_to_ring(outer, x, y)
                if d > best_d:
                    best, best_d = [round(x, 2), round(y, 2)], d
        if best:
            break
    return best or list(outer[0])


def disc(center, radius_km, n=40):
    lon, lat = center
    ring = []
    for i in range(n):
        a = 2 * math.pi * i / n
        dlat = radius_km * math.sin(a) / 111.2
        dlon = radius_km * math.cos(a) / (111.2 * math.cos(math.radians(lat)))
        ring.append([round(lon + dlon, 3), round(lat + dlat, 3)])
    return {'type': 'Polygon', 'coordinates': [ring + [ring[0]]]}


def load(ne_dir, name):
    with open(os.path.join(ne_dir, name + '.geojson'), encoding='utf-8') as fh:
        return json.load(fh)['features']


def by_name(features, key):
    index = {}
    for f in features:
        n = f['properties'].get(key)
        if n:
            index.setdefault(n, []).append(f)
    return index


def build_items(ne_dir):
    items, missing = [], []
    seen = set()

    def add(entry, kind, ne_names, fr, tier, sub, geom, hand=False, flags=()):
        if geom is None:
            missing.append(fr)
            return
        iid = kind + '-' + slug(fr.split(' (')[0])
        if iid in seen:
            iid += '-2'
        seen.add(iid)
        item = {'id': iid, 'k': kind, 's': sub, 'n': fr, 't': tier, 'c': anchor(geom), 'b': bbox(geom), 'g': geom}
        if hand:
            item['h'] = 1
        if 'd' in flags:
            item['d'] = 1
        items.append(item)

    rivers = by_name([f for f in load(ne_dir, 'ne_10m_rivers_lake_centerlines') if f['properties'].get('featurecla') == 'River'], 'name')
    for names, fr, tier, sub in RIVERS:
        feats = [f for n in names for f in rivers.get(n, [])]
        add(None, 'river', names, fr, tier, sub, build_line_geom(feats, EPS['river']))

    marine = by_name(load(ne_dir, 'ne_10m_geography_marine_polys'), 'name')
    for table, kind in ((OCEANS, 'sea'), (SEAS, 'sea'), (STRAITS, 'strait')):
        for row in table:
            names, fr, tier, sub = row[:4]
            feats = [f for n in names for f in marine.get(n, [])]
            eps = 0.25 if sub == 'océan' else EPS[kind]
            geom = build_polygon_geom(feats, eps, 0 if sub == 'océan' else MIN_AREA[kind])
            add(None, kind, names, fr, tier, sub, geom, flags=row[4:])
    lakes = by_name(load(ne_dir, 'ne_10m_lakes'), 'name')
    for row in LAKES:
        names, fr, tier, sub = row[:4]
        feats = [f for n in names for f in lakes.get(n, [])]
        add(None, 'lake', names, fr, tier, sub, build_polygon_geom(feats, EPS['lake'], 0), flags=row[4:])
    regions = by_name(load(ne_dir, 'ne_10m_geography_regions_polys'), 'NAME')
    for table, kind in ((DESERTS, 'desert'), (MOUNTAINS, 'mountain'), (PLATEAUS, 'plateau'), (ISLANDS, 'island'), (PENINSULAS, 'peninsula')):
        for row in table:
            names, fr, tier, sub = row[:4]
            feats = [f for n in names for f in regions.get(n, [])]
            add(None, kind, names, fr, tier, sub, build_polygon_geom(feats, EPS[kind], MIN_AREA[kind]), flags=row[4:])

    # Les sommets (un point) et les forêts (un polygone grossier) : à la main.
    for key, fr, tier, lonlat in PEAKS:
        add(None, 'peak', [key], fr, tier, 'sommet', {'type': 'Point', 'coordinates': lonlat})
    for key, fr, tier, lonlat in VOLCANOES:
        add(None, 'volcano', [key], fr, tier, 'volcan', {'type': 'Point', 'coordinates': lonlat})
    for key, fr, tier, lonlat in PASSES:
        add(None, 'pass', [key], fr, tier, 'col', {'type': 'Point', 'coordinates': lonlat})
    for fr, tier, sub, ring in FORESTS:
        add(None, 'forest', [fr], fr, tier, sub, {'type': 'Polygon', 'coordinates': [ring + [ring[0]]]}, hand=True)
    for key, fr, tier, center, radius in HAND_STRAITS:
        add(None, 'strait', [key], fr, tier, 'bras de mer' if key in ('Yucatan Channel', 'Drake Passage') else 'détroit', disc(center, radius), hand=True)
    for key, fr, tier, pts in CANALS:
        add(None, 'canal', [key], fr, tier, 'canal', {'type': 'LineString', 'coordinates': pts}, hand=True)

    # Le nom d'un détroit dit « Pas de Calais (détroit du Pas-de-Calais) » : on garde le nom court à l'écran.
    for item in items:
        item['n'] = item['n'].replace('Pas de Calais (détroit du Pas-de-Calais)', 'Pas de Calais')
    return items, missing


def build_relief(raster, out_path, width=4096, lat_s=-60.0, lat_n=80.0, quality=82):
    """Le relief, re-projeté en Mercator (MapLibre place l'image par ses quatre coins, en Mercator) : sans cela
    le Groenland et la Sibérie seraient écrasés. Le TIFF fait 10800 × 5400 : on le réduit d'abord."""
    import numpy as np
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    src = Image.open(raster).convert('RGB')
    w0 = width
    src = src.resize((w0, w0 // 2), Image.LANCZOS)
    a = np.asarray(src, dtype=np.float32)
    merc = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
    y_n, y_s = merc(lat_n), merc(lat_s)
    height = int(round(width * (y_n - y_s) / (2 * math.pi)))
    out = np.empty((height, width, 3), dtype=np.float32)
    for row in range(height):
        y = y_n - (y_n - y_s) * (row + 0.5) / height
        lat = math.degrees(2 * math.atan(math.exp(y)) - math.pi / 2)
        r = (90 - lat) / 180 * a.shape[0] - 0.5
        r0 = int(max(0, min(a.shape[0] - 2, math.floor(r))))
        f = min(1.0, max(0.0, r - r0))
        out[row] = a[r0] * (1 - f) + a[r0 + 1] * f
    img = Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))
    img.save(out_path, 'WEBP', quality=quality, method=6)
    return width, height


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ne-dir', required=True)
    ap.add_argument('--raster')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'geo'))
    ap.add_argument('--no-relief', action='store_true')
    args = ap.parse_args()

    items, missing = build_items(args.ne_dir)
    if missing:
        sys.exit('Introuvable dans Natural Earth : ' + ', '.join(missing))
    out = os.path.abspath(args.out)
    os.makedirs(out, exist_ok=True)
    data = {'source': 'Natural Earth (domaine public) ; canaux et certains détroits tracés à la main', 'items': items}
    path = os.path.join(out, 'physical.json')
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, separators=(',', ':'))
    print('physical.json : %d éléments, %.0f Ko' % (len(items), os.path.getsize(path) / 1024))
    for kind in sorted({i['k'] for i in items}):
        print('  %-8s %d' % (kind, sum(1 for i in items if i['k'] == kind)))
    if not args.no_relief:
        if not args.raster:
            sys.exit('--raster est requis (ou --no-relief)')
        w, h = build_relief(args.raster, os.path.join(out, 'relief.webp'))
        print('relief.webp : %d × %d, %.0f Ko' % (w, h, os.path.getsize(os.path.join(out, 'relief.webp')) / 1024))


if __name__ == '__main__':
    main()
