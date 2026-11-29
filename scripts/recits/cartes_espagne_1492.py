# Les images du récit « L’expulsion des Juifs d’Espagne » (assets/recits/espagne-1492/*.svg).
#  - sefarad.svg : la péninsule Ibérique à la fin du XVe siècle : les royaumes (frontières APPROXIMATIVES, tracées à la main),
#    l’émirat de Grenade conquis de 1482 à 1492, les grandes communautés juives, les violences de 1391 et les ports de l’exil,
#    sur le fond de carte de l’app (assets/geo/countries.json ; seules les côtes comptent) ;
#  - exil.svg : les chemins de l’exil, de 1492 au XVIIe siècle : les départs de 1492 (Portugal, Navarre, Afrique du Nord,
#    Italie, Empire ottoman) et les migrations plus tardives des convertis venus de la péninsule (Amsterdam, Bordeaux…).
#    Les flèches indiquent des directions, pas des itinéraires précis.
# Usage : python3 scripts/recits/cartes_espagne_1492.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box, Polygon
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'espagne-1492')
CAST = '#8E2A2A'     # les Rois Catholiques
JUIF = '#2F5D9A'     # les communautés juives, l’exil
RIOT = '#C2702A'     # les violences de 1391
LATER = '#5B7F3A'    # les migrations plus tardives
NASR = '#2E7D6B'     # l’émirat nasride


def land_in(lon0, lon1, lat0, lat1):
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    return unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(box(lon0, lat0, lon1, lat1))


def dot(x, y, col, r=6):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#fff" stroke-width="1.5"/>'


def line(P, pts, col, width=2, dash=None, closed=False, fill='none', op=1):
    d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in pts) + ('Z' if closed else '')
    da = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<path d="{d}" fill="{fill}" fill-opacity="{op}" stroke="{col}" stroke-width="{width}"{da} stroke-linejoin="round"/>'


def carte_sefarad():
    lon0, lon1, lat0, lat1 = -9.8, 4.6, 35.6, 44.0
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    land = land_in(lon0, lon1, lat0, lat1)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la péninsule Ibérique à la fin du XVe siècle, les communautés juives et les violences de 1391">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # L’émirat nasride de Grenade en 1482, avant la guerre (tracé approximatif).
    granada = [(-5.25, 36.45), (-5.2, 36.75), (-4.7, 37.1), (-4.1, 37.25), (-3.3, 37.55), (-2.6, 37.8), (-1.9, 37.6),
               (-1.63, 37.35), (-2.1, 36.7), (-3.2, 36.72), (-4.4, 36.68), (-4.9, 36.48)]
    s.append(line(P, granada, NASR, 1.5, closed=True, fill=NASR, op=0.22))
    # Frontières approximatives : Portugal (le pays actuel), Navarre, Castille et couronne d’Aragon.
    prt = [(-8.87, 41.87), (-8.2, 42.15), (-6.6, 41.95), (-6.2, 41.6), (-6.9, 41.0), (-6.8, 40.3), (-7.0, 39.65),
           (-7.3, 39.45), (-6.95, 38.9), (-7.3, 38.4), (-7.0, 38.0), (-7.5, 37.55), (-7.4, 37.18)]
    s.append(line(P, prt, '#8A7E70', 1.6, '6 4'))
    arag = [(-0.75, 42.95), (-1.15, 42.45), (-1.4, 42.1), (-1.85, 41.6), (-1.8, 41.1), (-1.6, 40.6), (-1.75, 40.2),
            (-1.25, 39.9), (-1.05, 39.3), (-1.15, 38.9), (-0.95, 38.6), (-1.0, 38.2), (-1.05, 37.95), (-0.75, 37.85)]
    s.append(line(P, arag, '#8A7E70', 1.6, '6 4'))
    nav = [(-1.75, 43.35), (-1.0, 43.0), (-0.75, 42.95), (-1.15, 42.45), (-1.4, 42.1), (-1.9, 41.95), (-2.4, 42.45),
           (-2.15, 42.8), (-1.75, 43.35)]
    s.append(line(P, nav, '#8A7E70', 1.6, '6 4'))
    # Les grands ensembles.
    for lon, lat, txt, size in [(-4.6, 41.72, 'COURONNE DE CASTILLE', 19), (-0.45, 40.28, 'COURONNE', 16), (-0.45, 40.03, 'D’ARAGON', 16),
                                (-8.2, 39.9, 'PORTUGAL', 16), (-1.55, 42.72, 'NAVARRE', 12)]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, size, INK_SOFT, 'middle', 'bold'))
    x, y = P(-3.0, 36.9)
    s.append(label(x, y, 'ÉMIRAT DE GRENADE', 13, NASR, 'middle', 'bold'))
    s.append(label(x, y + 15, 'conquis de 1482 à 1492', 12, NASR, 'middle', 'normal', 'italic'))
    for lon, lat, txt in [(-8.7, 36.45, 'Atlantique'), (2.0, 39.0, 'Méditerranée')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 16, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    # Les villes : (lon, lat, nom, mention, dx, dy, ancre, couleur, rayon).
    places = [
        (-5.99, 37.39, 'Séville', 'juin 1391 ; Inquisition, 1481', -10, -26, 'end', RIOT, 7),
        (-4.78, 37.88, 'Cordoue', '1391', -10, -6, 'end', RIOT, 6),
        (-4.02, 39.86, 'Tolède', '1391 ; révolte de 1449', 10, -6, 'start', RIOT, 7),
        (-0.38, 39.47, 'Valence', 'juillet 1391', -10, 6, 'end', RIOT, 6),
        (2.17, 41.39, 'Barcelone', 'août 1391', 10, 4, 'start', RIOT, 7),
        (2.65, 39.57, 'Palma', 'août 1391', 10, 4, 'start', RIOT, 6),
        (2.82, 41.98, 'Gérone', '', 10, -2, 'start', JUIF, 5),
        (-0.88, 41.65, 'Saragosse', 'meurtre d’Arbués, 1485', 10, -8, 'start', JUIF, 6),
        (0.52, 40.81, 'Tortosa', 'dispute, 1413-1414', 10, 16, 'start', JUIF, 5),
        (-3.70, 42.34, 'Burgos', '', 10, -4, 'start', JUIF, 5),
        (-4.12, 40.95, 'Ségovie', '', 10, -6, 'start', JUIF, 5),
        (-4.70, 40.66, 'Ávila', 'procès de La Guardia, 1491', -10, 6, 'end', JUIF, 5),
        (-5.33, 39.45, 'Guadalupe', '', -10, 4, 'end', CAST, 5),
        (-4.50, 37.41, 'Lucena', '', -10, 4, 'end', JUIF, 5),
        (-3.60, 37.18, 'Grenade', 'décret du 31 mars 1492', 10, -12, 'start', CAST, 7),
        (-6.89, 37.22, 'Palos', 'Colomb, 3 août 1492', -8, 18, 'end', CAST, 5),
        (-6.23, 36.60, 'Le Puerto de Santa María', '', 0, 20, 'middle', JUIF, 5),
        (-0.99, 37.60, 'Carthagène', '', 10, 12, 'start', JUIF, 5),
        (-9.14, 38.72, 'Lisbonne', '', 10, 4, 'start', JUIF, 5),
    ]
    for lon, lat, name, sub, dx, dy, anchor, col, r in places:
        x, y = P(lon, lat)
        s.append(dot(x, y, col, r))
        s.append(label(x + dx, y + dy, name, 15, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 15, sub, 12, INK_SOFT, anchor, 'normal', 'italic'))
    lx, ly = P(0.75, 38.45)
    s.append(f'<rect x="{lx}" y="{ly}" width="292" height="100" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(dot(lx + 22, ly + 18, RIOT, 6))
    s.append(label(lx + 40, ly + 23, 'violences contre les juifs, 1391', 14, INK, halo=False))
    s.append(dot(lx + 22, ly + 40, JUIF, 6))
    s.append(label(lx + 40, ly + 45, 'grande communauté juive, port', 14, INK, halo=False))
    s.append(dot(lx + 22, ly + 62, CAST, 6))
    s.append(label(lx + 40, ly + 67, 'lieux des Rois Catholiques', 14, INK, halo=False))
    s.append(f'<line x1="{lx+10}" y1="{ly+84}" x2="{lx+34}" y2="{ly+84}" stroke="#8A7E70" stroke-width="1.6" stroke-dasharray="6 4"/>')
    s.append(label(lx + 40, ly + 89, 'frontières approximatives', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def carte_exil():
    lon0, lon1, lat0, lat1 = -10.5, 36.5, 29.5, 53.2
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    land = land_in(lon0, lon1, lat0, lat1)
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : les chemins de l’exil des Juifs d’Espagne, de 1492 au XVIIe siècle">',
         '<defs>'
         f'<marker id="fj" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{JUIF}"/></marker>'
         f'<marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{LATER}"/></marker>'
         '</defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # Les royaumes de Castille et d’Aragon (la péninsule sans le Portugal, tracé approximatif) : le point de départ.
    spain = Polygon([(-8.87, 41.87), (-8.2, 42.15), (-6.6, 41.95), (-6.2, 41.6), (-6.9, 41.0), (-6.8, 40.3), (-7.0, 39.65),
                     (-7.3, 39.45), (-6.95, 38.9), (-7.3, 38.4), (-7.0, 38.0), (-7.5, 37.55), (-7.4, 37.18), (-7.4, 36.5),
                     (-5.6, 35.98), (-4.0, 36.3), (-2.0, 36.45), (1.0, 37.8), (4.6, 39.0), (4.6, 40.5), (3.4, 42.0), (3.17, 42.43),
                     (1.7, 42.5), (0.7, 42.7), (-0.7, 42.85), (-1.78, 43.36), (-1.8, 44.0), (-9.8, 44.0), (-9.8, 41.87)])
    s.append(f'<path d="{path_of(land.intersection(spain), P)}" fill="{CAST}" fill-opacity="0.16" stroke="{CAST}" stroke-width="1"/>')

    def arrow(a, b, col, mk, bend=0.0, dash=None, width=2.6):
        (x1, y1), (x2, y2) = P(*a), P(*b)
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        cx, cy = mx - (y2 - y1) * bend, my + (x2 - x1) * bend
        da = f' stroke-dasharray="{dash}"' if dash else ''
        return (f'<path d="M{x1:.1f} {y1:.1f} Q{cx:.1f} {cy:.1f} {x2:.1f} {y2:.1f}" fill="none" stroke="{col}" '
                f'stroke-width="{width}"{da} marker-end="url(#{mk})"/>')
    def route(pts, col, mk, dash=None, width=2.6):
        q = [P(*c) for c in pts]
        d = 'M%.1f %.1f' % q[0]
        for i in range(1, len(q) - 1):
            mx, my = (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2
            d += ' Q%.1f %.1f %.1f %.1f' % (q[i][0], q[i][1], mx, my) if i < len(q) - 2 else ' Q%.1f %.1f %.1f %.1f' % (q[i][0], q[i][1], q[-1][0], q[-1][1])
        if len(q) == 2:
            d += ' L%.1f %.1f' % q[1]
        da = f' stroke-dasharray="{dash}"' if dash else ''
        return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{width}"{da} stroke-linejoin="round" marker-end="url(#{mk})"/>'
    # 1492 : les départs.
    for a, b, bend in [((-5.0, 40.0), (-8.6, 39.4), -0.15),     # vers le Portugal
                       ((-3.0, 42.0), (-1.85, 42.7), 0.2),     # vers la Navarre
                       ((-6.2, 36.6), (-5.4, 34.2), 0.25),     # vers Fès
                       ((-1.0, 37.6), (-0.7, 35.75), -0.15),   # vers Oran et Tlemcen
                       ((-0.2, 39.4), (13.9, 40.9), -0.12),    # vers Naples
                       ((2.2, 41.4), (8.8, 44.3), -0.12)]:     # vers Gênes
        s.append(arrow(a, b, JUIF, 'fj', bend))
    # Vers l’Empire ottoman, par le sud de la Sicile et la mer Égée, et une branche vers Salonique.
    s.append(route([(0.8, 38.4), (8.0, 37.6), (12.5, 36.2), (20.0, 35.6), (25.2, 37.2), (25.9, 39.4), (26.5, 40.3), (28.55, 40.85)], JUIF, 'fj'))
    s.append(route([(25.4, 38.0), (24.2, 39.4), (23.05, 40.4)], JUIF, 'fj'))
    # Plus tard : les convertis qui quittent la péninsule (XVIe-XVIIe siècle).
    for a, b, bend in [((-8.7, 41.2), (4.6, 52.2), -0.18),       # Porto → Amsterdam
                       ((-7.6, 42.0), (-1.75, 43.4), 0.12),      # → Bayonne
                       ((-4.0, 43.6), (-0.75, 44.7), 0.2),       # → Bordeaux
                       ((-0.5, 39.6), (10.2, 43.4), 0.2),        # → Livourne
                       ((29.0, 40.6), (35.3, 32.9), 0.25)]:      # Constantinople → Safed
        s.append(arrow(a, b, LATER, 'fl', bend, '9 5', 2.2))
    places = [
        (-9.14, 38.72, 'Lisbonne', 'baptêmes forcés, 1497', 8, 26, 'start', JUIF, 6),
        (-1.64, 42.82, 'Pampelune', 'Navarre, jusqu’en 1498', 4, 20, 'middle', JUIF, 5),
        (-5.00, 34.03, 'Fès', '', 10, 6, 'start', JUIF, 6),
        (-1.32, 34.88, 'Tlemcen', '', 10, 8, 'start', JUIF, 5),
        (-0.64, 35.70, 'Oran', '', 10, -4, 'start', JUIF, 5),
        (14.25, 40.85, 'Naples', '', -6, 22, 'middle', JUIF, 6),
        (8.93, 44.41, 'Gênes', '', -10, -6, 'end', JUIF, 5),
        (12.33, 45.44, 'Venise', '', -6, -10, 'end', JUIF, 5),
        (11.62, 44.84, 'Ferrare', '', 10, 14, 'start', JUIF, 5),
        (22.94, 40.64, 'Salonique', '', -6, -12, 'middle', JUIF, 7),
        (28.97, 41.01, 'Constantinople', '', 8, -10, 'start', JUIF, 7),
        (35.50, 32.97, 'Safed', 'Joseph Caro, Isaac Louria', -10, 4, 'end', LATER, 6),
        (4.90, 52.37, 'Amsterdam', '', 10, 4, 'start', LATER, 6),
        (-0.58, 44.84, 'Bordeaux', '', 10, -2, 'start', LATER, 5),
        (-1.47, 43.49, 'Bayonne', '', 10, 6, 'start', LATER, 5),
        (10.31, 43.55, 'Livourne', '', 10, 12, 'start', LATER, 5),
    ]
    for lon, lat, name, sub, dx, dy, anchor, col, r in places:
        x, y = P(lon, lat)
        s.append(dot(x, y, col, r))
        s.append(label(x + dx, y + dy, name, 15, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 15, sub, 12, INK_SOFT, anchor, 'normal', 'italic'))
    for lon, lat, txt, col in [(-4.0, 40.6, 'CASTILLE ET ARAGON', CAST), (-5.5, 31.6, 'MAROC', INK_SOFT), (2.5, 46.6, 'FRANCE', INK_SOFT),
                               (13.6, 42.2, 'ITALIE', INK_SOFT), (31.5, 39.4, 'EMPIRE OTTOMAN', INK_SOFT), (16.5, 33.9, 'Méditerranée', '#4F7385'),
                               (-8.5, 47.0, 'Atlantique', '#4F7385')]:
        x, y = P(lon, lat)
        it = 'italic' if col == '#4F7385' else 'normal'
        s.append(label(x, y, txt, 15, col, 'middle', 'bold' if it == 'normal' else 'normal', it, halo=it == 'normal'))
    lx, ly = W - 330, 12
    s.append(f'<rect x="{lx}" y="{ly}" width="316" height="58" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(f'<line x1="{lx+12}" y1="{ly+18}" x2="{lx+44}" y2="{ly+18}" stroke="{JUIF}" stroke-width="2.6"/>')
    s.append(label(lx + 54, ly + 23, 'les départs de 1492 et leurs suites', 14, INK, halo=False))
    s.append(f'<line x1="{lx+12}" y1="{ly+41}" x2="{lx+44}" y2="{ly+41}" stroke="{LATER}" stroke-width="2.2" stroke-dasharray="9 5"/>')
    s.append(label(lx + 54, ly + 46, 'les migrations des XVIe-XVIIe siècles', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('sefarad.svg', carte_sefarad), ('exil.svg', carte_exil)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
