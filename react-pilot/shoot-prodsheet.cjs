const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = '/workspace/derby/mock2/prodsheet';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  await p.goto('https://yairsultan.github.io/yaffo-stats/?cb=' + Date.now() + '#/games/2026-12-30-ibba1507955/players', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const btns = await p.$$('button, [role="button"], .rs-namebtn, tr');
  console.log('rows', btns.length);
  // try clicking the second player row
  const row = await p.$('tr:nth-child(2) button') || await p.$('tr:nth-child(2)');
  if (row) await row.click();
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(OUT, 'prod-sheet-390.png'), fullPage: true });
  console.log('shot done');
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
