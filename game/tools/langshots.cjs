// Every screen in one language: leftover Chinese, text wider than its box, cut or wrapped buttons.
// usage: node tools/langshots.cjs <site folder> <live|trial> <th|zh> <WxH> <part> <out folder>   part: home | shop | menus | cards | bills | hud1 | hud2 | tut | plus
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [ROOT,build,lang,size,part,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});const [W,H]=size.split('x').map(Number);const KEY=build==='trial'?'towkay.trial.v2':'towkay.save.v2';
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
srv.listen(0,async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:W,height:H},hasTouch:true});const p=await c.newPage();
 const found=new Map();const add=(k,w)=>{found.has(k)||found.set(k,w);};
 p.on('pageerror',e=>add('PAGEERROR '+e.message,'-'));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))add('CONSOLE '+m.text().slice(0,160),'-');});
 const stars={};for(const [v,n] of [['hawker',10],['kopitiam',10],['daichow',10],['restaurant',7]])for(let i=1;i<=n;i++)stars[v+'-'+i]=(i%3)+1;
 const kit={skillLv:{freeze:27,boost:80,tea:1,double:64,helper:41},shards:{freeze:24,boost:9,tea:5,double:31,helper:3},cards:{prawn:2,egg:3,noodle:1},grades:{},gear:{wok:9,outfit:12},pieces:{wok:30,outfit:4},wear:{},hearts:{fook:1,ahwei:3},bestMoney:{hawker:210},bestServed:{hawker:23}};
 const now=Date.now(),hour=3600000,more={hero:{who:'mei',xp:9000,spent:{strength:12,agility:9,charm:3}},stamina:{have:18,at:now},shops:{hawker:{lv:6,at:now-3*hour},kopitiam:{lv:11,at:now-40*hour}},gifts:3};
 await p.addInitScript(([k,s])=>localStorage.setItem(k,s),[KEY,JSON.stringify({v:1,coins:1234,stars,best:{},upgrades:{},settings:{sfx:false,music:false,hints:true,unlockAll:false,lang},seen:{trial:true,trialLife:true,plus:true,home:true,hero:true},opened:[],kit,...more})]);
 await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?debug=1&seed=7`);await p.waitForFunction('window.__ready===true',null,{timeout:90000});
 await p.evaluate(()=>document.fonts.ready);if(!/hud|plus|tut/.test(part))await p.evaluate(()=>{const s=window.__tk.stage;try{s.render=()=>{};}catch{}});
 const dump=[];const audit=async(name)=>{if(process.env.DUMP)dump.push(name+'\t'+await p.evaluate(()=>[...document.querySelectorAll('.tk-screen:not([hidden]),.tk-sheet:not([hidden]),.tk-pause:not([hidden]),.tkx-sheet:not([hidden])')].map(e=>e.innerText.replace(/\s+/g,' ')+' # '+[...e.querySelectorAll('[aria-label]')].map(x=>x.getAttribute('aria-label')).join('|')).join(' ## ')));const list=await p.evaluate((lang)=>{const out=[],HAN=/[\u3000-\u303f\u3400-\u9fff\uff01-\uff5e]/,root=document.querySelector('.tk-root');
   const boxy=(cs)=>cs.backgroundImage!=='none'||!/, 0\)$|transparent/.test(cs.backgroundColor)||parseFloat(cs.borderLeftWidth)>0||cs.overflowX!=='visible';
   const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
   while((n=w.nextNode())){const s=n.data.trim();if(!s)continue;const el=n.parentElement;if(el.closest('svg')||!el.checkVisibility({visibilityProperty:true}))continue;
    if(lang!=='zh'&&HAN.test(s)&&!el.closest('[lang=zh]'))out.push('CHINESE '+s.slice(0,60)+' <'+el.className+'>');
    const r=document.createRange();r.selectNodeContents(n);const rs=[...r.getClientRects()].filter(q=>q.width>0);if(!rs.length)continue;
    const L=Math.min(...rs.map(q=>q.left)),R=Math.max(...rs.map(q=>q.right)),T=Math.min(...rs.map(q=>q.top)),B=Math.max(...rs.map(q=>q.bottom));
    if(L<-1||R>innerWidth+1)out.push(`OFF ${s.slice(0,50)} <${el.className}> ${Math.round(Math.max(-L,R-innerWidth))}px`);
    for(let a=el;a&&a!==root;a=a.parentElement){const cs=getComputedStyle(a);if(!boxy(cs))continue;const q=a.getBoundingClientRect();
      if(L<q.left-1||R>q.right+1)out.push(`WIDE ${s.slice(0,50)} <${el.className||el.tagName} in ${a.className}> ${Math.round(Math.max(q.left-L,R-q.right))}px`);
      if((T<q.top-4||B>q.bottom+4)&&!/auto|scroll/.test(cs.overflowY))out.push(`TALL ${s.slice(0,50)} <${el.className||el.tagName} in ${a.className}> ${Math.round(Math.max(q.top-T,B-q.bottom))}px`);
      for(let z=a.parentElement;z&&z!==root;z=z.parentElement){const zc=getComputedStyle(z);if(/auto|scroll/.test(zc.overflowY)&&zc.overflowX!=='hidden')break;if(zc.overflowX==='hidden'||zc.overflowX==='clip'){const y=z.getBoundingClientRect();if(L<y.left-1||R>y.right+1||(!/auto|scroll/.test(zc.overflowY)&&(T<y.top-3||B>y.bottom+3)))out.push(`CLIPPED ${s.slice(0,50)} <${el.className||el.tagName} in ${z.className}>`);break;}}
      break;}
    const pill=el.closest('.tk-btn,.tk-tag,.tk-stamp,.tk-grade,.tk-venue__name,.tk-price,.tkx-rarity');
    if(pill&&new Set(rs.map(q=>Math.round(q.top/8))).size>1&&B-T>parseFloat(getComputedStyle(el).fontSize)*2)out.push(`WRAP ${s.slice(0,50)} <${pill.className}>`);}
   if(lang!=='zh')for(const e of root.querySelectorAll('[aria-label]'))if(HAN.test(e.getAttribute('aria-label'))&&!e.closest('[lang=zh]'))out.push('CHINESE label '+e.getAttribute('aria-label'));
   return out;},lang);for(const l of list)add(l.replace(/ \d+px$/,''),name+(/ \d+px$/.exec(l)||[''])[0]);};
 const shot=async(n)=>{await p.screenshot({path:`${out}/${part}-${n}.png`});};
 const show=async(name,params,label,{pic=true,foot=true,wait=350}={})=>{await p.evaluate(([n,q])=>{const {ui,data}=window.__tk;if(q&&q.levelId){for(const s of Object.values(data.STAGES)){const l=s.levels.find(x=>x.id===q.levelId);if(l)q.level=l;}}ui.show(n,q||{});},[name,params]);await p.waitForTimeout(wait);await audit(label);if(pic)await shot(label);
   if(foot){const moved=await p.evaluate(()=>{let m=false;for(const s of document.querySelectorAll('.tk-scroll,.tk-screen:not([hidden]),.tk-sheet:not([hidden])'))if(s.checkVisibility()&&s.scrollHeight>s.clientHeight+20&&/auto|scroll/.test(getComputedStyle(s).overflowY)){s.scrollTop=99999;m=true;}return m;});if(moved&&pic){await p.waitForTimeout(200);await shot(label+'-foot');}}};
 const V=['hawker','kopitiam','daichow','restaurant'];
 const slots=await p.evaluate(()=>import('./src/game/growth.js').then(g=>window.__tk.data.STAGE_ORDER.flatMap(s=>g.decorSlots(window.__tk.data,s).map(x=>[s,x.id]))));
 try{
 if(part==='home'){const again=()=>p.evaluate(()=>window.__tk.ui.show('home'));await show('home',null,'home',{wait:900});for(const v of V.slice(0,2)){await show('venue',{stageId:v},'venue-'+v,{wait:600});await again();}
  await show('hero',null,'hero',{wait:600});await again();for(const slot of ['wok','outfit']){await show('hero',{slot},'hero-'+slot,{wait:600});await again();}await show('daily',null,'daily',{wait:600});await again();await show('stamina',{need:true},'stamina',{wait:500});await again();if(build==='trial')await show('tryout',null,'tryout');
 }else if(part==='shop'){await show('title',null,'title');for(const v of V)await show('map',{stageId:v},'map-'+v);
  await show('map',{stageId:'hawker'},'map-again',{pic:false});await show('settings',null,'settings');await show('help',{stageId:'hawker'},'help');await show('help',{stageId:'restaurant'},'help4',{pic:false});
}else if(part==='menus'){
  for(const v of V){await show('recipes',{stageId:v},'recipes-'+v);await show('shop',{stageId:v},'shop-'+v,{foot:v==='hawker'});}
  for(const v of V)await show('myshop',{stageId:v},'myshop-'+v,{pic:v==='hawker',wait:500});
  for(const [i,[v,id]] of slots.entries())await show('myshop',{stageId:v,slotId:id},'slot-'+id,{pic:i<2,wait:300});
  for(const [i,[v,id]] of slots.entries())await show('reward',{news:{decor:{id,stageId:v,from:i%2?0:null,to:i%2?2:0},grown:null},onward:{label:'→',icon:'next'}},'reward-'+id,{pic:i<2,wait:300});
  for(const v of V.slice(1))await show('reward',{news:{decor:null,grown:v},onward:{label:'→',icon:'next'}},'grown-'+v,{wait:3600});
 }else if(part==='cards'){for(const v of V)for(let i=1;i<=10;i++)await show('intro',{levelId:`${v}-${i}`},`card-${v}-${i}`,{pic:[1,2,3,5,7].includes(i),wait:180});
}else if(part==='bills'){
  let k=0;for(const v of V)for(const st of [0,1,2,3]){k++;await show('result',{levelId:`${v}-${k%9+1}`,result:{stars:st,money:88.4+k*31,served:12+k,lost:st===3?0:3,perfects:k,burnt:st===2?0:1,bestCombo:k},reward:{coins:210,newBest:k%2===1,firstClear:true},gifts:[],news:k%4===1?{decor:{id:slots.find(s=>s[0]===v)[1],stageId:v,from:null,to:1},grown:null}:null},`bill-${v}-${st}`,{pic:v==='hawker'||st===2,wait:v==='hawker'?1500:300});}
 }else if(/^hud/.test(part)){for(const [i,v] of V.entries()){if(part==='hud1'?i>1:i<2)continue;await p.evaluate((id)=>{window.__tk.startLevel(id);},`${v}-${10-i%2}`);await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await p.waitForTimeout(700);
   const seen=new Set();for(let round=0;round<14;round++){await p.evaluate((r)=>{const {G,data}=window.__tk;const L=G.entry.level,ids=[...new Set(L.recipes.flatMap(x=>data.RECIPES[x].steps))];
      for(let k=0;k<45;k++){if(r%3!==2&&Math.random()<0.10){const n=G.sim.hint();if(n)n.kind==='ingredient'?G.sim.tapIngredient(n.id):n.kind==='slot'?G.sim.tapSlot(n.id):n.kind==='hold'?G.sim.tapHold(n.id):0;}G.sim.update(1/30);}
      if(r%3===2){G.sim.tapIngredient(ids[Math.floor(Math.random()*ids.length)]);const s=G.sim.state.slots[r%G.sim.state.slots.length];G.sim.tapSlot(s.id);}},round);await p.waitForTimeout(160);await audit('hud-'+v);if([5,8,11].includes(round))await shot(`${v}-${round}`);}
   if(i===0){await show('pause',null,'pause');await p.evaluate(()=>[...document.querySelectorAll('.tk-pause button')].find(e=>/摆食材|จัดถาด/.test(e.textContent))?.click());await p.waitForTimeout(400);await audit('arrange');await shot('arrange');}
   await p.evaluate(()=>window.__tk.ui.show('map',{stageId:'hawker'}));await p.waitForTimeout(200);}
 }else if(part==='tut'){const T=await p.evaluate(()=>Object.entries(window.__tk.data.TUTORIALS).map(([k,v])=>[k,Array.isArray(v)?v:v.steps||Object.values(v)]));console.log('tutorials',T.map(x=>x[0]+':'+x[1].length).join(' '));
  const lv=await p.evaluate(()=>Object.fromEntries(Object.values(window.__tk.data.STAGES).flatMap(s=>s.levels).filter(l=>l.tutorial).map(l=>[l.tutorial,l.id])));
  for(const [k,steps] of T){if(!lv[k])continue;await p.evaluate(id=>{window.__tk.startLevel(id);},lv[k]);await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await p.waitForTimeout(400);
   for(let i=0;i<steps.length;i++){await p.evaluate(([k,i])=>{const {ui,data,G,stage,anchor}=window.__tk;G.paused=true;const v=data.TUTORIALS[k],st=(Array.isArray(v)?v:v.steps||Object.values(v))[i];ui.tutorial.hide=()=>{};window.__real??=ui.tutorial.show;ui.tutorial.show=()=>{};clearInterval(window.__iv);window.__iv=setInterval(()=>window.__real(st,(key)=>anchor(key||st.target)),30);},[k,i]);await p.waitForTimeout(250);await audit('tut-'+k+'-'+i);if(!await p.evaluate(()=>document.querySelector('.tk-coach__bubble')?.checkVisibility()))add('NO BUBBLE',k+i);if(i<9)await shot(k+'-'+i);}
   await p.evaluate(()=>{clearInterval(window.__iv);window.__tk.G.paused=false;window.__tk.ui.show('map',{stageId:'hawker'});});await p.waitForTimeout(200);}
 }else if(part==='plus'){await show('map',{stageId:'restaurant'},'map');await show('draw',null,'draw',{wait:600});
  for(const kind of ['bag','skill','staff']){await p.evaluate(()=>{const {G,ui}=window.__tk;G.save.coins=999999;G.save.settings.skipDraw=true;ui.setSave(G.save);ui.show('draw');});await p.waitForTimeout(250);await p.evaluate((k)=>document.querySelector(`.tkd3-kind[data-kind="${k}"] .tkd3-go:nth-child(2)`)?.click(),kind);await p.waitForTimeout(700);await audit('draw-'+kind);await shot('draw-'+kind);await p.evaluate(()=>document.querySelector('.tkd3-back')?.click());await p.waitForTimeout(200);}
  for(const tab of ['skills','materials'])await show('album',{tab},'album-'+tab,{wait:700});
  await show('friends',null,'friends');await show('news',null,'news');await p.evaluate(()=>window.__tk.ui.show('map',{stageId:'hawker'}));
  await p.evaluate(()=>[...document.querySelectorAll('.tks-endless')].at(-1).click());await p.waitForTimeout(500);await audit('endless-card');await shot('endless-card');
  await p.evaluate(()=>{const c=document.querySelectorAll('.tk-intro .tk-btn--big');c[0].click();});await p.waitForFunction(()=>window.__tk.G.mode==='play',null,{timeout:60000});await p.waitForTimeout(500);
  for(let r=0;r<10;r++){await p.evaluate(()=>{const {G}=window.__tk;for(let k=0;k<150&&G.sim.state.phase!=='ended';k++){if(Math.random()<0.12){const n=G.sim.hint();if(n)n.kind==='ingredient'?G.sim.tapIngredient(n.id):n.kind==='slot'?G.sim.tapSlot(n.id):n.kind==='hold'?G.sim.tapHold(n.id):0;}G.sim.update(1/30);}});await p.waitForTimeout(200);await audit('endless-hud');if(r%4===2)await shot('endless-'+r);}
  await p.evaluate(()=>{const {G}=window.__tk;for(let k=0;k<9000&&G.sim&&G.sim.state.phase!=='ended';k++)G.sim.update(1/30);});await p.waitForFunction(()=>!document.querySelector('.tk-result').hidden,null,{timeout:15000});await p.waitForTimeout(700);await audit('endless-bill');await shot('endless-bill');
 }}catch(e){add('STOPPED '+e.message.slice(0,300),'-');}
 console.log(`== ${build} ${lang} ${size} ${part}: ${found.size}`);for(const [k,w] of found)console.log('  '+k+'   @'+w);
 if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,dump.join('\n')+'\n');
 await b.close();srv.close();});
