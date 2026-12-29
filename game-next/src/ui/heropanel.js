// 头家: how he looks, his wok and his clothes at the top, and under them three tabs: 技能点 (the five attributes and the
// skills), 天赋 (what he was born with, step by step) and 背包 (bag.js). One tap on a line's button raises it; a tap on
// the line itself opens a window with the rest: what the next level brings and asks, the looks to put on. The rules
// are in game/hero.js and game/collection.js.
import { h, glyph, prefersLessMotion } from './dom.js';
import { page, top, coinPill, btn, main, win, heading, progress, pic, price, then, seg, cost as costTag, raised, changes, info as tellMore, tickMark } from './neat.js';
import { createBag } from './bag.js';
import { personPicture, me, big, clay, lacks } from './lifeparts.js';
import { attrIcon, pieceIcon, stockIcon } from './lifeicons.js';
import { skillIcon, shardIcon, bagIcon, moreIcon } from './skillicons.js';
import { radar } from './radar.js';
import { levelNumber } from '../game/growth.js';
import { stageOfLevel } from './venues.js';
import { TALENT_STEPS } from '../game/balance.js';
import { LOOKS } from '../game/powers.js';
import { MIGHT_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

/** A wok or a piece of clothing alone, on a transparent ground (256 x 256): any id of LOOKS. The clothes everybody has of their own, and the limited ones: the player in them. */
export const lookPicture = (id, who = null) => (id === 'singlet' && who ? personPicture(who) : LOOKS[id]?.from ? personPicture(who ?? me.who, id) : `assets/hero/${id}.webp`);
const percent = (part) => `${Math.round(part * 1000) / 10}%`;

export function createHeroPanel(ctx) {
  const { data, icons, on, plus, getSave, toast, sfx, dock, turnTo, leadBack } = ctx, bag = createBag(ctx);
  const { hero, collection } = plus, { ATTRS, ATTR_ORDER } = hero;
  const { LOOK_SLOTS, RARITY_NAMES, SKILLS, SKILL_ORDER, skillGrade, GEAR_NEEDS, BAG } = plus.powers;
  const SLOTS = Object.keys(LOOK_SLOTS);
  const { el, put } = page('np-hero' + (LOOK_SHOWN ? ' is-snug' : ''));
  const look = (id, cls = null) => h('img', { class: cls, src: lookPicture(id, hero.figureOf(getSave())), alt: '', draggable: 'false', decoding: 'sync' });
  const numberOf = (levelId) => { const { stageId, index } = stageOfLevel(data, levelId); return levelNumber(data, stageId, index); };

  // the window: { gear: slot } | { skill: id } | { thing: id } | { reset: true } | { born: slot, before }
  let over = null, asked = null, tab = 'points', chosen = null;
  const open = (next) => { over = next; sfx('tap'); render(); }, close = () => { over = null; render(); };
  // kept from one redraw to the next, so that the figure never blinks
  const MANY_ROWS = 8;
  const figure = h('img', { class: 'np-figure', alt: '', draggable: 'false', onclick: hop });
  function hop() {
    if (!prefersLessMotion()) figure.animate([{ transform: 'none' }, { transform: 'scale(1.06, .92)' }, { transform: 'translateY(-7%) scale(.97, 1.05)' }, { transform: 'scale(1.05, .94)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  }
  function pulse(selector) {
    if (!prefersLessMotion()) el.querySelector(selector)?.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 0.95 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
  }

  /* ------------------------------------------------------------ what is raised */
  const kindName = ({ rarity, step }) => (rarity ? t`${RARITY_NAMES[rarity]} ${step} 级` : t('原装'));
  function lacking(slot, { have, next }) {
    if (next.missing?.level) return t`头家要先到 ${next.missing.level} 级`;
    if (next.missing?.attr) return t`${ATTRS[next.missing.attr[0]].name}要先加到 ${next.missing.attr[1]} 点`;
    return t`还差 ${next.need - have} 片${LOOK_SLOTS[slot].piece}`;
  }
  function raiseGear(slot) {
    const before = hero.gearState(getSave(), slot);
    if (!before.next.ready) { sfx('error'); toast(lacking(slot, before)); return; }
    const res = on.raiseGear(slot);
    if (!res.ok) { sfx('error'); return; }
    if (res.newLook) { over = { born: slot, before }; sfx('win'); render(); return; }
    sfx('buy');
    pulse(`[data-line="${slot}"] .np-pic`);
    const after = hero.gearState(getSave(), slot);
    raised(el, { icon: look(hero.wornLook(getSave(), slot) ?? after.look), title: t('升级成功'), rows: [[t('等级'), before.level, after.level], ...gives(before.gives, after.gives).map(([name, now, next]) => [name, now, next])] });
  }
  function raiseTalent() {
    // 「煮快 4%」: what it is and how much, apart
    const words = (line) => line.replace(/\s*[+\d.%]+\s*$/, ''), number = (line) => line.slice(words(line).length).trim(), was = hero.talentState(getSave()), res = on.raiseTalent();
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? lacks('coins', res.missing, t`金币不够，还差 ${big(res.missing)}`) : res.reason === 'hero' ? t`头家 ${res.need} 级才能强化` : t('天赋已经满级')); return; }
    sfx('buy');
    pulse('.np-talent .is-now');
    const now = hero.talentState(getSave());
    raised(el, { icon: moreIcon('star'), title: now.name, rows: [[t('等级'), was.level, now.level], [words(now.line), number(was.line), number(now.line)]] });
  }
  function raiseSkill(id) {
    const was = collection.skillInfo(getSave(), id), res = on.upgradeSkill(id);
    if (!res?.ok) { sfx('error'); return; }
    sfx('star');
    pulse('.np-win__pic');
    const now = collection.skillInfo(getSave(), id), { gain } = SKILLS[id], turned = skillGrade(now.level) !== skillGrade(was.level);
    raised(el, { icon: h('i', { class: `np-skillbig nt-g${skillGrade(now.level)}` }, skillIcon(id)), title: turned ? t`${SKILLS[id].name}变成${plus.dishup.COLOURS[skillGrade(now.level)].name}色` : SKILLS[id].name, more: turned && was.nextTurn?.say, rows: [[t('等级'), was.level, now.level], [t('效果'), gain(was.value, was.level), gain(now.value, now.level)], !SKILLS[id].passive && [t('每关送'), was.uses, now.uses]] });
  }
  function give(id) {
    if (!on.train(id, 1).ok) { sfx('error'); return; }
    sfx('plop');
    pulse(`[data-attr="${id}"] .np-own`);
  }
  function auto() {
    const res = on.trainAll();
    if (!res.ok) { sfx('error'); return; }
    sfx('serve');
    for (const id of Object.keys(res.given)) pulse(`[data-attr="${id}"] .np-own`);
  }

  /* ------------------------------------------------------------- the page */
  // What the gear gives now and one level on, as [name, now, then]: the first two, there is no room for more.
  function gives(now, next) {
    if (now.income || next?.income) return [[t('收入'), `+${percent(now.income)}`, next && `+${percent(next.income)}`, now.income !== next?.income]];
    return ATTR_ORDER.filter((id) => now.points[id] || next?.points[id]).map((id) => [ATTRS[id].name, `+${now.points[id] ?? 0}`, next && `+${next.points[id] ?? 0}`, (now.points[id] ?? 0) !== (next?.points[id] ?? 0)]);
  }
  const giveLine = ([name, now, next, more]) => LOOK_SHOWN ? h('p', { class: 'nt-raise' }, h('span', null, name), more && next ? then(now, next) : h('b', { class: 'nt-was is-same' }, now)) : h('span', null, name + ' ', more && next ? then(now, next) : h('b', { class: 'nt-up' }, now));
  const line = (id, picture, name, note, text, extra, button, tap) => h('div', { class: 'np-line tk-on', 'data-line': id, role: 'button', 'aria-label': name, onclick: (event) => { if (!event.target.closest('button')) tap(); } },
    h('i', { class: 'np-pic' }, picture), h('div', { class: 'np-line__text' }, h('b', null, name, h('small', null, note)), text, extra), button);

  function gearLine(save, slot) {
    const state = hero.gearState(save, slot), { next, have, look: worn } = state, lines = gives(state.gives, next?.gives), name = slot === 'wok' ? t('镬') : t('衣服');
    return line(slot, look(hero.wornLook(save, slot) ?? worn), name, kindName(state), giveLine(lines.find((one) => one[3]) ?? lines[0]),
      next && h('div', { class: 'np-have' }, h('i', null, pieceIcon(slot)), progress(have, next.need, 'is-thin ' + (have >= next.need ? 'is-green' : '')), h('small', null, `${have}/${next.need}`)),
      next ? btn(t('升级'), { go: () => raiseGear(slot), off: !next.ready && 'soft', dot: next.ready && t`${name}可以升级` }) : h('span', { class: 'nt-tag is-green' }, t('满级')), () => open({ gear: slot }));
  }
  // The look of a game: what he wears as pictures with its key below; what it gives is in its window.
  function gearCard(save, slot) {
    const state = hero.gearState(save, slot), { next, look: worn, rarity } = state, name = slot === 'wok' ? t('镬') : t('衣服');
    return h('div', { class: 'np-worn', 'data-line': slot }, h('b', null, name),
      h('button', { class: `np-pic tk-on np-r${rarity}`, type: 'button', 'aria-label': `${name} ${kindName(state)}`, onclick: () => open({ gear: slot }) }, look(hero.wornLook(save, slot) ?? worn), rarity > 0 && h('b', { class: 'nt-lv' + (state.step ? '' : ' is-word') }, state.step ? String(state.step) : RARITY_NAMES[rarity])),
      next ? h('button', { class: 'nt-btn is-tall tk-on ' + (next.ready ? 'is-gold' : 'is-off'), type: 'button', onclick: () => raiseGear(slot) }, h('b', null, t('升级')), h('span', null, pieceIcon(slot), String(next.need)), next.ready && h('i', { class: 'nt-dot', role: 'img', 'aria-label': t`${name}可以升级` })) : h('b', { class: 'nk-full' }, t('满级')));
  }
  /** The five attributes as a figure with five corners (radar.js): what sticks out is what he is strong in. A tap on a corner says what it does. */
  function pentagon(save, all, free) {
    const say = (id) => { sfx('tap'); toast(ATTRS[id].line(all[id].effect)); };
    return h('div', { class: 'np-web' + (free > 0 ? ' is-free' : '') },
      radar(ATTR_ORDER.map((id) => ({ id, icon: attrIcon(id), name: ATTRS[id].name, value: all[id].own + all[id].gear, tap: () => say(id), add: free > 0 ? !all[id].max && (() => give(id)) : null })),
        { full: hero.ATTR_MAX, key: 'hero', addName: (name) => t`${name}加 1 点`, fullWord: t('满') }),
      free > 0 ? h('b', { class: 'np-points', role: 'img', 'aria-label': t`还有 ${free} 点` }, String(free)) : hero.resetPrice(save) > 0 && h('button', { class: 'np-again tk-on', type: 'button', 'aria-label': t('重新加点'), onclick: () => open({ reset: true }) }, moreIcon('again')));
  }
  // 天赋: its five steps, the one that comes next with its price.
  function talentPage(save) {
    const talent = hero.talentState(save);
    if (!talent) return null;
    return h('div', { class: 'nt-card np-talent' }, LOOK_SHOWN ? heading(talent.name) : h('header', null, h('i', null, glyph('star')), h('b', null, talent.name)),
      h('ol', { class: 'nt-rows' }, Array.from({ length: talent.max }, (_, i) => {
        const level = i + 1, step = TALENT_STEPS[i], ready = step && save && hero.heroLevel(save).level >= step.hero;
        return h('li', { class: level === talent.level ? 'is-now' : level < talent.level ? 'is-past' : '' }, h('b', null, t`${level} 级`), h('span', { class: 'nt-text' }, hero.talentLine(talent.id, level)),
          level < talent.level ? tickMark() : level === talent.level ? h('span', { class: 'nt-tag is-green' }, t('现在'))
            : level === talent.level + 1 && ready ? price(step.cost, save.coins, raiseTalent, t`强化天赋，${step.cost} 金币`) : h('small', null, !ready && glyph('lock'), ready ? null : t`头家 ${step.hero} 级`));
      })));
  }
  function person(save) {
    const { level, into, need } = hero.heroLevel(save), src = personPicture(hero.figureOf(save), hero.wornLook(save, 'outfit'));
    if (figure.getAttribute('src') !== src) figure.src = src;
    return h('div', { class: 'nt-card np-person' },
      h('i', { class: 'np-podium' }, clay('podium')), figure,
      h('div', { class: 'np-name' }, h('b', { class: 'np-level' }, String(level)), h('h2', null, hero.character(save).name), progress(need === null ? 1 : into, need ?? 1, 'is-blue'), h('small', null, need === null ? t('满级') : `${into}/${need}`)),
      h('div', { class: 'np-lines' }, SLOTS.map((slot) => (LOOK_SHOWN ? gearCard : gearLine)(save, slot))));
  }
  function attrLine(save, id, all, free) {
    const { own, gear, max, effect } = all[id];
    return h('div', { 'data-attr': id }, h('i', { class: 'np-attr' }, attrIcon(id)), h('b', { class: 'np-attr__name' }, ATTRS[id].name),
      h('span', { class: 'np-attr__does' }, ATTRS[id].line(effect).split('，')[0]),
      h('b', { class: 'np-own' }, String(own)), h('span', { class: 'np-gear' }, gear > 0 && `+${gear}`),
      free > 0 && (max ? h('span', { class: 'np-full' }, t('满')) : h('button', { class: 'np-add tk-on', type: 'button', 'aria-label': t`${ATTRS[id].name}加 1 点`, onclick: () => give(id) })));
  }
  function skillTile(save, id) {
    if (!collection.openSkills(save, data).includes(id)) return h('div', { class: 'np-skill is-shut' }, h('i', null, skillIcon(id)), h('b', null, SKILLS[id].short), h('small', null, glyph('lock'), numberOf(SKILLS[id].from)));
    const { level, ready } = collection.skillInfo(save, id);
    return h('button', { class: `nt-card np-skill nt-g${skillGrade(level)} tk-on`, type: 'button', 'aria-label': t`${SKILLS[id].name}，${level} 级`, onclick: () => open({ skill: id }) }, h('i', null, skillIcon(id)), h('b', null, SKILLS[id].short), h('small', null, LOOK_SHOWN ? String(level) : t`${level} 级`), ready && h('em', { role: 'img', 'aria-label': t('可以升级') }, glyph('up')));
  }

  // Behind the 「！」: how the points work, and what everything comes to.
  function about() {
    const save = getSave(), all = hero.attributes(save, data), { heat } = hero.allEffects(save, data), income = hero.incomeShare(save);
    return [
      h('ul', null, ATTR_ORDER.map((id) => h('li', null, h('i', { class: 'nt-i' }, attrIcon(id)), h('b', null, ATTRS[id].name), h('span', null, ATTRS[id].line(all[id].effect)))),
        income > 0 && h('li', null, pic('coin'), h('b', null, t('金币收入')), h('span', null, `+${percent(income)}`)), heat > 0 && h('li', null, h('i', { class: 'nt-i' }, glyph('flame')), h('b', null, t('镬气涨快')), h('span', null, `+${percent(heat)}`))),
      h('p', null, t`每升一级得 ${hero.POINTS_PER_LEVEL} 点，过了 ${hero.DOUBLE_FROM} 点效果加倍。`),
      h('p', null, t`镬、时装、店里的装饰和看店的员工也会加，每样最多 ${hero.GEAR_MAX} 点；一样属性 ${hero.ATTR_MAX} 点就满。`)];
  }

  /* ------------------------------------------------------------ the windows */
  const need = (ok, picture, text) => h('li', { class: ok ? 'is-done' : '' }, h('i', { class: 'nt-i' }, picture), h('span', null, text), glyph(ok ? 'check' : 'cross'));
  const wayToDraw = (kind) => (collection.bagOpen(getSave(), data) ? btn(t('去抽'), { icon: 'cards', go: () => { const from = over.gear ? { slot: over.gear } : { skill: over.skill }; turnTo('draw', { kind }); if (LOOK_SHOWN) leadBack('hero', from); } }) : h('small', null, t`第 ${numberOf(BAG.from)} 关开抽卡`));
  const windowOf = (title, picture, note, inside, foot, about) => (LOOK_SHOWN ? win(title, close, [h('div', { class: 'np-win' }, h('i', { class: 'np-win__pic' }, picture), note), inside], { foot, about, cls: 'np-titled' })
    : win(title, close, [h('div', { class: 'np-win' }, h('i', { class: 'np-win__pic' }, picture), h('div', null, h('h2', null, title, about && tellMore(title, about)), note)), inside], { foot, cls: 'np-window' }));

  function gearWindow(slot) {
    const save = getSave(), state = hero.gearState(save, slot), { next, have, rarity } = state, worn = hero.wornLook(save, slot), asks = next && GEAR_NEEDS[next.level], { attr } = LOOK_SLOTS[slot];
    return windowOf(LOOKS[worn].name, look(worn), h('span', { class: `nt-tag np-r${rarity}` }, kindName(state)), [
      LOOK_SHOWN ? h('div', { class: 'nt-card nt-raises' }, gives(state.gives, next?.gives).map(giveLine)) : h('div', { class: 'np-goods' }, gives(state.gives, next?.gives).map(([name, now, more, up]) => h('div', { class: 'nt-card' }, h('small', null, name), h('span', null, up && more ? then(now, more) : h('b', { class: 'nt-up' }, now))))),
      next && h('div', { class: 'nt-card np-ask' }, h('i', { class: 'nt-i' }, pieceIcon(slot)), h('div', null, progress(have, next.need, 'is-thin ' + (have >= next.need ? 'is-green' : '')), h('small', null, `${LOOK_SLOTS[slot].piece} ${have}/${next.need}`)), have < next.need && (state.level < plus.powers.GEAR_FOUND.upTo ? btn(t('去闯关拿'), { go: () => { close(); on.toMap(); } }) : wayToDraw('bag'))),
      asks && h('ul', { class: 'np-needs' }, asks.level && need(!next.missing?.level, clay('hat'), t`头家 ${asks.level} 级`), asks.points && need(!next.missing?.attr, attrIcon(attr), t`自己的${ATTRS[attr].name} ${asks.points} 点`)),
      heading(slot === 'wok' ? t('换一口镬') : t('换一套衣服'), !LOOK_SHOWN && h('span', null, t('只换样子'))),
      h('div', { class: 'np-looks' }, Object.keys(LOOKS).filter((id) => LOOKS[id].slot === slot && (!LOOKS[id].from || hero.ownsLook(save, id))).map((id) => {
        const own = hero.ownsLook(save, id);
        return h(own ? 'button' : 'div', { class: `np-look np-r${LOOKS[id].rarity} tk-on` + (id === worn ? ' is-on' : own ? '' : ' is-shut'), ...(own ? { type: 'button', 'aria-pressed': String(id === worn), onclick: () => putOn(id) } : {}) },
          h('i', null, look(id), !own && h('em', null, glyph('lock'))), h('b', null, LOOKS[id].name), h('small', null, own ? (slot === 'wok' && LOOK_SHOWN ? (id === worn ? t('在用') : t('换这口')) : id === worn ? t('穿着') : t('换上')) : t`${RARITY_NAMES[LOOKS[id].rarity]}才有`));
      })),
    ], next && btn(next.rarity > rarity && rarity ? t`升到「${RARITY_NAMES[next.rarity]}」` : t('升级'), { kind: 'red', cls: 'is-big np-wide', go: () => raiseGear(slot), off: !next.ready && 'soft' }));
  }
  function putOn(id) {
    if (hero.wornLook(getSave(), LOOKS[id].slot) === id || !on.wear(id).ok) return;
    sfx('happy');
    if (LOOKS[id].slot === 'outfit') hop();
  }
  const hold = (id) => plus.staff.stockOf(getSave(), id);
  function skillWindow(id) {
    const info = collection.skillInfo(getSave(), id), skill = SKILLS[id];
    return windowOf(skill.name, h('i', { class: `np-skillbig nt-g${skillGrade(info.level)}` }, skillIcon(id)), h('span', { class: 'nt-tag' }, t`${info.level} 级`), [
      !LOOK_SHOWN && h('p', { class: 'np-say' }, skill.line(info.value)),
      LOOK_SHOWN ? h('div', { class: 'nt-card nt-raises' }, [
        ...(info.need === null ? [[t('效果'), skill.gain(info.value, info.level)]] : changes(skill.gain(info.value, info.level), skill.gain(info.next, info.level + 1)).map(([a, b]) => [t('效果'), a, b, true])),
        !skill.passive && [t('每关送'), t`${info.uses} 次`, t`${info.nextUses} 次`, info.nextUses > info.uses],
        ...(MIGHT_SHOWN ? [t('外卖攻击'), t('外卖信誉')].map((name) => [name, ...[0, 1].map((more) => `+${percent(plus.strength.stepGives('skill')[0][1] * (info.level + more))}`), info.need !== null]) : []),
      ].filter(Boolean).map(giveLine)) : h('div', { class: 'np-goods' }, h('div', { class: 'nt-card' }, h('small', null, t('效果')), h('span', null, info.need === null ? h('b', { class: 'nt-up' }, skill.gain(info.value, info.level)) : then(skill.gain(info.value, info.level), skill.gain(info.next, info.level + 1)))),
        !skill.passive && h('div', { class: 'nt-card' }, h('small', null, t('每关送')), h('span', null, info.nextUses > info.uses ? then(t`${info.uses} 次`, t`${info.nextUses} 次`) : h('b', null, t`${info.uses} 次`))),
        // every level of every skill helps in 外卖 as well (game/strength.js)
        MIGHT_SHOWN && h('div', { class: 'nt-card' }, h('small', null, t('外卖攻击、信誉')), h('b', { class: 'nt-up' }, `+${percent(plus.strength.stepGives('skill')[0][1] * info.level)}`))),
      LOOK_SHOWN && info.need === null && h('p', { class: 'np-say' }, t('已经满级')),
      info.nextTurn && h('div', { class: 'nt-card np-turn' }, h('i', { class: `np-dot nt-g${skillGrade(info.nextTurn.at)}` }), h('b', null, t`${info.nextTurn.at} 级`), h('span', null, info.nextTurn.say), h('span', { class: 'np-scroll' + (hold('scroll') >= info.nextTurn.scrolls ? ' is-full' : ''), role: 'img', 'aria-label': t`技能卷轴：要 ${info.nextTurn.scrolls}，有 ${hold('scroll')}` }, stockIcon('scroll'), `${big(hold('scroll'))}/${info.nextTurn.scrolls}`)),
      info.need !== null && h('div', { class: 'nt-card np-ask' }, h('i', { class: 'nt-i' }, shardIcon(id)), h('div', null, progress(info.shards, info.need, 'is-thin ' + (info.shards >= info.need ? 'is-green' : '')), h('small', null, `${t('技能碎片')} ${info.shards}/${info.need}`)), info.shards < info.need && wayToDraw('skill')),
    ], info.need !== null && btn([t('升级'), info.coins > 0 && costTag('coin', big(info.coins))], { kind: 'red', cls: 'is-big np-wide', go: () => (info.ready ? raiseSkill(id) : (sfx('error'), toast(info.shards < info.need ? t`还差 ${info.need - info.shards} 片技能碎片` : info.scrolls && info.scrolls.have < info.scrolls.need ? lacks('scroll', info.scrolls.need - info.scrolls.have, t`还差 ${info.scrolls.need - info.scrolls.have} 张技能卷轴`) : lacks('coins', info.coins - getSave().coins, t`金币不够，还差 ${big(info.coins - getSave().coins)}`)))), off: !info.ready && 'soft' }), LOOK_SHOWN && (() => h('p', null, skill.line(info.value))));
  }
  function resetWindow() {
    const save = getSave(), cost = hero.resetPrice(save), back = () => {
      if (save.coins < cost) { sfx('error'); toast(lacks('coins', cost - save.coins, t`还差 ${cost - save.coins} 金币`)); return; }
      over = null;
      if (!on.retrain().ok) { sfx('error'); return; }
      sfx('buy');
      toast(t`${hero.freePoints(getSave())} 点都拿回来了，重新加吧`);
    };
    return win(t('重新加点'), close, h('p', { class: 'np-say' }, t('加过的点全部拿回来，再加一次。')), { foot: LOOK_SHOWN ? main(t('重新加点'), back, { cost: costTag('coin', big(cost)), off: save.coins < cost && 'soft' }) : btn(big(cost), { kind: 'gold', icon: 'coin', cls: 'is-big np-wide', go: back, off: save.coins < cost && 'soft' }), wide: 280 });
  }
  /** The gear has become a new kind. */
  function bornWindow(slot, before) {
    const after = hero.gearState(getSave(), slot);
    return win(null, close, h('div', { class: `ns-born np-r${after.rarity}` }, h('i', { class: 'ns-born__rays' }), h('i', { class: 'np-new' }, slot === 'outfit' ? h('img', { src: personPicture(hero.figureOf(getSave()), after.look), alt: '' }) : look(after.look)),
      h('h2', null, LOOKS[after.look].name), h('span', { class: `nt-tag np-r${after.rarity}` }, RARITY_NAMES[after.rarity]), h('div', { class: LOOK_SHOWN ? 'nt-card nt-raises' : null }, gives(before.gives, after.gives).map(giveLine)), btn(t('好了'), { kind: 'red', cls: 'is-big', go: close })), { wide: 280 });
  }

  /* ---------------------------------------------------------------- drawing */
  function pointsPage(save, skills) {
    const free = hero.freePoints(save), all = hero.attributes(save, data);
    return [
      LOOK_SHOWN ? pentagon(save, all, free) : [heading(t('能力'), free > 0 ? h('span', null, t('还有 '), h('b', { class: 'np-free' }, String(free)), t(' 点')) : hero.resetPrice(save) > 0 && h('button', { class: 'np-reset tk-on', type: 'button', onclick: () => open({ reset: true }) }, t('重新加点'))),
      h('div', { class: 'nt-card nt-rows np-attrs' }, ATTR_ORDER.map((id) => attrLine(save, id, all, free)))],
      skills.length > 0 && [!LOOK_SHOWN && heading(t('技能')), h('div', { class: 'np-skills' }, SKILL_ORDER.map((id) => skillTile(save, id)))]];
  }
  function upgradeAll() {
    const done = on.upgradeAll();
    if (!done?.length) { sfx('error'); return; }
    sfx('perfect');
    if (!LOOK_SHOWN) { toast(t`${done.length} 个技能升级了`); return; }
    raised(el, { icon: clay('scroll'), title: t('升级成功'), most: MANY_ROWS, rows: done.map(({ id, from, to }) => [[skillIcon(id), SKILLS[id].name], from, to]) });
  }
  const askAll = () => { const cost = collection.upgradeAllCost(getSave(), data); return cost > getSave().coins / 3 && LOOK_SHOWN ? open({ all: cost }) : upgradeAll(); };
  const allWindow = (cost) => win(t('一键升级'), close, h('p', { class: 'np-say' }, t('把能升的技能一次升完')), { foot: main(t('升级'), () => { over = null; upgradeAll(); render(); }, { cost: costTag('coin', big(cost)) }), wide: 280 });
  const windowNow = () => (over.all ? allWindow(over.all) : over.gear ? gearWindow(over.gear) : over.skill ? skillWindow(over.skill) : over.thing ? bag.thingWindow(getSave(), over.thing, close) : over.reset ? resetWindow() : bornWindow(over.born, over.before));
  function render(params = null) {
    if (params && params !== asked) {
      asked = params;
      tab = ['talent', 'bag'].includes(params.tab) ? params.tab : 'points';
      over = LOOK_SLOTS[params.slot] ? { gear: params.slot } : SKILLS[params.skill] ? { skill: params.skill } : null;
    }
    const save = getSave(), skills = collection.openSkills(save, data), ready = skills.some((id) => collection.skillInfo(save, id).ready), free = hero.freePoints(save) > 0, bagOpen = collection.bagOpen(save, data);
    if (tab === 'bag' && !bagOpen) tab = 'points';
    put([
      top(t('头家'), { about, right: coinPill(save) }),
      h('div', { class: 'nt-body np-body' }, person(save),
        seg([{ id: 'points', name: t('技能点'), dot: free || ready }, { id: 'talent', name: t('天赋'), dot: hero.talentReady(save) }, bagOpen && { id: 'bag', name: t('背包') }].filter(Boolean), tab, (id) => { tab = id; sfx('tap'); render(); }),
        tab === 'bag' ? bag.grid(save, (id) => open({ thing: id })) : tab === 'talent' ? talentPage(save) : pointsPage(save, skills)),
      tab === 'points' && (free ? h('div', { class: 'nt-foot' }, main(t('自动加点'), auto)) : ready && h('div', { class: 'nt-foot' }, main(t('一键升级'), askAll, { cost: h('span', { class: 'nt-cost' }, h('i', null, clay('coin')), h('b', null, big(collection.upgradeAllCost(getSave(), data)))) }))),
    ], dock('hero'), over && windowNow());
    icons.release?.();
  }
  return { hero: { el, render, closed() { over = null; asked = null; tab = 'points'; } } };
}
