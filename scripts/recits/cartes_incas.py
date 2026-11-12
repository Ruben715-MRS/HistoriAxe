# Les deux cartes du récit « La conquête de l'Empire inca » (assets/recits/empire-inca/*.svg).
#  - tawantinsuyu.svg : l'empire à son apogée (vers 1525, étendue APPROXIMATIVE) et la route de Pizarro (1532-1533), sur le fond
#    de carte de l'app (assets/geo/countries.json, frontières actuelles non tracées) ;
#  - cajamarca.svg : la place de Cajamarca le 16 novembre 1532, un SCHÉMA d'après les récits des témoins espagnols.
# Usage : python3 scripts/recits/cartes_incas.py  (dépend de shapely). Mêmes conventions que cartes_constantinople.py.
import json, os
from shapely.geometry import shape, box, Polygon
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, esc, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'empire-inca')
INCA = '#C98A12'     # or inca
ESP = '#B3362B'      # rouge espagnol


def carte_empire():
    lon0, lon1, lat0, lat1 = -83.0, -63.0, -24.0, 3.5
    P = Proj(lon0, lon1, lat0, lat1, 640)
    W, H = P.w, P.h
    frame = box(lon0, lat0, lon1, lat1)
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(frame)
    # L'empire : une bande le long des Andes, de la frontière colombienne actuelle au río Maule (tracé approximatif).
    east = [(-76.6, 1.4), (-77.5, -1.0), (-78.0, -3.5), (-77.0, -6.0), (-76.0, -8.5), (-74.5, -11.0), (-72.5, -12.6),
            (-70.6, -13.4), (-68.6, -15.0), (-67.0, -17.5), (-65.2, -19.5), (-64.9, -22.0), (-65.6, -25.0), (-66.6, -28.5),
            (-68.6, -32.0), (-70.2, -35.4)]
    empire = Polygon([(-90, 1.4)] + east + [(-90, -35.4)]).intersection(land)

    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : l’Empire inca vers 1525 et la route de Pizarro, 1532-1533">',
         f'<defs><marker id="fe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{ESP}"/></marker>'
         f'<marker id="fo" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#8A5E08"/></marker></defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>',
         f'<path d="{path_of(empire, P)}" fill="{INCA}" fill-opacity="0.32" stroke="{INCA}" stroke-width="1.2"/>']
    x, y = P(-81.0, -15.0)
    s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="15" fill="#5E7F8F" letter-spacing="3" font-style="italic" transform="rotate(-90 {x:.1f} {y:.1f})" text-anchor="middle">OCÉAN PACIFIQUE</text>')
    x, y = P(-69.4, -15.8)
    s.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="9" ry="5" fill="{SEA}" stroke="#7E9AA8" transform="rotate(-35 {x:.1f} {y:.1f})"/>')
    s.append(label(x + 12, y + 14, 'lac Titicaca', 12, '#3F6475', 'start', 'normal', 'italic'))

    # La route de Pizarro.
    route = [(-80.45, -3.57), (-80.55, -4.95), (-79.4, -6.3), (-78.52, -7.16), (-77.6, -9.5), (-75.5, -11.77), (-74.2, -13.2), (-71.97, -13.53)]
    d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in route)
    s.append(f'<path d="{d}" fill="none" stroke="{ESP}" stroke-width="3" stroke-dasharray="8 5" marker-end="url(#fe)"/>')
    # Panama, hors cadre au nord.
    a, b = P(-80.2, 0.2), P(-80.2, 3.3)
    s.append(f'<path d="M{a[0]:.1f} {a[1]:.1f} L{b[0]:.1f} {b[1]+2:.1f}" stroke="{ESP}" stroke-width="2"/>')
    s.append(label(b[0] - 8, b[1] + 18, 'vers Panama', 12, ESP, 'end', 'normal', 'italic'))

    places = [  # (lon, lat, nom, sous-titre, dx, dy, ancre, couleur)
        (-78.20, 2.57, 'île du Gallo', '1527', 8, 4, 'start', ESP),
        (-78.51, -0.22, 'Quito', 'capitale d’Atahualpa', 9, 4, 'start', INK),
        (-79.00, -2.90, 'Tumipampa', '', 9, 4, 'start', INK),
        (-80.45, -3.57, 'Tumbes', '1528, 1532', -9, 0, 'end', ESP),
        (-80.55, -4.95, 'San Miguel', 'Tangarará, 1532', 10, -4, 'start', ESP),
        (-78.52, -7.16, 'Cajamarca', '16 nov. 1532', 9, 4, 'start', ESP),
        (-75.50, -11.77, 'Jauja', '1533', 9, 0, 'start', INK),
        (-77.04, -12.05, 'Lima', 'fondée en 1535', -9, 4, 'end', INK),
        (-73.20, -12.90, 'Vilcabamba', '1537-1572', -6, 18, 'end', INK),
        (-65.75, -19.58, 'Potosí', '1545', 9, 4, 'start', INK),
    ]
    for lon, lat, name, sub, dx, dy, anchor, col in places:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{col}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 14, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 15, sub, 12, col if col == ESP else INK_SOFT, anchor, 'normal', 'italic'))
    x, y = P(-71.97, -13.53)
    s.append(f'<rect x="{x-7:.1f}" y="{y-7:.1f}" width="14" height="14" fill="{INCA}" stroke="#fff" stroke-width="1.5" transform="rotate(45 {x:.1f} {y:.1f})"/>')
    s.append(label(x + 12, y + 6, 'Cuzco', 17, INK, 'start', 'bold'))
    s.append(label(x + 12, y + 22, 'capitale de l’empire', 12, INK_SOFT, 'start', 'normal', 'italic'))
    x, y = P(-69.3, -20.5)
    s.append(label(x, y, 'TAWANTINSUYU', 15, '#8A5E08', 'middle', 'bold'))
    s.append(label(x, y + 17, 'vers 1525', 12, '#8A5E08', 'middle', 'normal', 'italic'))
    # L'empire continue au sud, hors cadre, jusqu'au río Maule (centre du Chili actuel).
    a, b = P(-69.0, -22.3), P(-69.0, -23.9)
    s.append(f'<path d="M{a[0]:.1f} {a[1]:.1f} L{b[0]:.1f} {b[1]:.1f}" stroke="#8A5E08" stroke-width="2" marker-end="url(#fo)"/>')
    s.append(label(a[0] + 10, a[1] + 16, 'jusqu’au río Maule', 12, '#8A5E08', 'start', 'normal', 'italic'))
    s.append(label(a[0] + 10, a[1] + 30, '(centre du Chili)', 12, '#8A5E08', 'start', 'normal', 'italic'))

    lx, ly = W - 228, 14
    s.append(f'<rect x="{lx}" y="{ly}" width="214" height="62" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(f'<rect x="{lx+10}" y="{ly+12}" width="18" height="12" fill="{INCA}" fill-opacity="0.32" stroke="{INCA}"/>')
    s.append(label(lx + 36, ly + 23, 'l’Empire inca (approx.)', 13, INK, halo=False))
    s.append(f'<line x1="{lx+10}" y1="{ly+44}" x2="{lx+28}" y2="{ly+44}" stroke="{ESP}" stroke-width="3" stroke-dasharray="6 3"/>')
    s.append(label(lx + 36, ly + 49, 'route de Pizarro, 1532-1533', 13, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def carte_cajamarca():
    W, H = 900, 620
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma de la place de Cajamarca, le 16 novembre 1532">',
         f'<defs><marker id="fi" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{INCA}"/></marker>'
         f'<marker id="fe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{ESP}"/></marker></defs>',
         f'<rect width="{W}" height="{H}" fill="{LAND}"/>']
    # La place, presque triangulaire, fermée par de longs bâtiments.
    plaza = [(170, 110), (700, 110), (560, 500), (300, 500)]
    s.append('<polygon points="' + ' '.join(f'{x},{y}' for x, y in plaza) + '" fill="#E8DCC2" stroke="#A8957A" stroke-width="2"/>')

    def hall(x, y, w, h, rot=0):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#C9B79A" stroke="#7A6A55" stroke-width="1.5" transform="rotate({rot} {x} {y})"/>'
    s.append(hall(170, 60, 530, 44))               # au nord
    s.append(hall(170, 110, 411, 44, 71.57))       # à l'ouest, le long du côté gauche de la place
    s.append(hall(741.4, 124.8, 414, 44, 109.75))  # à l'est
    # Portes des bâtiments (les cavaliers y attendent).
    for x in range(200, 690, 60):
        s.append(f'<rect x="{x}" y="96" width="16" height="10" fill="#7A6A55"/>')
    # Les cavaliers cachés et l'infanterie de Pizarro.
    def horse_group(x, y, txt, dx=0, anchor='middle'):
        out = []
        for i in range(5):
            out.append(f'<circle cx="{x - 24 + i*12}" cy="{y}" r="5" fill="{ESP}"/>')
        out.append(label(x + dx, y - 12, txt, 17, ESP, anchor, 'bold'))
        return '\n'.join(out)
    s.append(horse_group(290, 82, 'cavaliers d’Hernando Pizarro', -10))
    s.append(horse_group(580, 82, 'cavaliers de Soto', 0))
    s.append(horse_group(150, 250, 'cavaliers', -10, 'end'))
    for i in range(6):
        s.append(f'<rect x="{648 + i*9}" y="{250 + i*14}" width="7" height="7" fill="{ESP}"/>')
    s.append(label(760, 230, 'Pizarro et', 18, ESP, 'start', 'bold'))
    s.append(label(760, 252, 'les fantassins', 18, ESP, 'start', 'bold'))
    # La petite forteresse d'où tire Pedro de Candia.
    s.append(f'<rect x="405" y="18" width="70" height="36" fill="#9C8A70" stroke="#5E5040" stroke-width="1.5"/>')
    s.append(label(485, 26, 'tour : Pedro de Candia,', 18, ESP, 'start', 'bold'))
    s.append(label(485, 48, 'ses canons et arquebuses', 18, ESP, 'start', 'bold'))
    # Atahualpa et sa suite, entrés par le sud ; le dominicain Valverde vient à sa rencontre.
    for row in range(5):
        for col in range(14):
            s.append(f'<circle cx="{345 + col*14}" cy="{420 + row*14}" r="3.5" fill="{INCA}"/>')
    s.append(f'<rect x="420" y="372" width="40" height="26" rx="4" fill="#E2B33C" stroke="#7A5208" stroke-width="2"/>')
    s.append(label(472, 376, 'la litière d’Atahualpa', 20, '#7A5208', 'start', 'bold'))
    s.append(label(472, 398, 'et des milliers d’hommes', 16, '#7A5208', 'start', 'normal', 'italic'))
    s.append(label(472, 418, 'sans armes de guerre', 16, '#7A5208', 'start', 'normal', 'italic'))
    s.append(f'<circle cx="440" cy="330" r="6" fill="{INK}"/>')
    s.append(label(426, 330, 'Valverde et l’interprète', 18, INK, 'end'))
    s.append(f'<path d="M440 600 L440 520" stroke="{INCA}" stroke-width="4" marker-end="url(#fi)"/>')
    s.append(label(452, 572, 'depuis le camp inca (à quelques km)', 13, '#7A5208', 'start', 'normal', 'italic'))
    # La charge.
    for x0, y0, x1, y1 in [(290, 112, 370, 360), (560, 112, 500, 360), (160, 262, 320, 405), (650, 300, 560, 352)]:
        s.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}" stroke="{ESP}" stroke-width="2.5" stroke-dasharray="7 5" marker-end="url(#fe)"/>')
    s.append(label(W - 10, H - 10, 'Schéma d’après les récits des témoins espagnols', 14, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('tawantinsuyu.svg', carte_empire), ('cajamarca.svg', carte_cajamarca)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
