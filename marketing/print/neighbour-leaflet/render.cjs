// Renders each print-*.html to a 2-page print PDF (154 x 216 mm incl. 3 mm bleed) plus PNG previews trimmed to A5.
// Run from this folder: node render.cjs   (needs Playwright)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const here = __dirname, out = (f) => path.join(here, f);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const files = fs.readdirSync(here).filter(f => /^print-.*\.html$/.test(f));
  for (const f of files) {
    await p.goto('file://' + out(f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    await p.pdf({ path: out('sora-leaflet-' + f.slice(6, -5) + '-PRINT.pdf'), preferCSSPageSize: true, printBackground: true });
  }
  // previews, trimmed to A5 (bleed cut off), from the gym version
  const mm = 96 / 25.4, q = await b.newPage({ viewport: { width: 600, height: 840 }, deviceScaleFactor: 2.5 });
  await q.goto('file://' + out('print-gym.html')); await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(800);
  const pages = await q.$$('.page');
  for (let i = 0; i < 2; i++) {
    const bb = await pages[i].boundingBox();
    await q.screenshot({ fullPage: true, path: out(['preview-front.png', 'preview-back.png'][i]), clip: { x: bb.x + 3 * mm, y: bb.y + 3 * mm, width: 148 * mm, height: 210 * mm } });
  }
  await b.close();
})();
