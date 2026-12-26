// 外卖中心: the first run with its hand, pause, a hidden page, shut down early, leaving, no tickets. node dlvwalk.cjs <root> <outdir> <WxH> <lang>
(async()=>{const [root,out,size='390x844',lang='zh']=process.argv.slice(2);let bad=0;const check=(ok,what)=>{console.log((ok?'  ok   ':'  FAIL ')+what);if(!ok)bad++;};
 const save={v:1,coins:4200,gems:35,stars:{},seen:{home:true},hero:{who:'chen',xp:40000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 for(let i=1;i<=30;i++)save.stars[`hawker-${i}`]=2;for(const k of ['hawker','kopitiam','daichow','skills'])save.seen['tut:'+k]=true;
 const trial=/trialsite$|\/t$/.test(root),g=await require('./lib.cjs')(root,{size,lang,trial,save,out,query:'debug=1&seed=11'+(trial?'':'&show=bright,court,crew,guide,delivery')}),{p}=g;
 const time=()=>g.ev(()=>document.querySelector('.dlv-time b')?.textContent),tickets=()=>g.ev(()=>window.__tk.G.save.delivery.tickets);
 await g.ev(()=>window.__tk.ui.show('home'));await g.wait(700);await g.show('delivery',undefined,700);
 check((await p.locator('.tkc-tab').count())===0,'level 1 has no 推广 yet');
 await p.locator('.dlv-go').click();await g.wait(1500);check(await tickets()===2,'one ticket taken');
 const t0=await time();await g.shot(`l1-offer-${lang}-${size}`);await g.wait(1500);check(await time()===t0,'the clock waits');
 await p.locator('.dlv-offer').first().click();await g.wait(700);await g.shot(`l2-cooking-${lang}-${size}`);
 await p.locator('.dlv-rider').first().click();await g.wait(300);await g.shot(`l3-early-${lang}-${size}`);
 await p.waitForSelector('.dlv-rider.is-go',{timeout:40000});await g.wait(500);await g.shot(`l4-ready-${lang}-${size}`);
 await p.locator('.dlv-rider.is-go').first().click();await g.wait(1800);await g.shot(`l5-sent-${lang}-${size}`);check(await time()!==t0,'the clock runs');
 await p.locator('.dlv-top button').first().click();await g.wait(300);const t1=await time();await g.shot(`p1-pause-${lang}-${size}`);await g.wait(1600);check(await time()===t1,'pause holds the clock');
 await p.locator('.dlv-pause button').first().click();await g.wait(1600);check(await time()!==t1,'and lets it go');
 await g.ev(()=>window.__tk.ui.show('home'));await g.wait(500);await g.shot(`p2-left-${lang}-${size}`);console.log('showing',await g.showing());
 await g.show('delivery',undefined,700);console.log('back:',(await g.text('.dlv-in'))?.replace(/\n+/g,' / ').slice(0,120));await g.shot(`p3-back-${lang}-${size}`);
 if(await p.locator('.dlv-go').count()){await p.locator('.dlv-go').click();await g.wait(900);}
 if(await p.locator('.dlv-pause').count()===0)await p.locator('.dlv-top button').first().click();await g.wait(300);
 await p.locator('.dlv-pause button').last().click();await g.wait(1400);check(await p.locator('.dlv-receipt').count()===1,'shut early: the bill');await g.shot(`b1-early-${lang}-${size}`);
 await g.ev(()=>{window.__tk.G.save.delivery.tickets=0;});await g.show('home',undefined,400);await g.show('delivery',undefined,600);await g.shot(`n1-none-${lang}-${size}`);
 console.log('no tickets:',await g.ev(()=>{const b=document.querySelector('.dlv-go');return b&&[b.disabled,b.className,b.innerText];}));
 await p.locator('.dlv-go').click({force:true}).catch(()=>{});await g.wait(500);check(await p.locator('.dlv-map').count()===0,'no run without a ticket');await g.shot(`n2-none-${lang}-${size}`);
 check(!g.errs.length,'no errors');await g.end();console.log(bad?'NOT GOOD':'ALL GOOD');
})().catch(e=>{console.error(e);process.exit(1);});
