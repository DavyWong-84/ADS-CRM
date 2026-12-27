// node dishone.cjs <root> <out> <size> <lang> <index>
const L=require('./lib.cjs'),fs=require('fs');(async()=>{const [root,out,size,lang,i]=process.argv.slice(2);
const save=JSON.parse(fs.readFileSync(`${__dirname}/../tmpg/vip.json`));const g=await L(root,{size,out,save,lang});await g.show('delivery',{},1200);await g.shot('lobby');
await g.ev(()=>document.querySelectorAll('.gd-menu button')[0].click());await g.wait(600);await g.ev(k=>document.querySelectorAll('.gd-shelf button')[k]?.click(),+i);await g.wait(400);await g.shot('dish'+i);
console.log(await g.ev(()=>{const w=document.querySelector('.gd-window .nt-in-win')??document.querySelector('.nt-in-win');return [...w.children].map(e=>e.className+' '+Math.round(e.getBoundingClientRect().height)).join(' | ');}));await g.end();})();
