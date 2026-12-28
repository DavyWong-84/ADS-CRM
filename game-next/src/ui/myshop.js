// The player's own shop: the 装饰 page where every version of a decoration can be tried on and hung up, and the
// great renovation that makes the shop the next one. The shop itself is 3D and stands behind the page
// (stage/shopfront.js): a page leaves a window free for it and says through on.front() what it should show there.
import { h, glyph } from './dom.js';
import { page, top, chips, main, btn } from './neat.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { VERSION_NAMES, VERSION_STARS, decorSlots, decorState, shownVersion, levelNumber } from '../game/growth.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const PICTURE = (id, version) => `assets/decor/${id}-${version}.webp`;
const HOARDING_MS = 1500;         // the least time the renovation takes behind its hoarding
const WAY_ON_MS = 9000;           // after this the buttons are there, whatever became of the picture

/** ctx as in menus.js, plus accessOf(stageId), stageIds, knownStage(), isLevelOpen(level) */
export function createMyShop(ctx) {
  const { data, on, show, sfx, getSave, stageIds, accessOf } = ctx;
  const picture = (id, version) => h('img', { src: PICTURE(id, version), alt: '', loading: 'lazy', draggable: 'false' });
  const nameOf = (id, version) => DECOR_NAMES[id].versions[version];
  const windowPart = () => h('div', { class: 'nq-window' }, h('span', null, t('布置中…')));

  /* ------------------------------------------------------------------ 装饰 */
  const shop = page('nq-shop');
  let where = null, tried = null, front = null;          // the place that is looked at; the version hanging in the window; the free part of the page
  const myshop = {
    el: shop.el,
    render({ stageId, slotId = null } = {}) {
      const id = stageId && data.STAGES[stageId] ? stageId : ctx.knownStage(), save = getSave(), slots = decorSlots(data, id), slot = slots.find((one) => one.id === slotId) ?? null;
      const ids = stageIds.filter((one) => one === id || accessOf(one).open), stars = (count) => h('small', null, glyph('star'), String(count));
      if (where !== slot?.id || !front?.isConnected) { where = slot?.id; tried = slot && shownVersion(save, slot); front = windowPart(); }
      const place = (one) => { const { version } = decorState(save, one); return h('button', { class: 'nq-place tk-on' + (one === slot ? ' is-on' : '') + (version === null ? ' is-shut' : ''), type: 'button', onclick: () => show('myshop', { stageId: id, slotId: one === slot ? null : one.id }) }, picture(one.id, shownVersion(save, one) ?? 0), h('span', null, DECOR_NAMES[one.id].kind)); };
      const got = slots.filter((one) => decorState(save, one).version !== null).length;
      shop.put([
        top(t('装饰'), { back: () => ctx.turnTo('building', { stageId: id }), about: () => [h('p', null, t('第一轮每过 3 关，店里多一样东西。')), h('p', null, t('这 3 关的星星越多，能用的款式越好。')), h('p', null, t('拿到的款式都是你的，随时换。'))], right: h('span', { class: 'nt-tag' }, `${got}/${slots.length}`) }),
        ids.length > 1 && chips(ids.map((one) => ({ id: one, name: ctx.plus.shopname.shopName(getSave(), data, one) })), id, (one) => show('myshop', { stageId: one })),
        front,
        ...(LOOK_SHOWN ? [h('div', { class: 'nq-panel' }, h('div', { class: 'nq-places' }, slots.map(place)), slot && versions(slot))] : [h('div', { class: 'nt-card nq-places' }, slots.map(place)), slot && versions(slot)])]);
      on.front({ stageId: id, el: front, look: slot ? slot.id : 'shop' });

      // The three versions: a tap hangs one in the window; one of the player's own can stay there.
      function versions(one) {
        const state = decorState(save, one), hung = shownVersion(save, one), mine = (version) => state.version !== null && version <= state.version, starsOf = (level) => save.stars[level.id] ?? 0;
        // the level of the three with the fewest stars is where the next ones are easiest to get
        const target = one.levels.filter((level) => ctx.isLevelOpen(level) && starsOf(level) < 3).sort((a, b) => starsOf(a) - starsOf(b))[0];
        const [first, last] = [one.at - one.levels.length + 1, one.at].map((at) => levelNumber(data, id, at));
        return h('div', { class: 'nq-foot' },
          h('div', { class: 'nq-versions' }, [0, 1, 2].map((version) => h('button', { class: `nt-card nt-g${[1, 2, 4][version]} tk-on` + (version === tried ? ' is-on' : '') + (mine(version) ? '' : ' is-shut'), type: 'button', onclick: () => { if (tried === version) return; tried = version; on.tryDecor(one.id, version); shop.el.classList.add('nt-still'); myshop.render({ stageId: id, slotId: one.id }); } },
            picture(one.id, version), h('b', null, nameOf(one.id, version)), LOOK_SHOWN && version === hung ? h('i', { class: 'nq-hung', role: 'img', 'aria-label': t('现在用的') }) : version === hung ? h('small', { class: 'is-now' }, t('现在用的')) : mine(version) ? !LOOK_SHOWN && h('small', null, VERSION_NAMES[version]) : stars(VERSION_STARS[version])))),
          h('div', { class: 'nq-act' }, tried !== null && tried !== hung && mine(tried) ? main(t('换上'), () => on.hangDecor(one.id, tried))
            : target && (state.version === null || state.next !== null) ? h('span', { class: 'nq-need' }, t`第 ${first}～${last} 关的星星`, ' ', glyph('star'), `${state.stars}/9`) : !LOOK_SHOWN && h('span', null, t('最好的一款'))));
      }
    },
    leave() { where = null; front = null; },
  };

  /* ----------------------------------------------------- the great renovation */
  // A hoarding goes up, work is heard behind it, and the new shop is there.
  const moment = page('nq-new');
  let steps = [];
  const reward = {
    el: moment.el,
    leave() { steps.forEach(clearTimeout); steps = []; },
    /** news: growth.js shopNews; onward: { label, go, map } for the way on. */
    render({ news, onward }) {
      this.leave();
      const stageId = news.grown, stage = data.STAGES[stageId], room = windowPart(), boards = h('div', { class: 'tk-hoarding is-up', 'aria-hidden': 'true' }, h('span', null, t('装修中')), h('small', null, t('一锅端 · 很快重新开张')));
      const head = h('h2', null, t('大装修')), foot = h('div', { class: 'nt-foot is-quiet' }, onward.map && btn(t('先回地图'), { cls: 'is-big', go: onward.map }), main(t`进${stage.name}`, () => on.toMap(stageId)));
      moment.put([h('header', { class: 'nq-head' }, head), h('div', { class: 'nq-stage' }, room, boards),
        h('div', { class: 'nt-card nq-menu' }, h('b', null, t`一锅端${stage.name}`), h('div', null, stage.recipes.slice(0, 5).map((id) => h('span', null, h('img', { src: `assets/food/${id}.webp`, alt: '' }), data.RECIPES[id].name)))), foot]);
      for (const at of [150, 480, 810]) steps.push(setTimeout(() => sfx('add'), at));
      steps.push(setTimeout(() => foot.classList.remove('is-quiet'), WAY_ON_MS));
      const least = new Promise((resolve) => steps.push(setTimeout(resolve, HOARDING_MS)));
      Promise.all([on.front({ stageId, el: room, look: 'shop' }), least]).then(() => {
        if (moment.el.hidden) return;
        boards.classList.remove('is-up');
        head.textContent = t('新店开张');
        sfx('win');
        steps.push(setTimeout(() => foot.classList.remove('is-quiet'), 900));
      });
    },
  };
  return { screens: { myshop, reward } };
}
