// the level page as a street: node streetshot.cjs <root> <size> <lang> <tag> [cases,comma]
(async()=>{const [root,size='390x844',lang='zh',tag='',only='']=process.argv.slice(2);
 const mk=(done,who='chen')=>{const s={v:1,coins:42800,gems:235,stars:{},seen:{home:true,news:true},hero:{who,xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};
  for(const k of ['skills','hawker1','kopitiam1','daichow1','hawker-1'])s.seen[k]=true;let left=done;for(const v of ['hawker','kopitiam','daichow','restaurant'])for(let i=1;i<=30&&left>0;i++,left--)s.stars[`${v}-${i}`]=(i%4?3:2);return s;};
 const cases={start:[0,'hawker','chen'],early:[4,'hawker','lin'],mid:[13,'hawker','mei'],hard:[8,'hawker','hui'],end:[29,'hawker','hui'],full:[30,'hawker','chen'],kopi:[36,'kopitiam','lin'],dai:[69,'daichow','mei'],rest:[104,'restaurant','hui'],shut:[4,'daichow','chen']};
 for(const [n,[done,stageId,who]] of Object.entries(cases)){if(only&&!only.split(',').includes(n))continue;
  const g=await require('./lib.cjs')(root,{size,lang,trial:false,save:mk(done,who),out:'shots/street',query:'debug=1&seed=11&show=bright,court,crew,guide'});
  await g.ev((stageId)=>window.__tk.ui.show('map',{stageId}),stageId);await g.wait(+process.env.LAST||1300);await g.shot(tag+n);console.log(n,await g.showing(),JSON.stringify((await g.over()).slice(0,5)));
  await g.end();}})();
