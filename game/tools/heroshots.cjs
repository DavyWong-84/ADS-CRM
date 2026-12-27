#!/usr/bin/env node
// The pictures of the 头家's own page (src/ui/heropanel.js: figurePicture, lookPicture), taken from the
// models in headless Chromium through dev/hero/hero.html. Software GL: a picture takes a few seconds.
//   node tools/heroshots.cjs                     all of them again
//   node tools/heroshots.cjs mei lin/figure-batik gold   only these (a person, one picture, the id of a look)
//     -> assets/hero/<who>/figure-<outfit>.webp   420x560, transparent, at most 45 KB, one of the four
//        people (src/art/persons.js) full length, all to the same scale
//     (assets/hero/figure-<outfit>.webp are the pictures from when there was only 光头叔: nothing makes them any more)
//     -> assets/hero/<look>.webp            256x256, transparent, at most 16 KB, a wok or clothes alone
//   Drawn at twice the size and scaled down, saved with the highest quality that fits.
//   --out dir   somewhere else; --png  as PNG, to look at
const http = require('http');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp' };
const args = process.argv.slice(2), at = args.indexOf('--out'), out = at < 0 ? path.join(ROOT, 'assets/hero') : path.resolve(args.splice(at, 2)[1]);
const png = args.includes('--png'), only = args.filter((arg) => !arg.startsWith('--'));

const serve = () => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});

// The canvas scaled to w x h, as good as `limit` bytes allow.
const shrink = ([w, h, limit, asPng]) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
  x.drawImage(document.getElementById('c'), 0, 0, w, h);
  if (asPng) return { url: cv.toDataURL('image/png'), q: 1 };
  for (let q = 0.94; ; q -= 0.03) { const url = cv.toDataURL('image/webp', q); if (url.length * 0.75 <= limit || q < 0.3) return { url, q }; }
};

(async () => {
  const { LOOKS } = await import(pathToFileURL(path.join(ROOT, 'src/game/powers.js')).href);
  const { CHARACTER_ORDER } = await import(pathToFileURL(path.join(ROOT, 'src/game/hero.js')).href);
  const outfits = Object.keys(LOOKS).filter((id) => LOOKS[id].slot === 'outfit');
  const pictures = [
    ...CHARACTER_ORDER.flatMap((who) => outfits.map((id) => ({ name: `${who}/figure-${id}`, draw: ['figure', id, 840, 1120, who], size: [420, 560, 45 * 1024] }))),
    ...Object.keys(LOOKS).map((id) => ({ name: id, draw: ['item', id, 512], size: [256, 256, 16 * 1024] })),
  ].filter(({ name }) => !only.length || only.includes(name) || only.includes(name.split('/')[0]));
  const srv = await serve(), browser = await chromium.launch(), page = await browser.newPage();
  let bad = 0;
  page.setDefaultTimeout(0);
  page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('[console.error] ' + m.text()); } });
  page.on('pageerror', (e) => { bad++; console.log('[pageerror] ' + (e.stack || e.message)); });
  await page.goto(`http://127.0.0.1:${srv.address().port}/dev/hero/hero.html`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 30000 });
  for (const { name, draw, size } of pictures) {
    await page.evaluate(([kind, ...rest]) => window.shots[kind](...rest), draw);
    const { url, q } = await page.evaluate(shrink, [...size, png]), file = path.join(out, `${name}.${png ? 'png' : 'webp'}`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(`${path.relative(ROOT, file)}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB  q ${q.toFixed(2)}`);
  }
  await browser.close();
  srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
