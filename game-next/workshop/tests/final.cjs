// the pictures for Davy: node final.cjs <out dir> <WxH> name=query ... (sharp, waits for the page to be calm)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'game');const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'};
const [out,size,...list]=process.argv.slice(2);const [width,height]=size.split('x').map(Number);
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
await new Promise(d=>srv.listen(0,'127.0.0.1',d));const b=await chromium.launch();fs.mkdirSync(out,{recursive:true});
await Promise.all(list.map(async(arg)=>{const i=arg.indexOf('='),name=arg.slice(0,i),q=arg.slice(i+1);const page=await(await b.newContext({viewport:{width,height},deviceScaleFactor:2})).newPage();
page.on('pageerror',e=>console.log(name,'ERROR',e.stack||e));await page.goto(`http://127.0.0.1:${srv.address().port}/dev/shell.html?lang=zh&${q}`);await page.waitForFunction('window.__ready',null,{timeout:60000});await page.waitForTimeout(5000);await page.screenshot({path:path.join(out,name+'.png')});}));
await b.close();srv.close();})();
