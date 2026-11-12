# Les deux cartes du récit « La chute du mur de Berlin » (assets/recits/mur-berlin/*.svg).
#  - europe1989.svg : l'Europe centrale en 1989, le rideau de fer (tracé simplifié, à la main) et les lieux de l'été et de
#    l'automne 1989, sur le fond de carte de l'app (assets/geo/countries.json ; frontières actuelles NON tracées) ;
#  - berlin.svg : un SCHÉMA de Berlin divisé (positions relatives, pas un plan à l'échelle) : le Mur, Berlin-Ouest, Berlin-Est,
#    les lieux de la nuit du 9 novembre.
# Usage : python3 scripts/recits/cartes_berlin.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'mur-berlin')
WALL = '#3A3A3A'
EAST = '#B3362B'
WEST = '#2F5D9A'


def carte_europe():
    lon0, lon1, lat0, lat1 = 4.0, 26.0, 44.5, 56.0
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(box(lon0, lat0, lon1, lat1))
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : le rideau de fer et les lieux de l’année 1989 en Europe centrale">',
         f'<defs><marker id="fa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{WEST}"/></marker></defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # Le rideau de fer : la frontière entre les deux Allemagnes, puis avec la Tchécoslovaquie et la Hongrie.
    curtain = [(10.9, 54.0), (10.8, 53.4), (11.3, 53.1), (11.6, 52.8), (11.0, 52.5), (10.6, 51.9), (10.2, 51.4), (10.0, 50.9),
               (10.1, 50.5), (10.8, 50.3), (11.6, 50.4), (12.2, 50.3), (12.5, 49.9), (12.7, 49.4), (13.5, 48.95), (13.9, 48.75),
               (14.9, 48.65), (15.6, 48.85), (16.9, 48.6), (17.1, 48.0), (16.6, 47.6), (16.5, 47.2), (16.1, 46.85)]
    d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in curtain)
    s.append(f'<path d="{d}" fill="none" stroke="{WALL}" stroke-width="5" stroke-linejoin="round"/>')
    s.append(f'<path d="{d}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 6"/>')
    # Les fuites de l'été 1989 : par la Hongrie vers l'Autriche, et par Prague vers l'Ouest.
    for path in ([(13.4, 52.5), (13.74, 51.05), (14.4, 50.15)], [(14.42, 50.08), (17.1, 48.15), (19.04, 47.5), (16.6, 47.68), (16.37, 48.21)]):
        d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in path)
        s.append(f'<path d="{d}" fill="none" stroke="{WEST}" stroke-width="2.5" stroke-dasharray="8 5" marker-end="url(#fa)"/>')
    places = [(13.40, 52.52, 'Berlin', '9 novembre 1989', 10, -8, 'start', EAST, 7),
              (12.37, 51.34, 'Leipzig', 'manifestations du lundi', -10, 4, 'end', EAST, 5),
              (13.74, 51.05, 'Dresde', '', 10, 6, 'start', EAST, 5),
              (14.42, 50.08, 'Prague', 'l’ambassade de RFA', 10, 18, 'start', EAST, 5),
              (16.59, 47.68, 'Sopron', 'pique-nique paneuropéen', -10, 20, 'end', EAST, 5),
              (19.04, 47.50, 'Budapest', '', 10, 6, 'start', EAST, 5),
              (16.37, 48.21, 'Vienne', '', 10, -6, 'start', WEST, 5),
              (7.10, 50.73, 'Bonn', 'capitale de la RFA', -10, 4, 'end', WEST, 5),
              (18.65, 54.35, 'Gdańsk', 'Solidarność', 10, 6, 'start', EAST, 5),
              (21.01, 52.23, 'Varsovie', '', 10, 6, 'start', EAST, 5)]
    for lon, lat, name, sub, dx, dy, anchor, col, r in places:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 16, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 17, sub, 13, INK_SOFT, anchor, 'normal', 'italic'))
    for lon, lat, txt, col in [(8.2, 49.3, 'RFA', WEST), (12.6, 52.2, 'RDA', EAST), (19.0, 52.6, 'POLOGNE', EAST),
                               (16.6, 49.25, 'TCHÉCOSLOVAQUIE', EAST), (20.6, 46.7, 'HONGRIE', EAST), (13.6, 47.4, 'AUTRICHE', WEST)]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 17, col, 'middle', 'bold'))
    lx, ly = 14, H - 78
    s.append(f'<rect x="{lx}" y="{ly}" width="290" height="64" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(f'<line x1="{lx+12}" y1="{ly+20}" x2="{lx+42}" y2="{ly+20}" stroke="{WALL}" stroke-width="5"/>')
    s.append(label(lx + 52, ly + 25, 'le rideau de fer (simplifié)', 14, INK, halo=False))
    s.append(f'<line x1="{lx+12}" y1="{ly+46}" x2="{lx+42}" y2="{ly+46}" stroke="{WEST}" stroke-width="2.5" stroke-dasharray="8 5"/>')
    s.append(label(lx + 52, ly + 51, 'les routes de fuite, été 1989', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def carte_berlin():
    W, H = 900, 640
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma de Berlin divisé : le Mur, Berlin-Ouest et Berlin-Est">',
         f'<rect width="{W}" height="{H}" fill="#E7E2D6"/>']
    # Berlin-Ouest, enclavé dans la RDA ; Berlin-Est, à l'est.
    west = 'M90 150 L230 70 L400 60 L470 120 L455 210 L480 300 L470 360 L520 420 L470 520 L330 585 L170 560 L80 440 L60 300 Z'
    east = 'M470 120 L560 70 L720 90 L820 200 L830 360 L760 500 L620 570 L470 520 L520 420 L470 360 L480 300 L455 210 Z'
    s.append(f'<path d="{east}" fill="#F3D9D2" stroke="none"/>')
    s.append(f'<path d="{west}" fill="#D7E1EF" stroke="{WALL}" stroke-width="7" stroke-linejoin="round"/>')
    s.append(f'<path d="{west}" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 6"/>')
    # La Spree.
    s.append('<path d="M60 330 C 200 300, 330 280, 430 250 S 600 260, 700 330 S 800 420, 840 470" fill="none" stroke="#9FB9C9" stroke-width="10" stroke-linecap="round"/>')
    s.append(label(560, 238, 'la Spree', 15, '#3F6475', 'middle', 'normal', 'italic'))
    s.append(label(250, 400, 'BERLIN-OUEST', 26, WEST, 'middle', 'bold'))
    s.append(label(250, 428, 'secteurs américain, britannique et français', 14, WEST, 'middle', 'normal', 'italic'))
    s.append(label(660, 430, 'BERLIN-EST', 26, EAST, 'middle', 'bold'))
    s.append(label(660, 458, 'capitale de la RDA', 14, EAST, 'middle', 'normal', 'italic'))
    s.append(label(840, 60, 'RDA', 20, EAST, 'end', 'bold', halo=False))
    s.append(label(30, 610, 'RDA', 20, EAST, 'start', 'bold', halo=False))

    def place(x, y, name, sub, dx, dy, anchor, col=INK, r=6):
        out = [f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}" stroke="#fff" stroke-width="1.5"/>',
               label(x + dx, y + dy, name, 16, INK, anchor, 'bold')]
        if sub:
            out.append(label(x + dx, y + dy + 17, sub, 13, INK_SOFT, anchor, 'normal', 'italic'))
        return '\n'.join(out)
    s.append(place(462, 160, 'Bornholmer Straße', 'premier passage ouvert, 23 h 30', 14, -12, 'start', EAST, 7))
    s.append(place(450, 205, 'Bernauer Straße', '', -14, 4, 'end'))
    s.append(place(455, 270, 'porte de Brandebourg', '', 14, 6, 'start', EAST))
    s.append(place(425, 262, 'Reichstag', '', -14, -6, 'end', WEST))
    s.append(place(480, 320, 'Checkpoint Charlie', '', 14, 6, 'start', WEST))
    s.append(place(590, 245, 'Alexanderplatz', '4 novembre', 14, -10, 'start', EAST))
    s.append(place(300, 470, 'Tempelhof', 'aéroport du pont aérien', 14, 6, 'start', WEST))
    lx, ly = 14, 14
    s.append(f'<rect x="{lx}" y="{ly}" width="250" height="40" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(f'<line x1="{lx+12}" y1="{ly+20}" x2="{lx+42}" y2="{ly+20}" stroke="{WALL}" stroke-width="6"/>')
    s.append(label(lx + 52, ly + 25, 'le Mur (environ 155 km)', 14, INK, halo=False))
    s.append(label(W - 10, H - 10, 'Schéma : positions relatives, pas à l’échelle', 13, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('europe1989.svg', carte_europe), ('berlin.svg', carte_berlin)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
