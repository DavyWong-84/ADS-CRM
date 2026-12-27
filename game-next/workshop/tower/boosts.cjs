// 外卖守店: levels inside one run. Orders fed give exp, every level offers three boosts to take one of; they last for this run only
const NEED=[2,3,4,5,6,7,8,9,10,11];                    // exp for each of the ten levels, 65 in all; longer stages ask for more, so that the tenth comes after about four fifths of a run
const GAIN={plain:1,hurry:2,gold:2,double:2,elite:3,small:5,big:12};   // an order brought in time; a late one gives nothing
const FACTOR={D:.6,C:.75,B:.9,A:1.1,S:1.4};            // how strong a boost of a member of staff is, by grade
// staff: only of those on duty and only when a dish of their kind is on the menu. `good`: how a sensible player weighs it; `max`: how often it can be taken
const STAFF=[
 {id:'raju',who:'Raju',type:'drink',name:'拉茶快手',text:'饮料点心出餐快 25%',max:3,good:5,do:(b,t)=>{b.fast[t]=(b.fast[t]||1)+.25;}},
 {id:'lian',who:'Ah Lian',type:'drink',name:'甜一下',text:'吃到饮料点心的单，走慢 2 秒',max:2,good:4,do:(b,t)=>{b.calm[t]=(b.calm[t]||0)+2;}},
 {id:'fatt',who:'Ah Fatt',type:'noodle',name:'加大份',text:'粉面饭一份更饱 25%',max:3,good:6,do:(b,t)=>{b.full[t]=(b.full[t]||1)+.25;}},
 {id:'mei',who:'Mei Ling',type:'noodle',name:'一单两送',text:'粉面饭多喂同样要这道的一只',max:2,good:5,do:(b,t)=>{b.chain[t]=(b.chain[t]||0)+.5;}},
 {id:'beng',who:'Ah Beng',type:'fry',name:'大火爆香',text:'小炒的香味，旁边一只也饱三成',max:3,good:6,do:(b,t)=>{b.splash[t]=(b.splash[t]||0)+.3;}},
 {id:'keong',who:'Ah Keong',type:'fry',name:'双镬齐开',text:'小炒每送 3 份，多送 1 份',max:2,good:5,do:(b,t)=>{b.twice[t]=(b.twice[t]||0)+1;}},
 {id:'lim',who:'Uncle Lim',type:'sea',name:'养生汤头',text:'海鲜喂饱一只，信誉回一点',max:2,good:4,do:(b,t)=>{b.heal[t]=(b.heal[t]||0)+1;}},
 {id:'jane',who:'Aunty Jane',type:'sea',name:'招待贵客',text:'海鲜喂 boss 多三成',max:2,good:4,do:(b,t)=>{b.boss[t]=(b.boss[t]||1)+.3;}},
 {id:'boy',who:'Ah Boy',type:'roast',name:'猛火快烤',text:'烧腊炖品出餐快 30%',max:3,good:5,do:(b,t)=>{b.fast[t]=(b.fast[t]||1)+.3;}},
 {id:'xmei',who:'Xiao Mei',type:null,name:'救火',text:'每层把 1 只快到门口的推回去',max:2,good:6,do:(b)=>{b.push++;}}];
const ALL=[
 {id:'cook',name:'全店开火',text:'全部出餐快 8%',max:3,good:6,do:(b)=>{b.cook*=1.08;}},{id:'feed',name:'料加足',text:'每份菜更饱 10%',max:3,good:7,do:(b)=>{b.feed*=1.1;}},
 {id:'stock',name:'多备一份',text:'每道菜多存 1 份',max:2,good:4,do:(b)=>{b.stock++;}},{id:'walk',name:'红灯',text:'全部订单走慢 6%',max:3,good:5,do:(b)=>{b.walk*=1.06;}},
 {id:'rep',name:'好评',text:'信誉补 20%',max:3,good:2,do:(b)=>{b.rep+=.2;}},{id:'rush',name:'集得快',text:'「全店出动」少集 1 格',max:2,good:4,do:(b)=>{b.rush--;}},
 {id:'calm',name:'安抚 boss',text:'boss 隔久一点才出招',max:2,good:2,do:(b)=>{b.every+=2;}},{id:'price',name:'卖贵一点',text:'这一场多赚 10%',max:3,good:1,do:()=>{}}];
module.exports={NEED,GAIN,FACTOR,STAFF,ALL,fresh:()=>({cook:1,feed:1,stock:3,walk:1,rep:0,rush:6,every:0,push:0,fast:{},calm:{},full:{},chain:{},splash:{},twice:{},heal:{},boss:{}})};
