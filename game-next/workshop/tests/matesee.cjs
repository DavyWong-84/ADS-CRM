// Ah Boy in the kitchen: matesee.cjs <root> <level> <WxH> <zh|th> <outdir>
(async()=>{const [root,level,size,lang,out]=process.argv.slice(2),n=+level.split('-')[1];
const save={v:1,coins:2223,gems:10,stars:Object.fromEntries(Array.from({length:n-1},(_,i)=>[`hawker-${i+1}`,2])),upgrades:{hawker:{wok:1}},seen:{home:true,news:true},hero:{who:'mei',xp:190,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
const g=await require('./lib.cjs')(root,{size,lang,save,trial:false,out,query:'debug=1&seed=5'});
await g.ev(()=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;s.seen['tut:skills']=true;s.seen.orderMods=true;});
await g.ev((l)=>window.__tk.startLevel(l),level);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});await g.wait(1500);await g.shot(`${lang}-${level}-a`);
await g.p.waitForFunction(()=>window.__tk.G.sim.state.slots.some((s)=>s.helped),null,{timeout:60000});await g.wait(250);await g.shot(`${lang}-${level}-b`);await g.wait(1500);await g.shot(`${lang}-${level}-c`);
await g.p.waitForFunction(()=>!window.__tk.G.sim.state.mate?.left||window.__tk.G.sim.state.phase==='ended',null,{timeout:45000}).catch(()=>{});await g.wait(1500);await g.shot(`${lang}-${level}-d`);
console.log(level,JSON.stringify(await g.ev(()=>({mate:window.__tk.G.sim.state.mate,box:(()=>{const b=document.querySelector('.tk-mate').getBoundingClientRect();return [b.left,b.top,b.width,b.height].map(Math.round);})()}))));await g.end();})();
