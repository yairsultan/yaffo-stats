const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = '/workspace/derby/work/react-pilot/dist-mock';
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
  for (const w of [390,360]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: true, hasTouch: true });
    const p = await c.newPage();
    await p.goto(url + '#/players/' + encodeURIComponent('י. שטרית'), { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    const info = await p.evaluate(() => {
      const t = document.querySelector('.rp-tbl');
      const wrap = document.querySelector('.rp-tblwrap');
      const ths = [...t.querySelectorAll('thead th')].map(th => ({ c: th.className, txt: th.textContent, x: Math.round(th.getBoundingClientRect().x), w: Math.round(th.getBoundingClientRect().width) }));
      return { dir: getComputedStyle(t).direction, tableW: Math.round(t.getBoundingClientRect().width), wrapW: Math.round(wrap.getBoundingClientRect().width), ths };
    });
    console.log(w, JSON.stringify(info));
    await c.close();
  }
  await b.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
