// node tick.cjs <root> <out dir> [size] [lang] [save]: pages changed by tickets, eighty skill levels and found materials
const open=require('./lib.cjs'),fs=require('fs');(async()=>{const [root,out,size='412x725',lang='zh',file='vip.json']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const save=JSON.parse(fs.readFileSync(`${__dirname}/../tmpg/${file}`));save.seen={...save.seen,trial:true,trialShop:true,trialLife:true};save.settings={...save.settings,lang,skipDraw:true};save.gems=5000;save.pace=2;
save.stock={...save.stock,hire:12,hireTop:3,shardTicket:14,bagTicket:7,brick:3};save.kit.skillLv={freeze:44,boost:21,tea:7,double:63,helper:80};save.kit.shards={freeze:60,boost:2000,tea:1};save.kit.gear={wok:4,outfit:12};save.kit.pieces={wok:3,outfit:4};
const g=await open(root,{size,out,save,lang,scale:+(process.env.DPR||1)});const click=(sel,n=0)=>g.ev(([s,i])=>{const b=document.querySelectorAll(s)[i];if(b)b.click();return !!b;},[sel,n]);
const wide=async(n)=>console.log(n,JSON.stringify(await g.ev(()=>[...document.querySelectorAll('.nt *')].filter(e=>e.offsetParent&&e.children.length===0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.className+':'+e.textContent.slice(0,30)).slice(0,8))));
await g.show('draw',{},700);await g.shot('t1-draw');await wide('draw');
for(const k of ['skill','bag']){console.log(k,await click(`[data-kind="${k}"] .nt-btn`,k==='skill'?1:0));await g.wait(900);await g.shot('t2-'+k);await click('.nd-show .nt-back');await g.wait(500);}
await g.show('hero',{},600);await g.shot('t3-hero');await wide('hero');
for(const [i,n] of [[0,'freeze'],[1,'boost'],[4,'helper']]){await click('.np-skill',i);await g.wait(400);await g.shot('t4-'+n);await wide(n);await g.ev(()=>document.querySelector('.nt-win .nt-back,.nt-over .nt-back,.nt-x')?.click());await g.wait(250);await g.show('hero',{},400);}
await g.show('hero',{slot:'wok'},500);await g.shot('t5-wok');await g.show('hero',{tab:'bag'},500);await g.shot('t6-bag');await wide('bag');
await g.show('daily',{},500);await g.shot('t7-daily');await wide('daily');
await g.end();})();
