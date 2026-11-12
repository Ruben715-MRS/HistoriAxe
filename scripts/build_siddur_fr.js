#!/usr/bin/env node
'use strict';
// Assemble la traduction française optionnelle du siddour : scripts/siddur-fr/<id>.json ({ "indice du segment": "texte français" })
// devient data/siddur/fr/<id>.json, chaque traduction étant liée au texte hébreu (empreinte sans voyelles) pour qu'elle ne soit
// jamais affichée en face d'un autre segment si le texte source est régénéré. Écrit aussi data/siddur/fr/index.json (couverture).
const fs = require('fs');
const path = require('path');
const SiddurCore = require('../js/siddurCore.js');

const SRC = path.resolve(__dirname, 'siddur-fr');
const DATA = path.resolve(__dirname, '..', 'data', 'siddur');
const OUT = path.join(DATA, 'fr');

const fingerprint = SiddurCore.fingerprint;

// Les segments identiques d'une section à l'autre (Chéma, Qaddich, Amida des trois prières…) : on traduit une fois, la traduction est reprise partout.
function sharedTranslations() {
    const shared = {};
    for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith('.json')).sort()) {
        const id = file.replace(/\.json$/, '');
        const section = JSON.parse(fs.readFileSync(path.join(DATA, id + '.json'), 'utf8'));
        const src = JSON.parse(fs.readFileSync(path.join(SRC, file), 'utf8'));
        for (const [i, fr] of Object.entries(src)) {
            const seg = section.segments[Number(i)];
            if (seg === undefined) continue;
            const text = SiddurCore.stripNiqqud(SiddurCore.plain(SiddurCore.parse(seg))).replace(/\s+/g, ' ').trim();
            if (text.split(' ').length >= 5 && !shared[fingerprint(seg)]) shared[fingerprint(seg)] = fr;
        }
    }
    return shared;
}

function build() {
    fs.mkdirSync(OUT, { recursive: true });
    const shared = sharedTranslations();
    const index = { v: 1, sections: {} };
    const sections = fs.readdirSync(DATA).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => f.replace(/\.json$/, '')).sort();
    for (const id of sections) {
        const section = JSON.parse(fs.readFileSync(path.join(DATA, id + '.json'), 'utf8'));
        const file = id + '.json';
        const src = fs.existsSync(path.join(SRC, file)) ? JSON.parse(fs.readFileSync(path.join(SRC, file), 'utf8')) : {};
        section.segments.forEach((seg, k) => {
            const h = fingerprint(seg);
            if (src[k] === undefined && shared[h]) src[k] = shared[h];
        });
        if (!Object.keys(src).length) continue;
        const t = {};
        let n = 0;
        for (const [i, fr] of Object.entries(src)) {
            const k = Number(i);
            if (!Number.isInteger(k) || k < 0 || k >= section.segments.length) throw new Error(`${id} : segment ${i} inexistant`);
            if (typeof fr !== 'string' || !fr.trim()) throw new Error(`${id} : traduction vide au segment ${i}`);
            t[k] = [fingerprint(section.segments[k]), fr.trim()];
            n++;
        }
        fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ v: 1, id, t }));
        index.sections[id] = n;
    }
    fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));
    console.log(`Traduction : ${Object.keys(index.sections).length} sections traduites.`);
}
if (require.main === module) build();
module.exports = { fingerprint };
