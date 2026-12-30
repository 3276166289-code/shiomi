/* =========================================================================
 * story_v05.js — 《汐见町 · 夏日相册》main_v05 剧情整合引擎
 * 拼在同一 <script> 末尾（game.js + bridge.js + world.js + audio.js + minigames.js + companion.js 之后）。
 * 直接重赋值外层函数绑定、改写 const 配置对象属性；SAVE_KEY 字面量为 shiomi_save_v3。
 * ========================================================================= */
(function () {
  'use strict';

  const SKEY = 'shiomi_save_v3', V2_KEY = 'shiomi_save_v2', V1_KEY = 'shiomi_save_v1';
  const AUTO_KEY = 'shiomi_auto_v3';
  const th = () => (story.endThresholds || { good: 59, mid: 49 });
  const endNames = () => (story.endNames || { good: '第二个夏天', mid: '寄往九月的明信片', low: '空着的那一页' });
  const tierOf = (x) => (x >= th().good ? 'good' : x >= th().mid ? 'mid' : 'low');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hasMg = () => !!(window.mgActive && window.mgActive());
  const hasComp = () => !!(window.companionActive && window.companionActive());
  const sfx = (n, g) => { try { if (window.AUDIO && AUDIO.sfx) AUDIO.sfx(n, g); } catch (e) {} };
  const uiSfx = (n, g) => { try { if (window.AUDIO && AUDIO.ui) AUDIO.ui(n, g); } catch (e) {} };
  const syncAudio = () => { try { if (window.AUDIO && AUDIO.sync) AUDIO.sync(); } catch (e) {} };

  /* ---------------- 追加状态字段（非 const 声明在外层，挂在模块闭包内，随 save/load 持久化） ---------------- */
  let keepsakes = [], flags = {}, pastSeen = {}, mgRanks = {}, mg2Results = {}, polaroids = [];
  let applied = {}, lastSafeKey = story.start || 'open', curChapter = '', nodeNote = '', giftExtra = '';
  let lastMgShotSrc = '', pendingMgShotSrc = '', pendingMgNote = '', lastPolaroidSrc = '';
  let mgBusy = false, travelBusy = false, escRideFast = false, runSerial = 0;

  window.__auto = false;
  try { window.__auto = localStorage.getItem(AUTO_KEY) === '1'; } catch (e) {}

  function injectV05Style() {
    if (document.getElementById('v05Style')) return;
    const st = document.createElement('style');
    st.id = 'v05Style';
    st.textContent = `
      #autoBtn{border:1px solid rgba(255,255,255,.4);background:rgba(14,46,64,.82);color:#fff5dd;border-radius:999px;padding:6px 12px;font-weight:800;cursor:pointer}
      #autoBtn[aria-pressed="true"]{background:#ffcf5c;color:#143441;border-color:#ffcf5c}
      #photoCard .pc-shot{position:static;left:auto;right:auto;top:auto;display:block;width:100%;height:auto;aspect-ratio:16/9;max-height:118px;object-fit:cover;padding:0;border:0;border-radius:6px;margin:5px 0 6px;background:#eef5f3;transform:none;box-shadow:0 1px 5px #0003}
      #pack #collection .keep{display:block;padding:4px 0;color:#275867;font-weight:600}
      #screen .pol-strip{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px}
      #screen .pol-strip .pol{background:#fffdf7;border-radius:8px;padding:7px;font-size:12px;color:#21424f;box-shadow:0 2px 6px #0002}
      #screen .hintbox{background:#fff4d6;border-left:3px solid #e2a83b;padding:8px 10px;border-radius:8px;font-size:12.5px;line-height:1.5;margin:6px 0}
      #options button.minor .ticket{background:#eef5f3}
    `;
    (document.head || document.documentElement).append(st);
  }
  injectV05Style();

  function installAutoBtn() {
    const tools = document.getElementById('tools');
    if (!tools || document.getElementById('autoBtn')) return;
    const b = document.createElement('button');
    b.id = 'autoBtn'; b.type = 'button';
    const paint = () => {
      b.setAttribute('aria-pressed', String(!!window.__auto));
      b.textContent = window.__auto ? '自动连播中' : '手动阅读';
      b.title = window.__auto ? '自动连播已开（照片/小游戏/同行/乘坐不自动翻页），点击切回手动' : '当前为手动点击/空格翻页，点击开启自动连播';
    };
    b.onclick = (e) => {
      e.stopPropagation();
      window.__auto = !window.__auto;
      try { localStorage.setItem(AUTO_KEY, window.__auto ? '1' : '0'); } catch (err) {}
      paint();
      if (window.__auto) armAuto(800); else clearTimeout(show.timer);
    };
    paint();
    const anchor = document.getElementById('motions');
    if (anchor && anchor.parentNode === tools) anchor.after(b); else tools.append(b);
  }
  installAutoBtn();

  /* ---------------- 场景锚点 SPOTS 扩充 ---------------- */
  function findPassable(x, y, maxR) {
    if (typeof passable === 'function' && passable(x, y)) return [x, y];
    for (let r = .08; r <= (maxR || 1.5); r += .08) {
      for (let a = 0; a < 24; a++) {
        const tx = x + Math.cos(a * Math.PI / 12) * r, ty = y + Math.sin(a * Math.PI / 12) * r;
        if (typeof passable === 'function' && passable(tx, ty)) return [+tx.toFixed(3), +ty.toFixed(3)];
      }
    }
    return [13.1, 12.0];
  }
  function lotFrontSpot(lotKey, opts) {
    const l = lots.find(o => o.key === lotKey);
    if (!l) return { x: 13, y: 13, theta: 0, dist: 1.1, phi: 1.32, up: .2 };
    const vx = l.door[0] - l.x, vy = l.door[1] - l.y, vl = Math.hypot(vx, vy) || 1;
    const nx = vx / vl, ny = vy / vl;
    const p = findPassable(l.door[0] + nx * .42, l.door[1] + ny * .42, 1.4);
    const o = opts || {};
    return Object.assign({
      x: p[0], y: p[1],
      theta: +(Math.atan2(nx, -ny) + (o.turn || 0)).toFixed(3),
      dist: o.dist || 1.15, phi: o.phi || 1.31, up: o.up || .205
    }, o.over || {});
  }

  Object.assign(SPOTS, {
    station_street: { x: 14.9, y: 21.5, theta: 2.2, dist: 1.12, phi: 1.38, up: .19, groundY: .22 },
    station_front: { x: 13.1, y: 21.1, theta: Math.PI - .12, dist: 1.2, phi: 1.29, up: .205 },
    terrace: { x: 23.31, y: 22.6, theta: 1.45, dist: 1.06, phi: 1.33, up: .18, groundY: .86 },
    harbour: { x: 28.95, y: 6.65, theta: 2, dist: .88, phi: 1.34, up: .19 },
    lighthouse_out: { x: 15.1, y: 2.4, theta: 3.5, dist: 1.05, phi: 1.36, up: .18, groundY: .54 },
    ferris: { x: -0.2, y: 12.5, theta: 1.0, dist: 1.12, phi: 1.36, up: .19, groundY: .228 },
    market: lotFrontSpot('market', { turn: .2 }),
    station: lotFrontSpot('station', { turn: .1, dist: 1.25 }),
    light: lotFrontSpot('light', { turn: -.2, dist: 1.2 }),
    shopH: lotFrontSpot('shopH', { turn: .15 }),
    shopB: lotFrontSpot('shopB', { turn: -.15 }),
    shopJ: lotFrontSpot('shopJ', { turn: .1 }),
    wh3: lotFrontSpot('wh3', { turn: -.2, dist: 1.25 }),
    diner: Object.assign({}, SPOTS.rain)
  });
  Object.assign(names, {
    station_street: '站前通 · 拓宽后的街角', station_front: '汐见町站 · 站前', terrace: '甘味処 かすみ · 二楼露台',
    harbour: '南港沙埕 · 渔港', lighthouse_out: '防波堤灯塔 · 塔下', ferris: '汐见湾摩天轮 · 广场',
    market: '海风商店门前', shopH: '文具と手紙 ふみや', shopB: 'パン工房 しおさい', shopJ: '和菓子 つきの木',
    wh3: '港の直売所 しおさい市場', station: '汐见町站', light: '防波堤灯塔', diner: '食堂 みなと · 门前',
    books: '旧书店（汐见书房）', cinema: '潮见电影院', rain: '雨天餐厅（食堂 みなと）', aqua: '潮见水族馆 · 水母展厅'
  });
  for (const k of Object.keys(SPOTS)) if (!focusNames[k]) focusNames[k] = '看看四周';

  /* ---------------- 基础映射覆盖：dateIndex / computeRoom / gradeKind ---------------- */
  dateIndex = function (k) {
    k = k || key;
    const n = nodes[k];
    if (n && n.outfit) return clamp(n.outfit - 1, 0, 2);
    if (k === 'finish') return 2;
    const d = n && n.day;
    return d ? clamp(d - 1, 0, 2) : 0;
  };
  computeRoom = function () {
    const n = nodes[key] || {};
    if (key === 'finish') { const t = tierOf(score); return t === 'good' ? 'ferris' : t === 'mid' ? 'sea' : 'night'; }
    if (n.spot && SPOTS[n.spot]) return n.spot;
    if (n.stage) return n.stage === 'diner' ? 'rain' : n.stage;
    if (n.night) return 'night';
    return (room && SPOTS[room]) ? room : 'street';
  };
  gradeKind = function (n) {
    n = n || nodes[key] || {};
    if (key === 'finish') return tierOf(score) === 'low' ? 'night' : 'dusk';
    if (n.grade && GRADES[n.grade]) return n.grade;
    if (n.ride && n.ride.night) return 'night';
    if (n.night) return 'night';
    const r = computeRoom();
    if (r === 'night') return 'night';
    if (r === 'fest') return 'fest';
    if (r === 'rain') return 'rain';
    if (n.day === 3 && actIdx(key)) return 'dusk';
    return 'afternoon';
  };

  /* ---------------- 澪站位 / 贴地 / 相机 / 动画 / 舞台 ---------------- */
  const spotGCache = {};
  function spotGroundY(s) {
    const wx = X(s.x + poseX), wz = Z(s.y);
    if (s.groundY !== undefined) return s.groundY;
    if(onPier(wx+18,13-wz))return .54;
    const ceil = s.ceil !== undefined ? s.ceil : .35;
    const ck = wx.toFixed(2) + '|' + wz.toFixed(2) + '|' + ceil.toFixed(2);
    if (spotGCache[ck] !== undefined) return spotGCache[ck];
    const ray = new THREE.Raycaster(new THREE.Vector3(wx, ceil + .6, wz), new THREE.Vector3(0, -1, 0), 0, 3);
    let y = UP + .07;
    for (const h of ray.intersectObjects(scene.children, true)) {
      const o = h.object; if (!o.isMesh || !o.visible || o.userData.noFooting) continue;
      let q = o, bad = false;
      while (q) { if (q === mio || q === fx.group || q === mioShadow) { bad = true; break; } q = q.parent; }
      if (bad || h.point.y > ceil) continue;
      y = h.point.y; break;
    }
    spotGCache[ck] = y;
    return y;
  }

  function mioLighting() {
    if (!mioUniforms) return;
    const U = mioUniforms, ng = !!gameNight;
    U.uSunCol.value.setRGB(ng ? .30 : .80, ng ? .36 : .76, ng ? .55 : .70);
    U.uSkyCol.value.setRGB(ng ? .12 : .30, ng ? .16 : .38, ng ? .27 : .52);
    U.uGroundCol.value.setRGB(ng ? .07 : .20, ng ? .09 : .18, ng ? .13 : .15);
    U.uFillCol.value.setRGB(ng ? .06 : .12, ng ? .09 : .16, ng ? .15 : .24);
    U.uRimCol.value.setRGB(ng ? .16 : .26, ng ? .20 : .25, ng ? .30 : .23);
    U.uSpec.value = ng ? .45 : .26; U.uExp.value = ng ? .95 : .98; U.uTint.value.setRGB(ng ? .95 : 1, ng ? .97 : 1, 1);
    if (gradeCur === 'dusk') { U.uTint.value.setRGB(1.06, .94, .86); U.uSunCol.value.setRGB(.90, .68, .48); }
    else if (gradeCur === 'rain') { U.uTint.value.setRGB(.92, .96, 1.0); U.uSunCol.value.setRGB(.50, .58, .66); U.uSkyCol.value.setRGB(.30, .36, .42); }
  }

  window.refreshRoamLight=mioLighting;
  applyMio = function () {
    if (!mio) return;
    mioLighting();
    if (SR.active || hasComp()) return;
    const s = SPOTS[room] || SPOTS.street;
    const wx = X(s.x + poseX), wz = Z(s.y);
    const gy = spotGroundY(s);
    mio.position.set(wx, gy + .004, wz);
    mio.rotation.y = s.theta + poseTurn;
    mio.visible = !inspecting;
    mioShadow.position.set(wx, gy + .008, wz);
    mioShadow.visible = !inspecting;
  };

  applySpotCamera = function () {
    const s = SPOTS[room] || SPOTS.street;
    const baseY = spotGroundY(s);
    const tv = new THREE.Vector3(X(s.x + poseX), baseY + (s.up || .205), Z(s.y));
    let th = s.theta + poseTurn, ph = s.phi || 1.33, di = s.dist || 1.1;
    if (inspecting) {
      tv.add(new THREE.Vector3(-Math.sin(s.theta) * 1.15, .26, -Math.cos(s.theta) * 1.15));
      di = 2.15; ph = 1.12; th = s.theta + poseTurn * .3;
    }
    activeView = null; camGoal = null;
    target.copy(tv); theta = th; phi = ph; dist = di;
    updateCamera();
  };

  toggleInspect = function () {
    if (SR.active || hasComp() || hasMg() || (nodes[key] && (nodes[key].ride || nodes[key].travel))) {
      $('#hint').textContent = '这一段先专心陪她吧，到了店里再慢慢看。';
      return;
    }
    inspecting = !inspecting;
    $('#focus').textContent = inspecting ? '回到澪身边' : (focusNames[room] || '看看四周');
    applyMio(); applySpotCamera(); stageSet();
  };
  $('#focus').onclick = toggleInspect;

  const _origToggleWalk = toggleWalk;
  toggleWalk = function () {
    if (SR.active || hasComp() || hasMg() || (nodes[key] && (nodes[key].mg || nodes[key].travel))) {
      $('#hint').textContent = '剧情进行中先不切入自由漫游（完成当前段落后可按 G）。';
      clearTimeout(toggleWalk.t); toggleWalk.t = setTimeout(() => { if ($('#hint').textContent.startsWith('剧情进行中')) $('#hint').textContent = ''; }, 2200);
      return;
    }
    if (room === 'terrace' && !walk.on) {
      $('#hint').textContent = '从二楼露台往下看一会儿吧；自由漫游可从街道入口进店。';
      clearTimeout(toggleWalk.t); toggleWalk.t = setTimeout(() => { if ($('#hint').textContent.startsWith('从二楼露台')) $('#hint').textContent = ''; }, 2400);
      return;
    }
    _origToggleWalk();
  };
  $('#roam').onclick = toggleWalk;

  storyMotion = function () {
    expression = null;
    const n = nodes[key] || {};
    const name = actionByNode[key] || (SR.active || n.ride ? 'Sit'
      : key.endsWith('_bye') ? 'Wave' : key.endsWith('_name') ? 'Bow' : key.endsWith('_night') ? 'Shy'
      : n.polaroid ? 'Present' : n.mg ? 'Curious' : key === 'finish' ? (tierOf(score) === 'good' ? 'Laugh' : tierOf(score) === 'mid' ? 'Present' : 'Shy')
      : delta >= 7 ? 'Laugh' : delta >= 4 ? 'Nod' : delta < 0 ? 'Listen' : (playing === 'Sit' ? 'Idle' : 'Curious'));
    play(name);
  };

  const hanaShadows = ['shadow:ears','shadow:hat'].map(name => scene.getObjectByName(name));
  gameScene = function () {
    if (!mio) return;
    const n = nodes[key] || {}, newRoom = computeRoom();
    dress(); room = newRoom; inspecting = false;
    const shadowChoice = historyLog?.find(h => h.key === 'shadow_q');
    const posing = room === 'cake' && (key.startsWith('shadow_') || key === 'mg_d1_s');
    for (const [i,mesh] of hanaShadows.entries()) mesh.visible = posing && shadowChoice?.i === i;
    poseX = 0; poseTurn = 0;
    if (room === 'street') {
      if (n.cafe || key.startsWith('glass')) { poseX = -.26; poseTurn = .22; }
      else if (key.startsWith('shadow')) { poseX = .26; poseTurn = -.22; }
      else poseTurn = (Object.keys(nodes).indexOf(key) % 5 - 2) * .04;
    } else {
      poseTurn = (Object.keys(nodes).indexOf(key) % 5 - 2) * .03;
    }
    setGrade(gradeKind(n));
    applyMio(); applySpotCamera();
    stageSet();
    const STAGE_PLACE = { cafe: '喫茶 凪', cake: '洋菓子店 はな', books: '汐见书房', cinema: '潮见电影院', diner: '食堂 みなと', market: '海风商店 · 店内', aqua: '潮见水族馆', station: '汐见町站 · 站厅', light: '防波堤灯塔 · 值班室', shopH: '文具と手紙 ふみや', shopB: 'パン工房 しおさい', shopJ: '和菓子 つきの木', wh3: '港の直売所 しおさい市場' };
    $('#place').textContent = (n.stage && STAGE_PLACE[n.stage]) || names[room] || '汐见町';
    $('#react').textContent = room === 'night' ? '看她的反应' : '和澪打招呼';
    $('#focus').textContent = focusNames[room] || '看看四周';
    storyMotion(); action = -9000; stamp = performance.now();
    sceneInit = true;
  };

  function carryingUmbrella(){
    return !walk.on && !SR.active && !inspecting && !nodes[key]?.stage &&
      (playing==='ShieldRain' || key==='market_pol' || (hasComp() && nodes[key]?.rainUmbrella));
  }
  const animateRoam=animateMio;
  animateMio = function (t) {
    if(walk.on && walk.tread && playing==='Climb')return animateRoam(t);
    if (!mio) return;
    let elapsed = Math.max(0, t - begin) / 1000;
    let clip = clips[playing] || clips.Idle, f = elapsed * 12;
    const wc = (wardrobe[2] === mioInner.geometry && clips.WalkC3) ? clips.WalkC3 : clips.Walk;
    const seated=stage.seated&&!walk.on&&!inspecting&&!SR.active;
    if ((SR.active||seated) && clips.Sit) { clip = clips.Sit; f = 0; }
    else if (window.__compWalking && wc) { clip = wc; f = (window.__compPhase || 0) % (clip.length - 1); }
    else if (playing === 'Walk' && clips.Walk && walk.on) { clip = wc; f = (walk.phase || 0) % (clip.length - 1); }
    else if (playing === 'Sit' && clips.Sit && ((typeof walk !== 'undefined' && walk.ride) || SR.active)) { clip = clips.Sit; f = 0; }
    else if (clip && f >= clip.length - 1) { f = (f - clip.length + 1) % (clips.Idle.length - 1); clip = clips.Idle; }
    if (!clip) return;
    let i = Math.floor(f), a = clip[i], b = clip[i + 1] || a, u = f - i, mix = previous ? Math.min(1, elapsed / .16) : 1;
    for (let k = 0; k < 323; k++) skinData[k] = (a[k] + (b[k] - a[k]) * u) * mix + (previous ? previous[k] * (1 - mix) : 0);
    for (let j = 0; j < 20; j++) mioUniforms.joints.value[j].fromArray(skinData, j * 16);
    if(seated)seatMotion(t);
    else if(carryingUmbrella()){
      // Maintain a bent arm independently of walking, blinks and one-shot gestures.
      const grip=clips.Surprise[Math.floor(clips.Surprise.length/2)];
      for(let j=7;j<=9;j++)mioUniforms.joints.value[j].fromArray(grip,j*16);
      reachSeated(8,.1,.44+.018*Math.sin(t*.004));
    }
    mioUniforms.uTime.value = t / 1000;
    const rest = clip === clips.Idle ? Math.min(1, Math.max(0, elapsed * 12 - clips[playing].length + 1) / 4) : 0;
    mioUniforms.uFace.value.set(...(expression || [skinData[320] + rest * (.14 - .2), skinData[321], skinData[322] + rest * .12]));
  };

  updateFx = function (t) {
    fx.group.visible = !inspecting && !walk.on && !SR.active && !stage.seated;
    fx.cup.visible = playing === 'Sip' && !SR.active && !hasComp();
    fx.umb.visible = carryingUmbrella();
    fx.book.visible = playing === 'PointShelf' && !SR.active && !hasComp();
    fx.jell.visible = room === 'aqua' && !SR.active && !hasComp();
    fx.fire.visible = room === 'fest' && !SR.active && !hasComp();
    mio.updateMatrixWorld();
    if (fx.cup.visible) { jointW(9); fx.cup.position.set(_fv.x, _fv.y + .01, _fv.z); }
    if (fx.umb.visible) attachUmbrella();
    if (fx.book.visible) { jointW(9); fx.book.position.set(_fv.x, _fv.y, _fv.z); }
    if (fx.jell.visible) { const p = mio.position, s = SPOTS[room]; fx.jell.position.set(p.x + Math.cos(s.theta) * .19, p.y + .22 + Math.sin(t / 700) * .014, p.z - Math.sin(s.theta) * .19); fx.jell.rotation.y = t / 3000; }
    if (fx.fire.visible) { const s = SPOTS[room], ph = (t / 1200) % 1; fx.fire.position.set(X(s.x - .38), UP + .58 + ph * .08, Z(s.y + .42)); fx.fire.children.forEach((m, i) => { const a = i * Math.PI * 2 / 18 + (i % 2) * .17, rr = (.014 + ph * .04) * (.45 + .55 * ((i * 7) % 5) / 4); m.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0); m.scale.setScalar(Math.max(.25, .7 - ph * .4)); }); }
  };

  /* 13 个室内舞台近景取景参数（room.js ?stage=1&m=1 支持 px/pz/ry/ty/ox） */
  Object.assign(STAGE_SHOT, {
    cafe:     { m: 1, a: .30,  p: .04, z: .48, px: -2.74, pz: 2.24,  ty: 1.04, ox: .36 },
    cake:     { m: 1, a: .22,  p: .04, z: .48, px: -.68,  pz: .74,   ty: 1.04, ox: .36 },
    books:    { m: 1, a: .30,  p: .04, z: .48, px: -1.2,  pz: -1.73, ty: 1.04, ox: .36 },
    cinema:   { m: 1, a: .18,  p: .04, z: .48, px: 2.54,  pz: .33,   ty: 1.04, ox: .36 },
    diner:    { m: 1, a: .28,  p: .04, z: .50, px: -1.06, pz: -.58,  ty: 1.04, ox: .36 },
    market:   { m: 1, a: .25,  p: .04, z: .48, px: -1.07, pz: .76,   ty: 1.04, ox: .36 },
    aqua:     { m: 1, a: .08,  p: .03, z: .50, px: 0,     pz: -2.86, ty: 1.04, ox: .36 },
    station:  { m: 1, a: .15,  p: .04, z: .50, px: 0,     pz: .92,   ty: 1.04, ox: .36 },
    light:    { m: 1, a: .20,  p: .04, z: .50, px: .21,   pz: -.85,  ty: 1.04, ox: .34 },
    shopH:    { m: 1, a: .35,  p: .04, z: .48, px: -1.35, pz: 1.6,   ty: 1.04, ox: .36 },
    shopB:    { m: 1, a: 2.75, p: .04, z: .48, px: -1.6,  pz: 1.1,   ty: 1.04, ox: .36 },
    shopJ:    { m: 1, a: .16,  p: .04, z: .50, px: -.8,   pz: -1.6,  ty: 1.04, ox: .36 },
    wh3:      { m: 1, a: .42,  p: .04, z: .52, px: -3.15, pz: -1.8,  ty: 1.04, ox: .36 }
  });
  for (const k in STAGE_PRE) delete STAGE_PRE[k];

  function shotFor(r) {
    const s = Object.assign({ m: 1, a: .2, p: .04, z: .48, px: 0, pz: 0, ty: 1.04, ox: .36 }, STAGE_SHOT[r] || {});
    if (s.ry === undefined) s.ry = s.a + .14;
    return s;
  }
  stageUrl = function (r) {
    const s = shotFor(r);
    const q = new URLSearchParams({
      outfit: String(dateIndex() + 1), stage: '1', m: String(s.m),
      a: String(+s.a.toFixed(3)), p: String(+s.p.toFixed(3)), z: String(+s.z.toFixed(3)),
      px: String(s.px), pz: String(s.pz), ry: String(+s.ry.toFixed(3)),
      ty: String(+s.ty.toFixed(3)), ox: String(+s.ox.toFixed(3))
    });
    return 'rooms_v4/' + r + '.html?' + q.toString();
  };
  stageShot = function (r, w) {
    try {
      if (w && typeof w.__applyStageShot === 'function') { w.__applyStageShot(shotFor(r)); return; }
      if (w && w.eval) w.eval('window.__applyStageShot && window.__applyStageShot(' + JSON.stringify(shotFor(r)) + ')');
    } catch (e) {}
  };
  stageSet = function () {
    const el = $('#storyStage'); if (!el) return;
    const n = nodes[key];
    const hideForMode = (typeof walk !== 'undefined' && walk.on) || inspecting || !n || SR.active || hasComp() || !!n.travel || !!n.ride;
    const want = hideForMode || !n.stage ? '' : n.stage;
    if (!want) { if (!el.hidden || stage.want) stageHide(); return; }
    if (stage.failed === want) return;
    const r = want, url = stageUrl(r);
    if (stage.want === want && stage.frame && stage.frame.dataset.src === url) {
      if (stage.ready === want) { el.hidden = false; el.classList.add('on'); document.body.classList.add('staged'); townPause(true); }
      return;
    }
    stage.want = r; stage.ready = ''; stage.failed = '';
    clearTimeout(stage.timer);
    if (stage.pre) { try { stage.pre.remove(); } catch (e) {} stage.pre = null; }
    el.hidden = false; el.classList.remove('on');
    document.body.classList.add('staged');
    townPause(true);
    const f = stage.frame = $('#stageFrame');
    if (f.dataset.src === url && stage.loadedUrl === url) {
      stage.timer = setTimeout(() => { if (stage.want === r && stage.ready !== r) stageDone(r); }, 60);
      return;
    }
    stage.timer = setTimeout(() => { if (stage.want === r && stage.ready !== r) stageFail(r); }, 10000);
    f.onload = () => {
      if (stage.want !== r) return;
      stage.loadedUrl = url;
      const w = f.contentWindow; stageInject(w);
      let tries = 0;
      const wait = () => {
        if (stage.want !== r) return;
        try {
          if (w && typeof w.__applyStageShot === 'function' && w.document && w.document.title.indexOf('✓') === 0) {
            stageShot(r, w);
            setTimeout(() => { if (stage.want === r && stage.ready !== r) stageDone(r); }, 120);
            return;
          }
        } catch (e) {
          /* file:// 跨源：room.js 已按 URL 参数自行取景并 postMessage */
          clearTimeout(stage.timer);
          stage.timer = setTimeout(() => { if (stage.want === r && stage.ready !== r) stageFail(r); }, 6000);
          return;
        }
        if (++tries < 80) setTimeout(wait, 80);
      };
      setTimeout(wait, 60);
    };
    if (f.dataset.src !== url) { f.dataset.src = url; stage.loadedUrl = ''; f.src = url; }
    else { f.src = url; }
  };
  window.addEventListener('message', (e) => {
    const f = stage.frame;
    if (f && e.source === f.contentWindow && e.data && e.data.roomReady && stage.want && e.data.roomReady === stage.want) {
      stage.loadedUrl = f.dataset.src || ''; stageDone(stage.want);
    }
  });

  /* ---------------- 摩天轮剧情乘坐 SR ---------------- */
  const SR = {
    active: false, car: 0, a0: 0, night: false, landKey: 'r_d2_land', prevSpeed: 2 * Math.PI / 90, wasLit: false,
    speedW: 2 * Math.PI / 55, landed: false, lastRideNode: '',
    start(n) {
      const f = window.__ferris; if (!f) return;
      if (SR.active) SR.cleanup(true);
      if (typeof walk !== 'undefined') { walk.ride = null; walk.floor = 0; walk.on = false; }
      if (hasComp()) window.companionCleanup && window.companionCleanup();
      stageHide();
      townPause(false);
      let car = 0, best = Infinity;
      for (let i = 0; i < f.cars; i++) {
        const c = f.cabinWorld(i), off = Math.abs(c.y - (UP + f.hub - f.radius));
        if (off < best) { best = off; car = i; }
      }
      SR.car = car; SR.a0 = f.getAngle(); SR.prevSpeed = f.getSpeed(); SR.wasLit = f.isNight();
      SR.night = !!(n.ride && n.ride.night);
      SR.landKey = SR.night ? 'r_n_land' : 'r_d2_land';
      SR.landed = false; SR.speedW = 2 * Math.PI / ((n.ride && n.ride.speedSec) || 55);
      SR.active = true; window.__storyRideOn = true;
      f.setAngle(f.boardingAngle(car));
      f.setSpeed(SR.speedW);
      f.setNight(!!SR.night);
      if (!SR.lastTickHook) SR.hookTick(f);
      play('Sit');
    },
    hookTick(f) {
      if (SR.hooked) return;
      const orig = f.tick;
      f.tick = function (t, dt) { if (SR.active && $('#albumPrompt').open) return; orig(t, dt); if (SR.active) SR.step(t, dt); };
      SR.hooked = true;
    },
    step(t, dt) {
      const f = window.__ferris, n = nodes[key];
      if (!n || !n.ride) { SR.cleanup(); return; }
      const c = f.cabinWorld(SR.car), s = f.seatWorld(SR.car);
      const rd = n.ride, w = 2 * Math.PI / (rd.speedSec || 55);
      const a = SR.car * 2 * Math.PI / f.cars + f.getAngle();
      const modA = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (rd.top) {
        // 目标：轮底 a≡π → 顶点 a≡2π（mod 2π = 0）。接近顶点平滑减速并精确悬停
        let dTop = (2 * Math.PI - modA) % (2 * Math.PI);
        if (dTop > Math.PI) dTop -= 2 * Math.PI; // 带符号最短偏移（正 = 还需正向转）
        if (Math.abs(dTop) < .014) {
          if (Math.abs(f.getSpeed()) > 1e-7) f.setSpeed(0);
          if (Math.abs(dTop) > 1e-5) f.setAngle(f.getAngle() + dTop);
        } else if (dTop > 0 && dTop < .6) {
          f.setSpeed(Math.max(0, w * (dTop / .6) * .85));
        } else if (dTop < 0 && dTop > -.25) {
          f.setSpeed(-w * .15);
        } else f.setSpeed(w * .85);
      } else if (rd.descend) {
        // 目标：回登乘位 a ≡ π（正向 phi 递增方向到下一个 π）
        const remB = (Math.PI - modA + 2 * Math.PI) % (2 * Math.PI);
        if (SR.landed) {
          f.setSpeed(0);
        } else if (remB < .025 || remB > 2 * Math.PI - .012) {
          SR.landed = true; f.setSpeed(0);
          f.setAngle(f.getAngle() + (remB < Math.PI ? remB : remB - 2 * Math.PI));
        } else if (remB < .55) {
          f.setSpeed(Math.max(w * .06, w * (remB / .55) * .85));
        } else f.setSpeed(w * .85);
      } else {
        f.setSpeed(w);
      }
      if (rd.night && !f.isNight()) f.setNight(true);

      if (mio) {
        mio.visible = true;
        mio.position.set(s.x + .01, s.y + .002, s.z + .125);
        mioShadow.visible = false;
        mioLighting();
        if (playing !== 'Sit') play('Sit');
      }
      if (hasMg()) return; // MG1 自行控制相机
      let cp, tg;
      const view = rd.view || 'cabin_face';
      const cx = c.x, cy = c.y, cz = c.z;
      if (view === 'cabin_side') {
        cp = new THREE.Vector3(cx + .20, cy - .20, cz + .22);
        tg = new THREE.Vector3(cx - .17, cy - .30, cz + .07);
      } else if (view === 'cabin_view') {
        cp = new THREE.Vector3(cx + .18, cy - .18, cz + .23);
        tg = new THREE.Vector3(cx - .17, cy - .30, cz + .11);
      } else {
        cp = new THREE.Vector3(cx + .18, cy - .21, cz + .20);
        tg = new THREE.Vector3(cx - .17, cy - .30, cz + .05);
      }
      mio.rotation.y = Math.atan2(cp.x - mio.position.x, cp.z - mio.position.z) - .06;
      camera.fov = 45; camera.updateProjectionMatrix();
      camera.position.copy(cp); camera.lookAt(tg);
      target.copy(tg);
      activeView = null; camGoal = null;
    },
    escNow() {
      if (!SR.active) return;
      const lk = SR.landKey || 'r_d2_land';
      SR.cleanup();
      visit(lk);
    },
    cleanup(silent) {
      if (!SR.active) return;
      SR.active = false; window.__storyRideOn = false; SR.landed = false;
      const f = window.__ferris;
      if (f) {
        f.setSpeed(Math.PI * 2 / 90);
        f.setAngle(SR.a0);
        f.setNight(tierOrNightLit());
      }
      if (mioShadow) mioShadow.visible = true;
      if (!silent) { gameScene.lastKey = null; }
    }
  };
  function tierOrNightLit() {
    const g = gradeKind(nodes[key] || {});
    return g === 'night' || g === 'fest' || SR.night && key === 'finish';
  }

  /* ---------------- 状态 / 存档 / 快照 ---------------- */
  function allFields() {
    return {
      v: 3, key, score, points, tickets, unlocked, ledger, historyLog, delta, receipt,
      surprise, sent, reply, album, beat,
      keepsakes, flags, pastSeen, mgRanks, mg2Results, polaroids, applied, lastSafeKey, curChapter, nodeNote,
      explore: (typeof explore !== 'undefined' ? explore : undefined)
    };
  }
  function snapForHistory() {
    const s = Object.assign({}, allFields(), { photos: photos.slice() });
    // Rewinding must not expose pictures or read receipts from a later choice.
    for(const field of ['flags','album','ledger','applied','mgRanks','mg2Results','pastSeen'])s[field]={...s[field]};
    s.polaroids=polaroids.map(p=>({...p}));s.keepsakes=keepsakes.slice();
    delete s.historyLog;
    return s;
  }
  function restoreFields(s) {
    ({ key, score, points, tickets, unlocked, ledger, delta, receipt, surprise, sent, reply, album, beat } = s);
    if (Array.isArray(s.historyLog)) historyLog = s.historyLog;
    keepsakes = Array.isArray(s.keepsakes) ? s.keepsakes.slice() : [];
    flags = Object.assign({}, s.flags || {});
    pastSeen = Object.assign({}, s.pastSeen || {});
    mgRanks = Object.assign({}, s.mgRanks || {});
    mg2Results = Object.assign({}, s.mg2Results || {});
    polaroids = Array.isArray(s.polaroids) ? s.polaroids.slice() : [];
    applied = Object.assign({}, s.applied || {});
    lastSafeKey = nodes[s.lastSafeKey] ? s.lastSafeKey : (nodes[key] ? key : story.start);
    curChapter = s.curChapter || ''; nodeNote = s.nodeNote || '';
    photos = Array.isArray(s.photos) ? s.photos.slice() : [];
    if (typeof explore !== 'undefined') explore = Object.assign({ visits: {}, claims: {}, maxDate: 0 }, s.explore || {});
  }
  function safeSaveKeyFor(k) {
    const n = nodes[k] || {};
    const rideBoard = { r_d2_start: 'r_d2_board', r_n_start: 'r_n_plaza' };
    if (n.ride || SR.active) {
      const rk = rideBoard[key] || rideBoard[k];
      if (rk && nodes[rk] && (!nodes[lastSafeKey] || lastSafeKey === (SR.landKey || 'r_d2_land') || /^(r_d2_land|r_n_land)$/.test(lastSafeKey))) return rk;
      return nodes[lastSafeKey] ? lastSafeKey : (SR.night ? 'r_n_plaza' : 'r_d2_board');
    }
    if (n.mg) return nodes[lastSafeKey] ? lastSafeKey : lastSafeKey;
    return k;
  }
  save = function () {
    try {
      if (!key || !nodes[key]) return;
      const sk = safeSaveKeyFor(key);
      const payload = Object.assign(allFields(), { realKey: key, key: sk });
      // History shares the same JPEGs with the album. Store each image once.
      const pictures=[],index=new Map();
      const history=JSON.stringify(payload.historyLog,(k,v)=>{
        if(k!=='src'||typeof v!=='string'||!v.startsWith('data:image/'))return v;
        if(!index.has(v)){index.set(v,pictures.length);pictures.push(v)}
        return index.get(v);
      });
      localStorage.setItem(SKEY,JSON.stringify({...payload,historyLog:JSON.parse(history),pictures}));
    } catch (e) {}
  };
  load = function () {
    try {
      let s = JSON.parse(localStorage.getItem(SKEY) || 'null');
      if(s?.pictures){
        s.historyLog=JSON.parse(JSON.stringify(s.historyLog),(k,v)=>k==='src'&&Number.isInteger(v)?s.pictures[v]||'':v);
      }
      if (!s) {
        const o2 = JSON.parse(localStorage.getItem(V2_KEY) || 'null') || JSON.parse(localStorage.getItem(V1_KEY) || 'null');
        if (o2) {
          s = Object.assign({}, o2, { v: 3 });
          if (o2.album && Object.keys(o2.album).length) { for (let i = 1; i <= 22; i++) s.pastSeen = Object.assign(s.pastSeen || {}, { [i]: 1 }); }
        }
      }
      if (!s) return null;
      if (!nodes[s.key]) s.key = nodes[s.realKey] ? s.realKey : (story.start || 'open');
      if (!nodes[s.key]) s.key = 'open';
      return s;
    } catch (e) { return null; }
  };
  resetState = function () {
    if (SR.active) SR.cleanup(true);
    if (window.companionCleanup && hasComp()) window.companionCleanup();
    if (window.mgCleanup && hasMg()) window.mgCleanup();
    mgBusy = false; travelBusy = false; escRideFast = false;
    surprise = sent = reply = ''; photos = [];
    score = story.initial; points = tickets = 0; unlocked = false; ledger = {}; historyLog = [];
    album = {}; beat = {}; justChose = false; continuing = false; cardLog = []; pendingShutter = false; chooseNote = '';
    keepsakes = []; flags = {}; pastSeen = {}; mgRanks = {}; mg2Results = {}; polaroids = [];
    applied = {}; lastSafeKey = story.start || 'open'; curChapter = ''; nodeNote = ''; giftExtra = '';
    for(const id of Object.keys(mgShots))delete mgShots[id];
    lastMgShotSrc = pendingMgShotSrc = pendingMgNote = lastPolaroidSrc = '';
    show.last = null; show.ctx = '';
    if (typeof explore !== 'undefined') explore = { visits: {}, claims: {}, maxDate: 0 };
  };
  start = function () { resetState(); visit(story.start || 'open'); };
  resume = function () {
    const s = load();
    if (!s) { start(); return false; }
    try {
      restoreFields(s);
      key = nodes[s.key] ? s.key : story.start;
      justChose = false; continuing = false; cardLog = []; chooseNote = ''; show.last = null; show.ctx = '';
      if (nodes[key].ride) { /* 安全节点保护：正常不会落进 ride */ }
      show();
      $('#hint').textContent = '已继续上次的进度。';
      setTimeout(() => { if ($('#hint').textContent === '已继续上次的进度。') $('#hint').textContent = ''; }, 2600);
      return true;
    } catch (e) { start(); return false; }
  };

  /* ---------------- 回响 / 相册 / 拍立得 ---------------- */
  function condMatch(w) {
    if (!w) return true;
    if (w.gift && !(sent && surprise === w.gift)) return false;
    if (w.item && !keepsakes.includes(w.item)) return false;
    if (w.flag) { for (const k in w.flag) if (flags[k] !== w.flag[k]) return false; }
    if (w.all && !w.all.every(condMatch)) return false;
    return true;
  }
  function echoTexts(n) {
    const list = [n.echo, n.echo2, n.echo3].concat(n.echoes || []);
    return list.filter(e => e && e.text && condMatch(e.when)).map(e => e.text);
  }
  echoOf = function (n) { const t = echoTexts(n); return t[0] || ''; };

  albumAdd = function (p) {
    if (!p || !p.n) return;
    const n = nodes[key] || {}, b = n.beat || beat || {};
    let cap = p.caption || '';
    if (p.captions && p.byMg) { const rk = mgRanks[p.byMg] || 'B'; cap = p.captions[rk] || p.captions.B || cap; }
    let src = '';
    if (p.byMg && mgShots[p.byMg]) { src = mgShots[p.byMg]; pendingMgShotSrc = ''; }
    else if (pendingMgShotSrc) { src = pendingMgShotSrc; pendingMgShotSrc = ''; }
    album[p.n] = { n: p.n, title: p.title, caption: cap, key, place: b.place || (n.beat && n.beat.place) || '', time: b.time || '', src: src || (album[p.n] && album[p.n].src) || '' };
  };
  const mgShots = {};
  function addPolaroid(title, caption, src) {
    if (!title) return null;
    const k = key + '|' + title;
    let p = polaroids.find(x => x.k === k);
    if (!p) { p = { k, title, caption: caption || '', src: src || '', key }; polaroids.push(p); }
    else if (src) p.src = src;
    return p;
  }

  function applyNodeEffects(k, n, d, fast) {
    delta = d || 0;
    score = clamp(score + delta, 0, 100);
    receipt = typeof n.gift === 'string' ? award(n.gift) : '';
    if (n.beat) beat = Object.assign({}, n.beat);
    if (n.chapter) curChapter = n.chapter;
    if (n.setFlag) Object.assign(flags, n.setFlag);
    const notes = [];
    if (pendingMgNote) { notes.push(pendingMgNote); pendingMgNote = ''; }
    if (k==='d2_night') flags.d2Message=true;
    if (n.giveItem && !keepsakes.includes(n.giveItem)) {
      keepsakes.push(n.giveItem);
      notes.push('收进纪念物 · 「' + n.giveItem + '」');
    }
    if (n.giftPoints && !applied['gp:' + k]) {
      applied['gp:' + k] = 1;
      const rk = flags.lastMgRank || 'B', pts = n.giftPoints[rk] || 0;
      points += pts;
      notes.push('配单成绩 ' + rk + ' · 底片 +' + pts);
      const ex = n.extraItemByRank && n.extraItemByRank[rk];
      if (ex && !keepsakes.includes(ex)) { keepsakes.push(ex); notes.push('阿叔额外塞来 · 「' + ex + '」'); }
    }
    if (k === 't8_prize' && flags.mg4Keep && !keepsakes.includes(flags.mg4Keep)) {
      keepsakes.push(flags.mg4Keep);
      notes.push('祭典奖品挂上了包 · 「' + flags.mg4Keep + '」');
    }
    if (n.mgSummary && n.mgSummary.kind === 'mg2' && !applied['ms:' + k]) {
      applied['ms:' + k] = 1;
      const rs = ['shopH', 'shopB', 'shopJ'].map(s => mg2Results[s] || mgRanks['mg2_' + s] || 'B');
      const sN = rs.filter(r => r === 'S').length;
      const bonus = sN * 2;
      if (bonus) points += bonus;
      notes.push('三连采买汇总（' + rs.join(' / ') + '）' + (bonus ? ' · 默契底片 +' + bonus : ''));
      if (sN === 3 && n.mgSummary.polaroidS) {
        addPolaroid(n.mgSummary.polaroidS.title, n.mgSummary.polaroidS.caption, '');
        notes.push('三站全 S！专属拍立得已收进拍立得夹。');
      }
    }
    if (n.unlockPast && n.unlockPast.length) {
      const fresh = [];
      for (const id of n.unlockPast) {
        if (id >= 1 && id <= 22 && !pastSeen[id]) { pastSeen[id] = 1; fresh.push(id); }
      }
      if (fresh.length) notes.push('旧片点亮：第 ' + fresh.join('、') + ' 张（手机 → 相册）');
    }
    if (n.photo) { albumAdd(n.photo); if (!fast) pendingShutter = true; }
    if (n.polaroid && (k!=='station_print'||flags.captured?.mg1_station)) {
      const src = pendingMgShotSrc || ''; pendingMgShotSrc = '';
      const p = addPolaroid(n.polaroid.title, n.polaroid.caption, src);
      lastPolaroidSrc = p && p.src || '';
    } else lastPolaroidSrc = '';
    if (!n.mg && !n.ride) lastSafeKey = k;
    nodeNote = notes.join('\n');
  }

  visit = function (k, d) {
    if (!nodes[k]) k = story.start || 'open';
    const prevRide = SR.active;
    key = k;
    const n = nodes[k];
    if (!n.ride && prevRide) SR.cleanup();
    applyNodeEffects(k, n, d || 0, false);
    if (n.ride && !SR.active) SR.start(n);
    show();
  };
  select = function (i) {
    const n = nodes[key];
    if (!n || !n.choices || !n.choices[i]) return;
    if (mgBusy || hasMg() || hasComp() || travelBusy) return;
    const c = n.choices[i];
    const snap = snapForHistory();
    snap.i = i; snap.key = key;
    historyLog.push(snap);
    if (c.flag) Object.assign(flags, c.flag);
    justChose = true; continuing = false;
    const change = clamp(score + (c.delta || 0), 0, 100) - score;
    chooseNote = !n.scored ? '' : change === 0 ? '好感不变' : '好感 ' + (change > 0 ? '+' : '') + change;
    visit(c.next, c.delta || 0);
  };
  rewind = function (j, i) {
    const old = historyLog[j];
    if (!unlocked || !tickets || !old || !nodes[old.key] || !nodes[old.key].choices || !nodes[old.key].choices[i] || old.i === i) return false;
    tickets--;
    const keepTickets = tickets;
    restoreFields(Object.assign({}, old, { tickets: keepTickets, ticketsKeep: 1 }));
    tickets = keepTickets;
    album = old.album ? Object.assign({}, old.album) : {};
    beat = old.beat ? Object.assign({}, old.beat) : {};
    historyLog.length = j; continuing = false; justChose = false;
    lastSafeKey = nodes[old.lastSafeKey] ? old.lastSafeKey : old.key;
    select(i);
    sfx('rewind', .72);
    return true;
  };

  ending = function (x) {
    const t = tierOf(x), en = endNames(), cw = flags.contactWay;
    const cwLine = cw === 'waste' ? '她笑着说以后写信不用邮票，攒够一叠废胶片就寄一封。' : cw === 'cloud' ? '她把这个夏天所有的云都取好了名字，说九月之后每天拍一朵给你。' : cw === 'film' ? '她约你每月底各拍一卷胶卷，开学后寄到彼此的窗下。' : '';
    if (t === 'good') {
      return ['结局 · ' + en.good,
        '第二年夏天，澪把相机架在同一扇窗前。她拽着你站进取景框，按下定时快门：“第三十一张，换咱们俩一起拍。”' + (cwLine ? '\n' + cwLine : ''),
        '《汐见町的夏天》三十张满页。第 31 页多出来的那一张里，两个人都没有再让开。 · 好感 ' + x];
    }
    if (t === 'mid') {
      return ['结局 · ' + en.mid,
        '九月第一周，你收到一张从海边教室寄来的明信片。背面是澪的字：“窗边的座位我先占了，留一半给你寒假来坐。”',
        '《汐见町的夏天》停在第三十张。第 31 页夹进一张还没拍完的约定。 · 好感 ' + x];
    }
    return ['结局 · ' + en.low,
      '夏天结束得比预想快。后来你们偶尔在朋友圈互相点赞，一些没说完的话留在那个潮热的傍晚。整理相册时你发现，第三十页后面还空着一页。',
      '《汐见町的夏天》共 30 张，第 31 页空着。 · 好感 ' + x];
  };

  /* ---------------- show / 打字机 / 自动连播 / 翻页 ---------------- */
  beatLine = function (n) {
    const el = $('#beat'); if (!el) return;
    if (!n.beat) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = (n.photo ? '第 ' + n.photo.n + ' 张　·　' : '') + (n.beat.time || '') + (n.beat.place ? '　·　' + n.beat.place : '');
  };
  function defaultChapter(n) {
    if (n.chapter) return n.chapter;
    if (n.day === 1) return '第一次约会 · 把自己放进镜头';
    if (n.day === 2) return '第二次约会 · 窗边与摩天轮';
    if (n.day === 3) return '第三次约会 · 带着夏天出发';
    return curChapter || '汐见町的夏天';
  }
  showPhoto = function (p) {
    const el = $('#photoCard'); if (!el) return;
    if (!p) { el.hidden = true; return; }
    el.hidden = false;
    el.querySelector('.pc-no').textContent = p.no || ('第 ' + p.n + ' 张');
    el.querySelector('.pc-page').textContent = p.page || (Math.min(p.n || 0, 30) + ' / 30');
    el.querySelector('.pc-title').textContent = '《' + p.title + '》';
    el.querySelector('.pc-cap').textContent = p.caption || '';
    let im = el.querySelector('.pc-shot');
    if (p.src) {
      if (!im) { im = document.createElement('img'); im.className = 'pc-shot'; im.alt = p.title; const capEl = el.querySelector('.pc-cap'); capEl.before(im); }
      if (im.getAttribute('src') !== p.src) im.src = p.src;
      im.hidden = false;
    } else if (im) im.hidden = true;
    el.dataset.n = p.n || 0;
    el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
  };

  show = function () {
    const n = nodes[key] || {}, end = key === 'finish';
    clearTimeout(show.timer); clearInterval(show.typer); show.typer = null;
    const chained = continuing; continuing = false;
    const chose = justChose; justChose = false;
    const nr = computeRoom(), stg = n.stage || '', ctx = nr + '|' + stg + '|' + dateIndex();
    const restart = !chained || !!n.choices || !!n.beat || !!n.photo || end || !!n.gift || ctx !== show.ctx;
    if (restart) { cardLog = []; show.last = null; show.ctx = ctx; }
    else if (show.last) { cardLog.push(show.last); if (cardLog.length > 2) cardLog.shift(); }
    hud();
    $('main').className = n.night ? 'night' : n.cafe ? 'cafe' : n.brief ? 'brief' : '';
    curChapter = defaultChapter(n);
    $('main h1').textContent = end ? ('夏日终章 · ' + endNames()[tierOf(score)]) : curChapter;
    $('em').textContent = '';
    const [name, line, note] = end ? ending(score) : [n.speaker || '夏川澪', n.text || ''];
    const echoes = end ? [] : echoTexts(n);
    const full = [line].concat(echoes).filter(Boolean).join('\n');
    $('strong').textContent = name;
    const logEl = $('#log');
    if (logEl) {
      logEl.replaceChildren();
      for (const l of cardLog) {
        const d = document.createElement('div'); d.className = 'prev';
        const s = document.createElement('b'); s.textContent = l.name;
        d.append(s); d.append('　' + l.text); logEl.append(d);
      }
    }
    const p = $('.poster-body > p'); p.replaceChildren();
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = full;
    const tw = document.createElement('span'); tw.className = 'tw'; tw.setAttribute('aria-hidden', 'true');
    p.append(sr, tw); p.dataset.full = full;
    show.last = { name, text: line };
    $('#gift').textContent = '';
    if (end) $('#gift').textContent = note || '';
    else {
      const parts = [];
      if (receipt) parts.push(receipt);
      if (nodeNote) parts.push(nodeNote);
      if (key === 'date_end' && surprise && !sent) parts.push('打开背包可送出惊喜。');
      if (key === 'date_end' && sent) parts.push('已送出 · ' + sent);
      $('#gift').textContent = parts.join('\n');
    }
    const news = ['glass_night','glass_msg','d2_night'].includes(key) && flags.phoneRead!==key, phone = $('#phone');
    phone.classList.toggle('has-news', news);
    phone.setAttribute('aria-label', news ? '打开手机（有新消息）' : '打开手机');
    gameScene();
    beatLine(n);
    if (end) {
      const t = tierOf(score);
      if (t === 'good') showPhoto({ n: 31, no: '第 31 张', page: '31 / 30 · 多出来的那一张', title: '第三十一张', caption: '第二年，同一扇窗前。第三十一张，换咱们俩一起拍。' });
      else if (t === 'mid') showPhoto({ n: 0, no: '明信片', page: '九月 · 从教室寄回', title: '寄往九月的明信片', caption: '窗边的座位我先占了，留一半给你寒假来坐。' });
      else showPhoto({ n: 0, no: '第 31 页', page: '30 / 30 · 留白', title: '空着的那一页', caption: '这本相册只能放三十张。空着的那一页，夏天替我们留着。' });
    } else if (n.photo && album[n.photo.n]) {
      const a = album[n.photo.n];
      showPhoto({ n: a.n, title: a.title, caption: a.caption, src: a.src, page: (a.n === 23 || a.n === 24 ? a.n : a.n) + ' / 30' });
    } else if (n.polaroid) {
      showPhoto({ n: 0, no: '拍立得', page: '拍立得夹 · 不占 30 格', title: n.polaroid.title, caption: n.polaroid.caption, src: lastPolaroidSrc });
    } else showPhoto(null);

    if (pendingShutter) { pendingShutter = false; setTimeout(() => sfx('shutter', .82), 90); }
    if (end && !show.__finDone) { show.__finDone = true; uiSfx('ui_transition', .5); }
    if (n.night && !end && show.__msgKey !== key) { show.__msgKey = key; setTimeout(() => uiSfx('ui_message', .36), 500); }
    setTimeout(syncAudio, 30);

    const box = $('#options'); box.replaceChildren();
    const nextNodeLabel = n.nextLabel || '继续  ▸';
    if (n.choices) {
      choiceOrder(key).forEach(i => button(box, n.choices[i].label, () => select(i)));
    } else if (n.mg) {
      const b = button(box, mgBusy ? '小游戏进行中…' : nextNodeLabel, () => { runStoryMg(); });
      b.disabled = mgBusy;
    } else if (n.travel) {
      const b1 = button(box, n.nextLabel || '陪她走过去 ▸', () => { runTravel(); });
      b1.disabled = travelBusy;
      const b2 = button(box, '直接前往 ▸', () => { skipTravelNow(); });
      b2.classList.add('minor'); b2.disabled = travelBusy;
    } else if (n.next) {
      button(box, nextNodeLabel, () => advancing());
    } else {
      button(box, '打开背包 · 查看回忆', bag);
    }
    const sel = $('#sel'); if (sel) sel.textContent = n.choices ? '你的回应' : n.mg ? '小游戏插曲' : n.travel ? '一起前往' : '下一步';
    const stampEl = $('#stamp');
    if (stampEl) stampEl.textContent = '　' + (end ? '终章 / ' + endNames()[tierOf(score)] : n.beat ? (n.photo ? '第 ' + n.photo.n + ' 张' : n.beat.time || '') : (n.day ? ('DAY 0' + n.day + ' · ' + ({ dusk: '傍晚', night: '夜', fest: '夏祭', rain: '雨' }[n.grade] || '午后')) : '汐见町'));

    if (chose && chooseNote) {
      const feedback = chooseNote;
      $('#hint').textContent = feedback;
      clearTimeout(show.note);
      show.note = setTimeout(() => { if ($('#hint').textContent === feedback) $('#hint').textContent = ''; }, 1900);
      chooseNote = '';
    } else if (n.mg) {
      $('#hint').textContent = '小游戏可求助也可跳过，不扣好感；Esc 可快进。';
    } else if (n.travel) {
      $('#hint').textContent = '陪她走过去（WASD / 摇杆，到目的地附近按 R）或直接前往，均不影响好感与道具。';
    } else if ($('#hint').textContent.startsWith('小游戏') || $('#hint').textContent.startsWith('陪她走过去')) $('#hint').textContent = '';

    const typing = !reduceMotion && !window.__typeoff && full.length > 0;
    if (typing) {
      let i = 0; tw.textContent = '';
      show.typer = setInterval(() => {
        i++; tw.textContent = full.slice(0, i);
        if (i >= full.length) { clearInterval(show.typer); show.typer = null; armAuto(1600 + 65 * full.length); }
      }, 24);
    } else { tw.textContent = full; armAuto(1600 + 65 * full.length); }
  };

  armAuto = function (delay) {
    clearTimeout(show.timer);
    const n = nodes[key];
    if (!window.__auto) return;
    if (key === 'finish' || !n || n.choices || !n.next) return;
    if (n.photo || n.polaroid || n.beat || n.mg || n.travel || n.ride || n.gift || n.night) return;
    const len = (n.text || '').length;
    show.timer = setTimeout(autoNext, Math.max(delay || 0, 1600 + 65 * len));
  };
  autoNext = function () {
    if ((typeof walk !== 'undefined' && walk.on) || inspecting || document.querySelector('dialog[open]')) { show.timer = setTimeout(autoNext, 420); return; }
    if (mgBusy || travelBusy || hasMg() || hasComp()) { show.timer = setTimeout(autoNext, 500); return; }
    const n = nodes[key]; if (!n || n.choices || !n.next || n.mg || n.travel || n.photo || n.polaroid || n.beat) return;
    advancing();
  };
  finishType = function () {
    if (!show.typer) return false;
    clearInterval(show.typer); show.typer = null;
    const tw = $('.poster-body>p .tw'), p = $('.poster-body>p');
    if (tw && p) tw.textContent = p.dataset.full || '';
    return true;
  };
  advancing = function () {
    const n = nodes[key]; if (!n || !n.next || n.choices) return;
    clearTimeout(show.timer); clearInterval(show.typer); show.typer = null;
    sfx('page', .5);
    continuing = true; visit(n.next);
  };
  advance = function () {
    if (document.querySelector('dialog[open]')) return;
    if (typeof walk !== 'undefined' && walk.on) return;
    if (mgBusy || travelBusy || hasMg() || hasComp() || mgBusy) return;
    const n = nodes[key]; if (!n || n.choices || n.mg || n.travel) return;
    if (finishType()) { if (window.__auto) armAuto(900); return; }
    if (!n.next) return;
    advancing();
  };

  /* ---------------- 小游戏编排 ---------------- */
  function mgPoints(rank, isMg2) { return isMg2 ? ({ S: 2, A: 1, B: 0 }[rank] || 0) : ({ S: 3, A: 2, B: 1 }[rank] || 0); }

  function buildMg1Opts(n, mg) {
    const variant = mg.variant || 'street';
    if (variant==='ferris'||variant==='station') {
      const wheel=variant==='ferris', f=window.__ferris;
      const original=camera.fov,idealMio=[],idealMark=[];
      // The two targets are projected from the same reachable shot, also on portrait screens.
      if(wheel){
        f.setAngle(-SR.car*2*Math.PI/f.cars); f.setSpeed(0);
        SR.step(performance.now(),0);
      }else{
        mio.position.x=X(12.79);mioShadow.position.x=mio.position.x;
      }
      const c=wheel?f.cabinWorld(SR.car):null;
      const headOffsetY=wheel?.229:.292;
      const head=mio.position.clone();head.y+=headOffsetY;
      const eye=wheel?new THREE.Vector3(c.x+.207,c.y-.24,c.z+.176):
        new THREE.Vector3(X(13.02),head.y-.231,Z(20.65));
      const landmark=wheel?new THREE.Vector3(c.x-57,0,c.z+5.9):
        scene.getObjectByName('station:sign').getWorldPosition(new THREE.Vector3());
      const aim=head.clone().lerp(eye.clone().add(landmark.clone().sub(eye).setLength(head.distanceTo(eye))),.47);
      const right=aim.clone().sub(eye).cross(camera.up).normalize();
      mio.rotation.y=Math.atan2(eye.x-head.x,eye.z-head.z);
      function customCam(yaw,pitch){
        camera.position.copy(eye);
        const d=head.distanceTo(eye);
        camera.lookAt(aim.clone().addScaledVector(right,yaw*d*.62).addScaledVector(camera.up,pitch*d*.84));
        camera.updateMatrixWorld(true);
      }
      function setRings(){
        camera.fov=Math.max(wheel?38:51,Math.min(94,360/Math.PI*Math.atan(.34/camera.aspect)));
        camera.updateProjectionMatrix();
        customCam(.09,.035);
        for(const [point,ring] of [[head,idealMio],[landmark,idealMark]]){
          const q=point.clone().project(camera);ring[0]=.5+.5*q.x;ring[1]=.5-.5*q.y;
        }
        customCam(0,0);
      }
      setRings();
      const label=wheel?'海湾天际线':'汐见町站牌';
      return {title:mg.title,variant,timeSec:40,attempts:3,headOffsetY,idealMio,idealMark,
        landmarkLabel:label,landmarkWorld:()=>landmark,customCam,setRings,
        restoreLens(){camera.fov=original;camera.updateProjectionMatrix()},
        rule:'拖动或用方向键，让澪和'+label+'分别落进两个金圈，再按快门。'};
    }

    // street / lighthouse：Mio 站在外景锚点，地标用建筑立面或灯塔塔顶真实坐标
    if (typeof walk !== 'undefined' && walk.on) { walk.on = false; document.body.classList.remove('roaming'); }
    inspecting = false;
    applyMio(); applySpotCamera();
    townPause(false);
    renderer.render(scene, camera);

    const tower = variant === 'lighthouse';
    const cake = mg.landmarkKind === 'cakeWall' || room === 'cake';
    const label = tower ? '灯塔灯室' : cake ? '兔子墙绘' : '橱窗木框';
    const feature = scene.getObjectByName(tower ? 'photo:light' : cake ? 'photo:rabbit' : 'photo:cafe');
    if (!feature) throw new Error('缺少实景拍摄目标 ' + label);
    const landmarkWorld = () => feature.getWorldPosition(new THREE.Vector3());
    const mark = landmarkWorld();
    const head = mio.position.clone(); head.y += .275;
    // Keep the lens outside the awning and frame both subjects before applying user pan.
    const eye = head.clone();
    if (tower) {
      // Foreground portrait with the lantern above the far shoulder.
      eye.z -= .315; eye.x -= .185; eye.y -= .268;
      mio.rotation.y=Math.atan2(eye.x-head.x,eye.z-head.z);
    } else {
      eye.x += (cake ? -1 : 1) * (cake ? .69 : .57);
      eye.z = (head.z + mark.z) / 2;
      eye.y -= .045;
      mio.rotation.y=Math.atan2(eye.x-head.x,eye.z-head.z);
    }
    const aim = head.clone().sub(eye).normalize().add(mark.clone().sub(eye).normalize()).normalize();
    const right = aim.clone().cross(new THREE.Vector3(0,1,0)).normalize();
    const up = right.clone().cross(aim);
    function customCam(yo,po) {
      camera.position.copy(eye);
      camera.lookAt(eye.clone().add(aim).addScaledVector(right,yo*.55).addScaledVector(up,po*.6-(tower?.06:.085)));
      camera.updateMatrixWorld(true);
    }
    // Derive the two rings from a reachable pose, including narrow viewports.
    const idealM = [], idealL = [], originalFov = camera.fov;
    function setRings() {
      camera.fov = tower ? Math.max(60,Math.min(95,360/Math.PI*Math.atan(.43/camera.aspect))) : Math.max(43, Math.min(101, 360/Math.PI*Math.atan(.48/camera.aspect)));
      camera.updateProjectionMatrix();
      customCam(cake ? -.065 : .075,tower ? -.025 : .035);
      for (const [point,ring] of [[head,idealM],[mark,idealL]]) {
        const q=point.clone().project(camera);
        ring[0]=.5+.5*q.x; ring[1]=.5-.5*q.y;
      }
      customCam(0,0);
    }
    setRings();
    return {
      title: mg.title || '把你也装进画面', variant, timeSec: 40, attempts: 3,
      landmarkLabel: label, landmarkWorld, customCam, setRings,
      restoreLens() { camera.fov = originalFov; camera.updateProjectionMatrix(); },
      idealMio: idealM, idealMark: idealL,
      rule: '拖动或用方向键，让澪和' + label + '分别落进两个金圈，再按快门。'
    };
  }

  async function runStoryMg() {
    const n = nodes[key];
    if (!n || !n.mg || mgBusy) return;
    mgBusy = true; runSerial++;
    const myRun = runSerial, mg = n.mg, runKey = key;
    clearTimeout(show.timer);
    [...$('#options').children].forEach(b => { b.disabled = true; });
    let kind = mg.kind;
    let res;
    try {
      if (kind === 'mg1') res = await runMinigame('MG1', buildMg1Opts(n, mg));
      else if (kind === 'mg2') {
        let shop = mg.shop;
        if (!shop) { const m = runKey.match(/shop[HB J]/i); shop = /shopH/.test(runKey) ? 'shopH' : /shopB/.test(runKey) ? 'shopB' : 'shopJ'; }
        res = await runMinigame('MG2', { shop, index: mg.index || 1, total: mg.total || 3 });
      } else if (kind === 'mg3') res = await runMinigame('MG3', {});
      else if (kind === 'mg4') res = await runMinigame('MG4', {});
      else res = { rank: 'B', skipped: true, data: {} };
    } catch (e) {
      console.error('MG run error', e);
      try { window.mgCleanup && mgCleanup(); } catch (_) {}
      res = { rank: 'B', skipped: true, data: {}, err: String(e) };
    }
    if (myRun !== runSerial) return;
    mgBusy = false;
    if ($('#hint')) $('#hint').textContent = '';
    recordMgOutcome(mg, kind, res || { rank: 'B', skipped: true });
    if (escRideFast) {
      escRideFast = false;
      const lk = SR.landKey || (SR.night ? 'r_n_land' : 'r_d2_land');
      if (SR.active) SR.cleanup();
      visit(lk);
      return;
    }
    continuing = true;
    visit(mg.variant==='station'&&!flags.captured?.mg1_station?'station_in':mg.next || n.next);
  }

  function recordMgOutcome(mg, kind, res) {
    const rank = res.rank || 'B';
    if (kind === 'mg2') {
      const shop = (res.data && res.data.shop) || mg.shop || 'shopH';
      mg2Results[shop] = rank; mgRanks['mg2_' + shop] = rank;
      flags.mg2 = Object.assign({}, mg2Results);
    } else {
      mgRanks[mg.id] = rank;
    }
    flags.lastMgRank = rank;
    const pts = mgPoints(rank, kind === 'mg2');
    points += pts;
    pendingMgNote = '上一插曲「' + (mg.title || (kind === 'mg2' ? '补给采买' : kind === 'mg3' ? '港口配单' : kind === 'mg4' ? '夏祭捞水球' : '取景快门')) + '」成绩 ' + rank + (res.skipped ? '（已跳过）' : '') + ' · 底片 +' + pts;
    if (kind === 'mg1') {
      flags.captured={...flags.captured,[mg.id]:!!(!res.skipped&&!res.data?.automatic&&res.data?.src&&res.data?.shots?.length)};
      delete mgShots[mg.id];
      pendingMgShotSrc = '';
    }
    if (kind === 'mg1' && res.data?.src && !(mg.variant==='station' && (res.skipped||res.data.automatic))) {
      mgShots[mg.id] = res.data.src; lastMgShotSrc = res.data.src; pendingMgShotSrc = res.data.src;
    }
    if (kind === 'mg4' && res.data && res.data.keep) flags.mg4Keep = res.data.keep;
    if (res.data && res.data.quote && kind === 'mg4') pendingMgNote += '\n' + res.data.quote;
    try { AUDIO && AUDIO.ui('ui_save', .4); } catch (e) {}
  }

  /* ---------------- 第一人称同行编排 ---------------- */
  async function runTravel() {
    const n = nodes[key];
    if (!n || !n.travel || travelBusy || hasComp()) return;
    travelBusy = true;
    const t = n.travel, travelKey = key, nextK = n.travelNext || n.next;
    clearTimeout(show.timer);
    stageHide();
    townPause(false);
    [...$('#options').children].forEach(b => { b.disabled = true; });
    try {
      await window.startCompanion({
        from: t.from, to: t.to, waypoints: (t.waypoints || []).concat([t.to]),
        goalLabel: t.goalLabel, lines: t.lines, ambient: t.ambient, arriveLine: t.arriveLine
      });
    } catch (e) { console.warn('companion err', e); }
    travelBusy = false;
    if (key !== travelKey) return;
    visit(nextK);
  }
  function skipTravelNow() {
    const n = nodes[key];
    if (!n || !n.travel) return;
    if (hasComp()) { window.companionSkip(); return; } // promise resolve 后由 runTravel 统一 visit
    clearTimeout(show.timer);
    visit(n.travelNext || n.next);
  }

  /* ---------------- 背包 / 翻回相册 / 手机 ---------------- */
  bag = function () {
    hud(); const gifts = $('#collection'), slot = $('#surprise'); gifts.replaceChildren(); slot.replaceChildren();
    pocket.gifts(gifts,ledger);
    if (keepsakes.length) {
      const h = document.createElement('h3'); h.textContent = '纪念物'; gifts.append(h);
      for (const nm of keepsakes) { const p = document.createElement('p'); p.className = 'keep'; p.textContent = '✦ ' + nm; gifts.append(p); }
    }
    if (!Object.keys(ledger || {}).length) note(gifts, '还没有收到礼物。故事才刚开始呢。');
    const n = nodes[key] || {};
    if (sent) note(slot, '已送出 · ' + surprise + '　' + sent);
    else if (n.giftWindow) {
      note(slot, surprise ? '已选好 · ' + surprise + '（点「送给澪」送出）' : '在分别前准备一件小惊喜，澪会记得它：');
      for (const name of ['手绘兔子卡片', '折纸相机']) {
        const b = button(slot, (surprise === name ? '✓ ' : '') + name, () => { surprise = name; bag(); });
        b.setAttribute('aria-pressed',String(surprise===name));
      }
      if (surprise) button(slot, '送给澪', () => {
        sent = surprise === '折纸相机' ? '澪举起纸相机。“看这里！咔嚓，我也拍到你啦！”' : '澪晃了晃卡片。“太好啦，它可以住进我的相机包里！”';
        flags.giftGiven = surprise;
        $('#pack').close(); show();
      });
    } else note(slot, '第二幕分别前，可以挑一份回礼送给澪。' + (surprise ? '已准备 · ' + surprise : ''));
    if (polaroids.length) {
      const h = document.createElement('h3'); h.textContent = '拍立得夹（不占 30 格相册）'; gifts.append(h);
      for (const p of polaroids) { const q = document.createElement('p'); q.className = 'keep'; q.textContent = '▢ 《' + p.title + '》' + (p.caption ? ' — ' + p.caption : ''); gifts.append(q); }
    }
    if (!$('#pack').open) $('#pack').showModal();
  };
  $('#bag').onclick = bag;
  function albumCardV5(n, title, cap, empty, onClick) {
    const d = document.createElement('div'); d.className = 'acard' + (empty ? ' empty' : '');
    const no = document.createElement('b'); no.textContent = n === 31 ? '第 31 张' : n === 0 ? '明信片' : '第 ' + String(n).padStart(2, '0') + ' 张';
    const tt = document.createElement('span'); tt.textContent = empty ? '？？' : title;
    d.append(no, tt);
    d.onclick = onClick || (() => { const v = $('#albumView'); if (v) v.textContent = '第 ' + n + ' 张《' + title + '》\n' + (cap || ''); });
    return d;
  }
  function planCursorV05() {
    if (key === 'finish') return 11;
    const d = dateIndex();
    if (d === 0) return key.endsWith('_night') || key.endsWith('_msg') ? 1 : 0;
    if (d === 1) return key.indexOf('ferris') >= 0 || key.indexOf('r_d2') === 0 ? 4 : 2;
    const a = actIdx(); return a ? 4 + (a - 3) : 5;
  }
  const DAY_PLAN_V5 = [
    [1, 'DAY 01', '16:30', '商业街 · 把自己放进镜头'], [1, 'DAY 01', '傍晚–20:16', '站前通三店采买 · 港口 · 夜消息'],
    [2, 'DAY 02', '15:00', '喫茶 凪 / はな · 再次见面'], [2, 'DAY 02', '16:10', '并肩的影子 · 分别前的惊喜'],
    [2, 'DAY 02', '傍晚', '港口直卖所 · 灯塔 · 摩天轮首乘'], [2, 'DAY 02', '21:40', '她的消息'],
    [3, 'DAY 03', '13:40', '旧书店 · 第 25 张'], [3, 'DAY 03', '15:20', '电影院 · 第 26 张'], [3, 'DAY 03', '16:50', '雨天餐厅 · 第 27 张'],
    [3, 'DAY 03', '18:20', '水族馆 · 第 28 张'], [3, 'DAY 03', '19:20', '防波堤 · 第 29 张'], [3, 'DAY 03', '20:10', '夏日祭 · 第 30 张'], [3, 'DAY 03', '21:00', '夜乘摩天轮']
  ];

  mobile = function (app) {
    app = app || '';
    const apps = $('#apps'), body = $('#screen'), n = nodes[key] || {};
    apps.replaceChildren(); body.replaceChildren(); $('#home').hidden = !app;
    $('#app').textContent = app || ('汐见町 · ' + (names[room] || '夏日相册'));
    const ex = (typeof explore !== 'undefined' ? explore : { visits: {}, claims: {}, maxDate: 0 });
    const t = tierOf(score), en = endNames();
    pocket.page(app);
    if (!app) {
      for (const name of ['聊天','地图','相机','相册','日历','探索','天气','备忘录']) pocket.appIcon(apps,name);
    } else if (app === '聊天') {
      flags.phoneRead=key;
      $('#phone').classList.remove('has-news');
      $('#phone').setAttribute('aria-label','打开手机');
      save();
      const shots=flags.captured||{};
      const photo=(id,src)=>shots[id]&&src;
      const print=k=>polaroids.find(p=>p.key===k)?.src;
      pocket.chat(body,flags,n,t,{
        first:photo('mg1_station',print('station_print'))||photo('mg1_street',album[23]?.src),
        second:photo('mg1_lighthouse',print('light_pol'))||photo('mg1_ferris',album[24]?.src)
      });
    } else if (app === '地图') {
      if (hasComp()) {
        const b = button(body, '现在直接过去（跳过这段路）▸', () => { $('#mobile').close(); companionSkip(); });
        b.style.background = '#ffcf5c'; b.style.fontWeight = '800';
      }
      const venue = walk.inside ? visitRooms.find(x=>x[0]===walk.inside)[1] : names[room] || '汐见町';
      note(body, '当前位置 · ' + venue + '\n点「✦ 探索」看进店进度；自由漫游（G）时可走近店门按 R 进店。');
      const list = document.createElement('div'); list.className = 'maplist';
      const spotsList = visitRooms.map(([k,title])=>[title,k==='diner'?'rain':k,k]);
      spotsList.push(['南港沙埕','harbour','harbour'],['防波堤','sea','sea'],['夏日祭摊位','fest','fest'],['汐见湾摩天轮广场','ferris','ferris']);
      for (const [label, sk, vk] of spotsList) {
        const p = document.createElement('p');
        const isHere = walk.on ? walk.inside===vk : (n.spot && n.spot === sk) || (n.stage && (n.stage === vk || (n.stage === 'diner' && sk === 'rain')));
        const visited = ex.visits[vk] || ex.visits[sk];
        p.textContent = (visited || isHere ? '✓ ' : '○ ') + label + (isHere ? '　· 这里' : '');
        list.append(p);
      }
      body.append(list);
      note(body, '已到访室内 ' + Object.keys(ex.visits || {}).length + ' / '+visitRooms.length+' 间。');
    } else if (app === '相机') {
      try {
        const rf = (typeof __render0 === 'function' && renderer.render !== __render0) ? __render0 : renderer.render;
        rf.call(renderer, scene, window.shiomiRideCamera?.(camera) || camera);
        const pic = document.createElement('img'); pic.src = canvas.toDataURL('image/jpeg', .88); pic.style.width = '100%'; pic.style.borderRadius = '10px'; body.append(pic);
        button(body, '收藏当前取景', () => {
          if (!photos.some(p => p.src === pic.src)) photos.push({ src: pic.src, name: '取景 · ' + (names[room] || '汐见町') });
          mobile('相册');
        });
      } catch (e) { note(body, '正在准备相机。'); }
      if (polaroids.length) {
        note(body, '拍立得夹 · ' + polaroids.length + ' 张（不占 30 格相册）');
        const wrap = document.createElement('div'); wrap.className = 'pol-strip';
        for (const p of polaroids) {
          const d = document.createElement('div'); d.className = 'pol';
          if (p.src) { const im = document.createElement('img'); im.src = p.src; im.style.cssText = 'width:100%;border-radius:4px;margin-bottom:4px'; d.append(im); }
          const b = document.createElement('b'); b.textContent = '《' + p.title + '》'; d.append(b);
          if (p.caption) { const s = document.createElement('p'); s.textContent = p.caption; s.style.marginTop = '4px'; d.append(s); }
          wrap.append(d);
        }
        body.append(wrap);
      }
    } else if (app === '相册') {
      const pastCnt = Array.from({ length: 22 }, (_, i) => pastSeen[i + 1] ? 1 : 0).reduce((a, b) => a + b, 0);
      const newCnt = Object.keys(album).filter(k => /^\d+$/.test(k) && +k >= 23 && +k <= 30).length;
      note(body, '《汐见町的夏天》　入册 ' + (pastCnt + newCnt) + ' / 30　（旧片 ' + pastCnt + '/22 · 新拍 ' + newCnt + '/8）');
      const grid = document.createElement('div'); grid.className = 'album-grid';
      for (let i = 1; i <= 22; i++) {
        if (pastSeen[i]) grid.append(albumCardV5(i, ALBUM_PAST[i - 1], '旧片已点亮：遇见你之前，这个夏天已经装了大半本。', false));
        else grid.append(albumCardV5(i, '', '', true, () => {
          const v = $('#albumView'); if (v) v.textContent = '第 ' + i + ' 张还锁着。\n点亮提示：' + ((story.pastHints && story.pastHints[i]) || '继续推进剧情解锁。');
        }));
      }
      for (let i = 23; i <= 30; i++) { const a = album[i]; grid.append(a ? albumCardV5(i, a.title, a.caption, false) : albumCardV5(i, '', '', true)); }
      if (key === 'finish') {
        if (t === 'good') grid.append(albumCardV5(31, '第三十一张', '第二年，同一扇窗前。第三十一张，换咱们俩一起拍。', false));
        else if (t === 'mid') grid.append(albumCardV5(0, en.mid, '窗边的座位我先占了，留一半给你寒假来坐。', false));
      }
      body.append(grid);
      const view = document.createElement('p'); view.id = 'albumView'; view.textContent = '点已点亮照片看背面文字；点「？？」查看去哪里点亮这张旧片。'; body.append(view);
      if (polaroids.length) {
        note(body, '拍立得夹（' + polaroids.length + ' 张）');
        const wrap = document.createElement('div'); wrap.className = 'pol-strip';
        for (const p of polaroids) {
          const d = document.createElement('div'); d.className = 'pol';
          if (p.src) { const im = document.createElement('img'); im.src = p.src; im.style.cssText = 'width:100%;border-radius:4px;margin-bottom:4px'; d.append(im); }
          const b = document.createElement('b'); b.textContent = '《' + p.title + '》'; d.append(b);
          wrap.append(d);
        }
        body.append(wrap);
      }
      if (photos.length) {
        note(body, '我的街拍 / 取景 ' + photos.length + ' 张');
        for (const p of photos.slice(-12)) { const pic = document.createElement('img'); pic.src = p.src; pic.alt = p.name; pic.style.cssText = 'width:48%;border-radius:8px;margin:3px 1% 3px 0'; body.append(pic); }
      }
    } else if (app === '日历') {
      const cur = planCursorV05(); let lastDay = 0;
      DAY_PLAN_V5.forEach(([d, tag, time, what], idx) => {
        if (d !== lastDay) { note(body, tag); lastDay = d; }
        const st = idx < cur ? '　✓' : (idx === cur && key !== 'finish' ? '　· 现在' : '　···');
        note(body, time + '　' + what + st);
      });
      if (key === 'finish') note(body, t === 'good' ? '第二年夏天 · 第三十一张' : t === 'mid' ? '九月 · 寄往九月的明信片' : '夏末 · 空着的那一页');
    } else if (app === '探索') {
      const visited = Object.keys(ex.visits || {}), end = key === 'finish', stage = Math.max(ex.maxDate || 0, dateIndex(), 0);
      const rows = [
        ['第一次约会 · 把自己放进镜头', stage > 0 || end ? '已完成' : '进行中'],
        ['第二次约会 · 窗边与摩天轮', stage > 1 || end ? '已完成' : stage === 1 ? '进行中' : '未开始'],
        ['第三次约会 · 带着夏天出发', end ? '已完成' : stage === 2 ? '进行中' : '未开始']
      ];
      for (const [title, st] of rows) note(body, title + '　·　' + st);
      const curT = EXPLORE_TASKS.find(q => !ex.claims[q.id]);
      note(body, '当前目标 · ' + (curT ? curT.name + '（' + Math.min(visited.length, curT.need) + '/' + curT.need + '）' : '探索任务已全部完成'));
      for (const q of EXPLORE_TASKS) note(body, (ex.claims[q.id] ? '✓ ' : '○ ') + q.name + '　底片 +' + q.pts);
      note(body, '到访记录 · ' + (visited.length ? visited.map(k => visitRooms.find(r=>r[0]===k)?.[1] || k).join(' · ') : '还没有在自由漫游中进店。'));
      note(body,'纪念票 · '+Object.keys(ex.cards||{}).length+' / '+visitRooms.length+'　进店按 F 体验');
      for(const [k,title] of visitRooms){
        const i=ex.cards?.[k],d=shopActivities[k];
        if(i!==undefined&&d)note(body,title+' · '+d[2+i*2]+'\n'+d[3+i*2]);
      }
    } else if (app === '天气') {
      const g = gradeKind(n);
      const w = g === 'rain' ? '阵雨　23℃　出门带伞。' : g === 'night' || g === 'fest' ? '晴夜　22℃　海风微凉，适合看灯。' : g === 'dusk' ? '傍晚　25℃　晚霞把海面染成了橘子色。' : '晴　28℃　适合街拍。';
      note(body, '汐见町 · ' + (names[room] || '汐见町') + '\n' + w);
    } else if (app === '备忘录') {
      note(body, '相册规则：只能放 30 张。咖啡甜点的桌面照放进拍立得夹，不占格子。');
      const nums = Object.keys(album).map(Number).filter(x => x >= 1 && x <= 30).sort((a, b) => a - b);
      if (nums.length) note(body, '本程入册 · ' + nums.map(k => '第 ' + k + ' 张《' + album[k].title + '》').join('　'));
      const pastList = Object.keys(pastSeen).map(Number).filter(x => x >= 1 && x <= 22).sort((a, b) => a - b);
      if (pastList.length) note(body, '已点亮旧片 · 第 ' + pastList.join('、') + ' 张');
      if (keepsakes.length) note(body, '随身纪念物 · ' + keepsakes.join(' · '));
      if (surprise) note(body, (sent ? '已经送出' : '准备的惊喜') + ' · ' + surprise);
    }
    if (!$('#mobile').open) $('#mobile').showModal();
    $('#mobile').scrollTop = 0;
  };
  $('#phone').onclick = $('#home').onclick = () => mobile();

  /* 纯键盘快捷键补充：Esc 快进剧情乘坐；拦截会顶掉事件的游戏键 */
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' || e.repeat || $('dialog[open]')) return;
    if (typeof walk !== 'undefined' && walk.on) return; // 自由漫游 Esc 交给 world.js
    if (SR.active) {
      e.preventDefault(); e.stopPropagation();
      if (hasMg()) {
        escRideFast = true;
        clickMgSkipButton();
        setTimeout(() => { if (escRideFast) { escRideFast = false; const lk = SR.landKey || 'r_d2_land'; if (SR.active) SR.cleanup(); visit(lk); } }, 3500);
      } else SR.escNow();
    }
  }, true);

  function clickMgSkipButton() {
    const layer = document.getElementById('mgLayer'); if (!layer) return false;
    const bs = [...layer.querySelectorAll('button')];
    const b = bs.find(x => (x.textContent || '').indexOf('跳过') === 0);
    if (b) { b.click(); return true; }
    return false;
  }

  /* ---------------- 数据级无头测试接口（替换 bridge 的 __walk） ---------------- */
  function dataSimulate(pickFn, opts) {
    opts = opts || {};
    const saved = JSON.stringify(allFields());
    resetState();
    score = story.initial;
    let k = story.start, steps = 0, err = null;
    const path = [];
    try {
      while (k && k !== 'finish' && steps < 500) {
        const n = nodes[k]; if (!n) throw new Error('节点不存在 ' + k);
        path.push(k);
        applyNodeEffects(k, n, 0, true);
        if (n.mg) recordMgOutcome(n.mg, n.mg.kind, { rank: 'B', skipped: true, data: { shop: n.mg.shop, keep: '迷你金鱼袋' } });
        if (n.choices) {
          let idx = pickFn(n, steps) || 0;
          idx = clamp(idx, 0, n.choices.length - 1);
          const c = n.choices[idx];
          if (c.flag) Object.assign(flags, c.flag);
          visitNoUI(c.next, c.delta || 0);
        } else if (n.next) {
          visitNoUI(n.next, 0);
        } else { err = '死路节点 ' + k; break; }
        k = key; steps++;
      }
      if (k === 'finish' || key === 'finish') path.push('finish');
      if (key !== 'finish') err = err || ('未到终点，停于 ' + key + '，步数 ' + steps);
    } catch (e) { err = String(e && e.stack || e); }

    function visitNoUI(nk, dd) { key = nk; applyNodeEffects(nk, nodes[nk], dd, true); }

    const albumNew = Object.keys(album).filter(x => +x >= 23 && +x <= 30).map(Number).sort((a, b) => a - b);
    const out = { nodes: Object.keys(nodes).length, end: key, steps, pathNodes: path.length, score, tier: tierOf(score), albumNew, keepsakes: keepsakes.slice(), polaroids: polaroids.length, mgRanks: Object.assign({}, mgRanks), flags: Object.assign({}, flags), err };
    try {
      const prev = JSON.parse(saved);
      restoreFields(prev);
      key = prev.key; lastSafeKey = prev.lastSafeKey;
      resetTimerOnly();
    } catch (e) { resetState(); }
    return out;
  }
  function resetTimerOnly() { clearTimeout(show.timer); clearInterval(show.typer); show.typer = null; }

  function installTestApi() {
    window.__walk = function (opts) {
      opts = opts || {};
      let dataErrs = 0; const detail = [];
      for (const [k, n] of Object.entries(nodes)) {
        if (n.choices) for (const c of n.choices) if (!nodes[c.next]) { dataErrs++; detail.push(k + ' -> ' + c.next); }
        else if (n.next && !nodes[n.next]) { dataErrs++; detail.push(k + ' -> ' + n.next); }
        if (n.mg && !n.mg.kind) { dataErrs++; detail.push(k + ' mg no kind'); }
        if (n.photo && (n.photo.n < 23 || n.photo.n > 30)) { dataErrs++; detail.push(k + ' photo n'); }
      }
      // 几何级校验：12 条 travel 的 from/to/waypoints 可通行，相邻线段逐点 passable
      let geoErrs = 0; const geoDetail = [];
      for (const [k, n] of Object.entries(nodes)) {
        if (!n.travel) continue;
        const t = n.travel, pts = [t.from].concat(t.waypoints || []).concat([t.to]);
        for (const p of pts) if (!passable(p[0], p[1])) { geoErrs++; geoDetail.push(k + ' point blocked ' + p.join(',')); }
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.max(1, Math.ceil(len / .03));
          for (let s = 1; s < N; s++) { const u = s / N, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (!passable(x, y)) { geoErrs++; geoDetail.push(k + ` seg${i} blocked at ${x.toFixed(2)},${y.toFixed(2)}`); break; } }
        }
      }
      const paths = {
        high: dataSimulate(n => { let bi = 0, bd = -999; n.choices.forEach((c, i) => { if ((c.delta || 0) > bd) { bd = c.delta || 0; bi = i; } }); return bi; }),
        mid: dataSimulate(n => { const sorted = n.choices.map((c, i) => [c.delta || 0, i]).sort((a, b) => a[0] - b[0]); return sorted[Math.floor(sorted.length / 2)][1]; }),
        low: dataSimulate(n => { let bi = 0, bd = 999; n.choices.forEach((c, i) => { if ((c.delta || 0) < bd) { bd = c.delta || 0; bi = i; } }); return bi; }),
        skip: dataSimulate((n, s) => (s % 2 === 0 ? 0 : n.choices.length - 1)),
        mix: dataSimulate((n, s) => (s * 7) % n.choices.length)
      };
      return { nodes: Object.keys(nodes).length, errs: dataErrs, geoErrs, detail, geoDetail, paths, end: paths.high.end, score: paths.high.score, room };
    };
  }

  // 轮询到 __gameReady 后覆盖 bridge 末尾赋值的 __walk，同时暴露调试/验收接口
  const _readyTimer = setInterval(() => {
    if (!window.__gameReady) return;
    clearInterval(_readyTimer);
    let savedSnapshot = null;
    try { savedSnapshot = allFields(); } catch (e) {}
    installTestApi();
    // installTestApi 内部 prevStateCache 取自调用时刻；包装一次保证 __walk 不破坏当前进度
    const rawWalk = window.__walk;
    window.__walk = function (opts) {
      const before = JSON.parse(JSON.stringify(allFields())), bKey = key;
      clearTimeout(show.timer); clearInterval(show.typer); show.typer = null;
      const res = rawWalk(opts);
      try { restoreFields(before); key = bKey; show(); } catch (e) {}
      return res;
    };
    installAutoBtn();
    window.__storyV05 = {
      SR, SPOTS, STAGE_SHOT, runStoryMg, runTravel, skipTravelNow, clickMgSkipButton,
      getState: () => ({ key, score, points, tickets, unlocked, tier: tierOf(score), keepsakes: keepsakes.slice(), flags: Object.assign({}, flags), pastSeen: Object.assign({}, pastSeen), album: JSON.parse(JSON.stringify(album)), polaroids: polaroids.length, mgRanks: Object.assign({}, mgRanks), mg2Results: Object.assign({}, mg2Results), lastSafeKey, room, auto: window.__auto, mgBusy, travelBusy }),
      simulate: dataSimulate,
      setAuto: (v) => { const b = document.getElementById('autoBtn'); if (!!window.__auto !== !!v && b) b.click(); else window.__auto = !!v; },
      stageUrlFor: (r) => stageUrl(r),
      applyStageShot: (r) => { const f = stage.frame; if (f && f.contentWindow) stageShot(r, f.contentWindow); },
      buildMg1Opts,
      snapInfo: () => ({ key, score, pose: playing, mioPos: mio && mio.position.toArray(), camPos: camera.position.toArray(), stageReady: stage.ready, stageWant: stage.want })
    };
    window.__v05Ready = true;
  }, 30);
})();
