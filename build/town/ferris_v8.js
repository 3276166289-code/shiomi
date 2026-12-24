/* =========================================================================
   V8.1 · 汐见湾摩天轮 & 登乘广场（西扩区；2026-12-24 南北向改版 + 南入口路网）
   轮心 map (-5.0, 16.42)；局部坐标 x=东，z=南，y=高（1 单位 = 5 m）
   轮面立于南北竖直面（Y-Z 平面），轮面朝东 / 朝西：
     西街 → 星见横丁（民居间 4 m 步行巷）→ 入口拱门 → 登乘前庭 → 站房 → 登乘台 → 轮
     滨海路 → 汐见湾通り → 落客环岛 → 前庭南口
   全部低模程序化：旋转组 1 mesh + 发光 1 mesh + 座舱 2 个 InstancedMesh
   （trim 内含 V9.2 舱内暖光第二材质槽）+ 静态结构 1 mesh + 铺装 1 mesh
   + 夜间灯珠 1 mesh，外加 3 块文字牌。
   ========================================================================= */
const V8_FERRIS = (() => {
  const CX = -5.0, CY = 16.42, R = 2.8, HUB = 3.62, CAB = 16;
  const SPEED = Math.PI * 2 / 90;          // 90 s / 圈
  const P = {
    cream: '#f4ead6', white: '#fbf6ea', steel: '#4d5c67', steelDark: '#3a4852',
    coral: '#c95844', coralDark: '#a84532', teal: '#3f6f79', sea: '#3f8fb0',
    mustard: '#e8b450', brass: '#d2a24c', timber: '#8a6a4a', glass: '#2f5d6b',
    ground: '#dccdae', groundWarm: '#d2c19f', ring: '#a8895f', path: '#e0d4bb',
    stone: '#c7b596', soil: '#6f5a45', road: '#99a1a1', curb: '#c3bba8', walk: '#e8e1cf'
  };
  const PALETTE = ['#d95b43', '#3f8fb0', '#e8b450', '#f3e8d2'];
  let seed = 20261224;
  const fr = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  const root = new THREE.Group();
  root.name = 'v8:ferris';
  root.position.set(X(CX), UP, Z(CY));
  scene.add(root);

  /* ---------- 顶点色批处理 ---------- */
  function makeBatch(gain = 1) {
    const pos = [], nor = [], col = [];
    const c = new THREE.Color();
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
    return {
      add(geo, color, matrix) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        if (matrix) g.applyMatrix4(matrix);
        if (!g.attributes.normal) g.computeVertexNormals();
        const p = g.attributes.position, n = g.attributes.normal;
        c.set(color);
        for (let i = 0; i < p.count; i++) {
          pos.push(p.getX(i), p.getY(i), p.getZ(i));
          nor.push(n.getX(i), n.getY(i), n.getZ(i));
          col.push(c.r * gain, c.g * gain, c.b * gain);
        }
        g.dispose();
        return this;
      },
      addBox(w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) {
        _v.set(x, y, z); _q.setFromEuler(_e.set(rx, ry, rz)); _s.set(1, 1, 1);
        return this.add(new THREE.BoxGeometry(w, h, d), color, _m.compose(_v, _q, _s));
      },
      addCyl(rt, rb, h, color, x, y, z, seg = 10, rx = 0, ry = 0, rz = 0) {
        _v.set(x, y, z); _q.setFromEuler(_e.set(rx, ry, rz)); _s.set(1, 1, 1);
        return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, _m.compose(_v, _q, _s));
      },
      addSphere(r, color, x, y, z, sx = 1, sy = 1, sz = 1, detail = 0) {
        _v.set(x, y, z); _q.setFromEuler(_e.set(0, 0, 0)); _s.set(sx, sy, sz);
        return this.add(new THREE.IcosahedronGeometry(r, detail), color, _m.compose(_v, _q, _s));
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return g;
      },
      mesh(material, name, cast, recv) {
        const m = new THREE.Mesh(this.geometry(), material);
        m.name = name; m.castShadow = cast; m.receiveShadow = recv; return m;
      }
    };
  }

  const matStruct = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .04 });
  const matGround = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const matCabin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .06 });
  const matTrim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const nightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  // V9.2 舱内暖光 / 玻璃夜间反光：gondTrim 几何的第二材质槽，随 16 个座舱实例同步
  const cabinGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  cabinGlowMat.name = 'v8:cabinGlowMat';

  const ground = makeBatch();      // 铺装 / 草坪 / 车道环岛（不投影）
  const struct = makeBatch();      // 支架、站房、拱门、长椅、花坛、灯杆、栏杆、树
  const night = makeBatch(2.1);    // 静态灯珠 / 窗光（HDR 增益，夜间过曝光）

  /* ---------- 工具：铺装形状 ---------- */
  // 地图多边形 → 局部 [x,z]
  const loc = pts => pts.map(([x, y]) => [x - CX, CY - y]);
  function addPoly(batch, pts, color, y) {
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    batch.add(geo, color, new THREE.Matrix4().makeTranslation(0, y, 0));
  }
  const flatAt = (x, y, z) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1));
  const discAt = (batch, x, z, r, color, y, seg = 48) => batch.add(new THREE.CircleGeometry(r, seg), color, flatAt(x, y, z));
  const ringAt = (batch, x, z, ri, ro, color, y, seg = 56) => batch.add(new THREE.RingGeometry(ri, ro, seg), color, flatAt(x, y, z));

  /* ======================= 1. 铺装与广场 ======================= */
  const terraceMap = [
    [-9.8, 17.8], [-9.4, 15.2], [-8.2, 13.2], [-6.0, 12.0], [-3.2, 11.6], [-1.0, 11.6],
    [0.4, 12.30], [2.75, 12.50], [2.95, 12.95], [3.05, 19.4], [2.4, 20.3], [0.2, 20.5],
    [-1.4, 21.3], [-4.2, 21.2], [-7.0, 21.4], [-9.0, 20.0]
  ];
  addPoly(ground, loc(terraceMap), P.ground, .008);

  // 圆盘以轮心为圆心：外圈石环 + 放射铺装 + 中心铜盘（轮面转南北后圆盘保持对称）
  discAt(ground, 0, 0, 4.08, '#cbb894', .014, 56);
  ringAt(ground, 0, 0, 4.02, 4.16, P.ring, .020, 64);
  ringAt(ground, 0, 0, 3.18, 3.26, '#b59a70', .020, 64);
  ringAt(ground, 0, 0, 1.02, 1.10, '#c95844', .020, 48);
  ringAt(ground, 0, 0, .62, .68, P.mustard, .022, 36);
  discAt(ground, 0, 0, .60, '#bda57a', .018, 36);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const r0 = 1.14, r1 = 3.14;
    ground.addBox(.075, .004, r1 - r0, i % 2 ? '#c0ab83' : '#d8c7a4', Math.sin(a) * (r0 + r1) / 2, .019, Math.cos(a) * (r0 + r1) / 2, 0, a, 0);
    const b0 = 3.30, b1 = 3.98;
    ground.addBox(.06, .004, b1 - b0, '#bfa97f', Math.sin(a + .196) * (b0 + b1) / 2, .018, Math.cos(a + .196) * (b0 + b1) / 2, 0, a + .196, 0);
  }

  /* ---------- 登乘前庭（拱门 ↔ 站房东门之间的到达庭院，x 5.95..8.10，z ±1.50） ---------- */
  ground.addBox(2.15, .012, 3.00, P.groundWarm, 7.025, .012, 0);
  ground.addBox(2.15, .010, .07, '#c9b894', 7.025, .021, 1.465);
  ground.addBox(2.15, .010, .07, '#c9b894', 7.025, .021, -1.465);
  ground.addBox(.07, .010, 3.00, '#c9b894', 6.035, .021, 0);
  ground.addBox(.07, .010, 3.00, '#c9b894', 8.065, .021, 0);
  // 轴线中央罗盘圆章
  ringAt(ground, 7.0, 0, .42, .50, P.coral, .024, 40);
  discAt(ground, 7.0, 0, .42, '#d9c9a8', .022, 36);
  ringAt(ground, 7.0, 0, .21, .27, P.mustard, .025, 28);
  discAt(ground, 7.0, 0, .13, P.brass, .025, 20);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    ground.addBox(.05, .004, .34, '#cbb894', 7.0 + Math.sin(a) * .76, .025, Math.cos(a) * .76, 0, a, 0);
  }
  // 南北两翼条石步带
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++)
    ground.addBox(.50, .006, .23, k % 2 ? '#dccfb3' : '#d2c3a3', 6.28 + k * .52, .023, s * 1.29);

  /* ---------- 星见横丁：西街 → 拱门的中轴步行巷（x 8.10..13.20，z ±.39） ---------- */
  ground.addBox(5.10, .016, .78, P.path, 10.65, .012, 0);
  ground.addBox(5.10, .006, .22, '#cdbb98', 10.65, .022, 0);
  for (const s of [-1, 1]) {
    ground.addBox(5.10, .012, .05, '#bfae8c', 10.65, .016, s * .365);
    for (let k = 0; k < 10; k++) ground.addBox(.48, .004, .25, k % 2 ? '#e8dec7' : '#dcd0b6', 8.62 + k * .50, .023, s * .262);
  }
  for (let k = 0; k < 5; k++) ground.addBox(.065, .008, .78, '#c9b894', 8.72 + k * 1.10, .022, 0);

  /* ---------- 汐见湾通り（南入口车道）与落客环岛 ---------- */
  // 车道中心 local x=6.25（map x 1.25），南接滨海路（模板），北抵环岛
  ground.addBox(.70, .04, 3.95, P.road, 6.25, .045, 5.045);              // 车行道 z 3.07..7.02
  for (const s of [-1, 1]) {
    ground.addBox(.026, .045, 3.21, P.curb, 6.25 + s * .338, .0775, 5.025);   // 路缘
    ground.addBox(.19, .075, 3.60, P.walk, 6.25 + s * .445, .0575, 5.17);      // 窄人行道
  }
  for (let k = 0; k < 3; k++) ground.addBox(.035, .006, .20, '#f3f1e6', 6.25, .068, 6.20 - k * .80); // 中心白虚线
  // 落客环岛：中心 (6.25, 2.30)，外径 1.03，车道环 .40..0.95，植栽岛 r .41
  const BX = 6.25, BZ = 2.30;
  ringAt(ground, BX, BZ, .40, .95, P.road, .070, 56);
  ringAt(ground, BX, BZ, .93, 1.035, P.curb, .082, 56);
  ringAt(ground, BX, BZ, .905, .93, '#f3f1e6', .076, 56);
  ringAt(ground, BX, BZ, .33, .41, '#c9b894', .082, 40);
  discAt(ground, BX, BZ, .33, P.soil, .086, 32);
  // 岛内花木 + 岛心矮灯
  for (const [dx, dz, r, col] of [[-.13, .05, .135, '#4f8a5f'], [.15, .10, .115, '#5f9a6d'], [.02, -.15, .105, '#74aa7c']])
    struct.addSphere(r, col, BX + dx, .285, BZ + dz, 1.15, .95, 1.15, 1);
  for (let k = 0; k < 7; k++) struct.addSphere(.03, ['#e8685a', '#f2c14e', '#f6efe0', '#e59a50'][k % 4], BX + Math.sin(k * 2.3) * .23, .30, BZ + Math.cos(k * 1.9) * .23, 1, 1, 1);
  struct.addCyl(.022, .032, .40, P.steelDark, BX, .39, BZ, 8);
  struct.addCyl(.06, .06, .035, P.brass, BX, .605, BZ, 10);
  night.addSphere(.062, '#ffe0a0', BX, .655, BZ, 1, 1.1, 1);

  /* ---------- 西街民居背后的两片口袋绿地（原院落空地，被三条横丁夹出） ---------- */
  addPoly(ground, [[8.45, 3.20], [9.5, 3.45], [10.7, 3.35], [11.45, 2.75], [11.5, 1.25], [10.75, .62], [9.3, .6], [8.55, 1.15], [8.3, 2.1]], '#b9d498', .022);
  addPoly(ground, [[8.4, -1.6], [9.5, -1.66], [10.85, -1.55], [11.45, -1.2], [11.35, -.68], [9.7, -.6], [8.5, -.72], [8.25, -1.15]], '#b9d498', .022);

  /* ======================= 2. 摩天轮（南北向轮面） ======================= */
  const rotor = makeBatch(), rotorGlow = makeBatch(1.75);
  // 双轮缘（在局部 XY 平面内；整组绕 Y 转 90° 后立到 Y-Z 平面）
  for (const zz of [-.09, .09]) rotor.add(new THREE.TorusGeometry(R, .078, 6, 48), P.cream, new THREE.Matrix4().makeTranslation(0, 0, zz));
  // 内环加强圈
  rotor.add(new THREE.TorusGeometry(R * .56, .03, 4, 32), P.mustard, new THREE.Matrix4().makeTranslation(0, 0, .03));
  // 32 根辐条（16 粗 + 16 细）
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const main = i % 2 === 0;
    const len = R - .14, cy = (R + .14) / 2;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -a));
    rotor.add(new THREE.BoxGeometry(main ? .05 : .026, len, main ? .05 : .03), main ? P.steel : P.steelDark,
      new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 0), q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(0, cy, 0)));
  }
  // 轮毂
  rotor.addCyl(.34, .34, .36, P.brass, 0, 0, 0, 18, Math.PI / 2);
  rotor.addCyl(.21, .21, .46, P.steelDark, 0, 0, 0, 16, Math.PI / 2);
  rotor.addCyl(.11, .11, .52, P.coral, 0, 0, 0, 12, Math.PI / 2);
  // 轮缘灯带（细发光环）+ 东西两面各 16 颗灯珠
  for (const zz of [-.15, .15]) rotorGlow.add(new THREE.TorusGeometry(R, .028, 4, 48), '#ffbe62', new THREE.Matrix4().makeTranslation(0, 0, zz));
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const col = i % 2 ? '#ffb050' : '#ffe2a0';
    for (const zz of [-.15, .15]) rotorGlow.addSphere(.068, col, Math.sin(a) * (R + .02), Math.cos(a) * (R + .02), zz, 1, 1, .62);
  }
  const rotorGroup = new THREE.Group();
  rotorGroup.name = 'v8:rotor';
  rotorGroup.position.set(0, HUB, 0);
  rotorGroup.rotation.y = Math.PI / 2;     // 轮面立到南北向：轮面朝东 / 朝西，从西街—拱门轴线正对轮面
  const rotorMesh = rotor.mesh(matStruct, 'v8:rotorMesh', false, false);
  const rotorGlowMesh = rotorGlow.mesh(glowMat, 'v8:rotorGlow', false, false);
  rotorGroup.add(rotorMesh, rotorGlowMesh);
  root.add(rotorGroup);

  /* ---------- 座舱（16 个，实例化，始终垂直；V9.1 放大为可乘坐的通透小屋） ----------
     局部 x = 沿轮周（世界 -z），局部 z = 垂直轮面（世界 +x，朝东/西开大窗）。
     舱内地板上表面 -.50、顶棚下表面 -.10 → 净高 .40（2.0 m，站直也不顶头）；
     舱外 .66 × .60（3.3 m × 3.0 m），较旧 .40 × .36 放大约 1.7 倍；
     旧版是实心盒 + 贴片玻璃，人只能放在窗外；现改为「下半实裙板 + 上半只留窗框的大窗」，
     不再放整片玻璃，人物坐在舱内长凳上也能从窗外看见。
     底板下表面 -.545 与登乘台面 .30（轮底挂点 .82）对齐关系保持不变。                */
  const CW = .66, CD = .60, FY = -.50, TY = -.10;   // 舱宽 / 舱深 / 地板面 / 顶棚面
  const gb = makeBatch();
  gb.addBox(CW + .02, .045, CD + .02, '#ffffff', 0, FY - .0225, 0);       // 地板
  gb.addBox(CW + .04, .045, CD + .04, '#ffffff', 0, TY + .0225, 0);       // 顶棚
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    gb.addBox(.045, TY - FY, .045, '#ffffff', sx * (CW / 2 - .0225), (FY + TY) / 2, sz * (CD / 2 - .0225)); // 四角柱
  for (const sz of [-1, 1]) gb.addBox(CW - .04, .14, .022, '#ffffff', 0, FY + .07, sz * (CD / 2 - .011));    // 东西裙板
  for (const sx of [-1, 1]) gb.addBox(.022, .14, CD - .04, '#ffffff', sx * (CW / 2 - .011), FY + .07, 0);    // 南北裙板
  const gt = makeBatch();
  gt.addBox(.035, .10, .035, P.steel, 0, -.05, 0);                         // 吊杆
  gt.addBox(.72, .035, .66, P.cream, 0, TY - .025, 0);                     // 屋檐
  /* 上半通透大窗：只勾窗框，中间留空 */
  for (const sz of [-1, 1]) {
    const z = sz * (CD / 2 - .004);
    gt.addBox(CW - .06, .022, .022, P.cream, 0, TY - .021, z);
    gt.addBox(CW - .06, .022, .022, P.cream, 0, FY + .151, z);
    for (const sx of [-1, 1]) gt.addBox(.022, .24, .022, P.cream, sx * (CW / 2 - .04), (TY + FY + .14) / 2, z);
  }
  for (const sx of [-1, 1]) {
    const x = sx * (CW / 2 - .004);
    gt.addBox(.022, .022, CD - .06, P.cream, x, TY - .021, 0);
    gt.addBox(.022, .022, CD - .06, P.cream, x, FY + .151, 0);
    for (const sz of [-1, 1]) gt.addBox(.022, .24, .022, P.cream, x, (TY + FY + .14) / 2, sz * (CD / 2 - .04));
  }
  /* 舱内长椅（贴西壁的卡座，不用独立桌腿，避免看起来像坐在桌子后面）
     V9.3 按 Sit 骨骼对齐：凳面应为 0.45 m → 局部 FY + .09 = -.41；
     hip pivot 0.51249 m×.2 = .102498 单位 → 局部 -.397502，臀半厚 .012498 单位（6.25 cm）。
     三者仅共面相接、y 区间互不重叠：背板 [-.50,-.445] / 座面 [-.445,-.41] / 靠背 [-.41,-.21]。 */
  gt.addBox(.44, .035, .14, P.timber, 0, -.4275, -.21);        // 座面：上表面 -.41，进深 z [-.28,-.14]
  gt.addBox(.44, .20, .03, P.timber, 0, -.31, -.275);          // 靠背：底 -.41 接座面，顶 -.21
  gt.addBox(.44, .055, .03, P.timber, 0, -.4725, -.275);       // 座面下的背板：地板 -.50 接到 -.445
  gt.addBox(.30, .012, .03, '#ffe6b0', 0, TY + .005, -.10);                 // 顶棚内小灯带
  /* V9.2 玻璃暗示：只在窗框上沿与左右角放极细冷白高光条 / 斜向反光片，绝不放整片玻璃。
     人物所在的舱内中央（局部 x≈0, z≈-.20, y -.50..-.20）保持完全通透。 */
  for (const sz of [-1, 1]) {
    const z = sz * (CD / 2 - .002);
    gt.addBox(CW - .10, .008, .006, '#dceef2', 0, TY - .030, z);                 // 窗上沿细高光
    // 注：移除原角部斜向反光细片（sx*.215, 旋转 .5），舱内近景下会横穿座椅视线呈悬空斜条
  }
  /* ---------- V9.2 舱内夜间暖光 ----------
     makeBatch(2.1) 的 HDR 增益发光几何（与 night 批次同风格），接到 gondTrim 几何的第二材质槽，
     共用同一 instanceMatrix：layout() 每帧同步 16 舱，不新增 PointLight、不新增 InstancedMesh。
     发光片只落在顶棚下沿、靠背上方、裙板 / 地板前缘与窗角，避开人物脸与身体。 */
  const cabinGlow = makeBatch(2.1);
  const WARM = '#ffd89a', WARM2 = '#ffe6b0', COOL = '#a8cbd8';
  // 顶棚下沿一圈细灯带（舱内净高 .40，人物头顶约 -.20，灯带在 -.11）
  cabinGlow.addBox(.46, .010, .014, WARM, 0, TY - .010, -.10);
  cabinGlow.addBox(.46, .010, .014, WARM, 0, TY - .010, .18);
  for (const sx of [-1, 1]) cabinGlow.addBox(.012, .010, .40, WARM2, sx * .27, TY - .010, 0);
  // 西壁卡座靠背上方的背光 + 两侧暖边光（在人物背后，从东窗外看是背光晕，不遮挡）
  cabinGlow.addBox(.40, .012, .010, WARM, 0, -.165, -.278);
  for (const sx of [-1, 1]) cabinGlow.addBox(.010, .17, .010, WARM2, sx * .215, -.265, -.278);
  /* 东窗裙板顶内沿 / 地板前缘的暖光：V9.3 外移到凳体宽度之外（|x| > .22），
     左右两段、中央 |x| < .22 留空（大于要求的 .11）：既不横穿人物正面，
     也不与下移后的座面 / 靠背 / 背板（|x| <= .22）在画面上交叠。 */
  for (const sx of [-1, 1]) {
    cabinGlow.addBox(.08, .010, .010, WARM, sx * .26, FY + .148, .272);
    cabinGlow.addBox(.08, .008, .012, WARM2, sx * .26, FY + .010, .24);
  }
  // 夜间玻璃反光：窗上沿冷白细条 + 角部斜向细片（与白天 gt 高光同位，夜间亮起）
  for (const sz of [-1, 1]) {
    const z = sz * (CD / 2 - .0015);
    cabinGlow.addBox(.40, .006, .006, '#bcd8e0', 0, TY - .030, z);
    // 同步移除夜间角部斜向反光细片（与白天 gt 一致，避免舱内镜头斜条穿帮）
  }
  /* 把发光几何追加到 trim 几何尾部，用 addGroup 划出第二材质槽（语义名 v8:gondolaGlow） */
  function appendGeom(dst, src) {
    for (const k of ['position', 'normal', 'color']) {
      const a = dst.attributes[k].array, b = src.attributes[k].array;
      const arr = new Float32Array(a.length + b.length);
      arr.set(a, 0); arr.set(b, a.length);
      dst.setAttribute(k, new THREE.Float32BufferAttribute(arr, 3));
    }
    return dst;
  }
  const glowGeo = cabinGlow.geometry(), trimGeo = gt.geometry();
  const glowStart = trimGeo.attributes.position.count;
  const trimGlowGeo = appendGeom(trimGeo, glowGeo);
  trimGlowGeo.name = 'v8:gondolaTrimGlow';
  trimGlowGeo.addGroup(0, glowStart, 0);
  trimGlowGeo.addGroup(glowStart, glowGeo.attributes.position.count, 1);
  glowGeo.dispose();
  const gondBody = new THREE.InstancedMesh(gb.geometry(), matCabin, CAB);
  const gondTrim = new THREE.InstancedMesh(trimGlowGeo, [matTrim, cabinGlowMat], CAB);
  gondBody.name = 'v8:gondolaBody'; gondTrim.name = 'v8:gondolaTrim';
  gondBody.castShadow = true; gondTrim.castShadow = true;
  gondBody.instanceMatrix.setUsage(THREE.DynamicDrawUsage); gondTrim.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const _c = new THREE.Color();
  for (let i = 0; i < CAB; i++) gondBody.setColorAt(i, _c.set(PALETTE[i % PALETTE.length]));
  gondBody.instanceColor.needsUpdate = true;
  root.add(gondBody, gondTrim);

  /* ---------- 双 A 字支腿（东西两片支撑面 x=±.32，腿脚沿南北张开 ±1.65） ---------- */
  for (const xs of [-1, 1]) {
    const xx = xs * .32;
    for (const zs of [-1, 1]) {
      const footZ = zs * 1.65;
      struct.addBox(.30, .18, .30, '#b3ab9c', xx, .09, footZ);
      struct.addBox(.22, .06, .22, P.steelDark, xx, .20, footZ);
      const len = Math.hypot(footZ, HUB - .2);
      struct.addCyl(.06, .10, len, P.steel, xx, (HUB + .2) / 2, footZ / 2, 10, -zs * Math.atan2(1.65, HUB - .2), 0, 0);
    }
    const hw1 = 1.65 * (HUB - 1.28) / (HUB - .15);
    struct.addBox(.07, .065, hw1 * 2 + .12, P.steelDark, xx, 1.28, 0);
    const hw2 = 1.65 * (HUB - 2.34) / (HUB - .15);
    struct.addBox(.06, .055, hw2 * 2 + .10, P.steelDark, xx, 2.34, 0);
    // 斜撑
    const dzA = -hw1, dyA = 1.28, dzB = hw2, dyB = 2.34;
    const bl = Math.hypot(dzB - dzA, dyB - dyA);
    struct.addBox(.045, .04, bl, P.steel, xx, (dyA + dyB) / 2, (dzA + dzB) / 2, -Math.atan2(dyB - dyA, dzB - dzA), 0, 0);
    // 轴承座 + 铜端盖
    struct.addBox(.18, .26, .28, P.steelDark, xx, HUB, 0);
    struct.addCyl(.17, .17, .10, P.brass, xx + xs * .13, HUB, 0, 14, 0, 0, Math.PI / 2);
  }

  /* ======================= 3. 登乘站与登乘台 ======================= */
  // 站房：局部 x 4.1..5.9，z -0.65..0.65，地面 .30 起墙（东山墙朝前庭 / 西街轴线，西山墙朝登乘台）
  const SX = 5.0, FLOOR = .30, WALL_H = .84, EAVE = FLOOR + WALL_H; // 1.14
  struct.addBox(1.94, FLOOR, 1.46, '#c9b894', SX, FLOOR / 2, 0);       // 台基
  struct.addBox(1.92, .035, 1.44, P.groundWarm, SX, FLOOR - .012, 0);
  struct.addBox(.06, WALL_H, 1.30, P.cream, 5.87, FLOOR + WALL_H / 2, 0);   // 东墙
  struct.addBox(.06, WALL_H, 1.30, P.cream, 4.13, FLOOR + WALL_H / 2, 0);   // 西墙
  struct.addBox(1.68, WALL_H, .06, P.cream, SX, FLOOR + WALL_H / 2, .62);  // 南墙
  struct.addBox(1.68, WALL_H, .06, P.cream, SX, FLOOR + WALL_H / 2, -.62); // 北墙
  // 木压顶 / 踢脚
  struct.addBox(1.84, .05, .09, P.timber, SX, FLOOR + .06, .61);
  struct.addBox(1.84, .05, .09, P.timber, SX, FLOOR + .06, -.61);
  struct.addBox(.09, .05, 1.22, P.timber, 4.11, FLOOR + .06, 0);
  struct.addBox(.09, .05, 1.22, P.timber, 5.89, FLOOR + .06, 0);
  // 东立面（朝前庭）：门 + 两侧售票窗 + 木框
  struct.addBox(.024, .52, .34, P.teal, 5.912, FLOOR + .27, 0);
  struct.addBox(.03, .08, .40, '#f7f0e2', 5.916, FLOOR + .55, 0);
  struct.addBox(.03, .56, .045, P.timber, 5.912, FLOOR + .28, -.185);
  struct.addBox(.03, .56, .045, P.timber, 5.912, FLOOR + .28, .185);
  struct.addBox(.05, .025, .12, P.brass, 5.935, FLOOR + .25, .10);
  for (const zs of [-1, 1]) {
    const wz = zs * .43;
    struct.addBox(.022, .30, .34, P.glass, 5.905, FLOOR + .46, wz);
    struct.addBox(.03, .035, .40, P.timber, 5.913, FLOOR + .63, wz);
    struct.addBox(.03, .035, .40, P.timber, 5.913, FLOOR + .29, wz);
    struct.addBox(.03, .34, .035, P.timber, 5.913, FLOOR + .46, wz - .18);
    struct.addBox(.03, .34, .035, P.timber, 5.913, FLOOR + .46, wz + .18);
    struct.addBox(.10, .035, .38, P.brass, 5.955, FLOOR + .285, wz);
    // 窗内暖光
    night.addBox(.012, .20, .26, '#ffd89a', 5.921, FLOOR + .46, wz);
  }
  // 西立面（朝登乘台）：通站台的门洞
  struct.addBox(.024, .54, .36, P.teal, 4.088, FLOOR + .27, 0);
  struct.addBox(.03, .58, .045, P.timber, 4.086, FLOOR + .29, -.20);
  struct.addBox(.03, .58, .045, P.timber, 4.086, FLOOR + .29, .20);
  // 南 / 北立面高窗
  for (const [nz, xw] of [[1, [4.55, 5.45]], [-1, [4.55, 5.45]]]) {
    for (const wx of xw) {
      struct.addBox(.42, .29, .022, P.glass, wx, FLOOR + .46, nz * .657);
      struct.addBox(.50, .035, .03, P.timber, wx, FLOOR + .63, nz * .664);
      struct.addBox(.50, .035, .03, P.timber, wx, FLOOR + .29, nz * .664);
      struct.addBox(.035, .36, .03, P.timber, wx - .235, FLOOR + .46, nz * .664);
      struct.addBox(.035, .36, .03, P.timber, wx + .235, FLOOR + .46, nz * .664);
      struct.addBox(.46, .025, .09, P.cream, wx, FLOOR + .272, nz * .69);
      if (nz > 0) night.addBox(.30, .20, .012, '#ffd89a', wx, FLOOR + .46, nz * .671);
    }
  }
  // 山墙 + 珊瑚红双坡屋顶（屋脊东西向，东山墙朝前庭设钟）
  for (let k = 0; k < 6; k++) {
    const yc = EAVE + (k + .5) * .06;
    const w = 1.30 * Math.max(.08, 1 - (yc - EAVE) / .36);
    struct.addBox(.055, .062, w, P.cream, 5.87, yc, 0);
    struct.addBox(.055, .062, w, P.cream, 4.13, yc, 0);
  }
  struct.addBox(1.98, .055, .88, P.coral, SX, 1.32, .39, .432, 0, 0);
  struct.addBox(1.98, .055, .88, P.coral, SX, 1.32, -.39, -.432, 0, 0);
  struct.addBox(2.02, .06, .11, P.cream, SX, 1.51, 0);
  struct.addBox(.10, .10, .10, P.brass, SX, 1.57, 0);
  // 东山墙钟
  struct.addCyl(.15, .15, .04, P.timber, 5.895, 1.295, 0, 18, 0, 0, Math.PI / 2);
  struct.addCyl(.125, .125, .05, '#fbf4e2', 5.912, 1.295, 0, 18, 0, 0, Math.PI / 2);
  struct.addBox(.012, .095, .018, '#2f4e5c', 5.94, 1.325, 0);
  struct.addBox(.012, .018, .07, '#2f4e5c', 5.94, 1.295, .024);
  // 东山墙小钟楼顶
  struct.addBox(.16, .16, .16, P.cream, 5.86, 1.43, 0);
  struct.addBox(.22, .06, .22, P.coral, 5.86, 1.53, 0);
  // 站名牌（东山墙，正对拱门—西街轴线）
  const stationSign = textPanel('汐见湾ホイール', .92, .20, { bg: '#fff6e4', fg: '#27474f', border: '#c95844', fs: .52 });
  stationSign.position.set(5.94, FLOOR + .74, 0); stationSign.rotation.y = Math.PI / 2; root.add(stationSign);
  // 屋顶英字牌（朝南，正对落客环岛来向）+ 南墙登乘口小牌
  const roofSign = textPanel('SHIOMI BAY WHEEL', .84, .155, { bg: '#fff6e4', fg: '#27474f', border: '#c95844', fs: .52 });
  roofSign.position.set(SX, 1.62, .02); root.add(roofSign);
  struct.addBox(.86, .165, .026, '#efe3cb', SX, 1.62, -.002);
  struct.addBox(.03, .16, .03, P.timber, 4.68, 1.56, 0);
  struct.addBox(.03, .16, .03, P.timber, 5.32, 1.56, 0);
  const gateSign = textPanel('登乘口', .40, .15, { bg: '#204a52', fg: '#fff2d2', border: '#e8b450', fs: .55 });
  gateSign.position.set(SX, 1.00, .695); root.add(gateSign);
  // 东门台阶（从 0.30 落到前庭）
  struct.addBox(.24, .20, .84, '#c9b894', 6.08, .10, 0);
  struct.addBox(.24, .10, .94, '#bfae8c', 6.32, .05, 0);
  struct.addBox(.24, .04, .84, P.groundWarm, 6.08, .212, 0);
  struct.addBox(.24, .02, .94, P.groundWarm, 6.32, .108, 0);

  /* ---------- 登乘台与雨棚（南北向长台，紧贴轮面东侧，x .42..3.90，z ±1.38） ---------- */
  struct.addBox(3.48, .11, 2.76, P.groundWarm, 2.16, .245, 0);
  struct.addBox(3.52, .035, 2.80, '#d6c8aa', 2.16, .288, 0);
  struct.addBox(.05, .004, 2.68, P.mustard, .50, .308, 0);              // 登乘侧黄色安全线
  for (const sx of [.82, 2.16, 3.50]) for (const sz of [-1.12, 1.12]) struct.addBox(.12, .18, .12, '#7d7565', sx, .09, sz);
  // 与站房衔接台阶（站房西门 x 4.09）
  struct.addBox(.20, .30, .66, P.groundWarm, 4.0, .15, 0);
  // 栏杆（南北两长边，西侧登乘边留空）
  for (const zs of [-1, 1]) {
    const zz = zs * 1.415;
    struct.addBox(3.34, .04, .045, P.cream, 2.16, .655, zz);
    struct.addBox(3.34, .028, .035, P.teal, 2.16, .50, zz);
    for (let k = 0; k < 7; k++) struct.addBox(.04, .36, .04, P.teal, .63 + k * .51, .48, zz);
  }
  // 雨棚：四柱 + 人字条纹棚顶（脊线南北向 x=2.18，檐口 x=.50 / 3.86，z ±1.72）
  for (const px of [.76, 3.56]) for (const pz of [-1.28, 1.28]) {
    struct.addBox(.05, 1.10, .05, P.teal, px, .30 + .55, pz);
    struct.addBox(.085, .045, .085, P.brass, px, .30 + 1.10, pz);
  }
  {
    const RA = Math.atan2(.20, 1.68);         // 屋面坡角 6.79°
    for (const [cx, rz] of [[1.34, RA], [3.02, -RA]])
      for (let k = 0; k < 6; k++)
        struct.addBox(1.697, .05, .580, k % 2 ? P.cream : P.teal, cx, 1.52, -1.4333 + k * .5733, 0, 0, rz);
    struct.addBox(.09, .055, 3.48, P.cream, 2.18, 1.628, 0);           // 屋脊压条
    for (const ex of [.505, 3.855]) struct.addBox(.065, .05, 3.50, P.cream, ex, 1.398, 0); // 檐口收边
  }
  struct.addBox(1.72, .045, .78, P.teal, 5.0, 1.20, 0);                 // 站房两侧门廊檐
  // 雨棚下灯串（两列 × 10）
  for (const px of [.95, 3.38]) for (let k = 0; k < 10; k++)
    night.addSphere(.036, k % 2 ? '#ffd38f' : '#fff0c4', px, 1.385 - .015 * Math.sin(k * .6), -1.26 + k * .28, 1, 1, 1);

  /* ---------- 东入口拱门（局部 x 8.1，轴线 z=0） ---------- */
  const AX = 8.1, AZ = 0;
  for (const s of [-1, 1]) {
    const pz = AZ + s * .62;
    struct.addBox(.28, .12, .28, '#c9b894', AX, .06, pz);
    struct.addBox(.15, 1.52, .15, P.coral, AX, .12 + .76, pz);
    struct.addBox(.20, .07, .20, P.cream, AX, .22, pz);
    struct.addBox(.20, .07, .20, P.cream, AX, 1.56, pz);
    struct.addBox(.19, .06, .19, P.brass, AX, 1.68, pz);
    night.addSphere(.055, '#ffe2a8', AX, 1.78, pz, 1, 1, 1);
  }
  struct.addBox(.20, .18, 1.56, P.teal, AX, 1.63, AZ);
  struct.addBox(.26, .06, 1.66, P.cream, AX, 1.74, AZ);
  const archSign = textPanel('SHIOMI BAY WHEEL', 1.36, .215, { bg: '#204a52', fg: '#fff2d2', border: '#e8b450', fs: .52 });
  archSign.position.set(AX + .105, 1.63, AZ); archSign.rotation.y = Math.PI / 2; root.add(archSign);
  // 拱顶小旗 / 灯
  struct.addCyl(.018, .018, .34, P.cream, AX, 1.92, AZ, 6);
  struct.addBox(.015, .14, .26, P.coral, AX + .02, 1.98, AZ - .14);

  /* ======================= 4. 景观与家具 ======================= */
  // 花坛
  function planter(x, z, w, d) {
    struct.addBox(w, .22, d, P.stone, x, .11, z);
    struct.addBox(w - .12, .05, d - .12, P.soil, x, .225, z);
    struct.addBox(w + .04, .035, d + .04, '#d9c9a8', x, .235, z);
    const n = Math.max(2, Math.round(w * 2));
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + .14 + (w - .28) * (n === 1 ? .5 : i / (n - 1));
      const py = .30 + fr() * .10;
      struct.addSphere(.11 + fr() * .04, ['#4f8a5f', '#5f9a6d', '#74aa7c'][i % 3], px, py, z + (fr() - .5) * .16, 1.15, .95, 1.15, 1);
      if (i % 2 === 0) {
        night.addSphere(.032, ['#ffd0c0', '#ffe08a', '#ff9e86'][i % 3], px + .10, py + .07, z + .12, 1, 1, 1);
      }
    }
    // 花点
    for (let i = 0; i < n * 3; i++) struct.addSphere(.028, ['#e8685a', '#f2c14e', '#f6efe0', '#e59a50'][i % 4], x - w / 2 + .12 + fr() * (w - .24), .265, z - d / 2 + .10 + fr() * (d - .20), 1, 1, 1);
  }
  planter(-0.95, -4.48, 1.50, .55);   // 北缘
  planter(3.00, 4.16, 1.20, .50);     // 南缘（栏杆东端之外）
  planter(4.60, 3.15, .90, .42);      // 雨棚东南角
  planter(5.72, 3.72, 1.15, .45);     // 环岛与南缘之间
  planter(6.32, 1.27, 1.00, .40);     // 前庭南
  planter(6.32, -1.27, 1.00, .40);    // 前庭北

  // 长椅（yaw 默认面向轮心；backrest 朝外）
  function bench(x, z, yaw = Math.atan2(x, z)) {
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const put = (w, h, d, color, lx, ly, lz) => struct.addBox(w, h, d, color, x + lx * cos + lz * sin, ly, z - lx * sin + lz * cos, 0, yaw, 0);
    for (const sx of [-.38, .38]) put(.065, .19, .28, P.steelDark, sx, .095, 0);
    for (const dz of [-.085, 0, .085]) put(.86, .035, .075, '#b98a5c', 0, .20, dz);
    put(.86, .04, .035, P.steelDark, 0, .285, .155);
    put(.86, .035, .07, '#b98a5c', 0, .325, .17);
    put(.86, .035, .07, '#b98a5c', 0, .385, .185);
    for (const sx of [-.38, .38]) put(.05, .27, .04, P.steelDark, sx, .31, .18);
  }
  bench(-4.30, 0, -Math.PI / 2);   // 西侧海景位，正对轮面
  bench(-3.02, -3.03);             // 西北
  bench(0.55, -4.38, Math.PI);     // 北缘
  bench(4.05, 4.02, 0);            // 南缘
  bench(7.55, 1.28, 0);            // 前庭南，面朝站房
  bench(7.55, -1.28, Math.PI);     // 前庭北
  bench(6.0, -2.15, Math.atan2(6.0, -2.15)); // 东北草坪

  // 路灯
  function lampPost(x, z) {
    struct.addBox(.12, .06, .12, P.stone, x, .03, z);
    struct.addCyl(.035, .05, 1.05, P.steelDark, x, .56, z, 8);
    struct.addCyl(.075, .075, .05, P.brass, x, 1.10, z, 10);
    struct.addCyl(.05, .095, .13, P.mustard, x, 1.18, z, 8);
    night.addSphere(.072, '#ffe0a0', x, 1.19, z, 1, 1.15, 1);
    struct.addCyl(.018, .018, .07, P.steelDark, x, 1.28, z, 6);
  }
  for (const [lx, lz] of [[-2.35, -3.55], [-4.30, -1.35], [1.95, -3.65], [1.95, 3.65], [6.25, .92], [6.25, -.92]]) lampPost(lx, lz);

  // 巷口路桩 + 巷内矮灯
  for (const s of [-1, 1]) {
    struct.addCyl(.035, .045, .34, P.steelDark, 13.08, .17, s * .30, 8);
    struct.addCyl(.055, .055, .03, P.brass, 13.08, .36, s * .30, 8);
    night.addSphere(.032, '#ffe0a0', 13.08, .375, s * .30, 1, 1, 1);
    for (const lx of [9.4, 11.5]) {
      struct.addCyl(.026, .032, .30, P.steelDark, lx, .15, s * .33, 6);
      struct.addCyl(.05, .05, .03, P.brass, lx, .31, s * .33, 8);
      night.addSphere(.045, '#ffe0a0', lx, .335, s * .33, 1, .8, 1);
    }
  }

  // 西 / 南侧滨海栏杆（沿台地外缘，地图坐标）
  const railPts = [[-10.20, 18.55], [-10.18, 17.75], [-10.08, 16.95], [-9.86, 16.15], [-9.50, 15.35], [-9.02, 14.55], [-8.45, 13.85], [-7.75, 13.20], [-6.90, 12.70], [-5.95, 12.30], [-4.95, 12.05], [-3.85, 11.92], [-2.70, 11.88]];
  const rl = railPts.map(([x, y]) => [x - CX, CY - y]);
  for (const [lx, lz] of rl) {
    struct.addCyl(.026, .032, .38, P.white, lx, .19, lz, 6);
    struct.addSphere(.05, P.brass, lx, .40, lz, 1, .7, 1);
  }
  for (let i = 0; i < rl.length - 1; i++) {
    const [x1, z1] = rl[i], [x2, z2] = rl[i + 1];
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    struct.addBox(len, .035, .035, P.white, (x1 + x2) / 2, .36, (z1 + z2) / 2, 0, Math.atan2(dx, dz), 0);
    struct.addBox(len, .025, .025, P.white, (x1 + x2) / 2, .21, (z1 + z2) / 2, 0, Math.atan2(dx, dz), 0);
  }

  // 广场草坪与庭树
  const lawns = [
    [[4.85, -3.68], [6.4, -3.72], [7.5, -3.45], [7.95, -2.6], [7.75, -1.98], [6.25, -1.92], [5.05, -2.08], [4.65, -2.8]],   // 东北草坪
    [[-3.9, 3.1], [-3.0, 3.8], [-2.1, 4.4], [-1.1, 4.85], [-1.5, 5.5], [-2.8, 5.25], [-4.2, 4.4], [-4.75, 3.5]],          // 西南沙丘草带（栏杆外）
    [[7.5, 5.6], [8.4, 4.6], [10.0, 4.42], [11.2, 4.55], [11.8, 4.95], [11.75, 5.9], [10.6, 6.25], [9.2, 6.4], [8.0, 6.3]] // 南侧沙丘草坡
  ];
  for (const lw of lawns) addPoly(ground, lw, '#b9d498', .025);
  function plazaTree(x, z, s) {
    struct.addCyl(.035 * s, .05 * s, .42 * s, '#7a5a42', x, .21 * s, z, 7);
    struct.addSphere(.28 * s, '#5f9a6d', x, .55 * s, z, 1, 1.05, 1, 1);
    struct.addSphere(.20 * s, '#74aa7c', x + .16 * s, .42 * s, z + .08 * s, 1, .95, 1, 1);
    struct.addSphere(.18 * s, '#4f8a5f', x - .14 * s, .45 * s, z - .06 * s, 1, .95, 1, 1);
    for (let k = 0; k < 4; k++) struct.addSphere(.03, ['#f2c14e', '#f6efe0', '#e8685a', '#e59a50'][k], x + (fr() - .5) * .46, .115, z + (fr() - .5) * .46, 1, 1, 1);
  }
  // 东北草坪
  plazaTree(6.95, -3.15, 1.0); plazaTree(5.55, -3.05, .85); plazaTree(7.5, -2.45, .72);
  // 西南沙丘草带（栏杆外）
  plazaTree(-2.55, 4.9, .85); plazaTree(-3.7, 4.2, .72);
  // 南侧沙丘草坡
  plazaTree(9.1, 5.5, .95); plazaTree(10.9, 5.05, .85); plazaTree(11.2, 5.55, .72);
  // 西街民居背后的口袋绿地
  plazaTree(9.25, 1.45, .95); plazaTree(10.65, 2.75, 1.05); plazaTree(11.0, .95, .82);
  plazaTree(9.45, -1.18, .82); plazaTree(10.85, -1.10, .9);

  /* ---------- 铺装 / 结构 / 灯珠 合并网格 ---------- */
  const groundMesh = ground.mesh(matGround, 'v8:ground', false, true); root.add(groundMesh);
  const structMesh = struct.mesh(matStruct, 'v8:structure', true, true); root.add(structMesh);
  const nightMesh = night.mesh(nightMat, 'v8:nightBulbs', false, false); root.add(nightMesh);

  /* ---------- 夜景光池与单灯 ---------- */
  const poolTex = canvasTex(128, 128, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 3, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(255,214,140,.85)');
    gr.addColorStop(.55, 'rgba(255,180,90,.28)');
    gr.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(5.3, 40), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .045; pool.visible = false; root.add(pool);
  const wheelLight = new THREE.PointLight('#ffd29a', 0, 11, 1.8);
  wheelLight.position.set(2.3, 2.9, .2); wheelLight.visible = false; root.add(wheelLight);

  /* ---------- 旋转动画 ---------- */
  const dummy = new THREE.Object3D();
  let phi = 0, lit = false, speed = SPEED;
  function layout() {
    // 座舱在 Y-Z 平面内公转（南北向轮面），绕 Y 转 90° 保持垂直并朝东/西开窗
    for (let i = 0; i < CAB; i++) {
      const a = i * Math.PI * 2 / CAB + phi;
      dummy.position.set(0, HUB + Math.cos(a) * R, -Math.sin(a) * R);
      dummy.rotation.set(0, Math.PI / 2, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      gondBody.setMatrixAt(i, dummy.matrix); gondTrim.setMatrixAt(i, dummy.matrix);
    }
    // v8:gondolaGlow 发光组与 trim 共用 gondTrim.instanceMatrix，16 舱随 layout() 同步，无需额外 setMatrixAt
    gondBody.instanceMatrix.needsUpdate = true; gondTrim.instanceMatrix.needsUpdate = true;
  }
  function setNight(on) {
    lit = !!on;
    glowMat.color.set(lit ? '#ffffff' : '#6a6256');
    nightMat.color.set(lit ? '#ffffff' : '#6c6457');
    // V9.2 舱内暖光：夜间全亮（HDR 增益顶点色），白天关闭发光组，避免白天过曝 / 突兀
    cabinGlowMat.color.set(lit ? '#ffffff' : '#6c6457');
    cabinGlowMat.visible = lit;
    pool.visible = lit; wheelLight.visible = lit; wheelLight.intensity = lit ? 6.5 : 0;
  }
  setNight(false); layout();

  window.__ferris = {
    group: root, rotor: rotorGroup, gondolas: gondBody, trim: gondTrim,
    center: [CX, CY], radius: R, hub: HUB, cars: CAB, speed: SPEED,
    apex: HUB + R - .135 + UP,           // 世界高度（含地面抬升）
    getAngle: () => phi,
    isNight: () => lit,
    layout, tick, setNight,
    setSpeed(v) { speed = v; }, getSpeed() { return speed; },
    setAngle(v) { phi = v; rotorGroup.rotation.z = -phi; layout(); },
    boardingAngle(car) { return Math.PI - car * Math.PI * 2 / CAB; },
    cabinWorld(car) {
      const a = car * Math.PI * 2 / CAB + phi;
      return { a, x: X(CX), y: UP + HUB + Math.cos(a) * R, z: Z(CY) - Math.sin(a) * R };
    },
    cabin: { w: CW, d: CD, floor: FY, top: TY, seatZ: -.20 },
    /* 舱内座位（长凳中线）的世界坐标：局部 +z → 世界 +x，局部 +x → 世界 -z */
    seatWorld(car) {
      const c = window.__ferris.cabinWorld(car);
      return { x: c.x + window.__ferris.cabin.seatZ, y: c.y + FY, z: c.z };
    }
  };
  function tick(t, dt) {
    phi += dt * speed;
    rotorGroup.rotation.z = -phi;
    layout();
  }
  return window.__ferris;
})();
window.__v8 = V8_FERRIS;
