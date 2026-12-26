// 美食中心 in the real game: page -> 刷新, one exchanged -> today -> tower -> 开档 -> five floors -> pause -> closing -> chests -> bill -> board -> again. node court2.cjs <root> <outdir> [WxH] [lang] [quick]
(async()=>{const [root,out,size='390x844',lang='zh',quick]=process.argv.slice(2);let bad=0;const check=(ok,what)=>{console.log((ok?'  ok   ':'  FAIL ')+what);if(!ok)bad++;};
 const save={v:1,coins:4200,gems:35,stars:{},seen:{home:true},hero:{who:'chen',xp:40000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(const s of ['hawker','kopitiam'])for(let i=1;i<=30;i++)save.stars[`${s}-${i}`]=2;for(let i=1;i<=22;i++)save.stars['daichow-'+i]=2;for(const k of ['hawker','kopitiam','daichow','skills','hawker1','kopitiam1','daichow1','hawker-1'])save.seen['tut:'+k]=true;
 const trial=/(^|\/)t(rialsite)?$/.test(root),g=await require('./lib.cjs')(root,{size,lang,trial,save,out,query:'debug=1&seed=11'+(trial?'':'&show=bright,court,crew,guide')});const p=g.p;
 await g.ev(()=>{const {G,data,ui}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;ui.show('home');});await g.wait(500);
 const names=()=>g.ev(()=>[...document.querySelectorAll('.tkc-slot:not(.is-deal) .tkc-slot__name')].map(e=>e.textContent));
 await g.show('court',undefined,700);await g.shot('1-page');console.log('over:',await g.over());const first=await names();check(first.length===4&&first.every(Boolean),'four dishes: '+first.join(' '));
 await p.click('.tkc-slot.is-deal button');await g.wait(500);const second=await names();check(second.join()!==first.join(),'刷新: '+second.join(' '));
 await p.click('.tkc-stall:first-child');await g.wait(200);const other=p.locator('.tkc-dish:not(.is-taken)').first(),want=(await other.innerText()).trim();await other.click();await g.wait(500);const after=await names();check(after.includes(want),`one tap puts ${want} on the board`);
 await p.locator('.tkc-slot .tkc-card').nth(1).click();await g.wait(400);await g.shot('2-three');check(await p.locator('.tkc-go').isDisabled(),'three dishes: the red button waits');await p.locator('.tkc-dish:not(.is-taken)').last().click();await g.wait(400);const chosen=await names();check(chosen.every(Boolean),'four again: '+chosen.join(' '));
 await p.locator('.tkc-tab').nth(1).click();await g.wait(400);await g.shot('3-today');console.log('over:',await g.over());await p.locator('.tkc-tab').first().click();await g.wait(300);
 await p.click('.tkc-next');await g.wait(1200);await g.shot('4-tower');console.log('over:',await g.over());await p.click('.tkc-over .tkb-foot button');await g.wait(300);check(!(await p.$('.tkc-over')),'the tower closes');
 if(!quick){
 await p.click('.tkc-go');await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(1500);
 const work=async(until,ms=80000)=>{const t0=Date.now();while(Date.now()-t0<ms){const s=await g.ev(()=>{const {G}=window.__tk;if(!G.sim||G.mode!=='play')return null;for(let i=0;i<40;i++){const h=G.sim.hint?.();if(h?.kind==='ingredient')G.sim.tapIngredient(h.id);else if(h?.kind==='hold')G.sim.tapHold(h.id);else if(h&&h.id!==undefined)G.sim.tapSlot(h.id);G.sim.update(0.05);}return {served:G.sim.state.served,lost:G.sim.state.lost};});if(!s||until(s))return s;await g.wait(40);}return 'too long';};
 const a=await work(s=>s.served>=10);await g.wait(1200);await g.shot('5-play');console.log(JSON.stringify(a));const b=await work(s=>s.served>=31);console.log(JSON.stringify(b));check(b?.served>=31,'more than five floors');await g.wait(900);await g.shot('6-floor6');
 await p.locator('.tk-topbar .tk-iconbtn').click();await g.wait(600);await g.shot('7-pause');console.log('pause:',(await p.locator('.tk-btn:visible').allInnerTexts()).join(' | '));await p.locator('.tk-btn:visible').first().click();await g.wait(500);
 const t0=Date.now();while(Date.now()-t0<40000){if(await g.ev(()=>{const {G}=window.__tk;if(G.mode!=='play'||!G.sim)return true;for(let i=0;i<20;i++)G.sim.update(0.1);return false;}))break;await g.wait(60);}
 await p.waitForSelector('.tkc-reward',{timeout:15000}).then(()=>check(true,'the chest page')).catch(()=>check(false,'the chest page'));await g.wait(1300);await g.shot('8-chest');console.log('over:',await g.over(),(await g.text('.tkc-reward'))?.replace(/\n+/g,' / '));
 await p.click('.tk-result .tkb-red');await g.wait(1900);await g.shot('9-bill');console.log('over:',await g.over(),(await g.text('.tk-result'))?.replace(/\n+/g,' / '));
 await p.click('.tk-result .tkb-cream');await g.wait(700);check((await names()).join()===chosen.join(),'换菜单: the board as it was left');
 await p.click('.tkc-go');await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(700);check(true,'a second run');}
 check(!g.errs.length,'no errors');console.log(bad?'NOT GOOD':'ALL GOOD');await g.end();
})().catch(e=>{console.error(e);process.exit(1);});
