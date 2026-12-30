// Pocket keepsakes and phone. All artwork is local, including the chat attachments.
const pocket=(()=>{
 const el=(parent,tag,cls,text)=>{
  const a=document.createElement(tag);a.className=cls||'';if(text!=null)a.textContent=text;parent.append(a);return a;
 };
 function art(night=false,pair=true){
  const a=document.createElement('canvas');a.width=900;a.height=580;
  const c=a.getContext('2d'),grad=c.createLinearGradient(0,0,0,580);
  (night?['#112240','#33517a','#897e9e','#24496a','#102840']:['#5489b3','#f1a788','#ffda99','#598e9c','#153f58']).forEach((v,i)=>grad.addColorStop([0,.36,.53,.54,1][i],v));
  c.fillStyle=grad;c.fillRect(0,0,900,580);
  const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()};
  disk(618,220,night?30:59,'#ffefbf');
  for(let i=0;i<100;i++){
   if(night)disk(i*137%900,i*53%194,1+i%2,'#ffffffaa');
   c.fillStyle=i%4?'#ffd4ae55':'#ffffed80';c.fillRect(i*347%900,320+i*37%250,8+i%52,2);
  }
  const poly=(color,...p)=>{c.fillStyle=color;c.beginPath();for(const [x,y] of p)c.lineTo(x,y);c.closePath();c.fill()};
  poly('#31576b',[0,180],[110,215],[185,192],[290,269],[360,247],[540,313],[0,324]);
  poly('#243d57',[900,225],[820,275],[770,260],[680,318],[900,325]);
  poly('#ffe8c2',[755,295],[762,203],[782,203],[790,295]);c.fillStyle='#b34f4e';c.fillRect(755,194,34,13);c.fillRect(758,238,29,14);
  if(night)poly('#ffedab55',[773,189],[2,95],[2,209]);
  disk(772,188,9,'#fff7ae');
  if(pair){
   c.fillStyle='#173447';c.fillRect(0,487,900,10);
   for(const [x,y,r] of [[345,328,33],[445,351,31]]){
    const ink='#142c40';disk(x,y,r,ink);
    poly(ink,[x-18,y+20],[x-48,y+58],[x-60,580],[x+56,580],[x+44,y+57],[x+15,y+19]);
    if(x>400){poly(ink,[x-31,y],[x+31,y],[x+56,460],[x-42,447]);c.fillStyle='#eac497';c.fillRect(x-54,y-20,108,6);disk(x,y-29,24,'#eac497')}
   }
  }
  return a;
 }
 let viewer,selected;
 function stage(){
  const T=THREE,canvas=document.createElement('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(460,350,false);
  renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.3,2.3,1.75,-1.75,.01,30),root=new T.Group();
  cam.position.z=8;scene.add(root,new T.HemisphereLight(0xffffff,0xe6bea1,1.7));
  const sun=new T.DirectionalLight(0xfff1d1,1.6);sun.position.set(4,6,6);scene.add(sun);
  const draw=()=>renderer.render(scene,cam);
  function reset(){root.rotation.set(-.11,-.28,.055,'YXZ');root.scale.setScalar(1);draw()}
  const turn=(x,y)=>{root.rotation.y+=x;root.rotation.x+=y;draw()};
  canvas.tabIndex=0;canvas.setAttribute('aria-label','拖动或使用方向键旋转礼物');
  let drag;
  canvas.onpointerdown=e=>{
   if(!e.isPrimary)return;
   canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});
   drag=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return;
   const k=2*Math.PI/canvas.clientWidth;
   turn((e.clientX-drag[0])*k,(e.clientY-drag[1])*k);drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{const d={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowDown:[0,.22],ArrowUp:[0,-.22]}[e.key];if(d){e.preventDefault();turn(...d)}};
  function mesh(geo,col,x=0,y=0,z=0){
   const m=new T.Mesh(geo,typeof col==='object'?col:new T.MeshStandardMaterial({color:col,roughness:.45}));
   m.position.set(x,y,z);root.add(m);return m;
  }
  const box=(w,h,d,...args)=>mesh(new T.BoxGeometry(w,h,d),...args);
  const ring=(r,t,...args)=>mesh(new T.TorusGeometry(r,t,12,64),...args);
  function round(w,h,d,r,...args){
   const s=new T.Shape(),x=w/2,y=h/2;
   s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);
   s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
   return mesh(new T.ExtrudeGeometry(s,{depth:d,bevelThickness:.018,bevelSize:.018,bevelSegments:3}),...args);
  }
  function print(w,h,z,paint,back=false){
   const a=document.createElement('canvas');a.width=960;a.height=Math.round(960*h/w);
   const c=a.getContext('2d');c.scale(960/w,960/w);paint(c);
   const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),0,0,z);
   if(back)m.rotation.y=Math.PI;
  }
  function loadGift(name){
   for(const m of root.children){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}root.clear();
   const navy='#153646',gold='#c7974a',cream='#fff1ca',coral='#d85b48';
   if(name.includes('徽章')){
    round(2.66,1.78,.23,.29,gold,0,-.08,-.17);round(2.54,1.66,.12,.24,navy,0,-.08,.08);
    round(.91,.36,.18,.09,gold,-.28,.86,-.1);round(.47,.2,.14,.05,coral,.81,.86,-.04);
    round(2.45,.58,.04,.04,'#327882',0,-.16,.22);
    for(const [r,d,col,z] of [[.69,.18,gold,.36],[.58,.1,navy,.5],[.43,.08,'#346580',.59],[.3,.06,'#142936',.66]])
     mesh(new T.CylinderGeometry(r,r,d,64),col,-.15,-.07,z).rotation.x=Math.PI/2;
    ring(.46,.022,cream,-.15,-.07,.65);mesh(new T.SphereGeometry(.09,20,16),cream,-.28,.06,.69);
    round(.32,.18,.045,.04,cream,.87,.41,.21);
    box(1.74,.06,.07,gold,0,0,-.29);for(const x of [-.84,.84])round(.2,.31,.12,.045,gold,x,0,-.32);
   }else if(name.includes('书签')){
    round(1.08,2.28,.055,.13,'#e98776',0,-.22,-.035);
    for(const x of [-.24,.24]){
     const m=mesh(new T.SphereGeometry(1,32,20),cream,x,.96,0);m.scale.set(.19,.59,.08);m.rotation.z=-x;
     const a=mesh(m.geometry,coral,x,.99,.065);a.scale.set(.086,.39,.035);a.rotation.z=-x;
     mesh(new T.SphereGeometry(.043,16,12),navy,x,.33,.08);
    }
    mesh(new T.SphereGeometry(.055),cream,0,.21,.08);
    print(.92,.89,.05,c=>{c.fillStyle='#fff2dc';c.fillRect(0,0,1,1);c.fillStyle=navy;c.textAlign='center';c.font='bold .15px serif';c.fillText('汐 見 町',.46,.64);c.fillStyle=coral;c.fillRect(.12,.74,.68,.018)});
    ring(.11,.025,gold,0,-1.1,.075);
   }else if(name.includes('挂件')){
    ring(.27,.044,gold,0,1.23,0);ring(.13,.032,gold,0,.88,0);
    mesh(new T.SphereGeometry(.89,48,32,0,Math.PI*2,0,Math.PI/2),'#56c5d8',0,-.06,0);
    for(let i=0;i<7;i++){
     const x=(i-3)*.22;
     mesh(new T.TubeGeometry(new T.CatmullRomCurve3([0,1,2,3,4].map(j=>new T.Vector3(x+.065*Math.sin(i+j*1.8),-.04-j*(.24+.05*(i%2)),.1*Math.cos(i)))),28,.052,9),i%2?'#7eaddc':'#8edccc');
    }
    for(const x of [-.25,.25])mesh(new T.SphereGeometry(.048),navy,x,.23,.8);
   }else{
    const w=3.12,h=2.46;
    box(w,h,.052,cream);
    print(w,h,.027,c=>{
     c.fillStyle='#fff9e9';c.fillRect(0,0,w,h);c.drawImage(art(name.includes('水母'),name!=='初遇照片'),.12,.12,2.88,1.88);
     c.fillStyle=navy;c.font='bold 0.14px serif';c.fillText('汐 見 町  ·  六月',.18,2.29);c.fillStyle=coral;c.fillText('Mio',2.59,2.29);
    });
    print(w,h,-.027,c=>{
     c.fillStyle='#fff4d9';c.fillRect(0,0,w,h);c.fillStyle='#d5c7ac';for(let i=0;i<4;i++)c.fillRect(.26,.92+i*.33,2.59,.009);
     c.strokeStyle=coral;c.lineWidth=.019;c.strokeRect(2.44,.18,.43,.49);c.fillStyle=coral;c.font='0.19px serif';c.fillText('汐',2.56,.49);
     c.fillStyle=navy;c.font='0.16px KaiTi,serif';c.fillText(name.includes('寄语')?'下一张，也一起拍吧。':'六月  ·  汐见町',.29,1.18);c.fillText('夏川 澪',2,1.83);
    },true);
   }
   reset();
  }
  return {canvas,loadGift,reset,turn};
 }
 function gifts(list,items){
  const panel=$('#displayCase');panel.replaceChildren();
  const all=Object.values(items||{});
  if(!all.length){
   el(panel,'div','emptyArt').style.backgroundImage='url('+art(false,false).toDataURL()+')';
   el(panel,'b','','还空着的位置');el(panel,'small','','收到礼物后，可以在这里翻看它的正反面。');return;
  }
  viewer??=stage();
  const title=el(panel,'b','giftTitle');panel.append(viewer.canvas);
  el(panel,'small','','拖动旋转 · 方向键微调');
  const controls=el(panel,'div','rotations');
  button(controls,'↶  左转',()=>viewer.turn(-.45,0));button(controls,'翻面',()=>viewer.turn(Math.PI,0));button(controls,'右转  ↷',()=>viewer.turn(.45,0));button(controls,'复位',viewer.reset);
  const buttons=all.map(([name,grade,pts],i)=>{
   const b=button(list,'',()=>{
    selected=name;viewer.loadGift(name);title.textContent=name;
    buttons.forEach(v=>v.setAttribute('aria-pressed',String(v===b)));
   });b.className='giftItem';el(b,'span','giftNo',String(i+1).padStart(2,'0'));
   const d=el(b,'span');el(d,'b','',name);el(d,'small','',grade+'　·　底片 +'+pts);return b;
  });
  buttons[Math.max(0,all.findIndex(a=>a[0]===selected))].click();
 }
 const icons={
  聊天:['#10b769','M3 11a9 8 0 1 1 5 7L3 20l1.6-4.4A8 8 0 0 1 3 11 M8 11h.3m3.7 0h.3m3.7 0h.3'],
  地图:['#408add','M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'],
  相机:['#40586b','M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
  相册:['#e97779','M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8h.2'],
  日历:['#d65d49','M4 6h16v15H4z M8 3v5m8-5v5M4 11h16 M9 15h1m4 0h1'],
  探索:['#087f89','M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16 7l-2 7-6 3 2-7z'],
  天气:['#eea033','M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'],
  备忘录:['#947ac5','M5 3h14v18H5z M9 8h6m-6 4h6m-6 4h4']
 };
 function appIcon(parent,name){
  const [color,path]=icons[name],b=button(parent,'',()=>mobile(name));
  b.style.setProperty('--tile',color);
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  el(b,'span','',name);
  if(name==='聊天'&&$('#phone').classList.contains('has-news'))b.className='newChat';
 }
 let wallpaper;
 function page(app){
  const phone=$('#mobile');
  phone.querySelector('.zoomPhoto')?.remove();
  phone.dataset.page=app||'首页';$('#composer').replaceChildren();$('#screen').scrollTop=0;
  $('#app').textContent=app==='聊天'?'夏川澪':app||'汐见町';
  if(!app){
   wallpaper??=art(false,false).toDataURL();
   phone.style.setProperty('--harbour','url('+wallpaper+')');
  }
 }
 function chat(body,flags,n,tier,shots){
  const composer=$('#composer'),choose=historyLog.find(h=>h.key==='glass_msg');
  const first=!!ledger.photo||key==='glass_night'||key==='glass_msg'||!!choose||n.day>=2;
  const second=flags.d2Message||key==='d2_night'||n.day>=3||key==='finish';
  const trim=s=>s.replace(/^“|”$/g,'');
  const scroll=()=>requestAnimationFrame(()=>{body.scrollTop=body.scrollHeight});
  function bubble(mine,text,pic){
   const row=el(body,'div','msg'+(mine?' mine':''));
   if(mine)el(row,'span','avatar','我');
   else{const img=el(row,'img','avatar');img.alt='夏川澪';img.src=portraits[0]}
   if(pic){
    const thumb=el(row,'button','attachment'),img=el(thumb,'img','sharedPhoto');
    img.alt=text;img.src=pic;
    thumb.onclick=()=>{
     const zoom=el($('#mobile'),'button','zoomPhoto');zoom.setAttribute('aria-label','收起照片');
     zoom.append(img.cloneNode());zoom.onclick=()=>{zoom.remove();thumb.focus()};zoom.focus();
    };
   }
   else el(row,'div','bubble',text);
  }
  const local=flags.localChat||[];
  function saved(day){for(const m of local)if(m.day===day)bubble(true,m.text)}
  if(!first){
   el(body,'div','chatTime','和夏川澪的聊天记录会出现在这里');
   el(composer,'div','waitMsg','等待澪的第一条消息');return;
  }
  el(body,'div','chatTime','第一天　20:16');
  if(shots.first)bubble(false,'你拍的第一天',shots.first);
  bubble(false,nodes.glass_night.text.split('“').pop().replace(/”$/,''));
  saved(0);
  if(key!=='glass_night'){
   bubble(false,trim(nodes.glass_msg.text));
   saved(.5);
   const answer=nodes.glass_msg.choices[choose?.i]?.label||reply;
   if(answer)bubble(true,trim(answer));
  }
  saved(1);
  if(second){
   el(body,'div','chatTime','第二天　21:40');
   if(shots.second)bubble(false,'你拍的第二天',shots.second);
   bubble(false,nodes.d2_night.text.split('“').pop().replace(/”$/,''));
  }
  saved(2);
  if(key==='finish'){
   el(body,'div','chatTime',tier==='good'?'第二年　08:02':tier==='mid'?'九月':'夏末');
   bubble(false,tier==='good'?'第三十一张，不许迟到。':tier==='mid'?'明信片已寄出，记得查收！':'谢谢你这个夏天陪我拍照。');
  }
  saved(3);
  if(key==='glass_night'){
   button(composer,'查看下一条消息',()=>{visit('glass_msg');mobile('聊天')});
  }else if(key==='glass_msg'){
   const replies=el(composer,'div','quickReplies');
   el(replies,'small','','选择回复，决定明天的约定');
   nodes.glass_msg.choices.forEach((c,i)=>button(replies,trim(c.label),()=>{
    if(key!=='glass_msg')return;
    $('#mobile').close();select(i);
   }));
  }
  const form=el(composer,'form','sendRow'),field=el(form,'input');
  field.placeholder='发消息…';field.setAttribute('aria-label','发送游戏内消息');field.maxLength=160;field.autocomplete='off';
  const submit=el(form,'button','','发送');submit.disabled=true;
  field.oninput=()=>submit.disabled=!field.value.trim();
  form.onsubmit=e=>{
   e.preventDefault();const text=field.value.trim();if(!text)return;
   const day=key==='finish'?3:second?2:key==='glass_night'?0:key==='glass_msg'?0.5:1;
   flags.localChat=[...(flags.localChat||[]),{day,text}].slice(-80);
   bubble(true,text);field.value='';submit.disabled=true;save();scroll();field.focus();
  };
  scroll();
 }
 return {gifts,appIcon,page,chat};
})();
