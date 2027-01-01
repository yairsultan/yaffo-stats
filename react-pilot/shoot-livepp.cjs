const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = '/workspace/derby/mock2/livepp'; fs.mkdirSync(OUT, { recursive: true });
const B = s => `https://yairsultan.github.io/yaffo-mock/?cb=${Date.now()}${s}`;
(async () => {
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  for (const scheme of ['light','dark']) for (const w of [390,360]) {
    const c = await b.newContext({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 2, colorScheme: scheme, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    for (const [who, tag] of [['י. שטרית','sh'],['א. שטרוזברג','str']]) {
      await p.goto(B(`#/players/${encodeURIComponent(who)}`), { waitUntil: 'networkidle' });
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(OUT, `pp-${tag}-${w}-${scheme}.png`), fullPage: true });
    }
    await p.goto(B('#/games/2026-12-30-ibba1507955/players'), { waitUntil: 'networkidle' });
    await p.waitForTimeout(900);
    await p.click('.rs-ttoggle .them'); await p.waitForTimeout(700);
    await p.click('.rs-namebtn >> nth=0'); await p.waitForTimeout(800);
    const d = await p.$('dialog.rs-sheet');
    await d.screenshot({ path: path.join(OUT, `themsheet-${w}-${scheme}.png`) });
    await c.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
