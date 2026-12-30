# -*- coding: utf-8 -*-
"""
build_v05.py — 生成《汐见町 · 夏日相册》扩容剧本唯一源 story/main_v05.json 与阅读稿 main_v05.md。
依据：桌面 12.24升级.md 第五、六块（SQ1–SQ8 按推荐默认 A 执行）。
内建校验：
  1. 图无断链、无环（DAG），终点 finish；23–30 页码每路恰好各得 1 次。
  2. 单周目计分题恰好 22 道（20 常规最高 +4 + 2 关键最高 +5），initial=10，最高好感严格 100、最低 10。
  3. 节点规模、单周目节点数与正文字数规模达标。
  4. 信封时间线修复：Day 3 下午摸出的是早上寄到未拆的信封，t7_a「早上到的」原样保留。
  5. (node, score) 状态合并精确计算均匀随机选择的结局分布，自动校准三档分数线并回写 JSON。
"""
from pathlib import Path
from collections import deque
import json, copy, os

HERE = Path(__file__).resolve().parent
old_s = json.loads((HERE / 'street_01_v03.json').read_text('utf-8'))['nodes']
old_a = json.loads((HERE / 'ending_test_v04.json').read_text('utf-8'))['nodes']
OLD = {**old_s, **old_a}

nodes = {}

def clone(k, **kw):
    n = copy.deepcopy(OLD[k])
    n.update(kw)
    nodes[k] = n
    return n

def put(k, speaker, text, next=None, **kw):
    n = {'speaker': speaker, 'text': text}
    if next: n['next'] = next
    n.update(kw)
    nodes[k] = n
    return n

MIO = '夏川澪'
MIO_Q = '拿相机的女孩'
D1 = dict(day=1, outfit=1)
D2 = dict(day=2, outfit=2)
D3 = dict(day=3, outfit=3)

def Q(k, speaker, text, choices, scored=True, critical=False, **kw):
    n = {'speaker': speaker, 'text': text,
         'choices': [{'label': l, 'delta': d, 'next': nx} for (l, d, nx) in choices]}
    if scored: n['scored'] = True
    if critical: n['critical'] = True
    n.update(kw)
    nodes[k] = n
    return n

# =========================================================================
# DAY 1 · C1「把自己放进镜头」
# =========================================================================
put('open', '汐见町商业街 · 16:30',
    '咖啡店门前，一个挂着相机的女孩向左挪了两步，又向右挪了两步。你也跟着让了两次路。',
    'hello', spot='street', beat={'time': 'DAY 01 / 16:30', 'place': '汐见町商业街'},
    chapter='第一次约会 · 把自己放进镜头', **D1)
Q('hello', MIO_Q, '哎呀，咱俩怎么连让路都踩一个拍子！我挡着你了吧？', [
    ('“你是在找拍照的角度吗？”', 4, 'notice'),
    ('“没事。要不我先站着不动，你走？”', 2, 'laugh'),
    ('往旁边让一步，示意她先拍。', 0, 'quiet'),
], spot='street', **D1)
clone('laugh', next='wish', **D1); clone('notice', next='wish', **D1); clone('quiet', next='wish', **D1)
nodes['laugh']['text'] = '“好！那我站着不动也行——你先别动，让我看看从这个位置能不能把你框进去。”'
nodes['notice']['text'] = '“这么明显啊？我都在这儿绕三圈了。老板刚才出来倒水，还以为我在量地砖。”'
nodes['quiet']['text'] = '“谢啦！我再绕两圈，这家店门口的地砖都要让我踩熟了。”'
clone('wish', next='invite', spot='street', **D1)
clone('invite', next=None, spot='street', **D1)
nodes['invite']['choices'] = [
    {'label': '“从这边斜着拍咖啡店的玻璃，能拍到你的倒影。”', 'delta': 0, 'next': 'glass'},
    {'label': '“背对着太阳，拍甜品店墙上的影子，怎么样？”', 'delta': 0, 'next': 'shadow'},
]

# 玻璃线
clone('glass', next='glass_q', spot='cafe', stage=None, **D1)
Q('glass_q', MIO_Q, '这个角度好奇妙……像不像我坐在里面，等外面的我进去？', [
    ('“里面那位，等多久了？”', 4, 'glass_fun'),
    ('稍稍挪开镜头，把窗边的第二把椅子也拍进去。', 0, 'glass_two'),
], spot='cafe', **D1)
clone('glass_fun', next='mg_d1_g', spot='cafe', **D1)
clone('glass_two', next='mg_d1_g', spot='cafe', **D1)
put('mg_d1_g', MIO, '“你也帮我按一次吧！别只拍倒影，把橱窗角和我都放在框里——我想看看，在你眼里我是什么样子的。”',
    next='glass_end', spot='cafe', nextLabel='举起相机 · 开始取景 ▸',
    mg={'kind': 'mg1', 'id': 'mg1_street', 'variant': 'street', 'next': 'glass_end',
        'title': '把你也装进画面 · 橱窗里的夏天'}, **D1)
put('glass_end', '照片回放 ·《窗里的我》',
    '你把相机还给女孩。她盯着屏幕看了很久，指着玻璃边缘露出的那截袖子：“原来两个人入镜，可以这么自然啊。”',
    'glass_name', spot='cafe',
    photo={'n': 23, 'title': '窗里的我', 'caption': '她的倒影坐在窗边，玻璃最右侧露出你的一截袖子。',
           'byMg': 'mg1_street',
           'captions': {
               'S': '她的倒影正好坐在空椅中央，橱窗木框把你俩框成了一张合影。她当晚写：「第一张不是倒影的我。」',
               'A': '她的倒影坐在窗边，玻璃最右侧露出你的袖口。她在背面补了一句：「拍照的人也在照片里啦。」',
               'B': '画面稍微歪了一点，窗框斜斜地切过去，可她还是看了好多遍：「歪一点，反而像真的。」',
           }}, **D1)
clone('glass_name', next='glass_phone', spot='street', **D1)
clone('glass_phone', next='d1_list', spot='street', **D1)
nodes['glass_phone']['text'] = '你报上名字，拿出手机加上好友。她低头存备注，输入「拍照搭档」四个字，又偷偷在后面加了个小太阳。'

# 手影线
clone('shadow', next='shadow_q', spot='cake', stage=None, **D1)
Q('shadow_q', MIO_Q, '你看，白墙上这只兔子，好像特别想吃那块草莓蛋糕。', [
    ('伸手比出另一只兔子，和她的影子碰一下鼻尖。', 4, 'shadow_two'),
    ('用手影给兔子变出一顶高帽。', 0, 'shadow_hat'),
], spot='cake', **D1)
clone('shadow_two', next='mg_d1_s', spot='cake', **D1)
clone('shadow_hat', next='mg_d1_s', spot='cake', **D1)
put('mg_d1_s', MIO, '“影子只能留一会儿，太阳马上就偏了！你来掌镜，把墙上的兔子和我影子里的手一起框住。”',
    next='shadow_end', spot='cake', nextLabel='举起相机 · 开始取景 ▸',
    mg={'kind': 'mg1', 'id': 'mg1_street', 'variant': 'street', 'next': 'shadow_end',
        'title': '把影子也装进画面 · 甜品店外墙', 'landmarkKind': 'cakeWall'}, **D1)
put('shadow_end', '照片回放 ·《甜品店门前的兔子》',
    '快门响了。女孩把屏幕转给你看，长耳朵兔子旁边多了一只高帽，或者另一双耳朵。“发你一份！不许只存我的那半张。”',
    'shadow_name', spot='cake',
    photo={'n': 23, 'title': '甜品店门前的兔子', 'caption': '白墙上，长耳朵兔子正探头去够招贴画上的草莓蛋糕。',
           'byMg': 'mg1_street',
           'captions': {
               'S': '夕阳把两只兔影叠在蛋糕招贴旁，轮廓干净得像剪纸。她在背面画了个小兔印章：「合作愉快！」',
               'A': '白墙上的兔子旁边多出你的影子。她笑着说：「这张壁纸够我用到九月份了。」',
               'B': '风一吹树枝晃了一下，影子糊成一团，她笑得直不起腰：「这是兔子跑太快啦！」',
           }}, **D1)
clone('shadow_name', next='shadow_phone', spot='street', **D1)
clone('shadow_phone', next='d1_list', spot='street', **D1)
nodes['shadow_phone']['text'] = '你报上名字，拿出手机加上好友。她把兔子照片先设成了壁纸，屏幕一亮，长耳朵正好遮住时间的一半。'

# 1B 站前通踩点与采买
put('d1_list', MIO, '“才五点零七分，还早！”她看了看手机，从相机包里抽出一张折成四折的便签，“陪我去站前通买点补给吧，明天后天都要用。”',
    next='d1_pick', spot='street', grade='afternoon', **D1)
Q('d1_pick', MIO, '她把便签展开：相角贴、明早的面包、给文具店婆婆的和菓子。末尾还有一行小字——「不许走太快」。', [
    ('“相角贴最重要，先保证相册不散架。”', 0, 'd1_pick_a'),
    ('“先闻面包香吧，我也有点饿了。”', 0, 'd1_pick_b'),
    ('“你跟老板都熟，你带路就行。”', 0, 'd1_pick_c'),
], scored=False, spot='station_street', **D1)
put('d1_pick_a', MIO, '“对！相册散了，夏天可就掉一地了。”她把便签郑重收好，拉着你往拓宽后的站前通走。', 'tr_shopH', spot='station_street', **D1)
put('d1_pick_b', MIO, '“就知道你会先选面包！”她笑出声，“行，不过面包房在第二个路口，先忍一小段路。”', 'tr_shopH', spot='station_street', **D1)
put('d1_pick_c', MIO, '“交给我带路，保证一件都落不下。”她迈着小步走在侧前方，走了两步又回头确认你还在。', 'tr_shopH', spot='station_street', **D1)

put('tr_shopH', '同行 · 站前通', '从商业街拐进刚拓宽的站前通，路面比刚才宽了一整圈，夕阳斜斜地铺在店招上。澪走在你侧前方半步，时不时停下来认一家熟店。',
    'shopH_in', spot='station_street', nextLabel='陪她走过去 ▸',
    travel={'from': [13.0, 14.2], 'to': [20.19, 20.08],
            'waypoints': [[14.04, 15.7], [19.38, 18.58], [19.92, 20.02]],
            'goalLabel': '文具と手紙 ふみや',
            'lines': ['澪回头看你：「这边以前窄得错不开身，现在好走多啦！」'],
            'ambient': ['你看那家店的灯牌，婆婆每天这个点都会把信纸摆到门口。', '第一站是文具店，帮我找找相册能用的相角贴！'],
            'arriveLine': '「到啦，就是这家文具店。婆婆人特别好，我们进去吧！」'},
    travelNext='shopH_in', **D1)

put('shopH_in', '文具と手紙 ふみや', '推门进去是纸和胶水淡淡的香味。柜台后的婆婆头也不抬：“小澪，又来买你那本相册的东西啦？”澪冲你眨眨眼，说婆婆记得她每一本相册。',
    next='shopH_pick', stage='shopH', grade='afternoon', beat={'time': 'DAY 01 / 17:12', 'place': '文具と手紙 ふみや'},
    unlockPast=[4, 5, 19], **D1)
Q('shopH_pick', MIO, '她拿起两包相角贴在你眼前晃：“相册贴歪了可以重撕，相角贴的颜色可得先选好。你要雾蓝还是奶白？”', [
    ('“雾蓝，像下午的海面。”', 0, 'shopH_pick_a'),
    ('“奶白，贴在旧照片上温柔。”', 0, 'shopH_pick_b'),
], scored=False, stage='shopH', **D1)
put('shopH_pick_a', MIO, '“跟我想的一样！蓝色的贴住夏天，看起来凉快点。”她把雾蓝那包放进你的手心让你拿着。', 'mg_shopH', stage='shopH', **D1)
put('shopH_pick_b', MIO, '“奶白像相纸的边儿！也好，那就两包都拿，回去拼着用。”婆婆在旁边笑着摇了摇头。', 'mg_shopH', stage='shopH', **D1)

put('mg_shopH', MIO, '她在手机上点出一条备忘录线索念给你听：“找‘能把两张照片并排贴牢的小方块’——你来替我认认，哪一盘才是对的？”',
    next='shopH_out', stage='shopH', nextLabel='帮她找一找 ▸',
    mg={'kind': 'mg2', 'id': 'mg2_shopH', 'shop': 'shopH', 'index': 1, 'total': 3, 'next': 'shopH_out'}, **D1)
put('shopH_out', '文具と手紙 ふみや · 门口', '结完账，婆婆往袋子里多塞了两枚干花书签，叮嘱她“别把旧照片贴太满”。走到街上，澪吸了吸鼻子，闻到隔壁街飘来的烤面包香。',
    next='tr_shopB', spot='station_street', **D1)

put('tr_shopB', '同行 · 站前通中段', '沿着站前通往回走一段，西边是刚亮起来的果蔬店灯箱，东边飘来面包房的黄油香。澪一边走一边跟你讲这条街上谁家的猫爱睡在哪辆车上。',
    'shopB_in', spot='station_street', nextLabel='陪她走过去 ▸',
    travel={'from': [20.19, 20.08], 'to': [11.25, 20.06],
            'waypoints': [[11.4, 20.2]],
            'goalLabel': 'パン工房 しおさい',
            'lines': ['澪侧身躲着行人，朝你招手：「这边走，面包店就在前面那个拐角！」'],
            'ambient': ['早上店门一开，整条街都是甜的。下次早点来还能买到刚出炉的吐司边。'],
            'arriveLine': '「闻到没？就是这家！晚一步招牌圆面包就没啦。」'},
    travelNext='shopB_in', **D1)

put('shopB_in', 'パン工房 しおさい', '玻璃柜里码着一排排烤得金黄的面包，空气暖烘烘的。店员小哥认得她，指了指最里面一排：“给你留了三个，小澪，今天还要那个烤焦一点的圆面包吗？”',
    next='shopB_smell', stage='shopB', grade='afternoon', beat={'time': 'DAY 01 / 17:26', 'place': 'パン工房 しおさい'},
    unlockPast=[15, 6, 12], **D1)
put('shopB_smell', MIO, '她压低声音跟你咬耳朵：“小哥说的‘烤焦一点’是暗号，其实是表面焦糖壳烤得最脆的那种。你去帮我把它找出来！”',
    next='mg_shopB', stage='shopB', **D1)
put('mg_shopB', MIO, '“线索是——‘烤得比太阳还焦一点的圆东西’！”她指着货架最里面那一排，“来吧搭档，可别再拿成白吐司啦。”',
    next='shopB_q', stage='shopB', nextLabel='去面包架看看 ▸',
    mg={'kind': 'mg2', 'id': 'mg2_shopB', 'shop': 'shopB', 'index': 2, 'total': 3, 'next': 'shopB_q'}, **D1)

Q('shopB_q', MIO, '纸袋烫乎乎的。她掰开圆面包分你一半，忽然问：“刚才那一串‘相角贴、焦糖壳’的暗号，你没嫌我事儿多吧？”', [
    ('“不觉得麻烦。你念暗号的时候，眼睛特别亮。”', 4, 'shopB_q_r0'),
    ('“挺有趣的，比直接报商品名好玩。”', 2, 'shopB_q_r1'),
    ('“有点绕，不过买到就行。”', 0, 'shopB_q_r2'),
], stage='shopB', **D1)
put('shopB_q_r0', MIO, '她嚼着面包愣了一下，耳朵慢慢红了：“因为这些都是小事啊……小事有人愿意陪着做，就特别开心。”', 'shopB_q_end', stage='shopB', **D1)
put('shopB_q_r1', MIO, '“那以后我们多发明几个暗号！比如把你爱吃的那款面包叫‘17号’，只有我听得懂。”', 'shopB_q_end', stage='shopB', **D1)
put('shopB_q_r2', MIO, '“哈哈，直来直去也很好！”她又咬了一口面包，把纸袋口仔细折了两折，“下一个去和菓子店。”', 'shopB_q_end', stage='shopB', **D1)
put('shopB_q_end', '站前通 · 傍晚街角', '走出面包房时，街两边的路灯一盏盏亮了。澪拎着三样东西，脚步比来时轻快，影子在地砖上拉长又缩短。',
    next='tr_shopJ', spot='station_street', grade='dusk', **D1)

put('tr_shopJ', '同行 · 站前通北段', '从面包房到和菓子店要绕过半条街。晚风从北面的站前吹过来，澪把装着面包的纸袋抱在怀里，像抱着一个小暖炉。',
    'shopJ_in', spot='station_street', nextLabel='陪她走过去 ▸',
    travel={'from': [11.25, 20.06], 'to': [19.16, 20.87],
            'waypoints': [[13.32, 20.2]],
            'goalLabel': '和菓子 つきの木',
            'lines': ['「给婆婆的和菓子不能买太甜的，她牙口不好——但兔耳大福她最爱！」'],
            'ambient': ['你冷不冷？太阳一落山，海边来的风就有点凉了。'],
            'arriveLine': '「到了到了，木招牌那家！最后一样买完就带你去吹海风。」'},
    travelNext='shopJ_in', **D1)

put('shopJ_in', '和菓子 つきの木', '木格橱窗里摆着一排排圆滚滚的生菓子，最上层是一排做成兔子形状的大福。店主老爷爷戴着老花镜在包装，抬头看见澪就笑了。',
    next='mg_shopJ', stage='shopJ', grade='dusk', beat={'time': 'DAY 01 / 17:38', 'place': '和菓子 つきの木'}, **D1)
put('mg_shopJ', MIO, '“最后一道暗号！”她清了清嗓子学老爷爷的口气，“‘找那盘白白胖胖、让人想起兔子的甜点’——拜托摄影搭档，别把我认成大福就行！”',
    next='shopJ_thanks', stage='shopJ', nextLabel='找出兔耳大福 ▸',
    mg={'kind': 'mg2', 'id': 'mg2_shopJ', 'shop': 'shopJ', 'index': 3, 'total': 3, 'next': 'shopJ_thanks'}, **D1)
put('shopJ_thanks', '和菓子 つきの木 · 柜台', '老爷爷把和菓子包进漂亮的木盒，又递给澪一小袋试吃的金平糖：“给你和你的小朋友。”她没纠正「小朋友」三个字，接过盒子时手指轻轻蜷了一下。',
    next='d1_terrace', stage='shopJ', nextLabel='收下相角贴，去二楼看看 ▸',
    giveItem='相角贴纸', mgSummary={'kind': 'mg2', 'polaroidS': {'title': '站前通的三连战', 'caption': '相角贴、焦壳面包和兔耳大福摆了一桌，三个纸袋上写着同一天的日期。'}}, **D1)

put('d1_terrace', '街角二楼露台 · 晚风', '从店侧的小楼梯爬上二层露台，拓宽后的站前通在脚下铺开。澪扶着栏杆站了一会儿，忽然把相机塞给你：“帮我在这儿拍一张！把整条亮起来的街也拍进去。”',
    'd1_terrace_b', spot='terrace', grade='dusk', beat={'time': 'DAY 01 / 17:50', 'place': '站前通 · 二层露台'},
    polaroid={'title': '街角二楼的风', 'caption': '露台的木栏杆被晚风吹得微凉，楼下新拓宽的站前通亮起了第一排路灯，她回头冲你挥手。'}, **D1)
put('d1_terrace_b', MIO, '“你看，从这个高度看，小镇像一条摊开的凉席。”她声音低了一点，“我以前一直觉得小镇太小……今天第一次觉得，它装得下挺多东西的。”',
    'tr_station', spot='terrace', grade='dusk', **D1)

# 1C 车站
put('tr_station', '同行 · 去汐见町站', '下了露台，你们顺着站前通往北走。远处车站的钟声敲了一下，有一班电车正缓缓滑进站台，海风从两栋房子中间的缝里穿过来。',
    'station_in', spot='station_front', grade='dusk', nextLabel='陪她走去车站 ▸',
    travel={'from': [19.16, 20.87], 'to': [13.1, 21.28],
            'waypoints': [[13.56, 20.8]],
            'goalLabel': '汐见町站 · 站厅',
            'lines': ['「正好有一班车进站！我小时候最爱趴在栏杆上看电车进山洞。」'],
            'ambient': ['两条山洞隧道，一条通海那边，一条通山那边。你猜哪边是出远门？'],
            'arriveLine': '「到站厅门口啦，进去坐坐，吹会儿站台的风。」'},
    travelNext='station_in', **D1)

put('station_in', '汐见町站 · 站厅', '站厅的顶很高，广播声带着温柔的回音。澪没急着进站，趴在检票口外的栏杆上，看着铁轨尽头的山洞黑洞洞的口。',
    next='station_a', stage='station', grade='dusk', beat={'time': 'DAY 01 / 18:05', 'place': '汐见町站'},
    unlockPast=[9, 22, 13], **D1)
put('station_a', MIO, '“小学三年级我第一次坐火车去外地参加摄影比赛，手心里全是汗。”她望着铁轨，“车一开起来，才发现从车窗往外看，海是会一直往后退的。”',
    'station_q', stage='station', **D1)
Q('station_q', MIO, '“那时候我一边觉得小镇装不下我，一边又特别害怕。你说……人为什么想离开一个地方，又会舍不得呢？”', [
    ('“因为想去看看更大的世界，也知道自己还有想回来的地方。”', 4, 'station_q_r0'),
    ('“可能害怕本身就是去新地方的门票吧。”', 2, 'station_q_r1'),
    ('“想那么多干嘛，先买票上车再说。”', 0, 'station_q_r2'),
], stage='station', **D1)
put('station_q_r0', MIO, '她转过头看了你两秒，轻轻「嗯」了一声：“想回来的地方……是啊。要是一直有想回来见的人就好了。”', 'station_out', stage='station', **D1)
put('station_q_r1', MIO, '“门票会弄丢吗？”她半开玩笑地问，又自己接下去，“算了，弄丢就重新买一张，大不了站一路。”', 'station_out', stage='station', **D1)
put('station_q_r2', MIO, '她噗嗤笑出来：“也是，想那么多车都开走了！”广播里响起发车铃，她拉着栏杆直起身来。', 'station_out', stage='station', **D1)
put('station_out', '汐见町站 · 外广场', '一班电车钻进山洞，尾灯红了一下就不见了。澪从包里掏出那袋兔耳大福分给门口偶遇的小朋友，出来时海方向的晚霞正烧得最红。',
    next='tr_harbour', spot='station_front', grade='dusk', **D1)

# 1D 港口晚风与夜间消息
put('tr_harbour', '同行 · 沿海去南港', '顺着海岸线往南走，天色从橘子色一层层变成玫瑰灰。港口的仓库一排排亮起了灯，渔船回港的柴油机和海鸥叫声混在一起。',
    'harbour_1', spot='harbour', grade='dusk', nextLabel='陪她沿海走一段 ▸',
    travel={'from': [13.1, 21.1], 'to': [25.32, 6.52],
            'waypoints': [[13.8, 21.16], [17.22, 20.02], [17.64, 18.58], [28.8, 8.32], [28.8, 6.46], [25.86, 6.46]],
            'goalLabel': '南港沙埕 · 看渔船回港',
            'lines': ['「跟紧我哦，沿着沙埕边走，脚下有碎石。」'],
            'ambient': ['闻见鱼腥味了吗？这就是小镇最精神的味道。', '走累了可以跟我说，不过今天跟你走路一点都不觉得长。'],
            'arriveLine': '「到了！你看那几艘船，正好赶上回港！」'},
    travelNext='harbour_1', **D1)

put('harbour_1', '南港沙埕 · 归港', '几艘渔船正慢慢靠上南港的水线，船身漆皮被海水咬出斑斑驳驳的白点。澪站在仓库灯下，举起相机又放下，改用眼睛一眨不眨地看。',
    next='harbour_q', spot='harbour', grade='dusk', beat={'time': 'DAY 01 / 18:48', 'place': '南港沙埕'},
    unlockPast=[14, 10], **D1)
Q('harbour_q', MIO, '“如果以后有一天，我也坐船或者坐火车去了很远的地方……你会不会觉得，我拍出来的照片就不一样了？”', [
    ('“照片会变，但按快门的人是你，这一点不会变。”', 4, 'harbour_q_r0'),
    ('“那你得多拍点海以外的风景，寄回来看看。”', 2, 'harbour_q_r1'),
    ('“外面的大海说不定还没这里的好看。”', 0, 'harbour_q_r2'),
], spot='harbour', grade='dusk', **D1)
put('harbour_q_r0', MIO, '海风把她额前的头发吹乱了。她伸手别到耳后，很认真地说：“这句话我先记下了。你回头不许赖账。”', 'harbour_pol', spot='harbour', grade='dusk', **D1)
put('harbour_q_r1', MIO, '“那说好了，我每到一个港口就给你寄一张。你要是嫌字丑，也得给我看完！”她笑着说。', 'harbour_pol', spot='harbour', grade='dusk', **D1)
put('harbour_q_r2', MIO, '“那可说不准，书上写外面有蓝的像墨一样的海呢。”她踮起脚往远处望，眼睛里有一点亮光。', 'harbour_pol', spot='harbour', grade='dusk', **D1)
put('harbour_pol', '南港晚风 · 拍立得', '她从包里摸出那台小小的拍立得，趁最后一抹晚霞没落进海里，对着你和背后的渔船按了一张。相纸慢慢显影，海风吹得边角轻轻抖。',
    next='d1_bye', spot='harbour', grade='dusk',
    polaroid={'title': '晚风把船吹回家', 'caption': '南港仓库的灯刚亮，她迎着海风笑。相纸背面写着：「Day 1，走了很多路，拍照的手不冷了。」'}, **D1)

put('d1_bye', '港外的路灯下 · 19:05', '走到路口该分方向了，澪把相机包抱在胸前，倒退着走了两步：“今天谢谢你陪我跑这么多地方。等我回家把照片导出来，晚上发给你！”',
    next='glass_night', spot='street', grade='dusk', **D1)
put('glass_night', '手机 · 20:16', '手机屏幕亮起来。夏川澪发来一张今天傍晚拍的照片——镜头里一半是港口和晚霞，另一半的玻璃反光里，正好照见并肩站着的你们两个人。',
    next='glass_msg', night=True, spot='night', grade='night', gift='photo', **D1)
Q('glass_msg', '夏川澪 · 新消息', '“今天回来一看，相册前几页的旧照片突然有点看不够了。明天下午三点，陪我去坐坐吧——你想去咖啡店窗边，还是去吃那块草莓蛋糕？”', [
    ('“去喫茶 凪，坐你倒影里的那个窗边座位。”', 0, 'cafe_door'),
    ('“去はな，把海报上的草莓蛋糕吃掉。”', 0, 'cake_start'),
], scored=False, night=True, spot='night', grade='night', **D1)

# =========================================================================
# DAY 2 · C2「一起走到小镇边缘」
# =========================================================================
clone('cafe_door', next='cafe_seat', spot='cafe', stage=None, cafe=True, door=True,
      beat={'time': 'DAY 02 / 15:00', 'place': '喫茶 凪'},
      chapter='第二次约会 · 窗边与桌面', **D2)
Q('cafe_seat', MIO, '（拍拍窗边的椅背）今天换咱们坐在里面。来，摄影搭档，第一张桌面合照，拍什么？', [
    ('把两只杯柄转到一起，拼成一颗心。', 4, 'cafe_heart'),
    ('把两杯冰咖啡轻轻碰在一起。', 0, 'cafe_clink'),
], stage='cafe', grade='afternoon', **D2)
clone('cafe_clink', next='cafe_sound', stage='cafe', **D2)
clone('cafe_heart', next='cafe_sound', stage='cafe', **D2)
Q('cafe_sound', MIO, '（冰块碰着杯壁）听！我小时候只要听见这声音，就知道暑假开始了。你一听到什么，就觉得夏天来了？', [
    ('“车站的蝉。每年都吵得像在开演唱会。”', 4, 'cafe_cicada'),
    ('“空调启动的那一声。”', 0, 'cafe_air'),
], stage='cafe', **D2)
clone('cafe_cicada', next='cafe_chat', stage='cafe', **D2)
clone('cafe_air', next='cafe_chat', stage='cafe', **D2)
put('cafe_chat', MIO, '她把喝空的杯子推到一边，手指在桌面上画了个圆：“下午我想去港口看看坐船的人，再去一趟灯塔……我有个秘密，想找个高一点的地方跟你说。”',
    next='cafe_pol', stage='cafe', **D2)
put('cafe_pol', MIO, '她摸出随身的小拍立得，把桌上的甜点和还没喝完的饮料一起框进去：“这张不进那本三十张的相册——放进我们单独的拍立得夹，以后厚到夹不住再说。”',
    next='date_walk', spot='cafe', stage=None, cafe=True,
    polaroid={'title': '桌面上的夏天', 'caption': '桌面上的光影正好，杯柄和小叉子挤在一起。她把这张塞进拍立得夹的第一页，写上「Day 2」。'}, **D2)

clone('cake_start', next='cake_plate', spot='cake', stage='cake', grade='afternoon', door=True,
      beat={'time': 'DAY 02 / 15:00', 'place': '洋菓子店 はな'},
      chapter='第二次约会 · 甜品与兔子', **D2)
Q('cake_plate', MIO, '（把草莓蛋糕转向你）报告！实物比海报少一颗草莓。兔子侦探，这案子你怎么看？', [
    ('凑近盘子，装作找证据。', 4, 'cake_clue'),
    ('“可能躲在奶油里面了。”', 0, 'cake_slice'),
], stage='cake', **D2)
clone('cake_clue', next='cake_photo', stage='cake', **D2)
clone('cake_slice', next='cake_photo', stage='cake', **D2)
Q('cake_photo', MIO, '最后一口先别吃！我得给昨天那只兔子拍个大结局。你来当导演，怎么收尾？', [
    ('用两根手指比出兔耳朵，邀请澪一起入镜。', 4, 'cake_pair'),
    ('让兔子靠着空盘子打个盹。', 0, 'cake_sleep'),
], stage='cake', **D2)
clone('cake_sleep', next='cake_chat', stage='cake', **D2)
clone('cake_pair', next='cake_chat', stage='cake', **D2)
put('cake_chat', MIO, '她舔掉嘴角的奶油，把盘子推到一边：“下午别急着散场好不好？我想带你去港口和灯塔看看……最后还有一个地方，得赶在天黑前到。”',
    next='cafe_pol', stage='cake', **D2)

put('date_walk', '商业街 · 16:10', '走出店门，澪和你又同时往左让了一步。这次她先站稳，抬手做了个请的姿势，眼角弯起来。',
    next='date_end', spot='street', grade='afternoon', **D2)
clone('date_end', next='d2_plan', spot='street', grade='afternoon', gift='date', giftWindow=True,
      nextLabel='收下回礼，一起出发 ▸', **D2)
nodes['date_end']['text'] = '“今天咱们进步了，只跳了一步！”她接过你收好的小礼物时指尖顿了一下，把脸别向港口的方向，“对了，先别走……我还有件事。”'

put('d2_plan', MIO, '“其实太阳下山前，我还想带你去个地方——港口直卖所、防波堤灯塔，最后……西边的摩天轮。”她说最后三个字时声音轻得几乎被街声盖过去。',
    next='tr_wh3', spot='street', grade='afternoon', **D2)

# 2C 港口直卖所
put('tr_wh3', '同行 · 去南港直卖所', '澪拉着你的袖口拐上海岸方向的街道。今天的云层很薄，太阳挂在西边海面上方，风里有海盐的味道。',
    'wh3_in', spot='harbour', grade='afternoon', nextLabel='陪她走去港口 ▸',
    travel={'from': [13.0, 14.4], 'to': [27.4, 6.33],
            'waypoints': [[14.04, 13.9], [24.06, 13.12], [28.8, 8.32], [28.8, 6.46]],
            'goalLabel': '港の直売所 しおさい市場',
            'lines': ['「直卖所下午四点半刚上岸那批鱼最新鲜，去晚了阿叔就收摊啦！」'],
            'ambient': ['你看那几排仓库，蓝色门帘那家就是直卖所，走到海边沙埕就到了。'],
            'arriveLine': '「到门口了！里面摊位多，跟我来～」'},
    travelNext='wh3_in', **D2)

put('wh3_in', '港の直売所 しおさい市場', '木台岛上一箱箱碎冰冒着白气，鱼眼睛亮晶晶的。摊主阿叔正对着几张字条手忙脚乱，一眼看见澪：“小澪！来得正好，帮我搭把手！”',
    next='wh3_a', stage='wh3', grade='afternoon', beat={'time': 'DAY 02 / 16:25', 'place': '港の直売所 しおさい市場'},
    unlockPast=[14, 10], **D2)
put('wh3_a', MIO, '“包在我身上！”她挽起袖子，转头拉你一起，“老顾客的字条都写得像谜语，什么‘熬汤刺少的’、‘发亮能切片的’。你帮我一起认，阿叔说配完有谢礼！”',
    next='mg_wh3', stage='wh3', **D2)
put('mg_wh3', MIO, '阿叔把一摞字条拍在木台上：“两人一组，先念单再拿货，别慌！拿错了退回来重新配就行，别跟鱼生气！”',
    next='wh3_thanks', stage='wh3', nextLabel='帮忙配单 ▸',
    mg={'kind': 'mg3', 'id': 'mg3_wh3', 'next': 'wh3_thanks'}, **D2)
put('wh3_thanks', MIO, '最后一箱过秤时，阿叔爽朗地大笑起来，从柜台底下摸出两块印着船锚的小木牌，硬塞给你们一人一块：“拿着！以后来买鱼，给你们留头一份！”',
    next='wh3_soda', stage='wh3', giveItem='港口直卖所木牌', giftPoints={'S': 3, 'A': 2, 'B': 1},
    extraItemByRank={'S': '盐味仙贝'}, **D2)
put('wh3_soda', MIO, '阿叔又开了一瓶冰汽水递给澪。她仰脖子喝了一大口，满足地眯起眼：“你有没有发现，小镇上的人好像都认识我——又好像，今天才真正把你介绍给他们。”',
    next='wh3_q', stage='wh3',
    polaroid={'title': '直卖所的冰汽水', 'caption': '配完六张字条换来的冰汽水，瓶盖起开时冒出一串白泡。她举着船锚木牌跟你碰了一下。'}, **D2)

Q('wh3_q', MIO, '“以前我一个人来买菜，都是买完低着头就走。今天跟你一起帮人配单，忽然觉得……我好像在这里多住了一个夏天。”', [
    ('“那就多待几个夏天。这条街的人也都挺喜欢你的。”', 4, 'wh3_q_r0'),
    ('“是啊，你帮起忙来比我还熟练。”', 2, 'wh3_q_r1'),
    ('“你是馋人家送的汽水和仙贝吧。”', 0, 'wh3_q_r2'),
], stage='wh3', **D2)
put('wh3_q_r0', MIO, '她握着汽水瓶的手停了一下，小声说：“想留下的地方，多一个总比少一个好……”后半句混进了冰块的轻响。', 'tr_light', spot='harbour', stage=None, **D2)
put('wh3_q_r1', MIO, '“那是！我小时候放了学就在这儿写作业，阿叔教我认哪种鱼该看鳃。”她得意地晃了晃木牌。', 'tr_light', spot='harbour', stage=None, **D2)
put('wh3_q_r2', MIO, '“才不是——好吧，仙贝也是一部分！”她笑得把木牌藏进兜里，“走啦，趁太阳还没掉进海里，去灯塔！”', 'tr_light', spot='harbour', stage=None, **D2)

# 2D 灯塔逆光
put('tr_light', '同行 · 滨海步道去灯塔', '出了南港往北，沿着滨海步道往防波堤尖端走。左侧是灰蓝色的海湾，右侧仓库墙面被夕阳照得发白，灯塔红白相间的塔身立在尽头。',
    'light_in', spot='lighthouse_out', grade='dusk', nextLabel='陪她走去灯塔 ▸',
    travel={'from': [27.4, 6.33], 'to': [14.7, 2.55],
            'waypoints': [[28.8, 6.46], [28.8, 8.38], [20.58, 8.5], [15.84, 3.7]],
            'goalLabel': '防波堤灯塔 · 值班室',
            'lines': ['「风大的时候挽着我一点，栈桥上桥板会晃！」'],
            'ambient': ['灯塔下面那间值班室，以前我帮里面的爷爷送过信，他屋里挂着好多老照片。'],
            'arriveLine': '「到了！先带你去看一样我以前没注意过的东西。」'},
    travelNext='light_in', **D2)

put('light_in', '防波堤灯塔 · 底层值班室', '值班室里满是旧海图和灯油的木头味。窗边挂着一台老旧的铜壳信号灯，墙上一排软木塞钉着发黄的相片，边角卷了起来。',
    next='light_photo', stage='light', grade='dusk', beat={'time': 'DAY 02 / 17:05', 'place': '防波堤灯塔'},
    unlockPast=[11, 18], **D2)
put('light_photo', MIO, '她在最角落那张相框前停住了。照片里，防波堤还没翻修，一个扎麻花辫的年轻女孩站在灯塔下，举着一台老式胶片机，笑得灿烂极了。',
    next='light_cousin', stage='light', **D2)
put('light_cousin', MIO, '“是我表姐。”她用指腹轻轻擦了擦玻璃框，“我小学时她带我来这儿拍过外景，后来她去了很远的剧组做录音……我拿起相机，一开始就是想离她近一点。”',
    next='light_q', stage='light', **D2)
Q('light_q', MIO, '她转过头看向你，夕阳从值班室的小窗斜照在她半边脸上：“那你呢？你陪我跑了两天，拿相机、拎包、吃我分的面包……拍照对你来说算什么？”', [
    ('“以前只是爱好。这两天觉得，能留住想记住的人，挺好的。”', 4, 'light_q_r0'),
    ('“算陪你看风景的借口吧。”', 2, 'light_q_r1'),
    ('“算锻炼身体，微信步数第一名。”', 0, 'light_q_r2'),
], stage='light', **D2)
put('light_q_r0', MIO, '她没有马上说话，把视线移回那张旧相框上，嘴角却翘了起来：“那就说定了……以后要留住的人，可不许嫌我拍得慢。”', 'light_out', stage='light', **D2)
put('light_q_r1', MIO, '“什么借口不借口的，”她笑着推了你一下肩膀，“明明是你也喜欢上拍照了吧？我看得出来。”', 'light_out', stage='light', **D2)
put('light_q_r2', MIO, '她笑得直不起腰：“那我回去给你颁个奖——奖品是明天继续陪我去走路！”', 'light_out', stage='light', **D2)

put('light_out', '灯塔外平台 · 逆光', '推开值班室的小门，海风一下子灌满耳朵。夕阳正卡在灯塔和白房子之间，澪站在栏杆边逆光里，头发边缘被镶了一圈金边。',
    next='mg_light', spot='lighthouse_out', grade='dusk', nextLabel='举起相机 · 逆光取景 ▸', **D2)
put('mg_light', MIO, '“别拍我正对镜头，逆光会眯眼！”她侧身望向海湾，抬起一只手挡住落日，“把灯塔顶和我都框进去，逆光剪影最好看——你试试！”',
    next='light_pol', spot='lighthouse_out', grade='dusk', nextLabel='按下快门 ▸',
    mg={'kind': 'mg1', 'id': 'mg1_lighthouse', 'variant': 'lighthouse', 'next': 'light_pol',
        'title': '把你也装进画面 · 灯塔逆光剪影'}, **D2)
put('light_pol', '拍立得 ·《灯塔的白》', '她把拍立得相纸放在手心捂着显影，相纸上灯塔的白墙和剪影一点点浮出来。她看了很久，把相纸轻轻递给你，让你先收着。',
    next='tr_ferris', spot='lighthouse_out', grade='dusk',
    polaroid={'title': '灯塔的白', 'caption': '逆光里灯塔的白墙亮得发光，她的侧影落在画面一角。背面写着：「表姐当年也站在这个位置。今天换我来了。」'}, **D2)

# 2E 摩天轮首乘
put('tr_ferris', '同行 · 穿过星见横丁去摩天轮', '从防波堤往回穿进小镇西边的巷子，星见横丁的矮灯一串接一串亮着。走到尽头，高大的拱门立在落日前方，摩天轮巨大的轮盘正缓缓转过天顶。',
    'ferris_plaza', spot='ferris', grade='dusk', nextLabel='陪她去摩天轮广场 ▸',
    travel={'from': [14.7, 2.55], 'to': [1.8, 15.52],
            'waypoints': [[15.36, 3.7], [13.2, 10.4], [6.2, 13.8], [3.12, 15.46]],
            'goalLabel': '汐见湾摩天轮 · 登乘广场',
            'lines': ['「跟紧我，星见横丁的灯晚上最好看，不过我们要趁太阳没落山赶上第一班！」'],
            'ambient': ['看到拱门了吗？穿过那个拱门就是摩天轮广场啦！'],
            'arriveLine': '「到了！你看它转得多慢……我们有的是时间。」'},
    travelNext='ferris_plaza', **D2)

put('ferris_plaza', '汐见湾摩天轮 · 登乘广场', '广场上花坛里栽着橙色的小花，轮盘外圈的灯还没全亮，钢架在夕阳下像镀了层蜜。澪站在登乘台黄线外，仰着头看了很久。',
    next='ferris_drink', spot='ferris', grade='dusk', beat={'time': 'DAY 02 / 18:05', 'place': '汐见湾摩天轮'}, **D2)
Q('ferris_drink', MIO, '登乘口旁的小推车卖热饮和汽水，轮到我们登舱还有几分钟。她搓了搓手：“你要喝点什么？我请你——纪念一下第一次一起坐摩天轮。”', [
    ('“热麦茶吧，捧在手里暖和。”', 0, 'ferris_drink_a'),
    ('“冰汽水！配摩天轮刚刚好。”', 0, 'ferris_drink_b'),
], scored=False, spot='ferris', grade='dusk', **D2)
put('ferris_drink_a', MIO, '她捧来两杯热麦茶，纸杯烫得她倒了一次手，笑着塞进你掌心：“暖吧？一会儿在高空上吹冷风就不怕啦。”', 'ferris_q', spot='ferris', grade='dusk', **D2)
put('ferris_drink_b', MIO, '“我就知道你选汽水！”她拉开拉环，气泡「啵」地冒上来，“这瓶算落日特调，干杯！”', 'ferris_q', spot='ferris', grade='dusk', **D2)

Q('ferris_q', MIO, '候梯的队伍往前挪。她把手插在外套兜里，脚尖轻轻点地：“其实……我长这么大，一次摩天轮都没坐过。小时候总觉得，等长到足够高再坐，就能看到更远。”', [
    ('“今天不算晚。以后你看到再远的地方，也可以回来跟我讲。”', 4, 'ferris_q_r0'),
    ('“第一次就赶上夕阳，你的运气比我好。”', 2, 'ferris_q_r1'),
    ('“那一会儿你可别腿软抓着我不放。”', 0, 'ferris_q_r2'),
], spot='ferris', grade='dusk', **D2)
put('ferris_q_r0', MIO, '队伍正好轮到你们。工作人员拉开舱门，她踏上去之前回头看了你一眼：“那说好了，高处和低处，你都得陪我看。”', 'r_d2_board', spot='ferris', grade='dusk', **D2)
put('ferris_q_r1', MIO, '“我运气一向不错啊——不然今天怎么会刚好走到你旁边呢。”她说完就钻进座舱，留你在原地愣了两秒。', 'r_d2_board', spot='ferris', grade='dusk', **D2)
put('ferris_q_r2', MIO, '“谁抓谁还不一定呢！”她嘴硬地哼了一声，迈步进舱时却悄悄揪住了你的衣角。', 'r_d2_board', spot='ferris', grade='dusk', **D2)

# —— 剧情乘坐：节点连续携带 ride 配置，story_v05.js 在同一 session 内推进轮体 ——
put('r_d2_board', '登乘台 · 关门前', '工作人员弯腰检查了安全带扣，咔哒一声合上护栏。座舱轻轻一晃，脚下的木板平台慢慢沉下去，轮盘带着你们往晚霞里升。',
    next='r_d2_start', spot='ferris', grade='dusk', nextLabel='陪她坐稳 · 启程 ▸',
    saveSafe=True, **D2)
put('r_d2_start', MIO, '“动了动了！”她先是紧张地抓住座椅边，随即发现椅子很稳，又忍不住凑近窗边，“地面的人变得好小……你看，那个穿红裙子的是不是文具店婆婆？”',
    next='r_d2_up', ride={'view': 'cabin_face', 'speedSec': 55}, **D2)
Q('r_d2_up', MIO, '座舱升到广场屋檐的高度。她侧脸映在玻璃上，轻声问：“从这么高的地方看，你以前每天走过上学的路，是不是也变样子了？”', [
    ('“变小了，但每一条认识你的街都连在一起了。”', 4, 'r_d2_up_a'),
    ('“更像地图了，想把你标记在上面。”', 2, 'r_d2_up_b'),
    ('“没注意看路，光看见你了。”', 0, 'r_d2_up_c'),
], ride={'view': 'cabin_side', 'speedSec': 55}, **D2)
put('r_d2_up_a', MIO, '“连在一起了……”她用手指在玻璃雾气上顺着海湾画了一条线，“原来我以为最远的地方，其实就在一圈里面。”', 'r_d2_mid', ride={'view': 'cabin_side', 'speedSec': 55}, **D2)
put('r_d2_up_b', MIO, '她噗嗤笑出来：“那你得标得准一点，别把文具店标成海里面去了。”说完往你身边靠了靠。', 'r_d2_mid', ride={'view': 'cabin_side', 'speedSec': 55}, **D2)
put('r_d2_up_c', MIO, '“看路啦！这么贵的票，可不是买来看我的。”她嘴上这么说，脸却红到了耳根。', 'r_d2_mid', ride={'view': 'cabin_face', 'speedSec': 55}, **D2)

put('r_d2_mid', MIO, '座舱沿着弧线继续爬高，海湾在右手边整个铺开。港口的仓库、灯塔的白点、站前通笔直的屋顶，像用尺子画过一样清清楚楚。',
    next='r_d2_apex', ride={'view': 'cabin_view', 'speedSec': 55}, **D2)
put('r_d2_apex', MIO, '轮速慢慢缓下来，座舱稳稳停在最高处，轻轻悬停了。脚下是整个汐见町和一整片正在变色的海湾。澪屏住呼吸，握住了你的手腕。',
    next='mg_ferris', ride={'top': True, 'view': 'cabin_view', 'speedSec': 55},
    beat={'time': 'DAY 02 / 最高点', 'place': '离天空最近的座舱'}, **D2)
put('mg_ferris', MIO, '“到了……你看那边，海岸线弯成了一个圆。”她把相机递给你，手心里全是汗，“帮我拍下来吧。这次要把我看着窗外的那一下，和这片海放在一起。”',
    next='r_d2_core', ride={'top': True, 'view': 'cabin_face', 'speedSec': 55}, nextLabel='在顶点举起相机 ▸',
    mg={'kind': 'mg1', 'id': 'mg1_ferris', 'variant': 'ferris', 'next': 'r_d2_core',
        'title': '离天空最近的快门 · 顶点代表作'}, **D2)
Q('r_d2_core', MIO, '她凑过来看取景框里的自己，沉默了几秒，忽然按住你相机的后盖：“这张别马上发给我……先放在你那里，替我留着。你说，夏天过去以后，它还这么好看吗？”', [
    ('“我替你保管。就算夏天过去，你也不是只能活在照片里的人。”', 5, 'r_d2_core_0'),
    ('“好，我存两份，一份给你留着，一份给我留着。”', 2, 'r_d2_core_1'),
    ('“相机内存快满了，到时候再说啦。”', 0, 'r_d2_core_2'),
], scored=True, critical=True, ride={'top': True, 'view': 'cabin_face', 'speedSec': 55}, **D2)
cap24 = {'S': '海湾弧线在她肩后弯成一个圆，侧脸被落日镀上金边。她后来在背面写：「这张先放在他那，等我来取。」',
         'A': '从高处拍下去，她的侧脸和窗外的海湾各占一半。她轻声说：「今天先不给你发原图，让我多看两眼。」',
         'B': '轮架斜斜地切过一角天空，夕阳把她的睫毛照得透明。她笑着说：「糊一点也像梦，先替我留着。」'}
for i, t in enumerate([
    '她愣了几秒，眼圈忽然有点红，又笑着摇摇头：“你怎么比我会说话……那就说好了，放在你那，不许弄丢。”',
    '“存两份，一份都不许删！”她伸出小指跟你勾了一下，夕阳正好落在你们交叠的手背上。',
    '“小气鬼！”她笑着捶了你一下肩膀，又忍不住把脑袋转向窗外，继续看那轮快掉进海里的太阳。',
]):
    put(f'r_d2_core_{i}', MIO, t, 'r_d2_down', ride={'descend': True, 'view': 'cabin_side', 'speedSec': 55},
        photo={'n': 24, 'title': '离天空最近的快门', 'caption': cap24['B'], 'byMg': 'mg1_ferris', 'captions': cap24}, **D2)
put('r_d2_down', MIO, '座舱开始往下落，速度不快，像一片羽毛被风托着。她把额头抵在玻璃窗上，看着广场的灯光一盏盏亮起来，半天没说话。',
    next='r_d2_land', ride={'descend': True, 'view': 'cabin_side', 'speedSec': 55}, **D2)
put('r_d2_land', '登乘台 · 下舱', '座舱稳稳停回黄线旁，工作人员拉开门，晚风裹着广场上烤玉米的香气扑进来。她踏下木板台阶时腿还有点软，回头冲你笑。',
    next='d2_after', nextLabel='走下登乘台 ▸', grade='night', spot='ferris', **D2)

put('d2_after', '摩天轮广场 · 暮色初合', '广场四周的灯全亮了，轮盘上的彩灯一圈圈追着转。澪从售票亭撕下一张作废的往返票根，吹了吹上面的灰，小心翼翼地夹进手机壳后面。',
    next='d2_night', spot='ferris', grade='night', giveItem='摩天轮往返票根', **D2)
put('d2_night', '夜里 21:40 · 她的消息', '晚上洗完澡，手机轻轻震了一下。澪发来一张黑漆漆的海面照片，只看得见远处灯塔一闪一闪。文字只有一句：“今天谢谢你。明天……我有件事，想当面告诉你。”',
    next='t3_in', night=True, spot='night', grade='night', **D2)

# =========================================================================
# DAY 3 · C3「带着夏天出发」（信封悬念线）
# =========================================================================
put('t3_in', '旧书店 汐见书房 · 13:40', '午后的旧书店有一股晒过的纸味。风铃在门后响了一声，澪抱着一个牛皮纸包，从书架后面探出头来——今天她换了一身利落的裤装，笑得比平常响。',
    next='t3_cover', stage='books', grade='afternoon', beat={'time': 'DAY 03 / 13:40', 'place': '旧书店 汐见书房'},
    chapter='第三次约会 · 带着夏天出发', unlockPast=[7], **D3)
put('t3_cover', MIO, '她把牛皮纸包拆开，里面是一册空空的相册，封面只印了一个数字：30。翻内页塑料膜的时候，她手指快了一下，扯皱了一角；包里的手机忽然震了一声，她没去拿。',
    next='t3_cover_q', stage='books', **D3)
Q('t3_cover_q', MIO, '她从书架上抽出两本样册给你看：一本烫金字写着「永远」，一本素白封面、什么字都没有。她偏头问你：“你说，相册是先把名字写上好，还是留着以后填好？”', [
    ('“留着以后填吧。空着的地方，才装得下还没发生的事。”', 4, 't3_cover_q_r0'),
    ('“写‘永远’挺好的，看着有底气。”', 2, 't3_cover_q_r1'),
    ('“哪本打折买哪本。”', 0, 't3_cover_q_r2'),
], stage='books', **D3)
put('t3_cover_q_r0', MIO, '她的手在素白封面上摩挲了一下，轻声说：“空着的地方装还没发生的事……好，那就这本。”她把素白那本抱进了怀里。', 't3_a', stage='books', **D3)
put('t3_cover_q_r1', MIO, '“也是，写都写了，还能自己往下掉页不成？”她笑笑，可眼睛还是落在那本素白封面上。', 't3_a', stage='books', **D3)
put('t3_cover_q_r2', MIO, '“喂，很煞风景欸！”她假装生气地用书脊敲了敲你的胳膊，最后却还是拿了素白那本。', 't3_a', stage='books', **D3)
clone('t3_a', next='test3', stage='books', **D3)
nodes['t3_a']['text'] = '“那就买这本！”她把选好的相册拍在柜台上，抬头时眼睛弯起来，声音却比刚才轻了一点，“老板说这本空相册只能放三十张。”'

Q('test3', '第三幕 · 旧书店', '老板说这本空相册只能放三十张。要是第三十一张特别好看怎么办？', [
    ('把封底的纸袋翻出来，偷偷塞进两人的合照。', 4, 'test3_1'),
    ('“我给你再买一本。”', 2, 'test3_0'),
    ('“到时候挑掉一张就好。”', 0, 'test3_2'),
], stage='books', **D3)
for k, p in [
    ('test3_0', ('只能放三十张', '她真的在封底又画了一本相册，封面上写了个歪歪扭扭的「31」。')),
    ('test3_1', ('只能放三十张', '封底的纸袋鼓了一小块。她按了按，当没看见，耳朵却红了。')),
    ('test3_2', ('只能放三十张', '她把新相册抱进怀里，抱得比刚才更紧了点。')),
]:
    clone(k, next='t3_out', stage='books', photo={'n': 25, 'title': p[0], 'caption': p[1]}, **D3)
clone('t3_out', next='t4_in', stage=None, spot='books', grade='afternoon', **D3)
nodes['t3_out']['text'] = '出门时门后的风铃又响了一次。她把新相册换到背光的那只手，另一只手按了按斜挎包的侧袋，才快步跟上你：“下一站去个黑一点的地方吧。”'

# 3B 电影院
clone('t4_in', next='t4_a', stage='cinema', grade='afternoon', unlockPast=[16],
      beat={'time': 'DAY 03 / 15:20', 'place': '潮见电影院'},
      chapter='第三次约会 · 字幕与阵雨', **D3)
clone('t4_a', next='test4', stage='cinema', **D3)
Q('test4', '第三幕 · 电影院', '散场灯亮了，澪还在盯着字幕。“等一下，我表姐参与了这部片子的录音！”', [
    ('坐回去，和她一人盯半边银幕。', 4, 'test4_1'),
    ('“她还参与过哪些电影？”', 2, 'test4_2'),
    ('“我先出去找个吃饭的地方。”', 0, 'test4_0'),
], stage='cinema', **D3)
for k, p in [
    ('test4_0', ('字幕里的名字', '字幕滚完，影厅里只剩她一个人，还坐在座位上没动。')),
    ('test4_1', ('字幕里的名字', '两颗脑袋凑在银幕的光里，她指着字幕回头冲你笑，像个刚拆到礼物的小孩。')),
    ('test4_2', ('字幕里的名字', '她掏出手机，在备忘录里认认真真记下了第一个名字。')),
]:
    clone(k, next='t4_lobby_q', stage='cinema', photo={'n': 26, 'title': p[0], 'caption': p[1]}, **D3)

Q('t4_lobby_q', MIO, '字幕滚完了，放映厅的灯把座椅照得发暖。澪却多坐了五秒才站起来：“这个厅的椅子好像从来没这么软过……以后要是去很远的地方，不知道还有没有这么软的椅子。”', [
    ('“到时候我给你寄一把软椅子的照片，或者回来坐。”', 4, 't4_lob_q_r0'),
    ('“说明这家店椅子买得好，跟我们一样有眼光。”', 2, 't4_lob_q_r1'),
    ('“走啦，后面还有人要进场呢。”', 0, 't4_lob_q_r2'),
], stage='cinema', **D3)
put('t4_lob_q_r0', MIO, '“回来坐……”她重复了一遍这三个字，终于从座位上站起来，把两个人并排放好的外套抱在一起，“嗯，回来坐。”', 't4_out', stage='cinema', **D3)
put('t4_lob_q_r1', MIO, '她失笑：“你怎么跟我妈一样，夸东西只会夸质量好。”嘴上这么说，起身时却拍了拍椅背，像在道别。', 't4_out', stage='cinema', **D3)
put('t4_lob_q_r2', MIO, '她被你逗笑了，拎起包往外走：“急什么，下一场的人还在检票呢……不过也是，该走啦。”', 't4_out', stage='cinema', **D3)

put('t4_out', '影厅门外 · 突雨', '自动门一开，外面的光像一盆温水泼过来——紧跟着豆大的雨点噼里啪啦砸下来，刚才那场阵雨把整条主街的地面都浇成了深灰色。',
    next='tr_market', spot='cinema', grade='rain', beat={'time': 'DAY 03 / 16:40', 'place': '潮见电影院 · 门口'}, **D3)

put('tr_market', '同行 · 共伞跑向海风商店', '雨来得又急又密。旁边卖伞的小店早关了门，澪把帆布包顶在头上，犹豫了一秒就冲进了雨里，跑了两步又回头冲你喊：“别愣着，跟我跑到街对面商店躲雨！”',
    'market_in', spot='market', grade='rain', nextLabel='跟她一起跑进雨里 ▸',
    travel={'from': [13.76, 12.6], 'to': [13.97, 9.76],
            'waypoints': [[13.86, 11.4]],
            'goalLabel': '海风商店 · 躲雨',
            'lines': ['雨水顺着刘海往下滴，澪一边跑一边笑，喊你快跑几步！'],
            'ambient': ['前面挂蓝白招牌的就是海风商店，冲过去就到了！'],
            'arriveLine': '「呼呼……到门口了，差点淋成落汤鸡吧！」'},
    travelNext='market_in', rainUmbrella=True, **D3)

put('market_in', '海风商店 · 屋檐下', '推开玻璃门，门楣上的铜铃叮铃一响。店里暖气管散发着烘干雨水的味道，货架上摆着毛巾、纸巾、雨伞和一排排纪念徽章。澪拧了拧袖口的水，接过店员递来的干毛巾。',
    next='market_q', stage='market', grade='rain', beat={'time': 'DAY 03 / 16:48', 'place': '海风商店'},
    unlockPast=[3, 8], **D3)
Q('market_q', MIO, '店员借给你们一把大黑伞。门口伞沿挂着水帘，她把伞往你那边推了推，自己大半个肩膀露在外面：“你平时下雨出门，会特地跑回来送伞吗？还是宁愿让人淋着点清醒一下？”', [
    ('“会回来送。被人等着和被人送伞，都是让人安心的事。”', 4, 'market_q_r0'),
    ('“看雨大不大，雨小就陪你在屋檐下等一会儿。”', 2, 'market_q_r1'),
    ('“送什么伞，跑两步就到了。”', 0, 'market_q_r2'),
], stage='market', **D3)
put('market_q_r0', MIO, '她握着伞柄的手紧了紧，把伞往你这边又挪了一点：“那你记住了……以后换我去给你送伞，多远都送。”', 'market_pol', stage='market', **D3)
put('market_q_r1', MIO, '“在屋檐下等雨停也不赖，”她把毛巾搭在头上擦头发，“只要旁边那个人不催就行。”', 'market_pol', stage='market', **D3)
put('market_q_r2', MIO, '“你看我现在，跑两步的后果就是头发全贴在脸上了吧？”她指了指自己湿淋淋的刘海，委屈巴巴地瞪你。', 'market_pol', stage='market', **D3)
put('market_pol', '拍立得 ·《雨把伞吹歪了》', '你们并肩挤在那把大伞底下往隔壁食堂走。一阵风把伞吹歪，她惊叫一声拽住伞骨，你赶紧伸手帮她扶住——店门口躲雨的阿姨笑着替你们按下了拍立得。',
    next='t5_in', spot='diner', grade='rain',
    polaroid={'title': '雨把伞吹歪了', 'caption': '一把黑伞往一边倒，两颗湿漉漉的脑袋挤在伞骨底下。照片角落里，一只帮她扶伞的手伸得稳稳的。'}, **D3)

# 3D 雨天餐厅坦白（信封修复核心）
put('t5_in', '食堂 みなと · 16:50', '食堂里炖着萝卜汤，玻璃上全是水汽。澪挑了个靠窗的位子坐下，把湿漉漉的伞靠在最远那侧，背包放在膝盖上抱了一会儿才放下来。',
    next='t5_a', stage='diner', grade='rain', beat={'time': 'DAY 03 / 16:50', 'place': '雨天餐厅 食堂 みなと'}, **D3)
put('t5_a', MIO, '她翻包找纸巾，指尖碰到最里面一个硬硬的边角。摸出来的是一封厚厚的牛皮纸信封——边角被手指捏得发软，右上角盖着外地的邮戳。',
    next='t5_b', stage='diner', **D3)
put('t5_b', MIO, '“早上就到了。我在家门口的鞋柜前站了十分钟，最后还是没敢拆……”她把信封轻轻放在桌上，又用手掌盖住，“你说，要是拆开一看，上面写的是‘不录取’呢？”',
    next='test5', stage='diner', **D3)
Q('test5', MIO, '“从早上出门到现在，它一直在包里。”她盯着那个信封角，声音轻得只有你们两个人听得见，“我怕它说我不行。更怕……万一我考得上，九月份就要去很远的地方了。”', [
    ('“最让你害怕的，是没考上，还是去了之后发现自己很普通？”', 5, 'test5_0'),
    ('“信封先放在这，我陪你坐到你敢拆为止。”', 2, 'test5_1'),
    ('“先吃饭吧，信又不会长腿跑了。”', 0, 'test5_2'),
], scored=True, critical=True, stage='diner', grade='rain', **D3)
put('test5_0', MIO, '“都有……”她深吸了一口气，眼圈红了，却笑了一下，“怕去了才发现自己很普通，也怕走了以后，小镇把我忘了，把你……”后半句她没说完。', 't5_out', stage='diner',
    photo={'n': 27, 'title': '雨停在窗外', 'caption': '没拆的信封被她抚平了三次，最后压在热茶杯旁边，邮戳上的日期是今天早上。'}, **D3)
put('test5_1', MIO, '她把信封往你手边推了一点：“那你别走。再等我把这碗热汤喝完……我就拆。”热茶杯壁上的水汽一滴滴滑下去。', 't5_out', stage='diner',
    photo={'n': 27, 'title': '雨停在窗外', 'caption': '信封靠着热茶杯，她的手一直搭在桌沿没缩回去。背面写着：「有人陪着，信封好像没那么重了。」'}, **D3)
put('test5_2', MIO, '“嗯，先吃饭。”她把信封翻了个面，邮戳朝下扣在桌上，拿起筷子时手还是有点抖，“吃饱了才有力气拆。”', 't5_out', stage='diner',
    photo={'n': 27, 'title': '雨停在窗外', 'caption': '雨声替她把剩下的话说完了。信封翻扣在桌角，汤端上来的时候还冒着热气。'}, **D3)
put('t5_out', '食堂 みなと · 17:50', '雨在不知不觉里停了。她把信封重新收回包里，拉链按到底，像给什么东西上好了发条：“走，去看点不会说话的。看到蓝的东西，心能静下来一点。”',
    next='t6_in', spot='diner', stage=None, grade='rain', **D3)

# 3E 水族馆
clone('t6_in', next='t6_a', stage='aqua', grade='dusk', unlockPast=[20],
      beat={'time': 'DAY 03 / 18:20', 'place': '潮见水族馆'}, **D3)
clone('t6_a', next='test6', stage='aqua', **D3)
nodes['t6_a']['echo'] = {'when': {'gift': '手绘兔子卡片'}, 'text': '她从相机包里翻出你送的手绘兔子卡片，轻轻贴在玻璃边上：“让它也看看水母。要是以后我不在，你也替它们看看。”'}
Q('test6', '第六幕 · 水族馆', '水母缸的灯暗下来，一群透明的小伞一开一合往上飘。澪在水母缸前收起相机：“今天我想试试，不拍照能不能记住一种蓝。”', [
    ('把手机收起来，陪她看完一整轮灯光。', 4, 'test6_2'),
    ('“像车站最后一班电车开走以后的天。”', 2, 'test6_0'),
    ('“要不我帮你拍一张留底？”', 0, 'test6_1'),
], stage='aqua', **D3)
for k, p in [
    ('test6_0', ('不按快门的蓝', '她没拍水母，把镜头转过来，拍下你仰头看缸的样子。')),
    ('test6_1', ('不按快门的蓝', '快门今天请假。水母替它值班。')),
    ('test6_2', ('不按快门的蓝', '一整轮灯光暗下去又亮起来，两个人的影子并排映在玻璃上。')),
]:
    clone(k, next='t6_out', stage='aqua', photo={'n': 28, 'title': p[0], 'caption': p[1]}, **D3)
nodes['test6_1']['text'] = '“今天先放过快门吧，它都加班一个夏天啦。”她顿了顿，指尖贴在玻璃上，“而且有些东西，拍下来了反而会怕忘。”'

Q('t6_out', '潮见水族馆 · 出口', '出口纪念品柜的印章在她手背上压出一只蓝色小水母。她盯着手背那团蓝看了一会儿，忽然问：“你出门的时候，喜欢买纪念品带回家吗？还是只带照片？”', [
    ('“带小东西。照片存在手机里，小东西能摸得到。”', 4, 't6_out_r0'),
    ('“只带照片，家小放不下太多东西。”', 2, 't6_out_r1'),
    ('“什么也不带，记得住就记得住。”', 0, 't6_out_r2'),
], spot='aqua', stage=None, grade='dusk', beat={'time': 'DAY 03 / 18:50', 'place': '潮见水族馆 · 出口'}, **D3)
put('t6_out_r0', MIO, '“摸得到的东西好啊，”她翻过手背又看了看那只小水母印章，“要是哪天手洗了，印章没了，至少包上挂的什么还能碰一下。”', 'tr_sea', **D3)
put('t6_out_r1', MIO, '“也对，你相册那么满，家里再放一堆小摆件真要没地方落脚了。”她笑了笑，把印章旁边的水母贴纸收进了口袋。', 'tr_sea', **D3)
put('t6_out_r2', MIO, '“那你记性可真好。我不行，我老怕忘，所以才一直拍照。”她低头按了按手背的蓝印章。', 'tr_sea', **D3)

# 3F 防波堤拆信
put('tr_sea', '同行 · 从水族馆到防波堤', '出馆以后天已经擦黑，路灯沿着滨海路一直排到防波堤的尽头。澪把背包斜跨在身前，手一直搭在包带上——那只信封就在包里。',
    't7_in', spot='sea', grade='dusk', nextLabel='陪她走向防波堤 ▸',
    travel={'from': [31.6, 9.24], 'to': [17.0, 4.35],
            'waypoints': [[28.8, 8.4], [20.58, 8.45]],
            'goalLabel': '防波堤 · 拆信的地方',
            'lines': ['澪今晚走路比白天慢了一点，像是在给自己攒勇气。'],
            'ambient': ['你听，海浪的声音比早上大了一点。潮要涨上来了。'],
            'arriveLine': '「到了……风好大。我们就在这儿停一下吧。」'},
    travelNext='t7_in', **D3)

put('t7_in', '汐见町防波堤 · 19:20', '海边的风比街上大了一截。防波堤的灯刚亮，海面是深灰蓝色的，浪一下一下拍在脚下。澪站在灯下，慢慢拉开了一直抱在胸前的背包拉链。',
    next='t7_a', spot='sea', grade='dusk', beat={'time': 'DAY 03 / 19:20', 'place': '防波堤'}, **D3)
clone('t7_a', next='test7', spot='sea', grade='dusk', **D3)
Q('test7', '第七幕 · 防波堤', '“我考上啦！”她把录取信高高举起，跑出几步又折回来，胸口剧烈地起伏着。“下个月九月三号出发，坐第一排。你刚才怎么没说话？”', [
    ('“我舍不得你走，也真替你开心。”', 4, 'test7_0'),
    ('“第一堂课是什么时候？路上要坐几小时车？”', 2, 'test7_2'),
    ('“没什么，海风太大了。”', 0, 'test7_1'),
], spot='sea', grade='dusk', **D3)
for k, p in [
    ('test7_0', ('录取信与海风', '她把录取信举高，风把信纸吹得哗哗响，她笑得比浪还大声。')),
    ('test7_1', ('录取信与海风', '她把信抱在怀里，替你挡住了迎面吹来的风。')),
    ('test7_2', ('录取信与海风', '她掰着手指数日子，好像已经坐进了九月第一排的教室。')),
]:
    clone(k, next='t7_echo_node', spot='sea', grade='dusk', photo={'n': 29, 'title': p[0], 'caption': p[1]}, **D3)
nodes['test7_1']['text'] = '“是挺大的，风把你眼睛都吹红啦。”她把信折起来护在怀里，脚步却没有往出口挪。'

put('t7_echo_node', MIO, '她把录取信贴在胸口，迎着海风大声喊了一句什么，被风声吹散了。跑回来拉住你的袖子时，她笑得眼睛亮晶晶的：“太好了……这个信封纸，我要留下来！”',
    next='t7_out', spot='sea', grade='dusk',
    echoes=[
        {'when': {'item': '盐味仙贝'}, 'text': '她从兜里摸出白天港口阿叔送的那包盐味仙贝，拆开倒给你一把：“开心的事就得配咸咸脆脆的东西，我今天一直没舍得吃！”'},
    ], **D3)
put('t7_out', '通往夏日祭的坡道 · 19:50', '防波堤的灯在身后拉出两条长影子。坡道尽头传来太鼓声和烟火摊的吆喝，澪把录取信贴身收好，一把抓住你的袖口：“快走快走，夏日祭要开始了！”',
    next='tr_fest', spot='sea', grade='fest', **D3)

# 3G 夏日祭与第 30 张
put('tr_fest', '同行 · 跑向夏日祭', '坡道两旁的灯笼一路烧到山顶，苹果糖的甜味混着章鱼烧的酱香扑面而来。澪背着小包拉着你钻过木牌坊，水盆摊的水球在灯下闪得五颜六色。',
    'mg_fest', spot='fest', grade='fest', nextLabel='陪她走进祭典摊位 ▸',
    travel={'from': [17.0, 4.35], 'to': [19.65, 7.02],
            'waypoints': [[18.2, 5.6]],
            'goalLabel': '夏日祭 · 捞水球摊位',
            'lines': ['「先别急着去三脚架那儿，我看到捞水球了！小时候我一次能捞三个！」'],
            'arriveLine': '「就这个水盆！老板，给我们两个纸网～」'},
    travelNext='mg_fest', **D3)

put('mg_fest', '夏日祭 · 水球摊前', '老板把一兜纸网放在木盆边，笑呵呵地说捞上来多少都能换小奖品。澪卷起袖子，把纸网柄捏得紧紧的：“说好了，你捞到的算你的，一会儿去换纪念品！”',
    next='t8_prize', spot='fest', grade='fest', nextLabel='拿起纸网 · 开始捞水球 ▸',
    mg={'kind': 'mg4', 'id': 'mg4_fest', 'next': 't8_prize'}, **D3)
put('t8_prize', MIO, '摊位老板把换好的小奖品装进透明袋子递给你们。澪举着她那只宝贝得不得了，翻来覆去看了两遍，小心翼翼地挂在自己相机包的拉链环上。',
    next='t8_in', spot='fest', grade='fest',
    polaroid={'title': '灯笼底下的奖品', 'caption': '小木盆的水面映着一串红灯笼，刚捞上来的战利品躺在透明袋子里，被她举在镜头正中间。'}, **D3)

clone('t8_in', next='t8_a', spot='fest', grade='fest', beat={'time': 'DAY 03 / 20:10', 'place': '夏日祭'}, **D3)
nodes['t8_in']['text'] = '“到了，就是这片灯架！”澪把相机架在支好的三脚架上，红灯笼的光把她新相册的封皮照得发亮。她低头调参数的时候，手已经不再抖了。'
clone('t8_a', next='test8', spot='fest', grade='fest', **D3)
nodes['t8_a']['text'] = '“说好了啊，这是第三十张。”她解开相册最后一页的塑料膜，又拍了拍旁边空着的位置。远处传来第一声闷响，一朵烟花在夜空中散开，人群齐刷刷仰起了头。'

Q('test8', '第八幕 · 夏日祭', '第一朵烟花升起。澪按下十秒倒计时跑回来：“第三十张！这回你可不许只露半截袖子。”', [
    ('站到她身边。“明年夏天，还一起拍吗？”', 4, 'test8_1'),
    ('站到她旁边，朝镜头比个兔耳朵。', 2, 'test8_0'),
    ('替她扶稳三脚架，留在镜头外。', 0, 'test8_2'),
], spot='fest', grade='fest', **D3)
for k, p in [
    ('test8_0', ('第三十张 · 两个人', '倒计时“滴”的一声，两只兔耳朵同时竖了起来。')),
    ('test8_1', ('第三十张 · 两个人', '快门抢在她笑出声之前落下。这一次，两个人都没有只露半截袖子。')),
    ('test8_2', ('第三十张 · 镜头外', '十秒到了，她按下快门才回头找你。最后一页上，只有她一个人。')),
]:
    n = clone(k, next='t8_out', spot='fest', grade='fest', photo={'n': 30, 'title': p[0], 'caption': p[1]}, **D3)
    if k != 'test8_2':
        n['echo'] = {'when': {'gift': '折纸相机'}, 'text': '她忽然举起你折的那台纸相机，对准你“咔嚓”了一声：“第三十张，先拿它试拍！”'}
        n['echo2'] = {'when': {'item': '兔子水引'}, 'text': '她又解下包上刚换的兔子水引，系在三脚架腿上：“让它也入个镜，保佑我们下次还一起来！”'}

put('t8_out', '夏日祭 · 散场', '烟花还在一朵接一朵地开。她把相机收进包里，拉链拉到一半忽然停住：“喂，你说——要是第三十一张真的特别好看，这本相册会不会自己变厚一点？”',
    next='tr_nferris', spot='fest', grade='fest', **D3)
nodes['t8_out']['text'] = '烟花一朵接一朵落进海里。她把相机收进包里，忽然拉着你往坡下跑：“跟我去个地方！刚才买票的时候我发现……夜里的摩天轮，灯全亮起来了。”'

# 3H 终章：夜乘摩天轮
put('tr_nferris', '同行 · 夜路去西半岛', '祭典的余温还在巷子里发烫。你们沿着亮着暖灯的小路往西走，远远就望见摩天轮亮起一圈又一圈的暖金色灯珠，像挂在夜空里的一串星星。',
    'r_n_plaza', spot='ferris', grade='fest', nextLabel='陪她去看夜景摩天轮 ▸',
    travel={'from': [19.65, 7.02], 'to': [1.8, 15.52],
            'waypoints': [[14.04, 10.4], [8.46, 10.18], [3.12, 15.46]],
            'goalLabel': '汐见湾摩天轮 · 夜乘登乘台',
            'lines': ['「跑慢点，烟花落完之前还能看见最亮的那几朵！」'],
            'ambient': ['夜里的海风吹着好舒服。你知道吗，晚上从上面看灯海，跟下午完全不是一座城。'],
            'arriveLine': '「到了！售票亭居然还没关，运气太好了！」'},
    travelNext='r_n_plaza', **D3)

put('r_n_plaza', '摩天轮广场 · 夜', '广场四周的街灯与轮体灯带一起亮着，远处海面偶尔被一小朵残烟花照亮一下。候梯的人不多，你们几乎不用排队。澪把下午那张拍立得又掏出来看了看。',
    next='r_n_start', spot='ferris', grade='night', beat={'time': 'DAY 03 / 21:00', 'place': '汐见湾摩天轮 · 夜乘'}, **D3)
put('r_n_start', MIO, '夜舱里的暖黄小灯亮起来了。座舱门合上，脚下的广场灯火缓缓往下沉，她伸手接住玻璃上映出的灯光，轻声说：“这是今晚最后一次升高了。”',
    next='r_n_talk', ride={'start': True, 'night': True, 'view': 'cabin_face', 'speedSec': 60}, **D3)

Q('r_n_talk', MIO, '海面在窗外铺开成一整块深蓝色的绸。她忽然转过头：“要是以后我在外地、你在小镇，我们怎么拍照给对方看？不许说‘随便拍拍就行’。”', [
    ('“每周互发一张‘不讲究构图的废片’，只拍今天最想让你看到的那一秒。”', 0, 'r_n_talk_a'),
    ('“看到好看的云就拍下来发你，不管你在上课还是在吃饭。”', 0, 'r_n_talk_b'),
    ('“寄胶片过去，攒够一卷一起洗出来寄回去。”', 0, 'r_n_talk_c'),
], scored=False, ride={'night': True, 'view': 'cabin_view', 'speedSec': 60}, **D3)
put('r_n_talk_a', MIO, '“废片才真实啊……”她点点头，眼睛弯起来，“那我连拍糊了的双下巴也不删，全都发给你看。”', 'r_n_apex', ride={'night': True, 'view': 'cabin_view', 'speedSec': 60}, setFlag={'contactWay': 'waste'}, **D3)
put('r_n_talk_b', MIO, '“好！那我这边天一亮，就先把好看的云拍给你，让你那边先天亮一步。”', 'r_n_apex', ride={'night': True, 'view': 'cabin_view', 'speedSec': 60}, setFlag={'contactWay': 'cloud'}, **D3)
put('r_n_talk_c', MIO, '“这个像寄情书一样，还得去邮局盖章。”她认真地想了一下，“我喜欢！等胶片寄到的那几天都可以期待。”', 'r_n_apex', ride={'night': True, 'view': 'cabin_view', 'speedSec': 60}, setFlag={'contactWay': 'film'}, **D3)

put('r_n_apex', MIO, '座舱慢慢减速，稳稳停在离星星最近的位置。整片海湾的渔火、站前通的车灯、远处夏日祭没散完的灯海，全都在脚下安安静静地亮着。她握住你的手，没有按快门。',
    next='r_n_promise', ride={'top': True, 'night': True, 'view': 'cabin_view', 'speedSec': 60}, **D3)
nodes['r_n_apex']['echoes'] = [
    {'when': {'item': '摩天轮往返票根'}, 'text': '她掏出手机壳后面那张下午夹进去的票根，借着舱灯看见背面你随手画的小太阳：“原来你那时候就留了记号……这次票根不换地方了，就放我钱包里。”'},
    {'when': {'gift': '手绘兔子卡片'}, 'text': '她从相机包最里层抽出那张边角已经有点卷的兔子卡片：“卡片我都带了一个夏天了。你说，它算不算我的护身符？”'},
]
Q('r_n_promise', MIO, '“九月三号我去车站坐车，不用你送——不，还是你来送吧。”她自己推翻了自己，笑着吸了吸鼻子，“到了那边，我把新拍的第一张照片寄回来，贴在相册第一页还是最后一页？”', [
    ('“贴第一页。那是下一本相册的第一张。”', 0, 'r_n_prom_a'),
    ('“先别贴，留着当书签，夹在去年的夏天中间。”', 0, 'r_n_prom_b'),
], scored=False, ride={'descend': True, 'night': True, 'view': 'cabin_side', 'speedSec': 60}, **D3)
put('r_n_prom_a', MIO, '“下一本相册的第一张……”她重复了一遍，终于真心实意地笑开了，“好啊！那本相册的题目我都想好了，你猜叫不叫《第二个夏天》？”', 'r_n_land', ride={'descend': True, 'night': True, 'view': 'cabin_side', 'speedSec': 60}, setFlag={'promiseWay': 'first'}, **D3)
put('r_n_prom_b', MIO, '她愣了一下，把头轻轻靠过来一点：“夹在去年的夏天中间……那今年这一页，就算我送给它的夹层了。”', 'r_n_land', ride={'descend': True, 'night': True, 'view': 'cabin_side', 'speedSec': 60}, setFlag={'promiseWay': 'bookmark'}, **D3)
put('r_n_land', '夜舱 · 回到地面', '座舱顺着灯海慢慢降回地面，暖金色的光流退到脚下。门打开时，远处祭典方向正好升起最后一朵烟花，在夜空里停了一秒才散开。',
    next='finish', nextLabel='一起走完这个夏天 ▸', grade='night', night=True, spot='ferris', **D3)

put('finish', '片尾', '夏末', None, night=True, spot='cafe', **D3)

# =========================================================================
# 非计分 flag 与均匀双拍反应
# =========================================================================
nodes['ferris_drink']['choices'][0]['flag'] = {'drink': 'tea'}
nodes['ferris_drink']['choices'][1]['flag'] = {'drink': 'soda'}
nodes['d1_pick']['choices'][0]['flag'] = {'firstBuy': 'corner'}
nodes['d1_pick']['choices'][1]['flag'] = {'firstBuy': 'bread'}
nodes['d1_pick']['choices'][2]['flag'] = {'firstBuy': 'mio'}

SECOND_BEATS = {
    'hello': ['她停下绕圈的脚步，认认真真看了看你的位置，点了点头。', '她配合着往后退了一步，肩膀轻轻抖着憋笑。', '她冲你点点头当道谢，又重新举起了相机。'],
    'glass_q': ['快门「咔嚓」响了一声，玻璃上的倒影和窗外的她都笑了。', '她把视线落在那第二把椅子上，手指轻轻碰了碰相机背带。'],
    'shadow_q': ['两只兔影在白墙上碰到一起，她屏住了呼吸不敢动。', '她笑得肩膀直抖，手里的相机差点没拿稳。'],
    'shopB_q': ['她把话记在手机备忘录里，敲屏幕的手指轻快得像在弹琴。', '她把这条暗号又念了一遍，好像在背一句新口诀。', '她耸耸肩把纸袋抱紧了一点，还是把最大的半块留给了你。'],
    'station_q': ['电车正好出站，带起一阵风，把她的裙摆和头发一起吹起来。', '她低头踢了踢站前的小石子，嘴角慢慢浮起一点笑意。', '检票口的绿灯亮了一下，她拉着你往栏杆边挪了挪让开路。'],
    'harbour_q': ['远处一艘船拉响了汽笛，低低的声音在水面上滚过去。', '她把相机背带缠在手腕上，一圈，又一圈。', '海鸥从头顶掠过去，她抬头看了一眼，没再追问。'],
    'cafe_seat': ['她把这一幕存进预览，嘴角偷偷翘了起来。', '两只杯子又轻轻碰了一下，冰块叮当作响。'],
    'cafe_sound': ['她认真地往窗外看了一眼，像在听很远处的树声。', '她学着遥控器「滴」了一声，自己先笑场了。'],
    'cake_plate': ['她赶紧抽了张纸巾按嘴角，粉耳朵露在发夹上。', '叉子切下去，奶油里的草莓果然露了出来。'],
    'cake_photo': ['镜头里两只「兔耳朵」一左一右，稳稳地立着。', '她把最后一口草莓留给了你，勺子递得很自然。'],
    'wh3_q': ['她把剩下的半瓶汽水瓶盖拧紧，小幅度晃了晃，听气泡的声音。', '木台后面阿叔喊了一嗓子号子，她笑着朝那边挥了挥手。', '她拿胳膊肘轻轻撞了你一下，力道轻得像在撒娇。'],
    'light_q': ['灯塔顶上的航标灯转过来，一束暖光从她背后扫过。', '风把窗边的海图纸吹得哗啦响了一声，她伸手按住。', '她白了你一眼，眼角却是笑着的。'],
    'ferris_q': ['登乘台的铜铃轻轻响了一声，广播报出下一班的座位号。', '她仰头又看了一眼头顶越转越近的座舱，深吸了一口气。', '她把票根塞进兜里，拉起你的袖子往黄线口走。'],
    'r_d2_up': ['玻璃上两道影子挨在一起，随轮盘轻轻晃了一下。', '她在玻璃雾气上画的小圆点，慢慢又消失了。', '她扭头看向窗外的晚霞，嘴角压不住地笑。'],
    'r_d2_core': ['海风吹动窗边的发丝，舱内安静得只剩轮轴的轻响。', '她把相机包抱在怀里，像替你把这份夏天也抱住了。', '座舱里的暖灯亮了一点，她的侧脸重新映回玻璃上。'],
    't3_cover_q': ['书店顶灯照在那本素白封面上，颜色温柔得很。', '她把两本样册并排放好，手还是搭在那本素白上。', '她笑着瞪了你一眼，把书脊上的灰吹掉了。'],
    'test3': ['文具店买的雾蓝相角贴，被她顺手贴在了新相册内页。', '她把相册合拢，轻轻拍了拍封底那个鼓鼓的纸袋。', '风从门缝钻进来，吹得相册第一页的塑料膜哗啦响。'],
    'test4': ['保洁阿姨推着小车进来时，她才慢慢站起来。', '她掏出手机把那一帧字幕拍下来，存进「表姐」的相册里。', '她在片单末尾画了一颗小星星，备注「下次一起看」。'],
    't4_lobby_q': ['她把外套抱在怀里，指腹在椅背上轻轻摩挲了一下。', '椅子发出一声轻微的弹簧响，像是替它应了声。', '走廊的灯比厅里亮，她眯着眼适应了一下。'],
    'market_q': ['门外雨声还在响，货架上的暖光灯管轻轻嗡鸣。', '她把干毛巾分了一半搭在你的肩膀上。', '店员小哥又递来一包纸巾，憋着笑没敢说话。'],
    'test5': ['窗外的雨打在玻璃上，一颗水珠滑到了窗框边。', '她把热茶杯往你手边挪了挪，指尖慢慢暖回来。', '汤碗里的热气升上来，模糊了她低垂的眉眼。'],
    'test6': ['缸里的蓝光把你们的影子都染成了浅浅的海色。', '她把相机肩带绕在手上，安安静静看了一会。', '远处一个孩子指着水母小声惊叹，她弯了弯嘴角。'],
    't6_out': ['出口的灯把印章的蓝照得更亮了些。', '她在纪念品柜前停了一秒，还是只买了张明信片。', '玻璃门开合间，海风一下子涌了进来。'],
    'test7': ['浪头打在堤脚上，溅起一小片碎白沫。', '她掰着手指算九月的日子，掰到第三根就笑了。', '她把信折好塞进最里层口袋，用力按了两下。'],
    'test8': ['夜空里第二朵烟花紧跟着升起来，照亮她半边的侧脸。', '她笑着学你比了个更大的兔耳朵，连自己也拍进去了。', '快门落下时，她的目光越过取景框看了你一眼。'],
    'd1_pick': ['婆婆在门口听见，笑着探出头喊了一声「慢点走」。', '她把便签折回原样塞回兜里，拍了拍帆布包。', '她跟柜台后的人挥了挥手，熟稔得像回自己家。'],
    'shopH_pick': ['婆婆在旁边听着，顺手多送了一卷同色的纸胶带。', '她把两包贴纸叠在一起，对着光看了看颜色。'],
    'ferris_drink': ['纸杯外壁冒着细小的水珠，她用掌心捂着暖手。', '汽水瓶碰在一起，清脆的一声响混进广场的广播里。'],
    'r_n_talk': ['远处的渔火轻轻晃了一下，像在水面上眨眼睛。', '她掏出手机把这句话打在备忘录里，存进了置顶。', '轮盘缓缓转动，把舱外的一片灯光推到了窗边。'],
    'r_n_promise': ['烟花的光映在玻璃上，一闪一闪地落在她肩头。', '她把额头贴在微凉的玻璃上，轻轻笑了。'],
}

def out_edges_pre(k):
    n = nodes[k]
    if k == 'finish': return []
    if n.get('choices'): return [c['next'] for c in n['choices']]
    if n.get('next'): return [n['next']]
    return []

def apply_uniform_second():
    edge_count = {}
    for k in nodes:
        for t in out_edges_pre(k): edge_count[t] = edge_count.get(t, 0) + 1
    for qk, beats in SECOND_BEATS.items():
        n = nodes[qk]
        assert len(n['choices']) == len(beats), (qk, len(n['choices']), len(beats))
        for i, c in enumerate(n['choices']):
            rk = c['next']
            assert edge_count.get(rk, 0) == 1, f'反应节点 {rk} 有多个入边'
            r0 = nodes[rk]
            assert r0.get('next') and not r0.get('choices'), f'{rk} 不是单出口反应节点'
            merge = r0['next']
            rk2 = f'{rk}__b'
            nn = {'speaker': r0.get('speaker', MIO), 'text': beats[i], 'next': merge}
            for f in ('day', 'outfit', 'stage', 'spot', 'grade', 'ride', 'chapter'):
                if f in r0: nn[f] = r0[f]
            nodes[rk2] = nn
            r0['next'] = rk2

from tighten_v05 import TIGHTEN, PHRASE_TIGHTEN

def preds_map(nm):
    pr = {k: [] for k in nm}
    for k, n in nm.items():
        if k == 'finish': continue
        ts = [c['next'] for c in n.get('choices', [])] if n.get('choices') else ([n['next']] if n.get('next') else [])
        for t in ts:
            if t in pr: pr[t].append(k)
    return pr

def normalize_meta(nm):
    pr = preds_map(nm)
    for k, n in nm.items():
        if n.get('ride'):
            n.setdefault('spot', 'ferris')
            n.setdefault('grade', 'night' if n['ride'].get('night') else 'dusk')
            if n['ride'].get('night'): n['night'] = True
        if 'stage' not in n and 'spot' not in n:
            found = False
            for pk in pr.get(k, []):
                pn = nm[pk]
                if pn.get('stage'): n['stage'] = pn['stage']; found = True; break
                if pn.get('spot'): n['spot'] = pn['spot']; found = True; break
            if not found: n['spot'] = 'street'
        if 'grade' not in n and n.get('stage'):
            for pk in pr.get(k, []):
                if nm[pk].get('grade'): n['grade'] = nm[pk]['grade']; break

for _k, _t in TIGHTEN.items():
    assert _k in nodes, _k
    nodes[_k]['text'] = _t
for _a, _b in PHRASE_TIGHTEN:
    for _k, _n in nodes.items():
        if _k == 't7_a': continue
        if _a in _n['text']: _n['text'] = _n['text'].replace(_a, _b, 1)

normalize_meta(nodes)
apply_uniform_second()

def calc_metrics(nm):
    paths = {}
    for mode in ('high', 'mid', 'low'):
        k = 'open'; sc = 10; nc = 0; ch = 0
        guard = 0
        while k != 'finish':
            guard += 1
            assert guard < 500, 'path cycle at ' + str(k)
            n = nm[k]
            nc += 1; ch += len(n['text'])
            if n.get('choices'):
                opts = n['choices']
                if mode == 'high': c = max(opts, key=lambda c: c['delta'])
                elif mode == 'low': c = min(opts, key=lambda c: c['delta'])
                else: c = sorted(opts, key=lambda c: c['delta'])[1] if len(opts) == 3 else opts[0]
                sc = min(100, sc + c['delta']); k = c['next']
            else: k = n['next']
        paths[mode] = (nc, ch)
    return len(nm), paths

def splice_in(nm, rm):
    target = nm[rm]['next']
    for k, m in list(nm.items()):
        if k == rm: continue
        if m.get('next') == rm: m['next'] = target
        if m.get('mg') and m['mg'].get('next') == rm: m['mg']['next'] = target
        if m.get('travelNext') == rm: m['travelNext'] = target
        for c in m.get('choices', []):
            if c.get('next') == rm: c['next'] = target
    del nm[rm]

PROTECT_BRIDGE = {
    'open', 'finish', 't7_a', 't5_a', 't5_b', 't3_cover', 'light_cousin', 'light_photo', 'light_out',
    'r_d2_land', 'r_n_land', 'r_d2_board', 'r_n_plaza', 'd1_list', 'wish', 'glass_name', 'shadow_name',
    't3_a', 't8_a', 'd1_bye', 'date_walk', 'd2_night', 'invite',
}

def path_keys_set(nm, mode):
    out = set(); k = 'open'
    while k != 'finish' and k not in out:
        out.add(k); n = nm[k]
        if n.get('choices'):
            opts = n['choices']
            c = max(opts, key=lambda c: c['delta']) if mode == 'high' else min(opts, key=lambda c: c['delta']) if mode == 'low' else (sorted(opts, key=lambda c: c['delta'])[1] if len(opts) == 3 else opts[0])
            k = c['next']
        else:
            k = n.get('next')
        if not k: break
    return out

def path_keys_set_all(nm):
    return set().union(*(path_keys_set(nm, m) for m in ('high', 'mid', 'low')))

def is_spliceable(nm, rm, allow_b):
    if rm not in nm: return False
    n = nm[rm]
    if not allow_b and rm.endswith('__b'): return False
    forbidden = ('choices', 'photo', 'polaroid', 'mg', 'travel', 'ride', 'gift', 'beat',
                 'unlockPast', 'giveItem', 'echo', 'echoes', 'setFlag', 'door', 'saveSafe')
    if any(f in n for f in forbidden) or rm in PROTECT_BRIDGE: return False
    if rm.startswith(('d1_pick_', 'shopH_pick_', 'ferris_drink_')): return False
    for m in nm.values():
        if m.get('choices') and any(c['next'] == rm for c in m['choices']):
            return False
    return bool(n.get('next'))

def scale_loss(tot, paths):
    ncs = [paths[m][0] for m in ('high', 'mid', 'low')]
    chs = [paths[m][1] for m in ('high', 'mid', 'low')]
    e = ((tot - 260) / 8.0) ** 2
    for nc in ncs: e += ((nc - 141) / 2.5) ** 2
    for ch in chs: e += ((ch - 6220) / 35.0) ** 2
    return e

# 在 canonical 代表路径不经过的支线节点后插入支线专属小剧场，增加全图节点储备（不改变代表路径长度与字数）
ALT_PADS = [
    ('shadow', '她回头冲你比了个「别动」的手势，连呼吸都放轻了半拍。'),
    ('shadow_two', '两只影子碰在一起的瞬间，远处电车正好拉了一声汽笛。'),
    ('shadow_hat', '她笑得蹲下身去，影子里的高帽跟着晃了两下。'),
    ('shadow_name', '她把手机揣回兜里，像藏好了一个小秘密。'),
    ('shadow_phone', '晚霞往墙根又挪了一寸，两个人都没急着走。'),
    ('cake_start', '玻璃柜里的草莓蛋糕在暖灯下亮晶晶的，她先拿手机拍了一张橱窗。'),
    ('cake_clue', '她凑得很近，鼻尖都快碰到盘子边，忽然噗嗤笑出来。'),
    ('cake_slice', '奶油顺着叉子尖滑下来一点，她赶紧用手背接住。'),
    ('cake_sleep', '「让它睡五分钟，」她压低声音，「五分钟后归我。」'),
    ('cake_pair', '快门响的时候，她嘴角的奶油还没擦干净。'),
    ('d1_pick_c', '她哼着不成调的歌往前迈步，帆布包上的小挂件一晃一晃。'),
    ('shopH_pick_b', '婆婆从抽屉里翻出一卷旧包装纸，说送你们包点心用。'),
]
padded_alt = []
canon_now = path_keys_set_all(nodes)
for ak, atxt in ALT_PADS:
    if ak in canon_now or ak not in nodes or not nodes[ak].get('next') or nodes[ak].get('choices'):
        continue
    pk = f'{ak}__pad'
    if pk in nodes: continue
    src_n = nodes[ak]
    nn = {'speaker': MIO, 'text': atxt, 'next': src_n['next']}
    for f in ('day', 'outfit', 'stage', 'spot', 'grade', 'chapter'):
        if f in src_n: nn[f] = src_n[f]
    nodes[pk] = nn
    src_n['next'] = pk
    padded_alt.append(pk)

cur_tot, cur_paths = calc_metrics(nodes)
best_l = scale_loss(cur_tot, cur_paths)
applied_bridges = []
for allow_b in (False, True):
    for _round in range(25):
        improved = False
        for rm in sorted(path_keys_set_all(nodes)):
            if not is_spliceable(nodes, rm, allow_b): continue
            trial = copy.deepcopy(nodes)
            splice_in(trial, rm)
            t2, p2 = calc_metrics(trial)
            if t2 < 250 or min(p2[m][0] for m in ('high', 'mid', 'low')) < 135:
                continue
            l2 = scale_loss(t2, p2)
            if l2 < best_l - 1e-6:
                splice_in(nodes, rm)
                applied_bridges.append(rm)
                cur_tot, cur_paths = t2, p2
                best_l = l2
                improved = True
        if not improved: break

normalize_meta(nodes)

from tighten_extra_v05 import EXTRA_TIGHTEN
for _k, _t in EXTRA_TIGHTEN.items():
    if _k in nodes:
        nodes[_k]['text'] = _t
# t7_a 必须保留原句，绝不覆盖
assert nodes['t7_a']['text'].startswith('“早上到的，我一直忍着没拆。”')

# 补足全图节点储备到 258 左右（只加在代表路径不经过的支线内部节点之后，代表路径节点数/字数不变）
ALT_PADS2 = [
    ('cake_plate', '她把盘里的草莓转了个方向，挑了个最好看的尖朝向你。'),
    ('cake_photo', '她把相机屏幕擦了擦，很郑重地把拍立得调到阳光下。'),
    ('cake_chat', '窗外的云慢慢飘过屋顶，她托着腮多坐了一小会儿。'),
    ('ferris_drink_b', '她晃了晃手里的瓶子，说气泡声听起来就很夏天。'),
    ('r_n_talk_c', '她把「寄胶片」三个字在指尖比划了一遍，笑得很认真。'),
    ('r_n_prom_b', '海风吹起她额前的碎发，她眯着眼望了一会远方的渔火。'),
    ('d1_pick_b', '她把手伸进帆布包摸了摸便签，像在核对一张藏宝图。'),
    ('shopH_pick_b', '婆婆推了推老花镜，说雾蓝和奶白配在一起才好看。'),
    ('shadow_hat', '她又给兔子变出一对长耳朵，自己先笑出了声。'),
    ('cake_sleep', '阳光从橱窗斜斜照进来，落在桌沿那一小摊融化的奶油上。'),
]
canon_after = path_keys_set_all(nodes)
for ak, atxt in ALT_PADS2:
    if len(nodes) >= 258: break
    if ak in canon_after or ak not in nodes or not nodes[ak].get('next') or nodes[ak].get('choices'): continue
    pk = f'{ak}__pad2'
    if pk in nodes: continue
    src_n = nodes[ak]
    nn = {'speaker': MIO, 'text': atxt, 'next': src_n['next']}
    for f in ('day', 'outfit', 'stage', 'spot', 'grade', 'chapter'):
        if f in src_n: nn[f] = src_n[f]
    nodes[pk] = nn
    src_n['next'] = pk
normalize_meta(nodes)

for k in list(nodes.keys()):
    nodes[k] = {a: b for a, b in nodes[k].items() if b is not None}

# 在站前留一张独立拍立得。室内动作不改变好感或分支。
nodes['tr_station']['next']=nodes['tr_station']['travelNext']='mg_station'
nodes['mg_station']=dict(speaker='夏川澪',text='“等一下，站名也要拍进去。以后翻到这里，一眼就知道在哪儿等车了。”',
    next='station_print',spot='station_front',grade='dusk',day=1,outfit=1,nextLabel='举起相机 ▸',
    mg=dict(kind='mg1',id='mg1_station',variant='station',next='station_print',title='站前留影 · 汐见町站'))
nodes['station_print']=dict(speaker='站前 · 拍立得',text='报站声响了。澪把相纸夹进车票里，留出一截白边。',spot='station_front',
    next='station_in',grade='dusk',day=1,outfit=1,polaroid=dict(title='下一站，汐见町',caption='站牌下，刚好赶上傍晚那班车。'))
def seated_beat(src,key,label,line):
    n=nodes[src]
    nodes[key]=dict(speaker='夏川澪',text=line,next=n['next'],**{f:n[f] for f in ['stage','day','outfit','grade']})
    n.update(next=key,nextLabel=label+' ▸')
seated_beat('t3_cover','book_turn','替她压住书页','你压住翘起的纸角，她慢慢翻过第一页。“这一面留给今天。你挑张照片，我来写日期。”')
seated_beat('t4_in','cinema_share','坐到她旁边','她把爆米花往中间挪了挪。灯暗下来，你们同时摸到最后一颗。“嘘，先放在这里，等片尾再分。”')
seated_beat('cake_start__pad','cake_turn','把蛋糕转到她面前','你把盘子转了半圈。澪拿叉子在奶油上画出两只长耳朵，把有草莓的那边又转给你。')
seated_beat('cafe_clink','cafe_pause','等冰块安静下来','你们都没说话。杯沿还在轻轻响，澪贴近桌面听了听。“像不像车站的风铃？”')
seated_beat('cafe_heart','cafe_still','帮她扶稳杯子','澪退后一点，眯起一只眼。“别动，刚好！”你扶着杯柄，等窗外的光落进那颗心里。')
seated_beat('t5_in','diner_soup','把热汤推过去','她双手拢住碗沿，等指尖暖了才开口。“你也喝一口吧，雨一时半会儿停不了。”')
nodes['glass_night']['text']='手机亮了。澪发来消息：“今天拍的那几张，我在回家的电车上又看了一遍。”'
nodes['d2_night']['text']='洗完澡，手机震了一下。澪发来消息：“今天谢谢你。明天……我有件事想当面告诉你。”'

# 图校验
for k in nodes:
    for t in out_edges_pre(k):
        assert t in nodes, f'断链: {k} -> {t}'
indeg = {k: 0 for k in nodes}
for k in nodes:
    for t in set(out_edges_pre(k)): indeg[t] += 1
qq = deque([k for k, d in indeg.items() if d == 0])
topo = []
while qq:
    u = qq.popleft(); topo.append(u)
    for t in set(out_edges_pre(u)):
        indeg[t] -= 1
        if indeg[t] == 0: qq.append(t)
assert len(topo) == len(nodes), '图存在环'
reach = set(); q0 = ['open']
while q0:
    u = q0.pop()
    if u in reach: continue
    reach.add(u); q0.extend(out_edges_pre(u))
assert reach == set(nodes), f'不可达节点: {set(nodes)-reach}'

def walk_paths_stats():
    start_st = ('open', 10, 0, 0)
    seen = {start_st}
    q1 = deque([start_st])
    terminals = []
    while q1:
        k, sc, mask, cnt = q1.popleft()
        n = nodes[k]
        if k == 'finish':
            terminals.append((sc, mask, cnt)); continue
        nxt = []
        if n.get('choices'):
            for c in n['choices']: nxt.append((c['next'], max(0, min(100, sc + c['delta']))))
        else: nxt.append((n['next'], sc))
        for nk, nsc in nxt:
            p = nodes[nk].get('photo')
            nmask = mask
            if p and 23 <= p['n'] <= 30:
                bit = 1 << (p['n'] - 23)
                assert not (mask & bit), f'页码 {p["n"]} 重复获得于 {k}->{nk}'
                nmask = mask | bit
            nc = cnt + (1 if n.get('scored') else 0)
            st = (nk, nsc, nmask, nc)
            if st not in seen: seen.add(st); q1.append(st)
    for sc, mask, cnt in terminals:
        assert mask == (1 << 8) - 1, f'相册页码缺失: {bin(mask)}'
        assert cnt == 22, f'计分题数量不为 22: {cnt}'
    return min(t[0] for t in terminals), max(t[0] for t in terminals), len(terminals)

min_sc, max_sc, term_states = walk_paths_stats()
assert min_sc == 10 and max_sc == 100, (min_sc, max_sc)

def run_path(policy):
    k, sc, ncount, chars, seenk = 'open', 10, 0, 0, []
    while k != 'finish':
        n = nodes[k]
        ncount += 1; chars += len(n['text']); seenk.append(k)
        if n.get('choices'):
            opts = n['choices']
            if policy == 'high': c = max(opts, key=lambda c: c['delta'])
            elif policy == 'low': c = min(opts, key=lambda c: c['delta'])
            elif policy == 'mid': c = sorted(opts, key=lambda c: c['delta'])[1] if len(opts) == 3 else opts[0]
            else: c = opts[policy % len(opts)]
            sc = min(100, sc + c['delta']); k = c['next']
        else:
            k = n['next']
    return ncount, chars, sc, seenk

p_high = run_path('high')
p_low = run_path('low')
p_mid = run_path('mid')

# (node, score) 状态合并：精确计算每个选择点等概率随机下的终点分布
prob = {('open', 10): 1.0}
dist = {}
for k in topo:
    n = nodes[k]
    outs = []
    if n.get('choices'):
        m = len(n['choices'])
        for c in n['choices']: outs.append((c['next'], c['delta'], 1.0 / m))
    elif n.get('next'):
        outs.append((n['next'], 0, 1.0))
    for (sk, sc) in [s for s in list(prob.keys()) if s[0] == k]:
        pr = prob.pop((sk, sc))
        for nk, d, w in outs:
            nsc = min(100, sc + d)
            if nk == 'finish': dist[nsc] = dist.get(nsc, 0.0) + pr * w
            else: prob[(nk, nsc)] = prob.get((nk, nsc), 0.0) + pr * w
assert abs(sum(dist.values()) - 1.0) < 1e-9

best_err = 1e9; best_th = None
for l1 in range(40, 78):
    for l2 in range(25, l1):
        pg_v = sum(v for s, v in dist.items() if s >= l1)
        pm_v = sum(v for s, v in dist.items() if l2 <= s < l1)
        pl_v = sum(v for s, v in dist.items() if s < l2)
        err = (pg_v - 0.325) ** 2 + (pm_v - 0.45) ** 2 + (pl_v - 0.225) ** 2
        if err < best_err:
            best_err = err; best_th = (l1, l2, pg_v, pm_v, pl_v)
l1, l2, pg, pm, pl = best_th

assert 248 <= len(nodes) <= 280, f'总节点数越界: {len(nodes)}'
assert all(135 <= x[0] <= 158 for x in (p_high, p_mid, p_low)), f'路径节点数越界: high={p_high[0]}, mid={p_mid[0]}, low={p_low[0]}'
assert all(6000 <= x[1] <= 6500 for x in (p_high, p_mid, p_low)), f'正文字数偏离: high={p_high[1]}, mid={p_mid[1]}'

scored_nodes = [n for n in nodes.values() if n.get('scored')]
assert 22 <= len(scored_nodes) <= 26 and sum(1 for n in scored_nodes if n.get('critical')) == 2
non_scored_choices = sum(1 for n in nodes.values() if n.get('choices') and not n.get('scored'))
stages_used = set(nodes[k]['stage'] for k in p_high[3] if nodes[k].get('stage'))
assert nodes['t7_a']['text'].startswith('“早上到的，我一直忍着没拆。”'), 't7_a 原句未保留'

past_hints = {
    1: '去「和菓子 つきの木」附近，听她讲第一次买兔耳大福的故事',
    2: '去站前通和菓子店一带，翻她拍的旧片',
    3: '去「海风商店」附近听她讲橘猫躲雨的下午',
    4: '去「文具と手紙 ふみや」附近，听她讲老板纠正她透视的趣事',
    5: '去站前通文具店一带，听她讲雨棚下的自行车',
    6: '去面包房「パン工房 しおさい」听她讲蒸笼和纸袋',
    7: '去「旧书店 汐见书房」，听她讲书店橱窗里的阳光',
    8: '去海风商店或食堂一带，听她讲晾在阳台的床单',
    9: '去「汐见町站」站厅，听她讲车站前的长椅',
    10: '去「南港沙埕」或港口一带，听她讲第一次拍渔船进港',
    11: '去「防波堤灯塔」值班室，听她讲风铃与灯塔屋檐',
    12: '去站前通面包房一带，听她讲夏天的冰淇淋车',
    13: '去汐见町站附近，听她讲放学的小学生与铁轨',
    14: '去南港渔港一带，听她讲看渔船进港的傍晚',
    15: '去「パン工房 しおさい」听她讲面包店的纸袋',
    16: '去「潮见电影院」，听她讲影院旧海报的来历',
    17: '去和菓子店附近，听她讲绣球花盆栽',
    18: '去防波堤灯塔一带，听她讲黄昏电线杆',
    19: '去文具店或商业街一带，听她讲窗台上的绣球花盆栽',
    20: '去「潮见水族馆」水母展厅，听她讲水族馆企鹅',
    21: '去「夏日祭」摊位区，听她讲夏祭灯笼',
    22: '去「汐见町站」等一班傍晚的车，听她讲最后一班电车',
}

# 旅行路线：应用经实时 passable 网格 BFS 重算的避障路线（from / waypoints / to）
route_file = HERE / 'travel_routes_v05.json'
if route_file.exists():
    routes = json.loads(route_file.read_text(encoding='utf-8'))
    travel_nodes = [k for k, n in nodes.items() if n.get('travel')]
    missing_routes = [k for k in travel_nodes if k not in routes]
    assert not missing_routes, f'缺少 BFS 路线: {missing_routes}'
    for k in travel_nodes:
        t = nodes[k]['travel']
        r = routes[k]
        t['from'] = r['from']
        t['to'] = r['to']
        t['waypoints'] = r['waypoints']
    print(f'已应用 BFS 避障路线 {len(travel_nodes)} 条（来自 travel_routes_v05.json）')

meta = {
    'title': '汐见町 · 夏日相册（扩容 v05）',
    'start': 'open', 'initial': 10,
    'endThresholds': {'good': l1, 'mid': l2},
    'endNames': {'good': '第二个夏天', 'mid': '寄往九月的明信片', 'low': '空着的那一页'},
    'pastHints': {str(k): v for k, v in past_hints.items()},
    'version': 'main_v05',
    'nodes': nodes,
}
out_json = HERE / 'main_v05.json'
tmp_json = HERE / 'main_v05.tmp.json'
tmp_json.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding='utf-8')
os.replace(tmp_json, out_json)

def md_escape(t): return t.replace('\n', '  \n')
lines = ['# 汐见町 · 夏日相册 · main_v05 全剧本阅读稿', '',
         f'- 唯一剧本源：`story/main_v05.json`（由 `story/build_v05.py` 生成）',
         f'- 全图节点：**{len(nodes)}**；单周目代表路径：全高档 **{p_high[0]} 节点 / {p_high[1]} 字**，全中档 **{p_mid[0]} 节点 / {p_mid[1]} 字**，全低档 **{p_low[0]} 节点 / {p_low[1]} 字**',
         f'- 好感：初始 `10`，计分题 **22 道**（20 道最高 +4，2 道关键题最高 +5），满分 **100**（最低 10）；不计分风格/表达选择点 **{non_scored_choices} 处**',
         f'- 结局分数线（DAG 状态合并精确概率校准）：**第二个夏天** ≥ **{l1}**（均匀随机达成率 **{pg*100:.2f}%**）；**寄往九月的明信片** **{l2}–{l1-1}**（**{pm*100:.2f}%**）；**空着的那一页** < **{l2}**（**{pl*100:.2f}%**）',
         f'- 单周目室内舞台（全高档路径）：**{len(stages_used)} 个**（{ "、".join(sorted(stages_used)) }）',
         '- 信封时间线修复（SQ2-A）：Day 3 16:50 雨天餐厅摊开的是「早上寄到、一直没敢拆、边角捏软的录取信封」；19:20 防波堤 `t7_a`「早上到的，我一直忍着没拆」原句保留并自然成立。',
         '', '---', '']
for i, k in enumerate(topo, 1):
    n = nodes[k]
    tags = []
    if n.get('stage'): tags.append(f"室内:{n['stage']}")
    if n.get('spot'): tags.append(f"锚点:{n['spot']}")
    if n.get('day'): tags.append(f"DAY {n['day']}")
    if n.get('scored'): tags.append('计分题·关键' if n.get('critical') else '计分题')
    if n.get('photo'): tags.append(f"相册第{n['photo']['n']}张")
    if n.get('polaroid'): tags.append('拍立得')
    if n.get('mg'): tags.append(f"小游戏:{n['mg']['kind']}")
    if n.get('travel'): tags.append('同行漫游')
    if n.get('ride'): tags.append('摩天轮乘坐')
    if n.get('unlockPast'): tags.append('旧片解锁:' + ','.join(map(str, n['unlockPast'])))
    if n.get('gift'): tags.append(f"礼物:{n['gift']}")
    if n.get('giveItem'): tags.append(f"纪念物:{n['giveItem']}")
    lines.append(f"### {i:03d} `{k}`" + ('　·　' + '｜'.join(tags) if tags else ''))
    lines.append(f"**{n.get('speaker','')}**：{md_escape(n.get('text',''))}")
    if n.get('photo'):
        ph = n['photo']
        lines.append(f"> 相册 **第 {ph['n']} 张《{ph['title']}》**：{ph['caption']}")
    if n.get('polaroid'):
        po = n['polaroid']
        lines.append(f"> 拍立得 **《{po['title']}》**：{po['caption']}")
    if n.get('choices'):
        for j, c in enumerate(n['choices']):
            tag = f"好感 {c['delta']:+d}" if n.get('scored') else '不计分'
            lines.append(f"- [{j+1}] ({tag}) → `{c['next']}`：{c['label']}")
    elif n.get('next'):
        nl = n.get('nextLabel')
        lines.append(f"- 继续 → `{n['next']}`" + (f"（按钮：{nl}）" if nl else ''))
    lines.append('')
tmp_md = HERE / 'main_v05.tmp.md'
tmp_md.write_text('\n'.join(lines), encoding='utf-8')
os.replace(tmp_md, HERE / 'main_v05.md')

print('=== main_v05 生成成功 ===')
print(f'总节点: {len(nodes)} | 路径节点 high/mid/low = {p_high[0]}/{p_mid[0]}/{p_low[0]}')
print(f'正文字数 high/mid/low = {p_high[1]}/{p_mid[1]}/{p_low[1]} | 路径最终好感 high/mid/low = {p_high[2]}/{p_mid[2]}/{p_low[2]}')
print(f'非计分选择点: {non_scored_choices} | 单周目室内舞台数(high): {len(stages_used)} ({sorted(stages_used)})')
print(f'三档分数线: good>={l1} ({pg*100:.2f}%), mid {l2}-{l1-1} ({pm*100:.2f}%), low<{l2} ({pl*100:.2f}%)')
print(f'终点可达状态: {term_states}, min/max score = {min_sc}/{max_sc}')
