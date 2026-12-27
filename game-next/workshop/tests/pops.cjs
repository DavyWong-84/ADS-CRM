// the pop-ups in the bright look: node pops.cjs <root> <outdir> <WxH> <lang>
(async()=>{const [root,out,size='390x844',lang='zh']=process.argv.slice(2);
 const day=new Date().toISOString().slice(0,10);
 const save={v:1,coins:428000,gems:235,stars:{},seen:{home:true,news:true,delivery:true},hero:{who:'chen',xp:9000,spent:{},talent:2},settings:{sfx:false,music:false,hints:true},stock:{nest:9}};
 for(const s of ['hawker','kopitiam'])for(let i=1;i<=30;i++)save.stars[`${s}-${i}`]=(i%4?3:2);for(let i=1;i<=12;i++)save.stars['daichow-'+i]=2;for(const k of ['hawker','kopitiam','daichow','skills','hawker1','kopitiam1','daichow1','hawker-1'])save.seen['tut:'+k]=true;
 save.staff={next:40,posts:{},jobs:[],list:[4,4,4,1,2,5,6].map((face,i)=>({id:i+1,grade:3,perk:'keeper',face,attr:'charm'})).concat(Array.from({length:12},(_,i)=>({id:i+10,grade:0,perk:'runner',face:i,attr:'craft'})))};
 const g=await require('./lib.cjs')(root,{size,lang,trial:/trialsite$|\/t$/.test(root),save,out,query:'debug=1&seed=11&show=bright,court,crew,guide,delivery'}),{p}=g;let n=0;
 const step=async(name,f)=>{try{await f();}catch(e){console.log('  STEP',name,String(e.message).split('\n')[0]);}};
 const pic=(name)=>g.shot(`${String(++n).padStart(2,'0')}-${name}-${lang}-${size}`);
 await g.ev(()=>window.__tk.ui.show('home'));await g.wait(900);
 await step('gift',async()=>{await g.show('daily',{tab:'gift'},700);await p.locator('.tkd-claim').first().click({timeout:3000});await g.wait(2600);await pic('gift');await p.locator('.tkd-reveal').click();await g.wait(700);await p.locator('.tkd-reveal').click({timeout:800}).catch(()=>{});});
 for(const [k,name] of [[0,'bag'],[1,'staff'],[2,'material']])await step(name,async()=>{await g.show('home',undefined,300);await g.show('draw',undefined,700);const row=p.locator('.tkd3-kind').nth(k);await row.locator('.tkd3-kind__go button').last().click({timeout:3000});await g.wait(5200);await pic('draw-'+name);const back=p.locator('.tkd3-back');if(await back.count())await back.click();await g.wait(300);});
 await step('one',async()=>{const row=p.locator('.tkd3-kind').nth(1);await row.locator('.tkd3-kind__go button').first().click({timeout:3000});await g.wait(4200);await pic('draw-one');await p.locator('.tkd3-back').click();});
 await step('odds',async()=>{await g.wait(300);await p.locator('.tkd3-info').nth(1).click({timeout:3000});await g.wait(500);await pic('odds');});
 await step('rise',async()=>{await g.show('home',undefined,300);await g.show('staff',{tab:'merge'},700);await p.locator('.tkm-step:nth-child(4) .tkm-step__go').click({timeout:3000});await g.wait(500);await pic('rise');await p.locator('.tkm-rise__go .tk-btn, .tkm-rise__go button').first().click({timeout:3000});await g.wait(1500);await pic('born');});
 for(const [name,q] of [['mail'],['stamina'],['gems'],['giftcode'],['pass'],['pack'],['settings'],['news']])await step(name,async()=>{await g.show('home',undefined,250);await g.show(name,q,700);await pic(name);});
 console.log('over at the end',await g.over());await g.end();})();
