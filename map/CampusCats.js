// Original campus cats. Local units are decimetres. +Z is the muzzle.
window.createCampusCats=function({scene,camera,floor,court,allowed,meow}){
 const T=THREE,{PI,cos,sin,abs,sqrt,pow,max,min}=Math,{smoothstep:ss,clamp}=T.MathUtils
 const color=n=>new T.Color(n),v=(...p)=>new T.Vector3(...p)
 const cream=color(0xfff4dc),white=color(0xfffbf1),pink=color(0xf18a89),ink=color(0x281e29)
 const light={value:.24}
 const fur=new T.MeshStandardMaterial({roughness:.96,vertexColors:true,side:T.DoubleSide})
 fur.onBeforeCompile=shader=>{
  shader.uniforms.catFill=light
  shader.fragmentShader='uniform float catFill;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight += catFill * diffuseColor.rgb;\n#include <opaque_fragment>')
 }
 // Bake the markings into vertex colours. One indexed mesh per moving part.
 function batch(parent){
  const points=[],colors=[],indices=[]
  function grid(w,h,point){
   const base=points.length/3
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const [x,y,z,c]=point(i/w,j/h)
    points.push(x,y,z);colors.push(c.r,c.g,c.b)
    if(i&&j){
     const n=base+j*(w+1)+i
     indices.push(n-w-2,n-w-1,n,n-w-2,n,n-1)
    }
   }
  }
  function oval(x,y,z,rx,ry,rz,tint,tilt=0,w=20,h=12,shape=null){
   grid(w,h,(u,t)=>{
    const a=(u-.5)*2*PI,b=(t-.5)*PI,k=cos(b)
    const X=k*sin(a),Y=sin(b),Z=k*cos(a)
    const [dx,dy,dz]=shape?shape(X,Y,Z):[X,Y,Z]
    const c=typeof tint==='function'?tint(X,Y,Z):tint
    return [x+dx*rx,y+dy*ry*cos(tilt)-dz*rz*sin(tilt),z+dz*rz*cos(tilt)+dy*ry*sin(tilt),c]
   })
  }
  function strand(path,r,tint,steps=12,sides=6){
   const curve=new T.CatmullRomCurve3(path.map(p=>v(...p)))
   const frames=curve.computeFrenetFrames(steps,false),pos=curve.getSpacedPoints(steps)
   grid(sides,steps,(u,t)=>{
    const i=Math.round(t*steps),a=2*PI*u,k=typeof r==='number'?r:r(t)
    const p=pos[i].clone().addScaledVector(frames.normals[i],k*cos(a)).addScaledVector(frames.binormals[i],k*sin(a))
    return [p.x,p.y,p.z,typeof tint==='function'?tint(t):tint]
   })
  }
  function finish(){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.setIndex(indices);geo.computeVertexNormals()
   const mesh=new T.Mesh(geo,fur)
   mesh.receiveShadow=true;parent.add(mesh)
   return mesh
  }
  return {grid,oval,strand,finish}
 }
 const shadeImage=document.createElement('canvas')
 shadeImage.width=shadeImage.height=96
 const ctx=shadeImage.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48)
 fade.addColorStop(0,'#190e18de');fade.addColorStop(.52,'#150d1466');fade.addColorStop(1,'#130d1300')
 ctx.fillStyle=fade;ctx.fillRect(0,0,96,96)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeImage),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 function make(id,name,x,z,yaw,base,dark,iris){
  const standing=id===0,sitting=id===1,loaf=id===2
  const coat=color(base),stripe=color(dark),eye=color(iris),bib=standing?cream:white
  const root=new T.Group(),head=new T.Group(),torso=new T.Group(),tail=new T.Group()
  root.name=name;root.scale.setScalar(.104);root.rotation.y=yaw;root.position.set(x,floor(x,z),z)
  root.add(torso,tail);torso.add(head);scene.add(root)
  const h=sitting?2.82:loaf?1.36:2.37
  head.position.set(0,h,sitting?.55:1.42)
  const face=batch(head),eyes=[],ears=[]
  const patches=[[0,0,3.54,standing?5.8:4.92]]
  function marking(X,Y,Z){
   const col=coat.clone()
   if(!sitting){
    const stripePhase=Z*15-1.05*cos(Y*4)+.25*X
    col.lerp(stripe,.8*ss(Y,-.49,.39)*ss(cos(stripePhase),.22,.88))
   }
   return col.lerp(bib,ss(-Y,.54,.7)).multiplyScalar(.72+.28*ss(Y,-1,.4))
  }
  // Legs pivot at the shoulder/hip. The same paws tuck under the resting body.
  const ribs=new T.Group(),chest=new T.Group(),legs=[]
  torso.add(ribs,chest)
  const back=batch(ribs)
  back.oval(0,0,0,.762,.785,1.605,marking,0,60,28)
  back.finish()
  const neck=batch(chest)
  neck.oval(0,0,0,.69,.862,.69,(x,y,z)=>coat.clone().lerp(bib,ss(z-y*.3,.4,.56)),0,36,22)
  neck.finish()
  for(const front of [true,false])for(const s of [-1,1]){
   const pivot=new T.Group()
   root.add(pivot)
   const limb=batch(pivot),X=front?.32:.392,L=front?1.78:1.46
   if(!front)limb.oval(0,-.19,0,.409,.739,.49,marking,-.18,32,22)
   const path=front?[[0,.19,-.18],[0,-.42,-.087],[0,-.97,0],[0,-L+.166,.013]]:
    [[0,.14,0],[0,-.43,.17],[0,-.86,-.13],[0,-L+.166,-.034]]
   limb.strand(path,t=>(.164+(front?.202:.165)*(1-ss(t,.13,.77)))*sqrt(1-pow(1-min(1,t*4),2)),
    t=>coat.clone().lerp(bib,ss(t,.66+s*.055,.72+s*.055)),24,18)
   limb.oval(0,-L+.163,.086,.213,.162,.302,bib)
   for(const d of [-1,1])limb.strand([[.065*d,-L+.097,.361],[.068*d,-L+.178,.375],[.064*d,-L+.23,.331]],.007,color(0xba9182),5,4)
   limb.finish()
   legs.push({pivot,front,s,X,L})
  }
  // Rounded kitten cheeks, a white blaze and tapered tabby markings.
  function mask(X,Y,Z){
   const c=coat.clone(),u=abs(X),front=ss(Z,.05,.5)
   if(!sitting){
    const brow=abs(u-.405*Y-.055)
    const m=max(1-ss(u,.008,.012+.121*ss(Y,.223,.832)),1-ss(brow,.013,.022+.105*ss(Y,.23,.77)))
    const cheek=max(1-ss(abs(Y+.17-(u-.75)*.33),.018,.071),1-ss(abs(Y+.365-(u-.76)*.19),.012,.059))
    c.lerp(stripe,min(1,m*ss(Y,.205,.37)+cheek*ss(u,.58,.84)))
   }
   const blaze=sitting?.118:.073
   const border=-.456+.32*(1-ss(u,.125,.72))+.046*cos(X*8)
   const pale=max(1-ss(Y,border-.045,border+.042),1-ss(u,0,max(.0001,blaze*(1-Y*3.7))))
   c.lerp(bib,max(1-ss(Y,-.82,-.62),front*max(pale*(1-ss(Y,.12,.33)),1-ss(Y,border-.045,border+.042))))
   c.lerp(pink,.27*front*Math.exp(-((u-.529)**2/.023+(Y+.274)**2/.007)))
   return c
  }
  face.oval(0,0,0,.955,.828,.796,mask,0,144,82,(x,y,z)=>[x*(1-.086*y+.042*Math.exp(-((y+.31)**2)/.048)),y,z])
  for(const s of [-1,1]){
   // Tapered, rounded pinnae with a recessed rose inner surface.
   const ear=new T.Group();ears.push(ear);head.add(ear);ear.position.set(s*.567,.428,-.045)
   const blade=batch(ear)
   blade.grid(52,28,(u,t)=>{
    const a=(u-.5)*2*PI,r=pow(max(0,1-t),.68),k=.34*r
    const inside=(1-ss(abs(sin(a)+s*.06),.55,.8))*ss(cos(a),.12,.52)*ss(t,.04,.24)*(1-ss(t,.77,.89))
    const c=coat.clone().lerp(stripe,.46*t).lerp(color(0xf4a7a5),inside)
    return [s*.226*t+k*sin(a),t*.79-.117,cos(a)*.223*r-inside*.072*r+.048*t,c]
   })
   for(let j=0;j<3;j++)blade.strand([[s*(.013*j-.103),.076,.117],[s*(.045*j-.084),.149,.186],[s*(.069*j-.094),.273-j*.045,.162]],t=>.042*(1-t),bib,6)
   blade.finish()
   const blink=new T.Group();head.add(blink);eyes.push(blink)
   blink.position.set(.389*s,.001,.718);blink.rotation.y=s*.366
   const e=batch(blink)
   e.oval(0,0,0,.178,.195,.058,ink,0,36,24)
   e.oval(0,-.011,.012,.158,.17,.057,(x,y)=>eye.clone().lerp(ink,.84*ss(y,-.59,.67)),0,32,22)
   e.oval(-.013*s,.018,.045,.097,.139,.039,color(0x14101a),0,28,20)
   e.oval(-.053,.082,.081,.041,.043,.012,white.clone().multiplyScalar(3.1))
   e.oval(.056,-.065,.078,.017,.017,.01,white)
   e.finish()
   face.oval(s*.467,.25,.617,.074,.027,.027,sitting?color(0xd3c2b3):bib)
   face.oval(s*.117,-.219,.763,.151,.103,.053,bib)
   face.strand([[0,-.226,.821],[s*.048,-.258,.819],[s*.095,-.254,.82],[s*.129,-.231,.814]],t=>.013-.005*t,ink,10)
   for(let j=0;j<3;j++){
    const Y=-.174-j*.059
    face.oval(s*(.196-j*.021),Y,.814,.009,.008,.005,color(0x947360),0,8,6)
    face.strand([[s*.25,Y,.78],[s*.684,Y+.07-j*.071,.705],[s*(1.19-.061*j),Y+.09-.103*j,.494]],t=>.008*(1-t*.89),white,10,4)
   }
  }
  face.oval(0,-.163,.81,.084,.055,.039,color(0xb46065),0,24,12,(x,y,z)=>[x*(1+.5*y),y,z])
  face.oval(-.016,-.145,.842,.034,.011,.01,pink)
  face.strand([[0,-.19,.823],[0,-.236,.824]],.011,ink,3)
  face.finish()
  // Blend between an upright travelling tail and a curled resting tail.
  const standingPath=[[0,1.6,-1.26],[.04,2.08,-1.93],[.21,3.11,-2.17],[.604,3.67,-2.134],[.995,3.64,-1.89],[1.1,3.39,-1.84]]
  const curledPath=[[0,.31,-.83],[.71,.26,-1.41],[1.2,.24,-.595],[1.17,.233,.3],[.914,.234,.96],[.426,.231,1.33]]
  function plume(path){
   const b=batch(tail)
   b.strand(path,t=>.196+.028*sin(t*PI)-.042*t,t=>coat.clone().lerp(stripe,sitting?0:.88*ss(cos(32*t),-.26,.3)).lerp(bib,ss(t,.865,.904)),68,12)
   b.oval(...path.at(-1),.155,.155,.155,bib)
   return b.finish()
  }
  const hair=plume(standingPath),curl=plume(curledPath)
  for(const attr of ['position','normal'])hair.geometry.morphAttributes[attr]=[curl.geometry.attributes[attr]]
  hair.updateMorphTargets();tail.remove(curl)
  for(const leg of legs)patches.push([leg.s*leg.X,leg.front?1:-1,.77,.97])
  // Combine the soft body and paw contacts into one transparent draw.
  const xy=[],uv=[],ix=[],geo=new T.BufferGeometry()
  for(const [x,z,w,d] of patches){
   const k=xy.length/3
   for(const a of [-1,1])for(const b of [-1,1]){
    xy.push(x+a*w/2,.065,z+b*d/2);uv.push((a+1)/2,(b+1)/2)
   }
   ix.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xy,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ix)
  root.add(new T.Mesh(geo,shade))
  return {root,torso,head,eyes,ears,tail,id,h,standing,sitting,loaf,ribs,chest,legs,hair,geo,home:root.position.clone(),rest:standing?0:1,stride:0,travel:0,wait:1.7+id,goal:null,watch:false,call:0}
 }
 const cats=[
  make(0,'静湖南岸 · 橘狸',34.37,11.69,-1.12,0xf3a14e,0xb55529,0x94cf97),
  make(1,'中山图书馆 · 黑白猫',...court(-9.42,65.72),.56,0x383546,0x201e2a,0xfec650),
  make(2,'第一教学楼 · 银狸',37.54,37.44,2.42,0x9b9da9,0x464454,0x81cdef)
 ]
 const wrap=a=>Math.atan2(sin(a),cos(a))
 const eyePos=v()
 // Bounds are deliberately inside the rail, plaza curb and teaching-hall steps.
 const radii=[[2.6,.72],[2.2,2.06],[2.3,1.74]]
 function permitted(c,x,z,ev){
  const [rx,rz]=radii[c.id]
  if(((x-c.home.x)/rx)**2+((z-c.home.z)/rz)**2>1)return false
  if(ev&&Math.hypot(x-ev.location.x,z-ev.location.z)<1.1)return false
  for(const s of [-1,1])for(const t of [-1,1]){
   const X=x+.21*s,Z=z+.21*t
   if(!allowed(X,Z)||abs(floor(X,Z)-c.home.y)>.055)return false
  }
  return true
 }
 function pick(c,ev){
  const [rx,rz]=radii[c.id],pos=c.root.position
  for(let j=0;j<12;j++){
   const x=c.home.x+(Math.random()*2-1)*rx,z=c.home.z+(Math.random()*2-1)*rz
   if(Math.hypot(x-pos.x,z-pos.z)>.8&&permitted(c,x,z,ev))return {x,z}
  }
  c.wait=1
 }
 function update(time,phase,dt,player,actor,ev,interaction){
  light.value=[.155,.33,.13][phase]
  if(actor?.root.visible){
   actor.girl.bones.head.getWorldPosition(eyePos)
   eyePos.y+=.075
  }else eyePos.set(player.x,floor(player.x,player.z)+1.50,player.z)
  for(const c of cats){
   const {root,torso,head,eyes,ears,tail,id,h,standing,sitting,loaf,ribs,chest,legs,hair,geo}=c
   const pos=root.position,dist=Math.hypot(player.x-pos.x,player.z-pos.z)
   root.visible=camera.position.distanceToSquared(pos)<42*42
   if(dist>24){c.watch=false;c.call=max(0,c.call-dt);continue}
   const focus=interaction?.cat===c,pet=focus?interaction.pet:0,eat=focus?interaction.eat:0
   const dx=eyePos.x-pos.x,dz=eyePos.z-pos.z
   const watch=focus||(!ev?.riding&&dist<(c.watch?3.65:3.16))
   c.call=max(0,c.call-dt)
   if(watch){
    if(!c.watch&&!c.call){meow(id,dist);c.call=14}
    c.goal=null;c.wait=2.25
   }else if(!c.goal&&(c.wait-=dt)<=0)c.goal=pick(c,ev)
   c.watch=watch
   const aim=watch?Math.atan2(dx,dz):c.goal?Math.atan2(c.goal.x-pos.x,c.goal.z-pos.z):root.rotation.y
   const delta=wrap(aim-root.rotation.y)
   const turning=abs(delta)>.25
   const resting=!standing&&!c.goal&&!turning&&!eat&&!focus
   c.rest=clamp(c.rest+dt*(resting?1.5:-2.3),0,1)
   const rest=ss(c.rest,0,1),sit=sitting?rest:0,tuck=loaf?rest:0
   const step=clamp(delta,-dt*2.55,dt*2.55)*(1-rest*.75)
   root.rotation.y=wrap(root.rotation.y+step)
   let moved=0
   if(c.goal&&abs(delta)<.43&&rest<.12){
    const d=Math.hypot(c.goal.x-pos.x,c.goal.z-pos.z)
    const r=min(dt*(.395+.039*id),d),x=pos.x+r*sin(root.rotation.y),z=pos.z+r*cos(root.rotation.y)
    if(d<.055||!permitted(c,x,z,ev)){c.goal=null;c.wait=3+Math.random()*4}
    else {pos.set(x,floor(x,z),z);moved=r}
   }
   const t=time+id*4.2
   c.travel+=2*PI*(moved+abs(step)*.108)/.462
   const gait=moved>0?1:turning?.48:0
   c.stride+=(gait-c.stride)*(1-Math.exp(-dt*13))
   const stride=c.stride*(1-rest),bounce=stride*.038*cos(2*c.travel)
   torso.position.y=bounce;torso.scale.y=1+.008*sin(t*2.88)
   ribs.position.set(0,1.48-.08*sit-.67*tuck,-.055-.09*sit-.13*tuck)
   ribs.rotation.x=-.04-.89*sit+.12*eat
   ribs.scale.set(1+.22*tuck,1+.08*tuck,1-.13*sit)
   chest.position.set(0,1.79-.09*sit-1.09*tuck-.57*eat,1.01-.68*sit+.24*eat)
   chest.rotation.x=.26-.02*sit+.58*eat
   for(let i=0;i<legs.length;i++){
    const {pivot,front,s,X,L}=legs[i]
    const ph=c.travel+(s<0?PI:0)+(front?0:PI*.7)
    const swing=sin(ph)*stride,up=pow(max(0,cos(ph)),1.55)*stride
    const z=front?1.01-.27*sit+.19*tuck:-1.016+.65*sit+.39*tuck
    const k=front?1-.66*tuck:1-.43*sit-.52*tuck
    const angle=(front?-.61:-.68)*swing
    pivot.rotation.x=angle
    pivot.position.set(s*(X+(front?0:.18*rest)),L*k*cos(angle)+.172*up,z)
    pivot.scale.set(1+(!front?.33*rest:0),k,1+(!front?.31*rest:0))
    const points=geo.attributes.position,offset=z-L*k*sin(angle)+.06
    for(let j=0;j<4;j++)points.setXYZ(4+i*4+j,pivot.position.x+(j>=2?.38:-.38),.065,offset+(j%2?.49:-.49))
   }
   geo.attributes.position.needsUpdate=true
   hair.morphTargetInfluences[0]=rest
   tail.rotation.y=sin(t*1.57)*(.22-.16*rest)+pet*.13*sin(t*5)
   tail.rotation.z=(1-rest)*.135*sin(t*1.84)
   const nod=sin(t*10)*eat
   head.position.set(0,2.37+(h-2.37)*rest+.012*sin(t*2.88)-1.32*eat+.065*nod+.054*pet,1.42-.87*sit+.23*eat)
   const look=clamp(wrap(aim-root.rotation.y),-.78,.78)
   const pitch=clamp(Math.atan2(eyePos.y-pos.y-head.position.y*.104,Math.hypot(dx,dz)),-.1,.76)
   const targetPitch=(watch?-pitch:-.044)*(1-eat)+.64*eat+.06*nod
   const ease=1-Math.exp(-dt*9)
   c.pitch=(c.pitch||0)+(targetPitch-(c.pitch||0))*ease
   c.gaze=(c.gaze||0)+((watch?look:.163*sin(.85*t))-(c.gaze||0))*ease
   head.rotation.set(c.pitch+.028*sin(t*1.25),c.gaze,.048*sin(t*1.17)+.12*pet,'YXZ')
   const blink=ss(abs((t+2.1)%(4.13+id*.19)-1.64),.017,.133)
   for(let i=0;i<2;i++){
    eyes[i].scale.y=.054+.946*blink*(1-.19*tuck)*(1-.94*pet)*(1-.4*eat)
    ears[i].rotation.z=(i?-1:1)*(.222*pow(max(0,sin(t*1.45+2*i)),26)+.22*pet)
   }
  }
 }
 return {cats,update}
}
