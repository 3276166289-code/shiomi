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
 fest:{x:19.65,y:7.02,theta:0.18,dist:1.55,phi:1.28,up:.17},
};
const actionByNode={
 open:'LookAround',hello:'Bow',laugh:'Laugh',notice:'Curious',quiet:'Shy',wish:'Present',invite:'Curious',
 glass:'Present',glass_q:'Curious',glass_fun:'Laugh',glass_two:'Nod',glass_end:'Surprise',
 shadow:'Present',shadow_q:'Curious',shadow_hat:'Laugh',shadow_two:'Nod',shadow_end:'Surprise',
 cafe_door:'PushDoor',cafe_seat:'Sip',cafe_clink:'Laugh',cafe_heart:'Shy',cafe_sound:'Listen',cafe_cicada:'Nod',cafe_air:'Curious',
 cake_start:'Wave',cake_plate:'Curious',cake_clue:'Nod',cake_slice:'Surprise',cake_photo:'Present',cake_sleep:'Laugh',cake_pair:'Laugh',
 date_walk:'Bow',date_end:'Shy',test3:'PointShelf',test4:'Present',test5:'ShieldRain',test6:'LookAround',test7:'Surprise',test8:'Wave'
};
const clipNames={Idle:'自然呼吸',Wave:'挥手问候',Nod:'点头回应',Curious:'好奇歪头',Laugh:'眯眼笑',Bow:'欠身致意',Present:'抬手介绍',LookAround:'左右张望',Shy:'低头浅笑',Surprise:'惊讶抬手',Listen:'安静倾听',PushDoor:'推门',Sip:'端杯轻啜',PointShelf:'指向书架',ShieldRain:'抬臂遮雨',Climb:'上台阶',Sit:'坐着看风景'};
const clips=window.__MOTION_DATA__||__MOTION_JSON__;
let room='',inspecting=false,gameNight=null,sceneInit=false,poseX=0,poseTurn=0;
let skinData=new Float32Array(323),playing='Idle',begin=0,previous=null,expression=null;
let mio=null,mioInner=null,mioUniforms=null,mioShadow=null;
const MIO_VS=`
uniform mat4 joints[20];
uniform float uTime;
uniform vec3 uFace;
attribute vec4 aCol;
attribute vec3 aBind;
attribute float aTag;
varying vec3 vC,vN,vW; varying float vTag;
void main(){
 vec3 p=position; vec3 nrm=normal; float tg=aTag;
 if(abs(tg-2.0)<0.5){p.z+=uFace.x*(abs(p.x)*0.34-0.0022);p.x*=1.0+uFace.x*0.19;p.y-=0.00085*uFace.x;}
 if(abs(tg-4.0)<0.5)p.z+=uFace.z*(0.0045+0.11*(abs(p.x)-0.04));
 if(abs(tg-3.0)<0.5){float shut=max(uFace.y,1.0-smoothstep(0.018,0.117,abs(mod(uTime,3.87)-0.18)));p.z=mix(p.z,1.4839+0.033*(p.z-1.4839)+9.0*pow(abs(abs(p.x)-0.04),2.0),shut);}
 int ia=int(aBind.x+0.5); int ib=int(aBind.y+0.5); float bl=aBind.z;
 mat4 M=mat4(0.0);
 for(int k=0;k<20;k++){ if(k==ia) M+=joints[k]*bl; if(k==ib) M+=joints[k]*(1.0-bl); }
 vec3 lp=(M*vec4(p,1.0)).xyz; vec3 ln=normalize(mat3(M)*nrm);
 // Carry all skirt layers with the same front/back leg envelope.
 if(abs(tg-5.0)<0.5){
   float h=1.0-smoothstep(.36,.85,p.z);
   vec4 probe=vec4(0.,0.,p.z,1.);
   float knee=smoothstep(.37,.51,p.z);
   float left=mix((joints[11]*probe).y,(joints[10]*probe).y,knee)-(joints[1]*probe).y;
   float right=mix((joints[18]*probe).y,(joints[17]*probe).y,knee)-(joints[1]*probe).y;
   lp.y+=h*mix(min(0.,min(left,right)),max(0.,max(left,right)),smoothstep(-.14,.14,p.y))*.78;
   // Only bend over the lap when both thighs lift together.
   float seated=smoothstep(.48,.96,min(joints[10][2].y,joints[17][2].y));
   float fold=max(0.,.48-p.z);
   vec3 lap=(joints[10]*vec4(p.x,p.y*.72,max(p.z,.48),1.)).xyz;
   lap.y-=fold*.75;lap.z-=fold*.72;
   lp=mix(lp,lap,seated*(1.-smoothstep(.715,.91,p.z)));
 }
 vec4 wp=modelMatrix*vec4(lp,1.0);
 vW=wp.xyz; vN=normalize(mat3(modelMatrix)*ln); vC=aCol.rgb; vTag=tg;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`;
/* PBR-ish character shading: hemisphere ambient + warm key (wrapped) + cool fill + rim + hair/eye spec, ACES tonemap. */
const MIO_FS=`precision highp float;
uniform vec3 uSunDir,uSunCol,uSkyCol,uGroundCol,uFillDir,uFillCol,uRimCol,uTint;
uniform float uSpec,uExp;
varying vec3 vC,vN,vW; varying float vTag;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
 vec3 N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(uSunDir);
 float wrap=clamp((dot(N,L)+0.32)/1.32,0.0,1.0);
 float up=clamp(N.y*0.5+0.5,0.0,1.0);
 vec3 hemi=mix(uGroundCol,uSkyCol,up);
 float rim=pow(1.0-clamp(dot(N,V),0.0,1.0),2.4);
 float eye=step(2.5,vTag)*step(vTag,3.5);
 float brow=step(3.5,vTag)*step(vTag,4.5);
 float dark=1.0-clamp(dot(vC,vec3(0.30)),0.0,1.0);
 vec3 H=normalize(L+V);
 float sp=pow(max(dot(N,H),0.0),mix(26.0,68.0,clamp(dark+brow,0.0,1.0)));
 vec3 col=vC*(hemi+uSunCol*wrap*0.90+uFillCol*max(dot(N,normalize(uFillDir)),0.0));
 col+=uRimCol*rim*(0.30+0.70*up)*(0.30+0.70*vC);
 col+=uSunCol*sp*uSpec*(0.30+0.55*dark+0.75*eye+0.45*brow);
 col*=uTint;
 col=aces(col*uExp);
 gl_FragColor=vec4(pow(col,vec3(1.0/2.2)),1.0);
}`;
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
 const outfits=__WARDROBE__;
 for(const [i,data] of outfits.entries()){
  window.__shiomiLaunch.set(53+12*i,'正在整理服装　'+(i+1)+' / '+outfits.length);
  await window.__shiomiLaunch.paint();
  wardrobe.push(await unpackOutfit(data));
 }
 const geo=wardrobe[0];
 mioUniforms={joints:{value:Array.from({length:20},()=>new THREE.Matrix4())},uTime:{value:0},uFace:{value:new THREE.Vector3(.2,.05,.2)},uTint:{value:new THREE.Color(1,1,1)},uSunDir:{value:new THREE.Vector3(.35,.80,.55).normalize()},uSunCol:{value:new THREE.Color(1.0,1.0,1.06)},uSkyCol:{value:new THREE.Color(.40,.50,.66)},uGroundCol:{value:new THREE.Color(.28,.25,.21)},uFillDir:{value:new THREE.Vector3(-.6,.3,-.5).normalize()},uFillCol:{value:new THREE.Color(.22,.28,.40)},uRimCol:{value:new THREE.Color(.55,.52,.46)},uSpec:{value:.34},uExp:{value:1.14}};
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
 if(key==='finish')return score>=GOOD_END?'cafe':'night';
 if(n.stage)return n.stage==='diner'?'rain':n.stage;
 const a=actIdx();
 if(a)return ['books','cinema','rain','aqua','sea','fest'][a-3];
 if(n.brief)return ['books','cinema','rain','aqua','sea','fest'][+key[4]-3];
 if(n.night)return 'night';
 if(key.startsWith('cake_'))return 'cake';
 if(key.startsWith('cafe_')&&!n.door)return 'cafe';
 return 'street';
}
/* 光照预设：午后 / 黄昏 / 雨 / 夜 / 祭典（P2-6） */
const GRADES={
 afternoon:{night:false,expo:1.18},
 dusk:{night:false,expo:1.08,sun:.5,sunCol:'#ffb070',hemi:.9,fog:'#efb488',bg:'#efb488'},
 rain:{night:false,expo:1.02,sun:.12,sunCol:'#c9d6e0',hemi:1.04,fog:'#a7b9c2',bg:'#a7b9c2'},
 night:{night:true,expo:1.18},
 fest:{night:true,expo:1.30,fog:'#0c1830',bg:'#0c1830'}
};
let gradeCur='';
function gradeKind(n){
 if(n&&n.grade&&GRADES[n.grade])return n.grade;
 if(key==='finish')return score>=GOOD_END?'afternoon':'night';
 const r=computeRoom();
 if(r==='night')return 'night';
 if(r==='fest')return 'fest';
 if(r==='rain')return 'rain';
 if(r==='books'||r==='cinema'||r==='cafe'||r==='cake')return 'afternoon';
 if(r==='aqua'||actIdx())return 'dusk';
 return 'afternoon';
}
const stormSky=canvasTex(16,256,(g,w,h)=>{
 const a=g.createLinearGradient(0,0,0,h);
 a.addColorStop(0,'#425566');a.addColorStop(.43,'#738796');a.addColorStop(.52,'#bacbd2');a.addColorStop(1,'#92aeb6');
 g.fillStyle=a;g.fillRect(0,0,w,h);
});
function setGrade(kind){
 kind=GRADES[kind]?kind:'afternoon';
 const g=GRADES[kind],wantNight=!!g.night;
 if(gradeCur===kind)return;
 gradeCur=kind;gameNight=wantNight;
 setNight(wantNight);
 const wet=kind==='rain';
 seaMat.uniforms.uStorm.value=+wet;
 scene.fog.near=wet?3.8:38;scene.fog.far=wet?23:92;
 if(wet){skyMat.map=stormSky;skyMat.needsUpdate=true;fill.intensity=.14}
 renderer.toneMappingExposure=g.expo||1.18;
 if(kind==='dusk'){sun.intensity=g.sun;sun.color.set(g.sunCol);hemi.intensity=g.hemi;scene.fog.color.set(g.fog);scene.background.set(g.bg)}
 else if(kind==='rain'){sun.intensity=g.sun;sun.color.set(g.sunCol);hemi.intensity=g.hemi;hemi.color.set('#e6eef2');hemi.groundColor.set('#7f8c8a');scene.fog.color.set(g.fog);scene.background.set(g.bg)}
 else if(kind==='fest'){scene.fog.color.set(g.fog);scene.background.set(g.bg)}
 document.body.dataset.grade=kind;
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
 const k=[target.x,target.y,target.z,theta,phi,dist].map(v=>v.toFixed(4)).join('|');
 if(camCache.k===k)return camCache.d;
 if(!camWalls)camWalls=scene.children.filter(g=>typeof g.name==='string'&&g.name.startsWith('lot:'));
 camRay.set(target,new THREE.Vector3(Math.sin(phi)*Math.sin(theta),Math.cos(phi),Math.sin(phi)*Math.cos(theta)));
 camRay.near=0;camRay.far=dist;
 const h=camRay.intersectObjects(camWalls,true).find(r=>r.object.isMesh&&r.object.visible);
 camCache={k,d:h?Math.max(.025,h.distance-.065):dist};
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
 /* V9 二层：walk.floor=1 时把射线起点/允许高度抬到二层，命中露台面 */
 if(onPier(wx+18,13-wz))return .54;
 const fl=(typeof walk!=='undefined'&&walk.floor)?1:0;
 const ceil=Math.max(.35+fl*1.0,(typeof walk!=='undefined'&&walk.groundCeil)||0);
 const k=wx.toFixed(2)+'|'+wz.toFixed(2)+'|'+ceil.toFixed(2);let y=gCache[k];
 if(y===undefined){
  gRay.set(new THREE.Vector3(wx,ceil+.65,wz),new THREE.Vector3(0,-1,0));
  y=null;
  for(const h of gRay.intersectObjects(scene.children,true)){
   const o=h.object;if(!o.isMesh||!o.visible||o.userData.noFooting)continue;
   let q=o,bad=false;while(q){if(q===mio||q===fx.group){bad=true;break}q=q.parent}
   if(bad||o===mioShadow)continue;
   if(h.point.y>ceil)continue;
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
 // Origin at the palm. The shaft runs through the grip to the crown.
 const cloth=fmat('#203044',{side:THREE.DoubleSide}),metal=fmat('#a1a8af'),wood=fmat('#79482d');
 const profile=[[0,.86],[.18,.843],[.36,.796],[.49,.725],[.57,.625]];
 const can=new THREE.Mesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),12),cloth);
 g.add(can);
 function pole(r,h,y,m){
  const part=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),m);
  part.position.y=y;g.add(part);
 }
 pole(.007,.88,.445,metal);pole(.016,.162,-.012,wood);pole(.012,.042,.879,wood);
 for(let i=0;i<12;i++){
  const rib=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(profile.map(([x,y])=>new THREE.Vector3(0,y-.005,x))),12,.003,5,false),metal);
  rib.rotation.y=i*Math.PI/6;g.add(rib);
 }
 g.visible=false; fx.group.add(g); fx.umb=g;
 fx.book=new THREE.Mesh(new THREE.BoxGeometry(.15,.2,.03),fmat('#775737'));fx.book.visible=false;fx.group.add(fx.book);
 g=new THREE.Group();
 for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.11,14,10),new THREE.MeshStandardMaterial({color:'#8fd4e0',transparent:true,opacity:.55,emissive:'#2a7f96',emissiveIntensity:.4,roughness:.4}));
  b.position.set((i-1.5)*.28,0,(i%2)*.2-.1);b.scale.y=.55;g.add(b)}
 g.visible=false; fx.group.add(g); fx.jell=g;
 g=new THREE.Group();
 for(let i=0;i<18;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:i%3===0?'#ffe18a':i%3===1?'#ffb45f':'#ff8d58'}));g.add(m)}
 g.visible=false; fx.group.add(g); fx.fire=g;
 for(const item of [fx.cup,fx.book,fx.umb,fx.jell])item.scale.setScalar(UNIT);
}
function jointW(j){
 // Joint matrices are rest-to-pose transforms, not world-space hand positions.
 _fv.set(j===9?-.215:.215,-.065,.721).applyMatrix4(mioUniforms.joints.value[j]);
 return _fv.applyMatrix4(mioInner.matrixWorld);
}
function attachUmbrella(){
 mio.updateMatrixWorld(true);
 fx.umb.position.copy(jointW(9));
 fx.umb.quaternion.copy(mio.quaternion).multiply(umbrellaTilt);
}
const umbrellaTilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.22,0,-.13));
function updateFx(t){
 fx.group.visible=!inspecting&&!walk.on;
 fx.cup.visible=playing==='Sip';
 fx.umb.visible=playing==='ShieldRain';
 fx.book.visible=playing==='PointShelf';
 fx.jell.visible=room==='aqua';
 fx.fire.visible=room==='fest';
 mio.updateMatrixWorld();
 if(fx.cup.visible){jointW(9);fx.cup.position.set(_fv.x,_fv.y+.01,_fv.z)}
 if(fx.umb.visible)attachUmbrella();
 if(fx.book.visible){jointW(9);fx.book.position.set(_fv.x,_fv.y,_fv.z)}
 if(fx.jell.visible){const p=mio.position,s=SPOTS[room];fx.jell.position.set(p.x+Math.cos(s.theta)*.19,p.y+.22+Math.sin(t/700)*.014,p.z-Math.sin(s.theta)*.19);fx.jell.rotation.y=t/3000}
 if(fx.fire.visible){const s=SPOTS[room],ph=(t/1200)%1;fx.fire.position.set(X(s.x-.38),UP+.58+ph*.08,Z(s.y+.42));
  fx.fire.children.forEach((m,i)=>{const a=i*Math.PI*2/18+(i%2)*.17,rr=(.014+ph*.04)*(.45+.55*((i*7)%5)/4);m.position.set(Math.cos(a)*rr,Math.sin(a)*rr,0);m.scale.setScalar(Math.max(.25,.7-ph*.4))})}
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
  const U=mioUniforms,ng=!!gameNight;
 U.uSunCol.value.setRGB(ng?.30:.80,ng?.36:.76,ng?.55:.70); U.uSkyCol.value.setRGB(ng?.12:.30,ng?.16:.38,ng?.27:.52); U.uGroundCol.value.setRGB(ng?.07:.20,ng?.09:.18,ng?.13:.15);
 U.uFillCol.value.setRGB(ng?.06:.12,ng?.09:.16,ng?.15:.24); U.uRimCol.value.setRGB(ng?.16:.26,ng?.20:.25,ng?.30:.23); U.uSpec.value=ng?.45:.26; U.uExp.value=ng?.95:.98; U.uTint.value.setRGB(ng?.95:1.0,ng?.97:1.0,1.0);
 if(gradeCur==='dusk'){U.uTint.value.setRGB(1.06,.94,.86);U.uSunCol.value.setRGB(.90,.68,.48)}
 else if(gradeCur==='rain'){U.uTint.value.setRGB(.92,.96,1.0);U.uSunCol.value.setRGB(.50,.58,.66);U.uSkyCol.value.setRGB(.30,.36,.42)}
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
 setGrade(gradeKind(n));
 applyMio(); applySpotCamera();
 stageSet();
 if(gameScene.lastKey!==key){
  gameScene.lastKey=key;
 }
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
 applyMio(); applySpotCamera(); stageSet();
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
 const name=actionByNode[key]||(key.endsWith('_bye')?'Wave':key.endsWith('_name')?'Bow':key.endsWith('_night')?'Shy':key==='finish'?(score>=GOOD_END?'Laugh':'Listen'):delta>10?'Laugh':delta>=7?'Nod':delta===4?'Listen':'Nod');
 play(name);
}
// Two-link legs in character metres. A planted ankle stays on its tread while
// the other swings two risers, clearing the nosing before moving forward.
function stairPose(data,s){
 const {phase,dir,run,rise,count,level}=s;
 const n=Math.floor(phase),u=phase-n,feet=[];
 const clamp=i=>Math.max(0,Math.min(count,i));
 const ease=(a,b)=>THREE.MathUtils.smoothstep(u,a,b);
 const swing=dir>0?ease(.18,.94):ease(.06,.82);
 const height=ease(0,.63);
 for(let j=0;j<2;j++){
   const stance=(n%2)===j;
   const tread=stance?n+.5:n-.5+2*swing;
   const floor=stance?n+1:clamp(n)+(clamp(n+2)-clamp(n))*height;
   const lift=stance?0:.078*Math.sin(Math.PI*u);
   feet.push({y:-(tread-phase)*run*dir/UNIT+.018,z:(floor-level)*rise/UNIT+lift});
 }
 // Settle the pelvis just enough to keep each shin within reach.
 const drop=Math.min(0,...feet.map(f=>f.z+Math.sqrt(Math.max(.01,.739**2-f.y*f.y))-.74));
 for(let j=0;j<20;j++)data[16*j+14]+=drop;
 function joint(id,angle,py,pz,y,z){
   const k=16*id,c=Math.cos(angle),s=Math.sin(angle);
   data.fill(0,k,k+16);data[k]=data[k+15]=1;
   data[k+5]=data[k+10]=c;data[k+6]=s;data[k+9]=-s;
   data[k+13]=y-c*py+s*pz;data[k+14]=z-s*py-c*pz;
 }
 feet.forEach((foot,j)=>{
   const id=10+7*j,hip=.83+drop,ankle=.09+foot.z,down=hip-ankle;
   const mid=Math.atan2(foot.y,down);
   const bend=Math.acos(Math.min(1,Math.hypot(foot.y,down)/.74));
   const thigh=mid-bend;
   joint(id,thigh,0,.83,0,hip);
   joint(id+1,mid+bend,0,.46,.37*Math.sin(thigh),hip-.37*Math.cos(thigh));
   joint(id+2,0,0,.09,foot.y,ankle);
 });
}
function animateMio(t){
 if(!mio)return;
 let elapsed=Math.max(0,t-begin)/1000;
 let clip=clips[playing]||clips.Idle,f=elapsed*12;
 const wc=(wardrobe[2]===mioInner.geometry&&clips.WalkC3)?clips.WalkC3:clips.Walk;
 if(playing==='Walk'&&clips.Walk&&(walk.on||(typeof companionActive==='function'&&companionActive()))){clip=wc;f=(walk.phase||0)%(clip.length-1)}
 else if(playing==='Climb'&&clips.Climb&&typeof walk!=='undefined'&&walk.tread){clip=clips.Climb;f=(walk.tread.phase*.5%1)*(clip.length-1)}
 else if(playing==='Sit'&&clips.Sit&&typeof walk!=='undefined'&&(walk.ride||window.__storyRideOn)){clip=clips.Sit;f=0}
 else if(clip&&f>=clip.length-1){f=(f-clip.length+1)%(clips.Idle.length-1);clip=clips.Idle}
 if(!clip)return;
 let i=Math.floor(f),a=clip[i],b=clip[i+1]||a,u=f-i,mix=previous?Math.min(1,elapsed/.16):1;
 for(let k=0;k<323;k++)skinData[k]=(a[k]+(b[k]-a[k])*u)*mix+(previous?previous[k]*(1-mix):0);
 if(playing==='Climb'&&walk.tread)stairPose(skinData,walk.tread);
 for(let j=0;j<20;j++)mioUniforms.joints.value[j].fromArray(skinData,j*16);
 mioUniforms.uTime.value=t/1000;
 const rest=clip===clips.Idle?Math.min(1,Math.max(0,elapsed*12-clips[playing].length+1)/4):0;
 const mood=.14;
 mioUniforms.uFace.value.set(...(expression||[skinData[320]+rest*(mood-.2),skinData[321],skinData[322]+rest*.12]));
}
let lastLoop=0;
// Reduce only the 3D drawing buffer on sustained slow frames. Keep HUD text at native resolution.
let frameSamples=0, frameTotal=0;
function fitWorldResolution(ms){
 if(document.hidden || ms<=0 || ms>600 || $('#mgLayer'))return;
 frameTotal+=ms;
 if(++frameSamples<24)return;
 const avg=frameTotal/frameSamples;
 frameTotal=frameSamples=0;
 const ratio=renderer.getPixelRatio();
 const floor=Math.min(devicePixelRatio,Math.max(.45,Math.min(1,900/innerWidth)));
 if(avg>56 && ratio>floor+.01)renderer.setPixelRatio(Math.max(floor,ratio*.76));
}
function gameLoop(t){requestAnimationFrame(gameLoop);if(mio){fitWorldResolution(t-lastLoop);const dt=Math.min(.05,Math.max(0,(t-lastLoop)/1000));lastLoop=t;stepWalk(t);townAtlas(t);animateMio(t);updateFx(t);townRain.update(dt);updateDoor(dt)}}

/* 交互绑定（沿用 v06 的交互口径） */
$('#focus').onclick=toggleInspect;
$('#react').onclick=react;
canvas.addEventListener('pointerdown',e=>{gameLoop.dx=e.clientX;gameLoop.dy=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!walk.on&&gameLoop.dx!=null&&Math.hypot(e.clientX-gameLoop.dx,e.clientY-gameLoop.dy)<6)react();gameLoop.dx=null});
document.addEventListener('keydown',e=>{if(e.repeat||document.querySelector('dialog[open]'))return;if(e.code==='KeyR')applySpotCamera();if(e.code==='KeyF')toggleInspect();if(e.code==='KeyE')react();if(e.code==='KeyM')$('#motions').click()});
$('#motions').onclick=()=>{for(const b of $('#faces').children)b.setAttribute('aria-pressed',String(faces[b.textContent]===expression));$('#motionMenu').showModal();$('#motionMenu').scrollTop=0};
$('#closeMoves').onclick=()=>$('#motionMenu').close();
const faces={'剧情自动':null,'浅笑':[.56,.07,.24],'眯眼笑':[1,1,.42],'惊讶':[-.63,0,1],'若有所思':[-.55,.21,-.85],'俏皮':[.92,.34,.84]};
for(const [label,face] of Object.entries(faces))button($('#faces'),label,()=>{expression=face;$('#motionMenu').close();if(inspecting)toggleInspect()});
for(const [id,label] of Object.entries(clipNames))button($('#moveList'),label,()=>{$('#motionMenu').close();if(inspecting)toggleInspect();play(id)});
function endClip(){}
/* ===== P1-B 剧情室内舞台：同源 iframe 作背景；file:// 跨源时由房间页按 ?stage=1 自行取景并 postMessage 就绪 ===== */
const STAGE_SHOT={
 cafe:{angle:.62,pitch:.30,zoom:.92}, cake:{angle:-.55,pitch:.32,zoom:.95},
 books:{angle:.55,pitch:.28,zoom:.90}, cinema:{angle:0,pitch:.26,zoom:.86},
 diner:{angle:.50,pitch:.30,zoom:.95}, aqua:{angle:.12,pitch:.22,zoom:.80}
};
const STAGE_PRE={books:'cinema',cinema:'diner',diner:'aqua'};
const stage={want:'',ready:'',frame:null,timer:0,pre:null,failed:'',loadedUrl:''};
let __render0=null;
function townPause(on){if(!__render0)__render0=renderer.render;renderer.render=on?function(){}:__render0}
function stageUrl(r,pre){
 const s=STAGE_SHOT[r]||{};
 return 'rooms_v4/'+r+'.html?outfit='+(dateIndex()+1)+(pre?'&pre=1':'')+'&stage=1&a='+(s.angle??.35)+'&p='+(s.pitch??.3)+'&z='+(s.zoom??1);
}
function stageInject(w){
 try{
  const d=w&&w.document;if(!d)return;
  if(d.getElementById('stageStyle'))return;
  const st=d.createElement('style');st.id='stageStyle';
  st.textContent='html,body{background:#d9d2c3!important}header,aside,footer,details,#msg{display:none!important}canvas{cursor:default!important}';
  (d.head||d.documentElement).append(st);
 }catch(e){}
}
function stageShot(r,w){
 const s=STAGE_SHOT[r]||{angle:.35,pitch:.3,zoom:1};
 try{
  w.eval('if(typeof view==="function")view(0);angle='+s.angle+';pitch='+s.pitch+';zoom='+s.zoom+';if(typeof draw==="function")draw();');
 }catch(e){}
}
function stageDone(r){
 if(stage.ready===r||stage.want!==r)return;
 stage.ready=r;clearTimeout(stage.timer);stage.timer=0;stage.failed='';
 const w=stage.frame&&stage.frame.contentWindow;
 if(w){stageInject(w);stageShot(r,w)}
 const el=$('#storyStage');if(el)el.classList.add('on');
}
window.addEventListener('message',e=>{
 const f=stage.frame;
 if(f&&e.source===f.contentWindow&&e.data&&e.data.roomReady&&stage.want&&e.data.roomReady===stage.want){
  stage.loadedUrl=f.dataset.src||'';stageDone(stage.want);
 }
});
function stageHide(){
 const el=$('#storyStage');
 stage.want='';stage.ready='';
 clearTimeout(stage.timer);stage.timer=0;
 if(el){el.hidden=true;el.classList.remove('on')}
 document.body.classList.remove('staged');
 townPause(false);
 if(stage.pre){try{stage.pre.remove()}catch(e){}stage.pre=null}
}
function stageFail(r){
 clearTimeout(stage.timer);stage.timer=0;stage.failed=r;stage.ready='';stage.want='';
 const el=$('#storyStage');if(el){el.hidden=true;el.classList.remove('on')}
 document.body.classList.remove('staged');
 townPause(false);
 const h=$('#hint');if(h&&!h.textContent){h.textContent='室内场景没来得及打开，先留在门外看看。';setTimeout(()=>{if(h.textContent==='室内场景没来得及打开，先留在门外看看。')h.textContent=''},2400)}
}
function stagePreload(r){
 if(!r||stage.pre||!STAGE_PRE[r])return;
 const f=document.createElement('iframe');f.hidden=true;f.setAttribute('aria-hidden','true');f.src=stageUrl(STAGE_PRE[r],1);
 f.style.cssText='position:absolute;width:1px;height:1px;left:-9999px;opacity:0;pointer-events:none;border:0';
 document.body.append(f);stage.pre=f;
}
function stageSet(){
 const el=$('#storyStage');if(!el)return;
 const n=nodes[key];
 const want=(typeof walk!=='undefined'&&walk.on)||inspecting||!n||!n.stage?'':n.stage;
 if(!want){if(!el.hidden)stageHide();return}
 if(stage.failed===want)return;
 if(stage.want===want)return;
 const r=want;
 stage.want=r;stage.ready='';stage.failed='';
 clearTimeout(stage.timer);
 if(stage.pre){try{stage.pre.remove()}catch(e){}stage.pre=null}
 el.hidden=false;el.classList.remove('on');
 document.body.classList.add('staged');
 townPause(true);
 const f=stage.frame=$('#stageFrame');
 const url=stageUrl(r);
 stagePreload(r);
 if(f.dataset.src===url&&stage.loadedUrl===url){
  stage.timer=setTimeout(()=>{if(stage.want===r&&stage.ready!==r)stageDone(r)},60);
  return;
 }
 stage.timer=setTimeout(()=>{if(stage.want===r&&stage.ready!==r)stageFail(r)},9000);
 f.onload=()=>{
  if(stage.want!==r)return;
  stage.loadedUrl=url;
  const w=f.contentWindow;stageInject(w);
  try{
   const wait=()=>{
    if(stage.want!==r)return;
    if(w&&typeof w.view==='function'){
     stageInject(w);stageShot(r,w);
     setTimeout(()=>{if(stage.want===r&&stage.ready!==r)stageDone(r)},280);
    }else setTimeout(wait,80);
   };
   wait();
  }catch(e){ // file:// 下 iframe 跨源：房间页自行取景，等它 postMessage 就绪
   clearTimeout(stage.timer);
   stage.timer=setTimeout(()=>{if(stage.want===r&&stage.ready!==r)stageFail(r)},6000);
  }
 };
 if(f.dataset.src!==url){f.dataset.src=url;stage.loadedUrl='';f.src=url}
}
$('#snap').onclick=()=>{
 const h=$('#hint');
 if(!(walk.on||inspecting)){$('#motionMenu').close();h.textContent='先按 G 自由漫游（或 F 观察），再回来和她合影。';clearTimeout($('#snap').t);$('#snap').t=setTimeout(()=>{if(h.textContent.startsWith('先按 G'))h.textContent=''},2200);return}
 try{
  renderer.render(scene,window.shiomiRideCamera?.(camera) || camera);
  const src=canvas.toDataURL('image/jpeg',.9);
  photos.push({src,name:'和澪的合影 · '+(clipNames[playing]||'自然呼吸'),pose:playing});
  $('#motionMenu').close();
  h.textContent='已收进「我的街拍」 · 手机 → 相册查看。';clearTimeout($('#snap').t);$('#snap').t=setTimeout(()=>{if(h.textContent.startsWith('已收进'))h.textContent=''},2400);
 }catch(e){h.textContent='这次没拍成，再按一次试试。'}
};
/* 门扇共用地块的铰链，保留咖啡店剧情开门。 */
const shopDoors=[];
function initShopDoors(){
 for(const b of buildings){
  const g=scene.getObjectByName('entrance:'+b.key);
  if(g)shopDoors.push({key:b.key,leaves:g.children.filter(o=>o.isGroup),angle:0});
 }
}
function updateDoor(dt){
 for(const d of shopDoors){
  const open=walk.on?walk.inside===d.key&&performance.now()<walk.in?.doorUntil:d.key==='cafe'&&nodes[key]?.door;
  d.angle+=((open?1:0)-d.angle)*(1-Math.exp(-8*dt));
  for(const leaf of d.leaves)leaf.rotation.y=(leaf.name==='right'?1:-1)*1.43*d.angle;
 }
}
canvas.id='world';document.body.classList.add('game');
async function bootGame(){
 try{
  const intro=window.__shiomiLaunch;
  await intro.paint();
  await initMio();
  intro.set(89,'正在读取相册与进度');
  await intro.paint();
  initShopDoors();
  begin=performance.now();
  resume();
  intro.set(96,'正在绘制第一帧');
  await intro.paint();
  animateMio(performance.now());
  renderer.render(scene,camera);
  if(!await intro.finish())return;
  document.title='汐见町 · 夏日相册 V1.1.8';
  window.__gameReady=true;
  requestAnimationFrame(gameLoop);
  window.__walk=()=>{const keys=Object.keys(nodes);let errs=0;for(const k of keys){try{visit(k)}catch(e){errs++;console.error(e)}}start();let steps=0;while(steps<80){const n=nodes[key];if(n.choices)select(0);else if(n.next)visit(n.next);else break;steps++}return {nodes:keys.length,errs,end:key,score,room}};
  window.__snapPlaces=()=>Object.keys(SPOTS).map(r=>({r,x:X(SPOTS[r].x),z:Z(SPOTS[r].y)}));
 }catch(e){window.__shiomiLaunch.fail(e)}
}
bootGame();
