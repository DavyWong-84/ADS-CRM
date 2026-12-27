// node who.cjs <root> <size> <zh|th> <out> [which of the four, 0-3 …]   photographs the choose page, one picture per person, and the 「！」
const [root,size,lang,out,...which]=process.argv.slice(2);
(async()=>{const g=await require('./lib.cjs')(root,{size,lang,save:null,trial:false,out,query:'debug=1&seed=5'});
 await g.ev(()=>{const {G,ui}=window.__tk;G.save.seen.home=true;ui.show('who',{});}); await g.p.waitForTimeout(900);
 for(const n of (which.length?which:['0','1','2','3'])){await g.ev((i)=>document.querySelectorAll('.ng-four button')[i].click(),+n);await g.p.waitForTimeout(700);await g.shot('who-'+n);
  console.log(n,await g.ev(()=>{const bad=[];for(const e of document.querySelectorAll('.ng-page *')){const r=e.getBoundingClientRect();if(!r.width||e.closest('svg')||e.matches('.ng-street,.ng-side'))continue;if(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push('out '+e.className);if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')bad.push('cut '+e.textContent);}
   const four=[...document.querySelectorAll('.ng-four button')].map(b=>{const r=b.getBoundingClientRect(),i=b.querySelector('img').getBoundingClientRect(),t=b.querySelector('b').getBoundingClientRect();return i.left<r.left+1||t.right>r.right-1});if(four.some(Boolean))bad.push('strip tight '+four);return bad.join(' | ')||'ok';}));}
 await g.ev(()=>document.querySelector('.ng-gift .nt-info').click());await g.p.waitForTimeout(400);await g.shot('who-info');
 await g.end();})().catch(e=>{console.log('FAILED',e.message.slice(0,500));process.exit(1);});
