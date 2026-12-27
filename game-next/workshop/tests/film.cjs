// node film.cjs <out> <query> <selector to tap> <ms to film> [WxH]   -> frames + list for ffmpeg, and <out>-end.png
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'game');const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const [out,query,taps,ms,size='390x844']=process.argv.slice(2);const [width,height]=size.split('x').map(Number);
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(d=>srv.listen(0,'127.0.0.1',d));const b=await chromium.launch();const page=await(await b.newContext({viewport:{width,height},deviceScaleFactor:2})).newPage();
page.on('pageerror',e=>console.log('ERROR',e.stack||e));
await page.goto(`http://127.0.0.1:${srv.address().port}/dev/shell.html?lang=zh&${query}`);await page.waitForFunction('window.__ready');await page.waitForTimeout(600);
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const cdp=await page.context().newCDPSession(page);const frames=[];
cdp.on('Page.screencastFrame',async f=>{const name=String(frames.length).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(out,name),Buffer.from(f.data,'base64'));frames.push([name,f.metadata.timestamp]);await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:width*2,maxHeight:height*2});
await page.waitForTimeout(700);
for(const tap of taps.split('|')){await page.locator(tap).first().click();await page.waitForTimeout(Number(ms));}
await cdp.send('Page.stopScreencast');await page.screenshot({path:out+'-end.png'});
let list='';frames.forEach(([n,t],i)=>{const d=i+1<frames.length?frames[i+1][1]-t:0.8;list+=`file '${path.join(out,n)}'\nduration ${Math.max(0.01,d).toFixed(4)}\n`;});list+=`file '${path.join(out,frames.at(-1)[0])}'\n`;fs.writeFileSync(out+'.txt',list);
console.log(out,frames.length,'frames',(frames.at(-1)[1]-frames[0][1]).toFixed(1),'s');await b.close();srv.close();})();
