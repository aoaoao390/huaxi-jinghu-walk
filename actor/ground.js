// Adapt two-bone chains to the campus height field without editing the motion clips.
const T=globalThis.THREE, point=()=>new T.Vector3(), rot=()=>new T.Quaternion()
const clamp=T.MathUtils.clamp
export function groundAdapter(girl,surface,legs){
 const chains=legs.map(names=>{
  const [hip,knee,foot,toe]=names.map(name=>girl.model.getObjectByName(name))
  return {hip,knee,foot,toe,a:point(),b:point(),c:point(),target:point(),world:rot()}
 })
 const shoe=girl.ch.parts.find(o=>o.userData.soleIds||(o.material[0]||o.material).name.includes('Shoes'))
 const vertex=point(),goalQ=rot()
 const u=point(),v=point(),pole=point(),axis=point(),goal=point(),mid=point(),r=rot(),q=rot()
 function align(bone,start,end,target){
  r.setFromUnitVectors(u.subVectors(end,start).normalize(),v.subVectors(target,start).normalize())
  bone.parent.getWorldQuaternion(q)
  bone.quaternion.premultiply(r.premultiply(goalQ.copy(q).invert()).multiply(q))
  bone.updateWorldMatrix(false,false)
 }
 function solve({hip,knee,foot,a,b,c,target,world}){
  const thigh=a.distanceTo(b),shin=b.distanceTo(c)
  axis.subVectors(target,a)
  const length=clamp(axis.length(),.15,thigh+shin-.00005)
  axis.normalize()
  const along=(thigh*thigh-shin*shin+length*length)/(2*length)
  // Anatomical pole in the current heading keeps the knee on the same side near extension.
  pole.subVectors(b,a)
  const old=u.subVectors(c,a).normalize()
  pole.addScaledVector(old,-pole.dot(old))
  const facing=v.set(0,0,1).applyQuaternion(girl.root.quaternion)
  if(pole.dot(facing)<.018)pole.copy(facing)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  goal.copy(a).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,thigh*thigh-along*along)))
  align(hip,a,b,goal)
  knee.getWorldPosition(b);foot.getWorldPosition(c)
  align(knee,b,c,target)
  foot.quaternion.copy(knee.getWorldQuaternion(q).invert()).multiply(world)
  hip.updateMatrixWorld(true)
 }
 // Sample a small boot hull (heel, arch, toes). Track the same piece of
 // rubber across frames so toe-off does not pin the ankle in mid-air.
 const floor=surface.stepHeight||surface
 const patch=point(),previous=point()
 const pos=shoe.geometry.attributes.position
 for(const [j,chain] of chains.entries()){
   const subset=shoe.userData.soleIds.filter(i=>(pos.getX(i)>0)===(j===0))
   const extremes=new Set()
   for(const dx of [-.7,0,.7])for(const dz of [-3,-.6,-.22,-.04,0,.14,.5,2]){
     let best=Infinity,idx=0
     for(const i of subset){
       const d=pos.getX(i)*dx+pos.getY(i)+pos.getZ(i)*dz
       if(d<best){best=d;idx=i}
     }
     extremes.add(idx)
   }
   chain.samples=[...extremes];chain.last=-1;chain.anchor=point();chain.shift=point();chain.lift=0;chain.speed=0
 }
 function pin(leg,dt,reset){
   const {c,target,shift,anchor}=leg
   if(reset||leg.last<0){leg.last=-1;shift.setScalar(0);leg.lift=leg.speed=0}
   let gap=Infinity,best=-1
   for(const i of leg.samples){
     shoe.getVertexPosition(i,vertex).applyMatrix4(shoe.matrixWorld)
     const d=vertex.y-floor(vertex.x,vertex.z)
     if(d<gap){gap=d;best=i;patch.copy(vertex)}
   }
   const vel=1/Math.max(.001,dt)
   if(leg.last>=0){
     shoe.getVertexPosition(leg.last,previous).applyMatrix4(shoe.matrixWorld)
     const dx=previous.x-anchor.x+shift.x,dz=previous.z-anchor.z+shift.z
     leg.speed=Math.hypot(dx,dz)*vel
     // Allow a releasing foot to roll. Avoid snapping it back into an anchor
     // when the ankle crosses the support height during an idle crossfade.
     const hold=1-T.MathUtils.smoothstep(gap,.011,.034)
     const other=chains[leg===chains[0]?1:0]
     const soleSupport=T.MathUtils.smoothstep(other.prevGap||0,.009,.025)
     // During a change of gait the same foot can be loaded even when its
     // animation track moves quickly. Let ground clearance decide when to release.
     const release=T.MathUtils.smoothstep(leg.speed,.28,1.23)*(1-soleSupport)
     if(hold>.001&&release<.999){
       previous.subVectors(anchor,previous);previous.y=0
       previous.clampLength(0,.065+.046*soleSupport)
       // Limit the instantaneous correction as support transfers.
       previous.sub(shift).clampLength(0,1.75*dt)
       shift.addScaledVector(previous,hold*(1-release))
     }
     shift.multiplyScalar(Math.exp(-dt*(1-hold*(1-release))*15))
   }
   target.x+=shift.x;target.z+=shift.z
   const h=floor(patch.x+shift.x,patch.z+shift.z)
   leg.gap=patch.y-h
   target.y=c.y+clamp(.002-leg.gap,0,.115)
   leg.last=best
   anchor.copy(patch).add(shift)
 }
 return function adapt(x,y,z,compress,delta,snap,surplus=0){
  const root=girl.root
  root.position.y=y+girl.groundOffset*root.scale.y
  root.updateMatrixWorld(true)
  let sink=0,minimum=Infinity,stance=null
  for(const leg of chains)leg.prevGap=snap||compress<1?0:leg.gap
  for(const leg of chains){
   const {hip,knee,foot,toe,a,b,c,target,world}=leg
   hip.getWorldPosition(a);knee.getWorldPosition(b);foot.getWorldPosition(c);foot.getWorldQuaternion(world)
   toe.getWorldPosition(mid).lerp(c,.38)
   u.set(0,0,1).applyQuaternion(root.quaternion)
   const reach=((mid.x-x)*u.x+(mid.z-z)*u.z)*(compress-1)
   mid.addScaledVector(u,reach)
   let dh=clamp(surface(mid.x,mid.z)-y,-.23,.23)
   target.copy(c).addScaledVector(u,reach);target.y+=dh
   if(compress===1&&shoe)pin(leg,delta,snap)
   else leg.last=-1
   if(compress===1&&surplus>.001){
     // In this clip the left foot passes under the hips at 32% of the
     // cycle, the right half a cycle later. Sweep back through support.
     const action=girl.A.run
     const phase=action.time/action.getClip().duration
     const offset=phase-(leg===chains[0]?.32:.82)
     const d=offset-Math.round(offset)
     const fade=1-T.MathUtils.smoothstep(Math.abs(d),.085,.25)
     const sweep=-.165*Math.tanh(d*surplus/.165)*fade
     target.addScaledVector(u,sweep)
     // Release the sole at the reach limit rather than pulling the pelvis down.
     const len=a.distanceTo(b)+b.distanceTo(c)
     const dx=target.x-a.x,dz=target.z-a.z
     const low=a.y-Math.sqrt(Math.max(0,len*len-dx*dx-dz*dz))
     target.y=Math.max(target.y,low)
   }
   if(compress<1&&shoe&&surface.tread){
     const pos=shoe.geometry.attributes.position
     let lo=Infinity,hi=-Infinity,base=Infinity
     for(let k=0;k<(shoe.userData.soleIds?.length??pos.count);k++){
       const i=shoe.userData.soleIds?.[k]??k
       if((pos.getX(i)>0)!==(leg===chains[0]))continue
       shoe.getVertexPosition(i,vertex).applyMatrix4(shoe.matrixWorld)
       lo=Math.min(lo,vertex.z);hi=Math.max(hi,vertex.z)
       base=Math.min(base,vertex.y)
     }
     const fit=surface.tread(mid.x,(lo+hi)*.5+u.z*reach,(hi-lo)*.5)
     if(fit){
       target.z+=fit.dz
       const clearance=Math.max(0,base-y-.008)
       target.y=c.y+dh*(1-fit.strength)+(fit.level+clearance-base)*fit.strength
     }
   }
   if(compress<1&&shoe&&surface.stepHeight){
     const pos=shoe.geometry.attributes.position
     let air=Infinity
     for(let k=0;k<(shoe.userData.soleIds?.length??pos.count);k++){
       const i=shoe.userData.soleIds?.[k]??k
       if((pos.getX(i)>0)!==(leg===chains[0]))continue
       shoe.getVertexPosition(i,vertex).applyMatrix4(shoe.matrixWorld)
       vertex.sub(c).add(target)
       air=Math.min(air,vertex.y-surface.stepHeight(vertex.x,vertex.z))
     }
     // Lift only the shoe intersecting a tread, before the two-bone solve.
     if(air<0){const lift=Math.min(.032,-air); target.y+=lift; air+=lift}
     if(air<minimum){minimum=air;stance=leg}
   }
   sink=Math.max(sink,a.distanceTo(target)-a.distanceTo(b)-b.distanceTo(c))
  }
  if(compress===1){
   // The faster foot returns under the body during a stop. Recover the lost
   // toe clearance from the crossfade, never lift the supporting foot.
   const stand=girl.A.stand.getEffectiveWeight()
   for(let i=0;i<2;i++){
     const leg=chains[i],other=chains[1-i]
     const active=T.MathUtils.smoothstep(stand,.001,.11)
     const free=T.MathUtils.smoothstep(leg.speed-other.speed,.06,.37)
     const load=1-T.MathUtils.smoothstep(other.gap,.012,.038)
     const lift=.041*active*free*load
     leg.lift+=(lift-leg.lift)*(1-Math.exp(-delta*(lift>leg.lift?30:19)))
     leg.target.y+=Math.max(0,leg.lift-Math.max(0,leg.gap))
   }
  }
  // If both soles are airborne, bias the lower supporting foot down to solid ground.
  if(stance&&minimum>.018){
   stance.target.y-=Math.min(.17,minimum-.015)
   const {a,b,c,target}=stance
   sink=Math.max(sink,a.distanceTo(target)-a.distanceTo(b)-b.distanceTo(c))
  }
  sink=clamp(sink,0,.16)
  root.position.y-=sink
  root.updateMatrixWorld(true)
  for(const leg of chains){
   if(sink<.0001&&leg.c.distanceTo(leg.target)<.0001)continue
   for(const j of [leg.a,leg.b,leg.c])j.y-=sink
   solve(leg)
  }
 }
}
