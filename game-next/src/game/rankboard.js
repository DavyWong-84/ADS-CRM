// The others on the board of 排名. For now a made-up one (the page says so): 160 shops that collect points through the week as
// players do. The real one comes over the network later and is handed to ranks.js standing() in the same form.
import { FEST, dayIn } from './fests.js';

const NAMES = ['旺记炒粿条', '阿财茶室', '老街大炒', '好料来', '一鼎香', '胖子茶餐室', '金满楼', '阿婆糖水', '三兄弟', '火候十足', '九条街', '头家娘', '香满街', '大树脚', '来吃啦', '巷口小炒', '顺兴茶室', '福气满满', '阿明海鲜', '半夜开档', '镬气王', '小辣椒', '南北行', '十八丁', '亚答屋', '同乐居', '发记烧腊', '天天满座', '老板请客', '慢慢煮', '阿花厨房', '五脚基', '铁板兄弟', '夜猫档', '开心果', '大碗公', '加蛋加料', '阿贵面档', '码头小馆', '红灯笼'];
const MORE = ['阿坤', '财记', '南洋', '新街场', '老巴刹', '胖嫂', '阿牛', '永兴', '河边', '顺利', '大口', '金宝'], KIND = ['茶室', '小厨', '大炒', '面档', '饭店', '茶餐室', '炒粿条', '糖水', '烧腊', '美食'];
const PEOPLE = ['chen', 'lin', 'mei', 'hui'];
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

export const SAMPLE = true;
/** [{ name, who, points, at }] of the event that runs; over: as it is when the week is over. */
export function board(save, now, { count = 160, over = false } = {}) {
  const random = dice(977 + save.fest.n * 31), d = new Date(now), gone = over ? 1 : (dayIn(save, now) + (d.getHours() * 60 + d.getMinutes()) / 1440) / FEST.days;
  return Array.from({ length: count }, (_, i) => {
    const whole = 260 + 5200 * random() ** 2.1, pace = 0.55 + random() * 0.6, other = (i - NAMES.length) * 7, name = NAMES[i] ?? MORE[other % MORE.length] + KIND[Math.floor(other / MORE.length) % KIND.length];
    return { name, who: PEOPLE[Math.floor(random() * 4)], points: Math.round((whole * Math.min(1, gone ** pace)) / 5) * 5, at: i };
  });
}
