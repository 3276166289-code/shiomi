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
  cinema:  { a: .18, p: .04, z: .48, px: 2.54,  pz: .33,   ty: 1.04, ox: .36 },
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
function indFloorY(key) { return (key === 'station' ? UP + deck : key === 'light' ? .54 : UP) + .036; }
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
  const hw = Math.max(.2, lot.w * sc / 2 - .06);
  const hzF = Math.max(.16, lot.d * sc / 2 - .085);
  const hzB = -Math.max(.16, lot.d * sc / 2 - .06);
  let [lx, lz] = indLocal(lot, lot.door[0], lot.door[1]);
  lx *= sc;
  const mid = (hzB + hzF) / 2;
  lz = Math.max(hzB + .22, Math.min(hzF - .22, mid + .04));   // 站到房间中部，身后留出取景空间
  lx = Math.max(-hw + .14, Math.min(hw - .14, lx));
  walk.in = {
    key, lot, sc, hw, hzB, hzF, lx, lz,
    floorY: indFloorY(key), baseY: indBaseY(key),
    theta: lot.rot || 0, phi: 1.17,
    dist: Math.max(.42, Math.min(.85, lot.d * sc * .42)),
    out: { x: walk.x, y: walk.y }
  };
  /* 注意：不改 walk.x / walk.y —— 出门后仍站在进门前的位置（与旧版一致） */
  walk.speed = 0; walk.target = null;
  mio.rotation.y = -(lot.rot || 0);           // 面朝室内（lot 局部 -z）
  mioShadow.visible = true;
  return true;
}
function leaveRoom() {
  const r = walk.in;
  if (!r) return;
  walk.in = null;
  walk.keys.clear();
}

function stepIndoor(t) {
  const r = walk.in;
  if (!r) return;
  const dt = Math.max(0, Math.min(.05, (t - walk.last) / 1000)); walk.last = t;
  if ($('dialog[open]')) { walk.keys.clear(); return; }
  const down = (...c) => +c.some(k => walk.keys.has(k));
  r.theta += dt * 1.9 * (down('KeyQ', 'ArrowLeft') - down('KeyE', 'ArrowRight'));
  let f = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + (typeof joy !== 'undefined' ? joy.y : 0);
  let rr = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + (typeof joy !== 'undefined' ? joy.x : 0);
  const jm = Math.hypot(f, rr); if (jm < .12) f = rr = 0; else if (jm > 1) { f /= jm; rr /= jm; }
  const k = dt * (down('ShiftLeft', 'ShiftRight') ? .32 : .18);
  const dxm = k * (rr * Math.cos(r.theta) - f * Math.sin(r.theta));
  const dym = k * (f * Math.cos(r.theta) + rr * Math.sin(r.theta));
  const lot = r.lot, c = Math.cos(lot.rot || 0), s = Math.sin(lot.rot || 0);
  const dlx = dxm * c + dym * s, dlz = dxm * s - dym * c;
  const ox = r.lx, oz = r.lz;
  r.lx = Math.max(-r.hw, Math.min(r.hw, r.lx + dlx));
  r.lz = Math.max(r.hzB, Math.min(r.hzF, r.lz + dlz));
  const mvx = r.lx - ox, mvz = r.lz - oz;
  const moved = Math.hypot(mvx, mvz);
  const [mx, my] = indMap(lot, r.lx, r.lz);
  const w = indWorld(lot, r.lx, 0, r.lz);
  mio.position.set(w.x, r.floorY + .003, w.z);
  mioShadow.position.set(w.x, r.floorY + .006, w.z);
  if (moved > 1e-5) {
    const dxm2 = mvx * c + mvz * s, dym2 = mvx * s - mvz * c;   // 局部位移 → 地图位移
    const ang = Math.atan2(dxm2, dym2);
    let turn = ang - mio.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    mio.rotation.y += turn * Math.min(1, dt * 14);
    if (playing !== 'Walk' && playing !== 'Climb') play('Walk');
    walk.phase = (walk.phase || 0) + moved * (typeof walkRate === 'function' ? walkRate() : 65);
  } else if (playing === 'Walk') play('Idle');
  /* 室内相机：绕澪第三人称；若机位会越过墙/顶棚，沿视线向澪收近，绝不穿墙 */
  const sp = Math.sin(r.phi), cp = Math.cos(r.phi);
  const wx = sp * Math.sin(r.theta) * r.dist, wz = sp * Math.cos(r.theta) * r.dist, wy = cp * r.dist;
  const offx = wx * c - wz * s, offz = wx * s + wz * c, offy = wy;
  const ceilLy = (r.floorY - r.baseY) + Math.max(.34, .56 * Math.min(1, r.sc) - .03);
  const y0 = (r.floorY - r.baseY) + .17;
  let tt = 1;
  const lim = (o, lo, hi, v) => { if (o > 1e-6) tt = Math.min(tt, (hi - v) / o); else if (o < -1e-6) tt = Math.min(tt, (lo - v) / o); };
  lim(offx, -r.hw + .06, r.hw - .06, r.lx);
  lim(offz, r.hzB + .06, r.hzF - .04, r.lz);
  lim(offy, (r.floorY - r.baseY) + .11, ceilLy, y0);
  tt = Math.max(.28, tt);
  const cpw = indWorld(lot, r.lx + offx * tt, y0 + offy * tt, r.lz + offz * tt);
  camera.position.copy(cpw);
  camera.lookAt(w.x, r.floorY + .23, w.z);
  camera.updateMatrixWorld();
}

stepWalk = function (t) {
  if (walk.inside && walk.in) { stepIndoor(t); return; }
  __stepWalk0(t);
};

/* ---------------- 剧情室内舞台：同一场景内取景 ---------------- */
function stageScenePlace(r) {
  const lot = lots.find(l => l.key === r);
  if (!lot || !mio) return false;
  const S = Object.assign({ m: 1, a: .2, p: .04, z: .48, px: 0, pz: 0, ty: 1.04, ox: .36 }, STAGE_SCENE_SHOT[r] || {});
  const ry = S.ry === undefined ? S.a + .14 : S.ry;
  const sc = indScale(r), U = UNIT * sc, rot = lot.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
  const baseY = indBaseY(r), lift = .032;
  const W = (xm, ym, zm) => new THREE.Vector3(
    X(lot.x) + (xm * U) * c + (zm * U) * s,
    baseY + lift + ym * U,
    Z(lot.y) - (xm * U) * s + (zm * U) * c
  );
  /* 关掉舞台之前残留的舞台位姿 */
  const mp = W(S.px, 0.004, S.pz);
  mio.position.copy(mp); mio.rotation.y = rot + ry; mio.visible = true;
  mioShadow.position.set(mp.x, mp.y + .003, mp.z); mioShadow.visible = true;
  const aspect = Math.max(.4, innerWidth / innerHeight);
  const l = 4.06 * S.z * Math.max(1, .7 / aspect) * .86;
  const dx = Math.sin(S.a) * Math.cos(S.p), dz = Math.cos(S.a) * Math.cos(S.p), dy = Math.sin(S.p);
  const tx = S.px + S.ox * Math.cos(S.a), tz = S.pz - S.ox * Math.sin(S.a), ty = S.ty;
  let cx = (tx + dx * l) * sc, cy = ty * sc + dy * l * sc, cz = (tz + dz * l) * sc;
  const hw = lot.w * sc / 2 - .06, hd = lot.d * sc / 2 - .06;
  cx = Math.max(-hw, Math.min(hw, cx)); cz = Math.max(-hd + .02, Math.min(hd - .04, cz));
  cy = Math.max(.12, Math.min(2.75, cy));
  camera.fov = 39; camera.updateProjectionMatrix();
  camera.position.copy(W(cx, cy, cz));
  camera.lookAt(W(tx, ty, tz));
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
