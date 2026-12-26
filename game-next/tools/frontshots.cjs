#!/usr/bin/env node
// Pictures of the player's growing shop (src/art/front/front.js), taken in headless Chromium
// through the dev page dev/growth/growth.html. Rendering is software GL: a picture takes a few
// seconds.
//
// The small pictures of the UI, all of them again:
//   node tools/frontshots.cjs assets            36 decorations + 4 fronts
//   node tools/frontshots.cjs assets hawker-3 daichow      only these prizes / venues
//     -> assets/decor/<prizeId>-<0|1|2>.webp   256x256, at most 14 KB
//     -> assets/front/<stage>.webp             480x360, at most 40 KB, the venue at its best
//   Drawn at twice the size and scaled down, saved with the highest quality that fits.
//
// Any state of the shop, with its numbers (triangles, draw calls without the shadow map, point
// lights, build time in ms):
//   node tools/frontshots.cjs --stage daichow --decor "kopitiam-3:1,daichow-3:0" --size 390x844 --out file.png
//   Options: --focus <prizeId>  close-up of one prize     --boss <outfit>  another figure as the 头家
//            --time 3.2         after so many seconds of moving life
//            --swap "daichow-3:2,daichow-3:-,daichow-3:1"   setDecor() calls after building (- = none)
//   Several in one run: --list file.json, an array of objects with the same names.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const STAGES = ['hawker', 'kopitiam', 'daichow', 'restaurant'];
const PRIZES = STAGES.flatMap((s) => [3, 6, 9].map((n) => `${s}-${n}`));

const serve = () => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});

const parse = (s) => Object.fromEntries((s || '').split(',').filter(Boolean).map((x) => { const [id, v] = x.split(':'); return [id, Number(v)]; }));
const save = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };

// Two bulbs on a long wire are specks in a picture of the whole: theirs leaves the middle of the
// wire out. Pieces of the canvas put side by side: [x, width] each, and the top; in parts of its size.
const PIECES = { 'hawker-9-0': { top: 0.3, parts: [[0.107, 0.25], [0.643, 0.25]] } };

// The canvas scaled to w x h as webp, as good as `limit` bytes allow.
const shrink = ([w, h, limit, pieces]) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'), c = document.getElementById('c'); x.imageSmoothingQuality = 'high';
  if (pieces) {
    const all = pieces.parts.reduce((sum, [, width]) => sum + width, 0);
    let at = 0;
    for (const [from, width] of pieces.parts) { x.drawImage(c, from * c.width, pieces.top * c.height, width * c.width, all * c.height, at, 0, (width / all) * w, h); at += (width / all) * w; }
  } else x.drawImage(c, 0, 0, w, h);
  for (let q = 0.92; ; q -= 0.04) { const url = cv.toDataURL('image/webp', q); if (url.length * 0.75 <= limit || q < 0.3) return { url, q }; }
};

async function assets(page, only) {
  const wanted = (id) => !only.length || only.includes(id);
  for (const id of PRIZES) if (wanted(id)) for (const v of [0, 1, 2]) {
    await page.evaluate(([i, n]) => window.viewer.prize(i, n, 512), [id, v]);
    const { url, q } = await page.evaluate(shrink, [256, 256, 14 * 1024, PIECES[`${id}-${v}`]]), file = path.join(ROOT, 'assets/decor', `${id}-${v}.webp`);
    save(file, url); console.log(`${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB  q ${q.toFixed(2)}`);
  }
  for (const stage of STAGES) if (wanted(stage)) {
    const decor = Object.fromEntries(PRIZES.slice(0, STAGES.indexOf(stage) * 3 + 3).map((id) => [id, 2]));
    await page.evaluate(async ([s, d]) => { await window.viewer.build({ stage: s, decor: d }); window.viewer.draw(960, 720, { zoom: 0.78, cy: 0.49 }); }, [stage, decor]); // from the feet of the customers to the roof
    const { url, q } = await page.evaluate(shrink, [480, 360, 40 * 1024]), file = path.join(ROOT, 'assets/front', `${stage}.webp`);
    save(file, url); console.log(`${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB  q ${q.toFixed(2)}`);
  }
}

async function states(page, list) {
  for (const s of list) {
    const [w, h] = (s.size || '390x844').split('x').map(Number);
    const swaps = (s.swap || '').split(',').filter(Boolean).map((x) => { const [id, v] = x.split(':'); return [id, v === '-' ? null : Number(v)]; });
    const r = await page.evaluate(async ([st, size, sw, time, focus]) => {
      await window.viewer.build(st);
      const swapped = sw.map(([id, v]) => window.viewer.setDecor(id, v).ms);
      if (time !== null) window.viewer.update(time);
      window.viewer.draw(size[0], size[1], { focus });
      return { ...window.viewer.stats(), ...(sw.length ? { swapped } : {}), url: window.viewer.url() };
    }, [{ stage: s.stage || 'hawker', decor: typeof s.decor === 'object' ? s.decor : parse(s.decor), boss: s.boss }, [w, h], swaps, s.time === undefined ? null : Number(s.time), s.focus || null]);
    const { url, ...stats } = r;
    if (s.out) save(path.resolve(process.cwd(), s.out), url);
    console.log(`${s.stage || 'hawker'} ${typeof s.decor === 'object' ? JSON.stringify(s.decor) : s.decor || '-'} ${JSON.stringify(stats)}${s.out ? ' -> ' + s.out : ''}`);
  }
}

(async () => {
  const pos = [], opt = {}, argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else pos.push(argv[i]); }
  if (!pos.length && !opt.list && !opt.stage) { console.error('usage: see the head of tools/frontshots.cjs'); process.exit(2); }
  const srv = await serve(), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 512, height: 512 } });
  let bad = 0;
  page.setDefaultTimeout(0);
  page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('[console.error] ' + m.text()); } });
  page.on('pageerror', (e) => { bad++; console.log('[pageerror] ' + (e.stack || e.message)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/dev/growth/growth.html?idle=1&bare=1`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 30000 });
  if (!await page.evaluate(() => [...document.fonts].some((f) => f.status === 'loaded'))) console.log('[warning] the lettering font did not load: signs are drawn in a stand-in');
  if (pos[0] === 'assets') await assets(page, pos.slice(1));
  else await states(page, opt.list ? JSON.parse(fs.readFileSync(opt.list, 'utf8')) : [opt]);
  await browser.close();
  srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
