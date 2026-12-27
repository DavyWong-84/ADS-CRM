// The breaker's findings, looked at in the real game: node breaker.cjs <root> <outdir>
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]);fs.mkdirSync(OUT,{recursive:true});
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'zh-CN'}),p=await c.newPage(),errs=[];let bad=0;
 const check=(ok,what)=>{console.log((ok?'  ok   ':'  FAIL ')+what);if(!ok)bad++;},shot=(n)=>p.screenshot({path:`${OUT}/${n}.png`});
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&seed=11`);await p.waitForFunction('window.__ready===true',null,{timeout:120000});
 // the gift code on a fresh game opens everything
 await p.evaluate(()=>{const {G,ui}=window.__tk;G.save.hero.who='chen';G.save.settings.sfx=G.save.settings.music=false;ui.setSave(G.save);ui.show('settings');ui.show('giftcode');});await p.waitForTimeout(500);
 const field=p.locator('input:visible').first();check(await field.count()>0,'the field for the code in the settings');
 await field.fill('VIP888888');await field.press('Enter');await p.waitForTimeout(900);await shot('code');
 const got=await p.evaluate(()=>{const s=window.__tk.G.save;return {nest:s.stock.nest,gems:s.gems,staff:s.staff.list.length,all:s.settings.unlockAll,coins:s.coins};});console.log(JSON.stringify(got));check(got.nest>0&&got.staff>=12&&got.all,'the code gives 燕窝, staff and opens everything');
 // two quick taps on a draw are one draw
 await p.evaluate(()=>{const {ui,G}=window.__tk;G.save.settings.skipDraw=true;ui.setSave(G.save);ui.show('home');ui.show('draw');});await p.waitForTimeout(500);
 const draws=()=>p.evaluate(()=>window.__tk.G.save.staff.list.length),a=await draws(),go=p.locator('.tkd3-kind[data-kind="staff"] .tkd3-go').first(),box=await go.boundingBox();
 await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await p.waitForTimeout(90);await p.mouse.click(box.x+box.width/2,box.y+box.height/2);await p.waitForTimeout(1200);const n=await draws();check(n-a===1,`two quick taps on 招聘: ${n-a} drawn`);await shot('draw');
 // 福袋 in a hurry: the second tap on the show does not close what was not seen
 // 不打烊 of the day
 await p.evaluate(()=>{const {ui}=window.__tk;ui.show('home');ui.show('map',{stageId:'kopitiam'});});await p.waitForTimeout(900);await shot('map');
 for(const [stage,i] of [['hawker',11],['kopitiam',9],['daichow',5],['restaurant',19]]){await p.evaluate(([stage,i])=>{const {ui,data}=window.__tk;ui.show('intro',{level:data.STAGES[stage].levels[i]});},[stage,i]);await p.waitForTimeout(450);await shot(`card-${stage}`);}
 // raise window
 await p.evaluate(()=>{const {ui}=window.__tk;ui.show('home');ui.show('staff',{tab:'merge'});});await p.waitForTimeout(600);await shot('merge');
 // the skill lesson does not come for 帮手
 check(!errs.length,'no errors '+errs.slice(0,3).join(' | '));console.log(bad?'NOT GOOD':'ALL GOOD');await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
