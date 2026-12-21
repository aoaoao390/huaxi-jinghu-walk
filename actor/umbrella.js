// Motion13. A separate prop and upper-body overlay for CampusToon.
// Clear canopy, curved grip and tip runoff inspired by rainy-night-store.
// Geometry, droplet material and two-link arm solution are generated here.
const T=globalThis.THREE, v=()=>new T.Vector3(), q=()=>new T.Quaternion()
const {smoothstep,clamp}=T.MathUtils, TAU=Math.PI*2
function makeRainshade(){
 const base=new T.Group(),crown=new T.Group()
 base.name='Huaxi_Umbrella';base.add(crown)
 const steel=new T.MeshStandardMaterial({color:0x657984,roughness:.32,metalness:.27})
 const ivory=new T.MeshStandardMaterial({color:0xffebc9,roughness:.46})
 const trim=new T.MeshStandardMaterial({color:0x246172,roughness:.38})
 function part(g,m,y=0,parent=base){
  const o=new T.Mesh(g,m);o.position.y=y;parent.add(o);return o
 }
 part(new T.CylinderGeometry(.005,.005,.628,10),steel,.301)
 part(new T.CylinderGeometry(.0114,.0114,.113,16),trim,-.007)
 part(new T.CylinderGeometry(.0119,.0119,.006,16),ivory,.043)
 const hook=[]
 for(let j=0;j<=20;j++){
  const a=Math.PI*j/20
  hook.push(new T.Vector3(0,-.063-.027*Math.sin(a),.027*(1-Math.cos(a))))
 }
 hook.push(new T.Vector3(0,-.048,.054))
 part(new T.TubeGeometry(new T.CatmullRomCurve3(hook),30,.0105,10),trim)
 part(new T.SphereGeometry(.0105,10,6),ivory,-.048).position.z=.054
 part(new T.CylinderGeometry(.012,.022,.053,12),trim,.63)
 part(new T.CylinderGeometry(.015,.017,.048,10),steel,.361)
 // Eight tensioned gores. Tangent ripples and seam highlights share one transparent pass.
 const geo=new T.BufferGeometry(),verts=[],uv=[],idx=[],ribs=[],tips=[]
 function point(r,a){
  const flute=.5-.5*Math.cos(a*8),d=.562*r*(1-.046*r*flute)
  return new T.Vector3(d*Math.cos(a),-.214*r*r+.022*r*r*flute,d*Math.sin(a))
 }
 crown.position.y=.605
 for(let j=0;j<=16;j++)for(let i=0;i<=96;i++){
  const p=point(j/16,i*TAU/96),n=verts.length/3
  verts.push(p.x,p.y,p.z);uv.push(i/96,j/16)
  if(i&&j)idx.push(n-98,n-97,n,n-98,n,n-1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
 const tex=document.createElement('canvas');tex.width=1024;tex.height=256
 const c=tex.getContext('2d')
 let seed=731
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 for(let i=0;i<680;i++){
  const x=random()*1024,y=244*Math.sqrt(random()),r=.53+2.6*random()**3
  const g=c.createRadialGradient(x-.32*r,y-.4*r,0,x,y,r)
  g.addColorStop(0,'#ffffff');g.addColorStop(.34,'#e3ffffbb');g.addColorStop(.68,'#25445955');g.addColorStop(1,'#d5f6ff99')
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
 }
 const map=new T.CanvasTexture(tex);map.wrapS=T.RepeatWrapping;map.anisotropy=4
 const u={beads:{value:map},night:{value:0},wet:{value:0},clock:{value:0}}
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:u,
  vertexShader:`varying vec2 st; varying vec3 N,E;
  void main(){
   st=uv;vec4 eye=modelViewMatrix*vec4(position,1.);
   E=-eye.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*eye;
  }`,
  fragmentShader:`varying vec2 st; varying vec3 N,E; uniform sampler2D beads; uniform float night,wet,clock;
  void main(){
   vec3 n=normalize(N),eye=normalize(E);
   float rim=pow(1.-abs(dot(n,eye)),3.);
   vec3 ray=reflect(-eye,n)*mat3(viewMatrix);
   float glint=pow(max(0.,dot(ray,normalize(vec3(-.61,.68,.32)))),12.);
   float band=smoothstep(.94,.99,cos(27.*ray.x+3.*ray.y))*.14*smoothstep(.05,.49,ray.y);
   vec3 sky=mix(vec3(.52,.77,.88),vec3(.16,.30,.51),night);
   vec3 color=sky+glint*vec3(.39,.32,.25)+band;
   float alpha=.19+.44*rim+.17*glint+band;
   float seam=1.-smoothstep(.001,.006+fwidth(st.x),abs(fract(st.x*8.+.5)-.5));
   vec4 drops=texture2D(beads,st);
   float sparkle=.79+.21*sin(clock*3.+st.x*119.+st.y*53.);
   color=mix(color,drops.rgb,drops.a*wet*sparkle);
   alpha+=drops.a*wet*.62+seam*.3;
   if(st.y>.957){
    color=mix(vec3(.075,.31,.38),vec3(.92,.86,.65),step(.987,st.y));
    color*=1.-.38*night;alpha=.94;
   }
   gl_FragColor=vec4(color,clamp(alpha,0.,1.));
  }`})
 const film=part(geo,glass,0,crown);film.renderOrder=4
 for(let k=0;k<8;k++){
  const a=k*TAU/8
  tips.push(point(1,a))
  for(let i=0;i<12;i++)ribs.push(point(i/12,a),point((i+1)/12,a))
  ribs.push(new T.Vector3(-.036,-.235,.042),point(.56,a))
 }
 const ribMesh=new T.LineSegments(new T.BufferGeometry().setFromPoints(ribs),new T.LineBasicMaterial({color:0x708f9a}))
 crown.add(ribMesh)
 const hub=v(),local=q()
 function braces(){
  // The stretcher roots stay on the shaft when the tilted canopy is unfolding.
  hub.set(0,-.244,0).applyQuaternion(local.copy(crown.quaternion).invert()).divide(crown.scale)
  const attr=ribMesh.geometry.attributes.position
  for(let i=24;i<attr.count;i+=26)attr.setXYZ(i,hub.x,hub.y,hub.z)
  attr.needsUpdate=true
 }
 const ends=new T.InstancedMesh(new T.SphereGeometry(.009,7,5),ivory,8)
 tips.forEach((p,i)=>ends.setMatrixAt(i,new T.Matrix4().makeTranslation(p.x,p.y,p.z)))
 crown.add(ends)
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0xc3efff,transparent:true,opacity:.77}),12)
 drops.frustumCulled=false;drops.renderOrder=5;drops.count=0;base.add(drops)
 const inv=new T.Matrix4(),transform=new T.Matrix4()
 const pool=Array.from({length:12},()=>({life:1,p:v(),vel:v()}))
 let amount=0,cursor=0
 function runoff(dt,wet,snap){
  inv.copy(base.matrixWorld).invert()
  if(snap)for(const d of pool)d.life=1
  amount+=dt*wet*17
  if(amount>=1){
   amount%=1
   const d=pool[cursor++%pool.length]
   d.p.copy(tips[Math.floor(random()*8)]).applyMatrix4(crown.matrixWorld)
   d.vel.setFromMatrixPosition(base.matrixWorld).sub(d.p).multiplyScalar(-.24);d.life=0
  }
  let n=0
  for(const d of pool){
   if(d.life>.54)continue
   d.life+=dt;d.vel.y-=9.81*dt;d.p.addScaledVector(d.vel,dt)
   transform.makeScale(.0035,.007+d.life*.021,.0035).setPosition(d.p).premultiply(inv)
   drops.setMatrixAt(n++,transform)
  }
  drops.count=n;drops.instanceMatrix.needsUpdate=true
 }
 return {base,crown,u,runoff,braces}
}

export function umbrellaRig(girl,weather){
 const {root,model,bones}=girl
 const find=s=>model.getObjectByName('J_Bip_R_'+s)
 const upper=find('UpperArm'),fore=find('LowerArm'),hand=find('Hand')
 if(!weather||!upper||!fore||!hand)return null
 const shade=makeRainshade(),{base,crown,u}=shade
 root.add(base);base.visible=false
 // Joint angles fitted to the VRoid skinned surface around an 11.4 mm radius grip.
 // The thumb opposes the other fingers, with its own base rotation and joint axes.
 const curls={Index:[.5536,1.1818,.7653],Middle:[.5058,1.4795,.6208],
              Ring:[.498,1.3718,.5191],Little:[.4504,1.1073,.6096]}
 const thumb=[[.715017,.297973,.012598,.632301],[.026278,.106759,.502791,.857388],[-.008743,.053214,.373796,.925942]]
 const finger=[]
 for(const name of [...Object.keys(curls),'Thumb'])for(let i=0;i<3;i++){
  const b=find(name+(i+1))
  if(b)finger.push({b,goal:name==='Thumb'?q().fromArray(thumb[i]).normalize():q().setFromAxisAngle(new T.Vector3(0,0,1),curls[name][i])})
 }
 const freeArm=model.getObjectByName('J_Bip_L_UpperArm')
 const freeElbow=model.getObjectByName('J_Bip_L_LowerArm')
 const freeHand=model.getObjectByName('J_Bip_L_Hand')
 const chain=[upper,fore,hand,...finger.map(f=>f.b)]
 if(freeArm)chain.push(freeArm)
 const saved=chain.map(()=>q())
 let previous=false,t=0
 function restore(){
  if(previous)for(let i=0;i<chain.length;i++)chain[i].quaternion.copy(saved[i])
  previous=false
 }
 const a=v(),elbow=v(),target=v(),head=v(),axis=v(),pole=v(),x=v(),z=v(),side=v()
 const mat=new T.Matrix4(),rot=q(),parent=q(),world=q(),basis=new T.Matrix4()
 const grip=new T.Vector3(-.0695925,-.0232256,-.004)
 const handFrame=q().setFromRotationMatrix(basis.makeBasis(x.set(0,0,-1),side.set(-1,0,0),z.set(0,1,0)))
 const wrist=q(),gripOffset=v(),shaft=v()
 // Head-local offsets measured on the original face and hair meshes.
 const rimFromHead=.227-.20*(.227+.046)
 const armLen=fore.position.length(),foreLen=hand.position.length()
 function aim(bone,start,end){
  x.subVectors(start,end).normalize()
  z.crossVectors(x,side).normalize()
  rot.setFromRotationMatrix(basis.makeBasis(x,side,z))
  orient(bone,rot)
 }
 function orient(bone,local){
  bone.parent.getWorldQuaternion(parent)
  bone.quaternion.copy(world.copy(parent).invert().multiply(root.quaternion).multiply(local))
 }
 // Fan out the existing swing a little more as the elbow trails the torso.
 // Use the sampled pose, so cadence, turn corrections and the walk blend stay in sync.
 const shoulder=v(),trail=v(),swing=v(),outAxis=v(),outTurn=q()
 function balanceArm(weight){
  if(!freeArm||!freeElbow||!freeHand||weight<=.0001)return
  shoulder.setFromMatrixPosition(freeArm.matrixWorld).applyMatrix4(mat)
  trail.setFromMatrixPosition(freeElbow.matrixWorld).applyMatrix4(mat).sub(shoulder)
  swing.setFromMatrixPosition(freeHand.matrixWorld).applyMatrix4(mat).sub(shoulder)
  const back=smoothstep(-trail.z,-.07,.18)
  const angle=(.063+.071*back)*weight
  // Bias the axis toward vertical as the forearm rises in front of the body.
  freeArm.parent.getWorldQuaternion(parent)
  outAxis.set(0,swing.z,Math.max(.17,-swing.y)).normalize()
    .applyQuaternion(root.quaternion).applyQuaternion(parent.invert())
  freeArm.quaternion.premultiply(outTurn.setFromAxisAngle(outAxis,angle))
 }
 function apply(dt,time,running,snap){
  const roof=weather.map?.at(root.position.x,root.position.z)
  const need=weather.intensity>0&&weather.rain>.002&&!(roof>root.position.y+1.62)
  t=snap?(need?1:0):clamp(t+dt*(need?1.55:-1.88),0,1)
  base.visible=t>.25
  if(!t)return
  for(let i=0;i<chain.length;i++)saved[i].copy(chain[i].quaternion)
  previous=true
  const reach=smoothstep(t,0,.67),open=smoothstep(t,.59,1)
  mat.copy(root.matrixWorld).invert()
  upper.getWorldPosition(a).applyMatrix4(mat);bones.head.getWorldPosition(head).applyMatrix4(mat)
  // Right wrist in front of the shoulder. The lower arm bends forward;
  // the elbow pole stays low even when the locomotion clip swings backwards.
  const lean=-.182-.022*running+.008*Math.cos(time*2.5)
  base.rotation.set(lean,.018,-.154-.009*Math.sin(time*2.1),'YXZ')
  // Keep the edge near the top fifth of the head as the torso rises and falls.
  crown.rotation.set((.172+.02*running)*open,0,.146*open,'ZXY')
  wrist.copy(base.quaternion).multiply(handFrame)
  gripOffset.copy(grip).applyQuaternion(wrist)
  shaft.set(0,.605,0).applyQuaternion(base.quaternion)
  // Raise the folded shade in front of the face before spreading the ribs.
  const lift=.213*smoothstep(t,.36,.63)*(1-smoothstep(open,.46,1))
  const gy=head.y+rimFromHead+.207-shaft.y+lift
  target.set(-.192-.067*(1-reach),gy-gripOffset.y,a.z+.218+.016*running+.36*lift)
  axis.subVectors(target,a)
  const d=clamp(axis.length(),.06,armLen+foreLen-.001)
  axis.normalize();target.copy(a).addScaledVector(axis,d)
  pole.set(-.31,-1,-.18);pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  const along=(armLen**2-foreLen**2+d*d)/(2*d)
  elbow.copy(a).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,armLen**2-along**2)))
  side.crossVectors(pole,axis).normalize()
  aim(upper,a,elbow);aim(fore,elbow,target)
  orient(hand,wrist)
  for(const f of finger)f.b.quaternion.copy(f.goal)
  for(let i=0;i<chain.length;i++)chain[i].quaternion.slerp(saved[i],1-reach)
  if(!base.visible)return
  balanceArm(running*open)
  // Update the wrist after the blend, including when the mixer cached a static sample.
  hand.updateWorldMatrix(true,false)
  base.position.copy(grip).applyMatrix4(hand.matrixWorld).applyMatrix4(mat)
  base.scale.setScalar(smoothstep(t,.25,.64))
  crown.scale.set(.055+.945*open,1.89-.89*open,.055+.945*open)
  if(open<1||snap||!base.userData.open)shade.braces()
  base.userData.open=open===1
  base.updateMatrixWorld(true)
  u.clock.value=time;u.night.value=weather.u.wxNight.value;u.wet.value=Math.min(1,weather.rain*2.7)*open
  shade.runoff(dt,weather.rain*open,snap||open<.8)
 }
 return {restore,apply,base,crown,get deployed(){return t}}
}

