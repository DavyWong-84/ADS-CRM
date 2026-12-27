// Plays hawker-27 with 帮手 as the only skill, slowly, and photographs the moment he helps.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(process.argv[2]),OUT=path.resolve(process.argv[3]);fs.mkdirSync(OUT,{recursive:true});
const M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'};
(async()=>{
 const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));
 const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true}),p=await c.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&seed=7`);await p.waitForFunction('window.__ready===true',null,{timeout:120000});
 await p.evaluate(()=>{const {G,data}=window.__tk;G.save.hero.who='chen';for(let i=1;i<=26;i++)G.save.stars['hawker-'+i]=2;G.save.kit.bring=['helper'];G.save.seen['tut:hawker']=true;for(const k of ['tut:skills','tut:hawker-1'])G.save.seen[k]=true;G.save.upgrades.hawker={wok:1};});
 await p.evaluate(()=>window.__tk.ui.setSave(window.__tk.G.save));
 await p.evaluate(()=>{const {ui,data}=window.__tk;ui.show('intro',{level:data.STAGES.hawker.levels[26]});});
 await p.waitForTimeout(1200);await p.screenshot({path:OUT+'/card.png'});
 await p.locator('.tk-btn--big:visible').filter({hasText:'开档'}).first().click();
 await p.waitForTimeout(1500);
 const log=[];let n=0,last=null;const t0=Date.now();
 while(Date.now()-t0<60000){const s=await p.evaluate(()=>{const s=window.__tk.G.sim?.state;return s&&{t:+s.time.toFixed(1),uses:s.skills?.uses,helped:s.slots.filter(x=>x.helped).map(x=>x.id+':'+x.state),phase:s.phase,served:s.served,lost:s.lost};});
  if(!s){await p.waitForTimeout(200);continue;}
  const key=JSON.stringify([s.uses,s.helped]);if(key!==last){last=key;log.push(s);if(n<6)await p.screenshot({path:`${OUT}/h${n++}.png`});}
  // the player only serves what is done
  await p.evaluate(()=>{const {G}=window.__tk;for(const s of G.sim.state.slots)if(s.state==='done')G.sim.tapSlot(s.id);});
  if(s.phase==='ended')break;await p.waitForTimeout(150);}
 console.log(log.map(x=>JSON.stringify(x)).join('\n'));console.log('errors',errs);await b.close();srv.close();
})();
