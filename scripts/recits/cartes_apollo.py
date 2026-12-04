# Les images du récit « Apollo 11 » (assets/recits/apollo-11/*.svg).
#  - mission.svg : un SCHÉMA du déroulement de la mission (16-24 juillet 1969). Les distances et les tailles ne sont
#    PAS à l'échelle ; les heures sont en temps universel, d'après le rapport de mission de la NASA ;
#  - saturn-v.svg : la fusée Saturn V et ses étages, à l'échelle, à côté des tours de Notre-Dame de Paris (69 m) et de la
#    statue de la Liberté avec son socle (93 m). Les hauteurs des étages sont arrondies.
# Usage : python3 scripts/recits/cartes_apollo.py
import os
from cartes_constantinople import label, esc, ROOT, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'apollo-11')
SPACE = '#1E2433'
PAPER = '#F2EADB'
TRAJ = '#E0A43A'
RETOUR = '#7FB2D9'
LM = '#C9A227'


def txt(x, y, s, size=14, color=PAPER, anchor='start', weight='normal', style='normal'):
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{color}" text-anchor="{anchor}" '
            f'font-weight="{weight}" font-style="{style}">{esc(s)}</text>')


def mission():
    W, H = 900, 560
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma : le déroulement de la mission Apollo 11">',
         f'<rect width="{W}" height="{H}" fill="{SPACE}"/>',
         '<defs>'
         f'<marker id="a1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{TRAJ}"/></marker>'
         f'<marker id="a2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="{RETOUR}"/></marker>'
         '<radialGradient id="terre" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#6FA8DC"/><stop offset="1" stop-color="#1F4E8C"/></radialGradient>'
         '<radialGradient id="lune" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#E4E1DA"/><stop offset="1" stop-color="#8E8A83"/></radialGradient>'
         '</defs>']
    # Quelques étoiles, placées à la main.
    for x, y in [(40, 40), (130, 500), (300, 60), (470, 30), (520, 520), (610, 80), (700, 500), (860, 40), (850, 520),
                 (250, 520), (420, 300), (560, 250), (330, 210)]:
        s.append(f'<circle cx="{x}" cy="{y}" r="1.2" fill="#C9CED8"/>')
    ex, ey, er = 150, 290, 62
    mx, my, mr = 720, 290, 46
    s.append(f'<circle cx="{ex}" cy="{ey}" r="{er}" fill="url(#terre)"/>')
    s.append(f'<circle cx="{mx}" cy="{my}" r="{mr}" fill="url(#lune)"/>')
    s.append(txt(ex, ey + er + 38, 'TERRE', 15, PAPER, 'middle', 'bold'))
    s.append(txt(mx, my + 5, 'LUNE', 15, SPACE, 'middle', 'bold'))
    # Orbite d'attente terrestre et orbite lunaire.
    s.append(f'<circle cx="{ex}" cy="{ey}" r="{er + 16}" fill="none" stroke="{TRAJ}" stroke-width="1.5" stroke-dasharray="4 4"/>')
    s.append(f'<circle cx="{mx}" cy="{my}" r="{mr + 22}" fill="none" stroke="{TRAJ}" stroke-width="1.5" stroke-dasharray="4 4"/>')
    # Aller : de l'orbite terrestre au-dessus, jusque derrière la Lune.
    s.append(f'<path d="M{ex + 40},{ey - 70} C 330,120 560,120 {mx + 30},{my - 64}" fill="none" stroke="{TRAJ}" '
             f'stroke-width="3" marker-end="url(#a1)"/>')
    # Retour : de derrière la Lune, en dessous, jusqu'à la Terre.
    s.append(f'<path d="M{mx + 30},{my + 64} C 560,460 330,460 {ex + 50},{ey + 82}" fill="none" stroke="{RETOUR}" '
             f'stroke-width="3" marker-end="url(#a2)"/>')
    # Descente et remontée du module lunaire.
    s.append(f'<path d="M{mx - 52},{my - 44} Q {mx - 70},{my - 10} {mx - 44},{my - 8}" fill="none" stroke="{LM}" '
             f'stroke-width="2.5" stroke-dasharray="5 3"/>')
    s.append(f'<circle cx="{mx - 44}" cy="{my - 8}" r="5" fill="{LM}" stroke="{SPACE}" stroke-width="1.5"/>')

    def step(n, x, y, lines, anchor='start', color=PAPER):
        s.append(f'<circle cx="{x}" cy="{y}" r="11" fill="{color}"/>')
        s.append(txt(x, y + 5, str(n), 13, SPACE, 'middle', 'bold'))
        dx = 18 if anchor == 'start' else -18
        for i, l in enumerate(lines):
            s.append(txt(x + dx, y + 5 + 18 * i, l, 14 if i == 0 else 13, color if i == 0 else '#C9CED8', anchor,
                         'bold' if i == 0 else 'normal'))

    step(1, 60, 155, ['16 juillet, 13 h 32', 'Décollage de Floride'])
    step(2, 255, 175, ['Injection vers la Lune', 'après 1 tour et demi de la Terre'])
    step(3, 470, 110, ['17-19 juillet', 'Trois jours de voyage'])
    step(4, 860, 95, ['19 juillet', 'Mise en orbite lunaire,', 'derrière la Lune'], 'end')
    step(5, 630, 250, ['20 juillet, 20 h 17', 'L’Eagle se pose', '21 juillet, 2 h 56 : premier pas'], 'end', LM)
    step(6, 825, 395, ['21-22 juillet', 'Rendez-vous puis', 'départ vers la Terre'], 'end')
    step(7, 300, 470, ['24 juillet, 16 h 50', 'Amerrissage dans le Pacifique'], 'start', RETOUR)
    s.append(txt(W - 12, H - 12, 'Heures en temps universel. Distances et tailles non respectées (Terre-Lune : 384 000 km).',
                 11.5, '#9AA2B2', 'end', style='italic'))
    s.append('</svg>')
    return '\n'.join(s)


def saturn():
    W, H = 900, 700
    top, base = 50, 640
    k = (base - top) / 118.0  # pixels par mètre
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma : la fusée Saturn V comparée à Notre-Dame de Paris et à la statue de la Liberté">',
         f'<rect width="{W}" height="{H}" fill="{PAPER}"/>']
    # Graduations tous les 10 m.
    for m in range(0, 111, 10):
        y = base - m * k
        s.append(f'<line x1="40" y1="{y:.1f}" x2="{W - 20}" y2="{y:.1f}" stroke="#DDD2BE" stroke-width="1"/>')
        s.append(label(34, y + 4, f'{m} m', 11, INK_SOFT, 'end', halo=False))
    s.append(f'<line x1="40" y1="{base}" x2="{W - 20}" y2="{base}" stroke="{INK}" stroke-width="2"/>')
    cx = 150

    def shape_(z0, z1, wtop, wbot, fill):
        y0, y1 = base - z1 * k, base - z0 * k
        a, b = wtop * k / 2, wbot * k / 2
        s.append(f'<path d="M{cx - b:.1f},{y1:.1f} L{cx - a:.1f},{y0:.1f} L{cx + a:.1f},{y0:.1f} L{cx + b:.1f},{y1:.1f}Z" '
                 f'fill="{fill}" stroke="{INK}" stroke-width="1.2"/>')

    def part(z0, z1, wtop, wbot, fill, name, note, zl):
        shape_(z0, z1, wtop, wbot, fill)
        ym, yl = base - (z0 + z1) / 2 * k, base - zl * k
        x0 = cx + max(wtop, wbot) * k / 2 + 6
        s.append(f'<polyline points="{x0:.1f},{ym:.1f} {cx + 70:.1f},{ym:.1f} {cx + 84:.1f},{yl - 4:.1f} {cx + 92:.1f},{yl - 4:.1f}" '
                 f'fill="none" stroke="{INK_SOFT}" stroke-width="1"/>')
        s.append(label(cx + 96, yl, name, 13.5, INK, 'start', 'bold', halo=False))
        s.append(label(cx + 96, yl + 15, note, 12, INK_SOFT, halo=False))

    part(0, 42, 10.1, 10.1, '#FFFFFF', '1er étage (S-IC)', '42 m, 5 moteurs, 2 min 41 s de vol', 22)
    part(42, 66.8, 10.1, 10.1, '#FFFFFF', '2e étage (S-II)', '25 m, 5 moteurs', 55)
    shape_(66.8, 70, 6.6, 10.1, '#FFFFFF')
    part(70, 84.6, 6.6, 6.6, '#FFFFFF', '3e étage (S-IVB)', 'il lance le vaisseau vers la Lune', 77)
    part(84.6, 94, 3.9, 6.6, '#D7D2C8', 'Module lunaire Eagle', 'rangé dans l’adaptateur', 88)
    part(94, 101.5, 3.9, 3.9, '#C9CCD1', 'Module de service', 'moteur, carburant, énergie', 96)
    part(101.5, 104.8, 0.8, 3.9, '#9BA0A8', 'Module de commande Columbia', 'les trois astronautes', 104)
    part(104.8, 110.6, 0.4, 0.8, '#B3362B', 'Tour de sauvetage', 'éjectée après le décollage', 112)
    # Bandes noires du premier étage.
    for z in (6, 20, 34):
        y = base - z * k
        s.append(f'<rect x="{cx - 5.05 * k:.1f}" y="{y - 4 * k:.1f}" width="{10.1 * k:.1f}" height="{4 * k:.1f}" fill="{INK}" opacity="0.85"/>')
    s.append(label(cx, base - 110.6 * k - 12, 'Saturn V : 110 m', 15, INK, 'middle', 'bold', halo=False))

    # Notre-Dame : deux tours de 69 m (silhouette simplifiée, façade de 41 m de large).
    nx, nw = 450, 41 * k
    ytour, ynef = base - 69 * k, base - 43 * k
    tw = 13 * k
    s.append(f'<rect x="{nx:.1f}" y="{ynef:.1f}" width="{nw:.1f}" height="{base - ynef:.1f}" fill="#CDBB98" stroke="{INK}" stroke-width="1"/>')
    for x in (nx, nx + nw - tw):
        s.append(f'<rect x="{x:.1f}" y="{ytour:.1f}" width="{tw:.1f}" height="{base - ytour:.1f}" fill="#CDBB98" stroke="{INK}" stroke-width="1"/>')
    s.append(f'<circle cx="{nx + nw / 2:.1f}" cy="{base - 30 * k:.1f}" r="{4.8 * k:.1f}" fill="#B9A47E" stroke="{INK}" stroke-width="1"/>')
    s.append(label(nx + nw / 2, ytour - 26, 'Notre-Dame', 13.5, INK, 'middle', 'bold', halo=False))
    s.append(label(nx + nw / 2, ytour - 10, 'de Paris : 69 m', 12, INK_SOFT, 'middle', halo=False))

    # Statue de la Liberté : socle de 47 m, statue de 46 m (silhouette très simplifiée).
    lx = 790
    ys = base - 47 * k
    s.append(f'<path d="M{lx - 9 * k:.1f},{base} L{lx - 6 * k:.1f},{ys:.1f} L{lx + 6 * k:.1f},{ys:.1f} L{lx + 9 * k:.1f},{base}Z" '
             f'fill="#C9BFAE" stroke="{INK}" stroke-width="1"/>')
    s.append(f'<path d="M{lx - 3.5 * k:.1f},{ys:.1f} L{lx - 2 * k:.1f},{base - 80 * k:.1f} L{lx + 2 * k:.1f},{base - 80 * k:.1f} '
             f'L{lx + 3.5 * k:.1f},{ys:.1f}Z" fill="#7FA99B" stroke="{INK}" stroke-width="1"/>')
    s.append(f'<circle cx="{lx:.1f}" cy="{base - 83 * k:.1f}" r="{2.6 * k:.1f}" fill="#7FA99B" stroke="{INK}" stroke-width="1"/>')
    s.append(f'<line x1="{lx + 1.5 * k:.1f}" y1="{base - 76 * k:.1f}" x2="{lx + 3 * k:.1f}" y2="{base - 92 * k:.1f}" '
             f'stroke="#7FA99B" stroke-width="{1.6 * k:.1f}" stroke-linecap="round"/>')
    s.append(f'<circle cx="{lx + 3 * k:.1f}" cy="{base - 93 * k:.1f}" r="{1.4 * k:.1f}" fill="{TRAJ}"/>')
    s.append(label(lx, base - 93 * k - 26, 'Statue de la Liberté', 13.5, INK, 'middle', 'bold', halo=False))
    s.append(label(lx, base - 93 * k - 10, 'avec son socle : 93 m', 12, INK_SOFT, 'middle', halo=False))
    s.append(label(W - 12, H - 14, 'Hauteurs à la même échelle, arrondies. Silhouettes simplifiées.', 11.5, INK_SOFT,
                   'end', style='italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, f in (('mission', mission), ('saturn-v', saturn)):
        with open(os.path.join(OUT, name + '.svg'), 'w', encoding='utf-8') as fh:
            fh.write(f() + '\n')
        print('écrit', name)
