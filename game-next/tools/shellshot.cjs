#!/usr/bin/env node
// Pictures of the menus on a made-up save (dev/shell.html), a second or two each, no 3D.
//   node tools/shellshot.cjs <out dir> [--size 390x844] [--lang zh] [--wait 300] name=query ...
//     e.g.  node tools/shellshot.cjs /tmp/x home=show=home "hero=show=hero&save=late"
//   Prints every error of the page, and what is wider than the screen or cut off: text that does not
//   fit its box, buttons under 40 px, and what has to be scrolled. Exit code 1 when the page had an error.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const args = process.argv.slice(2), option = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args.splice(i, 2)[1]; };
const [width, height] = option('size', '390x844').split('x').map(Number), lang = option('lang', 'zh'), wait = Number(option('wait', 300)), out = args.shift();

const audit = () => {
  const found = [], W = innerWidth, name = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} "${(el.textContent || '').trim().slice(0, 24)}"`;
  const covered = (el) => { const r = el.getBoundingClientRect(), top = document.elementFromPoint(Math.min(W - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); return !top || !(el.contains(top) || top.contains(el)); };
  for (const el of document.querySelectorAll('#ui *')) {
    if (!el.checkVisibility()) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.width < 1 || r.bottom < 0 || r.top > innerHeight) continue;
    const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (text && (r.left < -1 || r.right > W + 1) && !el.closest('[data-may-overflow]')) found.push('OUTSIDE ' + name(el));
    if (text && cs.overflow !== 'visible' && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2) && !['auto', 'scroll'].includes(cs.overflowY)) found.push('CUT OFF ' + name(el));
    if (el.tagName === 'BUTTON' && !covered(el) && (r.height < 40 || r.width < 40)) found.push(`SMALL BUTTON ${Math.round(r.width)}x${Math.round(r.height)} ` + name(el));
    if (text && parseFloat(cs.fontSize) < 11) found.push(`TINY TEXT ${cs.fontSize} ` + name(el));
  }
  // what has to be scrolled, and by how much: a page that nearly fits should fit
  for (const el of document.querySelectorAll('#ui *')) {
    if (!el.checkVisibility()) continue;
    const flow = getComputedStyle(el).overflowY;
    if ((flow === 'auto' || flow === 'scroll') && el.scrollHeight > el.clientHeight + 1) found.push(`SCROLLS ${el.scrollHeight - el.clientHeight} px of ${el.clientHeight}: ${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`);
  }
  return [...new Set(found)];
};

(async () => {
  const srv = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((done) => srv.listen(0, '127.0.0.1', done));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  let failed = false;
  page.on('pageerror', (e) => { failed = true; console.log('  ERROR ' + (e.stack || e)); });
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { failed = true; console.log('  CONSOLE ' + m.text()); } });
  page.on('response', (r) => { if (r.status() === 404) { failed = true; console.log('  404 ' + r.url()); } });
  for (const arg of args) {
    const at = arg.indexOf('='), name = arg.slice(0, at), query = arg.slice(at + 1);
    console.log(name);
    await page.goto(`http://127.0.0.1:${srv.address().port}/dev/shell.html?lang=${lang}&${query}`);
    await page.waitForFunction('window.__ready', null, { timeout: 20000 }).catch(() => { failed = true; console.log('  NOT READY'); });
    await page.waitForTimeout(wait);
    await page.screenshot({ path: path.join(out, name + '.png') });
    for (const line of await page.evaluate(audit)) console.log('  ' + line);
  }
  await browser.close();
  srv.close();
  process.exit(failed ? 1 : 0);
})();
