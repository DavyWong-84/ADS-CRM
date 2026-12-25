#!/usr/bin/env node
// Screenshot a page of the game in headless Chromium (software WebGL) and report
// console errors. Starts its own static server on a free port, so several runs can
// happen at once.
//
//   node tools/shot.cjs <target> <out.png> [options]
//
// <target> is either a page path relative to game/ (e.g. "index.html?debug=1") or a
// viewer spec in JSON (starts with "{"), which opens dev/viewer.html with that spec:
//   node tools/shot.cjs '{"style":"night","items":[{"m":"src/art/food.js","f":"dish","args":["ckt"]}]}' dev/shots/ckt.png
//
// Options:
//   --size 900x700     viewport in CSS px (default 900x700; phone: 390x844)
//   --dpr 1            device pixel ratio (default 1)
//   --wait 300         extra ms to wait after the page reports ready
//   --eval "<js>"      run in the page after ready, before the screenshot (may be async)
//   --timeout 30000    ms to wait for window.__ready === true
//   --quiet            do not print console.log lines (errors are always printed)
// Exit code 1 if the page threw, logged console errors, or never became ready.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2',
};

function serve() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  const argv = process.argv.slice(2);
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) { const k = argv[i].slice(2); if (k === 'quiet') opt.quiet = true; else opt[k] = argv[++i]; } else pos.push(argv[i]);
  }
  if (pos.length < 2) { console.error('usage: node tools/shot.cjs <target> <out.png> [--size WxH] [--dpr n] [--wait ms] [--eval js]'); process.exit(2); }
  const [target, outRel] = pos;
  const [w, h] = (opt.size || '900x700').split('x').map(Number);
  const out = path.resolve(process.cwd(), outRel);
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const url = target.trim().startsWith('{') ? base + 'dev/viewer.html?spec=' + encodeURIComponent(target) : base + target.replace(/^\//, '');

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(opt.dpr || 1) });
  let bad = 0;
  page.on('console', (m) => {
    const t = m.type();
    if (t === 'error') { bad++; console.log('[console.error] ' + m.text()); }
    else if (t === 'warning') console.log('[console.warn] ' + m.text());
    else if (!opt.quiet) console.log('[console] ' + m.text());
  });
  page.on('pageerror', (e) => { bad++; console.log('[pageerror] ' + (e.stack || e.message)); });
  page.on('requestfailed', (r) => { if (r.url().startsWith(base)) { bad++; console.log('[requestfailed] ' + r.url()); } });
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(base)) { bad++; console.log(`[http ${r.status()}] ` + r.url()); } });

  await page.goto(url, { waitUntil: 'load' });
  try {
    await page.waitForFunction('window.__ready === true', null, { timeout: Number(opt.timeout || 30000) });
  } catch { bad++; console.log('[shot] page never set window.__ready = true'); }
  if (opt.eval) {
    try { const r = await page.evaluate(`(async () => { ${opt.eval} })()`); if (r !== undefined) console.log('[eval] ' + JSON.stringify(r)); }
    catch (e) { bad++; console.log('[eval error] ' + e.message); }
  }
  await page.waitForTimeout(Number(opt.wait || 300));
  if (await page.evaluate('window.__failed === true')) bad++;
  await page.screenshot({ path: out });
  await browser.close();
  srv.close();
  console.log(`[shot] ${bad ? 'FAILED' : 'ok'} -> ${out}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
