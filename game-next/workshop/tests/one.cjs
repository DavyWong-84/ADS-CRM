(async()=>{const [root,size,lang,tag]=process.argv.slice(2);
 const s={v:1,coins:42800,gems:235,stars:{},seen:{home:true,news:true},hero:{who:'mei',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};for(const k of ['skills','hawker1','kopitiam1','daichow1','hawker-1'])s.seen[k]=true;
 for(const v of ['hawker','kopitiam'])for(let i=1;i<=30;i++)s.stars[`${v}-${i}`]=3;for(let i=1;i<=12;i++)s.stars['daichow-'+i]=2;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save:s,out:'shots/tabs',query:'debug=1&seed=11&show=bright,court,crew,guide'});
 await g.ev(()=>window.__tk.ui.show('myshop',{stageId:'hawker'}));await g.wait(2500);await g.shot(tag+'myshop');
 await g.ev(()=>{window.__tk.ui.show('home');window.__tk.ui.show('album');});await g.wait(300);await g.ev(()=>[...document.querySelectorAll('.tk-sheet:not([hidden]) [class*="tabs"] button')].filter(b=>b.offsetParent)[1].click());await g.wait(2500);await g.shot(tag+'food');console.log(await g.ev(()=>[...document.querySelectorAll('.tk-sheet:not([hidden]) img')].filter(i=>!i.naturalWidth).length),'pictures missing');
 await g.end();})();
