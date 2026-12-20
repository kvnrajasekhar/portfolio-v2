import bpy, bmesh, json, os
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'dev_docs/character-repair/rajasekhar.original.glb'))
for obj in bpy.data.objects:
    if obj.type == 'MESH':
        bm = bmesh.new(); bm.from_mesh(obj.data)
        boundary = [e for e in bm.edges if e.is_boundary]
        print('DIAG', obj.name, 'verts', len(bm.verts), 'faces', len(bm.faces), 'boundary', len(boundary), 'nonmanifold', sum(not e.is_manifold for e in bm.edges))
        print('BOUNDS', [list(obj.matrix_world @ Vector(v)) for v in obj.bound_box])
        print('BOUNDARY_POINTS', [list(obj.matrix_world @ e.verts[0].co) for e in boundary][::max(1,len(boundary)//25)])
        print('GROUPS', [(g.index,g.name) for g in obj.vertex_groups])
        bm.free()
    if obj.type == 'ARMATURE':
        print('BONES', [(b.name, list(obj.matrix_world @ b.head_local)) for b in obj.data.bones if any(s in b.name for s in ['Hips','UpLeg','Spine','Leg','Head'])])
print('ACTIONS', [(a.name,list(a.frame_range)) for a in bpy.data.actions])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'dev_docs/character-repair/source.blend'))
