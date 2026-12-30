// 「看广告 +1 次」 (game/ads.js): one button for every place where something can be done only so many times a day. With a
// 月卡 or a 免广告卡 it gives at once. No advertisement is connected: until then a card with a short countdown stands in.
import { h, glyph } from './dom.js';
import { giftTile } from './got.js';
import { ADS_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

const SECONDS = 3;
const film = () => h('i', { class: 'nt-ad__film' }, glyph('play'));

/** @returns {(place: string, options?: { what?: string, wide?: boolean, give?: string, then?: Function }) => HTMLElement | null}  null: not here, or used up today */
export function createAdKey({ data, icons, plus, on, getSave, toast, sfx }) {
  function take(place, what, then) {
    const res = on.takeAd(place, what);
    if (!res.ok) { sfx('error'); return; }
    sfx('star');
    if (res.gifts.length) toast(res.gifts.map((gift) => giftTile(data, icons, gift)).map(([, much, name]) => `${name} ${much}`).join(t('、')));
    then?.();
  }
  function watch(host, done) {
    const left = h('b', null, String(SECONDS)), box = h('div', { class: 'nt-dim nt-stay nt-adbox', role: 'dialog', 'aria-label': t('广告') }, h('div', null, film(), h('p', null, t('广告位')), left));
    host.append(box);
    let n = SECONDS;
    const timer = setInterval(() => { if (!box.isConnected) { clearInterval(timer); return; } n--; left.textContent = String(n); if (n <= 0) { clearInterval(timer); box.remove(); done(); } }, 1000);
  }
  /** Something that is not counted by the day (刷新 in 外卖守店 2.0): a film first, or at once for who has a card against them. */
  adKey.first = (host, done) => { if (!ADS_SHOWN || plus.ads.adFree(getSave(), on.now())) done(); else watch(host, done); };
  return adKey;
  function adKey(place, { what = null, wide = false, give = '+1', then = null, plain = false, word = false } = {}) {
    if (!ADS_SHOWN) return null;
    const { left, free } = plus.ads.adState(getSave(), on.now(), place);
    if (!left) return null;
    const go = (event) => { event.stopPropagation(); if (free) { take(place, what, then); return; } sfx('tap'); watch(event.currentTarget.closest('.nt'), () => take(place, what, then)); };
    // word: an ordinary key beside the others, where a row says itself how often it can still be done
    if (word) return h('button', { class: 'nt-btn tk-on mo-key mo-ad' + (free ? ' is-free is-red' : ''), type: 'button', 'aria-label': (free ? t`再来 ${give} 次` : t`看广告 ${give} 次`) + t('，') + t`今天还有 ${left} 次`, onclick: go }, !free && film(), free ? t('免费') : t('看广告'));
    const words = wide ? [h('b', null, free ? t`再来 ${give} 次` : t`看广告 ${give} 次`), h('small', null, t`今天还有 ${left} 次`)] : [h('b', null, give), h('small', null, LOOK_SHOWN ? String(left) : t`剩 ${left} 次`)];
    return h(plain ? 'span' : 'button', { class: 'nt-ad tk-on' + (wide ? ' is-wide' : '') + (free ? ' is-free' : ''), ...(plain ? {} : { type: 'button' }), 'aria-label': (free ? t`再来 ${give} 次` : t`看广告 ${give} 次`) + t('，') + t`今天还有 ${left} 次`, onclick: go }, !free && film(), h('span', null, words));
  }
}
