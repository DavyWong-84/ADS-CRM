// What is built but waits for a nod before players see it. false: no way in, nothing shows. The trial build has it
// all; for a look at it elsewhere open the page with ?debug=1&show=court,guide.
import { TRIAL } from './flags.js';

const asked = new URLSearchParams(globalThis.location?.search ?? '');
const looking = asked.has('debug') ? (asked.get('show') ?? '').split(',') : [];
const shown = (name, live) => live || TRIAL || looking.includes(name);

export const COURT_SHOWN = shown('court', true);     // 美食中心: its button on the home page
export const GUIDE_SHOWN = shown('guide', true);     // 小抄: the blue numbers on the trays
export const DELIVERY_SHOWN = shown('delivery', true);     // 外卖守店: its button on the home page
/** The kitchen in the light of the evening sun, with a big wok on a wooden counter (stage.js, art/). */
export const BRIGHT = shown('bright', true);
/** The staff under their names (阿明 …), with titles from the street, new colours for the grades and new faces. */
export const CREW_SHOWN = shown('crew', true);
export const FESTS_SHOWN = shown('fests', true);        // 活动: the three events that take turns (game/fests.js)
/** 排名 on the page of an event (game/ranks.js): waits for Davy's nod, and for a place on the net where the points of all players meet. */
export const RANK_SHOWN = shown('rank', false);
/** The keys of the pages in the order four testers asked for: home, 活动, 大客人, 抽卡. Waits for Davy's nod. */
export const ORDER_SHOWN = shown('order', false);
// The batch after 2026.12.28-8, all of it in both builds (Davy: 全部都可以上了).
/** 菜升级: levels and colours of the dishes in place of the three grades of the ingredients (game/dishup.js). */
export const DISH_SHOWN = shown('dish', true);
/** The keys back, close, pause, home and the arrows as thick keys of a game (assets/ui/keys.webp) in place of white circles. */
export const KEYS_SHOWN = shown('keys', true);
/** 「看广告 +1 次」 wherever something is counted by the day (game/ads.js), and 登录送礼 (game/login.js). */
export const ADS_SHOWN = shown('ads', true);
export const LOGIN_SHOWN = shown('login', true);
/** Events and the week of 领奖 without small numbers (game/fests.js, game/daily.js). */
export const RICH_SHOWN = shown('rich', true);
/** 战斗力 at the picture on the home page, and all that makes it up on the card behind it (game/might.js); 「战斗力 +N」 when it goes up (ui.js); 建议战斗力 of every stage of 外卖. */
export const MIGHT_SHOWN = shown('might', true);
export const SS_SHOWN = shown('ss', true);               // SS 级: the grade above S, and the six hidden people (game/staff.js HIDDEN)
/** Every page as a game and not as a page of the web: no grey small print; wooden plates, outlined letters, numbers inside their bars (ui/game.css). */
export const LOOK_SHOWN = shown('look', false);
/** Davy's second batch: 任务 with 每周 and 成就, 三餐, 关卡礼包, 活动礼包, 日常, three chests in 外卖, 最强榜. In the trial first. */
export const MORE_SHOWN = shown('more', false);
/** 怪 of 外卖守店 in ten casts of their own, near and far fighters, with weaknesses (game/foes.js). Waits for Davy's nod. */
export const FOES_SHOWN = shown('foes', false);
/** Only two events that take turns, 招聘节 and 技能节, each giving what the other uses; 金锤子 in the 积分商店 instead of 建筑节 (game/fests.js). Waits for Davy's nod. */
export const TWO_SHOWN = shown('two', false);
/** 三选一 of 外卖守店 that goes further (终极版 at the tenth card, 飞饼 that takes something from another dish, cards that come one after the other: game/guard-grow.js), attacks that are easier to see (one colour a dish), the window of the monsters by rounds, and grounds that go with them. Waits for Davy's nod. */
export const GROW_SHOWN = shown('grow', false);
/** What somebody of the staff is good at grows by itself with every level, by his own gift: nothing to give out, nothing to take back (Davy: 升级员工时候自动上属性,而不需要我们点). Waits for Davy's nod. */
export const SELF_SHOWN = GROW_SHOWN;
/** Everybody of the staff has one face and one set of clothes, the same in every grade; the grade is the colour of the frame and its letter. Other clothes come later (Davy: 什么颜色都一样头像,这样辨识度才比较容易). Waits for Davy's nod. */
export const ONE_SHOWN = LOOK_SHOWN;
/** 外卖守店 2.0 (game/lane-run.js, ui/lane.js): the shop at the foot of the picture, the monsters come down the road, 三选一 in per cent, dishes that evolve. 1.0 (guard-run.js) stays as it is behind it. Waits for Davy's nod. */
export const LANE_SHOWN = shown('lane', false);
/** Rounded letters on every page, and headings no longer in the heaviest of weights (Davy: the other game's letters are the ones he likes, it all looks more at ease): ui/round.css. Waits for Davy's nod. */
export const ROUND_SHOWN = shown('round', false);
