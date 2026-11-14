# Les cartes du récit « La création de l'État d'Israël » (assets/recits/israel-1948/*.svg).
#  - partage.svg : le plan de partage de l'ONU (résolution 181, 29 novembre 1947), État juif, État arabe et zone
#    internationale de Jérusalem. SCHÉMA SIMPLIFIÉ : les limites de l'État arabe sont tracées à la main, d'après les cartes
#    de l'ONU, et ne sont qu'approchées ;
#  - armistice.svg : les lignes d'armistice de 1949 (la « Ligne verte », tracé simplifié) et les principaux lieux de la guerre.
# Le contour de la Palestine mandataire est celui du fond de carte de l'app (assets/geo/countries.json, Israël actuel, dont on
# retire le Golan), qui suit pour l'essentiel les frontières du mandat.
# Usage : python3 scripts/recits/cartes_israel_1948.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box, Polygon, Point
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of as _path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'israel-1948')
JEW = '#3E6FA8'
ARAB = '#4E8A55'
INTL = '#B08A3C'
FRONT = '#B3362B'
WATER = '#B7CFDB'
NEIGH = '#E9E3D6'

LON0, LON1, LAT0, LAT1 = 33.9, 36.3, 29.4, 33.45

# --- Les régions -------------------------------------------------------------------------------------------------------
ARAB_GALILEE = [(35.10, 33.09), (35.33, 33.08), (35.40, 32.95), (35.47, 32.80), (35.42, 32.66), (35.29, 32.60),
                (35.18, 32.66), (35.10, 32.80), (35.07, 32.86), (35.04, 32.88), (35.0, 33.1)]
ARAB_CENTRE = [(35.29, 32.60), (35.42, 32.50), (35.56, 32.40), (35.56, 31.77), (35.50, 31.60), (35.45, 31.40),
               (35.20, 31.25), (34.90, 31.12), (34.72, 31.20), (34.73, 31.42), (34.76, 31.62), (34.84, 31.80),
               (34.85, 31.92), (34.92, 31.98), (34.96, 32.12), (35.00, 32.30), (35.06, 32.45)]
ARAB_GAZA = [(34.62, 31.80), (34.72, 31.70), (34.76, 31.62), (34.60, 31.42), (34.45, 31.22), (34.30, 31.12),
             (34.15, 31.30), (34.40, 31.55)]
JAFFA = Point(34.755, 32.05).buffer(0.035)
JERUSALEM = Polygon([(35.12, 31.86), (35.32, 31.86), (35.33, 31.67), (35.15, 31.67)])
WEST_BANK = [(35.56, 32.40), (35.40, 32.53), (35.22, 32.56), (35.05, 32.47), (35.00, 32.33), (34.96, 32.20), (34.98, 32.05),
             (35.00, 31.93), (34.97, 31.84), (35.10, 31.83), (35.21, 31.79), (35.15, 31.74), (35.05, 31.70), (34.95, 31.60),
             (34.88, 31.48), (34.92, 31.37), (35.10, 31.36), (35.30, 31.38), (35.40, 31.38), (35.47, 31.50), (35.50, 31.77),
             (35.56, 31.77)]
GAZA_STRIP = [(34.49, 31.60), (34.56, 31.55), (34.40, 31.33), (34.27, 31.22), (34.21, 31.30)]


def path_of(g, P):
    # Les différences de polygones peuvent laisser des lignes ou des points : on ne garde que les surfaces.
    parts = [g] if g.geom_type in ('Polygon', 'MultiPolygon') else [x for x in getattr(g, 'geoms', []) if x.geom_type in ('Polygon', 'MultiPolygon')]
    return _path_of(unary_union(parts), P)


GOLAN = box(35.645, 32.68, 36.5, 33.5)


def mandate():
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    isr = unary_union([shape(f['geometry']).buffer(0.04) for f in feats if f['properties']['id'] in ('ISR', 'PSX')]).buffer(-0.04)
    return isr.difference(GOLAN)


def neighbours():
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    others = [shape(f['geometry']).buffer(0.01) for f in feats if f['properties']['id'] not in ('ISR', 'PSX')]
    others += [shape(f['geometry']).intersection(GOLAN) for f in feats if f['properties']['id'] == 'ISR']
    return unary_union(others).buffer(-0.01).intersection(box(LON0, LAT0, LON1, LAT1))


def head(P, aria):
    W, H = P.w, P.h
    return [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" aria-label="{aria}">',
            f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
            f'<path d="{path_of(neighbours(), P)}" fill="{NEIGH}" stroke="#B9AD98" stroke-width="0.8"/>']


def waters(P):
    def poly(pts):
        return '<path d="M' + ' L'.join('%.1f %.1f' % P(*c) for c in pts) + f'Z" fill="{WATER}"/>'
    return [poly([(35.55, 32.89), (35.62, 32.88), (35.645, 32.80), (35.62, 32.71), (35.57, 32.70), (35.52, 32.80)]),
            poly([(35.47, 31.77), (35.56, 31.75), (35.59, 31.5), (35.56, 31.3), (35.50, 31.12), (35.42, 31.1), (35.39, 31.25),
                  (35.395, 31.45), (35.44, 31.65)])]


def dot(P, lon, lat, name, sub='', dx=8, dy=4, anchor='start', col=INK, r=5, size=14):
    x, y = P(lon, lat)
    out = [f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#fff" stroke-width="1.5"/>',
           label(x + dx, y + dy, name, size, INK, anchor, 'bold')]
    if sub:
        out.append(label(x + dx, y + dy + 15, sub, 12, INK_SOFT, anchor, 'normal', 'italic'))
    return '\n'.join(out)


def country_labels(P):
    out = []
    for lon, lat, txt in [(35.75, 33.35, 'LIBAN'), (36.05, 32.95, 'SYRIE'), (35.95, 31.0, 'TRANSJORDANIE'), (33.95, 30.2, 'ÉGYPTE')]:
        x, y = P(lon, lat)
        out.append(label(x, y, txt, 14, INK_SOFT, 'middle', 'bold'))
    x, y = P(34.25, 32.35)
    out.append(label(x, y, 'Méditerranée', 14, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    return out


def carte_partage():
    P = Proj(LON0, LON1, LAT0, LAT1, 560)
    W, H = P.w, P.h
    m = mandate()
    arab = unary_union([Polygon(ARAB_GALILEE), Polygon(ARAB_CENTRE), Polygon(ARAB_GAZA), JAFFA]).intersection(m).difference(JERUSALEM)
    jew = m.difference(arab).difference(JERUSALEM)
    s = head(P, 'Schéma : le plan de partage de la Palestine voté par l’ONU le 29 novembre 1947')
    s.append(f'<path d="{path_of(jew, P)}" fill="{JEW}" fill-opacity="0.55" stroke="{JEW}" stroke-width="1"/>')
    s.append(f'<path d="{path_of(arab, P)}" fill="{ARAB}" fill-opacity="0.55" stroke="{ARAB}" stroke-width="1"/>')
    s.append(f'<path d="{path_of(JERUSALEM.intersection(m), P)}" fill="{INTL}" fill-opacity="0.75" stroke="{INTL}" stroke-width="1"/>')
    s += waters(P)
    s.append(dot(P, 35.21, 31.78, 'Jérusalem', 'zone internationale', 12, -6, 'start', INTL, 6))
    s.append(dot(P, 34.78, 32.08, 'Tel-Aviv', '', -10, -2, 'end'))
    s.append(dot(P, 34.75, 32.05, 'Jaffa', 'enclave arabe', -10, 14, 'end', ARAB))
    s.append(dot(P, 34.99, 32.80, 'Haïfa', '', -10, 4, 'end'))
    s.append(dot(P, 35.07, 32.93, 'Acre', '', -10, 0, 'end', ARAB))
    s.append(dot(P, 35.30, 32.70, 'Nazareth', '', 10, 14, 'start', ARAB))
    s.append(dot(P, 35.26, 32.22, 'Naplouse', '', 10, 4, 'start', ARAB))
    s.append(dot(P, 35.10, 31.53, 'Hébron', '', 10, 4, 'start', ARAB))
    s.append(dot(P, 34.79, 31.25, 'Beer-Sheva', '', 10, 4, 'start', ARAB))
    s.append(dot(P, 34.46, 31.50, 'Gaza', '', -10, 4, 'end', ARAB))
    x, y = P(34.95, 30.5)
    s.append(label(x, y, 'NÉGUEV', 15, '#24476F', 'middle', 'bold'))
    s += country_labels(P)
    lx, ly = 14, 14
    s.append(f'<rect x="{lx}" y="{ly}" width="250" height="80" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    for i, (col, op, txt) in enumerate([(JEW, 0.55, 'État juif (56 % du territoire)'), (ARAB, 0.55, 'État arabe (43 %)'),
                                         (INTL, 0.75, 'Jérusalem, zone internationale')]):
        s.append(f'<rect x="{lx+12}" y="{ly+10+i*23}" width="24" height="14" fill="{col}" fill-opacity="{op}" stroke="{col}"/>')
        s.append(label(lx + 46, ly + 22 + i * 23, txt, 13, INK, halo=False))
    s.append(label(W - 8, H - 10, 'Schéma simplifié', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def carte_armistice():
    P = Proj(LON0, LON1, LAT0, LAT1, 560)
    W, H = P.w, P.h
    m = mandate()
    wb = Polygon(WEST_BANK).intersection(m)
    gz = Polygon(GAZA_STRIP).buffer(0).intersection(m)
    isr = m.difference(wb).difference(gz)
    s = head(P, 'Carte : les lignes d’armistice de 1949 et les principaux lieux de la guerre de 1947-1949')
    s.append(f'<path d="{path_of(isr, P)}" fill="{JEW}" fill-opacity="0.45" stroke="{JEW}" stroke-width="1"/>')
    s.append(f'<path d="{path_of(wb, P)}" fill="{ARAB}" fill-opacity="0.45" stroke="#2E6B3A" stroke-width="2"/>')
    s.append(f'<path d="{path_of(gz, P)}" fill="#C9A15A" fill-opacity="0.6" stroke="#8C6A2C" stroke-width="2"/>')
    s += waters(P)
    places = [
        (35.21, 31.78, 'Jérusalem', 'ville coupée en deux', 12, -6, 'start', FRONT, 6),
        (35.18, 31.79, 'Deir Yassin', '9 avril 1948', 2, 22, 'end', FRONT, 4),
        (35.13, 31.65, 'Kfar Etzion', '13 mai 1948', 10, 14, 'start', FRONT, 4),
        (34.98, 31.84, 'Latrun', '', -10, -4, 'end', FRONT, 4),
        (34.89, 31.95, 'Lydda', 'juillet 1948', -10, -10, 'end', FRONT, 4),
        (34.78, 32.08, 'Tel-Aviv', '14 mai 1948', -10, -6, 'end', INK, 6),
        (34.99, 32.80, 'Haïfa', 'avril 1948', -10, 4, 'end', INK, 5),
        (35.50, 32.96, 'Safed', '', 10, -2, 'start', INK, 4),
        (34.46, 31.50, 'Gaza', '', -10, 4, 'end', INK, 5),
        (34.79, 31.25, 'Beer-Sheva', 'octobre 1948', 10, 4, 'start', INK, 5),
        (34.95, 29.56, 'Eilat', 'mars 1949', 10, 4, 'start', INK, 5),
    ]
    for lon, lat, name, sub, dx, dy, anchor, col, r in places:
        s.append(dot(P, lon, lat, name, sub, dx, dy, anchor, col, r))
    x, y = P(35.32, 32.12)
    s.append(label(x, y, 'CISJORDANIE', 13, '#24502C', 'middle', 'bold'))
    s.append(label(x, y + 15, 'annexée par la Jordanie', 11, '#24502C', 'middle', 'normal', 'italic'))
    x, y = P(34.95, 30.5)
    s.append(label(x, y, 'ISRAËL', 16, '#24476F', 'middle', 'bold'))
    s += country_labels(P)
    lx, ly = 14, 14
    s.append(f'<rect x="{lx}" y="{ly}" width="262" height="80" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    for i, (col, op, txt) in enumerate([(JEW, 0.45, 'Israël en 1949 (78 % du mandat)'), (ARAB, 0.45, 'sous contrôle jordanien'),
                                         ('#C9A15A', 0.6, 'bande de Gaza, sous contrôle égyptien')]):
        s.append(f'<rect x="{lx+12}" y="{ly+10+i*23}" width="24" height="14" fill="{col}" fill-opacity="{op}" stroke="{col}"/>')
        s.append(label(lx + 46, ly + 22 + i * 23, txt, 13, INK, halo=False))
    s.append(label(W - 8, H - 10, 'Lignes d’armistice simplifiées', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('partage.svg', carte_partage), ('armistice.svg', carte_armistice)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
