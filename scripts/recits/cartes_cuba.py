# Les deux cartes du récit « La crise des missiles de Cuba » (assets/recits/crise-cuba/*.svg), sur le fond de carte de l'app
# (assets/geo/countries.json). Frontières tracées : ce sont celles de 1962 pour les pays représentés.
#  - portee.svg : la portée des missiles soviétiques depuis l'ouest de Cuba (R-12 : environ 2 000 km ; R-14 : environ
#    4 000 km, missiles qui ne sont jamais arrivés) et la ligne de quarantaine (500 milles nautiques, soit environ 925 km) ;
#  - ile.svg : Cuba en octobre 1962, les sites de missiles repérés par les U-2 et les lieux de la crise.
# Usage : python3 scripts/recits/cartes_cuba.py  (dépend de shapely). Les cercles de portée sont calculés sur la sphère.
import json, math, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'crise-cuba')
URSS = '#B3362B'
USA = '#24508F'
BORDER = '#B9AD98'


def circle(lon0, lat0, km, n=180):
    """Les points à `km` kilomètres de (lon0, lat0), sur la sphère."""
    R = 6371.0
    d = km / R
    la0, lo0 = math.radians(lat0), math.radians(lon0)
    pts = []
    for i in range(n + 1):
        b = 2 * math.pi * i / n
        la = math.asin(math.sin(la0) * math.cos(d) + math.cos(la0) * math.sin(d) * math.cos(b))
        lo = lo0 + math.atan2(math.sin(b) * math.sin(d) * math.cos(la0), math.cos(d) - math.sin(la0) * math.sin(la))
        pts.append((math.degrees(lo), math.degrees(la)))
    return pts


def countries(frame):
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    out = []
    for f in feats:
        g = shape(f['geometry']).buffer(0)
        if g.intersects(frame):
            out.append((f['properties']['id'], g.intersection(frame)))
    return out


def carte_portee():
    lon0, lon1, lat0, lat1 = -126.0, -60.0, 8.0, 54.0
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    frame = box(lon0, lat0, lon1, lat1)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la portée des missiles soviétiques installés à Cuba, octobre 1962">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>']
    for cid, g in countries(frame):
        fill = '#E9EEF5' if cid == 'USA' else ('#F6DCD6' if cid == 'CUB' else LAND)
        s.append(f'<path d="{path_of(g, P)}" fill="{fill}" stroke="{BORDER}" stroke-width="0.7"/>')
    site = (-83.05, 22.72)   # San Cristóbal
    def ring(km, color, dash, width):
        pts = ' '.join('%.1f,%.1f' % P(*p) for p in circle(site[0], site[1], km))
        return f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{width}" stroke-dasharray="{dash}"/>'
    s.append(ring(4000, URSS, '3 5', 2))
    s.append(ring(2000, URSS, '', 2.5))
    # La quarantaine : un arc de 500 milles nautiques autour de la pointe orientale de Cuba (cap Maisí), côté Atlantique.
    # Du nord-nord-ouest (relèvement 335°) à l'est-sud-est (110°) : la route des navires venus d'Europe.
    full = circle(-74.13, 20.24, 926, 360)
    arc = full[335:360] + full[0:111]
    s.append('<polyline points="' + ' '.join('%.1f,%.1f' % P(*p) for p in arc) + f'" fill="none" stroke="{USA}" stroke-width="3" stroke-dasharray="10 6"/>')
    # Les villes.
    for lon, lat, name, dx, dy, anchor in [(-77.04, 38.90, 'Washington', 8, 4, 'start'), (-74.0, 40.71, 'New York', 8, -4, 'start'),
                                           (-87.63, 41.88, 'Chicago', 8, 4, 'start'), (-96.80, 32.78, 'Dallas', 8, 4, 'start'),
                                           (-118.24, 34.05, 'Los Angeles', 8, 4, 'start'),                                            (-99.13, 19.43, 'Mexico', -8, 4, 'end'), (-79.52, 8.98, 'Panama', 8, 4, 'start'),
                                           (-80.19, 25.76, 'Miami', 8, 4, 'start')]:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{INK}"/>')
        s.append(label(x + dx, y + dy, name, 15, INK, anchor, 'bold'))
    x, y = P(*site)
    s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="{URSS}" stroke="#fff" stroke-width="1.5"/>')
    s.append(label(x - 8, y + 20, 'CUBA', 15, URSS, 'end', 'bold'))
    # Étiquettes des cercles.
    x, y = P(-104.0, 26.4)
    s.append(label(x, y, 'R-12 : 2 000 km', 16, URSS, 'middle', 'bold'))
    x, y = P(-112.5, 44.5)
    s.append(label(x, y, 'R-14 : 4 000 km', 16, URSS, 'middle', 'bold'))
    s.append(label(x, y + 18, '(jamais arrivés à Cuba)', 14, URSS, 'middle', 'normal', 'italic'))
    x, y = P(-66.0, 21.0)
    s.append(label(x, y, 'ligne de', 15, USA, 'middle', 'bold'))
    s.append(label(x, y + 18, 'quarantaine', 15, USA, 'middle', 'bold'))
    x, y = P(-100.0, 40.5)
    s.append(label(x, y, 'ÉTATS-UNIS', 18, '#4A6A92', 'middle', 'bold'))
    x, y = P(-67.0, 34.0)
    s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="16" fill="#5E7F8F" letter-spacing="2" font-style="italic" text-anchor="middle">OCÉAN</text>')
    s.append(f'<text x="{x:.1f}" y="{y+20:.1f}" font-size="16" fill="#5E7F8F" letter-spacing="2" font-style="italic" text-anchor="middle">ATLANTIQUE</text>')
    x, y = P(-89.0, 25.3)
    s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="14" fill="#5E7F8F" font-style="italic" text-anchor="middle">golfe du Mexique</text>')
    s.append(label(10, H - 10, 'Portées approximatives, calculées depuis San Cristóbal', 13, INK_SOFT, 'start', 'normal', 'italic'))
    s.append('</svg>')
    return '\n'.join(s)


def carte_ile():
    lon0, lon1, lat0, lat1 = -85.2, -73.8, 19.4, 25.4
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    frame = box(lon0, lat0, lon1, lat1)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte de Cuba en octobre 1962 : les sites de missiles soviétiques et les lieux de la crise">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>']
    for cid, g in countries(frame):
        fill = '#F6DCD6' if cid == 'CUB' else ('#E9EEF5' if cid == 'USA' else LAND)
        s.append(f'<path d="{path_of(g, P)}" fill="{fill}" stroke="{BORDER}" stroke-width="0.8"/>')

    def missile(lon, lat, name, sub, dx, dy, anchor, done=True):
        x, y = P(lon, lat)
        fill = URSS if done else '#fff'
        out = [f'<path d="M{x:.1f} {y-10:.1f} L{x+6:.1f} {y+6:.1f} L{x-6:.1f} {y+6:.1f}Z" fill="{fill}" stroke="{URSS}" stroke-width="2"/>',
               label(x + dx, y + dy, name, 17, INK, anchor, 'bold'),
               label(x + dx, y + dy + 18, sub, 14, URSS, anchor, 'normal', 'italic')]
        return '\n'.join(out)
    s.append(missile(-83.05, 22.72, 'San Cristóbal', 'R-12, repérés le 14 octobre', -6, 40, 'end'))
    s.append(missile(-82.70, 22.95, 'Guanajay', 'R-14 (inachevé)', -14, -34, 'end', False))
    s.append(missile(-80.08, 22.80, 'Sagua la Grande', 'R-12', 0, -24, 'middle'))
    s.append(missile(-79.55, 22.45, 'Remedios', 'R-14 (inachevé)', 10, 30, 'start', False))

    def place(lon, lat, name, sub, dx, dy, anchor, color=INK, r=4.5):
        x, y = P(lon, lat)
        out = [f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}" stroke="#fff" stroke-width="1.5"/>',
               label(x + dx, y + dy, name, 17, color, anchor, 'bold')]
        if sub:
            out.append(label(x + dx, y + dy + 18, sub, 14, color, anchor, 'normal', 'italic'))
        return '\n'.join(out)
    s.append(place(-82.37, 23.13, 'La Havane', '', 8, -10, 'start'))
    s.append(place(-81.10, 22.10, 'baie des Cochons', 'avril 1961', 0, 26, 'middle'))
    s.append(place(-75.12, 19.92, 'Guantánamo', 'base américaine', -10, 6, 'end', USA))
    s.append(place(-75.71, 20.96, 'Banes', 'U-2 abattu le 27 octobre', 10, -12, 'start', URSS))
    s.append(place(-81.78, 24.56, 'Key West', '150 km de La Havane', 10, 6, 'start', USA))
    s.append(place(-80.19, 25.76, 'Miami', '', 10, 6, 'start', USA))
    x, y = P(-78.6, 21.6)
    s.append(label(x, y, 'CUBA', 22, '#9A3B2E', 'middle', 'bold'))
    x, y = P(-80.2, 23.75)
    s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="16" fill="#5E7F8F" font-style="italic" text-anchor="middle">détroit de Floride</text>')
    x, y = P(-77.0, 24.6)
    s.append(label(x, y, 'Bahamas', 15, INK_SOFT, 'middle', 'normal', 'italic'))
    # Légende.
    lx, ly = 16, H - 84
    s.append(f'<rect x="{lx}" y="{ly}" width="300" height="70" rx="6" fill="#FBF7EF" stroke="{BORDER}"/>')
    x, y = lx + 20, ly + 24
    s.append(f'<path d="M{x} {y-9} L{x+6} {y+5} L{x-6} {y+5}Z" fill="{URSS}"/>')
    s.append(label(lx + 36, ly + 28, 'missiles R-12 prêts ou presque', 15, INK, halo=False))
    x, y = lx + 20, ly + 52
    s.append(f'<path d="M{x} {y-9} L{x+6} {y+5} L{x-6} {y+5}Z" fill="#fff" stroke="{URSS}" stroke-width="2"/>')
    s.append(label(lx + 36, ly + 56, 'sites R-14 en construction', 15, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('portee.svg', carte_portee), ('ile.svg', carte_ile)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
