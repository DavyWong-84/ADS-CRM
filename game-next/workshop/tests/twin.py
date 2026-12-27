R='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def ed(f,*pairs):
    p=R+f; s=open(p,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w',encoding='utf-8').write(s)
ed('src/game/staff.js',
("/** Puts a free member of staff into a venue that trades and has a seat left (`level`: of its building). */\n",
"""/** Is the same person minding that venue already, whatever the grade? One venue never has anybody twice; `but`: the id of one who leaves it. */
export const twinIn = (save, stageId, face, but = null) => (save.staff.posts[stageId] ?? []).some((id) => id !== but && member(save, id)?.face === face);
/** Puts a free member of staff into a venue that trades and has a seat left (`level`: of its building). */
"""),
("reason: 'seats' };\n  save.staff.posts[stageId] = [...ids, id];\n","reason: 'seats' };\n  if (twinIn(save, stageId, one.face)) return { ok: false, reason: 'twin' };\n  save.staff.posts[stageId] = [...ids, id];\n"),
("/** A venue begins to trade:","""/** For a save from before that rule: of each person the best one stays in the venue, the others are free again. */
export function partTwins(save, stageId) {
  const best = new Map(), ids = staffOf(save, stageId).ids;
  for (const one of ids.map((id) => member(save, id))) if (!(best.get(one.face)?.grade >= one.grade)) best.set(one.face, one);
  if (best.size === ids.length) return { ok: false };
  save.staff.posts[stageId] = ids.filter((id) => [...best.values()].some((one) => one.id === id));
  return { ok: true };
}

/** A venue begins to trade:"""),
)
ed('src/life.js',
("    const opened = openShops(save, data, now()).length > 0;\n    // the testers'","    const opened = openShops(save, data, now()).length > 0;\n    // nobody minds a venue twice: those who did from before that rule are free again, and what they earned is paid\n    const parted = Object.keys(save.staff.posts).filter((stageId) => banked(save, stageId, shopState(save, stageId, now()), () => staff.partTwins(save, stageId)).ok).length > 0;\n    // the testers'"),
("|| opened || caught || closed || !told;","|| opened || caught || closed || parted || !told;"),
)
s=open(R+'src/life.js',encoding='utf-8').read(); i=s.index('const banked = '); print(s[i-300:i+500])
ed('src/ui/staffsheet.js',
("const stageId = post ?? freeSeat();\n","if (post && twin(one)) { sfx('error'); toast(t`${plainName(one)}已经在这间店了`); return; }\n    const stageId = post ?? freeSeat(one);\n"),
("  function send(one) {\n    const { post, errand, seat } = win ?? {};\n    win = null;\n","  // the same person minds the venue of this window already (not the one whose place is to be taken)\n  const twin = (one) => !!win?.post && rules.twinIn(getSave(), win.post, one.face, win.seat);\n  function send(one) {\n    const { post, errand, seat } = win ?? {};\n"),
("    if (errand) {\n      const res = on.sendStaff","    win = null;\n    if (errand) {\n      const res = on.sendStaff"),
("toast(t('每间店的位置都有人了，扩建会多一个位置')); render(); return; }","toast(freeSeat() ? t`有空位的店都已经有${plainName(one)}了` : t('每间店的位置都有人了，扩建会多一个位置')); render(); return; }"),
("const freeSeat = () => venues().find((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats; });","const freeSeat = (one) => venues().find((id) => { const { staff } = shopOf(id); return staff.ids.length < staff.seats && !(one && rules.twinIn(getSave(), id, one.face)); });"),
("const own = rules.worth(one), at = win.all && rules.whereabouts(getSave(), one.id);","const own = rules.worth(one), at = win.all && rules.whereabouts(getSave(), one.id), here = twin(one);"),
("(fresh?.one?.id === one.id ? ' is-fresh' : ''), type: 'button', style: { '--grade': GRADE_COLOURS[one.grade] },\n","(fresh?.one?.id === one.id ? ' is-fresh' : '') + (here ? ' is-here' : ''), type: 'button', style: { '--grade': GRADE_COLOURS[one.grade] },\n"),
("t('派工中')) : PERKS[one.perk].name));","t('派工中')) : here ? t('已在店里') : PERKS[one.perk].name));"),
("const key = (one) => (win.errand ? rules.worth(one).errand ?? 0 : 0);","const key = (one) => (win.errand ? rules.worth(one).errand ?? 0 : twin(one) ? -1 : 0);"),
("winGrade = !grades.length ? 4 : win.errand ? runner?.grade ?? Math.min(...grades) : Math.max(...grades);","const able = list.filter((one) => !twin(one)).map(({ grade }) => grade);\n    winGrade = !grades.length ? 4 : win.errand ? runner?.grade ?? Math.min(...grades) : Math.max(...(able.length ? able : grades));"),
("t('员工看店，那间店每小时赚得更多。B 级师傅起还加头家的属性。'))","t('员工看店，那间店每小时赚得更多。B 级师傅起还加头家的属性。')), h('p', null, t('同一间店不能放同一个人物，等级不同也不行。'))"),
)
s=open(R+'src/ui/staffsheet.js',encoding='utf-8').read()
i=s.index("if (post && twin(one))"); print(s[i-1200:i+200])
p=R+'src/ui/staff.css'; s=open(p,encoding='utf-8').read(); s+="/* the same person minds this shop already */\n.tkm-person.is-here > * { opacity: 0.42; }\n.tkm-person.is-here > small { opacity: 1; color: var(--tk-red); font-weight: 700; }\n"; open(p,'w',encoding='utf-8').write(s)
