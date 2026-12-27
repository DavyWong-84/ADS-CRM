// node cardsee.cjs <root> <out dir> [size] [lang]: the real run of a stage with quick hands: the three cards as they come, the strong ones after the fifth, and the pots below
const open = require('./lib.cjs'), fs = require('fs');
(async () => {
  const [root, out, size = '412x725', lang = 'zh', stage = '23'] = process.argv.slice(2), save = JSON.parse(fs.readFileSync(`${__dirname}/../tmpg/vip.json`)), n = +stage;
  save.guard = { ...(save.guard ?? {}), stage: n - 1, stars: Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, 3])) };
  const g = await open(root, { size, out, save, lang, scale: +(process.env.DPR || 1) });
  await g.show('delivery', {}, 1500); await g.shot('c0-lobby');
  await g.ev(() => document.querySelector('.nt-foot button:last-child').click()); await g.wait(1500); await g.shot('c1-start');
  let cards = 0, strong = 0;
  for (let i = 0; i < 400 && strong < 2; i++) {
    await g.wait(400);
    const what = await g.ev(() => { const hand = [...document.querySelectorAll('.gd-card')]; if (!hand.length) return null; return { title: document.querySelector('.gd-over h2')?.textContent, cards: hand.map((one) => one.innerText.replace(/\n/g, ' | ')) }; });
    if (!what) continue;
    await g.wait(650);
    const isStrong = /加强版|เสริมพลัง/.test(what.title); if (isStrong) strong++; cards++;
    if (cards < 3 || isStrong || cards === 5) { await g.shot(`c2-cards${cards}${isStrong ? '-strong' : ''}`); console.log(what.title, '::', what.cards.join(' // ')); }
    await g.ev(() => { const hand = [...document.querySelectorAll('.gd-card')], pots = [...document.querySelectorAll('.gd-pot')], best = pots.filter((one) => !one.classList.contains('is-base') && !one.classList.contains('is-aid')).sort((a, b) => (+b.querySelector('em').textContent || 0) - (+a.querySelector('em').textContent || 0))[0]?.querySelector('span').textContent; (hand.find((one) => one.innerText.includes(best)) ?? hand[0]).click(); });
    await g.wait(700); if (isStrong) await g.shot(`c3-after${cards}`);
    if (await g.ev(() => !document.querySelector('.gd-run'))) break;
  }
  await g.end();
})();
