// Motion11. Elevations are shared atlases; room lights follow the same dimmer as the classrooms.
function residenceFacade(kind){
 const dorm=kind==='dorm';
 const map=texture(1024,512,(c,W,H)=>{
  const fill=(s,x,y,w,h)=>{c.fillStyle=s;c.fillRect(x,y,w,h)};
  const wash=(h,...colors)=>{
   const g=c.createLinearGradient(0,0,0,h);
   colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
  };
  for(let j=0;j<2;j++)for(let k=0;k<4;k++){
   const id=j*4+k;
   c.save();c.translate(256*k,256*j);
   fill(wash(256,'#928e8b','#ddd4c0','#fff1d6'),0,0,256,256);
   for(let y=0;y<256;y+=10)fill('#8e7f6a28',0,y,256,1);
   fill('#716963',13,8,231,222);fill('#f6ecda',15,11,227,215);
   fill('#263944',19,14,218,205);
   for(let i=0;i<3;i++){
    let u=24+i*70;
    c.save();c.translate(u,0);
    fill(wash(215,'#243851','#638599','#9ac4cc','#466c79','#284453'),0,19,65,194);
    c.save();c.beginPath();c.rect(0,19,65,194);c.clip();
    for(let t of [0,30,38]){
     const v=100-17*k-22*i+t;
     c.fillStyle='#d9fbff25';c.beginPath();c.moveTo(0,v);c.lineTo(65,v-22);c.lineTo(65,v-22+(t?3:23));c.lineTo(0,v+(t?3:23));c.fill()
    }
    if((id*7+i*3)%5<2){
     let x=id%2?0:65-(15+id*7%33),w=15+id*7%33;
     fill(id%3?'#f7e3c09e':'#cddfdf95',x,77,w,136);
     for(let f=2;f<w;f+=6)fill('#483d4933',x+f,77,2,135)
    }
    if((id+i)%6===3){
     fill('#a5bec4',0,77,65,18+id*7);
     for(let y=78;y<94+id*7;y+=5)fill('#e6ece88a',0,y,65,1.5)
    }
    fill('#263844',0,71,65,6);fill('#bdd2cd',0,70,65,1.5);
    fill('#1827385a',0,19,65,7);fill('#1827384a',0,77,3,136);
    c.restore();c.restore()
   }
   fill('#f9f3de',12,220,232,5);fill('#544c454f',12,225,232,6);
   if(dorm){
    if([0,3,5].includes(id)){
     fill('#464951',20,155,62,57);fill('#d3d5c6',22,157,58,52);
     for(let r=0;r<9;r++)fill('#727d7d',26,161+r*5,48,2.7)
    }
    if(id%3!==1)for(let t=0;t<2;t++){
     let x=116+26*t;
     fill(t?'#d2ab81':'#b8755b',x-10,188,20,25);
     for(let i=0;i<13;i++){
      c.fillStyle=['#3f6862','#6d9968','#aac678'][i%3];
      c.beginPath();c.ellipse(x+12*Math.sin(i*2),183-i%5*4,4,10,Math.sin(i*2),0,6.29);c.fill()
     }
    }
    fill('#243c4644',0,156,256,59);
    for(let t=4;t<256;t+=11){fill('#283c48',t,155,3,62);fill('#bfd6d8',t,155,.85,62)}
    fill('#29424e',0,151,256,6);fill('#d8e2da',0,151,256,1.5);
    fill('#e5dcc6',0,217,256,29);fill('#a19887',0,240,256,16);
    fill('#eee5d3',233,0,23,243);fill('#84786d66',228,0,5,243)
   }
   fill(wash(70,'#19324d78','#19324d00'),0,0,256,70);
   c.restore()
  }
 });
 const mat=paint(0xffffff,{map,side:T.DoubleSide});
 mat.customProgramCacheKey=()=> 'residence-'+kind;
 mat.onBeforeCompile=s=>{
  s.uniforms.residenceLight=lighting.u.windowPower;
  s.fragmentShader='uniform float residenceLight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    vec2 unit=vMapUv*vec2(4.,2.);
    vec2 coord=fract(unit);
    float id=fract(52.982*fract(dot(floor(unit),vec2(.06711056,.00583715))));
    float glass=smoothstep(.053,.20,diffuseColor.b-diffuseColor.r*.62);
    float mask=glass*step(.09,coord.x)*step(coord.x,.91)*step(.166,coord.y)*step(coord.y,.926);
    float strip=1.-smoothstep(.01,.04,abs(coord.y-.715));
    vec3 warmth=mix(vec3(.94,.46,.19),vec3(1.,.8,.55),smoothstep(.37,.91,id));
    totalEmissiveRadiance+=mask*mix(vec3(.025,.060,.080)*(.71+id),
       warmth*(.43+.49*coord.y)*(1.-.88*strip)*smoothstep(.31,.39,id),residenceLight);
  `)
 };
 return mat
}

// Bake tree and wall contact once. All samples use world metres including sloping paths.
function campusContact(ground,finish,life,teaching,stands){
 const map=texture(1536,2048,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h);c.scale(2,2);c.translate(186,251);
  c.lineJoin='round';
  function outline(p){
   c.beginPath();for(const [x,z] of p)c.lineTo(x,z);
   c.closePath();
   for(const width of [10,6,3,1.7,1,.6]){
    c.strokeStyle='rgba(0,0,0,'+(width>4?.08:.158)+')';c.lineWidth=width;c.stroke()
   }
  }
  for(const b of life.blocks)outline(b.p);
  for(const [x,z,w,d,a] of teaching.footprints){
   c.save();c.translate(x,z);c.rotate(-a);outline([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]);c.restore()
  }
  for(const [x,z,w,d,a] of teaching.contacts){
   c.save();c.translate(x,z);c.rotate(-a);c.scale(w,d);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,'#000000ed');g.addColorStop(.48,'#00000088');g.addColorStop(1,'#00000000');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(const [x,z,h] of stands){
   const rad=h*.68,g=c.createRadialGradient(x,z,0,x,z,rad);
   g.addColorStop(0,'#000000db');g.addColorStop(.16,'#0000008c');g.addColorStop(.62,'#00000044');g.addColorStop(1,'#00000000');
   c.fillStyle=g;c.fillRect(x-rad,z-rad,rad*2,rad*2)
  }
 });
 map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=1;
 for(const m of [ground.material,finish.path,finish.street,finish.granite]){
  const original=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-garden';
  m.onBeforeCompile=(s,r)=>{
   original(s,r);s.uniforms.zoneContact={value:map};
   const p=m===ground.material?'turf':'artWorld.xz';
   s.fragmentShader='uniform sampler2D zoneContact;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 siteUV=(`+p+`+vec2(186.,251.))/vec2(768.,1024.);
     float localShade=texture2D(zoneContact,vec2(siteUV.x,1.-siteUV.y)).r;
     ${m===finish.granite?`
     float flatTop=abs(inverseTransformDirection(normalize(vNormal),viewMatrix).y);
     localShade=mix(1.,localShade,flatTop);
     // Align the tile courses to the entrance rather than world axes.
     vec2 q=mat2(.8572,-.515,.515,.8572)*(artWorld.xz-vec2(275.,506.));
     vec2 tile=q*vec2(.81,1.62);
     vec2 seam=1.-smoothstep(vec2(.0005),max(fwidth(tile),vec2(.005)),abs(fract(tile+.5)-.5));
     float course=step(abs(q.x),27.)*step(abs(q.y),13.)*flatTop;
     float grain=fract(52.982*fract(dot(floor(tile),vec2(.06711056,.00583715))));
     diffuseColor.rgb*=1.+course*((grain-.5)*.067-.21*max(seam.x,seam.y))*(1.-smoothstep(6.,26.,length(vViewPosition)));
     `:''}
     diffuseColor.rgb*=mix(vec3(.26,.38,.56),vec3(1.),localShade*localShade);
   `)
  }
 }
}
