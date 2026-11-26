#!/usr/bin/env python3
"""Les États des cinq continents : Europe, Amérique, Afrique, Asie, Océanie.

Produit assets/geo/admin1-<cc>.json (cc = eu, am, af, as, oc), lus par js/modes/admin.js (règles : js/adminCore.js), exactement comme les fichiers des cinq
pays (31_build_admin1.py) : « Remplir la carte » et les trois autres jeux de « Régions du monde » les traitent comme un pays dont les « zones » sont des États.
Aucune source nouvelle, aucun réseau : tout vient de assets/geo/countries.json (contours simplifiés, Natural Earth, domaine public) et de
assets/geo/countries-facts.json (nom français, capitale, continent, superficie, statut), les fichiers de l'Atlas des pays.

Un fichier :
  { v, source, cc, continent: true, lonOffset?: -60, bounds [ouest, sud, est, nord] (la vue de la carte, qui sert aussi de cadre au dessin SVG),
    items: [{ id (code à trois lettres), n, cap: { n }, c, area, tol?, dot? }],
    geo: FeatureCollection (properties.id) — les États du continent,
    context: FeatureCollection (properties.id, n) — les autres pays et territoires qui entrent dans la vue : on les dessine en gris, ils ne sont pas demandés }

CHOIX ÉDITORIAUX (documentés dans le README) :
  - Les États de chaque continent sont ceux de la fiche de l'Atlas (champ `cont`, sans statut particulier) : Europe 44 (la Russie compte ici, comme dans l'Atlas ; avec
    le Vatican), Amérique 35 (Amérique du Nord, centrale, Caraïbes et du Sud), Afrique 54, Asie 47 (la Turquie, Chypre, la Géorgie, l'Arménie
    et l'Azerbaïdjan comptent en Asie, comme dans l'Atlas), Océanie 14. Soit les 193 membres de l'ONU et l'observateur Vatican (la Palestine, non membre, n'est pas demandée).
  - Le Kosovo, Taïwan, la Palestine et le Sahara occidental (statut contesté ; la Palestine n'est pas membre de l'ONU et ses frontières sont incertaines, comme le Quiz
    des pays l'exclut aussi), et tous les territoires dépendants (Groenland, Porto Rico, Polynésie française…), ne sont pas
    demandés : ils sont dessinés en gris (« contexte ») pour que la carte soit complète.
  - Chaque État est limité à son continent : les territoires d'outre-mer d'un État d'un autre continent (la Guyane française, La Réunion, les Canaries) ne sont pas
    des polygones de cet État ici (`KEEP`) ; ils apparaissent en gris dans la carte où ils se trouvent.
  - L'Océanie traverse l'antiméridien (Fidji, Kiribati, Tonga, Samoa, les îles Chatham), que MapLibre ne laisse pas franchir (`renderWorldCopies: false`). Ses
    longitudes sont donc décalées d'une constante (`lonOffset`, −60°) : l'ouest de l'antiméridien passe d'abord à l'est (+360°), puis tout recule de 60°. La carte
    n'a ni fond ni nom, et la projection (Mercator) comme les distances ne dépendent pas d'une longitude constante : rien ne se voit, sinon une carte d'un seul tenant.
    Les longitudes du fichier ne sont donc PAS les vraies, mais les clics et les contours sont dans le même repère, et rien d'autre ne les lit.
  - Un État de moins de 5 000 km² (Monaco, Nauru, les Seychelles…) accepte un clic à quelques km (`tol`) ; sous 2 500 km², il est un point sur la carte (`dot`),
    puisqu'on ne verrait pas son contour à l'échelle d'un continent.

Usage : python3 scripts/geo/33_build_continents.py
"""
import json
import math
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
GEO = os.path.join(ROOT, 'assets', 'geo')
SOURCE = 'Natural Earth (domaine public), contours simplifiés de l\'Atlas des pays'

# Les continents : champs `cont` de l'Atlas, vue de la carte [ouest, sud, est, nord], fenêtre où un polygone d'un État est conservé [ouest, sud, est, nord].
CONTINENTS = {
    'eu': {'cont': ['Europe'], 'bounds': [-26, 34, 66, 72], 'keep': [-32, 32, 75, 75]},
    'am': {'cont': ['Amérique du Nord', 'Amérique du Sud'], 'bounds': [-170, -57, -30, 73], 'keep': [-180, -60, -25, 84]},
    'af': {'cont': ['Afrique'], 'bounds': [-26, -36, 60, 38], 'keep': [-27, -36, 65, 38]},
    'as': {'cont': ['Asie'], 'bounds': [25, -12, 148, 58], 'keep': [25, -12, 150, 60]},
    'oc': {'cont': ['Océanie'], 'bounds': [108, -50, 214, 16], 'keep': [108, -50, 215, 20], 'offset': -60},
}
EXTRA = set()                        # aucun ajout : la Palestine (non membre de l'ONU, frontières incertaines) est en gris, comme le Kosovo ou Taïwan
NOT_PLAYED = {'ATA'}                 # l'Antarctique n'est pas dessiné
TOL_BELOW = 5000                     # km² : au-dessous, un clic « à côté » compte juste
DOT_BELOW = 2500                     # km² : au-dessous, l'État est un point sur la carte


def polygons(geometry):
    return [geometry['coordinates']] if geometry['type'] == 'Polygon' else geometry['coordinates']


def box_of(polygon):
    xs = [p[0] for p in polygon[0]]
    ys = [p[1] for p in polygon[0]]
    return min(xs), min(ys), max(xs), max(ys)


def touches(box, window):
    return box[0] <= window[2] and box[2] >= window[0] and box[1] <= window[3] and box[3] >= window[1]


def unwrapped(polygon, offset):
    """Un polygone de l'hémisphère ouest passe à l'est (+360°) quand la carte traverse l'antiméridien (offset non nul)."""
    if not offset or box_of(polygon)[2] > 0:
        return polygon
    return [[[round(p[0] + 360, 3), p[1]] for p in ring] for ring in polygon]


def moved(polygon, offset):
    return [[[round(p[0] + offset, 3), p[1]] for p in ring] for ring in polygon] if offset else polygon


def build_geometry(geometry, window, offset):
    """Les polygones qui touchent la fenêtre (dans les longitudes prolongées), puis décalés de `offset`."""
    kept = []
    for poly in polygons(geometry):
        poly = unwrapped(poly, offset)
        if touches(box_of(poly), window):
            kept.append(moved(poly, offset))
    return {'type': 'MultiPolygon', 'coordinates': kept} if kept else None


def centroid(geometry):
    """Le centre du plus grand polygone (par sa boîte) : là où poser le point d'un micro-État."""
    best = max(polygons(geometry), key=lambda p: (box_of(p)[2] - box_of(p)[0]) * (box_of(p)[3] - box_of(p)[1]))
    ring = best[0][:-1]
    return [round(sum(p[0] for p in ring) / len(ring), 3), round(sum(p[1] for p in ring) / len(ring), 3)]


def main():
    facts = {c['id']: c for c in json.load(open(os.path.join(GEO, 'countries-facts.json'), encoding='utf-8'))['countries']}
    geo = {f['properties']['id']: f['geometry'] for f in json.load(open(os.path.join(GEO, 'countries.json'), encoding='utf-8'))['features']}
    for cc, spec in CONTINENTS.items():
        offset = spec.get('offset', 0)
        ids = [i for i, c in facts.items() if c['cont'] in spec['cont'] and (not c.get('st') or i in EXTRA) and i not in NOT_PLAYED]
        ids.sort(key=lambda i: facts[i]['n'])
        view = spec['bounds']
        wide = [view[0] - 6, view[1] - 6, view[2] + 6, view[3] + 6]
        items, features = [], []
        for i in ids:
            c = facts[i]
            g = build_geometry(geo[i], spec['keep'], offset)
            if g is None:
                raise SystemExit('%s : aucun polygone de %s dans la fenêtre' % (cc, i))
            item = {'id': i, 'n': c['n'], 'cap': {'n': c['cap'].split(' (')[0].split(' ; ')[0]}, 'c': c['c'], 'area': c['area']}
            if offset:
                item['c'] = [round(item['c'][0] + (360 if item['c'][0] < 0 else 0) + offset, 3), item['c'][1]]
            if c['area'] < TOL_BELOW:
                item['tol'] = min(25, max(4, round(0.35 * math.sqrt(c['area']), 1)))
            if c['area'] < DOT_BELOW:
                item['dot'] = centroid(g)
            items.append(item)
            features.append({'type': 'Feature', 'properties': {'id': i}, 'geometry': g})
        context = []
        for i, c in sorted(facts.items()):
            if i in ids or i in NOT_PLAYED:
                continue
            g = build_geometry(geo[i], wide, offset)
            if g is not None:
                context.append({'type': 'Feature', 'properties': {'id': i, 'n': c['n']}, 'geometry': g})
        out = {'v': 1, 'source': SOURCE, 'cc': cc, 'continent': True, 'bounds': [view[0] + offset, view[1], view[2] + offset, view[3]], 'items': items,
               'geo': {'type': 'FeatureCollection', 'features': features}, 'context': {'type': 'FeatureCollection', 'features': context}}
        if offset:
            out['lonOffset'] = offset
        path = os.path.join(GEO, 'admin1-%s.json' % cc)
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        print('%s : %d États, %d pays et territoires en gris, %d Ko' % (cc, len(items), len(context), os.path.getsize(path) // 1024))


if __name__ == '__main__':
    main()
