// The five ways to set out the counter (game/layouts.js) in the real game: every tray and stove can be
// tapped, no name tag lies on another, changing over keeps the level going.
//   node tools/layoutcheck.cjs <outdir> [--size 390x844] [--lang th] [--venues hawker,daichow]
// Writes a picture of the arranging board and of a busy counter for every layout of every venue.
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), argv = process.argv.slice(2), opt = (name, or) => (argv.includes('--' + name) ? argv[argv.indexOf('--' + name) + 1] : or);
const OUT = path.resolve(argv[0]), [w, h] = opt('size', '390x844').split('x').map(Number), lang = opt('lang', 'zh');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});

async function venue(browser, stageId, url, problems) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true, locale: lang === 'th' ? 'th-TH' : 'zh-CN' });
  page.on('pageerror', (e) => problems.push(`${stageId}: ${e.message}`));
  await page.goto(`${url}?debug=1&seed=7${opt("show", "") && "&show=" + opt("show", "")}`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 90000 });
  await page.evaluate(async ({ stageId }) => {
    const { G, data, startLevel } = window.__tk, stage = data.STAGES[stageId];
    Object.assign(G.save.seen, { 'tut:basics': true, 'tut:timing': true, 'tut:skills': true, trayMoved: true }); G.save.hero.who = 'hawker'; G.save.coins = 99999;
    for (const id of data.STAGE_ORDER) for (const level of data.STAGES[id]?.levels ?? []) G.save.stars[level.id] = 3;
    G.save.upgrades[stageId] = Object.fromEntries(data.UPGRADES[stageId].map((u) => [u.id, u.levels.length]));
    startLevel(stage.levels[stage.levels.length - 2].id);
  }, { stageId });
  const play = (ms) => page.evaluate(async (ms) => {
    // plays by the hints of the rules, through taps on the canvas
    const { G, anchor } = window.__tk, end = performance.now() + ms, canvas = document.querySelector('canvas'), missed = [];
    while (performance.now() < end && G.sim) {
      const hint = G.sim.hint(), key = hint && (hint.kind === 'ingredient' ? 'ingredient:' : hint.kind === 'slot' ? 'slot:' : 'hold:') + hint.id, at = key && anchor(key);
      if (at?.visible) {
        const el = document.elementFromPoint(at.x, at.y);
        if (el !== canvas) missed.push(`${key} lies under ${el?.className}`);
        for (const type of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(type, { clientX: at.x, clientY: at.y, pointerId: 1, isPrimary: true, bubbles: true }));
      }
      await new Promise((done) => setTimeout(done, 180));
    }
    return [...new Set(missed)];
  }, ms);
  for (const id of ['rows', 'sides', 'between', 'three', 'around']) {
    if (id !== 'rows') {
      await page.locator('.tk-topbar .tk-iconbtn').click();
      await page.locator('.nu-pause .nu-one').nth(1).click();
      await page.locator('.tk-layouts__one').nth(['rows', 'sides', 'between', 'three', 'around'].indexOf(id)).click();
      await page.waitForTimeout(700);
      if (stageId === 'hawker' || stageId === 'restaurant') await page.screenshot({ path: `${OUT}/${stageId}-${id}-board.png` });
      const board = await page.evaluate(() => {
        const box = document.querySelector('.nu-board').getBoundingClientRect(), { G, anchor } = window.__tk;
        return G.entry.stageDef.trays.filter((tray) => anchor('ingredient:' + tray).visible && anchor('ingredient:' + tray).y < box.bottom + 8);     // (a flat kitchen sets out only what the level needs)
      });
      if (board.length) problems.push(`${stageId} ${id}: the board covers ${board.join(', ')}`);
      await page.locator('.nu-board .nt-btn.is-red').click();
      await page.locator('.nu-pause .nt-main').click();
    }
    for (const miss of await play(3000)) problems.push(`${stageId} ${id}: ${miss}`);
    problems.push(...(await page.evaluate(({ stageId, id }) => {
      const { G, stage, anchor } = window.__tk, out = [], say = (text) => out.push(`${stageId} ${id}: ${text}`);
      if (G.save.layouts[stageId] !== id && id !== 'rows') say('was not kept');
      const pick = (key) => { const a = anchor(key), hit = stage.pick(a.x, a.y); return hit ? `${hit.kind}:${hit.id}` : 'nothing'; };
      for (const tray of G.entry.stageDef.trays) if (anchor('ingredient:' + tray).visible && pick('ingredient:' + tray) !== 'ingredient:' + tray) say(`a tap on ${tray} meets ${pick('ingredient:' + tray)}`);
      for (const slot of G.sim.state.slots) if (pick('slot:' + slot.id) !== 'slot:' + slot.id) say(`a tap on ${slot.id} meets ${pick('slot:' + slot.id)}`);
      const tags = [...document.querySelectorAll('.tk-traytag .tk-tag')].map((el) => ({ name: el.textContent, box: el.getBoundingClientRect() }));
      tags.forEach((a, i) => tags.slice(i + 1).forEach((b) => {
        const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left), y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
        if (x > 3 && y > 3) say(`the names ${a.name} and ${b.name} overlap`);
      }));
      for (const { name, box } of tags) if (box.left < 0 || box.right > innerWidth || box.bottom > innerHeight) say(`the name ${name} is cut off`);
      return out;
    }, { stageId, id })));
    await page.screenshot({ path: `${OUT}/${stageId}-${id}.png` });
  }
  await page.close();
}

(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const url = `http://127.0.0.1:${server.address().port}/index.html`, problems = [];
  // a browser of its own for each venue: they draw in software, and one browser draws one thing at a time
  const queue = opt('venues', 'hawker,kopitiam,daichow,restaurant').split(',');
  await Promise.all([0, 1, 2].map(async () => {
    while (queue.length) {
      const id = queue.shift(), browser = await chromium.launch();
      await venue(browser, id, url, problems).catch((err) => problems.push(`${id}: ${err.message.split('\n')[0]}`));
      await browser.close();
    }
  }));
  server.close();
  console.log(problems.length ? `PROBLEMS:\n  ${[...new Set(problems)].join('\n  ')}` : 'all layouts fine');
  process.exit(problems.length ? 1 : 0);
})();
