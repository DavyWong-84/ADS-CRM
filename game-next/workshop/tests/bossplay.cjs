// a level with a big guest in the real page: bossplay.cjs <root> <level> <WxH> <zh|th> <outdir> <glad|gone> [stars before]
(async()=>{const [root,level,size,lang,out,how='glad',before='2']=process.argv.slice(2);
const base=require('fs').existsSync('./saves/full.json')?null:null;
const save={v:1,coins:2223,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'chen',xp:190,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
const N={hawker:40,kopitiam:75,daichow:90,restaurant:90},[v,n]=level.split('-');for(const s of Object.keys(N)){for(let i=1;i<=(s===v?+n-1:N[s]);i++)save.stars[`${s}-${i}`]=+before;if(s===v)break;}
const g=await require('./lib.cjs')(root,{size,lang,save,trial:false,out,query:'debug=1&seed=5'});
await g.ev(()=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;for(const v of data.STAGE_ORDER)for(const l of data.STAGES[v]?.levels??[])s.seen['tut:'+l.id]=true;Object.assign(s.seen,{'tut:skills':true,trayTip:true,holdTip:true});for(const v of data.STAGE_ORDER)for(const u of data.STAGES[v]?.upgrades??[]){(s.upgrades[v]??={})[u.id]=Math.min(1,u.levels.length);}});
const L=await g.ev((l)=>{const {data}=window.__tk;for(const v of data.STAGE_ORDER)for(const x of data.STAGES[v]?.levels??[])if(x.id===l)return x;},level);
await g.ev(()=>window.__tk.ui.show('home',{}));await g.wait(300);await g.show('intro',{level:L},900);await g.shot(level+'-0-card');console.log('card',JSON.stringify(await g.over()));
await g.ev((l)=>window.__tk.startLevel(l),level);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});await g.wait(900);
await g.ev(()=>{const {G}=window.__tk,sim=G.sim;window.__tap=()=>{const e=sim.hint?.();if(!e)return;if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold?.(e.id);};for(let i=0;i<9000&&sim.state.phase!=='ended'&&sim.state.boss?.phase!=='comes';i++){if(i%5===0)window.__tap();sim.update(1/20);}});
const st=()=>g.ev(()=>{const s=window.__tk.G.sim?.state;return s&&{phase:s.phase,boss:s.boss,t:+s.time.toFixed(1),money:+s.money.toFixed(1)};});
await g.wait(450);await g.shot(level+'-1-comes');await g.wait(500);await g.shot(level+'-2-banner');console.log(JSON.stringify(await st()));
await g.wait(1900);await g.shot(level+'-3-here');
const box=await g.ev(()=>{const r=(e)=>{const q=e.getBoundingClientRect();return [Math.round(q.left),Math.round(q.top),Math.round(q.width),Math.round(q.height)];};return {bar:r(document.querySelector('.tk-boss')),cards:[...document.querySelectorAll('.tk-slip.is-boss .tk-slip__paper')].map(r),pic:r(document.querySelector('.fk-boss')),trays:Math.min(...[...document.querySelectorAll('.fk-tray')].map(e=>e.getBoundingClientRect().top)),top:r(document.querySelector('.tk-topbar'))};});console.log(JSON.stringify(box));
{const [x,y,w,h]=box.pic,b=await st();await g.p.mouse.click(x+w/2,Math.max(y+h*0.3,120));await g.wait(200);const c=await st();console.log('greet?',b.boss.left.toFixed(3),'->',c.boss.left.toFixed(3),c.boss.greeted);}
if(how==='glad'){await g.ev(()=>{window.__robot=setInterval(()=>window.__tap(),260);});
 let k=0;for(let i=0;i<220;i++){await g.wait(300);const s=await st();if(!s||s.phase==='ended')break;if(s.boss?.phase==='glad'&&!k){k=1;await g.wait(250);await g.shot(level+'-5-glad');}if(i===6)await g.shot(level+'-4-serving');if(s.boss?.round>1&&!g.rr){g.rr=1;await g.shot(level+'-4b-round');}}
}else{await g.ev(()=>{const s=window.__tk.G.sim.state;s.boss.left=0.2;});await g.wait(350);await g.shot(level+'-4-low');await g.ev(()=>{window.__tk.G.sim.state.boss.left=0.01;});await g.wait(1100);await g.shot(level+'-5-gone');}
await g.p.waitForFunction(()=>document.querySelector('.nx-bill:not([hidden])'),null,{timeout:40000}).catch(()=>console.log('no bill',0));await g.wait(3200);await g.shot(level+'-6-bill');console.log('bill',JSON.stringify(await g.over()),JSON.stringify(await g.ev(()=>({guests:window.__tk.G.save.kit.guests,cards:window.__tk.G.save.kit.cards,runs:window.__tk.G.save.daily.runs}))));
await g.end();})();
