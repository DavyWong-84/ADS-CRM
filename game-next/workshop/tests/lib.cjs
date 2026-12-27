// open the game in a page: const g = await require('./lib.cjs')(root, {lang,size,scale,debug,save,trial})
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.mp3':'audio/mpeg'};
module.exports=async(ROOT,{lang='zh',size='390x844',scale=+(process.env.DPR||1),query='debug=1&seed=7',save=null,trial=true,out='shots/look'}={})=>{
 if(process.env.LIVE)trial=false;ROOT=path.resolve(ROOT);fs.mkdirSync(out,{recursive:true});
 const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(ok=>srv.listen(0,ok));
 const b=await chromium.launch(),[w,h]=size.split('x').map(Number),errs=[];
 const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:scale,hasTouch:true,locale:lang==='th'?'th-TH':'zh-CN'});const p=await c.newPage();
 p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errs.push(m.text());});p.on('response',r=>{if(r.status()===404)errs.push('404 '+r.url());});
 const KEY=trial?'towkay.trial.v1':'towkay.save.v1';
 if(save)await p.addInitScript(([k,s])=>{if(!localStorage.getItem(k))localStorage.setItem(k,s);},[KEY,JSON.stringify(save)]);
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?${query}`);await p.waitForFunction('window.__ready===true',null,{timeout:40000}).catch(async(e)=>{console.log('did not start:',errs.slice(0,5).join('\n'));await b.close();srv.close();process.exit(1);});
 const g={p,errs,b,shot:(n,o={})=>p.screenshot({path:`${out}/${n}.png`,...o}),wait:(ms)=>p.waitForTimeout(ms),
  tap:async(sel,ms=600)=>{await p.click(sel,{timeout:8000});await p.waitForTimeout(ms);},ev:(f,a)=>p.evaluate(f,a),
  text:(sel)=>p.evaluate(s=>document.querySelector(s)?.innerText,sel),
  hero:async(n=3)=>{await p.click('.tk-title__foot .tk-btn--big');await p.waitForTimeout(700);await p.click(`.tkw-pick:nth-child(${n})`);await p.waitForTimeout(300);await p.click('.tkw-foot .tk-btn');await p.waitForTimeout(900);await p.evaluate(()=>window.__tk.ui.closeSheet?.());const x=await p.$('.tk-help:not([hidden]) .tk-actions .tk-btn');if(x){await x.click();await p.waitForTimeout(500);}},
  show:async(name,params,ms=700)=>{await p.evaluate(([n,q])=>window.__tk.ui.show(n,q),[name,params]);await p.waitForTimeout(ms);},
  showing:()=>p.evaluate(()=>[...document.querySelectorAll('.tk-screen:not([hidden]),.tk-sheet:not([hidden]),.tk-overlay:not([hidden])')].map(e=>e.className.replace(/tk-(screen|sheet|overlay) ?/g,'').trim()).join(' + ')),
  // what sticks out of the page or scrolls sideways
  over:()=>p.evaluate(()=>{const W=innerWidth,bad=[];for(const e of document.querySelectorAll('.tk-screen:not([hidden]) *,.tk-sheet:not([hidden]) *,.tk-overlay:not([hidden]) *')){const r=e.getBoundingClientRect();if(r.width&&(r.right>W+1||r.left<-1))bad.push(e.className+' '+Math.round(r.left)+'..'+Math.round(r.right));}
    for(const e of document.querySelectorAll('.tk-scroll'))if(e.offsetParent&&e.scrollHeight>e.clientHeight+2)bad.push('scrolls '+e.className+' '+(e.scrollHeight-e.clientHeight));return [...new Set(bad)].slice(0,12);}),
  end:async()=>{console.log('errors:',errs.length?errs.slice(0,6).join('\n'):'none');await b.close();srv.close();}};
 return g;
};
