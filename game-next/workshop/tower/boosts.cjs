// 外卖守店: what every member of staff does there (守店技能), and the levels inside one run, each with three cards to take one of
const NEED=[2,3,4,5,6,7,8,9,10,11];                    // exp for each of the ten levels, 65 in all; longer stages ask for more, so that the tenth comes after about four fifths of a run
const GAIN={plain:1,hurry:2,gold:2,double:2,elite:3,small:5,big:12};   // an order brought in time; a late one gives nothing
// 守店技能: one to a person, on from the start of a run as long as he is on duty; `by`: D C B A S. The same person twice: the better one counts
const BY=(x)=>[1,1.5,2,3,4.5].map(k=>+(x*k).toFixed(4)),pc=(v)=>`${Math.round(v*100)}%`;
// kind: 延时 (walks at half speed), 眩晕 (stands still), 推回, 双份, 信誉, boss. `every`: at every so many portions of his kind of dish;
// `many`: how many orders at once, those nearest to the door first; `by`: seconds, or a share
const sec=(v)=>`${+v.toFixed(1)} 秒`;
const STAFF=[
 {id:'raju',who:'Raju',type:'drink',key:'slow',kind:'延时',every:1,name:'拉茶拉长',many:[1,1,2,2,3],by:BY(.6),text:(v,n)=>`每送 1 份饮料点心，${n} 只走慢 ${sec(v)}`,good:5},
 {id:'mei',who:'Mei Ling',type:'noodle',key:'slow',kind:'延时',every:3,name:'算盘一响',many:[2,3,4,5,6],by:[2,2.5,3,4,5.5],text:(v,n)=>`每送 3 份粉面饭，${n} 只走慢 ${sec(v)}`,good:6},
 {id:'lian',who:'Ah Lian',type:'drink',key:'stun',kind:'眩晕',every:3,name:'甜笑迷人',many:[1,1,2,2,3],by:[.8,1,1.2,1.5,2],text:(v,n)=>`每送 3 份饮料点心，${n} 只眩晕 ${sec(v)}`,good:5},
 {id:'beng',who:'Ah Beng',type:'fry',key:'stun',kind:'眩晕',every:3,name:'火花四溅',many:[1,2,3,4,5],by:[1,1.3,1.6,2.2,3],text:(v,n)=>`每送 3 份小炒，${n} 只眩晕 ${sec(v)}`,good:6},
 {id:'xmei',who:'Xiao Mei',type:null,key:'freeze',kind:'眩晕',name:'紧急灭火',many:[1,2,3,4,5],by:[2,2.5,3,4,5.5],text:(v,n)=>`每层 1 次，快到门口时 ${n} 只眩晕 ${sec(v)}`,good:7},
 {id:'fatt',who:'Ah Fatt',type:'noodle',key:'back',kind:'推回',every:4,name:'肚皮一顶',many:[1,1,2,2,3],by:[.08,.12,.16,.22,.3],text:(v,n)=>`每送 4 份粉面饭，${n} 只退回 ${pc(v)} 的路`,good:5},
 {id:'keong',who:'Ah Keong',type:'fry',key:'twice',kind:'双份',name:'双镬齐开',by:BY(.09),text:(v)=>`送小炒，${pc(v)} 机会变两份`,good:5},
 {id:'lim',who:'Uncle Lim',type:null,key:'heal',kind:'信誉',name:'十全大补汤',by:[1,1.4,1.8,2.6,3.8],text:(v)=>`每喂饱 10 只，信誉补 ${+v.toFixed(1)}%`,good:4},
 {id:'boy',who:'Ah Boy',type:null,key:'burn',kind:'boss',name:'龙火超辣',long:[3,4,5,6,8],by:[.006,.008,.01,.014,.02],text:(v,n)=>`喂到 boss，燃烧 ${n} 秒，每秒掉 ${+(v*100).toFixed(1)}% 血`,good:5},
 {id:'jane',who:'Aunty Jane',type:null,key:'chat',kind:'boss',name:'拉着聊天',by:[.6,.9,1.2,1.7,2.5],text:(v)=>`每喂 boss 一次，它晚 ${sec(v)}出招`,good:4}];
const ON_BOSS=.5,IMMUNE=5,BURN=5;                              // a boss is held half as long, and not again for so many seconds
const MORE=.5,TIMES=3;                                  // a card of a member of staff: his 守店技能 half as strong again and, if it holds orders, one more of them; three times at most
// cards for everybody. rare 0 普通, 1 稀有, 2 传说
const ODDS=[.72,.23,.05],SURE={5:1,10:2};              // the fifth level shows one 稀有 at least, the tenth one 传说
// what may be taken again and again are the plain ones; what mends the 信誉 or makes it thicker, and every 稀有 and 传说, comes once in a run
const ALL=[
 {id:'cook',rare:0,name:'全店开火',text:'全部出餐快 8%',max:3,good:6,do:(b)=>{b.cook*=1.08;}},{id:'feed',rare:0,name:'料加足',text:'每份菜更饱 10%',max:3,good:7,do:(b)=>{b.feed*=1.1;}},
 {id:'stock',rare:0,name:'多备一份',text:'每道菜多存 1 份',max:2,good:4,do:(b)=>{b.stock++;}},{id:'walk',rare:0,name:'红灯',text:'全部订单走慢 6%',max:3,good:5,do:(b)=>{b.walk*=1.06;}},
 {id:'rush',rare:0,name:'集得快',text:'「全店出动」少集 1 格',max:2,good:4,do:(b)=>{b.rush--;}},{id:'calm',rare:0,name:'安抚 boss',text:'boss 隔久 2 秒才出招',max:2,good:2,do:(b)=>{b.every+=2;}},
 {id:'price',rare:0,name:'卖贵一点',text:'这一场多赚 10%',max:3,good:1,do:()=>{}},
 {id:'rep',rare:0,name:'好评',text:'信誉补 30%',max:1,good:2,do:(b)=>{b.rep+=.3;}},{id:'thick',rare:0,name:'老字号',text:'信誉上限加 20%，当场补满这一截',max:1,good:6,do:(b)=>{b.thick=.2;}},
 {id:'again',rare:1,name:'双次外送',text:'送出时 25% 机会再送一次',max:1,good:8,do:(b)=>{b.again+=.25;}},{id:'two',rare:1,name:'双份出餐',text:'煮好时 30% 机会出两份',max:1,good:7.5,do:(b)=>{b.extra+=.3;}},
 {id:'many',rare:1,name:'多管一只',text:'延时、眩晕、推回多管 1 只',max:1,good:7,do:(b)=>{b.many++;}},{id:'jam',rare:1,name:'大塞车',text:'每层中段，全场走慢 4 秒',max:1,good:7,do:(b)=>{b.jam=4;}},
 {id:'pass',rare:1,name:'吃不完打包',text:'吃不完的，传给下一只',max:1,good:7.5,do:(b)=>{b.pass=1;}},{id:'hot',rare:1,name:'加辣',text:'喂到 boss，燃烧 5 秒，每秒掉 1% 血',max:1,good:5,do:(b)=>{b.hot+=.01;}},
 {id:'big',rare:1,name:'大客户部',text:'喂 boss 和精英怪多 30%',max:1,good:6.5,do:(b)=>{b.big+=.3;}},
 {id:'every',rare:2,name:'双骑手',text:'每次都送两份，第二份是半份',max:1,good:11,do:(b)=>{b.second=.5;}},{id:'fill',rare:2,name:'全店沸腾',text:'每层开始，全部菜补满',max:1,good:9,do:(b)=>{b.fill=1;}},{id:'wild',rare:2,name:'疯狂出餐',text:'按下后 10 秒，随便点都对，菜用不完',max:1,good:10,do:(b)=>{b.wild=10;}},{id:'life',rare:2,name:'金招牌',text:'信誉掉到 0 时救一次，回 30%',max:1,good:9,do:(b)=>{b.life=.3;}}];
module.exports={ON_BOSS,IMMUNE,BURN,NEED,GAIN,STAFF,ALL,MORE,TIMES,ODDS,SURE,fresh:()=>({cook:1,feed:1,stock:3,walk:1,rep:0,rush:6,every:0,extra:0,again:0,pass:0,big:0,second:0,fill:0,life:0,many:0,wild:0,hot:0,burn:0,long:5,thick:0,chat:0,heal:0,jam:0,twice:{}})};
