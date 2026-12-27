// 外卖中心 in the real game: lobby -> run -> bill. node dlvshot.cjs <root> <outdir> <WxH> <lang> <level of the centre> [speed] [shots at s,s,s] [seed]
(async()=>{const [root,out,size='390x844',lang='zh',level='1',speed='6',at='6,20,60,110',seed='']=process.argv.slice(2);let bad=0;const check=(ok,what)=>{console.log((ok?'  ok   ':'  FAIL ')+what);if(!ok)bad++;};
 const DONE=[0,15,60,130,220,340,500,720,1000,1400],lv=+level,save={v:1,coins:4200,gems:35,stars:{},seen:{home:true,delivery:lv>1},hero:{who:'chen',xp:40000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true},since:'2026-12-01',delivery:{tickets:3,day:new Date().toISOString().slice(0,10),done:DONE[lv-1],best:0,cooks:[],riders:[],promo:{},rating:4.6}};
 for(const s of ['hawker','kopitiam'])for(let i=1;i<=30;i++)save.stars[`${s}-${i}`]=2;for(const k of ['hawker','kopitiam','daichow','skills'])save.seen['tut:'+k]=true;
 if(lv>1)save.staff={list:[[0,2],[1,1],[2,1],[8,2],[3,0],[4,0],[6,3]].slice(0,lv>4?7:3).map(([face,grade],i)=>({id:i+1,face,grade,perk:['keeper','runner','buyer'][i%3],attr:'craft'})),next:20,posts:{},jobs:[]};
 const trial=/trialsite$|\/t$/.test(root),g=await require('./lib.cjs')(root,{size,lang,trial,save,out,query:'debug=1&seed=11'+(trial?'':'&show=bright,court,crew,guide,delivery')});const p=g.p;
 await g.ev(()=>window.__tk.ui.show('home'));await g.wait(900);await g.shot(`home-${lang}-${size}`);
 if(seed)await g.ev((s)=>{const r=Math.random;Math.random=()=>{Math.random=r;return s/2147483647;};},+seed);
 await g.show('delivery',undefined,800);await g.shot(`1-lobby-${level}-${lang}-${size}`);console.log('over:',await g.over());
 if(lv>1){await p.locator('.tkc-tab').nth(1).click();await g.wait(300);await p.locator('.dlv-steps').first().locator('button').nth(2).click();await g.wait(300);await g.shot(`2-promo-${level}-${lang}-${size}`);console.log('over:',await g.over());await p.locator('.tkc-tab').first().click();await p.locator('.dlv-seat').first().click();await g.wait(300);await g.shot(`3-choose-${level}-${lang}-${size}`);await p.locator('.tk-notewin__close').click();}
 if(+speed===0){console.log('errors:',g.errs);await g.end();return;}
 await g.ev((k)=>{const now=performance.now.bind(performance),t0=now(),raf=window.requestAnimationFrame.bind(window);performance.now=()=>t0+(now()-t0)*k;window.requestAnimationFrame=(f)=>raf(()=>f(performance.now()));},+speed);
 await p.locator('.dlv-go').click();await g.wait(150);check(await p.locator('.dlv-map').count()===1,'the run is on');
 const left=()=>g.ev(()=>{const m=/(\d+):(\d+)/.exec(document.querySelector('.dlv-time b')?.textContent??'');return m?+m[1]*60+ +m[2]:null;});
 const marks=at.split(',').map(Number).filter(n=>n>0);let small=null;const t0=Date.now();
 while(Date.now()-t0<170000){const s=await left();if(s===null)break;const gone=180-s;
  if(marks.length&&gone>=marks[0]){const m=marks.shift();await g.shot(`5-run-${level}-${String(m).padStart(3,'0')}-${lang}-${size}`);
   small=await g.ev(()=>[...document.querySelectorAll('.dlv-desk button')].map(e=>[e.className.split(' ')[0],Math.round(e.getBoundingClientRect().width),Math.round(e.getBoundingClientRect().height)]).filter(([,w,h])=>w<44||h<44));if(small.length)console.log('small:',JSON.stringify(small));}
  // plays like a person who looks up now and then: takes one order, sends whoever can go
  await g.ev(()=>{const q=s=>document.querySelector(s),busy=document.querySelectorAll('.dlv-bag:not(.is-ready)').length;const o=q('.dlv-offer');if(o&&busy<3)o.click();const r=q('.dlv-rider.is-go');if(r&&(!window.__sent||performance.now()-window.__sent>2500)){window.__sent=performance.now();r.click();}});
  await g.wait(120);}
 await p.waitForSelector('.dlv-receipt',{timeout:60000}).then(()=>check(true,'the bill')).catch(()=>check(false,'the bill'));
 await g.wait(1200);await g.shot(`9-bill-${level}-${lang}-${size}`);console.log('over:',await g.over(),(await g.text('.dlv-in'))?.replace(/\n+/g,' / '));
 console.log(JSON.stringify(await g.ev(()=>window.__tk.G.save.delivery)));
 await p.locator('.tkb-foot .tkb-cream').click();await g.wait(400);check(await p.locator('.dlv-go').count()===1,'back in the lobby');
 check(!g.errs.length,'no errors');await g.end();console.log(bad?'NOT GOOD':'ALL GOOD');
})().catch(e=>{console.error(e);process.exit(1);});
