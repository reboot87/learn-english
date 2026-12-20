"""Build a deterministic glTF 2.0 skinned Benny prototype without external packages.
Run: python tools/build_benny_rig.py
The resulting GLB contains JOINTS_0/WEIGHTS_0, a skin, and six animation clips.
Geometry is a stylized procedural blockout; final sculpt/retopo/fur still belongs in Blender.
"""
import json, math, struct, os
from pathlib import Path
OUT=Path(__file__).resolve().parents[1]/'assets/models/benny_rigged.glb'
buf=bytearray(); views=[]; accessors=[]
def align(n=4):
 while len(buf)%n: buf.append(0)
def add_data(data,ctype,typ,count,target=None,mins=None,maxs=None):
 align(); off=len(buf); buf.extend(data); v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
 if target:v['target']=target
 views.append(v); a={'bufferView':len(views)-1,'componentType':ctype,'count':count,'type':typ}
 if mins is not None:a['min']=mins
 if maxs is not None:a['max']=maxs
 accessors.append(a); return len(accessors)-1
# joints: root, torso, head, upper/lower arms, hands, legs, feet, ears, jaw, brows
names=['Root','Torso','Head','Arm_L','Forearm_L','Hand_L','Arm_R','Forearm_R','Hand_R','Leg_L','Foot_L','Leg_R','Foot_R','Ear_L','Ear_R','Jaw','Brow_L','Brow_R']
parents=[-1,0,1,1,3,4,1,6,7,0,9,0,11,2,2,2,2,2]
translations=[(0,0,0),(0,0.05,0),(0,0.62,0),(-.34,.38,0),(-.22,-.27,0),(-.12,-.24,0),(.34,.38,0),(.22,-.27,0),(.12,-.24,0),(-.20,-.48,0),(0,-.20,.02),(.20,-.48,0),(0,-.20,.02),(-.23,.28,0),(.23,.28,0),(0,-.12,.15),(-.16,.16,.20),(.16,.16,.20)]
# sphere ellipsoid surfaces, assigned to joint, center in global coords, dimensions
parts=[(1,(0,.05,0),(.43,.48,.29),(.48,.34,.25)),(2,(0,.67,0),(.43,.43,.34),(.42,.31,.30)),(3,(-.42,.36,0),(.16,.28,.17),(.56,.30,.24)),(4,(-.59,.15,0),(.13,.24,.14),(.58,.32,.28)),(5,(-.68,-.08,0),(.15,.14,.14),(.62,.43,.32)),(6,(.42,.36,0),(.16,.28,.17),(.56,.30,.24)),(7,(.59,.15,0),(.13,.24,.14),(.58,.32,.28)),(8,(.68,-.08,0),(.15,.14,.14),(.62,.43,.32)),(9,(-.20,-.48,0),(.16,.27,.17),(.18,.32,.22)),(10,(-.20,-.68,.02),(.22,.11,.27),(.40,.26,.34)),(11,(.20,-.48,0),(.16,.27,.17),(.18,.32,.22)),(12,(.20,-.68,.02),(.22,.11,.27),(.40,.26,.34)),(13,(-.24,1.00,0),(.14,.23,.13),(.45,.27,.22)),(14,(.24,1.00,0),(.14,.23,.13),(.45,.27,.22)),(15,(0,.48,.31),(.13,.09,.08),(.76,.64,.48)),(16,(-.16,.84,.27),(.10,.045,.05),(.25,.40,.34)),(17,(.16,.84,.27),(.10,.045,.05),(.25,.40,.34))]
# colors per part
colors=[(.55,.29,.16,1),(.55,.29,.16,1),(.58,.31,.18,1),(.58,.31,.18,1),(.58,.31,.18,1),(.68,.40,.24,1),(.58,.31,.18,1),(.58,.31,.18,1),(.68,.40,.24,1),(.18,.38,.68,1),(.25,.20,.16,1),(.18,.38,.68,1),(.25,.20,.16,1),(.48,.24,.13,1),(.48,.24,.13,1),(.82,.63,.46,1),(.25,.14,.10,1),(.25,.14,.10,1)]
positions=[]; normals=[]; joints=[]; weights=[]; indices=[]; material_ids=[]; vertex_colors=[]
for ji,center,rad,matcol in parts:
 cx,cy,cz=center; rx,ry,rz=rad; base=len(positions); rings=10; seg=16
 for r in range(rings+1):
  phi=math.pi*r/rings
  for s in range(seg+1):
   th=2*math.pi*s/seg
   nx=math.sin(phi)*math.cos(th); ny=math.cos(phi); nz=math.sin(phi)*math.sin(th)
   positions.append((cx+rx*nx,cy+ry*ny,cz+rz*nz)); normals.append((nx/rx,ny/ry,nz/rz)); joints.append((ji,0,0,0)); weights.append((1,0,0,0)); material_ids.append(ji); vertex_colors.append(colors[ji])
 for r in range(rings):
  for s in range(seg):
   a=base+r*(seg+1)+s; b=a+seg+1; indices.extend((a,b,a+1,a+1,b,b+1))
# create separate primitives by part/material to preserve colors, each vertex still single joint
# Current all concatenated; material per part ranges tracked by rebuilding grouped from above is cumbersome; single warm base with shirt/blue etc as extras
# append scarf and star meshes as additional colored parts assigned torso joint
# triangle helper for ellipsoid adornments

def ellipsoid(ji,c,r,matidx):
 global positions,normals,joints,weights,indices
 cx,cy,cz=c; rx,ry,rz=r; base=len(positions); rings=8; seg=12
 for rr in range(rings+1):
  ph=math.pi*rr/rings
  for ss in range(seg+1):
   th=2*math.pi*ss/seg; nx=math.sin(ph)*math.cos(th);ny=math.cos(ph);nz=math.sin(ph)*math.sin(th)
   positions.append((cx+rx*nx,cy+ry*ny,cz+rz*nz));normals.append((nx,ny,nz));joints.append((ji,0,0,0));weights.append((1,0,0,0))
 for rr in range(rings):
  for ss in range(seg):
   a=base+rr*(seg+1)+ss;b=a+seg+1;indices.extend((a,b,a+1,a+1,b,b+1))
# mouth/nose and eyes, star chest; colored separate material mesh primitives via material groups generated from each part not needed, build per-part buffers
# use one base mesh and material base color brown; add color-coded accessories as node mesh separate primitives later omitted
# Add face features and signature clothing as independently skinned colored geometry.
def detail_ellipsoid(ji, center, radii, color, rings=8, seg=12):
 cx,cy,cz=center; rx,ry,rz=radii; base=len(positions)
 for rr in range(rings+1):
  ph=math.pi*rr/rings
  for ss in range(seg+1):
   th=2*math.pi*ss/seg; nx=math.sin(ph)*math.cos(th); ny=math.cos(ph); nz=math.sin(ph)*math.sin(th)
   positions.append((cx+rx*nx,cy+ry*ny,cz+rz*nz)); normals.append((nx/max(rx,1e-5),ny/max(ry,1e-5),nz/max(rz,1e-5))); joints.append((ji,0,0,0)); weights.append((1,0,0,0)); vertex_colors.append(color)
 for rr in range(rings):
  for ss in range(seg):
   a=base+rr*(seg+1)+ss; b=a+seg+1; indices.extend((a,b,a+1,a+1,b,b+1))
# Head: warm muzzle, dark nose/mouth, expressive eyes and brows.
detail_ellipsoid(2,(-.16,.78,.285),(.052,.073,.035),(.055,.035,.028,1))
detail_ellipsoid(2,(.16,.78,.285),(.052,.073,.035),(.055,.035,.028,1))
detail_ellipsoid(2,(-.178,.805,.315),(.018,.022,.012),(1,1,1,1),6,8)
detail_ellipsoid(2,(.142,.805,.315),(.018,.022,.012),(1,1,1,1),6,8)
detail_ellipsoid(2,(0,.535,.315),(.205,.125,.075),(.88,.69,.52,1))
detail_ellipsoid(2,(0,.625,.385),(.065,.043,.035),(.18,.105,.075,1))
detail_ellipsoid(15,(0,.425,.355),(.075,.025,.018),(.24,.075,.065,1))
detail_ellipsoid(17,(-.16,.89,.275),(.085,.025,.025),(.22,.105,.065,1))
detail_ellipsoid(18,(.16,.89,.275),(.085,.025,.025),(.22,.105,.065,1))
# Signature blue overalls, red scarf, and golden chest star.
detail_ellipsoid(1,(0,.015,.265),(.355,.345,.075),(.12,.34,.64,1))
detail_ellipsoid(1,(0,.445,.265),(.31,.065,.065),(.88,.20,.20,1))
detail_ellipsoid(1,(.22,.285,.275),(.065,.17,.055),(.88,.20,.20,1))
# Flat five-point star, weighted to the torso.
star_base=len(positions); cx,cy,cz=0,.105,.345
positions.append((cx,cy,cz)); normals.append((0,0,1)); joints.append((1,0,0,0)); weights.append((1,0,0,0)); vertex_colors.append((1,.78,.16,1))
for k in range(10):
 a=-math.pi/2+k*math.pi/5; r=.105 if k%2==0 else .048
 positions.append((cx+math.cos(a)*r,cy+math.sin(a)*r,cz)); normals.append((0,0,1)); joints.append((1,0,0,0)); weights.append((1,0,0,0)); vertex_colors.append((1,.84,.28,1))
for k in range(10): indices.extend((star_base,star_base+1+k,star_base+1+((k+1)%10)))
# convert geometry arrays
pos_bytes=b''.join(struct.pack('<3f',*v) for v in positions); norm_bytes=b''.join(struct.pack('<3f',*v) for v in normals)
joint_bytes=b''.join(struct.pack('<4H',*v) for v in joints); weight_bytes=b''.join(struct.pack('<4f',*v) for v in weights)
idx_bytes=b''.join(struct.pack('<I',i) for i in indices); color_bytes=b''.join(struct.pack('<4f',*v) for v in vertex_colors)
a_pos=add_data(pos_bytes,5126,'VEC3',len(positions),34962,[min(x[i] for x in positions) for i in range(3)],[max(x[i] for x in positions) for i in range(3)])
a_norm=add_data(norm_bytes,5126,'VEC3',len(normals),34962)
a_joint=add_data(joint_bytes,5123,'VEC4',len(joints),34962)
a_weight=add_data(weight_bytes,5126,'VEC4',len(weights),34962)
a_color=add_data(color_bytes,5126,'VEC4',len(vertex_colors),34962)
a_idx=add_data(idx_bytes,5125,'SCALAR',len(indices),34963)
# inverse bind matrices, bind globals from hierarchy

def mat_translate(t):
 x,y,z=t; return [1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]
# Use joint bind positions in world as translations; child positions here intentionally approximate absolute pivots.
ibm=[]
global_t=[]
for i,t in enumerate(translations):
 if parents[i] < 0: global_t.append(t)
 else: global_t.append(tuple(global_t[parents[i]][k]+t[k] for k in range(3)))
for t in global_t: ibm.extend(mat_translate(t))
a_ibm=add_data(struct.pack('<%sf'%len(ibm),*ibm),5126,'MAT4',len(names))
# animations sampler data
anims=[]
def add_anim(name,tracks,duration=1.2):
 # tracks: joint -> [(time, translation or rotation, values)]
 sam=[]; channels=[]
 for joint,path,keys in tracks:
  times=[k[0] for k in keys]; vals=[k[1] for k in keys]
  ta=add_data(struct.pack('<%sf'%len(times),*times),5126,'SCALAR',len(times),None,[min(times)],[max(times)])
  typ='VEC4' if path=='rotation' else 'VEC3'; va=add_data(struct.pack('<%sf'%(len(vals)*len(vals[0])),*(v for row in vals for v in row)),5126,typ,len(vals))
  si=len(sam);sam.append({'input':ta,'output':va,'interpolation':'LINEAR'});channels.append({'sampler':si,'target':{'node':joint+1,'path':path}})
 anims.append({'name':name,'samplers':sam,'channels':channels})
q=lambda angle,axis:(math.sin(angle/2)*axis[0],math.sin(angle/2)*axis[1],math.sin(angle/2)*axis[2],math.cos(angle/2))
add_anim('Idle',[(2,'rotation',[(0,q(-.03,(0,0,1))),(.6,q(.03,(0,0,1))),(1.2,q(-.03,(0,0,1)))])],1.2)
add_anim('Wave',[(6,'rotation',[(0,q(0,(0,0,1))),(.25,q(-1.2,(0,0,1))),(.5,q(-.65,(0,0,1))),(.75,q(-1.2,(0,0,1))),(1,q(0,(0,0,1)))])],1)
add_anim('Point',[(6,'rotation',[(0,q(0,(0,0,1))),(.3,q(-1.0,(0,0,1))),(1.2,q(-1.0,(0,0,1)))])],1.2)
add_anim('Jump',[(0,'translation',[(0,(0,0,0)),(.25,(0,.28,0)),(.5,(0,.34,0)),(.8,(0,0,0))])],.8)
add_anim('Clap',[(3,'rotation',[(0,q(0,(0,0,1))),(.25,q(.65,(0,0,1))),(.5,q(0,(0,0,1))),(.75,q(.65,(0,0,1))),(1,q(0,(0,0,1)))]),(6,'rotation',[(0,q(0,(0,0,1))),(.25,q(-.65,(0,0,1))),(.5,q(0,(0,0,1))),(.75,q(-.65,(0,0,1))),(1,q(0,(0,0,1)))])],1)
add_anim('Talk',[(15,'rotation',[(0,q(0,(1,0,0))),(.18,q(-.12,(1,0,0))),(.36,q(0,(1,0,0))),(.54,q(-.12,(1,0,0))),(.72,q(0,(1,0,0)))])],.72)
# nodes: mesh node, then joints; mesh node references skin
nodes=[{'name':'BennyMesh','mesh':0,'skin':0}]
for i,n in enumerate(names):
 node={'name':n,'translation':list(translations[i])}
 ch=[j+1 for j,p in enumerate(parents) if p==i]
 if ch:node['children']=ch
 nodes.append(node)
# scene root mesh and root joint
nodes[0]['translation']=[0,0,0]
# Root joint index 1, scene roots mesh and root
jsondoc={'asset':{'version':'2.0','generator':'Little English procedural Benny rig builder'},'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':nodes,'meshes':[{'name':'BennySkinnedMesh','primitives':[{'attributes':{'POSITION':a_pos,'NORMAL':a_norm,'JOINTS_0':a_joint,'WEIGHTS_0':a_weight,'COLOR_0':a_color},'indices':a_idx,'material':0}]}],'materials':[{'name':'BennyWarmFurBlockout','pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.9}}],'skins':[{'name':'BennyArmature','inverseBindMatrices':a_ibm,'skeleton':1,'joints':[i+1 for i in range(len(names))]}],'animations':anims,'buffers':[{'byteLength':0}],'bufferViews':views,'accessors':accessors}
# append binary chunk and construct glb
align(); jsondoc['buffers'][0]['byteLength']=len(buf)
jdata=json.dumps(jsondoc,separators=(',',':')).encode(); jdata+=b' '*((4-len(jdata)%4)%4); bdata=bytes(buf); bdata+=b'\0'*((4-len(bdata)%4)%4)
total=12+8+len(jdata)+8+len(bdata)
with open(OUT,'wb') as f:
 f.write(struct.pack('<4sII',b'glTF',2,total));f.write(struct.pack('<I4s',len(jdata),b'JSON'));f.write(jdata);f.write(struct.pack('<I4s',len(bdata),b'BIN\0'));f.write(bdata)
print('wrote',OUT,OUT.stat().st_size,'vertices',len(positions),'joints',len(names),'animations',len(anims))
