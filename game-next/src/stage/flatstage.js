// The picture kitchen: the counter as the cook sees it, put together from ready-made pictures
// (assets/kitchen) instead of 3D. It offers what stage.js offers while a level is played, so the game
// and its overlay do not know the difference; createKitchen() below hands every call to the right one.
//   where everything stands: flatplan.js     what it looks like: flat.css     steam, sparks, drops: flatfx.js
import { bossSheet } from '../ui/bosspic.js';
import { happenPic, HAPPEN_SHEET } from '../ui/happening.js';
import { flatPlan, WOK, TRAY_RATIO } from './flatplan.js';
import { createFx } from './flatfx.js';
import { customerSpots } from './people2d.js';
import { lookOf, trayOf } from './foodpictures.js';
import { LOOK_SHOWN } from '../upcoming.js';

const DIR = './assets/kitchen/';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const HIDDEN = { x: 0, y: 0, s: 1, visible: false };

/** The places that have been drawn this way: what is behind the counter, the edge of the roof over it, its top. */
export const DRAWN = {
  hawker: { room: 'street', roof: 'awning', table: 'counter' },
  kopitiam: { room: 'room-kopitiam', roof: 'awning-kopitiam', table: 'counter-kopitiam' },
  daichow: { room: 'room-daichow', roof: 'awning-daichow', table: 'counter' },
  restaurant: { room: 'room-restaurant', roof: 'awning-restaurant', table: 'counter-restaurant' },
  foodcourt: { room: 'room-court', roof: 'awning-court', table: 'counter-court' },
};
const WOKS = ['iron', 'enamel', 'porcelain', 'gold'];

// What the food lies in. heat: 'fire' stands over the burner, 'coal' has embers of its own, none is a cold place;
// move: what the food does while it is being made (see syncSlot).
const STOVES = {
  wok: { heat: 'fire', move: 'toss' }, pot: { heat: 'fire', move: 'boil' }, claypot: { heat: 'fire', move: 'boil' }, steamer: { heat: 'fire', move: 'boil' },
  grill: { heat: 'coal', move: 'turn' }, roaster: { heat: 'coal', move: 'turn' }, bar: { heat: null, move: 'stir', steam: true }, platter: { heat: null, move: 'toss' },
};
// The raw things lie in layers: what is liquid or wide goes under the rest, sauces and greens on top of it.
const LAYER = { curry: 1, herbs: 1, kopi: 1, bread: 1, veg: 1, teh: 2, kaya: 2, kwayteow: 2, yellowmee: 2, radishcake: 2, noodle: 2, rice: 2, fish: 2, crab: 2, crackers: 2, duck: 3, porkstrip: 3, sweetsour: 4, curryleaf: 5, sambal: 5, kamheong: 5, ginger: 5, glaze: 5, salmon: 5, milk: 5, butter: 5 };
const rawOf = (id, type) => `${DIR}in-${id === 'egg' && type === 'pot' ? 'egg_pot' : id}.webp`;      // an egg goes into the pot in its shell

const div = (cls, ...kids) => { const el = document.createElement('div'); el.className = cls; el.append(...kids); return el; };
const pic = (src, cls = '') => { const el = new Image(); el.src = src; el.alt = ''; el.draggable = false; if (cls) el.className = cls; return el; };
const box = (el, x, y, w, h) => { el.style.left = `${x - w / 2}px`; el.style.top = `${y - h / 2}px`; el.style.width = `${w}px`; el.style.height = `${h}px`; };
const nameOf = (dish) => lookOf(dish.recipe, dish.mods);
const plateOf = (dish) => `./assets/food/${nameOf(dish)}.webp`;

// Pictures fetched and unpacked before they are needed. They are held here, the latest used last, so that the browser
// does not let go of them; the oldest leave when there are many.
const held = new Map(), HELD = 180;
function fetchPic(src) {
  let one = held.get(src);
  if (one) held.delete(src);
  else {
    const img = new Image();
    img.src = src;
    one = { img, there: false };
    one.ready = (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(() => { one.there = true; }, () => { if (held.get(src) === one) held.delete(src); });
  }
  held.set(src, one);
  if (held.size > HELD) held.delete(held.keys().next().value);
  return one.ready;
}

/** Everything a level can show, so that nobody and nothing appears late. types: who else may come (regulars, guests). */
function picturesOf({ stageId, stageDef, level, data, wok = 'iron', types = [], happening = false }) {
  const art = DRAWN[stageId], out = new Set([art.room, art.roof, art.table, `wok-${WOKS.includes(wok) ? wok : 'iron'}`, 'stove', 'fire-a', 'fire-b', 'shelf', ...stageDef.stations.filter(({ type }) => type !== 'wok').map(({ type }) => `st-${type}`)].map((name) => `${DIR}${name}.webp`));
  if (level.boss) out.add(bossSheet(level.boss.who));
  else for (const type of new Set([...level.types, ...types])) for (const src of customerSpots.all(DIR, type)) out.add(src);
  if (happening) out.add(HAPPEN_SHEET);
  for (const id of level.recipes) {
    const { station, steps, mods = {} } = data.RECIPES[id], asked = Object.keys(mods).filter((mod) => level.mods.includes(`${id}.${mod}`));
    for (const one of [...steps, ...asked.map((mod) => mods[mod].add).filter(Boolean)]) out.add(rawOf(one, station)).add(`./assets/food/${trayOf(one)}.webp`);
    for (const look of [id, ...asked.map((mod) => lookOf(id, [mod]))]) out.add(`${DIR}on-${look}.webp`).add(`./assets/food/${look}.webp`);
  }
  return [...out];
}

export function createFlatKitchen({ host, before, calm = () => false }) {
  const street = div('fk-street'), scene = div('fk-scene'), veil = div('fk-veil'), people = div('fk-people'), awning = div('fk-awning'), counter = div('fk-counter'), shelf = div('fk-layer'), stoves = div('fk-layer'), trayBox = div('fk-layer'), flying = div('fk-layer');
  const fxCanvas = document.createElement('canvas'); fxCanvas.className = 'fk-fx';
  const root = div(LOOK_SHOWN ? 'fk is-look' : 'fk', street, scene, people, veil, counter, shelf, stoves, trayBox, flying, fxCanvas, awning);
  root.hidden = true;
  host.insertBefore(root, before);
  const fx = createFx(fxCanvas);
  const view = { w: 1, h: 1, top: 0, bottom: 0 };
  let b = null, plan = null, time = 0, hinted = null;
  let passing = null;  // what comes by: { id, el, pic }
  let big = null;      // the big guest: { who, el, face, mood, greet, leaving, sway }

  /* ---------------------------------------------------------------- building */

  function load({ stageId, stageDef, level, loadout, data, wok = 'iron', greets = false, trayOrder = stageDef.trays, layout = 'rows' }) {
    clear();
    const art = DRAWN[stageId], used = new Set();
    for (const id of level.recipes) {
      const recipe = data.RECIPES[id];
      recipe.steps.forEach((step) => used.add(step));
      for (const [mod, { add }] of Object.entries(recipe.mods || {})) if (add && level.mods.includes(`${id}.${mod}`)) used.add(add);
    }
    b = { stageId, level, art, greets, layout, used, order: [...trayOrder], trays: new Map(), slots: [], slotById: new Map(), holds: [], guests: new Map(), atPos: [], people: level.maxWaiting, wok: WOKS.includes(wok) ? wok : 'iron' };
    for (const [el, name] of [[street, art.room], [awning, art.roof], [counter, art.table]]) el.style.backgroundImage = `url('${DIR}${name}.webp')`;
    for (const id of trayOrder) {
      if (!used.has(id)) continue;
      const src = `./assets/food/${trayOf(id)}.webp`, el = div('fk-tray', div('fk-tray__glow', pic(src)), pic(src, 'fk-tray__pic'));
      trayBox.append(el);
      b.trays.set(id, { id, el, x: 0, y: 0, lift: 0 });
    }
    for (const station of stageDef.stations) {
      const count = clamp((loadout.slots && loadout.slots[station.type]) ?? station.base, 0, station.max);
      for (let i = 0; i < count; i++) addStove(station.type + i, station.type);
    }
    const kept = clamp(loadout.holds || 0, 0, 3);
    for (let i = 0; i < kept; i++) { const el = div('fk-hold', pic(DIR + 'shelf.webp', 'fk-hold__stand')); shelf.append(el); b.holds.push({ el, plate: null }); }
    root.hidden = false;
    arrange();
  }

  function addStove(id, type) {
    const kind = STOVES[type] ?? STOVES.wok, over = kind.heat === 'fire';
    const fires = over ? ['a', 'b'].map((v) => pic(`${DIR}fire-${v}.webp`, 'fk-fire')) : [], embers = kind.heat === 'coal' ? div('fk-embers') : null;
    const uncooked = div('fk-raw'), food = div('fk-food', uncooked), pan = div('fk-pan', pic(type === 'wok' ? `${DIR}wok-${b.wok}.webp` : `${DIR}st-${type}.webp`), ...(embers ? [embers] : []), food);
    const el = div(`fk-stove is-${type}`, ...(over ? [pic(DIR + 'stove.webp'), ...fires] : []), pan);
    stoves.append(el);
    const slot = { id, type, kind, el, pan, food, uncooked, fires, embers, raw: new Map(), cooked: null, flying: 0, last: '', level: 0.35, flare: 0, puff: 0, dip: 0, hop: 0, beat: 0, x: 0, y: 0, u: 50, shown: '' };
    b.slots.push(slot);
    b.slotById.set(id, slot);
  }

  function clear() {
    for (const layer of [scene, people, shelf, stoves, trayBox, flying]) layer.replaceChildren();
    fx.clear();
    b = null; plan = null; hinted = null; big = null; passing = null;
    root.classList.remove('is-boss', 'is-rain', 'is-dark');
  }

  // Puts everything where the plan says; again whenever the screen or the layout changes.
  function arrange() {
    if (!b) return;
    const ids = b.order.filter((id) => b.used.has(id));
    plan = flatPlan({ ...view, trays: ids.length, woks: b.slots.length, layout: b.layout, people: b.people, holds: b.holds.length, near: LOOK_SHOWN, boss: !!b.level.boss });
    root.style.setProperty('--fk-s', plan.s.toFixed(3));
    for (const el of [street, scene, veil]) el.style.height = `${plan.counterY + 24}px`;
    awning.style.top = `${view.top - plan.awning * 0.34}px`;
    awning.style.height = `${plan.awning}px`;
    counter.style.top = `${plan.counterY}px`;
    ids.forEach((id, i) => {
      const tray = b.trays.get(id), at = plan.trays[i];
      Object.assign(tray, { x: at.x, y: at.y, w: at.w, h: at.h, pw: at.pw, ph: at.ph, place: i });
      box(tray.el, at.x, at.y, at.pw, at.ph);
    });
    b.slots.forEach((slot, i) => {
      const at = plan.stoves[i], w = WOK.w * at.u, h = WOK.h * at.u;
      Object.assign(slot, at);
      slot.el.style.width = `${w}px`; slot.el.style.height = `${h}px`;
      slot.el.style.left = `${at.x - w * WOK.cx}px`; slot.el.style.top = `${at.y - h * WOK.cy}px`;
      slot.el.style.setProperty('--u', `${at.u}px`);
    });
    b.holds.forEach((hold, i) => { Object.assign(hold, plan.holds[i]); box(hold.el, hold.x, hold.y, hold.r * 2, hold.r * 1.44); });
    for (const guest of b.guests.values()) stand(guest);
    standBig();
    standPassing();
  }

  function resize(w, h, safe = {}) {
    Object.assign(view, { w, h, top: (safe.top || 0) + (safe.hud || 0) - 4, bottom: safe.bottom || 0 });
    fx.resize(w, h);
    arrange();
  }

  /* --------------------------------------------------------------- customers */

  function stand(guest) {
    const at = plan.people[guest.pos] ?? plan.people[0], w = plan.head * 3.2;
    guest.x = at.x;
    box(guest.el, at.x, at.y - w * 0.5, w, w);
  }

  function setMood(guest, mood) {
    if (guest.mood === mood) return;
    guest.mood = mood;
    guest.el.dataset.mood = mood;
    guest.face.style.objectPosition = customerSpots.part(mood);
  }

  // he hops in; should his picture still be on its way (a slow line), a shade stands there until it has come
  function hopIn({ el, face, side }) {
    if (!face.complete) {
      el.classList.add('is-late');
      face.addEventListener('load', () => { el.classList.remove('is-late'); if (!calm()) face.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); }, { once: true });
    }
    if (!calm()) face.animate([
      { transform: `translate(${side * 90}%, 24%) scale(0.86)`, opacity: 0 },
      { transform: `translate(${side * 36}%, 0) rotate(${side * 5}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${side * -3}%, -9%) rotate(${side * -3}deg)`, offset: 0.78 },
      { transform: 'none' },
    ], { duration: 640, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' });
  }

  function arrive(customer) {
    const look = customerSpots.lookFor(customer, [...b.guests.values()].map((one) => one.look));
    const face = pic(customerSpots.src(DIR, look), 'fk-guest__pic'), el = div('fk-guest', face), guest = { uid: customer.uid, pos: customer.pos, look, el, face, mood: '', greet: 1.7, leaving: false, sway: Math.random() * 6 };
    people.append(el);
    b.guests.set(customer.uid, guest);
    b.atPos[customer.pos] = guest;
    setMood(guest, 'joy');
    stand(guest);
    const side = guest.x < view.w * 0.45 ? -1 : guest.x > view.w * 0.55 ? 1 : customer.uid % 2 ? 1 : -1;
    guest.side = side;
    hopIn(guest);
  }

  function leave(guest, happy) {
    if (guest.leaving) return;
    guest.leaving = true;
    if (b.atPos[guest.pos] === guest) b.atPos[guest.pos] = null;
    setMood(guest, happy ? 'joy' : 'mad');
    const gone = () => { guest.el.remove(); if (b) b.guests.delete(guest.uid); }, off = guest.side * 120;
    if (calm()) { setTimeout(gone, 400); return; }
    const steps = happy
      ? [{ transform: 'none' }, { transform: 'translateY(-14%) rotate(-3deg)', offset: 0.2 }, { transform: 'none', offset: 0.38 }, { transform: 'translateY(-8%) rotate(3deg)', offset: 0.52 }, { transform: `translate(${off}%, 6%)`, opacity: 0 }]
      : [{ transform: 'none' }, { transform: 'translateX(-5%)', offset: 0.1 }, { transform: 'translateX(5%)', offset: 0.2 }, { transform: 'translateX(-4%)', offset: 0.3 }, { transform: `translate(${off}%, 8%)`, opacity: 0 }];
    guest.el.animate(steps, { duration: happy ? 980 : 860, easing: 'ease-in', fill: 'forwards' }).onfinish = gone;
  }

  /* ------------------------------------------------------- the big guest */
  // He stands alone in the middle; his orders are customers of the engine without a body of their own.

  function standBig() { if (big) { const { x, y, w } = plan.boss; box(big.el, x, y - w / 2, w, w); } }
  function bigMood(mood) { if (big && big.mood !== mood) { big.mood = mood; big.el.dataset.mood = mood; } }
  const mouth = () => ({ x: plan.boss.x, y: plan.boss.y - plan.boss.w * 0.4 });

  function bigComes(who) {
    const face = div('fk-boss__pic'), el = div('fk-boss', face);
    face.style.backgroundImage = `url('${bossSheet(who)}')`;
    people.append(el);
    big = { who, el, face, mood: '', greet: 2.6, leaving: false, sway: 0 };
    root.classList.add('is-boss');
    bigMood('ok');
    standBig();
    if (calm()) return;
    face.animate([
      { transform: 'translate(120%, 6%) rotate(5deg)' }, { transform: 'translate(78%, -5%) rotate(-4deg)', offset: 0.2 }, { transform: 'translate(44%, 4%) rotate(4deg)', offset: 0.4 },
      { transform: 'translate(12%, -7%) rotate(-3deg)', offset: 0.62 }, { transform: 'translate(0, 0) scale(1.1, 0.9)', offset: 0.78 }, { transform: 'scale(0.96, 1.05)', offset: 0.9 }, { transform: 'none' },
    ], { duration: 1150, easing: 'ease-out' });
    setTimeout(() => { if (b && big?.el === el) { counter.animate([0, 5, -3, 2, 0].map((y) => ({ transform: `translateY(${y}px)` })), { duration: 260 }); fx.burst('star', plan.boss.x, plan.boss.y - plan.boss.w * 0.5, 18, plan.boss.w * 0.3); } }, 900);
  }

  function bigLeaves(happy) {
    if (!big || big.leaving) return;
    big.leaving = true;
    bigMood(happy ? 'joy' : 'mad');
    root.classList.remove('is-boss');
    if (happy) fx.burst('star', plan.boss.x, plan.boss.y - plan.boss.w * 0.6, 26, plan.boss.w * 0.32);
    if (calm()) return;
    big.face.animate(happy
      ? [{ transform: 'none' }, { transform: 'translateY(-9%) rotate(-3deg)', offset: 0.16 }, { transform: 'none', offset: 0.32 }, { transform: 'translateY(-9%) rotate(3deg)', offset: 0.48 }, { transform: 'none', offset: 0.64 }, { transform: 'translate(-130%, 8%) rotate(-4deg)' }]
      : [{ transform: 'none' }, { transform: 'translateX(-4%) rotate(-2deg)', offset: 0.1 }, { transform: 'translateX(4%) rotate(2deg)', offset: 0.2 }, { transform: 'translateX(-4%) rotate(-2deg)', offset: 0.3 }, { transform: 'none', offset: 0.42 }, { transform: 'translate(130%, 10%) rotate(5deg)' }],
    { duration: happy ? 1500 : 1300, easing: 'ease-in', fill: 'forwards' });
  }

  /* ---------------------------------------------------- what comes by */
  // A picture between the street and the customers. In the open a bus and a lorry stop in front of the stall; indoors
  // they are only spoken of. The others stay for as long as they last (game/happenings.js).
  //   wide: share of the width of the people's half    from: where it comes from (-1 left, 1 right, 0 pops up)    stay: it stays until its time is over
  const OPEN_AIR = ['hawker', 'daichow'];
  const PASSING = {
    bus: { wide: 0.68, from: -1, open: true }, durian: { wide: 0.6, from: -1, open: true }, lion: { wide: 0.5, from: 1, stay: true, hops: true },
    match: { wide: 0.42, from: 0, stay: true }, live: { wide: 0.36, from: 0, stay: true, dots: 'star' }, payday: { wide: 0.4, from: 0, dots: 'star' }, dark: { wide: 0.3, from: 0, stay: true },
  };

  function standPassing() {
    if (!passing?.el) return;
    const w = Math.min(plan.head * 9.2, view.w) * PASSING[passing.id].wide;
    box(passing.el, view.w / 2, plan.counterY - plan.head * 0.62 - w * 0.375, w, w * 0.75);
  }

  function comesBy(id) {
    const open = OPEN_AIR.includes(b.stageId), how = PASSING[id];
    root.classList.toggle('is-rain', id === 'rain' && open);
    root.classList.toggle('is-dark', id === 'dark');
    passing = { id, el: null };
    if (!how || (how.open && !open)) return;
    const picture = happenPic(id), el = div('fk-passing' + (how.hops ? ' is-hopping' : how.stay ? ' is-still' : ''), picture);
    scene.append(el);
    passing.el = el;
    standPassing();
    if (how.dots) setTimeout(() => { if (passing?.el === el) fx.burst(how.dots, view.w / 2, plan.counterY - plan.head * 2.4, 22, plan.head * 2.2); }, 500);
    if (calm()) return;
    const away = how.from * (view.w / 2 / el.offsetWidth + 0.6) * 100;
    if (!how.from) el.animate([{ transform: 'translateY(34%) scale(0.3)', opacity: 0 }, { transform: 'translateY(-6%) scale(1.1)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    else el.animate([{ transform: `translateX(${away}%)` }, { transform: 'translateX(0) rotate(0deg)', offset: 0.8 }, { transform: `rotate(${how.from * -2.5}deg)`, offset: 0.88 }, { transform: 'none' }], { duration: how.hops ? 1500 : 1150, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' });
    if (!how.stay) setTimeout(() => goesOn(el, how), how.from ? 3300 : 2600);
  }

  function goesOn(el = passing?.el, how = PASSING[passing?.id]) {
    if (!el?.isConnected) return;
    if (passing?.el === el) passing.el = null;
    if (calm()) { el.remove(); return; }
    const away = -how.from * (view.w / 2 / el.offsetWidth + 0.6) * 100;
    el.animate(how.from ? [{ transform: 'none' }, { transform: `translateX(${away}%)` }] : [{ transform: 'none', opacity: 1 }, { transform: 'scale(0.4)', opacity: 0 }], { duration: how.from ? 1100 : 320, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
  }

  /* ----------------------------------------------------------------- flights */

  // A picture on its way: from and to are { x, y, w }, up = how high above the straight line it goes.
  function fly(src, ratio, from, to, { dur, up, turn = 0, swell = 0, cls = '', done }) {
    const el = pic(src, 'fk-flyer ' + cls), w = to.w, h = w / ratio, k0 = from.w / w;
    el.style.width = `${w}px`; el.style.height = `${h}px`;
    flying.append(el);
    const steps = 8, frames = Array.from({ length: steps + 1 }, (_, i) => {
      const k = i / steps, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * up, size = k0 + (1 - k0) * k + Math.sin(k * Math.PI) * swell;
      return { transform: `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px) rotate(${(turn * k).toFixed(0)}deg) scale(${size.toFixed(3)})` };
    });
    el.animate(frames, { duration: dur, easing: 'cubic-bezier(0.35, 0.1, 0.45, 1)', fill: 'forwards' }).onfinish = () => { el.remove(); done?.(); };
  }

  function press(el, amount = 0.92) {
    if (!calm()) el.animate([{ scale: '1' }, { scale: `${2 - amount} ${amount - 0.04}`, offset: 0.3 }, { scale: `${amount + 0.04} ${2 - amount}`, offset: 0.62 }, { scale: '1' }], { duration: 240, easing: 'ease-out' });
  }
  const shake = (el) => el.animate([0, -5, 5, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 280 });
  const steams = (slot) => !!(slot.kind.heat || slot.kind.steam);
  const inPan = (slot) => ({ x: slot.x, y: slot.y + slot.u * 0.08 });
  const plateIn = (slot) => ({ ...inPan(slot), w: slot.u * 1.5 });

  function onEvent(evt) {
    if (!b) return;
    const slot = b.slotById.get(evt.slotId ?? evt.from), guest = evt.uid != null ? b.guests.get(evt.uid) : null;
    switch (evt.type) {
      case 'customerArrive': if (evt.customer.boss) big && (big.greet = 1); else arrive(evt.customer); break;
      case 'bossCome': bigComes(evt.who); break;
      case 'happening': comesBy(evt.id); break;
      case 'happeningEnd': root.classList.remove('is-rain', 'is-dark'); goesOn(); passing = null; break;
      case 'bossRound': if (big) { big.greet = 1.6; press(big.el, 0.94); } break;
      case 'bossGlad': bigLeaves(true); break;
      case 'bossLeft': bigLeaves(false); break;
      case 'greet': if (evt.boss) { if (big) { big.greet = 1.6; press(big.el, 0.94); } } else if (guest) { guest.greet = 1.4; press(guest.el, 0.9); } break;
      case 'customerPaid': if (guest) leave(guest, true); break;
      case 'customerLost': if (guest) leave(guest, false); break;
      case 'customerGone': if (guest && !guest.leaving) { guest.el.remove(); b.guests.delete(evt.uid); if (b.atPos[guest.pos] === guest) b.atPos[guest.pos] = null; } break;
      case 'add': {
        const tray = b.trays.get(evt.ingredient);
        if (!slot || !tray) break;
        press(tray.el, 0.88);
        slot.flying++;
        const w = WOK.w * slot.u, mid = { x: slot.x, y: slot.y + (0.5 - WOK.cy) * WOK.h * slot.u };      // the picture lies exactly where it will stay
        fly(rawOf(evt.ingredient, slot.type), WOK.w / WOK.h, { x: tray.x, y: tray.y, w: w * 0.92 }, { ...mid, w }, {
          dur: 180, up: 46 * plan.s, swell: 0.22,
          done: () => {
            if (!b) return;
            slot.flying = Math.max(0, slot.flying - 1);
            slot.dip = 1; slot.flare = 0.9;
            fx.burst('drop', slot.x, slot.y, 12, slot.u); fx.burst('steam', slot.x, slot.y - slot.u * 0.2, 3, slot.u);
          },
        });
        break;
      }
      case 'reject': {
        if (evt.kind === 'ingredient') { const tray = b.trays.get(evt.id); if (tray) shake(tray.el); } else if (evt.kind === 'slot') { const one = b.slotById.get(evt.id); if (one) shake(one.pan); }
        break;
      }
      case 'cookStart': if (slot) { slot.flare = 1.4; slot.dip = 1; if (slot.kind.heat) fx.burst('spark', slot.x, slot.y + slot.u * 0.4, 14, slot.u); if (steams(slot)) fx.burst('steam', slot.x, slot.y - slot.u * 0.2, 5, slot.u); } break;
      case 'cookDone': if (slot) { fx.burst('star', slot.x, slot.y, 9, slot.u); if (steams(slot)) fx.burst('steam', slot.x, slot.y, 5, slot.u); press(slot.pan, 0.94); } break;
      case 'burn': if (slot) fx.burst('smoke', slot.x, slot.y, 12, slot.u); break;
      case 'calm': case 'rescue': if (slot) fx.burst('star', slot.x, slot.y, 16, slot.u); break;
      case 'trash':
        if (evt.slotId) { if (slot) fx.burst('smoke', slot.x, slot.y, 6, slot.u); } else if (evt.hold != null) b.holds[evt.hold]?.plate?.remove();
        break;
      case 'toHold': {
        const hold = b.holds[evt.hold];
        if (!slot || !hold) break;
        fly(plateOf(evt.dish), 1, plateIn(slot), { x: hold.x, y: hold.y - hold.r * 0.12, w: hold.r * 1.7 }, { dur: 320, up: 40 * plan.s, swell: 0.2, done: () => { if (b) keep(hold, evt.dish); } });
        break;
      }
      case 'itemServed': {
        const kept = /^hold:/.test(evt.from ?? '') ? b.holds[Number(evt.from.slice(5))] : null, from = kept ? { x: kept.x, y: kept.y, w: kept.r * 1.7 } : slot ? plateIn(slot) : null;
        if (kept) { kept.plate?.remove(); kept.plate = null; }
        if (!guest && big && from) {      // straight into his mouth
          fly(plateOf(evt.dish), 1, from, { ...mouth(), w: plan.boss.w * 0.3 }, { dur: 460, up: 60 * plan.s, swell: 0.5, turn: 360, done: () => {
            if (!b || !big) return;
            if (!big.leaving) { big.greet = evt.perfect ? 1.9 : 1.1; press(big.el, 0.93); }
            fx.burst(evt.perfect ? 'star' : 'steam', mouth().x, mouth().y, evt.perfect ? 16 : 4, plan.head * 1.2);
          } });
        }
        if (!guest || !from) break;
        const w = plan.head * (LOOK_SHOWN ? 1.5 : 1.75), to = { x: guest.x, y: plan.counterY - plan.head * (LOOK_SHOWN ? 0.12 : 0.5), w };       // on the counter in front of him, clear of his face
        fly(plateOf(evt.dish), 1, from, to, {
          dur: 430, up: 70 * plan.s, swell: 0.4, turn: 360,
          done: () => {
            if (!b || !b.guests.has(evt.uid)) return;
            const plate = pic(plateOf(evt.dish), 'fk-guest__plate');
            guest.el.append(plate);
            guest.greet = 2;
            press(guest.el, 0.9);
            fx.burst(evt.perfect ? 'star' : 'steam', to.x, to.y - w * 0.3, evt.perfect ? 14 : 3, plan.head);
          },
        });
        break;
      }
      case 'feverStart': for (const one of b.slots) fx.burst('spark', one.x, one.y, 16, one.u); break;
      default: break;
    }
  }

  function keep(hold, dish) {
    hold.plate?.remove();
    hold.plate = pic(plateOf(dish), 'fk-hold__plate');
    hold.el.append(hold.plate);
  }

  /* ------------------------------------------------------------------- frame */

  // What lies in the pan. The raw things keep their own corner; while it cooks they turn into the dish.
  function showFood(slot, contents, state) {
    const cooking = state.state === 'cooking', ready = state.state === 'done' || state.state === 'burnt', dish = ready || cooking ? state.dish : null;
    const sig = contents.join() + '|' + (dish ? nameOf(dish) + (dish.mods?.includes('spicy') ? '+' : '') : '') + '|' + (state.state === 'burnt');
    if (sig !== slot.shown) {
      slot.shown = sig;
      for (const [id, el] of slot.raw) if (!contents.includes(id)) { el.remove(); slot.raw.delete(id); }
      for (const id of contents) if (!slot.raw.has(id)) { const el = pic(rawOf(id, slot.type)); el.style.zIndex = String(LAYER[id] ?? 3); slot.uncooked.append(el); slot.raw.set(id, el); }
      slot.cooked?.remove();
      slot.cooked = null;
      if (dish) {
        slot.cooked = div('fk-cooked' + (state.state === 'burnt' ? ' is-burnt' : ''), pic(`${DIR}on-${nameOf(dish)}.webp`));
        if (dish.mods?.includes('spicy')) slot.cooked.append(pic(`${DIR}in-sambal.webp`));
        slot.food.append(slot.cooked);
      }
    }
    const done = ready ? 1 : cooking ? clamp((state.cookT - 0.12) / 0.5, 0, 1) : 0, fade = done.toFixed(2);
    if (fade !== slot.fade) {
      slot.fade = fade;
      slot.uncooked.style.opacity = String(clamp((1 - done) * 1.6, 0, 1));
      if (slot.cooked) slot.cooked.style.opacity = String(clamp(done * 1.5, 0, 1));
    } else if (slot.cooked && slot.cooked.style.opacity === '') slot.cooked.style.opacity = String(clamp(done * 1.5, 0, 1));
  }

  function syncSlot(slot, state, fever, dt, closed) {
    const cooking = state.state === 'cooking' && !closed;
    if (state.state !== slot.last) { slot.last = state.state; slot.puff = 0; slot.fade = ''; }
    showFood(slot, state.state === 'cleaning' || state.state === 'empty' ? [] : state.contents.slice(0, Math.max(0, state.contents.length - slot.flying)), state);
    const target = cooking ? (fever ? 1.35 : 1) : state.state === 'done' ? 0.45 : 0;
    slot.level += (target - slot.level) * Math.min(1, dt * 6);
    slot.flare = Math.max(0, slot.flare - dt * 2.4);
    const heat = Math.min(1.7, slot.level + slot.flare * 0.7), flip = Math.floor(time * 11 + slot.x) % 2, lick = 0.86 + 0.14 * Math.sin(time * 23 + slot.x);
    slot.fires.forEach((el, i) => { el.style.opacity = i === flip ? String(clamp(heat * 1.3 - 0.12, 0, 1)) : '0'; el.style.transform = `scale(${(0.9 + heat * 0.1).toFixed(3)}, ${(0.62 + heat * 0.42 * lick).toFixed(3)})`; });
    if (slot.embers) slot.embers.style.opacity = clamp(0.25 + heat * 0.6 * lick, 0, 1).toFixed(2);
    // the pan: a dip when something falls in; while it cooks a toss every second, or what else is done in such a stove
    slot.dip = Math.max(0, slot.dip - dt * 4.2);
    let lift = 0, tilt = 0, hop = 0, spin = 0;
    if (cooking && !calm()) {
      const every = fever ? 0.62 : 0.86, k = (time % every) / every, was = slot.beat;
      slot.beat = k;
      const { move } = slot.kind;
      if (k < was) { slot.flare = Math.max(slot.flare, 0.5); if (slot.kind.heat !== 'coal' && move !== 'stir') fx.burst('drop', slot.x, slot.y - slot.u * 0.1, move === 'toss' ? 5 : 3, slot.u); }
      if (move === 'toss') {
        const swing = k < 0.55 ? Math.sin(k / 0.55 * Math.PI) : 0;
        if (slot.type === 'wok') { lift = -swing * 0.13; tilt = Math.sin(k * Math.PI * 2) * 3.2; }
        hop = k > 0.12 && k < 0.7 ? -Math.sin((k - 0.12) / 0.58 * Math.PI) * 0.3 : 0;
      } else if (move === 'boil') { lift = Math.sin(time * 26 + slot.x) * 0.006; hop = Math.sin(k * Math.PI * 2) * 0.025; }
      else if (move === 'turn') hop = k < 0.4 ? -Math.sin(k / 0.4 * Math.PI) * 0.12 : 0;
      else spin = Math.sin(k * Math.PI * 2) * 5;
    }
    const dip = Math.sin(slot.dip * Math.PI) * 0.09, move = `translateY(${((lift + dip) * slot.u).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
    if (move !== slot.move) { slot.move = move; slot.pan.style.transform = move; }
    const jump = `translateY(${(hop * slot.u).toFixed(1)}px) scale(${(1 - hop * 0.18).toFixed(3)})${spin ? ` rotate(${spin.toFixed(1)}deg)` : ''}`;
    if (jump !== slot.jump) { slot.jump = jump; slot.food.style.transform = jump; }
    slot.puff -= dt;
    if (slot.puff > 0 || (!steams(slot) && state.state !== 'burnt')) return;
    if (cooking) { slot.puff = 0.16; fx.burst('steam', slot.x, slot.y - slot.u * 0.2, 1, slot.u); }
    else if (state.state === 'done' || state.state === 'burnt') {
      const danger = state.state === 'burnt' || state.doneT > 0.62;
      slot.puff = danger ? 0.24 : 0.34;
      fx.burst(danger ? 'smoke' : 'steam', slot.x, slot.y - slot.u * 0.15, 1, slot.u);
    }
  }

  function frame(state, dt, { closed = false } = {}) {
    time += dt;
    if (b && state) {
      const fever = state.fever > 0 || !!(state.skills && state.skills.on.boost > 0), frozen = !!(state.skills && state.skills.on.freeze > 0);
      if (fever !== b.fever) { b.fever = fever; root.classList.toggle('is-fever', fever); }
      if (frozen !== b.frozen) { b.frozen = frozen; root.classList.toggle('is-frozen', frozen); }
      for (const s of state.slots) { const slot = b.slotById.get(s.id); if (slot) syncSlot(slot, s, fever, dt, closed); }
      for (const c of state.customers) {
        const guest = c && b.guests.get(c.uid);
        if (!guest || guest.leaving) continue;
        guest.greet -= dt;
        const calmAt = c.temper === 'rush' ? 0.78 : c.temper === 'easy' ? 0.36 : 0.5;
        if (c.state === 'waiting') setMood(guest, guest.greet > 0 ? 'joy' : c.patience > calmAt ? 'ok' : c.patience > 0.22 ? 'wait' : 'mad');
        if (!frozen && !calm()) { const k = Math.sin(time * (guest.mood === 'mad' ? 9 : 2.1) + guest.sway); guest.el.style.transform = `translateY(${(k * 1.6).toFixed(1)}px) rotate(${(Math.sin(time * 1.3 + guest.sway) * (guest.mood === 'mad' ? 2.2 : 1.2)).toFixed(2)}deg)`; }
      }
    }
    if (big && state?.boss) {
      big.greet -= dt;
      if (!big.leaving) {
        const { phase, left } = state.boss;
        bigMood(big.greet > 0 ? (phase === 'comes' ? 'ok' : 'joy') : left > 0.5 ? 'ok' : left > 0.22 ? 'wait' : 'mad');
        if (!(state.skills && state.skills.on.freeze > 0) && !calm()) { const mad = big.mood === 'mad', k = Math.sin(time * (mad ? 10 : 2)); big.el.style.transform = `translateY(${(k * 2).toFixed(1)}px) rotate(${(Math.sin(time * 1.2) * (mad ? 1.6 : 0.7)).toFixed(2)}deg)`; }
      }
    }
    fx.frame(dt);
  }

  /* ------------------------------------------------------- pointing at things */

  const here = (x, y) => { const r = root.getBoundingClientRect(); return [x - r.left, y - r.top]; };

  function pick(clientX, clientY) {
    if (!b) return null;
    const [x, y] = here(clientX, clientY);
    let best = null, least = 1;
    const consider = (kind, id, far) => { if (far < least) { least = far; best = { kind, id }; } };
    for (const s of b.slots) consider('slot', s.id, Math.hypot((x - s.x) / (s.u * WOK.rx * 1.16), (y - s.y) / (s.u * (y > s.y ? 1.12 : WOK.ry * 1.16))));
    b.holds.forEach((hold, i) => consider('hold', i, Math.hypot((x - hold.x) / (hold.r * 1.1), (y - hold.y) / (hold.r * 0.95))));
    for (const t of b.trays.values()) consider('ingredient', t.id, Math.max(Math.abs(x - t.x) / (t.w / 2), Math.abs(y - t.y) / (t.h / 2)));
    if (best || !b.greets || y > plan.counterY) return best;
    if (big) return !big.leaving && Math.abs(x - plan.boss.x) < plan.boss.w * 0.4 && y > plan.boss.y - plan.boss.w ? { kind: 'customer', id: 'boss' } : null;
    for (const guest of b.atPos) if (guest && !guest.leaving && Math.abs(x - guest.x) < plan.head * 1.4 && y > view.top) return { kind: 'customer', id: guest.pos };
    return null;
  }

  function anchor(key) {
    if (!b || !plan) return HIDDEN;
    const [kind, id, part] = key.split(':'), at = (x, y, s = plan.s, more = null) => ({ x, y, s, visible: true, ...more });
    if (kind === 'edge') return at(0, plan.counterY - (b.holds.length ? 18 : 0));      // clear of the kept plates, which reach from side to side on a narrow phone
    if (kind === 'ends') return at(plan.x0, plan.counterY + 27 * plan.s, plan.s, { w: plan.W });
    if (kind === 'boss') return big ? at(plan.boss.x, plan.boss.y - plan.boss.w * 0.86, plan.s, plan.boss) : HIDDEN;
    if (kind === 'customer' && big) return part === 'body' ? at(plan.boss.x, plan.counterY + 6) : at(plan.boss.x, plan.boss.y - plan.boss.w * 0.5);
    if (kind === 'customer') { const p = plan.people[Number(id)]; if (!p) return HIDDEN; return part === 'body' ? at(p.x, plan.counterY + 6) : at(p.x, p.card, plan.card / 1.1, plan.near ? { near: true, alone: plan.alone ? { x: p.cardX, w: plan.W - plan.head * 2.75 - 14 } : null } : null); }
    if (kind === 'packet') { const p = plan.people[Number(id)]; return p ? at(p.x + plan.head, plan.counterY) : HIDDEN; }
    if (kind === 'slot') { const s = b.slotById.get(id); return s ? at(s.x, s.y, clamp(s.u / 62, 0.85, 1.15), { k: s.u / 38.4 / clamp(s.u / 62, 0.85, 1.15), over: s.over }) : HIDDEN; }
    if (kind === 'hold') { const hold = b.holds[Number(id)]; return hold ? at(hold.x, hold.y) : HIDDEN; }
    if (kind === 'ingredient') { const t = b.trays.get(id); return t ? at(t.x + (t.dx || 0), t.y + (t.dy || 0) + (part === 'tag' ? t.ph * 0.36 : 0), clamp(t.pw / 92, 0.9, 1.15)) : HIDDEN; }
    return HIDDEN;
  }

  function setHint(hint) {
    if (!b) return;
    const key = hint && (hint.kind === 'ingredient' || hint.kind === 'hold') ? `${hint.kind}:${hint.id}` : null;
    if (key === hinted) return;
    hinted = key;
    for (const t of b.trays.values()) t.el.classList.toggle('is-hint', key === 'ingredient:' + t.id);
    b.holds.forEach((hold, i) => hold.el.classList.toggle('is-hint', key === 'hold:' + i));
  }

  /* --------------------------------------------------------------- arranging */

  const shift = (t, dx, dy, lifted) => { t.dx = dx; t.dy = dy; t.el.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : ''; t.el.classList.toggle('is-lifted', lifted); };
  const home = () => { for (const t of b.trays.values()) shift(t, 0, 0, false); };
  function under(clientX, clientY) {
    const [x, y] = here(clientX, clientY);
    let id = null, least = 1.15;
    for (const t of b.trays.values()) { const far = Math.max(Math.abs(x - t.x) / (t.w / 2), Math.abs(y - t.y) / (t.h / 2)); if (far < least) { least = far; id = t.id; } }
    return { x, y, id };
  }
  const trays = {
    at: (x, y) => under(x, y).id,
    lift(id) { home(); shift(b.trays.get(id), 0, -8, true); setHint({ kind: 'ingredient', id }); },
    drag(id, clientX, clientY) {
      const t = b.trays.get(id), { x, y, id: over } = under(clientX, clientY);
      shift(t, clamp(x, plan.x0, plan.x0 + plan.W) - t.x, clamp(y, plan.counterY, view.h) - t.y - 8, true);
      setHint(over ? { kind: 'ingredient', id: over } : null);
      return over && over !== id ? over : null;
    },
    swap(one, other) {
      const i = b.order.indexOf(one), j = b.order.indexOf(other);
      b.order[i] = other; b.order[j] = one;
      setHint(null); home(); arrange();
      return [...b.order];
    },
    setOrder(ids) { b.order = [...ids]; setHint(null); home(); arrange(); },
    settle() { setHint(null); home(); },
    layOut(layout) { b.layout = layout; setHint(null); home(); arrange(); },
  };

  /** Fetches what a level will show; the promise is kept when all of it is there (or could not be had). */
  const prepare = (ask) => Promise.all(picturesOf(ask).map(fetchPic));

  return { load, prepare, clear, resize, frame, onEvent, pick, anchor, setHint, trays, show(on) { root.hidden = !on; }, get loaded() { return !!b; }, get plan() { return plan; } };
}

/**
 * One kitchen for the game out of two: a level of a venue that has been drawn is played in the picture
 * kitchen, everything else (the menus' shop fronts, the other venues) stays with the 3D stage.
 */
export function createKitchen(stage, { host, before, calm }) {
  const flat = createFlatKitchen({ host, before, calm });
  let on = false;
  const use = (yes) => { if (on && !yes) flat.clear(); on = yes; flat.show(yes); };
  const either = (name) => (...args) => (on ? flat[name] : stage[name])(...args);
  const kitchen = {
    load(ask) { use(!!ask.level && !!DRAWN[ask.stageId]); (on ? flat : stage).load(ask); },
    prepare: (ask) => (DRAWN[ask.stageId] ? flat.prepare(ask) : Promise.resolve()),
    showFront(yes) { if (yes) use(false); stage.showFront(yes); },
    resize(w, h, safe) { stage.resize(w, h, safe); flat.resize(w, h, safe); },
    frame: either('frame'), onEvent: either('onEvent'), pick: either('pick'), anchor: either('anchor'), setHint: either('setHint'),
    render() { if (!on) stage.render(); },
    get trays() { return on ? flat.trays : stage.trays; },
    get flat() { return on; },
    get plan() { return on ? flat.plan : null; },
  };
  // whatever is not mentioned above belongs to the 3D stage
  return new Proxy(kitchen, { get: (own, key) => (key in own ? own[key] : typeof stage[key] === 'function' ? stage[key].bind(stage) : stage[key]), set: (own, key, value) => { stage[key] = value; return true; } });
}
