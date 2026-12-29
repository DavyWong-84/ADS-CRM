// The pieces that the pages of the second batch are built from (tasksheet, mealsheet, gemsheet, bestsheet, coinsheet and 活动): a thing one
// gets, the row it stands in, the key beside it, the places of a page at its foot, the band at its head, the podium of a ranking.
import { h, glyph } from './dom.js';
import { btn } from './neat.js';
import { clay, personPicture, facePicture, me, brief } from './lifeparts.js';
import { giftTile, gotWindow, cheerFor } from './got.js';
import { t } from '../lang/lang.js';

export const bare = (much) => { const text = String(much ?? '').replace(/^[×+]/, ''); return /^\d{5,}$/.test(text) ? brief(+text) : text; };
/** A thing one gets: its picture, the number in the corner. taken: faded under a tick; ready: it shines and `go` takes it. */
export function thing([icon, much = '', name = ''], { taken = false, ready = false, first = false, besides = null, cls = '', go = null } = {}) {
  return h(go ? 'button' : 'span', { class: 'mo-thing ' + cls + (taken ? ' is-taken' : ready ? ' is-ready' : '') + (go ? ' tk-on' : ''), ...(go ? { type: 'button', onclick: (event) => go(event.currentTarget) } : { role: 'img' }), 'aria-label': `${name} ${much}`.trim() },
    h('i', null, icon), bare(much) !== '' && h('b', null, bare(much)), besides && h('s', null, besides), first && h('u', null, first), null);
}
export const things = (data, icons, gifts, how) => h('div', { class: 'mo-things' }, gifts.map((gift) => thing(giftTile(data, icons, gift), how)));
export const key = (label, { kind = 'gold', cls = '', ...how } = {}) => btn(label, { kind, cls: 'mo-key ' + cls, ...how });
/** Done and taken: an empty place where the key was. */
export const done = () => h('u', { class: 'mo-ok', role: 'img', 'aria-label': t('做好了') });
export const row = (cls, ...inside) => h('li', { class: 'mo-row ' + cls }, inside);
export const clock = (node) => h('p', { class: 'mo-clock' }, glyph('clock'), node);
export const rays = () => h('i', { class: 'nf-rays' });

/** The places of a page, as pictures at its foot; the way back stands left of them. list: [{ id, icon, name, dot }] */
export const feet = (list, now, turn) => h('nav', { class: 'nt-foot mo-feet' }, list.filter(Boolean).map(({ id, icon, name, dot }) =>
  h('button', { class: 'tk-on' + (id === now ? ' is-on' : ''), type: 'button', 'data-tab': id, 'aria-pressed': String(id === now), onclick: () => id !== now && turn(id) }, h('i', null, icon), h('b', null, name), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有礼物可以拿') }))));

/** The band at the head of a page: a name in big letters, what belongs to it, a picture beside and the 头家 in the outfit of the place. */
export const band = (cls, title, lines, { beside = null, look = null, keys = null } = {}) => h('div', { class: 'mo-band ' + cls }, rays(), beside && h('i', { class: 'mo-band__pic' }, beside), look && h('img', { class: 'mo-band__host', src: personPicture(me.who, look), alt: '', draggable: 'false' }),
  h('div', { class: 'mo-band__say' }, h('h2', null, title), lines), keys && h('div', { class: 'mo-band__keys' }, keys));

/* ------------------------------------------------------------- a ranking */
const LOOKS = ['owner-restaurant', 'chefgold', 'owner-daichow'];
export const medal = (place, text = String(place)) => h('b', { class: 'mo-medal' + (place >= 1 && place <= 3 ? ' is-' + place : '') }, text);
const head = (who) => h('i', { class: 'mo-head' }, h('img', { src: facePicture(who), alt: '', draggable: 'false' }));
/** The first three on their steps, the winner in the middle. rows: [{ place, name, who, mine }]; much(row): the nodes that say what he has. */
export const podium = (rows, much, corner = null) => h('div', { class: 'mo-podium' }, rays(), corner, [1, 0, 2].map((i) => rows[i] && h('div', { class: 'mo-step is-' + rows[i].place + (rows[i].mine ? ' is-me' : '') },
  h('img', { src: personPicture(rows[i].who, LOOKS[i]), alt: '', draggable: 'false' }), h('div', null, medal(rows[i].place), h('b', null, rows[i].name), h('span', null, much(rows[i]))))));
export const board = (rows, much) => h('ol', { class: 'mo-board nt-body' }, rows.map((one) => row(one.mine ? 'is-me' : '', medal(one.place), head(one.who), h('b', null, one.name), h('span', { class: 'mo-much' }, much(one)))));
/** One's own place, always in sight. */
export const ownRow = (place, name, much, right = null) => h('div', { class: 'mo-row mo-own' }, medal(0, place ? String(place) : '–'), head(me.who), h('div', null, h('b', null, name), h('span', { class: 'mo-much' }, much)), right);

/** What was taken, in its window: { show(gifts), window(redraw), clear() } for a page `el`. */
export function takings({ data, icons, el }) {
  let got = null;
  return { show(gifts, redraw) { got = gifts.length ? gifts : null; redraw(); cheerFor(el); }, window: (redraw) => got && gotWindow({ data, icons, gifts: got, close: () => { got = null; redraw(); } }), clear() { got = null; } };
}
