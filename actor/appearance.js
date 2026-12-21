import { GLTFLoader } from './GLTFLoader.js'
import { MToonMaterialLoaderPlugin, VRMSpringBoneLoaderPlugin } from './vrm.js'
const T=globalThis.THREE
export function toonLoader(){
 return new GLTFLoader().register(p=>new MToonMaterialLoaderPlugin(p))
   .register(p=>new VRMSpringBoneLoaderPlugin(p))
}

// Footprints follow the fitted sole rather than the hip. Do not span a riser.
function contact(root,height,wide,inverse){
 const plane=new T.PlaneGeometry(1,1,4,6)
 const coverage=new T.BufferAttribute(new Float32Array(plane.attributes.position.count),1)
 plane.setAttribute('coverage',coverage)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  polygonOffsetUnits:-1,uniforms:{density:{value:0}},
  vertexShader:'attribute float coverage;varying float mask;varying vec2 vUv;void main(){mask=coverage;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv; varying float mask; uniform float density;
   void main(){vec2 d=vUv*2.-1.;float a=max(0.,1.-dot(d,d));
     gl_FragColor=vec4(.008,.007,.011,mask*density*a*a);
     #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(plane,mat)
 mesh.frustumCulled=false
 root.add(mesh)
 const {position,uv}=plane.attributes,v=new T.Vector3()
 return (p,heading)=>{
  const y=height(p.x,p.z),lift=Math.max(0,p.y-y-.07)
  const amount=wide ? .19:.46*(1-T.MathUtils.smoothstep(lift,0,.21))
  mesh.visible=amount>.005
  if(!mesh.visible)return
  mat.uniforms.density.value=amount
  const c=Math.cos(heading),s=Math.sin(heading)
  for(let i=0;i<position.count;i++){
    const dx=(uv.getX(i)-.5)*(wide?1.02:.265+lift)
    const dz=(.5-uv.getY(i))*(wide ? .86:.46+lift)
    v.set(p.x+c*dx+s*dz,y,p.z-s*dx+c*dz)
    const h=height(v.x,v.z)
    const same=Math.abs(h-y)<.065
    coverage.setX(i,same?1:0)
    if(same)v.y=h
    v.y+=.009
    v.applyMatrix4(inverse)
    position.setXYZ(i,v.x,v.y,v.z)
  }
  position.needsUpdate=coverage.needsUpdate=true
 }
}
export function appearance(gltf,root,surface,config){
 const hair=gltf.userData.vrmSpringBoneManager
 const materials=gltf.userData.vrmMToonMaterials
 if(!hair||!materials?.length)throw Error('Missing VRoid materials or spring bones')
 // VRoid stores the painted glint in an emissive map. Colour it with
 // the actual light on the hair instead of keeping a gold stripe at night.
 // All UVs are static. Upload alpha cutoffs once, including outline passes.
 for(const mat of materials){
   mat.update(0)
   if(!mat.name.includes('Hair')||mat.isOutline)continue
   mat.fragmentShader=mat.fragmentShader.replace('col += totalEmissiveRadiance;',
       'col += totalEmissiveRadiance * clamp(0.08 + 0.62 * rimMix, vec3(0.08), vec3(0.60));')
 }
 // Braids: follow neck movement, reduce the effect of the running stride on the tips.
 const neck=gltf.scene.getObjectByName(config.bones.neck)
 for(const joint of hair.joints){
   joint.center=neck
   joint.settings.stiffness*=2.1
   joint.settings.dragForce=.49
 }
 const inverse=new T.Matrix4()
 const floor=surface.stepHeight||surface
 const feet=config.legs.map(([,,ankle,toe])=>({
   ankle:gltf.scene.getObjectByName(ankle),toe:gltf.scene.getObjectByName(toe),shadow:contact(root,floor,false,inverse)
 }))
 const pool=contact(root,floor,true,inverse),p=new T.Vector3(),q=new T.Vector3()
 const drag=new T.Vector3(),target=new T.Vector3()
 return (dt,snap,vx,vz)=>{
   root.updateMatrixWorld(true)
   if(snap){drag.setScalar(0);hair.reset()}
   drag.lerp(target.set(-vx,0,-vz),1-Math.exp(-7*dt))
   const speed=drag.length()
   for(const joint of hair.joints){
     joint.settings.gravityPower=Math.min(.125,speed*.037)
     joint.settings.gravityDir.copy(drag).normalize()
   }
   if(dt>0)hair.update(Math.min(dt,1/30))
   inverse.copy(root.matrixWorld).invert()
   pool(root.position,root.rotation.y)
   for(const leg of feet){
     p.setFromMatrixPosition(leg.ankle.matrixWorld)
     q.setFromMatrixPosition(leg.toe.matrixWorld)
     const yaw=Math.atan2(q.x-p.x,q.z-p.z)
     leg.shadow(p.lerp(q,.48),yaw)
   }
 }
}
