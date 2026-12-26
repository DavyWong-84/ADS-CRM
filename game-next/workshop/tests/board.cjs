// node board.cjs <out.png> <level> <WxH> <lang> [choose nth dish] : the arranging board in the real game
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'game');const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg'};
const [out,level,size,lang='zh',nth='0',dsf='1']=process.argv.slice(2);const [width,height]=size.split('x').map(Number);
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(d=>srv.listen(0,'127.0.0.1',d));const b=await chromium.launch();const page=await(await b.newContext({viewport:{width,height},deviceScaleFactor:Number(dsf),locale:lang==='th'?'th-TH':'zh-CN'})).newPage();
page.on('pageerror',e=>console.log('ERROR',e.stack||e));
await page.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&seed=7&lang=${lang}`);await page.waitForFunction('window.__ready===true',null,{timeout:90000});
await page.evaluate(({level})=>{const {G,data,startLevel}=window.__tk;Object.assign(G.save.seen,{'tut:basics':true,'tut:timing':true,'tut:skills':true,trayMoved:true});G.save.hero.who='hawker';for(const id of data.STAGE_ORDER)for(const l of data.STAGES[id].levels)G.save.stars[l.id]=3;startLevel(level);},{level});
await page.waitForTimeout(500);await page.locator('.tk-topbar .tk-iconbtn').first().click();await page.locator('.tk-pause .tk-btn--small').click();await page.waitForTimeout(500);
await page.locator('.tk-dishrow__one').nth(Number(nth)).click();await page.waitForTimeout(700);
console.log(await page.evaluate(()=>{const {G,anchor}=window.__tk,box=document.querySelector('.tk-arrange__board').getBoundingClientRect();return JSON.stringify({bottom:Math.round(box.bottom),covered:G.entry.stageDef.trays.filter(t=>anchor('ingredient:'+t).y<box.bottom+8)});}));
await page.screenshot({path:out});await b.close();srv.close();})();
