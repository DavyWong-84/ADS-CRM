// 外卖守店 2.0, the lobby: the parts of it that differ from 1.0 (guard.js). Which attacks go along, the families and what the aid
// dishes add to them, the skills of the S 级员工, what is behind the 「！」. The numbers are in game/lane-data.js.
import { h, glyph } from './dom.js';
import { main, face, win, info, heading, tips, clauses, plus as empty } from './neat.js';
import { moreIcon } from './skillicons.js';
import { keyed } from './feats.js';
import { radar } from './radar.js';
import { kinSign } from './lane.js';
import { LANE, KINS, FEAR, AIDS, KIN, PLATES, HERO, CARDS, EVOLUTIONS, RUNGS } from '../game/lane-data.js';
import { t } from '../lang/lang.js';

const percent = (share) => `${Math.round(share * 1000) / 10}%`;
export const kinPic = (kin) => h('i', { class: 'gd-kin', style: { '--c': KINS[kin].hex }, role: 'img', 'aria-label': KINS[kin].name }, kinSign(kin));
/** 「伤害 +80%」: the lines of a card, one after the other. */
const lines = (say) => say.map(([what, much]) => h('span', { class: 'gd-says' }, what, ' ', h('b', { class: 'nt-up' }, much)));

/** @param {object} it  what guard.js has: { data, rules, tables, on, sfx, toast, window_, redo, act, dishPic, lvTag, colourClass, kindPic, told, skillText, whereOf, levelOf } */
export function createLaneLobby({ data, rules, tables, on, sfx, toast, window_, redo, act, dishPic, lvTag, colourClass, kindPic, told, skillText, whereOf, levelOf }) {
  const { GUARD, SKILLS, FORCE, RAGE, rageOf } = tables, STRIKES = Object.keys(PLATES).filter((id) => id !== HERO);
  let looked = null;
  /** The places of the row: those that go along, then the ones he learns next. [{ id, known }] */
  const places = (save) => { const now = rules.laneMenu(save, data).filter((id) => id !== HERO), known = rules.strikers(save, data); return [...now.map((id) => ({ id, known: true })), ...STRIKES.filter((id) => !known.includes(id)).map((id) => ({ id, known: false }))].slice(0, LANE.take); };
  const row = (save, n) => { const fits = tables.weakAt(n).map((word) => FEAR[word]); return h('div', { class: 'gd-menu is-lane' }, places(save).map(({ id, known }, i) => h('button', { class: 'gd-dish tk-on' + (known ? colourClass(id) : ' is-far'), type: 'button', 'aria-label': PLATES[id].name, onclick: () => { looked = null; window_('dish', { at: i }); } }, h('i', { class: 'gd-dish__pic' }, dishPic(id)), kinPic(PLATES[id].kin), h('b', null, PLATES[id].name), known && lvTag(id), fits.includes(PLATES[id].kin) && h('u', { role: 'img', 'aria-label': t('适合这一关') }, moreIcon('star'))))); };
  /** Two of the S 级员工 with their skills, and the way to the families. */
  function skills(save, n) {
    const taken = rules.takenSkills(save, n), any = rules.skillsOf(save).length > 0, open = rules.takesNow(save);
    return h('div', { class: 'gd-skills is-lane' }, [0, 1].map((i) => (i >= open ? h('span', { class: 'nt-card is-shut' }, h('i', null, glyph('lock')), h('small', null, t`打赢第 ${GUARD.slots[i]} 关`)) : h('button', { class: 'nt-card tk-on', type: 'button', disabled: !any, onclick: () => window_('skills') }, taken[i] ? [face(taken[i].one, { size: 36 }), h('span', null, h('b', null, SKILLS[taken[i].id].name))] : [empty(36), h('small', null, t('S 级员工'))]))),
      h('button', { class: 'nt-card tk-on is-kins', type: 'button', onclick: () => window_('kins') }, h('i', { class: 'gd-kins3' }, ['fire', 'ice', 'bolt'].map(kinPic)), h('span', null, h('b', null, t('菜系')))));
  }

  /** What is behind the 「！」 of an attack: how it strikes, its family, all its cards and what it can become. */
  function about(id, level) {
    const d = PLATES[id], at = RUNGS.filter(([, what]) => what === 'card').map(([lv]) => lv), late = rules.strikeUp({ kit: { dishes: { [id]: 1 } } }, id).shut, opens = (card) => { const i = late.indexOf(card.id); return i >= 0 && at[i] > level ? at[i] : 0; };
    return [told(dishPic(id), d.name, d.does, t`打 ${d.far} 米，距离固定`), told(kinPic(d.kin), t`${KINS[d.kin].name}系`, t('同菜系的辅助菜，学会就加它的伤害')),
      h('h4', { class: 'gd-about__head' }, t('三选一的卡')),
      ...CARDS[id].map((card) => h('p', { class: 'gd-about__card' + (opens(card) ? ' is-shut' : '') }, h('b', null, card.name), lines(card.say), opens(card) > 0 && h('small', null, t`升到 ${opens(card)} 级才会出现`))),
      h('h4', { class: 'gd-about__head' }, t('进化的金色强化')), ...EVOLUTIONS[id].gold.map((gift) => h('p', { class: 'gd-about__card is-gold' }, h('b', null, gift.name), lines(gift.say)))];
  }
  /** One attack in pictures: what it is and what it is strong in. */
  function seen(save, id, below = null) {
    const d = PLATES[id], corner = (key, name, value, text = null) => ({ id: key, icon: moreIcon(key), name, value, text }), hit = rules.strikeHit(save, data, id) * d.hit, [one, many, hold] = d.strong;
    return h('div', { class: 'gd-seen is-lane' + (below ? ' has-shelf' : '') },
      h('header', null, h('i', { class: 'gd-seen__pic' + colourClass(id) }, dishPic(id), lvTag(id)), h('div', null, h('b', null, d.name, info(d.name, () => about(id, levelOf(id)))), h('span', null, kinPic(d.kin), h('em', null, KINS[d.kin].name)))),
      below ?? radar([corner('hit', t('攻击'), d.hit / 180, Math.round(hit)), corner('fast', t('攻速'), 2 / d.every, d.every), corner('far', t('距离'), d.far / 130, d.far), corner('slow', t('控制'), hold / 5), corner('many', t('打一群'), many / 5), corner('one', t('打一只'), one / 5)], { full: 1, bend: 0.8, key: 'dish' }));
  }
  const WINDOWS = {
    /** The attacks that go along; where he has learned more than there are places, 「+」 on one opens them all. */
    dish(save, n, { at, pick }) {
      const list = places(save), here = list[at] ?? list[0], known = rules.strikers(save, data), more = known.length > LANE.take, now = (pick && looked) || here.id, can = known.includes(now);
      const turn = (i, to) => { sfx('tap'); looked = null; window_('dish', { at: i, pick: to }); };
      const shelf = pick && h('div', { class: 'gd-shelf gd-spec__more' }, STRIKES.map((id) => h('button', { class: 'tk-on' + (id === now ? ' is-on' : '') + (known.includes(id) ? '' : ' is-far'), type: 'button', 'aria-label': PLATES[id].name, onclick: () => { looked = id; sfx('tap'); redo(); } }, h('i', null, dishPic(id)), kinPic(PLATES[id].kin))));
      return win(t('攻击菜'), () => window_(null), [seen(save, now, shelf || null),
        h('div', { class: 'gd-places is-lane' }, list.map(({ id, known: own }, i) => h('div', { class: (i === at ? 'is-on' : '') + (own ? '' : ' is-far') }, h('button', { class: 'tk-on', type: 'button', 'aria-label': PLATES[id].name, onclick: () => turn(i, false) }, h('i', null, dishPic(id)), h('b', null, PLATES[id].name)), own && more && h('button', { class: 'gd-places__add tk-on' + (i === at && pick ? ' is-on' : ''), type: 'button', 'aria-label': t('换一道菜'), onclick: () => turn(i, !(i === at && pick)) }, '+')))),
      ], { low: true, cls: 'gd-window is-dish', foot: pick ? main(can ? (now === here.id ? t('就用这道') : t('换上')) : t`在「${whereOf(now)}」学会`, () => { if (now !== here.id) act(on.guardStrike(now, here.id)); looked = null; window_('dish', { at, pick: false }); }, { off: !can }) : main(can ? t('好了') : t`在「${whereOf(now)}」学会`, () => window_(null), { off: !can }) });
    },
    /** 飞饼, the attack of the 头家 himself. */
    chief: (save) => win(t('头家的飞饼'), () => window_(null), [seen(save, HERO)], { low: true, foot: main(t('好了'), () => window_(null)), cls: 'gd-window is-dish is-chief' }),
    /** Two of those of S and higher go along; a tap on one of them in the fight sets off the skill. */
    skills(save, n) {
      const taken = rules.takenSkills(save, n).map(({ id }) => id), all = rules.skillsOf(save).sort((a, b) => taken.includes(b.id) - taken.includes(a.id) || b.grade - a.grade);
      return win(t`带 ${rules.takesNow(save)} 个员工技能`, () => window_(null), h('div', { class: 'gd-pickskill' }, all.map(({ id, one }) => h('button', { class: 'tk-on' + (taken.includes(id) ? ' is-on' : ''), type: 'button', 'aria-pressed': String(taken.includes(id)), onclick: () => { if (taken.includes(id)) { sfx('tap'); if (all.length > taken.length) toast(t('点别的人来换')); return; } const res = on.guardSkill(id, n); act(res, res.instead != null ? t`SS 级最多带 1 位，换下「${SKILLS[res.instead].name}」` : null); } }, face(one, { size: 58 }), kindPic(id), h('b', null, SKILLS[id].name)))),
        { low: true, cls: 'gd-window', about: () => all.map((who) => told(face(who.one, { size: 40 }), SKILLS[who.id].name, skillText(who))), foot: main(t('好了'), () => window_(null)) });
    },
    /** 菜系: a family a row: its attacks, the dishes that help with their level, what they add together. */
    kins(save) {
      const { kin, own, aids } = rules.kinOf(save, data), known = rules.strikers(save, data), all = Object.keys(KINS).filter((id) => Object.values(AIDS).includes(id));
      return win(t('菜系'), () => window_(null), h('div', { class: 'gd-kinlist' }, all.map((id) => { const helps = Object.keys(AIDS).filter((dish) => AIDS[dish] === id), hits = [HERO, ...STRIKES].filter((dish) => PLATES[dish].kin === id), have = (dish) => aids.find((one) => one.id === dish), share = (kin[id] ?? 1) - 1;
        return h('div', { class: share > 0 ? '' : 'is-none' }, h('span', { class: 'gd-kinlist__name' }, kinPic(id), h('b', null, KINS[id].name)), h('span', { class: 'gd-kinlist__hits' }, hits.map((dish) => h('i', { class: dish === HERO || known.includes(dish) ? '' : 'is-far' }, dishPic(dish)))),
          h('span', { class: 'gd-kinlist__helps' }, helps.map((dish) => h('i', { class: have(dish) ? '' : 'is-far' }, dishPic(dish), have(dish) && h('u', null, String(have(dish).level))))), h('span', { class: 'gd-kinlist__sum' }, h('strong', null, `+${percent(share)}`), h('small', { class: own[id] ? 'is-on' : '' }, KINS[id].own))); })),
      { low: true, wide: 384, cls: 'gd-window is-kins', foot: main(t('好了'), () => window_(null)), about: () => tips([[t('辅助菜'), t('学会了就有用，不用上场，一直加同菜系的伤害')], [t('升级'), t`每升 1 级，伤害再加 ${percent(KIN.by)}`], [t('好处'), t`同菜系有 ${KIN.two} 道辅助菜升到蓝色，右边的好处就开`]].map(([word, text]) => [word, clauses(text, keyed)])) });
    },
  };
  /** At ease: one thing a row, and only what he meets by this stage. */
  const hints = (n) => tips([
    [t('点怪'), t`点哪只，就多飞一张小飞饼过去，那一圈多痛 ${percent(LANE.mark.aimed - 1)}`],
    [t('信誉'), t('怪到了门口会一直打店，信誉掉到 0 就输')],
    [t('星星'), t('信誉满着有 3 颗，剩一半 2 颗，守住 1 颗')],
    [t('卡片'), t('每升一级，三张选一张，专心加强一道菜最强')],
    [t('进化'), t`一道菜拿到 ${LANE.evolves[0]} 张卡就进化，${LANE.evolves[1]} 张再进化一次`],
    [t('金色'), t`进化时有 ${percent(LANE.gold)} 机会停在金色，金色的最强`],
    [t('多打'), t('「+1」的卡会扣一点攻击，单体和雷的辅助菜升到蓝色就不扣')],
    [t('距离'), t('每道菜打多远是固定的，点右边的圆圈就看得到')],
    [t('菜系'), t('辅助菜学会了就有用，一直加同菜系的伤害')],
    [t('技能'), t('S 级员工站在头家两边，发亮时点他')],
    [t('变强'), t('员工、菜、建筑、技能，都会加攻击力、防御力和信誉')],
    [t('受伤'), t`怪攻击 − 防御力，再减掉减伤；每下最少掉 ${percent(FORCE.least)}`],
    [t('暴击'), t('黄色大字，是平时的 1.5 倍')],
    n > 10 && [t('弱点'), t`有些怪怕一个菜系，用它怕的打，多痛 ${percent(tables.WEAK.foe - 1)}，大 boss 痛 ${tables.WEAK.big} 倍`],
    n >= 5 && [t('打断'), t('boss 头上出现圈圈，马上点它 3 下')],
    [t('再试'), t`同一关每输一场，攻击 +${percent(RAGE.by)}，最高 ${percent(rageOf(99, 0))}，两张会员卡 ${percent(rageOf(99, 2))}`],
  ].filter(Boolean).map(([word, text]) => [word, clauses(text, keyed)]));
  /** What stands under the picture as long as it is not open. */
  const needs = (save, need) => { const known = rules.strikers(save, data); return h('div', { class: 'gd-menu is-lane' }, [...known, ...STRIKES.filter((id) => !known.includes(id))].slice(0, need).map((id) => h('span', { class: 'gd-dish' + (known.includes(id) ? '' : ' is-far') }, h('i', { class: 'gd-dish__pic' }, dishPic(id)), kinPic(PLATES[id].kin), h('b', null, PLATES[id].name), h('small', null, known.includes(id) ? t('学会了') : whereOf(id))))); };
  return { row, skills, hints, needs, WINDOWS, title: () => heading(t('上场的菜')) };
}
