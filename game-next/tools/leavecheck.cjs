// Leaves a level through pause -> 回主页, before and after the first dish: the page must change and the stamina must be right.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(process.argv[2] ?? '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.json': 'application/json' };
const serve = () => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});
(async () => {
  const srv = await serve(), browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&q=high&seed=7`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: '开档' }).first().click({ force: true }); await page.waitForTimeout(800);   // it breathes, so it never stands still
  if (await page.locator('.ng-page:not([hidden])').count()) { await page.click('.ng-panel .nt-main'); await page.waitForTimeout(900); }
  const stamina = () => page.evaluate(() => window.__tk.G.save.stamina.have);
  const screen = () => page.evaluate(() => document.getElementById('app')?.dataset.screen || document.querySelector('[data-screen]')?.dataset.screen);
  const before = await stamina();
  const start = async () => { await page.evaluate(() => window.__tk.ui.show('intro', { level: window.__tk.data.STAGES.hawker.levels[0] })); await page.waitForTimeout(600); await page.locator('.nt:not([hidden]) .nt-main:visible').last().click({ force: true }); await page.waitForTimeout(2500); };
  const leave = async () => { await page.locator("button[aria-label=\"暂停\"]").first().click(); await page.waitForTimeout(700); await page.getByRole('button', { name: '回主页' }).first().click(); await page.waitForTimeout(1200); };
  await start();
  const paid = await stamina();
  await leave();
  console.log(JSON.stringify({ before, paid, afterLeavingAtOnce: await stamina(), screen: await screen() }));
  // second run: serve one dish with the robot's hint, then leave: nothing comes back
  await start();
  const paid2 = await stamina();
  for (let i = 0; i < 400; i++) {
    const s = await page.evaluate(() => { const { G, anchor } = window.__tk; const st = G.tutorial && G.tutorial.current; const hint = st && st.target ? null : G.sim.hint(); const key = st && st.target ? st.target : hint ? (hint.kind === 'ingredient' ? 'ingredient:' : hint.kind + ':') + hint.id : null; return { served: G.sim.state.served, at: key ? anchor(key) : null, tap: !!(st && st.until === 'tap') }; });
    if (s.served > 0) break;
    if (s.at && s.at.visible) await page.touchscreen.tap(s.at.x, s.at.y); else if (s.tap) await page.touchscreen.tap(195, 300);
    await page.waitForTimeout(250);
  }
  const served = await page.evaluate(() => window.__tk.G.sim.state.served);
  await leave();
  console.log(JSON.stringify({ paid2, served, afterLeavingLate: await stamina(), screen: await screen(), errors }));
  await browser.close(); srv.close();
})();
