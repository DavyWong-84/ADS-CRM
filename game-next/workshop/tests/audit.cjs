// every page of the game at one phone size: a picture and what is on it (type sizes, buttons, how much is picture)
const [root,part,size='412x915',out='shots/audit']=process.argv.slice(2);const fs=require('fs');
const GROUPS={a:['home','staff','staff:派工','staff:合成','staff:pick','hero','hero:天赋','hero:镬','hero:时装','draw'],b:['daily','daily:签到','album','album:1','album:2','pack','gems','stamina','pass','mail','giftcode','settings','friends','help'],
 c:['map','intro','hud','pause','arrange','shop','recipes','myshop','venue'],d:['title','who','court','delivery','result','levelup','news','tryout']};
(async()=>{const s={v:1,coins:43210,gems:167,stars:{},seen:{home:true,news:true},hero:{who:'lin',xp:3000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(const v of ['hawker','kopitiam'])for(let i=1;i<=30;i++)s.stars[v+'-'+i]=2;for(let i=1;i<18;i++)s.stars['daichow-'+i]=2;
 const g=await require('./lib.cjs')(root,{size,save:s,trial:false,out,query:'debug=1&seed=5'});const res={};
 await g.ev(()=>{const {G,data}=window.__tk;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])G.save.seen['dish:'+d]=true;Object.assign(G.save.seen,{'tut:hawker-1':true});});
 const measure=(id)=>g.ev(()=>{const W=innerWidth,H=innerHeight,vis=[...document.querySelectorAll('.tk-screen:not([hidden]),.tk-sheet:not([hidden]),.tk-overlay:not([hidden]),.tk-hud:not([hidden])')].pop();if(!vis)return null;const fonts={},btn=[];
  for(const e of vis.querySelectorAll('*')){if(!e.offsetParent)continue;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());const r=e.getBoundingClientRect();if(own&&r.width&&r.top<H&&r.bottom>0){const f=Math.round(parseFloat(getComputedStyle(e).fontSize));(fonts[f]??=[]).push(e.innerText.trim().slice(0,8));}if(e.tagName==='BUTTON'&&r.width)btn.push([e.innerText.trim().replace(/\s+/g,' ').slice(0,10),Math.round(r.width),Math.round(r.height)]);}
  return {page:vis.className.slice(0,60),fonts:Object.fromEntries(Object.entries(fonts).map(([k,v])=>[k,v.length+': '+v.slice(0,3).join('/')])),buttons:btn.slice(0,14),scroll:[...vis.querySelectorAll('.tk-scroll')].map(e=>e.scrollHeight-e.clientHeight).filter(x=>x>2)};});
 const click=(re)=>g.ev((r)=>{const b=[...document.querySelectorAll('.tk-sheet:not([hidden]) button,.tk-screen:not([hidden]) button,.tk-overlay:not([hidden]) button')].reverse().find(x=>x.offsetParent&&new RegExp(r).test(x.innerText.trim()));b?.click();return !!b;},re);
 const play=async(l,end)=>{await g.ev((x)=>window.__tk.startLevel(x),l);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});await g.wait(1500);if(end){await g.ev(()=>{const {G}=window.__tk,sim=G.sim;for(let i=0;i<9000&&sim.state.phase!=='ended';i++){const e=sim.hint?.();if(e&&i%5===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);}sim.update(0.05);}});}};
 for(const id of GROUPS[part]){const [name,sub]=id.split(':');try{
  for(let i=0;i<4;i++)await g.ev(()=>window.__tk.ui.closeSheet?.());
  if(name==='title'){}else if(name==='who')await g.show('who',{},900);else if(name==='hud'){await play('daichow-12');await g.wait(1200);}
  else if(name==='pause'){await play('daichow-12');await g.p.click('.tk-topbar button:last-child').catch(()=>0);await g.wait(700);}
  else if(name==='arrange'){await click('(摆|食材|位置)');await g.wait(900);}
  else if(name==='result'){await play('daichow-13',true);await g.wait(6500);}else if(name==='levelup'){continue;}
  else if(name==='map')await g.show('map',{stage:'daichow'},1300);else if(name==='intro'){await g.show('intro',{level:await g.ev(()=>{const {data}=window.__tk;for(const v of data.STAGE_ORDER)for(const l of data.STAGES[v].levels??[])if(l.id==='daichow-18')return l;return null;})},1200);}
  else{if(name!=='home'&&['shop','recipes','album','pack','venue','court','delivery'].includes(name))await g.show('home',{},500);await g.show(name,name==='venue'?'kopitiam':name==='home'?{}:undefined,1000);}
  if(sub==='pick'){await click('换人|＋|\\+');await g.wait(800);}else if(sub&&/\d/.test(sub)){await g.ev((n)=>document.querySelectorAll('.tk-sheet:not([hidden]) [role=tab],.tk-sheet:not([hidden]) .tk-tab')[n]?.click(),+sub);await g.wait(800);}else if(sub){await click('^'+sub);await g.wait(900);}
  const f=id.replace(':','-');await g.shot(f);res[id]=await measure(id);}catch(e){res[id]='FAILED '+e.message.slice(0,140);}}
 fs.writeFileSync(out+'/sizes-'+part+'.json',JSON.stringify(res,null,0).replace(/\},"/g,'},\n"'));console.log(part,Object.entries(res).map(([k,v])=>k+(typeof v==='string'?' '+v:v?'':' none')).join(', '));await g.end();})();
