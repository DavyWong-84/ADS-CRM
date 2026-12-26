// node kit.cjs <root> <size> <lang> <tag> level[:layout][:secs] … ("court" = the food court) : kitchens at work, one picture each
(async()=>{const [root,size,lang,tag,...list]=process.argv.slice(2);
 const save={v:1,coins:4200,stars:Object.fromEntries(['hawker','kopitiam','daichow','restaurant'].flatMap(s=>Array.from({length:30},(_,i)=>[s+'-'+(i+1),3]))),upgrades:Object.fromEntries(['hawker','kopitiam','daichow','restaurant'].map(s=>[s,{burner:3,stove:3,station:3}])),seen:{home:true},hero:{who:'chen',xp:40000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(const k of ['hawker','kopitiam','daichow','restaurant','skills','hawker1','kopitiam1','daichow1','restaurant1'])save.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save,out:'shots/kit',query:'debug=1&seed=7&show=bright,court,crew,guide'});
 await g.ev(()=>{const {G,data}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;});
 for(const one of list){const [level,layout='rows',secs='13']=one.split(':');
  await g.ev(([l,layout])=>{const {G,ui,data}=window.__tk;for(const s of [...data.STAGE_ORDER,'foodcourt'])G.save.layouts[s]=layout;if(l!=='court')window.__tk.startLevel(l);else{ui.show('home');ui.show('court');}},[level,layout]);
  if(level==='court'){await g.wait(600);await g.p.click('.tkc-go');}
  await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(900);
  await g.ev(secs=>{const {G}=window.__tk,sim=G.sim;let t=0,n=0;while(t<secs){const e=sim.hint();n++;if(e&&n%9===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);t+=0.05;}},Number(secs));
  await g.wait(1500);await g.shot(`${tag}-${level}-${layout}`);const err=await g.ev(()=>window.__tk.stage.flat?'flat':'3d');console.log(one,err);
 }
 await g.end();})();
