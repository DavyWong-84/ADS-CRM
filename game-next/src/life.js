// What happens between the levels: the callbacks of the home page and its sheets (stamina, the gift
// of the day, tasks and chests, the shops that trade, the 头家's points and gear), and what a level
// costs and brings. The rules are in game/; main.js hands the results to the screens.
import * as hero from './game/hero.js';
import * as daily from './game/daily.js';
import { collect, improveShop, openShops, closeUnfinished, shopState } from './game/business.js';
import { roundChest, shardGift, keepGift, drawPrice, drawShards, bringSkill, sureLook, openBags, findPieces } from './game/collection.js';
import * as staff from './game/staff.js';
import { findMaterials, findHammers, findEmbers, putIn, finishFit, wearShopLook } from './game/fitout.js';
import { carryTools, cheapestSteps, buyUpgrade } from './game/save.js';
import { countOver, takeMail } from './game/mail.js';
import * as fests from './game/fests.js';
import { rankLetter, standing } from './game/ranks.js';
import { board } from './game/rankboard.js';
import { FESTS_SHOWN, RANK_SHOWN, DISH_SHOWN, MORE_SHOWN } from './upcoming.js';
import { learn, carryGrades, TOP, PER_COLOUR } from './game/dishup.js';
import { remember } from './game/records.js';
import { buyGood, swapCoins } from './game/gems.js';
import { takePresents } from './game/unlocks.js';
import { redeem } from './game/codes.js';
import { guestDone } from './game/guestbook.js';
import { AMA, leavesPage, pagesOf } from './game/grandma.js';
import { sweep, collectAll, sendAll } from './game/pass.js';
import { CARD_IDS, turnOn, openCard, startTrial } from './game/cards.js';
import { beginStarter, takeStarter } from './game/starter.js';
import { takeAd } from './game/ads.js';
import { takeLogin, chooseCards } from './game/login.js';
import { takeTicket, returnTicket, buyTicket } from './game/delivery.js';
import { GUARD, forceAt } from './game/guard-data.js';
import { SKILL_ORDER } from './game/powers.js';
import { COURT, courtOpen, learnedDishes } from './game/foodcourt.js';
import { renameShop } from './game/shopname.js';
import { takeDeed } from './game/deeds.js';
import { eatMeals } from './game/meals.js';
import { buyOffer, buyShelf } from './game/offers.js';
import { applyCoin, sweepCoin } from './game/coinrun.js';
import * as guard from './game/guard.js';

const HOUR = 3600000;
// 试玩版: with what somebody comes to the stages of the 外卖 after these, a little better off than by playing, so that they can be won:
// [up to this stage, level of the 头家, grade of the people, their stars, levels of the shops and their 装修, of the dishes, of the skills]
const FAR = [[10, 18, 2, 0, 3, 8, 8], [20, 28, 3, 0, 4, 18, 28], [30, 40, 4, 0, 7, 28, 40], [40, 50, 4, 2, 9, 34, 52], [50, 60, 4, 4, 11, 38, 60], [60, 70, 4, 6, 13, 42, 66], [80, 90, 4, 8, 16, 46, 74], [99, 100, 4, 10, 20, 50, 80]];

/**
 * @param {object} ctx  data, getSave(), keep() stores the save and redraws what shows it
 * @returns callbacks (`on` in the UI). Those that change something return the result of the rule,
 *   { ok, reason?, ... }; the save is stored by then. They make no sound: the screens do.
 */
export function createLife({ data, getSave, keep, random = Math.random }) {
  const now = () => daily.clock(getSave());
  const noted = (counts, dishes) => {
    remember(getSave(), counts, dishes);
    return daily.note(getSave(), data, now(), counts);
  };
  // runs a rule on the save, counts what it is worth for the daily tasks, stores
  const run = (rule, counts) => {
    countOver(getSave(), data, now());         // before anything touches the stamina
    const res = rule(getSave());
    if (!res.ok) return res;
    const done = counts ? noted(counts(res)) : null;
    keep();
    // what the tasks brought is experience of the same moment: the window names all of it
    return done?.tasks.length ? { ...res, ...(res.xp > 0 && done.xp ? { xp: res.xp + done.xp.xp } : {}), tasks: done.tasks } : res;
  };

  /** 菜升级: what he has cooked he knows, and it has a level from then on. True when there is a new one. */
  const learned = (save) => DISH_SHOWN && learn(save, learnedDishes(save, data));

  // 活动 (game/fests.js): the page turns before anything is counted; points(res) = what the rule brought, by kind
  const settle = (save) => {
    if (!FESTS_SHOWN) return false;
    const { from, n, points } = save.fest, others = RANK_SHOWN && from && points > 0 && fests.festAt(save, now()).n !== n ? board(save, now(), { over: true }) : null, turned = fests.settleFest(save, data, now());
    // 排名: only the made-up board knows the place by itself; the real one will say it
    const letter = others && turned ? rankLetter(n, standing(others, { points }).mine?.place ?? 0, daily.dayOf(now())) : null;
    if (letter) save.mail.box = [...save.mail.box, letter];
    return turned;
  };
  const pointed = (rule, points) => (save) => { settle(save); const res = rule(save); return res.ok && FESTS_SHOWN ? { ...res, fest: fests.festCount(save, now(), points(res)) } : res; };

  // A change of the team of a shop: what its till holds was earned with the team that stood there, so it
  // goes to the purse first, and only the time from now on counts with the new team.
  const banked = (save, stageId, before, change) => {
    const res = change();
    if (!res.ok || !before || before.till <= 0) return res;
    save.coins += before.till;
    save.shops[stageId].at = now();
    return { ...res, coins: before.till };
  };

  // A card of a member (game/cards.js) with what it gives at once. For now only 试玩版 asks for it.
  const buyCard = (save, id) => openCard(save, data, now(), id);

  const callbacks = {
    now,
    claimGift: () => run((save) => daily.takeGift(save, data, now(), random)),
    openChest: (index) => run((save) => daily.openChest(save, data, now(), index, random)),
    openWeekChest: (index) => run((save) => daily.openWeekChest(save, data, now(), index, random)),
    buyGood: (id) => run((save) => buyGood(save, data, now(), id, random)),
    // 礼包码 (game/codes.js): what was typed, as it was typed
    redeemCode: (text) => run((save) => { const res = redeem(save, data, now(), random, text); if (res.ok) learned(save); return res; }),
    buySnack: () => run((save) => daily.buySnack(save, data, now())),
    swapCoins: () => run((save) => swapCoins(save, now())),
    takeMail: () => run((save) => takeMail(save, data, now())),
    drawShards: (count) => run(pointed((save) => drawShards(save, count, data, random), () => ({ draw: count })), () => ({ draw: count })),
    openBags: (count) => run((save) => openBags(save, count, data, random, { lucky: FESTS_SHOWN ? fests.luckyGift : null })),
    festTake: (only = null) => run((save) => fests.takeFest(save, data, now(), random, only)),
    festPick: (letter, face) => run((save) => fests.choosePick(save, random, letter, face)),
    festBuy: (id) => run((save) => fests.buyScore(save, now(), id, random)),
    bringSkill: (id) => run((save) => bringSkill(save, id)),
    // 终身卡 (game/pass.js)
    sweep: (levelId, times, card = false) => {
      const level = data.STAGE_ORDER.flatMap((id) => data.STAGES[id].levels).find(({ id }) => id === levelId);
      const res = run((save) => sweep(save, data, now(), random, level, times, card), (done) => ({ play: done.times, win: done.times, serve: done.served, star3: done.times, guest: level.boss ? done.times : 0 }));
      if (res.ok && takePresents(getSave(), data, now(), random).length) keep();
      return res;
    },
    collectAll: () => run((save) => collectAll(save, data, now()), ({ shops }) => ({ income: shops.length })),
    sendAll: () => run((save) => sendAll(save, now(), data)),
    collectShop: (id) => run((save) => collect(save, id, now()), () => ({ income: 1 })),
    improveShop: (id) => run(pointed((save) => improveShop(save, id, now()), () => ({ level: 1 })), ({ price }) => ({ spend: price })),
    // 装修 (game/fitout.js): what the till holds was earned before the shop brought in more
    fitPut: (id) => run(pointed((save) => putIn(save, id, now()), ({ put }) => put)),
    fitDone: (id) => run((save) => banked(save, id, shopState(save, id, now()), () => finishFit(save, id, now())), ({ price }) => ({ spend: price })),
    shopLook: (id, look) => run((save) => wearShopLook(save, id, look)),
    shopName: (id, name) => run((save) => renameShop(save, data, id, name)),
    buyTicket: () => run((save) => buyTicket(save, now())),
    chooseWho: (who) => run((save) => { const res = hero.choose(save, who); if (res.ok) beginStarter(save, now()); return res; }),
    takeStarter: () => run((save) => takeStarter(save, data, now(), random)),
    startTrial: () => run((save) => startTrial(save, now())),
    takeAd: (place, what) => run((save) => takeAd(save, data, now(), place, what)),
    chooseCards: (id) => run((save) => chooseCards(save, data, id)),
    takeLogin: () => run((save) => takeLogin(save, data, now(), random), () => ({ gift: 1 })),
    train: (attr, count) => run((save) => hero.train(save, data, attr, count)),
    trainAll: () => run((save) => hero.trainAll(save, data)),
    retrain: () => run((save) => hero.retrain(save)),
    raiseGear: (slot) => run((save) => hero.raiseGear(save, slot)),
    raiseTalent: () => run((save) => hero.raiseTalent(save), ({ price }) => ({ spend: price })),
    // staff (game/staff.js)
    hireStaff: (count, how = 'coins') => run(pointed((save) => { const res = staff.hire(save, drawPrice(save, data), random, count, how); return res.ok ? { ...res, list: res.list.map((one) => { if (!one.look) return one; const gift = sureLook(save); keepGift(save, gift); return gift; }) } : res; }, ({ price }) => (how === 'gems' ? { hireTop: count } : price ? {} : { hire: count })), ({ price }) => (how === 'coins' && price ? { spend: price } : { hire: count })),
    mergeStaff: (grade, face, picked, card, lead) => run((save) => staff.merge(save, grade, face, picked, card, lead), ({ price }) => ({ spend: price })),
    starStaff: (id, picks) => run((save) => staff.starUp(save, id, picks), ({ price }) => ({ spend: price })),
    riseStaff: (id) => run((save) => { const before = staff.whereabouts(save, id)?.post; return banked(save, before, before ? shopState(save, before, now()) : null, () => staff.rise(save, id)); }, ({ price }) => ({ spend: price })),
    lockStaff: (id, lock) => run((save) => staff.lockMember(save, id, lock)),
    postStaff: (stageId, id) => run((save) => { const shop = shopState(save, stageId, now()); return shop ? banked(save, stageId, shop, () => staff.post(save, stageId, id, shop.level)) : { ok: false, reason: 'closed' }; }),
    arrangeStaff: (stageId) => run((save) => { const shop = shopState(save, stageId, now()); return shop ? banked(save, stageId, shop, () => staff.arrange(save, stageId, shop.level)) : { ok: false, reason: 'closed' }; }),
    unpostStaff: (id) => run((save) => { const stageId = staff.whereabouts(save, id)?.post; return banked(save, stageId, stageId ? shopState(save, stageId, now()) : null, () => staff.unpost(save, id)); }),
    sendStaff: (taskId, id) => run((save) => staff.sendOut(save, now(), taskId, id)),
    // back from an errand: skill shards and stamina are booked here, the rest by the rule
    collectErrand: (index) => run((save) => {
      const res = staff.collectJob(save, now(), index, drawPrice(save, data));
      if (!res.ok) return res;
      const gifts = res.gifts.map(({ what, count }) => {
        if (what === 'shards') { const gift = shardGift(save, data, random, count); keepGift(save, gift); return { what, count, skill: gift.skill }; }
        if (what === 'stamina') daily.addStamina(save, data, now(), count);
        return { what, count };
      });
      return { ...res, gifts };
    }),
    // 外卖守店 (game/guard.js): a run is paid with a ticket; whoever minds a shop learns while the player is away
    guardLook: () => { if (guard.settlePosts(getSave(), now())) keep(); },
    guardStart: () => run((save) => takeTicket(save, now())),
    guardBack: () => run((save) => returnTicket(save, now())),
    guardDone: (result) => run((save) => ({ ok: true, ...guard.applyGuard(save, random, result, now()) }), () => ({ guard: result.won ? 1 : 0 })),
    // Davy's second batch: 成就, 三餐, 关卡礼包, the shelf for the week and the month, 礼包 of an event, 金币挑战
    takeDeed: (id) => run((save) => takeDeed(save, id)),
    eatMeals: (index = null) => run((save) => eatMeals(save, data, now(), index)),
    buyOffer: (at) => run((save) => buyOffer(save, at)),
    buyShelf: (which, id) => run((save) => buyShelf(save, now(), which, id)),
    buyPack: (id) => run((save) => { settle(save); return fests.buyPack(save, now(), id); }),
    coinDone: (result) => run((save) => ({ ok: true, ...applyCoin(save, result, now()) })),
    coinSweep: () => run((save) => sweepCoin(save, now())),
    guardDish: (id, instead, stage) => run((save) => guard.chooseDish(save, data, id, instead, stage)),
    guardStrike: (id, instead) => run((save) => guard.chooseStrike(save, data, id, instead)),
    guardSkill: (id, stage) => run((save) => guard.chooseSkill(save, id, stage)),
    guardBest: () => run((save) => guard.placeBest(save)),
    guardPlace: (index, id) => run((save) => guard.placeGuard(save, index, id)),
    guardTrain: (id, attr, count) => run((save) => guard.trainStaff(save, id, attr, count)),
    guardTrainAll: () => run((save) => guard.trainTeam(save)),
    guardUntrain: (id) => run((save) => guard.untrain(save, id)),
    /** 带教 (ui/showme.js): these have been told. */
    told: (keys) => run((save) => { for (const key of keys) save.seen[key] = true; return { ok: true }; }),
    /** Something is shown to the player once: true the first time it is asked for. */
    firstTime: (key) => {
      const { seen } = getSave();
      if (seen[key]) return false;
      seen[key] = true;
      keep();
      return true;
    },
  };

  /* ------------------------------------------------- 试玩版: things to try */
  // Turns the clock forward, or gives what would take days to earn.
  const TRY = {
    // every level and page is open, the first venue is done and trades, and there is something to build up with
    open: (save) => {
      save.settings.unlockAll = true;
      for (const { id } of data.STAGES[data.STAGE_ORDER[0]].levels) save.stars[id] = Math.max(2, save.stars[id] ?? 0);
      save.hero.xp = Math.max(save.hero.xp, hero.xpFor(12));
      TRY.coins(save); TRY.pieces(save); TRY.stock(save);
      openShops(save, data, now());
    },
    hour: (save) => { save.skip += HOUR; },
    day: (save) => { save.skip += 24 * HOUR; },
    levels: (save) => {
      save.hero.xp = hero.xpFor(Math.min(hero.topLevel(save), hero.heroLevel(save).level + 10));
    },
    pieces: (save) => { for (const slot of ['wok', 'outfit']) save.kit.pieces[slot] = (save.kit.pieces[slot] ?? 0) + 100; },
    coins: (save) => { save.coins += 1000000; },
    gems: (save) => { save.gems += 3000; },
    stock: (save) => { for (const id of staff.MATERIAL_IDS) staff.addStock(save, id, { brick: 100, wood: 40, tile: 60, neon: 15 }[id]); staff.addStock(save, 'hammer', 10); staff.addStock(save, 'scroll', 10); },
    fest: (save) => { settle(save); const at = fests.festAt(save, now()); save.fest.from = fests.shift(save.fest.from, at.begun ? -(fests.FEST.days - fests.dayIn(save, now())) : -Math.ceil(at.left / 86400)); settle(save); },      // on to the next event, the first one if none has begun
    tickets: (save) => { for (const id of ['hire', 'hireTop', 'shardTicket', 'bagTicket']) staff.addStock(save, id, 10); },
    who: (save) => { save.hero.who = null; },
    // the next of them who is no SS yet, ready to become one: with five stars, and what it asks
    high: (save) => readyFor(save, 0, staff.HIDDEN.from), secret: (save) => readyFor(save, staff.HIDDEN.from, staff.FACES),
    // every SS of his with all its stars; who has none yet gets an ordinary one and a hidden one to look at
    shine: (save) => {
      const high = () => save.staff.list.filter((one) => one.grade === staff.SS);
      if (!high().length) for (const [from, to] of [[0, staff.HIDDEN.from], [staff.HIDDEN.from, staff.FACES]]) { const one = readyFor(save, from, to); if (one) one.grade = staff.SS; }
      for (const one of high()) one.up = staff.HIGH_STARS.most;
    },
    pass: (save) => { if (save.pass.life) save.pass.life = false; else buyCard(save, 'life'); },
    month: (save) => buyCard(save, 'month'),
    stamina: (save) => { daily.addStamina(save, data, now(), 60); },
    ama: (save) => { if (save.seen.amaCome) { delete save.seen.amaCome; delete save.seen.ama; } else save.seen.amaCome = true; },
    happens: (save) => { if (save.seen.happensAlways) delete save.seen.happensAlways; else save.seen.happensAlways = true; },
    // ten stages on, with the 头家, the people and the ingredients of those who come that far by playing
    delivery: (save) => {
      const own = save.guard, to = Math.min(99, own.stage + 10), [, level, rank, up, lv, cooked, skilled] = FAR.find(([stage]) => stage >= to), ask = forceAt(to + 1);
      own.stage = to; own.lost = 0; save.delivery.tickets += 5;
      save.hero.xp = Math.max(save.hero.xp, hero.xpFor(Math.min(hero.topLevel(save), level)));
      if (!DISH_SHOWN) for (const { recipes } of data.STAGE_ORDER.flatMap((id) => data.STAGES[id].levels)) for (const one of recipes.flatMap((id) => data.RECIPES[id].steps)) save.kit.grades[one] = Math.max(save.kit.grades[one] ?? 0, to < 20 ? 1 : 2);
      // a venue is behind him for every twenty stages, with all the tools that are on sale by then
      const behind = data.STAGE_ORDER.slice(0, Math.min(4, 1 + Math.floor(to / 20))), { coins } = save;
      for (const id of behind) for (const one of data.STAGES[id].levels) save.stars[one.id] = Math.max(2, save.stars[one.id] ?? 0);
      openShops(save, data, now());
      for (const id of behind) { save.coins = 1e12; for (const step of cheapestSteps(save, id, data)) buyUpgrade(save, id, step.id, data); }
      save.coins = coins; if (DISH_SHOWN) { learned(save); for (const id of Object.keys(save.kit.dishes)) save.kit.dishes[id] = Math.max(save.kit.dishes[id], cooked); }
      for (const shop of Object.values(save.shops)) { shop.lv = Math.max(shop.lv, lv); if (shop.fit) shop.fit.lv = Math.max(shop.fit.lv, lv); }
      for (const id of SKILL_ORDER) save.kit.skillLv[id] = Math.max(save.kit.skillLv[id] ?? 0, skilled);
      const perks = Object.keys(staff.PERKS), there = () => guard.teamOf(save).list.filter((one) => one && !one.temp);
      const faces = staff.STAFF_NAMES.map((_, face) => face).filter((face) => guard.canGuard({ face })), count = (face) => guard.guards(save).filter((one) => one.face === face).length;
      for (let i = 0; there().length < guard.teamOf(save).places && i < 30; i++) staff.recruit(save, { grade: rank, perk: perks[i % perks.length], face: faces.reduce((a, b) => (count(b) < count(a) ? b : a)) });
      for (const one of there()) { one.grade = Math.max(one.grade, rank); if (one.grade === 4 && up) one.up = Math.max(one.up ?? 0, up); }
      const short = () => { const { force } = guard.teamOf(save); return force.hit < ask.hit * 1.05 || force.trust < ask.trust * 1.05; };
      for (let i = 0; short() && i < 400; i++) { for (const one of there()) one.gx = (one.gx ?? 0) + 60; guard.trainTeam(save); }
    },
    // every dish he knows, up to its next colour and one level into it
    dishes: (save) => { learned(save); for (const [id, lv] of Object.entries(save.kit.dishes)) save.kit.dishes[id] = Math.min(TOP, (Math.floor((lv - 1) / PER_COLOUR) + 1) * PER_COLOUR + 1); },
    cards: (save) => { for (const { recipes } of data.STAGE_ORDER.flatMap((id) => data.STAGES[id].levels)) for (const one of new Set(recipes.flatMap((id) => data.RECIPES[id].steps))) save.kit.cards[one] = Math.max(save.kit.cards[one] ?? 0, 500); },
    // back to the first stage: everything else stays
    again: (save) => { save.guard.stage = 0; save.guard.lost = 0; save.guard.stars = {}; save.delivery.tickets += 5; },
  };
  function readyFor(save, from, to) {
    const all = save.staff.list, face = Array.from({ length: to - from }, (_, i) => from + i).find((who) => !all.some((one) => one.face === who && (one.grade === staff.SS || (one.grade === staff.SS - 1 && one.up >= staff.RISE.stars)))) ?? from;
    const one = all.find((who) => who.face === face && who.grade === staff.SS - 1) ?? staff.recruit(save, { grade: staff.SS - 1, perk: 'keeper', face }), { id, count } = from ? staff.RISE.hidden : staff.RISE.twelve;
    if (one) one.up = Math.max(one.up ?? 0, staff.RISE.stars);
    staff.addStock(save, id, count); save.coins += 1000000;
    return one;
  }
  callbacks.tryOut = (what) => { TRY[what](getSave()); keep(); };

  /* ------------------------------------------------------------ a level */

  /** Before anything is shown: saves from before all this, and venues that trade by now. True when the save was changed. */
  function begin(save) {
    // the day the player began; for those who have played before it was written down: three levels were a day
    const dated = !save.since;
    if (dated) save.since = daily.dayOf(now() - 24 * HOUR * Math.min(30, Math.floor(Object.values(save.stars).filter((stars) => stars > 0).length / 3)));
    const caught = hero.heroCatchUp(save), closed = closeUnfinished(save);
    // whoever has played before there was a home page is told once what is new (ui/news.js)
    const told = save.seen.home === true;
    if (!told) {
      save.seen.home = true;
      if (Object.values(save.stars).some((stars) => stars > 0) && !save.seen.newsDue) save.seen.newsDue = save.seen.newsHome = true;
    }
    const turned = settle(save), tooled = carryTools(save, data), graded = DISH_SHOWN && carryGrades(save), knows = learned(save);
    const opened = openShops(save, data, now()).length > 0, begun = beginStarter(save, now());
    // nobody minds a venue twice: those who did from before that rule are free again, and what they earned is paid
    const parted = Object.keys(save.staff.posts).filter((stageId) => banked(save, stageId, shopState(save, stageId, now()), () => staff.partTwins(save, stageId)).ok).length > 0;
    // the testers' code was used before the cards were in it
    const carded = !!save.seen['code:tester1'] && !save.pass.life;      // (nothing is drawn yet: main.js keeps the save)
    if (carded) for (const id of CARD_IDS) turnOn(save, now(), id);
    // what opened before there were presents for it: given without a word
    return takePresents(save, data, now(), random).length > 0 || opened || caught || closed || parted || dated || begun || carded || turned || tooled || graded || knows || !told;
  }

  /** Takes the stamina for a level; false (and nothing taken) when there is not enough. */
  const payForLevel = () => { countOver(getSave(), data, now()); return daily.spendStamina(getSave(), data, now()).ok; };
  const refundLevel = () => daily.addStamina(getSave(), data, now(), daily.STAMINA.level);
  const enough = () => daily.staminaState(getSave(), data, now()).have >= daily.STAMINA.level;

  /**
   * Books what a finished level means outside the kitchen; called after its stars and coins were booked.
   * @param {{ level, stageId, starsBefore, result, reward, packets: number, skills: number }} run  starsBefore: save.stars as they were
   * @returns {{ xp, from, to, points, tasks: string[], opened: string[], places: string[], chest: object|null, guest: object|null, page: object|null, presents: object[] }}  for the bill: levels
   *   before and after, venues that trade from now on, the names of the places that open now (外卖守店, 美食中心), collection.js roundChest, guestbook.js guestDone, the page 阿嬷 (grandma.js) gets: { have, need, came }, what came with something that opened (unlocks.js)
   */
  function opening(save) {
    const seen = (id) => { const told = save.seen['opening:' + id]; save.seen['opening:' + id] = true; return told; };
    return [guard.guardShown(save) && !seen('delivery') && save.guard.fed < 1 && GUARD.name, courtOpen(save, data) && !seen('court') && save.court.best < 1 && COURT.name].filter(Boolean);
  }
  function finished({ level, stageId, starsBefore, result, reward, packets, skills }) {
    const before = pagesOf(getSave(), data), leaves = leavesPage(getSave(), level);
    const save = getSave(), chest = roundChest(save, starsBefore, level.id, data, random), guest = guestDone(save, data, now(), random, level, result), found = result.stars > 0 && !level.endless && data.STAGES[stageId]?.levels.includes(level) ? [...findMaterials(save, stageId, random), ...(guest?.won ? [...findHammers(save, level, stageId, random), ...findEmbers(save, level, stageId, random)] : []), ...findPieces(save, random)] : [], from = hero.heroLevel(save).level;
    const own = hero.addXp(save, hero.levelXp(save, { stars: result.stars ?? 0, first: reward.firstClear === true, endless: !!level.endless, served: result.served }));
    const { tasks, xp } = noted({
      win: !level.endless && result.stars > 0 ? 1 : 0, guest: guest?.won ? 1 : 0,
      play: 1, serve: result.served, perfect: result.perfects, combo: result.bestCombo, star3: result.stars === 3 ? 1 : 0,
      packet: packets, skill: skills, endless: level.endless ? 1 : 0,
    }, result.dishes);
    const to = hero.heroLevel(save).level;
    learned(save);
    const opened = openShops(save, data, now()), places = opening(save), have = pagesOf(save, data), page = leaves && have > before ? { have, need: AMA.pages, came: have === AMA.pages } : null;
    return { page, xp: own.xp + (xp?.xp ?? 0), from, to, points: (to - from) * hero.POINTS_PER_LEVEL, tasks, chest, guest, opened, places, presents: [...found, ...takePresents(save, data, now(), random)] };
  }

  return { callbacks, now, begin, payForLevel, refundLevel, enough, spent: (coins) => noted({ spend: coins }), raised: ({ steps = 1, price = 0 }) => { if (MORE_SHOWN) noted({ dish: steps, spend: price }); }, finished };
}
