// The venues after the four that are built, in the order of the road (balance.js: fifteen of thirty
// levels each). Real places in Malaysia; the shop in each of them is the player's own 一锅端. Shown on
// the road map (ui/journey.js) as 等更新; when one is built it moves into data.js and leaves this list.
//
//   at: [longitude, latitude], for the pin on the map. dishes: what it will sell.
import { venuePlan, VENUES } from './balance.js';

export const COMING = [
  { id: 'alor', place: '吉隆坡', name: '亚罗街', at: [101.708, 3.146], scene: '霓虹招牌下的夜市，炭火一路烧到半夜', dishes: ['沙爹', '烧鸡翼', '烧魔鬼鱼', '炒啦啦'] },
  { id: 'ipoh', place: '怡保', name: '旧街场', at: [101.076, 4.597], scene: '山脚下的老店屋，一早就飘着白咖啡香', dishes: ['芽菜鸡', '鸡丝河粉', '盐焗鸡', '白咖啡'] },
  { id: 'penang', place: '槟城', name: '汕头街', at: [100.332, 5.416], scene: '晚上整条街都是小贩车', dishes: ['亚参叻沙', '虾面', '鸭肉粿汁', '煎蕊'] },
  { id: 'melaka', place: '马六甲', name: '鸡场街', at: [102.247, 2.196], scene: '娘惹老屋，周末变成夜市', dishes: ['鸡饭粒', '娘惹叻沙', '沙爹朱律'] },
  { id: 'ketam', place: '雪兰莪', name: '吉胆岛渔村', at: [101.255, 3.023], scene: '高脚屋搭在海上，鱼虾直接从船上来', dishes: ['清蒸鱼', '螃蟹', '白灼虾', '炸苏东'] },
  { id: 'gaya', place: '沙巴亚庇', name: '加雅街', at: [116.076, 5.983], scene: '星期天的街市，远远看得到神山', dishes: ['生肉面', '鱼丸汤', '沙巴茶'] },
  { id: 'kuching', place: '砂拉越古晋', name: '亚答街', at: [110.346, 1.558], scene: '河边老街，戏台对面就是面档', dishes: ['哥罗面', '砂拉越叻沙', '三色奶茶'] },
  { id: 'ktv', place: '吉隆坡', name: '武吉免登 KTV', at: [101.712, 3.148], scene: '包厢里边唱边吃，灯光跟着歌变', dishes: ['炸鸡翼', '薯条', '烤苏东', '水果盘'] },
  { id: 'genting', place: '彭亨', name: '云顶高原', at: [101.793, 3.424], scene: '云海上的大厨房，窗外有缆车', dishes: ['火锅', '煲仔饭', '药材炖汤', '花雕鸡'] },
  { id: 'kltower', place: '吉隆坡塔', name: '旋转餐厅', at: [101.704, 3.153], scene: '餐厅慢慢转，窗外的风景一直换', dishes: ['黑椒牛柳粒', '烤羊架', '芝士焗虾'] },
  { id: 'sky118', place: '吉隆坡', name: '默迪卡 118 顶楼', at: [101.7, 3.141], scene: '全国最高的楼，整个城市的灯火都在脚下', dishes: ['龙虾伊面', '鲍鱼', '佛跳墙', '榴莲甜品'] },
];

/** The coming venues with their place on the road: { ..., n: 5, plan } (balance.js venuePlan). */
export const comingVenues = () => COMING.map((venue, i) => ({ ...venue, n: VENUES - COMING.length + 1 + i, plan: venuePlan(VENUES - COMING.length + 1 + i) }));
