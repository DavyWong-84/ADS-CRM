// 选一位头家: shown once, before the first level (or at the next visit of a player from before there
// was a choice). Four people, 50 points each, spread differently: one of them stands on the platform,
// the five-sided chart shows at a glance what is strong. The rules are in game/hero.js.
import { h, prefersLessMotion } from './dom.js';
import { button } from './parts.js';
import { personPicture, standPicture, facePicture } from './lifeparts.js';
import { redButton, fitted } from './levelpages.js';
import { BRIGHT } from '../upcoming.js';
import { attrIcon, ATTR_COLOURS } from './lifeicons.js';
import { t } from '../lang/lang.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const FULL = 18;                      // points at the chart's edge: a little more than anybody begins with
const RADIUS = 50, RINGS = [6, 12, 18];
const MORPH_MS = 260, SWIPE_PX = 40;

// Corner i of five, first one on top, `share` of the way out from the middle.
const corner = (i, share) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * RADIUS * share, Math.sin(a) * RADIUS * share]; };
const outline = (shares) => shares.map((share, i) => corner(i, share).map((n) => n.toFixed(1)).join()).join(' ');

export function createWhoScreen({ on, plus, getSave }) {
  const { CHARACTERS, CHARACTER_ORDER, ATTR_ORDER, ATTRS, TALENTS, talentLine } = plus.hero;
  let who = CHARACTER_ORDER[0], drawn = null, run = 0;
  const el = h('section', { class: 'tk-screen tkw-who' + (BRIGHT ? ' is-dusk' : ''), hidden: true });

  const sharesOf = (id) => ATTR_ORDER.map((attr) => CHARACTERS[id].base[attr] / FULL);
  const best = (id) => ATTR_ORDER.reduce((most, attr) => (CHARACTERS[id].base[attr] > CHARACTERS[id].base[most] ? attr : most));

  function svg(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  }

  /** The five-sided chart. It grows from the last person's shape into this one's. */
  function chart() {
    const { base } = CHARACTERS[who], to = sharesOf(who), from = drawn ?? to.map(() => 0), mine = ++run;
    const web = svg('svg', { viewBox: '-52 -52 104 104', class: 'tkw-web', 'aria-hidden': 'true' });
    for (const ring of [...RINGS].reverse()) svg('polygon', { points: outline(to.map(() => ring / FULL)), class: 'tkw-web__ring' }, web);
    for (let i = 0; i < 5; i++) { const [x, y] = corner(i, 1); svg('line', { x1: 0, y1: 0, x2: x, y2: y, class: 'tkw-web__spoke' }, web); }
    const shape = svg('polygon', { points: outline(from), class: 'tkw-web__shape' }, web);
    const began = performance.now();
    const step = (time) => {
      if (mine !== run) return;
      const part = prefersLessMotion() ? 1 : Math.min(1, Math.max(0, (time - began) / MORPH_MS)), eased = 1 - (1 - part) ** 3;
      drawn = to.map((share, i) => from[i] + (share - from[i]) * eased);
      shape.setAttribute('points', outline(drawn));
      if (part < 1) requestAnimationFrame(step);
    };
    step(began);
    requestAnimationFrame(step);
    return h('div', { class: 'tkw-chart', role: 'img', 'aria-label': ATTR_ORDER.map((id) => `${ATTRS[id].name} ${base[id]}`).join('，') }, web,
      ATTR_ORDER.map((id, i) => {
        const [x, y] = corner(i, 1);
        return h('div', { class: `tkw-corner tkw-corner--${i}` + (id === best(who) ? ' is-best' : ''), style: { '--x': (x / RADIUS).toFixed(3), '--y': (y / RADIUS).toFixed(3), '--c': ATTR_COLOURS[id] } },
          attrIcon(id), h('span', null, ATTRS[id].name), h('b', null, String(base[id])));
      }));
  }

  function choose(id) {
    if (id === who) return;
    who = id;
    render();
  }
  const stepTo = (by) => choose(CHARACTER_ORDER[(CHARACTER_ORDER.indexOf(who) + by + CHARACTER_ORDER.length) % CHARACTER_ORDER.length]);

  /** The same page in the evening street: the person in clay at the left, one cream card at the right, four faces, one button. */
  function renderBright() {
    const { name, was } = CHARACTERS[who], strong = best(who), moved = el.dataset.who !== who;
    let startX = null;
    el.dataset.who = who;
    el.replaceChildren(
      h('header', { class: 'tkw-bar' }, h('h2', null, t('先选一位头家'))),
      h('div', {
        class: 'tkw-scene', onpointerdown: (e) => { startX = e.clientX; },
        onpointerup: (e) => { if (startX !== null && Math.abs(e.clientX - startX) > SWIPE_PX) stepTo(e.clientX < startX ? 1 : -1); startX = null; },
      },
        h('div', { class: 'tkw-back', 'aria-hidden': 'true' }),
        h('img', { class: 'tkw-stand' + (moved ? ' is-new' : ''), src: standPicture(who), alt: '', draggable: 'false', decoding: 'sync' }),
        h('div', { class: 'tkw-sheet' },
          h('h3', null, name), h('p', { class: 'tkw-sheet__was' }, was),
          h('p', { class: 'tkw-sheet__best' }, h('b', null, t`${ATTRS[strong].name}最高`), h('span', null, ATTRS[strong].does)),
          chart(),
          h('p', { class: 'tkw-sheet__talent' }, h('b', null, t`天赋：${TALENTS[who].name}`), h('span', null, talentLine(who))))),
      h('div', { class: 'tkw-frame', role: 'group', 'aria-label': t('先选一位头家') }, CHARACTER_ORDER.map((id) =>
        h('button', { class: 'tkw-one tk-on' + (id === who ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === who), 'aria-label': `${CHARACTERS[id].name}，${CHARACTERS[id].was}`, onclick: () => choose(id) },
          h('img', { src: facePicture(id), alt: '', draggable: 'false', decoding: 'sync' }), h('b', { style: fitted(CHARACTERS[id].name) }, CHARACTERS[id].name)))),
      h('p', { class: 'tkw-once' }, h('span', null, t('确定后不能更换'))),
      h('footer', { class: 'tkw-end' }, redButton(t`就选${name}`, () => on.chooseWho(who))));
  }

  function render() {
    if (BRIGHT) { renderBright(); return; }
    const { name, was, line } = CHARACTERS[who], strong = best(who), played = Object.keys(getSave().stars).length > 0;
    let startX = null;
    const moved = el.dataset.who !== who;
    el.dataset.who = who;
    el.replaceChildren(
      h('header', { class: 'tkw-head' },
        h('h2', null, t('先选一位头家')),
        h('p', null, played ? t('你的进度都还在，只差选一个人') : t('四个人一样强，长处不一样'))),
      h('div', {
        class: 'tkw-stage', onpointerdown: (e) => { startX = e.clientX; },
        onpointerup: (e) => { if (startX !== null && Math.abs(e.clientX - startX) > SWIPE_PX) stepTo(e.clientX < startX ? 1 : -1); startX = null; },
      },
        h('div', { class: 'tkw-stage__beam', 'aria-hidden': 'true' }),
        h('div', { class: 'tkw-stage__floor', 'aria-hidden': 'true' }),
        h('img', { class: 'tkw-figure' + (moved ? ' is-new' : ''), src: personPicture(who), alt: '', draggable: 'false', decoding: 'sync' }),
        h('p', { class: 'tkw-says' }, line)),
      h('div', { class: 'tkw-card' },
        h('div', { class: 'tkw-card__text' },
          h('h3', null, name), h('p', { class: 'tkw-was' }, was),
          h('p', { class: 'tkw-best', style: { '--c': ATTR_COLOURS[strong] } }, h('b', null, t`${ATTRS[strong].name}最高`), h('span', null, ATTRS[strong].does)),
          h('p', { class: 'tkw-talent' }, h('b', null, t`天赋：${TALENTS[who].name}`), h('span', null, talentLine(who)))),
        chart()),
      h('div', { class: 'tkw-row', role: 'group', 'aria-label': t('先选一位头家') }, CHARACTER_ORDER.map((id) =>
        h('button', { class: 'tkw-pick tk-on' + (id === who ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === who), 'aria-label': `${CHARACTERS[id].name}，${CHARACTERS[id].was}`, onclick: () => choose(id) },
          h('span', { class: 'tkw-pick__face' }, h('img', { src: personPicture(id), alt: '', draggable: 'false', decoding: 'sync' })),
          h('b', null, CHARACTERS[id].name)))),
      h('footer', { class: 'tkw-foot' },
        button(t`就选${name}`, { variant: 'red', cls: 'tk-btn--big', onclick: () => on.chooseWho(who) }),
        h('p', null, t('选好就不换了。以后每升一级，可以自己加点；天赋也能强化'))));
  }

  return { el, render: () => { drawn = null; render(); } };
}
