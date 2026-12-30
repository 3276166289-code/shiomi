(() => {
  if (window !== top || location.origin !== 'https://shiomi.local') return;
  const bar = document.createElement('div');
  bar.id = 'shiomiWindow';
  bar.popover = 'manual';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','窗口控制');
  const style = document.createElement('style');
  style.textContent = `
    main header aside.hud{margin-right:132px}
    #mgLayer button.mg-exit{top:71px}
    #shiomiWindow{
      position:fixed;inset:calc(3vh + 8px) 3vw auto auto;margin:0;
      padding:3px;width:auto;height:auto;overflow:visible;
      border:1px solid #e0f6ff42;border-radius:16px;
      color:#ffe9c9;background:linear-gradient(155deg,#143a55f5,#0a263bf5);
      box-shadow:0 6px 16px #06192c52,inset 0 1px #fff2;
      backdrop-filter:blur(14px);user-select:none
    }
    #shiomiWindow:popover-open{display:flex;gap:2px}
    #shiomiWindow button{
      all:unset;display:grid;place-items:center;width:36px;height:32px;
      cursor:pointer;border-radius:12px;transition:background .16s,color .16s
    }
    #shiomiWindow svg{width:18px;height:18px;fill:none;stroke:currentColor;
      stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;pointer-events:none}
    #shiomiWindow button:hover,#shiomiWindow button:focus-visible{background:#ffe6bd;color:#143a55}
    #shiomiWindow button:last-child{color:#ffb59e}
    #shiomiWindow button:last-child:is(:hover,:focus-visible){background:#d85646;color:white}
    #shiomiWindow button:active{transform:scale(.91)}
    @media(max-width:900px),(max-height:680px){
      #shiomiWindow{top:calc(3vh + 3px)}
      #shiomiWindow button{width:31px}
      main header aside.hud{margin-right:115px}
    }
    @media(max-width:700px){
      main header aside.hud{margin-right:0;transform:translateY(46px)}
    }
  `;
  function button(action,label,path){
    const b=document.createElement('button');
    b.type='button'; b.dataset.action=action;
    b.title=label;b.setAttribute('aria-label',label);
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
    bar.append(b);
    return b;
  }
  button('minimize','最小化','M5 16h14');
  const toggle=button('toggle','还原窗口 (F11)','M5 9H15V19H5Z M9 6V5H19V15H18');
  button('exit','退出游戏 (Alt + F4)','M6 6L18 18M18 6L6 18');
  chrome.webview.addEventListener('message',e=>{
    const full=e.data==='full';
    toggle.title=full?'还原窗口 (F11)':'全屏 (F11)';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('path').setAttribute('d',full?'M5 9H15V19H5Z M9 6V5H19V15H18':'M4 5H20V19H4Z');
  });
  for(const type of ['pointerdown','mousedown','dblclick','click','keydown','keyup']){
    window.addEventListener(type,e=>{
      if(!bar.contains(e.target))return;
      e.stopImmediatePropagation();
      if(type==='click'){
        const b=e.target.closest('button');
        if(b){b.blur();chrome.webview.postMessage(b.dataset.action)}
      }
    },true);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.head.append(style);
    function mount(){
      const dialogs=document.querySelectorAll('dialog:modal');
      const parent=dialogs[dialogs.length-1]||document.body;
      if(bar.parentNode!==parent)parent.append(bar);
      if(!bar.matches(':popover-open'))bar.showPopover();
    }
    function startControls(){
      mount();
      new MutationObserver(mount).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
    }
    const loading=document.getElementById('loading');
    if(loading && !loading.hidden){
      const watcher=new MutationObserver(()=>{
        if(!loading.hidden)return;
        watcher.disconnect();
        startControls();
      });
      watcher.observe(loading,{attributes:true,attributeFilter:['hidden']});
    }else startControls();
  });
})();
