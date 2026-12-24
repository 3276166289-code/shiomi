/* ===== V9 站前通二层：外挂木楼梯 + 二层露台（自由漫游可上楼） =====
   与 shops_v7 / ferris_v8 同模式：占位内联到 template_v2.html，IIFE 自执行。
   只使用模板里已声明的函数（box/cyl/textPanel/mat）与 const（X/Z/UP/plots）。 */
(function () {
  const FLOOR_H = .64;              // 露台面相对 UP 的高度（.64 单位 ≈ 3.2 m）
  const STEP_N = 9, STEP_L = .117;  // 9 级踏步，总长约 1.05 单位（5.2 m）
  const CFG = [
    { key: 'shopE', x: 9.9,  y: 21.65, w: 1.556, d: 1.216, h: .92, name: '食堂 ひなた' },
    { key: 'shopL', x: 23.1, y: 21.65, w: 1.583, d: 1.216, h: .98, name: '甘味処 かすみ' }
  ];
  const root = new THREE.Group();
  root.name = 'v9:floors'; root.userData.room = 'v9floor'; // 避开 world.js 的自动障碍扫描
  root.position.set(0, UP, 0); scene.add(root);
  const stairs = [];
  const wood = '#c2a173', rail = '#6b4a34', cream = '#f0e4ce';
  /* 隐形斜坡碰撞面：mesh 可见但材质不可见，groundAt 的射线能命中，
     沿台阶给出连续高度，避免逐级跳变穿模（视觉踏步不变）。 */
  function addRamp(quad) {
    const g = new THREE.BufferGeometry();
    const v = [];
    for (const t of [[0, 1, 2], [0, 2, 3]]) for (const k of t) v.push(...quad[k]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
    m.userData.ramp = true; root.add(m);
  }
  /* 车站正面 7 级台阶：从站房南缘向外下降 */
  {
    const st = site('station'), hd = st.d / 2, z0 = Z(st.y) + hd;
    addRamp([[X(st.x) - .60, .252, z0 + .02], [X(st.x) + .60, .252, z0 + .02],
             [X(st.x) + .60, .036, z0 + .48], [X(st.x) - .60, .036, z0 + .48]]);
  }
  for (const c of CFG) {
    const bx = X(c.x), bz = Z(c.y), hw = c.w / 2, hd = c.d / 2;
    const dz = bz - (hd + .38);                 // 建筑北侧（局部 -z）
    const deckW = c.w + .5, deckD = .76, deckX = bx;
    /* 露台面 + 边梁 */
    box(root, deckW, .045, deckD, wood, deckX, FLOOR_H - .0225, dz);
    box(root, deckW + .06, .035, .05, rail, deckX, FLOOR_H - .02, dz - deckD / 2);
    for (const s of [-1, 1]) box(root, .05, .035, deckD, rail, deckX + s * (deckW / 2), FLOOR_H - .02, dz);
    /* 栏杆：北侧长边 + 两端，高 .18，留出楼梯口 */
    const railY = FLOOR_H + .09;
    box(root, deckW, .03, .04, cream, deckX, railY + .09, dz - deckD / 2);
    box(root, deckW, .024, .03, rail, deckX, railY + .02, dz - deckD / 2);
    for (let i = 0; i <= 8; i++) box(root, .035, .18, .035, rail, deckX - deckW / 2 + i * deckW / 8, railY, dz - deckD / 2);
    for (const s of [-1, 1]) {
      box(root, .03, .03, deckD, cream, deckX + s * deckW / 2, railY + .09, dz);
      for (let i = 0; i < 3; i++) box(root, .035, .18, .035, rail, deckX + s * deckW / 2, railY, dz - deckD / 2 + i * deckD / 2);
    }
    /* 露台陈设：小桌 + 两盏灯笼 */
    cyl(root, .085, .075, .055, '#8a6a48', deckX - .30, FLOOR_H + .028, dz, 10);
    cyl(root, .018, .018, .10, '#6b4a34', deckX - .30, FLOOR_H + .06, dz, 8);
    for (const s of [-1, 1]) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshStandardMaterial({ color: '#e0553f', emissive: '#6a1f14', emissiveIntensity: .5, roughness: .6 }));
      lan.position.set(deckX + s * (deckW / 2 - .10), FLOOR_H + .22, dz - deckD / 2 + .10); root.add(lan);
      cyl(root, .012, .012, .22, rail, deckX + s * (deckW / 2 - .10), FLOOR_H + .11, dz - deckD / 2 + .10, 6);
    }
    /* 外挂楼梯：从露台西端往西下行，9 级独立踏步 */
    const x0 = bx - deckW / 2;
    for (let i = 0; i < STEP_N; i++) {
      const xx = x0 - (i + .5) * STEP_L;
      const yy = FLOOR_H * (STEP_N - i - .35) / STEP_N;
      box(root, STEP_L, .032, .46, wood, xx, yy - .016, dz);
      box(root, STEP_L, .012, .46, cream, xx, yy + .002, dz);
    }
    /* 楼梯扶手（斜向用短柱近似） */
    for (let i = 0; i <= STEP_N; i++) {
      const xx = x0 - i * STEP_L, yy = FLOOR_H * (STEP_N - i) / STEP_N;
      cyl(root, .014, .014, .20, rail, xx, yy + .10, dz - .24, 6);
    }
    /* 楼梯隐形斜坡：从露台西端（高）到梯脚（低） */
    addRamp([[x0, FLOOR_H, dz - .23], [x0, FLOOR_H, dz + .23],
             [x0 - STEP_N * STEP_L, .036, dz + .23], [x0 - STEP_N * STEP_L, .036, dz - .23]]);
    /* 梯脚 / 露台落点（地图坐标，供 world.js 的 R 互动与落位使用） */
    stairs.push({
      key: c.key, name: c.name, label: c.name + ' · 二层',
      base: [c.x - (deckW / 2 + STEP_N * STEP_L) + .10, c.y + hd + .38],
      top:  [c.x - Math.max(.35, deckW / 2 - .45), c.y + hd + .38],
      h: FLOOR_H
    });
  }
  window.__v9 = { stairs, FLOOR_H };
})();
