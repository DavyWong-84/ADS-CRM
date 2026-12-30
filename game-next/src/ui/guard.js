// 外卖守店: the pages. The lobby (which stage, which dishes and 守店技能 come along, who is on duty), the run (the picture is
// guardview.js, the rules game/guard-run.js) and the bill with every layer of what a platform takes. The button that leads
// back stands at the foot on the left in all of them, as on every other page (neat.js).
import { h, glyph, seenAs } from './dom.js';
import { dishIcon, plainDish } from './dishes.js';
import { page as newPage, goBack, top, btn, main, heading, progress, face, plus as empty, win, info, seg, tips, clauses, cash } from './neat.js';
import { clay, big, facePicture } from './lifeparts.js';
import { attrIcon, stockIcon, chestIcon } from './lifeicons.js';
import { moreIcon } from './skillicons.js';
import { wayIcon, statIcon, kindIcon, shopIcon, featIcon, signsOf, keyed } from './feats.js';
import { radar } from './radar.js';
import { createLanePage } from './lane.js';
import { createLaneLobby, kinPic } from './lanelobby.js';
import { LANDS } from './laneview.js';
import { FEAR, KINS, wavesAt } from '../game/lane-data.js';
import { countUp } from './bill.js';
import { createGuardView, loadGuardArt, paintBoss, paintFoe, paintPlace } from './guardview.js';
import { ATTRS, ATTR_ORDER, figureOf } from '../game/hero.js';
import { homeOf } from '../game/foodcourt.js';
import { levelNumber } from '../game/growth.js';
import { giftIcon } from './got.js';
import { rays } from './moreparts.js';
import { SS_SHOWN, DISH_SHOWN, MIGHT_SHOWN, LOOK_SHOWN, MORE_SHOWN, FOES_SHOWN, GROW_SHOWN, SELF_SHOWN, LANE_SHOWN } from '../upcoming.js';
import { t, language } from '../lang/lang.js';

const PIC = 'assets/guard/', COUNT_OFF = 450, CARD_WAIT = 380, BILL_AFTER = 1500, SOUND_GAP = 0.12;
const stock = (name) => h('i', { class: 'gd-cut is-' + name, 'aria-hidden': 'true' });      // 飞饼, a crown: cut out of the big picture
export const ticketIcon = () => h('img', { src: `${PIC}ticket.webp`, alt: '', draggable: 'false' });
// under a dish in the fight there is room for a short name only
const inShort = (id, name) => (id === 'ckt' && language() === 'th' ? 'ก๋วยเตี๋ยว' : name);
const percent = (share) => `${Math.round(share * 1000) / 10}%`, ringgit = (rm) => rm.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',');
const secs = (n) => t`${Math.round(n * 100) / 100} 秒`;

/** @param {object} ctx  as for createMenus (menus.js) */
export function createGuardSheet({ data, icons, on, sfx, toast, closeSheet, show, getSave, getSettings, setSetting, plus, adKey, holdTaps = () => {} }) {
  const { guard: rules, guardData: tables } = plus, { GUARD, TRAITS, KINDS, OPENS, FOOD, FEATS, ROLES, EVOLVES, SKILLS, stepOf, CHANGES, RARE, SHOP, FEES, EVENTS, ULTS, SPRINT, TOGETHER, CRIT, FORCE } = tables, { GRADES } = plus.staff;
  const { el, put } = newPage('gd');
  const learns = () => (SELF_SHOWN ? t('驻店和守店都会长经验，升级时属性自动加，最拿手的加得最多') : t('驻店和守店都会长经验，每级 4 点'));
  const nameOf = (one) => (one.temp ? t('临时工') : LOOK_SHOWN ? plus.staff.calledOf(one) : plus.staff.staffName(one));
  const dishPic = (id) => (id === 'roti' ? stock('dish') : dishIcon(data, icons, plainDish(id)));
  const roleTag = (id) => h('em', { class: 'gd-role', style: { '--c': ROLES[FOOD[id].role].hex } }, FOOD[id].way ?? ROLES[FOOD[id].role].name);
  /** Under the name of a dish: how far it reaches and how often it strikes. */
  const reach = (id) => h('small', { class: 'gd-far' }, tables.attacks(id) && h('i', null, t('射程'), h('b', null, t`${tables.metres(FOOD[id].far)} 米`)), tables.attacks(id) ? h('i', null, t('攻速'), h('b', null, t`${FOOD[id].every} 秒/次`)) : h('i', { class: 'is-aid' }, h('b', null, t`${FOOD[id].every} 秒/次`)));
  const featTag = (id) => h('em', { class: 'gd-role is-feat', style: { '--c': FEATS[FOOD[id].feat].hex } }, FEATS[FOOD[id].feat].name);
  /** The way of a dish or of a 员工技能 as a picture (feats.js); in words only behind the 「！」. */
  const wayPic = (id) => h('i', { class: 'gd-way', role: 'img', 'aria-label': FOOD[id].way ?? ROLES[FOOD[id].role].name }, wayIcon(FOOD[id]));
  const kindPic = (id) => h('i', { class: 'gd-way', role: 'img', 'aria-label': SKILLS[id].kind }, kindIcon(SKILLS[id]));
  const told = (picture, name, ...lines) => h('p', { class: 'gd-told' }, h('i', null, picture), h('span', null, h('b', null, name), lines.filter(Boolean).map((one) => h('span', null, typeof one === 'string' ? keyed(one) : one))));
  /** 飞饼 with one of the dishes in it. */
  const mixPic = (id) => h('span', { class: 'gd-mix', style: { '--c': FOOD[id].hex } }, dishPic('roti'), h('i', null, dishPic(id)));
  /** A sentence that is said once and never again: afterwards the picture and the name are enough. */
  const once = (key, text) => (on.firstTime('g:' + key) ? text : '');
  const chief = (who) => h('img', { class: 'gd-chief__face', src: facePicture(who ?? 'chen'), alt: '', draggable: 'false' });
  const number = (n) => Math.round(n).toLocaleString('en-US');
  const share = (n) => `${Math.round(n * 100)}%`;
  const staffPart = (team, id) => Math.round(team.force.rows[id].more[0][1] * 100);      // what the staff add to it, in per cent: the first of the shares (strength.js)
  const skillText = ({ id, grade, more = 0 }) => SKILLS[id].text(SKILLS[id].by[grade] * (1 + more), SKILLS[id].many?.[grade]);
  const lean = () => getSettings().effects === false;          // 特效 is turned off

  let coin = 0;                 // the stage of 金币挑战 (coinrun.js) that is played here, 0: it is 外卖
  let stage = 0, seed = 0, open = null, looked = null, fight = null, bill = null;      // open: the window over the lobby, { what, … }
  const newSeed = () => { seed = (Math.random() * 2147483647) | 1; };
  const redo = () => page.render();
  const act = (res, said = null) => { if (res.ok) { sfx('serve'); if (said) toast(said); } else sfx('error'); redo(); return res.ok; };
  const window_ = (what, more = {}) => { open = what && { what, ...more }; redo(); };

  /* ----------------------------------------------------------------- lobby */

  const about = () => [
    t`全部自动：菜自己煮、自己找单子飞过去。点单子是帮忙：马上多飞一张小飞饼，那一圈单子多痛 ${percent(GUARD.aimed - 1)}；点空地没有影响。`,
    t('订单走到店门口就是超时：他停在那里一直打店，信誉一直掉，打掉他才停。信誉掉到 0 就输。'),
    t`店挨一下 =（怪攻击 − 防御力），有减伤再减掉几成。防御再高，每一下最少也会掉怪攻击的 ${percent(FORCE.least)}。`,
    t('攻击力、防御力、信誉从四个地方来：员工、菜的等级、建筑（厨具、店铺、装修）、技能。左上角的头像里看得到每一样加了多少。'),
    t`开场只有飞饼。先从你准备的 ${GUARD.attack} 道菜里选 1 道上场；以后升级，三选一里会出现「上菜」，再加一道。`,
    t`升级三张卡选一张，卡上的数字是这道菜的第几张。拿到第 ${GUARD.focus[0]} 张、第 ${GUARD.focus[1]} 张，马上再送一次加强版三选一，也算一张。专心加强一道菜，后面的回合才守得住。`,
    ...(FOES_SHOWN ? [
      t('每 10 关换一个系列的怪。一关最多 4 种，一个回合最多 2 种；有些回合会变样：急单冲锋、四面包围、大单压阵、一拥而上。'),
      t`弱点：有些怪怕一种攻击，用它怕的菜打，多痛 ${percent(tables.WEAK.foe - 1)}（橙色大字）；同一关的 boss 也怕这一种，打大 boss 痛 ${tables.WEAK.big} 倍。点「这一关的怪」就看得到，有星星的菜最对路。`,
      t`远程的怪站在 ${tables.metres(tables.AFAR.at[0])} 米外丢东西，射程短的菜打不到。用手指点它，或者带射程长的菜；丢完 ${tables.AFAR.most} 次，它就会自己走过来。`,
    ] : [t('每一关来的单子都不一样，越后面种类越多；有些回合会变样：急单冲锋、四面包围、大单压阵、一拥而上。')]),
    t('打一单的攻击高，打一片的攻击低。飞饼是头家自己的攻击：每一关都带着，不占位子，也能用三选一进化。'),
    t`越输越强：同一关每输一场，攻击 +${percent(tables.RAGE.by)}，最高 ${percent(tables.rageOf(99, 0))}；两张会员卡都有，最高 ${percent(tables.rageOf(99, 2))}。过了关就从头算。`,
    t('射程：单子走进这个距离才出手；按住下面的菜，地上就亮出来。攻速：几秒打一次。'),
    t('头家的等级也算：等级越高，所有攻击乘上去的倍数越大。头家每升 1 级，外卖多开 1 关。'),
    t('暴击（金色大字）：每道菜一开始都有 5%，打出来是平时的 1.5 倍，三选一能加；燃烧一直扣的血不算。'),
    t`冲刺：第 ${SPRINT.from} 关起，有些单（脚下冒烟）会突然跑起来，跑的时候打他只有一点点痛。冰冻、龙卷风、晕眩一碰到，他就跑不动了。`,
    t`搭配：被冰冻、卷住或晕眩的单，其他菜打他痛 ${TOGETHER} 倍。`,
    t('燃烧（红）：一直扣血，可以叠层。冰冻（蓝）：走得很慢。龙卷风：把旁边的单吸过去。晕眩（星星）：站着不动。'),
    t`员工技能先带 1 个；打赢第 ${GUARD.slots[1]} 关、第 ${GUARD.slots[2]} 关的大 boss，各多带 1 个。`,
    SS_SHOWN && t('SS 级的技能每场最多带 1 个。带上他，拿手菜就多一招。上场的 SS 级员工让店少挨打（减伤），打 boss 更痛；隐藏员工加暴击率和暴击伤害。最多算 3 位 SS。'),
    t('boss 头上出现圈圈时，马上点他：打中 3 下就能打断。'),
    t`第 ${tables.FIRM} 关起的 boss 脚下有金圈，免疫控制：走慢、晕眩都没用；攻击、燃烧和打断照样有效。`,
    t('3 颗星：结束时信誉是满的（掉了再补回来也算）；2 颗：剩一半以上；1 颗：守住就有。'),
    t('连击 50：做菜快一成；100：订单走慢；150：有时多出一份；200：爆单！超时会从头算。'),
  ];
  const chosen = () => stage || rules.nextStage(getSave());
  /** The same at ease: one thing a row, and only what he meets by this stage. */
  const hints = () => {
    const n = chosen(), { WEAK, AFAR, FIRM, RAGE, rageOf } = tables;
    return tips([
      [t('点怪'), t`点哪只，就多飞一张小飞饼过去，那一圈多痛 ${percent(GUARD.aimed - 1)}`],
      [t('信誉'), t('怪到了门口会一直打店，信誉掉到 0 就输')],
      [t('星星'), t('信誉满着有 3 颗，剩一半 2 颗，守住 1 颗')],
      [t('卡片'), t`一道菜拿到第 ${GUARD.focus[0]} 张送加强版，第 ${GUARD.focus[1]} 张变终极版`],
      [t('专心'), t('专心加强一道菜，后面的回合才守得住')],
      [t('飞饼'), t('头家自己的攻击，每一关都带着，还会跟着菜变')],
      n > 10 && [t('弱点'), t`用它怕的菜打，多痛 ${percent(WEAK.foe - 1)}，大 boss 痛 ${WEAK.big} 倍`],
      n >= 6 && [t('远程'), t`站在 ${tables.metres(AFAR.at[0])} 米外丢东西，射程短的菜打不到，点它就行`],
      [t('射程'), t('按住下面的菜，地上就亮出它打得到多远')],
      [t('变强'), t('员工、菜、建筑、技能，都会加攻击力、防御力和信誉')],
      [t('受伤'), t`怪攻击 − 防御力，再减掉减伤；每下最少掉 ${percent(FORCE.least)}`],
      [t('暴击'), t('金色大字，是平时的 1.5 倍')],
      [t('搭配'), t`冻着、卷住、晕着的怪，其他菜打它痛 ${TOGETHER} 倍`],
      [t('打断'), t('boss 头上出现圈圈，马上点它 3 下')],
      n >= SPRINT.from && [t('冲刺'), t('有些怪会突然跑起来，冰冻、龙卷风、晕眩能停住它')],
      n >= FIRM && [t('金圈'), t('脚下有金圈的 boss，不怕走慢和晕眩')],
      [t('技能'), t`先带 1 个，打赢第 ${GUARD.slots[1]} 关、第 ${GUARD.slots[2]} 关的大 boss 各多带 1 个`],
      n >= 30 && [t('SS 级'), t('一场最多带 1 个 SS 级的技能')],
      [t('连击'), t('50 做菜快一成，100 怪走慢，150 有时多出一份，200 爆单')],
      [t('再试'), t`同一关每输一场，攻击 +${percent(RAGE.by)}，最高 ${percent(rageOf(99, 0))}，两张会员卡 ${percent(rageOf(99, 2))}`],
    ].filter(Boolean).map(([word, text]) => [word, clauses(text, keyed)]));
  };
  const bossFace = (boss, cls = '') => { const box = h('canvas', { class: 'gd-bossface ' + cls, width: '180', height: '206', role: 'img', 'aria-label': boss.name }); loadGuardArt().then(() => paintBoss(box, boss)).catch(() => {}); return box; };
  const altar = h('canvas', { class: 'gd-scene__pic', width: '900', height: '560', 'aria-hidden': 'true' });
  let painted = null;
  /** The shop in the land of this stage. */
  // where a boss waits he stands there alone: beside the shop there is no room for him
  const place = (n = 0) => { const at = GROW_SHOWN && n ? tables.groundAt(n) : 0, bare = at > 0 && LOOK_SHOWN && !!tables.bossOf(n), key = `${at}${bare}`; if (painted !== key) { painted = key; paintPlace(altar, at, () => painted === key, bare).catch(() => { if (painted === key) painted = null; }); } return altar; };
  /** 2.0: a piece of the road of this stage, with the counter at its foot. */
  const road = (n = 1) => h('i', { class: 'gd-scene__pic is-lane', 'aria-hidden': 'true', style: { 'background-image': `url(${PIC}lane-${LANDS[tables.groundAt(n)] ?? LANDS[1]}.webp)` } });
  const turns = (n) => (LANE_SHOWN ? wavesAt(n) : tables.roundsAt(n)), turnsText = (what) => (LANE_SHOWN ? t`${what} 波` : t`${what} 回合`);
  const newHere = (n) => (FOES_SHOWN ? tables.newFoes(n)[0] : Object.keys(OPENS).find((id) => OPENS[id] === n));

  // the special orders of a stage, each with its face
  const foesHere = (n) => FOES_SHOWN ? tables.foesAt(n) : Object.keys(tables.sharesAt(n)).sort((a, b) => tables.sharesAt(n)[b] - tables.sharesAt(n)[a]), faces_ = new Map();
  const foePic = (id) => { let pic = faces_.get(id); if (!pic) { pic = h('canvas', { width: 96, height: 96 }); faces_.set(id, pic); paintFoe(pic, id, FOES_SHOWN && KINDS[id]?.elite ? tables.foesAt(stage || 1)[0] : null).then(() => { for (const one of el.querySelectorAll(`canvas[data-foe="${id}"]`)) copy(one, pic); }).catch(() => faces_.delete(id)); } const one = h('canvas', { width: 96, height: 96, 'data-foe': id }); copy(one, pic); return one; };
  /** 弱点: the picture of the attack somebody fears. */
  const fearsWhat = (feat) => (LANE_SHOWN ? t`怕${KINS[FEAR[feat]].name}` : tables.FEARS[feat]);
  const fearPic = (feat) => feat && (LANE_SHOWN ? h('i', { class: 'gd-fear is-kin' }, kinPic(FEAR[feat])) : h('i', { class: 'gd-fear', role: 'img', 'aria-label': tables.FEARS[feat] }, featIcon(feat))), fearPics = (list) => (list ?? []).map(fearPic);
  /** Whether a dish is the right one for a stage: of all he knows it hits the most of what its monsters and the boss fear; without the new monsters: suits its orders. */
  const suits = (id, n) => { if (!FOES_SHOWN) return FOOD[id].good?.includes(tables.traitAt(n)); return rules.starred(rules.larder(getSave(), data).attack, n).includes(id); };
  /** The boss at the end of a stage; at the end of the mixed casts two at once. */
  const kingsAt = (n) => { const all = tables.bossesAt(n), last = all.at(-1)?.at; return all.filter(({ at }) => at === last); };
  const signs = (can) => signsOf(can).slice(0, 2).map((icon) => h('i', { class: 'gd-foes__sign' }, moreIcon(icon)));
  const copy = (to, from) => { const c = to.getContext('2d'); c.clearRect(0, 0, 96, 96); c.drawImage(from, 0, 0); };
  function scene(save, n) {
    const boss = tables.bossOf(n), two = FOES_SHOWN ? kingsAt(n)[1] : null, trait = TRAITS[tables.traitAt(n)], stars = rules.starsAt(save, n), fresh = newHere(n), last = rules.nextStage(save), wait = rules.waitsFor(save), rage = rules.rageNow(save, n, on.now());
    const go = (by) => { const to = n + by; if (to < 1 || to > last) { sfx('error'); return; } sfx('tap'); stage = to; redo(); };
    return h('div', { class: 'gd-scene' }, LANE_SHOWN ? road(n) : place(n), two && bossFace(two, 'is-second'), boss && bossFace(boss), LOOK_SHOWN && boss && (two ? h('b', { class: 'gd-scene__boss is-two' }, fearPics(boss.fears), t('双 boss')) : h('b', { class: 'gd-scene__boss' }, boss.name)), FOES_SHOWN && !two && boss?.fears.length > 0 && h('i', { class: 'gd-scene__fear' + (boss.fears.length > 1 ? ' is-two' : '') }, fearPics(boss.fears)),
      !LOOK_SHOWN && rage > 0 && h('b', { class: 'gd-rage' }, t`越输越强 +${percent(rage)}`),
      // what the 头家 throws himself: it comes along to every stage and takes no place
      h('button', { class: 'gd-chief tk-on', type: 'button', 'aria-label': t('头家的飞饼'), onclick: () => window_('chief') }, h('i', null, chief(save.hero.who)), h('i', null, dishPic(tables.BASE)), h('b', null, FOOD[tables.BASE].name)),
      h('div', { class: 'gd-scene__name' }, h('b', null, t`第 ${n} 关`), h('span', { class: 'gd-stars' }, [1, 2, 3].map((i) => h('i', { class: i <= stars ? 'is-on' : '' }, glyph('star'))))),
      h('div', { class: 'gd-scene__facts' }, h('span', null, turnsText(turns(n))), LOOK_SHOWN && rage > 0 && h('span', { class: 'is-boss' }, t`越输越强 +${percent(rage)}`), !LANE_SHOWN && h('span', { class: 'is-trait' }, trait.name), !LOOK_SHOWN && boss && h('span', { class: 'is-boss' }, boss.name), !LOOK_SHOWN && tables.isFirm(boss) && h('span', { class: 'is-firm' }, t('免疫控制')), foesHere(n).length > 0 && h('button', { class: 'gd-kinds tk-on', type: 'button', 'aria-label': FOES_SHOWN ? t('这一关的怪') : t('这一关的单'), onclick: () => window_('foes') }, foesHere(n).slice(0, 5).map((id) => (FOES_SHOWN ? h('span', null, foePic(id), fearPic(KINDS[id].fears)) : foePic(id))), fresh && h('b', null, t('新')))),
      !LOOK_SHOWN && n > 1 && h('button', { class: 'gd-turn is-left tk-on', type: 'button', 'aria-label': t('上一关'), onclick: () => go(-1) }, glyph('back')), !LOOK_SHOWN && n < last && h('button', { class: 'gd-turn is-right tk-on', type: 'button', 'aria-label': t('下一关'), onclick: () => go(1) }, glyph('next')),
      !LOOK_SHOWN && n === last && wait && h('span', { class: 'gd-later' }, glyph('lock'), t`头家 ${wait.need} 级开第 ${wait.stage} 关`));
  }
  function steps(save, n) {
    const many = LOOK_SHOWN ? 7 : 10, from = LOOK_SHOWN ? Math.max(0, n - 4) : Math.floor((n - 1) / 10) * 10;
    return h('nav', { class: 'gd-steps' }, Array.from({ length: many }, (_, i) => from + i + 1).map((k) => { const can = rules.stageOpen(save, k), stars = rules.starsAt(save, k), boss = tables.bossOf(k); return h('button', { class: 'tk-on' + (k === n ? ' is-on' : '') + (can ? '' : ' is-shut') + (boss ? ' is-boss' : ''), type: 'button', 'aria-label': t`第 ${k} 关`, onclick: () => { if (!can) { sfx('error'); const wait = rules.waitsFor(save); toast(wait && k >= wait.stage ? t`头家 ${rules.heroFor(k)} 级开第 ${k} 关` : t('先打完前一关')); return; } sfx('tap'); stage = k; redo(); } }, h('b', null, can ? String(k) : glyph('lock')), h('u', null, LOOK_SHOWN ? (can ? [1, 2, 3].map((i) => h('i', { class: i <= stars ? 'is-got' : '' })) : k === n + 1 && rules.waitsFor(save) && t`${rules.waitsFor(save).need} 级`) : stars > 0 && '★'.repeat(stars))); }));
  }
  /** How he stands against the stage: his 战斗力 for 外卖 beside the one it is made for, and what an ordinary order takes with one hit, before and after his 防御. */
  function fair(save, n, { force }) {
    const { might, n: at } = tables.stageAt(n), attack = tables.attackAt(at), mine = plus.might.mightOf(save, data).fight;
    return MIGHT_SHOWN && h('div', { class: 'gd-fair' }, [[LOOK_SHOWN ? t('外卖战力') : t('战斗力'), number(mine), mine >= might ? 'is-good' : 'is-low'], [t('建议'), number(might)], [t('怪攻击'), number(attack)], [t('店挨一下'), '−' + number(tables.bitten(attack, force))]].map(([name, value, cls = '']) => h('div', { class: cls }, h('small', null, name), h('b', null, value))));
  }
  /** The five places: three dishes of which one opens the run, two that help. */
  const placesOf = (save, n) => { const menu = rules.menuOf(save, data, n), list = (attack) => menu.filter((id) => id !== tables.BASE && tables.attacks(id) === attack); return [...Array.from({ length: GUARD.attack }, (_, i) => list(true)[i] ?? null), ...Array.from({ length: GUARD.aid }, (_, i) => list(false)[i] ?? null)]; };
  function dishRow(save, n) {
    const master = rules.takenSkills(save, n).find(({ sign }) => sign);
    return h('div', { class: 'gd-menu' }, placesOf(save, n).map((id, i) => (id ? h('button', { class: 'gd-dish tk-on' + (tables.attacks(id) ? '' : ' is-aid') + colourOf_(id), type: 'button', 'aria-label': FOOD[id].name, onclick: () => { looked = null; window_('dish', { at: i }); } }, h('i', { class: 'gd-dish__pic' }, dishPic(id), lvTag(id)), LOOK_SHOWN ? wayPic(id) : roleTag(id), h('b', null, FOOD[id].name), !LOOK_SHOWN && reach(id), master?.sign === id && h('em', { class: 'gd-sign' }, t('拿手')), suits(id, n) && h('u', { role: 'img', 'aria-label': t('适合这一关') }, LOOK_SHOWN ? moreIcon('star') : glyph('check')))
      : h('span', { class: 'gd-dish is-none' }, h('i', { class: 'gd-dish__pic' }, glyph('lock')), h('b', null, i < GUARD.attack ? t('还没学会') : t('辅助菜'))))));
  }
  function skillRow(save, n) {
    const taken = rules.takenSkills(save, n), more = rules.skillsOf(save).length > 0;
    return h('div', { class: 'gd-skills' }, GUARD.slots.map((at, i) => (i >= rules.takesNow(save) ? null : taken[i] ?? 0)).map((one, i) => (one === null ? h('span', { class: 'nt-card is-shut' }, h('i', null, glyph('lock')), h('small', null, t`打赢第 ${GUARD.slots[i]} 关`)) : h('button', { class: 'nt-card tk-on', type: 'button', disabled: !more, onclick: () => window_('skills') }, one ? [face(one.one, { size: 36 }), LOOK_SHOWN && kindPic(one.id), h('span', null, h('b', null, SKILLS[one.id].name), !LOOK_SHOWN && h('small', { style: { color: SKILLS[one.id].hex } }, SKILLS[one.id].kind === 'boss' ? t('打 boss') : SKILLS[one.id].kind))] : [empty(36), h('small', null, t('员工技能'))]))));
  }
  /** At the side of the picture: who is on duty, what the platform takes. */
  const sides = (team) => h('div', { class: 'gd-sides' }, [['team', clay('staff'), t`员工 ${team.list.filter((one) => one && !one.temp).length}/${team.places}`, team.list.some((one) => one && !one.temp && rules.freePoints(one) > 0)], ['fees', clay('coin'), t('平台收费'), false]].map(([what, icon, name, dot]) => h('button', { class: 'nh-side__one tk-on', type: 'button', onclick: () => window_(what) }, h('i', null, icon), h('span', null, name), dot && h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有点数可以加') }))));
  /** Three chests over the key: each star brings one, the first time. */
  function chests(save, n) {
    const stars = rules.starsAt(save, n), all = [[t('守住'), clay('coin'), '×2'], [t('信誉剩一半'), giftIcon(tables.FIRST.two.what), tables.FIRST.two.count], [t('信誉全满'), clay('gem'), tables.FIRST.three.gems]];
    return h('div', { class: 'gd-three' }, all.map(([name, icon, count], i) => h('div', { class: stars > i ? 'is-open' : '' }, h('i', { class: 'gd-three__chest' }, chestIcon(stars > i ? 'open' : 'shut')), h('span', { class: 'gd-three__stars', role: 'img', 'aria-label': t`${i + 1} 颗星` }, [0, 1, 2].slice(0, i + 1).map(() => h('i', { class: 'is-on' }))), stars > i ? null : h('i', { class: 'gd-three__gift' }, icon, h('b', null, String(count))), h('b', { class: 'gd-three__name' }, name))));
  }
  function lobby() {
    const save = getSave(), state = rules.guardOpen(save, data);
    el.className = 'nt gd';
    if (!state.open) { shut(save, state); return; }
    const n = Math.min(chosen(), rules.nextStage(save)), { have, most } = plus.delivery.ticketState(save, on.now()), team = rules.teamOf(save);
    put([
      top(GUARD.name, { back: closeSheet, about: () => (LANE_SHOWN ? two.hints(chosen()) : GROW_SHOWN ? hints() : about().map((line) => h('p', null, line))), right: h('span', { class: 'nt-pill gd-tickets', 'aria-label': t`外卖券 ${have} 张` }, h('i', null, ticketIcon()), h('b', null, LOOK_SHOWN ? String(have) : `${have}/${most}`)) }),
      LOOK_SHOWN ? h('div', { class: 'nt-body gd-lobby' }, h('div', { class: 'gd-stage' }, scene(save, n), sides(team)), steps(save, n), fair(save, n, team), ...(LANE_SHOWN ? [two.title(), two.row(save, n), two.skills(save, n)] : [heading(t('开场三选一的菜')), dishRow(save, n), skillRow(save, n)]), MORE_SHOWN && chests(save, n)) :
      h('div', { class: 'nt-body gd-lobby' }, scene(save, n), steps(save, n),
        fair(save, n, team), heading(t('开场三选一的菜')), dishRow(save, n),
        heading(t('员工技能')), skillRow(save, n),
        h('div', { class: 'gd-lines' },
          h('button', { class: 'nt-card tk-on', type: 'button', onclick: () => window_('team') }, h('i', { class: 'gd-line__pic' }, clay('staff')), h('span', null, h('b', null, t`员工 ${team.list.filter((one) => one && !one.temp).length}/${team.places}`), h('small', null, t`攻击 +${staffPart(team, 'hit')}% · 防御 +${staffPart(team, 'guard')}%`)), team.list.some((one) => one && !one.temp && rules.freePoints(one) > 0) ? h('i', { class: 'nt-dot', role: 'img', 'aria-label': t('有点数可以加') }) : glyph('next')),
          h('button', { class: 'nt-card tk-on', type: 'button', onclick: () => window_('fees') }, h('i', { class: 'gd-line__pic' }, clay('coin')), h('span', null, h('b', null, t('平台收费')), h('small', null, t`抽成 ${percent(rules.feesState(save).find(({ id }) => id === 'kept').now)}`)), glyph('next')))),
      h('div', { class: 'nt-foot' }, have < 1 && plus.delivery.ticketShop(save, on.now()).left > 0 ? main(t('买外卖券'), () => show('gems')) : main(have > 0 ? t('开始') : t('今天的券用完了'), begin, { cost: have > 0 && h('span', { class: 'nt-cost' }, h('i', null, ticketIcon()), '1'), off: have < 1 })),
    ], null, open && ((LANE_SHOWN && two.WINDOWS[open.what]) || WINDOWS[open.what])?.(save, n, open));
  }
  /** Not yet: which dishes that attack the player has learned, and which come next. */
  function shut(save, { have, need }) {
    const { attack } = rules.larder(save, data), next = tables.FOOD_IDS.filter((id) => id !== tables.BASE && tables.attacks(id) && !attack.includes(id)).slice(0, Math.max(0, need - have)), first = attack.slice(0, need);
    put([
      top(GUARD.name, { back: closeSheet, about: () => (LANE_SHOWN ? two.hints(1) : GROW_SHOWN ? hints() : about().map((line) => h('p', null, line))) }),
      h('div', { class: 'nt-body gd-lobby' }, h('div', { class: 'gd-scene is-shut' }, LANE_SHOWN ? road() : place()),
        h('div', { class: 'gd-need' }, h('b', null, have < need ? t`还差 ${need - have} 道能攻击的菜` : t`打完 ${levelNumber(data, 'hawker', 9)} 就开张`), h('small', null, t`学会 ${need} 道就能开店`),
          LANE_SHOWN ? two.needs(save, need) : h('div', { class: 'gd-menu' }, [...first.map((id) => [id, true]), ...next.map((id) => [id, false])].map(([id, known]) => h('span', { class: 'gd-dish' + (known ? '' : ' is-far') }, h('i', { class: 'gd-dish__pic' }, dishPic(id)), LOOK_SHOWN ? wayPic(id) : roleTag(id), h('b', null, FOOD[id].name), h('small', null, known ? t('学会了') : whereOf(id))))))),
      h('div', { class: 'nt-foot' }, main(t('去闯关'), () => { closeSheet(); on.toMap(); })),
    ]);
  }
  /** Where a dish is learned: the venue and the level. */
  const whereOf = (id) => { const stageId = homeOf(id, data), i = data.STAGES[stageId].levels.findIndex(({ recipes }) => recipes.includes(id)); return `${data.STAGES[stageId].name} ${levelNumber(data, stageId, Math.max(0, i))}`; };

  /* ----------------------------------------------- the windows of the lobby */

  /** What else there is to say of a dish in numbers, the most telling first; attack, speed and reach stand in the chart. */
  const facts = (id) => { const d = FOOD[id]; return [d.through && [t('穿透'), t`${d.through} 只`], d.most && [t('最多叠'), t`${d.most} 层`], d.burn && [t('烧多久'), secs(d.long)], d.stuns && [t('晕眩'), secs(d.stuns)], d.slows && [t('走慢'), secs(d.slows)], d.blinds && [t('看不到路'), secs(d.blinds)], d.lifts && [t('抛远'), t`${d.lifts} 步`], (d.feat === 'pull' || d.feat === 'drag') && [t('吸住'), secs(d.long)], d.hops && [d.mode === 'bolt' ? t('连电') : t('弹跳'), d.mode === 'bolt' ? t`最多 ${d.hops} 只` : t`${d.hops} 下`], d.aside && [t('旁边'), percent(d.aside)], d.n > 1 && [t('数量'), d.n], [t('暴击'), percent(d.crit ?? CRIT.by)], [t('暴击伤害'), `×${d.hurt ?? CRIT.hurt}`]].filter(Boolean).slice(0, 4); };
  /** 菜升级: a number of its attack with what its level adds; the class that gives it the colour of its level; the level as a tag. */
  const grown = (id, n) => { const save = getSave(), team = rules.teamOf(save); return Math.round(n * (rules.hitOf(team.force, save, id) / FORCE.hit) * rules.leadNow(save) * (1 + (team.good[FOOD[id].type] ?? 0))); };
  const levelled = DISH_SHOWN && plus.dishup, colourOf_ = (id) => (levelled?.DISH[id] ? ` nt-g${levelled.colourOf(levelled.dishLevel(getSave(), id))} has-lv` : '');
  const lvTag = (id) => levelled?.DISH[id] && h('span', { class: 'gd-lv' + colourOf_(id) }, t`${levelled.dishLevel(getSave(), id)} 级`);
  /** The chart of a dish: always the same six lines, so that two dishes can be compared by looking at one place. */
  function chart(id) {
    const d = FOOD[id], aid = !tables.attacks(id), rate = tables.RATES[id] ?? [0, 0, 0], none = '—';
    const lines = [
      [t('攻击'), aid ? 0 : (d.role === 'burn' ? d.burn * d.most : d.hit) / 180, aid ? none : d.role === 'burn' ? t`每层 ${grown(id, d.burn)}` : grown(id, d.hit)], [t('打一只'), rate[0] / 5],
      [t('攻速'), 2 / d.every, t`${d.every} 秒/次`], [t('打一群'), rate[1] / 5],
      [t('射程'), aid ? 0 : d.far / 16, aid ? none : t`${tables.metres(d.far)} 米`], [t('控制'), rate[2] / 5],
    ];
    return h('div', { class: 'gd-chart' }, lines.map(([name, share, value]) => h('div', { class: value === undefined ? 'is-rate' : '' }, h('span', null, name), h('i', null, h('i', { style: { width: `${Math.round(Math.max(0, Math.min(1, share)) * 100)}%` } })), value !== undefined && h('b', null, String(value)))));
  }
  /** The same six as a figure with six corners: the numbers of the first three stand at their corners. */
  function web(id) {
    const d = FOOD[id], rate = tables.RATES[id] ?? [0, 0, 0], at = (key, name, value, text = null) => ({ id: key, icon: moreIcon(key), name, value, text });
    return radar([at('hit', t('攻击'), (d.role === 'burn' ? d.burn * d.most : d.hit) / 180, grown(id, d.role === 'burn' ? d.burn : d.hit)), at('fast', t('攻速'), 2 / d.every, d.every), at('far', t('射程'), d.far / 16, tables.metres(d.far)), at('slow', t('控制'), rate[2] / 5), at('many', t('打一群'), rate[1] / 5), at('one', t('打一只'), rate[0] / 5)],
      { full: 1, bend: 0.8, key: 'dish' });
  }
  /** What is behind the 「！」 of a dish. */
  const aboutIt = (id) => { const d = FOOD[id], aid = !tables.attacks(id), ways = Object.values(CHANGES[id] ?? {}); return [told(dishPic(id), d.name, d.does), aid ? h('p', null, t`上场后，每 ${d.every} 秒帮一次全店`) : [told(wayIcon(d), FEATS[d.feat].name, FEATS[d.feat].text, d.low && t('贴着地，打不到会飞的')), h('ul', { class: 'gd-list6' }, [[t('攻速'), t`${d.every} 秒/次`], [t('射程'), t`${tables.metres(d.far)} 米`], ...facts(id)].map(([name, value]) => h('li', null, h('span', null, name), h('b', null, String(value))))), GROW_SHOWN ? deeper(id) : EVOLVES[id].map((_, i) => h('p', null, h('b', null, tables.evolvedName(id, i)), ' · ', ways[i]?.name ?? t('攻击')))]]; };
  /** What can still become of it within a run: the two cards that come one after the other, for the 飞饼 what it can take, and its 终极版. */
  const deeper = (id) => { const level = levelled?.DISH[id] ? levelled.dishLevel(getSave(), id) : 1; return [
    ...Object.entries(tables.CHAINS[id] ?? {}).map(([stat, card], i) => told(statIcon(stat), card.name, card.text, i < tables.learned(id, level).opens ? t`先拿到「${stepOf(id, card.after).name}」才会出现` : t`升到 ${tables.AT[i ? 3 : 1]} 级才会出现`)),
    ...(id === tables.BASE ? Object.entries(tables.MIXES).map(([dish, mix]) => told(mixPic(dish), mix.name, mix.text)) : []),
    told(dishPic(id), tables.LAST[id].name, tables.LAST[id].text, t`在一场里拿到第 ${GUARD.focus.at(-1)} 张卡就变`)]; };
  /** One dish in pictures: what it is, how it attacks, what it is strong in. */
  function seen(now, n, below = null) {
    const d = FOOD[now], aid = !tables.attacks(now);
    return h('div', { class: 'gd-seen' + (below ? ' has-shelf' : '') },
      h('header', null, h('i', { class: 'gd-seen__pic' + colourOf_(now) }, dishPic(now), lvTag(now)), h('div', null, h('b', null, d.name, suits(now, n) && h('u', { role: 'img', 'aria-label': t('适合这一关') }, moreIcon('star')), info(d.name, () => aboutIt(now))), h('span', null, h('i', null, wayIcon(d)), h('em', null, aid ? { fast: t('加快'), money: t('多赚'), heal: t('补信誉') }[d.aid] : d.way ?? ROLES[d.role].name))),),
      below ?? (aid ? h('div', { class: 'gd-seen__aid' }, h('i', null, wayIcon(d)), h('b', null, `+${percent(d.by)}`), h('span', null, h('i', null, statIcon('every')), t`${d.every} 秒`)) : web(now)));
  }
  /** All about one dish. Every part has its own height, whatever dish it is: nothing moves when another one is looked at. */
  function aboutDish(now, n, below = null) {
    const d = FOOD[now], aid = !tables.attacks(now), ways = Object.values(CHANGES[now] ?? {});
    return h('div', { class: 'gd-spec' },
      h('header', null, h('i', { class: 'gd-spec__pic' }, dishPic(now)), h('div', null, h('p', null, h('b', null, d.name), lvTag(now), roleTag(now), suits(now, n) && h('span', { class: 'nt-tag is-green' }, t('适合这一关')), !aid && featTag(now)), h('small', null, d.does))),
      chart(now),
      below ?? h('div', { class: 'gd-spec__more' }, aid ? h('p', { class: 'gd-spec__aid' }, t`上场后，每 ${d.every} 秒帮一次全店`) : [
        h('p', { class: 'gd-feat', style: { '--c': FEATS[d.feat].hex } }, h('b', null, FEATS[d.feat].name), FEATS[d.feat].text),
        h('dl', null, facts(now).map(([name, value]) => h('div', null, h('dt', null, name), h('dd', null, String(value))))),
        h('ol', null, EVOLVES[now].map((_, i) => h('li', null, h('small', null, ways[i]?.name ?? t('攻击')), h('b', null, tables.evolvedName(now, i)))))]));
  }
  /** The monsters of a stage as pictures, each with the rounds it comes in; the one that was tapped stands large above them, with what it can do and what it fears. */
  function crowd(n) {
    const waves = turns(n), spans = tables.spansAt(n, waves), fresh = tables.newFoes(n), elites = tables.elitesAt(n) ? tables.eliteKinds(n) : [], all = foesHere(n);
    const more = (feat, by) => h('span', { class: 'gd-crowd__fear' }, fearPic(feat), fearsWhat(feat), h('b', null, `+${percent(by - 1)}`)), traits = [...new Set(all.map(tables.eliteOf))];
    const those = [
      ...all.map((id) => ({ key: id, pic: () => foePic(id), name: KINDS[id].name, when: turnsText(`${spans[id][0]}–${spans[id][1]}`), can: KINDS[id], text: [KINDS[id].text, KINDS[id].flies && t('贴地的菜打不到它')], fears: KINDS[id].fears ? [more(KINDS[id].fears, tables.WEAK.foe)] : [], fresh: fresh.includes(id) })),
      ...(elites.length ? [{ key: 'elite', pic: () => foePic(elites[0]), name: t('精英'), when: t('精英'), can: traits[0], text: [traits.map((can) => can.text).join(t('，'))], fears: [] }] : []),
      ...tables.bossesAt(n).map((boss, i) => ({ key: `boss${i}`, pic: () => bossFace(boss), name: boss.name, when: LANE_SHOWN ? t`第 ${boss.at} 波` : t`第 ${boss.at} 回合`, can: tables.traitOf(boss) ?? {}, text: [tables.traitOf(boss)?.text], fears: boss.fears.map((feat) => more(feat, boss.size === 2 ? tables.WEAK.big : tables.WEAK.small)), king: true })),
    ];
    const one = those.find(({ key }) => key === open.at) ?? those[0];
    return win(tables.CASTS[tables.castAt(n)].name, () => window_(null), [
      h('div', { class: 'gd-crowd__one' + (one.king ? ' is-king' : '') }, h('i', null, one.pic()), h('div', null, h('b', null, one.name), h('p', null, one.text.filter(Boolean).flatMap((text, i) => (i ? [h('br'), ...keyed(text)] : keyed(text)))), one.fears)),
      h('div', { class: 'gd-crowd' }, those.map((it) => h('button', { class: 'tk-on' + (it === one ? ' is-on' : '') + (it.king ? ' is-king' : ''), type: 'button', 'aria-label': it.name, 'aria-pressed': String(it === one), onclick: () => { sfx('tap'); window_('foes', { at: it.key }); } }, h('i', null, it.pic()), h('span', null, signs(it.can).slice(0, 1)), it.when && h('em', null, it.when), it.fresh && h('u', null, t('新'))))),
    ], { wide: 340 });
  }
  /** The monsters of a stage and its boss, each with what it fears; what they do, and in which rounds they come, stands behind the 「！」. */
  function monsters(n) {
    const all = foesHere(n), spans = tables.spansAt(n, tables.roundsAt(n)), bosses = tables.bossOf(n) ? kingsAt(n) : [], fresh = tables.newFoes(n), fear = (feat, by) => t`${fearsWhat(feat)}：多痛 ${percent(by - 1)}`;
    const weakness = (list) => list.map((feat) => h('span', null, fearPic(feat), fearsWhat(feat)));
    const card = (id) => h('div', { class: 'nt-card' }, h('i', { class: 'gd-foes__pic' }, foePic(id), h('i', { class: 'gd-foes__signs' }, signs(KINDS[id]))), h('b', null, KINDS[id].name), fresh.includes(id) && h('u', null, t('新')), weakness(KINDS[id].fears ? [KINDS[id].fears] : []));
    const king = (boss) => h('div', { class: 'nt-card is-king' + (bosses.length > 1 ? ' is-half' : '') }, h('i', { class: 'gd-foes__pic' }, bossFace(boss), h('i', { class: 'gd-foes__signs' }, signs(tables.traitOf(boss) ?? {}))), h('b', null, boss.name), weakness(boss.fears));
    const elites = tables.elitesAt(n) ? tables.eliteKinds(n) : [];
    return win(tables.CASTS[tables.castAt(n)].name, () => window_(null), [h('div', { class: 'gd-foes is-cast' }, all.map(card), bosses.map(king))], { wide: 340, about: () => [
      ...all.map((id) => told(foePic(id), KINDS[id].name, KINDS[id].text, KINDS[id].flies && t('贴地的菜打不到它'), KINDS[id].fears && fear(KINDS[id].fears, tables.WEAK.foe), t`第 ${spans[id][0]}–${spans[id][1]} 回合`)),
      ...bosses.map((boss) => told(moreIcon(signsOf(tables.traitOf(boss) ?? {})[0] ?? 'crown'), boss.name, tables.traitOf(boss)?.text, ...boss.fears.map((feat) => fear(feat, boss.size === 2 ? tables.WEAK.big : tables.WEAK.small)))),
      ...(elites.length ? [...new Set(all.map(tables.eliteOf))].map((can) => told(moreIcon(signsOf(can)[0] ?? 'crown'), t('精英'), can.text)) : []),
    ].filter(Boolean) });
  }
  const two = LANE_SHOWN ? createLaneLobby({ data, rules, tables, on, sfx, toast, window_, redo, act, dishPic, lvTag, colourClass: colourOf_, kindPic, told, skillText, whereOf, levelOf: (id) => (levelled?.DISH[id] ? levelled.dishLevel(getSave(), id) : 1) }) : null;
  const WINDOWS = {
    // which special orders come in this stage
    foes: (save, n) => { if (GROW_SHOWN) return crowd(n); if (FOES_SHOWN) return monsters(n); const all = [...foesHere(n), ...(tables.elitesAt(n) ? tables.eliteKinds(n) : [])]; return win(t('这一关的单'), () => window_(null), [h('div', { class: 'gd-foes' }, all.map((id) => h('div', { class: 'nt-card' }, foePic(id), h('b', null, KINDS[id].name, OPENS[id] === n && h('u', null, t('新'))), !LOOK_SHOWN && h('small', null, KINDS[id].text))))], { wide: 340, about: LOOK_SHOWN && (() => all.map((id) => told(foePic(id), KINDS[id].name, KINDS[id].text))) }); },
    /** The dishes that come along: above and in the middle what the one in question does, at the foot the places; 「+」 on a place opens all there are. */
    dish(save, n) {
      const places = placesOf(save, n), { at, pick } = open, here = places[at], aid = at >= GUARD.attack, known = rules.larder(save, data)[aid ? 'aid' : 'attack'], all = tables.FOOD_IDS.filter((id) => id !== tables.BASE && tables.attacks(id) !== aid), now = (pick && looked) || here, can = known.includes(now);
      const turn = (i, to) => { sfx('tap'); looked = null; window_('dish', { at: i, pick: to }); };
      const shelf = pick && h('div', { class: 'gd-shelf gd-spec__more' }, all.map((id) => h('button', { class: 'tk-on' + (id === now ? ' is-on' : '') + (known.includes(id) ? '' : ' is-far'), type: 'button', 'aria-label': FOOD[id].name, onclick: () => { sfx('tap'); looked = id; redo(); } }, LOOK_SHOWN ? [h('i', null, dishPic(id)), wayPic(id)] : dishPic(id), !LOOK_SHOWN && places.includes(id) && h('u', null, glyph('check')))));
      return win(t('准备上场的菜'), () => window_(null), [
        LOOK_SHOWN ? seen(now, n, shelf || null) : aboutDish(now, n, shelf || null),
        h('div', { class: 'gd-places' }, places.map((id, i) => h('div', { class: (i === at ? 'is-on' : '') + (i >= GUARD.attack ? ' is-aid' : '') + (id ? '' : ' is-none') },
          h('button', { class: 'tk-on', type: 'button', disabled: !id, 'aria-label': id ? FOOD[id].name : t('还没学会'), onclick: () => turn(i, false) }, h('i', null, id ? dishPic(id) : glyph('lock')), h('b', null, id ? FOOD[id].name : i < GUARD.attack ? t('还没学会') : t('辅助菜'))),
          id && h('button', { class: 'gd-places__add tk-on' + (i === at && pick ? ' is-on' : ''), type: 'button', 'aria-label': t('换一道菜'), onclick: () => turn(i, !(i === at && pick)) }, '+')))),
      ], { low: true, foot: pick ? main(can ? (now === here ? t('就用这道') : t('换上')) : t`在「${whereOf(now)}」学会`, () => { if (now !== here) act(on.guardDish(now, here, n)); looked = null; window_('dish', { at, pick: false }); }, { off: !can }) : main(t('好了'), () => window_(null)), cls: 'gd-window is-dish' });
    },
    /** 飞饼, the attack of the 头家 himself. */
    chief: (save, n) => win(t('头家的飞饼'), () => window_(null), [LOOK_SHOWN ? seen(tables.BASE, n) : aboutDish(tables.BASE, n)], { low: true, foot: main(t('好了'), () => window_(null)), cls: 'gd-window is-dish is-chief' }),
    skills(save, n) {
      const taken = rules.takenSkills(save, n).map(({ id }) => id), all = rules.skillsOf(save).sort((a, b) => taken.includes(b.id) - taken.includes(a.id) || b.grade - a.grade);
      if (LOOK_SHOWN) return win(t`带 ${rules.takesNow(save)} 个员工技能`, () => window_(null), h('div', { class: 'gd-pickskill' }, all.map((who) => { const { id, one, sign } = who; return h('button', { class: 'tk-on' + (taken.includes(id) ? ' is-on' : ''), type: 'button', 'aria-pressed': String(taken.includes(id)), onclick: () => { const res = on.guardSkill(id, n); act(res, res.instead != null ? t`SS 级最多带 1 位，换下「${SKILLS[res.instead].name}」` : null); } }, face(one, { size: 58 }), kindPic(id), sign && h('i', { class: 'gd-pickskill__dish' }, dishPic(sign)), h('b', null, SKILLS[id].name)); })),
        { low: true, cls: 'gd-window', about: () => all.map((who) => told(face(who.one, { size: 40 }), SKILLS[who.id].name, skillText(who), who.sign && `${FOOD[who.sign].name}：${tables.SIGNS[who.id].text}`)), foot: main(t('好了'), () => window_(null)) });
      return win(t`带 ${rules.takesNow(save)} 个员工技能`, () => window_(null), h('div', { class: 'gd-list' }, all.map((who) => { const { id, one, sign } = who; return h('button', { class: 'nt-card tk-on' + (taken.includes(id) ? ' is-on' : ''), type: 'button', onclick: () => { const res = on.guardSkill(id, n); act(res, res.instead != null ? t`SS 级最多带 1 位，换下「${SKILLS[res.instead].name}」` : null); } }, face(one, { size: 38 }), h('span', null, h('b', null, SKILLS[id].name), h('small', null, skillText(who)),
        sign && h('small', { class: 'is-sign' }, h('i', null, dishPic(sign)), tables.SIGNS[id].text)), taken.includes(id) && h('u', null, glyph('check'))); })),
        { low: true, cls: 'gd-window', foot: main(t('好了'), () => window_(null)) });
    },
    team(save) {
      const team = rules.teamOf(save), value = (id) => plus.might.mightOf(save, data).groups[1].rows.find((row) => row.id === id).value, free = team.list.some((one) => one && !one.temp && rules.freePoints(one) > 0);
      return win(t('守店员工'), () => window_(null), [
        h('div', { class: 'gd-powers' }, [[t('攻击力'), number(value('hit'))], [t('防御力'), number(value('guard'))], [t('信誉'), number(value('trust'))], [t('暴击率'), share(value('crit'))], [t('减伤'), share(value('cut'))], [t('卖得贵'), `+${share(value('fee'))}`]].map(([name, value]) => h('div', null, h('b', null, String(value)), h('small', null, name)))),
        h('div', { class: 'gd-team' }, team.list.map((one, i) => h('button', { class: 'tk-on', type: 'button', 'aria-label': one ? nameOf(one) : t('空位'), onclick: () => window_(one && !one.temp ? 'member' : 'pick', { index: i, id: one?.id, tab: null }) }, one && !one.temp ? [face(one, { size: 50 }), h('small', null, t`${rules.levelOf(one).level} 级`), rules.freePoints(one) > 0 && h('i', { class: 'nt-dot' })] : [empty(50), h('small', null, one ? t('临时工') : t('空位'))]))),
        !LOOK_SHOWN && team.places < GUARD.places[2] && h('p', { class: 'gd-note' }, t`每打赢 5 关多 2 个位子`),
      ], { low: true, cls: 'gd-window', about: LOOK_SHOWN && (() => [team.places < GUARD.places[2] && h('p', null, t`每打赢 5 关多 2 个位子`), h('p', null, learns()), ATTR_ORDER.map((id) => told(attrIcon(id), ATTRS[id].name, { strength: t('攻击更高'), agility: t('信誉更高'), craft: t('防御更高'), energy: t('信誉更高'), charm: t('外卖卖得更贵') }[id]))].flat().filter(Boolean)), foot: [btn(t('自动排班'), { cls: 'is-big', go: () => act(on.guardBest(), t('安排好了')) }), SELF_SHOWN ? main(t('好了'), () => window_(null)) : main(t('一键加点'), () => act(on.guardTrainAll(), t('点数加好了')), { off: !free })] });
    },
    /** One of them: his level, his five attributes, his skill. */
    member(save) {
      const one = save.staff.list.find(({ id }) => id === open.id);
      if (!one) return null;
      const lv = rules.levelOf(one), attrs = rules.attrsOf(one), free = rules.freePoints(one), cap = tables.RANK.cap[one.grade], skill = (!LANE_SHOWN || one.grade >= tables.HIGH - 1) && SKILLS[one.face];
      if (LOOK_SHOWN) return win(nameOf(one), () => window_('team'), [
        h('div', { class: 'gd-who is-short' }, face(one, { size: 62 }), h('div', null, h('p', null, h('b', null, t`${lv.level} 级`)), progress(lv.need ? lv.into : 1, lv.need || 1, 'is-blue'), skill && h('p', { class: 'gd-who__skill' }, h('i', null, kindIcon(skill)), h('b', null, skill.name)))),
        h('div', { class: 'np-web is-guard' + (free > 0 ? ' is-free' : '') }, radar(ATTR_ORDER.map((id) => ({ id, icon: attrIcon(id), name: ATTRS[id].name, value: attrs[id], text: Math.floor(attrs[id]), add: free > 0 ? attrs[id] + 1 <= cap && (() => { on.guardTrain(one.id, id, 1); sfx('add'); redo(); }) : null })), { full: rules.rimOf(one), bend: 0.8, key: 'g' + one.id, addName: (name) => t`${name}加 1 点`, fullWord: t('满') }), free > 0 && h('b', { class: 'np-points', role: 'img', 'aria-label': t`还有 ${free} 点` }, String(free))),
      ], { low: true, cls: 'gd-window', about: () => [skill && told(kindIcon(skill), skill.name, skillText({ id: one.face, grade: one.grade, more: plus.staff.starPlus(one.up ?? 0, one.grade) })), h('p', null, learns()), lv.need && h('p', null, t`经验 ${lv.into}/${lv.need}`)].filter(Boolean), foot: [btn(t('换人'), { cls: 'is-big', go: () => window_('pick', { index: open.index, id: one.id, tab: null }) }), !SELF_SHOWN && one.gp?.some((n) => n > 0) && btn(t('重新加点'), { cls: 'is-big', go: () => act(on.guardUntrain(one.id)) }), main(t('好了'), () => window_('team'))] });
      return win(nameOf(one), () => window_('team'), [
        h('div', { class: 'gd-who' }, face(one, { size: 62 }), h('div', null, h('p', null, h('b', null, t`${lv.level} 级`), h('small', null, lv.need ? `${lv.into}/${lv.need}` : t('满级'))), progress(lv.need ? lv.into : 1, lv.need || 1, 'is-blue'), skill && h('p', { class: 'gd-who__skill' }, h('b', null, skill.name), h('small', null, skillText({ id: one.face, grade: one.grade, more: plus.staff.starPlus(one.up ?? 0, one.grade) }))))),
        h('div', { class: 'nt-card gd-attrs' }, ATTR_ORDER.map((id) => h('div', null, h('i', null, attrIcon(id)), h('b', null, ATTRS[id].name), progress(attrs[id], cap), h('span', null, String(Math.floor(attrs[id]))), h('button', { class: 'tk-on', type: 'button', disabled: free < 1 || attrs[id] + 1 > cap, 'aria-label': t`${ATTRS[id].name}加 1 点`, onclick: () => { on.guardTrain(one.id, id, 1); sfx('add'); redo(); } }, '+')))),
        h('p', { class: 'gd-note' }, free > 0 ? t`还有 ${free} 点` : t('驻店和守店都会长经验，每级 4 点')),
      ], { low: true, cls: 'gd-window', foot: [btn(t('换人'), { cls: 'is-big', go: () => window_('pick', { index: open.index, id: one.id, tab: null }) }), one.gp?.some((n) => n > 0) && btn(t('重新加点'), { cls: 'is-big', go: () => act(on.guardUntrain(one.id)) }), main(t('好了'), () => window_('team'))] });
    },
    /** Who takes a place: by grade. */
    pick(save) {
      const all = rules.guards(save), grades = [5, 4, 3, 2, 1, 0].filter((g) => all.some(({ grade }) => grade === g)), tab = open.tab ?? grades[0] ?? 0, here = rules.teamOf(save).list.map((one) => one?.id);
      return win(t('谁来守店'), () => window_('team'), [
        grades.length > 1 && seg(grades.map((g) => ({ id: g, name: GRADES[g].letter })), tab, (g) => window_('pick', { ...open, tab: g })),
        all.length ? h('div', { class: 'gd-people' }, all.filter(({ grade }) => grade === tab).map((one) => h('button', { class: 'tk-on' + (one.id === open.id ? ' is-on' : ''), type: 'button', onclick: () => { if (act(on.guardPlace(open.index, one.id))) window_('team'); else toast(t('同一个人最多两位')); } }, face(one, { size: 46 }), h('b', null, nameOf(one)), h('small', null, LOOK_SHOWN ? String(rules.powerOf(one)) : t`${rules.levelOf(one).level} 级 · ${rules.powerOf(one)}`), here.includes(one.id) && (LOOK_SHOWN ? h('i', { class: 'gd-people__on', role: 'img', 'aria-label': t('在守店') }, clay('delivery')) : h('u', null, glyph('check'))))))
          : h('p', { class: 'nt-none' }, t('还没有员工，去「抽卡」请一位')),
      ], { low: true, cls: 'gd-window' });
    },
    fees(save) {
      if (LOOK_SHOWN) {
        const list = rules.feesState(save), show = ({ rm }, value) => (rm ? cash(value) : percent(value));
        return win(t('平台收费'), () => window_(null), h('div', { class: 'gd-toll' }, list.map((one) => h('div', null, h('b', null, one.name), h('p', null, h('span', null, show(one, one.now)), one.next && [h('i', { class: 'nt-then' }), h('strong', null, show(one, one.next.value))]), progress(one.next?.have ?? 1, one.next?.goal ?? 1, 'is-thin')))), { low: true, cls: 'gd-window', about: () => [
          h('ul', { class: 'gd-list6' }, list.filter(({ next }) => next).map(({ name, next }) => h('li', null, h('span', null, name), h('b', null, next.text)))), h('p', null, t`外卖价比店里贵 ${percent(tables.MARKUP - 1)}；另有 ${percent(tables.TAX)} 服务税，照抽成算`)] });
      }
      return win(t('平台收费'), () => window_(null), [h('div', { class: 'nt-card gd-fees' }, rules.feesState(save).map(({ name, now, rm, next }) => { const show = (value) => (rm ? `RM${value.toFixed(2)}` : percent(value)); return h('div', null, h('p', null, h('b', null, name), h('i', { class: 'nt-gap' }), h('b', null, show(now)), next && [h('i', { class: 'nt-then' }, '›'), h('b', { class: 'nt-up' }, show(next.value))]), next ? h('p', null, progress(next.have, next.goal, 'is-thin'), h('small', null, next.text)) : h('small', null, t('已经最低'))); })),
        h('p', { class: 'gd-note' }, t`外卖价比店里贵 ${percent(tables.MARKUP - 1)}；另有 ${percent(tables.TAX)} 服务税，照抽成算`)], { low: true, cls: 'gd-window' });
    },
  };

  /* --------------------------------------------------------------- the run */

  function begin() {
    if (fight) return;
    const save = getSave(), n = Math.min(chosen(), rules.nextStage(save));
    if (!on.guardStart().ok) { sfx('error'); toast(t('今天的券用完了')); return; }
    stage = n; open = null;
    enter(n);
  }
  /** 2.0. When its pictures do not come it can be tried again, with the same ticket. */
  function onRoad(n, how) { fight = lane.start(n, how, () => { stop(); onRoad(n, how); on.deliveryTune(true); }); }
  /** Away before it began: the ticket is given back. */
  function turnBack() { const free = coin > 0; stop(); if (free) { closeSheet(); return; } on.guardBack(); page.render(); toast(t('券还给你了')); }
  function enter(n) {
    if (LANE_SHOWN) onRoad(n, rules.laneUp(getSave(), data, n, seed, on.now())); else build(n, rules.setUp(getSave(), data, n, seed, on.now()));
    on.deliveryTune(true);
    holdTaps(COUNT_OFF);
  }

  /** 金币挑战: the same run, with a boss of its own; it costs nothing to begin, and nothing to leave. */
  function beginCoin(n) { coin = n; newSeed(); bill = null; if (LANE_SHOWN) onRoad(n, plus.coinrun.coinLane(getSave(), data, n, seed, on.now())); else build(n, plus.coinrun.coinSetUp(getSave(), data, n, seed, on.now())); on.deliveryTune(true); holdTaps(COUNT_OFF); }

  const SOUNDS = { disc: 'toss', fling: 'toss', shot: 'plop', flip: 'toss', steps: 'plop', spout: 'pour', hop: 'plop', lance: 'clink', blast: 'toss', roll: 'plop', twister: 'pour', bolt: 'clink', ice: 'clink', ink: 'pour', shell: 'toss', pool: 'pour', pierce: 'toss', vine: 'pour', bounce: 'plop', orbit: 'pour', flame: 'toss', dash: 'toss', crawl: 'clink', bomb: 'toss', arc: 'clink', nova: 'pour', pull: 'pour', rain: 'toss' };
  const LOUD = { toss: 0.34, pour: 0.32, plop: 0.36, clink: 0.4 };

  function build(n, how) {
    const canvas = h('canvas', { class: 'gd-canvas' }), g = { n, still: false, over: 0, picked: 0, last: performance.now(), raf: 0, held: false, sounds: {}, clock: 0, shouts: [], money: 0, speed: speedNow() };
    const view = createGuardView(canvas, { lean, purse: () => (coin ? null : g.purse), got: () => { ui.purse.classList.remove('hit'); void ui.purse.offsetWidth; ui.purse.classList.add('hit'); } });
    const ui = {
      rep: h('i'), repn: h('em'), wave: h('b'), wt: h('i'), money: h('b'), combo: h('b'), comboBar: h('i'), bosses: h('div', { class: 'gd-bosses' }), shout: h('div', { class: 'gd-shout', 'aria-live': 'polite' }), cut: h('div', { class: 'gd-cut-in' }),
      crew: h('div', { class: 'gd-crew' }), dishes: h('div', { class: 'gd-dishes' }), event: h('div', { class: 'gd-event', hidden: true }), hint: h('div', { class: 'gd-hint', hidden: true }), over: h('div', { class: 'gd-over', hidden: true }),
    };
    ui.purse = h('div', { class: 'gd-purse', hidden: !!coin }, clay('coin'), ui.money);      // 金币挑战 pays when it is won, nothing is earned on the way
    ui.comboBox = h('div', { class: 'gd-combo' }, ui.combo, h('span', null, t('连击')), ui.comboBar);
    ui.ult = h('button', { class: 'gd-ult tk-on', type: 'button', onclick: () => { if (g.guard?.useUlt()) hear([]); } }, h('i', { class: 'gd-ult__face' }, h('img', { src: facePicture(how.hero ?? 'chen'), alt: '', draggable: 'false' })), h('b', null, ULTS[how.hero]?.name ?? ''), h('i'));
    ui.wait = h('div', { class: 'gd-wait' }, coin && h('b', null, plus.coinrun.COINRUN.name), h('b', null, t`第 ${n} 关`));
    Object.assign(g, { ui, view, canvas, how });
    fight = g;
    el.className = 'nt gd is-run';
    put([], null, h('div', { class: 'gd-run' }, canvas, h('i', { class: 'gd-tint' }),
      h('header', { class: 'gd-head' }, h('div', { class: 'gd-rep' }, h('b', null, t('信誉')), h('span', null, ui.rep), ui.repn), h('div', { class: 'gd-wave' }, ui.wave, h('span', null, ui.wt))),
      ui.purse, ui.comboBox, ui.bosses, ui.event, ui.shout, ui.hint, ui.cut, ui.crew, how.hero && ui.ult, ui.dishes, goBack(pause, { label: t('暂停'), icon: 'pause', cls: 'is-pause' }), speeds(), ui.wait, ui.over));
    ui.pots = new Map();
    ui.dishes.replaceChildren(...how.menu.map(({ id }) => { const pot = h('div', { class: 'gd-pot' + (id === tables.BASE ? ' is-base' : ' is-wait' + (tables.attacks(id) ? '' : ' is-aid')), style: { '--c': FOOD[id].hex }, ...(tables.attacks(id) ? { onpointerdown: () => { if (g.guard?.thaw(id)) { ring('lid', 0.5, 0.05); const pot = ui.pots.get(id); pot.classList.remove('is-chip'); void pot.offsetWidth; pot.classList.add('is-chip'); return; } showFar(id); } } : {}) }, h('i', { class: 'gd-pot__plate' }), h('i', { class: 'gd-pot__pic' }, dishPic(id)), id === tables.BASE && chief(how.hero), h('span', null, inShort(id, FOOD[id].name)), h('em')); ui.pots.set(id, pot); return pot; }));
    const foes = how.bosses ?? tables.bossesAt(n), kinds = FOES_SHOWN ? tables.crewAt(n) : [...Object.keys(tables.sharesAt(n)).filter((id) => tables.sharesAt(n)[id] > 0), ...(tables.sharesAt(n).group > 0 || foes.some(({ act: does }) => does.split) ? ['mini'] : []), ...(tables.elitesAt(n) ? tables.eliteKinds(n) : []), ...(n >= EVENTS.rich.from ? ['rich'] : [])];
    Promise.all([view.load(foes, kinds, FOES_SHOWN && !coin ? tables.groundAt(n) : 0), new Promise((done) => setTimeout(done, 500))]).then(() => {
      if (fight !== g) return;
      view.resize();
      g.guard = rules.createGuard({ ...how, screen: [canvas.clientWidth, canvas.clientHeight] });
      if (globalThis.__tk) globalThis.__tk.guard = g.guard;      // for the automated play-tests, as in main.js
      purseAt();
      dress(); ui.wait.remove();
      if (getSave().guard.stage === 0) hint(t('自动攻击；点单子更痛'), true);
      g.last = performance.now();
    }).catch(() => { if (fight !== g) return; ui.wait.replaceChildren(h('b', null, t('图片没载到')), btn(t('再试一次'), { cls: 'is-big', go: () => { cancelAnimationFrame(g.raf); build(n, how); } })); });
    // a finger on a dish shows how far it goes
    const showFar = (id) => { const d = g.guard?.state.dishes.find((one) => one.id === id); if (d) view.reachOf(d.far, FOOD[id].hex); };
    // a finger on the ground says where the food goes; it stays there as long as it is down
    const at = (event, tap) => { if (!g.guard || g.guard.state.pick || g.still) return; const box = canvas.getBoundingClientRect(), { x, y } = view.spot((event.clientX - box.left) / seenAs(canvas), (event.clientY - box.top) / seenAs(canvas)); g.guard.aim(x, y, tap); g.point = [x, y]; };
    canvas.addEventListener('pointerdown', (event) => { g.held = true; canvas.setPointerCapture?.(event.pointerId); at(event, true); hint(null); });
    canvas.addEventListener('pointermove', (event) => { if (g.held) at(event, false); });
    for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, () => { g.held = false; });
    sizes.disconnect(); sizes.observe(canvas);
    g.raf = requestAnimationFrame(frame);
  }
  /** How fast it goes: a button over 「暂停」 opens the four of them; those that need a card say so. */
  const speedList = () => rules.speedsOf(getSave(), on.now()), speedNow = () => Math.min(getSettings().guardSpeed ?? 1, speedList().filter(({ open: can }) => can).at(-1).by), needs = (by) => (by > 2 ? t('月卡和终身卡都有，就能 ×3') : t('有月卡或终身卡，就能 ×2'));
  function speeds() {
    const now = h('b', null, `×${speedNow()}`), box = h('div', { class: 'gd-speed' });
    const close = () => { clearTimeout(box.timer); box.classList.remove('is-open'); box.querySelector('nav')?.remove(); };
    const choose_ = ({ by, open: can }) => { if (!can) { sfx('error'); toast(needs(by)); return; } sfx('tap'); fight.speed = by; now.textContent = `×${by}`; setSetting('guardSpeed', by); close(); };
    const show_ = () => { if (box.classList.contains('is-open')) { close(); return; } sfx('tap'); box.classList.add('is-open'); box.append(h('nav', null, speedList().map((one) => h('button', { class: 'tk-on' + (one.by === fight.speed ? ' is-on' : '') + (one.open ? '' : ' is-shut'), type: 'button', onclick: () => choose_(one) }, `×${one.by}`, !one.open && glyph('lock'))))); box.timer = setTimeout(close, 5000); };
    box.append(h('button', { class: 'gd-speed__now tk-on', type: 'button', 'aria-label': t('速度'), onclick: show_ }, now));
    return box;
  }
  const purseAt = () => { const { canvas, ui } = fight, box = canvas.getBoundingClientRect(), at = ui.purse.getBoundingClientRect(), k = seenAs(canvas); fight.purse = at.width ? { x: (at.left - box.left) / k + 12, y: (at.top - box.top) / k + 12 } : null; };
  const sizes = new ResizeObserver(() => { if (!fight?.view.ready) return; fight.view.resize(); purseAt(); fight.place?.(); const state = fight.guard?.state; if (state && (fight.still || state.pick || state.reel)) fight.view.draw(state, 0); });      // a field that stands still is drawn again too

  function dress() {
    const { guard, ui } = fight;
    ui.crew.replaceChildren(...guard.state.crew.map((c) => { const who = rules.skillsOf(getSave()).find(({ id }) => id === c.id)?.one ?? { face: c.id, grade: c.grade }, one = face(who, { size: 42 }); c.node = h('div', { class: 'gd-crew__one' + (c.fusion ? ' is-fused' : '') }, one, h('i')); return c.node; }));
  }
  function hint(text, poke = false) { if (!fight) return; const { hint: box } = fight.ui; box.hidden = !text; box.classList.toggle('is-at', !!poke?.x); if (text) box.replaceChildren(h('span', null, LANE_SHOWN && language() === 'th' ? text.split(' ').map((part) => [h('b', null, part), ' ']) : text), ...(poke ? [h('i', poke.x ? { style: { left: `${poke.x}px`, top: `${poke.y}px` } } : null)] : [])); }
  /** Big words over the fight; one after the other. */
  function shout(words, small = '', long = 1.2, now = false) { if (!fight) return; if (now) fight.shouts = []; if (fight.shouts.length < 2) fight.shouts.push({ words, small, long, t: 0 }); }
  const lesson = (key, words, x, y) => { if (!fight || !on.firstTime(key)) return; hint(words, x === undefined ? false : fight.view.place(x, y)); clearTimeout(fight.hinted); fight.hinted = setTimeout(() => fight && hint(null), 5000); };
  const cutting = () => fight.clock < (fight.cutTill ?? 0);
  function cutIn(c) {
    // one big word at a time: his waits until the one before is gone
    if (LOOK_SHOWN && (cutting() || fight.saying || !fight.ui.hint.hidden)) { fight.nextCut = { c, until: fight.clock + 3 }; return; }
    fight.cutTill = fight.clock + 1.5;
    const { cut } = fight.ui, one = SKILLS[c.id], hex = c.fusion ? '#8A3BE0' : one.hex;
    cut.style.setProperty('--c', hex);
    cut.replaceChildren(face(rules.skillsOf(getSave()).find(({ id }) => id === c.id)?.one ?? { face: c.id, grade: c.grade }, { size: 62 }), h('div', null, h('b', null, c.fusion ? c.fusion.name : one.name), !LOOK_SHOWN && h('span', null, c.fusion ? c.fusion.text : one.text(c.by, c.many))));
    cut.classList.remove('is-on'); void cut.offsetWidth; cut.classList.add('is-on');
  }
  const ring = (name, level = 1, gap = SOUND_GAP) => { const { sounds, clock } = fight; if (clock - (sounds[name] ?? -9) < gap) return; sounds[name] = clock; sfx(name, { level }); };
  const HEARS = {
    send: ({ mode }) => { const name = SOUNDS[mode]; if (name) ring(name, LOUD[name]); },
    done: () => ring('coin', 0.13, 0.17),
    in: ({ bang, x, y }) => { ring('reject', 0.4); if (bang) { ring('error', 0.5); lesson('g:bang', t('它要自爆了，快点它！'), x, y); } if (!LOOK_SHOWN && !getSave().seen.guardDoor) { hint(t('他停在店门口一直打，快打掉他')); on.firstTime('guardDoor'); setTimeout(() => hint(null), 4200); } }, bite: () => { ring('angry', 0.9); on.knock?.(60); },
    wave: ({ n, last, form, fresh: come = [] }) => {
      if (FOES_SHOWN) {      // who is seen for the first time is called by name, with what it fears; afterwards its picture is enough
        const first = come.find((id) => on.firstTime('g:foe-' + id));
        ring('xp', 0.5);
        if (first) shout(KINDS[first].name, tables.FEARS[KINDS[first].fears] ?? '', 1.8, true); else if (form) shout(form.name, '', 1.4, true); else shout(last ? t('最后一回合') : t`第 ${n} 回合`, '', 1.1);
        for (const [id, pot] of fight.ui.pots) pot.classList.toggle('is-right', fight.guard.state.pair.some(([one]) => KINDS[one].fears === FOOD[id].feat));
        return;
      }
      const fresh = n === 1 && !coin && newHere(fight.n); if (LOOK_SHOWN) { if (fresh) shout(KINDS[fresh].name, once('kind-' + fresh, KINDS[fresh].text), 1.8, true); else if (form) shout(form.name, '', 1.4, true); else shout(last ? t('最后一回合') : t`第 ${n} 回合`, '', 1.1); } else if (fresh) shout(t`新的单：${KINDS[fresh].name}`, KINDS[fresh].text, 2, true); else if (form) shout(form.name, form.text, 1.5, true); else shout(t`第 ${n} 回合`, last ? t('最后一回合') : n === 1 ? TRAITS[tables.traitAt(fight.n)].tip : '', n === 1 ? 1.6 : 1.1); ring('xp', 0.5); },
    boss: ({ boss }) => { shout(boss.name, LOOK_SHOWN ? '' : boss.size === 2 ? t('大 boss 来了') : t('小 boss 来了'), 1.5, true); ring('angry', 0.9); bossBars(); },
    // the first who fights from afar: only a finger or a dish with a long reach gets at him
    throw: ({ x, y }) => { ring('toss', 0.22); lesson('g:far', t('它站得远，点它！'), x, y); },
    // the first who flies, calls, blows himself up or stands up again: one sentence at the place, gone by itself
    high: ({ x, y }) => lesson('g:high', t('贴地的菜打不到会飞的'), x, y),
    call: ({ x, y }) => { ring('arrive', 0.3); lesson('g:call', t('它会叫小兵，先打它！'), x, y); },
    bang: () => { ring('angry', 1); on.knock?.(60); }, falls: ({ boss, x, y }) => { ring('lid', boss ? 0.8 : 0.3); lesson('g:rise', t('它还有一条命！'), x, y); },
    rises: ({ boss }) => { ring('angry', boss ? 0.9 : 0.3); if (boss) shout(t('复活！'), '', 1.2, true); },
    knock: () => ring('reject', 0.3),
    // 飞贼 has his hand in the box, and the purse shows it; a snowball on a dish: a finger breaks the ice
    steal: () => { ring('reject', 0.35); const { purse } = fight.ui; purse.classList.remove('is-robbed'); void purse.offsetWidth; purse.classList.add('is-robbed'); lesson('g:steal', t('飞贼偷了金币，快点它！')); },
    regained: () => ring('coin', 0.4, 0.1),
    ice: ({ id }) => { const { canvas, ui } = fight, on_ = ui.pots.get(id).getBoundingClientRect(), of = canvas.getBoundingClientRect(), k = seenAs(canvas); ring('lid', 0.6); if (on.firstTime('g:ice')) { hint(t('冻住了，点它几下！'), { x: (on_.left + on_.width / 2 - of.left) / k, y: (on_.top - of.top) / k + 8 }); clearTimeout(fight.hinted); fight.iced = true; fight.hinted = setTimeout(() => { if (fight) { fight.iced = false; hint(null); } }, 5000); } },
    thaw: () => { ring('perfect', 0.35); if (fight.iced) { clearTimeout(fight.hinted); fight.iced = false; hint(null); } },
    warn: () => { ring('error', 0.8); if (LOOK_SHOWN ? on.firstTime('g:warn') : !getSave().seen.guardBreak) hint(LOOK_SHOWN ? t('点 boss 3 下，打断他') : t('快点他！打中 3 下就打断')); },
    break: () => { shout(t('打断！'), LOOK_SHOWN ? '' : t('boss 倒地，多算一倍'), 1.1, true); ring('perfect', 0.9); on.knock?.(40); on.firstTime('guardBreak'); hint(null); },
    trick: ({ skill, does }) => { shout(skill, LOOK_SHOWN ? '' : does, 1.3, true); ring('angry', 1); on.knock?.(90); hint(null); },
    felled: ({ boss }) => { shout(t('全部签收！'), LOOK_SHOWN ? '' : boss.name, 1.5, true); ring('win', 0.9); on.knock?.([40, 60, 40]); hint(null); },
    boom: ({ n }) => { shout(t('爆单！'), LOOK_SHOWN ? '' : t`${n} 连击，全店疯狂出餐`, 1.4, true); ring('fever', 0.9); on.knock?.([30, 40, 30]); },
    mark: ({ id }) => { shout(t`${GUARD.combo[id]} 连击`, LOOK_SHOWN ? '' : { fast: t('做菜快一成'), slow: t('订单走慢'), twice: t('有时多出一份') }[id], 1); ring('happy', 0.7); },
    life: () => { shout(SHOP.life.name, LOOK_SHOWN ? '' : t('救回来了！'), 1.4, true); ring('fever', 0.9); },
    mixed: ({ name }) => { shout(name, '', 1.6, true); ring('perfect', 1); },
    join: ({ id, gift }) => { shout(FOOD[id].name, LOOK_SHOWN ? '' : gift ? t`上场！还带来「${stepOf(id, gift).name}」` : t('上场！'), gift ? 1.6 : 1.1, true); ring('perfect', 0.8); },
    evolve: ({ name, last }) => { shout(name, LOOK_SHOWN ? '' : t('加强版'), last ? 2 : 1.6, true); ring(last ? 'fever' : 'perfect', 1); if (last) on.knock?.([40, 50, 60]); },
    fused: ({ fusion }) => { shout(fusion.name, LOOK_SHOWN ? once('fuse-' + fusion.id, fusion.text) : t('合体技能！'), 1.7, true); ring('fever', 1); dress(); },
    ult: ({ name, text }) => { shout(name, LOOK_SHOWN ? once('ult', text) : text, 1.4, true); ring('fever', 1); on.knock?.([30, 40, 30]); },
    skill: ({ who }) => { cutIn(who); ring('happy', 0.7); },
    aid: ({ aid }) => ring(aid === 'heal' ? 'lid' : 'add', 0.5),
    event: ({ id }) => { shout(EVENTS[id].name, LOOK_SHOWN ? once('event-' + id, EVENTS[id].text) : EVENTS[id].text, 1.7, true); ring('arrive', 0.9); },
    level: ({ extra, strong, n, open: first }) => deal(extra, strong, n, first), over: ({ won }) => { fight.over = 0.001; ring(won ? 'win' : 'lose', 1); shout(won ? t('守住了！') : t('信誉没了'), '', 1.6, true); hint(null); },
  };
  function hear(events) { fight.view.hear(events); for (const e of events) HEARS[e.type]?.(e); }

  function bossBars() {
    const { guard, ui } = fight;
    ui.bosses.replaceChildren(...guard.state.kings.filter((k) => !k.done).map((k) => { k.bar = h('i'); k.left = h('em'); return h('div', { class: k.boss.size === 2 ? 'is-big' : '' }, h('p', null, h('b', null, k.boss.name), FOES_SHOWN && fearPics(k.boss.fears), k.firm && h('u', null, LOOK_SHOWN ? moreIcon('shield') : t('免疫控制')), k.can?.rises && h('u', { class: 'gd-bosses__life' + (k.risen ? ' is-gone' : '') }, moreIcon('rise')), k.left), h('span', null, k.bar)); }));
    fight.kings = guard.state.kings.filter((k) => !k.done).length;
    ui.purse.classList.toggle('is-low', fight.kings > 0);
    purseAt();
  }

  function frame(now) {
    const g = fight;
    if (!g) return;
    g.raf = requestAnimationFrame(frame);
    const gone = now - g.last, dt = Math.min(0.05, gone / 1000);
    g.last = now;
    if (!g.guard || g.still) return;
    const { state } = g.guard;
    g.clock += dt;
    if (state.pick) { if (g.picked && g.clock - g.picked > 0.45) took(); hud(dt); return; }
    if (g.held && g.point) g.guard.aim(...g.point);
    // faster by the button; while a boss is about to do something it goes at the ordinary pace, so that a finger can keep up
    const by = state.kings.some((k) => k.count > 0 && !k.done) ? 1 : g.speed;
    for (let left = dt * by; left > 1e-6 && !state.pick && !g.over;) { const step = Math.min(0.05, left); left -= step; hear(g.guard.step(step)); if (fight !== g) return; }
    g.view.draw(state, dt * by);
    hud(dt);
    g.view.pace(gone);
    if (g.over) { g.over += dt; if (g.over * 1000 > BILL_AFTER) finish(); }
  }
  const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; }, setVar = (node, name, value) => { if (node[name] !== value) { node[name] = value; node.style.setProperty(name, value); } };
  function hud(dt) {
    const { guard, ui, view } = fight, { state } = guard, sold = (fight.beat = (fight.beat ?? 0) + 1) % 6 === 0 ? guard.result() : null;
    setVar(ui.rep, '--v', `${Math.round((state.rep / state.full) * 200) / 2}%`); setText(ui.repn, number(Math.ceil(state.rep)));
    setText(ui.wave, t`${Math.max(1, state.wave)}/${state.waves} 回合`); setVar(ui.wt, '--v', `${Math.round(state.done * 100)}%`);
    if (sold) fight.sum = LOOK_SHOWN ? (coin ? 0 : (fight.worth ??= rules.purseOf(getSave(), sold.stage))(sold)) : sold.counter + sold.tips;
    fight.money += ((fight.sum ?? 0) - fight.money) * Math.min(1, dt * 7); setText(ui.money, big(Math.round(fight.money)));
    const hot = state.crazy > 0;
    ui.comboBox.classList.toggle('is-on', state.combo >= 5); ui.comboBox.classList.toggle('is-hot', hot); if (!LOOK_SHOWN || state.combo >= 5) setText(ui.combo, String(state.combo)); setVar(ui.comboBar, '--v', `${Math.round(hot ? (state.crazy / GUARD.boom) * 100 : ((state.combo % GUARD.combo.boom) / GUARD.combo.boom) * 100)}%`);
    state.dishes.forEach((d) => { const box = ui.pots.get(d.id); if (box.classList.contains('is-wait')) { box.classList.remove('is-wait'); if (state.t > 0) box.classList.add('is-new'); } setVar(box, '--k', `${Math.round(d.cook * 50) * 2}%`); box.classList.toggle('is-tap', d.tap > 0); box.classList.toggle('is-off', d.off > 0 && !(d.ice > 0)); box.classList.toggle('is-iced', d.ice > 0); if (d.ice > 0) setVar(box, '--ice', String(Math.ceil(d.ice / tables.ICE.long * 3))); if (box.cards !== d.cards) { box.cards = d.cards; setText(box.querySelector('em'), d.cards ? String(d.cards) : ''); if (d.called) setText(box.querySelector('span'), d.called); box.classList.toggle('is-evolved', d.evolved > 0); } if (d.mode === 'hop') { box.next ??= box.appendChild(h('s')); setText(box.next, `×${d.hops + 1 + ((d.turn ?? 0) % 5)}`); } });
    ui.dishes.classList.toggle('is-quick', state.quick > 0 || hot);
    for (const c of state.crew) if (c.node) setVar(c.node, '--k', `${Math.round((1 - Math.max(0, c.t) / c.every) * 100)}%`);
    if (state.ult) { const k = 1 - state.ult.left / state.ult.every; setVar(ui.ult, '--k', `${Math.round(k * 100)}%`); ui.ult.classList.toggle('is-ready', k >= 1); }
    const kings = state.kings.filter((k) => !k.done);
    if (kings.length !== (fight.kings ?? 0)) bossBars();
    for (const k of kings) if (k.bar) { setVar(k.bar, '--v', `${Math.round((k.hp / k.full) * 200) / 2}%`); setText(k.left, `${Math.ceil((k.hp / k.full) * 100)}%`); if (k.risen && !k.told) { k.told = true; k.bar.closest('div').querySelector('.gd-bosses__life')?.classList.add('is-gone'); } }
    const e = state.event;
    if ((e?.id ?? null) !== ui.event.what) { ui.event.what = e?.id ?? null; ui.event.hidden = !e; if (e) ui.event.replaceChildren(h('b', null, EVENTS[e.id].name), h('i')); }
    if (e) setVar(ui.event, '--v', `${Math.round((e.left / e.long) * 100)}%`);
    speak(dt);
    void view;
  }
  /** The big words, one after the other. */
  function speak(dt) {
    const { ui } = fight;
    if (fight.nextCut && !cutting() && !fight.saying && ui.hint.hidden) { const { c, until } = fight.nextCut; fight.nextCut = null; if (fight.clock < until) cutIn(c); }
    const now = LOOK_SHOWN && cutting() && !fight.saying ? undefined : fight.shouts[0];
    if (now !== fight.saying) { fight.saying = now; ui.event?.classList.toggle('is-under', LOOK_SHOWN && !!now); if (now) { ui.shout.replaceChildren(now.words, ...(now.small ? [h('small', null, now.small)] : [])); if (fight.view.call) { ui.shout.style.transform = 'none'; const about = document.createRange(), k = seenAs(fight.canvas), o = fight.canvas.getBoundingClientRect(); about.selectNodeContents(ui.shout); const b = about.getBoundingClientRect(); fight.view.call((b.x - o.x) / k, (b.y - o.y) / k, b.width / k, b.height / k, now.long); } } }
    if (now) { now.t += dt; const a = Math.min(1, now.t / 0.16), z = Math.min(1, Math.max(0, (now.long - now.t) / 0.25)); ui.shout.style.opacity = Math.min(a, z); ui.shout.style.transform = `scale(${2.1 - 1.1 * (1 - (1 - a) ** 3)}) rotate(-5deg)`; if (now.t > now.long) fight.shouts.shift(); } else if (ui.shout.style.opacity !== '0') ui.shout.style.opacity = '0';
  }

  /* ---------------------------------------------------- three cards, take one */

  const FORMS = { hit: (n) => String(Math.round(n)), every: (n) => t`${Math.round(n * 100) / 100} 秒/次`, crit: percent, hurt: (n) => `×${(Math.round(n * 100) / 100)}`, R: (n) => `${Math.round(n * 100)}%`, n: (n) => t`${n} 个`, hops: (n) => t`${n} 下`, burst: (n) => (n < 2 ? t('单发') : t`${n} 连射`), split: (n) => (n ? t`裂成 ${n} 粒` : t('不分裂')), drops: (n) => (n ? t`溅出 ${n} 粒火` : t('不溅射')), flips: (n) => t`打 ${n + 2} 次`, stay: secs, rise: (n) => t`每弹 +${Math.round(n * 100)}%`, swell: (n) => t`每弹 +${Math.round(n * 100)}%`, jolt: percent, shove: percent, mud: percent, far: (n) => t`${tables.metres(n)} 米`, through: (n) => t`${n} 单`, burn: (n) => t`每秒 ${Math.round(n)}`, most: (n) => t`${n} 层`, long: secs, slows: secs, stuns: secs, blinds: secs, lifts: (n) => t`${Math.round(n * 10) / 10} 步`,
    // one after the other, and what the 飞饼 takes
    ...Object.fromEntries(['bits', 'encore', 'widen', 'slam', 'crumbs', 'soak', 'shatter', 'pops', 'swirl', 'whip', 'heavy', 'juice', 'charge', 'thunder', 'zap'].map((stat) => [stat, (n) => `+${Math.round(n * 100)}%`])), halves: (n) => t`${n} 粒`, gush: (n) => `×${Math.round(n * 10) / 10}`, relay: secs, nip: secs, lava: secs, embers: (n) => t`${n} 层` };
  function face_(card) {
    const { state } = fight.guard;
    // 上菜: a dish that is not on yet
    if (card.from === 'join') { const d = FOOD[card.dish], aid = !tables.attacks(card.dish); return { icon: wayIcon(d), once: ['join-' + card.dish, d.does], feat: aid ? { name: ROLES.aid.name, hex: ROLES.aid.hex } : FEATS[d.feat], hex: d.hex, art: dishPic(card.dish), kind: d.way ?? ROLES[d.role].name, name: d.name, says: aid ? [d.does, t`每 ${d.every} 秒一次`] : [d.role === 'burn' ? t`每层 ${grown(card.dish, d.burn)}` : t`攻击 ${grown(card.dish, d.hit)}`, t`${d.every} 秒/次`, t`${tables.metres(d.far)} 米`], first: !aid }; }
    if (card.from === 'mix') { const mix = tables.MIXES[card.mix]; return { icon: featIcon(mix.feat), once: ['mix-' + card.mix, mix.text], tells: mix.text, hex: FOOD[card.mix].hex, art: mixPic(card.mix), kind: mix.name, name: mix.name, to: FORMS[mix.stat](card.to), pips: card.have }; }
    if (card.from === 'last') return { icon: statIcon(card.stat), hex: '#D42F22', art: dishPic(card.dish), kind: tables.LAST[card.dish].name, name: card.name, from: FORMS[card.stat](card.was), to: FORMS[card.stat](card.to), pips: card.have };
    const chained = card.from === 'dish' && tables.CHAINS[card.dish]?.[card.stat];
    if (chained) { const d = state.dishes.find(({ id }) => id === card.dish); return { icon: statIcon(card.stat), once: ['chain-' + card.stat, chained.text], tells: chained.text, feat: FEATS[d.feat], hex: FOOD[card.dish].hex, art: dishPic(card.dish), kind: chained.name, name: d.called ?? FOOD[card.dish].name, to: FORMS[card.stat](card.to), pips: d.cards, change: true, evolves: card.evolves }; }
    if (card.from === 'dish') { const d = state.dishes.find(({ id }) => id === card.dish); return { icon: statIcon(card.stat), feat: FEATS[d.feat], hex: FOOD[card.dish].hex, art: dishPic(card.dish), kind: stepOf(card.dish, card.stat).name, less: stepOf(card.dish, card.stat).less, change: !!CHANGES[card.dish]?.[card.stat], name: d.called ?? FOOD[card.dish].name, from: FORMS[card.stat](card.was), to: FORMS[card.stat](card.to), pips: d.cards, evolves: card.evolves }; }
    if (card.from === 'strong') { const d = state.dishes.find(({ id }) => id === card.dish), two = Object.values(CHANGES[card.dish] ?? {}), i = Object.keys(CHANGES[card.dish] ?? {}).indexOf(card.stat); return { icon: statIcon(card.stat), feat: FEATS[d.feat], hex: FOOD[card.dish].hex, art: dishPic(card.dish), kind: two[i] ? t`${two[i].name}加强` : t('攻击加强'), name: card.name, from: FORMS[card.stat](card.was), to: FORMS[card.stat](card.to), pips: card.have }; }
    if (card.from === 'crew') { const one = SKILLS[card.who], form = one.does === 'heal' ? percent : one.does === 'twice' ? (n) => t`${Math.max(1, Math.round(n))} 轮` : one.does === 'back' ? (n) => t`${Math.round(n * 10) / 10} 步` : ['fire', 'durian', 'whirl'].includes(one.does) ? (n) => `×${Math.round(n * 10) / 10}` : one.does === 'sea' ? (n) => t`每秒 ${Math.round(n)}` : (n) => secs(Math.round(n * 10) / 10); return { icon: kindIcon(one), once: ['crew-' + card.who, one.text(card.was, SKILLS[card.who].many?.[card.grade])], hex: one.hex, art: face(rules.skillsOf(getSave()).find(({ id }) => id === card.who)?.one ?? { face: card.who, grade: card.grade }, { size: 74 }), kind: t('员工技能'), name: one.name, ...(form(card.was) === form(card.to) ? { from: secs(Math.round(card.every[0] * 10) / 10), to: secs(Math.round(card.every[1] * 10) / 10) } : { from: form(card.was), to: form(card.to) }) }; }
    if (card.from === 'fusion') return { icon: moreIcon('star'), once: ['fuse-card-' + card.fusion.id, card.fusion.text], hex: '#8A3BE0', art: h('span', { class: 'gd-two' }, card.fusion.faces.map((id) => face(rules.skillsOf(getSave()).find((one) => one.id === id)?.one ?? { face: id, grade: 0 }, { size: 56 }))), kind: t('合体技能'), name: card.fusion.name, text: card.fusion.text };
    const one = SHOP[card.shop];
    return { icon: shopIcon(card.shop), once: ['shop-' + card.shop, one.what], hex: '#2B7FD8', art: LOOK_SHOWN ? shopIcon(card.shop) : h('img', { src: `${PIC}ticket.webp`, class: 'gd-shopcard', alt: '' }), kind: t('全店'), name: one.name, from: one.what, to: `+${Math.round((['life', 'thick', 'mend', 'crit'].includes(card.shop) ? one.by : one.by - 1) * 100)}%` };
  }
  function deal(extra = false, strong = null, n = 0, first = false) {
    const { guard, ui } = fight, { state } = guard;
    fight.picked = 0; fight.held = false; fight.dealt = performance.now();
    ring('levelup', 0.7);
    ui.over.hidden = false;
    ui.over.classList.toggle('is-gift', extra || !!strong);
    const last = state.pick[0].from === 'last' && tables.LAST[state.pick[0].dish];
    ui.over.classList.toggle('is-last', !!last);
    if (LOOK_SHOWN) { ui.over.replaceChildren(h('h2', null, first ? t('先上哪一道？') : last ? last.name : strong ? t('加强版') : t('选一张'), GROW_SHOWN && info(last ? last.name : t('选一张'), () => [last && told(dishPic(strong), last.name, last.text), ...state.pick.map(aboutCard)].filter(Boolean))), h('div', { class: 'gd-hand is-pic' }, state.pick.map((card, i) => picCard(card, i)))); return; }
    ui.over.replaceChildren(h('h2', null, first ? [t('先上哪一道？'), h('small', null, t('其他的，升级时再上'))] : strong ? [t`${FOOD[strong].name}第 ${n} 张`, h('small', null, t('加强版，再选一张'))] : extra ? t('小 boss 送你一张') : t`升到 ${state.level} 级`), h('div', { class: 'gd-hand' }, state.pick.map((card, i) => {
      const { hex, art, kind, name, from, to, text, says, pips, first: one, evolves, feat, less, change } = face_(card);
      return h('button', { class: `gd-card tk-on is-r${card.rare}` + (card.from === 'join' ? ' is-join' : '') + (evolves ? ' is-evo' : ''), type: 'button', style: { '--c': hex, '--i': String(i) }, onclick: (event) => choose(i, event.currentTarget) },
        h('s', null, card.from === 'join' ? t('上菜') : card.from === 'strong' ? t('加强版') : change ? t('变化') : RARE[card.rare]), h('i', { class: 'gd-card__art' }, art, card.dish === tables.BASE && chief(fight.how.hero)), h('u', null, kind), h('b', null, name), feat && h('em', { style: { '--c': feat.hex } }, feat.name), text ? h('p', { class: 'is-text' }, text) : says ? h('p', { class: 'is-says' }, says.map((line) => h('span', null, line))) : [h('p', null, from), h('p', { class: 'is-to' }, to), less < 1 && h('p', { class: 'is-less' }, t`攻击 −${Math.round((1 - less) * 100)}%`)],
        pips !== undefined && h('span', { class: 'gd-pips' }, Array.from({ length: GUARD.focus.at(-1) }, (_, k) => h('i', { class: (k < pips ? 'is-on' : k === pips ? 'is-now' : '') + (GUARD.focus.includes(k + 1) ? ' is-star' : '') }))), (one || pips !== undefined) && h('var', null, String((pips ?? 0) + 1)), evolves && h('q', null, t('再送加强版三选一')));
    })));
  }
  /** A card in pictures: the dish, what it gets as a picture of its own shape, the name, one line of numbers. What it does is behind the 「！」 over the three (before GROW_SHOWN it stood on it once, the first time it came up). */
  function picCard(card, i) {
    const { hex, art, icon, kind, name, from, to, pips, evolves, less, first, once: said } = face_(card), dish = card.from === 'dish', shop = card.from === 'shop', small = (value) => String(value).replace(/\s*秒\/次$/, t('秒')), words = said && !GROW_SHOWN ? once(...said) : '';
    const comes = GROW_SHOWN && card.from === 'join' && FOOD[card.dish], helps = comes && !tables.attacks(card.dish);      // a dish that comes on: how hard it hits, or how much it helps
    return h('button', { class: `gd-card tk-on is-r${card.rare}` + (evolves || card.from === 'strong' ? ' is-evo' : ''), type: 'button', 'aria-label': `${name} ${kind}`, style: { '--c': hex, '--i': String(i) }, onclick: (event) => choose(i, event.currentTarget) },
      h('i', { class: 'gd-card__art' }, art), !shop && h('i', { class: 'gd-card__way' }, icon), FOES_SHOWN && card.dish && suits(card.dish, fight.n) && h('i', { class: 'gd-card__right', role: 'img', 'aria-label': t('打中它怕的') }, moreIcon('star')), h('b', null, dish ? kind : name),
      words ? h('p', { class: 'is-once' }, words) : to !== undefined && h('p', { class: 'is-num' + (!shop && (/[^\d.,%×+−\s-]/.test(`${small(from ?? '')}${small(to)}`) || (LOOK_SHOWN && `${small(from ?? '')}${small(to)}`.length > 7)) ? ' is-tall' : '') }, !shop && from !== undefined && [h('span', null, small(from)), h('i', { class: 'nt-then' })], h('strong', null, small(to))),
      comes && h('p', { class: 'is-num is-hit' }, h('i', null, helps ? wayIcon(comes) : moreIcon('hit')), h('strong', null, helps ? `+${percent(comes.by)}` : String(grown(card.dish, comes.role === 'burn' ? comes.burn : comes.hit)))),
      less < 1 && h('p', { class: 'is-less' }, h('i', null, moreIcon('hit')), `−${Math.round((1 - less) * 100)}%`),
      pips !== undefined && h('span', { class: 'gd-pips' }, Array.from({ length: GUARD.focus.at(-1) }, (_, k) => h('i', { class: (k < pips ? 'is-on' : k === pips ? 'is-now' : '') + (GUARD.focus.includes(k + 1) ? ' is-star' : '') }))), (first || pips !== undefined) && h('var', null, String((pips ?? 0) + 1)));
  }
  /** What a card does, behind the 「！」 over the three. */
  function aboutCard(card) {
    const { icon, kind, name, from, to, text, tells, says, less } = face_(card), own = card.from === 'dish', d = card.dish && fight.guard.state.dishes.find(({ id }) => id === card.dish), how = { hit: t('打得更痛'), every: t('打得更密'), crit: t('更常暴击'), hurt: t('暴击更痛'), R: t('打得更宽'), far: t('打得更远'), through: t('穿过更多单') }[card.stat];
    return told(icon, own ? `${d?.called ?? FOOD[card.dish].name} · ${kind}` : name, tells ?? text ?? (card.from === 'join' ? FOOD[card.dish].does : card.from === 'crew' ? SKILLS[card.who].text(card.was, SKILLS[card.who].many?.[card.grade]) : card.from === 'shop' ? SHOP[card.shop].what : how), says || to === undefined ? null : from === undefined || card.from === 'shop' ? to : `${from} → ${to}`, less < 1 && t`攻击 −${Math.round((1 - less) * 100)}%`);
  }
  function choose(i, node) {
    if (fight.picked || performance.now() - fight.dealt < CARD_WAIT) return;
    fight.picked = fight.clock; fight.choice = i;
    ring('buy', 0.8, 0);
    for (const one of node.parentElement.children) one.classList.add(one === node ? 'is-chosen' : 'is-gone');
  }
  function took() {
    const { guard, ui, choice } = fight, card = guard.state.pick[choice];
    fight.picked = 0;
    ui.over.hidden = true; ui.over.replaceChildren();
    const res = guard.take(choice);
    if (!res?.evolved && !['fusion', 'join', 'mix'].includes(card.from)) shout(face_(card).name, '', 0.8);
  }

  /** 2.0: the same evening on a road (ui/lane.js); the lobby, the pause and the bill are these here. */
  const lane = LANE_SHOWN ? createLanePage({ el, put, data, icons, plus, on, sfx, toast, getSave, getSettings, setSetting, lean, sizes, fight: () => fight, words: { shout, ring, hint, lesson, speak }, pause, finish, purseAt, film: adKey.first }) : null;

  /* --------------------------------------------------------------- a break */

  function pause() {
    if (fight?.lane && !fight.guard) { turnBack(); return; }
    if (!fight?.guard || fight.over) return;
    fight.still = true; fight.held = false;
    drawPause();
  }
  /** Walking out in the middle: once asked, because the ticket is gone with it. */
  const walkOut = () => { fight.left = true; fight.guard.close(); finish(); };
  function askLeave(onward) {
    const back = () => { box.remove(); drawPause(); }, box = win(t('现在收档？'), back, h('p', { class: 'gd-ask' }, h('i', null, ticketIcon()), t('这张券已经用掉了')), { wide: 300, cls: 'gd-pause', foot: [btn(t('收档'), { cls: 'is-big', go: () => { box.remove(); walkOut(); } }), main(t('继续打'), () => { box.remove(); onward(); })] });
    el.append(box);
  }
  function drawPause() {
    const onward = () => { over.remove(); if (fight) { fight.still = false; fight.last = performance.now(); } };
    const over = win(t('暂停'), onward, [
      h('button', { class: 'nt-card gd-switch tk-on', type: 'button', role: 'switch', 'aria-checked': String(!lean()), onclick: () => { setSetting('effects', lean()); fight.view.resize(); fight.view.draw(fight.guard.state, 0); over.remove(); drawPause(); } }, h('b', null, t('特效')), h('small', null, t('手机会卡就关掉')), h('i', { class: 'gd-knob' })),
    ], { wide: 300, cls: 'gd-pause', foot: [btn(t('离开'), { cls: 'is-big', go: () => { over.remove(); if (coin) { stop(); closeSheet(); return; } if (LOOK_SHOWN) { askLeave(onward); return; } fight.guard.close(); finish(); } }), main(t('继续'), onward)] });
    el.querySelector('.nt-dim')?.remove();
    el.append(over);
  }
  const hidden = () => { if (document.hidden && fight?.guard && !fight.still && !fight.guard.state.pick && !fight.guard.state.reel) pause(); };
  document.addEventListener('visibilitychange', hidden);

  function stop() {
    cancelAnimationFrame(fight.raf);
    sizes.disconnect();
    fight = null;
    on.deliveryTune(false);
  }

  /* -------------------------------------------------------------- the bill */

  function finish() {
    const { guard, canvas, left = false } = fight, result = guard.result(), behind = canvas;
    fight.view.draw(guard.state, 0);
    stop();
    if (coin) { bill = { result, booked: on.coinDone(result) }; holdTaps(700); coinBill(behind); return; }
    const booked = on.guardDone(result);
    newSeed();
    bill = { result, booked, left };
    holdTaps(700);
    showBill(behind);
  }
  /** What 金币挑战 brought: the chest of 土豪老板, the coins, and on with the next stage as long as there are wins left today. */
  function coinBill(behind) {
    const { result: { won, stage: n }, booked: { coins, first, left } } = bill, got = h('b', null, '+0'), onward = won && n < tables.GUARD.stages && left > 0, back = () => { bill = null; closeSheet(); };
    el.className = 'nt gd is-bill';
    put([], null, h('div', { class: 'gd-billpage' }, behind, h('div', { class: 'gd-bill is-coin' + (won ? ' is-won' : '') },
      h('h2', null, won ? t('金币到手！') : t('信誉没了')), h('div', { class: 'gd-coinbox' }, won && rays(), clay(won ? 'chest-open' : 'chest')),
      won ? h('p', { class: 'gd-coins' }, clay('coin'), got) : null, first && coins > 0 && h('p', { class: 'gd-first' }, t`第 ${n} 关首通，三倍金币`), h('p', { class: 'gd-first' }, t`今天还剩 ${left} 次`)),
      h('div', { class: 'nt-foot' }, won && !onward ? main(t('完成'), back) : main(onward ? t('下一关') : t('再来一次'), () => beginCoin(onward ? n + 1 : n))),
      goBack(back)));
    setTimeout(() => { if (got.isConnected && coins > 0) { sfx('coin'); countUp(got, coins); } }, 500);
  }
  function showBill(behind) {
    const { result, booked } = bill, { bill: sum, stars, coins, gifts, staff, places, fees } = booked, save = getSave(), { have } = plus.delivery.ticketState(save, on.now()), { won, stage: n } = result;
    const best = [...result.dealt].sort((a, b) => b.share - a.share)[0], up = staff.filter(({ from, to }) => to > from), got = h('b', null, '+0'), wait = won ? rules.waitsFor(save) : null, onward = won && n < rules.nextStage(save);
    const minus = (name, rm) => rm > 0.004 && h('div', null, h('span', null, name), h('b', null, `−${ringgit(rm)}`));
    // every fee by its name; in the look of a game the page says what they come to, the 「！」 which ones they are
    const feeLines = () => [minus(t('优惠'), sum.deal), minus(t('平台抽成'), sum.kept), minus(t('服务税'), sum.tax), minus(t('广告'), sum.ads), minus(t('排名'), sum.rank), minus(t('骑手补贴'), sum.ride), minus(t('包装盒'), sum.boxes)], charged = sum.deal + sum.kept + sum.tax + sum.ads + sum.rank + sum.ride + sum.boxes;
    // in the look of a game all of it is in the coins that really come: sold − fees + tips + what comes on top = the purse
    const { rate } = tables.stageAt(n), base = coins - booked.extra - booked.bonus, foodIn = Math.round(sum.food * rate), tipsIn = Math.round(sum.tips * rate), feesIn = Math.max(0, foodIn + tipsIn - base);
    const feeParts = () => { const all = [[t('优惠'), sum.deal], [t('平台抽成'), sum.kept], [t('服务税'), sum.tax], [t('广告'), sum.ads], [t('排名'), sum.rank], [t('骑手补贴'), sum.ride], [t('包装盒'), sum.boxes]].filter(([, rm]) => rm > 0.004); let left = feesIn, rest = charged; return all.map(([name, rm], i) => { const part = i === all.length - 1 ? left : Math.round((left * rm) / rest); left -= part; rest -= rm; return taken(name, part); }); };
    const taken = (name, much) => much > 0 && h('div', null, h('span', null, name), h('b', null, `−${big(much)}`)), added = (name, much) => much > 0 && h('div', { class: 'is-plus' }, h('span', null, name), h('b', null, `+${big(much)}`));
    const again = (to) => { bill = null; if (have < 1) { stage = to; page.render(); toast(t('今天的券用完了')); return; } stage = to; begin(); };
    const lobbyAgain = () => { bill = null; if (won) stage = 0; page.render(); };
    el.className = 'nt gd is-bill';
    const stamps = [1, 2, 3].map((i) => h('i', { class: i <= stars ? 'is-on' : '', style: { '--i': String(i) } }, glyph('star')));
    const fare = () => h('span', { class: 'nt-cost' + (have > 0 ? '' : ' is-short') }, h('i', null, ticketIcon()), '1');
    const foot = [h('div', { class: 'nt-foot' }, onward && btn(LANE_SHOWN ? [h('span', null, t('再来一次')), fare()] : t('再来一次'), { cls: 'is-big' + (LANE_SHOWN ? ' has-cost' : ''), go: () => again(n) }), main(onward ? t('下一关') : t('再来一次'), () => again(onward ? n + 1 : n), { cost: fare() })), goBack(lobbyAgain)];
    if (LOOK_SHOWN) {
      // the same bill as after a level: 头家 on the sign, stars, what one takes home; how it adds up behind the 「！」
      const facts = [[result.sent, t('送到')], [result.best, t('最高连击')], [`${result.rounds}/${result.of}`, LANE_SHOWN ? t('波') : t('回合')], [result.late, t('超时'), result.late > 0]], share = best && Math.round(best.share * 100);
      const brought = [booked.exp > 0 && staff.length > 0 && [clay('staff'), booked.exp, t('员工经验')], ...gifts.map((gift) => (gift.what === 'gems' ? [clay('gem'), gift.count, t('钻石')] : [stockIcon(gift.what), gift.count, plus.staff.MATERIALS[gift.what].name]))].filter(Boolean);
      const news = [wait?.stage === n + 1 && ['is-star', t`头家 ${wait.need} 级开第 ${wait.stage} 关`], booked.rage && ['is-red', t`越输越强：下一场攻击 +${percent(booked.rage.to)}`], booked.record && ['is-red', t('连击新纪录')], booked.comer && ['is-red', t`隐藏员工「${plus.staff.legendOf(booked.comer).title}」来了`], up.length > 0 && ['is-green', t`${up.length} 位员工升级`], places.to > places.from && ['is-star', t`多 ${places.to - places.from} 个员工位子`], booked.takes.to > booked.takes.from && ['is-star', t`员工技能可以带 ${booked.takes.to} 个了`], ...fees.map((id) => ['is-green', t`${FEES[id].name}降了`])].filter(Boolean);
      const marks = [0, 1, 2].map(() => h('i', { class: 'nx-star' }, glyph('star')));
      put([], null, h('div', { class: 'gd-billpage' }, behind, h('div', { class: 'nx-hold' }, h('div', { class: 'nx-win nt-win has-sign' + (won ? ' is-won' : '') },
        h('img', { class: 'nx-hero', src: `assets/scenes/hero-${figureOf(save) ?? 'chen'}-${won ? 'good' : 'try'}.webp`, alt: '', draggable: 'false' }),
        h('header', null, h('h2', null, won ? t('守住了！') : bill.left ? t('提早收档') : t('信誉没了'))),
        h('div', { class: 'nx-paper' }, h('div', { class: 'nx-stars' }, marks),
          h('p', { class: 'nx-sum' }, h('i', { class: 'nx-coin' }, clay('coin')), got, info(t('账单'), () => [h('div', { class: 'gd-bill__lines is-list' }, h('div', { class: 'is-plus' }, h('span', null, t('外卖营业额')), h('b', null, `+${big(foodIn)}`)), feeParts(), added(t('小费'), tipsIn), added(t('首次打赢'), booked.bonus), added(t('头家收入加成'), booked.extra)), h('p', null, t('骑手补贴和包装盒，每张单都要付。达到目标，每一项都会降。'))])),
          h('div', { class: 'nt-card nx-facts is-four' }, facts.map(([value, name, bad]) => h('div', { class: bad ? 'is-bad' : '' }, h('b', null, String(value)), h('span', null, name)))),
          best && h('div', { class: 'nx-xp is-dish' }, h('i', null, dishPic(best.id)), h('div', null, h('small', null, best.called ?? FOOD[best.id].name), progress(share, 100, 'is-thin')), h('b', null, `${share}%`)),
          brought.length > 0 && h('ul', { class: 'nx-got' }, brought.map(([icon, many, name]) => h('li', null, h('i', null, icon), h('b', null, `+${many}`), h('small', null, name)))),
          news.length > 0 && h('div', { class: 'nx-notes' }, news.map(([look, words]) => h('span', { class: 'nt-tag ' + look }, words)))))), foot));
      marks.slice(0, stars).forEach((mark, i) => setTimeout(() => { if (mark.isConnected) { mark.classList.add('is-on'); sfx('star'); } }, 300 + i * 260));
      setTimeout(() => { if (got.isConnected) { if (coins > 0) sfx('coin'); countUp(got, coins); } }, 500);
      return;
    }
    put([], null, h('div', { class: 'gd-billpage' }, behind, h('div', { class: 'gd-bill' },
      h('h2', null, won ? t('守住了！') : bill.left ? t('提早收档') : t('信誉没了')), h('div', { class: 'gd-bill__stars' }, stamps),
      h('div', { class: 'gd-bill__facts' }, [[result.sent, t('送到')], [result.best, t('最高连击')], [`${result.rounds}/${result.of}`, t('回合')], [result.late, t('超时'), result.late > 0]].map(([value, name, bad]) => h('div', { class: bad ? 'is-bad' : '' }, h('b', null, String(value)), h('small', null, name)))),
      best && h('div', { class: 'nt-card gd-bill__dish' }, h('i', null, dishPic(best.id)), h('span', null, h('small', null, t('今天的主力')), h('b', null, best.called ?? FOOD[best.id].name)), h('b', null, `${Math.round(best.share * 100)}%`)),
      h('div', { class: 'nt-card gd-bill__money' },
        h('p', null, h('span', null, t('外卖营业额')), info(t('账单'), () => [...[t`外卖价 = 店里的价钱 + ${percent(tables.MARKUP - 1)}。`, t`服务税 ${percent(tables.TAX)}，照平台抽成算。`, t`同样的菜在店里卖：RM ${ringgit(sum.counter)}。`, t('骑手补贴和包装盒，每张单都要付。达到目标，每一项都会降。'), booked.extra > 0 ? t`到手的钱换成金币，再加头家的收入加成 ${booked.extra}。` : null].filter(Boolean).map((line) => h('p', null, line))]), h('i', { class: 'nt-gap' }), h('b', null, `RM ${ringgit(sum.food)}`)),
        h('div', { class: 'gd-bill__lines' }, feeLines(), sum.tips > 0.004 && h('div', { class: 'is-plus' }, h('span', null, t('小费')), h('b', null, `+${ringgit(sum.tips)}`))),
        h('p', { class: 'is-net' }, h('span', null, t('到手')), h('i', { class: 'nt-gap' }), h('b', null, `RM ${ringgit(sum.net)}`))),
      h('ul', { class: 'gd-bill__got' }, h('li', null, h('i', null, clay('coin')), got, h('small', null, t('金币'))), booked.exp > 0 && staff.length > 0 && h('li', null, h('i', null, clay('staff')), h('b', null, `+${booked.exp}`), h('small', null, t('员工经验'))), gifts.map((gift) => (gift.what === 'gems' ? h('li', null, h('i', null, clay('gem')), h('b', null, `+${gift.count}`), h('small', null, t('钻石'))) : h('li', { class: gift.what === 'hireTop' ? 'is-rare' : '' }, h('i', null, stockIcon(gift.what)), h('b', null, `+${gift.count}`), h('small', null, plus.staff.MATERIALS[gift.what].name))))),
      h('div', { class: 'gd-bill__news' }, wait?.stage === n + 1 && h('span', { class: 'nt-tag is-star' }, t`头家 ${wait.need} 级开第 ${wait.stage} 关`), booked.rage && h('span', { class: 'nt-tag is-red' }, t`越输越强：下一场攻击 +${percent(booked.rage.to)}`), booked.record && h('span', { class: 'nt-tag is-red' }, t('连击新纪录')), booked.comer && h('span', { class: 'nt-tag is-red' }, t`隐藏员工「${plus.staff.legendOf(booked.comer).title}」来了`), up.length > 0 && h('span', { class: 'nt-tag is-green' }, t`${up.length} 位员工升级`), places.to > places.from && h('span', { class: 'nt-tag is-star' }, t`多 ${places.to - places.from} 个员工位子`), booked.takes.to > booked.takes.from && h('span', { class: 'nt-tag is-star' }, t`员工技能可以带 ${booked.takes.to} 个了`), fees.map((id) => h('span', { class: 'nt-tag is-green' }, t`${FEES[id].name}降了`)))),
      foot));
    setTimeout(() => { if (got.isConnected) { if (coins > 0) sfx('coin'); countUp(got, coins); } }, 500);
    stamps.slice(0, stars).forEach((_, i) => setTimeout(() => { if (got.isConnected) sfx('star'); }, 300 + i * 260));
  }

  const page = {
    el,
    // the shell draws again after every change of the save: a run and a bill stay as they are
    render(params = null) { if (el.hidden) coin = params?.coin ?? 0; if (!fight && !bill && !coin) lobby(); },
    opened() { bill = null; open = null; stage = 0; newSeed(); on.guardLook(); loadGuardArt().catch(() => {}); if (coin) beginCoin(coin); else page.render(); },
    // left half way (another page was opened): what was sent counts
    closed() { if (fight) { const { guard, lane: road } = fight; stop(); if (road && !guard && !coin) on.guardBack(); if (guard && !coin) { guard.close(); on.guardDone(guard.result()); } } bill = null; open = null; coin = 0; },
    get fight() { return fight; },
  };
  return page;
}
