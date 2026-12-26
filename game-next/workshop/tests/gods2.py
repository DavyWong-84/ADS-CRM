G='/tmp/claude-0/s/131350770848/scratchpad/next/game/'
def ed(f,pairs):
    s=open(G+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(G+f,'w').write(s)
ed('src/ui/hud.js',[("    if (!lastState || state.time < lastTime) resetRun(state);\n    lastState = state;","    const begun = !lastState || state.time < lastTime;\n    lastState = state;\n    if (begun) resetRun(state);")])
ed('src/ui/staffsheet.js',[
("  const nameOf = (one) => STAFF_NAMES[one.face % STAFF_NAMES.length];","  // a 厨神 goes by the title; the full name where there is room for it\n  const plainName = (one) => STAFF_NAMES[one.face % STAFF_NAMES.length];\n  const nameOf = (one) => rules.legendOf(one)?.title ?? plainName(one);\n  const fullName = (one) => { const legend = rules.legendOf(one); return legend ? `${legend.title} · ${plainName(one)}` : plainName(one); };"),
("    const own = rules.worth(one), lines = [t`看店","    const own = rules.worth(one), legend = rules.legendOf(one), lines = [t`看店"),
("机会多 1 个`);\n    return lines;","机会多 1 个`);\n    return [legend && h('small', { class: 'tkm-gift' }, legend.line), ...lines.map((line) => h('small', null, line))];"),
("h('strong', null, nameOf(one)), gradeTag(one.grade), attrTag(one)),\n        brings(one).map((line) => h('small', null, line)),","h('strong', null, fullName(one)), gradeTag(one.grade), attrTag(one)),\n        brings(one),"),
("t('：每位员工有一样专长，点开全部员工就看得到。'))],","t('：每位员工有一样专长，点开全部员工就看得到。')),\n      h('h3', { class: 'tkm-about__head' }, gradeName(rules.LEGEND_FROM)),\n      h('p', null, t('每位有自己的能力，拥有就生效，不用看店。同一位只算一次。')),\n      legendList()],"),
("  /* --------------------------------------------------------------- what 「！」 says */\n","""  /* --------------------------------------------------------------- what 「！」 says */
  // The twelve 厨神 and what each does; the ones in the house in colour.
  function legendList() {
    const mine = new Set(getSave().staff.list.filter((one) => rules.legendOf(one)).map(({ face }) => face % rules.LEGENDS.length));
    return h('ul', { class: 'tkm-legends' }, rules.LEGENDS.map((_, face) => {
      const one = { grade: rules.LEGEND_FROM, face }, { title, line } = rules.legendOf(one);
      return h('li', { class: mine.has(face) ? 'is-mine' : '' }, staffIcon(one), h('b', null, title), h('span', null, line));
    }));
  }
"""),
])
ed('src/ui/staff.css',[(".tkm-who em {",".tkm-who .tkm-gift { justify-self: start; padding: 0 7px; border-radius: 6px; background: #FFE08A; font-weight: 700; }\n.tkm-who em {"),
(".tkm-about li {",".tkm-about__head { margin: 6px 0 0; font: 700 var(--tk-fs-4)/1.3 var(--tk-font-display); }\n.tkm-legends { display: grid; margin: 0; padding: 0; list-style: none; }\n.tkm-legends li { display: grid; grid-template-columns: 34px 3.4em 1fr; align-items: center; gap: 8px; min-height: 36px; border-top: 1px solid rgba(42, 26, 20, 0.16); font-size: var(--tk-fs-2); line-height: 1.3; }\n.tkm-legends .tkl-staff { width: 34px; height: 34px; }\n.tkm-legends li:not(.is-mine) .tkl-staff { filter: grayscale(1); opacity: 0.5; }\n.tkm-about li {")])
ed('src/ui/drawsheet.js',[("name: staff.STAFF_NAMES[one.face % staff.STAFF_NAMES.length], prize","name: staff.legendOf(one)?.title ?? staff.STAFF_NAMES[one.face % staff.STAFF_NAMES.length], prize")])
ed('src/ui/mailsheet.js',[("import { staminaIcon, mailIcon, gemIcon, passIcon, monthIcon } from","import { staminaIcon, mailIcon, gemIcon, passIcon, monthIcon, staffIcon, stockIcon } from"),
("  const KINDS = { over: [staminaIcon, t('溢出的体力')], life: [passIcon, t('终身卡')], month: [monthIcon, t('月卡')] };","  // the 厨神 who send something write themselves\n  const { LEGENDS, LEGEND_FROM } = plus.staff, legend = (key) => { const face = LEGENDS.findIndex((one) => one.key === key); return [() => staffIcon({ grade: LEGEND_FROM, face }), LEGENDS[face].title]; };\n  const KINDS = { over: [staminaIcon, t('溢出的体力')], life: [passIcon, t('终身卡')], month: [monthIcon, t('月卡')], stamina: legend('stamina'), nest: legend('nest') };"),
("res.gems && t`钻石 +${res.gems}`]","res.gems && t`钻石 +${res.gems}`, res.nest && t`燕窝 ×${res.nest}`]"),
("function letterRow({ id, day, stamina, gems, coins })","function letterRow({ id, day, stamina, gems, coins, nest })"),
("stamina && [staminaIcon(), String(stamina)]]","stamina && [staminaIcon(), String(stamina)], nest && [stockIcon('nest'), String(nest)]]"),
])
ed('src/lang/th.js',[("  '管账': 'ดูแลบัญชี',","""  '火神': 'เทพอัคคี',
  '花仙': 'นางฟ้าบุปผา',
  '狮王': 'ราชสีห์',
  '蝶后': 'ราชินีผีเสื้อ',
  '仙翁': 'เซียนเฒ่า',
  '财神': 'เทพโชคลาภ',
  '龙王': 'ราชามังกร',
  '算神': 'เทพลูกคิด',
  '星君': 'เทพดารา',
  '凤凰': 'หงส์ไฟ',
  '鹤仙': 'เซียนกระเรียน',
  '月神': 'เทพจันทรา',
  '「刚刚好」的时间长 {0}': 'ช่วง “พอดีเป๊ะ” นานขึ้น {0}',
  '每天多送 {0} 体力': 'ส่งพลังให้วันละ {0}',
  '所有店每小时多赚 {0}': 'ทุกร้านได้เงินต่อชั่วโมงเพิ่ม {0}',
  '每关最贵的菜贵 {0}': 'จานแพงสุดของด่านขายแพงขึ้น {0}',
  '所有店的钱箱多装 {0} 小时': 'ลิ้นชักทุกร้านเก็บได้นานขึ้น {0} ชม.',
  '「不打烊」金币 +{0}': 'เหรียญจาก “ไม่ปิดร้าน” +{0}',
  '每关 {0} 次，煮焦了自动救回': 'จานไหม้กู้คืนเองได้ด่านละ {0} ครั้ง',
  '闯关经验 +{0}': 'ค่าประสบการณ์จากด่าน +{0}',
  '每周多送 {0} 个燕窝': 'ส่งรังนกให้สัปดาห์ละ {0} ถ้วย',
  '每位有自己的能力，拥有就生效，不用看店。同一位只算一次。': 'แต่ละคนมีความสามารถเฉพาะตัว มีไว้ก็ได้ผลเลย ไม่ต้องเฝ้าร้าน คนเดียวกันนับครั้งเดียว',
  '救回来了！': 'กู้ทันแล้ว!',
  '燕窝 ×{0}': 'รังนก ×{0}',
  '管账': 'ดูแลบัญชี',""")])
