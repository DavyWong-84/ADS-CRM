// 新手礼 (game/starter.js): a window with the eighteen presents of the first hours. On top the next one, with its
// countdown or the button that takes it; below it all of them in three groups, by how long each has to be waited for.
import { h } from './dom.js';
import { LOOK_SHOWN } from '../upcoming.js';
import { page, win, btn, tickMark } from './neat.js';
import { clay, clockText, everySecond } from './lifeparts.js';
import { sweepIcon } from './lifeicons.js';
import { rewardParts } from './dailysheet.js';
import { gotWindow, cheerFor } from './got.js';
import { t } from '../lang/lang.js';

/** @param {object} ctx  see createMenus (menus.js) */
export function createStarter({ data, icons, plus, on, getSave, closeSheet, toast, sfx }) {
  const { PARTS, PRESENTS, SKILL_BOX, BOX, starterState, presentOf } = plus.starter, { hours } = plus.cards.TRIAL_CARD;
  const { el, put } = page('is-over ne-starter');
  let got = null, taking = false;

  // [picture, how much, name] of everything in a present
  const parts = (present) => {
    const { sweeps, trials, skillBox, hire, star, box, ...plain } = presentOf(getSave(), data, present);
    return [
      trials > 0 && [h('span', { class: 'ne-vip' }, clay('pass'), h('em', null, 'VIP')), t`${hours} 小时`, t`VIP ${hours} 小时卡`],
      star > 0 && [LOOK_SHOWN ? clay('staff') : h('span', { class: 'ne-star' }, clay('staff'), h('em', null, 'A')), t('A 级'), t('A 级员工')],
      box > 0 && [clay('chest-open'), '', t('随机宝箱')],
      sweeps > 0 && [sweepIcon(), String(sweeps), t('扫荡卡')],
      skillBox > 0 && [clay('chest'), String(skillBox), t('技能随机宝箱')],
      hire > 0 && [clay('staff'), String(hire), t('员工')],
      ...rewardParts(plain),
    ].filter(Boolean);
  };
  const inWords = (present) => parts(present).map(([, much, name]) => (much && !name.includes(much) ? `${name} ×${much}` : name)).join(t('、'));
  const about = () => {
    const all = BOX.reduce((sum, { weight }) => sum + weight, 0);
    return [
      h('p', null, t('领了一份，下一份才开始倒数。关掉游戏，时间照样走。')),
      h('ul', null, [
        [t`VIP ${hours} 小时卡`, t`${hours} 小时里，终身卡和月卡能做的你都能做。什么时候开始用，你自己决定。`],
        [t('扫荡卡'), t('拿过三颗星的关卡，用一张就直接拿奖励，不用体力。')],
        [t('技能随机宝箱'), t`每个有一种技能的碎片 ${SKILL_BOX} 片。`],
        [t('随机宝箱'), BOX.map(({ weight, ...inside }) => `${rewardParts(presentOf(getSave(), data, inside)).map(([, much, name]) => `${name} ${much}`).join('') || `${t('燕窝')} ${inside.nest}`}（${Math.round((weight / all) * 100)}%）`).join(t('、'))],
      ].map(([name, text]) => h('li', null, h('b', null, name), h('span', null, text)))),
    ];
  };

  function take() {
    taking = true;                       // the page is drawn anew while the rule books it
    const res = on.takeStarter();
    taking = false;
    if (!res.ok) { sfx('error'); return; }
    sfx('star');
    got = res.got;
    draw();
    cheerFor(el);
  }
  const wait = (minutes) => (minutes < 60 ? t`每 ${minutes} 分钟` : t('每 1 小时'));

  function draw() {
    const save = getSave(), state = starterState(save, on.now()), next = PRESENTS[state.taken];
    if (got) {
      const vip = got.some(({ kind }) => kind === 'trial'), close = () => { got = null; if (next) draw(); else closeSheet(); };
      const use = () => { const res = on.startTrial(); if (res.ok) { sfx('win'); toast(t`VIP 开始了，${hours} 小时`); } close(); };
      put([], null, gotWindow({ data, icons, gifts: got, close, foot: vip ? [btn(t('留着以后用'), { cls: 'is-big', go: close }), btn(t('现在就用'), { kind: 'red', cls: 'is-big', go: use })] : null }));
      return;
    }
    if (!next) { if (!taking) closeSheet(); return; }
    const count = h('b', { class: 'ne-count' });
    const tick = () => { const now = starterState(getSave(), on.now()); if (now.ready !== state.ready || now.taken !== state.taken) { draw(); return; } count.textContent = clockText(now.left); };
    if (!state.ready) tick();
    let i = 0;
    const cell = (present) => {
      const at = i++, inside = parts(present), taken = at < state.taken, now = at === state.taken;
      return h(now && state.ready ? 'button' : 'div', { class: 'ne-one' + (taken ? ' is-taken' : now ? ' is-now' : '') + (at === PRESENTS.length - 1 ? ' is-last' : '') + (inside.length > 1 ? ' is-two' : ''), 'aria-label': inWords(present), ...(now && state.ready ? { type: 'button', onclick: take } : {}) },
        h('span', { class: 'ne-pics' }, inside.map(([icon]) => h('i', null, icon))), h('b', null, inside.map(([, much]) => much).filter(Boolean).join(' + ')), taken && tickMark());
    };
    const [[icon]] = parts(next);
    put([], null, win(t('新手礼'), closeSheet, [
      h('div', { class: 'nt-card ne-next' }, h('i', { class: 'nt-pic' }, icon), h('div', { class: 'nt-text' }, h('small', null, t('下一份')), h('b', null, inWords(next))),
        state.ready ? btn(t('领取'), { kind: 'red', cls: 'ne-take', go: take }) : count),
      PARTS.map(({ after, gifts }) => h('section', { class: 'ne-part is-' + gifts.length }, h('h3', null, wait(after)), h('div', null, PRESENTS.slice(i, i + gifts.length).map(cell)))),
    ], { wide: 356, about }));
    everySecond(state.ready ? el.querySelector('.ne-take') : count, tick);
  }
  return { starter: { el, render() { if (el.hidden) got = null; draw(); }, closed() { got = null; } } };
}
