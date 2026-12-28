{
 // Station shops A–F. All small props sit on existing counters or hang from the back wall.
 if (/^shop[A-F]$/.test(key)) {
  const previousGroup=group;
  group=root;
  function variant(draw) {
   const start=root.children.length;
   draw();
   return root.children.slice(start);
  }
  function toggle(label,on,off,draw,rest=()=>{}){
   const a=variant(draw), b=variant(rest);
   let active=false;
   for(const m of a.concat(b))m.userData.detailDynamic=true;
   for(const m of a)m.visible=false;
   detailAction(label,()=>{
    active=!active;
    for(const m of a)m.visible=active;
    for(const m of b)m.visible=!active;
    return active?on:off;
   });
  }
  const glow=c=>new T.MeshBasicMaterial({color:c});
  if(key==='shopA'){
   // Slatted produce tray and brass weighing pan
   box(oak,.35,.478,.95,1.06,.056,.64);
   for(const i of [-1,1]){
    box(wood,.35,.55,.95+i*.307,1.06,.12,.026);
    box(wood,.35+i*.515,.55,.95,.03,.12,.59);
   }
   function fruit(x,y,z,c){
    ball(c,x,y,z,.165,.152,.16);
    ball(leaf,x+.025,y+.078,z,.082,.023,.048).rotation.z=.42;
   }
   function tray(c){for(let i=0;i<5;i++)for(let j=-1;j<=1;j++)fruit(-.05+i*.2,.58,.95+j*.18,c)}
   toggle('换一筐鲜果','把橘子换成了红苹果。','又摆上了今早送到的橘子。',()=>tray('#c84232'),()=>tray('#f6a136'));
   tube('#bbb4a1',2.42,1.19,B+.52,.44,.075,.52);
   toggle('用秤称梨','两颗青梨放上秤盘，刚好一斤。','把梨从秤盘上取下来了。',()=>{
    for(const x of [2.325,2.515])fruit(x,1.30,B+.52,'#c9ca56');
   });
  }
  if(key==='shopB'){
   const z=B+.86;
   box('#b9a693',-1,.806,z,1.08,.041,.082);
   for(const x of [-1.72,-1.57,-.43,-.28])tube(gold,x,.93,z,.092,.078).rotation.x=Math.PI/2;
   box('#595453',-1,.424,z,.8,.03,.048);
   for(let i=0;i<3;i++)ball('#be833d',-1.25+.25*i,.49,z,.21,.115,.065);
   toggle('切换烤炉照明','炉灯亮了，能看清面包上的金黄脆皮。','关掉了烤炉的照明灯。',()=>{
    box(glow('#ff9338'),-1,.636,z,.75,.05,.02);
    for(let j=0;j<3;j++)ball(glow('#ffd183'),-1.25+.25*j,.505,z+.025,.17,.061,.03);
   });
   panel(-1,1.62,B+.86,1.38,.265,'しおさい製パン','#7b4332',milk);
   for(let j=0;j<3;j++)box('#dbc197',-2.93,1.39+.12*j,1.5,.56,.117,.38);
   toggle('系上礼盒缎带','把出炉的点心扎成一份红色礼盒。','解开缎带，礼盒可以重新分装了。',()=>{
    box(red,-2.93,1.514,1.5,.067,.37,.39);
    box(red,-2.93,1.696,1.5,.565,.014,.065);
    for(const i of [-1,1])ball(red,-2.93+i*.062,1.74,1.5,.153,.073,.083).rotation.z=i*.36;
   });
  }
  if(key==='shopC'){
   // Library display shelf and green enamel reading lamp
   box(wood,.54,1.058,B+.24,1.84,.073,.45);
   for(const x of [-.16,1.24])box(dark,x,.974,B+.19,.065,.14,.29);
   for(let j=0;j<5;j++){
    const h=.26+.039*(j%3),x=-.28+j*.083;
    box(palette[j],x,1.095+h/2,B+.22,.078,h,.255);
    box(gold,x,1.15,B+.352,.066,.023,.013);
   }
   toggle('翻阅海边手记','摊开手记，书签停在画着灯塔的那一页。','合上手记，留好红色书签。',()=>{
    for(const s of [-1,1]){
     box(blue,.55+s*.169,1.26,B+.265,.34,.344,.043).rotation.y=s*.15;
     box(milk,.55+s*.158,1.26,B+.298,.308,.319,.031).rotation.y=s*.15;
     for(let j=0;j<4;j++)box(wood,.55+s*.16,1.35-.05*j,B+.319,.218,.009,.006).rotation.y=s*.15;
    }
    box(red,.58,1.25,B+.349,.023,.35,.01);
   },()=>{box(blue,.55,1.272,B+.28,.308,.355,.074);box(gold,.55,1.32,B+.324,.21,.053,.01)});
   tube(gold,-1.85,.764,.34,.18,.048);tube(gold,-1.85,.965,.34,.026,.388);
   tube('#236755',-1.85,1.16,.34,.139,.158,2.15);
   toggle('开关阅读灯','桌上的绿罩灯亮了。','关掉阅读灯，留下一盏吊灯。',()=>{
    tube(glow('#fff7b4'),-1.85,1.079,.34,.268,.015);
    ball(glow('#fff4a3'),-1.85,1.056,.34,.084,.082,.084);
    tube('#f5ca84',-1.85,.742,.34,.231,.003);
   });
  }
  if(key==='shopD'){
   panel(0,2.18,B+.08,1.96,.342,'汐見駅　発車案内','#203637',milk);
   toggle('翻动发车牌','翻到下一班，海岸方向的普通列车。','翻回首班，港口方向的快速列车。',
    ()=>panel(0,1.748,B+.08,1.96,.37,'10:42　普通　海岸','#21383d','#ffe295'),
    ()=>panel(0,1.748,B+.08,1.96,.37,'09:18　快速　港口','#21383d','#abefdc'));
   for(const x of [-1.067,1.067])box(oak,x,1.959,B+.08,.064,.922,.079);
   for(const z of [-.55,.95])tube('#b97955',-2.89,.75,z+.16,.215,.02);
   toggle('调两杯蜜瓜苏打','给窗边两张桌各送了一杯蜜瓜苏打。','收走空杯，留下软木杯垫。',()=>{
    for(const z of [-.39,1.11]){
     tube('#65c998',-2.89,.893,z,.153,.266,.76);
     ball('#fff4d9',-2.89,1.045,z,.154,.117,.152);
     ball(red,-2.865,1.113,z,.053,.05,.053);
     box(milk,-2.944,1.08,z,.012,.275,.012).rotation.z=.223;
    }
   });
  }
  if(key==='shopE'){
   // Split curtain above the food pass, lacquered set meal on the east table
   box(dark,.56,2.56,B+.62,1.64,.052,.053);
   function curtain(h){
    for(let j=0;j<4;j++){
     const x=.56+(j-1.5)*.388;
     box('#a73c2b',x,2.56-h/2,B+.62,.369,h,.024);
     box(milk,x,2.61-h,B+.638,.364,.021,.008);
     if(h>.4)tube(milk,x,2.32,B+.64,.16,.013).rotation.x=Math.PI/2;
    }
   }
   toggle('放下出餐口暖帘','朱红色暖帘垂在出餐口上方。','把暖帘卷了起来。',()=>curtain(.72),()=>curtain(.177));
   box('#612c24',3.035,.759,-1.25,.49,.038,.43);
   for(const z of [-1.088,-1.061])box(oak,3,.791,z,.351,.016,.016);
   toggle('摆好午间定食','白饭、味噌汤和煎鱼都上桌了。','把碗碟送回了出餐口。',()=>{
    for(const x of [2.882,3.116]){
     tube(x<3?blue:ink,x,.831,-1.22,.189,.105,.6);
     ball(x<3?milk:'#ae613d',x,.879,-1.22,.168,x<3?.088:.018,.168);
    }
    box(milk,3,.791,-1.394,.4,.025,.123);
    ball('#db8544',3,.83,-1.394,.276,.059,.086);
    for(let i=0;i<4;i++)box(dark,2.921+.051*i,.857,-1.394,.009,.006,.054).rotation.y=.28;
   });
  }
  if(key==='shopF'){
   tube('#c48c39',2.15,1.294,B+.55,.444,.063,.58);
   toggle('称一包昆布','捆好的昆布稳稳落在黄铜秤盘上。','把昆布包从秤上取了下来。',()=>{
    for(let j=0;j<4;j++)box(j%2?'#374237':'#586035',2.15,1.342+j*.033,B+.55,.294,.032,.195);
    box(milk,2.15,1.394,B+.55,.065,.14,.205);
   });
   for(let j=0;j<8;j++)box(milk,-1.65+j*.27,1.36,B+.476,.135,.044,.014);
   box(wood,-.7,.799,B+.31,2.24,.075,.557);
   for(const x of [-1.582,.182])box(dark,x,.397,B+.31,.082,.79,.428);
   block(-.7,B+.31,2.24,.557);
   for(let j=0;j<5;j++)tube('#945732',-1.5+.4*j,.978,B+.34,.332,.28,.86);
   toggle('打开干货罐','五罐干货里有虾干、豆子和干贝。','把干货罐逐一盖好，隔开海风里的潮气。',()=>{
    for(let j=0;j<5;j++){
     const x=-1.5+.4*j,c=['#ec915f','#948152','#ebc088'][j%3];
     tube(dark,x,1.12,B+.34,.286,.009);
     for(let k=0;k<7;k++)ball(c,x+.088*Math.sin(k),1.142,B+.34+.088*Math.cos(k),.078,.069,.081);
    }
   },()=>{for(let j=0;j<5;j++){
    tube(oak,-1.5+.4*j,1.143,B+.34,.355,.05);
    tube(dark,-1.5+.4*j,1.178,B+.34,.075,.024);
   }});
  }
  group=previousGroup;
 }
}

