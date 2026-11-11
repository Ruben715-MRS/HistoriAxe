// Lisibilité du texte posé directement sur le fond d'écran (étape 3).
// Les teintes sont lues dans css/style.css, pour que le test suive le CSS réel.
// Seuil WCAG AA : 4,5:1 pour le texte courant. Le texte des cartes est posé sur
// leur propre surface et n'est pas concerné ici ; e2e/contrastes.spec.js le couvre.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');

function hex(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); }
function lum(c) {
    const [r, g, b] = c.map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
}
function stops(selector) {
    const re = new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{ --wp-from: (#[0-9A-Fa-f]{6}); --wp-to: (#[0-9A-Fa-f]{6}); \\}');
    const m = css.match(re);
    assert.ok(m, `teintes introuvables : ${selector}`);
    return [hex(m[1]), hex(m[2])];
}

// Couleurs de texte réelles : --text-dark et --muted-text (clair), leurs variantes sombres.
const TEXTS = {
    light: { text: hex('#141d23'), muted: hex('#646464') },
    dark: { text: hex('#F2F4F7'), muted: hex('#9AA4AD') },
};
const WALLPAPERS = ['sand', 'sky', 'sage', 'slate'];

for (const theme of ['light', 'dark']) {
    for (const w of WALLPAPERS) {
        test(`fond « ${w} » en thème ${theme} : texte lisible sur tout le dégradé`, () => {
            const sel = theme === 'light' ? `html[data-wallpaper="${w}"]` : `:root[data-theme="dark"][data-wallpaper="${w}"]`;
            const [from, to] = stops(sel);
            for (const [name, colour] of Object.entries(TEXTS[theme])) {
                for (const [stop, bg] of [['début', from], ['fin', to]]) {
                    const r = ratio(colour, bg);
                    assert.ok(r >= 4.5, `${name} sur ${w} (${stop}) : ${r.toFixed(2)}:1, il faut 4,5:1`);
                }
            }
        });
    }
}
