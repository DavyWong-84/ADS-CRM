// The pictures of the 装饰: nine of a shop on one sheet (a row a piece, a column a version), so that a link needs four files for them and not 36.
// Each is cut out once, when it is first asked for; an <img> made before the sheet is there gets its picture as soon as it is.
import { h } from './dom.js';
const EMPTY = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'/%3E", SIZE = 256, cut = new Map(), sheets = new Map();
function sheet(shop) {
  if (sheets.has(shop)) return sheets.get(shop);
  const pic = new Image(); pic.src = `assets/decor/${shop}.webp`;
  const ready = pic.decode().then(() => pic);
  ready.catch(() => sheets.delete(shop));      // the net was away: asked for again next time
  sheets.set(shop, ready); return ready;
}
function piece(pic, key, row, column) {
  if (cut.has(key)) return cut.get(key);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  canvas.getContext('2d').drawImage(pic, column * SIZE, row * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
  cut.set(key, canvas.toDataURL('image/webp', 0.95)); return cut.get(key);
}
export function decorPic(id, version, cls = '') {
  const key = `${id}-${version}`, [shop, n] = id.split('-'), el = h('img', { class: cls, src: cut.get(key) ?? EMPTY, alt: '', draggable: 'false' });
  if (!cut.has(key)) sheet(shop).then((pic) => { el.src = piece(pic, key, n / 3 - 1, version); }, () => {});
  return el;
}
