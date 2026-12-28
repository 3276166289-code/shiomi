from pathlib import Path
import datetime, shutil
p = Path(__file__).parent                          # build/town
root = p.parents[1]                                # blender/
out_dir = root / 'play' / ('V1_' + datetime.date.today().strftime('%Y%m%d'))
out_dir.mkdir(parents=True, exist_ok=True)
html = p.joinpath('template_v2.html').read_text('utf8')
html=html.replace('__FOOD_ATLAS__',(p/'food.b64').read_text().strip())
three = p.joinpath('three.min.js').read_text('utf8')
from interiors import interiors
roomc = interiors(p)
shops = p.joinpath('shops_v7.js').read_text('utf8')
ferris = p.joinpath('ferris_v8.js').read_text('utf8')
floors = p.joinpath('floors_v9.js').read_text('utf8')
out = html.replace('/*__ROOM_CONTENT__*/', roomc).replace('/*__SHOPS_V7__*/', shops).replace('/*__FERRIS_V8__*/', ferris).replace('/*__FLOORS_V9__*/', floors).replace('/*__THREE__*/', three)
(out_dir / 'town_3d.html').write_text(out, 'utf8')
shutil.copy2(p / 'three.min.js', out_dir / 'three.min.js')
shutil.copytree(p / 'rooms_v4', out_dir / 'rooms_v4', dirs_exist_ok=True)
(out_dir/'rooms_v4/room_content.js').write_text(roomc,'utf8')
print(f'build -> play/{out_dir.name}/town_3d.html ({len(out)//1024} KB)')
