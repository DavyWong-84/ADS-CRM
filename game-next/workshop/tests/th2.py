import re,subprocess
p='src/lang/th.js'
q=lambda x:"'"+x.replace('\\','\\\\').replace("'","\\'")+"'"
s=open(p,encoding='utf-8').read(); i=s.rindex('};')
MORE={'每件差事一天一次，明天换新的。派出去的员工要到回来才有空。':'งานนอกแต่ละอย่างทำได้วันละครั้ง พรุ่งนี้เปลี่ยนชุดใหม่ คนที่ส่งไปจะว่างเมื่อกลับมาแล้ว',
'同一级的空闲员工，够数就合成 1 位高一级的。看店和派工中的不会用到。':'พนักงานว่างระดับเดียวกันครบจำนวน รวมเป็นระดับสูงขึ้นได้ 1 คน คนที่เฝ้าร้านหรือออกไปทำงานจะไม่ถูกใช้',
'升 A 级和 S 级还要燕窝：派工「去燕屋采燕窝」和每周最后一个宝箱才有。':'เลื่อนเป็น A และ S ต้องใช้รังนกด้วย ได้จากงาน “ไปเก็บรังนกที่บ้านนกแอ่น” และหีบสุดท้ายของสัปดาห์เท่านั้น'}
s=s[:i]+''.join(f"  {q(k)}: {q(v)},\n" for k,v in MORE.items())+s[i:]
s=s.replace("  '合成': 'ผสม',","  '合成': 'รวม',")
open(p,'w',encoding='utf-8').write(s)
for _ in range(4):
    out=subprocess.run(['node','tools/langcheck.cjs'],capture_output=True,text=True).stdout
    gone=[l[len('th: nobody says this: '):] for l in out.split('\n') if l.startswith('th: nobody says this: ')]
    if not gone: break
    s=open(p,encoding='utf-8').read()
    for g in gone:
        start=f"  {q(g)}: "; n=s.count('\n'+start); assert n==1,(g,n)
        a=s.index('\n'+start)+1; b=s.index('\n',a)+1; assert s[a:b].rstrip().endswith(','),s[a:b]; s=s[:a]+s[b:]
    open(p,'w',encoding='utf-8').write(s)
print(out[-1500:])
