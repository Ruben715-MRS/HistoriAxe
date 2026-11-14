# Les images du récit « La révolte de Bar Kokhba » (assets/recits/bar-kokhba/*.svg).
#  - orient.svg : la Méditerranée orientale de Trajan et d'Hadrien : les foyers de la révolte de 115-117, le voyage d'Hadrien
#    en 129-130, la Judée de 132-135, sur le fond de carte de l'app (assets/geo/countries.json ; frontières actuelles NON
#    tracées) ;
#  - judee.svg : la Judée et la Galilée pendant et après la révolte : Jérusalem devenue Aelia Capitolina, Betar, l'Hérodion,
#    les grottes du désert de Judée, les villes rabbiniques de la côte et de Galilée. La mer Morte, le lac de Tibériade et le
#    Jourdain sont tracés à la main (tracés simplifiés) ;
#  - monnaie.svg : un DESSIN schématique d'un tétradrachme de la révolte (façade du Temple ; bouquet de Souccot), avec ses
#    inscriptions traduites. Ce n'est pas la photographie d'une pièce.
# Usage : python3 scripts/recits/cartes_bar_kokhba.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'bar-kokhba')
ROME = '#8E2A2A'
JUD = '#2F5D9A'
REV = '#C2702A'
WATER = '#B7CFDB'


def land_in(lon0, lon1, lat0, lat1):
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    return unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(box(lon0, lat0, lon1, lat1))


def dot(x, y, col, r=6):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#fff" stroke-width="1.5"/>'


def carte_orient():
    lon0, lon1, lat0, lat1 = 18.0, 46.5, 27.0, 40.5
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la Méditerranée orientale, la révolte de 115-117, le voyage d’Hadrien et la Judée">',
         f'<defs><marker id="fa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{ROME}"/></marker></defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land_in(lon0, lon1, lat0, lat1), P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # La Judée de la révolte (zone approximative).
    jud = [(34.75, 31.95), (35.25, 32.05), (35.55, 31.8), (35.45, 31.2), (35.0, 31.25), (34.7, 31.6)]
    s.append('<path d="M' + ' L'.join('%.1f %.1f' % P(*c) for c in jud) + f'Z" fill="{JUD}" fill-opacity="0.35" stroke="{JUD}" stroke-width="1.5"/>')
    # Le voyage d'Hadrien, 129-130 : Antioche, Gerasa, Jérusalem, Péluse, Alexandrie.
    route = [(36.16, 36.20), (35.9, 34.6), (35.89, 32.28), (35.23, 31.78), (32.55, 31.05), (29.92, 31.20)]
    s.append('<path d="M' + ' L'.join('%.1f %.1f' % P(*c) for c in route) + f'" fill="none" stroke="{ROME}" stroke-width="2.5" stroke-dasharray="8 5" marker-end="url(#fa)"/>')
    # Julius Severus, rappelé de Bretagne.
    a, b = P(18.6, 35.2), P(23.5, 34.4)
    s.append(f'<path d="M{a[0]:.1f} {a[1]:.1f} L{b[0]:.1f} {b[1]:.1f}" stroke="{ROME}" stroke-width="2.5" marker-end="url(#fa)"/>')
    s.append(label(a[0] + 4, a[1] - 26, 'Julius Severus,', 14, ROME, 'start', 'bold'))
    s.append(label(a[0] + 4, a[1] - 10, 'rappelé de Bretagne', 13, ROME, 'start', 'normal', 'italic'))
    places = [
        (21.86, 32.82, 'Cyrène', '115-117', 0, 26, 'middle', REV, 7),
        (29.92, 31.20, 'Alexandrie', '115-117', -10, 24, 'end', REV, 7),
        (33.90, 35.18, 'Salamine', '115-117', -10, -8, 'end', REV, 7),
        (41.22, 37.07, 'Nisibe', '116-117', 10, -8, 'start', REV, 6),
        (38.79, 37.15, 'Édesse', '116-117', -10, -10, 'end', REV, 6),
        (44.58, 33.09, 'Ctésiphon', 'prise par Trajan, 116', -10, 24, 'end', ROME, 6),
        (36.16, 36.20, 'Antioche', '', 10, -6, 'start', ROME, 5),
        (35.89, 32.28, 'Gerasa', 'Hadrien, hiver 129-130', 10, 4, 'start', ROME, 5),
        (35.23, 31.78, 'Jérusalem', '→ Aelia Capitolina', 12, 20, 'start', JUD, 7),
        (23.73, 37.98, 'Athènes', 'ville chère à Hadrien', 10, -8, 'start', ROME, 5),
    ]
    for lon, lat, name, sub, dx, dy, anchor, col, r in places:
        x, y = P(lon, lat)
        s.append(dot(x, y, col, r))
        s.append(label(x + dx, y + dy, name, 16, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 17, sub, 13, INK_SOFT, anchor, 'normal', 'italic'))
    for lon, lat, txt, col in [(29.0, 28.6, 'ÉGYPTE', INK_SOFT), (22.5, 30.6, 'CYRÉNAÏQUE', INK_SOFT), (33.2, 34.5, 'CHYPRE', INK_SOFT),
                               (42.4, 35.4, 'MÉSOPOTAMIE', INK_SOFT), (37.4, 29.6, 'ARABIE', INK_SOFT), (36.6, 33.6, 'SYRIE', INK_SOFT),
                               (32.0, 38.8, 'ASIE MINEURE', INK_SOFT), (26.0, 34.3, 'Méditerranée', '#4F7385')]:
        x, y = P(lon, lat)
        it = 'italic' if txt == 'Méditerranée' else 'normal'
        s.append(label(x, y, txt, 16, col, 'middle', 'bold' if it == 'normal' else 'normal', it, halo=txt != 'Méditerranée'))
    x, y = P(35.1, 30.75)
    s.append(label(x, y + 8, 'JUDÉE', 15, JUD, 'middle', 'bold'))
    s.append(label(x, y + 24, '132-135', 13, JUD, 'middle', 'normal', 'italic'))
    lx, ly = 14, H - 96
    s.append(f'<rect x="{lx}" y="{ly}" width="300" height="84" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(dot(lx + 26, ly + 20, REV, 6))
    s.append(label(lx + 44, ly + 25, 'révolte des Juifs de la diaspora', 14, INK, halo=False))
    s.append(f'<line x1="{lx+12}" y1="{ly+44}" x2="{lx+42}" y2="{ly+44}" stroke="{ROME}" stroke-width="2.5" stroke-dasharray="8 5"/>')
    s.append(label(lx + 52, ly + 49, 'le voyage d’Hadrien, 129-130', 14, INK, halo=False))
    s.append(f'<rect x="{lx+14}" y="{ly+60}" width="26" height="14" fill="{JUD}" fill-opacity="0.35" stroke="{JUD}"/>')
    s.append(label(lx + 52, ly + 72, 'la révolte de Bar Kokhba', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def carte_judee():
    lon0, lon1, lat0, lat1 = 34.25, 35.95, 31.1, 33.0
    P = Proj(lon0, lon1, lat0, lat1, 640)
    W, H = P.w, P.h
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la Judée et la Galilée au IIe siècle">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land_in(lon0, lon1, lat0, lat1), P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']

    def poly(pts, fill, stroke='none', op=1):
        return '<path d="M' + ' L'.join('%.1f %.1f' % P(*c) for c in pts) + f'Z" fill="{fill}" fill-opacity="{op}" stroke="{stroke}"/>'
    # Le territoire tenu par les rebelles : surtout la Judée au sud de Jérusalem (zone approximative).
    s.append(poly([(34.85, 31.85), (35.15, 31.9), (35.35, 31.85), (35.42, 31.55), (35.38, 31.3), (35.0, 31.3), (34.8, 31.55)],
                  '#9DB7DA', JUD, 0.45))
    # Le Jourdain, le lac de Tibériade, la mer Morte (tracés simplifiés).
    jordan = [(35.57, 32.71), (35.56, 32.6), (35.58, 32.45), (35.55, 32.3), (35.57, 32.15), (35.53, 32.0), (35.55, 31.9), (35.54, 31.77)]
    s.append('<path d="M' + ' L'.join('%.1f %.1f' % P(*c) for c in jordan) + f'" fill="none" stroke="{WATER}" stroke-width="3"/>')
    s.append(poly([(35.55, 32.89), (35.62, 32.88), (35.65, 32.80), (35.62, 32.71), (35.57, 32.70), (35.52, 32.80)], WATER))
    s.append(poly([(35.47, 31.77), (35.56, 31.75), (35.59, 31.5), (35.56, 31.3), (35.50, 31.12), (35.42, 31.1), (35.39, 31.25),
                   (35.395, 31.45), (35.44, 31.65)], WATER))
    x, y = P(35.5, 31.42)
    s.append(label(x, y, 'mer', 13, '#3F6475', 'middle', 'normal', 'italic', halo=False))
    s.append(label(x, y + 15, 'Morte', 13, '#3F6475', 'middle', 'normal', 'italic', halo=False))
    x, y = P(35.6, 32.12)
    s.append(label(x + 6, y, 'Jourdain', 13, '#3F6475', 'start', 'normal', 'italic'))
    places = [
        (35.23, 31.78, 'Jérusalem', 'Aelia Capitolina', 10, -8, 'start', ROME, 7),
        (35.136, 31.73, 'Betar', 'dernier bastion, 135', -10, 4, 'end', JUD, 7),
        (35.24, 31.666, 'Hérodion', '', -10, 8, 'end', JUD, 5),
        (35.34, 31.63, 'Wadi Murabba’at', '', 10, -2, 'start', JUD, 5),
        (35.385, 31.46, 'Ein Gedi', '', 10, 2, 'start', JUD, 5),
        (35.36, 31.40, 'Nahal Hever', 'grotte des Lettres', -10, 6, 'end', JUD, 6),
        (35.354, 31.316, 'Massada', '73 ou 74', -10, 6, 'end', INK_SOFT, 5),
        (34.89, 32.50, 'Césarée', 'capitale romaine', -10, 4, 'end', ROME, 6),
        (34.74, 31.88, 'Yavné', '', -10, 4, 'end', INK, 5),
        (34.89, 31.95, 'Lod', '', 10, 4, 'start', INK, 5),
        (34.83, 32.08, 'Bnei Brak', 'école de Rabbi Akiva', -10, -4, 'end', INK, 5),
        (35.18, 32.58, 'Legio', 'camp de la VIe légion', -10, 4, 'end', ROME, 5),
        (35.50, 32.42, 'Tel Shalem', 'statue d’Hadrien', 10, 4, 'start', ROME, 5),
        (35.11, 32.79, 'Usha', '', -10, 4, 'end', INK, 5),
        (35.28, 32.75, 'Tsippori', 'la Mishna, vers 200', 0, 24, 'middle', INK, 5),
        (35.535, 32.79, 'Tibériade', '', -10, -10, 'end', INK, 5),
    ]
    for lon, lat, name, sub, dx, dy, anchor, col, r in places:
        x, y = P(lon, lat)
        s.append(dot(x, y, col, r))
        s.append(label(x + dx, y + dy, name, 15, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 16, sub, 12, INK_SOFT, anchor, 'normal', 'italic'))
    for lon, lat, txt in [(35.35, 32.95, 'GALILÉE'), (35.1, 32.25, 'SAMARIE'), (35.05, 31.42, 'JUDÉE')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 16, JUD if txt == 'JUDÉE' else INK_SOFT, 'middle', 'bold'))
    x, y = P(34.45, 32.3)
    s.append(label(x, y, 'Méditerranée', 15, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    lx, ly = 14, H - 92
    s.append(f'<rect x="{lx}" y="{ly}" width="248" height="80" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(f'<rect x="{lx+12}" y="{ly+12}" width="26" height="14" fill="#9DB7DA" fill-opacity="0.45" stroke="{JUD}"/>')
    s.append(label(lx + 48, ly + 24, 'cœur de la révolte', 14, INK, halo=False))
    s.append(dot(lx + 25, ly + 44, ROME, 6))
    s.append(label(lx + 48, ly + 49, 'lieux romains', 14, INK, halo=False))
    s.append(dot(lx + 25, ly + 66, INK, 5))
    s.append(label(lx + 48, ly + 71, 'centres rabbiniques', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def monnaie():
    W, H = 900, 520
    GOLD = '#B9B6AE'
    EDGE = '#8C8A84'
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Dessin schématique d’un tétradrachme de la révolte de Bar Kokhba, avers et revers">',
         f'<rect width="{W}" height="{H}" fill="#F2EADB"/>']

    def disc(cx, cy):
        return (f'<circle cx="{cx}" cy="{cy}" r="170" fill="{GOLD}" stroke="{EDGE}" stroke-width="4"/>'
                f'<circle cx="{cx}" cy="{cy}" r="150" fill="none" stroke="{EDGE}" stroke-width="1.5" stroke-dasharray="2 5"/>')
    # Avers : la façade du Temple, quatre colonnes, l'arche (ou la table) au centre, une étoile au-dessus.
    cx, cy = 230, 250
    s.append(disc(cx, cy))
    s.append(f'<rect x="{cx-95}" y="{cy+70}" width="190" height="12" fill="#6F6B63"/>')
    s.append(f'<rect x="{cx-95}" y="{cy-70}" width="190" height="10" fill="#6F6B63"/>')
    for dx in (-85, -55, 45, 75):
        s.append(f'<rect x="{cx+dx}" y="{cy-60}" width="10" height="130" fill="#6F6B63"/>')
    s.append(f'<rect x="{cx-28}" y="{cy-20}" width="56" height="44" rx="5" fill="none" stroke="#6F6B63" stroke-width="4"/>')
    s.append(f'<path d="M{cx-28} {cy-6} Q {cx} {cy-26} {cx+28} {cy-6}" fill="none" stroke="#6F6B63" stroke-width="3"/>')
    st = ' '.join('%.1f %.1f' % (cx + (14 if i % 2 == 0 else 6) * __import__('math').sin(i * 3.14159 / 5),
                                 cy - 100 - (14 if i % 2 == 0 else 6) * __import__('math').cos(i * 3.14159 / 5)) for i in range(10))
    s.append(f'<polygon points="{st}" fill="#6F6B63"/>')
    s.append(label(cx, cy + 118, '« Shimon »', 18, '#3A3833', 'middle', 'bold', 'italic', halo=False))
    # Revers : le loulav (branche de palmier, avec myrte et saule) et le cédrat.
    cx2 = 670
    s.append(disc(cx2, cy))
    s.append(f'<path d="M{cx2-10} {cy+80} L{cx2-10} {cy-80}" stroke="#6F6B63" stroke-width="10" stroke-linecap="round"/>')
    for i in range(6):
        y = cy - 70 + i * 22
        s.append(f'<path d="M{cx2-10} {y+10} Q {cx2-40} {y} {cx2-44} {y-14}" fill="none" stroke="#6F6B63" stroke-width="4"/>')
        s.append(f'<path d="M{cx2-10} {y+10} Q {cx2+20} {y} {cx2+24} {y-14}" fill="none" stroke="#6F6B63" stroke-width="4"/>')
    s.append(f'<ellipse cx="{cx2+52}" cy="{cy+40}" rx="22" ry="30" fill="none" stroke="#6F6B63" stroke-width="5"/>')
    s.append(label(cx2, cy + 118, '« An 2 de la liberté d’Israël »', 15, '#3A3833', 'middle', 'bold', 'italic', halo=False))
    s.append(label(230, 470, 'Avers : la façade du Temple détruit', 17, INK, 'middle', 'bold', halo=False))
    s.append(label(230, 492, 'et, sur certaines pièces, une étoile', 14, INK_SOFT, 'middle', 'normal', 'italic', halo=False))
    s.append(label(670, 470, 'Revers : le bouquet de la fête de Souccot', 17, INK, 'middle', 'bold', halo=False))
    s.append(label(670, 492, 'la palme (loulav) et le cédrat (étrog)', 14, INK_SOFT, 'middle', 'normal', 'italic', halo=False))
    s.append(label(W / 2, 40, 'Dessin schématique : les inscriptions sont en hébreu ancien sur les vraies pièces', 14, INK_SOFT,
                   'middle', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('orient.svg', carte_orient), ('judee.svg', carte_judee), ('monnaie.svg', monnaie)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
