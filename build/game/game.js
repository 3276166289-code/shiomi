const $=s=>document.querySelector(s), nodes=story.nodes;
const SAVE_KEY='shiomi_save_v2', OLD_KEY='shiomi_save_v1';
const GOOD_END=story.endThresholds.good;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const ALBUM_PAST=['卖花的阿姨','送冰的小哥','巷口的橘猫','邮筒和绣球花','雨棚下的自行车','早点铺的蒸笼','旧书店的窗','晾在阳台的床单','车站前的长椅','海边的小螃蟹','风铃和屋檐','冰淇淋车','放学的小学生','渔船进港','面包店的纸袋','电影院的旧海报','绣球花盆栽','邻家的柴犬','黄昏的电线杆','水族馆的企鹅','夏祭的灯笼','最后一班电车'];
const ACT_NAMES=['旧书店','电影院','雨天餐厅','水族馆','防波堤','夏日祭'];
let key,score,points,tickets,unlocked,ledger,historyLog,delta,receipt;
let surprise,sent,photos,reply,album,beat;
let justChose=false,continuing=false,cardLog=[],pendingShutter=false,chooseNote='';
function save(){
 try{
  const ex=typeof explore==='undefined'?null:explore;
  localStorage.setItem(SAVE_KEY,JSON.stringify({v:2,key,score,points,tickets,unlocked,ledger,historyLog,delta,receipt,surprise,sent,reply,album,beat,explore:ex}));
 }catch(e){}
}
function load(){
 try{
  let s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
  if(!s){ // 旧版存档迁移（v1 没有 album / beat）
   const o=JSON.parse(localStorage.getItem(OLD_KEY)||'null');
   if(o&&nodes[o.key])s=Object.assign({},o,{v:2,album:o.album||{},beat:o.beat||{}});
  }
  return s&&nodes[s.key]?s:null;
 }catch(e){return null}
}
function resetState(){
 surprise=sent=reply='';photos=[];
 score=story.initial;points=tickets=0;unlocked=false;ledger={};historyLog=[];
 album={};beat={};justChose=false;continuing=false;cardLog=[];pendingShutter=false;chooseNote='';
 show.last=null;show.ctx='';
 if(typeof explore!=='undefined')explore={visits:{},claims:{},maxDate:0};
}
function start(){resetState();visit(story.start)}
function resume(){
 const s=load();
 if(!s){start();return false}
 try{
  ({key,score,points,tickets,unlocked,ledger,historyLog,delta,receipt,surprise,sent,reply}=s);
  ledger=ledger||{};historyLog=historyLog||[];photos=[];album=s.album||{};beat=s.beat||{};
  justChose=false;continuing=false;cardLog=[];chooseNote='';show.last=null;show.ctx='';
  if(typeof explore!=='undefined'&&s.explore)explore=Object.assign({visits:{},claims:{},maxDate:0},s.explore);
  show();
  $('#hint').textContent='已继续上次的进度。';
  setTimeout(()=>{if($('#hint').textContent==='已继续上次的进度。')$('#hint').textContent=''},2600);
  return true;
 }catch(e){start();return false}
}
function award(id){
 if(!id)return '';
 if(ledger[id])return '这份回忆已收藏，这一卷不重复计分。';
 const gift=id==='photo'?(score>=31?['手写寄语照片','珍藏',8]:score>=26?['双人纪念照','精美',6]:['初遇照片','普通',4]):
 id==='date'?(score>=46?['手绘相机徽章','珍藏',8]:score>=36?['兔耳书签','精美',6]:null):
 score>=56?['水母挂件','珍藏',8]:score>=40?['水母明信片','精美',6]:null;
 if(!gift)return id==='date'?'“下次碰面就站着别动，换我来找你！”':'';
 ledger[id]=gift;points+=gift[2];
 return (id==='date'?'“手伸出来！我做了两个，咱们一人一个。”\n':id==='jelly'?'“喏，送你一只带得走的水母。”\n':'')+'收到「'+gift[0]+'」 · '+gift[1]+'　底片 +'+gift[2];
}
function actIdx(k=key){const m=String(k).match(/^(?:t|test)([3-8])/);return m?+m[1]:0}
function albumAdd(p){
 if(!p||!p.n)return;
 const n=nodes[key],b=n.beat||beat||{};
 album[p.n]={n:p.n,title:p.title,caption:p.caption,key:key,place:b.place||(actIdx(key)?'':(/^glass|^shadow|^date/.test(key)?'商业街':'')),time:b.time||''};
}
function visit(k,d=0){
 key=k;delta=d;
 const n=nodes[k];
 score=Math.min(100,score+d);
 receipt=award(n.gift);
 if(n.beat)beat={...n.beat};
 if(n.photo){albumAdd(n.photo);pendingShutter=true}
 show();
}
function select(i){
 const c=nodes[key].choices[i];
 historyLog.push({key,score,i,surprise,sent,reply,album:{...album},beat:{...beat}});
 justChose=true;continuing=false;chooseNote=deltaText(c.delta);
 visit(c.next,c.delta);
}
function deltaText(d){return d>=10?'她笑出了声，往你这边靠近了半步。':d>=7?'她认真地点了点头。':d>=4?'她跟着你的话，轻轻笑了一下。':'她歪了歪头，没说什么。'}
function unlock(){if(unlocked)return true;if(points<1)return false;points--;unlocked=true;return true}
function buy(){if(!unlocked||points<3)return false;points-=3;tickets++;return true}
function rewind(j,i){
 const old=historyLog[j];if(!unlocked||!tickets||!old||!nodes[old.key].choices[i]||old.i===i)return false;
 tickets--;surprise=old.surprise;sent=old.sent;reply=old.reply;score=old.score;key=old.key;
 album=old.album?{...old.album}:{};beat=old.beat?{...old.beat}:{};
 historyLog.length=j;continuing=false;justChose=false;
 select(i);return true;
}
function ending(x){
 const good=x>=GOOD_END;
 return good?['结局 · 第二个夏天','第二年，澪把相机架在同一扇窗前。她牵起你的手，笑着说：“第三十一张，换咱们俩一起拍。”','《汐见町的夏天》三十张，满页。第三十一张放不下，却也拍成了。 · 这个夏天的好感 '+x]
 :['结局 · 孤独终老','后来，你们偶尔互寄明信片，渐渐只剩新年问候。你终身未婚。白发苍苍那天，你在旧相册里翻到她发来的第一张照片，想起那个两个人都在让路的下午。','《汐见町的夏天》停在第三十张，第三十一页一直空着。 · 这个夏天的好感 '+x];
}
// 只调换显示位置，存档、回看与分支选择仍使用原始索引。
function choiceOrder(k){
 const n=nodes[k],ids=n.choices.map((_,i)=>i);
 if(n.scored){
  let seed=17;
  for(const ch of k)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
  for(let i=ids.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const j=Math.floor(seed/4294967296*(i+1));
   [ids[i],ids[j]]=[ids[j],ids[i]];
  }
 }
 return ids;
}
function button(box,text,fn){
 if(box&&box.id==='options')return ticket(box,text,fn)
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;box.append(b);return b
}
function ticket(box,text,fn){
 const i=box.children.length,b=document.createElement('button'),t=document.createElement('span'),idx=document.createElement('span'),label=document.createElement('span'),hl=document.createElement('span'),arrow=document.createElement('span');
 b.type='button';b.className='ticket-wrap t'+(i%3+1);t.className='ticket';
 idx.className='idx';idx.setAttribute('aria-hidden','true');idx.textContent=String(i+1).padStart(2,'0');
 label.className='label';hl.className='hl';hl.textContent=text.replace(/\s*▸\s*$/,'');label.append(hl);
 arrow.className='arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='›';
 t.append(idx,label,arrow);b.append(t);b.onclick=fn;box.append(b);return b
}
function hud(){
 const b=$('#scoreVal')||$('main b');if(b)b.textContent=score;
 const aff=$('.hud-aff');if(aff)aff.dataset.score=score;
 $('#balance').textContent='底片 '+points+'　重拍 '+tickets;
 $('#map').textContent=unlocked?'翻回相册':'翻回相册 · 解锁需 1 底片';
 $('#map').disabled=!unlocked&&!points;
 save()
}
function echoOf(n){const e=n&&n.echo;if(!e||!e.when||!e.when.gift)return '';return (sent&&surprise===e.when.gift)?e.text:''}
function showPhoto(p){
 const el=$('#photoCard');if(!el)return;
 if(!p){el.hidden=true;return}
 el.hidden=false;
 el.querySelector('.pc-no').textContent=p.no||('第 '+p.n+' 张');
 el.querySelector('.pc-page').textContent=p.page||(Math.min(p.n,30)+' / 30');
 el.querySelector('.pc-title').textContent='《'+p.title+'》';
 el.querySelector('.pc-cap').textContent=p.caption;
 el.dataset.n=p.n;
 el.classList.remove('flip');void el.offsetWidth;el.classList.add('flip');
}
function beatLine(n){
 const el=$('#beat');if(!el)return;
 const b=n.beat;
 if(!b){el.hidden=true;el.textContent='';return}
 el.hidden=false;
 el.textContent=(n.photo?'第 '+n.photo.n+' 张　·　':'')+b.time+'　·　'+b.place;
}
function show(){
 const n=nodes[key],end=key==='finish';
 clearTimeout(show.timer);clearInterval(show.typer);show.typer=null;
 const chained=continuing;continuing=false;
 const chose=justChose;justChose=false;
 const nr=computeRoom(),stg=n.stage||'',ctx=nr+'|'+stg;
 const msgWait=key.endsWith('_msg')&&!reply;
 const restart=!chained||!!n.choices||!!n.beat||!!n.photo||end||!!n.gift||msgWait||ctx!==show.ctx;
 if(restart){cardLog=[];show.last=null;show.ctx=ctx}
 else if(show.last){cardLog.push(show.last);if(cardLog.length>2)cardLog.shift()}
 hud();
 $('main').className=n.night?'night':n.cafe?'cafe':n.brief?'brief':'';
 const m=key.match(/^(?:t|test)([3-8])/);
 $('main h1').textContent=end?'夏日终章':n.brief&&m?('第三次约会 · '+ACT_NAMES[m[1]-3]):n.brief?'第三次约会 · '+nodes[key.split('_')[0]].speaker.split(' · ').pop():dateIndex()?'第二次约会 · 再见面':'第一次约会 · 拍照的人';
 $('em').textContent='';
 const [name,line,note]=end?ending(score):[n.speaker,n.text];
 const echo=echoOf(n);
 const full=echo?line+'\n'+echo:line;
 $('strong').textContent=name;
 // 对话流：之前的句子淡出保留在上方，当前句逐字显示
 const logEl=$('#log');
 if(logEl){logEl.replaceChildren();for(const l of cardLog){const d=document.createElement('div');d.className='prev';const s=document.createElement('b');s.textContent=l.name;d.append(s);d.append('　'+l.text);logEl.append(d)}}
 const p=$('.poster-body>p');p.replaceChildren();
 const sr=document.createElement('span');sr.className='sr';sr.textContent=full;
 const tw=document.createElement('span');tw.className='tw';tw.setAttribute('aria-hidden','true');
 p.append(sr,tw);p.dataset.full=full;
 show.last={name,text:line};
 $('#gift').textContent='';
 if(end)$('#gift').textContent=note||'';
 else $('#gift').textContent=receipt;
 if(key==='date_end'&&surprise&&!sent)$('#gift').textContent+='  打开背包可送出惊喜。';
 if(key==='date_end'&&sent)$('#gift').textContent+='  '+sent;
 const news=!!(n.night&&!end),phone=$('#phone');phone.classList.toggle('has-news',news);phone.setAttribute('aria-label',news?'打开手机（有新消息）':'打开手机');
 gameScene();
 // 入场卡 / 照片卡
 beatLine(n);
 if(end)showPhoto(score>=GOOD_END?{n:31,no:'第 31 张',page:'31 / 30 · 多出来的那一张',title:'第三十一张',caption:'第二年，同一扇窗前。她牵起你的手：“第三十一张，换咱们俩一起拍。”'}:{n:31,no:'第 31 页',page:'30 / 30 · 第 31 页空白',title:'空着的那一页',caption:'这本相册只能放三十张。空着的那一页，后来一直没等到照片。'});
 else if(n.photo)showPhoto(n.photo);else showPhoto(null);
 if(pendingShutter){pendingShutter=false}
 // 选项
 const box=$('#options');box.replaceChildren();
 if(n.choices)n.choices.forEach((c,i)=>button(box,c.label,()=>select(i)));
 else if(msgWait){
  for(const answer of ['“好啊，明天下午三点见！”','“成交！这次换我提前占座。”'])button(box,answer,()=>{reply=answer;continuing=false;visit(n.next)})
 }else if(n.next)button(box,key==='date_end'?'第三次约会 · 去旧书店  ▸':'继续  ▸',()=>advancing());
 else button(box,'打开背包 · 查看回忆',bag);
 const sel=$('#sel');if(sel)sel.textContent=box.children.length>1?'你的回应':'下一步';
 const stamp=$('#stamp');if(stamp)stamp.textContent='　'+(end?'终章 / 夏末':n.beat?(n.photo?'第 '+n.photo.n+' 张':n.beat.time):(['DAY 01 / 16:30','DAY 02 / 15:00','DAY 03 / 18:10'][dateIndex()]||'DAY 01 / 16:30'));
 // 批注：只在做出选择后出现
 if(chose&&chooseNote){$('#hint').textContent=chooseNote;clearTimeout(show.note);show.note=setTimeout(()=>{if($('#hint').textContent===chooseNote)$('#hint').textContent=''},1900);chooseNote=''}
 // 逐字 + 自动连播
 const typing=!reduceMotion&&!window.__typeoff&&full.length>0;
 if(typing){
  let i=0;tw.textContent='';
  show.typer=setInterval(()=>{
   i++;tw.textContent=full.slice(0,i);
   if(i>=full.length){clearInterval(show.typer);show.typer=null;armAuto(700)}
  },24);
 }else{tw.textContent=full;armAuto(650)}
}
function armAuto(delay){
 clearTimeout(show.timer);
 const n=nodes[key];
 if(window.__auto===false)return;
 if(key==='finish'||!n||n.choices||!n.next)return;
 if(key.endsWith('_msg')&&!reply)return;
 show.timer=setTimeout(autoNext,delay);
}
function autoNext(){
 if((typeof walk!=='undefined'&&walk.on)||inspecting||document.querySelector('dialog[open]')){show.timer=setTimeout(autoNext,420);return}
 const n=nodes[key];if(!n||n.choices||!n.next)return;
 advancing();
}
function finishType(){
 if(!show.typer)return false;
 clearInterval(show.typer);show.typer=null;
 const tw=$('.poster-body>p .tw'),p=$('.poster-body>p');if(tw&&p)tw.textContent=p.dataset.full||'';
 return true;
}
function advancing(){
 const n=nodes[key];if(!n||!n.next||n.choices)return;
 clearTimeout(show.timer);clearInterval(show.typer);show.typer=null;
 continuing=true;visit(n.next);
}
function advance(){
 if(document.querySelector('dialog[open]'))return;
 if(typeof walk!=='undefined'&&walk.on)return;
 if(finishType()){armAuto(750);return}
 const n=nodes[key];if(!n||n.choices||!n.next)return;
 if(key.endsWith('_msg')&&!reply)return;
 advancing();
}
document.addEventListener('click',e=>{
 if(e.target.closest('button,a,input,dialog,#tools,canvas,label,summary'))return;
 if(document.querySelector('dialog[open]'))return;
 advance();
});
document.addEventListener('keydown',e=>{
 if(e.code!=='Space'&&e.code!=='Enter')return;
 const a=document.activeElement;if(a&&/^(BUTTON|A|INPUT|TEXTAREA|SUMMARY)$/.test(a.tagName))return;
 if(document.querySelector('dialog[open]'))return;
 if(typeof walk!=='undefined'&&walk.on)return;
 e.preventDefault();advance();
});
// 与相册共用的确认卡。仅确认按钮可以执行操作，关闭始终视为取消。
const albumAsk=(()=>{
 const panel=$('#albumPrompt'),cancel=$('#apCancel'),accept=$('#apAccept');
 let action=null;
 function settle(ok){
  if(!panel.open)return;
  const run=action;
  action=null;
  panel.close();
  if(ok&&run)run();
 }
 cancel.onclick=$('#apClose').onclick=()=>settle(false);
 accept.onclick=()=>settle(true);
 panel.oncancel=e=>{e.preventDefault();settle(false)};
 panel.onclick=e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)settle(false);
 };
 return (kind,run,choice='')=>{
  if(panel.open)return;
  const data={
   restart:['新的一页','重新开始这个夏天？','当前存档会被覆盖，剧情进度、相册照片和收到的礼物都会清空。此操作无法撤销。','继续游戏','重新开始'],
   unlock:['底片 × 1','翻开走过的那几页？','使用 1 枚底片解锁剧情回顾。本轮游戏中，你可以随时免费翻看已走过的分支。','返回背包','解锁相册'],
   rewind:['重拍 × 1','换一个回答？','将使用 1 次重拍，回到这次选择。之后的剧情、好感和相册记录将按新路线重新计算。','保留原选项','重拍这一幕']
  }[kind];
  panel.dataset.kind=kind;
  [$('#apTag').textContent,$('#apTitle').textContent,$('#apText').textContent,cancel.textContent,accept.textContent]=data;
  $('#apChoice').hidden=!choice;
  $('#apChoice').textContent=choice;
  action=run;
  panel.showModal();panel.scrollTop=0;
  cancel.focus({preventScroll:true});
 };
})();
function openMap(){
 const showMap=()=>{
  if(!unlock())return;
  $('#pack').close();draw();$('dialog').showModal();
 };
 if(unlocked)showMap();
 else if(points>=1)albumAsk('unlock',showMap);
}
function draw(){
 hud();const wallet=$('#wallet'),tree=$('#tree');tree.replaceChildren();
 wallet.textContent='底片 '+points+'　重拍 '+tickets+' 次　';
 button(wallet,'3 底片换 1 次重拍',()=>{buy();draw()}).disabled=points<3;
 const info=document.createElement('p');info.textContent='已收礼物　'+Object.values(ledger).map(x=>x[0]).join(' · ')+'。相册已入册 '+Object.keys(album).length+' 张。深色是这次走过的路；点其他分支花 1 次重拍，之后的剧情将重走。';wallet.append(info);
 historyLog.forEach(({key:k,i},j)=>{
  const row=document.createElement('div');row.textContent='◆ '+(j+1)+'　'+nodes[k].text;row.append(document.createElement('br'));
  choiceOrder(k).forEach(index=>{const c=nodes[k].choices[index];
   const b=button(row,c.label,()=>albumAsk('rewind',()=>{
    $('dialog').close();rewind(j,index);
   },c.label));
   if(i===index)b.className='chosen';b.disabled=i===index||!tickets
  });tree.append(row)
 })
}
$('#close').onclick=()=>$('dialog').close();$('#map').onclick=openMap;
$('#restart').onclick=()=>albumAsk('restart',()=>start());
function note(box,text){const row=document.createElement('p');row.textContent=text;box.append(row)}
function bag(){
 hud();const gifts=$('#collection'),slot=$('#surprise');gifts.replaceChildren();slot.replaceChildren();
 for(const [name,quality,value] of Object.values(ledger))note(gifts,name+'　·　'+quality+'　+'+value+' 点');
 if(!Object.keys(ledger).length)note(gifts,'还没有收到礼物。第一份回忆会在今晚到达。');
 if(sent)note(slot,'已送出 · '+surprise+'　'+sent);
 else if(nodes[key].brief||key==='finish')note(slot,surprise?'已保留 · '+surprise:'本次约会已结束。');
 else{
 note(slot,surprise?'已准备 · '+surprise:'选一件，在第二幕分别前送给澪。');
 for(const name of ['手绘兔子卡片','折纸相机'])button(slot,name,()=>{surprise=name;bag()}).disabled=surprise===name;
 if(surprise&&key==='date_end')button(slot,'送给澪',()=>{
 sent=surprise==='折纸相机'?'澪举起纸相机。“看这里！咔嚓，我也拍到你啦！”':'澪晃了晃卡片。“太好啦，它可以住进我的相机包了！”';
 $('#pack').close();show()
 })
 }
 if(!$('#pack').open)$('#pack').showModal()
}
$('#bag').onclick=bag;$('#exitbag').onclick=()=>$('#pack').close();
/* ===== 手机 ===== */
const DAY_PLAN=[
 [1,'DAY 01','16:30','商业街 · 拍照的人'],[1,'DAY 01','20:16','家中 · 她的消息'],
 [2,'DAY 02','15:00','咖啡店 / 甜品店 · 次日之约'],[2,'DAY 02','16:10','商业街 · 并排的影子'],
 [3,'DAY 03','13:40','旧书店 · 第 25 张'],[3,'DAY 03','15:20','电影院 · 第 26 张'],[3,'DAY 03','16:50','雨天餐厅 · 第 27 张'],[3,'DAY 03','18:20','水族馆 · 第 28 张'],[3,'DAY 03','19:20','防波堤 · 第 29 张'],[3,'DAY 03','20:10','夏日祭 · 第 30 张']];
function planCursor(){
 if(key==='finish')return DAY_PLAN.length;
 if(dateIndex()===0)return (key.endsWith('_night')||key.endsWith('_msg'))?1:0;
 if(dateIndex()===1)return (key==='date_walk'||key==='date_end')?3:2;
 const a=actIdx();return 4+Math.max(0,(a||3)-3);
}
function albumCard(n,title,cap,empty){
 const d=document.createElement('div');d.className='acard'+(empty?' empty':'');
 const no=document.createElement('b');no.textContent=n===31?'第 31 张':'第 '+String(n).padStart(2,'0')+' 张';
 const tt=document.createElement('span');tt.textContent=empty?'？？':title;
 d.append(no,tt);
 if(!empty)d.onclick=()=>{const v=$('#albumView');if(v)v.textContent='第 '+n+' 张《'+title+'》\n'+(cap||'')};
 return d;
}
function mobile(app=''){
 const apps=$('#apps'),body=$('#screen'),n=nodes[key],route=historyLog.find(x=>x.key==='invite');
 const glass=route?.i===0,place=glass?'咖啡店':'甜品店',prefix=glass?'glass':'shadow';
 const arrived=(!!route&&(n.night||!!reply||/^(cake|cafe|date)_/.test(key)||n.brief||key==='finish'));
 const asked=arrived&&!key.endsWith('_night'),later=n.brief||key==='finish';
 const a3=actIdx();
 const venue=later?(key==='finish'?'夏日祭':a3?ACT_NAMES[a3-3]:nodes[key.split('_')[0]].speaker.split(' · ')[1]):n.night?'家中':n.cafe?'咖啡店':key.startsWith('cake_')?'甜品店':'商业街';
 apps.replaceChildren();body.replaceChildren();$('#home').hidden=!app;
 $('#app').textContent=app||'汐见町 · '+venue;
 if(!app){
  for(const [icon,name] of [['✉','聊天'],['⌖','地图'],['◉','相机'],['▧','相册'],['▦','日历'],['✦','探索'],['☀','天气'],['✎','备忘录']])button(apps,icon+'　'+name,()=>mobile(name))
 }else if(app==='聊天'){
  if(!arrived)note(body,'暂无新消息。');
  else{
   note(body,'澪　20:16\n'+nodes[prefix+'_night'].text);
   if(asked)note(body,nodes[prefix+'_msg'].text);
   if(reply)note(body,'我　'+reply);
   if(a3)note(body,'澪　22:40\n到家啦。今天拍了六张，一张都舍不得挑。明天再给你看相册。');
   if(key==='finish')note(body,'澪　第二天 08:02\n第三十一张，不许迟到。');
   if(!reply&&asked)button(body,'回到剧情回复',()=>$('#mobile').close());
   if(!asked&&!a3)note(body,'（继续剧情，她会发来新的消息。）');
  }
 }else if(app==='地图'){
  const stops=[['咖啡店 喫茶 凪','cafe',2],['甜品店 洋菓子店 はな','cake',2],['旧书店 汐见书房','books',4],['电影院 潮见电影院','cinema',5],['雨天餐厅 食堂 みなと','diner',6],['水族馆 潮见水族馆','aqua',7],['防波堤','sea',8],['夏日祭','fest',9]];
  const ex=typeof explore==='undefined'?{visits:{}}:explore;
  const cur=planCursor();
  note(body,'当前位置 · '+venue+'\n商业街入口 → 咖啡店 / 甜品店 / 旧书店 / 电影院 / 雨天餐厅 → 水族馆 → 防波堤 → 夏日祭');
  const list=document.createElement('div');list.className='maplist';
  for(const [label,k,di] of stops){
   const story=cur>di||key==='finish',hit=!!ex.visits[k];
   const row=document.createElement('p');row.textContent=(story||hit?'✓ ':'○ ')+label+(venue&&label.startsWith(venue)?'　· 这里':'');
   list.append(row);
  }
  body.append(list);
  note(body,'室内已到访 '+Object.keys(ex.visits).length+' 间（自由漫游时走近店门按 R 进入）。');
  note(body,'西端地标 · 汐见湾摩天轮 & 登乘广场（自由漫游出西街，沿星见横丁穿过拱门即到；北侧可按汐见湾通り去落客环岛）。');
 }else if(app==='相机'){
  if(!canvas.width)note(body,'正在准备相机。');
  else{
   const pic=document.createElement('img');pic.src=canvas.toDataURL('image/jpeg',.9);body.append(pic);
   button(body,'收藏当前取景',()=>{if(!photos.some(p=>p.src===pic.src))photos.push({src:pic.src,name:'街拍 · '+(names[room]||'汐见町')});mobile('相册')})
  }
 }else if(app==='相册'){
  note(body,'《汐见町的夏天》　'+(Object.keys(album).length+(key==='finish'&&score>=GOOD_END?1:0))+' / 30'+(key==='finish'&&score>=GOOD_END?' ＋ 第 31 张':''));
  const grid=document.createElement('div');grid.className='album-grid';
  for(let i=1;i<=22;i++)grid.append(albumCard(i,ALBUM_PAST[i-1],'遇见你之前，这个夏天已经装了大半本。',false));
  for(let i=23;i<=30;i++){const a=album[i];grid.append(a?albumCard(i,a.title,a.caption,false):albumCard(i,'？？','',true))}
  if(key==='finish'&&score>=GOOD_END)grid.append(albumCard(31,'第三十一张','第二年，同一扇窗前。第三十一张，换咱们俩一起拍。',false));
  body.append(grid);
  const view=document.createElement('p');view.id='albumView';view.textContent='点一张照片，看看背面写了什么。';body.append(view);
  if(photos.length){note(body,'我的街拍');for(const p of photos){const pic=document.createElement('img');pic.src=p.src;pic.alt=p.name;body.append(pic)}}
 }else if(app==='日历'){
  const cur=planCursor();let lastDay=0;
  DAY_PLAN.forEach(([d,tag,time,what],idx)=>{
   if(d!==lastDay){note(body,tag);lastDay=d}
   const st=idx<cur?'　✓':(idx===cur&&key!=='finish'?'　· 现在':'　···');
   note(body,time+'　'+what+st);
  });
  if(key==='finish')note(body,'DAY 04　第二年夏天　窗边 · 第三十一张');
 }else if(app==='探索'){
  const ex=typeof explore==='undefined'?{visits:{},claims:{},maxDate:0}:explore;
  const visited=Object.keys(ex.visits),end=key==='finish',stage=Math.max(ex.maxDate,dateIndex(),0);
  const rows=[['第一次约会 · 商业街初遇',stage>0||end?'已完成':stage===0?'进行中':'未开始'],
   ['第二次约会 · 咖啡店或甜品店',stage>1||end?'已完成':stage===1?'进行中':'未开始'],
   ['第三次约会 · 旧书店至夏日祭',end?'已完成':stage===2?'进行中':'未开始']];
  for(const [title,st] of rows)note(body,title+'　·　'+st);
  const tasks=typeof EXPLORE_TASKS==='undefined'?[]:EXPLORE_TASKS;
  const curT=tasks.find(t=>!ex.claims[t.id]);
  note(body,'当前目标 · '+(curT?curT.name+'（'+Math.min(visited.length,curT.need)+'/'+curT.need+'）':'探索任务已全部完成'));
  note(body,'到访记录　'+(visited.length?visited.map(k=>names[k]||k).join(' · '):'还没有进过店，进入自由漫游后走近店门按 E。'));
  for(const t of tasks)note(body,(ex.claims[t.id]?'✓ ':'○ ')+t.name+'　底片 +'+t.pts);
 }else if(app==='天气'){
  const g=gradeKind(n);
  const w=g==='rain'?'阵雨　23℃　出门带伞。':g==='night'||g==='fest'?'晴夜　22℃　海风微凉，烟花正好。':g==='dusk'?'傍晚　25℃　晚霞把海面染成了橘子色。':'晴　28℃　适合街拍。';
  note(body,'汐见町 · '+venue+'\n'+w);
  if(g==='rain')note(body,'她发来：雨天窗边最好看，别忘了带伞。');
 }else if(app==='备忘录'){
  note(body,!route?'街角有人在找拍摄角度。':'她想拍一组《汐见町的夏天》，这次她也要入镜。');
  if(asked)note(body,glass?'澪想坐一次倒影里的窗边座位。':'澪把兔子手影设成了壁纸，想试试草莓蛋糕。');
  const nums=Object.keys(album).map(Number).sort((a,b)=>a-b);
  if(nums.length)note(body,'相册入册　'+nums.map(k=>'第 '+k+' 张《'+album[k].title+'》').join('　'));
  if(surprise)note(body,(sent?'已经送出':'准备的惊喜')+' · '+surprise+(sent?'（她一直带在身上）':''));
  if(a3&&key!=='finish'&&a3<8)note(body,'下一站 · '+ACT_NAMES[a3-3+1]+'　第 '+(a3+1)+' 张');
 }
 if(!$('#mobile').open)$('#mobile').showModal();$('#mobile').scrollTop=0
}
$('#phone').onclick=$('#home').onclick=()=>mobile();$('#exitphone').onclick=()=>$('#mobile').close();
