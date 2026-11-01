#!/usr/bin/env python3
"""Polices de l'Atlas des écritures : un sous-ensemble Noto par écriture, réduit aux seuls signes des textes d'exemple.

Usage : python3 scripts/writing/build_fonts.py <dossier-de-téléchargement>   (nécessite fonttools et brotli : pip install fonttools brotli)

Pourquoi : un texte en tifinagh, en cunéiforme ou en hiéroglyphes s'affiche en carrés vides sur beaucoup d'appareils, et l'Atlas et le Quiz des
écritures deviennent muets. Chaque police Noto (SIL OFL 1.1) est donc réduite aux signes de `text` dans assets/geo/writing.json (quelques
dizaines d'octets de glyphes) et servie en local : assets/fonts/writing/<id>.woff2. Le bloc @font-face de css/fonts.css (entre les marqueurs
BEGIN/END writing fonts) est réécrit par ce script : une seule famille « HX Ecritures » dont chaque face ne couvre que les signes de son
écriture (unicode-range), donc le navigateur ne télécharge une police que quand son écriture est à l'écran.
Latin, grec, cyrillique, chinois, japonais et coréen restent aux polices de l'appareil (présentes partout). À relancer quand un `text` change
(tests/writingFonts.test.js le détecte).
"""
import json, os, re, subprocess, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BASE = 'https://raw.githubusercontent.com/notofonts/notofonts.github.io/main/fonts/'
# id d'écriture → dossier Noto
FONTS = {
    'armenien': 'NotoSansArmenian', 'georgien': 'NotoSansGeorgian', 'arabe': 'NotoSansArabic', 'hebreu': 'NotoSansHebrew', 'syriaque': 'NotoSansSyriac',
    'devanagari': 'NotoSansDevanagari', 'bengali': 'NotoSansBengali', 'gurmukhi': 'NotoSansGurmukhi', 'tamoul': 'NotoSansTamil', 'telugu': 'NotoSansTelugu',
    'thai': 'NotoSansThai', 'lao': 'NotoSansLao', 'khmer': 'NotoSansKhmer', 'birman': 'NotoSansMyanmar', 'tibetain': 'NotoSerifTibetan',
    'ethiopien': 'NotoSansEthiopic', 'gujarati': 'NotoSansGujarati', 'kannada': 'NotoSansKannada', 'malayalam': 'NotoSansMalayalam', 'cingalais': 'NotoSansSinhala', 'cherokee': 'NotoSansCherokee', 'inuktitut': 'NotoSansCanadianAboriginal', 'tifinagh': 'NotoSansTifinagh',
    'nko': 'NotoSansNKo', 'phenicien': 'NotoSansPhoenician', 'runes': 'NotoSansRunic', 'ogham': 'NotoSansOgham', 'lineaire_b': 'NotoSansLinearB',
    'cuneiforme': 'NotoSansCuneiform', 'hieroglyphes': 'NotoSansEgyptianHieroglyphs', 'glagolitique': 'NotoSansGlagolitic'
}
FAMILY = 'HX Ecritures'
SKIP = set(' ·,.;:!?()«»’\'-–—\u0964\u0965')   # ponctuation commune (dont le danda, partagé par plusieurs écritures indiennes) : police de l'appareil


def signs(text):
    return sorted({ord(c) for c in text if c not in SKIP and ord(c) > 0x7f})


def ranges(cps):
    out, start, prev = [], None, None
    for cp in cps:
        if start is None: start = prev = cp
        elif cp == prev + 1: prev = cp
        else: out.append((start, prev)); start = prev = cp
    if start is not None: out.append((start, prev))
    return ', '.join('U+%X' % a if a == b else 'U+%X-%X' % (a, b) for a, b in out)


def fetch(folder, dest):
    name = folder
    for sub in ('hinted/ttf', 'unhinted/ttf', 'googlefonts/ttf'):
        url = '%s%s/%s/%s-Regular.ttf' % (BASE, folder, sub, name)
        if subprocess.run(['curl', '-sSfL', '-m', '120', '-o', dest, url], capture_output=True).returncode == 0 and os.path.getsize(dest) > 1000:
            return url
    raise SystemExit('police introuvable : ' + folder)


def main(cache):
    os.makedirs(cache, exist_ok=True)
    out_dir = os.path.join(ROOT, 'assets', 'fonts', 'writing')
    os.makedirs(out_dir, exist_ok=True)
    scripts = {s['id']: s for s in json.load(open(os.path.join(ROOT, 'assets/geo/writing.json'), encoding='utf-8'))['scripts']}
    faces, total = [], 0
    for sid, folder in FONTS.items():
        cps = signs(''.join(x['text'] for x in scripts[sid]['samples']))   # tous les exemples de l'écriture, dans toutes ses langues
        src = os.path.join(cache, folder + '.ttf')
        if not os.path.exists(src): fetch(folder, src)
        font = TTFont(src)
        missing = [hex(cp) for cp in cps if cp not in font.getBestCmap()]
        if missing: raise SystemExit('%s : signes absents de %s : %s' % (sid, folder, missing))
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']      # le texte arabe, indien, birman… a besoin de tous ses traits de mise en forme
        opts.notdef_outline = True
        opts.name_IDs = [0, 1, 2, 3, 4, 6, 13, 14]   # droit d'auteur et licence conservés (OFL)
        opts.drop_tables += ['DSIG']
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=cps + [0x20, 0xB7])
        sub.subset(font)
        dest = os.path.join(out_dir, sid + '.woff2')
        font.flavor = 'woff2'
        font.save(dest)
        size = os.path.getsize(dest)
        total += size
        faces.append((sid, cps, size))
        print('%-13s %-28s %3d signes  %6d octets' % (sid, folder, len(cps), size))
    css = ['/* BEGIN writing fonts (généré par scripts/writing/build_fonts.py : ne pas modifier à la main) */']
    for sid, cps, _ in faces:
        css.append("@font-face {\n    font-family: '%s';\n    font-style: normal;\n    font-weight: 400;\n    font-display: swap;\n"
                   "    src: url('../assets/fonts/writing/%s.woff2') format('woff2');\n    unicode-range: %s;\n}" % (FAMILY, sid, ranges(cps)))
    css.append('/* END writing fonts */')
    path = os.path.join(ROOT, 'css', 'fonts.css')
    text = open(path, encoding='utf-8').read()
    block = '\n\n'.join(css)
    if 'BEGIN writing fonts' in text:
        text = re.sub(r'/\* BEGIN writing fonts.*?END writing fonts \*/', lambda m: block, text, flags=re.S)
    else:
        text = text.rstrip('\n') + '\n\n' + block + '\n'
    open(path, 'w', encoding='utf-8').write(text)
    print('total : %d octets, %d polices' % (total, len(faces)))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/noto-cache')
