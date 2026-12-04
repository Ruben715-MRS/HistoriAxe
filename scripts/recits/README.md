# Récits : outils

- Les récits eux-mêmes sont dans `assets/recits/` : `index.json` (le catalogue) et `<id>.json` (un récit). Leur format est
  décrit en tête de `js/recitsCore.js` ; la charte d'écriture est `docs/recits-charte.md`.
- `npm test` vérifie chaque récit publié (`tests/recitsCore.test.js`) : forme, liens vers des fiches et des événements qui
  existent, durée annoncée cohérente avec le nombre de mots, images présentes.
- `cartes_constantinople.py` : refait les deux cartes de « La chute de Constantinople » (dépend de `shapely`).
- `cartes_incas.py` : refait les deux cartes de « La conquête de l’Empire inca ».
- `cartes_cuba.py` : refait les deux cartes de « La crise des missiles de Cuba ».
- `cartes_peste.py` : refait les deux cartes de « La Peste noire ».
- `cartes_jeanne.py` : refait les deux cartes du « Procès de Jeanne d’Arc ».
- `cartes_nintendo.py` : refait le schéma de la Game & Watch des « Débuts de Nintendo ».
- `cartes_berlin.py` : refait les deux cartes de « La chute du mur de Berlin ».
- `cartes_espagne_1492.py` : refait les deux cartes de « L’expulsion des Juifs d’Espagne ».
- `cartes_normandie.py` : refait les deux cartes du « Débarquement de Normandie ».
- `cartes_pereire.py` : refait la carte et le schéma des « Frères Pereire ».
- `cartes_mediques.py` : refait la carte de l’Égée et le schéma de Salamine des « Guerres médiques ».
- `cartes_apollo.py` : refait le schéma de la mission et celui de la Saturn V d’« Apollo 11 ».
