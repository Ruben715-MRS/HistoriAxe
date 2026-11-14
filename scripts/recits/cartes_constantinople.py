# Les deux cartes du récit « La chute de Constantinople » (assets/recits/constantinople-1453/*.svg).
#  - etau.svg : l'avancée ottomane autour de Constantinople (1326-1453), dessinée sur le fond de carte de l'app
#    (assets/geo/countries.json, frontières actuelles NON tracées : seules les côtes comptent) ;
#  - siege.svg : la ville pendant le siège de 1453, un SCHÉMA tracé à la main d'après des coordonnées approximatives
#    (le fond de carte est trop grossier à l'échelle d'une ville).
# Usage : python3 scripts/recits/cartes_constantinople.py  (dépend de shapely : pip install shapely)
# Les SVG sont commités ; ce script ne sert qu'à les refaire. Ils sont affichés en <img> : leurs couleurs ne suivent pas
# le thème sombre, d'où leur propre fond « papier ».
import json, math, os
from shapely.geometry import shape, box, Polygon
from shapely.ops import unary_union

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'assets', 'recits', 'constantinople-1453')

SEA = '#D9E6EC'
LAND = '#F2EADB'
INK = '#2B2420'
INK_SOFT = '#6B5F55'
BYZ = '#7A2E5C'      # pourpre byzantin
OTT = '#B3362B'      # rouge ottoman
FONT = "Georgia, 'Times New Roman', serif"


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;')


class Proj:
    def __init__(self, lon0, lon1, lat0, lat1, width):
        self.lon0, self.lat1 = lon0, lat1
        self.k = width / ((lon1 - lon0) * math.cos(math.radians((lat0 + lat1) / 2)))
        self.c = math.cos(math.radians((lat0 + lat1) / 2))
        self.w = width
        self.h = (lat1 - lat0) * self.k

    def __call__(self, lon, lat):
        return ((lon - self.lon0) * self.c * self.k, (self.lat1 - lat) * self.k)


def path_of(geom, proj):
    polys = [geom] if geom.geom_type == 'Polygon' else list(geom.geoms)
    out = []
    for p in polys:
        for ring in [p.exterior] + list(p.interiors):
            pts = [proj(x, y) for x, y in ring.coords]
            out.append('M' + ' L'.join('%.1f %.1f' % q for q in pts) + 'Z')
    return ' '.join(out)


def label(x, y, text, size=15, color=INK, anchor='start', weight='normal', style='normal', halo=True):
    h = f' stroke="{LAND}" stroke-width="4" paint-order="stroke" stroke-linejoin="round"' if halo else ''
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{color}" text-anchor="{anchor}" '
            f'font-weight="{weight}" font-style="{style}"{h}>{esc(text)}</text>')


# --------------------------------------------------------------------------------------------------------------
# 1. L'étau
def carte_etau():
    lon0, lon1, lat0, lat1 = 19.0, 34.0, 36.2, 46.2
    P = Proj(lon0, lon1, lat0, lat1, 900)
    frame = box(lon0, lat0, lon1, lat1)
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    # Les pays fusionnés, sans les fentes laissées par leurs frontières (dilatation puis érosion).
    land = unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(frame)
    # La Morée byzantine : le Péloponnèse, isolé de la Grèce continentale au niveau de l'isthme de Corinthe.
    grc = unary_union([shape(f['geometry']).buffer(0) for f in feats if f['properties']['id'] == 'GRC'])
    moree_box = Polygon([(21.0, 36.3), (23.6, 36.3), (23.6, 37.75), (23.0, 37.92), (22.85, 38.0), (21.0, 38.4)])
    moree = grc.intersection(moree_box)
    moree = unary_union([g for g in (moree.geoms if hasattr(moree, 'geoms') else [moree]) if g.area > 0.05])
    # Venise tient encore en 1450 plusieurs places de la Morée : on les retire de la zone byzantine (cercles d'environ 20 km).
    VENISE = [(21.96, 36.80, 'Coron'), (21.71, 36.82, 'Modon'), (22.80, 37.57, 'Nauplie'), (22.73, 37.63, 'Argos')]
    from shapely.geometry import Point
    moree = moree.difference(unary_union([Point(lon, lat).buffer(0.2) for lon, lat, _ in VENISE]))

    W, H = P.w, P.h
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : l’avancée ottomane autour de Constantinople, 1326-1453">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>',
         f'<path d="{path_of(moree, P)}" fill="{BYZ}" fill-opacity="0.35" stroke="{BYZ}" stroke-width="1.2"/>']

    def pt(lon, lat):
        return P(lon, lat)

    # Les mers.
    for lon, lat, txt in [(31.0, 43.3, 'MER NOIRE'), (24.9, 38.9, 'MER ÉGÉE'), (20.6, 37.6, 'MER IONIENNE')]:
        x, y = pt(lon, lat)
        s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="15" fill="#5E7F8F" letter-spacing="3" font-style="italic" text-anchor="middle">{txt}</text>')

    # Les étapes de l'avancée ottomane : (lon, lat, nom, année, décalage de l'étiquette).
    steps = [
        (29.06, 40.19, 'Brousse', '1326', (8, 18)),
        (26.67, 40.41, 'Gallipoli', '1354', (-10, 20, 'end')),
        (26.56, 41.68, 'Andrinople', 'v. 1369', (-10, -8, 'end')),  # date discutée (1361-1371) ; 1369, comme dans data/fr.json (ott4)
        (21.10, 42.65, 'Kosovo', '1389', (10, 5)),
        (24.90, 43.70, 'Nicopolis', '1396', (10, -6)),
        (22.94, 40.64, 'Thessalonique', '1430', (-10, -10, 'end')),
        (27.91, 43.21, 'Varna', '1444', (10, 5)),
    ]
    for lon, lat, name, year, off in steps:
        x, y = pt(lon, lat)
        anchor = off[2] if len(off) > 2 else 'start'
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{OTT}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + off[0], y + off[1], name, 15, INK, anchor, 'bold'))
        s.append(label(x + off[0], y + off[1] + 16, year, 13, OTT, anchor))
    # Les places vénitiennes de Morée.
    for lon, lat, name in VENISE:
        x, y = pt(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.5" fill="#2F6D8F" stroke="#fff" stroke-width="1"/>')
    x, y = pt(23.05, 37.25)
    s.append(label(x + 6, y + 4, 'places vénitiennes', 12, '#2F6D8F', 'start', 'normal', 'italic'))
    # Ankara : la défaite ottomane face à Tamerlan (cercle vide).
    x, y = pt(32.85, 39.93)
    s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#fff" stroke="{OTT}" stroke-width="2.5"/>')
    s.append(label(x - 10, y + 20, 'Ankara', 15, INK, 'end', 'bold'))
    s.append(label(x - 10, y + 36, '1402', 13, OTT, 'end'))
    # Constantinople et Mistra : ce qui reste de l'empire.
    for lon, lat, name, sub, off in [(28.97, 41.01, 'Constantinople', 'byzantine jusqu’en 1453', (10, -14)),
                                      (22.37, 37.07, 'Mistra', 'Morée byzantine', (10, 26))]:
        x, y = pt(lon, lat)
        s.append(f'<rect x="{x-6:.1f}" y="{y-6:.1f}" width="12" height="12" fill="{BYZ}" stroke="#fff" stroke-width="1.5" transform="rotate(45 {x:.1f} {y:.1f})"/>')
        s.append(label(x + off[0], y + off[1], name, 17, BYZ, 'start', 'bold'))
        s.append(label(x + off[0], y + off[1] + 17, sub, 13, BYZ, 'start', 'normal', 'italic'))
    # Trébizonde, hors cadre à l'est.
    x, y = pt(34.0, 41.25)
    s.append(f'<path d="M{x-70:.1f} {y:.1f} L{x-12:.1f} {y:.1f}" stroke="{BYZ}" stroke-width="2" marker-end="url(#fl)"/>')
    s.append(label(x - 74, y - 8, 'vers Trébizonde', 13, BYZ, 'end', 'normal', 'italic'))
    s.insert(1, f'<defs><marker id="fl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{BYZ}"/></marker></defs>')

    # Légende.
    lx, ly = 18, 18
    s.append(f'<rect x="{lx}" y="{ly}" width="330" height="126" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(f'<circle cx="{lx+18}" cy="{ly+22}" r="5" fill="{OTT}"/>')
    s.append(label(lx + 32, ly + 27, 'conquête ou victoire ottomane', 14, INK, halo=False))
    s.append(f'<rect x="{lx+12}" y="{ly+44}" width="12" height="12" fill="{BYZ}" transform="rotate(45 {lx+18} {ly+50})"/>')
    s.append(label(lx + 32, ly + 55, 'possessions byzantines en 1450', 14, INK, halo=False))
    s.append(f'<circle cx="{lx+18}" cy="{ly+104}" r="4" fill="#2F6D8F"/>')
    s.append(label(lx + 32, ly + 109, 'places tenues par Venise', 14, INK, halo=False))
    s.append(f'<circle cx="{lx+18}" cy="{ly+78}" r="5" fill="#fff" stroke="{OTT}" stroke-width="2.5"/>')
    s.append(label(lx + 32, ly + 83, 'défaite ottomane (face à Tamerlan)', 14, INK, halo=False))
    s.append('</svg>')
    return '\n'.join(s)


# --------------------------------------------------------------------------------------------------------------
# 2. Le siège (schéma)
def carte_siege():
    P = Proj(28.885, 29.085, 40.978, 41.098, 900)
    W, H = P.w, P.h
    # Rive nord de la Corne d'Or (Karaköy, Azapkapı, Kasımpaşa, Hasköy, Sütlüce), puis rive sud (Eyüp, Ayvansaray, Balat,
    # Fener, Unkapanı, Eminönü) : un bras de mer de 300 à 700 m de large.
    north_shore = [(28.975, 41.0222), (28.966, 41.0262), (28.9625, 41.0350), (28.952, 41.0420), (28.944, 41.0500), (28.941, 41.0620)]
    south_shore = [(28.9365, 41.0620), (28.934, 41.0500), (28.942, 41.0450), (28.947, 41.0390), (28.950, 41.0340),
                   (28.957, 41.0255), (28.965, 41.0205), (28.972, 41.0170)]
    city_coast = [(28.982, 41.0165), (28.9865, 41.0135), (28.983, 41.0065), (28.976, 41.003), (28.963, 41.0005), (28.948, 40.998),
                  (28.935, 40.9965), (28.9227, 40.9935)]
    europe = Polygon([(28.80, 41.20), (29.07, 41.20), (29.060, 41.098), (29.056, 41.085), (29.048, 41.072), (29.040, 41.062),
                      (29.027, 41.048), (29.007, 41.042), (29.000, 41.039), (28.993, 41.034), (28.983, 41.027)]
                     + north_shore + south_shore + city_coast + [(28.905, 40.9905), (28.80, 40.985)])
    asie = Polygon([(29.20, 41.20), (29.082, 41.098), (29.068, 41.086), (29.066, 41.075), (29.058, 41.062),
                    (29.045, 41.048), (29.030, 41.036), (29.016, 41.027), (29.0105, 41.016), (29.012, 41.004),
                    (29.020, 40.993), (29.028, 40.980), (29.20, 40.95)])
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma du siège de Constantinople, avril-mai 1453">',
         f'<defs><marker id="fr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{OTT}"/></marker>'
         f'<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="{BYZ}" stroke-width="1.2" stroke-opacity="0.35"/></pattern></defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(europe.intersection(box(28.8, 40.9, 29.2, 41.2)), P)}" fill="{LAND}" stroke="#B9AD98"/>',
         f'<path d="{path_of(asie, P)}" fill="{LAND}" stroke="#B9AD98"/>']

    # La ville : entre la muraille terrestre et la mer, hachurée.
    land_wall = [(28.9227, 40.9935), (28.9173, 41.0056), (28.9195, 41.0110), (28.9215, 41.0180), (28.9280, 41.0240),
                 (28.9335, 41.0293), (28.9370, 41.0360), (28.9395, 41.0410), (28.942, 41.0450)]
    sea_wall = [(28.942, 41.0450)] + south_shore[3:] + city_coast
    ville = Polygon(sea_wall + land_wall[1:-1])  # la mer d'Ayvansaray à la Porte d'Or, puis la muraille terrestre
    s.append(f'<path d="{path_of(ville, P)}" fill="url(#hatch)"/>')
    # Murailles maritimes (fines) et terrestres (triples : un trait épais doublé).
    s.append('<polyline points="' + ' '.join('%.1f,%.1f' % P(*c) for c in sea_wall) + f'" fill="none" stroke="{BYZ}" stroke-width="2.5"/>')
    pts = ' '.join('%.1f,%.1f' % P(*c) for c in land_wall)
    s.append(f'<polyline points="{pts}" fill="none" stroke="{BYZ}" stroke-width="7" stroke-linejoin="round"/>')
    s.append(f'<polyline points="{pts}" fill="none" stroke="{LAND}" stroke-width="2" stroke-dasharray="6 5"/>')

    # Galata (génoise, neutre).
    galata = Polygon([(28.9665, 41.0262), (28.975, 41.0224), (28.982, 41.0262), (28.977, 41.0300), (28.9695, 41.0298)])
    s.append(f'<path d="{path_of(galata, P)}" fill="#E9D9A6" stroke="#A8893A" stroke-width="1.5"/>')

    # La chaîne.
    a, b = P(28.9790, 41.0168), P(28.9770, 41.0224)
    s.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{INK}" stroke-width="3.5" stroke-dasharray="2 3"/>')

    # Les navires par voie de terre : des Colonnes doubles au vallon des Sources.
    route = [(28.9975, 41.0395), (28.9900, 41.0420), (28.9800, 41.0420), (28.9700, 41.0390), (28.9600, 41.0320)]
    d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in route)
    s.append(f'<path d="{d}" fill="none" stroke="{OTT}" stroke-width="3.5" stroke-dasharray="9 6" marker-end="url(#fr)"/>')

    # Le camp ottoman devant la muraille, la tente du sultan face à la porte Saint-Romain.
    for lat in [40.997, 41.006, 41.015, 41.024, 41.033]:
        x, y = P(28.9045 + (lat - 40.997) * 0.25, lat)
        s.append(f'<path d="M{x-7:.1f} {y+6:.1f} L{x:.1f} {y-7:.1f} L{x+7:.1f} {y+6:.1f}Z" fill="{OTT}" fill-opacity="0.85"/>')
    x, y = P(28.9105, 41.0190)
    s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="{OTT}" stroke="#fff" stroke-width="1.5"/>')
    # Le bombardement.
    for tgt in [(28.9200, 41.0125), (28.9215, 41.0180), (28.9262, 41.0225)]:
        a = P(28.9125, tgt[1] - 0.001)
        b = P(*tgt)
        s.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]-6:.1f}" y2="{b[1]:.1f}" stroke="{OTT}" stroke-width="2" marker-end="url(#fr)"/>')

    # La flotte ottomane aux Colonnes doubles ; Rumeli Hisarı et Anadolu Hisarı.
    def ship(lon, lat, color):
        x, y = P(lon, lat)
        return f'<path d="M{x-8:.1f} {y:.1f} L{x+8:.1f} {y:.1f} L{x+5:.1f} {y+5:.1f} L{x-5:.1f} {y+5:.1f}Z M{x:.1f} {y:.1f} L{x:.1f} {y-9:.1f} L{x+6:.1f} {y-3:.1f}Z" fill="{color}"/>'
    for lon, lat in [(29.004, 41.0365), (29.010, 41.0395), (29.0075, 41.033)]:
        s.append(ship(lon, lat, OTT))
    for lon, lat in [(28.9555, 41.0330), (28.9625, 41.0262)]:
        s.append(ship(lon, lat, BYZ))
    for lon, lat in [(29.0565, 41.0845), (29.0665, 41.0820)]:
        x, y = P(lon, lat)
        s.append(f'<rect x="{x-6:.1f}" y="{y-6:.1f}" width="12" height="12" fill="{OTT}" stroke="#fff" stroke-width="1.5"/>')
    # 20 avril : le combat naval.
    x, y = P(28.9935, 41.0105)
    s.append(f'<path d="M{x:.1f} {y-11:.1f} L{x+3:.1f} {y-3:.1f} L{x+11:.1f} {y-3:.1f} L{x+5:.1f} {y+2:.1f} L{x+7:.1f} {y+10:.1f} L{x:.1f} {y+5:.1f} L{x-7:.1f} {y+10:.1f} L{x-5:.1f} {y+2:.1f} L{x-11:.1f} {y-3:.1f} L{x-3:.1f} {y-3:.1f}Z" fill="#D9A21B" stroke="{INK}" stroke-width="0.8"/>')

    # Repères dans la ville.
    for lon, lat in [(28.980, 41.0085), (28.9395, 41.0410)]:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{INK}"/>')
    for lon, lat in [(28.9215, 41.0180), (28.9335, 41.0293), (28.9227, 40.9935), (28.9370, 41.0360)]:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4.5" fill="{LAND}" stroke="{INK}" stroke-width="1.8"/>')

    L = []
    def at(lon, lat, dx, dy, *a, **k):
        x, y = P(lon, lat)
        L.append(label(x + dx, y + dy, *a, **k))
    at(28.995, 40.991, 0, 0, 'MER DE MARMARA', 17, '#5E7F8F', 'middle', 'normal', 'italic', halo=False)
    at(29.033, 41.058, 0, 0, 'BOSPHORE', 16, '#5E7F8F', 'middle', 'normal', 'italic', halo=False)
    at(28.9440, 41.0560, 10, 0, 'Corne d’Or', 15, '#3F6475', 'start', 'normal', 'italic')
    at(28.958, 41.0105, 0, 0, 'CONSTANTINOPLE', 18, BYZ, 'middle', 'bold')
    at(28.980, 41.0085, 8, 16, 'Sainte-Sophie', 13, INK, 'start')
    at(28.9395, 41.0410, -9, 4, 'Blachernes', 13, INK, 'end')
    at(28.9370, 41.0360, -9, 5, 'Kerkoporta ?', 12, INK_SOFT, 'end', 'normal', 'italic')
    at(28.9335, 41.0293, 9, 6, 'porte de Charisios', 13, INK, 'start')
    at(28.9215, 41.0180, 9, 8, 'porte Saint-Romain', 13, INK, 'start', 'bold')
    at(28.9255, 41.0215, 9, 4, 'vallée du Lycus', 12, INK_SOFT, 'start', 'normal', 'italic')
    at(28.9227, 40.9935, 6, 18, 'Porte d’Or', 13, INK, 'start')
    at(28.9055, 41.0410, 0, 0, 'camp ottoman', 15, OTT, 'middle', 'bold')
    at(28.9105, 41.0190, -9, 4, 'tente', 12, OTT, 'end')
    at(28.9105, 41.0190, -9, 18, 'du sultan', 12, OTT, 'end')
    at(28.9750, 41.0262, 0, 0, 'Galata', 14, '#7A5E14', 'middle', 'bold')
    at(28.9750, 41.0262, 0, 14, '(génoise)', 11, '#7A5E14', 'middle', 'normal', 'italic')
    at(28.9780, 41.0196, 10, 4, 'la chaîne', 13, INK, 'start', 'bold')
    at(28.9840, 41.0470, 0, 0, 'navires tirés par voie de terre (22 avril)', 13, OTT, 'middle', 'bold')
    at(29.0075, 41.0365, 14, 4, 'flotte ottomane', 13, OTT, 'start', 'bold')
    at(29.0075, 41.0365, 14, 19, '(Colonnes doubles)', 12, OTT, 'start', 'normal', 'italic')
    at(28.9935, 41.0105, 14, 5, '20 avril : combat naval', 12, INK, 'start')
    at(29.0565, 41.0845, -10, 4, 'Rumeli Hisarı', 13, OTT, 'end', 'bold')
    at(29.0665, 41.0820, 0, 24, 'Anadolu Hisarı', 12, OTT, 'middle')
    at(28.9555, 41.0330, 12, 6, 'flotte byzantine', 12, BYZ, 'start', 'normal', 'italic')
    at(28.990, 41.075, 0, 0, 'EUROPE', 15, INK_SOFT, 'middle', 'normal', 'normal', halo=False)
    at(29.055, 41.010, 0, 0, 'ASIE', 15, INK_SOFT, 'middle', 'normal', 'normal', halo=False)
    s += L
    # Échelle (1 km) et mention.
    a, b = P(28.890, 40.982), P(28.890 + 1 / (111.32 * math.cos(math.radians(41.04))), 40.982)
    s.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{INK}" stroke-width="2"/>')
    s.append(label(a[0], a[1] - 6, '1 km', 12, INK, halo=False))
    s.append(label(W - 10, H - 10, 'Schéma : tracés approximatifs', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('etau.svg', carte_etau), ('siege.svg', carte_siege)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
