from pathlib import Path
import base64, json

here = Path(__file__).resolve().parent          # build/game
root = here.parents[1]                          # blender/
town = root / 'build' / 'town'
import datetime
play = root / 'play' / ('V1_' + datetime.date.today().strftime('%Y%m%d'))
play.mkdir(parents=True, exist_ok=True)

def read(p): return p.read_text('utf-8-sig')
def b64(p): return base64.b64encode(p.read_bytes()).decode()

# 剧情节点（沿用 v06 的合并方式）
s = json.loads(read(root / 'story/street_01_v03.json'))
nodes = s['nodes']
for n in nodes.values():
    if not n.get('choices') and not n.get('next'):
        n['next'] = 'test3'
for i, (title, prompt, choices) in enumerate(json.loads(read(root / 'story/ending_test_v03.json')), 3):
    key = 'test' + str(i)
    n = nodes[key] = dict(speaker=title, text=prompt, choices=[], brief=True)
    for j, (label, delta, line) in enumerate(choices):
        k = key + '_' + str(j)
        n['choices'].append(dict(label=label, delta=delta, next=k))
        nodes[k] = dict(speaker='夏川澪', text=line, next='test' + str(i + 1) if i < 8 else 'finish', brief=True)
        if i == 6:
            nodes[k]['gift'] = 'jelly'
nodes['finish'] = dict(speaker='片尾', text='夏末', night=True)

# 样式：v06 基础样式 + design.css + 覆盖（去掉照片背景，露出 3D 地图）
style = read(here / 'game_base.css').replace('STREET_URI', '').replace('CAFE_URI', '')
style += '\n' + read(here / 'design.css')
style += '''
body{background:#cfe8f2}
main,main.cafe,main.night,main.brief{background:linear-gradient(#071b3055,transparent 26%,transparent 58%,#071d3099)!important;pointer-events:none}
body.game #hud,body.game #bar,body.game #viewname,body.game #v4rooms{display:none!important}
#loading{z-index:40}
'''

ui = read(here / 'game_ui.html')
ui = ui.replace('PORTRAIT_URI', 'data:image/png;base64,' + b64(here / 'assets/Dress1_v02_portrait.png'))

page = read(town / 'template_v2.html')
page = page.replace('<title>汐见町 · 总图 V6</title>', '<title>汐见町 · 夏日相册 V1</title>')
page = page.replace('new THREE.WebGLRenderer({ antialias: true })', 'new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })')
page = page.replace('dist = Math.max(4.2, Math.min(145, dist));', 'dist = Math.max(.45, Math.min(145, dist));')
page = page.replace('</head>', '<style id="game-style">\n' + style + '\n</style>\n</head>')
marker = '<script>/*__THREE__*/</script>'
assert marker in page
page = page.replace(marker, ui + '\n' + marker)
page = page.replace('/*__ROOM_CONTENT__*/', read(town / 'rooms_v4/room_content.js'))
page = page.replace('/*__THREE__*/', read(town / 'three.min.js'))

bridge = read(here / 'bridge.js').replace('bootGame();',read(here / 'world.js')+'\nbootGame();')
page = page.replace("canvas.addEventListener('dblclick',e=>{","canvas.addEventListener('dblclick',e=>{return;")
bridge = bridge.replace('__MOTION_JSON__', read(here / 'motion.json'))
bridge = bridge.replace('__WARDROBE__', json.dumps([b64(here / fn) for fn in ['mio.gz','c2.gz','c3.gz']]))
bridge = bridge.replace('__PORTRAITS__', json.dumps(['data:image/png;base64,'+b64(next((root / 'cha' / 'character' / f'c{i}').glob('*_portrait.png'))) for i in (2,3)]))

script = '<script>\nconst story=' + json.dumps(s, ensure_ascii=False) + ';\n' + read(here / 'game.js') + '\n' + bridge + '\n</script>\n'
assert '</body>' in page
page = page.replace('</body>', script + '</body>', 1)

out = play / 'Shiomi_V1.html'
out.write_text(page, 'utf8')
print('wrote', out, len(page), 'chars')
