// The HUD's part for skills: the row of skill buttons under the trays, red packets
// on the counter, the look of a running skill and the temper badge on an order slip.
// hud.js calls into it at four points (frame, event, anchorOf, dressSlip) and works
// unchanged when it is absent.
import { mateFace } from './mate.js';
import { h, prefersLessMotion } from './dom.js';
import { skillIcon, packetIcon, temperIcon, shardIcon, coinIcon, SKILL_COLOURS, picture, disc, line, dot, INK } from './skillicons.js';
import { t, localize } from '../lang/lang.js';
import { LOOK_SHOWN } from '../upcoming.js';

// who walked away
const crossFace = () => picture('tks-cross', disc(24, 24, 19, '#EF4B3A', 2.4) + line('M12.500 16.500L20 20.500M35.500 16.500L28 20.500', INK, 3) + dot(17.500, 23.500, 2.600, INK) + dot(30.500, 23.500, 2.600, INK) + line('M16.500 35Q24 27.500 31.500 35', INK, 3));
export const SKILL_BAR_H = LOOK_SHOWN ? 0 : 66; // px the camera keeps free for the row (main.js layout); at the two ends of the counter it takes none
const PACKET_W = 46, PACKET_H = 56;
const PACKET_LAST_SECONDS = 3;                // it starts to blink this long before it goes
const CALL_AT = 0.3;                          // patience at which the skill that would help lights up
const REFUSALS = localize({ 'none-left': '这关用完了', running: '还在用着', 'not-needed': '现在还不用', 'by-itself': '不用点，自己会帮忙' });

/**
 * @param {{ data: object, on: object, powers: object }} ctx  powers = game/powers.js
 */
export function createSkillBar({ data, on, powers }) {
  const { SKILLS, TEMPERS, GREET, REGULARS } = powers;
  const bar = h('div', { class: 'tks-bar' + (LOOK_SHOWN ? ' is-ends' : '') });
  let barAt = '';
  const packetLayer = h('div', { class: 'tk-layer' });
  const waveLayer = h('div', { class: 'tk-layer' });
  const frost = h('i', { class: 'tks-fx tks-fx--freeze' });
  const blaze = h('i', { class: 'tks-fx tks-fx--boost' });
  const effects = h('div', { class: 'tk-layer tks-effects' }, frost, blaze);

  let buttons = new Map();       // skill id -> { el, count, ring, uses, on, full, called }
  let packets = new Map();       // customer uid -> { el, x, y, late }
  let running = '';
  let waves = [];                // per place at the counter: the 招呼 bubble { el, x, y, shown }
  let secrets = new Map();       // customer uid -> the cover over an order that is only 老样子
  let greets = false, livesLeft = null, way = null, walked = null;      // way: the customers of this floor as blocks (美食中心)
  let floor = 0, paid = 0, perFloor = 0;   // 美食中心: the floor in play, and how many customers one has (0 = another level)
  let root = null;               // the HUD's root: carries the classes of running skills

  function build(skills) {
    buttons = new Map(Object.entries(skills).map(([id, { value }]) => {
      const count = h('b', { class: 'tks-skill__count' });
      const el = h('button', {
        class: 'tks-skill tk-on' + (SKILLS[id].passive ? ' is-passive' : ''), type: 'button', 'aria-label': SKILLS[id].name, 'data-skill': id,
        style: { '--tks-c': SKILL_COLOURS[id] }, onclick: () => on.useSkill(id),
      }, h('span', { class: 'tks-skill__face' }, skillIcon(id)), h('span', { class: 'tks-skill__name' }, SKILLS[id].short), count);
      return [id, { el, count, full: value, uses: -1, share: -1, called: false }];
    }));
    bar.replaceChildren(...[...buttons.values()].map((rec) => rec.el));
    bar.hidden = buttons.size === 0;
  }

  /** A new run. `play`: the `powers` of the sim (collection.js levelPowers), null = none. */
  function start(play, hudRoot) {
    root = hudRoot;
    build(play?.skills ?? {});
    packetLayer.replaceChildren();
    waveLayer.replaceChildren();
    packets = new Map();
    secrets = new Map();
    waves = [];
    greets = !!play?.greet;
    setRunning('');
  }

  function setRunning(ids) {
    if (ids === running) return;
    running = ids;
    for (const id of ['freeze', 'boost', 'double']) root.classList.toggle('is-' + id, ids.includes(id));
  }

  function frameButtons(state) {
    const { uses, on: left } = state.skills;
    const waiting = state.customers.filter((c) => c && c.state === 'waiting');
    const inNeed = waiting.some((c) => c.patience < CALL_AT) && !(left.freeze > 0);
    for (const [id, rec] of buttons) {
      if (uses[id] !== rec.uses) {
        if (rec.uses >= 0 && uses[id] > rec.uses) pop(rec.el);
        rec.uses = uses[id];
        rec.count.textContent = String(uses[id]);
      }
      const seconds = left[id] ?? 0;
      const share = Math.ceil((seconds / rec.full) * 60) / 60;
      if (share !== rec.share) {
        rec.share = share;
        rec.el.style.setProperty('--tks-left', String(share));
        rec.el.classList.toggle('is-on', share > 0);
      }
      const empty = uses[id] === 0 && share === 0;
      if (empty !== rec.empty) { rec.empty = empty; rec.el.classList.toggle('is-empty', empty); }
      const called = inNeed && !empty && (id === 'freeze' || id === 'tea');
      if (called !== rec.called) { rec.called = called; rec.el.classList.toggle('is-called', called); }
    }
    setRunning(Object.keys(left).filter((id) => left[id] > 0).join());
  }

  function framePackets(state, anchor) {
    for (const [uid, rec] of packets) {
      if (state.packets.some((packet) => packet.uid === uid)) continue;
      rec.el.remove();
      packets.delete(uid);
    }
    for (const packet of state.packets) {
      let rec = packets.get(packet.uid);
      if (!rec) {
        const el = h('button', { class: 'tks-packet tk-on', type: 'button', 'aria-label': t('红包'), onclick: () => on.tapPacket(packet.uid) },
          h('span', { class: 'tks-packet__in' }, packetIcon()));
        rec = { el, x: 0, y: 0, late: false };
        packets.set(packet.uid, rec);
        packetLayer.append(el);
      }
      const a = anchor('packet:' + packet.pos);
      const x = Math.round(a.x - PACKET_W / 2), y = Math.round(a.y - PACKET_H);
      if (x !== rec.x || y !== rec.y) { rec.x = x; rec.y = y; rec.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
      const late = packet.left < PACKET_LAST_SECONDS;
      if (late !== rec.late) { rec.late = late; rec.el.classList.toggle('is-late', late); }
    }
  }

  // A customer who is getting restless and was not greeted yet: a bubble next to him asks for it.
  // It only shows; the tap goes to the customer himself (stage.js pick).
  function frameWaves(state, anchor) {
    state.customers.forEach((customer, pos) => {
      const wanted = !!customer && customer.state === 'waiting' && !customer.greeted && (customer.patience < GREET.callAt || customer.secret);
      let rec = waves[pos];
      if (!wanted && !rec?.shown) return;
      if (!rec) {
        rec = waves[pos] = { el: h('div', { class: 'tks-wave' }), x: 0, y: 0, shown: false, text: '' };
        waveLayer.append(rec.el);
      }
      if (wanted !== rec.shown) { rec.shown = wanted; rec.el.classList.toggle('is-shown', wanted); }
      if (!wanted) return;
      const text = customer.secret ? t('问一问') : t('招呼');
      if (text !== rec.text) { rec.text = text; rec.el.replaceChildren(h('span', null, text)); }
      const a = anchor(`customer:${pos}:body`);
      const x = Math.round(a.x), y = Math.round(a.y);
      if (x !== rec.x || y !== rec.y) { rec.x = x; rec.y = y; rec.el.style.transform = `translate3d(${x}px,${y}px,0)`; }
    });
  }

  // 不打烊: the bar under the takings fills towards the record, and hearts say how many more
  // customers may walk away.
  function resetTopbar(level, moneyBox) {
    livesLeft = null; walked = null;
    floor = 0; paid = 0;
    perFloor = level.court ? level.endless.wave : 0;
    root.classList.toggle('is-endless', !!level.endless);
    root.classList.toggle('is-court', !!level.court);
    moneyBox.querySelector('.tks-way')?.remove();
    way = perFloor ? { no: h('b'), count: h('span'), blocks: Array.from({ length: perFloor }, () => h('i')) } : null;
    if (way) moneyBox.append(h('div', { class: 'tks-way' }, h('div', null, way.no, way.count), h('div', { class: 'tks-way__blocks' }, way.blocks)));
    moneyBox.classList.toggle('has-record', !!level.endless && (!!level.court || level.record > 0));
  }

  function frameLives(state, el, strikes) {
    const left = Math.max(0, strikes - state.lost), on = perFloor ? Math.floor(state.served / perFloor) + 1 : 0;
    if (way && state.served !== walked) {
      walked = state.served;
      const here = walked % perFloor;
      way.no.textContent = t`第 ${on} 层`;
      way.count.textContent = `${here}/${perFloor}`;
      way.blocks.forEach((block, i) => block.classList.toggle('is-on', i < here));
    }
    if (on !== floor && floor > 0 && way) pop(way.no);
    floor = on;
    if (left === livesLeft) return;
    if (livesLeft !== null) pop(el);
    livesLeft = left;
    if (way) { el.replaceChildren(crossFace(), h('span', { class: 'tks-gone', 'aria-label': t`还可以跑掉 ${left} 位` }, `${strikes - left}/${strikes}`)); return; }
    el.replaceChildren(h('span', { class: 'tks-lives', 'aria-label': t`还可以跑掉 ${left} 位` }, Array.from({ length: strikes }, (_, i) => h('i', { class: 'tks-heart' + (i < left ? '' : ' is-gone') }))));
  }

  function frame(state, anchor) {
    if (greets) frameWaves(state, anchor);
    if (!state.skills) return;
    if (LOOK_SHOWN) {        // at the ends of the counter, between the customers and the pans: one on the right, two on both sides
      const a = anchor('ends'), at = a.visible ? `translate3d(${Math.round(a.x)}px,${Math.round(a.y)}px,0)` : '';
      if (at && at + a.w !== barAt) { barAt = at + a.w; bar.style.transform = at; bar.style.width = `${Math.round(a.w)}px`; }
    }
    frameButtons(state);
    framePackets(state, anchor);
  }

  function pop(el) {
    if (prefersLessMotion() || !el.animate) return;
    el.animate([{ scale: '1' }, { scale: '1.22' }, { scale: '1' }], { duration: 320, easing: 'ease-out' });
  }

  /** What was in a packet, as picture and words (also used on the bill). */
  function giftLabel(gift) {
    if (gift.kind === 'use') return [skillIcon(gift.skill), SKILLS[gift.skill].passive ? t`${SKILLS[gift.skill].short}再帮几份` : t`${SKILLS[gift.skill].short} +${gift.count} 次`];
    if (gift.kind === 'shards') return [shardIcon(gift.skill), t`${SKILLS[gift.skill].short}碎片 ×${gift.count}`];
    return [coinIcon(), `+${data.CURRENCY}${gift.amount}`];
  }

  /** @param {{ float: Function, banner: Function }} show  the HUD's own ways of saying something */
  function event(evt, anchor, show) {
    if (evt.type === 'skill') {
      show.banner(SKILLS[evt.id].name, 'tks-banner', 1100, { '--tks-c': SKILL_COLOURS[evt.id] });
      const rec = buttons.get(evt.id);
      if (rec) pop(rec.el);
    } else if (evt.type === 'helped') {
      show.float('slot:' + evt.slotId, anchor, 'tks-call tks-call--help', evt.mate ? mateFace() : skillIcon('helper'), t('这份我来！'));
      const rec = !evt.mate && buttons.get('helper');
      if (rec) pop(rec.el);
    } else if (evt.type === 'packetTaken') {
      show.float('packet:' + evt.pos, anchor, 'tks-float', ...giftLabel(evt.gift));
    } else if (evt.type === 'reject' && evt.kind === 'skill' && REFUSALS[evt.reason]) {
      show.float('hud:skill:' + evt.id, anchor, 'tk-float--reject', REFUSALS[evt.reason]);
    } else if (evt.type === 'twice') {
      show.float('slot:' + evt.slotId, anchor, 'tks-float', evt.amount ? t`多出一份，打包卖 +${data.CURRENCY}${evt.amount.toFixed(2)}` : t('多出一份！'));
    } else if (perFloor && evt.type === 'customerPaid') {
      paid++;
      if (paid % perFloor === 0) show.banner(t`第 ${paid / perFloor + 1} 层`, 'tks-banner', 1100, { '--tks-c': '#1FA67A' });
    } else if (evt.type === 'wave') {
      if (!perFloor) show.banner(t`第 ${evt.number} 轮，更快了！`, 'tks-banner', 1100, { '--tks-c': '#E5342B' });
    } else if (evt.type === 'greet') {
      const at = `customer:${evt.pos}:body`;
      show.float(at, anchor, 'tks-call', GREET.calls[evt.uid % GREET.calls.length]);
      setTimeout(() => show.float(at, anchor, 'tks-reply', GREET.replies[evt.customerType]), 420);
    } else if (evt.type === 'reject' && evt.kind === 'customer' && evt.reason === 'greeted') {
      show.float(`customer:${evt.id}:body`, anchor, 'tk-float--reject', t('打过招呼了'));
    } else if (evt.type === 'revealed') {
      secrets.get(evt.uid)?.classList.add('is-told');
    } else if (evt.type === 'regularServed') {
      show.float(`customer:${evt.pos}:body`, anchor, 'tks-reply tks-reply--heart', evt.remembered ? t('还是你懂我！') : t('好吃！'), h('i', { class: 'tks-heart' }));
    }
  }

  /** Where the tutorial finds a skill button or the packet on the counter: 'hud:skill:<id>', 'hud:packet'. */
  function anchorOf(key) {
    const el = key === 'hud:packet' ? packets.values().next().value?.el : buttons.get(key.split(':')[2])?.el;
    if (!el || !root) return null;
    const base = root.getBoundingClientRect(), box = el.getBoundingClientRect();
    return { x: box.left - base.left + box.width / 2, y: box.top - base.top + box.height / 2, w: box.width, h: box.height, s: 1, visible: true };
  }

  /** The badge that says what kind of customer this is; a regular has a name, and hearts. */
  function dressSlip(paper, customer) {
    if (customer.regular) {
      const { id, hearts } = customer.regular;
      paper.append(h('span', { class: 'tks-temper tks-temper--regular' }, h('i', { class: 'tks-heart' }), REGULARS.people[id].name, hearts > 0 && h('small', null, String(hearts))));
      if (customer.secret) {
        const cover = h('div', { class: 'tks-usual' }, h('b', null, t('老样子')), h('small', null, t('还记得吗？')));
        paper.append(cover);
        secrets.set(customer.uid, cover);
      }
      return;
    }
    if (customer.lavish) { paper.append(h('span', { class: 'tks-temper tks-temper--lavish' }, coinIcon(), t`豪客 ×${customer.lavish}`)); return; }
    if (!customer.temper) return;
    paper.append(h('span', { class: `tks-temper tks-temper--${customer.temper}` }, temperIcon(customer.temper), TEMPERS[customer.temper].name));
  }

  return { layers: [effects, waveLayer, packetLayer, bar], start, frame, resetTopbar, frameLives, event, anchorOf, dressSlip, giftLabel };
}
