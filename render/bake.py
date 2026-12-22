# Build offline Cycles views from the same indexed geometry and camera transforms as WebGL.
import os,sys,math,json,bpy,struct,mathutils as mu,numpy as np
root=os.path.dirname(os.path.realpath(__file__))
args=sys.argv[sys.argv.index('--')+1:]
slug=args[0]; width=int(args[1]);samples=int(args[2])
meta=json.load(open(root+'/'+slug+'.json'))
outdoor=slug in ('city','block','district','source','banks','entrance','houses','garden','yard','east','west','north','station','exchange')
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='CYCLES'
s.render.resolution_x=width;s.render.resolution_y=round(width*10/16);s.render.resolution_percentage=100
s.cycles.samples=samples;s.cycles.use_denoising=True;s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.glossy_bounces=3;s.cycles.transparent_max_bounces=5
s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.06
s.cycles.sample_clamp_indirect=4
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=94
s.render.filepath=root+'/'+slug+'.jpg'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
def sr(v):
 return tuple(((v>>i&255)/255)**2.2 for i in (16,8,0))+(1,)
def obj(d,n):
 a=bpy.data.objects.new(n,d);s.collection.objects.link(a);return a
def light(t,n,loc,aim,col,energy,size):
 l=bpy.data.lights.new(n,t);l.energy=energy;l.color=col
 if t=='SUN':l.angle=size
 else:l.shape='DISK';l.size=size
 a=obj(l,n);a.location=loc;a.rotation_euler=(mu.Vector(aim)-mu.Vector(loc)).to_track_quat('-Z','Y').to_euler();return a
def coords(p):return mu.Vector((p[0],-p[2],p[1]))
at=coords(meta['at']);phi=meta['angle'];b=meta['elev'];dist=meta['dist']
cam=bpy.data.cameras.new('Camera');cam.sensor_fit='HORIZONTAL';cam.sensor_width=36
cam.lens=18/(math.tan(math.radians(meta['fov']*.5))*1.6)
cam.clip_start=.035;cam.clip_end=5000
s.camera=obj(cam,'Camera');s.camera.location=at+dist*mu.Vector((math.sin(phi)*math.cos(b),-math.cos(phi)*math.cos(b),math.sin(b)))
s.camera.rotation_euler=(at-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.world=bpy.data.worlds.new('Winter');s.world.use_nodes=True
nodes=s.world.node_tree.nodes;ln=s.world.node_tree.links.new
bg=nodes.get('Background')
env=nodes.new('ShaderNodeTexEnvironment')
path=os.path.join(bpy.utils.system_resource('DATAFILES'),'studiolights','world',('city' if outdoor else 'interior' if slug in ('room','living') else 'studio')+'.exr')
env.image=bpy.data.images.load(path);ln(env.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.45 if outdoor else .5
if outdoor:
 light('SUN','Winter morning',(-.95,.254,.533),(0,0,0),(1,.803,.616),6.1,.026)
 bg.inputs[1].default_value=.46
 for l in list(bg.inputs[0].links):s.world.node_tree.links.remove(l)
 bg.inputs[0].default_value=(.54,.687,1,1)
 s.view_settings.exposure=.38 if slug in ('block','garden','yard') else .06
 if slug in ('block','garden','yard'):
  bg.inputs[1].default_value=.73
  light('SUN','Courtyard',(-.95,-.48,.633),(0,0,0),(1,.861,.707),1.08,.08)
else:
 light('AREA','Key',(-4,-3,6),(0,0,1),(1,.87,.71),620,4)
 light('AREA','Rim',(2,3,4),(0,0,1),(.76,.86,1),760,3.5)
 light('AREA','Fill',(4,-3,3),(0,0,1),(.74,.85,1),270,4)
 if slug in ('room','cut','living'):
  for l in list(bg.inputs[0].links):s.world.node_tree.links.remove(l)
  bg.inputs[0].default_value=(.45,.544,.675,1)
  bg.inputs[1].default_value=.63
  bpy.ops.mesh.primitive_plane_add(size=800,location=(0,0,-.038))
  floor=bpy.context.object
  m=bpy.data.materials.new('Display');m.diffuse_color=(.178,.208,.234,1);floor.data.materials.append(m)
def mat(o,col):
 m=bpy.data.materials.new(str(o)+hex(col));m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new
 bs=n.get('Principled BSDF');bs.inputs['Base Color'].default_value=sr(col)
 bs.inputs['Roughness'].default_value=.77
 def spec(a,b):bs.inputs['Metallic'].default_value=a;bs.inputs['Roughness'].default_value=b
 def noise(scale=1,dark=.75,strength=.1,dist=.002):
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=4
  tr=n.new('ShaderNodeTexCoord');link(tr.outputs['Object'],noise.inputs['Vector'])
  ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.28;ramp.color_ramp.elements[1].position=.74
  ramp.color_ramp.elements[0].color=tuple(t*dark for t in sr(col)[:3])+(1,)
  ramp.color_ramp.elements[1].color=sr(col);link(noise.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],bs.inputs['Base Color'])
  if strength:
   bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=dist;link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
 if o in ('window','glass'):
  spec(.46,.155);bs.inputs['IOR'].default_value=1.63;bs.inputs['Coat Weight'].default_value=.34
 elif o in ('chrome','galv','metal','machine','brass','iron','stainless'):
  paint=col in (0x176099,0x2882b6,0x13877d,0x135386,0x004c66,0x2b5452,0x184970,0x156a73,0x254764)
  spec(.5 if paint else .88,.3 if paint else .24)
  if o=='galv':spec(.83,.32)
  bs.inputs['Coat Weight'].default_value=.21
  if not outdoor:noise(28 if paint else 7,.71,.18 if paint else .13,.0035)
  if not outdoor:
   node=n.new('ShaderNodeBevel');node.inputs[0].default_value=.004;node.samples=3
   old=bs.inputs['Normal'].links
   if len(old):link(old[0].from_socket,node.inputs['Normal'])
   link(node.outputs[0],bs.inputs['Normal'])
 elif o=='light':
  bs.inputs['Emission Color'].default_value=sr(col);bs.inputs['Emission Strength'].default_value=2 if outdoor else 4
 elif o=='snow':noise(.31,.67,.24,.049)
 elif o=='road':noise(.64,.33,.21,.028)
 elif o=='ice':noise(.25,.32,.09,.034);spec(.18,.29)
 elif o=='masonry':noise(1.56,.74,.14,.012)
 elif o=='floor':noise(4,.48,.1,.015);spec(.05,.36)
 elif o=='rubber':spec(.089,.43)
 elif o=='pool':spec(.09,.18)
 return m
mats=[mat(o,c) for o,c in meta['materials']]
with open(root+'/'+slug+'.mesh','rb') as stream:
 idx=0
 while buf:=stream.read(8):
  nv,nt=struct.unpack('ii',buf)
  v=np.fromfile(stream,dtype=np.float32,count=3*nv)
  tri=np.fromfile(stream,dtype=np.int32,count=3*nt)
  ma=np.fromfile(stream,dtype=np.int32,count=nt)
  mesh=bpy.data.meshes.new('Geometry')
  mesh.vertices.add(nv);mesh.vertices.foreach_set('co',v)
  mesh.loops.add(nt*3);mesh.loops.foreach_set('vertex_index',tri)
  mesh.polygons.add(nt);mesh.polygons.foreach_set('loop_start',np.arange(0,nt*3,3,dtype=np.int32))
  un,inv=np.unique(ma,return_inverse=True)
  for z in un:mesh.materials.append(mats[int(z)])
  mesh.polygons.foreach_set('material_index',inv.ravel().astype(np.int32))
  mesh.update();a=obj(mesh,'Layer %03d'%idx);idx+=1
print('READY',slug,idx,'meshes',flush=True)
if outdoor:
 for i,pt in enumerate(meta['steam']):
  if slug not in ('city','source','district'):continue
  for j in range(8):
   p=coords(pt);p.x+=j*j*.59;p.y-=j*1.9;p.z+=j*2.82
   bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,location=p)
   cloud=bpy.context.object;r=3.6+j*.77;cloud.scale=(r+j*.29,r,r)
   m=bpy.data.materials.new('Vapour');m.use_nodes=True
   nn=m.node_tree.nodes;nn.remove(nn.get('Principled BSDF'))
   v=nn.new('ShaderNodeVolumePrincipled');v.inputs['Density'].default_value=.103/(1+j*.6);v.inputs['Color'].default_value=(1,1,1,1)
   m.node_tree.links.new(v.outputs[0],nn.get('Material Output').inputs['Volume'])
   cloud.data.materials.append(m)
if 'save' in args:bpy.ops.wm.save_as_mainfile(filepath=root+'/'+slug+'.blend',compress=True)
bpy.ops.render.render(write_still=True)
os._exit(0)
