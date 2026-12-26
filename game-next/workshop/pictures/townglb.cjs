// node townglb.cjs : the little town of the home page, taken apart for Blender -> tw/*.glb, tw/ground-*.png, tw/town.json
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const G=path.resolve(__dirname,'../next/game'),T=path.resolve(__dirname,'../threepkg/package'),O=path.join(__dirname,'tw');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png'};
(async()=>{
 const srv=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/x.html'){r.writeHead(200,{'Content-Type':MIME['.html']});r.end('<script type="importmap">{"imports":{"three":"/vendor/three/three.module.min.js"}}</script><canvas id=c></canvas>');return;}
  const f=u.startsWith('/jsm/')?path.join(T,'examples',u):path.join(G,u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
 await new Promise(d=>srv.listen(0,'127.0.0.1',d));const b=await chromium.launch(),p=await b.newPage();p.setDefaultTimeout(0);p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('con',m.text()));
 await p.goto(`http://127.0.0.1:${srv.address().port}/x.html`);
 await p.evaluate(async()=>{
  const THREE=await import('three'),{GLTFExporter}=await import('/jsm/exporters/GLTFExporter.js'),kit=await import('/src/art/kit.js');
  const {pack}=await import('/src/art/front/pack.js'),{TEXT}=await import('/src/art/front/front.js'),{fontsReady}=await import('/src/art/front/shape.js');
  const plan=await import('/dev/town/plan.js'),gr=await import('/dev/town/ground.js'),{scenery}=await import('/dev/town/scenery.js'),{lot}=await import('/dev/town/shops.js');await fontsReady(TEXT);
  window.W={THREE,pack,plan,gr,scenery,lot};
  window.out=async(root)=>{root.updateMatrixWorld(true);const drop=[],mats=new Map();
   root.traverse(o=>{if(o.isSprite||o.isPoints||(o.isMesh&&!o.visible)){drop.push(o);return;}if(!o.isMesh)return;const M=o.material,k=M.userData?.kitKind;if(!k&&M.blending===THREE.AdditiveBlending){drop.push(o);return;}
     let key=k||(M.map?'tex:'+M.map.uuid:'raw:'+M.uuid);let n=mats.get(key);if(!n){n=new THREE.MeshStandardMaterial({name:k?'kit_'+k:M.map?'tex'+(M.isMeshBasicMaterial?'glow':'')+mats.size:'raw'+mats.size,vertexColors:!!o.geometry.attributes.color,color:k?0xffffff:M.color,map:M.map||null,transparent:!!M.map,side:THREE.DoubleSide});if(M.opacity<1&&!M.map){n.opacity=M.opacity;n.transparent=true;}mats.set(key,n);}o.material=n;});
   for(const o of drop)o.parent?.remove(o);const buf=await new Promise((ok,no)=>new GLTFExporter().parse(root,ok,no,{binary:true,onlyVisible:true}));let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);};
 });
 const save=(n,b64)=>{fs.writeFileSync(path.join(O,n),Buffer.from(b64,'base64'));console.log(n,(fs.statSync(path.join(O,n)).size/1024).toFixed(0)+' KB');};
 const info={lots:{}};
 const a=await p.evaluate(async()=>{const {pack,scenery,gr}=W,s=scenery(),g=new W.THREE.Group();g.add(pack(s.object),pack(gr.kerbs(s.zebras)));W.s=s;return {glb:await out(g),lamps:s.lamps,zebras:s.zebras};});save('always.glb',a.glb);info.lamps=a.lamps;
 for(const id of ['hawker','kopitiam','daichow','restaurant'])for(const st of ['empty','site','open','grand']){
  const r=await p.evaluate(async([id,st])=>{const {pack,lot,plan,gr,s}=W,m=lot(id,st),o=pack(m.object),[x,z]=plan.ground(...plan.LOTS[id].at);o.position.set(x,0,z);o.rotation.y=plan.LOTS[id].yaw;const g=new W.THREE.Group();g.add(o);
   const cv=gr.paintGround({zebras:s.zebras,lots:{[id]:gr.floors[m.floor]},ao:[],extra:null}).image;
   return {glb:await out(g),floor:m.floor,ground:m.floor==='sand'?null:cv.toDataURL('image/png').split(',')[1],lamps:m.lamps.map(([c,k,d,lx,y,lz])=>{const [X,Z]=plan.fromLot(id,lx,lz);return [c,k,d,X,y,Z];})};},[id,st]);
  save(`${id}-${st}.glb`,r.glb);if(r.ground&&st==='open')save(`ground-${id}.png`,r.ground);info.lots[id+'-'+st]={floor:r.floor,lamps:r.lamps};}
 save('ground.png',await p.evaluate(()=>W.gr.paintGround({zebras:W.s.zebras,lots:{},ao:[],extra:null}).image.toDataURL('image/png').split(',')[1]));
 fs.writeFileSync(path.join(O,'town.json'),JSON.stringify(info));await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});
