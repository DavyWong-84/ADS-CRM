// What skills, bags and the rest add to the ordinary menus: the way to 福袋 and 收藏 on the map, a tag
// on the levels that bring something new, the notes and the skill shelf on a level's card,
// and the packets' contents on the bill. menus.js asks for each piece where it belongs.
import { h, glyph, rm } from './dom.js';
import { levelNumber } from '../game/growth.js';
import { stageOfLevel } from './venues.js';
import { button, coins } from './parts.js';
import { skillIcon, temperIcon, bagIcon, coinIcon, packetIcon } from './skillicons.js';
import { isUnlocked } from '../game/save.js';
import { t } from '../lang/lang.js';

export function createPlusMenus({ data, on, getSave, show, toast, sfx, giftLabel, plus }) {
  const { SKILLS, TEMPERS, PACKET, BAG, GRADES, GREET, REGULARS, ENDLESS, MAX_EXTRA_USES } = plus.powers;
  const { newIn, openSkills, levelSkills, skillInfo, bagOpen, bagSize, regularsOpen, canGrow, endlessLevel, endlessOpen, endlessRecord } = plus.collection;
  // the first level that can be played once the first 不打烊 is open
  const ENDLESS_FROM = data.STAGES[data.STAGE_ORDER[0]].levels[ENDLESS.openAfter].id;
  // extra uses chosen on the card of a level; paid for when that level starts (main.js)
  let shelfLevel = null, bought = {};
  const owing = () => Object.entries(bought).reduce((sum, [id, count]) => sum + count * SKILLS[id].price, 0);

  const heart = () => h('i', { class: 'tks-heart' });
  const titleBadge = () => h('p', { class: 'tks-trial' }, t('试玩版'));

  /* -------------------------------------------------------------------- map */
  // It stays under the picture of the shop while the road scrolls. Before the packets are open it
  // says when they will be.
  function mapRow() {
    const save = getSave();
    if (!bagOpen(save, data)) {
      const at = stageOfLevel(data, BAG.from);
      return h('div', { class: 'tks-maprow' }, h('p', { class: 'tks-mapsoon' }, bagIcon(), h('b', null, t('福袋抽卡')), t`第 ${levelNumber(data, at.stageId, at.index)} 关起开放`));
    }
    return h('div', { class: 'tks-maprow' },
      h('button', { class: 'tks-mapbtn tks-mapbtn--bag tk-on', type: 'button', onclick: () => show('bag') }, bagIcon(), t('福袋')),
      h('button', { class: 'tks-mapbtn tk-on', type: 'button', onclick: () => show('album') }, skillIcon('freeze'), t('收藏'),
        canGrow(save, data) && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': t('有东西可以升级') })),
      regularsOpen(save, data) && h('button', { class: 'tks-mapbtn tk-on', type: 'button', onclick: () => show('friends') }, heart(), REGULARS.name));
  }

  // On a level's plate: what appears there for the first time.
  function plateTag(level) {
    const fresh = newIn(level.id);
    const [icon, text] = fresh.skill ? [skillIcon(fresh.skill), SKILLS[fresh.skill].name]
      : fresh.temper ? [temperIcon(fresh.temper), t`${TEMPERS[fresh.temper].name}的客人`]
        : fresh.bag ? [bagIcon(), t('福袋')] : fresh.craft ? [glyph('star'), t('合成食材')]
          : fresh.greet ? [glyph('star'), GREET.name] : fresh.regulars ? [heart(), REGULARS.name] : [];
    return text ? h('span', { class: 'tks-platetag' }, icon, text) : null;
  }

  /* --------------------------------------------------------------- 不打烊 */
  const lives = () => h('span', { class: 'tks-lives' }, Array.from({ length: ENDLESS.strikes }, heart));
  const recordText = ({ money, served }) => (money > 0 ? t`最高 ${rm(money, 0)} · ${served} 位客人` : t('还没有纪录'));

  const endlessFrom = (stageId) => levelNumber(data, stageId, ENDLESS.openAfter - 1);
  function endlessPlate(stageId) {
    const open = endlessOpen(getSave(), stageId, data);
    return h('button', {
      class: 'tks-endless tk-on' + (open ? '' : ' is-locked'), type: 'button',
      onclick: () => (open ? show('intro', { level: endlessLevel(stageId, data) }) : toast(t`先在第 ${endlessFrom(stageId)} 关拿到一颗星`)),
    },
      h('span', { class: 'tks-endless__name' }, ENDLESS.name),
      h('span', { class: 'tks-endless__body' }, h('b', null, open ? recordText(endlessRecord(getSave(), stageId)) : t`第 ${endlessFrom(stageId)} 关过了就开`), h('small', null, t('客人没有完，越来越快'))),
      open ? lives() : glyph('lock'));
  }

  const endlessBoard = (level, stage) => h('div', { class: 'tk-board' },
    h('p', { class: 'tk-board__no' }, t`${stage.name} · 挑战`),
    h('h2', { class: 'tk-board__name' }, level.name),
    h('p', { class: 'tks-endless__record' }, recordText(endlessRecord(getSave(), stageIdOf(level)))),
    h('p', { class: 'tk-board__meta' }, ENDLESS.line));
  const stageIdOf = (level) => level.id.replace(/-endless$/, '');

  function endlessBill({ level, stage, run, reward, gifts }) {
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
        billGifts(gifts)),
      h('div', { class: 'tk-actions' },
        button(t('再来一次'), { variant: 'red', icon: 'retry', cls: 'tk-btn--big', onclick: () => on.retry() }),
        albumButton(),
        h('div', { class: 'tk-actions__row' },
          button(t('升级'), { variant: 'yellow', icon: 'upgrade', onclick: () => on.openShop(stageIdOf(level)) }),
          button(t('地图'), { variant: 'paper', icon: 'map', onclick: () => on.toMap() })))));
  }

  /* ----------------------------------------------------------- level card */
  const note = (tag, icon, name, sub, text) => h('div', { class: 'tk-note tks-note' },
    h('span', { class: 'tk-note__tag' }, tag),
    h('div', { class: 'tk-note__head' }, h('span', { class: 'tks-note__icon' }, icon),
      h('div', null, h('h3', { class: 'tk-note__name' }, name), sub && h('p', { class: 'tk-note__sub' }, sub))),
    h('p', { class: 'tk-note__text' }, text));

  function newNote(level) {
    const fresh = newIn(level.id);
    if (fresh.skill) return note(t('新技能'), skillIcon(fresh.skill), SKILLS[fresh.skill].name, t('每一关可以用一次'), SKILLS[fresh.skill].line(skillInfo(getSave(), fresh.skill).value));
    if (fresh.temper) return note(t('新客人'), temperIcon(fresh.temper), TEMPERS[fresh.temper].name, null, TEMPERS[fresh.temper].line);
    if (fresh.bag) return note(t('新玩意'), bagIcon(), t('福袋'), t`在地图上，${bagSize(getSave(), data).price} 金币抽一次`, t('里面有金币、技能碎片、食材卡，还有镬和头家的衣服。'));
    if (fresh.greet) return note(t('新玩意'), h('span', { class: 'tks-helpsay' }, t('马上来！')), GREET.name, null, GREET.line);
    if (fresh.regulars) return note(t('新客人'), heart(), REGULARS.name, Object.values(REGULARS.people).map((person) => person.name).join(t('、')), REGULARS.line);
    if (fresh.craft) return note(t('新玩意'), glyph('star'), t('合成食材'), t('在地图的「收藏」里'), t`${GRADES[1].need} 张一样的食材卡，合成「${GRADES[1].name}」：用到它的菜，以后都卖贵一点。`);
    return null;
  }

  // The skills that come along, each with a button that buys one more use for this level.
  function shelf(level, rerender) {
    const ids = levelSkills(level.like ?? level.id, data);
    if (!ids.length) return null;
    // another level, or the coins went elsewhere meanwhile: chosen afresh
    if (shelfLevel !== level.id || owing() > getSave().coins) { shelfLevel = level.id; bought = {}; }
    const left = getSave().coins - owing();
    return h('div', { class: 'tks-shelf' },
      h('div', { class: 'tks-shelf__head' }, h('b', null, t('带去的技能')), coins(left)),
      h('ul', { class: 'tks-shelf__row' }, ids.map((id) => {
        const extra = bought[id] ?? 0;
        return h('li', { class: 'tks-shelf__item' },
          h('span', { class: 'tks-shelf__icon' }, skillIcon(id), h('b', null, `×${skillInfo(getSave(), id).uses + extra}`)),
          h('span', { class: 'tks-shelf__name' }, SKILLS[id].short),
          extra < MAX_EXTRA_USES
            ? h('button', { class: 'tks-shelf__buy tk-on' + (left < SKILLS[id].price ? ' is-poor' : ''), type: 'button', 'aria-label': t`多带一次${SKILLS[id].name}，${SKILLS[id].price} 金币`,
              onclick: () => {
                if (left < SKILLS[id].price) { sfx('error'); toast(t`金币不够，还差 ${SKILLS[id].price - left}`); return; }
                sfx('buy');
                bought[id] = extra + 1;
                rerender();
              } }, h('span', null, '+1'), coinIcon(), String(SKILLS[id].price))
            : h('span', { class: 'tks-shelf__full' }, t('带满了')));
      })));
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

  let billAlbum = null;      // the button on the bill; it goes once there is nothing left to do
  function albumButton() {
    billAlbum = canGrow(getSave(), data) && button(t('收藏里有东西可以升'), { variant: 'paper', icon: 'star', cls: 'tk-btn--small', onclick: () => show('album') });
    return billAlbum;
  }
  function refreshAlbumButton() {
    if (billAlbum && !canGrow(getSave(), data)) { billAlbum.remove(); billAlbum = null; }
  }

  /* ------------------------------------------------------------------- help */
  const helpPicture = (...content) => h('div', { class: 'tks-helppic' }, content);
  /** One step for each thing the player has reached: a beginner is not told about what comes later. */
  const helpSteps = () => [
    { from: SKILLS.freeze.from, picture: helpPicture(openSkills(getSave(), data).slice(0, 2).map(skillIcon)), title: t('技能：急的时候点一下'), text: t('开档后，画面最下面那排就是技能。每一关每样送一次，开档前可以用金币多买。') },
    { from: PACKET.from, picture: helpPicture(packetIcon()), title: t('红包：快点拿'), text: t('上菜够快，客人偶尔会留红包。里面有小费、碎片、食材卡，运气好还有技能。') },
    { from: GREET.from, picture: helpPicture(h('span', { class: 'tks-helpsay' }, GREET.name)), title: t('客人等久了，喊一声'), text: GREET.line },
    { from: REGULARS.from, picture: helpPicture(heart(), h('span', { class: 'tks-helpsay' }, t('老样子'))), title: t('熟客：记得爱吃什么'), text: REGULARS.line },
    { from: BAG.from, picture: helpPicture(bagIcon()), title: t('福袋和收藏'), text: t`金币可以抽福袋。碎片够了，技能升级，最高 ${SKILLS.freeze.values.length} 级；${GRADES[1].need} 张一样的食材卡，合成「${GRADES[1].name}」，菜就卖得贵；镬和衣服可以换。` },
    { from: ENDLESS_FROM, picture: helpPicture(lives()), title: ENDLESS.name, text: ENDLESS.line },
  ].filter(({ from }) => isUnlocked(getSave(), from, data));

  return { helpSteps, titleBadge, mapRow, plateTag, newNote, shelf, takeBought, billGifts, albumButton, refreshAlbumButton, endlessPlate, endlessBoard, endlessBill };
}
