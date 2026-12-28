#!/usr/bin/env node
// Play-test the real game in headless Chromium: clicks through the menus, then plays a
// level by tapping the screen where the rules engine's hint says the next move is.
//
//   node tools/play.cjs [--level hawker-1] [--size 390x844] [--shots dev/shots/play] [--every 4]
//        [--react 350] [--max 240] [--save '<json>'] [--keep <file>] [--speed 1] [--trial 1]
//
// --every N: screenshot every N seconds of play. --react: ms between bot actions.
// --save: a save object to start from (written to localStorage before the game boots).
// Prints what happened and exits 1 on page errors or if the level never ends.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png' };
const serve = (trial) => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (trial && file.endsWith(path.join('src', 'flags.js'))) { res.end('export const TRIAL = true;'); return; }
    fs.createReadStream(file).pipe(res);
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});

(async () => {
  const argv = process.argv.slice(2), opt = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i];
  const [w, h] = (opt.size || '390x844').split('x').map(Number);
  const shots = path.resolve(process.cwd(), opt.shots || 'dev/shots/play');
  fs.mkdirSync(shots, { recursive: true });
  const levelId = opt.level || 'hawker-1';
  const react = Number(opt.react || 350), every = Number(opt.every || 4) * 1000, maxMs = Number(opt.max || 240) * 1000;

  const srv = await serve(opt.trial);
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { const t = m.text(); if (m.type() === 'error') errors.push(t); else if (!/GPU stall/.test(t) && opt.verbose) console.log('[console] ' + t); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  if (opt.save) await context.addInitScript(([key, save]) => { try { localStorage.setItem(key, save); } catch (e) {} }, [opt.trial ? 'towkay.trial.v2' : 'towkay.save.v2', opt.save]);

  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&q=high&seed=${opt.seed || 7}`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  let n = 0;
  const shot = async (name) => { const f = path.join(shots, `${String(n++).padStart(2, '0')}-${name}.png`); await page.screenshot({ path: f }); console.log('[shot] ' + path.relative(process.cwd(), f)); };
  const clickText = async (text) => { await page.getByRole('button', { name: text }).first().click({ timeout: 8000 }); await page.waitForTimeout(700); };

  await page.waitForTimeout(900);
  await shot('title');
  await clickText('开档');
  // a new player chooses one of the four first; a sheet of news may follow; then the home page
  if (await page.locator('.tkw-who:not([hidden])').count()) { await shot('who'); await page.click('.tkw-foot .tk-btn, .tkw-end .tkb-red'); await page.waitForTimeout(900); }
  for (let i = 0; i < 3 && await page.locator('.tk-sheet.tk-help:not([hidden])').count(); i++) { await page.click('.tk-sheet.tk-help:not([hidden]) .tk-actions .tk-btn'); await page.waitForTimeout(500); }
  await shot('home');
  const found = await page.evaluate((id) => { for (const [stageId, s] of Object.entries(window.__tk.data.STAGES)) for (const [index, l] of s.levels.entries()) if (l.id === id) return { level: l.name, index, stageId, round: Math.floor(index / 10), next: window.__tk.G.save.stars[id] === undefined && (index === 0 || window.__tk.G.save.stars[s.levels[index - 1].id] > 0) }; return null; }, levelId);
  if (!found) { console.error('[play] no such level: ' + levelId); process.exit(2); }
  const big = page.locator('.tkh-go, .tkh-play').first();
  if (found.next && await big.count()) await big.click();   // the level a player would play next: the big button of the home page
  else {
    // any other level: its round on the map of its venue; its plate carries the level's name
    await page.evaluate(({ stageId, round }) => window.__tk.ui.show('map', { stageId, round }), found);
    await page.waitForTimeout(700);
    await shot('map');
    // on the street of the bright look a stop carries only its number, and the level to play next has the stall on it
    const stop = page.locator(`.tkr-stop[data-i="${found.index}"]`), street = await page.locator('.tkr-page:not([hidden])').count();
    if (street) { if (await stop.count()) await stop.click(); else await page.locator('.tkr-foot .tkh-go').click(); }
    else await page.getByText(found.level, { exact: false }).first().click();
  }
  await page.waitForTimeout(700);
  await shot('intro');
  await clickText('开档');
  await page.waitForTimeout(1500);
  await shot('start');

  const t0 = Date.now();
  let lastShot = Date.now(), ended = false, taps = 0, tutTaps = 0, lastStep = null;
  while (Date.now() - t0 < maxMs) {
    const st = await page.evaluate(() => {
      const { G, anchor } = window.__tk;
      if (!G.sim) return { gone: true };
      const s = G.sim.state, step = G.tutorial && !G.tutorial.done ? G.tutorial.current : null;
      const hint = G.sim.hint();
      // the skill buttons: what the lesson asks for, and every red packet
      const asked = step && step.allow && step.allow.kind === 'skill' ? 'hud:skill:' + step.allow.id : s.packets.length && !step ? 'hud:packet' : step && step.id === 'packet' ? 'hud:packet' : null;
      if (asked && anchor(asked).visible) return { phase: s.phase, time: s.time, step: { id: step ? step.id : '', until: step ? step.until : '', text: step ? step.text : '' }, at: anchor(asked) };
      const key = hint ? (hint.kind === 'ingredient' ? 'ingredient:' + hint.id : hint.kind === 'slot' ? 'slot:' + hint.id : 'hold:' + hint.id) : null;
      return {
        phase: s.phase, ended: G.ended, time: s.time, money: s.money, served: s.served, lost: s.lost, heat: s.heat, fever: s.fever,
        step: step ? { id: step.id, until: step.until, text: step.text } : null, hint, at: key ? anchor(key) : null,
      };
    });
    if (st.gone || st.ended || st.phase === 'ended') { ended = true; break; }
    if (st.step && st.step.id !== lastStep) { lastStep = st.step.id; console.log(`[tutorial] ${st.step.id}: ${st.step.text}`); if (opt.tutshots !== '0') { await page.waitForTimeout(250); await shot('tut-' + st.step.id); } }
    if (st.step && st.step.until === 'tap') { await page.mouse.click(w / 2, h * 0.5); tutTaps++; await page.waitForTimeout(650); continue; }
    if (st.at && st.at.visible) { await page.mouse.click(st.at.x, st.at.y); taps++; }
    if (Date.now() - lastShot > every) { lastShot = Date.now(); await shot(`t${Math.round(st.time)}`); }
    await page.waitForTimeout(react);
  }
  await page.waitForTimeout(700);
  await shot('end-banner');
  // the bill comes 1.5 s after the end; on it the stars are stamped, the coins run up, then the experience
  await page.waitForTimeout(1500);
  await shot('result-coins');
  await page.waitForTimeout(1950);
  await shot('result-xp');
  await page.waitForTimeout(2800);
  await shot('result');
  // --keep <file>: the save as the level left it, to start the next run from (--save "$(cat file)")
  if (opt.keep) fs.writeFileSync(opt.keep, await page.evaluate((key) => localStorage.getItem(key), opt.trial ? 'towkay.trial.v2' : 'towkay.save.v2'));
  const final = await page.evaluate(() => { const { G } = window.__tk; return { result: G.sim ? G.sim.result() : null, coins: G.save.coins, stars: G.save.stars }; });
  console.log('[play] ' + JSON.stringify({ level: levelId, ended, taps, tutTaps, seconds: Math.round((Date.now() - t0) / 1000), ...final }));
  for (const e of errors) console.error('[error] ' + e);
  await browser.close();
  srv.close();
  process.exit(errors.length || !ended ? 1 : 0);
})();
