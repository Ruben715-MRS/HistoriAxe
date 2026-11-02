#!/usr/bin/env python3
"""Superficies des pays (champ `area`, en km²) dans assets/geo/countries-facts.json — pour le jeu « Classer par superficie » du Quiz des pays.

Source : Wikidata (CC0), propriété P2046 (superficie), requêtée par code ISO 3166-1 alpha-3 (P298), convertie en km². Quand Wikidata donne plusieurs
valeurs pour un même code, on garde celle qui s'accorde le mieux avec l'aire calculée sur nos contours (assets/geo/countries.json) ; un écart de plus
de 25 % n'est accepté que pour les petits territoires, dont le contour simplifié ne vaut rien (< 5 000 km²). Les quelques entités sans code ISO ou
dont la valeur Wikidata est fausse sont dans OVERRIDES, avec leur source.

Usage : python3 scripts/geo/16_build_areas.py     (réécrit le champ `area` dans le fichier, sans toucher au reste ; le fichier reste sur une ligne)
"""
import collections, json, math, os, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FACTS = os.path.join(ROOT, 'assets', 'geo', 'countries-facts.json')
GEO = os.path.join(ROOT, 'assets', 'geo', 'countries.json')
QUERY = 'SELECT ?iso ?area WHERE { ?c wdt:P298 ?iso . ?c p:P2046/psn:P2046/wikibase:quantityAmount ?area . }'

# km² ; sans code ISO propre, ou valeur Wikidata erronée.
OVERRIDES = {
    'KOS': 10887,    # Kosovo : 10 887 km² (office des statistiques du Kosovo)
    'PSX': 6020,     # Palestine : Cisjordanie (5 655) et bande de Gaza (365), ONU
    'SAH': 266000,   # Sahara occidental : 266 000 km² (ONU)
    'SDS': 644329,   # Soudan du Sud : 644 329 km²
    'MAC': 33,       # Macao : 33 km² (Wikidata donne 115, eaux comprises)
}
R = 6371.0088


def ring_area(r):
    s = 0
    for i in range(len(r) - 1):
        x1, y1, x2, y2 = math.radians(r[i][0]), math.radians(r[i][1]), math.radians(r[i + 1][0]), math.radians(r[i + 1][1])
        s += (x2 - x1) * (2 + math.sin(y1) + math.sin(y2))
    return abs(s) * R * R / 2


def geometry_area(g):
    polys = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
    return sum(ring_area(p[0]) - sum(ring_area(h) for h in p[1:]) for p in polys)


def wikidata():
    out = subprocess.run(['curl', '-sS', '-m', '120', '-G', 'https://query.wikidata.org/sparql', '--data-urlencode', 'query=' + QUERY,
                          '-H', 'Accept: application/sparql-results+json', '-H', 'User-Agent: HistoriAxe-build/1.0 (educational)'],
                         capture_output=True, check=True).stdout
    values = collections.defaultdict(list)
    for b in json.loads(out)['results']['bindings']:
        values[b['iso']['value']].append(float(b['area']['value']) / 1e6)
    return values


def main():
    raw = json.load(open(FACTS, encoding='utf-8'))
    polygons = {f['properties']['id']: geometry_area(f['geometry']) for f in json.load(open(GEO, encoding='utf-8'))['features']}
    values = wikidata()
    problems = []
    for c in raw['countries']:
        cid = c['id']
        if cid in OVERRIDES:
            area = OVERRIDES[cid]
        elif cid in values:
            mine = polygons.get(cid) or 0
            area = min(values[cid], key=lambda a: abs(math.log(a / mine)) if mine > 0 and a > 0 else 0)
            ratio = area / mine if mine else 1
            if not 0.8 < ratio < 1.25 and area >= 5000:
                problems.append('%s %s : Wikidata %d km², contour %d km²' % (cid, c['n'], area, mine))
        else:
            problems.append('%s %s : aucune superficie' % (cid, c['n']))
            continue
        c['area'] = int(round(area)) if area >= 10 else round(area, 1)
    if problems:
        print('\n'.join(problems))
        sys.exit('à corriger (ajouter à OVERRIDES)')
    # le fichier est sur une seule ligne, comme les autres données de assets/geo
    open(FACTS, 'w', encoding='utf-8').write(json.dumps(raw, ensure_ascii=False, separators=(',', ':')))
    print(len(raw['countries']), 'superficies écrites')


if __name__ == '__main__':
    main()
