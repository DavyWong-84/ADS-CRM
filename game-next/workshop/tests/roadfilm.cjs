// node roadfilm.cjs <game root> <outdir> <size> <query> : the stall goes on by one level, as frames
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [root,out,size,query]=process.argv.slice(2);const [w,h]=size.split('x').map(Number);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.json':'application/json'};
(async()=>{
 const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1.5});p.on('pageerror',x=>console.log(String(x.stack).slice(0,600)));
 await p.goto(`http://127.0.0.1:${srv.address().port}/dev/road/road.html?${query}`);await p.waitForFunction('window.__ready',null,{timeout:150000});
 const FPS=12,A=16,B=28,E=20; // it cooks and the stars come, it rolls, it cooks again
 await p.evaluate(()=>{const n=Number(new URLSearchParams(location.search).get('now'));window.n0=n;road.show(n,'done');road.show(n+1,'now');road.show(n+7,'ahead');road.show(n+1,'ahead');road.show(n,'now');});
 for(let f=0;f<A+B+E;f++){
  await p.evaluate(async([f,A,B,FPS])=>{const n=window.n0,t=1.3+f/FPS;
   if(f<A){const s=document.querySelectorAll.bind(window.passed)?window.passed:null;window.passed.hidden=f<3;[...window.passed.children].forEach((g,i)=>g.classList.toggle('is-off',f<5+i*3));road.stand(n,0,t);}
   else if(f<A+B){const u=(f-A)/B,e=u*u*(3-2*u);if(f===A){road.show(n,'done');window.wishes[0].remove();const old=document.querySelector('.rd-chest');}road.stand(n+e,Math.min(1,u*5,(1-u)*5),t);road.spots(n+e>n+0.55?n+1:n,1);if(u>0.55)road.show(n+1,'now');}
   else {if(f===A+B){window.nextTitle();}road.show(n+1,'now');road.stand(n+1,0,t);road.spots(n+1);}
   road.render();window.sync();},[f,A,B,FPS]);
  await p.screenshot({path:path.join(out,String(f).padStart(3,'0')+'.png'),timeout:60000});
 }
 await b.close();srv.close();console.log('done');
})().catch(e=>{console.error(e);process.exit(1);});
