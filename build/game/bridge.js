'use strict';
/* ===== 游戏桥接：V1 小镇地图（three.js）+ v06 剧情引擎 + 澪（WebGL2→three 蒙皮着色器） ===== */
const names={street:'汐见町商业街',cafe:'喫茶 凪',cake:'洋菓子店 はな',night:'澪的窗边 · 20:16',books:'旧书店（汐见书房）',cinema:'潮见电影院',rain:'雨天餐厅（食堂 みなと）',aqua:'水母展厅',sea:'防波堤',fest:'夏日祭'};
const focusNames={street:'看看街景',cafe:'看看咖啡店',cake:'看看蛋糕店',night:'看看夜色',books:'看看书店',cinema:'看看电影院',rain:'看看食堂',aqua:'看看水族馆',sea:'望向大海',fest:'看烟花'};
/* 场景锚点：地图坐标（与 V1 同一套 X/Z 变换），theta 为相机方位、dist 为相机距离（V1 世界单位，1=5 m） */
const SPOTS={
 street:{x:12.97,y:13.60,theta:0,dist:.98,phi:1.35,up:.205},
 cafe:{x:12.53,y:14.80,theta:Math.PI/2,dist:1.02,phi:1.36,up:.205},
 cake:{x:13.81,y:14.80,theta:-Math.PI/2,dist:1.02,phi:1.36,up:.205},
 night:{x:12.53,y:14.80,theta:Math.PI/2,dist:1.00,phi:1.36,up:.205},
 books:{x:12.53,y:12.60,theta:Math.PI/2,dist:1.02,phi:1.36,up:.205},
 cinema:{x:13.58,y:12.60,theta:-Math.PI/2,dist:1.08,phi:1.37,up:.205},
 rain:{x:12.53,y:10.40,theta:Math.PI/2,dist:1.02,phi:1.36,up:.205},
 aqua:{x:31.60,y:8.96,theta:0,dist:1.10,phi:1.37,up:.205},
 sea:{x:17.00,y:4.10,theta:Math.PI,dist:1.18,phi:1.38,up:.205},
 fest:{x:19.65,y:7.75,theta:Math.PI,dist:1.16,phi:1.38,up:.205},
};
const actionByNode={
 open:'LookAround',hello:'Bow',laugh:'Laugh',notice:'Curious',quiet:'Shy',wish:'Present',invite:'Curious',
 glass:'Present',glass_q:'Curious',glass_fun:'Laugh',glass_two:'Nod',glass_end:'Surprise',
 shadow:'Present',shadow_q:'Curious',shadow_hat:'Laugh',shadow_two:'Nod',shadow_end:'Surprise',
 cafe_door:'PushDoor',cafe_seat:'Sip',cafe_clink:'Laugh',cafe_heart:'Shy',cafe_sound:'Listen',cafe_cicada:'Nod',cafe_air:'Curious',
 cake_start:'Wave',cake_plate:'Curious',cake_clue:'Nod',cake_slice:'Surprise',cake_photo:'Present',cake_sleep:'Laugh',cake_pair:'Laugh',
 date_walk:'Bow',date_end:'Shy',test3:'PointShelf',test4:'Present',test5:'ShieldRain',test6:'LookAround',test7:'Surprise',test8:'Wave'
};
const clipNames={Idle:'自然呼吸',Wave:'挥手问候',Nod:'点头回应',Curious:'好奇歪头',Laugh:'眯眼笑',Bow:'欠身致意',Present:'抬手介绍',LookAround:'左右张望',Shy:'低头浅笑',Surprise:'惊讶抬手',Listen:'安静倾听',PushDoor:'推门',Sip:'端杯轻啜',PointShelf:'指向书架',ShieldRain:'抬臂遮雨'};
const clips=window.__MOTION_DATA__||__MOTION_JSON__;
let room='',inspecting=false,gameNight=null,sceneInit=false,poseX=0,poseTurn=0;
let skinData=new Float32Array(323),playing='Idle',begin=0,previous=null,expression=null;
let mio=null,mioInner=null,mioUniforms=null,mioShadow=null;
const MIO_VS=`
uniform mat4 joints[20];
uniform float uTime;
uniform vec3 uFace,uTint;
attribute vec4 aCol;
attribute vec3 aBind;
attribute float aTag;
varying vec3 vC;
void main(){
 vec3 p=position; vec3 nrm=normal; float tg=aTag;
 if(abs(tg-2.0)<0.5){p.z+=uFace.x*(abs(p.x)*0.34-0.0022);p.x*=1.0+uFace.x*0.19;p.y-=0.00085*uFace.x;}
 if(abs(tg-4.0)<0.5)p.z+=uFace.z*(0.0045+0.11*(abs(p.x)-0.04));
 if(abs(tg-3.0)<0.5){float shut=max(uFace.y,1.0-smoothstep(0.018,0.117,abs(mod(uTime,3.87)-0.18)));p.z=mix(p.z,1.4839+0.033*(p.z-1.4839)+9.0*pow(abs(abs(p.x)-0.04),2.0),shut);}
 int ia=int(aBind.x+0.5); int ib=int(aBind.y+0.5); float bl=aBind.z;
 mat4 M=mat4(0.0);
 for(int k=0;k<20;k++){ if(k==ia) M+=joints[k]*bl; if(k==ib) M+=joints[k]*(1.0-bl); }
 vec3 lp=(M*vec4(p,1.0)).xyz; vec3 ln=normalize(mat3(M)*nrm);
 vec4 wp=modelMatrix*vec4(lp,1.0);
 vec3 wn=normalize(mat3(modelMatrix)*ln);
 float d=max(dot(wn,normalize(vec3(0.35,0.80,0.55))),0.0);
 vec3 viewDir=normalize(cameraPosition-wp.xyz);
 float rim=pow(1.0-max(dot(wn,viewDir),0.0),2.5);
 vC=(aCol.rgb*(0.56+0.52*d)+vec3(0.10)*rim)*uTint;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`;
const MIO_FS=`precision highp float; varying vec3 vC;
void main(){ vec3 c=pow(clamp(vC,0.0,1.0),vec3(0.4545)); gl_FragColor=vec4(c,1.0); }`;

async function gunzipB64(b64){
 const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
 return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
const wardrobe=[], portraits=[$('.row img').src,...__PORTRAITS__];
function dateIndex(k=key){
 return k==='finish'||nodes[k].brief?2:/^(cake|cafe|date)_/.test(k)?1:0;
}
function dress(){
 const index=dateIndex();
 if(mioInner.geometry!==wardrobe[index]){
  mioInner.geometry=wardrobe[index];
  $('.row img').src=portraits[index];
 }
}
async function unpackOutfit(encoded){
 const buf=await gunzipB64(encoded);
 const n=new Uint32Array(buf,0,1)[0], stride=24, off=4+stride*n;
 const f32=new Float32Array(buf,4,n*6), s8=new Int8Array(buf,4,n*24), u8=new Uint8Array(buf);
 const pos=new Float32Array(n*3), nor=new Float32Array(n*3), col=new Float32Array(n*4), bind=new Float32Array(n*3), tag=new Float32Array(n);
 for(let i=0;i<n;i++){
  pos[i*3]=f32[i*6]; pos[i*3+1]=f32[i*6+1]; pos[i*3+2]=f32[i*6+2];
  nor[i*3]=s8[i*24+12]/127; nor[i*3+1]=s8[i*24+13]/127; nor[i*3+2]=s8[i*24+14]/127;
  const b=4+i*24;
  col[i*4]=u8[b+16]/255; col[i*4+1]=u8[b+17]/255; col[i*4+2]=u8[b+18]/255; col[i*4+3]=1;
  bind[i*3]=u8[b+20]; bind[i*3+1]=u8[b+21]; bind[i*3+2]=u8[b+22]/255;
  tag[i]=u8[b+19];
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
 geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
 geo.setAttribute('aCol',new THREE.BufferAttribute(col,4));
 geo.setAttribute('aBind',new THREE.BufferAttribute(bind,3));
 geo.setAttribute('aTag',new THREE.BufferAttribute(tag,1));
 geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf,off,(buf.byteLength-off)>>2),1));
 geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0,.84),1.0);
 return geo;
}
async function initMio(){
 for(const data of __WARDROBE__)wardrobe.push(await unpackOutfit(data));
 const geo=wardrobe[0];
 mioUniforms={joints:{value:Array.from({length:20},()=>new THREE.Matrix4())},uTime:{value:0},uFace:{value:new THREE.Vector3(.2,.05,.2)},uTint:{value:new THREE.Color(1.02,1.0,.98)}};
 const mat=new THREE.ShaderMaterial({uniforms:mioUniforms,vertexShader:MIO_VS,fragmentShader:MIO_FS,side:THREE.DoubleSide});
 mio=new THREE.Group(); scene.add(mio);
 mioInner=new THREE.Mesh(geo,mat);
 mioInner.rotation.x=-Math.PI/2; mioInner.scale.setScalar(UNIT); mioInner.frustumCulled=false;
 mio.add(mioInner);
 mioShadow=new THREE.Mesh(new THREE.CircleGeometry(.068,20),new THREE.MeshBasicMaterial({color:0x10222a,transparent:true,opacity:.28,depthWrite:false}));
 mioShadow.rotation.x=-Math.PI/2; scene.add(mioShadow);fxInit();
}
function computeRoom(){
 const n=nodes[key];
 if(key==='finish')return score>=70?'cafe':'night';
 if(n.brief)return ['books','cinema','rain','aqua','sea','fest'][+key[4]-3];
 if(n.night)return 'night';
 if(key.startsWith('cake_'))return 'cake';
 if(key.startsWith('cafe_')&&!n.door)return 'cafe';
 return 'street';
}
function applySpotCamera(){
 const s=SPOTS[room]||SPOTS.street;
 const tv=new THREE.Vector3(X(s.x+poseX),UP+s.up,Z(s.y));
 let th=s.theta+poseTurn, ph=s.phi, di=s.dist;
 if(inspecting){
  tv.add(new THREE.Vector3(-Math.sin(s.theta)*1.15,.26,-Math.cos(s.theta)*1.15));
  di=2.15; ph=1.12; th=s.theta+poseTurn*.3;
 }
 activeView=null; camGoal=null;
 target.copy(tv); theta=th; phi=ph; dist=di; updateCamera();
}
/* 近景镜头防穿墙：只对游戏近景（dist<6）从人物向镜头打射线，先撞到建筑就收近；总图/俯视不受影响 */
const camRay=new THREE.Raycaster();let camWalls=null,camCache={k:'',d:0};
function camHit(){
 const k=[target.x,target.y,target.z,theta,phi,dist].map(v=>v.toFixed(2)).join('|');
 if(camCache.k===k)return camCache.d;
 if(!camWalls)camWalls=scene.children.filter(g=>typeof g.name==='string'&&g.name.startsWith('lot:'));
 camRay.set(target,new THREE.Vector3(Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta)));
 camRay.near=0;camRay.far=dist;
 const h=camRay.intersectObjects(camWalls,true).find(r=>r.object.isMesh&&r.object.visible);
 camCache={k,d:h?Math.max(.3,h.distance-.12):dist};
 return camCache.d;
}
updateCamera=function(){
 phi=Math.max(.0001,Math.min(1.48,phi));
 dist=Math.max(.45,Math.min(145,dist));
 scene.fog.near=Math.max(38,dist+12);scene.fog.far=scene.fog.near+54;
 const sp=Math.sin(phi),cp=Math.cos(phi),d=dist<6?camHit():dist;
 camera.position.set(target.x+d*sp*Math.sin(theta),target.y+d*cp,target.z+d*sp*Math.cos(theta));
 camera.lookAt(target);
};
/* 脚底贴地：从人物站位向下打射线，取 0.35 m 以下最高的可踩网格（路面/步道/碎石地） */
const gRay=new THREE.Raycaster();gRay.far=3;const gCache={};
function groundAt(wx,wz){
 const k=wx.toFixed(2)+'|'+wz.toFixed(2);let y=gCache[k];
 if(y===undefined){
  gRay.set(new THREE.Vector3(wx,1.0,wz),new THREE.Vector3(0,-1,0));
  y=null;
  for(const h of gRay.intersectObjects(scene.children,true)){
   const o=h.object;if(!o.isMesh||!o.visible)continue;
   let q=o,bad=false;while(q){if(q===mio||q===fx.group){bad=true;break}q=q.parent}
   if(bad||o===mioShadow)continue;
   if(h.point.y>0.35)continue;
   y=h.point.y;break;
  }
  if(y==null)y=UP+.07;
  gCache[k]=y;
 }
 return y;
}
/* ===== 互动道具（纯 three.js 程序化网格） ===== */
const fx={group:new THREE.Group(),cup:null,umb:null,book:null,jell:null,fire:null};
const _fv=new THREE.Vector3();
function fmat(c,o={}){return new THREE.MeshStandardMaterial({color:c,roughness:.7,...o})}
function fxInit(){
 scene.add(fx.group);
 let g=new THREE.Group();
 g.add(new THREE.Mesh(new THREE.CylinderGeometry(.032,.026,.06,16),fmat('#fffaf0')));
 g.add(new THREE.Mesh(new THREE.CylinderGeometry(.042,.048,.008,16),fmat('#f2e7d2')));
 g.children[0].position.y=.03; g.visible=false; fx.group.add(g); fx.cup=g;
 g=new THREE.Group();
 const can=new THREE.Mesh(new THREE.ConeGeometry(.56,.24,20,1,true),fmat('#3f7f9a',{side:THREE.DoubleSide}));can.position.y=.72;
 const st=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.72,8),fmat('#8a6a4a'));st.position.y=.36;
 g.add(can,st); g.visible=false; fx.group.add(g); fx.umb=g;
 fx.book=new THREE.Mesh(new THREE.BoxGeometry(.15,.2,.03),fmat('#775737'));fx.book.visible=false;fx.group.add(fx.book);
 g=new THREE.Group();
 for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.11,14,10),new THREE.MeshStandardMaterial({color:'#8fd4e0',transparent:true,opacity:.55,emissive:'#2a7f96',emissiveIntensity:.4,roughness:.4}));
  b.position.set((i-1.5)*.28,0,(i%2)*.2-.1);b.scale.y=.55;g.add(b)}
 g.visible=false; fx.group.add(g); fx.jell=g;
 g=new THREE.Group();
 for(let i=0;i<10;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:i%2?'#ffd76a':'#ff9a6a'}));g.add(m)}
 g.visible=false; fx.group.add(g); fx.fire=g;
 for(const item of [fx.cup,fx.book,fx.umb,fx.jell])item.scale.setScalar(UNIT);
}
function jointW(j){
 // Joint matrices are rest-to-pose transforms, not world-space hand positions.
 _fv.set(j===9?-.215:.215,-.065,.721).applyMatrix4(mioUniforms.joints.value[j]);
 return _fv.applyMatrix4(mioInner.matrixWorld);
}
function updateFx(t){
 fx.group.visible=!inspecting&&!walk.on;
 fx.cup.visible=playing==='Sip';
 fx.umb.visible=playing==='ShieldRain';
 fx.book.visible=playing==='PointShelf';
 fx.jell.visible=room==='aqua';
 fx.fire.visible=room==='fest';
 mio.updateMatrixWorld();
 if(fx.cup.visible){jointW(9);fx.cup.position.set(_fv.x,_fv.y+.01,_fv.z)}
 if(fx.umb.visible){jointW(9);fx.umb.position.set(_fv.x,Math.max(_fv.y,mio.position.y+.355+.10-.72*UNIT),_fv.z)}
 if(fx.book.visible){jointW(9);fx.book.position.set(_fv.x,_fv.y,_fv.z)}
 if(fx.jell.visible){const p=mio.position,s=SPOTS[room];fx.jell.position.set(p.x+Math.cos(s.theta)*.19,p.y+.22+Math.sin(t/700)*.014,p.z-Math.sin(s.theta)*.19);fx.jell.rotation.y=t/3000}
 if(fx.fire.visible){const s=SPOTS[room],ph=(t/1200)%1;fx.fire.position.set(X(s.x)+.6,UP+2.2+ph*.6,Z(s.y)-.4);
  fx.fire.children.forEach((m,i)=>{const a=i*Math.PI*2/10,rr=.12+ph*.5;m.position.set(Math.cos(a)*rr,Math.sin(a)*rr,0);m.scale.setScalar(Math.max(.05,1-ph*.7))})}
}
function applyMio(){
 if(!mio)return;
 const s=SPOTS[room]||SPOTS.street;
 const wx=X(s.x+poseX), wz=Z(s.y);
 const gy=groundAt(wx,wz);
 mio.position.set(wx,gy+.004,wz);
 mio.rotation.y=s.theta+poseTurn;
 mio.visible=!inspecting;
 mioShadow.position.set(wx,gy+.008,wz);
 mioShadow.visible=!inspecting;
 mioUniforms.uTint.value.setRGB(gameNight?.60:1.02,gameNight?.66:1.0,gameNight?.86:.98);
}
function gameScene(){
 const n=nodes[key], newRoom=computeRoom(), prior=room;
 dress();room=newRoom; inspecting=false;
 poseX=0; poseTurn=0;
 if(room==='street'){
  if(n.cafe||key.startsWith('glass')){poseX=-.26;poseTurn=.22}
  else if(key.startsWith('shadow')){poseX=.26;poseTurn=-.22}
  else{const j=(Object.keys(nodes).indexOf(key)%5-2);poseTurn=j*.05}
 }else{
  const j=(Object.keys(nodes).indexOf(key)%5-2);poseTurn=j*.04;
 }
 const wantNight=room==='night'||room==='fest';
 if(gameNight!==wantNight){gameNight=wantNight;setNight(wantNight)}
 $('#weather').className='';
 applyMio(); applySpotCamera();
 $('#place').textContent=names[room]||'汐见町';
 $('#react').textContent=room==='night'?'看她的反应':'和澪打招呼';
 $('#hint').textContent='';
 $('#focus').textContent=focusNames[room];
 storyMotion();action=-9000;stamp=performance.now()
 sceneInit=true;
}
function toggleInspect(){
 inspecting=!inspecting;
 $('#focus').textContent=inspecting?'回到澪身边':focusNames[room];
 applyMio(); applySpotCamera();
}
function react(){
 if(inspecting)toggleInspect();
 action=performance.now();
 play(room==='cafe'?'Sip':room==='rain'?'ShieldRain':room==='books'?'PointShelf':room==='cinema'?'Nod':room==='night'?'Shy':'Wave');
 $('#hint').textContent=({books:'“嘘——等出去再笑！”',cinema:'“快看，字幕要到啦！”',rain:'“你听，雨好像小了。”',aqua:'“你也看见那只小伞了吗？”',sea:'“风好大呀！”',fest:'“再靠过来一点！”',night:'澪笑着点了点头。',cafe:'“给你留了靠窗的位置！”',cake:'“快来，草莓要掉下来了！”'})[room]||'“嗨！这边，这边！”';
 clearTimeout(react.timer);react.timer=setTimeout(()=>$('#hint').textContent='',1900);
}
let action=-9000,stamp=0;
function play(name,now=performance.now()){previous=begin?skinData.slice():null;begin=now;playing=name}
function storyMotion(){
 expression=null;
 const name=actionByNode[key]||(key.endsWith('_bye')?'Wave':key.endsWith('_name')?'Bow':key.endsWith('_night')?'Shy':key==='finish'?(score>=70?'Laugh':'Listen'):delta>10?'Laugh':delta>=7?'Nod':delta===4?'Listen':'Nod');
 play(name);
}
function animateMio(t){
 if(!mio)return;
 let elapsed=Math.max(0,t-begin)/1000;
 let clip=clips[playing]||clips.Idle,f=elapsed*12;
 if(playing==='Walk'&&clips.Walk&&walk.on){clip=clips.Walk;f=(walk.phase||0)%(clip.length-1)}
 else if(clip&&f>=clip.length-1){f=(f-clip.length+1)%(clips.Idle.length-1);clip=clips.Idle}
 if(!clip)return;
 let i=Math.floor(f),a=clip[i],b=clip[i+1]||a,u=f-i,mix=previous?Math.min(1,elapsed/.16):1;
 for(let k=0;k<323;k++)skinData[k]=(a[k]+(b[k]-a[k])*u)*mix+(previous?previous[k]*(1-mix):0);
 for(let j=0;j<20;j++)mioUniforms.joints.value[j].fromArray(skinData,j*16);
 mioUniforms.uTime.value=t/1000;
 const rest=clip===clips.Idle?Math.min(1,Math.max(0,elapsed*12-clips[playing].length+1)/4):0;
 const mood=.14;
 mioUniforms.uFace.value.set(...(expression||[skinData[320]+rest*(mood-.2),skinData[321],skinData[322]+rest*.12]));
}
let lastLoop=0;
function gameLoop(t){requestAnimationFrame(gameLoop);if(mio){const dt=Math.min(.05,Math.max(0,(t-lastLoop)/1000));lastLoop=t;stepWalk(t);animateMio(t);updateFx(t);updateDoor(dt)}}

/* 交互绑定（沿用 v06 的交互口径） */
$('#focus').onclick=toggleInspect;
$('#react').onclick=react;
canvas.addEventListener('pointerdown',e=>{gameLoop.dx=e.clientX;gameLoop.dy=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!walk.on&&gameLoop.dx!=null&&Math.hypot(e.clientX-gameLoop.dx,e.clientY-gameLoop.dy)<6)react();gameLoop.dx=null});
document.addEventListener('keydown',e=>{if(e.repeat||document.querySelector('dialog[open]'))return;if(e.code==='KeyR')applySpotCamera();if(e.code==='KeyF')toggleInspect();if(e.code==='KeyE')react();if(e.code==='KeyM')$('#motions').click()});
$('#motions').onclick=()=>{for(const b of $('#faces').children)b.setAttribute('aria-pressed',String(faces[b.textContent]===expression));$('#motionMenu').showModal()};
$('#closeMoves').onclick=()=>$('#motionMenu').close();
const faces={'剧情自动':null,'浅笑':[.56,.07,.24],'眯眼笑':[1,1,.42],'惊讶':[-.63,0,1],'若有所思':[-.55,.21,-.85],'俏皮':[.92,.34,.84]};
for(const [label,face] of Object.entries(faces))button($('#faces'),label,()=>{expression=face;$('#motionMenu').close();if(inspecting)toggleInspect()});
for(const [id,label] of Object.entries(clipNames))button($('#moveList'),label,()=>{$('#motionMenu').close();if(inspecting)toggleInspect();play(id)});
function endClip(){}
/* 真开门：在咖啡店立面上放一扇可绕铰链转动的门（原门视频已删除） */
let cafeDoor=null,doorAngle=0;
function makeCafeDoor(){
 if(cafeDoor)return;
 const b=buildings.find(o=>o.key==='cafe');if(!b)return;
 const w=b.gate,h=.42,g=new THREE.Group();
 g.position.set(X(b.door[0])+.008,UP+.004,Z(b.door[1]));
 g.rotation.y=Math.PI/2;
 const hinge=new THREE.Group();hinge.position.x=w/2;g.add(hinge);
 const panel=new THREE.Mesh(new THREE.BoxGeometry(w,h,.014),fmat('#5d4738',{roughness:.78}));
 panel.position.set(-w/2,h/2,0);hinge.add(panel);
 const glass=new THREE.Mesh(new THREE.BoxGeometry(w*.62,h*.40,.004),fmat('#bfe0ea',{roughness:.25}));
 glass.position.set(-w/2,h*.70,.010);hinge.add(glass);
 const knob=new THREE.Mesh(new THREE.SphereGeometry(.011,10,8),fmat('#e2c675',{roughness:.35}));
 knob.position.set(-w*.14,h*.48,.014);hinge.add(knob);
 scene.add(g);cafeDoor={hinge,w,h};
}
function updateDoor(dt){
 if(!cafeDoor)return;
 const target=nodes[key]&&nodes[key].door?1:0;
 doorAngle+=(target-doorAngle)*Math.min(1,dt*3.6);
 cafeDoor.hinge.rotation.y=doorAngle*1.75;
}
canvas.id='world';document.body.classList.add('game');

async function bootGame(){
 try{
  await initMio();
  makeCafeDoor();
  begin=performance.now();
  resume();
  $('#loading').hidden=true;
  document.title='汐见町 · 夏日相册 V1';
  window.__gameReady=true;
  requestAnimationFrame(gameLoop);
  window.__walk=()=>{const keys=Object.keys(nodes);let errs=0;for(const k of keys){try{visit(k)}catch(e){errs++;console.error(e)}}start();let steps=0;while(steps<80){const n=nodes[key];if(n.choices)select(0);else if(n.next)visit(n.next);else break;steps++}return {nodes:keys.length,errs,end:key,score,room}};
  window.__snapPlaces=()=>Object.keys(SPOTS).map(r=>({r,x:X(SPOTS[r].x),z:Z(SPOTS[r].y)}));
 }catch(e){$('#loading').textContent='载入失败：'+e.message;document.title='ERR '+e.message;console.error(e)}
}
bootGame();
