#!/usr/bin/env node
// The picture of the street on the home page and the shops that are laid over it, taken in
// headless Chromium through dev/town/town.html (software GL).
//
//   node tools/townshots.cjs assets [town] [hawker-open ...]   the pictures of the game, all or some
//     -> assets/town/town.webp              900x1950, the street with its four empty lots
//     -> assets/town/<shop>-<state>.webp    transparent, cut to shops[id].box of src/ui/townplan.js
//   node tools/townshots.cjs look out.png "hawker=open,daichow=site" [x,y,w,h] [scale]   any state, as a PNG
//   node tools/townshots.cjs measure        what each shop covers, to choose the boxes by
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/town');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const IDS = ['hawker', 'kopitiam', 'daichow', 'restaurant'], STATES = ['site', 'open', 'grand'];
const LIMIT = { town: 260 * 1024, shop: 55 * 1024 };

const serve = () => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});
const save = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); return Math.round(fs.statSync(file).size / 1024); };

// In the page: a canvas as webp, as good as `limit` bytes allow.
const PAGE = () => {
  window.webp = (cv, limit) => { for (let q = 0.9; ; q -= 0.03) { const url = cv.toDataURL('image/webp', q); if (url.length * 0.75 <= limit || q < 0.3) return { url, q: +q.toFixed(2) }; } };
  // What has to be laid over `base` so that `shop` comes out: the shop itself opaque, its light and
  // shadow on the ground as thin as they can be, nothing at all at the edges of the box.
  window.overlay = (base, shop, mask) => {
    const w = base.width, h = base.height, get = (c) => c.getContext('2d').getImageData(0, 0, w, h).data, B = get(base), P = get(shop), M = get(mask), out = new ImageData(w, h), O = out.data, need = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      let a = 0, most = 0;
      for (let c = 0; c < 3; c++) { const b = B[i * 4 + c], s = P[i * 4 + c], d = s - b; most = Math.max(most, Math.abs(d)); a = Math.max(a, d > 0 ? d / (255 - b + 1) : -d / (b + 1)); }
      need[i] = Math.max(M[i * 4] / 255, most < 3 ? 0 : Math.min(1, a * 1.35 + 0.02));
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, edge = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / 14); let a = need[i] * edge; a = Math.round(a * 32) / 32;
      if (!a) continue;
      O[i * 4 + 3] = Math.round(a * 255);
      for (let c = 0; c < 3; c++) O[i * 4 + c] = Math.max(0, Math.min(255, (P[i * 4 + c] - (1 - need[i]) * B[i * 4 + c]) / Math.max(need[i], 1 / 32)));
    }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(out, 0, 0); return cv;
  };
};

(async () => {
  const [mode, ...rest] = process.argv.slice(2);
  if (!['assets', 'look', 'measure'].includes(mode)) { console.error('usage: see the head of tools/townshots.cjs'); process.exit(2); }
  const { TOWN } = await import(path.join(ROOT, 'src/ui/townplan.js'));
  const srv = await serve(), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  let bad = 0; const t0 = Date.now(), log = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`);
  page.setDefaultTimeout(0);
  page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('[console.error] ' + m.text()); } });
  page.on('pageerror', (e) => { bad++; console.log('[pageerror] ' + (e.stack || e.message)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/dev/town/town.html?idle=1`);
  await page.waitForFunction('window.__ready === true'); await page.evaluate(PAGE);
  if (!await page.evaluate(() => [...document.fonts].some((f) => f.status === 'loaded'))) log('[warning] the lettering font did not load: signs are drawn in a stand-in');
  log('built');
  if (mode === 'look') {
    const [file, states = '', rect, ss] = rest;
    const url = await page.evaluate(async ([st, r, k]) => { await window.town.set(st); return window.town.render(r, k).toDataURL('image/png'); }, [Object.fromEntries(states.split(',').filter(Boolean).map((s) => s.split('='))), rect && rect !== '-' ? rect.split(',').map(Number) : null, Number(ss) || 1]);
    log(`${save(path.resolve(process.cwd(), file), url)} KB -> ${file} ${JSON.stringify(await page.evaluate(() => window.town.stats()))}`);
  } else if (mode === 'measure') {
    for (const id of IDS) for (const state of STATES) {
      const r = await page.evaluate(async ([i, s]) => {
        await window.town.set({ [i]: s }); const cv = window.town.mask(i, [0, 0, 900, 1950], 1), d = cv.getContext('2d').getImageData(0, 0, 900, 1950).data; let a = 900, b = 1950, c = 0, e = 0;
        for (let y = 0; y < 1950; y++) for (let x = 0; x < 900; x++) if (d[(y * 900 + x) * 4] > 60) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); e = Math.max(e, y); }
        return [a, b, c, e];
      }, [id, state]);
      log(`${id} ${state} left ${r[0]} top ${r[1]} right ${r[2]} bottom ${r[3]}`);
    }
  } else {
    const wanted = (n) => !rest.length || rest.includes(n) || rest.includes(n.split('-')[0]);
    if (wanted('town')) {
      const { url, q } = await page.evaluate(async (limit) => { await window.town.set({}); return window.webp(window.town.render(null, 2), limit); }, LIMIT.town);
      log(`town ${save(path.join(OUT, 'town.webp'), url)} KB, quality ${q}`);
    }
    for (const id of IDS) for (const state of STATES) if (wanted(`${id}-${state}`)) {
      const { url, q } = await page.evaluate(async ([i, s, box, limit]) => {
        await window.town.set({}); const base = window.town.render(box, 2); await window.town.set({ [i]: s });
        return window.webp(window.overlay(base, window.town.render(box, 2), window.town.mask(i, box, 2)), limit);
      }, [id, state, TOWN.shops[id].box, LIMIT.shop]);
      log(`${id}-${state} ${save(path.join(OUT, `${id}-${state}.webp`), url)} KB, quality ${q}`);
    }
  }
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
