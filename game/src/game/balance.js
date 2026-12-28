// The one place for the numbers everything else is measured by: how fast a player grows, what a point
// or a piece of gear is worth and where it ends, what the stars ask for. No other file holds a second
// copy of any of them; whatever adds a bonus (attributes, gear, decorations, ingredients) reads it here.
//
// Rules behind the numbers:
//   - Points are added first and turned into an effect once; one bonus is never multiplied by another
//     of its kind. An attribute is full at 100 points, gear and decorations included; from 50 on a point
//     does twice as much, so that keeping to one or two of them pays.
//   - Cooking gets faster only through the player's own 敏捷 and the stoves of the shop.
//   - Three stars ask twice what two ask, two twice what one asks. What they ask depends on the number
//     of the level in the whole game (its place on the road), never on how many levels there are: new
//     venues change nothing about the old ones.
//   - Fifteen venues of three rounds, one venue after the other: 40 levels, then 75, then 90 in each: 1285 levels.
//     Level 100 with the tenth venue after a year, level 150 with the last. The level of the 头家 opens them (levelsOpen). A new venue starts from
//     venuePlan(n); then the robot players try it and say what its stars must be: `node tools/simtest.cjs --suggest`.

/* -------------------------------------------------------------- the road */

export const MAX_LEVEL = 150;
export const VENUES = 15, ROUNDS = 3;
export const CHAPTER = 10;                                       // levels that belong together: every third one of them brings something (growth.js)
const ROUND_ENDS = [[10, 25, 40], [20, 45, 75], [30, 60, 90]];   // the last level of each round: first venue, second, all others
const PLACE = { hawker: 1, kopitiam: 2 };
const endsOf = (n) => ROUND_ENDS[Math.min(n, ROUND_ENDS.length) - 1];
/** The last level (its number in the venue) of each of a venue's three rounds. */
export const roundEnds = (stageId) => endsOf(PLACE[stageId] ?? ROUND_ENDS.length);
export const levelsIn = (stageId) => roundEnds(stageId).at(-1);
/** Which round a level belongs to, by its index in the venue: 0, 1, 2; and the index a round begins with. */
export const roundOf = (stageId, index) => roundEnds(stageId).findIndex((end) => index < end);
export const roundStart = (stageId, round) => (round ? roundEnds(stageId)[round - 1] : 0);
/** Levels of the whole game before venue `n` (1 to 15) begins. */
export const levelsBefore = (n) => Array.from({ length: n - 1 }, (_, i) => endsOf(i + 1).at(-1)).reduce((sum, count) => sum + count, 0);
/** The levels in which a big guest comes: in the middle and at the end of every round. [number in the venue, big = the end of a round] */
export const bossLevels = (stageId) => roundEnds(stageId).flatMap((end, round, ends) => { const from = round ? ends[round - 1] : 0; return [[from + Math.ceil((end - from) / 2), false], [end, true]]; });
// So many dishes come up in one level at the most, by the place of the venue on the road: one more with each venue, four for good.
export const DISHES_AT_ONCE = [2, 3, 4];
export const dishesAtOnce = (venue) => DISHES_AT_ONCE[Math.min(venue, DISHES_AT_ONCE.length - 1)];
const CAP_FIRST = 100, CAP_STEP = 10, CAP_FROM = 10;              // up to 100 for all; every venue finished from the tenth on opens ten more
// Level 100, and with it the end of the tenth venue, takes a year (Davy): of somebody who has both cards, cooks an hour a day, buys all the
// stamina of the day and leaves none of it. Who pays nothing needs well over twice as long. Measured with tools/freeplayer.cjs.
export const DAYS_TO_CAP = 365;
export const NEW_LEVELS_A_DAY = levelsBefore(CAP_FROM + 1) / DAYS_TO_CAP;
/** The day (0 = the first) on which this player comes to level `n` of the game, counted from the very first. */
export const dayOf = (n) => (n - 1) / NEW_LEVELS_A_DAY;
/** The experience this player gets in a day, by his level: in the first weeks there is less to sweep and less to buy. */
const XP_A_DAY = [[1, 1500], [8, 2400], [18, 3600], [30, 4000], [60, 3700], [100, 3450]];
export const xpADay = (level) => { const i = XP_A_DAY.findIndex(([at]) => at >= level); if (i <= 0) return XP_A_DAY.at(i)[1]; const [a, u] = XP_A_DAY[i - 1], [b, v] = XP_A_DAY[i]; return u + ((v - u) * (level - a)) / (b - a); };
/** The highest level the 头家 can have with so many venues finished. */
export const levelCap = (venuesDone) => Math.min(MAX_LEVEL, CAP_FIRST + CAP_STEP * Math.max(0, venuesDone - CAP_FROM + 1));
/** Days it takes from one level to the next: quicker than quick at first, then ever slower and never a sudden wall. From 100 on ten to a venue. */
export function daysFor(level) {
  if (level >= CAP_FIRST) return (DAYS_TO_CAP * (2 * CAP_FIRST - 3)) / (CAP_FIRST - 1) ** 2 + (level - CAP_FIRST) * 0.12;       // as slow as the last one before, and slower
  return DAYS_TO_CAP * ((level / (CAP_FIRST - 1)) ** 2 - ((level - 1) / (CAP_FIRST - 1)) ** 2);
}
/**
 * So many levels of the whole game are open to a 头家 of this level: quick hands alone do not run through a venue in two days, and
 * every step up opens something. A dozen from the start, a little ahead of the pace above all the way, the tenth venue whole at 100.
 */
export function levelsOpen(level) {
  if (level >= CAP_FIRST) return levelsBefore(CAP_FROM + 1) + Math.round(((level - CAP_FIRST) * endsOf(CAP_FROM).at(-1)) / CAP_STEP);
  const way = (level - 1) / (CAP_FIRST - 1);
  return Math.min(levelsBefore(CAP_FROM + 1), Math.floor(12 + 70 * way * (1 - way) + levelsBefore(CAP_FROM + 1) * way * way));
}
/** The level of the 头家 that opens level `n` of the whole game. */
export function opensAt(n) { let level = 1; while (level < MAX_LEVEL && levelsOpen(level) < n) level++; return level; }
/** What a finished level brings: more for more stars, a little even when it failed, extra the first time. */
export const PLAY_XP = { base: 8, star: 4, first: 20, endlessMax: 12 };

/** What the ordinary player has become when he comes to level `n` of the game for the first time. */
export function expectedAt(n) {
  const day = dayOf(n);
  let level = 1, gone = 0;
  while (level < MAX_LEVEL && gone + daysFor(level) <= day) gone += daysFor(level++);
  return { day, level, points: START_POINTS + (level - 1) * POINTS_PER_LEVEL };
}

/* --------------------------------------------------------------- bonuses */

export const START_POINTS = 50, POINTS_PER_LEVEL = 2;
export const ATTR_MAX = 100;                                     // where an attribute is full, everything counted
export const GEAR_MAX = 20;                                      // what gear and decorations together can add to one attribute
export const DOUBLE_FROM = 50;                                   // from here on a point does twice as much
/** What ten points do, up to there. */
export const PER10 = {
  strength: { twice: 0.01 },
  agility: { quick: 0.01 },
  craft: { price: 0.015 },
  energy: { stamina: 2.5, rest: 0.01 },
  charm: { wait: 0.01, tip: 0.015 },
};
/** Points and share of coins of a slot's gear, by its level 0 to 30. */
export const GEAR_GIVES = {
  wok: (level) => ({ points: { strength: Math.ceil(level / 3), craft: Math.ceil((level - 1) / 3), energy: Math.floor(level / 3) }, income: 0 }),
  outfit: (level) => ({ points: { charm: Math.floor(level / 3) }, income: level ? 0.01 + 0.003 * level : 0 }),
};
export const DECOR_POINTS = [1, 2, 3];                           // of a decoration, by its version: 普通款, 升级款, 满星款
export const GRADE_SHARES = [0, 0.05, 0.12];                     // how much dearer 普通, 上等, 极品 ingredients make a dish, each of them
export const COOK_FLOOR = 0.6;                                   // a dish never cooks in less than this share of its time, stoves included

/**
 * 天赋: what each of the four people is born with, by its level 1 to 5 (hero.js TALENTS says whose it is).
 * Small on purpose: at the top it is worth about what 60 points of an attribute are, and it stands
 * beside the attributes, outside their ceiling below.
 */
export const TALENT = {
  quick: [0.02, 0.03, 0.04, 0.05, 0.06],                         // cooks faster
  tip: [0.04, 0.06, 0.08, 0.10, 0.12],                           // more tips
  wait: [0.02, 0.03, 0.04, 0.05, 0.06],                          // customers wait longer
  heat: [0.06, 0.09, 0.12, 0.15, 0.18],                          // 镬气 fills faster with every dish served
};
/** TALENT_STEPS[n]: what the step from level n to n + 1 asks: the level of the 头家, coins. */
export const TALENT_STEPS = [null, { hero: 15, cost: 800 }, { hero: 30, cost: 3000 }, { hero: 45, cost: 9000 }, { hero: 60, cost: 25000 }];

/**
 * 厨神: what the gift of each of the twelve is worth, by grade from S up (staff.js LEGENDS says whose it is): the
 * first number is S, a grade above it takes the next one. None of them makes anything quicker, and like the talents they stand
 * outside the ceiling below: the stars never count on one.
 */
export const LEGEND = {
  perfect: [0.15, 0.22],                                         // 「刚刚好」 lasts longer
  wait: [0.05, 0.075], twice: [0.04, 0.06], tip: [0.10, 0.15],   // as the attributes do
  best: [0.10, 0.15],                                            // the dearest dish of the level sells for more
  rescue: [1, 2],                                                // burnt dishes a level that come back by themselves
  xp: [0.05, 0.075], endless: [0.20, 0.30],                      // experience of levels; coins of 不打烊
  income: [0.10, 0.15], hours: [4, 6],                           // every venue: an hour's earnings, hours the till holds
  stamina: [20, 30], nest: [1, 2],                               // by letter: a day, a week
  // of the six hidden ones
  cards: [1], double: [2, 2],                                    // ingredient cards of a big guest: so many more; from SS on so many times
  refill: [0.12, 0.25],                                          // stamina comes back faster
  calm: [6, 10],                                                 // once a level, when the first dish is about to burn: seconds in which nothing burns
  fever: [0.5, 1],                                               // tips while the 镬气 is full: so much more
  lavish: [2, 3],                                                // one more guest a level, who pays so many times
  ticket: [1, 2],                                                // 外卖券 by letter, in two days
};

/** The most that everything together may ever come to. simtest.cjs builds a player who owns it all and compares. */
export const CEILING = { quick: 0.15, twice: 0.15, price: 0.225, wait: 0.15, tip: 0.225, income: 0.1 };

/* ----------------------------------------------------------------- stars */

const ASK = 0.9;
/**
 * Three stars as a share of what ordinary hands take at their first visit, with the growth expected there: whoever keeps
 * up with the shop and makes no real mistake has them at once, slower hands come back for them when they have grown.
 * The robots also hold them under the worst run of such hands (tools/simtest.cjs suggestStars), counting on no more
 * growth than growthAsked says.
 * The same share along the whole road (it used to follow the fastest hands and rise from venue to venue: out of reach).
 */
export const askOf = () => ASK;
/**
 * How much of the growth expected at level n (1 = the very first) its third star counts on. Nothing in the first venue:
 * whoever buys what the shop sells and makes no mistake has three stars there without a point spent, a skill or gear.
 * Half of it from the second venue on.
 */
export const growthAsked = (n) => (n <= levelsBefore(2) ? 0 : 0.5);
/** [1 star, 2 stars, 3 stars] for a wanted third star: 50, 100, 200. Rounded down to numbers that read well, halves and quarters too. */
export function starsFor(wanted) {
  const step = wanted < 80 ? 4 : wanted < 200 ? 8 : wanted < 800 ? 20 : wanted < 2000 ? 40 : 100, three = Math.floor(wanted / step) * step;
  return [three / 4, three / 2, three];
}

/* ------------------------------------------------------------ new levels */

const LONG = 40, HARDER = 0.12;
/**
 * Every level of a venue after its tenth, by its index there, as shares of the tenth (rounds.js puts them on it): the way starts a
 * little easier than that one and ends harder, a bit more so in the longer venues, whose players have grown more by then.
 * Inside every ten levels it swells: after a hard end the next ten begin with a breath.
 */
export function laterLevel(stageId, index) {
  const count = levelsIn(stageId), top = 1 + HARDER * Math.min(1, (count - LONG) / (levelsIn() - LONG));
  const swell = ((index % CHAPTER) / (CHAPTER - 1) - 0.5) * 0.16, way = Math.max(0, ((index - CHAPTER) / (count - 1 - CHAPTER)) * top + swell * (index === count - 1 ? 0 : 1));
  return { customers: 0.72 + 0.28 * way, arrive: 1.05 - 0.25 * way, patience: 1.06 - 0.16 * way, mods: 0.8 + 0.4 * way };
}
/**
 * Orders of two dishes: none in the first two venues, one in ten in the third, and with every further venue one in twenty
 * more, never above half of them (Davy). The same share in all levels of a venue.
 */
export const DOUBLES = { from: 3, first: 0.1, more: 0.05, most: 0.5 };
export const doublesAt = (n) => (n < DOUBLES.from ? 0 : Math.min(DOUBLES.most, Math.round((DOUBLES.first + DOUBLES.more * (n - DOUBLES.from)) * 100) / 100));
/**
 * 祖传秘方, the upgrade that carries a venue on after its tenth level: every step makes all its dishes a little dearer.
 * first: what the first step costs in the venues there are; each further one `more` of that on top.
 * cost: for a venue not in that list, the first step as a share of what three stars ask in its tenth level.
 */
export const SECRET = { steps: 12, share: 0.02, first: { hawker: 250, kopitiam: 310, daichow: 1180, restaurant: 2450 }, cost: 0.75, more: 0.1 };

/**
 * The tools of a kitchen (data.js UPGRADES, made by rounds.js venueTools): every one of them is raised in many small steps, and they
 * go on sale one after the other along the whole venue, so that there is nearly always something new to raise and the late levels want it.
 * What all the steps of a tool come to together is written beside the tool.
 * steps: of one tool, by the place of the venue on the road, the last number for all further ones.
 * end: the share of the way after which the last step is on sale; bend: above 1 more of them come early.
 * cost: of a step, as a share of what a level about there brings (pace: that of the tenth level, set by hand for the venues there are).
 */
export const TOOLS = { steps: [10, 15, 20], end: 0.92, bend: 1.4, cost: 0.4, pace: { hawker: 300, kopitiam: 400, daichow: 1120, restaurant: 2400 } };
export const toolSteps = (stageId) => TOOLS.steps[Math.min(TOOLS.steps.length, PLACE[stageId] ?? TOOLS.steps.length) - 1];

// Measured on the fourth venue, the last one built; each one after it takes a little more.
const LAST_BUILT = { n: 4, price: 30, tenth: 3600, hour: 300, cost: 3000 };
const VENUE_STEP = 1.15;

/**
 * Where to begin with venue `n` (5 to 15): its levels in the whole game, when the player comes there and how strong, and
 * numbers that keep the game's pace. The robot players then say what the stars of each level must be.
 */
export function venuePlan(n) {
  const more = VENUE_STEP ** (n - LAST_BUILT.n), first = levelsBefore(n) + 1, last = levelsBefore(n + 1), from = expectedAt(first), to = expectedAt(last);
  const nice = (value) => { const step = 10 ** Math.floor(Math.log10(value) - 1); return Math.round(value / step) * step; };
  const three = (share, level) => starsFor(LAST_BUILT.tenth * more * share * askOf(level))[2];
  return {
    n, levels: [first, last], days: [Math.round(from.day) + 1, Math.round(to.day) + 1], hero: [from.level, to.level], points: [from.points, to.points],
    prices: [0.55, 1.5].map((share) => Math.round(LAST_BUILT.price * more * share)),
    threeStars: [three(0.17, first), three(1, first + 9), three(1.35, last)],
    hour: nice(LAST_BUILT.hour * 1.22 ** (n - LAST_BUILT.n)), cost: nice(LAST_BUILT.cost * 1.3 ** (n - LAST_BUILT.n)),
  };
}

/**
 * What coins are for besides kitchens, shops and draws, so that nobody sits on a heap of them: a skill from level 20 on, making an A or an S, and every
 * star of an S. skill: coins times the square of the levels above 19; merge: by the grade that is given; star: times the star it becomes; godly: an S becomes an SS; higher: as star, for an SS.
 */
export const PRICES = { skillFrom: 20, skill: 60, merge: [0, 0, 20000, 100000], star: 100000, godly: 1000000, higher: 300000 };
const roughly = (n) => { const step = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.round(n / step) * step; };       // two figures that count
/** Coins for the step up FROM `level` of a skill. */
export const skillCoins = (level) => (level < PRICES.skillFrom ? 0 : roughly(PRICES.skill * (level - PRICES.skillFrom + 1) ** 2));
