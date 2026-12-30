/* ===== V9 站前通二层：外挂木楼梯 + 二层露台（自由漫游可上楼） =====
   与 shops_v7 / ferris_v8 同模式：占位内联到 template_v2.html，IIFE 自执行。
   只使用模板里已声明的函数（box/cyl/textPanel/mat）与 const（X/Z/UP/plots）。 */
(function () {
  const FLOOR_H = .64;              // 露台面相对 UP 的高度（.64 单位 ≈ 3.2 m）
  const STEP_N = 16, STEP_L = .066;
  const CFG = [
    { key: 'shopE', x: 9.9,  y: 21.65, w: 1.556, d: 1.216, h: .92, name: '食堂 ひなた' },
    { key: 'shopL', x: 23.1, y: 21.65, w: 1.583, d: 1.216, h: .98, name: '甘味処 かすみ' }
  ];
  const root = new THREE.Group();
  root.name = 'v9:floors'; root.userData.room = 'v9floor'; // 避开 world.js 的自动障碍扫描
  root.position.set(0, UP, 0); scene.add(root);
  const stairs = [];
  const wood = '#c2a173', rail = '#6b4a34', cream = '#f0e4ce';
  /* 隐形斜坡碰撞面：mesh 可见但材质不可见，groundAt 的射线能命中，
     沿台阶给出连续高度，避免逐级跳变穿模（视觉踏步不变）。 */
  function addRamp(quad) {
    const g = new THREE.BufferGeometry();
    const v = [];
    for (const t of [[0, 1, 2], [0, 2, 3]]) for (const k of t) v.push(...quad[k]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
    m.userData.ramp = true; root.add(m);
  }
  /* 车站正面 7 级台阶：从站房南缘向外下降 */
  {
    const st = site('station'), hd = st.d / 2, z0 = Z(st.y) + hd;
    addRamp([[X(st.x) - .60, .252, z0 + .02], [X(st.x) + .60, .252, z0 + .02],
             [X(st.x) + .60, .036, z0 + .48], [X(st.x) - .60, .036, z0 + .48]]);
  }
  for (const c of CFG) {
    const bx = X(c.x), bz = Z(c.y), hw = c.w / 2, hd = c.d / 2;
    const dz = bz - (hd + .38);                 // 建筑北侧（局部 -z）
    const deckW = c.w + .5, deckD = .76, deckX = bx;
    /* 露台面 + 边梁 */
    box(root, deckW, .045, deckD, wood, deckX, FLOOR_H - .0225, dz);
    box(root, deckW + .06, .035, .05, rail, deckX, FLOOR_H - .02, dz - deckD / 2);
    for (const s of [-1, 1]) box(root, .05, .035, deckD, rail, deckX + s * (deckW / 2), FLOOR_H - .02, dz);
    /* 栏杆：北侧长边 + 两端，高 .18，留出楼梯口 */
    const railY = FLOOR_H + .09;
    box(root, deckW, .03, .04, cream, deckX, railY + .09, dz - deckD / 2);
    box(root, deckW, .024, .03, rail, deckX, railY + .02, dz - deckD / 2);
    for (let i = 0; i <= 8; i++) box(root, .035, .18, .035, rail, deckX - deckW / 2 + i * deckW / 8, railY, dz - deckD / 2);
    for (const s of [-1, 1]) {
      if(s<0){
        for(const end of [-1,1])box(root,.027,.027,.14,cream,deckX-deckW/2,railY+.09,dz+end*.31);
        continue;
      } // 西侧为楼梯入口，栏杆不能横穿落脚点。
      box(root, .03, .03, deckD, cream, deckX + s * deckW / 2, railY + .09, dz);
      for (let i = 0; i < 3; i++) box(root, .035, .18, .035, rail, deckX + s * deckW / 2, railY, dz - deckD / 2 + i * deckD / 2);
    }
    /* 露台陈设：小桌 + 两盏灯笼 */
    cyl(root, .085, .075, .055, '#8a6a48', deckX - .30, FLOOR_H + .028, dz, 10);
    cyl(root, .018, .018, .10, '#6b4a34', deckX - .30, FLOOR_H + .06, dz, 8);
    for (const s of [-1, 1]) {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshStandardMaterial({ color: '#e0553f', emissive: '#6a1f14', emissiveIntensity: .5, roughness: .6 }));
      lan.position.set(deckX + s * (deckW / 2 - .10), FLOOR_H + .22, dz - deckD / 2 + .10); root.add(lan);
      cyl(root, .012, .012, .22, rail, deckX + s * (deckW / 2 - .10), FLOOR_H + .11, dz - deckD / 2 + .10, 6);
    }
    /* 外挂楼梯：从露台西端往西下行，16 级独立踏步 */
    const x0 = bx - deckW / 2;
    for (let i = 0; i < STEP_N; i++) {
      const xx = x0 - (i + .5) * STEP_L;
      const yy = .036+(FLOOR_H-.036)*(STEP_N-i)/STEP_N;
      box(root, STEP_L, .038, .46, wood, xx, yy - .019, dz);
      box(root, .009, .01, .461, cream, xx-STEP_L*.5+.004, yy-.004, dz);
    }
    /* 楼梯扶手（斜向用短柱近似） */
    for (let i = 0; i <= STEP_N; i++) {
      const xx = x0 - i * STEP_L, yy = .036+(FLOOR_H-.036)*(STEP_N-i)/STEP_N;
      for(const side of [-1,1])cyl(root,.014,.014,.20,rail,xx,yy+.10,dz+side*.24,8);
    }
    const length=STEP_N*STEP_L;
    for(const side of [-1,1])for(const h of [.09,.20])box(root,Math.hypot(length,FLOOR_H-.036),.022,.026,rail,x0-length/2,h+(FLOOR_H+.036)/2,dz+side*.24).rotation.z=Math.atan2(FLOOR_H-.036,length);
    /* 楼梯隐形斜坡：从露台西端（高）到梯脚（低） */
    addRamp([[x0, FLOOR_H, dz - .23], [x0, FLOOR_H, dz + .23],
             [x0 - STEP_N * STEP_L, .036, dz + .23], [x0 - STEP_N * STEP_L, .036, dz - .23]]);
    /* 梯脚 / 露台落点（地图坐标，供 world.js 的 R 互动与落位使用） */
    stairs.push({
      key: c.key, name: c.name, label: c.name + ' · 二层',
      entry:[c.x-.104,c.y+hd],count:STEP_N,run:STEP_L,low:.036,
      base: [c.x - (deckW / 2 + STEP_N * STEP_L) - .08, c.y + hd + .38],
      top:  [c.x - deckW / 2 + .19, c.y + hd + .38],
      table:[c.x-.30,c.y+hd+.38], bounds:[c.x-deckW/2+.105,c.x+deckW/2-.105,c.y+hd+.11,c.y+hd+deckD-.11], h: FLOOR_H
    });
  }
  // The storey, cut-out, collision bounds and step phase use the same local coordinates.
  function buildUpper(lot,o){
    const tea=o.key==='shopL', w=o.w/2,d=o.d/2, school=o.key==='school',home=school||o.key==='apt'||o.key.startsWith('home');
    const H=school ? .68 : FLOOR_H, landing=home?Math.min(.385,d-.218):.36;
    const g=new THREE.Group();g.name='upper:'+o.key;g.position.y=H;lot.add(g);
    const oak=tea?'#aa8058':'#ad6744',dark=tea?'#594539':'#603d32',milk='#f5e7ce';
    const accent=tea?'#426c64':'#a44737',wall=tea?'#efe4cc':'#f6dec0';
    const stair={x:home?-w+.196:-.565,start:landing,end:-landing,width:.308,count:16,base:school ? .028 : .032,top:H,boxes:[],
      title:school?'自习教室':home?'起居室 · 阳台':tea?'霞 · 榻榻米茶室':'日向 · 临街餐厅'};
    lot.userData.upper=stair;
    const B=(x,y,z,a,b,c,col)=>box(g,a,b,c,col,x,y,z,{noShadow:true});
    const C=(x,y,z,r,h,col)=>cyl(g,r,r,h,col,x,y,z,16,{noShadow:true});
    function block(x,z,a,b,h){stair.boxes.push([x-a/2,x+a/2,z-b/2,z+b/2,0,h])}
    function plaque(text,x,y,z,a,b){
      const p=textPanel(text,a,b,{bg:accent,fg:milk,border:'#d3af6d',fs:.55});p.position.set(x,y,z);g.add(p);
    }
    const inner=stair.x+stair.width/2,run=stair.start-stair.end;
    const slab=(l,r,a,b)=>B((l+r)/2,-.017,(a+b)/2,r-l,.034,b-a,oak);
    // Recess the slab behind the exterior and the inner window lining.
    const edgeW=w-.014,edgeD=d-.014;
    slab(inner,edgeW,-edgeD,edgeD);
    slab(-edgeW,inner,-edgeD,stair.end);slab(-edgeW,inner,stair.start,edgeD);
    const pitch=run/stair.count,rise=(H-stair.base)/stair.count;
    for(let i=0;i<stair.count;i++){
      const z=stair.start-(i+.5)*pitch,y=(i+1-stair.count)*rise;
      const step=B(stair.x,y-rise/2,z,stair.width,rise,pitch,i%2?oak:'#ba8657');
      step.name='tread:'+i;
      B(stair.x,y-.005,z+pitch/2+.001,stair.width,.009,.004,'#edcc91');
      if(i%2===0)for(const x of [inner-.008,stair.x-.146])B(x,y+.086,z,.012,.172,.012,dark);
    }
    for(const x of [inner-.008,stair.x-.146]){
      const rail=B(x,(stair.base-H+rise)/2+.18,0,.018,.018,Math.hypot(run,H-stair.base),dark);
      rail.rotation.x=Math.atan2(H-stair.base,run);
    }
    // Stairwell balustrade and storage beneath the flight.
    B(inner-.008,(stair.base-H)/2,0,.016,H-stair.base,run,dark);
    B(inner-.008,.198,0,.024,.022,run+.02,oak);
    for(let i=0;i<=8;i++)B(inner-.008,.095,stair.end+run*i/8,.013,.19,.013,dark);
    B((inner-w)/2,.198,stair.start,inner+w,.022,.018,oak);
    for(let j=1;j<=4;j++)B(inner-j*(inner+w)/4,.095,stair.start,.012,.19,.014,dark);
    plaque('2F  ↑',inner+.116,-.25,landing-.01,.18,.078);
    B(inner+.116,-.414,landing-.025,.014,.32,.014,dark);
    stair.sign=[inner+.116,landing-.025];
    // Front, side and terrace glazing. No opaque backing behind the panes.
    const glass=new THREE.MeshPhysicalMaterial({color:'#b0d7e6',roughness:.14,metalness:0,
      transparent:true,opacity:.105,depthWrite:false,side:THREE.DoubleSide});
    if(home){
      const trim=o.trim;
      if(school){
        for(const side of [-1,1]){
          B(side*1.6,.32,-d+.055,1.14,.31,.025,trim);
          plaque(side<0?'図書室':'自習室',side*1.6,.34,-d+.073,.48,.11);
          for(let i=0;i<4;i++)for(const z of [-.15,.24]){
            const x=side*(.56+i*.49);
            B(x,.15,z,.245,.021,.145,oak);
            for(const j of [-1,1])B(x+j*.096,.07,z,.016,.14,.12,trim);
            B(x,.064,z+.134,.134,.128,.095,dark);
            B(x,.19,z+.177,.134,.12,.014,oak);
            B(x,.168,z,.115,.012,.082,milk);
            block(x,z+.056,.245,.26,.25);
          }
        }
        return;
      }
      const height=o.h-H;
      B(0,height-.012,0,o.w,.024,o.d,milk);
      B(0,height/2,-d+.016,o.w,height,.032,wall);
      for(const side of [-1,1])B(side*(w-.012),height/2,0,.024,height,o.d,wall);
      // A two-track door parked on the right leaves the left bay open.
      const center=-.112;
      stair.balcony={center,half:.106,edge:d,limit:d+.213};
      for(const x of [-.24,.24])B(x,.233,d,.018,.466,.039,trim);
      B(0,.463,d,.512,.022,.039,trim);
      B(0,.004,d,.48,.008,.04,trim);
      for(const dz of [-.016,.009]){
        for(const x of [.005,.225])B(x,.228,d+dz,.014,.446,.014,trim);
        for(const y of [.019,.437])B(.115,y,d+dz,.224,.028,.015,trim);
        const pane=new THREE.Mesh(new THREE.PlaneGeometry(.21,.396),glass);
        pane.position.set(.115,.228,d+dz);pane.name='glass:balcony';g.add(pane);
      }
      B(.022,.212,d+.025,.01,.082,.018,'#d2af69');
      B(0,-.019,d+.15,.70,.038,.31,oak);
      for(const side of [-1,1]){
        B(side*.337,.215,d+.147,.02,.022,.307,trim);
        for(let j=0;j<6;j++)B(side*.337,.106,d+j*.059,.011,.212,.011,trim);
        B(side*.275,-.122,d+.102,.034,.036,.287,trim).rotation.x=-.78;
      }
      B(0,.215,d+.295,.69,.022,.021,trim);
      for(let i=-6;i<=6;i++)B(.056*i,.106,d+.295,.011,.212,.011,trim);
      // Reading nook and built-in shelves, clear of the landing.
      B(.103,.003,.035,.47,.006,.32,'#98ae9b');
      B(w-.145,.072,-.04,.206,.144,.438,trim);
      B(w-.145,.16,-.04,.21,.038,.44,'#a8b9ac');
      B(w-.056,.234,-.04,.046,.17,.44,'#78968b');
      block(w-.145,-.04,.21,.44,.32);
      B(.16,.086,-.043,.166,.172,.18,oak);
      B(.16,.179,-.043,.21,.014,.205,dark);
      B(.16,.194,-.043,.092,.016,.123,accent);
      block(.16,-.043,.21,.205,.21);
      for(let i=0;i<3;i++){
        B(.265,.114+i*.116,-d+.083,.57,.014,.12,oak);
        for(let j=0;j<10;j++)B(.035+j*.046,.165+i*.116,-d+.082,.041,.086,.084,[accent,milk,dark,'#96aa9a'][j%4]);
      }
      block(.265,-d+.083,.57,.12,.45);
      return;
    }
    function windowWall(x,z,angle,length,n,sill){
      const frame=new THREE.Group();frame.position.set(x,0,z);frame.rotation.y=angle;g.add(frame);
      const bar=(x,y,a,b,c,col,offset=0)=>box(frame,a,b,c,col,x,y,offset,{noShadow:true});
      const span=length-.18,head=.49;
      bar(0,sill/2,length,sill,.038,wall);
      bar(0,(head+.59)/2,length,.59-head,.038,wall);
      for(const s of [-1,1])bar(s*(length-.09)/2,(head+sill)/2,.09,head-sill,.038,wall);
      for(const y of [sill,head])bar(0,y,span+.05,.022,y===sill?.092:.05,dark);
      for(let j=0;j<=n;j++)bar(span*(j/n-.5),(head+sill)/2,j===0||j===n?.023:.013,head-sill,.048,dark);
      bar(0,.426,span,.009,.031,oak);
      bar(0,.045,length,.065,.045,accent);
      const pane=new THREE.Mesh(new THREE.PlaneGeometry(span,head-sill),glass);
      pane.position.y=(head+sill)/2;pane.name='glass:2F';frame.add(pane);
      for(const s of [-1,1])for(let j=0;j<4;j++)
        bar(s*(span/2-.012-j*.017),.318,.018,.342,.014,j%2?milk:'#ddcbb0',-.042-.01*(j%2));
    }
    windowWall(0,d-.019,0,o.w,5,.146);
    // Two glazed bays with an open passage onto the rear deck.
    stair.terrace=stairs.find(st=>st.key===o.key);
    const doorX=-.104;
    for(const [l,r] of [[-w,doorX-.166],[doorX+.166,w]])
      windowWall((l+r)/2,-d+.019,Math.PI,r-l,2,.166);
    for(const s of [-1,1])B(doorX+s*.161,.238,-d+.017,.022,.476,.056,dark);
    B(doorX,.532,-d+.017,.334,.116,.04,wall);
    B(doorX,.472,-d+.017,.353,.021,.057,dark);
    B(doorX,.003,-d,.307,.006,.074,oak);
    plaque('テラス',doorX,.529,-d+.044,.231,.064);
    for(const side of [-1,1]){
      const x=side*(w+.125);
      B(x,-.33,-d-.62,.062,.62,.062,dark);
    }
    windowWall(w-.019,0,Math.PI/2,o.d-.076,3,.162);
    B(-w+.019,.295,0,.038,.59,o.d-.076,wall);
    B(0,.581,0,o.w,.018,o.d,milk);
    for(const z of [-.47,0,.47])B(0,.555,z,o.w,.033,.035,dark);
    for(let j=0;j<12;j++)B((inner+w)/2,.0005,-d+(j+.5)*o.d/12,w-inner,.001,.002,dark);
    function dishes(x,z,y){
      C(x,y+.004,z,.041,.008,milk);C(x,y+.015,z,.026,.016,tea?'#95b16b':'#e8b063');
      C(x+.07,y+.018,z+.012,.017,.036,accent);C(x+.07,y+.037,z+.012,.014,.002,'#714325');
    }
    if(tea){
      for(let i=0;i<2;i++)for(let j=0;j<3;j++){
        const x=.14+i*.34,z=-.29+j*.23;
        B(x,.004,z,.34,.008,.23,'#425d51');B(x,.009,z,.329,.003,.225,(i+j)%2?'#c8c590':'#d6ce9e');
      }
      for(const x of [.14,.48]){
        B(x,.064,-.06,.244,.018,.14,dark);
        for(const s of [-1,1]){
          B(x+s*.094,.035,-.06,.022,.054,.116,oak);
          B(x,.023,-.06+s*.17,.115,.024,.115,accent);
        }
        dishes(x,-.06,.074);block(x,-.06,.25,.45,.128);
      }
      plaque('季節の甘味',.36,.365,-d+.066,.302,.094);
    }else{
      for(const z of [-.268,.139]){
        B(.365,.149,z,.34,.022,.16,oak);
        for(const s of [-1,1]){
          B(.365+s*.13,.07,z,.024,.14,.135,dark);
          B(.365+s*.226,.085,z,.09,.035,.164,accent);
          B(.365+s*.27,.126,z,.014,.25,.164,dark);
        }
        block(.365,z,.56,.18,.25);dishes(.31,z,.161);dishes(.445,z,.161);
      }
      plaque('ひなた  /  昼の献立',.39,.367,-d+.067,.39,.09);
    }
    for(const z of [-.268,.139]){
      C(.34,.524,z,.004,.092,dark);
      const shade=C(.34,.45,z,tea?.047:.062,.068,tea?milk:'#edb477');
      shade.material=mat(tea?'#fff0cc':'#ffba78',{emissive:'#ba692b',emissiveIntensity:.5});
      lampMats.push(shade.material);
      C(.34,.415,z,.048,.006,dark);
    }
    // Keep the approach to the street-facing panes free.
    B(.602,.094,.48,.18,.188,.114,dark);B(.602,.193,.48,.19,.012,.123,oak);
    block(.602,.48,.19,.123,.307);
    C(.6,.232,.48,.035,.066,accent);
    for(let j=-2;j<=2;j++){
      const leaf=B(.6+j*.013,.283,.48,.017,.08,.013,j%2?'#5c8961':'#779d62');leaf.rotation.z=-j*.42;
    }
  }
  window.__v9 = { stairs, FLOOR_H, buildUpper };
})();
