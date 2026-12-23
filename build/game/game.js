const $=s=>document.querySelector(s), nodes=story.nodes;
const SAVE_KEY='shiomi_save_v1';
let key,score,points,tickets,unlocked,ledger,historyLog,delta,receipt;
let surprise,sent,photos,reply;
function save(){
 try{
  const ex=typeof explore==='undefined'?null:explore;
  localStorage.setItem(SAVE_KEY,JSON.stringify({key,score,points,tickets,unlocked,ledger,historyLog,delta,receipt,surprise,sent,reply,explore:ex}));
 }catch(e){}
}
function load(){
 try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');return s&&nodes[s.key]?s:null}catch(e){return null}
}
function start(){
 surprise=sent=reply='';photos=[];
 score=story.initial;points=tickets=0;unlocked=false;ledger={};historyLog=[];
 if(typeof explore!=='undefined')explore={visits:{},claims:{},maxDate:0};
 visit(story.start)
}
function resume(){
 const s=load();
 if(!s){start();return false}
 try{
  ({key,score,points,tickets,unlocked,ledger,historyLog,delta,receipt,surprise,sent,reply}=s);
  ledger=ledger||{};historyLog=historyLog||[];photos=[];
  if(typeof explore!=='undefined'&&s.explore)explore=Object.assign({visits:{},claims:{},maxDate:0},s.explore);
  show();
  $('#hint').textContent='已继续上次的进度。';
  setTimeout(()=>{if($('#hint').textContent==='已继续上次的进度。')$('#hint').textContent=''},2600);
  return true;
 }catch(e){start();return false}
}
function award(id){
 if(!id)return '';
 if(ledger[id])return '这份回忆已收藏，本周目不重复计分。';
 const gift=id==='photo'?(score>=15?['手写寄语照片','珍藏',8]:score>=14?['双人纪念照','精美',6]:['初遇照片','普通',4]):
 id==='date'?(score>=18?['手绘相机徽章','珍藏',8]:score>=16?['兔耳书签','精美',6]:null):
 score>=55?['水母挂件','珍藏',8]:score>=45?['水母明信片','精美',6]:null;
 if(!gift)return id==='date'?'“下次碰面就站着别动，换我来找你！”':'';
 ledger[id]=gift;points+=gift[2];
 return (id==='date'?'“手伸出来！我做了两个，咱们一人一个。”\n':id==='jelly'?'“喏，送你一只带得走的水母。”\n':'')+'收到「'+gift[0]+'」 · '+gift[1]+'　礼物值 +'+gift[2];
}
function visit(k,d=0){key=k;delta=d;score=Math.min(100,score+d);receipt=award(nodes[k].gift);show()}
function select(i){const c=nodes[key].choices[i];historyLog.push({key,score,i,surprise,sent,reply});visit(c.next,c.delta)}
function unlock(){if(unlocked)return true;if(points<1)return false;points--;unlocked=true;return true}
function buy(){if(!unlocked||points<3)return false;points-=3;tickets++;return true}
function rewind(j,i){
 const old=historyLog[j];if(!unlocked||!tickets||!old||!nodes[old.key].choices[i]||old.i===i)return false;
 tickets--;surprise=old.surprise;sent=old.sent;reply=old.reply;score=old.score;key=old.key;historyLog.length=j;select(i);return true
}
function ending(x){return x>=70?['结局 · 第二个夏天','第二年，澪把相机架在同一扇窗前。她牵起你的手，笑着说：“第三十一张，换咱们俩一起拍。”']:['结局 · 孤独终老','后来，你们偶尔互寄明信片，渐渐只剩新年问候。你终身未婚。白发苍苍那天，你在旧相册里翻到她发来的第一张照片，想起那个两个人都在让路的下午。']}
function button(box,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;box.append(b);return b}
function hud(){
 $('main b').textContent=score;$('#balance').textContent='礼物值 '+points+'　回退 '+tickets;
 $('#map').textContent=unlocked?'上帝视角':'上帝视角 · 解锁需 1 点';
 $('#map').disabled=!unlocked&&!points;
 save()
}
function show(){
 const n=nodes[key],end=key==='finish';hud();
 $('main').className=n.night?'night':n.cafe?'cafe':n.brief?'brief':'';
 $('main h1').textContent=end?'夏日终章':n.brief?'第三次约会 · '+nodes[key.split('_')[0]].speaker.split(' · ').pop():dateIndex()?'第二次约会 · 再见面':'第一次约会 · 拍照的人';
 $('em').textContent=delta?'+'+delta:'';
 const [name,line]=end?ending(score):[n.speaker,n.text];
 $('strong').textContent=name;$('main .row p').textContent=line;$('#gift').textContent=receipt;
 if(key==='date_end'&&surprise&&!sent)$('#gift').textContent+='  打开背包可送出惊喜。';
 if(key==='date_end'&&sent)$('#gift').textContent+='  '+sent;
 $('#phone').textContent=n.night&&!end?'手机 •':'手机';
 gameScene();
 const box=$('#options');box.replaceChildren();
 if(n.choices)n.choices.forEach((c,i)=>button(box,c.label,()=>select(i)));
 else if(key.endsWith('_msg')&&!reply){
 for(const answer of ['“好啊，明天下午三点见！”','“成交！这次换我提前占座。”'])button(box,answer,()=>{reply=answer;visit(n.next)})
 }else if(n.next)button(box,key==='date_end'?'第三次约会 · 去旧书店  ▸':'继续  ▸',()=>visit(n.next));
 else button(box,'打开背包 · 查看回忆',bag)
}
function openMap(){
 if(!unlocked&&!confirm('花费 1 点礼物值解锁本周目的上帝视角？之后可免费查看。'))return;
 if(!unlock())return;$('#pack').close();draw();$('dialog').showModal()
}
function draw(){
 hud();const wallet=$('#wallet'),tree=$('#tree');tree.replaceChildren();
 wallet.textContent='礼物值 '+points+'　回退 '+tickets+' 次　';
 button(wallet,'3 点兑换 1 次回退',()=>{buy();draw()}).disabled=points<3;
 const info=document.createElement('p');info.textContent='已收礼物　'+Object.values(ledger).map(x=>x[0]).join(' · ')+'。深色为当前路线，点其他分支花 1 次回退，之后的剧情将重走。';wallet.append(info);
 historyLog.forEach(({key:k,i},j)=>{
  const row=document.createElement('div');row.textContent='◆ '+(j+1)+'　'+nodes[k].text;row.append(document.createElement('br'));
  nodes[k].choices.forEach((c,index)=>{
   const b=button(row,c.label,()=>{if(confirm('消耗 1 次回退，改选这条分支？之后的好感变化将撤销，已收礼物保留。')){$('dialog').close();rewind(j,index)}});
   if(i===index)b.className='chosen';b.disabled=i===index||!tickets
  });tree.append(row)
 })
}
$('#close').onclick=()=>$('dialog').close();$('#map').onclick=openMap;
$('#restart').onclick=()=>{if(confirm('清空本周目的进度和礼物，重新开始？'))start()};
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
function mobile(app=''){
 const apps=$('#apps'),body=$('#screen'),n=nodes[key],route=historyLog.find(x=>x.key==='invite');
 const glass=route?.i===0,place=glass?'咖啡店':'甜品店',prefix=glass?'glass':'shadow';
 const arrived=(!!route&&(n.night||!!reply||/^(cake|cafe|date)_/.test(key)||n.brief));
 const asked=arrived&&!key.endsWith('_night'),later=n.brief||key==='finish';
 const venue=later?(key==='finish'?'夏日祭':nodes[key.split('_')[0]].speaker.split(' · ')[1]):n.night?'家中':n.cafe?'咖啡店':key.startsWith('cake_')?'甜品店':'商业街';
 apps.replaceChildren();body.replaceChildren();$('#home').hidden=!app;
 $('#app').textContent=app||'汐见町 · '+venue;
 if(!app){
  for(const [icon,name] of [['✉','聊天'],['⌖','地图'],['◉','相机'],['▧','相册'],['▦','日历'],['✦','探索'],['☀','天气'],['✎','备忘录']])button(apps,icon+'　'+name,()=>mobile(name))
 }else if(app==='聊天'){
  if(!arrived)note(body,'暂无新消息。');
  else{note(body,'澪　20:16\n'+nodes[prefix+'_night'].text);
   if(asked)note(body,nodes[prefix+'_msg'].text);
   if(reply)note(body,'我　'+reply);
   else if(asked)button(body,'回到剧情回复',()=>$('#mobile').close())
  }
 }else if(app==='地图'){
  note(body,'当前位置 · '+venue+'\n商业街入口 → 咖啡店（左） / 甜品店（右） → 海边');
  for(const place of ['咖啡店','甜品店'])button(body,place,()=>{body.replaceChildren();note(body,place==='咖啡店'?'喫茶 凪　09:00–18:00　绿白雨棚下，靠窗有双人座。':'洋菓子店 はな　10:00–19:00　红色贩卖机旁，招牌是草莓蛋糕。')})
 }else if(app==='相机'){
  if(!canvas.width)note(body,'正在准备相机。');
  else{
   const pic=document.createElement('img');pic.src=canvas.toDataURL('image/jpeg',.9);body.append(pic);
   button(body,'收藏当前取景',()=>{if(!photos.some(p=>p.src===pic.src))photos.push({src:pic.src,name:names[room]});mobile('相册')})
  }
 }else if(app==='相册'){
  if(arrived)note(body,nodes[prefix+'_night'].text);
  if(!photos.length&&!arrived)note(body,'打开相机，收藏第一张街景。');
  for(const p of photos){const pic=document.createElement('img');pic.src=p.src;pic.alt=p.name;body.append(pic)}
 }else if(app==='日历'){
  note(body,'第一天　16:30　商业街'+(asked?'\n第二天　15:00　'+place+(reply?' · 已约定':' · 待回复'):''));
  if(later)note(body,'夏日行程已推进至'+venue+'。')
 }else if(app==='探索'){
  const ex=typeof explore==='undefined'?{visits:{},claims:{},maxDate:0}:explore;
  const visited=Object.keys(ex.visits),end=key==='finish',stage=Math.max(ex.maxDate,dateIndex(),0);
  const rows=[['第一次约会 · 商业街初遇',stage>0||end?'已完成':stage===0?'进行中':'未开始'],
   ['第二次约会 · 咖啡店或甜品店',stage>1||end?'已完成':stage===1?'进行中':'未开始'],
   ['第三次约会 · 旧书店至夏日祭',end?'已完成':stage===2?'进行中':'未开始']];
  for(const [title,st] of rows)note(body,title+'　·　'+st);
  const tasks=typeof EXPLORE_TASKS==='undefined'?[]:EXPLORE_TASKS;
  const cur=tasks.find(t=>!ex.claims[t.id]);
  note(body,'当前目标 · '+(cur?cur.name+'（'+Math.min(visited.length,cur.need)+'/'+cur.need+'）':'探索任务已全部完成'));
  note(body,'到访记录　'+(visited.length?visited.map(k=>names[k]||k).join(' · '):'还没有进过店，进入自由漫游后走近店门按 E。'));
  for(const t of tasks)note(body,(ex.claims[t.id]?'✓ ':'○ ')+t.name+'　礼物值 +'+t.pts);
 }else if(app==='天气')note(body,'汐见町 · '+(venue==='雨天餐厅'?'阵雨　24℃　出门带伞。':n.night||venue==='夏日祭'?'晴夜　23℃　海风微凉。':'晴　28℃　适合街拍。'));
 else if(app==='备忘录'){
  note(body,!route?'街角有人在找拍摄角度。':'她想拍一组《汐见町的夏天》，这次她也要入镜。');
  if(asked)note(body,glass?'澪想坐一次倒影里的窗边座位。':'澪把兔子手影设成了壁纸，想试试草莓蛋糕。');
  if(surprise)note(body,(sent?'已经送出':'准备的惊喜')+' · '+surprise)
 }
 if(!$('#mobile').open)$('#mobile').showModal()
}
$('#phone').onclick=$('#home').onclick=()=>mobile();$('#exitphone').onclick=()=>$('#mobile').close();
