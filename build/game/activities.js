// 每个场所保留一张可重新选择的纪念票，不改变主线评分或底片。
const shopActivities={
 cafe:['手冲吧台','给窗边那杯咖啡选一款豆子','浅烘花香','澪在杯垫上画了一朵小白花。','深烘坚果','烤榛子的香气和海风一起飘进来。'],
 cake:['装饰蛋糕','最后一层奶油上要放什么？','草莓切片','两片草莓拼成了一颗心。','蓝莓薄荷','薄荷叶像小船的风帆。'],
 books:['压花书签','翻开诗集，挑一片压花夹在里面。','铃兰','在第十七页留下了一串小铃铛。','绣球','浅蓝色花瓣贴在一行写雨的诗旁。'],
 cinema:['前台选片','选好短片后，从右侧检票口进入 01 厅。','海港默片','《海港默片》 · 01 厅 · 自由入座','纸鹤飞行','《纸鹤飞行》 · 01 厅 · 自由入座'],
 market:['调一杯汽水','把哪种果汁倒进冰汽水？','青柠','气泡托着青柠片浮了上来。','桃子','玻璃杯映出淡粉色的晚霞。'],
 diner:['窗边定食','在点菜单上圈出今天的主菜。','盐烤鱼','端来的小碟上放着一枚切开的金橘。','玉子烧','澪把最厚的一块留给了你。'],
 aqua:['近海观察','把镜头对准哪一座水缸？','水母','蓝光里，一把透明小伞缓缓撑开。','沙丁鱼群','鱼群同时转弯，像一道银色的浪。'],
 station:['车站纪念章','给站台票盖一枚章。','始发列车','票角多了一辆迎着朝阳的电车。','末班列车','印章上亮着一排小窗。'],
 apt:['门厅信箱','给未来的自己寄一张明信片。','寄给明年','写下了明年盛夏再来汐见町的约定。','寄给十年后','把今天的海风封进了信里。'],
 home1:['榻榻米茶席','从茶罐中选一款茶。','焙茶','茶室里漫开温暖的谷物香。','煎茶','阳光把茶汤照成了半透明的碧色。'],
 home2:['临窗画室','替画架上的海景添最后一笔。','一只海鸥','画里多了一双迎风的翅膀。','一艘帆船','一面白帆点亮了整片海。'],
 light:['灯塔值班簿','把海面上的发现记进值班簿。','远处的帆','记下了傍晚最后一艘归港的船。','礁石上的鸟','画下了岩石上并肩站着的两只海鸟。'],
 shopA:['挑选水果','给海边野餐装一只果篮。','蜜柑','老板把一片橘叶夹在篮子边。','白桃','桃子裹在柔软的白纸里。'],
 shopB:['烤炉出炉','选一块刚烤好的面包。','圆面包','热气把牛皮纸袋熏得鼓鼓的。','月牙酥','一小片金色酥皮落在袋底。'],
 shopC:['旧书寻宝','选一本旧书，看看里面夹着什么。','旅行随笔','翻出了一张褪色的单程票。','植物图鉴','书页间藏着一片完整的枫叶。'],
 shopD:['吧台点单','选一款喫茶店的招牌甜品。','焦糖布丁','小银勺碰到玻璃杯，叮了一声。','樱桃芭菲','杯顶有两颗连着梗的樱桃。'],
 shopE:['搭配便当','替午餐盒挑一种配菜。','炸虾','虾尾从饭盒一角探了出来。','南瓜煮','金黄的南瓜排成了一弯月亮。'],
 shopF:['干货称量','称一小袋带回家的海味。','昆布','店主在纸袋上写下了熬汤的时间。','海苔','装好了一叠薄得透光的海苔。'],
 shopG:['烤三明治','挑一种夹心放进热压机。','番茄芝士','切开时，芝士拉出一条细丝。','鸡蛋黄瓜','新鲜黄瓜咬起来清脆作响。'],
 shopH:['给相册装帧','挑一卷纸胶带装饰封面。','蓝色海浪','相册边缘多了一道蓝色波纹。','珊瑚条纹','红白条纹和灯塔的颜色很像。'],
 shopI:['面铺加料','给刚端来的面添一份配料。','鸣门卷','粉色的小漩涡在汤面上打转。','溏心蛋','蛋黄像一轮落日。'],
 shopJ:['和菓子模具','选一枚木模压出季节的形状。','白兔','两点红豆沙变成了兔子的眼睛。','朝颜','花瓣上留下了木模的细纹。'],
 shopK:['鱼槽观察','请店主介绍一条近海鱼。','竹荚鱼','侧线上的鳞片像一排小盾牌。','真鲷','鳞片上闪着一点点蓝光。'],
 shopL:['夏日刨冰','把哪种糖浆淋在碎冰上？','抹茶红豆','红豆顺着冰山滚到了碗边。','柚子蜂蜜','冰面上浮起一圈金色的柚子皮。'],
 school:['放学后的留言板','给明天的同学留一句话。','记得带伞','你在值日表旁画了一把小伞。','球场见','你在留言下画了一个足球。'],
 wh3:['港口装箱','挑一个印记盖在木箱上。','今日上岸','盖好日期，木箱被推向早市。','汐见直送','蓝色船锚印在了箱盖正中。']
};
const homeLayouts={home4:'home2',home8:'home1',home10:'home1'};
for(const [house,layout] of Object.entries(homeLayouts))shopActivities[house]=shopActivities[layout];
const visitRooms=buildings.map(({key,label})=>{
  const template=RC_ROOMS.find(r=>r[0]===(homeLayouts[key]||key));
  if(!template)return [key,label,'一楼门厅',0,0,0,0,'#417373'];
  return homeLayouts[key]?[key,label,...template.slice(2)]:template;
});
function displayShopAction(k){
 const b=$('#shopAction');
 b.hidden=!k;
 if(!k)return;
 b.textContent=k==='cinema'&&walk.in?.hall?(walk.in.watching?'起身　F':'入座观影　F'):
   (explore.cards?.[k]!==undefined?'✓ ':'')+shopActivities[k][0]+' · 互动　F';
 b.onclick=openShopActivity;
}
function openShopActivity(){
 const k=walk.inside,info=shopActivities[k],panel=$('#shopActivity');
 if(!info||panel.open||$('dialog[open]'))return;
 if(k==='cinema'&&walk.in?.hall){
   const r=walk.in;
   r.watching=!r.watching;
   document.body.classList.toggle('watching-film',r.watching);
   if(r.watching)r.filmStart=performance.now();
   else {camera.fov=70;camera.updateProjectionMatrix()}
   walk.keys.clear();joyEnd();r.velocity=null;r.turn=0;
   displayShopAction(k);return;
 }
 const [,title,details,,,,accent]=visitRooms.find(r=>r[0]===k);
 panel.style.setProperty('--shop',accent);
 $('#shopLocation').textContent=k==='cinema'?'潮见电影院　/　售票前厅':title+'　/　'+details;
 $('#shopTitle').textContent=info[0];
 $('#shopQuestion').textContent=info[1];
 const buttons=$('#shopChoices'),result=$('#shopResult');
 buttons.replaceChildren();
 const render=()=>{
  const i=explore.cards?.[k];
  result.textContent=i===undefined?'选择后，纪念票将收进手机的「探索」。':info[3+i*2]+'　✓ 已收藏';
  [...buttons.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 };
 for(const i of [0,1])button(buttons,info[2+i*2],()=>{
  if(walk.inside!==k)return;
  explore.cards={...explore.cards,[k]:i};
  if(k==='cinema')walk.in.filmStart=performance.now();
  save();render();displayShopAction(k);
 });
 const detailsBox=$('#roomDetails');
 detailsBox.replaceChildren();
 for(const {label,run} of scene.getObjectByName('interior:'+k)?.roomActions||[]){
   button(detailsBox,label,()=>{
     if(walk.inside!==k)return;
     const message=run();
     panel.close();
     const hint=$('#hint');hint.textContent=message;
     clearTimeout(show.note);
     show.note=setTimeout(()=>{if(hint.textContent===message)hint.textContent=''},3000);
   });
 }
 walk.keys.clear();joyEnd();render();panel.showModal();
}
