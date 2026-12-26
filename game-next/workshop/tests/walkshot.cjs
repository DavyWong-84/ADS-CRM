(async()=>{const [root,size='390x844']=process.argv.slice(2);
 const s={v:1,coins:42800,gems:235,stars:{},seen:{home:true,news:true},hero:{who:'mei',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};for(const k of ['skills','hawker1','kopitiam1','daichow1','hawker-1'])s.seen[k]=true;
 for(let i=1;i<=5;i++)s.stars['hawker-'+i]=3;
 const g=await require('./lib.cjs')(root,{size,lang:'zh',trial:false,save:s,out:'shots/street',query:'debug=1&seed=11&show=bright,court,crew,guide'});
 await g.ev(()=>{window.__then=0;window.__tk.ui.show('map',{stageId:'hawker',walk:5,then:()=>{window.__then=performance.now();window.__tk.ui.show('intro',{level:window.__tk.data.STAGES.hawker.levels[5]});}});});
 for(let i=0;i<4;i++){await g.shot('w'+i);await g.wait(150);} await g.wait(1500);console.log('after:',await g.showing(),await g.ev(()=>window.__then>0));
 // a tap during the walk finishes it at once and must not press what lies under the finger
 await g.ev(()=>{window.__then=0;window.__tk.ui.show('map',{stageId:'hawker',walk:5,then:()=>{window.__then++;}});});await g.wait(420);await g.p.touchscreen.tap(195,420);await g.wait(120);console.log('tapped:',await g.showing(),await g.ev(()=>document.querySelector('.tkr-page').classList.contains('is-walking')));await g.wait(700);console.log('then:',await g.ev(()=>window.__then));
 // leaving in the middle of it
 await g.ev(()=>{window.__then=0;window.__tk.ui.show('map',{stageId:'hawker',walk:5,then:()=>{window.__then++;}});});await g.wait(300);await g.ev(()=>window.__tk.ui.show('home'));await g.wait(2200);console.log('left:',await g.showing(),await g.ev(()=>window.__then));
 // every button of the page
 for(const [sel,n] of [['.tkr-tools button:nth-child(1)','journey'],['.tkr-tools button:nth-child(2)','myshop'],['.tkr-tools button:nth-child(3)','recipes'],['.tkr-tools button:last-child','shop'],['.tkr-shop','intro'],['.tkr-foot .tkh-go','intro'],['.tkr-stop.is-done','intro'],['.tkr-gift.is-got','prize'],['.tkr-stop.is-ahead','toast'],['.tkb-bar button','home']]){
  await g.ev(()=>window.__tk.ui.show('map',{stageId:'hawker'}));await g.wait(500);let r='';try{await g.p.click(sel,{timeout:2500,...(sel==='.tkr-shop'?{position:{x:80,y:150}}:{})});await g.wait(500);r=await g.showing();if(n==='toast')r+=' | '+await g.ev(()=>document.querySelector('.tk-toasts,.tk-toast')?.innerText);}catch(e){r='FAILED '+e.message.split('\n').filter(l=>/intercept|visible|stable/.test(l)).slice(0,3).join(' | ');}console.log(n.padEnd(8),r);}
 await g.end();})();
