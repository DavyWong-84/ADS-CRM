// every tab of every sheet in the bright look: node tabs.cjs <root> <size> <lang> <tag>
(async()=>{const [root,size='390x844',lang='zh',tag='']=process.argv.slice(2);
 const s={v:1,coins:42800,gems:235,stars:{},seen:{home:true,news:true},hero:{who:'mei',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};for(const k of ['skills','hawker1','kopitiam1','daichow1','hawker-1'])s.seen[k]=true;
 for(const v of ['hawker','kopitiam'])for(let i=1;i<=30;i++)s.stars[`${v}-${i}`]=3;for(let i=1;i<=12;i++)s.stars['daichow-'+i]=2;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save:s,out:'shots/tabs',query:'debug=1&seed=11&show=bright,court,crew,guide'});
 await g.ev(()=>{window.__tk.ui.show('settings');});await g.wait(300);
 for(const name of ['daily','hero','album','draw','pack','staff','pass','gems','friends','myshop']){
  try{await g.ev((n)=>{window.__tk.ui.show('home');window.__tk.ui.show(n,{stageId:'hawker'});},name);}catch(e){console.log(name,e.message.split('\n')[0]);continue;}
  await g.wait(700);const n=await g.ev(()=>{const top=[...document.querySelectorAll('.tk-sheet:not([hidden]),.tk-screen:not([hidden])')].at(-1);window.__tabs=[...top.querySelectorAll('[role="tab"],.tk-tabs button,[class*="tabs"] button')].filter(b=>b.offsetParent);return window.__tabs.map(b=>b.textContent.trim().slice(0,8));});
  console.log(name,JSON.stringify(n));
  for(let i=0;i<Math.max(1,n.length);i++){if(n.length)await g.ev((i)=>{const top=[...document.querySelectorAll('.tk-sheet:not([hidden]),.tk-screen:not([hidden])')].at(-1);[...top.querySelectorAll('[role="tab"],.tk-tabs button,[class*="tabs"] button')].filter(b=>b.offsetParent)[i]?.click();},i);await g.wait(500);await g.shot(`${tag}${name}-${i}`);const o=await g.over();if(o.length)console.log('  ',i,JSON.stringify(o.slice(0,4)));}}
 await g.end();})();
