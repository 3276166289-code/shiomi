/* =========================================================================
   V7 · 十五家小店（shopA..L + wh1..wh3）
   独立立面彩绘 SHOP_FACADE / 独立室内 V7_INT / 独立立体轮廓 V7_SHAPE
   由 build/town/build.py 内联到 template_v2.html
   ========================================================================= */

/* ---------- V7 通用小原语 ---------- */
const V7K = {
  plate(g, txt, w, h, x, y, z, o = {}) { const m = textPanel(txt, w, h, o); m.position.set(x, y, z); g.add(m); return m; },
  glass(g, w, h, d, col, x, y, z, op = .28) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: op, roughness: .08, metalness: .05, depthWrite: false }));
    m.position.set(x, y, z); g.add(m); return m;
  },
  ball(g, r, col, x, y, z, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(col));
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m;
  },
  torus(g, r, t, col, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 18), mat(col));
    m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m;
  },
  fish(g, x, y, z, len, col, ry = 0, sy = 1) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; g.add(grp);
    const b = new THREE.Mesh(new THREE.SphereGeometry(.5, 10, 8), mat(col)); b.scale.set(len, .26 * len * sy, .42 * len * sy); b.castShadow = true; grp.add(b);
    const t = new THREE.Mesh(new THREE.ConeGeometry(.085 * len, .22 * len, 6), mat(shade(col, .88)));
    t.rotation.z = Math.PI / 2; t.position.set(-len * .55, 0, 0); t.castShadow = true; grp.add(t);
    const e = new THREE.Mesh(new THREE.SphereGeometry(.014 * len, 6, 5), mat('#2a2a2a')); e.position.set(len * .30, .035 * len * sy, .10 * len * sy); grp.add(e);
    return grp;
  },
  steam(g, x, y, z, s = 1) {
    const mm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .26, depthWrite: false });
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(.038 * s, 8, 6), mm);
      m.position.set(x + (i - 1) * .022 * s, y + i * .05 * s, z); m.scale.set(1, 1.5, 1); g.add(m);
    }
  },
  flame(g, x, y, z, r = .02, col = '#ffe2a0') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m;
  }
};

/* ---------- 立面彩绘 ---------- */
const V7_GLOW = {
  warm: ['#fff2c2', '#ffd27a', '#e39a45'], cool: ['#e6f8ff', '#a8dcf0', '#4f93b4'],
  rose: ['#ffe8ec', '#ffc0cb', '#c97a8a'], amber: ['#ffe9b8', '#ffc266', '#c47a2e']
};
function v7Win(g, x, y, w, h, frame, c, night, o) {
  const f = night ? shadeHex(frame, .55) : frame;
  g.fillStyle = f; g.fillRect(x - 5, y - 5, w + 10, h + 10);
  /* 夜间橱窗：与白天一样开洞，让 sharedRoom 室内在夜里也透出来 */
  g.clearRect(x, y, w, h); (o._open = o._open || []).push([x, y, w, h]);
  g.fillStyle = f;
  for (let i = 1; i < (c.mull || 2); i++) g.fillRect(x + w * i / (c.mull || 2) - Math.max(1.2, w * .011), y, Math.max(2.4, w * .022), h);
  if (c.bars) for (let i = 1; i <= c.bars; i++) g.fillRect(x, y + h * i / (c.bars + 1) - 1.5, w, 3);
  if (c.transom) g.fillRect(x, y + h * .30 - 1.5, w, 3);
  g.fillRect(x - 6, y + h + 2, w + 12, Math.max(3, h * .04));
  g.fillStyle = night ? shadeHex(frame, .35) : 'rgba(0,0,0,.25)'; g.fillRect(x - 5, y + h + 2, w + 10, 1);
}
function v7Door(g, W, H, o, night, c) {
  const d = c.door || {};
  let x, w;
  if (d.wFrac) { w = W * d.wFrac; x = W * (.5 - d.wFrac / 2); } else { w = W * o.gate / o.w; x = W * (.5 + o.offset) - w / 2; }
  const dh = H * (d.h || .42) / o.h, y = H - dh;
  const fr = night ? shadeHex(c.frame, .55) : c.frame;
  g.fillStyle = fr; g.fillRect(x - 5, y - 5, w + 10, dh + 5);
  if (d.style === 'shutter') {
    const top = H * (d.top || .42), oy = top, oh = H * .93 - top;
    g.clearRect(x, oy, w, oh); (o._open = o._open || []).push([x, oy, w, oh]);
    const sl = Math.max(3, H * .019);
    for (let yy = y; yy < oy; yy += sl) {
      g.fillStyle = night ? shadeHex(d.col || '#b8bec0', .5) : (d.col || '#b8bec0'); g.fillRect(x, yy, w, sl * .72);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, yy + sl * .72, w, sl * .28);
    }
    g.fillStyle = fr; g.fillRect(x - 5, y - 5, 6, oh + 10); g.fillRect(x + w - 1, y - 5, 6, oh + 10);
    return;
  }
  const open = !d.style || d.style === 'open' || d.style === 'noren';
  if (open) {
    g.clearRect(x, y, w, dh); (o._open = o._open || []).push([x, y, w, dh]);
  } else {
    g.fillStyle = night ? shadeHex(d.col || '#6b4a34', .5) : (d.col || '#6b4a34'); g.fillRect(x, y, w, dh);
    g.fillStyle = 'rgba(0,0,0,.22)'; for (let yy = y + dh * .2; yy < y + dh; yy += dh * .22) g.fillRect(x, yy, w, 2);
    g.fillStyle = night ? '#d9c9a0' : '#e8d7b0'; g.fillRect(x + w * .74, y + dh * .52, Math.max(2, w * .04), dh * .12);
  }
  g.fillStyle = fr; g.fillRect(x + w / 2 - Math.max(1.2, w * .015), y, Math.max(2.4, w * .03), dh);
  if (open && !night) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 4, y + 4, w / 2 - 8, dh * .30); g.fillRect(x + w / 2 + 4, y + 4, w / 2 - 8, dh * .30); }
  if (d.style === 'noren') {
    const cols = d.cols || 3, nh = dh * (d.nh || .52);
    const cloth = night ? shadeHex(d.cloth || '#3b4e7a', .55) : (d.cloth || '#3b4e7a');
    const edge = shadeHex(d.cloth || '#3b4e7a', .82);
    const gap = w * .022, sw = (w - gap * (cols + 1)) / cols;
    for (let i = 0; i < cols; i++) {
      const sx = x + gap + i * (sw + gap), sh2 = nh * (1 - (i % 2) * .035);
      g.fillStyle = cloth; g.fillRect(sx, y, sw, sh2);
      g.fillStyle = edge; g.fillRect(sx, y + sh2 - Math.max(2, H * .008), sw, Math.max(2, H * .008));
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(sx, y, sw, Math.max(2, H * .008));
    }
    if (d.text) {
      g.fillStyle = d.textCol || '#fff8ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold ${Math.round(nh * .46)}px "Microsoft YaHei","SimHei"`;
      g.fillText(d.text, x + w / 2, y + nh * .5, w * .9);
    }
    g.fillStyle = fr; g.fillRect(x - 6, y - Math.max(3, H * .012), w + 12, Math.max(3, H * .018));
  }
}
function v7Facade(g, W, H, o, night, c) {
  const wall = night ? shadeHex(c.wall || o.wall, .24) : (c.wall || o.wall);
  g.fillStyle = wall; g.fillRect(0, 0, W, H);
  if (!night) { const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(255,255,255,.15)'); sh.addColorStop(.5, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = sh; g.fillRect(0, 0, W, H); }
  const dk = night ? 'rgba(0,0,0,.34)' : 'rgba(0,0,0,.10)';
  if (c.pat === 'plank') { for (let y = H * .15; y < H; y += H * .11) { g.fillStyle = dk; g.fillRect(0, y, W, Math.max(1, H * .013)); } }
  else if (c.pat === 'boardV') { for (let x = 0; x < W; x += W * .095) { g.fillStyle = dk; g.fillRect(x, 0, Math.max(1, W * .008), H); } }
  else if (c.pat === 'brick') { const bh = H * .095, bw = W * .16; for (let r = 0; r * bh < H; r++) { g.fillStyle = dk; g.fillRect(0, r * bh, W, 1.3); for (let x = (r % 2) * bw * .5; x < W; x += bw) g.fillRect(x, r * bh, 1.3, bh); } }
  else if (c.pat === 'tile') { for (let x = 0; x < W; x += W * .105) { g.fillStyle = dk; g.fillRect(x, 0, 1.2, H); } for (let y = H * .15; y < H; y += H * .16) { g.fillStyle = dk; g.fillRect(0, y, W, 1.2); } }
  else if (c.pat === 'panel') { for (let x = 0; x < W; x += W * .16) { g.fillStyle = dk; g.fillRect(x, 0, Math.max(1.5, W * .009), H); } const riv = night ? '#3a4654' : 'rgba(255,255,255,.45)'; for (let y = H * .22; y < H; y += H * .2) for (let x = W * .08; x < W; x += W * .16) { g.fillStyle = riv; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); } }
  else if (c.pat === 'corrugate') { for (let x = 0; x < W; x += W * .055) { g.fillStyle = dk; g.fillRect(x, 0, Math.max(1, W * .006), H); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + W * .012, 0, 1, H); } }
  if (c.kick) {
    g.fillStyle = night ? shadeHex(c.kick.col, .5) : c.kick.col; g.fillRect(0, H * (1 - c.kick.h), W, H * c.kick.h);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, H * (1 - c.kick.h), W, Math.max(2, H * .012));
    if (c.kick.lines) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; for (let y = H * (1 - c.kick.h) + H * .02; y < H; y += H * .035) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
  }
  if (c.band) {
    const by = H * c.band.y, bh = H * c.band.h, n = c.band.n || 12;
    for (let i = 0; i < n; i++) { g.fillStyle = night ? shadeHex(i % 2 ? c.band.col2 : c.band.col, .5) : (i % 2 ? c.band.col2 : c.band.col); g.fillRect(i * W / n, by, W / n + 1, bh); }
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, by, W, Math.max(1.5, H * .006)); g.fillRect(0, by + bh, W, Math.max(2, H * .008));
  }
  if (c.sign) {
    const s = c.sign, x0 = W * (s.x0 ?? 0), x1 = W * (s.x1 ?? 1), sy = H * s.y, sh = H * s.h;
    g.fillStyle = night ? shadeHex(s.bg, .55) : s.bg; g.fillRect(x0, sy, x1 - x0, sh);
    if (s.frame) { g.strokeStyle = night ? shadeHex(s.frame, .5) : s.frame; g.lineWidth = Math.max(2, H * .013); g.strokeRect(x0 + 2, sy + 2, x1 - x0 - 4, sh - 4); }
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x0, sy, x1 - x0, Math.max(2, H * .01)); g.fillRect(x0, sy + sh - Math.max(2, H * .01), x1 - x0, Math.max(2, H * .01));
    g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${Math.round(H * (s.fs || .085))}px "Microsoft YaHei","SimHei"`;
    g.fillText(o.name || '', (x0 + x1) / 2, sy + sh / 2 + 1, x1 - x0 - 10);
  }
  if (!c.noWin) {
    const wy = H * (1 - .42 / o.h), wh = H * (.28 / o.h);
    const mid = o.w * (.5 + o.offset), gapW = o.gate / 2 + .073;
    const l = [.085, mid - gapW], r = [mid + gapW, o.w - .085], segs = [];
    if (l[1] - l[0] > .19) segs.push(l); if (r[1] - r[0] > .19) segs.push(r);
    for (const sg of segs) v7Win(g, sg[0] / o.w * W, wy, (sg[1] - sg[0]) / o.w * W, wh, c.frame, c, night, o);
  }
  v7Door(g, W, H, o, night, c);
  if (c.deco) c.deco(g, W, H, o, night);
}

/* ---------- 15 家立面配置 ---------- */
const V7_FAC = {
  shopA: { pat: 'plank', kick: { col: '#3f7a4b', h: .10, lines: 1 }, band: { y: .405, h: .085, col: '#3f7a4b', col2: '#f4edd9', n: 14 }, sign: { bg: '#3f7a4b', fg: '#fff8e8', y: .05, h: .16, fs: .088 }, frame: '#f4edd9', mull: 2, door: { style: 'open', col: '#3f7a4b' } },
  shopB: { pat: 'plaster', kick: { col: '#b9655e', h: .13 }, band: { y: .405, h: .08, col: '#b9655e', col2: '#fdf1e3', n: 16 }, sign: { bg: '#8a4a44', fg: '#fff6ea', y: .06, h: .155, fs: .08, x0: .07, x1: .93, frame: '#fdf1e3' }, frame: '#b9655e', mull: 3, door: { style: 'noren', col: '#8a4a44', cloth: '#b9655e', cols: 2, text: 'パン', nh: .5 } },
  shopC: { pat: 'boardV', kick: { col: '#6f5a34', h: .12 }, band: { y: .41, h: .07, col: '#6f5a34', col2: '#e6d7b8', n: 20 }, sign: { bg: '#3d3226', fg: '#f3e3b8', y: .06, h: .15, fs: .086, x0: .05, x1: .95, frame: '#b9a074' }, frame: '#5d4a32', mull: 4, bars: 1, door: { style: 'open', col: '#5d4a32' } },
  shopD: { pat: 'tile', kick: { col: '#277571', h: .11 }, band: { y: .405, h: .085, col: '#277571', col2: '#f6f1e2', n: 16 }, sign: { bg: '#277571', fg: '#fff8e8', y: .055, h: .15, fs: .092 }, frame: '#277571', mull: 2, transom: true, door: { style: 'noren', col: '#277571', cloth: '#277571', cols: 2, text: 'ひばり', nh: .46 },
    deco(g, W, H, o, night) { const px = W * .86, py = H * .33, r = H * .115; g.fillStyle = '#277571'; g.beginPath(); g.arc(px, py, r + Math.max(3, H * .022), 0, 7); g.fill(); const gr = g.createLinearGradient(0, py - r, 0, py + r); if (night) { gr.addColorStop(0, '#ffe9b0'); gr.addColorStop(1, '#c98542'); } else { gr.addColorStop(0, '#e3f6fb'); gr.addColorStop(1, '#74aec3'); } g.fillStyle = gr; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); g.fillStyle = '#277571'; g.fillRect(px - 2, py - r, 4, r * 2); g.fillRect(px - r, py - 2, r * 2, 4); } },
  shopE: { pat: 'plaster', kick: { col: '#a13d2e', h: .10 }, band: { y: .41, h: .08, col: '#2f4a73', col2: '#f3eee0', n: 18 }, sign: { bg: '#2f4a73', fg: '#fff6ea', y: .05, h: .155, fs: .09, x0: .06, x1: .94, frame: '#e8dcc4' }, frame: '#6b4a34', mull: 3, transom: true, door: { style: 'noren', col: '#6b4a34', cloth: '#2f4a73', cols: 3, text: 'ひなた', nh: .5, textCol: '#fff6ea' } },
  shopF: { pat: 'boardV', wall: '#e8dcc0', kick: { col: '#7a6a3e', h: .10 }, band: { y: .415, h: .075, col: '#7a6a3e', col2: '#e8dcc0', n: 12 }, sign: { bg: '#7a6a3e', fg: '#f7e9c8', y: .06, h: .15, fs: .082, x0: .10, x1: .90, frame: '#c9b48e' }, frame: '#6b5a3a', mull: 3, bars: 1, door: { style: 'open', col: '#6b5a3a' } },
  shopG: { pat: 'tile', kick: { col: '#4c6a70', h: .12 }, band: { y: .41, h: .075, col: '#4c6a70', col2: '#f2ead8', n: 12 }, sign: { bg: '#4c6a70', fg: '#fff8e8', y: .06, h: .145, fs: .084 }, frame: '#4c6a70', mull: 3, door: { style: 'open', col: '#4c6a70' } },
  shopH: { pat: 'plank', kick: { col: '#3b4e7a', h: .11 }, band: { y: .41, h: .075, col: '#3b4e7a', col2: '#eef0e6', n: 20 }, sign: { bg: '#3b4e7a', fg: '#f5f1e2', y: .055, h: .15, fs: .086, x0: .04, x1: .96, frame: '#dfe3ea' }, frame: '#3b4e7a', mull: 3, door: { style: 'noren', col: '#3b4e7a', cloth: '#3b4e7a', cols: 3, text: 'ふみや', nh: .46 } },
  shopI: { pat: 'plank', kick: { col: '#2f2a24', h: .14 }, band: { y: .41, h: .075, col: '#9c4030', col2: '#f7ecd6', n: 18 }, sign: { bg: '#2f2a24', fg: '#f7e3b0', y: .06, h: .14, fs: .086 }, frame: '#3a2a22', mull: 2, door: { style: 'noren', col: '#3a2a22', cloth: '#231f1c', cols: 4, text: 'らーめん', nh: .48, textCol: '#f3e2b8' } },
  shopJ: { pat: 'plaster', kick: { col: '#4f7a52', h: .13 }, band: { y: .405, h: .085, col: '#4f7a52', col2: '#f7f0dc', n: 14 }, sign: { bg: '#4f7a52', fg: '#fff8e8', y: .05, h: .15, fs: .088, x0: .08, x1: .92, frame: '#e9dfc4' }, frame: '#6b5236', mull: 4, bars: 1, door: { style: 'noren', col: '#6b5236', cloth: '#4f7a52', cols: 2, text: 'つきの木', nh: .46 } },
  shopK: { pat: 'tile', kick: { col: '#2f6a86', h: .12 }, band: { y: .405, h: .085, col: '#2f6a86', col2: '#f2f7f8', n: 16 }, sign: { bg: '#2f6a86', fg: '#f6fbfc', y: .06, h: .15, fs: .09 }, frame: '#2f6a86', mull: 3, door: { style: 'open', col: '#2f6a86' } },
  shopL: { pat: 'lattice', kick: { col: '#6b4a7a', h: .11 }, band: { y: .41, h: .075, col: '#6b4a7a', col2: '#f6ead6', n: 16 }, sign: { bg: '#6b4a7a', fg: '#fff6e8', y: .055, h: .15, fs: .09, x0: .06, x1: .94, frame: '#e6d6b8' }, frame: '#6b4a7a', mull: 2, transom: true, door: { style: 'noren', col: '#6b4a7a', cloth: '#6b4a7a', cols: 2, text: 'かすみ', nh: .46 } },
  wh1: { pat: 'panel', noWin: true, kick: { col: '#7d8f99', h: .08 }, sign: { bg: '#2f6a86', fg: '#ffffff', y: .06, h: .14, fs: .074, frame: '#ffffff' }, frame: '#7d8f99', door: { style: 'shutter', wFrac: .42, top: .44, col: '#c2d0d6', glow: 'cool' } },
  wh2: { pat: 'corrugate', noWin: true, kick: { col: '#8a4f44', h: .10 }, sign: { bg: '#565f66', fg: '#f2f4f5', y: .07, h: .13, fs: .072, x0: .08, x1: .92, frame: '#d9d2c4' }, frame: '#4c555c', door: { style: 'shutter', wFrac: .38, top: .46, col: '#8f979c', glow: 'amber' } },
  wh3: { pat: 'boardV', noWin: true, kick: { col: '#8a6a46', h: .10 }, sign: { bg: '#2f6a86', fg: '#fff8ea', y: .055, h: .15, fs: .076, x0: .07, x1: .93, frame: '#e8e2d2' }, frame: '#8a6a46', door: { style: 'shutter', wFrac: .56, top: .40, col: '#c9b48e', glow: 'warm' } }
};
V7_FAC.shopL.pat = 'boardV';
const SHOP_FACADE = {};
for (const k in V7_FAC) SHOP_FACADE[k] = (g, W, H, o, night) => v7Facade(g, W, H, o, night, V7_FAC[k]);

/* ---------- 纸灯笼 / 暖帘（立体件） ---------- */
function v7Lantern(g, x, y, z, col = '#ffe6b0', r = .06) {
  const m = V7K.ball(g, r, col, x, y, z, 1, 1.2, 1);
  m.material = new THREE.MeshStandardMaterial({ color: col, emissive: '#ffb85a', emissiveIntensity: .5, roughness: .55 });
  cyl(g, .012, .012, .055, '#2f2520', x, y - r * 1.45, z, 6);
  cyl(g, .028, .028, .02, '#2f2520', x, y + r * 1.25, z, 8);
  return m;
}
function v7Noren(g, x, topY, z, w, h, n, col) {
  const grp = new THREE.Group(); grp.position.set(x, topY, z); g.add(grp);
  const gap = .012, sw = (w - gap * (n + 1)) / n;
  for (let i = 0; i < n; i++) {
    const b = box(grp, sw, h * (1 - (i % 2) * .05), .007, col, -w / 2 + gap + i * (sw + gap) + sw / 2, -h / 2, 0);
    b.castShadow = false;
  }
  box(grp, w + .04, .016, .022, '#3a2f26', 0, .006, 0);
  return grp;
}

/* ---------- V7 立体轮廓：15 家店门外 ---------- */
const V7_SHAPE = (() => {
  const o = () => SHOP_SHAPE.o;
  return {
    shopA(g) { const q = o(), zf = q.d / 2; awning(g, q, '#3f7a4b', '#f4edd9');
      box(g, q.w * .86, .03, .05, '#8a6a44', 0, q.h * .69, zf + .02);
      const t = new THREE.Group(); t.position.set(-q.w * .20, 0, zf + .20); g.add(t);
      box(t, .54, .10, .20, '#b08a5c', 0, .05, 0); box(t, .56, .02, .22, '#c9a06a', 0, .11, 0);
      const cols = ['#cb5140', '#e6a23c', '#5f8f4c'];
      for (let c = 0; c < 3; c++) { box(t, .15, .055, .16, '#8a6a44', -.17 + c * .17, .145, 0); for (let k = 0; k < 3; k++) V7K.ball(t, .028, cols[c], -.21 + c * .17 + k * .05, .185, .02 * (k - 1)); }
      box(g, .20, .12, .16, '#b08a5c', q.w * .085, .06, zf + .18); box(g, .17, .10, .14, '#a07c52', q.w * .085, .17, zf + .18);
      aframeSign(g, -q.w * .40, zf + .40, 'トマト', '#2f3a33', '#f4efd8'); pottedPlant(g, q.w * .45, zf + .42, .55);
    },
    shopB(g) { const q = o(), zf = q.d / 2; awning(g, q, '#b9655e', '#fdf1e3');
      for (let i = 0; i < 7; i++) V7K.ball(g, .028, '#b9655e', -q.w * .37 + i * (q.w * .74 / 6), q.h * .70 - .082, zf + .235, 1, .9, .6);
      box(g, .30, .16, .26, '#fdf1e6', 0, q.h + .08, -.02);
      const c = new THREE.Mesh(new THREE.ConeGeometry(.24, .16, 4), mat('#b9655e')); c.position.set(0, q.h + .24, -.02); c.rotation.y = Math.PI / 4; c.castShadow = true; g.add(c);
      box(g, .08, .20, .08, '#8a4b40', .36, q.h + .12, -.10); box(g, .10, .03, .10, '#6b3a32', .36, q.h + .235, -.10);
      box(g, .22, .12, .16, '#c9a15a', q.w * .06, .06, zf + .16); for (let i = 0; i < 4; i++) V7K.ball(g, .03, '#e0b06e', q.w * .06 - .06 + i * .04, .145, zf + .16, .7, 1.7, .7);
      aframeSign(g, -q.w * .34, zf + .38, '焼きたて', '#fdf1e3', '#8a4b40');
    },
    shopC(g) { const q = o(), zf = q.d / 2;
      const sl = box(g, q.w * .92, .03, .42, '#6f5a34', 0, q.h * .90, zf + .16); sl.rotation.x = -.24;
      for (const s of [-1, 1]) { const br = box(g, .04, .04, .34, '#5d4a32', s * q.w * .40, q.h * .84, zf + .16); br.rotation.x = .5; }
      const cart = new THREE.Group(); cart.position.set(-q.w * .30, 0, zf + .24); g.add(cart);
      box(cart, .34, .03, .15, '#7a5a40', 0, .22, 0); box(cart, .34, .03, .15, '#7a5a40', 0, .10, 0);
      for (const sx of [-.15, .15]) for (const sz of [-.055, .055]) cyl(cart, .012, .012, .22, '#5d4532', sx, .11, sz, 6);
      const cols = ['#b23b3b', '#3b6ab2', '#3b8a62', '#d19a3b', '#8452a3', '#c96a3b', '#2f7f8f', '#e0d6b8'];
      for (let i = 0; i < 8; i++) box(cart, .03, .11, .115, cols[i], -.13 + i * .038, .29, 0);
      const vs = textPanel('珈琲', .11, .30, { bg: '#3d3226', fg: '#f3e3b8', border: '#8a6a44', fs: .45 }); vs.position.set(q.w * .455, q.h * .52, zf + .09); g.add(vs);
      box(g, .018, .18, .02, '#3d3226', q.w * .455, q.h * .60, zf + .04);
      for (let i = 0; i < 4; i++) box(g, .016, .30, .016, '#6f5a34', -q.w * .26 + i * .10, q.h * .35, zf + .035);
      box(g, .36, .016, .016, '#6f5a34', -q.w * .11, q.h * .35, zf + .048);
      pottedPlant(g, q.w * .42, zf + .42, .5);
    },
    shopD(g) { const q = o(), zf = q.d / 2; awning(g, q, '#277571', '#f6f1e2');
      const px = q.w * .36, py = q.h * .67, pz = zf + .012;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.085, .016, 8, 24), mat('#277571')); ring.position.set(px, py, pz); ring.castShadow = true; g.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(.078, 24), mat('#bfe6ef', { rough: .2 })); disc.position.set(px, py, pz + .004); g.add(disc);
      for (let i = 0; i < 3; i++) box(g, .17, .012, .012, '#277571', px, py - .05 + i * .05, pz + .012);
      aframeSign(g, -q.w * .32, zf + .38, 'モーニング', '#f3ecda', '#277571');
      pottedPlant(g, -q.w * .44, zf + .14, .7); pottedPlant(g, q.w * .44, zf + .34, .55);
    },
    shopE(g) { const q = o(), zf = q.d / 2; awning(g, q, '#2f4a73', '#f3eee0');
      for (const s of [-1, 1]) v7Lantern(g, s * q.w * .41, .445, zf + .11, '#e0553f', .06);
      const fr = new THREE.Group(); fr.position.set(q.w * .36, 0, zf + .24); g.add(fr);
      box(fr, .26, .26, .16, '#eef2f2', 0, .13, 0); box(fr, .235, .17, .012, '#bfe2ec', 0, .15, .085);
      for (let i = 0; i < 4; i++) { cyl(fr, .022, .022, .085, '#f6f6f2', -.075 + i * .05, .115, .075, 8); V7K.ball(fr, .012, '#e06555', -.075 + i * .05, .165, .075); }
      box(fr, .27, .02, .17, '#d9e2e2', 0, .268, 0);
      box(g, q.gate + .10, .022, .035, '#3a2a22', 0, .445, zf + .055);
      aframeSign(g, -q.w * .36, zf + .38, '定食', '#f5e7cc', '#a13d2e');
    },
    shopF(g) { const q = o(), zf = q.d / 2;
      const sl = box(g, q.w * .94, .03, .40, '#7a6038', 0, q.h * .86, zf + .14); sl.rotation.x = -.26;
      for (const s of [-1, 1]) { const br = box(g, .035, .035, .32, '#5d4a2c', s * q.w * .42, q.h * .80, zf + .14); br.rotation.x = .48; }
      for (const [x, z] of [[-q.w * .34, zf + .20], [-q.w * .16, zf + .26]]) { cyl(g, .09, .085, .19, '#8a6744', x, .095, z, 12); cyl(g, .094, .094, .015, '#5c5c5c', x, .145, z, 12); cyl(g, .094, .094, .015, '#5c5c5c', x, .05, z, 12); V7K.ball(g, .06, '#c9a36a', x, .19, z, 1, .45, 1); }
      cyl(g, .075, .09, .16, '#b89a6a', q.w * .06, .08, zf + .30, 10); V7K.torus(g, .078, .016, '#a3845a', q.w * .06, .16, zf + .30);
      const rx = -q.w * .19, rz = zf + .405;
      for (const s of [-1, 1]) cyl(g, .015, .015, .52, '#8a7a4a', rx + s * .24, .26, rz, 6);
      for (let i = 0; i < 3; i++) { const p = cyl(g, .009, .009, .52, '#9c8a5a', rx, .44 + i * .05, rz, 5); p.rotation.z = Math.PI / 2; }
      for (let i = 0; i < 4; i++) V7K.fish(g, rx - .15 + i * .10, .355 + (i % 2) * .05, rz, .10, '#c9a36a');
      const bd = textPanel('干物', .24, .14, { bg: '#d9b98a', fg: '#3a2c1e', border: '#7a6038', fs: .55 }); bd.position.set(-q.w * .42, q.h * .58, zf + .06); g.add(bd);
    },
    shopG(g) { const q = o(), zf = q.d / 2; awning(g, q, '#4c6a70', '#f2ead8');
      const lb = textPanel('COFFEE', .30, .13, { bg: '#2f4148', fg: '#ffe9b8', border: '#1f2c31', fs: .5 }); lb.position.set(-q.w * .40, .30, zf + .10); g.add(lb);
      box(g, .33, .03, .05, '#253238', -q.w * .40, .225, zf + .085); box(g, .03, .22, .03, '#253238', -q.w * .46, .11, zf + .085); box(g, .03, .22, .03, '#253238', -q.w * .34, .11, zf + .085);
      const mb = textPanel('サンド', .18, .24, { bg: '#f2ead8', fg: '#3a4a50', border: '#4c6a70', fs: .36 }); mb.position.set(q.w * .07, .32, zf + .26); mb.rotation.x = -.12; g.add(mb);
      box(g, .20, .02, .10, '#4c6a70', q.w * .07, .20, zf + .24); pottedPlant(g, q.w * .45, zf + .42, .5);
    },
    shopH(g) { const q = o(), zf = q.d / 2;
      v7Noren(g, 0, .445, zf + .065, q.gate + .02, .17, 3, '#3b4e7a');
      const qd = textPanel('ふみや', .34, .10, { bg: '#3b4e7a', fg: '#f6f1e0', border: '#26345a', fs: .55 }); qd.position.set(0, q.h * .70, zf + .06); g.add(qd);
      const rk = new THREE.Group(); rk.position.set(-q.w * .34, 0, zf + .24); g.add(rk);
      cyl(rk, .08, .10, .02, '#3b4e7a', 0, .02, 0, 12); cyl(rk, .012, .012, .46, '#6b7075', 0, .25, 0, 6);
      for (let i = 0; i < 3; i++) {
        const t = new THREE.Mesh(new THREE.TorusGeometry(.085, .008, 6, 18), mat('#b9c2c6')); t.position.y = .20 + i * .12; t.rotation.x = Math.PI / 2; rk.add(t);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + i * .4; const cd = box(rk, .055, .075, .006, ['#f4e6d0', '#f6c1cf', '#cfe3f0', '#e8e0b0'][k], Math.cos(a) * .085, .20 + i * .12, Math.sin(a) * .085); cd.rotation.y = -a + Math.PI / 2; }
      }
      box(g, .20, .10, .14, '#e8dcc4', q.w * .055, .05, zf + .18);
    },
    shopI(g) { const q = o(), zf = q.d / 2;
      const e1 = box(g, q.w + .22, .03, .40, '#3a2a22', 0, q.h, zf + .15); e1.rotation.x = -.30;
      const e2 = box(g, q.w + .06, .02, .30, '#4a3328', 0, q.h + .035, zf + .14); e2.rotation.x = -.30;
      for (const s of [-1, 1]) v7Lantern(g, s * q.w * .38, q.h * .60, zf + .12, '#d8482e', .06);
      v7Noren(g, 0, .445, zf + .06, q.gate + .02, .18, 4, '#231f1c');
      aframeSign(g, -q.w * .32, zf + .36, '醤油・塩', '#f7ecd6', '#3a2a22');
    },
    shopJ(g) { const q = o(), zf = q.d / 2; awning(g, q, '#4f7a52', '#f7f0dc');
      for (let i = 0; i < 4; i++) box(g, .02, .34, .03, '#6b5236', -q.w * .45 + i * .055, q.h * .42, zf + .02);
      v7Lantern(g, q.w * .13, q.h * .62, zf + .16, '#ffe9b8', .075); box(g, .012, .12, .012, '#3a2a20', q.w * .13, q.h * .62 + .12, zf + .16);
      const s = textPanel('和菓子', .18, .26, { bg: '#f7f0dc', fg: '#3f5f40', border: '#6b5236', fs: .4 }); s.position.set(-q.w * .36, .16, zf + .30); s.rotation.x = -.14; g.add(s);
      box(g, .20, .02, .10, '#6b5236', -q.w * .36, .05, zf + .28);
    },
    shopK(g) { const q = o(), zf = q.d / 2; awning(g, q, '#2f6a86', '#f2f7f8');
      for (const [x, y, w] of [[q.w * .025, .05, .17], [q.w * .025, .16, .16], [q.w * .137, .05, .15]]) { box(g, w, .10, .13, '#eef2f2', x, y, zf + .20); box(g, w + .01, .015, .135, '#d9e2e2', x, y + .05, zf + .20); }
      aframeSign(g, -q.w * .34, zf + .38, '朝獲れ', '#2f3a3f', '#e9f2f4');
      box(g, .34, .11, .20, '#d6e2e6', -q.w * .16, .055, zf + .20); box(g, .32, .02, .18, '#eef7fa', -q.w * .16, .115, zf + .20);
      for (let i = 0; i < 3; i++) V7K.fish(g, -q.w * .16 - .10 + i * .10, .15, zf + .20, .14, ['#7d97a8', '#c98d6b', '#b0504a'][i], 0, 1);
    },
    shopL(g) { const q = o(), zf = q.d / 2;
      v7Noren(g, 0, .445, zf + .065, q.gate + .02, .17, 2, '#6b4a7a');
      const sl = box(g, q.w * .86, .025, .34, '#6b4a7a', 0, .57, zf + .16); sl.rotation.x = -.24;
      for (const s of [-1, 1]) { const br = box(g, .03, .03, .28, '#553a63', s * q.w * .38, .535, zf + .16); br.rotation.x = .46; }
      v7Lantern(g, q.w * .18, .443, zf + .18, '#ffe9c8', .07);
      const s = textPanel('あんみつ', .17, .25, { bg: '#f6ead6', fg: '#5a3c68', border: '#6b4a7a', fs: .34 }); s.position.set(-q.w * .36, .17, zf + .30); s.rotation.x = -.14; g.add(s);
      box(g, .19, .02, .10, '#6b4a7a', -q.w * .36, .05, zf + .28);
      for (let i = 0; i < 3; i++) box(g, .02, .30, .03, '#6b4a7a', q.w * .14 + i * .038, q.h * .46, zf + .03);
    }
  };
})();
/* ---------- 三座仓库的门外立体件 ---------- */
const V7_WH_EXT = {
  wh1(g, o) { const zf = o.d / 2, W = o.w;
    for (const s of [-1, 1]) { box(g, .22, .26, .12, '#c9d2d6', s * (W / 2 + .048), .30, 0); for (let i = 0; i < 5; i++) box(g, .20, .012, .012, '#8a959b', s * (W / 2 + .048), .21 + i * .045, .062); }
    box(g, .46, .035, .30, '#b08a5c', -W * .30, .02, zf + .20); box(g, .40, .03, .24, '#a07c52', -W * .30, .055, zf + .20);
    const sg = textPanel('汐見漁協', .36, .12, { bg: '#2f6a86', fg: '#ffffff', border: '#1f4a60', fs: .5 }); sg.position.set(W * .30, o.h * .56, zf + .003); g.add(sg);
    box(g, .16, .14, .16, '#c9d2d6', -W * .26, o.h + .19, -.2);
    const c = new THREE.Mesh(new THREE.ConeGeometry(.13, .08, 8), mat('#9fb0b8')); c.position.set(-W * .26, o.h + .30, -.2); c.castShadow = true; g.add(c);
  },
  wh2(g, o) { const zf = o.d / 2, W = o.w;
    box(g, .42, .29, .34, '#7a5a48', W * .31, .145, zf + .22); for (let i = 0; i < 7; i++) box(g, .012, .24, .30, '#6b4c3c', W * .31 - .17 + i * .056, .15, zf + .25);
    for (const x of [-W * .34, -W * .28]) { cyl(g, .025, .025, .20, '#d9a63a', x, .10, zf + .20, 8); V7K.torus(g, .028, .008, '#3a3a36', x, .14, zf + .20); }
    const sg = textPanel('埠頭 2 号', .30, .11, { bg: '#5d666d', fg: '#f2f4f5', border: '#3a4248', fs: .46 }); sg.position.set(-W * .30, o.h * .56, zf + .003); g.add(sg);
    box(g, .50, .13, .20, '#7c8489', 0, o.h + .185, 0); box(g, .50, .02, .26, '#8f979c', 0, o.h + .26, 0);
  },
  wh3(g, o) { const zf = o.d / 2, W = o.w;
    const e = box(g, W * .92, .04, .46, '#8a6a46', 0, o.h * .72, zf + .20); e.rotation.x = -.22;
    for (const s of [-1, 1]) cyl(g, .022, .022, o.h * .76, '#7a5a3a', s * W * .42, o.h * .38, zf + .36, 8);
    box(g, .22, .12, .16, '#c9a36a', -W * .36, .06, zf + .22); V7K.ball(g, .05, '#e8c97a', -W * .36, .14, zf + .22, 2, .6, 1.4);
    for (const x of [-W * .26, W * .24]) cyl(g, .10, .085, .10, '#c9a66b', x, .05, zf + .11, 12);
    const sg = textPanel('しおさい市場', .44, .14, { bg: '#2f6a86', fg: '#fff8ea', border: '#e8e2d2', fs: .5 }); sg.position.set(0, o.h + .20, zf + .06); g.add(sg);
    box(g,.47,.16,.036,'#5d4a34',0,o.h+.20,zf+.039);
    for(const side of [-1,1])box(g,.023,.48,.032,'#5d4a34',side*.19,o.h-.082,zf+.038);
    box(g, .48, .02, .03, '#5d4a34', 0, o.h + .20 + .085, zf + .05);
  }
};


/* ---------- wh1 / wh2 卷帘内景（不可进，半开卷帘后可见；wh3 室内由 room_content.js 共用） ---------- */
const V7_WH_INT = {
  wh1(g, o) {
    const { iw, id, ih } = iRoom(g, o, '#bfd2dd', '#d3e2ea', '#e6eef3');
    const pl = g.children[g.children.length - 1]; pl.color.set('#bfe8ff'); pl.intensity = 3.4; pl.distance = 3.4;
    const back = -o.d / 2 + .10;
    for (let i = 0; i < 3; i++) { const x = -.56 + i * .34; box(g, .30, .40, .16, '#aab6bb', x, .21, back + .06); box(g, .28, .38, .012, '#c3ced3', x, .21, back + .145); box(g, .012, .14, .02, '#6b757b', x + .10, .24, back + .155); box(g, .24, .015, .02, '#e9f1f4', x, .405, back + .13); }
    for (let k = 0; k < 3; k++) { const y = .055 + k * .082; box(g, .24, .074, .26, '#3b7fa8', .43, y, back + .42); box(g, .235, .012, .25, '#5b9cc2', .43, y + .038, back + .42); box(g, .22, .015, .22, '#e6f3f8', .43, y + .04, back + .42); }
    for (let i = 0; i < 4; i++) box(g, .34, .015, .035, '#b08a5c', -.44, .04, back + .42 + i * .07);
    box(g, .03, .03, .30, '#9b7a52', -.58, .02, back + .52); box(g, .03, .03, .30, '#9b7a52', -.30, .02, back + .52);
    for (const x of [-.16, .16]) box(g, .022, .008, 1.20, '#8fa0a8', x, .035, .02);
    const fogM = new THREE.MeshBasicMaterial({ color: '#e8f6ff', transparent: true, opacity: .10, depthWrite: false });
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .34), fogM); f1.position.set(0, .26, .24); g.add(f1);
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .10), fogM); f2.rotation.x = -Math.PI / 2; f2.position.set(0, .12, .30); g.add(f2);
    box(g, .90, .02, .02, '#8fa0a8', -.05, .50, .05);
    for (let i = 0; i < 4; i++) { box(g, .012, .08, .012, '#c9d2d6', -.35 + i * .2, .45, .05); V7K.torus(g, .03, .008, '#c9d2d6', -.35 + i * .2, .40, .05, 0, Math.PI / 2); }
  },
  wh2(g, o) {
    iRoom(g, o, '#bdb8ac', '#c9c8c0', '#e6e4dc');
    const pl = g.children[g.children.length - 1]; pl.color.set('#ffd9a0'); pl.intensity = 2.8; pl.distance = 3.4;
    const back = -o.d / 2 + .10;
    for (const x of [-.78, .10]) { box(g, .028, .46, .05, '#3f5a6a', x, .23, back + .10); for (const y of [.17, .34]) box(g, .88, .028, .04, '#e08a3a', -.34, y, back + .10); }
    for (const [x, y] of [[-.62, .25], [-.40, .25], [-.18, .25], [0, .25], [-.54, .42], [-.30, .42], [-.06, .42]]) { box(g, .16, .13, .13, '#b08a5c', x, y, back + .11); box(g, .026, .132, .132, '#e6d8b8', x, y, back + .11); }
    for (let i = 0; i < 3; i++) { cyl(g, .05, .05, .13, '#356a8a', .30 + i * .13, .065, back + .34, 12); cyl(g, .052, .052, .012, '#2b5570', .30 + i * .13, .13, back + .34, 12); }
    const fk = new THREE.Group(); fk.position.set(.42, 0, back + .52); g.add(fk);
    box(fk, .26, .09, .15, '#d9a63a', 0, .10, 0); box(fk, .12, .05, .13, '#4a4f55', -.05, .165, 0);
    box(fk, .02, .30, .03, '#4a4f55', .14, .16, .04); box(fk, .02, .30, .03, '#4a4f55', .14, .16, -.04);
    box(fk, .16, .018, .03, '#6b7075', .22, .045, .05); box(fk, .16, .018, .03, '#6b7075', .22, .045, -.05);
    box(fk, .012, .012, .16, '#4a4f55', .14, .31, 0); box(fk, .16, .012, .14, '#4a4f55', .06, .31, 0);
    for (const [sx, sz] of [[-.07, .065], [.07, .065], [-.07, -.065], [.07, -.065]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .032, 10), mat('#2f3033')); w.rotation.x = Math.PI / 2; w.position.set(sx, .045, sz); fk.add(w); }
    for (let k = 0; k < 2; k++) { const y = .04 + k * .08; for (let i = 0; i < 4; i++) box(g, .34, .015, .04, '#b08a5c', -.38, y, back + .46 + i * .065); box(g, .03, .03, .28, '#9b7a52', -.53, y - .02, back + .56); box(g, .03, .03, .28, '#9b7a52', -.23, y - .02, back + .56); }
    box(g, .22, .14, .18, '#b08a5c', .05, .07, back + .36); box(g, .03, .142, .182, '#e6d8b8', .05, .07, back + .36);
  }
};


if (typeof window !== 'undefined') window.__v7 = { fac: V7_FAC, shapes: Object.keys(V7_SHAPE), whExt: Object.keys(V7_WH_EXT), whInt: Object.keys(V7_WH_INT) };
