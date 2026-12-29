// A figure with as many corners as there are things to compare: five for the attributes of a person, six for a dish. The
// corner that sticks out is what he is strong in; nobody has to read a number to see it. It grows from what it showed last
// to what it shows now, so a point that is added is seen to go in.
import { h, svgEl, prefersLessMotion } from './dom.js';

const last = new Map(), LONG = 460, R = 100;
const round = (n) => Math.round(n * 100) / 100;
const corner = (i, many, r) => { const a = ((-90 + (360 * i) / many) * Math.PI) / 180; return [round(Math.cos(a) * r), round(Math.sin(a) * r)]; };
const path = (list) => `M${list.map((p) => p.join(' ')).join('L')}Z`;
const ring = (many, share) => path(Array.from({ length: many }, (_, i) => corner(i, many, R * share)));

/**
 * @param {Array<{ id: string, icon: Node, name: string, value: number, text?: string|number|null, add?: null|(() => void), full?: boolean, tap?: () => void }>} corners
 *        value: how far out, against `full`; text: the number at the corner (value when it is left out, null: none)
 * @param {{ full: number, most?: number, bend?: number, key?: string, cls?: string, lead?: Node, addName?: (name: string) => string, fullWord?: string }} how
 *        most: a dotted line for the furthest it can go as things stand; bend: below 1 the small numbers show more; key: what is remembered, so that it grows from there
 */
export function radar(corners, { full, most = 0, bend = 0.62, key = '', cls = '', lead = null, addName = (name) => name, fullWord = '' }) {
  const many = corners.length, out = (value) => Math.max(0.07, Math.min(1, Math.max(0, value) / full) ** bend);
  const now = corners.map(({ value }) => out(value)), was = (key && last.get(key)?.length === many && last.get(key)) || now.map(() => 0.07), strongest = Math.max(...now);
  if (key) last.set(key, now);
  const shape = (shares) => shares.map((share, i) => corner(i, many, R * share));
  const svg = svgEl('svg', { viewBox: '-112 -112 224 224', class: 'nt-radar__fig', 'aria-hidden': 'true', 'stroke-linejoin': 'round' });
  svg.innerHTML = `<path class="is-lip" d="${ring(many, 1.06)}" transform="translate(0 5)"/><path class="is-rim" d="${ring(many, 1.06)}"/><path class="is-ground" d="${ring(many, 1)}"/>`
    + [0.8, 0.6, 0.4, 0.2].map((share, i) => `<path class="is-ring${i % 2 ? ' is-odd' : ''}" d="${ring(many, share)}"/>`).join('')
    + Array.from({ length: many }, (_, i) => `<path class="is-spoke" d="M0 0L${corner(i, many, R).join(' ')}"/>`).join('')
    + (most && most < full ? `<path class="is-most" d="${ring(many, out(most))}"/>` : '')
    + '<path class="is-shape"/><path class="is-light"/>' + corners.map((_, i) => `<circle class="is-bead${now[i] >= strongest - 1e-6 ? ' is-top' : ''}" r="${now[i] >= strongest - 1e-6 ? 7 : 5}"/>`).join('');
  const figure = svg.querySelector('.is-shape'), light = svg.querySelector('.is-light'), beads = [...svg.querySelectorAll('.is-bead')];
  const draw = (shares) => { const points = shape(shares); figure.setAttribute('d', path(points)); light.setAttribute('d', path(points.map(([x, y]) => [round(x * 0.86), round(y * 0.86 - 2)]))); beads.forEach((bead, i) => { bead.setAttribute('cx', points[i][0]); bead.setAttribute('cy', points[i][1]); }); };
  if (prefersLessMotion() || was.every((share, i) => Math.abs(share - now[i]) < 1e-4)) draw(now);
  else {
    draw(was);
    const from = performance.now(), step = (at) => { const k = Math.min(1, Math.max(0, (at - from) / LONG)), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; draw(was.map((share, i) => share + (now[i] - share) * e)); if (k < 1 && svg.isConnected) requestAnimationFrame(step); else draw(now); };
    requestAnimationFrame(step);
  }
  const place = (i) => { const [x, y] = corner(i, many, 1); return { cls: Math.abs(x) < 0.1 ? (y < 0 ? 'is-top' : 'is-bottom') : x > 0 ? 'is-right' : 'is-left', style: { '--x': String(Math.abs(x)), '--y': String(y) } }; };
  return h('div', { class: `nt-radar is-${many} ${cls}` }, svg, corners.map(({ id, icon, name, value, text = value, add, tap }, i) => h('div', { class: `nt-radar__at ${place(i).cls}`, style: place(i).style, 'data-attr': id },
    h(tap ? 'button' : 'div', { class: 'nt-radar__one' + (tap ? ' tk-on' : ''), ...(tap && { type: 'button', onclick: tap }), 'aria-label': text === null ? name : `${name} ${text}` }, h('i', null, icon), text !== null && h('b', { class: 'np-own' }, String(text)), h('small', null, name)),
    add && h('button', { class: 'np-add tk-on', type: 'button', 'aria-label': addName(name), onclick: add }), add === false && fullWord && h('span', { class: 'np-full' }, fullWord))), lead);
}
