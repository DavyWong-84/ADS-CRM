// What a venue that trades needs besides coins: building materials (建材) for every step up, and staff
// (员工) who mind it. Staff come in five grades, are drawn for coins, can be sent on errands, and ten
// of one grade become one of the next (the two highest steps also ask for 燕窝). Materials and staff begin with the first venue that
// trades, that is after the 30 levels of the first venue: nothing of this shows before. Pure functions on
//   save.stock = { brick: 0, wood: 0, tile: 0, neon: 0 }
//   save.staff = { next: 1, list: [{ id, grade, perk, face, attr, gx?, gp? (guard.js) }], posts: { hawker: [id] }, jobs: [{ task, who, until }],
//                  day: '', done: [taskId] }      (done: of that day)
//                  drawn: { star: 0, look: 0 }         draws for 钻石 since the last 名厨, the last clothes (HIRE.sure)
//                  sent: { day: '', week: '' } }      sent: the last letters of the 厨神 who send something (mail.js)
// Nothing here costs real money; every price is in coins.
import { meet } from './portrait.js';
import { LEGEND } from './balance.js';
import { t } from '../lang/lang.js';
import { CREW_SHOWN } from '../upcoming.js';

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
  // 升级食材: no building asks for it. It is what the ten 师傅 (名厨) need besides themselves to become one
  // 名厨 (厨神), and comes from two places only: one of the errands, and the last chest of the week.
  nest: { name: '燕窝', from: null },
  // 小丑卡: stands in for anybody of its grade when 厨神 are made (MERGE). One for each venue with all of its stars (unlocks.js).
  jokerA: { name: 'A 级小丑卡', from: null },
  // ... and in the place of an S when another one rises by a star (STARS). For the 50th and the 100th stage of 外卖守店 (guard-data.js FIRST).
  jokerS: { name: 'S 级小丑卡', from: null },
  // 招聘券: one draw each, kept as long as he likes. From 外卖守店 (guard-data.js TICKETS).
  hire: { name: '普通招聘券', from: null },
  hireTop: { name: '高级招聘券', from: null },
  bagTicket: { name: '福袋券', from: null },                    // powers.js BAG; from the chests of the day and the week
  shardTicket: { name: '技能碎片券', from: null },               // powers.js SHARD_DRAW; from the last chest of a day and 美食中心
};
const SHOP_TOP = 20;                                             // business.js SHOP_MAX
export const MATERIAL_IDS = Object.keys(MATERIALS).filter((id) => MATERIALS[id].from !== null);
/** Ten in one go cost a tenth less, whatever is drawn: bags, staff or materials. */
export const MANY = 10;
export const dealOf = (price, count) => (count >= MANY / 2 ? Math.round(price * count * 0.9) : price * count);

/** What the step up TO `level` (2 to 20) asks for, whatever the venue: 216 things for all 19 steps of one building. */
export function needsOf(level) {
  const needs = {
    brick: 2 + Math.round(level * 0.4),
    wood: 1 + Math.round(level * 0.18),
    tile: level >= 6 ? 1 + Math.round((level - 6) * 0.15) : 0,
    neon: [11, 13, 15, 16, 18, 20].includes(level) ? 1 : 0,
  };
  return MATERIAL_IDS.filter((id) => needs[id] > 0).map((id) => ({ id, need: needs[id] }));
}

/**
 * Materials are found in the levels of a venue, whoever plays them, the player or a sweep: `chance` for each time a level is won. It is what the shop
 * of that same venue lacks most for its next step, so who wants to build a shop goes to its levels. The rest comes from errands and chests.
 */
export const FOUND = { chance: 0.08 };

export const stockOf = (save, id) => save.stock[id] ?? 0;
export function addStock(save, id, count) { save.stock[id] = stockOf(save, id) + count; }

/* ------------------------------------------------------------------ staff */

/**
 * The five grades, white to gold.
 * Every one who minds a venue adds `income` (a share) to what it earns in an hour, about twice as much with every
 * grade: 1, 2, 4, 10, 24 percent. From 师傅 on he also
 * adds `points` to one attribute of the 头家 (never 敏捷; they count as gear, inside its limit of +20).
 * Besides, each has one perk (PERKS): `hours` more that the till holds, `errand` share more brought back
 * from an errand, `crate` chance of one more when a level holds a material.
 */
export const GRADES = [
  { id: 'trainee', letter: 'D', name: '学徒', income: 0.01, points: 0, hours: 1, errand: 0.1, crate: 0.06 },
  { id: 'helper', letter: 'C', name: '帮厨', income: 0.02, points: 0, hours: 2, errand: 0.2, crate: 0.1 },
  { id: 'master', letter: 'B', name: '师傅', income: 0.04, points: 1, hours: 3, errand: 0.3, crate: 0.15 },
  { id: 'star', letter: 'A', name: '名厨', income: 0.10, points: 2, hours: 4, errand: 0.45, crate: 0.22 },
  { id: 'legend', letter: 'S', name: '厨神', income: 0.24, points: 3, hours: 6, errand: 0.6, crate: 0.3 },
];
/** The one more thing a member of staff is good at; each as likely as the others. */
export const PERKS = {
  keeper: { name: '管账', key: 'hours' },
  runner: { name: '跑腿', key: 'errand' },
  buyer: { name: '采购', key: 'crate' },
};
/** Attributes of the 头家 that staff can add to. Speed comes from his own points and the stoves alone. */
export const STAFF_ATTRS = ['strength', 'craft', 'energy', 'charm'];
export const STAFF_NAMES = ['阿明', '阿莲', '阿强', '安妮姐', '福伯', '珍姨', '阿弟', '美玲', '拉朱', '小美', '阿丁哥', '阿发'];
/** The same twelve as they are shown: and the title of a 师傅 or 名厨. */
export const CREW = [
  { name: () => t('阿明'), street: '火候之王' },
  { name: () => t('阿莲'), street: '招客女王' },
  { name: () => t('阿强'), street: '双镬高手' },
  { name: () => t('安妮姐'), street: '甜嘴女王' },
  { name: () => t('福伯'), street: '不老厨神' },
  { name: () => t('珍姨'), street: '生意女王' },
  { name: () => t('阿弟'), street: '大炒天王' },
  { name: () => t('美玲'), street: '算盘皇后' },
  { name: () => t('拉朱'), street: '夜市之王' },
  { name: () => t('小美'), street: '救火天后' },
  { name: () => t('阿丁哥'), street: '沙爹大师' },
  { name: () => t('阿发'), street: '大胃王' },
];
const STREET_FROM = 2;
/** What everybody calls him, whatever his grade. */
export const staffName = ({ face }) => (CREW_SHOWN ? CREW[face % CREW.length].name() : STAFF_NAMES[face % STAFF_NAMES.length]);
/** The title he goes by: of the street for a 师傅 and a 名厨, of the gods for a 厨神, none below. */
export const titleOf = ({ grade, face }) => (grade >= LEGEND_FROM ? LEGENDS[face % LEGENDS.length].title : CREW_SHOWN && grade >= STREET_FROM ? CREW[face % CREW.length].street : null);

/**
 * 厨神: from this grade on everybody is somebody, with a title and a gift of his own. By face, like STAFF_NAMES. A gift
 * works as soon as he is in the house, wherever he is; two of the same person count once. How much: balance.js LEGEND.
 */
export const LEGEND_FROM = 4;
const share = (part) => `${Math.round(part * 1000) / 10}%`;
export const LEGENDS = [
  { title: '火神', key: 'perfect', line: (by) => t`「刚刚好」的时间长 ${share(by)}` },
  { title: '花仙', key: 'wait', line: (by) => t`客人多等 ${share(by)}` },
  { title: '狮王', key: 'twice', line: (by) => t`${share(by)} 机会多出一份` },
  { title: '蝶后', key: 'tip', line: (by) => t`小费 +${share(by)}` },
  { title: '仙翁', key: 'stamina', line: (by) => t`每天多送 ${by} 体力` },
  { title: '财神', key: 'income', line: (by) => t`所有店每小时多赚 ${share(by)}` },
  { title: '龙王', key: 'best', line: (by) => t`每关最贵的菜贵 ${share(by)}` },
  { title: '算神', key: 'hours', line: (by) => t`所有店的钱箱多装 ${by} 小时` },
  { title: '星君', key: 'endless', line: (by) => t`「不打烊」金币 +${share(by)}` },
  { title: '凤凰', key: 'rescue', line: (by) => t`每关 ${by} 次，煮焦了自动救回` },
  { title: CREW_SHOWN ? '虎王' : '鹤仙', key: 'xp', line: (by) => t`闯关经验 +${share(by)}` },
  { title: CREW_SHOWN ? '食神' : '月神', key: 'nest', line: (by) => t`每周多送 ${by} 个燕窝` },
];
/**
 * 升星: a 厨神 rises by stars, for more and more others of his grade: `any`: whoever they are, `same`: he himself once more.
 * plus: how much his gift and his 守店技能 have grown by then, as a share. What is counted in whole ones grows when a whole one
 * is full, and what there is one of has two at the top. `joker`: the card that goes in the place of one of them, one each time.
 */
export const STARS = {
  steps: [{ any: 1 }, { any: 1 }, { any: 2 }, { any: 2 }, { any: 2 }, { same: 1, any: 1 }, { same: 1, any: 2 }, { same: 1, any: 2 }, { same: 1, any: 3 }, { same: 2, any: 3 }].map(({ same = 0, any }) => ({ same, any })),
  plus: [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.26, 0.32, 0.38, 0.44, 0.5], joker: 'jokerS',
};
STARS.most = STARS.steps.length;
export const starPlus = (up = 0) => STARS.plus[Math.min(STARS.most, up)];
export const starred = (by, up = 0) => (by < 1 ? by * (1 + starPlus(up)) : by === 1 ? (up >= STARS.most ? 2 : 1) : Math.floor(by * (1 + starPlus(up)) + 1e-9));
/** { title, key, by, line } of a 厨神, line in words; null for everybody else. */
export function legendOf({ grade, face, up = 0 }) {
  if (grade < LEGEND_FROM) return null;
  const { title, key, line } = LEGENDS[face % LEGENDS.length], steps = LEGEND[key], by = starred(steps[Math.min(grade - LEGEND_FROM, steps.length - 1)], up);
  return { title, key, by, line: line(by) };
}
/** What the 厨神 of the house do, by key of LEGEND: { perfect: 0.15, wait: 0, … }. */
export function legendPowers(save) {
  const all = Object.fromEntries(Object.keys(LEGEND).map((key) => [key, 0]));
  for (const one of save.staff.list) { const own = legendOf(one); if (own) all[own.key] = Math.max(all[own.key], own.by); }
  return all;
}

/**
 * Two ways to hire. For coins: `price` in lucky bags, like that of a lucky bag; nobody above a 师傅. For 钻石: `gems` each; nobody
 * above a 厨神, and that one so seldom that making him (MERGE: about 90 draws) is the shorter way. `odds`: percent by grade, D to S. `sure`: at the latest the so many-th
 * draw since the last one is a 厨神 (star), or clothes (look) in the place of a person. `most`: room in the house.
 */
export const HIRE = { most: 99, coins: { price: 1, ticket: 'hire', odds: [62, 28, 10, 0, 0] }, gems: { gems: 300, ticket: 'hireTop', odds: [0, 55.5, 40, 4, 0.5], sure: { star: 30, look: 200 } } };
const STAR = 4;
/** How many draws for 钻石 are left until then: { star, look }. */
export const sureIn = (save) => Object.fromEntries(Object.entries(HIRE.gems.sure).map(([what, most]) => [what, most - save.staff.drawn[what]]));
/**
 * By the grade that is given: so many of it, all free, become one of the next; `same`: how many of them must be the
 * same person, the one who rises among them (0: anybody will do); `nest`: the 燕窝 that step asks for besides; `joker`: the
 * 小丑卡 that may go in the place of one of them, whoever it is, but never of the one who rises: one card each time.
 */
export const MERGE = { people: [10, 10, 6, 6], same: [0, 0, 2, 3], nest: [0, 0, 5, 5], joker: [null, null, null, 'jokerA'] };

/** Seats in a building of that level: 1, from level 6 two, from 11 three, from 16 four. */
export const seatsOf = (level) => 1 + Math.floor((Math.max(1, level) - 1) / 5);
/** Staff that must mind the building before it can be built up TO `level`: every seat it has by then but the new one. */
export const staffNeeded = (level) => seatsOf(level) - 1;

/** save.staff of today: what is counted by the day begins anew. A clock that was set back does not begin a day. */
export function staffToday(save, now) {
  const d = new Date(now), two = (n) => String(n).padStart(2, '0'), day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  if (day > save.staff.day) Object.assign(save.staff, { day, done: [] });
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
/** The free ones without a padlock (lockMember): who may go when somebody else rises. */
export const spareStaff = (save) => freeStaff(save).filter(({ lock }) => !lock);

function addMember(save, grade, perk, face, attr = null) {
  const id = save.staff.next++, one = { id, grade, perk, face, attr: attr ?? STAFF_ATTRS[(id + face) % STAFF_ATTRS.length] };
  save.staff.list.push(one);
  meet(save, one);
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
/** The staff of a venue and what is added to it, by them and by the 厨神 who do something for every venue: { ids, income, hours }. */
export function staffOf(save, stageId) {
  const ids = (save.staff.posts[stageId] ?? []).filter((id) => member(save, id));
  let { income, hours } = legendPowers(save);
  for (const id of ids) { const own = worth(member(save, id)); income += own.income; hours += own.hours ?? 0; }
  return { ids, income, hours };
}
/** Points that the staff who mind a venue add to the attributes of the 头家: { strength: 2, … }. */
export function staffPoints(save) {
  const points = {};
  for (const one of posted(save)) { const { attr, points: n } = worth(one); if (attr) points[attr] = (points[attr] ?? 0) + n; }
  return points;
}
/** Chance of one more when a material is found: what the 采购 who mind a venue add up to. */
export const buyerLuck = (save) => Math.min(1, posted(save).reduce((sum, one) => sum + (worth(one).crate ?? 0), 0));

/** What `count` of them cost, `how`: 'coins' or 'gems' (`bag`: the price of a lucky bag now). */
// 招聘券 pay when there are enough of them for all of these draws, one each; a part of a draw they never pay
const ticketsFor = (save, count, how) => stockOf(save, HIRE[how].ticket) >= count;
export const hireCost = (bag, count, how = 'coins') => dealOf(how === 'gems' ? HIRE.gems.gems : HIRE.coins.price * bag, count);
/** Draws `count` of them. @returns {{ ok, price?, list?, reason?: 'full' | 'coins' | 'gems', missing? }}  list: members, { look: true } where clothes come (life.js books them) */
export function hire(save, bag, random, count = 1, how = 'coins') {
  const price = ticketsFor(save, count, how) ? 0 : hireCost(bag, count, how);
  if (save.staff.list.length + count > HIRE.most) return { ok: false, reason: 'full' };
  if (save[how] < price) return { ok: false, reason: how, missing: price - save[how] };
  if (price) save[how] -= price; else addStock(save, HIRE[how].ticket, -count);
  if (how === 'coins') return { ok: true, price, list: draft(save, random, count) };
  const { drawn } = save.staff, { sure } = HIRE.gems;
  return { ok: true, price, list: Array.from({ length: count }, () => {
    drawn.star++; drawn.look++;
    if (drawn.look >= sure.look) { drawn.look = 0; return { look: true }; }
    const [one] = draft(save, random, 1, how, drawn.star >= sure.star ? STAR : null);
    if (one.grade >= STAR) drawn.star = 0;
    return one;
  }) };
}
/** ... and the drawing itself, which some presents and the lucky bags do for nothing: as many as there is room for. */
export const draft = (save, random, count, how = 'coins', sure = null) => Array.from({ length: Math.min(count, HIRE.most - save.staff.list.length) }, () => {
  const grade = sure ?? byWeight(HIRE[how].odds.map((odds, i) => [i, odds]).filter(([, odds]) => odds > 0), random), perk = pick(Object.keys(PERKS), random);
  return addMember(save, grade, perk, Math.floor(random() * STAFF_NAMES.length) % STAFF_NAMES.length);
});

/**
 * The four steps from a grade to the next: [{ grade, have, need, same: { have, need } | null, nest: { have, need } | null,
 * joker, ready }]. have: the free ones (whoever minds a venue or is on an errand is not taken); same: the most there are of one
 * person; joker: how many cards there are for this step, null when it takes none; ready: with the help of a card, if there is one.
 */
export function mergeState(save) {
  const free = spareStaff(save), nest = stockOf(save, 'nest');
  return MERGE.nest.map((need, grade) => {
    const have = free.filter((one) => one.grade === grade).length, people = MERGE.people[grade], alike = MERGE.same[grade], most = risers(save, grade)[0]?.ones.length ?? 0;
    const joker = MERGE.joker[grade] ? stockOf(save, MERGE.joker[grade]) : null, help = joker > 0 && most > 0 ? 1 : 0;
    return { grade, have, need: people, same: alike ? { have: most, need: alike } : null, nest: need ? { have: nest, need } : null, joker, ready: have + help >= people && most + help >= alike && nest >= need };
  });
}
export const mergeable = (save) => mergeState(save).filter(({ ready }) => ready).map(({ grade }) => grade);
/** Who can rise from a grade: [{ face, ones }], a person and all the free ones of him, those there are most of first. */
export function risers(save, grade) {
  const people = new Map();
  for (const one of spareStaff(save)) if (one.grade === grade) people.set(one.face, [...(people.get(one.face) ?? []), one]);
  return [...people].map(([face, ones]) => ({ face, ones })).sort((a, b) => b.ones.length - a.ones.length || a.face - b.face);
}
/**
 * Who goes when a person rises: { alike: [himself, the same ones], any: [the others], pool, joker, full }. pool: everybody who can be
 * one of the others, first those there are fewest of, so that nobody's pair is broken up without need; `picked`: ids chosen for them. `card`: a 小丑卡 goes too; joker: in whose place,
 * 'same' (when there are too few of him) or 'any'; full: nobody is missing. `lead`: the id of the one of him who rises (there may be
 * several, each with a perk and an attribute of his own); own: all of him.
 */
export function party(save, grade, face, picked = [], card = false, lead = null) {
  const people = risers(save, grade), all = people.find((one) => one.face === face)?.ones ?? [];
  const own = [...all.filter((one) => one.id === lead), ...all.filter((one) => one.id !== lead)], alike = own.slice(0, MERGE.same[grade]);
  const joker = !card || !own.length ? null : alike.length < MERGE.same[grade] ? 'same' : 'any', others = MERGE.people[grade] - MERGE.same[grade] - (joker === 'any' ? 1 : 0);
  const pool = [...people.filter((one) => one.face !== face).reverse().flatMap(({ ones }) => ones), ...own.slice(alike.length)];
  const wanted = picked.map((id) => pool.find((one) => one.id === id)).filter(Boolean), rest = pool.filter((one) => !wanted.includes(one));
  const any = [...wanted, ...rest].slice(0, others);
  return { alike, any, pool, joker, own: all, full: alike.length + (joker === 'same' ? 1 : 0) === MERGE.same[grade] && any.length === others };
}
/** Free ones of a grade become one of the next: he keeps the name, the perk and the attribute of the first. `face` says who rises; for 名厨 and 厨神 `picked` who the others are, `card` that a 小丑卡 goes for one of them, `lead` which of him. */
export function merge(save, grade, face, picked, card = false, lead = null) {
  const step = mergeState(save)[grade], help = card ? 1 : 0;
  if (card && !(step?.joker > 0)) return { ok: false, reason: 'joker' };
  if (!step || step.have + help < step.need) return { ok: false, reason: 'few' };
  const { alike, any, full } = step.same ? party(save, grade, face ?? risers(save, grade)[0]?.face, picked, card, lead) : { alike: [], any: spareStaff(save).filter((one) => one.grade === grade).sort((a, b) => (b.face === face) - (a.face === face)).slice(0, step.need), full: true };
  const given = [...alike, ...any];
  if (!full) return { ok: false, reason: 'same' };
  if (step.nest && step.nest.have < step.nest.need) return { ok: false, reason: 'nest' };
  save.staff.list = save.staff.list.filter((one) => !given.includes(one));
  if (step.nest) addStock(save, 'nest', -step.nest.need);
  if (card) addStock(save, MERGE.joker[grade], -1);
  const one = addMember(save, grade + 1, given[0].perk, given[0].face, step.same ? given[0].attr : null), most = Math.max(...given.map(({ gx = 0 }) => gx));
  // what he has learned for 外卖守店 (guard.js) stays, and what the best of them had learned is never lost
  if (most > 0) one.gx = most;
  if (given[0].gp) one.gp = given[0].gp;
  return { ok: true, one };
}

/**
 * The next star of somebody, `picks` = who has been put into its places, one entry a place: the id of a member, 'card' (the
 * 小丑卡, one each time, for anybody) or null. { up, most, need: { same, any } | null at the top, cards, seats: [{ same, who, card }],
 * others: every other S as { one, why }, why he can not go ('post' | 'job' | 'up' | 'lock' | null), full: every place is taken };
 * null for whoever is no 厨神.
 */
export function starState(save, id, picks = []) {
  const one = member(save, id);
  if (!one || one.grade < LEGEND_FROM) return null;
  const up = one.up ?? 0, need = STARS.steps[up] ?? null, cards = stockOf(save, STARS.joker), base = { up, most: STARS.most, need, cards };
  if (!need) return { ...base, seats: [], others: [], full: false };
  const why = (other) => { const at = whereabouts(save, other.id); return at ? (at.post ? 'post' : 'job') : other.up ? 'up' : other.lock ? 'lock' : null; };
  const others = save.staff.list.filter((other) => other.id !== id && other.grade === one.grade).map((other) => ({ one: other, why: why(other) }));
  const used = new Set(), seats = Array.from({ length: need.same + need.any }, (_, i) => {
    const same = i < need.same, pick = picks[i] ?? null, who = others.find((other) => other.one.id === pick && !other.why)?.one ?? null;
    if (pick === null || used.has(pick) || (pick === 'card' ? cards < 1 : !who || (same && who.face !== one.face))) return { same, who: null, card: false };
    used.add(pick);
    return { same, who, card: pick === 'card' };
  });
  return { ...base, seats, others, full: seats.every(({ who, card }) => who || card) };
}
const picksOf = (seats) => seats.map(({ who, card }) => (card ? 'card' : who?.id ?? null));
/**
 * 一键放入: the places that are empty yet, taken by himself where it must be him, else by whoever there are most of, he himself
 * last and only when there are more of him than the stars above will ask for. Never the last one of anybody and never the 小丑卡:
 * those the player puts in on purpose.
 */
export function starFill(save, id, picks = []) {
  const state = starState(save, id, picks), out = picksOf(state?.seats ?? []), self = member(save, id);
  const later = STARS.steps.slice(state?.up ?? 0).reduce((sum, { same }) => sum + same, 0);           // (he counts himself: hence more than that)
  const kept = (face) => save.staff.list.filter((other) => other.grade === self.grade && other.face === face && !out.includes(other.id)).length - (face === self.face ? later : 0);
  (state?.seats ?? []).forEach(({ same }, i) => {
    if (out[i] !== null) return;
    const list = state.others.filter(({ one, why }) => !why && !out.includes(one.id) && (same ? one.face === self.face : kept(one.face) > 1)).map(({ one }) => one);
    out[i] = list.sort((a, b) => (a.face === self.face) - (b.face === self.face) || kept(b.face) - kept(a.face) || (a.gx ?? 0) - (b.gx ?? 0) || a.id - b.id)[0]?.id ?? null;
  });
  return out;
}
/** Whether one tap would do for the next star. */
export const starReady = (save, id) => !!starState(save, id, starFill(save, id))?.full;
/** One star more, for sure. What the best of those who go had learned for 外卖守店 is never lost. */
export function starUp(save, id, picks) {
  const one = member(save, id), state = starState(save, id, picks);
  if (!state?.need) return { ok: false, reason: state ? 'most' : 'grade' };
  if (!state.full) return { ok: false, reason: 'few' };
  const given = state.seats.map(({ who }) => who).filter(Boolean), most = Math.max(0, ...given.map(({ gx = 0 }) => gx));
  if (state.seats.some(({ card }) => card)) addStock(save, STARS.joker, -1);
  save.staff.list = save.staff.list.filter((other) => !given.includes(other));
  if (most > (one.gx ?? 0)) one.gx = most;
  one.up = state.up + 1;
  return { ok: true, one, from: state.up };
}
/** The padlock on somebody: as long as it is on, nobody rises by him. */
export function lockMember(save, id, on) {
  const one = member(save, id);
  if (!one) return { ok: false, reason: 'gone' };
  if (on) one.lock = true; else delete one.lock;
  return { ok: true, one };
}

/** Is the same person minding that venue already, whatever the grade? One venue never has anybody twice; `but`: the id of one who leaves it. */
export const twinIn = (save, stageId, face, but = null) => (save.staff.posts[stageId] ?? []).some((id) => id !== but && member(save, id)?.face === face);
/** Puts a free member of staff into a venue that trades and has a seat left (`level`: of its building). */
export function post(save, stageId, id, level) {
  const one = member(save, id), ids = staffOf(save, stageId).ids;
  if (!one || whereabouts(save, id)) return { ok: false, reason: 'busy' };
  if (ids.length >= seatsOf(level)) return { ok: false, reason: 'seats' };
  if (twinIn(save, stageId, one.face)) return { ok: false, reason: 'twin' };
  save.staff.posts[stageId] = [...ids, id];
  return { ok: true };
}
/** 推荐阵容: the best who are free or mind this venue already, one of each person, on all its seats. Nobody is taken from another venue. */
export function bestCrew(save, stageId, level) {
  const here = save.staff.posts[stageId] ?? [], gain = (one) => { const own = worth(one); return own.income * 1000 + own.points; };
  const list = save.staff.list.filter(({ id }) => here.includes(id) || !whereabouts(save, id)).sort((a, b) => gain(b) - gain(a) || (b.up ?? 0) - (a.up ?? 0) || here.includes(b.id) - here.includes(a.id) || a.id - b.id);
  return list.filter((one, i) => list.findIndex(({ face }) => face === one.face) === i).slice(0, seatsOf(level)).map(({ id }) => id);
}
export function arrange(save, stageId, level) {
  const here = staffOf(save, stageId).ids, best = bestCrew(save, stageId, level);
  if (!best.length) return { ok: false, reason: 'nobody' };
  if (best.length === here.length && best.every((id) => here.includes(id))) return { ok: false, reason: 'best' };
  save.staff.posts[stageId] = [...here.filter((id) => best.includes(id)), ...best.filter((id) => !here.includes(id))];
  return { ok: true };
}
export function unpost(save, id) {
  const at = whereabouts(save, id);
  if (!at?.post) return { ok: false, reason: 'free' };
  save.staff.posts[at.post] = save.staff.posts[at.post].filter((other) => other !== id);
  return { ok: true, stageId: at.post };
}

/** For a save from before that rule: of each person the best one stays in the venue, the others are free again. */
export function partTwins(save, stageId) {
  const best = new Map(), ids = staffOf(save, stageId).ids;
  for (const one of ids.map((id) => member(save, id))) if (!(best.get(one.face)?.grade >= one.grade)) best.set(one.face, one);
  if (best.size === ids.length) return { ok: false };
  save.staff.posts[stageId] = ids.filter((id) => [...best.values()].some((one) => one.id === id));
  return { ok: true };
}

/**
 * The first one who works with the player, long before there is staff: 阿弟 helps after school. From `from` on he
 * does so many portions of a level of his venue by himself (sim.js: puts on the fire what nobody has begun for `wait`
 * seconds, `every` so often), and when that venue begins to trade he is the 帮厨 who stands in it.
 */
export const MATE = { face: 6, grade: 1, stage: 'hawker', from: 'hawker-10', portions: 2, wait: 3, every: 8, line: '放学来帮忙：没人顾的单，他先下锅。' };

/** A venue begins to trade: its first 学徒 stands in it, in the first one 阿弟. (Materials are not given: they come from its levels, errands and chests.) */
export function welcome(save, stageId) {
  const { grade, face } = stageId === MATE.stage ? MATE : { grade: 0, face: save.staff.list.length % STAFF_NAMES.length }, one = addMember(save, grade, 'keeper', face);
  save.staff.posts[stageId] = [...(save.staff.posts[stageId] ?? []), one.id];
  return one;
}
/** A venue no longer trades: its staff are free again. */
export function sendHome(save, stageId) { delete save.staff.posts[stageId]; }

/* ------------------------------------------------------- found in a level */

/** What `times` won levels of a venue hold: [{ kind: 'stock', id, count }], booked. Nothing before the first shop trades. A 采购 may find one more. */
export function findMaterials(save, stageId, random, times = 1) {
  if (!Object.keys(save.shops).length) return [];
  const found = {};
  for (let i = 0; i < times; i++) {
    if (random() >= FOUND.chance) continue;
    const level = save.shops[stageId]?.lv ?? 1, needs = needsOf(Math.min(SHOP_TOP, level + 1)), { id } = needs.reduce((best, one) => (stockOf(save, one.id) / one.need < stockOf(save, best.id) / best.need ? one : best)), count = random() < buyerLuck(save) ? 2 : 1;
    addStock(save, id, count);
    found[id] = (found[id] ?? 0) + count;
  }
  return Object.entries(found).map(([id, count]) => ({ kind: 'stock', id, count }));
}

/* ---------------------------------------------------------------- errands */

/** `gives`: [what, how much]; what: a material, 'coins', 'shards' (of a skill) or 'stamina'. */
export const ERRANDS = [
  { id: 'yard', name: '去建材行进货', hours: 2, gives: [['brick', 3], ['wood', 2]] },
  { id: 'market', name: '去巴刹买菜', hours: 1, gives: [['coins', 0.4]] },
  { id: 'flyers', name: '到街上派传单', hours: 4, gives: [['coins', 1.1]] },
  { id: 'roof', name: '帮街坊修屋顶', hours: 4, gives: [['tile', 2], ['brick', 2]] },
  { id: 'learn', name: '找老师傅讨教', hours: 8, gives: [['shards', 3]] },
  { id: 'delivery', name: '帮忙送外卖', hours: 2, gives: [['stamina', 10]] },
  { id: 'bazaar', name: '去夜市淘货', hours: 8, gives: [['neon', 1], ['tile', 1]] },
  { id: 'nest', name: '去燕屋采燕窝', hours: 8, gives: [['nest', 2]] },
];
export const ERRANDS_A_DAY = 3;
// The coins of an errand are counted in draws (`bag`: the price of one now, collection.js drawPrice), so that they keep their worth.
const priced = (errand, bag) => ({ ...errand, gives: errand.gives.map(([what, count]) => [what, what === 'coins' ? Math.round((count * bag) / 10) * 10 : count]) });

/** The three errands of the day (they change every day, and in eight days each comes up three times). */
export function errandsToday(save, now, bag = 0) {
  const { day, done } = staffToday(save, now), [y, m, d] = day.split('-').map(Number), n = Math.round(Date.UTC(y, m - 1, d) / 86400000);
  return Array.from({ length: ERRANDS_A_DAY }, (_, i) => ERRANDS[(n * ERRANDS_A_DAY + i) % ERRANDS.length]).map((errand) => ({ ...priced(errand, bag), sent: done.includes(errand.id) }));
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
export function jobsState(save, now, bag = 0) {
  return save.staff.jobs.map((job, index) => {
    const errand = ERRANDS.find(({ id }) => id === job.task), one = member(save, job.who);
    return errand && one ? { index, errand, one, left: Math.max(0, Math.round((job.until - now) / 1000)), ready: now >= job.until, gifts: errandGifts(priced(errand, bag), one) } : null;
  }).filter(Boolean);
}

/**
 * He is back: coins and materials are booked here; { what: 'shards' | 'stamina' } is for the caller to book
 * (collection.js, daily.js), which this file does not know.
 */
export function collectJob(save, now, index, bag) {
  const job = jobsState(save, now, bag).find((one) => one.index === index);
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
