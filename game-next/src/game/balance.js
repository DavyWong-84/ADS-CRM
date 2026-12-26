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
//   - Fifteen venues of three rounds of ten levels, one venue after the other: 450 levels, three new ones a
//     day, five months to level 100. A new venue starts from venuePlan(n); then the robot players try it
//     and say what its stars must be: `node tools/simtest.cjs --suggest`.

/* -------------------------------------------------------------- the road */

export const MAX_LEVEL = 100;
export const VENUES = 15, ROUNDS = 3, LEVELS_IN_ROUND = 10, LEVELS_IN_VENUE = ROUNDS * LEVELS_IN_ROUND;
// So many dishes come up in one level at the most, by the place of the venue on the road: one more with each venue, four for good.
export const DISHES_AT_ONCE = [2, 3, 4];
export const dishesAtOnce = (venue) => DISHES_AT_ONCE[Math.min(venue, DISHES_AT_ONCE.length - 1)];
export const NEW_LEVELS_A_DAY = 3;                               // a venue in ten days: 90 levels and level 50 in the first month
/** The day (0 = the first) on which the ordinary player comes to level `n` of the game, 1 to 450. */
export const dayOf = (n) => (n - 1) / NEW_LEVELS_A_DAY;
export const DAILY_XP = 660;                                     // of an ordinary player: about 32 levels and all daily tasks, an hour
const DAYS_AT_50 = 30;                                           // the wish: 50 after a month, 70 after two, 80 after three, 100 after five
/** Days it takes from one level to the next: quicker than quick at first, then ever slower and never a sudden wall. */
export function daysFor(level) {
  if (level < 50) return DAYS_AT_50 * ((level / 49) ** 2 - ((level - 1) / 49) ** 2);
  if (level < 70) return 1.22 + (level - 50) * 0.034;
  if (level < 80) return 2.1 + (level - 70) * 0.12;
  return 3.25 - (level < 90 ? 0.15 : 0);
}
/** What a finished level brings: more for more stars, a little even when it failed, extra the first time. */
export const PLAY_XP = { base: 8, star: 4, first: 20, endlessMax: 12 };

/** What the ordinary player has become when he comes to level `n` of the game (1 to 450) for the first time. */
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
  perfect: [0.15],                                               // 「刚刚好」 lasts longer
  wait: [0.05], twice: [0.04], tip: [0.10],                      // as the attributes do
  best: [0.10],                                                  // the dearest dish of the level sells for more
  rescue: [1],                                                   // burnt dishes a level that come back by themselves
  xp: [0.05], endless: [0.20],                                   // experience of levels; coins of 不打烊
  income: [0.10], hours: [4],                                    // every venue: an hour's earnings, hours the till holds
  stamina: [20], nest: [1],                                      // by letter: a day, a week
};

/** The most that everything together may ever come to. simtest.cjs builds a player who owns it all and compares. */
export const CEILING = { quick: 0.15, twice: 0.15, price: 0.225, dish: 0.36, wait: 0.15, tip: 0.225, income: 0.1 };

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
export const growthAsked = (n) => (n <= LEVELS_IN_VENUE ? 0 : 0.5);
/** [1 star, 2 stars, 3 stars] for a wanted third star: 50, 100, 200. Rounded down to numbers that read well, halves and quarters too. */
export function starsFor(wanted) {
  const step = wanted < 80 ? 4 : wanted < 200 ? 8 : wanted < 800 ? 20 : wanted < 2000 ? 40 : 100, three = Math.floor(wanted / step) * step;
  return [three / 4, three / 2, three];
}

/* ------------------------------------------------------------ new levels */

/**
 * The second and third round of a venue, level `i` (0 to 19) of the twenty, as shares of the venue's tenth level
 * (rounds.js puts them on it): it starts a little easier than that one and ends harder.
 */
export function laterRound(i) {
  const way = i / (LEVELS_IN_ROUND * (ROUNDS - 1) - 1);
  return { customers: 0.72 + 0.28 * way, arrive: 1.05 - 0.25 * way, patience: 1.06 - 0.16 * way, twoItems: 0.8 + 0.5 * way, mods: 0.8 + 0.4 * way };
}
/**
 * 祖传秘方, the upgrade that carries a venue through its later rounds: every step makes all its dishes a little dearer.
 * first: what the first step costs in the venues there are; each further one `more` of that on top.
 * cost: for a venue not in that list, the first step as a share of what three stars ask in its tenth level.
 */
export const SECRET = { steps: 12, share: 0.02, first: { hawker: 250, kopitiam: 310, daichow: 1200, restaurant: 2450 }, cost: 0.75, more: 0.1 };

// Measured on the fourth venue, the last one built; each one after it takes a little more.
const LAST_BUILT = { n: 4, price: 30, tenth: 3600, hour: 300, cost: 3000 };
const VENUE_STEP = 1.15;

/**
 * Where to begin with venue `n` (5 to 15): its levels in the whole game, when the player comes there and how strong, and
 * numbers that keep the game's pace. The robot players then say what the stars of each level must be.
 */
export function venuePlan(n) {
  const more = VENUE_STEP ** (n - LAST_BUILT.n), first = (n - 1) * LEVELS_IN_VENUE + 1, last = n * LEVELS_IN_VENUE, from = expectedAt(first), to = expectedAt(last);
  const nice = (value) => { const step = 10 ** Math.floor(Math.log10(value) - 1); return Math.round(value / step) * step; };
  const three = (share, level) => starsFor(LAST_BUILT.tenth * more * share * askOf(level))[2];
  return {
    n, levels: [first, last], days: [Math.round(from.day) + 1, Math.round(to.day) + 1], hero: [from.level, to.level], points: [from.points, to.points],
    prices: [0.55, 1.5].map((share) => Math.round(LAST_BUILT.price * more * share)),
    threeStars: [three(0.17, first), three(1, first + 9), three(1.35, last)],
    hour: nice(LAST_BUILT.hour * 1.22 ** (n - LAST_BUILT.n)), cost: nice(LAST_BUILT.cost * 1.3 ** (n - LAST_BUILT.n)),
  };
}
