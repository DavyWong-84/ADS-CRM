// One run of 外卖守店: a state and step(dt), knows no screen and no save. Orders walk up four roads to the shop, `t` of
// their `W` seconds; a dish that is sent flies for a moment and serves the one nearest to the door that wants it. The clock
// stands still while a card is chosen (state.pick). All numbers come from guard-data.js.
import {
  GUARD, KINDS, EXTRA, BOSS, SKILLS, REST, HOT, LEVELS, EXP_FOR, ODDS, SURE, OWN, CARDS, COOKING, freshBoost, teamPowers, bossOf, bossNeed, elitesAt, eliteKinds,
  layersAt, dishesAt, walkAt, ordersAt, portionsAt, sharesAt, skyOf, stageAt, OPENS,
} from './guard-data.js';

export const ROADS = 4;
const NONE = 0.02;                         // what is less than this of a portion is nothing

export function dice(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

/** The dishes of a stage out of those that are known: a quick one, a slow one, and between; the same for everybody who knows the same. */
export function menuFor(stage, known) {
  const own = known.filter((id) => COOKING[id]).sort((a, b) => COOKING[a][1] - COOKING[b][1] || (a < b ? -1 : 1)), count = Math.min(dishesAt(stage), own.length), roll = dice(stage * 7919 + 5);
  return Array.from({ length: count }, (_, i) => { const from = Math.floor((i * own.length) / count), to = Math.floor(((i + 1) * own.length) / count); return own[from + Math.floor(roll() * (to - from))]; });
}

/**
 * @param {object} o
 *   stage  1 to 100            menu [{ id, price }]  prices at the shop's own counter
 *   team   { sums: { strength, agility, craft, energy, charm }, good: { noodle: 0.08, … } }
 *   rep    信誉 at the start    skills [{ id (face), grade }]  the three that were brought along
 *   lesson the first run: nothing moves until the first dish was sent
 * @returns {{ state, step, send, rush, wild, take, result }}
 */
export function createGuard({ stage, menu, team, rep, skills = [], seed = 1, lesson = false, crowd = stageAt(stage).crowd, power = stageAt(stage).power, usual = stageAt(stage).rep }) {
  const roll = dice(seed), layers = layersAt(stage), own = teamPowers(team.sums), even = power / 5, norm = teamPowers({ strength: even, agility: even, craft: even, energy: even, charm: even });
  const portion = own.feed / (norm.feed * portionsAt(stage)), unit = usual / 100, boss = bossOf(stage), small = boss?.size === 2 ? bossOf(stage - 5) : boss, sky = skyOf(stage, roll), shares = sharesAt(stage);
  const boost = freshBoost(), crew = skills.filter(({ id }) => SKILLS[id]).map(({ id, grade }) => ({ id, grade, ...SKILLS[id], cards: 0, sent: 0 }));
  const need = LEVELS.map((exp) => exp * Math.max(1, (layers * ordersAt(stage) * crowd) / EXP_FOR));
  const state = {
    stage, layers, layer: 0, time: 0, clock: 0, over: false, won: false, lesson, waiting: lesson,
    rep, full: rep, money: 0, rush: 0, level: 0, exp: 0, next: need[0], pick: null, crazy: 0, rain: false, short: false,
    orders: [], flights: [], dishes: menu.map(({ id, price }) => ({ id, price, type: COOKING[id][0], secs: COOKING[id][1], stock: GUARD.stock, cook: 0, lock: 0, seal: 0 })),
    skills: crew, cards: {}, boost, most: GUARD.stock, rushNeed: GUARD.rush,
  };
  const count = { fed: 0, late: 0, fast: 0, bosses: 0, taps: 0, wrong: 0 }, sold = new Map(), tips = { sum: 0 }, trace = { far: [], fire: [], casts: 0, age: 0 };
  let due = [], events = [], ids = 0, slowed = 0, stopped = 0, windy = 0, cold = 0, bad = false, jam = 0, froze = false, levelsDue = 0;
  const say = (type, more = {}) => { events.push({ type, ...more }); };

  /* ------------------------------------------------------------- the menu */
  const weights = state.dishes.map(({ secs }) => (1 / secs) ** 0.7), weight = weights.reduce((sum, one) => sum + one, 0);
  const anyDish = (but = -1) => { for (;;) { let r = roll() * weight, i = 0; while (i < weights.length - 1 && r > weights[i]) r -= weights[i++]; if (i !== but || weights.length < 2) return i; } };

  /* ----------------------------------------------------------- the orders */
  const usualWalk = () => (walkAt(stage) * own.walk) / norm.walk * boost.walk;
  function spawn({ kind, road = Math.floor(roll() * ROADS), at = 0, way = 0, need: portions, dish = anyDish(), swap = 0, veil = false, act = null, who = null, hit }) {
    const base = KINDS[kind], full = portions ?? base.need * (0.72 + roll() * 0.28);
    const one = {
      id: ++ids, kind, road, side: roll() * 2 - 1, dish, need: full, full, t: 0, W: usualWalk() * base.w * (0.93 + roll() * 0.14), hit: hit ?? base.hit, coming: 0,
      still: 0, half: 0, rest: 0, held: 0, burn: 0, heat: 0, burnt: 0, hidden: 0, shield: false, strong: false, wait: act ? BOSS.every * 0.6 : 0, since: 0, turn: 0, split: false, warned: false, act, who, swap, veil, stood: 0, price: state.dishes[dish].price, at,
    };
    one.t = one.W * way;
    state.orders.push(one);
    say('come', { id: one.id });
    return one;
  }
  const portionsLeft = (one) => Math.max(1, Math.ceil((one.need - NONE) / (portion * boost.feed)));
  const nearest = (a, b) => (a.W - a.t) - (b.W - b.t);
  const walking = () => state.orders.filter((one) => !(one.hidden > 0)).sort(nearest);

  /** What comes in a layer, by the second. */
  function plan(layer) {
    const list = [], push = (at, kind, more = {}) => list.push({ at, kind, ...more });
    let left = ordersAt(stage) * crowd * (0.7 + (0.3 * (layer - 1)) / (layers - 1));
    const plain = [];
    while (left > 0.4) {
      left--;
      let r = roll(), kind = 'plain';
      for (const [id, part] of Object.entries(shares)) { if ((r -= part) < 0) { kind = id; break; } }
      if (layer === 1 && kind !== 'hurry' && kind !== 'gold') kind = 'plain';
      plain.push({ kind, swap: stage >= OPENS.swap && kind !== 'hurry' && roll() < EXTRA.swap ? EXTRA.swapAt : 0, veil: stage >= OPENS.veil && kind !== 'gold' && roll() < EXTRA.veil });
    }
    // 塞车: some of them come out of one road, one behind the other
    const jams = sky.jam.includes(layer) ? plain.splice(0, Math.min(EXTRA.jam, plain.length)) : [];
    plain.forEach((one, i) => push((i / plain.length) * GUARD.layer + roll() * GUARD.slack, one.kind, one));
    if (jams.length) { const road = Math.floor(roll() * ROADS), at = 4 + roll() * 6; jams.forEach((one, i) => push(at + i * EXTRA.jamGap, one.kind === 'hurry' ? 'plain' : one.kind, { ...one, road, jam: i === 0 })); }
    if (boss) {
      const come = (at, def, size) => push(at, size === 2 ? 'big' : 'small', { need: bossNeed(stage, size), act: def.act, who: def.id, hit: def.hit * 100 * (size === 1 && boss.size === 2 ? 0.8 : 1), dish: undefined });
      const kinds = eliteKinds(stage), elites = (n) => { for (let i = 0; i < n; i++) push(5 + i * 4, kinds[i % kinds.length]); }, many = elitesAt(stage);
      if (boss.size === 1 && layer === layers) { come(3, boss, 1); elites(many); }
      if (boss.size === 2) {
        if (layer === (stage >= OPENS.crush ? layers : layers - 1)) { come(2, small, 1); come(8, small, 1); }
        if (layer === layers - 1) elites(Math.floor(many / 2));
        if (layer === layers) { come(4, boss, 2); elites(Math.ceil(many / 2)); }
      }
    }
    return list.sort((a, b) => a.at - b.at);
  }
  function nextLayer() {
    if (state.layer > 0 && !bad) mend(GUARD.clean * usual, 'clean');
    if (state.layer === layers) { finish(true); return; }
    state.layer++;
    state.clock = 0;
    bad = false; froze = false; jam = boost.jam;
    state.rain = sky.rain.includes(state.layer); state.short = sky.short.includes(state.layer);
    due = plan(state.layer);
    if (boost.fill) for (const dish of state.dishes) dish.stock = Math.max(dish.stock, boost.stock);
    say('layer', { layer: state.layer, rain: state.rain, short: state.short, boss: due.some(({ kind }) => KINDS[kind].boss) });
  }
  function finish(won) {
    state.over = true; state.won = won;
    say('over', { won });
  }
  function mend(by, why) {
    const before = state.rep;
    state.rep = Math.min(state.full, state.rep + by);
    if (state.rep > before + 0.4) say('mend', { by: state.rep - before, why });
  }
  function harm(by, why, id) {
    state.rep -= by;
    say('harm', { by, why, id });
    if (state.rep > 0) return;
    if (boost.life) { state.rep = state.full * boost.life; boost.life = 0; say('saved'); return; }
    state.rep = 0;
    finish(false);
  }

  /* ------------------------------------------------------------ the levels */
  function learn(exp) {
    state.exp += exp;
    while (state.level < LEVELS.length && state.exp >= need[state.level]) { state.exp -= need[state.level++]; levelsDue++; say('level', { level: state.level }); }
    state.next = need[state.level] ?? null;
  }
  // the cards of a level: `level` is the one he has reached with it
  function deal(level) {
    const three = [], taken = (id) => state.cards[id] ?? 0, open = (one) => taken(one.id) < one.most && !three.some(({ id }) => id === one.id);
    const mine = crew.map((one) => ({ id: `own${one.id}`, own: one.id, rare: 0, most: OWN.most, good: one.good, name: one.name }));
    for (let i = 0; i < 3; i++) {
      const r = roll(), rare = Math.max(i === 0 ? SURE[level] ?? 0 : 0, r < ODDS[2] ? 2 : r < ODDS[2] + ODDS[1] ? 1 : 0);
      let pool = CARDS.filter((one) => one.rare === rare && open(one));
      if (!rare) { const own = mine.filter(open); if (own.length && roll() < OWN.odds) pool = own; }
      if (!pool.length) pool = CARDS.filter((one) => one.rare === 0 && open(one));
      if (pool.length) three.push(pool[Math.floor(roll() * pool.length)]);
    }
    return three.map((one) => [one, roll()]).sort((a, b) => a[1] - b[1]).map(([one]) => one);
  }
  function offer() {
    const three = deal(state.level - levelsDue + 1);
    if (!three.length) { levelsDue = 0; return; }
    state.pick = three;
    say('pick');
  }
  function take(i) {
    const one = state.pick?.[i];
    if (!one) return { ok: false };
    state.cards[one.id] = (state.cards[one.id] ?? 0) + 1;
    if (one.own !== undefined) crew.find(({ id }) => id === one.own).cards++;
    else one.does(boost);
    if (boost.thick) { const more = rep * boost.thick; state.full += more; state.rep += more; boost.thick = 0; }
    if (boost.mend) { mend(state.full * boost.mend, 'card'); boost.mend = 0; }
    state.most = boost.stock; state.rushNeed = boost.rush;
    state.pick = null;
    levelsDue--;
    say('took', { id: one.id });
    if (levelsDue > 0) offer();
    return { ok: true, one };
  }

  /* ------------------------------------------------------------ the skills */
  const strength = (one) => one.by[one.grade] * (1 + OWN.more * one.cards), skill = (does) => crew.find((one) => one.does === does), byOf = (does) => { const one = skill(does); return one ? strength(one) : 0; };
  // a boss is held up a little at a time, and never more than so many seconds in all
  const spare = (one, seconds) => { const by = Math.max(0, Math.min(BOSS.held - one.held, seconds * BOSS.slowed)); one.held += by; return by; };
  const isBoss = (one) => !!KINDS[one.kind].boss, isElite = (one) => one.strong || !!KINDS[one.kind].elite;
  const slowDown = (one, seconds) => { one.half = Math.max(one.half, isBoss(one) ? spare(one, seconds / 2) * 2 : seconds); };
  const stun = (one, seconds) => { if (one.rest > 0) return; const by = isBoss(one) ? spare(one, seconds) : seconds; one.rest = by + REST; one.still = Math.max(one.still, by); };
  const pushBack = (one, part) => { one.t = Math.max(0, one.t - (isBoss(one) ? spare(one, one.W * part) : one.W * part)); };
  function works(one) {
    const by = strength(one), list = walking().slice(0, one.many[one.grade] + boost.many);
    if (!list.length) return;
    for (const order of list) (one.does === 'slow' ? slowDown : one.does === 'back' ? pushBack : stun)(order, by);
    say('skill', { skill: one.id, does: one.does, ids: list.map(({ id }) => id) });
  }

  /* ------------------------------------------------------------- the dishes */
  const wants = (one, dish) => one.dish === dish && !(one.hidden > 0), open = (one) => one.need - one.coming > NONE && !(isBoss(one) && one.coming > 0);
  const flyTime = () => (windy > 0 ? EXTRA.rainFly : state.rain ? EXTRA.rainFly : state.short ? EXTRA.shortFly : GUARD.fly);
  function launch(one, dose, dish, wait = 0, main = false) {
    one.coming += dose;
    const flight = { id: ++ids, to: one.id, dose, dish, left: flyTime() + wait, total: flyTime() + wait, main };
    state.flights.push(flight);
    return flight;
  }
  function leave(one) {
    if (isBoss(one)) { trace.far.push(Math.min(1, one.t / one.W)); trace.fire.push(one.burnt / one.full); }
    state.orders.splice(state.orders.indexOf(one), 1);
  }
  function done(one) {
    const base = KINDS[one.kind], quick = one.t / one.W < GUARD.fast, tip = (quick ? GUARD.tips.fast : 0) + (GUARD.tips[one.kind] ?? 0);
    leave(one);
    count.fed++;
    if (isBoss(one)) count.bosses++;
    if (quick) { count.fast++; state.rush = Math.min(boost.rush, state.rush + 1); }
    const key = state.short ? 'short' : 'plain', line = sold.get(key) ?? { counter: 0, boxes: 0, orders: 0 }, counter = one.price * base.count * own.price * (1 + boost.price);
    line.counter += counter; line.boxes += base.count; line.orders++;
    sold.set(key, line);
    tips.sum += counter * tip;
    state.money += counter;
    say('done', { id: one.id, kind: one.kind, quick, money: counter, tip: counter * tip });
    const heal = skill('heal');
    if (heal && ++heal.sent % heal.every === 0) { mend((state.full * strength(heal)) / 100, 'soup'); say('skill', { skill: heal.id, does: 'heal', ids: [] }); }
    if (one.kind === 'group') for (let i = 0; i < 3; i++) spawn({ kind: 'mini', road: one.road, way: Math.max(0, one.t / one.W - 0.06 * i) });
    learn(base.exp);
  }
  /** A dish reaches somebody. @returns what he had no use for */
  function reach(one, dose, main) {
    one.since = 0;
    if (one.shield) { one.shield = false; say('shield', { id: one.id }); return 0; }
    if (isBoss(one) || isElite(one)) dose *= 1 + boost.big;
    if (isBoss(one)) {
      const own_ = skill('burn'), heat = byOf('burn') + boost.hot;
      if (heat > 0) { one.burn = Math.max(own_ ? own_.long[own_.grade] : 0, boost.hot ? HOT.long : 0); one.heat = heat * portion * boost.feed; }
    }
    one.need -= dose;
    say('hit', { id: one.id });
    if (one.need <= NONE) { done(one); return Math.max(0, -one.need); }
    if (isBoss(one) && main) one.dish = anyDish(one.dish);
    return 0;
  }
  function land(flight) {
    const one = state.orders.find(({ id }) => id === flight.to);
    let left = flight.dose;
    if (one) { one.coming = Math.max(0, one.coming - flight.dose); left = reach(one, flight.dose, flight.main); }
    if (boost.pass && left > 0.05) { const next = walking().find((other) => other.need - other.coming > NONE); if (next) reach(next, left, false); }
  }

  /**
   * The player taps a dish (again and again while the finger stays down).
   * @returns {{ ok, wrong?, to?, reason? }} reason: 'empty' none ready, 'sealed' not now, 'covered' whoever wants it has it on the way already
   */
  function send(index) {
    const dish = state.dishes[index], dose = portion * boost.feed;
    if (state.over || state.pick || !dish) return { ok: false, reason: 'closed' };
    if (state.crazy > 0) {
      const one = walking().find((other) => other.need - other.coming > NONE);
      if (!one) return { ok: false, reason: 'covered' };
      count.taps++;
      launch(one, dose * (isBoss(one) ? 0.5 : 1), index);
      return { ok: true, to: one.id };
    }
    if (dish.seal > 0) return { ok: false, reason: 'sealed' };
    if (dish.stock < 1) return { ok: false, reason: 'empty' };
    const those = walking().filter((one) => wants(one, index)), one = those.find(open);
    if (!one && those.length) return { ok: false, reason: 'covered' };
    if (state.waiting) state.waiting = false;
    dish.stock--;
    count.taps++;
    if (!one) {
      count.wrong++;
      dish.lock = Math.max(dish.lock, GUARD.wrong); dish.seal = Math.max(dish.seal, GUARD.wrong);
      say('wrong', { dish: index });
      return { ok: true, wrong: true };
    }
    launch(one, dose, index, 0, true);
    // what is sent besides goes to the same one, or to the next when he has enough
    const more = (part, wait) => { const to = one.need - one.coming > NONE ? one : walking().find((other) => other !== one && other.need - other.coming > NONE); if (to) launch(to, dose * part, index, wait); };
    const twice = skill('twice');
    if (twice?.type === dish.type && roll() < strength(twice)) { more(1, 0.1); say('skill', { skill: twice.id, does: 'twice', ids: [one.id] }); }
    if (boost.again && roll() < boost.again) more(1, 0.16);
    if (boost.second) more(boost.second, 0.22);
    for (const own_ of crew) if (own_.type === dish.type && own_.every && ++own_.sent % own_.every === 0) works(own_);
    return { ok: true, to: one.id };
  }
  function rush() {
    if (state.over || state.pick || state.rush < boost.rush) return { ok: false };
    const list = walking().slice(0, GUARD.rushOrders);
    if (!list.length) return { ok: false, reason: 'nobody' };
    state.rush = 0;
    list.forEach((one, i) => launch(one, GUARD.rushDose * portion * boost.feed, one.dish, i * 0.07));
    say('rush', { ids: list.map(({ id }) => id) });
    return { ok: true };
  }
  function wild() {
    if (state.over || state.pick || !boost.wild) return { ok: false };
    state.crazy = boost.wild; boost.wild = 0;
    say('wild');
    return { ok: true };
  }

  /* ------------------------------------------------------------- the bosses */
  function cast(one) {
    const { act } = one, { dishes } = state, some = () => dishes[Math.floor(roll() * dishes.length)], spill = (dish, n) => { dish.stock = Math.max(0, dish.stock - n); };
    one.turn++;
    trace.casts++;
    let what = null;
    if (act.lock) { const dish = some(); dish.lock = Math.max(dish.lock, act.lock); what = dishes.indexOf(dish); }
    if (act.seal) { const dish = some(); dish.seal = Math.max(dish.seal, act.seal); what = dishes.indexOf(dish); }
    if (act.spill) { const dish = dishes.reduce((a, b) => (b.stock > a.stock ? b : a)); spill(dish, act.spill); what = dishes.indexOf(dish); }
    if (act.slow) slowed = act.slow;
    if (act.stop) stopped = act.stop;
    if (act.fly) windy = act.fly;
    if (act.call) for (let i = 0; i < act.call; i++) spawn({ kind: 'plain', need: 0.8 });
    if (act.hurry) for (const other of state.orders) if (!isBoss(other)) other.t += act.hurry * 0.6;
    if (act.swap) one.dish = anyDish(one.dish);
    if (act.hide) one.hidden = act.hide;
    if (act.jump) one.t += one.W * act.jump;
    if (act.ring) state.rush = Math.max(0, state.rush - act.ring);
    if (act.shield) one.shield = true;
    if (act.buff) { const other = state.orders.find((o) => !isBoss(o) && !isElite(o)); if (other) { other.strong = true; other.need += 1; other.full += 1; what = other.id; } }
    const flips = act.flip && (!act.turns || one.turn % 2 === 0), roars = act.roar && (!act.turns || one.turn % 2 === 1);
    if (flips) for (const dish of dishes) spill(dish, act.flip);
    say('cast', { id: one.id, who: one.who, what, broken: roars && one.since <= BOSS.warn });
    if (roars && one.since > BOSS.warn) harm(act.roar * unit, 'roar', one.id);
  }
  function bossStep(one, dt) {
    const { act } = one;
    one.since += dt; one.hidden -= dt; trace.age += dt;
    if (one.burn > 0) {
      one.burn -= dt;
      const by = Math.min(one.heat * dt, Math.max(0, one.full * BOSS.burnt - one.burnt));
      one.need -= by; one.burnt += by;
      if (one.need <= NONE) { done(one); return; }
    }
    if (one.still > 0) return;
    if (act.heal && one.since > BOSS.heal && !(one.burn > 0)) one.need = Math.min(one.full, one.need + one.full * act.heal * dt);
    if (act.split && !one.split && one.need < one.full / 2) { one.split = true; say('cast', { id: one.id, who: one.who }); for (let i = 0; i < act.split; i++) spawn({ kind: 'plain', need: 0.8 }); }
    const often = Object.keys(act).some((key) => !['heal', 'split', 'turns'].includes(key));
    if (!often) return;
    one.wait -= dt;
    if (one.wait <= BOSS.warn && !one.warned) { one.warned = true; say('warn', { id: one.id, who: one.who }); }
    if (one.wait > 0) return;
    one.wait = BOSS.every + boost.every + byOf('chat');
    one.warned = false;
    cast(one);
  }

  /* --------------------------------------------------------------- the clock */
  function tick(dt) {
    state.time += dt; state.clock += dt;
    while (due.length && due[0].at <= state.clock) { const one = due.shift(); if (one.jam) say('jam', { road: one.road }); spawn(one); }
    if (jam && state.clock > 8 && state.orders.length) { for (const one of state.orders) slowDown(one, jam); jam = 0; say('slowall'); }
    const fire = skill('freeze');
    if (fire && !froze && state.orders.some((one) => one.W - one.t < 1.2)) { froze = true; works(fire); }
    for (const one of [...state.orders]) { if (isBoss(one)) bossStep(one, dt); if (state.over) return; }
    const urges = state.orders.filter(({ kind }) => kind === 'urge');
    for (const one of [...state.orders]) {
      one.rest -= dt;
      if (one.still > 0) { one.still -= dt; continue; }
      const part = one.t / one.W, urged = !isBoss(one) && urges.some((other) => other !== one && other.road === one.road && Math.abs(other.t / other.W - part) < EXTRA.near);
      one.t += dt * (one.half > 0 ? 0.5 : 1) * (urged ? EXTRA.urge : 1);
      one.half -= dt;
      if (one.swap && one.t / one.W > one.swap) { one.swap = 0; if (one.coming <= 0) { one.dish = anyDish(one.dish); say('swap', { id: one.id }); } }
      if (one.t < one.W) continue;
      if (one.coming >= one.need - NONE && (one.stood += dt) < GUARD.grace) { one.t = one.W; continue; }     // what he wants is about to land
      leave(one);
      count.late++;
      bad = true;
      say('late', { id: one.id, kind: one.kind });
      harm(one.hit * unit, 'late', one.id);
      if (state.over) return;
    }
    for (const flight of [...state.flights]) if ((flight.left -= dt) <= 0) { state.flights.splice(state.flights.indexOf(flight), 1); land(flight); if (state.over) return; }
    state.crazy -= dt; slowed -= dt; stopped -= dt; windy -= dt;
    const tired = 1 + own.tired * (state.layer - 1);
    for (const dish of state.dishes) {
      if (dish.stock < boost.stock && !(dish.lock > 0) && !(stopped > 0)) {
        dish.cook += ((dt * own.cook * (1 + (team.good?.[dish.type] ?? 0)) * boost.cook) / tired) * (slowed > 0 ? 0.5 : 1) / dish.secs;
        if (dish.cook >= 1) { dish.cook = 0; dish.stock += roll() < boost.two ? 2 : 1; say('ready', { dish: state.dishes.indexOf(dish) }); }
      }
      dish.lock -= dt; dish.seal -= dt;
    }
    if (!due.length && !state.orders.length) nextLayer();
  }
  const TICK = 0.05;
  /** @returns what happened, in the order it did: [{ type, … }] */
  function step(dt) {
    events = [];
    if (state.over) return events;
    if (state.layer === 0) nextLayer();
    if (levelsDue > 0 && !state.pick) offer();
    cold += Math.min(dt, 0.25);
    while (cold >= TICK - 1e-9 && !state.over && !state.pick) {
      cold -= TICK;
      if (state.waiting) { if (state.orders.length && state.orders[0].t / state.orders[0].W > 0.3) { cold = 0; break; } if (state.orders.length) due.forEach((one) => { one.at += TICK; }); }
      tick(TICK);
      if (levelsDue > 0 && !state.pick && !state.over) offer();
    }
    if (state.pick) cold = 0;
    return events;
  }

  /** What came of it; the bill is guard.js billOf. */
  const result = () => ({
    stage, won: state.won, layers: state.won ? layers : Math.max(0, state.layer - 1), of: layers, rep: state.rep, full: state.full, level: state.level, ...count, tips: tips.sum, sold: Object.fromEntries(sold), time: state.time,
    stars: !state.won ? 0 : state.rep >= state.full - 0.01 ? 3 : state.rep >= state.full / 2 ? 2 : 1,
  });
  return { state, step, send, rush, wild, take, result, portionsLeft, trace, fire: { strength } };
}
