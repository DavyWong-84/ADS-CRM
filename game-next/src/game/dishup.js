// 菜升级: every dish has a level of its own, 1 to 50, and with every ten a new colour. What it costs are the 食材卡
// of its own ingredients (they come from the big guests, collection.js) and coins. A dish is of one of three kinds: it fights
// in 外卖, it helps there, or it makes life in the shops easier. Takes the place of the three grades of the ingredients.
//   save.kit.dishes { ckt: 12 }      a dish that is not in it is of level 1
// Pure functions on the Save object, like collection.js.
import { t } from '../lang/lang.js';

export const TOP = 50, PER_COLOUR = 10;
/** The colours, as those of the staff; red is kept for later. `brings`: what comes with a colour, by the kind of the dish. */
export const COLOURS = [{ id: 'white', name: '白' }, { id: 'green', name: '绿' }, { id: 'blue', name: '蓝' }, { id: 'purple', name: '紫' }, { id: 'gold', name: '金' }];
export const KINDS = [{ id: 'attack', name: '战斗攻击' }, { id: 'aid', name: '战斗辅助' }, { id: 'life', name: '生活·煮菜' }];
/** What each dish is good for besides being sold. `per`: a level gives so much; `most`: at level 50. */
export const DISH = {
  ckt: { kind: 'attack' }, ohchien: { kind: 'attack' }, carrotcake: { kind: 'attack' }, wantan: { kind: 'attack' }, currymee: { kind: 'attack' }, cham: { kind: 'attack' },
  kangkung: { kind: 'attack' }, gulurou: { kind: 'attack' }, sambalprawn: { kind: 'attack' }, eggs: { kind: 'attack' }, butterprawn: { kind: 'attack' }, kamheongcrab: { kind: 'attack' },
  bkt: { kind: 'aid', does: 'heal', per: 0.01 }, hokkien: { kind: 'aid', does: 'hit', per: 0.001 }, roastduck: { kind: 'aid', does: 'crit', per: 0.0006 },
  peachbuns: { kind: 'aid', does: 'trust', per: 0.002 }, steamfish: { kind: 'aid', does: 'slow', per: 0.001 }, kopi: { kind: 'aid', does: 'fog', per: 0.002 },
  teh: { kind: 'life', does: 'fast', per: 0.01 }, toast: { kind: 'life', does: 'money', per: 0.01 }, friedrice: { kind: 'life', does: 'wait', per: 0.001 },
  yeesang: { kind: 'life', does: 'tip', per: 0.002 }, bbqpork: { kind: 'life', does: 'shop', per: 0.001 }, roastcombo: { kind: 'life', does: 'xp', per: 0.001 },
};
/** What a level more gives: to the price in the shop, and to the attack in 外卖. */
export const PRICE_STEP = 0.006, HIT_STEP = 0.01;
/** 菜谱总等级: all dishes together; with every so many levels all shops earn a little more. */
export const TOGETHER = { every: 50, income: 0.005 };

const COLOUR_STEP = [20, 60, 150, 400];                                 // the step into the next colour asks for a heap at once
const CARDS = [(n) => 3 + Math.floor(n / 2), (n) => 8 + n * 2, (n) => 25 + n * 5, (n) => 60 + n * 10, (n) => 170 + n * 20];      // n: 1..9 within the colour
const COIN = [100, 250, 500, 800, 1000];                               // for a card

export const colourOf = (level) => Math.min(COLOURS.length - 1, Math.floor((level - 1) / PER_COLOUR));
export const dishLevel = (save, id) => Math.min(TOP, Math.max(1, save.kit.dishes?.[id] ?? 1));
/** The 食材卡 and coins of the step from this level to the next: { cards, coins } or null at the top. */
export function stepCost(level) {
  if (level >= TOP) return null;
  const colour = colourOf(level), n = level - colour * PER_COLOUR, cards = n === PER_COLOUR ? COLOUR_STEP[colour] : CARDS[colour](n);
  return { cards, coins: cards * COIN[colour] };
}
/** { level, colour, top, needs: [{ id, need, have }], coins, turn: does the next level bring a new colour, ready, missing: 'cards' | 'coins' | null } */
export function dishInfo(save, id, data, level = dishLevel(save, id)) {
  const cost = stepCost(level), kinds = [...new Set(data.RECIPES[id].steps)], each = cost && Math.ceil(cost.cards / kinds.length);
  const needs = cost ? kinds.map((one) => ({ id: one, need: each, have: save.kit.cards[one] ?? 0 })) : [];
  const missing = !cost ? null : needs.some(({ need, have }) => have < need) ? 'cards' : save.coins < cost.coins ? 'coins' : null;
  return { level, colour: colourOf(level), top: !cost, needs, coins: cost?.coins ?? 0, turn: !!cost && colourOf(level + 1) > colourOf(level), missing, ready: !!cost && !missing };
}
/** One level more. */
export function raiseDish(save, id, data) {
  const info = dishInfo(save, id, data);
  if (!info.ready) return { ok: false, reason: info.top ? 'max' : info.missing };
  for (const { id: one, need } of info.needs) save.kit.cards[one] -= need;
  save.coins -= info.coins;
  (save.kit.dishes ??= {})[id] = info.level + 1;
  return { ok: true, level: info.level + 1, colour: info.turn ? info.colour + 1 : null, price: info.coins };
}
/** As many levels as there is enough for, up to the next colour. */
export function raiseMany(save, id, data) {
  let last = raiseDish(save, id, data), price = last.price ?? 0, n = last.ok ? 1 : 0;
  while (last.ok && last.colour === null) { const more = raiseDish(save, id, data); if (!more.ok) break; last = more; price += more.price; n++; }
  return n ? { ...last, ok: true, steps: n, price } : last;
}
/** 食材卡 for the dish of his choice, as many of each of what is in it. */
export function cardsFor(save, id, count, data) {
  const kinds = [...new Set(data.RECIPES[id].steps)], each = Math.ceil(count / kinds.length);
  for (const one of kinds) save.kit.cards[one] = (save.kit.cards[one] ?? 0) + each;
  return kinds.map((ingredient) => ({ kind: 'card', ingredient, count: each }));
}
export const priceShare = (level) => (level - 1) * PRICE_STEP;
export const hitShare = (level) => (level - 1) * HIT_STEP;
/** What an aid or a dish of the kitchen gives at this level, as a share. */
export const aidShare = (id, level) => (DISH[id].per ?? 0) * (DISH[id].per >= 0.01 ? level - 1 : level);
export const allLevels = (save, ids) => ids.reduce((sum, id) => sum + dishLevel(save, id), 0);
export const togetherShare = (sum) => Math.floor(sum / TOGETHER.every) * TOGETHER.income;

const percent = (share) => `${Math.round(share * 1000) / 10}%`;
/** What it does, in words: [where it counts, what grows, how much at this level]. */
const DOES = {
  heal: () => [t('外卖'), t('信誉补多')], hit: () => [t('外卖'), t('全部菜的攻击')], crit: () => [t('外卖'), t('全部菜的暴击')], trust: () => [t('外卖'), t('信誉上限')],
  slow: () => [t('外卖'), t('单走慢')], fog: () => [t('外卖'), t('单看不到路')], fast: () => [t('外卖'), t('做菜加快的效果')], money: () => [t('外卖'), t('多赚的效果')],
  wait: () => [t('全部店'), t('客人多等')], tip: () => [t('全部店'), t('小费')], shop: () => [t('全部店'), t('店铺收入')], xp: () => [t('全部店'), t('经验')],
};
/** { where, what, now, next } of the second line of a dish. */
export function gainOf(id, level) {
  const { kind, does } = DISH[id], next = Math.min(TOP, level + 1);
  if (kind === 'attack') return { where: t('外卖'), what: t('攻击'), now: '+' + percent(hitShare(level)), next: '+' + percent(hitShare(next)) };
  const [where, what] = DOES[does]();
  return { where, what, now: '+' + percent(aidShare(id, level)), next: '+' + percent(aidShare(id, next)) };
}
/** What the colours bring, one sentence each, from green on. */
export const BRINGS = {
  attack: () => [t('暴击率 +3%'), t('三选一更常出现'), t('自己的特效，攻击再 +5%'), t('一上场就带一张「变化」卡')],
  aid: () => [t('效果 +5%'), t('效果 +10%'), t('自己的特效，效果 +15%'), t('效果 +25%')],
  life: () => [t('效果 +5%'), t('效果 +10%'), t('客人多给小费 +3%'), t('效果 +25%')],
};
