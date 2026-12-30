/* =========================================================================
   minigames.js — 《汐见町 · 夏日相册》剧情小游戏模块（P4）
   MG1 取景快门 / MG2 站前通线索采买 / MG3 港口直卖所配单 / MG4 夏日祭捞水球
   统一接口：runMinigame(id, opts) -> Promise<{rank:'S'|'A'|'B', done:true, skipped:boolean, data:object}>
   约束：零音频、无 Game Over 堵门、常驻「请澪帮忙 / 跳过」、键鼠与触屏均可完成、遵守 reduced-motion。
   ========================================================================= */
(() => {
  if (window.runMinigame) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = null; // current session cleanup handle

  const CSS = `
  #mgLayer{position:fixed;inset:0;z-index:30;font-family:"Microsoft YaHei","PingFang SC",system-ui,sans-serif;color:#173b4a;user-select:none;-webkit-user-select:none;touch-action:pan-y}
  #mgLayer button.mg-exit{position:fixed;top:max(8px,env(safe-area-inset-top));right:12px;z-index:55;background:#173e49;color:white;border:1px solid #ffffff75;padding:10px 16px;border-radius:24px;pointer-events:auto;touch-action:manipulation}
  #mgLayer .mg-card{touch-action:pan-y;overscroll-behavior:contain}
  @media(max-width:980px){#mgLayer .mg-card{max-height:calc(100dvh - 72px)!important;top:54px!important;transform:translateX(-50%)!important}}
  #mgLayer .mg-dim{position:absolute;inset:0;background:rgba(8,30,44,.34);backdrop-filter:blur(2px)}
  #mgLayer .mg-dim.mg-clear{background:rgba(8,30,44,0);backdrop-filter:none}
  #mgLayer .mg-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,94vw);max-height:92dvh;overflow:auto;background:linear-gradient(180deg,#fffaf0,#f7eedb);border-radius:20px;box-shadow:0 24px 64px rgba(4,20,32,.45),0 0 0 1px #ffffffaa inset;padding:20px 24px 20px}
  #mgLayer .mg-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px}
  #mgLayer .mg-kicker{font-size:11px;font-weight:800;letter-spacing:.14em;color:#c85a3e}
  #mgLayer .mg-title{font-size:22px;font-weight:900;margin:2px 0 4px;color:#123b4b}
  #mgLayer .mg-rule{font-size:13px;line-height:1.6;color:#48616b;margin:0;max-width:520px}
  #mgLayer .mg-acts{display:flex;gap:8px;flex-wrap:wrap}
  #mgLayer button{font-family:inherit;cursor:pointer;border-radius:999px;font-size:13px;font-weight:700;padding:8px 14px;border:1px solid #d7c6a6;background:#fffdf7;color:#1d4654;transition:transform .12s,background .15s}
  #mgLayer button:hover{background:#fff3d6}
  #mgLayer button.mg-exit:hover{background:#265b6a}
  #mgLayer .mg-dim.mg-clear{touch-action:none}
  @media(max-width:600px){
   #mgLayer .mg-hud-pill{width:94vw;flex-wrap:wrap;justify-content:center;gap:6px}
   #mgLayer .mg-hud-pill span{font-size:11px}
  }
  #mgLayer button:active{transform:scale(.96)}
  #mgLayer .mg-btn-main{background:#d95b43;color:#fff;border-color:#c24c35;padding:11px 24px;font-size:15px;box-shadow:0 5px 0 #9e3c29}
  #mgLayer .mg-btn-main:hover{background:#e3684f}
  #mgLayer .mg-btn-ghost{background:#f3ead8;color:#5d4e3d}
  #mgLayer .mg-bar{height:8px;border-radius:99px;background:#e6dac2;overflow:hidden;margin:10px 0}
  #mgLayer .mg-bar>i{display:block;height:100%;background:linear-gradient(90deg,#38a3ad,#f0b44c,#d95b43);width:100%;transition:width .2s linear}
  #mgLayer .mg-status{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700;color:#2a5966;margin:8px 0;flex-wrap:wrap;gap:8px}
  #mgLayer .mg-mio{margin-top:12px;padding:10px 14px;border-radius:14px;background:#e9f4f3;border-left:4px solid #2e8b96;font-size:13.5px;line-height:1.55;color:#1c4953}
  #mgLayer .mg-grid4{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:12px}
  #mgLayer .mg-prod{background:#fffdf8;border:2px solid #e2d5bc;border-radius:16px;padding:12px;text-align:left;display:flex;gap:12px;align-items:center}
  #mgLayer .mg-prod svg{flex:0 0 62px;width:62px;height:62px}
  #mgLayer .mg-prod b{display:block;font-size:15px;margin-bottom:4px}
  #mgLayer .mg-prod small{font-size:11.5px;color:#6c7b80;line-height:1.45;display:block}
  #mgLayer .mg-prod.hit{border-color:#36a27b;background:#eafff5}
  #mgLayer .mg-prod.miss{border-color:#e07461;background:#fff1ed;animation:mgShake .32s}
  #mgLayer .mg-prod.hintglow{box-shadow:0 0 0 3px #f0b44c}
  @keyframes mgShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
  #mgLayer .mg-notes{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}
  #mgLayer .mg-note{background:#fff6d8;border:1.5px dashed #c8ad72;border-radius:12px;padding:10px;min-height:86px;cursor:pointer;position:relative}
  #mgLayer .mg-note.sel{outline:3px solid #2e8b96;background:#fff3bf}
  #mgLayer .mg-note.done{border-style:solid;border-color:#46a37d;background:#ecfff5}
  #mgLayer .mg-note .who{font-size:11px;font-weight:800;color:#9a6331}
  #mgLayer .mg-note p{font-size:12.5px;margin:5px 0 0;line-height:1.5;color:#334e57}
  #mgLayer .mg-note .got{position:absolute;right:8px;top:8px;font-size:11px;font-weight:800;color:#23805f}
  #mgLayer .mg-items{display:grid;grid-template-columns:repeat(5,1fr);gap:9px;margin-top:12px}
  #mgLayer .mg-fish{background:#fff;border:2px solid #dfd2ba;border-radius:14px;padding:9px 6px;text-align:center;cursor:pointer}
  #mgLayer .mg-fish.sel{border-color:#2e8b96;box-shadow:0 0 0 3px #2e8b9640}
  #mgLayer .mg-fish.used{opacity:.36;pointer-events:none}
  #mgLayer .mg-fish .em{font-size:28px;line-height:1.2}
  #mgLayer .mg-fish b{display:block;font-size:12px;margin-top:4px}
  #mgLayer .mg-fish small{font-size:10px;color:#6d7c82;display:block}
  #mgLayer .mg-flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .32s}
  #mgLayer .mg-flash.on{opacity:.92;transition:none}
  #mgLayer .mg-hud-pill{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#102f42e8;color:#fff6df;border-radius:999px;padding:10px 18px;font-size:13px;display:flex;gap:14px;align-items:center;z-index:32;box-shadow:0 8px 24px #0005}
  #mgLayer .mg-hud-pill button{background:#f0b44c;color:#163544;border-color:#f0b44c;font-weight:800}
  #mgLayer .mg-rank-stamp{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%) rotate(-10deg);font-size:72px;font-weight:900;color:#d95b43;border:6px solid #d95b43;border-radius:18px;padding:2px 24px;background:#fffaf0dd;z-index:35;pointer-events:none}
  @media(max-width:640px){
   #mgLayer .mg-grid4{grid-template-columns:1fr}
   #mgLayer .mg-notes{grid-template-columns:1fr}
   #mgLayer .mg-items{grid-template-columns:repeat(3,1fr)}
   #mgLayer .mg-title{font-size:19px}
  }
  #mgLayer button:disabled{cursor:default;transform:none}
  #mgLayer .mg-prod:disabled{opacity:.62}
  #mgLayer .mg-note{text-align:left;overflow-wrap:anywhere}
  #mgLayer .mg-strip{position:absolute;z-index:33;left:2vw;bottom:100px;display:flex;flex-direction:column;gap:6px}
  #mgLayer .mg-print{background:#fff8ea;box-shadow:0 3px 12px #08273555;border:2px solid transparent;border-radius:9px;padding:3px;font-size:11px}
  #mgLayer .mg-print img{display:block;width:clamp(72px,9vw,126px);height:clamp(36px,8vh,72px);object-fit:cover;border-radius:5px;margin-bottom:3px}
  #mgLayer .mg-print[aria-pressed=true]{background:#ffd680;border-color:#fff;outline:2px solid #b46b25}
  #mgLayer .mg-preview{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#112e3b;pointer-events:none}
  #mgLayer [hidden]{display:none!important}
  #mgLayer .mg-card{z-index:2}
  #mgLayer.pond{display:grid;grid-template-rows:auto minmax(0,1fr);justify-items:center;padding:12px;gap:10px;box-sizing:border-box}
  #mgLayer.pond .mg-card{position:relative;top:auto!important;left:auto;transform:none!important;max-height:43dvh!important;padding:10px 16px!important}
  #mgLayer.pond .mg-top{margin:0;gap:5px}
  #mgLayer.pond .mg-mio{margin:4px 0 0;padding:5px 9px}
  #mgLayer.pond .mg-basin{position:relative;width:100%;height:100%;container-type:size;display:grid;place-items:center}
  #mgLayer.pond .mg-basin canvas{width:min(700px,100cqw,152cqh)!important;height:auto!important}
  @media(max-width:980px){#mgLayer.pond{padding-top:54px}}
  @media(max-width:660px),(max-height:560px){
    #mgLayer .mg-strip{flex-direction:row;bottom:98px;left:50%;transform:translateX(-50%)}
    #mgLayer .mg-hud-pill{border-radius:16px;bottom:8px;padding:5px;gap:4px;justify-content:center}
    #mgLayer .mg-hud-pill button{padding:6px 9px!important;font-size:12px!important}
    #mgLayer .mg-kicker{display:none}
    #mgLayer .mg-rule{font-size:12px;line-height:1.35}
    #mgLayer .mg-top{gap:4px}
    #mgLayer.pond .mg-card{max-height:38dvh!important}
  }
  @media(max-height:510px) and (orientation:landscape){
    #mgLayer.pond{grid-template-columns:38% 1fr;grid-template-rows:100%;padding:50px 8px 6px}
    #mgLayer.pond .mg-card{width:100%!important;max-height:100%!important;box-sizing:border-box}
    #mgLayer .mg-strip{left:8px;bottom:8px;transform:none;flex-direction:column}
  }
  `;

  function shuffled(list) {
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }

  // Ignore suspended frames so switching tabs doesn't consume the countdown.
  function gameClock(){
    let last=performance.now(), seconds=0;
    return now=>{
      const dt=(now-last)/1000; last=now;
      if(!document.hidden && dt>0 && dt<1)seconds+=dt;
      return seconds;
    };
  }

  function injectStyle() {
    if (document.getElementById('mgStyle')) return;
    const st = document.createElement('style');
    st.id = 'mgStyle'; st.textContent = CSS;
    document.head.append(st);
  }

  function el(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt !== undefined) e.textContent = txt;
    return e;
  }
  const rankStampColor = { S: '#d95b43', A: '#2e8b96', B: '#9a7a3c' };

  function openShell(opts) {
    injectStyle();
    cleanup();
    const root = el('div'); root.id = 'mgLayer';
    const dim = el('div', 'mg-dim' + (opts.clearBg ? ' mg-clear' : ''));
    root.append(dim);
    root.addEventListener('click', e => e.stopPropagation());
    /* 仅拦截卡片/按钮上的 pointerdown 冒泡（防误触下方剧情）；画布与背景放行给 window 上的 MG1 拖拽、MG4 蓄力（含触屏） */
    root.addEventListener('pointerdown', e => { if (e.target && e.target.closest && e.target.closest('.mg-card,.mg-hud-pill,button')) e.stopPropagation(); });
    document.body.append(root);
    return root;
  }

  function makeCard(root, o) {
    const card = el('div', 'mg-card');
    const top = el('div', 'mg-top');
    const left = el('div');
    left.append(el('div', 'mg-kicker', o.kicker || '夏日相册 · 小插曲'));
    left.append(el('div', 'mg-title', o.title));
    left.append(el('p', 'mg-rule', o.rule || ''));
    const acts = el('div', 'mg-acts');
    top.append(left, acts);
    card.append(top);
    root.append(card);
    return { card, acts };
  }

  function helpButtons(acts, onHelp, onSkip) {
    const hb = el('button', 'mg-btn-ghost', '请澪帮忙');
    hb.type = 'button'; hb.title = '让澪搭把手（照常继续剧情，不扣好感）';
    hb.onclick = onHelp;
    const sb = el('button', 'mg-btn-ghost', '跳过（按普通档）');
    sb.type = 'button'; sb.title = '跳过小游戏，按普通完成继续剧情';
    sb.onclick = onSkip;
    acts.append(hb, sb);
    const exit=el('button','mg-exit','跳过并继续  ×');
    exit.type='button'; exit.title='按普通档完成本次小游戏（Esc）';
    exit.onclick=onSkip;
    acts.closest('#mgLayer').append(exit);
  }

  function showStamp(root, rank, cb) {
    const s = el('div', 'mg-rank-stamp', rank);
    s.style.color = rankStampColor[rank]; s.style.borderColor = rankStampColor[rank];
    root.append(s);
    setTimeout(() => { s.remove(); cb && cb(); }, RM ? 250 : 1050);
  }

  function cleanup() {
    if (cur) {
      try { cur.cleanup(); } catch (e) {}
      cur = null;
    }
    const old = document.getElementById('mgLayer');
    if (old) old.remove();
  }

  function downsizeDataUrl(dataUrl, maxW = 640, q = .72) {
    return new Promise(res => {
      if(!dataUrl){res('');return;}
      const img = new Image();
      const fallback=setTimeout(()=>res(''),2400);
      img.onload = () => {
        clearTimeout(fallback);
        try {
        const k = Math.min(1, maxW / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
        } catch (_) { res(''); }
      };
      img.onerror = () => { clearTimeout(fallback); res(''); };
      img.src = dataUrl;
    });
  }

  /* =====================================================================
     MG1 取景快门「把你也装进画面」
     opts: {title, rule, variant:'street'|'lighthouse'|'ferris', timeSec, landmarkLabel, landmarkWorld:()=>THREE.Vector3, idealMio:[u,v], idealMark:[u,v]}
     ===================================================================== */
  function runMG1(opts) {
    return new Promise(resolve => {
      const root = openShell({ clearBg: true });
      const timeLimit = opts.timeSec || 36;
      const maxShots = opts.attempts || 3;
      const idealM = opts.idealMio || [0.35, 0.56];
      const idealL = opts.idealMark || [0.69, 0.40];
      const shots = [];
      let automatic = false, used = 0, done = false, best = null, yawOff = 0, pitchOff = 0, helpUsed = false, skipped = false;
      let baseCam = opts.getBaseCam ? opts.getBaseCam() : null;
      if (!baseCam) baseCam = { pos: camera.position.clone(), tgt: target.clone() };

      const cv = document.createElement('canvas');
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:31';
      root.append(cv);
      const ctx = cv.getContext('2d');
      const flash = el('div', 'mg-flash'); root.append(flash);

      const card = el('div', 'mg-card');
      card.style.cssText = 'top:14px;transform:translateX(-50%);width:min(680px,92vw);padding:11px 18px;border-radius:16px;background:rgba(255,250,240,.92)';
      const top = el('div', 'mg-top'); top.style.marginBottom = '0';
      const lt = el('div');
      lt.append(el('div', 'mg-kicker', '取景快门'));
      const ttl = el('div', 'mg-title', opts.title || '把你也装进画面'); ttl.style.fontSize = '17px'; lt.append(ttl);
      const rl = el('p', 'mg-rule', opts.rule || '拖动画面（或方向键）转动取景角度，让两个浮动标记靠近金色圆环，按下快门！');
      rl.style.marginTop = '2px'; lt.append(rl);
      const acts = el('div', 'mg-acts');
      top.append(lt, acts); card.append(top); root.append(card);

      const bar = el('div', 'mg-bar'); bar.style.cssText = 'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);width:min(420px,80vw);z-index:31;background:#0d293bb8';
      const barI = el('i'); bar.append(barI); root.append(bar);
      const hud = el('div', 'mg-hud-pill');
      const stTxt = el('span', '', '机会 '+maxShots+'/'+maxShots);
      const shootBtn = el('button', '', '按下快门（空格）');
      shootBtn.style.padding = '9px 20px'; shootBtn.style.fontSize = '14px';
      const finishBtn = el('button', '', '就用这张');
      finishBtn.style.background = '#fffdf7';
      hud.append(stTxt, shootBtn, finishBtn); root.append(hud);

      const strip=el('div','mg-strip'), preview=el('img','mg-preview');
      preview.hidden=true; preview.alt='选片预览';
      root.append(preview,strip);
      let selected=null, reviewStart=null;
      function choose(photo){
        selected=photo;
        for(const item of shots)item.btn.ariaPressed=String(item===photo);
        preview.hidden=!photo.raw;
        if(photo.raw)preview.src=photo.raw;
        cv.hidden=!preview.hidden;
        stTxt.textContent='已选第 '+(shots.indexOf(photo)+1)+' 张 · '+photo.score+' 分';
        shootBtn.textContent='继续拍摄';
      }
      function resume(){
        preview.hidden=true;cv.hidden=false;shootBtn.textContent='按下快门（空格）';
        stTxt.textContent='已拍 '+used+'/'+maxShots+' · 点小图选片';
      }
      function applyFrameCam(yo, po) {
        if (opts.customCam) { opts.customCam(yo, po); return; }
        const hy = opts.headOffsetY !== undefined ? opts.headOffsetY : .275;
        const mHead = new THREE.Vector3(mio.position.x, mio.position.y + hy, mio.position.z);
        const off = baseCam.pos.clone().sub(baseCam.tgt);
        off.applyAxisAngle(new THREE.Vector3(0, 1, 0), yo);
        const r = off.length();
        off.y += Math.sin(po) * r * 1.4;
        off.setLength(r);
        camera.position.copy(mHead).add(off);
        camera.lookAt(mHead.x, mHead.y + .02, mHead.z);
      }

      function projectPt(v) {
        const p = v.clone().project(camera);
        return { x: (p.x * .5 + .5) * innerWidth, y: (-p.y * .5 + .5) * innerHeight, ok: p.z < 1 && p.z > -1 };
      }

      function scoreNow() {
        camera.updateMatrixWorld(true);
        const hy = opts.headOffsetY !== undefined ? opts.headOffsetY : .275;
        const mPos = new THREE.Vector3(mio.position.x, mio.position.y + hy, mio.position.z);
        const mp = projectPt(mPos);
        const lm = opts.landmarkWorld ? opts.landmarkWorld() : mPos.clone();
        const lp = projectPt(lm);
        const dm = Math.hypot(mp.x - innerWidth * idealM[0], mp.y - innerHeight * idealM[1]) / (innerWidth * .30);
        const dl = Math.hypot(lp.x - innerWidth * idealL[0], lp.y - innerHeight * idealL[1]) / (innerWidth * .32);
        let sc = Math.round(100 - Math.min(70, (dm * .55 + dl * .45) * 85));
        if (!lp.ok) sc = Math.min(sc, 40);
        return { sc: Math.max(5, Math.min(100, sc)), mx: mp.x, my: mp.y, lx: lp.x, ly: lp.y, lok: lp.ok };
      }

      function showHelp() {
        if (done) return;
        if(used>=maxShots){choose(best);return;}
        resume();
        helpUsed = true;
        let bestY = yawOff, bestP = pitchOff, bestSc = -1;
        for (let y = -.5; y <= .5; y += .025) {
          for (let p = -.22; p <= .22; p += .03) {
            applyFrameCam(y, p);
            const sc = scoreNow().sc;
            if (sc > bestSc) { bestSc = sc; bestY = y; bestP = p; }
          }
        }
        yawOff = bestY; pitchOff = bestP; applyFrameCam(yawOff, pitchOff);
        const hintEl = document.getElementById('hint');
        if (hintEl) hintEl.textContent = '澪：“看，把我和她分别放进那两个金圈里——这个角度正好！”';
        shoot();
      }
      helpButtons(acts, showHelp, () => {
        if (done) return;
        skipped = true; done = true;
        let raw='';
        try { applyFrameCam(0, 0); raw=takeCapture(); }
        catch(err){ console.warn('取景不可用，继续剧情',err); }
        const myClean = cur.cleanup;
        myClean(); cur = null;
        downsizeDataUrl(raw, 640, .72).then(src => resolve({ rank: 'B', done: true, skipped: true, data: { score: 55, src, skipped: true, shots: [] } }));
      });

      let drag = null;
      const onPD = e => { if (!preview.hidden || e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, y0: yawOff, p0: pitchOff }; };
      const onPM = e => {
        if (!drag) return;
        yawOff = Math.max(-.5, Math.min(.5, drag.y0 + (e.clientX - drag.x) * .0016));
        pitchOff = Math.max(-.24, Math.min(.24, drag.p0 - (e.clientY - drag.y) * .0012));
      };
      const onPU = () => { drag = null; };
      const cancelInput=()=>{onPU();keys.clear()};
      const keys = new Set();
      const onKD = e => {
        if (done) return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) e.stopPropagation();
        if (e.code === 'Space' && !e.repeat) { e.preventDefault(); shoot(); return; }
        keys.add(e.code);
      };
      const onKU = e => keys.delete(e.code);
      window.addEventListener('pointerdown', onPD);
      window.addEventListener('pointermove', onPM);
      window.addEventListener('pointerup', onPU);
      window.addEventListener('pointercancel', cancelInput);
      window.addEventListener('blur', cancelInput);
      window.addEventListener('keydown', onKD, true);
      window.addEventListener('keyup', onKU);

      function drawGuide(now) {
        if(cv.width!==innerWidth)cv.width=innerWidth;
        if(cv.height!==innerHeight)cv.height=innerHeight;
        ctx.clearRect(0, 0, cv.width, cv.height);
        const W = cv.width, H = cv.height;
        ctx.strokeStyle = 'rgba(255,248,222,.24)'; ctx.lineWidth = 1;
        for (const f of [1 / 3, 2 / 3]) {
          ctx.beginPath(); ctx.moveTo(W * f, H * .16); ctx.lineTo(W * f, H); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, H * f); ctx.lineTo(W, H * f); ctx.stroke();
        }
        const pulse = RM ? 0 : Math.sin(now / 320) * 3;
        ctx.lineWidth = 3;
        for (const [u, v, r, label] of [[idealM[0], idealM[1], 44, '澪的金色框'], [idealL[0], idealL[1], 38, opts.landmarkLabel || '地标金色框']]) {
          ctx.strokeStyle = '#f5c453'; ctx.fillStyle = 'rgba(245,196,83,.13)';
          ctx.beginPath(); ctx.arc(W * u, H * v, r + pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(12,35,48,.85)'; ctx.strokeText(label, W * u, H * v - r - 10);
          ctx.fillStyle = '#ffe39a'; ctx.fillText(label, W * u, H * v - r - 10);
        }
        const s = scoreNow();
        ctx.lineWidth = 2.5; ctx.strokeStyle = s.sc >= 85 ? '#52e0b0' : s.sc >= 65 ? '#7fd0ff' : '#ff9c7a';
        ctx.beginPath(); ctx.arc(s.mx, s.my, 22, 0, Math.PI * 2); ctx.stroke();
        // Keep the artwork clear. Only mark the four outer corners of the subject.
        ctx.save(); ctx.translate(s.lx, s.ly);
        for(const x of [-1,1])for(const y of [-1,1]){
          ctx.beginPath();ctx.moveTo(x*24,y*32);ctx.lineTo(x*32,y*32);ctx.lineTo(x*32,y*24);ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = 'rgba(12,40,56,.78)';
        const msg = `构图评分 ${s.sc} / 100　${s.sc >= 85 ? '严丝合缝！' : s.sc >= 65 ? '快对准金色框啦' : '再挪一挪取景框'}`;
        ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
        const scoreY=W<=660||H<=560?H-204:H-136;
        ctx.fillRect(W / 2 - 175, scoreY, 350, 32);
        ctx.fillStyle = '#fff5d6'; ctx.fillText(msg, W / 2, scoreY + 21);
      }

      function takeCapture() {
        try {
          renderer.render(scene, camera);
          return canvas.toDataURL('image/jpeg', .85);
        } catch(err) { console.warn('无法保存取景，继续剧情',err); return ''; }
      }

      function shoot() {
        if (done) return;
        if (used >= maxShots) return;
        if (!preview.hidden){resume();return;}
        used++;
        applyFrameCam(yawOff, pitchOff);
        const s = scoreNow();
        const raw = takeCapture();
        const rec = { score: s.sc, raw, yaw: yawOff, pitch: pitchOff };
        shots.push(rec);
        if (!best || rec.score > best.score) best = rec;
        if (!RM) { flash.classList.add('on'); setTimeout(() => flash.classList.remove('on'), 40); }
        rec.btn=el('button','mg-print');
        if(raw){const img=el('img');img.src=raw;img.alt='第 '+used+' 张';rec.btn.append(img);}
        rec.btn.append(el('span','',used+' · '+rec.score+'分'));
        rec.btn.onclick=()=>{if(!done)choose(rec)};
        strip.append(rec.btn);
        selected=best;
        for(const item of shots)item.btn.ariaPressed=String(item===best);
        resume();
        if (used>=maxShots){
          shootBtn.hidden=true;
          choose(best);
          rl.textContent='已选最高分。点缩略图换一张，倒计时结束时保存当前选择。';
        }
      }
      shootBtn.onclick = shoot;
      finishBtn.onclick = () => { if (used === 0) shoot(); finish(); };

      function finish() {
        if (done) return;
        done = true;
        const b = selected || best || { score: 68, raw: (applyFrameCam(0, 0), takeCapture()), yaw: 0, pitch: 0 };
        applyFrameCam(b.yaw || 0, b.pitch || 0);
        const rank = b.score >= 85 ? 'S' : b.score >= 65 ? 'A' : 'B';
        const myClean = cur.cleanup;
        showStamp(root, rank, async () => {
          myClean(); cur = null;
          const src = b.raw ? await downsizeDataUrl(b.raw, 640, .72) : '';
          resolve({ rank, done: true, skipped, data: { score: b.score, src, helpUsed, automatic, shots: shots.map(s => s.score) } });
        });
      }

      const elapsed = gameClock();
      let raf = 0;
      if(opts.setRings) window.addEventListener('resize',opts.setRings);
      cur = {
        cleanup: () => {
          if(opts.setRings) window.removeEventListener('resize',opts.setRings);
          if(opts.restoreLens) opts.restoreLens();
          cancelAnimationFrame(raf);
          window.removeEventListener('pointerdown', onPD);
          window.removeEventListener('pointermove', onPM);
          window.removeEventListener('pointerup', onPU);
          window.removeEventListener('pointercancel', cancelInput);
          window.removeEventListener('blur', cancelInput);
          window.removeEventListener('keydown', onKD, true);
          window.removeEventListener('keyup', onKU);
          const l = document.getElementById('mgLayer'); if (l) l.remove();
        }
      };

      function loop(now) {
        if (done) return;
        const dt = Math.min(.05, (now - (loop.l || now)) / 1000); loop.l = now;
        const sp = dt * .7;
        if (keys.has('ArrowLeft') || keys.has('KeyA')) yawOff = Math.max(-.5, yawOff - sp);
        if (keys.has('ArrowRight') || keys.has('KeyD')) yawOff = Math.min(.5, yawOff + sp);
        if (keys.has('ArrowUp') || keys.has('KeyW')) pitchOff = Math.min(.24, pitchOff + sp * .6);
        if (keys.has('ArrowDown') || keys.has('KeyS')) pitchOff = Math.max(-.24, Math.min(.24, pitchOff - sp * .6));
        applyFrameCam(yawOff, pitchOff);
        renderer.render(scene, camera);
        if(!cv.hidden)drawGuide(now);
        const t=elapsed(now);
        if(used>=maxShots && reviewStart===null)reviewStart=t;
        const left=Math.max(0,reviewStart===null?timeLimit-t:12-(t-reviewStart));
        if(reviewStart!==null)rl.textContent='点缩略图选片 · '+Math.ceil(left)+' 秒后保存当前选择';
        barI.style.width = (left / (reviewStart===null?timeLimit:12) * 100).toFixed(1) + '%';
        if (left <= 0) { if (!best) {automatic=true;shoot()} finish(); return; }
        raf = requestAnimationFrame(loop);
      }
      applyFrameCam(0, 0);
      raf = requestAnimationFrame(loop);
    });
  }

  /* =====================================================================
     MG2 站前通线索采买（每店一道线索四选一，可多次调用累计）
     opts: {shop:'shopH'|'shopB'|'shopJ', index, total}
     ===================================================================== */
  const SVG_ICON = {
    corner: `<svg viewBox="0 0 64 64"><rect x="6" y="6" width="52" height="52" rx="8" fill="#f7ead2"/><path d="M14 22a8 8 0 0 1 8-8h8l-16 16zM50 22a8 8 0 0 0-8-8h-8l16 16zM14 42a8 8 0 0 0 8 8h8l-16-16zM50 42a8 8 0 0 1-8 8h-8l16-16z" fill="#d95b43"/></svg>`,
    tape: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#63b3a4"/><circle cx="32" cy="32" r="11" fill="#fff8ea"/><path d="M48 38h12v10H46z" fill="#63b3a4"/></svg>`,
    folder: `<svg viewBox="0 0 64 64"><path d="M8 18h20l5 6h23v28H8z" fill="#7db6d8"/><rect x="16" y="28" width="28" height="18" fill="#fff" transform="rotate(-8 30 37)"/></svg>`,
    env: `<svg viewBox="0 0 64 64"><rect x="10" y="18" width="44" height="30" rx="4" fill="#f2e2c4"/><path d="M10 20l22 16 22-16" stroke="#c39a62" stroke-width="3" fill="none"/></svg>`,
    bread: `<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="22" fill="#c97b36"/><ellipse cx="26" cy="28" rx="10" ry="7" fill="#e8a65a"/><path d="M22 26l8 8M34 23l8 8" stroke="#fbe0b5" stroke-width="3" stroke-linecap="round"/></svg>`,
    croissant: `<svg viewBox="0 0 64 64"><path d="M12 38c4-18 36-18 40 0-8 10-32 10-40 0z" fill="#e5a44c"/><path d="M22 26l-4 18M32 22v24M42 26l4 18" stroke="#b9742c" stroke-width="2.5"/></svg>`,
    toast: `<svg viewBox="0 0 64 64"><rect x="14" y="14" width="36" height="38" rx="10" fill="#e7b567"/><rect x="20" y="24" width="24" height="22" rx="6" fill="#d94b3d"/></svg>`,
    cookie: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="21" fill="#e3b86d"/><circle cx="24" cy="26" r="3" fill="#5a3825"/><circle cx="38" cy="29" r="3" fill="#5a3825"/><circle cx="30" cy="40" r="3" fill="#5a3825"/></svg>`,
    mochi: `<svg viewBox="0 0 64 64"><ellipse cx="24" cy="36" rx="15" ry="13" fill="#fffaf5" stroke="#e5d6c8"/><ellipse cx="41" cy="38" rx="14" ry="12" fill="#ffd9e2"/><path d="M20 23l-2-9M27 23l3-9" stroke="#fffaf5" stroke-width="5" stroke-linecap="round"/></svg>`,
    daifuku: `<svg viewBox="0 0 64 64"><circle cx="32" cy="35" r="19" fill="#fffaf4" stroke="#e5d6c8"/><circle cx="32" cy="33" r="7" fill="#d94b5b"/></svg>`,
    dorayaki: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="26" rx="23" ry="11" fill="#c88b48"/><rect x="11" y="25" width="42" height="9" fill="#7a4735"/><ellipse cx="32" cy="38" rx="23" ry="11" fill="#c88b48"/></svg>`,
    monaka: `<svg viewBox="0 0 64 64"><path d="M14 38l18-20 18 20z" fill="#dcb77a" stroke="#b48c50" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="34" r="5" fill="#7a4735"/></svg>`
  };
  const MG2_DATA = {
    shopH: {
      shopName: '文具と手紙 ふみや', clue: '「能把两张照片并排贴牢、又不会遮住边角的小方块」',
      items: [
        { id: 'ok', icon: 'corner', name: '相角贴（一盒）', sub: '透明小角贴，专门固定相册照片' },
        { id: 'tape', icon: 'tape', name: '宽纸胶带', sub: '贴纸箱很牢，但贴照片会留痕' },
        { id: 'folder', icon: 'folder', name: '透明文件袋', sub: '用来装没洗出来的底片袋' },
        { id: 'env', icon: 'env', name: '牛皮纸信封', sub: '寄信用的，边角封得很死' }
      ], hint: '澪凑过来看了一眼：「相角贴！小时候贴贴纸那种，四个角刚好卡住照片的～」'
    },
    shopB: {
      shopName: 'パン工房 しおさい', clue: '「烤得比太阳还焦一点的圆东西，明天路上吃」',
      items: [
        { id: 'ok', icon: 'bread', name: '焦香圆面包', sub: '外皮烤成深琥珀色，圆圆一颗' },
        { id: 'cro', icon: 'croissant', name: '月牙可颂', sub: '弯弯的像月亮，一点都不圆' },
        { id: 'toast', icon: 'toast', name: '草莓酱吐司', sub: '方方的切片，抹了红果酱' },
        { id: 'cookie', icon: 'cookie', name: '巧克力曲奇', sub: '扁扁的饼干，不是圆面包' }
      ], hint: '面包师笑着掀开烤盘布：「小姑娘说的准是那个焦皮圆餐包，刚出炉最后一炉！」'
    },
    shopJ: {
      shopName: '和菓子 つきの木', clue: '「白白胖胖、让人一眼想起兔子的那盘甜点（带给文具店婆婆）」',
      items: [
        { id: 'ok', icon: 'mochi', name: '兔耳大福', sub: '白胖外皮捏出两只长耳朵' },
        { id: 'dai', icon: 'daifuku', name: '草莓大福', sub: '圆滚滚，没有耳朵' },
        { id: 'dor', icon: 'dorayaki', name: '铜锣烧', sub: '两片圆饼夹着红豆沙' },
        { id: 'mon', icon: 'monaka', name: '最中', sub: '糯米壳做的四角小糕点' }
      ], hint: '澪指着橱窗里那对耳朵：「是它！婆婆属兔，每次都要逗她乐一乐。」'
    }
  };

  function runMG2(opts) {
    const d = MG2_DATA[opts.shop] || MG2_DATA.shopH;
    return new Promise(resolve => {
      const root = openShell({ clearBg: false });
      // 每场采买独立持有自己的遮罩，迟到的回调不可移除下一场。
      const session={cleanup:()=>root.remove()};
      cur=session;
      function settle(result){
        session.cleanup();
        if(cur===session)cur=null;
        resolve(result);
      }
      const { card, acts } = makeCard(root, {
        kicker: `拍照补给清单 ${opts.index ? `（第 ${opts.index} / ${opts.total || 3} 站）` : ''}`,
        title: `在「${d.shopName}」找这样东西`,
        rule: '读一读澪的线索备忘录，从柜台上 4 件商品里挑出对的那件。选错可以重选，不会卡关。'
      });
      const clue = el('div', 'mg-mio', '澪的备忘录：' + d.clue);
      clue.style.fontSize = '15px'; clue.style.fontWeight = '700';
      card.append(clue);
      const status = el('div', 'mg-status');
      status.style.marginTop = '12px';
      status.textContent = '柜台商品（点选一件）';
      card.append(status);
      const grid = el('div', 'mg-grid4');
      card.append(grid);
      const mioLine = el('div', 'mg-mio', '澪：「不用急，挑错大不了再问老板嘛。」');
      card.append(mioLine);

      let mistakes = 0, hints = 0, done = false;
      const order = shuffled(d.items);
      const btnMap = new Map();
      for (const it of order) {
        const b = el('button', 'mg-prod');
        b.type = 'button';
        b.innerHTML = SVG_ICON[it.icon] + `<div><b>${it.name}</b><small>${it.sub}</small></div>`;
        b.onclick = () => pick(it, b);
        grid.append(b); btnMap.set(it.id, b);
      }
      function pick(it, b) {
        if (done) return;
        if (it.id !== 'ok') {
          if (b.disabled) return;
          b.disabled=true; b.append(el('span','','已排除'));
          mistakes++;
          b.classList.remove('miss'); void b.offsetWidth; b.classList.add('miss');
          mioLine.textContent = mistakes === 1
            ? '澪笑着摆摆手：「不是这个啦，再看一眼线索里的形容词？」'
            : '老板隔着柜台提醒：「小伙子，是我说漏嘴了吗？再读一遍小姑娘写的词儿～」';
          if (mistakes >= 2) btnMap.get('ok').classList.add('hintglow');
          return;
        }
        done = true;
        b.classList.add('hit');
        mioLine.textContent = '澪：「对！就是这个！老板，帮我们包起来——」';
        const rank = (mistakes === 0 && hints === 0) ? 'S' : (mistakes <= 1 ? 'A' : 'B');
        setTimeout(() => {
          settle({ rank, done: true, skipped: false, data: { mistakes, hints, shop: opts.shop, clean: rank === 'S' } });
        }, RM ? 300 : 950);
      }
      helpButtons(acts, () => {
        if (done) return;
        hints++; btnMap.get('ok').classList.add('hintglow');
        mioLine.textContent = d.hint;
      }, () => {
        if (done) return;
        done = true;
        settle({ rank: 'B', done: true, skipped: true, data: { mistakes, hints, shop: opts.shop, clean: false, skipped: true } });
      });
    });
  }

  /* =====================================================================
     MG3 港口直卖所 · 配单（两轮 × 3 单卡牌配对，支持点击配单，零拖拽硬要求）
     ===================================================================== */
  const FISH_POOL = [
    { id: 'aji', em: '🐟', name: '竹荚鱼', tag: '刺少肉嫩·适合熬汤' },
    { id: 'tai', em: '🐠', name: '真鲷鱼', tag: '鱼身发亮·薄切刺身' },
    { id: 'ebi', em: '🦐', name: '小甜虾', tag: '小小只·炸天妇罗' },
    { id: 'ika', em: '🦑', name: '枪鱿鱼', tag: '白灼凉拌·弹牙' },
    { id: 'saba', em: '🐟', name: '青花鱼', tag: '油脂厚·盐烤最香' },
    { id: 'kai', em: '🦪', name: '扇贝柱', tag: '煮粥鲜甜·不加葱' },
    { id: 'hokki', em: '🐚', name: '北极贝', tag: '红边脆嫩·凉拌' },
    { id: 'konbu', em: '🥬', name: '昆布结', tag: '高汤底子·提鲜味' }
  ];
  const NOTES_POOL = [
    { note: '给奶奶熬汤喝，要刺少肉嫩的', want: 'aji', who: '东街 阿惠阿婆' },
    { note: '今晚请客做刺身，要切出来发亮的那一盘', want: 'tai', who: '民宿老板 健二' },
    { note: '小孙子点名要炸天妇罗，虾要小小的', want: 'ebi', who: '海边小餐馆 美咲' },
    { note: '晚上想喝碗热乎的鲜粥，放贝柱进去最甜', want: 'kai', who: '灯塔值班室 老林' },
    { note: '煮味噌高汤的底子，来一包鲜味足的', want: 'konbu', who: '食堂 みなと' },
    { note: '下酒菜想烤一条油汪汪的鱼，越香越好', want: 'saba', who: '钓鱼人 佐伯叔' }
  ];

  function runMG3(opts) {
    return new Promise(resolve => {
      const root = openShell({ clearBg: false });
      const { card, acts } = makeCard(root, {
        kicker: '港口直卖所帮忙',
        title: '替摊主阿叔配三张字条单',
        rule: '先点上方一张顾客字条（也可以先点鱼），再点下方货箱配对。配满 3 单自动交给阿叔过秤，共两轮。点错只会退回，不卡关。'
      });
      const status = el('div', 'mg-status');
      status.innerHTML = '<span id="mg3Round">第 1 / 2 轮</span><span id="mg3Stat">错配 0 次 · 剩余 95s</span>';
      card.append(status);
      const bar = el('div', 'mg-bar'); const barI = el('i'); bar.append(barI); card.append(bar);
      const notesBox = el('div', 'mg-notes'); card.append(notesBox);
      const itemsBox = el('div', 'mg-items'); card.append(itemsBox);
      const mioLine = el('div', 'mg-mio', '澪挽起袖子：「阿叔说配完单请我们喝冰汽水！先读字条再拿鱼～」');
      card.append(mioLine);

      let round = 0, misses = 0, helps = 0, done = false, selNote = null, selItem = null;
      let notes = [], items = [], locked = {};
      const timeTotal = 95;
      const elapsed = gameClock();

      function setupRound() {
        const slice = NOTES_POOL.slice(round * 3, round * 3 + 3);
        const correctIds = slice.map(n => n.want);
        const decoys = shuffled(FISH_POOL.filter(f => !correctIds.includes(f.id))).slice(0, 2);
        items = shuffled(FISH_POOL.filter(f => correctIds.includes(f.id)).concat(decoys));
        notes = slice; locked = {}; selNote = null; selItem = null;
        render();
      }

      function render() {
        notesBox.replaceChildren(); itemsBox.replaceChildren();
        card.querySelector('#mg3Round').textContent = `第 ${round + 1} / 2 轮 · 已配 ${round*3+Object.keys(locked).length}/6`;
        notes.forEach((n, i) => {
          const nd = el('button', 'mg-note' + (locked[n.want] ? ' done' : '') + (selNote === i ? ' sel' : ''));
          nd.append(el('div', 'who', n.who + (locked[n.want] ? '' : ' 的字条')));
          nd.append(el('p', '', '「' + n.note + '」'));
          if (locked[n.want]) {
            const f = FISH_POOL.find(x => x.id === locked[n.want]);
            nd.append(el('span', 'got', '✓ ' + f.name));
          }
          nd.disabled=!!locked[n.want]; nd.ariaPressed=String(selNote===i);
          nd.onclick = () => {
            if (locked[n.want]) return;
            selNote = selNote === i ? null : i;
            if (selNote !== null && selItem !== null) tryMatch(selNote, selItem);
            else render();
          };
          notesBox.append(nd);
        });
        for (const f of items) {
          const used = Object.values(locked).includes(f.id);
          const cd = el('button', 'mg-fish' + (used ? ' used' : '') + (selItem === f.id ? ' sel' : ''));
          cd.innerHTML = `<div class="em">${f.em}</div><b>${f.name}</b><small>${f.tag}</small>`;
          cd.disabled=used; cd.ariaPressed=String(selItem===f.id);
          cd.onclick = () => {
            selItem = selItem === f.id ? null : f.id;
            if (selItem !== null && selNote !== null) tryMatch(selNote, selItem);
            else render();
          };
          itemsBox.append(cd);
        }
      }

      function tryMatch(ni, fid) {
        const n = notes[ni];
        if (!n || locked[n.want]) return;
        const f = FISH_POOL.find(x => x.id === fid);
        if (n.want === fid) {
          locked[n.want] = fid; selNote = null; selItem = null;
          mioLine.textContent = `「${f.name}，这个对！」澪把货箱推给阿叔过秤。`;
          render();
          if (Object.keys(locked).length >= notes.length) {
            mioLine.textContent = '三单齐了！阿叔接过秤砣：「手脚真麻利！」';
            setTimeout(nextRound, RM ? 250 : 850);
          }
        } else {
          misses++; selItem = null;
          mioLine.textContent = `阿叔把「${f.name}」推了回来：「再看看字条——${n.note}。」（已退回，可重选）`;
          render();
        }
      }

      function nextRound() {
        if (done) return;
        if (round === 0) { round = 1; setupRound(); }
        else finish();
      }

      function finish() {
        if (done) return;
        done = true;
        const rank = (misses <= 1 && helps === 0) ? 'S' : (misses <= 3 ? 'A' : 'B');
        const clean = cur.cleanup; cur = null;
        showStamp(root, rank, () => {
          clean();
          resolve({ rank, done: true, skipped: false, data: { misses, helps } });
        });
      }

      helpButtons(acts, () => {
        if (done) return;
        if(Object.keys(locked).length===notes.length)return;
        helps++;
        const openIdx = selNote ?? notes.findIndex(n => !locked[n.want]);
        if (openIdx >= 0) {
          const n = notes[openIdx];
          locked[n.want] = n.want; selNote = null; selItem = null;
          mioLine.textContent = `澪一眼认出字条是隔壁阿婆的字：「这张我来拿——${FISH_POOL.find(f => f.id === n.want).name}！」`;
          render();
          if (Object.keys(locked).length >= notes.length) setTimeout(nextRound, 600);
        }
      }, () => {
        if (done) return; done = true;
        const clean = cur.cleanup; cur = null; clean();
        resolve({ rank: 'B', done: true, skipped: true, data: { misses, helps, skipped: true } });
      });

      let raf = 0;
      const baseCleanup = cur ? cur.cleanup : null;
      cur = { cleanup: () => { cancelAnimationFrame(raf); const l = document.getElementById('mgLayer'); if (l) l.remove(); } };
      function tick(now) {
        if (done) return;
        const left = Math.max(0, timeTotal - elapsed(now));
        card.querySelector('#mg3Stat').textContent = `错配 ${misses} 次 · 剩余 ${Math.ceil(left)}s`;
        barI.style.width = (left / timeTotal * 100).toFixed(1) + '%';
        if (left <= 0) {
          misses += 4;
          finish(); return;
        }
        raf = requestAnimationFrame(tick);
      }
      setupRound();
      raf = requestAnimationFrame(tick);
    });
  }

  /* =====================================================================
     MG4 夏日祭捞水球（35s Canvas 水盆，按住下潜松开捞起）
     ===================================================================== */
  function runMG4(opts) {
    return new Promise(resolve => {
      const root = openShell({ clearBg: true });
      const dim = root.querySelector('.mg-dim'); dim.classList.add('mg-clear');
      const { card } = makeCard(root, {
        kicker: '夏日祭摊位',
        title: '纸网捞水球',
        rule: '拖动或用方向键瞄准，按住屏幕或空格，看到「松手」就捞。36 秒内独立捞到 4 个得 S。'
      });
      card.style.top = '12px'; card.style.transform = 'translateX(-50%)';
      card.style.width = 'min(560px,94vw)'; card.style.padding = '12px 18px';
      root.classList.add('pond');
      const wrap = el('div','mg-basin');
      const cv = document.createElement('canvas');
      cv.width = 760; cv.height = 500;
      cv.style.cssText = 'position:relative;left:auto;top:auto;width:min(700px,94vw);height:auto;aspect-ratio:760/500;pointer-events:auto;touch-action:none;border-radius:22px;box-shadow:0 20px 50px #0007;cursor:crosshair';
      wrap.append(cv); root.append(wrap);
      const ctx = cv.getContext('2d');
      const bar = el('div', 'mg-bar'); const barI = el('i'); bar.append(barI); card.append(bar);
      const status = el('div', 'mg-status');
      status.innerHTML = '<span id="mg4Cnt">已捞 0 个</span><span id="mg4Net">纸网完好度 100%</span><span id="mg4Time">36s</span>';
      card.append(status);
      const mioLine = el('div', 'mg-mio', '澪在摊位边给你加油：「轻一点！纸网湿了最容易破——看准颜色再下手！」');
      card.append(mioLine);

      const COLORS = [['#ff6f61', '珊瑚红'], ['#4cc3c8', '薄荷蓝'], ['#f7c948', '柠檬黄'], ['#f48fb1', '樱花粉'], ['#8bd17c', '青苹果']];
      const B = { x: 70, y: 150, w: 620, h: 290 };
      const balls = [];
      for (let i = 0; i < 8; i++) {
        const c = COLORS[i % COLORS.length];
        balls.push({
          x: B.x + 60 + (i % 4) * 135 + Math.random() * 30,
          y: B.y + 55 + Math.floor(i / 4) * 140 + Math.random() * 20,
          r: 23 + Math.random() * 6,
          vx: (Math.random() - .5) * 22, vy: (Math.random() - .5) * 18,
          col: c[0], label: c[1], ph: Math.random() * 6.28
        });
      }
      let net = { x: B.x + B.w / 2, y: B.y + B.h / 2, down: false, charge: 0, downAt: 0 };
      let caught = [], netHp = 100, helps = 0, spareUsed = false, done = false;
      const timeLimit = 36, elapsed = gameClock();
      const keys = new Set();

      function toLocal(cx, cy) {
        const r = cv.getBoundingClientRect();
        return { x: (cx - r.left) * (cv.width / r.width), y: (cy - r.top) * (cv.height / r.height) };
      }
      let pointer=null;
      function onPM(e) {
        if(pointer!==null ? e.pointerId!==pointer : e.target!==cv)return;
        const p=toLocal(e.clientX,e.clientY);net.x=p.x;net.y=p.y;
      }
      function onPD(e) {
        if(done || e.target!==cv || net.down || e.button!==0)return;
        e.preventDefault();pointer=e.pointerId;cv.setPointerCapture?.(pointer);onPM(e);
        net.down=true;net.charge=0;net.downAt=performance.now();
      }
      function onPU(e) {
        if(pointer!==e.pointerId)return;
        onPM(e);scoop();net.down=false;pointer=null;
      }
      function cancelInput(){pointer=null;net.down=false;keys.clear()}
      function nearest(){
        let hit=null,dist=Infinity;
        for(const b of balls){
          const d=Math.hypot(b.x-net.x,(b.drawY??b.y)-net.y);
          if(d<b.r+26 && d<dist){hit=b;dist=d}
        }
        return hit;
      }
      function onKD(e) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) { e.stopPropagation(); e.preventDefault(); }
        if (e.code === 'Space' && !e.repeat && !net.down) { net.down = true; net.charge = 0; net.downAt = performance.now(); }
        keys.add(e.code);
      }
      function onKU(e) { if (e.code === 'Space' && pointer===null) { if (net.down) scoop(); net.down = false; } keys.delete(e.code); }
      window.addEventListener('pointermove', onPM);
      window.addEventListener('pointerdown', onPD);
      window.addEventListener('pointerup', onPU);
      window.addEventListener('pointercancel', cancelInput);
      window.addEventListener('blur', cancelInput);
      window.addEventListener('keydown', onKD, true);
      window.addEventListener('keyup', onKU);

      function scoop() {
        if (done) return;
        if (net.down && net.downAt) net.charge = Math.min(1.15, (performance.now() - net.downAt) / 1000 * 1.45);
        const c = net.charge;
        if (c < .28) {
          mioLine.textContent = '纸网刚碰到水面就提起来啦，再按久一点点蓄力～';
          netHp = Math.max(10, netHp - 6);
          return;
        }
        const bestB=nearest();
        if (bestB) {
          caught.push(bestB);
          balls.splice(balls.indexOf(bestB), 1);
          netHp = Math.max(0, netHp - 8);
          mioLine.textContent = `捞到一颗${bestB.label}的！「好耶——再捞一颗就能换好看的挂饰了！」`;
        } else {
          netHp = Math.max(0, netHp - 14);
          mioLine.textContent = c > .98 ? '手一抖提得太急，纸网软了一块……' : '差一点点！纸网擦着球边过去了，再对准中心试试。';
        }
        if (netHp <= 20 && !spareUsed) {
          spareUsed = true; netHp = 75;
          mioLine.textContent = '摊主笑着递来一张新纸网：「送你的！年轻人体力就是好，再来！」';
        }
      }

      function finish(force) {
        if (done) return;
        done = true;
        let rank = force ? force.rank : (caught.length >= 4 ? 'S' : caught.length >= 2 ? 'A' : 'B');
        if (helps >= 1 && rank === 'S') rank = 'A';
        const myClean = cur.cleanup; cur = null;
        showStamp(root, rank, () => {
          myClean();
          const keep = rank === 'S' ? '兔子水引' : rank === 'A' ? '蓝水球挂饰' : '迷你金鱼袋';
          const quote = rank === 'S' ? `捞了 ${caught.length} 个！摊主大叔把最好看的「${keep}」挂到了你手上。`
            : rank === 'A' ? `捞到 ${caught.length} 个，换了「${keep}」——澪举起来对着烟花看了看，很好看。`
            : '澪悄悄从袖子里变出一只小球：「给，就说你也会捞——这个『' + keep + '』归你啦！」';
          resolve({ rank, done: true, skipped: !!(force && force.skipped), data: { caught: caught.length, keep, quote, helps } });
        });
      }

      const topActs = card.querySelector('.mg-acts');
      helpButtons(topActs, () => {
        if (done) return;
        helps++;
        for (let k = 0; k < 2 && balls.length; k++) caught.push(balls.pop());
        mioLine.textContent = `澪接过纸网「唰唰」两下捞起两个：「看清楚了没？手腕要轻！剩下的你来～」`;
      }, () => finish({ rank: 'B', skipped: true }));
      // Add early finish button
      const earlyBtn = el('button', 'mg-btn-main', '去换奖品 ▸');
      earlyBtn.style.padding = '8px 16px'; earlyBtn.style.fontSize = '13px';
      topActs.prepend(earlyBtn);
      earlyBtn.onclick = () => finish();

      let raf = 0, last = performance.now();
      cur = {
        cleanup: () => {
          cancelAnimationFrame(raf);
          window.removeEventListener('pointermove', onPM);
          window.removeEventListener('pointerdown', onPD);
          window.removeEventListener('pointerup', onPU);
          window.removeEventListener('pointercancel', cancelInput);
          window.removeEventListener('blur', cancelInput);
          window.removeEventListener('keydown', onKD, true);
          window.removeEventListener('keyup', onKU);
          const l = document.getElementById('mgLayer'); if (l) l.remove();
        }
      };
      function draw(now) {
        if(done)return;
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        ctx.clearRect(0, 0, cv.width, cv.height);
        // night stall backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, cv.height);
        bg.addColorStop(0, '#1a2f4d'); bg.addColorStop(1, '#35506b');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, cv.width, cv.height);
        // paper lanterns
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 ? '#ffcf6e' : '#ff8f6b';
          ctx.beginPath(); ctx.ellipse(60 + i * 92, 34, 20, 24, 0, 0, Math.PI * 2); ctx.fill();
        }
        // basin shadow & water
        ctx.fillStyle = '#12293d88'; ctx.beginPath(); ctx.ellipse(B.x + B.w / 2, B.y + B.h - 6, B.w / 2 + 20, 40, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e9dfc9'; ctx.beginPath(); ctx.ellipse(B.x + B.w / 2, B.y + B.h / 2, B.w / 2 + 18, B.h / 2 + 20, 0, 0, Math.PI * 2); ctx.fill();
        const wg = ctx.createRadialGradient(B.x + B.w * .4, B.y + B.h * .35, 20, B.x + B.w / 2, B.y + B.h / 2, B.w * .55);
        wg.addColorStop(0, '#7fd9e8'); wg.addColorStop(1, '#3b96b8');
        ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(B.x + B.w / 2, B.y + B.h / 2, B.w / 2, B.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        // ripples
        ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const rr = ((now / 1600 + k / 5) % 1);
          ctx.beginPath(); ctx.ellipse(net.x, net.y, 20 + rr * 90, 8 + rr * 34, 0, 0, Math.PI * 2); ctx.stroke();
        }
        // balls
        for (const b of balls) {
          b.x += b.vx * dt; b.y += b.vy * dt;
          if (b.x < B.x + b.r) { b.x = B.x + b.r; b.vx = Math.abs(b.vx); }
          if (b.x > B.x + B.w - b.r) { b.x = B.x + B.w - b.r; b.vx = -Math.abs(b.vx); }
          if (b.y < B.y + b.r) { b.y = B.y + b.r; b.vy = Math.abs(b.vy); }
          if (b.y > B.y + B.h - b.r) { b.y = B.y + B.h - b.r; b.vy = -Math.abs(b.vy); }
          const by = b.drawY = b.y + Math.sin(now / 420 + b.ph) * 4;
          ctx.fillStyle = 'rgba(10,45,70,.25)'; ctx.beginPath(); ctx.ellipse(b.x + 4, by + 6, b.r, b.r * .55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x, by, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(b.x - b.r * .35, by - b.r * .35, b.r * .24, 0, Math.PI * 2); ctx.fill();
          // rubber band loop
          ctx.strokeStyle = '#fff3'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(b.x + 4, by - b.r - 6, 8, 0, Math.PI * 2); ctx.stroke();
        }
        // net charge & paper net
        if (net.down && net.downAt) net.charge = Math.min(1.15, (now - net.downAt) / 1000 * 1.45);
        if (keys.has('ArrowLeft')) net.x -= 260 * dt;
        if (keys.has('ArrowRight')) net.x += 260 * dt;
        if (keys.has('ArrowUp')) net.y -= 260 * dt;
        if (keys.has('ArrowDown')) net.y += 260 * dt;
        net.x = Math.max(B.x - 20, Math.min(B.x + B.w + 20, net.x));
        net.y = Math.max(B.y - 20, Math.min(B.y + B.h + 20, net.y));
        const hit=nearest();

        if(hit){
          ctx.strokeStyle='#ffedaa';ctx.lineWidth=3;ctx.beginPath();
          ctx.arc(hit.x,hit.drawY,hit.r+6,0,Math.PI*2);ctx.stroke();
        }
        ctx.save(); ctx.translate(net.x, net.y);
        ctx.rotate(-.35);
        // handle
        ctx.strokeStyle = '#8b5a32'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(95, -75); ctx.stroke();
        // paper hoop
        ctx.strokeStyle = net.down && (net.charge < .28 || net.charge > 1.0) ? '#e06452' : (net.down ? '#4be0a4' : '#f5efe2');
        ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 32, 24, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 9, -21); ctx.lineTo(i * 9, 21); ctx.stroke(); }
        ctx.restore();
        // charge meter near cursor
        if (net.down) {
          const x=net.x,y=net.y-68;
          ctx.fillStyle='#102f42ed';ctx.fillRect(x-66,y-35,132,54);
          ctx.fillStyle='#5edfb4';ctx.fillRect(x-31,y+1,70,10);
          ctx.fillStyle='#fff6dc';ctx.fillRect(x-58+net.charge*100,y-3,5,18);
          ctx.font='bold 20px sans-serif';ctx.textAlign='center';
          ctx.fillText(!hit?'对准水球':net.charge<.28?'按住蓄力':net.charge<=1?'松手！':'提网',x,y-10);
        }

        const left = Math.max(0, timeLimit - elapsed(now));
        barI.style.width = (left / timeLimit * 100).toFixed(1) + '%';
        status.querySelector('#mg4Cnt').textContent = `已捞 ${caught.length} 个`;
        status.querySelector('#mg4Net').textContent = `纸网完好度 ${Math.round(netHp)}%`;
        status.querySelector('#mg4Time').textContent = `${Math.ceil(left)}s`;
        if (left <= 0 || !balls.length) { finish(); return; }
        raf = requestAnimationFrame(draw);
      }
      raf = requestAnimationFrame(draw);
    });
  }

  window.runMinigame = function (id, opts = {}) {
    if (id === 'MG1') return runMG1(opts);
    if (id === 'MG2') return runMG2(opts);
    if (id === 'MG3') return runMG3(opts);
    if (id === 'MG4') return runMG4(opts);
    return Promise.resolve({ rank: 'B', done: true, skipped: true, data: {} });
  };
  window.mgActive = () => !!document.getElementById('mgLayer');
  window.mgCleanup = cleanup;
})();
