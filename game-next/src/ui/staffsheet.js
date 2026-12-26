// 员工: the staff of the venues that trade (game/staff.js). One sheet with three pages: 看店 (the venues
// and who minds them; whoever is to be chosen or looked at comes up in a window, sorted by grade),
// 派工 (today's errands), 合成 (ten of a grade become one of the next; for A and S a window asks who rises). New ones come from the page of draws.
// Same shape as the other sheets: { el, render(params) }, redrawn by the shell after every change of the save.
import { h, glyph } from './dom.js';
import { button, sheetBar, infoButton } from './parts.js';
import { coinIcon, shardIcon } from './skillicons.js';
import { staffIcon, stockIcon, staminaIcon, attrIcon, GRADE_COLOURS } from './lifeicons.js';
import { big, everySecond, longTime } from './lifeparts.js';
import { builtStageIds } from './venues.js';
import { createCrewPages } from './crewpages.js';
import { BRIGHT } from '../upcoming.js';
import { t } from '../lang/lang.js';

const PAGES = ['team', 'errands', 'merge'];
const percent = (share) => `${Math.round(share * 1000) / 10}%`;

export function createStaff({ data, on, plus, getSave, show, closeSheet, toast, sfx }) {
  const rules = plus.staff, { GRADES, PERKS, MATERIALS } = rules, ATTRS = plus.hero.ATTRS;
  const shopOf = (stageId) => plus.business.shopState(getSave(), stageId, on.now());
  const venues = () => builtStageIds(data).filter((id) => shopOf(id));
  const bag = () => plus.collection.drawPrice(getSave(), data);
  // a 厨神 goes by the title; the full name where there is room for it
  const plainName = (one) => rules.staffName(one);
  const nameOf = (one) => rules.legendOf(one)?.title ?? plainName(one);
  const fullName = (one) => { const title = rules.titleOf(one); return title ? `${title} · ${plainName(one)}` : plainName(one); };

  let page = 'team';
  // The window: { post: stageId, seat: id of who sits there | null } | { errand: id } (a tap sends) | { all: true, look: id | null }
  // | { rise: grade, face, picked: ids of the others }
  let win = null, winGrade = 4;
  let fresh = null;            // who came out of the last 合成: { one }

  /* ------------------------------------------------------------------ parts */

  // What a member of staff brings, in words.
  function brings(one) {
    const own = rules.worth(one), legend = rules.legendOf(one), lines = [t`看店：这间店每小时 +${percent(own.income)}`];
    if (own.hours) lines.push(t`${PERKS.keeper.name}：钱箱多装 ${own.hours} 小时`);
    if (own.errand) lines.push(t`${PERKS.runner.name}：派工多拿 ${percent(own.errand)}`);
    if (own.crate) lines.push(t`${PERKS.buyer.name}：建材包 ${percent(own.crate)} 机会多 1 个`);
    return [legend && h('small', { class: 'tkm-gift' }, legend.line), ...lines.map((line) => h('small', null, line))];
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
        h('p', { class: 'tkm-name' }, h('strong', null, fullName(one)), gradeTag(one.grade), attrTag(one)),
        brings(one),
        h('em', null, whereText(one))),
      action);
  }

  /* ------------------------------------------------------------------- 员工 */

  // the same person minds the venue of this window already (not the one whose place is to be taken)
  const twin = (one) => !!win?.post && rules.twinIn(getSave(), win.post, one.face, win.seat);
  function send(one) {
    const { post, errand, seat } = win ?? {};
    if (twin(one)) { sfx('error'); toast(t`${plainName(one)}已经在这间店了`); return; }
    win = null;
    if (errand) {
      const res = on.sendStaff(errand, one.id);
      if (!res.ok) { sfx('error'); toast(res.reason === 'gone' ? t('这件事今天已经有人去了') : t('这位员工现在没空')); return; }
      sfx('buy');
      toast(t`${nameOf(one)}出门了`);
      return;
    }
    const stageId = post ?? freeSeat(one);
    if (!stageId) { sfx('error'); toast(freeSeat() ? t`有空位的店都已经有${plainName(one)}了` : t('每间店的位置都有人了，扩建会多一个位置')); render(); return; }
    const before = seat ? on.unpostStaff(seat) : null;      // he takes the place of who sat there
    const res = on.postStaff(stageId, one.id);
    if (before?.coins) res.coins = (res.coins ?? 0) + before.coins;
    if (!res.ok) { sfx('error'); toast(res.reason === 'seats' ? t('这间店的位置满了') : t('这位员工现在没空')); return; }
    sfx('buy');
    toast(t`${nameOf(one)}去「${data.STAGES[stageId].name}」看店了` + tillNote(res));
  }
  // the till of a shop is emptied when its team changes (life.js)
  const tillNote = (res) => (res.coins ? t`，钱箱的 ${big(res.coins)} 金币先收了` : '');
  function recall(one) {
    win = null;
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
      const open = () => openWindow({ post: stageId, seat: one?.id ?? null });
      return one
        ? h('button', { class: 'tkm-seat tk-on', type: 'button', style: { '--grade': GRADE_COLOURS[one.grade] }, 'aria-label': t`${nameOf(one)}，换人或叫回来`, onclick: open }, staffIcon(one), letter(one.grade), h('small', null, nameOf(one)))
        : h('button', { class: 'tkm-seat is-free tk-on', type: 'button', 'aria-label': t('空位，安排员工'), onclick: open }, h('i', { class: 'tkm-plus' }, '+'), h('small', null, t('空位')));
    });
    return h('div', { class: 'tkm-venue' },
      h('p', null, h('strong', null, data.STAGES[stageId].name), h('span', null, t`${shop.level} 级`), h('span', { class: 'tkm-venue__hour' }, coinIcon(), t`每小时 ${big(shop.hour)}`),
        shop.staff.income > 0 && h('em', null, `+${percent(shop.staff.income)}`)),
      h('div', { class: 'tkm-seats' }, seats));
  }

  const freeSeat = (one) => venues().find((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats && !(one && rules.twinIn(getSave(), id, one.face)); });

  function teamPage() {
    const save = getSave(), all = save.staff.list.length, free = rules.freeStaff(save).length;
    return [
      venues().map(venueRow),
      all === 0
        ? h('div', { class: 'tkm-all' }, h('p', null, t('还没有员工')), button(t('去招聘'), { variant: 'yellow', cls: 'tk-btn--small', onclick: toDraw }))
        : h('div', { class: 'tkm-all' }, h('p', null, h('b', null, t`员工 ${all} 位`), h('span', null, t`空闲 ${free} 位`)),
          button(t('全部员工'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => openWindow({ all: true, look: null }) })),
    ];
  }

  /* ------------------------------------------------------------ the window */
  // Who can go: the free ones, best first; for an errand those who bring back more come first.
  const choosable = () => (win.all ? getSave().staff.list : rules.freeStaff(getSave()));
  function openWindow(next) {
    win = next;
    // a venue wants the best there is; an errand whoever brings back more, or the one missed least
    const list = choosable(), grades = list.map(({ grade }) => grade), more = (one) => rules.worth(one).errand ?? 0;
    const runner = win.errand && list.filter(more).sort((a, b) => more(b) - more(a))[0];
    const able = list.filter((one) => !twin(one)).map(({ grade }) => grade);
    winGrade = !grades.length ? 4 : win.errand ? runner?.grade ?? Math.min(...grades) : Math.max(...(able.length ? able : grades));
    sfx('tap');
    render();
  }
  function closeWindow() { win = null; sfx('tap'); render(); }

  const tileName = (one) => { const name = nameOf(one); return h('b', { class: name.length > 9 ? 'is-long is-longer' : name.length > 7 ? 'is-long' : '' }, name); };
  // One of the staff in the window: the face, the name and what counts here.
  function personTile(one) {
    const own = rules.worth(one), at = win.all && rules.whereabouts(getSave(), one.id), here = twin(one);
    const gift = win.errand ? own.errand && `+${percent(own.errand)}` : `+${percent(own.income)}`;
    return h('button', {
      class: 'tkm-person tk-on' + (win.look === one.id ? ' is-current' : '') + (fresh?.one?.id === one.id ? ' is-fresh' : '') + (here ? ' is-here' : ''), type: 'button', style: { '--grade': GRADE_COLOURS[one.grade] },
      onclick: () => { if (!win.all) { send(one); return; } win.look = win.look === one.id ? null : one.id; sfx('tap'); render(); },
    }, staffIcon(one), tileName(one), h('span', { class: gift ? '' : 'is-none' }, gift || t('没有加成')), h('small', null, at ? (at.post ? data.STAGES[at.post].name : t('派工中')) : here ? t('已在店里') : [PERKS[one.perk].name, own.attr && [' ', attrIcon(own.attr)]]));
  }

  function windowPart() {
    if (!win) return null;
    if (win.rise !== undefined) return risePart();
    const save = getSave(), list = choosable(), seated = win.seat && save.staff.list.find(({ id }) => id === win.seat);
    const errand = win.errand && rules.errandsToday(save, on.now(), bag()).find(({ id }) => id === win.errand);
    const key = (one) => (win.errand ? rules.worth(one).errand ?? 0 : twin(one) ? -1 : 0);
    const shown = list.filter(({ grade }) => grade === winGrade).sort((a, b) => key(b) - key(a) || a.id - b.id);
    const look = win.look && shown.find(({ id }) => id === win.look), at = look && rules.whereabouts(save, look.id);
    return h('div', { class: 'tkm-window', onclick: (event) => { if (event.target === event.currentTarget) closeWindow(); } },
      h('div', { class: 'tkm-win', role: 'dialog', 'aria-modal': 'true' },
        h('header', null, h('h3', null, win.all ? [t('全部员工'), infoButton(() => el, gradeName(rules.LEGEND_FROM), legendList)] : errand ? t`${errand.name}：派谁？` : t`谁来看「${data.STAGES[win.post].name}」？`),
          h('button', { class: 'tkm-win__close tk-on', type: 'button', 'aria-label': t('关闭'), onclick: closeWindow }, glyph('cross'))),
        seated && h('ul', { class: 'tkm-list' }, card(seated, button(t('叫回'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => recall(seated) }))),
        h('nav', { class: 'tkm-grades' }, GRADES.map(({ letter: sign, name }, grade) => {
          const count = list.filter((one) => one.grade === grade).length;
          return h('button', { class: 'tkm-gradetab tk-on' + (grade === winGrade ? ' is-current' : ''), type: 'button', disabled: count === 0, style: { '--grade': GRADE_COLOURS[grade] }, 'aria-pressed': String(grade === winGrade), 'aria-label': t`${gradeName(grade)}，${count} 位`,
            onclick: () => { winGrade = grade; win.look = null; sfx('tap'); render(); } }, h('b', null, sign), h('span', null, name), h('small', null, `×${count}`));
        }).reverse()),
        list.length ? h('div', { class: 'tkm-people' }, shown.map(personTile))
          : h('div', { class: 'tkm-win__none' }, h('p', null, t('没有空闲的员工')), button(t('去招聘'), { variant: 'yellow', onclick: toDraw })),
        look && h('ul', { class: 'tkm-list' }, card(look, at?.post ? button(t('叫回'), { variant: 'paper', cls: 'tk-btn--small', onclick: () => recall(look) }) : at ? null : button(t('看店'), { variant: 'yellow', cls: 'tk-btn--small', onclick: () => send(look) })))));
  }
  /* ------------------------------------------------------------------- 派工 */

  function takeBack(job) {
    const res = on.collectErrand(job.index);
    if (!res.ok) return;
    sfx('star');
    toast(t`${nameOf(job.one)}回来了：${res.gifts.map(({ what, count }) => (what === 'coins' ? t`金币 ${count}` : what === 'stamina' ? t`体力 +${count}` : what === 'shards' ? t`技能碎片 ×${count}` : `${MATERIALS[what].name} ×${count}`)).join(t('、'))}`);
  }

  // 终身卡: somebody for every errand that is left
  function sendEvery() {
    if (!plus.pass.owned(getSave())) { sfx('tap'); show('pass'); return; }
    const res = on.sendAll();
    if (res.ok) { sfx('serve'); toast(t`派了 ${res.sent} 位`); return; }
    sfx('error');
    toast(res.reason === 'nobody' ? t('没有空闲的员工') : t('今天的差事都派完了'));
  }

  const clocks = [];      // [{ el, job }] of errands under way, counted down every second
  function errandsPage() {
    const save = getSave(), now = on.now(), jobs = rules.jobsState(save, now, bag());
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
      h('h3', { class: 'tkm-head tkm-head--all' }, t('今天的差事'), plus.pass.offered(save, data) && h('button', { class: 'tk-btn tk-btn--red tk-btn--small tk-on', type: 'button', onclick: sendEvery }, !plus.pass.owned(save) && glyph('lock'), t('一键派工'))),
      h('ul', { class: 'tkm-list' }, rules.errandsToday(save, now, bag()).map((errand) => h('li', { class: 'tkm-errand' + (errand.sent ? ' is-sent' : '') },
        h('div', { class: 'tkm-who' },
          h('p', { class: 'tkm-name' }, h('strong', null, errand.name), h('span', null, t`${errand.hours} 小时`)),
          h('div', { class: 'tkm-chips' }, errand.gives.map(([what, count]) => giftChip({ what, count })))),
        errand.sent ? h('span', { class: 'tk-stamp' }, t('派了'))
          : button(t('派人'), { variant: 'yellow', cls: 'tk-btn--small', onclick: () => openWindow({ errand: errand.id }) })))),
    ];
  }

  /* ------------------------------------------------------------------- 合成 */

  const toDraw = () => { win = null; show('draw', { kind: 'staff' }); };
  // One step: ten of a grade, or for the two highest a few of the same person, some others and 燕窝; and who comes out of it.
  function mergeRow({ grade, have, need, same, nest, joker, ready }) {
    const side = (of, line, short, more) => h('div', { class: 'tkm-step__side', style: { '--grade': GRADE_COLOURS[of] } }, h('span', { class: 'tkm-step__face' }, staffIcon({ grade: of, face: of }), letter(of)), h('b', { class: short ? 'is-short' : '' }, line), more);
    return h('li', { class: 'tkm-step' + (ready ? ' is-ready' : '') },
      side(grade, `${have}/${need}`, have < need, [same && h('small', { class: same.have < same.need ? 'is-short' : '' }, t`一样 ${Math.min(same.have, same.need)}/${same.need}`), joker > 0 && h('i', { class: 'tkm-step__joker', role: 'img', 'aria-label': t`小丑卡 ${joker}` }, stockIcon('jokerA'))]),
      nest && [h('i', { class: 'tkm-step__sign' }, '+'), h('div', { class: 'tkm-step__side is-thing' }, h('span', { class: 'tkm-step__face' }, stockIcon('nest')), h('b', { class: nest.have < nest.need ? 'is-short' : '' }, `${nest.have}/${nest.need}`))],
      h('i', { class: 'tkm-step__sign' }, glyph('next')),
      side(grade + 1, GRADES[grade + 1].name),
      same ? h('button', { class: `tk-btn tk-btn--small tk-btn--${ready ? 'yellow' : 'paper'} tkm-step__go tk-on`, type: 'button', disabled: !have, onclick: () => openRise(grade) }, t('选人'))
        : h('button', { class: 'tk-btn tk-btn--small tk-btn--yellow tkm-step__go tk-on', type: 'button', disabled: !ready, onclick: () => merge(grade) }, t('合成')));
  }
  // Who rises to 名厨 or 厨神: all the people of the grade below, and who goes for the one that is chosen.
  function openRise(grade) { win = { rise: grade, face: rules.risers(getSave(), grade)[0].face, picked: [] }; sfx('tap'); render(); }
  function risePart() {
    const save = getSave(), { rise: grade, face } = win, { need, same, nest, joker: cards } = rules.mergeState(save)[grade];
    // the 小丑卡 comes along by itself where somebody is missing without it; from then on it is as the player taps it
    const byCard = cards > 0 && (win.card ?? (!rules.party(save, grade, face, win.picked).full && rules.party(save, grade, face, win.picked, true).full));
    const { alike, any, pool, joker, full, own } = rules.party(save, grade, face, win.picked, byCard, win.lead);
    const next = { ...alike[0], grade: grade + 1, face }, legend = rules.legendOf(next), enough = nest.have >= nest.need;
    // another one instead of this one: the next in the row who does not go yet
    const swap = (at) => {
      const from = pool.indexOf(any[at]), other = [...pool.slice(from + 1), ...pool.slice(0, from)].find((one) => !any.includes(one));
      if (!other) { sfx('error'); return; }
      win.picked = any.map((one, i) => (i === at ? other.id : one.id)); sfx('tap'); render();
    };
    // which of several of the same person rises: his perk and his attribute stay
    const turnLead = own.length > 1 && (() => { win.lead = own[(own.indexOf(alike[0]) + 1) % own.length].id; sfx('tap'); render(); });
    const slot = (one, word, tap) => h(tap && one ? 'button' : 'div', { class: 'tkm-slot' + (one ? '' : ' is-empty') + (tap && one ? ' tk-on' : ''), ...(tap && one ? { type: 'button', onclick: tap, 'aria-label': t`${word}：${plainName(one)}，点一下换人` } : {}), style: { '--grade': GRADE_COLOURS[grade] } },
      h('span', { class: 'tkm-slot__face' }, one ? staffIcon(one) : '?'), h('small', null, word));
    const playCard = (on) => { win.card = on; sfx(on ? 'star' : 'tap'); render(); };
    const cardSlot = (word) => h('button', { class: 'tkm-slot is-joker tk-on', type: 'button', 'aria-label': t('小丑卡，点一下收回'), onclick: () => playCard(false) }, h('span', { class: 'tkm-slot__face' }, stockIcon('jokerA')), h('small', null, word));
    return h('div', { class: 'tkm-window', onclick: (event) => { if (event.target === event.currentTarget) closeWindow(); } },
      h('div', { class: 'tkm-win tkm-rise', role: 'dialog', 'aria-modal': 'true' },
        h('header', null, h('h3', null, t`升 ${gradeName(grade + 1)}：选谁？`, infoButton(() => el, t('合成'), ABOUT.merge)),
          h('button', { class: 'tkm-win__close tk-on', type: 'button', 'aria-label': t('关闭'), onclick: closeWindow }, glyph('cross'))),
        h('div', { class: 'tkm-people' }, rules.risers(save, grade).map((one) => {
          const count = one.ones.length;
          return h('button', { class: 'tkm-person tk-on' + (one.face === face ? ' is-current' : ''), type: 'button', 'aria-pressed': String(one.face === face), style: { '--grade': GRADE_COLOURS[grade] },
            onclick: () => { win.face = one.face; win.picked = []; delete win.card; delete win.lead; sfx('tap'); render(); } }, staffIcon({ grade, face: one.face }), tileName({ grade: 0, face: one.face }), h('span', { class: count < same.need ? 'is-short' : '' }, `${count}/${same.need}`));
        })),
        h('div', { class: 'tkm-rise__out', style: { '--grade': GRADE_COLOURS[grade + 1] } },
          h('span', { class: 'tkm-step__face' }, staffIcon(next), letter(grade + 1)),
          h('div', null, h('b', null, fullName(next)), alike[0] && h('p', { class: 'tkm-rise__keeps' }, PERKS[next.perk].name, attrTag(next)), h('small', null, legend ? legend.line : t`看店：这间店每小时 +${percent(GRADES[grade + 1].income)}`),
            legend && save.staff.list.some((one) => one.face === face && one.grade >= rules.LEGEND_FROM) && h('small', { class: 'is-short' }, t('这位厨神已经有了，能力只算一次。')))),
        h('div', { class: 'tkm-slots' }, Array.from({ length: same.need }, (_, i) => (joker === 'same' && i === alike.length ? cardSlot(t('一样')) : slot(alike[i], i ? t('一样') : t('自己'), !i && turnLead))),
          Array.from({ length: need - same.need }, (_, i) => (joker === 'any' && i === need - same.need - 1 ? cardSlot(t('随意')) : slot(any[i], t('随意'), () => swap(i))))),
        h('div', { class: 'tkm-rise__go' }, h('span', { class: 'tkm-nest' }, stockIcon('nest'), h('b', { class: enough ? '' : 'is-short' }, `${nest.have}/${nest.need}`)),
          cards !== null && h('button', { class: 'tkm-card tk-on' + (byCard ? ' is-on' : ''), type: 'button', disabled: !cards, 'aria-pressed': String(!!byCard), 'aria-label': t`小丑卡 ${cards}`, onclick: () => playCard(!byCard) }, stockIcon('jokerA'), h('b', null, byCard ? `1/${cards}` : `×${cards}`)),
          button(t('合成'), { variant: 'yellow', disabled: !full || !enough, onclick: () => merge(grade, face, any.map(({ id }) => id), !!byCard, win.lead) }))));
  }
  function merge(grade, face, picked, card, lead) {
    const res = on.mergeStaff(grade, face, picked, card, lead);
    if (!res.ok) return;
    win = null;
    fresh = { one: res.one };
    pages?.cameOut(res.one);
    sfx(res.one.grade >= 3 ? 'fever' : 'star');
    render();
  }
  function mergePage() {
    const save = getSave(), born = fresh?.one && save.staff.list.includes(fresh.one) && fresh.one;
    return [
      born ? h('ul', { class: 'tkm-list tkm-born' }, card(born, null, 'is-fresh')) : null,
      h('ul', { class: 'tkm-steps' }, rules.mergeState(save).map(mergeRow)),
      h('div', { class: 'tkm-all' }, h('p', null, h('b', null, t`空闲 ${rules.freeStaff(save).length} 位`), h('span', { class: 'tkm-nest' }, stockIcon('nest'), t`燕窝 ${rules.stockOf(save, 'nest')}`), rules.stockOf(save, 'jokerA') > 0 && h('span', { class: 'tkm-nest' }, stockIcon('jokerA'), t`小丑卡 ${rules.stockOf(save, 'jokerA')}`)),
        button(t('去招聘'), { variant: 'paper', cls: 'tk-btn--small', onclick: toDraw })),
    ];
  }

  /* --------------------------------------------------------------- what 「！」 says */
  // The twelve 厨神 and what each does; the ones in the house in colour. Behind the 「！」 of the window with everybody.
  function legendList() {
    const mine = new Set(getSave().staff.list.filter((one) => rules.legendOf(one)).map(({ face }) => face % rules.LEGENDS.length));
    return [h('p', null, t('每位有自己的能力，拥有就生效，不用看店。同一位只算一次。')), h('ul', { class: 'tkm-legends' }, rules.LEGENDS.map((_, face) => {
      const one = { grade: rules.LEGEND_FROM, face }, { title, line } = rules.legendOf(one);
      return h('li', { class: mine.has(face) ? 'is-mine' : '' }, staffIcon(one), h('b', null, title), h('span', null, line));
    }))];
  }
  const ABOUT = {
    team: () => [h('p', null, t('员工看店，那间店每小时赚得更多。B 级师傅起还加头家的属性。')), h('p', null, t('同一间店不能放同一个人物，等级不同也不行。')),
      h('ul', { class: 'tkm-about' }, GRADES.map(({ income, points }, grade) => h('li', null, letter(grade), h('b', null, gradeName(grade)), h('span', null, `+${percent(income)}` + (points ? t`，属性 +${points}` : ''))))),
      h('p', null, Object.values(PERKS).map(({ name }) => name).join(t('、')) + t('：每位员工有一样专长，点开全部员工就看得到。'))],
    errands: () => h('p', null, t('每件差事一天一次，明天换新的。派出去的员工要到回来才有空。')),
    merge: () => [h('p', null, t('同一级的空闲员工，够数就合成 1 位高一级的。看店和派工中的不会用到。')),
      [2, 3].map((grade) => h('p', null, t`升 ${GRADES[grade + 1].letter} 级：自己 + ${rules.MERGE.same[grade] - 1} 位一样的 + ${rules.MERGE.people[grade] - rules.MERGE.same[grade]} 位随意的。`)),
      h('p', null, t('「一样」是同一级的同一位员工。随意的那几位，点一下可以换人。')), h('p', null, t('升 A 级和 S 级还要燕窝：派工「去燕屋采燕窝」和每周最后一个宝箱才有。')),
      h('p', null, h('b', null, t('A 级小丑卡')), t('：升 S 级时可以当任何一位 A 级员工，每次最多用 1 张。一个大关 90 颗星拿满，就送 1 张。'))],
  };

  /* ------------------------------------------------------------------ sheet */

  const body = h('div', { class: 'tkm-body' }), clock = { tick: null };
  // the same three pages in the bright look: crewpages.js
  const pages = BRIGHT && createCrewPages({ data, plus, rules, on, getSave, sfx, toast, show, shopOf, venues, nameOf, fullName, percent, attrTag, openWindow, toDraw, takeBack, sendEvery, clocks, merge, redraw: () => render(), longTimeLeft: (left) => t`还要 ${longTime(left)}` });
  const TABS = { team: t('看店'), errands: t('派工'), merge: t('合成') };
  function turnTo(next) { page = next; win = null; sfx('tap'); render(); }

  let asked = null;
  function render(params) {
    // what the page was opened with counts once: after every change it is drawn again with the same `params`
    if (params !== asked && params?.tab && PAGES.includes(params.tab)) {
      page = params.tab; win = null;
      if (params.post) { pages && pages.show(params.post); }
      if (params.post) { win = { post: params.post, seat: null }; winGrade = Math.max(0, ...rules.freeStaff(getSave()).filter((one) => !twin(one)).map(({ grade }) => grade)); }
    }
    asked = params ?? asked;
    const save = getSave(), dots = { errands: rules.staffWaiting(save, on.now()) && t('有人回来了'), merge: rules.mergeable(save).length > 0 && t('可以合成') };
    if (pages) {
      const names = PAGES.map((id) => ({ id, name: TABS[id], dot: dots[id] }));
      clock.tick = null;
      const list = body.querySelector('.tkn-list')?.scrollTop ?? 0;
      body.replaceChildren(...pages.head(page, names, turnTo, ABOUT[page], closeSheet), h('div', { class: `tkn-page is-${page}` }, page === 'team' ? pages.team(clock) : page === 'errands' ? pages.errands(bag()) : pages.merge()));
      const over = windowPart();
      if (over) body.append(over);
      if (body.querySelector('.tkn-list')) body.querySelector('.tkn-list').scrollTop = list;
      return;
    }
    const tab = (id) => h('button', { class: 'tkm-tab tk-on' + (id === page ? ' is-current' : ''), type: 'button', 'aria-pressed': String(id === page), onclick: () => turnTo(id) },
      h('span', null, TABS[id]), dots[id] && h('i', { class: 'tk-btn__dot', role: 'img', 'aria-label': dots[id] }));
    const scroll = body.querySelector('.tk-scroll')?.scrollTop ?? 0;
    body.replaceChildren(
      sheetBar(t('员工'), closeSheet, h('div', { class: 'tk-coins', 'aria-label': t`金币 ${save.coins}` }, h('i', { class: 'tk-coin' }), h('span', null, big(save.coins))), ABOUT[page]),
      h('nav', { class: 'tkm-tabs' }, PAGES.map(tab)),
      h('div', { class: 'tk-scroll' }, h('div', { class: 'tk-col tkm-col' }, page === 'team' ? teamPage() : page === 'errands' ? errandsPage() : mergePage())));
    const over = windowPart();
    if (over) body.append(over);
    body.querySelector('.tk-scroll').scrollTop = scroll;
  }

  const el = h('section', { class: 'tk-sheet tkm-manage' + (BRIGHT ? ' is-bright is-crew' : ''), hidden: true }, body);
  // errands under way count down; the one that comes back shows its button
  everySecond(el, () => {
    if (page === 'team') clock.tick?.();
    if (page !== 'errands' || !clocks.length) return;
    const now = on.now();
    if (clocks.some(({ job }) => job.left - 1 <= 0 || rules.jobsState(getSave(), now).find(({ index }) => index === job.index)?.ready)) { render(); return; }
    for (const { el: text, job } of clocks) { job.left = Math.max(0, job.left - 1); text.textContent = t`还要 ${longTime(job.left)}`; }
  });

  return { staff: { el, render, closed() { win = null; fresh = null; asked = null; pages && pages.closed(); } } };
}
