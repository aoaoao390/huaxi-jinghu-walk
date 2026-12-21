// Shared Huaxi finishes. Artwork is drawn locally and uses no scene RNG.
const huaxiStyle=(()=>{
 const jade=0x244956,brass=0xd4ad76,ink=0x2b424b;
 function motif(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  c.strokeStyle='#ffdda2';c.fillStyle='#fff4d5';c.lineWidth=.048;
  c.beginPath();c.arc(0,0,.95,2.54,.60);c.stroke();
  // A leaf above the two ripples of Jinghu.
  for(let [a,w,h] of [[0,.14,.76],[-.89,.125,.63],[.89,.125,.63]]){
   c.save();c.translate(0,.15);c.rotate(a);
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-w,-h*.52,0,-h);
   c.quadraticCurveTo(w,-h*.52,0,0);c.fill();c.restore()
  }
  for(let i of [0,.21]){
   c.beginPath();c.moveTo(-.79,.39+i);c.bezierCurveTo(-.17,.07+i,.17,.71+i,.79,.39+i);c.stroke()
  }
  c.restore()
 }
 function plaque(text,w,h,x,y,z,a){
  const map=texture(Math.round(196*w/h),196,(c,W,H)=>{
   const g=c.createLinearGradient(0,0,0,H);
   g.addColorStop(0,'#2d555b');g.addColorStop(1,'#132f40');
   c.fillStyle=g;c.fillRect(0,0,W,H);
   c.fillStyle='#e7c48f';for(const t of [7,H-10])c.fillRect(9,t,W-18,3);
   const step=Math.min(186,(W-260)/text.length),size=Math.min(125,step*.92);
   const offset=(W-step*text.length+155)/2;
   motif(c,offset-91,99,64);
   c.fillRect(offset-9,48,2,100);
   c.font='bold '+size+'px "KaiTi","Microsoft YaHei",sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff2ce';
   for(let j=0;j<text.length;j++)c.fillText(text[j],offset+step*(j+.5),103)
   if(offset>285)for(let k of [-1,1])for(let i=0;i<3;i++){
     c.strokeStyle='#ae9f73';c.lineWidth=2;c.beginPath();
     for(let j=0;j<90;j++)c.lineTo((k<0?0:W)-k*(24+j*(offset-232)/90),99+i*13+16*Math.sin(j*.073+i*.47));
     c.stroke()
   }
  });
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
  const m=mesh(new T.PlaneGeometry(w,h),flat(0xffffff,{map}),x,y+gradeOffset+(followGround?terrainDelta(x,z):0),z,false);
  m.rotation.y=a
 }
 let banner;
 function lampTrim(x,z,a){
  instance(rod,x,.63,z,.287,.07,.287,brass);
  instance(rod,x,3.62,z,.174,.082,.174,brass);
  if(a===undefined)return;
  if(!banner){
   const map=texture(256,640,(c,W,H)=>{
    const g=c.createLinearGradient(0,0,110,H);
    g.addColorStop(0,'#113751');g.addColorStop(.56,'#237575');g.addColorStop(1,'#92c2a1');
    c.fillStyle=g;c.fillRect(0,0,W,H);
    for(let j=0;j<4;j++){
     c.fillStyle=['#f3cb84','#498d85','#275563','#173647'][j];c.beginPath();c.moveTo(0,500+31*j);
     c.bezierCurveTo(140,520+j*39,140,310+j*65,W,293+j*68);c.lineTo(W,H);c.lineTo(0,H);c.fill()
    }
    c.strokeStyle='#edcc8e';c.lineWidth=4;c.strokeRect(11,11,W-22,H-22);
    motif(c,128,158,88);
    for(let i of [-1,0,1]){c.fillStyle='#f5dda4';c.beginPath();c.arc(128+32*i,314,i?4:7,0,Math.PI*2);c.fill()}
   });
   banner=paint(0xffffff,{side:T.DoubleSide,map,emissiveMap:map,emissive:0x696565})
  }
  const u=Math.cos(a),v=-Math.sin(a);
  box(x+.38*u,3.49,z+.38*v,.81,.048,.052,brass,a);
  instance(plane,x+.414*u,2.79,z+.414*v,.55,1.36,1,0xffffff,a,0,0,banner)
 }
 // Metre-aligned detail for both playing fields. Distant colour comes from the lane atlas.
 function trackFinish(m,grass){
  m.customProgramCacheKey=()=> 'huaxi-tartan';
  m.onBeforeCompile=s=>{
   s.uniforms.bladeMap={value:grass};s.uniforms.lamps=lighting.u.lampPower;
   s.fragmentShader='uniform sampler2D bladeMap; uniform float lamps;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 pos=(vMapUv-.5)*vec2(100.,200.);
      vec3 article=texture2D(bladeMap,pos*vec2(.325,.50)).rgb;
      float grass=smoothstep(.005,.10,diffuseColor.g-diffuseColor.r);
      float noiseLevel=dot(article,vec3(.25,.5,.25))-.30;
      float turf=1.+noiseLevel*.88+.036*sin(pos.y*2.36)+.025*sin((pos.x+pos.y)*.54);
      float track=1.+noiseLevel*.74-.085*(1.-smoothstep(.0,.013+fwidth(pos.x),abs(fract(pos.x*.65)-.5)));
      diffuseColor.rgb*=mix(track,turf,grass);
      diffuseColor.rgb*=1.-.48*exp(-1.55*length(vec2(max(0.,abs(pos.x)-3.65),abs(abs(pos.y)-53.4))));
    `)
    .replace('#include <opaque_fragment>',`
      vec2 toLight=vec2(47.-abs(pos.x),abs(pos.y)-69.);
      outgoingLight+=lamps*(.08+.25*exp(-dot(toLight,toLight)*.00063))*diffuseColor.rgb*vec3(.86,.97,1.);
      #include <opaque_fragment>
    `)
  }
 }
 return {jade,brass,ink,plaque,lampTrim,trackFinish}
})();
