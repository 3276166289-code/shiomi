if(['apt','home1','home2','light'].includes(key)){
 const flip=(label,items,on,off)=>{
   let active=false;
   for(const m of items)m.visible=false;
   detailAction(label,()=>{
     active=!active;
     for(const m of items)m.visible=active;
     return active?on:off;
   });
 };
 if(key==='apt'){
   const letters=[],parcels=[];
   for(let i=0;i<6;i++){
     const x=-4+i*.48,y=.865+(i%4)*.36;
     letters.push(box(milk,x,y,B+.345,.28,.013,.17),box('#c04d45',x+.09,y+.01,B+.397,.049,.01,.037));
     box(gold,x+.168,y-.12,B+.27,.031,.032,.025);
   }
   for(let i=0;i<3;i++){
     const x=-5.8+i*.47;
     parcels.push(box('#d6a570',x,1.47,B+.34,.38,.23,.34),box('#fff2bf',x,1.47,B+.34,.06,.236,.348));
   }
   flip('投递来信',letters,'六封信露出了红邮票的一角。','信件已收进信箱。');
   flip('整理包裹',parcels,'新包裹按门牌排上了架。','上层包裹已取走。');
 }
 if(key==='home1'){
   const flowers=[],sweet=[];
   for(let i=-2;i<=2;i++){
     const x=-2.39+i*.1;
     flowers.push(box(leaf,(x-2.39)/2,1.22,1.69,.015,.52,.016),ball(i%2?'#ec9290':milk,x,1.46-.04*Math.abs(i),1.69,.158,.14,.14));
     flowers[flowers.length-2].rotation.z=-i*.2;
   }
   for(let j of [-1,1]){
     tube(milk,-.49+j*.32,.378,.25,.21,.023);
     sweet.push(ball(j===1?'#ec9f97':'#a4b76f',-.49+j*.32,.433,.25,.14,.108,.14));
   }
   for(let i=0;i<5;i++)box(i%2?oak:A,2.54,.882+i*.084,-.6,.4,.078,.5);
   flip('插上山茶花',flowers,'矮柜上的花瓶里开出了红白山茶。','花枝已收好。');
   flip('摆放茶点',sweet,'一碟樱饼，一碟草饼。','小碟空了。');
 }
 if(key==='home2'||key==='light'){
   const lightHouse=key==='light',x=lightHouse?.46:-1.56,z=lightHouse?B+.19:-.319,y=lightHouse?1.69:1.34;
   const boat=[box(ink,x,y-.23,z,.38,.06,.014),box(oak,x,y-.05,z,.018,.36,.018)];
   for(let i=0;i<8;i++)boat.push(box(milk,x+.025+i*.009,y+.098-i*.035,z,.028+i*.018,.036,.012));
   const birds=[];
   for(let i=0;i<3;i++)for(const s of [-1,1])birds.push(box(ink,x-.34+i*.25+s*.047,y+.28-i%2*.078,z,.11,.019,.015));
   birds.forEach((m,i)=>m.rotation.z=i%2?.39:-.39);
   flip(lightHouse?'标记归航船':'添一叶白帆',boat,'海景里出现了一艘小帆船。','海面又空了。');
   flip(lightHouse?'记录海鸟':'画上海鸥',birds,'三只海鸥掠过天空。','鸟影淡去了。');
   if(lightHouse){
     for(let i=0;i<2;i++)tube(ink,-.17+i*.125,.84,B+.78,.117,.19);
     box(dark,-.108,.854,B+.78,.16,.053,.057);
     for(let j of [-1,1])box(red,1.99+j*.29,1.041,-.10,.104,.174,.129);
   }else{
     for(let j=0;j<5;j++)tube(palette[j],-1.98+j*.19,.84,-.29,.105,.061);
   }
 }
}
