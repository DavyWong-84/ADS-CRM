// 经营: the staff and the building materials of the venues that trade (game/staff.js). One sheet with
// four pages: 员工 (who there is, who minds which venue, three of a grade trained into one of the next),
// 派工 (today's errands), 招聘 (hire for coins), 建材 (the stock, crates for coins).
// Same shape as the other sheets: { el, render(params) }, redrawn by the shell after every change of the save.
import { h, glyph } from './dom.js';
import { button, sheetBar } from './parts.js';
import { coinIcon, shardIcon } from './skillicons.js';
import { staffIcon, stockIcon, crateIcon, staminaIcon, attrIcon, GRADE_COLOURS } from './lifeicons.js';
import { big, everySecond, longTime } from './lifeparts.js';
import { builtStageIds } from './venues.js';
import { t } from '../lang/lang.js';

const PAGES = ['team', 'errands', 'hire', 'stock'];
const percent = (share) => `${Math.round(share * 1000) / 10}%`;

export function createStaff({ data, on, plus, getSave, show, closeSheet, toast, sfx }) {
  const rules = plus.staff, { GRADES, PERKS, MATERIALS, MATERIAL_IDS, CRATE, HIRE, TRAIN, STAFF_NAMES } = rules, ATTRS = plus.hero.ATTRS;
  const shopOf = (stageId) => plus.business.shopState(getSave(), stageId, on.now());
  const venues = () => builtStageIds(data).filter((id) => shopOf(id));
  const nameOf = (one) => STAFF_NAMES[one.face % STAFF_NAMES.length];

  let page = 'team';
  let picking = null;          // { post: stageId } | { errand: id }: the next tap on a free member of staff sends him there
  let fresh = null;            // what the last purchase brought: { one } (hired or trained) | { gift } (of a crate)

  /* ------------------------------------------------------------------ parts */

  // What a member of staff brings, in words.
  function brings(one) {
    const own = rules.worth(one), lines = [t`看店：这间店每小时 +${percent(own.income)}`];
    if (own.hours) lines.push(t`${PERKS.keeper.name}：钱箱多装 ${own.hours} 小时`);
    if (own.errand) lines.push(t`${PERKS.runner.name}：派工多拿 ${percent(own.errand)}`);
    if (own.crate) lines.push(t`${PERKS.buyer.name}：建材包 ${percent(own.crate)} 机会多 1 个`);
    return lines;
  }
  const attrTag = (one) => { const { attr, points } = rules.worth(one); return attr && h('span', { class: 'tkm-attr' }, attrIcon(attr), `${ATTRS[attr].name} +${points}`); };
  // 「S 级厨神」: the letter first, D to S
  const gradeName = (grade) => t`${GRADES[grade].letter} 级${GRADES[grade].name}`;
  const gradeTag = (grade) => h('b', { class: 'tkm-grade', style: { '--grade': GRADE_COLOURS[grade] } }, gradeName(grade));
  const letter = (grade) => h('i', { class: 'tkm-letter', style: { '--grade': GRADE_COLOURS[grade] } }, GRADES[grade].letter);

  function whereText(one) {
    const at = rules.whereabouts(getSave(), one.id);
    if (!at) return t('空闲');
    return at.post ? t`在「${data.STAGES[at.post].name}」看店` : t('派工中');
  }

  function giftChip({ what, count }) {
    if (what === 'coins') return h('span', { class: 'tkm-chip' }, coinIcon(), `×${big(count)}`);
    if (what === 'stamina') return h('span', { class: 'tkm-chip' }, staminaIcon(), `+${count}`);
    if (what === 'shards') return h('span', { class: 'tkm-chip' }, shardIcon('freeze'), t`技能碎片 ×${count}`);
    return h('span', { class: 'tkm-chip' }, stockIcon(what), `${MATERIALS[what].name} ×${count}`);
  }

  // A member of staff as a card; `action`: the button at its right, or null.
  function card(one, action = null, cls = '') {
    return h('li', { class: `tkm-one ${cls}`, style: { '--grade': GRADE_COLOURS[one.grade] } },
      h('span', { class: 'tkm-face' }, staffIcon(one)),
      h('div', { class: 'tkm-who' },
        h('p', { class: 'tkm-name' }, h('strong', null, nameOf(one)), gradeTag(one.grade), attrTag(one)),
        brings(one).map((line) => h('small', null, line)),
        h('em', null, whereText(one))),
      action);
  }

  /* ------------------------------------------------------------------- 员工 */

  function send(one) {
    const { post, errand } = picking ?? {};
    picking = null;
    if (errand) {
      const res = on.sendStaff(errand, one.id);
      if (!res.ok) { sfx('error'); toast(res.reason === 'gone' ? t('这件事今天已经有人去了') : t('这位员工现在没空')); return; }
      sfx('buy');
      toast(t`${nameOf(one)}出门了`);
      return;
    }
    const stageId = post ?? venues().find((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats; });
    if (!stageId) { sfx('error'); toast(t('每间店的位置都有人了，扩建会多一个位置')); render(); return; }
    const res = on.postStaff(stageId, one.id);
    if (!res.ok) { sfx('error'); toast(res.reason === 'seats' ? t('这间店的位置满了') : t('这位员工现在没空')); return; }
    sfx('buy');
    toast(t`${nameOf(one)}去「${data.STAGES[stageId].name}」看店了` + tillNote(res));
  }
  // the till of a shop is emptied when its team changes (life.js)
  const tillNote = (res) => (res.coins ? t`，钱箱的 ${big(res.coins)} 金币先收了` : '');
  function recall(one) {
    const res = on.unpostStaff(one.id);
    if (!res.ok) return;
    sfx('tap');
    toast(t`${nameOf(one)}回来了，现在空闲` + tillNote(res));
  }

  // One venue that trades: its seats, taken or free.
  function venueRow(stageId) {
    const shop = shopOf(stageId), save = getSave();
    const seats = Array.from({ length: shop.staff.seats }, (_, i) => {
      const one = save.staff.list.find(({ id }) => id === shop.staff.ids[i]);
      return one
        ? h('button', { class: 'tkm-seat tk-on', type: 'button', style: { '--grade': GRADE_COLOURS[one.grade] }, 'aria-label': t`${nameOf(one)}，叫回来`, onclick: () => recall(one) }, staffIcon(one), letter(one.grade), h('small', null, nameOf(one)))
        : h('button', { class: 'tkm-seat is-free tk-on' + (picking?.post === stageId ? ' is-picking' : ''), type: 'button', 'aria-label': t('空位，安排员工'), onclick: () => { picking = picking?.post === stageId ? null : { post: stageId }; sfx('tap'); render(); } }, h('i', { class: 'tkm-plus' }, '+'), h('small', null, t('空位')));
    });
    return h('div', { class: 'tkm-venue' },
      h('p', null, h('strong', null, data.STAGES[stageId].name), h('span', null, t`${shop.level} 级`), h('span', { class: 'tkm-venue__hour' }, coinIcon(), t`每小时 ${big(shop.hour)}`),
        shop.staff.income > 0 && h('em', null, `+${percent(shop.staff.income)}`)),
      h('div', { class: 'tkm-seats' }, seats));
  }

  function teamPage() {
    const save = getSave(), list = [...save.staff.list].sort((a, b) => b.grade - a.grade || a.id - b.id), open = venues();
    const hint = picking?.post ? t`点一位空闲的员工，去「${data.STAGES[picking.post].name}」看店` : null;
    return [
      open.map(venueRow),
      hint && h('p', { class: 'tkm-hint' }, hint),
      rules.trainable(save).map((grade) => h('div', { class: 'tkm-train' },
        h('p', null, t`${TRAIN} 位空闲的${gradeName(grade)}，进修成 1 位${gradeName(grade + 1)}`),
        button(t('进修'), { variant: 'yellow', cls: 'tk-btn--small', onclick: () => { const res = on.trainStaff(grade); if (res.ok) { fresh = { one: res.one }; sfx('star'); toast(t`${nameOf(res.one)}成了${gradeName(res.one.grade)}！`); } } }))),
      list.length === 0 && h('p', { class: 'tkm-none' }, t('还没有员工。到「招聘」请一位。')),
      h('ul', { class: 'tkm-list' }, list.map((one) => {
        const at = rules.whereabouts(save, one.id);
        const action = at?.post ? button(t('叫回'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => recall(one) })
          : at ? null : button(t('看店'), { variant: picking?.post ? 'yellow' : 'paper', cls: 'tk-btn--small', onclick: () => send(one) });
        return card(one, action, fresh?.one?.id === one.id ? 'is-fresh' : '');
      })),
    ];
  }

  /* ------------------------------------------------------------------- 派工 */

  function takeBack(job) {
    const res = on.collectErrand(job.index);
    if (!res.ok) return;
    sfx('star');
    toast(t`${nameOf(job.one)}回来了：${res.gifts.map(({ what, count }) => (what === 'coins' ? t`金币 ${count}` : what === 'stamina' ? t`体力 +${count}` : what === 'shards' ? t`技能碎片 ×${count}` : `${MATERIALS[what].name} ×${count}`)).join(t('、'))}`);
  }

  const clocks = [];      // [{ el, job }] of errands under way, counted down every second
  function errandsPage() {
    const save = getSave(), now = on.now(), jobs = rules.jobsState(save, now), free = rules.freeStaff(save);
    clocks.length = 0;
    return [
      jobs.length > 0 && h('ul', { class: 'tkm-list' }, jobs.map((job) => {
        const left = h('em', null, job.ready ? t('回来了！') : t`还要 ${longTime(job.left)}`);
        if (!job.ready) clocks.push({ el: left, job });
        return h('li', { class: 'tkm-one tkm-job' + (job.ready ? ' is-ready' : ''), style: { '--grade': GRADE_COLOURS[job.one.grade] } },
          h('span', { class: 'tkm-face' }, staffIcon(job.one)),
          h('div', { class: 'tkm-who' }, h('p', { class: 'tkm-name' }, h('strong', null, job.errand.name)), h('small', null, nameOf(job.one)), h('div', { class: 'tkm-chips' }, job.gifts.map(giftChip)), left),
          job.ready && button(t('收下'), { variant: 'red', cls: 'tk-btn--small', onclick: () => takeBack(job) }));
      })),
      h('h3', { class: 'tkm-head' }, t('今天的差事'), h('small', null, t('每样一天一次，明天换新的'))),
      h('ul', { class: 'tkm-list' }, rules.errandsToday(save, now).map((errand) => h('li', { class: 'tkm-errand' + (errand.sent ? ' is-sent' : '') + (picking?.errand === errand.id ? ' is-picking' : '') },
        h('div', { class: 'tkm-who' },
          h('p', { class: 'tkm-name' }, h('strong', null, errand.name), h('span', null, t`${errand.hours} 小时`)),
          h('div', { class: 'tkm-chips' }, errand.gives.map(([what, count]) => giftChip({ what, count })))),
        errand.sent ? h('span', { class: 'tk-stamp' }, t('派了'))
          : button(picking?.errand === errand.id ? t('选人') : t('派人'), { variant: 'yellow', cls: 'tk-btn--small', onclick: () => {
            if (!free.length) { sfx('error'); toast(t('没有空闲的员工：先招聘，或者把看店的叫回来')); return; }
            picking = picking?.errand === errand.id ? null : { errand: errand.id };
            sfx('tap');
            render();
          } })))),
      picking?.errand && h('p', { class: 'tkm-hint' }, t('点一位空闲的员工，派去办这件事')),
      picking?.errand && h('ul', { class: 'tkm-list' }, [...free].sort((a, b) => b.grade - a.grade).map((one) => card(one, button(t('派去'), { variant: 'yellow', cls: 'tk-btn--small', onclick: () => send(one) })))),
    ];
  }

  /* ------------------------------------------------------------------- 招聘 */

  function hire() {
    const res = on.hireStaff();
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? t`金币不够，还差 ${big(res.missing)}` : res.reason === 'full' ? t`最多 ${HIRE.most} 位员工：先让空闲的进修` : t('今天招满了，明天再来')); return; }
    fresh = { one: res.one };
    sfx(res.one.grade >= 2 ? 'star' : 'buy');
  }
  function hirePage() {
    const save = getSave(), left = rules.hiresLeft(save, on.now()), short = save.coins < HIRE.price;
    return [
      fresh?.one && save.staff.list.includes(fresh.one) && [h('h3', { class: 'tkm-head' }, t('新来的')), h('ul', { class: 'tkm-list' }, card(fresh.one, null, 'is-fresh'))],
      h('div', { class: 'tkm-card' },
        h('h3', null, t('招聘启事')),
        h('p', null, t('来的是谁看运气，从 D 级到 S 级。每位员工看店，都让那间店每小时多赚；B 级师傅起还加头家的属性。')),
        h('ul', { class: 'tkm-odds' }, GRADES.map(({ name, odds, income, points }, grade) => h('li', { style: { '--grade': GRADE_COLOURS[grade] } },
          staffIcon({ grade, face: grade }), h('b', null, letter(grade), name), h('span', null, `${odds}%`), h('small', null, `+${percent(income)}` + (points ? t`，属性 +${points}` : ''))))),
        h('button', { class: 'tk-btn tk-btn--yellow tkm-buy tk-on' + (short ? ' is-short' : ''), type: 'button', disabled: left < 1, onclick: hire }, h('span', null, t('招 1 位')), coinIcon(), h('b', null, big(HIRE.price))),
        h('p', { class: 'tkm-left' }, left > 0 ? t`今天还能招 ${left} 位` : t('今天招满了，明天再来'), h('span', null, t`员工 ${save.staff.list.length}/${HIRE.most}`))),
      h('p', { class: 'tkm-note' }, t`${TRAIN} 位同一级的空闲员工，可以在「员工」里进修成高一级：D 级学徒也能一步步变成 S 级厨神。`),
    ];
  }

  /* ------------------------------------------------------------------- 建材 */

  function buyCrate() {
    const res = on.buyCrate();
    if (!res.ok) { sfx('error'); toast(res.reason === 'coins' ? t`金币不够，还差 ${big(res.missing)}` : t('今天的建材包卖完了，明天再来')); return; }
    fresh = { gift: res.gift };
    sfx('buy');
  }
  function stockPage() {
    const save = getSave(), left = rules.cratesLeft(save, on.now()), short = save.coins < CRATE.price, gift = fresh?.gift;
    return [
      h('ul', { class: 'tkm-stock' }, MATERIAL_IDS.map((id) => h('li', { class: gift?.id === id ? 'is-fresh' : '' }, stockIcon(id), h('b', null, String(rules.stockOf(save, id))), h('small', null, MATERIALS[id].name)))),
      h('div', { class: 'tkm-card' },
        h('h3', null, crateIcon(), t('建材包')),
        gift && h('p', { class: 'tkm-got' }, t('开出来：'), gift.coins ? giftChip({ what: 'coins', count: gift.coins }) : giftChip({ what: gift.id, count: gift.count }), gift.more && h('em', null, t('采购多找到 1 个！'))),
        h('p', null, t('扩建要用建材。一包开出一样：')),
        h('ul', { class: 'tkm-odds tkm-odds--stock' }, CRATE.odds.map(([inside, weight]) => h('li', null,
          inside.coins ? coinIcon() : stockIcon(inside.id), h('b', null, inside.coins ? t('一点金币') : `${MATERIALS[inside.id].name} ×${inside.count}`), h('span', null, `${weight}%`)))),
        h('button', { class: 'tk-btn tk-btn--yellow tkm-buy tk-on' + (short ? ' is-short' : ''), type: 'button', disabled: left < 1, onclick: buyCrate }, h('span', null, t('买 1 包')), coinIcon(), h('b', null, big(CRATE.price))),
        h('p', { class: 'tkm-left' }, left > 0 ? t`今天还能买 ${left} 包` : t('今天的建材包卖完了，明天再来'))),
      h('p', { class: 'tkm-note' }, t('建材只有三个来处：建材包、派工、第 2 间店起的宝箱。')),
    ];
  }

  /* ------------------------------------------------------------------ sheet */

  const body = h('div', { class: 'tkm-body' });
  const TABS = { team: t('员工'), errands: t('派工'), hire: t('招聘'), stock: t('建材') };
  function turnTo(next) { page = next; picking = null; sfx('tap'); render(); }

  function render(params) {
    if (params?.tab && PAGES.includes(params.tab)) { page = params.tab; picking = params.post ? { post: params.post } : null; }
    const save = getSave(), back = rules.staffWaiting(save, on.now());
    const tab = (id) => h('button', { class: 'tkm-tab tk-on' + (id === page ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === page), onclick: () => turnTo(id) },
      h('span', null, TABS[id]), id === 'errands' && back && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': t('有人回来了') }));
    const scroll = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    body.replaceChildren(
      sheetBar(t('经营'), closeSheet, h('div', { class: 'tk-coins', 'aria-label': t`金币 ${save.coins}` }, h('i', { class: 'tk-coin' }), h('span', null, big(save.coins)))),
      h('nav', { class: 'tkm-tabs' }, PAGES.map(tab)),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tkm-col' }, page === 'team' ? teamPage() : page === 'errands' ? errandsPage() : page === 'hire' ? hirePage() : stockPage())));
    body.querySelector('.tk-scroll').scrollTop = scroll;
  }

  const el = h('section', { class: 'tk-sheet tkm-manage', hidden: true }, body);
  // errands under way count down; the one that comes back shows its button
  everySecond(el, () => {
    if (page !== 'errands' || !clocks.length) return;
    const now = on.now();
    if (clocks.some(({ job }) => job.left - 1 <= 0 || rules.jobsState(getSave(), now).find(({ index }) => index === job.index)?.ready)) { render(); return; }
    for (const { el: text, job } of clocks) { job.left = Math.max(0, job.left - 1); text.textContent = t`还要 ${longTime(job.left)}`; }
  });

  return { staff: { el, render, closed() { picking = null; fresh = null; } } };
}
