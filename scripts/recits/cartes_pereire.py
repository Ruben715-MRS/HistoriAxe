# Les images du récit « Les frères Pereire » (assets/recits/freres-pereire/*.svg).
#  - empire.svg : les principales affaires des Pereire en France vers 1865, sur le fond de carte de l'app
#    (assets/geo/countries.json, frontières actuelles NON tracées : seules les côtes comptent). Les lignes de chemin de fer
#    sont SIMPLIFIÉES : des segments entre les grandes villes desservies, pas le tracé réel ;
#  - credit-mobilier.svg : un SCHÉMA du mécanisme du Crédit mobilier (épargnants, banque, compagnies financées).
# Usage : python3 scripts/recits/cartes_pereire.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, esc, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'freres-pereire')
RED = '#B3362B'     # les affaires des Pereire
BLUE = '#2F5D9A'    # avec Rothschild (avant la rupture)
GREY = '#8C8279'    # les rivaux
GOLD = '#A87A1E'

CITIES = {
    'Paris': (2.35, 48.86), 'Saint-Germain': (2.09, 48.90), 'Creil': (2.47, 49.26), 'Amiens': (2.30, 49.89),
    'Arras': (2.78, 50.29), 'Douai': (3.08, 50.37), 'Lille': (3.06, 50.63), 'Valenciennes': (3.52, 50.36),
    'Bordeaux': (-0.58, 44.84), 'Agen': (0.62, 44.20), 'Toulouse': (1.44, 43.60), 'Carcassonne': (2.35, 43.21),
    'Narbonne': (3.00, 43.18), 'Béziers': (3.22, 43.34), 'Sète': (3.70, 43.40), 'Arcachon': (-1.17, 44.66),
    'Morcenx': (-0.91, 44.03), 'Dax': (-1.05, 43.71), 'Bayonne': (-1.47, 43.49),
    'Le Havre': (0.11, 49.49), 'Saint-Nazaire': (-2.21, 47.27), 'Marseille': (5.37, 43.30),
    'Dijon': (5.04, 47.32), 'Lyon': (4.83, 45.76), 'Avignon': (4.81, 43.95),
}


def carte_empire():
    lon0, lon1, lat0, lat1 = -5.2, 8.4, 42.3, 51.2
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(box(lon0, lat0, lon1, lat1))
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : les principales affaires des frères Pereire en France vers 1865">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']

    def line(names, col, width, dash=''):
        pts = ' '.join('%.1f,%.1f' % P(*CITIES[n]) for n in names)
        d = f' stroke-dasharray="{dash}"' if dash else ''
        return (f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="{width}" '
                f'stroke-linecap="round" stroke-linejoin="round"{d}/>')

    # Le rival : le PLM (Talabot, Rothschild), en gris.
    s.append(line(['Paris', 'Dijon', 'Lyon', 'Avignon', 'Marseille'], GREY, 3, '7 5'))
    # Le Nord, avec Rothschild.
    s.append(line(['Paris', 'Creil', 'Amiens', 'Arras', 'Douai', 'Lille'], BLUE, 4.5))
    s.append(line(['Douai', 'Valenciennes'], BLUE, 4.5))
    # Les lignes des Pereire.
    s.append(line(['Paris', 'Saint-Germain'], RED, 5))
    s.append(line(['Bordeaux', 'Agen', 'Toulouse', 'Carcassonne', 'Narbonne', 'Béziers', 'Sète'], RED, 5))
    s.append(line(['Bordeaux', 'Morcenx', 'Dax', 'Bayonne'], RED, 5))
    s.append(line(['Bordeaux', 'Arcachon'], RED, 5))

    # Les villes.
    for name, dx, dy, anchor, bold in [
            ('Lille', 10, -6, 'start', True), ('Amiens', -10, 5, 'end', False), ('Valenciennes', 9, 16, 'start', False),
            ('Bordeaux', 10, -8, 'start', True), ('Toulouse', 0, 22, 'middle', True), ('Sète', 9, 16, 'start', False),
            ('Bayonne', -10, 6, 'end', False), ('Dax', 10, 5, 'start', False), ('Narbonne', -8, 20, 'end', False),
            ('Lyon', 10, 5, 'start', False), ('Dijon', 10, 5, 'start', False)]:
        x, y = P(*CITIES[name])
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{INK}" stroke="#fff" stroke-width="1.2"/>')
        s.append(label(x + dx, y + dy, name, 15 if bold else 13, INK, anchor, 'bold' if bold else 'normal'))

    # Paris : le siège de l'empire.
    x, y = P(*CITIES['Paris'])
    s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8" fill="{RED}" stroke="#fff" stroke-width="2"/>')
    s.append(label(x + 14, y + 4, 'Paris', 18, INK, 'start', 'bold'))
    for i, t in enumerate(['Crédit mobilier, hôtels du Louvre', 'et Grand Hôtel, plaine Monceau,', 'ligne de Saint-Germain (1837)']):
        s.append(label(x - 12, y + 26 + i * 15, t, 12.5, INK_SOFT, 'end', 'normal', 'italic'))

    # Les grands chantiers et les ports, avec un losange doré.
    def site(name, lines, dx, dy, anchor):
        x, y = P(*CITIES[name])
        s.append(f'<rect x="{x-6:.1f}" y="{y-6:.1f}" width="12" height="12" transform="rotate(45 {x:.1f} {y:.1f})" '
                 f'fill="{GOLD}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 15, INK, anchor, 'bold'))
        for i, t in enumerate(lines):
            s.append(label(x + dx, y + dy + 16 + i * 15, t, 12.5, INK_SOFT, anchor, 'normal', 'italic'))
    site('Le Havre', ['Transatlantique : New York (1864)'], -12, -22, 'end')
    site('Saint-Nazaire', ['Transatlantique : Antilles (1862),', 'chantiers de Penhoët'], -12, -30, 'end')
    site('Arcachon', ['commune créée en 1857,', 'Ville d’Hiver (1862-1865)'], -12, -28, 'end')
    site('Marseille', ['rue Impériale :', 'le fiasco immobilier'], 10, 22, 'start')

    # Mers et pays voisins.
    for lon, lat, txt in [(-3.6, 45.6, 'océan Atlantique'), (-1.6, 50.1, 'Manche'), (3.9, 42.75, 'Méditerranée')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 15, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    for lon, lat, txt in [(-3.9, 42.55, 'ESPAGNE'), (4.6, 50.95, 'BELGIQUE'), (2.2, 46.6, 'FRANCE')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 15, INK_SOFT, 'middle', 'bold'))
    x, y = P(-1.2, 43.05)
    s.append(label(x, y + 14, 'vers Madrid : Nord de l’Espagne', 12.5, RED, 'middle', 'normal', 'italic'))

    # Légende.
    lx, ly = W - 325, 130
    s.append(f'<rect x="{lx-10}" y="{ly-24}" width="330" height="128" rx="6" fill="#FBF7EF" stroke="#B9AD98" opacity="0.95"/>')
    for i, (col, dash, txt) in enumerate([(RED, '', 'lignes des Pereire (Saint-Germain, Midi)'),
                                          (BLUE, '', 'le Nord, dirigé pour Rothschild (1846)'),
                                          (GREY, '7 5', 'le PLM, aux mains de leurs rivaux')]):
        y = ly + i * 24
        d = f' stroke-dasharray="{dash}"' if dash else ''
        s.append(f'<line x1="{lx}" y1="{y-5}" x2="{lx+34}" y2="{y-5}" stroke="{col}" stroke-width="4.5"{d}/>')
        s.append(label(lx + 44, y, txt, 13.5, INK, halo=False))
    y = ly + 72
    s.append(f'<rect x="{lx+11}" y="{y-11}" width="11" height="11" transform="rotate(45 {lx+16.5} {y-5.5})" fill="{GOLD}"/>')
    s.append(label(lx + 44, y, 'ports, villes et grands chantiers', 13.5, INK, halo=False))
    s.append(label(lx + 310, ly + 96, 'tracés simplifiés', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append(label(W - 14, H - 12, 'Carte HistoriAxe', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def schema_credit():
    W, H = 900, 600
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma : le mécanisme du Crédit mobilier, des épargnants aux grandes compagnies">',
         f'<rect width="{W}" height="{H}" fill="#F2EADB"/>',
         '<defs>'
         f'<marker id="a1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{RED}"/></marker>'
         f'<marker id="a2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{GOLD}"/></marker>'
         f'<marker id="a3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{GREY}"/></marker>'
         '</defs>']

    def boxed(x, y, w, h, title, lines, col, dash=''):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="#FBF7EF" stroke="{col}" stroke-width="2.5"{d}/>',
               f'<text x="{x + w / 2}" y="{y + 28}" font-size="18" font-weight="bold" fill="{col}" text-anchor="middle">{esc(title)}</text>']
        for i, t in enumerate(lines):
            out.append(f'<text x="{x + w / 2}" y="{y + 52 + i * 19}" font-size="14" fill="{INK}" text-anchor="middle">{esc(t)}</text>')
        return '\n'.join(out)

    s.append(label(W / 2, 36, 'Le Crédit mobilier : l’épargne de tous pour les grands travaux', 20, INK, 'middle', 'bold', halo=False))
    s.append(boxed(30, 200, 220, 130, 'Les épargnants', ['rentiers, commerçants,', 'notaires de province…', 'achètent des actions'], INK))
    s.append(boxed(340, 200, 220, 130, 'Crédit mobilier', ['fondé en 1852', 'par les Pereire', 'capital : 60 millions F'], RED))
    comps = [('Chemins de fer', 'Midi, Espagne, Autriche…'), ('Navigation', 'la Transatlantique'),
             ('Immobilier', 'Paris, Marseille'), ('Gaz, omnibus, mines', 'et bien d’autres')]
    for i, (t, sub) in enumerate(comps):
        y = 80 + i * 105
        s.append(f'<rect x="650" y="{y}" width="220" height="80" rx="8" fill="#FBF7EF" stroke="{BLUE}" stroke-width="2"/>')
        s.append(f'<text x="760" y="{y + 32}" font-size="16" font-weight="bold" fill="{BLUE}" text-anchor="middle">{esc(t)}</text>')
        s.append(f'<text x="760" y="{y + 55}" font-size="13.5" fill="{INK_SOFT}" font-style="italic" text-anchor="middle">{esc(sub)}</text>')
        s.append(f'<line x1="560" y1="{255 + (i - 1.5) * 18:.0f}" x2="646" y2="{y + 40}" stroke="{RED}" stroke-width="2.5" marker-end="url(#a1)"/>')
    # Argent : épargnants -> Crédit mobilier ; dividendes en retour.
    s.append(f'<line x1="250" y1="245" x2="336" y2="245" stroke="{RED}" stroke-width="3" marker-end="url(#a1)"/>')
    s.append(label(293, 235, 'capital', 13, RED, 'middle', 'normal', 'italic', halo=False))
    s.append(f'<path d="M 340 300 C 310 330, 280 330, 254 300" fill="none" stroke="{GOLD}" stroke-width="3" marker-end="url(#a2)"/>')
    s.append(label(297, 348, 'dividendes', 13, GOLD, 'middle', 'normal', 'italic', halo=False))
    s.append(label(760, 505, 'le Crédit mobilier achète leurs actions', 13, RED, 'middle', 'normal', 'italic', halo=False))
    s.append(label(760, 521, 'et leurs obligations, et leur prête', 13, RED, 'middle', 'normal', 'italic', halo=False))
    # Le projet refusé.
    s.append(boxed(340, 420, 220, 110, 'Obligations à long terme', ['le projet des Pereire', 'pour la petite épargne :', 'refusé par l’État en 1855'], GREY, '7 5'))
    s.append(f'<line x1="450" y1="420" x2="450" y2="334" stroke="{GREY}" stroke-width="2.5" stroke-dasharray="7 5" marker-end="url(#a3)"/>')
    s.append(boxed(30, 70, 220, 95, 'Banque de France', ['prête en cas de besoin,', 'à ses conditions'], INK_SOFT))
    s.append(f'<line x1="250" y1="130" x2="380" y2="196" stroke="{GREY}" stroke-width="2" marker-end="url(#a3)"/>')
    s.append(label(W - 20, H - 14, 'Schéma HistoriAxe', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('empire.svg', carte_empire), ('credit-mobilier.svg', schema_credit)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
