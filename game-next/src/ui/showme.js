// 带教: the first time a page or a new thing is there, it is shown once: the page goes dim, one place stays lit, one
// sentence says what it is for. 「下一步」 goes on, 「跳过」 ends it; both ends are kept in save.seen, so it never comes twice.
// Every new thing in the game gets its line in TOURS (a rule of the house).
//
// A tour: { key, on: the page (a sheet of ui.js, or 'home'), when(save): may it come now, used(save): this player knows it
// already, also: tours that are told with it, steps }. A step: { at: selector of the lit place (the first one that can be
// seen), say: () => sentence, tap: its tap opens something the next step shows }. A step whose place is not there is left out.
import { h, clamp } from './dom.js';
import { MIGHT_SHOWN, RANK_SHOWN, LOOK_SHOWN, MORE_SHOWN, ORDER_SHOWN, FOES_SHOWN, GROW_SHOWN, LANE_SHOWN } from '../upcoming.js';
import { me, personPicture } from './lifeparts.js';
import { t } from '../lang/lang.js';

const LOOK_MS = 300, FOLLOW_MS = 1500, EDGE = 12, MARGIN = 6;
const played = (save) => Object.values(save.stars).filter((n) => n > 0).length;
const bought = (save) => Object.values(save.upgrades).some((shop) => Object.values(shop).some((n) => n > 0));
const anyOf = (map) => Object.values(map ?? {}).some((n) => (Array.isArray(n) ? n.some(Boolean) : n));

/** What was told about 外卖守店 1.0 and is not so in 2.0 any more. */
const PAST = ['guard', 'weak', 'cards', 'last', 'focus', 'hold'];
const LANE_TOURS = [
  { key: 'lane', on: 'delivery', also: ['gate', 'fair'], steps: [
    { at: '.gd-stage', say: () => t('怪从上面走下来，别让它们打到店') },
    { at: '.gd-lobby .gd-menu', say: () => t('学会的攻击菜都带着，打的时候三选一上场') },
    { at: '.gd-skills .is-kins', say: () => t('辅助菜学会了就有用，一直加伤害') },
    { at: '.gd-fair', say: () => t('战斗力够「建议」的数字，这一关就好打') },
    { at: '.nt-foot .nt-main', say: () => t('一张外卖券，打一场') }] },
  { key: 'lanefear', on: 'delivery', steps: [
    { at: '.gd-kinds span:has(.gd-fear)', say: () => t('新的：这只怪怕一个菜系') },
    { at: '.gd-lobby .gd-dish:has(u)', say: () => t('有星星的菜，专打它的弱点') }] },
  // in the fight, which stands still as long as something is told (lane.js)
  { key: 'lanecards', on: 'delivery', now: true, steps: [{ at: '.gl-over .gl-hand', say: () => t('选一张，一直加强同一道菜最强') }] },
  { key: 'lanereel', on: 'delivery', now: true, steps: [{ at: '.gl-over.is-stopped .gl-reel', say: () => t('菜要变身了，三样选一样，金色的最强') }] },
  { key: 'laneult', on: 'delivery', now: true, steps: [{ at: '.gl-ult.is-ready', say: () => t('发亮了，点一下放大招') }] },
  { key: 'laneseat', on: 'delivery', now: true, steps: [{ at: '.gl-seat.is-ready', say: () => t('员工发亮了，点一下放技能') }] },
  { key: 'lanekeys', on: 'delivery', now: true, when: (save) => save.guard.stage > 0, steps: [
    { at: '.gl-left button:nth-child(1)', say: () => t('点一下，变快一级') },
    { at: '.gl-left button:nth-child(2)', say: () => t('看哪道菜伤害最高') },
    { at: '.gl-left button:nth-child(3)', say: () => t('拉近或拉远') },
    { at: '.gl-right button:not(.is-off)', say: () => t('点一道菜，看它打多远') }] },
];
export const TOURS = [
  ...(LANE_SHOWN ? LANE_TOURS : []),
  { key: 'home', on: 'home', when: (save) => played(save) > 0, used: (save) => played(save) > (ORDER_SHOWN ? 12 : 4), also: ['login1'], steps: [
    ORDER_SHOWN && { at: '.nh-go .nt-main', say: () => t('从这里开下一关') },
    { at: '[data-side="chest"]', say: () => t('隔一阵子就有一份礼物，记得回来拿') },
    { at: '[data-side="login"]', say: () => t('每天来一次，再拿一份') },
    !ORDER_SHOWN && { at: '.nh-go .nt-main', say: () => t('从这里开下一关') }].filter(Boolean) },
  { key: 'might', on: 'home', when: (save) => MIGHT_SHOWN && played(save) > 5, steps: [{ at: LOOK_SHOWN ? '.nh-might' : '.nh-me', say: () => t('这是你的战斗力，点头像看每样加了多少') }] },
  { key: 'mightcard', on: 'card', when: () => MIGHT_SHOWN, steps: [
    { at: '.nr-might', say: () => t('升级任何东西，战斗力都会变高') },
    { at: '.nr-group.is-fight', say: () => t('点一个数字，看它从哪里来') }] },
  { key: 'login1', on: 'home', when: (save) => played(save) > 0 && save.login.taken === 0, steps: [{ at: '[data-side="login"]', say: () => t('新的：每天来一次，拿一份礼物') }] },
  { key: 'login', on: 'login', steps: [{ at: '.nt-foot .nt-main', say: () => t('每天来拿一份，一共 14 份') }] },
  { key: 'starter', on: 'starter', used: (save) => save.starter.taken > 2, steps: [{ at: '.ne-next', say: () => t('时间到了就来拿，越后面越好') }] },
  { key: 'hero', on: 'hero', used: (save) => anyOf(save.hero.spent), steps: [
    { at: '.np-add', say: () => t('每升 1 级有 2 点，点「+」加上去') },
    { at: '.np-lines', say: () => t('攒够碎片，镬和衣服也能升级') }] },
  { key: 'tools', on: 'kitchen', used: bought, also: ['toolsteps'], steps: [
    { at: LOOK_SHOWN ? '.nk-show .nt-btn' : '.nk-tools .nt-btn:not(.is-off)', say: () => t('花金币升级厨具，生意会更好做') },
    { at: '.nk-wait', say: () => t('锁着的，过到那一关就能再升') }] },
  { key: 'toolsteps', on: 'kitchen', steps: [{ at: '.nk-wait', say: () => t('新的：厨具级数变多了，过到这一关就能再升') }] },
  // the way up of a dish, by doing it: its page is opened, nothing is spent
  { key: 'dishup', on: 'kitchen', steps: [
    { at: '.nk-utile:has(em), .nk-utile:not(.is-shut)', say: () => t('每道菜都能升到 50 级，点开看看'), tap: true },
    { at: '.nk-uneeds', say: () => t('要用这些食材卡，大客人会留下') },
    { at: LOOK_SHOWN ? '.nk-urows' : '.nk-uone .nt-main', say: () => t('升级后卖得更贵，外卖也更强') }] },
  ...(GROW_SHOWN ? [{ key: 'rungs', on: 'kitchen', steps: [
    { at: '.nk-urow.is-skill', say: () => t('升到这里，这道菜就多一样本领') },
    { at: '.nk-urow.is-skill .nt-info', say: () => t('全部本领都在这里，可以上下拖') }] }] : []),
  { key: 'draw', on: 'draw', used: (save) => save.staff.drawn.look > 0 || save.fest.lap > 0, steps: [
    { at: '.nd-row__go', say: () => t('有券就能抽，1 张抽 1 次') },
    { at: '.nt-info', say: () => t('抽到什么的机会有多大，看这里') }] },
  { key: 'staff', on: 'staff', used: (save) => anyOf(save.staff.posts), steps: [
    { at: '.ns-seats, .ns-scene__crew', say: () => t('点空位派人看店，店会多赚') },
    { at: '.ns-errand', say: () => t('没事做的，派去跑腿带东西回来') },
    { at: LOOK_SHOWN ? '.ns-risekey' : '.ns-cell', say: () => t('同级的人够多，就能合成更高级') }] },
  { key: 'star', on: 'staff', steps: [{ at: '.ns-god .nt-main', say: () => t('用同样的 S 级升星，越升越强') }] },
  { key: 'ss', on: 'staff', steps: [{ at: '.ns-high', say: () => t('升到 5 星，就能再变成 SS 级') }] },
  { key: 'building', on: 'building', used: (save) => Object.values(save.shops).some(({ lv }) => lv > 1), steps: [
    { at: '.nb-rows > li:nth-child(1)', say: () => t('店会自己赚钱，记得回来收') },
    { at: '.nb-rows > li:nth-child(2)', say: () => t('花金币升级，每小时赚更多') }] },
  { key: 'fit', on: 'building', used: (save) => Object.values(save.shops).some(({ fit }) => fit?.lv > 0), steps: [{ at: '.nb-fit', say: () => t('放建材装修，店会变漂亮也多赚') }] },
  { key: 'fest', on: 'fest', used: (save) => save.fest.points > 0 || save.fest.lap > 0, steps: [
    { at: LOOK_SHOWN ? '.nf-used' : '.nf-counts', say: () => (LOOK_SHOWN ? t('用掉的券，都算在这里') : t('活动里做这些，就有积分')) },
    { at: LOOK_SHOWN ? '.nf-goals .nf-gifts' : '.nf-stages > li', say: () => (LOOK_SHOWN ? t('用够了图片会发亮，点图片拿奖') : t('积分够了，来这里拿奖')) },
    { at: '.nf-tabs > :last-child', say: () => t('抽福袋得到的积分，在这里换东西') }] },
  { key: 'rank', on: 'fest', when: (save) => RANK_SHOWN && save.fest.points > 0, steps: [
    { at: MORE_SHOWN ? '.mo-feet > :nth-child(2)' : '.nf-fest .nt-seg > :nth-child(2)', say: () => (LOOK_SHOWN ? t('新的：看你排第几') : t('新的：看你的积分排第几')) },
    { at: MORE_SHOWN ? '.mo-chest' : '.nf-fest .nt-seg > :nth-child(3)', say: () => t('活动结束，按名次把奖寄到邮箱') }] },
  ...(MORE_SHOWN ? [
    { key: 'tasks', on: 'daily', steps: [{ at: '.mo-feet', say: () => t('每天、每周的任务和成就，都在这里') }] },
    { key: 'daily', on: 'daily', used: (save) => save.daily.chests.length > 0 || save.week.chests.length > 0, steps: [{ at: '.mo-score', say: () => t('任务做完有分，够分就点宝箱拿奖') }] },
    { key: 'deeds', on: 'daily', steps: [{ at: '.is-deed', say: () => t('每个成就只有一次，奖比较大') }] },
    { key: 'meals', on: 'stamina', steps: [{ at: '.mo-meals:has(.tk-on) .mo-meal.tk-on, .mo-meals:not(:has(.tk-on)) .mo-meal.is-later', say: () => t('每天三餐自动存进来，要用时才吃') }] },
    { key: 'gems', on: 'gems', steps: [{ at: '.mo-pack.is-free, .mo-list > :first-child', say: () => t('这里有免费的，记得天天来拿') }] },
    { key: 'offers', on: 'gems', steps: [{ at: '.mo-offer', say: () => t('过了这一关就能买，比平时便宜一半') }] },
    { key: 'best', on: 'best', steps: [{ at: '.mo-podium', say: () => t('谁最强，每个榜都看得到') }] },
    { key: 'coin', on: 'dailies', steps: [{ at: '.mo-poster.is-coin', say: () => t('打赢土豪老板，就有金币拿') }] },
    { key: 'coinrun', on: 'coinrun', steps: [{ at: '.nt-foot .nt-main', say: () => t('用外卖的菜和员工去打，输了不扣次数') }] },
    { key: 'packs', on: 'fest', steps: [{ at: '.mo-pack', say: () => t('活动礼包，比平时便宜一半') }] },
    { key: 'three', on: 'delivery', when: (save) => save.guard.stage > 0, steps: [{ at: '.gd-three', say: () => t('剩的信誉越多，打开的宝箱越多') }] },
  ] : []),
  ...(MORE_SHOWN ? [] : [{ key: 'daily', on: 'daily', used: (save) => save.daily.chests.length > 0 || save.week.chests.length > 0, steps: [
    { at: '.ny-tasks', say: () => t('做完一件，就有分') },
    { at: '.ny-points', say: () => t('分数够了，来这里拿奖') }] }]),
  { key: 'court', on: 'court', used: (save) => save.court.best > 0, steps: [
    { at: '.nc-slots', say: () => t('选几样学会的菜来卖') },
    { at: '.nt-foot .nt-main', say: () => t('一层一层打上去，越高奖越好') }] },
  { key: 'guard', on: 'delivery', used: (save) => save.guard.fed > 0, also: ['gate', 'fair'], steps: [
    { at: '.gd-fair', say: () => t('战斗力够「建议」的数字，这一关就好打') },
    { at: '.gd-lobby .gd-menu', say: () => t('这几道菜，开场选一道上场') },
    { at: '.gd-steps', say: () => t('头家每升 1 级，外卖多开 1 关') },
    { at: '.nt-foot .nt-main', say: () => t('一张外卖券，打一场') }] },
  { key: 'foes', on: 'delivery', when: () => FOES_SHOWN, steps: [{ at: '.gd-kinds', say: () => t('这关来这些怪，点开看它们的本事') }] },
  { key: 'weak', on: 'delivery', when: () => FOES_SHOWN, steps: [
    { at: '.gd-kinds span:has(.gd-fear)', say: () => t('新的：这只有弱点，下面的小图就是它怕的攻击') },
    { at: '.gd-lobby .gd-dish:has(u)', say: () => t('有星星的菜，专打它的弱点') }] },
  ...(GROW_SHOWN ? [
    { key: 'crowd', on: 'delivery', steps: [{ at: '.gd-crowd', say: () => t('点一只，就只看它的本事') }] },
    { key: 'cards', on: 'delivery', now: true, steps: [{ at: '.gd-over h2 .nt-info', say: () => t('想知道这些卡做什么，点「！」') }] },
    { key: 'last', on: 'delivery', now: true, steps: [{ at: '.gd-over.is-last .gd-hand', say: () => t('第 10 张是终极版，攻击整个变样') }] },
  ] : []),
  { key: 'fair', on: 'delivery', steps: [
    { at: '.gd-fair', say: () => t('新的：战斗力够「建议」的数字，这一关就好打') },
    { at: '.gd-fair > :last-child', say: () => t('订单会停在店门口一直打，这是每一下掉的信誉') }] },
  { key: 'gate', on: 'delivery', steps: [{ at: '.gd-steps', say: () => t('新的：头家每升 1 级，外卖多开 1 关') }] },
  // the one thing that wins the later stages: said when the first cards of a run are dealt, and once more where holding back begins to count
  { key: 'focus', on: 'delivery', when: (save) => save.guard.stage > 0, steps: [{ at: '.gd-hand:has(.gd-pips)', say: () => t('一直加强同一道菜，后面才守得住') }] },
  { key: 'hold', on: 'delivery', when: (save) => save.guard.stage >= 5, steps: [{ at: '.gd-skills', say: () => t('带一个能让单子走慢或晕眩的') }] },
  { key: 'slot', on: 'delivery', when: (save) => save.guard.stage >= 10, steps: [{ at: '.gd-skills > button:nth-child(2)', say: () => t('多了一格，可以多带一个技能') }] },
  { key: 'trial', on: 'pass', steps: [{ at: '.nv-trial', say: () => t('点「使用」才开始算时间，不用急') }] },
  { key: 'free', on: null, steps: [{ at: '.nt-ad.is-free', say: () => t('现在不用看广告，直接多一次') }], also: ['ad'] },
  { key: 'ad', on: null, steps: [{ at: '.nt-ad:not(.is-free)', say: () => t('看一个广告就多一次，每天 2 次') }] },
].filter(({ key }) => !(LANE_SHOWN && PAST.includes(key)));
const seenKey = (key) => 'tour:' + key, AGAIN = 'tour:again';
/** 重看教学: everything is told once more, also what this player has used for long. */
export function tellAgain(save) { for (const key of Object.keys(save.seen)) if (key.startsWith('tour:')) delete save.seen[key]; save.seen[AGAIN] = true; }

/** where(): { name, el } of the page on top, or null while nothing may be told; keep(keys): they have been told */
export function createShowMe({ root, getSave, where, keep, sfx }) {
  const hole = h('i', { class: 'na-hole' }), words = h('p'), count = h('small'), skip = h('button', { class: 'na-skip tk-on', type: 'button', onclick: () => end(true) }, t('跳过')), on = h('button', { class: 'nt-btn is-red na-next tk-on', type: 'button', onclick: () => press() });
  const host = LOOK_SHOWN ? h('img', { class: 'na-who', alt: '', draggable: 'false' }) : null, box = h('div', { class: 'na-say' }, host, words, h('div', { class: 'na-foot' }, skip, count, on)), layer = h('div', { class: 'na-tour tk-on', hidden: true, role: 'dialog', 'aria-label': t('带教') }, hole, box);
  let tour = null, at = 0, lit = null, since = 0, frame = 0, told = null;       // told: the page on which one was just told; it gets no second one while it stays open

  /** The first of these that a finger could tap now. */
  function find(el, selector) {
    layer.style.pointerEvents = 'none';
    try {
      return [...el.querySelectorAll(selector)].find((one) => { const r = one.getBoundingClientRect(); if (r.width < 8 || r.height < 8) return false; const x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 40); if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return false; const top = document.elementFromPoint(x, y); return !!top && (one.contains(top) || top.contains(one)); }) ?? null;
    } finally { layer.style.pointerEvents = ''; }
  }
  function look() {
    if (!layer.isConnected) { clearInterval(timer); return; }
    const page = where();
    if (told && (!page || page.name !== told)) told = null;
    if (tour || !page || document.hidden || root.classList.contains('is-changing')) return;
    const save = getSave(), again = save.seen[AGAIN];
    for (const one of TOURS) {
      if (save.seen[seenKey(one.key)] || (one.on && one.on !== page.name) || (one.when && !one.when(save)) || (told && !one.now)) continue;
      if (one.used?.(save) && !again) { keep([seenKey(one.key)]); continue; }
      if (!find(page.el, one.steps[0].at) && !(one.steps.length > 1 && one.steps.some(({ at: place }) => find(page.el, place)))) continue;
      begin(one, page);
      return;
    }
  }
  /** Only the steps whose place is there, or will be when the one before it was tapped: so the count is right. */
  function begin(one, page) { tour = { ...one, steps: one.steps.filter(({ at: place }, i) => one.steps.slice(0, i).some(({ tap }) => tap) || find(page.el, place)), page: page.name }; at = -1; go(); }
  /** On to the next step whose place is there. */
  function go() { at++; lit = null; since = performance.now(); if (at >= tour.steps.length) { end(); return; } cancelAnimationFrame(frame); follow(); }
  function follow() {
    if (!tour) return;
    const page = where();
    if (!page || page.name !== tour.page) { stop(); return; }       // another page: it is told when this one is opened again
    const step = tour.steps[at], place = lit?.isConnected && lit.getBoundingClientRect().width ? lit : find(page.el, step.at);
    if (place) { if (place !== lit) { const first = !lit; lit = place; draw(step, first); } put(place.getBoundingClientRect()); }
    else if (performance.now() - since > (at && tour.steps[at - 1].tap ? FOLLOW_MS : 60)) { go(); return; }
    frame = requestAnimationFrame(follow);
  }
  function draw(step, first) {
    const left = tour.steps.length - at - 1;
    layer.hidden = false; root.classList.add('is-told');
    if (host) { const src = personPicture(getSave().hero?.who ?? me.who); if (host.getAttribute('src') !== src) host.src = src; }
    words.textContent = step.say(); count.textContent = tour.steps.length > 1 ? `${at + 1}/${tour.steps.length}` : ''; on.textContent = left ? t('下一步') : t('知道了');
    skip.hidden = !left && tour.steps.length === 1;       // a single sentence is closed by its one key
    if (first) { box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in'); sfx?.('tap'); }
  }
  function put(r) {
    const area = root.getBoundingClientRect(), top = Math.max(r.top - area.top - MARGIN, 4), low = Math.min(r.bottom - area.top + MARGIN, area.height - 4), left = Math.max(r.left - area.left - MARGIN, 4), right = Math.min(r.right - area.left + MARGIN, area.width - 4);
    Object.assign(hole.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px`, height: `${low - top}px` });
    const w = box.offsetWidth, tall = box.offsetHeight, below = low + 14 + tall < area.height - 8, y = below ? low + 14 : top - 14 - tall > 8 ? top - 14 - tall : (area.height - tall) / 2, x = clamp((left + right) / 2 - w / 2, EDGE, area.width - w - EDGE);
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, '--at': `${clamp((left + right) / 2 - x, 22, w - 22)}px` });
    box.style.setProperty('--at', `${clamp((left + right) / 2 - x, 22, w - 22)}px`);
    box.dataset.side = below ? 'below' : y < top ? 'above' : 'over';
  }
  function press() { const step = tour?.steps[at]; if (!step) return; if (step.tap && lit) lit.click(); go(); }
  layer.addEventListener('click', (event) => {
    event.stopPropagation();
    if (event.target.closest('button') || !tour) return;
    const r = hole.getBoundingClientRect();
    if (event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom) press();
  });
  function stop() { tour = null; lit = null; cancelAnimationFrame(frame); layer.hidden = true; root.classList.remove('is-told'); }
  function end() { const done = tour; stop(); if (done) { told = done.page; keep([done.key, ...(done.also ?? [])].map(seenKey)); } }
  const timer = setInterval(look, LOOK_MS);
  return { el: layer, get busy() { return !!tour; } };
}
