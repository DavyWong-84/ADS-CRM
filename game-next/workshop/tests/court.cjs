// 美食中心 in the real game: home -> page -> 刷新, one exchanged -> 开档 -> some floors -> pause -> closing -> bill -> again -> home. node court.cjs <root> <outdir> [WxH] [lang]
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]),[W,H]=(process.argv[4]||'390x844').split('x').map(Number),LANG=process.argv[5]||'zh';fs.mkdirSync(OUT,{recursive:true});
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true,locale:LANG==='th'?'th-TH':'zh-CN'}),p=await c.newPage(),errs=[];let bad=0;
 const check=(ok,what)=>{console.log((ok?'  ok   ':'  FAIL ')+what);if(!ok)bad++;},shot=(n)=>p.screenshot({path:`${OUT}/${n}.png`});
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&seed=11&show=court,guide`);await p.waitForFunction('window.__ready===true',null,{timeout:120000});
 await p.evaluate(()=>{const {G,ui,data}=window.__tk;G.save.hero.who='chen';for(const s of ['hawker','kopitiam'])for(let i=1;i<=30;i++)G.save.stars[`${s}-${i}`]=2;for(let i=1;i<=6;i++)G.save.stars['daichow-'+i]=2;for(const k of ['tut:hawker','tut:skills','tut:hawker-1','tut:kopitiam','tut:daichow'])G.save.seen[k]=true;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;G.save.settings.sfx=G.save.settings.music=false;ui.setSave(G.save);ui.show('home');});
 await p.waitForTimeout(900);await shot('0-home');
 const names=()=>p.evaluate(()=>[...document.querySelectorAll('.tkc-slot:not(.is-deal) .tkc-slot__name')].map(e=>e.textContent));
 await p.evaluate(()=>window.__tk.ui.show('court'));await p.waitForTimeout(500);await shot('1-page');const first=await names();console.log(first.join(' '));check(first.length===4,'four dishes are on the board from the start');
 let last=first;for(let i=0;i<3;i++){await p.click('.tkc-slot.is-deal button');await p.waitForTimeout(500);const now=await names();console.log('刷新:',now.join(' '));check(now.join()!==last.join()&&now.length===4,'another menu');last=now;}
 const other=p.locator('.tkc-dish:not(.is-taken)').first(),want=await other.innerText();await other.click();await p.waitForTimeout(400);const after=await names();check(after.includes(want.trim())&&after.length===4,`one tap puts ${want.trim()} on the board: ${after.join(' ')}`);await shot('2-exchanged');
 await p.click('.tkc-go');await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await p.waitForTimeout(1500);await shot('3-play');
 const st=await p.evaluate(()=>({stam:window.__tk.G.save.stamina,trays:document.querySelectorAll('.tk-traytag').length}));console.log(JSON.stringify(st));
 // a quick pair of hands, ten steps of a tenth of a second at a time
 const work=async(ms,until)=>{const t0=Date.now();while(Date.now()-t0<ms){const s=await p.evaluate(()=>{const {G}=window.__tk;if(!G.sim)return null;for(let i=0;i<10;i++){const h=G.sim.hint?.();if(h?.kind==='ingredient')G.sim.tapIngredient(h.id);else if(h&&h.id!==undefined)G.sim.tapSlot?.(h.id);for(const s of G.sim.state.slots)if(s.state==='done')G.sim.tapSlot(s.id);G.sim.update(0.1);}return {served:G.sim.state.served,lost:G.sim.state.lost,t:G.sim.state.time};});if(!s||until(s))return s;await p.waitForTimeout(60);}return null;};
 const s1=await work(25000,s=>s.served>=7);await shot('4-floor2');console.log('after a while',JSON.stringify(s1));check(!!s1&&s1.served>=7,'served past the first floor');
 await p.click('.tk-pausebtn, [aria-label="暂停"], [aria-label="หยุดชั่วคราว"]').catch(()=>check(false,'a pause button'));await p.waitForTimeout(500);await shot('5-pause');
 const resume=p.locator('.tk-sheet:visible .tk-btn, .tk-overlay:visible .tk-btn').first();console.log('pause buttons:',await p.locator('.tk-btn:visible').allInnerTexts());await resume.click();await p.waitForTimeout(400);
 // nobody is served any more: the counter closes after three who walk away
 const t0=Date.now();while(Date.now()-t0<40000){const done=await p.evaluate(()=>{const {G}=window.__tk;if(G.mode!=='play'||!G.sim)return true;for(let i=0;i<20;i++)G.sim.update(0.1);return false;});if(done)break;await p.waitForTimeout(60);}
 await p.waitForSelector('.tkc-bill',{timeout:15000}).then(()=>check(true,'the bill')).catch(()=>check(false,'the bill'));await p.waitForTimeout(1500);await shot('6-bill');
 console.log((await p.evaluate(()=>document.querySelector('.tkc-bill')?.innerText||'')).replace(/\n+/g,' / '));
 await p.locator('.tk-actions__row .tk-btn:visible').first().click();await p.waitForTimeout(700);const back=await names();check(back.join()===after.join(),'换菜单: the board as it was left');await shot('7-back');
 await p.click('.tkc-go');await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await p.waitForTimeout(700);check(true,'a second run starts');
 check(!errs.length,'no errors '+errs.slice(0,3).join(' | '));console.log(bad?'NOT GOOD':'ALL GOOD');await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
