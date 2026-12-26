#!/usr/bin/env node
// Rehearse a published page before publishing it.
//
// The page is opened in headless Chromium the way the artifact host will serve it:
// from a non-local host name, with ONLY the files that would be published, under a
// content security policy like the host's. Requests to the two CDNs that serve
// three.js are answered from vendor/ (this machine cannot reach them); every other
// outside request except Google Fonts is refused and reported.
//
//   node tools/pubcheck.cjs <entry.html> [--out shot.png] [--size 390x844] [--fail-cdn jsdelivr]
//        [--eval "<js>"] [--wait ms] [--list files.json] [--vendor no]
//
// --list writes the publish list: [{ as, path }] of the files the page asked for, with
// <entry.html> served as index.html.
// Exit code 1 on page errors, refused requests or CSP violations.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const HOST = 'https://game.example';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/ https://unpkg.com https://cdnjs.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob:", "media-src 'self' data: blob:", "connect-src 'self'", "worker-src 'self' blob:",
].join('; ');

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

// What gets published: the entry page as index.html, everything under src/ and assets/ and the game's
// own copy of three.js (--no-vendor leaves that copy out, to rehearse the CDN fallback).
const VENDOR = ['three.module.min.js', 'three.core.min.js'];

function publishList(entry, withVendor) {
  const list = [{ as: 'index.html', path: path.join(ROOT, entry) }];
  for (const p of walk(path.join(ROOT, 'src'))) list.push({ as: path.relative(ROOT, p).split(path.sep).join('/'), path: p });
  for (const p of walk(path.join(ROOT, 'assets'))) list.push({ as: path.relative(ROOT, p).split(path.sep).join('/'), path: p });
  if (withVendor) for (const name of VENDOR) list.push({ as: 'vendor/three/' + name, path: path.join(ROOT, 'vendor/three', name) });
  return list;
}

(async () => {
  const argv = process.argv.slice(2);
  const pos = [], opt = {};
  for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else pos.push(argv[i]); }
  if (!pos.length) { console.error('usage: node tools/pubcheck.cjs <entry.html> [--out shot.png] [--size WxH] [--fail-cdn jsdelivr] [--list files.json]'); process.exit(2); }
  const list = publishList(pos[0], opt.vendor !== 'no');
  const files = new Map(list.map((f) => ['/' + f.as, f.path]));
  const used = new Set(['/index.html']);

  const [w, h] = (opt.size || '390x844').split('x').map(Number);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const problems = [];
  page.on('console', (m) => {
    const t = m.text();
    if (opt.vendor === 'no' && /Failed to load resource/.test(t) && /\/vendor\//.test(m.location().url || '')) return;
    if (m.type() === 'error' || /Refused to|Content Security Policy/i.test(t)) problems.push('console: ' + t);
    else if (!/GPU stall/.test(t)) console.log(`[console.${m.type()}] ${t}`);
  });
  page.on('pageerror', (e) => problems.push('pageerror: ' + e.message));

  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === HOST) {
      const p = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
      const file = files.get(p);
      if (!file) {
        // without the vendor copy the loader is expected to miss it and go on to the CDNs
        if (!(opt.vendor === 'no' && p.startsWith('/vendor/'))) problems.push('not in the publish list: ' + p);
        return route.fulfill({ status: 404, body: 'not found' });
      }
      used.add(p);
      const headers = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' };
      if (p === '/index.html') headers['Content-Security-Policy'] = CSP;
      return route.fulfill({ status: 200, headers, body: fs.readFileSync(file) });
    }
    const cdn = /^cdn\.jsdelivr\.net$/.test(url.hostname) ? 'jsdelivr' : /^unpkg\.com$/.test(url.hostname) ? 'unpkg' : null;
    const m = url.pathname.match(/three@0\.182\.0\/build\/(three\.(?:module|core)\.min\.js)$/);
    if (cdn && m) {
      if (opt['fail-cdn'] === cdn) return route.abort('failed');
      return route.fulfill({ status: 200, headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Access-Control-Allow-Origin': '*' }, body: fs.readFileSync(path.join(ROOT, 'vendor/three', m[1])) });
    }
    if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return route.continue();
    problems.push('outside request refused: ' + url.href);
    return route.abort('blockedbyclient');
  });

  await page.goto(HOST + '/', { waitUntil: 'load' });
  // the page's policy forbids evaluating strings, so ask through the debugger instead
  const cdp = await page.context().newCDPSession(page);
  const evalJS = async (expression) => {
    const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  };
  const deadline = Date.now() + Number(opt.timeout || 60000);
  let ready = false;
  while (!ready && Date.now() < deadline) { ready = await evalJS('window.__ready === true'); if (!ready) await page.waitForTimeout(250); }
  if (!ready) problems.push('never became ready');
  if (await evalJS('window.__failed === true')) problems.push('page reported a failure');
  if (opt.eval) { try { await evalJS(`(async () => { ${opt.eval} })()`); } catch (e) { problems.push('eval: ' + e.message); } }
  if (opt.wait) await page.waitForTimeout(Number(opt.wait));
  if (opt.out) { const out = path.resolve(process.cwd(), opt.out); fs.mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out }); console.log('[pubcheck] shot -> ' + out); }
  await browser.close();
  // publish only what the page actually asked for; the pictures always, as a menu asks for each only when it shows it
  const needed = list.filter((f) => used.has('/' + f.as) || f.as.startsWith('assets/'));
  const bytes = needed.reduce((n, f) => n + fs.statSync(f.path).size, 0);
  console.log(`[pubcheck] ${needed.length} files used (${(bytes / 1024).toFixed(0)} KB), ${list.length - needed.length} under src/ not used`);
  if (opt.list) fs.writeFileSync(path.resolve(process.cwd(), opt.list), JSON.stringify(needed, null, 1));
  // a refused CDN is expected when --fail-cdn is used: the page must have recovered through the other one
  const real = problems.filter((p) => !(opt['fail-cdn'] && /net::ERR_FAILED/.test(p)));
  for (const p of real) console.error('[pubcheck] PROBLEM ' + p);
  console.log(real.length ? '[pubcheck] FAILED' : '[pubcheck] ok');
  process.exit(real.length ? 1 : 0);
})();
