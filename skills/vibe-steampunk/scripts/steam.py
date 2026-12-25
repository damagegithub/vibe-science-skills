# Blender 5.2 | Steam engine cutaway | 30 poses per second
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
s.cycles.max_bounces=3;s.cycles.use_denoising=True
s.cycles.use_adaptive_sampling=False
try:s.cycles.denoiser='OPTIX' if s.cycles.device=='GPU' else 'OPENIMAGEDENOISE'
except:pass
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Day');s.world.color=(.044,.052,.083)

import bmesh
s.cycles.samples=24
s.cycles.glossy_bounces=2
s.cycles.seed=32
s.cycles.use_animated_seed=False
s.cycles.sample_clamp_indirect=2.7
s.cycles.blur_glossy=1.3
s.cycles.caustics_reflective=False
s.cycles.caustics_refractive=False
s.cycles.diffuse_bounces=1
s.render.use_motion_blur=True;s.render.motion_blur_shutter=.71
def linear(h):return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def mat(title,h,metal=0,rough=.34,glow=0):
    m=b.data.materials.new(title);m.use_nodes=True
    nt=m.node_tree;bs=nt.nodes.get('Principled BSDF')
    for k,val in [('Base Color',linear(h)),('Metallic',metal),('Roughness',rough),('Emission Color',linear(h)),('Emission Strength',glow)]:bs.inputs[k].default_value=val
    if metal:
        n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=78
        bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.14;bump.inputs['Distance'].default_value=.009
        nt.links.new(n.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    return m
def metal(name,light,mid,oxide,r0=.18,age=.62,patina=False):
    m=mat(name,light,.975,r0)
    nt=m.node_tree
    bs=nt.nodes.get('Principled BSDF')
    def node(t):return nt.nodes.new('ShaderNode'+t)
    def conn(f,s,t,p):nt.links.new(f.outputs[s],t.inputs[p])
    uv=node('TexCoord')
    def noise(freq,coord,pin,det):
        x=node('TexNoise')
        x.inputs['Scale'].default_value=freq;x.inputs['Detail'].default_value=det
        x.inputs['Roughness'].default_value=.61
        conn(coord,pin,x,'Vector')
        return x
    grime=noise(4.4,uv,'Object',5)
    comb=node('VectorMath');comb.operation='MULTIPLY'
    comb.inputs[1].default_value=(.37,1,6)
    conn(uv,'Object',comb,0)
    brush=noise(15,comb,'Vector',2)
    ramp=node('ValToRGB');ramp.color_ramp.interpolation='EASE'
    el=ramp.color_ramp.elements
    el[0].position=.24;el[0].color=linear(light)
    el[1].position=age+.13;el[1].color=linear(oxide)
    el.new(.49).color=linear(mid)
    el.new(age).color=linear(oxide)
    if patina:el.new(age+.052).color=linear('598578')
    conn(grime,'Fac',ramp,'Fac')
    mix=node('MixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.30
    conn(ramp,'Color',mix,1);conn(brush,'Fac',mix,2);conn(mix,'Color',bs,'Base Color')
    rough=node('MapRange');rough.clamp=True
    for j,k in enumerate([.38,.72,r0+.046,r0+.255]):rough.inputs[j+1].default_value=k
    conn(grime,'Fac',rough,0);conn(rough,'Result',bs,'Roughness')
    bump=node('Bump');bump.inputs['Distance'].default_value=.0012;bump.inputs['Strength'].default_value=.092
    conn(brush,'Fac',bump,'Height');conn(bump,'Normal',bs,'Normal')
    if 'Anisotropic IOR Level' in bs.inputs:bs.inputs['Anisotropic IOR Level'].default_value=.27
    return m
brass=metal('Brushed yellow brass','ffeaac','f4bc63','926336',.20,.705)
copper=metal('Hammered copper','ffbf89','eb8955','854331',.168,.69)
steel=metal('Nickel and silver steel','f6fbff','d2dadd','8a918f',.15,.74)
coal=metal('Blackened iron','515d66','37424c','1c2226',.275,.66)
teal=metal('Verdigris bronze','ba8655','895435','593729',.24,.547,True)
red=metal('Aged penny copper','ffb587','e88450','8a462a',.185,.597,True)
ivory=mat('Aged parchment','e3c789',0,.64)
orange=mat('Pressure amber','c56013',.1,.48,.515)
back=mat('Workshop','141a20',0,.85)
black=mat('Enamel black','10151b',.11,.31)
lamp=mat('Tungsten','ffb346',0,.34,4)
wood=mat('Mahogany','402316',.06,.41)
floor=metal('Forged table','463c36','2c2e32','161819',.36,.67)
iron=mat('Pipe insulation','40362f',.5,.55)
# Persistent cutaway. A fixed, gently textured copper liner lies behind
# the piston. Two shades of amber indicate relative pressure, never a blackout.
nt=orange.node_tree
nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputMaterial')
glow=nt.nodes.new('ShaderNodeEmission')
glow.inputs['Strength'].default_value=1
coord=nt.nodes.new('ShaderNodeTexCoord')
part=nt.nodes.new('ShaderNodeSeparateXYZ')
nt.links.new(coord.outputs['Generated'],part.inputs[0])
def mathnode(op,one,two):
    o=nt.nodes.new('ShaderNodeMath');o.operation=op
    for i,v in enumerate((one,two)):
        if isinstance(v,(int,float)):o.inputs[i].default_value=v
        else:nt.links.new(v,o.inputs[i])
    return o.outputs[0]
def animated(name):
    n=nt.nodes.new('ShaderNodeValue');n.label=name;return n.outputs[0]
divider=animated('Piston position')
drive=animated('Signed pressure')
offset=mathnode('SUBTRACT',part.outputs['X'],divider)
side=mathnode('MULTIPLY',offset,20)
side=mathnode('MINIMUM',1,mathnode('MAXIMUM',-1,side))
contrast=mathnode('MULTIPLY',side,drive)
ns=nt.nodes.new('ShaderNodeTexNoise')
ns.inputs['Scale'].default_value=3.8;ns.inputs['Detail'].default_value=1.6
nt.links.new(coord.outputs['Generated'],ns.inputs['Vector'])
# Shade the top and bottom of the bore continuously like an inset cylinder.
radius=mathnode('SUBTRACT',mathnode('MULTIPLY',part.outputs['Z'],2),1)
falloff=mathnode('MULTIPLY',radius,radius)
factor=mathnode('ADD',mathnode('ADD',.33,mathnode('MULTIPLY',contrast,.246)),mathnode('MULTIPLY',ns.outputs['Fac'],.49))
factor=mathnode('SUBTRACT',factor,mathnode('MULTIPLY',falloff,.414))
factor=mathnode('MAXIMUM',.018,mathnode('MINIMUM',factor,.995))
tint=nt.nodes.new('ShaderNodeMixRGB')
tint.inputs[1].default_value=(.135,.049,.021,1)
tint.inputs[2].default_value=(1.46,.557,.123,1)
nt.links.new(factor,tint.inputs[0]);nt.links.new(tint.outputs[0],glow.inputs[0]);nt.links.new(glow.outputs[0],out.inputs['Surface'])
X=(0,pi/2,0);Y=(pi/2,0,0);Z=(0,0,0)
def obj(me,loc,ma,rot=Z,par=None):
    o=b.data.objects.new(ma.name if ma else 'Rig',me);s.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;o.parent=par
    if ma:o.data.materials.append(ma)
    return o
def geom(bm,loc,ma,rot=Z,par=None,be=.02):
    me=b.data.meshes.new(ma.name);bm.to_mesh(me);bm.free();o=obj(me,loc,ma,rot,par)
    if be:
        mod=o.modifiers.new('Machined edges','BEVEL');mod.width=be;mod.segments=3;mod.harden_normals=True
    return o
def bar(pos,whd,ma,rot=Z,par=None,be=.022):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:v.co=Vector([v.co[i]*whd[i] for i in range(3)])
    return geom(bm,pos,ma,rot,par,be)
def cyl(pos,r,h,ma,rot=Z,par=None,n=64,be=.014):
    bm=bmesh.new();bmesh.ops.create_cone(bm,segments=n,radius1=r,radius2=r,depth=h,cap_ends=True)
    for f in bm.faces:f.smooth=len(f.verts)==4
    return geom(bm,pos,ma,rot,par,min(h/3,r/3,be))
def ball(pos,sc,ma,par=None):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=32,v_segments=16,radius=1)
    for f in bm.faces:f.smooth=True
    o=geom(bm,pos,ma,Z,par,0);o.scale=sc;return o
def hoop(pos,r,wire,ma,rot=Y,par=None,pts=None,loop=True):
    cu=b.data.curves.new('Pipe','CURVE');cu.dimensions='3D';cu.bevel_depth=wire;cu.bevel_resolution=4;cu.use_fill_caps=True
    if pts is None:pts=[(r*cos(i*pi/192),r*sin(i*pi/192),0) for i in range(384)]
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=loop
    for a,p in zip(sp.points,pts):a.co=(*p,1)
    return obj(cu,pos,ma,rot,par)
def pipe(pts,r=.06,ma=copper):return hoop(Z,0,r,ma,Z,None,pts,False)
def elbow(x,y,z,w,h,r):
    d=1 if w>0 else -1
    pipe([(x,y,z)]+[(x+d*r*(1-cos(i*pi/32)),y,z+h-r+r*sin(i*pi/32)) for i in range(17)]+[(x+w,y,z+h)],r*.42)
    for i in [.16,.25]:cyl((x,y,z+i),r*.58,.05,brass)
# Paneled workshop with frosted clerestory and amber inspection lamps
bar((0,0,-.25),(80,60,.32),floor)
bar((0,5,6),(60,.4,16),back)
for x in range(-6,7):
    bar((x*1.96,4.57,3),(.086,.16,7),coal)
    for j in range(2):
        cyl((x*1.96+.22+j*.135,4.29,3),.047+.019*j,7,iron)
        for z in [1,3,5]:cyl((x*1.96+.22+j*.135,4.29,z),.079+.015*j,.07,iron)
for z in [.1,1.12,4.65,5.46]:bar((0,4.33,z),(20,.12,.14),coal)
for x,z in [(-4.26,3.45),(3.68,4.38),(-.27,3.76)]:
    cyl((x,3.35,z+1.72),.027,3.18,coal)
    cyl((x,3.35,z+.25),.245,.102,teal)
    ball((x,3.35,z),(.104,.104,.226),lamp)
    for j in range(5):
        a=j*2*pi/5;cyl((x+.137*cos(a),3.35+.137*sin(a),z),.014,.47,coal)
    cyl((x,3.35,z-.244),.159,.049,teal)
    b.ops.object.light_add(type='POINT',location=(x,3.49,z))
    li=b.context.object;li.data.energy=29;li.data.color=(1,.455,.115);li.data.shadow_soft_size=.45
# Antique foundry detail
for x in [4.21,-4.66]:
    cyl((x,2.81,2.65),.085,6.1,iron)
    for z in [.85,2.4,3.70]:cyl((x,2.81,z),.118,.12,iron)
for z,sz,ma in [(0,6.32,coal),(.105,6.23,brass),(.255,6.14,wood),(.402,6.17,brass),(.49,6.06,coal)]:
    bar((0,.22,z),(sz,sz-3.68,.25 if z==.255 else .1),ma,be=.045)
for x in [-2.87,2.87]:
    for y in [-.8,1.18]:cyl((x,y,.58),.094,.095,brass,n=6)
# rear boiler and safety chimney
for x,y,H,r in [(-2.04,.68,3.08,.612),(-.81,.85,2.75,.455)]:
    cyl((x,y,(H+.54)/2),r,H-.54,teal)
    ball((x,y,H),(r,r,.37),copper)
    for z in [.66,1,H-.5,H-.08,H+.01]:
        cyl((x,y,z),r+.045,.066,brass)
    for i in range(18):
        a=i*pi/9
        ball((x+r*cos(a),y+r*sin(a),H-.267),(.038,)*3,brass)
    cyl((x,y,H+.44),.151,.36,copper);cyl((x,y,H+.595),.206,.09,brass);cyl((x,y,H+.644),.142,.012,coal)
elbow(-2.86,.72,.6,1.06,2.22,.218)
elbow(-.16,.61,.64,-.74,1.64,.19)
for j in range(3):
    x=-2.71+j*.14
    elbow(x,-.135,.55,.63,1.79+j*.183,.117)
# pressure dial
g=(-1.76,-.221,2.91)
dial=obj(None,g,None)
for k,(r,y,ma) in enumerate([(.567,0,coal),(.543,-.082,brass),(.466,-.162,ivory)]):cyl((0,y,0),r,.165,ma,Y,dial)
hoop((0,-.22,0),.477,.032,brass,Y,dial)
for i in range(33):
    a=(-.75+i*1.5/32)*pi
    bar((.377*sin(a),-.251,.377*cos(a)),(.016,.016,.089 if i%4==0 else .04),red if i>25 else coal,(0,a,0),dial,.004)
needle=obj(None,(0,-.28,0),None,par=dial)
bar((0,0,.116),(.024,.021,.41),black,par=needle)
cyl((0,-.306,0),.074,.063,brass,Y,dial)
# Radial guilloche rings and silk-screened register
for r,w,ma in [(.435,.004,teal),(.306,.002,coal),(.167,.003,brass)]:
    hoop((0,-.248,0),r,w,ma,Y,dial)
def lettering(txt,pos,par,size,ma):
    cu=b.data.curves.new('Engraved type','FONT');cu.body=txt;cu.align_x='CENTER';cu.align_y='CENTER';cu.size=size;cu.extrude=.0013
    return obj(cu,pos,ma,Y,par)
for i in range(9):
    a=(-.75+1.5*i/8)*pi
    lettering(str(i),(.257*sin(a),-.252,.257*cos(a)),dial,.079,black)
lettering("BAR",(0,-.253,-.192),dial,.058,black)
# Steam chest bolster, brass retaining straps, inset wear rings
for x in [-2.04,-.81]:
    y,r,h=(.68,.612,3.08) if x==-2.04 else (.85,.455,2.75)
    for z in [h-.674,h-.588,h-.429,h-.153]:
        hoop((x,y,z),r+.002,.013,copper,Z)
    for z in [h+.477,h+.533]:cyl((x,y,z),.155,.022,teal)
for i in range(32):
    x=-2.81+5.62*i/31
    cyl((x,-1.018,.25),.023,.038,brass,Y,n=12)
for x in [-2.87,2.87]:
    for y in [-.8,1.18]:
        cyl((x,y,.637),.062,.039,steel,n=6)
        bar((x,y,.66),(.107,.014,.008),black,be=.002)
# engine
H=1.93;C=1.37;D=-.444
for x in [-2.36,-1.12,1.37]:
    bar((x,.08,1.04),(.349,.444,1.044),teal)
    for z in [.65,.78,1.35]:bar((x,.08,z),(.468,.54,.092),brass)
for x in [-2.57,-.92]:
    cyl((x,D,H),.511,.135,brass,X)
    cyl((x+.09,D,H),.562,.083,copper,X)
    for j in range(12):
        a=j*pi/6;cyl((x+.155,D+.471*sin(a),H+.471*cos(a)),.051,.067,brass,X,n=6)
bar((-1.732,D+.232,H),(1.535,.27,.857),coal)
for q in [-1,1]:
    for j in range(3):
        bar((-1.73,D,H+q*(.389+j*.061)),(1.52,.819,.065),[steel,teal,brass][j])
    for j in range(8):cyl((-2.358+j*.182,D-.423,H+q*.452),.029,.049,brass,Y,n=6)
# copper spoked flywheel
wheel=obj(None,(C,.067,H),None)
for r,w,ma in [(1.218,.125,red),(1.328,.042,brass),(1.178,.035,brass),(1.252,.03,copper),(.308,.038,brass)]:
    hoop((0,-.091,0),r,w,ma,Y,wheel)
for i in range(10):
    a=i*pi/5
    bar((.692*cos(a),0,.692*sin(a)),(1.077,.154,.145),red,(0,-a,0),wheel,.048)
    bar((.692*cos(a),-.074,.692*sin(a)),(.875,.022,.036),brass,(0,-a,0),wheel,.01)
    cyl((1.246*cos(a),-.216,1.246*sin(a)),.046,.028,brass,Y,wheel,6)
    cyl((.254*cos(a),-.242,.254*sin(a)),.035,.068,brass,Y,wheel,6)
for r,y,ma in [(.316,-.11,teal),(.21,-.218,brass),(.139,-.34,coal)]:cyl((0,y,0),r,.26,ma,Y,wheel)
# Each spoke has a turned collar, an exposed hex nut and an inlaid iron stripe
for i in range(10):
    a=i*pi/5
    for radius in [.358,1.061]:
        cyl((radius*cos(a),0,radius*sin(a)),.109,.061,brass,(0,pi/2-a,0),wheel)
    cyl((1.224*cos(a),-.225,1.224*sin(a)),.052,.03,coal,Y,wheel)
    cyl((1.224*cos(a),-.251,1.224*sin(a)),.035,.041,steel,Y,wheel,n=6)
    bar((.716*cos(a),-.077,.716*sin(a)),(.624,.026,.042),teal,(0,-a,0),wheel,.007)
for r in [1.186,1.280]:hoop((0,-.205,0),r,.011,brass,Y,wheel)
R=.503;L=1.549
bar((R/2,-.445,0),(.704,.14,.206),copper,par=wheel,be=.067)
cyl((R,-.55,0),.135,.4,brass,Y,wheel)
rod=obj(None,(0,0,H),None)
bar((L/2,0,0),(L,.102,.16),steel,par=rod,be=.035)
bar((L/2,-.051,0),(L-.31,.017,.069),coal,par=rod)
for x in [0,L]:
    for r,y,ma in [(.166,0,steel),(.122,-.047,coal),(.081,-.077,brass)]:
        cyl((x,y,0),r,.14,ma,Y,rod)
slider=obj(None,(0,D,H),None)
cyl((-.811,0,0),.068,1.71,steel,X,slider)
for x,ma in [(-1.65,copper),(-1.722,steel),(-1.578,brass)]:
    cyl((x,0,0),.364,.074,ma,X,slider)
cyl((0,0,0),.11,.28,steel,Y,slider)
bore_left,bore_right=-2.449,-.956
pressure=bar(((bore_left+bore_right)*.5,D+.073,H),(bore_right-bore_left,.024,.66),orange)
pressure.visible_glossy=False
pressure.visible_diffuse=False
for z in [H-.214,H+.214]:bar((-.163,-.296,z),(1.24,.157,.067),steel)
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
# Controlled cool and amber reflections in long black gaps
for loc,en,w,h,co in [
    ((-4,-4.4,6.3),682,1.85,6.2,(1,.84,.67)),
    ((4.44,-1.71,4.5),570,1.38,5,(.57,.765,1)),
    ((.65,2.36,5.4),931,5,1.18,(1,.72,.44)),
    ((-.4,-4.6,2),107,3.5,.91,(1,.88,.74)),
    ((-3.84,1.49,2.37),212,.84,3,(.58,.76,1))]:
    b.ops.object.light_add(type='AREA',location=loc)
    o=b.context.object;point(o,(0,0,1.7));o.data.energy=en;o.data.color=co;o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h
b.ops.object.camera_add();cam=b.context.object;s.camera=cam;cam.data.lens=59.5
cam.data.dof.use_dof=True;cam.data.dof.aperture_fstop=2.5
def ease(t):
    t=min(1,max(0,t));return t*t*(3-2*t)
def key(o,name):o.keyframe_insert(data_path=name,frame=frame)
cyl((-.16,.61,.542),.126,.13,brass)
for frame in range(1,301):
    t=(frame-1)/30;a=t*2.69+.42
    wheel.rotation_euler.y=-a;key(wheel,'rotation_euler')
    needle.rotation_euler.y=.45+.47*sin(a*2);key(needle,'rotation_euler')
    px=C+R*cos(a);dz=R*sin(a);sx=px-sqrt(L**2-dz**2)
    slider.location.x=sx;key(slider,'location')
    rod.location=(sx,-.612,H);rod.rotation_euler.y=-math.atan2(dz,px-sx);key(rod,'location');key(rod,'rotation_euler')
    piston=sx-1.65
    assert -2.36<piston<-1.24 and abs(math.hypot(px-sx,dz)-L)<1e-5
    divider.default_value=(piston-bore_left)/(bore_right-bore_left)
    drive.default_value=math.tanh(1.75*sin(a))
    key(divider,'default_value');key(drive,'default_value')
    zoom=ease((t-1.1)/1.75)-ease((t-6.6)/2.11)
    slide=ease((t-3.03)/3.06)
    target=Vector((zoom*(-1.44+2.39*slide),-.49*zoom,1.98-.04*zoom))
    cam.location=target+Vector((2.53*cos(t*.59)*(1-.72*zoom),-11.56+6.29*zoom,3.23-2.51*zoom))
    point(cam,target);cam.data.dof.focus_distance=(cam.location-target).length-.26
    key(cam,'location');key(cam,'rotation_euler');key(cam.data.dof,'focus_distance')
s.frame_set(1);b.context.preferences.filepaths.save_version=0
wheel.name='Flywheel assembly';slider.name='Piston slider';rod.name='Connecting rod';pressure.name='Power stroke indicator'
# Project stack into image space for the post-render steam plume.
from bpy_extras.object_utils import world_to_camera_view
import json
points=[]
for f in range(1,301):
    s.frame_set(f)
    a=world_to_camera_view(s,cam,Vector((-2.04,.68,3.724)))
    z=world_to_camera_view(s,cam,Vector((-2.04,.68,4.724)))
    points.append([round(a.x*1080,3),round((1-a.y)*1080,3),round((z.y-a.y)*1080,3)])
(root/'stack.json').write_text(json.dumps(points),encoding='utf-8')
s.frame_set(1)
if sys.argv[-1]=='probe':
    s.render.filepath=str(root/'probe'/'f')
    for f in (1,2,13,14,99,100,101,102,103,104,182,183,184,275):
        s.frame_set(f);s.render.filepath=str(root/'probe'/f'f{f:04}.png');b.ops.render.render(write_still=True)
elif sys.argv[-1]=='test':
    s.render.resolution_percentage=48
    for f in (1,95,175,273):
        s.frame_set(f);s.render.filepath=str(root/f'hero{f}.png');b.ops.render.render(write_still=True)
else:
    s.render.filepath='//frames/f';b.ops.wm.save_as_mainfile(filepath=str(root/'steam.blend'))
    s.render.filepath=str(root/'frames'/'f');b.ops.render.render(animation=True)
