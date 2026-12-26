// What the trial build adds to the ordinary menus: the way to 福袋 and 收藏 on the map, a tag
// on the levels that bring something new, the notes and the skill shelf on a level's card,
// and the packets' contents on the bill. menus.js asks for each piece where it belongs.
import { h, glyph, rm } from './dom.js';
import { levelNumber } from '../game/growth.js';
import { stageOfLevel } from './venues.js';
import { button, coins } from './parts.js';
import { skillIcon, temperIcon, bagIcon, coinIcon, packetIcon } from './skillicons.js';

export function createTrialMenus({ data, on, getSave, show, toast, sfx, giftLabel, trial }) {
  const { SKILLS, TEMPERS, BAG, GRADES, GREET, REGULARS, ENDLESS, MAX_EXTRA_USES } = trial.powers;
  const { newIn, levelSkills, skillInfo, bagOpen, bagSize, regularsOpen, canGrow, endlessLevel, endlessOpen, endlessRecord } = trial.collection;
  // extra uses chosen on the card of a level; paid for when that level starts (main.js)
  let shelfLevel = null, bought = {};
  const owing = () => Object.entries(bought).reduce((sum, [id, count]) => sum + count * SKILLS[id].price, 0);

  const heart = () => h('i', { class: 'tks-heart' });
  const titleBadge = () => h('p', { class: 'tks-trial' }, '试玩版');

  /* -------------------------------------------------------------------- map */
  // It stays under the picture of the shop while the road scrolls. Before the packets are open it
  // says when they will be.
  function mapRow() {
    const save = getSave();
    if (!bagOpen(save, data)) {
      const at = stageOfLevel(data, BAG.from);
      return h('div', { class: 'tks-maprow' }, h('p', { class: 'tks-mapsoon' }, bagIcon(), h('b', null, '福袋抽卡'), `第 ${levelNumber(data, at.stageId, at.index)} 关起开放`));
    }
    return h('div', { class: 'tks-maprow' },
      h('button', { class: 'tks-mapbtn tks-mapbtn--bag tk-on', type: 'button', onclick: () => show('bag') }, bagIcon(), '福袋'),
      h('button', { class: 'tks-mapbtn tk-on', type: 'button', onclick: () => show('album') }, skillIcon('freeze'), '收藏',
        canGrow(save, data) && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': '有东西可以升级' })),
      regularsOpen(save, data) && h('button', { class: 'tks-mapbtn tk-on', type: 'button', onclick: () => show('friends') }, heart(), REGULARS.name));
  }

  // On a level's plate: what appears there for the first time.
  function plateTag(level) {
    const fresh = newIn(level.id);
    const [icon, text] = fresh.skill ? [skillIcon(fresh.skill), SKILLS[fresh.skill].name]
      : fresh.temper ? [temperIcon(fresh.temper), `${TEMPERS[fresh.temper].name}的客人`]
        : fresh.bag ? [bagIcon(), '福袋'] : fresh.craft ? [glyph('star'), '合成食材']
          : fresh.greet ? [glyph('star'), GREET.name] : fresh.regulars ? [heart(), REGULARS.name] : [];
    return text ? h('span', { class: 'tks-platetag' }, icon, text) : null;
  }

  /* --------------------------------------------------------------- 不打烊 */
  const lives = () => h('span', { class: 'tks-lives' }, Array.from({ length: ENDLESS.strikes }, heart));
  const recordText = ({ money, served }) => (money > 0 ? `最高 ${rm(money, 0)} · ${served} 位客人` : '还没有纪录');

  const endlessFrom = (stageId) => levelNumber(data, stageId, ENDLESS.openAfter - 1);
  function endlessPlate(stageId) {
    const open = endlessOpen(getSave(), stageId, data);
    return h('button', {
      class: 'tks-endless tk-on' + (open ? '' : ' is-locked'), type: 'button',
      onclick: () => (open ? show('intro', { level: endlessLevel(stageId, data) }) : toast(`先在第 ${endlessFrom(stageId)} 关拿到一颗星`)),
    },
      h('span', { class: 'tks-endless__name' }, ENDLESS.name),
      h('span', { class: 'tks-endless__body' }, h('b', null, open ? recordText(endlessRecord(getSave(), stageId)) : `第 ${endlessFrom(stageId)} 关过了就开`), h('small', null, '客人没有完，越来越快')),
      open ? lives() : glyph('lock'));
  }

  const endlessBoard = (level, stage) => h('div', { class: 'tk-board' },
    h('p', { class: 'tk-board__no' }, `${stage.name} · 挑战`),
    h('h2', { class: 'tk-board__name' }, level.name),
    h('p', { class: 'tks-endless__record' }, recordText(endlessRecord(getSave(), stageIdOf(level)))),
    h('p', { class: 'tk-board__meta' }, ENDLESS.line));
  const stageIdOf = (level) => level.id.replace(/-endless$/, '');

  function endlessBill({ level, stage, run, reward, gifts }) {
    const time = Math.round(run.time), minutes = Math.floor(time / 60), seconds = time % 60;
    const line = (label, value) => h('div', { class: 'tk-bill__line' }, h('dt', null, label), h('i'), h('dd', null, value));
    return h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tk-col--middle' },
      h('div', { class: 'tk-bill' },
        h('div', { class: 'tk-bill__head' }, h('b', null, ENDLESS.name), h('span', null, '收档单')),
        h('p', { class: 'tk-bill__level' }, stage.name),
        h('p', { class: 'tk-bill__verdict' }, reward.newBest && reward.before.money > 0 ? '破纪录了，头家厉害！' : reward.newBest ? '第一个纪录，写上去了！' : run.served === 0 ? '一碟都还没上，再来！' :  `离纪录还差 ${rm(reward.before.money - Math.round(run.money), 0)}`),
        h('dl', { class: 'tk-bill__lines' },
          line('撑了', minutes ? `${minutes} 分 ${seconds} 秒` : `${seconds} 秒`),
          line('上菜', `${run.served} 位`),
          line('刚刚好', `${run.perfects} 份`),
          run.bestCombo >= 2 && line('最高连击', `×${run.bestCombo}`),
          line('以前最高', reward.before.money > 0 ? rm(reward.before.money, 0) : '—')),
        h('div', { class: 'tk-bill__total' }, h('span', null, '收入'), h('b', null, rm(run.money))),
        h('div', { class: 'tk-bill__coins' }, h('span', null, '金币'), h('i', { class: 'tk-coin' }), h('b', null, `+${reward.coins}`),
          reward.newBest && h('span', { class: 'tk-stamp tk-stamp--big tk-bill__best' }, '新纪录')),
        h('p', { class: 'tks-billnote' }, `${ENDLESS.name}：收入的 ${Math.round(ENDLESS.coinShare * 100)}% 换成金币`),
        billGifts(gifts)),
      h('div', { class: 'tk-actions' },
        button('再来一次', { variant: 'red', icon: 'retry', cls: 'tk-btn--big', onclick: () => on.retry() }),
        albumButton(),
        h('div', { class: 'tk-actions__row' },
          button('升级', { variant: 'yellow', icon: 'upgrade', onclick: () => on.openShop(stageIdOf(level)) }),
          button('地图', { variant: 'paper', icon: 'map', onclick: () => on.toMap() })))));
  }

  /* ----------------------------------------------------------- level card */
  const note = (tag, icon, name, sub, text) => h('div', { class: 'tk-note tks-note' },
    h('span', { class: 'tk-note__tag' }, tag),
    h('div', { class: 'tk-note__head' }, h('span', { class: 'tks-note__icon' }, icon),
      h('div', null, h('h3', { class: 'tk-note__name' }, name), sub && h('p', { class: 'tk-note__sub' }, sub))),
    h('p', { class: 'tk-note__text' }, text));

  function newNote(level) {
    const fresh = newIn(level.id);
    if (fresh.skill) return note('新技能', skillIcon(fresh.skill), SKILLS[fresh.skill].name, '每一关可以用一次', SKILLS[fresh.skill].line(skillInfo(getSave(), fresh.skill).value));
    if (fresh.temper) return note('新客人', temperIcon(fresh.temper), TEMPERS[fresh.temper].name, null, TEMPERS[fresh.temper].line);
    if (fresh.bag) return note('新玩意', bagIcon(), '福袋', `在地图上，${bagSize(getSave(), data).price} 金币抽一次`, '里面有金币、技能碎片、食材卡，还有镬和头家的衣服。');
    if (fresh.greet) return note('新玩意', h('span', { class: 'tks-helpsay' }, '马上来！'), GREET.name, null, GREET.line);
    if (fresh.regulars) return note('新客人', heart(), REGULARS.name, Object.values(REGULARS.people).map((person) => person.name).join('、'), REGULARS.line);
    if (fresh.craft) return note('新玩意', glyph('star'), '合成食材', '在地图的「收藏」里', `${GRADES[1].need} 张一样的食材卡，合成「${GRADES[1].name}」：用到它的菜，以后都卖贵一点。`);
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
      h('div', { class: 'tks-shelf__head' }, h('b', null, '带去的技能'), coins(left)),
      h('ul', { class: 'tks-shelf__row' }, ids.map((id) => {
        const extra = bought[id] ?? 0;
        return h('li', { class: 'tks-shelf__item' },
          h('span', { class: 'tks-shelf__icon' }, skillIcon(id), h('b', null, `×${skillInfo(getSave(), id).uses + extra}`)),
          h('span', { class: 'tks-shelf__name' }, SKILLS[id].short),
          extra < MAX_EXTRA_USES
            ? h('button', { class: 'tks-shelf__buy tk-on' + (left < SKILLS[id].price ? ' is-poor' : ''), type: 'button', 'aria-label': `多带一次${SKILLS[id].name}，${SKILLS[id].price} 金币`,
              onclick: () => {
                if (left < SKILLS[id].price) { sfx('error'); toast(`金币不够，还差 ${SKILLS[id].price - left}`); return; }
                sfx('buy');
                bought[id] = extra + 1;
                rerender();
              } }, h('span', null, '+1'), coinIcon(), String(SKILLS[id].price))
            : h('span', { class: 'tks-shelf__full' }, '带满了'));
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
    return h('div', { class: 'tks-gifts' }, h('span', { class: 'tks-gifts__title' }, '红包里有'),
      [...sums.values()].map((gift) => h('span', { class: 'tks-gifts__item' }, giftLabel(gift))));
  }

  let billAlbum = null;      // the button on the bill; it goes once there is nothing left to do
  function albumButton() {
    billAlbum = canGrow(getSave(), data) && button('收藏里有东西可以升', { variant: 'paper', icon: 'star', cls: 'tk-btn--small', onclick: () => show('album') });
    return billAlbum;
  }
  function refreshAlbumButton() {
    if (billAlbum && !canGrow(getSave(), data)) { billAlbum.remove(); billAlbum = null; }
  }

  /* ------------------------------------------------------------------- help */
  const helpPicture = (...content) => h('div', { class: 'tks-helppic' }, content);
  const helpSteps = () => [
    { picture: helpPicture(skillIcon('freeze'), skillIcon('boost')), title: '技能：急的时候点一下', text: '第 5 关开始，画面最下面那排就是技能。每一关每样送一次，开档前可以用金币多买。' },
    { picture: helpPicture(packetIcon()), title: '红包：快点拿', text: '上菜够快，客人偶尔会留红包。里面有小费、碎片、食材卡，运气好还有技能。' },
    { picture: helpPicture(h('span', { class: 'tks-helpsay' }, GREET.name)), title: '客人等久了，喊一声', text: GREET.line },
    { picture: helpPicture(heart(), h('span', { class: 'tks-helpsay' }, '老样子')), title: '熟客：记得爱吃什么', text: REGULARS.line },
    { picture: helpPicture(bagIcon()), title: '福袋和收藏', text: `金币可以抽福袋。碎片够了，技能升级，最高 ${SKILLS.freeze.values.length} 级；${GRADES[1].need} 张一样的食材卡，合成「${GRADES[1].name}」，菜就卖得贵；镬和衣服可以换。` },
    { picture: helpPicture(lives()), title: ENDLESS.name, text: ENDLESS.line },
  ];

  return { helpSteps, titleBadge, mapRow, plateTag, newNote, shelf, takeBought, billGifts, albumButton, refreshAlbumButton, endlessPlate, endlessBoard, endlessBill };
}
