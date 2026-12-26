import {mergeGeometries} from './BufferGeometryUtils.js'
const T=globalThis.THREE,{sin,cos,PI,hypot}=Math,{clamp}=T.MathUtils
const vec=(...p)=>new T.Vector3(...p),quat=()=>new T.Quaternion()
const wheelRadius=.222,axle=.517,front=.586,seatZ=-.191,gripZ=.208,gripY=1.018
// Positive Z is the rider's forward direction. Units are metres.
function buildScooter(){
 const root=new T.Group(),frame=new T.Group(),wheels=[]
 root.name='花溪 · 蓝色共享电动车'
 root.add(frame)
 const blue=0x138dff,deep=0x1764d9,cyan=0x69e1ff,rubber=0x17212d,seat=0x283342,
   steel=0xb9cede,graphite=0x455669,white=0xf4fbff,red=0xff3842
 // Batch the frame and each rotating wheel using vertex colours.
 let parts=[]
 function add(geo,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  const g=geo.index?geo.toNonIndexed():geo,c=new T.Color(color)
  g.deleteAttribute('uv')
  const rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);parts.push(g)
 }
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.13})
 function batch(node){
  node.add(new T.Mesh(mergeGeometries(parts),paint));parts=[]
 }
 function bar(a,b,r,c){
  const d=vec(...b).sub(vec(...a)),mid=vec(...a).addScaledVector(d,.5)
  const g=new T.CylinderGeometry(r,r,d.length(),10)
  g.applyQuaternion(quat().setFromUnitVectors(vec(0,1,0),d.normalize()))
  add(g,c,...mid.toArray())
 }
 function box(x,y,z,w,h,d,c,angle=0){add(new T.BoxGeometry(w,h,d),c,x,y,z,angle)}
 function oval(x,y,z,w,h,d,c,angle=0){
  add(new T.SphereGeometry(1,24,14).scale(w,h,d),c,x,y,z,angle)
 }
 function light(x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.SphereGeometry(1,20,10),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.15}))
  m.scale.set(w,h,d);m.position.set(x,y,z);frame.add(m)
 }
 // The round tyre, rim and motor housing have no directional tread. Batch
 // them with the frame so their silhouette never resamples at wheel speed.
 // Rotate just three low-contrast hub inserts on each side of each wheel.
 const hub=0x273543
 const insert=new T.MeshStandardMaterial({color:0x7795ac,roughness:paint.roughness,metalness:paint.metalness})
 const detail=insert.color.clone(),base=new T.Color(hub)
 const insertGeometry=new T.RingGeometry(.072,.127,14,1,0,.49)
 const inserts=[]
 for(const sign of [-1,1]){
  for(let i=0;i<3;i++){
   inserts.push(insertGeometry.clone().rotateZ(i*2*PI/3).rotateY(sign*PI/2).translate(sign*.032,0,0))
  }
 }
 const spinner=mergeGeometries(inserts)
 for(const s of [-1,1]){
  const z=s>0?front:-axle
  const wheel=new T.Mesh(spinner,insert)
  wheel.position.set(0,wheelRadius,z);wheels.push(wheel);frame.add(wheel)
  add(new T.TorusGeometry(.178,.044,16,64),rubber,0,wheelRadius,z,0,PI/2)
  add(new T.TorusGeometry(.14,.012,10,64),steel,0,wheelRadius,z,0,PI/2)
  add(new T.CylinderGeometry(.136,.136,.060,48),hub,0,wheelRadius,z,0,0,PI/2)
  add(new T.CylinderGeometry(.067,.067,.115,32),graphite,0,wheelRadius,z,0,0,PI/2)
  const guard=new T.TorusGeometry(.246,.016,10,40,PI*.8).rotateZ(.1*PI).scale(1,1,3.75)
  add(guard,s>0?blue:rubber,0,wheelRadius,z,0,PI/2)
 }
 // Step-through battery deck, moulded panels, saddle and rear light.
 box(0,.163,.056,.304,.096,.615,deep)
 box(0,.215,.095,.324,.026,.477,rubber)
 for(let i=-3;i<=3;i++)box(i*.04,.231,.104,.009,.006,.38,graphite)
 oval(0,.433,-.268,.151,.266,.224,blue,-.29)
 oval(0,.556,-.374,.167,.103,.312,blue)
 oval(0,.59,-.336,.17,.064,.314,cyan)
 oval(0,.62,-.315,.166,.076,.293,rubber)
 oval(0,.685,-.292,.164,.077,.283,seat)
 oval(0,.568,-.627,.132,.055,.061,rubber)
 light(0,.579,-.666,.108,.031,.029,red)
 box(0,.472,-.697,.175,.087,.018,white,.22)
 for(const s of [-1,1]){
  bar([s*.081,.22,-axle],[s*.081,.255,-.135],.028,graphite)
  bar([s*.094,.228,-axle],[s*.117,.56,-.352],.02,steel)
  bar([s*.129,.622,-.434],[s*.129,.685,-.628],.015,steel)
  bar([s*.07,.222,front],[s*.07,.525,.383],.021,steel)
  bar([s*.07,.323,.518],[s*.07,.545,.370],.029,deep)
  bar([s*.154,.48,-.333],[s*.154,.438,-.238],.01,white)
  bar([s*.154,.438,-.238],[s*.154,.51,-.264],.01,white)
  bar([s*.154,.51,-.264],[s*.154,.472,-.174],.01,white)
  box(s*.154,.169,.08,.006,.016,.36,cyan)
 }
 bar([-.13,.685,-.628],[.13,.685,-.628],.016,steel)
 // Steering column, running light, mirror stalks, black grips and wire basket.
 bar([0,.205,.236],[0,.56,.318],.058,blue)
 oval(0,.54,.323,.133,.318,.06,blue,.115)
 oval(0,.611,.37,.1,.211,.04,deep,.115)
 bar([0,.615,.36],[0,.65,.478],.021,graphite)
 bar([0,.735,.35],[0,1.016,.305],.03,graphite)
 oval(0,1.017,.31,.15,.083,.09,blue)
 oval(0,1.039,.248,.09,.046,.045,rubber)
 oval(0,1.054,.223,.067,.026,.028,cyan)
 oval(0,1.01,.376,.109,.06,.036,steel)
 light(0,1.01,.395,.089,.044,.032,0xfff4cf)
 for(const s of [-1,1]){
  bar([0,1.01,.32],[s*.183,gripY,gripZ],.019,steel)
  bar([s*.174,gripY,gripZ],[s*.308,gripY,gripZ],.018,rubber)
  bar([s*.172,1.02,.226],[s*.242,1.157,.273],.007,graphite)
  oval(s*.25,1.165,.27,.062,.041,.02,rubber)
  oval(s*.25,1.165,.261,.055,.034,.016,steel)
  bar([s*.181,1.008,.232],[s*.29,.997,.254],.005,steel)
  for(let j=0;j<=6;j++)bar([s*.14,.612,.47+j*.035],[s*.17,.826,.45+j*.04],.0035,graphite)
  for(let j=-4;j<=4;j++)bar([j*.035,.612,.575+s*.105],[j*.0425,.826,.57+s*.12],.0035,graphite)
 }
 box(0,.61,.574,.289,.018,.218,graphite)
 for(let i=1;i<=3;i++){
  const w=.14+.01*i,y=.61+.072*i,d=.105+.005*i
  for(const s of [-1,1]){
   bar([s*w,y,.57-d],[s*w,y,.57+d],.007,rubber)
   bar([-w,y,.57+s*d],[w,y,.57+s*d],.007,rubber)
  }
 }
 box(0,.725,.696,.197,.106,.008,blue)
 batch(frame)
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#057cef';ctx.fillRect(0,0,384,192);ctx.textAlign='center';ctx.fillStyle='#fff'
 ctx.font='bold 62px Microsoft YaHei,sans-serif';ctx.fillText('花溪出行',192,86)
 ctx.font='bold 42px Arial';ctx.fillText('EV  ·  001',192,151)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const badge=new T.Mesh(new T.PlaneGeometry(.192,.097),new T.MeshBasicMaterial({map:tex}))
 badge.position.set(0,.725,.702);frame.add(badge)
 const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x132131,transparent:true,opacity:.3,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.position.y=.014;shadow.scale.set(.305,.8,1);frame.add(shadow)
 let contrast=1
 function roll(distance,dt){
  const angle=distance/wheelRadius
  // Reduce contrast near the sampling limit (three details per revolution).
  // No history buffer or duplicate wheel; keep the physical roll angle.
  const target=1-T.MathUtils.smoothstep(Math.abs(angle),.24,PI/3)
  contrast+=(target-contrast)*(1-Math.exp(-dt*15))
  insert.color.copy(base).lerp(detail,contrast)
  for(const w of wheels)w.rotation.x=(w.rotation.x+angle)%(2*PI)
 }
 return {root,frame,roll}
}


// Solve once on mounting, using the avatar's native bone lengths.
// Save every edited transform so the animation mixer can take back control.
function mountPose(actor){
 const {root,girl,umbrella}=actor,{model}=girl
 const bone=name=>model.getObjectByName('J_Bip_'+name)
 umbrella.restore();umbrella.base.visible=false
 const original=[]
 model.traverse(b=>{if(b.isBone)original.push([b,b.position.clone(),b.quaternion.clone()])})
 const hips=bone('C_Hips')
 root.position.set(0,0,0);root.quaternion.identity()
 const pos=b=>b.getWorldPosition(vec())
 function orient(b,q){
  b.quaternion.copy(b.parent.getWorldQuaternion(quat()).invert().multiply(q))
 }
 const pitch=a=>quat().setFromAxisAngle(vec(1,0,0),a)
 orient(hips,pitch(0))
 hips.position.add(vec(0,.842,seatZ).sub(pos(hips)))
 for(const n of ['Spine','Chest','UpperChest'])orient(bone('C_'+n),pitch(.157))
 orient(bone('C_Neck'),pitch(.04));orient(bone('C_Head'),pitch(.012))
 function solve(top,mid,end,target,pole,axis){
  const a=pos(top),l=a.distanceTo(pos(mid)),m=pos(mid).distanceTo(pos(end))
  const d=clamp(target.distanceTo(a),Math.abs(l-m)+.001,l+m-.001)
  const dir=target.sub(a).normalize(),reach=(d*d+l*l-m*m)/(2*d)
  pole.addScaledVector(dir,-dir.dot(pole)).normalize()
  const joint=dir.clone().multiplyScalar(reach).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-reach*reach)))
  orient(top,quat().setFromUnitVectors(axis,joint.clone().normalize()))
  orient(mid,quat().setFromUnitVectors(axis,dir.multiplyScalar(d).sub(joint).normalize()))
 }
 for(const s of [-1,1]){
  const limb=n=>bone((s>0?'L_':'R_')+n)
  orient(limb('Shoulder'),pitch(0))
  solve(limb('UpperLeg'),limb('LowerLeg'),limb('Foot'),vec(s*.104,.321,.103),vec(s*.1,0,1),vec(0,-1,0))
  // Counter the forward rotation of the shirt hem at the seated hip.
  // The mount snapshot above also restores these helpers on dismount.
  const hem=model.getObjectByName('J_Sec_'+(s>0?'L':'R')+'_TopsUpperLegBack_01')
  if(hem)hem.position.y+=.032
  orient(limb('Foot'),quat());orient(limb('ToeBase'),quat())
  solve(limb('UpperArm'),limb('LowerArm'),limb('Hand'),vec(s*.235,gripY+.024,gripZ-.059),vec(s*.36,-1,0),vec(s,0,0))
  orient(limb('Hand'),quat().setFromAxisAngle(vec(0,1,0),-s*PI/2))
  for(const name of ['Little','Ring','Middle','Index']){
   for(let j=1;j<=3;j++)limb(name+j).rotation.set(0,0,-s*[0,.65,1.19,.79][j])
  }
 }
 return ()=>{for(const [b,p,q] of original){b.position.copy(p);b.quaternion.copy(q)}}
}

export function createScooter(host,actor){
 const {scene,standHeight:floor,allowed,terrainFactor,spawn}=host
 const {root,frame,roll}=buildScooter()
 scene.add(root)
 const [homeX,homeZ]=spawn
 let velocity=0,parked=0,restore=null,heading=0,steer=0
 function park(x,z,yaw){
  heading=yaw;velocity=parked=steer=0
  roll(0,1)
  root.position.set(x,floor(x,z),z);root.rotation.y=yaw
  frame.rotation.x=slope(x,z,yaw)
 }
 function slope(x,z,h){
  const dx=sin(h),dz=cos(h)
  return Math.atan2(floor(x-dx*axle,z-dz*axle)-floor(x+dx*front,z+dz*front),front+axle)
 }
 park(homeX,homeZ,0)
 const distance=p=>hypot(p.x-root.position.x,p.z-root.position.z)
 function safe(x,z,h){
  if(!allowed(x,z)||terrainFactor(x,z)<1)return false
  const y=floor(x,z),dx=sin(h),dz=cos(h)
  for(const d of [-.74,0,front+wheelRadius]){
   const X=x+dx*d,Z=z+dz*d
   if(!allowed(X,Z)||!allowed(X+.205*dz,Z-.205*dx)||!allowed(X-.205*dz,Z+.205*dx)||
      Math.abs(floor(X,Z)-y)>.165||terrainFactor(X,Z)<1)return false
  }
  return true
 }
 function step(p,dt,throttle,turn){
  const goal=throttle>=0?throttle*host.motion.ride:throttle*1.65
  const accel=goal*velocity<0?6.8:Math.abs(goal)<Math.abs(velocity)?4.6:2.6
  velocity+=clamp(goal-velocity,-dt*accel,dt*accel)
  steer+=(turn-steer)*(1-Math.exp(-dt*12))
  const da=steer*dt*(2.05-.14*Math.abs(velocity))
  const travel=velocity*dt,n=Math.max(1,Math.ceil(Math.abs(travel)/.105))
  let moved=0
  for(let i=0;i<n;i++){
   if(da&&safe(p.x,p.z,heading+da/n))heading+=da/n
   const x=p.x+sin(heading)*travel/n,z=p.z+cos(heading)*travel/n
   if(!safe(x,z,heading)){velocity=0;break}
   p.x=x;p.z=z;moved+=travel/n
  }
  root.position.set(p.x,floor(p.x,p.z),p.z);root.rotation.y=heading
  frame.rotation.x+=(slope(p.x,p.z,heading)-frame.rotation.x)*(1-Math.exp(-dt*18))
  roll(moved,dt)
  return heading-PI
 }
 return {
  distance,step,
  attach(loaded){
   actor=loaded
   if(restore)restore=mountPose(actor)
  },
  returnHome(){
   if(restore)return
   park(homeX,homeZ,0)
   return this.side()
  },
  blocks(x,z){
   const dx=x-root.position.x,dz=z-root.position.z
   if(Math.abs(dx)>1.1||Math.abs(dz)>1.1)return false
   return Math.abs(dx*cos(heading)-dz*sin(heading))<.4&&Math.abs(dx*sin(heading)+dz*cos(heading))<.96
  },
  get riding(){return !!restore},
  get speed(){return Math.abs(velocity)},
  get location(){return root.position},
  get yaw(){return heading},
  mount(p){
   if(restore||distance(p)>2.65)return false
   restore=actor?mountPose(actor):()=>{}
   p.x=root.position.x;p.z=root.position.z;p.yaw=heading-PI;p.pitch=.026
   return true
  },
  ridePose(dt,snap){
   actor.root.position.copy(root.position)
   actor.root.quaternion.copy(root.quaternion).multiply(frame.quaternion)
   actor.look(dt,snap,sin(heading)*velocity,cos(heading)*velocity)
  },
  exit(p,teleport=false){
   if(!restore)return true
   if(!teleport){
    const spot=this.side()
    if(!spot)return false
    Object.assign(p,spot)
   }
   restore();restore=null;park(root.position.x,root.position.z,heading)
   if(actor)actor.root.rotation.set(0,heading,0)
   return true
  },
  side(){
   for(const a of [-PI/2,PI/2,PI,-PI/3,PI/3,0]){
    const d=a===0||a===PI?1.45:1.12
    const x=root.position.x+d*sin(heading+a),z=root.position.z+d*cos(heading+a)
    if(allowed(x,z)&&allowed((x+root.position.x)/2,(z+root.position.z)/2)&&Math.abs(floor(x,z)-root.position.y)<.2)
      return {x,z,yaw:heading+a,pitch:.01}
   }
  },
  tick(p,dt){
   if(restore||hypot(root.position.x-homeX,root.position.z-homeZ)<.02)return
   const away=distance(p),home=hypot(p.x-homeX,p.z-homeZ)
   if(away<4){parked=0;return}
   parked+=dt
   // Returning to the library used to suppress respawn indefinitely.
   if(home>1.45&&(parked>=45||home<8&&away>=8))park(homeX,homeZ,0)
  }
 }
}
