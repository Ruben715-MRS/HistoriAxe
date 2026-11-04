// Le rouleau de la Torah (js/app/torah-reader.js) : chaque ligne reste une seule ligne, avec ou sans voyelles, et le bouton
// des voyelles ne déplace pas le texte. Régression : avec les voyelles, un mot (בני, Génèse 23:3) passait à la ligne suivante
// parce que la largeur estimée au canevas dépassait la largeur réelle ; et le changement de vue déplaçait le texte.

const { test, expect } = require('./fixtures');

async function ouvrirParacha(page, nom) {
    await page.evaluate(() => {
        markRecapShownThisWeek();
        showScreen('screen-tools');
    });
    await page.evaluate(() => openTool('torahReader', 'screen-tools'));
    await page.waitForFunction(() => document.querySelectorAll('#torah-reader-body tr.tk-row').length > 0, null, { timeout: 30_000 });
    await page.evaluate(n => {
        const k = torahReaderData.parashot.findIndex(p => p.he.includes(n));
        torahReaderGo(k);
    }, nom);
    await page.waitForFunction(() => document.querySelectorAll('#torah-reader-body .tk-page').length > 0);
}

// Les boîtes (position et taille) des lignes visibles à l'écran.
async function lignesVisibles(page) {
    return page.evaluate(() => {
        const body = document.getElementById('torah-reader-body');
        const zone = body.getBoundingClientRect();
        return [...document.querySelectorAll('#torah-reader-body tr.tk-row')]
            .filter(tr => { const r = tr.getBoundingClientRect(); return r.bottom > zone.top && r.top < zone.bottom; })
            .map(tr => { const r = tr.firstChild.getBoundingClientRect(); return [tr.dataset.block, r.left.toFixed(1), r.top.toFixed(1), r.width.toFixed(1), r.height.toFixed(1)].join(','); });
    });
}

test('Tikkoun : aucune ligne ne déborde sur la suivante, avec ou sans voyelles, sur toutes les pages d\'une paracha', async ({ page }) => {
    await ouvrirParacha(page, 'חיי');
    const enroulees = await page.evaluate(() => {
        const mal = { on: [], off: [] };
        const mesurer = (noeud, vue) => {
            torahReaderApplyAnnotations(vue);
            noeud.querySelectorAll('tr.tk-row').forEach(tr => {
                const td = tr.firstChild;
                const taille = parseFloat(getComputedStyle(td).fontSize);
                td.querySelectorAll(vue === 'on' ? '.tk-on' : '.tk-off').forEach(f => {
                    const r = document.createRange();
                    r.selectNodeContents(f);
                    const centres = [...r.getClientRects()].filter(q => q.width > 0).map(q => q.top + q.height / 2);
                    // Deux lignes de texte sont distantes d'au moins une hauteur de ligne.
                    if (centres.length && Math.max(...centres) - Math.min(...centres) > 0.5 * taille) mal[vue].push(tr.dataset.block);
                });
            });
        };
        // Toutes les pages de la Torah, une à une (rendue, mesurée, libérée) : le défilement le fait au fur et à mesure.
        for (let i = 0; i < torahReaderSlots.length; i++) {
            torahReaderUnrender(i);
            torahReaderRender(i);
            mesurer(torahReaderSlots[i], 'on');
            mesurer(torahReaderSlots[i], 'off');
            torahReaderUnrender(i);
        }
        torahReaderApplyAnnotations('on');
        return mal;
    });
    expect(enroulees.on, 'lignes qui passent à la ligne suivante avec les voyelles').toEqual([]);
    expect(enroulees.off, 'lignes qui passent à la ligne suivante sans les voyelles').toEqual([]);
});

test('Tikkoun : le bouton des voyelles laisse chaque ligne exactement à la même place', async ({ page }) => {
    await ouvrirParacha(page, 'חיי');
    // On descend dans la paracha pour que des pages entières soient au-dessus de l'écran.
    await page.evaluate(() => { document.getElementById('torah-reader-body').scrollTop += 3000; });
    await page.waitForTimeout(300);
    const avec = await lignesVisibles(page);
    expect(avec.length).toBeGreaterThan(10);
    await page.locator('#torah-reader-vowels').click();
    await expect(page.locator('#screen-torah-reader')).toHaveClass(/tk-annotations-off/);
    expect(await lignesVisibles(page)).toEqual(avec);
    await page.locator('#torah-reader-vowels').click();
    await expect(page.locator('#screen-torah-reader')).toHaveClass(/tk-annotations-on/);
    expect(await lignesVisibles(page)).toEqual(avec);
});
