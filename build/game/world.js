// Free movement uses the map's east/north coordinates, including rotated entrances.
const walk={on:false,x:13.1,y:12.0,keys:new Set(),inside:null,last:0,step:0,speed:0,floor:0,climb:null,target:null};
/* Phase rate = 40 / stride(m); stride measured from each clip's planted-foot travel (review/interact/gen_walk.py). */
function walkRate(){return (wardrobe[2]===mioInner.geometry&&clips.WalkC3)?74.1:65.25}
const buildings=lots.map(l=>{
 const sideways=Math.abs(Math.sin(l.rot))>.5;
 return {...l,rx:(sideways?l.d:l.w)/2,ry:(sideways?l.w:l.d)/2,
  label:document.querySelector('#inside a[href$="/'+l.key+'.html"]')?.lastChild?.textContent.trim()};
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
 [-4.24,15.14,.10,.10],[-4.24,17.70,.10,.10],[-1.44,15.14,.10,.10],[-1.44,17.70,.10,.10],
 [-5.32,14.77,.19,.19],[-5.32,18.07,.19,.19],[-4.68,14.77,.19,.19],[-4.68,18.07,.19,.19], // A 字架四脚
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
 return x>=22.4&&x<=28.8&&y<=6.56&&y>=coastY(x)+.06;
}
function passable(x,y){
 if((x<.42&&!inPoly(x,y,WEST_PLAZA))||x<-9.5||x>35.55||y>25.3)return false;
 if(y>23.7&&(x<4.2||x>31.8))return false; // end-of-track headlands are solid rock
 if(y<coastY(x)+.39&&!onPier(x,y)&&!onWharfApron(x,y)&&!(y>=3.13&&y<3.7&&Math.abs(x-5.2)<.13))return false;
 if(buildings.some(b=>Math.abs(x-b.x)<b.rx+.084&&Math.abs(y-b.y)<b.ry+.084))return false;
 return !obstacles.some(([ox,oy,w,h])=>Math.abs(x-ox)<w+.072&&Math.abs(y-oy)<h+.072);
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
  const {best,distance}=nearestDoor(walk.x,walk.y);
  if(best&&distance<=.54)list.push({kind:'door',d:distance,b:best,label:'进入 '+best.label});
 }
 for(const st of (window.__v9?window.__v9.stairs:[])){
  const pt=walk.floor?st.top:st.base;
  const d=Math.hypot(pt[0]-walk.x,pt[1]-walk.y);
  if(d<=.75)list.push({kind:'stair',d:d,st,label:(walk.floor?'下楼　':'上楼　')+st.label});
 }
 if(typeof ferrisTarget==='function'){const f=ferrisTarget();if(f)list.push(f)}
 list.sort((a,b)=>a.d-b.d);
 return list;
}
function interact(){
 if(!walk.on||walk.inside||walk.climb||!walk.target)return;
 const t=walk.target;
 if(t.kind==='door'){walk.door=t.b;enterShop()}
 else if(t.kind==='stair')startClimb(t.st);
 else if(t.kind==='ferris'&&typeof startRide==='function')startRide(t);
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
}
/* ===== V9 摩天轮登乘：R 乘坐 / 36 s 一圈 / 到站下舱 / Esc 提前结束 ===== */
const FERRIS_BOARD=[-4.38,16.42];               // 登乘台西侧登乘口（黄线外）
function boardingArea(x,y){return x>=-4.62&&x<=-1.06&&y>=15.0&&y<=17.84}
function ferrisTarget(){
 if(!walk.on||walk.floor||walk.ride||walk.climb||!window.__ferris)return null;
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
 walk.ride={t:0,dur:36,car,a0,snap:{x:walk.x,y:walk.y,theta,phi,dist,gy:walk.gy}};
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
 target.set(c.x-.02,c.y-.30,c.z);theta=1.30;phi=1.32;dist=1.35;updateCamera();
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

/* 楼梯上行/下行：0.9 s 缓动 + Climb 动作，落点由 groundAt(二层) 接管 */
function startClimb(st){
 if(walk.climb)return;
 const up=walk.floor===0;
 walk.climb={t:0,dur:.9,st,up};
 walk.gy=undefined;walk.keys.clear();walk.speed=0;
 if(typeof play==='function')play('Climb');
}
function stepClimb(dt){
 const c=walk.climb;if(!c)return false;
 c.t=Math.min(1,c.t+dt/c.dur);
 const e=c.t*c.t*(3-2*c.t),p=c.st;
 const a=c.up?p.base:p.top,b=c.up?p.top:p.base;
 walk.x=a[0]+(b[0]-a[0])*e;walk.y=a[1]+(b[1]-a[1])*e;
 const g0=UP+.07,g1=UP+p.h;
 walk.climbY=c.up?g0+(g1-g0)*e:g1+(g0-g1)*e;
 roamPose();
 mio.position.y=walk.climbY+.003;mioShadow.position.y=walk.climbY+.005;
 if(c.t>=1){
  walk.climb=null;walk.climbY=undefined;walk.gy=undefined;walk.floor=c.up?1:0;
  if(typeof play==='function')play('Idle');roamPose();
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
}
function roamPose(){
 walk.groundCeil=boardingArea(walk.x,walk.y)?.7:(walk.floor?1.35:.35);
 const x=X(walk.x),z=Z(walk.y),y=onPier(walk.x,walk.y)?.54:groundAt(x,z);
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
function toggleWalk(){
 if(walk.inside||!mio)return;
 walk.on=!walk.on;walk.keys.clear();walk.speed=0;walk.floor=0;walk.climb=null;walk.climbY=undefined;walk.gy=undefined;walk.target=null;joy.x=joy.y=0;joyKnob.style.transform='';
 document.body.classList.toggle('roaming',walk.on);
 $('#roam').textContent=walk.on?'返回约会　G':'自由漫游　G';
 if(!walk.on){$('#roamGoal').hidden=true;gameScene();return}
 if(typeof stageHide==='function')stageHide();
 inspecting=false;mio.visible=mioShadow.visible=true;
 const s=SPOTS[room];
 walk.x=s.x+poseX;walk.y=s.y;
 explore.maxDate=Math.max(explore.maxDate,dateIndex());
 if(!passable(walk.x,walk.y)){walk.x=13.1;walk.y=12.0}
 walk.last=performance.now();theta=0;phi=1.19;dist=.94;
 camGoal=activeView=null;expression=null;play('Idle');roamPose();
}
function stepWalk(t){
 if(!walk.on)return;
 const dt=Math.max(0,Math.min(.1,(t-walk.last)/1000));walk.last=t;
 if(walk.inside||$('dialog[open]')){walk.keys.clear();walk.speed=0;return}
 if(stepClimb(dt)||stepRide(dt))return;
 const down=(...codes)=>+codes.some(c=>walk.keys.has(c));
 theta+=dt*1.9*(down('KeyQ','ArrowLeft')-down('KeyE','ArrowRight'));
 let f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')+joy.y,r=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+joy.x;
 const jm=Math.hypot(f,r);if(jm<.12)f=r=0;else if(jm>1){f/=jm;r/=jm}
 const k=dt*(down('ShiftLeft','ShiftRight')?.57:.302);
 const dx=k*(r*Math.cos(theta)-f*Math.sin(theta)),dy=k*(f*Math.cos(theta)+r*Math.sin(theta));
 const x=walk.x,y=walk.y;
 if(passable(x+dx,y))walk.x+=dx;
 if(passable(walk.x,y+dy))walk.y+=dy;
 const moved=Math.hypot(walk.x-x,walk.y-y);
 if(moved){
  const want=Math.atan2(walk.x-x,y-walk.y);
  let turn=want-mio.rotation.y;turn=Math.atan2(Math.sin(turn),Math.cos(turn));
  mio.rotation.y+=turn*Math.min(1,dt*14);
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
 const first=!explore.visits[walk.inside];
 explore.visits[walk.inside]=1;
 const got=checkExplore();
 const n=Object.keys(explore.visits).length,title=door.label||names[walk.inside]||walk.inside;
 const el=$('#indoors');if(el){el.dataset.title=title+' · 已到访 '+n+' / '+buildings.length;el.hidden=true;}
 $('#enterShop').hidden=true;
 const h=$('#hint');
 if(first&&!got){h.textContent='新到访 · '+title+'　已到访 '+n+' / '+buildings.length;clearTimeout(enterShop.t);enterShop.t=setTimeout(()=>{if(h.textContent.startsWith('新到访'))h.textContent='已进店 · W A S D 走动 · Q E 转向 · Esc 出门'},2200)}
 else h.textContent='已进店 · W A S D 走动 · Q E 转向 · Esc 出门';
 clearTimeout(enterShop.h);enterShop.h=setTimeout(()=>{if(h.textContent.startsWith('已进店'))h.textContent=''},3200);
}
function leaveShop(){
 const el=$('#indoors');if(el)el.hidden=true;
 if(typeof leaveRoom==='function')leaveRoom();
 walk.inside=null;
 walk.keys.clear();roamPose();canvas.focus();
 const h=$('#hint');if(h&&h.textContent.startsWith('已进店'))h.textContent='';
}
$('#roam').onclick=toggleWalk;$('#enterShop').onclick=interact;$('#leaveShop').onclick=leaveShop;
window.addEventListener('blur',()=>walk.keys.clear());
window.addEventListener('keyup',e=>walk.keys.delete(e.code));
window.addEventListener('keydown',e=>{
 if($('dialog[open]'))return;
 if(!walk.on&&e.code!=='KeyG')return;
 if(e.code==='Tab'||e.code==='Enter'||e.code==='Space')return;
 e.stopImmediatePropagation();
 if(e.repeat)return;
 if(walk.inside){if(e.code==='Escape')leaveShop();else if(e.code!=='KeyR')walk.keys.add(e.code);return}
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
