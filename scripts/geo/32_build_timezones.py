#!/usr/bin/env python3
"""Fuseaux horaires des villes du monde → assets/geo/city-timezones.json (jeu « Fuseaux horaires », js/timezoneGameCore.js).

Chaque ville de assets/geo/cities.json reçoit un fuseau IANA (« Europe/Paris »), lu dans Natural Earth « Populated Places » (champ TIMEZONE, domaine public) :
  1. le lieu de Natural Earth du même pays le plus proche, à moins de 30 km ;
  2. sinon, si tous les lieux du pays partagent un seul fuseau, celui-là ;
  3. sinon le lieu le plus proche à moins de 120 km ;
  4. sinon la ville est écartée du jeu (le script les liste).
Le champ TIMEZONE de Natural Earth contient des erreurs (Lagos y est à l'heure d'Athènes) : on le RECOUPE avec la table zone.tab de la base IANA (les fuseaux autorisés pour chaque
pays, avec la position d'une ville représentative). Un fuseau de Natural Earth qui n'est pas autorisé pour le pays est remplacé par le fuseau autorisé le plus proche ; un pays qui
n'a qu'un fuseau autorisé reçoit celui-là. FORCE fixe quelques cas où l'heure légale est la même partout (la Chine entière suit l'heure de Pékin).
Les décalages (en minutes, par rapport à UTC) sont calculés ici, avec la base horaire du système (module zoneinfo), à deux dates de référence : le 15 janvier et le 15 juillet de
REF_YEAR. Le jeu s'en sert pour poser la question « en janvier » ou « en juillet » : l'heure d'été change le décalage de bien des villes (Paris : +1 h puis +2 h, Sydney l'inverse).
Les règles horaires changent (un pays abandonne l'heure d'été) : relancer le script, et vérifier avec `node --test`, quand un pays en change.

Usage : curl -o scripts/geo/work/timezones/ne_10m_populated_places.geojson \
          https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson
        python3 scripts/geo/32_build_timezones.py
"""
import datetime
import json
import math
import os
import sys
from collections import defaultdict
from zoneinfo import ZoneInfo, available_timezones

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PLACES = os.path.join(os.path.dirname(__file__), 'work', 'timezones', 'ne_10m_populated_places.geojson')
OUT = os.path.join(ROOT, 'assets', 'geo', 'city-timezones.json')
REF_YEAR = 2026
NEAR_KM = 30
FAR_KM = 120


# Pays dont tout le territoire suit un seul fuseau, quoi qu'en dise la géographie : la Chine (heure de Pékin partout, y compris au Xinjiang), l'Ukraine (la Crimée est comptée
# avec l'Ukraine, comme dans le reste du jeu), le Kosovo (absent de zone.tab).
FORCE = {'CN': 'Asia/Shanghai', 'UA': 'Europe/Kyiv', 'XK': 'Europe/Belgrade'}


def zone_tab():
    """Les fuseaux autorisés par pays : { 'FR': [(lon, lat, 'Europe/Paris')] } d'après zone.tab (coordonnées ±DDMM±DDDMM ou ±DDMMSS±DDDMMSS)."""
    def part(text, deg):
        sign = -1 if text[0] == '-' else 1
        digits = text[1:]
        d, rest = int(digits[:deg]), digits[deg:]
        return sign * (d + int(rest[:2]) / 60 + (int(rest[2:4]) / 3600 if len(rest) > 2 else 0))
    path = next((os.path.join(d, 'zone.tab') for d in ('/usr/share/zoneinfo', '/usr/lib/zoneinfo', '/etc/zoneinfo') if os.path.exists(os.path.join(d, 'zone.tab'))), None)
    if not path:
        sys.exit('zone.tab introuvable (installer tzdata)')
    out = defaultdict(list)
    for line in open(path, encoding='utf-8'):
        if line.startswith('#') or not line.strip():
            continue
        cc, coords, tz = line.split('\t')[:3]
        cut = max(coords.rfind('+'), coords.rfind('-'))
        out[cc].append((part(coords[cut:], 3), part(coords[:cut], 2), tz.strip()))
    return out


def km(a, b):
    r = math.pi / 180
    dlat, dlon = (b[1] - a[1]) * r, (b[0] - a[0]) * r
    h = math.sin(dlat / 2) ** 2 + math.cos(a[1] * r) * math.cos(b[1] * r) * math.sin(dlon / 2) ** 2
    return 2 * 6371 * math.asin(min(1, math.sqrt(h)))


# Les anciens identifiants que Natural Earth emploie encore, et le nom actuel dans la base IANA.
ALIASES = {
    'America/Godthab': 'America/Nuuk', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Katmandu': 'Asia/Kathmandu', 'Europe/Kiev': 'Europe/Kyiv', 'Asia/Calcutta': 'Asia/Kolkata',
    'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Atlantic/Faeroe': 'Atlantic/Faroe', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Cordoba': 'America/Argentina/Cordoba',
    'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville', 'Asia/Chongqing': 'Asia/Shanghai', 'Asia/Harbin': 'Asia/Shanghai',
    'Asia/Macao': 'Asia/Macau', 'Asia/Thimbu': 'Asia/Thimphu', 'Asia/Ujung_Pandang': 'Asia/Makassar', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Truk': 'Pacific/Chuuk',
    'America/Montreal': 'America/Toronto', 'Asia/Dacca': 'Asia/Dhaka', 'Africa/Asmera': 'Africa/Asmara', 'Europe/Belfast': 'Europe/London', 'Antarctica/South_Pole': 'Pacific/Auckland', 'Europe/Uzhgorod': 'Europe/Kyiv', 'Europe/Zaporozhye': 'Europe/Kyiv'
}


def canonical(tz):
    return ALIASES.get(tz, tz)


def offset(tz, month):
    moment = datetime.datetime(REF_YEAR, month, 15, 12, tzinfo=ZoneInfo(canonical(tz)))
    return int(moment.utcoffset().total_seconds() // 60)


def main():
    if not os.path.exists(PLACES):
        sys.exit('fichier absent : ' + PLACES + ' (voir l\'en-tête du script)')
    cities = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'cities.json'), encoding='utf-8'))['cities']
    places = json.load(open(PLACES, encoding='utf-8'))['features']
    by_cc = defaultdict(list)
    for f in places:
        p = f['properties']
        if p.get('TIMEZONE') and p.get('ISO_A2') and p['ISO_A2'] != '-99':
            by_cc[p['ISO_A2']].append((f['geometry']['coordinates'], p['TIMEZONE']))
    allowed = zone_tab()
    assigned, dropped, how = {}, [], defaultdict(int)
    for c in cities:
        here = [c['lon'], c['lat']]
        options = by_cc.get(c['cc'], [])
        if c['cc'] in FORCE:
            assigned[c['id']] = FORCE[c['cc']]; how['imposé'] += 1
            continue
        rules = allowed.get(c['cc'], [])
        if len(rules) == 1:
            assigned[c['id']] = rules[0][2]; how['un seul fuseau autorisé'] += 1
            continue
        if not options and rules:
            options = [([lon, lat], tz) for lon, lat, tz in rules]
        if not options:
            dropped.append(c['n'] + ' (' + c['cc'] + ')')
            continue
        nearest = min(options, key=lambda o: km(here, o[0]))
        d = km(here, nearest[0])
        zones = {z for _, z in options}
        if d <= NEAR_KM:
            chosen = nearest[1]; kind = 'proche'
        elif len(zones) == 1:
            chosen = nearest[1]; kind = 'un seul fuseau'
        elif d <= FAR_KM:
            chosen = nearest[1]; kind = 'assez proche'
        else:
            chosen = None
        if chosen and rules and canonical(chosen) not in {canonical(tz) for _, _, tz in rules}:
            # Natural Earth se trompe : on prend le fuseau autorisé le plus proche.
            chosen = min(rules, key=lambda r: km(here, [r[0], r[1]]))[2]; kind = 'recoupé avec zone.tab'
        if chosen:
            assigned[c['id']] = chosen; how[kind] += 1
        else:
            dropped.append(c['n'] + ' (' + c['cc'] + ', ' + str(round(d)) + ' km)')
    missing = sorted({z for z in assigned.values() if canonical(z) not in available_timezones()})
    if missing:
        sys.exit('fuseaux inconnus de la base IANA du système (ajouter un alias) : ' + str(missing))
    zone_ids = sorted(set(canonical(z) for z in assigned.values()))
    index = {z: i for i, z in enumerate(zone_ids)}
    out = {
        'v': 1,
        'source': 'Natural Earth « Populated Places » (champ TIMEZONE, domaine public) ; décalages calculés avec la base IANA du système',
        'ref': {'jan': '%d-01-15' % REF_YEAR, 'jul': '%d-07-15' % REF_YEAR},
        'zones': [[z, offset(z, 1), offset(z, 7)] for z in zone_ids],
        'cities': {cid: index[canonical(z)] for cid, z in assigned.items()}
    }
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('city-timezones.json', os.path.getsize(OUT), 'octets;', len(assigned), 'villes sur', len(cities), '; fuseaux :', len(zone_ids), dict(how))
    print('écartées :', len(dropped), dropped[:30])


if __name__ == '__main__':
    main()
