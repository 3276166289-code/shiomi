/* =========================================================================
   audio.js — 汐见町 音频层（独立模块，由 build_game.py 内联；素材外置在产物同级 audio/）
   对外：window.AUDIO = { bgm(cue), amb(list), sfx(name), ui(name), setEnabled(on), toggle(), sync() }
   设计：不改剧情与漫游主逻辑，只通过包装少量全局函数 + 事件委托 + 60ms 轮询同步场景；
         首次用户手势前不发声（遵守浏览器自动播放策略）；右上工具栏保留「声音 · 开/关」并记忆。
   ========================================================================= */
(() => {
  if (window.AUDIO) return;
  const BASE = 'audio/';
  const KEY = 'shiomi_snd_v1';
  const BGM_MASTER = 0.62, AMB_MASTER = 0.8, SFX_MASTER = 0.9, UI_MASTER = 0.5;
  let enabled = true, unlocked = false, ready = false;
  try { enabled = localStorage.getItem(KEY) !== '0'; } catch (e) {}

  const bgm = { cur: '', act: null, old: null };       // act/old: {el, want}
  const ambs = new Map();                              // name -> {el, want, gain}
  let lastT = 0, lastScene = '', lastSfx = {}, pendingMsgTimer = 0;

  function url(kind, name) {
    if (kind === 'bgm') return BASE + 'bgm/bgm_' + name + '.mp3';
    if (kind === 'amb') return BASE + 'amb/amb_' + name + '.mp3';
    if (kind === 'ui') return BASE + 'ui/' + name + '.mp3';
    return BASE + 'sfx/' + name + '.mp3';
  }
  function mk(kind, name, loop) {
    const a = new Audio(url(kind, name));
    a.preload = 'auto';
    a.loop = !!loop;
    a.volume = 0;
    return a;
  }
  function ramp(cur, target, step) {
    if (cur < target) return Math.min(target, cur + step);
    if (cur > target) return Math.max(target, cur - step);
    return target;
  }

  /* ---------------- 场景 → 音乐 / 环境床 映射 ---------------- */
  function shopCue(id) {
    if (!id) return ['street', 'shop_goods'];
    if (id === 'cafe' || id === 'shopC' || id === 'shopD') return ['cafe', 'shop_cafe'];
    if (id === 'cake' || id === 'shopB' || id === 'shopJ' || id === 'shopL') return ['cake', 'shop_sweet'];
    if (id === 'books' || id === 'shopH') return ['books', 'shop_books'];
    if (id === 'cinema') return ['cinema', 'shop_books'];
    if (id === 'diner' || id === 'shopE' || id === 'shopG' || id === 'shopI') return ['rain', 'shop_diner'];
    if (id === 'aqua') return ['aqua', 'aqua'];
    if (id === 'station') return ['street', 'station'];
    if (id === 'light') return ['sea', 'sea'];
    return ['street', 'shop_goods'];
  }
  function sceneNow() {
    try {
      if (typeof key === 'undefined' || typeof nodes === 'undefined' || !nodes[key]) return { bgm: 'title', amb: [['street', .22]] };
      const n = nodes[key];
      if (window.__storyRideOn) return { bgm: 'title', amb: [['sea', .32]] };
      if (typeof walk !== 'undefined' && walk.on) {
        if (walk.inside) {
          const [b, a] = shopCue(walk.inside);
          return { bgm: b, amb: [[a, a === 'shop_books' ? .3 : .48]] };
        }
        if (walk.ride) return { bgm: 'title', amb: [['sea', .32]] };
        const g = gradeKind(n);
        if (g === 'fest') return { bgm: 'fest', amb: [['fest', .46]] };
        if (g === 'rain') return { bgm: 'rain', amb: [['rain_out', .42]] };
        if (g === 'night') return { bgm: 'night', amb: [['night', .44]] };
        if (g === 'dusk') return { bgm: 'street', amb: [['street', .32]] };
        const nearSea = (typeof coastY === 'function' && walk.y < coastY(walk.x) + 1.7) || (typeof onPier === 'function' && onPier(walk.x, walk.y));
        if (nearSea) return { bgm: 'sea', amb: [['sea', .46]] };
        return { bgm: 'street', amb: [['street', .28], ['cicada', .24]] };
      }
      if (key === 'finish') { const gEnd = (story.endThresholds && story.endThresholds.good) || GOOD_END; return score >= gEnd ? { bgm: 'ending_good', amb: [['sea', .26]] } : { bgm: 'ending_bad', amb: [['night', .36]] }; }
      const r = computeRoom(), g = gradeKind(n);
      switch (r) {
        case 'cafe': return { bgm: 'cafe', amb: [['shop_cafe', .46]] };
        case 'cake': return { bgm: 'cake', amb: [['shop_sweet', .46]] };
        case 'night': return { bgm: 'night', amb: [['night', .4]] };
        case 'books': return { bgm: 'books', amb: [['shop_books', .42]] };
        case 'cinema': return { bgm: 'cinema', amb: [['shop_books', .24]] };
        case 'rain': return { bgm: 'rain', amb: [['rain_in', .36], ['shop_diner', .38]] };
        case 'aqua': return { bgm: 'aqua', amb: [['aqua', .42]] };
        case 'sea': return { bgm: 'sea', amb: [['sea', .46]] };
        case 'fest': return { bgm: 'fest', amb: [['fest', .44]] };
        default:
          if (g === 'rain') return { bgm: 'rain', amb: [['rain_out', .4]] };
          if (g === 'night') return { bgm: 'night', amb: [['night', .4]] };
          if (g === 'fest') return { bgm: 'fest', amb: [['fest', .42]] };
          if (g === 'dusk') return { bgm: 'street', amb: [['street', .3]] };
          return { bgm: 'street', amb: [['street', .28], ['cicada', .24]] };
      }
    } catch (e) { return null; }
  }

  function setBgm(cue, fadeStep) {
    if (cue === bgm.cur) return;
    const prev = bgm.act || bgm.old;
    if (bgm.old && bgm.old !== prev) { try { bgm.old.el.pause(); } catch (e) {} }
    bgm.cur = cue;
    if (prev) bgm.old = prev;
    bgm.act = cue ? { el: mk('bgm', cue, true), want: BGM_MASTER } : null;
    if (bgm.act && unlocked) bgm.act.el.play().catch(() => {});
  }
  function setAmb(list) {
    const want = new Map();
    for (const [name, gain] of list || []) want.set(name, gain);
    for (const [name, layer] of ambs) {
      if (!want.has(name)) { layer.want = 0; }
      else { layer.want = want.get(name) * AMB_MASTER; want.delete(name); }
    }
    for (const [name, gain] of want) {
      const layer = { el: mk('amb', name, true), want: enabled ? gain * AMB_MASTER : 0, gain };
      ambs.set(name, layer);
      if (unlocked && enabled) layer.el.play().catch(() => {});
    }
  }
  function sync() {
    const s = sceneNow();
    if (!s) return;
    const sig = s.bgm + '|' + s.amb.map(x => x[0] + ':' + x[1]).join(',');
    if (sig === lastScene) return;
    lastScene = sig;
    setBgm(s.bgm);
    setAmb(s.amb);
  }

  /* ---------------- 单次音 ---------------- */
  function playOne(kind, name, vol) {
    if (!enabled || !unlocked) return;
    const now = performance.now(), gap = kind === 'ui' ? 45 : 30;
    if (lastSfx[name] && now - lastSfx[name] < gap) return;
    lastSfx[name] = now;
    const a = new Audio(url(kind, name));
    a.volume = Math.max(0, Math.min(1, vol));
    a.play().catch(() => {});
  }
  const sfx = (name, vol = SFX_MASTER) => playOne('sfx', name, vol);
  const ui = (name, vol = UI_MASTER) => playOne('ui', name, vol);

  /* ---------------- 主循环：淡入淡出 / 暂停 / 解锁补播 ---------------- */
  function tick() {
    const now = performance.now(), dt = Math.min(.12, (now - lastT) / 1000 || .06); lastT = now;
    // BGM 交叉淡化
    const stepB = dt / 1.1;
    if (bgm.act) {
      const el = bgm.act.el, target = enabled && unlocked ? bgm.act.want : 0;
      el.volume = ramp(el.volume, target, stepB);
      if (target > 0 && el.paused && unlocked) el.play().catch(() => {});
      if (target === 0 && el.volume <= .002 && !el.paused) el.pause();
    }
    if (bgm.old) {
      const o = bgm.old;
      o.el.volume = ramp(o.el.volume, 0, dt / .8);
      if (o.el.volume <= .002) { try { o.el.pause(); o.el.removeAttribute('src'); o.el.load(); } catch (e) {} bgm.old = null; }
    }
    // 环境床
    for (const [name, layer] of ambs) {
      const el = layer.el, target = enabled && unlocked ? layer.want : 0;
      el.volume = ramp(el.volume, target, dt / .9);
      if (target > 0 && el.paused && unlocked) el.play().catch(() => {});
      if (target === 0 && el.volume <= .002) {
        if (!el.paused) el.pause();
        if (layer.want === 0) { ambs.delete(name); try { el.removeAttribute('src'); el.load(); } catch (e) {} }
      }
    }
    if (!ready) return;
    // 场景同步（幂等）
    sync();
    // 开门吱呀
    try {
      if (typeof nodes !== 'undefined' && typeof key !== 'undefined' && nodes[key]) {
        const d = !!nodes[key].door;
        if (d && !tick.door) sfx('door_hinge', .7);
        tick.door = d;
      }
    } catch (e) {}
    // 脚步
    try {
      if (typeof walk !== 'undefined' && walk.on && !walk.inside && typeof playing !== 'undefined' && playing === 'Walk' && walk.phase != null) {
        const s = Math.floor(walk.phase / 12);
        if (tick.step != null && s !== tick.step) {
          let surf = 'step_stone';
          if (walk.floor) surf = 'step_wood';
          else if (typeof onPier === 'function' && onPier(walk.x, walk.y)) surf = 'step_wood';
          else if (typeof coastY === 'function' && walk.y < coastY(walk.x) + .95) surf = 'step_sand';
          sfx(surf, .5);
        }
        tick.step = s;
      } else tick.step = null;
    } catch (e) {}
  }

  /* ---------------- 开关 ---------------- */
  let btn = null;
  function paintBtn() {
    if (!btn) return;
    btn.textContent = enabled ? '声音 · 开' : '声音 · 关';
    btn.setAttribute('aria-pressed', String(enabled));
    btn.title = enabled ? '点击静音（音乐、环境音、音效）' : '点击打开声音';
  }
  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(KEY, enabled ? '1' : '0'); } catch (e) {}
    paintBtn();
    if (enabled) { unlock(); tick(); }
  }
  function toggle() { ui('ui_click', .4); setEnabled(!enabled); }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    lastT = performance.now();
    if (bgm.act && enabled) bgm.act.el.play().catch(() => {});
    for (const [, layer] of ambs) if (enabled) layer.el.play().catch(() => {});
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));

  /* ---------------- 事件钩子（包装全局函数，不改原逻辑） ---------------- */
  function wrap(name, before, after) {
    const fn = window[name];
    if (typeof fn !== 'function') return;
    window[name] = function (...args) {
      if (before) { try { before(args, this); } catch (e) {} }
      const r = fn.apply(this, args);
      if (after) { try { after(r, args, this); } catch (e) {} }
      return r;
    };
  }
  function installHooks() {
    wrap('show', () => {
      // 新照片 → 快门（延后到卡片翻出时）
      if (typeof pendingShutter !== 'undefined' && pendingShutter) setTimeout(() => sfx('shutter', .82), 90);
    }, () => {
      try {
        const n = nodes[key];
        if (n && n.night && !key.endsWith('_msg')) { clearTimeout(pendingMsgTimer); pendingMsgTimer = setTimeout(() => ui('ui_message', .36), 650); }
        if (key === 'finish' && !show.__fin) { show.__fin = true; ui('ui_transition', .5); }
      } catch (e) {}
      sync();
    });
    wrap('visit', (_a) => {}, (r, args) => {
      if (typeof args[1] === 'number' && args[1] > 0) setTimeout(() => ui('ui_heart', .42), 120);
    });
    wrap('select', () => {}, () => { sync(); });
    wrap('advancing', () => { sfx('page', .5); });
    wrap('rewind', (r) => { if (r === true) sfx('rewind', .72); });
    wrap('start', () => { ui('ui_transition', .45); show.__fin = false; });
    wrap('enterShop', () => {}, () => { sfx('chime', .62); });
    wrap('leaveShop', () => {}, () => { sfx('step_stone', .35); });
    wrap('startClimb', () => {}, () => { sfx('step_wood', .5); });
    wrap('startRide', () => {}, () => { sfx('ferris_start', .72); });
    wrap('endRide', () => {}, () => { ui('ui_save', .4); });
    wrap('checkExplore', (args) => {}, (r) => { if (r) ui('ui_save', .45); });
    wrap('mobile', (args) => { mobile.__was = $('#mobile') && $('#mobile').open; }, (r, args) => {
      if (!mobile.__was) ui('ui_phone_open', .5); else ui('ui_app_switch', .36);
    });
    wrap('openMap', () => {}, () => { sfx('page', .5); });
    wrap('bag', () => { bag.__was = $('#pack') && $('#pack').open; }, () => {
      if (!bag.__was) ui('ui_phone_open', .46);
    });
    wrap('interact', () => {}, (r, args) => {
      // 摩天轮 / 门 / 楼梯由各自函数发声，这里不重复
    });
  }

  /* ---------------- DOM：声音按钮 + 点击/悬停音 ---------------- */
  function installDom() {
    const tools = document.getElementById('tools');
    if (tools) {
      btn = document.createElement('button');
      btn.id = 'snd'; btn.type = 'button';
      btn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
      // 放在「合影」按钮之后，样式沿用 #tools button
      const anchor = document.getElementById('motions');
      if (anchor && anchor.parentNode === tools) anchor.after(btn); else tools.append(btn);
      paintBtn();
    }
    // 点击：捕获阶段观察，不改变原事件流
    window.addEventListener('click', e => {
      const t = e.target && e.target.closest ? e.target.closest('button,a') : null;
      if (!t) return;
      const id = t.id || '';
      if (id === 'snd') return;
      if (id === 'snap') { sfx('shutter', .85); return; }
      if (id === 'motions') { sfx('cam_focus', .5); return; }
      if (id === 'exitphone' || id === 'exitbag' || id === 'closeMoves' || id === 'close') { ui('ui_phone_close', .42); return; }
      if (id === 'leaveShop') { ui('ui_click', .4); return; }
      const txt = (t.textContent || '').trim();
      if (txt === '送给澪') { sfx('gift_paper', .78); return; }
      if (t.closest('#options')) { ui('ui_select', .56); return; }
      if (id === 'roam' || id === 'enterShop' || id === 'restart' || id === 'map' || id === 'home') { ui('ui_click', .46); return; }
      ui('ui_click', .42);
    }, true);
    // 悬停：节流后轻响
    let hovT = 0;
    window.addEventListener('pointerover', e => {
      const t = e.target && e.target.closest ? e.target.closest('#options button,#tools button,.hud-btn,#apps button,#moveList button,#faces button,#surprise button,nav button') : null;
      if (!t) return;
      const now = performance.now();
      if (now - hovT < 90) return;
      hovT = now;
      ui('ui_hover', .26);
    }, true);
  }

  function boot() {
    installHooks();
    installDom();
    ready = true;
    lastT = performance.now();
    sync();
    setInterval(tick, 60);
    window.AUDIO = { bgm: c => setBgm(c), amb: l => setAmb(l), sfx, ui, setEnabled, toggle, sync, state: () => ({ enabled, unlocked, bgm: bgm.cur, bgmPaused: bgm.act ? bgm.act.el.paused : null, bgmVol: bgm.act ? +bgm.act.el.volume.toFixed(2) : 0, amb: [...ambs.keys()], ambPlay: [...ambs].map(([n, l]) => n + ':' + (l.el.paused ? 'paused' : 'on') + '/' + l.el.volume.toFixed(2)) }) };
  }
  boot();
})();
