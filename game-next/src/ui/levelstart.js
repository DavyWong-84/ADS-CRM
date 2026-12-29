// Before a level: one window over the page it was opened from. Its goals, tonight's dishes, what is new in it, what
// comes along (a skill, the 小抄, how the trays stand) and the button that opens the shop.
import { h, glyph, rm } from './dom.js';
import { page, win, btn, main, cost, heading, pic, tickMark, cash, clauses } from './neat.js';
import { skillIcon, temperIcon } from './skillicons.js';
import { sheetIcon, staffIcon, amaIcon } from './lifeicons.js';
import { clay } from './lifeparts.js';
import { stageOfLevel, priceBonus } from './venues.js';
import { variantIngredients, ingredientName, ingredientIcon, dishIcon, plainDish, nameTag } from './dishes.js';
import { layoutPicture } from './layouts.js';
import { LAYOUTS, layoutFrom } from '../game/layouts.js';
import { levelNumber } from '../game/growth.js';
import { BOSSES, dropsOf } from '../game/boss.js';
import { bossPic } from './bosspic.js';
import { THEMES } from '../game/rounds.js';
import { MATE } from '../game/staff.js';
import { upgradesOn, computeLoadout } from '../game/save.js';
import { DISH_SHOWN, ORDER_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const GUARD_MS = 450;                    // a hasty second tap does not start the level before its card was seen
const WOK_FROM = 'hawker-5';             // the level whose story asks for a second wok

/** @param {object} ctx  see createMenus (menus.js) */
export function createLevelStart(ctx) {
  const { data, icons, on, plus, getSave, show, closeSheet, toast, sfx } = ctx, { SKILLS, TEMPERS, GRADES, GREET, REGULARS, ENDLESS, MAX_EXTRA_USES } = plus.powers;
  const { newIn, levelSkills, broughtSkills, bringLimit, skillInfo, endlessRecord } = plus.collection, { STAMINA, staminaState } = plus.daily;
  const { el, put } = page('is-over nl-start');
  let level = null, over = null, shownAt = 0, busy = false, wokBought = null;
  // extra uses chosen here; paid for when the level starts (main.js)
  let shelfLevel = null, bought = {};
  const owing = () => Object.entries(bought).reduce((sum, [id, count]) => sum + count * SKILLS[id].price, 0);
  const usesOf = (id) => (skillInfo(getSave(), id).uses + (bought[id] ?? 0)) * (SKILLS[id].passive ? skillInfo(getSave(), id).value : 1);
  const starsOf = (id) => getSave().stars[id] ?? 0;
  const open = (what) => { over = what; sfx('tap'); render(); };

  function begin(how) {
    if (busy || performance.now() - shownAt < GUARD_MS) return;
    busy = true;                 // building another venue's kitchen takes a moment: say so, and let that be painted first
    render();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (el.hidden || on.play(level.id, how) !== false) { busy = false; return; }
      busy = false;              // not enough stamina: the card is as before
      render();
    }));
  }

  /* ------------------------------------------------------- what is new in it */
  const arrows = (ids, struck = null) => h('span', { class: 'nl-steps' }, ids.map((id, i) => [i > 0 && h('u', null, '›'), h('i', { class: id === struck ? 'is-struck' : '' }, ingredientIcon(data, icons, id))]));
  const priceOf = (stageId, id) => data.RECIPES[id].price + priceBonus(data, getSave(), stageId, id) + plus.collection.dishBonus(getSave(), id, data);
  const news = (tag, picture, name, line) => h('div', { class: 'nl-new' }, h('i', null, picture), h('div', null, h('p', null, h('span', { class: 'nt-tag is-red' }, tag), h('b', null, name)), line));
  /** The dish or the wish the level brings, with how it is done. */
  function newDish(stageId) {
    const { dish, mod: modKey } = level.intro ?? {};
    if (dish) return news(t('新菜'), dishIcon(data, icons, plainDish(dish)), LOOK_SHOWN ? data.RECIPES[dish].name : data.RECIPES[dish].name + ` ${rm(priceOf(stageId, dish))}`, arrows(variantIngredients(data, plainDish(dish)).map(({ id }) => id)));
    if (!modKey) return null;
    const [recipeId, modId] = modKey.split('.'), recipe = data.RECIPES[recipeId], mod = recipe.mods[modId], ids = mod.skip ? recipe.steps : variantIngredients(data, { recipe: recipeId, mods: [modId] }).map(({ id }) => id);
    return news(t('新要求'), dishIcon(data, icons, { recipe: recipeId, mods: [modId], key: `${recipeId}+${modId}` }), `${recipe.name} · ${mod.label}`, arrows(ids, mod.skip));
  }
  function newThing() {
    const fresh = newIn(level.id), say = (text) => h('span', { class: 'nl-say' }, text), layout = layoutFrom(level.id);
    if (level.id === MATE.from) return news(t('新帮手'), staffIcon(MATE), plus.staff.staffName(MATE), say(MATE.line));
    if (fresh.skill) return news(t('新技能'), skillIcon(fresh.skill), SKILLS[fresh.skill].name, say(SKILLS[fresh.skill].line(skillInfo(getSave(), fresh.skill).value)));
    if (fresh.temper) return news(t('新客人'), temperIcon(fresh.temper), TEMPERS[fresh.temper].name, say(TEMPERS[fresh.temper].line));
    if (fresh.bag) return news(t('新玩意'), clay('fubag'), t('福袋'), say(t('在「抽卡」里，一张福袋券抽一个')));
    if (fresh.greet) return news(t('新玩意'), h('b', { class: 'nl-shout' }, t('来！')), GREET.name, say(GREET.line));
    if (fresh.regulars) return news(t('新客人'), clay('friends'), REGULARS.name, say(REGULARS.line));
    if (fresh.craft && DISH_SHOWN) return news(t('新玩意'), clay('baskets'), t('菜升级'), say(t('大客人留下的食材卡，拿去厨房把菜升级，卖得更贵。')));
    if (fresh.craft) return news(t('新玩意'), clay('baskets'), t('合成食材'), say(t`大客人留下的食材卡，${GRADES[1].need} 张一样的合成「${GRADES[1].name}」，菜就卖得贵。`));
    if (layout) return news(t('新阵型'), layoutPicture(layout, data.STAGES[level.id.split('-')[0]]), LAYOUTS[layout].name, say(t('点「摆食材」就能换')));
    return null;
  }
  const bossFacts = () => ({ ...level.boss, ...BOSSES[level.boss.who], ...plus.guestbook.guestState(getSave(), on.now(), level), page: plus.grandma.leavesPage(getSave(), level) && !plus.grandma.hasAma(getSave(), data), gems: plus.guestbook.gemsFor(getSave(), on.now(), level) });
  /** Who comes at the end of it, what he is like and what he leaves. */
  function bossCard() {
    const { who, rounds, name, line, won, left, page, gems } = bossFacts();
    return h('div', { class: 'nl-boss' }, bossPic(who, 'ok'), h('span', { class: 'nt-tag' }, t('大客人')), won && h('span', { class: 'nt-tag nl-left' }, left ? t`今天还会来 ${left} 次` : t('明天再来')), h('div', null,
      h('p', null, h('b', null, name), rounds > 1 && h('span', { class: 'nl-rounds', role: 'img', 'aria-label': t`${rounds} 轮` }, Array.from({ length: rounds }, () => h('i')))),
      h('span', { class: 'nl-say' }, line),
      h('div', { class: 'nl-drops' }, dropsOf(level, data).map((id) => h('i', null, ingredientIcon(data, icons, id))), page ? [h('i', null, clay('page')), h('small', null, t('古早菜谱'))] : h('small', null, t('食材卡')), gems > 0 && h('span', { class: 'nl-gems', 'aria-label': t`钻石 ${gems}` }, clay('gem'), `×${gems}`))));
  }
  /** 「加炉头」: one tap buys the second wok where it is needed. The third nobody needs: it waits in 厨房. */
  function wokOffer(stageId) {
    const save = getSave(), upgrade = upgradesOn(save, stageId, data).find((one) => one.levels.some(({ effect }) => effect.slots?.wok)), has = save.upgrades[stageId]?.[upgrade?.id] ?? 0, next = upgrade?.levels[has], ready = wokBought === level.id;
    if (!upgrade || level.endless || (!ready && (!next || has > 0 || (level.id !== WOK_FROM && (save.coins < next.cost || !starsOf(WOK_FROM)))))) return null;
    const woks = computeLoadout(save, stageId, data).slots.wok ?? 1, buy = () => {
      if (save.coins < next.cost) { sfx('error'); toast(t`金币不够，还差 ${next.cost - save.coins}`); return; }
      wokBought = level.id;
      on.buy(stageId, upgrade.id);
    };
    return h('div', { class: 'nl-wok' + (ready ? ' is-ready' : '') }, h('i', null, h('img', { src: 'assets/kitchen/wok-iron.webp', alt: '' })), h('b', null, ready ? (woks > 2 ? t('三镬已就绪') : t('双镬已就绪')) : t`${upgrade.name} +1`),
      ready ? tickMark() : btn(String(next.cost), { kind: 'gold', icon: 'coin', off: save.coins < next.cost && 'soft', name: t`买${upgrade.name}，${next.cost} 金币`, go: buy }));
  }

  /** 阿嬷 comes along, or stays at home: a tap on her beside the 小抄, a gold rim while she comes. */
  function amaSwitch() {
    const save = getSave(), { hasAma, AMA } = plus.grandma, along = save.seen.ama === true;
    return hasAma(save, data) && h('button', { class: 'nl-ama tk-on' + (along ? ' is-on' : ''), type: 'button', role: 'switch', 'aria-checked': String(along), onclick: () => {
      if (!on.takeAma(!along).ok) return;
      sfx(along ? 'tap' : 'serve');
      toast(along ? t('阿嬷在家休息') : t`阿嬷来了：下料不用照顺序，这关收入 −${Math.round((1 - AMA.earn) * 100)}%`);
      render();
    } }, h('i', null, amaIcon()), h('b', null, t('阿嬷')), !LOOK_SHOWN && h('u'));
  }

  /* ------------------------------------------------------- what comes along */
  /** The skills to bring along for `level`; redraw() is called when one is chosen or bought (also used by the 美食中心). */
  function shelf(level, redraw) {
    const save = getSave(), ids = levelSkills(level.like ?? level.id, data), now = on.now();
    if (!ids.length) return null;
    // another level, or the coins went elsewhere meanwhile: chosen afresh
    if (shelfLevel !== level.id || owing() > save.coins) { shelfLevel = level.id; bought = {}; }
    const taken = broughtSkills(save, level, data, now), left = save.coins - owing(), limit = bringLimit(save, now);
    const choose = (id) => {
      if (taken.includes(id)) { const { name, line } = SKILLS[id]; toast(`${name}：${line(skillInfo(save, id).value)}`); return; }
      const wish = { ...save, kit: { ...save.kit, bring: [...save.kit.bring.filter((one) => one !== id), id] } };
      if (!broughtSkills(wish, level, data, now).includes(id)) { sfx('error'); toast(t`第一次玩这关，先试新技能「${SKILLS[newIn(level.id).skill].short}」`); return; }
      on.bringSkill(id);
      const kept = broughtSkills(getSave(), level, data, now);
      for (const one of Object.keys(bought)) if (!kept.includes(one)) delete bought[one];
      sfx('tap');
      redraw();
    };
    const more = (id) => {
      const { price } = SKILLS[id];
      if (left < price) { sfx('error'); toast(t`金币不够，还差 ${price - left}`); return; }
      sfx('buy');
      bought[id] = (bought[id] ?? 0) + 1;
      redraw();
    };
    return [
      h('div', { class: 'nl-skills' }, ids.map((id) => h('button', { class: 'nl-tile tk-on' + (taken.includes(id) ? ' is-on' : ''), type: 'button', 'aria-pressed': String(taken.includes(id)), 'aria-label': SKILLS[id].name, onclick: () => choose(id) }, h('i', null, skillIcon(id)), h('span', null, SKILLS[id].short), taken.includes(id) && h('em', null, `×${usesOf(id)}`)))),
      h('div', { class: 'nl-more' }, taken.map((id) => ((bought[id] ?? 0) >= MAX_EXTRA_USES ? null : btn([`${SKILLS[id].short} +${SKILLS[id].passive ? skillInfo(save, id).value : 1}`, pic('coin', null), String(SKILLS[id].price)], { off: left < SKILLS[id].price && 'soft', name: t`多带一次${SKILLS[id].name}，${SKILLS[id].price} 金币`, go: () => more(id) }))),
        ids.length > limit && plus.pass.offered(save, data) && plus.cards.cardExtras(save, now).skills === 0 && btn([pic('pass', null), t('月卡 +1')], { go: () => show('pass') })),
    ];
  }
  /** 小抄: how each dish of tonight is done, and which of them get the blue numbers. */
  function dishesWindow(stageId) {
    const save = getSave(), now = on.now(), { count } = plus.cheatsheet.sheetCount(save, now), has = count ? plus.cheatsheet.sheetsFor(save, level, now, data) : [];
    const take = (id) => { if (!has.includes(id) && on.takeSheet(id, level).ok) { sfx('serve'); render(); } };
    return win(t('今晚的菜'), () => { over = null; render(); }, h('div', { class: 'nt-card nt-rows nl-dishes' }, level.recipes.map((id) => h('div', null, h('i', { class: 'nl-dish' }, dishIcon(data, icons, plainDish(id))),
      h('div', { class: 'nt-text' }, h('b', null, data.RECIPES[id].name, h('small', null, cash(priceOf(stageId, id)))), arrows(data.RECIPES[id].steps)),
      count > 0 && (has.includes(id) ? h('span', { class: 'nl-has' }, LOOK_SHOWN ? [1, 2, 3].map((n) => h('i', null, String(n))) : '1 2 3') : btn(t('小抄'), { go: () => take(id) }))))), { wide: 340, about: () => [h('p', null, t('有小抄的菜，客人点到时，要下的料会变蓝，还有 1、2、3 的先后。')), h('p', null, t`一共可以有 ${count} 道菜。终身卡和月卡各多 1 道。`)] });
  }

  /** The stage on top: the street of this venue, on it the big guest of the level or the people who will come, and how many. */
  function stageCard(stageId, tag) {
    const backdrop = { 'background-image': `url(assets/title/bg-${stageId}.webp)` };
    if (level.boss) {
      const { who, name, rounds, won, left, page, gems } = bossFacts();
      return h('div', { class: 'nl-stage is-boss', style: backdrop }, bossPic(who, 'ok'), rounds > 1 && h('span', { class: 'nl-rounds', role: 'img', 'aria-label': t`${rounds} 轮` }, Array.from({ length: rounds }, () => h('i'))), h('div', { class: 'nl-stage__say' }, h('b', { class: 'nl-stage__name' }, name), won && h('span', { class: 'nl-stage__left' }, left ? t`今天还会来 ${left} 次` : t('明天再来')),
        h('div', { class: 'nl-drops' }, dropsOf(level, data).map((id) => h('i', null, ingredientIcon(data, icons, id))), page && h('i', null, clay('page')), gems > 0 && h('i', { class: 'nl-gem', 'aria-label': t`钻石 ${gems}` }, clay('gem'), h('u', null, String(gems))))));
    }
    const line = [...new Set([...(level.types ?? []), 'uncle', 'student', 'auntie'])].slice(0, 3), best = level.endless && endlessRecord(getSave(), level.id.replace(/-endless$/, ''));
    return [h('div', { class: 'nl-stage', style: backdrop }, line.map((type) => h('img', { class: 'nl-stage__guest', src: `assets/kitchen/guest-${type}-a.webp`, alt: '', draggable: 'false' })), level.endless ? h('p', { class: 'nl-stage__many is-record' }, h('b', null, best.money > 0 ? cash(best.money, 0) : '—'), h('span', null, t('最高纪录'))) : h('p', { class: 'nl-stage__many' }, h('b', null, String(level.customers)), h('span', null, t('位客人'))), tag && h('span', { class: 'nl-stage__left' }, tag)),
      level.story && !level.endless && h('p', { class: 'nl-story' }, clauses(level.story))];
  }

  /* ----------------------------------------------------------------- drawing */
  function render(params = null) {
    if (params && (el.hidden || params.level.id !== level?.id)) { level = params.level; over = null; busy = false; wokBought = null; shownAt = performance.now(); on.prepare?.(level.id); }
    else if (params) level = params.level;
    const save = getSave(), { stageId, stage, index } = stageOfLevel(data, level.id), first = starsOf(level.id) === 0, played = Object.values(save.stars).some((count) => count > 0), price = cost('drum', STAMINA.level);
    price.classList.toggle('is-short', staminaState(save, data, on.now()).have < STAMINA.level);
    const has = plus.cheatsheet.sheetCount(save, on.now()).count ? plus.cheatsheet.sheetsFor(save, level, on.now(), data) : [], fresh = first && !level.endless ? [newDish(stageId), newThing()].filter(Boolean) : [];
    const offer = fresh.length && level.id !== WOK_FROM ? null : wokOffer(stageId), tip = first && !fresh.length && !offer && !level.boss && level.intro?.tip, kit = shelf(level, () => render()), record = level.endless && endlessRecord(save, level.id.replace(/-endless$/, ''));
    const spent = !!level.boss && plus.guestbook.guestState(save, on.now(), level).left === 0, tag = level.theme ? THEMES[level.theme].name : null, number = level.endless ? stage.name : levelNumber(data, stageId, index);
    const keys = [played && !spent && btn(t('摆食材'), { cls: 'is-big', go: () => begin({ arrange: true }) }), (spent && ctx.adKey('guest', { what: level.id, wide: true })) || main(busy ? t('备料中…') : spent ? t('明天再来') : t('开档'), () => begin(), { cost: spent ? null : price, off: spent })];
    put([], null, over === 'dishes' ? dishesWindow(stageId) : win(LOOK_SHOWN ? `${number} ${level.name}` : null, closeSheet, [
      LOOK_SHOWN ? stageCard(stageId, tag) : h('div', { class: 'nl-head' }, h('h2', null, `${number} ${level.name}`), h('p', null, level.endless ? ENDLESS.line : [t`${level.customers} 位客人`, tag && h('span', { class: 'nt-tag is-red' }, tag)]), !level.endless && level.story && h('p', { class: 'nl-story' }, level.story)),
      level.endless ? !LOOK_SHOWN && h('div', { class: 'nt-card nl-record' }, h('small', null, t('最高纪录')), h('b', null, record.money > 0 ? rm(record.money, 0) : '—'), record.money > 0 && h('small', null, t`${record.served} 位客人`))
        : h('div', { class: 'nt-card nl-goals' }, level.stars.map((goal, i) => h('div', { class: starsOf(level.id) > i ? 'is-got' : '' }, h('span', null, [0, 1, 2].map((k) => h('i', { class: k <= i ? 'is-on' : '' }, glyph('star')))), h('b', null, cash(goal, 0))))),
      level.boss && !LOOK_SHOWN && bossCard(), fresh, offer, tip && h('p', { class: 'nl-tip' }, glyph('bulb'), tip),
      heading(t('今晚的菜'), amaSwitch(), h('button', { class: 'nl-link tk-on', type: 'button', onclick: () => open('dishes') }, sheetIcon(), t('小抄'))),
      h('div', { class: 'nl-menu' }, level.recipes.slice(0, 5).map((id) => h('button', { class: 'tk-on', type: 'button', onclick: () => open('dishes') }, h('i', null, dishIcon(data, icons, plainDish(id))), h('span', null, data.RECIPES[id].name), has.includes(id) && h('em', { class: 'nl-has' }, LOOK_SHOWN ? [1, 2, 3].map((n) => h('i', null, String(n))) : '123')))),
      kit && [heading(t('带技能')), kit], LOOK_SHOWN && ctx.sweepRow(level, () => el, () => render()),
    ], { low: ORDER_SHOWN, wide: ORDER_SHOWN ? 460 : 348, cls: 'nl-win' + (level.boss ? ' has-boss' : ''), about: LOOK_SHOWN && level.boss ? () => h('p', null, h('b', null, BOSSES[level.boss.who].name), ' ', BOSSES[level.boss.who].line) : LOOK_SHOWN && level.endless ? () => h('p', null, ENDLESS.line) : null, foot: LOOK_SHOWN ? keys : [ctx.sweepRow(level, () => el, () => render()), h('div', { class: 'nl-go' }, keys)] }));
    // a card with much on it is drawn tighter, so that nobody has to scroll (measured once more when it stands on the screen: before that it has no height)
    const card = el.querySelector('.nl-win'), inside = card?.querySelector('.nt-in-win'), fit = () => { for (const cls of ['is-tight', 'is-tighter']) if (inside && inside.scrollHeight > inside.clientHeight + 1) card.classList.add(cls); };
    fit(); requestAnimationFrame(fit);
    icons.release?.();
  }
  /** The extra uses chosen for this level, and their price; asked for once, when the level starts. */
  function takeBought(levelId) {
    if (shelfLevel !== levelId) bought = {};
    const taken = { uses: bought, price: owing() };
    shelfLevel = null; bought = {};
    return taken;
  }
  return { intro: { el, render, closed() { over = null; busy = false; } }, takeBought, shelf };
}
