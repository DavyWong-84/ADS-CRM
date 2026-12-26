# townglb.cjs -> streetglb.cjs: the same exporter for the four streets
s=open('/tmp/claude-0/s/131350770848/scratchpad/key/townglb.cjs',encoding='utf-8').read()
a=s.index("  const plan=await import("); b=s.index("  window.out=async"); s=s[:a]+"  const st=await import('/dev/road/streets.js');await fontsReady(TEXT+'水果沙爹玩具欢迎光临');window.W={THREE,pack,st};\n"+s[b:]
a=s.index(" const info={lots:{}};"); b=s.index(" fs.writeFileSync(path.join(O,'town.json')")
s=s[:a]+""" const info={};for(const id of (process.argv[2]||'hawker,kopitiam,daichow,restaurant').split(',')){
  const r=await p.evaluate(async(id)=>{const {pack,st}=W,m=st.street(id);return {glb:await out(pack(m.object)),lamps:m.lamps,ground:st.ground(id).toDataURL('image/png').split(',')[1]};},id);save(id+'.glb',r.glb);save(id+'.png',r.ground);fs.writeFileSync(path.join(O,id+'.json'),JSON.stringify(r.lamps));}
"""+s[b:].replace(" fs.writeFileSync(path.join(O,'town.json'),JSON.stringify(info));"," ",1)
s=s.replace("O=path.join(__dirname,'tw')","O=path.join(__dirname,'st')")
open('/tmp/claude-0/s/131350770848/scratchpad/key/streetglb.cjs','w',encoding='utf-8').write(s)
