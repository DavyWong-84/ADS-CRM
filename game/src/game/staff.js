// What a venue that trades needs besides coins: building materials (建材) for every step up, and staff
// (员工) who mind it. Staff come in five grades, are hired for coins, can be sent on errands, and three
// of one grade can be trained into one of the next. Materials and staff begin with the first venue that
// trades, that is after the 30 levels of the first venue: nothing of this shows before. Pure functions on
//   save.stock = { brick: 0, wood: 0, tile: 0, neon: 0 }
//   save.staff = { next: 1, list: [{ id, grade, perk, face, attr }], posts: { hawker: [id] }, jobs: [{ task, who, until }],
//                  day: '', done: [taskId], crates: 0, hires: 0 }      (day, done, crates, hires: of today)
// Nothing here costs real money; every price is in coins.

const HOUR = 3600000;
const pick = (list, random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
function byWeight(entries, random) {
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [what, weight] of entries) { roll -= weight; if (roll < 0) return what; }
  return entries.at(-1)[0];
}

/* -------------------------------------------------------------- materials */

/** In the order they come into use: `from` is the building level whose step first asks for it. */
export const MATERIALS = {
  brick: { name: '砖头', from: 2 },
  wood: { name: '木料', from: 2 },
  tile: { name: '瓦片', from: 6 },
  neon: { name: '霓虹灯', from: 11 },
};
export const MATERIAL_IDS = Object.keys(MATERIALS);

/** What the step up TO `level` (2 to 20) asks for, whatever the venue: about 100 crates for all 19 steps of one building. */
export function needsOf(level) {
  const needs = {
    brick: 2 + Math.round(level * 0.4),
    wood: 1 + Math.round(level * 0.18),
    tile: level >= 6 ? 1 + Math.round((level - 6) * 0.15) : 0,
    neon: [11, 13, 15, 16, 18, 20].includes(level) ? 1 : 0,
  };
  return MATERIAL_IDS.filter((id) => needs[id] > 0).map((id) => ({ id, need: needs[id] }));
}

/** 建材包: one thing in each. A few coins come back now and then; it never pays for itself. */
export const CRATE = {
  price: 150,
  perDay: 10,
  odds: [[{ id: 'brick', count: 3 }, 38], [{ id: 'wood', count: 2 }, 28], [{ id: 'tile', count: 2 }, 16], [{ id: 'neon', count: 1 }, 8], [{ coins: [60, 120] }, 10]],
};

export const stockOf = (save, id) => save.stock[id] ?? 0;
export function addStock(save, id, count) { save.stock[id] = stockOf(save, id) + count; }

/* ------------------------------------------------------------------ staff */

/**
 * The five grades, white to gold. `odds`: percent when hiring.
 * Every one who minds a venue adds `income` (a share) to what it earns in an hour. From 师傅 on he also
 * adds `points` to one attribute of the 头家 (never 敏捷; they count as gear, inside its limit of +20).
 * Besides, each has one perk (PERKS): `hours` more that the till holds, `errand` share more brought back
 * from an errand, `crate` chance of one thing more in a 建材包.
 */
export const GRADES = [
  { id: 'trainee', letter: 'D', name: '学徒', odds: 62, income: 0.04, points: 0, hours: 1, errand: 0.1, crate: 0.06 },
  { id: 'helper', letter: 'C', name: '帮厨', odds: 26, income: 0.07, points: 0, hours: 2, errand: 0.2, crate: 0.1 },
  { id: 'master', letter: 'B', name: '师傅', odds: 9, income: 0.11, points: 1, hours: 3, errand: 0.3, crate: 0.15 },
  { id: 'star', letter: 'A', name: '名厨', odds: 2.5, income: 0.16, points: 2, hours: 4, errand: 0.45, crate: 0.22 },
  { id: 'legend', letter: 'S', name: '厨神', odds: 0.5, income: 0.24, points: 3, hours: 6, errand: 0.6, crate: 0.3 },
];
/** The one more thing a member of staff is good at; each as likely as the others. */
export const PERKS = {
  keeper: { name: '管账', key: 'hours' },
  runner: { name: '跑腿', key: 'errand' },
  buyer: { name: '采购', key: 'crate' },
};
/** Attributes of the 头家 that staff can add to. Speed comes from his own points and the stoves alone. */
export const STAFF_ATTRS = ['strength', 'craft', 'energy', 'charm'];
export const STAFF_NAMES = ['阿明', '小芬', '阿强', '丽丽', '福伯', '珍姐', '阿龙', '梁太', '阿杰', '美凤', '钟叔', '苏姨'];
export const HIRE = { price: 300, perDay: 5, most: 40 };
/** So many of one grade, all free, are trained into one of the next. */
export const TRAIN = 3;

/** Seats in a building of that level: 1, from level 6 two, from 11 three, from 16 four. */
export const seatsOf = (level) => 1 + Math.floor((Math.max(1, level) - 1) / 5);
/** Staff that must mind the building before it can be built up TO `level`: every seat it has by then but the new one. */
export const staffNeeded = (level) => seatsOf(level) - 1;

/** save.staff of today: what is counted by the day begins anew. A clock that was set back does not begin a day. */
export function staffToday(save, now) {
  const d = new Date(now), two = (n) => String(n).padStart(2, '0'), day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  if (day > save.staff.day) Object.assign(save.staff, { day, done: [], crates: 0, hires: 0 });
  return save.staff;
}

const member = (save, id) => save.staff.list.find((one) => one.id === id) ?? null;
/** Where a member of staff is: { post: stageId } | { job: index } | null (free). */
export function whereabouts(save, id) {
  for (const [stageId, ids] of Object.entries(save.staff.posts)) if (ids.includes(id)) return { post: stageId };
  const job = save.staff.jobs.findIndex((one) => one.who === id);
  return job < 0 ? null : { job };
}
export const freeStaff = (save) => save.staff.list.filter(({ id }) => !whereabouts(save, id));

function addMember(save, grade, perk, face) {
  const id = save.staff.next++, one = { id, grade, perk, face, attr: STAFF_ATTRS[(id + face) % STAFF_ATTRS.length] };
  save.staff.list.push(one);
  return one;
}
/** One who comes as a gift (codes.js): { grade, perk, face }; null when the house is full. */
export const recruit = (save, { grade, perk, face }) => (save.staff.list.length < HIRE.most ? addMember(save, grade, perk, face) : null);

/**
 * What a member of staff brings: { income, points, attr, hours | errand | crate }; attr is null below 师傅.
 * income, points and hours count while he minds a venue, crate while he minds any, errand on an errand.
 */
export function worth({ grade, perk, attr }) {
  const g = GRADES[grade], key = PERKS[perk].key;
  return { income: g.income, points: g.points, attr: g.points > 0 ? attr : null, [key]: g[key] };
}

const posted = (save) => Object.values(save.staff.posts).flat().map((id) => member(save, id)).filter(Boolean);
/** The staff of a venue and what they add to it: { ids, income, hours }. */
export function staffOf(save, stageId) {
  const ids = (save.staff.posts[stageId] ?? []).filter((id) => member(save, id));
  let income = 0, hours = 0;
  for (const id of ids) { const own = worth(member(save, id)); income += own.income; hours += own.hours ?? 0; }
  return { ids, income, hours };
}
/** Points that the staff who mind a venue add to the attributes of the 头家: { strength: 2, … }. */
export function staffPoints(save) {
  const points = {};
  for (const one of posted(save)) { const { attr, points: n } = worth(one); if (attr) points[attr] = (points[attr] ?? 0) + n; }
  return points;
}
/** Chance of one thing more in a 建材包: what the 采购 who mind a venue add up to. */
export const crateLuck = (save) => Math.min(1, posted(save).reduce((sum, one) => sum + (worth(one).crate ?? 0), 0));

export const hiresLeft = (save, now) => Math.max(0, HIRE.perDay - staffToday(save, now).hires);
/** Hires one for coins: mostly 学徒, a 厨神 once in two hundred. */
export function hire(save, now, random) {
  if (hiresLeft(save, now) < 1) return { ok: false, reason: 'limit' };
  if (save.staff.list.length >= HIRE.most) return { ok: false, reason: 'full' };
  if (save.coins < HIRE.price) return { ok: false, reason: 'coins', missing: HIRE.price - save.coins };
  save.coins -= HIRE.price;
  save.staff.hires++;
  const grade = byWeight(GRADES.map(({ odds }, i) => [i, odds]), random), perk = pick(Object.keys(PERKS), random);
  return { ok: true, price: HIRE.price, one: addMember(save, grade, perk, Math.floor(random() * STAFF_NAMES.length) % STAFF_NAMES.length) };
}

/** Grades of which three are free to be trained into one of the next. */
export const trainable = (save) => GRADES.map((_, grade) => grade).filter((grade) => grade < GRADES.length - 1 && freeStaff(save).filter((one) => one.grade === grade).length >= TRAIN);
/** Three free ones of a grade become one of the next: he keeps the name and the perk of the first. */
export function train(save, grade) {
  const three = freeStaff(save).filter((one) => one.grade === grade).slice(0, TRAIN);
  if (grade >= GRADES.length - 1 || three.length < TRAIN) return { ok: false, reason: 'few' };
  save.staff.list = save.staff.list.filter((one) => !three.includes(one));
  return { ok: true, one: addMember(save, grade + 1, three[0].perk, three[0].face) };
}

/** Puts a free member of staff into a venue that trades and has a seat left (`level`: of its building). */
export function post(save, stageId, id, level) {
  const one = member(save, id), ids = staffOf(save, stageId).ids;
  if (!one || whereabouts(save, id)) return { ok: false, reason: 'busy' };
  if (ids.length >= seatsOf(level)) return { ok: false, reason: 'seats' };
  save.staff.posts[stageId] = [...ids, id];
  return { ok: true };
}
export function unpost(save, id) {
  const at = whereabouts(save, id);
  if (!at?.post) return { ok: false, reason: 'free' };
  save.staff.posts[at.post] = save.staff.posts[at.post].filter((other) => other !== id);
  return { ok: true, stageId: at.post };
}

/** A venue begins to trade: its first 学徒 stands in it. (Materials are not given: they come from crates, errands and chests.) */
export function welcome(save, stageId) {
  const one = addMember(save, 0, 'keeper', save.staff.list.length % STAFF_NAMES.length);
  save.staff.posts[stageId] = [...(save.staff.posts[stageId] ?? []), one.id];
  return one;
}
/** A venue no longer trades: its staff are free again. */
export function sendHome(save, stageId) { delete save.staff.posts[stageId]; }

/* ----------------------------------------------------------------- crates */

export const cratesLeft = (save, now) => Math.max(0, CRATE.perDay - staffToday(save, now).crates);
/** Buys one 建材包. @returns {{ ok, price?, gift?: { id, count, more: boolean } | { coins } }}  more: a 采购 found one more */
export function buyCrate(save, now, random) {
  if (cratesLeft(save, now) < 1) return { ok: false, reason: 'limit' };
  if (save.coins < CRATE.price) return { ok: false, reason: 'coins', missing: CRATE.price - save.coins };
  save.coins -= CRATE.price;
  save.staff.crates++;
  const inside = byWeight(CRATE.odds, random);
  if (inside.coins) {
    const [least, most] = inside.coins, coins = Math.round((least + random() * (most - least)) / 10) * 10;
    save.coins += coins;
    return { ok: true, price: CRATE.price, gift: { coins } };
  }
  const count = inside.count + (random() < crateLuck(save) ? 1 : 0);
  addStock(save, inside.id, count);
  return { ok: true, price: CRATE.price, gift: { id: inside.id, count, more: count > inside.count } };
}

/* ---------------------------------------------------------------- errands */

/** `gives`: [what, how much]; what: a material, 'coins', 'shards' (of a skill) or 'stamina'. */
export const ERRANDS = [
  { id: 'yard', name: '去建材行进货', hours: 2, gives: [['brick', 3], ['wood', 2]] },
  { id: 'market', name: '去巴刹买菜', hours: 1, gives: [['coins', 80]] },
  { id: 'flyers', name: '到街上派传单', hours: 4, gives: [['coins', 220]] },
  { id: 'roof', name: '帮街坊修屋顶', hours: 4, gives: [['tile', 2], ['brick', 2]] },
  { id: 'learn', name: '找老师傅讨教', hours: 8, gives: [['shards', 3]] },
  { id: 'delivery', name: '帮忙送外卖', hours: 2, gives: [['stamina', 10]] },
  { id: 'bazaar', name: '去夜市淘货', hours: 8, gives: [['neon', 1], ['tile', 1]] },
];
export const ERRANDS_A_DAY = 3;

/** The three errands of the day (they change every day, and in a week each comes up three times). */
export function errandsToday(save, now) {
  const { day, done } = staffToday(save, now), [y, m, d] = day.split('-').map(Number), n = Math.round(Date.UTC(y, m - 1, d) / 86400000);
  return Array.from({ length: ERRANDS_A_DAY }, (_, i) => ERRANDS[(n * ERRANDS_A_DAY + i) % ERRANDS.length]).map((errand) => ({ ...errand, sent: done.includes(errand.id) }));
}

/** What he will bring back: a 跑腿 brings more (counts are rounded up, coins to tens). */
export function errandGifts(errand, one) {
  const more = 1 + (worth(one).errand ?? 0);
  return errand.gives.map(([what, count]) => ({ what, count: what === 'coins' ? Math.round((count * more) / 10) * 10 : Math.ceil(count * more - 1e-9) }));
}

/** Sends a free member of staff on one of today's errands; each errand once a day. */
export function sendOut(save, now, taskId, id) {
  const errand = errandsToday(save, now).find((one) => one.id === taskId), one = member(save, id);
  if (!errand || errand.sent) return { ok: false, reason: 'gone' };
  if (!one || whereabouts(save, id)) return { ok: false, reason: 'busy' };
  save.staff.done.push(taskId);
  save.staff.jobs.push({ task: taskId, who: id, until: now + errand.hours * HOUR });
  return { ok: true, until: now + errand.hours * HOUR };
}

/** Errands under way: [{ index, errand, one, left (seconds), ready, gifts }]. */
export function jobsState(save, now) {
  return save.staff.jobs.map((job, index) => {
    const errand = ERRANDS.find(({ id }) => id === job.task), one = member(save, job.who);
    return errand && one ? { index, errand, one, left: Math.max(0, Math.round((job.until - now) / 1000)), ready: now >= job.until, gifts: errandGifts(errand, one) } : null;
  }).filter(Boolean);
}

/**
 * He is back: coins and materials are booked here; { what: 'shards' | 'stamina' } is for the caller to book
 * (collection.js, daily.js), which this file does not know.
 */
export function collectJob(save, now, index) {
  const job = jobsState(save, now).find((one) => one.index === index);
  if (!job) return { ok: false, reason: 'gone' };
  if (!job.ready) return { ok: false, reason: 'early', left: job.left };
  save.staff.jobs.splice(index, 1);
  for (const { what, count } of job.gifts) {
    if (what === 'coins') save.coins += count;
    else if (MATERIALS[what]) addStock(save, what, count);
  }
  return { ok: true, gifts: job.gifts, one: job.one };
}

/** Is there something to do with the staff: someone is back from an errand. */
export const staffWaiting = (save, now) => jobsState(save, now).some(({ ready }) => ready);
