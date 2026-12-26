// passes a level through the simulation and presses 下一关: bill -> (reward) -> the stall rolls on -> card of the next level
(async()=>{const [root,lv='hawker-6',size='390x844',lang='zh']=process.argv.slice(2);const [v,n]=lv.split('-');
 const s={v:1,coins:1200,gems:50,stars:{},seen:{home:true,news:true,trial:true},hero:{who:'mei',xp:1800,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};for(const k of ['hawker','kopitiam','daichow','restaurant','skills','hawker1','kopitiam1','daichow1','restaurant1'])s.seen['tut:'+k]=true;
 const order=['hawker','kopitiam','daichow','restaurant'];for(const x of order){for(let i=1;i<=30;i++)if(order.indexOf(x)<order.indexOf(v)||(x===v&&i<+n))s.stars[x+'-'+i]=3;}
 const g=await require('./lib.cjs')(root,{size,lang,trial:true,save:s,out:'shots/next',query:'debug=1&seed=5'});
 await g.ev((l)=>{const {G,data}=window.__tk;for(const s of data.STAGE_ORDER)for(const d of data.STAGES[s]?.recipes??[])G.save.seen['dish:'+d]=true;window.__tk.startLevel(l);},lv);
 await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(800);
 await g.ev(()=>{const {G}=window.__tk,sim=G.sim;for(let i=0;i<9000&&sim.state.phase!=='ended';i++){const e=sim.hint();if(e&&i%5===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);}});
 await g.wait(5200);console.log('bill:',await g.showing());await g.shot('0-bill');
 for(let k=1;k<6;k++){const on=await g.showing();if(/tkr-page|tk-intro/.test(on))break;const b=await g.p.$('.tk-screen:not([hidden]) .tkb-red, .tk-overlay:not([hidden]) .tk-btn--big');const b2=b??await g.p.$('.tk-screen:not([hidden]) .tk-btn--big');if(!b2){console.log('no button on',on);break;}console.log('press',(await b2.innerText()).replace(/\n/g,' '),'on',on);await b2.click({force:true});await g.wait(500);await g.shot(k+'-after');}
 for(let k=0;k<8;k++){console.log(k,await g.showing());await g.shot('w'+k);await g.wait(300);if(/tk-intro/.test(await g.showing()))break;}
 await g.wait(700);console.log('end:',await g.showing(),await g.ev(()=>document.querySelector('.tk-intro:not([hidden])')?.innerText.slice(0,40).replace(/\n/g,' ')));await g.shot('z');await g.end();})();
