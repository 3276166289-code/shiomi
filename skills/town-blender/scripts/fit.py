"""Blender-only mesh section measurements. Inputs are reviewed regex groups and heights in cm."""
import bpy, json, sys, re
from pathlib import Path
from math import isfinite
import numpy as np

def load_geometry(obj, graph, units):
    evaluated = obj.evaluated_get(graph)
    mesh = evaluated.to_mesh()
    try:
        coords = np.empty(len(mesh.vertices)*3, dtype='f')
        edges = np.empty(len(mesh.edges)*2, dtype='i')
        mesh.vertices.foreach_get("co",coords)
        mesh.edges.foreach_get("vertices",edges)
        mw = np.asarray(evaluated.matrix_world,dtype=float)
        coords = (coords.reshape(-1,3) @ mw[:3,:3].T + mw[:3,3])*units
        if not len(coords) or not np.isfinite(coords).all():
            raise ValueError(obj.name)
        return coords,edges.reshape(-1,2)
    finally:
        evaluated.to_mesh_clear()

def section(item, z):
    p, e=item
    a,b=p[e[:,0]],p[e[:,1]]
    keep=((a[:,2]<=z)&(b[:,2]>z))|((a[:,2]>z)&(b[:,2]<=z))
    a,b=a[keep],b[keep]
    fraction=(z-a[:,2])/(b[:,2]-a[:,2])
    return a[:,:2]+(b-a)[:,:2]*fraction[:,None]

def box(v):
    low=v.min(axis=0)
    high=v.max(axis=0)
    return {k:[round(float(x),3) for x in val] for k,val in [('min',low),('max',high),('span',high-low)]}

def run(config):
    s=bpy.context.scene
    graph=bpy.context.evaluated_depsgraph_get()
    units=config.get('cm_per_unit',s.unit_settings.scale_length*100 if s.unit_settings.system!='NONE' else 0)
    if not isfinite(units) or units<=0:
        raise ValueError('Specify cm_per_unit for this scene')
    out={'scene':s.name,'file':Path(bpy.data.filepath).name,'frame':s.frame_current,'cm_per_unit':units,'groups':{}}
    if not config['groups']:
        raise ValueError('No groups')
    for key,pattern in config['groups'].items():
        rx=re.compile(pattern,re.I)
        parts={o.name:load_geometry(o,graph,units) for o in s.objects
               if o.type in {'MESH','CURVE'} and not o.hide_render and rx.fullmatch(o.name)}
        if not parts:
            raise ValueError('No objects in '+key)
        group={'objects':{n:box(v[0]) for n,v in parts.items()},
               'xyz':box(np.vstack([v[0] for v in parts.values()])),'xy_at_z_cm':{}}
        for z in config.get('z_cm',[]):
            if not isfinite(z):
                raise ValueError('Invalid cut height')
            points=np.vstack([section(v,z) for v in parts.values()])
            if len(points):
                group['xy_at_z_cm'][str(z)]=box(points)
        out['groups'][key]=group
    return out

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    config=json.loads(Path(args[0]).read_text(encoding='utf-8-sig'))
    result=run(config)
    output=Path(args[1])
    if output.suffix.lower()!='.json' or output.resolve()==Path(args[0]).resolve():
        raise ValueError('Use a separate output JSON')
    output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    print('TOWN_FIT', {k:v['xyz']['span'] for k,v in result['groups'].items()})

