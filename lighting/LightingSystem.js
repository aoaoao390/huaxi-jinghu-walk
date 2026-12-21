// Lighting for the existing campus, in world metres. No second scene model.
// Warm windows / light pools inspired by rainy-konbini-webgl (Feiyu Sun, MIT).
// See ../weather/LICENSE-rainy-konbini.txt.
window.LightingSystem=(()=>{
'use strict';
const T=THREE, {min,max,abs,exp}=Math;
const mix=T.MathUtils.lerp;
function install(material,key,hook){
  const prior=material.onBeforeCompile,base=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>base+'-campus-'+key;
  material.onBeforeCompile=(shader,r)=>{prior(shader,r);hook(shader)};
}

// Use the transformed window centre, not instance ID: spatial batching and LOD
// may reorder instances. Long rear panes are partitioned into classroom bays.
function windows(glazing,u){
  install(glazing,'glass',s=>{
    Object.assign(s.uniforms,u);
    const fields='varying vec3 bayCentre; varying vec2 baySize;\n';
    s.vertexShader=fields+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mat4 frame=modelMatrix;
      #ifdef USE_INSTANCING
        frame=modelMatrix*instanceMatrix;
      #endif
      bayCentre=frame[3].xyz;
      baySize=vec2(max(length(frame[0].xyz),length(frame[2].xyz)),length(frame[1].xyz));
    `);
    s.fragmentShader=fields+`
      uniform float windowPower;
      float roomHash(vec3 pos){
        vec3 q=fract(pos*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
    `+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      // Daylight sky and the darker line of the trees fall across each pane.
      vec3 ray=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      float stripY=clamp(.32+.68*paneUV.y-ray.y*.85,0.,1.);
      float shift=roomHash(floor(bayCentre*3.+.5));
      // A continuous reflected horizon travels across neighbouring panes.
      float arc=atan(ray.x,ray.z);
      float horizon=.29+.085*sin(arc*13.)+.031*cos(arc*31.)+.019*sin(arc*74.);
      float skyline=smoothstep(horizon-.028,horizon+.047,stripY);
      float sheen=smoothstep(.54,.96,stripY)*(.51+.49*cos(arc*7.+stripY*5.));
      vec3 film=mix(vec3(.021,.066,.072),vec3(.106,.268,.39),skyline);
      // Reflections share a horizon over adjoining panes and soften near dusk.
      float bank=smoothstep(.39,.79,sin(arc*8.+stripY*6.)*.55+.45);
      film+=vec3(.116,.158,.154)*bank*(1.-smoothstep(.0,.13,abs(stripY-.62)));
      film+=sheen*vec3(.16,.162,.145);
      film=mix(film,film*vec3(1.48,.86,.78),smoothstep(.16,.45,windowPower)*(1.-smoothstep(.62,.90,windowPower)));
      totalEmissiveRadiance+=film*(.145+.46*stripY)*(.62+.31*shift)*(1.-.94*windowPower)*edge;
      if(windowPower>.001){
        vec2 bays=max(vec2(1.),floor(baySize/vec2(4.65,4.)+.5));
        vec2 panel=clamp(paneUV,.0001,.9999)*bays;
        vec2 st=fract(panel);
        vec3 id=floor(bayCentre*4.+.5)+vec3(floor(panel)*17.,0.);
        float choice=roomHash(id),shade=roomHash(id+3.14);
        float occupied=step(.43,choice);
        // Keep large doorway glazing welcoming, with lower intensity at floor level.
        if(bayCentre.z>40.&&baySize.x<1.55&&baySize.y>2.)occupied=1.;
        float trim=smoothstep(.0,.038,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
        float level=.23+.63*smoothstep(.04,.88,st.y);
        // Recess shading, a side curtain and a narrow ceiling fixture.
        float side=min(st.x,1.-st.x);
        level*=.74+.26*smoothstep(0.,.21,side);
        float curtain=step(.52,choice)*smoothstep(.69,.73,mix(st.x,1.-st.x,step(.5,shade)));
        level*=1.-curtain*(.36+.07*sin(80.*st.x));
        float sill=smoothstep(.115,.135,st.y+.019*sin(st.x*26.+shade*12.));
        level*=.52+.48*sill;
        float blind=step(.7,shade)*smoothstep(.45+choice*.4,.49+choice*.4,st.y);
        level*=mix(1.,.48+.055*cos(137.*st.y),blind);
        float strip=(1.-smoothstep(.012,.026,abs(st.y-.83)))*smoothstep(.16,.22,st.x)*(1.-smoothstep(.78,.84,st.x));
        vec3 tint=mix(vec3(1.,.43,.145),vec3(1.,.755,.47),shade);
        vec3 light=tint*(level+strip*.83)*(.57+1.04*roomHash(id+8.1));
        totalEmissiveRadiance+=windowPower*trim*mix(vec3(.007,.017,.035),light,occupied);
      }
    `);
  });
}

function fixtures({scene,lampMat}){
  const points=[],mat=new T.Matrix4();
  scene.traverse(m=>{
    if(!m.isInstancedMesh||m.material!==lampMat)return;
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mat);mat.premultiply(m.matrixWorld);
      const p=new T.Vector3().setFromMatrixPosition(mat);
      const ceiling=Math.hypot(...mat.elements.slice(4,7))<.15;
      points.push({p,ceiling,dist:Infinity});
    }
  });
  return points;
}

// Bake stationary diffuse falloff once. R is irradiance, G is the receiving
// height to prevent projected pools appearing on elevated steps or roofs.
function bake(points,env,u){
  // Centre on the playable footprint, including Gate 3, the fields and residences.
  const extent=1024, left=194, north=252,n=env.mobile?512:1024,scale=n/extent,pixels=new Uint8Array(n*n*4);

  for(const {p,ceiling} of points){
    // Stadium floods are shaded by trackFinish, not as 4 m streetlights.
    if(p.y>18)continue;
    const x=(p.x+left)*scale,z=(p.z+north)*scale,r=scale*(ceiling?8:10.5);
    const ground=ceiling?(p.z>70&&p.z<75&&p.x>=16&&p.x<=50?p.y-7.246:streetHeight(p.x,p.z)):p.y-4.04;
    if(ceiling&&p.y-ground>8.5)continue;
    for(let j=max(0,Math.floor(z-r));j<=min(n-1,z+r);j++)
    for(let i=max(0,Math.floor(x-r));i<=min(n-1,x+r);i++){
      const d2=((i+.5-x)**2+(j+.5-z)**2)/(r*r);
      if(d2>=1)continue;
      const energy=(1-d2)**2/(1+7*d2)*(ceiling?.32:1);
      const k=4*(j*n+i);
      const weight=Math.round(255*energy);
      if(!weight)continue;
      pixels[k+1]=Math.round((pixels[k]*pixels[k+1]+weight*(ground+2)*16)/(pixels[k]+weight));
      pixels[k]=min(255,pixels[k]+weight);
    }
  }
  // B/A carry a separate, broader light pool from existing glazed entrances.
  // Resolve the bottom of each pane directly, including the library transform.
  const frame=new T.Matrix4();
  env.scene.traverse(m=>{
    if(!m.isInstancedMesh||m.material!==env.finish.glazing)return;
    for(let k=0;k<m.count;k++){
      m.getMatrixAt(k,frame);frame.premultiply(m.matrixWorld);
      const e=frame.elements,h=Math.hypot(e[4],e[5],e[6]);
      const front=e[14]<0;
      if(abs(h-(front?3.64:2.87))>.02)continue;
      const x=(e[12]+left)*scale,z=(e[14]+north)*scale;
      const span=scale*(front?11:8);
      for(let j=max(0,Math.floor(z-span));j<=min(n-1,z+span);j++)
      for(let i=max(0,Math.floor(x-span));i<=min(n-1,x+span);i++){
        const d=(j+.5-z)*(front?1:-1)/span;
        if(d<0||d>=1)continue;
        const falloff=exp(-((i+.5-x)**2)/(5*scale*scale))*(1-d)**2;
        const offset=4*(j*n+i);
        pixels[offset+2]=min(255,pixels[offset+2]+Math.round(103*falloff));
        pixels[offset+3]=Math.round((e[13]-h*.5+2)*16);
      }
    }
  });
  const texture=new T.DataTexture(pixels,n,n);
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
  u.lampBake={value:texture};u.lightBounds={value:new T.Vector3(left,north,extent)};
  const f=env.finish;
  for(const m of [f.street,f.path,f.deck,f.terrace,f.granite,env.ground.material]){
    install(m,'lamp-spill',s=>{
      Object.assign(s.uniforms,u);
      s.fragmentShader='uniform vec3 lightBounds; uniform sampler2D lampBake; uniform float lampPower;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(lampPower>.001){
          vec3 loc=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec4 pool=texture2D(lampBake,(loc.xz+lightBounds.xy)/lightBounds.z);
          float surface=1.-smoothstep(.55,2.15,abs(loc.y-(pool.g*15.9375-2.)));
          float entry=pool.b*(1.-smoothstep(.62,1.9,abs(loc.y-(pool.a*15.9375-2.))));
          outgoingLight+=(pool.r*surface+.83*entry)*lampPower*vec3(1.,.565,.234)*(.10+diffuseColor.rgb*.50);
        }
        #include <opaque_fragment>
      `);
    });
  }
}

// Depth-tested billboards, one instanced draw regardless of lamp count.
function halos(points,scene,u){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  g.setAttribute('bulb',new T.InstancedBufferAttribute(new Float32Array(
    points.flatMap(({p,ceiling})=>[p.x,p.y,p.z,ceiling?.43:1])),4));
  g.instanceCount=points.length;
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:u,
    vertexShader:`
      attribute vec4 bulb;
      uniform float lampPower,lampHaze,airDensity;
      varying vec2 delta;
      varying float glow;
      void main(){
        vec4 p=viewMatrix*vec4(bulb.xyz,1.);
        float d=length(p.xyz);
        delta=uv*2.-1.;
        glow=lampPower*bulb.w*exp(-airDensity*airDensity*d*d)*smoothstep(.3,2.,d);
        p.z+=.32;
        p.xy+=delta*(1.7+lampHaze*.95)*sqrt(bulb.w);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 delta;
      varying float glow;
      void main(){
        float r=dot(delta,delta);
        float a=.44*exp(-r*33.)+.155*exp(-r*5.);
        gl_FragColor=vec4(1.,.69,.36,glow*a*(1.-smoothstep(.66,1.,r)));
      }`
  });
  const h=new T.Mesh(g,m);h.frustumCulled=false;h.renderOrder=2;h.layers.enable(2);scene.add(h);
  return h;
}

// Limit unshadowed inverse-square lights to the nearest fixtures. Fade a
// slot to zero before moving it, so walking past a midpoint never teleports light.
function localLights({scene,mobile,cam},points){
  const slots=Array.from({length:mobile?1:2},()=>{
    const lamp=new T.PointLight(0xffd6a0,0,12,2);lamp.layers.enable(2);
    scene.add(lamp);return {lamp,source:null};
  });
  let elapsed=1;
  return (dt,power,flying)=>{
    elapsed+=dt;
    if(elapsed>.15){
      elapsed=0;
      for(const o of points)o.dist=o.p.distanceTo(cam.position);
      points.sort((a,b)=>a.dist-b.dist);
    }
    for(const slot of slots){
      const {lamp,source}=slot;
      const next=points.find(o=>!slots.some(a=>a.source===o));
      const change=!source||next&&next.dist+2<source.dist;
      if(change&&lamp.intensity<.06){
        slot.source=next;
        if(next)lamp.position.copy(next.p);
      }
      const chosen=slot.source;
      const fade=chosen&&!flying&&!change?1-T.MathUtils.smoothstep(chosen.dist,12,23):0;
      const intensity=power*fade*(chosen?.ceiling?31:19);
      lamp.intensity=mix(lamp.intensity,intensity,1-exp(-dt*10));
    }
  };
}

// Extract highlights from the resolved post-ACES canvas. Preserve the MSAA
// scene and add only the blurred bright pass. Never render the campus again.
function bloom(renderer){
  const size=new T.Vector2(),origin=new T.Vector2();
  const a=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const b=a.clone(),screen=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  let source;
  const input={value:null},stepUV={value:new T.Vector2()},gain={value:0};
  function pass(body,add=false){
    return new T.ShaderMaterial({
      uniforms:{inputMap:input,stepUV,gain},depthTest:false,depthWrite:false,
      transparent:add,blending:add?T.AdditiveBlending:T.NoBlending,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`uniform sampler2D inputMap;uniform vec2 stepUV;uniform float gain;
        varying vec2 v;
        vec3 bright(vec2 p){
          vec3 c=texture2D(inputMap,p).rgb;
          return c*c*smoothstep(.62,.96,max(c.r,max(c.g,c.b)));
        }
        void main(){${body}}`
    });
  }
  const extract=pass(`
    vec2 d=stepUV*vec2(1.,-1.);
    vec3 c=bright(v+d)+bright(v-d)+bright(v+stepUV)+bright(v-stepUV);
    gl_FragColor=vec4(c*.25,1.);
  `);
  const blur=pass(`
    vec3 c=texture2D(inputMap,v).rgb*.227;
    c+=(texture2D(inputMap,v+stepUV*1.385).rgb+texture2D(inputMap,v-stepUV*1.385).rgb)*.3162;
    c+=(texture2D(inputMap,v+stepUV*3.231).rgb+texture2D(inputMap,v-stepUV*3.231).rgb)*.0703;
    gl_FragColor=vec4(c,1.);
  `);
  const add=pass('gl_FragColor=vec4(texture2D(inputMap,v).rgb*gain,1.);',true);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),extract);quad.frustumCulled=false;screen.add(quad);
  function draw(mat,from,to,x=0,y=0){
    input.value=from;stepUV.value.set(x,y);quad.material=mat;
    renderer.setRenderTarget(to);renderer.render(screen,camera);
  }
  return power=>{
    if(power<.001)return;
    renderer.getDrawingBufferSize(size);
    const w=size.x,h=size.y;
    if(!source||source.image.width!==w||source.image.height!==h){
      source?.dispose();source=new T.FramebufferTexture(w,h);
      source.minFilter=source.magFilter=T.LinearFilter;
      a.setSize(Math.ceil(w/4),Math.ceil(h/4));b.setSize(a.width,a.height);
    }
    renderer.copyFramebufferToTexture(origin,source);
    const clear=renderer.autoClear;renderer.autoClear=false;
    try{
      draw(extract,source,a,1/w,1/h);
      draw(blur,a.texture,b,1.4/a.width,0);
      draw(blur,b.texture,a,0,1.4/a.height);
      gain.value=power;draw(add,a.texture,null);
    }finally{renderer.autoClear=clear;renderer.setRenderTarget(null)}
  };
}

return class LightingSystem {
  constructor(env){
    this.env=env;
    this.u={windowPower:{value:0},lampPower:{value:0},lampHaze:{value:0},airDensity:{value:0}};
    this.points=fixtures(env);
    windows(env.finish.glazing,this.u);
    bake(this.points,env,this.u);
    this.halos=halos(this.points,env.scene,this.u);
    this.near=localLights(env,this.points);
    this.bloom=env.mobile?null:bloom(env.renderer);
    this.tint=new T.Color();
    this.phase=0;
  }
  setPhase(phase){
    const {lightRig,sun,ambientHDR,renderer,U}=this.env;
    this.phase=phase;
    const rig=phase===0?lightRig.day:lightRig.dusk;
    U.gold.value=phase===1?1:0;
    ambientHDR.sh.fromArray(rig.sh);
    sun.position.fromArray(rig.position);
    U.solar.value.subVectors(sun.position,sun.target.position).normalize();
    renderer.shadowMap.needsUpdate=true;
  }
  update(dt,weather,flying){
    const {hemi,sun,ambientHDR,renderer,scene,lampMat,lightRig}=this.env;
    const night=this.phase===2,evening=this.phase===1;
    const rig=this.phase===0?lightRig.day:lightRig.dusk;
    const c=weather.cloud,r=weather.rain,fog=scene.fog;
    const n=night?1:evening?.68*c:0;
    weather.u.wxNight.value=n;
    sun.intensity=night?.285*(1-.82*c):rig.power*(1-c*(evening?.985:.95));
    sun.color.set(night?0xb2cbff:rig.sun);
    hemi.intensity=(night?.935-.11*c:rig.fill*(1+c*(evening?-.6:.29)))+weather.flash*2.25;
    ambientHDR.intensity=night?.068-.021*c:rig.probe*(1-c*(evening?.72:.32));
    hemi.color.set(night?0x97b5ee:rig.sky).lerp(this.tint.set(night?0x7f9dd0:evening?0x83aaff:0xd3e4ff),c);
    hemi.groundColor.set(night?0x786282:rig.bounce).lerp(this.tint.set(night?0x414e70:evening?0x566582:0xb2bcc5),c);
    renderer.toneMappingExposure=night?.99:rig.exposure*(1.-.045*c);
    fog.color.set(night?0x283c61:evening?0xf6c3b0:0xc0def9)
      .lerp(this.tint.set(night?0x354768:evening?0x444d70:0xc1cbd3),c);
    fog.density=(flying?.00215:evening?.0074:night?.00595:.00565)+weather.u.wxMist.value*(night?.81:1);
    const u=this.u;
    const power=night?1:evening?.55+.4*c:.22*c*c;
    u.lampPower.value=power;u.windowPower.value=night?.91:evening?.47+.35*c:.24*c*c;
    u.airDensity.value=fog.density;u.lampHaze.value=min(1,.48*r+14*weather.mist);
    lampMat.emissive.set(0x997434).lerp(this.tint.setRGB(3.9,2.17,.86),power);
    this.halos.visible=power>.001;
    this.near(dt,power,flying);
    this.glow=night?.17+.061*r:evening?.097+.06*r:0;
  }
  composite(){
    this.bloom?.(this.glow);
  }
};
})();
