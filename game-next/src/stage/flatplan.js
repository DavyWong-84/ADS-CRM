// Where everything stands in the picture kitchen (flatstage.js): plain numbers in px, no DOM.
// Two halves: above, what is looked at (order cards, customers); below, within reach of a thumb, what is
// tapped (stoves, trays). The trays that are in use fill the counter in the layout the player has chosen
// (game/layouts.js) and keep the order they were put in; the fewer there are, the bigger they get.

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sum = (list) => list.reduce((a, b) => a + b, 0);

export const TRAY_RATIO = 1.26;      // width : height of a tray's picture
export const WOK = { w: 3.173, h: 2.72, cx: 0.5, cy: 0.419, rx: 1.03, ry: 0.745 };   // the stove's picture, in radii of the wok: its size, where the rim's middle is, the rim
export const CARD = { w: 124, h: 92 };                                                 // an order card (two dishes) at scale 1
const EDGE = 5, GAP = 5;             // px at scale 1: beside the outer trays, between two of them
const WOK_ROOM = 2.02;               // height a stove needs (its front panel may go under the trays)
const WOK_WIDE = 2.62;               // and its width with both ears

// How many trays go where. Rows are cut so that no tray is much smaller than another.
const twoRows = (n) => (n <= 3 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)]);
const threeRows = (n) => (n <= 5 ? twoRows(n) : n % 3 === 1 ? [(n - 1) / 3, (n + 2) / 3, (n - 1) / 3] : n % 3 === 2 ? [(n + 1) / 3, (n - 2) / 3, (n + 1) / 3] : [n / 3, n / 3, n / 3]);
function around(n) {
  const side = n <= 5 ? 1 : n <= 8 ? 2 : 3;
  return [side, side, n - 2 * side];
}

/**
 * near: the cards hang right over the heads (one customer alone has his beside him), and what that saves goes to the stoves.
 * @param {{ w: number, h: number, top: number, bottom: number, trays: number, woks: number, layout: string, people: number, holds: number, near?: boolean, boss?: boolean }} ask
 *   top, bottom: px taken by the bar above and by whatever lies below; people: how many customers may stand there at once
 */
export function flatPlan({ w, h, top, bottom, trays: n, woks, layout, people, holds, near = false, boss = false }) {
  const big = near && !boss, alone = big && people === 1;
  const U = h - top - bottom, s = clamp(Math.min(w / 390, U / 760), 0.72, 1.7);
  const W = Math.min(w, U * 0.86), x0 = (w - W) / 2, edge = EDGE * s, gap = GAP * s, inner = W - 2 * edge;
  const shelf = holds ? 50 * Math.max(s, 0.92) : 0;
  const tall = (cell) => Math.min(cell / TRAY_RATIO, 96 * s) + gap;               // height of a row of trays this wide

  // what the lower half would like to have
  const cols = layout === 'sides', ring = layout === 'around' && n > 2;
  const rows = cols ? [] : ring ? [around(n)[2]] : layout === 'three' ? threeRows(n) : twoRows(n);
  const perRow = Math.max(1, ...rows), cell = inner / Math.max(perRow, 3);
  const beside = cols || ring ? Math.min(inner * 0.29, 134 * s) : 0;                // width of a column of trays
  const middle = inner - 2 * beside;
  const stacked = cols || ring;
  const uWide = stacked ? middle / 2.5 : W / woks / WOK_WIDE, pairs = !stacked && woks > 3;
  const wish = shelf + (stacked
    ? Math.max(uWide * WOK_ROOM * woks, (cols ? Math.ceil(n / 2) : around(n)[0]) * tall(beside)) + rows.length * tall(cell)
    : (pairs ? 118 * s : Math.min(uWide, 86 * s)) * WOK_ROOM + rows.length * tall(cell)) + 10 * s;
  // what the cards and the heads need above the counter; three stoves take two rows where that makes them bigger
  const heads = Math.min(Math.min(W / people, 205 * s) / 2.72, (alone ? 72 : 56) * s), above = 44 * s + (alone ? 0 : CARD.h * s) + heads * 1.98;
  const low = big ? clamp(U - above, U * 0.56, U * 0.67) : clamp(wish, U * 0.5, U * (woks > 3 ? (U < 600 ? 0.62 : 0.65) : stacked ? 0.62 : 0.59));
  const counterY = top + U - low, floor = top + U - 4 * s;
  let y = counterY + shelf + 4 * s;

  // rows of trays under (and with 'between' also over) the stoves; what is left over goes to the stoves
  const room = floor - y, places = [], stoves = [];
  const need = stacked ? woks * 1.86 : 1.86, leastStoves = stacked ? Math.min(room * 0.55, middle / 2.5 * need) : Math.min(uWide, 60 * s) * need;
  const rowH = rows.length ? Math.min(tall(cell) * (big ? 1.04 : 1.12), (room - leastStoves) / rows.length) : 0;
  const line = (count, top_) => { const c = inner / Math.max(big ? perRow : count, 2.6); for (let i = 0; i < count; i++) places.push({ x: x0 + W / 2 + (i - (count - 1) / 2) * c, y: top_ + rowH / 2, w: c, h: rowH }); };
  const column = (count, x, from, height) => { for (let i = 0; i < count; i++) places.push({ x, y: from + height * (i + 0.5) / count, w: beside, h: Math.min(height / count, tall(beside) * 1.25) }); };
  let from = y, to = floor;
  if (cols) {
    const left = Math.ceil(n / 2);
    column(left, x0 + edge + beside / 2, y, room); column(n - left, x0 + W - edge - beside / 2, y, room);
  } else if (ring) {
    const [l, r, b] = around(n); to = floor - rowH;
    column(l, x0 + edge + beside / 2, y, to - y); column(r, x0 + W - edge - beside / 2, y, to - y); line(b, to);
  } else if (layout === 'between' && rows.length > 1) {
    line(rows[0], y); from = y + rowH; to = floor - rowH; line(rows[1], to);
  } else {
    to = floor - rows.length * rowH; rows.forEach((count, r) => line(count, to + r * rowH));
  }
  const area = to - from;
  // four stoves stand two by two where that makes them bigger
  const line1 = stacked ? Math.min(middle / 2.5, area / woks / 1.86) : Math.min(W / woks / WOK_WIDE, area / 1.86), broad = stacked ? middle : W;
  const square = woks > 3 || (big && woks === 3) ? Math.min(broad / 2 / (stacked ? 2.45 : WOK_WIDE), area / 2 / 1.7) : 0;
  if (square > line1) {
    const u = Math.min(square, 84 * s), wide = Math.min(broad / 2, u * 3.3), pitch = Math.min(area / 2, u * 2.7), y0 = from + (area - pitch * 2) / 2;
    for (let i = 0; i < woks; i++) stoves.push({ x: x0 + W / 2 + (i === 2 && woks === 3 ? 0 : i % 2 - 0.5) * wide, y: y0 + pitch * (i >> 1) + Math.max(pitch * 0.47, u * 0.78), u, over: big && i < 2 });     // over: another one stands right in front of it
  } else if (stacked) {
    const u = Math.min(middle / 2.5, area / woks / 1.86, 84 * s), pitch = Math.min(area / woks, u * 2.3), y0 = from + (area - pitch * woks) / 2;
    for (let i = 0; i < woks; i++) stoves.push({ x: x0 + W / 2, y: y0 + pitch * i + pitch * 0.47, u });
  } else {
    const u = Math.min(W / woks / WOK_WIDE, area / (big ? 2 : 1.86), (big ? 136 : 84) * s), pitch = Math.min(W / woks, u * 3.1);
    for (let i = 0; i < woks; i++) stoves.push({ x: x0 + W / 2 + (i - (woks - 1) / 2) * pitch, y: from + Math.max(area * 0.47, u * 0.88), u });
  }

  // the upper half: a strip of awning, the cards hanging from it, the customers behind the counter
  const up = counterY - top, stand = Math.min(W / people, 205 * s);
  const card = Math.min((W - (people + 1) * 5) / people / CARD.w, up * 0.42 / CARD.h, 1.02 * s);
  const head = big ? Math.min(heads, (up - (alone ? 0 : card * CARD.h * 0.72) - 30 * s) / 1.98) : Math.min(stand / 2.72, (up - card * CARD.h - 10 * s) / 1.9, 56 * s);                          // px of one unit of a customer's picture (a head is two wide)
  const awning = Math.min(up * 0.17, 62 * s), xs = Array.from({ length: people }, (_, i) => x0 + W / 2 + (i - (people - 1) / 2) * stand);
  return {
    s, x0, W, counterY, floor, awning, head, card,
    trays: places.map((p) => { const wide = Math.min(p.w - gap, (p.h - gap) * TRAY_RATIO); return { ...p, pw: wide, ph: wide / TRAY_RATIO }; }),
    stoves,
    // y: where the counter hides them; card: lower edge of the order card. One alone stands on the left, his card beside him
    people: xs.map((x) => (alone ? { x: x0 + head * 1.5, y: counterY + head * 0.34, card: counterY - 10 * s, cardX: x0 + (W + head * 2.75) / 2 } : { x, y: counterY + head * 0.34, card: near ? counterY - head * 1.98 : top + 10 * s + CARD.h * card })),
    near, alone,
    // the big guest: one alone in the middle; between: what the bar at the top and the counter leave for him and his cards
    boss: { x: x0 + W / 2, y: counterY + Math.min(W * 0.62, up * 0.88) * 0.16, w: Math.min(W * 0.62, up * 0.88), left: x0, right: x0 + W, top, bottom: counterY },
    holds: Array.from({ length: holds }, (_, i) => ({ x: x0 + W / 2 + (i - (holds - 1) / 2) * Math.min(W / 3.2, 110 * s), y: counterY + shelf * 0.5, r: shelf * 0.62 })),
  };
}
