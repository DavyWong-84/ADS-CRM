// node sign.cjs : the lettering of the signs as pictures (open fonts: Ma Shan Zheng, ZCOOL KuaiLe; SIL OFL)
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:400},deviceScaleFactor:1});
await p.setContent('<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=ZCOOL+KuaiLe&display=block&text='+encodeURIComponent('炒粿条路边炒档茶室大炒酒楼一锅端福建面蚝煎头家来碟现')+'" rel="stylesheet"><body style="margin:0"><div id=d style="position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;white-space:nowrap"></div>');
await p.waitForTimeout(1500);
for(const [n,t,w,h,s,f,c,bg] of [['ckt','炒粿条',900,360,250,'Ma Shan Zheng','#b3201c','#fff3d6'],['kopi','茶室',620,360,250,'Ma Shan Zheng','#b3201c','#fff3d6'],['road','路边炒档',980,300,215,'Ma Shan Zheng','#b3201c','#fff3d6'],['dai','一锅端大炒',1160,300,205,'Ma Shan Zheng','#b3201c','#fff3d6'],['res','一锅端酒楼',1160,300,205,'Ma Shan Zheng','#ffd25a','#a81c1c']]){
 await p.evaluate(([t,w,h,s,f,c,bg])=>{const d=document.getElementById('d');Object.assign(d.style,{width:w+'px',height:h+'px',font:`${s}px "${f}"`,color:c,background:bg,WebkitTextStroke:'5px '+c});d.textContent=t;},[t,w,h,s,f,c,bg]);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
 await p.screenshot({path:`tex-${n}.png`,clip:{x:0,y:0,width:w,height:h}});}
console.log(await p.evaluate(()=>[...document.fonts].map(f=>f.family+' '+f.status).join()));await b.close();})();
