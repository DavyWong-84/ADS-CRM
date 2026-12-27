// node titleshot.cjs <root> <out> <size> <lang> [who] : the first page
(async()=>{const [root,out,size='390x844',lang='zh',who='chen',lvl='4',show='bright']=process.argv.slice(2);
 const save=who==='new'?null:{v:1,coins:420,stars:Object.fromEntries(Array.from({length:Number(lvl)},(_,i)=>['hawker-'+(i+1),3])),upgrades:{hawker:{}},seen:{home:true},hero:{who,xp:400,spent:{},talent:1},settings:{sfx:false,music:false,hints:true}};
 const g=await require('./lib.cjs')(root,{size,lang,trial:false,save,out:'shots/title',scale:2,query:'debug=1&seed=7'+(show==='-'?'':'&show='+show)});await g.wait(1500);await g.shot(out);console.log(await g.showing(),await g.over());await g.end();})();
