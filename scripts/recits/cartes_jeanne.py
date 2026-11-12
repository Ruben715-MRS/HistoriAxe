# Les deux cartes du récit « Le procès de Jeanne d'Arc » (assets/recits/proces-jeanne/*.svg).
#  - france1429.svg : la France vers 1429, partagée entre le roi Charles VII, les Anglais et les Bourguignons (zones TRÈS
#    approximatives, tracées à la main : les fidélités changent d'une ville à l'autre), et l'itinéraire de Jeanne, 1429-1431,
#    sur le fond de carte de l'app (assets/geo/countries.json ; frontières actuelles non tracées) ;
#  - rouen.svg : un SCHÉMA de Rouen en 1431, les lieux du procès (positions relatives, pas un plan à l'échelle).
# Usage : python3 scripts/recits/cartes_jeanne.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box, Polygon
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'proces-jeanne')
FR = '#2F5D9A'     # le roi de France
EN = '#B3362B'     # les Anglais
BG = '#8A5E9C'     # les Bourguignons
ROUTE = '#1F2933'


def carte_france():
    lon0, lon1, lat0, lat1 = -5.2, 8.6, 42.3, 51.4
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    frame = box(lon0, lat0, lon1, lat1)
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(frame)
    # Zones approximatives vers 1429 (avant la campagne de la Loire).
    anglais = Polygon([(-1.95, 49.75), (-1.2, 48.6), (-0.6, 48.0), (0.6, 47.7), (1.6, 47.95), (2.6, 48.2), (3.4, 48.5),
                       (3.6, 49.3), (2.9, 50.1), (1.6, 50.9), (0.2, 50.0), (-1.95, 49.75)])
    bourguignon = Polygon([(2.9, 50.1), (3.6, 49.3), (3.4, 48.5), (3.2, 47.6), (3.6, 46.5), (4.8, 46.3), (6.4, 46.6),
                           (6.9, 47.6), (6.0, 48.0), (5.0, 48.4), (4.6, 49.4), (4.4, 50.3), (3.6, 50.9), (2.9, 51.2), (2.9, 50.1)])
    guyenne = Polygon([(-1.4, 45.6), (-0.4, 45.3), (0.3, 44.6), (0.0, 43.9), (-1.4, 43.4), (-1.6, 44.5)])
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la France vers 1429 et l’itinéraire de Jeanne d’Arc, 1429-1431">',
         f'<defs><marker id="fj" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{ROUTE}"/></marker></defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    for zone, col in [(anglais, EN), (bourguignon, BG), (guyenne, EN)]:
        z = zone.intersection(land)
        s.append(f'<path d="{path_of(z, P)}" fill="{col}" fill-opacity="0.22" stroke="{col}" stroke-width="1.2" stroke-dasharray="4 3"/>')
    # L'itinéraire.
    legs = [[(5.68, 48.44), (5.66, 48.60), (0.24, 47.17)],          # Domrémy, Vaucouleurs, Chinon
            [(0.24, 47.17), (0.34, 46.58), (1.91, 47.90)],          # Poitiers, Orléans
            [(1.91, 47.90), (1.71, 48.04), (4.03, 49.26)],          # Patay, Reims
            [(4.03, 49.26), (2.35, 48.86)],                         # Paris
            [(2.83, 49.42), (3.33, 50.04), (2.78, 50.29), (1.62, 50.22), (1.10, 49.44)]]  # Compiègne, Beaurevoir, Arras, Le Crotoy, Rouen
    for i, leg in enumerate(legs):
        d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in leg)
        dash = '2 5' if i == len(legs) - 1 else '9 5'
        s.append(f'<path d="{d}" fill="none" stroke="{ROUTE}" stroke-width="2.6" stroke-dasharray="{dash}" marker-end="url(#fj)"/>')
    places = [(5.68, 48.44, 'Domrémy', 'vers 1412', 10, 20, 'start'),
              (5.66, 48.60, 'Vaucouleurs', 'févr. 1429', 10, -24, 'start'),
              (0.24, 47.17, 'Chinon', 'mars 1429', -10, 4, 'end'),
              (0.34, 46.58, 'Poitiers', 'mars-avril 1429', -10, 4, 'end'),
              (1.91, 47.90, 'Orléans', '8 mai 1429', 10, 18, 'start'),
              (1.71, 48.04, 'Patay', '18 juin 1429', -10, -4, 'end'),
              (4.03, 49.26, 'Reims', 'sacre, 17 juillet 1429', 12, -16, 'start'),
              (2.35, 48.86, 'Paris', 'assaut manqué, sept. 1429', -10, 18, 'end'),
              (2.83, 49.42, 'Compiègne', 'capturée, 23 mai 1430', 10, 16, 'start'),
              (3.33, 50.04, 'Beaurevoir', 'été 1430', 10, 4, 'start'),
              (2.78, 50.29, 'Arras', '', 10, -4, 'start'),
              (1.62, 50.22, 'Le Crotoy', '', -10, -4, 'end'),
              (1.10, 49.44, 'Rouen', 'procès et bûcher, 1431', -10, 18, 'end')]
    for lon, lat, name, sub, dx, dy, anchor in places:
        x, y = P(lon, lat)
        col = EN if name == 'Rouen' else ROUTE
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{col}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 16, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 17, sub, 13, INK_SOFT, anchor, 'normal', 'italic'))
    bretagne = Polygon([(-4.9, 48.7), (-1.9, 48.7), (-1.1, 47.8), (-1.6, 46.9), (-4.9, 46.9)]).intersection(land)
    s.append(f'<path d="{path_of(bretagne, P)}" fill="#7F8C8D" fill-opacity="0.15" stroke="#7F8C8D" stroke-width="1" stroke-dasharray="4 3"/>')
    x, y = P(-2.9, 48.0)
    s.append(label(x, y, 'duché de Bretagne', 14, '#56616A', 'middle', 'bold'))
    s.append(label(x, y + 17, '(indépendant)', 12, '#56616A', 'middle', 'normal', 'italic'))
    x, y = P(-0.2, 45.0)
    s.append(label(x, y, 'Guyenne anglaise', 14, EN, 'middle', 'bold'))
    x, y = P(2.5, 45.9)
    s.append(label(x, y, 'ROYAUME DE CHARLES VII', 18, FR, 'middle', 'bold'))
    x, y = P(1.7, 46.6)
    s.append(label(x, y, 'Bourges', 14, FR, 'middle', 'normal', 'italic'))
    lx, ly = 14, H - 104
    s.append(f'<rect x="{lx}" y="{ly}" width="290" height="90" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    for i, (col, txt) in enumerate([(EN, 'domaine anglais'), (BG, 'domaine bourguignon'), (FR, 'fidèle à Charles VII (le reste)')]):
        yy = ly + 22 + i * 24
        s.append(f'<rect x="{lx+12}" y="{yy-10}" width="18" height="12" fill="{col}" fill-opacity="{0.22 if i < 2 else 0.0}" stroke="{col}"/>')
        s.append(label(lx + 38, yy + 1, txt, 14, INK, halo=False))
    s.append(label(W - 10, H - 10, 'Zones très approximatives, vers 1429', 13, INK_SOFT, 'end', 'normal', 'italic'))
    s.append('</svg>')
    return '\n'.join(s)


def carte_rouen():
    W, H = 900, 600
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma de Rouen en 1431 : les lieux du procès de Jeanne d’Arc">',
         f'<rect width="{W}" height="{H}" fill="{LAND}"/>']
    # La Seine, au sud.
    s.append(f'<path d="M0 470 C 200 450, 380 500, 560 480 S 820 440, 900 470 L900 600 L0 600Z" fill="{SEA}"/>')
    s.append(label(450, 560, 'la Seine', 20, '#3F6475', 'middle', 'normal', 'italic', halo=False))
    # L'enceinte de la ville.
    s.append('<path d="M120 455 L110 300 L180 170 L330 90 L520 80 L700 140 L790 260 L800 440" fill="#EFE4CF" stroke="#7A6A55" stroke-width="5" stroke-linejoin="round"/>')
    def bldg(x, y, w, h, name, sub, lx, ly, anchor='middle', col=INK, fill='#C9B79A'):
        out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="#5E5040" stroke-width="1.5"/>',
               label(lx, ly, name, 18, col, anchor, 'bold')]
        if sub:
            out.append(label(lx, ly + 20, sub, 15, INK_SOFT, anchor, 'normal', 'italic'))
        return '\n'.join(out)
    # Le château de Bouvreuil, au nord, avec ses tours.
    s.append(bldg(380, 70, 140, 80, 'château de Bouvreuil', '', 450, 40))
    s.append(label(450, 190, 'prison de Jeanne ; procès dans la chapelle', 15, INK_SOFT, 'middle', 'normal', 'italic'))
    for cx, cy in [(380, 70), (520, 70), (380, 150), (520, 150)]:
        s.append(f'<circle cx="{cx}" cy="{cy}" r="14" fill="#9C8A70" stroke="#5E5040" stroke-width="1.5"/>')
    s.append(label(355, 112, 'le donjon (« tour Jeanne d’Arc ») :', 15, INK, 'end', 'normal', 'italic'))
    s.append(label(355, 131, 'menace de torture, 9 mai', 15, INK, 'end', 'normal', 'italic'))
    s.append(bldg(460, 310, 70, 110, 'cathédrale', '', 495, 440))
    s.append(bldg(560, 330, 60, 50, 'palais de l’archevêque', 'réhabilitation, 7 juillet 1456', 590, 400, 'start'))
    s.append(bldg(640, 220, 90, 70, 'Saint-Ouen', 'abjuration, 24 mai', 685, 315))
    # Le Vieux-Marché, à l'ouest.
    s.append(f'<rect x="200" y="290" width="110" height="80" fill="#E2B33C" fill-opacity="0.5" stroke="{EN}" stroke-width="2"/>')
    s.append(f'<path d="M255 315 L265 335 L245 335Z" fill="{EN}"/>')
    s.append(label(255, 395, 'place du Vieux-Marché', 18, EN, 'middle', 'bold'))
    s.append(label(255, 415, 'bûcher, 30 mai 1431', 15, EN, 'middle', 'normal', 'italic'))
    s.append(label(W - 10, H - 10, 'Schéma : positions relatives, pas à l’échelle', 13, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('france1429.svg', carte_france), ('rouen.svg', carte_rouen)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
