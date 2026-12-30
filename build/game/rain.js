// V1.1.1  世界空间降雨。道路表面由小镇几何提供，不逐滴向场景发射射线。
const townRain=(()=>{
  let lines,positions,colors,count,particles,clock=0,wet=0;
  const surfaces=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function indexRoads(){
    for(const m of scene.children){
      const p=m.geometry?.parameters;
      if(!m.isMesh||m.geometry.type!=='BoxGeometry'||!p||Math.abs(m.position.y-p.height/2-ROAD_Y)>.0001)continue;
      const x=m.position.x,z=m.position.z,c=Math.cos(m.rotation.y),s=Math.sin(m.rotation.y);
      const r={x,z,c,s,w:p.width/2,d:p.depth/2,y:m.position.y+p.height/2};
      const dx=Math.abs(c)*r.w+Math.abs(s)*r.d,dz=Math.abs(s)*r.w+Math.abs(c)*r.d;
      for(let i=Math.floor(x-dx);i<=x+dx;i++)for(let j=Math.floor(z-dz);j<=z+dz;j++){
        const k=i*1024+j;
        if(!surfaces.has(k))surfaces.set(k,[]);
        surfaces.get(k).push(r);
      }
    }
  }
  function floorAt(x,z){
    const list=surfaces.get(Math.floor(x)*1024+Math.floor(z));
    if(x+18>1&&x+18<7&&13-z<7.05){
      const north=13-z,off=north-westBay.edge(x+18);
      return Math.max(0,Math.min(UP,off*.119));
    }
    let h=UP;
    if(list)for(const r of list){
      const a=x-r.x,b=z-r.z;
      if(Math.abs(a*r.c-b*r.s)<r.w&&Math.abs(a*r.s+b*r.c)<r.d)h=Math.max(h,r.y);
    }
    return h;
  }
  function init(){
    indexRoads();
    const n=reduced?1150:3800;
    particles=Array.from({length:n},(_,i)=>{
      const size=i<n*.28?3.6:9.6;
      return {size,x:Math.random()*size,z:Math.random()*size,phase:Math.random(),v:1.03+Math.random()*.78,
        len:.013+Math.random()**2*.046,alpha:.18+Math.random()*.28,drift:Math.random()*.06};
    });
    const g=new THREE.BufferGeometry();
    positions=new THREE.BufferAttribute(new Float32Array(n*4*3),3).setUsage(THREE.DynamicDrawUsage);
    colors=new THREE.BufferAttribute(new Float32Array(n*4*4),4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position',positions);g.setAttribute('color',colors);
    lines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,
      depthTest:true,depthWrite:false,toneMapped:false,fog:false}));
    lines.name='weather:rain'; lines.frustumCulled=false;lines.raycast=()=>{};
    scene.add(lines);
  }
  function vertex(x,y,z,a){
    positions.setXYZ(count,x,y,z);colors.setXYZW(count++,.66,.81,.91,a);
  }
  function update(dt){
    const active=gradeCur==='rain'&&!walk.inside&&!walk.ride&&!window.__storyRideOn&&!document.body.classList.contains('staged');
    if(!active){if(lines)lines.visible=false;wet=0;return;}
    if(!lines)init();
    lines.visible=true;count=0;
    wet=clamp(wet+dt*2.2);clock+=dt*(reduced ? .6 : 1);
    const t=clock,cam=camera.position,wind=.119+.038*Math.sin(.94*t)+.015*Math.cos(2.1*t);
    const umb=fx.umb?.visible&&fx.group.visible?
      new THREE.Vector3(0,.73*UNIT,0).applyQuaternion(fx.umb.quaternion).add(fx.umb.position):null;
    const strength=wet*(reduced ? .53 : 1)*(.91+.09*Math.sin(.71*t));
    for(const p of particles){
      const span=p.size,H=2.25,cycle=t*p.v/H+p.phase,n=Math.floor(cycle),age=cycle-n;
      // 每滴的落点固定在世界坐标内，远端循环，下一滴重新错开。
      const x0=p.x+n*1.793,z0=p.z+n*2.389;
      const x=x0+Math.round((cam.x-x0)/span)*span,z=z0+Math.round((cam.z-z0)/span)*span;
      const d2=(x-cam.x)**2+(z-cam.z)**2;
      if(d2>span*span*.245)continue;
      const ground=floorAt(x,z),h=H*(1-age)-.22,y=ground+h;
      const dx=(wind+p.drift)/p.v,dz=.049/p.v;
      const a=p.alpha*strength*clamp((.49-Math.sqrt(d2)/span)*6);
      if(umb&&y<umb.y+.025&&((x-(umb.y-ground)*dx-umb.x)**2+(z-(umb.y-ground)*dz-umb.z)**2)<.013)continue;
      if(h>0){
        const px=x-dx*h,pz=z-dz*h;
        const opacity=a*clamp((Math.hypot(px-cam.x,pz-cam.z,y-cam.y)-.24)/.43);
        vertex(px,y,pz,opacity);
        vertex(px-p.len*dx,y+p.len,pz-p.len*dz,opacity*.035);
      }else if(!reduced&&ground>UP&&d2<4&&p.alpha>.29){
        const u=-h/.22,r=.002+.029*u,b=ground+.0018;
        // 细小水环和两粒反弹的水珠，半径随时间扩散。
        for(let j=0;j<8;j++){
          const q=j*Math.PI/4;
          vertex(x+r*Math.cos(q),b,z+r*Math.sin(q),a*(1-u)*.86);
          vertex(x+r*Math.cos(q+Math.PI/4),b,z+r*Math.sin(q+Math.PI/4),a*(1-u)*.86);
        }
        if(u<.52)for(const sign of [-1,1]){
          const v=u/.52,peak=b+.014*4*v*(1-v);
          vertex(x+sign*r,peak,z,a);vertex(x+sign*r*.72,peak-.003,z,a*.15);
        }
      }
      if(count>=positions.count-24)break;
    }
    lines.geometry.setDrawRange(0,count);
    positions.needsUpdate=colors.needsUpdate=true;
  }
  return {update};
})();
