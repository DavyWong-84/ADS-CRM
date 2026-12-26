// What skills, bags and the rest add to the ordinary menus: a tag
// on the levels that bring something new, the notes and the skill shelf on a level's card,
// and the packets' contents on the bill. menus.js asks for each piece where it belongs.
import { h, glyph, rm, prefersLessMotion } from './dom.js';
import { levelNumber, chestState, roundsDone } from '../game/growth.js';
import { button, coins, infoWindow } from './parts.js';
import { skillIcon, temperIcon, bagIcon, coinIcon, packetIcon, shardIcon } from './skillicons.js';
import { cameTo } from '../game/save.js';
import { dishIcon } from './dishes.js';
import { LAYOUTS, layoutFrom } from '../game/layouts.js';
import { layoutPicture } from './layouts.js';
import { staminaIcon, homeIcon, pieceIcon, chestIcon, stockIcon, monthIcon } from './lifeicons.js';
import { bar, giftParts } from './lifeparts.js';
import { topBar, billScene, redButton, fitted } from './levelpages.js';
import { t } from '../lang/lang.js';

export function createPlusMenus({ data, icons, on, getSave, show, closeSheet, toast, sfx, giftLabel, plus, levelUp }) {
  const { SKILLS, TEMPERS, PACKET, BAG, GRADES, GREET, REGULARS, ENDLESS, MAX_EXTRA_USES, LOOK_SLOTS } = plus.powers;
  const { newIn, openSkills, levelSkills, broughtSkills, bringLimit, skillInfo, bagSize, canGrow, endlessLevel, endlessOpen, endlessRecord } = plus.collection;
  const { LEVELS_IN_ROUND, LEVELS_IN_VENUE } = plus.balance;
  // the first level that can be played once the first 不打烊 is open
  const FIRST_LEVEL = data.STAGES[data.STAGE_ORDER[0]].levels[0].id, SHOP_FROM = data.STAGES[data.STAGE_ORDER[1]].levels[0].id;      // the first venue is done: it trades
  const ENDLESS_FROM = data.STAGES[data.STAGE_ORDER[0]].levels[ENDLESS.openAfter].id;
  // extra uses chosen on the card of a level; paid for when that level starts (main.js)
  let shelfLevel = null, bought = {};
  const owing = () => Object.entries(bought).reduce((sum, [id, count]) => sum + count * SKILLS[id].price, 0);

  const heart = () => h('i', { class: 'tks-heart' });
  const titleBadge = () => h('p', { class: 'tks-trial' }, t('试玩版'));

  /* -------------------------------------------------------------------- map */
  // On a level's plate: what appears there for the first time.
  function plateTag(level) {
    const fresh = newIn(level.id);
    const [icon, text] = fresh.skill ? [skillIcon(fresh.skill), SKILLS[fresh.skill].name]
      : fresh.temper ? [temperIcon(fresh.temper), t`${TEMPERS[fresh.temper].name}的客人`]
        : fresh.bag ? [bagIcon(), t('福袋')] : fresh.craft ? [glyph('star'), t('合成食材')]
          : fresh.greet ? [glyph('star'), GREET.name] : fresh.regulars ? [heart(), REGULARS.name] : [];
    // a round badge on the corner of the tile; what it stands for is on the level's card
    return text ? h('span', { class: 'tks-platetag', role: 'img', 'aria-label': text, title: text }, icon) : null;
  }

  /* --------------------------------------------------------------- 不打烊 */
  const lives = () => h('span', { class: 'tks-lives' }, Array.from({ length: ENDLESS.strikes }, heart));
  const recordText = ({ money, served }) => (money > 0 ? t`最高 ${rm(money, 0)} · ${served} 位客人` : t('还没有纪录'));

  const endlessFrom = (stageId) => levelNumber(data, stageId, ENDLESS.openAfter - 1);
  // Beside the stars of a venue: the 小丑卡 that all of them bring, pale until then.
  const jokerPrize = (got) => h('button', { class: 'tks-joker tk-on' + (got ? ' is-got' : ''), type: 'button', 'aria-label': t('A 级小丑卡'), onclick: () => { sfx('tap'); toast(got ? t('90 颗星拿满，A 级小丑卡已经拿到') : t('90 颗星拿满，送 1 张 A 级小丑卡')); } }, stockIcon('jokerA'));
  function endlessPlate(stageId) {
    const open = endlessOpen(getSave(), stageId, data);
    return h('button', {
      class: 'tks-endless tk-on' + (open ? '' : ' is-locked'), type: 'button',
      onclick: () => (open ? show('intro', { level: endlessLevel(stageId, data, on.now()) }) : toast(t`先在第 ${endlessFrom(stageId)} 关拿到一颗星`)),
    },
      h('span', { class: 'tks-endless__name' }, ENDLESS.name),
      h('span', { class: 'tks-endless__body' }, h('b', null, open ? recordText(endlessRecord(getSave(), stageId)) : t`第 ${endlessFrom(stageId)} 关过了就开`), h('small', null, t('客人没有完，越来越快'))),
      open ? lives() : glyph('lock'));
  }

  const endlessBoard = (level, stage) => h('div', { class: 'tk-board' },
    h('p', { class: 'tk-board__no' }, t`${stage.name} · 挑战`),
    h('h2', { class: 'tk-board__name', style: fitted(level.name) }, level.name),
    h('p', { class: 'tks-endless__record' }, recordText(endlessRecord(getSave(), stageIdOf(level)))),
    h('p', { class: 'tk-board__meta' }, ENDLESS.line));
  const stageIdOf = (level) => level.id.replace(/-endless$/, '');

  function endlessBill({ level, stage, run, reward, gifts, gained }) {
    const time = Math.round(run.time), minutes = Math.floor(time / 60), seconds = time % 60;
    const line = (label, value) => h('div', { class: 'tk-bill__line' }, h('dt', null, label), h('i'), h('dd', null, value));
    return h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
      h('div', { class: 'tk-bill' },
        h('div', { class: 'tk-bill__head' }, h('b', null, ENDLESS.name), h('span', null, t('收档单'))),
        h('p', { class: 'tk-bill__level' }, stage.name),
        h('p', { class: 'tk-bill__verdict' }, reward.newBest && reward.before.money > 0 ? t('破纪录了，头家厉害！') : reward.newBest ? t('第一个纪录，写上去了！') : run.served === 0 ? t('一碟都还没上，再来！') :  t`离纪录还差 ${rm(reward.before.money - Math.round(run.money), 0)}`),
        h('dl', { class: 'tk-bill__lines' },
          line(t('撑了'), minutes ? t`${minutes} 分 ${seconds} 秒` : t`${seconds} 秒`),
          line(t('上菜'), t`${run.served} 位`),
          line(t('刚刚好'), t`${run.perfects} 份`),
          run.bestCombo >= 2 && line(t('最高连击'), `×${run.bestCombo}`),
          line(t('以前最高'), reward.before.money > 0 ? rm(reward.before.money, 0) : '—')),
        h('div', { class: 'tk-bill__total' }, h('span', null, t('收入')), h('b', null, rm(run.money))),
        h('div', { class: 'tk-bill__coins' }, h('span', null, t('金币')), h('i', { class: 'tk-coin' }), h('b', null, `+${reward.coins}`),
          reward.newBest && h('span', { class: 'tk-stamp tk-stamp--big tk-bill__best' }, t('新纪录'))),
        h('p', { class: 'tks-billnote' }, t`${ENDLESS.name}：收入的 ${Math.round(ENDLESS.coinShare * 100)}% 换成金币`),
        billLife(reward, gained),
        billGifts(gifts)),
      h('div', { class: 'tk-actions' },
        button(t('再来一次'), { variant: 'red', icon: 'retry', cls: 'tk-btn--big', onclick: () => on.retry() }),
        h('div', { class: 'tk-actions__row' },
          button(t('主页'), { variant: 'paper', icon: 'home', onclick: () => on.toHome() })))));
  }

  /** The same in the bright look (levelpages.js): [bar, page, buttons]. */
  function brightEndlessBill({ level, stage, run, reward, gifts, gained }, later) {
    const time = Math.round(run.time), minutes = Math.floor(time / 60), seconds = time % 60, before = reward.before.money, coinsGot = h('b', null, '+0');
    const line = (name, value) => h('div', { class: 'tkb-line' }, h('span', null, name), h('b', null, value)), name = `${stage.name} · ${ENDLESS.name}`;
    later(() => { if (reward.coins > 0) sfx('coin'); countUp(coinsGot, reward.coins); }, 500);
    const best = Object.entries(run.dishes ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? level.recipes[0], share = before > 0 ? Math.min(100, Math.floor((run.money / before) * 100)) : 100;
    return [topBar(t('收档啦'), { label: t('主页'), icon: 'home', go: () => on.toHome() }),
      h('div', { class: 'tk-scroll' },
        billScene({ who: plus.hero.figureOf(getSave()), dish: best, stars: run.served > 0 ? 1 : 0 }),
        h('div', { class: 'tkb-sheet' },
          h('div', { class: 'tkb-receipt' },
            h('h3', { style: fitted(name) }, name),
            h('div', { class: 'tkb-line is-sum' }, h('span', null, t('收入')), reward.newBest && h('em', { class: 'tkb-best' }, t('新纪录')), h('b', null, rm(run.money, 0))),
            before > 0 && !reward.newBest && h('div', { class: 'tkb-near' }, h('span', null, t`离纪录还差 ${rm(Math.max(1, before - Math.round(run.money)), 0)}`), h('div', { class: 'tkb-near__bar' }, h('i', { style: { '--share': share + '%' } }), h('b', null, share + '%'))),
            h('div', { class: 'tkb-counts' }, line(t('撑了'), minutes ? t`${minutes} 分 ${seconds} 秒` : t`${seconds} 秒`), line(t('上菜'), t`${run.served} 位`), line(t('刚刚好'), t`${run.perfects} 份`))),
          h('div', { class: 'tkb-got' }, h('div', { class: 'tkb-got__coins' }, h('i', { class: 'tk-coin' }), coinsGot), billLife(reward, gained, later)),
          billGifts(gifts))),
      h('div', { class: 'tkb-foot is-bill' }, redButton(t('再来一次'), () => on.retry()))];
  }

  /* ----------------------------------------------------------- level card */
  /** What a level costs, on the button that starts it. */
  const levelPrice = () => h('span', { class: 'tks-price5', 'aria-label': t`体力 ${plus.daily.STAMINA.level}` }, staminaIcon(), String(plus.daily.STAMINA.level));

  const note = (tag, icon, name, sub, text) => h('div', { class: 'tk-note tks-note' },
    h('span', { class: 'tk-note__tag' }, tag),
    h('div', { class: 'tk-note__head' }, h('span', { class: 'tks-note__icon' }, icon),
      h('div', null, h('h3', { class: 'tk-note__name' }, name), sub && h('p', { class: 'tk-note__sub' }, sub))),
    h('p', { class: 'tk-note__text' }, text));

  function newNote(level) {
    const fresh = newIn(level.id);
    if (fresh.skill) return note(t('新技能'), skillIcon(fresh.skill), SKILLS[fresh.skill].name, null, SKILLS[fresh.skill].line(skillInfo(getSave(), fresh.skill).value));
    if (fresh.temper) return note(t('新客人'), temperIcon(fresh.temper), TEMPERS[fresh.temper].name, null, TEMPERS[fresh.temper].line);
    if (fresh.bag) return note(t('新玩意'), bagIcon(), t('福袋'), t`在主页，${bagSize(getSave(), data).price} 金币抽一包`, t('里面有金币、技能碎片、食材卡，还有镬和时装的碎片。'));
    if (fresh.greet) return note(t('新玩意'), h('span', { class: 'tks-helpsay' }, t('马上来！')), GREET.name, null, GREET.line);
    if (fresh.regulars) return note(t('新客人'), heart(), REGULARS.name, Object.values(REGULARS.people).map((person) => person.name).join(t('、')), REGULARS.line);
    if (fresh.craft) return note(t('新玩意'), glyph('star'), t('合成食材'), t('在主页的「后厨」里'), t`${GRADES[1].need} 张一样的食材卡，合成「${GRADES[1].name}」：用到它的菜，以后都卖贵一点。`);
    const layout = layoutFrom(level.id);
    if (layout) return note(t('新阵型'), layoutPicture(layout, data.STAGES[level.id.split('-')[0]]), LAYOUTS[layout].name, null, t('点「摆食材」就能换，每间店可以摆得不一样。'));
    return null;
  }

  // One skill comes along, two with a 月卡: a tap chooses it. Below: one more use of it for this level.
  function shelf(level, rerender) {
    const save = getSave(), ids = levelSkills(level.like ?? level.id, data);
    if (!ids.length) return null;
    // another level, or the coins went elsewhere meanwhile: chosen afresh
    if (shelfLevel !== level.id || owing() > save.coins) { shelfLevel = level.id; bought = {}; }
    const taken = broughtSkills(save, level, data, on.now()), limit = bringLimit(save, on.now()), left = save.coins - owing();
    const buy = (id) => {
      const extra = bought[id] ?? 0, { price, name } = SKILLS[id];
      if (extra >= MAX_EXTRA_USES) return h('span', { class: 'tks-shelf__full' }, t('带满了'));
      return h('button', { class: 'tks-shelf__buy tk-on' + (left < price ? ' is-poor' : ''), type: 'button', 'aria-label': t`多带一次${name}，${price} 金币`,
        onclick: () => {
          if (left < price) { sfx('error'); toast(t`金币不够，还差 ${price - left}`); return; }
          sfx('buy');
          bought[id] = extra + 1;
          rerender();
        } }, h('span', { class: 'tks-shelf__small' }, skillIcon(id)), h('b', null, `+${SKILLS[id].passive ? skillInfo(save, id).value : 1}`), coinIcon(), String(price));
    };
    const choose = (id) => () => {
      if (taken.includes(id)) return;
      const save = getSave(), wish = { ...save, kit: { ...save.kit, bring: [...save.kit.bring.filter((one) => one !== id), id] } };
      if (!broughtSkills(wish, level, data, on.now()).includes(id)) { sfx('error'); toast(t`第一次玩这关，先试新技能「${SKILLS[newIn(level.id).skill].short}」`); return; }
      on.bringSkill(id);
      const now = broughtSkills(getSave(), level, data, on.now());
      for (const one of Object.keys(bought)) if (!now.includes(one)) delete bought[one];
      sfx('tap');
      rerender();
    };
    return h('div', { class: 'tks-shelf' },
      h('div', { class: 'tks-shelf__head' }, h('b', null, t`带 ${limit} 个技能`),
        plus.pass.offered(save, data) && plus.cards.cardExtras(save, on.now()).skills === 0 && ids.length > limit && h('button', { class: 'tks-shelf__more tk-on', type: 'button', onclick: () => { sfx('tap'); show('pass'); } }, monthIcon(), t('月卡 +1')),
        coins(left)),
      h('ul', { class: 'tks-shelf__row' }, ids.map((id) => {
        const has = taken.includes(id);
        return h('li', { class: 'tks-shelf__item' + (has ? ' is-taken' : '') },
          h('button', { class: 'tks-shelf__pick tk-on', type: 'button', 'aria-pressed': String(has), 'aria-label': SKILLS[id].name, onclick: choose(id) },
            h('span', { class: 'tks-shelf__icon' }, skillIcon(id), h('b', null, `×${(skillInfo(save, id).uses + (bought[id] ?? 0)) * (SKILLS[id].passive ? skillInfo(save, id).value : 1)}`)),
            h('span', { class: 'tks-shelf__name' }, SKILLS[id].short),
            has && h('i', { class: 'tks-shelf__tick' }, glyph('check'))));
      })),
      h('div', { class: 'tks-shelf__buys' }, taken.map(buy)));
  }

  // 小抄, on the card of a level: which of its dishes get the blue numbers. A tap changes it; a card brings one more.
  function sheets(level, rerender) {
    const save = getSave(), now = on.now(), { count } = plus.cheatsheet.sheetCount(save, now);
    if (!count) return null;
    const has = plus.cheatsheet.sheetsFor(save, level, now, data), all = has.length === level.recipes.length;
    const more = plus.pass.offered(save, data) ? plus.cards.cardsState(save, now).filter((card) => !card.on && !all) : [];
    return h('div', { class: 'tks-sheets' },
      h('div', { class: 'tks-sheets__head' }, h('b', null, t('小抄')), h('span', null, t('要下的料会变蓝'))),
      h('div', { class: 'tks-sheets__row' },
        level.recipes.map((id) => h('button', { class: 'tks-sheets__dish tk-on' + (has.includes(id) ? ' has' : ''), type: 'button', 'aria-pressed': String(has.includes(id)), onclick: () => { if (!has.includes(id) && on.takeSheet(id, level).ok) rerender(); } },
          dishIcon(data, icons, { recipe: id, mods: [] }), h('b', null, data.RECIPES[id].name), has.includes(id) && h('i', null, glyph('check')))),
        more.length > 0 && h('button', { class: 'tks-sheets__more tk-on', type: 'button', onclick: () => { sfx('tap'); show('pass'); } }, more.map(({ id }) => h('span', null, h('b', null, '+1'), id === 'life' ? t('终身卡') : t('月卡'))))));
  }

  // The bright card of a level: skills and 小抄 as two buttons that show what comes along. A tap opens the choice,
  // so that the card itself stays one page.
  function kit(level, host) {
    const row = h('div', { class: 'tkb-kit' });
    let open = null, content = null;
    const parts = {
      skills: [t('技能'), shelf, () => broughtSkills(getSave(), level, data, on.now()).map((id) => h('span', { class: 'tkb-kit__skill' }, skillIcon(id), h('b', null, `×${(skillInfo(getSave(), id).uses + (bought[id] ?? 0)) * (SKILLS[id].passive ? skillInfo(getSave(), id).value : 1)}`)))],
      sheets: [t('小抄'), sheets, () => plus.cheatsheet.sheetsFor(getSave(), level, on.now(), data).map((id) => h('span', { class: 'tkb-kit__sheet' }, dishIcon(data, icons, { recipe: id, mods: [] }), h('b', null, '123')))],
    };
    const redraw = () => {
      row.replaceChildren(...Object.entries(parts).flatMap(([id, [name, full, small]]) => (full(level, redraw) ? [h('button', { class: `tkb-kit__one is-${id} tk-on`, type: 'button', onclick: () => { sfx('tap'); open = id; content = h('div', { class: 'tkb-kit__in' }, full(level, redraw)); infoWindow(host(), name, content); } }, h('b', null, name), small(), glyph('next'))] : [])));
      if (open && content?.isConnected) content.replaceChildren(parts[open][1](level, redraw) ?? '');
    };
    redraw();
    return row.childElementCount ? row : null;
  }

  /** The extra uses chosen on the card of this level, and their price; asked for once, when the level starts. */
  function takeBought(levelId) {
    if (shelfLevel !== levelId) bought = {};
    const taken = { uses: bought, price: owing() };
    shelfLevel = null;
    bought = {};
    return taken;
  }

  /* ------------------------------------------------------------------- bill */
  // What the level brought outside the kitchen: the share from the clothes, experience, tasks done,
  // a venue that trades from now on (life.js finished).
  // A number that runs up to its value, as coins and experience do on the bill.
  function countUp(el, to, text = (n) => `+${n}`, ms = 750) {
    if (prefersLessMotion() || to <= 0) { el.textContent = text(to); return; }
    const from = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - from) / ms);
      el.textContent = text(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // What a level brought besides the coins. Experience comes first: its bar stands where it stood before
  // the level and fills before the player's eyes; at a new level it runs full, the number of the level
  // turns over and the whole screen cheers (ui.js levelUp). `later` is the bill's timer, cancelled when it is left.
  const XP_AT_MS = 1500, XP_FULL_MS = 700;
  function billLife(reward, gained, later = (fn, ms) => setTimeout(fn, ms)) {
    if (!gained) return null;
    const save = getSave(), after = plus.hero.heroLevel(save), before = plus.hero.heroLevel({ hero: { xp: Math.max(0, save.hero.xp - gained.xp) } });
    const share = ({ into, need }) => `${need ? Math.min(100, (into / need) * 100) : 100}%`;
    const label = h('b', null, t`头家 ${before.level} 级`), amount = h('span', { class: 'tkl-bill__gain' }, t`经验 +${0}`), xpBar = bar(0, 1), fill = xpBar.firstChild;
    const row = h('div', { class: 'tkl-bill__xp' }, homeIcon('hero'), label, xpBar, amount);
    fill.style.width = share(before);
    later(() => {
      row.classList.add('is-gaining');
      sfx('xp');
      countUp(amount, gained.xp, (n) => t`经验 +${n}`);
      if (after.level === before.level) { fill.style.width = share(after); return; }
      fill.style.width = '100%';
      later(() => {
        row.classList.add('is-up');
        label.textContent = t`头家 ${after.level} 级`;
        fill.style.transition = 'none';
        fill.style.width = '0%';
        void fill.offsetWidth;
        fill.style.transition = '';
        fill.style.width = share(after);
        levelUp(after.level, gained.points);
      }, XP_FULL_MS);
    }, XP_AT_MS);
    return h('div', { class: 'tkl-bill' },
      row,
      gained.tasks.length > 0 && h('p', { class: 'tkl-bill__line' }, homeIcon('daily'), t`每日任务完成 ${gained.tasks.length} 个`),
      gained.opened.map((id) => h('p', { class: 'tkl-bill__line' }, homeIcon('shop'), t`「${data.STAGES[id].name}」开张了！`)),
      gained.presents?.length > 0 && h('p', { class: 'tkl-bill__line tks-billchest' }, homeIcon('daily'), h('b', null, t('开通礼')), gained.presents.map((gift) => h('span', { class: 'tks-gifts__item' }, giftParts(data, gift)))),
      billChest(gained.chest));
  }

  /* ------------------------------------------------- the rounds of a venue */
  // What the three parts of a chest hold (collection.js CHEST), and what came out of one.
  const CHEST_HOLDS = [() => coinIcon(), () => shardIcon('freeze'), () => pieceIcon('wok')];
  const chestGift = (gift) => (gift.kind === 'coins' ? [coinIcon(), t`金币 +${gift.amount}`]
    : gift.kind === 'pieces' ? [pieceIcon(gift.slot), t`${LOOK_SLOTS[gift.slot].name}碎片 ×${gift.count}`]
    : gift.kind === 'stock' ? [stockIcon(gift.id), `${plus.staff.MATERIALS[gift.id].name} ×${gift.count}`] : giftLabel(gift));
  // how to get more out of it, in one line
  const chestAdvice = (slot, state) => (state.got === 0 ? t`这 ${slot.levels.length} 关都过了就开第 1 格`
    : state.next === null ? t('三格都开了') : t`再 ${state.next - state.stars} 颗星，开第 ${state.got + 1} 格`);

  /** The card after every third level of the second and third round: a chest that opens part by part, with the stars of those levels. */
  /** The same chest on the street of the level page: how often it was opened, and what a tap says. */
  const chestOf = (slot) => { const state = chestState(getSave(), slot); return { got: state.got, go: () => { sfx('tap'); toast(`${t('宝箱')} · ${chestAdvice(slot, state)}`); } }; };
  function chestCard(slot) {
    const state = chestState(getSave(), slot);
    return h('button', { class: 'tks-chest tk-on' + (state.got ? '' : ' is-waiting') + (state.next === null ? ' is-done' : ''), type: 'button', onclick: () => toast(`${t('宝箱')} · ${chestAdvice(slot, state)}`) },
      h('span', { class: 'tks-chest__pic' }, chestIcon(state.got ? 'open' : 'shut')),
      h('span', { class: 'tks-chest__body' },
        h('span', { class: 'tks-chest__parts' }, CHEST_HOLDS.map((icon, i) => h('i', { class: i < state.got ? 'is-got' : '' }, icon(), i < state.got && glyph('check')))),
        h('span', { class: 'tks-chest__line' }, h('b', null, t('宝箱')), ' · ', chestAdvice(slot, state))),
      h('span', { class: 'tk-count' }, glyph('star'), `${state.stars}/${slot.levels.length * 3}`));
  }

  function billChest(chest) {
    if (!chest) return null;
    if (chest.gifts.length) return h('p', { class: 'tkl-bill__line tks-billchest' }, chestIcon('open'), h('b', null, t('宝箱开了')), chest.gifts.map((gift) => h('span', { class: 'tks-gifts__item' }, chestGift(gift))));
    return chest.state.next === null ? null : h('p', { class: 'tkl-bill__line' }, chestIcon('shut'), t`宝箱 ${chest.state.stars}/${chest.slot.levels.length * 3} 颗星：${chestAdvice(chest.slot, chest.state)}`);
  }

  /** The card behind the last level of a round: how far the venue is from trading; behind the last round, that it does. */
  function roundCard(stageId, round) {
    const done = roundsDone(getSave(), stageId) > round, last = levelNumber(data, stageId, LEVELS_IN_VENUE - 1), left = LEVELS_IN_VENUE - (round + 1) * LEVELS_IN_ROUND;
    const shop = plus.business.shopState(getSave(), stageId, on.now());
    const [name, line] = left > 0
      ? [done ? t`第 ${round + 1} 轮打完了` : t`第 ${round + 1} 轮`, t`过了第 ${last} 关，这间店就在主页开张`]
      : [done ? t('开张了') : t('开张营业'), done && shop ? t`现在每小时 ${shop.hour} 金币，到主页收钱` : t`过了第 ${last} 关，这间店就在主页开张：每小时都有金币`];
    const opens = left === 0 && done;
    return h('button', { class: 'tks-roundcard tk-on' + (done ? ' is-done' : ''), type: 'button', onclick: () => (opens ? on.toHome() : toast(left > 0 ? line : t`先过第 ${last} 关`)) },
      h('span', { class: 'tks-roundcard__pic' }, homeIcon('shop')),
      h('span', { class: 'tks-roundcard__body' }, h('b', null, name), h('small', null, line)),
      glyph(opens ? 'next' : done ? 'check' : 'lock'));
  }

  // What the red packets of the run held, sums per thing.
  function billGifts(gifts) {
    const sums = new Map();
    for (const gift of gifts ?? []) {
      if (gift.kind === 'use') continue;        // used up in the level
      const key = gift.kind + (gift.skill ?? gift.ingredient ?? '');
      const sum = sums.get(key);
      if (!sum) sums.set(key, { ...gift });
      else if (gift.kind === 'money') sum.amount += gift.amount;
      else sum.count += gift.count;
    }
    if (!sums.size) return null;
    return h('div', { class: 'tks-gifts' }, h('span', { class: 'tks-gifts__title' }, t('红包里有')),
      [...sums.values()].map((gift) => h('span', { class: 'tks-gifts__item' }, giftLabel(gift))));
  }

  // The one button on the bill for what can be improved right now; the next thing takes its place
  // once that is done, and it goes when nothing is left.
  let billGrow = null;
  function growthNow() {
    const save = getSave();
    if (plus.hero.freePoints(save) > 0 && cameTo(save, 'hawker-3', data)) return { id: 'points', label: t`有 ${plus.hero.freePoints(save)} 点属性还没加`, go: () => show('hero') };
    if (canGrow(save, data)) return { id: 'album', label: t('收藏里有东西可以升'), go: () => show('album') };
    const slot = Object.keys(LOOK_SLOTS).find((one) => plus.hero.gearState(save, one).next?.ready);
    return slot ? { id: slot, label: t`${LOOK_SLOTS[slot].name}可以升级了`, go: () => show('hero', { slot }) } : null;
  }
  function growButton() {
    const now = growthNow();
    billGrow = now && { id: now.id + now.label, el: button(now.label, { variant: 'paper', icon: 'star', cls: 'tk-btn--small', onclick: now.go }) };
    return billGrow && billGrow.el;
  }
  function refreshGrowButton() {
    const now = growthNow();
    if (!billGrow || (now && billGrow.id === now.id + now.label)) return;
    const { el } = billGrow, fresh = growButton();
    if (fresh) el.replaceWith(fresh); else el.remove();
  }

  /* ------------------------------------------------------------------- help */
  const helpPicture = (...content) => h('div', { class: 'tks-helppic' }, content);
  /** One step for each thing the player has reached: a beginner is not told about what comes later. */
  const helpSteps = () => [
    { from: FIRST_LEVEL, home: true, picture: helpPicture(staminaIcon()), title: t('开档要体力'), text: t`每一关用 ${plus.daily.STAMINA.level} 点体力，1 分钟回 1 点，关掉游戏也照样回。每天还有免费礼物，里面有体力。` },
    { from: 'hawker-3', home: true, picture: helpPicture(homeIcon('hero')), title: t('头家会升级'), text: t`每玩一关都有经验。每升一级有 ${plus.hero.POINTS_PER_LEVEL} 点，在「头家」里加给力量、敏捷、手艺、精力、魅力。镬和时装也在那里，用碎片一级一级升。` },
    { from: plus.daily.DAILY_FROM, home: true, picture: helpPicture(chestIcon('shut')), title: t('每日任务和宝箱'), text: t`每天 ${plus.daily.TASKS.length} 个任务，每个 ${plus.daily.TASK_POINTS} 分。分数够了就开宝箱，里面是体力或技能碎片。` },
    { from: SHOP_FROM, home: true, picture: helpPicture(homeIcon('shop')), title: t('店开张了，自己会赚钱'), text: t`一间店 ${LEVELS_IN_VENUE} 关都过了，就在主页的街上开张，每小时都有收入。钱箱会满，记得回来收。点街上的店可以扩建，要金币和建材。员工看店会多赚，在主页的「员工」里派。` },
    { from: SKILLS.freeze.from, picture: helpPicture(openSkills(getSave(), data).slice(0, 2).map(skillIcon)), title: t('技能：急的时候点一下'), text: t('开档后，画面最下面那排就是技能。每一关每样送一次，开档前可以用金币多买。') },
    { from: PACKET.from, picture: helpPicture(packetIcon()), title: t('红包：快点拿'), text: t('上菜够快，客人偶尔会留红包。里面有小费、碎片、食材卡，运气好还有技能。') },
    { from: GREET.from, picture: helpPicture(h('span', { class: 'tks-helpsay' }, GREET.name)), title: t('客人等久了，喊一声'), text: GREET.line },
    { from: REGULARS.from, picture: helpPicture(heart(), h('span', { class: 'tks-helpsay' }, t('老样子'))), title: t('熟客：记得爱吃什么'), text: REGULARS.line },
    { from: BAG.from, picture: helpPicture(bagIcon()), title: t('福袋和后厨'), text: t`金币可以抽福袋。技能碎片够了，技能升级，最高 ${SKILLS.freeze.values.length} 级；${GRADES[1].need} 张一样的食材卡，合成「${GRADES[1].name}」，菜就卖得贵。镬和时装的碎片，在「头家」里用。` },
    { from: ENDLESS_FROM, picture: helpPicture(lives()), title: ENDLESS.name, text: ENDLESS.line },
  ].filter(({ from }) => cameTo(getSave(), from, data));

  /* ------------------------------------------------- 试玩版: things to try */
  const TRIES = { hour: t('快进 1 小时'), day: t('快进 1 天'), stamina: t('体力 +60'), coins: t('金币 +10000'), gems: t('钻石 +100'), levels: t('头家 +10 级'), pieces: t('装备碎片各 +100'), stock: t('建材各 +20'), who: t('再选一次人物'), pass: t('终身卡：开／关'), month: t('月卡 +30 天'), delivery: t('外卖中心 +1 级') };
  const tryout = {
    el: h('section', { class: 'tk-overlay', hidden: true }),
    render() {
      this.el.replaceChildren(h('div', { class: 'tk-panel' },
        h('h2', { class: 'tk-panel__title' }, t('试玩工具')),
        h('p', null, t('只有试玩版才有，让你马上看到几天以后的样子。')),
        h('div', { class: 'tks-tries' }, Object.entries(TRIES).map(([what, label]) => button(label, { variant: 'paper', cls: 'tk-btn--small', onclick: () => { on.tryOut(what); sfx('buy'); if (what === 'who') on.toHome(); else toast(label); } }))),
        button(t('好了'), { variant: 'red', onclick: () => closeSheet() })));
    },
  };

  return { tryout, helpSteps, titleBadge, plateTag, levelPrice, chestCard, chestOf, roundCard, billLife, countUp, newNote, shelf, sheets, kit, takeBought, billGifts, growButton, refreshGrowButton, jokerPrize, endlessPlate, endlessBoard, endlessBill, brightEndlessBill };
}
