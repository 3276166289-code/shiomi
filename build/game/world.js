// Free movement uses the map's east/north coordinates, including rotated entrances.
const walk={on:false,x:13.1,y:12.0,keys:new Set(),inside:null,last:0,step:0,speed:0,floor:0,climb:null,target:null};
/* Phase rate = 40 / stride(m); stride measured from each clip's planted-foot travel (review/interact/gen_walk.py). */
function walkRate(){return (wardrobe[2]===mioInner.geometry&&clips.WalkC3)?74.1:65.25}
const buildings=lots.map(l=>{
 const sideways=Math.abs(Math.sin(l.rot))>.5;
 return {...l,rx:(sideways?l.d:l.w)/2,ry:(sideways?l.w:l.d)/2,
  label:l.key==='school'?'汐见町立中学校':({home4:'画室住宅',home8:'东街和室',home10:'海风住宅'})[l.key]||document.querySelector('#inside a[href$="/'+l.key+'.html"]')?.lastChild?.textContent.trim()};
}).filter(b=>b.label);
const obstacles=[];
scene.updateMatrixWorld(true);
for(const group of scene.children){
 if(!group.isGroup||group.userData.room||group.position.y!==UP)continue;
 const b=new THREE.Box3().setFromObject(group);
 if(b.max.y<UP+.1||b.max.x-b.min.x>1||b.max.z-b.min.z>1)continue;
 const pole=b.max.y>UP+.9;
 obstacles.push([group.position.x+18,13-group.position.z,pole?.07:(b.max.x-b.min.x)/2,pole?.07:(b.max.z-b.min.z)/2]);
}
/* ===== V8.1 西半岛：汐见湾摩天轮登乘广场（自由漫游可走到）=====
   台地是 ferris_v8.js 里的静态批处理网格（一个 Group 包裹整座广场），自动障碍扫描按体量跳过它，
   因此这里手工登记台地边界 + 广场上实体（站房 / 登乘台 / A 架脚 / 拱门柱 / 花坛 / 长椅 / 灯杆 / 庭树）。 */
const WEST_PLAZA=[[-9.45,17.85],[-9.05,15.25],[-7.9,13.35],[-5.8,12.28],[-3.2,11.95],[-1.05,11.95],[.38,12.6],[2.6,12.78],[2.78,13.2],[2.92,19.3],[2.2,20.05],[.2,20.25],[-1.4,20.95],[-4.2,20.9],[-6.95,21.05],[-8.75,19.85]];
function inPoly(x,y,p){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
for(const o of [
 [0.0,16.42,.97,.70],                    // 站房（含东西台阶）
 // 登乘台改为可走（乘坐摩天轮）：只保留雨棚四柱为障碍
 [-4.06,15.14,.10,.10],[-4.06,17.70,.10,.10],[-1.44,15.14,.10,.10],[-1.44,17.70,.10,.10],
 [-5.61,14.77,.19,.19],[-5.61,18.07,.19,.19],[-4.39,14.77,.19,.19],[-4.39,18.07,.19,.19],
 [-2.70,15.005,1.53,.022],[-2.70,17.835,1.53,.022],[-5,16.42,.36,1.42], // A 字架四脚
 [3.10,15.80,.15,.15],[3.10,17.04,.15,.15],   // 入口拱门双柱
 [-5.95,20.90,.77,.29],[-2.00,12.26,.62,.27],[-0.40,13.27,.47,.23],[.72,12.70,.60,.25],[1.32,15.15,.52,.22],[1.32,17.69,.52,.22], // 花坛
 [-9.30,16.42,.24,.55],[-8.02,19.45,.36,.36],[-4.45,20.80,.52,.24],[-0.95,12.40,.52,.24],[2.55,15.14,.52,.24],[2.55,17.70,.52,.24],[1.00,18.57,.36,.36], // 长椅
 [-7.35,19.97,.08,.08],[-9.30,17.77,.08,.08],[-3.05,20.07,.08,.08],[-3.05,12.77,.08,.08],[1.25,15.50,.08,.08],[1.25,17.34,.08,.08],[1.25,14.12,.09,.09], // 路灯 + 环岛岛心灯
 [1.95,19.57,.13,.13],[.55,19.47,.13,.13],[2.50,18.87,.13,.13],[4.10,10.92,.13,.13],[5.90,11.37,.13,.13],[6.20,10.87,.13,.13],[4.25,14.97,.13,.13],[5.65,13.67,.13,.13],[6.00,15.47,.13,.13],[4.45,17.60,.13,.13],[5.85,17.52,.13,.13], // 庭树树干
])obstacles.push(o);
function onPier(x,y){
 const lx=y>3.55?15.6:14.75+(y-1.45)*.4048;
 return Math.hypot(x-14.7,y-1.35)<.64||(y>=1.45&&y<=3.95&&Math.abs(x-lx)<.26)||(y>=3.05&&y<=3.45&&x>=17.0&&x<=17.85);
}
function onWharfApron(x,y){
 // 南港仓库一排（wh1..wh3）门前的石堤沙埕：允许走到直売所门口，不越过水线
 // Last sea-wall block ends at 26.85 + .18. Reserve room for the player's body.
 return x>=27.11&&x<=28.8&&y<=6.56&&y>=coastY(x)+.06;
}
for(const side of [-1,1]){
 const school=lots.find(l=>l.key==='school'),aqua=lots.find(l=>l.key==='aqua');
 obstacles.push([school.x+side*.42,school.door[1]-.33,.023,.023],
  [school.x+side*1.85,17.25,.013,.15],[aqua.x+side*.56,aqua.door[1]-.42,.033,.033]);
 for(const x of [.41,1.1])obstacles.push([aqua.x+side*x,aqua.door[1]-.47,.022,.30]);
 for(const x of [1.48,2.08])obstacles.push([aqua.x+side*x,aqua.door[1]-.61,.02,.02]);
}
const solidLots=lots.map(b=>{const side=Math.abs(Math.sin(b.rot))>.5;return {...b,rx:(side?b.d:b.w)/2,ry:(side?b.w:b.d)/2}});
// Index actual instanced vegetation by map cell. Small scattered petals have no solid core.
const plantCells=new Map(),plantSolids=[];
function addRound(x,y,r,kind){
 const item={x,y,r:r+.078,kind};plantSolids.push(item);
 for(let i=Math.floor(x-item.r);i<=Math.floor(x+item.r);i++)
  for(let j=Math.floor(y-item.r);j<=Math.floor(y+item.r);j++){
   const id=i*128+j;
   if(!plantCells.has(id))plantCells.set(id,[]);
   plantCells.get(id).push(item);
  }
}
for(const m of scene.children){
 if(!m.isInstancedMesh||!(m.userData.trunk||m.userData.shrub))continue;
 const mt=new THREE.Matrix4(),p=new THREE.Vector3(),scale=new THREE.Vector3();
 for(let i=0;i<m.count;i++){
  m.getMatrixAt(i,mt);mt.premultiply(m.matrixWorld);
  p.setFromMatrixPosition(mt);scale.setFromMatrixScale(mt);
  addRound(p.x+18,13-p.z,(m.userData.trunk?.042:.16)*Math.max(scale.x,scale.z),m.userData.trunk?'tree':'shrub');
 }
}
addRound(19.65,13.6,.62*1.35,'pool');
addRound(1.25,14.12,.41,'shrub');
for(let i=0;i<8;i++){
 const a=(i+.5)*Math.PI/4;
 obstacles.push([19.65+1.2825*Math.cos(a),13.6-1.2825*Math.sin(a),.135,.081]);
}
for(const x of [17.5,21.8])for(const y of [11.8,15.4])obstacles.push([x,y,.16,.09]);
for(const x of [21.44,21.76])for(const y of [14.74,15.06])addRound(x,y,.026,'post');
const loadingBay=lots.find(b=>b.key==='wh2');
obstacles.push([loadingBay.x+loadingBay.w*.31,loadingBay.door[1]-.22,.21,.18]);
const wharfMarketLot=lots.find(b=>b.key==='wh3');
if(wharfMarketLot){
 const {x,y,w,d}=wharfMarketLot,front=y-d/2;
 obstacles.push([x-.36*w,front-.22,.11,.08]);
 for(const k of [-.26,.24])addRound(x+k*w,front-.11,.10,'basket');
 for(const k of [-.42,.42])addRound(x+k*w,front-.36,.022,'post');
}
function roundContact(x,y){
 const nearby=plantCells.get(Math.floor(x)*128+Math.floor(y));
 return nearby?.find(o=>(x-o.x)**2+(y-o.y)**2<o.r**2);
}
/* WEST_BAY */
function passable(x,y){
 if(walk.floor&&walk.deckBounds){
  const [l,r,b,t]=walk.deckBounds;
  const [tx,ty]=walk.deckTable;
  const deck=window.__v9.stairs.find(st=>st.bounds===walk.deckBounds);
  if(deck?.entry&&y<b&&y>=deck.entry[1]-.05)return Math.abs(x-deck.entry[0])<.082;
  return x>=l&&x<=r&&y>=b&&y<=t&&Math.hypot(x-tx,y-ty)>.165&&Math.hypot(x-l,y-t)>.116&&Math.hypot(x-r,y-t)>.116;
 }
 if((x<.42&&!inPoly(x,y,WEST_PLAZA))||x<-9.5||x>35.55||y>25.3)return false;
 if(y>23.7&&(x<4.2||x>31.8))return false; // end-of-track headlands are solid rock
 if(x>1.32&&x<6.62&&y<=coastY(x)+.39&&y>4.75)return westBay.free(x,y);
 if(y<coastY(x)+.39&&!onPier(x,y)&&!onWharfApron(x,y)&&!(y>=3.13&&y<3.7&&Math.abs(x-5.2)<.13))return false;
 for(const s of window.__v9?.stairs||[]){
   if(x>s.base[0]+.056&&x<s.top[0]-.14&&Math.abs(y-s.base[1])<.31)return false;
 }
 if(roundContact(x,y))return false;
 if(solidLots.some(b=>Math.abs(x-b.x)<b.rx+.084&&Math.abs(y-b.y)<b.ry+.084))return false;
 return !obstacles.some(([ox,oy,w,h])=>Math.abs(x-ox)<w+.072&&Math.abs(y-oy)<h+.072);
}
// Small swept steps, then project the remaining motion onto a free tangent.
function slideMove(x,y,dx,dy){
 const n=Math.ceil(Math.hypot(dx,dy)/.018);
 if(!n)return [x,y];
 dx/=n;dy/=n;
 for(let i=0;i<n;i++){
  const u=x+dx,v=y+dy;
  if(passable(u,v)){x=u;y=v;continue}
  const o=!walk.floor&&roundContact(u,v);
  if(o){
   const nx=x-o.x,ny=y-o.y,d=nx*nx+ny*ny;
   const dot=(nx*dx+ny*dy)/(d||1);
   const sx=u-nx*dot,sy=v-ny*dot;
   if(dot<0&&passable(sx,sy)){x=sx;y=sy;continue}
  }
  if(passable(u,y))x=u;
  if(passable(x,v))y=v;
 }
 return [x,y];
}
function nearestDoor(x,y){
 let best=null,distance=Infinity;
 for(const b of buildings){
  const dx=x-b.door[0],dy=y-b.door[1],d=Math.hypot(dx,dy);
  if(d<distance&&dx*Math.sin(b.rot)-dy*Math.cos(b.rot)>0){best=b;distance=d}
 }
 return {best,distance};
}
/* ===== V9 统一互动：门 / 楼梯 / 摩天轮登乘，全部用 R ===== */
function interactTargets(){
 const list=[];
 if(!walk.floor){
  for(const spot of westBay.spots){
    const d=Math.hypot(walk.x-spot.x,walk.y-spot.y);
    if(d<.46)list.push({kind:'beach',d,spot,label:spot.title()});
  }
  const {best,distance}=nearestDoor(walk.x,walk.y);
  if(best&&distance<=.54)list.push({kind:'door',d:distance,b:best,label:'开门 · '+best.label});
 }
 for(const st of (window.__v9?window.__v9.stairs:[])){
  if(walk.floor&&walk.deckBounds!==st.bounds)continue;
  const pt=walk.floor?st.top:st.base;
  const d=Math.hypot(pt[0]-walk.x,pt[1]-walk.y);
  if(d<=.39)list.push({kind:'stair',d:d,st,label:(walk.floor?'下楼　':'上楼　')+st.label});
 }
 if(typeof ferrisTarget==='function'){const f=ferrisTarget();if(f)list.push(f)}
 list.sort((a,b)=>Number(b.kind==='door')-Number(a.kind==='door')||a.d-b.d);
 return list;
}
function interact(){
 if(!walk.on||walk.inside||walk.climb||!walk.target)return;
 const t=walk.target;
 if(t.kind==='beach'){
   const hint=$('#hint'),msg=t.spot.run();hint.textContent=msg;
   setTimeout(()=>{if(hint.textContent===msg)hint.textContent=''},2400);
   nearby();westBay.view();return;
 }
 if(t.kind==='door'){walk.door=t.b;enterShop()}
 else if(t.kind==='stair')startClimb(t.st);
 else if(t.kind==='gateExit'){
   walk.x=1.28;walk.y=16.42;walk.gy=undefined;walk.keys.clear();joyEnd();theta=-Math.PI/2;phi=1.27;dist=.74;
   roamPose();
 }else if(t.kind==='gate'){
   walk.x=-2.55;walk.y=16.42;walk.gy=undefined;walk.keys.clear();joyEnd();theta=Math.PI/2;phi=1.27;dist=.74;
   roamPose();
 }else if(t.kind==='ferris'&&typeof startRide==='function')startRide(t);
}
function nearby(){
 const list=interactTargets(),t=list[0]||null;
 walk.target=t;walk.door=t&&t.kind==='door'?t.b:null;
 $('#enterShop').hidden=!t;
 $('#enterShop').textContent=t?t.label+'　R':'';
 const {best,distance}=nearestDoor(walk.x,walk.y);
 const inWest=inPoly(walk.x,walk.y,WEST_PLAZA);
 $('#place').textContent=(best&&(!inWest||distance<1.4))?best.label+' · '+Math.round(distance/UNIT)+' m':(inWest?'汐见湾摩天轮 · 登乘广场':'沿海步道');
 roamGoal();
 const bySea=westBay.contains(walk.x,walk.y);document.body.classList.toggle('on-shore',bySea);
 const label=bySea&&walk.fromBay?'返回原处　↩':'西湾沙滩　↗';
 if($('#toBeach').textContent!==label)$('#toBeach').textContent=label;
 if(bySea){
   $('#place').textContent='汐见西湾 · 白沙滩';
   $('#roamGoal').textContent='西湾    拾贝 '+westBay.spots.slice(0,3).filter(s=>s.title()==='放回彩贝').length+'/3   ·   蓝白垫观浪   ·   红桶堆沙堡';
 }
}
/* ===== V9 摩天轮登乘：R 乘坐 / 36 s 一圈 / 到站下舱 / Esc 提前结束 ===== */
const FERRIS_BOARD=[-4.38,16.42];               // 登乘台西侧登乘口（黄线外）
function boardingArea(x,y){return x>=-4.62&&x<=-1.06&&y>=15.0&&y<=17.84}
function ferrisTarget(){
 if(!walk.on||walk.floor||walk.ride||walk.climb||!window.__ferris)return null;
 const {x,y}=walk;
 if((x>=.98&&x<=1.95&&Math.abs(y-16.42)<1.01)||(Math.abs(x)<.96&&y>=15.01&&y<=15.73))
  return {kind:'gate',d:0,label:'开门 · 前往摩天轮登乘台'};
 if(x>=-1.54&&x<=-1.02&&Math.abs(y-16.42)<.52)
  return {kind:'gateExit',d:0,label:'开门 · 返回摩天轮广场'};
 if(boardingArea(x,y)&&Math.abs(y-16.42)<1.33)return {kind:'ferris',d:0,label:'乘坐摩天轮'};
 const d=Math.hypot(FERRIS_BOARD[0]-walk.x,FERRIS_BOARD[1]-walk.y);
 return d<=.72?{kind:'ferris',d,label:'乘坐摩天轮'}:null;
}
function startRide(){
 const f=window.__ferris;if(!f||walk.ride)return;
 /* 选当前最靠近登乘口（轮底）的座舱，并把轮相位对齐到它的登乘角 */
 let car=0,best=Infinity;
 for(let i=0;i<f.cars;i++){
  const a=i*Math.PI*2/f.cars+f.getAngle();
  const c=f.cabinWorld(i),off=Math.abs(c.y-(UP+f.hub-f.radius));
  if(off<best){best=off;car=i}
 }
 const a0=f.boardingAngle(car);
 f.setAngle(a0);f.setSpeed(Math.PI*2/36);
 mio.visible=true;walk.ride={t:0,dur:36,car,a0,snap:{x:walk.x,y:walk.y,theta,phi,dist,gy:walk.gy}};
 walk.keys.clear();walk.speed=0;
 if(typeof play==='function')play('Sit');
 $('#enterShop').hidden=true;
 const h=$('#hint');h.textContent='摩天轮启程 · 36 秒一圈，Esc 可提前下舱';
 clearTimeout(startRide.t);startRide.t=setTimeout(()=>{if(h.textContent.startsWith('摩天轮启程'))h.textContent=''},3000);
}
function stepRide(dt){
 const r=walk.ride,f=window.__ferris;if(!r||!f)return false;
 r.t+=dt;
 const c=f.cabinWorld(r.car),s=f.seatWorld(r.car);
 /* 人坐在放大后的座舱内长凳上；舱体上半是只留窗框的通透大窗，从东侧窗外能看见舱内 */
 mio.position.set(s.x,s.y,s.z);mio.rotation.y=Math.PI/2;
 mioShadow.visible=false;
 // 自由乘坐也使用舱内机位，避免从支架外侧隔着辐条拍人。
 camera.position.set(c.x+.205,c.y-.202,c.z+.196);
 target.set(c.x-.165,c.y-.27,c.z+.038);
 camera.lookAt(target);camera.updateMatrixWorld();
 if(r.t>=r.dur)endRide();
 return true;
}
function endRide(){
 const r=walk.ride,f=window.__ferris;if(!r)return;
 f.setSpeed(Math.PI*2/90);f.setAngle(r.a0);
 walk.ride=null;mioShadow.visible=true;
 walk.x=r.snap.x;walk.y=r.snap.y;walk.floor=0;walk.gy=undefined;
 theta=r.snap.theta;phi=r.snap.phi;dist=r.snap.dist;
 if(typeof play==='function')play('Idle');
 roamPose();
 const h=$('#hint');h.textContent='到站了 · 已回到登乘台';
 setTimeout(()=>{if(h.textContent==='到站了 · 已回到登乘台')h.textContent=''},2600);
}

/* 屋外楼梯：走到梯脚，再按踏步间距驱动上下行。 */
function startClimb(st){
 if(walk.climb)return;
 const up=walk.floor===0;
 const from=up?st.base:st.top;
 walk.climb={t:0,st,up,x:walk.x,y:walk.y,approach:Math.hypot(walk.x-from[0],walk.y-from[1])/.32};
 walk.keys.clear();joyEnd();walk.speed=0;walk.target=null;
 $('#enterShop').hidden=true;play('Walk');
}
function stepClimb(dt){
 const c=walk.climb;if(!c)return false;
 c.t+=dt;
 const p=c.st,dir=c.up?1:-1,from=c.up?p.base:p.top;
 const start=p.base[0]+.08,n=p.count;
 const len=p.top[0]-p.base[0],elapsed=c.t-c.approach;
 const u=Math.max(0,Math.min(1,elapsed*p.run*2.65/len));
 const prevX=walk.x,prevY=walk.y;
 if(elapsed<0){
   const k=c.t/c.approach;
   walk.x=c.x+(from[0]-c.x)*k;walk.y=c.y+(from[1]-c.y)*k;
 }else{
   walk.x=from[0]+dir*u*len;walk.y=from[1];
 }
 const phase=Math.max(0,Math.min(n,(walk.x-start)/p.run));
 const k=Math.floor(phase),level=k+THREE.MathUtils.smoothstep(phase-k,.04,.86);
 const rise=(p.h-p.low)/n;
 walk.tread=phase>0&&phase<n?{phase,dir,level,run:p.run,rise,count:n}:null;
 const action=walk.tread?'Climb':'Walk';if(playing!==action)play(action);
 walk.phase=(walk.phase||0)+Math.hypot(walk.x-prevX,walk.y-prevY)*walkRate();
 const yaw=elapsed<0?Math.atan2(walk.x-prevX,prevY-walk.y):dir*Math.PI/2;
 const diff=yaw-mio.rotation.y;
 mio.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-18*dt));
 walk.climbY=UP+p.low+level*rise;
 mio.position.set(X(walk.x),walk.climbY+.003,Z(walk.y));
 mioShadow.position.copy(mio.position);mioShadow.position.y+=.002;roamCamera();
 if(u>=1){
   walk.tread=null;walk.climb=null;walk.climbY=undefined;walk.gy=undefined;walk.floor=+c.up;
   walk.deckBounds=c.up?p.bounds:null;walk.deckTable=c.up?p.table:null;
   play('Idle');roamPose();
 }
 return true;
}
/* ===== P1-B3 漫游探索指引：已到访进度 + 最近未访店 + 8 向箭头 ===== */
const ARROWS=['↑','↗','→','↘','↓','↙','←','↖'];
function roamGoal(){
 const el=$('#roamGoal');if(!el)return;
 if(!walk.on){el.hidden=true;return}
 el.hidden=false;
 const total=buildings.length,vis=Object.keys(explore.visits).length;
 let near=null,nd=Infinity;
 for(const b of buildings){
  if(explore.visits[b.key])continue;
  const d=Math.hypot(b.door[0]-walk.x,b.door[1]-walk.y);
  if(d<nd){nd=d;near=b}
 }
 if(!near){el.textContent='已到访 '+vis+' / '+total+' · 都走到了，回街上等下一个夏天吧';return}
 const dx=near.door[0]-walk.x,dz=-(near.door[1]-walk.y);
 const fx=-Math.sin(theta),fz=-Math.cos(theta);
 const diff=Math.atan2(fx*dz-fz*dx,fx*dx+fz*dz);
 const idx=((Math.round(diff/(Math.PI/4))%8)+8)%8;
 el.textContent='已到访 '+vis+' / '+total+' · 下一处：'+near.label+' · '+Math.round(nd/UNIT)+' m '+ARROWS[idx];
}
function roamCamera(){
 target.copy(mio.position);target.y+=.2;
 updateCamera();
 const m=walk.motion??={},now=performance.now(),limit=camera.position.distanceTo(target);
 m.arm=Math.min(limit,(m.arm??limit)+.00165*(now-(m.stamp??now)));m.stamp=now;
 if(limit>m.arm)camera.position.lerp(target,1-m.arm/limit);
 const close=m.close=m.arm<(m.close?.245:.205);
 mio.visible=mioShadow.visible=!close;
 if(close){
  const t=THREE.MathUtils.smoothstep(m.arm,.035,.205);
  camera.position.lerp(mio.position.clone().setY(mio.position.y+.30),1-t);
  const pitch=.08+(Math.PI/2-phi-.08)*t;
  camera.lookAt(camera.position.x-Math.sin(theta)*Math.cos(pitch),camera.position.y-Math.sin(pitch),camera.position.z-Math.cos(theta)*Math.cos(pitch));
 }
}
function roamPose(){
 walk.groundCeil=boardingArea(walk.x,walk.y)?.7:(walk.floor?1.35:.35);
 const x=X(walk.x),z=Z(walk.y),y=westBay.contains(walk.x,walk.y)&&walk.y<coastY(walk.x)+.24?westBay.height(walk.x,walk.y):walk.floor?UP+window.__v9.FLOOR_H:boardingArea(walk.x,walk.y)?UP+.306:onPier(walk.x,walk.y)?.54:groundAt(x,z);
 /* V9 防穿模：脚底高度逐帧平滑（每帧 ≤.035 单位≈17 cm），并据坡度切上台阶动作 */
 if(walk.gy===undefined)walk.gy=y;
 else{
  const d=y-walk.gy;
  if(!walk.climb){
   if(Math.abs(d)>.006){if(typeof play==='function'&&playing!=='Climb')play('Climb')}
   else if(Math.abs(d)<.002&&playing==='Climb'&&typeof play==='function')play('Idle');
  }
  walk.gy+=Math.sign(d)*Math.min(Math.abs(d),.035);
 }
 mio.position.set(x,walk.gy+.003,z);mioShadow.position.set(x,walk.gy+.005,z);
 nearby();roamCamera();
}
let chosenWeather='afternoon';
function changeWeather(value){
 chosenWeather=value;setGrade(value);window.refreshRoamLight?.();
 for(const [id,kind] of [['timeDay','afternoon'],['timeNight','night'],['timeRain','rain']])
   $('#'+id).setAttribute('aria-pressed',String(value===kind));
}
$('#timeDay').onclick=()=>changeWeather('afternoon');
$('#timeNight').onclick=()=>changeWeather('night');
$('#timeRain').onclick=()=>changeWeather('rain');
$('#toBeach').onclick=()=>{
 if(!walk.on||walk.inside||walk.ride||walk.climb)return;
 if(westBay.contains(walk.x,walk.y)&&walk.fromBay){
   westBay.stop();Object.assign(walk,walk.fromBay);walk.fromBay=null;
   theta=walk.restoreYaw;phi=walk.restorePhi;dist=walk.restoreDist;
 }else{
   walk.fromBay={x:walk.x,y:walk.y,floor:walk.floor,deckBounds:walk.deckBounds,deckTable:walk.deckTable};
   walk.restoreYaw=theta;walk.restorePhi=phi;walk.restoreDist=dist;
   Object.assign(walk,{x:2.38,y:6.03,floor:0,deckBounds:null,deckTable:null});
   theta=Math.PI;phi=1.25;dist=.57;mio.rotation.y=0;
 }
 walk.keys.clear();walk.motion={};walk.gy=undefined;joyEnd();roamPose();
};
function toggleWalk(){
 if(!mio)return;
 westBay.stop();
 if(walk.inside)leaveShop();
 walk.tread=null;walk.motion={};walk.on=!walk.on;mio.visible=mioShadow.visible=true;walk.keys.clear();walk.speed=0;walk.floor=0;walk.climb=null;walk.climbY=undefined;walk.gy=undefined;walk.target=null;joy.x=joy.y=0;joyKnob.style.transform='';
 document.body.classList.toggle('roaming',walk.on);
 $('#roam').textContent=walk.on?'返回约会　G':'自由漫游　G';
 if(!walk.on){$('#roamGoal').hidden=true;gameScene();return}
 walk.fromBay=null;changeWeather(chosenWeather);
 if(typeof stageHide==='function')stageHide();
 inspecting=false;mio.visible=mioShadow.visible=true;
 const s=SPOTS[room];
 walk.x=s.x+poseX;walk.y=s.y;
 if(room==='terrace'){
  const deck=window.__v9?.stairs.find(st=>st.key==='shopL');
  if(deck){walk.floor=1;walk.deckBounds=deck.bounds;walk.deckTable=deck.table}
 }
 explore.maxDate=Math.max(explore.maxDate,dateIndex());
 if(!passable(walk.x,walk.y)){
  const b=buildings.find(o=>o.key===room||(room==='rain'&&o.key==='diner'));
  const x=b?.door[0]??walk.x,y=b?.door[1]??walk.y;
  walk.x=13.1;walk.y=12;
  nearbySpawn:for(let r=.16;r<=1.2;r+=.06)for(let i=0;i<24;i++){
   const angle=(b?.rot||0)+i*Math.PI/12,px=x+r*Math.sin(angle),py=y-r*Math.cos(angle);
   if(passable(px,py)){walk.x=px;walk.y=py;break nearbySpawn;}
  }
 }
 walk.last=performance.now();theta=0;phi=1.19;dist=.94;
 camGoal=activeView=null;expression=null;play('Idle');roamPose();
}
function stepWalk(t){
 if(!walk.on)return;
 const dt=Math.max(0,Math.min(.1,(t-walk.last)/1000));walk.last=t;
 if(walk.inside||$('dialog[open]')){walk.keys.clear();walk.motion={};walk.speed=0;return}
 if(walk.gazing){
   if(walk.keys.size||Math.hypot(joy.x,joy.y)>.1)westBay.stop();
   else{westBay.view();return}
 }
 if(stepClimb(dt)||stepRide(dt)){walk.motion={};return}
 const down=(...codes)=>+codes.some(c=>walk.keys.has(c));
 const motion=walk.motion??={};
 const [yaw,pitch,zoom]=easeView(motion,dt,down('KeyQ')-down('KeyE'));
 theta+=yaw;phi=Math.max(.18,Math.min(1.48,phi+pitch));dist=Math.max(.45,Math.min(5,dist*zoom));
 let f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joy.y,r=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joy.x;
 const jm=Math.hypot(f,r);if(jm<.12)f=r=0;else if(jm>1){f/=jm;r/=jm}
 const [dx,dy]=stride(motion,dt,theta,f,r,down('ShiftLeft','ShiftRight')?.64:.35);
 const x=walk.x,y=walk.y;
 [walk.x,walk.y]=slideMove(x,y,dx,dy);
 if(walk.floor){
   const st=window.__v9.stairs.find(s=>s.bounds===walk.deckBounds);
   if(st?.entry&&walk.y<=st.entry[1]+.012&&Math.abs(walk.x-st.entry[0])<.082){
     const b=buildings.find(v=>v.key===st.key);
     walk.door=b;enterShop();
     if(walk.in){
       const r=walk.in;
       walk.floor=0;walk.deckBounds=walk.deckTable=null;
       r.out={x:b.door[0]+.26*Math.sin(b.rot),y:b.door[1]-.26*Math.cos(b.rot)};
       r.lx=walk.x-b.x;r.lz=r.hzB+.011;r.level=1;r.theta=theta;r.phi=phi;
       r.boxes=r.stair.boxes;r.floorY=r.baseY+r.stair.top;r.status='';
       stepIndoor(walk.last);return;
     }
   }
 }
 const moved=Math.hypot(walk.x-x,walk.y-y);
 if(moved){
  const want=Math.atan2(walk.x-x,y-walk.y);
  let turn=want-mio.rotation.y;turn=Math.atan2(Math.sin(turn),Math.cos(turn));
  mio.rotation.y+=turn*(1-Math.exp(-17*dt));
  if(playing!=='Walk'&&playing!=='Climb')play('Walk');
  walk.phase=(walk.phase||0)+moved*walkRate();
 }else if(playing==='Walk')play('Idle');
 roamPose();
}
/* ===== P1-B2 漫游室内「逛店模式」：父页面注入，隐藏调试信息（V4/25、尺寸、C1/C2/C3、俯视、cm） ===== */
const VIEW_LABELS={'全景':'店内全景','人物近景':'和澪站近点','角色视线':'她的视角','俯视':'看一眼布局','回入口':'回到门口'};
function shopPlay(win){
 try{
  const d=win.document;if(!d||!d.head)return;
  if(!d.getElementById('playStyle')){
   const st=d.createElement('style');st.id='playStyle';
   st.textContent='header,aside,details,#msg{display:none!important}';
   d.head.append(st);
  }
  const vs=d.getElementById('views');
  if(vs)for(const b of vs.children){const t=VIEW_LABELS[b.textContent.trim()];if(t)b.textContent=t}
 }catch(e){}
}
/* V10 室内合并：按 R 直接在同一 3D 场景里进入该栋楼的内景（不再加载 rooms_v4 独立页面） */
function enterShop(){
 if(!walk.on||walk.inside||!walk.door)return;
 const door=walk.door;
 walk.keys.clear();walk.loaded=null;
 if(typeof enterRoom!=='function'||!enterRoom(door.key,door))return;
 walk.inside=door.key;walk.loaded=walk.inside;
 joyEnd();walk.last=performance.now();
 document.body.classList.add('in-room');
 $('#leaveShop').hidden=false;
 if(typeof displayShopAction==='function')displayShopAction(door.key);
 $('#enterShop').hidden=true;
 $('#walkHelp').textContent='WASD 走动 · 拖动环视 · F 互动 · R 出门';
 stepIndoor(walk.last);
 const first=!explore.visits[walk.inside];
 explore.visits[walk.inside]=1;
 const got=checkExplore();
 const n=Object.keys(explore.visits).length,title=door.label||names[walk.inside]||walk.inside;
 $('#place').textContent=title+(door.key==='cinema'?' · 前厅':walk.in?.stair?' · 左侧木梯上二楼':' · 室内');
 const h=$('#hint');
 if(first&&!got){h.textContent='新到访 · '+title+'　已到访 '+n+' / '+buildings.length;clearTimeout(enterShop.t);enterShop.t=setTimeout(()=>{if(h.textContent.startsWith('新到访'))h.textContent='已进店 · WASD 走动 · F 互动 · R 出门'},2200)}
 else h.textContent='已进店 · WASD 走动 · F 互动 · R 出门';
 clearTimeout(enterShop.h);enterShop.h=setTimeout(()=>{if(h.textContent.startsWith('已进店'))h.textContent=''},3200);
}
function leaveShop(){
 if(!walk.inside)return;
 clearTimeout(enterShop.t);clearTimeout(enterShop.h);
 document.body.classList.remove('in-room');
 $('#leaveShop').hidden=true;
 if(typeof displayShopAction==='function')displayShopAction(null);
 $('#walkHelp').innerHTML='WASD 行走 · Shift 加速<br>拖动环视 · Q / E 转向<br>M 合影 · 靠近门 / 楼梯按 R';
 joyEnd();
 const el=$('#indoors');if(el)el.hidden=true;
 if(typeof leaveRoom==='function')leaveRoom();
 walk.inside=null;
 walk.keys.clear();roamPose();canvas.focus();
 const h=$('#hint');if(h&&/^(已进店|新到访)/.test(h.textContent))h.textContent='';
}
// 保持长相册、合影、背包和分支记录的关闭入口始终可见。
for(const panel of document.querySelectorAll('dialog:not(#albumPrompt)')){
 const close=document.createElement('button');
 close.type='button'; close.className='panel-exit';close.textContent='关闭  ×';
 close.title='返回游戏（Esc）'; close.onclick=()=>panel.close();
 panel.prepend(close);
 panel.addEventListener('close',()=>{walk.keys.clear();joyEnd();});
 panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
 });
}
$('#roam').onclick=toggleWalk;$('#enterShop').onclick=interact;$('#leaveShop').onclick=leaveShop;
window.addEventListener('blur',()=>{walk.keys.clear();walk.motion={};if(walk.in)walk.in.velocity=null});
window.roamOrbit=(dx,dy,z)=>{
 if(!walk.on||walk.inside||walk.ride||walk.climb)return false;
 const m=walk.motion??={};
 m.panX=(m.panX||0)-dx*.005;m.panY=(m.panY||0)-dy*.005;m.zoom=(m.zoom||0)+z*.0011;
 return true;
};
window.addEventListener('keyup',e=>walk.keys.delete(e.code));
// 弹层先处理 Esc，避免同一次按键同时出店、切换漫游或跳过乘坐。
window.addEventListener('keydown',e=>{
 if($('#albumPrompt').open){
  if(e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat)$('#apCancel').click();
  }
  return;
 }
 const modal=$('dialog[open]'),mg=$('#mgLayer');
 if(modal||mg){
  if(mg&&!modal&&['KeyG','KeyR','KeyM','KeyF','KeyE'].includes(e.code)){
   e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(e.code==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();
   if(!e.repeat){
    if(modal)modal.close();
    else mg.querySelector('.mg-exit')?.click();
   }
  }
  return;
 }
 if(!walk.on&&e.code!=='KeyG')return;
 if(e.code==='Tab'||e.code==='Enter'||e.code==='Space')return;
 e.stopImmediatePropagation();
 if(/^(Key[WASDQE]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code)){
  e.preventDefault();
  if(!walk.ride)walk.keys.add(e.code);
  return;
 }
 if(e.repeat)return;
 if(walk.inside){
  if(e.code==='Escape'&&walk.in?.watching){openShopActivity();return}
  if((e.code==='KeyV'||(e.code==='Escape'&&walk.in?.look))&&walk.in?.level){toggleUpperLook();return}
  if(e.code==='KeyF'){if(!walk.in?.level&&!walk.in?.onSteps)openShopActivity();return}
  if(e.code==='Escape'||e.code==='KeyR')leaveShop();
  else if(e.code==='KeyG')toggleWalk();
  else if(e.code==='KeyM')$('#motions').click();
  else walk.keys.add(e.code);
  return;
 }
 if(walk.ride){if(e.code==='Escape')endRide();return}
 if(e.code==='KeyG'||e.code==='Escape')toggleWalk();
 else if(e.code==='KeyR')interact();
 else if(e.code==='KeyM')$('#motions').click();
 else walk.keys.add(e.code);
},true);


window.addEventListener('message',e=>{
 if(e.source!==$('#interior').contentWindow||!walk.inside)return;
 if(e.data?.leave===walk.inside)leaveShop();
 else if(e.data?.roomReady===walk.inside&&e.data.outfit===dateIndex()+1){
  walk.loaded=walk.inside;
 }
});
/* 触屏摇杆：仅在漫游时显示（细指针设备隐藏）；与键盘向量合并进 stepWalk */
const joy={x:0,y:0,id:null};
const joyEl=document.createElement('div');joyEl.id='joy';joyEl.setAttribute('aria-label','移动摇杆');
const joyKnob=document.createElement('i');joyEl.append(joyKnob);document.body.append(joyEl);
if(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)document.body.classList.add('touch');
function joySet(e){
 const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,rad=r.width/2-10;
 let dx=e.clientX-cx,dy=e.clientY-cy,d=Math.hypot(dx,dy)||1,k=Math.min(1,rad/d);
 dx*=k;dy*=k;joyKnob.style.transform='translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px)';
 joy.x=dx/rad;joy.y=-dy/rad;
}
function joyEnd(e){if(e&&e.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;joyKnob.style.transform='';}
joyEl.addEventListener('pointerdown',e=>{if(joy.id!==null)return;e.preventDefault();e.stopPropagation();joy.id=e.pointerId;joyEl.setPointerCapture(e.pointerId);joySet(e)});
joyEl.addEventListener('pointermove',e=>{if(e.pointerId===joy.id){e.preventDefault();joySet(e)}});
joyEl.addEventListener('pointerup',joyEnd);joyEl.addEventListener('pointercancel',joyEnd);
window.addEventListener('blur',()=>joyEnd());
const EXPLORE_TASKS=[
 {id:'visit2',name:'到访 2 处室内',need:2,pts:1},
 {id:'visit6',name:'到访 6 处室内',need:6,pts:2},
 {id:'visit12',name:'走遍 12 处室内',need:12,pts:3},
 {id:'visit25',name:'走遍 25 处室内',need:25,pts:4},
];
let explore={visits:{},claims:{},maxDate:0};
function checkExplore(){ // 同 id 只发一次奖；重复进店只记不重发
 const n=Object.keys(explore.visits).length;let got='';
 for(const t of EXPLORE_TASKS)if(!explore.claims[t.id]&&n>=t.need){explore.claims[t.id]=1;points+=t.pts;got=t.name+'　底片 +'+t.pts}
 if(got){
  $('#hint').textContent='探索任务完成 · '+got;
  clearTimeout(checkExplore.t);
  checkExplore.t=setTimeout(()=>{if($('#hint').textContent.startsWith('探索任务完成'))$('#hint').textContent=''},2600);
 }
 hud();
 return got;
}
