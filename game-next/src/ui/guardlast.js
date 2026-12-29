// How 外卖守店 looks with the cards of ../game/guard-grow.js: the ten 终极版, 飞饼 with something of another dish in it, and what the cards that come one after
// the other do. guardview.js hands over its brushes and asks for these views beside its own; the rules are in ../game/guard-run.js.

const { PI, sin, cos, min, max, abs, floor, hypot, atan2 } = Math, PI2 = PI * 2, chance = Math.random;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const paper = (w, h, paint) => { const k = document.createElement('canvas'); k.width = w; k.height = h; paint(k.getContext('2d')); return k; };

/* ------------------------------------------------- pictures made on the spot */
let made = null;
/** food: the sheet of the dishes; CELL: where each is in it. */
function pictures(food, CELL) {
  if (made) return made;
  const tinted = (name, size, hex, much = 0.55, how = 'color') => paper(size, size, (c) => {
    const [u, v, s] = CELL[name]; c.imageSmoothingQuality = 'high'; c.drawImage(food, u, v, s, s, 0, 0, size, size);
    c.globalCompositeOperation = how; c.fillStyle = hex; c.fillRect(0, 0, size, size);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = much * 0.45; c.fillRect(0, 0, size, size); c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-in'; c.drawImage(food, u, v, s, s, 0, 0, size, size);
  });
  return (made = {
    // 飞饼 with 咖喱, with ice, with lightning
    roti: { currymee: tinted('roti', 300, '#FF7A14', 0.2, 'multiply'), cham: tinted('roti', 300, '#58C4FF', 0.8), sambalprawn: tinted('roti', 300, '#A855FF', 0.7) },
    gold: tinted('cube', 160, '#FFC21A', 0.7),
    // the head of the dragon of noodles; it looks to the right
    dragon: paper(200, 170, (c) => {
      c.translate(84, 92); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#4A0E08'; c.lineWidth = 6;
      const shape = (hex, path) => { c.beginPath(); path(); c.closePath(); c.stroke(); c.fillStyle = hex; c.fill(); };
      for (const [x, y, a] of [[-46, -26, 0.4], [-58, 0, 0], [-46, 28, -0.4]]) { c.save(); c.translate(x, y); c.rotate(a); shape('#FFB52E', () => { c.moveTo(18, -15); c.lineTo(-24, -4); c.lineTo(-10, 2); c.lineTo(-22, 12); c.lineTo(18, 13); }); c.restore(); }
      for (const [x, y, k] of [[-14, -40, 1], [12, -40, 0.86]]) shape('#FFE08A', () => { c.moveTo(x - 9, y + 12); c.quadraticCurveTo(x - 22 * k, y - 16, x - 34 * k, y - 34 * k); c.quadraticCurveTo(x - 2, y - 26, x + 12, y + 8); });
      shape('#E8361E', () => { c.ellipse(-8, 0, 50, 42, 0, 0, PI2); });
      shape('#F2512E', () => { c.moveTo(22, -26); c.quadraticCurveTo(78, -30, 92, -4); c.quadraticCurveTo(96, 14, 70, 14); c.lineTo(20, 14); });
      shape('#B3200C', () => { c.moveTo(18, 14); c.lineTo(76, 14); c.quadraticCurveTo(70, 40, 30, 38); });
      c.lineWidth = 3; for (const x of [30, 48, 66]) shape('#FFFFFF', () => { c.moveTo(x - 6, 13); c.lineTo(x + 6, 13); c.lineTo(x, 25); });
      c.fillStyle = '#7A1408'; for (const y of [-14, -13]) { c.beginPath(); c.ellipse(78, y, 4, 5, 0.4, 0, PI2); c.fill(); }
      c.lineWidth = 5; for (const x of [2]) { c.beginPath(); c.arc(x + 6, -14, 17, 0, PI2); c.stroke(); c.fillStyle = '#FFFBE8'; c.fill(); c.beginPath(); c.arc(x + 12, -13, 8, 0, PI2); c.fillStyle = '#1D0A06'; c.fill(); c.beginPath(); c.arc(x + 15, -17, 3, 0, PI2); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(x - 14, -36); c.lineTo(x + 26, -26); c.stroke(); }
      c.strokeStyle = '#FFD84A'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(80, 2); c.bezierCurveTo(104, 2 + s * 10, 88, 2 + s * 34, 108, 4 + s * 42); c.stroke(); }
    }),
    // a crystal of ice as it comes out of the ground; its foot is at (45, 152)
    crystal: paper(90, 160, (c) => {
      c.lineJoin = 'round';
      const spike = (x, w, h, lean, dark, mid, light) => { c.strokeStyle = '#1F5E9E'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - w, 152); c.lineTo(x - w * 0.8 + lean * 0.7, 152 - h * 0.72); c.lineTo(x + lean, 152 - h); c.lineTo(x + w * 0.8 + lean * 0.7, 152 - h * 0.66); c.lineTo(x + w, 152); c.closePath(); c.stroke(); c.fillStyle = mid; c.fill(); c.fillStyle = light; c.beginPath(); c.moveTo(x - w, 152); c.lineTo(x - w * 0.8 + lean * 0.7, 152 - h * 0.72); c.lineTo(x + lean, 152 - h); c.lineTo(x - w * 0.1, 152); c.fill(); c.fillStyle = dark; c.beginPath(); c.moveTo(x + w * 0.45, 152); c.lineTo(x + lean, 152 - h); c.lineTo(x + w * 0.8 + lean * 0.7, 152 - h * 0.66); c.lineTo(x + w, 152); c.fill(); };
      spike(22, 13, 72, -10, '#3E9FE0', '#7CCBF8', '#D9F4FF'); spike(68, 13, 84, 11, '#3E9FE0', '#7CCBF8', '#D9F4FF'); spike(45, 18, 138, 0, '#4FB0EE', '#9ADCFF', '#F2FCFF');
    }),
    // the iron plate, red hot at the edge
    iron: paper(280, 280, (c) => {
      const q = c.createRadialGradient(140, 140, 60, 140, 140, 138); q.addColorStop(0, '#6A2A18'); q.addColorStop(0.72, '#3A2626'); q.addColorStop(0.86, '#241A20'); q.addColorStop(0.93, '#FF6A1E'); q.addColorStop(1, '#C42A0A');
      c.fillStyle = q; c.beginPath(); c.arc(140, 140, 136, 0, PI2); c.fill(); c.strokeStyle = '#1A1014'; c.lineWidth = 6; c.stroke();
      c.strokeStyle = 'rgba(255,150,70,.5)'; c.lineWidth = 4; for (let i = -3; i <= 3; i++) { const x = i * 34, w = Math.sqrt(118 * 118 - x * x); c.beginPath(); c.moveTo(140 + x, 140 - w); c.lineTo(140 + x, 140 + w); c.stroke(); }
      for (const s of [-1, 1]) { c.fillStyle = '#1A1014'; c.beginPath(); c.roundRect(140 + s * 122 - 16, 118, 32, 44, 10); c.fill(); }
    }),
    // the red cloud
    cloud: paper(260, 150, (c) => {
      const lumps = [[70, 92, 44], [118, 66, 56], [172, 74, 50], [208, 98, 36], [130, 100, 50], [44, 104, 28]];
      c.fillStyle = '#3A0A2E'; for (const [x, y, r] of lumps) { c.beginPath(); c.arc(x, y, r + 5, 0, PI2); c.fill(); }
      for (const [x, y, r] of lumps) { const q = c.createRadialGradient(x - r * 0.3, y - r * 0.45, r * 0.1, x, y, r); q.addColorStop(0, '#FF9A8A'); q.addColorStop(0.45, '#D8325E'); q.addColorStop(1, '#7A1450'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, PI2); c.fill(); }
      c.globalCompositeOperation = 'source-atop'; const q = c.createLinearGradient(0, 70, 0, 150); q.addColorStop(0, 'rgba(58,10,60,0)'); q.addColorStop(1, 'rgba(48,8,60,.75)'); c.fillStyle = q; c.fillRect(0, 0, 260, 150);
    }),
  });
}

/* ---------------------------------------------------------------- the views */
/** k: the brushes of guardview.js (c, at, high, …), `now()` and `pics()` for what changes while it runs. */
export function lastLooks(k) {
  const { c, at, high, stamp, glow, fire, wake, trail, shadow, lies, lean, room, puff, shards, burst, ringOf, spill, wayOf, shake, CELL, omelette } = k, arcs = [], ways = new WeakMap();
  const pic = () => pictures(k.pics().food, CELL);
  /** Where somebody has been, on the ground: a place for every `gap` he has gone. */
  const path = (h, gap, most) => { let list = ways.get(h); if (!list) ways.set(h, (list = [])); const [last] = list; if (!last || hypot(last.x - h.x, last.y - h.y) >= gap) list.unshift({ x: h.x, y: h.y }); if (list.length > most) list.pop(); return list; };
  /** A line that breaks a few times, another way in every picture. */
  const jagged = (o, p, n, wide) => { c.moveTo(o.x, o.y); for (let j = 1; j <= n; j++) { const v = j / n, far = j < n ? wide : 0; c.lineTo(lerp(o.x, p.x, v) + (chance() - 0.5) * far, lerp(o.y, p.y, v) + (chance() - 0.5) * far); } };
  const flash = (o, p, a, hex, w = 1, n = 4) => { c.save(); c.lineJoin = c.lineCap = 'round'; c.globalCompositeOperation = 'lighter'; for (const [thick, colour, much] of [[9, hex, 0.45], [4, hex, 0.9], [1.7, '#FFFFFF', 1]]) { c.globalAlpha = a * much; c.lineWidth = thick * w; c.strokeStyle = colour; c.beginPath(); jagged(o, p, n, 13); c.stroke(); } c.restore(); };

  /** 飞饼: what it has taken from another dish, drawn round and behind the disc. w: half its width on the screen. */
  function mixed(h, p, w) {
    const now = k.now();
    if (h.d.mix === 'currymee') { c.globalCompositeOperation = 'lighter'; glow(p.x, p.y, w * 1.9, '#FF6A1E', 0.75); for (let i = 0; i < (lean() ? 4 : 8); i++) { const a = (i * PI2) / 8 - h.spin * 0.6; fire(p.x + cos(a) * w * 0.98, p.y + sin(a) * w * 0.72 + w * 0.2, w * (0.85 + 0.2 * (i % 2)), i, 0.9); } c.globalCompositeOperation = 'source-over'; }
    if (h.d.mix === 'cham') { glow(p.x, p.y, w * 1.9, '#6FD0FF', 0.8); if (room(300) && chance() < 0.5) shards(h.x, h.y, high(h.x, h.y) + 0.3, ['#EAFBFF', '#8FDCFF'], 1, { size: 0.2, power: 0.5 }); }
    if (h.d.mix === 'sambalprawn') { glow(p.x, p.y, w * 1.9, '#A64BFF', 0.8); for (let i = 0; i < 3; i++) { const a = now * 7 + (i * PI2) / 3, b = a + 1.5; flash({ x: p.x + cos(a) * w * 1.15, y: p.y + sin(a) * w * 0.85 }, { x: p.x + cos(b) * w * 1.25, y: p.y + sin(b) * w * 0.92 }, 0.95, '#C77BFF', 0.7, 4); } }
  }
  const cake = (h) => pic().roti[h.d.mix];

  const UNDER = {
    ring(h) { const u = clamp(h.t * 4) * clamp((h.T - h.t) * 4); lies(0, 0, 0.03, (q) => { const R = hypot(h.x, h.y) * q; c.globalAlpha = 0.3 * u; c.strokeStyle = h.d.hex; c.lineWidth = h.R * q * 0.5; const a = -atan2(h.y, h.x); c.beginPath(); c.arc(0, 0, R, a, a + 1.1); c.stroke(); }); c.globalAlpha = 1; },
    plate(h) { iron(h.x, h.y, h.R, h.a, clamp((h.T - h.t) * 3), true); },
    lava(h) {
      const now = k.now(), u = clamp(h.t * 5), out = clamp((h.T - h.t) * 2.5);
      lies(h.x, h.y, high(h.x, h.y) + 0.02, (q) => {
        const R = h.R * q * u, edge = (r) => { c.beginPath(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * PI2, w = r * (0.93 + 0.09 * sin(a * 5 + h.x * 3) + 0.03 * sin(now * 3 + a * 2)); c.lineTo(cos(a) * w, sin(a) * w); } };
        c.globalAlpha = out; c.fillStyle = '#2E0D0A'; edge(R * 1.12); c.fill();
        const f = c.createRadialGradient(0, 0, R * 0.08, 0, 0, R); f.addColorStop(0, '#FFF0A0'); f.addColorStop(0.35, '#FFB01E'); f.addColorStop(0.75, '#F0500E'); f.addColorStop(1, '#A81C08'); c.fillStyle = f; edge(R); c.fill();
        // crusts that drift on it
        c.fillStyle = 'rgba(70,18,10,.8)'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + now * 0.25, r = R * (0.42 + 0.055 * i); c.beginPath(); c.ellipse(cos(a) * r, sin(a) * r, R * 0.13, R * 0.075, a, 0, PI2); c.fill(); }
        for (let i = 0; i < 5; i++) { const a = i * 1.9 + h.y, r = R * (0.3 + 0.13 * i), v = (now * 1.4 + i * 0.37) % 1; c.globalAlpha = (1 - v) * out; c.fillStyle = '#FFE27A'; c.beginPath(); c.arc(cos(a) * r, sin(a) * r, R * 0.12 * (0.3 + v), 0, PI2); c.fill(); }
      });
      c.globalAlpha = 1;
      const p = at(h.x, h.y, high(h.x, h.y)); c.globalCompositeOperation = 'lighter'; glow(p.x, p.y, h.R * p.k * 1.4, '#FF6A1E', 0.4 * out); c.globalCompositeOperation = 'source-over';
    },
    cloud(h) { const u = clamp(h.t * 3) * clamp((h.T - h.t) * 3); lies(h.x, h.y, high(h.x, h.y) + 0.02, (q) => { c.globalAlpha = 0.3 * u; c.fillStyle = '#5A1450'; c.beginPath(); c.arc(0, 0, h.R * q, 0, PI2); c.fill(); c.globalAlpha = 0.95 * u; c.strokeStyle = h.d.hex; c.lineWidth = 3; c.setLineDash([12, 9]); c.lineDashOffset = -k.now() * 26; c.beginPath(); c.arc(0, 0, h.R * q, 0, PI2); c.stroke(); c.setLineDash([]); }); c.globalAlpha = 1; },
  };
  /** The plate on the ground, with the 蚝煎 on it. */
  function iron(x, y, R, a, u, hot) {
    const p = at(x, y, high(x, y) + 0.05), w = R * p.k * 2.3, now = k.now();
    if (hot) { c.globalCompositeOperation = 'lighter'; glow(p.x, p.y, w * 0.72, '#FF6A1E', 0.55 * u); c.globalCompositeOperation = 'source-over'; }
    c.save(); c.globalAlpha = u; c.translate(p.x, p.y); c.scale(1, 0.72); c.rotate(a); c.drawImage(pic().iron, -w / 2, -w / 2, w, w);
    const q = 1 + 0.012 * sin(now * 40); c.scale(q, q); c.drawImage(omelette(), -w * 0.42, -w * 0.42, w * 0.84, w * 0.84); c.restore(); c.globalAlpha = 1;
  }
  const OVER = {
    /** 粿条游龙: a body of noodles behind the head. */
    dragon(h) {
      const list = [{ x: h.x, y: h.y }, ...path(h, 0.55, 17)], z = (o, i) => high(o.x, o.y) + 1.1 + 0.3 * sin(k.now() * 9 - i * 0.7), at_ = list.map((o, i) => at(o.x, o.y, z(o, i))), u = clamp((h.T - h.t) * 6), big = k.grand(h), [p] = at_;
      for (let i = 0; i < list.length; i += 3) shadow(list[i].x, list[i].y, high(list[i].x, list[i].y), 0.75, 0.2);
      c.lineCap = 'round'; c.globalAlpha = u;
      const slim = (i) => 1 - 0.72 * (i / list.length) ** 1.6, body = (w, hex, side = 0) => { c.strokeStyle = hex; for (let i = list.length - 1; i > 0; i--) { const a = at_[i], b = at_[i - 1], q = p.k * slim(i) * big, dx = b.x - a.x, dy = b.y - a.y, long = hypot(dx, dy) || 1, off = side * q * (0.75 + 0.25 * sin(i * 1.7)); c.lineWidth = w * q; c.beginPath(); c.moveTo(a.x - (dy / long) * off, a.y + (dx / long) * off); c.lineTo(b.x - (dy / long) * off, b.y + (dx / long) * off); c.stroke(); } };
      body(2.15, '#4A0E08'); body(1.7, '#E8361E'); body(1.1, '#FFE3A8'); body(0.22, '#B9763A', 0.26); body(0.22, '#B9763A', -0.26);
      c.fillStyle = '#FFC02E'; c.strokeStyle = '#4A0E08'; c.lineWidth = 1.2; for (let i = 2; i < list.length - 1; i += 2) { const a = at_[i], r = p.k * 0.62 * slim(i) * big; c.beginPath(); c.moveTo(a.x - r * 0.7, a.y - r * 1.1); c.lineTo(a.x, a.y - r * 2.6); c.lineTo(a.x + r * 0.7, a.y - r * 1.1); c.closePath(); c.fill(); c.stroke(); }
      const next = at(h.x + cos(h.a), h.y + sin(h.a), z(h, 0)), way = atan2(next.y - p.y, next.x - p.x), left = abs(way) > PI / 2, w = 4.9 * p.k * big;
      c.save(); c.translate(p.x, p.y); c.rotate(way); if (left) c.scale(1, -1); c.drawImage(pic().dragon, -w * 0.42, -w * 0.46, w, w * 0.85); c.restore(); c.globalAlpha = 1;
    },
    /** 铁板: it sizzles, with little flames at the edge. */
    plate(h) { const n = lean() ? 4 : 9, now = k.now(), u = clamp((h.T - h.t) * 3); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = (i * PI2) / n + now * 0.4, p = at(h.x + cos(a) * h.R * 1.06, h.y + sin(a) * h.R * 1.06, high(h.x, h.y)); fire(p.x, p.y + 2, p.k * 1.5 * u, i, 0.85); } c.globalCompositeOperation = 'source-over'; if (chance() < 0.35) puff(h.x + (chance() - 0.5) * h.R, h.y + (chance() - 0.5) * h.R, high(h.x, h.y), 1, 0.8); },
    /** 咖喱火山: a cone in the middle of its lava. */
    lava(h) {
      const p = at(h.x, h.y, high(h.x, h.y)), now = k.now(), up = min(1, h.t * 5) * clamp((h.T - h.t) * 3), w = min(2.6, h.R * 0.62) * p.k, tall = w * 1.15 * up;
      if (up <= 0) return;
      c.globalAlpha = up; c.lineJoin = 'round'; c.fillStyle = '#5A2414'; c.strokeStyle = '#2A0D08'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(p.x - w, p.y + w * 0.16); c.quadraticCurveTo(p.x - w * 0.42, p.y - tall * 0.3, p.x - w * 0.32, p.y - tall); c.lineTo(p.x + w * 0.32, p.y - tall); c.quadraticCurveTo(p.x + w * 0.42, p.y - tall * 0.3, p.x + w, p.y + w * 0.16); c.quadraticCurveTo(p.x, p.y + w * 0.5, p.x - w, p.y + w * 0.16); c.closePath(); c.stroke(); c.fill();
      c.fillStyle = '#8A3E1E'; c.beginPath(); c.moveTo(p.x - w * 0.9, p.y + w * 0.12); c.quadraticCurveTo(p.x - w * 0.4, p.y - tall * 0.3, p.x - w * 0.3, p.y - tall); c.lineTo(p.x - w * 0.02, p.y - tall); c.quadraticCurveTo(p.x - w * 0.1, p.y - tall * 0.2, p.x - w * 0.24, p.y + w * 0.3); c.closePath(); c.fill();
      c.strokeStyle = '#FFA21E'; c.lineCap = 'round'; c.lineWidth = w * 0.13; for (const [x, q] of [[-0.12, -0.5], [0.12, 0.42], [0.02, 0.02]]) { c.beginPath(); c.moveTo(p.x + x * w, p.y - tall); c.quadraticCurveTo(p.x + x * w * 1.4, p.y - tall * 0.5, p.x + q * w, p.y + w * 0.2); c.stroke(); }
      c.fillStyle = '#FFE98A'; c.beginPath(); c.ellipse(p.x, p.y - tall, w * 0.33, w * 0.13, 0, 0, PI2); c.fill();
      c.globalCompositeOperation = 'lighter'; fire(p.x, p.y - tall * 0.95, w * (1.5 + 0.3 * sin(now * 13)), h.x, 0.95 * up); glow(p.x, p.y - tall, w * 1.1, '#FF8A1E', 0.7 * up); c.globalCompositeOperation = 'source-over';
      for (let i = 0; i < (lean() ? 4 : 9); i++) { const v = (now * 1.15 + i * 0.137) % 1, a = i * 2.4 + h.x, r = v * h.R * 0.95 * p.k; c.globalAlpha = up * (1 - v ** 4); c.fillStyle = i % 3 ? '#FF7A1E' : '#FFD23C'; c.beginPath(); c.arc(p.x + cos(a) * r, p.y - tall - 4 * v * (1 - v) * w * 2.4 + v * tall + sin(a) * r * 0.7, w * (0.16 - 0.06 * v), 0, PI2); c.fill(); }
      c.globalAlpha = 1;
    },
  };
  /** 冰山爆发: the crystals of one wave, ring after ring from the door outwards: [[y, paint], …] for the list of what stands. */
  function bergs(h) {
    const list = [], step = lean() ? 3.6 : 2.7;
    for (let r = 2.8, i = 0; r < h.far; r += step, i++) {
      const age = h.t - (0.75 * (r - 1.6)) / (h.far - 1.6), u = min(1, age * 9) * clamp((0.78 - age) * 4);
      if (u <= 0) continue;
      const n = floor(r * (lean() ? 1.1 : 1.7)) + 3;
      for (let j = 0; j < n; j++) { const a = h.turn + i * 0.5 + (j * PI2) / n, x = cos(a) * r, y = sin(a) * r, big = (1 + 0.28 * sin(j * 2.3 + i)) * (0.8 + r * 0.035); list.push([y - 0.2, () => { const p = at(x, y, high(x, y)), w = 2.5 * p.k * big; c.drawImage(pic().crystal, p.x - w / 2, p.y - w * 1.69 * u, w, w * 1.78 * u); }]); }
    }
    return list;
  }
  /** 参巴雷云 hangs over them; drawn after everybody. */
  function cloud(h) {
    const now = k.now(), u = clamp(h.t * 3) * clamp((h.T - h.t) * 3), p = at(h.x, h.y, high(h.x, h.y) + 7 + 0.3 * sin(now * 2.4)), w = h.R * 1.75 * p.k * (0.6 + 0.4 * u), lit = h.tick > 0.3 || (now * 5) % 1 < 0.12;
    c.save(); c.globalAlpha = 0.94 * u; c.translate(p.x, p.y); c.scale(1 + 0.03 * sin(now * 5), 1); c.drawImage(pic().cloud, -w / 2, -w * 0.3, w, w * 0.577); c.restore();
    if (lit && !lean()) { c.globalCompositeOperation = 'lighter'; glow(p.x + w * 0.14 * sin(now * 31), p.y, w * 0.36, '#FFB3F0', 0.6 * u); c.globalCompositeOperation = 'source-over'; }
  }
  /** 霸王肉丸 burns as it rolls. */
  const burning = (h) => { const list = trail(h, null, 10); c.globalCompositeOperation = 'lighter'; list.forEach((o, i) => { if (i % 2 === 0) fire(o.x, o.y + h.R * 0.5 * o.k, h.R * o.k * (0.9 + i * 0.12), i, 0.2 + i * 0.07); }); c.globalCompositeOperation = 'source-over'; };

  const LANDS = {
    plate: (e) => { burst(e.x, e.y, high(e.x, e.y), '#FF9A2E', 5, 1.2); },
    shatter: (e) => { const z = high(e.x, e.y); shards(e.x, e.y, z, ['#FFFFFF', '#9FE2FF', '#5CC4F2'], 13, { power: 1.7, size: 0.28 }); spill(e.x, e.y, e.R * 0.8, 'rgba(150,220,255,.75)'); ringOf(e.x, e.y, e.R * 1.1, '#BFEFFF', { T: 0.36, wide: true }); },
    juice: (e) => { const z = high(e.x, e.y); spill(e.x, e.y, e.R * 0.8, '#E8402A', '#FFB52E', 0.8); shards(e.x, e.y, z, ['#FF7A3C', '#FFC83A', '#E0402A'], 8, { power: 1.4, size: 0.22 }); ringOf(e.x, e.y, e.R * 1.1, '#FF8A5A', { T: 0.34, wide: true }); },
    quake: (e) => { const z = high(e.x, e.y); shake(0.35); ringOf(e.x, e.y, e.R * 1.25, '#FFE27A', { T: 0.45, wide: true }); ringOf(e.x, e.y, e.R * 0.7, '#FFFFFF', { T: 0.3 }); shards(e.x, e.y, z, ['#FFD23C', '#FFF0A0', '#C98A1E'], 12, { power: 1.7, size: 0.28 }); puff(e.x, e.y, z, 4, 1.5); },
    crumbs: (e) => { const z = high(e.x, e.y); ringOf(e.x, e.y, e.R * 1.15, '#FFE6A8', { T: 0.34, wide: true }); shards(e.x, e.y, z, ['#FFF6E0', '#E8B45A', '#C98A3C'], 11, { power: 1.6, size: 0.24 }); },
  };
  const HEARS = {
    zap(e) { const [x, y] = e.to; arcs.push({ a: e, b: { x, y }, t: 0, T: 0.22 }); },
    gush(e) { for (let i = 1; i < 4; i++) { const r = (e.far * i) / 3; burst(cos(e.a) * r, sin(e.a) * r, 0.5, '#8FF5E2', 4, 1.3); } },
    mixed() { ringOf(0, 0, 13, '#FFCB1F', { T: 0.8, wide: true, z: 0 }); burst(0, -1, 2, '#FFE27A', 18, 2); },
  };
  return {
    UNDER, OVER, LANDS, HEARS, bergs, cloud, mixed, cake, iron, burning, gold: () => pic().gold,
    step(dt) { for (const o of arcs) o.t += dt; while (arcs[0] && arcs[0].t >= arcs[0].T) arcs.shift(); },
    arcs() { for (const o of arcs) flash(at(o.a.x, o.a.y, high(o.a.x, o.a.y) + 1), at(o.b.x, o.b.y, high(o.b.x, o.b.y) + 1), 1 - o.t / o.T, '#B45CFF', 0.9); },
    clear() { arcs.length = 0; },
  };
}
