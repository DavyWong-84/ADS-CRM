// 不打烊 in the bright look: card, run, bill. node endl.cjs <root> <outdir> [WxH] [lang]
(async()=>{const [root,out,size='390x844',lang='zh']=process.argv.slice(2);
 const save={v:1,coins:4200,gems:35,stars:{},seen:{home:true},hero:{who:'mei',xp:40000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(let i=1;i<=30;i++){save.stars['hawker-'+i]=3;save.stars['kopitiam-'+i]=3;}for(const k of ['hawker','kopitiam','skills','hawker1','kopitiam1','hawker-1'])save.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save,out,query:'debug=1&seed=11&show=bright,court,crew,guide'});const p=g.p;
 for(const round of [1,2]){
 await g.ev(()=>{const {G,data,ui}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;ui.show('home');ui.show('map',{stageId:'hawker'});});await g.wait(500);
 await p.evaluate(()=>(document.querySelector('.tks-endless')??[...document.querySelectorAll('.tkr-tools button')].find(b=>/不打烊|เปิดไม่หยุด/.test(b.textContent))).click());await g.wait(900);await g.shot('e1-intro');console.log(await g.showing(),'over:',(await g.over()).filter(s=>!/tkh-|tkb-/.test(s)));
 await p.locator('.tk-intro .tkb-red').click();await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(900);
 const n=round===1?14:6;for(;;){const s=await g.ev(()=>{const {G}=window.__tk;if(G.mode!=='play'||!G.sim)return 99;for(let i=0;i<40;i++){const h=G.sim.hint?.();if(h?.kind==='ingredient')G.sim.tapIngredient(h.id);else if(h?.kind==='hold')G.sim.tapHold(h.id);else if(h&&h.id!==undefined)G.sim.tapSlot(h.id);G.sim.update(0.05);}return G.sim.state.served;});if(s>=n)break;await g.wait(40);}
 await g.wait(500);await g.shot('e2-play');
 const t1=Date.now();while(Date.now()-t1<20000){if(await g.ev(()=>{const {G}=window.__tk;if(G.mode!=='play'||!G.sim)return true;for(let i=0;i<20;i++)G.sim.update(0.1);return false;}))break;await g.wait(50);}
 console.log(JSON.stringify(await g.ev(()=>{const {G}=window.__tk;return {mode:G.mode,sim:!!G.sim,s:G.sim&&{t:G.sim.state.time,served:G.sim.state.served,lost:G.sim.state.lost,phase:G.sim.state.phase}};})),await g.showing(),g.errs.slice(0,3));await p.waitForSelector('.tk-result:not([hidden]) .tkb-receipt',{timeout:5000}).catch(()=>console.log('no bill'));await g.wait(1700);await g.shot('e3-bill'+round);}
 await g.end();})().catch(e=>{console.error(e);process.exit(1);});
