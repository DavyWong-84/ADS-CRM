// The three pages of 员工 in the bright look (upcoming.js BRIGHT): 看店, 派工, 合成. Above a picture with the player's own
// people in it, below the cards, at the foot one red button. What is chosen in a window stays in staffsheet.js, which hands
// its helpers over; the rules are in game/staff.js.
import { h, glyph } from './dom.js';
import { infoWindow } from './parts.js';
import { coinIcon } from './skillicons.js';
import { staffIcon, stockIcon, attrIcon, staminaIcon, GRADE_COLOURS } from './lifeicons.js';
import { big, clay, longTime } from './lifeparts.js';
import { redButton, yellowButton, topBar, width } from './levelpages.js';
import { t } from '../lang/lang.js';

const BARS = ['hawker', 'kopitiam', 'daichow', 'restaurant'];        // venues whose counter is drawn
const THINGS = { brick: 'm_brick', wood: 'm_wood', tile: 'm_tile', neon: 'm_neon', nest: 'e_nest', shards: 'shard', coins: 'coin', stamina: 'bolt' };
const MARKET = { face: 5, grade: 1 };                     // who stands at the market while nobody is in the house

export function createCrewPages(own) {
  const { data, plus, rules, on, getSave, sfx, toast, shopOf, venues, nameOf, fullName, percent, attrTag, openWindow, toDraw, takeBack, sendEvery, longTimeLeft, clocks, redraw, show } = own;
  const { GRADES, MATERIALS, PERKS } = rules;
  let stageId = null;                                     // the venue on the page 看店
  let step = null, rise = null, born = null;              // 合成: the step, who rises { face, picked, card, lead }, who came out

  const letter = (grade, cls = '') => h('i', { class: 'tkm-letter ' + cls, style: { '--grade': GRADE_COLOURS[grade] } }, GRADES[grade].letter);
  const face = (one, cls = '') => h('span', { class: 'tkn-face ' + cls, style: { '--grade': GRADE_COLOURS[one.grade] } }, staffIcon(one), letter(one.grade));
  const thing = (what) => (THINGS[what] ? clay(THINGS[what]) : what === 'coins' ? coinIcon() : what === 'stamina' ? staminaIcon() : stockIcon(what));
  const heading = (text, count = null, right = null) => h('h3', { class: 'tkn-head' }, h('span', null, text), count && h('b', null, count), right);
  const person = (one, cls = '') => h('span', { class: 'tkn-person ' + cls, style: { '--grade': GRADE_COLOURS[one.grade] } }, staffIcon(one));

  /** The bar with the coins, and the three tabs. */
  function head(page, tabs, turnTo, about, back) {
    const save = getSave();
    return [
      topBar(t('员工'), { label: t('返回'), go: back }, h('div', { class: 'tkn-right' },
        h('div', { class: 'tkn-purse', 'aria-label': t`金币 ${save.coins}` }, clay('coin'), h('b', null, big(save.coins))),
        h('button', { class: 'tkn-info tk-on', type: 'button', 'aria-label': t`${t('员工')}：说明`, onclick: (event) => infoWindow(event.currentTarget.closest('.tk-sheet'), t('员工'), about()) }, '!'))),
      h('nav', { class: 'tkn-tabs' }, tabs.map(({ id, name, dot }) => h('button', { class: 'tkn-tab tk-on' + (id === page ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === page), onclick: () => { born = null; turnTo(id); } },
        h('span', null, name), dot && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dot })))),
    ];
  }

  /* ------------------------------------------------------------------- 看店 */

  function team(clock) {
    const all = venues(), save = getSave();
    if (!all.includes(stageId)) stageId = all.find((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats; }) ?? all[0];
    const shop = shopOf(stageId), { name } = data.STAGES[stageId], crew = shop.staff.ids.map((id) => save.staff.list.find((one) => one.id === id)).filter(Boolean), free = shop.staff.seats - crew.length;
    const turn = (by) => { stageId = all[(all.indexOf(stageId) + by + all.length) % all.length]; sfx('tap'); redraw(); };
    const best = () => {
      const res = on.arrangeStaff(stageId);
      if (!res.ok) { sfx(res.reason === 'best' ? 'tap' : 'error'); toast(res.reason === 'best' ? t('已经是最好的阵容了') : t('没有空闲的员工')); return; }
      sfx('serve');
      toast(res.coins ? t`安排好了，先收 ${big(res.coins)} 金币` : t('安排好了'));
      redraw();
    };
    const till = h('b'), go = h('button', { class: 'tkb-red tk-on tkn-collect', type: 'button', onclick: () => {
      const res = on.collectShop(stageId);
      if (!res.ok) return;
      sfx('coin');
      toast(t`收到 ${big(res.coins)} 金币`);
    } }, clay('coin'), till);
    clock.tick = () => { const { till: much, full } = shopOf(stageId); till.textContent = much ? t`收取 ${big(much)} 金币` : t('钱箱还是空的'); go.disabled = !much; go.classList.toggle('is-full', full); };
    clock.tick();
    return [
      h('div', { class: `tkb-scene tkn-shop is-${stageId}`, 'aria-hidden': 'true' }, h('i', { class: 'tkn-awning' }), h('b', { class: 'tkn-board', style: { '--letters': Math.max(4, width(name)).toFixed(1) } }, name),
        h('div', { class: 'tkn-crew' }, crew.map((one) => person(one))), h('img', { class: 'tkn-bar', src: `assets/ui/bar-${BARS.includes(stageId) ? stageId : 'hawker'}.webp`, alt: '', draggable: 'false' })),
      h('div', { class: 'tkn-strip' },
        all.length > 1 && h('button', { class: 'tkn-turn tk-on', type: 'button', 'aria-label': t('上一间'), onclick: () => turn(-1) }, glyph('back')),
        h('p', null, h('b', null, name), h('em', null, t`${shop.level} 级`)), h('p', null, clay('coin'), t`每小时 ${big(shop.hour)}`),
        all.length > 1 && h('button', { class: 'tkn-turn tk-on', type: 'button', 'aria-label': t('下一间'), onclick: () => turn(1) }, glyph('next'))),
      heading(t('看店员工'), `${crew.length}/${shop.staff.seats}`, save.staff.list.length > 0 && yellowButton(t('推荐阵容'), best, 'tkn-small')),
      h('ul', { class: 'tkn-list' },
        crew.map((one) => h('li', { class: 'tkn-card' }, face(one),
          h('div', { class: 'tkn-text' }, h('b', null, fullName(one)), h('p', null, t`看店收入 +${percent(rules.worth(one).income)}`, attrTag(one))),
          yellowButton(t('换人'), () => openWindow({ post: stageId, seat: one.id }), 'tkn-small'))),
        free > 0 && h('li', null, h('button', { class: 'tkn-card is-free tk-on', type: 'button', onclick: () => openWindow({ post: stageId, seat: null }) }, h('i', { class: 'tkn-plus' }, '+'), h('b', null, t('安排员工')), free > 1 && h('span', null, t`${free} 个空位`)))),
      save.staff.list.length > 0 && h('button', { class: 'tkn-free tk-on', type: 'button', onclick: () => openWindow({ all: true, look: null }) }, h('span', null, t('全部员工'), h('b', null, String(save.staff.list.length)), t('位'), glyph('next'))),
      h('footer', { class: 'tkn-foot' }, go),
    ];
  }

  /* ------------------------------------------------------------------- 派工 */

  const gift = ({ what, count }) => h('span', { class: 'tkn-gift', 'aria-label': `${MATERIALS[what]?.name ?? ''} ${count}` }, thing(what), what === 'stamina' ? `+${count}` : `×${big(count)}`);
  function errands(bag) {
    const save = getSave(), now = on.now(), jobs = rules.jobsState(save, now, bag), today = rules.errandsToday(save, now, bag), free = rules.freeStaff(save);
    clocks.length = 0;
    const seen = jobs.find(({ ready }) => ready)?.one ?? free[0] ?? jobs[0]?.one ?? MARKET;
    const jobCard = (job) => {
      const left = h('span', { class: 'tkn-left' }, longTimeLeft(job.left));
      if (!job.ready) clocks.push({ el: left, job });
      return h('li', { class: 'tkn-card' + (job.ready ? ' is-ready' : ' is-away') }, face(job.one),
        h('div', { class: 'tkn-text' }, h('b', null, job.errand.name), h('p', null, job.gifts.map(gift))),
        job.ready ? h('div', { class: 'tkn-done' }, h('em', null, t('回来了！')), h('button', { class: 'tkn-take tk-on', type: 'button', onclick: () => takeBack(job) }, t('领取'))) : h('div', { class: 'tkn-wait' }, clay('clock'), left));
    };
    const cards = [...jobs.filter(({ errand }) => !today.some(({ id, sent }) => id === errand.id && sent)).map(jobCard), ...today.map((errand) => {
      const job = errand.sent && jobs.find((one) => one.errand.id === errand.id);
      if (job) return jobCard(job);
      return h('li', { class: 'tkn-card' + (errand.sent ? ' is-over' : '') }, h('span', { class: 'tkn-pic' }, clay('e_' + errand.id)),
        h('div', { class: 'tkn-text' }, h('b', null, errand.name), h('p', null, h('span', { class: 'tkn-hours' }, clay('clock'), t`${errand.hours} 小时`), errand.gives.map(([what, count]) => gift({ what, count })))),
        errand.sent ? h('span', { class: 'tkn-check' }, glyph('check')) : yellowButton(t('选人'), () => openWindow({ errand: errand.id }), 'tkn-small'));
    })];
    return [
      h('div', { class: 'tkb-scene tkn-market', 'aria-hidden': 'true' }, h('i', { class: 'tkn-awning' }), person(seen), h('img', { class: 'tkn-baskets', src: 'assets/ui/baskets.webp', alt: '', draggable: 'false' })),
      heading(t('今日差事')),
      h('ul', { class: 'tkn-list' }, cards),
      h('p', { class: 'tkn-free' }, h('span', null, t('空闲员工'), h('b', null, String(free.length)), t('位'))),
      h('footer', { class: 'tkn-foot' }, plus.pass.offered(save, data)
        ? h('button', { class: 'tkb-red tk-on', type: 'button', onclick: sendEvery }, !plus.pass.owned(save) && glyph('lock'), h('span', null, t('一键派工')))
        : redButton(t('去招聘'), toDraw)),
    ];
  }

  /* ------------------------------------------------------------------- 合成 */

  const forget = () => { rise = null; born = null; };
  function merge() {
    const save = getSave(), steps = rules.mergeState(save);
    if (step === null) step = steps.find(({ ready }) => ready)?.grade ?? steps.find(({ have }) => have > 0)?.grade ?? 0;
    const now = steps[step], people = rules.risers(save, step), chips = h('nav', { class: 'tkn-steps' }, steps.map(({ grade, ready }) => h('button', { class: 'tkn-step tk-on' + (grade === step ? ' is-current' : ''), type: 'button', 'aria-pressed': String(grade === step), onclick: () => { step = grade; forget(); sfx('tap'); redraw(); } },
      letter(grade), glyph('next'), letter(grade + 1), ready && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': t('可以合成') }))));
    if (born && save.staff.list.includes(born)) return [chips, ...newOne()];
    return [chips, ...(now.same ? rising(now, people) : tenOf(now, people))];
  }

  const podium = (inner, grade, cls = '') => h('div', { class: 'tkn-stand ' + cls }, h('img', { class: 'tkn-podium', src: 'assets/ui/podium.webp', alt: '', draggable: 'false' }), inner, letter(grade, 'tkn-badge'));
  const arrow = () => h('i', { class: 'tkn-arrow' });
  const need = (faces, words, have, most, tap = null) => h(tap ? 'button' : 'div', { class: 'tkn-need' + (have >= most ? ' is-full' : '') + (tap ? ' tk-on' : ''), ...(tap ? { type: 'button', onclick: tap } : {}) },
    h('span', { class: 'tkn-need__faces' }, faces), h('b', null, words), h('span', { class: 'tkn-need__count' }, `${Math.min(have, 999)}/${most}`), h('i', null, glyph(have >= most ? 'check' : 'cross')));
  const stat = (name, from, to) => h('p', null, h('span', null, name), h('b', null, from), glyph('next'), h('b', { class: 'is-more' }, to));

  /** Ten of a grade become one of the next: nobody knows who. */
  function tenOf({ grade, have, need: most, ready }, people) {
    const free = people.flatMap(({ ones }) => ones), first = free[0] ?? { grade, face: grade };
    return [
      h('div', { class: 'tkn-stage' }, h('h3', null, t('升阶预览')), podium(person(first), grade), arrow(), podium(h('span', { class: 'tkn-person is-secret', style: { '--grade': GRADE_COLOURS[grade + 1] } }, staffIcon({ grade: grade + 1, face: 5 }), h('b', null, '?')), grade + 1)),
      h('div', { class: 'tkn-stats' }, stat(t('看店收入'), percent(GRADES[grade].income), percent(GRADES[grade + 1].income)), GRADES[grade + 1].points > 0 && stat(t('头家属性'), `+${GRADES[grade].points || 0}`, `+${GRADES[grade + 1].points}`)),
      heading(t('所需材料')),
      h('div', { class: 'tkn-needs' }, h('ul', { class: 'tkn-ten', 'aria-hidden': 'true' }, Array.from({ length: most }, (_, i) => h('li', null, free[i] && face(free[i], 'is-small')))), need([], t`${GRADES[grade].letter} 级员工`, have, most)),
      h('footer', { class: 'tkn-foot' }, confirm(ready, () => own.merge(grade))),
    ];
  }
  const confirm = (ready, go) => { const button = redButton(t('确认合成'), go); button.disabled = !ready; return button; };

  /** One of the grade rises: himself, the same ones, some others and 燕窝. */
  function rising({ grade, need: most, same, nest, joker: cards }, people) {
    const save = getSave();
    if (!people.length) {
      const first = { grade, face: grade };
      return [
        h('div', { class: 'tkn-stage' }, h('h3', null, t('升阶预览')), podium(person(first, 'is-secret'), grade), arrow(), podium(person({ ...first, grade: grade + 1 }, 'is-secret'), grade + 1)),
        h('div', { class: 'tkn-stats' }, stat(t('看店收入'), percent(GRADES[grade].income), percent(GRADES[grade + 1].income)), stat(t('头家属性'), `+${GRADES[grade].points}`, `+${GRADES[grade + 1].points}`)),
        heading(t('所需材料')),
        h('div', { class: 'tkn-needs' }, need([face(first, 'is-small')], t`一样的 ${GRADES[grade].letter} 级员工`, 0, same.need), need([], t`其他 ${GRADES[grade].letter} 级员工`, 0, most - same.need), need([clay('e_nest')], t('燕窝'), nest.have, nest.need)),
        h('footer', { class: 'tkn-foot' }, confirm(false)),
      ];
    }
    if (!people.some((one) => one.face === rise?.face)) rise = { face: people[0].face, picked: [] };
    const at = people.findIndex((one) => one.face === rise.face), pickFace = (by) => { rise = { face: people[(at + by + people.length) % people.length].face, picked: [] }; sfx('tap'); redraw(); };
    // the 小丑卡 comes along by itself where somebody is missing without it; from then on it is as the player taps it
    const byCard = cards > 0 && (rise.card ?? (!rules.party(save, grade, rise.face, rise.picked).full && rules.party(save, grade, rise.face, rise.picked, true).full));
    const { alike, any, pool, joker, full, own: mine } = rules.party(save, grade, rise.face, rise.picked, byCard, rise.lead), next = { ...alike[0], grade: grade + 1 }, legend = rules.legendOf(next), now = rules.worth(alike[0]), then = rules.worth(next);
    const others = most - same.need, jokerFace = h('span', { class: 'tkn-face is-small is-joker' }, stockIcon('jokerA'));
    // the others: a tap puts the next ones of the row in their place
    const swap = pool.length > any.length ? () => {
      const from = pool.indexOf(any.at(-1)), order = [...pool.slice(from + 1), ...pool.slice(0, from + 1)];
      rise.picked = order.slice(0, any.length).map(({ id }) => id); sfx('tap'); redraw();
    } : null;
    const turnLead = mine.length > 1 ? () => { rise.lead = mine[(mine.indexOf(alike[0]) + 1) % mine.length].id; sfx('tap'); redraw(); } : null;
    return [
      h('div', { class: 'tkn-stage' }, h('h3', null, t('升阶预览')),
        podium(person(alike[0]), grade), arrow(), podium(person(next), grade + 1, 'is-next'),
        people.length > 1 && [h('button', { class: 'tkn-turn is-left tk-on', type: 'button', 'aria-label': t('上一位'), onclick: () => pickFace(-1) }, glyph('back')), h('button', { class: 'tkn-turn is-right tk-on', type: 'button', 'aria-label': t('下一位'), onclick: () => pickFace(1) }, glyph('next'))]),
      h('h4', { class: 'tkn-name' }, h('b', null, fullName(next)), h('small', null, PERKS[next.perk].name)),
      h('div', { class: 'tkn-stats' }, stat(t('看店收入'), percent(now.income), percent(then.income)),
        then.attr && stat(plus.hero.ATTRS[then.attr].name, `+${now.points ?? 0}`, `+${then.points}`), legend && h('p', { class: 'tkn-legend' }, legend.line)),
      heading(t('所需材料')),
      h('div', { class: 'tkn-needs' },
        need([...alike.map((one) => face(one, 'is-small')), joker === 'same' && jokerFace], t`一样的 ${GRADES[grade].letter} 级员工`, alike.length + (joker === 'same' ? 1 : 0), same.need, turnLead),
        need([...any.map((one) => face(one, 'is-small')), joker === 'any' && jokerFace], t`其他 ${GRADES[grade].letter} 级员工`, any.length + (joker === 'any' ? 1 : 0), others, swap),
        h('div', { class: cards > 0 ? 'tkn-needs__two' : '' }, need([clay('e_nest')], t('燕窝'), nest.have, nest.need), cards > 0 && h('button', { class: 'tkn-need is-card tk-on' + (byCard ? ' is-full' : ''), type: 'button', 'aria-pressed': String(!!byCard), onclick: () => { rise.card = !byCard; sfx(byCard ? 'tap' : 'star'); redraw(); } },
          h('span', { class: 'tkn-need__faces' }, stockIcon('jokerA')), h('b', null, t('小丑卡')), h('span', { class: 'tkn-need__count' }, `×${cards}`), h('i', null, byCard ? glyph('check') : '')))),
      h('footer', { class: 'tkn-foot' }, confirm(full && nest.have >= nest.need, () => own.merge(grade, rise.face, any.map(({ id }) => id), !!byCard, rise.lead))),
    ];
  }

  /** Who came out of it, alone in the light. */
  function newOne() {
    const gain = rules.worth(born), legend = rules.legendOf(born);
    return [
      h('div', { class: 'tkn-stage is-born' + (born.grade > 3 ? ' is-legend' : '') }, h('i', { class: 'tkn-rays' }), h('h3', null, t('合成成功！')), podium(person(born), born.grade)),
      h('h4', { class: 'tkn-name' }, h('b', null, fullName(born)), h('small', null, PERKS[born.perk].name)),
      h('div', { class: 'tkn-stats' }, h('p', null, h('span', null, t('看店收入')), h('b', { class: 'is-more' }, `+${percent(gain.income)}`)), gain.attr && h('p', null, h('span', null, attrIcon(gain.attr), plus.hero.ATTRS[gain.attr].name), h('b', { class: 'is-more' }, `+${gain.points}`)), legend && h('p', { class: 'tkn-legend' }, legend.line)),
      h('footer', { class: 'tkn-foot' }, redButton(t('好'), () => { forget(); sfx('tap'); redraw(); })),
    ];
  }

  return { head, team, errands, merge, show: (id) => { stageId = id; }, cameOut: (one) => { born = one; rise = null; }, closed: () => { forget(); step = null; } };
}
