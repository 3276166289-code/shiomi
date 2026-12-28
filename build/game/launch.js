(() => {
  const el=document.getElementById('loading'), find=s=>el.querySelector(s);
  const rail=find('.rail'),fill=find('.fill'),value=find('#sh-value'),phase=find('#sh-phase'),retry=find('.retry');
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let failed=false,completed=false,level=4;
  const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function block(e){
    if(e.target===retry || e.ctrlKey || e.metaKey || e.altKey || e.key==='F5')return;
    e.stopImmediatePropagation();
    if(e.type==='keydown')e.preventDefault();
  }
  const events=['keydown','pointerdown','click','wheel'];
  events.forEach(k=>window.addEventListener(k,block,true));
  function set(n,label){
    if(failed||completed||n<level)return;
    level=n;rail.setAttribute('aria-valuenow',n);
    fill.style.transform='scaleX('+(n/100)+')';
    phase.textContent=label;value.textContent=n+'%';
  }
  function fail(err){
    if(failed||completed)return;
    failed=true;
    el.classList.remove('depart');
    phase.textContent='加载中断，请重试';
    value.textContent='!';
    retry.hidden=false;retry.onclick=()=>location.reload();retry.focus();
    console.error('汐见町加载中断',err);
  }
  function onError(e){if(e.message)fail(e.error||e.message)}
  window.addEventListener('error',onError);
  async function run(id,n,label){
    set(n,label);await paint();
    if(failed)return;
    const data=document.getElementById(id);
    const script=document.createElement('script');
    script.textContent=data.textContent;
    data.remove();
    document.body.appendChild(script);
    script.remove();
  }
  async function finish(){
    if(failed)return false;
    set(100,'相册已就绪');
    await paint();
    if(!quiet)await delay(370);
    if(failed)return false;
    el.classList.add('depart');
    if(!quiet)await delay(510);
    if(failed)return false;
    completed=true;el.hidden=true;
    events.forEach(k=>window.removeEventListener(k,block,true));
    window.removeEventListener('error',onError);
    return true;
  }
  window.__shiomiLaunch={set,paint,fail,finish};
  document.addEventListener('DOMContentLoaded',async()=>{
    try{
      if(!window.THREE)throw Error('Three.js 未能载入');
      await run('sh-town',14,'正在搭建海边小镇');
      if(failed)return;
      if(!window.__ready)throw Error('地图初始化失败');
      await run('sh-game',42,'正在准备人物与剧情');
    }catch(e){fail(e)}
  },{once:true});
})();
