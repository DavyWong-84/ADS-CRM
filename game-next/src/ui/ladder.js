// 本领 of a dish (菜升级): what it learns on its way from level 1 to 50, as rows of a list. Behind the 「！」 of its page
// stands all of it, one under the other, to be pushed up and down; the page itself shows only the next one (dishup.js).
import { h, glyph } from './dom.js';
import { clauses } from './neat.js';
import { statIcon, keyed } from './feats.js';
import { moreIcon } from './skillicons.js';
import { KIN, KINS, PLATES, CARDS, RUNGS, schooled } from '../game/lane-data.js';
import { LANE_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

/** @param tables  guard-data.js   @param rules  game/dishup.js */
export function createLadder(tables, rules) {
  const { stepOf, CHAINS, LAST, rungsOf } = tables, { COLOURS, PER_COLOUR, DISH, COLOUR, TOP } = rules;
  const shown = (show) => (Array.isArray(show) ? t`+${show[0]} 秒` : show);
  /** One step of a dish that attacks: { level, icon, name, value, say }; say: all of it in one sentence, as it stands in the list. */
  function rung(id, { level, kind, stat, by, show }) {
    const step = kind === 'last' ? null : stat && stepOf(id, stat), name = kind === 'last' ? LAST[id].name : step?.name, value = shown(show);
    if (kind === 'card') return { level, icon: statIcon(stat), name, say: t`新卡 ${name}：${CHAINS[id][stat].text}`, card: true };
    if (kind === 'gift') return { level, icon: moreIcon('star'), name: by > 1 ? t('开场带 2 张卡') : t('开场带 1 张卡'), say: by > 1 ? t('一上场就带 2 张「变化」卡') : t('一上场就带 1 张「变化」卡') };
    if (kind === 'last') return { level, icon: moreIcon('crown'), name, value, say: level === TOP ? t`终极版 ${name} 打得更痛 ${value}` : t`终极版 ${name} 更强 ${value}`, last: true };
    return show === 'ease' || by === 'ease' ? { level, icon: statIcon(stat), name, say: t`${name} 少扣一半攻击` } : { level, icon: statIcon(stat), name, value, say: t`${name} 每张多加 ${value}` };
  }
  /** The same in 2.0 (lane-data.js RUNGS): harder hits, two cards more, a card for nothing, more luck when it evolves; of an aid dish what its colours bring. */
  function rows2(id) {
    const colour = (i) => i * PER_COLOUR + 1, late = schooled(id, 1).shut, much = (by) => `+${Math.round(by * 100)}%`, crit = `+${COLOUR.crit * 100}%`, hit = `+${COLOUR.hit}`;
    if (DISH[id].kind === 'attack') return [
      ...RUNGS.map(([level, what, by]) => {
        if (what === 'hit') return { level, icon: moreIcon('hit'), name: t('伤害'), value: much(by), say: t`${PLATES[id].name}的伤害 ${much(by)}` };
        if (what === 'gift') return { level, icon: moreIcon('star'), name: t('开场带 1 张卡'), say: t('一上场就带 1 张卡') };
        if (what === 'gold') return { level, icon: moreIcon('crown'), name: t('进化更常中金色'), value: much(by), say: t`进化更常中金色 ${much(by)}`, last: true };
        const card = CARDS[id].find((one) => one.id === late[by]); return { level, icon: moreIcon('sheet'), name: card.name, say: t`新卡 ${card.name}：${card.say.map((line) => line.join(' ')).join(t('，'))}`, card: true };
      }), { level: colour(1), icon: moreIcon('bolt'), name: t('暴击率'), value: crit, say: t`更常暴击 ${crit}`, side: true }, { level: colour(2), icon: moreIcon('twice'), name: t('更常出现'), say: t('三选一更常抽到它的卡'), side: true }, { level: colour(3), icon: moreIcon('hit'), name: t('攻击力'), value: hit, say: t`攻击力 ${hit}`, side: true }];
    const { harm, own } = KINS[DISH[id].kin], more = (i) => ({ level: colour(i), icon: moreIcon('star'), name: t`${COLOURS[i].name}色加成`, value: much(KIN.colour[i] - KIN.colour[i - 1]), say: t`${harm} ${much(KIN.colour[i] - KIN.colour[i - 1])}` });
    return [more(1), { level: colour(2), icon: moreIcon('star'), name: own, say: t`同菜系两道蓝色：${own}`, card: true }, more(3), more(4)];
  }
  /** Everything there is, level by level. A dish that helps or that makes the shops easier has what its colours bring. */
  function rows(id) {
    if (LANE_SHOWN) return rows2(id).sort((a, b) => a.level - b.level || !!a.side - !!b.side);
    const { kind } = DISH[id], colour = (i) => i * PER_COLOUR + 1, much = (i) => `+${Math.round((COLOUR[kind][i] - 1) * 100)}%`, crit = `+${COLOUR.crit * 100}%`, hit = `+${COLOUR.hit}`, tip = `+${COLOUR.tip * 100}%`;
    const list = kind === 'attack'
      ? [...rungsOf(id).map((one) => rung(id, one)), { level: colour(1), icon: moreIcon('bolt'), name: t('暴击率'), value: crit, say: t`更常暴击 ${crit}`, side: true }, { level: colour(2), icon: moreIcon('twice'), name: t('更常出现'), say: t('三选一更常抽到它的卡'), side: true }, { level: colour(3), icon: moreIcon('hit'), name: t('攻击力'), value: hit, say: t`攻击力 ${hit}，还有自己的特效`, side: true }]
      : COLOURS.slice(1).map((_, i) => { const tips = kind === 'life' && i === 2, value = tips ? tip : much(i + 1); return { level: colour(i + 1), icon: moreIcon('star'), name: tips ? t('小费') : t('效果'), value, say: tips ? t`客人多给小费 ${value}` : i === 2 ? t`效果 ${value}，还有自己的特效` : t`效果 ${value}` }; });
    return list.sort((a, b) => a.level - b.level || !!a.side - !!b.side);
  }
  const colourAt = (level) => Math.min(COLOURS.length - 1, Math.floor((level - 1) / PER_COLOUR));
  const gem = (one) => h('i', { class: `nk-gem nt-g${colourAt(one.level)}` + (one.last ? ' is-last' : '') }, one.icon);
  /** A sentence with the name of the card and the number in colours of their own, and the words that count as everywhere (feats.js). */
  function told({ say, name, value }) {
    const cut = (parts, what, cls) => (what ? parts.flatMap((part) => { const at = typeof part === 'string' ? part.indexOf(what) : -1; return at < 0 ? [part] : [part.slice(0, at), h('b', { class: cls }, what), part.slice(at + what.length)]; }) : parts);
    return clauses(say, (part) => cut(cut([part], value, 'is-much'), name, 'is-name').flatMap((one) => (typeof one === 'string' ? keyed(one) : [one])));
  }
  const lock = () => h('u', { role: 'img', 'aria-label': t('还没到') }, glyph('lock'));
  /** The long list, one thing a row: when on its colour, what in one sentence. What is still to come has a lock. */
  const list = (id, level) => h('ul', { class: 'nk-ladder' }, rows(id).map((one) => h('li', { class: `nt-g${colourAt(one.level)}` + (one.level > level ? ' is-shut' : ''), 'data-level': one.level }, h('span', null, t`${one.level} 级`), h('p', null, told(one)), one.level > level && lock())),
    h('li', { class: 'nt-g5 is-shut' }, h('span', null, t('红')), h('p', null, t('以后开放')), lock()));
  const next = (id, level) => rows(id).find((one) => one.level > level) ?? null;
  /** What the step to this level has brought. */
  const at = (id, level) => rows(id).filter((one) => one.level === level);
  return { rows, list, next, at, gem };
}
