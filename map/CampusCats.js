// Original campus cats. Local units are decimetres. +Z is the muzzle.
window.createCampusCats=function({scene,camera,floor,court}){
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
  const body=batch(torso),face=batch(head),eyes=[],ears=[]
  const patches=[[0,0,3.54,standing?5.8:4.92]]
  function marking(X,Y,Z){
   const col=coat.clone()
   if(!sitting){
    const stripePhase=Z*15-1.05*cos(Y*4)+.25*X
    col.lerp(stripe,.8*ss(Y,-.49,.39)*ss(cos(stripePhase),.22,.88))
   }
   return col.lerp(bib,ss(-Y,.54,.7)).multiplyScalar(.72+.28*ss(Y,-1,.4))
  }
  function paw(s,X,Z){
   patches.push([s*X,Z,.77,.97])
   body.oval(s*X,.163,Z,.213,.162,.302,bib)
   for(const d of [-1,1])body.strand([[s*X+.065*d,.097,Z+.275],[s*X+.068*d,.178,Z+.289],[s*X+.064*d,.23,Z+.245]],.007,color(0xba9182),5,4)
  }
  if(standing){
   body.oval(0,1.48,-.05,.725,.77,1.61,marking,-.04,60,26)
   body.oval(0,1.79,1.01,.674,.83,.69,(x,y,z)=>coat.clone().lerp(bib,ss(z-y*.3,.42,.54)),.26,36,20)
  }else if(sitting){
   body.oval(0,1.36,-.12,.83,1.36,.88,marking,.32,36,26)
   body.oval(0,1.73,.32,.721,.99,.681,(x,y,z)=>coat.clone().lerp(bib,ss(z+.2*y+.06*cos(15*x),.56,.68)),.25,44,26)
  }else{
   body.oval(0,.801,-.195,.95,.857,1.64,marking,-.025,60,30)
   body.oval(0,.708,1.035,.73,.654,.66,bib)
  }
  for(const s of [-1,1]){
   if(!loaf){
    const zz=(standing?1:.71)+s*(standing?.118:.027),xx=s>0?.319:.295
    body.strand([[s*.32,1.97,zz-.28],[s*.39,1.43,zz-.128],[s*xx,.93,zz-.043],[s*xx,.41,zz],[s*xx,.158,zz+.015]],
     t=>(.164+.205*(1-ss(t,.13,.77)))*sqrt(1-pow(1-min(1,t*4),2)),
     t=>coat.clone().lerp(bib,ss(t,.66+s*.055,.72+s*.055)),24,18)
    paw(s,xx,zz+.086)
   }else paw(s,.28,1.30)
   if(standing){
    const zz=-1.02-s*.085
    body.oval(.39*s,1.29,zz,.395,.852,.49,marking,-.18,32,22)
    body.strand([[.406*s,1.17,zz+.082],[.385*s,.661,zz-.243],[.376*s,.281,zz-.161],[.37*s,.112,zz-.11]],t=>.16+.105*(1-ss(t,0,.55)),t=>coat.clone().lerp(bib,ss(t,.59,.66)),16,14)
    paw(s,.37,zz-.056)
   }else{
    body.oval(.574*s,.598,-.342,.431,.605,.798,marking,-.32,36,21)
    if(sitting)body.oval(.608*s,.185,.191,.264,.181,.48,bib)
   }
  }
  body.finish()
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
  const plume=batch(tail)
  tail.position.set(0,standing?1.6:.23,standing?-1.26:-.83)
  const path=standing?[[0,0,0],[.04,.48,-.674],[.21,1.51,-.91],[.604,2.07,-.874],[.995,2.04,-.629],[1.1,1.79,-.58]]:
   [[0,.08,0],[.71,.03,-.58],[1.2,.01,.235],[1.17,.003,1.13],[.914,.004,1.792],[.426,.001,2.16]]
  const tailColor=t=>coat.clone().lerp(stripe,sitting?0:.88*ss(cos(32*t),-.26,.3)).lerp(bib,ss(t,.865,.904))
  plume.strand(path,t=>.196+.028*sin(t*PI)-.042*t,tailColor,88,16)
  plume.oval(...path.at(-1),.155,.155,.155,bib)
  plume.finish()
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
  return {root,torso,head,eyes,ears,tail,id,h,standing,loaf}
 }
 const cats=[
  make(0,'静湖南岸 · 橘狸',34.37,11.69,-1.12,0xf3a14e,0xb55529,0x94cf97),
  make(1,'中山图书馆 · 黑白猫',...court(-9.42,65.72),.56,0x383546,0x201e2a,0xfec650),
  make(2,'第一教学楼 · 银狸',37.54,37.44,2.42,0x9b9da9,0x464454,0x81cdef)
 ]
 return function updateCats(time,phase){
  light.value=[.155,.33,.13][phase]
  for(const {root,torso,head,eyes,ears,tail,id,h,standing,loaf} of cats){
   const dx=camera.position.x-root.position.x,dz=camera.position.z-root.position.z,d2=dx*dx+dz*dz
   root.visible=d2<42*42
   if(!root.visible||d2>22*22)continue
   const t=time+id*4.2,breath=sin(t*2.88)
   const angle=Math.atan2(dx,dz)-root.rotation.y
   const attention=(1-ss(d2,4,60))*ss(cos(angle),-.38,.55)
   const look=clamp(Math.atan2(sin(angle),cos(angle)),-.62,.62)
   const pitch=clamp(Math.atan2(camera.position.y-root.position.y-h*root.scale.y,sqrt(d2)),-.16,.35)
   head.rotation.set(-pitch*attention+.039*sin(t*1.25),look*attention+.207*sin(.85*t)*(1-attention),.054*sin(t*1.17),'YXZ')
   head.position.y=h+.012*breath
   torso.scale.y=1+.008*breath
   tail.rotation.y=sin(t*1.57)*(standing?.31:.087)
   tail.rotation.z=standing?.135*sin(t*1.84):0
   const blink=ss(abs((t+2.1)%(4.13+id*.19)-1.64),.017,.133)
   for(let i=0;i<2;i++){
    eyes[i].scale.y=.054+.946*blink*(loaf?.8:1)
    ears[i].rotation.z=(i?-1:1)*.222*pow(max(0,sin(t*1.45+2*i)),26)
   }
  }
 }
}
