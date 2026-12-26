// node slow.cjs <root> <level> <outdir> [show] [WxH] [from s] [film s] [slow]: a kitchen at work, filmed slowly and played back at full speed (<outdir>.mp4)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
(async()=>{const [root,level,out,show='',size='390x844',from='6',film='7',slow='3']=process.argv.slice(2);const K=Number(slow);
 const save={v:1,coins:420,stars:Object.fromEntries(['hawker','kopitiam','daichow','restaurant'].flatMap(s=>Array.from({length:30},(_,i)=>[s+'-'+(i+1),3]))),upgrades:{hawker:{}},seen:{home:true},hero:{who:'chen',xp:400,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(const k of ['hawker1','kopitiam1','daichow1','restaurant1','skills'])save.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')(root,{size,trial:false,save,out:'shots/still',scale:1.5,query:'debug=1&q=high&seed=7'+(show?'&show='+show:'')});
 await g.ev(l=>{window.__tk.startLevel(l);},level);await g.wait(900);
 // up to the moment the film starts: played without looking
 await g.ev(secs=>{const {G}=window.__tk,sim=G.sim;let t=0,n=0;while(t<secs){const e=sim.hint();n++;if(e&&n%9===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);t+=0.05;}},Number(from));
 await g.wait(1500);
 // from now on every clock of the page runs K times slower
 await g.ev(K=>{const n0=performance.now(),pn=performance.now.bind(performance),raf=requestAnimationFrame.bind(window),st=setTimeout.bind(window);
  const now=()=>n0+(pn()-n0)/K;performance.now=now;window.requestAnimationFrame=f=>raf(()=>{for(const a of document.getAnimations())if(a.playbackRate===1)a.playbackRate=1/K;f(now());});window.setTimeout=(f,ms,...a)=>st(f,(ms||0)*K,...a);
  let last=now();const {G}=window.__tk;const bot=()=>{const t=now(),sim=G.sim;if(sim&&t-last>380){const e=sim.hint();if(e){last=t;if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot'){const s=sim.state.slots.find(x=>x.id===e.id);sim.tapSlot(e.id);}else if(e.kind==='hold')sim.tapHold(e.id);}}raf(bot);};raf(bot);},K);
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 const cdp=await g.p.context().newCDPSession(g.p),fr=[];cdp.on('Page.screencastFrame',async f=>{const n=String(fr.length).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(out,n),Buffer.from(f.data,'base64'));fr.push([n,f.metadata.timestamp]);await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId});});
 const [w,h]=size.split('x').map(Number);await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,maxWidth:w*2,maxHeight:h*2});await g.wait(Number(film)*1000*K);await cdp.send('Page.stopScreencast');
 let list='';fr.forEach(([n,t],i)=>{const d=i+1<fr.length?(fr[i+1][1]-t)/K:0.03;list+=`file '${path.resolve(out,n)}'\nduration ${Math.max(0.005,d).toFixed(4)}\n`;});fs.writeFileSync(out+'.txt',list);
 console.log(out,fr.length,'frames in',((fr.at(-1)[1]-fr[0][1])/K).toFixed(1),'s');
 try{execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',out+'.txt','-vf','fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v','libx264','-crf','21','-pix_fmt','yuv420p',out+'.mp4']);}catch(e){console.log(String(e).slice(0,200));}
 await g.end();})();
