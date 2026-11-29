#!/usr/bin/env python3
"""« Remplir la carte » de la France (départements, régions) et du monde entier.

Produit, au format des fichiers de Régions du monde (assets/geo/admin1-<cc>.json, voir 31_build_admin1.py et 33_build_continents.py), que lisent
js/modes/admin.js et js/adminCore.js :
  - admin1-fr.json    : les 96 départements de métropole (l'outre-mer est trop loin pour tenir sur la même carte) ;
  - admin1-frreg.json : les 13 régions de métropole ;
  - admin1-wd.json    : les 194 États du monde (les 193 membres de l'ONU et le Vatican), comme les cinq continents réunis.
Aucune source nouvelle, aucun réseau : les contours et les fiches de « Régions et départements » (assets/geo/france*.json : IGN Admin Express, INSEE,
Licence Ouverte) et de l'Atlas des pays (assets/geo/countries*.json : Natural Earth, domaine public).

CHOIX : les régions n'ont pas de préfecture dans france.json ; leur chef-lieu est écrit ici (CHEFS_LIEUX). Un département de moins de DOT_BELOW km²
(Paris et la petite couronne, le Territoire de Belfort) est aussi un point sur la carte, comme les micro-États ; au-dessous de TOL_BELOW, un clic à quelques
km compte juste. Le monde reprend les choix éditoriaux des continents (33_build_continents.py) : ni territoire dépendant ni entité contestée.

Relancer : python3 scripts/geo/35_build_fill_maps.py
"""
import json
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEO = os.path.join(ROOT, 'assets', 'geo')
SOURCE_FR = 'Contours : IGN Admin Express (2018), simplifiés ; noms, préfectures : INSEE via geo.api.gouv.fr (Licence Ouverte Etalab).'
SOURCE_WD = "Contours simplifiés : Natural Earth (domaine public). Noms, capitales et superficies : les fiches de l'Atlas des pays."
CHEFS_LIEUX = {'11': 'Paris', '24': 'Orléans', '27': 'Dijon', '28': 'Rouen', '32': 'Lille', '44': 'Strasbourg', '52': 'Nantes', '53': 'Rennes',
               '75': 'Bordeaux', '76': 'Toulouse', '84': 'Lyon', '93': 'Marseille', '94': 'Ajaccio'}
DOT_BELOW = 800        # km² : un département plus petit est aussi un point
TOL_BELOW = 5000       # km² : au-dessous, un clic à côté compte juste (marge en km, `tol`)
WORLD_DOT_BELOW = 2500
NOT_PLAYED = {'ATA'}


def polygons(geometry):
    return [geometry['coordinates']] if geometry['type'] == 'Polygon' else geometry['coordinates']


def ring_area_km2(ring):
    """Aire d'un anneau (lon, lat) en km², projection équivalente locale."""
    lat0 = sum(p[1] for p in ring) / len(ring)
    k = 111.32 * math.cos(math.radians(lat0))
    pts = [(p[0] * k, p[1] * 110.57) for p in ring]
    return abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))) / 2


def area_km2(geometry):
    return sum(ring_area_km2(poly[0]) - sum(ring_area_km2(h) for h in poly[1:]) for poly in polygons(geometry))


def box_of(geometries):
    xs = [p[0] for g in geometries for poly in polygons(g) for p in poly[0]]
    ys = [p[1] for g in geometries for poly in polygons(g) for p in poly[0]]
    return [min(xs), min(ys), max(xs), max(ys)]


def centroid(geometry):
    best = max(polygons(geometry), key=lambda p: ring_area_km2(p[0]))
    ring = best[0][:-1]
    return [round(sum(p[0] for p in ring) / len(ring), 3), round(sum(p[1] for p in ring) / len(ring), 3)]


def touches(geometry, window):
    b = box_of([geometry])
    return b[0] <= window[2] and b[2] >= window[0] and b[1] <= window[3] and b[3] >= window[1]


def load(name):
    with open(os.path.join(GEO, name), encoding='utf-8') as f:
        return json.load(f)


def zone_item(code, name, cap, c, area, dot_below):
    item = {'id': code, 'n': name, 'cap': {'n': cap}, 'c': c, 'area': round(area)}
    if area < TOL_BELOW:
        item['tol'] = min(25, max(3, round(0.35 * math.sqrt(area), 1)))
    return item


def neighbours(window):
    """Les pays voisins de la France, dessinés en gris (jamais demandés)."""
    facts = {c['id']: c for c in load('countries-facts.json')['countries']}
    out = []
    for f in load('countries.json')['features']:
        cid = f['properties']['id']
        if cid == 'FRA' or cid in NOT_PLAYED:
            continue
        # Seulement les morceaux qui entrent dans la vue : l'Espagne sans les Canaries, les Pays-Bas sans les Antilles.
        kept = [poly for poly in polygons(f['geometry']) if touches({'type': 'Polygon', 'coordinates': poly}, window)]
        if kept:
            out.append({'type': 'Feature', 'properties': {'id': cid, 'n': facts.get(cid, {}).get('n', cid)}, 'geometry': {'type': 'MultiPolygon', 'coordinates': kept}})
    return out


def write(cc, out, what):
    path = os.path.join(GEO, 'admin1-%s.json' % cc)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print('%s : %d %s, %d Ko' % (cc, len(out['items']), what, os.path.getsize(path) // 1024))


def build_france():
    france = load('france.json')
    deps = {d['code']: d for d in france['departements'] if not d['drom']}
    regs = {r['code']: r for r in france['regions'] if not r['drom']}
    dep_geo = {f['properties']['id']: f['geometry'] for f in load('france-departements.json')['features'] if f['properties']['id'] in deps}
    reg_geo = {f['properties']['id']: f['geometry'] for f in load('france-regions.json')['features'] if f['properties']['id'] in regs}
    view = box_of(list(dep_geo.values()))
    window = [view[0] - 1.5, view[1] - 1.5, view[2] + 1.5, view[3] + 1.5]
    context = {'type': 'FeatureCollection', 'features': neighbours(window)}
    for cc, records, geoms, what in (('fr', deps, dep_geo, 'départements'), ('frreg', regs, reg_geo, 'régions')):
        items, features = [], []
        for code in sorted(records, key=lambda k: records[k]['n']):
            r = records[code]
            area = area_km2(geoms[code])
            cap = r['pref']['n'] if cc == 'fr' else CHEFS_LIEUX[code]
            item = zone_item(code, r['n'], cap, r['c'], area, DOT_BELOW)
            if cc == 'fr' and area < DOT_BELOW:
                item['dot'] = centroid(geoms[code])
            items.append(item)
            features.append({'type': 'Feature', 'properties': {'id': code}, 'geometry': geoms[code]})
        write(cc, {'v': 1, 'source': SOURCE_FR, 'cc': cc, 'bounds': [round(v, 3) for v in view], 'items': items,
                   'geo': {'type': 'FeatureCollection', 'features': features}, 'context': context}, what)


def build_world():
    facts = {c['id']: c for c in load('countries-facts.json')['countries']}
    geo = {f['properties']['id']: f['geometry'] for f in load('countries.json')['features']}
    ids = sorted((i for i, c in facts.items() if not c.get('st') and i not in NOT_PLAYED and i in geo), key=lambda i: facts[i]['n'])
    items, features = [], []
    for i in ids:
        c = facts[i]
        item = {'id': i, 'n': c['n'], 'cap': {'n': c['cap'].split(' (')[0].split(' ; ')[0]}, 'c': c['c'], 'area': c['area']}
        if c['area'] < TOL_BELOW:
            item['tol'] = min(25, max(4, round(0.35 * math.sqrt(c['area']), 1)))
        if c['area'] < WORLD_DOT_BELOW:
            item['dot'] = centroid(geo[i])
        items.append(item)
        features.append({'type': 'Feature', 'properties': {'id': i}, 'geometry': geo[i]})
    context = [{'type': 'Feature', 'properties': {'id': i, 'n': c['n']}, 'geometry': geo[i]}
               for i, c in sorted(facts.items()) if i not in ids and i not in NOT_PLAYED and i in geo]
    write('wd', {'v': 1, 'source': SOURCE_WD, 'cc': 'wd', 'continent': True, 'bounds': [-180, -58, 180, 80], 'items': items,
                 'geo': {'type': 'FeatureCollection', 'features': features}, 'context': {'type': 'FeatureCollection', 'features': context}}, 'États')


if __name__ == '__main__':
    build_france()
    build_world()
