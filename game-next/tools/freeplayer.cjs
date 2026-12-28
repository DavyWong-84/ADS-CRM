#!/usr/bin/env node
// A player day by day from the very first level: with all the rules of the game itself (src/life.js), stamina, gifts,
// chests, tickets and what he draws. Shows for every day how far he is: the level of his 头家, the levels he has with three stars,
// the stage of 外卖守店 he holds, and his 战力 and 信誉 there. The difficulty of 外卖守店 (guardfit.cjs) is made after him.
//   node tools/freeplayer.cjs [hours a day: 1] [days: 60] [seed: 1] [json | save | -] [pace | -] [free | month | full]
// free: never pays. month: has the 月卡 and nothing else. full: has both cards all the time, buys all the stamina and the 外卖券 of the day and sweeps with what he does not cook; the pace of
// the whole game (balance.js DAYS_TO_CAP, xpADay) is made after him.
// With `pace` the runs of 外卖守店 are not played: he wins the stage that is due by PACE and loses the others. That tells what he has when he should be there.
const path = require('path'), { pathToFileURL } = require('url'), { playGuard } = require('./guardbot.cjs'), sims = require('./simtest.cjs');
const load = (file) => import(pathToFileURL(path.join(__dirname, '..', 'src', file)).href);
const [hours = '1', days = '60', seedOf = '1', howOf = '', heldOf = '', who = 'free'] = process.argv.slice(2), [how, held] = [howOf, heldOf].map((word) => (word === '-' ? '' : word)), FULL = who === 'full', MONTH = FULL || who === 'month', HOUR = 3600000, DAY = 24 * HOUR, MONDAY = new Date(2025, 0, 6).getTime();
const HANDS = { delay: 0.7, mistakes: 0.05, sense: 0.25 };                 // ordinary hands (simtest.cjs)
const SITS = Number(hours) <= 0.6 ? [12, 21] : [8, 13, 19, 22];            // when he has a look at the game
const PAGES = 20;                                                          // seconds between two runs: the bill, the map
// the level of the 头家 at which a stage should be got through, and no sooner
const PACE = [[1, 5], [5, 15], [10, 24], [15, 29], [20, 35], [25, 40], [35, 50], [45, 61], [55, 71], [65, 84], [80, 100], [100, 140]];       // LEVEL in guardfit.cjs is the same
const between = (list, x) => { const i = list.findIndex(([at]) => at >= x); if (i < 0) return list.at(-1)[1]; if (i === 0) return list[0][1]; const [a, u] = list[i - 1], [b, v] = list[i]; return u + ((v - u) * (x - a)) / (b - a); };
const TRIES = 4;                                                           // so often a day he tries the same level again for three stars
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

(async () => {
  let clock = MONDAY + 8 * HOUR;
  Date.now = () => clock;
  globalThis.location ??= { search: '?debug=1&show=court,guide,fests,ss' + (process.env.SHOW ? ',' + process.env.SHOW : '') };
  const data = await sims.ready(), [saves, growth, hero, daily, collection, staff, business, guard, guide, run, delivery, lifeOf, mail, guests, cards, pass, court, fests, fit, dishup, mights] = await Promise.all(['game/save.js', 'game/growth.js', 'game/hero.js', 'game/daily.js', 'game/collection.js', 'game/staff.js', 'game/business.js', 'game/guard.js', 'game/guard-data.js', 'game/guard-run.js', 'game/delivery.js', 'life.js', 'game/mail.js', 'game/guestbook.js', 'game/cards.js', 'game/pass.js', 'game/foodcourt.js', 'game/fests.js', 'game/fitout.js', 'game/dishup.js', 'game/might.js'].map(load));
  const random = dice(Number(seedOf) * 977), save = saves.defaultSave(), life = lifeOf.createLife({ data, getSave: () => save, keep() {}, random }), on = life.callbacks;
  const road = data.STAGE_ORDER.filter((id) => data.STAGES[id]?.levels?.length).flatMap((stageId) => data.STAGES[stageId].levels.map((level, i) => ({ stageId, level, code: `${data.STAGE_ORDER.indexOf(stageId) + 1}-${i + 1}` })));
  life.begin(save);
  on.chooseWho('chen');
  if (FULL) cards.openCard(save, data, clock, 'life');
  if (MONTH) cards.openCard(save, data, clock, 'month');

  // all the coins that came in, day by day
  let coins = save.coins, earned = 0;
  Object.defineProperty(save, 'coins', { enumerable: true, get: () => coins, set: (value) => { if (value > coins) earned += value - coins; coins = value; } });
  /** He saves up what an event will ask for, once he has seen the first one. */
  const has = (id) => fests.FESTS.some((one) => one.id === id);                // 建筑节 may be gone: then nothing is kept for it
  const turn = () => { const at = fests.festAt(save, clock); return at?.begun ? fests.FESTS[at.at].id : fests.festShown(save, clock) ? 'soon' : null; };

  /** Everything there is to take, to spend and to arrange. */
  let ate = '';
  function tidy(all) {
    life.begin(save);
    // three meals a day (MEALS=30: so much 体力 each), all of them eaten the same day
    if (Number(process.env.MEALS) && ate !== daily.dayOf(clock)) { ate = daily.dayOf(clock); daily.addStamina(save, data, clock, 3 * Number(process.env.MEALS)); }
    if (daily.dailyOpen(save, data)) { on.claimGift(); for (let i = 0; i < 4; i++) on.openChest(i); for (let i = 0; i < 5; i++) on.openWeekChest(i); }
    on.takeStarter(); on.startTrial(); on.takeLogin();
    // whoever has a card gets everything once more, twice a day, without an advertisement (ads.js)
    if (MONTH) for (const place of ['stamina', 'coins', 'ticket']) for (let i = 0; i < 2; i++) on.takeAd(place);
    if (save.login.cards) on.chooseCards(guard.menuOf(save, data).find((id) => dishup.DISH[id]) ?? 'ckt');
    if (!all) return;
    if (mail.mailState(save, data, clock).letters.length) on.takeMail();
    const event = turn(), now = (id) => event === null || event === id || !has(id);
    for (let i = 0; i < 3; i++) on.swapCoins(-1);
    if (MONTH && !cards.cardOn(save, 'month', clock)) cards.openCard(save, data, clock, 'month');
    if (FULL) {
      // the stamina of the day, in diamonds bought for it
      while (daily.snacksLeft(save, clock) > 0) { save.gems += daily.STAMINA.snack.gems; if (!on.buySnack().ok) { save.gems -= daily.STAMINA.snack.gems; break; } }
      while (delivery.ticketShop(save, clock).left > 0) { const { gems } = delivery.ticketShop(save, clock); save.gems += gems; if (!on.buyTicket().ok) { save.gems -= gems; break; } }
    }
    // the 头家: what the gear asks for first, evenly, then speed
    for (const id of ['strength', 'charm', 'agility', 'craft', 'energy']) on.train(id, Math.max(0, Math.min(50, hero.heroLevel(save).level) - hero.ownPoints(save, id)));
    on.train('agility', 99); on.trainAll();
    on.raiseTalent();
    for (const slot of ['wok', 'outfit']) while (on.raiseGear(slot).ok);
    for (const id of collection.openSkills(save, data)) while (collection.upgradeSkill(save, id).ok);
    // 食材卡 and coins into the dishes: first those he takes along to 外卖, then the lowest; never more than half of what he has
    if (collection.craftOpen(save, data)) for (let more = true; more;) { const along = guard.menuOf(save, data), one = Object.keys(save.kit.dishes).map((id) => ({ id, ...dishup.dishInfo(save, id, data) })).filter(({ ready, coins: price }) => ready && price * 2 <= save.coins).sort((a, b) => along.includes(b.id) - along.includes(a.id) || a.level - b.level)[0]; more = !!one && dishup.raiseDish(save, one.id, data).ok; }
    const open = business.shopsOpen(save, data).filter((id) => save.shops[id]);
    for (const id of open) on.collectShop(id);
    for (const job of staff.jobsState(save, clock).slice().reverse()) if (job.ready) on.collectErrand(job.index);
    // 钻石 go into the better kind of draw, coins into the shops, then into staff and bags
    while (now('hire') && staff.hireOpen(save) && save.gems >= 300 + 30 && on.hireStaff(1, 'gems').ok);
    if (event !== 'skill' || !has('build')) for (const id of [...open].reverse()) while (on.improveShop(id).ok);          // in the week before 建筑节 the coins wait for it
    // level after level into the shop that is furthest behind
    const filled = (id) => { const own = save.shops[id].fit, need = (k) => fit.needsOf(own.lv + k); let k = 1; const left = { ...own.in }; while (k < 99 && need(k).every(({ id: what, need: n }) => (left[what] = (left[what] ?? 0) - n) >= 0)) k++; return own.lv + k; };
    if (now('build')) for (let more = true; more;) { more = false; for (const id of [...open].sort((a, b) => filled(a) - filled(b))) if (on.fitPut(id).ok) { more = true; break; } }
    for (const id of open) while (on.fitDone(id).ok);
    for (const letter of ['S', 'A']) while (save.fest.picks[letter] > 0 && on.festPick(letter, save.fest.n % 12).ok);
    const price = collection.drawPrice(save, data), waiting = [...open.map((id) => business.shopState(save, id, clock).next).filter((next) => next?.ready).map(({ cost }) => cost), ...open.map((id) => fit.fitState(save, id, clock)).filter(({ full }) => full).map(({ coins: price }) => price)], keep = (waiting.length ? Math.min(...waiting) : 0) + Math.min(0, 0);
    for (const [id, draw] of [now('hire') && staff.hireOpen(save) && ['hireTop', () => on.hireStaff(1, 'gems')], now('hire') && staff.hireOpen(save) && ['hire', () => on.hireStaff(1)], now('skill') && ['shardTicket', () => on.drawShards(1)], ['bagTicket', () => on.openBags(1)]].filter(Boolean)) while (staff.stockOf(save, id) > 0 && draw().ok);
    on.festTake();
    // who has five stars becomes an SS: what is missing of 厨神令 comes from the shop of the event, before anything else there
    const five = save.staff.list.filter((one) => one.grade === staff.SS - 1 && (one.up ?? 0) >= staff.RISE.stars && save.staff.list.filter(({ grade }) => grade === staff.SS).length < 5)[0];
    if (five) { while (!staff.riseState(save, five.id).ready && on.festBuy('token').ok); on.riseStaff(five.id); }
    else {
      // 金锤子 out of the shop for whoever stands still for want of them
      if (!has('build')) for (const id of open) { const { full, hammers } = fit.fitState(save, id, clock); while (full && hammers && staff.stockOf(save, 'hammer') < hammers.need && on.festBuy('hammer').ok); }
      while (on.festBuy('hireTop').ok);
    }
    // the 燕窝 are kept for an S as soon as there are people enough for one
    while (on.mergeStaff(3).ok);
    const above = staff.mergeState(save)[3], saves4 = above.have >= above.need && above.same.have >= above.same.need;
    for (const grade of saves4 ? [0, 1] : [0, 1, 2]) while (on.mergeStaff(grade).ok);
    // only what is left after that buys more people: a house full of B has no room for the draws of 招聘节
    if (open.length) for (let i = 0; i < 30 && save.staff.list.length < 90 && save.coins - keep > price * 14 + 40000 && on.hireStaff(10).ok; i++);
    // stars: first the S who has most of them
    for (let more = true; more;) { more = false; for (const one of save.staff.list.filter(({ grade, up = 0 }) => (grade === 4 && up < staff.RISE.stars) || grade === 5).sort((a, b) => a.grade - b.grade || (b.up ?? 0) - (a.up ?? 0))) if (staff.starReady(save, one.id) && on.starStaff(one.id, staff.starFill(save, one.id)).ok) { more = true; break; } }
    for (const id of open) on.arrangeStaff(id);
    for (const errand of staff.errandsToday(save, clock)) { const one = staff.freeStaff(save).sort((a, b) => a.grade - b.grade)[0]; if (one && !errand.sent) on.sendStaff(errand.id, one.id); }
    if (MONTH && on.takeAd('errand', 'nest').ok) { const one = staff.freeStaff(save).sort((a, b) => a.grade - b.grade)[0]; if (one) on.sendStaff('nest', one.id); }
    on.guardLook(); on.guardBest(); on.guardTrainAll();
  }
  const today = {}, got = [];
  const next = () => {
    const open = road.filter(({ level }) => saves.isUnlocked(save, level.id, data));
    const left = ({ level }) => !level.boss || guests.guestState(save, clock, level).left > 0;
    return open.find((one) => (save.stars[one.level.id] ?? 0) < 3 && (today[one.level.id] ?? 0) < TRIES && left(one)) ?? open.filter(({ level }) => level.boss).slice(-6).find(left) ?? open.filter(({ level }) => !level.boss).at(-1);
  };
  /** Plays one level the way main.js does; the seconds it took. */
  function kitchen(one) {
    const { stageId, level } = one, loadout = saves.computeLoadout(save, stageId, data);
    collection.addKit(loadout, save, stageId, data); hero.addHero(loadout, save, data);
    const powers = collection.levelPowers(save, level, data, {}, { now: clock }), result = sims.playLevel({ level, stage: data.STAGES[stageId], loadout, seed: Math.floor(random() * 1e9), ...HANDS, powers, skillSense: HANDS.sense });
    for (const gift of result.gifts) collection.keepGift(save, gift);
    for (const id of result.friends) collection.befriend(save, id);
    const starsBefore = { ...save.stars }, reward = saves.applyResult(save, level.id, result);
    clock += (result.time + PAGES) * 1000;
    life.finished({ level, stageId, starsBefore, result, reward, packets: result.gifts.length, skills: 1 });
    today[level.id] = (today[level.id] ?? 0) + 1;
    // the kitchen of this venue first: always the cheapest step
    for (let more = true; more;) { const step = saves.upgradesOn(save, stageId, data).filter(({ id }) => id !== 'rack').map(({ id }) => ({ id, ...saves.upgradeState(save, stageId, id, data) })).filter(({ nextCost, affordable }) => nextCost !== null && affordable).sort((a, b) => a.nextCost - b.nextCost)[0]; more = !!step; if (step) { life.spent(step.nextCost); saves.buyUpgrade(save, stageId, step.id, data); } }
    return result.time + PAGES;
  }
  /** One run of 外卖守店 on the stage that comes next, or the one before when he lost twice. */
  let lost = 0;
  const arrived = {};
  function altar(day) {
    on.guardLook(); on.guardTrainAll(); on.guardBest(); save.guard.menu = [];
    const stage = guard.nextStage(save), set = guard.setUp(save, data, stage, Math.floor(random() * 1e9), clock), fits = set.menu.map(({ id }) => id).filter((id) => id !== guide.BASE && guide.attacks(id)), team = guard.teamOf(save);
    if (!on.guardStart().ok) return 0;
    arrived[stage] ??= mights.mightOf(save, data).fight;      // 建议战斗力 (guard-data.js STAGES.might) is made of this
    const due = hero.heroLevel(save).level >= between(PACE, stage), result = held ? { stage, won: due, rep: due ? set.rep / 2 : 0, full: set.rep, stars: due ? 2 : 0, rounds: due ? 1 : 0.7, of: 1, seconds: 300, sent: 300, best: 60, bosses: guide.bossOf(stage) && due ? 1 : 0, late: 9, counter: 900, orders: 300, tips: 0 }
      : playGuard({ run }, { ...set, focus: fits[lost % Math.min(3, fits.length)], aims: 1 });
    on.guardDone(result);
    lost = result.won ? 0 : lost + 1;
    got.push({ day, hero: hero.heroLevel(save).level, stage, power: team.power, rep: team.rep, won: result.won, left: Number((result.rep / result.full).toFixed(2)), rounds: result.rounds, of: result.of, seconds: Math.round(result.seconds), food: Number((set.menu.reduce((sum, { id }) => sum + dishup.dishLevel(save, id), 0) / set.menu.length).toFixed(1)), skill: Number((set.skills.reduce((sum, { grade }) => sum + grade, 0) / Math.max(1, set.skills.length)).toFixed(1)) });
    clock += (result.seconds + PAGES) * 1000;
    return result.seconds + PAGES;
  }

  const rows = [];
  for (let day = 1; day <= Number(days); day++) {
    for (const id of Object.keys(today)) delete today[id];
    let time = 0, plays = 0, runs = 0, swept = 0, away = 0;      // away: the time of 外卖, at most six tenths of what he has while there is stamina to cook with (who buys tickets would do nothing else)
    SITS.forEach((at, i) => {
      clock = Math.max(clock, MONDAY + (day - 1) * DAY + at * HOUR);
      const until = (Number(hours) * 3600 * (i + 1)) / SITS.length;
      tidy(true);
      // 美食中心: a run at each sitting that still brings a 技能碎片券, the first of a day with the menu of the day
      while (court.courtOpen(save, data) && court.ticketsLeft(save, clock) > 0 && life.payForLevel()) { const first = court.ticketsLeft(save, clock) === court.COURT.tickets.runs, { runs: spent } = daily.today(save, clock); spent.foodcourt = (spent.foodcourt ?? 0) + 1; staff.addStock(save, 'shardTicket', first ? 2 : 1); if (random() < court.COURT.tickets.scroll) staff.addStock(save, 'scroll', 1); time += 240; clock += 240000; }
      while (time < until) {
        const cooks = daily.staminaState(save, data, clock).have >= daily.STAMINA.level;
        if ((away < until * 0.6 || !cooks) && guard.guardOpen(save, data).open && delivery.ticketState(save, clock).have > 0) { const took = altar(day); if (took) { time += took; away += took; runs++; tidy(false); continue; } }
        if (!life.payForLevel()) { if (save.gems >= 10 && on.buySnack().ok) continue; break; }       // no stamina: a snack for 钻石, or he puts the phone away
        time += kitchen(next()); plays++; tidy(plays % 6 === 0);
      }
      // what is left of the stamina: big guests for their cards, then the furthest levels there are
      if (FULL) for (const { level } of [...road].reverse().sort((a, b) => (b.level.boss ? 1 : 0) - (a.level.boss ? 1 : 0))) { const { ready, times, has } = pass.sweepState(save, data, clock, level); if (!has || daily.staminaState(save, data, clock).have < daily.STAMINA.level) break; if (ready && times > 0 && on.sweep(level.id, times).ok) { swept += times; clock += 6000; } }
      tidy(true);
    });
    const passed = road.filter(({ level }) => save.stars[level.id] > 0), full = road.findIndex(({ level }) => save.stars[level.id] !== 3), team = guard.teamOf(save);
    rows.push({ event: turn(), points: save.fest.points, fits: Object.values(save.shops).map((shop) => shop.fit?.lv ?? 0), hammer: staff.stockOf(save, 'hammer'), day, might: mights.mightOf(save, data).total, level: hero.heroLevel(save).level, passed: passed.at(-1)?.code ?? '-', count: passed.length, full: full < 0 ? road.at(-1).code : full ? road[full - 1].code : '-', three: road.filter(({ level }) => save.stars[level.id] === 3).length, stage: save.guard.stage, power: team.power, rep: team.rep, staff: staff.GRADES.map((_, grade) => save.staff.list.filter((one) => one.grade === grade).length).join('/'), shops: Object.values(save.shops).map(({ lv }) => lv).join('/'), plays, swept, xp: save.hero.xp, gear: [save.kit.gear.wok ?? 0, save.kit.gear.outfit ?? 0], ups: save.staff.list.filter(({ grade }) => grade === 4).map(({ up = 0 }) => up).sort((a, b) => b - a), food: Object.values(save.kit.grades).reduce((sum, grade) => { sum[grade]++; return sum; }, [0, 0, 0]), skills: Object.values(save.kit.skillLv), talent: save.hero.talent, attributes: Object.fromEntries(Object.entries(hero.attributes(save, data)).map(([id, { total }]) => [id, total])), runs, minutes: Math.round(time / 60), coins: save.coins, gems: save.gems, earned, fit: Object.values(save.shops).map(({ fit: own }) => own?.lv ?? 0), event: turn(), points: save.fest.points, rounds: save.fest.rounds, stock: { ...save.stock } });
  }
  if (how === 'save') { save.delivery.tickets = 6; save.delivery.day = ''; console.log(JSON.stringify(save)); return; }      // for looking at the game with what he has
  if (how) { console.log(JSON.stringify({ hours: Number(hours), seed: Number(seedOf), rows, got, arrived })); return; }
  console.log(' 天  等级  主线过到(三星数)  一路满星到  外卖  战力   信誉  员工D/C/B/A/S  店铺等级  关数 扫荡 守店 分钟  金币  钻石');
  for (const r of rows) console.log([String(r.day).padStart(3), String(r.level).padStart(4), `${r.passed} (${r.three}/${r.count})`.padStart(16), r.full.padStart(8), String(r.stage).padStart(5), String(r.power).padStart(6), String(r.rep).padStart(5), r.staff.padStart(14), r.shops.padStart(10), String(r.plays).padStart(4), String(r.swept).padStart(4), String(r.runs).padStart(3), String(r.minutes).padStart(4), String(r.coins).padStart(7), String(r.gems).padStart(5)].join('  '));
})().catch((error) => { console.error(error); process.exit(1); });
