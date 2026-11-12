# Les deux cartes du récit « La Peste noire » (assets/recits/peste-noire/*.svg), sur le fond de carte de l'app
# (assets/geo/countries.json, frontières actuelles NON tracées : seules les côtes comptent).
#  - routes.svg : de l'Asie centrale à la mer Noire, les routes de l'empire mongol par où la peste a voyagé (vers 1338-1346) ;
#  - progression.svg : l'arrivée de l'épidémie dans les principales villes d'Europe et de Méditerranée, 1346-1353. Dates
#    approximatives, d'après les chroniques ; elles varient d'une source à l'autre.
# Usage : python3 scripts/recits/cartes_peste.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'peste-noire')
COLORS = {1346: '#3B0A0A', 1347: '#7A1212', 1348: '#B3362B', 1349: '#E07A2E', 1350: '#E8B23A', 1351: '#D9C46A'}


def land_in(frame):
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    return unary_union([shape(f['geometry']).buffer(0.02) for f in feats]).buffer(-0.02).intersection(frame)


def carte_routes():
    lon0, lon1, lat0, lat1 = 24.0, 82.0, 33.0, 56.0
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : de l’Asie centrale à la mer Noire, le chemin de la peste, vers 1338-1347">',
         f'<defs><marker id="fp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#7A1212"/></marker></defs>',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land_in(box(lon0, lat0, lon1, lat1)), P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # La route : du lac Issyk-Koul à Caffa, par les villes de la Horde d'Or, puis par mer vers Constantinople.
    route = [(76.5, 42.6), (71.4, 42.9), (66.96, 39.65), (60.6, 41.55), (51.9, 47.1), (47.9, 46.35), (45.3, 47.6),
             (39.4, 47.1), (35.38, 45.03)]
    d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in route)
    s.append(f'<path d="{d}" fill="none" stroke="#7A1212" stroke-width="3.5" stroke-dasharray="10 6" marker-end="url(#fp)"/>')
    sea = [(35.38, 45.03), (33.0, 43.6), (29.5, 41.6), (28.98, 41.01)]
    d = 'M' + ' L'.join('%.1f %.1f' % P(*c) for c in sea)
    s.append(f'<path d="{d}" fill="none" stroke="#7A1212" stroke-width="2.5" stroke-dasharray="3 5" marker-end="url(#fp)"/>')
    places = [(76.5, 42.6, 'lac Issyk-Koul', 'tombes de 1338-1339', 0, 26, 'middle'),
              (66.96, 39.65, 'Samarcande', '', 0, 24, 'middle'),
              (60.6, 41.55, 'Ourguentch', '', 0, -12, 'middle'),
              (47.9, 46.35, 'Astrakhan', '', 10, 14, 'start'),
              (45.3, 47.6, 'Saraï', 'capitale de la Horde d’Or', 8, -28, 'start'),
              (39.4, 47.1, 'La Tana', 'comptoir vénitien', -6, -30, 'end'),
              (35.38, 45.03, 'Caffa', 'comptoir génois, 1346', -10, 4, 'end'),
              (28.98, 41.01, 'Constantinople', '1347', 10, 18, 'start')]
    for lon, lat, name, sub, dx, dy, anchor in places:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#7A1212" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 17, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 18, sub, 14, '#7A1212', anchor, 'normal', 'italic'))
    for lon, lat, txt in [(32.0, 43.0, 'MER NOIRE'), (51.0, 42.0, 'CASPIENNE')]:
        x, y = P(lon, lat)
        s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="15" fill="#5E7F8F" letter-spacing="2" font-style="italic" text-anchor="middle">{txt}</text>')
    x, y = P(53.0, 51.5)
    s.append(label(x, y, 'HORDE D’OR', 20, '#8A5E08', 'middle', 'bold'))
    x, y = P(72.0, 47.0)
    s.append(label(x, y, 'routes de la soie', 16, '#7A1212', 'middle', 'normal', 'italic'))
    s.append(label(W - 10, H - 10, 'Tracé simplifié des routes caravanières', 13, INK_SOFT, 'end', 'normal', 'italic'))
    s.append('</svg>')
    return '\n'.join(s)


def carte_progression():
    lon0, lon1, lat0, lat1 = -11.0, 44.0, 28.0, 62.0
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la progression de la Peste noire en Europe et en Méditerranée, 1346-1353">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land_in(box(lon0, lat0, lon1, lat1)), P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # (lon, lat, ville, date affichée, année pour la couleur, dx, dy, ancre)
    cities = [
        (35.38, 45.03, 'Caffa', '1346', 1346, 8, 4, 'start'),
        (28.98, 41.01, 'Constantinople', '1347', 1347, 8, 16, 'start'),
        (29.92, 31.20, 'Alexandrie', 'automne 1347', 1347, -8, 4, 'end'),
        (31.24, 30.04, 'Le Caire', '1348', 1348, 8, 12, 'start'),
        (36.29, 33.51, 'Damas', '1348', 1348, 8, 4, 'start'),
        (15.55, 38.19, 'Messine', 'oct. 1347', 1347, 8, 12, 'start'),
        (5.37, 43.30, 'Marseille', 'nov. 1347', 1347, -6, 18, 'end'),
        (8.93, 44.41, 'Gênes', 'janv. 1348', 1348, 8, -4, 'start'),
        (4.81, 43.95, 'Avignon', 'janv. 1348', 1348, 0, -12, 'middle'),
        (11.25, 43.77, 'Florence', 'mars 1348', 1348, 8, 12, 'start'),
        (12.34, 45.44, 'Venise', 'janv. 1348', 1348, 8, -4, 'start'),
        (10.18, 36.80, 'Tunis', '1348', 1348, 8, 4, 'start'),
        (-0.38, 39.47, 'Valence', 'mai 1348', 1348, -8, 4, 'end'),
        (-0.58, 44.84, 'Bordeaux', 'été 1348', 1348, -8, 4, 'end'),
        (2.35, 48.86, 'Paris', 'juin 1348', 1348, -8, -6, 'end'),
        (-2.47, 50.61, 'Weymouth', 'juin 1348', 1348, 8, 16, 'start'),
        (-0.13, 51.51, 'Londres', 'automne 1348', 1348, -8, -8, 'end'),
        (16.37, 48.21, 'Vienne', '1349', 1349, 8, 4, 'start'),
        (7.75, 48.58, 'Strasbourg', '1349', 1349, 8, 4, 'start'),
        (6.96, 50.94, 'Cologne', '1349', 1349, 8, -4, 'start'),
        (5.32, 60.39, 'Bergen', '1349', 1349, 8, 4, 'start'),
        (18.07, 59.33, 'Stockholm', '1350', 1350, 8, 4, 'start'),
        (12.57, 55.68, 'Copenhague', '1349-1350', 1350, 8, 4, 'start'),
        (31.27, 58.52, 'Novgorod', '1352', 1351, 8, 4, 'start'),
        (37.62, 55.75, 'Moscou', '1353', 1351, -8, 18, 'end'),
    ]
    for lon, lat, name, date, year, dx, dy, anchor in cities:
        x, y = P(lon, lat)
        col = COLORS[year]
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="{col}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, f'{name} · {date}', 14, INK, anchor, 'bold'))
    # Légende.
    lx, ly = 14, 14
    s.append(f'<rect x="{lx}" y="{ly}" width="190" height="168" rx="6" fill="#FBF7EF" stroke="#B9AD98"/>')
    s.append(label(lx + 12, ly + 24, 'Arrivée de la peste', 15, INK, 'start', 'bold', halo=False))
    for i, (year, txt) in enumerate([(1346, '1346'), (1347, '1347'), (1348, '1348'), (1349, '1349'), (1350, '1350'), (1351, '1351-1353')]):
        y = ly + 48 + i * 21
        s.append(f'<circle cx="{lx + 20}" cy="{y}" r="6" fill="{COLORS[year]}"/>')
        s.append(label(lx + 34, y + 5, txt, 14, INK, halo=False))
    s.append(label(W - 10, H - 10, 'Dates approximatives, d’après les chroniques', 13, INK_SOFT, 'end', 'normal', 'italic'))
    for lon, lat, txt in [(18.0, 34.5, 'MER MÉDITERRANÉE'), (-6.0, 46.5, 'OCÉAN'), (-6.0, 45.5, 'ATLANTIQUE'), (35.0, 43.3, 'MER NOIRE')]:
        x, y = P(lon, lat)
        s.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="15" fill="#5E7F8F" letter-spacing="2" font-style="italic" text-anchor="middle">{txt}</text>')
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('routes.svg', carte_routes), ('progression.svg', carte_progression)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
