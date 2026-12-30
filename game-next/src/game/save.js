// Player progress (coins, stars, upgrades, settings) and what a level starts with.
// Contract: ./types.js ("save.js"). Pure functions on a plain Save object; storage is
// touched only through the injected { getItem, setItem }.

import { cleanFace, cleanMet } from './portrait.js';
import { stageOpen } from './growth.js';
import { incomeShare, CHARACTER_ORDER, heroLevel, keepLevel } from './hero.js';
import { STAFF_ATTRS, MATERIALS, STAFF_NAMES, FACES } from './staff.js';
import { freshFest, readFest } from './fests.js';
import { readFit } from './fitout.js';
import { readName } from './shopname.js';
import { levelsIn, levelsBefore, levelsOpen, opensAt } from './balance.js';
import { SKILL_WAS, LOOKS } from './powers.js';
import { freshGuard, readGuard, readLearned, SPEEDS } from './guard-data.js';
import { readMeals } from './meals.js';
import { readShelf } from './offers.js';

// Everybody began again from nothing with v2; what was played before stays under BEFORE, untouched, and only the settings are read from it.
export const SAVE_KEY = 'towkay.save.v2';
export const TRIAL_SAVE_KEY = 'towkay.trial.v2';   // 试玩版 (flags.js) keeps its progress apart
const SAVE_VERSION = 1;
const PACE = 2;               // 1: level 100 in nine months and every next level open at once; 2: a year, and the level of the 头家 opens them
const BASE_FEVER_TIME = 8;   // seconds of 镬气全开 before upgrades

// How an upgrade effect value joins the loadout (see data.js UPGRADES).
const ADDED = ['holds', 'feverTime', 'priceMul'];
const MULTIPLIED = ['cookMul', 'doneWindowMul', 'patienceMul', 'tipMul'];

export function defaultSave() {
  return {
    v: SAVE_VERSION,
    coins: 0,
    gems: 0,         // 钻石, the second money (gems.js): given, never found in a level
    stars: {},
    best: {},
    upgrades: {},
    settings: { sfx: true, music: true, buzz: true, hints: true, unlockAll: false, skipDraw: false, effects: true, guardSpeed: 1, laneZoom: 1, laneAuto: false, lang: '' },     // effects, guardSpeed: 特效 and how fast a run goes (guard.js); lang: '' = the phone's
    seen: {},
    trays: {},       // per venue, the ingredients in the order the player put them on the counter
    decor: {},       // the version of a decoration the player hung up instead of the best one (growth.js shownVersion)
    layouts: {},     // per venue, how the counter is set out (layouts.js)
    opened: [],      // venues that stay open by an earlier rule (growth.js keepOpened); null in a save that has not been asked yet
    road: levelsIn(),     // levels the longest venues had when the save was last brought up to date (growth.js keepOpened)
    pace: PACE,      // which road to level 100 its experience is counted by (keepPace)
    ahead: 0,        // levels open to him beyond what his level opens: he had come further before that was the rule
    // skills, cards, looks and records (collection.js)
    kit: { bring: [], skillLv: {}, shards: {}, cards: {}, grades: {}, dishes: {}, gear: {}, pieces: {}, wear: {}, fancy: {}, hearts: {}, bestMoney: {}, bestServed: {}, guests: {} },
    hero: { who: null, xp: 0, spent: {}, talent: 1, face: null },                  // hero.js; who: null until one of the four is chosen
    stamina: { have: null, at: 0 },                                     // daily.js; have: null = full
    daily: { day: '', done: {}, chests: [], gift: false, snacks: 0, swaps: 0, runs: {} },
    gifts: 0,
    pass: { life: false, month: '', sent: { life: '', month: '' }, trials: 0, trial: 0, clear: 0 },     // 终身卡, 月卡, VIP 8 小时卡 (cards.js), 免广告卡 (ads.js)
    login: { taken: 0, day: '', cards: 0 },                             // 登录送礼 (login.js)
    sweeps: 0,                                                          // 扫荡卡 (pass.js)
    starter: { taken: 0, since: 0 },                                    // 新手礼 (starter.js)
    mail: { day: '', at: 0, over: 0, box: [] },                        // mail.js: stamina that ran over, posted the next day
    fest: freshFest(),                                                  // 活动 (fests.js)
    week: { id: '', points: 0, chests: [] },                           // daily.js: the points of the days of this week
    sheets: [],                                                         // 小抄 (cheatsheet.js)
    court: { best: 0, paid: 0, menu: [], day: '' },                     // 美食中心 (foodcourt.js)
    since: '',                                                          // the day the player began (life.js begin)
    delivery: { tickets: 0, day: '' },                                  // 外卖券 (delivery.js)
    guard: freshGuard(),                                                // 外卖守店 (guard.js)
    shops: {},                                                          // business.js
    stock: {},                                                          // building materials (staff.js)
    staff: { next: 1, list: [], posts: {}, jobs: [], day: '', done: [], sent: { day: '', week: '' }, met: [], drawn: { star: 0, look: 0 } },      // staff.js, portrait.js
    ever: { counts: {}, dishes: {} },                                   // records.js
    deeds: {},                                                          // 成就 (deeds.js)
    meals: { at: 0, box: [] },                                          // 三餐 (meals.js)
    offers: {}, shelf: readShelf(null),                                 // 关卡礼包, 钻石礼包 (offers.js)
    coin: { won: 0 },                                                   // 金币挑战 (coinrun.js)
    skip: 0,                                                            // 试玩版: the clock was turned forward by so many ms
  };
}

/* ---------------------------------------------------------------- storage */

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

// Keeps the entries of a stored map whose value passes `clean` (returns undefined to drop).
function cleanMap(value, clean) {
  const out = {};
  if (!isRecord(value)) return out;
  for (const [key, entry] of Object.entries(value)) {
    const cleaned = clean(entry);
    if (cleaned !== undefined) out[key] = cleaned;
  }
  return out;
}

const amount = (value) => (Number.isFinite(value) && value >= 0 ? value : undefined);
const count = (value) => (amount(value) === undefined ? undefined : Math.floor(value));
const starCount = (value) => (count(value) === undefined ? undefined : Math.min(3, count(value)));
const flag = (value) => (typeof value === 'boolean' ? value : undefined);
const word = (value) => (typeof value === 'string' ? value : undefined);

const FOUND_LOOKS = { enamel: ['wok', 1], porcelain: ['wok', 10], gold: ['wok', 20], apron: ['outfit', 1], batik: ['outfit', 10], fortune: ['outfit', 20] };

// Stored text can be anything (another version, a hand-edited or cut-off value): take
// what has the right shape and fill the rest with defaults.
function readSave(text) {
  const save = defaultSave();
  let raw = null;
  try { raw = JSON.parse(text); } catch { return save; }
  if (!isRecord(raw) || raw.v !== SAVE_VERSION) return save;
  save.coins = count(raw.coins) ?? 0;
  save.gems = count(raw.gems) ?? 0;
  save.stars = cleanMap(raw.stars, starCount);
  save.decor = cleanMap(raw.decor, (version) => ([0, 1, 2].includes(version) ? version : undefined));
  save.best = cleanMap(raw.best, amount);
  save.upgrades = cleanMap(raw.upgrades, (bought) => (isRecord(bought) ? cleanMap(bought, count) : undefined));
  Object.assign(save.settings, cleanMap(raw.settings, flag));
  save.settings.guardSpeed = isRecord(raw.settings) && SPEEDS.includes(raw.settings.guardSpeed) ? raw.settings.guardSpeed : 1;
  save.settings.laneZoom = isRecord(raw.settings) && [0, 1, 2].includes(raw.settings.laneZoom) ? raw.settings.laneZoom : 1;
  save.settings.lang = isRecord(raw.settings) ? word(raw.settings.lang) ?? '' : '';
  save.seen = cleanMap(raw.seen, flag);
  save.trays = cleanMap(raw.trays, (ids) => (Array.isArray(ids) ? ids.filter((id) => word(id) !== undefined) : undefined));
  save.layouts = cleanMap(raw.layouts, word);
  save.road = count(raw.road) ?? 10;
  save.pace = count(raw.pace) ?? 1;
  save.ahead = count(raw.ahead) ?? 0;
  save.opened = Array.isArray(raw.opened) ? raw.opened.filter((id) => word(id) !== undefined) : null;
  if (isRecord(raw.kit)) {
    for (const key of ['skillLv', 'shards', 'cards', 'grades', 'dishes', 'gear', 'pieces', 'hearts', 'bestMoney', 'bestServed', 'guests']) save.kit[key] = cleanMap(raw.kit[key], count);
    // looks used to be found whole, each by itself
    for (const [look, [slot, level]] of Object.entries(FOUND_LOOKS)) if (isRecord(raw.kit.looks) && raw.kit.looks[look] === true) save.kit.gear[slot] = Math.max(save.kit.gear[slot] ?? 0, level);
    save.kit.wear = cleanMap(raw.kit.wear, word);
    if (isRecord(raw.kit.fancy)) for (const [look, own] of Object.entries(raw.kit.fancy)) if (own === true && LOOKS[look]?.from) save.kit.fancy[look] = true;
    if (Array.isArray(raw.kit.bring)) save.kit.bring = raw.kit.bring.filter((id) => word(id) !== undefined).slice(-5);
  }
  if (isRecord(raw.hero)) {
    save.hero = { who: CHARACTER_ORDER.includes(raw.hero.who) ? raw.hero.who : null, xp: count(raw.hero.xp) ?? 0, spent: cleanMap(raw.hero.spent, count), talent: Math.min(5, Math.max(1, count(raw.hero.talent) ?? 1)), face: cleanFace(raw.hero.face) };
  }
  if (isRecord(raw.stamina)) save.stamina = { have: count(raw.stamina.have) ?? null, at: amount(raw.stamina.at) ?? 0 };
  if (isRecord(raw.daily)) {
    const { day, done, chests, gift, snacks, swaps, runs } = raw.daily;
    save.daily = { day: word(day) ?? '', done: cleanMap(done, amount), chests: Array.isArray(chests) ? chests.map((taken) => taken === true) : [], gift: gift === true, snacks: count(snacks) ?? 0, swaps: count(swaps) ?? 0, runs: cleanMap(runs, count) };
  }
  save.gifts = count(raw.gifts) ?? 0;
  if (isRecord(raw.mail)) {
    const { day, at, over, box } = raw.mail;
    save.mail = { day: word(day) ?? '', at: amount(at) ?? 0, over: count(over) ?? 0, box: (Array.isArray(box) ? box : []).filter((letter) => isRecord(letter) && word(letter.id) !== undefined && (count(letter.stamina) >= 1 || count(letter.nest) >= 1 || Array.isArray(letter.gifts)))
      .map(({ id, day: sent, stamina, nest, gems, coins, fest, place, gifts }) => ({ id, day: word(sent) ?? '', stamina: count(stamina) ?? 0, ...(count(nest) && { nest: count(nest) }), ...(count(gems) && { gems: count(gems) }), ...(count(coins) && { coins: count(coins) }), ...(Array.isArray(gifts) && { fest: count(fest) ?? 0, ...(count(place) && { place: count(place) }), gifts: gifts.filter((one) => isRecord(one) && (one.kind === 'fancy' || (count(one.count) >= 1 && (['ticket', 'gems', 'cards'].includes(one.kind) || (['pick', 'lot'].includes(one.kind) && [3, 4].includes(one.grade)) || (one.kind === 'stock' && Object.hasOwn(MATERIALS, one.id)))))) }) })) };
  }
  save.fest = readFest(raw.fest);
  if (isRecord(raw.week)) save.week = { id: word(raw.week.id) ?? '', points: count(raw.week.points) ?? 0, chests: Array.isArray(raw.week.chests) ? raw.week.chests.map((taken) => taken === true) : [], ...(isRecord(raw.week.done) && { done: cleanMap(raw.week.done, count), spend: count(raw.week.spend) || 2000 }) };
  if (isRecord(raw.pass)) {
    const { life, month, sent } = raw.pass, day = (id) => word(isRecord(sent) ? sent[id] : undefined) ?? '';
    save.pass = { life: life === true, month: word(month) ?? '', sent: { life: day('life'), month: day('month') }, trials: amount(raw.pass.trials) ?? 0, trial: amount(raw.pass.trial) ?? 0, clear: amount(raw.pass.clear) ?? 0 };
  }
  if (Array.isArray(raw.sheets)) save.sheets = [...new Set(raw.sheets.filter((id) => word(id) !== undefined))].slice(0, 3);
  if (isRecord(raw.court)) {
    const { best, paid, menu, day } = raw.court;
    save.court = { best: count(best) ?? 0, paid: count(paid) ?? 0, menu: (Array.isArray(menu) ? menu : []).filter((id) => word(id) !== undefined).slice(0, 8), day: word(day) ?? '' };
  }
  save.since = word(raw.since) ?? '';
  if (isRecord(raw.delivery)) save.delivery = { tickets: count(raw.delivery.tickets) ?? 0, day: word(raw.delivery.day) ?? '' };
  save.guard = readGuard(raw.guard);
  save.shops = cleanMap(raw.shops, (shop) => (isRecord(shop) && count(shop.lv) >= 1 && amount(shop.at) !== undefined ? { lv: count(shop.lv), at: shop.at, fit: readFit(shop.fit, count(shop.lv)), ...readName(shop) } : undefined));
  save.stock = cleanMap(raw.stock, count);
  if (isRecord(raw.staff)) {
    const placeOf = (face, grade) => (face < (grade >= 4 ? FACES : STAFF_NAMES.length) ? face : face % STAFF_NAMES.length);      // the hidden six are an S at least
    const { next, list, posts, jobs, day, done, sent, drawn } = raw.staff, when = (id) => word(isRecord(sent) ? sent[id] : undefined) ?? '', ids = new Set();
    const members = (Array.isArray(list) ? list : []).filter((one) => isRecord(one) && count(one.id) >= 1 && !ids.has(one.id) && ids.add(one.id) && count(one.grade) <= 5 && ['keeper', 'runner', 'buyer'].includes(one.perk))
      .map(({ id, grade, perk, face, attr, ...rest }) => ({ id, grade: count(grade), perk, face: placeOf(count(face) ?? 0, count(grade)), attr: STAFF_ATTRS.includes(attr) ? attr : 'craft', ...(count(grade) >= 4 && count(rest.up) >= 1 && { up: Math.min(count(grade) > 4 ? 5 : 10, count(rest.up)) }), ...(rest.lock === true && { lock: true }), ...readLearned(rest) }));
    save.staff = {
      next: Math.max(count(next) ?? 1, ...members.map(({ id }) => id + 1)), list: members,
      posts: cleanMap(posts, (at) => (Array.isArray(at) ? at.filter((id) => ids.has(id)) : undefined)),
      jobs: (Array.isArray(jobs) ? jobs : []).filter((job) => isRecord(job) && word(job.task) !== undefined && ids.has(job.who) && amount(job.until) !== undefined).map(({ task, who, until }) => ({ task, who, until })),
      day: word(day) ?? '', done: Array.isArray(done) ? done.filter((id) => word(id) !== undefined) : [], sent: { day: when('day'), week: when('week'), ...(when('ticket') && { ticket: when('ticket') }) }, met: cleanMet(raw.staff.met),
      drawn: { star: count(drawn?.star) ?? 0, look: count(drawn?.look) ?? 0 },
    };
  }
  if (isRecord(raw.ever)) save.ever = { counts: cleanMap(raw.ever.counts, count), dishes: cleanMap(raw.ever.dishes, count) };
  save.deeds = cleanMap(raw.deeds, (taken) => (taken === true ? true : undefined));
  save.offers = cleanMap(raw.offers, (bought) => (bought === true ? true : undefined));
  save.meals = readMeals(raw.meals);
  save.shelf = readShelf(raw.shelf);
  if (isRecord(raw.coin)) save.coin = { won: Math.min(100, count(raw.coin.won) ?? 0) };
  save.skip = amount(raw.skip) ?? 0;
  save.sweeps = amount(raw.sweeps) ?? 0;
  if (isRecord(raw.login)) save.login = { taken: count(raw.login.taken) ?? 0, day: word(raw.login.day) ?? '', cards: count(raw.login.cards) ?? 0 };
  if (isRecord(raw.starter)) save.starter = { taken: Math.floor(amount(raw.starter.taken) ?? 0), since: amount(raw.starter.since) ?? 0 };
  return save;
}

// In a sandboxed frame even reading window.localStorage can throw.
function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

/**
 * @param {{getItem: (key: string) => string|null, setItem: (key: string, value: string) => void, removeItem: (key: string) => void}} [storage]
 * @returns {{load: () => object, save: (save: object) => void, persistent: boolean}} Neither ever throws.
 */
const BEFORE = { [SAVE_KEY]: 'towkay.save.v1', [TRIAL_SAVE_KEY]: 'towkay.trial.v1' };
export function createStore(storage = browserStorage(), key = SAVE_KEY) {
  // The last text written through this store. It is what load() returns from then on,
  // so progress survives until the page closes even when storage is missing or full.
  let written = null;
  // Can anything be kept past this visit? One test write tells: a blocked or full storage throws.
  let persistent = false;
  try {
    if (storage) {
      storage.setItem(key + '.probe', '1');
      storage.removeItem(key + '.probe');
      persistent = true;
    }
  } catch { /* stays false */ }
  const stored = () => {
    try { return storage ? storage.getItem(key) : null; } catch { return null; }
  };
  return {
    load() {
      const text = written ?? stored(), save = readSave(text);
      if (!text) try { Object.assign(save.settings, readSave(storage?.getItem(BEFORE[key])).settings, { unlockAll: false }); } catch { /* nothing to read */ }
      return save;
    },
    save(save) {
      try {
        written = JSON.stringify(save);
        if (storage) storage.setItem(key, written);
      } catch { persistent = false; /* the copy in `written` is all there is */ }
    },
    /** False when progress lasts only until the page is closed. */
    get persistent() { return persistent; },
  };
}

/* ---------------------------------------------------------------- loadout */

const boughtLevels = (save, stageId, upgrade) =>
  Math.min(save.upgrades[stageId]?.[upgrade.id] ?? 0, upgrade.levels.length);

function applyEffect(loadout, effect) {
  for (const [key, value] of Object.entries(effect)) {
    if (key === 'slots') {
      for (const [type, extra] of Object.entries(value)) loadout.slots[type] = (loadout.slots[type] ?? 0) + extra;
    } else if (key === 'priceAdd') {
      for (const [recipe, rm] of Object.entries(value)) loadout.priceAdd[recipe] = (loadout.priceAdd[recipe] ?? 0) + rm;
    } else if (ADDED.includes(key)) {
      loadout[key] += value;
    } else if (MULTIPLIED.includes(key)) {
      loadout[key] *= value;
    }
  }
}

export function computeLoadout(save, stageId, data) {
  const stage = data.STAGES[stageId];
  const loadout = {
    slots: Object.fromEntries(stage.stations.map((station) => [station.type, station.base])),
    holds: stage.baseHolds,
    cookMul: 1,
    doneWindowMul: 1,
    patienceMul: 1,
    tipMul: 1,
    priceMul: 1,
    priceAdd: {},
    feverTime: BASE_FEVER_TIME,
  };
  for (const upgrade of data.UPGRADES[stageId] ?? []) {
    const bought = boughtLevels(save, stageId, upgrade);
    for (let i = 0; i < bought; i++) applyEffect(loadout, upgrade.levels[i].effect);
  }
  // the stall only has room for so many burners, whatever the upgrade table says
  for (const station of stage.stations) loadout.slots[station.type] = Math.min(loadout.slots[station.type], station.max);
  return loadout;
}

/* --------------------------------------------------------------- upgrades */

/** Is this step on sale: has the player come to its level? */
const onSale = (save, { from }, data) => !from || cameTo(save, from, data);
/** The tools a venue shows: those with a step on sale, or bought already. */
export const upgradesOn = (save, stageId, data) => (data.UPGRADES[stageId] ?? []).filter((upgrade) => onSale(save, upgrade.levels[0], data) || boughtLevels(save, stageId, upgrade) > 0);
/** The step of a tool that comes next, whether or not it is on sale yet: { cost, from, effect, open }; null: there is none. */
export function nextStep(save, stageId, upgrade, data, ahead = 0) {
  const step = upgrade.levels[boughtLevels(save, stageId, upgrade) + ahead];
  return step ? { ...step, open: onSale(save, step, data) } : null;
}

export function upgradeState(save, stageId, upgradeId, data) {
  const upgrade = (data.UPGRADES[stageId] ?? []).find((entry) => entry.id === upgradeId);
  if (!upgrade) return { level: 0, max: 0, nextCost: null, affordable: false };
  const level = boughtLevels(save, stageId, upgrade);
  const next = nextStep(save, stageId, upgrade, data), nextCost = next?.open ? next.cost : null;      // null as well while the next step waits for its level
  return { level, max: upgrade.levels.length, nextCost, affordable: nextCost !== null && save.coins >= nextCost };
}

/** What 一键升级 buys in a venue with the coins there are, the cheapest step first: [{ id, cost }]. */
export function cheapestSteps(save, stageId, data) {
  const at = {}, steps = [];
  for (let left = save.coins; ;) {
    const next = upgradesOn(save, stageId, data).map((upgrade) => ({ id: upgrade.id, step: nextStep(save, stageId, upgrade, data, at[upgrade.id] ?? 0) })).map(({ id, step }) => ({ id, cost: step?.open ? step.cost : Infinity })).sort((a, b) => a.cost - b.cost)[0];
    if (!next || next.cost > left) return steps;
    left -= next.cost;
    at[next.id] = (at[next.id] ?? 0) + 1;
    steps.push(next);
  }
}

const upgradeSteps = (data, stageId, id) => data.UPGRADES[stageId]?.find((entry) => entry.id === id)?.levels.length ?? 0;

export function buyUpgrade(save, stageId, upgradeId, data) {
  const { level, nextCost, affordable } = upgradeState(save, stageId, upgradeId, data);
  if (nextCost === null) return { ok: false, reason: level < upgradeSteps(data, stageId, upgradeId) ? 'early' : 'max' };
  if (!affordable) return { ok: false, reason: 'coins' };
  save.coins -= nextCost;
  save.upgrades[stageId] = { ...save.upgrades[stageId], [upgradeId]: level + 1 };
  return { ok: true };
}

/** Before a tool had ten steps and more it had two at the most: what was bought counts for the same share of the way. Once in a save. */
const STEPS_BEFORE = { fire: 2, thick: 2, steady: 2, charcoal: 2, mesh: 2, stools: 2, tables: 2, cloth: 2, carpet: 2, sign: 2, fan: 2, fans: 2, lantern: 2, prawns: 1, beans: 1, homekaya: 1, tank: 1, herbs: 1, window: 1, hei: 1 };
export function carryTools(save, data) {
  if (save.seen['tools:steps']) return false;
  save.seen['tools:steps'] = true;
  for (const [stageId, bought] of Object.entries(save.upgrades)) for (const { id, levels } of data.UPGRADES[stageId] ?? []) if (bought[id] > 0 && STEPS_BEFORE[id]) bought[id] = Math.round(levels.length * Math.min(1, bought[id] / STEPS_BEFORE[id]));
  return true;
}

/* ----------------------------------------------------------------- levels */

// The stages that are built, in the order the player meets them.
/** The number of a level in the whole game, 1 = the very first. */
export const numberInGame = (data, stageId, index) => levelsBefore(data.STAGE_ORDER.indexOf(stageId) + 1) + index + 1;
/** The level the 头家 must reach before this one opens; 0 when his is enough or it has been passed. */
export function levelGate(save, data, stageId, index) {
  const n = numberInGame(data, stageId, index);
  if (save.settings.unlockAll || (save.stars[data.STAGES[stageId].levels[index].id] ?? 0) > 0 || levelsOpen(heroLevel(save).level) + save.ahead >= n) return 0;
  return opensAt(n - save.ahead);
}
/** Is this level of an open venue open? */
export function levelOpen(save, unlockAll, stage, index, data) {
  return unlockAll || ((index === 0 || (save.stars[stage.levels[index - 1].id] ?? 0) >= 1) && !levelGate(save, data, stage.levels[index].id.replace(/-\d+$/, ''), index));
}
/** The levels that a step up of the 头家 opens: { from, to } as { stageId, index }, or null. */
export function openedBy(save, data, before, after) {
  const road = data.STAGE_ORDER.filter((id) => data.STAGES[id]?.levels?.length).flatMap((stageId) => data.STAGES[stageId].levels.map((_, index) => ({ stageId, index })));
  const from = levelsOpen(before) + save.ahead, to = Math.min(road.length, levelsOpen(after) + save.ahead);
  return to > from ? { from: road[from], to: road[to - 1], count: to - from } : null;
}
/** For a save from before that: the 头家 keeps his level, and the levels he has come to stay open, with a few more. True when the save was changed. */
export function keepPace(save, data, old = false) {
  if (save.pace >= PACE) return false;
  keepLevel(save, old);
  const last = Math.max(0, ...data.STAGE_ORDER.filter((id) => data.STAGES[id]?.levels?.length).flatMap((stageId) => data.STAGES[stageId].levels.map(({ id }, index) => (save.stars[id] > 0 ? numberInGame(data, stageId, index) : 0))));
  const venues = (save.opened ?? []).filter((id) => data.STAGES[id]?.levels?.length).map((id) => numberInGame(data, id, 0));       // open by an earlier rule, not played yet
  save.ahead = last || venues.length ? Math.max(0, last + 5 - levelsOpen(heroLevel(save).level), ...venues.map((n) => n - levelsOpen(heroLevel(save).level))) : 0;
  for (const [id, level] of Object.entries(save.kit.skillLv)) save.kit.skillLv[id] = SKILL_WAS[Math.min(Math.max(level, 1), SKILL_WAS.length) - 1];
  save.pace = PACE;
  return true;
}

const builtStages = (data) => data.STAGE_ORDER.map((stageId) => data.STAGES[stageId]).filter(Boolean);

/**
 * When a stage opens: growth.js stageOpen. Each level needs a star on the one before and the level of the
 * 头家 that opens it (levelGate); what has been passed once stays open.
 * The "unlock everything" setting (for looking around) opens every level there is.
 */
export function isUnlocked(save, levelId, data) {
  for (const stageId of data.STAGE_ORDER) {
    const stage = data.STAGES[stageId];
    const index = stage ? stage.levels.findIndex((level) => level.id === levelId) : -1;
    if (index < 0) continue;
    if (save.settings.unlockAll) return true;
    if (!stageOpen(save, stageId, data)) return false;
    return levelOpen(save, false, stage, index, data);
  }
  return false;
}

/**
 * Has the player come as far as something that starts at the level `from`? Also whoever has played a
 * level that comes later on the road (older saves: the first venue has grown by twenty levels since).
 */
export function cameTo(save, from, data) {
  if (isUnlocked(save, from, data)) return true;
  const ids = builtStages(data).flatMap((stage) => stage.levels.map((level) => level.id));
  return ids.slice(ids.indexOf(from) + 1).some((id) => save.stars[id] > 0);
}

/** The level played after this one, which may be the first of the next stage (see isUnlocked); null after the last. */
export function nextLevelId(levelId, data) {
  const ids = builtStages(data).flatMap((stage) => stage.levels.map((level) => level.id));
  const at = ids.indexOf(levelId);
  return at >= 0 ? ids[at + 1] ?? null : null;
}

/**
 * The ingredients of a venue in the order they stand on its counter: the player's own, or the
 * one of the data table. One that does not name each ingredient once (the venue was changed
 * since) counts as none.
 */
export function trayOrder(save, stageId, data) {
  const { trays } = data.STAGES[stageId], own = save.trays[stageId];
  return own && own.length === trays.length && trays.every((id) => own.includes(id)) ? [...own] : [...trays];
}

/**
 * Gives every level the stars its best takings are worth by today's targets; none is ever lost.
 * Called once at start, for saves from before the targets were changed. True when a star was added.
 */
export function restar(save, data) {
  let added = false;
  for (const stageId of data.STAGE_ORDER) {
    for (const { id, stars } of data.STAGES[stageId]?.levels ?? []) {
      const worth = stars.filter((needed) => (save.best[id] ?? 0) >= needed).length;
      if (worth > (save.stars[id] ?? 0)) { save.stars[id] = worth; added = true; }
    }
  }
  return added;
}

/**
 * Books a finished level into the save. Every run pays its money as coins, replays
 * included, and what the 头家 wears adds its share (`extra` of them); stars and best money only ever go up.
 * @param {{money: number, stars: number}} result  sim.result()
 */
export function applyResult(save, levelId, result) {
  const extra = Math.round(result.money * incomeShare(save)), coins = Math.round(result.money) + extra;
  const starsBefore = save.stars[levelId] ?? 0;
  const hadBest = (save.best[levelId] ?? 0) > 0, newBest = result.money > (save.best[levelId] ?? 0);
  save.coins += coins;
  save.stars[levelId] = Math.max(starsBefore, result.stars);
  if (newBest) save.best[levelId] = result.money;
  return { coins, extra, stars: result.stars, newBest, hadBest, firstClear: starsBefore === 0 && result.stars > 0 };
}
