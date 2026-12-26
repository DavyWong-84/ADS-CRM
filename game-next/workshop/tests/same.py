import re
G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def sub(f,pairs):
    s=open(G+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(G+f,'w').write(s)
sub('src/game/staff.js',[
("""/** By the grade that is given: so many of it, all free, become one of the next; `nest`: the 燕窝 that step asks for besides. */
export const MERGE = { people: [10, 10, 5, 5], nest: [0, 0, 5, 5] };""",
"""/**
 * By the grade that is given: so many of it, all free, become one of the next; `same`: how many of them must be the
 * same person, the one who rises among them (0: anybody will do); `nest`: the 燕窝 that step asks for besides.
 */
export const MERGE = { people: [10, 10, 5, 6], same: [0, 0, 2, 3], nest: [0, 0, 5, 5] };"""),
(""" * The four steps from a grade to the next: [{ grade, have, need, nest: { have, need } | null, times }]. have: the free
 * ones (whoever minds a venue or is on an errand is not taken); times: how often it can be done now.
 */""",""" * The four steps from a grade to the next: [{ grade, have, need, same: { have, need } | null, nest: { have, need } | null,
 * ready }]. have: the free ones (whoever minds a venue or is on an errand is not taken); same: the most there are of one person.
 */"""),
("""    const have = free.filter((one) => one.grade === grade).length;
    const people = MERGE.people[grade];
    return { grade, have, need: people, nest: need ? { have: nest, need } : null, times: Math.min(Math.floor(have / people), need ? Math.floor(nest / need) : Infinity) };
  });""","""    const have = free.filter((one) => one.grade === grade).length, people = MERGE.people[grade], alike = MERGE.same[grade], most = risers(save, grade)[0]?.ones.length ?? 0;
    return { grade, have, need: people, same: alike ? { have: most, need: alike } : null, nest: need ? { have: nest, need } : null, ready: have >= people && most >= alike && nest >= need };
  });"""),
("filter(({ times }) => times > 0)","filter(({ ready }) => ready)"),
("""/** The free ones of a grade become one of the next: he keeps the name and the perk of the first. */
export function merge(save, grade) {
  const step = mergeState(save)[grade];
  if (!step?.times) return { ok: false, reason: step && step.have >= step.need ? 'nest' : 'few' };
  const given = freeStaff(save).filter((one) => one.grade === grade).slice(0, step.need);
""","""/** Who can rise from a grade: [{ face, ones }], a person and all the free ones of him, those there are most of first. */
export function risers(save, grade) {
  const people = new Map();
  for (const one of freeStaff(save)) if (one.grade === grade) people.set(one.face, [...(people.get(one.face) ?? []), one]);
  return [...people].map(([face, ones]) => ({ face, ones })).sort((a, b) => b.ones.length - a.ones.length || a.face - b.face);
}
/**
 * Who goes when a person rises: { alike: [himself, the same ones], any: [the others], pool }. pool: everybody who can be
 * one of the others, first those there are fewest of, so that nobody's pair is broken up without need; `picked`: ids chosen for them.
 */
export function party(save, grade, face, picked = []) {
  const people = risers(save, grade), own = people.find((one) => one.face === face)?.ones ?? [], alike = own.slice(0, MERGE.same[grade]);
  const pool = [...people.filter((one) => one.face !== face).reverse().flatMap(({ ones }) => ones), ...own.slice(alike.length)];
  const wanted = picked.map((id) => pool.find((one) => one.id === id)).filter(Boolean), rest = pool.filter((one) => !wanted.includes(one));
  return { alike, any: [...wanted, ...rest].slice(0, MERGE.people[grade] - MERGE.same[grade]), pool };
}
/** Free ones of a grade become one of the next: he keeps the name and the perk of the first. For 名厨 and 厨神 `face` says who rises, `picked` who the others are. */
export function merge(save, grade, face, picked) {
  const step = mergeState(save)[grade];
  if (!step || step.have < step.need) return { ok: false, reason: 'few' };
  const { alike, any } = step.same ? party(save, grade, face ?? risers(save, grade)[0].face, picked) : { alike: [], any: freeStaff(save).filter((one) => one.grade === grade).slice(0, step.need) };
  const given = [...alike, ...any];
  if (step.same && alike.length < step.same.need) return { ok: false, reason: 'same' };
  if (step.nest && step.nest.have < step.nest.need) return { ok: false, reason: 'nest' };
"""),
])
sub('src/life.js',[("mergeStaff: (grade) => run((save) => staff.merge(save, grade)),","mergeStaff: (grade, face, picked) => run((save) => staff.merge(save, grade, face, picked)),")])
sub('src/ui/staffsheet.js',[
("// 派工 (today's errands), 合成 (ten of a grade become one of the next).","// 派工 (today's errands), 合成 (ten of a grade become one of the next; for A and S a window asks who rises)."),
("| { all: true, look: id | null }","| { all: true, look: id | null }\n  // | { rise: grade, face, picked: ids of the others }"),
("""  function windowPart() {
    if (!win) return null;
""","""  function windowPart() {
    if (!win) return null;
    if (win.rise !== undefined) return risePart();
"""),
("""  // One step: ten of a grade, 燕窝 for the two highest, and who comes out of it.
  function mergeRow({ grade, have, need, nest, times }) {
    const side = (of, line, short) => h('div', { class: 'tkm-step__side', style: { '--grade': GRADE_COLOURS[of] } }, h('span', { class: 'tkm-step__face' }, staffIcon({ grade: of, face: of }), letter(of)), h('b', { class: short ? 'is-short' : '' }, line));
    return h('li', { class: 'tkm-step' + (times ? ' is-ready' : '') },
      side(grade, `${have}/${need}`, have < need),""","""  // One step: ten of a grade, or for the two highest a few of the same person, some others and 燕窝; and who comes out of it.
  function mergeRow({ grade, have, need, same, nest, ready }) {
    const side = (of, line, short, more) => h('div', { class: 'tkm-step__side', style: { '--grade': GRADE_COLOURS[of] } }, h('span', { class: 'tkm-step__face' }, staffIcon({ grade: of, face: of }), letter(of)), h('b', { class: short ? 'is-short' : '' }, line), more);
    return h('li', { class: 'tkm-step' + (ready ? ' is-ready' : '') },
      side(grade, `${have}/${need}`, have < need, same && h('small', { class: same.have < same.need ? 'is-short' : '' }, t`一样 ${Math.min(same.have, same.need)}/${same.need}`)),"""),
("""      h('button', { class: 'tk-btn tk-btn--small tk-btn--yellow tkm-step__go tk-on', type: 'button', disabled: !times, onclick: () => merge(grade) }, t('合成')));
  }
  function merge(grade) {
    const res = on.mergeStaff(grade);
    if (!res.ok) return;
    fresh = { one: res.one };""","""      same ? h('button', { class: `tk-btn tk-btn--small tk-btn--${ready ? 'yellow' : 'paper'} tkm-step__go tk-on`, type: 'button', disabled: !have, onclick: () => openRise(grade) }, t('选人'))
        : h('button', { class: 'tk-btn tk-btn--small tk-btn--yellow tkm-step__go tk-on', type: 'button', disabled: !ready, onclick: () => merge(grade) }, t('合成')));
  }
  // Who rises to 名厨 or 厨神: all the people of the grade below, and who goes for the one that is chosen.
  function openRise(grade) { win = { rise: grade, face: rules.risers(getSave(), grade)[0].face, picked: [] }; sfx('tap'); render(); }
  function risePart() {
    const save = getSave(), { rise: grade, face } = win, { need, same, nest } = rules.mergeState(save)[grade], { alike, any, pool } = rules.party(save, grade, face, win.picked);
    const next = { grade: grade + 1, face }, legend = rules.legendOf(next), full = alike.length === same.need && any.length === need - same.need, enough = nest.have >= nest.need;
    // another one instead of this one: the next in the row who does not go yet
    const swap = (at) => {
      const from = pool.indexOf(any[at]), other = [...pool.slice(from + 1), ...pool.slice(0, from)].find((one) => !any.includes(one));
      if (!other) { sfx('error'); return; }
      win.picked = any.map((one, i) => (i === at ? other.id : one.id)); sfx('tap'); render();
    };
    const slot = (one, word, tap) => h(tap && one ? 'button' : 'div', { class: 'tkm-slot' + (one ? '' : ' is-empty') + (tap && one ? ' tk-on' : ''), ...(tap && one ? { type: 'button', onclick: tap, 'aria-label': t`随意：${plainName(one)}，点一下换人` } : {}), style: { '--grade': GRADE_COLOURS[grade] } },
      h('span', { class: 'tkm-slot__face' }, one ? staffIcon(one) : '?'), h('small', null, word));
    return h('div', { class: 'tkm-window', onclick: (event) => { if (event.target === event.currentTarget) closeWindow(); } },
      h('div', { class: 'tkm-win tkm-rise', role: 'dialog', 'aria-modal': 'true' },
        h('header', null, h('h3', null, t`升 ${gradeName(grade + 1)}：选谁？`, infoButton(() => el, t('合成'), ABOUT.merge)),
          h('button', { class: 'tkm-win__close tk-on', type: 'button', 'aria-label': t('关闭'), onclick: closeWindow }, glyph('cross'))),
        h('div', { class: 'tkm-people' }, rules.risers(save, grade).map((one) => {
          const count = one.ones.length;
          return h('button', { class: 'tkm-person tk-on' + (one.face === face ? ' is-current' : ''), type: 'button', 'aria-pressed': String(one.face === face), style: { '--grade': GRADE_COLOURS[grade] },
            onclick: () => { win.face = one.face; win.picked = []; sfx('tap'); render(); } }, staffIcon({ grade, face: one.face }), h('b', null, plainName(one)), h('span', { class: count < same.need ? 'is-short' : '' }, `${count}/${same.need}`));
        })),
        h('div', { class: 'tkm-rise__out', style: { '--grade': GRADE_COLOURS[grade + 1] } },
          h('span', { class: 'tkm-step__face' }, staffIcon(next), letter(grade + 1)),
          h('div', null, h('b', null, fullName(next)), h('small', null, legend ? legend.line : t`看店：这间店每小时 +${percent(GRADES[grade + 1].income)}`))),
        h('div', { class: 'tkm-slots' }, Array.from({ length: same.need }, (_, i) => slot(alike[i], i ? t('一样') : t('自己'))), Array.from({ length: need - same.need }, (_, i) => slot(any[i], t('随意'), () => swap(i)))),
        h('div', { class: 'tkm-rise__go' }, h('span', { class: 'tkm-nest' }, stockIcon('nest'), h('b', { class: enough ? '' : 'is-short' }, `${nest.have}/${nest.need}`)),
          button(t('合成'), { variant: 'yellow', disabled: !full || !enough, onclick: () => merge(grade, face, any.map(({ id }) => id)) }))));
  }
  function merge(grade, face, picked) {
    const res = on.mergeStaff(grade, face, picked);
    if (!res.ok) return;
    win = null;
    fresh = { one: res.one };"""),
("""    merge: () => [h('p', null, t('同一级的空闲员工，够数就合成 1 位高一级的。看店和派工中的不会用到。')), h(""","""    merge: () => [h('p', null, t('同一级的空闲员工，够数就合成 1 位高一级的。看店和派工中的不会用到。')),
      [2, 3].map((grade) => h('p', null, t`升 ${GRADES[grade + 1].letter} 级：自己 + ${rules.MERGE.same[grade] - 1} 位一样的 + ${rules.MERGE.people[grade] - rules.MERGE.same[grade]} 位随意的。`)),
      h('p', null, t('「一样」是同一级的同一位员工。随意的那几位，点一下可以换人。')), h("""),
])
