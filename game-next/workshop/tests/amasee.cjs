// 阿嬷: amasee.cjs <root> <WxH> <zh|th> <outdir>: her shadow and her window with three pages, the page on a big guest's card, she herself, the switch, the kitchen (with every ingredient from behind), the bill with the tenth page
(async()=>{const [root,size,lang,out]=process.argv.slice(2);
const save={v:1,coins:22230,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'mei',xp:9000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true},kit:{guests:{'hawker-10':80,'hawker-25':70,'hawker-40':90}}};
for(const [v,n] of [['hawker',40],['kopitiam',75],['daichow',90],['restaurant',29]])for(let i=1;i<=n;i++)save.stars[`${v}-${i}`]=2;
const g=await require('./lib.cjs')(root,{size,lang,save,trial:false,out,query:'debug=1&seed=5'});
await g.ev(()=>{const {G,data}=window.__tk,s=G.save;for(const v of data.STAGE_ORDER)for(const d of data.STAGES[v]?.recipes??[])s.seen['dish:'+d]=true;for(const v of data.STAGE_ORDER)for(const l of data.STAGES[v]?.levels??[])s.seen['tut:'+l.id]=true;Object.assign(s.seen,{'tut:skills':true,trayTip:true,holdTip:true});let id=1;for(const [grade,face] of [[4,1],[3,2],[2,4],[2,9],[1,6],[1,8],[0,0],[0,3],[0,5]])s.staff.list.push({id:id++,grade,face,perk:'keeper',attr:'charm'});});
const L=(id)=>g.ev((l)=>{const {data}=window.__tk;for(const v of data.STAGE_ORDER)for(const x of data.STAGES[v]?.levels??[])if(x.id===l)return x;},id), over=async(name)=>console.log(name,JSON.stringify(await g.over()));
await g.ev(()=>window.__tk.ui.show('home',{}));await g.wait(300);
await g.show('staff',{},700);await g.shot('1-shadow');await over('shadow');await g.show('staff',{ama:true},700);await g.shot('2-shadow-window');await over('window');
await g.show('intro',{level:await L('kopitiam-20')},900);await g.shot('3-boss-card');await over('boss card');
await g.ev(()=>{const s=window.__tk.G.save;for(const l of ['kopitiam-20','kopitiam-45','kopitiam-75','daichow-30','daichow-60','daichow-90'])s.kit.guests[l]=60;});
await g.show('intro',{level:await L('restaurant-30')},900);await g.shot('4-tenth-card');
await g.ev(()=>{const s=window.__tk.G.save;s.seen.amaCome=true;});await g.show('staff',{},700);await g.shot('5-staff');await over('staff');await g.show('staff',{ama:true},700);await g.shot('6-window');
await g.show('intro',{level:await L('hawker-28')},900);await g.shot('7-card-off');await g.p.click('.nl-ama');await g.wait(700);await g.shot('8-card-on');await over('card');
await g.ev(()=>window.__tk.startLevel('hawker-28'));await g.p.waitForFunction(()=>window.__tk.G.mode==='play'&&window.__tk.G.sim,null,{timeout:30000});await g.wait(1200);
console.log('kitchen',JSON.stringify(await g.ev(async()=>{const {G,data}=window.__tk,sim=G.sim;const s=sim.state;for(let i=0;i<900&&!s.customers.some(c=>c?.state==='waiting');i++)sim.update(1/20);const c=s.customers.find(c=>c?.state==='waiting'),steps=[...data.RECIPES[c.items[0].recipe].steps].reverse();const got=steps.slice(0,2).map(id=>[id,sim.tapIngredient(id).ok]);return {anyOrder:s.anyOrder,recipe:c.items[0].recipe,got,hint:sim.hint()};})));
await g.wait(900);await g.shot('9-kitchen');await over('kitchen');
await g.end();process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
