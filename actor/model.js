import { toonLoader,appearance } from './appearance.js'
import { umbrellaRig } from './umbrella.js'
import { groundAdapter } from './ground.js'
const T=globalThis.THREE
export async function loadModel(renderer,camera,surface,config,weather,motion,loadRig){
 const loader=toonLoader()
 const gltf=await (loadRig?loadRig(loader,config.model):loader.loadAsync(config.model))
 const model=gltf.scene,root=new T.Group(),parts=[]
 root.add(model);root.scale.setScalar(config.scale)
 model.traverse(o=>{
   if(!o.isSkinnedMesh)return
   parts.push(o)
   o.castShadow=false;o.receiveShadow=true
   o.frustumCulled=false
   if(!(o.material[0]||o.material).name.includes('Shoes'))return
   // The original VRoid shares one vertex buffer between all clothing primitives.
   const geom=o.geometry
   o.userData.soleIds=Array.from(new Set(geom.index.array)).filter(i=>geom.attributes.position.getY(i)<.105)
 })
 if(!parts.some(m=>m.userData.soleIds?.length))throw Error('No shoe vertices')
 const mixer=new T.AnimationMixer(model)
 const clip=gltf.animations.find(a=>a.name===config.walk)
 const armGoal=new T.Quaternion()
 const walk=mixer.clipAction(clip).play().setEffectiveWeight(0)
 const jog=gltf.animations.find(a=>a.name===config.run)
 const run=mixer.clipAction(jog).play().setEffectiveWeight(0)
 // Keep the source stride lengths separate from the speed that selects the gait.
 const walkSpeed=motion?.walk??config.speed,runSpeed=motion?.run??config.runSpeed
 const walkLength=clip.duration*config.speed,runLength=jog.duration*config.runSpeed
 // Each full mocap cycle contains two footfalls. Limit the blended cycle,
 // not just the distance term, so the shorter walk stride cannot spike at launch.
 const maxRunHz=(config.runStepsPerMinute??180)/120
 const stand=mixer.clipAction(gltf.animations.find(a=>a.name==='Idle')).play()
 // Breathing layered on top of the sampled chest rotations.
 const axis=new T.Vector3(1,0,0),breath=new T.Quaternion()
 const bones=Object.fromEntries(Object.entries(config.bones).map(([key,name])=>[key,model.getObjectByName(name)]))
 const girl={root,model,ch:{parts},A:{walk,stand,run},bones,mixer,groundOffset:config.groundOffset}
 const look=appearance(gltf,root,surface,config)
 const umbrella=umbrellaRig(girl,weather)
 const adapt=groundAdapter(girl,surface,config.legs)
 // Table sampled offline on the skinned VRoid shirt at each gait phase.
 const upper=['L','R'].map(s=>model.getObjectByName('J_Bip_'+s+'_UpperArm'))
 const forward=new T.Vector3(),parentQ=new T.Quaternion()
 function clearHem(mix,weight){
   if(mix<=0||mix>=1)return
   for(const bone of upper){
     const lut=config.armBlend[bone.name.includes('_L_')?0:1]
     const row=mix*(lut.length-1),j=Math.floor(row),n=lut[0].length
     const col=run.time/jog.duration*n,k=Math.floor(col)%n,next=(k+1)%n
     const u=col-Math.floor(col)
     const a=T.MathUtils.lerp(lut[j][k],lut[j][next],u)
     const b=T.MathUtils.lerp(lut[j+1][k],lut[j+1][next],u)
     const correction=T.MathUtils.lerp(a,b,row-j)*.0001*weight
     if(Math.abs(correction)<1e-6)continue
     bone.parent.getWorldQuaternion(parentQ)
     forward.set(0,0,1).applyQuaternion(root.quaternion).applyQuaternion(parentQ.invert())
     bone.quaternion.premultiply(armGoal.setFromAxisAngle(forward,correction))
   }
 }
 // Rotate the chest into a bend and let the gaze lead the body.
 // Leave the lower chain independent for ground contact.
 const cuffs=upper.map(bone=>model.getObjectByName(bone.name.replace('UpperArm','Hand')))
 const handPos=new T.Vector3(),inverseHeading=new T.Quaternion()
 function clearTurn(bank,weight){
   if(Math.abs(bank)<.002)return
   inverseHeading.copy(root.quaternion).invert()
   for(let i=0;i<upper.length;i++){
     const bone=upper[i],side=bone.name.includes('_L_')?1:-1
     cuffs[i].getWorldPosition(handPos).sub(root.position).applyQuaternion(inverseHeading)
     // Permit free forward reach; only steer the trailing hand past the moving hem.
     const low=1-T.MathUtils.smoothstep(handPos.y,.92,1.02)
     const near=1-T.MathUtils.smoothstep(Math.abs(handPos.z),.115,.195)
     const amount=near*low*weight*Math.abs(bank)*(side*bank<0 ? .44 : .21)
     if(amount<.0001)continue
     bone.parent.getWorldQuaternion(parentQ)
     forward.set(0,0,1).applyQuaternion(root.quaternion).applyQuaternion(parentQ.invert())
     bone.quaternion.premultiply(armGoal.setFromAxisAngle(forward,side*amount))
   }
 }
 const spine=model.getObjectByName('J_Bip_C_Spine')
 const tilt=new T.Quaternion(),yawAxis=new T.Vector3(0,1,0),bankAxis=new T.Vector3(0,0,1)
 const st={speed:0,drive:0,settle:0,pace:0,headingRate:0,lastHeading:0,bank:0,lead:0,mix:0,mvS:0,yaw:0,x:0,z:0}
 function update(dt,time,p,y,vx,vz,snap,stride){
   if(snap){st.yaw=p.yaw+Math.PI;st.bank=st.lead=st.mix=st.mvS=0;vx=vz=0;st.speed=st.drive=st.settle=st.pace=st.headingRate=0;st.lastHeading=st.yaw;walk.time=run.time=0}
   const speed=Math.hypot(vx,vz),rate=speed/(config.speed*(.19+.81*stride))
   let error=0,turn=0
   if(speed>.05){
     const delta=Math.atan2(vx,vz)-st.yaw
     error=Math.atan2(Math.sin(delta),Math.cos(delta))
     const d=Math.atan2(vx,vz)-st.lastHeading
     if(dt>0&&speed>.25)turn=T.MathUtils.clamp(Math.atan2(Math.sin(d),Math.cos(d))/dt,-2.6,2.6)
     st.lastHeading=st.yaw+error
     st.headingRate+=(turn-st.headingRate)*(1-Math.exp(-dt*13))
     st.yaw+=T.MathUtils.clamp((error+.076*st.headingRate)*(1-Math.exp(-dt*9)),-7*dt,7*dt)
   }
   if(speed<=.05){st.headingRate=0;st.lastHeading=st.yaw}
   st.x=p.x;st.z=p.z
   st.mvS+=(T.MathUtils.smoothstep(rate,.018,.91)-st.mvS)*(1-Math.exp(-dt*12))
   if(st.mvS<.0001&&speed<.02)st.mvS=0
   root.position.set(p.x,y,p.z);root.rotation.y=st.yaw
   // Run and Walk have left contact at the same normalized phase.
   // Blend using measured speed so a blocked character cannot run in place.
   const requested=stride<1?0:T.MathUtils.smoothstep(speed,walkSpeed*1.025,runSpeed)
   // Critically damped gait selection. Preserve phase on both clips even as
   // stride changes. A resting walker starts at mid-swing, independent of time spent idle.
   const omega=23,decay=Math.exp(-omega*dt),offset=st.mix-requested
   const delta=(st.pace+omega*offset)*dt
   st.pace=(st.pace-omega*delta)*decay
   let mix=st.mix=T.MathUtils.clamp(requested+(offset+delta)*decay,0,1)
   if(stride<1||Math.abs(mix-requested)<.0002){st.mix=mix=requested;st.pace=0}
   const running=mix*st.mvS
   const travel=speed/(.19+.81*stride)
   const limit=stride<1?1.35/clip.duration:T.MathUtils.lerp(Math.min(maxRunHz,1.33),maxRunHz,mix)
   let frequency=Math.min(limit,travel/T.MathUtils.lerp(walkLength,runLength,mix))
   if(st.mvS<.999)frequency=Math.max(frequency,.54/clip.duration*T.MathUtils.smoothstep(speed,0,.34))
   if(st.mvS===0){walk.time=run.time=0;frequency=0}
   walk.timeScale=frequency*clip.duration
   run.timeScale=frequency*jog.duration
   walk.setEffectiveWeight(st.mvS-running)
   run.setEffectiveWeight(running)
   stand.setEffectiveWeight(1-st.mvS)
   girl.groundOffset=config.groundOffset*(1-running)
   umbrella?.restore()
   mixer.update(dt)
   const w=st.mvS
   clearHem(mix,w)
   if(w>.0001&&w<.9999){
     // Only protect the near-hip pass where spherical interpolation cuts
     // through the shirt between two otherwise clear arm poses.
     inverseHeading.copy(root.quaternion).invert()
     for(let i=0;i<upper.length;i++){
       cuffs[i].getWorldPosition(handPos).sub(root.position).applyQuaternion(inverseHeading)
       const edge=1-T.MathUtils.smoothstep(Math.abs(handPos.z),.094,.17)
       const amount=.049*edge*4*w*(1-w)
       upper[i].parent.getWorldQuaternion(parentQ)
       forward.set(0,0,1).applyQuaternion(root.quaternion).applyQuaternion(parentQ.invert())
       upper[i].quaternion.premultiply(armGoal.setFromAxisAngle(forward,i?-amount:amount))
     }
   }
   const yawRate=T.MathUtils.clamp(error*5+.72*st.headingRate,-2,2)
   st.bank+=(-Math.atan2(yawRate*speed,9.81)*.31*w-st.bank)*(1-Math.exp(-dt*9))
   st.lead+=(T.MathUtils.clamp(error+.12*st.headingRate,-.34,.34)*w-st.lead)*(1-Math.exp(-dt*14))
   if(Math.abs(st.bank)+Math.abs(st.lead)>.0001){
     spine.quaternion.multiply(tilt.setFromAxisAngle(bankAxis,st.bank*.65))
     bones.chest.quaternion.multiply(tilt.setFromAxisAngle(bankAxis,st.bank*.35))
     bones.upperChest.quaternion.multiply(tilt.setFromAxisAngle(yawAxis,st.lead*.31))
     bones.head.quaternion.multiply(tilt.setFromAxisAngle(yawAxis,st.lead*.60))
     bones.head.quaternion.multiply(tilt.setFromAxisAngle(bankAxis,-st.bank*.68))
   }
   // Additional pitch comes from measured acceleration, never from elapsed
   // animation time. Thorax leads on push-off, arms continue forward on braking.
   const acceleration=(speed-st.speed)/Math.max(dt,.001)
   st.speed=speed
   const impulse=T.MathUtils.clamp(acceleration/9,-1,1)
   st.drive+=(impulse-st.drive)*(1-Math.exp(-dt*13))
   st.settle+=(st.drive-st.settle)*(1-Math.exp(-dt*7))
   const lean=.062*st.drive+.022*(st.drive-st.settle)
   if(Math.abs(lean)>.00001){
     spine.quaternion.multiply(tilt.setFromAxisAngle(axis,lean*.48))
     bones.chest.quaternion.multiply(tilt.setFromAxisAngle(axis,lean*.52))
     bones.neck.quaternion.multiply(tilt.setFromAxisAngle(axis,-lean*.42))
     bones.head.quaternion.multiply(tilt.setFromAxisAngle(axis,-lean*.41))
   }
   clearTurn(st.bank,w)
   const br=Math.sin(time*1.45)*(1-st.mvS*.7)
   bones.chest.quaternion.multiply(breath.setFromAxisAngle(axis,br*.014))
   bones.upperChest.quaternion.multiply(breath.setFromAxisAngle(axis,br*.01))
   // Feed only the surplus travel into the existing foot IK. Keep ordinary
   // walk, jog, braking and stair contacts on their original calibration.
   const surplus=running*running*Math.max(0,speed/Math.max(frequency,1/jog.duration)-runLength)
   adapt(p.x,y,p.z,stride,dt,snap,surplus)
   umbrella?.apply(dt,time,running,snap)
   look(dt,snap,vx,vz)
 }
 return {root,st,girl,umbrella,look,speed:walkSpeed,update}
}
