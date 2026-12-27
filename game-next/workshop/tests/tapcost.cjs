// How long a phone is busy with a tap on an ingredient: tapcost.cjs <root> <level> <WxH> [slow-down] — frames and long tasks while a robot plays at a human pace through real taps
(async()=>{const [root,level,size='412x915',slow='6',boss='1']=process.argv.slice(2);
const N={hawker:40,kopitiam:75,daichow:90,restaurant:90},[v,n]=level.split('-');
const save={v:1,coins:2223,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'chen',xp:190,spent:{},talent:1},settings:{sfx:true,music:true,hints:true}};
for(const s of Object.keys(N)){for(let i=1;i<=(s===v?+n-1:N[s]);i++)save.stars[`${s}-${i}`]=2;if(s===v)break;}
const g=await require('./lib.cjs')(root,{size,lang:'zh',save,scale:2,trial:false,out:'/tmp/claude-0/s/131350770848/scratchpad/hap/tap',query:'debug=1&seed=5'});
await g.ev(()=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;s.seen['tut:skills']=true;s.seen.orderMods=true;});
await g.ev((l)=>window.__tk.startLevel(l),level);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});
if(boss==='1')await g.ev(()=>{const sim=window.__tk.G.sim;for(let t=0;t<900&&!(sim.state.boss?.phase==='here');t+=0.05){sim.update(0.05);if(Math.random()<.2){const e=sim.hint?.();if(e){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}}}});
await g.wait(1500);await g.shot(level+'-play');
const cdp=await g.p.context().newCDPSession(g.p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:+slow});
await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:400});await cdp.send('Performance.enable');
await g.ev(()=>{window.__f=[];let l=performance.now();const t=(n)=>{window.__f.push(n-l);l=n;requestAnimationFrame(t);};requestAnimationFrame(t);window.__taps=[];
 addEventListener('pointerdown',(e)=>{const a=performance.now(),late=a-e.timeStamp;requestAnimationFrame(()=>setTimeout(()=>window.__taps.push([Math.round(late),Math.round(performance.now()-e.timeStamp)]),0));},true);});
const m0=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
await cdp.send('Profiler.start');const t0=Date.now();
while(Date.now()-t0<14000){const at=await g.ev(()=>{const {G,anchor}=window.__tk,e=G.sim?.hint?.();if(!e||G.ended)return null;if(G.sim.state.boss)G.sim.state.boss.left=.8;const a=anchor((e.kind==='ingredient'?'ingredient:':e.kind==='slot'?'slot:':'hold:')+e.id);return a.visible?[a.x,a.y]:null;});
 if(at)await g.p.touchscreen.tap(at[0],at[1]);await g.wait(160);}
const {profile}=await cdp.send('Profiler.stop');const m1=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const f=await g.ev(()=>window.__f),taps=await g.ev(()=>window.__taps);f.sort((a,b)=>a-b);const q=(l,k)=>l[Math.min(l.length-1,Math.floor(l.length*k))]?.toFixed?.(0);
console.log(level,'frames',f.length,'median',q(f,.5),'p90',q(f,.9),'p99',q(f,.99),'worst',f.at(-1).toFixed(0));
const lag=taps.map(x=>x[1]).sort((a,b)=>a-b);console.log('taps',taps.length,'tap→painted median',q(lag,.5),'p90',q(lag,.9),'worst',lag.at(-1));
for(const k of ['ScriptDuration','LayoutDuration','RecalcStyleDuration','TaskDuration'])console.log('  ',k,((m1[k]-m0[k])*1000/f.length).toFixed(1),'ms a frame');
console.log('   layouts',((m1.LayoutCount-m0.LayoutCount)/f.length).toFixed(2),'styles',((m1.RecalcStyleCount-m0.RecalcStyleCount)/f.length).toFixed(2),'a frame; nodes',m1.Nodes);
const self=new Map(),dt=profile.timeDeltas,byId=new Map(profile.nodes.map(x=>[x.id,x]));profile.samples.forEach((s,i)=>{const c=byId.get(s).callFrame,k=`${c.functionName||'(anon)'} ${c.url.split('/').pop()}:${c.lineNumber+1}`;self.set(k,(self.get(k)??0)+dt[i]/1000);});
console.log([...self].sort((a,b)=>b[1]-a[1]).slice(0,16).map(([k,t])=>`   ${(t/f.length).toFixed(2)} ms/frame ${k}`).join('\n'));
await g.end();})();
