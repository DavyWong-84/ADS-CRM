// The draw page with its four rows, what comes out for 钻石, the boss card and the bill with 钻石. node gemsee.cjs <outdir> [WxH] [lang]
const [out, size = '412x725', lang = 'zh', only = 'gems'] = process.argv.slice(2);
(async () => {
  const save = { v: 1, coins: 96500, gems: 6480, stars: {}, seen: { home: true, news: true, amaCome: true }, hero: { who: 'mei', xp: 9000, spent: {}, talent: 1 }, settings: { sfx: false, music: false, hints: true }, shops: { hawker: { lv: 2, at: Date.now() } },
    kit: { guests: { 'hawker-5': 80, 'hawker-10': 80, 'hawker-18': 70, 'hawker-25': 70, 'hawker-33': 60, 'hawker-40': 75, 'kopitiam-10': 70 } }, staff: { next: 1, list: [], posts: {}, jobs: [], drawn: { star: 21, look: 21 } } };
  for (const [v, n] of [['hawker', 40], ['kopitiam', 19]]) for (let i = 1; i <= n; i++) save.stars[`${v}-${i}`] = 2;
  const g = await require('./lib.cjs')('/tmp/claude-0/s/131350770848/scratchpad/next/game', { size, lang, save, trial: false, out });
  const say = async (what) => console.log(size, lang, what, JSON.stringify(await g.over()));
  await g.ev(() => { const { G, data } = window.__tk; for (const v of data.STAGE_ORDER) for (const d of data.STAGES[v]?.recipes ?? []) G.save.seen['dish:' + d] = true; });
  await g.show('draw'); await g.shot(`${lang}-draw`); await say('draw');
  const row = (i) => `.nd-row:nth-of-type(${i})`;
  for (const [i, name] of [[3, 'gems'], [2, 'coins'], [1, 'bag']].filter(([, name]) => name === only)) {
    await g.p.locator('.nd-row').nth(i - 1).locator('.nt-info').click(); await g.wait(500); await g.shot(`${lang}-about-${name}`); await say('about ' + name);
    await g.p.locator('.nt-win:visible button, .nt-dim:visible button').first().click().catch(() => {}); await g.wait(400);
    await g.show('draw'); await g.p.locator('.nd-row').nth(i - 1).locator('.nd-row__go .nt-btn').last().click(); await g.wait(700); await g.shot(`${lang}-show-${name}`);
    await g.wait(4500); await g.shot(`${lang}-came-${name}`); await say('came ' + name);
  }
  console.log(JSON.stringify(await g.ev(() => { const s = window.__tk.G.save; return { gems: s.gems, drawn: s.staff.drawn, staff: s.staff.list.map(({ grade }) => 'DCBAS'[grade]).join('') }; })));
  await g.end();
})().catch((e) => { console.error(e); process.exit(1); });
