# Les deux cartes du récit « Le débarquement en Normandie » (assets/recits/debarquement-normandie/*.svg).
#  - manche.svg : le plan et la ruse. La Manche sur le fond de carte de l'app (assets/geo/countries.json, frontières
#    actuelles NON tracées : seules les côtes comptent), les ports d'embarquement, la zone de rassemblement au sud de l'île
#    de Wight (« Piccadilly Circus »), la route des convois, la zone du débarquement réel et l'armée fantôme du Kent ;
#  - plages.svg : le 6 juin 1944. Un SCHÉMA tracé d'après des coordonnées approximatives (le fond de carte est trop
#    grossier à l'échelle des plages) : les cinq plages, les zones de largage des parachutistes et les lieux de la journée.
# Usage : cd scripts/recits && python3 cartes_normandie.py  (dépend de shapely). Les SVG sont commités.
import json, os
from shapely.geometry import shape, box, Polygon
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'debarquement-normandie')
ALLIES = '#24508F'
GER = '#7A3B2E'
US = '#24508F'
GB = '#B3362B'
CA = '#C27A1A'
BORDER = '#B9AD98'
SEA_TXT = '#5E7F8F'


def arrow_head(x0, y0, x1, y1, color, size=12):
    import math
    a = math.atan2(y1 - y0, x1 - x0)
    p1 = (x1 - size * math.cos(a - 0.4), y1 - size * math.sin(a - 0.4))
    p2 = (x1 - size * math.cos(a + 0.4), y1 - size * math.sin(a + 0.4))
    return f'<path d="M{x1:.1f} {y1:.1f} L{p1[0]:.1f} {p1[1]:.1f} L{p2[0]:.1f} {p2[1]:.1f}Z" fill="{color}"/>'


def sea_text(x, y, text, size=16):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{SEA_TXT}" letter-spacing="2" font-style="italic" '
            f'text-anchor="middle">{text}</text>')


# --------------------------------------------------------------------------------------------------------------
# 1. La Manche : le plan et la ruse
def carte_manche():
    lon0, lon1, lat0, lat1 = -6.2, 3.4, 47.9, 52.6
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    frame = box(lon0, lat0, lon1, lat1)
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(frame)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : le plan du débarquement en Normandie et la ruse du Pas-de-Calais, juin 1944">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="{BORDER}" stroke-width="0.8"/>']

    # L'armée fantôme : le Kent et l'Essex (zone approximative).
    ghost = Polygon([(0.2, 51.05), (1.45, 51.1), (1.45, 51.4), (1.2, 51.85), (0.4, 51.9), (0.15, 51.5)])
    pts = ' '.join('%.1f,%.1f' % P(x, y) for x, y in ghost.exterior.coords)
    s.append(f'<polygon points="{pts}" fill="#E7E1EE" fill-opacity="0.7" stroke="#6B4E8C" stroke-width="2" stroke-dasharray="6 5"/>')
    x, y = P(0.85, 51.62)
    s.append(label(x, y - 6, 'armée fantôme', 14, '#6B4E8C', 'middle', 'bold', 'italic'))
    s.append(label(x, y + 11, 'de Patton', 14, '#6B4E8C', 'middle', 'bold', 'italic'))
    # La menace feinte vers Calais.
    x0, y0 = P(1.3, 51.12)
    x1, y1 = P(1.75, 50.98)
    s.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="#6B4E8C" stroke-width="2.5" stroke-dasharray="6 5"/>')
    s.append(arrow_head(x0, y0, x1, y1, '#6B4E8C'))

    # Les armées allemandes.
    x, y = P(2.35, 50.45)
    s.append(label(x, y, '15e armée', 16, GER, 'middle', 'bold'))
    s.append(label(x, y + 17, 'attend le débarquement', 13, GER, 'middle', 'normal', 'italic'))
    x, y = P(-1.4, 48.75)
    s.append(label(x, y, '7e armée', 16, GER, 'middle', 'bold'))

    # Les ports d'embarquement.
    ports = [(-5.07, 50.15, 'Falmouth', 'end', -8, 16), (-4.14, 50.37, 'Plymouth', 'middle', 0, -10),
             (-3.58, 50.35, 'Dartmouth', 'start', 6, 16), (-2.45, 50.61, 'Weymouth', 'middle', 0, -10),
             (-1.40, 50.90, 'Southampton', 'end', -8, -6), (-1.09, 50.80, 'Portsmouth', 'start', 8, -8),
             (0.05, 50.79, 'Newhaven', 'start', 6, 14), (1.35, 51.96, 'Harwich', 'start', 8, 4)]
    for lon, lat, name, anchor, dx, dy in ports:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{ALLIES}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 14, ALLIES, anchor, 'bold'))
    x, y = P(-0.13, 51.51)
    s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{INK}"/>')
    s.append(label(x - 8, y - 6, 'Londres', 15, INK, 'end', 'bold'))

    # Les convois vers Piccadilly Circus, puis vers les plages.
    pc = (-1.05, 50.35)
    xp, yp = P(*pc)
    for lon, lat, *_ in ports[:7]:
        if lon < -1.5:
            x0, y0 = P(lon + 0.15, lat - 0.15)
            s.append(f'<path d="M{x0:.1f} {y0:.1f} Q{(x0 + xp) / 2:.1f} {max(y0, yp) + 20:.1f} {xp - 8:.1f} {yp:.1f}" fill="none" '
                     f'stroke="{ALLIES}" stroke-width="1.6" stroke-opacity="0.7"/>')
        else:
            x0, y0 = P(lon, lat - 0.08)
            s.append(f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{xp:.1f}" y2="{yp - 6:.1f}" stroke="{ALLIES}" stroke-width="1.6" stroke-opacity="0.7"/>')
    s.append(f'<circle cx="{xp:.1f}" cy="{yp:.1f}" r="11" fill="none" stroke="{ALLIES}" stroke-width="2.5"/>')
    s.append(label(xp + 16, yp + 4, '« Piccadilly Circus »', 14, ALLIES, 'start', 'bold', 'italic'))
    xb, yb = P(-0.75, 49.48)
    s.append(f'<line x1="{xp:.1f}" y1="{yp + 11:.1f}" x2="{xb:.1f}" y2="{yb - 14:.1f}" stroke="{ALLIES}" stroke-width="6"/>')
    s.append(arrow_head(xp, yp, xb, yb - 4, ALLIES, 20))

    # La zone du débarquement.
    xa, ya = P(-1.20, 49.40)
    xz, yz = P(-0.22, 49.29)
    s.append(f'<line x1="{xa:.1f}" y1="{ya:.1f}" x2="{xz:.1f}" y2="{yz:.1f}" stroke="{GB}" stroke-width="7" stroke-linecap="round"/>')
    s.append(label((xa + xz) / 2 + 30, ya + 26, 'les plages du 6 juin', 15, GB, 'middle', 'bold'))

    # Les villes françaises.
    for lon, lat, name, dx, dy, anchor in [(-1.62, 49.64, 'Cherbourg', -8, -6, 'end'), (-0.37, 49.18, 'Caen', 4, 22, 'middle'),
                                           (0.11, 49.49, 'Le Havre', 8, -4, 'start'), (1.08, 49.92, 'Dieppe', 6, 14, 'start'),
                                           (1.86, 50.95, 'Calais', 8, -6, 'start'), (2.35, 48.86, 'Paris', 8, 5, 'start'),
                                           (1.10, 49.44, 'Rouen', 8, 14, 'start'), (-2.03, 48.65, 'Saint-Malo', -8, 4, 'end')]:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{INK}"/>')
        s.append(label(x + dx, y + dy, name, 14, INK, anchor, 'bold'))

    # Les distances.
    x0, y0 = P(1.31, 51.13)
    x1, y1 = P(1.86, 50.95)
    x, y = P(1.25, 50.78)
    s.append(label(x, y, '33 km', 13, INK_SOFT, 'middle', 'normal', 'italic'))
    x, y = P(-2.25, 49.95)
    s.append(label(x, y, 'environ 150 km', 13, INK_SOFT, 'middle', 'normal', 'italic'))
    s.append(label(x, y + 15, 'de traversée', 13, INK_SOFT, 'middle', 'normal', 'italic'))

    x, y = P(-1.6, 52.2)
    s.append(label(x, y, 'ANGLETERRE', 20, INK_SOFT, 'middle', 'bold'))
    x, y = P(0.6, 48.35)
    s.append(label(x, y, 'FRANCE OCCUPÉE', 20, INK_SOFT, 'middle', 'bold'))
    x, y = P(-3.6, 49.85)
    s.append(sea_text(x, y, 'LA MANCHE', 18))

    # Légende.
    lx, ly = 14, H - 100
    s.append(f'<rect x="{lx}" y="{ly}" width="290" height="88" rx="6" fill="#FBF7EF" stroke="{BORDER}"/>')
    s.append(f'<circle cx="{lx + 18}" cy="{ly + 20}" r="4.5" fill="{ALLIES}"/>')
    s.append(label(lx + 34, ly + 25, 'port d’embarquement', 14, INK, halo=False))
    s.append(f'<line x1="{lx + 8}" y1="{ly + 44}" x2="{lx + 28}" y2="{ly + 44}" stroke="{ALLIES}" stroke-width="5"/>')
    s.append(label(lx + 34, ly + 49, 'route de l’invasion (nuit du 5 au 6 juin)', 14, INK, halo=False))
    s.append(f'<rect x="{lx + 8}" y="{ly + 60}" width="20" height="14" fill="#E7E1EE" stroke="#6B4E8C" stroke-dasharray="4 3"/>')
    s.append(label(lx + 34, ly + 72, 'ruse : armée fictive (Fortitude)', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


# --------------------------------------------------------------------------------------------------------------
# 2. Le 6 juin : les plages (schéma)
# La côte, d'ouest en est (lon, lat), points approximatifs : côte est du Cotentin, baie des Veys, côte du Bessin, côte de
# Nacre, estuaire de l'Orne, côte Fleurie.
COAST = [(-1.272, 49.50), (-1.235, 49.46), (-1.20, 49.43), (-1.172, 49.41), (-1.15, 49.39), (-1.13, 49.37),
         (-1.12, 49.35), (-1.15, 49.33), (-1.12, 49.315), (-1.09, 49.33), (-1.07, 49.36), (-1.04, 49.388),
         (-0.989, 49.397), (-0.94, 49.39), (-0.905, 49.383), (-0.875, 49.372), (-0.845, 49.363), (-0.80, 49.356),
         (-0.756, 49.349), (-0.68, 49.346), (-0.62, 49.343), (-0.585, 49.342), (-0.53, 49.341), (-0.49, 49.339), (-0.455, 49.336),
         (-0.42, 49.334), (-0.39, 49.332), (-0.355, 49.318), (-0.32, 49.303), (-0.29, 49.295), (-0.255, 49.288),
         (-0.235, 49.278), (-0.215, 49.284), (-0.19, 49.288), (-0.12, 49.292), (-0.07, 49.30), (-0.02, 49.31)]


def carte_plages():
    lon0, lon1, lat0, lat1 = -1.56, -0.02, 49.06, 49.53
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma des plages du débarquement en Normandie, 6 juin 1944">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>']
    land = [(lon0, lat1)] + COAST + [(lon1, COAST[-1][1]), (lon1, lat0), (lon0, lat0)]
    s.append('<path d="M' + ' L'.join('%.1f %.1f' % P(*p) for p in land) + f'Z" fill="{LAND}" stroke="{BORDER}" stroke-width="1.2"/>')

    # Les rivières : la Vire, l'Orne et le canal, la Dives.
    def river(pts, w=2):
        return '<polyline points="' + ' '.join('%.1f,%.1f' % P(*p) for p in pts) + f'" fill="none" stroke="#9DBBC8" stroke-width="{w}"/>'
    s.append(river([(-1.12, 49.33), (-1.10, 49.27), (-1.09, 49.20), (-1.09, 49.12), (-1.08, 49.06)]))
    s.append(river([(-1.15, 49.33), (-1.25, 49.30), (-1.30, 49.26)]))
    s.append(river([(-0.235, 49.280), (-0.262, 49.24), (-0.30, 49.20), (-0.35, 49.18), (-0.40, 49.15), (-0.45, 49.10), (-0.48, 49.06)], 2.5))
    s.append(river([(-0.255, 49.288), (-0.274, 49.242), (-0.33, 49.19), (-0.355, 49.183)], 1.4))
    s.append(river([(-0.12, 49.292), (-0.13, 49.25), (-0.15, 49.20), (-0.13, 49.12), (-0.10, 49.06)]))

    # Les zones de largage.
    def drop(lon, lat, rx, ry, name, color, dx, dy, anchor):
        x, y = P(lon, lat)
        return (f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx}" ry="{ry}" fill="{color}" fill-opacity="0.13" stroke="{color}" '
                f'stroke-width="1.6" stroke-dasharray="5 4"/>' + label(x + dx, y + dy, name, 14, color, anchor, 'bold', 'italic'))
    s.append(drop(-1.33, 49.40, 52, 34, '82e aéroportée', US, -40, 50, 'middle'))
    s.append(drop(-1.24, 49.355, 44, 30, '101e aéroportée', US, 50, 4, 'start'))
    s.append(drop(-0.215, 49.235, 46, 46, '6e aéroportée', GB, 0, 66, 'middle'))

    # Les plages, en couleur le long de la côte.
    # (nom, couleur, premier et dernier point de COAST, position de l'étiquette en mer, troupes)
    beaches = [('UTAH', US, 2, 5, (-1.08, 49.455), 'américains'), ('OMAHA', US, 14, 17, None, 'américains'),
               ('GOLD', GB, 20, 23, None, 'britanniques'), ('JUNO', CA, 23, 26, None, 'canadiens'),
               ('SWORD', GB, 28, 30, None, 'britanniques')]
    for name, col, i, j, at, who in beaches:
        pts = COAST[i:j + 1]
        s.append('<polyline points="' + ' '.join('%.1f,%.1f' % P(*p) for p in pts) + f'" fill="none" stroke="{col}" '
                 f'stroke-width="8" stroke-linecap="round"/>')
        if at:
            tx, ty = P(*at)
        else:
            x, y = P(sum(p[0] for p in pts) / len(pts), max(p[1] for p in pts))
            tx, ty = x, y - 46
        s.append(f'<text x="{tx:.1f}" y="{ty:.1f}" font-size="19" font-weight="bold" fill="{col}" text-anchor="middle" '
                 f'letter-spacing="1">{name}</text>')
        s.append(f'<text x="{tx:.1f}" y="{ty + 17:.1f}" font-size="13" font-style="italic" fill="{col}" text-anchor="middle">{who}</text>')

    # Les lieux.
    def place(lon, lat, name, dx, dy, anchor, color=INK, size=14, r=4, weight='bold'):
        x, y = P(lon, lat)
        return (f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{color}" stroke="#fff" stroke-width="1.2"/>'
                + label(x + dx, y + dy, name, size, color, anchor, weight))
    for args in [(-1.317, 49.408, 'Sainte-Mère-Église', -8, -6, 'end'), (-1.248, 49.303, 'Carentan', -8, 18, 'end'),
                 (-1.10, 49.318, 'Isigny', 8, 16, 'start'),
                 (-0.703, 49.276, 'Bayeux', 0, 20, 'middle'), (-0.62, 49.338, 'Arromanches', -2, 22, 'middle'),
                 (-0.457, 49.330, 'Courseulles', 4, 22, 'start'), (-0.25, 49.283, 'Ouistreham', 10, -8, 'start'),
(-1.09, 49.115, 'Saint-Lô', 8, 5, 'start'),
                 (-0.65, 49.08, 'Villers-Bocage', 8, -6, 'start')]:
        s.append(place(*args))
    x, y = P(-0.36, 49.183)
    s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="{INK}" stroke="#fff" stroke-width="1.5"/>')
    s.append(label(x - 12, y + 6, 'Caen', 18, INK, 'end', 'bold'))
    s.append(label(x - 12, y + 23, 'objectif du 6 juin, libérée en juillet', 13, INK_SOFT, 'end', 'normal', 'italic'))
    # Points remarquables.
    for lon, lat, name, dx, dy, anchor in [(-0.989, 49.396, 'pointe du Hoc', 0, -14, 'middle'),
                                           (-0.274, 49.242, 'Pegasus Bridge', -10, 4, 'end'),
                                           (-0.197, 49.272, 'Merville', 10, 18, 'start')]:
        x, y = P(lon, lat)
        s.append(f'<path d="M{x:.1f} {y - 7:.1f} L{x + 7:.1f} {y:.1f} L{x:.1f} {y + 7:.1f} L{x - 7:.1f} {y:.1f}Z" fill="{GER}" stroke="#fff" stroke-width="1.2"/>')
        s.append(label(x + dx, y + dy, name, 14, GER, anchor, 'bold'))

    x, y = P(-0.45, 49.48)
    s.append(sea_text(x, y, 'BAIE DE SEINE', 18))
    x, y = P(-1.40, 49.18)
    s.append(label(x, y, 'COTENTIN', 15, INK_SOFT, 'start', 'bold'))
    x, y = P(-0.85, 49.20)
    s.append(label(x, y, 'BESSIN', 15, INK_SOFT, 'middle', 'bold'))

    # Légende.
    lx, ly = W - 262, H - 76
    s.append(f'<rect x="{lx}" y="{ly}" width="250" height="64" rx="6" fill="#FBF7EF" stroke="{BORDER}"/>')
    s.append(f'<ellipse cx="{lx + 18}" cy="{ly + 19}" rx="11" ry="7" fill="{US}" fill-opacity="0.13" stroke="{US}" stroke-dasharray="4 3"/>')
    s.append(label(lx + 36, ly + 24, 'zone de largage', 14, INK, halo=False))
    x, y = lx + 18, ly + 45
    s.append(f'<path d="M{x} {y - 7} L{x + 7} {y} L{x} {y + 7} L{x - 7} {y}Z" fill="{GER}"/>')
    s.append(label(lx + 36, ly + 50, 'objectif de commando', 14, INK, halo=False))
    s.append(label(10, H - 10, 'Schéma : tracé de la côte simplifié', 12, INK_SOFT, 'start', 'normal', 'italic'))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('manche.svg', carte_manche), ('plages.svg', carte_plages)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
