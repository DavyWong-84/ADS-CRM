// what the kitchen says while somebody cooks: hintsee.cjs <root> <level> <WxH> <zh|th> <outdir> [boss 1/0] [sheets a,b]
(async()=>{const [root,level,size,lang,out,boss='1',sheets='']=process.argv.slice(2);
const save={v:1,coins:2223,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'chen',xp:190,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
if(sheets)save.sheets=sheets.split(',');
const N={hawker:40,kopitiam:75,daichow:90,restaurant:90},[v,n]=level.split('-');for(const s of Object.keys(N)){for(let i=1;i<=(s===v?+n-1:N[s]);i++)save.stars[`${s}-${i}`]=2;if(s===v)break;}
const g=await require('./lib.cjs')(root,{size,lang,save,trial:false,out,query:'debug=1&seed=5'});
await g.ev((woks)=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;for(const v of data.STAGE_ORDER)for(const l of data.STAGES[v]?.levels??[]){s.seen['tut:'+l.id]=s.seen['tut:'+l.tutorial]=true;for(const m of l.mods)s.seen['mod:'+m]=true;}s.seen['tut:skills']=true;if(woks)for(const v of Object.keys(data.UPGRADES)){s.upgrades[v]??={};s.upgrades[v].wok=woks;}window.__tk.ui.setSave(s);},+(process.env.WOKS??1));
await g.ev((l)=>window.__tk.startLevel(l),level);await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});await g.wait(700);
await g.ev(()=>{const {G}=window.__tk,sim=G.sim;sim.state.flags.noPatience=true;window.__step=()=>{const e=sim.hint?.();if(!e)return '';if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);return e.kind+':'+e.id;};});
if(boss==='1')await g.ev(()=>{const sim=window.__tk.G.sim;for(let i=0;i<30000&&sim.state.boss?.phase!=='comes';i++){if(i%6===0)window.__step();sim.update(1/30);}});
else await g.ev(()=>{const sim=window.__tk.G.sim;for(let i=0;i<900&&sim.state.customers.filter(c=>c?.state==='waiting').length<3;i++)sim.update(1/30);});
await g.wait(boss==='1'?3300:600);await g.shot(level+'-a');
const say=async(k)=>console.log(k,JSON.stringify(await g.ev(()=>({focus:document.querySelectorAll('.is-focus').length,modes:[...document.querySelectorAll('[data-mode]')].map(e=>e.dataset.mode),slots:window.__tk.G.sim.state.slots.map(s=>s.state+':'+s.contents)}))));await say('a');
let k=0;for(const [name,steps] of [['b',2],['c',5],['d',9]]){for(;k<steps;k++){await g.ev(()=>window.__step());await g.wait(260);}await g.wait(250);await g.shot(level+'-'+name);await say(name);}
await g.end();})().catch(e=>{console.log('FAILED',e.message.slice(0,500));process.exit(1);});
