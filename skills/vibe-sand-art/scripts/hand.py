# Overhead light-table hand poses / Blender 5.2
import bpy as b, math, sys, random
from pathlib import Path
from math import sin,cos,pi,exp,radians,sqrt
from mathutils import Vector
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type='OPTIX';prefs.refresh_devices()
    for d in prefs.devices:d.use=d.type=='OPTIX'
    if any(d.use for d in prefs.devices):s.cycles.device='GPU'
except (ValueError,TypeError):pass
s.render.resolution_x=s.render.resolution_y=1080
s.render.resolution_percentage=100
s.render.fps=30;s.frame_start=1;s.frame_end=300
s.render.use_persistent_data=True;s.render.use_motion_blur=False
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.cycles.samples=9;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=2;s.cycles.use_denoising=True
s.cycles.use_adaptive_sampling=False
try:s.cycles.denoiser='OPTIX' if s.cycles.device=='GPU' else 'OPENIMAGEDENOISE'
except:pass
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Day');s.world.color=(.19,.22,.33)

import bmesh
s.render.image_settings.color_mode='RGBA';s.render.film_transparent=True
s.render.resolution_x=576;s.render.resolution_y=1560
s.world.color=(.002,.0008,.0003)
s.cycles.samples=6;s.cycles.max_bounces=2
def mat(h,v):
    m=b.data.materials.new(h);m.use_nodes=True
    n=m.node_tree;bs=n.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*v,1);bs.inputs['Roughness'].default_value=.64
    ns=n.nodes.new('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=183
    bm=n.nodes.new('ShaderNodeBump');bm.inputs['Strength'].default_value=.32;bm.inputs['Distance'].default_value=.0009
    n.links.new(ns.outputs['Fac'],bm.inputs['Height']);n.links.new(bm.outputs['Normal'],bs.inputs['Normal'])
    return m
skin=mat('Skin',(.185,.056,.023));nail=mat('Nails',(.32,.14,.083))
def pos(x,y,z):return Vector((x/100,-y/100,z/100))
b.ops.object.camera_add(location=pos(24,688,1800))
cam=b.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=15.6
for p,en,size,c in [((-320,0,-87),487,3,(1,.54,.14)),((290,190,-122),333,4,(1,.45,.175)),((-148,-175,328),25,4,(1,.62,.39)),((10,390,430),8,4,(1,.68,.46))]:
    b.ops.object.light_add(type='AREA',location=pos(*p))
    o=b.context.object;o.rotation_euler=(pos(0,200,55)-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.energy=en;o.data.color=c;o.data.size=size
obj=[]
def hand(k):
    for ob in obj:b.data.objects.remove(ob,do_unlink=True)
    obj.clear()
    vs=[];fs=[]
    def tube(rows):
        start=len(vs);N=32
        for j,(x,y,z,r,h) in enumerate(rows):
            c=pos(x,y,z)
            d=(pos(*rows[min(j+1,len(rows)-1)][:3])-pos(*rows[max(0,j-1)][:3])).normalized()
            a=Vector((1,0,0));a=(a-d.dot(a)*d).normalized();u=d.cross(a)
            for n in range(N):
                t=2*pi*n/N;vs.append(c+(a*r*cos(t)+u*h*sin(t))*.01)
                if j:
                    i=start+j*N+n;l=start+j*N+(n+1)%N
                    fs.append((i-N,l-N,l,i))
        fs.append(tuple(start+n for n in reversed(range(N))))
        fs.append(tuple(len(vs)-N+n for n in range(N)))
    def finger(x,y,z,a,w,l,bend,shift):
        rows=[]
        for u,r in [(0,1.15),(.12,1.14),(.29,1.03),(.42,1.09),(.5,1.0),(.63,.86),(.71,.92),(.78,.84),(.885,.815),(.934,.73),(.971,.54),(.996,.23),(1,.04)]:
            if u:
                tilt=a+bend*max(0,min(1,(u-.29)/.64));dist=(u-prev)*l
                y-=cos(tilt)*dist;z+=sin(tilt)*dist;x+=shift*(u-prev)
            rows.append((x,y,z,w*r,.879*w*r));prev=u
        tube(rows)
        if (a+bend)>-1.22:
            cn=Vector(rows[-5][:3])*.40+Vector(rows[-6][:3])*.60
            b.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,location=pos(*cn)+Vector((0,-sin(tilt),cos(tilt)))*w*.0066)
            o=b.context.object;obj.append(o);o.scale=(w*.00565,w*.00712,.023);o.rotation_euler=(tilt,0,shift/l)
            o.data.materials.append(nail)
            for f in o.data.polygons:f.use_smooth=True
        return rows[-1][:3]
    # From the wrist to the palm. Low z at the tip of the extended index.
    lift=k*51
    tube([(59,1488,255,164,119),(60,900,181,142,116),(63,664,129,118,91),(61,514,100,95,74),(61,411,83,78,58),(62,369,78,75,51),(65,341,78,82,51),(69,303,75+lift*.16,96,54),(71,254,72+lift*.37,107,52),(72,205,64+lift*.78,108,46),(68,169,60+lift,96,39),(60,154,61+lift,82,31),(56,142,62+lift,45,23)])
    for i,(x,y,ww) in enumerate([(0,170,31),(48,164,32),(99,177,31),(144,198,24)]):
        tube([(x+11,y+87,65+lift*.4,ww,31),(x+4,y+49,65+lift*.7,ww+2,32),(x,y+10,62+lift,ww,28),(x,y-12,62+lift,ww*.76,21),(x,y-24,59+lift,ww*.34,13)])
    a=math.asin((18-64-lift)/167)
    x0,y0,z0=finger(-1,172,64+lift,a,23,167,0,1)
    for i,(x,y,w,l,shift) in enumerate([(50,163,23.3,181,17),(101,172,21.7,168,43),(145,196,18.5,130,55)]):
        a=-.263-.69*k
        finger(x,y,65+lift,a,w,l,-k*(1.85+i*.08),shift*(1-.87*k))
    tube([ (40,295,57,53,37),(-11,268,52,47,38),(-53+16*k,235,54,38,39),(-79+23*k,211,47,32,34),(-100+32*k,191,43,29,31),(-109+35*k,175,42,25,27),(-119+52*k,154,41,24,24),(-124+60*k,140,39,20,20),(-126+62*k,132,38,12,13),(-126+62*k,129,38,3,3)])
    me=b.data.meshes.new('Hand');me.from_pydata(vs,[],fs);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
    o=b.data.objects.new('Hand',me);obj.append(o);s.collection.objects.link(o)
    b.context.view_layer.objects.active=o
    o.data.remesh_voxel_size=.032
    b.ops.object.voxel_remesh()
    sm=o.modifiers.new('Skin','SMOOTH');sm.factor=.72;sm.iterations=5
    o.data.materials.append(skin)
    for f in o.data.polygons:f.use_smooth=True
    print('Anchor:',k,x0,y0,z0)
for j in ([0,6,12] if sys.argv[-1]=='test' else range(13)):
    hand(j/12)
    s.render.filepath=str(root/'poses'/f'h{j}.png');b.ops.render.render(write_still=True)
