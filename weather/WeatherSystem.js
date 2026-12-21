// Rain concepts: QkkooQ/rainy-konbini-webgl (Feiyu Sun, MIT), see LICENSE-rainy-konbini.txt.
// Classic script keeps file:// builds usable. All coordinates are world metres.
window.WeatherSystem = (() => {
'use strict';
const T=THREE, {min,max,abs}=Math;
const profiles={
  clear:  ['晴天',0,0,0],
  cloudy: ['阴天',.77,.005,0],
  light:  ['小雨',.65,.009,.32],
  heavy:  ['大雨',.96,.016,.85],
  storm:  ['雷暴',1,.022,1],
  flurry: ['小雪',.68,.012,0,.23],
  snow:   ['大雪',.91,.024,0,1],
  fog:    ['大雾',.94,.063,0]
};
// One static vertical catchment map. Rasterise the real, transformed triangles,
// not obstacle boxes (which include player clearance and miss overhangs).
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function catchment({scene,ground,cube,finish,libGroup,waterY,mobile},wide=false){
  // Preserve dense stair/eave coverage and use a coarser catchment for the expansion.
  const n=wide?(mobile?512:1024):(mobile?1024:2048);
  const extent=wide?1024:256,scale=n/extent,x0=wide?-194:-60,z0=wide?-252:-153;
  const h=new Uint16Array(n*n), pack=y=>Math.round((y+4)*1000);
  h.fill(pack(waterY));
  const a=new T.Vector3(),b=a.clone(),c=a.clone(),mat=new T.Matrix4();
  function triangle(){
    const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-bz*cx;
    if(abs(det)<1e-6)return;
    const l=max(0,Math.ceil(min(a.x,b.x,c.x))),r=min(n-1,Math.floor(max(a.x,b.x,c.x)));
    const top=max(0,Math.ceil(min(a.z,b.z,c.z))),end=min(n-1,Math.floor(max(a.z,b.z,c.z)));
    for(let z=top;z<=end;z++)for(let x=l;x<=r;x++){
      const u=((x-a.x)*cz-(z-a.z)*cx)/det,v=((z-a.z)*bx-(x-a.x)*bz)/det;
      if(u<-.00001||v<-.00001||u+v>1.00001)continue;
      const i=z*n+x,y=pack(a.y+u*(b.y-a.y)+v*(c.y-a.y));
      if(y>h[i])h[i]=y;
    }
  }
  const paved=new Set([finish.street,finish.path,finish.granite,finish.deck,finish.terrace]);
  // Yield between batches so first use does not block the input handler.
  const surfaces=[];
  scene.traverse(o=>{
    if(o.isMesh&&(o===ground||o.geometry===cube||o.material===finish.roof||paved.has(o.material)||o.parent===libGroup))surfaces.push(o);
  });
  let deadline=performance.now()+3;
  for(const o of surfaces){
    const g=o.geometry;
    const pos=g.attributes.position,idx=g.index?.array;
    function point(p,i){
      p.fromBufferAttribute(pos,idx?idx[i]:i).applyMatrix4(mat);
      p.x=(p.x-x0)*scale-.5;p.z=(p.z-z0)*scale-.5;
    }
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
      if(!(k%256)&&performance.now()>deadline){await nextFrame();deadline=performance.now()+3}
      if(o.isInstancedMesh){o.getMatrixAt(k,mat);mat.premultiply(o.matrixWorld)}
      else mat.copy(o.matrixWorld);
      if(g===cube){
        const e=mat.elements;
        if(Math.hypot(e[0],e[2])*Math.hypot(e[8],e[10])<.1)continue;
      }
      for(let i=0;i<(idx?idx.length:pos.count);i+=3){
        if(i&&!(i%1536)&&performance.now()>deadline){await nextFrame();deadline=performance.now()+3}
        point(a,i);point(b,i+1);point(c,i+2);triangle();
      }
    }
  }
  // Exact millimetre samples, nearest lookup to preserve the step at eaves.
  const data=new Uint8Array(n*n*4);
  for(let i=0;i<h.length;i++){
    if(!(i%65536)&&performance.now()>deadline){await nextFrame();deadline=performance.now()+3}
    data[i*4]=h[i]>>8;data[i*4+1]=h[i]&255;
  }
  const texture=new T.DataTexture(data,n,n);
  texture.needsUpdate=true;
  return {texture,at(x,z){
    if(x<x0||z<z0||x>=x0+extent||z>=z0+extent)return -4;
    const i=4*(Math.floor((z-z0)*scale)*n+Math.floor((x-x0)*scale));
    return (data[i]*256+data[i+1])*.001-4;
  }};
}
const surfaceGLSL=`
uniform sampler2D wxSurface,wxDistrict;
float wxHeight(vec2 p){
  vec2 uv=(p+vec2(60.,153.))/256.;
  bool core=all(greaterThanEqual(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)));
  vec2 h=core?texture2D(wxSurface,uv).rg:texture2D(wxDistrict,(p+vec2(194.,252.))/1024.).rg;
  return dot(h,vec2(65.28,.255))-4.;
}`;

// One pool for streaks and their impacts. The camera only moves the wrap
// boundary. Each streak has a world-locked landing point and its own period.
function rainPool(u){
  const capacity=12800,seed=new Float32Array(capacity*4);
  let state=18350;
  for(let i=0;i<seed.length;i++){
    state=(Math.imul(1664525,state)+1013904223)>>>0;seed[i]=state/4294967296;
  }
  const seeds=new T.InstancedBufferAttribute(seed,4);
  const group=new T.Group();
  const shared=`
    ${surfaceGLSL}
    uniform vec4 wxUmbrella;
    uniform float wxTravel,wxSpeed,wxLength,wxWind,wxRain,wxRadius,wxNight;
    attribute vec4 drop;
    varying float alpha;
    varying vec2 localUV;
    varying float life;
    void main(){
      float r=wxRadius;
      float rate=.82+.34*drop.w;
      float phase=drop.z+wxTravel*rate/17.;
      // Splash and ring use the preceding cycle's landing point.
      float epoch=floor(phase)-PREVIOUS;
      vec2 landing=drop.xy*2.*r+epoch*vec2(3.41+drop.w,5.17-drop.z);
      vec2 anchor=cameraPosition.xz+mod(landing-cameraPosition.xz+r,2.*r)-r;
      float height=wxHeight(anchor);
      float cycle=fract(phase);
      float dist=length(cameraPosition.xz-anchor);
      alpha=(1.-smoothstep(.71*r,r,dist))*smoothstep(0.,.06,wxRain);
      localUV=uv*2.-1.;
      life=cycle*17./(wxSpeed*rate*.38);
      vec3 hit=vec3(anchor.x,height,anchor.y);
      // Project wind-slanted trajectories onto the moving canopy, including impact particles.
      if(wxUmbrella.w>0. && height<wxUmbrella.y){
        vec2 slope=vec2(-wxWind,.37*wxWind);
        vec2 delta=anchor-wxUmbrella.xz+slope*(wxUmbrella.y-height);
        float d=length(delta)/wxUmbrella.w;
        float roof=wxUmbrella.y+.093-.209*min(1.,d*d);
        float radial=length(delta+slope*(roof-wxUmbrella.y))/wxUmbrella.w;
        if(radial<1. && height<roof){
          hit.xz+=slope*(roof-height);hit.y=roof;
          alpha*=PREVIOUS<.5?1.:.27;
        }
      }
    `;
  function batch(vertex,fragment,order){
    const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    geo.setAttribute('drop',seeds);
    const material=new T.ShaderMaterial({
      uniforms:u,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:'varying vec3 world;\n'+shared.replaceAll('PREVIOUS',order===5?'0.':'1.')+vertex+'}',
      fragmentShader:`
        ${surfaceGLSL}
        uniform float wxNight;
        varying float alpha,life;
        varying vec2 localUV;
        ${fragment}`
    });
    const m=new T.Mesh(geo,material);m.frustumCulled=false;m.renderOrder=order;group.add(m);
    return geo;
  }
  const streak=batch(`
      float h=(1.-cycle)*17.;
      float len=wxLength*(.55+.7*drop.w);
      vec3 dir=vec3(-wxWind,1.,.37*wxWind);
      vec3 head=hit+h*dir;
      vec3 v=head+uv.y*len*dir;
      float depth=distance(cameraPosition,v);
      vec3 across=normalize(cross(dir,cameraPosition-head));
      v+=across*localUV.x*(.0045+.00065*depth);
      alpha*=smoothstep(.32,1.7,depth)*(.19+.215*drop.w)*(1.-smoothstep(13.,17.,h));
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
      world=v;
    `,`
    varying vec3 world;
    void main(){
      if(world.y<wxHeight(world.xz))discard;
      float taper=(1.-abs(localUV.x))*(1.-.8*abs(localUV.y+.22));
      gl_FragColor=vec4(mix(vec3(.80,.9,.98),vec3(.65,.79,.95),wxNight),alpha*taper);
    }`,5);
  const rings=batch(`
      float size=(.075+.094*drop.w)*(.16+.84*life);
      vec3 v=hit+vec3(localUV.x*size,.022,localUV.y*size);
      alpha*=(1.-smoothstep(4.,12.,dist))*.38;
      gl_Position=life>=1.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(v,1.);
    `,`void main(){
      float d=length(localUV);
      float wave=1.-smoothstep(.025,.105,abs(d-.84));
      wave+=.38*(1.-smoothstep(.02,.09,abs(d-.48)));
      gl_FragColor=vec4(.72,.87,.96,wave*alpha*(1.-life));
    }`,3);
  const splash=batch(`
      vec4 v=viewMatrix*vec4(hit+vec3(0.,.018,0.),1.);
      v.xy+=vec2(localUV.x*.086,uv.y*.107)*(.72+.55*drop.w);
      alpha*=.56*(1.-smoothstep(4.,14.,dist));
      gl_Position=life>=.5?vec4(2.,2.,2.,1.):projectionMatrix*v;
    `,`void main(){
      float t=life*2.;
      vec2 p=vec2(abs(localUV.x),localUV.y*.5+.5+min(0.,localUV.x)*.31);
      float d=length((p-vec2(.74*t,3.2*t*(1.-t)))*vec2(1.,.68));
      float foam=1.-smoothstep(.04,.16,d);
      gl_FragColor=vec4(.82,.91,.98,foam*alpha*(1.-t));
    }`,4);
  return {group,update(level,rain){
    const count=Math.ceil([2400,6800,capacity][level]*rain);
    streak.instanceCount=count;
    rings.instanceCount=splash.instanceCount=Math.ceil(count*[.28,.52,.8][level]);
    u.wxRadius.value=[10,14,18][level];group.visible=count>0;
  }};
}

function snowPool(u){
  const g=new T.BufferGeometry(),data=new Float32Array(6200*3);
  for(let i=0;i<data.length;i++)data[i]=Math.random();
  g.setAttribute('position',new T.BufferAttribute(data,3));
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      ${surfaceGLSL}
      uniform float wxTime,wxWind,wxRadius;
      varying float opacity;
      void main(){
        float r=wxRadius,t=wxTime;
        vec2 p=position.xy*r*2.+vec2(sin(t*1.3+position.z*76.)*.42+wxWind*t*2.1,cos(t+position.x*35.)*.32);
        p=cameraPosition.xz+mod(p-cameraPosition.xz+r,r*2.)-r;
        float y=mod(position.z*13.-t*(.78+.9*position.y)-cameraPosition.y+6.,13.)-6.+cameraPosition.y;
        vec4 v=viewMatrix*vec4(p.x,y,p.y,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((12.+position.x*18.)/max(.2,-v.z),1.,13.);
        opacity=(1.-smoothstep(.68*r,r,length(p-cameraPosition.xz)))*smoothstep(0.,.16,y-wxHeight(p));
        opacity*=smoothstep(.4,1.5,-v.z)*(1.-smoothstep(4.,6.,abs(y-cameraPosition.y)));
      }`,
    fragmentShader:`
      varying float opacity;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.92,.96,1.,opacity*(1.-smoothstep(.12,.5,d))*.88);
      }`
  });
  const flakes=new T.Points(g,m);flakes.frustumCulled=false;return flakes;
}

// Patch the site's metre-scaled finish after its existing UV, ARM and trim hooks.
function pavement(material,u){
  const original=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-rain-v1';
  material.onBeforeCompile=(s,r)=>{
    original(s,r);Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 wxP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n wxP=wp;');
    s.fragmentShader=`
      varying vec3 wxP;
      uniform float wxWet,wxNight,wxRain,wxTime,wxMirror,wxTier;
      vec2 dropSlope(vec2 p){
        vec2 key=floor(p);
        vec3 seed=fract(key.xyx*vec3(.1031,.103,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        vec2 a=fract((seed.xx+seed.yz)*seed.zy);
        vec2 d=fract(p)-.5+.2*(a-.5);
        float age=fract(wxTime*(1.6+a.x*.75)+a.y*17.);
        float delta=length(d)-.38*age;
        float wave=sin(86.*delta)*max(0.,1.-abs(delta)*10.)*(1.-age);
        return wave*d;
      }
      uniform mat4 wxProject;
      uniform sampler2D wxImage,wxNoise;
      ${surfaceGLSL}
    `+s.fragmentShader
      .replace('#include <lights_physical_fragment>',`
        float wet=0.,pool=0.;
        vec2 wobble=vec2(0.);
        if(wxWet>.001 && wxP.y+.115>=wxHeight(wxP.xz)){
          vec2 p=wxP.xz;
          float up=abs(inverseTransformDirection(nonPerturbedNormal,viewMatrix).y);
          float n=texture2D(wxNoise,p*.086).r*.64+texture2D(wxNoise,p*.21).r*.36;
          wet=wxWet*smoothstep(.78,.97,up);
          pool=smoothstep(.529,.715,n+.14*(wxWet-.65))*wet;
          diffuseColor.rgb*=1.-wet*(.28+.29*n)-pool*.19;
          roughnessFactor=mix(roughnessFactor,.32-.235*pool,wet);
          vec2 wav=texture2D(wxNoise,p*.42+wxTime*vec2(.032,.071)).rg-.5;
          wobble=wav*(.004+.012*wxRain)+normal.xy*.006;
          if(wxTier>.5 && wxRain>.01){
            vec2 rings=dropSlope(p*1.46);
            if(wxTier>1.5)rings+=dropSlope(p*2.63+7.)*.62;
            wobble+=rings*vec2(.067,.13)*wxRain*(1.-smoothstep(6.,26.,length(vViewPosition)));
          }
          normal=normalize(mix(normal,nonPerturbedNormal,.28*wet+.66*pool));
        }
        #include <lights_physical_fragment>
      `)
      .replace('#include <opaque_fragment>',`
        if(wet>.001){
          float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
          vec3 reflected=mix(vec3(.44,.52,.63),vec3(.024,.045,.094),wxNight);
          if(wxMirror>.0){
            vec4 proj=wxProject*vec4(wxP,1.);
            vec2 uv=proj.xy/max(.001,proj.w)*.5+.5+wobble;
            vec2 border=min(uv,1.-uv);
            float valid=smoothstep(.0,.06,min(border.x,border.y))*wxMirror;
            vec2 spread=vec2(.0009,.006+.011*wxRain)*(1.-.72*pool);
            vec3 mirror=texture2D(wxImage,uv).rgb;
            if(wxTier>1.5){
              // Symmetric highlight streak, using the same filtered mirror pass.
              mirror=.46*mirror+.21*(texture2D(wxImage,uv-spread).rgb+texture2D(wxImage,uv+spread).rgb)
                +.06*(texture2D(wxImage,uv+spread*2.4).rgb+texture2D(wxImage,uv-spread*2.4).rgb);
            }
            reflected=mix(reflected,mirror,valid);
          }
          outgoingLight=mix(outgoingLight,reflected,wet*(.037+.18*edge+wxNight*.082)+pool*(.30+.26*edge));
        }
        #include <opaque_fragment>
      `);
  };
}
// Tileable filtered value noise, independent of the campus placement RNG.
async function noiseMap(){
  const n=128,bytes=new Uint8Array(n*n*4);
  let deadline=performance.now()+3;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(i===0&&performance.now()>deadline){await nextFrame();deadline=performance.now()+3}
    for(let k=0;k<2;k++){
      let sum=0;
      for(let f=1;f<=16;f*=2){
        const x=i/f,y=j/f,a=Math.floor(x),b=Math.floor(y);
        const hash=(x,y)=>{
          let v=(x%(n/f))+n*(y%(n/f))+k*65536+f*131072;
          v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
          return ((v^(v>>>16))>>>0)/4294967296;
        };
        const lerp=T.MathUtils.lerp;
        sum+=lerp(lerp(hash(a,b),hash(a+1,b),x-a),lerp(hash(a,b+1),hash(a+1,b+1),x-a),y-b)*f;
      }
      bytes[(j*n+i)*4+k]=Math.round(255*sum/31);
    }
  }
  const map=new T.DataTexture(bytes,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function atmosphere({sky,water,reflectLake},u){
  for(const mesh of [sky,water])Object.assign(mesh.material.uniforms,u);
  // The sky shader outputs display colours. Reflection targets store linear light.
  u.wxOffscreen={value:0};sky.material.uniforms.wxOffscreen=u.wxOffscreen;
  sky.onBeforeRender=renderer=>{u.wxOffscreen.value=renderer.getRenderTarget()?1:0};
  const decl='uniform float wxCloud,wxNight,wxRain,wxFlash,wxMist,wxOffscreen;\n';
  sky.material.fragmentShader=decl+sky.material.fragmentShader.replace(/}\s*$/, `
    vec3 rainSky=mix(vec3(.824,.852,.879),vec3(.37,.45,.52),a);
    rainSky+=vec3(.22)*(n-.52);
    vec3 blue=mix(vec3(.196,.256,.376),vec3(.042,.068,.154),smoothstep(.04,.97,a));
    blue+=vec3(.045,.068,.096)*smoothstep(.36,.8,n)*(.24+.76*wxCloud)*smoothstep(.0,.24,a);
    blue=mix(blue,vec3(.17,.24,.355),smoothstep(.02,.065,wxMist)*.72);
    gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,rainSky,wxCloud),blue,wxNight)+wxFlash*.55;
    if(wxOffscreen>.5)gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(2.2));
  }`);
  water.material.fragmentShader=decl+water.material.fragmentShader
    .replace('vec3 refl=',`
      float ring=0.;
      if(wxRain>.001){
        vec2 cell=p*1.64;
        vec2 key=floor(cell);
        float seed=hash(key);
        float age=fract(clock*(1.57+seed)+seed*113.);
        vec2 offset=fract(cell)-.5+.25*(vec2(seed,hash(key+7.))-.5);
        float delta=length(offset)-age*.37;
        ring=sin(61.*delta)*exp(-abs(delta)*21.)*(1.-age)*wxRain*(1.-smoothstep(6.,28.,d));
        uv+=offset*ring*.09+vec2(w,rip)*.021*wxRain;
      }
      vec3 refl=`)
    .replace('gl_FragColor=vec4(col,1.);',`
      col=mix(col,col*vec3(.78,.81,.86)+vec3(.051,.043,.039),wxCloud);
      vec3 moonlit=col*vec3(.32,.42,.58)+vec3(.012,.027,.069);
      ${reflectLake?'moonlit+=max(refl-vec3(.28),vec3(0.))*f*.54;':''}
      col=mix(col,moonlit,wxNight);
      col+=vec3(.65,.81,.91)*max(0.,ring)*.66;
      col=mix(col,mix(vec3(.73,.79,.83),vec3(.16,.22,.31),wxNight),1.-exp(-wxMist*wxMist*d*d));
      gl_FragColor=vec4(col,1.);`);
}

// A second camera sees only the skyline, windows and practical lights. No
// mirrored mesh copies or recursion. Reproject the last capture between frames.
function puddles({scene,cam,sky,sun,ambientHDR,hemi,renderer,finish,lampMat,libGroup},u){
  const eye=cam.clone(),target=new T.WebGLRenderTarget(1,1);
  eye.layers.set(2);
  if(renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float')){
    target.texture.type=T.HalfFloatType;
  }
  const include=new Set([finish.stucco,finish.shell,finish.glazing,finish.backing,lampMat]);
  scene.traverse(o=>{
    if(o===sky||o===hemi||o===sun||o===ambientHDR||o.parent===libGroup||include.has(o.material))o.layers.enable(2);
  });
  const last=new T.Vector3(),dir=new T.Quaternion();
  let stamp=-10,lastTier=-1,night=-1;
  return function capture(t,tier,flying){
    if(!tier||flying||u.wxWet.value<.01||cam.rotation.x>.55){
      u.wxMirror.value=0;stamp=-10;return;
    }
    const moving=last.distanceToSquared(cam.position)>.008||1-abs(dir.dot(cam.quaternion))>.00003;
    if(lastTier===tier&&abs(night-u.wxNight.value)<.05&&eye.aspect===cam.aspect&&
       t-stamp<(moving?(tier===2?.065:.135):.45))return;
    const w=tier===2?768:384;
    target.setSize(w,Math.round(min(w,w/cam.aspect)));
    eye.aspect=cam.aspect;eye.fov=cam.fov;eye.updateProjectionMatrix();
    eye.position.copy(cam.position);eye.position.y-=3.34;
    eye.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ');
    eye.updateMatrixWorld();
    // A layer-filtered reflection must never fill the cached campus shadow map.
    const old=renderer.getRenderTarget(),pendingShadow=renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate=false;
    try{renderer.setRenderTarget(target);renderer.render(scene,eye)}
    finally{renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=pendingShadow}
    u.wxProject.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
    u.wxImage.value=target.texture;u.wxMirror.value=1;
    stamp=t;lastTier=tier;night=u.wxNight.value;
    last.copy(cam.position);dir.copy(cam.quaternion);
  };
}

const chase=(a,b,dt,tau)=>abs(a-b)<.0005?b:a+(b-a)*(1-Math.exp(-dt/tau));
return class WeatherSystem {
  static profiles=profiles;
  constructor(env){
    this.env=env;
    this.mode='clear';this.level=env.mobile?0:2;this.intensity=0;
    this.speed=16;this.length=.48;this.wind=12;
    this.flash=this.snow=0;this.nextThunder=Infinity;
    this.wet=this.cloud=this.mist=this.rain=this.audioTime=this.previous=0;
    this.fogColour=new T.Color();
    const u=this.u={};
    for(const name of ['Cloud','Night','Rain','Mist','Flash','Wet','Time','Mirror','Travel','Wind','Speed','Length','Radius'])
      u['wx'+name]={value:0};
    u.wxUmbrella={value:new T.Vector4(0,0,0,0)};
    u.wxTier={value:this.level};u.wxImage={value:null};u.wxProject={value:new T.Matrix4()};
    u.wxNoise={value:null};u.wxSurface={value:null};u.wxDistrict={value:null};
    const f=env.finish;
    for(const m of [f.street,f.path,f.deck,f.terrace,f.granite])pavement(m,u);
    atmosphere(env,u);
    this.capture=puddles(env,u);
  }
  cover(shade){
    const disk=this.u.wxUmbrella.value;
    disk.w=0;
    if(!shade?.base.visible||shade.deployed<=.59)return;
    const a=shade.crown.matrixWorld.elements;
    disk.set(a[12]-.09*a[4],a[13]-.09*a[5],a[14]-.09*a[6],.55*Math.hypot(a[0],a[1],a[2]));
  }
  async prepare(){
    if(this.preparing)return;
    this.preparing=true;
    await nextFrame();
    const surface=await catchment(this.env);
    this.u.wxNoise.value=await noiseMap();
    const outer=await catchment(this.env,true);
    this.u.wxDistrict.value=outer.texture;
    this.map={texture:surface.texture,at:(x,z)=>(x>=-60&&x<196&&z>=-153&&z<103?surface:outer).at(x,z)};
    this.u.wxSurface.value=this.map.texture;
    this.drops=rainPool(this.u);
    this.flakes=snowPool(this.u);
    this.env.cam.layers.enable(1);
    this.drops.group.traverse(o=>o.layers.set(1));
    this.flakes.layers.set(1);
    this.env.scene.add(this.drops.group,this.flakes);
  }
  select(mode){
    if(!Object.hasOwn(profiles,mode))return;
    this.mode=mode;this.intensity=profiles[mode][3];
    if(this.intensity||profiles[mode][4])this.prepare();
    this.nextThunder=mode==='storm'?this.previous+2.5:Infinity;
  }
  // Share the existing mute control, audio context and noise buffer.
  connect(ctx,bus,noise){
    const bed=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    bed.buffer=noise;bed.loop=true;bed.playbackRate.value=.87;
    filter.type='lowpass';filter.frequency.value=5000;gain.gain.value=0;
    bed.connect(filter).connect(gain).connect(bus);bed.start();
    this.audio={ctx,filter,gain,bus,noise};
  }
  thunder(){
    if(!this.audio)return;
    const {ctx,bus,noise}=this.audio;
    const rumble=ctx.createBufferSource(),bass=ctx.createBiquadFilter(),env=ctx.createGain();
    const start=ctx.currentTime+.72;
    rumble.buffer=noise;rumble.playbackRate.value=.58;
    bass.frequency.value=155;bass.Q.value=1;
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(this.sheltered?.42:1.2,start+.095);
    env.gain.exponentialRampToValueAtTime(.001,start+3.6);
    rumble.connect(bass).connect(env).connect(bus);rumble.start(start);rumble.stop(start+3.7);
  }
  update(t,lighting,flying){
    const dt=min(.1,max(0,t-this.previous));this.previous=t;
    const u=this.u,e=this.env,p=profiles[this.mode],cam=e.cam.position;
    if(t>this.nextThunder){
      this.nextThunder=t+7+Math.random()*9;
      this.flash=matchMedia('(prefers-reduced-motion: reduce)').matches?0:.85;
      this.thunder();
    }
    this.flash=chase(this.flash,0,dt,.18);u.wxFlash.value=this.flash;
    this.snow=chase(this.snow,this.map&&p[4]||0,dt,.85);
    this.cloud=chase(this.cloud,p[1],dt,.9);
    this.mist=chase(this.mist,p[2],dt,1);
    this.rain=chase(this.rain,this.map?this.intensity:0,dt,.68);
    this.wet=chase(this.wet,min(1,this.rain*1.64),dt,this.rain>.02?2.6:5);
    const r=this.rain;
    u.wxTime.value=t;u.wxRain.value=r;u.wxTier.value=this.level;
    u.wxWet.value=this.wet;u.wxCloud.value=this.cloud;u.wxMist.value=this.mist*(flying?.21:1);
    lighting.update(dt,this,flying);
    if(!this.map)return;
    this.sheltered=!flying&&this.map.at(cam.x,cam.z)>cam.y;
    if(this.audio&&t>=this.audioTime){
      this.audioTime=t+.12;
      const {ctx,filter,gain}=this.audio;
      gain.gain.setTargetAtTime(.36*r*(this.sheltered?.21:1),ctx.currentTime,.14);
      filter.frequency.setTargetAtTime(this.sheltered?1250:5800,ctx.currentTime,.17);
    }
    u.wxSpeed.value=this.speed;u.wxLength.value=this.length;
    u.wxWind.value=Math.tan(this.wind*Math.PI/180);
    u.wxTravel.value+=dt*this.speed;
    this.drops.update(this.level,flying?0:r);
    this.flakes.visible=!flying&&this.snow>0;
    this.flakes.geometry.setDrawRange(0,Math.ceil(this.snow*[1150,3200,6200][this.level]));
    this.capture(t,this.level,flying);
  }
};
})();
