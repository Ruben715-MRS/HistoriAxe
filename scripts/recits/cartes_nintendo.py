# L'illustration du récit « Les débuts de Nintendo » (assets/recits/debuts-nintendo/game-and-watch.svg) :
#  - game-and-watch.svg : un SCHÉMA d'une console Game & Watch à deux écrans (1982), avec la croix directionnelle
#    inventée par Gunpei Yokoi. Dessin libre, pas une reproduction.
# Usage : python3 scripts/recits/cartes_nintendo.py
import os
from cartes_constantinople import label, ROOT, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'debuts-nintendo')
RED = '#C8102E'


def game_and_watch():
    W, H = 900, 640
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma d’une console Game &amp; Watch à deux écrans, avec sa croix directionnelle">',
         f'<rect width="{W}" height="{H}" fill="{LAND}"/>']
    # La moitié haute.
    s.append('<rect x="250" y="40" width="400" height="250" rx="16" fill="#E8C66A" stroke="#7A5E14" stroke-width="3"/>')
    s.append('<rect x="300" y="75" width="300" height="180" rx="6" fill="#C9D3B8" stroke="#55603F" stroke-width="3"/>')
    # La charnière.
    s.append('<rect x="250" y="290" width="400" height="16" fill="#B89A45" stroke="#7A5E14" stroke-width="2"/>')
    # La moitié basse.
    s.append('<rect x="250" y="306" width="400" height="250" rx="16" fill="#E8C66A" stroke="#7A5E14" stroke-width="3"/>')
    s.append('<rect x="340" y="335" width="220" height="150" rx="6" fill="#C9D3B8" stroke="#55603F" stroke-width="3"/>')
    # Silhouettes simples sur les écrans : des poutres et un petit personnage.
    for y in (120, 170, 215):
        s.append(f'<line x1="320" y1="{y}" x2="580" y2="{y-6}" stroke="#55603F" stroke-width="5"/>')
    s.append('<rect x="520" y="85" width="34" height="30" fill="#55603F"/>')
    for y in (380, 440):
        s.append(f'<line x1="355" y1="{y}" x2="545" y2="{y+6}" stroke="#55603F" stroke-width="5"/>')
    s.append('<rect x="380" y="455" width="14" height="22" fill="#55603F"/>')
    # La croix directionnelle.
    cx, cy = 300, 470
    s.append(f'<rect x="{cx-12}" y="{cy-36}" width="24" height="72" rx="3" fill="#2B2B2B"/>')
    s.append(f'<rect x="{cx-36}" y="{cy-12}" width="72" height="24" rx="3" fill="#2B2B2B"/>')
    # Le bouton de saut.
    s.append(f'<circle cx="605" cy="470" r="22" fill="{RED}" stroke="#7A1010" stroke-width="2"/>')
    # Les légendes.
    s.append(f'<line x1="264" y1="470" x2="150" y2="470" stroke="{INK}" stroke-width="1.5"/>')
    s.append(label(140, 462, 'la croix', 20, INK, 'end', 'bold', halo=False))
    s.append(label(140, 484, 'directionnelle', 20, INK, 'end', 'bold', halo=False))
    s.append(label(140, 506, '(1982)', 16, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append(f'<line x1="627" y1="470" x2="740" y2="470" stroke="{INK}" stroke-width="1.5"/>')
    s.append(label(750, 476, 'sauter', 20, INK, 'start', 'bold', halo=False))
    s.append(f'<line x1="600" y1="165" x2="740" y2="165" stroke="{INK}" stroke-width="1.5"/>')
    s.append(label(750, 158, 'deux écrans', 20, INK, 'start', 'bold', halo=False))
    s.append(label(750, 180, 'à cristaux', 20, INK, 'start', 'bold', halo=False))
    s.append(label(750, 202, 'liquides', 20, INK, 'start', 'bold', halo=False))
    s.append(f'<line x1="250" y1="298" x2="150" y2="298" stroke="{INK}" stroke-width="1.5"/>')
    s.append(label(140, 304, 'se replie', 20, INK, 'end', 'bold', halo=False))
    s.append(label(140, 326, 'comme un livre', 20, INK, 'end', 'bold', halo=False))
    s.append(label(W - 10, H - 12, 'Schéma inspiré des Game & Watch à deux écrans', 14, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('game-and-watch.svg', game_and_watch)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
