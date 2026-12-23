"""Read-only Blender check for C1 neutral-pose proportions, in centimetres."""
import json
import bpy
import numpy as np

# Evaluated world-space bounds. Exclude clothes, hair, shoes and accessories.
BASE = {
    'Face • cheeks, chin and bridge': [-8.628,-8.872,139.5,8.628,9.732,163.399],
    'Neck': [-7.028,-4.303,128.059,7.028,5.327,144.961],
    'Iris • lagoon': [-5.38,-7.417,147.022,-2.5,-6.135,149.886],
    'Iris • lagoon.001': [2.5,-7.417,147.022,5.38,-6.135,149.886],
    'Inset': [-13.807,-10.834,115.156,13.807,9.714,134.961],
    'Hand.L': [18.386,-11.241,65.666,24.757,-3.628,84.857],
    'Hand.R': [-24.757,-11.241,65.666,-18.386,-3.63,84.857],
    'Leg': [-15.044,-8.9,4.064,-.884,7.218,82.84],
    'Leg.001': [.084,-6.9,4.064,14.244,9.235,82.84],
}
scene = bpy.context.scene
dg = bpy.context.evaluated_depsgraph_get()
factor = scene.unit_settings.scale_length * 100
errors = {}
if scene.unit_settings.system != 'METRIC' or abs(factor-1) > 1e-5:
    errors['units'] = 'Expected metric, 1 cm per unit'
for name,expected in BASE.items():
    obj = scene.objects.get(name)
    if not obj or obj.type != 'MESH':
        errors[name] = 'missing mesh'
        continue
    ev = obj.evaluated_get(dg)
    mesh = ev.to_mesh()
    try:
        if not mesh.vertices:
            errors[name] = 'empty mesh'
            continue
        coords = np.empty(3*len(mesh.vertices),dtype='f')
        mesh.vertices.foreach_get('co',coords)
        mw = np.asarray(ev.matrix_world)
        pts = (coords.reshape(-1,3) @ mw[:3,:3].T + mw[:3,3]) * factor
        actual = np.r_[pts.min(axis=0),pts.max(axis=0)]
        if not np.allclose(actual,expected,atol=.01,rtol=0):
            errors[name] = actual.round(4).tolist()
    finally:
        ev.to_mesh_clear()
print('C1_CHECK',json.dumps(dict(ok=not errors,targets=len(BASE),errors=errors),ensure_ascii=False))
if errors:
    raise RuntimeError('C1 neutral-pose measurements need review')
