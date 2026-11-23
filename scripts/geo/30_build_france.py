#!/usr/bin/env python3
"""Régions et départements de France : contours, codes, préfectures, populations.

Produit trois fichiers lus par js/modes/france.js (règles : js/franceCore.js) :
  assets/geo/france-departements.json   contours des 101 départements (FeatureCollection, properties.id = code INSEE)
  assets/geo/france-regions.json        contours des 18 régions (13 métropolitaines + 5 d'outre-mer)
  assets/geo/france.json                fiches : régions, départements (code, nom, région, population), préfectures (nom, position, population)

Sources (millésime INSEE/IGN 2018, Licence Ouverte Etalab) :
  - contours : IGN Admin Express COG, simplifiés par https://github.com/gregoiredavid/france-geojson ;
    on les simplifie encore ici (Douglas-Peucker) pour que l'app télécharge peu ;
  - noms, codes, rattachement à la région, communes et populations : https://geo.api.gouv.fr (INSEE).
Les préfectures sont écrites à la main ci-dessous (PREFECTURES) et CONTRÔLÉES : chacune doit être une commune du département dans l'API,
sinon le script s'arrête. Une préfecture n'est pas toujours la plus grande ville du département (Mende, Privas, Foix…).

Usage : python3 scripts/geo/30_build_france.py            (télécharge dans scripts/geo/work/france/, puis écrit les trois fichiers)
        python3 scripts/geo/30_build_france.py --offline  (relit le cache, sans réseau)
"""
import http.client
import json
import os
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.path.join(os.path.dirname(__file__), 'work', 'france')
OUT = os.path.join(ROOT, 'assets', 'geo')
RAW = 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/'
API = 'https://geo.api.gouv.fr/'
OFFLINE = '--offline' in sys.argv

# Les cinq départements et régions d'outre-mer (codes INSEE des départements ; les régions portent les codes 01, 02, 03, 04, 06).
DROM = ['971', '972', '973', '974', '976']
DROM_REGION = {'971': '01', '972': '02', '973': '03', '974': '04', '976': '06'}

# La préfecture de chaque département (une seule par département).
PREFECTURES = {
    '01': 'Bourg-en-Bresse', '02': 'Laon', '03': 'Moulins', '04': 'Digne-les-Bains', '05': 'Gap', '06': 'Nice', '07': 'Privas',
    '08': 'Charleville-Mézières', '09': 'Foix', '10': 'Troyes', '11': 'Carcassonne', '12': 'Rodez', '13': 'Marseille', '14': 'Caen',
    '15': 'Aurillac', '16': 'Angoulême', '17': 'La Rochelle', '18': 'Bourges', '19': 'Tulle', '2A': 'Ajaccio', '2B': 'Bastia',
    '21': 'Dijon', '22': 'Saint-Brieuc', '23': 'Guéret', '24': 'Périgueux', '25': 'Besançon', '26': 'Valence', '27': 'Évreux',
    '28': 'Chartres', '29': 'Quimper', '30': 'Nîmes', '31': 'Toulouse', '32': 'Auch', '33': 'Bordeaux', '34': 'Montpellier',
    '35': 'Rennes', '36': 'Châteauroux', '37': 'Tours', '38': 'Grenoble', '39': 'Lons-le-Saunier', '40': 'Mont-de-Marsan',
    '41': 'Blois', '42': 'Saint-Étienne', '43': 'Le Puy-en-Velay', '44': 'Nantes', '45': 'Orléans', '46': 'Cahors', '47': 'Agen',
    '48': 'Mende', '49': 'Angers', '50': 'Saint-Lô', '51': 'Châlons-en-Champagne', '52': 'Chaumont', '53': 'Laval',
    '54': 'Nancy', '55': 'Bar-le-Duc', '56': 'Vannes', '57': 'Metz', '58': 'Nevers', '59': 'Lille', '60': 'Beauvais', '61': 'Alençon',
    '62': 'Arras', '63': 'Clermont-Ferrand', '64': 'Pau', '65': 'Tarbes', '66': 'Perpignan', '67': 'Strasbourg', '68': 'Colmar',
    '69': 'Lyon', '70': 'Vesoul', '71': 'Mâcon', '72': 'Le Mans', '73': 'Chambéry', '74': 'Annecy', '75': 'Paris',
    '76': 'Rouen', '77': 'Melun', '78': 'Versailles', '79': 'Niort', '80': 'Amiens', '81': 'Albi', '82': 'Montauban', '83': 'Toulon',
    '84': 'Avignon', '85': 'La Roche-sur-Yon', '86': 'Poitiers', '87': 'Limoges', '88': 'Épinal', '89': 'Auxerre', '90': 'Belfort',
    '91': 'Évry-Courcouronnes', '92': 'Nanterre', '93': 'Bobigny', '94': 'Créteil', '95': 'Cergy',
    '971': 'Basse-Terre', '972': 'Fort-de-France', '973': 'Cayenne', '974': 'Saint-Denis', '976': 'Mamoudzou'
}


def fetch(url, name):
    path = os.path.join(WORK, name)
    if not os.path.exists(path):
        if OFFLINE:
            sys.exit('absent du cache (--offline) : ' + name)
        os.makedirs(WORK, exist_ok=True)
        req = urllib.request.Request(url, headers={'User-Agent': 'historiaxe-build-france'})
        # Quelques essais : un téléchargement coupé en route (réseau, proxy) se reprend, et le cache garde ce qui est déjà venu.
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    data = r.read()
                with open(path, 'wb') as f:
                    f.write(data)
                break
            except (OSError, http.client.HTTPException) as e:
                if attempt == 3:
                    sys.exit('téléchargement impossible : ' + url + ' (' + str(e) + ')')
                time.sleep(2 * (attempt + 1))
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def norm(s):
    s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()
    return ''.join(c if c.isalnum() else ' ' for c in s).split()


# --- Simplification (Douglas-Peucker sur un anneau fermé) ---------------------------------------------

def perp(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    if dx == 0 and dy == 0:
        return ((p[0] - a[0]) ** 2 + (p[1] - a[1]) ** 2) ** 0.5
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return ((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2) ** 0.5


def dp(points, tol):
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        far, idx = 0, -1
        for k in range(i + 1, j):
            d = perp(points[k], points[i], points[j])
            if d > far:
                far, idx = d, k
        if far > tol:
            keep[idx] = True
            stack.append((i, idx))
            stack.append((idx, j))
    return [p for p, k in zip(points, keep) if k]


def simplify_ring(ring, tol, digits):
    pts = [(round(x, digits), round(y, digits)) for x, y in ring[:-1]]
    out = dp(pts + [pts[0]], tol)[:-1]
    if len(out) < 4:   # un anneau trop petit disparaît
        return None
    return [list(p) for p in out] + [list(out[0])]


def area(ring):
    return abs(sum(ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1] for i in range(len(ring) - 1))) / 2


def simplify_geometry(geom, tol, digits, min_area):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    out = []
    for poly in polys:
        if area(poly[0]) < min_area:
            continue
        rings = [simplify_ring(r, tol, digits) for r in poly]
        if rings[0] is None:
            continue
        out.append([r for r in rings if r is not None])
    if not out:
        sys.exit('un contour a disparu à la simplification')
    return {'type': 'MultiPolygon', 'coordinates': out}


def centre_of(geom):
    # Le centre du plus grand polygone (moyenne des sommets de son anneau extérieur) : où poser un repère, rien de plus.
    polys = geom['coordinates']
    big = max(polys, key=lambda p: area(p[0]))[0]
    return [round(sum(p[0] for p in big[:-1]) / (len(big) - 1), 3), round(sum(p[1] for p in big[:-1]) / (len(big) - 1), 3)]


def main():
    deps_api = fetch(API + 'departements', 'api-departements.json')
    regs_api = fetch(API + 'regions', 'api-regions.json')
    dep_geo = fetch(RAW + 'departements-version-simplifiee.geojson', 'departements-metropole.geojson')
    reg_geo = fetch(RAW + 'regions-version-simplifiee.geojson', 'regions-metropole.geojson')
    dep_om = fetch(RAW + 'departements-avec-outre-mer.geojson', 'departements-outre-mer.geojson')
    reg_om = fetch(RAW + 'regions-avec-outre-mer.geojson', 'regions-outre-mer.geojson')

    geo_dep = {f['properties']['code']: f['geometry'] for f in dep_geo['features']}
    for f in dep_om['features']:
        if f['properties']['code'] in DROM:
            geo_dep[f['properties']['code']] = f['geometry']
    geo_reg = {f['properties']['code']: f['geometry'] for f in reg_geo['features']}
    for f in reg_om['features']:
        if f['properties']['code'] in DROM_REGION.values():
            geo_reg[f['properties']['code']] = f['geometry']

    codes = sorted(d['code'] for d in deps_api)
    assert len(codes) == 101, len(codes)
    assert set(codes) == set(PREFECTURES) == set(geo_dep), (set(codes) ^ set(PREFECTURES), set(codes) ^ set(geo_dep))

    deps, dep_features = [], []
    for d in sorted(deps_api, key=lambda d: d['code']):
        code = d['code']
        communes = fetch(API + 'communes?' + urllib.parse.urlencode({'codeDepartement': code, 'fields': 'nom,population,centre'}), 'communes-' + code + '.json')
        pop = sum(c.get('population') or 0 for c in communes)
        wanted = norm(PREFECTURES[code])
        pref = [c for c in communes if norm(c['nom']) == wanted]
        if len(pref) != 1 or not pref[0].get('centre'):
            sys.exit('préfecture introuvable ou ambiguë : ' + code + ' ' + PREFECTURES[code] + ' → ' + str([c['nom'] for c in pref]))
        pref = pref[0]
        reg = d['codeRegion']
        geom = simplify_geometry(geo_dep[code], 0.004 if code not in DROM else 0.01, 3, 0.0002 if code not in DROM else 0.003)
        deps.append({
            'code': code, 'n': d['nom'], 'reg': reg, 'pop': pop,
            'pref': {'n': PREFECTURES[code], 'c': [round(pref['centre']['coordinates'][0], 3), round(pref['centre']['coordinates'][1], 3)], 'pop': pref.get('population') or 0},
            'c': centre_of(geom), 'drom': code in DROM
        })
        dep_features.append({'type': 'Feature', 'properties': {'id': code}, 'geometry': geom})

    regs, reg_features = [], []
    for r in sorted(regs_api, key=lambda r: r['code']):
        code = r['code']
        if code not in geo_reg:
            sys.exit('contour de région absent : ' + code + ' ' + r['nom'])
        geom = simplify_geometry(geo_reg[code], 0.004 if code not in DROM_REGION.values() else 0.01, 3, 0.0002 if code not in DROM_REGION.values() else 0.003)
        regs.append({'code': code, 'n': r['nom'], 'c': centre_of(geom), 'drom': code in DROM_REGION.values(),
                     'deps': [d['code'] for d in deps if d['reg'] == code], 'pop': sum(d['pop'] for d in deps if d['reg'] == code)})
        reg_features.append({'type': 'Feature', 'properties': {'id': code}, 'geometry': geom})
    assert len(regs) == 18, len(regs)
    assert all(r['deps'] for r in regs)
    assert sum(len(r['deps']) for r in regs) == 101

    def dump(name, obj):
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))
            f.write('\n')
        print(name, os.path.getsize(os.path.join(OUT, name)), 'octets')

    dump('france-departements.json', {'type': 'FeatureCollection', 'features': dep_features})
    dump('france-regions.json', {'type': 'FeatureCollection', 'features': reg_features})
    dump('france.json', {'v': 1, 'source': 'IGN Admin Express COG (millésime 2018, simplifié par gregoiredavid/france-geojson) ; INSEE via geo.api.gouv.fr (Licence Ouverte Etalab)',
                         'regions': regs, 'departements': deps})


if __name__ == '__main__':
    main()
