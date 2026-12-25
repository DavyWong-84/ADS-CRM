#!/usr/bin/env node
// A quick look at a level in full swing: opens the real game, jumps into a level, lets the
// rules engine's own hints play it at many times normal speed, and takes pictures at given
// game seconds. Much faster than tools/play.cjs, which taps the screen in real time.
//
//   node tools/peek.cjs --level hawker-9 --at 12,30,55 --out <dir> [--size 390x844] [--dpr 1]
//        [--seed 7] [--save '<json>'] [--lag 0.35] [--page index.html] [--eval '<js>']
//
// --trial 1: the trial build (src/flags.js); --save then fills the trial's own save.
// --lag: game seconds between the player's actions (larger = slower player, fuller counter).
// --eval: run in the page before every picture; its value is printed.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
const opt = {};
for (let i = 2; i < process.argv.length; i += 2) opt[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const [w, h] = (opt.size || '390x844').split('x').map(Number);
const times = (opt.at || '12,30').split(',').map(Number), out = path.resolve(opt.out || 'dev/shots/peek');
const save = opt.save || '{"v":1,"settings":{"sfx":false,"music":false,"hints":true,"unlockAll":true},"seen":{}}';

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  if (opt.trial && file.endsWith(path.join('src', 'flags.js'))) { res.end('export const TRIAL = true;'); return; }
  fs.createReadStream(file).pipe(res);
});
server.listen(0, '127.0.0.1', async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(opt.dpr || 1) })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(([key, s]) => { try { localStorage.setItem(key, s); } catch (e) {} }, [opt.trial ? 'towkay.trial.v1' : 'towkay.save.v1', save]);
  await page.goto(`http://127.0.0.1:${server.address().port}/${opt.page || 'index.html'}?debug=1&seed=${opt.seed || 7}`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 60000 });
  if (!(await page.evaluate('!!window.__tk'))) { console.error('the page did not start\n' + errors.join('\n')); process.exit(1); }
  await page.evaluate((id) => window.__tk.startLevel(id), opt.level || 'hawker-1');
  for (const at of times) {
    const st = await page.evaluate(async ({ at, lag }) => {
      const { G } = window.__tk;
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      while (G.sim && G.sim.state.time < at && G.sim.state.phase !== 'ended') {
        for (let i = 0; i < 12; i++) {
          if (G.tutorial && !G.tutorial.done && G.tutorial.current && G.tutorial.current.until === 'tap') { G.tutorial.onTap(); break; }
          const s = G.sim.state;
          if (s.time - (G.__last ?? -9) >= lag || s.time < G.__last) {
            const hint = G.sim.hint();
            if (hint) { ({ ingredient: G.sim.tapIngredient, slot: G.sim.tapSlot, hold: G.sim.tapHold })[hint.kind].call(G.sim, hint.id); }
            G.__last = s.time;
          }
          G.sim.update(1 / 30);
          if (s.time >= at) break;
        }
        await frame();
      }
      for (let i = 0; i < 3; i++) await frame();
      const s = G.sim && G.sim.state;
      return s ? { time: +s.time.toFixed(1), money: s.money, served: s.served, lost: s.lost } : null;
    }, { at, lag: Number(opt.lag || 0.35) });
    const extra = opt.eval ? await page.evaluate(opt.eval) : '';
    const file = path.join(out, `${opt.level || 'hawker-1'}-${w}x${h}-t${at}.png`);
    await page.screenshot({ path: file });
    console.log('[peek]', file, JSON.stringify(st), extra === '' ? '' : JSON.stringify(extra));
  }
  for (const e of errors) console.log('[error]', e);
  await browser.close(); server.close(); process.exit(errors.length ? 1 : 0);
});
