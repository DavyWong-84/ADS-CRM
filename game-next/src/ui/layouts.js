// 阵型 on the arranging board: a small picture of each way to set out the counter, to tap.
// Where things stand comes from the same table as the counter itself (game/layouts.js).
import { h, svgEl } from './dom.js';
import { levelNumber } from '../game/growth.js';
import { LAYOUTS, LAYOUT_IDS, layoutOpen, layoutOf, setOut } from '../game/layouts.js';
import { t } from '../lang/lang.js';

/** The counter from above: trays as bars, stoves as rounds. */
export function layoutPicture(id, stageDef) {
  const types = stageDef.stations.flatMap((st) => Array(st.max).fill(st.type)), out = setOut(id, stageDef.trayCols || 5, types);
  const trays = out.trays.map(([x, z]) => `<rect x="${(x - out.w * 0.44).toFixed(2)}" y="${(z - out.d * 0.42).toFixed(2)}" width="${(out.w * 0.88).toFixed(2)}" height="${(out.d * 0.84).toFixed(2)}" rx=".07"/>`).join('');
  const stoves = out.stations.map(([x, z]) => `<circle cx="${x.toFixed(2)}" cy="${z.toFixed(2)}" r=".25"/>`).join('');
  const el = svgEl('svg', { class: 'tk-layoutpic', viewBox: '-1.36 -.62 2.72 2.62', 'aria-hidden': 'true' });
  el.innerHTML = `<g fill="#FFF4DC">${trays}</g><g fill="#F04E37">${stoves}</g>`;
  return el;
}

const levelOf = (from, data) => { const [stageId, n] = from.split('-'); return levelNumber(data, stageId, n - 1); };

/** The row of layouts, or null while there is only the first one. `pick(id)` sets the counter out. */
export function layoutPicker(save, stageId, data, pick, stageDef = data.STAGES[stageId]) {
  if (!LAYOUT_IDS.some((id) => LAYOUTS[id].from && layoutOpen(save, id, data))) return null;
  const now = layoutOf(save, stageId, data);
  return h('div', { class: 'tk-layouts', role: 'radiogroup', 'aria-label': t('阵型') }, LAYOUT_IDS.map((id) => {
    const open = layoutOpen(save, id, data), { name, from } = LAYOUTS[id];
    return h('button', { class: 'tk-layouts__one' + (id === now ? ' is-on' : '') + (open ? '' : ' is-shut'), type: 'button', role: 'radio', 'aria-checked': String(id === now), disabled: !open, onclick: () => id !== now && pick(id) },
      layoutPicture(id, stageDef), h('span', null, open ? name : t`第 ${levelOf(from, data)} 关`));
  }));
}
