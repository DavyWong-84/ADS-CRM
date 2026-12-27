// 小抄 in the game: the card where one is chosen, and the blue numbers at work. node guide.cjs <root> <outdir> <WxH>
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]),[W,H]=(process.argv[4]||'390x844').split('x').map(Number);fs.mkdirSync(OUT,{recursive:true});
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:2,hasTouch:true}),p=await c.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&seed=11&show=guide`);await p.waitForFunction('window.__ready===true',null,{timeout:120000});
 const N=5;
 await p.evaluate((N)=>{const {G,ui,data}=window.__tk;G.save.hero.who='chen';for(let i=1;i<=N;i++)G.save.stars['hawker-'+i]=2;G.save.sheets=[];for(const k of ['tut:hawker','tut:skills','tut:hawker-1','dish:hokkien','dish:ohchien','dish:carrotcake'])G.save.seen[k]=true;G.save.upgrades.hawker={wok:1};ui.setSave(G.save);ui.show('intro',{level:data.STAGES.hawker.levels[5]});},N);
 await p.waitForTimeout(1200);await p.screenshot({path:OUT+'/card.png'});
 await p.locator('.tks-sheets__dish').filter({hasText:'蚝煎'}).click();await p.waitForTimeout(500);await p.screenshot({path:OUT+'/card2.png'});
 await p.evaluate(async()=>{const {G,ui,data}=window.__tk;const c=await import('./src/game/cards.js');c.turnOn(G.save,Date.now(),'month');ui.setSave(G.save);ui.show('intro',{level:data.STAGES.hawker.levels[5]});});await p.waitForTimeout(600);await p.screenshot({path:OUT+'/card3.png'});
 await p.locator('.tk-btn--big:visible').filter({hasText:'开档'}).first().click();
 await p.waitForTimeout(1500);
 let n=0,last='';const t0=Date.now();
 while(Date.now()-t0<25000&&n<4){
  const s=await p.evaluate(()=>{const g=[...document.querySelectorAll('.tk-traytag.is-guide')].map(e=>e.textContent);return {g:g.join(' '),t:window.__tk.G.sim?.state.time};});
  if(s.g&&s.g!==last){last=s.g;await p.waitForTimeout(350);await p.screenshot({path:`${OUT}/g${n}.png`});console.log(n,s.t?.toFixed(1),s.g);n++;
   // the player taps number by number
   await p.evaluate(()=>{const {G,anchor}=window.__tk;const m=[...document.querySelectorAll('.tk-traytag.is-guide')].sort((a,b)=>a.querySelector('.tk-traytag__mark').textContent-b.querySelector('.tk-traytag__mark').textContent)[0];if(m){const h=G.sim.hint();if(h?.kind==='ingredient')G.sim.tapIngredient?.(h.id);}});}
  await p.evaluate(()=>{const {G}=window.__tk;for(const s of G.sim.state.slots)if(s.state==='done'||(s.state==='building'&&s.match&&G.sim.hint()?.id===s.id))G.sim.tapSlot(s.id);});
  await p.waitForTimeout(150);}
 console.log('errors',errs);await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
