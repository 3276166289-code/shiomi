// North-up town print. Static cartography is painted once, the pointer follows the view.
const townAtlas=(()=>{
 const pin=document.createElement('canvas'),paper=document.createElement('canvas');
 pin.id='townAtlas';pin.setAttribute('aria-label','汐见町全图 · 上北下南 · 红色箭头指向视线方向');
 pin.width=paper.width=960;pin.height=paper.height=580;
 $('main').append(pin);
 const c=paper.getContext('2d'),p=pin.getContext('2d'),dir=new THREE.Vector3();
 c.scale(4,4);
 const Xp=x=>54+x*5,Yp=y=>137-y*5;
 function trace(pts){
   c.beginPath();for(const [x,y] of pts)c.lineTo(Xp(x),Yp(y));
 }
 function land(pts,color){trace(pts);c.fillStyle=color;c.fill()}
 function disk(x,y,r,color){c.beginPath();c.arc(Xp(x),Yp(y),r,0,7);c.fillStyle=color;c.fill()}
 c.fillStyle='#75b7c4';c.fillRect(0,0,240,145);
 c.strokeStyle='#a4d8d9';c.lineWidth=.72;
 for(let i=0;i<17;i++)for(let j=0;j<10;j++){
   const a=i*16+j%2*8,b=j*16+5;c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+3,b+2,a+6,b);c.stroke();
 }
 c.strokeStyle='#fff1cc';c.lineWidth=3;
 for(const pts of [WEST_PLAZA,[...coast,[36,26],[0,26]]]){
   trace(pts);c.closePath();c.stroke();land(pts,'#d5dfb5');
 }
 land([[1.3,7.34],[6.65,7.12],[6.65,5.2],[4,5.12],[2,5.33],[1.3,5.48]],'#f8ce79');
 c.fillStyle='#b4cc94';c.fillRect(Xp(17.7),Yp(16.1),20,24);c.fillRect(Xp(28.8),Yp(19.4),28,21);
 c.lineCap='round';
 for(const [pts,w] of atlasRoads){
   trace(pts);c.strokeStyle='#fff6d9';c.lineWidth=Math.max(1.5,w*5);c.stroke();
 }
 trace([[15.6,3.95],[15.6,3.55],[14.7,1.35]]);c.lineWidth=2;c.stroke();
 for(const b of solidLots){
   c.fillStyle=shopActivities[b.key]?'#b66b51':'#81968a';
   const x=Xp(b.x-b.rx),y=Yp(b.y+b.ry),w=b.rx*10,h=b.ry*10;
   c.fillRect(x,y,w,h);c.fillStyle=shopActivities[b.key]?'#edab78':'#afbbb0';
   c.fillRect(x+.45,y+.35,w-.9,h-1);
 }
 for(const [x,y,r] of [[19.65,13.6,4],[-4.38,16.42,8]]){
   disk(x,y,r+1,'#fff8df');disk(x,y,r,'#388599');disk(x,y,r*.52,'#ffe5a7');
 }
 c.font='bold 10px sans-serif';c.fillStyle='#13394b';c.fillText('N',13,27);
 c.beginPath();c.moveTo(17,5);c.lineTo(21,17);c.lineTo(17,15);c.lineTo(13,17);c.fill();
 c.font='bold 11px serif';c.fillText('汐 見 町',11,135);
 let last='',time=0;
 return t=>{
   if(!walk.on||t-time<40)return;
   time=t;
   const x=Xp(18+mio.position.x),y=Yp(13-mio.position.z);
   camera.getWorldDirection(dir);
   const a=Math.atan2(dir.x,-dir.z),stamp=[x,y,a].map(v=>v.toFixed(2)).join();
   if(last===stamp)return;last=stamp;
   p.drawImage(paper,0,0);p.save();p.scale(4,4);p.translate(x,y);p.rotate(a);
   p.beginPath();p.moveTo(0,-11);p.lineTo(6.3,6.3);p.lineTo(0,3.7);p.lineTo(-6.3,6.3);p.closePath();
   p.lineJoin='round';p.strokeStyle='#153449';p.lineWidth=4;p.stroke();
   p.strokeStyle='#fff9e7';p.lineWidth=2;p.stroke();p.fillStyle='#f04442';p.fill();p.restore();
 };
})();
