# Les images du récit « L'affaire Dreyfus » (assets/recits/affaire-dreyfus/*.svg).
#  - guyane.svg : la côte de la Guyane française, Cayenne, Kourou, Saint-Laurent-du-Maroni et les îles du Salut, dont l'île
#    du Diable, sur le fond de carte de l'app (assets/geo/countries.json ; la Guyane fait partie de la France, FRA). Les trois
#    îles du Salut sont dessinées à la main, très agrandies : à cette échelle elles seraient invisibles ;
#  - pieces.svg : un SCHÉMA des quatre pièces au cœur de l'Affaire (le bordereau, le dossier secret, le « petit bleu », le
#    faux Henry) : qui les a écrites, qui les a trouvées, ce qu'elles prouvaient.
# Usage : python3 scripts/recits/cartes_dreyfus.py  (dépend de shapely).
import json, os
from shapely.geometry import shape, box
from shapely.ops import unary_union
from cartes_constantinople import Proj, path_of, label, esc, ROOT, SEA, LAND, INK, INK_SOFT, FONT

OUT = os.path.join(ROOT, 'assets', 'recits', 'affaire-dreyfus')
RED = '#B3362B'
BLUE = '#2F5D9A'


def carte_guyane():
    lon0, lon1, lat0, lat1 = -55.2, -51.2, 3.6, 6.1
    P = Proj(lon0, lon1, lat0, lat1, 900)
    W, H = P.w, P.h
    feats = json.load(open(os.path.join(ROOT, 'assets', 'geo', 'countries.json')))['features']
    land = unary_union([shape(f['geometry']).buffer(0.01) for f in feats]).buffer(-0.01).intersection(box(lon0, lat0, lon1, lat1))
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} {H:.0f}" font-family="{FONT}" role="img" '
         f'aria-label="Carte : la Guyane française et les îles du Salut, où se trouve l’île du Diable">',
         f'<rect width="{W:.0f}" height="{H:.0f}" fill="{SEA}"/>',
         f'<path d="{path_of(land, P)}" fill="{LAND}" stroke="#B9AD98" stroke-width="0.8"/>']
    # Les îles du Salut, très agrandies (île Royale, île Saint-Joseph, île du Diable).
    for lon, lat, rx, ry, name, col in [(-52.585, 5.285, 9, 6, 'île Royale', INK), (-52.59, 5.265, 8, 5, 'île Saint-Joseph', INK),
                                         (-52.57, 5.295, 6, 4, 'île du Diable', RED)]:
        x, y = P(lon, lat)
        s.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{rx}" ry="{ry}" fill="{LAND}" stroke="{col}" stroke-width="2"/>')
    x, y = P(-52.57, 5.295)
    s.append(f'<line x1="{x+6:.1f}" y1="{y-4:.1f}" x2="{x+60:.1f}" y2="{y-60:.1f}" stroke="{RED}" stroke-width="1.5"/>')
    s.append(label(x + 64, y - 66, 'île du Diable', 18, RED, 'start', 'bold'))
    s.append(label(x + 64, y - 48, 'Dreyfus y est enfermé de 1895 à 1899', 13, INK_SOFT, 'start', 'normal', 'italic'))
    x, y = P(-52.59, 5.265)
    s.append(label(x - 16, y - 18, 'îles du Salut', 15, INK, 'end', 'bold'))
    s.append(label(x - 16, y - 2, '(agrandies)', 12, INK_SOFT, 'end', 'normal', 'italic'))
    for lon, lat, name, sub, dx, dy, anchor in [(-52.33, 4.94, 'Cayenne', 'chef-lieu de la colonie', 10, 6, 'start'),
                                                (-52.65, 5.16, 'Kourou', '', -12, 6, 'end'),
                                                (-54.03, 5.50, 'Saint-Laurent-du-Maroni', 'centre du bagne', 10, 22, 'start')]:
        x, y = P(lon, lat)
        s.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="{INK}" stroke="#fff" stroke-width="1.5"/>')
        s.append(label(x + dx, y + dy, name, 16, INK, anchor, 'bold'))
        if sub:
            s.append(label(x + dx, y + dy + 16, sub, 13, INK_SOFT, anchor, 'normal', 'italic'))
    for lon, lat, txt in [(-53.2, 4.2, 'GUYANE FRANÇAISE'), (-54.85, 4.4, 'SURINAM')]:
        x, y = P(lon, lat)
        s.append(label(x, y, txt, 16, INK_SOFT, 'middle', 'bold'))
    x, y = P(-52.3, 5.85)
    s.append(label(x, y, 'océan Atlantique', 16, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    s.append(label(x, y + 20, 'Paris est à 7 000 km', 13, '#4F7385', 'middle', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


def pieces():
    W, H = 900, 640
    s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="{FONT}" role="img" '
         f'aria-label="Schéma : les quatre pièces de l’affaire Dreyfus, qui les a écrites et ce qu’elles prouvaient">',
         f'<rect width="{W}" height="{H}" fill="#F2EADB"/>',
         '<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">'
         f'<path d="M0 0 L10 5 L0 10z" fill="{INK_SOFT}"/></marker></defs>']

    def card(x, y, w, h, title, date, lines, col):
        out = [f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="#FBF7EF" stroke="{col}" stroke-width="2.5"/>',
               f'<rect x="{x}" y="{y}" width="{w}" height="34" rx="8" fill="{col}"/>',
               f'<rect x="{x}" y="{y+20}" width="{w}" height="14" fill="{col}"/>',
               f'<text x="{x+12}" y="{y+23}" font-size="17" font-weight="bold" fill="#fff">{esc(title)}</text>',
               f'<text x="{x+w-12}" y="{y+23}" font-size="14" fill="#fff" text-anchor="end">{esc(date)}</text>']
        for i, (t, it) in enumerate(lines):
            out.append(f'<text x="{x+12}" y="{y+58+i*21}" font-size="14.5" fill="{INK if not it else INK_SOFT}"'
                       f'{" font-style=\"italic\"" if it else ""}>{esc(t)}</text>')
        return '\n'.join(out)
    s.append(card(30, 60, 400, 160, 'Le bordereau', 'septembre 1894', [
        ('Lettre non signée trouvée dans une corbeille', False), ('de l’ambassade d’Allemagne.', False),
        ('Écrite par : le commandant Esterhazy.', False), ('Attribuée à : Dreyfus.', False),
        ('La trahison était réelle ; le coupable, un autre.', True)], RED))
    s.append(card(470, 60, 400, 160, 'Le dossier secret', 'décembre 1894', [
        ('Pièces montrées aux juges en cachette,', False), ('sans que la défense les voie.', False),
        ('Aucune ne désigne vraiment Dreyfus :', False), ('« ce canaille de D… » visait un autre.', False),
        ('Une illégalité qui rendra le procès nul.', True)], RED))
    s.append(card(30, 330, 400, 160, 'Le « petit bleu »', 'mars 1896', [
        ('Carte-télégramme de l’attaché allemand', False), ('Schwartzkoppen à Esterhazy, déchirée.', False),
        ('Trouvée par : le colonel Picquart.', False), ('Son écriture mène Picquart au bordereau.', False),
        ('La première piste vers le vrai traître.', True)], BLUE))
    s.append(card(470, 330, 400, 160, 'Le « faux Henry »', 'novembre 1896', [
        ('Fausse lettre d’un attaché italien', False), ('qui nomme Dreyfus en toutes lettres.', False),
        ('Fabriquée par : le commandant Henry.', False), ('Découverte : août 1898. Henry avoue', False),
        ('et meurt en prison le lendemain.', True)], RED))
    for (x1, y1, x2, y2) in [(430, 140, 470, 140), (230, 330, 230, 220), (430, 410, 470, 410)]:
        s.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{INK_SOFT}" stroke-width="2" marker-end="url(#ar)"/>')
    s.append(label(240, 282, 'Picquart compare les écritures (août 1896)', 13, INK_SOFT, 'start', 'normal', 'italic', halo=False))
    s.append(label(450, 520, 'pour contrer Picquart', 13, INK_SOFT, 'middle', 'normal', 'italic', halo=False))
    s.append(label(450, 250, 'pour renforcer l’accusation', 13, INK_SOFT, 'middle', 'normal', 'italic', halo=False))
    s.append(label(W / 2, 36, 'Les quatre pièces de l’Affaire', 20, INK, 'middle', 'bold', halo=False))
    lx, ly = 30, 540
    s.append(f'<rect x="{lx}" y="{ly}" width="22" height="14" fill="{RED}"/>')
    s.append(label(lx + 32, ly + 12, 'pièces qui ont servi à accuser Dreyfus', 14, INK, halo=False))
    s.append(f'<rect x="{lx}" y="{ly+26}" width="22" height="14" fill="{BLUE}"/>')
    s.append(label(lx + 32, ly + 38, 'pièce qui a mis sur la piste de la vérité', 14, INK, halo=False))
    s.append(label(W - 20, H - 16, 'Schéma HistoriAxe', 12, INK_SOFT, 'end', 'normal', 'italic', halo=False))
    s.append('</svg>')
    return '\n'.join(s)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, fn in [('guyane.svg', carte_guyane), ('pieces.svg', pieces)]:
        with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
            f.write(fn() + '\n')
        print('écrit', name)
