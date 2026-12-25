# Blender 5.2 | paper theatre | 12 poses per second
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
s.render.fps=12;s.frame_start=1;s.frame_end=120
s.render.use_persistent_data=True;s.render.use_motion_blur=False
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.cycles.samples=7;s.cycles.max_bounces=3;s.cycles.diffuse_bounces=2;s.cycles.use_denoising=True
s.cycles.use_adaptive_sampling=False
try:s.cycles.denoiser='OPTIX' if s.cycles.device=='GPU' else 'OPENIMAGEDENOISE'
except:pass
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Day');s.world.color=(.35,.42,.48)

from math import tau
import re
random.seed(87)
rand=random.uniform
choice=random.choice
m=b.data.materials.new("Matte paper")
m.use_nodes=True
nt=m.node_tree
bs=nt.nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.92
info=nt.nodes.new('ShaderNodeObjectInfo')
nt.links.new(info.outputs['Color'],bs.inputs['Base Color'])
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Scale'].default_value=175
noise.inputs['Detail'].default_value=2
bump=nt.nodes.new('ShaderNodeBump')
bump.inputs['Distance'].default_value=.03
bump.inputs['Strength'].default_value=.32
nt.links.new(noise.outputs['Fac'],bump.inputs['Height'])
nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
N='0b2537';W='fff4cb';Y='ffb513';R='eb2d15';A='ff6810';F='ff7480';M='79c322';G='009779';D='01635f';L='ffe876'
def obj(name,par=None,x=0,y=0,z=0,a=0,size=1,data=None):
    o=b.data.objects.new(name,data);s.collection.objects.link(o)
    o.parent=par;o.location=(x/100,y/100,z/100);o.rotation_euler.z=radians(a);o.scale=(size,)*3
    return o
def path(d):
    if type(d)!=str:return d
    it=iter(re.findall('[MQL]|-?[0-9]+',d));pts=[]
    def pair():return Vector((int(next(it)),int(next(it))))
    for cmd in it:
        if cmd=='Q':
            a=pts[-1];h=pair();e=pair()
            for j in range(1,10):
                t=j/9;pts.append(a*(1-t)**2+h*2*t*(1-t)+e*t*t)
        else:pts.append(pair())
    return pts
def cut(par,d,z,c,thick=2,line=0):
    cu=b.data.curves.new('Cutout','CURVE')
    cu.dimensions='3D' if line else '2D'
    cu.bevel_depth=(line if line else .56)/100
    cu.bevel_resolution=1
    if not line:cu.fill_mode='BOTH';cu.extrude=thick/200
    pts=path(d)
    sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
    for u,(x,y) in zip(sp.points,pts):u.co=(x/100,y/100,0,1)
    sp.use_cyclic_u=not line
    o=obj("Card",par,z=z,data=cu);cu.materials.append(m)
    o.color=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    return o
def oval(o,x,y,z,r,c,h=None):
    return cut(o,[(x+r*cos(i*tau/36),y+(h or r)*sin(i*tau/36)) for i in range(36)],z,c)
def twig(o,d,z,c,w=2):return cut(o,d,z,c,line=w)
def leaf(o,x,y,z,a,size,c):
    u=obj('Folded leaf',o,x,y,z,a,size)
    for q in [-1,1]:
        v=obj('Fold',u);v.scale.x=q;v.rotation_euler.y=-q*.44
        cut(v,'M0 0 Q-4 92 0 171 Q107 64 0 0',0,c)
        for i in range(3):twig(v,[(0,18+31*i),(33,58+28*i)],2,'b5d66b',1.4)
    return u
def flower(o,x,y,z,a,size,c,n):
    u=obj('Blossom',o,x,y,z,a,size)
    u.rotation_euler.x=rand(-.26,.27)
    for i in range(n):
        v=obj('Petal',u,0,0,1.7*i,360*i/n);v.rotation_euler.x=.34+.115*sin(i*4)
        cut(v,'M0 0 Q-67 73 -28 98 Q-11 108 0 99 Q22 116 35 90 Q52 53 0 0',0,c)
        cut(v,'M0 9 L-14 69 L0 54 L12 75',3,Y if c!=Y else A)
    oval(u,0,0,23,30,'a0391a');oval(u,0,0,27,26,Y)
    for i in range(11):oval(u,19*cos(tau*i/11),19*sin(tau*i/11),31,3,L)
    return u
stage=obj('Botanical stage')
cut(stage,[(-930,-930),(930,-930),(930,930),(-930,930)],-192,'ffe699')
# Alternating banks of cut-paper hills
for j in range(5):
    cut(stage,[(-850,-850),(850,-850)]+[(x,-95-69*j+74*sin(x*.006+3.4*j)) for x in range(850,-851,-20)],-168+22*j,['ffbc54','f28344','7bc39d',G,D][j])
oval(stage,191,249,-180,108,'fffbc8')
for i in range(3):
    x=[-245,20,237][i];y=[204,285,132][i]
    cut(stage,'M-96 0 Q-108 42 -50 41 Q8 127 49 32 Q105 40 98 0',-150+i*7,W).location=(x/100,y/100,(-150+i*7)/100)
# Curved scallop arches
for j,c in enumerate(['72c38c','29a786',D,'154453']):
    r=422+j*28
    d=[(-785,-780),(785,-780),(785,780),(-785,780),(-785,0)]
    d+=[((r+8*sin(i*tau/8))*cos(pi-i*tau/280),(r+8*sin(i*tau/8))*sin(pi-i*tau/280)) for i in range(281)]
    d+=[(-785,0)]
    cut(stage,d,-102+j*20,c)
for j in range(46):
    a=j*tau/46;r=rand(498,626)
    u=leaf(stage,r*cos(a),r*sin(a),rand(-37,0),90+j*360/46+rand(-42,42),rand(.7,1.57),choice([D,G,'359e49',M,'4abfa0']))
for j in range(25):
    a=(j+.4)*tau/25;r=rand(500,574)
    leaf(stage,r*cos(a),r*sin(a),55,90+(j+.4)*360/25+rand(-57,57),rand(.6,1.27),choice([G,'25956a','81b32e','055458']))
for i,(x,y,r,c) in enumerate([(-422,376,1.13,R),(-440,132,.54,W),(-307,450,.57,A),(-460,-228,.8,F),(-358,-411,1.25,Y),(-172,-457,.53,W),(111,-429,.74,R),(414,-400,1.37,R),(461,-178,.48,Y),(412,181,.88,A),(345,410,.99,W),(460,366,.63,F),(-120,447,.48,W)]):
    flower(stage,x,y,130+i*2,19*i,r,c,7+i%3)
for i in range(29):
    a=i*tau/29;r=rand(435,483)
    for j in range(3):oval(stage,r*cos(a)+rand(-24,24),r*sin(a)+rand(-22,22),27+5*j,rand(5,15),choice([W,Y,F]))
# The host leaf
host=obj('Milkweed')
cut(host,'M-470 -48 Q-204 74 112 27 Q334 6 410 81 Q303 -107 65 -139 Q-213 -186 -470 -48',0,M,7)
v=cut(host,'M-464 -48 Q0 -65 409 81 Q287 -113 65 -140 Q-211 -186 -464 -48',4,'269c4c')
twig(host,'M-565 -62 Q140 -49 407 80',10,'b4e445',5)
for i in range(7):
    x=-315+i*81
    twig(host,[(x,-50+1.6e-4*(x+299)**2),(x+50,-99+1.6e-4*(x+230)**2)],8,'9fcd4b',2)
egg=obj('Egg',host,0,120,25)
lo=obj('Lower',egg);hi=obj('Upper',egg)
for q,o in [(1,hi),(-1,lo)]:
    o.scale.y=q
    cut(o,[(x,h*q) for x,h in [(-83,0),(-55,24),(-22,-3),(1,26),(31,6),(59,28),(83,0)]]+[(83*cos(j*pi/35),108*sin(j*pi/35)) for j in range(1,35)],0,W,8)
    for j in range(-2,3):twig(o,[(j*27,8),(j*23,64),(j*11,92)],7,'e9c163',2)
larva=obj('Larva',host,0,0,58)
parts=[]
for j in range(12):
    u=obj('Segment',larva);parts.append(u)
    oval(u,0,0,0,49,N,61);oval(u,6,0,4,34,Y,57);oval(u,17,0,8,27,W,53)
    if j in (0,2,3,4,5,9,10,11):twig(u,[(0,-26),(6,-66),(20,-68)],0,N,7)
    if j in (1,10):
        q=1 if j==10 else -1
        twig(u,[(0,34),(14*q,94),(41*q,119)],9,N,5)
head=obj('Head',parts[-1],38,1,20)
oval(head,0,0,0,56,N)
oval(head,14,11,4,13,W,17);oval(head,19,14,8,7,N,10)
twig(head,'M6 -18 Q21 -33 30 -15',7,W,2)
branch=obj('Tree')
twig(branch,'M-620 108 Q-169 -53 208 25 Q524 79 627 -2',0,'79402b',23)
for j,(x,a) in enumerate([(-243,131),(-178,45),(246,-146),(283,-61),(212,134)]):
    leaf(branch,x,15 if x<0 else 41,23+j*6,a,1.14,M if j%2 else G)
twig(branch,[(0,8),(0,-68)],6,W,6)
pupa=obj('Chrysalis',branch,0,-33,39)
for q in [-1,1]:
    u=obj('Shell',pupa);u.scale.x=q
    cut(u,'M0 0 Q5 -42 64 -78 Q145 -120 105 -247 Q110 -397 0 -402',0,'40b580',7)
    cut(u,'M0 -397 L6 -218 Q72 -225 103 -204 Q68 -353 0 -397',6,D)
    cut(u,'M13 -368 L19 -236 L86 -226',11,G)
    for j in range(4):twig(u,[(0,-84-29*j),(54+j*17,-63-32*j)],8,D,3)
    for j in range(6):oval(u,j*17+9,-204+j*j*.9,9,6,Y)

# Four independent wing panels with raised cells and cut paper veins
butterfly=obj('Monarch')
wings=[]
for q in [-1,1]:
    side=obj('Left' if q<0 else 'Right',butterfly)
    side.scale.x=q
    lower=obj('Hind wing',side);upper=obj('Fore wing',side,z=29)
    wings.append((lower,upper))
    cut(lower,'M4 24 Q177 88 272 -16 Q300 -55 267 -96 Q270 -128 234 -148 Q219 -190 178 -189 Q139 -229 99 -203 Q13 -205 4 24',0,N,5)
    cut(lower,'M24 0 Q159 63 245 -35 Q238 -85 204 -116 Q131 -198 70 -132 Q45 -89 24 0',5,A)
    cut(lower,'M24 -6 Q156 -4 205 -40 Q150 -103 77 -105',9,Y)
    for i in range(5):twig(lower,[(21,-6),(70+43*i,-149+6*i*i)],14,N,4)
    for i in range(11):oval(lower,70+i*18,-169-10*sin(i*.49)+i*i*.94,10,5,W,7)
    cut(upper,'M0 -37 Q16 144 182 228 Q292 291 336 235 Q349 149 284 31 Q238 -40 163 -42',0,N,6)
    cut(upper,'M22 -14 Q54 137 161 182 Q265 231 276 145 Q283 46 217 5 L175 -14',6,A)
    cut(upper,'M26 -2 Q60 126 174 169 L143 68',10,Y)
    cut(upper,'M43 -8 L190 91 L224 27 L147 0',10,R)
    for i in range(5):twig(upper,[(19,-19),(119+i*38,191-i*i*10)],15,N,5)
    for i in range(9):oval(upper,176+i*16.5,204+35*sin(i*.32),9,7,W,9)
    for i in range(9):oval(upper,313-i*10,182-i*23,9,5,W,7)
    for i in range(4):oval(upper,209+i*20,155-i*29,18,8,L,11)
    twig(side,'M0 82 Q19 142 76 163',52,N,3)
    oval(side,76,163,52,7,N)
    for i in range(6):oval(side,13,47-i*16,64,3,W)
oval(butterfly,0,-53,44,18,N,107)
oval(butterfly,0,6,55,29,N,66)
oval(butterfly,0,76,55,20,N)
# Outer bouquet and small fronds complete the foreground.
for i in range(36):
    a=tau*(i+.5)/36
    r=545/max(abs(cos(a)),abs(sin(a)))
    x,y=r*cos(a),r*sin(a)
    leaf(stage,x,y,108,90+360*(i+.5)/36+rand(-55,55),rand(.47,.84),choice([D,G,'1c845e','306349']))
for i,(x,y,r,c) in enumerate([(-526,488,.93,F),(-463,511,.56,W),(-452,-493,.9,R),(-535,-364,.81,W),(453,515,1.13,Y),(502,-492,.87,Y),(97,495,.61,A),(-21,568,.78,Y),(-164,541,.86,R),(205,563,.88,W),(-289,573,.8,F),(290,-487,.63,F),(-332,537,.66,Y),(512,24,.57,W)]):
    flower(stage,x,y,187+i*2,i*31,r,c,6+i%4)
for x,y,a in [(-448,-408,-30),(467,-397,26),(219,484,140),(-400,285,207),(-165,-455,-56),(421,203,143),(-404,-53,52)]:
    fern=obj('Fern',stage,x,y,85,a)
    twig(fern,'M0 0 Q-20 75 0 188',0,'d4d876',2)
    for j in range(5):
        for q in [-1,1]:
            sprig=obj('Sprig',fern,-9,35+j*29,4+j,45*q,.87-.079*j)
            cut(sprig,'M0 0 Q-29 40 0 63 Q29 40 0 0',0,choice(['b5d937','9ed04f','d3e85d']))
# Raised stamen dots & pearlescent spots on the hind wings
for low,high in wings:
    for j in range(6):oval(low,94+j*27,-143+4*j*j,20,5,Y,8)
    for j in range(6):oval(high,86+j*28,115+j*15,24,3,W)
# Light and dust
specks=[]
for j in range(26):
    o=obj('Pollen',stage)
    specks.append((o,j*tau/26,rand(289,384)))
    cut(o,[(0,16),(3,4),(11,0),(3,-4),(0,-16),(-3,-4),(-11,0),(-3,4)],0,choice([W,Y,'ff943a']))
def point(o,targ):o.rotation_euler=(Vector(targ)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,en,size,col in [((-6,9,16),3350,5,(1,.89,.73)),((7,2,11),830,6,(.70,.9,1)),((-5,-5,7),480,4,(1,.69,.39))]:
    b.ops.object.light_add(type='AREA',location=loc)
    o=b.context.object;point(o,(0,0,0));o.data.energy=en;o.data.color=col;o.data.size=size
b.ops.object.camera_add()
cam=b.context.object;s.camera=cam
cam.data.lens=52
cam.data.dof.use_dof=True
cam.data.dof.aperture_fstop=1.35
def ease(t,a,b):
    t=max(0,min(1,(t-a)/(b-a)))
    return t*t*(3-2*t)
def key(o,*fields):
    for field in fields:o.keyframe_insert(data_path=field,frame=i+1)
def move(o,x,y,z,a=0,k=1):
    o.location=(x/100,y/100,z/100);o.rotation_euler.z=radians(a);o.scale=(max(k,.0001),)*3
    key(o,'location','rotation_euler','scale')
for i in range(120):
    t=i/12
    hatch=ease(t,1.16,1.82)
    grow=ease(t,1.46,2.33)
    crawl=ease(t,2,4.3)
    change=ease(t,4.04,5.10)
    out=ease(t,6.08,7.45)
    lift=ease(t,6.97,7.95)
    move(host,-270*change,-106-874*change+6*sin(t*3),39,-4*change+5)
    move(egg,0,122,25,4*sin(t*23)*ease(t,.55,1.32),1-ease(t,1.65,2.05))
    move(hi,-108*hatch,167*hatch,0,57*hatch,1-hatch)
    move(larva,-147*grow+239*crawl,72+73*(1-grow),68,0,(.17+.77*grow)*ease(t,1.16,1.6))
    for j,u in enumerate(parts):
        move(u,42*(j-5)+8*sin(j*.5-t*8),9+42*max(0,cos(j*.54-t*6))*sin(pi*j/11)-.45*j,12*j)
    move(branch,-5,273+895*(1-change)+733*lift,43,-5+sin(t*2))
    move(pupa,0,-33,39,sin(t*3)*3+sin(31*t)*4*ease(t,5.65,6.15),1-.30*out)
    move(butterfly,22*sin(t*4)*out+110*lift*sin(2.9*t),-74-37*out+134*lift+46*sin(t*5)*lift,116+128*lift,14*sin(t*3),(.21+.72*out)*ease(t,6.13,6.71))
    butterfly.rotation_euler.x=-.18*sin(3*t)
    key(butterfly,'rotation_euler')
    for low,high in wings:
        fl=.62+.58*cos((t-6.37)*8.53)
        high.rotation_euler.y=-(1.25*(1-out)+fl*out)
        low.rotation_euler.y=high.rotation_euler.y+.12
        high.rotation_euler.z=.18*(1-fl)
        low.rotation_euler.z=-.09*(1-fl)
        for h in (high,low):key(h,'rotation_euler')
    for j,(u,a,r) in enumerate(specks):
        move(u,r*cos(a)+sin(j+t*2)*9,r*sin(a)+sin(t*2+j*5)*18,38+j%4*7,23*j+t*18,.59+.36*cos(j*57+t*4))
    zoom=.29*(1-ease(t,.6,2.25))+.16*ease(t,4.85,6)-.16*ease(t,6.34,7.74)
    target=Vector((.31*sin(t*1.87)*grow,.07+.24*lift,1+1.17*lift))
    cam.location=target+Vector((1.31*sin(t*.85),-1.23*cos(t*.68),15.4*(1-zoom)))
    cam.rotation_euler=Vector((0,0,-1)).rotation_difference(target-cam.location).to_euler();cam.data.dof.focus_distance=(cam.location-target).length
    key(cam,'location','rotation_euler');key(cam.data,'dof.focus_distance')
s.frame_set(1)
b.context.preferences.filepaths.save_version=0
s.render.filepath='//frames/f'
if sys.argv[-1]=='test':
    s.render.resolution_percentage=52
    for f in [9,18,34,48,55,68,80,94,104,112,120]:
        s.frame_set(f);s.render.filepath=str(root/f'hero{f}.png');b.ops.render.render(write_still=True)
else:
    b.ops.wm.save_as_mainfile(filepath=str(root/'theatre.blend'))
    s.render.filepath=str(root/'frames'/'f')
    b.ops.render.render(animation=True)
