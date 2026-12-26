// node flatpages.cjs <root> <what> <out> [size] [lang] : the tutorial, the arranging board, the pause over the picture kitchen
(async()=>{const [root,what,out,size='390x844',lang='zh']=process.argv.slice(2);
 const save={v:1,coins:420,stars:what==='tut'?{}:Object.fromEntries(Array.from({length:30},(_,i)=>['hawker-'+(i+1),3])),upgrades:{hawker:{wok:1}},seen:{home:true},hero:{who:'chen',xp:400,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 if(what!=='tut')for(const k of ['hawker1','skills'])save.seen['tut:'+k]=true; if(what==='tut')save.upgrades={};
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save,out:'shots/flat',scale:1.5,query:'debug=1&seed=7&show=bright'});
 const play=(secs,every=14)=>g.ev(([secs,every])=>{const {G}=window.__tk,sim=G.sim;let t=0,n=0;while(t<secs){const e=sim.hint();n++;if(e&&n%every===0){if(e.kind==='ingredient')sim.tapIngredient(e.id);else if(e.kind==='slot')sim.tapSlot(e.id);else if(e.kind==='hold')sim.tapHold(e.id);}sim.update(0.05);t+=0.05;}},[secs,every]);
 if(what==='tut'){ await g.ev(()=>window.__tk.startLevel('hawker-1'));await g.wait(2500);
  for(let i=0;i<8;i++){await g.shot(out+'-'+i);const s=await g.ev(()=>{const t=window.__tk.G.tutorial;return t&&t.current?JSON.stringify({target:t.current.target,until:t.current.until}):null;});console.log(i,s);if(!s){await g.wait(1200);continue;}
   const c=JSON.parse(s);if(c.until==='tap'){await g.p.mouse.click(195,600);await g.wait(900);}else{const a=await g.ev(k=>{const st=window.__tk.stage?.anchor?.(k);return st||null;},c.target);console.log(JSON.stringify(a));if(a&&a.visible){await g.p.mouse.click(a.x,a.y);}await g.wait(1300);}}
 } else { await g.ev(()=>window.__tk.startLevel('hawker-12'));await g.wait(1200);await play(16);await g.wait(900);
  if(what==='arrange'){await g.ev(()=>window.__tk.G);await g.p.click('.tk-topbar .tk-iconbtn, .tk-topbar button');await g.wait(600);await g.shot(out+'-pause');const b=await g.p.$('text=/摆食材|จัดถาด/');if(b){await b.click();await g.wait(900);await g.shot(out+'-arr');}}
  else await g.shot(out);}
 console.log((await g.over()).join(' | '));await g.end();})();
