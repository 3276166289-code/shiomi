/* 共用室内几何：room.js（室内走查页）与总图 template_v2.html 同一份数据/同一套家具 */
const RC_ROOMS=[["cafe", "喫茶 凪", "窗边座位与手冲吧台", 5.5, 4.3, 0.325, 1.05, "#24655e", "吧台 92 · 座面 44"], ["cake", "洋菓子店 はな", "草莓橱窗与包装台", 5.75, 4.3, 0.335, 1, "#b65363", "展柜 105 · 包装台 88"], ["books", "汐见书房", "选书长架与阅读桌", 5.5, 4.3, 0.31, 1, "#775737", "书架 210 · 桌面 74"], ["cinema", "潮见电影院", "放映厅与中央走道", 7.75, 5.25, 0, 1.6, "#83374a", "座面 44 · 中道 140"], ["market", "海风商店", "生鲜岛与结账区", 5.5, 4.1, 0.32, 1.1, "#39765c", "货台 82 · 货架 210"], ["diner", "食堂 みなと", "出餐口与双人席", 5.5, 4.3, 0, 1.25, "#ac4732", "餐桌 74 · 座面 44"], ["aqua", "潮见水族馆", "近海大缸与观赏席", 16, 9.5, 0, 2.4, "#12627d", "缸底 52 · 长凳 44"], ["station", "汐见町车站", "站厅 · 站台与两节车厢另计", 11, 4.3, 0, 2, "#426077", "闸机 95 · 座面 44"], ["apt", "汐见ハイツ", "一层公共门厅与信箱", 9.75, 4.3, -0.39, 1, "#546880", "信箱中线 135 · 前台 92"], ["home1", "西街民居 A", "赤瓦屋的榻榻米茶室", 4.3, 3.3, 0.31, 0.9, "#996046", "矮桌 36 · 坐垫 8"], ["home2", "西街民居 B", "深瓦屋的临窗画室", 4.1, 3.2, 0.325, 0.9, "#526950", "画桌 74 · 座面 44"], ["light", "防波堤灯塔", "底层值班室与检修梯", 3.6, 3.6, 0, 0.9, "#b44935", "工作台 74 · 梯档间距 28"],
 ["shopA", "青果 やまもと", "蔬果木台与收银小柜", 5.5, 4.3, 0.32, 1.0, "#3f7a4b", "货台 82 · 木箱 45"], ["shopB", "パン工房 しおさい", "面包架与砖红烤炉柜", 5.4, 4.2, 0.33, 1.0, "#b9655e", "货架 190 · 台面 88"], ["shopC", "古書と珈琲 汐待屋", "旧书架与小吧台", 5.5, 4.3, 0.31, 1.0, "#6f5a34", "书架 210 · 桌面 74"], ["shopD", "駅前喫茶 ひばり", "整排吧台与窗边卡座", 5.6, 4.3, 0.33, 1.05, "#277571", "吧台 92 · 座面 44"], ["shopE", "食堂 ひなた", "定食柜台与四人桌", 5.5, 4.3, 0, 1.2, "#a13d2e", "柜台 90 · 桌面 74"], ["shopF", "乾物 まるしお", "木桶麻袋与干货吊架", 5.4, 4.2, 0.32, 1.05, "#7a6a3e", "货架 210 · 称重台 90"], ["shopG", "珈琲と軽食 ポプラ", "转角吧台与冷藏柜", 5.5, 4.3, 0.32, 1.05, "#4c6a70", "吧台 92 · 桌面 74"], ["shopH", "文具と手紙 ふみや", "中岛货架与抽屉柜", 5.4, 4.3, 0.31, 1.0, "#3b4e7a", "中岛 115 · 台面 90"], ["shopI", "麺処 かもめ", "L 形吧台与四圆凳", 5.5, 4.3, 0, 1.2, "#9c4030", "吧台 92 · 座面 48"], ["shopJ", "和菓子 つきの木", "生果子展柜与和室间", 5.5, 4.3, 0.33, 1.0, "#4f7a52", "展柜 100 · 矮桌 36"], ["shopK", "魚屋 しおまち", "三格鱼槽与砧板台", 5.5, 4.1, 0.32, 1.1, "#2f6a86", "鱼槽 82 · 砧板 88"], ["shopL", "甘味処 かすみ", "矮桌坐垫与甜品味展柜", 5.6, 4.3, 0.33, 1.05, "#6b4a7a", "矮桌 62 · 展柜 100"], ["wh3", "港の直売所 しおさい市場", "四张木台岛与统一收银", 9.0, 6.0, 0, 1.6, "#2f6a86", "木台 82 · 收银 92"]];
function roomContent(id,T,opts={}){
 const rc=RC_ROOMS[id];
 const [key,title,sub,w0,d0,offset,gate,A,note]=rc;
 const station=id===7, S=station?new T.Group():null, cw=w0*Math.SQRT2, cD=d0*Math.SQRT2, lift=opts.lift||0;
 const entry=cw*offset, H=id===6?5:id===3?3.6:2.85;
 const X=cw/2, Z=cD/2, north=station?-9.3:-cD/2, east=station?13.13:cw/2, span=east+cw/2;
 const W=cw, D=cD;
 const root=new T.Group();
const wood='#986043',oak='#d09a66',milk='#fff0ce',ink='#343136',gold='#dba450',leaf='#477559',dark='#573b31',blue='#366985',red='#cb5140',palette=[red,blue,leaf,gold,milk,'#995569'],blocks=[],cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,18,12),cache={},front=new T.Group(),left=new T.Group(),right=new T.Group(),back=new T.Group(),ceiling=new T.Group()
root.add(front,left,right,back,ceiling)
if(S&&!opts.noS)root.add(S)
let group=root
function obj(geo,c,x,y,z,w,h,d){
 const m=new T.Mesh(geo,typeof c==='string'?(cache[c]??=new T.MeshLambertMaterial({color:c})):c)
 m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;group.add(m);return m
}
function box(...a){return obj(cube,...a)}
function ball(...a){return obj(sphere,...a)}
function tube(c,x,y,z,w,h,b=1){return obj(new T.CylinderGeometry(.5,b*.5,1,28),c,x,y,z,w,h,w)}
function block(x,z,w,d){blocks.push([x,z,w/2,d/2])}
function solid(c,x,z,w,h,d){block(x,z,w,d);return box(c,x,h/2,z,w,h,d)}
function panel(x,y,z,w,h,text,bg=A,fg=milk,art=false){
 let can=document.createElement('canvas');can.width=1024;can.height=Math.round(1024*h/w)
 let g=can.getContext('2d'),b=can.height;g.fillStyle=bg;g.fillRect(0,0,1024,b)
 if(art){
 const grad=g.createLinearGradient(0,0,0,b);grad.addColorStop(0,'#69b2c3');grad.addColorStop(.62,'#ffe0a7');grad.addColorStop(.625,'#428895');grad.addColorStop(1,'#19475c');g.fillStyle=grad;g.fillRect(0,0,1024,b)
 g.fillStyle='#fff3c6';g.beginPath();g.arc(675,b*.41,Math.min(106,b*.15),0,7);g.fill()
 for(let i=0;i<60;i++){g.fillStyle=i%3?'#ffecaa66':'#ffffff44';g.fillRect((i*187)%1024,b*(.65+i*.006),30+i,3)}
 g.fillStyle='#245564';g.beginPath();g.moveTo(0,b*.33);g.lineTo(510,b*.67);g.lineTo(0,b*.69);g.fill()
 }
 g.fillStyle=fg;g.font='bold '+Math.floor(Math.min(850/text.length,b*.55))+'px Microsoft YaHei';g.textAlign='center';g.textBaseline='middle';g.fillText(text,512,b*.5)
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 box(dark,x,y,z,w+.065,h+.065,.055)
 obj(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex}),x,y,z+.031,w,h,1)
}
function plant(x,z,s=1){
 block(x,z,.4*s,.4*s);tube('#bc7250',x,.21*s,z,.42*s,.42*s,.72);tube(dark,x,.42*s,z,.38*s,.02)
 for(let i=0;i<13;i++){let a=i*2.4;let m=ball(i%2?leaf:'#779544',x+.16*s*Math.sin(a),s*(.66+i*.025),z+.16*s*Math.cos(a),s*.16,s*.68,s*.11);m.rotation.set(.58*Math.cos(a),0,-.58*Math.sin(a))}
}
function table(x,z,w,d,h=.74){
 block(x,z,w,d);box(oak,x,h-.035,z,w,.07,d)
 for(let i of [-1,1])for(let j of [-1,1])box(dark,x+i*(w/2-.08),h/2-.035,z+j*(d/2-.08),.065,h-.07,.065)
}
function seat(x,z,w=.48,c=A,dir=1){
 block(x,z,w,.53);box(c,x,.39,z,w,.1,.48);box(c,x,.65,z+dir*.22,w,.42,.08)
 for(let i of [-1,1])for(let j of [-1,1])box(dark,x+i*(w/2-.06),.18,z+j*.18,.045,.36,.045)
}
function cup(x,z,h){tube(milk,x,h+.012,z,.195,.024);tube('#fffaf0',x,h+.078,z,.12,.11,.75);tube(dark,x,h+.134,z,.106,.004);ball(milk,x+.064,h+.076,z,.056,.054,.024)}
function shelf(x,z,w,goods=false){
 solid(dark,x,z,w,2.1,.34)
 for(let i=0;i<5;i++){
 let y=.14+i*.39;box(oak,x,y,z+.05,w,.04,.4)
 for(let j=0,n=Math.floor(w/(goods?.19:.093));j<n;j++){
 let u=x-w/2+w*(j+.5)/n,h=.22+.08*Math.sin(i*18+j*4)**2,c=palette[(i*13+j*7+Math.floor(j/3))%6]
 box(c,u,y+.02+h/2,z+.19,w/n*.92,h,.12);box(milk,u,y+.1,z+.253,w/n*.76,goods?.072:.014,.007)
 }}
 block(x,z+.13,w,.26)
}
function counter(x,z,w,h=.92){
 solid(A,x,z,w,h-.05,.68);box(oak,x,h-.035,z,w+.06,.07,.74)
 for(let j=-w/2+.06;j<w/2;j+=.095)box(wood,x+j,(h-.08)/2,z+.35,.049,h-.1,.025)
 box(gold,x,h-.12,z+.37,w,.026,.03);block(x,z,w+.06,.74)
}
const night=id===3||id===6,wall=night?(id===3?'#462538':'#183d55'):'#f7e7ce'
box(dark,0,-.135,0,W+.22,.24,D+.22)
let rows=Math.ceil(D/.23)
if(station){
 const u=W/19,v=D/8
 box('#898883',0,-.022+lift,0,W,.01,D)
 for(let j=0;j<19;j++)for(let i=0;i<8;i++)box((j+i)%2?'#cec6b8':'#d6cdbc',-X+(j+.5)*u,-.009+lift,Bfloor(i),u-.008,.018,v-.008)
 function Bfloor(i){return -Z+(i+.5)*v}
} else for(let i=0;i<rows;i++)box(night?(id===3?'#71364a':'#507784'):['#dab583','#dfbe92','#d6ad7e','#dcb784'][i%4],0,-.013+lift,-Z+(i+.5)*D/rows,W,.026,D/rows-.005)
const outTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#a9d4e6');gr.addColorStop(.55,'#e8f3f5');gr.addColorStop(1,'#cfc7b4');g.fillStyle=gr;g.fillRect(0,0,256,128);
 g.fillStyle='#8fae95';g.beginPath();g.moveTo(0,78);for(let x=0;x<=256;x+=32)g.lineTo(x,64+Math.sin(x*.05)*8);g.lineTo(256,128);g.lineTo(0,128);g.fill();
 g.fillStyle='#d8d1bf';g.fillRect(0,96,256,32);
 for(const [x,w,h,c2] of [[10,42,34,'#c9a283'],[62,52,42,'#bfb6a4'],[126,38,30,'#c39b7a'],[176,60,46,'#b8ada0']]){g.fillStyle=c2;g.fillRect(x,96-h,w,h);g.fillStyle='#8fa4ad';g.fillRect(x+6,96-h+6,w-12,h*.32)}
 return new T.CanvasTexture(c)})();
for(let side of [-1,1]){
 group=side<0?left:right
 if(id!==3){
  // 真窗洞（1.08–2.50 m）+ 透明玻璃 + 窗外街景背板：室内看得到室外
  const ww=D*.56;
  box(wall,side*(X+.05),.54,0,.1,1.08,D);
  box(wall,side*(X+.05),(H+2.50)/2,0,.1,H-2.50,D);
  for(const zz of [-(ww/2+(D-ww)/4),(ww/2+(D-ww)/4)])box(wall,side*(X+.05),1.79,zz,.1,1.42,(D-ww)/2);
  box(A,side*X,.43,0,.04,.86,D);box(oak,side*X,.88,0,.07,.055,D);box(dark,side*X,H,0,.15,.09,D);
  box(new T.MeshPhongMaterial({color:0xbfe2ec,transparent:true,opacity:.12,depthWrite:false,shininess:90}),side*(X+.02),1.79,0,.04,1.4,ww);
  for(let j=-2;j<=2;j++)box(wood,side*(X-.05),1.78,D*.14*j,.08,1.52,.048);
  for(let j of [-1,1])box(oak,side*(X-.06),1.78+j*.72,0,.15,.075,D*.58);
  if(!opts.noOutdoor){const bg=new T.Mesh(new T.PlaneGeometry(D*1.6,4.4),new T.MeshBasicMaterial({map:outTex}));
  bg.position.set(side*(X+.58),2.05,0);bg.rotation.y=side<0?Math.PI/2:-Math.PI/2;group.add(bg);}
 }else{
  box(wall,side*(X+.05),H/2,0,.1,H,D);box(A,side*X,.43,0,.04,.86,D);box(oak,side*X,.88,0,.07,.055,D);box(dark,side*X,H,0,.15,.09,D)
  for(let z of [-Z+.08,Z-.08])box(wood,side*X,H/2,z,.14,H,.14)
 }
}
group=back;if(!station){box(wall,0,H/2,-Z-.05,W,H,.1);box(A,0,.42,-Z,W,.84,.05);box(dark,0,H,-Z,W+.24,.09,.16);box(oak,0,.86,-Z,W,.05,.08)
}
group=front
if(opts.frontInset){
 /* 门面贴图保持在外壳上（民居/车站/灯塔）：室内这一侧退进 0.1 m 做自己的门厅隔墙 + 玻璃，从里往外看是真实街景 */
 box(wall,0,.45,Z-.05,W,.9,.1);box(A,0,.92,Z-.08,W,.06,.05)
 box(new T.MeshPhongMaterial({color:0xbfe2ec,transparent:true,opacity:.16,shininess:90}),0,1.5,Z-.055,W,1.2,.04)
 box(dark,0,H,Z-.08,W+.24,.09,.16);box(oak,0,1.0,Z-.08,W,.05,.08)
 }else if(opts.openFront && (/^shop[A-L]$/.test(key)||key==='aqua')){
 // Leave the doorway clear. Both window bays stop at the jambs.
 for(const s of [-1,1]){
  const u=entry+s*(gate/2+.04), width=Math.abs(s*X-u), mid=(u+s*X)/2;
  box(wall,mid,.34,Z-.085,width,.68,.1);
  box(A,mid,.71,Z-.08,width,.05,.08);
  box(oak,mid,2.14,Z-.08,width,.05,.08);
 }
}else if(opts.openFront){
 box(wall,0,.45,Z+.05,W,.9,.1);box(A,0,.92,Z,W,.06,.05)
 box(new T.MeshPhongMaterial({color:0xbfe2ec,transparent:true,opacity:.16,shininess:90}),0,1.5,Z,W,1.2,.04)
 box(dark,0,H,Z,W+.24,.09,.16);box(oak,0,1.0,Z,W,.05,.08)
}else{
for(let s of [-1,1]){
 let u=entry+s*gate/2;box(wall,(u+s*X)/2,H/2,Z+.05,Math.abs(s*X-u),H,.1);box(A,u+s*.04,1.05,Z,.08,2.1,.18)
}
box(A,entry,2.15,Z,gate+.16,.1,.18);box(wall,entry,(H+2.2)/2,Z+.05,gate,H-2.2,.1)
}
group=ceiling;if(!opts.duplex)box(wall,0,H+.06,0,W,.1,D).castShadow=false
group=root;box(station?leaf:A,entry,.004,Z-.27,gate,.008,.54)
for(let j of [-1,1])box(gold,entry+j*(gate/2+.045),.055,Z,.064,.11,.16)
const furniture=opts.duplex&&[8,9,10].includes(id)?new T.Group():root;
if(furniture!==root){root.add(furniture);group=furniture}
const B=-Z
if((id<6&&id!==3)||id===8||id>=12)panel(0,H-.42,B+.064,Math.min(3,W*.52),.49,title)
if(id===0||id===5){
 counter(id?0:-.48,B+1.45,3.45)
 if(!id){
 box(ink,-1.51,1.16,B+1.42,.72,.48,.46);box('#c4c9be',-1.51,1.28,B+1.68,.68,.15,.08)
 for(let j=0;j<3;j++){cup(-1.7+j*.19,B+1.62,.92);cup(-.29+j*.23,B+1.47,.92)}
 panel(.32,1.64,B+.08,1.45,.76,'珈琲   /   450','#27483f')
 
 }else{
 for(let j=-2;j<=2;j++)panel(j*.52,1.92,B+.05,.48,.43,'みなと食堂'[j+2])
 for(let j=-2;j<=2;j++)tube(milk,j*.53,1,B+1.53,.29,.16,.52)
 }
 for(let x of (id?[-1.76,1.76]:[-2.75,-.68])){
 table(x,.65,1.15,.74);for(let j of [-1,1]){seat(x,.65+j*.67,.51,A,j);cup(x+j*.18,.65+j*.17,.74)}
 }
 if(!id)plant(-3.47,2.42,.93)
}
if(id===1){
 counter(-.62,B+.49,3.65,.88)
 for(let i=0;i<8;i++){let x=-2+i*.39;box(i%2?milk:A,x,1.03,B+.48,.32,.3,.3);box(gold,x,1.035,B+.48,.042,.31,.315)}
 solid(A,-.68,-.44,3.45,.4,.84)
 for(let y of [.43,.73,1.035])box(milk,-.68,y,-.44,3.45,.03,.86)
 for(let i of [-1,1])for(let j of [-1,1])box(gold,-.68+i*1.7,.72,-.44+j*.4,.04,.68,.04)
 box(new T.MeshPhongMaterial({color:0xbbebee,transparent:true,opacity:.18}),-.68,.73,-.44,3.44,.6,.83)
 for(let i=0;i<8;i++)for(let y of [.45,.75]){
 let x=-2.15+i*.42;tube(i%3?'#ffe5bd':wood,x,y+.066,-.31,.32,.132);tube('#fffafa',x,y+.145,-.31,.33,.036)
 for(let j=0;j<5;j++)ball(red,x+.105*Math.cos(j*1.257),y+.19,-.31+.105*Math.sin(j*1.257),.065,.085,.065)
 }
 table(-2.25,1.76,1.42,.62,.88);box(A,-2.38,1.05,1.76,.45,.34,.45);plant(2.31,B+.47)
}
if(id===2||id===4){
 for(let j of [-1,1])shelf(j*1.27,B+.24,2.42,id===4)
 if(id===2){
 table(-1.25,.52,1.98,.84);seat(-1.3,1.26);plant(2.23,B+1.11)
 for(let i=0;i<10;i++)box(palette[i%6],-1.84+.5*(i%3),.76+Math.floor(i/3)*.045,.47,.34,.044,.47).rotation.y=i*.08
 }else{
 counter(1.04,1.95,1.46);box(ink,1.01,1.08,1.98,.4,.32,.14)
 for(let i=0;i<3;i++){
 let x=-1.89+i*.84;solid(oak,x,-.24,.82,.82,.77)
 for(let j=0;j<20;j++)ball([red,leaf,'#ffb133'][i],x-.3+j%5*.15,.845,-.48+Math.floor(j/5)*.155,.15,.15,.15)
 }}
}
if(id===3){
 panel(0,2.03,B+.12,5.24,2.49,'潮 騒',A,milk,true)
 for(let j of [-1,1]){
 for(let i=0;i<8;i++)tube(i%2?'#9e243d':'#60192e',j*(2.82+i*.13),1.78,B+.19,.19,3.56)
 for(let i=0;i<5;i++)for(let z of [-1.8,-.38,1.04,2.46]){
 let x=j*(1.03+i*.63);block(x,z,.66,.53);seat(x,z,.6,'#bb3948');box('#421c2a',x,.21,z,.49,.37,.44)
 for(let k of [-1,1])box(ink,x+.28*k,.54,z,.05,.09,.48)
 }
 box(gold,j*.68,.01,.38,.026,.02,6.45)
 }}
if(id===6){
 solid('#12354c',0,B+1,15.85,.52,2)
 box('#197999',0,2.52,B+.05,15.9,4,.08)
 for(let i=0;i<58;i++){
 let x=Math.sin(i*77)*7,y=1.08+(i*1.37)%3,z=B+.48+(i%5)*.29,s=.28+.29*(1+Math.cos(i*3))
 ball(i%3?'#82c5c8':gold,x,y,z,s,s*.43,s*.32);ball(ink,x+s*.27,y+.03,z+s*.102,.05,.05,.05)
 obj(new T.ConeGeometry(.5,1,3),milk,x-s*.52,y,z,s*.51,s*.37,s*.2).rotation.z=-Math.PI/2
 ball('#88bbba',x,.54,z,.65,.24,.41)
 }
 for(let i=-3;i<=3;i++)box('#163044',i*2.62,2.55,B+2,.095,4.11,.14)
 box(new T.MeshBasicMaterial({color:0x30caea,transparent:true,opacity:.16}),0,2.55,B+2,15.85,4,.045)
 for(let j of [-1,1]){seat(j*3,1.7,3.7,oak);counter(j*6.4,-.74,1.9);panel(j*6.4,1.2275,-.76,1.65,.55,'相模湾   /   01')}
}
const rail=null
if(id===8){
 for(let i=0;i<6;i++)for(let j=0;j<4;j++){
 let x=-4+i*.48,y=.81+j*.36;box(A,x,y,B+.13,.46,.34,.25);box(ink,x,y+.055,B+.265,.34,.04,.025);box(milk,x,y-.06,B+.265,.16,.065,.024)}
 block(-2.8,B+.13,2.92,.26)
 for(let j of [-1,1])box('#959d9c',j*.47,1.09,B+.058,.93,2.18,.09)
 counter(3,B+.95,2.74);seat(3,1.5,2,A);plant(1.37,1.63);plant(4.90,B+.51)
}
if(id===9){
 for(let i=0;i<4;i++)for(let j of [-1,1])box('#b7b67d',-2.25+i*1.5,.012,j*1.15,1.46,.024,2.26)
 table(-.49,.04,1.24,.78,.36);for(let j of [-1,1]){box(A,-.49,.061,j*.82,.55,.078,.55);cup(-.49+j*.26,.03,.36)}
 panel(-.34,1.54,B+.07,2.24,1.45,'',A,milk,true);plant(-1.72,B+.5,1.24)
}
if(id===10){
 shelf(-1.38,B+.26,1.05);table(.58,B+.51,2.31,.79);seat(.42,B+1.19)
 panel(.59,1.66,B+.1,1.62,1.14,'',A,milk,true);tube(leaf,1.42,.86,B+.52,.18,.24)
 for(let j=0;j<7;j++)box(palette[j%6],1.4+j*.015,1.065,B+.52,.015,.35,.016).rotation.z=j*.073
 table(-1.38,.81,.73,.97);plant(-1.43,.88,.53)
}
if(id===11){
 table(.47,B+.62,2.04,.74);panel(.46,1.69,B+.09,1.75,1.19,'',A,milk,true)
 for(let j of [-1,1])box(A,-1.17+j*.29,1.4,B+.32,.064,2.8,.08)
 for(let i=1;i<11;i++)box(ink,-1.17,i*.28,B+.32,.61,.038,.045)
 for(let j of [-1,1])box(ink,-1.17+j*.29,2.66,B+.14,.05,.05,.30)
 for(let j of [-1,1])box(ink,-1.17+j*.29,.02,B+.32,.10,.04,.16)
 block(-1.17,B+.23,.69,.46);tube(A,.98,.82,B+.64,.29,.16);tube(milk,.98,1.04,B+.64,.22,.28);tube(A,.98,1.23,B+.64,.08,.12,4)
 for(let i=0;i<4;i++)tube(wood,-1.39,.19+i*.38,.92,.53,.38)
 block(-1.39,.92,.54,.54)
}
const divider=new T.Group();root.add(divider)
function sign(x,z,y,text,w=.7,bg=A){
 box(dark,x,y+.115,z,.028,.23,.035);panel(x,y+.21,z,w,.19,text,bg)
}
function register(x,z,y=.92){
 box(ink,x,y+.035,z,.43,.07,.27);box(ink,x,y+.17,z-.05,.085,.3,.05)
 panel(x,y+.288,z-.049,.39,.226,'¥  0.00','#1e3637','#b5e590')
 box('#f5edcc',x+.27,y+.02,z,.095,.04,.14)
}
function stack(x,z,y,n=4){
 for(let i=0;i<n;i++)box(palette[(i+2)%6],x,y+.024+i*.048,z,.36,.045,.245).rotation.y=.05*i
}
function cabinet(x,z,w,h,d){
 solid(wood,x,z,w,h,d)
 for(let i=0;i<3;i++){
 let a=x-w/3+i*w/3
 box(oak,a,h/2,z+d/2,w/3-.018,h-.08,.025)
 box(dark,a,h*.79,z+d/2+.026,.13,.025,.035)
 }
 box(milk,x,h,z,w+.04,.035,d+.03)
}
/* —— 新店（shopA..L / wh3）局部原语 —— */
function crate(x,y,z,w,h,d,c){return box(c||wood,x,y,z,w,h,d)}
function basket(x,z,r,h=.16,c='#c9a66b'){block(x,z,r*1.7,r*1.7);tube(c,x,h/2,z,r*2,h,r*2);tube('#8a6a4a',x,h,z,r*1.8,.022)}
function paperLantern(x,y,z,r=.15,c='#ffe9b8'){tube(ink,x,y+r*2.2,z,.018,.5);ball(new T.MeshBasicMaterial({color:c}),x,y,z,r*2,r*2.3,r*2);tube(A,x,y-r*1.2,z,r*1.5,.045)}
function tatami(x,z,w,d){box('#c9bd86',x,.032,z,w,.064,d);for(let i=-1;i<=1;i+=2)box('#8f9a6a',x+i*w*.25,.068,z,.03,.02,d)}
function shutter(x,y,z,w,h){for(let i=0;i<Math.floor(h/.12);i++)box('#b8bec0',x,y-h/2+.06+i*.12,z,w,.10,.03)}
function glassBox(x,y,z,w,h,d){return box(new T.MeshPhongMaterial({color:0xbfe2ec,transparent:true,opacity:.12,depthWrite:false,shininess:90}),x,y,z,w,h,d)}
function fish(x,y,z,len,c,tilt=0){const m=tube(c,x,y,z,len*.34,len*.9,len*.34);m.rotation.z=Math.PI/2+tilt;return m}
if(id===0){
 register(.77,B+1.45);sign(.84,B+1.67,.92,'点单',.49)
 sign(-1.68,B+1.68,.92,'取杯',.51)
 cabinet(-.47,B+.22,3.46,.86,.4)
 for(let j=0;j<5;j++){let x=-1.8+j*.28;tube(j%2?wood:dark,x,1.05,B+.24,.197,.33);tube(gold,x,1.23,B+.24,.21,.042)}
 table(1.48,.62,.79,.74);seat(1.48,1.31);cup(1.48,.62,.74)
 panel(2.96,2,B+.12,1.38,1.36,'海風',A,milk,true)
 plant(3.38,B+.62);plant(-3.33,B+.55)
 sign(1.52,2.2,.87,'本日珈琲',.84);solid(dark,1.52,2.2,.06,.88,.06)
}
if(id===1){
 for(let j=0;j<4;j++)panel(-1.95+j*.84,.32,.01,.53,.145,['苺  480','柠檬  420','栗子  460','白桃  520'][j])
 sign(-1.84,1.84,.88,'包装',.45)
 register(.62,-.49,1.05);cabinet(3.47,-.65,.81,.78,1.5)
 for(let i=0;i<6;i++)box(i%2?oak:milk,3.46,.82+i*.04,-.68,.64,.036,.49)
 sign(3.46,-1.16,.8,'取盘',.48)
 for(let i=0;i<3;i++){
 let x=-3.39;box(i%2?A:milk,x,.21+i*.4,B+.47,.65,.4,.62);box(gold,x,.21+i*.4,B+.47,.072,.406,.63)}
 block(-3.39,B+.47,.66,.64);plant(3.47,2.42)
}
if(id===2||id===4){
 for(let j of [-1,1])panel(j*1.26,2.22,B+.52,1.03,.22,id===2?(j<0?'01   文学':'02   旅行'):(j<0?'米面杂粮':'罐头食品'))
 if(id===2){
 counter(.94,2.06,1.55);register(1.24,2.06);stack(.48,2.03,.92)
 sign(.96,2.35,.92,'借阅',.56)
 table(1.52,-.63,1.36,.79);stack(1.16,-.62,.74);stack(1.82,-.65,.74,6);sign(1.49,-.29,.74,'新刊',.57)
 shelf(-3.14,B+.25,1.18);seat(-2.99,1.88,.96);plant(-3.24,-.61)
 }else{
 sign(1.41,2.22,.92,'收银',.56)
 for(let i=0;i<7;i++){box(A,3.34,.16+i*.195,1.96,.54,.19,.42);box(milk,3.34,.24+i*.195,1.96,.55,.026,.43)}
 block(3.34,1.96,.56,.45)
 for(let i=0;i<3;i++)panel(-1.89+i*.84,.66,.168,.47,.15,['苹果','青梨','蜜柑'][i],leaf)
 counter(-2.29,1.97,1.98,.74)
 for(let i=0;i<9;i++){let x=-3.1+i*.2;tube(i%2?gold:leaf,x,.91,1.89,.145,.34);tube(milk,x,1.12,1.89,.076,.11)}
 plant(3.36,B+.56)
 }}
if(id===3){
 for(let j of [-1,1])for(let i=0;i<4;i++){
 let z=-1.8+i*1.42
 panel(j*1.03,.757,z+.2875,.29,.141,'ABCD'[i]+' 排',ink,gold);box(ink,j*1.03,.875,z+.24,.07,.04,.115)
 for(let x of [.72,4.11])box(new T.MeshBasicMaterial({color:0xffce78}),x*j,.025,z,.08,.05,.31)
 }
 for(let j of [-1,1]){solid(ink,j*4.53,B+.36,.56,2.05,.54);for(let y of [.58,1.45])tube('#586078',j*4.53,y,B+.66,.42,.085).rotation.x=Math.PI/2}
}
if(id===5){
 sign(1.09,B+1.68,.92,'取餐',.66);sign(-1.04,B+1.68,.92,'点餐',.66)
 cabinet(0,B+.24,3.4,.86,.42)
 for(let j of [-1,1]){
 table(j*3.17,.65,.82,.75);seat(j*3.17,1.32);cup(j*3.17,.65,.74)
 for(let x of [1.76,3.17]){box(dark,j*x,.751,.53,.43,.022,.29);tube(milk,j*x,.82,.53,.198,.125,.55)}
 }
 cabinet(2.97,B+.6,1.25,.81,.8);sign(2.96,B+.84,.84,'餐盘返却',.91)
 for(let i=0;i<6;i++)box(dark,2.97,.86+i*.035,B+.48,.61,.033,.42)
 plant(-3.33,B+.56)
}
if(id===6){
 for(let j of [-1,1]){
 let x=9.48*j
 solid('#12354c',x,B+1.12,2.55,.7,1.86)
 box('#166a83',x,1.79,B+.22,2.55,2.2,.075)
 for(let k=0;k<5;k++){
 let u=x+Math.sin(k*4)*.83,y=1.26+.27*k
 ball(k%2?'#ffc2b1':'#a0e4de',u,y,B+.84,.52,.32,.48)
 for(let a of [-1,0,1])tube(milk,u+.087*a,y-.23,B+.84,.018,.29)
 }
 box(new T.MeshBasicMaterial({color:0x44d5fc,transparent:true,opacity:.21}),x,1.79,B+2.04,2.56,2.17,.065)
 panel(x,.39,B+2.1,1.65,.34,j>0?'海月   03':'海月   02')
 seat(7.7*j,3.38,3.5,oak)
 for(let i=0;i<6;i++)ball('#285c67',j*(.85+i*1.25),.081,-1.88,.41,.01,.41)
 }
}
if(station){
 group=divider
 for(let j of [-1,1]){
 let w=X-2.6,x=j*(X+2.6)/2
 box(wall,x,H/2,B,w,H,.1);box(A,x,.4,B+.06,w,.8,.04)
 block(x,B,w,.14)
 panel(j*4.68,1.77,B+.1,3.48,1.31,j>0?'海岸公園':'汐見町駅',A,milk,true)
 }
 box(A,0,2.59,B,5.2,.52,.13)
 panel(0,2.59,B+.1,4.6,.42,'1    海岸公園    10:24    ↑',ink,'#ffda75')
 group=opts.noS?new T.Group():S
 for(let j of [-1,1]){
 for(let u of [.82,2.34]){
 let x=j*u
 solid('#849493',x,-.93,.32,.95,1.56);box(ink,x,.965,-.93,.33,.043,1.58)
 box('#60ddab',x,1,-.46,.22,.028,.25);panel(x,.72,-.132,.21,.19,'↑',leaf)
 }
 let w=X-2.49,x=j*(X+2.49)/2
 block(x,-.95,w,.13)
 for(let k=0;k<9;k++)tube('#667c7f',j*(2.52+k*w/8),.47,-.95,.056,.94)
 for(let y of [.31,.9])box('#708286',x,y,-.95,w,.07,.07)
 seat(j*4.8,-.39,2.78,A,-1)
 for(let u of [3.47,4.36,5.25,6.13])box(wood,j*u,.48,-.4,.046,.08,.47)
 }
 for(let x of [-6.7,-5.81]){
 solid(A,x,1.62,.79,1.65,.68);panel(x,1.32,1.976,.6,.36,'きっぷ',ink,'#abebdb')
 box(ink,x,.92,1.98,.44,.087,.07);box(milk,x,.72,1.98,.33,.04,.09)
 }
 counter(4.79,1.91,2.42);register(5.44,1.9);sign(4.23,2.08,.92,'案内所',.76)
 plant(6.97,2.26);plant(-7.19,-.33)
 for(let i=0;i<20;i++)box('#edbb49',0,.011,B+.152+i*D/20,.31,.022,D/20-.014)
 for(let i=-12;i<=12;i++)box('#edbb49',i*.306,.012,.69,.29,.023,.31)
}
if(id===8){
 cabinet(-5.37,B+.36,1.65,.91,.56);sign(-5.37,B+.52,.94,'宅配',.72)
 for(let j=0;j<3;j++){box(oak,-5.8+j*.47,1.14,B+.34,.43,.42,.38);box(milk,-5.8+j*.47,1.14,B+.54,.18,.074,.01)}
 panel(0,2.43,B+.1,1.07,.26,'1 F    ↑',ink)
 panel(1.17,1.1,B+.1,.15,.24,'↑');register(3.68,B+.96);sign(2.53,B+1.12,.92,'访客登记',.76)
 seat(-2.2,2.38,2.65,A);plant(-4.33,2.43)
 cabinet(5.67,1.69,1.36,.68,.69);stack(5.46,1.72,.7);cup(6,1.69,.7)
}
if(id===9){
 cabinet(2.56,-.32,.65,.83,1.65);plant(2.56,.80,.61)
 cabinet(-2.39,1.68,.91,.62,.54);tube(A,-2.39,.83,1.69,.265,.39,.75)
 tube(wood,-.54,.46,.03,.21,.18);tube(ink,-.54,.57,.03,.13,.05)
 for(let j of [-1,1]){block(-.49,j*.82,.55,.55);box(dark,1.23+j*.125,.068,1.82,.19,.09,.32)}
}
if(id===10){
 for(let j of [-1,1])box(wood,-1.56+j*.38,1.03,-.44,.065,2.09,.075).rotation.z=j*.145
 box(wood,-1.56,1.0,-.94,.07,2.24,.07).rotation.x=.463
 block(-1.56,-.44,1.19,.53);panel(-1.56,1.34,-.375,1.12,1.04,'',A,milk,true)
 box(oak,-1.56,.78,-.35,1.3,.058,.26)
 cabinet(2.32,-.2,.69,.88,1.36)
 for(let j=0;j<5;j++)tube(palette[j],2.31,1.01,-.66+j*.21,.165,.23)
 stack(.37,B+.68,.74)
}
if(id===11){
 cabinet(1.99,.28,.76,.94,1.87);tube(gold,1.98,1.16,.58,.44,.42)
 obj(new T.TorusGeometry(.33,.088,16,48),red,1.99,1.035,-.10,.88,.88,.88).rotation.x=Math.PI/2
 box(milk,.1,.756,B+.62,.84,.017,.59)
 for(let i=0;i<6;i++)box(blue,.1,.769,B+.43+i*.071,.71,.007,.009)
 for(let i=0;i<3;i++)box(dark,-1.39,.38+i*.38,.92,.52,.036,.52)
 panel(-1.21,2.45,B+.12,1.02,.25,'检修梯',A)
}


/* —— 新店通用件（rack/island/islandRack/pendant）—— */
function rack(x,z,len,h,n,cols,dir){const d=.44;block(x,z,d,len);box(dark,x,h/2,z,d,h,len);for(let i=0;i<n;i++){const y=.14+i*(h-.14)/n;box(oak,x+dir*.03,y,z,d+.05,.035,len+.02);const m=Math.floor(len/.19);for(let j=0;j<m;j++){const zz=z-len/2+(j+.5)*len/m,c=cols[(i*7+j*3)%cols.length],hh=.12+((i*5+j*11)%5)*.028;box(c,x+dir*.075,y+.018+hh/2,zz,d*.62,hh,len/m*.82)}}}
function island(x,z,w,d,h,c){block(x,z,w,d);box(c||oak,x,h-.03,z,w,.06,d);for(const i of [-1,1])for(const j of [-1,1])box(dark,x+i*(w/2-.07),h/2-.03,z+j*(d/2-.07),.07,h-.06,.07)}
function islandRack(x,z,w,d,h,cols){island(x,z,w,d,h,wood);const m=Math.floor(d/.22);for(let i=0;i<3;i++){const y=.28+i*.31;box(oak,x,y,z,w+.04,.035,d+.04);for(let j=0;j<m;j++){const zz=z-d/2+(j+.5)*d/m;for(const s of [-1,1]){const c=cols[(i*5+j*3+(s>0?1:0))%cols.length],hh=.14+((i+j*2)%4)*.02;box(c,x+s*w*.26,y+.02+hh/2,zz,w*.34,hh,.18)}}}}
function pendant(x,z,c='#ffe9b8',r=.14,y=2.15){const t=y+r*1.3;tube(ink,x,(t+H)/2,z,.018,H-t);ball(new T.MeshBasicMaterial({color:c}),x,y,z,r*2.2,r*2.6,r*2.2);tube(A,x,y-r*1.4,z,r*1.5,.05)}
/* —— id 12..23 站前 12 店 —— */
if(id===12){ // 青果 やまもと
 const veg=[['#cb5140',.115],['#5f8f4c',.085],['#e6a23c',.10],['#f3ead8',.12]];
 for(let k=0;k<3;k++){const x=-2.55+k*.62;box(wood,x,.13+k*.16,2.64,1.12,.26+k*.32,.38)}
 block(-1.93,2.64,2.36,.44);
 for(let k=0;k<3;k++){const x=-2.55+k*.62,y=.26+k*.32;for(let j=0;j<5;j++){const [c,s]=veg[(k+j)%4];ball(c,x-.42+j*.21,y+s*.45,2.62,s*2,s*1.6,s*1.9)}}
 panel(-1.93,.64,2.86,.66,.36,'本日 トマト','#243b2c','#f6f2df');
 rack(-X+.24,-.5,2.6,1.5,3,[red,leaf,'#e6a23c','#f3ead8',gold],1);
 island(.35,.95,1.1,.7,.45,wood);basket(-.12,.95,.19,.2);basket(.5,.95,.19,.2);
 for(let j=0;j<5;j++){ball(j%2?red:'#e6a23c',-.12+.07*Math.cos(j*1.26),.24+.02*(j%2),.95+.07*Math.sin(j*1.26),.1,.09,.1);ball(j%2?'#5f8f4c':red,.5+.07*Math.cos(j*1.26),.24+.02*(j%2),.95+.07*Math.sin(j*1.26),.1,.09,.1)}
 counter(2.9,B+.52,1.5,.9);register(3.2,B+.52,.9);box('#e8e4d8',2.42,1.0,B+.52,.28,.19,.26);tube(gold,2.42,1.12,B+.52,.15,.07);
 panel(-1.0,1.9,B+.1,1.7,.45,'本日 トマト   ¥198',A,milk);
 box(wood,1.5,.19,2.42,.52,.38,.42);box('#b08a5c',1.5,.57,2.42,.5,.36,.4);block(1.5,2.42,.56,.46);
 pendant(.35,.95,'#fff1c8',.15,2.05);pendant(-1.9,2.2,'#ffe9b8',.14,2.1);
}
if(id===13){ // パン工房 しおさい
 rack(X-.24,-.3,2.6,1.9,4,['#c98b4a','#e0b06e','#f5e6c8','#d9a05c'],-1);
 solid('#8f4438',-1.0,B+.42,1.9,1.1,.8);box(ink,-1.0,.55,B+.83,.86,.34,.03);box('#9aa3a6',-1.0,1.62,B+.42,1.9,.44,.8);box('#8a9296',-1.0,1.95,B+.42,.5,.3,.5);
 solid(oak,-2.6,1.5,1.5,.72,.62);glassBox(-2.6,1.02,1.5,1.44,.6,.58);box(milk,-2.6,1.33,1.5,1.5,.03,.62);
 for(let j=0;j<5;j++){ball('#c98b4a',-3.15+j*.27,.82,1.42,.2,.14,.16);ball('#f5e6c8',-3.15+j*.27,.82,1.6,.18,.12,.14)}
 panel(-2.6,.52,1.84,.62,.34,'焼きたて ¥180','#2b2b2b','#f7efcf');
 counter(1.3,B+.55,1.35,.9);register(1.55,B+.55,.9);
 for(let j=0;j<3;j++)box('#d9b98a',.8+j*.17,1.0,B+.55,.14,.2,.26);
 table(0,2.45,1.6,.62,.78);
 for(let j=0;j<4;j++){tube('#c98b4a',-.58+j*.38,.86,2.45,.2,.14);ball('#e0b06e',-.58+j*.38,.95,2.45,.16,.1,.13)}
 for(let j=0;j<3;j++)ball('#f5e6c8',-.4+j*.4,.87,2.28,.2,.14,.13);
 pendant(-2.6,1.45,'#ffe2a8',.14,2.12);pendant(1.0,.2,'#ffe2a8',.14,2.12);
}
if(id===14){ // 古書と珈琲 汐待屋
 rack(-X+.24,-.6,3.0,2.15,5,[red,blue,leaf,gold,milk,'#995569','#6f5a34'],1);
 shelf(-1.6,B+.2,1.9,true);
 counter(2.55,B+.55,1.5,.92);register(2.55,B+.55,.92);
 tube(gold,2.1,1.0,B+.55,.3,.16,.7);tube(ink,2.1,1.11,B+.55,.12,.05);box(ink,3.0,1.1,B+.52,.24,.36,.26);tube(ink,3.0,1.32,B+.52,.12,.1,.7);
 panel(.55,1.9,B+.08,1.1,.42,'珈琲  450','#2b2b2b','#f2e6c4');
 table(-2.05,.55,.66,.66,.74);seat(-2.05,1.22,.48,A,1);cup(-2.05,.5,.74);
 stack(1.42,2.75,0,5);stack(1.0,2.75,0,3);stack(.62,2.75,0,6);block(1.02,2.75,1.25,.48);
 box(wood,-2.9,.22,2.6,1.05,.44,.42);block(-2.9,2.6,1.05,.44);
 for(let j=0;j<5;j++){const m=box([red,blue,leaf,gold,'#995569'][j],-3.3+j*.2,.57,2.6,.16,.26,.24);m.rotation.x=-.22}
 pendant(-2.05,.55,'#ffdf9e',.12,1.95);pendant(.2,.2,'#ffe9b8',.14,2.2);
}
if(id===15){ // 駅前喫茶 ひばり
 counter(0,B+.55,3.4,.92);register(-.45,B+.55,.92);
 box('#c4cacb',-1.2,1.06,B+.52,.56,.32,.4);tube(ink,-1.2,1.06,B+.78,.1,.05);
 glassBox(.75,1.1,B+.5,.62,.36,.42);tube(milk,.75,.965,B+.5,.4,.03);
 for(let j=0;j<3;j++)ball(j%2?'#f2d27a':'#e8a23c',.6+j*.15,1.0,B+.5,.1,.07,.1);
 sign(0,B+.52,.92,'ひばり',.78);
 for(let k=0;k<2;k++){const z=-.55+k*1.5;table(-3.1,z,.7,.7,.74);seat(-3.1,z-.62,.5,A,-1);seat(-3.1,z+.62,.5,A,1);cup(-3.1,z,.74)}
 rack(3.72,-1.2,1.8,1.5,3,[ink,gold,red,blue,milk],-1);
 const ck=tube(gold,2.75,2.15,B+.07,.46,.05);ck.rotation.x=Math.PI/2;box(ink,2.75,2.2,B+.105,.025,.15,.012);box(ink,2.8,2.15,B+.105,.11,.022,.012);
 for(const [tx,tz] of [[-1.6,1.75],[1.0,2.05]]){table(tx,tz,.74,.64);seat(tx,tz-.64,.5,A,-1);seat(tx,tz+.64,.5,A,1);cup(tx-.12,tz,.74);box(milk,tx+.14,.775,tz,.09,.06,.09)}
 for(const x of [-1.15,0,1.15])pendant(x,-2.25,'#ffe2a8',.12,2.05);
}
if(id===16){ // 食堂 ひなた
 counter(0,B+.55,2.8,.9);register(.9,B+.55,.9);
 box('#c9ced0',-.8,1.01,B+.55,.98,.22,.5);for(let j=0;j<4;j++)box(milk,-1.16+j*.24,1.14,B+.55,.2,.04,.4);
 for(let i=0;i<5;i++)box(oak,2.1,.3+i*.09,-2.62,.6,.035,.42);block(2.1,-2.62,.64,.46);
 panel(-1.05,1.9,B+.08,1.2,.42,'本日のおすすめ','#22382f','#f4e9c8');
 for(const [tx,tz] of (opts.duplex?[[2.75,-1.25]]:[[-2.75,-1.25],[-2.75,.95],[2.75,-1.25]])){
  table(tx,tz,1.1,.74);for(const sx of [-.3,.3]){seat(tx+sx,tz-.62,.48,A,-1);seat(tx+sx,tz+.62,.48,A,1)}
  box(milk,tx,.752,tz,.3,.012,.22);
 }
 table(2.35,2.05,.74,.62);seat(2.35,1.41,.5,A,-1);seat(2.35,2.69,.5,A,1);cup(2.35,2.0,.74);
 if(!opts.duplex){
 solid(wood,-1.5,2.45,1.6,.85,.55);box(oak,-1.5,.875,2.45,1.66,.05,.6);
 for(let j=0;j<3;j++){const x=-2.05+j*.55;tube(milk,x,.93,2.42,.34,.03);ball('#f7f2e4',x,.97,2.42,.24,.07,.2);ball(['#c9783c','#7fae5a','#e8a23c'][j],x+.02,.99,2.44,.12,.06,.1)}
 }
 pendant(0,.3,'#ffe9b8',.15,2.2);if(!opts.duplex)pendant(-2.75,.95,'#ffe9b8',.13,2.1);pendant(2.75,-1.25,'#ffe9b8',.13,2.1);
}
if(id===17){ // 乾物 まるしお
 for(let i=0;i<3;i++){const z=-1.7+i*.85;tube(wood,-3.52,.42,z,.62,.84,.62);tube(dark,-3.52,.85,z,.64,.05);tube(ink,-3.52,.62,z,.645,.04)}
 block(-3.52,-.85,.66,2.6);
 for(let i=0;i<2;i++){const z=.85+i*.72;ball('#c9b48e',-3.52,.28,z,.64,.56,.6);ball('#bfa878',-3.52,.66,z,.34,.22,.34)}
 block(-3.52,1.21,.68,1.5);
 const rod=tube(wood,-.7,2.02,B+.42,.055,2.2);rod.rotation.z=Math.PI/2;block(-.7,B+.42,2.3,.16);
 for(let j=0;j<8;j++){const x=-1.65+j*.27,c=['#4a3a2c','#8d6a45','#6b5637','#a07850'][j%4];box(ink,x,1.72,B+.42,.02,.56,.02);box(c,x,1.34,B+.42,.13,.3,.1)}
 counter(2.55,B+.55,1.5,.9);register(2.85,B+.55,.9);box(ink,2.15,1.0,B+.55,.4,.14,.3);tube(gold,2.15,1.1,B+.55,.04,.34);
 panel(1.3,1.9,B+.08,1.0,.42,'本日 干物',A,milk);
 box('#c9a66b',1.35,.14,2.35,.62,.28,.44);box('#4a3a2c',1.22,.36,2.35,.24,.16,.3);box('#8d6a45',1.5,.36,2.35,.22,.14,.3);block(1.35,2.35,.66,.48);
 box('#8d6a45',-2.3,.16,2.6,.6,.32,.42);box('#6b5637',-1.7,.16,2.6,.6,.32,.42);box('#4a3a2c',-2.0,.48,2.6,.6,.32,.42);
 ball('#c9b48e',-2.88,.3,2.5,.62,.6,.56);block(-2.1,2.58,2.2,.5);
 pendant(.1,.2,'#ffe9b8',.14,2.15);pendant(-2.3,2.3,'#ffe9b8',.12,2.1);
}
if(id===18){ // 珈琲と軽食 ポプラ
 counter(.3,B+.55,2.6,.92);solid(A,-1.05,-1.35,.7,.87,1.9);box(oak,-1.05,.905,-1.35,.76,.07,1.96);block(-1.05,-1.35,.72,1.96);
 register(-.5,B+.55,.92);box('#c4cacb',.9,1.06,B+.52,.5,.32,.4);tube(ink,.9,1.06,B+.76,.1,.05);
 glassBox(.1,1.1,B+.5,.56,.34,.42);tube(milk,.1,.96,B+.5,.36,.03);ball('#f2d27a',.1,1.0,B+.5,.2,.07,.16);
 for(let j=0;j<3;j++)panel(-.55+j*.9,1.8,B+.07,.82,.38,['モーニング','ランチ','軽食'][j],A,milk);
 for(const x of [-.5,.15,.8]){tube(ink,x,.02,-1.88,.4,.04);tube(ink,x,.25,-1.88,.08,.46);tube(A,x,.51,-1.88,.38,.09,.38);block(x,-1.88,.42,.42)}
 solid('#e8ecec',-3.55,-1.2,.6,1.9,1.1);glassBox(-3.55,1.1,-.64,.5,1.2,.03);
 for(let i=0;i<3;i++){box(palette[i],-3.55,.6+i*.42,-.72,.4,.16,.2);box(milk,-3.55,.45+i*.42,-.62,.3,.05,.03)}
 for(const [tx,tz] of [[-2.7,1.55],[-1.45,2.2]]){table(tx,tz,.7,.62);seat(tx,tz-.6,.48,A,-1);seat(tx,tz+.6,.48,A,1);cup(tx,tz,.74)}
 {const tx=-.1,tz=1.4;table(tx,tz,1.0,.74);for(const sx of [-.28,.28]){seat(tx+sx,tz-.62,.48,A,-1);seat(tx+sx,tz+.62,.48,A,1)}}
 pendant(-1.05,-1.2,'#ffe9b8',.12,2.1);pendant(-2.7,1.55,'#ffe9b8',.12,2.1);
}
if(id===19){ // 文具と手紙 ふみや
 const cols=[A,red,leaf,gold,milk,'#995569'];
 islandRack(.55,-.3,.8,2.2,1.2,cols);islandRack(-1.55,-.3,.8,2.2,1.2,cols);
 solid(wood,-2.2,B+.22,2.4,1.9,.42);
 for(let r=0;r<6;r++)for(let c=0;c<6;c++){const x=-3.28+c*.42,y=.18+r*.3;box(oak,x,y,B+.44,.36,.24,.03);ball(gold,x,y,B+.46,.035,.035,.03)}
 cabinet(.2,B+.26,1.2,.9,.5);
 counter(2.9,B+.55,1.6,.9);register(3.1,B+.55,.9);box('#d9b98a',2.28,1.0,B+.52,.24,.2,.3);
 table(-2.4,1.6,1.0,.6,.74);box(milk,-2.4,.752,1.6,.5,.008,.3);box(A,-2.2,.76,1.62,.12,.012,.03);
 for(let k=0;k<3;k++){const z=2.74-k*.14,y=.17+k*.16,h=.34+k*.32;box(wood,-2.6,y,z,1.42,h,.16);
  for(let j=0;j<9;j++)tube(palette[(j+k*2)%6],-3.2+j*.15,y+h/2+.1,z,.028,.2)}
 block(-2.6,2.6,1.48,.5);
 pendant(-2.4,1.6,'#ffe9b8',.13,2.1);pendant(-.5,-.3,'#ffe9b8',.12,2.2);
}
if(id===20){ // 麺処 かもめ
 counter(0,B+.55,3.0,.92);solid(A,-1.85,-1.35,.68,.87,1.7);box(oak,-1.85,.905,-1.35,.74,.07,1.76);block(-1.85,-1.35,.7,1.76);
 for(const x of [-1.15,-.4,.35,1.1]){tube(dark,x,.02,-1.88,.42,.04);tube(ink,x,.25,-1.88,.08,.46);tube(A,x,.51,-1.88,.4,.09,.4);block(x,-1.88,.42,.42)}
 for(let j=0;j<3;j++)panel(-.9+j*.9,1.72,B+.07,.82,.36,['醤油','塩','味噌'][j],A,milk);
 rack(3.65,.2,1.2,1.0,2,[milk,'#b8c0c2',A],-1);
 solid('#8a9296',-2.4,2.55,1.6,.8,.5);tube('#3a3d40',-2.75,.95,2.55,.5,.3);tube(milk,-2.75,1.11,2.55,.52,.04);tube(milk,-2.35,.93,2.55,.42,.26);
 box(new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.32}),-2.75,1.42,2.55,.26,.4,.02);
 box(new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.22}),-2.7,1.55,2.6,.32,.44,.02);
 paperLantern(-.8,2.05,-1.7,.15);paperLantern(.8,2.05,-1.7,.15);
}
if(id===21){ // 和菓子 つきの木
 solid(oak,-.8,B+.5,2.4,.85,.66);glassBox(-.8,1.2,B+.5,2.36,.7,.62);box(wood,-.8,1.57,B+.5,2.44,.04,.68);
 for(let j=0;j<7;j++)ball(['#f4a6b8','#a9c98a','#fff6e8','#f2d27a'][j%4],-1.85+j*.34,.93,B+.5,.13,.11,.13);
 cabinet(1.3,B+.42,1.3,.82,.62);for(let i=0;i<3;i++)box(milk,1.3,.86+i*.02,B+.42,.6,.018,.4);
 tatami(-2.5,1.35,2.1,2.6);table(-2.5,1.5,.8,.55,.34);cup(-2.72,1.5,.34);cup(-2.28,1.5,.34);
 for(const [dx,dz] of [[-.62,0],[.62,0],[0,-.58],[0,.58]]){box(A,-2.5+dx,.085,1.5+dz,.5,.09,.5);block(-2.5+dx,1.5+dz,.5,.5)}
 panel(-2.95,1.65,B+.1,.62,1.35,'月',A,milk);
 island(.9,2.55,.9,.6,.8,wood);box(oak,.9,.82,2.55,.94,.04,.64);
 for(let j=0;j<3;j++)ball(['#f4a6b8','#a9c98a','#fff6e8'][j],.62+j*.28,.9,2.55,.15,.12,.15);
 glassBox(.9,1.06,2.55,.84,.42,.54);
 paperLantern(-2.5,2.05,1.5,.14);paperLantern(.4,2.15,2.35,.13);pendant(-.8,-1.3,'#ffe9b8',.13,2.1);
}
if(id===22){ // 魚屋 しおまち
 solid('#cfd6d8',-1.2,B+.5,2.6,.82,.8);box('#e8f4f8',-1.2,.84,B+.5,2.5,.04,.72);
 for(const x of [-2.0,-.7])box(ink,x,.9,B+.5,.05,.14,.74);
 for(let j=0;j<6;j++)fish(-2.25+j*.42,.94,B+.5+(j%2?.16:-.14),.42,['#7d97a8','#c98d6b','#8fb0c0'][j%3],(j%2?.12:-.1));
 tube(gold,.05,1.12,B+.45,.07,.5);box(gold,-.08,1.37,B+.45,.26,.05,.05);
 for(let k=0;k<2;k++){const z=-1.9+k*1.1;solid('#eef2f2',-3.55,z,.6,1.9,1.0);glassBox(-3.55,1.12,z+.51,.5,1.2,.03);for(let i=0;i<3;i++)box('#cfe4ea',-3.55,.55+i*.42,z+.3,.42,.16,.16)}
 solid(oak,3.0,-2.3,1.4,.88,.8);box('#c9a578',3.0,.9,-2.3,1.5,.05,.86);
 const bar=tube(ink,3.0,2.05,-2.55,.04,1.4);bar.rotation.z=Math.PI/2;
 for(let j=0;j<3;j++){const x=2.55+j*.45;tube(ink,x,1.85,-2.55,.015,.4);fish(x,1.62,-2.55,.42,j%2?'#c98d6b':'#7d97a8',1.5)}
 box(new T.MeshLambertMaterial({color:'#8fa5ad',transparent:true,opacity:.35}),1.0,.006,-1.1,1.6,.006,1.0);
 solid('#cfd6d8',-1.9,2.5,1.8,.8,.55);box('#e8f4f8',-1.9,.84,2.44,1.7,.06,.42);
 for(let j=0;j<5;j++)ball('#dff2f8',-2.5+j*.3,.89,2.5,.1,.07,.1);
 for(let j=0;j<4;j++)fish(-2.55+j*.42,.94,2.42,.4,['#7d97a8','#c98d6b'][j%2],.05);
 panel(-1.9,.55,2.79,.6,.3,'本日 ¥680','#2b2b2b','#f2e6c4');
 panel(1.2,1.9,B+.08,1.1,.42,'朝獲れ しおまち',A,milk);
 pendant(-1.9,2.2,'#e8f4ff',.13,2.12);pendant(.6,-.9,'#e8f4ff',.13,2.15);
}
if(id===23){ // 甘味処 かすみ
 solid(oak,-1.5,B+.5,2.2,.82,.66);glassBox(-1.5,1.14,B+.5,2.16,.62,.6);box(wood,-1.5,1.49,B+.5,2.24,.04,.68);
 for(let j=0;j<6;j++){const x=-2.35+j*.34;tube(['#7fae5a','#dba3b6','#f2e2c4','#e8a23c'][j%4],x,.93,B+.5,.14,.1);ball(['#f4a6b8','#a9c98a'][j%2],x,.99,B+.5,.07,.06,.07)}
 solid('#6b6f72',.6,B+.5,.9,.7,.66);ball(ink,.6,.86,B+.5,.44,.34,.44);tube(ink,.6,.62,B+.5,.1,.16);tube(gold,.6,1.05,B+.5,.08,.06);
 panel(2.35,1.95,B+.08,1.1,.42,'あんみつ  600',A,milk);
 for(const tx of (opts.duplex?[1.53]:[-3.05,-1.4]))for(const tz of [1.15,-.55]){
  table(tx,tz,.64,.64,.62);box(milk,tx,.63,tz,.2,.012,.2);
  for(const [dx,dz] of [[-.54,0],[.54,0],[0,-.54],[0,.54]])box(A,tx+dx,.085,tz+dz,.46,.09,.46);
 }
 if(!opts.duplex){
 solid(A,-2.4,2.76,1.9,.95,.44);box(oak,-2.4,.98,2.76,1.96,.06,.5);
 for(let j=0;j<2;j++){tube(milk,-2.85+j*.9,.98,2.62,.14,.03);ball('#7fae5a',-2.85+j*.9,1.0,2.62,.1,.05,.1)}
 paperLantern(-2.2,2.08,1.35,.15); }paperLantern(-.2,2.1,1.35,.15);
}
if(id===24){ // 港の直売所 しおさい市場
 for(const [x,z,top] of [[-4.4,-1.8,'#e8f4f8'],[-1.9,-1.8,'#e8f4f8'],[-4.4,.8,'#d9c9a0'],[-1.9,.8,'#d9c9a0']]){island(x,z,1.5,1.3,.82,wood);box(top,x,.84,z,1.44,.05,1.24)}
 for(let j=0;j<5;j++){fish(-4.95+j*.27,.9,-1.95,.3,['#7d97a8','#c98d6b'][j%2],.04);fish(-4.95+j*.27,.9,-1.65,.3,['#8fb0c0','#c98d6b'][j%2],-.04)}
 for(let j=0;j<6;j++)ball(['#f2e2c4','#dba3b6','#e8d9b0'][j%3],-2.55+j*.24,.9,-1.8+(j%2?.2:-.2),.14,.1,.14);
 for(let j=0;j<4;j++){box('#8d6a45',-4.95+j*.36,.94,.8,.32,.2,.34);box('#4a3a2c',-4.95+j*.36,1.06,.8,.28,.06,.3)}
 for(let j=0;j<4;j++){box('#c9a66b',-2.45+j*.34,.94,.8,.3,.2,.32);box(['#6b5637','#a07850'][j%2],-2.45+j*.34,1.06,.8,.26,.06,.28)}
 island(-2.4,2.9,1.8,1.1,.82,wood);box('#e8f4f8',-2.4,.84,2.9,1.72,.05,1.02);
 for(let j=0;j<6;j++)fish(-3.1+j*.28,.9,2.8,.34,['#7d97a8','#c98d6b','#8fb0c0'][j%3],.06);
 island(2.7,2.9,1.7,1.1,.82,wood);box('#d9c9a0',2.7,.84,2.9,1.62,.05,1.02);
 for(let j=0;j<5;j++)ball('#c9a66b',2.1+j*.3,.9,2.9,.22,.12,.2);
 counter(2.2,B+.55,2.0,.92);register(2.2,B+.55,.92);box(ink,1.6,.965,B+.55,.34,.07,.26);
 for(const [x,z,t] of [[-4.4,-1.05,'鮮魚'],[-1.9,-1.05,'貝'],[-4.4,1.55,'干物'],[-1.9,1.55,'海産']]){panel(x,2.28,z,1.0,.3,t,A,milk);tube(ink,x,2.7,z,.015,.3)}
 for(const x of [-4.4,-1.9])for(const z of [-1.8,.8])pendant(x,z,'#eaf4f2',.14,2.32);
 box('#edbb49',-1.0,.005,-.9,.08,.006,5.0);box('#edbb49',1.05,.005,-.6,.08,.006,5.4);
 shutter(0,2.56,Z-.08,1.62,.42);for(const s of [-1,1])box('#8a9296',s*.83,2.45,Z-.08,.05,.9,.07);
 panel(4.6,1.9,B+.08,1.6,.45,'本日の水揚げ','#2b2b2b','#f2e6c4');
}

const lights=new T.Group();root.add(lights);group=lights; if(!night&&!station)for(let j of [-1,1]){
 if(opts.duplex&&j<0)continue;
 let x=j*X*.57,z=-Z*.33
 tube(ink,x,H-.18,z,.023,.36);tube(A,x,H-.43,z,.16,.18,2.6);ball(new T.MeshBasicMaterial({color:0xffefbc}),x,H-.526,z,.2,.14,.2)
}
return {root,blocks,groups:{furniture,front,left,right,back,ceiling,divider,lights},helpers:{obj,box,ball,tube,block,solid,panel,plant,table,seat,cup,shelf,counter,sign,register,stack,cabinet,setGroup(g){group=g}},dims:{W,D,H,entry,gate,station,north,east,span,X,Z}};
}
