// The player's own shop in the menus: the decorations on the map, the 我的店 page where every
// version can be tried on, and the moments when something new is put up or the whole shop is
// renovated. The shop itself is 3D and stands behind the overlay (stage/shopfront.js): a screen
// leaves a window free for it and says through on.front() what it should show there.
import { h, glyph } from './dom.js';
import { button, iconButton, coins, infoButton } from './parts.js';
import { DECOR_NAMES } from '../art/front/names.js';
import { VERSION_NAMES, VERSION_STARS, decorSlots, decorState, shownVersion, levelNumber } from '../game/growth.js';
import { t } from '../lang/lang.js';

const PICTURE = (id, version) => `assets/decor/${id}-${version}.webp`;
const FRONT_PICTURE = (stageId) => `assets/front/${stageId}.webp`;
const LOOK_FIRST_MS = 900;        // the shop is seen whole for a moment before the new thing comes down
const HOARDING_MS = 1500;         // the least time the renovation takes behind its hoarding
const WAY_ON_MS = 9000;           // after this the buttons are there, whatever became of the picture

/** What the parts of a decoration are called: kind (招牌) and the names of its versions. */
export const decorName = (id, version) => DECOR_NAMES[id].versions[version];

/**
 * ctx as in menus.js, plus
 *   accessOf(stageId), stageIds, venueTabs(ids, currentId, onPick)
 */
export function createMyShop(ctx) {
  const { data, on, stageIds, accessOf } = ctx;
  const whole = (text) => h('span', { class: 'tk-nowrap' }, text);     // never broken across two lines
  const levelRange = (slot) => {
    return whole(t`第 ${levelNumber(data, slot.stageId, slot.at - slot.levels.length + 1)} 到 ${levelNumber(data, slot.stageId, slot.at)} 关`);
  };
  const picture = (id, version, cls = '') => h('img', { class: `tk-decorpic ${cls}`, src: PICTURE(id, version), alt: decorName(id, version), loading: 'lazy', draggable: 'false' });
  const starCount = (have, of) => h('span', { class: 'tk-count' }, glyph('star'), `${have}/${of}`);

  // Under the three versions: what is still to be had, or that all of them are the player's to choose from.
  const versionNote = (slot, state) => (state.version !== null && state.next === null ? [whole(t('三款都是你的，随你换'))] : advice(slot, state));
  // What the player can still do about a decoration, in one line (its pieces, for h()).
  function advice(slot, state) {
    if (state.version === null) {
      const left = slot.levels.filter((level) => !(ctx.getSave().stars[level.id] > 0)).length;
      return left === slot.levels.length ? [levelRange(slot), t('都过了就有')] : [t`再过 ${left} 关就有`];
    }
    if (state.next === null) return [whole(t('9 颗星全拿，')), whole(t('最好的一款'))];
    return [whole(t`再 ${state.next - state.stars} 颗星，`), whole(t`换「${decorName(slot.id, state.version + 1)}」`)];
  }

  /* -------------------------------------------------------------------- map */

  /** The card after every third level: what those levels bring, or have brought. */
  function decorCard(slot) {
    const state = decorState(ctx.getSave(), slot), got = state.version !== null, hung = shownVersion(ctx.getSave(), slot);
    return h('button', {
      class: 'tk-decor tk-on' + (got ? ` is-v${hung}` : ' is-waiting'), type: 'button',
      'aria-label': t`${DECOR_NAMES[slot.id].kind}，${got ? VERSION_NAMES[hung] + decorName(slot.id, hung) : t('还没有')}，${state.stars}/9 颗星`,
      onclick: () => ctx.show('myshop', { stageId: slot.stageId, slotId: slot.id }),
    },
      picture(slot.id, hung ?? 0),
      h('span', { class: 'tk-decor__body' },
        h('span', { class: 'tk-decor__name' }, h('b', null, DECOR_NAMES[slot.id].kind),
          got ? h('span', { class: `tk-grade is-v${hung}` }, VERSION_NAMES[hung]) : h('span', { class: 'tk-decor__tag' }, t('奖励'))),
        h('span', { class: 'tk-decor__line' }, got ? decorName(slot.id, hung) + ' · ' : null, advice(slot, state))),
      starCount(state.stars, 9));
  }

  /** The card at the end of a venue: the renovation that makes the shop the next one. */
  function growCard(stageId) {
    const next = stageIds[stageIds.indexOf(stageId) + 1];
    if (!next) return null;
    const done = accessOf(next).open, stage = data.STAGES[next];
    return h('button', { class: 'tk-grow tk-on' + (done ? ' is-done' : ''), type: 'button', onclick: () => ctx.show('map', { stageId: next }) },
      h('img', { class: 'tk-grow__pic', src: FRONT_PICTURE(next), alt: '', loading: 'lazy', draggable: 'false' }),
      h('span', { class: 'tk-grow__body' },
        h('b', null, t`大装修 → ${stage.name}`),
        h('small', null, done ? t('装修好了，进去看看') : t`过了第 ${levelNumber(data, stageId, data.STAGES[stageId].levels.length - 1)} 关就动工`)),
      glyph(done ? 'next' : 'lock'));
  }

  /** The window over the level list: the shop as it stands, with the way into 我的店. */
  function mapWindow(stageId) {
    const el = h('button', { class: 'tk-window tk-on', type: 'button', 'aria-label': t('我的店'), onclick: () => ctx.show('myshop', { stageId }) },
      h('span', { class: 'tk-window__wait' }, t('布置中…')),
      h('span', { class: 'tk-window__tag' }, t('我的店'), glyph('next')));
    return el;
  }

  /** In place of the window while the venue is still closed: a picture of what the shop will be. */
  const closedWindow = (stageId) => h('div', { class: 'tk-window tk-window--closed' },
    h('img', { src: FRONT_PICTURE(stageId), alt: '', draggable: 'false' }),
    h('span', { class: 'tk-stamp tk-stamp--big' }, t('还没装修')));

  /* ----------------------------------------------------------------- 我的店 */
  let shown = null;            // the version hanging in the window now

  const myshop = {
    el: h('section', { class: 'tk-screen tk-myshop', hidden: true }),
    render({ stageId, slotId = null } = {}) {
      const id = stageId && data.STAGES[stageId] ? stageId : ctx.knownStage();
      const save = ctx.getSave(), slots = decorSlots(data, id), slot = slots.find((s) => s.id === slotId) ?? null;
      const ids = stageIds.filter((s) => s === id || accessOf(s).open);
      const windowEl = h('div', { class: 'tk-myshop__window' }, h('span', { class: 'tk-window__wait' }, t('布置中…')));
      shown = null;

      const chips = h('div', { class: 'tk-slots' },
        h('button', { class: 'tk-slot tk-slot--all tk-on' + (slot ? '' : ' is-current'), type: 'button', onclick: () => ctx.show('myshop', { stageId: id }) }, glyph('map'), h('span', null, t('整间店'))),
        slots.map((s) => {
          const state = decorState(save, s);
          return h('button', { class: 'tk-slot tk-on' + (s === slot ? ' is-current' : '') + (state.version === null ? ' is-waiting' : ''), type: 'button', onclick: () => ctx.show('myshop', { stageId: id, slotId: s.id }) },
            picture(s.id, shownVersion(save, s) ?? 0), h('span', null, DECOR_NAMES[s.id].kind));
        }));

      this.el.replaceChildren(
        h('header', { class: 'tk-bar' }, iconButton('back', t('返回'), () => on.toMap(id)), h('h2', { class: 'tk-bar__title' }, t('我的店')), infoButton(() => this.el, t('我的店'), () => h('p', null, t('每过 3 关，店里就多一样东西。'), t('星星越多，东西越好。'), t('拿到的每一款都可以随时换。'), t('属性照最好的一款算。'))), h('span', { class: 'tk-bar__gap' }), coins(save.coins)),
        ...[ctx.venueTabs(ids, id, (next) => ctx.show('myshop', { stageId: next }))].filter(Boolean),
        windowEl,
        h('div', { class: 'tk-myshop__foot' }, chips, slot ? versionRow(slot) : summary(id, slots)));
      on.front({ stageId: id, el: windowEl, look: slot ? slot.id : 'shop' });
    },
  };

  function summary(stageId, slots) {
    const save = ctx.getSave(), got = slots.filter((slot) => decorState(save, slot).version !== null).length;
    const words = [t`装饰 ${got}/${slots.length}`];
    return h('p', { class: 'tk-myshop__note' }, words.map((line) => h('span', { class: 'tk-nowrap' }, line)));
  }

  // The three versions side by side. A tap hangs that one in the window: one of the player's own stays there, the
  // others are only to look at.
  function versionRow(slot) {
    const state = decorState(ctx.getSave(), slot), note = h('p', { class: 'tk-myshop__note' }, versionNote(slot, state));
    const hung = shownVersion(ctx.getSave(), slot);
    const reached = (version) => state.version !== null && version <= state.version;
    const meta = (version) => (version === hung ? h('b', null, t('现在用的')) : reached(version) ? h('b', { class: 'is-free' }, t('换这款')) : [glyph('star'), `${VERSION_STARS[version]}`]);
    const cards = [0, 1, 2].map((version) => {
      const el = h('button', { class: `tk-version tk-on is-v${version}` + (version === hung ? ' is-own is-shown' : ''), type: 'button', onclick: () => {
        if (shown === version) return;
        if (reached(version)) { on.hangDecor(slot.id, version); return; }     // saved: the page is drawn anew
        shown = version;
        cards.forEach((card, i) => card.classList.toggle('is-shown', i === version));
        note.replaceChildren(t('先看看样子。'), levelRange(slot), whole(t`拿 ${VERSION_STARS[version]} 颗星就换上`));
        on.tryDecor(slot.id, version);
      } },
        picture(slot.id, version),
        h('span', { class: 'tk-version__name' }, decorName(slot.id, version)),
        h('span', { class: 'tk-version__meta' }, meta(version)));
      return el;
    });
    shown = hung;
    // the level of the three with the fewest stars is where the next ones are easiest to get
    const save = ctx.getSave(), starsOf = (level) => save.stars[level.id] ?? 0;
    const target = slot.levels.filter((level) => ctx.isLevelOpen(level) && starsOf(level) < 3).sort((a, b) => starsOf(a) - starsOf(b))[0];
    return [h('div', { class: 'tk-versions' }, cards), h('div', { class: 'tk-myshop__row' }, note,
      target && button(t('去拿星星'), { variant: 'yellow', icon: 'star', cls: 'tk-btn--small', onclick: () => ctx.show('intro', { level: target }) }))];
  }

  /* ---------------------------------------------------------------- the moment */
  let steps = [];

  const reward = {
    el: h('section', { class: 'tk-screen tk-reward', hidden: true }),
    leave() { steps.forEach(clearTimeout); steps = []; },
    /** news: growth.js shopNews; onward: { label, icon, go } for the button that leads on. */
    render({ news, onward }) {
      this.leave();
      // however long the shop takes, the way on is there after a while
      steps.push(setTimeout(() => { for (const foot of this.el.querySelectorAll('.is-quiet')) foot.classList.remove('is-quiet'); }, WAY_ON_MS));
      if (news.decor) this.newDecor(news, onward); else this.renovation(news.grown, onward);
    },
    newDecor(news, onward) {
      const { id, stageId, from: before, to } = news.decor;
      const slot = decorSlots(data, stageId).find((s) => s.id === id), state = decorState(ctx.getSave(), slot);
      const windowEl = h('div', { class: 'tk-reward__window' });
      const next = news.grown ? button(t('大装修！'), { variant: 'red', icon: 'next', cls: 'tk-btn--big', onclick: () => ctx.show('reward', { news: { decor: null, grown: news.grown }, onward }) })
        : button(onward.label, { variant: 'red', icon: onward.icon, cls: 'tk-btn--big', onclick: onward.go });
      const foot = h('div', { class: 'tk-reward__foot is-quiet' },
        h('div', { class: 'tk-reward__card' },
          h('p', { class: 'tk-reward__kind' }, `${DECOR_NAMES[id].kind} · `, h('span', { class: `tk-grade is-v${to}` }, VERSION_NAMES[to])),
          h('h2', { class: 'tk-reward__name' }, decorName(id, to)),
          h('div', { class: 'tk-reward__row' }, [0, 1, 2].map((v) => h('span', { class: 'tk-reward__step' + (v === to ? ' is-now' : v < to ? ' is-past' : '') },
            picture(id, v), h('small', null, glyph('star'), VERSION_STARS[v])))),
          h('p', { class: 'tk-reward__note' }, levelRange(slot), whole(t`一共 ${state.stars} 颗星。`), state.next === null ? whole(t('满星，最好的一款！')) : [advice(slot, state), t('。')])),
        next);
      this.el.replaceChildren(
        h('div', { class: 'tk-reward__head' }, h('span', { class: 'tk-stamp tk-stamp--big' }, before === null ? t('店里添新东西') : t('换上更好的'))),
        windowEl, foot);
      // first the shop as it was, then closer, then the new thing comes down
      const shot = { stageId, el: windowEl, decor: { [id]: news.decor.hung ?? before } };
      on.front({ ...shot, look: 'shop' }).then((ok) => {
        if (this.el.hidden) return;
        if (!ok) { foot.classList.remove('is-quiet'); return; }     // no shop to show it in: the card says what it is
        steps.push(setTimeout(() => {
          on.front({ ...shot, look: id });
          steps.push(setTimeout(() => {
            on.tryDecor(id, to).then(() => { ctx.sfx('star'); });
            steps.push(setTimeout(() => foot.classList.remove('is-quiet'), 700));
          }, 700));
        }, LOOK_FIRST_MS));
      });
    },
    // The big renovation: a hoarding goes up, work is heard behind it, and the new shop is there.
    renovation(stageId, onward) {
      const stage = data.STAGES[stageId], windowEl = h('div', { class: 'tk-reward__window' });
      const boards = h('div', { class: 'tk-hoarding is-up', 'aria-hidden': 'true' }, h('span', null, t('装修中')), h('small', null, t('一锅端 · 很快重新开张')));
      const foot = h('div', { class: 'tk-reward__foot is-quiet' },
        h('div', { class: 'tk-reward__card' },
          h('p', { class: 'tk-reward__kind' }, t('大装修完成')),
          h('h2', { class: 'tk-reward__name' }, t`一锅端${stage.name}`),
          h('p', { class: 'tk-reward__note' }, t`${stage.sub}。新菜单：`, stage.recipes.slice(0, 4).map((id, i, all) => whole(data.RECIPES[id].name + (i < all.length - 1 ? t('、') : ' …'))))),
        button(t`进${stage.name}`, { variant: 'red', icon: 'next', cls: 'tk-btn--big', onclick: () => on.toMap(stageId) }),
        onward.map && button(t('先回地图'), { variant: 'ghost', cls: 'tk-btn--small', onclick: onward.map }));
      const head = h('div', { class: 'tk-reward__head' }, h('span', { class: 'tk-stamp tk-stamp--big' }, t('大装修')));
      this.el.replaceChildren(head, windowEl, boards, foot);
      for (const at of [150, 480, 810]) steps.push(setTimeout(() => ctx.sfx('add'), at));
      const least = new Promise((resolve) => steps.push(setTimeout(resolve, HOARDING_MS)));
      Promise.all([on.front({ stageId, el: windowEl, look: 'shop' }), least]).then(() => {
        if (this.el.hidden) return;
        boards.classList.remove('is-up');
        head.firstElementChild.textContent = t('新店开张');
        ctx.sfx('win');
        steps.push(setTimeout(() => foot.classList.remove('is-quiet'), 900));
      });
    },
  };

  /** On the bill: how the three levels this one belongs to stand, or what the result has brought. */
  function billLine(level) {
    const stageId = stageIds.find((id) => data.STAGES[id].levels.some((l) => l.id === level.id));
    const slot = decorSlots(data, stageId).find((s) => s.levels.some((l) => l.id === level.id));
    if (!slot) return null;
    const state = decorState(ctx.getSave(), slot);
    return h('div', { class: 'tk-billdecor' },
      picture(slot.id, state.version ?? 0, state.version === null ? 'is-waiting' : ''),
      h('span', null, h('b', null, `${DECOR_NAMES[slot.id].kind}${state.version === null ? '' : ' · ' + VERSION_NAMES[state.version]}`), h('small', null, advice(slot, state))),
      starCount(state.stars, 9));
  }

  return { screens: { myshop, reward }, decorCard, growCard, mapWindow, closedWindow, billLine };
}
