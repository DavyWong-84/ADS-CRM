// Steam, oil, sparks and smoke over the picture kitchen: a few dozen soft dots on one canvas,
// which is only touched while there is something on it.
const KINDS = {
  steam: { life: [0.8, 1.3], size: [0.2, 0.34], grow: 1.5, up: [0.7, 1.15], side: 0.24, pull: 0, alpha: 0.42, color: '255,250,240', soft: true },
  smoke: { life: [0.9, 1.5], size: [0.2, 0.34], grow: 1.8, up: [0.6, 1.0], side: 0.3, pull: 0, alpha: 0.6, color: '58,46,52', soft: true },
  drop: { life: [0.3, 0.5], size: [0.022, 0.05], grow: 0, up: [1.5, 2.8], side: 1.7, pull: 8.5, alpha: 1, color: '255,196,74' },
  spark: { life: [0.35, 0.7], size: [0.025, 0.05], grow: -0.5, up: [1.4, 3.2], side: 1.6, pull: 2, alpha: 1, color: '255,146,32' },
  star: { life: [0.5, 0.85], size: [0.09, 0.17], grow: -0.4, up: [0.9, 2.1], side: 1.5, pull: 2.2, alpha: 1, color: '255,214,64', star: true },
};
const MOST = 150;
const between = ([a, b]) => a + (b - a) * Math.random();

export function createFx(canvas) {
  const ctx = canvas.getContext('2d'), dots = [];
  let k = 1, dirty = false;
  const puffs = new Map();
  // a soft round cloud, drawn once per colour
  function puff(color) {
    if (puffs.has(color)) return puffs.get(color);
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), fill = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    fill.addColorStop(0, `rgba(${color},1)`); fill.addColorStop(0.5, `rgba(${color},0.5)`); fill.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = fill; g.fillRect(0, 0, 64, 64);
    puffs.set(color, c);
    return c;
  }
  function star(x, y, r, turn) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = turn + i * Math.PI / 4, d = i % 2 ? r * 0.34 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
    ctx.fill();
  }
  return {
    resize(w, h) {
      k = 1;      // soft and quick things: more points than this cost a phone much and show little
      canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    },
    /** n dots of a kind at a point; u: the size of the thing they come from, in px */
    burst(kind, x, y, n, u) {
      const def = KINDS[kind];
      for (let i = 0; i < n && dots.length < MOST; i++) {
        const spread = def.soft ? 0.5 : 0.35;
        dots.push({ def, x: x + (Math.random() - 0.5) * u * spread * 2, y: y + (Math.random() - 0.5) * u * spread, vx: (Math.random() - 0.5) * 2 * def.side * u, vy: -between(def.up) * u, size: between(def.size) * u, t: 0, life: between(def.life), pull: def.pull * u, turn: Math.random() * 3 });
      }
    },
    clear() { dots.length = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); },
    frame(dt) {
      if (!dots.length && !dirty) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      dirty = dots.length > 0;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.t += dt / d.life;
        if (d.t >= 1) { dots.splice(i, 1); continue; }
        d.vy += d.pull * dt;
        d.x += d.vx * dt * (d.def.soft ? 1 - d.t * 0.6 : 1);
        d.y += d.vy * dt;
        const r = Math.max(0.3, d.size * (1 + d.def.grow * d.t)), show = d.def.soft ? Math.min(1, d.t * 5) * (1 - d.t) : 1 - d.t ** 3;
        ctx.globalAlpha = d.def.alpha * show;
        if (d.def.soft) ctx.drawImage(puff(d.def.color), d.x - r, d.y - r, r * 2, r * 2);
        else { ctx.fillStyle = `rgb(${d.def.color})`; if (d.def.star) star(d.x, d.y, r, d.turn + d.t * 2); else { ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 7); ctx.fill(); } }
      }
      ctx.globalAlpha = 1;
    },
  };
}
