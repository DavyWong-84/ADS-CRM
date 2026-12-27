// node firstgear.cjs <root> <hawker-7|hawker-12> <out> [size] [lang]: the first wok / clothes after the level, from the bill on
(async()=>{const [root,lv='hawker-7',out='shots/fg',size='412x725',lang='zh']=process.argv.slice(2);const n=+lv.split('-')[1];
 const s={v:1,pace:2,coins:1200,gems:50,stars:{},seen:{home:true,news:true,trial:true,trialShop:true,trialLife:true},hero:{who:'mei',xp:1800,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};for(const k of ['hawker','kopitiam','skills','hawker1'])s.seen['tut:'+k]=true;for(let i=1;i<n;i++)s.stars['hawker-'+i]=3;
 const g=await require('./lib.cjs')(root,{size,lang,trial:!process.env.LIVE,save:s,out,query:'debug=1&seed=5'});
 await g.ev((l)=>{const {G,data}=window.__tk;for(const d of data.STAGES.hawker.recipes)G.save.seen['dish:'+d]=true;window.__tk.startLevel(l);},lv);
 await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:60000});await g.wait(800);
 await g.ev(()=>{const {G}=window.__tk,sim=G.sim;for(let i=0;i<9000&&sim.state.phase!=='ended';i++){const e=sim.hint();if(e&&i%5===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);}});
 await g.wait(5200);console.log('bill:',await g.showing(),(await g.text('.nt:not([hidden])')||'').replace(/\n/g,' ').slice(0,300));await g.shot('a-bill');
 for(let i=0;i<3;i++){console.log(await g.buttons());await g.press('下一关|继续|好的|收下|知道了|ด่านต่อไป|ต่อ',1800);await g.shot('b'+i);console.log(i,await g.showing());}
 console.log(await g.ev(()=>JSON.stringify(window.__tk.G.save.kit.gear)+JSON.stringify(window.__tk.G.save.kit.pieces)+JSON.stringify(window.__tk.G.save.kit.wear)));
 await g.show('hero',{},900);await g.shot('c-hero');await g.end();process.exit(0);})().catch(e=>{console.log('FAILED',e.message.slice(0,300));process.exit(1);});
