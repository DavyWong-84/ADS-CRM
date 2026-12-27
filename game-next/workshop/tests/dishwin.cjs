// node dishwin.cjs <root> <out> <size> <lang>: does the dish window fit for every dish
const L=require('./lib.cjs'),fs=require('fs');(async()=>{const [root,out,size,lang]=process.argv.slice(2);
const save=JSON.parse(fs.readFileSync(`${__dirname}/../tmpg/vip.json`));const g=await L(root,{size,out,save,lang});await g.show('delivery',{},1200);
await g.ev(()=>document.querySelectorAll('.gd-menu button')[0].click());await g.wait(600);
const n=await g.ev(()=>document.querySelectorAll('.gd-shelf button').length);const say=[];
for(let i=0;i<n;i++){await g.ev(k=>document.querySelectorAll('.gd-shelf button')[k]?.click(),i);await g.wait(200);say.push(await g.ev(()=>{const w=document.querySelector('.gd-window .nt-in-win')??document.querySelector('.nt-in-win');return w.scrollHeight-w.clientHeight;}));}
console.log(size,lang,'too long by',say.join(' '));await g.shot('w');await g.end();})();
