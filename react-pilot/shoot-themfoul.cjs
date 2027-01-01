const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = '/workspace/derby/work/react-pilot/dist-mock';
const OUT = '/workspace/derby/mock2/sheet2'; fs.mkdirSync(OUT, { recursive: true });
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.startsWith('/yaffo-mock/')) p = p.slice('/yaffo-mock'.length);
  const f = path.join(root, p === '/' ? 'index.html' : p);
  try { const b = fs.readFileSync(f); res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream'); res.end(b); } catch { res.writeHead(404); res.end('nf'); }
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  for (const scheme of ['light','dark']) {
    const c = await b.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2, colorScheme: scheme, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    await p.goto(url + '#/games/2026-12-30-ibba1507955/players', { waitUntil: 'networkidle' });
    await p.waitForTimeout(700);
    await p.click('.rs-ttoggle .them'); await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(OUT, `themtbl-390-${scheme}.png`), clip: { x: 0, y: 200, width: 390, height: 560 } });
    await p.click('.rs-namebtn >> nth=0'); await p.waitForTimeout(700);
    const d = await p.$('dialog.rs-sheet');
    await d.screenshot({ path: path.join(OUT, `themsheet-foul-390-${scheme}.png`) });
    await c.close();
  }
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
