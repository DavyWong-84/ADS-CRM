#!/usr/bin/env node
// The portraits of the staff (src/game/staff.js: STAFF_NAMES x GRADES), taken from the models of dev/staff/ in headless
// Chromium through dev/staff/staff.html. Software GL: a picture takes some seconds.
//   node tools/staffshots.cjs                  all sixty again
//   node tools/staffshots.cjs 3 7-4 x-0        only these: a person in every grade, one picture, one grade of everybody
//     -> assets/staff/<face>-<grade>.webp      256x256, transparent, at most 12 KB (13 for the highest grade, all sixty under 700 KB)
//   Drawn at four times the size and scaled down, saved with the highest quality that fits.
//   The rays behind the highest grade are only in the PNGs; --rays writes them alone, as rays.webp, for a page to use.
//   --out dir   somewhere else; --png  as PNG and --size 512  larger, to look at; --pages 2  two at once
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..'), PEOPLE = 12, GRADES = 5, LIMIT = [12, 12, 12, 12, 13].map((kb) => kb * 1024);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
const args = process.argv.slice(2), take = (name, otherwise) => { const at = args.indexOf(name); return at < 0 ? otherwise : args.splice(at, 2)[1]; };
const out = path.resolve(take('--out', path.join(ROOT, 'assets/staff'))), size = Number(take('--size', 256)), pages = Number(take('--pages', 1)), view = JSON.parse(take('--view', '{}'));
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

const wanted = (face, grade) => !only.length || only.some((arg) => { const [f, g] = arg.split('-'); return (f === 'x' || Number(f) === face) && (g === undefined || Number(g) === grade); });

(async () => {
  const jobs = [];
  for (let face = 0; face < PEOPLE; face++) for (let grade = 0; grade < GRADES; grade++) if (wanted(face, grade)) jobs.push([face, grade]);
  fs.mkdirSync(out, { recursive: true });
  const srv = await serve(), browser = await chromium.launch();
  let bad = 0;
  const work = async () => {
    const page = await browser.newPage();
    page.setDefaultTimeout(0);
    page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('[console.error] ' + m.text()); } });
    page.on('pageerror', (e) => { bad++; console.log('[pageerror] ' + (e.stack || e.message)); });
    await page.goto(`http://127.0.0.1:${srv.address().port}/dev/staff/staff.html`);
    await page.waitForFunction('window.__ready === true', null, { timeout: 8000 });
    if (args.includes('--rays')) { fs.writeFileSync(path.join(out, 'rays.webp'), Buffer.from((await page.evaluate(() => window.shots.rays(128))).split(',')[1], 'base64')); jobs.length = 0; }
    for (let job; (job = jobs.shift());) {
      const [face, grade] = job, t0 = Date.now(), file = path.join(out, `${face}-${grade}.${png ? 'png' : 'webp'}`);
      const { url, q } = await page.evaluate(([f, g, w, limit, asPng, o]) => window.shots.picture(f, g, w, limit, asPng, o), [face, grade, size, LIMIT[grade], png, view]);
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
      console.log(`${path.basename(file)}  ${(fs.statSync(file).size / 1024).toFixed(1)} KB  q ${q.toFixed(2)}  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(pages, 2, jobs.length) }, work));
  await browser.close();
  srv.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
