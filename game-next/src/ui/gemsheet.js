// 钻石: what they buy, by how often it comes anew: every day, every week, every month, and once for each big step on the road (game/gems.js,
// game/offers.js). What costs nothing stands first and has the dot.
import { h, glyph, shake } from './dom.js';
import { page, top } from './neat.js';
import { clay, big, everySecond, longTime, personPicture } from './lifeparts.js';
import { giftTile } from './got.js';
import { daysText } from './festsheet.js';
import { refused } from './mealsheet.js';
import { band, clock, done, feet, key, rays, row, thing, things, takings } from './moreparts.js';
import { levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

const DAY = 86400, HOSTS = [['mei', 'owner-kopitiam'], ['chen', 'owner-hawker'], ['lin', 'owner-daichow'], ['hui', 'owner-restaurant']];

/** @param {object} ctx  see createMenus (menus.js) */
export function createGemShop({ data, icons, on, plus, getSave, closeSheet, toast, sfx, adKey }) {
  const { daily: rules, offers, gems: swap } = plus, { el, put } = page('mo mo-gems'), got = takings({ data, icons, el });
  let tab = 'day';
  /** res of a callback: what came of it is shown, or why not is said. */
  function bought(res, node, gifts = res.gifts) {
    if (res.ok) { sfx('buy'); got.show(gifts, draw); return; }
    sfx('error'); if (node) shake(node); toast(res.reason === 'limit' ? t('这次买完了') : refused(res));
  }
  /** What it gives, how often it can still be had, what it costs. gift: [picture, how much, name] */
  const pack = (gift, left, act, cls = '') => row('mo-pack ' + cls, thing(gift), h('div', { class: 'mo-pack__say' }, h('b', null, gift[2]), h('span', null, t`剩 ${left} 次`)), act);
  const gone = (gift) => row('mo-pack is-done', thing(gift), h('div', { class: 'mo-pack__say' }, h('b', null, gift[2])), done());
  const price = (cost, short, name, go) => key(String(cost), { icon: 'gem', off: short && 'soft', name: t`${name}，${cost} 钻石`, go: (event) => go(event?.currentTarget ?? null) });
  const free = (go) => key(t('免费'), { kind: 'red', dot: true, go });

  function dayRows(save) {
    const { coins, free: gifts, more, gems: cost, short } = swap.swapState(save, on.now()), money = () => [clay('coin'), big(coins), t('金币')], rows = [], over = [];
    const change = (node) => { const res = on.swapCoins(); bought(res, node, res.ok ? [{ kind: 'coins', amount: res.coins }] : []); };
    const all = () => { let sum = 0, res; for (let i = 0; i < gifts; i++) { res = on.swapCoins(); if (!res.ok) break; sum += res.coins; } bought(sum ? { ok: true } : res, null, [{ kind: 'coins', amount: sum }]); };      // all the free ones with one tap
    if (gifts) rows.push(pack([clay('coin'), big(coins * gifts), t('金币')], gifts, free(all), 'is-free'));
    const ad = adKey('coins', { word: true }), ads = (place) => plus.ads.adState(save, on.now(), place).left;
    if (ad) rows.push(pack(money(), ads('coins'), ad));
    if (gifts + more) rows.push(pack(money(), gifts ? swap.SWAP.more + plus.cards.cardExtras(save, on.now()).swaps : more, gifts ? key(String(swap.SWAP.gems), { icon: 'gem', off: 'soft', go: () => { sfx('error'); toast(t('先拿完免费的')); } }) : price(cost, short, t('金币'), change))); else over.push(gone(money()));
    if (plus.guard.guardOpen(save, data).open) {
      const shop = plus.delivery.ticketShop(save, on.now()), one = () => giftTile(data, icons, { kind: 'ticket', count: 1 }), film = adKey('ticket', { word: true });
      if (shop.left) rows.push(pack(one(), shop.left, price(shop.gems, shop.short, t('外卖券'), (node) => bought(on.buyTicket(), node, [{ kind: 'ticket', count: 1 }])))); else over.push(gone(one()));
      if (film) rows.push(pack(one(), ads('ticket'), film));
    }
    return [...rows, ...over];
  }
  const shelfRows = (save, which) => offers.shelfState(save, on.now(), which).map(({ id, gems, gift, left, short }) => {
    const tiles = giftTile(data, icons, gift), go = (node) => bought(on.buyShelf(which, id), node);
    return !left ? gone(tiles) : pack(tiles, left, gems ? price(gems, short, tiles[2], go) : free(() => go(null)), gems ? '' : 'is-free');
  });
  /** 关卡礼包: a poster for each, the 头家 of another shop beside its chest. */
  const posters = (save) => h('div', { class: 'mo-offers nt-body' }, offers.offersShown(save).map(({ at, stageId, level, gems, gifts, open, bought: has, short }) => {
    const code = levelNumber(data, stageId, level), [who, look] = HOSTS[offers.OFFERS.findIndex((one) => one.at === at) % HOSTS.length];
    return h('div', { class: 'mo-offer' + (has ? ' is-done' : open ? '' : ' is-shut') }, rays(), h('img', { class: 'mo-offer__who', src: personPicture(who, look), alt: '', draggable: 'false' }), h('i', { class: 'mo-offer__chest' }, clay(has ? 'chest-open' : 'chest')), h('h3', null, t`${code} 礼包`),
      h('div', { class: 'mo-offer__what' }, things(data, icons, gifts), has ? done() : [h('span', null, open ? t('只能买 1 次') : [glyph('lock'), ' ', t`打赢 ${code} 就开`]), key(String(gems), { icon: 'gem', off: !open || (short && 'soft'), name: t`${t`${code} 礼包`}，${gems} 钻石`, go: (event) => bought(on.buyOffer(at), event?.currentTarget) })]));
  }));

  const waits = (save) => ({ day: swap.swapState(save, on.now()).free > 0, ...Object.fromEntries(offers.shelfWaiting(save, on.now()).map((which) => [which, true])) });
  const about = () => [h('p', null, t('每天的任务、每周宝箱、成就、大客人、7 天活动、外卖都会送钻石。')), h('p', null, t('礼包都是半价。每周的星期一换新，每月的 1 号换新。'))];
  function draw() {
    const save = getSave(), dots = waits(save), day = rules.dayOf(on.now()), until = h('span'), left = () => (tab === 'day' ? rules.secondsToMidnight(on.now()) : offers.shelfLeft(on.now(), tab));
    const tick = () => { if (rules.dayOf(on.now()) !== day) { draw(); return; } if (tab !== 'stage') until.textContent = t`${left() >= DAY ? daysText(left()) : longTime(left())}后换新`; };
    tick();
    put([top(t('钻石'), { back: closeSheet, about, right: h('span', { class: 'mo-purse', 'aria-label': t`钻石 ${save.gems}` }, clay('gem'), h('b', null, big(save.gems))) }),
      tab === 'stage' ? posters(save) : [band('is-gems', tab === 'day' ? t('每日特惠') : tab === 'week' ? t('每周礼包') : t('每月礼包'), clock(until), { beside: clay(tab === 'month' ? 'chest' : 'gift'), look: 'chefgold' }), h('ul', { class: 'mo-list nt-body' }, tab === 'day' ? dayRows(save) : shelfRows(save, tab))],
      feet([['day', 'daily', t('每日')], ['week', 'gift', t('每周')], ['month', 'chest', t('每月')], ['stage', 'map', t('关卡')]].map(([id, icon, name]) => ({ id, icon: clay(icon), name, dot: dots[id] })), tab, (id) => { tab = id; sfx('tap'); draw(); el.querySelector('.nt-body').scrollTop = 0; })], null, got.window(draw));
    everySecond(until, tick);
    icons.release?.();
  }
  return { gems: { el, render(params = null) { if (el.hidden) { got.clear(); tab = params?.tab ?? 'day'; } draw(); }, closed() { got.clear(); } } };
}
/** Something costs nothing there, or a 关卡礼包 has just opened: the dot at the purse on the home page. */
export const gemsWaiting = (plus, save, now) => plus.gems.swapState(save, now).free > 0 || plus.offers.shelfWaiting(save, now).length > 0;
