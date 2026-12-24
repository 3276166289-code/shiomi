'use strict'
const [key,title,sub,w0,d0,offset,gate,A,note]=rooms[id], W=w0*Math.SQRT2,D=d0*Math.SQRT2,station=id===7,north=station?-9.3:-D/2,east=station?13.13:W/2,depth=D/2-north,span=east+W/2,X=W/2,Z=D/2,entry=W*offset,H=id===6?5:id===3?3.6:2.85,B=-Z
const $=k=>document.getElementById(k),T=THREE,S=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.025,200),r=new T.WebGLRenderer({alpha:true,antialias:true}),cv=r.domElement
document.body.append(cv);document.body.style.setProperty('--a',A)
$('num').textContent='汐见町  V4   /   '+String(id+1).padStart(2,'0')+'   —   25'
$('desc').innerHTML=sub+'<br>'+W.toFixed(2)+' × '+D.toFixed(2)+' m　'+(W*D).toFixed(1)+' m²　入口 '+Math.round(gate*100)+' × 210 cm<br>'+note+' cm'
r.setPixelRatio(Math.min(devicePixelRatio,1.6));r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
S.add(new T.HemisphereLight(0xfffaff,0xf6d7b9,1.32))
const sun=new T.DirectionalLight(0xffefd9,1.65)
sun.position.set(4,8,5);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-X-2,right:X+2,bottom:-X-2,top:X+2,near:.1,far:55});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.bias=-.00018;S.add(sun)
const _rc=roomContent(id,T);
S.add(_rc.root);
const {front,left,right,back,ceiling,divider,lights}=_rc.groups;
const blocks=_rc.blocks;
const wood='#986043',oak='#d09a66',milk='#fff0ce',ink='#343136',gold='#dba450',leaf='#477559',dark='#573b31',blue='#366985',red='#cb5140',palette=[red,blue,leaf,gold,milk,'#995569'];
const {obj,box,ball,tube,block,solid,panel,plant,table,seat,cup,shelf,counter,sign,register,stack,cabinet}=_rc.helpers;
const rail=station&&typeof addRail==='function'?addRail(T,S,block):null;
const person=new T.Group(),ring=new T.Mesh(new T.RingGeometry(.97,1,64),new T.MeshBasicMaterial({color:0x24b693,side:T.DoubleSide}))
ring.rotation.x=-Math.PI/2;ring.position.y=.031;S.add(person,ring)
let who=0,mode=0,rad=.38,angle=0,pitch=0,zoom=1,px=0,pz=0,drag=null,token=0
// Flood fill from the inside edge of the mat. Grid pitch 5 cm.
let route
function survey(){
 const step=.05,n=Math.ceil(span/step)+2,m=Math.ceil(depth/step)+2,seen=new Uint8Array(n*m)
 const prev=new Int32Array(n*m);const start=Math.round((entry+X)/step)+Math.round((depth-.46)/step)*n,queue=[start],pts=[]
 seen[start]=1
 for(let i=0;i<queue.length;i++){
 let k=queue[i],x=(k%n)*step-X,z=Math.floor(k/n)*step+north
 if(gap(x,z)<rad)continue
 pts.push(x,.036,z);seen[k]=2
 for(let j of [k-1,k+1,k-n,k+n])if(!seen[j]){queue.push(j);seen[j]=1;prev[j]=k}
 }
 if(route){S.remove(route);route.geometry.dispose();route.material.dispose()}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 route=new T.Points(g,new T.PointsMaterial({color:0x00ac8b,size:2,sizeAttenuation:false,transparent:true,opacity:.65}));S.add(route)
 route.visible=mode===3
 route.reach=(x,z)=>seen[Math.round((x+X)/step)+Math.round((z-north)/step)*n]===2
 route.count=pts.length/3
 route.path=(x,z)=>{
 let k=Math.round((x+X)/step)+Math.round((z-north)/step)*n,path=[]
 if(seen[k]!==2)return []
 for(;k!==start;k=prev[k])path.push([(k%n)*step-X,Math.floor(k/n)*step+north])
 path.push([entry,Z-.46]);return path.reverse()
 }
}

function gap(x,z){
 let g=Math.min(x+X,east-x,Z-z,z-north,station?Math.hypot(Math.max(0,X-x),Math.max(0,-6.50-z)):Infinity)
 for(const [a,b,w,d] of blocks){
 const u=Math.max(0,Math.abs(x-a)-w);if(u>=g)continue
 const v=Math.max(0,Math.abs(z-b)-d);if(v<g)g=Math.min(g,Math.sqrt(u*u+v*v))
 }
 return g
}
function place(x,z){
 if(gap(x,z)<rad||route&&!route.reach(x,z))return false
 px=x;pz=z;person.position.set(x,id===9?.024:station&&Math.abs(x)<.16&&z>=B?.022:Math.abs(x-entry)<gate/2&&z>Z-.54?.008:0,z);ring.position.set(x,.032,z);return true
}
function spawn(){
 for(let j=0;j<40;j++)for(let s of [1,-1])if(place(s*j*.1,station?1.43:id===6?-1.1:.26))return
 place(entry,Z-.47)
}
async function change(i){
 let seq=++token;who=i
 let [m,raw]=models[i];rad=m[1]/100+.04;ring.scale.setScalar(rad);survey()
 if(!place(px,pz))spawn(); highlight()
 $('info').innerHTML='穿戴高 '+m[0].toFixed(1)+'　宽 '+m[3].toFixed(1)+' cm<br>门顶余量 '+(210-m[0]).toFixed(1)+'　转身直径 '+(m[1]*2).toFixed(1)+' cm'
 let buf=await new Response(new Blob([Uint8Array.from(atob(raw),s=>s.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(seq!==token)return
 let v=[],c=[],t=[],dv=new DataView(buf)
 for(let o=0;o<buf.byteLength;){
 let n=dv.getUint32(o+12,true),k=dv.getUint32(o+16,true),base=v.length/3,col=[0,4,8].map(j=>dv.getFloat32(o+j,true));o+=20
 if(col[0]<0){for(let j=0;j<n*3;j++,o+=4)c.push(dv.getFloat32(o,true));col=[]} for(let j=0;j<n;j++,o+=6){v.push(dv.getInt16(o,true)/15000,dv.getInt16(o+2,true)/15000,dv.getInt16(o+4,true)/15000);c.push(...col)}
 for(let j=0;j<k;j++,o+=2)t.push(base+dv.getUint16(o,true))
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(t);geo.computeVertexNormals()
 for(let m of person.children){m.geometry.dispose();m.material.dispose()}person.clear()
 let body=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));body.castShadow=true;person.add(body);draw();document.title='✓ '+title
}
function draw(){
 if(route) highlight()
 let eye=mode===2,plan=mode===3,close=mode===1,aspect=innerWidth/innerHeight
 cam.aspect=aspect;cam.fov=eye?74:plan?19:39;cam.updateProjectionMatrix()
 let l=plan?Math.max(depth,span/aspect)*4.55*zoom:close?4.06*zoom*Math.max(1,.7/aspect):Math.max(span/aspect,(depth*.62+H*.85))*2.10*zoom
 let a=plan?0:angle,p=plan?1.5707:pitch
 const dx=Math.sin(a)*Math.cos(p),dz=Math.cos(a)*Math.cos(p),dy=Math.sin(p)
 if(eye){cam.position.set(px,person.position.y+models[who][0][2]/100,pz);cam.lookAt(px-dx,cam.position.y-dy,pz-dz)}
 else{let ox=close?(window.__stageOX||0):0,x=close?px+ox*Math.cos(a):(east-X)/2,z=close?pz-ox*Math.sin(a):(Z+north)/2,y=close?(window.__stageTY??.68):H*.22;cam.position.set(x+dx*l,y+dy*l,z+dz*l);cam.lookAt(x,y,z)}
 if(rail){rail.rear.visible=eye||(!plan&&cam.position.z>-9.3);rail.roof.visible=eye;rail.front.visible=eye||(!plan&&cam.position.z< -6.5);divider.visible=eye||close&&pz>-2.5}
 front.visible=eye||cam.position.z<Z;back.visible=eye||cam.position.z>-Z;left.visible=eye||cam.position.x>-X;right.visible=eye||cam.position.x<X;ceiling.visible=eye
 lights.visible=!plan;if(route)route.visible=plan;person.visible=ring.visible=!eye;person.rotation.y=mode===1?(window.__stageRY??0):-.26
 $('msg').textContent=(eye?'拖动环视':plan?'绿点为从入口可达的站位 · 点击换位':'拖动旋转 · 滚轮缩放 · 点击地面换位')+'　方向键移动　｜　最近净余 '+Math.round((gap(px,pz)-rad)*100)+' cm（含 4 cm 缓冲）'
 r.render(S,cam)
}
function buttons(k,names,fn){
 names.forEach((name,i)=>{let b=document.createElement('button');b.textContent=name;$(k).append(b);b.onclick=()=>{if(i<4&&k!=='stops')for(let e of $(k).children)e.classList.toggle('on',e===b);fn(i)};if(!i&&k!=='stops')b.className='on'})
}
function view(i){if(i===4){place(entry,Z-.46);i=0;$('views').children[0].click();return}mode=i;angle=i===0?.32:0;pitch=[.52,.12,.065,1.57][i];zoom=1;draw()}
buttons('people',['C1','C2','C3'],change);buttons('views',['全景','人物近景','角色视线','俯视','回入口'],view)
const spots=[
 [['点单',.83,-.58,0,.43],['取杯',-1.68,-.58,0,.5],['窗边桌',-2.74,2.24,0,.48]],
 [['选甜点',-.68,.74,0,.51],['包装台',-2.2,2.59,0,.4],['取托盘',3.46,.83,0,.42]],
 [['文学架',-1.2,-1.73],['新刊',1.49,.46,0,.54],['借阅台',.97,1.11,Math.PI,.4]],
 [['后排',0,3.04],['中排',2.54,.33],['前排',-2.45,-2.6,0,-.24]],
 [['取篮',3.33,1.09,Math.PI,.41],['果蔬岛',-1.07,.76,0,.5],['收银台',.83,.93,Math.PI,.46]],
 [['点餐',-1.06,-.58,0,.4],['出餐',1.07,-.58,0,.4],['回收',2.97,-1.3,0,.42]],
 [['主缸',0,-2.86,0,-.11],['海月',9.48,-3.14],['说明台',6.4,.23,0,.34],['观赏席',3,2.63]],
 [['售票',-5.83,2.53,0,.26],['检票',0,.92],['站台',0,-3.66,0,-.02],['上车',0,-7.9,-Math.PI/2],['第二节',6.4,-7.9,Math.PI/2]],
 [['收信',-2.78,-2.03],['登记',2.92,-1.04,0,.41],['电梯',0,-1.8]],
 [['玄关',1.92,1.33,.04,.43],['茶桌',.89,.04,Math.PI/2,.63],['窗边',-1.93,.31,0,.1]],
 [['画材',1.31,-.17,-Math.PI/2,.5],['画桌',-.36,-.89,0,.55],['画架',-1.55,1.83,0,.12]],
 [['航图',.21,-.85,0,.51],['器材',.96,.31,-Math.PI/2,.24],['检修梯',-1.18,-1.21,0,-.22]],
 [['果架',-2.85,-.5,Math.PI/2,.06],['收银',2.6,-1.55,0,.06],['橱窗',-1.9,1.95,Math.PI,.1]],
 [['面包架',2.75,-.3,-Math.PI/2,.05],['烤炉',-1,-1.6,0,.06],['橱窗',0,1.55,Math.PI,.1]],
 [['书架',-2.9,-.5,Math.PI/2,.06],['吧台',2,-1.5,0,.06],['橱窗',-3.05,1.7,Math.PI,.1]],
 [['卡座',-2.1,-.5,Math.PI/2,.08],['吧台',0,-1.55,0,.06],['窗边桌',1.9,2.05,Math.PI,.1]],
 [['定食柜',0,-1.55,0,.06],['四人桌',-1.55,.95,Math.PI/2,.07],['橱窗',-1.5,1.65,Math.PI,.1]],
 [['木桶',-2.65,-.85,Math.PI/2,.07],['称重',2.3,-1.55,0,.06],['干货架',.3,-1.75,0,.1]],
 [['吧台',2.15,-1.4,Math.PI/2,.06],['冷藏柜',-2.6,-1.2,Math.PI/2,.06],['四人桌',1.25,1.4,Math.PI/2,.07]],
 [['中岛',-.5,-.3,Math.PI/2,.06],['收银',2.9,-1.5,0,.06],['试写桌',-1.35,1.6,Math.PI/2,.1]],
 [['吧台',0,-1.2,0,.05],['水壶架',2.75,.2,-Math.PI/2,.06],['灶台',-2.4,1.75,Math.PI,.1]],
 [['生果子',-.8,-1.6,0,.06],['包装台',1.3,-1.75,0,.06],['和室',-1,1.5,Math.PI/2,.1]],
 [['鱼槽',-1.2,-1.5,0,.06],['冰柜',-2.75,-.8,Math.PI/2,.06],['橱窗',-1.9,1.75,Math.PI,.1]],
 [['展柜',-1.5,-1.6,0,.06],['矮桌',-.5,1.35,Math.PI/2,.1],['窗边吧台',-2.4,2.1,Math.PI,.08]],
 [['鮮魚',-3.15,-1.8,Math.PI/2,.06],['貝',-3.15,.8,Math.PI/2,.06],['收银',2.2,-2.7,0,.06]]
][id]
let playing=false,frame=0
function highlight(){
 for(let i=0;i<spots.length;i++){
 let [,x,z]=spots[i],e=$('stops').children[i]
 e.disabled=!route.reach(x,z)||gap(x,z)<rad
 e.classList.toggle('on',Math.hypot(px-x,pz-z)<.18)
 }
}
function stopTour(){
 if(!playing)return
 playing=false;cancelAnimationFrame(frame);$('stops').children[spots.length].textContent='▶ 进站乘车'
}
function tour(){
 if(playing){stopTour();return}
 playing=true;$('stops').children[spots.length].textContent='Ⅱ 停止'
 $('views').children[2].click();place(0,Z-.46)
 let last=0,dist=0,len=Z-.46+7.9
 function advance(now){
 if(!playing)return
 dist+=Math.min(.09,(now-(last||now))*.001)*1.55;last=now
 let x=Math.max(0,dist-len-1.65),z=Z-.46-Math.min(dist,len)
 angle=-Math.PI/2*T.MathUtils.smoothstep(dist,len,len+1.65);pitch=.045
 if(!place(x,z)){stopTour();$('msg').textContent='前方通道受阻';return}
 draw();if(x>=6.4)stopTour();else frame=requestAnimationFrame(advance)
 }
 frame=requestAnimationFrame(advance)
}
buttons('stops',[...spots.map(s=>s[0]),...(station?['▶ 进站乘车']:[])],i=>{
 if(i===spots.length)return tour()
 stopTour()
 const [,x,z,a=0,p=.055]=spots[i]
 if(place(x,z)){$('views').children[2].click();angle=a;pitch=p;draw();interact(i)}
})
for(let bar of ['views','people'])$(bar).addEventListener('pointerdown',stopTour)
cv.addEventListener('pointerdown',stopTour)




cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,pitch]}
cv.onpointermove=e=>{if(!drag||mode===3)return;angle=drag[2]-(e.clientX-drag[0])*.007;pitch=Math.min(1.48,Math.max(mode===2?-1.4:.035,drag[3]+(e.clientY-drag[1])*.006));draw()}
cv.onpointerup=e=>{
 if(drag&&mode!==2&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5){
 let ray=new T.Raycaster(),v=new T.Vector3();ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 if(ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v)&&place(v.x,v.z))draw();else $('msg').textContent='此处空间不足，请选择空地'
 }drag=null
}
cv.onwheel=e=>{zoom=Math.min(2,Math.max(.32,zoom*Math.exp(e.deltaY*.001)));draw()}
onkeydown=e=>{
 let a=mode===3?0:angle,i=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)
 if(i<0)return;stopTour();e.preventDefault();a-=i*Math.PI/2
 let x=px-.05*Math.sin(a),z=pz-.05*Math.cos(a)
 if(place(x,z))draw();else $('msg').textContent='已到通行边界，换个方向试试'
}
onresize=()=>{r.setSize(innerWidth,innerHeight);draw()}
spawn();onresize();view(0);
window.__applyStageShot=function(o){
 if(!o)return;
 mode=o.m!==undefined?Number(o.m):1;
 if(isFinite(o.a))angle=+o.a;else angle=angle||0;
 if(isFinite(o.p))pitch=+o.p;
 if(isFinite(o.z))zoom=+o.z;
 window.__stageRY=isFinite(o.ry)?+o.ry:angle;
 window.__stageTY=isFinite(o.ty)?+o.ty:1.03;
 window.__stageOX=isFinite(o.ox)?+o.ox:.36;
 if(isFinite(o.px)&&isFinite(o.pz)){
  let tx=+o.px,tz=+o.pz;
  if(!place(tx,tz)){
   let ok=false;
   outer:for(let r=.08;r<=1.2;r+=.08)for(let j=0;j<24;j++){
    const x=tx+Math.cos(j*Math.PI/12)*r,z=tz+Math.sin(j*Math.PI/12)*r;
    if(place(x,z)){ok=true;break outer}
   }
   if(!ok)spawn();
  }
 }
 if(typeof stopTour==='function')stopTour();
 draw();
 return {mode,angle,pitch,zoom,px,pz,ry:window.__stageRY,ty:window.__stageTY,ox:window.__stageOX,gap:gap(px,pz)-rad};
}
function stageOptsFromQuery(){
 const q=new URLSearchParams(location.search),num=k=>{const v=parseFloat(q.get(k));return isFinite(v)?v:undefined};
 return {m:q.has('m')?+q.get('m'):1,a:num('a'),p:num('p'),z:num('z'),px:num('px'),pz:num('pz'),ry:num('ry'),ty:num('ty'),ox:num('ox')};
}
const outfit=new URLSearchParams(location.search).get('outfit')
if(parent!==window&&/^[123]$/.test(outfit)){
 document.querySelectorAll('aside,details').forEach(el=>el.style.display='none')
 change(Number(outfit)-1).then(()=>{
  if(new URLSearchParams(location.search).get('stage')==='1')window.__applyStageShot(stageOptsFromQuery());
  parent.postMessage({roomReady:key,outfit:who+1},'*');
 })
 addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage({leave:key},'*')})
}else if(new URLSearchParams(location.search).get('stage')==='1'){
 change(Number(outfit||1)-1).then(()=>window.__applyStageShot(stageOptsFromQuery()))
}else change(0)

/* —— 站位互动道具：每个房间一件程序化小道具，点站位时在人物面前弹出一次 —— */
const fxG=new T.Group();S.add(fxG)
const fxBuild=[
 ()=>{tube(milk,0,0,0,.1,.02);tube('#fffaf0',0,.05,0,.085,.09);ball(milk,.055,.045,0,.028,.035,.02)},
 ()=>{box(A,0,0,0,.24,.09,.17);ball(red,0,.075,0,.07,.06,.07)},
 ()=>{box('#775737',0,0,0,.05,.22,.16);box(milk,.028,0,0,.02,.2,.14)},
 ()=>{tube(dark,0,0,0,.13,.1);tube('#fff3d6',0,.04,0,.11,.1)},
 ()=>{box(oak,0,0,0,.3,.14,.2);box(dark,0,.08,0,.26,.02,.05)},
 ()=>{tube(milk,0,0,0,.3,.02);tube(milk,0,.05,0,.15,.08)},
 ()=>{ball('#82c5c8',0,0,0,.2,.1,.13);ball('#82c5c8',.2,.06,0,.13,.07,.09)},
 ()=>{box(milk,0,0,0,.16,.07,.04);box(gold,0,.035,0,.16,.01,.045)},
 ()=>{box(milk,0,0,0,.2,.012,.14)},
 ()=>{tube('#fffaf0',0,0,0,.08,.08);ball(milk,.05,.04,0,.028,.035,.02)},
 ()=>{tube(leaf,0,0,0,.05,.16);box(palette[0],0,.09,0,.12,.01,.04)},
 ()=>{tube(A,0,0,0,.18,.06);tube(milk,0,.1,0,.14,.2)},
 ()=>{ball(red,0,0,0,.16,.15,.16);box(leaf,0,.08,0,.04,.03,.04)},
 ()=>{ball('#c98b4a',0,0,0,.26,.16,.14);box(milk,0,.06,0,.14,.02,.05)},
 ()=>{box(A,0,0,0,.2,.05,.15);box(milk,.02,.03,0,.17,.02,.13)},
 ()=>{tube(milk,0,0,0,.12,.02);tube('#fffaf0',0,.05,0,.09,.1);ball(milk,.055,.05,0,.03,.035,.02)},
 ()=>{tube(milk,0,0,0,.2,.02);tube(A,0,.06,0,.14,.1);ball('#fffaf0',0,.11,0,.1,.05,.1)},
 ()=>{const m=box('#8d6a45',0,0,0,.24,.06,.08);m.rotation.z=.2;box(ink,.12,.02,0,.05,.05,.09)},
 ()=>{box('#f5e6c8',0,0,0,.2,.03,.14);box(leaf,0,.03,0,.18,.02,.12);box('#f5e6c8',0,.05,0,.2,.03,.14)},
 ()=>{box(milk,0,0,0,.22,.02,.16);box(A,0,.02,0,.16,.012,.012).rotation.y=.5},
 ()=>{tube(A,0,0,0,.22,.1,.6);tube(milk,0,.06,0,.19,.02);ball('#e8c97a',0,.075,0,.12,.03,.12)},
 ()=>{ball('#f4a6b8',0,0,0,.14,.12,.14);ball('#a9c98a',.14,.02,0,.12,.1,.12)},
 ()=>{const m=tube('#7d97a8',0,0,0,.09,.26,.09);m.rotation.z=Math.PI/2;box(ink,-.15,0,0,.05,.06,.02)},
 ()=>{tube(A,0,0,0,.2,.08,.7);ball('#a9c98a',-.04,.08,0,.08,.06,.08);ball('#f4a6b8',.05,.08,0,.07,.05,.07);ball('#7a4a2a',0,.07,.06,.05,.04,.05)},
 ()=>{box('#c9a66b',0,0,0,.26,.1,.16);const f=tube('#7d97a8',0,.07,0,.06,.2,.06);f.rotation.z=Math.PI/2}
][id]
if(fxBuild){_rc.helpers.setGroup(fxG);fxBuild();_rc.helpers.setGroup(_rc.root)}
fxG.visible=false
function interact(i){
 if(!fxBuild)return
 const [,x,z,a=0]=spots[i]
 fxG.visible=true;fxG.position.set(x+Math.sin(a)*.36,.98,z+Math.cos(a)*.36);fxG.rotation.set(0,a,0)
 const t0=performance.now()
 ;(function tick(now){
  const u=Math.min(1,(now-t0)/900),s=Math.sin(Math.PI*u)
  fxG.position.y=.98+s*.16;fxG.rotation.z=s*.45*Math.sin(u*14);fxG.scale.setScalar(.92+.16*s)
  draw();if(u<1)requestAnimationFrame(tick);else{fxG.visible=false;fxG.rotation.z=0;fxG.scale.setScalar(1);draw()}
 })(t0)
}

/* —— 嵌入模式（追加）：?stage=1 作为剧情室内背景只留画面并按参数取景；?play=1 逛店模式隐藏调试面板并改写按钮 —— */
;(function(){
 const q=new URLSearchParams(location.search),stage=q.get('stage')==='1',play=q.get('play')==='1';
 if(!stage&&!play)return;
 const st=document.createElement('style');
 st.textContent=stage?'header,aside,footer,details,#msg{display:none!important}':'header,aside,details,#msg{display:none!important}';
 (document.head||document.documentElement).append(st);
 if(play){
  const labels={'全景':'店内全景','人物近景':'和澪站近点','角色视线':'她的视角','俯视':'看一眼布局','回入口':'回到门口'};
  const vs=$('views');if(vs)for(const b of vs.children){const t=labels[b.textContent.trim()];if(t)b.textContent=t}
 }
 if(stage){
  window.__applyStageShot(stageOptsFromQuery());
 }
})();
