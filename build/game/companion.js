/* =========================================================================
   companion.js — 第一人称同行模块（P3）
   镜头代表玩家（第一人称），mio 模型沿 waypoint 走在侧前方，落后时减速/停下回望。
   接口：
     startCompanion(cfg) -> Promise<{skipped:boolean}>
       cfg = {from:[mx,my], to:[mx,my], waypoints:[[mx,my],...], goalLabel, note}
     companionSkip()  -> 立即结束步行并返回 {skipped:true}（由剧情层进入 travelNext）
     companionActive() -> boolean
   约束：不改 walk.on（避免自由漫游逻辑抢占），键盘捕获阶段拦截移动与 R，零音频。
   ========================================================================= */
(() => {
  if (window.startCompanion) return;
  const S = { on: false };

  function css() {
    if (document.getElementById('compCss')) return;
    const st = document.createElement('style'); st.id = 'compCss';
    st.textContent = `
    body.companion-mode main article{display:none!important}
    body.companion-mode #photoCard,body.companion-mode #beat,body.companion-mode #roamGoal{display:none!important}
    body.companion-mode #joy{display:block}
    #compBar{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:24;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:95vw;background:rgba(13,45,64,.90);color:#fff4d9;border-radius:999px;padding:8px 14px 8px 18px;box-shadow:0 8px 24px rgba(0,0,0,.3);backdrop-filter:blur(8px);font-size:13px;font-weight:700}
    #compBar .cb-goal{color:#ffd98a}
    #compBar button{border:1px solid rgba(255,255,255,.32);background:rgba(255,255,255,.12);color:#fff8ea;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer}
    #compBar button.cb-skip{background:#f0b44c;color:#143544;border-color:#f0b44c}
    #compTip{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:24;background:rgba(12,38,54,.85);color:#eef7f6;border-radius:14px;padding:9px 18px;font-size:13px;line-height:1.5;text-align:center;max-width:90vw;box-shadow:0 6px 20px rgba(0,0,0,.25)}
    #compTip button{margin-left:10px;background:#2e8b96;color:#fff;border:none;border-radius:99px;padding:7px 16px;font-weight:800;cursor:pointer;font-size:13px}
    #compTalk{position:fixed;left:3vw;bottom:24px;z-index:23;max-width:min(380px,54vw);background:rgba(255,251,241,.94);border-left:4px solid #2e8b96;border-radius:12px;padding:10px 14px;font-size:13.5px;line-height:1.6;color:#1c4450;box-shadow:0 8px 24px rgba(0,0,0,.22)}
    #compTalk b{display:block;font-size:11px;color:#c85a3e;margin-bottom:3px}
    @media(max-width:700px){#compTalk{left:12px;bottom:152px;max-width:72vw;font-size:12px;padding:7px 10px}#compTip{bottom:14px;font-size:11px;padding:7px 12px}}
    `;
    document.head.append(st);
  }

  const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  function angleDiff(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }

  function start(cfg) {
    stopInternal(); // clean any prior run
    css();
    if (typeof mio === 'undefined' || !mio) return Promise.resolve({ skipped: true });

    const wps = (cfg.waypoints && cfg.waypoints.length ? cfg.waypoints : [cfg.to]).map(p => [p[0], p[1]]);
    const from = (cfg.from || wps[0]).slice();
    const to = cfg.to.slice();
    // Start player slightly behind Mio's start so she is visible ahead-left
    S.on = true; S.resolve = null;
    S.px = from[0]; S.py = from[1];
    S.mioX = Math.min(from[0] + (wps[0][0] - from[0]) * .12, from[0]) + .35;
    S.mioY = from[1] + .12;
    // place Mio slightly side-front of player, in open space
    S.mioX = from[0] + .32; S.mioY = from[1] + .45;
    if (typeof passable === 'function' && !passable(S.mioX, S.mioY)) {
      outer: for (let r = .2; r <= 1.6; r += .2) for (let a = 0; a < 12; a++) {
        const tx = from[0] + Math.cos(a * Math.PI / 6) * r, ty = from[1] + Math.sin(a * Math.PI / 6) * r;
        if (passable(tx, ty)) { S.mioX = tx; S.mioY = ty; break outer; }
      }
    }
    S.wps = wps; S.wi = 0;
    S.mioYaw = 0; S.pxYaw = 0; S.camPitch = -.04; S.camYaw = 0;
    // initial camera facing toward first waypoint
    const dx0 = wps[0][0] - S.px, dy0 = wps[0][1] - S.py;
    S.camYaw = Math.atan2(-dx0, dy0); // forward map (-sin(camYaw), cos(camYaw)) -> match (-dx, dy)?
    // derive: forward world (-sin(camYaw), 0, -cos(camYaw)); map forward = (wx, -wz) = (-sin(camYaw), cos(camYaw))
    S.camYaw = Math.atan2(-dx0, dy0);
    S.to = to; S.keys = new Set(); S.last = performance.now(); S.phase = 0; S.mioSpeed = 0;
    S.waitT = 0; S.nearT = 0; S.arrived = false; S.lineIdx = 0; S.lastChatT = 0;
    S.cfg = cfg;
    S.snap = { theta, phi, dist, gx: mio.position.x, gy: mio.position.y, gz: mio.position.z, my: mio.rotation.y, vis: mio.visible, sh: mioShadow.visible };

    if (typeof stageHide === 'function') stageHide();
    if (typeof townPause === 'function') townPause(false);
    walk.on = false; walk.inside = null; walk.floor = 0; walk.ride = null; walk.climb = null; walk.keys.clear();
    document.body.classList.add('companion-mode');
    inspecting = false; mio.visible = true; mioShadow.visible = true;
    play('Idle'); if (playing === 'Sit') play('Idle');
    window.__compPhase = 0; window.__compWalking = false;

    // DOM
    const bar = document.createElement('div'); bar.id = 'compBar';
    const g = document.createElement('span'); g.className = 'cb-goal'; bar.append(g);
    const bCatch = document.createElement('button'); bCatch.textContent = '跟上她'; bCatch.title = '回到澪身边继续走';
    bCatch.onclick = () => catchUp();
    const bSkip = document.createElement('button'); bSkip.className = 'cb-skip'; bSkip.textContent = '直接前往 ▸';
    bSkip.onclick = () => companionSkip();
    bar.append(bCatch, bSkip); document.body.append(bar);
    S.barGoal = g;

    const tip = document.createElement('div'); tip.id = 'compTip';
    tip.innerHTML = '<span id="compTipTxt">WASD 陪她走 · Q/E 转向 · 也可拖动画面环视（Shift 快走）</span>';
    const bGo = document.createElement('button'); bGo.id = 'compGoBtn'; bGo.textContent = '一起进去　R'; bGo.style.display = 'none';
    bGo.onclick = () => complete(false);
    tip.append(bGo); document.body.append(tip);
    S.tipTxt = tip.querySelector('#compTipTxt'); S.goBtn = bGo;

    const talk = document.createElement('div'); talk.id = 'compTalk';
    talk.innerHTML = '<b>夏川澪 · 同行中</b><span id="compTalkTxt"></span>';
    talk.style.display = 'none'; document.body.append(talk);
    S.talkBox = talk; S.talkTxt = talk.querySelector('#compTalkTxt');

    if (cfg.lines && cfg.lines.length) sayCompanion(cfg.lines[0]);

    // Listeners on window capture. During companion walk.on=false so world.js handler ignores all but KeyG.
    S.onKeyD = e => {
      if (!S.on) return;
      if ($('dialog[open]') || document.getElementById('mgLayer')) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'KeyR', 'KeyG', 'KeyE'].includes(e.code)) {
        e.stopPropagation();
        if (e.code === 'KeyG') { e.preventDefault(); sayCompanion('澪回头看你：「先跟我去那边嘛，逛店等一会儿再来～」'); return; }
      }
      if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (S.arrived) complete(false);
        else sayCompanion('澪指了指前面的路：「就在前面不远，跟我来～」（到目的地附近按 R 继续）');
        return;
      }
      if (e.code === 'Escape') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (walk.inside && typeof leaveShop === 'function') { leaveShop(); return; }
        return; // companion 不响应 Esc 退出，防止误触丢路线
      }
      S.keys.add(e.code);
    };
    S.onKeyU = e => { S.keys.delete(e.code); };
    S.onPD = e => {
      if (e.target.closest('button,#compBar,#joy,#tools')) return;
      S.drag = { x: e.clientX, y: e.clientY, y0: S.camYaw, p0: S.camPitch };
    };
    S.onPM = e => {
      if (!S.drag) return;
      S.camYaw = S.drag.y0 - (e.clientX - S.drag.x) * .005;
      S.camPitch = Math.max(-.38, Math.min(.32, S.drag.p0 - (e.clientY - S.drag.y) * .0035));
    };
    S.onPU = () => { S.drag = null; };
    window.addEventListener('keydown', S.onKeyD, true);
    window.addEventListener('keyup', S.onKeyU, true);
    window.addEventListener('pointerdown', S.onPD);
    window.addEventListener('pointermove', S.onPM);
    window.addEventListener('pointerup', S.onPU);

    window.addEventListener('blur', S.onBlur = () => S.keys.clear());
    S.raf = requestAnimationFrame(loop);
    return new Promise(res => { S.resolve = res; });
  }

  function sayCompanion(text) {
    if (!S.talkBox || !text) return;
    S.talkTxt.textContent = text; S.talkBox.style.display = 'block';
    clearTimeout(S.talkT);
    S.talkT = setTimeout(() => { if (S.talkBox) S.talkBox.style.display = 'none'; }, 6200);
  }

  function catchUp() {
    if (!S.on) return;
    // Put player at a passable spot ~1.4 units behind Mio along her current heading
    for (let r = 1.2; r <= 2.6; r += .2) {
      for (let a = 0; a < 8; a++) {
        const ang = a * Math.PI / 4;
        const cx = S.mioX - Math.cos(ang) * r, cy = S.mioY - Math.sin(ang) * r;
        if (passable(cx, cy) && Math.hypot(cx - S.mioX, cy - S.mioY) > .6) {
          S.px = cx; S.py = cy;
          S.camYaw = Math.atan2(-(S.mioX - S.px), S.mioY - S.py);
          sayCompanion('你快步跟上她的脚步，她又接着往前走。');
          return;
        }
      }
    }
  }

  function stepMio(dt) {
    const goal = S.wps[S.wi] || S.to;
    let dx = goal[0] - S.mioX, dy = goal[1] - S.mioY, d = Math.hypot(dx, dy);
    if (d < .14 && S.wi < S.wps.length - 1) { S.wi++; dx = S.wps[S.wi][0] - S.mioX; dy = S.wps[S.wi][1] - S.mioY; d = Math.hypot(dx, dy); }

    const dp = Math.hypot(S.px - S.mioX, S.py - S.mioY); // distance between player & Mio (map units; 1 unit = 5m? no: 1 map unit = 5m? Check: door threshold .54 -> world.js shows distance/UNIT = .54/.2 = 2.7m)
    // Mio pace in map units/s. world.js walk speed is .302 units/s.
    const baseV = .40;
    let wantV = baseV;
    // If player is far from Mio (> 2.2 map units = 11m) she waits; slightly ahead she keeps walking
    if (dp > 2.5 && !S.arrived) wantV = 0;
    else if (dp > 1.8) wantV = baseV * .55;
    // If player is right at target and ahead of her, she hurries along remaining waypoints
    const pdGoal = Math.hypot(S.px - S.to[0], S.py - S.to[1]);
    if (pdGoal < .7 && dp > 1.2) wantV = baseV * 1.45;

    S.mioSpeed += (wantV - S.mioSpeed) * Math.min(1, dt * 5);
    if (d > .05 && S.mioSpeed > .01) {
      const step = Math.min(d, S.mioSpeed * dt);
      const mx = S.mioX + dx / d * step, my = S.mioY + dy / d * step;
      S.mioX = mx; S.mioY = my;
      const wantYaw = Math.atan2(dx, -dy);
      S.mioYaw += angleDiff(wantYaw, S.mioYaw) * Math.min(1, dt * 9);
      window.__compPhase = (window.__compPhase || 0) + step * (typeof walkRate === 'function' ? walkRate() : 65.25);
      walk.phase = window.__compPhase;
      window.__compWalking = true;
      if (playing !== 'Walk') play('Walk');
    } else {
      // Face player when waiting
      const wantYaw = Math.atan2(S.px - S.mioX, -(S.py - S.mioY));
      S.mioYaw += angleDiff(wantYaw, S.mioYaw) * Math.min(1, dt * 5);
      window.__compWalking = false;
      if (playing === 'Walk') play(dp > 2.2 ? 'LookAround' : 'Idle');
    }
    const wx = X(S.mioX), wz = Z(S.mioY);
    const gy = (S.cfg.floor ? groundAt(wx, wz) : groundAt(wx, wz));
    mio.position.set(wx, gy + .003, wz);
    mio.rotation.y = S.mioYaw;
    mioShadow.position.set(wx, gy + .005, wz);
  }

  function loop(t) {
    if (!S.on) return;
    S.raf = requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(.08, (t - S.last) / 1000)); S.last = t;
    const k = (c1, c2) => +(S.keys.has(c1) || (c2 && S.keys.has(c2))) ? 1 : 0;
    if (!walk.inside && !$('dialog[open]') && !document.getElementById('mgLayer')) {
      S.camYaw += dt * 1.85 * (k('KeyQ', 'ArrowLeft') - k('KeyE', 'ArrowRight'));
      let f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
      let r = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft');
      if (typeof joy !== 'undefined') { f += joy.y || 0; r += joy.x || 0; }
      const jm = Math.hypot(f, r); if (jm < .12) f = r = 0; else if (jm > 1) { f /= jm; r /= jm; }
      const spd = (k('ShiftLeft', 'ShiftRight') ? .62 : .38) * dt; // map units/s (world.js uses .302)
      // forward map = (-sin(camYaw), cos(camYaw)), right map = (cos(camYaw), sin(camYaw))? Check: right world for forward (-sin,0,-cos) with up (0,1,0): right = forward × up = (-cos? ) -> compute directly:
      // right world = (cos(camYaw)? no: cross((-sin,0,-cos),(0,1,0)) = (0*0 - (-cos)*1, (-cos)*0 - (-sin)*0, (-sin)*1 - 0) = (cos, 0, -sin)) -> map (wx, -wz) = (cos, sin)
      const dx = (-Math.sin(S.camYaw) * f + Math.cos(S.camYaw) * r) * spd;
      const dy = (Math.cos(S.camYaw) * f + Math.sin(S.camYaw) * r) * spd;
      if (passable(S.px + dx, S.py)) S.px += dx;
      if (passable(S.px, S.py + dy)) S.py += dy;
      // Don't walk through Mio
      const dm = Math.hypot(S.px - S.mioX, S.py - S.mioY);
      if (dm < .13 && dm > 1e-4) { S.px = S.mioX + (S.px - S.mioX) / dm * .13; S.py = S.mioY + (S.py - S.mioY) / dm * .13; }
    }
    stepMio(dt);

    // First-person eye camera
    const gy = groundAt(X(S.px), Z(S.py));
    const eyeY = gy + .305; // 1.52m * UNIT(.2)
    const cp = Math.cos(S.camPitch), sp = Math.sin(S.camPitch);
    camera.position.set(X(S.px), eyeY, Z(S.py));
    camera.lookAt(X(S.px) - Math.sin(S.camYaw) * cp, eyeY + sp, Z(S.py) - Math.cos(S.camYaw) * cp);
    target.set(X(S.px), eyeY, Z(S.py));

    // HUD goal & arrival
    const gd = Math.hypot(S.to[0] - S.px, S.to[1] - S.py);
    const mLeft = Math.round(gd / UNIT);
    const dx = S.to[0] - S.px, dzMap = -(S.to[1] - S.py);
    // screen-relative angle
    const fx = -Math.sin(S.camYaw), fz = -Math.cos(S.camYaw);
    const diff = Math.atan2(fx * dzMap - fz * dx, fx * dx + fz * dzMap);
    const idx = ((Math.round(diff / (Math.PI / 4)) % 8) + 8) % 8;
    const dirArrow = ARROWS[idx];
    S.barGoal.textContent = `陪澪去：${S.cfg.goalLabel || '下一处'} · 约 ${mLeft} m ${dirArrow}`;
    if (gd <= .72 && !S.arrived) {
      S.arrived = true; S.nearT = 0;
      S.goBtn.style.display = '';
      S.tipTxt.textContent = `到了 · ${S.cfg.goalLabel || ''}　`;
      if (S.cfg.arriveLine) sayCompanion(S.cfg.arriveLine);
      else sayCompanion('澪停下脚步，回头朝你笑了：「到啦！准备好就一起进去吧。」');
    }
    // Ambient chatter while walking (cfg.ambient lines array)
    if (S.cfg.ambient && S.cfg.ambient.length) {
      if (t - S.lastChatT > 14000) {
        S.lastChatT = t;
        sayCompanion(S.cfg.ambient[S.lineIdx % S.cfg.ambient.length]); S.lineIdx++;
      }
    }
    if (typeof fx !== 'undefined' && fx.umb && gradeCur === 'rain') {
      fx.umb.visible = true;
      fx.umb.position.set(mio.position.x, mio.position.y + .355, mio.position.z);
    }
  }

  function stopInternal() {
    if (!S.on) return;
    S.on = false;
    cancelAnimationFrame(S.raf);
    window.removeEventListener('keydown', S.onKeyD, true);
    window.removeEventListener('keyup', S.onKeyU, true);
    window.removeEventListener('pointerdown', S.onPD);
    window.removeEventListener('pointermove', S.onPM);
    window.removeEventListener('pointerup', S.onPU);
    window.removeEventListener('blur', S.onBlur);
    clearTimeout(S.talkT);
    for (const id of ['compBar', 'compTip', 'compTalk']) { const e = document.getElementById(id); if (e) e.remove(); }
    document.body.classList.remove('companion-mode');
    window.__compWalking = false; window.__compPhase = 0;
    if (typeof fx !== 'undefined' && fx.umb) fx.umb.visible = false;
  }

  function complete(skipped) {
    if (!S.on) return;
    const res = S.resolve;
    stopInternal();
    // Restore Mio scale/state cleanly for next story node
    if (res) { S.resolve = null; res({ skipped: !!skipped }); }
  }

  window.startCompanion = start;
  window.companionSkip = () => complete(true);
  window.companionActive = () => S.on;
  window.companionCleanup = () => { if (S.on) { const r = S.resolve; stopInternal(); S.resolve = null; if (r) r({ skipped: true, cancelled: true }); } };
})();
