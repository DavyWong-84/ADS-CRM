// 钻石: the second money. It is given (the chests of the week, the seventh gift, what opens), never
// found in a level and never inside a bag; it buys what saves time. PACKS are what real money will buy
// one day: nothing is connected to a payment, and lucky bags stay for coins only.
import { giveReward, rewardOf, buySnack, snacksLeft, STAMINA } from './daily.js';
import { openSkills, skillInfo } from './collection.js';
import { gearState } from './hero.js';

// `needs`: what has to be open for it to be of use. `snack`: the stamina of 「吃点心」 (daily.js buySnack),
// sold here too: its price, its amount and its count for the day are those of the rule there.
export const GEM_GOODS = [
  { id: 'stamina', name: '体力便当', gems: STAMINA.snack.gems, reward: { stamina: STAMINA.snack.gives }, snack: true },
  { id: 'coins', name: '一袋金币', gems: 10, reward: { coins: 6 } },
  { id: 'shards', name: '技能碎片', gems: 15, reward: { shards: 6 }, needs: 'skill' },
  { id: 'wok', name: '镬碎片', gems: 15, reward: { pieces: ['wok', 6] }, needs: 'wok' },
  { id: 'outfit', name: '时装碎片', gems: 15, reward: { pieces: ['outfit', 6] }, needs: 'outfit' },
];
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
