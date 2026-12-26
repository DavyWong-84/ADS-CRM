// node still.cjs <root> <level> <out> [show=bright] [WxH] : a kitchen in full work, one picture
(async()=>{const [root,level,out,show='',size='390x844',secs='14',more='{}']=process.argv.slice(2);
 const save={v:1,coins:420,stars:Object.fromEntries(['hawker','kopitiam','daichow','restaurant'].flatMap(s=>Array.from({length:30},(_,i)=>[s+'-'+(i+1),3]))),upgrades:{hawker:{}},seen:{home:true},hero:{who:'chen',xp:400,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 Object.assign(save,JSON.parse(more));
 for(const k of ['hawker1','kopitiam1','daichow1','restaurant1','skills'])save.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')(root,{size,trial:false,save,out:'shots/still',scale:2,query:'debug=1&seed=7'+(show?'&show='+show:'')});
 await g.ev(l=>{window.__tk.startLevel(l);},level);await g.wait(1200);
 await g.ev(secs=>{const {G}=window.__tk,sim=G.sim;let t=0,n=0;while(t<secs){const e=sim.hint();n++;if(e&&n%14===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);t+=0.05;}},Number(secs));
 await g.wait(2600);await g.shot(out);await g.end();})();
