// the live game as a new player and as one who has played a while, screen by screen
(async()=>{
 const live='/home/user/ADS-CRM/game',out='shots/feel';
 const one=async(size,tag)=>{const g=await require('./lib.cjs')(live,{size,trial:false,out});
  await g.wait(1500);await g.shot(tag+'-1title');await g.hero(1);await g.wait(1200);await g.shot(tag+'-2home');console.log(tag,await g.showing());
  await g.ev(()=>{const s=window.__tk;s.ui.show('map',{stageId:'hawker'});});await g.wait(900);await g.shot(tag+'-3map');
  await g.ev(()=>{const {G,ui}=window.__tk;});await g.end();};
 await Promise.all([one('390x844','a'),one('665x882','b')]);
})();
