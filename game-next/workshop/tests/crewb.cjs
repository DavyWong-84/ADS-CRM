// the three staff pages: node crewb.cjs <root> <size> <lang> <tag> [show]
const lib=require('./lib.cjs'),[,,root,size='390x844',lang='zh',tag='',show='bright,guide,crew']=process.argv;
(async()=>{const all=(v,n,s=3)=>Object.fromEntries(Array.from({length:n},(_,i)=>[`${v}-${i+1}`,s]));
 const g=await lib(root,{lang,size,trial:false,out:'shots/crewb',query:'debug=1&seed=7&show='+show,save:{v:1,coins:3860,gems:120,upgrades:{hawker:{}},seen:{trial:true,home:true,'tut:hawker1':true,'opened:hawker':true,'opened:kopitiam':true},hero:{who:'chen',xp:900,spent:{},talent:1},stars:{...all('hawker',30),...all('kopitiam',30),...all('daichow',5)}}});
 const n=`${size}-${lang}`,say=async(k)=>{await g.shot(`${tag}${k}-${n}`);const o=await g.over();const s=await g.ev(()=>{const l=document.querySelector('.tkn-list');return l&&l.scrollHeight>l.clientHeight+2?`list scrolls ${l.scrollHeight-l.clientHeight}`:'';});if(o.length||s)console.log(k,s,o.join(' | '));};
 await g.show('staff',{tab:'team'});await say('team0');await g.show('staff',{tab:'errands'});await say('errands0');await g.show('staff',{tab:'merge'});await say('merge0');
 await g.ev(async()=>{const {G}=window.__tk,s=await import('./src/game/staff.js');G.save.shops??={};const P=['keeper','runner','buyer'];
  for(let f=0;f<12;f++)for(const gr of [0,1,2,2,3])s.recruit(G.save,{grade:gr,perk:P[(f+gr)%3],face:f});
  s.addStock(G.save,'nest',7);s.addStock(G.save,'jokerA',1);const L=G.save.staff.list,id=(f,gr)=>L.find(o=>o.face===f&&o.grade===gr).id;
  for(const v of ['hawker','kopitiam']){G.save.shops[v]&&(G.save.shops[v].lv=v==='hawker'?11:6,G.save.shops[v].at=Date.now()-36e5*3);}
  s.post&&(s.post(G.save,'hawker',id(1,2),11),s.post(G.save,'hawker',id(6,3),11));});
 console.log(JSON.stringify(await g.ev(()=>({shops:window.__tk.G.save.shops,posts:window.__tk.G.save.staff.posts}))).slice(0,300));
 await g.show('staff',{tab:'team'});await say('team');
 await g.show('staff',{tab:'errands'});await say('errands');
 await g.show('staff',{tab:'merge'});await say('merge1');
 for(const i of [2,3,4]){await g.tap(`.tkn-step:nth-child(${i})`,500).catch(e=>console.log(e.message.slice(0,80)));await say('merge'+i);}

 await g.show('staff',{tab:'team'});await g.tap('.tkn-list .tkn-card .tkb-yellow',500);await say('window-seat');await g.tap('.tkm-win__close',400);
 await g.tap('.tkn-head .tkb-yellow',600);await say('best');await g.tap('button.tkn-free',500);await say('window-all');await g.tap('.tkm-win__close',300);
 for(const [v,lv] of [['kopitiam',16],['daichow',11],['restaurant',6]]){await g.ev(([v,lv])=>{const G=window.__tk.G;G.save.stars=Object.fromEntries(Object.values(window.__tk.data.STAGES).flatMap(s=>(s.levels??[]).map(l=>[l.id,3])));G.save.shops[v]={lv,at:Date.now()-72e5};},[v,lv]);await g.show('staff',{tab:'team',post:v});await g.tap('.tkm-win__close',300).catch(()=>{});await g.tap('.tkn-head .tkb-yellow',500).catch(()=>{});await say('team-'+v);}
 await g.show('staff',{tab:'errands'});await g.tap('.tkn-card .tkb-yellow',500);await say('window-errand');await g.tap('.tkm-person',900);
 await g.ev(()=>{window.__tk.G.save.staff.jobs[0].until=Date.now()-1000;});await g.show('staff',{tab:'team'});await g.show('staff',{tab:'errands'});await g.tap('.tkn-card .tkb-yellow',400);await g.tap('.tkm-person',3600);await say('errands2');
 await g.show('staff',{tab:'merge'});await g.tap('.tkn-step:nth-child(3)',400);await g.tap('.tkn-turn.is-right',300).catch(()=>{});await g.tap('.tkn-need.tk-on',300);await g.tap('.tkn-foot .tkb-red',1200);await say('born');await g.tap('.tkn-foot .tkb-red',400);
 await g.tap('.tkn-step:nth-child(1)',300);await g.tap('.tkn-foot .tkb-red',1200);await say('born-c');
 await g.end();
})().catch(e=>{console.error(e);process.exit(1);});
