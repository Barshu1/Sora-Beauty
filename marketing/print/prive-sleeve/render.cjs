// Renders print.html to the print PDF and proof.html to a checking PDF, plus PNG previews.
// Run from this folder: node render.cjs   (needs Playwright)
const { chromium } = require('playwright');
const path = require('path');
const here = __dirname, out = (f) => path.join(here, f);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1000, height: 1000 } });
  for (const [src, pdf] of [['print.html', 'sora-prive-sleeve-PRINT.pdf'], ['proof.html', 'sora-prive-sleeve-PROOF.pdf']]) {
    await p.goto('file://' + out(src)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    await p.pdf({ path: out(pdf), preferCSSPageSize: true, printBackground: true });
  }
  // previews of each proof page
  const q = await b.newPage({ viewport: { width: 703, height: 628 }, deviceScaleFactor: 2 }); // 186x166mm at 96dpi
  await q.goto('file://' + out('proof.html')); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(800);
  const pages = await q.$$('.page');
  for (let i = 0; i < pages.length; i++) await pages[i].screenshot({ path: out(['preview-outside.png', 'preview-inside.png'][i]) });
  await b.close();
})();
