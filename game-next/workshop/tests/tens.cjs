// node tens.cjs <root> <out> <size> <lang>: every row of the draw page once with its own button; what is taken and what comes in
const L=require('./lib.cjs');(async()=>{const [root,out,size='412x725',lang='zh']=process.argv.slice(2);const save=JSON.parse(require('fs').readFileSync(`${__dirname}/../tmpg/vip.json`));save.seen={...save.seen,trial:true,trialShop:true,trialLife:true};
const g=await L(root,{size,out,save,lang});const st=()=>g.ev(()=>{const s=window.__tk.G.save;return JSON.stringify({coins:s.coins,gems:s.gems,staff:s.staff.list.length,...s.stock,shards:s.kit?.skillShards??s.skillShards??0});});
await g.ev(()=>Object.assign(window.__tk.G.save.stock,{bagTicket:12,shardTicket:12,hire:12,hireTop:12}));
await g.show('draw',{},900);await g.shot('n0');console.log(await st());
for(let i=0;i<4;i++){await g.show('draw',{},600);await g.ev(k=>{const r=document.querySelectorAll('.nd-row')[k];const b=[...r.querySelectorAll('button')].filter(e=>/10/.test(e.textContent)).pop();b.click();},i);await g.wait(2500);await g.shot('n'+(i+1));console.log(i,await st());await g.ev(()=>[...document.querySelectorAll('.nd-after .nt-btn, .nd-stage button, .nt-back')].filter(e=>e.getBoundingClientRect().width).at(0)?.click());await g.wait(500);await g.ev(()=>window.__tk.ui.closeSheet?.());}
await g.end();process.exit(0);})().catch(e=>{console.log('FAILED',e.message);process.exit(1);});
