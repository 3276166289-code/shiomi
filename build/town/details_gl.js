// Merchant displays on existing counters, in room-local metres.
if (/^shop[G-L]$/.test(key) || key === 'wh3') {
 group=root;
 const pink='#ee98a1', mint='#93b96c', ice='#cce9ef', white='#fffaf0';
 function swap(label,show,hide,yes,no){
  let active=false;
  function set(on){
   active=on;
   for(const m of show)m.visible=on;
   for(const m of hide)m.visible=!on;
  }
  set(false);
  detailAction(label,()=>{set(!active);return active?yes:no});
 }
 function bud(x,y,z,c){
  tube(A,x,y+.09,z,.125,.18,.75);
  for(let j=-1;j<=1;j++){
   const dx=j*.067, h=j?.17:.23;
   tube(leaf,x+dx/2,y+.18+h/2,z,.012,h+.01).rotation.z=-j*.38;
   ball(j?milk:c,x+dx,y+.18+h,z,.095,.072,.09);
  }
 }
 if(key==='shopG'){
  // Hinged sandwich press and a plated breakfast opposite the window.
  box(ink,-1.05,1.005,-1.18,.54,.13,.49);
  box('#bab9ad',-1.05,1.08,-1.18,.49,.024,.43);
  for(let i=0;i<2;i++){
   const x=-1.16+i*.22;
   box(gold,x,1.12,-1.18,.208,.056,.28);
   for(let n=-1;n<=1;n++)box(wood,x+n*.045,1.151,-1.18,.015,.008,.235);
  }
  const lid=box(A,-1.05,1.39,-1.415,.54,.48,.082);
  const grip=box(ink,-1.05,1.57,-1.354,.36,.055,.057);
  const lamp=ball(new T.MeshBasicMaterial({color:0xff713a}),-1.05,1.01,-.929,.054,.054,.023);
  lamp.visible=false;
  detailAction('开合热压机',()=>{
   const on=lamp.visible=!lamp.visible;
   lid.rotation.x=on?Math.PI/2:0;
   lid.position.set(-1.05,on?1.201:1.39,on?-1.18:-1.415);
   grip.position.set(-1.05,on?1.27:1.57,on?-1.01:-1.354);
   return on?'红灯亮起，吐司正在热压。':'掀起压板，两片吐司烙上了条纹。';
  });
  bud(-.48,.74,1.19,gold);
  box(dark,-.02,.758,1.45,.64,.036,.48);
  tube(white,-.075,.788,1.45,.36,.026);
  cup(.202,1.42,.776);
  const meal=[box(gold,-.075,.825,1.45,.22,.05,.23),ball(white,-.08,.856,1.45,.21,.027,.19),ball('#ffad2f',-.09,.88,1.45,.095,.048,.095)];
  swap('摆放早餐',meal,[],'窗边托盘上多了一份煎蛋吐司。','收走吐司，留下咖啡。');
 }
 if(key==='shopH'){
  // A writing desk and a shelf of miniature landscape prints.
  tube(A,-2.79,.825,1.49,.145,.17);
  for(let j=-2;j<=2;j++)tube(palette[j+2],-2.79+j*.026,.965,1.49,.014,.225).rotation.z=-j*.075;
  box(dark,-2.04,.767,1.43,.115,.054,.114);
  tube(gold,-2.04,.818,1.43,.065,.061);
  const lines=[];
  for(let j=0;j<4;j++)lines.push(box(A,-2.455,.759,1.525+j*.047,j===3?.145:.285,.004,.01));
  lines.push(ball(red,-2.245,.766,1.701,.069,.022,.069));
  swap('写信落款',lines,[],'钢笔写满四行，最后盖上一枚朱印。','换上一张空白信笺。');
  box(wood,.2,1.03,B+.38,1.1,.23,.09);
  const cards=[],backs=[];
  for(let j=-1;j<=1;j++){
   const x=.2+j*.352;
   cards.push(box([blue,A,'#cf8066'][j+1],x,1.088,B+.451,.307,.31,.033),
    ball(milk,x+.065,1.15,B+.472,.079,.079,.01),
    box(ice,x,.995,B+.473,.304,.119,.012));
   backs.push(box(milk,x,1.088,B+.451,.307,.31,.033),box(red,x+.1,1.183,B+.472,.061,.073,.01));
  }
  swap('翻转明信片',cards,backs,'柜上的三张明信片拼出海港日落。','翻回背面，右上角贴着红邮票。');
 }
 if(key==='shopI'){
  // Condiments, chopstick holder and two full ramen bowls.
  for(let j=0;j<3;j++){
   const x=-.25+j*.18;
   tube([dark,red,oak][j],x,1.025,B+.4,.138,.21);
   tube(ink,x,1.154,B+.4,.09,.05);
   box(milk,x,1.03,B+.468,.071,.082,.012);
  }
  tube(wood,-1.85,1.065,-.77,.19,.25);
  for(let j=-2;j<=2;j++)tube(oak,-1.85+j*.032,1.26,-.77,.019,.324).rotation.z=-.045*j;
  const egg=[],greens=[];
  for(const x of [-1.05,.96]){
   const z=B+.61;
   box(ink,x,.937,z,.66,.034,.55);
   tube(milk,x,1.056,z,.45,.204,.48);
   tube(A,x,1.136,z,.442,.025,.948);
   tube('#ad6539',x,1.161,z,.409,.012);
   for(let j=-1;j<=1;j++)ball(gold,x,1.171,z+.038*j,.26,.02,.024);
   egg.push(ball(white,x-.082,1.19,z+.035,.166,.062,.13),ball('#ffa834',x-.082,1.22,z+.035,.088,.021,.082));
   for(let j=0;j<3;j++){
    const sheet=box('#243f36',x+.045+j*.048,1.243,z-.077,.087,.237,.018);
    sheet.rotation.z=.32-j*.32;greens.push(sheet);
   }
  }
  swap('加半颗溏心蛋',egg,[],'两碗面各添了半颗溏心蛋。','取下鸡蛋，露出金黄的面条。');
  swap('插上海苔',greens,[],'海苔沿着碗边排成扇形。','收起海苔，留一碗清汤面。');
 }
 if(key==='shopJ'){
  bud(-1.8,1.59,B+.5,pink);
  const x=1.3,z=B+.42;
  box(dark,x,.949,z,.58,.085,.393);
  const wrap=[box(pink,x,1.101,z,.61,.08,.42),box(A,x,1.147,z,.053,.016,.425),box(A,x,1.15,z,.616,.016,.042)];
  for(const s of [-1,1])wrap.push(ball(A,x+s*.068,1.18,z,.153,.06,.059));
  for(let j=0;j<3;j++)for(let i=0;i<2;i++)ball([pink,mint,milk][j],x+(j-1)*.177,1.03,z+i*.17-.085,.15,.108,.15);
  swap('开合点心盒',wrap,[],'樱色盒盖上系好了松绿缎带。','盒中排着六枚三色和果子。');
  tube(dark,-2.5,.355,1.5,.217,.03);
  const pinkBud=[],rabbit=[];
  for(let j=0;j<5;j++){
   const a=j*Math.PI*.4;
   pinkBud.push(ball(pink,-2.5+Math.sin(a)*.05,.408,1.5+Math.cos(a)*.05,.09,.074,.09));
  }
  pinkBud.push(ball(gold,-2.5,.437,1.5,.056,.031,.056));
  rabbit.push(ball(white,-2.5,.431,1.5,.163,.13,.15));
  for(const s of [-1,1])rabbit.push(ball(white,-2.5+s*.032,.524,1.5,.04,.106,.04),ball(red,-2.5+s*.031,.452,1.567,.017,.017,.017));
  swap('更换茶席点心',rabbit,pinkBud,'茶席上摆了一只雪兔。','换回五瓣樱花糕。');
 }
 if(key==='shopK'){
  const water=new T.MeshBasicMaterial({color:0x8cdcec});
  const spray=[tube(water,-.188,1.119,B+.45,.036,.458)];
  for(let j=0;j<7;j++)spray.push(ball(water,-.188+Math.sin(j*2.4)*.085,.91+j%3*.025,B+.45+Math.cos(j*2.4)*.085,.028,.043,.028));
  swap('冲洗鱼槽',spray,[],'清水从黄铜龙头冲进右侧鱼槽。','关紧龙头，水花停了。');
  box(A,3.21,1.034,-2.24,.66,.218,.43);
  box(ink,3.21,1.047,-2.018,.42,.111,.024);
  box(ice,3.21,1.17,-2.24,.8,.058,.48);
  box(wood,2.55,.947,-2.18,.43,.044,.44);
  const catchOfDay=[ball(blue,3.21,1.28,-2.24,.55,.17,.192),ball(ink,3.397,1.307,-2.175,.029,.029,.029)];
  for(const s of [-1,1])catchOfDay.push(ball(blue,2.94,1.28,-2.24+s*.043,.14,.067,.081));
  for(let i=0;i<4;i++)catchOfDay.push(box(mint,3.068+i*.09,1.045,-2.002,.059,.054,.014));
  swap('给青花鱼称重',catchOfDay,[],'青花鱼放上秤，四格绿灯亮了。','取下青花鱼，秤盘归零。');
 }
 if(key==='shopL'){
  const x=opts.duplex?1.53:-1.4;
  const syrup=[],fruit=[];
  for(const z of [-.55,1.15]){
   tube(A,x,.652,z,.388,.03);
   tube(ice,x,.75,z,.339,.171,.56);
   ball(white,x,.855,z,.32,.29,.32);
   syrup.push(ball(mint,x,.933,z,.302,.17,.302));
   for(let j=0;j<5;j++){
    const a=j*Math.PI*.4;
    fruit.push(ball(j%2?pink:gold,x+.14*Math.sin(a),.865,z+.14*Math.cos(a),.084,.088,.084));
   }
  }
  swap('淋上抹茶',syrup,[],'两份刨冰都戴上了抹茶色的小帽子。','换回雪白的冰山。');
  swap('铺上蜜果',fruit,[],'桃子和橘瓣沿碗口围成一圈。','撤下蜜果，留下刨冰。');
  for(let j=0;j<3;j++){
   tube([mint,pink,gold][j],-2.21+j*.257,1.7,B+.5,.198,.38);
   tube(oak,-2.21+j*.257,1.91,B+.5,.164,.055);
  }
 }
 if(key==='wh3'){
  // The packing station sits along the previously empty east wall.
  island(5.62,-.44,1.04,3.2,.86,oak);
  for(let j=0;j<3;j++){
   const z=-1.47+j*1.02;
   box(wood,5.62,1.076,z,.83,.43,.84);
   box(milk,5.195,1.08,z,.025,.185,.53);
   for(const d of [-1,1])box(dark,5.62,1.08,z+d*.321,.861,.445,.054);
  }
  const lids=[],goods=[];
  for(let j=0;j<3;j++){
   const z=-1.47+j*1.02;
   lids.push(box(oak,5.62,1.356,z,.88,.09,.885),box(A,5.62,1.409,z,.91,.02,.104));
   for(let n=-1;n<=1;n++)goods.push(ball([blue,ice,'#cb8961'][j],5.62+n*.216,1.34,z,.198,.152,.58));
  }
  swap('封好东侧货箱',lids,goods,'东侧三只货箱都扣上木盖，扎好蓝带。','开箱检查，三批海货分列整齐。');
  const flags=[];
  box(dark,0,2.53,1.85,5.6,.044,.044);
  for(let j=-5;j<=5;j++){
   const x=j*.47;
   flags.push(box([A,milk,red][(j+6)%3],x,2.276,1.85,.416,.482,.025),
    ball(j%3===1||j%3===-2?A:milk,x,2.29,1.869,.185,.185,.016));
  }
  swap('挂起大渔旗',flags,[],'十一面彩旗横跨市场主通道。','收起彩旗，让出通道上方的空间。');
 }
}
