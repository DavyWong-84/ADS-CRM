// 钻石: the second money. It is given (the chests of the week, the seventh gift, what opens), never
// found in a level and never inside a bag; it buys what saves time. PACKS are what real money will buy
// one day: nothing is connected to a payment, and lucky bags stay for coins only.
import { giveReward, rewardOf } from './daily.js';
import { openSkills, skillInfo } from './collection.js';
import { gearState } from './hero.js';

// `needs`: what has to be open for it to be of use.
export const GEM_GOODS = [
  { id: 'stamina', name: '体力便当', gems: 10, reward: { stamina: 60 } },
  { id: 'coins', name: '一袋金币', gems: 10, reward: { coins: 6 } },
  { id: 'shards', name: '技能碎片', gems: 15, reward: { shards: 6 }, needs: 'skill' },
  { id: 'wok', name: '镬碎片', gems: 15, reward: { pieces: ['wok', 6] }, needs: 'wok' },
  { id: 'outfit', name: '时装碎片', gems: 15, reward: { pieces: ['outfit', 6] }, needs: 'outfit' },
];
export const GEM_PACKS = [{ id: 'small', gems: 60 }, { id: 'middle', gems: 330 }, { id: 'large', gems: 980 }];

const useful = (save, data, needs) => (!needs ? true
  : needs === 'skill' ? openSkills(save, data).some((id) => skillInfo(save, id).need !== null)
    : !!gearState(save, needs).next);

/** The shelf: [{ id, name, gems, reward, open, short }]; open: of use to this player now, short: gems missing. */
export const gemGoods = (save, data) => GEM_GOODS.map(({ id, name, gems, reward, needs }) => ({
  id, name, gems, open: useful(save, data, needs), short: Math.max(0, gems - save.gems),
  reward: { ...rewardOf(save, data, reward), pieces: reward.pieces ?? null },
}));

export function buyGood(save, data, now, id, random) {
  const good = GEM_GOODS.find((one) => one.id === id);
  if (!good || !useful(save, data, good.needs)) return { ok: false, reason: 'closed' };
  if (save.gems < good.gems) return { ok: false, reason: 'gems', missing: good.gems - save.gems };
  save.gems -= good.gems;
  return { ok: true, gems: good.gems, got: giveReward(save, data, now, random, good.reward) };
}
