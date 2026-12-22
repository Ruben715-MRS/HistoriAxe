// Produit assets/lecons/index.json à partir des leçons écrites (assets/lecons/<classe>/<id>.json).
// L'ordre des leçons d'une classe est celui du programme officiel : il est fixé ici. Usage : node scripts/lecons/construire_index.js
const fs = require('node:fs');
const path = require('node:path');
const LeconsCore = require('../../js/leconsCore.js');

const ORDRE = {
    '6e': [
        'debuts-humanite', 'revolution-neolithique', 'premiers-etats',
        'cites-grecques', 'athenes', 'rome-mythe', 'monotheisme-juif', 'empire-romain', 'chretiens-empire', 'route-soie-han',
        'metropoles-habitants', 'ville-demain', 'fortes-contraintes', 'espaces-agricoles', 'littoral-portuaire', 'littoral-touristique',
        'population-mondiale', 'occuper-espace',
        'representer', 'laicite-ecole', 'vie-privee'
    ],
    '5e': [
        'byzance-carolingiens', 'islam-bagdad', 'ordre-seigneurial', 'societe-urbaine', 'etat-monarchique',
        'charles-quint-soliman', 'humanisme-reformes', 'roi-absolu',
        'croissance-demographique', 'richesse-pauvrete', 'energie-eau', 'alimentation', 'changement-climatique', 'risques',
        'egalite-femmes-hommes', 'discriminations-harcelement', 'solidarite'
    ],
    '4e': [
        'traites-negoces', 'lumieres', 'revolution-francaise', 'napoleon-empire', 'revolution-industrielle', 'europe-nations',
        'conquetes-coloniales', 'voter-1815-1870', 'troisieme-republique', 'conditions-feminines',
        'urbanisation', 'villes-connectees', 'migrations', 'tourisme', 'mers-oceans', 'etats-unis', 'afrique-ouest',
        'libertes', 'justice', 'defense-securite'
    ],
    '3e': [
        'premiere-guerre', 'entre-deux-guerres', 'seconde-guerre', 'france-occupee',
        'independances', 'guerre-froide', 'projet-europeen', 'monde-apres-1989',
        'refonder-republique', 'cinquieme-republique', 'societe-1950-1980',
        'aires-urbaines', 'espaces-productifs', 'faibles-densites', 'amenager', 'outre-mer', 'union-europeenne', 'france-europe-monde',
        'regles-democratie', 'opinion-information', 'engagement'
    ],
    '2de': [
        'periodisation', 'athenes-pericles', 'rome-auguste-constantin', 'mediterranee-medievale',
        'ouverture-atlantique', 'renaissance-humanisme', 'reformes-religieuses',
        'affirmation-etat', 'louis-xiv', 'modele-britannique', 'etats-unis-naissance', 'sciences-lumieres', 'societe-ordres',
        'risques-monde', 'ressources-pression', 'france-milieux', 'demographie-monde', 'developpement-inegalites', 'france-inegalites',
        'migrations-monde', 'tourisme-monde', 'france-mobilites', 'afrique-australe',
        'etat-de-droit', 'liberte-information', 'environnement-droits'
    ],
    '1re': [
        'revolution-nation', 'napoleon-nation', 'europe-1815-1848', 'seconde-republique-empire', 'industrialisation-france', 'france-nouveaux-etats',
        'projet-republicain', 'societe-1914', 'metropole-colonies', 'embrasement-mondial', 'civils-guerre', 'sortir-guerre',
        'metropoles-monde', 'metropoles-mutation', 'france-metropolisation', 'production-monde', 'littoralisation-flux', 'france-systemes-productifs',
        'ruraux-monde', 'conflits-usages', 'france-ruraux', 'chine-developpement', 'chine-ressources', 'chine-recompositions',
        'cohesion-sociale', 'societe-inclusive', 'republique-nation', 'defense-numerique'
    ],
    'Tle': [
        'crise-1929', 'reponses-crise', 'totalitarismes', 'marche-guerre', 'guerre-mondiale-1939-1945', 'genocides-nazis', 'france-guerre',
        'nouvel-ordre-1945', 'monde-bipolaire', 'tiers-monde', 'france-decolonisation', 'debuts-cinquieme-republique',
        'grands-equilibres', 'fin-urss', 'france-1974-1988',
        'rapports-puissance', 'gouvernance-mondiale', 'europe-depuis-1992', 'republique-depuis-1990',
        'mers-mondialisation', 'mers-rivalites', 'france-maritime',
        'territoires-mondialisation', 'cooperations-tensions', 'france-rayonnement',
        'ue-cohesion-competitivite', 'ue-ouverture', 'frontieres-france',
        'france-lignes-force', 'france-recompositions',
        'debat-democratique', 'participer', 'deliberer-institutions', 'decider-europe-monde'
    ],
    'HGGSP-1re': [
        'democratie-regimes', 'democratie-directe-representative', 'democraties-avancees-reculs', 'ue-democratie',
        'puissance-notions', 'puissances-essor-declin', 'puissance-formes-indirectes', 'puissance-etats-unis',
        'frontieres-monde', 'tracer-frontieres', 'frontieres-debat', 'frontieres-ue',
        's-informer-aujourdhui', 'revolutions-information', 'information-liberte-controle', 'information-internet',
        'etats-religions', 'pouvoir-religion-empires', 'secularisations-turquie-etats-unis', 'inde-etat-religions'
    ],
    'HGGSP-Tle': [
        'ocean-espace-specificites', 'course-espace-puissance-mer', 'cooperer-espace-mers', 'chine-espace-mers',
        'conflits-typologie', 'clausewitz-guerres-irregulieres', 'construire-la-paix', 'moyen-orient-conflits',
        'histoire-memoire-justice', 'memoires-1914-algerie', 'juger-rwanda-yougoslavie', 'memoires-genocide-juifs-tsiganes',
        'patrimoine-notion', 'patrimoine-usages-politiques', 'patrimoine-tensions', 'france-patrimoine',
        'environnement-notion', 'exploiter-proteger-milieux', 'climat-histoire-accords', 'etats-unis-environnement',
        'societe-connaissance', 'produire-diffuser-savoirs', 'connaissance-secret-puissance', 'cyberespace-enjeux'
    ]
};
const dir = path.resolve(__dirname, '../../assets/lecons');

function construire() {
    return { lecons: Object.keys(ORDRE).flatMap((classe) => ORDRE[classe].map((id) => LeconsCore.entry(JSON.parse(fs.readFileSync(path.join(dir, classe, id + '.json'), 'utf8'))))) };
}

module.exports = { ORDRE, construire };
if (require.main === module) {
    const index = construire();
    fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(index, null, 2) + '\n');
    console.log(index.lecons.map((l) => l.minutes + ' min  ' + l.id).join('\n'));
}
