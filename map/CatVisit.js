// Temporary crouch overlay. Native VRoid bones are restored on every exit.
window.createCatVisit=function(host){
 const {scene,cam,p,floor,allowed,reset,pop,moveKeys,face,ui}=host
 const T=THREE,{sin,cos,PI,abs,max,min,hypot}=Math,{clamp,smoothstep:ss,lerp}=T.MathUtils
 const vec=(...a)=>new T.Vector3(...a),quat=()=>new T.Quaternion()
 const yaw=a=>quat().setFromAxisAngle(vec(0,1,0),a)
 const pitch=a=>quat().setFromAxisAngle(vec(1,0,0),a)
 const roll=a=>quat().setFromAxisAngle(vec(0,0,1),a)
 const wrap=a=>Math.atan2(sin(a),cos(a))
 const food=new T.Group(),dish=new T.Group(),pieces=[]
 scene.add(food);food.add(dish);food.visible=false
 function mesh(g,c,y){
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.74,side:T.DoubleSide}))
  dish.add(m);m.position.y=y
  return m
 }
 mesh(new T.CylinderGeometry(.082,.093,.044,36,1,true),0x489f97,.022)
 mesh(new T.CylinderGeometry(.081,.082,.01,36),0xffefd8,.035)
 mesh(new T.TorusGeometry(.081,.005,8,36),0xd8f5dd,.044).rotation.x=PI/2
 const kibble=new T.DodecahedronGeometry(.009)
 for(let i=0;i<24;i++){
  const m=mesh(kibble,[0xb36239,0xe7a25a,0x91452b][i%3],.047+.015*(1-i/24))
  const r=.013* Math.sqrt(i)
  m.position.x=r*cos(2.4*i);m.position.z=r*sin(2.4*i)
  pieces.push(m)
 }
 // VRoid shares the body vertex buffer across materials. Only gather the
 // shorts' own cuff vertices, never the skin, and keep the exact rest values.
 function shortsFold(girl){
  const shorts=girl.ch.parts.find(m=>(m.material[0]||m.material).name.includes('_Bottoms_'))
  if(!shorts?.geometry.index)return ()=>{}
  const g=shorts.geometry,p=g.attributes.position,rows=[]
  for(const i of new Set(g.index.array)){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const cuff=1-ss(y,.64,.875)
   if(y>.95)continue
   const under=1-ss(z,-.084,.019)
   // Gather the underside into the thigh crease, leaving the outer seam long.
   const tuck=under*(1-ss(abs(x),.087,.146))
   // The raised right heel brings that calf closer. Ease the folded panel
   // around it without pulling the visible outside edge up the leg.
   const right=(1-ss(x,-.03,0))*(1-ss(-x,.103,.145))
   const back=right*under*(1-ss(y,.793,.842))
   const front=(1-ss(abs(x),.067,.118))*ss(z,.058,.1)*ss(y,.755,.822)*(1-ss(y,.88,.95))
   rows.push([i,y,z,cuff*(.009+.056*under+.029*tuck)+.012*back,
    cuff*(.035*under+.05*tuck)+.036*back-.042*front])
  }
  let last=0
  return w=>{
   const fold=ss(w,.49,1)
   if(last===fold)return
   for(const [i,y,z,dy,dz] of rows){
    p.setY(i,y+dy*fold);p.setZ(i,z+dz*fold)
   }
   last=fold;p.needsUpdate=true
  }
 }
 function rig(actor){
  const {girl,root,umbrella}=actor
  umbrella.restore();umbrella.base.visible=false
  const bones=new Map(),rest=[]
  girl.model.traverse(b=>{
   if(!b.isBone)return
   bones.set(b.name.slice(6),b)
   rest.push([b,b.position.clone(),b.quaternion.clone()])
  })
  const hips=bones.get('C_Hips')
  const pos=b=>b.getWorldPosition(vec())
  function orient(b,q){
   b.quaternion.copy(b.parent.getWorldQuaternion(quat()).invert().multiply(q))
  }
  function solve(a,b,c,end,pole,axis){
   const start=pos(a),middle=pos(b),l=start.distanceTo(middle),m=middle.distanceTo(pos(c))
   const line=end.clone().sub(start),d=clamp(line.length(),abs(l-m)+.001,l+m-.001)
   line.normalize()
   const along=(d*d+l*l-m*m)/(2*d)
   pole.addScaledVector(line,-line.dot(pole)).normalize()
   const joint=line.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,l*l-along*along)))
   orient(a,quat().setFromUnitVectors(axis,joint.clone().normalize()))
   orient(b,quat().setFromUnitVectors(axis,line.multiplyScalar(d).sub(joint).normalize()))
  }
  const restore=()=>{for(const [b,v,q] of rest){b.position.copy(v);b.quaternion.copy(q)}}
  const fold=shortsFold(girl)
  let breath=0
  return {restore(){restore();fold(0)},pose(dt,w,dir,stroke,reach,drop,standby,snap){
   restore()
   fold(w)
   root.visible=true;root.position.set(0,0,0);root.quaternion.identity()
   breath+=dt*1.85
   const extend=reach+drop,lean=.145*reach+.28*drop+.009*sin(breath)
   const shift=.009-.006*extend,turn=.065+.13*extend
   // Absolute torso angles. The lower back stays straighter than the shoulders.
   const torso=(name,bend,twist,tilt)=>orient(bones.get('C_'+name),
    roll(tilt*w).multiply(yaw(twist*w)).multiply(pitch(bend*w)))
   // Capture planted feet before lowering the pelvis. Close the stance early.
   const feet=[pos(bones.get('L_Foot')),pos(bones.get('R_Foot'))]
   orient(hips,pitch(.105*w))
   const base=pos(hips)
   hips.position.add(vec(shift,.306-.006*drop,-.103+.008*extend).sub(base).multiplyScalar(w))
   torso('Spine',.42+lean*.82,0,-.042)
   torso('Chest',.68+lean,turn*.55,-.055)
   torso('UpperChest',.80+lean,turn,-.065+.08*extend)
   torso('Neck',.64+.12*drop,.01,-.04)
   torso('Head',standby?.18:.56+.13*drop,-.045,-.065+.045*extend)
   for(const s of [1,-1]){
    const limb=n=>bones.get((s===1?'L_':'R_')+n)
    const ankle=limb('Foot'),target=feet[s===1?0:1].lerp(vec(s*.041,.099,-.084+s*.009),ss(w,0,.65))
    const heel=(s===1?.055:.155)*ss(w,.56,1)
    target.y=.099+.132*sin(heel)
    const knee=limb('LowerLeg')
    solve(limb('UpperLeg'),knee,ankle,target,vec(-s*.176,0,1),vec(0,-1,0))
    // VRoid's hem helpers follow the thigh. Unfold the back and sides as
    // the hip flexes. restore() resets these offsets on every frame and exit.
    const hem=ss(w,.3,1)
    limb('TopsUpperLegBack_01')?.position.add(vec(0,.066,.012).multiplyScalar(hem))
    limb('TopsUpperLegSide_01')?.position.add(vec(s*.018,-.066,-.01).multiplyScalar(hem))
    limb('TopsUpperLegFront_01')?.position.add(vec(s*.008,-.03,.018).multiplyScalar(hem))
    orient(ankle,pitch(heel));orient(limb('ToeBase'),quat())
    const hand=limb('Hand'),handPos=s===1?pos(knee).add(vec(.012,.054,-.005)):vec(-.135,.403,.255)
    if(s===-1){
     handPos.lerp(vec(-.017,.355+.005*sin(stroke*2),.448+.036*sin(stroke)),reach)
     handPos.lerp(vec(-.04,.17,.362),drop)
     // Let the hand clear the knee on the way to the bowl.
     handPos.y+=.065*sin(PI*extend)
     handPos.z+=.059*sin(PI*drop)
    }
    orient(limb('Shoulder'),yaw(turn*w).multiply(pitch(.09*w)))
    solve(limb('UpperArm'),limb('LowerArm'),hand,handPos,vec(s*.48,-1,-.8),vec(s,0,0))
    const wrist=s===1?.55:.88-.71*reach
    orient(hand,yaw(s===1?-.32:.11*(1-extend)).multiply(pitch(wrist)).multiply(yaw(-s*PI/2)))
    let curl=s===1?.21:.33-.2*reach-.09*drop
    for(const n of ['Little','Ring','Middle','Index']){
     for(let j=1;j<4;j++){
      const b=limb(n+j);if(b)b.rotation.set(0,0,-s*curl*(j===2?1:.55))
     }
     curl*=.86
    }
   }
   if(w<1)for(const [b,,q] of rest)if(/Arm|Hand|Index|Little|Middle|Ring|Shoulder/.test(b.name))b.quaternion.slerp(q,1-w)
   root.position.set(p.x,floor(p.x,p.z),p.z);root.rotation.set(0,dir,0)
   actor.look(dt,snap,0,0)
  }}
 }
 const group=document.getElementById('catControls'),down=document.getElementById('kneel'),touch=document.getElementById('petCat'),feed=document.getElementById('feedCat')
 let clip=null,cat=null,approach=null,w=0,rising=false,action='',age=0,dir=0,orbit=0,angle=0,startYaw=0
 const interaction={cat:null,pet:0,eat:0}
 const origin=vec(),focus=vec(),eye=vec(),camQ=quat()
 const ramp=(t,a,b,c,d)=>ss(t,a,b)*(1-ss(t,c,d))
 function finish(moving=false){
  if(!clip&&!approach)return
  if(clip)clip.restore()
  clip=cat=approach=interaction.cat=null
  interaction.pet=interaction.eat=w=age=0;action='';rising=false
  food.visible=false;reset(moving)
 }
 function closestCat(){
  let d=3.05,nearest=null
  for(const c of host.cats.cats){
   const o=c.root.position,r=hypot(o.x-p.x,o.z-p.z)
   if(r<d&&abs(o.y-floor(p.x,p.z))<.16){nearest=c;d=r}
  }
  return nearest
 }
 function toggle(){
  if(clip){rising=true;action='';return}
  if(approach){finish();return}
  if(!ui.canVisit())return
  reset()
  cat=closestCat()
  if(cat){
   const o=cat.root.position
   const heading=Math.atan2(o.x-p.x,o.z-p.z)
   const goal={x:o.x-.68*sin(heading),z:o.z-.68*cos(heading)}
   for(let i=1;i<=20;i++){
    const x=lerp(p.x,goal.x,i/20),z=lerp(p.z,goal.z,i/20)
    if(!allowed(x,z)||abs(floor(x,z)-o.y)>.105||ui.blocked(x,z)){
     pop('换个位置靠近小猫吧');cat=null;return
    }
   }
   dir=heading;interaction.cat=cat
   approach=goal
  }else{
   dir=p.yaw+PI;approach={x:p.x,z:p.z}
  }
 }
 function interact(kind){
  if(!cat||!clip||rising||w<1||action)return
  action=kind;age=0
  if(kind==='pet')host.meow(cat.id,.7)
 }
 down.onclick=toggle;touch.onclick=()=>interact('pet');feed.onclick=()=>interact('feed')
 function step(dt,actor){
  if(!clip&&!approach)return false
  if(moveKeys()){finish(true);return false}
  let snap=false
  if(approach){
   const dx=approach.x-p.x,dz=approach.z-p.z,d=hypot(dx,dz)
   const amount=min(d,dt*1.12)
   if(d>.001){
    p.x+=dx*amount/d;p.z+=dz*amount/d
    p.yaw+=wrap(dir-PI-p.yaw)*min(1,dt*7)
    face(dt,dx/d*1.12,dz/d*1.12)
    return true
   }
   approach=null
   startYaw=actor.root.visible?actor.root.rotation.y:dir
   actor.update(0,0,{x:p.x,z:p.z,yaw:dir-PI},floor(p.x,p.z),0,0,true,1)
   clip=rig(actor);snap=true;angle=orbit=0
  }
  w=clamp(w+dt*(rising?-1.92:1.75),0,1)
  if(w===0&&rising){finish();return false}
  if(action)age+=dt
  const pet=action==='pet',give=action==='feed'
  const reach=pet?ramp(age,0,.45,2.17,2.62):0,drop=give?ramp(age,0,.52,.82,1.37):0
  interaction.pet=pet?ramp(age,.34,.58,2.08,2.41):0
  interaction.eat=give?ramp(age,.91,1.72,4.03,4.83):0
  food.visible=give&&age>.48&&age<4.88
  if(food.visible){
   const s=ramp(age,.48,.78,4.4,4.88)
   food.position.set(p.x+.412*sin(dir),floor(p.x,p.z)+.004,p.z+.412*cos(dir))
   food.scale.setScalar(s)
   for(let i=0;i<pieces.length;i++)pieces[i].visible=(age-1.78)*10<i+1
  }
  if(pet&&age>=2.62||give&&age>=4.88){
   if(give)host.meow(cat.id,.7)
   action='';age=0
  }
  const k=ss(w,0,1)
  clip.pose(dt,k,startYaw+wrap(dir-startYaw)*k,(age-.39)*7,reach,drop,!cat,snap)
  return true
 }
 function frame(time,phase,dt,player,actor,ev){
  host.cats.update(time,phase,dt,player,actor,ev,interaction)
  const active=!!clip||!!approach
  const hide=!ui.canVisit()||(!active&&!closestCat())
  if(group.hidden!==hide)group.hidden=hide
  if(!hide){
   const label=approach?'取消靠近':clip?'起身':'蹲下看看'
   if(down.firstChild.nodeValue!==label)down.firstChild.nodeValue=label
   const show=clip&&cat&&!rising
   for(const b of [touch,feed]){
    if(b.hidden===!!show)b.hidden=!show
    const disabled=w<1||!!action
    if(b.disabled!==disabled)b.disabled=disabled
   }
  }
 }
 function camera(){
  if(!clip)return
  const k=ss(w,0,1)
  const y=floor(p.x,p.z),distance=max(1.51,1.07/cam.aspect)
  const a=dir-1.64+orbit
  focus.set(p.x+.258*sin(dir),y+.475,p.z+.258*cos(dir))
  eye.set(focus.x+distance*sin(a),y+.677+angle,focus.z+distance*cos(a))
  origin.copy(cam.position);camQ.copy(cam.quaternion)
  cam.position.copy(eye);cam.lookAt(focus)
  cam.position.lerp(origin,1-k);cam.quaternion.slerp(camQ,1-k)
 }
 return {step,frame,camera,finish,toggle,interact,get active(){return !!clip||!!approach},
  look(dx,dy){orbit-=dx;angle=clamp(angle+dy,-.43,.75)}}
}
