# Les images du récit « Les guerres médiques » (assets/recits/guerres-mediques/*.svg).
#  - egee.svg : la mer Égée de la révolte de l'Ionie à Platées, sur le fond de carte de l'app (assets/geo/countries.json,
#    frontières actuelles NON tracées : seules les côtes comptent). Les routes sont SCHÉMATIQUES ;
#  - salamine.svg : un SCHÉMA de la bataille de Salamine, tracé à la main d'après des coordonnées approximatives (le fond
#    de carte est trop grossier à cette échelle), selon la reconstitution la plus courante, qui reste discutée.
# Usage : python3 scripts/recits/cartes_mediques.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, esc, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'guerres-mediques')
PERSE = '#B3362B'
GREC = '#2F5D9A'
IONIE = '#A87A1E'

PLACES = {
    'Sardes': (28.04, 38.49), 'Milet': (27.28, 37.53), 'Abydos': (26.40, 40.20), 'Athos': (24.33, 40.16),
    'Thermopyles': (22.54, 38.80), 'Artémision': (23.25, 39.00), 'Athènes': (23.73, 37.97), 'Salamine': (23.47, 37.93),
    'Marathon': (23.97, 38.15), 'Érétrie': (23.79, 38.39), 'Platées': (23.27, 38.22), 'Sparte': (22.43, 37.07),
    'Corinthe': (22.93, 37.94), 'Naxos': (25.38, 37.10), 'Délos': (25.27, 37.40), 'Mycale': (27.15, 37.66),
    'Tempé': (22.55, 39.88), 'Thèbes': (23.32, 38.32), 'Delphes': (22.50, 38.48), 'Samos': (26.90, 37.70),
}


def carte_egee():
    lon0, lon1, lat0, lat1 = 20.6, 29.4, 36.3, 41.4
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.005) for f in feats]).buffer(-0.005).intersection(box(lon0, lat0, lon1, lat1))
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : les guerres médiques, de la révolte de l’Ionie à Salamine">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>',
         '<defs>'
         f'<marker id="ap" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{PERSE}"/></marker>'
         '</defs>']

    def route(pts, col, dash, width=3.5):
        q = ' '.join('%.1f,%.1f' % P(*p) for p in pts)
        d = f' stroke-dasharray="{dash}"' if dash else ''
        return (f'<polyline points="{q}" fill="none" stroke="{col}" stroke-width="{width}" stroke-linecap="round" '
                f'stroke-linejoin="round"{d} marker-end="url(#ap)"/>')

    # La révolte de l'Ionie : une zone autour de Milet, Éphèse, Samos.
    x0, y0 = P(26.6, 38.35)
    x1, y1 = P(27.6, 37.35)
    s.append(f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{x1-x0:.1f}" height="{y1-y0:.1f}" rx="14" fill="{IONIE}" opacity="0.16" '
             f'stroke="{IONIE}" stroke-width="1.5" stroke-dasharray="4 3"/>')
    x, y = P(27.1, 38.32)
    s.append(label(x, y - 6, 'IONIE révoltée (499-494)', 13, IONIE, 'middle', 'bold'))
    # 490 : la flotte de Datis (par mer).
    s.append(route([(27.0, 37.55), (25.6, 37.0), (25.25, 37.33), (24.75, 37.75), (24.35, 38.1), (23.95, 38.3), (23.85, 38.36)], PERSE, '9 6'))
    s.append(route([(23.85, 38.36), (24.08, 38.22)], PERSE, '9 6'))
    # 480 : l'armée de Xerxès (par terre).
    s.append(route([(28.04, 38.49), (27.2, 39.6), (26.45, 40.15), (26.0, 40.75), (24.9, 40.92), (23.95, 40.5),
                    (22.95, 40.6), (22.55, 39.9), (22.4, 39.3), (22.54, 38.82), (23.1, 38.4), (23.65, 38.02)], PERSE, '', 4))

    def battle(name, year, dx, dy, anchor, col=INK):
        x, y = P(*PLACES[name])
        s.append(f'<g stroke="{PERSE}" stroke-width="3" stroke-linecap="round"><line x1="{x-6:.1f}" y1="{y-6:.1f}" x2="{x+6:.1f}" y2="{y+6:.1f}"/>'
                 f'<line x1="{x-6:.1f}" y1="{y+6:.1f}" x2="{x+6:.1f}" y2="{y-6:.1f}"/></g>')
        s.append(label(x + dx, y + dy, name, 15, col, anchor, 'bold'))
        s.append(label(x + dx, y + dy + 15, year, 12.5, INK_SOFT, anchor, 'normal', 'italic'))

    def city(name, dx, dy, anchor, size=13.5, bold=False, sub=None):
        x, y = P(*PLACES[name])
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{INK}" stroke="#fff" stroke-width="1.2"/>')
        s.append(label(x + dx, y + dy, name, size, INK, anchor, 'bold' if bold else 'normal'))
        if sub:
            s.append(label(x + dx, y + dy + 14, sub, 12, INK_SOFT, anchor, 'normal', 'italic'))

    city('Athènes', 8, 18, 'start', 16, True)
    city('Sparte', 8, 5, 'start', 15, True)
    city('Sardes', 8, 5, 'start', 15, True, 'incendiée en 498')
    city('Milet', 8, 16, 'start', 14, True, 'prise en 494')
    city('Érétrie', 8, -4, 'start', 13.5, False, 'prise en 490')
    city('Corinthe', -8, 4, 'end', 13.5, False, 'congrès de 481')
    city('Delphes', -8, -4, 'end')
    city('Délos', 8, -2, 'start')
    battle('Marathon', '490', 10, -4, 'start')
    battle('Thermopyles', 'août 480', -10, 0, 'end')
    battle('Artémision', 'août 480', 10, -6, 'start')
    battle('Salamine', 'sept. 480', -6, 26, 'middle')
    battle('Platées', '479', -10, -12, 'end')
    battle('Mycale', '479', -10, 22, 'end')
    # Le canal de l'Athos et l'Hellespont.
    x, y = P(23.93, 40.38)
    s.append(f'<line x1="{x-4:.1f}" y1="{y-6:.1f}" x2="{x+4:.1f}" y2="{y+6:.1f}" stroke="{INK}" stroke-width="3"/>')
    s.append(label(x + 8, y + 22, 'canal de l’Athos', 12.5, INK, 'start', 'normal', 'italic'))
    x, y = P(26.4, 40.2)
    s.append(label(x + 10, y + 2, 'Hellespont', 14, INK, 'start', 'bold'))
    s.append(label(x + 10, y + 16, 'ponts de bateaux', 12, INK_SOFT, 'start', 'normal', 'italic'))
    for lon, lat, txt in [(25.3, 38.9, 'mer Égée'), (21.3, 36.6, 'mer Ionienne')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 16, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    for lon, lat, txt in [(28.6, 39.6, 'EMPIRE'), (28.6, 39.45, 'PERSE'), (22.4, 40.6, 'MACÉDOINE'), (22.0, 37.5, 'PÉLOPONNÈSE')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 14, INK_SOFT, 'middle', 'bold'))

    # Légende.
    lx, ly = W - 320, H - 96
    s.append(f'<rect x="{lx-10}" y="{ly-22}" width="300" height="98" rx="6" fill="#FBF7EF" stroke="#B9AD98" opacity="0.95"/>')
    s.append(f'<line x1="{lx}" y1="{ly-5}" x2="{lx+36}" y2="{ly-5}" stroke="{PERSE}" stroke-width="3.5" stroke-dasharray="9 6"/>')
    s.append(label(lx + 46, ly, 'flotte de Datis (490)', 13.5, INK, halo=False))
    s.append(f'<line x1="{lx}" y1="{ly+19}" x2="{lx+36}" y2="{ly+19}" stroke="{PERSE}" stroke-width="4"/>')
    s.append(label(lx + 46, ly + 24, 'armée de Xerxès (480)', 13.5, INK, halo=False))
    y = ly + 48
    s.append(f'<g stroke="{PERSE}" stroke-width="3" stroke-linecap="round"><line x1="{lx+12}" y1="{y-11}" x2="{lx+24}" y2="{y+1}"/>'
             f'<line x1="{lx+12}" y1="{y+1}" x2="{lx+24}" y2="{y-11}"/></g>')
    s.append(label(lx + 46, y, 'batailles', 13.5, INK, halo=False))
    s.append(label(lx + 280, ly + 68, 'routes schématiques', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append(label(14, H - 12, 'Carte HistoriAxe', 12, INK_SOFT, 'start', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def schema_salamine():
    W, H = 900, 640
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma : la bataille de Salamine, septembre 480 av. J.-C.">',
         f'<rect width="{W}" height="{H}" fill="{SEA}"/>',
         '<defs>'
         f'<marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{PERSE}"/></marker>'
         f'<marker id="ag" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{GREC}"/></marker>'
         '</defs>']
    # Le continent (Attique), au nord et à l'est.
    s.append(f'<path d="M0 0 L900 0 L900 640 L760 640 L740 560 L700 520 L640 505 L600 470 L560 420 L520 360 L470 300 '
             f'L420 250 L360 215 L300 190 L230 170 L160 150 L90 130 L0 120 Z" fill="{LAND}" stroke="#B9AD98" stroke-width="1.2"/>')
    # L'île de Salamine, au sud-ouest.
    s.append(f'<path d="M0 230 L70 215 L150 225 L230 250 L300 280 L350 320 L370 360 L350 395 L320 410 L360 440 L390 480 '
             f'L370 540 L320 600 L250 640 L0 640 Z" fill="{LAND}" stroke="#B9AD98" stroke-width="1.2"/>')
    # Psyttalie.
    s.append(f'<ellipse cx="470" cy="470" rx="34" ry="16" transform="rotate(-30 470 470)" fill="{LAND}" stroke="#B9AD98" stroke-width="1.2"/>')
    s.append(label(470, 503, 'Psyttalie', 14, INK, 'middle', 'bold'))
    s.append(label(470, 518, 'garnison perse massacrée', 12, INK_SOFT, 'middle', 'normal', 'italic'))
    # Noms de lieux.
    s.append(label(150, 420, 'SALAMINE', 20, INK_SOFT, 'middle', 'bold'))
    s.append(label(620, 120, 'ATTIQUE', 20, INK_SOFT, 'middle', 'bold'))
    s.append(label(380, 90, 'mont Aigaléos', 15, INK, 'middle', 'bold'))
    s.append(f'<rect x="372" y="164" width="16" height="16" fill="{PERSE}" stroke="#fff" stroke-width="1.5"/>')
    s.append(label(396, 160, 'le siège de Xerxès', 13, PERSE, 'start', 'normal', 'italic'))
    s.append(f'<line x1="380" y1="164" x2="380" y2="100" stroke="{INK_SOFT}" stroke-width="1" stroke-dasharray="3 3"/>')
    s.append(label(760, 470, 'vers le Pirée', 13, INK_SOFT, 'middle', 'normal', 'italic'))
    s.append(label(820, 600, 'et Phalère', 13, INK_SOFT, 'middle', 'normal', 'italic'))
    s.append(label(560, 610, 'golfe Saronique', 16, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    s.append(label(40, 185, 'vers l’ouest', 12, '#4F7385', 'start', 'normal', 'italic', halo=False))

    def ships(x0, y0, x1, y1, n, col):
        out = []
        for i in range(n):
            t = i / (n - 1)
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            out.append(f'<rect x="{x-9:.1f}" y="{y-4:.1f}" width="18" height="8" rx="4" fill="{col}" opacity="0.9"/>')
        return '\n'.join(out)
    # La flotte grecque, le long de la côte de Salamine.
    s.append(ships(250, 268, 335, 330, 7, GREC))
    s.append(ships(275, 252, 360, 314, 7, GREC))
    s.append(label(210, 300, 'Athéniens', 14, GREC, 'end', 'bold'))
    s.append(ships(340, 345, 352, 385, 4, GREC))
    s.append(label(330, 390, 'Spartiates', 14, GREC, 'end', 'bold'))
    s.append(label(330, 405, 'et Éginètes', 13, GREC, 'end', 'normal', 'italic'))
    # La flotte perse, entrée dans le détroit en colonne.
    s.append(ships(430, 270, 560, 395, 9, PERSE))
    s.append(ships(455, 255, 585, 380, 9, PERSE))
    s.append(label(570, 300, 'Phéniciens', 14, PERSE, 'start', 'bold'))
    s.append(label(600, 400, 'Ioniens', 14, PERSE, 'start', 'bold'))
    s.append(f'<path d="M 650 470 C 600 430, 560 380, 500 300" fill="none" stroke="{PERSE}" stroke-width="2.5" stroke-dasharray="7 5" marker-end="url(#ar)"/>')
    s.append(f'<path d="M 330 285 C 360 280, 390 285, 415 292" fill="none" stroke="{GREC}" stroke-width="3" marker-end="url(#ag)"/>')
    s.append(f'<path d="M 360 360 C 390 355, 415 350, 440 345" fill="none" stroke="{GREC}" stroke-width="3" marker-end="url(#ag)"/>')
    # L'escadre qui ferme le détroit à l'ouest.
    s.append(ships(40, 195, 110, 200, 4, PERSE))
    s.append(label(75, 245, 'escadre perse fermant', 12.5, PERSE, 'middle', 'normal', 'italic'))
    s.append(label(75, 259, 'le passage de l’ouest', 12.5, PERSE, 'middle', 'normal', 'italic'))
    s.append(label(W / 2, 36, 'Salamine, septembre 480 av. J.-C.', 20, INK, 'middle', 'bold'))
    # Légende.
    lx, ly = 620, 180
    s.append(f'<rect x="{lx-10}" y="{ly-22}" width="270" height="78" rx="6" fill="#FBF7EF" stroke="#B9AD98" opacity="0.95"/>')
    s.append(f'<rect x="{lx}" y="{ly-9}" width="18" height="8" rx="4" fill="{GREC}"/>')
    s.append(label(lx + 28, ly, 'flotte grecque (environ 370)', 13.5, INK, halo=False))
    s.append(f'<rect x="{lx}" y="{ly+15}" width="18" height="8" rx="4" fill="{PERSE}"/>')
    s.append(label(lx + 28, ly + 24, 'flotte perse (bien plus nombreuse)', 13.5, INK, halo=False))
    s.append(label(lx + 250, ly + 46, 'positions approximatives', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append(label(W - 14, H - 12, 'Schéma HistoriAxe', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('egee.svg', carte_egee), ('salamine.svg', schema_salamine)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
