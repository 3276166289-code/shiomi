// Free movement uses the map's east/north coordinates, including rotated entrances.
const walk={on:false,x:13.1,y:12.0,keys:new Set(),inside:null,last:0,step:0,speed:0};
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
function onPier(x,y){
 const lx=y>3.55?15.6:14.75+(y-1.45)*.4048;
 return Math.hypot(x-14.7,y-1.35)<.64||(y>=1.45&&y<=3.95&&Math.abs(x-lx)<.26)||(y>=3.05&&y<=3.45&&x>=17.0&&x<=17.85);
}
function passable(x,y){
 if(x<.42||x>35.55||y>25.3)return false;
 if(y>23.7&&(x<4.2||x>31.8))return false; // end-of-track headlands are solid rock
 if(y<coastY(x)+.39&&!onPier(x,y)&&!(y>=3.13&&y<3.7&&Math.abs(x-5.2)<.13))return false;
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
function nearby(){
 const {best,distance}=nearestDoor(walk.x,walk.y);
 walk.door=distance<=.54?best:null;
 $('#enterShop').hidden=!walk.door;
 $('#enterShop').textContent='进入 '+(best?.label||'')+'　E';
 $('#place').textContent=best?best.label+' · '+Math.round(distance/UNIT)+' m':'沿海步道';
}
function roamCamera(){
 target.copy(mio.position);target.y+=.2;
 updateCamera();
}
function roamPose(){
 const x=X(walk.x),z=Z(walk.y),y=onPier(walk.x,walk.y)?.54:groundAt(x,z);
 mio.position.set(x,y+.003,z);mioShadow.position.set(x,y+.005,z);
 nearby();roamCamera();
}
function toggleWalk(){
 if(walk.inside||!mio)return;
 walk.on=!walk.on;walk.keys.clear();walk.speed=0;
 document.body.classList.toggle('roaming',walk.on);
 $('#roam').textContent=walk.on?'返回约会　G':'自由漫游　G';
 if(!walk.on){gameScene();return}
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
 const down=(...codes)=>+codes.some(c=>walk.keys.has(c));
 theta+=dt*1.9*(down('KeyQ','ArrowLeft')-down('KeyR','ArrowRight'));
 const f=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),r=down('KeyD')-down('KeyA');
 const k=dt*(down('ShiftLeft','ShiftRight')?.57:.302)/Math.max(1,Math.hypot(f,r));
 const dx=k*(r*Math.cos(theta)-f*Math.sin(theta)),dy=k*(f*Math.cos(theta)+r*Math.sin(theta));
 const x=walk.x,y=walk.y;
 if(passable(x+dx,y))walk.x+=dx;
 if(passable(walk.x,y+dy))walk.y+=dy;
 const moved=Math.hypot(walk.x-x,walk.y-y);
 if(moved){
  const want=Math.atan2(walk.x-x,y-walk.y);
  let turn=want-mio.rotation.y;turn=Math.atan2(Math.sin(turn),Math.cos(turn));
  mio.rotation.y+=turn*Math.min(1,dt*14);
  if(playing!=='Walk')play('Walk');
  walk.phase=(walk.phase||0)+moved*57;
 }else if(playing==='Walk')play('Idle');
 if(moved)roamPose();else roamCamera();
}
function enterShop(){
 if(!walk.on||walk.inside||!walk.door)return;
 walk.keys.clear();walk.loaded=null;walk.inside=walk.door.key;
 explore.visits[walk.inside]=1;checkExplore();
 $('#indoors').hidden=false;
 $('#interior').src='rooms_v4/'+walk.inside+'.html?outfit='+(dateIndex()+1);
}
function leaveShop(){
 $('#indoors').hidden=true;$('#interior').src='about:blank';walk.inside=null;
 walk.keys.clear();roamPose();canvas.focus();
}
$('#roam').onclick=toggleWalk;$('#enterShop').onclick=enterShop;$('#leaveShop').onclick=leaveShop;
window.addEventListener('blur',()=>walk.keys.clear());
window.addEventListener('keyup',e=>walk.keys.delete(e.code));
window.addEventListener('keydown',e=>{
 if($('dialog[open]'))return;
 if(!walk.on&&e.code!=='KeyG')return;
 if(e.code==='Tab'||e.code==='Enter'||e.code==='Space')return;
 e.stopImmediatePropagation();
 if(e.repeat)return;
 if(walk.inside){if(e.code==='Escape')leaveShop();return}
 if(e.code==='KeyG'||e.code==='Escape')toggleWalk();
 else if(e.code==='KeyE')enterShop();
 else walk.keys.add(e.code);
},true);


window.addEventListener('message',e=>{
 if(e.source!==$('#interior').contentWindow||!walk.inside)return;
 if(e.data?.leave===walk.inside)leaveShop();
 else if(e.data?.roomReady===walk.inside&&e.data.outfit===dateIndex()+1){
  walk.loaded=walk.inside;
 }
});
const EXPLORE_TASKS=[
 {id:'visit2',name:'到访 2 处室内',need:2,pts:1},
 {id:'visit6',name:'到访 6 处室内',need:6,pts:2},
 {id:'visit12',name:'走遍 12 处室内',need:12,pts:3},
];
let explore={visits:{},claims:{},maxDate:0};
function checkExplore(){ // 同 id 只发一次奖；重复进店只记不重发
 const n=Object.keys(explore.visits).length;let got='';
 for(const t of EXPLORE_TASKS)if(!explore.claims[t.id]&&n>=t.need){explore.claims[t.id]=1;points+=t.pts;got=t.name+'　礼物值 +'+t.pts}
 if(got){
  $('#hint').textContent='探索任务完成 · '+got;
  clearTimeout(checkExplore.t);
  checkExplore.t=setTimeout(()=>{if($('#hint').textContent.startsWith('探索任务完成'))$('#hint').textContent=''},2600);
 }
 hud();
}
