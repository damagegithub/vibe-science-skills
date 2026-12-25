"""Reopen the generated project and numerically check animation and materials."""
import bpy, json, math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
root=Path(__file__).resolve().parent
s=bpy.context.scene
assert s.frame_start==1 and s.frame_end==300
assert s.render.resolution_percentage==100
assert s.render.resolution_x==s.render.resolution_y==1080 and s.render.fps==30
assert s.render.engine=='CYCLES' and s.cycles.device in {'CPU','GPU'}
wheel=s.objects['Flywheel assembly']
rod=s.objects['Connecting rod']
slider=s.objects['Piston slider']
indicator=s.objects['Power stroke indicator']
stack=json.loads((root/'stack.json').read_text())
assert len(stack)==300
materials={}
for key in ['Aged penny copper','Brushed yellow brass','Verdigris bronze','Nickel and silver steel','Hammered copper']:
    mat=bpy.data.materials[key]
    shader=mat.node_tree.nodes.get('Principled BSDF')
    materials[key]=round(shader.inputs['Metallic'].default_value,4)
    assert materials[key]>.95 and shader.inputs['Roughness'].is_linked
    assert shader.inputs['Normal'].is_linked and shader.inputs['Base Color'].is_linked
xpositions=[];error=[];tracking=[]
for f in range(1,301):
    s.frame_set(f)
    point=wheel.matrix_world@Vector((.503,0,0))
    end=rod.matrix_world@Vector((1.549,0,0))
    pivot=slider.matrix_world.translation
    anchor=rod.matrix_world.translation
    error.extend([math.hypot(end.x-point.x,end.z-point.z),math.hypot(anchor.x-pivot.x,anchor.z-pivot.z),abs(math.hypot(point.x-pivot.x,point.z-pivot.z)-1.549)])
    piston=pivot.x-1.65
    assert -2.36<piston<-1.24
    xpositions.append(piston)
    moving_left=point.z>1.93
    nt=indicator.data.materials[0].node_tree
    dv={n.label:n.outputs[0].default_value for n in nt.nodes if n.type=='VALUE'}
    assert (dv['Signed pressure']>0)==moving_left
    assert abs(dv['Piston position']*1.493-2.449-piston)<.0001
    if f>1:assert abs(dv['Signed pressure']-last)<.158
    last=dv['Signed pressure']
    p=world_to_camera_view(s,s.camera,Vector((-2.04,.68,3.724)))
    x,y,scale=stack[f-1]
    tracking.append(math.hypot(x-1080*p.x,y-1080*(1-p.y)))
assert max(error)<.00001
assert max(tracking)<.01
assert abs(max(xpositions)-min(xpositions)-1.006)<.001
report={'frames':300,'objects':len(s.objects),'samples':s.cycles.samples,'materials':materials,'max_xz_joint_error':max(error),'max_stack_tracking_error_px':max(tracking),'sampled_stroke':max(xpositions)-min(xpositions),'piston_x_bounds':[min(xpositions),max(xpositions)]}
(root/'checks.json').write_text(json.dumps(report,indent=2))
print(report)
