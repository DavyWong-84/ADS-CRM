// the twenty bosses of 外卖守店: stage, name, skill, what it does, what helps; `act` is what the run in rules.cjs plays every EVERY seconds, shown WARN seconds before
// a small stage (5, 15 …): one small boss and élite orders in the last layer. A big stage (10, 20 …): the two small bosses of that block in the last layer but one, the big boss in the last,
// élites with both; from 91 on all of them come in the last layer
const EVERY=8,WARN=2,HEAL=3;   // HEAL: seconds without food before a boss that can heal begins to
// the small ones have light skills, the big ones hard ones, and no skill comes twice (the last boss takes three of the hard ones in turn)
// what each takes from the 信誉 when it reaches the door, a share of the 信誉 an ordinary player has by then: its own number for every boss
const HIT={5:.12,15:.10,25:.16,35:.12,45:.14,55:.13,65:.15,75:.18,85:.14,95:.20,10:.25,20:.22,30:.32,40:.27,50:.30,60:.28,70:.26,80:.36,90:.33,100:.45};
const LIST=[[5,'双层饭盒','瞪眼','一道菜停煮 3 秒','先送别的菜',{lock:3}],[10,'三层饭盒王','跺脚','打翻 1 份做好的菜','亮了就先送出去',{spill:1}],
[15,'雨衣包','泼水','全部菜煮慢 3 秒','先把菜存满',{slow:3}],[20,'打雷汤锅','跳电','全部炉停 2 秒','先把菜存满',{stop:2}],
[25,'胖汤包','封菜','一道菜 3 秒不能送','换别的菜喂小单',{seal:3}],[30,'大胃桶','扫光','一道菜的存货全吃掉','每道菜都存一点',{spill:3}],
[35,'喇叭罗里','按喇叭','叫来 2 只普通单','留一道快菜',{call:2}],[40,'车队队长','开路','全部订单快跑 2 秒','留「全店出动」',{hurry:2}],
[45,'改单纸','改单','马上换要的菜','每道菜都存一点',{swap:1}],[50,'加料碗王','回血','3 秒没喂到，就慢慢回血','连着喂，别停',{heal:.02}],
[55,'团购包','拉队友','旁边一只普通单变壮','先喂它旁边的',{buff:1}],[60,'团购箱王','分身','半血时跑出 4 只小单','半血时开「全店出动」',{split:4}],
[65,'罢工头盔','罢工','菜飞得慢 3 秒','提早一点送',{fly:3}],[70,'差评王','差评','信誉直接掉 4','亮了马上喂它，能打断',{roar:4}],
[75,'蒙面包','隐身','躲 2 秒，喂不到','趁空档清小单',{hide:2}],[80,'黑影饭盒王','瞬移','往门口跳一步','早点开始喂它',{jump:.06}],
[85,'催命电话','响铃','「神速」少 2 格','集满就马上用',{ring:2}],[90,'催单王','掀桌','每道菜各打翻 1 份','亮了就快送',{flip:1}],
[95,'铁皮饭盒','盖盖子','挡掉下一份菜','用最快的菜敲开',{shield:1}],[100,'外卖大魔王','回血＋差评＋掀桌','三招轮流来','连着喂，看到亮就送',{heal:.02,roar:4,flip:1,turns:1}]].map(([stage,name,skill,does,tip,act])=>({stage,name,skill,does,tip,act,hit:HIT[stage]}));
const ELITES=(n)=>{const b=Math.ceil(n/10);return n%10===0?2+Math.floor(b/4):n%10===5?1+Math.floor((b-1)/4):0;};
// élites have no skill, only other numbers: quick ones first, thick ones from stage 15, both a little from 45
const ELITE={quick:{need:1.2,hit:8,w:.62},thick:{need:3,hit:10,w:1.15},both:{need:2,hit:10,w:.85}},KINDS=(n)=>n<15?['quick']:n<45?['quick','thick']:['quick','thick','both'];
module.exports={ELITE,KINDS,EVERY,WARN,HEAL,LIST,ELITES,at:(n)=>LIST.find(b=>b.stage===n)};
