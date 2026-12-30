// 菜升级 in the kitchen (game/dishup.js): the dishes by their three kinds, each on the stand of its colour, and one dish
// on a page of its own: large, what it is worth now and with a level more, what the next colour brings, what it asks for.
import { h, glyph, rm } from './dom.js';
import { win, main, btn, progress, pic, goBack, sparks, raise, info as infoKey } from './neat.js';
import { createLadder } from './ladder.js';
import { moreIcon } from './skillicons.js';
import { LOOK_SHOWN, GROW_SHOWN, LANE_SHOWN } from '../upcoming.js';
import { clay, big, lacks } from './lifeparts.js';
import { kinSign } from './lane.js';
import { KINS, PLATES } from '../game/lane-data.js';
import { ingredientIcon, ingredientName, dishIcon, plainDish } from './dishes.js';
import { t } from '../lang/lang.js';

const COIN = () => h('i', null, clay('coin'));

/**
 * ctx as in kitchen.js; `the`: what the kitchen knows { from(id): the level it comes with, priceOf(id): in its shop without its level }
 */
export function createDishUp({ data, icons, on, plus, getSave, toast, sfx }, the) {
  const rules = plus.dishup, { KINDS, DISH, COLOURS, BRINGS, TOP, PER_COLOUR, TOGETHER } = rules;
  const ladder = GROW_SHOWN ? createLadder(plus.guardData, rules) : null;
  const ids = data.STAGE_ORDER.flatMap((stage) => data.STAGES[stage]?.recipes ?? []).filter((id) => DISH[id]);
  const nameOf = (id) => data.RECIPES[id].name, food = (id) => ingredientIcon(data, icons, id);
  // one he has cooked through once has a level from then on
  const known = (id) => !!getSave().kit.dishes?.[id], info = (id) => rules.dishInfo(getSave(), id, data);
  const ofKind = (kind) => ids.filter((id) => DISH[id].kind === kind).sort((a, b) => known(b) - known(a));
  const waiting = () => ids.some((id) => known(id) && info(id).ready);
  /** A dish on the stand of its colour. */
  const plate = (id, colour, cls = '') => h('span', { class: `nk-uplate is-c${colour} ${cls}` }, h('i', null, dishIcon(data, icons, plainDish(id))));
  /** 2.0: the family a dish strikes with or helps. */
  const kinOf = (id) => KINS[DISH[id].kin ?? PLATES[id]?.kin], kinTag = (id) => LANE_SHOWN && h('i', { class: 'gd-kin', style: { '--c': kinOf(id).hex }, role: 'img', 'aria-label': kinOf(id).name }, kinSign(DISH[id].kin ?? PLATES[id].kin));
  const colourTag = (colour) => h('i', { class: 'nt-letter nt-g' + colour }, COLOURS[colour].name);
  const price = (id, level) => { const much = Math.round((the.priceOf(id) + data.RECIPES[id].price * rules.priceShare(level)) * 100) / 100; return LOOK_SHOWN ? much.toFixed(2) : rm(much); };

  function tile(id, open) {
    const at = info(id), from = known(id) ? null : the.from(id), part = at.top ? 1 : at.needs.reduce((sum, { have, need }) => sum + Math.min(1, have / need), 0) / at.needs.length;
    return h('button', { class: `nk-utile tk-on nt-g${at.colour}` + (from ? ' is-shut' : ''), type: 'button', 'data-dish': id, 'aria-label': from ? `${nameOf(id)} ${from}` : `${nameOf(id)} ${t`${at.level} 级`}`, onclick: () => (from ? (sfx('error'), toast(t`打赢 ${from} 就学会${nameOf(id)}`)) : open(id)) },
      plate(id, at.colour), kinTag(id), h('b', null, nameOf(id)), from ? h('span', { class: 'nk-ufrom' }, glyph('lock'), from) : [h('span', { class: 'nk-ulv' }, t`${at.level} 级`), at.top ? null : progress(part, 1, 'is-thin ' + (at.ready ? 'is-green' : ''))],
      !from && at.ready && h('em', { role: 'img', 'aria-label': t('可以升级') }, glyph('up')));
  }
  /** The page with all of a kind. */
  function list(kind, turn, open) {
    const sum = rules.allLevels(getSave()), next = (Math.floor(sum / TOGETHER.every) + 1) * TOGETHER.every, have = rules.togetherShare(sum);
    return [
      h('nav', { class: 'nt-seg nk-ukinds' }, KINDS.map(({ id, name }) => h('button', { class: 'tk-on' + (id === kind ? ' is-on' : ''), type: 'button', 'aria-pressed': String(id === kind), onclick: () => id !== kind && turn(id) }, name, id !== kind && ofKind(id).some((one) => known(one) && info(one).ready) && h('i', { class: 'nt-dot' })))),
      h('div', { class: 'nk-ulist is-' + kind }, ofKind(kind).map((id) => tile(id, open))),
      h('div', { class: 'nt-card nk-uall' }, h('b', null, t('菜谱总等级')), !LOOK_SHOWN && h('strong', null, String(sum)), progress(sum - next + TOGETHER.every, TOGETHER.every, 'is-green is-thin'), LOOK_SHOWN ? h('span', null, `${sum}/${next}`) : h('small', null, t`${next} 级时全部店收入 +${Math.round((have + TOGETHER.income) * 1000) / 10}%`)),
    ];
  }

  /** 本领: the next thing it learns and how many levels are still missing; behind the 「！」 the long list of all of them. */
  function nextSkill(id, level) {
    const next = ladder.next(id, level);
    return h('div', { class: 'nk-urow is-skill' + (next && next.level - level === 1 ? ' is-near' : '') }, next ? ladder.gem(next) : h('i', { class: 'nk-gem nt-g4' }, moreIcon('star')), h('b', null, next ? next.name : t('本领全开了')), next && h('span', null, t`还差 ${next.level - level} 级`), infoKey(t`${nameOf(id)}的本领`, () => ladder.list(id, level)));
  }
  const row = (icon, name, small, now, next, cls = '') => LOOK_SHOWN && next ? h('div', { class: 'nk-urow ' + cls }, h('i', { class: 'nk-urow__pic' }, icon), h('div', null, raise(name, now, next))) : h('div', { class: 'nk-urow ' + cls }, h('i', { class: 'nk-urow__pic' }, icon), h('div', null, h('b', null, name), small && h('small', null, small)), now && h('span', null, now), next && [h('i', { class: 'nt-then' }, glyph('next')), h('b', { class: 'nt-up' }, next)]);
  const KIND_ICON = { attack: 'delivery', aid: 'delivery', life: 'shop' };
  /** One dish. { back, open(id): another one, how(id): the window with how it is cooked, from(ingredient), lit: it has just gone up, level: as it was drawn before } */
  function one(id, { back, open, how, from, lit, again }) {
    const at = info(id), { kind } = DISH[id], brothers = ofKind(kind).filter(known), spot = brothers.indexOf(id), gain = rules.gainOf(id, at.level), nextColour = at.colour + 1, brings = BRINGS[kind](), many = rules.manyAhead(getSave(), id, data);
    const turn = (step) => open(brothers[(spot + step + brothers.length) % brothers.length]);
    const arrow = (step, name) => brothers.length > 1 && h('button', { class: `ns-turn tk-on ${step < 0 ? 'is-left' : 'is-right'}`, type: 'button', 'aria-label': name, onclick: () => turn(step) }, glyph(step < 0 ? 'back' : 'next'));
    const raise = (many) => {
      const worth = () => { const now = info(id), much = rules.gainOf(id, now.level); return [now.level, price(id, now.level), much.now, much.what]; }, was = worth(), res = many ? on.raiseMany(id) : on.raiseDish(id);
      if (!res?.ok) { sfx('error'); toast(res?.reason === 'coins' ? lacks('coins', at.coins - getSave().coins, t`还差 ${big(at.coins - getSave().coins)} 金币`) : t('食材卡不够，大客人会留下')); return; }
      sfx(res.colour === null ? 'star' : 'perfect');
      const now = worth();
      again({ ...res, news: ladder?.at(id, now[0]).filter(({ side }) => !side)[0] ?? null }, [[t('等级'), was[0], now[0]], [t('店里卖'), was[1], now[1]], [now[3], was[2], now[2]]]);
    };
    return h('div', { class: `ns-god nk-uone nt-g${at.colour}` + (lit ? ' is-shine' : '') },
      h('div', { class: 'ns-god__stage' }, h('i', { class: 'ns-god__rays' }), h('i', { class: 'ns-god__wave' }), plate(id, at.colour, 'is-large'), arrow(-1, t('上一道')), arrow(1, t('下一道')),
        h('button', { class: 'nt-btn nk-uhow tk-on', type: 'button', onclick: () => how(id) }, pic('kitchen', null), t('做法'))),
      h('div', { class: 'ns-god__sheet' },
        h('div', { class: 'ns-god__name' }, !LOOK_SHOWN && colourTag(at.colour), h('h2', null, nameOf(id)), !LOOK_SHOWN && h('span', { class: 'nt-tag nk-ukind is-' + kind }, KINDS.find((k) => k.id === kind).name)),
        h('div', { class: 'nk-usteps' }, h('b', null, String(at.level), h('small', null, `/${TOP}`)), h('span', { role: 'img', 'aria-label': t`${at.level} 级` }, COLOURS.map((_, i) => h('i', { class: `nt-g${i}` }, h('u', { style: { width: `${Math.min(100, Math.max(0, ((at.level - i * PER_COLOUR) / PER_COLOUR) * 100))}%` } }))))),
        h('div', { class: 'nt-in-win' },
          h('div', { class: 'nt-card nk-urows' },
            row(clay('coin'), t('店里卖'), null, price(id, at.level), !at.top && price(id, at.level + 1)),
            row(LANE_SHOWN ? kinTag(id) : clay(KIND_ICON[kind]), gain.what, gain.where, gain.now, !at.top && gain.next),
            LANE_SHOWN && rules.besideOf(id, at.level) && ((one) => row(clay('shop'), one.what, one.where, one.now, !at.top && one.next))(rules.besideOf(id, at.level)),
            ladder ? nextSkill(id, at.level) : nextColour < COLOURS.length ? row(colourTag(nextColour), brings[nextColour - 1], t`${nextColour * PER_COLOUR + 1} 级变${COLOURS[nextColour].name}色`, null, null, 'is-gift') : null),
          at.top ? h('p', { class: 'nt-none' }, t('已经到顶了')) : h('div', { class: 'nt-card nk-uneeds' }, at.needs.map(({ id: what, need, have }) => h('button', { class: 'tk-on', type: 'button', 'aria-label': `${ingredientName(data, what)} ${have}/${need}`, onclick: () => from(what) }, h('i', null, food(what)), h('div', null, h('small', null, ingredientName(data, what)), h('span', null, h('b', { class: have < need ? 'nt-no' : 'nt-up' }, big(have)), `/${big(need)}`)))))),
        h('div', { class: 'nt-foot' }, !at.top && [btn(LOOK_SHOWN && many.n > 1 ? [h('b', null, t`升到 ${at.level + many.n} 级`), h('span', { class: 'nt-cost' }, COIN(), h('b', null, big(many.price)))] : t('连升'), { cls: 'is-big nk-umany', name: t('连升'), go: () => raise(true), off: at.ready ? false : 'soft' }),
          main(at.turn ? t`升成${COLOURS[nextColour].name}色` : t('升级'), () => raise(false), { off: LOOK_SHOWN && !at.ready && 'soft', cost: h('span', { class: 'nt-cost' }, COIN(), h('b', { class: LOOK_SHOWN && getSave().coins < at.coins ? 'nt-no' : null }, big(at.coins))) })])),
      goBack(back, { label: t('返回') }));
  }
  /** A new colour: the dish on its new stand, and what that brought. */
  const turned = (id, colour, close) => win(null, close, h('div', { class: `ns-born nk-uborn nt-g${colour}` }, h('i', { class: 'ns-born__rays' }), plate(id, colour, 'is-large'), h('h2', null, nameOf(id)), h('span', { class: 'nk-uturn' }, colourTag(colour - 1), h('i', { class: 'nt-then' }, glyph('next')), colourTag(colour)),
    ladder ? ladder.at(id, colour * PER_COLOUR + 1).map((one) => h('p', { class: 'nk-uborn__new' + (one.side ? ' is-side' : '') }, ladder.gem(one), h('b', null, one.name), one.value && h('strong', null, one.value))) : h('p', { class: 'ns-one__gift' }, BRINGS[DISH[id].kind]()[colour - 1]), btn(t('好了'), { kind: 'red', cls: 'is-big', go: close })), { wide: 310 });
  const cheer = (el) => requestAnimationFrame(() => sparks(el, el.querySelector('.nk-uborn .nk-uplate') ?? el.querySelector('.nk-uone .nk-uplate'), ['#FFC832', '#FFF4DC', '#E85630'], 2));
  const about = () => [h('p', null, t('每道菜自己升级，最高 50 级，每 10 级换一个颜色。升级用它自己的食材卡和金币，食材卡只有大客人会留下。')), GROW_SHOWN && h('p', null, t('每换一个颜色，就学会一样新本领。点开一道菜，按「！」看它全部的本领。')),
    h('ul', null, (LANE_SHOWN ? [[t('攻击菜'), t('外卖里会打的菜：攻击力一直加。最高的 5 道菜，也加店的防御和信誉。')], [t('辅助菜'), t('学会了就有用，不用上场，一直加同菜系的伤害。')]] : [[t('战斗攻击'), t('外卖里会打的菜：攻击力一直加。最高的 5 道菜，也加店的防御和信誉。')], [t('战斗辅助'), t('帮外卖的菜：学会了就有用，不用上场。')], [t('生活·煮菜'), t('帮全部店：客人多等、小费、收入、经验。')]]).map(([name, text]) => h('li', null, h('b', null, name), h('span', null, text))))];
  return { list, one, turned, cheer, about, waiting, plate, kinds: KINDS.map(({ id }) => id) };
}
