"""Inspect the saved project without rendering."""
import bpy as b
import json, math, pathlib
s=b.context.scene
assert s.frame_start==1 and s.frame_end==120 and s.render.fps==12
assert s.render.resolution_x==s.render.resolution_y==1080
assert s.render.resolution_percentage==100
assert s.cycles.device in {'CPU','GPU'}
assert s.camera and s.camera.data.dof.use_dof
def group(prefix):
    return [o for o in s.objects if o.name.startswith(prefix)]
assert len(group("Segment"))==12
assert len(group("Fore wing"))==len(group("Hind wing"))==2
for name in ['Egg','Chrysalis','Larva','Monarch']:
    assert s.objects[name].animation_data
poses={}
for f in (1,16,33,55,67,78,82,88,91,97,99,101,106,112,117,120):
    s.frame_set(f)
    o=s.objects['Monarch']
    w0=s.objects['Fore wing']
    tip=w0.matrix_world @ __import__('mathutils').Vector((3.2,2.3,0))
    poses[f]=dict(angle=round(math.degrees(w0.rotation_euler.y),2),wingtip=[round(a,3) for a in tip],adult_scale=round(o.scale.x,3),camera=[round(a,3) for a in s.camera.location])
assert max(a['angle'] for a in poses.values())-min(a['angle'] for a in poses.values())>40
assert max(a['wingtip'][2] for a in poses.values())>4
stats=dict(render=s.render.engine,samples=s.cycles.samples,objects=len(s.objects),shapes=len(group("Card")),flowers=len(group("Blossom")),paper_leaves=len(group("Folded leaf")),poses=poses)
pathlib.Path(__file__).with_name("scene_check.json").write_text(json.dumps(stats,indent=2),encoding='utf-8')
print('Checked',stats['shapes'],'paper shapes and',stats['flowers'],'flowers')
