// 新手礼: eighteen presents in the player's first hours, each worth more than the one before. The next one is
// counted down from the moment the last one was taken, also while the game is closed; after the last it is over.
//   save.starter = { taken: 0..18, since: ms }     since: when the countdown to the next one began (0: not yet)
// Pure rules, like the rest of game/: `now` in ms, `random` handed in.
import { giveReward, rewardOf } from './daily.js';
import { shardGift, keepGift } from './collection.js';
import { recruit, draft, STAFF_NAMES, PERKS } from './staff.js';
import { shopsOpen } from './business.js';

const STAR = 3;                                                  // staff.js GRADES: A 级
export const SKILL_BOX = 5;                                      // shards of one skill in a 技能随机宝箱
/** What a 随机宝箱 holds: one of these. coins and bags as in daily.js; nest only once a venue trades. */
export const BOX = [{ weight: 35, gems: 200 }, { weight: 30, coins: 12 }, { weight: 20, bag: 20 }, { weight: 15, nest: 10 }];

// after: minutes. Besides the rewards of daily.js: sweeps (扫荡卡), trials (VIP 8 小时卡), skillBox (技能随机宝箱),
// hire (one of the staff, drawn as in 招聘), star (one of grade A), box (随机宝箱).
export const PARTS = [
  { after: 15, gifts: [{ coins: 1 }, { stamina: 30 }, { gems: 100 }, { sweeps: 3 }] },
  { after: 30, gifts: [{ bag: 5 }, { stamina: 60 }, { skillBox: 1 }, { coins: 5 }, { sweeps: 3, gems: 150 }, { skillBox: 2 }] },
  { after: 60, gifts: [{ trials: 1 }, { stamina: 120 }, { bag: 10 }, { gems: 200 }, { skillBox: 3 }, { sweeps: 5 }, { hire: 3 }, { star: 1, box: 1 }] },
];
export const PRESENTS = PARTS.flatMap(({ after, gifts }) => gifts.map((gift) => ({ after, ...gift })));

/** Begins the countdown to the first one; true when it was not running yet. */
export function beginStarter(save, now) {
  if (save.starter.since || save.hero.who === null) return false;
  save.starter.since = now;
  return true;
}

/** { taken, open: there is one to come, left: seconds until it can be taken, ready } */
export function starterState(save, now) {
  const { taken, since } = save.starter, next = PRESENTS[taken];
  if (!next || !since) return { taken, open: false, left: null, ready: false };
  const wait = next.after * 60, left = Math.min(wait, Math.max(0, Math.ceil(wait - (now - since) / 1000)));
  return { taken, open: true, left, ready: left === 0 };
}

/** What a present will be, for the page: as rewardOf, with the kinds of this file. */
export const presentOf = (save, data, { sweeps = 0, trials = 0, skillBox = 0, hire = 0, star = 0, box = 0, ...plain }) => ({ ...rewardOf(save, data, plain), sweeps, trials, skillBox, hire, star, box });

export function takeStarter(save, data, now, random) {
  const state = starterState(save, now);
  if (!state.ready) return { ok: false, reason: state.open ? 'early' : 'over' };
  const present = PRESENTS[state.taken], got = giveReward(save, data, now, random, present);
  const { sweeps = 0, trials = 0, skillBox = 0, hire = 0, star = 0, box = 0 } = present;
  if (sweeps) { save.sweeps += sweeps; got.push({ kind: 'sweeps', count: sweeps }); }
  if (trials) { save.pass.trials += trials; got.push({ kind: 'trial', count: trials }); }
  for (let i = 0; i < skillBox; i++) { const gift = shardGift(save, data, random, SKILL_BOX); keepGift(save, gift); got.push(gift); }
  const staff = [...(hire ? draft(save, random, hire) : []), ...(star ? [recruit(save, { grade: STAR, perk: pick(Object.keys(PERKS), random), face: Math.floor(random() * STAFF_NAMES.length) % STAFF_NAMES.length })] : [])].filter(Boolean);
  got.push(...staff.map(({ grade, face }) => ({ kind: 'staff', grade, face, count: 1 })));
  // the house is full: 钻石 instead of whoever could not come
  const missed = hire + star - staff.length;
  if (missed) got.push(...giveReward(save, data, now, random, { gems: missed * (star ? 300 : 100) }));
  for (let i = 0; i < box; i++) {
    const { weight, ...inside } = byWeight(BOX.filter(({ nest }) => !nest || shopsOpen(save, data).length > 0), random);
    got.push(...giveReward(save, data, now, random, inside));
  }
  save.starter = { taken: state.taken + 1, since: now };
  return { ok: true, taken: state.taken, got };
}

const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
function byWeight(list, random) {
  let at = random() * list.reduce((sum, { weight }) => sum + weight, 0);
  return list.find(({ weight }) => (at -= weight) < 0) ?? list.at(-1);
}
