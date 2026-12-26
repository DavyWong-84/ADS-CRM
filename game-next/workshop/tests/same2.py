G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def sub(f,pairs):
    s=open(G+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(G+f,'w').write(s)
sub('src/game/staff.js',[("people: [10, 10, 5, 6], same","people: [10, 10, 6, 6], same")])
s=open(G+'src/ui/staff.css').read()
a=".tkm-step__side b.is-short { color: var(--tk-red); }"
assert s.count(a)==1
s=s.replace(a,a+"""
.tkm-step__side small { font-size: var(--tk-fs-1); line-height: 1.2; white-space: nowrap; font-variant-numeric: tabular-nums; }
.tkm-step__side small.is-short { color: var(--tk-red); font-weight: 700; }""")
s=s.rstrip('\n')+"""

/* who rises to 名厨 or 厨神: the people to choose from, who comes out, and who goes for it */
.tkm-rise h3 .tk-info { flex: none; }
.tkm-rise .tkm-people { flex: 0 1 auto; min-height: 104px; }
.tkm-rise .tkm-person { min-height: 0; padding-bottom: 4px; }
.tkm-person span.is-short { color: var(--tk-red); }
.tkm-rise__out { display: flex; align-items: center; gap: 12px; padding: 10px 12px 8px; border-radius: 14px; background: var(--tk-paper); color: var(--tk-ink); }
.tkm-rise__out > div { display: grid; gap: 2px; min-width: 0; }
.tkm-rise__out b { font: 700 var(--tk-fs-4)/1.25 var(--tk-font-display); }
.tkm-rise__out small { color: #0A6246; font-size: var(--tk-fs-2); font-weight: 700; line-height: 1.3; }
.tkm-rise__out .tkm-step__face { flex: none; }
.tkm-slots { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
.tkm-slot { display: grid; justify-items: center; gap: 3px; min-width: 0; padding: 0; border: 0; background: none; color: var(--tk-paper); font: inherit; }
.tkm-slot__face { display: grid; place-items: center; width: 100%; aspect-ratio: 1; overflow: hidden; border: 2px solid var(--tk-ink); border-radius: 12px; background: color-mix(in srgb, var(--grade) 45%, #fff); }
.tkm-slot__face > .tkl-staff { width: 100%; height: 100%; }
.tkm-slot small { font-size: var(--tk-fs-1); line-height: 1.2; white-space: nowrap; }
button.tkm-slot:active { translate: 0 2px; }
.tkm-slot.is-empty .tkm-slot__face { border-style: dashed; border-color: rgba(255, 244, 220, 0.5); background: none; font: 700 var(--tk-fs-5)/1 var(--tk-font-display); opacity: 0.7; }
.tkm-rise__go { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-left: 4px; }
.tkm-rise__go .tkm-nest { font-size: var(--tk-fs-4); --tk-icon: 34px; }
.tkm-rise__go b.is-short { color: #FF9A8F; }
"""
open(G+'src/ui/staff.css','w').write(s)
s=open(G+'src/lang/th.js').read(); k="  '员工住满了，先去合成':"
assert s.count(k)==1
new={'一样 {0}/{1}':'คนเดียวกัน {0}/{1}','选人':'เลือกคน','升 {0}：选谁？':'เลื่อนเป็น{0}: เลือกใคร?','随意：{0}，点一下换人':'ใครก็ได้: {0} แตะเพื่อเปลี่ยนคน','一样':'คนเดียวกัน','自己':'ตัวเอง','随意':'ใครก็ได้',
'升 {0} 级：自己 + {1} 位一样的 + {2} 位随意的。':'เลื่อนเป็นระดับ {0}: ตัวเอง + คนเดียวกัน {1} คน + ใครก็ได้ {2} คน','「一样」是同一级的同一位员工。随意的那几位，点一下可以换人。':'"คนเดียวกัน" คือพนักงานคนเดียวกันในระดับเดียวกัน ส่วน "ใครก็ได้" แตะเพื่อเปลี่ยนคนได้'}
add=''.join(f"  '{a}': '{b}',\n" for a,b in new.items() if f"  '{a}':" not in s)
s=s.replace(k,add+k); open(G+'src/lang/th.js','w').write(s)
s=open(G+'dev/shell.html').read()
T=open(G+'tools/simtest.cjs').read()
i=T.index("    // A and S: five each, and 燕窝 besides; nothing comes after S"); j=T.index("    assert.equal(staffOf.merge(save, 4).ok, false);",i)
T=T[:i]+"""    // A and S: himself, one or two of the same person, and others to make six; 燕窝 besides; nothing comes after S
    assert.deepEqual([MERGE.people, MERGE.same, MERGE.nest], [[10, 10, 6, 6], [0, 0, 2, 3], [0, 0, 5, 5]]);
    const person = (grade, face) => staffOf.recruit(save, { grade, perk: 'keeper', face });
    for (const grade of [2, 3]) {
      const alike = MERGE.same[grade], step = () => staffOf.mergeState(save)[grade], left = () => staffOf.freeStaff(save).filter((one) => one.grade === grade);
      save.staff.list = save.staff.list.filter((one) => one.grade !== grade);
      for (let face = 0; face < 6; face++) person(grade, face);
      save.stock.nest = 5;
      assert.deepEqual([step().have, step().same, step().ready, staffOf.merge(save, grade).reason], [6, { have: 1, need: alike }, false, 'same']);      // six, but no two of one person
      for (let i = 1; i < alike; i++) person(grade, 3);
      person(grade, 5);
      save.stock.nest = 4;
      assert.deepEqual([staffOf.merge(save, grade).reason, staffOf.mergeable(save).includes(grade)], ['nest', false]);
      save.stock.nest = 5;
      assert.ok(staffOf.mergeable(save).includes(grade));
      assert.equal(staffOf.merge(save, grade, 1).reason, 'same');          // there is only one of that person
      // the others: those there are fewest of go first, unless somebody else was picked
      const own = staffOf.party(save, grade, 3), wish = own.pool.at(-1), picked = staffOf.party(save, grade, 3, [wish.id]);
      assert.deepEqual([own.alike.map(({ face }) => face), own.any.length, new Set([...own.alike, ...own.any]).size], [Array(alike).fill(3), 6 - alike, 6]);
      assert.ok(own.any.every(({ face }) => face !== 3) && picked.any.includes(wish) && picked.any.length === own.any.length);
      const had = left().length, { one } = staffOf.merge(save, grade, 3, [wish.id]);
      assert.deepEqual([one.grade, one.face, save.stock.nest, left().length, left().includes(wish)], [grade + 1, 3, 0, had - 6, false]);
    }
"""+T[j:]
T=T.replace("staff: what they add where they mind a shop, ten, then five of a grade make one of the next","staff: what they add where they mind a shop; ten of a grade, then six with some of the same person, make one of the next")
open(G+'tools/simtest.cjs','w').write(T)
