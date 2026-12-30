// 厨房, one page of three: 厨具 (what is bought for a shop), 食材 (better ingredients, dearer dishes), 菜谱 (what goes
// into a dish, in which order; and what the regular guests always eat). A tap on a line shows the rest in a window.
// It is one of the five places at the foot; from a level's card or a break it lies on top, with a way back.
import { h, glyph, rm, prefersLessMotion } from './dom.js';
import { page, top, coinPill, btn, price, main, win, seg, chips, progress, pips, then, pic, raised, heading, ticked, cash } from './neat.js';
import { ingredientIcon, ingredientName, dishIcon, plainDish } from './dishes.js';
import { clay, big, lacks } from './lifeparts.js';
import { builtStageIds, stageAccess, stageOfLevel, levelOpen, priceBonus } from './venues.js';
import { upgradesOn, cheapestSteps, nextStep } from '../game/save.js';
import { levelNumber } from '../game/growth.js';
import { BOSSES, sourcesOf } from '../game/boss.js';
import { bossPic } from './bosspic.js';
import { createDishUp } from './dishup.js';
import { DISH_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const percent = (share) => `${Math.round(share * 1000) / 10}%`, whole = (share) => `${Math.round(share * 100)}%`;
const tidyRm = (amount) => rm(amount, Number.isInteger(amount) ? 0 : 2);

/* What an upgrade is seen as: a picture of the game that shows the same thing. */
const TOOL = {
  wok: 'kitchen/wok-iron', fire: 'tools/fire', thick: 'kitchen/wok-iron', steady: LOOK_SHOWN ? 'kitchen/stove' : 'tools/fire', pot: 'kitchen/st-pot', charcoal: 'kitchen/st-roaster', mesh: 'kitchen/st-grill',
  rack: 'kitchen/shelf', stools: 'tools/stools', sign: 'tools/sign', tables: 'tools/tables', fan: 'tools/ceilingfan', fans: 'tools/fan', cloth: 'tools/cloth', tank: 'tools/tank', carpet: 'tools/carpet',
  window: 'food/roastduck', lantern: 'tools/lantern', prawns: 'food/prawn', beans: 'food/in_kopi', homekaya: 'food/kaya', herbs: 'food/herbs', hei: 'ui/kitchen', secret: 'tools/secret',
};
/* What the steps bought come to, by the kind of effect: [the words, the number of `n` steps]. */
const times = (levels, key) => levels.reduce((all, { effect }) => all * (effect[key] ?? 1), 1), sum = (levels, key) => levels.reduce((all, { effect }) => all + (effect[key] ?? 0), 0);
const EFFECT = {
  cookMul: [() => t('煮快'), (levels) => whole(1 - times(levels, 'cookMul'))],
  doneWindowMul: [() => t('耐放'), (levels) => whole(times(levels, 'doneWindowMul') - 1)],
  patienceMul: [() => t('客人多等'), (levels) => whole(times(levels, 'patienceMul') - 1)],
  tipMul: [() => t('小费'), (levels) => whole(times(levels, 'tipMul') - 1)],
  priceMul: [() => t('全部菜贵'), (levels) => whole(sum(levels, 'priceMul'))],
  feverTime: [() => t('全开多'), (levels) => t`${sum(levels, 'feverTime')} 秒`],
  holds: [() => t('保温'), (levels) => t`${sum(levels, 'holds')} 格`],
};

export function createKitchen({ data, icons, on, plus, getSave, getSettings, show, closeSheet, toast, sfx, dock }) {
  const { collection } = plus, { GRADES, CRAFT_FROM, REGULARS } = plus.powers, stageIds = builtStageIds(data);
  const { el, put } = page('nk-kitchen');
  const food = (id) => ingredientIcon(data, icons, id), dish = (id) => dishIcon(data, icons, plainDish(id)), dishName = (id) => data.RECIPES[id].name;
  const access = (id) => stageAccess(data, getSave(), !!getSettings().unlockAll, id), numberOf = (levelId) => { const { stageId, index } = stageOfLevel(data, levelId); return levelNumber(data, stageId, index); };

  let kind = 'attack', tool = null, tab = 'tools', venue = null, over = null, asked = null, only = null, midLevel = false, away = false;      // over: { food } | { dish } | { better: id, grade, gain } | { many: done } | { guest }
  const open = (next) => { over = next; sfx('tap'); render(); }, close = () => { over = null; render(); };
  const turn = (next) => { tab = next; over = null; sfx('tap'); render(); el.querySelector('.nt-body').scrollTop = 0; };
  const placeOf = () => (venue && access(venue).open ? venue : stageIds.filter((id) => access(id).open).at(-1) ?? stageIds[0]);
  const shops = () => stageIds.filter((id, i) => access(id).open || access(stageIds[i - 1])?.open);
  const venueChips = () => shops().length > 1 && chips(shops().map((id) => ({ id, name: LOOK_SHOWN ? data.STAGES[id].name : plus.shopname.shopName(getSave(), data, id), shut: !access(id).open && (() => { sfx('error'); toast(t`「${access(id).need.name}」都过关了才开张`); }) })), placeOf(), (id) => { venue = id; sfx('tap'); render(); });
  const pulse = (selector) => { if (!prefersLessMotion()) el.querySelector(selector)?.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 0.95 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); };

  /* ---------------------------------------------------------------- 厨具 */
  function effectLine({ levels }, have) {
    const [key] = Object.keys(levels[0].effect), bought = levels.slice(0, have), next = have < levels.length ? levels.slice(0, have + 1) : null;
    if (EFFECT[key]) { const [words, value] = EFFECT[key]; return [words() + ' ', !next ? h('b', { class: 'nt-up' }, value(bought)) : have ? then(value(bought), value(next)) : h('b', { class: 'nt-up' }, '+' + value(next))]; }
    if (key === 'slots') { const [type] = Object.keys(levels[0].effect.slots); return [data.STATIONS[type].name + ' ', h('b', { class: 'nt-up' }, `+${next ? have + 1 : have}`)]; }
    const dearer = Object.entries((next ?? bought).at(-1).effect.priceAdd), most = Math.max(...dearer.map(([, n]) => n));
    return [dearer.slice(0, 3).map(([id]) => h('i', { class: 'nk-mini' }, dish(id))), h('b', { class: 'nt-up' }, `+${tidyRm(most)}`)];
  }
  function toolRow(save, id, upgrade) {
    const have = Math.min(upgrade.levels.length, save.upgrades[id]?.[upgrade.id] ?? 0), next = nextStep(save, id, upgrade, data), picture = TOOL[upgrade.id];
    return h('li', { 'data-tool': upgrade.id }, h('i', { class: 'nt-pic nk-tool' }, picture ? h('img', { src: `assets/${picture}.webp`, alt: '', draggable: 'false' }) : clay('kitchen')),
      h('div', { class: 'nt-text' }, h('b', null, upgrade.name, upgrade.levels.length > 4 ? h('small', null, t`${have}/${upgrade.levels.length} 级`) : pips(have, upgrade.levels.length)), h('span', null, effectLine(upgrade, have))),
      next && !next.open ? h('span', { class: 'nk-wait', role: 'img', 'aria-label': t`打到 ${numberOf(next.from)} 就开` }, glyph('lock'), numberOf(next.from))
        : next ? price(next.cost, save.coins, () => { if (save.coins < next.cost) { sfx('error'); toast(lacks('coins', next.cost - save.coins, t`还差 ${big(next.cost - save.coins)} 金币`)); return; } on.buy(id, upgrade.id); pulse(`[data-tool="${upgrade.id}"] .nk-tool`); }, t`买${upgrade.name}，${next.cost} 金币`)
        : h('span', { class: 'nk-full' }, ticked(), t('满级')));
  }
  // The look of a game: one tool large in its shop with what the next level brings, all of them as pictures below.
  const toolPicture = (id) => (TOOL[id] ? h('img', { src: `assets/${TOOL[id]}.webp`, alt: '', draggable: 'false' }) : clay('kitchen'));
  function buyTool(id, upgrade, next) {
    if (getSave().coins < next.cost) { sfx('error'); toast(lacks('coins', next.cost - getSave().coins, t`还差 ${big(next.cost - getSave().coins)} 金币`)); return; }
    const had = haveOf(getSave(), id, upgrade);
    tool = upgrade.id;
    on.buy(id, upgrade.id);
    pulse('.nk-show__pic');
    raised(el, { icon: toolPicture(upgrade.id), title: upgrade.name, rows: [[t('等级'), had, had + 1], [t('效果'), toolGives(upgrade, had), toolGives(upgrade, had + 1)]] });
  }
  // what the n-th level gives, in words; nothing yet: 0
  function toolGives(upgrade, n) {
    const [key] = Object.keys(upgrade.levels[0].effect);
    return !n ? '0' : EFFECT[key] ? EFFECT[key][1](upgrade.levels.slice(0, n)) : key === 'slots' ? `+${n}` : `+${tidyRm(Math.max(0, ...Object.values(upgrade.levels[n - 1]?.effect.priceAdd ?? {})))}`;
  }
  function toolStage(save, id, upgrade) {
    const have = haveOf(save, id, upgrade), next = nextStep(save, id, upgrade, data), [what] = effectLine(upgrade, have), much = have < upgrade.levels.length ? then(toolGives(upgrade, have), toolGives(upgrade, have + 1)) : h('b', { class: 'nt-up' }, toolGives(upgrade, have));
    return h('div', { class: 'nk-show', style: { 'background-image': `url(assets/title/bg-${id}.webp)` } }, h('i', { class: 'nk-show__stand' }, clay('podium')), h('i', { class: 'nk-show__pic' }, toolPicture(upgrade.id)),
      h('div', { class: 'nk-show__text' }, h('h2', null, upgrade.name), h('span', null, what), h('p', null, much),
        next && !next.open ? h('b', { class: 'nk-wait' }, glyph('lock'), t`打到 ${numberOf(next.from)} 就开`)
          : next ? h('button', { class: 'nt-btn is-gold is-tall tk-on' + (save.coins < next.cost ? ' is-off' : ''), type: 'button', 'aria-label': t`买${upgrade.name}，${next.cost} 金币`, onclick: () => buyTool(id, upgrade, next) }, h('b', null, t('升级')), h('span', null, pic('coin', null), big(next.cost)))
          : h('b', { class: 'nk-full' }, t('满级'))));
  }
  const haveOf = (save, id, upgrade) => Math.min(upgrade.levels.length, save.upgrades[id]?.[upgrade.id] ?? 0);
  function toolCell(save, id, upgrade, now) {
    const have = haveOf(save, id, upgrade), next = nextStep(save, id, upgrade, data), can = next?.open && save.coins >= next.cost;
    return h('button', { class: 'nk-cell tk-on' + (upgrade === now ? ' is-on' : ''), type: 'button', 'data-tool': upgrade.id, 'aria-pressed': String(upgrade === now), 'aria-label': `${upgrade.name} ${t`${have} 级`}`, onclick: () => { tool = upgrade.id; sfx('tap'); render(); } },
      h('i', { class: 'nt-pic nk-tool' }, toolPicture(upgrade.id), have > 0 && h('b', { class: 'nt-lv' + (next ? '' : ' is-full') }, next ? String(have) : t('满')), can ? h('u', null, glyph('up')) : next && !next.open && h('s', null, glyph('lock'))), h('small', null, upgrade.name));
  }
  function toolsLook(save, id, steps) {
    const all = upgradesOn(save, id, data), nextOf = (upgrade) => nextStep(save, id, upgrade, data);
    const now = all.find((one) => one.id === tool) ?? all.find((one) => one.id === steps[0]?.id) ?? all.find((one) => nextOf(one)?.open) ?? all[0];
    return [toolStage(save, id, now), venueChips(), h('div', { class: 'nk-cells' }, all.map((one) => toolCell(save, id, one, now)))];
  }
  /** Everything that can be paid at one tap; then a sign says which went up, and how far. */
  function buyAll(id) {
    const all = upgradesOn(getSave(), id, data), was = all.map((one) => haveOf(getSave(), id, one));
    if (!on.buyAll(id)) return;
    raised(el, { icon: clay('kitchen'), title: t('升级成功'), most: 8, rows: all.map((one, i) => [[toolPicture(one.id), one.name], was[i], haveOf(getSave(), id, one)]) });
  }
  function toolsPage(save) {
    const id = placeOf(), steps = cheapestSteps(save, id, data), cost = steps.reduce((all, one) => all + one.cost, 0);
    return [
      LOOK_SHOWN ? toolsLook(save, id, steps) : [venueChips(), h('ul', { class: 'nt-card nt-rows nk-tools' }, upgradesOn(save, id, data).map((upgrade) => toolRow(save, id, upgrade)))],
      steps.length > 1 && main(t('一键升级'), () => buyAll(id), { cost: h('span', { class: 'nt-cost' }, h('i', null, clay('coin')), h('b', null, big(cost))) }),
      () => [h('ul', null, upgradesOn(getSave(), id, data).map(({ name, desc }) => h('li', null, h('b', null, name), h('span', null, desc)))), h('p', null, t('「一键升级」从最便宜的开始买，买到金币不够为止。')), midLevel && h('p', null, t('现在买的，下次开档就用得上。'))],
    ];
  }

  /* ---------------------------------------------------------------- 食材 */
  const crafting = (save) => collection.craftOpen(save, data);
  function foodTile(save, id) {
    const info = collection.materialInfo(save, id), ready = info.ready && crafting(save);
    return h('button', { class: `nk-food is-g${info.grade} tk-on` + (ready ? ' is-ready' : ''), type: 'button', 'data-food': id, 'aria-label': ingredientName(data, id), onclick: () => open({ food: id }) },
      h('i', null, food(id)), h('b', null, ingredientName(data, id)), info.need === null ? h('span', { class: 'nk-top' }, '★★') : progress(info.cards, info.need, 'is-thin ' + (info.ready ? 'is-green' : '')),
      info.grade === 1 && h('u', null, '★'), ready && h('em', { role: 'img', 'aria-label': t('可以升级') }, glyph('up')));
  }
  function foodPage(save) {
    const ids = collection.openIngredients(save, data), many = crafting(save) ? ids.filter((id) => collection.materialInfo(save, id).ready).length : 0;
    return [
      h('div', { class: 'nk-foods' }, ids.map((id) => foodTile(save, id))),
      many > 1 && main(t('一键合成'), () => { const done = on.craftAll(); if (!done?.length) { sfx('error'); return; } over = { many: done }; sfx('perfect'); render(); }),
      () => { const [, fine, best] = GRADES; return [h('p', null, t`食材卡只有大客人会留下，他在每段路的中间和最后。集够就能升级：同一种 ${fine.need} 张变${fine.name}，用它做的菜卖贵 ${percent(fine.share)}；再集 ${best.need} 张变${best.name}，卖贵 ${percent(best.share)}。`)]; },
    ];
  }
  // Only dishes of venues the player can enter are shown.
  const known = (id) => stageIds.some((stage) => access(stage).open && data.STAGES[stage].recipes.includes(id));
  const dearer = (gain) => h('ul', { class: 'nt-card nk-dearer' }, gain.filter(({ recipe }) => known(recipe)).slice(0, 6).map(({ recipe, from, to }) => h('li', null, h('i', null, dish(recipe)), h('b', null, dishName(recipe)), h('span', null, LOOK_SHOWN && pic('coin', 'nt-coin'), then(rm(from), rm(to))))));
  /** The big guests who leave its cards: the furthest ones the player can reach first, then the next one along the road. They are visited from 闯关 (road.js). */
  function sources(id) {
    const all = sourcesOf(id, data).map((level) => { const { stage, stageId, index } = stageOfLevel(data, level.id); return { level, number: numberOf(level.id), open: access(stageId).open && levelOpen(getSave(), !!getSettings().unlockAll, stage, index, data) }; });
    const reached = all.filter(({ open }) => open), next = all.filter(({ open }) => !open);
    const rows = [...reached.slice(-2).reverse(), ...next].slice(0, 2);
    return h('ul', { class: 'nt-card nt-rows nk-from' }, rows.map(({ level, number, open }) => {
      const { left, most } = plus.guestbook.guestState(getSave(), on.now(), level), { name } = BOSSES[level.boss.who];
      return h('li', { class: open ? '' : 'is-shut' }, bossPic(level.boss.who, 'ok'), h('b', null, name), h('small', null, open && left <= most ? t`今天还会来 ${left} 次` : ''), h('span', { class: 'nk-shut' }, !open && glyph('lock'), number));
    }));
  }
  function foodWindow(id) {
    const save = getSave(), info = collection.materialInfo(save, id), gain = collection.craftGain(save, id, data), can = info.ready && crafting(save);
    const raise = () => {
      if (!can) { sfx('error'); toast(info.ready ? t`第 ${numberOf(CRAFT_FROM)} 关开始可以合成。` : t`还差 ${info.need - info.cards} 张食材卡`); return; }
      const res = on.craft(id);
      if (!res?.ok) { sfx('error'); return; }
      over = { better: id, grade: res.grade, gain };
      sfx('perfect');
      render();
    };
    return win(null, close, [
      h('div', { class: 'np-win' }, h('i', { class: 'np-win__pic nk-frame is-g' + info.grade }, food(id)), h('div', null, h('h2', null, ingredientName(data, id)), h('span', { class: 'nt-tag nk-grade is-g' + info.grade }, GRADES[info.grade].name))),
      info.need !== null && [h('div', { class: 'nt-card np-ask' }, h('i', { class: 'nt-i' }, food(id)), h('div', null, progress(info.cards, info.need, 'is-thin ' + (info.ready ? 'is-green' : '')), h('small', null, t`食材卡 ${info.cards}/${info.need}`)), h('span', { class: 'nt-tag nk-grade is-g' + (info.grade + 1) }, GRADES[info.grade + 1].name)),
        h('h3', { class: 'ns-where' }, t('谁会留下')), sources(id),
        gain.some(({ recipe }) => known(recipe)) && [h('h3', { class: 'ns-where' }, t('这些菜会卖贵')), dearer(gain)]],
    ], { foot: info.need !== null && btn(t('升级'), { kind: 'red', cls: 'is-big np-wide', go: raise, off: !can && 'soft' }) });
  }
  const bornWindow = ({ better: id, grade, gain }) => win(null, close, h('div', { class: 'ns-born nk-born is-g' + grade }, h('i', { class: 'ns-born__rays' }), h('i', { class: 'nk-frame is-g' + grade }, food(id)), h('h2', null, ingredientName(data, id)), h('span', { class: 'nt-tag nk-grade is-g' + grade }, GRADES[grade].name),
    gain.some(({ recipe }) => known(recipe)) && dearer(gain), btn(t('好了'), { kind: 'red', cls: 'is-big', go: close })), { wide: 300 });
  const manyWindow = ({ many }) => win(t`${many.length} 种食材变高级了`, close, h('div', { class: 'nk-foods is-few' }, many.slice(0, 30).map(({ id, to }) => h('div', { class: 'nk-food is-g' + to }, h('i', null, food(id)), h('b', null, ingredientName(data, id)), h('span', { class: 'nk-top' }, '★'.repeat(to))))), { foot: btn(t('好了'), { kind: 'red', cls: 'is-big', go: close }) });

  /* ---------------------------------------------------------------- 菜谱 */
  const stageOf = (id) => stageIds.find((one) => data.STAGES[one].recipes.includes(id));
  const priceOf = (id) => data.RECIPES[id].price + priceBonus(data, getSave(), stageOf(id), id) + collection.dishBonus(getSave(), id, data);
  function learned(id) {              // null, or the level it is sold from
    const stage = data.STAGES[stageOf(id)], first = stage.levels.findIndex(({ recipes }) => recipes.includes(id));
    return levelOpen(getSave(), !!getSettings().unlockAll, stage, first, data) ? null : numberOf(stage.levels[first].id);
  }
  const fromLevel = (id) => { const stage = data.STAGES[stageOf(id)]; return numberOf(stage.levels[stage.levels.findIndex(({ recipes }) => recipes.includes(id))].id); };
  const order = (ids) => h('span', { class: 'nk-order' }, ids.map((id, i) => [i > 0 && h('i', { class: 'nt-then' }, '›'), h('i', null, food(id))]));
  const recipeRow = (id) => h('button', { class: 'tk-on', type: 'button', onclick: () => open({ dish: id }) }, h('i', { class: 'nk-dish' }, dish(id)), h('div', { class: 'nt-text' }, h('b', null, dishName(id)), order(data.RECIPES[id].steps)), h('b', { class: 'nk-price' }, cash(priceOf(id))));
  function guests(save) {
    if (only || !collection.regularsOpen(save, data)) return null;
    return h('div', { class: 'nt-card nk-guests' }, Object.entries(REGULARS.people).map(([id, person]) => {
      const hearts = collection.hearts(save, id);
      return h('button', { class: 'tk-on' + (hearts ? '' : ' is-new'), type: 'button', onclick: () => open({ guest: id }) }, h('i', null, guestPicture(person)), h('b', null, hearts ? person.name : '？'), h('span', { class: 'nk-hearts', role: 'img', 'aria-label': `${hearts}/${REGULARS.maxHearts}` }, Array.from({ length: REGULARS.maxHearts }, (_, i) => h('i', { class: i < hearts ? 'is-on' : '' }))));
    }));
  }
  const guestPicture = ({ type }) => h('img', { src: `assets/kitchen/guest-${type}-a.webp`, alt: '', draggable: 'false' });
  function recipesPage(save) {
    const id = placeOf(), ids = only ?? data.STAGES[id].recipes, have = ids.filter((one) => !learned(one)), later = ids.filter(learned);
    return [
      [!only && venueChips(), guests(save), h('div', { class: 'nt-card nt-rows nk-recipes' }, have.map(recipeRow)),
        later.length > 0 && h('p', { class: 'nk-later' }, glyph('lock'), t`还有 ${later.length} 道菜，下一道在 ${learned(later[0])}`)],
      null, () => [h('p', null, t('从左到右照顺序下料，带「+」的是客人加的料。')), collection.regularsOpen(getSave(), data) && h('p', null, REGULARS.line)],
    ];
  }
  function dishWindow(id, shut = close) {
    const recipe = data.RECIPES[id], station = data.STATIONS[recipe.station], asks = Object.values(recipe.mods), fans = Object.values(REGULARS.people).filter(({ likes }) => likes.includes(id));
    if (LOOK_SHOWN) return win(t('做法'), shut, [
      h('div', { class: 'np-win nk-made' }, h('i', { class: 'nk-plate' }, dish(id)), h('div', null, h('h2', null, recipe.name), h('b', { class: 'nk-price' }, cash(priceOf(id))), station.heat && h('span', { class: 'nk-time' }, clay('clock'), t`${recipe.cook.toFixed(1)} 秒`))),
      h('ol', { class: 'nk-flow' }, recipe.steps.map((one, i) => h('li', null, h('i', null, food(one)), h('u', null, String(i + 1)), h('b', null, ingredientName(data, one))))),
      asks.length > 0 && [heading(t('客人有时会说')), h('ul', { class: 'nk-flow is-asks' }, asks.map((mod) => h('li', { class: mod.add ? '' : 'is-not' }, h('i', null, food(mod.add ?? mod.skip)), h('b', null, mod.label), mod.price > 0 && h('em', null, cash(mod.price, 2, '+')))))],
      fans.length > 0 && collection.regularsOpen(getSave(), data) && h('p', { class: 'nk-fans' }, fans.map((person) => h('i', null, guestPicture(person))), t`${fans.map(({ name }) => name).join(t('、'))}最爱吃`),
    ], { wide: 356 });
    return win(null, shut, [
      h('div', { class: 'np-win' }, h('i', { class: 'nk-plate' }, dish(id)), h('div', null, h('h2', null, recipe.name), h('p', null, h('b', { class: 'nk-price' }, rm(priceOf(id)))), h('small', null, station.name, station.heat ? ` · ${t`${recipe.cook.toFixed(1)} 秒`}` : ''))),
      h('ol', { class: 'nt-card nk-steps' }, recipe.steps.map((one, i) => h('li', null, h('u', null, String(i + 1)), h('i', null, food(one)), h('b', null, ingredientName(data, one))))),
      asks.length > 0 && [h('h3', { class: 'ns-where' }, t('客人有时会说')), h('ul', { class: 'nk-asks' }, asks.map((mod) => h('li', null, h('span', { class: 'nt-tag ' + (mod.add ? 'is-green' : 'is-red') }, mod.label), h('i', null, food(mod.add ?? mod.skip)), h('span', null, mod.add ? t`多放${ingredientName(data, mod.add)}` : t`不放${ingredientName(data, mod.skip)}`), mod.price > 0 && h('b', { class: 'nt-up' }, `+${rm(mod.price)}`))))],
      fans.length > 0 && collection.regularsOpen(getSave(), data) && h('p', { class: 'nk-fans' }, fans.map((person) => h('i', null, guestPicture(person))), t`${fans.map(({ name }) => name).join(t('、'))}最爱吃`),
    ]);
  }
  function guestWindow(id) {
    const person = REGULARS.people[id], hearts = collection.hearts(getSave(), id), at = stageIds.filter((stage) => access(stage).open);
    const likes = at.map((stage) => person.likes.find((one) => data.STAGES[stage].recipes.includes(one))).filter(Boolean);
    return win(null, close, [
      h('div', { class: 'np-win' }, h('i', { class: 'nk-guest' + (hearts ? '' : ' is-new') }, guestPicture(person)), h('div', null, h('h2', null, hearts ? person.name : t('还没见过')), h('small', null, !hearts ? t('第一次来，会好好点菜。') : hearts < REGULARS.knowsAt ? t`再来 ${REGULARS.knowsAt - hearts} 次，就只说「老样子」。` : t('已经只说「老样子」了，要记住：')))),
      hearts > 0 && h('ul', { class: 'nt-card nk-dearer' }, likes.map((one) => h('li', null, h('i', null, dish(one)), h('b', null, dishName(one)), h('small', null, data.STAGES[stageOf(one)].name)))),
    ]);
  }

  /* -------------------------------------------------------------- 菜升级: the page 菜谱 when the dishes have levels */
  const up = DISH_SHOWN ? createDishUp({ data, icons, on, plus, getSave, toast, sfx }, { from: fromLevel, priceOf: (id) => data.RECIPES[id].price + priceBonus(data, getSave(), stageOf(id), id) }) : null;
  const dishesPage = () => [up.list(kind, (next) => { kind = next; sfx('tap'); render(); }, (id) => open({ up: id })), null, up.about];
  const back = (id) => ({ close: () => open({ up: id }) });
  function upPage({ up: id, lit, how, from, turned }) {
    const page = up.one(id, { back: close, open: (next) => open({ up: next }), how: () => open({ up: id, how: true }), from: (what) => open({ up: id, from: what }), lit,
      again: (res, rows) => { over = { up: id, lit: true, turned: res.colour }; render(); up.cheer(el); if (res.colour === null) raised(el, { icon: dish(id), title: dishName(id), rows, more: res.news && `${res.news.name}${res.news.value ? ` ${res.news.value}` : ''}` }); } });
    if (how) page.append(dishWindow(id, back(id).close));
    if (from) page.append(LOOK_SHOWN ? win(ingredientName(data, from), back(id).close, [h('div', { class: 'np-win' }, h('i', { class: 'np-win__pic nk-frame' }, food(from)), h('small', null, t`食材卡 ${getSave().kit.cards[from] ?? 0}`)), heading(t('谁会留下')), sources(from)], { cls: 'np-titled' })
      : win(null, back(id).close, [h('div', { class: 'np-win' }, h('i', { class: 'np-win__pic nk-frame' }, food(from)), h('div', null, h('h2', null, ingredientName(data, from)), h('small', null, t`食材卡 ${getSave().kit.cards[from] ?? 0}`))), h('h3', { class: 'ns-where' }, t('谁会留下')), sources(from)]));
    if (turned) page.append(up.turned(id, turned, back(id).close));
    return page;
  }

  /* -------------------------------------------------------------- drawing */
  const PAGES = { tools: toolsPage, ...(up ? {} : { food: foodPage }), recipes: (save) => (up && !only ? dishesPage() : recipesPage(save)) };
  // `stageId`: this shop's; `dishes`: only these, as sold in 美食中心; `midLevel`: from a break; `away`: not from the home page
  function render(params = null) {
    if (params && params !== asked) {
      asked = params;
      tab = PAGES[params.tab] ? params.tab : params.tab === 'food' ? 'recipes' : tab;
      if (data.STAGES[params.stageId]) venue = params.stageId;
      only = params.dishes ?? null;
      midLevel = !!params.midLevel; away = !!params.away;
      over = null;
      if (only) tab = 'recipes';
    }
    const save = getSave(), [inside, button, about] = PAGES[tab](save);
    const ready = up ? up.waiting() : crafting(save) && collection.openIngredients(save, data).some((id) => collection.materialInfo(save, id).ready);
    put([
      top(only ? t('菜谱') : t('厨房'), { back: away || midLevel || only ? closeSheet : null, about: () => about(), right: !only && coinPill(save) }),
      !only && seg([{ id: 'tools', name: t('厨具') }, ...(up ? [] : [{ id: 'food', name: t('食材'), dot: ready && t('有食材可以合成') }]), { id: 'recipes', name: t('菜谱'), dot: up && ready && t('有菜可以升级') }], tab, turn),
      h('div', { class: 'nt-body is-' + tab }, inside), button && h('div', { class: 'nt-foot' }, button),
    ], away || midLevel || only ? null : dock('kitchen'), over && (over.up ? upPage(over) : over.food ? foodWindow(over.food) : over.dish ? dishWindow(over.dish) : over.better ? bornWindow(over) : over.many ? manyWindow(over) : guestWindow(over.guest)));
    icons.release?.();
  }
  return { kitchen: { el, render, closed() { over = null; asked = null; only = null; away = midLevel = false; } } };
}
