/* East window of the Ferris wheel */
;(() => {
  let ride=null, outside=false, lens, toggle;
  function sync() {
    toggle.textContent=outside?'回到舱内  ·  V':'看向小镇  ·  V';
    toggle.setAttribute('aria-pressed',String(outside));
  }
  function change(e) {
    if(!ride || toggle.hidden || document.querySelector('dialog[open],#mgLayer'))return;
    e.preventDefault();e.stopImmediatePropagation();
    outside=!outside;
    if(e.detail)toggle.blur();
    sync();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      renderer.domElement.animate?.([{opacity:.48},{opacity:1}],{duration:260,easing:'ease-out'});
  }
  window.addEventListener('keydown',e=>{
    if(e.code==='KeyV'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)change(e);
  },true);
  window.shiomiRideCamera=base=>{
    const current=window.__storyRideOn ? window.__storyV05?.SR : walk.ride;
    if(!current&&!ride)return base;
    if(!toggle){
      toggle=document.createElement('button');
      toggle.id='rideLook';toggle.type='button';
      toggle.onclick=change;
      toggle.onpointerdown=e=>e.stopPropagation();
      document.body.append(toggle);
      lens=new THREE.PerspectiveCamera();
    }
    if(current!==ride){ride=current;outside=false;sync()}
    const hide=!ride||!!document.getElementById('mgLayer');
    if(toggle.hidden!==hide)toggle.hidden=hide;
    document.body.classList.toggle('ride-looking',!hide);
    if(hide||!outside)return base;
    const c=window.__ferris.cabinWorld(ride.car);
    // Keep the east rim and braces behind the near plane. Aim at the shopping street.
    lens.position.set(c.x+.20,c.y-.236,c.z);
    lens.aspect=base.aspect; lens.fov=base.aspect<1?72:58;
    lens.near=.88;lens.far=base.far;
    lens.lookAt(X(13.1),.65,Z(14.8));
    lens.updateProjectionMatrix();lens.updateMatrixWorld(true);
    return lens;
  };
})();
