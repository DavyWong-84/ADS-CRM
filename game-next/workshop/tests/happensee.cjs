// something that comes by, in the real page: happensee.cjs <root> <level> <WxH> <zh|th> <outdir> <id,id,…>
(async()=>{const [root,level,size,lang,out,ids]=process.argv.slice(2);
const N={hawker:40,kopitiam:75,daichow:90,restaurant:90},[v,n]=level.split('-');
await Promise.all(ids.split(',').map(async(id)=>{
const save={v:1,coins:2223,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'chen',xp:190,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
for(const s of Object.keys(N)){for(let i=1;i<=(s===v?+n-1:N[s]);i++)save.stars[`${s}-${i}`]=2;if(s===v)break;}
const g=await require('./lib.cjs')(root,{size,lang,save,trial:false,out,query:`debug=1&seed=5&happen=${id}`});
await g.ev(()=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;s.seen['tut:skills']=true;s.seen.orderMods=true;});
await g.ev((l)=>window.__tk.startLevel(l),level);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});
await g.ev(()=>{const {G}=window.__tk;window.__tap=()=>{const sim=G.sim,e=sim.hint?.();if(!e)return;if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);};window.__robot=setInterval(()=>window.__tap(),420);});
await g.p.waitForFunction(()=>window.__tk.G.sim.state.happening,null,{timeout:90000});await g.wait(900);await g.shot(`${id}-1`);await g.wait(2100);await g.shot(`${id}-2`);
if(process.env.LONG){await g.p.waitForFunction(()=>!window.__tk.G.sim.state.happening,null,{timeout:60000});await g.wait(1500);await g.shot(`${id}-3`);}
console.log(id,JSON.stringify(await g.ev(()=>{const r=(q)=>{const e=document.querySelector(q);if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)];};return {clock:r('.tk-happen'),pic:r('.fk-passing')};})));
await g.end();}));})();
