// What several pages ask about the things on top of cooking: the chests of the road, the steps of the guide that
// tell of them, and the window of the 试玩版 with its things to try.
import { h } from './dom.js';
import { page, win, btn } from './neat.js';
import { chestState } from '../game/growth.js';
import { skillIcon, packetIcon, bagIcon } from './skillicons.js';
import { staminaIcon, homeIcon, chestIcon, amaIcon } from './lifeicons.js';
import { clay } from './lifeparts.js';
import { happenPic } from './happening.js';
import { cameTo } from '../game/save.js';
import { SS_SHOWN, DISH_SHOWN, LOOK_SHOWN } from '../upcoming.js';
import { t } from '../lang/lang.js';

export function createPlusMenus({ data, on, getSave, closeSheet, toast, sfx, plus }) {
  const { SKILLS, PACKET, BAG, GRADES, GREET, REGULARS, ENDLESS } = plus.powers, { openSkills } = plus.collection;
  // where a player has to be for a step of the guide: the first level, the level after the one that opens the first shop, 不打烊
  const FIRST_LEVEL = data.STAGES[data.STAGE_ORDER[0]].levels[0].id, SHOP_FROM = data.STAGES[data.STAGE_ORDER[0]].levels[plus.business.OPENS[data.STAGE_ORDER[0]]].id, ENDLESS_FROM = data.STAGES[data.STAGE_ORDER[0]].levels[ENDLESS.openAfter].id;

  // how to get more out of a chest, in one line
  const chestAdvice = (slot, state) => (state.got === 0 ? t`这 ${slot.levels.length} 关都过了就开第 1 格`
    : state.next === null ? t('三格都开了') : t`再 ${state.next - state.stars} 颗星，开第 ${state.got + 1} 格`);
  /** The chest of three levels on the road: how often it was opened, and what a tap says. */
  const chestOf = (slot) => { const state = chestState(getSave(), slot); return { got: state.got, go: () => { sfx('tap'); toast(`${t('宝箱')} · ${chestAdvice(slot, state)}`); } }; };

  const heart = () => h('i', { class: 'tks-heart' }), lives = () => h('span', { class: 'tks-lives' }, Array.from({ length: ENDLESS.strikes }, heart));
  const helpPicture = (...content) => h('div', { class: 'tks-helppic' }, content);
  /** One step for each thing the player has reached: a beginner is not told about what comes later. */
  const helpSteps = () => [
    { from: FIRST_LEVEL, home: true, picture: helpPicture(staminaIcon()), title: t('开档要体力'), text: t`每一关用 ${plus.daily.STAMINA.level} 点体力，1 分钟回 1 点，关掉游戏也照样回。每天还有免费礼物，里面有体力。` },
    { from: 'hawker-3', home: true, picture: helpPicture(homeIcon('hero')), title: t('头家会升级'), text: t`每玩一关都有经验。每升一级有 ${plus.hero.POINTS_PER_LEVEL} 点，在「头家」里加给力量、敏捷、手艺、精力、魅力。镬和时装也在那里，用碎片一级一级升。` },
    { from: plus.daily.DAILY_FROM, home: true, picture: helpPicture(chestIcon('shut')), title: t('每日任务和宝箱'), text: t`每天 ${plus.daily.TASKS.length} 个任务，每个 ${plus.daily.TASK_POINTS} 分。分数够了就开宝箱，里面是体力或技能碎片。` },
    { from: SHOP_FROM, home: true, picture: helpPicture(homeIcon('shop')), title: t('店开张了，自己会赚钱'), text: t`打赢 ${plus.business.opensAt(data, data.STAGE_ORDER[0])}，第一间店就在「建筑」里开张；后面的店，关卡都过了就开。每小时都有收入。钱箱会满，记得回来收。升级用金币，收入更多；装修用打关卡掉的建材，店会越来越漂亮。员工看店也会多赚，在「员工」里派。` },
    { from: SKILLS.freeze.from, picture: helpPicture(openSkills(getSave(), data).slice(0, 2).map(skillIcon)), title: t('技能：急的时候点一下'), text: LOOK_SHOWN ? t('开档后，技能就在客人和镬的中间，左右两边。每一关每样送一次，开档前可以用金币多买。') : t('开档后，画面最下面那排就是技能。每一关每样送一次，开档前可以用金币多买。') },
    { from: plus.happenings.HAPPENS.from, picture: helpPicture(happenPic('lion', 'is-help')), title: t('突发小事'), text: t('开档时会有事路过：下雨、球赛、旅行团、舞狮……都是好事。柜台左边的小钟走完，就结束了。') },
    { from: 'hawker-10', picture: helpPicture(clay('page'), amaIcon()), title: t('凑满菜谱，阿嬷就来'), text: t`每一段路的最后一位大客人，第一次吃满意会留下一页古早菜谱。凑满 ${plus.grandma.AMA.pages} 页，阿嬷就来。带着她开档，下料不用照顺序，料齐就能煮；那一关的收入少两成。` },
    { from: PACKET.from, picture: helpPicture(packetIcon()), title: t('红包：快点拿'), text: t('上菜够快，客人偶尔会留红包。里面有小费和技能碎片，运气好还有技能。') },
    { from: GREET.from, picture: LOOK_SHOWN ? helpPicture(h('img', { class: 'is-guest', src: 'assets/kitchen/guest-student-a.webp', alt: '' }), h('span', { class: 'tks-helpsay' }, t('等一下'))) : helpPicture(h('span', { class: 'tks-helpsay' }, GREET.name)), title: (LOOK_SHOWN ? t('客人久等，喊一声') : t('客人等久了，喊一声')), text: GREET.line },
    { from: REGULARS.from, picture: LOOK_SHOWN ? helpPicture(h('img', { class: 'is-guest', src: 'assets/kitchen/guest-auntie-a.webp', alt: '' }), heart()) : helpPicture(heart(), h('span', { class: 'tks-helpsay' }, t('老样子'))), title: t('熟客：记得爱吃什么'), text: REGULARS.line },
    { from: BAG.from, picture: helpPicture(bagIcon()), title: t('福袋和后厨'), text: DISH_SHOWN ? t`福袋用福袋券抽，每天和每周的宝箱有送。技能碎片用技能碎片券抽，每天的最后一个宝箱和美食中心有送；碎片够了，技能升级，最高 ${SKILLS.freeze.values.length} 级，每 20 级多一个变化。大客人留下食材卡，在「厨房」把菜升级。镬和时装的碎片，在「头家」里用。` : t`福袋用福袋券抽，每天和每周的宝箱有送。技能碎片用技能碎片券抽，每天的最后一个宝箱和美食中心有送；碎片够了，技能升级，最高 ${SKILLS.freeze.values.length} 级，每 20 级多一个变化；大客人留下食材卡，${GRADES[1].need} 张一样的合成「${GRADES[1].name}」，菜就卖得贵。镬和时装的碎片，在「头家」里用。` },
    { from: ENDLESS_FROM, picture: helpPicture(lives()), title: ENDLESS.name, text: ENDLESS.line },
  ].filter(({ from }) => cameTo(getSave(), from, data));
  /* ------------------------------------------------- 试玩版: things to try */
  const TRIES = { open: t('全部打开'), hour: t('快进 1 小时'), day: t('快进 1 天'), stamina: t('体力 +60'), coins: t('金币 +100 万'), gems: t('钻石 +3000'), levels: t('头家 +10 级'), pieces: t('装备碎片各 +100'), stock: t('一大包建材'), ...(DISH_SHOWN && { dishes: t('全部菜升一个颜色'), cards: t('食材卡各 500') }), fest: t('换下一个活动'), tickets: t('四种券各 +10'), who: t('再选一次人物'), pass: t('终身卡：开／关'), month: t('月卡 +30 天'), delivery: t('外卖守店 +10 关'), again: t('外卖回到第 1 关'), ...(SS_SHOWN && { high: t('5 星 S + 厨神令'), secret: t('5 星隐藏员工 + 火种'), shine: t('SS 全部满星') }), ama: t('阿嬷：来／走'), happens: t('突发小事：开／关') };
  const { el, put } = page('is-over'), tryout = {
    el,
    render() {
      put([], null, win(t('试玩工具'), closeSheet, h('div', { class: 'nt-tries' }, Object.entries(TRIES).map(([what, label]) => btn(label, { go: () => { on.tryOut(what); sfx('buy'); if (what === 'who') on.toHome(); else toast(label); } }))), { wide: 340, about: () => h('p', null, t('只有试玩版才有，让你马上看到几天以后的样子。')) }));
    },
  };
  return { tryout, helpSteps, chestOf };
}
