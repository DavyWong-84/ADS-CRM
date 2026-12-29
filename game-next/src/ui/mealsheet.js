// 体力: what there is of it, and 三餐, the meals that come three times a day and wait until they are eaten (game/meals.js); below them 吃点心 for
// 钻石. The page also comes up by itself when a level could not be started for lack of stamina.
import { h, shake, seenAs } from './dom.js';
import { page, top, main, progress, heading } from './neat.js';
import { clay, everySecond, clockText, longTime, lacks } from './lifeparts.js';
import { dishPicture } from '../stage/foodpictures.js';
import { band, clock, key, row, thing, takings } from './moreparts.js';
import { t } from '../lang/lang.js';

const SHELF = 12;           // so many places are to be seen, filled or not
/** Why 钻石 did not buy it, said the same way everywhere. */
export const refused = ({ reason, missing }) => (reason === 'gems' ? lacks('gems', missing, t`还差 ${missing} 颗钻石`) : reason === 'full' ? t('体力是满的，先去开档') : reason === 'limit' ? t('今天吃饱了，明天再来') : reason === 'empty' ? t('还没有饭，到时间再来') : t('现在用不上，晚一点再来'));

/** @param {object} ctx  see createMenus (menus.js) */
export function createMeals({ data, icons, on, plus, getSave, closeSheet, toast, sfx, adKey }) {
  const { daily: rules, meals } = plus, { STAMINA } = rules, { el, put } = page('mo mo-stamina'), got = takings({ data, icons, el });
  let needed = false;
  const now = () => rules.staminaState(getSave(), data, on.now());
  const until = ({ have, next, seconds }, count) => (next === null ? 0 : next + Math.max(0, count - have - 1) * seconds);

  /** One of them (its place in the box), or as many as go in; each plate flies up to the bar. */
  function eat(index, node = null) {
    const from = node?.getBoundingClientRect(), res = on.eatMeals(index);
    if (!res.ok) { sfx('error'); if (node) shake(node); toast(refused(res)); return; }
    sfx('star');
    if (index === null) { got.show([{ kind: 'stamina', count: res.stamina }], draw); return; }
    draw();
    const fly = node.querySelector('i'), area = el.getBoundingClientRect(), k = seenAs(el);
    if (!fly || !from) return;
    fly.className = 'mo-fly'; Object.assign(fly.style, { left: `${(from.left - area.left) / k + 14}px`, top: `${(from.top - area.top) / k + 18}px` });
    fly.addEventListener('animationend', () => fly.remove()); el.append(fly);
  }
  const meal = ({ name, dish }, foot, go) => h(go ? 'button' : 'div', { class: 'mo-meal' + (go ? ' tk-on' : ' is-later'), ...(go && { type: 'button', onclick: (event) => go(event.currentTarget) }) }, h('b', null, name), h('i', null, h('img', { src: dishPicture(dish), alt: '', draggable: 'false' })), h('span', null, foot));

  function snack() {
    const save = getSave(), left = rules.snacksLeft(save, on.now()), { gives, gems } = STAMINA.snack, ad = adKey('stamina', { word: true });
    // not before the player has seen 钻石 (the rule of the pill at the top of the home page)
    if (!(save.gems > 0 || rules.dailyOpen(save, data)) || (left <= 0 && !ad)) return null;
    const buy = (event) => { const res = on.buySnack(); if (res.ok) { sfx('buy'); got.show([{ kind: 'stamina', count: res.stamina }], draw); return; } sfx('error'); shake(event.currentTarget); toast(refused(res)); };
    return h('ul', { class: 'mo-list is-one' }, row('mo-pack', thing([clay('drum'), String(gives), t('体力')]), h('div', { class: 'mo-pack__say' }, h('b', null, t('吃点心')), h('span', null, left > 0 ? t`剩 ${left} 次` : t('明天再来'))), ad, left > 0 && key(String(gems), { icon: 'gem', off: save.gems < gems && 'soft', name: t`${t('吃点心')}，${gems} 钻石`, go: buy })));
  }

  function draw() {
    const save = getSave(), state = now(), { box, most, gives, next } = meals.mealState(save, on.now()), day = rules.dayOf(on.now()), enough = state.have >= STAMINA.level, short = needed && !enough;
    const have = h('b', null, String(state.have)), bar = progress(state.have, state.max, 'is-green'), left = h('span'), since = performance.now(), hour = `${String(next.hour).padStart(2, '0')}:00`;
    const say = (one) => { have.textContent = String(one.have); left.textContent = one.next === null ? t('满了') : short ? t`再等 ${clockText(until(one, STAMINA.level))} 就够开一档` : t`${longTime(until(one, one.max))}后全满`; };
    const tick = () => {
      const one = now();
      if ((one.have >= STAMINA.level) !== enough || (one.next === null) !== (state.next === null) || one.max !== state.max || rules.dayOf(on.now()) !== day || (performance.now() - since) / 1000 > next.seconds) { draw(); return; }
      say(one); bar.firstChild.style.width = `${Math.min(100, (one.have / one.max) * 100)}%`;
    };
    say(state);
    put([
      top(t('体力'), { back: closeSheet, about: () => [h('p', null, t`早餐 8 点、午餐 12 点、晚餐 19 点，每餐 ${gives} 体力。没时间来也不会丢，最多存 ${most} 份。`), h('p', null, t('体力满了也能吃，会加在上面。'))] }),
      band('is-food', short ? t('体力不够开档') : t('三餐'), [h('p', { class: 'mo-have' }, clay('drum'), have, h('span', null, `/${state.max}`)), h('div', { class: 'mo-have__bar' }, bar), clock(left)], { look: 'owner-hawker' }),
      heading(t('存着的饭')), h('div', { class: 'mo-kept' }, progress(box.length, most), h('b', null, `${box.length}/${most}`)),
      h('div', { class: 'mo-meals nt-body' }, meal(next, hour, null), box.map((one, i) => meal(one, [clay('drum'), `+${gives}`], (node) => eat(i, node))).reverse(), Array.from({ length: Math.max(0, SHELF - 1 - box.length) }, () => h('div', { class: 'mo-meal is-empty', 'aria-hidden': 'true' }))),
      snack(),
      h('div', { class: 'nt-foot' }, needed && enough ? main(t('够了，回去开档！'), closeSheet) : main(t('全部领取'), () => eat(null), { off: !box.length, dot: box.length > 0 && state.next !== null })),
    ], null, got.window(draw));
    everySecond(have, tick);
  }
  /** need: a level could not be started for lack of stamina */
  return { stamina: { el, render({ need = false } = {}) { if (el.hidden) got.clear(); needed = !!need; draw(); }, closed() { got.clear(); } } };
}
