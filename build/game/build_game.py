from pathlib import Path
import base64, json, shutil, re
from difficulty import tune_dialogue

here = Path(__file__).resolve().parent          # build/game
root = here.parents[1]                          # blender/
town = root / 'build' / 'town'
import datetime, sys
sys.path.insert(0,str(town))
from interiors import interiors
play = root / 'play' / ('V1_' + datetime.date.today().strftime('%Y%m%d'))
play.mkdir(parents=True, exist_ok=True)

def read(p): return p.read_text('utf-8-sig')
def b64(p): return base64.b64encode(p.read_bytes()).decode()
def patch(text, old, new, n=1):
    # 模板/桥接补丁必须逐条命中：模板一改就立刻报错，不再静默漏补
    assert old in text, '补丁失配: ' + old[:70]
    return text.replace(old, new, n)

# 剧情节点：v05 扩容全剧本（story/build_v05.py 生成的唯一源 main_v05.json）
s = json.loads(read(root / 'story/main_v05.json'))
assert s.get('version') == 'main_v05', 'main_v05.json 版本不符'
tune_dialogue(s)
nodes = s['nodes']
assert 250 <= len(nodes) <= 280 and 't7_a' in nodes and nodes['t7_a']['text'].find('早上到的，我一直忍着没拆') >= 0
for k, n in nodes.items():
    if n.get('choices'):
        for c in n['choices']:
            assert c['next'] in nodes, ('缺少节点', k, c['next'])
    elif n.get('next'):
        assert n['next'] in nodes, ('缺少节点', k, n['next'])

# 样式：v06 基础样式 + design.css + 覆盖（去掉照片背景，露出 3D 地图）
style = read(here / 'game_base.css').replace('STREET_URI', '').replace('CAFE_URI', '')
style += '\n' + read(here / 'design.css') + '\n' + read(here / 'pocket.css')
style += '''
body{background:#cfe8f2}
main,main.cafe,main.night,main.brief{background:linear-gradient(#071b3055,transparent 24%,transparent 54%,#061a2bcc 86%,#061a2bf0)!important;pointer-events:none}
body.game #hud,body.game #bar,body.game #viewname,body.game #v4rooms{display:none!important}
#loading{z-index:40}
/* V10 室内合并：剧情舞台不再是 iframe 背景，主场景 canvas 保持可见（相机直接摆进房间） */
body.staged #world{visibility:visible!important}
#storyStage{background:transparent!important;pointer-events:none;z-index:0}
#weather{z-index:0}
#storyStage iframe{display:none!important}
#storyStage #stageShade{z-index:1}
'''

ui = read(here / 'game_ui.html')
ui = ui.replace('PORTRAIT_URI', 'data:image/png;base64,' + b64(here / 'assets/Dress1_v02_portrait.png'))

page = patch(read(town / 'template_v2.html'),'__FOOD_ATLAS__',read(town / 'food.b64').strip())
page = patch(page, '  renderer.render(scene, camera);', '  renderer.render(scene, window.shiomiRideCamera?.(camera) || camera);')
page = patch(page, '<title>汐见町 · 总图 V6</title>', '<title>汐见町 · 夏日相册 V1.1.8</title>')
page = patch(page, 'new THREE.WebGLRenderer({ antialias: true })', 'new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })')
# 近景变焦下限 4.2 → .45（远界随模板，V8 西扩后为 240）
_m = re.search(r'dist = Math\.max\(4\.2, Math\.min\((\d+), dist\)\);', page)
assert _m, '模板相机距离补丁失配'
page = page.replace(_m.group(0), f'dist = Math.max(.45, Math.min({_m.group(1)}, dist));')
page = patch(page, '</head>', '<style id="game-style">\n' + style + '\n</style>\n</head>')
marker = '<script>/*__THREE__*/</script>'
spokes = ''.join(f'<use href="#sh-arm" transform="rotate({i*30} 366 278)"/>' for i in range(12))
intro = patch(read(here / 'launch.html'), '<!--SPOKES-->', spokes)
page = patch(page, '<body>', '<body>\n' + intro + '<script>' + read(here / 'launch.js') + '</script>')
# 保持离线单文件入口，两段经典脚本之间留出绘制进度条的时间。
page = patch(page, '<script>\n/* ===', '<script type="text/plain" id="sh-town">\n/* ===')
assert marker in page
page = patch(page, marker, ui + '\n' + marker)
page = patch(page, '/*__ROOM_CONTENT__*/', interiors(town))
page = patch(page, '/*__SHOPS_V7__*/', read(town / 'shops_v7.js'))
page = patch(page, '/*__FERRIS_V8__*/', read(town / 'ferris_v8.js'))
page = patch(page, '/*__FLOORS_V9__*/', read(town / 'floors_v9.js'))
page = patch(page, '/*__THREE__*/', read(town / 'three.min.js'))
for _ph in ('/*__THREE__*/', '/*__ROOM_CONTENT__*/', '/*__SHOPS_V7__*/', '/*__FERRIS_V8__*/', '/*__FLOORS_V9__*/', 'PORTRAIT_URI'):
    assert _ph not in page, '占位符未替换: ' + _ph

bridge = patch(read(here / 'bridge.js'), 'bootGame();', read(here / 'world.js').replace('/* WEST_BAY */',read(here / 'west_bay.js')) + '\nbootGame();')
page = patch(page, "canvas.addEventListener('dblclick',e=>{", "canvas.addEventListener('dblclick',e=>{return;")
bridge = patch(bridge, '__MOTION_JSON__', read(here / 'motion.json'))
bridge = patch(bridge, '__WARDROBE__', json.dumps([b64(here / fn) for fn in ['mio.gz','c2.gz','c3.gz']]))
bridge = patch(bridge, '__PORTRAITS__', json.dumps(['data:image/png;base64,'+b64(next((root / 'cha' / 'character' / f'c{i}').glob('*_portrait.png'))) for i in (2,3)]))

# 音频层：audio.js 独立内联进页面；素材（bgm/amb/sfx/ui）外置拷贝到产物同级 audio/
script = ('<script type="text/plain" id="sh-game">\nconst story=' + json.dumps(s, ensure_ascii=False) + ';\n'
          + read(here / 'game.js') + '\n' + read(here / 'rain.js') + '\n' + read(here / 'ride_view.js') + '\n' + bridge + '\n' + read(here / 'audio.js') + '\n'
          + read(here / 'minigames.js') + '\n' + read(here / 'companion.js') + '\n'
          + read(here / 'activities.js') + '\n' + read(here / 'pocket.js') + '\n' + read(here / 'story_v05.js') + '\n' + read(here / 'interior.js') + '\n' + read(here / 'minimap.js') + '\n</script>\n')
assert '</body>' in page
page = page.replace('</body>', script + '</body>', 1)

out = play / 'Shiomi_V1.html'
out.write_text(page, 'utf8')
shutil.copytree(town / 'rooms_v4', play / 'rooms_v4', dirs_exist_ok=True)
(play/'rooms_v4/room_content.js').write_text(interiors(town),'utf8')
shutil.copy2(town / 'three.min.js', play / 'three.min.js')
# 音频素材外置：只拷四类成品目录，不带 tools / _ab / 试听页
# 覆盖式拷贝（dirs_exist_ok）而非先 rmtree：避免整目录批量删除，也避免误删产物里已有素材
audio_src = root / 'audio'
if (audio_src / 'bgm').exists():
    audio_dst = play / 'audio'
    for sub in ('bgm', 'amb', 'sfx', 'ui'):
        shutil.copytree(audio_src / sub, audio_dst / sub, dirs_exist_ok=True)
print('wrote', out, len(page), 'chars')
