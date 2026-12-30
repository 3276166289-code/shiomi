'use strict';
/* =========================================================================
 * interior.js — V10 室内合并：进店/剧情舞台全部在同一 3D 场景内完成
 *  · 按 R 进店：直接把澪放进该栋楼里已在场景中的内景（room_content / iRoom），
 *    第一/第三人称环视，室内可透过真实窗洞看到实时街景；Esc 回到门外原位。
 *  · 剧情室内舞台：不再载入 rooms_v4/*.html iframe，改为把相机与澪摆进同一场景
 *    对应房间的 STAGE_SHOT 机位，背景实时渲染（可随昼夜/天气变化）。
 * ========================================================================= */
const __stepWalk0 = stepWalk;
const __stageHide0 = stageHide;

const STAGE_SCENE_SHOT = {
  cafe:    { a: .20, p: .04, z: .48, px: -2.74, pz: 2.24,  ty: 1.04, ox: .36 },
  cake:    { a: .22, p: .04, z: .48, px: -.68,  pz: .74,   ty: 1.04, ox: .36 },
  books:   { a: .30, p: .04, z: .48, px: -1.2,  pz: -1.73, ty: 1.04, ox: .36 },
  cinema:  { a: .36, p: .04, z: .48, px: 4.15,  pz: -2.40, ty: 1.04, ox: -.32 },
  diner:   { a: .28, p: .04, z: .50, px: -1.06, pz: -.58,  ty: 1.04, ox: .36 },
  market:  { a: .25, p: .04, z: .48, px: -1.07, pz: .76,   ty: 1.04, ox: .36 },
  aqua:    { a: .08, p: .03, z: .50, px: 0,     pz: -2.86, ty: 1.04, ox: .36 },
  station: { a: .15, p: .04, z: .50, px: 0,     pz: .92,   ty: 1.04, ox: .36 },
  light:   { a: .20, p: .04, z: .50, px: .21,   pz: -.85,  ty: 1.04, ox: .34 },
  shopH:   { a: .35, p: .04, z: .48, px: -1.35, pz: 1.6,   ty: 1.04, ox: .36 },
  shopB:   { a: 2.75, p: .04, z: .48, px: -1.6, pz: 1.1,   ty: 1.04, ox: .36 },
  shopJ:   { a: .16, p: .04, z: .50, px: -.8,   pz: -1.6,  ty: 1.04, ox: .36 },
  wh3:     { a: .42, p: .04, z: .52, px: -3.15, pz: -1.8,  ty: 1.04, ox: .36 }
};

function indBaseY(key) { return key === 'light' ? .54 : UP; }
function indFloorY(key){
 const h=scene.getObjectByName('interior:'+key);
 return (key==='station'?UP+deck:indBaseY(key))+(h?.userData.blocks ? .032 : .028);
}
// 统一为店铺局部坐标。大件家具用原始占地，散件从几何包围盒补齐。
const furnishings=new Map();
function roomSolids(lot){
 if(furnishings.has(lot.key))return furnishings.get(lot.key);
 const g=scene.getObjectByName('lot:'+lot.key),h=g?.getObjectByName('interior:'+lot.key),boxes=[];
 if(!h)return boxes;
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert(),floor=indFloorY(lot.key)-g.position.y;
 for(const [x,z,w,d] of h.userData.blocks||[]){
  const u=h.scale.x;
  boxes.push([(x-w)*u,(x+w)*u,(z-d)*u,(z+d)*u,0,.14]);
 }
 h.traverse(o=>{
  if(!o.isMesh||!o.visible||o.parent.name.startsWith('seated:')||o.parent.parent?.name.startsWith('seated:'))return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  const {min:l,max:r}=o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
  if(r.y-floor<.018||l.y-floor>.53||((r.x-l.x)>lot.w*.9&&(r.z-l.z)>lot.d*.9))return;
  boxes.push([l.x,r.x,l.z,r.z,l.y-floor,r.y-floor]);
 });
 furnishings.set(lot.key,boxes);return boxes;
}
function freeInRoom(boxes,x,z,r=.071,y0=.018,y1=.36){
 return !boxes.some(b=>b[5]>y0&&b[4]<y1&&x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r);
}
function findRoomSpot(lot,x,z,dx=0,dz=0){
 const boxes=roomSolids(lot),w=lot.w/2-.104,d=lot.d/2-.104;
 const valid=(a,b)=>{
  if(Math.abs(a)>w||Math.abs(b)>d||Math.abs(a+dx)>w+.03||Math.abs(b+dz)>d+.03||!freeInRoom(boxes,a,b))return false;
  if(dx||dz)for(let i=1;i<=14;i++){
   if(!freeInRoom(boxes,a+dx*i/14,b+dz*i/14,.025,.20,.32))return false;
  }
  return true;
 };
 if(valid(x,z))return [x,z];
 for(let step=1;step<100;step++){
  const radius=.035*step,parts=Math.ceil(radius*170);
  for(let k=0;k<parts;k++){
   const angle=k*2*Math.PI/parts,a=x+radius*Math.cos(angle),b=z+radius*Math.sin(angle);
   if(valid(a,b))return [a,b];
  }
 }
 return null;
}
function indScale(key) {
  const g = scene.getObjectByName('lot:' + key), h = g && g.getObjectByName('interior:' + key);
  if (!h) return 1;
  const sx = h.scale.x;
  return Math.abs(sx - 1) < 1e-6 ? 1 : sx / UNIT;   // room_content 挂载组按 UNIT*sc 缩放；自营内景组为 1
}
function indMap(lot, lx, lz) {
  const c = Math.cos(lot.rot || 0), s = Math.sin(lot.rot || 0);
  return [lot.x + lx * c + lz * s, lot.y + lx * s - lz * c];
}
function indLocal(lot, mx, my) {
  const c = Math.cos(lot.rot || 0), s = Math.sin(lot.rot || 0), dx = mx - lot.x, dy = my - lot.y;
  return [dx * c + dy * s, dx * s - dy * c];
}
/* 室内坐标（lot 局部、lot 单位）→ 世界坐标 */
function indWorld(lot, lx, ly, lz) {
  const c = Math.cos(lot.rot || 0), s = Math.sin(lot.rot || 0);
  return new THREE.Vector3(X(lot.x) + lx * c + lz * s, indBaseY(lot.key) + ly, Z(lot.y) - lx * s + lz * c);
}

/* ---------------- 按 R 进店：同一场景内走入内景 ---------------- */
function enterRoom(key, door) {
  const lot = lots.find(l => l.key === key);
  if (!lot) return false;
  const sc = indScale(key);
  const hw = Math.max(.2, lot.w / 2 - .10);
  const hzF = Math.max(.16, lot.d / 2 - .11);
  const hzB = -Math.max(.16, lot.d / 2 - .10);
  let [lx, lz] = indLocal(lot, lot.door[0], lot.door[1]);
  lx *= .45;
  const mid = (hzB + hzF) / 2;
  lz = Math.max(hzB + .22, Math.min(hzF - .22, mid + .04));   // 站到房间中部，身后留出取景空间
  lx = Math.max(-hw + .14, Math.min(hw - .14, lx));
  const stair=scene.getObjectByName('lot:'+key)?.userData.upper;
  if(key==='cinema'){lx=.09;lz=.92}
  // Spawn beside the entrance with a clear lateral path to the first tread.
  const spawn=stair?findRoomSpot(lot,stair.balcony||key==='school'?stair.x+.34:0,hzF-.008):findRoomSpot(lot,lx,lz);
  if(!spawn)return false;
  [lx,lz]=spawn;
  walk.in = {
    doorUntil:performance.now()+720,
    project:key==='cinema'?scene.getObjectByName('interior:cinema').userData.project:null,
    filmStart:performance.now(),
    boxes:roomSolids(lot), lower:roomSolids(lot),
    stair,level:0,
    key, lot, sc, hw, hzB, hzF, lx, lz,
    floorY: indFloorY(key), baseY: indBaseY(key),
    theta: lot.rot || 0, phi: key==='cinema'?1.25:1.17,
    dist: Math.max(.42, Math.min(.85, lot.d * .42)), near:camera.near, fov:camera.fov,
    out: { x: walk.x, y: walk.y }
  };
  /* 注意：不改 walk.x / walk.y —— 出门后仍站在进门前的位置（与旧版一致） */
  walk.motion={};walk.speed = 0; walk.target = null;
  document.body.classList.toggle('in-cinema',key==='cinema');
  camera.near=.012; camera.fov=key==='cinema'?70:54; camera.updateProjectionMatrix();
  camGoal=null; drag=null;
  mio.rotation.y = Math.PI+(lot.rot || 0);           // 面朝室内（lot 局部 -z）
  mioShadow.visible = true;
  return true;
}
function leaveRoom() {
  const r = walk.in;
  if (!r) return;
  if(r.stair){$('#upperLook').hidden=true;walk.tread=null;if(playing==='Climb')play('Idle')}
  document.body.classList.remove('watching-film','in-cinema');
  walk.in = null;
  walk.x=r.out.x; walk.y=r.out.y;
  camera.near=r.near; camera.fov=r.fov; camera.updateProjectionMatrix();
  drag=null; mio.visible=mioShadow.visible=true;
  if(playing==='Walk')play('Idle');
  walk.keys.clear();
}

// Velocity is in map units/s. Filter in world space so turning never snaps the stride.
function stride(state,dt,yaw,f,r,speed){
  const x=speed*(r*Math.cos(yaw)-f*Math.sin(yaw)), y=speed*(f*Math.cos(yaw)+r*Math.sin(yaw));
  const v=state.velocity??={x:0,y:0};
  const rate=!(f||r)?32:v.x*x+v.y*y<0?32:26;
  const a=1-Math.exp(-rate*dt);
  v.x+=(x-v.x)*a; v.y+=(y-v.y)*a;
  if(!(f||r)&&Math.hypot(v.x,v.y)<.012)v.x=v.y=0;
  return [v.x*dt,v.y*dt];
}
function easeView(state,dt,axis){
  const k=1-Math.exp(-24*dt);
  state.turn=(state.turn||0)*(1-k)+axis*2.12*k;
  const take=key=>{const total=state[key]||0;state[key]=total*(1-k);return total*k};
  return [state.turn*dt+take('panX'),take('panY'),Math.exp(take('zoom'))];
}
// Local +z points to the street. The stair can only be entered from its landings.
function storeyFree(r,x,z){
  const a=r.stair;
  if(!a)return freeInRoom(r.boxes,x,z);
  const balcony=r.level&&a.balcony;
  if(balcony&&z>r.hzF){
    if(z<balcony.edge+.081)return Math.abs(x-balcony.center)<balcony.half-.055;
    return Math.abs(x)<.253;
  }
  const edge=a.x+a.width/2, inLane=x<edge;
  if(z<a.start+.066&&z>a.end-.066&&Math.abs(x-edge)<.074)return false;
  if(inLane){
    if(!r.level&&z<a.end && !r.onSteps)return false;
    if(r.level&&z>a.end && !r.onSteps && r.lx>=edge)return false;
    if(r.level&&!r.onSteps&&z>a.start-.02)return false;
    if(z<a.start&&z>a.end)return Math.abs(x-a.x)<a.width/2-.059;
    if(z<=a.end)return r.level===1||r.onSteps;
    return !r.level||r.onSteps;
  }
  if(r.onSteps)return false;
  if(!r.level&&Math.hypot(x-a.sign[0],z-a.sign[1])<.078)return false;
  return freeInRoom(r.boxes,x,z);
}
function toggleUpperLook(){
  const r=walk.in;if(!r?.level||r.onSteps)return;
  r.look=!r.look;
  if(r.look)r.savedView=[r.theta,r.phi];
  else if(r.savedView)[r.theta,r.phi]=r.savedView;
  r.aim=r.look?Math.atan2(Math.sin(Math.PI+r.lot.rot-r.theta),Math.cos(Math.PI+r.lot.rot-r.theta)):0;
  $('#upperLook').textContent=r.look?'回到背后　V':'窗边视角　V';
}
function updateStorey(r,dt,dz){
  const a=r.stair,edge=a.x+a.width/2;
  const phase=(a.start-r.lz)/(a.start-a.end)*a.count;
  r.onSteps=r.lx<edge && phase>0&&phase<a.count;
  if(r.onSteps){
    r.look=false;r.aim=0;r.phi=Math.min(1.65,Math.max(.82,r.phi));
    const n=Math.floor(phase),f=phase-n;
    const level=n+THREE.MathUtils.smoothstep(f,.04,.86);
    r.floorY=r.baseY+a.base+(a.top-a.base)*level/a.count;
    r.direction=Math.abs(dz)>1e-6?Math.sign(-dz):(r.direction||1);
    walk.tread={phase,dir:r.direction,run:(a.start-a.end)/a.count,rise:(a.top-a.base)/a.count,level,count:a.count};
    if(playing!=='Climb')play('Climb');
  }else{
    if(r.lx<edge)r.level=+(phase>=a.count);
    r.floorY=r.baseY+(r.level?a.top:a.base);
    r.boxes=r.level?a.boxes:r.lower;
    walk.tread=null;
    if(playing==='Climb')play('Idle');
  }
  const status=r.onSteps?'steps':r.level?'upper':'lower';
  if(r.status!==status){
    r.status=status;
    const b=$('#upperLook');b.hidden=status!=='upper';b.onclick=toggleUpperLook;b.textContent='窗边视角　V';
    if(typeof displayShopAction==='function')displayShopAction(status==='lower'?r.key:null);
    $('#walkHelp').textContent=r.onSteps?'沿楼梯行走 · 松键停步':r.level?(a.terrace?'穿过后门到露台 · V 平视 · 原路下楼':a.balcony?'沿后墙右转 · 从左侧推拉门上阳台 · V 平视':'出楼梯右转到窗边 · V 平视 · 原路下楼'):'A 向左到木梯 · W 上二楼 · F 互动';
  }
  const label=r.onSteps?'木梯 · '+Math.min(a.count,Math.floor(phase)+1)+' / '+a.count:r.level?'2F · '+a.title:'1F · 左侧木梯通往二楼';
  if($('#place').textContent!==label)$('#place').textContent=label;
  if(r.aim){
    const turn=r.aim*(1-Math.exp(-10*dt));r.theta+=turn;r.aim-=turn;
    r.phi+=(1.31-r.phi)*(1-Math.exp(-10*dt));
    if(Math.abs(r.aim)<.004)r.aim=0;
  }
}
function stepIndoor(t) {
  const r = walk.in;
  if (!r) return;
  const dt = Math.max(0, Math.min(.1, (t - walk.last) / 1000)); walk.last = t;
  if ($('dialog[open]')) { walk.keys.clear(); r.velocity=null;r.turn=0;return; }
  if(r.project){
    const reel=explore.cards?.cinema??0;
    r.project(reel,(t-r.filmStart)*.001);
    const hall=r.lz<.38;
    if(hall!==r.hall){
      r.hall=hall;displayShopAction('cinema');
      $('#place').textContent=hall?'潮见电影院 · 01 厅':'潮见电影院 · 前厅';
      $('#walkHelp').textContent=hall?'F 入座 / 起身 · R 出门':'F 前台选片 · 从右侧检票口进入 01 厅';
    }
    if(r.watching){
      mio.visible=mioShadow.visible=false;
      const screenZ=-r.lot.d/2+.086;
      const fov=360/Math.PI*Math.atan(Math.max(.51,.85/camera.aspect)/(.206-screenZ));
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
      camera.position.copy(indWorld(r.lot,0,.529,.206));
      camera.lookAt(indWorld(r.lot,0,.433,screenZ));
      camera.updateMatrixWorld();return;
    }
  }
  const down = (...c) => +c.some(k => walk.keys.has(k));
  const [yaw,pitch,zoom]=easeView(r,dt,down('KeyQ')-down('KeyE'));
  r.theta+=yaw;r.phi=Math.max(r.look?.39:.82,Math.min(r.look?2.25:1.65,r.phi+pitch));r.dist=Math.max(.27,Math.min(1.1,r.dist*zoom));
  let f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + (typeof joy !== 'undefined' ? joy.y : 0);
  let rr = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + (typeof joy !== 'undefined' ? joy.x : 0);
  const jm = Math.hypot(f, rr); if (jm < .12) f = rr = 0; else if (jm > 1) { f /= jm; rr /= jm; }
  const [dxm,dym]=stride(r,dt,r.theta,f,rr,r.onSteps?.113:(down('ShiftLeft','ShiftRight')?.49:.28));
  const lot = r.lot, c = Math.cos(lot.rot || 0), s = Math.sin(lot.rot || 0);
  const dlx = dxm * c + dym * s, dlz = dxm * s - dym * c;
  const ox = r.lx, oz = r.lz;
  const left=r.stair?r.stair.x-.068:-r.hw;
  r.lx = Math.max(left, Math.min(r.hw, r.lx + dlx));
  if(!storeyFree(r,r.lx,oz))r.lx=ox;
  const deck=r.level&&r.stair?.terrace;
  const inDoor=deck&&Math.abs(r.lx-(deck.entry[0]-lot.x))<.082;
  if(deck&&oz<r.hzB&&!inDoor)r.lx=ox;
  r.lz = Math.max(inDoor||oz<r.hzB?-lot.d/2-.046:r.hzB, Math.min(r.level&&r.stair.balcony?r.stair.balcony.limit:r.hzF, r.lz + dlz));
  if(!storeyFree(r,r.lx,r.lz))r.lz=oz;
  if(deck&&r.lz<=-lot.d/2+.006){
    r.out={x:lot.x+r.lx,y:deck.entry[1]+.122};
    walk.floor=1;walk.deckBounds=deck.bounds;walk.deckTable=deck.table;
    theta=r.theta;phi=r.phi;walk.gy=undefined;walk.motion={};
    leaveShop();return;
  }
  if(r.stair)updateStorey(r,dt,r.lz-oz);
  const mvx = r.lx - ox, mvz = r.lz - oz;
  const moved = Math.hypot(mvx, mvz);
  const [mx, my] = indMap(lot, r.lx, r.lz);
  const w = indWorld(lot, r.lx, 0, r.lz);
  mio.position.set(w.x, r.floorY + .003, w.z);
  mioShadow.position.set(w.x, r.floorY + .006, w.z);
  if (moved > 1e-5) {
    const dxm2 = mvx * c + mvz * s, dym2 = mvx * s - mvz * c;   // 局部位移 → 地图位移
    const ang = r.onSteps?lot.rot+(r.direction>0?Math.PI:0):Math.atan2(dxm2, -dym2);
    let turn = ang - mio.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    mio.rotation.y += turn * (1-Math.exp(-17*dt));
    if (playing !== 'Walk' && playing !== 'Climb') play('Walk');
    walk.phase = (walk.phase || 0) + moved * (typeof walkRate === 'function' ? walkRate() : 65);
  } else if (playing === 'Walk') play('Idle');
  /* 室内相机：绕澪第三人称；若机位会越过墙/顶棚，沿视线向澪收近，绝不穿墙 */
  const sp = Math.sin(r.phi), cp = Math.cos(r.phi);
  const wx = sp * Math.sin(r.theta) * r.dist, wz = sp * Math.cos(r.theta) * r.dist, wy = cp * r.dist;
  const offx = wx * c - wz * s, offz = wx * s + wz * c, offy = wy;
  const balcony=r.level&&r.stair.balcony;
  const frontLimit=balcony&&r.lz>r.hzF?balcony.limit:r.hzF;
  if(r.look){
    mio.visible=mioShadow.visible=false;
    // Shift the eye with the head. Limit the lean at the actual window recess.
    const eye=r.floorY+.297,lean=.044;
    const eyeX=THREE.MathUtils.clamp(r.lx-lean*Math.sin(r.theta-lot.rot),-r.hw,r.hw+.027);
    const eyeZ=THREE.MathUtils.clamp(r.lz-lean*Math.cos(r.theta-lot.rot),r.hzB-.026,frontLimit+.03);
    camera.position.copy(indWorld(lot,eyeX,eye-r.baseY,eyeZ));
    camera.lookAt(camera.position.x-wx,eye-wy,camera.position.z-wz);
    camera.updateMatrixWorld();return;
  }
  const ceilLy = (r.floorY - r.baseY) + Math.max(.34, .56 * Math.min(1, r.sc) - .03);
  const y0 = (r.floorY - r.baseY) + .17;
  let tt = 1;
  const lim = (o, lo, hi, v) => { if (o > 1e-6) tt = Math.min(tt, (hi - v) / o); else if (o < -1e-6) tt = Math.min(tt, (lo - v) / o); };
  lim(offx, -r.hw + .06, r.hw - .06, r.lx);
  lim(offz, r.hzB + .06, r.project ? lot.d/2-.046 : frontLimit-.04, r.lz);
  lim(offy, (r.floorY - r.baseY) + .11, ceilLy, y0);
  tt = Math.max(0, tt);
  // Keep the boom in the flight opening, away from the slab and upper balustrade.
  if(r.stair){
    const a=r.stair,edge=a.x+a.width/2;
    if(r.onSteps){
      lim(offx,a.x-a.width/2+.023,edge-.024,r.lx);
      lim(offy,a.base+.11,a.top+.536,y0);
      if(offz<0)tt=Math.min(tt,.128/-offz);
      if(offz>0&&y0+offy*tt>a.top-.06)tt=Math.min(tt,Math.max(0,(a.start-.028-r.lz)/offz));
    }else if(r.lx>=edge&&offx<0&&r.lz>a.end-.06&&r.lz<a.start+.06)
      tt=Math.min(tt,(r.lx-edge-.025)/-offx);
    tt=Math.max(0,tt);
  }
  // 从肩部到相机逐段检查柜台、隔断和书架。
  for(let i=1;i<=24;i++){
    const f=tt*i/24, y=.23+(.17+offy*tt-.23)*i/24;
    if(r.stair&&!r.onSteps){
      const a=r.stair,x=r.lx+offx*f,z=r.lz+offz*f,edge=a.x+a.width/2;
      if(Math.abs(z)<a.start+.022&&((Math.abs(x-edge)<.028&&(!r.level||y<.24))||
        (x<edge&&!r.level&&y<(a.start-z)/(a.start-a.end)*(a.top-a.base)+.04))){
        tt=tt*(i-1)/24;break;
      }
    }
    if(!r.onSteps&&!freeInRoom(r.boxes,r.lx+offx*f,r.lz+offz*f,.024,y-.022,y+.022)){
      tt=tt*(i-1)/24;break;
    }
  }
  // 靠墙自动切换为人物视角，避免相机穿墙或被后脑挡满。
  r.arm=Math.min(tt*r.dist,(r.arm??r.dist)+dt*1.55);
  tt=r.arm/r.dist;
  const close = r.close = r.arm < (r.close?.245:.205);
  mio.visible = !close; mioShadow.visible = !close;
  if(close){
    camera.position.set(w.x,r.floorY+.293,w.z);
    camera.lookAt(w.x-wx,r.floorY+.293-wy,w.z-wz);
    camera.updateMatrixWorld();
    return;
  }
  const cpw = indWorld(lot, r.lx + offx * tt, y0 + offy * tt, r.lz + offz * tt);
  camera.position.copy(cpw);
  camera.lookAt(w.x, r.floorY + .23, w.z);
  camera.updateMatrixWorld();
}

// 在模板的室外相机处理器之前消费室内指针事件。
canvas.addEventListener('pointerdown',e=>{
  if(!walk.in)return;
  e.stopImmediatePropagation(); canvas.setPointerCapture(e.pointerId);
  walk.in.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
},true);
canvas.addEventListener('pointermove',e=>{
  const r=walk.in,p=r?.pointer;
  if(!p||p.id!==e.pointerId)return;
  e.stopImmediatePropagation();
  r.aim=0; r.panX=(r.panX||0)-(e.clientX-p.x)*.005;
  r.panY=(r.panY||0)-(e.clientY-p.y)*.005;
  p.x=e.clientX;p.y=e.clientY;
},true);
for(const ev of ['lostpointercapture','pointercancel','pointerup'])canvas.addEventListener(ev,e=>{
  if(walk.in?.pointer?.id===e.pointerId)walk.in.pointer=null;
},true);
canvas.addEventListener('wheel',e=>{
  if(!walk.in)return;
  e.preventDefault(); e.stopImmediatePropagation();
  walk.in.zoom=(walk.in.zoom||0)+e.deltaY*.0011;
},{capture:true,passive:false});

stepWalk = function (t) {
  // Keep collision steps small even when rendering at 3–10 fps.
  if (!walk.on && !walk.inside) return;
  const elapsed=Math.max(0,Math.min(350,t-walk.last));
  const count=Math.max(1,Math.ceil(elapsed/50));
  for(let i=1;i<=count;i++){
    const now=t-elapsed*(1-i/count);
    if(walk.inside && walk.in) stepIndoor(now);
    else __stepWalk0(now);
  }
};

/* ---------------- 剧情室内舞台：同一场景内取景 ---------------- */
function stageScenePlace(r) {
  const lot = lots.find(l => l.key === r);
  if (!lot || !mio) return false;
  clearSeat();
  if(placeSeat(r,lot))return true;
  if(r==='cinema')scene.getObjectByName('interior:cinema').userData.project(key==='t4_in'?-1:-2,0);
  const S = Object.assign({ m: 1, a: .2, p: .04, z: .48, px: 0, pz: 0, ty: 1.04, ox: .36 }, STAGE_SCENE_SHOT[r] || {});
  const ry = S.ry === undefined ? S.a + .14 : S.ry;
  const sc = indScale(r), U = UNIT * sc, rot = lot.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
  const baseY = indFloorY(r), lift = 0;
  const W = (xm, ym, zm) => new THREE.Vector3(
    X(lot.x) + (xm * U) * c + (zm * U) * s,
    baseY + lift + ym * U,
    Z(lot.y) - (xm * U) * s + (zm * U) * c
  );
  // 机位以米表示，lot.w/d 已是世界单位。保持相机和人物相对位置一起平移。
  const aspect = Math.max(.4, innerWidth / innerHeight);
  const l = Math.max(2.12,4.35*S.z)/sc;
  const dx = Math.sin(S.a)*Math.cos(S.p), dz = Math.cos(S.a)*Math.cos(S.p);
  const ox = S.ox*Math.min(1,aspect)/sc, ty=(S.ty+.105)/sc;
  const ax=ox*Math.cos(S.a), az=-ox*Math.sin(S.a);
  const hw=(lot.w*.5-.07)/U, hd=(lot.d*.5-.07)/U;
  const fit=(pos,offset,limit)=>Math.max(-limit-Math.min(0,offset),Math.min(limit-Math.max(0,offset),pos));
  const x=fit(S.px,ax+dx*l,hw)*U,z=fit(S.pz,az+dz*l,hd)*U;
  const spot=findRoomSpot(lot,x,z,(ax+dx*l)*U,(az+dz*l)*U)||findRoomSpot(lot,x,z);
  if(!spot)return false;
  const px=spot[0]/U,pz=spot[1]/U;
  const mp=W(px,.004,pz);
  mio.position.copy(mp); mio.rotation.y=rot+ry; mio.visible=true;
  mioShadow.position.set(mp.x,mp.y+.003,mp.z); mioShadow.visible=true;
  camera.fov = 43; camera.updateProjectionMatrix();
  camera.position.copy(W(px+ax+dx*l,ty+Math.sin(S.p)*l,pz+az+dz*l));
  camera.lookAt(W(px+ax,ty,pz+az));
  camera.updateMatrixWorld();
  return true;
}
function stageHiddenByMode(n) {
  if (typeof walk !== 'undefined' && walk.on) return true;
  if (inspecting) return true;
  if (!n) return true;
  const v05 = window.__storyV05;
  if (v05 && v05.SR && v05.SR.active) return true;
  if (window.companionActive && window.companionActive()) return true;
  if (window.mgActive && window.mgActive()) return true;
  if (n.travel || n.ride) return true;
  return false;
}
stageSet = function () {
  const el = $('#storyStage'); if (!el) return;
  const n = nodes[key];
  const want = (stageHiddenByMode(n) || !n.stage) ? '' : n.stage;
  if (!want) { if (!el.hidden || stage.want) stageHide(); return; }
  if (stage.failed === want) return;
  stage.want = want;
  if (!stageScenePlace(want)) { stageFail(want); return; }
  stage.ready = want; stage.failed = ''; stage.loadedUrl = 'scene:' + want;
  const f = $('#stageFrame');
  if (f && f.dataset.src !== 'inscene') { f.dataset.src = 'inscene'; try { f.src = 'about:blank'; } catch (e) {} }
  el.hidden = false; el.classList.add('on');
  document.body.classList.add('staged');
  townPause(false);
};
stageHide = function () {
  clearSeat();
  __stageHide0();
  camera.fov = 45; camera.updateProjectionMatrix();
  if (typeof stage !== 'undefined') { stage.cam = null; }
};
stageFail = function (r) {
  clearTimeout(stage.timer); stage.timer = 0; stage.failed = r; stage.ready = ''; stage.want = '';
  const el = $('#storyStage'); if (el) { el.hidden = true; el.classList.remove('on'); }
  document.body.classList.remove('staged');
  townPause(false);
  camera.fov = 45; camera.updateProjectionMatrix();
};
stageDone = function (r) { if (stage.want === r) stage.ready = r; };
stageShot = function () {};
stagePreload = function () {};
stageUrl = function (r) { return 'scene:' + r; };

window.__interiorV10 = {
  enterRoom, leaveRoom, stepIndoor, stageScenePlace,
  get in() { return walk.in || null; }
};

// Seat anchors use the same local axes as the chairs. The camera is the other seat.
const seatSet={
 cafe:[.14,-.10,.50,.52,.305,.31],
 cake:[.02,.20,1.98,.505,.341,.21],
 books:[-.105,.16,1.52,.28,.345,.445],
 diner:[-.35,.18,1.91,.115,.305,.31],
 cinema:[-.087,-.72,Math.PI,-.215,.295,-1.19]
};
const seatProps=new Map();
function clearSeat(){
 const a=stage.seated;if(!a)return;
 a.group.visible=false;
 for(const [m,visible] of a.hidden)m.visible=visible;
 stage.seated=null;
}
function placeSeat(r,lot){
 const cfg=seatSet[r];
 if(!cfg||['t3_in','t3_a','cake_start','cake_start__pad','t4_lob_q_r0','t4_lob_q_r1','t4_lob_q_r2'].includes(key)||key.startsWith('test3'))return false;
 const [x,z,yaw,ex,ey,ez]=cfg,room=scene.getObjectByName('interior:'+r);
 const W=(x,y,z)=>indWorld(lot,x,y,z);
 const cinema=r==='cinema';
 const group=seatProps.get(r)||new THREE.Group();
 const a=stage.seated={group,r,start:performance.now(),key,hidden:[]};
 const hide=m=>{if(m){a.hidden.push([m,m.visible]);m.visible=false}};
 if(r==='cafe'){hide(room.getObjectByName('cafe:windowCup'));hide(room.getObjectByName('detail:冲泡双人咖啡'))}
 if(r==='cake')hide(room.getObjectByName('detail:装饰草莓蛋糕'));
 if(r==='books'){
  // Lower the stack for the open album. The original display returns after the scene.
  for(const m of room.children)if(m.isMesh&&m.geometry.type==='BoxGeometry'&&Math.abs(m.position.x-.1)<.001&&m.position.y>.15&&m.position.y<.27)hide(m);
  for(const m of room.getObjectByName('details:books').children)if(m.isMesh&&Math.abs(m.position.y-.276)<.001)hide(m);
 }
 if(!seatProps.has(r)){
  group.name='seated:'+r;room.add(group);seatProps.set(r,group);
  const ivory='#fff0c9';
  if(r==='cake'){
   for(let i=0;i<3;i++)cyl(group,.047,.047,.012,i===1?'#e89c71':ivory,0,.203+.012*i,0,32);
   for(let i=0;i<5;i++)cyl(group,.005,.01,.018,'#cf3549',.031*Math.sin(i*1.257),.242,.031*Math.cos(i*1.257),10);
  }else if(r==='books'){
   const leaf=new THREE.Group();group.add(leaf);leaf.position.set(.094,.17,.08);
   box(group,.212,.011,.123,'#8c5942',.094,.161,.08);
   box(group,.204,.002,.115,ivory,.094,.168,.08);
   box(leaf,.099,.002,.108,ivory,.05,0,0);
   box(leaf,.075,.001,.064,'#78a2ac',.056,.0016,0);
   box(leaf,.027,.001,.064,'#f3be88',.08,.0024,0);
  }else if(r==='diner'){
   cyl(group,.045,.026,.041,'#943d35',0,.201,0,28);
   cyl(group,.041,.041,.003,'#d48939',0,.222,0,28);
   for(let i=-1;i<=1;i++)box(group,.014,.006,.012,ivory,i*.019,.224,i*.008);
  }else if(r==='cafe'){
   for(const color of ['#21665e',ivory]){
    const cup=new THREE.Group();group.add(cup);
    cyl(cup,.017,.013,.024,color,0,.012,0,28);
    cyl(cup,.015,.015,.0015,'#633420',0,.024,0,28);
    const handle=new THREE.Mesh(new THREE.TorusGeometry(.008,.002,8,22),mat(color));
    handle.position.set(.018,.013,0);cup.add(handle);
   }
  }else{
   cyl(group,.038,.028,.067,'#d34c42',0,0,0,24);
   cyl(group,.036,.035,.013,ivory,0,.016,0,24);
   for(let i=0;i<18;i++){
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.01,1),mat(i%2?ivory:'#ffc66c'));
    m.position.set(Math.sin(i*2.4)*.026,.034+.008*Math.sin(i*1.8),Math.cos(i*2.4)*.026);group.add(m);
   }
  }
 }
 group.visible=true;

 if(cinema)room.userData.project(key==='t4_in'?-1:-2,0);
 mio.position.copy(W(x,cinema?.067:.016,z));mio.rotation.y=lot.rot+yaw;mio.visible=true;mioShadow.visible=false;
 camera.position.copy(W(ex,ey,ez));
 camera.fov=Math.max(39,Math.min(74,360/Math.PI*Math.atan(.32/camera.aspect)));
 camera.updateProjectionMatrix();
 camera.lookAt(W(x+(cinema?.054:.012),cinema?.237:r==='cafe'?.15:.194,z));camera.updateMatrixWorld(true);
 return true;
}
const seatTurn=new THREE.Matrix4(),seatTilt=new THREE.Matrix4();
// Rotate the forearm and hand together around the posed elbow, preserving skin weights.
function reachSeated(bone,angle,lift){
 const joints=mioUniforms.joints.value;
 const pivot=new THREE.Vector3(bone===8?-.215:.215,-.03,1.04).applyMatrix4(joints[bone]);
 seatTurn.makeRotationZ(angle).multiply(seatTilt.makeRotationX(-lift));
 seatTurn.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(seatTurn)));
 for(const i of [bone,bone+1])joints[i].premultiply(seatTurn);
}
function seatMotion(t){
 const {group:g,r,start,key:k}=stage.seated;
 const sec=Math.max(0,(t-start)/1000),f=THREE.MathUtils.smootherstep(sec,0,1.65),arc=Math.sin(f*Math.PI);
 const nod=(r==='cake'||r==='cafe'?-.20:-.405)+.045*Math.sin(sec*1.7)+.13*arc;
 const head=mioUniforms.joints.value[5];
 seatTurn.makeRotationZ(({cinema:.21,books:-.52,cake:-.31,diner:-.47,cafe:.17}[r])+.09*Math.sin(sec*.94));
 seatTilt.makeRotationX(nod);
 seatTurn.multiply(seatTilt);
 const pivot=new THREE.Vector3(0,0,1.38).applyMatrix4(head);
 head.premultiply(seatTurn.setPosition(pivot.clone().sub(pivot.clone().applyMatrix4(seatTurn))));
 if(r==='books')g.children[0].rotation.z=k==='t3_cover'?.04:k==='book_turn'?Math.PI*f:Math.PI-.04;
 if(r==='cake'){g.scale.setScalar(.74);g.position.set(.16,.051,.12);g.rotation.y=k==='cake_turn'?Math.PI*f:Math.PI}
 if(r==='cafe'){
  const clink=k==='cafe_clink',heart=k==='cafe_heart'||k==='cafe_still';
  const u=clink?arc:heart?(k==='cafe_still'?1:f):0;
  const [a,b]=g.children;
  a.position.set(.25-.018*u,.161+.017*arc*Number(clink),.007+.020*u);
  b.position.set(.19+.018*u,.161+.017*arc*Number(clink),.073-.020*u);
  a.rotation.y=heart?-.35-1.72*u:.78;b.rotation.y=a.rotation.y+Math.PI;
  reachSeated(8,.28*u,.19*u);
 }
 if(r==='diner'){
  g.scale.setScalar(.64);
  g.position.set(-.22+(k==='t5_in'?.034:k==='diner_soup'?.034*(1-f):0),.064,.08);
  reachSeated(8,.16*arc,.16*arc);
 }
 if(r==='books')reachSeated(8,.18*arc,.16*arc);
 if(r==='cake')reachSeated(8,.26*arc,.23*arc);
 if(r==='cinema'){
  const share=k==='t4_in'?0:k==='cinema_share'?f:1;
  g.scale.setScalar(.54);
  g.position.set(-.017+.017*share,.208+.012*arc,-.795);
  reachSeated(8,-.24*share,.18*arc);
 }
}
