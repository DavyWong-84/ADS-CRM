import re
def sub(path, pairs):
    s=open(path,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1, (path, s.count(a), a[:90])
        s=s.replace(a,b)
    open(path,'w',encoding='utf-8').write(s)
# --- collection.js pages
s=open('src/ui/collection.js',encoding='utf-8').read()
for a,b in [
("join(t('，'))}。`)),\n    h('ul', { class: 'tkx-skills' }, SKILL_ORDER.map((id) => skillCard(save, id))),\n  ];","join(t('，'))}。`));\n  const skillsPage = (save) => [h('ul', { class: 'tkx-skills' }, SKILL_ORDER.map((id) => skillCard(save, id)))];"),
("    const [, fine, best] = GRADES;\n    return [\n      craftOpen(save, data)\n        ? h('p', { class: 'tk-sheet__lead' }, words(","    return [\n      !craftOpen(save, data) && h('p', { class: 'tkx-notice' }, words(t`${placeOf(CRAFT_FROM)}开始可以合成。`)),\n@@"),
("import { kitchenTabs, KITCHEN } from './kitchen.js';","import { kitchenTabs } from './kitchen.js';"),
("  const PAGES = { skills: skillsPage, materials: materialsPage };","  const PAGES = { skills: skillsPage, materials: materialsPage }, ABOUT = { skills: skillsInfo, materials: materialsInfo };"),
("      sheetBar(t('收藏'), () => closeSheet()),\n      albumTabs(save),","      sheetBar(t('后厨'), () => closeSheet(), null, ABOUT[tab]),\n      kitchenTabs({ show, closeSheet }, tab, { skills: readySkills(save).length > 0 && t('有技能可以升级'), materials: readyMaterials(save).length > 0 && t('有食材可以合成') }),"),
]:
    assert s.count(a)==1,a[:80]; s=s.replace(a,b)
i=s.index("@@"); j=s.index("\n",i); text=s[i+2:j]; k=s.index("\n",j+1); s=s[:i-1]+s[k:]      # the lead line and the closed line
s=s.replace("  function materialsPage(save) {","  const materialsInfo = () => { const [, fine, best] = GRADES; return h('p', null, words("+text.rstrip()+"; };\n  function materialsPage(save) {")
open('src/ui/collection.js','w',encoding='utf-8').write(s)
# --- packsheet
sub('src/ui/packsheet.js',[
("import { sheetBar } from './parts.js';","import { sheetBar } from './parts.js';\nimport { kitchenTabs } from './kitchen.js';"),
("      sheetBar(t('背包'), closeSheet),","      sheetBar(t('后厨'), closeSheet),\n      kitchenTabs({ show, closeSheet }, 'pack'),"),
("things: MATERIAL_IDS.map((id) => ({ id, icon: () => stockIcon(id), name: MATERIALS[id].name, count: stockOf(save, id), open: ['staff', { tab: 'stock' }] })) },","things: [...MATERIAL_IDS, 'nest'].map((id) => ({ id, icon: () => stockIcon(id), name: MATERIALS[id].name, count: stockOf(save, id), open: id === 'nest' ? ['staff', { tab: 'merge' }] : ['draw', { kind: 'stock' }] })) },"),
])
# --- recipes, shop
sub('src/ui/menus.js',[
("import { ","import { kitchenTabs } from './kitchen.js';\nimport { ") if False else ("  const recipes = {\n","  const recipes = {\n"),
("    render({ stageId } = {}) {\n      const id = knownStage(stageId);\n      const stage = data.STAGES[id];\n      // one chapter","    render({ stageId, kitchen = false } = {}) {\n      const id = knownStage(stageId);\n      const stage = data.STAGES[id];\n      // one chapter"),
("        sheetBar(t('菜谱'), () => ctx.closeSheet()),\n        ...[sheetTabs('recipes', id)].filter(Boolean),","        sheetBar(kitchen ? t('后厨') : t('菜谱'), () => ctx.closeSheet(), null, () => h('p', null, t('从左到右照顺序下料，带「+」的是客人加的料。'))),\n        ...[kitchen && kitchenTabs(ctx, 'recipes'), sheetTabs('recipes', id, { kitchen })].filter(Boolean),"),
("          h('p', { class: 'tk-sheet__lead' }, t('从左到右照顺序下料，带「+」的是客人加的料。')),\n",""),
])
# --- gems: 换金币
sub('src/ui/dailysheet.js',[
("const rewardParts = ({ stamina, coins, shards, bag, gems, pieces }) => [","const rewardParts = ({ stamina, coins, shards, bag, gems, pieces, nest }) => ["),
("  gems > 0 && [gemIcon(), t('钻石'), `+${gems}`],\n].filter","  gems > 0 && [gemIcon(), t('钻石'), `+${gems}`],\n  nest > 0 && [stockIcon('nest'), t('燕窝'), `×${nest}`],\n].filter"),
("  const gems = {\n    el: gemsEl,","""  // 换金币: a few times a day for nothing, then for 钻石 (gems.js SWAP)
  function swapRow(save) {
    const { coins, free, more, gems: price, short } = plus.gems.swapState(save, on.now()), left = free || more;
    const act = (buy) => {
      const res = on.swapCoins();
      if (res.ok) { sfx('coin'); toast(t`金币 +${big(res.coins)}`); return; }
      sfx('error');
      shake(buy);
      toast(refused(res));
    };
    const take = free ? button(t('免费'), { variant: 'red', cls: 'tk-btn--small tkd-way__buy', onclick: () => act(take) }) : gemButton(t('换金币'), price, short, act);
    return left ? way(coinIcon(), t('换金币'), leftToday(`+${big(coins)}`, left), take) : way(coinIcon(), t('换金币'), t('今天换完了，明天再来'), null, 'is-over');
  }
  const gems = {
    el: gemsEl,"""),
("h('ul', { class: 'tkd-ways' }, plus.gems.gemGoods(save, data, on.now()).map(goodRow)),","h('ul', { class: 'tkd-ways' }, swapRow(save), plus.gems.gemGoods(save, data, on.now()).map(goodRow)),"),
("show('bag');\n","show('draw', { kind: 'bag' });\n"),
("onclick: () => show('bag') } : {}","onclick: () => show('draw', { kind: 'bag' }) } : {}"),
])
sub('src/ui/heropanel.js',[("onclick: () => show('bag') }, bagIcon()","onclick: () => show('draw', { kind: 'bag' }) }, bagIcon()")])
