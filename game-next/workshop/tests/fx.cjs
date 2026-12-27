// skills, red packets, level-up, raising staff in the bright look: node fx.cjs <root> <outdir> <WxH> <lang>
(async()=>{const [root,out,size='390x844',lang='zh']=process.argv.slice(2);
 const order=['hawker','kopitiam','daichow','restaurant'];
 const save={v:1,coins:42800,gems:235,stars:Object.fromEntries(order.flatMap(s=>Array.from({length:30},(_,i)=>[s+'-'+(i+1),3]))),upgrades:Object.fromEntries(order.map(s=>[s,{burner:3,stove:3,station:3}])),seen:{home:true,news:true,delivery:true},hero:{who:'mei',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true},stock:{nest:9},pass:{month:'2030-01-01'}};
 for(const k of [...order,'skills','hawker1','kopitiam1','daichow1','restaurant1'])save.seen['tut:'+k]=true;
 save.staff={next:40,posts:{},jobs:[],list:[4,4,4,1,2,5,6].map((face,i)=>({id:i+1,grade:3,perk:'keeper',face,attr:'charm'})).concat(Array.from({length:12},(_,i)=>({id:i+10,grade:0,perk:'runner',face:i,attr:'craft'})))};
 const g=await require('./lib.cjs')(root,{size,lang,trial:/trialsite$|\/t$/.test(root),save,out,query:'debug=1&seed=7&show=bright,court,crew,guide,delivery'}),{p}=g;
 const step=async(name,f)=>{try{await f();}catch(e){console.log('  STEP',name,String(e.message).split('\n')[0]);}};const pic=(n)=>g.shot(`${n}-${lang}-${size}`);
 await g.ev(()=>{const {G,data}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;const sk=G.save.skills;console.log(JSON.stringify(sk));});
 await step('rise',async()=>{await g.ev(()=>window.__tk.ui.show('home'));await g.wait(300);await g.show('staff',{tab:'merge'},700);await p.locator('.tkn-step').last().click({timeout:3000});await g.wait(500);await pic('r1-rise');console.log(await g.ev(()=>[...document.querySelectorAll('.tkn-foot button')].map(b=>b.innerText+'/'+b.disabled).join(' | ')));await p.locator('.tkn-foot button').last().click({timeout:3000});await g.wait(1800);await pic('r2-born');});
 for(const [lv,packs] of [['kopitiam-9',1],['daichow-9',1],['restaurant-9',1]])await step(lv,async()=>{
  await g.ev((l)=>{const {G,ui}=window.__tk;ui.show('home');for(const s of Object.values(G.save.skills??{}))if(s&&typeof s==='object'){s.lv=5;}window.__tk.startLevel(l);},lv);
  await p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(900);
  const got=await g.ev(()=>{const {G}=window.__tk,sim=G.sim;let t=0,n=0;while(t<75&&!sim.state.packets.length){const e=sim.hint();n++;if(e&&n%7===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);t+=0.05;}return [t.toFixed(0),sim.state.packets.length,[...document.querySelectorAll('.tks-skill')].map(e=>e.dataset.skill+(e.disabled?'-off':''))];});
  await g.wait(300);console.log(lv,JSON.stringify(got));await pic(`p-${lv}`);
  const packet=p.locator('.tks-packet').first();if(await packet.count()){await packet.click({timeout:1500,force:true}).catch(()=>{});await g.wait(250);await pic(`q-${lv}`);}
  for(const id of got[2]){const b=p.locator(`.tks-skill[data-skill="${id.replace('-off','')}"]`);await b.click({timeout:1500,force:true}).catch((e)=>console.log('no',id));await g.wait(450);await pic(`s-${lv}-${id}`);}
 });
 await g.end();
 // level-up: a young 头家 passes a level
 const young={v:1,coins:50,stars:{'hawker-1':3},seen:{home:true,news:true},hero:{who:'mei',xp:30,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};for(const k of [...order,'skills','hawker1'])young.seen['tut:'+k]=true;
 const y=await require('./lib.cjs')(root,{size,lang,trial:/trialsite$|\/t$/.test(root),save:young,out,query:'debug=1&seed=5&show=bright,court,crew,guide,delivery'});
 await y.ev(()=>{const {G,data}=window.__tk;for(const d of data.STAGES.hawker.recipes)G.save.seen['dish:'+d]=true;window.__tk.startLevel('hawker-2');});await y.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await y.wait(700);
 await y.ev(()=>{const {G}=window.__tk,sim=G.sim;for(let i=0;i<9000&&sim.state.phase!=='ended';i++){const e=sim.hint();if(e&&i%5===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);}});
 let seen=false;for(let i=0;i<40&&!seen;i++){seen=await y.ev(()=>{const e=document.querySelector('.tk-levelup');return !!e&&!e.hidden;});if(!seen)await y.wait(200);}console.log('level-up shown:',seen);await y.wait(700);await y.shot(`u1-levelup-${lang}-${size}`);await y.wait(3500);await y.shot(`u2-bill-${lang}-${size}`);await y.end();
})();
