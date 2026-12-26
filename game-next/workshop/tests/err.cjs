const { chromium } = require('playwright'); const http=require('http'),fs=require('fs'),path=require('path');
const root=process.argv[2], q=process.argv[3]; const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.mp3':'audio/mpeg'};
(async()=>{ const s=http.createServer((r,o)=>{const f=path.join(root,decodeURIComponent(r.url.split('?')[0]));fs.readFile(f,(e,d)=>{o.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'application/octet-stream'});o.end(d)})}).listen(0); const p=s.address().port;
const b=await chromium.launch(), g=await b.newPage({viewport:{width:390,height:844}}); g.on('pageerror',e=>console.log('ERR',(e.stack||e).slice(0,600))); g.on('console',m=>m.type()==='error'&&console.log('LOG',m.text().slice(0,300)));
await g.goto(`http://localhost:${p}/dev/shell.html?${q}`); await g.waitForTimeout(5000); await b.close(); s.close(); })();
