import re
def edit(p,pairs):
    s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
edit('src/game/pass.js',[
("import { PACKET } from './powers.js';","import { PACKET } from './powers.js';\nimport { cameTo } from './save.js';"),
("export const owned = (save) => save.pass.life === true;","export const PASS_FROM = 'hawker-10';      // from here on the card is spoken of: before, there is nothing to save time on\nexport const owned = (save) => save.pass.life === true;\nexport const offered = (save, data) => owned(save) || cameTo(save, PASS_FROM, data);"),
])
edit('src/game/save.js',[
("    gifts: 0,\n","    gifts: 0,\n    pass: { life: false },                                               // 终身卡 (pass.js)\n"),
("  if (isRecord(raw.opening)) ","  if (isRecord(raw.pass)) save.pass = { life: raw.pass.life === true };\n  if (isRecord(raw.opening)) "),
])
edit('src/game/codes.js',[
("    unlockAll: true,\n    allTrade: true,\n  },","    unlockAll: true,\n    allTrade: true,\n    pass: true,\n  },"),
(" *   unlockAll   the switch"," *   pass        the 终身卡 (pass.js)\n *   unlockAll   the switch"),
("  if (code.allTrade) {\n","  if (code.pass) save.pass.life = true;\n  if (code.allTrade) {\n"),
])
edit('src/life.js',[
("import { redeem } from './game/codes.js';","import { redeem } from './game/codes.js';\nimport { sweep, collectAll, sendAll } from './game/pass.js';"),
("    collectShop: (id) =>","""    // 终身卡 (game/pass.js)
    sweep: (levelId, times) => {
      const level = data.STAGE_ORDER.flatMap((id) => data.STAGES[id].levels).find(({ id }) => id === levelId);
      const res = run((save) => sweep(save, data, now(), random, level, times), (done) => ({ play: done.times, serve: done.served, star3: done.times }));
      if (res.ok && takePresents(getSave(), data, now(), random).length) keep();
      return res;
    },
    collectAll: () => run((save) => collectAll(save, data, now()), ({ shops }) => ({ income: shops.length })),
    sendAll: () => run((save) => sendAll(save, now())),
    collectShop: (id) =>"""),
("    who: (save) => { save.hero.who = null; },","    who: (save) => { save.hero.who = null; },\n    pass: (save) => { save.pass.life = !save.pass.life; },"),
("    const opened = openShops(save, data, now()).length > 0;\n    // what","    const opened = openShops(save, data, now()).length > 0;\n    // the testers' code was used before there was a 终身卡 in it\n    if (save.seen['code:tester1'] && !save.pass.life) { save.pass.life = true; keep(); }\n    // what"),
])
edit('src/plus.js',[
("export * as mail from './game/mail.js';","export * as mail from './game/mail.js';\nexport * as pass from './game/pass.js';"),
("export { createMail } from './ui/mailsheet.js';","export { createMail } from './ui/mailsheet.js';\nexport { createPass } from './ui/passsheet.js';"),
("'./ui/journey.css',","'./ui/journey.css', './ui/pass.css',"),
])
edit('src/ui/ui.js',[("'pack', 'mail',","'pack', 'mail', 'pass',")])
edit('src/ui/lifeicons.js',[("/** 开张礼: a red present","""/** 终身卡: a golden card with a cook's hat on it */
export const passIcon = () => picture('tkl-svg', shape('M8 9H40A4 4 0 0 1 44 13V37A4 4 0 0 1 40 41H8A4 4 0 0 1 4 37V13A4 4 0 0 1 8 9Z', GOLD, 2.4) + flat('M8 12H40A1.200 1.200 0 0 1 41.200 13.200V17H6.800V13.200A1.200 1.200 0 0 1 8 12Z', '#FFE48A')
  + shape('M17.500 27.500C12.500 26.500 12.500 19.500 17.500 18.800C18.500 14.200 22.500 13.800 24 16.500C25.500 13.800 29.500 14.200 30.500 18.800C35.500 19.500 35.500 26.500 30.500 27.500V35H17.500Z', '#FFFDF3', 2.2) + line('M17.500 31H30.500', RED, 2.6));
/** 扫荡: a broom over the coins of a level */
export const sweepIcon = () => picture('tkl-svg', `<g transform="rotate(38 24 24)">${shape('M21.500 -1H26.500V22H21.500Z', '#B97B3E', 2.2)}${shape('M17 21H31V27H17Z', RED, 2.2)}${shape('M16.500 27H31.500L35.500 44H12.500Z', GOLD, 2.4)}${line('M20 31L18.500 43M24 31V43M28 31L29.500 43', INK, 1.7)}</g>` + shape(STAR(37, 36, 7.500), '#FFE48A', 2));
/** 收钱: an open till with coins */
export const tillIcon = () => picture('tkl-svg', disc(17, 15, 8, GOLD, 2.2) + disc(31, 15, 8, GOLD, 2.2) + disc(24, 10.500, 8, '#FFE08A', 2.2) + shape('M5 21H43V42H5Z', JADE, 2.4) + shape('M3 18.500H45V26H3Z', '#57CBA6', 2.4) + disc(24, 34, 4.600, CREAM, 2));
/** 开张礼: a red present""")])
edit('src/ui/menus.js',[
("ctx.plus.createDaily(ctx), ","ctx.plus.createDaily(ctx), pass: passCard.pass, "),
("  // the sheets of what comes on top of cooking\n","  // the sheets of what comes on top of cooking\n"),
("        h('div', { class: 'tk-actions' },\n          startButton,\n          h('div', { class: 'tk-actions__row' },\n            button(t('回地图')","        h('div', { class: 'tk-actions' },\n          startButton,\n          passCard.sweepRow(level, () => intro.el),\n          h('div', { class: 'tk-actions__row' },\n            button(t('回地图')"),
])
edit('src/ui/plusmenus.js',[("who: t('再选一次人物') };","who: t('再选一次人物'), pass: t('终身卡：开／关') };")])
edit('src/ui/home.js',[
("""  // Empties a till; `from` is what was tapped.""","""  // 终身卡: every till at once, coins from each of them.
  function collectEvery() {
    const starts = lots.filter(({ stageId }) => business.shopState(getSave(), stageId, on.now())?.till > 0).map(({ stageId, till }) => [stageId, till.getBoundingClientRect(), business.shopState(getSave(), stageId, on.now()).till]);
    purse.hold();
    const res = on.collectAll();
    if (!res.ok) { purse.release(); sfx('error'); toast(t('钱箱还是空的，等一下再来收')); return; }
    sfx('coin');
    for (const [stageId, start, much] of starts) if (res.shops.includes(stageId)) purse.fly(start, much);
  }

  // Empties a till; `from` is what was tapped."""),
("        collection.regularsOpen(save, data) && sideButton(homeIcon('friends'), t('熟客'), () => show('friends')),\n","""        collection.regularsOpen(save, data) && sideButton(homeIcon('friends'), t('熟客'), () => show('friends')),
        plus.pass.owned(save) ? lots.some(({ stageId }) => save.shops[stageId]) && sideButton(tillIcon(), t('收钱'), collectEvery)
          : plus.pass.offered(save, data) && sideButton(passIcon(), t('终身卡'), () => show('pass')),
"""),
])
s=open('src/ui/home.js',encoding='utf-8').read(); m=re.search(r"import \{([^}]*mailIcon[^}]*)\}",s); s=s.replace(m[1],m[1].rstrip()+', passIcon, tillIcon '); open('src/ui/home.js','w',encoding='utf-8').write(s)
edit('src/ui/staffsheet.js',[
("      h('h3', { class: 'tkm-head' }, t('今天的差事')),","      h('h3', { class: 'tkm-head tkm-head--all' }, t('今天的差事'), plus.pass.offered(save, data) && h('button', { class: 'tk-btn tk-btn--red tk-btn--small tk-on', type: 'button', onclick: sendEvery }, !plus.pass.owned(save) && glyph('lock'), t('一键派工'))),"),
("  const clocks = [];      // [{ el, job }]","""  // 终身卡: somebody for every errand that is left
  function sendEvery() {
    if (!plus.pass.owned(getSave())) { sfx('tap'); show('pass'); return; }
    const res = on.sendAll();
    if (res.ok) { sfx('serve'); toast(t`派了 ${res.sent} 位`); return; }
    sfx('error');
    toast(res.reason === 'nobody' ? t('没有空闲的员工') : t('今天的差事都派完了'));
  }

  const clocks = [];      // [{ el, job }]"""),
])
s=open('src/ui/staff.css',encoding='utf-8').read(); s+=".tkm-head--all { display: flex; align-items: center; justify-content: space-between; gap: 10px; }\n.tkm-head--all .tk-btn { gap: 4px; }\n"; open('src/ui/staff.css','w',encoding='utf-8').write(s)
