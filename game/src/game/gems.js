// 钻石: the second money. It is given (big guests who are won over, the chests of the week, the seventh gift, what opens),
// never inside a bag; it buys what saves time, and the better one of the two ways to hire staff (staff.js HIRE). PACKS are
// what real money will buy one day: nothing is connected to a payment. Before that is done: 钻石 that were bought must not
// be drawn with, or the draw has to be cleared for it first (a game of chance for money, by law of many countries).
import { giveReward, rewardOf, buySnack, snacksLeft, today, STAMINA } from './daily.js';
import { openSkills, skillInfo } from './collection.js';
import { gearState, heroLevel } from './hero.js';
import { swapWorth, cardExtras } from './cards.js';

// `needs`: what has to be open for it to be of use. `snack`: the stamina of 「吃点心」 (daily.js buySnack),
// sold here too: its price, its amount and its count for the day are those of the rule there.
export const GEM_GOODS = [
  { id: 'stamina', name: '体力便当', gems: STAMINA.snack.gems, reward: { stamina: STAMINA.snack.gives }, snack: true },
  { id: 'shards', name: '技能碎片', gems: 60, reward: { shards: 6 }, needs: 'skill' },
  { id: 'wok', name: '镬碎片', gems: 60, reward: { pieces: ['wok', 6] }, needs: 'wok' },
  { id: 'outfit', name: '时装碎片', gems: 60, reward: { pieces: ['outfit', 6] }, needs: 'outfit' },
];
/**
 * 换金币: `free` times a day for nothing, then `more` times for 钻石. What it gives goes by the level of the
 * 头家: about what three levels pay a player who has come that far. With a 月卡 more times (cards.js).
 */
export const SWAP = { free: 3, more: 10, gems: 20, coins: swapWorth };
/** { coins, free: how many are left for nothing today, more: how many for 钻石, gems: the price of the next (0: free), short } */
export function swapState(save, now) {
  const used = today(save, now).swaps, most = SWAP.more + cardExtras(save, now).swaps;
  const free = Math.max(0, SWAP.free - used), more = Math.min(most, SWAP.free + most - used), gems = free ? 0 : SWAP.gems;
  return { coins: SWAP.coins(heroLevel(save).level), free, more: Math.max(0, more), gems, short: Math.max(0, gems - save.gems) };
}
export function swapCoins(save, now) {
  const { coins, free, more, gems, short } = swapState(save, now);
  if (!free && !more) return { ok: false, reason: 'limit' };
  if (short) return { ok: false, reason: 'gems', missing: short };
  save.gems -= gems;
  save.coins += coins;
  save.daily.swaps++;
  return { ok: true, gems, coins };
}
// Written down for that day (nothing of it is in the game yet): US$ 0.99 = 60, 4.99 = 300, 9.99 = 680, 19.99 = 1280,
// 49.90 = 3280, 99.99 = 6480; the first time a pack is bought it brings three times as much.
export const GEM_PACKS = [{ id: 'small', gems: 60 }, { id: 'middle', gems: 330 }, { id: 'large', gems: 980 }];

const useful = (save, data, needs) => (!needs ? true
  : needs === 'skill' ? openSkills(save, data).some((id) => skillInfo(save, id).need !== null)
    : !!gearState(save, needs).next);

/**
 * The shelf: [{ id, name, gems, reward, open, short, left, over }]; open: of use to this player now, short:
 * gems missing, left: how many more of it are sold today (null: no limit), over: sold out for today.
 */
export const gemGoods = (save, data, now) => GEM_GOODS.map(({ id, name, gems, reward, needs, snack }) => {
  const left = snack ? snacksLeft(save, now) : null;
  return {
    id, name, gems, open: useful(save, data, needs), short: Math.max(0, gems - save.gems), left, over: left === 0,
    reward: { ...rewardOf(save, data, reward), pieces: reward.pieces ?? null },
  };
});

export function buyGood(save, data, now, id, random) {
  const good = GEM_GOODS.find((one) => one.id === id);
  if (!good || !useful(save, data, good.needs)) return { ok: false, reason: 'closed' };
  if (good.snack) {
    const res = buySnack(save, data, now);
    return res.ok ? { ok: true, gems: res.gems, got: [{ kind: 'stamina', count: res.stamina }] } : res;
  }
  if (save.gems < good.gems) return { ok: false, reason: 'gems', missing: good.gems - save.gems };
  save.gems -= good.gems;
  return { ok: true, gems: good.gems, got: giveReward(save, data, now, random, good.reward) };
}
