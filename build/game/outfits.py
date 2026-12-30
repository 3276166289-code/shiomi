"""Run with Blender -b --factory-startup --disable-autoexec -P build/game/outfits.py"""
import bpy, numpy as np, gzip, struct
from pathlib import Path
here=Path(__file__).resolve().parent
# Approximate procedural node colors for the untextured vertex shader.
palette={'Raven':(.023,.012,.032),'Lagoon • radial iris':(.038,.23,.31),'Warm blush':(1,.67,.54)}
DETAIL={'Face • cheeks, chin and bridge','Sclera','Iris • lagoon','Lid','Liner','Light catch','Ink','Lower lash','Lower rim','Flick','Smile','Brow','Blush hatch','Nostril','Ear','Neck'}
for i in (2,3):
 source=next((here.parents[1]/'cha'/'character'/f'c{i}').glob('*.blend'))
 bpy.ops.wm.open_mainfile(filepath=str(source),use_scripts=False)
 for ob in bpy.context.scene.objects:
  for mod in ob.modifiers:
   if mod.type=='SUBSURF':mod.levels=min(1,mod.levels)
  if ob.type=='MESH' and len(ob.data.vertices)>600 and ob.name.split('.')[0] not in DETAIL:
   mod=ob.modifiers.new('Game LOD','DECIMATE')
   mod.ratio=.50 if len(ob.data.vertices)>3000 else .70
  if ob.type=='CURVE':
   ob.data.resolution_u=min(ob.data.resolution_u,4)
   ob.data.bevel_resolution=min(ob.data.bevel_resolution,1)
 deps=bpy.context.evaluated_depsgraph_get()
 verts=[];indices=[];count=0
 for ob in bpy.context.scene.objects:
  if ob.type not in ('MESH','CURVE','SURFACE','FONT') or ob.hide_render:continue
  obj=ob.evaluated_get(deps)
  m=obj.to_mesh()
  if not m:continue
  m.transform(obj.matrix_world)
  if obj.matrix_world.to_3x3().determinant()<0:m.flip_normals()
  m.calc_loop_triangles()
  n=len(m.vertices)
  if not len(m.loop_triangles):obj.to_mesh_clear();continue
  idx=np.empty(len(m.loop_triangles)*3,'<u4')
  m.loop_triangles.foreach_get('vertices',idx)
  indices.append(idx+count);count+=n
  a=np.zeros((n,24),'u1')
  p=np.empty(n*3,'<f4');m.vertices.foreach_get('co',p);p=p.reshape(n,3)/100
  a[:,:12]=p.view('u1')
  norm=np.empty(n*3,'f');m.vertices.foreach_get('normal',norm)
  a[:,12:15]=(norm.reshape(n,3)*127).round().astype('i1').view('u1')
  dye=m.color_attributes.get('Dye') if hasattr(m,'color_attributes') else None
  if dye and len(dye.data)==n:
   dc=np.empty(n*4,'f');dye.data.foreach_get('color',dc)
   a[:,16:19]=(np.clip(dc.reshape(n,4)[:,:3],0,1)*255).round().astype('u1')
  elif m.materials:
   colors=np.array([palette.get(mat.name,mat.diffuse_color[:3]) if mat else [.5]*3 for mat in m.materials])
   mi=np.empty(len(m.loop_triangles),'i');m.loop_triangles.foreach_get('material_index',mi)
   a[idx,16:19]=(np.clip(colors[mi],0,1)*255).round().astype('u1').repeat(3,axis=0)
  name=ob.name.split('.')[0]
  # The trousers fully cover the upper legs, even when seated.
  if i==3 and name=='Leg':
   indices[-1]=indices[-1].reshape(-1,3)[p[idx,2].reshape(-1,3).min(1)<.112].ravel()
  a[:,19]=2 if name=='Smile' else 4 if name=='Brow' else 3 if name in ('Iris • lagoon','Sclera','Light catch','Ink','Lid','Liner','Lower rim','Lower lash','Flick') else 1
  # Ink also names long hair strokes. Only facial curves follow the blink.
  if a[0,19]==3 and (p[:,2].min()<1.45 or p[:,2].max()>1.52):a[:,19]=1
  x,y,z=p.T
  # Same two-influence palette as C1. Bind continuous pieces independently of adjacent sleeves.
  side=(x>0).astype(int)*7
  def pair(first,second,weight):
   a[:,20]=first;a[:,21]=second;a[:,22]=(np.clip(weight,0,1)*255).round()
  if i==2 and name in ('Petticoat','Flounce','Overskirt','Rolled edge','Hemstitch','Skirt tuck'):
   a[:,19]=5
   pair(2,1,(z-.88)/.14)
  elif name in ('Hand','Nail','Thumb polish','Bracelet'):
   pair(9+side,8+side,(.815-z)/.054)
  elif name in ('Sleeve','Arm','Cuff stitch','Cuff stud','Shoulder','Turn up') and not (name=='Turn up' and z.mean()<.85):
   pair(np.where(z>1.19,6,7)+side,np.where(z>1.19,7,8)+side,np.where(z>1.19,(z-1.28)/.08,(z-1.00)/.10))
  elif name in ('Wide trouser','Turn up','Trouser hem','Side seam') and z.mean()<.85:
   # Wide-leg trousers (C3): hem follows the knee/shin so it swings and lifts with the step,
   # instead of staying flat under the ankle counter-rotation.
   leg=10+7*int(x.mean()>0)
   hip=z>.68
   pair(np.where(hip,1,leg),np.where(hip,leg,leg+1),
        np.where(hip,(z-.68)/.145,(z-.37)/.14))
  elif name in ('Leg','Sock','Sock rib','Upper','Toe stitch','Sole','Lace','Eyelet','Facing','Cross lace') and z.mean()<.85:
   pair(np.where(z>.23,10,11)+side,np.where(z>.23,11,12)+side,np.where(z>.23,(z-.37)/.14,(z-.055)/.09))
  elif name in ('Tote','Handle','Braid','Cord','Bound edge','Fob','Tab','Warp','Reed','Sea star','Star pearl','Rivet') and i==3:
   # Shoulder tote: weave, hardware and straps share the same continuous anchors.
   pair(3,1,(z-.96)/.31)
  elif z.mean()>1.36 or name in ('Tapered lock','Loose wave','Loose hair','Pony','Flyaway','Whisp','Silk filament','Silk tips'):
   pair(5,4,1)
  else:
   pair(np.where(z>1.02,3,2),np.where(z>1.02,2,1),np.where(z>1.02,(z-1.02)/.15,(z-.88)/.14))
  verts.append(a);obj.to_mesh_clear()
 v=np.concatenate(verts)
 pos=v.view('<f4')[:,:3];pos[:,2]-=pos[:,2].min()
 print(source.name,count,pos.min(0),pos.max(0))
 inds=np.concatenate(indices)
 with gzip.GzipFile(str(here/f'c{i}.gz'),'wb',compresslevel=5,mtime=0) as f:
  f.write(struct.pack('<I',count));f.write(v.tobytes());f.write(inds.astype('<u4').tobytes())
