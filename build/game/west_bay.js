// West bay. The coast and the water shader use the same surveyed shoreline.
const westBay=(()=>{
 const edge=x=>{
   let i=24;while(i<84&&shore[i+1][0]<x)i++;
   const [a,b]=shore[i],[c,d]=shore[i+1];
   return b+(d-b)*(x-a)/(c-a);
 };
 const contains=(x,y)=>x>1.32&&x<6.62&&y<=coastY(x)+.4&&y>edge(x)+.045;
 const floorRay=new THREE.Raycaster(),sand=scene.getObjectByName('beach:west');
 function height(x,y){
   floorRay.set(new THREE.Vector3(X(x),1,Z(y)),new THREE.Vector3(0,-1,0));
   return floorRay.intersectObject(sand,false)[0]?.point.y??UP;
 }
 const spots=[],poles=[34,52,70].map(i=>sandPoint(i,i===34?.41:.46));
 function group(x,y){
   const g=new THREE.Group();g.position.set(X(x),height(x,y),Z(y));scene.add(g);return g;
 }
 function action(x,y,title,run){spots.push({x,y,title,run})}
 function shell(g,x,z,c){
   const body=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),mat(c));
   body.scale.set(.054,.026,.04);body.position.set(x,.014,z);g.add(body);
   for(let j=-3;j<=3;j++){
     const rib=box(g,.005,.006,.063,'#fff3cd',x+j*.011,.037-Math.abs(j)*.004,z);
     rib.rotation.y=j*.2;
   }
 }
 const shells=[];
 for(const [x,y,c] of [[2.01,5.74,'#f79875'],[3.58,5.46,'#ffc667'],[5.46,5.45,'#cf86a5']]){
   const g=group(x,y);shells.push(g);shell(g,0,0,c);
   action(x,y,()=>g.visible?'拾起彩贝':'放回彩贝',()=>{
     g.visible=!g.visible;
     const n=shells.filter(m=>!m.visible).length;
     return n===3?'三枚彩贝集齐了，贝壳上还有细细的海盐。':'西湾拾贝 · '+n+' / 3';
   });
 }
 const castle=group(4.44,5.85),blocks=new THREE.Group();castle.add(blocks);
 const clay='#e6b873';
 cyl(castle,.064,.048,.111,'#e46047',-.21,.056,.02,12);
 cyl(castle,.055,.055,.006,clay,-.21,.112,.02,12);
 box(castle,.018,.164,.018,'#52819b',-.21,.167,.02).rotation.z=.24;
 box(blocks,.218,.102,.181,clay,0,.05,0);
 for(const x of [-.108,.108])for(const z of [-.095,.095]){
   cyl(blocks,.04,.059,.158,clay,x,.078,z,12);
   for(let i=0;i<6;i++)box(blocks,.019,.023,.019,clay,x+.031*Math.cos(i*Math.PI/3),.167,z+.031*Math.sin(i*Math.PI/3));
 }
 cyl(blocks,.056,.074,.23,'#f3cb88',0,.115,0,10);
 box(blocks,.008,.166,.008,'#975736',0,.306,0);
 box(blocks,.084,.049,.008,'#d95542',.042,.36,0);
 blocks.visible=false;
 action(4.44,5.85,()=>blocks.visible?'推平沙堡':'堆一座沙堡',()=>{
   blocks.visible=!blocks.visible;return blocks.visible?'小城堡完工，红旗朝着海面。':'沙面又平整了。';
 });
 const look=group(2.84,5.74);
 for(let i=0;i<10;i++)box(look,.28,.007,.032,i%2?'#f8e9c6':'#418e9a',0,.008+i*.0035,(4.5-i)*.032);
 action(2.84,5.74,()=>walk.gazing?'结束观浪':'坐看海浪',()=>{
   if(walk.gazing){stop();return '回到沙滩。'}
   document.body.classList.add('watch-surf');walk.gazing={theta,phi,dist};walk.keys.clear();walk.motion={};joyEnd();
   return '西湾 · 移动或再按 R 返回';
 });
 function stop(){if(walk.gazing){({theta,phi,dist}=walk.gazing);walk.gazing=null;document.body.classList.remove('watch-surf');mio.visible=mioShadow.visible=true}}
 function view(){
   if(!walk.gazing)return;
   mio.visible=mioShadow.visible=false;
   camera.position.set(X(2.84),.302,Z(5.74));
   camera.lookAt(X(3.58),.118,Z(3.28));camera.updateMatrixWorld();
 }
 function free(x,y){
   if(!contains(x,y))return false;
   const v=y-coastY(x);
   if(v>-.215&&Math.abs(x-3.05)>.32)return false;
   return !poles.some(([a,b])=>Math.hypot(x-a,y-b)<.112)&&Math.hypot(x-4.44,y-5.85)>.23;
 }
 return {contains,free,view,stop,height,spots,edge};
})();
