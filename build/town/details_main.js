// Counters and displays use town units. Shared interiors have metre-scaled holders.
function mainDecor(h,o,detailAction){
 const key=o.key, B=-(o.d||0)/2, milk='#fff1d7', ink='#303241', brass='#dbae60', red='#cc5647', teal='#27695f';
 const g=new THREE.Group();g.name='details:'+key;h.add(g);
 if(key==='station'||key==='aqua')g.scale.setScalar(1/UNIT);
 let target=g;
 const block=(c,x,y,z,w,t,d)=>box(target,w,t,d,c,x,y,z);
 const pot=(c,x,y,z,r,t,b=r)=>cyl(target,r,b,t,c,x,y,z,16);
 function oval(c,x,y,z,w,t,d){
   const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat(c));
   m.position.set(x,y,z);m.scale.set(w,t,d);target.add(m);return m;
 }
 function label(str,x,y,z,w,t,c=teal){
   const m=textPanel(str,w,t,{bg:c,fg:milk,border:brass,fs:.56});
   m.position.set(x,y,z);target.add(m);
 }
 function toggle(name,on,off,draw){
   const set=new THREE.Group();g.add(set);target=set;draw();target=g;set.visible=false;
   set.name="detail:"+name;
   detailAction(name,()=>{set.visible=!set.visible;return set.visible?on:off});
 }
 if(key==='cafe'){
   label('凪   •   自家焙煎',-.37,.4,B+.065,.31,.103);
   const z=B+.166;
   block('#864d34',-.423,.262,z,.098,.092,.095);
   pot(brass,-.423,.341,z,.06,.067,.026);
   pot(ink,-.423,.378,z,.061,.01);
   block(brass,-.423,.268,z+.05,.05,.009,.009);
   for(const [x,a] of [[-.25,.06],[.22,.04]]){
     const service=new THREE.Group();service.name=x>0?'cafe:windowCup':'cafe:counterCup';g.add(service);target=service;
     pot(milk,x,.165,a,.058,.01);pot(teal,x,.196,a,.038,.052,.03);
     oval(teal,x+.038,.199,a,.015,.014,.007);target=g;
   }
   toggle('冲泡双人咖啡','两杯手冲放上圆桌，奶泡浮成一颗心。','杯子洗净了。',()=>{
     for(const [x,a] of [[-.25,.06],[.22,.04]]){
       pot('#71412c',x,.223,a,.034,.004);
       for(const s of [-1,1])oval(milk,x+s*.007,.226,a,.009,.002,.016).rotation.y=-s*.52;
     }
   });
   toggle('添满咖啡豆','铜斗里装满了深烘咖啡豆。','咖啡豆磨完了。',()=>{
     for(let i=0;i<12;i++)oval('#522d21',-.423+.036*Math.sin(i*2.4),.387+i*.001,z+.036*Math.cos(i*2.4),.014,.011,.01);
     oval('#704530',-.423,.398,z,.029,.019,.029);
   });
 }
 if(key==='cake'){
   const z=B+.2;
   pot(brass,.16,.174,.12,.054,.028,.029);pot(milk,.16,.192,.12,.075,.01);
   for(const x of [-.47,.37])block(brass,x,.2,z+.086,.008,.165,.008);
   for(const x of [-.17,.07])block(brass,x,.316,z+.084,.006,.095,.006);
   label('はな   /   季節の苺',-.05,.389,z+.088,.32,.076,'#a05266');
   block('#ab5869',-.554,.12,z,.15,.184,.16);
   block(milk,-.554,.217,z,.164,.012,.17);
   block('#f6c1cf',-.554,.274,z,.124,.102,.126);
   toggle('装饰草莓蛋糕','草莓沿着奶油边围成一圈，蛋糕上桌了。','蛋糕已从高脚盘撤下。',()=>{
     pot('#e9ad72',.16,.227,.12,.061,.06);pot(milk,.16,.261,.12,.064,.017);
     for(let i=0;i<7;i++)oval(red,.16+.046*Math.sin(i*.898),.278,.12+.046*Math.cos(i*.898),.012,.016,.012);
   });
   toggle('系礼盒蝴蝶结','包装台上的礼盒系好了红缎带。','红缎带已解开。',()=>{
     block(red,-.554,.276,z,.016,.105,.13);block(red,-.554,.327,z,.127,.005,.015);
     for(const s of [-1,1])oval(red,-.554+s*.024,.343,z,.028,.012,.018).rotation.z=s*.45;
   });
 }
 if(key==='books'){
   label('汐見書房   /   今月の一冊',-.1,.49,B+.126,.51,.086,'#623b31');
   pot(brass,.202,.16,.023,.025,.009);pot(brass,.202,.231,.023,.004,.142);
   pot(teal,.202,.312,.023,.023,.045,.056);
   for(const s of [-1,1])block(milk,.096+s*.06,.276,.08,.118,.012,.113).rotation.z=s*.083;
   toggle('开关阅读灯','黄铜台灯亮了。','台灯已关。',()=>{
     pot(milk,.202,.289,.023,.052,.008).material=mat(milk,{emissive:'#ffc661',emissiveIntensity:1.45});
     oval('#ffcd79',.202,.282,.023,.018,.018,.018);
   });
   toggle('夹入枫叶书签','枫叶夹在了《海边来信》第十七页。','书签已取出。',()=>{
     block(red,.059,.288,.106,.018,.004,.115);
     for(let i=-2;i<=2;i++)oval('#ce6428',.059+i*.008,.292,.064,.008,.003,.021).rotation.y=-i*.45;
   });
 }
 if(key==='diner'){
   label('港食堂   ｜   焼き魚定食',0,.52,B+.075,.6,.132,'#254136');
   for(const x of [-.22,.2]){
     const z=x<0?.08:.1;
     block(ink,x,.166,z,.139,.009,.107);pot(milk,x,.175,z,.044,.009);
     for(const s of [-1,1])block(brass,x,.174,z+.048+s*.004,.124,.005,.004);
   }
   for(const s of [-1,1]){
     pot(teal,s*.45,.254,B+.17,.027,.076);
     for(let i=-2;i<=2;i++)block(brass,s*.45+i*.008,.32,B+.17,.005,.097,.005).rotation.z=-i*.05;
   }
   toggle('端上烤鱼定食','左桌的烤鱼配了一片柠檬。','烤鱼盘已清空。',()=>{
     oval('#c78648',-.22,.19,.08,.039,.013,.02);
     for(let i=-1;i<=1;i++)block('#764436',-.22+i*.014,.202,.08,.004,.003,.024).rotation.y=.32;
     pot('#ffda55',-.23,.187,.055,.014,.009);
   });
   toggle('盛一碗米饭','右桌的米饭盛好了。','饭碗已收回。',()=>{
     pot(red,.2,.202,.1,.043,.042,.023);oval(milk,.2,.223,.1,.04,.021,.04);
   });
 }
 if(key==='market'){
   const x=o.w/2-.17,z=B+.211;
   block(ink,x,.228,z,.147,.388,.009);
   for(let i=0;i<3;i++){
     block(milk,x,.067+i*.114,z+.023,.15,.008,.046);
     for(let j=-1;j<=1;j++){
       pot([red,teal,brass][i],x+j*.045,.111+i*.114,z+.022,.017,.08);
       pot(milk,x+j*.045,.154+i*.114,z+.022,.013,.006);
     }
   }
   label('冷飲',x,.431,z+.02,.149,.048);
   label('海風   /   朝市',0,.231,B+.038,.35,.088);
   toggle('装一袋蜜柑','收银台旁放好了一袋蜜柑。','蜜柑已放回货架。',()=>{
     block('#d0a376',-.277,.249,.126,.06,.086,.063);
     for(const s of [-1,1])oval('#f48b32',-.277+s*.016,.295,.126,.018,.018,.018);
     block(teal,-.277,.25,.159,.044,.02,.003);
   });
   toggle('翻转特价牌','鲜果区挂出了今日特价。','鲜果区恢复原价。',()=>{
     label('本日特価   みかん',0,.225,B+.301,.358,.08,'#a43c32');
     for(const s of [-1,1])block(brass,s*.14,.113,B+.284,.007,.165,.007);
   });
 }
 if(key==='cinema'){
   label('夏の特集    潮騒',-.37,.682,.447,.52,.1,'#853243');
   for(const x of [-.93,-.76,-.59,-.42,-.25,-.08]){
     pot(brass,x,.766,.444,.026,.018).rotation.x=Math.PI/2;
   }
   toggle('装一桶爆米花','前台装好了一桶奶油爆米花。','爆米花桶已收走。',()=>{
     pot(red,-.448,.318,.749,.055,.119,.04);
     pot(milk,-.448,.371,.749,.056,.011);
     for(let i=0;i<16;i++)oval(i%2?milk:brass,-.448+.039*Math.sin(i*2.4),.383+i*.001,.749+.039*Math.cos(i*2.4),.014,.017,.016);
     oval(milk,-.448,.399,.749,.036,.026,.035);
   });
   toggle('开关放映厅壁灯','两侧的金色壁灯亮了。','壁灯熄灭，准备放映。',()=>{
     for(const s of [-1,1])for(let i=0;i<6;i++)block(milk,s*1.128,.49,-o.d/2+.282+i*.274,.018,.124,.046).material=mat(milk,{emissive:'#ffb454',emissiveIntensity:1.2});
   });
 }
 if(key==='aqua'){
   const z=-9.5*Math.SQRT2*UNIT/2;
   for(const s of [-1,1])for(let i=0;i<9;i++){
     const x=s*(.17+i*.147);
     for(const a of [-1,0,1])oval(i%3?'#32856d':'#da735e',x+a*.024,.16,z+.356,.014,.06+.016*(i%4),.016).rotation.z=-a*.35;
   }
   toggle('开关气泡幕','大缸里升起四串细密的气泡。','气泡幕停了。',()=>{
     for(const x of [-1.22,-.35,.35,1.22])for(let i=0;i<12;i++){
       const r=.006+(i%3)*.003;
       oval('#b9f8ff',x+.02*Math.sin(i*7),.2+i*.055,z+.373,r,r,r);
     }
   });
   toggle('切换海月夜灯','两侧水母缸亮起紫色夜灯。','水母缸恢复海蓝色。',()=>{
     for(const s of [-1,1]){
       block('#8565bf',s*1.896,.36,z+.078,.503,.43,.012);
       block(milk,s*1.896,.574,z+.226,.51,.016,.3).material=mat('#ddafff',{emissive:'#b77eff',emissiveIntensity:1.3});
     }
   });
 }
 if(key==='station'){
   const x=-1.34,z=.324;
   block(teal,x,.165,z,.158,.33,.136);label('きっぷ',x,.263,z+.07,.13,.07,ink);
   block(ink,x,.19,z+.07,.108,.019,.009);
   for(let i=-1;i<=1;i++)pot(i?milk:brass,x+i*.038,.135,z+.072,.012,.008).rotation.x=Math.PI/2;
   block('#345671',.955,.085,.38,.48,.17,.136);
   block(brass,.955,.179,.38,.49,.018,.149);
   label('案内所',.955,.11,.45,.29,.076);
   toggle('打印纪念车票','左侧售票机吐出一张海岸公园纪念票。','取走了纪念车票。',()=>{
     block(milk,x,.173,z+.103,.087,.005,.071).rotation.x=.48;
     block(red,x,.16,z+.129,.055,.005,.01).rotation.x=.48;
   });
   toggle('摆出观光指南','问讯台摆出了三色观光折页。','观光折页已收起。',()=>{
     for(let i=-1;i<=1;i++){
       block([red,teal,brass][i+1],.955+i*.108,.252,.38,.096,.128,.025);
       block(milk,.955+i*.108,.28,.395,.073,.023,.006);
     }
   });
 }
}
