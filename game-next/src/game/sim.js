// The rules of one level: customers, orders, cooking slots, 保温架, money and 镬气.
// Contract: ./types.js ("sim.js"). PURE LOGIC: no DOM, no three.js, no timers, no
// Math.random, no Date. The same seed with the same sequence of update(dt) and actions
// always gives the same run.
import { BOSS, BOSSES } from './boss.js';

/* ----------------------------------------------------------- rule numbers */

const ARRIVE_SECONDS = 0.8;       // walking up to the counter: the order is known, patience is not running yet
const LEAVE_SECONDS = 1.0;        // walking away: the counter position is still taken
const FIRST_ARRIVAL_AT = 1.0;     // seconds into the level
const PATIENCE_BACK = 0.2;        // share of the maximum given back when one dish of a two-dish order lands

const TIP_RATE = 0.3;             // tip per dish = price x TIP_RATE x patience left x customer type x upgrades ...
const TIP_PERFECT_MUL = 1.3;      // ... x this when the dish left the fire inside the perfect window
const PACKED_SHARE = 0.5;         // of its price for a second portion nobody waits for
const TIP_FEVER_MUL = 2;          // ... x this during 镬气全开

const HEAT_PERFECT_SERVE = 0.16;
const HEAT_SERVE = 0.07;
const HEAT_BURN = -0.3;
const HEAT_LOST = -0.2;

/* ----------------------------------------------------------------- dishes */

function makeDish(recipe, mods) {
  const sorted = [...mods].sort();
  return { recipe, mods: sorted, key: [recipe, ...sorted].join('+') };
}

const copyDish = (dish) => ({ recipe: dish.recipe, mods: [...dish.mods], key: dish.key });

// Base steps (in order, without the skipped ones) and extras of a dish.
function dishParts(dish, data) {
  const recipe = data.RECIPES[dish.recipe];
  const skipped = new Set();
  const extras = [];
  for (const id of dish.mods) {
    const mod = recipe.mods[id];
    if (mod.skip) skipped.add(mod.skip);
    if (mod.add) extras.push(mod.add);
  }
  return { base: recipe.steps.filter((step) => !skipped.has(step)), extras };
}

/**
 * Ingredients of a dish in the order the game suggests them: base steps, then extras.
 * @param {{recipe: string, mods: string[]}} dish
 * @returns {string[]}
 */
export function dishIngredients(dish, data) {
  const { base, extras } = dishParts(dish, data);
  return [...base, ...extras];
}

const modsAllowed = (level, recipeId, data) =>
  Object.keys(data.RECIPES[recipeId].mods).filter((mod) => level.mods.includes(`${recipeId}.${mod}`));

/**
 * Every dish a slot may hold in this level: each enabled recipe with each subset of the
 * mods the level allows for it.
 * @returns {{recipe: string, mods: string[], key: string, station: string, base: string[], extras: string[]}[]}
 */
export function levelVariants(level, data) {
  const variants = [];
  for (const recipeId of level.recipes) {
    const allowed = modsAllowed(level, recipeId, data);
    for (let mask = 0; mask < 1 << allowed.length; mask++) {
      const dish = makeDish(recipeId, allowed.filter((_, i) => mask & (1 << i)));
      const parts = dishParts(dish, data);
      if (parts.base.length) variants.push({ ...dish, station: data.RECIPES[recipeId].station, ...parts });
    }
  }
  return variants;
}

/**
 * All orders in which a variant's ingredients may go in: base steps keep their order,
 * extras fit anywhere after the first base ingredient.
 * @returns {string[][]}
 */
export function variantSequences({ base, extras }) {
  const sequences = [];
  const walk = (sequence, baseIn, extrasLeft) => {
    if (baseIn === base.length && extrasLeft.length === 0) { sequences.push(sequence); return; }
    if (baseIn < base.length) walk([...sequence, base[baseIn]], baseIn + 1, extrasLeft);
    if (baseIn > 0) {
      extrasLeft.forEach((extra, i) => walk([...sequence, extra], baseIn, extrasLeft.filter((_, j) => j !== i)));
    }
  };
  walk([], 0, extras);
  return sequences;
}

// One trie per station type over every allowed ingredient order. A slot's contents are
// always a path from the root: `children` are the ingredients it accepts next, `dish`
// is set where a variant is complete, `leadsTo` holds the keys of the variants that can
// still be reached from here.
function buildTries(stage, variants) {
  const newNode = () => ({ children: new Map(), leadsTo: new Set(), dish: null });
  const roots = Object.fromEntries(stage.stations.map((station) => [station.type, newNode()]));
  for (const variant of variants) {
    if (!roots[variant.station]) continue;
    for (const sequence of variantSequences(variant)) {
      let node = roots[variant.station];
      for (const ingredient of sequence) {
        if (!node.children.has(ingredient)) node.children.set(ingredient, newNode());
        node = node.children.get(ingredient);
        node.leadsTo.add(variant.key);
      }
      // tools/simtest.cjs checks that no two variants of a level share an ingredient
      // list; should content ever break that, the first variant keeps the spot.
      node.dish ??= makeDish(variant.recipe, variant.mods);
    }
  }
  return roots;
}

// The same with 阿嬷 (grandma.js) at the stove: any order will do, so what counts is only what is in already. Nodes are
// shared by everything that holds the same ingredients.
function buildHeaps(stage, variants) {
  const heaps = Object.fromEntries(stage.stations.map(({ type }) => [type, new Map()]));
  const nodeFor = (type, ids) => {
    const key = [...ids].sort().join(' ');
    if (!heaps[type].has(key)) heaps[type].set(key, { children: new Map(), leadsTo: new Set(), dish: null });
    return heaps[type].get(key);
  };
  for (const { type } of stage.stations) nodeFor(type, []);
  for (const variant of variants) {
    if (!heaps[variant.station]) continue;
    const ids = [...variant.base, ...variant.extras], full = (1 << ids.length) - 1;
    for (let mask = 0; mask <= full; mask++) {
      const held = ids.filter((_, i) => mask >> i & 1), node = nodeFor(variant.station, held);
      if (mask) node.leadsTo.add(variant.key);
      ids.forEach((id, i) => { if (!(mask >> i & 1)) node.children.set(id, nodeFor(variant.station, [...held, id])); });
      if (mask === full) node.dish ??= makeDish(variant.recipe, variant.mods);
    }
  }
  return Object.fromEntries(Object.entries(heaps).map(([type, nodes]) => [type, nodes.get('')]));
}

/* -------------------------------------------------------------- utilities */

// Small seeded generator (mulberry32): the only source of randomness in a level.
function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const roundMoney = (rm) => Math.round(rm * 10) / 10;
const roundHeat = (value) => Math.round(value * 100) / 100;

function shuffled(list, random) {
  const cards = [...list];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

// `count` picks from `options` in random order, every option equally often; when that
// does not come out even, the first ones in the list come up once more.
const dealEvenly = (options, count, random) =>
  shuffled(Array.from({ length: count }, (_, i) => options[i % options.length]), random);

// `count` yes/no answers in random order, the share `chance` of them (rounded) yes.
const dealShare = (chance, count, random) =>
  shuffled(Array.from({ length: count }, (_, i) => i < Math.round(chance * count)), random);

// Every dish the level's customers order, in random order: each recipe equally often,
// each extra on its share of the dishes of its recipe.
function dealDishes(level, data, count, random) {
  const recipes = dealEvenly(level.recipes, count, random);
  const dishes = [];
  for (const recipe of level.recipes) {
    const orders = recipes.filter((id) => id === recipe).length;
    const asked = modsAllowed(level, recipe, data).map((mod) => ({ mod, answers: dealShare(level.modChance, orders, random) }));
    for (let i = 0; i < orders; i++) {
      dishes.push(makeDish(recipe, asked.filter(({ answers }) => answers[i]).map(({ mod }) => mod)));
    }
  }
  return shuffled(dishes, random);
}

// Who comes, when, and what they order. Everything random is decided here, before the
// level starts, so the same seed brings the same customers however the player plays.
// The level's odds are DEALT rather than rolled customer by customer: every run of a
// level holds the same customer types, the same dishes and the same number of double
// orders, only who orders what and when differs. That way the takings (and the stars)
// depend on the cooking, not on the luck of the draw.
/**
 * In a level with a lesson the first customer orders what the lesson teaches (the dish or
 * the request on the level's card): the bubbles tell the player to cook it, and that must
 * not be a dish nobody is waiting for. Only the order of the queue changes.
 */
function lessonFirst(queue, level) {
  const taught = level.tutorial && level.intro && (level.intro.dish || level.intro.mod);
  if (!taught) return;
  const [modRecipe, mod] = (level.intro.mod || '').split('.');
  const recipe = level.intro.dish || modRecipe;
  const exact = (dish) => dish.recipe === recipe && (level.intro.dish ? dish.mods.length === 0 : dish.mods.includes(mod));
  const tests = [
    (dishes) => dishes.length === 1 && exact(dishes[0]),
    (dishes) => dishes.length === 1 && dishes[0].recipe === recipe,
    (dishes) => dishes.some(exact),
    (dishes) => dishes.some((dish) => dish.recipe === recipe),
  ];
  for (const fits of tests) {
    const at = queue.findIndex(fits);
    if (at >= 0) { [queue[0], queue[at]] = [queue[at], queue[0]]; return; }
  }
}

function planCustomers(level, data, random) {
  const count = level.customers;
  const doubles = Math.round(level.twoItems * count);
  const pile = dealDishes(level, data, count + doubles, random);

  // Double orders are two different dishes. A level that sells only one dish cannot
  // make them: its orders stay single and the spare dishes are not ordered at all.
  const orders = [];
  while (orders.length < doubles) {
    const first = pile.pop();
    const other = pile.findIndex((dish) => dish.key !== first.key);
    if (other < 0) { pile.push(first); break; }
    orders.push([first, ...pile.splice(other, 1)]);
  }
  while (orders.length < count) orders.push([pile.pop()]);

  const types = dealEvenly(level.types, count, random);
  const queue = shuffled(orders, random);
  lessonFirst(queue, level);
  return queue.map((dishes, i) => ({
    gap: (level.arrive[0] + random() * (level.arrive[1] - level.arrive[0])) * waveMul(level, i, 'gap'),
    hurry: waveMul(level, i, 'patience'),
    type: types[i],
    dishes,
    seatRoll: random(),
  }));
}

// 不打烊 (powers.js ENDLESS): every wave of customers comes faster and waits less, down to a floor.
function waveMul({ endless }, i, what) {
  if (!endless) return 1;
  return Math.max(endless[what + 'Min'], endless[what + 'Mul'] ** Math.floor(i / endless.wave));
}

// Puts regulars into the queue in the place of customers of their type (else of anyone with a
// single dish). They order their favourite as it is; the first two places stay as planned.
function seatRegulars(arrivals, { people, perLevel, among = Infinity }, variantByKey, random) {
  for (const person of shuffled(people, random).slice(0, perLevel)) {
    const free = arrivals.map((_, i) => i).filter((i) => i >= 2 && i < among && arrivals[i].dishes.length === 1 && !arrivals[i].regular);
    const alike = free.filter((i) => arrivals[i].type === person.type);
    const from = alike.length ? alike : free;
    if (!from.length) return;
    const plan = arrivals[from[Math.floor(random() * from.length)]];
    plan.type = person.type;
    plan.dishes = [copyDish(variantByKey.get(person.recipe))];
    plan.regular = person;
  }
}

// The orders of a big guest (boss.js): rounds of cards of dishes. Dealt like those of the others, so that every
// run of a level asks for the same.
function planBoss(level, data, random) {
  const { double = 0, same = false, wishes = false } = BOSSES[level.boss.who].rules, { rounds, cards } = level.boss, a = cards + Math.min(double, cards);
  const pile = dealDishes({ ...level, modChance: wishes ? 0 : level.modChance }, data, same ? rounds : a * rounds, random);
  if (wishes) pile.forEach((dish, i) => { const mods = modsAllowed(level, dish.recipe, data); if (mods.length) pile[i] = makeDish(dish.recipe, [mods[Math.floor(random() * mods.length)]]); });
  return Array.from({ length: rounds }, (_, round) => {
    if (same) return Array.from({ length: cards }, () => [copyDish(pile[round])]);
    const dishes = pile.slice(round * a, (round + 1) * a);
    return Array.from({ length: cards }, (_, card) => {
      const first = dishes.shift();
      if (card >= double) return [first];
      const other = dishes.findIndex((dish) => dish.key !== first.key);      // two different ones on a card, if there are
      return [first, ...dishes.splice(Math.max(0, other), 1)];
    });
  });
}

/* -------------------------------------------------------------------- sim */

const BOSS_COMES = 1.7, BOSS_AGAIN = 0.7, BOSS_GOES = 1.4;       // seconds: walking in, between two rounds, walking out

const CLOSING_SECONDS = 1.2;

// The customers something that comes by brings along: they are not among those the level counts on.
function planGuests(level, data, { guests, type }, random) {
  return dealDishes(level, data, guests, random).map((dish) => ({ gap: 0.6, hurry: 1, type, dishes: [dish], seatRoll: random(), temperRoll: 1, nerve: 0 }));
}

/** `powers` (see types.js Powers): skills, tempers and red packets; null = the plain game. */
export function createSim({ level, stage, data, loadout, seed, powers = null }) {
  const variants = levelVariants(level, data);
  const variantByKey = new Map(variants.map((variant) => [variant.key, variant]));
  const anyOrder = !!powers?.ama, roots = (anyOrder ? buildHeaps : buildTries)(stage, variants);
  const usedIngredients = new Set(variants.filter((v) => roots[v.station]).flatMap((v) => [...v.base, ...v.extras]));
  const arrivals = planCustomers(level, data, seededRandom(seed));
  const moods = seededRandom(seed * 31 + 9);          // whose temper it is, and how much longer or shorter each one waits
  for (const plan of arrivals) { plan.temperRoll = moods(); plan.nerve = moods() * 2 - 1; }
  const happening = powers?.happening ? { ...powers.happening, after: Math.max(2, Math.round(arrivals.length * powers.happening.at)) } : null;
  if (happening?.guests) happening.plans = planGuests(level, data, happening, seededRandom(seed * 61 + 23));
  if (powers?.regulars) seatRegulars(arrivals, powers.regulars, variantByKey, seededRandom(seed * 17 + 5));
  // 榴莲王: one more guest somewhere in the middle, whom the level does not count on; he pays so many times
  if (loadout.lavish > 1 && !level.endless && arrivals.length > 3) {
    const dice = seededRandom(seed * 67 + 29), [plan] = planGuests(level, data, { guests: 1, type: 'tourist' }, dice);
    arrivals.splice(2 + Math.floor(dice() * (arrivals.length - 3)), 0, { ...plan, gap: 1.5, lavish: loadout.lavish });
  }
  let closing = 0;                  // seconds since 不打烊 was lost
  const boss = level.boss ? { ...BOSS, ...BOSSES[level.boss.who].rules, orders: planBoss(level, data, seededRandom(seed * 53 + 17)), timer: 0, eaten: 0, changed: false, since: 0 } : null;
  if (boss) boss.seconds = level.boss.seconds * loadout.patienceMul;
  const seatsInUse = Math.min(level.maxWaiting, stage.counterSlots);

  const state = {
    phase: 'running',
    time: 0,
    money: 0,
    goal: [...level.stars],
    customersTotal: level.customers + (level.boss ? 1 : 0) + (arrivals.some(({ lavish }) => lavish) ? 1 : 0),
    customersDone: 0,
    served: 0,
    lost: 0,
    heat: 0,
    perfectMul: loadout.perfectMul ?? 1,      // how much longer 「刚刚好」 lasts (火神)
    rescues: loadout.rescue ?? 0,             // burnt dishes that still come back by themselves (凤凰)
    calm: { spare: loadout.calm ?? 0, left: 0 },      // seconds in which nothing burns, from when the first dish would have (镬气大师); left: of those that run
    fever: 0,
    combo: 0,
    customers: new Array(stage.counterSlots).fill(null),
    slots: [],
    touched: null,         // the station an ingredient went into last
    holds: new Array(loadout.holds).fill(null),
    // noActions is not in types.js: the tutorial sets it while its next bubble is still to
    // come, so that nothing the player does then can get ahead of the guided steps.
    flags: { noPatience: false, noBurn: false, noSpawn: false, noActions: false },
    // null in the plain game. on: seconds left of a running skill; uses: how often each can still be used
    skills: powers ? {
      // of a passive one (powers.js: 帮手) the portions it still does by itself
      uses: Object.fromEntries(Object.entries(powers.skills).map(([id, skill]) => [id, skill.passive ? skill.uses * skill.value : skill.uses])),
      on: { freeze: 0, boost: 0, double: 0 },
    } : null,
    // the big guest: phase null until the others are gone, then 'comes', 'here' and at the end 'glad' or 'gone'; left: how content he is;
    // round: 0 .. rounds - 1; stake: RM his leaving would cost now; taken: RM it did cost
    boss: boss ? { ...level.boss, phase: null, left: BOSS.start, round: 0, stake: 0, taken: 0, greeted: false } : null,
    happening: null,       // what comes by (happenings.js) while it lasts: { id, left, total }
    anyOrder,
    mate: powers?.mate ? { left: powers.mate.portions } : null,      // the portions 阿弟 (staff.js MATE) still does by himself
    packets: [],           // red packets on the counter: { uid, pos, gift, left }
  };
  // Packets have dice of their own, so that they do not change who comes and what is ordered.
  const packetDice = seededRandom(seed * 31 + 7);
  const twiceDice = seededRandom(seed * 47 + 11);
  let helperRest = 0;         // seconds until 帮手 or the mate begins another portion
  const openWaits = new Map(); // how long an order was seen that nobody has begun: { item: seconds }
  let packetsLeft = powers?.packet?.perLevel ?? 0;
  let packetsMissed = 0;      // customers in a row who could have left one and did not
  const isOn = (skill) => state.skills !== null && state.skills.on[skill] > 0;
  const turned = (skill) => powers?.skills[skill]?.turns ?? {};       // what its levels 20, 40, 60 and 80 added (powers.js)
  let held = 0;               // seconds in which nobody loses patience, after 凉茶
  const times = (what) => (state.happening && happening[what]) || 1;      // what comes by changes this, so many times
  for (const station of stage.stations) {
    const count = loadout.slots[station.type] ?? station.base;
    for (let index = 0; index < count; index++) {
      state.slots.push({
        id: station.type + index, station: station.type, index, state: 'empty',
        contents: [], pending: [], addT: 1, cookT: 0, doneT: 0, perfect: false,
        match: null, next: [...roots[station.type].children.keys()], dish: null, cleanT: 0, twice: false,
      });
    }
  }

  // Bookkeeping per counter position that is not part of the public Customer:
  // { timer: seconds in the current state, patienceMax, bill, tips }.
  const seats = new Array(stage.counterSlots).fill(null);
  const events = [];
  let arrived = 0;
  let nextArrivalAt = FIRST_ARRIVAL_AT;
  let perfects = 0;
  let burnt = 0;
  let bestCombo = 0;
  const dishes = {};             // served, per recipe

  const emit = (type, fields) => { events.push({ type, ...fields }); };

  // Every refused action is also an event, so the stage and the HUD can react to it.
  function refuse(kind, id, reason, extra) {
    emit('reject', { kind, id, reason, ...extra });
    return { ok: false, reason, ...extra };
  }

  /* ------------------------------------------------------------- 镬气 */

  function addHeat(delta) {
    if (state.fever > 0) return;   // the meter is spent by the fever itself
    const value = Math.min(1, Math.max(0, roundHeat(state.heat + (delta > 0 && isOn('boost') ? delta * (turned('boost').heat ?? 1) : delta))));
    if (value === state.heat) return;
    emit('heat', { value, delta: roundHeat(value - state.heat) });
    state.heat = value;
    if (value === 1) {
      state.fever = loadout.feverTime;
      emit('feverStart', {});
    }
  }

  function tickFever(dt) {
    if (state.fever === 0) return;
    state.fever = Math.max(0, state.fever - dt);
    if (state.fever > 0) return;
    emit('feverEnd', {});
    emit('heat', { value: 0, delta: -state.heat });
    state.heat = 0;
  }

  /* -------------------------------------------------------- customers */

  function tickArrivals() {
    if (arrived === arrivals.length || state.flags.noSpawn || isOn('freeze') || state.time < nextArrivalAt) return;
    const free = [];
    for (let pos = 0; pos < seatsInUse; pos++) if (!state.customers[pos]) free.push(pos);
    if (free.length === 0) return;   // the queue is full: this customer comes as soon as someone leaves

    const plan = arrivals[arrived++];
    const pos = free[Math.floor(plan.seatRoll * free.length)];
    const customer = {
      uid: arrived, type: plan.type, pos, state: 'arriving', angry: false, patience: 1,
      items: plan.dishes.map((dish) => ({ ...copyDish(dish), served: false })),
      paid: 0,
      temper: plan.regular ? null : temperOf(plan.type, plan.temperRoll),
      regular: plan.regular ?? null,             // { id, hearts, seed } of someone who comes often
      secret: plan.regular?.secret ?? false,     // he only says 老样子: the order is not shown
      greeted: false,
      ...(plan.lavish && { lavish: plan.lavish }),      // he pays so many times (榴莲王)
    };
    state.customers[pos] = customer;
    seats[pos] = {
      timer: 0, bill: 0, tips: 0,
      patienceMax: level.patience * plan.hurry * data.CUSTOMER_TYPES[plan.type].patience * loadout.patienceMul
        * (powers?.tempers[customer.temper]?.patienceMul ?? 1) * (1 + (powers?.nerve ?? 0) * plan.nerve),
    };
    if (arrived < arrivals.length) nextArrivalAt = state.time + arrivals[arrived].gap;
    if (level.endless && arrived > 1 && arrived % level.endless.wave === 1) emit('wave', { number: Math.floor(arrived / level.endless.wave) + 1 });
    emit('customerArrive', { customer: { ...customer, items: customer.items.map((item) => ({ ...item, mods: [...item.mods] })) } });
  }

  // The tempers begin once the level is far enough (powers.js TEMPERS); null = an ordinary customer.
  function temperOf(type, roll) {
    let from = 0;
    for (const [id, share] of Object.entries(data.CUSTOMER_TYPES[type].tempers ?? {})) {
      if (powers?.tempers[id] && roll >= from && roll < from + share) return id;
      from += share;
    }
    return null;
  }

  function losePatience(customer, seat, seconds) {
    if (customer.boss) return;                 // he has a bar of his own
    if (state.flags.noPatience || isOn('freeze') || held > 0) return;
    customer.patience -= seconds * times('patience') / seat.patienceMax;
    if (customer.secret && customer.patience < powers.regulars.tellAt) reveal(customer);
    if (customer.patience > 0) return;
    customer.patience = 0;
    customer.angry = true;
    customer.state = 'leaving';
    seat.timer = 0;
    state.lost++;
    state.customersDone++;
    emit('customerLost', { uid: customer.uid, pos: customer.pos });
    addHeat(HEAT_LOST);
  }

  // A regular says what he wants after all.
  function reveal(customer) {
    customer.secret = false;
    emit('revealed', { uid: customer.uid, pos: customer.pos });
  }

  function tickCustomers(dt) {
    for (let pos = 0; pos < state.customers.length; pos++) {
      const customer = state.customers[pos];
      if (!customer) continue;
      const seat = seats[pos];
      seat.timer += dt;
      if (customer.state === 'arriving') {
        if (seat.timer < ARRIVE_SECONDS) continue;
        customer.state = 'waiting';
        losePatience(customer, seat, seat.timer - ARRIVE_SECONDS);
        seat.timer = 0;
      } else if (customer.state === 'waiting') {
        losePatience(customer, seat, dt);
      } else if (seat.timer >= LEAVE_SECONDS) {
        state.customers[pos] = null;
        seats[pos] = null;
        emit('customerGone', { uid: customer.uid, pos });
      }
    }
  }

  /* ------------------------------------------------------- the big guest */

  const guestIn = () => state.boss?.phase === 'here';
  const hisCards = () => state.customers.filter((customer) => customer?.boss && customer.state !== 'leaving');

  // What his order of this round is worth: that is what his leaving costs.
  function weigh() { state.boss.stake = roundMoney(boss.orders[state.boss.round].flat().reduce((sum, dish) => sum + dishPrice(dish), 0) * (boss.loss ?? 1)); }

  // One round of his order: a card on every place of the counter, all of them his.
  function seatRound() {
    const { who, round, left } = state.boss;
    boss.orders[round].forEach((dishes, pos) => {
      const customer = {
        uid: arrivals.length + 1 + round * level.boss.cards + pos, type: level.types[0], boss: who, pos, state: 'arriving', angry: false, patience: left,
        items: dishes.map((dish) => ({ ...copyDish(dish), served: false })), paid: 0, temper: null, regular: null, secret: false, greeted: false,
      };
      state.customers[pos] = customer;
      seats[pos] = { timer: 0, bill: 0, tips: 0, patienceMax: boss.seconds };
      emit('customerArrive', { customer: { ...customer, items: customer.items.map((item) => ({ ...item, mods: [...item.mods] })) } });
    });
    Object.assign(boss, { eaten: 0, changed: false, since: 0 });
    weigh();
  }

  // How content he is, up or down. Empty: he leaves, and what he ordered this time is taken off the money of the level.
  function please(share) {
    const guest = state.boss;
    guest.left = Math.min(1, guest.left + share);
    if (guest.left <= 0) { guest.left = 0; bossLeaves(); return; }
    for (const customer of hisCards()) customer.patience = guest.left;
  }

  function bossLeaves() {
    const guest = state.boss;
    guest.taken = Math.min(state.money, guest.stake);
    state.money = roundMoney(state.money - guest.taken);
    guest.phase = 'gone';
    boss.timer = BOSS_GOES;
    for (const customer of hisCards()) { customer.patience = 0; customer.angry = true; customer.state = 'leaving'; seats[customer.pos].timer = 0; }
    state.lost++;
    state.customersDone++;
    emit('bossLeft', { who: guest.who, taken: guest.taken });
    addHeat(HEAT_LOST);
  }

  // Once in every round he wants something else instead of a dish that nobody has begun.
  function changeMind() {
    const { uncovered } = planKitchen(), customer = hisCards().reverse().find(({ items }) => items.some((item) => !item.served && uncovered.has(item)));
    const item = customer?.items.find((one) => !one.served && uncovered.has(one)), others = level.recipes.filter((recipe) => recipe !== item?.recipe);
    if (!item || !others.length) return;
    Object.assign(item, makeDish(others[(state.boss.round + customer.uid) % others.length], []));
    Object.assign(boss.orders[state.boss.round][customer.pos][customer.items.indexOf(item)], copyDish(item));
    weigh();
    emit('bossChange', { uid: customer.uid, pos: customer.pos });
  }

  function tickBoss(dt) {
    const guest = state.boss;
    if (!guest || (guest.phase === null && (arrived < arrivals.length || state.customers.some(Boolean)))) return;
    boss.timer = Math.max(0, boss.timer - dt);
    if (guest.phase === null) {
      guest.phase = 'comes';
      boss.timer = BOSS_COMES;
      emit('bossCome', { who: guest.who, big: guest.big, rounds: guest.rounds });
    } else if (guest.phase === 'comes') {
      if (boss.timer > 0) return;
      guest.phase = 'here';
      seatRound();
    } else if (guest.phase === 'here') {
      const cards = hisCards();
      if (!cards.length) {               // everything of this round is on the table
        if (state.customers.some(Boolean) || boss.timer > 0) return;
        guest.round++;
        seatRound();
        emit('bossRound', { round: guest.round, rounds: guest.rounds });
        return;
      }
      if (state.flags.noPatience || isOn('freeze') || cards.some((customer) => customer.state === 'arriving')) return;
      boss.since += dt;
      if (boss.changes && !boss.changed && boss.since >= boss.changes) { boss.changed = true; changeMind(); }
      please(-dt * (boss.together && boss.eaten ? boss.together : 1) / (boss.seconds * boss.faster ** guest.round));
    }
  }

  // He has got a card's last dish: is that the round, and was it the last one?
  function bossServed() {
    const guest = state.boss;
    if (hisCards().length) return;
    if (guest.round + 1 < guest.rounds) { boss.timer = BOSS_AGAIN; return; }
    guest.phase = 'glad';
    boss.timer = BOSS_GOES;
    state.served++;
    state.customersDone++;
    emit('bossGlad', { who: guest.who, left: guest.left });
  }

  // Unserved order items of everyone at the counter or walking up, most urgent first.
  function openItems() {
    const present = state.customers.filter((customer) => customer && customer.state !== 'leaving');
    present.sort((a, b) => a.patience - b.patience || a.uid - b.uid);
    return present.flatMap((customer) => customer.items.filter((item) => !item.served));
  }

  // Does he take this dish now? kept: it stood on the shelf.
  const nextCard = () => hisCards().sort((a, b) => a.pos - b.pos).find(({ items }) => items.some((item) => !item.served));
  const takes = (customer, kept = false) => !customer.boss || !((boss.fresh && kept) || (boss.steps && nextCard() !== customer));

  // The waiting customer who gets a dish: ordered exactly this, least patience left.
  function findTaker(key, kept = false) {
    let taker = null;
    for (const customer of state.customers) {
      if (!customer || customer.state !== 'waiting' || !takes(customer, kept)) continue;
      const index = customer.items.findIndex((item) => !item.served && item.key === key);
      if (index < 0) continue;
      const sooner = !taker || customer.patience < taker.customer.patience
        || (customer.patience === taker.customer.patience && customer.uid < taker.customer.uid);
      if (sooner) taker = { customer, index };
    }
    return taker;
  }

  const stationOf = (dish) => data.STATIONS[data.RECIPES[dish.recipe].station];

  // 龙王: the dearest dish of the level sells for more
  const costOf = (id) => data.RECIPES[id].price + (loadout.priceAdd[id] || 0);
  const dearest = (loadout.bestMul ?? 1) > 1 ? level.recipes.reduce((top, id) => (costOf(id) > costOf(top) ? id : top)) : null;

  function dishPrice(dish) {
    const recipe = data.RECIPES[dish.recipe];
    const modsPrice = dish.mods.reduce((sum, mod) => sum + (recipe.mods[mod].price || 0), 0);
    return roundMoney((recipe.price + (loadout.priceAdd[dish.recipe] || 0) + modsPrice) * (loadout.priceMul ?? 1) * (powers?.ama?.earn ?? 1) * (dish.recipe === dearest ? loadout.bestMul : 1));
  }

  function serve({ customer, index }, dish, perfect, from) {
    const seat = seats[customer.pos];
    const price = dishPrice(dish);
    const mul = isOn('double') ? 2 : 1;
    seat.bill += price * mul * (customer.lavish ?? 1) * times('price') * (perfect ? times('perfect') : 1);
    seat.tips += price * TIP_RATE * customer.patience * (customer.boss ? boss.tip : data.CUSTOMER_TYPES[customer.type].tip) * loadout.tipMul
      * (perfect ? TIP_PERFECT_MUL : 1) * (state.fever > 0 ? TIP_FEVER_MUL * (loadout.feverTip ?? 1) : 1) * (mul > 1 ? turned('double').tip ?? mul : mul) * times('tip') * tipByTemper(customer, dish, perfect);
    customer.items[index].served = true;
    dishes[dish.recipe] = (dishes[dish.recipe] ?? 0) + 1;
    emit('itemServed', { uid: customer.uid, pos: customer.pos, index, dish: copyDish(dish), perfect, from });

    // A dish from a station that does not cook has no moment to get right: it neither
    // counts as a perfect serve nor breaks a run of them.
    if (perfect) {
      perfects++;
      state.combo++;
      bestCombo = Math.max(bestCombo, state.combo);
    } else if (stationOf(dish).heat) {
      state.combo = 0;
    }

    if (customer.items.every((item) => item.served)) {
      const tip = roundMoney(seat.tips);
      const amount = roundMoney(seat.bill + tip);
      customer.paid = amount;
      customer.state = 'leaving';
      seat.timer = 0;
      if (!customer.boss) { state.served++; state.customersDone++; }
      state.money = roundMoney(state.money + amount);
      emit('customerPaid', { uid: customer.uid, pos: customer.pos, amount, tip, ...(customer.boss && { boss: customer.boss }) });
      if (customer.regular) emit('regularServed', { uid: customer.uid, pos: customer.pos, id: customer.regular.id, remembered: customer.secret });
      if (!customer.boss) leavePacket(customer, seat.bill, perfect);
    } else if (!customer.boss) {
      customer.patience = Math.min(1, customer.patience + PATIENCE_BACK);
    }
    if (customer.boss) {
      boss.eaten++;
      // a dish that is not cooked has no moment to get right: it counts between the two
      please(perfect ? boss.perfect : stationOf(dish).heat ? boss.plain : (Math.max(0, boss.plain) + boss.perfect) / 2);
      if (guestIn()) bossServed();
    }
    addHeat((perfect ? HEAT_PERFECT_SERVE : HEAT_SERVE) * (loadout.heatMul ?? 1) * times('heat'));
  }

  // A customer in a hurry pays well for not being kept waiting. A picky one tips for the right
  // moment only; a dish that is not cooked has no such moment.
  function tipByTemper(customer, dish, perfect) {
    const { quickTipMul, quickPatience, perfectTipMul } = powers?.tempers[customer.temper] ?? {};
    if (quickTipMul) return customer.patience >= quickPatience ? quickTipMul : 1;
    if (!perfectTipMul || !stationOf(dish).heat) return 1;
    return perfect ? perfectTipMul : 0;
  }

  /* ------------------------------------------------------- red packets */

  // A customer who was served in good time may leave a red packet on the counter. A regular
  // whose 老样子 was remembered always does, and it holds more.
  function leavePacket(customer, bill, perfect) {
    const rules = powers?.packet;
    if (rules && customer.secret) {
      const gift = fillPacket(rules, bill);
      if (gift.count) gift.count *= powers.regulars.packetTimes;
      if (gift.amount) gift.amount *= powers.regulars.packetTimes;
      putPacket(customer, gift, rules);
      return;
    }
    if (!rules) return;
    if (packetsLeft <= 0 || customer.patience < rules.minPatience) return;
    const due = packetsMissed + 1 >= rules.every || (rules.firstSure && packetsLeft === rules.perLevel);
    if (!due && packetDice() >= rules.chance + (perfect ? rules.perfectBonus : 0)) { packetsMissed++; return; }
    packetsMissed = 0;
    packetsLeft--;
    putPacket(customer, fillPacket(rules, bill), rules);
  }

  function putPacket(customer, gift, rules) {
    const packet = { uid: customer.uid, pos: customer.pos, gift, left: rules.seconds };
    state.packets.push(packet);
    emit('packet', { uid: packet.uid, pos: packet.pos });
  }

  function fillPacket(rules, bill) {
    const options = [
      ['use', Object.keys(powers.skills).length ? rules.inside.use : 0],
      ['shards', rules.shardSkills.length ? rules.inside.shards : 0],
      ['money', rules.inside.money],
    ];
    const pick = (list) => list[Math.floor(packetDice() * list.length)];
    let at = packetDice() * options.reduce((sum, [, weight]) => sum + weight, 0);
    const [kind] = options.find(([, weight]) => { at -= weight; return at < 0; }) ?? options[options.length - 1];
    if (kind === 'use') return { kind, skill: pick(Object.keys(powers.skills)), count: 1 };
    if (kind === 'shards') return { kind, skill: pick(rules.shardSkills), count: pick(rules.shards) };
    return { kind, amount: Math.max(1, Math.round(bill * rules.billShare)) };
  }

  function takePacket(packet) {
    state.packets.splice(state.packets.indexOf(packet), 1);
    const gift = packet.gift.kind === 'money' && isOn('double') ? { ...packet.gift, amount: packet.gift.amount * 2 } : packet.gift;
    if (gift.kind === 'use') state.skills.uses[gift.skill] += gift.count * (powers.skills[gift.skill].passive ? powers.skills[gift.skill].value : 1);
    if (gift.kind === 'money') state.money = roundMoney(state.money + gift.amount);
    emit('packetTaken', { uid: packet.uid, pos: packet.pos, gift });
  }

  function tickPackets(dt) {
    for (const packet of [...state.packets]) {
      if (isOn('freeze') || state.flags.keepPackets) continue;
      packet.left -= dt;
      if (packet.left > 0) continue;
      state.packets.splice(state.packets.indexOf(packet), 1);
      emit('packetGone', { uid: packet.uid, pos: packet.pos });
    }
  }

  /* -------------------------------------------------- what comes by */

  function tickHappening(dt) {
    if (!happening || isOn('freeze')) return;
    if (state.happening) {
      state.happening.left = Math.max(0, state.happening.left - dt);
      if (state.happening.left > 0) return;
      emit('happeningEnd', { id: happening.id });
      state.happening = null;
    } else if (!happening.over && arrived >= happening.after && state.customers.some((customer) => customer?.state === 'waiting')) {
      happening.over = true;
      state.happening = { id: happening.id, left: happening.seconds, total: happening.seconds };
      emit('happening', { id: happening.id });
      if (happening.calm) for (const customer of state.customers) if (customer?.state === 'waiting') customer.patience = Math.min(1, customer.patience + happening.calm);
      if (happening.plans) {
        arrivals.splice(arrived, 0, ...happening.plans);
        state.customersTotal += happening.plans.length;
        nextArrivalAt = Math.min(nextArrivalAt, state.time + 1.2);       // the bus has to stop first
      }
    }
  }

  /* ------------------------------------------------------------- skills */

  function tickSkills(dt) {
    if (!state.skills) return;
    held = Math.max(0, held - dt);
    if (isOn('freeze') && turned('freeze').calm) for (const customer of state.customers) if (customer?.state === 'waiting' && !customer.boss) customer.patience = Math.min(1, customer.patience + turned('freeze').calm * dt);
    for (const id of Object.keys(state.skills.on)) {
      if (state.skills.on[id] === 0) continue;
      state.skills.on[id] = Math.max(0, state.skills.on[id] - dt);
      if (state.skills.on[id] === 0) emit('skillEnd', { id });
    }
    if (state.flags.noActions || state.flags.noHelp) return;
    const mate = state.mate?.left > 0;                  // first he, then the skill
    if (!mate && !(state.skills.uses.helper > 0)) return;
    const { wait, every } = mate ? powers.mate : powers.skills.helper.passive;
    helperRest = Math.max(0, helperRest - dt);
    if (!helpOnce(dt, wait, mate)) return;
    if (mate) state.mate.left--; else state.skills.uses.helper--;
    helperRest = every;
  }

  // 帮手 (or 阿弟: `mate`), by himself: takes an empty station and puts an order on the fire that nobody has begun for a while,
  // the most urgent one there is a station for. What the player has begun is left alone. False when he did nothing.
  function helpOnce(dt, wait, mate) {
    const { items, uncovered } = planKitchen();
    for (const item of openWaits.keys()) if (!uncovered.has(item)) openWaits.delete(item);
    // 老样子 that was not told yet is the player's to remember
    for (const customer of state.customers) if (customer?.secret) for (const item of customer.items) uncovered.delete(item);
    for (const item of uncovered) openWaits.set(item, (openWaits.get(item) ?? 0) + dt);
    if (helperRest > 0) return false;
    for (const item of items) {
      if (!uncovered.has(item) || openWaits.get(item) < wait) continue;
      const { station } = variantByKey.get(item.key), { heat } = data.STATIONS[station];
      const slot = state.slots.find((s) => s.state === 'empty' && s.station === station);
      if (!slot || (!heat && !findOutlet(item.key))) continue;
      const steps = stepsToward(slot, item.key);
      if (!steps.length) continue;
      slot.helped = mate ? 'mate' : true;
      for (const id of steps) {
        if (slot.state === 'building' && !isSettled(slot)) slot.pending.push(id);
        else enter(slot, id);
      }
      refresh(slot);
      emit('helped', { slotId: slot.id, mate });
      slot.dish = slot.match;
      refresh(slot);
      if (isSettled(slot)) fire(slot);
      return true;
    }
    return false;
  }

  /** Why a skill cannot be used now, or null. */
  function skillBlock(id) {
    if (powers.skills[id].passive) return 'by-itself';
    if (!(state.skills.uses[id] > 0)) return 'none-left';
    if (state.skills.on[id] > 0) return 'running';
    if (id === 'tea' && !state.customers.some((c) => c && c.state === 'waiting' && c.patience < 0.95)) return 'not-needed';
    return null;
  }

  function useSkill(id) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (!state.skills || !powers.skills[id]) return { ok: false, reason: 'unknown' };
    if (state.flags.noActions) return refuse('skill', id, 'locked');
    const block = skillBlock(id);
    if (block) return refuse('skill', id, block);
    const { value } = powers.skills[id];
    state.skills.uses[id]--;
    if (id === 'tea') {
      for (const customer of state.customers) {
        if (customer && customer.state === 'waiting' && !customer.boss) customer.patience = Math.min(1, customer.patience + value);
      }
      if (guestIn()) please(value);
      held = turned('tea').hold ?? 0;
    } else {
      state.skills.on[id] = value;
    }
    emit('skill', { id, value });
    return { ok: true, action: 'skill' };
  }

  /** The 头家 calls out to a waiting customer: once each, he waits a little longer (and a regular tells his order). */
  function greet(pos) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    const customer = state.customers[pos];
    if (!powers?.greet || !customer || customer.state !== 'waiting') return { ok: false, reason: 'nobody' };
    if (state.flags.noActions) return refuse('customer', pos, 'locked');
    if (customer.boss ? state.boss.greeted : customer.greeted) return refuse('customer', pos, 'greeted');
    if (customer.boss) {
      state.boss.greeted = true;
      please(powers.greet);
      emit('greet', { uid: customer.uid, pos, customerType: customer.type, boss: customer.boss });
      return { ok: true, action: 'greet' };
    }
    customer.greeted = true;
    customer.patience = Math.min(1, customer.patience + powers.greet);
    emit('greet', { uid: customer.uid, pos, customerType: customer.type });
    if (customer.secret) reveal(customer);
    return { ok: true, action: 'greet' };
  }

  function tapPacket(uid) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (state.flags.noActions) return refuse('packet', uid, 'locked');
    const packet = state.packets.find((entry) => entry.uid === uid);
    if (!packet) return { ok: false, reason: 'gone' };
    takePacket(packet);
    return { ok: true, action: 'packet' };
  }

  /* ------------------------------------------------------------ slots */

  const slotById = (id) => state.slots.find((slot) => slot.id === id);
  const isOpen = (slot) => (slot.state === 'empty' || slot.state === 'building') && !slot.dish;
  const isSettled = (slot) => slot.addT >= 1 && slot.pending.length === 0;

  // Trie node for what the slot holds once its queued taps have landed.
  function nodeOf(slot) {
    let node = roots[slot.station];
    for (const ingredient of slot.contents) node = node.children.get(ingredient);
    for (const ingredient of slot.pending) node = node.children.get(ingredient);
    return node;
  }

  // `match` and `next` describe the slot including queued taps, and go blank once the
  // dish is committed: from then on the slot takes no more ingredients.
  function refresh(slot) {
    const open = isOpen(slot);
    const node = open ? nodeOf(slot) : null;
    slot.match = open && node.dish ? copyDish(node.dish) : null;
    slot.next = open ? [...node.children.keys()] : [];
  }

  function reset(slot, toState) {
    Object.assign(slot, { state: toState, contents: [], pending: [], addT: 1, cookT: 0, doneT: 0, perfect: false, dish: null, cleanT: 0, twice: false, helped: false });
    refresh(slot);
  }

  function enter(slot, ingredient) {
    slot.state = 'building';
    slot.contents.push(ingredient);
    slot.addT = 0;
    emit('add', { slotId: slot.id, ingredient, index: slot.contents.length - 1 });
  }

  // A committed dish whose last ingredient has settled: heat stations start cooking,
  // cold stations hand the dish out at once.
  function fire(slot) {
    if (data.STATIONS[slot.station].heat) {
      slot.state = 'cooking';
      slot.cookT = 0;
      emit('cookStart', { slotId: slot.id, dish: copyDish(slot.dish) });
    } else if (!sendOut(slot, slot.dish, false)) {
      // whoever wanted it left while the ingredients were settling: keep the build
      slot.dish = null;
      refresh(slot);
      emit('reject', { kind: 'slot', id: slot.id, reason: 'no-taker' });
    }
  }

  // Where a finished dish can go: a waiting customer, else a free 保温架 place.
  function findOutlet(key) {
    const taker = findTaker(key);
    if (taker) return { taker };
    const hold = state.holds.indexOf(null);
    return hold >= 0 ? { hold } : null;
  }

  const outletResult = (outlet) => (outlet.taker
    ? { ok: true, action: 'serve', uid: outlet.taker.customer.uid }
    : { ok: true, action: 'hold', hold: outlet.hold });

  function sendOut(slot, dish, perfect) {
    const outlet = findOutlet(dish.key);
    if (!outlet) return null;
    if (outlet.taker) {
      serve(outlet.taker, dish, perfect, slot.id);
    } else {
      state.holds[outlet.hold] = { ...copyDish(dish), perfect };
      emit('toHold', { slotId: slot.id, hold: outlet.hold, dish: copyDish(dish) });
    }
    const { twice } = slot;
    reset(slot, 'empty');
    if (twice) secondPortion(slot, dish, perfect);
    return outletResult(outlet);
  }

  // A strong 头家 now and then gets two portions out of one go. The other one goes to whoever waits
  // for the same dish; when nobody does, it is packed and sold for half the price.
  function secondPortion(slot, dish, perfect) {
    const taker = findTaker(dish.key);
    if (taker) {
      emit('twice', { slotId: slot.id, dish: copyDish(dish), uid: taker.customer.uid });
      serve(taker, dish, perfect, slot.id);
      return;
    }
    const amount = roundMoney(dishPrice(dish) * PACKED_SHARE);
    state.money = roundMoney(state.money + amount);
    emit('twice', { slotId: slot.id, dish: copyDish(dish), amount });
  }

  function trash(slot) {
    emit('trash', { slotId: slot.id });
    reset(slot, data.STATIONS[slot.station].cleanTime > 0 ? 'cleaning' : 'empty');
    return { ok: true, action: 'trash' };
  }

  const cookSeconds = (dish) => data.RECIPES[dish.recipe].cook * loadout.cookMul;
  const burnSeconds = (slot) => data.STATIONS[slot.station].doneWindow * loadout.doneWindowMul;
  const secondsToBurn = (slot) => (1 - slot.doneT) * burnSeconds(slot);

  // Moves a 0..1 progress field forward by up to `seconds` of a phase that lasts
  // `duration`; returns the seconds left over, so a frame that crosses a phase boundary
  // carries the rest into the next phase and timings do not depend on the frame rate.
  function advance(slot, field, duration, seconds) {
    const needed = (1 - slot[field]) * duration;
    if (seconds >= needed) { slot[field] = 1; return seconds - needed; }
    slot[field] += seconds / duration;
    return 0;
  }

  function tickSlot(slot, dt) {
    const station = data.STATIONS[slot.station];
    let left = dt;
    while (left > 0) {
      if (slot.state === 'building' && slot.addT < 1) {
        left = advance(slot, 'addT', station.addTime, left);
        if (slot.addT < 1) break;
        if (slot.pending.length) enter(slot, slot.pending.shift());
        else if (slot.dish) fire(slot);
      } else if (slot.state === 'cooking') {
        left = advance(slot, 'cookT', cookSeconds(slot.dish), left);
        if (slot.cookT < 1) break;
        slot.state = 'done';
        slot.perfect = true;
        slot.twice = loadout.twice > 0 && twiceDice() < loadout.twice;
        emit('cookDone', { slotId: slot.id, dish: copyDish(slot.dish), twice: slot.twice });
      } else if (slot.state === 'done' && station.heat && state.fever === 0 && !(state.calm.left > 0) && !state.flags.noBurn && !isOn('freeze') && !(slot.helped === true && turned('helper').safe)) {
        const window = burnSeconds(slot);
        left = advance(slot, 'doneT', window, left);
        slot.perfect = slot.doneT < 1 && slot.doneT * window <= station.perfectWindow * state.perfectMul;
        if (slot.doneT < 1) break;
        if (state.calm.spare > 0) {
          Object.assign(state.calm, { spare: 0, left: state.calm.spare });
          slot.doneT = 0.9;
          emit('calm', { slotId: slot.id, seconds: state.calm.left });
          break;
        }
        if (state.rescues > 0) {
          state.rescues--;
          Object.assign(slot, { doneT: 0, perfect: true });
          emit('rescue', { slotId: slot.id });
          continue;
        }
        slot.state = 'burnt';
        slot.dish = null;
        burnt++;
        emit('burn', { slotId: slot.id });
        if (guestIn() && hisCards().length) please(-boss.burnt);
        addHeat(HEAT_BURN);
      } else if (slot.state === 'cleaning') {
        left = advance(slot, 'cleanT', station.cleanTime, left);
        if (slot.cleanT < 1) break;
        reset(slot, 'empty');
      } else {
        break;
      }
    }
    // 猛火: while it runs, whatever is done is done just right
    if (slot.state === 'done' && isOn('boost')) slot.perfect = true;
  }

  /* --------------------------------------------- orders versus the kitchen */

  // Matches what is wanted with what is on its way. Orders are taken most urgent first;
  // each claims a kept dish, else a committed one, else the open slot that is furthest
  // along and can still become that dish. Returns
  //   items      open order items, most urgent first
  //   builds     item -> the open slot being built for it
  //   targets    that slot -> the item
  //   uncovered  items nothing is on its way for
  function planKitchen() {
    const items = openItems();
    const claimed = new Set();
    const builds = new Map();
    const targets = new Map();
    const uncovered = new Set();
    for (const item of items) {
      const hold = guestIn() && boss.fresh ? -1 : state.holds.findIndex((held, i) => held && held.key === item.key && !claimed.has(i));
      if (hold >= 0) { claimed.add(hold); continue; }
      const committed = state.slots.find((slot) => slot.dish && slot.dish.key === item.key && !claimed.has(slot));
      if (committed) { claimed.add(committed); continue; }

      let best = null;
      let bestLength = 0;
      for (const slot of state.slots) {
        if (slot.state !== 'building' || !isOpen(slot) || claimed.has(slot)) continue;
        const length = slot.contents.length + slot.pending.length;
        if (length > bestLength && nodeOf(slot).leadsTo.has(item.key)) { best = slot; bestLength = length; }
      }
      if (best) {
        claimed.add(best);
        builds.set(item, best);
        targets.set(best, item);
      } else {
        uncovered.add(item);
      }
    }
    return { items, builds, targets, uncovered };
  }

  // The slot a tapped ingredient goes to. Best first: a slot whose order needs it, an
  // empty slot when it starts a dish somebody is waiting for, any other slot under way,
  // an empty slot. Ties go to the slot that is furthest along, then the lower index.
  function routeIngredient(ingredient) {
    const { targets, uncovered } = planKitchen();
    const startsOrder = (stationType) => [...uncovered].some((item) => {
      const variant = variantByKey.get(item.key);
      return variant.station === stationType && (anyOrder ? variant.base.includes(ingredient) || variant.extras.includes(ingredient) : variant.base[0] === ingredient);
    });
    let best = null;
    let bestRank = 0;
    let bestLength = -1;
    for (const slot of state.slots) {
      if (!isOpen(slot)) continue;
      const node = nodeOf(slot).children.get(ingredient);
      if (!node) continue;
      const target = targets.get(slot);
      if (anyOrder && target && !node.leadsTo.has(target.key)) continue;      // 阿嬷 keeps out what the order does not ask for
      const rank = slot.state === 'building'
        ? (target && node.leadsTo.has(target.key) ? 4 : 2)
        : (startsOrder(slot.station) ? 3 : 1);
      const length = slot.contents.length + slot.pending.length;
      if (rank > bestRank || (rank === bestRank && length > bestLength)) { best = slot; bestRank = rank; bestLength = length; }
    }
    return best;
  }

  // Ingredients a slot still needs to become the dish `key`, base steps before extras.
  function stepsToward(slot, key) {
    const order = dishIngredients(variantByKey.get(key), data);
    const steps = [];
    let node = nodeOf(slot);
    while (!(node.dish && node.dish.key === key)) {
      const next = order.find((ingredient) => node.children.get(ingredient)?.leadsTo.has(key));
      if (next === undefined) break;   // only when two variants share an ingredient list (see buildTries)
      steps.push(next);
      node = node.children.get(next);
    }
    return steps;
  }

  // For the "incomplete" refusal: what the slot still needs for the order it is being
  // built for, or, when nobody ordered such a dish, for the dish it is closest to.
  function missingFor(slot) {
    const target = planKitchen().targets.get(slot);
    if (target) return stepsToward(slot, target.key);
    let frontier = [{ node: nodeOf(slot), steps: [] }];
    const seen = new Set();
    while (frontier.length) {
      const deeper = [];
      for (const { node, steps } of frontier) {
        if (node.dish) return steps;
        for (const [ingredient, child] of node.children) if (!seen.has(child)) { seen.add(child); deeper.push({ node: child, steps: [...steps, ingredient] }); }
      }
      frontier = deeper;
    }
    return [];
  }

  /* ---------------------------------------------------------- actions */

  function tapIngredient(id) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (state.flags.noActions) return refuse('ingredient', id, 'locked');
    if (!usedIngredients.has(id)) return refuse('ingredient', id, 'not-used');
    const slot = routeIngredient(id);
    if (!slot) return refuse('ingredient', id, 'no-slot');
    const queued = slot.state === 'building' && !isSettled(slot);
    if (queued) slot.pending.push(id);
    else enter(slot, id);
    refresh(slot);
    state.touched = slot.id;
    return { ok: true, slotId: slot.id, queued };
  }

  function tapSlot(slotId) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (state.flags.noActions) return refuse('slot', slotId, 'locked');
    const slot = slotById(slotId);
    if (!slot || slot.state === 'empty') return refuse('slot', slotId, 'empty');
    if (slot.state === 'cleaning') return refuse('slot', slotId, 'cleaning');
    if (slot.state === 'burnt') return trash(slot);
    if (slot.state === 'done') return sendOut(slot, slot.dish, slot.perfect) ?? refuse('slot', slotId, 'no-taker');
    // committed dishes wait for their last ingredients to settle, then cook: both are "not ready yet"
    if (slot.state === 'cooking' || slot.dish) return refuse('slot', slotId, 'cooking');
    if (!slot.match) return refuse('slot', slotId, 'incomplete', { missing: missingFor(slot) });

    // Commit. The tap is accepted even while ingredients are still settling; the dish
    // fires when the last one is in, like any other queued tap.
    const heat = data.STATIONS[slot.station].heat;
    const outlet = heat ? null : findOutlet(slot.match.key);
    if (!heat && !outlet) return refuse('slot', slotId, 'no-taker');
    slot.dish = slot.match;
    refresh(slot);
    if (isSettled(slot)) fire(slot);
    return heat ? { ok: true, action: 'cook' } : outletResult(outlet);
  }

  function tapHold(i) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (state.flags.noActions) return refuse('hold', i, 'locked');
    const held = state.holds[i];
    if (!held) return refuse('hold', i, 'empty');
    const taker = findTaker(held.key, true);
    if (!taker) return refuse('hold', i, guestIn() && boss.fresh && findTaker(held.key) ? 'not-fresh' : 'no-taker');
    state.holds[i] = null;
    serve(taker, held, held.perfect, 'hold:' + i);
    return { ok: true, action: 'serve', uid: taker.customer.uid };
  }

  function dump(slotId) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (state.flags.noActions) return refuse('slot', slotId, 'locked');
    const slot = slotById(slotId);
    if (!slot || slot.state === 'empty') return refuse('slot', slotId, 'empty');
    if (slot.state === 'cleaning') return refuse('slot', slotId, 'cleaning');
    return trash(slot);
  }

  function dumpHold(i) {
    if (state.phase === 'ended') return { ok: false, reason: 'ended' };
    if (state.flags.noActions) return refuse('hold', i, 'locked');
    if (!state.holds[i]) return refuse('hold', i, 'empty');
    state.holds[i] = null;
    emit('trash', { hold: i });
    return { ok: true };
  }

  function hint() {
    if (state.phase === 'ended') return null;
    const servable = new Set();   // dishes a customer at the counter can take right now
    const wanted = new Set();     // ... plus those of customers still walking up
    for (const customer of state.customers) {
      if (!customer || customer.state === 'leaving') continue;
      for (const item of customer.items) {
        if (item.served) continue;
        wanted.add(item.key);
        if (customer.state === 'waiting' && takes(customer)) servable.add(item.key);
      }
    }

    // 1. hand out what is ready, the dish closest to burning first
    let ready = null;
    for (const slot of state.slots) {
      if (slot.state === 'done' && servable.has(slot.dish.key) && (!ready || secondsToBurn(slot) < secondsToBurn(ready))) ready = slot;
    }
    if (ready) return { kind: 'slot', id: ready.id };
    const held = guestIn() && boss.fresh ? -1 : state.holds.findIndex((dish) => dish && servable.has(dish.key));
    if (held >= 0) return { kind: 'hold', id: held };

    // 2. a burnt slot is useless until it is emptied
    const burntSlot = state.slots.find((slot) => slot.state === 'burnt');
    if (burntSlot) return { kind: 'slot', id: burntSlot.id };

    // 3. commit what is complete. A dish that cooks goes on the fire at once; one that
    //    does not is handed over, so it waits until its customer has reached the counter.
    const { items, builds, uncovered } = planKitchen();
    const secretItems = new Set(state.customers.flatMap((c) => (c && c.secret ? c.items : [])));
    for (const [item, slot] of builds) {
      const complete = slot.match && slot.match.key === item.key;
      if (complete && (data.STATIONS[slot.station].heat || servable.has(item.key))) return { kind: 'slot', id: slot.id };
    }
    // 4. keep building: what the player has in hand, then the most urgent order
    const inHand = items.find((item) => builds.get(item)?.id === state.touched);
    for (const item of inHand ? [inHand, ...items.filter((one) => one !== inHand)] : items) {
      const slot = builds.get(item);
      if (slot) {
        const [next] = stepsToward(slot, item.key);
        if (next) return { kind: 'ingredient', id: next };
        continue;   // complete and waiting for its customer
      }
      if (secretItems.has(item)) continue;   // the player has to remember this one
      const variant = variantByKey.get(item.key);
      const canStart = uncovered.has(item) && state.slots.some((s) => s.state === 'empty' && s.station === variant.station);
      if (canStart) return { kind: 'ingredient', id: variant.base[0] };
    }

    // 5. a finished dish nobody is here for: move it to the 保温架 so the slot is free and it cannot burn
    const spare = state.slots.find((slot) => slot.state === 'done' && !wanted.has(slot.dish.key));
    if (spare && state.holds.includes(null)) return { kind: 'slot', id: spare.id };
    return null;
  }

  // The station that is in the way, or null. An open order has nothing under way and no
  // station of its kind is free or about to be, because one of them holds ingredients
  // that lead to no open order (a wrong tap, or the customer has left). Only emptying
  // that station helps. A complete cold dish that waits for its customer is not in the way.
  function blocked() {
    if (state.phase === 'ended' || hint()) return null;
    const { targets, uncovered } = planKitchen();
    for (const item of uncovered) {
      const { station } = variantByKey.get(item.key);
      const there = state.slots.filter((slot) => slot.station === station);
      if (there.some((slot) => slot.state === 'empty' || slot.state === 'cleaning')) continue;
      const useless = there.find((slot) => slot.state === 'building' && isOpen(slot) && !targets.has(slot));
      if (useless) return useless.id;
    }
    return null;
  }

  /* ------------------------------------------------------- the level */

  function result() {
    return {
      money: state.money,
      stars: state.goal.filter((needed) => state.money >= needed).length,
      served: state.served,
      lost: state.lost,
      perfects,
      burnt,
      bestCombo,
      dishes: { ...dishes },
      time: Math.round(state.time * 10) / 10,
      boss: state.boss ? { who: state.boss.who, big: state.boss.big, won: state.boss.phase === 'glad', left: Math.round(state.boss.left * 100) / 100, taken: state.boss.taken } : null,
    };
  }

  function update(dt) {
    if (state.phase === 'ended' || !(dt > 0)) return;
    state.time += dt;
    if (isOn('freeze')) nextArrivalAt += dt;
    tickFever(dt);
    tickCustomers(dt);
    tickArrivals();
    tickBoss(dt);
    tickHappening(dt);
    tickPackets(dt);
    state.calm.left = Math.max(0, state.calm.left - dt);
    for (const slot of state.slots) tickSlot(slot, dt);
    tickSkills(dt);
    // over once the last customer has walked away, so the final payment is seen; 不打烊 is over a
    // moment after one customer too many has walked off
    const struck = level.endless && state.lost >= level.endless.strikes;
    if (struck) closing += dt;
    if (struck ? closing > CLOSING_SECONDS : arrived === arrivals.length && state.customers.every((customer) => !customer) && (!state.boss || (['glad', 'gone'].includes(state.boss.phase) && boss.timer === 0))) close();
  }

  /** Ends the level as it stands: what was earned counts. Also called for a 不打烊 the player has had enough of. */
  function close() {
    if (state.phase === 'ended') return;
    for (const packet of [...state.packets]) takePacket(packet);   // nothing is left lying on the counter
    state.phase = 'ended';
    emit('end', { result: result() });
  }

  return { state, update, close, tapIngredient, tapSlot, tapHold, dump, dumpHold, useSkill, tapPacket, greet, hint, blocked, drainEvents: () => events.splice(0), result };
}
