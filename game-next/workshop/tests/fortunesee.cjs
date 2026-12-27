// a player who wears 财神装 in the version before: fortunesee.cjs <new root> <old root> <outdir>
(async()=>{const [root,old,out]=process.argv.slice(2);const save={v:1,coins:2223,gems:10,stars:{},seen:{home:true,news:true},hero:{who:'hui',xp:20000,spent:{},talent:1},settings:{sfx:false,music:false,hints:true},kit:{gear:{wok:25,outfit:25},pieces:{wok:3,outfit:3},wear:{wok:'gold',outfit:'fortune'}}};
for(const [v,n] of [['hawker',40],['kopitiam',75],['daichow',20]])for(let i=1;i<=n;i++)save.stars[`${v}-${i}`]=2;const lib=require('./lib.cjs');let raw=save;
for(const [name,r] of [['old',old],['new',root]]){const g=await lib(r,{size:'412x725',lang:'zh',save:raw,trial:false,out,query:'debug=1'});await g.ev(()=>window.__tk.ui.show('home',{}));await g.wait(900);

console.log(name,await g.ev(()=>{const s=window.__tk.G.save;return JSON.stringify({gear:s.kit.gear,pieces:s.kit.pieces,wear:s.kit.wear});}));
await g.ev(()=>window.__tk.ui.show('hero',{}));await g.wait(900);await g.shot(name);raw=await g.ev(()=>JSON.parse(localStorage.getItem('towkay.save.v1')||'null')??window.__tk.G.save);await g.end();}process.exit(0);})().catch(e=>{console.error(e);process.exit(1);});
