#!/usr/bin/env python3
"""Subdivisions de cinq pays : États américains, Länder, provinces canadiennes, régions d'Italie, provinces de Chine.

Produit assets/geo/admin1-<cc>.json (cc = us, de, ca, it, cn), lus par js/modes/admin.js (règles : js/adminCore.js). Un fichier par pays :
  { v, source, cc, bounds [ouest, sud, est, nord] (la vue de la carte), items: [{ id, n (nom français), cap: { n, c, pop }, c (un point dans la zone),
    area (km²), far? (territoire loin de la carte : Alaska, Hawaï) }], geo: FeatureCollection (properties.id) }

Sources : contours et noms français : Natural Earth 1:10m, « Admin 1 – States, Provinces » (domaine public) ; positions des capitales : Natural Earth
« Populated Places ». Les capitales (nom français) sont écrites ci-dessous (CAPITALS) et CONTRÔLÉES : chacune doit correspondre à un lieu de Natural Earth
situé dans la zone (ou à moins de 25 km), sinon le script s'arrête.
Choix éditoriaux (documentés dans le README) :
  - États-Unis : les 50 États, sans le district de Columbia (ce n'est pas un État) ; l'Alaska et Hawaï sont « far » (hors de la carte des jeux « Touchez… ») ;
    les Grands Lacs sont retranchés des contours (Natural Earth les laisse dans les polygones des États : sans cela le Michigan, le Wisconsin, etc.
    débordent sur les lacs) ; de même pour les provinces canadiennes ;
  - Italie : Natural Earth ne donne que les 110 provinces ; on les fusionne par région (shapely) ;
  - Chine : les 31 divisions de niveau provincial de la Chine continentale (provinces, régions autonomes, municipalités). Ni Taïwan, ni Hong Kong, ni Macao,
    ni les îles de la mer de Chine méridionale : on ne tranche pas là-dessus dans un jeu de géographie scolaire.

Usage : pip install shapely ; python3 scripts/geo/31_build_admin1.py [--offline]
"""
import http.client
import json
import math
import os
import sys
import time
import unicodedata
import urllib.request

from shapely.geometry import MultiPolygon, Point, Polygon, mapping, shape
from shapely.ops import unary_union
from shapely.validation import make_valid

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.path.join(os.path.dirname(__file__), 'work', 'admin1')
OUT = os.path.join(ROOT, 'assets', 'geo')
RAW = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
OFFLINE = '--offline' in sys.argv

SOURCE = 'Natural Earth 1:10m, Admin 1 – States, Provinces, et Populated Places (domaine public)'

# Les capitales : code → (nom français, [noms possibles dans Natural Earth, pour le contrôle]).
CAPITALS = {
    'us': {
        'AL': ('Montgomery', ['Montgomery']), 'AK': ('Juneau', ['Juneau']), 'AZ': ('Phoenix', ['Phoenix']), 'AR': ('Little Rock', ['Little Rock']),
        'CA': ('Sacramento', ['Sacramento']), 'CO': ('Denver', ['Denver']), 'CT': ('Hartford', ['Hartford']), 'DE': ('Dover', ['Dover']),
        'FL': ('Tallahassee', ['Tallahassee']), 'GA': ('Atlanta', ['Atlanta']), 'HI': ('Honolulu', ['Honolulu']), 'ID': ('Boise', ['Boise']),
        'IL': ('Springfield', ['Springfield']), 'IN': ('Indianapolis', ['Indianapolis']), 'IA': ('Des Moines', ['Des Moines']), 'KS': ('Topeka', ['Topeka']),
        'KY': ('Frankfort', ['Frankfort']), 'LA': ('Bâton-Rouge', ['Baton Rouge']), 'ME': ('Augusta', ['Augusta']), 'MD': ('Annapolis', ['Annapolis']),
        'MA': ('Boston', ['Boston']), 'MI': ('Lansing', ['Lansing']), 'MN': ('Saint Paul', ['Saint Paul', 'St. Paul']), 'MS': ('Jackson', ['Jackson']),
        'MO': ('Jefferson City', ['Jefferson City']), 'MT': ('Helena', ['Helena']), 'NE': ('Lincoln', ['Lincoln']), 'NV': ('Carson City', ['Carson City']),
        'NH': ('Concord', ['Concord']), 'NJ': ('Trenton', ['Trenton']), 'NM': ('Santa Fe', ['Santa Fe']), 'NY': ('Albany', ['Albany']),
        'NC': ('Raleigh', ['Raleigh']), 'ND': ('Bismarck', ['Bismarck']), 'OH': ('Columbus', ['Columbus']), 'OK': ('Oklahoma City', ['Oklahoma City']),
        'OR': ('Salem', ['Salem']), 'PA': ('Harrisburg', ['Harrisburg']), 'RI': ('Providence', ['Providence']), 'SC': ('Columbia', ['Columbia']),
        'SD': ('Pierre', ['Pierre']), 'TN': ('Nashville', ['Nashville']), 'TX': ('Austin', ['Austin']), 'UT': ('Salt Lake City', ['Salt Lake City']),
        'VT': ('Montpelier', ['Montpelier']), 'VA': ('Richmond', ['Richmond']), 'WA': ('Olympia', ['Olympia']), 'WV': ('Charleston', ['Charleston']),
        'WI': ('Madison', ['Madison']), 'WY': ('Cheyenne', ['Cheyenne'])
    },
    'de': {
        'BW': ('Stuttgart', ['Stuttgart']), 'BY': ('Munich', ['Munich', 'München']), 'BE': ('Berlin', ['Berlin']), 'BB': ('Potsdam', ['Potsdam']),
        'HB': ('Brême', ['Bremen']), 'HH': ('Hambourg', ['Hamburg']), 'HE': ('Wiesbaden', ['Wiesbaden']), 'MV': ('Schwerin', ['Schwerin']),
        'NI': ('Hanovre', ['Hannover', 'Hanover']), 'NW': ('Düsseldorf', ['Düsseldorf', 'Dusseldorf']), 'RP': ('Mayence', ['Mainz']),
        'SL': ('Sarrebruck', ['Saarbrücken', 'Saarbrucken']), 'SN': ('Dresde', ['Dresden']), 'ST': ('Magdebourg', ['Magdeburg']),
        'SH': ('Kiel', ['Kiel']), 'TH': ('Erfurt', ['Erfurt'])
    },
    'ca': {
        'BC': ('Victoria', ['Victoria']), 'AB': ('Edmonton', ['Edmonton']), 'SK': ('Regina', ['Regina']), 'MB': ('Winnipeg', ['Winnipeg']),
        'ON': ('Toronto', ['Toronto']), 'QC': ('Québec', ['Québec', 'Quebec']), 'NB': ('Fredericton', ['Fredericton']), 'NS': ('Halifax', ['Halifax']),
        'PE': ('Charlottetown', ['Charlottetown']), 'NL': ('Saint-Jean de Terre-Neuve', ["St. John's", 'Saint John’s', "Saint John's"]),
        'YT': ('Whitehorse', ['Whitehorse']), 'NT': ('Yellowknife', ['Yellowknife']), 'NU': ('Iqaluit', ['Iqaluit'])
    },
    'it': {
        'piemonte': ('Turin', ['Torino', 'Turin']), 'valle-d-aosta': ('Aoste', ['Aosta', 'Aoste']), 'lombardia': ('Milan', ['Milano', 'Milan']),
        'trentino-alto-adige': ('Trente', ['Trento', 'Trente']), 'veneto': ('Venise', ['Venezia', 'Venice']),
        'friuli-venezia-giulia': ('Trieste', ['Trieste']), 'liguria': ('Gênes', ['Genova', 'Genoa']), 'emilia-romagna': ('Bologne', ['Bologna']),
        'toscana': ('Florence', ['Firenze', 'Florence']), 'umbria': ('Pérouse', ['Perugia']), 'marche': ('Ancône', ['Ancona']), 'lazio': ('Rome', ['Roma', 'Rome']),
        'abruzzo': ("L'Aquila", ["L'Aquila", 'L’Aquila', 'Aquila']), 'molise': ('Campobasso', ['Campobasso']), 'campania': ('Naples', ['Napoli', 'Naples']),
        'apulia': ('Bari', ['Bari']), 'basilicata': ('Potenza', ['Potenza']), 'calabria': ('Catanzaro', ['Catanzaro']), 'sicily': ('Palerme', ['Palermo']),
        'sardegna': ('Cagliari', ['Cagliari'])
    },
    'cn': {
        'BJ': ('Pékin', ['Beijing']), 'TJ': ('Tianjin', ['Tianjin']), 'SH': ('Shanghai', ['Shanghai']), 'CQ': ('Chongqing', ['Chongqing']),
        'HE': ('Shijiazhuang', ['Shijiazhuang']), 'SX': ('Taiyuan', ['Taiyuan']), 'LN': ('Shenyang', ['Shenyang']), 'JL': ('Changchun', ['Changchun']),
        'HL': ('Harbin', ['Harbin']), 'JS': ('Nankin', ['Nanjing']), 'ZJ': ('Hangzhou', ['Hangzhou']), 'AH': ('Hefei', ['Hefei']), 'FJ': ('Fuzhou', ['Fuzhou']),
        'JX': ('Nanchang', ['Nanchang']), 'SD': ('Jinan', ['Jinan']), 'HA': ('Zhengzhou', ['Zhengzhou']), 'HB': ('Wuhan', ['Wuhan']),
        'HN': ('Changsha', ['Changsha']), 'GD': ('Canton', ['Guangzhou']), 'HI': ('Haikou', ['Haikou']), 'SC': ('Chengdu', ['Chengdu']),
        'GZ': ('Guiyang', ['Guiyang']), 'YN': ('Kunming', ['Kunming']), 'SN': ("Xi'an", ["Xi'an", 'Xian', "Xi’an"]), 'GS': ('Lanzhou', ['Lanzhou']),
        'QH': ('Xining', ['Xining']), 'NM': ('Hohhot', ['Hohhot']), 'GX': ('Nanning', ['Nanning']), 'XZ': ('Lhassa', ['Lhasa']),
        'NX': ('Yinchuan', ['Yinchuan']), 'XJ': ('Ürümqi', ['Ürümqi', 'Urumqi', 'Ürümchi'])
    }
}

# Les noms français de Natural Earth qu'on corrige, ou qui manquent (« État de New York » : le nom d'un État, pas d'une ville).
NAME_FR = {
    'us': {'NY': 'New York', 'WA': 'Washington'},
    'ca': {},
    'de': {},
    'cn': {'NX': 'Ningxia', 'XZ': 'Tibet', 'BJ': 'Pékin', 'NM': 'Mongolie-Intérieure'},
    'it': {'piemonte': 'Piémont', 'valle-d-aosta': "Vallée d'Aoste", 'lombardia': 'Lombardie', 'trentino-alto-adige': 'Trentin-Haut-Adige', 'veneto': 'Vénétie',
           'friuli-venezia-giulia': 'Frioul-Vénétie julienne', 'liguria': 'Ligurie', 'emilia-romagna': 'Émilie-Romagne', 'toscana': 'Toscane', 'umbria': 'Ombrie',
           'marche': 'Marches', 'lazio': 'Latium', 'abruzzo': 'Abruzzes', 'molise': 'Molise', 'campania': 'Campanie', 'apulia': 'Pouilles',
           'basilicata': 'Basilicate', 'calabria': 'Calabre', 'sicily': 'Sicile', 'sardegna': 'Sardaigne'}
}
FAR = {'us': ['AK', 'HI']}
# Simplification (degrés) et surface minimale d'un polygone gardé (degrés carrés), par pays.
SIMPLIFY = {'us': (0.02, 0.02), 'de': (0.01, 0.001), 'ca': (0.04, 0.12), 'it': (0.01, 0.003), 'cn': (0.03, 0.02)}
DIGITS = {'us': 2, 'de': 3, 'ca': 2, 'it': 3, 'cn': 2}


def fetch(name):
    path = os.path.join(WORK, name)
    if not os.path.exists(path):
        if OFFLINE:
            sys.exit('absent du cache (--offline) : ' + name)
        os.makedirs(WORK, exist_ok=True)
        req = urllib.request.Request(RAW + name, headers={'User-Agent': 'historiaxe-build-admin1'})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=280) as r:
                    data = r.read()
                with open(path, 'wb') as f:
                    f.write(data)
                break
            except (OSError, http.client.HTTPException) as e:
                if attempt == 3:
                    sys.exit('téléchargement impossible : ' + name + ' (' + str(e) + ')')
                time.sleep(3 * (attempt + 1))
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def norm(s):
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
    return ''.join(c if c.isalnum() else ' ' for c in s).split()


def slug(s):
    return '-'.join(norm(s))


def km_between(a, b):
    r = math.pi / 180
    dlat, dlon = (b[1] - a[1]) * r, (b[0] - a[0]) * r
    h = math.sin(dlat / 2) ** 2 + math.cos(a[1] * r) * math.cos(b[1] * r) * math.sin(dlon / 2) ** 2
    return 2 * 6371 * math.asin(min(1, math.sqrt(h)))


def polygons(geom):
    if isinstance(geom, MultiPolygon):
        return list(geom.geoms)
    if isinstance(geom, Polygon):
        return [geom]
    return [g for g in getattr(geom, 'geoms', []) if isinstance(g, (Polygon, MultiPolygon))] and [p for g in geom.geoms for p in polygons(g)]


def clean(geom, cc):
    """Simplifie, retire les petits polygones, arrondit ; renvoie un MultiPolygon GeoJSON (dict)."""
    tol, min_area = SIMPLIFY[cc]
    keep = [p for p in polygons(geom) if p.area >= min_area]
    if not keep:
        keep = [max(polygons(geom), key=lambda p: p.area)]
    out = []
    for p in keep:
        q = p.simplify(tol, preserve_topology=True)
        for piece in polygons(q):
            if piece.is_empty or piece.area < min_area / 4:
                continue
            m = mapping(piece)
            rings = [[[round(x, DIGITS[cc]), round(y, DIGITS[cc])] for x, y in ring] for ring in m['coordinates']]
            out.append(rings)
    return {'type': 'MultiPolygon', 'coordinates': out}


def ring_area(coords):
    """Aire sphérique d'un anneau (km²), par la formule des trapèzes sur la sphère (rayon 6371 km)."""
    r = math.pi / 180
    total = 0.0
    for (x1, y1), (x2, y2) in zip(coords, coords[1:]):
        total += (x2 - x1) * r * (2 + math.sin(y1 * r) + math.sin(y2 * r))
    return abs(total) * 6371 ** 2 / 2


def geodesic_area(geom):
    """Superficie (km²) d'un contour (anneaux extérieurs moins trous). Natural Earth laisse `area_sqkm` à zéro : on la calcule."""
    return sum(ring_area(list(p.exterior.coords)) - sum(ring_area(list(h.coords)) for h in p.interiors) for p in polygons(geom))


def places_for(places, iso):
    return [p for p in places['features'] if p['properties']['iso_a2'] == iso]


def find_capital(cc, code, geom, places, iso):
    french, aliases = CAPITALS[cc][code]
    wanted = {tuple(norm(a)) for a in aliases}
    best = None
    for p in places_for(places, iso):
        pr = p['properties']
        names = {tuple(norm(pr.get('name'))), tuple(norm(pr.get('nameascii')))}
        names |= {tuple(norm(x)) for x in (pr.get('namealt') or '').split(';') if x}
        if not (names & wanted):
            continue
        lon, lat = p['geometry']['coordinates']
        km = 0 if geom.contains(Point(lon, lat)) else geom.distance(Point(lon, lat)) * 111
        if km <= 25 and (best is None or (km, -(pr.get('pop_max') or 0)) < (best[0], -(best[1].get('pop_max') or 0))):
            best = (km, pr, [round(lon, 3), round(lat, 3)])
    if best is None:
        sys.exit('capitale introuvable dans la zone : ' + cc + ' ' + code + ' ' + french + ' ' + str(aliases))
    return {'n': french, 'c': best[2], 'pop': int(best[1].get('pop_max') or 0)}


GREAT_LAKES = ('Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 'Lake Ontario')


def water(lakes):
    """Les Grands Lacs, en une seule géométrie (à retrancher des contours des États américains)."""
    return unary_union([make_valid(shape(f['geometry'])) for f in lakes['features'] if f['properties'].get('name') in GREAT_LAKES])


def units(cc, feats, lakes):
    """Les zones d'un pays : liste de (code, nom français, géométrie shapely, surface km²)."""
    out = []
    if cc == 'it':
        groups = {}
        for f in feats:
            pr = f['properties']
            groups.setdefault(pr['region'], []).append(f)
        for region, fs in groups.items():
            code = slug(region)
            geom = unary_union([make_valid(shape(f['geometry'])) for f in fs]).buffer(0.0005).buffer(-0.0005)
            out.append((code, NAME_FR['it'][code], geom, geodesic_area(geom)))
        return out
    for f in feats:
        pr = f['properties']
        code = pr['iso_3166_2'].split('-')[1]
        geom = make_valid(shape(f['geometry']))
        if cc in ('us', 'ca'):
            geom = geom.difference(lakes)
        if cc == 'us' and code in ('AK',):
            # La pointe occidentale des Aléoutiennes, de l'autre côté de l'antiméridien : on la retire (elle étirerait le cadre sur 360°).
            geom = MultiPolygon([p for p in polygons(geom) if p.bounds[0] < 0])
        out.append((code, NAME_FR[cc].get(code) or pr['name_fr'] or pr['name'], geom, geodesic_area(geom)))
    return out


def main():
    admin = fetch('ne_10m_admin_1_states_provinces.geojson')
    places = fetch('ne_10m_populated_places_simple.geojson')
    lakes = water(fetch('ne_10m_lakes.geojson'))
    iso = {'us': 'US', 'de': 'DE', 'ca': 'CA', 'it': 'IT', 'cn': 'CN'}
    keep = {
        'us': lambda p: p['type_en'] == 'State',
        'de': lambda p: True,
        'ca': lambda p: True,
        'it': lambda p: True,
        'cn': lambda p: p['type_en'] in ('Province', 'Autonomous Region', 'Municipality')
    }
    for cc in ['us', 'de', 'ca', 'it', 'cn']:
        feats = [f for f in admin['features'] if f['properties']['iso_a2'] == iso[cc] and keep[cc](f['properties'])]
        zones = units(cc, feats, lakes)
        expected = {'us': 50, 'de': 16, 'ca': 13, 'it': 20, 'cn': 31}[cc]
        if len(zones) != expected:
            sys.exit(cc + ' : ' + str(len(zones)) + ' zones au lieu de ' + str(expected))
        if {z[0] for z in zones} != set(CAPITALS[cc]):
            sys.exit(cc + ' : codes et capitales ne correspondent pas : ' + str({z[0] for z in zones} ^ set(CAPITALS[cc])))
        items, features = [], []
        for code, name, geom, area in sorted(zones, key=lambda z: z[1]):
            cap = find_capital(cc, code, geom, places, iso[cc])
            cleaned = clean(geom, cc)
            point = geom.representative_point()
            item = {'id': code, 'n': name, 'cap': cap, 'c': [round(point.x, 3), round(point.y, 3)], 'area': int(round(area))}
            if code in FAR.get(cc, []):
                item['far'] = True
            items.append(item)
            features.append({'type': 'Feature', 'properties': {'id': code}, 'geometry': cleaned})
        # La vue de la carte : tout ce qui n'est pas « far », avec une marge.
        near = [make_valid(shape(f['geometry'])) for f, it in zip(features, items) if not it.get('far')]
        minx, miny, maxx, maxy = unary_union(near).bounds
        pad_x, pad_y = (maxx - minx) * 0.04, (maxy - miny) * 0.04
        bounds = [round(minx - pad_x, 2), round(miny - pad_y, 2), round(maxx + pad_x, 2), round(maxy + pad_y, 2)]
        path = os.path.join(OUT, 'admin1-' + cc + '.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump({'v': 1, 'source': SOURCE, 'cc': cc, 'bounds': bounds, 'items': items, 'geo': {'type': 'FeatureCollection', 'features': features}},
                      f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
        print('admin1-' + cc + '.json', os.path.getsize(path), 'octets', len(items), 'zones', bounds)


if __name__ == '__main__':
    main()
