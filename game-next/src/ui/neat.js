// The pieces of the light menus (neat.css): the line at the top, the buttons, the faces, the windows. A page is built
// from them and holds no style of its own but where something stands. Texts come in translated.
import { h, glyph, rm, prefersLessMotion, seenAs } from './dom.js';
import { big, brief, clay } from './lifeparts.js';
import { staffIcon } from './lifeicons.js';
import { GRADES } from '../game/staff.js';
import { LOOK_SHOWN, ROUND_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

/** Any picture in a box of the size its place gives it: `clay` name, or a node. */
export const pic = (what, cls = 'nt-i') => h('i', { class: cls }, typeof what === 'string' ? clay(what) : what);

/** Coins, 钻石, 体力 in the line at the top. `go`: a tap leads there. */
export function pill(icon, value, { go = null, label = null, more = null, cls = '' } = {}) {
  return h(go ? 'button' : 'span', { class: `nt-pill tk-on ${cls}`, ...(go ? { type: 'button', onclick: go } : {}), 'aria-label': label }, pic(icon, null), typeof value === 'number' ? big(value) : value, more);
}
export const coinPill = (save) => pill('coin', save.coins, { label: t`金币 ${save.coins}` });
export const gemPill = (save, show) => pill('gem', LOOK_SHOWN ? brief(save.gems) : save.gems, { label: t`钻石 ${save.gems}`, go: () => show('gems'), more: h('em', null, '+') });

/** What something brings or costs. In the look of a game: its coin and the number (`sign`: + or −), everywhere the same money. */
export const cash = (amount, decimals = 2, sign = '') => (LOOK_SHOWN ? h('span', { class: 'nt-cash' }, pic('coin', null), sign + rm(amount, decimals)) : sign + rm(amount, decimals));

export const round = (icon, label, go, cls = '') => h('button', { class: 'nt-round tk-on ' + cls, type: 'button', 'aria-label': label, onclick: go }, glyph(icon));

/** The way out of whatever is open: it always stands at the foot on the left, where the thumb is, on every page and every window of the game. */
export const goBack = (go, { label = t('返回'), icon = 'back', cls = '' } = {}) => h('button', { class: `nt-back tk-on is-${icon} ${cls}`, type: 'button', 'aria-label': label, onclick: go }, glyph(icon));

/** The line at the top of a page. back: where one came from, its button goes to the foot (page.put). `about`: what the 「！」 says, as a function giving nodes. */
/** aboutAs: what the window behind the 「！」 is called, if not like the page. */
export function top(title, { back = null, about = null, aboutAs = title, right = [], left = null } = {}) {
  const line = h('header', { class: 'nt-top' }, left, title && h('h1', null, title), about && info(aboutAs, about), h('i', { class: 'nt-gap' }), right);
  if (back) line.goBack = goBack(back);
  return line;
}
export const info = (title, about) => h('button', { class: 'nt-info tk-on', type: 'button', 'aria-label': t`${title}：说明`, onclick: (event) => explain(event.currentTarget.closest('.nt'), title, about()) }, '!');

/** The tick of before. In the look of a game nothing is ticked: what is chosen stands out, what was taken leaves an empty place. */
export const ticked = () => (LOOK_SHOWN ? null : glyph('check'));
export const tickMark = (attrs = null) => (LOOK_SHOWN ? null : h('u', attrs, glyph('check')));

/** A small button. kind: '' (white) | 'gold' (costs or brings coins) | 'red' (go). */
export function btn(label, { kind = '', icon = null, go, off = false, dot = null, cls = '', name = null } = {}) {
  return h('button', { class: `nt-btn tk-on ${kind && 'is-' + kind} ${cls}` + (off === 'soft' ? ' is-off' : ''), type: 'button', disabled: off === true, onclick: go, 'aria-label': name },
    icon && pic(icon, null), label, dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': dot }));
}
/** The price of something, in coins: grey (and still to be tapped, it says what is missing) while there are too few. */
export const price = (cost, have, go, name = null) => btn(big(cost), { kind: 'gold', icon: 'coin', go, off: have < cost && 'soft', name });
/** The one red button of a page. cost: what it takes, as a node or null; off: true, or 'soft': grey, but a tap still says what is missing. */
export const main = (label, go, { cost = null, off = false, dot = false } = {}) => h('button', { class: 'nt-main tk-on' + (off === 'soft' ? ' is-off' : ''), type: 'button', disabled: !!off && off !== 'soft', onclick: go }, h('span', null, label), cost, dot && h('i', { class: 'nt-dot' }));
export const cost = (icon, n) => h('span', { class: 'nt-cost' }, pic(icon, null), h('b', null, String(n)));

/** Two or three pages in one: [{ id, name, dot }]. */
export const seg = (tabs, now, turn) => h('nav', { class: 'nt-seg' }, tabs.map(({ id, name, dot }) => h('button', { class: 'tk-on' + (id === now ? ' is-on' : ''), type: 'button', 'aria-pressed': String(id === now), onclick: () => id !== now && turn(id) }, name, dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': dot }))));
/** A row of choices, such as the shops: [{ id, name, shut }]. */
export const chips = (list, now, turn) => h('nav', { class: 'nt-chips' }, list.map(({ id, name, shut }) => h('button', { class: 'tk-on' + (id === now ? ' is-on' : '') + (shut ? ' is-shut' : ''), type: 'button', 'aria-pressed': String(id === now), onclick: () => (shut ? shut() : id !== now && turn(id)) }, shut && glyph('lock'), name)));

export const heading = (text, ...right) => h('div', { class: 'nt-hd' }, h('h2', null, text), h('i', { class: 'nt-gap' }), right);
/** A heading inside a window or a page: the same small heading everywhere (RULES.md); the live look keeps its plain one. */
export const sub = (text, ...right) => (LOOK_SHOWN ? heading(text, ...right) : h('h3', { class: 'ns-where' }, text, right));
export const progress = (part, whole, cls = '') => h('div', { class: 'nt-bar ' + cls }, h('i', { style: { width: `${Math.min(100, Math.max(0, (part / whole) * 100))}%` } }));
export const pips = (have, of) => h('span', { class: 'nt-pips', 'aria-label': `${have}/${of}` }, Array.from({ length: of }, (_, i) => h('i', { class: i < have ? 'is-on' : '' })));
/** A value in two parts: digits stand under digits, a % (or another sign) stands behind them and takes no part in the lining up. */
export const num = (value) => {
  const at = typeof value === 'string' && /^([^\d+−-]{0,3})([+−-]?[\d,.]+)\s*(\D*)$/.exec(value);
  if (!at) return typeof value === 'string' && value.length > 9 ? h('span', { class: 'nt-long' }, value) : value;
  return at[1] || at[3] ? h('span', { class: 'nt-n' }, at[1] && h('i', { class: 'nt-pf' }, at[1]), at[2], at[3] && h('i', { class: 'nt-pc' }, at[3])) : at[2];
};
/** What it is now, an arrow, what it will be: the second one large and green, wherever something can be raised. */
export const then = (now, next) => (LOOK_SHOWN ? [h('span', { class: 'nt-was' }, num(now)), h('i', { class: 'nt-then' }), h('b', { class: 'nt-up is-next' }, num(next))] : [now, h('i', { class: 'nt-then' }, '›'), h('b', { class: 'nt-up' }, next)]);
/** A line that raises something: its name, now → then. */
export const raise = (name, now, next) => h('p', { class: 'nt-raise' }, h('span', null, name), then(now, next));

export const letter = (grade) => h('i', { class: 'nt-letter nt-g' + grade }, GRADES[grade].letter);
/** One of the staff. count: how many of the same; at: a picture of where he is; cls: is-away | is-picked | is-secret. */
export const face = (one, { size = 48, count = 0, at = null, cls = '' } = {}) => h('span', { class: `nt-face nt-g${one.grade} ${cls}`, style: { '--w': size + 'px' } }, h('i', null, staffIcon(one)), h('em', null, GRADES[one.grade].letter), one.up > 0 && h('b', { class: 'nt-ups' }, one.up), count > 1 && h('u', null, '×' + count), at && h('s', null, at));
export const plus = (size = 48) => h('i', { class: 'nt-plus', style: { '--w': size + 'px' } });

/** Is it on the line of the keys at the foot? */
const nearKeys = ({ currentTarget, clientY }) => [...currentTarget.querySelectorAll(':scope > :is(.nt-foot, .nt-back)')].some((one) => { const r = one.getBoundingClientRect(); return r.height > 0 && clientY > r.top - 14 && clientY < r.bottom + 14; });
/** A window: in the middle, or `low`: from the foot. Put into a `.nt`; the cross (at the foot on the left, as every way out) and a tap beside it call `close`. */
export function win(title, close, inside, { low = false, foot = null, icon = null, wide = null, about = null, cls = '', still = false } = {}) {
  // In the look of a game every window is a sheet with its keys below it, on the one row that every page has (RULES.md 35).
  const inner = h('div', { class: 'nt-in-win' }, inside);
  // a large key that stands at the end of what the window says goes down to that row too
  // what somebody has become carries its name on the sign of the window, as every window does
  const sign = LOOK_SHOWN && !title && inner.querySelector('.ns-born > h2');
  const loose = LOOK_SHOWN && !foot ? [...inner.querySelectorAll('.ns-acts > .nt-btn, .ns-born > .nt-btn.is-big')] : [];
  if (loose.length) { inner.querySelector('.ns-acts')?.remove(); foot = loose; }
  const row = foot && [foot].flat(3).filter(Boolean), keys = (LOOK_SHOWN ? row?.length > 0 : foot || (low && close)) && h('footer', { class: 'nt-foot' + (foot ? '' : ' is-bare') }, LOOK_SHOWN ? row : foot);
  return h('div', { class: 'nt-dim' + (LOOK_SHOWN ? ' is-apart' : low ? ' is-low' : '') + (close ? ' has-back' : ''), onclick: (event) => { if (!still && event.target === event.currentTarget && !(LOOK_SHOWN && nearKeys(event))) close?.(); } },
    h('div', { class: 'nt-win ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': title, style: wide ? { '--wide': wide + 'px' } : null },
      sign ? h('header', null, sign) : title && h('header', null, icon && pic(icon, null), h('h2', null, title), about && info(title, about)),
      inner, !LOOK_SHOWN && keys), LOOK_SHOWN && keys,
    close && goBack(close, { label: t('关闭'), icon: 'cross' }));
}
/** A sentence in its parts, so that a line ends behind a comma where it can. `dress`: what makes nodes out of a part. */
export const clauses = (text, dress = (part) => part) => text.split(/(?<=[，；：])/).map((part) => h('i', { class: 'nt-part' }, dress(part)));
/** What there is to know, one thing a row: the word it is about, then one sentence. rows: [[word, text or nodes]], empty ones are left out. */
export const tips = (rows) => h('ul', { class: 'nt-tips' }, rows.filter(Boolean).map(([word, text]) => h('li', null, h('span', null, word), h('p', null, text))));
/** The sentences of a text, without their full stops. */
const sentences = (text) => text.split(/(?<=。(?!）))/).map((one) => one.replace(/。$/, '').trim()).filter(Boolean);
/** A list of names, each with what it brings: the name at the left on a colour, the rest beside it. null: a list of another kind, it stays. */
function named(list) {
  const items = [...list.children], textOnly = (el) => [...el.childNodes].every((one) => one.nodeType === 3);
  if (list.className || items.some((li) => li.className || li.querySelectorAll('b').length !== 1 || !li.querySelector(':scope > span:not([class^="tk-"])') || li.querySelector('button, .is-done') || ![...li.querySelectorAll(':scope > span:not([class^="tk-"])')].every(textOnly))) return null;
  const words = items.map((li) => li.querySelector('b').textContent);
  return h('ul', { class: 'nt-tips' + (words.some((word) => word.length > 3) ? ' is-wide' : '') }, items.map((li, i) => h('li', { class: /nt-g\d/.exec(li.innerHTML)?.[0] ?? '' }, h('span', null, words[i]), h('p', null, [...li.querySelectorAll(':scope > span:not([class^="tk-"])')].map((span) => (span.className ? h('b', { class: 'is-much' }, ' ', span.textContent) : sentences(span.textContent).map((one, n, all) => h(all.length > 1 ? 'u' : 'i', { class: 'nt-line' }, clauses(one)))))))));
}
/** What is said at ease: every sentence a row of its own, every name with its row. Pictures and all else stay as they are. */
function aired(nodes) {
  const out = []; let rows = null;
  for (const node of [nodes].flat(3).filter(Boolean)) {
    const plain = node.tagName === 'P' && !node.className && [...node.childNodes].every((one) => one.nodeType === 3 || (one.tagName === 'B' && !one.className));
    if (!plain) { rows = null; out.push((node.tagName === 'UL' && named(node)) || node); continue; }
    if (!rows) out.push(rows = h('ul', { class: 'nt-tips is-plain' }));
    const head = node.querySelector('b')?.textContent ?? '', all = node.textContent.trim();
    sentences(all).forEach((one, i) => {
      const word = !i && head && one.startsWith(head) ? head : '';
      rows.append(h('li', null, h('p', null, word && h('b', { class: 'is-name' }, word), clauses(word ? one.slice(word.length) : one))));
    });
  }
  return out;
}
/** What a 「！」 has to say, over the page. */
export function explain(host, title, nodes) {
  const box = win(title, () => box.remove(), h('div', { class: 'nt-about' }, ROUND_SHOWN ? aired(nodes) : nodes));
  box.classList.add('nt-explain');
  host.querySelector(':scope > .nt-explain')?.remove();
  host.append(box);
}
/** The page itself: { el, put(...parts) } with a column of phone width; `foot`: what stands below it (the five places). */
export function page(cls = '') {
  const column = h('div', { class: 'nt-in' }), el = h('section', { class: 'nt ' + cls, hidden: true }, column);
  // the parts anew; what is scrolled stays where it was, a window that was open does not come up again
  const put = (parts, foot = null, over = null) => {
    const top = column.querySelector('.nt-body')?.scrollTop ?? 0, had = el.querySelector(':scope > .nt-dim:not(.nt-explain)'), inTop = had?.querySelector('.nt-in-win')?.scrollTop ?? 0;
    column.replaceChildren(...[parts].flat(3).filter(Boolean));
    for (const old of el.querySelectorAll(':scope > :not(.nt-in):not(.nt-explain):not(.nt-stay)')) old.remove();
    // the way back: at the foot on the left; a page with the five places has 主页 there
    const back = foot ? null : column.querySelector(':scope > .nt-top')?.goBack;
    column.classList.toggle('has-back', !!back);
    if (back) { if (!column.querySelector(':scope > .nt-foot')) column.append(h('div', { class: 'nt-foot is-bare' })); column.append(back); }
    if (foot) column.after(foot);
    el.classList.toggle('nt-still', !!had && !!over);
    if (over) { el.append(over); const inside = over.querySelector('.nt-in-win'); if (inside && inTop) inside.scrollTop = inTop; }
    const body = column.querySelector('.nt-body');
    if (body && top) body.scrollTop = top;
  };
  return { el, put, column };
}
/** Little stars flying off the middle of a node, `k` times as far and as large; they remove themselves. */
export function sparks(host, node, colours = ['#FFC832', '#FFF4DC'], k = 1) {
  if (prefersLessMotion() || !node) return;
  const area = host.getBoundingClientRect(), at = node.getBoundingClientRect(), z = seenAs(host);
  const box = h('div', { class: 'nt-sparks', 'aria-hidden': 'true', style: { left: `${(at.left - area.left + at.width / 2) / z}px`, top: `${(at.top - area.top + at.height / 2) / z}px` } }, Array.from({ length: 12 }, (_, i) =>
    h('i', { style: { '--a': `${i * 30 + (i % 2) * 12}deg`, '--far': `${(i % 2 ? 52 : 76) * k}px`, 'font-size': `${15 * k}px`, color: colours[i % colours.length] } }, glyph('star'))));
  host.append(box);
  setTimeout(() => box.remove(), 900);
}
/** Something has been raised: for a moment a sign across the page says what it was and what it is now, the numbers run up. rows: [name, before, now].
    It takes no taps, so that one can go on raising; a second one takes the place of the first. */
const RAISED_MS = 1700, ROLL_MS = 480;
/** Of two long sentences only the numbers that differ, each with the word before and after it: '12 份，每 5.56 秒 1 份' → '每 5.56 秒'. */
export function changes(before, after) {
  const [a, b] = [before, after].map((text) => [...String(text).matchAll(/([^\s\d，,、。；;：:()（）]{0,3}\s?)([+−-]?\d[\d,.]*)(\s?(?:%|[^\s\d，,、。；;：:()（）]{0,3}))/g)]);
  if (a.length !== b.length || a.length < 2) return [[before, after]];
  const found = a.flatMap((at, i) => (at[2] === b[i][2] ? [] : [[at[1].trim() + at[2] + at[3], b[i][1].trim() + b[i][2] + b[i][3]]]));
  return found.length ? found : [[before, after]];
}
export function raised(host, { icon, title, rows, most = 3, more = null }) {      // more: what is new with it, in words
  if (!LOOK_SHOWN) return;
  host.querySelector(':scope > .nt-raised')?.remove();
  const still = prefersLessMotion(), changed = rows.filter((row) => row && row[2] !== undefined && String(row[1]) !== String(row[2])).flatMap(([name, a, b]) => changes(a, b).map((pair) => [name, ...pair])).slice(0, most);
  const goals = changed.map(([, , now]) => h('b', null, num(String(now))));
  const box = h('div', { class: 'nt-raised nt-stay' + (changed.length > 3 ? ' is-many' : ''), role: 'status' }, h('i', { class: 'nt-raised__rays' }), h('header', null, h('i', { class: 'nt-raised__pic' }, icon), h('h2', null, title)), h('div', null, changed.map(([name, before], i) => h('p', null, h('span', null, name), h('s', null, num(String(before))), h('i', { class: 'nt-then' }), goals[i]))), more && h('p', { class: 'nt-raised__more' }, more));
  host.append(box);
  if (!still) changed.forEach(([, before, now], i) => {
    const [a, b] = [before, now].map((value) => Number(/-?[\d,.]+/.exec(String(value))?.[0].replaceAll(',', ''))), said = String(now), found = /[\d,.]+/.exec(said)?.[0];
    if (!found || !Number.isFinite(a) || !Number.isFinite(b) || b <= a) return;
    const digits = found.split('.')[1]?.length ?? 0, from = performance.now() + 220 + Math.min(i * 130, 390), roll = () => {
      const part = Math.min(1, Math.max(0, (performance.now() - from) / ROLL_MS));
      if (!goals[i].isConnected) return;
      goals[i].replaceChildren(num(part >= 1 ? said : said.replace(found, (a + (b - a) * part).toFixed(digits))));
      if (part < 1) requestAnimationFrame(roll); else goals[i].animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 300, easing: 'ease-out' });
    };
    roll();
  });
  setTimeout(() => { box.classList.add('is-gone'); setTimeout(() => box.remove(), 240); }, RAISED_MS + Math.max(0, changed.length - 3) * 250);
}
/** One thing that gets a moment of the player's eye: it swells and settles. */
export const pulse = (node, k = 1.3) => { if (node && !prefersLessMotion()) node.animate([{ scale: 1 }, { scale: k }, { scale: 0.95 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); };
