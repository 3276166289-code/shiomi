import bpy as b, sys
from pathlib import Path
base=Path(__file__).resolve().parent
sc=b.context.scene
try:
 p=b.context.preferences.addons['cycles'].preferences
 p.compute_device_type='OPTIX';p.refresh_devices()
 for d in p.devices:d.use=d.type=='OPTIX'
 sc.cycles.device='GPU' if any(d.use for d in p.devices) else 'CPU'
except:pass
for n in sys.argv[sys.argv.index('--')+1:]:
 sc.camera=sc.objects[dict(test='Draft',testSide='DraftSide',testBack='DraftBack',portrait='Portrait',front='Front',three='Turn',side='Profile',back='Back',full='Lookbook')[n]]
 sc.render.resolution_x,sc.render.resolution_y=(530,900) if n.startswith('test') else (960,960) if n=='portrait' else (1080,1800) if n=='full' else (630,1080)
 sc.render.film_transparent=n in ['front','three','side','back']
 sc.cycles.samples=22 if n in ['portrait','full'] else 7
 sc.render.filepath=str(base/(n+'.png'))
 b.ops.render.render(write_still=True)

