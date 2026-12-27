// Which layers of the cooking screen are painted anew, how often and how big: layers.cjs <root> <level> <WxH> [boss 1/0] (env CSS=extra styles)
(async()=>{const [root,level,size='412x915',boss='1']=process.argv.slice(2);
const N={hawker:40,kopitiam:75,daichow:90,restaurant:90},[v,n]=level.split('-');
const save={v:1,coins:2223,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'chen',xp:190,spent:{},talent:1},settings:{sfx:true,music:true,hints:true}};
for(const s of Object.keys(N)){for(let i=1;i<=(s===v?+n-1:N[s]);i++)save.stars[`${s}-${i}`]=2;if(s===v)break;}
const g=await require('./lib.cjs')(root,{size,lang:'zh',save,scale:2,trial:false,out:'/tmp/claude-0/s/131350770848/scratchpad/hap/layers',query:'debug=1&seed=5'});
await g.ev(()=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;s.seen['tut:skills']=true;s.seen.orderMods=true;});
if(process.env.CSS)await g.p.addStyleTag({content:process.env.CSS});
await g.ev((l)=>window.__tk.startLevel(l),level);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});
if(boss==='1')await g.ev(()=>{const sim=window.__tk.G.sim;for(let t=0;t<900&&!(sim.state.boss?.phase==='here');t+=0.05){sim.update(0.05);if(Math.random()<.2){const e=sim.hint?.();if(e){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}}}});
await g.wait(1200);
const cdp=await g.p.context().newCDPSession(g.p);await cdp.send('DOM.enable');await cdp.send('LayerTree.enable');
let layers=[];const first=new Map(),last=new Map(),seen=new Map();let trees=0;
cdp.on('LayerTree.layerTreeDidChange',(e)=>{if(!e.layers)return;trees++;layers=e.layers;for(const l of e.layers){if(!first.has(l.layerId))first.set(l.layerId,l.paintCount);last.set(l.layerId,l);seen.set(l.layerId,(seen.get(l.layerId)??0)+1);}});
await g.ev(()=>{window.__n=0;const t=()=>{window.__n++;requestAnimationFrame(t);};requestAnimationFrame(t);});
const t0=Date.now();
while(Date.now()-t0<9000){const at=await g.ev(()=>{const {G,anchor}=window.__tk,e=G.sim?.hint?.();if(!e||G.ended)return null;if(G.sim.state.boss)G.sim.state.boss.left=.8;const a=anchor((e.kind==='ingredient'?'ingredient:':e.kind==='slot'?'slot:':'hold:')+e.id);return a.visible?[a.x,a.y]:null;});
 if(at)await g.p.touchscreen.tap(at[0],at[1]);await g.wait(200);}
const frames=await g.ev(()=>window.__n);const out=new Map();
for(const l of last.values()){let name='?';if(l.backendNodeId){try{const {node}=await cdp.send('DOM.describeNode',{backendNodeId:l.backendNodeId});const a=node.attributes??[],c=a[a.indexOf('class')+1];name=node.nodeName.toLowerCase()+'.'+(a.includes('class')?c:'')+(a.includes('src')?' '+a[a.indexOf('src')+1].split('/').pop():'');}catch{name='gone';}}
 const key=name.slice(0,64);const o=out.get(key)??{n:0,paints:0,area:0,now:0,why:new Set()};o.n++;o.paints+=l.paintCount-first.get(l.layerId);o.area=Math.max(o.area,Math.round(l.width*l.height/1000));if(layers.some(x=>x.layerId===l.layerId))o.now++;out.set(key,o);}
console.log(level,process.env.TAG??'','frames',frames,'layer trees',trees,'layers now',layers.length,'total area now',Math.round(layers.reduce((s,l)=>s+l.width*l.height,0)/1000),'k');
for(const [k,o] of [...out].sort((a,b)=>b[1].paints*b[1].area-a[1].paints*a[1].area).slice(0,+(process.env.TOP??26)))console.log(`  paints ${String(o.paints).padStart(5)}  area ${String(o.area).padStart(5)}k  layers ${o.n}/${o.now}  ${k}`);
await g.end();})();
