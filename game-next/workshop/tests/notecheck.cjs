// the notes over the stations: is the paper as wide as its text?
(async()=>{const s={v:1,coins:4200,stars:Object.fromEntries(['hawker','kopitiam','daichow','restaurant'].flatMap(s=>Array.from({length:30},(_,i)=>[s+'-'+(i+1),3]))),upgrades:Object.fromEntries(['hawker','kopitiam','daichow','restaurant'].map(s=>[s,{burner:3,stove:3,station:3}])),seen:{home:true},hero:{who:'chen',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true}};
 for(const k of ['hawker','kopitiam','daichow','restaurant','skills','hawker1','kopitiam1','daichow1','restaurant1'])s.seen['tut:'+k]=true;
 const g=await require('./lib.cjs')('game',{size:'390x844',lang:'zh',trial:false,save:s,out:'shots/kit',query:'debug=1&seed=7&show=bright,court,crew,guide'});
 await g.ev(()=>{const {G,data}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;});
 for(const l of ['daichow-20','restaurant-16','restaurant-25']){await g.ev((l)=>{window.__tk.G.save.layouts[l.split('-')[0]]='rows';window.__tk.startLevel(l);},l);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim);await g.wait(900);
  let seen=0,bad=0,shot=0;for(let i=0;i<60;i++){await g.ev(()=>{const sim=window.__tk.G.sim;for(let k=0;k<6;k++){const e=sim.hint();if(e){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot'&&Math.random()<.4)sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(.15);}});await g.wait(60);
   const r=await g.ev(()=>[...document.querySelectorAll('.tk-ring__inner[data-call="short"] .tk-ring__prompt')].filter(e=>e.offsetParent).map(e=>({w:e.offsetWidth,sw:e.scrollWidth,t:e.textContent})));for(const x of r){seen++;if(x.sw>x.w+1){bad++;console.log(l,JSON.stringify(x));}else if(!shot){shot=1;await g.shot('note-'+l);}}}
  console.log(l,'notes',seen,'too narrow',bad);}
 await g.end();})();
