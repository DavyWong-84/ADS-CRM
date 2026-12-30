// 外卖守店: every number of it in one place. A takeaway shop stands on an altar in another world and orders come walking from
// all sides like monsters; the dishes cook and fly out by themselves, the player points where to. What is here is read by
// guard.js (the save: stages, team, skills, fees), guard-run.js (one run) and the pages. How hard a stage is stands in
// STAGES below, found by tools/guardfit.cjs with pretended hands: change a number up here, run that, and put its table in.
import { t } from '../lang/lang.js';
import { FOES_SHOWN, GROW_SHOWN, LANE_SHOWN } from '../upcoming.js';
import { FOES, weakAt, STANDS, DOUBLE, HALVES } from './foes.js';
import { CHAINS, GROWN } from './guard-grow.js';

export { FOES, SERIES, CASTS, castAt, foesAt, weakAt, newFoes, pairAt, groundAt, spansAt, manyAt, shareAt, flyingAt, crewAt, eliteOf, WEAK, FEARS, AFAR, FUSE, CALLS, RISE, THEFT, ICE, HIGH_UP, ELITES, BOSS_TRAITS, traitOf, LONG, GOLDEN } from './foes.js';
export { CHAINS, NONE, MIXES, MIX, LAST, AT, GROWS, RIPE, GROWN, rungsOf, learned } from './guard-grow.js';

export const GUARD = {
  name: '外卖守店', stages: 100,
  crowd: 260,                             // on the picture at once, at most
  places: [2, 2, 20], twins: 2,           // on duty: at first, more after every fifth stage, at most; the same person so often at most
  take: 3, slots: [0, 10, 20],            // skills of the staff that go along: one at first, one more after the big boss of the 10th and of the 20th stage
  attack: 3, aid: 2,             // 守店技能, dishes that attack and dishes that help: so many are ready for a run; it begins with the 飞饼 alone, the first three cards are the dishes that attack, and each of the others comes on with a card of its own (JOIN)
  needs: 3,                               // it opens when the player has learned so many dishes that attack
  focus: [5, 10],                         // with so many cards of one dish three strong ones for it alone come up besides (EVOLVES); there are more cards after the last one
  combo: { fast: 50, slow: 100, twice: 150, boom: 200 }, boom: 7,      // 连击: what so many without a late order bring; the last one again and again, for so many seconds
  carry: 0.82,                            // of the attack a dish for one had too much, so much goes on to the next one
  // it attacks by itself. A tap on orders helps: those within `reach` of it are marked for `calm` seconds (everything hurts them `aimed` times as much), and a small 飞饼 flies there at once, `by` of its attack, not more often than `every`. A tap where nobody is changes nothing
  calm: 1.2, reach: 4.6, aimed: 1.2, flick: { every: FOES_SHOWN ? 1.1 : 0.8, by: 0.5 },
};

/* ---------------------------------------------------------------- stages */

const block = (n) => Math.ceil(n / 10);
/** At the door: whoever gets there does not go away by himself, he knocks: the first time after so many seconds, then again and again; show: how long it is seen. */
export const KNOCK = { first: 0.9, every: 3, show: 0.3 };
/** 回合: so many heaps of orders, one after the other; the next one comes when this one is done, whatever the clock says (about 20 seconds). */
export const roundsAt = (n) => (n <= 10 ? 8 : n <= 20 ? 12 : n < 30 ? 15 : 20);
/** The levels of a run, each with a card: about one a round. */
export const levelsAt = (n) => ({ 8: 11, 12: 14, 15: 17, 20: 20 })[roundsAt(n)];
/** So many skills go along for whoever has got through `passed` stages. */
export const takesAt = (passed) => GUARD.slots.filter((at) => passed >= at).length;
export const placesAt = (passed) => Math.min(GUARD.places[2], GUARD.places[0] + GUARD.places[1] * Math.floor(passed / 5));
/** The venues whose dishes an ordinary player has by then (tools/guardfit.cjs). */
export const venueAt = (n) => (n <= 5 ? 1 : n <= 20 ? 2 : 3);

/** What most of the orders of a stage are like: another dish is good against each. many: how many come, life: how much they stand, pace: how fast they walk. */
export const TRAITS = {
  plain: { name: '什么都有', many: 1, life: 1, pace: 1, tip: '专心加强一道菜' },
  many: { name: '单子多', many: 1.3, life: 0.76, pace: 1, tip: '范围菜一次扫一片' },
  thick: { name: '血厚', many: 0.62, life: 1.62, pace: 0.95, tip: '单体、暴击打得最痛' },
  quick: { name: '跑得快', many: 0.88, life: 0.82, pace: 1.28, tip: '出手快的菜和控制菜最好用' },
};
const TURN = ['plain', 'many', 'thick', 'quick', 'thick', 'many', 'quick', 'thick', 'many', 'plain'];
export const traitAt = (n) => (n < 3 ? 'plain' : TURN[(n - 1) % 10]);

/** What is new, one thing at a time: the stage from which it comes. */
export const OPENS = { hurry: 3, gold: 6, double: 11, wrap: 16, hop: 21, mender: 26, group: 31, cool: 41, urge: 51, blink: 61, veil: 71, tin: 81, angry: 91 };
/**
 * The orders. life: how much they stand, of an ordinary one; pace: how fast; size: on the picture; late: what one that gets
 * in takes, times that of an ordinary one; pays: how many orders it counts as on the bill; exp: for the levels of a run.
 * What some of them can do: film, so many touches do nothing; leaps, every so many seconds a leap nearer; mends, so much of
 * their life a second those near by get back; cool, nothing slows, stops, blinds or throws it; blinks, once touched it stands so
 * many steps nearer; skin, one touch takes so much of its life at most; rage, so much quicker when nearly done.
 */
export const KINDS = {
  plain: { name: '普通单', life: 1, pace: 1, size: 1, late: 1, pays: 1, exp: 1 },
  hurry: { name: '急单', text: '跑得快', life: 0.5, pace: 2.2, size: 1, late: 1, pays: 1, exp: 1 },
  gold: { name: '金单', text: '血厚，钱多', life: 3, pace: 0.85, size: 1.25, late: 1.5, pays: 6, exp: 3 },
  double: { name: '大份单', text: '血厚', life: 4.2, pace: 0.78, size: 1.5, late: 2, pays: 3, exp: 4 },
  wrap: { name: '保鲜膜单', text: '头 2 下打不痛', film: 2, life: 0.9, pace: 1, size: 1.1, late: 1, pays: 1, exp: 1 },
  hop: { name: '跳跳单', text: '一跳一大步', leaps: 2.4, life: 0.85, pace: 0.8, size: 1, late: 1, pays: 1, exp: 1 },
  mender: { name: '补料单', text: '旁边的单会回血，先送它', mends: 0.07, life: 2.2, pace: 0.85, size: 1.2, late: 1.5, pays: 2, exp: 2 },
  cool: { name: '冰柜单', text: '变慢、晕眩、推开都没用', cool: true, life: 1.3, pace: 1.05, size: 1.1, late: 1, pays: 1, exp: 1 },
  blink: { name: '闪现单', text: '一打到就往前闪', blinks: 3.2, life: 1.5, pace: 1, size: 1.05, late: 1, pays: 1, exp: 1 },
  tin: { name: '铁罐单', text: '一下最多掉一半血', skin: 0.5, life: 1.2, pace: 0.85, size: 1.2, late: 1.5, pays: 2, exp: 2 },
  angry: { name: '差评单', text: '越打越快，打店三倍痛', rage: 1.1, life: 2.6, pace: 0.9, size: 1.3, late: 3, pays: 3, exp: 2 },
  group: { name: '团购', text: '送到后变三只', splits: 3, life: 2, pace: 0.9, size: 1.35, late: 2, pays: 2, exp: 2 },
  mini: { name: '团购', life: 0.45, pace: 1.15, size: 0.8, late: 0.5, pays: 1, exp: 0 },
  urge: { name: '催单包', text: '旁边的都变快', urges: 1.35, life: 2.4, pace: 1, size: 1.2, late: 1.5, pays: 2, exp: 2 },
  veil: { name: '隐藏单', text: '走近才看得到', hides: true, life: 0.9, pace: 1.05, size: 1, late: 1, pays: 1, exp: 1 },
  packet: { name: '红包', harmless: true, life: 0.7, pace: 1.7, size: 1, late: 0, pays: 8, exp: 1 },
  rich: { name: '土豪单', life: 16, pace: 0.62, size: 1.7, late: 1, pays: 60, exp: 5 },
  swift: { name: '精英 · 跑得快', text: '又大又快', elite: true, life: 8, pace: 1.7, size: 1.55, late: 3, pays: 5, exp: 5 },
  stout: { name: '精英 · 血厚', text: '一只顶二十只', elite: true, life: 20, pace: 0.75, size: 1.75, late: 3, pays: 6, exp: 6 },
  both: { name: '精英 · 两样都强', text: '又快又厚', elite: true, life: 15, pace: 1.3, size: 1.75, late: 4, pays: 8, exp: 8 },
  ...FOES,
};
/**
 * No two stages have the same orders: of the kinds that have come so far some take part, others in the next stage, a new one in
 * its first three stages always. The first of the list comes most. part: how common a kind is beside the others.
 */
const PART = { hurry: 1, double: 0.4, wrap: 0.9, hop: 0.9, mender: 0.22, group: 0.4, cool: 0.8, urge: 0.2, blink: 0.8, veil: 0.9, tin: 0.25, angry: 0.3 };
export const kindsAt = (n) => {
  const open = Object.keys(PART).filter((id) => n >= OPENS[id]).sort((a, b) => OPENS[a] - OPENS[b]), many = Math.min(open.length, n < 20 ? 2 : n < 40 ? 3 : n < 70 ? 4 : 5), out = [];
  if (open.length && n - OPENS[open.at(-1)] < 3) out.push(open.at(-1));
  for (let i = (n * 5 + Math.floor(n / 7)) % (open.length || 1); out.length < many; i = (i + 1) % open.length) if (!out.includes(open[i])) out.push(open[i]);
  return out;
};
/** How many of a hundred orders are of a kind: hardly any at first, more than half in the last stages. */
export const sharesAt = (n) => {
  const kinds = kindsAt(n), all = 0.08 + 0.5 * ((n - 1) / 99) ** 0.8, weigh = kinds.map((id, i) => PART[id] * (i ? 1 : 2)), sum = weigh.reduce((x, y) => x + y, 0);
  return { ...(n >= OPENS.gold ? { gold: 0.012 } : {}), ...Object.fromEntries(kinds.map((id, i) => [id, (all * weigh[i]) / Math.max(sum, 1)])) };
};
/**
 * 变化: some rounds are not like the others. from: the stage from which it can come; many, life, pace: of that round, times the usual;
 * pour: so much of the time they take to come; kind, part: so many of them are of that kind; ring: they come out of the ground all around at once.
 */
export const FORMS = {
  rush: { name: '急单冲锋', text: '这一回合都跑得快', from: 12, many: 0.9, life: 0.8, pace: 1.4, pour: 0.8 },
  ring: { name: '四面包围', text: '从地下一圈冒出来', from: 22, many: 1, life: 1, pace: 0.9, pour: 0.9, ring: 0.85 },
  wall: { name: '大单压阵', text: '单少，血很厚', from: 32, many: 0.6, life: 1.15, pace: 0.9, pour: 1, kind: 'double', part: 0.35 },
  flood: { name: '一拥而上', text: '一半的时间全部来', from: 42, many: 1.05, life: 0.9, pace: 1, pour: 0.45 },
};
/** How many such rounds a run has. */
export const formsAt = (n) => (n < 12 ? 0 : n < 22 ? 1 : n < 42 ? 2 : n < 62 ? 3 : 4);
/** The four bodies an order can have: what each stands. */
export const BODIES = [{ id: 'box', life: 86 }, { id: 'cup', life: 35 }, { id: 'bag', life: 51 }, { id: 'tiffin', life: 67 }];
/**
 * How many come in a round: a few in the first, more with every one, a crowd in the last. bend: how late it gets thick. They take
 * `pour` seconds to come, in the last round `more` longer; so much of them (hole) out of holes in the ground, from the second
 * round on, `heap` at once in the last. rest: seconds between two rounds. few: so much of a round may still walk about when the next begins; alone: so long a boss has the ground to himself before it does.
 */
export const FLOW = { first: 12, last: { 6: 72, 8: 90, 12: 130, 15: 160, 20: 200 }, bend: 1.15, pour: 11, more: 3, hole: 0.4, heap: 8, rest: 0.9, few: 0.06, alone: 10 };
/** Steps a second. */
export const PACE = 1.8;
/** So much more they stand at the end of a run than at its beginning, and how late it comes: the first half leaves time to collect cards for one dish, the second asks for them. By how many rounds the run has. */
export const HARDER = { 6: { by: 6, bend: 1.5 }, 8: { by: 8, bend: 1.6 }, 12: { by: 16, bend: 1.9 }, 15: { by: 26, bend: 2.1 }, 20: { by: 30, bend: 2.2 } };
/** The first rounds are lighter: there is only the 飞饼 and one dish, and who loses has seen his dish grow. `share` of what they would stand at the start, all of it after `until` of the run. */
export const LIGHT = { from: 5, share: 0.25, until: 0.5 };

/* ---------------------------------------------------------------- events */

/** One or two in a run, each for so many seconds. good: it helps. */
export const EVENTS = {
  light: { name: '红绿灯', text: '全部停下 5 秒，绿灯就冲', from: 1, long: 8, good: true },
  rider: { name: '骑手大哥', text: '顺手带走一圈单', from: 1, long: 4, good: true },
  rain: { name: '大雨', text: '大家都慢，做菜也慢', from: 2, long: 12, good: false },
  football: { name: '足球决赛', text: '单子暴增，每单多赚五成', from: 4, long: 10, good: false },
  packets: { name: '新年红包', text: '红包满地跑，不会扣信誉', from: 5, long: 8, good: true },
  gas: { name: '瓦斯用完', text: '一道菜停火 8 秒', from: 7, long: 8, good: false },
  market: { name: '夜市开张', text: '全店手快三成', from: 9, long: 10, good: true },
  rich: { name: '土豪顾客', text: '送到土豪单，大把小费', from: 12, long: 14, good: true },
  lorry: { name: '罗里挡路', text: '一大群从同一边来', from: 16, long: 6, good: false },
  live: { name: '网红直播', text: '攻击多三成，单子也多', from: 20, long: 10, good: true },
};

/* ---------------------------------------------------------------- bosses */

export const BOSS = {
  every: 7, warn: 2.6, hits: 3, falls: 3.4,       // seconds between two of its tricks; to point at it in time; so many hits break it off; seconds it lies on the ground
  life: [2400, 6700], pace: 2.1, stop: 8.4, ring: 5.6,      // what it stands, small and big; steps a second; how near it comes; ring: so near a finger points at it
  miss: [0.08, 0.13], bite: 5, twice: 2.2, crack: 0.12,      // of the usual 信誉, when nobody broke it off; seconds between two bites at the altar; what counts more while it lies there; of its life when it falls
  fruit: [0.05, 0.08, 0.3], deep: 0.25,           // 榴莲雨: of his life with every shower (S, SS), and in all; what 辣到飞起 can burn off him in all
  held: 3, burnt: 0.15,                           // seconds staff can hold it up in all; of its life that the fire of the staff can take in all (dishes: `most` layers)
};
const small = (stage, id, name, skill, does, act, hit, body, hex) => ({ stage, size: 1, id, name, skill, does, act, hit, body, hex }), big = (...rest) => ({ ...small(...rest), size: 2 });
/**
 * One in every fifth stage. Each has one trick: `does` says what it is, `act` is what guard-run.js plays when nobody broke it
 * off. hit: what it takes with one bite at the altar, a share of the 信誉 an ordinary player has. body, hex: how it looks.
 */
export const BOSSES = [
  small(5, 'tiffin2', '双层饭盒', '瞪眼', '一道菜停火 4 秒', { lock: 4 }, 0.05, 'king', '#E8A21C'),
  big(10, 'tiffin3', '三层饭盒王', '跺脚', '快煮好的菜全部重来', { spill: 1 }, 0.07, 'king', '#E23A2E'),
  small(15, 'raincoat', '雨衣包', '泼水', '全部菜煮慢 5 秒', { slow: 5 }, 0.05, 'bag', '#F4B81E'),
  big(20, 'thunder', '打雷汤锅', '跳电', '全部停火 3 秒', { stop: 3 }, 0.07, 'cup', '#7A4BE0'),
  small(25, 'soupbag', '胖汤包', '封菜', '一道菜停火 5 秒', { lock: 5 }, 0.06, 'cup', '#E8622B'),
  big(30, 'barrel', '大货桶', '叫人', '叫来 12 张单', { call: 12 }, 0.08, 'box', '#2E8BE0'),
  small(35, 'lorry', '喇叭罗里', '按喇叭', '叫来 8 张单', { call: 8 }, 0.05, 'box', '#F0A020'),
  big(40, 'convoy', '车队队长', '开路', '全部单快跑 4 秒', { rush: 4 }, 0.07, 'hurry', '#2FA35A'),
  small(45, 'editor', '改单纸', '改单', '旁边的单回满血', { mend: 1 }, 0.05, 'bag', '#8A97A8'),
  big(50, 'bowl', '加料碗王', '回血', '自己回血 8%', { heal: 0.08 }, 0.08, 'cup', '#D9306B'),
  small(55, 'trio', '团购包', '拉队友', '旁边的单血多一倍', { buff: 1 }, 0.05, 'bag', '#B04BD6'),
  big(60, 'carton', '团购箱王', '分身', '分出 10 只小单', { split: 10 }, 0.08, 'box', '#C98A3E'),
  small(65, 'helmet', '罢工头盔', '罢工', '员工技能慢 8 秒', { strike: 8 }, 0.06, 'hurry', '#E5342B'),
  big(70, 'badreview', '差评王', '差评', '信誉再掉一截', { roar: 0.12 }, 0.08, 'box', '#3A2A4E'),
  small(75, 'ninja', '蒙面包', '隐身', '3 秒打不到', { hide: 3 }, 0.06, 'bag', '#3E4A6B'),
  big(80, 'shadow', '黑影饭盒王', '瞬移', '一步跳到祭坛边', { jump: 1 }, 0.09, 'king', '#5A3AA8'),
  small(85, 'phone', '催命电话', '响铃', '大招慢 10 秒', { ring: 10 }, 0.06, 'cup', '#23B5C9'),
  big(90, 'clock', '催单王', '掀桌', '菜全部重来，员工技能也重来', { spill: 1, strike: 6 }, 0.09, 'hurry', '#F0742A'),
  small(95, 'tin', '铁皮饭盒', '盖盖子', '挡掉 6 下', { shield: 6 }, 0.06, 'king', '#8FA6B8'),
  big(100, 'overlord', '外卖大魔王', '回血＋差评＋掀桌', '三招轮流来', { heal: 0.06, roar: 0.12, spill: 1, turns: 1 }, 0.1, 'king', '#B01E5A'),
];
for (const boss of BOSSES) boss.fears = weakAt(boss.stage);       // what his stage fears: nothing, one thing, or two at the end of a mixture
/** From this stage on a boss, and the small ones he brings, cannot be controlled: he is not stunned, slowed, blinded, held or pushed. What hurts, burns or breaks off his trick works as before. */
export const FIRM = 50;
export const isFirm = (boss) => !!boss && boss.stage >= FIRM;
export const bossOf = (n) => BOSSES.find(({ stage }) => stage === n) ?? null;
/** The bosses, who are no part of the rounds: [{ at: after which round, size }]; each comes as soon as all orders of that round are on the ground, however many are still walking. The small ones of a big stage are those from fifteen and from five stages before; a small one beaten brings three cards more to choose from. */
export const bossesAt = (n, foes = FOES_SHOWN) => {
  const own = bossOf(n), last = roundsAt(n), at = [Math.round(last * 0.35), Math.round(last * 0.7 - 0.01)], fears = weakAt(n);      // of 20 rounds the 7th and the 14th
  if (!own) return [];
  return own.size === 1 ? [{ ...own, at: at[1] }] : [{ ...(bossOf(n - 15) ?? bossOf(n - 5)), at: at[0], fears: fears.slice(0, 1) }, { ...bossOf(n - 5), at: at[1], fears: fears.slice(-1) }, ...(foes && DOUBLE[n] ? [{ ...own, at: last, part: HALVES[0] }, { ...bossOf(DOUBLE[n]), at: last, part: HALVES[1], far: true, fears }] : [{ ...own, at: last }])];
};
/** Élites: no tricks, but quicker, or stronger, or both. How many in a stage, and of what kind; later on in every stage. */
export const elitesAt = (n) => (n % 10 === 0 ? 4 + Math.floor(block(n) / 2) : n % 5 === 0 ? 2 + Math.floor(block(n) / 3) : n < 24 ? 0 : 1 + Math.floor((n - 24) / 20));
export const eliteKinds = (n) => (n < 15 ? ['swift'] : n < 45 ? ['swift', 'stout'] : ['swift', 'stout', 'both']);

/* ------------------------------------------------------------------ food */

/** By kind of dish; who is good at it (face, staff.js CREW). */
export const TYPES = {
  drink: { name: '饮料点心', good: [8, 1, 3, 13, 16] }, noodle: { name: '粉面饭', good: [11, 7, 14] }, fry: { name: '小炒', good: [0, 2, 15] }, sea: { name: '海鲜', good: [4, 5, 12] }, roast: { name: '烧腊炖品', good: [6, 9, 10, 17] },
};
/**
 * 攻击模式: what a dish is for. Each has one and only one, nothing is mixed: 单体 hits one hard; 范围 hits many softly; 暴击 is slow, but
 * every so often one hit counts for three; 持续伤害 hardly hurts at first and then burns, layer upon layer; 单体控制 holds one for long;
 * 范围控制 slows, blinds, throws back or gathers a whole patch. 普通攻击 is the shop's own, 飞饼: always there, quick and weak. every: seconds to cook one, for all dishes of the kind.
 */
export const ROLES = {
  base: { name: '普通攻击', hex: '#C98A10', every: 1 },
  one: { name: '单体', hex: '#D8402A', every: 3 }, many: { name: '范围', hex: '#E08A12', every: 4 }, crit: { name: '暴击', hex: '#B8860B', every: 5 }, burn: { name: '持续伤害', hex: '#A8328E', every: 4 },
  hold: { name: '单体控制', hex: '#2E8BD8', every: 5 }, holds: { name: '范围控制', hex: '#1F8FA8', every: 5 }, aid: { name: '辅助', hex: '#2C9C74' },
};
/**
 * 特性: besides its way of attacking every dish has something of its own that really does something, not only looks. The colours are fixed:
 * 燃烧 red, 熏 violet (both go on hurting, each heaps up its own layers and both can burn at once), 冰冻 blue (walks slowly), 晕眩 stars (stands still), 看不到路 black (walks about),
 * 暴击 gold. Every dish has a critical hit now and then, those of 暴击 much more often (CRIT, `crit`); what goes on burning or smoking never has one.
 */
export const CRIT = { by: 0.05, hurt: 1.5 };        // how often to begin with; what one counts
export const FEATS = {
  back: { name: '回旋', hex: '#C98A10', text: '去回各打一次' }, chase: { name: '连炒', hex: '#D8402A', text: '同一单连着炒，越打越痛' }, punch: { name: '重拳', hex: '#8A4A28', text: '还满血的单多痛一倍；送完还有力，再打旁边那单' },
  sides: { name: '两面煎', hex: '#C98A10', text: '盖下去打一次，翻面再打一次' }, more: { name: '越弹越多', hex: '#C26A1A', text: '第一轮弹 1 只，一轮多弹一只，到 5 只再从头来' }, spout: { name: '连喷', hex: '#B08A10', text: '一口气喷四秒，自己转去单子最多的那边' },
  crack: { name: '破壳', hex: '#D99A00', text: '直接砸中的最痛，蛋液溅到旁边的少一点' }, blind: { name: '看不到路', hex: '#4A3024', text: '黑到找不到店，乱走几秒' }, frost: { name: '冰冻', hex: '#2E8BE0', text: '中了的和旁边的都冻到走得很慢' }, snare: { name: '缠绕', hex: '#2F8F3B', text: '缠越久走越慢' },
  fire: { name: '燃烧', hex: '#E0301E', text: '一直扣血，可以叠层' }, smoke: { name: '熏', hex: '#8A3FD0', text: '一直扣血，可以叠层，能跟燃烧一起扣' }, crit: { name: '暴击', hex: '#D98A00', text: '比别的菜更常暴击，跳大字' }, pierce: { name: '穿透', hex: '#B08A10', text: '一条线全中，不会变弱' },
  crowd: { name: '挤爆', hex: '#D9478F', text: '越多单挤在一起越痛' }, chain: { name: '连锁', hex: '#C98A10', text: '一单接一单传过去' }, lift: { name: '捞起', hex: '#E07B1A', text: '整圈捞起来，抛回远处' }, roll: { name: '滚过就中', hex: '#E0622A', text: '路上碰到的全部扣血，每弹一次再算过' }, drag: { name: '牵引', hex: '#2F8F3B', text: '把旁边的单吸进风里，越吸越挤' }, pull: { name: '聚拢', hex: '#D9402E', text: '把散开的吸到一起' }, big: { name: '专砸大只', hex: '#B84A1A', text: '精英怪和 boss 多痛四成' },
};
/**
 * Only whole dishes come along, those the player has learned in the kitchen, and not every dish: here is what each does. No two
 * attack in the same way. mode: how it flies (guard-run.js) and looks (ui/guardview.js).
 *  hit     attack of one touch                    n      how many at once
 *  R       how wide it is, or how far it reaches  hops   jumps to so many
 *  crit    chance of a critical hit, hurt what it counts: CRIT when nothing else is said
 *  burst   so many one after the other; split: breaks into so many small ones where it lands; drops: throws out so many small fires where it bursts; flips: turned over so many times more; rise: so much more with every jump; swell: so much wider with every turn; jolt: those beside get so much of it. All of them only by cards (CHANGES)
 *  burn    attack of one layer in a second, long the seconds it burns, most so many layers at most, adds layers with one touch, stay the seconds it lies or swims there: only 持续伤害
 *  slows   walks slowly for so many seconds, at `chill` of its pace (knots: and slower with every touch); stuns: cannot move for so many; blinds: does not see the way and walks about for so many; lifts: thrown back so many steps; long: pulls them together for so many
 *  cold    those so near to one that is hit walk slowly too
 *  aside   what those beside the one it hits get of it
 *  feat    what is its own (FEATS): chase, so much more with every touch of the same order; fresh, so much more while nobody has touched it; crowd, so much more for every other one it hits; big, so much more for élites and bosses
 *  low     stays on the ground: does not reach who flies
 *  good    the stages it is best in (TRAITS)
 *  tops    the cards it can have, and how often each
 * The first venue has the four plain ones, three for one order and one for many; what stuns, blinds, burns or has critical hits comes with the later venues. What a dish does has to go
 * with what it is: hot ones burn, ice is a drink, black coffee takes the sight, belacan smokes.
 */
export const FOOD = {
  roti: { name: '飞饼', price: 4.5, type: 'drink', role: 'base', mode: 'disc', feat: 'back', does: '头家自己丢的，飞出去再转回来，来回都算', hex: '#FFB01F', every: FOES_SHOWN ? 3.5 : 2.5, far: 13, hit: FOES_SHOWN ? 45 : 32, n: 1, R: 1.15, tops: { hit: 7, every: 5, far: 2 } },
  // 路边炒档
  ckt: { name: '炒粿条', type: 'noodle', role: 'one', way: '单体', mode: 'fling', feat: 'chase', does: '一镬甩过去，一单一单打', hex: '#FF4B2E', far: 15.6, hit: 100, chase: 0.1, n: 1, R: 0.6, good: ['thick', 'quick'], tops: { hit: 7, every: 5, far: 2 } },
  hokkien: { name: '福建面', later: true, type: 'noodle', role: 'one', every: 5, mode: 'shot', feat: 'punch', does: '一大团黑面直直打过去，慢，但是最重', hex: '#8A4A28', hit: 151, fresh: 1, n: 1, R: 0.5, good: ['thick'], tops: { hit: 5, every: 4, n: 3 } },
  ohchien: { name: '蚝煎', type: 'fry', role: 'many', way: '范围', mode: 'flip', low: FOES_SHOWN, feat: 'sides', does: '一大片盖下去，翻面再盖一次', hex: '#E0A030', far: 10.4, hit: 95, n: 1, R: 3.2, good: ['many', 'quick'], tops: { hit: 5, every: 5, R: 4, far: 2 } },
  carrotcake: { name: '炒萝卜糕', type: 'fry', role: 'one', way: '弹射', mode: 'hop', feat: 'more', does: '一粒弹过去，再弹去旁边那单；弹倒的不算次数', hex: '#F2C14A', far: 6.5, hit: 65, hops: 0, n: 1, R: 0.5, good: ['many', 'quick'], tops: { hit: 6, every: 5, far: 3 } },
  // 茶室
  wantan: { name: '云吞面', type: 'noodle', role: 'many', way: '直线', every: 5, mode: 'spout', feat: 'spout', does: '云吞连汤喷成一条直线，线上的全中', hex: '#E9C98A', far: 14.3, hit: 27, stay: 4, n: 1, R: 1.05, good: ['many'], tops: { hit: 5, every: 5, R: 3, far: 1 } },
  cham: { name: '鸳鸯', type: 'drink', role: 'hold', way: '冰冻穿透', every: 4, mode: 'lance', feat: 'frost', does: '一块大冰直直飞，穿过五单', hex: '#5CC4F2', far: 9.1, hit: 45, n: 1, R: 1.3, through: 5, cold: 2.8, slows: 4, chill: 0.45, good: ['thick', 'quick'], tops: { hit: 5, every: 5, through: 2, slows: 3, far: 3 } },
  kopi: { name: '咖啡', later: true, type: 'drink', role: 'holds', mode: 'ink', feat: 'blind', does: '泼一团黑咖啡，里面的看不到路', hex: '#4A3024', hit: 33, n: 1, R: 3.6, blinds: 2.7, long: 1.6, good: ['thick', 'quick'], tops: { hit: 4, every: 3, n: 3, R: 4, blinds: 4 } },
  eggs: { name: '生熟蛋', later: true, type: 'drink', role: 'many', mode: 'shell', feat: 'crack', does: '像大炮一样连抛两粒，砸中就破壳', hex: '#FFC21E', hit: 101, aside: 0.5, n: 2, R: 2.8, good: ['thick'], tops: { hit: 4, every: 3, n: 3, R: 4 } },
  currymee: { name: '咖喱面', type: 'noodle', role: 'burn', way: '燃烧爆炸', mode: 'blast', feat: 'fire', does: '一大碗咖喱射过去炸开，旁边的一起烧', hex: '#F0941C', far: 10.4, hit: 80, n: 1, R: 3.4, burn: 30, long: 4, most: 6, adds: 2, good: ['many', 'thick'], tops: { burn: 5, every: 5, long: 2, most: 3, far: 2 } },
  // 大炒
  friedrice: { name: '蛋炒饭', later: true, type: 'noodle', role: 'many', mode: 'pierce', feat: 'pierce', does: '一条线穿过去，一路全中', hex: '#F4DE8E', hit: 106, n: 1, R: 2.2, good: ['thick'], tops: { hit: 5, every: 4, n: 3, R: 2 } },
  kangkung: { name: '马来风光', type: 'fry', role: 'holds', way: '龙卷风', mode: 'twister', feat: 'drag', does: '蕹菜卷成一阵龙卷风，走到哪里吸到哪里', hex: '#3FAE46', far: 9.7, hit: 45, n: 1, R: 3.4, long: 3, good: ['quick', 'many'], tops: { hit: 5, every: 5, R: 4, far: 2 } },
  gulurou: { name: '咕噜肉', type: 'fry', role: 'many', way: '滚球', every: 5, mode: 'roll', low: FOES_SHOWN, feat: 'roll', does: '一粒大肉丸弹来弹去，滚过的地方都中', hex: '#FF7A3C', far: 11.7, hit: 27, n: 1, R: 1.5, hops: 3, good: ['many'], tops: { hit: 5, every: 5, R: 3, far: 2 } },
  steamfish: { name: '清蒸鱼', later: true, type: 'sea', role: 'burn', mode: 'orbit', feat: 'fire', does: '围着店游，碰一下烫一层', hex: '#7FC8D8', hit: 5, n: 2, R: 1.35, burn: 7, long: 3, most: 6, adds: 1, stay: 3.2, good: ['many'], tops: { burn: 5, every: 3, n: 4, R: 3, long: 3, most: 3 } },
  sambalprawn: { name: '参巴虾', type: 'sea', role: 'crit', way: '雷电', mode: 'bolt', feat: 'crit', does: '辣到触电：一道雷打一单，倒下了马上打下一单', hex: '#F03A22', far: 8.4, hit: 180, crit: 0.35, n: 1, R: 0, hops: 5, good: ['thick'], tops: { hit: 5, every: 5, crit: 3, hurt: 3, far: 3 } },
  // 酒楼
  roastduck: { name: '烧鸭', later: true, type: 'roast', role: 'crit', mode: 'dash', feat: 'crit', does: '整只冲出去，再冲回来', hex: '#C8541E', hit: 127, n: 1, R: 3.2, crit: 0.4, hurt: 3, good: ['thick'], tops: { hit: 3, every: 3, n: 3, crit: 4, hurt: 4 } },
  kamheongcrab: { name: '甘香蟹', later: true, type: 'sea', role: 'burn', mode: 'crawl', feat: 'smoke', does: '横着爬出去，峇拉煎香到呛，走到哪里熏到哪里', hex: '#8A3FD0', hit: 5, n: 1, R: 2.4, burn: 18, long: 3, most: 7, adds: 1, stay: 3.6, good: ['many'], tops: { burn: 5, every: 3, n: 3, R: 4, long: 3, most: 3 } },
  peachbuns: { name: '寿桃包', later: true, type: 'drink', role: 'many', mode: 'bomb', feat: 'crowd', does: '丢进最挤的地方炸开，越挤越痛', hex: '#FF8FB4', hit: 68, crowd: 0.06, n: 1, R: 3.3, good: ['many', 'quick'], tops: { hit: 4, every: 3, n: 3, R: 4 } },
  butterprawn: { name: '奶油虾', later: true, type: 'sea', role: 'many', mode: 'arc', feat: 'chain', does: '两条金丝，一条连七单', hex: '#FFD24A', hit: 69, n: 2, R: 4.8, hops: 7, good: ['many'], tops: { hit: 4, every: 3, n: 2, hops: 5 } },
  yeesang: { name: '捞生', later: true, type: 'sea', role: 'holds', mode: 'nova', feat: 'lift', does: '捞啊！一圈全部捞起来抛远', hex: '#E07B1A', hit: 18, n: 1, R: 8, lifts: 1.2, good: ['many'], tops: { hit: 4, every: 4, R: 4, lifts: 4 } },
  bbqpork: { name: '蜜汁叉烧', later: true, type: 'roast', role: 'holds', mode: 'pull', feat: 'pull', does: '香味把一片单吸在一起', hex: '#D9402E', hit: 33, n: 1, R: 4.4, long: 1, good: ['quick', 'thick'], tops: { hit: 5, every: 3, n: 2, R: 4, long: 3 } },
  roastcombo: { name: '烧味双拼', later: true, type: 'roast', role: 'many', mode: 'rain', feat: 'big', does: '一碟烧味从天上掉，专砸大只的', hex: '#E0702A', hit: 80, big: 0.4, n: 6, R: 1.9, good: ['thick'], tops: { hit: 4, every: 3, n: 5, R: 3 } },
  // these do not attack
  teh: { name: '拉茶', type: 'drink', role: 'aid', aid: 'fast', hex: '#3FA7FF', every: 9, by: 0.45, long: 4.5, does: '做菜加快' },
  toast: { name: '咖椰吐司', type: 'drink', role: 'aid', aid: 'money', hex: '#9AB02E', every: 12, by: 0.5, long: 6, does: '多赚五成' },
  bkt: { name: '肉骨茶', type: 'roast', role: 'aid', aid: 'heal', hex: '#22B573', every: 9, by: 0.05, does: '补信誉' },
};
for (const food of Object.values(FOOD)) food.every ??= ROLES[food.role].every;
// 一道菜一个颜色: the plate under it, the light it draws behind it and the ring where it lands; no two of those that attack alike, so that the player sees on the field whose attack it is
if (GROW_SHOWN) for (const [id, hex] of Object.entries({ roti: '#FFCB1F', ckt: '#FF4B2E', ohchien: '#A9D92B', carrotcake: '#FFF0C2', wantan: '#1FCFB4', cham: '#3FA9FF', currymee: '#FF8A1A', kangkung: '#2FAE4A', gulurou: '#FF62A8', sambalprawn: '#A64BFF' })) FOOD[id].hex = hex;
/** Those that are in the game now; the others wait for an update of their own. */
export const FOOD_IDS = Object.keys(FOOD).filter((id) => !FOOD[id].later);
export const attacks = (id) => FOOD[id].role !== 'aid';
/** 射程 in metres, as the player reads it: 炒粿条 reaches a hundred. */
export const metres = (far) => Math.round((far * 7.7) / 5) * 5;
export const BASE = 'roti';               // 普通攻击: comes along to every run and takes no place
/**
 * What each is strong in, in pips of 0 to 5, for the window in which the player compares them: [one order, many, holding them back].
 * One and many: from what it does in a second on a stand (tools/guardrate.cjs), what burns counted for less because it takes its time.
 * All of them win about as often as each other when the player strengthens them (tools/guarddish.cjs): more of one, less of the other.
 */
export const RATES = {
  roti: [1, 1.5, 0],
  ckt: [5, 1.5, 0], hokkien: [5, 1, 0], ohchien: [2.5, 4, 0], carrotcake: [3.5, 3, 0],
  wantan: [2.5, 4, 0], cham: [1, 2, 5], kopi: [1, 3, 4], eggs: [2, 4, 0], currymee: [3, 4.5, 0],
  friedrice: [2, 4, 0], kangkung: [2, 3, 5], gulurou: [1, 4.5, 0], steamfish: [2, 5, 0], sambalprawn: [5, 2, 0],
  roastduck: [5, 3, 0], kamheongcrab: [1, 5, 0], peachbuns: [1, 5, 0], butterprawn: [1, 5, 0], yeesang: [1, 3, 5], bbqpork: [1, 4, 3], roastcombo: [4, 3, 0],
};
/** Better ingredients (食材卡 普通, 上等, 极品): more attack, a little wider. */
export const GRADED = { hit: [1, 1.15, 1.32], R: [1, 1.05, 1.1] };        // hit: also what burns
/**
 * 加强版: with so many cards of one dish (GUARD.focus) three more come up at once, all of them for this dish, and the player takes one:
 * the strong form of its first 变化 (CHANGES), of its second, or plain strength. The same one can be taken both times. A name, and what
 * grows: hit, R, burn and every (the seconds it takes) multiply, the others are added. The attack of one hit grows only a little, it is how many come and how soon that
 * makes them strong: so the numbers over the orders stay in the hundreds from the first card to the last.
 */
export const EVOLVES = {
  roti: [['满天飞饼', { n: 1 }], ['千层大饼', { R: 1.35, hit: 1.1 }], ['加蛋飞饼', { hit: 1.25, every: 0.85 }]],      // the attack of the 头家 himself: it grows too, but stays the weak one on purpose; the dishes have to win a run
  ckt: [['双镬连炒', { burst: 2, hit: 1.2, every: 0.7 }], ['炒到开花', { split: 4, hit: 1.2, every: 0.7 }], ['镬气冲天', { hit: 1.35, n: 1, every: 0.8 }]],
  hokkien: [['双股面', { n: 1 }], ['黑酱重拳', { n: 1, hit: 1.6 }]],
  ohchien: [['翻天蚝煎', { flips: 2, hit: 1.15, every: 0.8 }], ['满桌蚝煎', { n: 1, hit: 1.15, every: 0.75 }], ['大颗生蚝', { hit: 1.35, every: 0.55 }]],
  carrotcake: [['弹到停不下', { hops: 6, hit: 1.2, every: 0.75, far: 2.5 }], ['越弹越狂', { rise: 0.15, hit: 1.2, every: 0.55, far: 2.5 }], ['弹牙粿', { hit: 1.35, n: 1, every: 0.9, far: 2.5 }]],
  wantan: [['三管云吞', { n: 1, hit: 1.2 }], ['云吞瀑布', { stay: 3, R: 1.1, hit: 1.2 }], ['皮薄馅多', { hit: 1.35, every: 0.75 }]],
  cham: [['满天冰砖', { n: 1, hit: 1.2, every: 0.8 }], ['冰河连射', { burst: 1, hit: 1.2, every: 0.8 }], ['大冰砖', { hit: 1.35, every: 0.6, through: 2 }]],
  kopi: [['黑到没有路', { blinds: 0.6, hit: 1.45 }], ['黑咖啡海', { n: 1, hit: 1.4 }]],
  eggs: [['连珠蛋炮', { n: 1 }], ['满天蛋雨', { n: 2, hit: 1.4, R: 1.15 }]],
  currymee: [['咖喱火雨', { drops: 8, burn: 1.2, hit: 1.2, every: 0.75, far: 2.5 }], ['咖喱火海', { R: 1.5, burn: 1.25, hit: 1.25, every: 0.7, far: 2.5 }], ['浓咖喱', { burn: 1.35, hit: 1.35, every: 0.55, most: 2, far: 2.5 }]],
  friedrice: [['三线炒饭', { n: 2 }], ['黄金炒饭', { n: 2, hit: 1.3, R: 1.3 }]],
  kangkung: [['双龙卷', { n: 2, hit: 1.2, every: 0.75, far: 2 }], ['台风过境', { long: 4, R: 1.3, hit: 1.25, every: 0.65, far: 2 }], ['大风起', { hit: 1.35, n: 1, every: 0.65, far: 2 }]],
  gulurou: [['停不下的肉丸', { hops: 3, hit: 1.15 }], ['巨无霸肉丸', { swell: 0.15, R: 1.2, hit: 1.15 }], ['爆汁肉丸', { hit: 1.3, every: 0.75 }]],
  steamfish: [['双圈鱼', { n: 1, again: 1 }], ['鱼群', { n: 2, burn: 1.35, most: 4 }]],
  sambalprawn: [['连环雷', { hops: 6, n: 2, hit: 1.15, every: 0.7, far: 2 }], ['雷公参巴', { jolt: 1, hit: 1.2, every: 0.5, far: 2 }], ['劲辣电流', { hit: 1.25, n: 1, crit: 0.1, every: 0.6, far: 2 }]],
  roastduck: [['双鸭齐飞', { n: 1 }], ['火凤烧鸭', { n: 1, R: 1.3, crit: 0.15, hurt: 0.6 }]],
  kamheongcrab: [['双蟹横行', { n: 1 }], ['蟹王出巡', { n: 1, burn: 1.35, most: 4 }]],
  peachbuns: [['连环寿包', { n: 1, hit: 1.15 }], ['蟠桃大会', { n: 2, hit: 1.3 }]],
  butterprawn: [['金丝连环', { hops: 4 }], ['金丝满天', { n: 1, hit: 1.35, hops: 2 }]],
  yeesang: [['越捞越远', { lifts: 0.5, hit: 1.6 }], ['一路捞到发', { again: 1, hit: 1.6 }]],
  bbqpork: [['香味四溢', { R: 1.25, long: 0.5 }], ['叉烧漩涡', { n: 1, hit: 1.8 }]],
  roastcombo: [['五拼', { n: 3 }], ['满天烧味', { n: 5, hit: 1.25 }]],
};

/** What a dish is called when it has evolved so many times (0: once). */
export const evolvedName = (id, at) => EVOLVES[id][at][0];

/* ----------------------------------------------------------------- staff */

/** By grade, D C B A S (SS and SSS wait for their day). cap: highest level, and the most points in one attribute; base: points to begin with; good: how much faster their kind of dish is. */
export const RANK = { cap: [20, 35, 50, 70, 100, 100, 100], base: [20, 30, 40, 50, 60, 80, 100], good: [0.03, 0.04, 0.06, 0.08, 0.1, 0.12, 0.15] };
export const STAR_LIFT = 0.03;           // each star of an S: so much more of all five
/** An SS: so much more of all five than an S without stars, and with each star of his own; so nobody is weaker than before he rose. The hidden six: that many times as much. */
export const HIGH_LIFT = { from: 0.15, star: 0.06, hidden: 1.15 };
export const PER_LEVEL = 4;               // points of his own with every level
export const LEVEL = { exp: 240, at: 4.72, power: 1.55 };     // exp for level L: exp * (L / at) ^ power
export const EXP = { post: 10, hours: 12, run: (n) => 60 + 2 * roundsAt(n) };     // an hour in a shop (one from each, for so many hours without a look), a run
/** What everybody brings along, in tenths: 力量 敏捷 手艺 精力 魅力. Who is not here does not work for 外卖. */
export const TALENT = {
  0: [3, 2, 3, 1, 1], 1: [1, 2, 2, 1, 4], 2: [3, 3, 1, 2, 1], 4: [1, 1, 3, 4, 1], 5: [1, 2, 3, 1, 3], 6: [4, 2, 1, 2, 1], 7: [1, 3, 3, 1, 2], 8: [2, 4, 1, 1, 2], 9: [1, 4, 1, 3, 1], 11: [4, 1, 1, 3, 1],
  // only as SS
  3: [1, 2, 1, 2, 4], 10: [3, 2, 3, 1, 1],
  // the hidden six (staff.js HIDDEN)
  12: [3, 1, 1, 1, 4], 13: [1, 1, 1, 4, 3], 14: [3, 1, 4, 1, 1], 15: [1, 1, 4, 1, 3], 16: [4, 1, 1, 3, 1], 17: [4, 1, 3, 1, 1],
};
/** With SELF_SHOWN the points of a level go where his gift lies. Teams are not strong in all five alike: what a usual one has of each, against an even fifth (measured on ten saves); divided by it a team is worth what it always was. */
export const EVEN = [0.98, 1.1, 1.05, 0.89, 0.9];
/** These two do not work for 外卖 below SS. */
export const LATE = [3, 10];
/** What there is without anything (strength.js says what adds to it); least: of the attack of an order that always comes through; cut, crit, hurt, boss: the most that all together can bring. */
export const FORCE = { hit: 100, guard: 0, trust: 300, least: 0.4, cut: 0.2, crit: 0.25, hurt: 2.5, boss: 0.4 };
/** What the shop loses by one hit: (attack - guard) less the share `cut`, never less than FORCE.least of the attack. */
export const bitten = (attack, { guard = 0, cut = 0 } = {}) => Math.max(attack * FORCE.least, (attack - guard) * (1 - cut));
/** What an ordinary order of a stage hits with; KINDS `late`: so many times that. It goes on rising with every stage there will ever be. */
export const attackAt = (n) => 10 * n;
/** 越输越强: every run that is lost on the stage that comes next makes the attacks so much stronger, up to so many times by how many of the two cards (cards.js) he has: none, one, both. Whoever gets through begins anew. */
export const RAGE = { by: 0.02, most: [10, 15, 20] };
export const rageOf = (lost = 0, cards = 0) => RAGE.by * Math.min(RAGE.most[cards], lost);
/** How fast a run can go: the first two for everybody, the third with one of the two cards (cards.js), the last with both. */
export const SPEEDS = [1, 1.5, 2, 3];
/** What the level of the 头家 does here: every attack so many times as strong. */
export const leadOf = (level) => 1.016 ** (level - 1);
/** 魅力 of the whole team: what is delivered costs so much more. */
export const priceOf = (charm) => 1 + (0.25 * charm) / (charm + 600);

/* ---------------------------------------------------------------- skills */

const SHARE = [0.3, 0.38, 0.46, 0.55, 0.66, 0.86, 1], of = (top, digits = 1) => SHARE.map((part) => Number((top * part).toFixed(digits)));     // D C B A S SS SSS: from the top down, so that a new grade never breaks the old bosses
const two = (s, ss) => [0, 0, 0, 0, s, ss, ss];           // for those there are only as S and SS
const secs = (by) => Math.round(by * 10) / 10, parts = (by) => Math.round(by * 100);
/** 守店技能, by face. They come by themselves. does: guard-run.js; every: seconds; many: orders at once, nearest to the door first; by: how much; good: what pretended hands think of it. */
export const SKILLS = {
  8: { name: '拉茶拉长', does: 'slow', kind: '延时', every: 21, many: [20, 26, 32, 40, 60, 80, 170], by: of(7.5), good: 6, text: (by, n) => t`${n} 只怪走慢 ${secs(by)} 秒` },
  7: { name: '算盘一响', does: 'count', kind: '延时', every: 24, many: [16, 20, 26, 34, 50, 70, 170], by: of(6), good: 4, text: (by, n) => t`${n} 只怪走慢 ${secs(by)} 秒，这时多赚三成` },
  1: { name: '甜笑迷人', does: 'stun', kind: '晕眩', every: 26, many: [18, 24, 30, 38, 55, 75, 170], by: of(4), good: 6, text: (by, n) => t`${n} 只怪晕 ${secs(by)} 秒` },
  0: { name: '火花四溅', does: 'spark', kind: '晕眩', every: 23, many: [10, 13, 16, 20, 28, 36, 50], by: of(3), good: 6, text: (by, n) => t`${n} 只怪晕 ${secs(by)} 秒，再烧一下` },
  9: { name: '紧急灭火', does: 'freeze', kind: '晕眩', every: 18, many: [8, 11, 14, 18, 26, 36, 60], by: of(5.5), good: 6, text: (by, n) => t`门口 ${n} 只怪晕 ${secs(by)} 秒` },
  11: { name: '肚皮一顶', does: 'back', kind: '推回', every: 21, many: [16, 22, 28, 36, 50, 70, 170], by: of(6.5), good: 5, text: (by, n) => t`${n} 只怪退 ${secs(by)} 步` },
  2: { name: '双镬齐开', does: 'twice', kind: '双份', every: 18, by: of(3.4), good: 7, text: (by) => t`马上多出 ${Math.max(1, Math.round(by))} 轮菜` },
  4: { name: '十全大补汤', does: 'heal', kind: '信誉', every: 27, by: of(0.15, 3), good: 4, text: (by) => t`信誉补 ${parts(by)}%` },
  6: { name: '龙火超辣', does: 'fire', kind: 'boss', every: 20, by: of(5), long: 4, good: 6, text: (by) => t`喷火：最挤的一边烧 4 秒，烧 boss 也行` },
  5: { name: '拉着聊天', does: 'chat', kind: 'boss', every: 24, many: [8, 10, 12, 16, 22, 30, 50], by: of(4.5), good: 4, text: (by) => t`拉住 boss 和身边的单 ${secs(by)} 秒` },
  // the two who come with SS
  3: { name: '蝴蝶引路', does: 'lure', kind: '推回', every: 22, many: [16, 20, 26, 34, 50, 80, 170], by: of(5), good: 6, text: (by, n) => t`${n} 只怪掉头走 ${secs(by)} 秒` },
  10: { name: '虎啸', does: 'howl', kind: '晕眩', every: 23, many: [12, 16, 20, 28, 40, 60, 170], by: of(3.6), good: 6, text: (by, n) => t`${n} 只怪晕 ${secs(by)} 秒，再推远 4 步` },
  // the hidden six: the whole field, or the big ones, and sooner again than the rest. by and many: S, SS (and SSS)
  12: { name: '撒钱', does: 'scatter', kind: '晕眩', every: 20, many: two(2, 3), by: two(2.5, 4), good: 9, text: (by, n) => t`全场停下来捡红包 ${secs(by)} 秒，这时每单收 ${n} 倍钱` },
  13: { name: '黑夜', does: 'night', kind: '晕眩', every: 20, by: two(4, 6), good: 9, text: (by) => t`全场 ${secs(by)} 秒看不到路，互相撞退` },
  14: { name: '满堂镬气', does: 'hall', kind: '双份', every: 20, by: two(4, 7), good: 9, text: (by) => t`${secs(by)} 秒出菜快一倍，每下都暴击` },
  15: { name: '火海', does: 'sea', kind: '延时', every: 19, many: two(3, 6), by: two(18, 24), good: 9, text: (by, n) => t`全场烧 ${n} 层，送完传给旁边` },
  16: { name: '榴莲雨', does: 'durian', kind: 'boss', every: 14, many: two(7, 12), by: two(2, 3), good: 9, text: (by, n) => t`${n} 颗榴莲，大只和 boss 中 ${secs(by)} 倍` },
  17: { name: '辣到飞起', does: 'whirl', kind: 'boss', every: 18, long: 4, many: two(1, 2), by: two(20, 28), good: 9, text: (by, n) => (n > 1 ? t`喷火转一整圈，boss 一直烧` : t`喷火转半圈，boss 一直烧`) },
};
/** HIGH: the grade of an SS; of the skills of an SS one a run at most. */
export const HIGH = 5;
/** 拿手菜: what a dish does besides when the SS whose it is goes along, by face. what: guard-run.js; by: as it is there. */
export const SIGNS = {
  0: { dish: 'currymee', text: '烧完的单会炸开，烧到旁边', R: 2.6, k: 0.35, most: 3, every: 0.5 },
  1: { dish: 'cham', text: '中了先冻住 1 秒，再走慢', by: 1 },
  2: { dish: 'ckt', text: '每第 4 碟必定暴击', by: 4 },
  3: { dish: 'toast', text: '多赚五成变多赚一倍', by: 1 },
  4: { dish: 'bkt', text: '补信誉时，把门口的单推远', by: 3, from: 4 },
  5: { dish: 'ohchien', text: '翻面那一下必定暴击' },
  6: { dish: 'sambalprawn', text: '一道雷多打 3 只', by: 3 },
  7: { dish: 'carrotcake', text: '一开始就弹 3 只', by: 3 },
  8: { dish: 'teh', text: '做菜加快 45% 变 70%', by: 0.7 },
  9: { dish: 'kangkung', text: '龙卷风散掉时再炸一次', R: 1.4, k: 1.5 },
  10: { dish: 'wantan', text: '前面后面同时喷', k: 0.4, stay: 0.5 },
  11: { dish: 'gulurou', text: '滚完裂成两粒，再滚一次', R: 0.75, k: 0.4 },
};
/** The same two in 2.0, where the shop is at the foot and nobody comes from the side: what lane-run.js does with them. */
if (LANE_SHOWN) {
  const says = {
    3: (by, n) => t`${n} 只怪退 ${secs(by * 1.6)} 步`, 5: (by, n) => t`${n} 只怪晕 ${secs(by)} 秒，第 50 关前 boss 也晕`, 6: () => t('全场着火 4 秒，boss 更痛'), 9: (by, n) => t`${n} 只怪冻住 ${secs(by)} 秒`,
    15: () => t('全场大火烧 5 秒'), 16: (by, n) => t`${n} 颗榴莲，专打大只和 boss`, 17: () => t('全场着火 5 秒，boss 特别痛'),
  }, signs = {
    0: '着火的怪倒下会炸开', 1: '中了先冻住 0.6 秒', 3: '火系的菜伤害 +25%', 4: '火系的菜伤害 +25%', 5: '落地那一下先痛一次', 6: '一道雷多电 2 只', 7: '群体菜伤害 +25%', 8: '冰系的菜伤害 +25%', 9: '雷系的菜伤害 +25%', 10: '单体菜伤害 +25%', 11: '雷系的菜伤害 +25%',
  };
  for (const id of Object.keys(says)) SKILLS[id].text = says[id];
  for (const id of Object.keys(signs)) SIGNS[id].text = signs[id];
}
/** What his stars add from which an SS has a light of his own (the third star, staff.js HIGH_STARS): his 拿手菜 shows it. */
export const SHINE = 0.3;
export const SKILL_KINDS = { 延时: '#2E8BE0', 晕眩: '#D9478F', 推回: '#2F8F6B', 双份: '#E07B1A', 信誉: '#23A05B', boss: '#C23B34' };
for (const one of Object.values(SKILLS)) one.hex = SKILL_KINDS[one.kind];      // kept with the skill itself: the name of its kind changes with the language
export const REST = 2.5;                  // seconds after a 晕眩 before the same order can be stunned again
/** A card of somebody who came along makes his skill so much stronger and so much sooner, so often at most. */
export const OWN = { by: 0.2, every: 0.9, most: 2 };

/**
 * 合体技能: both came along and each has had a card of his own; then the next cards offer it. One in a run; it takes the place
 * of both skills, comes every so many seconds and is as strong as the weaker of the two.
 */
export const FUSIONS = [
  { id: 'icetea', faces: [8, 1], name: '冰火拉茶', text: '全场晕一下，再冻到走慢', every: 17, does: 'icetea' },
  { id: 'woks', faces: [0, 2], name: '双镬爆炒', text: '连出三轮菜，攻击多五成', every: 16, does: 'woks' },
  { id: 'returns', faces: [7, 11], name: '退货大行动', text: '全场推回起点', every: 19, does: 'returns' },
  { id: 'hush', faces: [6, 5], name: '辣到讲不出话', text: 'boss 出不了招，还一直烧', every: 18, does: 'hush' },
  { id: 'oldname', faces: [4, 9], name: '老字号保障', text: '补信誉，6 秒内店不掉信誉', every: 22, does: 'oldname' },
  { id: 'hell', faces: [0, 6], name: '地狱辣椒', text: '祭坛一圈烧 6 秒', every: 17, does: 'hell' },
];

/* ------------------------------------------------------------ 头家大招 */

/** What the player's own 头家 does when the button is pressed: again after `every` seconds. */
export const ULTS = {
  chen: { name: '扇风起火', text: '7 秒疯狂出餐', does: 'fan', long: 7, by: 2.6 },
  lin: { name: '时间管理', text: '全场停住 5 秒', does: 'time', long: 5 },
  mei: { name: '全部加料', text: '8 秒攻击两倍', does: 'more', long: 8, by: 2 },
  hui: { name: '极速外送', text: '身边的单马上送到', does: 'swift', by: 16 },
};
export const ULT = { every: 40, first: 20 };

/* ------------------------------------------------------- cards in a run */

export const RARE = ['普通', '稀有', '史诗', '合体', '终极'];
export const ODDS = [6, 3.4, 3.2];                      // how often a card of each comes up, against the others
/** What a card does to one dish: small steps, about a tenth each. add: is added, else it multiplies. less: and the attack becomes so much of what it was, for what flies more often. */
export const STEPS = {
  hit: { name: '攻击', rare: 0, by: 1.1 }, every: { name: '速度', rare: 0, by: 0.93 }, crit: { name: '暴击', rare: 0, add: 0.06 }, hurt: { name: '暴击伤害', rare: 0, add: 0.15 },
  R: { name: '范围', rare: 1, by: 1.11 }, far: { name: '射程', rare: 1, add: 1.2 }, through: { name: '穿透', rare: 1, add: 1 }, hops: { name: '弹跳', rare: 1, add: 1 }, burn: { name: '每层伤害', rare: 0, by: 1.12 }, long: { name: '持续时间', rare: 1, add: 0.6 }, most: { name: '最多叠层', rare: 1, add: 1 }, slows: { name: '走慢时间', rare: 1, add: 0.3 }, stuns: { name: '晕眩时间', rare: 1, add: 0.15 }, blinds: { name: '乱走时间', rare: 1, add: 0.3 }, lifts: { name: '抛多远', rare: 1, add: 0.25 }, n: { name: '数量', rare: 2, add: 1 },
};
/**
 * 变化: every way of attacking has two of its own, and they come only out of the three cards, a step at a time (MOST steps of each).
 * They change what the dish does and not only its numbers. What strikes more often for it strikes a little more softly (less).
 */
const more = (name, less, add = 1) => ({ name, rare: 2, add, less });
export const CHANGES = {
  roti: { n: more('多一张饼', 0.85), R: { name: '饼变大', rare: 2, by: 1.2 } },
  ckt: { burst: more('连射', 0.8), split: more('分裂射', 0.85, 2) },
  ohchien: { flips: more('多翻一面'), n: more('多煎一块', 0.8) },
  carrotcake: { hops: more('多弹两单', 1, 2), rise: more('越弹越痛', 1, 0.12) },
  cham: { n: more('多一块冰', 0.85), burst: more('连射', 0.8) },
  currymee: { drops: more('溅射', 1, 2), R: { name: '爆炸范围', rare: 2, by: 1.2 } },
  wantan: { n: more('多喷一条', 0.8), stay: more('喷更久', 1, 2) },
  gulurou: { hops: more('多弹两次', 1, 2), swell: more('越滚越大', 1, 0.3) },
  kangkung: { n: more('多一阵风', 0.8), long: more('转更久', 1, 1.5) },
  sambalprawn: { hops: more('多电两单', 1, 2), jolt: more('电到旁边', 1, 0.3) },
};
// with the casts (foes.js) four of them have a third: 击退, 减速. A touch does it so often (add), and what it does is not what the dishes that hold them do (HOLDS): it hurts nobody more
if (FOES_SHOWN) { CHANGES.gulurou.shove = more('撞退', 1, 0.25); CHANGES.ckt.shove = more('打退', 1, 0.3); CHANGES.ohchien.mud = more('黏脚', 1, 0.3); CHANGES.wantan.mud = more('烫脚', 1, 0.15); }
/** 击退: so many steps back, not again within so many seconds; 减速: so long, at so much of its pace. */
export const SHOVE = { by: 1.4, rest: 1.6 }, MUD = { long: 2.2, chill: 0.6 };
export const MOST = 3;
for (const [id, two] of Object.entries(CHANGES)) for (const stat of Object.keys(two)) FOOD[id].tops[stat] = MOST;
/** What a card with this stat does to this dish. */
export const stepOf = (id, stat) => CHANGES[id]?.[stat] ?? CHAINS[id]?.[stat] ?? (stat === 'far' && FOOD[id].far < NEAR ? { ...STEPS.far, add: STEPS.far.add * 1.7 } : STEPS[stat]);      // who reaches only a short way gains more with 射程
const NEAR = 11;
/**
 * 上菜: a card that brings on one more of the dishes that are ready, and is the first card of that dish. It comes up `odds` of the times there is one left, for sure
 * after `wait` deals without; whoever takes many of them has less for the one dish that has to win the run.
 */
export const JOIN = { odds: 0.65, wait: 1, aid: 0.4 };
/**
 * 冲刺: from this stage on so many of the orders (share, more from stage to stage) begin to run when they see the shop (nearer than `r`), `by` times their pace, and
 * while they run a hit does only `soft` of its work. Whoever has been slowed, stunned, blinded or blown about, or was hit `hits` times, is out of breath: he walks, and every hit counts in full.
 * So a dish or a skill that holds them back is worth its place in the later stages, and a dish that does aims at them first.
 */
export const SPRINT = { from: 11, share: [0.08, 0.6], until: 60, r: 14, by: 2, soft: 0.1, hits: 8 };
/** 搭配: an order that is frozen, stunned, blinded or caught in a whirl takes so much more from every dish that does not hold them itself. */
export const HOLDS = ['hold', 'holds'], TOGETHER = 4;
export const runnersAt = (n) => (n < SPRINT.from ? 0 : SPRINT.share[0] + (SPRINT.share[1] - SPRINT.share[0]) * Math.min(1, (n - SPRINT.from) / (SPRINT.until - SPRINT.from)));
/** Cards for the whole shop. */
export const SHOP = {
  hit: { name: '全店加料', what: '全部攻击', rare: 1, by: 1.06, most: 3 }, every: { name: '全店手快', what: '全部速度', rare: 1, by: 1.05, most: 3 }, crit: { name: '火眼金睛', what: '全部暴击', rare: 1, by: 0.04, most: 3 },
  thick: { name: '老字号', what: '信誉上限', rare: 1, by: 0.12, most: 2 }, mend: { name: '好评', what: '补信誉', rare: 0, by: 0.25, most: 1 }, life: { name: '金招牌', what: '信誉到 0 救一次', rare: 2, by: 0.3, most: 1 },
};
/** Exp for a level is what the orders of that stretch of the run bring (guard-run.js), so that the levels keep step with the rounds, however many come: about one a round. from: rounds until the first card; last: so much of the last round is over when the last one comes. A boss is none of a round's and brings no exp. */
export const LEARN = { from: 0.85, last: 0.2 };

/* ------------------------------------------------------------------ fees */

/** All of them from the first day; each comes down by a goal of its own (`goals`: of `by`, the counters in save.guard). */
export const MARKUP = 1.3, TAX = 0.08;
export const FEES = {
  deal: { name: '优惠', steps: [0.15, 0.12, 0.09, 0.06], by: 'fed', goals: [20000, 120000, 400000], goal: (n) => t`送成 ${n} 单` },
  kept: { name: '平台抽成', steps: [0.3, 0.29, 0.28, 0.27, 0.26, 0.25], by: 'stage', goals: [20, 40, 60, 80, 100], goal: (n) => t`打完第 ${n} 关` },
  ads: { name: '广告', steps: [0.05, 0.035, 0.02, 0.01], by: 'best', goals: [300, 700, 1500], goal: (n) => t`连击 ${n}` },
  rank: { name: '排名', steps: [0.03, 0.02, 0.01, 0], by: 'three', goals: [10, 25, 45], goal: (n) => t`${n} 关拿 3 星` },
  ride: { name: '骑手补贴', rm: true, steps: [1.5, 1, 0.5, 0], by: 'clean', goals: [5, 20, 40], goal: (n) => t`${n} 场零超时` },
  box: { name: '包装盒', rm: true, steps: [0.5, 0.4, 0.3, 0.2], by: 'bosses', goals: [8, 20, 40], goal: (n) => t`打赢 ${n} 只 boss` },
};
export const FEE_ORDER = Object.keys(FEES);

/* --------------------------------------------------------------- rewards */

/** The first time a stage is won, and the first time with three stars. */
export const FIRST = { small: { gems: 100 }, big: { gems: 200 }, two: { what: 'shardTicket', count: 1 }, three: { gems: 100 }, coins: 1, joker: { 50: 1, 100: 1 } };
/** 厨神令 (staff.js RISE) of the big boss of every tenth stage, the first time he is beaten. */
export const TOKENS = 2;
/** 辣椒佬 comes by himself when all three are done: the stage of the third big boss, so many 小炒 delivered, so many in a row. */
export const COMES = { face: 17, stage: 30, fry: 500, best: 30 };
/**
 * 招聘券 (staff.js HIRE): 普通 with every run, more for one that was won; 高级 by luck, `top` of a run, won or lost, so that a try at a hard stage is worth as much
 * as an easy one again. None of both for whoever closed before `from` of the rounds. And 高级 for sure when a boss is sent home for the first time.
 */
export const TICKETS = { won: 2, lost: 1, from: 1 / 3, top: 0.1, small: 1, big: 2 };

/* ---------------------------------------------------------- how hard it is */

/**
 * By stage, of an ordinary player who gets there: power, the 战力 (all attribute points of the team); might, the 战斗力 the page names (between that of who plays free and of who has both cards, tools/freeplayer.cjs `arrived`); hit, guard, rep, his 攻击力 with that of his best dish, 防御力 and 信誉 (strength.js);
 * tough, how much an order stands; crowd, how many come; rate, coins for one ringgit that is left. Found by tools/guardfit.cjs.
 */
export const STAGES = {
  power: [130, 140, 150, 160, 170, 280, 390, 500, 600, 700, 825, 950, 1057, 1163, 1270, 1420, 1570, 1720, 1785, 1850, 2030, 2210, 2290, 2370, 2450, 2560, 2670, 2780, 2814, 2848, 2882, 2916, 2950, 3040, 3130, 3237, 3343, 3450, 3590, 3730, 3830, 3930, 4030, 4040, 4050, 4060, 4070, 4080, 4090, 4100, 4110, 4120, 4130, 4140, 4150, 4160, 4170, 4180, 4190, 4200, 4213, 4225, 4238, 4250, 4263, 4275, 4288, 4300, 4313, 4325, 4338, 4350, 4363, 4375, 4388, 4400, 4413, 4425, 4438, 4450, 4558, 4665, 4773, 4880, 4988, 5095, 5203, 5310, 5418, 5525, 5633, 5740, 5848, 5955, 6063, 6170, 6278, 6385, 6493, 6600],
  might: [1200, 1300, 1350, 1450, 1500, 1550, 1600, 1650, 1900, 2150, 2400, 2650, 3150, 3750, 4450, 5250, 6100, 7050, 8200, 9500, 10500, 11700, 12900, 14300, 15900, 17800, 19800, 22100, 24400, 26900, 29700, 33000, 35500, 38500, 41500, 45000, 49500, 54000, 59500, 65000, 70000, 76000, 82000, 88500, 96000, 104000, 113000, 122000, 131000, 141000, 151000, 162000, 170000, 179000, 188000, 198000, 209000, 220000, 232000, 245000, 266000, 289000, 315000, 340000, 355000, 370000, 385000, 400000, 415000, 425000, 440000, 455000, 475000, 495000, 515000, 540000, 570000, 600000, 635000, 670000, 690000, 715000, 735000, 760000, 795000, 825000, 865000, 900000, 930000, 960000, 990000, 1020000, 1045000, 1075000, 1100000, 1130000, 1160000, 1195000, 1225000, 1260000],
  hit: [100, 106, 111, 117, 122, 128, 133, 139, 144, 150, 162, 174, 186, 198, 210, 222, 234, 246, 258, 270, 281, 292, 303, 314, 325, 336, 348, 359, 370, 381, 392, 403, 414, 425, 436, 447, 458, 469, 480, 491, 502, 514, 525, 536, 547, 558, 569, 580, 586, 593, 600, 606, 612, 619, 626, 632, 638, 645, 652, 658, 664, 671, 678, 684, 690, 697, 704, 710, 716, 723, 730, 736, 742, 749, 756, 762, 768, 775, 782, 788, 794, 801, 808, 814, 820, 827, 834, 840, 846, 853, 860, 866, 872, 879, 886, 892, 898, 905, 912, 918],
  guard: [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 17, 22, 28, 33, 38, 43, 48, 54, 59, 64, 70, 76, 82, 88, 94, 100, 106, 111, 117, 123, 129, 135, 141, 147, 153, 159, 165, 171, 177, 183, 188, 194, 200, 206, 212, 218, 224, 230, 233, 237, 240, 243, 246, 250, 253, 256, 259, 263, 266, 269, 272, 276, 279, 282, 286, 289, 292, 295, 299, 302, 305, 308, 312, 315, 318, 322, 325, 328, 331, 335, 338, 341, 344, 348, 351, 354, 358, 361, 364, 367, 371, 374, 377, 380, 384, 387, 390, 393, 397, 400],
  rep: [300, 400, 500, 600, 700, 1060, 1420, 1780, 2140, 2500, 3050, 3600, 4150, 4700, 5650, 6600, 7550, 8500, 9450, 10400, 11690, 12980, 14270, 15560, 16850, 18140, 19430, 20720, 22010, 23300, 25083, 26867, 28650, 30433, 32217, 34000, 35783, 37567, 39350, 41133, 42917, 44700, 46483, 48267, 50050, 51833, 53617, 55400, 56373, 57346, 58319, 59292, 60265, 61238, 62212, 63185, 64158, 65131, 66104, 67077, 68050, 69023, 69996, 70969, 71942, 72915, 73888, 74862, 75835, 76808, 77781, 78754, 79727, 80700, 81673, 82646, 83619, 84592, 85565, 86538, 87512, 88485, 89458, 90431, 91404, 92377, 93350, 94323, 95296, 96269, 97242, 98215, 99188, 100162, 101135, 102108, 103081, 104054, 105027, 106000],
  tough: [0.032, 0.0601, 0.12, 0.201, 0.397, 0.422, 0.474, 0.452, 0.351, 0.297, 0.0729, 0.0733, 0.0819, 0.138, 0.16, 0.254, 0.167, 0.369, 0.265, 0.252, 0.293, 0.439, 0.449, 0.459, 0.483, 0.572, 0.549, 0.664, 0.633, 0.472, 0.635, 0.679, 0.809, 0.741, 0.854, 0.979, 0.914, 1.14, 1.06, 0.777, 1.04, 1.11, 1.32, 1.21, 1.36, 1.51, 1.37, 1.66, 1.52, 1.1, 1.49, 1.61, 1.94, 1.8, 2.07, 2.36, 2.19, 2.73, 2.57, 1.9, 2.57, 2.76, 3.31, 3.04, 3.47, 3.93, 3.63, 4.5, 4.22, 3.1, 4.15, 4.41, 5.24, 4.78, 5.42, 6.09, 5.58, 6.84, 6.36, 4.64, 6.12, 6.43, 7.53, 6.78, 7.57, 8.39, 7.58, 9.18, 8.41, 6.05, 7.97, 8.34, 9.76, 8.76, 9.75, 10.8, 9.72, 11.7, 10.7, 4.62],
  crowd: [0.8, 0.82, 0.83, 0.85, 0.87, 0.88, 0.9, 0.92, 0.93, 0.95, 0.95, 0.96, 0.96, 0.96, 0.97, 0.97, 0.97, 0.98, 0.98, 0.98, 0.99, 0.99, 0.99, 1, 1, 1, 1.01, 1.01, 1.01, 1.02, 1.02, 1.02, 1.03, 1.03, 1.03, 1.04, 1.04, 1.04, 1.05, 1.05, 1.05, 1.05, 1.06, 1.06, 1.06, 1.06, 1.07, 1.07, 1.07, 1.07, 1.08, 1.08, 1.08, 1.08, 1.09, 1.09, 1.09, 1.09, 1.1, 1.1, 1.1, 1.1, 1.11, 1.11, 1.11, 1.11, 1.12, 1.12, 1.12, 1.13, 1.13, 1.13, 1.13, 1.14, 1.14, 1.14, 1.14, 1.15, 1.15, 1.15, 1.15, 1.16, 1.16, 1.16, 1.16, 1.17, 1.17, 1.17, 1.17, 1.18, 1.18, 1.18, 1.18, 1.19, 1.19, 1.19, 1.19, 1.2, 1.2, 1.2],
  rate: [0.107, 0.15, 0.265, 0.236, 0.275, 0.188, 0.357, 0.713, 0.322, 0.354, 0.264, 0.268, 0.759, 0.395, 0.684, 0.307, 0.387, 1.26, 0.338, 0.495, 0.528, 0.361, 1.37, 0.486, 0.612, 0.396, 0.476, 1.36, 0.393, 0.306, 0.365, 0.383, 1.27, 0.459, 0.913, 0.435, 0.482, 1.42, 0.503, 0.655, 0.591, 0.548, 1.85, 0.836, 0.882, 0.651, 0.935, 2.02, 0.773, 0.398, 1.43, 0.826, 1.99, 0.788, 1.37, 0.768, 0.817, 2.28, 0.803, 1.95, 1, 0.912, 2.65, 1.45, 2.11, 0.987, 1.43, 3.32, 0.959, 1.14, 3.36, 0.923, 3.21, 1.21, 2.16, 0.894, 1.22, 2.67, 0.869, 0.831, 2.44, 0.883, 3.04, 1.47, 1.58, 1.03, 1.63, 2.73, 1.03, 1.82, 1.68, 0.923, 2.14, 2.06, 1.96, 0.808, 2.01, 2.13, 0.78, 3.26],
};
/** foes: with the casts of foes.js, whose orders stand STANDS times as much. */
export const stageAt = (n, foes = FOES_SHOWN) => { const i = Math.min(GUARD.stages, Math.max(1, n)) - 1; return { n: i + 1, might: STAGES.might[i], power: STAGES.power[i], hit: STAGES.hit[i], guard: STAGES.guard[i], rep: STAGES.rep[i], tough: STAGES.tough[i] * (foes ? STANDS[i] : 1), grown: GROWN[i], crowd: STAGES.crowd[i], rate: STAGES.rate[i] }; };
/** What an ordinary player brings to a stage (strength.js strengthOf); for the tools. */
export const forceAt = (n) => { const { hit, guard, rep } = stageAt(n); return { hit, guard, trust: rep, cut: 0, crit: 0, hurt: 0, boss: 0 }; };

/* ----------------------------------------------------- what a save may hold */

const plainRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const whole = (value, most = Infinity) => (Number.isFinite(value) && value >= 0 ? Math.min(most, Math.floor(value)) : 0);
export const freshGuard = () => ({ stage: 0, stars: {}, fed: 0, fry: 0, came: 0, best: 0, clean: 0, bosses: 0, lost: 0, take: [], menu: [], team: [], posts: {} });
/** save.guard (guard.js) out of what was stored, whatever that is. */
export function readGuard(raw) {
  const own = freshGuard();
  if (!plainRecord(raw)) return own;
  own.stage = whole(raw.stage, GUARD.stages);
  for (const key of ['fed', 'fry', 'best', 'clean', 'bosses']) own[key] = whole(raw[key]);
  own.lost = whole(raw.lost, RAGE.most.at(-1));
  own.came = whole(raw.came, 1);
  if (plainRecord(raw.stars)) for (const [n, stars] of Object.entries(raw.stars)) if (Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= own.stage && whole(stars, 3) > 0) own.stars[Number(n)] = whole(stars, 3);
  own.take = [...new Set((Array.isArray(raw.take) ? raw.take : []).filter((id) => Number.isInteger(id) && SKILLS[id]))].slice(0, GUARD.take);
  own.menu = [...new Set((Array.isArray(raw.menu) ? raw.menu : []).filter((id) => typeof id === 'string' && Object.hasOwn(FOOD, id)))].slice(0, GUARD.attack + GUARD.aid);
  own.team = (Array.isArray(raw.team) ? raw.team : []).slice(0, GUARD.places[2]).map((id) => whole(id));
  if (plainRecord(raw.posts)) for (const [shop, last] of Object.entries(raw.posts)) if (plainRecord(last) && Number.isFinite(last.at) && whole(last.id) > 0) own.posts[shop] = { id: whole(last.id), at: last.at };
  return own;
}
/** What a member of staff has learned, out of what was stored: { gx?, gp? }. */
export function readLearned({ gx, gp }) {
  const points = Array.isArray(gp) && gp.length === 5 ? gp.map((n) => whole(n, 100)) : null;
  return { ...(whole(gx) > 0 && { gx: whole(gx) }), ...(points?.some((n) => n > 0) && { gp: points }) };
}
