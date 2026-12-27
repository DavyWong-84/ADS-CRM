// Every kitchen the picture view can be asked for: is each thing big enough for a finger, on the screen, and clear of the others?
import { flatPlan, WOK, CARD } from './game/src/stage/flatplan.js';
const sizes = [[320, 568], [360, 640], [360, 740], [375, 667], [390, 844], [412, 915], [430, 932], [497, 937], [647, 897], [665, 882]];
const bad = new Map(); let tried = 0; const least = {};
const note = (what, info) => { if (!bad.has(what)) bad.set(what, []); bad.get(what).push(info); };
for (const [w, h] of sizes) for (const bar of [0, 54]) for (const layout of ['rows', 'sides', 'between', 'three', 'around']) for (let n = 3; n <= 12; n++) for (const woks of [1, 2, 3, 4]) for (const people of [1, 2, 3]) for (const holds of [0, 2, 3]) {
  tried++;
  const p = flatPlan({ w, h, top: 62, bottom: bar, trays: n, woks, layout, people, holds }), at = `${w}x${h} bar${bar} ${layout} n${n} woks${woks} people${people} holds${holds}`;
  if (p.trays.length !== n) note('count', at);
  const boxes = p.trays.map((t, i) => ({ k: 'tray' + i, l: t.x - t.w / 2, r: t.x + t.w / 2, t: t.y - t.h / 2, b: t.y + t.h / 2 }));
  for (const t of p.trays) { least[layout] = Math.min(least[layout] ?? 999, t.w, t.h); if (t.w < 44 || t.h < 40) note(`tray small ${n > 10 ? '(11+)' : ''}`, at + ` ${t.w.toFixed(0)}x${t.h.toFixed(0)}`); }
  p.stoves.forEach((k, i) => { boxes.push({ k: 'wok' + i, l: k.x - k.u * WOK.rx, r: k.x + k.u * WOK.rx, t: k.y - k.u * WOK.ry, b: k.y + k.u * WOK.ry }); if (k.u * 2 < 72) note('wok small', at + ' ' + (k.u * 2).toFixed(0)); });
  p.holds.forEach((k, i) => boxes.push({ k: 'hold' + i, l: k.x - k.r, r: k.x + k.r, t: k.y - 22, b: k.y + 22 }));
  for (const b of boxes) if (b.l < -1 || b.r > w + 1 || b.t < p.counterY - 1 || b.b > h - bar + 1) note('outside ' + b.k.replace(/\d/, ''), at);
  for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) { const a = boxes[i], c = boxes[j], ox = Math.min(a.r, c.r) - Math.max(a.l, c.l), oy = Math.min(a.b, c.b) - Math.max(a.t, c.t); if (ox > 3 && oy > 3) note(`${a.k.replace(/\d+/, '')} on ${c.k.replace(/\d+/, '')}`, at + ` ${ox.toFixed(0)}x${oy.toFixed(0)}`); }
  if (p.card < 0.7) note('card small', at + ' ' + p.card.toFixed(2)); if (p.head < 25) note('head small', at + ' ' + p.head.toFixed(0));
  const face = p.counterY - p.people[0].card; if (face < p.head * 1.5) note('face covered', at + ` ${(face / p.head).toFixed(2)}`);
}
console.log('kitchens', tried, 'least tray side', least);
for (const [what, list] of bad) console.log(what, list.length, '|', list.slice(0, 3).join(' | '));
for (const layout of ['rows', 'sides', 'between', 'three', 'around']) { const p = flatPlan({ w: 390, h: 844, top: 62, bottom: 0, trays: 10, woks: 4, layout, people: 3, holds: 2 }); console.log(layout, 'counter', p.counterY.toFixed(0), 'tray', p.trays[0].pw.toFixed(0) + 'x' + p.trays[0].ph.toFixed(0), 'wok', (p.stoves[0].u * 2).toFixed(0), 'head', p.head.toFixed(0), 'card', p.card.toFixed(2)); }
