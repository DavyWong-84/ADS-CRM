// the packed trial as he meets it: title, first page, 新手礼 with the try-out tool, a level, the bill. node trialwalk.cjs <root> <WxH> <out> [save.json]
const [root,size,out,saveFile]=process.argv.slice(2);
(async()=>{let bad=0;const ok=(c,w)=>{console.log((c?'  ok   ':'  FAIL ')+w);if(!c)bad++;},lib=require('./lib.cjs');
 const save=saveFile?JSON.parse(require('fs').readFileSync(saveFile,'utf8')):undefined;
 const g=await lib(root,{size,lang:process.env.L||'zh',trial:true,out,query:'debug=1',save});await g.wait(900);await g.shot('1');
 ok(await g.press('开档$'),'title button');await g.wait(1500);await g.shot('2');console.log(await g.buttons());
 if(await g.p.locator('.nt:not([hidden]) .ng-four').count()){await g.p.locator('.ng-four button').nth(1).click();await g.wait(300);await g.p.locator('.nt:not([hidden]):has(.ng-four) .nt-main').click();await g.wait(1500);await g.shot('3');console.log(await g.buttons());}
 for(const s of ['home','starter','tryout','hero','card','staff','kitchen','draw','map','court','delivery']){await g.ev(()=>window.__tk.ui.closeSheet?.());try{await g.show(s,undefined,900);await g.shot('p-'+s);ok(true,s);}catch(e){ok(false,s+' '+String(e).slice(0,120));}}
 ok(!g.errs.length,'no errors '+g.errs.slice(0,3).join(' | '));await g.end();console.log(bad?'NOT GOOD':'ALL GOOD');process.exit(0);})().catch(e=>{console.log('FAILED',e.message.slice(0,300));process.exit(1);});
