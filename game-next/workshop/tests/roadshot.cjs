// node roadshot.cjs <game root> <outdir> <size> name=query ...
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [root,out,size,...list]=process.argv.slice(2);const [w,h]=size.split('x').map(Number);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg'};
(async()=>{
 const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));const port=srv.address().port;fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await Promise.all(list.map(async(e)=>{const i=e.indexOf('='),name=e.slice(0,i),query=e.slice(i+1);const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
  p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))console.log(name,m.text().slice(0,600));});p.on('pageerror',x=>console.log(name,String(x.stack).slice(0,600)));
  const t0=Date.now();await p.goto(`http://127.0.0.1:${port}/dev/road/road.html?${query}`);await p.waitForFunction('window.__ready',null,{timeout:150000});await p.waitForTimeout(300);await p.screenshot({path:path.join(out,name+'.png'),timeout:60000});console.log(name,Date.now()-t0,'ms');await p.close();}));
 await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
