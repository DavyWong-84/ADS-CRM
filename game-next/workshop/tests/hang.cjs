// the real game: hang another sign up, leave, come back after a reload
const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2], out=process.argv[3]; const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
(async()=>{ const s=http.createServer((r,o)=>{const f=path.join(root,decodeURIComponent(r.url.split('?')[0]));fs.readFile(f,(e,d)=>{o.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'application/octet-stream'});o.end(d)})}).listen(0); const p=s.address().port, url=`http://localhost:${p}/index.html?debug=1&seed=7`;
const b=await chromium.launch(), g=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); g.on('pageerror',e=>console.log('ERR',(e.stack||e).slice(0,500)));
await g.goto(`http://localhost:${p}/assets/decor/hawker-3-0.webp`);
await g.evaluate(async()=>{const m=await import('/src/game/save.js'),v=m.defaultSave();v.hero.who=Object.keys((await import('/src/game/hero.js')).HEROES??{})[0]??'chen';for(let i=1;i<=9;i++)v.stars['hawker-'+i]=3;localStorage.setItem('towkay.save.v1',JSON.stringify(v));});
const open=async()=>{await g.goto(url);await g.waitForFunction(()=>window.__ready===true,null,{timeout:40000});await g.waitForTimeout(1500);await g.evaluate(()=>window.__tk.ui.show('myshop',{stageId:'hawker',slotId:'hawker-3'}));await g.waitForFunction(()=>!document.querySelector('.is-building'),null,{timeout:40000});await g.waitForTimeout(1200);};
const state=()=>g.evaluate(()=>({meta:[...document.querySelectorAll('.tk-version__meta')].map(e=>e.textContent),note:document.querySelector('.tk-myshop__note')?.textContent,saved:JSON.parse(localStorage.getItem('towkay.save.v1')).decor}));
await open(); console.log('first',JSON.stringify(await state())); await g.screenshot({path:out+'/hang1.png'});
await g.locator('.tk-version').nth(0).click(); await g.waitForTimeout(1800); console.log('wood',JSON.stringify(await state())); await g.screenshot({path:out+'/hang2.png'});
await open(); console.log('after reload',JSON.stringify(await state())); await g.locator('.tk-version').nth(1).click(); await g.waitForTimeout(1800); console.log('box',JSON.stringify(await state())); await g.screenshot({path:out+'/hang3.png'});
await g.locator('.tk-version').nth(2).click(); await g.waitForTimeout(1500); console.log('best',JSON.stringify(await state()));
await b.close(); s.close(); })().catch(e=>{console.log('FAILED',e.message.slice(0,400));process.exit(1)});
