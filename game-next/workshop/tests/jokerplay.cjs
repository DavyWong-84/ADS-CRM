// in the real game: raise one to 厨神 through the window, reload, and see that it stayed
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2], out=process.argv[3]; const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{ const s=http.createServer((r,o)=>{const f=path.join(root,decodeURIComponent(r.url.split('?')[0]));fs.readFile(f,(e,d)=>{o.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'application/octet-stream'});o.end(d)})}).listen(0); const p=s.address().port;
const b=await chromium.launch(), g=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); let errs=0; g.on('pageerror',e=>{errs++;console.log('ERR',(e.stack||e).slice(0,400))});
await g.goto(`http://localhost:${p}/assets/decor/hawker-3-0.webp`);
await g.evaluate(async()=>{const m=await import('/src/game/save.js'),v=m.defaultSave();v.hero.who='chen';for(let i=1;i<=30;i++)v.stars['hawker-'+i]=3;v.shops.hawker={lv:1,at:Date.now()};v.settings.music=v.settings.sfx=false;v.stock.nest=5;const f=[4,4,1,2,5];v.staff={...v.staff,next:20,list:f.map((face,i)=>({id:i+1,grade:3,perk:'keeper',face,attr:'charm'}))};localStorage.setItem('towkay.save.v1',JSON.stringify(v));});
const team=()=>g.evaluate(()=>{const v=JSON.parse(localStorage.getItem('towkay.save.v1'));return {n:v.staff.list.length,s:v.staff.list.filter(o=>o.grade===4).map(o=>o.face),left:v.staff.list.filter(o=>o.grade===3).map(o=>o.face),nest:v.stock.nest,joker:v.stock.jokerA}});
const open=async()=>{await g.goto(`http://localhost:${p}/index.html?debug=1&seed=7`);await g.waitForFunction(()=>window.__ready===true,null,{timeout:60000});await g.evaluate(()=>window.__tk.ui.show('staff',{tab:'merge'}));await g.waitForSelector('.tkm-steps');};
await open(); console.log('before',JSON.stringify(await team()));
await g.click('.tkm-step:nth-child(4) .tkm-step__go'); await g.waitForSelector('.tkm-rise'); const slots=()=>g.$$eval('.tkm-slot',a=>a.map(e=>e.getAttribute('aria-label')||e.innerText.trim()));
const on=()=>g.$eval('.tkm-rise__go .tk-btn',e=>!e.disabled); console.log('laid out by itself',(await slots()).join(' | '),await on()); await g.click('.tkm-slot.is-joker'); console.log('taken back',(await slots()).join(' | '),await on()); await g.click('.tkm-card'); console.log('again',await on()); await g.screenshot({path:out+'/joker-win.png'});
await g.click('.tkm-rise__go .tk-btn'); await g.waitForSelector('.tkm-born'); await g.waitForTimeout(800); await g.screenshot({path:out+'/joker-rise.png'});
console.log('after',JSON.stringify(await team())); await open(); console.log('reloaded',JSON.stringify(await team()),'errors',errs);
await b.close(); s.close(); })().catch(e=>{console.log('FAILED',e.message.slice(0,400));process.exit(1)});
