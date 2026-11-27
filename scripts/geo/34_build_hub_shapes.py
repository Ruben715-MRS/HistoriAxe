#!/usr/bin/env python3
"""Les silhouettes des tuiles de l'écran Géographie (js/app/geo-hub.js) : le monde, rangé par continent, et cinq pays détaillés.

Produit js/geoHubShapes.js (const GEO_HUB_SHAPES), chargé avec l'app : les tuiles se dessinent sans rien télécharger, hors ligne compris.
Aucune source nouvelle, aucun réseau : assets/geo/countries.json (contours de l'Atlas des pays, Natural Earth, domaine public) et le continent de
chaque pays dans assets/geo/countries-facts.json. Projection équirectangulaire (x = longitude, y = −latitude), contours simplifiés
(Douglas-Peucker) et petites îles écartées : une tuile fait 100 pixels de large, le détail n'y servirait à rien.

  GEO_HUB_SHAPES = {
    world: { ISO3: [continent (eu|af|as|am|oc|other), d] },   un pays par entrée : les tuiles et les cartes du monde le colorent selon sa maîtrise ;
    countries: { USA|CAN|DEU|ITA|CHN: d },                     les cinq pays détaillés, plus fins ;
    frdep: { code: d }                                        les 96 départements de métropole (boîte de 100 de large, comme les régions des aperçus)
  }

Relancer : python3 scripts/geo/34_build_hub_shapes.py
"""
import json
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GEO = os.path.join(ROOT, 'assets', 'geo')
OUT = os.path.join(ROOT, 'js', 'geoHubShapes.js')

CONTINENTS = {'Europe': 'eu', 'Afrique': 'af', 'Asie': 'as', 'Océanie': 'oc',
              'Amérique du Nord': 'am', 'Amérique du Sud': 'am', 'Amérique centrale': 'am'}
DETAIL = ['USA', 'CAN', 'DEU', 'ITA', 'CHN']


def simplify(pts, tol):
    """Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    (ax, ay), (bx, by) = pts[0], pts[-1]
    length = math.hypot(bx - ax, by - ay)
    best, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        d = abs((by - ay) * px - (bx - ax) * py + bx * ay - by * ax) / length if length else math.hypot(px - ax, py - ay)
        if d > best:
            best, idx = d, i
    if best > tol:
        return simplify(pts[:idx + 1], tol)[:-1] + simplify(pts[idx:], tol)
    return [pts[0], pts[-1]]


def area(ring):
    return abs(sum(ring[i][0] * ring[i - 1][1] - ring[i - 1][0] * ring[i][1] for i in range(len(ring)))) / 2


def span_of(geometry):
    """L'étendue du plus grand morceau du pays (pour les États-Unis : sans l'Alaska ni les Aléoutiennes, à cheval sur l'antiméridien)."""
    polys = geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']]
    ring = max((poly[0] for poly in polys), key=area)
    xs = [p[0] for p in ring]
    ys = [p[1] for p in ring]
    return max(max(xs) - min(xs), max(ys) - min(ys))


def num(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


def path(geometry, tol, min_area):
    polys = geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']]
    out = []
    for poly in polys:
        ring = [(lon, -max(min(lat, 84), -58)) for lon, lat in poly[0]]
        if area(ring) < min_area:
            continue
        s = simplify(ring, tol)
        if len(s) < 4:
            continue
        out.append('M' + 'L'.join(num(x) + ' ' + num(y) for x, y in s[:-1]) + 'Z')
    return ''.join(out)


def france_departments():
    """Les départements de métropole, dans la boîte des régions des aperçus (js/app/geo-launch.js : GL_FR) : 100 de large."""
    k = math.cos(math.radians(46.5))
    scale = 100 / ((9.6 + 5.2) * k)
    with open(os.path.join(GEO, 'france-departements.json'), encoding='utf-8') as f:
        features = json.load(f)['features']
    out = {}
    for feat in features:
        code = feat['properties']['id']
        if code.startswith('97'):
            continue
        polys = feat['geometry']['coordinates'] if feat['geometry']['type'] == 'MultiPolygon' else [feat['geometry']['coordinates']]
        parts = []
        for poly in polys:
            ring = [((lon + 5.2) * k * scale, (51.15 - lat) * scale) for lon, lat in poly[0]]
            if area(ring) < 0.3:
                continue
            s = simplify(ring, 0.35)
            if len(s) >= 4:
                parts.append('M' + 'L'.join(num(x) + ' ' + num(y) for x, y in s[:-1]) + 'Z')
        out[code] = ''.join(parts)
    return dict(sorted(out.items()))


def main():
    with open(os.path.join(GEO, 'countries-facts.json'), encoding='utf-8') as f:
        cont = {c['id']: c.get('cont') for c in json.load(f)['countries']}
    with open(os.path.join(GEO, 'countries.json'), encoding='utf-8') as f:
        features = json.load(f)['features']
    world, countries = {}, {}
    for feat in features:
        cid = feat['properties']['id']
        if cont.get(cid) == 'Antarctique':
            continue
        key = CONTINENTS.get(cont.get(cid), 'other')
        d = path(feat['geometry'], 0.6, 0.6)
        if d:
            world[cid] = [key, d]
        if cid in DETAIL:
            # Une tolérance à l'échelle du pays : la tuile le montre seul, sur environ 150 pixels.
            span = span_of(feat['geometry'])
            countries[cid] = path(feat['geometry'], span / 150, (span / 60) ** 2)
    data = {'world': dict(sorted(world.items())), 'countries': {k: countries[k] for k in DETAIL}, 'frdep': france_departments()}
    body = json.dumps(data, separators=(',', ':'), ensure_ascii=False)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('// Produit par scripts/geo/34_build_hub_shapes.py (ne pas modifier à la main) : les silhouettes des tuiles de l\'écran Géographie.\n')
        f.write('// Contours de l\'Atlas des pays (Natural Earth, domaine public), simplifiés ; x = longitude, y = −latitude.\n')
        f.write('const GEO_HUB_SHAPES = ' + body + ';\n')
        f.write("if (typeof module === 'object' && module.exports) module.exports = GEO_HUB_SHAPES;\n")
    print('js/geoHubShapes.js :', len(body) // 1024, 'Ko')


if __name__ == '__main__':
    main()
