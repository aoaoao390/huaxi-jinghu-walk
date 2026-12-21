// Motion07. Colours for the campus materials, in linear light except the display-space sky.
// Private deterministic noise: generating clouds doesn't consume a single scene random draw.
function campusSkyAtlas(T,mobile){
 const w=mobile?1024:2048,h=w/8,bytes=new Uint8Array(w*h*4)
 let state=6412973
 const table=Float32Array.from({length:65536},()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const mix=(a,b,t)=>a+t*(b-a),smooth=t=>t*t*(3-2*t)
 function noise(u,v,period){
   const x=Math.floor(u),y=Math.floor(v),a=smooth(u-x),b=smooth(v-y)
   const x0=(x&(period-1))&255,x1=((x+1)&(period-1))&255,y0=(y&255)*256,y1=((y+1)&255)*256
   return mix(mix(table[y0+x0],table[y0+x1],a),mix(table[y1+x0],table[y1+x1],a),b)
 }
 const sat=x=>Math.min(1,Math.max(0,x))
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
   const u=i/w,v=j/h
   const warp=noise(u*16,v*2+38,16)-.5
   const y=v*3.24+warp*.32
   let n=0
   for(let f=1,amp=.54;f<=128;f*=2,amp*=.505)n+=amp*noise(u*16*f,(y+11)*f,f*16)
   const base=.175+noise(u*8,34,8)*.13
   const top=.42+noise(u*16,23,16)*.45
   const m=n-.521-Math.max(0,base-v)*1.9-Math.max(0,v-top)*1.65
   bytes[k]=255*sat(.5+5.3*m)
   bytes[k+1]=255*sat(.28+v*.94+(n-.52)*1.13+warp*.34)
   bytes[k+2]=255*sat(.51+1.6*(noise(u*16+v*2,8+v*11,16)-.5)+(n-.5))
   bytes[k+3]=255
 }
 // Longitude wraps at ±pi. Disable derivative-based mip selection at this seam.
 const map=new T.DataTexture(bytes,w,h)
 map.wrapS=T.RepeatWrapping;map.generateMipmaps=false
 map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
function campusFinishes(f){
 // Keep the original metre UVs and all PBR scans. Use a softer response for stone in strong sun.
 for(const [mat,normal,rough] of [[f.street,.43,.86],[f.path,.49,.91],[f.deck,.54,.94],
     [f.terrace,.54,.94],[f.granite,.52,.9],[f.stucco,.19,.98],[f.shell,.22,.96],[f.roof,.21,.81]]){
   mat.normalScale.setScalar(normal);mat.roughness=rough
 }
 f.street.color.set(0xf4f3ee)
 f.rail.color.set(0xabc3ca);f.rail.roughness=.46
 f.glazing.roughness=.25
 f.roof.color.set(0x8ca4ba)
}
const campusDaySky=`
 uniform sampler2D huaxiCloud;
 varying vec3 wp;uniform float gold,clock;uniform vec3 solar;
 void main(){
   vec3 d=normalize(wp-cameraPosition);
   float h=max(.0,d.y),a=pow(h,.66);
   float sun=max(0.,dot(d,solar));
   vec2 uv=vec2(atan(d.z,d.x)*.15915494+.553+clock*.00035,h*1.35);
   vec3 cl=texture2D(huaxiCloud,uv).rgb;
   float n=cl.r;
   // The second bank sits below the nearer cumulus. Sample within the same atlas.
   vec3 farCloud=texture2D(huaxiCloud,uv*vec2(2.,1.74)+vec2(.21,0.)).rgb;
   float veil=smoothstep(.32,.77,farCloud.r)*smoothstep(.0,.14,h)*(1.-smoothstep(.24,.43,h));
   float cloud=smoothstep(.31,.61,n)*smoothstep(.012,.14,h)*(1.-smoothstep(.57,.8,h));
   float rim=clamp(.12+1.24*cl.g-.62*texture2D(huaxiCloud,uv+vec2(.001,.025)).r,.0,1.);
   float haze=pow(1.-h,6.);
   vec3 day=mix(vec3(.159,.406,.784),vec3(.474,.745,.965),1.-smoothstep(.05,.82,h));
   day=mix(day,vec3(.933,.982,1.),haze);
   vec3 evening=mix(vec3(.99,.678,.469),vec3(.264,.304,.631),smoothstep(.04,.79,h));
   evening+=vec3(.084,-.042,.056)*exp(-32.*(h-.25)*(h-.25));
   vec3 col=mix(day,evening,gold);
   vec3 lit=mix(mix(vec3(.558,.708,.898),vec3(1.,.995,.973),rim),
                mix(vec3(.536,.475,.699),vec3(1.,.805,.673),rim),gold);
   float wisps=smoothstep(.66,.96,cl.b)*smoothstep(.12,.43,h)*(1.-smoothstep(.64,.8,h));
   col=mix(col,mix(vec3(.855,.914,.994),vec3(.965,.712,.68),gold),.86*veil);
   col=mix(col,lit,max(cloud*.98,wisps*.40));
   col+=mix(vec3(.19,.153,.087),vec3(.29,.165,.075),gold)*pow(sun,8.);
   col+=vec3(1.,.835,.61)*(pow(sun,83.)*.44+smoothstep(.99952,.99989,sun))*(1.-.63*cloud);
   gl_FragColor=vec4(col,1.);
 }`;


// Keep normals and cutouts. Wrap a small amount of directional light through leaf edges.
// Reuse Three's actual sun colour, so unlit areas remain dark at night and during storms.
function campusLeaves(m){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-transmission'
 m.onBeforeCompile=(s,r)=>{
   before(s,r)
   s.vertexShader='varying float artTip;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nartTip=clamp(.52+position.y*.91,0.,1.);')
   s.fragmentShader='varying float artTip;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     diffuseColor.rgb*=mix(vec3(.68,.84,1.04),vec3(1.18,1.12,.97),artTip);
    `)
    .replace('#include <opaque_fragment>',`
     #if NUM_DIR_LIGHTS > 0
      float wrap=clamp(.5+.5*dot(normal,directionalLights[0].direction),.0,1.);
      float back=clamp(dot(normalize(-vViewPosition),directionalLights[0].direction),0.,1.);
      vec3 bleed=diffuseColor.rgb*vec3(1.32,1.12,.61)*directionalLights[0].color;
      outgoingLight+=bleed*(.031+.074*artTip)*(.62+wrap*.62+back*back);
      outgoingLight+=sqrt(max(diffuseColor.rgb,vec3(0.)))*directionalLights[0].color*vec3(.013,.019,.023);
     #endif
     #include <opaque_fragment>
    `)
 }
}
