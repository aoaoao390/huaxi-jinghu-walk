// Jinghu pilot. Geometry uses existing world coordinates. No calls to the campus RNG.
// Material hooks run before WeatherSystem adds its wet-surface and LightingSystem its lamp passes.
function buildLakeside(env){
 const {T,U,quality,scene,cam,shorePts,SITE,terrainDelta,instance,rod,ball,cube,plane,paint,texture,stop,
        batches,plain,crown,bud,stone,greens,dark,autumn,bankWillows,ground,finish}=env;
 let state=372812;
 const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rand()*a.length)],tau=2*Math.PI;
 const speed=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1;
 const cards=[],obj=new T.Object3D();
 // Draw a narrow distance field once from the very same polyline as the retaining wall.
 const bank=texture(768,768,(c,w,h)=>{
   c.fillStyle='white';c.fillRect(0,0,w,h);c.scale(w/176,h/176);c.translate(48,160);
   c.beginPath();for(const [x,z] of shorePts)c.lineTo(x,z);
   c.closePath();c.lineJoin='round';
   for(let r=3;r>0;r-=.12){c.lineWidth=2*r;c.strokeStyle='rgb('+[1,1,1].map(()=>Math.floor(85*r)).join(',')+')';c.stroke()}
 });
 bank.colorSpace=T.NoColorSpace;bank.wrapS=bank.wrapT=T.ClampToEdgeWrapping;
 U.bankDistance={value:bank};
 // Baked contact for the railing, benches, lamps and tree groups. No extra shadow map.
 const shade=texture(1024,512,(c,w,h)=>{
   c.fillStyle='white';c.fillRect(0,0,w,h);c.scale(w/176,h/88);c.translate(8,18);
   function patch(x,z,a,b,d){
     c.save();c.translate(x,z);c.scale(a,b);
     const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,'rgba(0,0,0,'+d+')');g.addColorStop(1,'rgba(0,0,0,0)');
     c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
   }
   for(let i=0;i<=23;i++)patch(1+2.7*i,SITE.railZ,.83,.72,.58);
   for(const x of [8,25,57]){
     patch(x,20,2.12,.91,.5);
     for(const a of [-1,1])patch(x+a,20,.45,.55,.47)
   }
   patch(36.66,22,1,.62,.6);
   for(const x of [4,36])patch(x,22,.6,.68,.48);
   // Project the actual planter bases from the instance transforms.
   for(const b of batches.values())if(b.geo===cube){
     for(const [m,col] of b.items){
       if(col!==0x97968c)continue;
       const e=m.elements;
       for(let x=-e[0]/2;x<=e[0]/2;x+=.4){
         patch(x+e[12],e[14],1.23,e[10]*.5+1.2,.37)
       }
     }
   }
   for(const b of batches.values())if(b.geo===crown||b.geo===bud){
     for(const [m] of b.items){
       const e=m.elements;
       if(e[12]>-4&&e[12]<159&&e[14]>-6&&e[14]<57&&e[13]>3&&e[13]<17)
         patch(e[12],e[14],3.8,3.8,.024);
     }
   }
 });
 shade.colorSpace=T.NoColorSpace;shade.wrapS=shade.wrapT=T.ClampToEdgeWrapping;
 for(const m of [finish.street,finish.path,finish.deck,finish.terrace,finish.granite,finish.stucco,finish.shell,finish.roof]){
   const prior=m.onBeforeCompile,key=m.customProgramCacheKey(),street=m===finish.street;
   m.customProgramCacheKey=()=>key+'-art-'+m.name;
   m.onBeforeCompile=s=>{
     prior(s);
     const header='varying vec3 artWorld;\n'+(m===finish.path?'varying vec3 pathSpan;\n':'');
     s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>','artWorld=wp;\n#include <begin_vertex>');
     if(m===finish.path)s.vertexShader='attribute float pathFade;\n'+s.vertexShader.replace('artWorld=wp;', 'artWorld=wp;pathSpan=vec3(uv,pathFade);');
     if(street)s.uniforms.artShade={value:shade};
     Object.assign(s.uniforms,{cloudLight:U.huaxiCloud,skyTime:U.clock,skyRay:U.solar});
     // Soft moving patches of sun, projected consistently onto roads and façades.
     // Only modulate the direct diffuse term; preserve the lamp, rain and night passes.
     s.fragmentShader='uniform sampler2D cloudLight; uniform float skyTime;uniform vec3 skyRay;\n'+
       s.fragmentShader.replace('#include <opaque_fragment>',`
         vec2 projXZ=artWorld.xz-skyRay.xz*(artWorld.y/max(.2,skyRay.y));
         float cover=texture2D(cloudLight,vec2(.40+projXZ.x*.0042-skyTime*.00042,.38+projXZ.y*.006)).r;
         float penumbra=smoothstep(.16,.91,cover);
         outgoingLight-=reflectedLight.directDiffuse*vec3(.445,.339,.213)*penumbra;
         #include <opaque_fragment>
       `);
     s.fragmentShader=header+(street?'uniform sampler2D artShade;\n':'')+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       ${m===finish.path?`
       float verge=pathSpan.y-abs(pathSpan.x);
       float aa=max(.002,fwidth(verge));
       float rim=1.-smoothstep(.23-aa,.23+aa,verge);
       float inlay=1.-smoothstep(.019,.02+aa,abs(verge-.31));
       diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.49,.56),rim*pathSpan.z);
       diffuseColor.rgb+=vec3(.19,.148,.05)*pathSpan.z*inlay*(1.-smoothstep(.035,.24,aa));
       vec2 cells=artWorld.xz*vec2(.8333333,1.66667);
       vec2 edges=abs(fract(cells+.5)-.5);
       vec2 joints=1.-smoothstep(vec2(.001),max(fwidth(cells),vec2(.005)),edges);
       float fade=1.-smoothstep(7.,26.,length(vViewPosition));
       diffuseColor.rgb*=(1.-.24*max(joints.x,joints.y)*fade)*vec3(.955,.981,1.);
       `:''}
       // A second, larger scale from the existing scan breaks up tiled albedo.
       vec3 fleck=texture2D(map,vec2(-vMapUv.y,vMapUv.x)*.293+vec2(.132,.508)).rgb;
       float patina=clamp(dot(fleck,vec3(.25,.55,.20))-.36,-.24,.25);
       diffuseColor.rgb*=1.+.27*patina;
       ${m===finish.shell||m===finish.stucco?`
       float h=smoothstep(.12,5.7,artWorld.y);
       diffuseColor.rgb*=mix(vec3(.69,.77,.88),vec3(1.06,1.026,1.),h);
       // Faint horizontal stone courses in plaster, antialiased at distance.
       vec2 coord=vMapUv*vec2(1.25,2.5);
       vec2 seam=1.-smoothstep(vec2(.0),max(vec2(.012),fwidth(coord)),abs(fract(coord-.5)-.5));
       diffuseColor.rgb*=1.-.068*max(seam.x,seam.y)*(1.-smoothstep(9.,33.,length(vViewPosition)));
       `:''}
       ${m===finish.deck||m===finish.terrace||m===finish.granite?`
       diffuseColor.rgb*=vec3(.95,.998,1.06);
       `:''}
       ${street?`
       vec2 tile=artWorld.xz*vec2(.8333333,1.666667);
       vec2 cell=floor(tile);
       float dapple=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
       vec2 a=abs(fract(tile-.5)-.5);
       vec2 joint=1.-smoothstep(vec2(.001),max(fwidth(tile),vec2(.004)),a);
       float seam=max(joint.x,joint.y)*(1.-smoothstep(6.,24.,length(vViewPosition)));
       diffuseColor.rgb*=mix(vec3(.91,.94,.986),vec3(1.025,1.015,.98),dapple)*(1.-.22*seam);
       diffuseColor.rgb*=texture2D(artShade,vec2(artWorld.x+8.,70.-artWorld.z)/vec2(176.,88.)).r;
       `:''}
     `);
   }
 }
 // Existing leaf volumes retain a shaded inner crown. Irregular sprays soften their edges.
 const range=(x,z)=>x>-40&&x<94&&z>-103&&z<32;
 const canopyRange=(x,z)=>range(x,z)||(x>-52&&x<159&&z>-25&&z<61);
 const foliage=new Set([...greens,...dark,...autumn]),yellow=new Set(autumn);
 // Fine leaf mottling stays visible between the outer sprays and at the far LOD.
 const under=texture(512,512,(c,w,h)=>{
   c.fillStyle='#949497';c.fillRect(0,0,w,h);
   for(let i=0;i<610;i++){
     const x=w*rand(),y=h*rand(),grey=rand()*95+97;
     for(let j=0;j<37;j++){
       const light=Math.floor(Math.min(255,grey+rand()*81)),a=rand()*tau;
       const u=(x+rand()*40)%w,v=(y+rand()*33)%h;
       c.fillStyle='rgb('+[light,light,light].join(',')+')';
       c.beginPath();c.ellipse(u,v,4+rand()*6,2.7,a,0,tau);c.fill()
     }
   }
 });
 const inner=paint(0xffffff,{map:under}),warm=[0xb17539,0xd39a48,0xd9ac4f,0xcca454,0xd59447];
 const cool=[0x589053,0x84a548,0x398266,0x89b94f,0x619444,0x3d8271,0x33705b,0x397750,0x608445,0x2b735f];
 const palette=new Map([...greens,...dark,...autumn].map((c,i)=>[c,i<cool.length?cool[i]:warm[i-cool.length]]));
 const core=new T.IcosahedronGeometry(.5,1),norm=core.attributes.normal,pts=core.attributes.position;
 for(let i=0;i<pts.count;i++){
   const x=pts.getX(i),y=pts.getY(i),z=pts.getZ(i),k=.715+.146*Math.sin(16*x+23*y+9*z);
   pts.setXYZ(i,x*k,y*k,z*k);norm.setXYZ(i,2*x,2*y,2*z)
 }
 const leafMap=texture(384,384,(c,w,h)=>{
   for(let k=0;k<54;k++){
     const a=k*2.4,d=rand()**.58*.415,x=w*(.5+Math.cos(a)*d),y=h*(.5+Math.sin(a)*d*.86);
     for(let j=0;j<22;j++){
       const angle=a+rand()*4-2,rad=rand()*36,l=5+rand()*11;
       const u=x+Math.cos(angle)*rad,v=y+Math.sin(angle)*rad;
       const light=Math.round(134+(1-v/h)*69+rand()*52);
       c.fillStyle='rgb('+[light,light,light].join(',')+')';
       c.beginPath();c.ellipse(u,v,l,l*.45,angle,0,tau);c.fill()
     }
   }
 });
 const spray=paint(0xffffff,{map:leafMap,alphaTest:.38,side:T.DoubleSide});
 function wind(mat,amount,willow=false){
   mat.customProgramCacheKey=()=> 'shoreBreeze'+amount+'-'+willow;
   mat.onBeforeCompile=s=>{
     s.uniforms.artTime=U.clock;
     s.vertexShader='uniform float artTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       vec3 p0=instanceMatrix[3].xyz+modelMatrix[3].xyz;
       float wave=sin(artTime*1.31+dot(p0.xz,vec2(.46,.73)))+.37*sin(artTime*2.21+p0.y*1.43+p0.x);
       transformed.x+=${(amount*speed).toFixed(4)}*wave*${willow?'position.y*position.y':'uv.y'};
     `);
   }
 }
 wind(spray,.020);for(const m of bankWillows.leaves)wind(m,.049,true);
 campusLeaves(inner);campusLeaves(spray);
 for(const m of bankWillows.leaves)campusLeaves(m);
 const leafPlane=new T.PlaneGeometry();
 // Diffuse light wraps up and out of the clump, not along flat card normals.
 const no=leafPlane.attributes.normal;
 for(let i=0;i<4;i++)no.setXYZ(i,i%2?.42:-.42,i<2?.85:.53,.36);
 const leafGroups=new Map();
 function addLeaf(x,y,z,w,h,angle,pitch,roll,color){
   const id=Math.floor(x/49)*32+Math.floor(z/50);
   if(!leafGroups.has(id))leafGroups.set(id,[]);
   obj.position.set(x,y,z);obj.rotation.set(pitch,angle,roll,'YXZ');obj.scale.set(w,h,1);obj.updateMatrix();
   leafGroups.get(id).push([obj.matrix.clone(),color])
 }
 for(const batch of [...batches.values()]){
   if(batch.mat!==plain||![crown,stone,bud].includes(batch.geo))continue;
   const keep=[];
   for(const row of batch.items){
     const [m,c]=row,e=m.elements,x=e[12],y=e[13],z=e[14];
     const w=Math.hypot(e[0],e[1],e[2]),h=Math.hypot(e[4],e[5],e[6]),d=Math.hypot(e[8],e[9],e[10]);
     if(!foliage.has(c)||w<.35||w>12){keep.push(row);continue}
     const col=palette.get(c),shrub=batch.geo===stone;
     // Beyond the pilot, keep one textured, rounded volume instead of a flat polyhedron.
     if(!canopyRange(x,z)){
       const key=core.id+'_'+inner.id;
       if(!batches.has(key))batches.set(key,{geo:core,mat:inner,items:[]});
       const matrix=m.clone().scale(new T.Vector3(1.22,1.24,1.22));
       batches.get(key).items.push([matrix,new T.Color(col).multiplyScalar(.84)]);
       // Silhouette cards only on principal boughs. Keep secondary buds light at distance.
       if(shrub||w>2.3||batch.geo===crown){
         const count=Math.ceil((shrub?4:8)*quality.foliage);
         for(let j=0;j<count;j++){
           const a=j*2.4+x+rand()*.45,t=rand()*.66-.23,r=.35+rand()*.115;
           const tint=new T.Color(col).lerp(new T.Color(yellow.has(c)?0xffd891:0xb4cc77),.08+rand()*.18).multiplyScalar(.96+.3*rand()+t*.48);
           addLeaf(x+w*r*Math.cos(a),y+h*t,z+d*r*Math.sin(a),w*(.74+rand()*.35),h*(.61+rand()*.25),1.57-a,rand()*.94-.57,rand()*.93-.49,tint)
         }
       }
       continue
     }
     const tint=new T.Color(col).multiplyScalar((shrub?.78:.74)+rand()*.19);
     const key=core.id+'_'+inner.id;
     if(!batches.has(key))batches.set(key,{geo:core,mat:inner,items:[]});
     batches.get(key).items.push([m,tint]);
     const close=shrub||w>1.6;
     if(close)for(let j=0;j<2;j++){
       const a=x+1.57*j;
       addLeaf(x,y+.065*h,z,1.16*w,h,a,-.1,rand()*.63-.315,new T.Color(col).multiplyScalar(1.04+rand()*.24))
     }
     const n=Math.ceil((batch.geo===crown?12:shrub?8:4)*quality.foliage);
     for(let i=0;i<n;i++){
       const a=i*2.4+x+rand()*.9,sy=rand()*.64-.22,r=.367+rand()*.092;
       const bright=.85+rand()*.33+sy*.46;
       const tone=new T.Color(col).lerp(new T.Color(yellow.has(c)?0xffda80:0xb9c87b),rand()*.18).multiplyScalar(bright);
       addLeaf(x+w*r*Math.cos(a),y+h*sy,z+d*r*Math.sin(a),w*(.76+rand()*.31),h*(.69+rand()*.31),1.57-a,rand()*.9-.52,rand()*.96-.48,tone)
     }
   }
   if(keep.length)batch.items=keep;else batches.delete(batch.geo.id+'_'+batch.mat.id)
 }
 for(const list of leafGroups.values()){
   // Interleave plants so changing LOD thins each group evenly.
   for(let k=list.length-1;k>0;k--){const i=Math.floor(rand()*(k+1));[list[i],list[k]]=[list[k],list[i]]}
   const m=new T.InstancedMesh(leafPlane,spray,list.length);
   list.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)});
   m.computeBoundingSphere();m.userData.lakeLod=true;m.receiveShadow=true;scene.add(m);cards.push(m)
 }
 const lawn=ground.material;
 lawn.customProgramCacheKey=()=> 'jinghu-lawn';
 lawn.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 turf;\n'+s.vertexShader.replace('#include <begin_vertex>','turf=position.xz;\n#include <begin_vertex>');
   s.fragmentShader='varying vec2 turf;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float cover=smoothstep(-44.,-22.,turf.x)*(1.-smoothstep(74.,90.,turf.x))*(1.-smoothstep(28.,38.,turf.y))*smoothstep(-107.,-84.,turf.y);
     float m=.5+.27*sin(turf.x*.66+turf.y*.35)+.18*sin(turf.x*.21-turf.y*.71);
     diffuseColor.rgb*=mix(mix(vec3(.42,.59,.83),vec3(.88,.99,1.09),m),mix(vec3(.52,.64,.83),vec3(.89,1.,1.14),m),cover);
   `);
 };
 const grassMap=texture(384,256,(c,w,h)=>{
   for(let i=0;i<155;i++){
     const x=rand()*w,y=h*(.055+rand()*.78),bend=(rand()-.5)*105;
     const grad=c.createLinearGradient(0,h,0,y);
     grad.addColorStop(0,'#43534a');grad.addColorStop(1,pick(['#e4eb97','#a9ca80','#e4d995','#94bb75']));
     c.fillStyle=grad;c.beginPath();c.moveTo(x-4,h);c.quadraticCurveTo(x-3,y+58,x+bend,y);
     c.quadraticCurveTo(x+4,y+63,x+4,h);c.fill();
     if(i%10===0){c.fillStyle=pick(['#ffe2ae','#fffbda','#e5cacc']);c.beginPath();c.ellipse(x+bend,y,4,9,bend*.01,0,tau);c.fill()}
   }
 });
 const grass=paint(0xffffff,{map:grassMap,alphaTest:.38,side:T.DoubleSide});
 wind(grass,.036);
 const put=(geo,x,y,z,w,h,d,col,yaw=0,rx=0,rz=0,mat=plain)=>instance(geo,x,y,z,w,h,d,col,yaw,rx,rz,mat);
 // Narrow planting strip, kept behind the existing curb.
 for(let x=1;x<63;x+=.26+rand()*.32){
   const size=.13+.085*(1+Math.sin(x*1.74))+rand()*.15;
   put(plane,x,size*.5-.058,10.26+rand()*.24,.84,size,1,0xe8eaca,rand()*.9-.45,0,0,grass)
 }
 for(const [x,z] of shorePts){
   if(!range(x,z)||z>9||rand()>.58)continue;
   put(plane,x,.24,z,1.2,.58+rand()*.32,1,0xe3e5b5,rand()*tau,0,0,grass)
 }
 // Tufts at planted bases and along the existing entrance hedge.
 for(const [x,z,h] of env.treeStands){
   if(canopyRange(x,z)||h<5)continue;
   for(let j=0;j<5*quality.foliage;j++){
     let a=j*2.4+x,r=.45+rand()*.54,height=.3+rand()*.47;
     put(plane,x+Math.cos(a)*r,height*.5-.06,z+Math.sin(a)*r,1.42,height,1,0xd3e2ae,1.57-a,0,0,grass)
   }
 }
 const flowers=texture(256,128,(c,w,h)=>{
   for(let i=0;i<118;i++){
     let x=rand()*w,y=rand()*75+12;
     c.fillStyle=pick(['#587b58','#84b658','#c4d688']);
     c.beginPath();c.ellipse(x,y+35,4,23,rand()-.5,0,tau);c.fill();
     if(i%2)continue;
     c.fillStyle=pick(['#ffc4ba','#f67e87','#fff6cf','#ee6172']);
     for(let j=0;j<5;j++){let a=tau*j/5;c.beginPath();c.arc(x+Math.cos(a)*4,y+Math.sin(a)*4,3.7,0,tau);c.fill()}
     c.fillStyle='#ffdf91';c.fillRect(x-2,y-2,4,4)
   }
 });
 const azalea=paint(0xffffff,{map:flowers,alphaTest:.45,side:T.DoubleSide});
 wind(azalea,.015);
 function border(x,z,a,length,scale){
   for(let i=-length/2;i<length/2;i+=.48){
     let dx=x+i*Math.cos(a),dz=z-i*Math.sin(a);
     let h=scale*(.47+.12*Math.cos(i*2)+rand()*.22);
     put(plane,dx,h*.5-.038,dz,1.15,h,1,0xecf3cf,a+rand()-.5,0,0,grass);
     put(plane,dx,h*.76,dz,1.01,h*.72,1,0xfff7e9,a+rand()-.5,0,0,azalea)
   }
 }
 border(275+.857-.515*15,506+.515+.857*15,Math.PI/2-.541,13.8,.78);
 for(const x of [305.6,322.4])border(x,33.48,0,5.85,.82);
 border(225.7,106.07,0,8.4,.78);
 // Verge follows the outside of the east track. Leave the cross-paths open.
 for(let k=0;k<7;k++){
   border(140.6,261+22*k,Math.PI/2,15,.84+.16*Math.sin(k));
   for(let j=0;j<12;j++){
    const h=.22+rand()*.24;
    put(plane,141+rand()*.65,h*.5-.045,254+k*22+rand()*13,1.25,h,1,0xeff5b5,-Math.PI*.5+rand()-.5,0,0,grass)
   }
 }
 for(const [x,z] of [[97,42],[131,42],[14,38],[14,27]]){
   for(let i=-3.7;i<4;i+=.48)put(plane,x+i,.99,z-1.14,.91,.53,1,0xffede6,rand()*.53-.28,0,0,azalea)
 }
 for(const [x,z] of [[5,119],[72,120],[114,83.5],[14,101.5],[52,101.5]]){
   for(let i=-3.2;i<3.3;i+=.46)put(plane,x+i,.66,z-1.38,1,.55,1,0xfff1dc,rand()*.64-.31,0,0,azalea)
 }
 for(const [x,z] of env.lifeTrees){
   if(z>426&&z<550&&x>230||x<140||z< -200)continue;
   for(let i=0;i<5;i++){
    const a=rand()*tau;
    put(plane,x+1.12*Math.cos(a),.33,z+1.12*Math.sin(a),1.06,.45+rand()*.18,1,0xfff5ed,1.57-a,0,.08,azalea)
   }
 }
 addDetails();
 function addDetails(){
   // Reuse all southern bench matrices. Grain follows each board's long axis.
   const grain=texture(512,64,(c,w,h)=>{
     c.fillStyle='#ccc2ad';c.fillRect(0,0,w,h);
     for(let j=0;j<380;j++){
       const y=rand()*h,x=rand()*w;
       c.strokeStyle=rand()<.5?'rgba(93,69,53,.23)':'rgba(255,239,187,.34)';
       c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+35,y+rand()*2,x+rand()*184,y);c.stroke()
     }
   });
   const timber=new T.MeshStandardMaterial({map:grain,roughness:.78});
   const planks=[],boxes=batches.get(cube.id+'_'+plain.id);
   boxes.items=boxes.items.filter(row=>{
     const [m,c]=row;
     if((c===0xb26d36||c===0xad612c)&&Math.abs(m.elements[14]-20)<.5){
       planks.push(row);return false
     }
     return true
   });
   if(planks.length)batches.set(cube.id+'_'+timber.id,{geo:cube,mat:timber,items:planks});
   // Keep the bike behind the existing bench, within the same collision footprint.
   const metal=0x35464c,cream=0xe6cf9d,rubber=0x303238,steel=0x8b999c,teal=0x26786f;
   const ring=new T.TorusGeometry(.32,.023,6,32);
   const at=(x,y,z)=>new T.Vector3(57+x,terrainDelta(57,20)+.043+y,20.437+z);
   function tube(a,b,r,color){
     const v=b.clone().sub(a),mid=a.clone().lerp(b,.5);
     obj.position.copy(mid);obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
     obj.scale.set(r,v.length(),r);obj.updateMatrix();
     const id=rod.id+'_'+plain.id;
     if(!batches.has(id))batches.set(id,{geo:rod,mat:plain,items:[]});
     batches.get(id).items.push([obj.matrix.clone(),color])
   }
   const rear=at(-.54,.343,0),front=at(.54,.343,0),hub=at(-.084,.325,0),seat=at(-.234,.806,0);
   for(const x of [-.54,.54]){
     put(ring,57+x,.386,20.437,1,1,1,rubber);
     put(ring,57+x,.386,20.437,.902,.902,.48,steel);
     for(let j=0;j<12;j++){
       const a=j*Math.PI/6;tube(at(x,.343,0),at(x+.29*Math.cos(a),.343+.29*Math.sin(a),0),.006,steel)
     }
   }
   for(const [a,b] of [[rear,hub],[hub,seat],[rear,seat],[hub,at(.32,.74,0)],[at(-.14,.51,0),at(.32,.69,0)],
     [at(.35,.655,0),at(.279,.92,0)],[front,at(.35,.68,0)]])tube(a,b,.036,teal);
   tube(seat,at(-.25,.88,0),.033,steel);put(ball,56.75,.933,20.437,.247,.076,.164,0x694233);
   tube(at(.279,.92,0),at(.261,1,0),.028,steel);tube(at(.261,1,-.15),at(.261,1,.15),.023,metal);
   for(const s of [-1,1]){
     tube(at(.261,1,.15*s),at(.17,1.01,.15*s),.032,rubber);
     tube(hub,at(-.084,.325+s*.125,s*.074),.014,metal);
     put(cube,56.916,.368+s*.125,20.437+s*.095,.104,.025,.058,rubber);
   }
   put(ring,56.916,.368,20.382,.27,.27,.54,metal);
   // Small paired litter receptacle next to the existing lamp, not on the through lane.
   const bx=36.66,bz=22;
   for(const [offset,color] of [[-.247,0x326866],[.247,0x596566]]){
     const x=bx+offset;
     put(cube,x,.48,bz,.466,.87,.444,color);
     put(cube,x,.778,bz-.225,.354,.176,.018,0x14242a);
     put(cube,x,.482,bz-.227,.11,.11,.012,cream,0,0,.785);
     put(cube,x,.949,bz,.499,.07,.526,metal)
   }
   stop(bx,bz,.986,.526);
   // A flat lake-name plaque fixed to the existing railing. No new posts in the path.
   const plaque=texture(512,160,(c,w,h)=>{
     c.fillStyle='#234941';c.fillRect(0,0,w,h);c.strokeStyle='#e3c891';c.lineWidth=4;
     c.strokeRect(9,9,w-18,h-18);c.fillStyle='#fff7de';c.textAlign='center';
     c.font='bold 72px Microsoft YaHei, sans-serif';c.fillText('静  湖',311,89);
     c.font='bold 25px Arial';c.fillText('J I N G H U   L A K E',311,129);
     c.lineWidth=6;c.beginPath();c.arc(96,68,27,Math.PI,2*Math.PI);c.stroke();
     for(let j=0;j<3;j++){c.beginPath();for(let i=0;i<=90;i++)c.lineTo(51+i,78+j*16+5*Math.sin(.1396*i));c.stroke()}
   });
   const enamel=paint(0xffffff,{map:plaque});
   for(const j of [11,22]){
     const x=1+2.7*j,z=SITE.railZ;
     put(cube,x,.762,z,.058,.415,.045,metal);
     put(cube,x,1.105,z,1.056,.346,.06,metal);
     put(plane,x,1.105,z+.034,1.029,.321,1,0xffffff,0,0,0,enamel)
   }
 }
 return {update(){
   for(const m of cards){
     const s=m.boundingSphere,d=s.distanceToPoint(cam.position);
     m.visible=d<quality.lod*.98;
     if(m.visible)m.count=Math.ceil(m.instanceMatrix.count*(1-T.MathUtils.smoothstep(d,quality.lod*.42,quality.lod*.98)))
   }
 }}
}
